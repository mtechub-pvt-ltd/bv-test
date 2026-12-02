import React, { useEffect, useState } from "react";
import { FaHeart, FaRegHeart } from "react-icons/fa";
import { toggleCommentLikeApi } from "../../../services/comment/commentService";
import { isRealCommentId } from "./commentHelpers";
import { useTranslation } from "../../../utils/useTranslation";
import { Toast } from "../../theme/Toast";

/**
 * Heart + count for one comment.
 * States: default, liked, busy (request running), disabled (comment not saved yet).
 * The tap is optimistic and rolls back if the server refuses.
 */
const CommentLikeButton = ({ module, commentId, initialCount = 0, initialLiked = false, token, onRequireLogin }) => {
  const { t } = useTranslation();
  const [liked, setLiked] = useState(Boolean(initialLiked));
  const [count, setCount] = useState(Number(initialCount) || 0);
  const [busy, setBusy] = useState(false);
  const saved = isRealCommentId(commentId);

  // keep in sync when the list is refetched
  useEffect(() => {
    setLiked(Boolean(initialLiked));
    setCount(Number(initialCount) || 0);
  }, [initialLiked, initialCount]);

  const handleClick = async () => {
    if (!token) {
      onRequireLogin?.();
      return;
    }
    if (!saved || busy) return;

    const previous = { liked, count };
    setLiked(!liked);
    setCount((c) => Math.max(0, c + (liked ? -1 : 1)));
    setBusy(true);
    try {
      const res = await toggleCommentLikeApi({ module, commentId, token });
      if (res && typeof res.liked === "boolean") {
        setLiked(res.liked);
        if (Number.isFinite(Number(res.like_count))) setCount(Number(res.like_count));
      }
    } catch (err) {
      setLiked(previous.liked);
      setCount(previous.count);
      Toast("error", err?.response?.data?.message || err?.message || t("tryAgain"));
    } finally {
      setBusy(false);
    }
  };

  const Icon = liked ? FaHeart : FaRegHeart;
  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={!saved}
      aria-pressed={liked}
      aria-label={`${liked ? t("unlikeComment") : t("likeComment")}${count ? ` (${count})` : ""}`}
      className={`inline-flex items-center justify-center gap-1.5 min-h-11 min-w-11 px-2 rounded-md text-xs font-medium transition-colors cursor-pointer
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed
        ${liked ? "text-red-600 dark:text-red-400" : "text-gray-600 hover:text-red-600 dark:text-gray-300 dark:hover:text-red-400"}
        ${busy ? "opacity-70" : ""}`}
    >
      <Icon aria-hidden="true" className="text-sm" />
      {count > 0 && <span className="tabular-nums">{count}</span>}
    </button>
  );
};

export default React.memo(CommentLikeButton);
