import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AgoraRTC from "agora-rtc-sdk-ng";
import { Link, useLocation, useParams, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { FaArrowLeft } from "react-icons/fa";
import { FaUsers, FaVolumeMute, FaVolumeUp, FaPhoneSlash, FaMicrophoneSlash, FaMicrophone, FaVideo, FaVideoSlash } from "react-icons/fa";
import { Toast } from "../../components/theme/Toast";
import {
  fetchAgoraRtcToken,
  notifyLiveStarted,
  joinLivePresence,
  leaveLivePresence,
  getLivePresence,
} from "../../services/liveStream/agora";
import { AGORA_APP_ID, client } from "../../configs/client";
import socketService from "../../services/socketService";
import { encoderConfigForQuality } from "../../utils/liveStreamQuality";
import BadgeIcon, { getBadgeRingClass } from "../../components/ui/BadgeIcon";
import { getBadgeTier } from "../../utils/badgePlans";

const getRoleFromQuery = (search) => {
  const query = new URLSearchParams(search);
  return query.get("role") === "host" ? "host" : "audience";
};

const LiveStream = () => {
  const { channelName: routeChannelName } = useParams();
  const location = useLocation();
  const { token } = useSelector((state) => state.auth);
  const { user } = useSelector((state) => state.user);
  const theme = useSelector((state) => state.theme);
  const navigate = useNavigate();
  const [joined, setJoined] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [remoteUids, setRemoteUids] = useState([]);
  const [isHost] = useState(getRoleFromQuery(location.search) === "host");
  const [streamLimits, setStreamLimits] = useState(null);
  const [remainingSec, setRemainingSec] = useState(null);
  const [notifiedLive, setNotifiedLive] = useState(false);
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCamOn, setIsCamOn] = useState(true);
  const [isAudienceMuted, setIsAudienceMuted] = useState(false);
  const [manualEnded, setManualEnded] = useState(false);
  /** Stops auto-retry when server cannot issue tokens (e.g. missing env on deployed API). */
  const [joinBlocked, setJoinBlocked] = useState(false);
  const joinErrorToastRef = useRef(false);
  const [participantUids, setParticipantUids] = useState(new Set());
  const [hostInfo, setHostInfo] = useState(null);
  const [participantProfiles, setParticipantProfiles] = useState({});
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [showParticipants, setShowParticipants] = useState(false);
  const [isRemovingUid, setIsRemovingUid] = useState(null);
  const [wasRemovedByHost, setWasRemovedByHost] = useState(false);

  const clientRef = useRef(null);
  const chatScrollRef = useRef(null);
  const participantProfilesRef = useRef({});
  const remoteAudioTracksRef = useRef(new Map());
  const localTracksRef = useRef([]);
  const durationTimerRef = useRef(null);
  const leaveStreamRef = useRef(null);
  const appId = useMemo(() => AGORA_APP_ID, []);
  const currentUserId = user?.id || user?.user_id;
  const channelName = routeChannelName || (currentUserId ? `user-${currentUserId}` : "");

  // Authentication guard: redirect to login if unauthenticated user tries to join as audience
  useEffect(() => {
    const isAudience = !isHost;
    const isUnauthenticated = !token || !user;
    
    if (isAudience && isUnauthenticated && routeChannelName) {
      // Build return URL with all query parameters preserved
      const returnUrl = `${location.pathname}${location.search}`;
      const encodedReturnUrl = encodeURIComponent(returnUrl);
      // Redirect to home (which shows AuthNavigator when not logged in) with returnUrl
      navigate(`/?returnUrl=${encodedReturnUrl}`, { replace: true });
    }
  }, [token, user, isHost, routeChannelName, navigate, location.pathname, location.search]);

  const stopTracks = () => {
    localTracksRef.current.forEach((track) => {
      track?.stop?.();
      track?.close?.();
    });
    localTracksRef.current = [];
  };

  const clearDurationTimer = () => {
    if (durationTimerRef.current) {
      clearInterval(durationTimerRef.current);
      durationTimerRef.current = null;
    }
  };

  const leaveStream = async () => {
    try {
      clearDurationTimer();
      setRemainingSec(null);
      stopTracks();
      if (clientRef.current) {
        await clientRef.current.leave();
      }
      if (channelName && currentUserId) {
        await leaveLivePresence({ token, channelName, userId: currentUserId });
      }
    } catch (error) {
      console.error(error);
    } finally {
      clientRef.current = null;
      setJoined(false);
      setRemoteUids([]);
      setIsMicOn(true);
      setIsCamOn(true);
      setIsAudienceMuted(false);
      setParticipantUids(new Set());
      remoteAudioTracksRef.current.clear();
    }
  };
  leaveStreamRef.current = leaveStream;

  const handleEndStream = async () => {
    setManualEnded(true);
    await leaveStream();
  };

  const joinStream = useCallback(async () => {
    if (joinBlocked) return;
    if (!appId) {
      Toast("error", "Missing VITE_AGORA_APP_ID in frontend env.");
      return;
    }
    if (!channelName.trim()) {
      Toast("error", "Channel not ready.");
      return;
    }
    if (currentUserId === undefined || currentUserId === null || String(currentUserId).trim() === "") {
      Toast("error", "Please wait — loading your account.");
      return;
    }

    const role = isHost ? "host" : "audience";
    const uid = Number(currentUserId);
    if (Number.isNaN(uid)) {
      Toast("error", "Invalid user id for stream.");
      return;
    }
    setIsLoading(true);

    try {
      const rtcClient = AgoraRTC.createClient({ mode: "live", codec: "vp8" });
      clientRef.current = rtcClient;

      rtcClient.on("user-joined", (remoteUser) => {
        setParticipantUids((prev) => {
          const next = new Set(prev);
          next.add(String(remoteUser.uid));
          return next;
        });
      });

      rtcClient.on("user-published", async (remoteUser, mediaType) => {
        setParticipantUids((prev) => {
          const next = new Set(prev);
          next.add(String(remoteUser.uid));
          return next;
        });
        await rtcClient.subscribe(remoteUser, mediaType);
        if (mediaType === "video") {
          setRemoteUids((prev) =>
            prev.includes(remoteUser.uid) ? prev : [...prev, remoteUser.uid]
          );
          setTimeout(() => {
            remoteUser.videoTrack?.play(`remote-player-${remoteUser.uid}`);
          }, 40);
        }
        if (mediaType === "audio") {
          if (remoteUser.audioTrack) {
            remoteAudioTracksRef.current.set(String(remoteUser.uid), remoteUser.audioTrack);
            if (!isAudienceMuted) {
              remoteUser.audioTrack.play();
            }
          }
        }
      });

      rtcClient.on("user-left", (remoteUser) => {
        setParticipantUids((prev) => {
          const next = new Set(prev);
          next.delete(String(remoteUser.uid));
          return next;
        });
        setRemoteUids((prev) => prev.filter((item) => item !== remoteUser.uid));
        remoteAudioTracksRef.current.delete(String(remoteUser.uid));
      });

      await rtcClient.setClientRole(role);
      const tokenData = await fetchAgoraRtcToken({
        token,
        channelName: channelName.trim(),
        role,
        uid,
      });
      if (role === "host") {
        setStreamLimits({
          quality: tokenData?.quality,
          maxDurationSec: tokenData?.maxDurationSec,
          badgeTier: tokenData?.badgeTier,
        });
      }

      const rtcToken = tokenData?.token;
      await rtcClient.join(appId, channelName.trim(), rtcToken, uid);
      const presenceData = await joinLivePresence({
        token,
        channelName: channelName.trim(),
        userId: currentUserId,
      });
      if (Array.isArray(presenceData?.participants)) {
        setParticipantUids(new Set(presenceData.participants.map(String)));
      }
      setParticipantUids((prev) => {
        const next = new Set(prev);
        next.add(String(uid));
        return next;
      });

      if (role === "host") {
        const [micTrack, camTrack] = await AgoraRTC.createMicrophoneAndCameraTracks(
          undefined,
          { encoderConfig: encoderConfigForQuality(tokenData?.quality) }
        );
        localTracksRef.current = [micTrack, camTrack];
        await rtcClient.publish(localTracksRef.current);
        camTrack.play("local-player");
        camTrack.play("host-main-player");
        const maxDurationSec = Number(tokenData?.maxDurationSec);
        if (Number.isFinite(maxDurationSec) && maxDurationSec > 0) {
          let secondsLeft = Math.floor(maxDurationSec);
          clearDurationTimer();
          setRemainingSec(secondsLeft);
          durationTimerRef.current = setInterval(() => {
            secondsLeft = Math.max(secondsLeft - 1, 0);
            setRemainingSec(secondsLeft);
            if (secondsLeft === 0) {
              clearDurationTimer();
              Toast("error", "Live stream time limit reached.");
              setManualEnded(true);
              void leaveStreamRef.current?.();
            }
          }, 1000);
        }
        if (!notifiedLive) {
          try {
            await notifyLiveStarted({
              token,
              sender_id: currentUserId,
              channelName: channelName.trim(),
            });
            setNotifiedLive(true);
          } catch (notifyError) {
            console.error("Live notify failed:", notifyError);
          }
        }
      }

      setJoined(true);
      joinErrorToastRef.current = false;
      Toast("success", role === "host" ? "You are live now." : "Joined stream.");
    } catch (error) {
      console.error(error);
      const msg =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        "Unable to join stream";
      const isMissingServerCreds =
        typeof msg === "string" &&
        msg.toLowerCase().includes("agora credentials are missing");

      if (isMissingServerCreds) {
        setJoinBlocked(true);
        if (!joinErrorToastRef.current) {
          joinErrorToastRef.current = true;
          Toast(
            "error",
            "Live stream is disabled: the API server has no Agora App ID / Certificate. Add AGORA_APP_ID and AGORA_APP_CERTIFICATE to that server’s .env and restart."
          );
        }
      } else if (!joinErrorToastRef.current) {
        joinErrorToastRef.current = true;
        Toast("error", msg);
      }
      await leaveStream();
    } finally {
      setIsLoading(false);
    }
  }, [appId, channelName, isHost, token, currentUserId, notifiedLive, joinBlocked, isAudienceMuted]);

  useEffect(() => () => leaveStream(), []);

  useEffect(() => {
    setJoinBlocked(false);
    joinErrorToastRef.current = false;
  }, [routeChannelName]);

  useEffect(() => {
    if (!joined || !channelName || !token) return;
    const interval = setInterval(async () => {
      try {
        const presence = await getLivePresence({ token, channelName });
        if (Array.isArray(presence?.participants)) {
          const participantSet = new Set(presence.participants.map(String));
          setParticipantUids(participantSet);
          if (!isHost && !participantSet.has(String(currentUserId))) {
            setWasRemovedByHost(true);
            setManualEnded(true);
            await leaveStream();
            Toast("error", "You were removed from this live stream by the host.");
          }
        }
      } catch (error) {
        console.error("Presence poll failed:", error);
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [joined, channelName, token, isHost, currentUserId]);

  useEffect(() => {
    const hostIdMatch = String(channelName || "").match(/^user-(\d+)$/);
    const hostId = hostIdMatch?.[1];
    if (!hostId || !token) return;

    const fetchHost = async () => {
      try {
        const { data } = await client.get(`/user/getUser/${hostId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setHostInfo(data?.user || null);
      } catch (error) {
        setHostInfo(null);
      }
    };
    fetchHost();
  }, [channelName, token]);

  useEffect(() => {
    participantProfilesRef.current = participantProfiles;
  }, [participantProfiles]);

  useEffect(() => {
    if (!token || participantUids.size === 0) return;
    let cancelled = false;
    const load = async () => {
      const prev = participantProfilesRef.current;
      const missingUids = Array.from(participantUids).filter((uid) => !prev[String(uid)]);
      if (missingUids.length === 0) return;
      const results = await Promise.all(
        missingUids.map(async (uid) => {
          try {
            const { data } = await client.get(`/user/getUser/${uid}`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            return { uid: String(uid), user: data?.user || { username: `User ${uid}` } };
          } catch {
            return { uid: String(uid), user: { username: `User ${uid}` } };
          }
        })
      );
      if (cancelled) return;
      setParticipantProfiles((p) => {
        const next = { ...p };
        results.forEach(({ uid, user }) => {
          if (!next[uid]) next[uid] = user;
        });
        return next;
      });
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [participantUids, token]);

  useEffect(() => {
    if (
      joinBlocked ||
      manualEnded ||
      wasRemovedByHost ||
      joined ||
      isLoading ||
      !channelName ||
      currentUserId === undefined ||
      currentUserId === null ||
      String(currentUserId).trim() === ""
    ) {
      return;
    }
    joinStream();
  }, [joinBlocked, manualEnded, wasRemovedByHost, joined, isLoading, channelName, currentUserId, joinStream]);

  useEffect(() => {
    if (!joined || !channelName || !currentUserId) return;

    socketService.connect(currentUserId);

    const onHistory = (data) => {
      if (data?.channelName === channelName) {
        setChatMessages(data.messages || []);
      }
    };
    const onMessage = (payload) => {
      if (payload?.channelName === channelName) {
        setChatMessages((prev) => [...prev, payload]);
      }
    };
    const onError = (data) => {
      if (data?.message) Toast("error", data.message);
    };

    socketService.on("live_stream_chat_history", onHistory);
    socketService.on("live_stream_chat_message", onMessage);
    socketService.on("live_stream_error", onError);
    socketService.emit("join_live_stream", { channelName });

    return () => {
      socketService.emit("leave_live_stream", { channelName });
      socketService.off("live_stream_chat_history");
      socketService.off("live_stream_chat_message");
      socketService.off("live_stream_error");
    };
  }, [joined, channelName, currentUserId]);

  useEffect(() => {
    setChatMessages([]);
  }, [channelName]);

  useEffect(() => {
    chatScrollRef.current?.scrollTo({ top: chatScrollRef.current.scrollHeight, behavior: "smooth" });
  }, [chatMessages]);

  const sendLiveChat = (e) => {
    e?.preventDefault();
    const text = chatInput.trim();
    if (!text || !joined || !channelName) return;
    const username = user?.username || `User ${currentUserId}`;
    const senderImage =
      user?.image || user?.profile_image || user?.user_image || user?.userimage || null;
    socketService.emit("live_stream_chat", {
      channelName,
      content: text,
      username,
      senderImage,
    });
    setChatInput("");
  };

  const toggleMic = async () => {
    const micTrack = localTracksRef.current[0];
    if (!micTrack) return;
    const nextValue = !isMicOn;
    await micTrack.setEnabled(nextValue);
    setIsMicOn(nextValue);
  };

  const toggleCam = async () => {
    const camTrack = localTracksRef.current[1];
    if (!camTrack) return;
    const nextValue = !isCamOn;
    await camTrack.setEnabled(nextValue);
    setIsCamOn(nextValue);
  };

  const toggleAudienceMute = () => {
    const nextMuted = !isAudienceMuted;
    setIsAudienceMuted(nextMuted);
    remoteAudioTracksRef.current.forEach((audioTrack) => {
      if (!audioTrack) return;
      if (nextMuted) {
        audioTrack.stop();
      } else {
        audioTrack.play();
      }
    });
  };
  
  const handleRemoveParticipant = async (uid) => {
    const targetUid = String(uid);
    if (!isHost || !targetUid || targetUid === String(currentUserId)) return;
    const profile = participantProfiles[targetUid];
    const name = profile?.username || `User ${targetUid}`;
    const ok = window.confirm(`Remove ${name} from the live stream?`);
    if (!ok) return;
    try {
      setIsRemovingUid(targetUid);
      await leaveLivePresence({ token, channelName, userId: targetUid });
      setParticipantUids((prev) => {
        const next = new Set(prev);
        next.delete(targetUid);
        return next;
      });
      Toast("success", `${name} removed from stream.`);
    } catch (error) {
      console.error(error);
      Toast("error", "Failed to remove participant.");
    } finally {
      setIsRemovingUid(null);
    }
  };

  const peopleCount = Math.max(participantUids.size, joined ? 1 : 0);
  const audienceCount = Math.max(peopleCount - 1, 0);
  const minutesLeft = remainingSec === null ? null : Math.ceil(remainingSec / 60);
  const hostDisplayName = hostInfo?.username || "Host";
  const hostImage =
    hostInfo?.image || hostInfo?.profile_image || hostInfo?.user_image || hostInfo?.userimage;
  const sortedParticipantUids = Array.from(participantUids);
  const channelHostUid = String(channelName || "").match(/^user-(\d+)$/)?.[1] || String(currentUserId || "");

  return (
    <div className="w-full bg-black text-white px-3 py-2 md:px-4">
      <div className="w-full max-w-[1500px] mx-auto flex flex-col gap-2">
        {joinBlocked && (
          <div className="rounded-xl border border-amber-500/50 bg-amber-950/40 px-4 py-3 text-sm text-amber-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <span>
              The API at your app’s base URL cannot create Agora tokens. Set{" "}
              <code className="text-amber-200">AGORA_APP_ID</code> and{" "}
              <code className="text-amber-200">AGORA_APP_CERTIFICATE</code> on that server’s environment,
              redeploy/restart, then retry.
            </span>
            <button
              type="button"
              onClick={() => {
                joinErrorToastRef.current = false;
                setJoinBlocked(false);
                setManualEnded(false);
              }}
              className="px-3 py-1.5 rounded-md bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold whitespace-nowrap"
            >
              Retry join
            </button>
          </div>
        )}
        <div className="flex items-center justify-between rounded-2xl bg-black border border-white/10 px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="p-2 rounded-full border border-white/20 bg-white/5 hover:bg-white/10 text-gray-200 hover:text-white transition-colors"
              aria-label="Back"
            >
              <FaArrowLeft size={12} />
            </button>
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse"></span>
            <span className="text-sm font-semibold">LIVE</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <button
              onClick={() => setShowParticipants((prev) => !prev)}
              title={showParticipants ? "Hide Participants" : "View Participants"}
              aria-label={showParticipants ? "Hide Participants" : "View Participants"}
              className="px-3 py-1.5 rounded-lg text-xs md:text-sm bg-white/10 hover:bg-white/20 border border-white/20"
            >
              <span className="inline-flex items-center gap-2">
                <FaUsers />
                <span>{peopleCount}</span>
              </span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2">
          <div className="lg:col-span-9 relative h-[56vh] md:h-[62vh] rounded-2xl bg-black overflow-hidden border border-white/10 shadow-xl">
            {/* Mobile: Participants shown in video section */}
            <div
              className={`lg:hidden absolute right-0 top-0 bottom-0 w-5/12 bg-black shadow-2xl transition-transform duration-300 ease-in-out z-20 rounded-r-2xl ${
                showParticipants ? "translate-x-0" : "translate-x-full"
              }`}
            >
              <div className="h-full flex flex-col p-3">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-gray-200">
                    Participants ({peopleCount})
                  </p>
                  <button
                    onClick={() => setShowParticipants(false)}
                    className="text-gray-400 hover:text-white"
                    aria-label="Close participants"
                  >
                    ✕
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto flex flex-col gap-2 pr-1">
                  {sortedParticipantUids.length === 0 ? (
                    <span className="text-xs text-gray-400">No participants yet.</span>
                  ) : (
                    sortedParticipantUids.map((uid) => {
                      const profile = participantProfiles[String(uid)];
                      const name = profile?.username || `User ${uid}`;
                      const image =
                        profile?.image ||
                        profile?.profile_image ||
                        profile?.user_image ||
                        profile?.userimage;
                      return (
                        <div
                          key={String(uid)}
                          className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-white/5 border border-white/10"
                        >
                          {image ? (
                            <img src={image} alt={name} className="w-7 h-7 rounded-full object-cover" />
                          ) : (
                            <div className="w-7 h-7 rounded-full bg-yellow-500 text-black text-xs font-semibold flex items-center justify-center">
                              {name?.charAt(0)?.toUpperCase() || "U"}
                            </div>
                          )}
                          <span className="text-xs font-medium text-gray-100 truncate flex-1">{name}</span>
                          {isHost && String(uid) !== String(channelHostUid) && (
                            <button
                              type="button"
                              onClick={() => handleRemoveParticipant(uid)}
                              disabled={isRemovingUid === String(uid)}
                              className="text-[10px] px-2 py-1 rounded-md border border-red-500/60 text-red-300 hover:bg-red-500/20 disabled:opacity-40"
                            >
                              {isRemovingUid === String(uid) ? "..." : "Remove"}
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
            {isHost ? (
              <div className="h-full p-3">
                <div className="h-full rounded-xl overflow-hidden">
                  <div id="host-main-player" className="w-full h-full bg-black" />
                </div>
              </div>
            ) : remoteUids.length > 0 ? (
              <div className="h-full p-3">
                {remoteUids.map((uid) => (
                  <div key={String(uid)} className="h-full rounded-xl overflow-hidden">
                    <div id={`remote-player-${uid}`} className="w-full h-full bg-black" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-300 text-sm">
                {isLoading ? "Connecting..." : "Waiting for stream..."}
              </div>
            )}
            {!isHost && (
              <div className="absolute right-3 top-3 rounded-lg border border-white/20 bg-black shadow-xl px-3 py-2 flex items-center gap-2">
                {(() => {
                  const hostBadgeTier = getBadgeTier(hostInfo) || (String(channelHostUid) === String(currentUserId) ? getBadgeTier(user) : null);
                  const hostRing = hostBadgeTier ? getBadgeRingClass(hostBadgeTier) : "";
                  return hostImage ? (
                    <img src={hostImage} alt={hostDisplayName} className={`w-8 h-8 rounded-full object-cover ${hostRing}`} />
                  ) : (
                    <div className={`w-8 h-8 rounded-full bg-yellow-500 text-black flex items-center justify-center font-semibold text-xs ${hostRing}`}>
                      {hostDisplayName?.charAt(0)?.toUpperCase() || "H"}
                    </div>
                  );
                })()}
                <div>
                  <p className="text-xs text-gray-300">Host</p>
                  <div className="flex items-center gap-1">
                    <p className="text-sm font-semibold">{hostDisplayName}</p>
                    {(() => {
                      const hostBadgeTier = getBadgeTier(hostInfo) || (String(channelHostUid) === String(currentUserId) ? getBadgeTier(user) : null);
                      return hostBadgeTier ? <BadgeIcon tier={hostBadgeTier} size="xs" /> : null;
                    })()}
                  </div>
                </div>
              </div>
            )}
            {/* Mobile Controls - shown only on mobile, positioned on left */}
            <div className="lg:hidden absolute left-3 top-3 flex flex-row gap-2 z-10">
              {isHost && (
                <>
                  {streamLimits && minutesLeft !== null && (
                    <span className="self-center text-[10px] text-gray-200">
                      {streamLimits.quality || "480p"} · {minutesLeft}m left
                    </span>
                  )}
                  <button
                    onClick={toggleMic}
                    disabled={!joined}
                    title={isMicOn ? "Mute microphone" : "Unmute microphone"}
                    aria-label={isMicOn ? "Mute microphone" : "Unmute microphone"}
                    className={`h-10 w-10 inline-flex items-center justify-center rounded-lg text-xs font-semibold border ${
                      isMicOn ? "bg-white/10 border-white/20" : "bg-red-600 border-red-600"
                    } disabled:opacity-40`}
                  >
                    {isMicOn ? <FaMicrophoneSlash size={14} /> : <FaMicrophone size={14} />}
                  </button>
                  <button
                    onClick={toggleCam}
                    disabled={!joined}
                    title={isCamOn ? "Turn camera off" : "Turn camera on"}
                    aria-label={isCamOn ? "Turn camera off" : "Turn camera on"}
                    className={`h-10 w-10 inline-flex items-center justify-center rounded-lg text-xs font-semibold border ${
                      isCamOn ? "bg-white/10 border-white/20" : "bg-red-600 border-red-600"
                    } disabled:opacity-40`}
                  >
                    {isCamOn ? <FaVideoSlash size={14} /> : <FaVideo size={14} />}
                  </button>
                </>
              )}
              {!isHost && (
                <button
                  onClick={toggleAudienceMute}
                  disabled={!joined}
                  title={isAudienceMuted ? "Unmute Stream" : "Mute Stream"}
                  aria-label={isAudienceMuted ? "Unmute Stream" : "Mute Stream"}
                  className={`h-10 w-10 inline-flex items-center justify-center rounded-lg text-xs font-semibold border ${
                    isAudienceMuted ? "bg-red-600 border-red-600" : "bg-white/10 border-white/20"
                  } disabled:opacity-40`}
                >
                  {isAudienceMuted ? <FaVolumeUp size={14} /> : <FaVolumeMute size={14} />}
                </button>
              )}
              <button
                onClick={handleEndStream}
                disabled={!joined}
                title="End Stream"
                aria-label="End Stream"
                className="h-10 w-10 inline-flex items-center justify-center rounded-lg text-xs font-semibold border border-red-600 bg-red-600 hover:bg-red-700 disabled:opacity-40"
              >
                <FaPhoneSlash size={14} />
              </button>
            </div>
          </div>

          <div className="lg:col-span-3 relative flex flex-col rounded-2xl bg-black border border-white/10 px-3 py-3 h-[50vh] md:h-[62vh] min-h-[300px] shadow-xl overflow-hidden">
            {/* Chat Section */}
            <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
              <p className="text-sm font-semibold text-gray-200 mb-2 shrink-0">Live chat</p>
              <div
                ref={chatScrollRef}
                className="flex-1 overflow-y-auto overflow-x-hidden space-y-2 pr-1 min-h-0 rounded-lg bg-black/20 p-2 scrollbar-thin scrollbar-thumb-white/20"
              >
                {chatMessages.length === 0 ? (
                  <p className="text-xs text-gray-500">No messages yet. Say hello!</p>
                ) : (
                  chatMessages.map((m) => {
                    const mine = String(m.senderId) === String(currentUserId);
                    const mBadgeTier = getBadgeTier(m) || (mine ? getBadgeTier(user) : null);
                    const mRing = mBadgeTier ? getBadgeRingClass(mBadgeTier) : "";
                    return (
                      <div
                        key={m.id}
                        className={`flex gap-2 ${mine ? "flex-row-reverse" : ""}`}
                      >
                        {m.senderImage ? (
                          <img
                            src={m.senderImage}
                            alt=""
                            className={`w-7 h-7 rounded-full object-cover flex-shrink-0 ${mRing}`}
                          />
                        ) : (
                          <div className={`w-7 h-7 rounded-full bg-white/20 text-[10px] font-bold flex items-center justify-center flex-shrink-0 ${mRing}`}>
                            {(m.username || "?").charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div
                          className={`max-w-[80%] rounded-lg px-2 py-1.5 text-xs ${
                            mine ? `${theme.bgColor} text-white` : "bg-white/10 text-gray-100"
                          }`}
                        >
                          {!mine && (
                            <p className="text-[10px] font-semibold text-gray-400 mb-0.5 flex items-center gap-1">
                              <span>{m.username}</span>
                              {mBadgeTier && <BadgeIcon tier={mBadgeTier} size="xs" />}
                            </p>
                          )}
                          <p className="break-words whitespace-pre-wrap">{m.content}</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              <form onSubmit={sendLiveChat} className="flex gap-2 mt-2 flex-shrink-0">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={joined ? "Write message" : "Join stream to chat"}
                  disabled={!joined}
                  maxLength={2000}
                  className="flex-1 px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-sm text-white placeholder:text-gray-500 disabled:opacity-50 focus:outline-none focus:border-white/40"
                />
                <button
                  type="submit"
                  disabled={!joined || !chatInput.trim()}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold text-white ${theme.bgColor} disabled:opacity-40`}
                >
                  Send
                </button>
              </form>
            </div>
            {/* Desktop: Participants shown in chat section */}
            <div
              className={`hidden lg:block absolute top-0 right-0 h-full w-[78%] max-w-[240px] bg-black border-l border-white/10 shadow-2xl transition-transform duration-300 ease-in-out z-20 ${
                showParticipants ? "translate-x-0" : "translate-x-full"
              }`}
            >
              <div className="h-full flex flex-col p-3">
                <p className="text-xs font-semibold text-gray-200 mb-2">
                  Participants ({peopleCount})
                </p>
                <div className="flex-1 overflow-y-auto flex flex-col gap-2 pr-1">
                  {sortedParticipantUids.length === 0 ? (
                    <span className="text-xs text-gray-400">No participants yet.</span>
                  ) : (
                    sortedParticipantUids.map((uid) => {
                      const profile = participantProfiles[String(uid)];
                      const name = profile?.username || `User ${uid}`;
                      const image =
                        profile?.image ||
                        profile?.profile_image ||
                        profile?.user_image ||
                        profile?.userimage;
                      const pIsSelf = String(uid) === String(currentUserId);
                      const pBadgeTier = getBadgeTier(profile) || (pIsSelf ? getBadgeTier(user) : null);
                      const pRing = pBadgeTier ? getBadgeRingClass(pBadgeTier) : "";
                      return (
                        <div
                          key={String(uid)}
                          className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-white/5 border border-white/10"
                        >
                          {image ? (
                            <img src={image} alt={name} className={`w-7 h-7 rounded-full object-cover ${pRing}`} />
                          ) : (
                            <div className={`w-7 h-7 rounded-full bg-yellow-500 text-black text-xs font-semibold flex items-center justify-center ${pRing}`}>
                              {name?.charAt(0)?.toUpperCase() || "U"}
                            </div>
                          )}
                          <span className="text-xs font-medium text-gray-100 truncate flex-1 flex items-center gap-1 min-w-0">
                            <span className="truncate">{name}</span>
                            {pBadgeTier && <BadgeIcon tier={pBadgeTier} size="xs" />}
                          </span>
                          {isHost && String(uid) !== String(channelHostUid) && (
                            <button
                              type="button"
                              onClick={() => handleRemoveParticipant(uid)}
                              disabled={isRemovingUid === String(uid)}
                              className="text-[10px] px-2 py-1 rounded-md border border-red-500/60 text-red-300 hover:bg-red-500/20 disabled:opacity-40"
                            >
                              {isRemovingUid === String(uid) ? "..." : "Remove"}
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Desktop Controls - shown only on lg+, hidden on mobile */}
        <div className="hidden lg:flex relative z-30 -mt-2 px-4 pt-0 pb-2 min-h-[48px] items-center overflow-visible">
          <div className="flex flex-wrap items-start justify-center gap-2.5 w-full">
            {isHost && (
              <>
                {streamLimits && minutesLeft !== null && (
                  <span className="self-center text-xs text-gray-300">
                    {streamLimits.quality || "480p"} · {minutesLeft}m left
                  </span>
                )}
                <button
                  onClick={toggleMic}
                  disabled={!joined}
                  title={isMicOn ? "Mute microphone" : "Unmute microphone"}
                  aria-label={isMicOn ? "Mute microphone" : "Unmute microphone"}
                  className={`h-11 min-w-[96px] px-4 inline-flex items-center justify-center rounded-lg text-sm font-semibold border ${
                    isMicOn ? "bg-white/10 border-white/20" : "bg-red-600 border-red-600"
                  } disabled:opacity-40`}
                >
                  {isMicOn ? <FaMicrophoneSlash size={16} /> : <FaMicrophone size={16} />}
                </button>
                <button
                  onClick={toggleCam}
                  disabled={!joined}
                  title={isCamOn ? "Turn camera off" : "Turn camera on"}
                  aria-label={isCamOn ? "Turn camera off" : "Turn camera on"}
                  className={`h-11 min-w-[96px] px-4 inline-flex items-center justify-center rounded-lg text-sm font-semibold border ${
                    isCamOn ? "bg-white/10 border-white/20" : "bg-red-600 border-red-600"
                  } disabled:opacity-40`}
                >
                  {isCamOn ? <FaVideoSlash size={16} /> : <FaVideo size={16} />}
                </button>
              </>
            )}
            {!isHost && (
              <button
                onClick={toggleAudienceMute}
                disabled={!joined}
                title={isAudienceMuted ? "Unmute Stream" : "Mute Stream"}
                aria-label={isAudienceMuted ? "Unmute Stream" : "Mute Stream"}
                className={`h-11 min-w-[120px] px-4 inline-flex items-center justify-center rounded-lg text-sm font-semibold border ${
                  isAudienceMuted ? "bg-red-600 border-red-600" : "bg-white/10 border-white/20"
                } disabled:opacity-40`}
              >
                {isAudienceMuted ? <FaVolumeUp size={16} /> : <FaVolumeMute size={16} />}
              </button>
            )}
            <button
              onClick={handleEndStream}
              disabled={!joined}
              title="End Stream"
              aria-label="End Stream"
              className="h-11 min-w-[96px] px-4 inline-flex items-center justify-center rounded-lg text-sm font-semibold border border-red-600 bg-red-600 hover:bg-red-700 disabled:opacity-40"
            >
              <FaPhoneSlash size={16} />
            </button>
            {!joined && (
              <button
                onClick={joinStream}
                disabled={isLoading}
                className={`h-11 min-w-[96px] px-4 inline-flex items-center justify-center rounded-lg text-sm font-semibold border border-white/20 text-white ${theme.bgColor} disabled:opacity-40`}
              >
                {isLoading ? "Connecting..." : "Join"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveStream;
