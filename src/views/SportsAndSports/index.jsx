import React, { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import BreadCrumb from "../../components/breadcrumb";
import { FaPlus, FaChevronLeft, FaChevronRight } from "react-icons/fa";
import Header from "../../components/header";
import { useDispatch, useSelector } from "react-redux";
import GridItemWithProfile from "../../components/card/GridItemWithProfile";
import CardsGrid from "../../components/cards/CardsGrid";
import { Spinner } from "../../components/theme/Loader";
import { Toast } from "../../components/theme/Toast";
import AddModal from "../../components/modal/AddModal";
import ProfileCard from "../../components/card/ProfileCard";
import ShareModal from "../../components/modal/ShareModal";
import { FaRegHeart, FaRegMessage, FaHeart } from "react-icons/fa6";
import { IoSend } from "react-icons/io5";
import MainModuleContainer from "../../components/ui/MainModuleContainer";
import CategorySub from "../../components/ui/CategorySub";
import CategoryMain from "../../components/ui/CategoryMain";
import SubcategoryGrid from "../../components/ui/SubcategoryGrid";
import ModuleBanner from "../../components/ui/ModuleBanner";
import CommentList from "../../components/ui/CommentList";
import EmojiInput from "../../components/ui/EmojiInput";
import ItemStats from "../../components/ui/ItemStats";
import TopRecord from "../../components/ui/TopRecord";
import { handleProfileNavigation } from "../../utils/profileNavigation";
import { createNotification } from "../../app/features/notification";
import { NOTIFICATION_MODULES } from "../../app/features/user/global";
import {
  getSportsAndSportsByCategory,
  getSportsAndSportsCategories,
  searchSportsAndSports,
  getSportsAndSportsLikes,
  getSportsAndSportsComments,
  addCommentOnSportsAndSports,
  likeUnlikeSportsAndSports,
} from "../../app/features/sportsandsports";
import { AddSports, SportsPreviewer } from "../../services/sports";
import { useTranslation } from "../../utils/useTranslation";
import { useTopEntries } from "../../hooks/useTopEntries";
import { TOP_MODULES } from "../../utils/topEntries";
import { useNavigate, useSearchParams } from "react-router-dom";
import { client } from "../../configs/client";
import { FaArrowLeft } from "react-icons/fa";
import { useReloadAfterShare } from "../../utils/hooks/useReloadAfterShare";
import {
  buildSearchMainCategories,
  categoryTabExists,
  filterSearchByCategory,
  groupSearchResultsBySubcategory,
  normalizeSearchItems,
} from "../../utils/moduleSearchHelpers";

const SportsAndSports = ({ isDashboard = false }) => {
  const RESTORE_DEFAULT_DELAY_MS = 0; // likes/is_saved already included in API response — no delay needed
  const [searchQuery, setSearchQuery] = useState("");

  // ** Translation Hook **
  const { t, currentLanguage } = useTranslation();
  const navigate = useNavigate();

  const [addModal, setAddModal] = useState(false);
  const [sportModal, setSportModal] = useState(false);
  const [reload, setReload] = useState(false);
  useReloadAfterShare(setReload);
  const [isModalLoading, setIsModalLoading] = useState(false);

  const [sports, setSports] = useState([]);
  const [hasFetched, setHasFetched] = useState(false);

  const [topLikes, setTopLikes] = useState(0);
  const [topIsLiked, setTopIsLiked] = useState(false);
  const [topCommentsCount, setTopCommentsCount] = useState(0);
  const [topComments, setTopComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [replyingTo, setReplyingTo] = useState(null);
  const [isAddingComment, setIsAddingComment] = useState(false);
  const [activeCategory, setActiveCategory] = useState(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [sharedItem, setSharedItem] = useState(null);
  const [currentSport, setCurrentSport] = useState(null);
  const [isCommentsLoading, setIsCommentsLoading] = useState(true);
  const [isSavedLoading, setIsSavedLoading] = useState(false);

  const [searchParams] = useSearchParams();
  const savedUser = searchParams.get("saved_user");
  const isSavedMode = Boolean(savedUser);

  // ** Redux ---
  const dispatch = useDispatch();
  const { bgColor, textColor } = useSelector((state) => state.theme);
  const { token } = useSelector((state) => state.auth);
  const { user } = useSelector((state) => state.user);
  const {
    categories,
    isFetching,
    isSportsFetching,
    isSearching,
  } = useSelector((state) => state.sportsandsports);

  const filteredSearchItems = useMemo(
    () => filterSearchByCategory(sports, searchQuery, activeCategory),
    [sports, searchQuery, activeCategory?.id, activeCategory?.name]
  );

  const groupedSearchItems = useMemo(
    () => groupSearchResultsBySubcategory(filteredSearchItems, searchQuery, "sports"),
    [filteredSearchItems, searchQuery]
  );

  const searchMainCategories = useMemo(
    () => buildSearchMainCategories(sports, searchQuery),
    [sports, searchQuery]
  );

  // ** Methods ---
  const onSearch = useCallback((value) => setSearchQuery(value || ""), []);

  const categoriesRef = React.useRef(null);

  const scrollCategories = (dir = "right") => {
    const el = categoriesRef.current;
    if (!el) return;
    const distance = el.clientWidth ? Math.floor(el.clientWidth * 0.6) : 300;
    el.scrollBy({ left: dir === "right" ? distance : -distance, behavior: "smooth" });
  };

  // ** Hooks ---

  useEffect(() => {
    dispatch(getSportsAndSportsCategories({ token }))
      .unwrap()
      .then((data) => {
        const list = Array.isArray(data?.AllCategories)
          ? [...data.AllCategories].sort((a, b) => (a.index ?? 1000) - (b.index ?? 1000))
          : [];
        if (list.length > 0) {
          setActiveCategory(list[0]);
        }
      })
      .catch((error) => {
        console.error(error);
      });
  }, []);


  useEffect(() => {
    if (isSavedMode) return;
    if (!(searchQuery?.trim()?.length > 0)) return;

    const timeout = setTimeout(() => {
      dispatch(searchSportsAndSports({ token, searchQuery, userId: user?.id }))
        .unwrap()
        .then((data) => {
          const items = normalizeSearchItems(data?.sports || data?.Sports || data?.data || []);
          setSports(items);
          setHasFetched(true);
          // likes, is_liked, is_saved already included in API response — no separate fetch needed
        })
        .catch((error) => {
          console.error(error);
          setSports([]);
          setHasFetched(true);
        });
    }, 300);

    return () => clearTimeout(timeout);
  }, [searchQuery, reload, user?.id, token, isSavedMode, dispatch]);

  useEffect(() => {
    if (isSavedMode) return;
    if (searchQuery?.trim()?.length > 0) return;
    if (!activeCategory) return;

    const timeout = setTimeout(() => {
      dispatch(getSportsAndSportsByCategory({ token, id: activeCategory?.id, userId: user?.id }))
        .unwrap()
        .then((data) => {
          const items = data?.data || [];
          setSports(items);
          // likes, is_liked, is_saved already included in API response — no separate fetch needed
        })
        .catch((error) => {
          console.error(error);
        })
        .finally(() => {
          setHasFetched(true);
        });
    }, RESTORE_DEFAULT_DELAY_MS);

    return () => clearTimeout(timeout);
  }, [activeCategory, reload, searchQuery, user?.id, token, isSavedMode, dispatch]);

  // When in saved mode, fetch saved items
  useEffect(() => {
    if (!isSavedMode || !savedUser) return;
    if (!token) return;

    const fetchSaved = async () => {
      setIsSavedLoading(true);
      try {
        const { data } = await client.get(`/save`, {
          headers: { Authorization: `Bearer ${token}` },
          params: { user_id: savedUser, module: "sports" },
        });

        const groups = (data?.data || []).map((sub) => {
          const itemsList = sub.Sport_result?.Sports || sub.data || sub.items || [];
          const filtered = (itemsList || []).filter((it) => !(it?.is_top || it?.top_id || it?.banner || it?.is_banner));
          return {
            sub_category_id: sub.sub_category_id || sub.id || sub.main_category_id,
            sub_category_name: sub.sub_category_name || sub.name || sub.title || "",
            Sport_result: { Sports: filtered },
          };
        }).filter((g) => !/top|banner/i.test(String(g.sub_category_name || '')));

        setSports(groups);
      } catch (err) {
        console.error("SportsAndSports: Failed to fetch saved items:", err);
        setSports([]);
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

  const [activeTopIndex, setActiveTopIndex] = useState(0);

  // Top posts of this module (max 3, set by admins). One endpoint for every module.
  const { slides: topSlides, loading: isTopSportsFetching } = useTopEntries(TOP_MODULES.SPORTS, {
    enabled: !isSavedMode,
    reloadKey: reload,
  });
  const effectiveTopSports = topSlides.length > 0 ? topSlides : null;

  const activeTopSport = useMemo(() => {
    if (!effectiveTopSports) return null;
    if (Array.isArray(effectiveTopSports)) {
      return effectiveTopSports[activeTopIndex] || effectiveTopSports[0] || null;
    }
    return effectiveTopSports;
  }, [effectiveTopSports, activeTopIndex]);

  // Fetch likes and comments for top sports
  useEffect(() => {
    const fetchTopStats = async () => {
      const id = activeTopSport?.sports_id || activeTopSport?.sport_id || activeTopSport?.id;
      if (!id) return;

      try {
        // Fetch likes
        const likesResponse = await dispatch(getSportsAndSportsLikes({ token, id })).unwrap();
        setTopLikes(likesResponse?.likes || 0);
        const userHasLiked = Array.isArray(likesResponse?.allLikes) && likesResponse.allLikes.some((l) => l.user_id === user?.id);
        setTopIsLiked(userHasLiked);

        // Fetch comments
        setIsCommentsLoading(true);
        const commentsResponse = await dispatch(getSportsAndSportsComments({ token, id })).unwrap();
        setTopCommentsCount(commentsResponse?.totalComments || 0);
        setTopComments(commentsResponse?.AllComments || commentsResponse?.comments || []);
      } catch (error) {
        console.error("Error fetching sports stats:", error);
      } finally {
        setIsCommentsLoading(false);
      }
    };

    fetchTopStats();
  }, [activeTopSport?.sports_id, activeTopSport?.sport_id, activeTopSport?.id, dispatch, token, user?.id]);

  // helper to refresh top stats (likes/comments) - can be called after modal actions
  const refreshTopStats = async () => {
    try {
      const id = activeTopSport?.sports_id || activeTopSport?.sport_id || activeTopSport?.id;
      if (!id) return;

      const likesResponse = await dispatch(getSportsAndSportsLikes({ token, id })).unwrap();
      setTopLikes(likesResponse?.likes || 0);
      const userHasLiked = Array.isArray(likesResponse?.allLikes) && likesResponse.allLikes.some((l) => l.user_id === user?.id);
      setTopIsLiked(userHasLiked);

      setIsCommentsLoading(true);
      const commentsResponse = await dispatch(getSportsAndSportsComments({ token, id })).unwrap();
      setTopCommentsCount(commentsResponse?.totalComments || 0);
      setTopComments(commentsResponse?.AllComments || commentsResponse?.comments || []);
    } catch (err) {
      console.error('Error refreshing top stats:', err);
    } finally {
      setIsCommentsLoading(false);
    }
  };

  const handleAddComment = async () => {

    if (!commentText.trim()) {
      Toast("error", "Please enter a comment");
      return;
    }

    if (!activeTopSport) {
      Toast("error", "No sports post loaded.");
      return;
    }

    const id = activeTopSport?.sports_id || activeTopSport?.sport_id || activeTopSport?.id;

    if (!id) {
      console.error('❌ SportsAndSports: ID not found', activeTopSport);
      return;
    }

    if (isAddingComment) return;

    setIsAddingComment(true);
    const currentComment = commentText;
    setCommentText("");
    setReplyingTo(null);

    setTimeout(async () => {
      try {
        const payload = {
          comment: currentComment.trim(),
          sport_id: id,
          user_id: user?.id,
          parent_comment_id: replyingTo ? replyingTo.id : null,
    };

        const response = await dispatch(
          addCommentOnSportsAndSports({ token, payload })
        ).unwrap();

        // Refresh comments
        const commentsResponse = await dispatch(
          getSportsAndSportsComments({ token, id })
        ).unwrap();
        const all = commentsResponse?.AllComments || commentsResponse?.AllComents || commentsResponse?.comments || commentsResponse?.Comments || [];
        setTopCommentsCount(commentsResponse?.totalComments ?? commentsResponse?.total_comments ?? all.length);
        setTopComments(Array.isArray(all) ? all : []);

        // Fire notification
        const receiverId = activeTopSport?.user_id || activeTopSport?.userid;
        if (receiverId && receiverId !== user?.id) {
          dispatch(createNotification({
            token,
            payload: {
              sender_id: user?.id,
              receiver_id: receiverId,
              type: 1,
              moduletype: NOTIFICATION_MODULES.SPORTS,
              item_id: id,
              title: "New Comment",
              content: `${user?.name || user?.username || "Someone"} commented on your sports post`,
            },
          }));
        }
      } catch (error) {
        console.error('Error adding comment:', error);
        setCommentText(currentComment);
      } finally {
        setIsAddingComment(false);
      }
    }, 0);
  };

  const handleEmojiSelect = (emoji) => {
    setCommentText((prev) => prev + emoji);
  };

  // Handle like/unlike for top sports
  const handleLike = async (e) => {
    e.stopPropagation();
    const id = activeTopSport?.sports_id || activeTopSport?.sport_id || activeTopSport?.id;
    if (!id) return;

    // Optimistic update
    const previousIsLiked = topIsLiked;
    const previousLikes = topLikes;

    setTopIsLiked(!topIsLiked);
    setTopLikes(topIsLiked ? topLikes - 1 : topLikes + 1);

    try {
      const payload = {
        user_id: user?.id,
        sport_id: id,
      };


      await dispatch(
        likeUnlikeSportsAndSports({ payload, token })
      ).unwrap();

      // Refresh like data from server
      const likesData = await dispatch(
        getSportsAndSportsLikes({ token, id })
      ).unwrap();

      setTopLikes(likesData?.likes || 0);

      const userHasLiked = Array.isArray(likesData?.allLikes) &&
        likesData.allLikes.some((like) => like.user_id === user?.id);
      setTopIsLiked(userHasLiked);

      // Fire notification only when it was a new like (not an unlike)
      if (!previousIsLiked) {
        const receiverId = activeTopSport?.user_id || activeTopSport?.userid;
        if (receiverId && receiverId !== user?.id) {
          dispatch(createNotification({
            token,
            payload: {
              sender_id: user?.id,
              receiver_id: receiverId,
              type: 1,
              moduletype: NOTIFICATION_MODULES.SPORTS,
              item_id: id,
              title: "New Like",
              content: `${user?.name || user?.username || "Someone"} liked your sports post`,
            },
          }));
        }
      }
    } catch (error) {
      console.error('Error liking/unliking sports:', error);
      // Revert optimistic update
      setTopIsLiked(previousIsLiked);
      setTopLikes(previousLikes);
    }
  };

  const handleGridLike = async (item, e) => {
    e?.stopPropagation?.();
    if (!token) return;

    const id = item?.sports_id || item?.sport_id || item?.id;
    if (!id) return;

    // Optimistic Update
    setSports((prevSports) => {
      if (searchQuery?.trim()?.length > 0) {
        // Search results: flat array
        return (prevSports || []).map((s) => {
          if ((s.sports_id || s.sport_id || s.id) === id) {
            const isLiked = !Boolean(s.is_liked || s.liked);
            const likesCount = (s.total_likes ?? s.likes ?? s.likes_count ?? 0) + (isLiked ? 1 : -1);
            return {
              ...s,
              is_liked: isLiked,
              liked: isLiked,
              total_likes: Math.max(0, likesCount),
              likes: Math.max(0, likesCount),
              likes_count: Math.max(0, likesCount),
            };
          }
          return s;
        });
      } else {
        // Categorized: groups
        return (prevSports || []).map((group) => ({
          ...group,
          Sport_result: {
            ...group.Sport_result,
            Sports: (group.Sport_result?.Sports || []).map((s) => {
              if ((s.sports_id || s.sport_id || s.id) === id) {
                const isLiked = !Boolean(s.is_liked || s.liked);
                const likesCount = (s.total_likes ?? s.likes ?? s.likes_count ?? 0) + (isLiked ? 1 : -1);
                return {
                  ...s,
                  is_liked: isLiked,
                  liked: isLiked,
                  total_likes: Math.max(0, likesCount),
                  likes: Math.max(0, likesCount),
                  likes_count: Math.max(0, likesCount),
                };
              }
              return s;
            }),
          },
        }));
      }
    });

    try {
      const payload = {
        user_id: user?.id,
        sport_id: id,
      };

      await dispatch(likeUnlikeSportsAndSports({ payload, token })).unwrap();

      // Fire notification only when it was a new like (not an unlike)
      const wasLiked = Boolean(item?.is_liked || item?.liked);
      if (!wasLiked) {
        const receiverId = item?.user_id || item?.userid;
        if (receiverId && receiverId !== user?.id) {
          dispatch(createNotification({
            token,
            payload: {
              sender_id: user?.id,
              receiver_id: receiverId,
              type: 1,
              moduletype: NOTIFICATION_MODULES.SPORTS,
              item_id: id,
              title: "New Like",
              content: `${user?.name || user?.username || "Someone"} liked your sports post`,
            },
          }));
        }
      }
    } catch (error) {
      console.error("Error liking sports grid item:", error);
    }
  };

  const fetchLikesForItems = async (items, isGrouped) => {
    if (!token) return;
    const fetchQueue = [];
    if (isGrouped) {
      items.forEach((group, gIdx) => {
        (group?.Sport_result?.Sports || []).forEach((item, iIdx) => {
          const id = item.sports_id || item.sport_id || item.id;
          if (id) fetchQueue.push({ id, gIdx, iIdx });
        });
      });
    } else {
      items.forEach((item, idx) => {
        const id = item.sports_id || item.sport_id || item.id;
        if (id) fetchQueue.push({ id, idx });
      });
    }

    if (fetchQueue.length === 0) return;

    // Optimized API fetch using Promise.allSettled
    const results = await Promise.allSettled(
      fetchQueue.map(async (req) => {
        const res = await dispatch(getSportsAndSportsLikes({ token, id: req.id })).unwrap();
        const userLiked = Array.isArray(res?.allLikes) && res.allLikes.some((l) => l?.user_id === user?.id);
        return { ...req, count: res?.likes || 0, is_liked: !!userLiked };
      })
    );

    // Update state seamlessly and deeply
    setSports((prev) => {
      const next = JSON.parse(JSON.stringify(prev || []));
      results.forEach((r) => {
        if (r.status === "fulfilled") {
          const { gIdx, iIdx, idx, count, is_liked } = r.value;
          if (isGrouped) {
            if (next[gIdx]?.Sport_result?.Sports?.[iIdx]) {
              next[gIdx].Sport_result.Sports[iIdx].total_likes = count;
              next[gIdx].Sport_result.Sports[iIdx].is_liked = is_liked;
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

  const handleShare = (item, e) => {
    e?.stopPropagation?.();
    setSharedItem(item);
    setShowShareModal(true);
  };

  return (
    <Fragment>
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
                  <BreadCrumb items={[{ label: t("sportsAndSports") }]} />
                </div>
              </div>
            ) : (
              <BreadCrumb items={[{ label: t("sportsAndSports") }]} />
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
                .map((category) => (
                <CategoryMain
                  key={category.id}
                  title={currentLanguage === "fr" ? category?.french_name || category?.name : category?.name}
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
      {/* Top Sports */}
      {/* COMMENTED OUT - Banner only shows in dashboard
      {!isDashboard && !isSavedMode && (
        <div className="">
          <ModuleBanner moduleName="sports_category" />
        </div>
      )}
      */}
      {!isSavedMode && (
        <MainModuleContainer title={""} icon={null}>
          <div className="flex items-center mt-1 w-full">
          {isTopSportsFetching ? (
            <Spinner />
          ) : effectiveTopSports ? (
              <TopRecord moduleKey={TOP_MODULES.SPORTS} categoryId={activeCategory?.id}
                video={effectiveTopSports}
                onSlideChange={(idx) => setActiveTopIndex(idx)}
                showPlayIcon={
                  activeTopSport?.type === "video" ||
                  Boolean(activeTopSport?.video || activeTopSport?.videoUrl || activeTopSport?.file || activeTopSport?.link)
                }
                textColor={textColor}
                bgColor={bgColor}
                moduleType={NOTIFICATION_MODULES.SPORTS}
                onOpen={(v) => {
                  const item = v || activeTopSport;
                  const id = item?.sports_id || item?.sport_id || item?.id;
                  navigate(`/post/sports-&-sports/${id}`, { state: { item: item } });
                }}
                onLike={(e) => { e.stopPropagation(); handleLike(e); }}
                onShare={(v) => handleShare(v || activeTopSport)}
                onCommentsClick={() => { try { const id = activeTopSport?.sports_id || activeTopSport?.sport_id || activeTopSport?.id; navigate(`/post/sports-&-sports/${id}`, { state: { item: activeTopSport } }); } catch (e) { } }}
                likes={topLikes}
                isLiked={topIsLiked}
                commentsCount={topCommentsCount}
                compact
                onProfileClick={(targetUser, extraState) => {
                  handleProfileNavigation(targetUser || activeTopSport, activeTopSport, location, navigate, extraState);
                }}
              >
                <div className="flex flex-col gap-3 overflow-y-auto" style={{ maxHeight: '300px' }}>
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
                    placeholder={replyingTo ? `Replying to @${replyingTo.username || replyingTo.user_name || 'comment'}...` : (t("writeComment") || t("addComment") || "Write a comment...")}
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    onSubmit={handleAddComment}
                    onEmojiSelect={handleEmojiSelect}
                    isActive={commentText.trim().length > 0}
                    className="w-full"
                  />
                </div>
              </TopRecord>
            ) : !effectiveTopSports && !isTopSportsFetching ? (
              <div className="flex justify-center text-gray-400">{t("noTopSportsFound")}</div>
            ) : null}
          </div>
        </MainModuleContainer>
      )}
      {/* Sub Categories and their Pic */}
      {searchQuery?.trim()?.length > 0 ? (
        <div className="mt-0">
          {(isSavedMode ? isSavedLoading : isSearching) ? (
            <Spinner />
          ) : sports?.length > 0 && groupedSearchItems.length > 0 ? (
            <SubcategoryGrid
              groups={groupedSearchItems}
              currentLanguage={currentLanguage}
              itemsAccessor={(g) => g?.Sport_result?.Sports || []}
              renderItem={(pic) => (
                <GridItemWithProfile categoryId={activeCategory?.id}
                  key={pic?.sports_id || pic?.sport_id || pic?.id}
                  item={pic}
                  moduleType={NOTIFICATION_MODULES.SPORTS}
                  onLike={handleGridLike}
                  onShare={handleShare}
                  onClick={() => {
                    const id = pic?.sports_id || pic?.sport_id || pic?.id;
                    navigate(`/post/sports-&-sports/${id}`, { state: { item: pic } });
                  }}
                />
              )}
            />
          ) : sports?.length === 0 && !isSearching && hasFetched ? (
            <div className="flex justify-center text-gray-400">No Data Found</div>
          ) : sports?.length === 0 && !isSearching && !hasFetched ? (
            <Spinner />
          ) : null}
        </div>
      ) : (
        <div className={`mt-0 transition-opacity duration-200 ${(isSavedMode ? isSavedLoading : isSportsFetching) ? "opacity-75" : "opacity-100"}`}>
          {sports?.length > 0 ? (
            <SubcategoryGrid
              groups={sports}
              currentLanguage={currentLanguage}
              itemsAccessor={(g) => g?.Sport_result?.Sports || []}
              renderItem={(pic) => (
                <GridItemWithProfile categoryId={activeCategory?.id}
                  key={pic?.sports_id}
                  item={pic}
                  moduleType={NOTIFICATION_MODULES.SPORTS}
                  onLike={handleGridLike}
                  onShare={handleShare}
                  onClick={() => {
                    const id = pic?.sports_id || pic?.sport_id || pic?.id;
                    navigate(`/post/sports-&-sports/${id}`, { state: { item: pic } });
                  }}
                />
              )}
            />
          ) : (isSavedMode ? isSavedLoading : isSportsFetching) ? (
            <Spinner />
          ) : sports?.length === 0 && !isSportsFetching && hasFetched ? (
            <div className="flex justify-center text-gray-400">No Data Found</div>
          ) : sports?.length === 0 && !isSportsFetching && !hasFetched ? (
            <Spinner />
          ) : null}
        </div>
      )}
      {/* //** Modals  */}{" "}
      <AddModal
        isOpen={addModal}
        onClose={() => setAddModal(false)}
        title={t("addSportsModalTitle")}
        legacy={true}
        isLoading={isModalLoading}
      >
        <AddSports
          setAddModal={setAddModal}
          dispatch={dispatch}
          setReload={setReload}
          categoryId={activeCategory?.id}
          setIsLoading={setIsModalLoading}
        />
      </AddModal>
      {/* //**  Image Modal  */}
      <SportsPreviewer
        image={currentSport}
        isOpen={sportModal}
        onClose={() => {
          setSportModal(false);
          // refresh parent stats when previewer closes so main page reflects changes
          refreshTopStats();
        }}
        title={t("sportsPreviewerTitle")}
      />

      {showShareModal && (
        <ShareModal
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
          onSuccess={() => setReload((r) => !r)}
          item={sharedItem}
          moduleType={NOTIFICATION_MODULES.SPORTS}
          categoryId={activeCategory?.id}
        />
      )}

    </Fragment>
  );
};

export default SportsAndSports;
