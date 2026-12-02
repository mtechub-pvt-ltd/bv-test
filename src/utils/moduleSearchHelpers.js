import { getBadgeTier, getBadgeTierLevel, sortItemsByBadgeTier } from "./badgePlans";

/** Normalize category id across modules (search APIs use different field names). */
export const getSearchCategoryId = (item) =>
  item?.category_id ??
  item?.video_category ??
  item?.pic_category ??
  item?.item_category ??
  item?.disc_category ??
  item?.main_category_id ??
  item?.category ??
  null;

export const getSearchCategoryName = (item) =>
  item?.category_name ?? item?.disc_category_name ?? item?.item_category_name ?? null;

export const normalizeSearchItem = (item) => ({
  ...item,
  category_id: getSearchCategoryId(item),
  category_name: getSearchCategoryName(item) ?? item?.category_name ?? null,
});

export const normalizeSearchItems = (items) =>
  (Array.isArray(items) ? items : []).map(normalizeSearchItem);

export const itemMatchesCategory = (item, category) => {
  if (!category?.id) return true;
  const itemCatId = getSearchCategoryId(item);
  if (itemCatId == null) return true;
  if (Number(itemCatId) === Number(category.id)) return true;
  const itemName = getSearchCategoryName(item);
  const catName = category?.name;
  if (itemName && catName && String(itemName).toLowerCase() === String(catName).toLowerCase()) {
    return true;
  }
  return false;
};

export const filterSearchByCategory = (items, searchQuery, activeCategory) => {
  if (!(searchQuery?.trim()?.length > 0)) return [];
  const flatItems = Array.isArray(items) ? items : [];
  if (!activeCategory?.id) return flatItems;
  return flatItems.filter((item) => itemMatchesCategory(item, activeCategory));
};

export const buildSearchMainCategories = (items, searchQuery, allCategories = []) => {
  if (!(searchQuery?.trim()?.length > 0)) return [];
  const grouped = {};
  const catList = Array.isArray(allCategories)
    ? allCategories
    : Array.isArray(allCategories?.AllCategories)
    ? allCategories.AllCategories
    : [];

  (Array.isArray(items) ? items : []).forEach((item) => {
    const catId = getSearchCategoryId(item);
    const catName = getSearchCategoryName(item);
    const key = catId ?? catName;
    if (!key) return;
    if (!grouped[key]) {
      const matched = catList.find((c) =>
        (catId != null && Number(c?.id) === Number(catId)) ||
        (catName && String(c?.name || "").toLowerCase() === String(catName).toLowerCase())
      );
      grouped[key] = {
        id: catId ?? key,
        name: matched?.name || catName || String(key),
        french_name: matched?.french_name || item?.category_french_name || catName || String(key),
        spanish_name: matched?.spanish_name || catName || String(key),
        index: matched?.index ?? item?.index ?? Number.MAX_SAFE_INTEGER,
      };
    }
  });
  return Object.values(grouped).sort((a, b) => (a.index ?? 1000) - (b.index ?? 1000));
};

export const categoryTabExists = (categories, activeCategory) =>
  (categories || []).some(
    (c) =>
      Number(c?.id) === Number(activeCategory?.id) ||
      String(c?.name || "").toLowerCase() === String(activeCategory?.name || "").toLowerCase()
  );

/** Matches browse-mode buckets when API omits sub_category (see backend "Uncategorized"). */
export const DEFAULT_SEARCH_SUBCATEGORY_NAME = "Uncategorized";
export const DEFAULT_SEARCH_SUBCATEGORY_KEY = "uncategorized";

export const getSearchSubCategoryId = (item) =>
  item?.sub_category_id ?? item?.sub_category ?? null;

export const getSearchSubCategoryName = (item, categories = []) => {
  let name = item?.sub_category_name ?? item?.sub_category_french_name;

  const subId = getSearchSubCategoryId(item);
  if ((name == null || !isNaN(Number(name))) && subId != null && Array.isArray(categories)) {
    for (const cat of categories) {
      const catSubId = cat?.sub_category_id ?? cat?.id;
      if (catSubId != null && Number(catSubId) === Number(subId)) {
        name = cat?.sub_category_name || cat?.name || cat?.title;
        break;
      }
      if (Array.isArray(cat?.sub_categories)) {
        const sub = cat.sub_categories.find((s) => Number(s?.id || s?.sub_category_id) === Number(subId));
        if (sub) {
          name = sub?.name || sub?.sub_category_name || sub?.title;
          break;
        }
      }
    }
  }

  if (name != null && String(name).trim() && isNaN(Number(name))) {
    return String(name).trim();
  }

  if (item?.region && typeof item.region === "string" && item.region.trim()) {
    const reg = item.region.trim();
    return reg.charAt(0).toUpperCase() + reg.slice(1).toLowerCase();
  }

  return DEFAULT_SEARCH_SUBCATEGORY_NAME;
};

export const getSearchSubCategoryKey = (item) => {
  const id = getSearchSubCategoryId(item);
  if (id != null && String(id).trim() !== "") return id;
  const name = item?.sub_category_name;
  if (name != null && String(name).trim()) return String(name).trim().toLowerCase();
  if (item?.region && typeof item.region === "string" && item.region.trim()) {
    return item.region.trim().toLowerCase();
  }
  return DEFAULT_SEARCH_SUBCATEGORY_KEY;
};

export const SEARCH_GROUP_PRESETS = {
  videoLower: { resultKey: "video_result", itemsKey: "videos" },
  videoUpper: { resultKey: "video_result", itemsKey: "Videos" },
  news: { resultKey: "news_result", itemsKey: "News" },
  sports: { resultKey: "Sport_result", itemsKey: "Sports" },
  picTour: { resultKey: "tour_result", itemsKey: "Tours" },
  qafi: { resultKey: "QAFI_result", itemsKey: "QAFIs" },
  gebc: { resultKey: "GEBC_result", itemsKey: "GEBCs" },
  letters: { resultKey: "total_result", itemsKey: "letters" },
  mondo: { resultKey: "items", isFlat: true },
};

/** Group flat search hits into subcategory buckets for SubcategoryGrid (same labels as browse grid). */
export const groupSearchResultsBySubcategory = (items, searchQuery, presetKey, categoriesOrUser = null, categories = null) => {
  if (!(searchQuery?.trim()?.length > 0)) return [];
  const preset = SEARCH_GROUP_PRESETS[presetKey];
  if (!preset) return [];

  const catList = Array.isArray(categoriesOrUser)
    ? categoriesOrUser
    : Array.isArray(categories)
    ? categories
    : [];

  const { resultKey, itemsKey } = preset;
  const grouped = {};

  (items || []).forEach((item) => {
    const key = getSearchSubCategoryKey(item);
    const subName = getSearchSubCategoryName(item, catList);
    if (!grouped[key]) {
      grouped[key] = {
        sub_category_id: getSearchSubCategoryId(item) ?? key,
        sub_category_name: subName,
        sub_category_index: item?.sub_category_index ?? item?.index ?? Number.MAX_SAFE_INTEGER,
        items: [],
        ...(resultKey && itemsKey ? { [resultKey]: { [itemsKey]: [] } } : {}),
      };
    }
    grouped[key].items.push(item);
    if (resultKey && itemsKey) {
      grouped[key][resultKey][itemsKey].push(item);
    }
  });

  const resultGroups = Object.values(grouped);
  resultGroups.forEach((group) => {
    if (Array.isArray(group.items)) {
      group.items = sortItemsByBadgeTier(group.items, true);
    }
    const list = group?.[resultKey]?.[itemsKey];
    if (Array.isArray(list)) {
      group[resultKey][itemsKey] = sortItemsByBadgeTier(list, true);
    }
  });

  return resultGroups;
};
