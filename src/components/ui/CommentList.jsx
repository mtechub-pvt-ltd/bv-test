import React, { useState, useEffect, useMemo } from "react";
import { Spinner } from "../theme/Loader";
import CommentItem from "./CommentItem";
import { useTranslation } from "../../utils/useTranslation";
import { applyDeleteResult, getCommentId, updateInTree } from "./comments/commentHelpers";

const PAGE_SIZE = 20; // top-level comments shown at once; "Load more" reveals the next batch

// The nested scroll box only helps on wide screens. On a phone it would trap the page scroll.
const useIsWide = () => {
  const query = "(min-width: 768px)";
  const get = () => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia(query).matches : true);
  const [wide, setWide] = useState(get);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const mq = window.matchMedia(query);
    const onChange = () => setWide(mq.matches);
    onChange();
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);
  return wide;
};

const CommentList = ({
  comments = [],
  limit = 5,
  isLoading = false,
  error = null,
  onRetry,
  onReply,
  isNested = false,
  module = null,
  onCommentUpdated,
  onCommentDeleted,
  onProfileClick,
  highlightedCommentId = null,
  showSort = true,
  /** Optional heading (e.g. "Comments") — shares one flush row with Newest|Oldest. */
  title = null,
  titleClassName = "font-bold text-lg",
}) => {
  const { t } = useTranslation();
  const isWide = useIsWide();
  const [localList, setLocalList] = useState(comments);
  const [sort, setSort] = useState("newest"); // newest | oldest (top level only)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const renderHeader = (canSort) => {
    if (isNested) return null;
    const showTitle = Boolean(title);
    const showSortRow = Boolean(showSort && canSort);
    if (!showTitle && !showSortRow) return null;
    return (
      <div className="flex items-center justify-between gap-2 mb-2 min-h-11">
        {showTitle ? (
          typeof title === "string" || typeof title === "number" ? (
            <h3 className={`${titleClassName} shrink-0 m-0`}>{title}</h3>
          ) : (
            <div className="shrink-0 m-0">{title}</div>
          )
        ) : (
          <span className="sr-only">{t("comments")}</span>
        )}
        {showSortRow && (
          <div className="flex items-center justify-end gap-1 shrink-0" role="group" aria-label={t("sortComments")}>
            {["newest", "oldest"].map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={sort === key}
                onClick={() => setSort(key)}
                className={`min-h-11 min-w-11 px-3 rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  sort === key
                    ? "bg-gray-200 text-gray-900 dark:bg-dark_bg_4 dark:text-white"
                    : "text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
                }`}
              >
                {key === "newest" ? t("sortNewest") : t("sortOldest")}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  useEffect(() => {
    setLocalList(comments);
  }, [comments]);

  const handleDeleted = (result) => {
    setLocalList((prev) => applyDeleteResult(prev, result));
    onCommentDeleted?.(result);
  };

  const handleUpdated = (result) => {
    const { id, ...patch } = result;
    setLocalList((prev) => updateInTree(prev, id, patch));
    onCommentUpdated?.(result);
  };

  const validComments = useMemo(
    () =>
      (Array.isArray(localList) ? localList : []).filter((c) => {
        if (!c || typeof c !== "object") return false;
        if (c.is_deleted || c.deleted_at) return true; // placeholders keep their replies visible
        const txt = c?.comment ?? c?.text ?? c?.message;
        return typeof txt === "string" && txt.trim().length > 0;
      }),
    [localList]
  );

  // the API returns newest first; replies are already oldest first
  const ordered = useMemo(
    () => (isNested || sort === "newest" ? validComments : [...validComments].reverse()),
    [validComments, sort, isNested]
  );

  // a deep link / notification must be able to reach a comment that is not on the first page
  useEffect(() => {
    if (!highlightedCommentId || isNested) return;
    const idx = ordered.findIndex(
      (c) => String(getCommentId(c)) === String(highlightedCommentId) ||
        (c.replies || []).some((r) => String(getCommentId(r)) === String(highlightedCommentId))
    );
    if (idx >= visibleCount) setVisibleCount(idx + 1);
  }, [highlightedCommentId, ordered, visibleCount, isNested]);

  if (isLoading) {
    return (
      <div>
        {renderHeader(false)}
        <div className="flex justify-center items-center py-4" role="status" aria-live="polite">
          <Spinner />
        </div>
      </div>
    );
  }

  if (error && validComments.length === 0) {
    return (
      <div>
        {renderHeader(false)}
        <div role="alert" className="flex flex-col items-center gap-2 py-4 text-sm text-gray-700 dark:text-gray-300">
          <p>{t("commentsLoadFailed")}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="min-h-11 px-4 rounded-lg border border-gray-300 dark:border-gray-600 font-medium hover:bg-gray-100 dark:hover:bg-dark_bg_2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              {t("tryAgain")}
            </button>
          )}
        </div>
      </div>
    );
  }

  if (validComments.length === 0) {
    return (
      <div>
        {renderHeader(false)}
        <p className="flex justify-center text-gray-600 dark:text-gray-400 py-2 text-sm italic">{t("noCommentsYet")}</p>
      </div>
    );
  }

  const shown = isNested ? ordered : ordered.slice(0, visibleCount);
  const remaining = ordered.length - shown.length;

  const containerStyle = isNested || !isWide ? {} : { maxHeight: `${limit * 60}px`, overflowY: "auto" };

  return (
    <div>
      {renderHeader(validComments.length > 1)}

      <div
        style={containerStyle}
        aria-label={t("commentsList")}
        role="list"
        className={isNested ? "pl-2 border-l border-gray-300 dark:border-gray-600" : "px-0"}
      >
        {shown.map((c, i) => (
          <div role="listitem" key={getCommentId(c) ?? i}>
            <CommentItem
              commentObject={c}
              id={getCommentId(c) ?? undefined}
              onReply={isNested ? null : onReply}
              isNested={isNested}
              module={module || c?.module}
              onCommentUpdated={handleUpdated}
              onCommentDeleted={handleDeleted}
              onProfileClick={onProfileClick}
              highlightedCommentId={highlightedCommentId}
            />
          </div>
        ))}
      </div>

      {remaining > 0 && (
        <div className="flex justify-center py-2">
          <button
            type="button"
            onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
            className="min-h-11 px-4 rounded-lg border border-gray-300 dark:border-gray-600 text-sm font-medium text-gray-800 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-dark_bg_2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            {t("loadMoreComments")} ({remaining})
          </button>
        </div>
      )}
    </div>
  );
};

export default CommentList;
