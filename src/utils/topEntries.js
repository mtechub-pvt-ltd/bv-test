/**
 * Top List adapter.
 *
 * The backend returns ONE shape for every module (GET /top/entries/:module):
 *   { top_entry_id, module, position, item, user, category, sub_category, is_saved, ... }
 * where `item` is the real post row (every column).
 *
 * The cards, likes, comments, saves and share code in this app were written against the
 * per-module list endpoints (video_id, tour_id, userImage, ...). `adaptTopEntry` flattens an
 * entry into that familiar post shape, so all of that code keeps working unchanged.
 *
 * IMPORTANT: slides are REAL posts. Never add `top_video_id`, `top_tours_id`, `isTop` ... to
 * them: the old per-module top tables no longer exist, and those flags used to switch the
 * like/comment/notification code onto separate "top" endpoints.
 */

/** Module keys accepted by the API (see backend/utils/topModules.js). */
export const TOP_MODULES = Object.freeze({
  VIDEO_MANIA: "video_mania",
  PIC_TOURS: "pic_tours",
  OPEN_LETTERS: "open_letters",
  MONDO_MARKET: "mondo_market",
  ON_NEWS: "on_news",
  QAFI: "qafi",
  EBIC: "gebc",
  SPORTS: "sports",
  CINEMATICS: "cinematics",
  FAN_STAR: "fan_star",
  TV_PROGMAX: "tv_progmax",
  KID_VIDS: "kid_vids",
  LEARNING_HOBBIES: "learning_hobbies",
  MASS_APPS: "mass_apps",
});

/** Extra id field names each module's list endpoint uses for the post id (besides `id`). */
const ID_ALIASES = {
  video_mania: ["video_id"],
  pic_tours: ["tour_id"],
  open_letters: ["post_id"],
  mondo_market: ["item_id"],
  on_news: ["news_id"],
  qafi: ["qafi_id"],
  gebc: ["gebc_id"],
  sports: ["sport_id", "sports_id"],
  cinematics: ["video_id"],
  fan_star: ["video_id"],
  tv_progmax: ["video_id"],
  kid_vids: ["video_id"],
  learning_hobbies: ["video_id"],
  mass_apps: [],
};

/** Name of the "<x>_category_name" field some list endpoints expose. */
const CATEGORY_NAME_ALIASES = {
  video_mania: ["video_category_name"],
  pic_tours: ["pic_category_name"],
  open_letters: ["disc_category_name"],
  on_news: ["disc_category_name"],
  qafi: ["disc_category_name"],
  gebc: ["disc_category_name"],
};

/** Stable id used for pinning a slide (the post id, not the top entry id). */
export const getTopSlideId = (slide) =>
  slide?.topItemId != null ? String(slide.topItemId) : slide?.id != null ? String(slide.id) : null;

/** A shared post's source, in the shape the cards already read (`original_post.video`, `.username`, ...). */
function adaptOriginalPost(original) {
  if (!original?.item) return null;
  const { item, user } = original;
  return {
    ...item,
    id: item.id,
    name: item.name ?? item.title ?? null,
    title: item.title ?? item.name ?? null,
    username: user?.username ?? null,
    user_image: user?.image ?? null,
    premium: user?.is_premium ?? false,
    created_at: item.created_at ?? null,
  };
}

export function adaptTopEntry(moduleKey, entry) {
  if (!entry || !entry.item) return null;
  const { item, user, category, sub_category: subCategory } = entry;

  const stats = entry.stats || {};
  const viewer = entry.viewer || {};

  const flat = {
    ...item,
    id: item.id,
    user_id: item.user_id ?? user?.id ?? null,
    username: user?.username ?? item.username ?? "",
    userImage: user?.image ?? item.userImage ?? null,
    userimage: user?.image ?? item.userimage ?? null,
    user_image: user?.image ?? item.user_image ?? null,
    premium: user?.is_premium ?? item.premium ?? false,
    is_premium: user?.is_premium ?? item.is_premium ?? false,
    is_subscribed: user?.is_subscribed ?? item.is_subscribed ?? false,
    badge: user?.badge ?? item.badge ?? null,
    category_id: category?.id ?? null,
    category_name: category?.name ?? null,
    sub_category_name: subCategory?.name ?? null,
    is_saved: Boolean(entry.is_saved ?? viewer.is_saved),
    // everything the Top API already knows, so no second call is needed
    stats,
    viewer,
    likes_count: stats.likes_count ?? 0,
    comments_count: stats.comments_count ?? 0,
    views_count: stats.views_count ?? null,
    shares_count: stats.shares_count ?? 0,
    saves_count: stats.saves_count ?? 0,
    is_liked: Boolean(viewer.is_liked),
    is_owner: Boolean(viewer.is_owner),
    top_likes: entry.likes || null, // { total, users: [...] }; null with ?lite=1
    top_comments: entry.comments || null, // { total, root_total, has_more, items: [nested comments] }; null with ?lite=1
    original_post: adaptOriginalPost(entry.original_post),
    // metadata of the top entry itself (safe names, they never collide with post fields)
    topEntryId: entry.top_entry_id,
    topPosition: entry.position,
    topItemId: item.id,
    topModule: moduleKey,
  };

  for (const key of ID_ALIASES[moduleKey] || []) flat[key] = item.id;
  for (const key of CATEGORY_NAME_ALIASES[moduleKey] || []) flat[key] = category?.name ?? null;

  return flat;
}

/** entries[] from the API -> slides[] (ordered by position, bad rows dropped). */
export function adaptTopEntries(moduleKey, entries) {
  return (Array.isArray(entries) ? entries : [])
    .map((entry) => adaptTopEntry(moduleKey, entry))
    .filter(Boolean)
    .sort((a, b) => (a.topPosition ?? 0) - (b.topPosition ?? 0));
}
