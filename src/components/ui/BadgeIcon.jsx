import React from "react";

// Color constants
export const BLUE_TURQUOISE_COLOR = "#00D5FF";
export const GOLD_COLOR = "#F59E0B";

const STARBURST_POINTS = Array.from({ length: 32 }, (_, i) => {
  const r = i % 2 === 0 ? 48 : 40;
  const angle = (i * Math.PI) / 16;
  const x = (50 + r * Math.cos(angle)).toFixed(2);
  const y = (50 + r * Math.sin(angle)).toFixed(2);
  return `${x},${y}`;
}).join(" ");

export const StarburstBadgeSvg = ({
  color = BLUE_TURQUOISE_COLOR,
  hasCheckmark = false,
  className = "w-5 h-5",
  title = "Badge",
}) => (
  <svg
    viewBox="0 0 100 100"
    className={`inline-block object-contain flex-shrink-0 ${className}`}
    aria-label={title}
    title={title}
  >
    {/* Outer 16-point Starburst polygon */}
    <polygon points={STARBURST_POINTS} fill={color} />
    {/* Inner White Circle */}
    <circle cx="50" cy="50" r="28" fill="#FFFFFF" />
    {/* Checkmark */}
    {hasCheckmark && (
      <path
        d="M 37 51 L 46 60 L 64 39"
        fill="none"
        stroke={color}
        strokeWidth="8.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    )}
  </svg>
);

export const BlueTurquoiseBadgeSvg = ({
  hasCheckmark = false,
  className = "w-5 h-5",
  title = "Blue Turquoise Badge",
}) => (
  <StarburstBadgeSvg
    color={BLUE_TURQUOISE_COLOR}
    hasCheckmark={hasCheckmark}
    className={className}
    title={title}
  />
);

export const GoldBadgeSvg = ({
  hasCheckmark = false,
  className = "w-5 h-5",
  title = "Gold Badge",
}) => (
  <StarburstBadgeSvg
    color={GOLD_COLOR}
    hasCheckmark={hasCheckmark}
    className={className}
    title={title}
  />
);

const BADGE_STYLES = {
  blue: {
    color: BLUE_TURQUOISE_COLOR,
    ring: "ring-2 ring-[#00D5FF] shadow-[0_0_8px_rgba(0,213,255,0.5)]",
    label: "Blue Turquoise Badge",
    hasCheckmark: false,
  },
  blue_basic: {
    color: BLUE_TURQUOISE_COLOR,
    ring: "ring-2 ring-[#00D5FF] shadow-[0_0_8px_rgba(0,213,255,0.5)]",
    label: "Blue Basic Badge",
    hasCheckmark: false,
  },
  blue_premium: {
    color: BLUE_TURQUOISE_COLOR,
    ring: "ring-2 ring-[#00D5FF] shadow-[0_0_8px_rgba(0,213,255,0.5)]",
    label: "Blue Premium Badge",
    hasCheckmark: true,
  },
  gold: {
    color: GOLD_COLOR,
    ring: "ring-2 ring-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]",
    label: "Gold Basic Badge",
    hasCheckmark: false,
  },
  gold_basic: {
    color: GOLD_COLOR,
    ring: "ring-2 ring-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]",
    label: "Gold Basic Badge",
    hasCheckmark: false,
  },
  gold_premium: {
    color: GOLD_COLOR,
    ring: "ring-2 ring-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]",
    label: "Gold Premium Badge",
    hasCheckmark: true,
  },
};

const SIZE_CLASS = {
  sm: "w-3.5 h-3.5",
  md: "w-5 h-5",
  lg: "w-6 h-6",
  xl: "w-8 h-8",
};

const BadgeIcon = ({
  tier,
  size = "sm",
  showIcon = true,
  hasCheckmark = undefined,
  className = "",
}) => {
  if (!tier) return null;

  const tierKey = String(tier).toLowerCase();
  const style = BADGE_STYLES[tierKey] || BADGE_STYLES.blue;
  const sizeClass = SIZE_CLASS[size] || SIZE_CLASS.sm;

  if (!showIcon) {
    return (
      <span
        className={`inline-block ${style.ring} rounded-full ${className}`}
        title={style.label}
      />
    );
  }

  const isCheckmarkEnabled =
    hasCheckmark !== undefined
      ? hasCheckmark
      : style.hasCheckmark !== undefined
      ? style.hasCheckmark
      : false;

  return (
    <StarburstBadgeSvg
      color={style.color}
      hasCheckmark={isCheckmarkEnabled}
      className={`${sizeClass} ${className}`}
      title={style.label}
    />
  );
};

export const getBadgeRingClass = (tier) => {
  const key = String(tier || "").toLowerCase();
  return BADGE_STYLES[key]?.ring || BADGE_STYLES.blue.ring;
};

export default BadgeIcon;

