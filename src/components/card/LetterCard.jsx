import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { FaShare } from "react-icons/fa6";
import resolveMediaUrl from "../../utils/common/resolveMediaUrl";
import { nameElipse } from "../../utils/common/nameElipse";

const LetterCard = ({
  userImage,
  /** Used for avatar initials when image is missing or fails to load */
  userDisplayName,
  signImage = null,
  /** Letter gallery / thumbnail URL (string or path) — shown as hero above metadata */
  coverImage = null,
  address,
  date,
  subject,
  /** Letter body text (featured top letter — shown under subject on the left) */
  body = null,
  onClick,
  onShare,
  featured = false,
  showTopMetaInFeatured = false,
  isShared = false,
}) => {
  const borderColor = useSelector((state) => state.theme?.borderColor);
  const [avatarFailed, setAvatarFailed] = useState(false);
  useEffect(() => {
    setAvatarFailed(false);
  }, [userImage]);

  const coverSrc = coverImage ? resolveMediaUrl(coverImage) : "";
  const signSrc = signImage ? resolveMediaUrl(signImage) : "";
  const avatarSrc = userImage ? resolveMediaUrl(userImage) : "";
  const avatarInitial =
    (userDisplayName || "U").trim().charAt(0).toUpperCase() || "U";
  const showAvatarImg = Boolean(avatarSrc) && !avatarFailed;

  return (
    <div
      onClick={onClick}
      className={`letter-card relative flex flex-col ${borderColor || "border-yellow-500"} ${featured ? "featured" : ""} ${!signSrc && !coverSrc ? "pb-5" : ""}`}
    >
      {isShared && (
        <div className="absolute left-2 top-2 z-20 bg-yellow-400 text-yellow-900 text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-tight shadow-sm">
          Shared
        </div>
      )}

      {/* Top avatar + share: grid cards only. Featured top letter uses ProfileCard row (like other modules). */}
      {(!featured || showTopMetaInFeatured) && (
        <div className={`flex items-center justify-between gap-2 w-full shrink-0 ${isShared ? "pt-8" : "pt-1"}`}>
          {showAvatarImg ? (
            <img
              src={avatarSrc}
              onError={() => setAvatarFailed(true)}
              className="w-9 h-9 object-cover rounded-full border border-gray-200 dark:border-gray-600 bg-gray-100 dark:bg-dark_bg_3 flex-shrink-0"
              alt=""
            />
          ) : (
            <div
              className="w-9 h-9 rounded-full border border-gray-200 dark:border-gray-600 bg-gray-200 dark:bg-dark_bg_3 flex items-center justify-center text-sm font-semibold text-gray-700 dark:text-gray-200 flex-shrink-0"
              aria-hidden
            >
              {avatarInitial}
            </div>
          )}
          {onShare ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onShare();
              }}
              className="p-1.5 rounded-full bg-white/90 dark:bg-black/50 border border-gray-200/80 dark:border-gray-600 hover:bg-white dark:hover:bg-black transition-colors z-10 flex-shrink-0"
              aria-label="share"
            >
              <FaShare className="w-3.5 h-3.5 text-black dark:text-white" />
            </button>
          ) : (
            <span className="w-9 flex-shrink-0" aria-hidden />
          )}
        </div>
      )}

      {featured && isShared ? <div className="pt-6 shrink-0" aria-hidden /> : null}

      {/* Date and Address */}
      <div className="w-full flex items-center justify-end gap-1 mb-2 my-1">
        <p className="text-xs font-semibold">{nameElipse(address, 9)},</p>
        <p className="text-xs font-semibold">
          {new Date(date).toLocaleDateString("en-US", {
            dateStyle: "long",
          })}
        </p>
      </div>

      {/* Subject */}
      <div className="flex items-center gap-1">
        <span className="text-sm font-semibold">Subject:</span>
        <span className="text-xs">{nameElipse(subject, 20)}</span>
      </div>

      {featured && body && String(body).trim() ? (
        <div 
          className="mt-2 w-full text-left text-xs text-gray-700 dark:text-gray-200 prose prose-sm dark:prose-invert max-w-none break-word"
          dangerouslySetInnerHTML={{ __html: body }}
        />
      ) : !featured && body && String(body).trim() ? (
        <div className="mt-1 w-full text-left text-[10px] text-gray-500 line-clamp-2">
          {String(body).replace(/<[^>]*>?/gm, "")}
        </div>
      ) : null}

      {coverSrc ? (
        <div
          className={`w-full rounded-md overflow-hidden border border-gray-200 dark:border-gray-600 bg-gray-100 dark:bg-dark_bg_3 aspect-video ${featured ? "mt-3" : "mt-2"}`}
        >
          <img
            src={coverSrc}
            alt=""
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover"
          />
        </div>
      ) : null}

      {/* Signature */}
      {signSrc ? (
        <div className="w-full flex justify-end mt-2">
          <img
            src={signSrc}
            loading="lazy"
            decoding="async"
            className="w-16 h-16 object-contain"
            alt="sign"
            style={{
              imageRendering: "-webkit-optimize-contrast",
            }}
          />
        </div>
      ) : null}
    </div>
  );
};

export default React.memo(LetterCard);
