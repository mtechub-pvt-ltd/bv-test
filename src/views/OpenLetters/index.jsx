import React, { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import BreadCrumb from "../../components/breadcrumb";
import { FaPlus, FaChevronLeft, FaChevronRight } from "react-icons/fa";
import Header from "../../components/header";
import CategorySub from "../../components/ui/CategorySub";
import CategoryMain from "../../components/ui/CategoryMain";
import SubcategoryGrid from "../../components/ui/SubcategoryGrid";
import ModuleBanner from "../../components/ui/ModuleBanner";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "../../utils/useTranslation";
import { useTopEntries } from "../../hooks/useTopEntries";
import { TOP_MODULES } from "../../utils/topEntries";
import { useNavigate, useSearchParams } from "react-router-dom";
import { client } from "../../configs/client";
import { FaArrowLeft } from "react-icons/fa";
import { Spinner } from "../../components/theme/Loader";
import { Toast } from "../../components/theme/Toast";
import AddModal from "../../components/modal/AddModal";
import ShareModal from "../../components/modal/ShareModal";
import { useReloadAfterShare } from "../../utils/hooks/useReloadAfterShare";

import { AddOpenLetter, OpenLetterPreviewer } from "../../services/openletters";
import {
  getLetterByCategory,
  getLetterCategories,
  getLetterSubByCategory,
  searchLetters,
  likeUnlikeLetter,
  getOpenLettersLikes,
  getOpenLettersComments,
  addCommentOnOpenLetters,
  getSpecificLetter,
} from "../../app/features/openletters";
import { createNotification } from "../../app/features/notification";
import { NOTIFICATION_MODULES } from "../../app/features/user/global";
import GridItemWithProfile from "../../components/card/GridItemWithProfile";
import LetterCard from "../../components/card/LetterCard";
import LetterGridItem from "../../components/card/LetterGridItem";
import MainModuleContainer from "../../components/ui/MainModuleContainer";
import CommentList from "../../components/ui/CommentList";
import EmojiInput from "../../components/ui/EmojiInput";
import TopRecord from "../../components/ui/TopRecord";
import { handleProfileNavigation } from "../../utils/profileNavigation";
import ReportItemModal from "../../components/modal/ReportItemModal";
import { firstGalleryImage } from "../../utils/common/firstGalleryImage";
import {
  buildSearchMainCategories,
  categoryTabExists,
  filterSearchByCategory,
  groupSearchResultsBySubcategory,
  normalizeSearchItems,
} from "../../utils/moduleSearchHelpers";

/** Normalize subcategory list from discSubCategory/get-all response */
const letterSubcategoriesList = (payload) => {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  return (
    payload.AllCategories ||
    payload.allCategories ||
    payload.data ||
    payload.categories ||
    []
  );
};

/**
 * Ensure every configured subcategory appears as a group (empty `letters` if none),
 * keep API-only buckets (e.g. "All others") at the end.
 */
const mergeLetterGroupsWithSubcategories = (apiGroups, subPayload) => {
  const groups = Array.isArray(apiGroups) ? apiGroups : [];
  const subs = letterSubcategoriesList(subPayload);
  if (!subs.length) return groups;

  const byId = new Map();
  const unkeyedGroups = [];
  groups.forEach((g) => {
    const id = g?.sub_category_id ?? g?.id;
    if (id == null || id === "") {
      // Preserve fallback/legacy buckets that don't carry a subcategory id
      // (shared-letter payloads are commonly returned this way).
      unkeyedGroups.push(g);
      return;
    }
    byId.set(String(id), g);
  });

  const merged = subs.map((sub) => {
    const sid = sub?.id ?? sub?.sub_category_id;
    const key = sid != null ? String(sid) : "";
    const existing = key ? byId.get(key) : null;
    if (existing) {
      byId.delete(key);
      return existing;
    }
    return {
      sub_category_id: sid,
      id: sid,
      sub_category_name: sub?.name ?? sub?.sub_category_name ?? sub?.title ?? "",
      french_name: sub?.french_name ?? sub?.sub_category_french_name,
      sub_category_index: sub?.index ?? sub?.sub_category_index,
      index: sub?.index ?? sub?.sub_category_index,
      total_result: { letters: [] },
    };
  });

  unkeyedGroups.forEach((g) => merged.push(g));
  byId.forEach((g) => merged.push(g));
  return merged;
};

const OpenLetters = ({ isDashboard = false }) => {
  const RESTORE_DEFAULT_DELAY_MS = 0; // likes/is_saved already included in API response — no delay needed
  const { t, currentLanguage } = useTranslation();
  const [searchQuery, setSearchQuery] = useState("");

  const [addModal, setAddModal] = useState(false);
  const [isModalLoading, setIsModalLoading] = useState(false);
  const [letterModal, setLetterModal] = useState(false);
  const [reload, setReload] = useState(false);
  useReloadAfterShare(setReload);

  const [letters, setLetters] = useState([]);

  const [activeCategory, setActiveCategory] = useState(null);
  const [currentLetter, setCurrentLetter] = useState(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [sharedItem, setSharedItem] = useState(null);

  const [topLikes, setTopLikes] = useState(0);
  const [topIsLiked, setTopIsLiked] = useState(false);
  const [topLetterIsSaved, setTopLetterIsSaved] = useState(false);
  const [topCommentsCount, setTopCommentsCount] = useState(0);
  const [topComments, setTopComments] = useState([]);
  const [showReportModal, setShowReportModal] = useState(false);
  const [itemToReport, setItemToReport] = useState(null);
  const [topCommentText, setTopCommentText] = useState("");
  const [replyingTo, setReplyingTo] = useState(null);
  const [isTopCommentsLoading, setIsTopCommentsLoading] = useState(true);
  const [isSavedLoading, setIsSavedLoading] = useState(false);

  // ** Redux ---
  const dispatch = useDispatch();
  const { bgColor, textColor } = useSelector((state) => state.theme);
  const { token } = useSelector((state) => state.auth);
  const { user } = useSelector((state) => state.user);
  const {
    categories,
    isFetching,
    isLetterFetching,
    isSearching,
  } = useSelector((state) => state.openletter);

  const filteredSearchItems = useMemo(
    () => filterSearchByCategory(letters, searchQuery, activeCategory),
    [letters, searchQuery, activeCategory?.id, activeCategory?.name]
  );

  const groupedSearchItems = useMemo(
    () => groupSearchResultsBySubcategory(filteredSearchItems, searchQuery, "letters"),
    [filteredSearchItems, searchQuery]
  );

  const searchMainCategories = useMemo(
    () => buildSearchMainCategories(letters, searchQuery),
    [letters, searchQuery]
  );

  // ** Methods ---
  const onSearch = useCallback((value) => setSearchQuery(value || ""), []);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const savedUser = searchParams.get("saved_user");
  const isSavedMode = Boolean(savedUser);

  const categoriesRef = React.useRef(null);

  const scrollCategories = (dir = "right") => {
    const el = categoriesRef.current;
    if (!el) return;
    const distance = el.clientWidth ? Math.floor(el.clientWidth * 0.6) : 300;
    el.scrollBy({ left: dir === "right" ? distance : -distance, behavior: "smooth" });
  };

  // ** Hooks ---

  useEffect(() => {
    dispatch(getLetterCategories({ token }))
      .unwrap()
      .then((data) => {
        const list = Array.isArray(data?.AllCategories)
          ? [...data.AllCategories].sort((a, b) => (a.index ?? 1000) - (b.index ?? 1000))
          : [];

        // Filter out empty or placeholder category names like a single hyphen
        const filtered = list.filter((category) => {
          const name = currentLanguage === "fr" ? (category?.french_name || category?.name) : category?.name;
          return name && String(name).trim().length > 0 && String(name).trim() !== "-";
        });

        if (filtered.length > 0) {
          setActiveCategory(filtered[0]);
        } else if (list.length > 0) {
          setActiveCategory(list[0]);
        }
      })
      .catch((error) => {
        console.error(error);
      });
  }, []);

  const [activeTopIndex, setActiveTopIndex] = useState(0);

  // Top posts of this module (max 3, set by admins). One endpoint for every module.
  const { slides: topSlides, loading: isTopLetterFetching } = useTopEntries(TOP_MODULES.OPEN_LETTERS, {
    enabled: !isSavedMode,
    reloadKey: reload,
  });

  // The top payload has the letter itself, but a few joined fields (receiver, signature image)
  // only come from the detail endpoint. Fetched per active letter and cached by id.
  const [letterDetails, setLetterDetails] = useState({});
  const effectiveTopLetter = useMemo(() => {
    if (topSlides.length === 0) return null;
    return topSlides.map((slide) => (letterDetails[slide.id] ? { ...slide, ...letterDetails[slide.id] } : slide));
  }, [topSlides, letterDetails]);

  const activeTopLetter = useMemo(() => {
    if (Array.isArray(effectiveTopLetter)) {
      return effectiveTopLetter[activeTopIndex] || effectiveTopLetter[0] || null;
    }
    return effectiveTopLetter;
  }, [effectiveTopLetter, activeTopIndex]);

  const activeTopLetterId = topSlides[activeTopIndex]?.id;
  useEffect(() => {
    if (!token || !activeTopLetterId || letterDetails[activeTopLetterId]) return undefined;
    let cancelled = false;
    dispatch(getSpecificLetter({ token, id: activeTopLetterId }))
      .unwrap()
      .then((detail) => {
        const row =
          detail?.letter ||
          detail?.Letter ||
          (detail?.data && typeof detail.data === "object" && !Array.isArray(detail.data) ? detail.data : null) ||
          (detail && typeof detail === "object" && (detail.post_id || detail.letter_id || detail.id) ? detail : null);
        if (cancelled || !row || typeof row !== "object") return;
        setLetterDetails((prev) => ({ ...prev, [activeTopLetterId]: row }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // letterDetails is intentionally not a dependency: it is only read to skip cached ids
  }, [token, activeTopLetterId, dispatch]);

  // Saved state per top letter: what the user toggled in this session wins over the API value.
  const [topSavedById, setTopSavedById] = useState({});
  useEffect(() => {
    const id = activeTopLetter?.id;
    setTopLetterIsSaved(id != null && id in topSavedById ? topSavedById[id] : Boolean(activeTopLetter?.is_saved));
  }, [activeTopLetter?.id, activeTopLetter?.is_saved, topSavedById]);

  const topRecordLetter = useMemo(() => {
    if (!effectiveTopLetter) return null;
    const formatLetter = (item) => {
      if (!item) return item;
      const thumb =
        item.thumbnail ||
        item.image ||
        firstGalleryImage(item.images) ||
        item.signature_image ||
        item.signImage;
      const parts = [];
      if (item.subject_place) parts.push(`Subject: ${item.subject_place}`);
      if (item.address) parts.push(item.address);
      if (item.body) parts.push(item.body);
      return {
        ...item,
        description: parts.join("\n\n"),
        name: item.subject_place || item.username,
        thumbnail: thumb,
      };
    };
    if (Array.isArray(effectiveTopLetter)) {
      return effectiveTopLetter.map(formatLetter);
    }
    return formatLetter(effectiveTopLetter);
  }, [effectiveTopLetter]);

  const refreshTopStats = useCallback(async () => {
    const id = activeTopLetter?.post_id || activeTopLetter?.letter_id || activeTopLetter?.id;
    if (!id) {
      setIsTopCommentsLoading(false);
      return;
    }
    try {
      const likesData = await dispatch(getOpenLettersLikes({ token, id })).unwrap();
      const likeRows = likesData?.AllLikes || likesData?.allLikes || [];
      setTopLikes(
        Number(likesData?.likes ?? likesData?.totalLikes ?? likesData?.total_likes ?? likesData?.TotalLikes ?? (Array.isArray(likeRows) ? likeRows.length : 0)) || 0
      );
      const userHasLiked =
        Array.isArray(likeRows) &&
        likeRows.some((like) => String(like?.user_id ?? like?.userid) === String(user?.id));
      setTopIsLiked(userHasLiked);
    } catch (err) {
      console.error(err);
    }

    try {
      setIsTopCommentsLoading(true);
      const commentsData = await dispatch(getOpenLettersComments({ token, id })).unwrap();
      const rows =
        commentsData?.Comments ||
        commentsData?.AllComments ||
        commentsData?.comments ||
        commentsData?.data?.comments ||
        [];
      setTopComments(Array.isArray(rows) ? rows : []);
      setTopCommentsCount(
        commentsData?.totalComments ??
          commentsData?.total_comments ??
          commentsData?.TotalComments ??
          (Array.isArray(rows) ? rows.length : 0)
      );
    } catch (err) {
      console.error(err);
    } finally {
      setIsTopCommentsLoading(false);
    }
  }, [activeTopLetter?.post_id, activeTopLetter?.letter_id, activeTopLetter?.id, token, dispatch, user?.id]);


  useEffect(() => {
    refreshTopStats();
  }, [refreshTopStats]);

  // When in saved mode, fetch saved items
  useEffect(() => {
    if (!isSavedMode) return;
    if (!token) return;

    const fetchSaved = async () => {
      setIsSavedLoading(true);
      try {
        const { data } = await client.get(`/save`, {
          headers: { Authorization: `Bearer ${token}` },
          params: { user_id: savedUser, module: "openLetters" },
        });

        const groups = (data?.data || []).map((sub) => {
          const itemsList = sub.total_result?.letters || sub.data || sub.items || [];
          const filtered = (itemsList || []).filter((it) => !(it?.is_top || it?.top_id || it?.banner || it?.is_banner));
          return {
            sub_category_id: sub.sub_category_id || sub.id || sub.main_category_id,
            sub_category_name: sub.sub_category_name || sub.name || sub.title || "",
            total_result: { letters: filtered },
          };
        }).filter((g) => !/top|banner/i.test(String(g.sub_category_name || '')));

        setLetters(groups);
      } catch (err) {
        console.error("OpenLetters: Failed to fetch saved items:", err);
        setLetters([]);
      } finally {
        setIsSavedLoading(false);
      }
    };

    fetchSaved();
  }, [isSavedMode, savedUser, token]);

  useEffect(() => {
    if (!(searchQuery?.trim()?.length > 0)) return;
    if (!searchMainCategories.length) return;
    if (!categoryTabExists(searchMainCategories, activeCategory)) {
      setActiveCategory(searchMainCategories[0]);
    }
  }, [searchQuery, searchMainCategories, activeCategory?.id, activeCategory?.name]);

  /** Category/search APIs often omit like/comment totals; hydrate from letter likes + comments endpoints (same idea as On News likes). */
  const hydrateLetterGridStats = useCallback(
    async (items, isGrouped) => {
      if (!items || !Array.isArray(items)) return;

      const fetchQueue = [];
      if (isGrouped) {
        items.forEach((group, gIdx) => {
          (group?.total_result?.letters || []).forEach((item, iIdx) => {
            const id = item?.post_id || item?.letter_id || item?.id;
            if (id) fetchQueue.push({ id, gIdx, iIdx });
          });
        });
      } else {
        items.forEach((item, idx) => {
          const id = item?.post_id || item?.letter_id || item?.id;
          if (id) fetchQueue.push({ id, idx });
        });
      }

      if (fetchQueue.length === 0) return;

      const results = await Promise.allSettled(
        fetchQueue.map(async (req) => {
          let count = 0;
          let is_liked = false;
          let commentsCount = 0;

          try {
            const res = await dispatch(getOpenLettersLikes({ token, id: req.id })).unwrap();
            const likeRows = res?.AllLikes || res?.allLikes || [];
            count =
              Number(
                res?.likes ??
                  res?.totalLikes ??
                  res?.total_likes ??
                  res?.TotalLikes ??
                  (Array.isArray(likeRows) ? likeRows.length : 0)
              ) || 0;
            is_liked =
              Array.isArray(likeRows) &&
              likeRows.some((l) => String(l?.user_id ?? l?.userid) === String(user?.id));
          } catch (e) {
            console.error("OpenLetters: likes hydrate failed for", req.id, e);
          }

          try {
            const cRes = await dispatch(getOpenLettersComments({ token, id: req.id })).unwrap();
            const cRows =
              cRes?.Comments ||
              cRes?.AllComments ||
              cRes?.comments ||
              cRes?.data?.comments ||
              [];
            commentsCount =
              Number(
                cRes?.totalComments ??
                  cRes?.total_comments ??
                  cRes?.TotalComments ??
                  (Array.isArray(cRows) ? cRows.length : 0)
              ) || 0;
          } catch (e) {
            console.error("OpenLetters: comments hydrate failed for", req.id, e);
          }

          return { ...req, count, is_liked, commentsCount };
        })
      );

      setLetters((prev) => {
        const next = JSON.parse(JSON.stringify(prev || []));
        results.forEach((r) => {
          if (r.status !== "fulfilled") return;
          const { gIdx, iIdx, idx, count, is_liked, commentsCount } = r.value;
          if (isGrouped) {
            const letter = next[gIdx]?.total_result?.letters?.[iIdx];
            if (letter) {
              letter.total_likes = count;
              letter.likes = count;
              letter.likes_count = count;
              letter.is_liked = is_liked;
              letter.liked = is_liked;
              letter.total_comments = commentsCount;
              letter.comments_count = commentsCount;
              letter.comment_count = commentsCount;
            }
          } else if (next[idx]) {
            next[idx].total_likes = count;
            next[idx].likes = count;
            next[idx].likes_count = count;
            next[idx].is_liked = is_liked;
            next[idx].liked = is_liked;
            next[idx].total_comments = commentsCount;
            next[idx].comments_count = commentsCount;
            next[idx].comment_count = commentsCount;
          }
        });
        return next;
      });
    },
    [dispatch, token, user?.id]
  );

  useEffect(() => {
    if (isSavedMode) return;
    if (!(searchQuery?.trim()?.length > 0)) return;

    const timeout = setTimeout(() => {
      dispatch(searchLetters({ token, searchQuery, userId: user?.id }))
        .unwrap()
        .then((data) => {
          const list = normalizeSearchItems(data?.letters || []);
          setLetters(list);
          // likes, is_liked, is_saved already included in API response — no separate fetch needed
        })
        .catch((error) => {
          console.error(error);
        });
    }, 300);

    return () => clearTimeout(timeout);
  }, [searchQuery, reload, user?.id, token, isSavedMode, dispatch, hydrateLetterGridStats]);

  useEffect(() => {
    if (isSavedMode) return;
    if (searchQuery?.trim()?.length > 0) return;
    if (!activeCategory) return;

    const timeout = setTimeout(() => {
      const letterReq = dispatch(getLetterByCategory({ token, id: activeCategory?.id, userId: user?.id })).unwrap();
      const subReq = dispatch(getLetterSubByCategory({ token, id: activeCategory?.id }))
        .unwrap()
        .catch((err) => {
          console.error(err);
          return null;
        });
      Promise.all([letterReq, subReq])
        .then(([letterData, subData]) => {
          const raw = letterData?.data || [];
          const groups = mergeLetterGroupsWithSubcategories(raw, subData);
          setLetters(groups);
          // likes, is_liked, is_saved already included in API response — no separate fetch needed
        })
        .catch((error) => {
          console.error(error);
        });
    }, RESTORE_DEFAULT_DELAY_MS);

    return () => clearTimeout(timeout);
  }, [activeCategory, reload, searchQuery, dispatch, token, user?.id, isSavedMode, hydrateLetterGridStats]);

  const handleShare = (item, e) => {
    e?.stopPropagation?.();
    setSharedItem(item);
    setShowShareModal(true);
  };

  const handleTopLike = async (e) => {
    e?.stopPropagation?.();
    if (!activeTopLetter?.post_id && !activeTopLetter?.letter_id && !activeTopLetter?.id) return;

    const id = activeTopLetter.post_id || activeTopLetter.letter_id || activeTopLetter.id;
    const previousIsLiked = topIsLiked;
    const previousLikes = topLikes;

    setTopIsLiked(!previousIsLiked);
    setTopLikes(previousIsLiked ? Math.max(0, previousLikes - 1) : previousLikes + 1);

    try {
      const payload = {
        user_id: user?.id,
        letter_id: id,
      };

      await dispatch(likeUnlikeLetter({ payload, token })).unwrap();
      await refreshTopStats();

      if (!previousIsLiked) {
        const receiverId = activeTopLetter?.user_id || activeTopLetter?.userid || activeTopLetter?.created_by;
        if (receiverId && String(receiverId) !== String(user?.id)) {
          dispatch(createNotification({
            token,
            payload: {
              sender_id: user?.id,
              receiver_id: receiverId,
              type: 1,
              moduletype: NOTIFICATION_MODULES.POST_LETTERS,
              item_id: id,
              title: t("newLike") || "New Like",
              content: `${user?.name || user?.username || "Someone"} ${t("likedYourPost") || "liked your letter"}`,
            },
          }));
        }
      }
    } catch (error) {
      console.error('Error liking top letter:', error);
      setTopIsLiked(previousIsLiked);
      setTopLikes(previousLikes);
    }
  };

  const handleTopLetterSave = async (e) => {
    e?.stopPropagation?.();
    if (!token) return;
    const id = activeTopLetter?.post_id || activeTopLetter?.letter_id || activeTopLetter?.id;
    if (!id) return;
    const prev = topLetterIsSaved;
    setTopLetterIsSaved(!prev);
    setTopSavedById((m) => ({ ...m, [id]: !prev }));
    try {
      await client.post(
        `/save/toggle`,
        { user_id: user?.id || null, module: 'openLetters', module_item_id: id, main_category_id: activeCategory?.id || activeTopLetter?.disc_category || null },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      Toast('success', !prev ? (t('saved') || 'Saved') : (t('unsaved') || 'Removed from saved'));
    } catch (err) {
      console.error('Failed to toggle save for top letter:', err);
      setTopLetterIsSaved(prev);
      setTopSavedById((m) => ({ ...m, [id]: prev }));
    }
  };


  const handleTopAddComment = async () => {
    const id = activeTopLetter?.post_id || activeTopLetter?.letter_id || activeTopLetter?.id;
    const text = topCommentText.trim();
    if (!text || !id) return;
    if (!token) {
      Toast("error", t("pleaseLoginToComment") || t("pleaseLogin") || "Please log in to comment");
      return;
    }
    try {
      await dispatch(
        addCommentOnOpenLetters({
          token,
          payload: { 
            letter_id: id, 
            user_id: user?.id, 
            comment: text,
            parent_comment_id: replyingTo ? replyingTo.id : null,
          },
        })
      ).unwrap();
      setTopCommentText("");
      setReplyingTo(null);
      const commentsData = await dispatch(getOpenLettersComments({ token, id })).unwrap();
      const rows =
        commentsData?.Comments ||
        commentsData?.AllComments ||
        commentsData?.comments ||
        commentsData?.data?.comments ||
        [];
      setTopComments(Array.isArray(rows) ? rows : []);
      setTopCommentsCount(
        commentsData?.totalComments ??
          commentsData?.total_comments ??
          commentsData?.TotalComments ??
          (Array.isArray(rows) ? rows.length : 0)
      );
      const receiverId = activeTopLetter?.user_id || activeTopLetter?.userid;
    } catch (err) {
      console.error(err);
      Toast("error", err?.message || t("failedToAddComment") || "Failed to add comment");
    }
  };

  const handleTopEmojiSelect = (emoji) => {
    setTopCommentText((prev) => (prev || "") + emoji);
  };



  const handleGridLike = async (item, e) => {
    e?.stopPropagation?.();
    if (!token) return;

    const id = item?.post_id || item?.letter_id || item?.id;
    if (!id) return;

    // Optimistic Update
    setLetters((prevLetters) => {
      if (searchQuery?.trim()?.length > 0) {
        return (prevLetters || []).map((v) => {
          if ((v.post_id || v.letter_id || v.id) === id) {
            const isLiked = !Boolean(v.is_liked || v.liked);
            const likesCount = (v.total_likes ?? v.likes ?? v.likes_count ?? 0) + (isLiked ? 1 : -1);
            return {
              ...v,
              is_liked: isLiked,
              liked: isLiked,
              total_likes: Math.max(0, likesCount),
              likes: Math.max(0, likesCount),
              likes_count: Math.max(0, likesCount),
            };
          }
          return v;
        });
      } else {
        return (prevLetters || []).map((group) => ({
          ...group,
          total_result: {
            ...group.total_result,
            letters: (group.total_result?.letters || []).map((v) => {
              if ((v.post_id || v.letter_id || v.id) === id) {
                const isLiked = !Boolean(v.is_liked || v.liked);
                const likesCount = (v.total_likes ?? v.likes ?? v.likes_count ?? 0) + (isLiked ? 1 : -1);
                return {
                  ...v,
                  is_liked: isLiked,
                  liked: isLiked,
                  total_likes: Math.max(0, likesCount),
                  likes: Math.max(0, likesCount),
                  likes_count: Math.max(0, likesCount),
                };
              }
              return v;
            }),
          },
        }));
      }
    });

    try {
      const payload = {
        user_id: user?.id,
        letter_id: id,
      };

      const { statusCode } = await dispatch(likeUnlikeLetter({ payload, token })).unwrap();

      if (statusCode === 201) {
        const wasLiked = Boolean(item?.is_liked || item?.liked);
        if (!wasLiked) {
          const receiverId = item?.user_id || item?.userid || item?.created_by;
          if (receiverId && String(receiverId) !== String(user?.id)) {
            dispatch(
              createNotification({
                token,
                payload: {
                  sender_id: user?.id,
                  receiver_id: receiverId,
                  type: 1,
                  moduletype: NOTIFICATION_MODULES.POST_LETTERS,
                  item_id: id,
                  title: t("newLike") || "New Like",
                  content: `${user?.name || user?.username || "Someone"} ${t("likedYourPost") || "liked your letter"}`,
                },
              })
            );
          }
        }
      }
    } catch (error) {
      console.error("Error liking letter:", error);
      // Revert in case of error could go here, but optimistic assumes success typically
    }
  };

  return (
    <Fragment>
      <div className="open-letters-view">
        {!isDashboard && (
          <Header
            title={
              isSavedMode ? (
                <div className="flex flex-col gap-1">
                  <div>
                    <button
                      type="button"
                      aria-label="back to profile"
                      onClick={() => (savedUser ? navigate(`/profile/${savedUser}`) : navigate(-1))}
                      className="inline-flex items-center gap-2 px-3 py-2 border rounded-md bg-white hover:bg-gray-50 text-sm text-gray-700 dark:bg-dark_bg_2 dark:text-white shadow-sm"
                    >
                      <FaArrowLeft />
                      <span className="font-medium">{t("back") || "Back"}</span>
                    </button>
                  </div>
                  <div>
                    <BreadCrumb items={[{ label: t("openLettersTitle") }]} />
                  </div>
                </div>
              ) : (
                <BreadCrumb items={[{ label: t("openLettersTitle") }]} />
              )
            }
            {...(!isSavedMode
              ? {
                  buttonTitle: t("add"),
                  buttonIcon: FaPlus,
                  onSearch: onSearch,
                  onAddButtonClick: () => setAddModal(true),
                  searchBy: "name",
                }
              : {})}
          />
        )}

        {/* All Categories */}

        <div className="relative mb-3">
            <button
              type="button"
              aria-label="scroll left"
              onClick={() => scrollCategories("left")}
              className="hidden md:flex items-center justify-center absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-md border bg-white shadow"
            >
              <FaChevronLeft className="text-black dark:text-black" />
            </button>

            <div ref={categoriesRef} className="flex items-center gap-5 overflow-x-auto scrollbar-hidden px-10 md:px-12">
              {isFetching ? (
                <Spinner />
              ) : (
                (searchQuery?.trim()?.length > 0 ? searchMainCategories : (categories?.AllCategories || []))
                  .slice()
                  .sort((a, b) => (a.index ?? 1000) - (b.index ?? 1000))
                  .filter((category) => {
                    const name = currentLanguage === "fr" ? (category?.french_name || category?.name) : category?.name;
                    return name && String(name).trim().length > 0 && String(name).trim() !== "-";
                  })
                  .map((category) => (
                    <CategoryMain
                      key={category.id}
                      title={
                        currentLanguage === "fr"
                          ? category?.french_name || category?.name
                          : category?.name
                      }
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

        {/* Top Letter*/}
        {/* COMMENTED OUT - Banner only shows in dashboard
        {!isDashboard && !isSavedMode && (
          <div className="mt-5 mb-5 px-5">
            <ModuleBanner moduleName="disc_category" />
          </div>
        )}
        */}
        {!isSavedMode && (
          <MainModuleContainer>
            <div className="flex items-center w-full">
            {isTopLetterFetching ? (
              <Spinner />
            ) : topRecordLetter ? (
              <TopRecord moduleKey={TOP_MODULES.OPEN_LETTERS} categoryId={activeCategory?.id}
                video={topRecordLetter}
                onSlideChange={(idx) => setActiveTopIndex(idx)}
                primarySlot={(
                  <LetterGridItem
                    featured={true}
                    item={activeTopLetter}
                    moduleType={NOTIFICATION_MODULES.POST_LETTERS}
                    onClick={() => {
                      const lid = activeTopLetter?.post_id || activeTopLetter?.letter_id || activeTopLetter?.id;
                      navigate(`/post/open-letters/${lid}`, { state: { item: activeTopLetter } });
                    }}
                    onLike={handleTopLike}
                    onCommentsClick={() => {
                      const lid = activeTopLetter?.post_id || activeTopLetter?.letter_id || activeTopLetter?.id;
                      navigate(`/post/open-letters/${lid}`, { state: { item: activeTopLetter } });
                    }}
                    onShare={() => handleShare(activeTopLetter)}
                    onReport={() => {
                      setItemToReport(activeTopLetter);
                      setShowReportModal(true);
                    }}
                    onSave={handleTopLetterSave}
                    isSaved={topLetterIsSaved}
                    onProfileClick={(targetUser, extraState) => {
                      handleProfileNavigation(targetUser || activeTopLetter, activeTopLetter, location, navigate, extraState);
                    }}
                  />
                )}
                textColor={textColor}
                bgColor={bgColor}
                moduleType={NOTIFICATION_MODULES.POST_LETTERS}
                showPlayIcon={false}
                showDescription={false}
                compact
                hideProfileRow={true}
                likes={topLikes}
                isLiked={topIsLiked}
                commentsCount={topCommentsCount}
                onOpen={() => {
                  const lid = activeTopLetter?.post_id || activeTopLetter?.letter_id || activeTopLetter?.id;
                  navigate(`/post/open-letters/${lid}`, { state: { item: activeTopLetter } });
                }}
                onLike={handleTopLike}
                onCommentsClick={() => {
                  const lid = activeTopLetter?.post_id || activeTopLetter?.letter_id || activeTopLetter?.id;
                  navigate(`/post/open-letters/${lid}`, { state: { item: activeTopLetter } });
                }}
                onProfileClick={(targetUser, extraState) => {
                  handleProfileNavigation(targetUser || activeTopLetter, activeTopLetter, location, navigate, extraState);
                }}
                onShare={(v) => handleShare(v || activeTopLetter)}
                onSave={() => {}}
              >
                <div className="space-y-3 max-h-[300px] overflow-y-auto">
                  <CommentList 
                    title={`${t("comments")} (${topCommentsCount})`} titleClassName="font-semibold text-lg" comments={topComments} 
                    limit={3} 
                    isLoading={isTopCommentsLoading}  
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
                    <div className="flex items-center justify-between bg-amber-50 dark:bg-amber-900/20 px-3 py-1 rounded-lg mb-2 text-xs text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-700/50">
                      <span>Replying to @{replyingTo.username || replyingTo.user_name || "comment"}</span>
                      <button
                        type="button"
                        onClick={() => setReplyingTo(null)}
                        className="text-amber-600 dark:text-amber-400 hover:text-amber-800 font-bold ml-2 cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  )}
                  <EmojiInput
                    placeholder={replyingTo ? `Replying to @${replyingTo.username || replyingTo.user_name || 'comment'}...` : (t("writeComment") || t("addComment") || "Write a comment...")}
                    value={topCommentText}
                    onChange={(e) => setTopCommentText(e.target.value)}
                    onSubmit={handleTopAddComment}
                    onEmojiSelect={handleTopEmojiSelect}
                    isActive={topCommentText.trim().length > 0}
                    className="w-full"
                  />
                </div>
              </TopRecord>
            ) : !topRecordLetter && !isFetching ? (
              <div className="flex justify-center text-gray-400">
                {t("noTopLetterFound")}
              </div>
            ) : null}
          </div>
        </MainModuleContainer>
        )}

        {/* Sub Categories and their Pic */}
        {searchQuery?.trim()?.length > 0 ? (
          <div className="mt-0">
            {(isSavedMode ? isSavedLoading : isSearching) ? (
              <Spinner />
            ) : letters?.length > 0 && groupedSearchItems.length > 0 ? (
              <SubcategoryGrid
                groups={groupedSearchItems}
                currentLanguage={currentLanguage}
                itemsAccessor={(g) => g?.total_result?.letters || []}
                renderItem={(letter) => (
                  <GridItemWithProfile categoryId={activeCategory?.id}
                    key={letter?.post_id || letter?.letter_id || letter?.id}
                    item={letter}
                    moduleType={NOTIFICATION_MODULES.POST_LETTERS}
                    onLike={handleGridLike}
                    onShare={handleShare}
                    onCommentsClick={(item) => {
                      const lid = item?.post_id || item?.letter_id || item?.id;
                      if (lid) navigate(`/post/open-letters/${lid}`, { state: { item } });
                    }}
                    onClick={() => {
                      const id = letter?.post_id || letter?.letter_id || letter?.id;
                      navigate(`/post/open-letters/${id}`, { state: { item: letter } });
                    }}
                  />
                )}
              />
            ) : letters?.length === 0 && !isSearching ? (
              <div className="flex justify-center text-gray-400">
                {t("noLetterFound")}
              </div>
            ) : null}
          </div>
        ) : (
          <div className={`mt-0 transition-opacity duration-200 ${(isSavedMode ? isSavedLoading : isLetterFetching) ? "opacity-75" : "opacity-100"}`}>
            {letters?.length > 0 ? (
              <SubcategoryGrid
                groups={letters}
                currentLanguage={currentLanguage}
                itemsAccessor={(g) => g?.total_result?.letters || []}
                renderItem={(details) => (
                  <GridItemWithProfile categoryId={activeCategory?.id}
                    key={details.id}
                    item={details}
                    moduleType={NOTIFICATION_MODULES.POST_LETTERS}
                    onLike={handleGridLike}
                    onShare={handleShare}
                    onCommentsClick={(item) => {
                      const lid = item?.post_id || item?.letter_id || item?.id;
                      if (lid) navigate(`/post/open-letters/${lid}`, { state: { item } });
                    }}
                    onClick={() => {
                      const id = details?.post_id || details?.letter_id || details?.id;
                      navigate(`/post/open-letters/${id}`, { state: { item: details } });
                    }}
                  />
                )}
              />
            ) : (isSavedMode ? isSavedLoading : isLetterFetching) ? (
              <Spinner />
            ) : letters?.length === 0 && !isLetterFetching ? (
              <div className="flex justify-center text-gray-400">
                {t("noLetterFound")}
              </div>
            ) : null}
          </div>
        )}

        {/* //** Modals  */}
        <AddModal
          isOpen={addModal}
          onClose={() => setAddModal(false)}
          title={t("addLetterTitle")}
          legacy={false}
          actions={[]} // Hides the modal footer so AddOpenLetter can control its own step buttons
          isLoading={isModalLoading}
        >
          <AddOpenLetter
            setAddModal={setAddModal}
            dispatch={dispatch}
            setReload={setReload}
            categoryId={activeCategory?.id}
            setIsLoading={setIsModalLoading}
          />
        </AddModal>

        {/* //**  Previewer Modal  */}
        <OpenLetterPreviewer
          letter={currentLetter}
          isOpen={letterModal}
          onClose={() => {
            setLetterModal(false);
          }}
        />

        {showShareModal && (
          <ShareModal
            isOpen={showShareModal}
            onClose={() => setShowShareModal(false)}
            onSuccess={() => setReload((r) => !r)}
            item={sharedItem}
            moduleType={
              NOTIFICATION_MODULES.POST_LETTERS
            }
            categoryId={activeCategory?.id}
          />
        )}

        {showReportModal && itemToReport && (
          <ReportItemModal
            isOpen={showReportModal}
            onClose={() => {
              setShowReportModal(false);
              setItemToReport(null);
            }}
            moduleType={NOTIFICATION_MODULES.POST_LETTERS}
            itemId={itemToReport?.post_id || itemToReport?.letter_id || itemToReport?.id}
            reportedUserId={itemToReport?.user_id || itemToReport?.userid || itemToReport?.created_by}
          />
        )}
      </div>
    </Fragment>
  );
};

export default OpenLetters;
