import React, { useState, useRef } from "react";
import { useSelector } from "react-redux";
import { FaPlayCircle } from "react-icons/fa";
import { nameElipse } from "../../utils/common/nameElipse";
import resolveMediaUrl from "../../utils/common/resolveMediaUrl";
import isVideoMediaUrl from "../../utils/common/isVideoMediaUrl";
import ProfileCard from "./ProfileCard";
import { useTranslation } from "../../utils/useTranslation";

const ThumbnailCard = ({
  image,
  videoSrc = null,
  showPlayIcon = false,
  title,
  onClick,
  featured = false,
  author = null,
  authorImage = null,
  showTitle = true,
  isPremium = false,
  onFullscreen,
  isFullscreenOpen = false,
}) => {
  const { t } = useTranslation();
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasError, setHasError] = useState(false);
  const videoRef = useRef(null);

  React.useEffect(() => {
    setHasError(false);
  }, [image, videoSrc]);

  // Stop inline playing video whenever fullscreen opens
  React.useEffect(() => {
    if (isFullscreenOpen) {
      if (videoRef.current) {
        try { videoRef.current.pause(); } catch (_) {}
      }
      setIsPlaying(false);
    }
  }, [isFullscreenOpen]);

  // Listen for global stop-grid-videos event when any fullscreen modal opens
  React.useEffect(() => {
    const handleStopGridVideos = () => {
      if (videoRef.current) {
        try { videoRef.current.pause(); } catch (_) {}
      }
      setIsPlaying(false);
    };
    window.addEventListener("app:stop-grid-videos", handleStopGridVideos);
    return () => {
      window.removeEventListener("app:stop-grid-videos", handleStopGridVideos);
      if (videoRef.current) {
        try { videoRef.current.pause(); } catch (_) {}
      }
    };
  }, []);

  const handleOpenFullscreen = (e) => {
    e?.stopPropagation?.();
    e?.preventDefault?.();
    if (videoRef.current) {
      try { videoRef.current.pause(); } catch (_) {}
    }
    setIsPlaying(false);
    if (typeof onFullscreen === "function") {
      onFullscreen(e);
    } else if (videoRef.current) {
      const el = videoRef.current;
      const req = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
      if (req) req.call(el);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" || e.key === " ") onClick && onClick();
  };
  const theme = useSelector((state) => state.theme);
  const useColoredBg = theme?.bgColor && !String(theme.bgColor).includes("white");
  const playBgClass = useColoredBg ? theme.bgColor : "bg-yellow-400";
  const iconColorClass = theme?.bgColor && !String(theme.bgColor).includes("white") ? "text-white" : (theme?.textColor || "text-yellow-500");

  return (
    <div
      className={`thumbnail-container ${featured ? "featured" : ""}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyPress={handleKeyPress}
    >
      <div className="relative w-full h-full thumbnail-container-inner group bg-gray-100 dark:bg-dark_bg_2 rounded-xl overflow-hidden min-h-[160px] flex items-center justify-center">
        {/* Fullscreen expand button — visible on hover, calls parent's onFullscreen */}
        {typeof onFullscreen === "function" && (
          <button
            type="button"
            aria-label="open-fullscreen"
            title="Open fullscreen"
            onClick={handleOpenFullscreen}
            className="absolute top-2 right-2 z-30 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity bg-yellow-400 hover:bg-yellow-300 text-gray-900 rounded p-1.5 shadow-md ring-1 ring-yellow-500/30"
          >
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
              <path d="M7 14H5v5h5v-2H7v-3zm0-4h2V7h3V5H7v5zm10 8h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z" />
            </svg>
          </button>
        )}
        {(() => {
          // If the provided `image` is an inline emoji character(s), render as text.
          const isString = typeof image === "string";
          const looksLikeUrl = isString && /^(https?:)?\/\//i.test(image);
          const containsEmoji = isString && /\p{Emoji}/u.test(image);

          if (containsEmoji && !looksLikeUrl) {
            return (
              <div className={`w-full h-full flex items-center justify-center bg-gray-50 dark:bg-dark_bg_3 video-thumbnail ${featured ? "featured" : ""}`}>
                <div className="text-5xl select-none">{image}</div>
              </div>
            );
          }

          const src = resolveMediaUrl(image);
          const resolvedVideoSrc = resolveMediaUrl(videoSrc);
          const posterIsVideo = Boolean(src && isVideoMediaUrl(src));

          if (showPlayIcon && resolvedVideoSrc) {
            return (
              <div className={`relative video-thumbnail ${featured ? "featured" : ""} overflow-hidden bg-black`}>
                {isPlaying ? (
                  <div className="w-full h-full relative">
                    <video
                      ref={videoRef}
                      src={resolvedVideoSrc}
                      controls
                      autoPlay
                      className="w-full h-full object-cover"
                      onClick={(e) => e.stopPropagation()}
                    />
                    <div className="absolute right-3 top-3 z-20">
                      <button
                        type="button"
                        aria-label="open-fullscreen"
                        title="Open fullscreen"
                        onClick={handleOpenFullscreen}
                        className="bg-white/80 hover:bg-white text-gray-700 p-1 rounded shadow-sm"
                      >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M7 14H5v5h5v-2H7v-3zm0-4h2V7h3V5H7v5zm10 8h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z" /></svg>
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {src && !posterIsVideo && !hasError ? (
                      <img
                        style={{ imageRendering: "-webkit-optimize-contrast" }}
                        src={src}
                        alt={title || "thumbnail"}
                        loading="lazy"
                        decoding="async"
                        onError={() => setHasError(true)}
                        className={`video-thumbnail ${featured ? "featured" : ""}`}
                      />
                    ) : (
                      <video
                        src={resolvedVideoSrc}
                        muted
                        loop
                        playsInline
                        onMouseEnter={(e) => e.currentTarget.play()}
                        onMouseLeave={(e) => { e.currentTarget.pause(); e.currentTarget.currentTime = 0; }}
                        className="w-full h-full object-cover"
                      />
                    )}
                    <div className="absolute inset-0 flex items-center justify-center">
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setIsPlaying(true); }}
                        className={`${playBgClass} rounded-full p-3 drop-shadow-lg`}
                        aria-label="play-video"
                      >
                        <FaPlayCircle className={`w-6 h-6 ${iconColorClass}`} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          }

          if (src && !hasError) {
            const isVideo = isVideoMediaUrl(src);
            const shouldRenderAsVideo = Boolean(showPlayIcon && (resolvedVideoSrc || isVideo));

            if (shouldRenderAsVideo) {
              return (
                <div className={`relative video-thumbnail ${featured ? "featured" : ""} overflow-hidden bg-black`}>
                  {isPlaying ? (
                    <div className="w-full h-full relative">
                      <video
                        ref={videoRef}
                        src={resolvedVideoSrc || src}
                        controls
                        autoPlay
                        className="w-full h-full object-cover"
                        onClick={(e) => e.stopPropagation()}
                      />
                      <div className="absolute right-3 top-3 z-20">
                        <button
                          type="button"
                          aria-label="open-fullscreen"
                          title="Open fullscreen"
                          onClick={handleOpenFullscreen}
                          className="bg-white/80 hover:bg-white text-gray-700 p-1 rounded shadow-sm"
                        >
                          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M7 14H5v5h5v-2H7v-3zm0-4h2V7h3V5H7v5zm10 8h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z" /></svg>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {isVideo ? (
                        <video
                          src={resolvedVideoSrc || src}
                          muted
                          loop
                          playsInline
                          onMouseEnter={(e) => e.currentTarget.play()}
                          onMouseLeave={(e) => { e.currentTarget.pause(); e.currentTarget.currentTime = 0; }}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <img
                          style={{ imageRendering: "-webkit-optimize-contrast" }}
                          src={src}
                          alt={title || "thumbnail"}
                          onError={() => setHasError(true)}
                          className={`video-thumbnail ${featured ? "featured" : ""}`}
                        />
                      )}
                      {showPlayIcon && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setIsPlaying(true); }}
                          className={`${playBgClass} rounded-full p-3 drop-shadow-lg`}
                          aria-label="play-video"
                        >
                          <FaPlayCircle className={`w-6 h-6 ${iconColorClass}`} />
                        </button>
                      </div>
                      )}
                    </>
                  )}
                </div>
              );
            }

            return (
              <img
                style={{ imageRendering: "-webkit-optimize-contrast" }}
                src={src}
                alt={title || "thumbnail"}
                loading="lazy"
                decoding="async"
                onError={() => setHasError(true)}
                className={`video-thumbnail ${featured ? "featured" : ""}`}
              />
            );
          }

          return (
            <div className={`w-full h-full min-h-[160px] flex flex-col items-center justify-center bg-gray-100 dark:bg-dark_bg_2 video-thumbnail ${featured ? "featured" : ""}`}>
              <div className="text-gray-400 dark:text-gray-500 flex flex-col items-center justify-center gap-1.5 p-4 text-center">
                <svg className="w-10 h-10 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span className="text-xs font-medium opacity-60 line-clamp-1">{title || t("noImage") || "Image"}</span>
              </div>
            </div>
          );
        })()}

        {/* download button removed from main thumbnail lists per request */}
      </div>

      {showTitle ? (
        <p className="text-center w-full">{nameElipse(title, 10)}</p>
      ) : null}

      {author ? (
        <div className="mt-2">
          <ProfileCard title={author} subTitle={author} image={authorImage} subTitleSize="text-sm" isPremium={isPremium} />
        </div>
      ) : null}
    </div>
  );
};

export default React.memo(ThumbnailCard);
