/**
 * Map backend quality to Agora Web SDK encoderConfig.
 * Prefer named profiles; fall back to explicit dimensions if needed.
 */
export function encoderConfigForQuality(quality) {
  switch (quality) {
    case "1080p":
      return "1080p_1";
    case "720p":
      return "720p_1";
    case "480p":
    default:
      return "480p_1";
  }
}

export function formatDurationLabel(maxDurationSec) {
  const hours = maxDurationSec / 3600;
  if (Number.isInteger(hours)) return `${hours}h`;
  return `${hours}h`;
}
