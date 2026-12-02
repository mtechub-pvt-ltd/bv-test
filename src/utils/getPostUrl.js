/**
 * Helper to construct the complete website post URL for any item across all modules.
 */
export const getModuleSlug = (moduleType, item = null) => {
  const mod = String(moduleType || "").toLowerCase();

  if (mod.includes("news")) return "on-news";
  if (mod.includes("qafi")) return "qafi";
  if (mod.includes("gebc") || mod.includes("ebic")) return "ebic";
  if (mod.includes("sport")) return "sports-&-sports";
  if (mod.includes("tour") || mod.includes("pic_tour")) return "pic-tours";
  if (mod.includes("letter")) return "open-letters";
  if (mod.includes("kid")) return "kid-vids";
  if (mod.includes("tv") || mod.includes("progmax")) return "tv-progmax";
  if (mod.includes("fan") || mod.includes("star")) return "fan-star-zone";
  if (mod.includes("learn") || mod.includes("hobbi")) return "learning-and-hobbies";
  if (mod.includes("mondo") || mod.includes("market") || mod === "item") return "mondo-market";
  if (mod.includes("cinema")) return "cinematic";
  if (mod.includes("video") || mod.includes("xpi")) return "video-mania";

  // Heuristic from item properties
  if (item && typeof item === "object") {
    if (item.news_id) return "on-news";
    if (item.qafi_id) return "qafi";
    if (item.gebc_id) return "ebic";
    if (item.sports_id || item.sport_id) return "sports-&-sports";
    if (item.tour_id || item.pic_tour_id || item.pic_tours_id) return "pic-tours";
    if (item.letter_id || item.post_id) return "open-letters";
    if (item.mondo_market_id || item.item_id) return "mondo-market";
    if (item.video_id) return "video-mania";
  }

  return "video-mania";
};

export const getItemId = (item) => {
  if (!item || typeof item !== "object") return null;
  return (
    item.post_id ||
    item.gebc_id ||
    item.video_id ||
    item.tour_id ||
    item.pic_tour_id ||
    item.news_id ||
    item.sports_id ||
    item.sport_id ||
    item.qafi_id ||
    item.letter_id ||
    item.mondo_market_id ||
    item.item_id ||
    item.top_id ||
    item.pic_tours_id ||
    item.id ||
    null
  );
};

export const getPostUrl = (item, moduleType) => {
  if (typeof window === "undefined") return "";

  const origin = window.location.origin;

  if (typeof item === "string") {
    if (item.startsWith("http://") || item.startsWith("https://")) {
      return item;
    }
    if (item.startsWith("/")) {
      return `${origin}${item}`;
    }
  }

  const itemId = getItemId(item);
  const slug = getModuleSlug(moduleType, item);

  if (slug && itemId) {
    return `${origin}/post/${slug}/${itemId}`;
  }

  // Fallback to current page URL or origin
  return window.location.href || origin;
};
