import moduleMapping from "./moduleMapping.json";

export const BANNER_TIERS = ["premium", "middle", "lower"];

export const MODULE_BANNER_TIER = {
  video_category: "premium",
  pic_category: "middle",
  news_category: "middle",
  sports_category: "middle",
  disc_category: "middle",
  tv_progmax_category: "middle",
  qafi_category: "middle",
  learning_hobbies_category: "middle",
  kid_vids_category: "lower",
  fan_star_category: "lower",
  cinematics_category: "lower",
  gebc_category: "lower",
  item_category: "lower",
  mass_app: "lower",
};

export const TIER_RATE_USD_PER_3SEC = {
  premium: 0.05,
  middle: 0.025,
  lower: 0.01,
};

export const TIER_DAILY_RATES_DEFAULT = {
  premium: 5.00,
  middle: 2.50,
  lower: 1.00,
};

export const TIER_LABELS = {
  premium: "Top / Premium Tier",
  middle: "Middle Tier",
  lower: "Lower Tier",
};

/** Flat campaign checkout amounts (same ratios as exposure rates until metered billing). */
export const TIER_FLAT_CAMPAIGN_USD = {
  premium: 50,
  middle: 25,
  lower: 12.5,
};

export const BANNER_TIER_LOOKUP_KEYS = {
  premium: "banner-top-subscription-key",
  middle: "banner-middle-subscription-key",
  lower: "banner-lower-subscription-key",
};

export const BANNER_TIER_CONFIG = [
  {
    key: "premium",
    lookupKey: "banner-top-subscription-key",
    label: "Top / Premium Tier",
    badge: "Highest Visibility",
    tagline: "Above Video-Mania on Home",
    fee: 50,
    dailyRate: 5.00,
    rate: 0.05,
    rateText: "US$0.050 / 3-sec view",
    ratioLabel: "Prime Feed",
    description: "Highest visibility placement at the very top of Home feed",
    features: [
      "Minimum Visible Time (Qualified Exposure): ≥ 3 seconds",
      "Placement: Top Banner (Above Video-Mania)",
      "Daily Rate: Configurable per-day pricing",
      "Module: Video-Mania (Prime Top Feed)",
      "High-impact audience reach & impressions",
    ],
  },
  {
    key: "middle",
    lookupKey: "banner-middle-subscription-key",
    label: "Middle Tier",
    badge: "Most Popular",
    tagline: "Mid Home & Module Pages",
    fee: 25,
    dailyRate: 2.50,
    rate: 0.025,
    rateText: "US$0.025 / 3-sec view",
    ratioLabel: "7 Modules",
    description: "High visibility across mid-scroll and standard module pages",
    features: [
      "Minimum Visible Time (Qualified Exposure): ≥ 3 seconds",
      "Placement: Mid-Feed & Category Module Pages",
      "Daily Rate: Configurable per-day pricing",
      "7 Modules: Pic Tours, On-News, Sports & more",
      "Targeted audience category exposure",
    ],
  },
  {
    key: "lower",
    lookupKey: "banner-lower-subscription-key",
    label: "Lower Tier",
    badge: "Budget Friendly",
    tagline: "Lower Home & Module Pages",
    fee: 12.5,
    dailyRate: 1.00,
    rate: 0.01,
    rateText: "US$0.010 / 3-sec view",
    ratioLabel: "6 Modules",
    description: "Budget-friendly exposure across niche and specialized modules",
    features: [
      "Minimum Visible Time (Qualified Exposure): ≥ 3 seconds",
      "Placement: Lower Feed & Specialized Module Pages",
      "Daily Rate: Configurable per-day pricing",
      "6 Modules: Kids Vids, Fan-Star, Cinematic & more",
      "Cost-effective targeted exposure",
    ],
  },
];

export function getTierForModule(moduleKey) {
  return MODULE_BANNER_TIER[moduleKey] || "middle";
}

export function getTierLabel(tier) {
  return TIER_LABELS[tier] || tier;
}

export function getFlatCampaignFee(tier) {
  return TIER_FLAT_CAMPAIGN_USD[tier] ?? TIER_FLAT_CAMPAIGN_USD.middle;
}

export function getLookupKeyForTier(tier) {
  return BANNER_TIER_LOOKUP_KEYS[tier] || "banner-subscription-key";
}

export function getModulesByTier(tier) {
  if (!tier) return [];
  return moduleMapping
    .filter((m) => (MODULE_BANNER_TIER[m.value] || "middle") === tier)
    .map((m) => ({ id: m.value, name: m.label }));
}

export const DURATION_OPTIONS = [
  { id: "1", name: "1 Day" },
  { id: "3", name: "3 Days" },
  { id: "5", name: "5 Days" },
  { id: "7", name: "1 Week (7 Days)" },
  { id: "custom", name: "Custom Days" },
];

export function getTierDailyRate(tier, customDailyRates = null) {
  const rates = customDailyRates || TIER_DAILY_RATES_DEFAULT;
  const tierKey = tier || "middle";
  return rates[tierKey] !== undefined ? Number(rates[tierKey]) : (rates.middle || 2.50);
}

export function calculateCampaignFee(tier, daysCount = 1, customDailyRates = null) {
  const dailyRate = getTierDailyRate(tier, customDailyRates);
  const days = Math.max(1, parseInt(daysCount, 10) || 1);
  const fee = Number((days * dailyRate).toFixed(2));

  return {
    days,
    dailyRate,
    fee,
  };
}


