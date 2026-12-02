import { client } from "../../configs/client";
import { isRealCommentId } from "../../components/ui/comments/commentHelpers";

/**
 * Best-effort module detection, only used when a comment row does not say which module it
 * belongs to. The API now returns `module` on every comment row, so `comment.module` wins.
 */
export const detectCommentModule = (comment = null, fallbackPath = "") => {
  if (comment?.module) return comment.module;

  // 1. Check comment object fields
  if (comment?.pic_tours_id != null || comment?.tour_id != null) return "picTour";
  if (comment?.letter_id != null) return "letter";
  if (comment?.news_id != null) return "news";
  if (comment?.gebc_id != null) return "gebc";
  if (comment?.qafi_id != null) return "qafi";
  if (comment?.item_id != null) return "mondonMarket";
  if (comment?.sport_id != null) return "sports";

  // 2. Check current window location pathname
  const path = (fallbackPath || (typeof window !== "undefined" ? window.location.pathname : "")).toLowerCase();
  if (path.includes("pic-tour") || path.includes("pictour")) return "picTour";
  if (path.includes("open-letter") || path.includes("letter")) return "letter";
  if (path.includes("on-news") || path.includes("news")) return "news";
  if (path.includes("ebic") || path.includes("gebc")) return "gebc";
  if (path.includes("qafi")) return "qafi";
  if (path.includes("mondo-market") || path.includes("mondonmarket")) return "mondonMarket";
  if (path.includes("cinematic")) return "cinematics";
  if (path.includes("fan-star") || path.includes("fanstar")) return "fanStar";
  if (path.includes("kid-vid") || path.includes("kidvid")) return "kidVids";
  if (path.includes("learning")) return "learningHobbies";
  if (path.includes("tv-progmax") || path.includes("tvprogmax")) return "tvProgmax";
  if (path.includes("sport")) return "sports";
  if (path.includes("video-mania") || path.includes("videomania") || path.includes("xpi")) return "xpi";

  return "video";
};

const authHeaders = (token) => (token ? { Authorization: `Bearer ${token}` } : {});

/** A comment that is still being posted has no server id yet: never send a request for it. */
const requireRealId = (commentId) => {
  if (!isRealCommentId(commentId)) {
    const err = new Error("Your comment is still being posted. Try again in a moment.");
    err.code = "COMMENT_NOT_SAVED_YET";
    throw err;
  }
};

const seg = (value) => encodeURIComponent(String(value));

/**
 * Edit your own comment. The server identifies you from the login token.
 * There is no edit time limit; edited comments are marked "edited".
 */
export const editCommentApi = async ({ module, commentId, comment, token }) => {
  requireRealId(commentId);
  const resolvedModule = module || detectCommentModule();
  const { data } = await client.put(
    `/comment/${seg(resolvedModule)}/editComment/${seg(commentId)}`,
    { comment, module: resolvedModule },
    { headers: authHeaders(token) }
  );
  return data;
};

/**
 * Delete your own comment.
 * `data.data.soft === true` means it had replies and now shows as "This comment was deleted";
 * otherwise it was removed completely.
 */
export const deleteCommentApi = async ({ module, commentId, token }) => {
  requireRealId(commentId);
  const resolvedModule = module || detectCommentModule();
  const { data } = await client.delete(`/comment/${seg(resolvedModule)}/deleteComment/${seg(commentId)}`, {
    headers: authHeaders(token),
    data: { module: resolvedModule },
  });
  return data;
};

/** Like / unlike a comment (toggle). Resolves to { liked, like_count }. */
export const toggleCommentLikeApi = async ({ module, commentId, token }) => {
  requireRealId(commentId);
  const resolvedModule = module || detectCommentModule();
  const { data } = await client.post(
    `/comment/${seg(resolvedModule)}/${seg(commentId)}/like`,
    {},
    { headers: authHeaders(token) }
  );
  return data?.data || data;
};

/** Report a comment. The server takes the reporter from the login token. */
export const reportCommentApi = async ({ module, commentId, reason, details, token }) => {
  requireRealId(commentId);
  const resolvedModule = module || detectCommentModule();
  const { data } = await client.post(
    `/generalReport`,
    { type: "comment", module_type: resolvedModule, target_id: commentId, reason, details },
    { headers: authHeaders(token) }
  );
  return data;
};
