import React from "react";
import resolveMediaUrl from "../../utils/common/resolveMediaUrl";
import ItemStats from "../ui/ItemStats";
import { nameElipse } from "../../utils/common/nameElipse";
import { FaCopy, FaCrown, FaShare, FaFlag, FaRegThumbsUp, FaThumbsUp, FaRegComment } from "react-icons/fa6";
import { FaBookmark, FaRegBookmark } from "react-icons/fa";
import BadgeIcon, { getBadgeRingClass } from "../ui/BadgeIcon";
import { isUserPremium } from "../../configs/subscriptionKeys";
import { useSelector } from "react-redux";
import { NOTIFICATION_MODULES } from "../../app/features/user/global";
import { useTranslation } from "../../utils/useTranslation";
import { countryOptions, getFlagUrl } from "../../utils/countries";
import PakistanFlag from "../../assets/flags/pakistan.svg";
import SpainFlag from "../../assets/flags/spain.svg";
import CanadaFlag from "../../assets/flags/canada.svg";

// formatTimeDisplay moved inside component to access useTranslation

const ProfileCardGrid = ({
  title,
  subtitle,
  author,
  date,
  country,
  country_code,
  image,
  likes,
  comments,
  isLiked,
  onLike,
  onCommentsClick,
  onCopy,
  onShare,
  onReport,
  onSave,
  isSaved = false,
  onProfileClick,
  compact = true,
  smallMeta = false,
  hideStats = false,
  isPremium: isPremiumProp = false,
  premium = false,
  badgeTier = null,
  moduleType,
  /** Open Letters grid: only the actions/stats row (no title/subtitle/author block) */
  statsOnly = false,
  /** Mondo Market: city, state, country below profile row */
  locationLine = null,
}) => {
  const { t } = useTranslation();
  const user = useSelector((state) => state.user?.user);
  
  const formatTimeDisplay = (dateInput) => {
    if (!dateInput) return "";
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) return String(dateInput);

    const now = new Date();
    const diffMs = Math.abs(now - d);
    const oneDay = 24 * 60 * 60 * 1000;
    if (diffMs >= oneDay) {
      return d.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
    }

    const diffMins = Math.floor(diffMs / (60 * 1000));
    const hours = Math.floor(diffMins / 60);
    const mins = diffMins % 60;
    if (hours > 0) return `${hours}${t("hoursShort")} ${mins}${t("minutesShort")}`;
    return `${mins}${t("minutesShort")}`;
  };
  const isPremium = isPremiumProp || premium || (user?.id && isUserPremium(user) && (author === user.username || author === user.name));
  const avatarRingClass = badgeTier
    ? getBadgeRingClass(badgeTier)
    : isPremium
    ? "ring-1 ring-yellow-400 shadow-[0_0_4px_rgba(250,204,21,0.4)]"
    : "";

  const isMondoModule =
    moduleType === "item" ||
    moduleType === "MONDO_MARKET" ||
    moduleType === NOTIFICATION_MODULES.MONDO_MARKET;

  /** Resolve a country flag image for the given country / country_code. Returns null if unknown. */
  const renderCountryFlag = (countryName, countryCode) => {
    let code = countryCode ? String(countryCode).toUpperCase() : null;
    if (!code && countryName) {
      const matched = countryOptions.find((c) => c.name.toLowerCase() === String(countryName).toLowerCase());
      if (matched) code = matched.id;
    }
    const flagSrc = code ? getFlagUrl(code) : null;
    return flagSrc ? (
      <img src={flagSrc} alt={countryName} className="w-4 h-3 object-cover rounded-sm shadow-sm" />
    ) : null;
  };

  const handleProfileClick = (e) => {
    e.stopPropagation();
    if (onProfileClick) onProfileClick();
  };

  const statsRow = !hideStats && (
          <div className="w-full flex flex-nowrap items-center justify-between text-xs text-gray-600 pt-1">
            {country && !locationLine && !isMondoModule && (
              <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-white font-medium shrink-0" title={country}>
                {(() => {
                  let countryCode = country_code ? country_code.toUpperCase() : null;

                  // If we don't have a code but have a name, look it up in countryOptions
                  if (!countryCode) {
                    const matchedCountry = countryOptions.find(c => c.name.toLowerCase() === country.toLowerCase());
                    if (matchedCountry) {
                      countryCode = matchedCountry.id;
                    }
                  }

                  const flagSrc = countryCode ? getFlagUrl(countryCode) : null;
                  return flagSrc ? (
                    <img src={flagSrc} alt={country} className="w-4 h-3 object-cover rounded-sm shadow-sm" />
                  ) : null;
                })()}
                <span className="truncate max-w-[60px]">{country}</span>
              </div>
            )}

            <button
              type="button"
              onClick={onLike}
              className="inline-flex items-center gap-1.5 text-xs text-gray-700 dark:text-white hover:text-gray-900 shrink-0"
              aria-pressed={isLiked}
            >
              <span className="inline-flex items-center justify-center w-7.5 h-7.5 sm:w-8 sm:h-8 rounded-full bg-gray-100 dark:bg-gray-800">
                {isLiked ? (
                  <FaThumbsUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-yellow-500" />
                ) : (
                  <FaRegThumbsUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-600 dark:text-gray-300" />
                )}
              </span>
              <span className="font-semibold text-xs sm:text-sm">
                {(() => {
                  const num = Number(likes) || 0;
                  if (num >= 1000000) return `${(num / 1000000).toFixed(1).replace(/\.0$/, "")}M`;
                  if (num >= 1000) return `${(num / 1000).toFixed(num >= 10000 ? 0 : 1).replace(/\.0$/, "")}k`;
                  return String(num);
                })()}
              </span>
            </button>

            <button
              type="button"
              onClick={onCommentsClick}
              className="inline-flex items-center gap-1.5 text-xs text-gray-700 dark:text-white hover:text-gray-900 shrink-0"
            >
              <span className="inline-flex items-center justify-center w-7.5 h-7.5 sm:w-8 sm:h-8 rounded-full bg-gray-100 dark:bg-gray-800">
                <FaRegComment className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-600 dark:text-gray-300" />
              </span>
              <span className="font-semibold text-xs sm:text-sm">
                {(() => {
                  const num = Number(comments) || 0;
                  if (num >= 1000000) return `${(num / 1000000).toFixed(1).replace(/\.0$/, "")}M`;
                  if (num >= 1000) return `${(num / 1000).toFixed(num >= 10000 ? 0 : 1).replace(/\.0$/, "")}k`;
                  return String(num);
                })()}
              </span>
            </button>

            <button
              type="button"
              onClick={onCopy}
              className="inline-flex items-center gap-1 text-sm text-gray-600 dark:text-white hover:text-gray-800 shrink-0"
              aria-label="copy-link"
            >
              <FaCopy className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
            </button>

            {/* Share icon hidden only when no onShare handler is provided. */}
            {onShare && (
              <button
                type="button"
                onClick={onShare}
                className="inline-flex items-center gap-1 text-sm text-gray-400 dark:text-white hover:text-yellow-500 transition-colors shrink-0"
                aria-label="share-item"
                title={t("shareItem")}
              >
                <FaShare className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
              </button>
            )}
            {typeof onSave === "function" && (
              <button
                type="button"
                onClick={(e) => { e?.stopPropagation?.(); if (onSave) onSave(e); }}
                className={`inline-flex items-center gap-1 text-sm transition-colors shrink-0 ${
                  isSaved
                    ? "text-yellow-500"
                    : "text-gray-400 dark:text-white hover:text-gray-500"
                }`}
                aria-label={isSaved ? "unsave-item" : "save-item"}
                title={isSaved ? t("saved") : t("save")}
              >
                {isSaved ? <FaBookmark className="w-4.5 h-4.5 sm:w-5 sm:h-5" /> : <FaRegBookmark className="w-4.5 h-4.5 sm:w-5 sm:h-5" />}
              </button>
            )}

            {onReport && (
              <button
                type="button"
                onClick={onReport}
                className="inline-flex items-center gap-1 text-sm text-gray-400 dark:text-white hover:text-red-500 transition-colors shrink-0"
                aria-label="report-item"
                title={t("reportItem")}
              >
                <FaFlag className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
              </button>
            )}
          </div>
  );

  if (statsOnly) {
    return statsRow ? <div className="w-full mt-1.5">{statsRow}</div> : null;
  }

  return (
    <div className="w-full">
      <div
        className="text-sm font-semibold mb-0.5 truncate w-full"
        title={title}
      >
        {nameElipse(title || "", 40)}
      </div>

      <div
        className="text-xs font-normal text-gray-500 dark:text-gray-400 mb-1 truncate w-full min-h-[1.2em]"
        title={subtitle || ""}
      >
        {subtitle ? nameElipse(subtitle, 80) : ""}
      </div>

      <div>
        <div className={smallMeta ? "text-[11px] text-gray-500 dark:text-white mb-1" : "text-xs text-gray-500 dark:text-white mb-1"}>
          <div
            onClick={handleProfileClick}
            className={`${smallMeta ? "flex items-center gap-2 text-[11px] text-gray-500 dark:text-white" : "flex items-center gap-2 text-xs text-gray-500 dark:text-white"} cursor-pointer hover:underline py-0.5`}
          >
            {image ? (
              <img src={resolveMediaUrl(image)} alt={author || "avatar"} className={`w-5 h-5 rounded-full object-cover flex-shrink-0 ml-1 my-0.5 ${avatarRingClass}`} />
            ) : (
                <div className={`w-5 h-5 rounded-full bg-gray-200 flex items-center justify-center text-[10px] text-gray-700 flex-shrink-0 ml-1 my-0.5 ${avatarRingClass}`}>{(author || "U").trim().charAt(0).toUpperCase()}</div>
            )}

            <div className="flex items-center gap-1 flex-wrap min-w-0">
              <span className="truncate min-w-0">{author}</span>
              {badgeTier && <BadgeIcon tier={badgeTier} />}
              <span className="shrink-0 whitespace-nowrap"> • {formatTimeDisplay(date)}</span>
              {isMondoModule && country && (
                <span className="inline-flex items-center gap-1 shrink-0 min-w-0" title={country}>
                  <span>•</span>
                  {renderCountryFlag(country, country_code)}
                  <span className="truncate">{country}</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {locationLine && (
          <p className="mb-1 text-xs text-gray-600 dark:text-gray-300">{locationLine}</p>
        )}

        {statsRow}
      </div>
    </div>
  );
};

export default ProfileCardGrid;
