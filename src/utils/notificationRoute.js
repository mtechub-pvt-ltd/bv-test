// Where does a notification take the user?  Pure function (no React) so it can be tested.

// notification.moduletype -> the module segment of /post/:module/:id
const MODULE_SLUG = {
  xpi: "video-mania", xpi_video: "video-mania", xpi_videos: "video-mania",
  picTour: "pic-tours", pic_tours: "pic-tours",
  news: "on-news", NEWS: "on-news",
  GEBC: "ebic",
  QAFI: "qafi",
  sports: "sports-&-sports",
  mondonMarket: "mondo-market", item: "mondo-market",
  post_letters: "open-letters",
  cinematics: "cinematic", cinematics_videos: "cinematic",
  fanStar: "fan-star-zone", fan_star_videos: "fan-star-zone",
  kidVids: "kid-vids", kid_vids_videos: "kid-vids",
  learningHobbies: "learning-and-hobbies", learning_hobbies_videos: "learning-and-hobbies",
  tvProgmax: "tv-progmax", tv_progmax_videos: "tv-progmax",
};

const COMMENT_ACTIONS = new Set(["comment", "reply", "mention"]);

// Notifications written before item_id was reliable used `action` as the post id for these four.
const LEGACY_ACTION_ROUTES = {
  xpi: (id) => `/post/${id}`,
  cinematics: (id) => `/post/cinematic/${id}`,
  news: (id) => `/post/on-news/${id}`,
  sports: (id) => `/post/sports-&-sports/${id}`,
};

const isId = (v) => v !== null && v !== undefined && /^\d+$/.test(String(v));

/** Returns a router path, or null when the notification has nowhere to go. */
export const getNotificationRoute = (n) => {
  if (!n) return null;

  if (n.moduletype === "live_stream" && n.action) {
    return `/live-stream/${n.action}?role=audience`;
  }

  const slug = MODULE_SLUG[n.moduletype];
  if (slug && isId(n.item_id)) {
    const params = [];
    const isCommentEvent = COMMENT_ACTIONS.has(String(n.action));
    if (isCommentEvent && isId(n.reference_id)) params.push(`comment_id=${n.reference_id}`);
    const query = params.length ? `?${params.join("&")}` : "";
    return `/post/${slug}/${n.item_id}${query}${isCommentEvent ? "#comments-section" : ""}`;
  }

  if (LEGACY_ACTION_ROUTES[n.moduletype] && isId(n.action)) {
    return LEGACY_ACTION_ROUTES[n.moduletype](n.action);
  }
  return null;
};
