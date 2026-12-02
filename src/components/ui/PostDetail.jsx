import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { setPremiumModal } from "../../app/features/user";
import { isUserPremium } from "../../configs/subscriptionKeys";
import ItemStats from "./ItemStats";
import { useTranslation } from "../../utils/useTranslation";
import { FaCopy, FaCrown, FaDownload, FaFlag, FaShare, FaBookmark } from "react-icons/fa6";
import { copyLink } from "../../utils/copyLink";
import { formatMondoPrice } from "../../utils/formatMondoPrice";
import resolveMediaUrl from "../../utils/common/resolveMediaUrl";
import isVideoMediaUrl from "../../utils/common/isVideoMediaUrl";
import extractCaptionUrl from "../../utils/common/extractCaptionUrl";
import CustomVideoPlayer from "./CustomVideoPlayer";
import EmojiInput from "./EmojiInput";
import commentIcon from "../../assets/comment.png";
import { Spinner } from "../theme/Loader";
import BadgeIcon, { getBadgeRingClass } from "./BadgeIcon";
import { getBadgeTier } from "../../utils/badgePlans";
import CommentItem from "./CommentItem";
import { applyDeleteResult, countLiveComments, updateInTree } from "./comments/commentHelpers";

const Avatar = ({ src, alt, size = 40, isPremium = false, badgeTier = null }) => {
  const resolved = src ? resolveMediaUrl(src) : null;
  const initial = (alt || "").trim().charAt(0).toUpperCase();
  const avatarRing = badgeTier
    ? getBadgeRingClass(badgeTier)
    : isPremium
    ? "ring-2 ring-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.5)]"
    : "";

  if (!resolved) {
    return (
      <div
        aria-hidden
        className={`rounded-full bg-gray-200 dark:bg-dark_bg_4 flex items-center justify-center text-white font-semibold m-1 ${avatarRing}`}
        style={{ width: size, height: size }}
      >
        <span className="text-gray-700 dark:text-gray-200" style={{ fontSize: Math.floor(size / 2) }}>{initial || "U"}</span>
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      className={`rounded-full object-cover m-1 ${avatarRing}`}
      style={{ width: size, height: size, ...(!badgeTier && isPremium ? { boxShadow: '0 0 8px rgba(250,204,21,0.5)', border: '2px solid #facc15' } : {}) }}
    />
  );
};

const CommentList = ({
  comments = [],
  isLoading = false,
  input = null,
  onProfileClick,
  onReply,
  onCommentUpdated,
  onCommentDeleted,
  highlightedCommentId = null,
}) => {
  const { t } = useTranslation();
  const [localComments, setLocalComments] = useState(comments);

  useEffect(() => {
    setLocalComments(comments);
  }, [comments]);

  useEffect(() => {
    if (!highlightedCommentId) return;

    const scrollToComment = () => {
      const el = document.getElementById(`comment-${highlightedCommentId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        return true;
      }
      return false;
    };

    // First attempt immediately in case element is already in DOM
    if (!scrollToComment()) {
      // Second attempt after initial DOM paint and expansion of replies
      const timer1 = setTimeout(() => {
        if (!scrollToComment()) {
          const sec = document.getElementById("comments-section");
          if (sec) {
            sec.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }
      }, 350);

      // Third attempt after any nested reply animation / images load
      const timer2 = setTimeout(() => {
        scrollToComment();
      }, 750);

      return () => {
        clearTimeout(timer1);
        clearTimeout(timer2);
      };
    }
  }, [highlightedCommentId, localComments]);

  const handleCommentDeleted = (result) => {
    setLocalComments((prev) => applyDeleteResult(prev, result));
    if (onCommentDeleted) onCommentDeleted(result);
  };

  const handleCommentUpdated = (result) => {
    const { id, ...patch } = result;
    setLocalComments((prev) => updateInTree(prev, id, patch));
    if (onCommentUpdated) onCommentUpdated(result);
  };

  if (isLoading) {
    return (
      <div id="comments-section" className="mt-4 bg-white dark:bg-dark_bg_2 rounded-md border p-8 flex justify-center items-center scroll-mt-24">
        <Spinner />
      </div>
    );
  }
  const hasMore = localComments.length > 5;
  return (
    <div id="comments-section" className="mt-4 bg-white dark:bg-dark_bg_2 rounded-md border scroll-mt-24">
      <div className="px-4 py-3 border-b">
        <div className="font-medium dark:text-white">{t("comments")} ({countLiveComments(localComments)})</div>
      </div>

      {input && <div className="px-4 pt-3">{input}</div>}

      <div className={`px-4 ${hasMore ? "max-h-[320px] overflow-auto" : ""}`}>
        {localComments.length === 0 ? (
          <div className="py-8 text-center text-gray-500">
            <div className="flex items-center justify-center mb-4">
              <img
                src={commentIcon}
                alt="no comments"
                className="w-20 h-20 mx-auto"
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
              />
            </div>
            <div className="font-semibold text-gray-700 dark:text-gray-200">{t("noCommentsYet")}</div>
            <div className="mt-2 text-sm text-gray-400 dark:text-gray-400">{t("beTheFirstToComment")}</div>
          </div>
        ) : (
          localComments.map((c, idx) => (
            <CommentItem
              commentObject={c}
              key={c?.id || c?.commentid || c?.commentId || idx}
              onProfileClick={onProfileClick}
              onReply={onReply}
              onCommentUpdated={handleCommentUpdated}
              onCommentDeleted={handleCommentDeleted}
              highlightedCommentId={highlightedCommentId}
            />
          ))
        )}
      </div>
    </div>
  );
};

const PostDetail = ({
  item = null,
  breadcrumb = [],
  author = {},
  date = "",
  title = "",
  image = null,
  galleryImages = [],
  media = null,
  mediaType = "image", // 'image' or 'video'
  signatureImage = null,
  content = "",
  stats = {},
  comments = [],
  isLoading = false,
  onCommentSubmit,
  className = "",
  showComments = true,
  mediaWidth = null,
  mediaHeight = null,
  hideStats = false,
  onProfileClick,
  sharedFrom = null,
  location = null,
  replyingTo = null,
  onReply,
  onCancelReply,
  onCommentUpdated,
  onCommentDeleted,
  highlightedCommentId = null,
}) => {
  const { t } = useTranslation();
  const [commentText, setCommentText] = useState("");
  const dispatch = useDispatch();
  const theme = useSelector((state) => state.theme);
  const user = useSelector((state) => state.user?.user);
  // isPremium — used only for showing crown/ring on the AUTHOR's avatar
  const isPremium = isUserPremium(author) || (user?.id && isUserPremium(user) && (author?.name === user.username || author?.name === user.name));
  // currentUserIsPremium — used to gate download access for the LOGGED-IN user
  const currentUserIsPremium = isUserPremium(user);
  const iconColorClass = theme?.bgColor && !String(theme.bgColor).includes("white") ? "text-white" : (theme?.textColor || "text-yellow-500");

  const handleDownload = async () => {
    if (!currentUserIsPremium) {
      dispatch(setPremiumModal(true));
      return;
    }
    const target = media || image;
    if (!target) return;
    const url = resolveMediaUrl(target);

    // Professional video flow: if the asset is a video, open it in a new tab so the
    // browser can play it using the native video player instead of forcing a file save.
    if (isVideoMediaUrl(url) || mediaType === "video") {
      const a = document.createElement("a");
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      document.body.appendChild(a);
      a.click();
      a.remove();
      return;
    }

    const filename = url.split("/").pop().split("?")[0] || "file";

    // Cloudinary-specific: insert /fl_attachment/ as a path transformation so the
    // server sends Content-Disposition: attachment and the browser saves the file
    // instead of opening it in a new tab.
    // Cloudinary URL structure:
    //   /<resource_type>/<delivery_type>/<transformations>/<version>/<public_id>
    // The fl_attachment flag must go right after /upload/, BEFORE the version.
    // Examples:
    //   /upload/v123/abc.mp4                       -> /upload/fl_attachment/v123/abc.mp4
    //   /upload/q_auto/v123/abc.mp4                -> /upload/fl_attachment/q_auto/v123/abc.mp4
    //   /upload/v123/abc.mp4?fl_attachment        -> /upload/fl_attachment/v123/abc.mp4 (preserve existing query)
    const isCloudinary = /res\.cloudinary\.com\//i.test(url);
    let downloadUrl = url;
    if (isCloudinary) {
      const [pathPart, queryPart = ""] = downloadUrl.split("?");
      if (!/\/fl_attachment(\/|$)/.test(pathPart)) {
        downloadUrl = pathPart.replace(
          /\/upload\//,
          (match, offset, full) => {
            if (/\/fl_attachment\//.test(full.slice(offset))) return match;
            return "/upload/fl_attachment/";
          }
        );
      }
      if (queryPart) downloadUrl += "?" + queryPart;
      tryDirectLinkDownload();
      return;
    }

    // Non-Cloudinary: try blob method, then a local CORS proxy if available.
    try {
      await tryBlobDownload(url);
      return;
    } catch (err) {
      const proxy = `http://192.168.18.101:4000/download?path=${encodeURIComponent(url)}`;
      try {
        await tryBlobDownload(proxy);
        return;
      } catch (err2) {
        console.error("Download failed", err, err2);
        if (url) {
          window.open(url, "_blank");
        } else {
          window.alert(t("downloadFailedCORS"));
        }
      }
    }
  };

  // Note: we purposely avoid dynamically importing a PNG at build time because
  // Vite will try to resolve the import and fail if the asset is not present.
  // We use the SVG bundled asset (`NoCommentsIcon`) as the fallback and stable option.
  const mediaContainerStyle = (() => {
    if (mediaWidth) {
      const style = { maxWidth: `${mediaWidth}px`, width: "100%" };
      if (mediaHeight) style.aspectRatio = `${mediaWidth}/${mediaHeight}`;
      return style;
    }

    if (mediaHeight) return { height: `${mediaHeight}px` };

    return {};
  })();

  const galleryList = Array.isArray(galleryImages)
    ? galleryImages.map((u) => (u ? resolveMediaUrl(u) : "")).filter(Boolean)
    : [];
  const imageCountLabel =
    galleryList.length === 1
      ? `1 ${t("itemImageCount")}`
      : `${galleryList.length} ${t("itemImagesCount")}`;

  return (
    <div className={`w-full ${className}`}>
      {/* breadcrumb */}
      {breadcrumb && breadcrumb.length > 0 && (
        <div className="text-sm text-gray-500 mb-4">
          {breadcrumb.map((b, i) => (
            <span key={i} className="inline-block">
              {b}
              {i < breadcrumb.length - 1 && <span className="mx-2">›</span>}
            </span>
          ))}
        </div>
      )}

      <div className="bg-white dark:bg-dark_bg_2 rounded-md p-6 border shadow-sm">
        {sharedFrom && (
          <div className="mb-5 p-4 bg-gray-50 dark:bg-dark_bg_3 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-2 mb-3">
              <div className="bg-yellow-100 text-yellow-800 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">{t("shared")}</div>
              <div className="text-xs text-gray-500 uppercase font-semibold">{t("originalContent")}</div>
            </div>
            {(() => {
              const sharedBadgeTier = getBadgeTier(sharedFrom?.user) || getBadgeTier(sharedFrom?.author) || getBadgeTier(sharedFrom);
              return (
              <div className="flex items-center gap-3 mb-2">
                <Avatar
                  src={sharedFrom.user_image || sharedFrom.userimage || sharedFrom.profile_image || sharedFrom.avatar}
                  alt={sharedFrom.username || sharedFrom.name || t("originalAuthor")}
                  size={28}
                  badgeTier={sharedBadgeTier}
                />
                <div className="flex flex-col">
                  <div className="text-sm font-bold text-gray-800 dark:text-gray-100 flex items-center gap-1">
                    <span>{sharedFrom.username || sharedFrom.name || t("unknownAuthor")}</span>
                    {sharedBadgeTier && <BadgeIcon tier={sharedBadgeTier} />}
                  </div>
                  {sharedFrom.created_at && (
                    <div className="text-[11px] text-gray-400">{t("postedOn")} {new Date(sharedFrom.created_at).toLocaleDateString()}</div>
                  )}
                </div>
              </div>
              );
            })()}
            {sharedFrom.name && <div className="text-sm font-bold mb-1 text-gray-700 dark:text-gray-200">{sharedFrom.name}</div>}
            {sharedFrom.description && <div className="text-xs text-gray-600 dark:text-gray-400 line-clamp-3 italic break-words">{sharedFrom.description}</div>}
          </div>
        )}

        {(() => {
          const isSelfAuthor = user?.id && (
            String(author?.id || author?.user_id || author?.user?.id || author?.userId || "") === String(user.id) ||
            (author?.name && String(author.name).toLowerCase().trim() === String(user.username || user.name || "").toLowerCase().trim())
          );
          const authorBadgeTier =
            getBadgeTier(author) ||
            getBadgeTier(author?.user) ||
            getBadgeTier(author?.author) ||
            (isSelfAuthor ? getBadgeTier(user) : null);
          return (
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-4">
              <div
                className="cursor-pointer hover:opacity-80 transition-opacity"
                onClick={() => onProfileClick && onProfileClick(author)}
              >
                <Avatar src={author.avatar} alt={author.name} isPremium={isPremium} badgeTier={authorBadgeTier} />
              </div>
              <div>
                <div
                  className="font-semibold cursor-pointer hover:underline flex items-center gap-1"
                  onClick={() => onProfileClick && onProfileClick(author)}
                >
                  <span>{author.name}</span>
                  {authorBadgeTier && <BadgeIcon tier={authorBadgeTier} />}
                  {!authorBadgeTier && isPremium && (
                    <FaCrown className="text-yellow-500 w-3.5 h-3.5 flex-shrink-0" title={t("premiumUser")} />
                  )}
                </div>
                <div className="text-xs text-gray-400">{date}</div>
              </div>
            </div>
          </div>
          );
        })()}

        {location && (
          <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">{location}</p>
        )}

        <h1 className="mt-6 text-xl font-bold">{title}</h1>

        {/* Render the post's own content (description/caption) below the title */}
        {content && (
          <div 
            className="mt-2 text-sm text-gray-700 dark:text-gray-300 break-words prose prose-sm dark:prose-invert max-w-none"
            dangerouslySetInnerHTML={{ __html: content }}
          />
        )}

        {(mediaType === "video" && media) ? (
          <div
            className={`mt-4 rounded-md overflow-hidden relative ${mediaWidth ? 'mx-auto' : ''}`}
            style={mediaContainerStyle}
          >
            <CustomVideoPlayer
              src={(() => {
                const s = resolveMediaUrl(media);
                if (s && !s.includes("#t=") && !s.startsWith("blob:")) return `${s}#t=0.1`;
                return s;
              })()}
              poster={resolveMediaUrl(image)}
              captions={(() => {
                const cap = (item ? extractCaptionUrl(item) : null) || (media ? extractCaptionUrl(media) : null);
                return cap ? [{ src: resolveMediaUrl(cap), srclang: "en", label: "English" }] : [];
              })()}
              autoPlay={false}
              className="w-full h-full min-h-[300px]"
              videoClassName="w-full h-full object-cover"
            />
          </div>
        ) : galleryList.length > 0 ? (
          <div className={`mt-4 w-full ${mediaWidth ? "mx-auto" : ""}`} style={mediaWidth ? { maxWidth: `${mediaWidth}px` } : undefined}>
            <div className="flex items-center justify-between mb-3">
              <span className="inline-flex items-center rounded-full bg-gray-100 dark:bg-dark_bg_3 px-3 py-1 text-sm font-medium text-gray-700 dark:text-gray-200">
                {imageCountLabel}
              </span>
            </div>
            {galleryList.length === 1 ? (
              <div className="relative w-full rounded-md overflow-hidden bg-gray-100 dark:bg-dark_bg_3">
                <img
                  src={galleryList[0]}
                  alt={title || "item"}
                  className="w-full h-auto max-h-[480px] block"
                />
              </div>
            ) : galleryList.length <= 3 ? (
              <div
                className={`grid gap-3 w-full items-start ${
                  galleryList.length === 2
                    ? "grid-cols-1 sm:grid-cols-2"
                    : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                }`}
              >
                {galleryList.map((src, idx) => (
                  <div
                    key={`${src}-${idx}`}
                    className="relative w-full min-w-0 rounded-md overflow-hidden bg-gray-100 dark:bg-dark_bg_3"
                  >
                    <img
                      src={src}
                      alt={`${title || "item"} ${idx + 1}`}
                      className="w-full h-auto max-h-[480px] block"
                    />
                    <span className="absolute left-2 top-2 rounded bg-black/50 px-2 py-0.5 text-xs text-white">
                      {idx + 1} / {galleryList.length}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="cards-container-horizontal snap-x snap-mandatory scroll-smooth">
                {galleryList.map((src, idx) => (
                  <div
                    key={`${src}-${idx}`}
                    className="relative flex-none w-[min(88vw,320px)] sm:w-80 snap-center rounded-md overflow-hidden bg-gray-100 dark:bg-dark_bg_3"
                  >
                    <img
                      src={src}
                      alt={`${title || "item"} ${idx + 1}`}
                      className="w-full h-auto max-h-[480px] block"
                    />
                    <span className="absolute left-2 top-2 rounded bg-black/50 px-2 py-0.5 text-xs text-white">
                      {idx + 1} / {galleryList.length}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : image ? (
          (() => {
            const isString = typeof image === "string";
            const looksLikeUrl = isString && /^(https?:)?\/\//i.test(image);
            const containsEmoji = isString && /\p{Emoji}/u.test(image);

            if (containsEmoji && !looksLikeUrl) {
              return (
                <div className={`mt-4 rounded-md overflow-hidden relative ${mediaWidth ? 'mx-auto' : ''}`} style={mediaContainerStyle}>
                  <div className="w-full h-64 sm:h-80 flex items-center justify-center bg-gray-50 dark:bg-dark_bg_3 video-thumbnail">
                    <div className="text-8xl sm:text-9xl select-none">{image}</div>
                  </div>
                </div>
              );
            }

            return (
              <div
                className={`mt-4 rounded-md overflow-hidden relative ${mediaWidth ? 'mx-auto' : ''}`}
                style={mediaContainerStyle}
              >
                <button
                  type="button"
                  onClick={handleDownload}
                  aria-label="download"
                  className={`absolute top-3 right-3 z-20 ${theme.bgColor || 'bg-white'} rounded-full p-2 shadow-md hover:bg-gray-50 dark:hover:bg-dark_bg_3`}
                >
                  <FaDownload className={`w-4 h-4 ${iconColorClass}`} />
                </button>
                <img src={resolveMediaUrl(image)} alt={title} className="w-full h-full object-cover" />
              </div>
            );
          })()
        ) : null}

        {signatureImage ? (
          <div className={`mt-3 ${mediaWidth ? "mx-auto" : ""}`} style={mediaWidth ? { maxWidth: `${mediaWidth}px`, width: "100%" } : {}}>
            <img
              src={resolveMediaUrl(signatureImage)}
              alt="signature"
              className="h-16 w-auto max-w-[220px] object-contain ml-auto rounded"
            />
          </div>
        ) : null}

        {/* controls (likes/comments/copy) - render below media */}
        {!hideStats && (
          <div className="mt-4">
            <div className="flex items-center gap-4 text-sm text-gray-600">
              <ItemStats
                likes={stats.likes ?? 0}
                comments={stats.comments ?? 0}
                isLiked={stats.isLiked}
                onLike={stats.onLike}
                onCommentsClick={stats.onCommentsClick}
                compact
              />

              {stats.onOffer && (
                <div className="flex items-center gap-3">
                  {stats.price !== undefined && stats.price !== null && (
                    <div className="text-lg font-bold text-gray-800 dark:text-white">
                      {formatMondoPrice(stats.price)}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={stats.onOffer}
                    className={`px-4 py-1.5 ${theme?.bgColor || 'bg-green-600'} text-white rounded-full text-sm font-medium hover:opacity-90 transition-opacity`}
                  >
                    {t("sendOffer")}
                  </button>

                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  if (stats?.onCopy) return stats.onCopy();
                  copyLink(window.location.href);
                }}
                className="flex items-center gap-2 text-sm text-gray-600 dark:text-white hover:text-gray-800"
                aria-label="copy-link"
              >
                <FaCopy className="w-4 h-4" />
              </button>

              {typeof stats.onShare === "function" && (
                <button
                  type="button"
                  onClick={(e) => {
                    e?.stopPropagation?.();
                    stats.onShare();
                  }}
                  className="flex items-center gap-2 text-sm text-gray-600 dark:text-white hover:text-gray-800"
                  aria-label="share"
                >
                  <FaShare className="w-4 h-4" />
                </button>
              )}

              {stats.onSave && (
                <button
                  type="button"
                  onClick={(e) => {
                    e?.stopPropagation?.();
                    stats.onSave();
                  }}
                  className={`flex items-center gap-2 text-sm transition-colors ${
                    stats.isSaved
                      ? "text-yellow-500"
                      : "text-gray-600 dark:text-white hover:text-gray-700 dark:hover:text-gray-300"
                  }`}
                  aria-label="save-item"
                  title={stats.isSaved ? t("saved") || "Saved" : t("save") || "Save"}
                >
                  <FaBookmark className={`w-4 h-4 ${stats.isSaved ? "fill-current" : ""}`} />
                </button>
              )}

              {stats.onReport && (
                <button
                  type="button"
                  onClick={(e) => {
                    e?.stopPropagation?.();
                    stats.onReport();
                  }}
                  className="flex items-center gap-2 text-sm text-gray-600 dark:text-white hover:text-gray-800"
                  aria-label="report-item"
                >
                  <FaFlag className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {showComments && (
        <div className="mt-6">
          <CommentList
            comments={comments}
            isLoading={isLoading}
            onProfileClick={onProfileClick}
            onReply={onReply}
            onCommentUpdated={onCommentUpdated}
            onCommentDeleted={onCommentDeleted}
            highlightedCommentId={highlightedCommentId}
            input={(
              <div className="flex flex-col gap-1">
                {replyingTo && (
                  <div className="flex items-center gap-2 text-xs text-primary font-medium bg-primary/10 px-2 py-1 rounded-md w-fit mb-1">
                    <span>Replying to @{replyingTo.username || replyingTo.user_name || "comment"}</span>
                    <button type="button" onClick={onCancelReply} className="hover:text-red-500 cursor-pointer">
                      ✕
                    </button>
                  </div>
                )}
                <EmojiInput
                  placeholder={replyingTo ? `Replying to @${replyingTo.username || replyingTo.user_name || 'comment'}...` : t("writeAComment")}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  onSubmit={() => {
                    if (!commentText?.trim()) return;
                    onCommentSubmit && onCommentSubmit(commentText.trim());
                    setCommentText("");
                  }}
                  onEmojiSelect={(em) => setCommentText((c) => (c || "") + em)}
                  isActive={commentText?.trim?.()?.length > 0}
                  className="w-full"
                />
              </div>
            )}
          />
        </div>
      )}
    </div>
  );
};

export default PostDetail;
