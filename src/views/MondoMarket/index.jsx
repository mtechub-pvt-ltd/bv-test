import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FaPlus, FaChevronLeft, FaChevronRight, FaRegComment } from "react-icons/fa";
import { FaCopy, FaShare, FaFlag } from "react-icons/fa6";
import { IoSend } from "react-icons/io5";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import { client } from "../../configs/client";
import { NOTIFICATION_MODULES } from "../../app/features/user/global";

import BreadCrumb from "../../components/breadcrumb";
import Header from "../../components/header";
import { handleSearch } from "../../utils/common/fetchDataHelpers";
import GridItemWithProfile from "../../components/card/GridItemWithProfile";
import ReportItemModal from "../../components/modal/ReportItemModal";
import ShareModal from "../../components/modal/ShareModal";
import { useReloadAfterShare } from "../../utils/hooks/useReloadAfterShare";
import { copyLink } from "../../utils/copyLink";
import { formatMondoPrice } from "../../utils/formatMondoPrice";
import CardsGrid from "../../components/cards/CardsGrid";
import { Spinner } from "../../components/theme/Loader";
import { Toast } from "../../components/theme/Toast";
import { useTranslation } from "../../utils/useTranslation";
import { useTopEntries } from "../../hooks/useTopEntries";
import { TOP_MODULES } from "../../utils/topEntries";
import SubcategoryGrid from "../../components/ui/SubcategoryGrid";
import ModuleBanner from "../../components/ui/ModuleBanner";
import ProfileCard from "../../components/card/ProfileCard";
import AppInput from "../../components/form/AppInput";
import MainModuleContainer from "../../components/ui/MainModuleContainer";
import CommentList from "../../components/ui/CommentList";
import ItemStats from "../../components/ui/ItemStats";
import EmojiInput from "../../components/ui/EmojiInput";
import CategorySub from "../../components/ui/CategorySub";
import CategoryMain from "../../components/ui/CategoryMain";
import CountrySelect from "../../components/form/CountrySelect";
import TopRecord from "../../components/ui/TopRecord";
import { handleProfileNavigation } from "../../utils/profileNavigation";
import {
  buildSearchMainCategories,
  categoryTabExists,
  filterSearchByCategory,
  groupSearchResultsBySubcategory,
  normalizeSearchItems,
} from "../../utils/moduleSearchHelpers";

import {
  getMondoByCategory,
  getMondoMarketCategories,
  getMondoMarketSubCategories,
  getMondoMarketLikes,
  searchMondoItem,
  getMondoMarketComments,
  addComment,
  likeUnlikeMondoMarketItem,
} from "../../app/features/mondomarket";

import { AddMondoItem, MondoDetailsViewer } from "../../services/mondomarket";
import AddModal from "../../components/modal/AddModal";
import Modal from "../../components/modal/Modal";
import AppSelect from "../../components/form/AppSelect";

const MondoMarket = ({ isDashboard = false }) => {
  const { t, currentLanguage } = useTranslation();
  const [searchQuery, setSearchQuery] = useState("");


  const [addModal, setAddModal] = useState(false);
  const [isModalLoading, setIsModalLoading] = useState(false);
  const [reload, setReload] = useState(false);
  useReloadAfterShare(setReload);
  const [showItemReportModal, setShowItemReportModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterValues, setFilterValues] = useState({
    main_category_id: "",
    region: "",
    country: "",
    country_code: "",
    location: "",
    min_price: "",
    max_price: "",
    condition: "",
  });

  const [filterLoading, setFilterLoading] = useState(false);
  const [isFilteredView, setIsFilteredView] = useState(false);

  const countryOptions = [
    { id: "PK", name: t("pakistan") },
    { id: "ES", name: t("spain") },
    { id: "CA", name: t("canada") },
  ];

  const [mondoCategories, setMondoCategories] = useState([]);
  const [mondoSubCategories, setMondoSubCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [searchResults, setSearchResults] = useState([]);

  const [activeTopIndex, setActiveTopIndex] = useState(0);
  const [activeCategory, setActiveCategory] = useState(null);
  const [activeSubCategory, setActiveSubCategory] = useState(null);
  const [currentMondo, setCurrentMondo] = useState(null);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const savedUser = searchParams.get("saved_user");
  const isSavedMode = Boolean(savedUser);

  // Top posts of this module (max 3, set by admins). One endpoint for every module.
  const { slides: topSlides, loading: isTopFetching } = useTopEntries(TOP_MODULES.MONDO_MARKET, {
    enabled: !isSavedMode,
    reloadKey: reload,
  });
  const effectiveTopMondo = topSlides.length > 0 ? topSlides : null;

  const activeTopMondo = useMemo(() => {
    if (!effectiveTopMondo) return null;
    if (Array.isArray(effectiveTopMondo)) {
      return effectiveTopMondo[activeTopIndex] || effectiveTopMondo[0] || null;
    }
    return effectiveTopMondo;
  }, [effectiveTopMondo, activeTopIndex]);

  const filteredSearchItems = useMemo(
    () => filterSearchByCategory(searchResults, searchQuery, activeCategory),
    [searchResults, searchQuery, activeCategory?.id, activeCategory?.name]
  );

  const groupedSearchItems = useMemo(
    () => groupSearchResultsBySubcategory(filteredSearchItems, searchQuery, "mondo", mondoCategories),
    [filteredSearchItems, searchQuery, mondoCategories]
  );

  const searchMainCategories = useMemo(
    () => buildSearchMainCategories(searchResults, searchQuery, mondoCategories),
    [searchResults, searchQuery, mondoCategories]
  );

  useEffect(() => {
    if (!(searchQuery?.trim()?.length > 0)) return;
    if (!searchMainCategories.length) return;
    if (!categoryTabExists(searchMainCategories, activeCategory)) {
      setActiveCategory(searchMainCategories[0]);
    }
  }, [searchQuery, searchMainCategories, activeCategory?.id, activeCategory?.name]);

  const [topCommentsCount, setTopCommentsCount] = useState(0);
  const [topComments, setTopComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [replyingTo, setReplyingTo] = useState(null);
  const [topLikes, setTopLikes] = useState(0);
  const [topIsLiked, setTopIsLiked] = useState(false);
  const [isCommentsLoading, setIsCommentsLoading] = useState(true);
  const [isSavedLoading, setIsSavedLoading] = useState(false);

  // ** Redux ---
  const dispatch = useDispatch();
  const { bgColor, textColor } = useSelector((state) => state.theme);
  const { token } = useSelector((state) => state.auth);
  const { user } = useSelector((state) => state.user);
  const { isFetching, isMondoFetching, isSearching } =
    useSelector((state) => state.mondomarket);

  // geographic regions kept for the Add Item form
  const geoRegions = [
    { id: "Africa", name: t("africa", "Africa") },
    { id: "Europe", name: t("europe", "Europe") },
    { id: "Americas", name: t("americas", "Americas") },
    { id: "Asia", name: t("asia", "Asia") },
  ];

  /** DB `item_category.french_name` — shown when user selects Français */
  const itemCategoryLabel = useCallback((c) => {
    if (!c) return "";
    const fr = c.french_name != null ? String(c.french_name).trim() : "";
    if (currentLanguage === "fr" && fr.length > 0) return fr;
    return c.name ?? "";
  }, [currentLanguage]);

  // ** Methods ---
  const onSearch = useCallback((value) => setSearchQuery(value || ""), []);

  const categoriesRef = React.useRef(null);

  const scrollCategories = (dir = "right") => {
    const el = categoriesRef.current;
    if (!el) return;
    const distance = el.clientWidth ? Math.floor(el.clientWidth * 0.6) : 300;
    el.scrollBy({ left: dir === "right" ? distance : -distance, behavior: "smooth" });
  };

  const getItemsByCategory = useCallback(() => {
    try {
      if (activeSubCategory) {
        setIsFilteredView(false);
        const filteredItems = activeSubCategory.items || [];
        setItems([{ ...activeSubCategory, items: filteredItems }]);
      } else {
        const isFlatItems = mondoSubCategories.length > 0 && !Array.isArray(mondoSubCategories[0].items);

        if (isFlatItems) {
          setIsFilteredView(true);
          setItems(mondoSubCategories);
        } else {
          setIsFilteredView(false);
          const mergedGroups = {};
          (mondoSubCategories || []).forEach((subCat) => {
            const key = subCat.id || subCat.sub_category_id || subCat.sub_category_name || subCat.name || "misc";
            if (!mergedGroups[key]) {
              mergedGroups[key] = {
                ...subCat,
                sub_category_id: subCat.sub_category_id || subCat.id,
                sub_category_name: subCat.sub_category_name || subCat.name || subCat.title || "",
                items: []
              };
            }
            if (subCat.items && Array.isArray(subCat.items)) {
              mergedGroups[key].items.push(...subCat.items);
            }
          });
          setItems(Object.values(mergedGroups));
        }
      }
    } catch (error) {
      console.error("getItemsByCategory error:", error);
    }
  }, [activeSubCategory, mondoSubCategories]);

  // ** Hooks ---

  useEffect(() => {
    dispatch(getMondoMarketCategories({ token }))
      .unwrap()
      .then((data) => {
        const list = Array.isArray(data?.AllCategories)
          ? [...data.AllCategories].sort((a, b) => (a.index ?? 1000) - (b.index ?? 1000))
          : [];
        setMondoCategories(list);
      })
      .catch((error) => {
        console.error("MondoMarket: Error fetching categories:", error);
      });
  }, [token, dispatch]);

  useEffect(() => {
    if (mondoCategories && mondoCategories.length > 0) {
      setActiveCategory(mondoCategories[0]);
    }
  }, [mondoCategories]);

  useEffect(() => {
    // Reset active subcategory and fetch subcategories when main category changes
    setActiveSubCategory(null);
    setIsFilteredView(false); // Reset filtered view when switching categories

    if (activeCategory?.id && !isSavedMode) {
      // Request subcategories together with their items (include_items=1)
      dispatch(getMondoMarketSubCategories({ token, categoryId: activeCategory.id, include_items: 1 }))
        .unwrap()
        .then((response) => {
          setMondoSubCategories(response?.data || []);
        })
        .catch((error) => {
          console.error("Error fetching subcategories:", error);
          setMondoSubCategories([]);
        });
    }
  }, [activeCategory, reload, token, dispatch, isSavedMode]);


  // When in saved mode, fetch saved mondo items
  useEffect(() => {
    if (!isSavedMode) return;
    if (!token) return;

    const fetchSaved = async () => {
      setIsSavedLoading(true);
      try {
        const { data } = await client.get(`/save`, {
          headers: { Authorization: `Bearer ${token}` },
          params: { user_id: savedUser, module: 'item' },
        });

        const groups = (data?.data || []).map((sub) => {
          const itemsList = sub.items || sub.data || sub.items_list || [];
          const filtered = (itemsList || []).filter((it) => !(it?.is_top || it?.top_id || it?.banner || it?.is_banner));
          return {
            sub_category_id: sub.sub_category_id || sub.id || sub.main_category_id,
            sub_category_name: sub.sub_category_name || sub.name || sub.title || "",
            items: filtered,
          };
        }).filter((g) => !/top|banner/i.test(String(g.sub_category_name || '')));

        setItems(groups);
      } catch (err) {
        console.error('MondoMarket: Failed to fetch saved items:', err);
        setItems([]);
      } finally {
        setIsSavedLoading(false);
      }
    };

    fetchSaved();
  }, [isSavedMode, savedUser, token]);

  const refreshTopComments = useCallback(() => {
    const id = activeTopMondo?.id || activeTopMondo?.item_id || activeTopMondo?.mondo_market_id;
    if (!id) return;

    setIsCommentsLoading(true);
    dispatch(getMondoMarketComments({ token, payload: { item_id: id } }))
      .unwrap()
      .then((res) => {
        setTopCommentsCount(res?.totalComments || 0);
        setTopComments(res?.comments || []);
      })
      .catch(() => {
        setTopCommentsCount(0);
        setTopComments([]);
      })
      .finally(() => {
        setIsCommentsLoading(false);
      });
  }, [activeTopMondo?.id, activeTopMondo?.item_id, activeTopMondo?.mondo_market_id, dispatch, token]);

  useEffect(() => {
    refreshTopComments();
  }, [refreshTopComments]);

  // Handlers for grid item actions
  const handleGridComments = (item, e) => {
    e?.stopPropagation?.();
    const id = item?.id;
    if (!id) return;
    navigate(`/post/mondo-market/${id}`, { state: { item } });
  };

  const handleGridLike = (item, e) => {
    e?.stopPropagation?.();
    const id = item?.id;
    if (!id) return;

    const updateItemLike = (it) => {
      if (it.id === id) {
        const currentlyLiked = !Boolean(it?.is_liked || it?.liked);
        const baseLikes = (it.likes || it.likes_count || 0);
        const nextLikes = currentlyLiked ? baseLikes + 1 : Math.max(0, baseLikes - 1);
        return {
          ...it,
          likes: nextLikes,
          likes_count: nextLikes,
          is_liked: currentlyLiked,
          liked: currentlyLiked,
        };
      }
      return it;
    };

    if (searchQuery?.trim()?.length > 0) {
      setSearchResults((prev) => (prev || []).map(updateItemLike));
    }

    // Locally update items to reflect the like action
    setItems((prevItems) => {
      // Check if data is grouped (has items array in first element) or flat
      const isGrouped = prevItems.length > 0 && Array.isArray(prevItems[0].items);

      if (isGrouped) {
        return (prevItems || []).map((group) => ({
          ...group,
          items: (group.items || []).map(updateItemLike),
        }));
      } else {
        return (prevItems || []).map(updateItemLike);
      }
    });

    // Dispatch the like action to the server and then refresh this item's like state from backend
    dispatch(likeUnlikeMondoMarketItem({ token, payload: { item_id: id, user_id: user?.id } }))
      .unwrap()
      .then(() => dispatch(getMondoMarketLikes({ token, id })).unwrap())
      .then((likesRes) => {
        const totalLikes = likesRes?.totalLikes ?? 0;
        const likedByMe = Array.isArray(likesRes?.AllLikes) && likesRes.AllLikes.some((l) => String(l?.user_id) === String(user?.id));

        const updateConfirmedLike = (it) => it.id === id ? {
          ...it,
          likes: totalLikes,
          likes_count: totalLikes,
          total_likes: totalLikes,
          is_liked: likedByMe,
          liked: likedByMe,
        } : it;

        if (searchQuery?.trim()?.length > 0) {
          setSearchResults((prev) => (prev || []).map(updateConfirmedLike));
        }

        setItems((prevItems) => {
          const isGrouped = prevItems.length > 0 && Array.isArray(prevItems[0].items);
          if (isGrouped) {
            return (prevItems || []).map((group) => ({
              ...group,
              items: (group.items || []).map(updateConfirmedLike),
            }));
          }
          return (prevItems || []).map(updateConfirmedLike);
        });
      })
      .catch((err) => {
        console.error("Error toggling mondo like:", err);
      });
  };
  const handleShare = (item, e) => {
    e?.stopPropagation?.();
    setCurrentMondo(item);
    setShowShareModal(true);
  };

  const handleLike = async (e) => {
    e?.stopPropagation?.();
    // Local optimistic toggle for top item
    setTopIsLiked((prev) => {
      const next = !prev;
      setTopLikes((l) => (next ? l + 1 : Math.max(0, l - 1)));
      return next;
    });

    // Dispatch the like action to the server
    const id = activeTopMondo?.id || activeTopMondo?.item_id || activeTopMondo?.mondo_market_id;
    if (id) {
      dispatch(likeUnlikeMondoMarketItem({ token, payload: { item_id: id, user_id: user?.id } }))
        .unwrap()
        .then(() => dispatch(getMondoMarketLikes({ token, id })).unwrap())
        .then((likesRes) => {
          const totalLikes = likesRes?.totalLikes ?? 0;
          const likedByMe = Array.isArray(likesRes?.AllLikes) && likesRes.AllLikes.some((l) => String(l?.user_id) === String(user?.id));
          setTopLikes(totalLikes);
          setTopIsLiked(!!likedByMe);
        })
        .catch((err) => {
          console.error("Error toggling top mondo like:", err);
        });
    }
  };

  useEffect(() => {
    const id = activeTopMondo?.id || activeTopMondo?.item_id || activeTopMondo?.mondo_market_id;
    if (!id || !token) return;
    dispatch(getMondoMarketLikes({ token, id }))
      .unwrap()
      .then((likesRes) => {
        setTopLikes(likesRes?.totalLikes ?? 0);
        const likedByMe = Array.isArray(likesRes?.AllLikes) && likesRes.AllLikes.some((l) => String(l?.user_id) === String(user?.id));
        setTopIsLiked(!!likedByMe);
      })
      .catch(() => { });
  }, [activeTopMondo?.id, activeTopMondo?.item_id, activeTopMondo?.mondo_market_id, token, user?.id, dispatch]);

  const handleAddComment = () => {
    const id = activeTopMondo?.id || activeTopMondo?.item_id || activeTopMondo?.mondo_market_id;
    if (!commentText.trim() || !id) return;

    const payload = {
      item_id: id,
      user_id: user?.id || user?.user_id || null,
      comment: commentText.trim(),
      parent_comment_id: replyingTo ? replyingTo.id : null,
    };

    dispatch(addComment({ token, payload }))
      .unwrap()
      .then(() => {
        setCommentText("");
    setReplyingTo(null);
        dispatch(getMondoMarketComments({ token, payload: { item_id: id } }))
          .unwrap()
          .then((res) => {
            const all = res?.comments || res?.AllComments || res?.AllComents || [];
            setTopCommentsCount(res?.totalComments ?? res?.total_comments ?? (Array.isArray(all) ? all.length : 0));
            setTopComments(Array.isArray(all) ? all : []);
          });
      })
      .catch((err) => console.error(err));
  };

  useEffect(() => {
    if (isSavedMode) return;
    dispatch(getMondoMarketCategories({ token }))
      .unwrap()
      .then((data) => {
        setMondoCategories(data?.AllCategories || []);
      })
      .catch((error) => {
        console.error("Error fetching MondoMarket categories:", error);
      });
  }, []);

  // Handle search query vs subcategory item loading cleanly without circular re-rendering
  useEffect(() => {
    if (isSavedMode) return;
    let timeout;
    const q = searchQuery?.trim();
    if (q && q.length > 0) {
      timeout = setTimeout(() => {
        dispatch(searchMondoItem({ token, searchQuery: q, userId: user?.id }))
          .unwrap()
          .then((data) => {
            setSearchResults(normalizeSearchItems(data?.items || []));
          })
          .catch((error) => {
            console.error("searchMondoItem error:", error);
            setSearchResults([]);
          });
      }, 300);
    } else {
      setSearchResults([]);
      getItemsByCategory();
    }

    return () => clearTimeout(timeout);
  }, [searchQuery, isSavedMode, token, user?.id, dispatch, getItemsByCategory]);

  const formattedTopMondo = useMemo(() => {
    if (!effectiveTopMondo) return null;
    const formatItem = (item) => {
      if (!item) return item;
      return {
        ...item,
        image: item?.images?.[0]?.image || item?.original_post?.images?.[0]?.image || item?.image || item?.thumbnail,
        description: `${(item?.original_post?.price ?? item?.price) != null && (item?.original_post?.price ?? item?.price) !== "" ? `${formatMondoPrice(item?.original_post?.price ?? item?.price)} - ` : ""}${item?.original_post?.description || item?.description || ""}`
      };
    };
    if (Array.isArray(effectiveTopMondo)) {
      return effectiveTopMondo.map(formatItem);
    }
    return formatItem(effectiveTopMondo);
  }, [effectiveTopMondo]);

  return (
    <div className="mondo-market-view">
      {!isDashboard && (
        <Header
          title={
            isSavedMode ? (
              <div className="flex flex-col gap-1">
                <div>
                  <button
                    type="button"
                    aria-label="back to profile"
                    onClick={() => savedUser ? navigate(`/profile/${savedUser}`) : navigate(-1)}
                    className="inline-flex items-center gap-2 px-3 py-2 border rounded-md bg-white hover:bg-gray-50 text-sm text-gray-700 dark:bg-dark_bg_2 dark:text-white shadow-sm"
                  >
                    <FaChevronLeft />
                    <span className="font-medium">{t('back') || 'Back'}</span>
                  </button>
                </div>
                <div>
                  <BreadCrumb items={[{ label: t("mondoMarket") }]} />
                </div>
              </div>
            ) : (
              <BreadCrumb items={[{ label: t("mondoMarket") }]} />
            )
          }
          {...(!isSavedMode
            ? {
                buttonTitle: t("add"),
                buttonIcon: FaPlus,
                onSearch: onSearch,
                onAddButtonClick: () => setAddModal(true),
                onFilter: () => setFilterOpen(true),
                searchBy: "name",
              }
            : {})}
        />
      )}

      {/* Main Categories */}
      <div className="relative mb-3">
        <button
          type="button"
          aria-label="scroll left"
          onClick={() => scrollCategories("left")}
          className="hidden md:flex items-center justify-center absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-md border bg-white shadow"
        >
          <FaChevronLeft className="text-black dark:text-black" />
        </button>

        <div ref={categoriesRef} className="flex gap-5 items-center overflow-x-auto scrollbar-hidden px-10 md:px-12">
          {isFetching ? (
            <Spinner />
          ) : (
            (searchQuery?.trim()?.length > 0 ? (searchMainCategories.length > 0 ? searchMainCategories : mondoCategories) : (mondoCategories || []))
              .slice()
              .sort((a, b) => (a.index ?? 1000) - (b.index ?? 1000))
              .map((category) => (
                <CategoryMain
                  key={category.id}
                  title={itemCategoryLabel(category)}
                  selected={activeCategory?.id === category?.id}
                  onClick={() => setActiveCategory(category)}
                  className="min-w-fit"
                />
              ))
          )}
        </div>

        <button
          type="button"
          aria-label="scroll right"
          onClick={() => scrollCategories("right")}
          className="hidden md:flex items-center justify-center absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-md border bg-white shadow"
        >
          <FaChevronRight className="text-black dark:text-black" />
        </button>
      </div>

      {/* Top Mondo Market*/}
      {/* COMMENTED OUT - Banner only shows in dashboard
      {!isDashboard && !isSavedMode && (
        <div className="mt-5 mb-5 space-y-5 px-5 lg:px-0">
          <ModuleBanner moduleName="item_category" />
        </div>
      )}
      */}

      {/* Filter modal */}
      <Modal isOpen={filterOpen} onClose={() => setFilterOpen(false)} title={t("filter")}>
        <div className="space-y-3">
          <div>
            <label className="block mb-1 text-light_text_1 dark:text-dark_text_1 text-sm font-normal tracking-wide">{t("mainCategory")}</label>
            <AppSelect
              name="main_category_id"
              value={filterValues.main_category_id}
              onChange={(e) => setFilterValues((p) => ({ ...p, main_category_id: e.target.value }))}
              options={(mondoCategories || []).map((c) => ({ id: c.id, name: itemCategoryLabel(c) }))}
              placeholder={t("select")}
            />
          </div>

          <div>
            <label className="block mb-1 text-light_text_1 dark:text-dark_text_1 text-sm font-normal tracking-wide">{t("region")}</label>
            <AppSelect
              name="region"
              value={filterValues.region}
              onChange={(e) => setFilterValues((p) => ({ ...p, region: e.target.value }))}
              options={geoRegions}
              placeholder={t("select")}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <CountrySelect
              label={t("country")}
              name="country_code"
              value={filterValues.country_code}
              regionFilter={filterValues.region}
              onChange={(e) => {
                setFilterValues((p) => ({ 
                  ...p, 
                  country_code: e.target.value, 
                  country: e.target.name_text 
                }));
              }}
              placeholder={t("select")}
            />
            <div>
              <label className="block mb-1 text-light_text_1 dark:text-dark_text_1 text-sm font-normal tracking-wide">{t("location")}</label>
              <AppInput
                name="location"
                value={filterValues.location}
                onChange={(e) => setFilterValues((p) => ({ ...p, location: e.target.value }))}
                placeholder={t("enterLocation")}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block mb-1 text-light_text_1 dark:text-dark_text_1 text-sm font-normal tracking-wide">{t("minPrice")}</label>
              <AppInput
                name="min_price"
                type="number"
                value={filterValues.min_price}
                onChange={(e) => setFilterValues((p) => ({ ...p, min_price: e.target.value }))}
                placeholder={t("enterMinPrice")}
              />
            </div>
            <div className="flex items-center justify-center text-light_text_1 dark:text-dark_text_1 pt-6 text-sm">{t("to")}</div>
            <div>
              <label className="block mb-1 text-light_text_1 dark:text-dark_text_1 text-sm font-normal tracking-wide">{t("maxPrice")}</label>
              <AppInput
                name="max_price"
                type="number"
                value={filterValues.max_price}
                onChange={(e) => setFilterValues((p) => ({ ...p, max_price: e.target.value }))}
                placeholder={t("enterMaxPrice")}
              />
            </div>
          </div>

          <div>
            <label className="block mb-1 text-light_text_1 dark:text-dark_text_1 text-sm font-normal tracking-wide">{t("condition")}</label>
            <AppSelect
              name="condition"
              value={filterValues.condition}
              onChange={(e) => setFilterValues((p) => ({ ...p, condition: e.target.value }))}
              options={[
                { id: "", name: t("any") },
                { id: "new", name: t("newCondition") },
                { id: "used_Like_new", name: t("usedLikeNew") },
                { id: "used_Good", name: t("usedGood") },
                { id: "used_Fair", name: t("usedFair") },
              ]}
            />
          </div>

          <div className="flex gap-3 justify-end">
            <button
              type="button"
              className="px-4 py-2 rounded-md border bg-white dark:bg-dark_bg_3 text-black dark:text-white dark:border-dark_bg_2"
              onClick={() => {
                setFilterValues({ main_category_id: "", region: "", country: "", country_code: "", location: "", min_price: "", max_price: "", condition: "" });
                setIsFilteredView(false);
                getItemsByCategory(); // Reload default categories
              }}
              disabled={filterLoading}
              aria-busy={filterLoading}
            >
              {t("reset")}
            </button>
            <button
              type="button"
              className={"px-4 py-2 rounded-md bg-yellow-400 text-white " + (filterLoading ? "opacity-70 cursor-not-allowed" : "")}
              onClick={async () => {
                setFilterLoading(true);
                // build filters (don't include placeholder text values)
                const f = {};
                const mainCat = (filterValues.main_category_id || "").toString();
                if (mainCat && mainCat !== "select" && mainCat !== "") f.main_category_id = mainCat;
                if (filterValues.region) f.region = filterValues.region;
                if (filterValues.country) f.country = filterValues.country;
                if (filterValues.country_code) f.country_code = filterValues.country_code;
                if (filterValues.location) f.location = filterValues.location;
                if (filterValues.min_price) f.min_price = filterValues.min_price;
                if (filterValues.max_price) f.max_price = filterValues.max_price;
                if (filterValues.condition) f.condition = filterValues.condition;
                try {
                  // pass categoryId explicitly for backward-compat and clarity only when present
                  const categoryIdParam = f.main_category_id || undefined;
                  const payload = categoryIdParam ? { token, categoryId: categoryIdParam, include_items: 1, filters: f } : { token, include_items: 1, filters: f };
                  const res = await dispatch(getMondoMarketSubCategories(payload)).unwrap();

                  // Accept multiple possible response shapes from backend
                  const dataArr = res?.data || res?.AllSubCategories || (res && Array.isArray(res) ? res : (res?.result || res?.items || []));

                  if (!dataArr || (Array.isArray(dataArr) && dataArr.length === 0)) {
                    Toast("info", t("noResults"));
                    setMondoSubCategories([]);
                    setItems([]);
                    return;
                  }

                  setMondoSubCategories(dataArr || []);
                  // getItemsByCategory will automatically trigger via useEffect and handle merging & mapping
                } catch (err) {
                  console.error("Filter fetch error:", err);
                  Toast("error", t("errorFetching"));
                } finally {
                  setFilterLoading(false);
                  setFilterOpen(false);
                }
              }}
              disabled={filterLoading}
              aria-busy={filterLoading}
            >
              {filterLoading ? (
                <span className="inline-flex items-center gap-2">
                  <Spinner />
                  {t("applying")}
                </span>
              ) : (
                (t("apply"))
              )}
            </button>
          </div>
        </div>
      </Modal>
      {!isSavedMode && (
        <MainModuleContainer title={""} icon={null}>
          <div className="flex items-center mt-5 w-full">
          {isTopFetching ? (
            <Spinner />
          ) : formattedTopMondo ? (
              <TopRecord moduleKey={TOP_MODULES.MONDO_MARKET}
                video={formattedTopMondo}
                textColor={textColor}
                bgColor={bgColor}
                moduleType={NOTIFICATION_MODULES.MONDO_MARKET}
                onSlideChange={(idx) => setActiveTopIndex(idx)}
                onOpen={(v) => {
                  const item = v || activeTopMondo;
                  const id = item?.id;
                  navigate(`/post/mondo-market/${id}`, { state: { item } });
                }}
                onLike={(e) => { e.stopPropagation(); handleLike(e); }}
                onSave={() => {}}
                disableSaveRedirect={true}
                onShare={(v) => {
                  const item = v || activeTopMondo;
                  setCurrentMondo(item);
                  setShowShareModal(true);
                }}
                onCommentsClick={() => { }}
                likes={topLikes}
                isLiked={topIsLiked}
                commentsCount={topCommentsCount}
                compact
                onProfileClick={(targetUser, extraState) => {
                  const item = activeTopMondo;
                  handleProfileNavigation(targetUser || item, item, location, navigate, extraState);
                }}
              >
                <div className="flex-1 overflow-y-auto space-y-3 max-h-[300px]">
                  <CommentList 
                    title={`${t("comments")} (${topCommentsCount})`} titleClassName="font-semibold text-lg" comments={topComments} 
                    limit={5} 
                    isLoading={isCommentsLoading}  
                    onReply={(c) => {
                      setReplyingTo(c);
                      setTimeout(() => {
                        const el = document.querySelector('.emoji-input-container input') || document.querySelector('input[type="text"]') || document.querySelector('textarea');
                        if (el) {
                          el.focus();
                          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }
                      }, 50);
                    }} 
                  />
                </div>

                <div className="mt-3 w-full flex-shrink-0">
                  {replyingTo && (
                  <div className="flex items-center gap-2 text-xs text-primary font-medium bg-primary/10 px-2 py-1 rounded-md w-fit mb-1">
                    <span>Replying to @{replyingTo.username || replyingTo.user_name || "comment"}</span>
                    <button type="button" onClick={() => setReplyingTo(null)} className="hover:text-red-500 cursor-pointer">
                      ✕
                    </button>
                  </div>
                )}
                <EmojiInput
                    placeholder={replyingTo ? `Replying to @${replyingTo.username || replyingTo.user_name || 'comment'}...` : (t("writeComment") || "Write a comment...")}
                    rounded="rounded-full"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    onSubmit={handleAddComment}
                    onEmojiSelect={(emoji) => setCommentText((p) => p + emoji)}
                    isActive={commentText.trim().length > 0}
                    className="w-full"
                  />
                </div>
              </TopRecord>
          ) : !formattedTopMondo && !isTopFetching ? (
            <div className="flex justify-center text-gray-400">
              {t("noTopMondoMarketFound")}
            </div>
          ) : null}
          </div>
        </MainModuleContainer>
      )}

      {/* Sub Categories and their Data */}

      {searchQuery?.trim()?.length > 0 ? (
        <div className="mt-0">
          {(isSavedMode ? isSavedLoading : isSearching) ? (
            <div className="mt-0"><Spinner /></div>
          ) : searchResults?.length > 0 && groupedSearchItems.length > 0 ? (
            <SubcategoryGrid
              groups={groupedSearchItems}
              isSearch={true}
              currentLanguage={currentLanguage}
              itemsAccessor={(g) => g.items || []}
              renderItem={(item) => (
                <GridItemWithProfile categoryId={activeCategory?.id}
                  key={item.id}
                  item={item}
                  moduleType={NOTIFICATION_MODULES.MONDO_MARKET}
                  onClick={() => {
                    navigate(`/post/mondo-market/${item.id}`, { state: { item } });
                  }}
                  onLike={(it, e) => handleGridLike(it, e)}
                  onCommentsClick={(it, e) => handleGridComments(it, e)}
                  onShare={handleShare}
                />
              )}
              onItemClick={(item) => navigate(`/post/mondo-market/${item.id}`, { state: { item } })}
              showAllChip={false}
              showAllOthersHeading={true}
            />
          ) : searchResults?.length === 0 && !isSearching ? (
            <div className="flex justify-center text-gray-400">
              {t("noItemsFound")}
            </div>
          ) : null}
        </div>
      ) : isFilteredView ? (
        <div className="mt-0">
          {filterLoading ? (
            <Spinner />
          ) : items?.length > 0 ? (
            <SubcategoryGrid
              groups={items}
              currentLanguage={currentLanguage}
              itemsAccessor={(g) => g.items || []}
              renderItem={(item) => (
                <GridItemWithProfile categoryId={activeCategory?.id}
                  key={item.id}
                  item={item}
                  moduleType={NOTIFICATION_MODULES.MONDO_MARKET}
                  onClick={() => {
                    navigate(`/post/mondo-market/${item.id}`, { state: { item } });
                  }}
                  onLike={(it, e) => handleGridLike(it, e)}
                  onCommentsClick={(it, e) => handleGridComments(it, e)}
                  onShare={handleShare}
                />
              )}
              onItemClick={(item) => navigate(`/post/mondo-market/${item.id}`, { state: { item } })}
              showAllChip={false}
              showAllOthersHeading={true}
            />
          ) : (
            <div className="flex justify-center text-gray-400">
              {t("noItemsFound")}
            </div>
          )}
        </div>
      ) : (
        <div className={`mt-0 transition-opacity duration-200 ${(isSavedMode ? isSavedLoading : isFetching) ? "opacity-75" : "opacity-100"}`}>
          {items?.length > 0 ? (
            <SubcategoryGrid
              groups={items}
              currentLanguage={currentLanguage}
              itemsAccessor={(g) => g.items || []}
              renderItem={(item) => (
                <GridItemWithProfile categoryId={activeCategory?.id}
                  key={item.id}
                  item={item}
                  moduleType={NOTIFICATION_MODULES.MONDO_MARKET}
                  onClick={() => navigate(`/post/mondo-market/${item.id}`, { state: { item } })}
                  onLike={(it, e) => handleGridLike(it, e)}
                  onCommentsClick={(it, e) => handleGridComments(it, e)}
                  onShare={handleShare}
                />
              )}
              onItemClick={(item) => navigate(`/post/mondo-market/${item.id}`, { state: { item } })}
              showAllChip={false}
              showAllOthersHeading={true}
            />
          ) : (isSavedMode ? isSavedLoading : isFetching) ? (
            <Spinner />
          ) : (
            <div className="flex justify-center text-gray-400">
              {t("noItemsFound")}
            </div>
          )}
        </div>
      )}

      {/* //** Modals  */}
      <AddModal
        isOpen={addModal}
        onClose={() => setAddModal(false)}
        title={t("addItem")}
        legacy={true}
        isLoading={isModalLoading}
      >
        <AddMondoItem
          setAddModal={setAddModal}
          setReload={setReload}
          dispatch={dispatch}
          categoryId={activeCategory?.id}
          setIsLoading={setIsModalLoading}
        />
      </AddModal>

      {/* //**  Images Modal  */}

      {/* Mondo details viewer replaced by generic post detail page navigation */}

      {showShareModal && (
        <ShareModal
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
          onSuccess={() => setReload((r) => !r)}
          item={currentMondo}
          moduleType={NOTIFICATION_MODULES.MONDO_MARKET}
          categoryId={activeCategory?.id}
        />
      )}

      {showItemReportModal && activeTopMondo && (
        <ReportItemModal
          isOpen={showItemReportModal}
          onClose={() => setShowItemReportModal(false)}
          moduleType={NOTIFICATION_MODULES.MONDO_MARKET}
          itemId={activeTopMondo?.id || activeTopMondo?.item_id || activeTopMondo?.mondo_market_id}
          reportedUserId={activeTopMondo?.user_id || activeTopMondo?.userid || activeTopMondo?.userId || activeTopMondo?.created_by || activeTopMondo?.author_id || activeTopMondo?.author || activeTopMondo?.uploader_id || activeTopMondo?.owner_id || activeTopMondo?.id || null}
        />
      )}
    </div>
  );
};

export default MondoMarket;
