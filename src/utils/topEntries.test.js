import test from "node:test";
import assert from "node:assert/strict";
import { adaptTopEntry, adaptTopEntries, getTopSlideId, TOP_MODULES } from "./topEntries.js";

// run with: node --test src/utils/topEntries.test.js

const entry = (over = {}) => ({
  top_entry_id: 11,
  module: "video_mania",
  position: 2,
  item: { id: 42, user_id: 7, name: "Clip", video: "v.mp4", thumbnail: "t.jpg" },
  user: { id: 7, username: "sam", image: "u.png", is_premium: true, is_subscribed: false, badge: "gold" },
  category: { id: 3, name: "Comedy" },
  sub_category: { id: 9, name: "Stand-up" },
  is_saved: true,
  ...over,
});

test("flattens an entry into the normal post shape", () => {
  const s = adaptTopEntry(TOP_MODULES.VIDEO_MANIA, entry());
  assert.equal(s.id, 42);
  assert.equal(s.video_id, 42); // id alias used by the existing video cards / likes / comments
  assert.equal(s.username, "sam");
  assert.equal(s.userImage, "u.png");
  assert.equal(s.premium, true);
  assert.equal(s.badge, "gold");
  assert.equal(s.category_name, "Comedy");
  assert.equal(s.video_category_name, "Comedy");
  assert.equal(s.is_saved, true);
  assert.equal(s.video, "v.mp4"); // raw post columns are kept
});

test("never adds the legacy top flags that switch code onto removed endpoints", () => {
  const s = adaptTopEntry(TOP_MODULES.VIDEO_MANIA, entry());
  for (const key of ["top_video_id", "top_tours_id", "top_QAFI_id", "isTop", "is_top"]) {
    assert.ok(!(key in s), `${key} must not exist`);
  }
});

test("each module gets the id alias its list endpoints use", () => {
  const cases = {
    pic_tours: ["tour_id"], open_letters: ["post_id"], mondo_market: ["item_id"], on_news: ["news_id"],
    qafi: ["qafi_id"], gebc: ["gebc_id"], sports: ["sport_id", "sports_id"], cinematics: ["video_id"],
    fan_star: ["video_id"], tv_progmax: ["video_id"], kid_vids: ["video_id"], learning_hobbies: ["video_id"],
  };
  for (const [mod, keys] of Object.entries(cases)) {
    const s = adaptTopEntry(mod, entry({ module: mod }));
    for (const k of keys) assert.equal(s[k], 42, `${mod}.${k}`);
  }
});

test("ids of other modules do not leak (no item_id on a video module)", () => {
  const s = adaptTopEntry(TOP_MODULES.VIDEO_MANIA, entry());
  assert.ok(!("item_id" in s));
  assert.ok(!("post_id" in s));
});

test("tolerates a missing user / category", () => {
  const s = adaptTopEntry("qafi", entry({ user: null, category: null, sub_category: null, is_saved: undefined }));
  assert.equal(s.username, "");
  assert.equal(s.category_name, null);
  assert.equal(s.is_saved, false);
  assert.equal(s.user_id, 7); // falls back to the post's own user_id
});

test("drops rows without an item and orders by position", () => {
  const list = adaptTopEntries("qafi", [
    entry({ position: 3, item: { id: 3 } }),
    null,
    { top_entry_id: 1, item: null },
    entry({ position: 1, item: { id: 1 } }),
    entry({ position: 2, item: { id: 2 } }),
  ]);
  assert.deepEqual(list.map((s) => s.id), [1, 2, 3]);
  assert.deepEqual(adaptTopEntries("qafi", undefined), []);
});

test("getTopSlideId is the post id, stable for pinning", () => {
  const s = adaptTopEntry("qafi", entry({ position: 1, item: { id: 77 } }));
  assert.equal(getTopSlideId(s), "77");
  assert.equal(getTopSlideId({ id: 5 }), "5");
  assert.equal(getTopSlideId(null), null);
});

test("passes the counts, viewer flags, likers and comment thread straight through (no second call needed)", () => {
  const s = adaptTopEntry(TOP_MODULES.VIDEO_MANIA, entry({
    stats: { likes_count: 5, comments_count: 3, views_count: 40, shares_count: 1, saves_count: 2 },
    viewer: { is_liked: true, is_saved: true, is_owner: false, has_viewed: true },
    likes: { total: 5, users: [{ id: 9, username: "zed" }] },
    comments: { total: 3, root_total: 2, has_more: false, items: [{ id: 1, comment: "hi", replies: [] }] },
  }));
  assert.equal(s.likes_count, 5);
  assert.equal(s.comments_count, 3);
  assert.equal(s.views_count, 40);
  assert.equal(s.is_liked, true);
  assert.equal(s.is_saved, true);
  assert.equal(s.top_likes.users[0].username, "zed");
  assert.equal(s.top_comments.items[0].comment, "hi");
  assert.equal(s.stats.saves_count, 2);
});

test("lite responses (no lists) and missing stats are safe", () => {
  const s = adaptTopEntry("qafi", entry({ likes: null, comments: null, stats: undefined, viewer: undefined }));
  assert.equal(s.likes_count, 0);
  assert.equal(s.views_count, null);
  assert.equal(s.top_comments, null);
  assert.equal(s.is_liked, false);
});

test("a shared post gets its source in the legacy original_post shape", () => {
  const s = adaptTopEntry("video_mania", entry({
    original_post: { item: { id: 7, name: "Source", video: "s.mp4", created_at: "2026-01-01" }, user: { username: "orig", image: "o.png", is_premium: true } },
  }));
  assert.equal(s.original_post.name, "Source");
  assert.equal(s.original_post.username, "orig");
  assert.equal(s.original_post.user_image, "o.png");
  assert.equal(s.original_post.premium, true);
  assert.equal(adaptTopEntry("video_mania", entry()).original_post, null);
});
