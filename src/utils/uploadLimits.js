import { getBadgeTier } from "./badgePlans.js";

export const UPLOAD_LIMITS = {
  free: {
    badgeTier: "free",
    maxFileSizeBytes: 20 * 1024 * 1024,
    maxVideoDurationSec: 120,
    maxVideosPerDay: 3,
  },
  blue: {
    badgeTier: "blue",
    maxFileSizeBytes: 50 * 1024 * 1024,
    maxVideoDurationSec: 600,
    maxVideosPerDay: 6,
  },
  blue_premium: {
    badgeTier: "blue_premium",
    maxFileSizeBytes: 50 * 1024 * 1024,
    maxVideoDurationSec: 600,
    maxVideosPerDay: 10,
  },
  gold: {
    badgeTier: "gold",
    maxFileSizeBytes: 200 * 1024 * 1024,
    maxVideoDurationSec: 3600,
    maxVideosPerDay: 20,
  },
  gold_premium: {
    badgeTier: "gold_premium",
    maxFileSizeBytes: 200 * 1024 * 1024,
    maxVideoDurationSec: 3600,
    maxVideosPerDay: 50,
  },
};

export function getUploadLimitsFromUser(user) {
  if (!user) return { ...UPLOAD_LIMITS.free };
  const tier = getBadgeTier(user);
  if (tier && UPLOAD_LIMITS[tier]) {
    return { ...UPLOAD_LIMITS[tier] };
  }
  return { ...UPLOAD_LIMITS.free };
}

export function formatFileSizeLabel(bytes) {
  const mb = bytes / (1024 * 1024);
  return `${Math.round(mb)} MB`;
}

export function formatDurationLabel(seconds) {
  const min = seconds / 60;
  return Number.isInteger(min) ? `${min} min` : `${min.toFixed(1)} min`;
}

export function formatUploadTierLabel(badgeTier) {
  const tier = String(badgeTier || "free").toLowerCase();
  if (tier === "gold_premium") return "Gold Premium badge";
  if (tier === "gold") return "Basic Gold badge";
  if (tier === "blue_premium") return "Blue Premium badge";
  if (tier === "blue") return "Basic Blue badge";
  return "Free account";
}

export function isVideoFile(file) {
  if (!file) return false;
  const type = String(file.type || "").toLowerCase();
  if (type.startsWith("video/")) return true;
  const name = String(file.name || "").toLowerCase();
  return /\.(mp4|mov|avi|mkv|webm|m4v)$/i.test(name);
}
