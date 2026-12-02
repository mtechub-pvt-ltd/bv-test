import { useCallback, useEffect, useRef, useState } from "react";
import {
  GRID_PAGE_SIZE,
  extractGridPaginationMeta,
  mergeSubcategoryGroups,
} from "../utils/gridPagination";

/**
 * Infinite-scroll pagination for category-grouped module grids.
 *
 * @param {object} opts
 * @param {boolean} opts.enabled
 * @param {(args:{page:number,limit:number})=>Promise<{data?:any[]}>} opts.fetchPage
 * @param {(groups:any[], isGrouped:boolean)=>void} [opts.onPageLoaded]
 * @param {any[]} [opts.resetDeps] — when these change, reset to page 1
 */
export function useCategoryGridPagination({
  enabled = true,
  fetchPage,
  onPageLoaded,
  resetDeps = [],
  delayMs = 0,
  pageSize = GRID_PAGE_SIZE,
}) {
  const [groups, setGroups] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(false);
  const fetchPageRef = useRef(fetchPage);
  const onPageLoadedRef = useRef(onPageLoaded);
  fetchPageRef.current = fetchPage;
  onPageLoadedRef.current = onPageLoaded;

  useEffect(() => {
    if (!enabled) return undefined;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsInitialLoading(true);
      setPage(1);
      setHasMore(false);
      try {
        const data = await fetchPageRef.current({ page: 1, limit: pageSize });
        if (cancelled) return;
        const items = data?.data || [];
        setGroups(items);
        const meta = extractGridPaginationMeta(items, pageSize);
        setHasMore(meta.hasMore);
        setPage(1);
        onPageLoadedRef.current?.(items, true);
      } catch (err) {
        if (!cancelled) {
          setGroups([]);
          setHasMore(false);
        }
        console.error("Category grid page 1 failed:", err);
      } finally {
        if (!cancelled) setIsInitialLoading(false);
      }
    }, delayMs);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, pageSize, delayMs, ...resetDeps]);

  const loadMore = useCallback(async () => {
    if (!enabled || !hasMore || isLoadingMore) return;
    const nextPage = page + 1;
    setIsLoadingMore(true);
    try {
      const data = await fetchPageRef.current({ page: nextPage, limit: pageSize });
      const incoming = data?.data || [];
      setGroups((prev) => mergeSubcategoryGroups(prev, incoming));
      const meta = extractGridPaginationMeta(incoming, pageSize);
      setPage(nextPage);
      setHasMore(meta.hasMore);
      onPageLoadedRef.current?.(incoming, true);
    } catch (err) {
      console.error("Category grid load more failed:", err);
      setHasMore(false);
    } finally {
      setIsLoadingMore(false);
    }
  }, [enabled, hasMore, isLoadingMore, page, pageSize]);

  return {
    groups,
    setGroups,
    page,
    hasMore,
    isLoadingMore,
    isInitialLoading,
    loadMore,
    pageSize,
  };
}
