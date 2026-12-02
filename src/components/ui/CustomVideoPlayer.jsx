import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  FaPlay,
  FaPause,
  FaRedo,
  FaVolumeUp,
  FaVolumeMute,
  FaVolumeDown,
  FaExpand,
  FaCompress,
  FaCog,
  FaCheck,
  FaTimes,
  FaCopy,
} from "react-icons/fa";
import {
  MdReplay10,
  MdForward10,
  MdClosedCaption,
  MdClosedCaptionOff,
  MdCast,
  MdCastConnected,
  MdAspectRatio,
} from "react-icons/md";
import { Spinner } from "../theme/Loader";

/**
 * Format seconds to MM:SS or HH:MM:SS
 */
const formatTime = (timeInSeconds) => {
  if (isNaN(timeInSeconds) || timeInSeconds < 0) return "00:00";
  const hours = Math.floor(timeInSeconds / 3600);
  const minutes = Math.floor((timeInSeconds % 3600) / 60);
  const seconds = Math.floor(timeInSeconds % 60);

  if (hours > 0) {
    return `${hours.toString().padStart(2, "0")}:${minutes
      .toString()
      .padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  }
  return `${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}`;
};

/**
 * Parse VTT timestamp string into seconds
 */
const parseVttTimestamp = (str) => {
  if (!str) return 0;
  const clean = str.trim().replace(",", ".");
  const parts = clean.split(":");
  if (parts.length === 3) {
    const h = parseFloat(parts[0]) || 0;
    const m = parseFloat(parts[1]) || 0;
    const s = parseFloat(parts[2]) || 0;
    return h * 3600 + m * 60 + s;
  }
  if (parts.length === 2) {
    const m = parseFloat(parts[0]) || 0;
    const s = parseFloat(parts[1]) || 0;
    return m * 60 + s;
  }
  return parseFloat(clean) || 0;
};

/**
 * Parse standard WebVTT text into cue array [{ start, end, text }]
 */
const parseWebVttText = (vttText) => {
  if (!vttText || typeof vttText !== "string") return [];
  const lines = vttText.split(/\r?\n/);
  const cues = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();
    if (line.includes("-->")) {
      const arrowParts = line.split("-->");
      const startSec = parseVttTimestamp(arrowParts[0]);
      const endSec = parseVttTimestamp(arrowParts[1].trim().split(/\s+/)[0]);
      i++;
      const textLines = [];
      while (i < lines.length && lines[i].trim() !== "") {
        textLines.push(lines[i].trim());
        i++;
      }
      if (textLines.length > 0) {
        cues.push({
          start: startSec,
          end: endSec,
          text: textLines.join(" "),
        });
      }
    } else {
      i++;
    }
  }
  return cues;
};

export default function CustomVideoPlayer({
  src,
  poster,
  autoPlay = true,
  loop = false,
  muted = false,
  className = "",
  videoClassName = "",
  onEnded,
  onPlay,
  onPause,
  onTimeUpdate,
  captions = [],
  onCaptionsChange,
  showTopBarControls = false,
  hideCast = false,
  onCastClick,
  onInfoClick,
  onMoreClick,
  customCenterControls = null,
  hideDefaultOverlay = false,
}) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const timelineRef = useRef(null);
  const controlsTimeoutRef = useRef(null);
  const lastTapRef = useRef({ time: 0, x: 0 });
  const lastCaptionSrcRef = useRef(null);

  // State
  const [isPlaying, setIsPlaying] = useState(false);
  const [isEnded, setIsEnded] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedPercent, setBufferedPercent] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(muted);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenFitMode, setFullscreenFitMode] = useState("cover");
  const [showControls, setShowControls] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [captionsEnabled, setCaptionsEnabled] = useState(false);
  const [activeCueText, setActiveCueText] = useState("");
  const [parsedCues, setParsedCues] = useState([]);
  const [isDraggingTimeline, setIsDraggingTimeline] = useState(false);
  const [hoverTime, setHoverTime] = useState(null);
  const [hoverPosition, setHoverPosition] = useState(0);
  const [skipAnimation, setSkipAnimation] = useState(null); // 'backward' | 'forward'
  const [isCastingAvailable, setIsCastingAvailable] = useState(false);

  const [showCastModal, setShowCastModal] = useState(false);

  // Check Casting / Remote Playback support
  useEffect(() => {
    if (videoRef.current && "remote" in videoRef.current) {
      try {
        videoRef.current.remote
          .watchAvailability((available) => {
            setIsCastingAvailable(available);
          })
          .catch(() => {
            setIsCastingAvailable(true); // default true if watchAvailability not fully permitted
          });
      } catch (e) {
        setIsCastingAvailable(true);
      }
    } else if (
      window.WebKitPlaybackTargetAvailabilityEvent ||
      "WebKitPlaybackTargetAvailabilityEvent" in window
    ) {
      setIsCastingAvailable(true);
    } else {
      setIsCastingAvailable(true); // Always render cast icon for user convenience
    }
  }, []);

  // Handle auto-hide controls
  const triggerShowControls = useCallback(() => {
    setShowControls(true);
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }
    if (isPlaying) {
      controlsTimeoutRef.current = setTimeout(() => {
        if (!showSettings && !isDraggingTimeline) {
          setShowControls(false);
        }
      }, 3500);
    }
  }, [isPlaying, showSettings, isDraggingTimeline]);

  useEffect(() => {
    triggerShowControls();
    return () => {
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    };
  }, [isPlaying, triggerShowControls]);

  // Sync fullscreen state
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener(
        "webkitfullscreenchange",
        handleFullscreenChange
      );
    };
  }, []);

  // Play / Pause toggle
  const togglePlay = useCallback(() => {
    if (!videoRef.current) return;
    if (isEnded) {
      videoRef.current.currentTime = 0;
      setIsEnded(false);
      videoRef.current.play();
      return;
    }
    if (videoRef.current.paused) {
      videoRef.current.play();
    } else {
      videoRef.current.pause();
    }
    triggerShowControls();
  }, [isEnded, triggerShowControls]);

  // 10s Skip Backward
  const skipBackward = useCallback(
    (e) => {
      e?.stopPropagation?.();
      if (!videoRef.current) return;
      videoRef.current.currentTime = Math.max(
        0,
        videoRef.current.currentTime - 10
      );
      setSkipAnimation("backward");
      setTimeout(() => setSkipAnimation(null), 600);
      triggerShowControls();
    },
    [triggerShowControls]
  );

  // 10s Skip Forward
  const skipForward = useCallback(
    (e) => {
      e?.stopPropagation?.();
      if (!videoRef.current) return;
      videoRef.current.currentTime = Math.min(
        videoRef.current.duration || 0,
        videoRef.current.currentTime + 10
      );
      setSkipAnimation("forward");
      setTimeout(() => setSkipAnimation(null), 600);
      triggerShowControls();
    },
    [triggerShowControls]
  );

  // Replay
  const handleReplay = useCallback(
    (e) => {
      e?.stopPropagation?.();
      if (!videoRef.current) return;
      videoRef.current.currentTime = 0;
      setIsEnded(false);
      videoRef.current.play();
      triggerShowControls();
    },
    [triggerShowControls]
  );

  // Volume & Mute handling
  const toggleMute = useCallback(
    (e) => {
      e?.stopPropagation?.();
      if (!videoRef.current) return;
      const nextMuted = !isMuted;
      setIsMuted(nextMuted);
      videoRef.current.muted = nextMuted;
      if (!nextMuted && volume === 0) {
        setVolume(0.5);
        videoRef.current.volume = 0.5;
      }
      triggerShowControls();
    },
    [isMuted, volume, triggerShowControls]
  );

  const handleVolumeChange = (e) => {
    const newVol = parseFloat(e.target.value);
    setVolume(newVol);
    if (videoRef.current) {
      videoRef.current.volume = newVol;
      videoRef.current.muted = newVol === 0;
      setIsMuted(newVol === 0);
    }
    triggerShowControls();
  };

  // Timeline scrub calculation
  const getTimelineTime = (e) => {
    if (!timelineRef.current || !duration) return 0;
    const rect = timelineRef.current.getBoundingClientRect();
    const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    return pos * duration;
  };

  const handleTimelineClick = (e) => {
    e.stopPropagation();
    const newTime = getTimelineTime(e);
    if (videoRef.current) {
      videoRef.current.currentTime = newTime;
      setCurrentTime(newTime);
      if (isEnded) setIsEnded(false);
    }
  };

  const handleTimelineMouseMove = (e) => {
    if (!timelineRef.current || !duration) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHoverPosition(pos * 100);
    setHoverTime(pos * duration);
  };

  const handleTimelineMouseLeave = () => {
    setHoverTime(null);
  };

  // Fullscreen toggle
  const toggleFullscreen = useCallback(
    (e) => {
      e?.stopPropagation?.();
      if (!containerRef.current) return;

      if (!document.fullscreenElement) {
        if (containerRef.current.requestFullscreen) {
          containerRef.current.requestFullscreen();
        } else if (containerRef.current.webkitRequestFullscreen) {
          containerRef.current.webkitRequestFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        }
      }
      triggerShowControls();
    },
    [triggerShowControls]
  );

  // Playback Rate selection
  const handlePlaybackRateChange = (rate) => {
    setPlaybackRate(rate);
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
    setShowSettings(false);
    triggerShowControls();
  };

  // Casting / Remote Playback trigger
  const handleCast = (e) => {
    e?.stopPropagation?.();
    if (typeof onCastClick === "function") {
      onCastClick();
      return;
    }
    if (videoRef.current) {
      if (videoRef.current.remote && videoRef.current.remote.prompt) {
        videoRef.current.remote
          .prompt()
          .catch(() => {
            setShowCastModal(true);
          });
      } else if (videoRef.current.webkitShowPlaybackTargetPicker) {
        try {
          videoRef.current.webkitShowPlaybackTargetPicker();
        } catch (err) {
          setShowCastModal(true);
        }
      } else {
        setShowCastModal(true);
      }
    } else {
      setShowCastModal(true);
    }
  };

  // Captions toggle
  const toggleCaptions = (e) => {
    e?.stopPropagation?.();
    const nextState = !captionsEnabled;
    setCaptionsEnabled(nextState);
    if (typeof onCaptionsChange === "function") {
      onCaptionsChange(nextState);
    }
    if (!nextState) {
      setActiveCueText("");
    } else if (parsedCues.length > 0) {
      const matchingCue = parsedCues.find(
        (cue) => currentTime >= cue.start - 0.05 && currentTime <= cue.end + 0.1
      );
      setActiveCueText(matchingCue ? matchingCue.text : "");
    }
    if (videoRef.current && videoRef.current.textTracks) {
      for (let i = 0; i < videoRef.current.textTracks.length; i++) {
        videoRef.current.textTracks[i].mode = nextState ? "hidden" : "disabled";
      }
    }
    triggerShowControls();
  };

  // Fetch and parse WebVTT captions ONLY when captionSrc actually changes
  const captionSrc = captions?.[0]?.src || "";
  useEffect(() => {
    if (lastCaptionSrcRef.current === captionSrc) {
      return; // Do not overwrite user's on/off toggle preference on parent re-renders!
    }
    lastCaptionSrcRef.current = captionSrc;

    if (!captionSrc) {
      setParsedCues([]);
      setCaptionsEnabled(false);
      setActiveCueText("");
      if (typeof onCaptionsChange === "function") {
        onCaptionsChange(false);
      }
      return;
    }

    // Enable captions by default on initial load of a video with subtitles
    setCaptionsEnabled(true);
    if (typeof onCaptionsChange === "function") {
      onCaptionsChange(true);
    }

    let isMounted = true;
    fetch(captionSrc)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load VTT file");
        return res.text();
      })
      .then((text) => {
        if (!isMounted) return;
        const cues = parseWebVttText(text);
        setParsedCues(cues);
      })
      .catch((err) => {
        console.warn("Could not load captions directly:", err);
      });

    return () => {
      isMounted = false;
    };
  }, [captionSrc, onCaptionsChange]);

  // Synchronize active cue text with video currentTime
  useEffect(() => {
    if (!captionsEnabled) {
      setActiveCueText("");
      return;
    }

    if (parsedCues.length > 0) {
      const matchingCue = parsedCues.find(
        (cue) => currentTime >= cue.start - 0.05 && currentTime <= cue.end + 0.1
      );
      setActiveCueText(matchingCue ? matchingCue.text : "");
    }
  }, [currentTime, captionsEnabled, parsedCues]);

  // Sync textTracks as native fallback
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const syncTracks = () => {
      if (!video.textTracks || video.textTracks.length === 0) return;
      for (let i = 0; i < video.textTracks.length; i++) {
        const track = video.textTracks[i];
        track.mode = captionsEnabled ? "hidden" : "disabled";
        track.oncuechange = () => {
          if (!captionsEnabled) {
            setActiveCueText("");
            return;
          }
          if (parsedCues.length === 0) {
            const cues = track.activeCues;
            if (cues && cues.length > 0) {
              const text = Array.from(cues).map((c) => c.text).join("\n");
              setActiveCueText(text);
            } else {
              setActiveCueText("");
            }
          }
        };
      }
    };

    syncTracks();
    video.addEventListener("loadedmetadata", syncTracks);
    return () => {
      video.removeEventListener("loadedmetadata", syncTracks);
    };
  }, [captionsEnabled, captions, parsedCues.length]);

  // Touch double-tap for mobile skip (left -10s, right +10s)
  const handleTouchEnd = (e) => {
    const now = Date.now();
    const touch = e.changedTouches[0];
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || !touch) return;

    const x = touch.clientX - rect.left;
    const isDoubleTap =
      now - lastTapRef.current.time < 300 &&
      Math.abs(x - lastTapRef.current.x) < 50;

    if (isDoubleTap) {
      if (x < rect.width / 2) {
        skipBackward(e);
      } else {
        skipForward(e);
      }
      lastTapRef.current = { time: 0, x: 0 };
    } else {
      lastTapRef.current = { time: now, x };
      triggerShowControls();
    }
  };

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = document.activeElement?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea") return;

      if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      } else if (e.code === "ArrowLeft" || e.key === "j" || e.key === "J") {
        e.preventDefault();
        skipBackward();
      } else if (e.code === "ArrowRight" || e.key === "l" || e.key === "L") {
        e.preventDefault();
        skipForward();
      } else if (e.code === "ArrowUp") {
        e.preventDefault();
        setVolume((v) => {
          const next = Math.min(1, v + 0.1);
          if (videoRef.current) {
            videoRef.current.volume = next;
            videoRef.current.muted = false;
          }
          setIsMuted(false);
          return next;
        });
      } else if (e.code === "ArrowDown") {
        e.preventDefault();
        setVolume((v) => {
          const next = Math.max(0, v - 0.1);
          if (videoRef.current) {
            videoRef.current.volume = next;
            videoRef.current.muted = next === 0;
          }
          setIsMuted(next === 0);
          return next;
        });
      } else if (e.key === "m" || e.key === "M") {
        e.preventDefault();
        toggleMute();
      } else if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        toggleFullscreen();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [togglePlay, skipBackward, skipForward, toggleMute, toggleFullscreen]);

  // Video progress update
  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    setCurrentTime(videoRef.current.currentTime);

    // Update buffer percentage
    if (videoRef.current.buffered.length > 0) {
      const bufferedEnd = videoRef.current.buffered.end(
        videoRef.current.buffered.length - 1
      );
      setBufferedPercent((bufferedEnd / (videoRef.current.duration || 1)) * 100);
    }

    if (typeof onTimeUpdate === "function") {
      onTimeUpdate(videoRef.current.currentTime);
    }
  };

  const progressPercent = duration ? (currentTime / duration) * 100 : 0;

  return (
    <div
      ref={containerRef}
      onMouseMove={triggerShowControls}
      onTouchEnd={handleTouchEnd}
      onClick={triggerShowControls}
      className={`relative group bg-black select-none overflow-hidden flex items-center justify-center ${isFullscreen ? "w-screen h-screen !max-w-none !max-h-none !m-0 !p-0 !rounded-none" : ""} ${className}`}
      style={isFullscreen ? { width: "100vw", height: "100vh", maxWidth: "100vw", maxHeight: "100vh", margin: 0, padding: 0 } : undefined}
    >
      {/* Native Video Element */}
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        autoPlay={autoPlay}
        loop={loop}
        muted={muted}
        playsInline
        onPlay={() => {
          setIsPlaying(true);
          setIsEnded(false);
          if (typeof onPlay === "function") onPlay();
        }}
        onPause={() => {
          setIsPlaying(false);
          if (typeof onPause === "function") onPause();
        }}
        onWaiting={() => setIsBuffering(true)}
        onPlaying={() => setIsBuffering(false)}
        onLoadedMetadata={() => {
          if (videoRef.current) {
            setDuration(videoRef.current.duration);
            setCurrentTime(videoRef.current.currentTime);
          }
        }}
        onTimeUpdate={handleTimeUpdate}
        onEnded={() => {
          setIsPlaying(false);
          setIsEnded(true);
          if (typeof onEnded === "function") onEnded();
        }}
        className={`transition-all duration-200 ${
          isFullscreen
            ? fullscreenFitMode === "zoom"
              ? "w-full h-full min-w-full min-h-full !object-cover scale-[1.35] origin-center"
              : fullscreenFitMode === "contain"
              ? "w-full h-full !object-contain"
              : "w-full h-full min-w-full min-h-full !object-cover"
            : `w-full h-full ${
                videoClassName?.includes("object-") ? "" : "object-contain"
              } ${videoClassName}`
        }`}
        style={{
          width: "100%",
          height: "100%",
          minWidth: "100%",
          minHeight: "100%",
          objectFit:
            isFullscreen && fullscreenFitMode === "contain"
              ? "contain"
              : isFullscreen || videoClassName?.includes("object-cover")
              ? "cover"
              : videoClassName?.includes("object-contain")
              ? "contain"
              : undefined,
          ...(isFullscreen && fullscreenFitMode === "zoom"
            ? { transform: "scale(1.35)", transformOrigin: "center" }
            : {}),
        }}
      >
        {captions &&
          captions.map((cap, idx) => (
            <track
              key={idx}
              kind="subtitles"
              src={cap.src}
              srcLang={cap.srclang || "en"}
              label={cap.label || "English"}
              default={idx === 0}
            />
          ))}
      </video>

      {/* On-screen Closed Captions Overlay */}
      {captionsEnabled && activeCueText && (
        <div className="absolute bottom-20 left-1/2 -translate-x-1/2 max-w-[85%] px-4 py-2 rounded-lg bg-black/90 text-yellow-300 text-center text-sm md:text-base font-semibold pointer-events-none z-30 shadow-2xl backdrop-blur-md border border-yellow-400/40 transition-all">
          {activeCueText}
        </div>
      )}

      {/* Buffering Indicator */}
      {isBuffering && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
          <div className="p-4 rounded-full bg-black/60 backdrop-blur-md">
            <Spinner className="w-10 h-10 text-yellow-400" />
          </div>
        </div>
      )}

      {/* Double Tap Skip Feedback Animations */}
      {skipAnimation === "backward" && (
        <div className="absolute left-8 sm:left-16 top-1/2 -translate-y-1/2 z-30 pointer-events-none flex flex-col items-center justify-center bg-black/60 text-white rounded-full w-20 h-20 sm:w-24 sm:h-24 backdrop-blur-md animate-ping">
          <MdReplay10 className="w-10 h-10 text-yellow-400" />
          <span className="text-xs font-bold text-yellow-400">-10s</span>
        </div>
      )}
      {skipAnimation === "forward" && (
        <div className="absolute right-8 sm:right-16 top-1/2 -translate-y-1/2 z-30 pointer-events-none flex flex-col items-center justify-center bg-black/60 text-white rounded-full w-20 h-20 sm:w-24 sm:h-24 backdrop-blur-md animate-ping">
          <MdForward10 className="w-10 h-10 text-yellow-400" />
          <span className="text-xs font-bold text-yellow-400">+10s</span>
        </div>
      )}

      {/* Center 3-Controls Overlay: ⏪ 10s | ⏸️/▶️/↻ | 10s ⏩ */}
      {!hideDefaultOverlay && (
        <div
          className={`absolute inset-0 flex items-center justify-center pointer-events-none z-20 transition-opacity duration-300 ${
            showControls || !isPlaying
              ? "opacity-100"
              : "opacity-0 pointer-events-none"
          }`}
        >
          <div className="flex items-center gap-6 sm:gap-10 pointer-events-auto">
            {/* 10s Backward */}
            <button
              type="button"
              onClick={skipBackward}
              title="Skip 10 seconds backward (J / Left Arrow)"
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-black/60 hover:bg-black/80 text-white backdrop-blur-md flex items-center justify-center transition-all hover:scale-110 active:scale-95 shadow-xl border border-white/10 group/btn"
            >
              <MdReplay10 className="w-7 h-7 sm:w-8 sm:h-8 group-hover/btn:text-yellow-400 transition-colors" />
            </button>

            {/* Play / Pause / Replay Button */}
            {isEnded ? (
              <button
                type="button"
                onClick={handleReplay}
                title="Replay video"
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-yellow-400 hover:bg-yellow-300 text-gray-950 flex items-center justify-center transition-all hover:scale-110 active:scale-95 shadow-2xl"
              >
                <FaRedo className="w-7 h-7 sm:w-9 sm:h-9" />
              </button>
            ) : (
              <button
                type="button"
                onClick={togglePlay}
                title={isPlaying ? "Pause (Space)" : "Play (Space)"}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-black/60 hover:bg-black/80 text-white backdrop-blur-md flex items-center justify-center transition-all hover:scale-110 active:scale-95 shadow-2xl border border-white/20 group/play"
              >
                {isPlaying ? (
                  <FaPause className="w-7 h-7 sm:w-8 sm:h-8 group-hover/play:text-yellow-400 transition-colors" />
                ) : (
                  <FaPlay className="w-7 h-7 sm:w-8 sm:h-8 ml-1 group-hover/play:text-yellow-400 transition-colors" />
                )}
              </button>
            )}

            {/* 10s Forward */}
            <button
              type="button"
              onClick={skipForward}
              title="Skip 10 seconds forward (L / Right Arrow)"
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-black/60 hover:bg-black/80 text-white backdrop-blur-md flex items-center justify-center transition-all hover:scale-110 active:scale-95 shadow-xl border border-white/10 group/btn"
            >
              <MdForward10 className="w-7 h-7 sm:w-8 sm:h-8 group-hover/btn:text-yellow-400 transition-colors" />
            </button>
          </div>
        </div>
      )}

      {/* Top Controls Overlay (if enabled) */}
      {showTopBarControls && !hideCast && !isFullscreen && (
        <div
          className={`absolute top-4 right-4 z-30 flex items-center gap-3 transition-opacity duration-300 ${
            showControls ? "opacity-100" : "opacity-0 pointer-events-none"
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Cast Icon */}
          <button
            type="button"
            onClick={handleCast}
            title="Cast / Connect to Screen"
            className="w-9 h-9 rounded-full bg-black/60 hover:bg-black/80 text-white backdrop-blur-md flex items-center justify-center transition-all hover:scale-105 border border-white/10"
          >
            <MdCast className="w-5 h-5 text-yellow-400" />
          </button>
        </div>
      )}

      {/* ───────────────────────── BOTTOM TIMELINE & STATUS BAR ───────────────────────── */}
      <div
        className={`absolute bottom-0 left-0 right-0 z-30 bg-gradient-to-t from-black/90 via-black/50 to-transparent px-3 sm:px-6 pt-8 pb-3 sm:pb-4 transition-opacity duration-300 ${
          showControls || !isPlaying
            ? "opacity-100"
            : "opacity-0 pointer-events-none"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Interactive Scrubbing Timeline Track */}
        <div
          ref={timelineRef}
          onClick={handleTimelineClick}
          onMouseMove={handleTimelineMouseMove}
          onMouseLeave={handleTimelineMouseLeave}
          className="relative group/timeline w-full h-3 sm:h-4 flex items-center cursor-pointer mb-2.5"
        >
          {/* Background Track */}
          <div className="w-full h-1 sm:h-1.5 bg-white/25 rounded-full overflow-hidden relative group-hover/timeline:h-2 transition-all">
            {/* Buffered Progress */}
            <div
              className="absolute left-0 top-0 bottom-0 bg-white/40 transition-all duration-200"
              style={{ width: `${bufferedPercent}%` }}
            />
            {/* Current Played Progress (Red / Accent) */}
            <div
              className="absolute left-0 top-0 bottom-0 bg-red-600 rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Scrubber Thumb */}
          <div
            className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 sm:w-4 sm:h-4 bg-red-600 rounded-full shadow-[0_0_8px_rgba(220,38,38,0.8)] border border-white scale-0 group-hover/timeline:scale-100 transition-transform -ml-1.5 sm:-ml-2 pointer-events-none"
            style={{ left: `${progressPercent}%` }}
          />

          {/* Hover Time Tooltip */}
          {hoverTime !== null && (
            <div
              className="absolute -top-7 sm:-top-8 -translate-x-1/2 px-2 py-0.5 rounded bg-black/85 text-white text-[10px] sm:text-xs font-mono backdrop-blur-sm pointer-events-none shadow-md border border-white/10"
              style={{ left: `${hoverPosition}%` }}
            >
              {formatTime(hoverTime)}
            </div>
          )}
        </div>

        {/* Control Bar: Time, Volume, CC, Settings, Fullscreen */}
        <div className="flex items-center justify-between gap-3 text-white text-xs sm:text-sm">
          {/* Left Side: Current Time & Duration */}
          <div className="flex items-center gap-1.5 sm:gap-2 font-mono text-white/90 text-xs sm:text-sm">
            <span className="font-semibold text-white">
              {formatTime(currentTime)}
            </span>
            <span className="text-white/50">/</span>
            <span className="text-white/70">{formatTime(duration)}</span>
          </div>

          {/* Right Side Controls */}
          <div className="flex items-center gap-3 sm:gap-4 relative">
            {/* Volume Control + Slider */}
            <div className="group/vol flex items-center gap-2">
              <button
                type="button"
                onClick={toggleMute}
                title={isMuted ? "Unmute (M)" : "Mute (M)"}
                className="hover:text-yellow-400 transition-colors cursor-pointer"
              >
                {isMuted || volume === 0 ? (
                  <FaVolumeMute className="w-4 h-4 sm:w-5 sm:h-5 text-red-400" />
                ) : volume < 0.5 ? (
                  <FaVolumeDown className="w-4 h-4 sm:w-5 sm:h-5" />
                ) : (
                  <FaVolumeUp className="w-4 h-4 sm:w-5 sm:h-5" />
                )}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                aria-label="Volume Slider"
                className="w-14 sm:w-20 h-1 bg-white/30 accent-yellow-400 rounded-lg cursor-pointer transition-all duration-200"
              />
            </div>

            {/* Media Casting / Connectivity */}
            {!hideCast && !isFullscreen && (
              <button
                type="button"
                onClick={handleCast}
                title="Media Cast / Wireless Screen"
                className="hover:text-yellow-400 transition-colors cursor-pointer"
              >
                <MdCast className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            )}

            {/* Closed Captions (CC) */}
            <button
              type="button"
              onClick={toggleCaptions}
              title={
                captionsEnabled
                  ? "Turn off captions (CC)"
                  : "Turn on captions (CC)"
              }
              className={`transition-colors cursor-pointer ${
                captionsEnabled ? "text-yellow-400 font-bold" : "text-white/70 hover:text-white"
              }`}
            >
              {captionsEnabled ? (
                <MdClosedCaption className="w-5 h-5 sm:w-6 sm:h-6 text-yellow-400" />
              ) : (
                <MdClosedCaptionOff className="w-5 h-5 sm:w-6 sm:h-6" />
              )}
            </button>

            {/* Settings Gear (Playback Speed) */}
            <div className="relative">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowSettings((v) => !v);
                }}
                title="Settings & Playback Speed"
                className={`transition-all duration-200 cursor-pointer ${
                  showSettings
                    ? "rotate-45 text-yellow-400"
                    : "hover:text-yellow-400"
                }`}
              >
                <FaCog className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>

              {/* Settings Dropdown Menu */}
              {showSettings && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute right-0 bottom-full mb-3 w-40 bg-gray-900/95 text-white rounded-xl shadow-2xl border border-white/15 p-2 backdrop-blur-md z-50 text-xs animate-fadeIn"
                >
                  <div className="font-semibold px-2 py-1 text-yellow-400 border-b border-white/10 mb-1">
                    Playback Speed
                  </div>
                  {[0.5, 0.75, 1, 1.25, 1.5, 2].map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => handlePlaybackRateChange(rate)}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-left transition-colors ${
                        playbackRate === rate
                          ? "text-yellow-400 font-semibold bg-white/5"
                          : "text-gray-300"
                      }`}
                    >
                      <span>{rate === 1 ? "Normal (1x)" : `${rate}x`}</span>
                      {playbackRate === rate && (
                        <FaCheck className="w-3 h-3 text-yellow-400" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Fullscreen Aspect Fit Toggle (Cover vs Zoom vs Contain) */}
            {isFullscreen && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setFullscreenFitMode((prev) =>
                    prev === "cover" ? "zoom" : prev === "zoom" ? "contain" : "cover"
                  );
                }}
                title={
                  fullscreenFitMode === "cover"
                    ? "Full Screen (Cover) - Click to Zoom & Crop Letterbox"
                    : fullscreenFitMode === "zoom"
                    ? "Zoomed (Crop Letterbox) - Click for Original Fit"
                    : "Original Fit - Click to Cover Entire Screen"
                }
                className="hover:text-yellow-400 transition-colors cursor-pointer flex items-center gap-1 text-xs"
              >
                <MdAspectRatio className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-400" />
                <span className="text-[9px] font-bold uppercase px-1 py-0.5 rounded bg-white/10 text-yellow-400">
                  {fullscreenFitMode === "cover"
                    ? "Fill"
                    : fullscreenFitMode === "zoom"
                    ? "Zoom"
                    : "Fit"}
                </span>
              </button>
            )}

            {/* Fullscreen Toggle */}
            <button
              type="button"
              onClick={toggleFullscreen}
              title={
                isFullscreen ? "Exit Fullscreen (F)" : "Enter Fullscreen (F)"
              }
              className="hover:text-yellow-400 transition-colors cursor-pointer"
            >
              {isFullscreen ? (
                <FaCompress className="w-4 h-4 sm:w-5 sm:h-5" />
              ) : (
                <FaExpand className="w-4 h-4 sm:w-5 sm:h-5" />
              )}
            </button>
          </div>
        </div>
      </div>
      {/* Media Cast Modal */}
      {showCastModal && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            setShowCastModal(false);
          }}
          className="absolute inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-gray-900 border border-white/20 rounded-2xl p-5 max-w-sm w-full text-white shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <div className="flex items-center gap-2">
                <MdCast className="text-xl text-yellow-400" />
                <h3 className="font-bold text-sm sm:text-base text-yellow-400">Media Casting (Cast)</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCastModal(false)}
                className="text-white/60 hover:text-white"
              >
                <FaTimes />
              </button>
            </div>

            <div className="space-y-3 text-xs text-gray-300">
              <div className="p-3 bg-white/5 rounded-xl border border-white/10 space-y-1">
                <div className="font-semibold text-white flex items-center gap-1.5">
                  <span>📺 Google Cast / Smart TVs</span>
                </div>
                <p className="text-[11px] text-gray-400">
                  Make sure your Chromecast or Smart TV is turned on and connected to the same Wi-Fi network.
                </p>
              </div>

              <div className="p-3 bg-white/5 rounded-xl border border-white/10 space-y-1">
                <div className="font-semibold text-white flex items-center gap-1.5">
                  <span>🍏 Apple TV / AirPlay</span>
                </div>
                <p className="text-[11px] text-gray-400">
                  On Apple devices (Safari, iPhone, iPad, Mac), tap AirPlay in Control Center or Safari to stream to Apple TV.
                </p>
              </div>

              {src && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(src);
                    setShowCastModal(false);
                  }}
                  className="w-full py-2 px-3 rounded-lg bg-yellow-400 hover:bg-yellow-300 text-gray-950 font-semibold flex items-center justify-center gap-2 transition-all shadow-md text-xs"
                >
                  <FaCopy />
                  <span>Copy Direct Video Link</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
