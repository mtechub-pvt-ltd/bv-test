import React from "react";
import { useSelector } from "react-redux";
import resolveMediaUrl from "../../utils/common/resolveMediaUrl";
import { firstGalleryImage } from "../../utils/common/firstGalleryImage";
import { nameElipse } from "../../utils/common/nameElipse";
import ProfileCardGrid from "./ProfileCardGrid";
import { FaCrown } from "react-icons/fa6";
import BadgeIcon, { getBadgeRingClass } from "../ui/BadgeIcon";
import { getBadgeTier } from "../../utils/badgePlans";
import { isUserPremium } from "../../configs/subscriptionKeys";

const stripHtml = (s) => {
  if (s == null || s === "") return "";
  return String(s)
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const extractCount = (obj, fields) => {
  if (!obj) return 0;
  for (const field of fields) {
    const val = obj[field];
    if (val !== undefined && val !== null) {
      if (Array.isArray(val)) return val.length;
      if (typeof val === "number") return val;
      if (typeof val === "string" && !Number.isNaN(Number(val))) return Number(val);
    }
  }
  return 0;
};

const likeFields = [
  "likes",
  "likes_count",
  "total_likes",
  "totalLikes",
  "TotalLikes",
  "like_count",
  "LikeCount",
];
const commentFields = [
  "comments",
  "comments_count",
  "total_comments",
  "totalComments",
  "comment_count",
  "TotalComments",
  "count",
  "Comments",
];

const formatLetterDate = (d) => {
  if (!d) return "";
  try {
    const dt = new Date(d);
    if (Number.isNaN(dt.getTime())) return "";
    return dt.toLocaleDateString(undefined, {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "";
  }
};

/**
 * Open Letters grid card: preview area with subject, body, signature only (no gallery thumbs);
 * profile + stats via ProfileCardGrid.
 */
const LetterGridItem = ({
  item,
  onClick,
  onLike,
  onCommentsClick,
  onCopy,
  onShare,
  onReport,
  onProfileClick,
  onSave,
  isSaved = false,
  hideStats = false,
  featured = false,
  moduleType,
  onFullscreen,
}) => {
  const borderColor = useSelector((state) => state.theme?.borderColor);
  const op = item?.original_post;
  const subject =
    op?.subject_place ||
    op?.subject ||
    item?.subject_place ||
    item?.subject ||
    item?.title ||
    item?.name ||
    "";
  const bodyRaw = op?.body ?? item?.body ?? item?.description ?? "";
  const bodyText = stripHtml(bodyRaw);
  const address = op?.address || item?.address || "";
  const coverRaw =
    op?.image ||
    op?.thumbnail ||
    firstGalleryImage(op?.images) ||
    item?.original_image ||
    item?.image ||
    item?.thumbnail ||
    firstGalleryImage(item?.images) ||
    null;
  const coverSrc = coverRaw ? resolveMediaUrl(coverRaw) : "";

  const author =
    item?.username || item?.author || item?.name || item?.user || item?.user_name;
  const authorImage =
    item?.profile_image ||
    item?.user_image ||
    item?.userimage ||
    item?.userImage ||
    item?.author_image ||
    item?.avatar;
  const date =
    item?.created_at || item?.date || item?.post_date || item?.top_added_date;
  const country = item?.country || (op && op.country) || null;
  const country_code = item?.country_code || (op && op.country_code) || null;

  const currentUser = useSelector((state) => state.user?.user || state.auth?.user);
  const authorUserId = item?.user_id || item?.userId || item?.created_by || item?.author_id;
  const isSelfCard = Boolean(
    currentUser?.id &&
    (String(authorUserId) === String(currentUser?.id) ||
     (author && String(author).toLowerCase() === String(currentUser?.username || currentUser?.name || "").toLowerCase()))
  );

  const isPremium = isUserPremium(item) || isUserPremium(op);

  const badgeTier =
    getBadgeTier(item?.user) ||
    getBadgeTier(item?.author) ||
    getBadgeTier(item?.user_details) ||
    getBadgeTier(item) ||
    getBadgeTier(op) ||
    (isSelfCard ? getBadgeTier(currentUser) : null);

  const avatarRingClass = badgeTier
    ? getBadgeRingClass(badgeTier)
    : isPremium
    ? "ring-1 ring-yellow-400"
    : "";

  const widthClass = featured ? "w-full" : "w-64 md:w-72";

  const likes =
    extractCount(item, likeFields) || extractCount(op, likeFields);
  const commentsCount =
    extractCount(item, commentFields) || extractCount(op, commentFields);
  const isLiked = !!(
    item &&
    (item?.is_liked ||
      item?.liked ||
      op?.is_liked ||
      op?.liked)
  );

  const rawImages =
    op?.images ||
    item?.images ||
    item?.item_images ||
    item?.pic_tour_images ||
    null;

  const validImages = Array.isArray(rawImages) && rawImages.length > 0
    ? rawImages
        .map((img) =>
          typeof img === "object"
            ? img?.image || img?.url || img?.path || img?.secure_url
            : img
        )
        .filter(Boolean)
    : coverRaw
    ? [coverRaw]
    : [];

  const recipient =
    op?.recipient ||
    op?.to ||
    op?.letter_to ||
    item?.recipient ||
    item?.to ||
    item?.letter_to ||
    item?.address_to ||
    "";

  const isLongText = bodyText.length > (featured ? 400 : 240);
  const displayText = isLongText
    ? `${bodyText.slice(0, featured ? 400 : 240).trim()}...`
    : bodyText;

  return (
    <div
      className={`letter-grid-item ${featured ? "featured w-full block" : "grid-item-with-profile inline-block " + widthClass}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      style={featured ? { width: "100%", maxWidth: "100%", minWidth: 0, display: "block" } : undefined}
    >
      <div
        className={`flex flex-col w-full p-2.5 border-b-4 border-t-4 ${borderColor || "border-yellow-500"} bg-white dark:bg-dark_bg_2 rounded-sm cursor-pointer ${featured ? "min-h-[24rem]" : "min-h-[22rem] md:min-h-[24rem]"}`}
      >
        {/* Upper Content: Header + Subject + To + Body Text + Pictures (Glued together with NO gap) */}
        <div className="flex flex-col w-full">
          {/* Author Header */}
          <div 
            className="flex items-start gap-2 shrink-0 w-full min-w-0 cursor-pointer group"
            onClick={(e) => {
              e.stopPropagation();
              onProfileClick?.();
            }}
          >
            <div className="flex-shrink-0 text-left relative">
              {authorImage ? (
                <img
                  src={resolveMediaUrl(authorImage)}
                  alt={author || ""}
                  className={`w-8 h-8 rounded-full object-cover border border-gray-200 dark:border-gray-600 ml-1 my-0.5 ${avatarRingClass}`}
                />
              ) : (
                <div
                  className={`w-8 h-8 rounded-full bg-gray-200 dark:bg-dark_bg_3 flex items-center justify-center text-xs font-semibold text-gray-700 dark:text-gray-200 ml-1 my-0.5 ${avatarRingClass}`}
                >
                  {(author || "U").trim().charAt(0).toUpperCase()}
                </div>
              )}
              {!badgeTier && isPremium && (
                <div className="absolute -bottom-0.5 -right-0.5 bg-black/70 rounded-full p-0.5 backdrop-blur-sm drop-shadow border border-white/20 pointer-events-none">
                  <FaCrown className="text-yellow-400 w-2.5 h-2.5" />
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1 text-[11px] leading-tight text-gray-600 dark:text-gray-300">
              <span className="font-semibold text-gray-900 dark:text-white truncate block group-hover:underline">
                {author}
                {badgeTier && (
                  <BadgeIcon tier={badgeTier} className="inline align-middle ml-1" size="xs" />
                )}
              </span>
              <span className="line-clamp-1 break-words text-gray-500 text-[10px] group-hover:text-gray-600 dark:group-hover:text-gray-200 mt-0.5">
                {country ? `${country}, ` : address ? `${nameElipse(address, 18)}, ` : null}
                {formatLetterDate(date)}
              </span>
            </div>
          </div>

          {/* Subject & Recipient Lines */}
          <div className="mt-3.5 shrink-0 min-w-0 space-y-1 text-[11px] leading-tight">
            {subject && (
              <div className="truncate">
                <span className="font-semibold text-gray-900 dark:text-white">Object: </span>
                <span className="text-gray-800 dark:text-gray-200">{nameElipse(subject, featured ? 48 : 30)}</span>
              </div>
            )}
            {recipient && (
              <div className="truncate">
                <span className="font-semibold text-gray-900 dark:text-white">To: </span>
                <span className="text-gray-600 dark:text-gray-300">{nameElipse(recipient, featured ? 48 : 30)}</span>
              </div>
            )}
          </div>

          {/* Extended Body Text — Flows directly down into the pictures without empty gap */}
          <div className="mt-1.5 text-[11px] text-gray-700 dark:text-gray-200 leading-snug">
            <p className="break-words whitespace-pre-line inline">
              {displayText || "\u00a0"}
            </p>
            {isLongText && (
              <span className="text-yellow-600 dark:text-yellow-400 font-semibold hover:underline inline ml-1 cursor-pointer">
                more
              </span>
            )}
          </div>

          {/* Attached Pictures / Image Strip — Sits directly beneath text */}
          {validImages.length > 0 && (
            <div className="mt-2 w-full relative group">
              {validImages.length > 1 ? (
                <div className="grid grid-cols-3 gap-1.5 w-full">
                  {validImages.slice(0, 3).map((imgSrc, idx) => (
                    <img
                      key={idx}
                      src={resolveMediaUrl(imgSrc)}
                      alt=""
                      className="w-full h-24 sm:h-28 md:h-32 object-cover rounded border border-gray-100 dark:border-gray-700"
                      style={{ imageRendering: "-webkit-optimize-contrast" }}
                    />
                  ))}
                </div>
              ) : (
                <img
                  src={resolveMediaUrl(validImages[0])}
                  alt=""
                  className={`w-full object-cover rounded border border-gray-100 dark:border-gray-700 ${featured ? "h-64 sm:h-80 md:h-96" : "h-36 sm:h-40 md:h-44"}`}
                  style={{ imageRendering: "-webkit-optimize-contrast" }}
                />
              )}
              {typeof onFullscreen === "function" && (
                <button
                  type="button"
                  aria-label="open-fullscreen"
                  title="Open fullscreen"
                  onClick={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    onFullscreen(e);
                  }}
                  className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity bg-yellow-400 hover:bg-yellow-300 text-gray-900 rounded p-1 shadow-md ring-1 ring-yellow-500/30"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5">
                    <path d="M7 14H5v5h5v-2H7v-3zm0-4h2V7h3V5H7v5zm10 8h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z" />
                  </svg>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Stats Rail at bottom */}
        <div className="mt-auto pt-2">
          <ProfileCardGrid
            statsOnly
            title=""
            subtitle=""
            author={author}
            date={date}
            country={country}
            country_code={country_code}
            image={authorImage}
            likes={likes}
            comments={commentsCount}
            isLiked={isLiked}
            onLike={onLike}
            onCommentsClick={onCommentsClick}
            onCopy={onCopy}
            onShare={onShare}
            onReport={onReport}
            onSave={onSave}
            isSaved={isSaved}
            onProfileClick={onProfileClick}
            hideStats={hideStats}
            isPremium={isPremium}
            moduleType={moduleType}
          />
        </div>
      </div>
    </div>
  );
};

export default LetterGridItem;
