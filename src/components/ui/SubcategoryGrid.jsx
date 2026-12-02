import React, { useMemo, useState, useCallback } from "react";
import CategorySub from "./CategorySub";
import CardsGrid from "../cards/CardsGrid";
import { useTranslation } from "../../utils/useTranslation";
import { useSelector } from "react-redux";

// Reusable subcategory grid
// Props:
// - groups: array of { sub_category_id, sub_category_name, french_name, video_result: { Videos: [] } }
// - currentLanguage: 'en' | 'fr'
// - renderItem: function(item) => ReactNode
// - onItemClick: (item) => void
// - showAllChip: boolean (show left 'All' chip to return to mixed view)
// - showAllOthersHeading: boolean (show heading above the 'All others' block)

const SubcategoryGrid = ({
  groups = [],
  currentLanguage = "en",
  renderItem,
  onItemClick,
  showAllChip = false,
  showAllOthersHeading = true,
  isSearch = false,
  isSearching = false,
  // function to extract items array from a group (default for videomania)
  itemsAccessor = (grp) => grp?.video_result?.Videos || [],
}) => {
  const { t } = useTranslation();
  const textColor = useSelector((state) => state.theme?.textColor);
  const [activeKey, setActiveKey] = useState(null);
  const isSearchActive = Boolean(isSearch || isSearching);

  const getItemId = (i) =>
    i?.tour_id ||
    i?.pic_tour_id ||
    i?.pic_tours_id ||
    i?.video_id ||
    i?.qafi_id ||
    i?.gebc_id ||
    i?.news_id ||
    i?.letter_id ||
    i?.sport_id ||
    i?.mondo_market_id ||
    i?.item_id ||
    i?.id ||
    i?.shared_post_id ||
    i?.post_id;

  const getItemTimestamp = (item) => {
    if (!item) return 0;
    const rawDate =
      item?.share_date ||
      item?.shared_date ||
      item?.shared_at ||
      item?.created_at ||
      item?.created_Date ||
      item?.createdAt ||
      item?.date ||
      item?.post_date ||
      item?.top_added_date ||
      item?.updated_at ||
      item?.update_at;

    if (rawDate) {
      const parsed = new Date(rawDate).getTime();
      if (!isNaN(parsed) && parsed > 0) {
        return parsed;
      }
    }

    const rawId = getItemId(item);
    const numId = Number(rawId);
    if (!isNaN(numId) && numId > 0) {
      return numId;
    }

    return Date.now();
  };

  const keyFor = (grp) => {
    const k = grp?.sub_category_id ?? grp?.id ?? grp?.sub_category_name ?? grp?.name ?? grp?.title;
    return k !== null && k !== undefined && k !== "" ? String(k) : null;
  };
  const normalizeSubcategoryLabel = (value) => {
    return String(value || "").trim();
  };
  const titleFor = (grp) => {
    const en = grp?.sub_category_name || grp?.name || grp?.title || grp?.sub_category_french_name || grp?.french_name;
    const fr = grp?.french_name || grp?.sub_category_french_name || grp?.sub_category_name || grp?.name || grp?.title;
    const selected = currentLanguage === "fr" ? (fr || en) : (en || fr);
    const label = normalizeSubcategoryLabel(selected);
    if (label && !isNaN(Number(label))) {
      return t("uncategorized") || "Uncategorized";
    }
    if (currentLanguage === "fr" && (label === "Toute Autre…" || label === "Toute Autre..." || label === "Tout Autre…" || label === "Tout Autre..." || label === "Non Classé" || label === "Non classé")) {
      return "Toute Autre";
    }
    return label;
  };

  const isAllOthers = (grp) => {
    const name = grp?.sub_category_name || grp?.name || grp?.title || grp?.french_name || grp?.sub_category_french_name || "";
    const n = String(name).toLowerCase();
    // Name check always takes priority — if it looks like "All Others", treat it as such
    if (
      n.includes("all others") ||
      n === "others" ||
      n.includes("all_others") ||
      n.includes("other") ||
      n.includes("uncategorized")
    ) {
      return true;
    }
    return false;
  };

  const capitalize = (s) => {
    if (!s) return s;
    const str = String(s);
    return str.charAt(0).toUpperCase() + str.slice(1);
  };

  const normalizedGroups = useMemo(() => {
    const merged = {};
    (groups || []).forEach((grp) => {
      const rawKey =
        grp?.sub_category_id ||
        grp?.id ||
        grp?.sub_category_name ||
        grp?.name ||
        grp?.title ||
        "uncategorized";
      const key = String(rawKey).trim().toLowerCase();
      if (!merged[key]) {
        merged[key] = {
          ...grp,
          video_result: {
            ...(grp?.video_result || {}),
            Videos: [],
            videos: [],
          },
          ...(grp?.QAFI_result ? { QAFI_result: { ...(grp.QAFI_result || {}), QAFIs: [] } } : {}),
          ...(grp?.tour_result ? { tour_result: { ...(grp.tour_result || {}), Tours: [] } } : {}),
          ...(grp?.gebc_result ? { gebc_result: { ...(grp.gebc_result || {}), GEBCs: [] } } : {}),
          ...(grp?.news_result ? { news_result: { ...(grp.news_result || {}), News: [] } } : {}),
        };
      }
      const incoming = itemsAccessor(grp) || [];
      const existing = itemsAccessor(merged[key]) || merged[key].video_result?.videos || merged[key].video_result?.Videos || [];
      const seen = new Set();
      const mergedItems = [];
      [...existing, ...incoming].forEach((it) => {
        const id = getItemId(it);
        const dedupeKey = id ? String(id) : JSON.stringify(it);
        if (!seen.has(dedupeKey)) {
          seen.add(dedupeKey);
          mergedItems.push(it);
        }
      });
      merged[key].items = mergedItems;
      merged[key].video_result.Videos = mergedItems;
      merged[key].video_result.videos = mergedItems;
      if (merged[key].QAFI_result) merged[key].QAFI_result.QAFIs = mergedItems;
      if (merged[key].tour_result) merged[key].tour_result.Tours = mergedItems;
      if (merged[key].gebc_result) merged[key].gebc_result.GEBCs = mergedItems;
      if (merged[key].news_result) merged[key].news_result.News = mergedItems;
    });
    return Object.values(merged);
  }, [groups, itemsAccessor]);

  // order groups by index field (index 0 = highest priority, shown first)
  const nonOthers = useMemo(() => {
    const base = normalizedGroups.filter((g) => !isAllOthers(g));
    return base.slice().sort((a, b) => {
      const ai = a?.sub_category_index ?? a?.index ?? Number.MAX_SAFE_INTEGER;
      const bi = b?.sub_category_index ?? b?.index ?? Number.MAX_SAFE_INTEGER;
      return ai - bi;
    });
  }, [normalizedGroups]);

  const allOthers = useMemo(() => normalizedGroups.filter((g) => isAllOthers(g)), [normalizedGroups]);

  const getClientBadgeRank = (item) => {
    if (!item) return 3;

    const subscribed =
      item?.is_subscribed === true ||
      item?.is_subscribed === "true" ||
      item?.is_subscribed === "t" ||
      item?.is_subscribed === 1;

    const key = String(item?.badge_subscription_key || item?.subscription_key || "").toLowerCase();
    const badge = String(item?.badge || item?.user_badge || "").toLowerCase();

    if (badge.includes("gold") || key.includes("gold")) return 1;
    if (badge.includes("blue") || key.includes("blue") || badge.includes("client") || key.includes("client") || subscribed) return 2;

    return 3;
  };

  const sortBadgeAndNewest = useCallback((items) => {
    if (!Array.isArray(items) || items.length === 0) return [];
    return [...items].sort((a, b) => {
      // 1. Badge Priority (Gold 1st -> Blue 2nd -> Free 3rd) ONLY applies when searching
      if (isSearchActive) {
        const rankA = getClientBadgeRank(a);
        const rankB = getClientBadgeRank(b);
        if (rankA !== rankB) return rankA - rankB;
      }

      // 2. Default & subcategory view: Newest timestamp DESC (brand-new posts ALWAYS first!)
      const timeA = getItemTimestamp(a);
      const timeB = getItemTimestamp(b);
      if (timeA !== timeB) return timeB - timeA;

      return 0;
    });
  }, [itemsAccessor, isSearchActive]);

  // Combined items: includes regular subcategories (excludes Uncategorized / All Others which is displayed in its own separate section below)
  const combinedItems = useMemo(() => {
    const allItems = nonOthers.flatMap((g) => {
      const subId = g?.sub_category_id || g?.id;
      return (itemsAccessor(g) || []).map(it => ({
        ...it,
        sub_category_id: it?.sub_category_id || it?.sub_category || subId || null,
        main_category_id: it?.main_category_id || it?.category_id || it?.category || null,
      }));
    });

    const seen = new Set();
    const uniqueItems = [];
    allItems.forEach((it) => {
      const id = getItemId(it);
      const k = id ? String(id) : JSON.stringify(it);
      if (!seen.has(k)) {
        seen.add(k);
        uniqueItems.push(it);
      }
    });

    return sortBadgeAndNewest(uniqueItems);
  }, [nonOthers, itemsAccessor, sortBadgeAndNewest]);

  // Mixed items to display when no specific subcategory is selected.
  const mixedItems = combinedItems;

  const activeGroup = useMemo(() => normalizedGroups.find((g) => keyFor(g) === activeKey), [normalizedGroups, activeKey]);
  const uncategorizedTitle = allOthers.length > 0
    ? titleFor(allOthers[0])
    : (currentLanguage === "fr" ? "Toute Autre" : t("uncategorized") || "Uncategorized");

  const activeGroupSortedItems = useMemo(() => {
    if (!activeGroup) return [];
    const subId = activeGroup?.sub_category_id || activeGroup?.id;
    const raw = (itemsAccessor(activeGroup) || []).map((it) => ({
      ...it,
      sub_category_id: it?.sub_category_id || it?.sub_category || subId || null,
      main_category_id: it?.main_category_id || it?.category_id || it?.category || null,
    }));
    return sortBadgeAndNewest(raw);
  }, [activeGroup, itemsAccessor, sortBadgeAndNewest]);

  const allOthersSortedItems = useMemo(() => {
    if (!allOthers.length) return [];
    const raw = allOthers.flatMap((g) => {
      const subId = g?.sub_category_id || g?.id;
      return (itemsAccessor(g) || []).map((it) => ({
        ...it,
        sub_category_id: it?.sub_category_id || it?.sub_category || subId || null,
        main_category_id: it?.main_category_id || it?.category_id || it?.category || null,
      }));
    });
    return sortBadgeAndNewest(raw);
  }, [allOthers, itemsAccessor, sortBadgeAndNewest]);

  const handleItemClick = (item) => {
    if (onItemClick) onItemClick(item);
  };

  const allAvailableItems = useMemo(() => {
    const arr = [];
    (normalizedGroups || []).forEach((grp) => {
      const items = itemsAccessor(grp) || [];
      if (Array.isArray(items)) arr.push(...items);
    });
    return arr;
  }, [normalizedGroups, itemsAccessor]);

  const renderItemWithPool = (v) => {
    const el = renderItem ? renderItem(v, handleItemClick) : null;
    if (React.isValidElement(el)) {
      const currentPool = activeGroup ? activeGroupSortedItems : mixedItems;
      return React.cloneElement(el, {
        itemsList: Array.isArray(currentPool) && currentPool.length > 0 ? currentPool : allAvailableItems,
      });
    }
    return el;
  };

  return (
    <div className="subcategory-grid border-b-0 dark:border-dark_bg_5 pb-2">
      {/* Category sub header pills */}
      <div className="flex items-center gap-2 mb-3">
        <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap scrollbar-hidden py-1">
          {nonOthers.map((grp, idx) => {
            const rawKey = keyFor(grp);
            const key = (rawKey !== null && rawKey !== undefined && rawKey !== "") ? String(rawKey) : `subcat-${idx}`;
            const title = titleFor(grp);

            return (
              <CategorySub
                key={key}
                title={title}
                active={key === activeKey}
                onClick={() => setActiveKey((prev) => (prev === key ? null : key))}
              />
            );
          })}
        </div>
      </div>

      {/* Render content area */}
      {activeGroup ? (
        // Specific category tab selected → show only that group
        <div className="mb-1">
          <CardsGrid
            items={activeGroupSortedItems}
            horizontal
          >
            {(v) => renderItemWithPool(v)}
          </CardsGrid>
        </div>
      ) : (
        // "All" tab → one combined grid of all regular categories (index-ordered)
        (mixedItems.length > 0 || allOthers.length === 0) && (
          <div className="mb-1">
            <CardsGrid items={mixedItems} horizontal>
              {(v) => renderItemWithPool(v)}
            </CardsGrid>
          </div>
        )
      )}

      {/* Uncategorized — its own separate section at the bottom (chip + carousel).
          The browse APIs always send an Uncategorized group (even when empty);
          search / saved views only get it when it actually has matches. */}
      {allOthers.length > 0 && (
      <div className="mt-6">
        <div className="mb-0 overflow-x-auto whitespace-nowrap scrollbar-hidden">
          <CategorySub title={uncategorizedTitle} className="w-fit" />
        </div>
        <div className="mt-2 mb-1">
          {allOthersSortedItems.length > 0 ? (
            <CardsGrid items={allOthersSortedItems} horizontal>
              {(v) => renderItemWithPool(v)}
            </CardsGrid>
          ) : (
            <div className="py-4 text-sm text-gray-400">
              {currentLanguage === "fr" ? "Aucune publication non classée." : "No uncategorized posts yet."}
            </div>
          )}
        </div>
      </div>
      )}
    </div>
  );
};

export default SubcategoryGrid;
