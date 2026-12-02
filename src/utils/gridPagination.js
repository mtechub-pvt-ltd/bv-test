/** Page size for category grid infinite scroll. */
export const GRID_PAGE_SIZE = 15;

const getItemId = (item) =>
  item?.video_id ||
  item?.qafi_id ||
  item?.gebc_id ||
  item?.news_id ||
  item?.letter_id ||
  item?.sport_id ||
  item?.tour_id ||
  item?.mondo_market_id ||
  item?.item_id ||
  item?.id;

const defaultItemsAccessor = (grp) =>
  grp?.video_result?.Videos ||
  grp?.video_result?.videos ||
  grp?.tour_result?.Tours ||
  grp?.tour_result?.tours ||
  grp?.news_result?.News ||
  grp?.news_result?.news ||
  grp?.letter_result?.Letters ||
  grp?.letter_result?.letters ||
  grp?.qafi_result?.Qafis ||
  grp?.qafi_result?.qafis ||
  grp?.gebc_result?.GEBCs ||
  grp?.gebc_result?.gebcs ||
  grp?.sport_result?.Sports ||
  grp?.sport_result?.sports ||
  grp?.items ||
  grp?.data ||
  [];

const groupKey = (grp) => {
  const raw =
    grp?.sub_category_id ||
    grp?.id ||
    grp?.sub_category_name ||
    grp?.name ||
    grp?.title ||
    "uncategorized";
  return String(raw).trim().toLowerCase();
};

/**
 * Merge paginated subcategory groups, appending items and deduping by id.
 */
export function mergeSubcategoryGroups(existing = [], incoming = [], itemsAccessor = defaultItemsAccessor) {
  const map = {};

  const upsert = (grp) => {
    const key = groupKey(grp);
    if (!map[key]) {
      map[key] = {
        ...grp,
        video_result: {
          ...(grp?.video_result || {}),
          Videos: [],
          videos: [],
        },
      };
    } else {
      map[key] = {
        ...map[key],
        ...grp,
        video_result: {
          ...(map[key].video_result || {}),
          ...(grp?.video_result || {}),
        },
      };
    }

    const existingItems =
      map[key].video_result?.Videos ||
      map[key].video_result?.videos ||
      itemsAccessor(map[key]) ||
      [];
    const incomingItems = itemsAccessor(grp) || [];
    const byId = {};
    [...existingItems, ...incomingItems].forEach((it) => {
      const id = getItemId(it);
      const dedupeKey = id != null ? String(id) : JSON.stringify(it);
      byId[dedupeKey] = it;
    });
    const merged = Object.values(byId);
    map[key].video_result = {
      ...(map[key].video_result || {}),
      ...(grp?.video_result || {}),
      Videos: merged,
      videos: merged,
      totalVideos: merged.length,
    };
  };

  (existing || []).forEach(upsert);
  (incoming || []).forEach(upsert);
  return Object.values(map);
}

/**
 * Read pagination meta from Pattern-A grouped responses.
 */
export function extractGridPaginationMeta(groups = [], pageSize = GRID_PAGE_SIZE) {
  const first = Array.isArray(groups) ? groups[0] : null;
  const result =
    first?.video_result ||
    first?.tour_result ||
    first?.news_result ||
    first?.letter_result ||
    first?.qafi_result ||
    first?.gebc_result ||
    first?.sport_result ||
    first?.total_result ||
    {};

  const currentPage = Number(result.currentPage || result.current_page || 1);
  const totalPages = Number(result.totalPages || result.total_pages || 0);
  const pageItemCount = (groups || []).reduce((sum, grp) => {
    const items = defaultItemsAccessor(grp) || [];
    return sum + items.length;
  }, 0);

  const hasMore =
    totalPages > 0
      ? currentPage < totalPages
      : pageItemCount >= pageSize;

  return { currentPage, totalPages, hasMore, pageItemCount };
}
