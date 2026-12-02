import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getLiveStreamTopics } from "../../services/liveStream/streamTopics";
import { useSelector } from "react-redux";
import { getLivePresence } from "../../services/liveStream/agora";
import { Toast } from "../../components/theme/Toast";
import { client } from "../../configs/client";
import { FaShare, FaCrown } from "react-icons/fa6";
import LiveStreamShareModal from "../../components/modal/LiveStreamShareModal";
import { useLiveStreamShare } from "../../hooks/useLiveStreamShare";
import BadgeIcon, { getBadgeRingClass } from "../../components/ui/BadgeIcon";
import { getBadgeTier } from "../../utils/badgePlans";
import { isUserPremium } from "../../configs/subscriptionKeys";

const StreamList = () => {
  const navigate = useNavigate();
  const theme = useSelector((state) => state.theme);
  const { token } = useSelector((state) => state.auth);
  const { user } = useSelector((state) => state.user);
  const [streams, setStreams] = useState([]);
  const [statusMap, setStatusMap] = useState({});
  const { isOpen, streamData, openShareModal, closeShareModal } = useLiveStreamShare();
  const visibleStreams = streams.filter((stream) => statusMap[stream.channelName]?.isLive);
  
  const extractParticipantIds = (presencePayload) => {
    const raw =
      presencePayload?.participants ||
      presencePayload?.data?.participants ||
      presencePayload?.data?.presence?.participants ||
      [];
    if (!Array.isArray(raw)) return [];
    return raw
      .map((item) => {
        if (item === null || item === undefined) return null;
        if (typeof item === "object") {
          return String(item.userId || item.user_id || item.uid || item.id || "").trim() || null;
        }
        return String(item).trim() || null;
      })
      .filter(Boolean);
  };
  
  const extractParticipantCount = (presencePayload, participants) => {
    const rawCount =
      presencePayload?.participantsCount ??
      presencePayload?.participantCount ??
      presencePayload?.count ??
      presencePayload?.data?.participantsCount ??
      presencePayload?.data?.participantCount ??
      presencePayload?.data?.count ??
      presencePayload?.data?.presence?.participantsCount ??
      presencePayload?.data?.presence?.participantCount;
    const numericCount = Number(rawCount);
    if (Number.isFinite(numericCount) && numericCount >= 0) return numericCount;
    return Array.isArray(participants) ? participants.length : 0;
  };
  
  const isLiveFromPresence = (presencePayload, hostUid, participants) => {
    const byFlag = Boolean(
      presencePayload?.isLive ||
        presencePayload?.live ||
        presencePayload?.hostLive ||
        presencePayload?.host_present ||
        presencePayload?.data?.isLive ||
        presencePayload?.data?.live ||
        presencePayload?.data?.hostLive ||
        presencePayload?.data?.host_present ||
        presencePayload?.data?.presence?.isLive ||
        presencePayload?.data?.presence?.live ||
        presencePayload?.data?.presence?.hostLive ||
        presencePayload?.data?.presence?.host_present
    );
    const isHostPresent = hostUid ? participants.includes(hostUid) : false;
    const participantCount = extractParticipantCount(presencePayload, participants);
    return byFlag || isHostPresent || participantCount > 0;
  };

  useEffect(() => {
    const loadStreams = async () => {
      // Fallback to local storage when user/token are not available.
      if (!token || !user?.id) {
        const stored = getLiveStreamTopics();
        setStreams(stored);
        return stored;
      }

      try {
        const { data } = await client.get(`/notification/getAllNotificationsByUser/${user.id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const all = Array.isArray(data?.AllNotifications) ? data.AllNotifications : [];
        const liveNotifications = all.filter(
          (item) => item?.moduletype === "live_stream" && item?.action
        );

        const mapped = liveNotifications.map((item) => ({
          channelName: String(item.action).trim(),
          topic: item.title || item.content || "Untitled Stream",
          hostId: item.sender_id || item.senderId || null,
          hostName: item.sender_username || item.sender_name || "Host",
          hostImage:
            item.sender_image || item.senderImage || item.image || null,
          updatedAt: item.notification_created_at || item.created_at || null,
          host: {
            id: item.sender_id || item.senderId,
            username: item.sender_username || item.sender_name,
            name: item.sender_username || item.sender_name,
            badge: item.sender_badge || item.badge || item.user_badge || item.sender?.badge,
            is_subscribed: item.sender_is_subscribed ?? item.is_subscribed ?? item.sender?.is_subscribed,
            badge_subscription_key: item.sender_badge_subscription_key || item.badge_subscription_key || item.sender?.badge_subscription_key,
          },
          badge: item.sender_badge || item.badge || item.user_badge,
          is_subscribed: item.sender_is_subscribed ?? item.is_subscribed,
          badge_subscription_key: item.sender_badge_subscription_key || item.badge_subscription_key,
        }));

        // Deduplicate by channel (latest first)
        const dedupMap = new Map();
        mapped.forEach((item) => {
          if (!dedupMap.has(item.channelName)) dedupMap.set(item.channelName, item);
        });
        let list = Array.from(dedupMap.values());

        // Fetch user's following list to strictly enforce stream visibility (followers only)
        try {
          const { data: followData } = await client.get(`/follower/followers/${user.id}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const followingList = Array.isArray(followData?.following) ? followData.following : [];
          const followedUserIds = new Set(
            followingList.map((item) => String(item?.user_id || item?.id)).filter(Boolean)
          );

          list = list.filter((stream) => {
            const isHost =
              String(stream.hostId || stream.host?.id || "") === String(user.id) ||
              String(stream.channelName || "").trim() === `user-${user.id}`;
            if (isHost) return true; // Always allow host to view own live stream
            const hostId = String(stream.hostId || stream.host?.id || "").trim();
            return hostId ? followedUserIds.has(hostId) : false;
          });
        } catch (followErr) {
          console.error("Error fetching user following list for stream filtering:", followErr);
        }

        setStreams(list);
        return list;
      } catch (error) {
        const stored = getLiveStreamTopics();
        setStreams(stored);
        return stored;
      }
    };

    const refreshStatuses = async () => {
      const currentStreams = await loadStreams();
      const entries = await Promise.all(
        currentStreams.map(async (stream) => {
          try {
            const presence = await getLivePresence({ token, channelName: stream.channelName });
            const participants = extractParticipantIds(presence);
            const hostUid = String(stream.hostId || "").trim();
            const isLive = isLiveFromPresence(presence, hostUid, participants);
            const participantsCount = extractParticipantCount(presence, participants);
            return [stream.channelName, { isLive, participantsCount }];
          } catch (error) {
            return [stream.channelName, { isLive: false, participantsCount: 0 }];
          }
        })
      );
      setStatusMap(Object.fromEntries(entries));
    };

    refreshStatuses();
  }, [token, user?.id]);

  const handleShare = async (e, stream) => {
    e.stopPropagation();
    const params = new URLSearchParams({
      role: "audience",
      topic: stream.topic || "Untitled Stream",
    });
    const link = `${window.location.origin}/live-stream/${stream.channelName}?${params.toString()}`;

    // Open the custom LiveStreamShareModal
    openShareModal(
      link,
      stream.topic || "Wotchagotcha Live Stream",
      `Join ${stream.hostName}'s live stream on Wotchagotcha!`,
      "all"
    );
  };

  const handleOpenStream = async (stream) => {
    try {
      const presence = await getLivePresence({ token, channelName: stream.channelName });
      const participants = extractParticipantIds(presence);
      const hostUid = String(stream.hostId || "").trim();
      const isLive = isLiveFromPresence(presence, hostUid, participants);
      if (!isLive) {
        // Do not hard-block navigation when backend presence shape is uncertain.
        Toast("error", "Live status looks offline. Opening stream anyway...");
      }
      navigate(
        `/live-stream/${stream.channelName}?role=audience&topic=${encodeURIComponent(
          stream.topic || "Untitled Stream"
        )}`
      );
    } catch (error) {
      Toast("error", "Unable to verify stream status. Please try again.");
    }
  };

  return (
    <div className="w-full px-5 py-4">
      <div className="mb-4">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white transition-colors mb-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>
        <h1 className="text-2xl font-bold text-black dark:text-white">Live Streams</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Click any stream card to join as audience.
        </p>
      </div>

      {visibleStreams.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 dark:border-gray-700 p-8 text-center text-gray-500">
          No live streams are active right now.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleStreams.map((stream) => {
            const isSelfHost = user?.id && (
              String(stream.hostId || stream.host?.id || "") === String(user.id) ||
              (stream.hostName && String(stream.hostName).toLowerCase().trim() === String(user.username || user.name || "").toLowerCase().trim())
            );
            const sBadgeTier =
              getBadgeTier(stream.host) ||
              getBadgeTier(stream) ||
              (isSelfHost ? getBadgeTier(user) : null);
            const isPremiumHost = !sBadgeTier && (
              stream.host?.is_premium || stream.is_premium || (isSelfHost && isUserPremium(user))
            );
            const sRing = sBadgeTier
              ? getBadgeRingClass(sBadgeTier)
              : isPremiumHost
              ? "ring-2 ring-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.5)]"
              : "";
            return (
            <div
              key={stream.channelName}
              className="relative rounded-xl border border-white/10 bg-black p-4 hover:bg-white/[0.02] transition-all shadow-lg group cursor-pointer"
              onClick={() => handleOpenStream(stream)}
            >
              <div className="flex items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-3 min-w-0">
                  {stream.hostImage ? (
                    <img
                      src={stream.hostImage}
                      alt={stream.hostName || "Host"}
                      className={`w-10 h-10 rounded-full object-cover ${sRing}`}
                    />
                  ) : (
                    <div className={`w-10 h-10 rounded-full bg-yellow-500 text-black font-semibold flex items-center justify-center ${sRing}`}>
                      {(stream.hostName || "H").charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <p className="text-sm font-semibold text-white truncate">
                        {stream.hostName || "Host"}
                      </p>
                      {sBadgeTier && <BadgeIcon tier={sBadgeTier} size="xs" />}
                      {!sBadgeTier && isPremiumHost && (
                        <FaCrown className="text-yellow-500 w-3.5 h-3.5 flex-shrink-0" title="Premium User" />
                      )}
                    </div>
                    <p className="text-xs text-gray-400 truncate">{stream.channelName}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => handleShare(e, stream)}
                  className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
                  title="Share Stream"
                >
                  <FaShare className="w-4 h-4" />
                </button>
              </div>
              
              <h2 className="text-base font-bold text-white line-clamp-2 mb-3">
                {stream.topic || "Untitled Stream"}
              </h2>
              <div className="flex items-center justify-between">
                <span
                  className={`inline-block px-3 py-1 text-xs rounded-full text-white ${theme.bgColor}`}
                >
                  Watch Stream
                </span>
                <span
                  className={`text-xs px-2 py-1 rounded-full ${
                    statusMap[stream.channelName]?.isLive
                      ? "bg-green-600/20 text-green-300 border border-green-500/40"
                      : "bg-gray-600/20 text-gray-300 border border-gray-500/40"
                  }`}
                >
                  {statusMap[stream.channelName]?.isLive ? "Live" : "Offline"}
                </span>
              </div>
            </div>
          );
          })}
        </div>
      )}

      <LiveStreamShareModal
        isOpen={isOpen}
        onClose={closeShareModal}
        streamUrl={streamData.url}
        streamTitle={streamData.title}
        streamDescription={streamData.description}
        platform={streamData.platforms}
      />
    </div>
  );
};

export default StreamList;
