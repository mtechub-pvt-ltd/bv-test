import React, { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import BreadCrumb from "../../components/breadcrumb";
import { FaPlayCircle, FaPlus, FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { FaCopy } from "react-icons/fa6";
import resolveMediaUrl from "../../utils/common/resolveMediaUrl";
import { copyLink } from "../../utils/copyLink";
import { FaRegHeart, FaMessage, FaHeart } from "react-icons/fa6";
import ItemStats from "../../components/ui/ItemStats";
import ProfileCard from "../../components/card/ProfileCard";
import MainModuleContainer from "../../components/ui/MainModuleContainer";
import TopRecord from "../../components/ui/TopRecord";
import { handleProfileNavigation } from "../../utils/profileNavigation";
import CategorySub from "../../components/ui/CategorySub";
import CategoryMain from "../../components/ui/CategoryMain";
import SubcategoryGrid from "../../components/ui/SubcategoryGrid";
import CardsGrid from "../../components/cards/CardsGrid";
import GridItemWithProfile from "../../components/card/GridItemWithProfile";
import CommentList from "../../components/ui/CommentList";
import EmojiInput from "../../components/ui/EmojiInput";
import Header from "../../components/header";
import {
  getVideoCategories,
  getVideosByCategory,
  getVideoSubCategoryByCategory,
  searchVideoMania,
  getVideoAllLikes,
  getVideoAllComments,
  addCommentOnVideo,
  likeUnlikeVideo,
} from "../../app/features/videomania";
import { createNotification } from "../../app/features/notification";
import { NOTIFICATION_MODULES } from "../../app/features/user/global";
import { useTranslation } from "../../utils/useTranslation";
import { useTopEntries } from "../../hooks/useTopEntries";
import { TOP_MODULES } from "../../utils/topEntries";
import { useNavigate, useSearchParams } from "react-router-dom";
import { client } from "../../configs/client";
import { useDispatch, useSelector } from "react-redux";
import AddModal from "../../components/modal/AddModal";
import ShareModal from "../../components/modal/ShareModal";
import { Spinner } from "../../components/theme/Loader";
import { useReloadAfterShare } from "../../utils/hooks/useReloadAfterShare";
import { AddVideoMania, VideoManiaPlayer } from "../../services/videomania";
import ModuleBanner from "../../components/ui/ModuleBanner";
import ReportItemModal from "../../components/modal/ReportItemModal";
import {
  buildSearchMainCategories,
  categoryTabExists,
  filterSearchByCategory,
  groupSearchResultsBySubcategory,
  normalizeSearchItems,
} from "../../utils/moduleSearchHelpers";

const VideoMania = ({ isDashboard = false }) => {
  const RESTORE_DEFAULT_DELAY_MS = 0; // likes/is_saved already included in API response — no delay needed
  // ** State Management for Video Mania Component **
  const [searchQuery, setSearchQuery] = useState(""); // Search query for filtering videos
  const [addModal, setAddModal] = useState(false); // Modal state for adding new videos
  const [videoModal, setVideoModal] = useState(false); // Modal state for video player
  const [reload, setReload] = useState(false);
  const [hasFetched, setHasFetched] = useState(false); // Trigger for reloading data
  useReloadAfterShare(setReload);
  const [isModalLoading, setIsModalLoading] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [sharedItem, setSharedItem] = useState(null);
  const [videos, setVideos] = useState([]); // Array of videos by category
  const [topLikes, setTopLikes] = useState(0);
  const [topIsLiked, setTopIsLiked] = useState(false);
  const [topCommentsCount, setTopCommentsCount] = useState(0);
  const [topComments, setTopComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [replyingTo, setReplyingTo] = useState(null);
  const [isAddingComment, setIsAddingComment] = useState(false);
  const [activeCategory, setActiveCategory] = useState(null); // Currently selected category
  const [currentVideo, setCurrentVideo] = useState(null); // Video selected for playing
  const [visibleCounts, setVisibleCounts] = useState({}); // track visible item counts per sub-category
  const [activeSubCategoryKey, setActiveSubCategoryKey] = useState(null); // selected subcategory key
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportedItem, setReportedItem] = useState(null);
  const [isCommentsLoading, setIsCommentsLoading] = useState(true);
  const [isSavedLoading, setIsSavedLoading] = useState(false);

  // ** Redux State Management **
  const dispatch = useDispatch();
  const { bgColor, textColor } = useSelector((state) => state.theme);
  const { token } = useSelector((state) => state.auth);
  const { user } = useSelector((state) => state.user);
  const categories = useSelector((state) => state.videomania?.categories);
  const isFetching = useSelector((state) => state.videomania?.isFetching);
  const isVideoFetching = useSelector((state) => state.videomania?.isVideoFetching);
  const isSearching = useSelector((state) => state.videomania?.isSearching);

  const filteredSearchVideos = useMemo(
    () => filterSearchByCategory(videos, searchQuery, activeCategory),
    [videos, searchQuery, activeCategory?.id, activeCategory?.name]
  );
  const groupedSearchVideos = useMemo(
    () => groupSearchResultsBySubcategory(filteredSearchVideos, searchQuery, "videoUpper", user),
    [filteredSearchVideos, searchQuery, user]
  );
  const searchMainCategories = useMemo(
    () => buildSearchMainCategories(videos, searchQuery),
    [videos, searchQuery]
  );

  // ** Translation Hook for Multi-language Support **
  const { t, currentLanguage } = useTranslation();

  // ref for horizontal category scrolling
  const categoriesRef = React.useRef(null);

  const scrollCategories = (dir = "right") => {
    const el = categoriesRef.current;
    if (!el) return;
    const distance = el.clientWidth ? Math.floor(el.clientWidth * 0.6) : 300;
    el.scrollBy({ left: dir === "right" ? distance : -distance, behavior: "smooth" });
  };

  // Local search helper disabled; use API-backed search directly.
  const onSearch = useCallback((value) => setSearchQuery(value || ""), []);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const savedUser = searchParams.get("saved_user");
  const isSavedMode = Boolean(savedUser);

  const [activeTopIndex, setActiveTopIndex] = useState(0);

  // Top posts of this module (max 3, set by admins). One endpoint for every module.
  const { slides: topSlides, loading: isTopVideoFetching } = useTopEntries(TOP_MODULES.VIDEO_MANIA, {
    enabled: !isSavedMode && Boolean(token),
    reloadKey: reload,
  });
  const effectiveTopVideo = topSlides.length > 0 ? topSlides : null;

  const activeTopVideo = useMemo(() => {
    if (Array.isArray(effectiveTopVideo)) {
      return effectiveTopVideo[activeTopIndex] || effectiveTopVideo[0] || null;
    }
    return effectiveTopVideo;
  }, [effectiveTopVideo, activeTopIndex]);

  // helper to shuffle arrays (Fisher-Yates)
  const shuffleArray = (arr) => {
    const a = Array.isArray(arr) ? arr.slice() : [];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };



  // ** Effects - Initialize categories and set default active category **
  useEffect(() => {
    if (!token) {
      return;
    }

    dispatch(getVideoCategories({ token }))
      .unwrap()
      .then(async (data) => {
        const list = Array.isArray(data?.AllCategories)
          ? [...data.AllCategories].sort((a, b) => (a.index ?? 1000) - (b.index ?? 1000))
          : [];
        if (list.length > 0) {
          // Select the first category by index
          setActiveCategory(list[0]);
        } else {
        }
      })
      .catch((error) => {
        console.error("VideoMania: Error fetching categories:", error);
      });
  }, [token]);

  // When in saved mode, fetch saved items for the provided user and render them
  useEffect(() => {
    if (!isSavedMode || !savedUser) return;
    if (!token) return;

    const fetchSaved = async () => {
      setIsSavedLoading(true);
      try {
        // Request saved items grouped by subcategories
        const { data } = await client.get(`/save`, {
          headers: { Authorization: `Bearer ${token}` },
          params: { user_id: savedUser, module: 'video_mania' },
        });

        const groups = (data?.data || []).map((sub) => {
          const videos = sub.video_result?.Videos || sub.data || sub.items || [];
          const filteredVideos = (videos || []).filter((v) => !(v?.is_top || v?.banner || v?.is_banner || v?.top_id));
          return {
            sub_category_id: sub.sub_category_id || sub.id || sub.main_category_id,
            sub_category_name: sub.sub_category_name || sub.name || sub.title || "",
            video_result: { Videos: filteredVideos },
          };
        }).filter((g) => !/top|banner/i.test(String(g.sub_category_name || '')));

        setVideos(groups);
        // fetch likes for grouped saved items
        fetchLikesForItems(groups, true);
      } catch (err) {
        console.error('VideoMania: Failed to fetch saved items:', err);
        setVideos([]);
      } finally {
        setIsSavedLoading(false);
      }
    };

    fetchSaved();
  }, [isSavedMode, savedUser, token]);

  const refreshTopStats = useCallback(async () => {
    if (!activeTopVideo) return;

    const videoId = activeTopVideo?.video_id || activeTopVideo?.id;

    if (!videoId) {
      return;
    }

    try {
      const likesData = await dispatch(getVideoAllLikes({ token, id: videoId })).unwrap();
      setTopLikes(likesData?.totalLikes || likesData?.TotalLikes || 0);
      const userHasLiked = Array.isArray(likesData?.AllLikes) && likesData.AllLikes.some((l) => l.user_id === user?.id);
      setTopIsLiked(userHasLiked);
    } catch (err) {
      console.error('VideoMania: Error fetching likes:', err);
      setTopLikes(0);
      setTopIsLiked(false);
    }

    try {
      setIsCommentsLoading(true);
      const commentsData = await dispatch(getVideoAllComments({ token, id: videoId })).unwrap();
      const total = commentsData?.totalComments || commentsData?.TotalComments || 0;
      const all = commentsData?.AllComments || commentsData?.AllComents || commentsData?.Comments || commentsData?.comments || [];
      setTopCommentsCount(total);
      setTopComments(all);
    } catch (err) {
      console.error('VideoMania: Error fetching comments:', err);
      setTopCommentsCount(0);
      setTopComments([]);
    } finally {
      setIsCommentsLoading(false);
    }
  }, [activeTopVideo, token, dispatch, user?.id]);

  useEffect(() => {
    refreshTopStats();
  }, [refreshTopStats]);

  const handleAddComment = async () => {
    // Immediate visual feedback

    if (!commentText.trim()) {
      return;
    }

    if (!activeTopVideo) {
      return;
    }

    const videoId = activeTopVideo?.video_id || activeTopVideo?.id;

    if (!videoId) {
      return;
    }

    const payload = {
      video_id: videoId,
      user_id: user?.id,
      comment: commentText.trim(),
      parent_comment_id: replyingTo ? replyingTo.id : null,
    };

    if (isAddingComment) return;

    setIsAddingComment(true);
    const currentComment = commentText;
    setCommentText("");
    const currentReplyingTo = replyingTo;
    setReplyingTo(null);

    setTimeout(async () => {
      try {
        const response = await dispatch(addCommentOnVideo({ token, payload })).unwrap();

        if (response?.statusCode === 201) {
          // Refresh comments
          const commentsData = await dispatch(getVideoAllComments({ token, id: videoId })).unwrap();
          const all = commentsData?.AllComments || commentsData?.AllComents || commentsData?.comments || commentsData?.Comments || [];
          setTopCommentsCount(commentsData?.totalComments ?? commentsData?.total_comments ?? all.length);
          setTopComments(Array.isArray(all) ? all : []);
          // Fire notification to video owner (skip self-notification)
          const receiverId = activeTopVideo?.user_id || activeTopVideo?.userid;
        }
      } catch (error) {
        console.error("❌ VideoMania: Error adding comment:", error);
        setCommentText(currentComment);
      } finally {
        setIsAddingComment(false);
      }
    }, 0);
  };

  const handleEmojiSelect = (emoji) => {
    setCommentText((prev) => prev + emoji);
  };

  const handleLike = async (e) => {
    // Stop event from bubbling to parent (which opens the modal)
    e.stopPropagation();

    if (!activeTopVideo) {
      return;
    }

    const videoId = activeTopVideo?.video_id || activeTopVideo?.id;

    if (!videoId) {
      console.error('VideoMania: No video ID found for like');
      return;
    }

    try {
      const payload = {
        user_id: user?.id,
        video_id: videoId,
      };


      // Capture before optimistic update to determine like vs unlike
      const wasLiked = topIsLiked;

      // Optimistic update
      setTopIsLiked(!topIsLiked);
      setTopLikes(topIsLiked ? topLikes - 1 : topLikes + 1);

      const response = await dispatch(likeUnlikeVideo({ payload, token })).unwrap();

      // Refresh likes to get accurate count
      const likesData = await dispatch(getVideoAllLikes({ token, id: videoId })).unwrap();
      setTopLikes(likesData?.totalLikes || 0);
      const userHasLiked =
        Array.isArray(likesData?.AllLikes) &&
        likesData.AllLikes.some((l) => l.user_id === user?.id);
      setTopIsLiked(userHasLiked);

      // Fire notification only when it was a new like (not an unlike)
      if (!wasLiked) {
        const receiverId = activeTopVideo?.user_id || activeTopVideo?.userid;
        if (receiverId && receiverId !== user?.id) {
          dispatch(createNotification({
            token,
            payload: {
              sender_id: user?.id,
              receiver_id: receiverId,
              type: 1,
              moduletype: NOTIFICATION_MODULES.VIDEO,
              item_id: videoId,
              title: t("newLike"),
              content: `${user?.name || user?.username || t("someone")} ${t("likedYourVideo")}`,
            },
          }));
        }
      }

    } catch (error) {
      console.error('❌ VideoMania: Error liking/unliking video:', error);
      // Revert optimistic update on error
      setTopIsLiked(!topIsLiked);
      setTopLikes(topIsLiked ? topLikes + 1 : topLikes - 1);
    }
  };

  const handleGridLike = async (item, e) => {
    e?.stopPropagation?.();

    if (!token) return;
    const videoId = item?.video_id || item?.id;

    if (!videoId) {
      console.error("VideoMania: No video ID found for grid like");
      return;
    }

    // Optimistic Update
    setVideos((prevVideos) => {
      if (searchQuery?.trim()?.length > 0) {
        // Search results case: flat array
        return prevVideos.map((v) => {
          if ((v.video_id || v.id) === videoId) {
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
        // Categorized case: array of groups
        return (prevVideos || []).map((group) => ({
          ...group,
          video_result: {
            ...group.video_result,
            Videos: (group.video_result?.Videos || []).map((v) => {
              if ((v.video_id || v.id) === videoId) {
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
        video_id: videoId,
      };

      // Capture current like state before optimistic update to determine like vs unlike
      const gridWasLiked = Boolean(item?.is_liked || item?.liked);

      await dispatch(likeUnlikeVideo({ payload, token })).unwrap();

      // Fire notification only when it was a new like (not an unlike)
      if (!gridWasLiked) {
        const receiverId = item?.user_id || item?.userid;
        if (receiverId && receiverId !== user?.id) {
          dispatch(createNotification({
            token,
            payload: {
              sender_id: user?.id,
              receiver_id: receiverId,
              type: 1,
              moduletype: NOTIFICATION_MODULES.VIDEO,
              item_id: videoId,
              title: t("newLike"),
              content: `${user?.name || user?.username || t("someone")} ${t("likedYourVideo")}`,
            },
          }));
        }
      }
    } catch (error) {
      console.error("❌ VideoMania: Error liking/unliking grid video:", error);
    }
  };

  const handleShare = (item, e) => {
    e?.stopPropagation?.();
    setSharedItem(item);
    setShowShareModal(true);
  };

  const fetchLikesForItems = async (items, isGrouped) => {
    if (!token) return;
    const fetchQueue = [];
    if (isGrouped) {
      items.forEach((group, gIdx) => {
        (group?.video_result?.Videos || []).forEach((item, iIdx) => {
          const id = item.video_id || item.id;
          if (id) fetchQueue.push({ id, gIdx, iIdx });
        });
      });
    } else {
      items.forEach((item, idx) => {
        const id = item.video_id || item.id;
        if (id) fetchQueue.push({ id, idx });
      });
    }

    if (fetchQueue.length === 0) return;

    // Optimized API fetch using Promise.allSettled
    const results = await Promise.allSettled(
      fetchQueue.map(async (req) => {
        const res = await dispatch(getVideoAllLikes({ token, id: req.id, type: 'video' })).unwrap();
        const userLiked = Array.isArray(res?.AllLikes) && res.AllLikes.some((l) => l?.user_id === user?.id);
        return { ...req, count: res?.totalLikes || res?.TotalLikes || 0, is_liked: !!userLiked };
      })
    );

    // Update state seamlessly and deeply
    setVideos((prev) => {
      const next = JSON.parse(JSON.stringify(prev || []));
      results.forEach((r) => {
        if (r.status === "fulfilled") {
          const { gIdx, iIdx, idx, count, is_liked } = r.value;
          if (isGrouped) {
            if (next[gIdx]?.video_result?.Videos?.[iIdx]) {
              next[gIdx].video_result.Videos[iIdx].total_likes = count;
              next[gIdx].video_result.Videos[iIdx].is_liked = is_liked;
            }
          } else {
            if (next[idx]) {
              next[idx].total_likes = count;
              next[idx].is_liked = is_liked;
            }
          }
        }
      });
      return next;
    });
  };

  // Search — do not re-fetch when only the search-result category tab changes
  useEffect(() => {
    if (isSavedMode) return;
    if (!(searchQuery?.trim()?.length > 0)) return;

    const timeout = setTimeout(() => {
      dispatch(searchVideoMania({ token, searchQuery, userId: user?.id }))
        .unwrap()
        .then((data) => {
          const items = normalizeSearchItems(data?.videos || data?.Videos || data?.data || []);
          setVideos(items);
          setHasFetched(true);
          // likes, is_liked, is_saved already included in API response — no separate fetch needed
        })
        .catch(() => {
          setVideos([]);
          setHasFetched(true);
        });
    }, 300);

    return () => clearTimeout(timeout);
  }, [searchQuery, reload, user?.id, token, isSavedMode, dispatch]);

  // Category browse — only when not searching
  useEffect(() => {
    if (isSavedMode) return;
    if (searchQuery?.trim()?.length > 0) return;
    if (!activeCategory) return;

    const timeout = setTimeout(() => {
      dispatch(getVideosByCategory({ token, id: activeCategory?.id, userId: user?.id }))
        .unwrap()
        .then(async (data) => {
          let items = data?.data || [];
          // The browse API only returns sub-categories that have videos, so a sub-category with
          // no videos yet (e.g. "66+ Vids") would vanish. Add every missing sub-category as an empty group.
          try {
            const subRes = await dispatch(getVideoSubCategoryByCategory({ token, id: activeCategory?.id })).unwrap();
            const isUncat = (n) => /uncategori[sz]ed/i.test(String(n || ""));
            const present = new Set(items.map((g) => String(g?.sub_category_id)));
            const hasUncatGroup = items.some((g) => g?.sub_category_id == null || isUncat(g?.sub_category_name));
            const extra = (subRes?.AllCategories || [])
              .filter((s) => !present.has(String(s.id)))
              .filter((s) => !(isUncat(s.name) && hasUncatGroup))
              .map((s) => ({
                sub_category_name: s.name,
                sub_category_french_name: s.french_name,
                sub_category_id: s.id,
                sub_category_index: s.index,
                video_result: { totalVideos: 0, totalPages: 0, currentPage: 1, Videos: [] },
              }));
            if (extra.length) items = [...items, ...extra];
          } catch (e) {
            // keep the original groups if the sub-category list can't be loaded
          }
          setVideos(items);
          // likes, is_liked, is_saved already included in API response — no separate fetch needed
          const initial = {};
          items.forEach((grp) => {
            const key = grp?.sub_category_id || grp?.id || grp?.sub_category_name;
            initial[key] = 5;
          });
          setVisibleCounts(initial);
        })
        .finally(() => {
          setHasFetched(true);
        });
    }, RESTORE_DEFAULT_DELAY_MS);

    return () => clearTimeout(timeout);
  }, [activeCategory, reload, searchQuery, user?.id, token, isSavedMode, dispatch]);

  useEffect(() => {
    if (!(searchQuery?.trim()?.length > 0)) return;
    if (!searchMainCategories.length) return;
    if (!categoryTabExists(searchMainCategories, activeCategory)) {
      setActiveCategory(searchMainCategories[0]);
    }
  }, [searchQuery, searchMainCategories, activeCategory?.id, activeCategory?.name]);
  return (
    <Fragment>
      {/* Header - Show only when not in dashboard mode */}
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
                  <BreadCrumb items={[{ label: t("videoMania") }]} />
                </div>
              </div>
            ) : (
              <BreadCrumb items={[{ label: t("videoMania") }]} />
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
      {/* Top Banner on Video Mania */}
      {!isDashboard && !isSavedMode && (
        <ModuleBanner moduleName="video_category" />
      )}
      {/* Category Navigation - Display all available categories */}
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
              (() => {
                const dashCategory = Array.isArray(categories?.AllCategories)
                  ? [...categories.AllCategories].sort((a, b) => (a.index ?? 1000) - (b.index ?? 1000))[0]
                  : null;
                const list = searchQuery?.trim()?.length > 0 ? searchMainCategories : (categories?.AllCategories || []);
                if (list.length > 0) {
                  return [...list].sort((a, b) => (a.index ?? 1000) - (b.index ?? 1000)).map((category) => (
                    <CategoryMain
                      key={category.id}
                    title={currentLanguage === "es" ? category?.spanish_name || category?.name : currentLanguage === "fr" ? category?.french_name || category?.name : category?.name}
                      selected={activeCategory?.id === category?.id}
                      onClick={() => setActiveCategory(category)}
                      className="min-w-fit"
                    />
                  ));
                }

                // fallback when categories array is empty
                return (
                  <div className="flex items-center gap-4 px-4 py-6">
                    <p className="text-gray-500">{t("noCategoriesAvailable") || "No categories available."}</p>
                    <button
                      type="button"
                      onClick={() => {
                        dispatch(getVideoCategories({ token }));
                      }}
                      className="ml-2 inline-flex items-center px-3 py-1.5 border rounded bg-white text-sm"
                    >
                      {t("retry") || "Reload"}
                    </button>
                  </div>
                );
              })()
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
      <MainModuleContainer title={""}>
        <div className="flex items-center mt-1 w-full">
          {isTopVideoFetching ? (
            <Spinner />
          ) : (!isSavedMode && effectiveTopVideo) ? (
            <TopRecord categoryId={activeCategory?.id}
              moduleKey={TOP_MODULES.VIDEO_MANIA}
              video={effectiveTopVideo}
              onSlideChange={(idx) => setActiveTopIndex(idx)}
              textColor={textColor}
              bgColor={bgColor}
              moduleType={NOTIFICATION_MODULES.VIDEO}
              showPlayIcon={Boolean(activeTopVideo?.video || activeTopVideo?.videoUrl || activeTopVideo?.file || activeTopVideo?.link)}
              onReport={(v) => { setReportedItem(v || activeTopVideo); setShowReportModal(true); }}
              onOpen={(v) => { try { const item = v || activeTopVideo; const id = item?.video_id || item?.id; navigate(`/post/video-mania/${id}`, { state: { item } }); } catch (e) { } }}
              onLike={(e) => { e.stopPropagation(); handleLike(e); }}
              onShare={(v) => handleShare(v || activeTopVideo)}
              onCommentsClick={() => { try { const id = activeTopVideo?.video_id || activeTopVideo?.id; navigate(`/post/video-mania/${id}`, { state: { item: activeTopVideo } }); } catch (e) { } }}
              likes={topLikes}
              isLiked={topIsLiked}
              commentsCount={topCommentsCount}
              compact
              onProfileClick={(targetUser, extraState) => {
                handleProfileNavigation(targetUser || activeTopVideo, activeTopVideo, location, navigate, extraState);
              }}
            >
              <div className="flex flex-col gap-3">
                <CommentList 
                  title={t("comments")} comments={topComments} 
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
              <div className="flex-1 min-w-0 flex flex-col gap-1">
                {replyingTo && (
                  <div className="flex items-center gap-2 text-xs text-primary font-medium bg-primary/10 px-2 py-1 rounded-md w-fit">
                    <span>Replying to @{replyingTo.username || replyingTo.user_name || "comment"}</span>
                    <button type="button" onClick={() => setReplyingTo(null)} className="hover:text-red-500 cursor-pointer">
                      ✕
                    </button>
                  </div>
                )}
                <EmojiInput
                  placeholder={replyingTo ? `Replying to @${replyingTo.username || replyingTo.user_name || 'comment'}...` : (t("writeComment") || "Write a comment...")}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  onSubmit={handleAddComment}
                  onEmojiSelect={handleEmojiSelect}
                  isActive={commentText.trim().length > 0}
                  className="w-full"
                />
              </div>
            </TopRecord>
          ) : !effectiveTopVideo && !isTopVideoFetching ? (
            <div className="flex justify-center text-gray-400">
              {t("noTopVideoFound")}
            </div>
          ) : null}
        </div>
      </MainModuleContainer>
      {/* Video Content - Display search results or categorized videos */}
      {searchQuery?.trim()?.length > 0 ? (
        <div className="mt-0">
          {(isSavedMode ? isSavedLoading : isSearching) ? (
            <Spinner />
          ) : videos?.length > 0 && groupedSearchVideos.length > 0 ? (
            <div className="mb-5">
              <SubcategoryGrid
                groups={groupedSearchVideos}
                currentLanguage={currentLanguage}
                renderItem={(v) => (
                  <GridItemWithProfile categoryId={activeCategory?.id}
                    key={v?.video_id || v?.id}
                    item={v}
                    moduleType={NOTIFICATION_MODULES.VIDEO}
                    onLike={handleGridLike}
                    onShare={handleShare}
                    onClick={() => {
                      try {
                        navigate(`/post/video-mania/${v?.video_id || v?.id}`, { state: { item: v } });
                      } catch (e) { }
                    }}
                  />
                )}
              />
            </div>
          ) : videos?.length === 0 && !isSearching && hasFetched ? (
            <div className="flex justify-center text-gray-400">{t("noVideosFound")}</div>
          ) : videos?.length === 0 && !isSearching && !hasFetched ? (
            <Spinner />
          ) : null}
        </div>
      ) : (
        <div className={`mt-1 transition-opacity duration-200 ${(isSavedMode ? isSavedLoading : isVideoFetching) ? "opacity-75" : "opacity-100"}`}>
          {videos?.length > 0 ? (
            <SubcategoryGrid
              groups={videos}
              currentLanguage={currentLanguage}
              renderItem={(v) => (
                <GridItemWithProfile categoryId={activeCategory?.id}
                  key={v?.video_id}
                  item={v}
                  moduleType={NOTIFICATION_MODULES.VIDEO}
                  onLike={handleGridLike}
                  onShare={handleShare}
                  onClick={() => {
                    try { navigate(`/post/video-mania/${v?.video_id || v?.id}`, { state: { item: v } }); } catch (e) { }
                  }}
                />
              )}
              onItemClick={(v) => {
                try { navigate(`/post/video-mania/${v?.video_id || v?.id}`, { state: { item: v } }); } catch (e) { }
              }}
              showAllChip={false}
              showAllOthersHeading={true}
            />
          ) : (isSavedMode ? isSavedLoading : isVideoFetching) ? (
            <Spinner />
          ) : videos?.length === 0 && !isVideoFetching && hasFetched ? (
            <div className="flex justify-center text-gray-400">{t("noVideosFound")}</div>
          ) : videos?.length === 0 && !isVideoFetching && !hasFetched ? (
            <Spinner />
          ) : null}
        </div>
      )}{" "}
      {/* Modal Components */}
      {/* Add Video Modal */}
      <AddModal
        legacy={true}
        isOpen={addModal}
        onClose={() => setAddModal(false)}
        title={t("addVideoMania")}
        isLoading={isModalLoading}
      >
        {activeCategory?.id ? (
          <AddVideoMania
            setAddModal={setAddModal}
            dispatch={dispatch}
            setReload={setReload}
            categoryId={activeCategory.id}
            setIsLoading={setIsModalLoading}
          />
        ) : (
          <div className="flex justify-center items-center p-4">
            <div className="text-center">
              <Spinner />
              <p className="mt-2 text-gray-500">{t("loadingCategories")}</p>
            </div>
          </div>
        )}
      </AddModal>
      {/* Video Player Modal */}
      <VideoManiaPlayer
        video={currentVideo}
        isOpen={videoModal}
        onClose={() => {
          setVideoModal(false);
          // refresh parent stats in case likes/comments were changed in the modal
          refreshTopStats();
        }}
        dispatch={dispatch}
        parentLikes={topLikes}
        parentIsLiked={topIsLiked}
        parentComments={topComments}
        parentTotalComments={topCommentsCount}
      />
      {showReportModal && (
        <ReportItemModal
          isOpen={showReportModal}
          onClose={() => setShowReportModal(false)}
          moduleType={NOTIFICATION_MODULES.VIDEO}
          itemId={reportedItem?.video_id || reportedItem?.id || reportedItem?.item_id}
          reportedUserId={reportedItem?.user_id || reportedItem?.userid || reportedItem?.userId || reportedItem?.created_by || reportedItem?.author_id || reportedItem?.author || reportedItem?.uploader_id || reportedItem?.owner_id || reportedItem?.id || null}
        />
      )}

      {showShareModal && (
        <ShareModal
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
          onSuccess={() => setReload((r) => !r)}
          item={sharedItem}
          moduleType={NOTIFICATION_MODULES.VIDEO}
          categoryId={activeCategory?.id}
        />
      )}
    </Fragment>
  );
};

export default VideoMania;
