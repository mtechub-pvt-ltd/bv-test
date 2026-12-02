// Pure helpers shared by every comment UI (list rows, post detail, fullscreen viewer).
// Keep this file free of React so it can be unit-tested.

export const COMMENT_PLACEHOLDER = "This comment was deleted";

/** The id of a comment, whatever spelling the API used. */
export const getCommentId = (c) => c?.id ?? c?.commentId ?? c?.commentid ?? c?.comment_id ?? null;

/**
 * True only for ids that exist on the server (positive integers).
 * Optimistic rows ("optimistic-1731...") and made-up ids are NOT real, so the UI must not
 * offer reply / edit / delete / like on them yet.
 */
export const isRealCommentId = (id) => {
  if (id === null || id === undefined || id === "") return false;
  if (!/^\d+$/.test(String(id))) return false;
  const n = Number(id);
  return n > 0 && n <= 2147483647;
};

/** Normalise the many field spellings the API returns into one shape. */
export const normalizeComment = (c = {}) => {
  const user = typeof c?.user === "object" && c.user ? c.user : null;
  const rawText = c?.text ?? c?.comment ?? c?.message ?? "";
  const isDeleted = Boolean(c?.is_deleted) || Boolean(c?.deleted_at);
  return {
    id: getCommentId(c),
    text: typeof rawText === "string" ? rawText : "",
    isDeleted,
    isEdited: Boolean(c?.is_edited) && !isDeleted,
    editedAt: c?.edited_at || null,
    name:
      c?.username || c?.user_name || c?.userName || user?.username || user?.name ||
      (typeof c?.user === "string" ? c.user : null) || c?.author || "User",
    avatar:
      c?.userImage || c?.user_image || c?.avatar || c?.userimage || c?.user_avatar || c?.profile_image ||
      user?.image || user?.userImage || user?.profile_image || "",
    time:
      c?.commentCreatedAt || c?.commentcreatedat || c?.time || c?.time_ago || c?.created_at ||
      c?.createdAt || c?.date || c?.Date || c?.timestamp || "",
    userId: c?.userId ?? c?.user_id ?? user?.id ?? null,
    replies: Array.isArray(c?.replies) ? c.replies : [],
    likeCount: Number(c?.like_count ?? c?.likeCount ?? 0) || 0,
    isLiked: Boolean(c?.is_liked ?? c?.isLiked),
  };
};

/** Number of comments (top level + replies) that are still readable. */
export const countLiveComments = (list) => {
  let n = 0;
  const walk = (items) =>
    (Array.isArray(items) ? items : []).forEach((c) => {
      if (!c || typeof c !== "object") return;
      if (!(c.is_deleted || c.deleted_at)) n += 1;
      if (Array.isArray(c.replies) && c.replies.length) walk(c.replies);
    });
  walk(list);
  return n;
};

const sameId = (c, id) => String(getCommentId(c)) === String(id);

/** Remove comments (and keep the tree valid). */
export const removeFromTree = (list, ids) => {
  const gone = new Set((Array.isArray(ids) ? ids : [ids]).map(String));
  const walk = (items) =>
    (Array.isArray(items) ? items : [])
      .filter((c) => !gone.has(String(getCommentId(c))))
      .map((c) => ({ ...c, replies: c.replies ? walk(c.replies) : [] }));
  return walk(list);
};

/** Turn one comment into the "This comment was deleted" placeholder, keeping its replies. */
export const markDeletedInTree = (list, id) => {
  const walk = (items) =>
    (Array.isArray(items) ? items : []).map((c) =>
      sameId(c, id)
        ? { ...c, is_deleted: true, deleted_at: c.deleted_at || new Date().toISOString(), comment: COMMENT_PLACEHOLDER, text: COMMENT_PLACEHOLDER, is_edited: false, replies: c.replies || [] }
        : { ...c, replies: c.replies ? walk(c.replies) : [] }
    );
  return walk(list);
};

export const updateInTree = (list, id, patch) => {
  const walk = (items) =>
    (Array.isArray(items) ? items : []).map((c) =>
      sameId(c, id) ? { ...c, ...patch } : c.replies?.length ? { ...c, replies: walk(c.replies) } : c
    );
  return walk(list);
};

export const hasMatchingCommentId = (items, targetId) => {
  if (!Array.isArray(items) || !targetId) return false;
  return items.some((item) => sameId(item, targetId) || hasMatchingCommentId(item?.replies, targetId));
};

/**
 * Apply the result of a delete to a list.
 * `soft` -> the comment had replies and stays as a placeholder; otherwise it is removed.
 */
export const applyDeleteResult = (list, { id, deleted_ids, soft }) => {
  if (soft) return markDeletedInTree(list, id);
  const ids = Array.isArray(deleted_ids) && deleted_ids.length ? deleted_ids : [id];
  return removeFromTree(list, ids);
};

/* ---------- @mentions ---------- */

const MENTION_RE = /(^|[\s(])@([A-Za-z0-9_.-]{2,40})/g;

/** Split text into plain / @mention parts (never produces HTML). */
export const splitMentions = (text) => {
  const value = String(text ?? "");
  const parts = [];
  let last = 0;
  let m;
  const re = new RegExp(MENTION_RE.source, "g");
  while ((m = re.exec(value)) !== null) {
    const lead = m[1] || "";
    const start = m.index + lead.length;
    const name = m[2].replace(/[.-]+$/, "");
    if (!name) continue;
    if (start > last) parts.push({ type: "text", value: value.slice(last, start) });
    parts.push({ type: "mention", value: `@${name}` });
    last = start + 1 + name.length;
    re.lastIndex = last;
  }
  if (last < value.length) parts.push({ type: "text", value: value.slice(last) });
  return parts.length ? parts : [{ type: "text", value }];
};
