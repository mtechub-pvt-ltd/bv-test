import React, { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import BreadCrumb from "../../components/breadcrumb";
import { FaPlus, FaArrowLeft } from "react-icons/fa";
import { FaCopy } from "react-icons/fa6";
import { copyLink } from "../../utils/copyLink";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import Header from "../../components/header";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "../../utils/useTranslation";
import { useTopEntries } from "../../hooks/useTopEntries";
import { TOP_MODULES } from "../../utils/topEntries";
import { useNavigate, useSearchParams } from "react-router-dom";
import { client } from "../../configs/client";

import GridItemWithProfile from "../../components/card/GridItemWithProfile";
import CardsGrid from "../../components/cards/CardsGrid";
import { Spinner } from "../../components/theme/Loader";
import AddModal from "../../components/modal/AddModal";
import ProfileCard from "../../components/card/ProfileCard";
import ShareModal from "../../components/modal/ShareModal";
import { FaRegHeart, FaMessage, FaHeart } from "react-icons/fa6";
import { IoSend } from "react-icons/io5";
import MainModuleContainer from "../../components/ui/MainModuleContainer";
import CategoryMain from "../../components/ui/CategoryMain";
import CategorySub from "../../components/ui/CategorySub";
import SubcategoryGrid from "../../components/ui/SubcategoryGrid";
import ModuleBanner from "../../components/ui/ModuleBanner";
import CommentList from "../../components/ui/CommentList";
import EmojiInput from "../../components/ui/EmojiInput";
import { createNotification } from "../../app/features/notification";
import { NOTIFICATION_MODULES } from "../../app/features/user/global";
import ItemStats from "../../components/ui/ItemStats";
import TopRecord from "../../components/ui/TopRecord";
import { handleProfileNavigation } from "../../utils/profileNavigation";

import {
  getOnNewsByCategory,
  getOnNewsCategories,
  getOnNewsLikes,
  getOnNewsComments,
  addCommentOnOnNews,
  searchOnNews,
  likeUnlikeOnNews,
} from "../../app/features/onnews";
import { AddNews, NewsPreviewer } from "../../services/news";
import { useReloadAfterShare } from "../../utils/hooks/useReloadAfterShare";
import {
  buildSearchMainCategories,
  categoryTabExists,
  filterSearchByCategory,
  groupSearchResultsBySubcategory,
  normalizeSearchItems,
} from "../../utils/moduleSearchHelpers";

const OnNews = ({ isDashboard = false }) => {
  const RESTORE_DEFAULT_DELAY_MS = 0; // likes/is_saved already included in API response — no delay needed
  const [searchQuery, setSearchQuery] = useState("");
  const [addModal, setAddModal] = useState(false);
  const [newsModal, setNewsModal] = useState(false);
  const [reload, setReload] = useState(false);
  useReloadAfterShare(setReload);
  const [isModalLoading, setIsModalLoading] = useState(false);
  const [news, setNews] = useState([]);
  const [hasFetched, setHasFetched] = useState(false);
  const [topLikes, setTopLikes] = useState(0);
  const [topIsLiked, setTopIsLiked] = useState(false);
  const [topCommentsCount, setTopCommentsCount] = useState(0);
  const [topComments, setTopComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [replyingTo, setReplyingTo] = useState(null);
  const [activeCategory, setActiveCategory] = useState(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [sharedItem, setSharedItem] = useState(null);
  const [currentNews, setCurrentNews] = useState(null);
  const [isCommentsLoading, setIsCommentsLoading] = useState(true);

  // ** Translation Hook **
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
    isNewsFetching,
    isSearching,
  } = useSelector((state) => state.onnews);

  const filteredSearchItems = useMemo(
    () => filterSearchByCategory(news, searchQuery, activeCategory),
    [news, searchQuery, activeCategory?.id, activeCategory?.name]
  );

  const groupedSearchItems = useMemo(
    () => groupSearchResultsBySubcategory(filteredSearchItems, searchQuery, "news"),
    [filteredSearchItems, searchQuery]
  );

  const searchMainCategories = useMemo(
    () => buildSearchMainCategories(news, searchQuery),
    [news, searchQuery]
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

  const [activeTopIndex, setActiveTopIndex] = useState(0);

  // Top posts of this module (max 3, set by admins). One endpoint for every module.
  const { slides: topSlides, loading: isTopNewsFetching } = useTopEntries(TOP_MODULES.ON_NEWS, {
    enabled: !isSavedMode,
    reloadKey: reload,
  });
  const effectiveTopNews = topSlides.length > 0 ? topSlides : null;

  const activeTopNews = useMemo(() => {
    if (Array.isArray(effectiveTopNews)) {
      return effectiveTopNews[activeTopIndex] || effectiveTopNews[0] || null;
    }
    return effectiveTopNews;
  }, [effectiveTopNews, activeTopIndex]);

  // ** Hooks ---

  useEffect(() => {
    dispatch(getOnNewsCategories({ token }))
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



  // When in saved mode, fetch saved items for the provided user and render them
  useEffect(() => {
    if (!isSavedMode || !savedUser) return;
    if (!token) return;

    const fetchSaved = async () => {
      try {
        const { data } = await client.get(`/save`, {
          headers: { Authorization: `Bearer ${token}` },
          params: { user_id: savedUser, module: 'on_news' },
        });

        const groups = (data?.data || []).map((sub) => {
          const items = sub.news_result?.News || sub.data || sub.items || [];
          const filtered = (items || []).filter((n) => !(n?.is_top || n?.top_news || n?.banner || n?.is_banner || n?.top_id));
          return {
            sub_category_id: sub.sub_category_id || sub.id || sub.main_category_id,
            sub_category_name: sub.sub_category_name || sub.name || sub.title || "",
            news_result: { News: filtered },
          };
        }).filter((g) => !/top|banner/i.test(String(g.sub_category_name || '')));

        setNews(groups);
        fetchLikesForItems(groups, true);
      } catch (err) {
        console.error('OnNews: Failed to fetch saved items:', err);
        setNews([]);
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

  useEffect(() => {
    if (isSavedMode) return;
    if (!(searchQuery?.trim()?.length > 0)) return;

    const timeout = setTimeout(() => {
      dispatch(searchOnNews({ token, searchQuery, userId: user?.id }))
        .unwrap()
        .then((data) => {
          const items = normalizeSearchItems(data?.news || data?.News || data?.data || []);
          setNews(items);
          setHasFetched(true);
          // likes, is_liked, is_saved already included in API response — no separate fetch needed
        })
        .catch((error) => {
          console.error(error);
          setNews([]);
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
      dispatch(getOnNewsByCategory({ token, id: activeCategory?.id, userId: user?.id }))
        .unwrap()
        .then((data) => {
          const items = data?.data || [];
          setNews(items);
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

  const handleAddComment = async () => {
    const id = activeTopNews?.news_id || activeTopNews?.id;

    if (!commentText.trim() || !id) {
      return;
    }


    const payload = {
      comment: commentText.trim(),
      NEWS_id: id,
      user_id: user?.id,
      parent_comment_id: replyingTo ? replyingTo.id : null,
    };


    try {
      const result = await dispatch(
        addCommentOnOnNews({ token, payload })
      ).unwrap();


      // Clear input
      setCommentText("");
    setReplyingTo(null);

      // Refresh comments
      const commentsResponse = await dispatch(
        getOnNewsComments({ token, id })
      ).unwrap();
      const all = commentsResponse?.AllComments || commentsResponse?.AllComents || commentsResponse?.Comments || commentsResponse?.comments || [];
      setTopCommentsCount(commentsResponse?.count || commentsResponse?.totalComments || commentsResponse?.total_comments || all.length);
      setTopComments(Array.isArray(all) ? all : []);

      // Fire notification
      const receiverId = activeTopNews?.user_id || activeTopNews?.userid;
    } catch (error) {
      console.error('❌ OnNews: Error adding comment:', error);
    }
  };

  const handleEmojiSelect = (emoji) => {
    setCommentText((prev) => prev + emoji);
  };

  // Handle like/unlike for top news
  const handleLike = async (e) => {
    e.stopPropagation();
    const id = activeTopNews?.news_id || activeTopNews?.id;
    if (!id) return;

    // Optimistic update
    const previousIsLiked = topIsLiked;
    const previousLikes = topLikes;

    setTopIsLiked(!topIsLiked);
    setTopLikes(topIsLiked ? topLikes - 1 : topLikes + 1);

    try {
      const payload = {
        user_id: user?.id,
        NEWS_id: id,
      };

      await dispatch(
        likeUnlikeOnNews({ payload, token })
      ).unwrap();

      // Refresh like data from server
      const likesData = await dispatch(
        getOnNewsLikes({ token, id })
      ).unwrap();

      setTopLikes(likesData?.totalLikes || 0);

      const userHasLiked = Array.isArray(likesData?.AllLikes) &&
        likesData.AllLikes.some((like) => like.user_id === user?.id);
      setTopIsLiked(userHasLiked);

      // Fire notification only when it was a new like (not an unlike)
      if (!previousIsLiked) {
        const receiverId = activeTopNews?.user_id || activeTopNews?.userid;
        if (receiverId && receiverId !== user?.id) {
          dispatch(createNotification({
            token,
            payload: {
              sender_id: user?.id,
              receiver_id: receiverId,
              type: 1,
              moduletype: NOTIFICATION_MODULES.NEWS,
              item_id: id,
              title: t("newLike"),
              content: `${user?.name || user?.username || t("someone")} ${t("likedYourNewsPost")}`,
            },
          }));
        }
      }
    } catch (error) {
      console.error('Error liking/unliking news:', error);
      // Revert optimistic update
      setTopIsLiked(previousIsLiked);
      setTopLikes(previousLikes);
    }
  };

  const handleGridLike = async (item, e) => {
    e?.stopPropagation?.();
    if (!token) return;

    const id = item?.news_id || item?.id;
    if (!id) return;

    // Optimistic Update
    setNews((prevNews) => {
      if (searchQuery?.trim()?.length > 0) {
        // Search results: flat array
        return (prevNews || []).map((n) => {
          if ((n.news_id || n.id) === id) {
            const isLiked = !Boolean(n.is_liked || n.liked);
            const likesCount = (n.total_likes ?? n.likes ?? n.likes_count ?? 0) + (isLiked ? 1 : -1);
            return {
              ...n,
              is_liked: isLiked,
              liked: isLiked,
              total_likes: Math.max(0, likesCount),
              likes: Math.max(0, likesCount),
              likes_count: Math.max(0, likesCount),
            };
          }
          return n;
        });
      } else {
        // Categorized: groups
        return (prevNews || []).map((group) => ({
          ...group,
          news_result: {
            ...group.news_result,
            News: (group.news_result?.News || []).map((n) => {
              if ((n.news_id || n.id) === id) {
                const isLiked = !Boolean(n.is_liked || n.liked);
                const likesCount = (n.total_likes ?? n.likes ?? n.likes_count ?? 0) + (isLiked ? 1 : -1);
                return {
                  ...n,
                  is_liked: isLiked,
                  liked: isLiked,
                  total_likes: Math.max(0, likesCount),
                  likes: Math.max(0, likesCount),
                  likes_count: Math.max(0, likesCount),
                };
              }
              return n;
            }),
          },
        }));
      }
    });

    try {
      const payload = {
        user_id: user?.id,
        NEWS_id: id,
      };

      await dispatch(likeUnlikeOnNews({ payload, token })).unwrap();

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
              moduletype: NOTIFICATION_MODULES.NEWS,
              item_id: id,
              title: t("newLike"),
              content: `${user?.name || user?.username || t("someone")} ${t("likedYourNewsPost")}`,
            },
          }));
        }
      }
    } catch (error) {
      console.error("Error liking on-news grid item:", error);
    }
  };

  const fetchLikesForItems = async (items, isGrouped) => {
    if (!token) return;
    const fetchQueue = [];
    if (isGrouped) {
      items.forEach((group, gIdx) => {
        (group?.news_result?.News || []).forEach((item, iIdx) => {
          const id = item.news_id || item.id;
          if (id) fetchQueue.push({ id, gIdx, iIdx });
        });
      });
    } else {
      items.forEach((item, idx) => {
        const id = item.news_id || item.id;
        if (id) fetchQueue.push({ id, idx });
      });
    }

    if (fetchQueue.length === 0) return;

    // Optimized API fetch using Promise.allSettled
    const results = await Promise.allSettled(
      fetchQueue.map(async (req) => {
        const res = await dispatch(getOnNewsLikes({ token, id: req.id })).unwrap();
        const userLiked = Array.isArray(res?.AllLikes) && res.AllLikes.some((l) => l?.user_id === user?.id);
        return { ...req, count: res?.totalLikes || 0, is_liked: !!userLiked };
      })
    );

    // Update state seamlessly and deeply
    setNews((prev) => {
      const next = JSON.parse(JSON.stringify(prev || []));
      results.forEach((r) => {
        if (r.status === "fulfilled") {
          const { gIdx, iIdx, idx, count, is_liked } = r.value;
          if (isGrouped) {
            if (next[gIdx]?.news_result?.News?.[iIdx]) {
              next[gIdx].news_result.News[iIdx].total_likes = count;
              next[gIdx].news_result.News[iIdx].is_liked = is_liked;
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

  // ** Handlers ---
  const handleCategorySelect = (category) => {
    setActiveCategory(category);
  };

  const handleShare = (video) => {
    setSharedItem(video);
    setShowShareModal(true);
  };

  // Fetch likes and comments for top news
  const refreshTopStats = useCallback(async () => {
    const id = activeTopNews?.news_id || activeTopNews?.id;
    if (!id) {
      return;
    }

    try {
      // Fetch likes
      const likesResponse = await dispatch(
        getOnNewsLikes({ token, id })
      ).unwrap();

      setTopLikes(likesResponse?.totalLikes || 0);

      const userHasLiked = Array.isArray(likesResponse?.AllLikes) &&
        likesResponse.AllLikes.some((like) => like.user_id === user?.id);
      setTopIsLiked(userHasLiked);

      // Fetch comments
      setIsCommentsLoading(true);
      const commentsResponse = await dispatch(
        getOnNewsComments({ token, id })
      ).unwrap();
      setTopCommentsCount(commentsResponse?.count || commentsResponse?.totalComments || 0);
      setTopComments(commentsResponse?.AllComments || commentsResponse?.Comments || commentsResponse?.comments || []);
    } catch (error) {
      console.error('❌ OnNews: Error fetching stats:', error);
    } finally {
      setIsCommentsLoading(false);
    }
  }, [activeTopNews, dispatch, token, user?.id]);

  useEffect(() => {
    refreshTopStats();
  }, [refreshTopStats]);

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
                    onClick={() => savedUser ? navigate(`/profile/${savedUser}`) : navigate(-1)}
                    className="inline-flex items-center gap-2 px-3 py-2 border rounded-md bg-white hover:bg-gray-50 text-sm text-gray-700 dark:bg-dark_bg_2 dark:text-white shadow-sm"
                  >
                    <FaArrowLeft />
                    <span className="font-medium">{t('back') || 'Back'}</span>
                  </button>
                </div>
                <div>
                  <BreadCrumb items={[{ label: t("onNewsTitle") }]} />
                </div>
              </div>
            ) : (
              <BreadCrumb items={[{ label: t("onNewsTitle") }]} />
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
                  title={currentLanguage === "es" ? (category?.spanish_name || category?.name) : currentLanguage === "fr" ? (category?.french_name || category?.name) : category?.name}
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

      {/* Top News */}
      {/* COMMENTED OUT - Banner only shows in dashboard
      {!isDashboard && !isSavedMode && (
        <div className=" space-y-5">
          <ModuleBanner moduleName="news_category" />
        </div>
      )}
      */}
      {!isSavedMode && (
        <MainModuleContainer title={""} icon={null}>
          <div className="flex items-center mt-1 w-full">
          {isTopNewsFetching ? (
            <Spinner />
          ) : effectiveTopNews ? (
              <TopRecord moduleKey={TOP_MODULES.ON_NEWS} 
                video={effectiveTopNews}
                onSlideChange={(idx) => setActiveTopIndex(idx)}
                showPlayIcon={activeTopNews?.type === "video" || Boolean(activeTopNews?.video || activeTopNews?.videoUrl || activeTopNews?.file || activeTopNews?.link)}
                textColor={textColor}
                bgColor={bgColor}
                moduleType={NOTIFICATION_MODULES.NEWS}
                onOpen={(v) => { const item = v || activeTopNews; const id = item?.news_id || item?.id; navigate(`/post/on-news/${id}`, { state: { item: item } }); }}
                onLike={(e) => { e.stopPropagation(); handleLike(e); }}
                onShare={(v) => handleShare(v || activeTopNews)}
                onCommentsClick={() => { const id = activeTopNews?.news_id || activeTopNews?.id; navigate(`/post/on-news/${id}`, { state: { item: activeTopNews } }); }}
                likes={topLikes}
                isLiked={topIsLiked}
                commentsCount={topCommentsCount}
                compact
                onProfileClick={(targetUser, extraState) => {
                  handleProfileNavigation(targetUser || activeTopNews, activeTopNews, location, navigate, extraState);
                }}
              >
                <div className="space-y-3 max-h-[300px] overflow-y-auto">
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
            ) : !effectiveTopNews && !isTopNewsFetching ? (
              <div className="flex justify-center text-gray-400">
                {t("noTopNewsFound")}
              </div>
            ) : null}
            </div>
          </MainModuleContainer>
        )}

      {/* Sub Categories and their News */}
      {searchQuery?.trim()?.length > 0 ? (
        <div className="mt-0">
          {isSearching ? (
            <Spinner />
          ) : news?.length > 0 && groupedSearchItems.length > 0 ? (
            <SubcategoryGrid
              groups={groupedSearchItems}
              currentLanguage={currentLanguage}
              itemsAccessor={(g) => g?.news_result?.News || []}
              renderItem={(pic) => (
                <GridItemWithProfile
                  key={pic?.news_id || pic?.id}
                  item={pic}
                  moduleType={NOTIFICATION_MODULES.NEWS}
                  onLike={handleGridLike}
                  onShare={handleShare}
                  onClick={() => {
                    const id = pic?.news_id || pic?.id;
                    navigate(`/post/on-news/${id}`, { state: { item: pic } });
                  }}
                  categoryId={activeCategory?.id}
                />
              )}
            />
          ) : news?.length === 0 && !isSearching && hasFetched ? (
            <div className="flex justify-center text-gray-400">{t("noNewsFound")}</div>
          ) : news?.length === 0 && !isSearching && !hasFetched ? (
            <Spinner />
          ) : null}
        </div>
      ) : (
        <div className={`mt-0 transition-opacity duration-200 ${isNewsFetching ? "opacity-75" : "opacity-100"}`}>
          {news?.length > 0 ? (
            <SubcategoryGrid
              groups={news}
              currentLanguage={currentLanguage}
              itemsAccessor={(g) => g?.news_result?.News || []}
              renderItem={(pic) => (
                <GridItemWithProfile 
                  key={pic?.news_id}
                  item={pic}
                  moduleType={NOTIFICATION_MODULES.NEWS}
                  onLike={handleGridLike}
                  onShare={handleShare}
                  onClick={() => {
                    const id = pic?.news_id || pic?.id;
                    navigate(`/post/on-news/${id}`, { state: { item: pic } });
                  }}
                  categoryId={activeCategory?.id}
                />
              )}
            />
          ) : isNewsFetching ? (
            <Spinner />
          ) : news?.length === 0 && !isNewsFetching && hasFetched ? (
            <div className="flex justify-center text-gray-400">{t("noNewsFound")}</div>
          ) : news?.length === 0 && !isNewsFetching && !hasFetched ? (
            <Spinner />
          ) : null}
        </div>
      )}

      {/* //** Modals  */}
      <AddModal
        isOpen={addModal}
        onClose={() => setAddModal(false)}
        title={t("addNewsTitle")}
        legacy={true}
        isLoading={isModalLoading}
      >
        <AddNews
          setAddModal={setAddModal}
          dispatch={dispatch}
          setReload={setReload}
          categoryId={activeCategory?.id}
          setIsLoading={setIsModalLoading}
        />
      </AddModal>

      {/* //**  Image Modal  */}
      <NewsPreviewer
        image={currentNews}
        isOpen={newsModal}
        onClose={() => {
          setNewsModal(false);
          // refresh parent stats in case likes/comments changed in the modal
          refreshTopStats();
        }}
      />

      {showShareModal && (
        <ShareModal
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
          onSuccess={() => setReload((r) => !r)}
          item={sharedItem}
          moduleType={NOTIFICATION_MODULES.NEWS}
          categoryId={activeCategory?.id}
        />
      )}
    </Fragment>
  );
};

export default OnNews;
