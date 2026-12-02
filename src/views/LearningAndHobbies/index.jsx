import React, { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import BreadCrumb from "../../components/breadcrumb";
import { FaPlayCircle, FaPlus } from "react-icons/fa";
import Header from "../../components/header";
import { useDispatch, useSelector } from "react-redux";
import GridItemWithProfile from "../../components/card/GridItemWithProfile";
import { Spinner } from "../../components/theme/Loader";
import { nameElipse } from "../../utils/common/nameElipse";
import AddModal from "../../components/modal/AddModal";
import { AddTvProgmax, TvProgmaxPlayer } from "../../services/tvprogmax";
import ProfileCard from "../../components/card/ProfileCard";
import ShareModal from "../../components/modal/ShareModal";
import { useReloadAfterShare } from "../../utils/hooks/useReloadAfterShare";
import TopRecord from "../../components/ui/TopRecord";
import { handleProfileNavigation } from "../../utils/profileNavigation";
import { FaCopy } from "react-icons/fa6";
import { copyLink } from "../../utils/copyLink";
import { FaRegHeart, FaRegMessage, FaHeart } from "react-icons/fa6";
import { IoSend } from "react-icons/io5";
import MainModuleContainer from "../../components/ui/MainModuleContainer";
import CategoryMain from "../../components/ui/CategoryMain";
import CategorySub from "../../components/ui/CategorySub";
import SubcategoryGrid from "../../components/ui/SubcategoryGrid";
import ModuleBanner from "../../components/ui/ModuleBanner";
import CommentList from "../../components/ui/CommentList";
import EmojiInput from "../../components/ui/EmojiInput";
import ItemStats from "../../components/ui/ItemStats";
import { createNotification } from "../../app/features/notification";
import { NOTIFICATION_MODULES } from "../../app/features/user/global";
import {
  getLearningHobbiesByCategory,
  getLearningHobbiesCategories,
  searchLearningHobbies,
  getLearningHobbiesLikes,
  getLearningHobbiesComments,
  addCommentOnLearningHobbies,
  likeUnlikeLearningHobbies,
} from "../../app/features/learningandhobbies";
import { AddLearningHobbies } from "../../services/learninghobbies";
import { useTranslation } from "../../utils/useTranslation";
import { useTopEntries } from "../../hooks/useTopEntries";
import { TOP_MODULES } from "../../utils/topEntries";
import { useNavigate, useSearchParams } from "react-router-dom";
import { client } from "../../configs/client";
import { FaArrowLeft } from "react-icons/fa";
import {
  buildSearchMainCategories,
  categoryTabExists,
  filterSearchByCategory,
  groupSearchResultsBySubcategory,
  normalizeSearchItems,
} from "../../utils/moduleSearchHelpers";

const LearningAndHobbies = ({ isDashboard = false }) => {
  const RESTORE_DEFAULT_DELAY_MS = 0; // likes/is_saved already included in API response — no delay needed
  const [searchQuery, setSearchQuery] = useState("");

  const [addModal, setAddModal] = useState(false);
  const [isModalLoading, setIsModalLoading] = useState(false);
  const [reload, setReload] = useState(false);
  useReloadAfterShare(setReload);

  const [videos, setVideos] = useState([]);

  const [topLikes, setTopLikes] = useState(0);
  const [topIsLiked, setTopIsLiked] = useState(false);
  const [topCommentsCount, setTopCommentsCount] = useState(0);
  const [topComments, setTopComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [replyingTo, setReplyingTo] = useState(null);
  const [activeCategory, setActiveCategory] = useState(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [sharedItem, setSharedItem] = useState(null);
  const [isCommentsLoading, setIsCommentsLoading] = useState(true);
  const [isSavedLoading, setIsSavedLoading] = useState(false);

  // ** Translation Hook for Multi-language Support **
  const { t, currentLanguage } = useTranslation();
  const navigate = useNavigate();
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
    isVideoFetching,
    isSearching,
  } = useSelector((state) => state.learningandhobbies);

  const filteredSearchItems = useMemo(
    () => filterSearchByCategory(videos, searchQuery, activeCategory),
    [videos, searchQuery, activeCategory?.id, activeCategory?.name]
  );
  const groupedSearchItems = useMemo(
    () => groupSearchResultsBySubcategory(filteredSearchItems, searchQuery, "videoLower"),
    [filteredSearchItems, searchQuery]
  );
  const searchMainCategories = useMemo(
    () => buildSearchMainCategories(videos, searchQuery),
    [videos, searchQuery]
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

  useEffect(() => {
    dispatch(getLearningHobbiesCategories({ token }))
      .unwrap()
      .then((data) => {
        const list = Array.isArray(data?.AllCategories)
          ? [...data.AllCategories].sort((a, b) => (a.index ?? 1000) - (b.index ?? 1000))
          : [];
        if (list.length > 0) {
          setActiveCategory(list[0]);
        }
      })
      .catch((error) => console.error(error));
  }, []);


  useEffect(() => {
    if (!(searchQuery?.trim()?.length > 0)) return;
    if (!searchMainCategories.length) return;
    if (!categoryTabExists(searchMainCategories, activeCategory)) {
      setActiveCategory(searchMainCategories[0]);
    }
  }, [searchQuery, searchMainCategories, activeCategory?.id, activeCategory?.name]);

  useEffect(() => {
    if (isSavedMode) return;
    if (!(searchQuery?.trim()?.length > 0)) return;

    const timeout = setTimeout(() => {
      dispatch(searchLearningHobbies({ token, searchQuery, userId: user?.id }))
        .unwrap()
        .then((data) => {
          const items = normalizeSearchItems(data?.videos || data?.Videos || data?.data || []);
          setVideos(items);
          // likes, is_liked, is_saved already included in API response — no separate fetch needed
        })
        .catch(() => { });
    }, 300);

    return () => clearTimeout(timeout);
  }, [searchQuery, reload, user?.id, token, isSavedMode, dispatch]);

  useEffect(() => {
    if (isSavedMode) return;
    if (searchQuery?.trim()?.length > 0) return;
    if (!activeCategory) return;

    const timeout = setTimeout(() => {
      dispatch(getLearningHobbiesByCategory({ token, id: activeCategory?.id, userId: user?.id }))
        .unwrap()
        .then((data) => {
          const items = data?.data || [];
          setVideos(items);
          // likes, is_liked, is_saved already included in API response — no separate fetch needed
        })
        .catch(() => { });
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
          params: { user_id: savedUser, module: "learningHobbies" },
        });

        const groups = (data?.data || []).map((sub) => {
          const itemsList = sub.video_result?.videos || sub.data || sub.items || [];
          const filtered = (itemsList || []).filter((it) => !(it?.is_top || it?.top_id || it?.banner || it?.is_banner));
          return {
            sub_category_id: sub.sub_category_id || sub.id || sub.main_category_id,
            sub_category_name: sub.sub_category_name || sub.name || sub.title || "",
            video_result: { videos: filtered },
          };
        }).filter((g) => !/top|banner/i.test(String(g.sub_category_name || '')));

        setVideos(groups);
      } catch (err) {
        console.error("LearningAndHobbies: Failed to fetch saved items:", err);
        setVideos([]);
      } finally {
        setIsSavedLoading(false);
      }
    };

    fetchSaved();
  }, [isSavedMode, savedUser, token]);

  const [activeTopIndex, setActiveTopIndex] = useState(0);

  // Top posts of this module (max 3, set by admins). One endpoint for every module.
  const { slides: topSlides, loading: isTopVideoFetching } = useTopEntries(TOP_MODULES.LEARNING_HOBBIES, {
    enabled: !isSavedMode,
    reloadKey: reload,
  });
  const effectiveTopVideo = topSlides.length > 0 ? topSlides : null;

  const activeTopVideo = useMemo(() => {
    if (Array.isArray(effectiveTopVideo)) {
      return effectiveTopVideo[activeTopIndex] || effectiveTopVideo[0] || null;
    }
    return effectiveTopVideo;
  }, [effectiveTopVideo, activeTopIndex]);

  // Fetch likes and comments for top video
  useEffect(() => {
    const fetchTopStats = async () => {
      const id = activeTopVideo?.video_id || activeTopVideo?.id;
      if (!id) {
        return;
      }

      try {
        // Fetch likes
        const likesResponse = await dispatch(
          getLearningHobbiesLikes({ token, id })
        ).unwrap();
        setTopLikes(likesResponse?.likes || 0);
        const userHasLiked =
          Array.isArray(likesResponse?.allLikes) &&
          likesResponse.allLikes.some((l) => l.user_id === user?.id);
        setTopIsLiked(userHasLiked);

        // Fetch comments
        setIsCommentsLoading(true);
        const commentsResponse = await dispatch(
          getLearningHobbiesComments({ token, id })
        ).unwrap();
        const all = commentsResponse?.AllComments || commentsResponse?.AllComents || commentsResponse?.comments || commentsResponse?.Comments || [];
        setTopCommentsCount(commentsResponse?.totalComments ?? commentsResponse?.total_comments ?? all.length);
        setTopComments(Array.isArray(all) ? all : []);
      } catch (error) {
        console.error('Error fetching InterLearning stats:', error);
      } finally {
        setIsCommentsLoading(false);
      }
    };

    fetchTopStats();
  }, [activeTopVideo, dispatch, token, user?.id]);

  const handleAddComment = async () => {
    const id = activeTopVideo?.video_id || activeTopVideo?.id;
    if (!commentText.trim() || !id) {
      return;
    }

    const payload = {
      comment: commentText.trim(),
      video_id: id,
      user_id: user?.id,
      parent_comment_id: replyingTo ? replyingTo.id : null,
    };

    try {
      await dispatch(
        addCommentOnLearningHobbies({ token, payload })
      ).unwrap();

      // Clear input
      setCommentText("");
    setReplyingTo(null);

      // Refresh comments
      const commentsResponse = await dispatch(
        getLearningHobbiesComments({ token, id })
      ).unwrap();
      const all = commentsResponse?.AllComments || commentsResponse?.AllComents || commentsResponse?.comments || commentsResponse?.Comments || [];
      setTopCommentsCount(commentsResponse?.totalComments ?? commentsResponse?.total_comments ?? all.length);
      setTopComments(Array.isArray(all) ? all : []);

      // Fire notification
      const receiverId = activeTopVideo?.user_id || activeTopVideo?.userid;
      if (receiverId && receiverId !== user?.id) {
        dispatch(createNotification({
          token,
          payload: {
            sender_id: user?.id,
            receiver_id: receiverId,
            type: 1,
            moduletype: NOTIFICATION_MODULES.LEARNING_HOBBIES,
            item_id: id,
            title: "New Comment",
            content: `${user?.name || user?.username || "Someone"} commented on your InterLearning video`,
          },
        }));
      }
    } catch (error) {
      console.error('Error adding comment:', error);
    }
  };

  const handleLike = async (e) => {
    e.stopPropagation();

    const id = activeTopVideo?.video_id || activeTopVideo?.id;
    if (!id) return;

    const previousIsLiked = topIsLiked;
    const previousLikes = topLikes;

    // Optimistic update
    setTopIsLiked(!topIsLiked);
    setTopLikes(topIsLiked ? topLikes - 1 : topLikes + 1);

    try {
      const payload = {
        user_id: user?.id,
        video_id: id,
      };

      const { statusCode } = await dispatch(
        likeUnlikeLearningHobbies({ payload, token })
      ).unwrap();

      if (statusCode === 201) {
        // Refresh likes data from server
        const likesData = await dispatch(getLearningHobbiesLikes({ token, id })).unwrap();
        setTopLikes(likesData?.likes || 0);
        const userHasLiked = Array.isArray(likesData?.allLikes) &&
          likesData.allLikes.some((like) => like.user_id === user?.id);
        setTopIsLiked(userHasLiked);

        // Fire notification only when it was a new like (not an unlike)
        if (!previousIsLiked) {
          const receiverId = activeTopVideo?.user_id || activeTopVideo?.userid;
          if (receiverId && receiverId !== user?.id) {
            dispatch(createNotification({
              token,
              payload: {
                sender_id: user?.id,
                receiver_id: receiverId,
                type: 1,
                moduletype: NOTIFICATION_MODULES.LEARNING_HOBBIES,
                item_id: id,
                title: "New Like",
                content: `${user?.name || user?.username || "Someone"} liked your InterLearning video`,
              },
            }));
          }
        }
      }
    } catch (error) {
      console.error('Error liking video:', error);
      // Revert on error
      setTopIsLiked(previousIsLiked);
      setTopLikes(previousLikes);
    }
  };

  const handleGridLike = async (item, e) => {
    e?.stopPropagation?.();
    if (!token) return;

    const id = item?.video_id || item?.id;
    if (!id) return;

    // Optimistic Update
    setVideos((prevVideos) => {
      if (searchQuery?.trim()?.length > 0) {
        // Search results: flat array
        return (prevVideos || []).map((v) => {
          if ((v.video_id || v.id) === id) {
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
        // Categorized: groups
        return (prevVideos || []).map((group) => ({
          ...group,
          video_result: {
            ...group.video_result,
            videos: (group.video_result?.videos || []).map((v) => {
              if ((v.video_id || v.id) === id) {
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
        video_id: id,
      };

      const { statusCode } = await dispatch(likeUnlikeLearningHobbies({ payload, token })).unwrap();

      // Fire notification only when it was a new like (not an unlike)
      if (statusCode === 201) {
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
                moduletype: NOTIFICATION_MODULES.LEARNING_HOBBIES,
                item_id: id,
                title: "New Like",
                content: `${user?.name || user?.username || "Someone"} liked your InterLearning video`,
              },
            }));
          }
        }
      }
    } catch (err) {
      console.error("Error liking learning-and-hobbies grid item:", err);
    }
  };

  const fetchLikesForItems = async (items, isGrouped) => {
    if (!token) return;
    const fetchQueue = [];
    if (isGrouped) {
      items.forEach((group, gIdx) => {
        (group?.video_result?.videos || []).forEach((item, iIdx) => {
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
        const res = await dispatch(getLearningHobbiesLikes({ token, id: req.id })).unwrap();
        const userLiked = Array.isArray(res?.allLikes) && res.allLikes.some((l) => l?.user_id === user?.id);
        return { ...req, count: res?.likes || 0, is_liked: !!userLiked };
      })
    );

    // Update state seamlessly and deeply
    setVideos((prev) => {
      const next = JSON.parse(JSON.stringify(prev || []));
      results.forEach((r) => {
        if (r.status === "fulfilled") {
          const { gIdx, iIdx, idx, count, is_liked } = r.value;
          if (isGrouped) {
            if (next[gIdx]?.video_result?.videos?.[iIdx]) {
              next[gIdx].video_result.videos[iIdx].total_likes = count;
              next[gIdx].video_result.videos[iIdx].is_liked = is_liked;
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

  const handleEmojiSelect = (emoji) => {
    setCommentText((prev) => prev + emoji);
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
                  <BreadCrumb items={[{ label: t("learningAndHobbies") }]} />
                </div>
              </div>
            ) : (
              <BreadCrumb items={[{ label: t("learningAndHobbies") }]} />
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
      <div className="relative mb-3 flex items-center gap-5 overflow-x-auto flex-1 scrollbar-hidden">
          {isFetching ? (
            <Spinner />
          ) : (
            (searchQuery?.trim()?.length > 0 ? searchMainCategories : (categories?.AllCategories || []))
              .slice()
              .sort((a, b) => (a.index ?? 1000) - (b.index ?? 1000))
              .map((category) => (
              <CategoryMain
                key={category.id}
                title={currentLanguage === "fr" ? (category?.french_name || category?.name) : category?.name}
                selected={activeCategory?.id === category?.id}
                onClick={() => setActiveCategory(category)}
                className="min-w-fit"
              />
            ))
          )}
        </div>

      {/* Top Video */}
      {/* COMMENTED OUT - Banner only shows in dashboard
      {!isDashboard && !isSavedMode && (
        <div className="">
          <ModuleBanner moduleName="learning_hobbies_category" />
        </div>
      )}
      */}
      {!isSavedMode && (
        <div className="flex items-start mt-1 w-full">
        {isTopVideoFetching ? (
          <Spinner />
        ) : effectiveTopVideo ? (
          <MainModuleContainer>
            <TopRecord moduleKey={TOP_MODULES.LEARNING_HOBBIES} categoryId={activeCategory?.id}
              video={effectiveTopVideo}
              onSlideChange={(idx) => setActiveTopIndex(idx)}
              showPlayIcon={Boolean(activeTopVideo?.video || activeTopVideo?.videoUrl || activeTopVideo?.file || activeTopVideo?.link)}
              textColor={textColor}
              bgColor={bgColor}
              moduleType={NOTIFICATION_MODULES.LEARNING_HOBBIES}
              onOpen={(v) => {
                const item = v || activeTopVideo;
                const id = item?.video_id || item?.id;
                navigate(`/post/learning-and-hobbies/${id}`, { state: { item } });
              }}
              onLike={(e) => { e.stopPropagation(); handleLike(e); }}
              onShare={(v) => handleShare(v || activeTopVideo)}
              onCommentsClick={() => {
                const item = activeTopVideo; const id = item?.video_id || item?.id; navigate(`/post/learning-and-hobbies/${id}`, { state: { item } });
              }}
              likes={topLikes}
              isLiked={topIsLiked}
              commentsCount={topCommentsCount}
              compact
              onProfileClick={(targetUser, extraState) => {
                handleProfileNavigation(targetUser || activeTopVideo, activeTopVideo, location, navigate, extraState);
              }}
            >
              <div className="text-sm flex-1 overflow-y-auto space-y-3 max-h-[300px]">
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
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  onSubmit={handleAddComment}
                  onEmojiSelect={handleEmojiSelect}
                  isActive={commentText.trim().length > 0}
                  className="w-full"
                />
              </div>
            </TopRecord>
          </MainModuleContainer>
        ) : !effectiveTopVideo && !isTopVideoFetching ? (
          <div className="flex justify-center text-gray-400">
            {t("noTopVideoFound")}
          </div>
        ) : null}
      </div>
    )}

      {/* Videos listing */}
      <div className={`mt-0 transition-opacity duration-200 ${(isSavedMode ? isSavedLoading : isVideoFetching) ? "opacity-75" : "opacity-100"}`}>
        {videos?.length > 0 ? (
          searchQuery?.trim()?.length > 0 ? (
            groupedSearchItems.length > 0 ? (
            <SubcategoryGrid
              groups={groupedSearchItems}
              currentLanguage={currentLanguage}
              itemsAccessor={(g) => g?.video_result?.videos || []}
              renderItem={(v) => (
                <GridItemWithProfile categoryId={activeCategory?.id}
                  key={v?.video_id || v?.id}
                  item={v}
                  moduleType={NOTIFICATION_MODULES.LEARNING_HOBBIES}
                  onLike={handleGridLike}
                  onShare={handleShare}
                  onClick={() => {
                    const item = v;
                    const id = item?.video_id || item?.id;
                    navigate(`/post/learning-and-hobbies/${id}`, { state: { item } });
                  }}
                />
              )}
            />
            ) : null
          ) : (
            <SubcategoryGrid
              groups={videos}
              currentLanguage={currentLanguage}
              itemsAccessor={(g) => g?.video_result?.videos || g?.learning_hobbies_result?.videos || []}
              renderItem={(v) => (
                <GridItemWithProfile categoryId={activeCategory?.id}
                  key={v?.video_id || v?.id}
                  item={v}
                  moduleType={NOTIFICATION_MODULES.LEARNING_HOBBIES}
                  onLike={handleGridLike}
                  onShare={handleShare}
                  onClick={() => {
                    const item = v;
                    const id = item?.video_id || item?.id;
                    navigate(`/post/learning-and-hobbies/${id}`, { state: { item } });
                  }}
                />
              )}
            />
          )
        ) : (isSavedMode ? isSavedLoading : isVideoFetching) ? (
          <Spinner />
        ) : !isVideoFetching && videos?.length === 0 ? (
          <div className="flex justify-center text-gray-400">
            {t("noVideosFound")}
          </div>
        ) : null}
      </div>

      {/* //** Modals  */}

      <AddModal
        isOpen={addModal}
        onClose={() => setAddModal(false)}
        title={t("addVideo")}
        legacy={true}
        isLoading={isModalLoading}
      >
        <AddLearningHobbies
          setAddModal={setAddModal}
          dispatch={dispatch}
          setReload={setReload}
          categoryId={activeCategory?.id}
          setIsLoading={setIsModalLoading}
        />
      </AddModal>

      {/* //**  Video Modal  */}
      {/* //**  Video Modal  */}
      {/* <LearningHobbiesPlayer
        video={currentVideo}
        isOpen={videoModal}
        onClose={() => {
          setVideoModal(false);
        }}
        dispatch={dispatch}
      /> */}

      {showShareModal && (
        <ShareModal
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
          onSuccess={() => setReload((r) => !r)}
          item={sharedItem}
          moduleType={NOTIFICATION_MODULES.LEARNING_HOBBIES}
          categoryId={activeCategory?.id}
        />
      )}
    </Fragment>
  );
};

export default LearningAndHobbies;
