import React, { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import BreadCrumb from "../../components/breadcrumb";
import { FaPlus, FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { FaCopy } from "react-icons/fa6";
import { copyLink } from "../../utils/copyLink";
import Header from "../../components/header";
import { useDispatch, useSelector } from "react-redux";

import GridItemWithProfile from "../../components/card/GridItemWithProfile";
import CardsGrid from "../../components/cards/CardsGrid";
import { Spinner } from "../../components/theme/Loader";
import AddModal from "../../components/modal/AddModal";
import ShareModal from "../../components/modal/ShareModal";
import { useReloadAfterShare } from "../../utils/hooks/useReloadAfterShare";
import ProfileCard from "../../components/card/ProfileCard";
import { FaRegHeart, FaMessage, FaHeart } from "react-icons/fa6";
import ItemStats from "../../components/ui/ItemStats";
import CommentList from "../../components/ui/CommentList";
import EmojiInput from "../../components/ui/EmojiInput";
import TopRecord from "../../components/ui/TopRecord";
import { handleProfileNavigation } from "../../utils/profileNavigation";
import MainModuleContainer from "../../components/ui/MainModuleContainer";
import CategoryMain from "../../components/ui/CategoryMain";
import CategorySub from "../../components/ui/CategorySub";
import SubcategoryGrid from "../../components/ui/SubcategoryGrid";
import ModuleBanner from "../../components/ui/ModuleBanner";
import {
  getPicTourByCategory,
  getPicTourCategories,
  getPicTourLikes,
  getPicTourComments,
  addCommentOnPicTour,
  searchPicTour,
  likeUnlikePicTour,
} from "../../app/features/pictours";
import { createNotification } from "../../app/features/notification";
import { NOTIFICATION_MODULES } from "../../app/features/user/global";
import { AddPicTour, PicTourPreviewer } from "../../services/pictours";
import { useNavigate, useSearchParams } from "react-router-dom";
import { client } from "../../configs/client";
import { useTranslation } from "../../utils/useTranslation";
import { useTopEntries } from "../../hooks/useTopEntries";
import { TOP_MODULES } from "../../utils/topEntries";
import ReportItemModal from "../../components/modal/ReportItemModal";
import {
  buildSearchMainCategories,
  categoryTabExists,
  filterSearchByCategory,
  groupSearchResultsBySubcategory,
  normalizeSearchItems,
} from "../../utils/moduleSearchHelpers";

const PicTours = ({ isDashboard = false }) => {
  const RESTORE_DEFAULT_DELAY_MS = 0; // likes/is_saved already included in API response — no delay needed
  const [searchQuery, setSearchQuery] = useState("");
  const [addModal, setAddModal] = useState(false);
  const [isModalLoading, setIsModalLoading] = useState(false);
  const [picTourModal, setPicTourModal] = useState(false);
  const [reload, setReload] = useState(false);
  const [hasFetched, setHasFetched] = useState(false);
  useReloadAfterShare(setReload);
  const [picTours, setPicTours] = useState([]);
  const [topLikes, setTopLikes] = useState(0);
  const [topIsLiked, setTopIsLiked] = useState(false);
  const [topCommentsCount, setTopCommentsCount] = useState(0);
  const [topComments, setTopComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [replyingTo, setReplyingTo] = useState(null);
  const [isCommentsLoading, setIsCommentsLoading] = useState(true);
  const [isAddingComment, setIsAddingComment] = useState(false);
  const [activeCategory, setActiveCategory] = useState(null);
  const [currentPicTour, setCurrentPicTour] = useState(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [sharedItem, setSharedItem] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportedItem, setReportedItem] = useState(null);
  const [isSavedLoading, setIsSavedLoading] = useState(false);
  const navigate = useNavigate();

  const [searchParams] = useSearchParams();
  const savedUser = searchParams.get("saved_user");
  const isSavedMode = Boolean(savedUser);

  // ** Translation Hook for Multi-language Support **
  const { t, currentLanguage } = useTranslation();

  // ** Redux ---
  const dispatch = useDispatch();
  const { bgColor, textColor } = useSelector((state) => state.theme);
  const { token } = useSelector((state) => state.auth);
  const { user } = useSelector((state) => state.user);
  const {
    categories,
    isFetching,
    isPicTourFetching,
    isSearching,
  } = useSelector((state) => state.pictours);

  const filteredSearchItems = useMemo(
    () => filterSearchByCategory(picTours, searchQuery, activeCategory),
    [picTours, searchQuery, activeCategory?.id, activeCategory?.name]
  );

  const groupedSearchItems = useMemo(
    () => groupSearchResultsBySubcategory(filteredSearchItems, searchQuery, "picTour"),
    [filteredSearchItems, searchQuery]
  );

  const searchMainCategories = useMemo(
    () => buildSearchMainCategories(picTours, searchQuery),
    [picTours, searchQuery]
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
    dispatch(getPicTourCategories({ token }))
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


  // When in saved mode, fetch saved content for the provided user
  useEffect(() => {
    if (!isSavedMode || !savedUser) return;
    if (!token) return;

    const fetchSaved = async () => {
      setIsSavedLoading(true);
      try {
        const { data } = await client.get(`/save`, {
          headers: { Authorization: `Bearer ${token}` },
          params: { user_id: savedUser, module: "picTour" },
        });

        const groups = (data?.data || []).map((sub) => {
          const itemsList = sub.tour_result?.Tours || sub.pic_tour_result?.PicTours || sub.data || sub.items || [];
          const filtered = (itemsList || []).filter((it) => !(it?.is_top || it?.top_id || it?.banner || it?.is_banner));
          return {
            sub_category_id: sub.sub_category_id || sub.id || sub.main_category_id,
            sub_category_name: sub.sub_category_name || sub.name || sub.title || "",
            tour_result: { Tours: filtered },
          };
        }).filter((g) => !/top|banner/i.test(String(g.sub_category_name || '')));

        setPicTours(groups);
      } catch (err) {
        console.error("PicTours: Failed to fetch saved items:", err);
        setPicTours([]);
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
  const { slides: topSlides, loading: isTopPicTourFetching } = useTopEntries(TOP_MODULES.PIC_TOURS, {
    enabled: !isSavedMode,
    reloadKey: reload,
  });
  const effectiveTopTour = topSlides.length > 0 ? topSlides : null;

  const activeTopTour = useMemo(() => {
    if (Array.isArray(effectiveTopTour)) {
      return effectiveTopTour[activeTopIndex] || effectiveTopTour[0] || null;
    }
    return effectiveTopTour;
  }, [effectiveTopTour, activeTopIndex]);

  const activeTourId = useMemo(() => {
    return (
      activeTopTour?.tour_id ||
      activeTopTour?.pic_tour_id ||
      activeTopTour?.pic_tours_id ||
      activeTopTour?.id ||
      null
    );
  }, [activeTopTour]);

  const refreshTopStats = useCallback(async () => {
    if (!activeTourId) {
      return;
    }

    try {
      setIsCommentsLoading(true);
      const likesData = await dispatch(getPicTourLikes({ token, id: activeTourId })).unwrap();
      setTopLikes(likesData?.totalLikes || 0);
      const userHasLiked = Array.isArray(likesData?.AllLikes) && likesData.AllLikes.some((l) => l.user_id === user?.id);
      setTopIsLiked(userHasLiked);

      const commentsData = await dispatch(getPicTourComments({ token, id: activeTourId })).unwrap();
      setTopCommentsCount(commentsData?.totalComments || 0);
      setTopComments(
        commentsData?.AllComments || commentsData?.AllComents || commentsData?.Comments || commentsData?.comments || []
      );
    } catch (err) {
      console.error('❌ PicTours: Error fetching top stats', err);
    } finally {
      setIsCommentsLoading(false);
    }
  }, [activeTourId, token, dispatch, user?.id]);

  useEffect(() => {
    refreshTopStats();
  }, [refreshTopStats]);

  useEffect(() => {
    if (isSavedMode) return;
    if (!(searchQuery?.trim()?.length > 0)) return;

    const timeout = setTimeout(() => {
      dispatch(searchPicTour({ token, searchQuery, userId: user?.id }))
        .unwrap()
        .then((data) => {
          const items = normalizeSearchItems(data?.tours || data?.Tours || data?.data || []).map((tour) => ({
            ...tour,
            tour_id: tour?.pic_tour_id ?? tour?.tour_id,
          }));
          setPicTours(items);
          setHasFetched(true);
          // likes, is_liked, is_saved already included in API response — no separate fetch needed
        })
        .catch((error) => {
          console.error(error);
          setPicTours([]);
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
      dispatch(getPicTourByCategory({ token, id: activeCategory?.id, userId: user?.id }))
        .unwrap()
        .then((data) => {
          const items = data?.data || [];
          setPicTours(items);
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
    const targetId = activeTourId;
    if (!commentText.trim() || !targetId) {
      return;
    }

    try {
      const payload = {
        user_id: user?.id,
        pic_tours_id: targetId,
        comment: commentText,
        parent_comment_id: replyingTo ? replyingTo.id : null,
    };


      const { statusCode } = await dispatch(
        addCommentOnPicTour({ payload, token })
      ).unwrap();


      if (statusCode === 201) {
        setCommentText("");
    setReplyingTo(null);
        // Refresh comments
        const commentsData = await dispatch(
          getPicTourComments({ token, id: targetId })
        ).unwrap();
        const all = commentsData?.AllComments || commentsData?.AllComents || commentsData?.Comments || commentsData?.comments || [];
        setTopCommentsCount(commentsData?.totalComments ?? commentsData?.total_comments ?? (Array.isArray(all) ? all.length : 0));
        setTopComments(Array.isArray(all) ? all : []);

        // Fire notification to pic owner (skip self-notification)
        const receiverId = activeTopTour?.user_id || activeTopTour?.userid;
      }
    } catch (error) {
      console.error("❌ Error adding comment:", error);
    }
  };

  const handleLike = async (e) => {
    // Stop event from bubbling to parent (which opens the modal)
    e.stopPropagation();
    const targetId = activeTourId;
    if (!targetId) return;

    const previousIsLiked = topIsLiked;
    const previousLikes = topLikes;

    // Optimistic update using previous values
    setTopIsLiked(!previousIsLiked);
    setTopLikes(previousIsLiked ? previousLikes - 1 : previousLikes + 1);

    try {
      const payload = {
        user_id: user?.id,
        pic_tour_id: targetId,
      };

      await dispatch(likeUnlikePicTour({ payload, token })).unwrap();

      // Always refresh authoritative stats after toggling like
      await refreshTopStats();

      // Fire notification only when it was a new like (not an unlike)
      if (!previousIsLiked) {
        const receiverId = activeTopTour?.user_id || activeTopTour?.userid;
        if (receiverId && receiverId !== user?.id) {
          dispatch(createNotification({
            token,
            payload: {
              sender_id: user?.id,
              receiver_id: receiverId,
              type: 1,
              moduletype: NOTIFICATION_MODULES.PIC_TOURS,
              item_id: activeTourId,
              title: t("newLike"),
              content: `${user?.name || user?.username || t("someone")} ${t("likedYourPicTour")}`,
            },
          }));
        }
      }
    } catch (error) {
      console.error(error);
      // Revert optimistic update on error
      setTopIsLiked(previousIsLiked);
      setTopLikes(previousLikes);
    }
  };

  const handleGridLike = async (item, e) => {
    e?.stopPropagation?.();
    if (!token) return;

    const id = item?.tour_id || item?.pic_tour_id || item?.id;
    if (!id) return;

    // Optimistic Update
    setPicTours((prevTours) => {
      if (searchQuery?.trim()?.length > 0) {
        // Search results: flat array
        return (prevTours || []).map((t) => {
          if ((t.tour_id || t.pic_tour_id || t.id) === id) {
            const isLiked = !Boolean(t.is_liked || t.liked);
            const likesCount = (t.total_likes ?? t.likes ?? t.likes_count ?? 0) + (isLiked ? 1 : -1);
            return {
              ...t,
              is_liked: isLiked,
              liked: isLiked,
              total_likes: Math.max(0, likesCount),
              likes: Math.max(0, likesCount),
              likes_count: Math.max(0, likesCount),
            };
          }
          return t;
        });
      } else {
        // Categorized: groups
        return (prevTours || []).map((group) => ({
          ...group,
          tour_result: {
            ...group.tour_result,
            Tours: (group.tour_result?.Tours || []).map((t) => {
              if ((t.tour_id || t.pic_tour_id || t.id) === id) {
                const isLiked = !Boolean(t.is_liked || t.liked);
                const likesCount = (t.total_likes ?? t.likes ?? t.likes_count ?? 0) + (isLiked ? 1 : -1);
                return {
                  ...t,
                  is_liked: isLiked,
                  liked: isLiked,
                  total_likes: Math.max(0, likesCount),
                  likes: Math.max(0, likesCount),
                  likes_count: Math.max(0, likesCount),
                };
              }
              return t;
            }),
          },
        }));
      }
    });

    try {
      const payload = { user_id: user?.id, pic_tour_id: id };
      await dispatch(likeUnlikePicTour({ payload, token })).unwrap();

      // Fire notification only when it was a new like (not an unlike)
      // Note: grid item structure might have liked/is_liked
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
              moduletype: NOTIFICATION_MODULES.PIC_TOURS,
              item_id: id,
              title: t("newLike"),
              content: `${user?.name || user?.username || t("someone")} ${t("likedYourPicTour")}`,
            },
          }));
        }
      }
    } catch (err) {
      console.error("Error liking pictour grid item:", err);
    }
  };

  const fetchLikesForItems = async (items, isGrouped) => {
    if (!token) return;
    const fetchQueue = [];
    if (isGrouped) {
      items.forEach((group, gIdx) => {
        (group?.tour_result?.Tours || []).forEach((item, iIdx) => {
          const id = item.tour_id || item.pic_tour_id || item.id;
          if (id) fetchQueue.push({ id, gIdx, iIdx });
        });
      });
    } else {
      items.forEach((item, idx) => {
        const id = item.tour_id || item.pic_tour_id || item.id;
        if (id) fetchQueue.push({ id, idx });
      });
    }

    if (fetchQueue.length === 0) return;

    // Optimized API fetch using Promise.allSettled
    const results = await Promise.allSettled(
      fetchQueue.map(async (req) => {
        const res = await dispatch(getPicTourLikes({ token, id: req.id, type: 'tour' })).unwrap();
        const userLiked = Array.isArray(res?.AllLikes) && res.AllLikes.some((l) => l?.user_id === user?.id);
        return { ...req, count: res?.totalLikes || 0, is_liked: !!userLiked };
      })
    );

    // Update state seamlessly and deeply
    setPicTours((prev) => {
      const next = JSON.parse(JSON.stringify(prev || []));
      results.forEach((r) => {
        if (r.status === "fulfilled") {
          const { gIdx, iIdx, idx, count, is_liked } = r.value;
          if (isGrouped) {
            if (next[gIdx]?.tour_result?.Tours?.[iIdx]) {
              next[gIdx].tour_result.Tours[iIdx].total_likes = count;
              next[gIdx].tour_result.Tours[iIdx].is_liked = is_liked;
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
    <div className="pic-tours-view">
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
                  <BreadCrumb items={[{ label: t("picTours") }]} />
                </div>
              </div>
            ) : (
              <BreadCrumb items={[{ label: t("picTours") }]} />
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
      {/* Top PicTour*/}
      {/* COMMENTED OUT - Banner only shows in dashboard
      {!isDashboard && !isSavedMode && (
        <div className=" px-5">
          <ModuleBanner moduleName="pic_category" />
        </div>
      )}
      */}
      {!isSavedMode && (
        <MainModuleContainer title={""} icon={null}>
          <div className="flex items-center mt-1 w-full">
            {isTopPicTourFetching ? (
              <Spinner />
            ) : effectiveTopTour ? (
            <TopRecord moduleKey={TOP_MODULES.PIC_TOURS} categoryId={activeCategory?.id}
              video={effectiveTopTour}
              onSlideChange={(idx) => setActiveTopIndex(idx)}
              onOpen={(v) => {
                // navigate to post detail page for top tour
                const item = v || activeTopTour;
                const id = item?.tour_id || item?.pic_tour_id || item?.id;
                navigate(`/post/pic-tours/${id}`, { state: { item } });
              }}
              onLike={handleLike}
              onShare={(v) => handleShare(v || activeTopTour)}
              onCommentsClick={() => { }}
              likes={topLikes}
              isLiked={topIsLiked}
              commentsCount={topCommentsCount}
              moduleType={NOTIFICATION_MODULES.PIC_TOURS}
              onReport={(v) => {
                setReportedItem(v || activeTopTour);
                setShowReportModal(true);
              }}
              profileSubTitleSize={"text-sm"}
              compact
              onProfileClick={(targetUser, extraState) => {
                handleProfileNavigation(targetUser || activeTopTour, activeTopTour, location, navigate, extraState);
              }}
              mediaWidth={520}
              mediaHeight={520}
            >
              <div className="flex flex-col gap-3 overflow-y-auto" style={{ maxHeight: '420px' }}>
                <CommentList 
                  title={t("comments")} comments={topComments} 
                  limit={7} 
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
                  onEmojiSelect={(em) => setCommentText((c) => (c || "") + em)}
                  isActive={commentText.trim().length > 0}
                  className="w-full"
                />
              </div>
            </TopRecord>
          ) : !effectiveTopTour && !isFetching ? (
            <div className="flex justify-center text-gray-400">
              {t("noTopPicTourFound")}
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
          ) : picTours?.length > 0 && groupedSearchItems.length > 0 ? (
            <SubcategoryGrid
              groups={groupedSearchItems}
              isSearch={true}
              currentLanguage={currentLanguage}
              itemsAccessor={(g) => g?.tour_result?.Tours || []}
              renderItem={(pic) => (
                <GridItemWithProfile categoryId={activeCategory?.id}
                  key={pic?.tour_id || pic?.pic_tour_id || pic?.id}
                  item={pic}
                  moduleType={NOTIFICATION_MODULES.PIC_TOURS}
                  onLike={handleGridLike}
                  onShare={(v) => handleShare(v || pic)}
                  onClick={() => {
                    const id = pic?.tour_id || pic?.pic_tour_id || pic?.id;
                    navigate(`/post/pic-tours/${id}`, { state: { item: pic } });
                  }}
                />
              )}
            />
          ) : picTours?.length === 0 && !isSearching && hasFetched ? (
            <div className="flex justify-center text-gray-400">{t("noPicToursFound")}</div>
          ) : picTours?.length === 0 && !isSearching && !hasFetched ? (
            <Spinner />
          ) : null}
        </div>
      ) : (
        <div className={`mt-0 transition-opacity duration-200 ${(isSavedMode ? isSavedLoading : isPicTourFetching) ? "opacity-75" : "opacity-100"}`}>
          {picTours?.length > 0 ? (
            <SubcategoryGrid
              groups={picTours}
              currentLanguage={currentLanguage}
              itemsAccessor={(g) => g?.tour_result?.Tours || g?.pic_tour_result?.PicTours || []}
              renderItem={(pic) => (
                <GridItemWithProfile categoryId={activeCategory?.id}
                  key={pic?.pic_tours_id}
                  item={pic}
                  moduleType={NOTIFICATION_MODULES.PIC_TOURS}
                  onLike={handleGridLike}
                  onShare={(v) => handleShare(v || pic)}
                  onClick={() => {
                    const id = pic?.pic_tours_id || pic?.id;
                    navigate(`/post/pic-tours/${id}`, { state: { item: pic } });
                  }}
                />
              )}
            />
          ) : (isSavedMode ? isSavedLoading : isPicTourFetching) ? (
            <Spinner />
          ) : picTours?.length === 0 && !isPicTourFetching && hasFetched ? (
            <div className="flex justify-center text-gray-400">{t("noDataFound")}</div>
          ) : picTours?.length === 0 && !isPicTourFetching && !hasFetched ? (
            <Spinner />
          ) : null}
        </div>
      )}
      {/* //** Modals  */} {" "}
      <AddModal
        isOpen={addModal}
        onClose={() => setAddModal(false)}
        title={t("addPicTour")}
        legacy={true}
        isLoading={isModalLoading}
      >
        {activeCategory?.id ? (
          <AddPicTour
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
      {/* //**  Image Modal  */}
      <PicTourPreviewer
        image={currentPicTour}
        isOpen={picTourModal}
        onClose={() => {
          setPicTourModal(false);
          // refresh parent stats when modal closes (same as VideoMania pattern)
          refreshTopStats();
        }}
        parentTopId={activeTourId}
      />

      {showShareModal && (
        <ShareModal
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
          onSuccess={() => setReload((r) => !r)}
          item={sharedItem}
          moduleType={NOTIFICATION_MODULES.PIC_TOURS}
          categoryId={activeCategory?.id}
        />
      )}

      {showReportModal && (
        <ReportItemModal
          isOpen={showReportModal}
          onClose={() => setShowReportModal(false)}
          moduleType={NOTIFICATION_MODULES.PIC_TOURS}
          itemId={reportedItem?.tour_id || reportedItem?.pic_tour_id || reportedItem?.id || reportedItem?.item_id || reportedItem?.top_id || reportedItem?.pic_tours_id}
          reportedUserId={reportedItem?.user_id || reportedItem?.userid || reportedItem?.userId || reportedItem?.created_by || reportedItem?.author_id || reportedItem?.author || reportedItem?.uploader_id || reportedItem?.owner_id || reportedItem?.tour_id || reportedItem?.pic_tour_id || reportedItem?.pic_tours_id || reportedItem?.id || 0}
        />
      )}

    </div>
  );
};

export default PicTours;
