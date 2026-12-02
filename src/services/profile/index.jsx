import { FaRegThumbsUp, FaThumbsUp } from "react-icons/fa";
import { FaCrown } from "react-icons/fa6";
import BadgeIcon, { getBadgeRingClass } from "../../components/ui/BadgeIcon";

export const ImageCard = ({ image, title, subTitle, isPremium, badgeTier, bio, totalLikes, isLiked, onLike, showLike = false, actions, onClickLike }) => {
  const ringClass = badgeTier
    ? getBadgeRingClass(badgeTier)
    : isPremium
    ? "ring-2 ring-yellow-400 shadow-[0_0_12px_rgba(250,204,21,0.6)]"
    : "";

  return (
    <div className={`flex flex-col items-center justify-center gap-4`}>
      <div className={ringClass ? `rounded-full ${ringClass}` : ""}>
        {image ? (
          <img
            style={{ imageRendering: "-webkit-optimize-contrast" }}
            className={`img-card-avatar object-cover`}
            src={image}
            alt="Avatar"
          />
        ) : title ? (
          <div className={`img-card-avatar  text-gray-500`}>
            <p className="text-3xl">{title?.charAt(0).toUpperCase()}</p>
          </div>
        ) : null}
      </div>

      <div className="flex-1 min-w-0 flex justify-center items-center flex-col gap-1 w-full max-w-lg">
        <div className="md:text-base text-sm font-semibold text-gray-800 dark:text-gray-200 text-center flex items-center justify-center gap-1.5">
          <span>{title}</span>
          {badgeTier && <BadgeIcon tier={badgeTier} size="lg" />}
          {isPremium && <FaCrown className="text-yellow-500 w-4 h-4 flex-shrink-0" title="Premium User" />}
        </div>

        <div
          className={`text-gray-600 dark:text-gray-400 break-words whitespace-pre-line text-center`}
        >
          {subTitle}
        </div>

        {bio && (
          <div className="text-sm text-gray-500 dark:text-gray-400 mt-2 italic text-center px-4">
            {bio}
          </div>
        )}

        <div className="flex items-center justify-center gap-3 mt-3 flex-wrap">
          {showLike && (
            <div
              className={`flex items-center gap-2 bg-gray-50 dark:bg-dark_bg_4 px-4 py-1.5 rounded-full border dark:border-gray-700 shadow-sm transition-all hover:shadow-md ${onClickLike ? 'cursor-pointer hover:bg-gray-100 dark:hover:bg-dark_bg_3' : ''}`}
              onClick={(e) => {
                if (onClickLike) {
                  e.preventDefault();
                  onClickLike();
                }
              }}
            >
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  onLike && onLike();
                }}
                className="focus:outline-none transform active:scale-125 transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={!onLike}
              >
                {isLiked ? (
                  <FaThumbsUp className="text-yellow-500 w-5 h-5" />
                ) : (
                  <FaRegThumbsUp className="text-gray-400 hover:text-yellow-400 w-5 h-5 transition-colors" />
                )}
              </button>
              <span className="text-sm font-bold text-gray-700 dark:text-gray-200">
                {totalLikes || 0}
              </span>
            </div>
          )}
          {actions}
        </div>
      </div>
    </div>
  );
};

export const CountCard = ({ count = 0, title, onClick, active = false }) => (
  <div
    onClick={onClick}
    className={`dark:bg-dark_bg_5 bg-white shadow-sm rounded-xl p-4 w-full text-center border transition-all duration-200 cursor-pointer select-none ${
      active
        ? "border-amber-500 ring-2 ring-amber-400/60 dark:ring-amber-500/60 shadow-md scale-[1.02]"
        : "border-gray-200 dark:border-gray-800 hover:border-amber-400 dark:hover:border-amber-500 hover:shadow-md hover:-translate-y-0.5"
    }`}
  >
    <h2 className="text-2xl font-bold dark:text-dark_text_1 text-dark_bg_4">
      {count}
    </h2>
    <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1 font-medium truncate" title={title}>
      {title}
    </p>
  </div>
);

