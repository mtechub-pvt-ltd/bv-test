import { useCallback, useEffect, useRef } from "react";

/**
 * Fires onLoadMore when a horizontal (or vertical) scroll container
 * reaches near the end.
 */
export function useInfiniteScroll({
  enabled = true,
  hasMore = false,
  isLoading = false,
  onLoadMore,
  threshold = 120,
  axis = "x",
}) {
  const targetRef = useRef(null);
  const lockRef = useRef(false);

  const handleScroll = useCallback(() => {
    const el = targetRef.current;
    if (!el || !enabled || !hasMore || isLoading || lockRef.current) return;
    if (typeof onLoadMore !== "function") return;

    const nearEnd =
      axis === "y"
        ? el.scrollTop + el.clientHeight >= el.scrollHeight - threshold
        : el.scrollLeft + el.clientWidth >= el.scrollWidth - threshold;

    if (!nearEnd) return;

    lockRef.current = true;
    Promise.resolve(onLoadMore()).finally(() => {
      // Allow another trigger after layout updates.
      setTimeout(() => {
        lockRef.current = false;
      }, 400);
    });
  }, [axis, enabled, hasMore, isLoading, onLoadMore, threshold]);

  useEffect(() => {
    const el = targetRef.current;
    if (!el || !enabled) return undefined;

    el.addEventListener("scroll", handleScroll, { passive: true });
    // In case content already fits without scroll, don't auto-fetch.
    return () => el.removeEventListener("scroll", handleScroll);
  }, [enabled, handleScroll]);

  useEffect(() => {
    if (!isLoading) lockRef.current = false;
  }, [isLoading]);

  return targetRef;
}
