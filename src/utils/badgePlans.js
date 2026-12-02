export const BADGE_PLANS = {
  blue: {
    title: "Blue Badge (Individual)",
    description: "Standard creator verification & identity features.",
    monthly: { key: "blue_badge_monthly_key", price: 4.99 },
    annual: { key: "blue_badge_annual_key", price: 49.99 },
  },
  blue_premium: {
    title: "Blue Premium Badge",
    description: "Enhanced individual verification & priority support.",
    monthly: { key: "blue_premium_badge_monthly_key", price: 9.99 },
    annual: { key: "blue_premium_badge_annual_key", price: 99.99 },
  },
  gold: {
    title: "Gold Badge (Basic)",
    description: "Demonstrated Notability for verified businesses & organizations.",
    monthly: { key: "gold_badge_basic_monthly_key", price: 49.99 },
    annual: { key: "gold_badge_basic_annual_key", price: 499.99 },
  },
  gold_premium: {
    title: "Gold Badge (Premium)",
    description: "Full enterprise verification, high visibility & dedicated support.",
    monthly: { key: "gold_badge_premium_monthly_key", price: 99.99 },
    annual: { key: "gold_badge_premium_annual_key", price: 999.99 },
  },
};

export const BADGE_LOOKUP_KEYS = new Set(
  Object.values(BADGE_PLANS).flatMap((tier) => [tier.monthly.key, tier.annual.key])
);

export function inferBadgeTierFromKey(key) {
  if (!key) return null;
  const p = String(key).toLowerCase();
  if (!p.includes("badge")) return null;
  if (p.includes("gold") && p.includes("premium")) return "gold_premium";
  if (p.includes("gold")) return "gold";
  if (p.includes("blue") && p.includes("premium")) return "blue_premium";
  if (p.includes("blue")) return "blue";
  return null;
}

export function getBadgeTierLevel(tierKey) {
  if (!tierKey) return 0;
  const p = String(tierKey).toLowerCase();
  if (p.includes("gold")) return 2;
  if (p.includes("blue")) return 1;
  return 0;
}

export function getBadgeTier(user) {
  if (!user) return null;

  const badgeVal = String(
    user.badge ||
    user.user_badge ||
    user.badge_tier ||
    user.badge_type ||
    user.badge_plan ||
    user.user?.badge ||
    user.user?.user_badge ||
    user.author?.badge ||
    user.author?.user_badge ||
    ""
  ).toLowerCase().trim();

  const subKeyVal = String(
    user.badge_subscription_key ||
    user.subscription_key ||
    user.user?.badge_subscription_key ||
    user.author?.badge_subscription_key ||
    user.user?.subscription_key ||
    user.author?.subscription_key ||
    ""
  ).toLowerCase().trim();

  // 1. Gold Badges (Gold basic or Gold premium)
  if (badgeVal.includes("gold") || subKeyVal.includes("gold")) {
    return (badgeVal.includes("premium") || subKeyVal.includes("premium"))
      ? "gold_premium"
      : "gold";
  }

  // 2. Blue Badges (Blue basic, Blue premium, or client)
  if (badgeVal.includes("blue") || subKeyVal.includes("blue") || badgeVal.includes("client") || subKeyVal.includes("client")) {
    return (badgeVal.includes("premium") || subKeyVal.includes("premium"))
      ? "blue_premium"
      : "blue";
  }

  const subscribed =
    user.is_subscribed === true ||
    user.is_subscribed === "true" ||
    user.is_subscribed === 1 ||
    user.user?.is_subscribed ||
    user.author?.is_subscribed;

  if (subscribed) {
    return "blue";
  }

  return null;
}

export function isLowerBadgeTier(user, targetPlanKey) {
  const currentTier = getBadgeTier(user);
  if (!currentTier) return false;
  const currentLevel = getBadgeTierLevel(currentTier);
  const targetLevel = getBadgeTierLevel(targetPlanKey);
  return targetLevel < currentLevel;
}

export function getPersistedBadgeTier(user) {
  return getBadgeTier(user);
}

export function isBadgeSubscribed(user) {
  return Boolean(getBadgeTier(user) || getPersistedBadgeTier(user));
}

export function isActiveBadgePlan(user, planKey) {
  const tier = getBadgeTier(user);
  if (!tier) return false;
  const p = String(planKey || "").toLowerCase();
  if (tier === "gold_premium") return p.includes("gold") && p.includes("premium");
  if (tier === "gold") return p.includes("gold") && !p.includes("premium");
  if (tier === "blue_premium") return p.includes("blue") && p.includes("premium");
  if (tier === "blue") return p.includes("blue") && !p.includes("premium");
  return false;
}

export function sortItemsByBadgeTier(items, isSearch = false) {
  if (!Array.isArray(items) || items.length === 0) return [];

  const getItemTimestamp = (item) => {
    if (!item) return 0;
    const raw =
      item?.share_date ||
      item?.shared_date ||
      item?.shared_at ||
      item?.created_at ||
      item?.created_Date ||
      item?.createdAt ||
      item?.date ||
      item?.post_date ||
      item?.top_added_date ||
      item?.updated_at ||
      item?.update_at;
    if (raw) {
      const t = new Date(raw).getTime();
      if (!isNaN(t) && t > 0) return t;
    }
    const numId = Number(
      item?.id ||
      item?.tour_id ||
      item?.pic_tour_id ||
      item?.pic_tours_id ||
      item?.post_id ||
      item?.item_id ||
      item?.video_id ||
      item?.news_id ||
      item?.qafi_id ||
      item?.gebc_id ||
      item?.letter_id ||
      item?.sport_id ||
      item?.mondo_market_id
    );
    if (!isNaN(numId) && numId > 0) return numId;
    return Date.now();
  };

  return [...items].sort((a, b) => {
    if (isSearch) {
      const tierA = getBadgeTierLevel(getBadgeTier(a));
      const tierB = getBadgeTierLevel(getBadgeTier(b));
      if (tierA !== tierB) {
        return tierB - tierA;
      }
    }

    const timeA = getItemTimestamp(a);
    const timeB = getItemTimestamp(b);
    if (timeA !== timeB) return timeB - timeA;

    return 0;
  });
}
