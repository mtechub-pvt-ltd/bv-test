export const PREMIUM_MONTHLY_KEY = import.meta.env.VITE_PREMIUM_MONTHLY_KEY || "premium_sub_key";
export const PREMIUM_ANNUAL_KEY = import.meta.env.VITE_PREMIUM_ANNUAL_KEY || "annual-premium-plan";
export const BANNER_SUBSCRIPTION_KEY = import.meta.env.VITE_BANNER_SUBSCRIPTION_KEY || "banner-subscription-key";
export const BANNER_TOP_SUBSCRIPTION_KEY = import.meta.env.VITE_BANNER_TOP_SUBSCRIPTION_KEY || "banner-top-subscription-key";
export const BANNER_MIDDLE_SUBSCRIPTION_KEY = import.meta.env.VITE_BANNER_MIDDLE_SUBSCRIPTION_KEY || "banner-middle-subscription-key";
export const BANNER_LOWER_SUBSCRIPTION_KEY = import.meta.env.VITE_BANNER_LOWER_SUBSCRIPTION_KEY || "banner-lower-subscription-key";

export const PREMIUM_KEYS = [PREMIUM_MONTHLY_KEY, PREMIUM_ANNUAL_KEY];

/**
 * Checks if a user object has an active VIP Premium status (either via is_premium flag or matching subscription key).
 */
export const isUserPremium = (user) => {
  if (!user) return false;
  if (user.is_premium || user.premium) return true;
  const bannerKey = user.banner_subscript_key;
  const premiumKey = user.premium_subscription_key;
  return PREMIUM_KEYS.includes(bannerKey) || PREMIUM_KEYS.includes(premiumKey);
};
