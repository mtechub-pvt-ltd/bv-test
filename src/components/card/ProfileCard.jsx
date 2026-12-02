import React from "react";
import resolveMediaUrl from "../../utils/common/resolveMediaUrl";
import { useSelector } from "react-redux";
import { FaCrown } from "react-icons/fa6";
import { countryOptions, getFlagUrl } from "../../utils/countries";
import BadgeIcon, { getBadgeRingClass } from "../ui/BadgeIcon";
import { isUserPremium } from "../../configs/subscriptionKeys";


const formatDate = (d) => {
  if (!d) return "";
  try {
    const dt = new Date(d);
    return dt.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
  } catch (e) {
    return d;
  }
};

const ProfileCard = ({
  title,
  subTitle,
  image,
  date,
  country,
  country_code,
  subTitleSize = "text-base",
  controls = null,
  onProfileClick,
  isPremium: isPremiumProp = false,
  premium = false,
  badgeTier: badgeTierProp = null,
  /** TopRecord / narrow column: keep name, date, and actions on one row */
  compact = false,
  /** Mondo Market: city, state, country below profile row */
  locationLine = null,
}) => {
  const theme = useSelector((state) => state.theme);
  const user = useSelector((state) => state.user?.user);
  const isPremium = isPremiumProp || premium || (user?.id && isUserPremium(user) && (title === user.username || title === user.name));
  const badgeTier = badgeTierProp;
  const avatarRingClass = badgeTier
    ? getBadgeRingClass(badgeTier)
    : isPremium
    ? "ring-2 ring-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.5)]"
    : "";

  return (
    <div>
      <div className="flex items-center gap-3 py-0.5">
      {/* Small avatar */}
      <div
        className={`flex-shrink-0 ${onProfileClick ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''}`}
        onClick={() => onProfileClick && onProfileClick()}
      >
        {image ? (
          <img
            src={resolveMediaUrl(image)}
            alt={title || "avatar"}
            className={`w-8 h-8 rounded-full object-cover ml-1 my-0.5 ${avatarRingClass}`}
          />
        ) : (
            <div className={`w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-sm font-semibold text-gray-700 ml-1 my-0.5 ${avatarRingClass}`}>
            {(title || "U").trim().charAt(0).toUpperCase()}
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        {/* Top title removed per request (do not show the header title here) */}
        {date ? (
          compact ? (
            <div className="flex flex-row flex-nowrap items-center gap-2 min-w-0 w-full">
              <div
                className={`min-w-0 flex-1 flex flex-row flex-nowrap items-center gap-1 text-xs text-gray-600 dark:text-white ${onProfileClick ? "cursor-pointer hover:underline" : ""}`}
                onClick={() => onProfileClick && onProfileClick()}
              >
                <span className="truncate min-w-0">{title || subTitle || "system generated"}</span>
                {badgeTier && <BadgeIcon tier={badgeTier} />}
                {isPremium && <FaCrown className="text-yellow-500 w-3.5 h-3.5 flex-shrink-0" title="Premium User" />}
                <span className="flex-shrink-0 whitespace-nowrap">• {formatDate(date)}</span>
                {country && !locationLine && (
                  <div className="hidden sm:flex items-center gap-1 ml-1 flex-shrink-0" title={country}>
                    <span>•</span>
                    {(() => {
                      let countryCode = country_code ? country_code.toUpperCase() : null;
                      if (!countryCode) {
                        const matchedCountry = countryOptions.find((c) => c.name.toLowerCase() === country.toLowerCase());
                        if (matchedCountry) countryCode = matchedCountry.id;
                      }
                      const flagSrc = countryCode ? getFlagUrl(countryCode) : null;
                      return flagSrc ? <img src={flagSrc} alt={country} className="w-3.5 h-2.5 object-cover rounded-sm" /> : null;
                    })()}
                    <span className="dark:text-white truncate max-w-[4.5rem]">{country}</span>
                  </div>
                )}
              </div>
              {controls ? <div className="flex-shrink-0 flex items-center">{controls}</div> : null}
            </div>
          ) : (
          <div className="flex flex-col md:flex-row md:items-center md:justify-between">
            <div
              className={`md:${subTitleSize} text-xs text-gray-600 dark:text-white break-words whitespace-pre-line ${onProfileClick ? 'cursor-pointer hover:underline' : ''} flex items-center gap-1 flex-wrap`}
              onClick={() => onProfileClick && onProfileClick()}
            >
              {title || subTitle || 'system generated'}
              {badgeTier && <BadgeIcon tier={badgeTier} />}
              {isPremium && <FaCrown className="text-yellow-500 w-3.5 h-3.5 flex-shrink-0" title="Premium User" />}
              <span> • {formatDate(date)}</span>
              {country && !locationLine && (
                <div className="flex items-center gap-1 ml-1" title={country}>
                  <span> • </span>
                  {(() => {
                    let countryCode = country_code ? country_code.toUpperCase() : null;
                    if (!countryCode) {
                      const matchedCountry = countryOptions.find(c => c.name.toLowerCase() === country.toLowerCase());
                      if (matchedCountry) countryCode = matchedCountry.id;
                    }
                    const flagSrc = countryCode ? getFlagUrl(countryCode) : null;
                    return flagSrc ? <img src={flagSrc} alt={country} className="w-3.5 h-2.5 object-cover rounded-sm" /> : null;
                  })()}
                  <span className="dark:text-white">{country}</span>
                </div>
              )}
            </div>
            {controls ? <div className="mt-2 md:mt-0 md:ml-3 flex items-center flex-shrink-0">{controls}</div> : null}
          </div>
          )
        ) : subTitle ? (
          <div className={`md:${subTitleSize} text-xs text-gray-600 dark:text-white break-words whitespace-pre-line`}>{subTitle}</div>
        ) : null}
      </div>
      </div>

      {locationLine && (
        <p className="mt-1.5 pl-11 text-xs text-gray-600 dark:text-gray-300">{locationLine}</p>
      )}
    </div>
  );
};

export default ProfileCard;
