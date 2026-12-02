export const resolveSaveModuleName = (value) => {
  const raw = String(value || "").trim().toLowerCase();
  if (!raw) return null;

  // Route/module aliases mapped to backend canonical names.
  if (["video-mania", "video_mania", "xpi", "xpi_videos", "xpi videos", "video"].includes(raw)) return "xpi";
  if (["pic-tours", "pic_tours", "pictour", "pic_tour", "pictours", "tour"].includes(raw)) return "picTour";
  if (["on-news", "on_news", "news", "news articles", "news article"].includes(raw)) return "news";
  if (["mondo-market", "mondo market", "item", "items", "market"].includes(raw)) return "item";
  if (["sports-&-sports", "sports", "sport"].includes(raw)) return "sports";
  if (["tv-progmax", "tvprogmax", "tv_progmax_videos", "tv", "progmax"].includes(raw)) return "tvProgmax";
  if (["qafi", "qafi module"].includes(raw)) return "qafi";
  if (["learning-and-hobbies", "learning_hobbies", "learninghobbies", "learning_hobbies_videos", "learning"].includes(raw)) return "learningHobbies";
  if (["kid-vids", "kid_vids", "kidvids", "kid_vids_videos", "kid", "kids"].includes(raw)) return "kidVids";
  if (["fan-star-zone", "fanstarzone", "fan_star", "fan_star_videos", "fanstar", "fan"].includes(raw)) return "fanStar";
  if (["cinematic", "cinematics", "cinematics_videos"].includes(raw)) return "cinematics";
  if (["ebic", "gebc"].includes(raw)) return "gebc";
  if (["open-letters", "open_letters", "openletters", "post_letters", "letter"].includes(raw)) return "openLetters";
  if (["mass-app", "mass_app", "massapp", "mass_apps"].includes(raw)) return "massApp";

  return null;
};

