import React, { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import BreadCrumb from "../../components/breadcrumb";
import { FaPlus, FaChevronLeft, FaChevronRight, FaRegHeart, FaRegComment, FaHeart } from "react-icons/fa";
import ItemStats from "../../components/ui/ItemStats";
import { IoSend } from "react-icons/io5";
import Header from "../../components/header";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "../../utils/useTranslation";
import { useTopEntries } from "../../hooks/useTopEntries";
import { TOP_MODULES } from "../../utils/topEntries";
import { useNavigate, useSearchParams } from "react-router-dom";
import { client } from "../../configs/client";
import { FaArrowLeft } from "react-icons/fa";

import { Spinner } from "../../components/theme/Loader";
import AddModal from "../../components/modal/AddModal";
import ProfileCard from "../../components/card/ProfileCard";
import ShareModal from "../../components/modal/ShareModal";
import { useReloadAfterShare } from "../../utils/hooks/useReloadAfterShare";
import CommentList from "../../components/ui/CommentList";
import EmojiInput from "../../components/ui/EmojiInput";
import MainModuleContainer from "../../components/ui/MainModuleContainer";
import TopRecord from "../../components/ui/TopRecord";
import { handleProfileNavigation } from "../../utils/profileNavigation";
import CategoryMain from "../../components/ui/CategoryMain";
import CategorySub from "../../components/ui/CategorySub";
import SubcategoryGrid from "../../components/ui/SubcategoryGrid";
import ModuleBanner from "../../components/ui/ModuleBanner";
import { createNotification } from "../../app/features/notification";
import { NOTIFICATION_MODULES } from "../../app/features/user/global";

import { AddEbic, EbicPreviewer } from "../../services/ebic";
import {
  getEbicCategories,
  getEbicByCategory,
  searchEbic,
  getEbicLikes,
  getEbicComments,
  addCommentOnEbic,
  likeUnlikeEbic,
} from "../../app/features/ebic";
import GridItemWithProfile from "../../components/card/GridItemWithProfile";
import {
  buildSearchMainCategories,
  categoryTabExists,
  filterSearchByCategory,
  groupSearchResultsBySubcategory,
  normalizeSearchItems,
} from "../../utils/moduleSearchHelpers";

const Ebic = ({ isDashboard = false }) => {
  const RESTORE_DEFAULT_DELAY_MS = 0; // likes/is_saved already included in API response — no delay needed
  const { t, currentLanguage } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const savedUser = searchParams.get("saved_user");
  const isSavedMode = Boolean(savedUser);
  const [searchQuery, setSearchQuery] = useState("");

  const [addModal, setAddModal] = useState(false);
  const [ebicModal, setEbicModal] = useState(false);
  const [reload, setReload] = useState(false);
  useReloadAfterShare(setReload);
  const [isModalLoading, setIsModalLoading] = useState(false);

  const [ebic, setEbic] = useState([]);
  const [activeTopIndex, setActiveTopIndex] = useState(0);
  const [activeCategory, setActiveCategory] = useState(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [sharedItem, setSharedItem] = useState(null);
  const [currentEbic, setCurrentEbic] = useState(null);
  const [topLikes, setTopLikes] = useState(0);
  const [topIsLiked, setTopIsLiked] = useState(false);
  const [topCommentsCount, setTopCommentsCount] = useState(0);
  const [topComments, setTopComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [replyingTo, setReplyingTo] = useState(null);
  const [isCommentsLoading, setIsCommentsLoading] = useState(true);
  const [isSavedLoading, setIsSavedLoading] = useState(false);

  // Top posts of this module (max 3, set by admins). One endpoint for every module.
  const { slides: topSlides, loading: isTopEbicFetching } = useTopEntries(TOP_MODULES.EBIC, {
    enabled: !isSavedMode,
    reloadKey: reload,
  });
  const effectiveTopEbic = topSlides.length > 0 ? topSlides : null;

  const activeTopEbic = useMemo(() => {
    if (!effectiveTopEbic) return null;
    if (Array.isArray(effectiveTopEbic)) {
      return effectiveTopEbic[activeTopIndex] || effectiveTopEbic[0] || null;
    }
    return effectiveTopEbic;
  }, [effectiveTopEbic, activeTopIndex]);

  // ** Redux ---
  const dispatch = useDispatch();
  const { bgColor, textColor } = useSelector((state) => state.theme);
  const { token } = useSelector((state) => state.auth);
  const { user } = useSelector((state) => state.user);
  const {
    categories,
    isFetching,
    isEbicFetching,
    isSearching,
  } = useSelector((state) => state.ebic);

  const filteredSearchItems = useMemo(
    () => filterSearchByCategory(ebic, searchQuery, activeCategory),
    [ebic, searchQuery, activeCategory?.id, activeCategory?.name]
  );

  const groupedSearchItems = useMemo(
    () => groupSearchResultsBySubcategory(filteredSearchItems, searchQuery, "gebc"),
    [filteredSearchItems, searchQuery]
  );

  const searchMainCategories = useMemo(
    () => buildSearchMainCategories(ebic, searchQuery),
    [ebic, searchQuery]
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
    dispatch(getEbicCategories({ token }))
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


  const refreshTopStats = useCallback(async () => {
    const id = activeTopEbic?.gebc_id || activeTopEbic?.id;
    if (!id) return;

    try {
      const data = await dispatch(getEbicLikes({ token, id })).unwrap();
      setTopLikes(data?.totalLikes || 0);
      const userLiked =
        Array.isArray(data?.AllLikes) &&
        data.AllLikes.some((l) => l?.user_id === user?.id);
      setTopIsLiked(!!userLiked);
    } catch (err) {
      setTopLikes(0);
      setTopIsLiked(false);
    }

    try {
      setIsCommentsLoading(true);
      const data = await dispatch(getEbicComments({ token, id })).unwrap();
      setTopCommentsCount(data?.totalComments || 0);
      setTopComments(data?.AllComments || []);
    } catch (err) {
      setTopCommentsCount(0);
      setTopComments([]);
    } finally {
      setIsCommentsLoading(false);
    }
  }, [activeTopEbic?.gebc_id, activeTopEbic?.id, dispatch, token, user?.id]);

  useEffect(() => {
    refreshTopStats();
  }, [refreshTopStats]);

  // When in saved mode, fetch saved items for the provided user
  useEffect(() => {
    if (!isSavedMode || !savedUser) return;
    if (!token) return;

    const fetchSaved = async () => {
      setIsSavedLoading(true);
      try {
        const { data } = await client.get(`/save`, {
          headers: { Authorization: `Bearer ${token}` },
          params: { user_id: savedUser, module: "gebc" },
        });

        const groups = (data?.data || []).map((sub) => {
          const itemsList = sub.GEBC_result?.GEBCs || sub.ebic_result?.ebic || sub.data || sub.items || [];
          const filtered = (itemsList || []).filter((it) => !(it?.is_top || it?.top_id || it?.banner || it?.is_banner));
          return {
            sub_category_id: sub.sub_category_id || sub.id || sub.main_category_id,
            sub_category_name: sub.sub_category_name || sub.name || sub.title || "",
            GEBC_result: { GEBCs: filtered },
          };
        }).filter((g) => !/top|banner/i.test(String(g.sub_category_name || '')));

        setEbic(groups);
      } catch (err) {
        console.error("Ebic: Failed to fetch saved items:", err);
        setEbic([]);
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

  const handleAddComment = () => {
    const id = activeTopEbic?.gebc_id || activeTopEbic?.id;
    if (!commentText.trim() || !id) return;

    const payload = {
      user_id: user?.id,
      GEBC_id: id,
      comment: commentText.trim(),
      parent_comment_id: replyingTo ? replyingTo.id : null,
    };

    dispatch(addCommentOnEbic({ payload, token }))
      .unwrap()
      .then(() => {
        setCommentText("");
    setReplyingTo(null);
        dispatch(getEbicComments({ token, id }))
          .unwrap()
          .then((data) => {
            const all = data?.AllComments || data?.AllComents || data?.comments || data?.Comments || [];
            setTopCommentsCount(data?.totalComments ?? data?.total_comments ?? all.length);
            setTopComments(Array.isArray(all) ? all : []);
            // Fire notification
            const receiverId = activeTopEbic?.user_id || activeTopEbic?.userid;
          });
      })
      .catch((error) => {
        console.error("Failed to add comment:", error);
      });
  };

  const handleLike = async (e) => {
    e?.stopPropagation?.();
    const id = activeTopEbic?.gebc_id || activeTopEbic?.id;
    if (!id) return;

    const previousLiked = topIsLiked;
    const previousLikes = topLikes;

    // Optimistic update using captured values
    setTopIsLiked(!previousLiked);
    setTopLikes(previousLiked ? Math.max(0, previousLikes - 1) : previousLikes + 1);

    try {
      const payload = {
        user_id: user?.id,
        GEBC_id: id,
      };

      await dispatch(likeUnlikeEbic({ payload, token })).unwrap();

      // Always refresh authoritative stats after toggling like
      await refreshTopStats();

      // Fire notification only when it was a new like (not an unlike)
      if (!previousLiked) {
        const receiverId = activeTopEbic?.user_id || activeTopEbic?.userid;
        if (receiverId && receiverId !== user?.id) {
          dispatch(createNotification({
            token,
            payload: {
              sender_id: user?.id,
              receiver_id: receiverId,
              type: 1,
              moduletype: NOTIFICATION_MODULES.GEBC,
              item_id: id,
              title: t("newLike"),
              content: `${user?.name || user?.username || t("someone")} ${t("likedYourGEBCPost")}`,
            },
          }));
        }
      }
    } catch (error) {
      console.error(error);
      setTopIsLiked(previousLiked);
      setTopLikes(previousLikes);
    }
  };

  const handleGridLike = async (item, e) => {
    e?.stopPropagation?.();
    if (!token) return;

    const id = item?.gebc_id || item?.id;
    if (!id) return;

    // Optimistic Update
    setEbic((prevEbic) => {
      if (searchQuery?.trim()?.length > 0) {
        // Search results: flat array
        return (prevEbic || []).map((eb) => {
          if ((eb.gebc_id || eb.id) === id) {
            const isLiked = !Boolean(eb.is_liked || eb.liked);
            const likesCount = (eb.total_likes ?? eb.likes ?? eb.likes_count ?? 0) + (isLiked ? 1 : -1);
            return {
              ...eb,
              is_liked: isLiked,
              liked: isLiked,
              total_likes: Math.max(0, likesCount),
              likes: Math.max(0, likesCount),
              likes_count: Math.max(0, likesCount),
            };
          }
          return eb;
        });
      } else {
        // Categorized: groups
        return (prevEbic || []).map((group) => ({
          ...group,
          GEBC_result: {
            ...group.GEBC_result,
            GEBCs: (group.GEBC_result?.GEBCs || []).map((eb) => {
              if ((eb.gebc_id || eb.id) === id) {
                const isLiked = !Boolean(eb.is_liked || eb.liked);
                const likesCount = (eb.total_likes ?? eb.likes ?? eb.likes_count ?? 0) + (isLiked ? 1 : -1);
                return {
                  ...eb,
                  is_liked: isLiked,
                  liked: isLiked,
                  total_likes: Math.max(0, likesCount),
                  likes: Math.max(0, likesCount),
                  likes_count: Math.max(0, likesCount),
                };
              }
              return eb;
            }),
          },
        }));
      }
    });

    try {
      const payload = {
        user_id: user?.id,
        GEBC_id: id,
      };

      await dispatch(likeUnlikeEbic({ payload, token })).unwrap();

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
              moduletype: NOTIFICATION_MODULES.GEBC,
              item_id: id,
              title: t("newLike"),
              content: `${user?.name || user?.username || t("someone")} ${t("likedYourGEBCPost")}`,
            },
          }));
        }
      }
    } catch (error) {
      console.error("Error liking ebic grid item:", error);
    }
  };
  const handleShare = (item, e) => {
    e?.stopPropagation?.();
    setSharedItem(item);
    setShowShareModal(true);
  };

  const handleEmojiSelect = (emoji) => setCommentText((p) => p + emoji);

  const fetchCommentsForItems = async (items, isGrouped) => {
    if (!token) return;
    const fetchQueue = [];
    if (isGrouped) {
      items.forEach((group, gIdx) => {
        (group?.GEBC_result?.GEBCs || []).forEach((item, iIdx) => {
          const id = item.gebc_id || item.id;
          if (id) fetchQueue.push({ id, gIdx, iIdx });
        });
      });
    } else {
      items.forEach((item, idx) => {
        const id = item.gebc_id || item.id;
        if (id) fetchQueue.push({ id, idx });
      });
    }

    if (fetchQueue.length === 0) return;

    // Optimized API fetch using Promise.allSettled
    const results = await Promise.allSettled(
      fetchQueue.map(async (req) => {
        const res = await dispatch(getEbicComments({ token, id: req.id })).unwrap();
        return { ...req, count: res?.totalComments || 0 };
      })
    );

    // Update state seamlessly and deeply
    setEbic((prev) => {
      const next = JSON.parse(JSON.stringify(prev || []));
      results.forEach((r) => {
        if (r.status === "fulfilled") {
          const { gIdx, iIdx, idx, count } = r.value;
          if (isGrouped) {
            if (next[gIdx]?.GEBC_result?.GEBCs?.[iIdx]) {
              next[gIdx].GEBC_result.GEBCs[iIdx].total_comments = count;
            }
          } else {
            if (next[idx]) {
              next[idx].total_comments = count;
            }
          }
        }
      });
      return next;
    });
  };

  const fetchLikesForItems = async (items, isGrouped) => {
    if (!token) return;
    const fetchQueue = [];
    if (isGrouped) {
      items.forEach((group, gIdx) => {
        (group?.GEBC_result?.GEBCs || []).forEach((item, iIdx) => {
          const id = item.gebc_id || item.id;
          if (id) fetchQueue.push({ id, gIdx, iIdx });
        });
      });
    } else {
      items.forEach((item, idx) => {
        const id = item.gebc_id || item.id;
        if (id) fetchQueue.push({ id, idx });
      });
    }

    if (fetchQueue.length === 0) return;

    // Optimized API fetch using Promise.allSettled
    const results = await Promise.allSettled(
      fetchQueue.map(async (req) => {
        const res = await dispatch(getEbicLikes({ token, id: req.id })).unwrap();
        const userLiked = Array.isArray(res?.AllLikes) && res.AllLikes.some((l) => l?.user_id === user?.id);
        return { ...req, count: res?.totalLikes || 0, is_liked: !!userLiked };
      })
    );

    // Update state seamlessly and deeply
    setEbic((prev) => {
      const next = JSON.parse(JSON.stringify(prev || []));
      results.forEach((r) => {
        if (r.status === "fulfilled") {
          const { gIdx, iIdx, idx, count, is_liked } = r.value;
          if (isGrouped) {
            if (next[gIdx]?.GEBC_result?.GEBCs?.[iIdx]) {
              next[gIdx].GEBC_result.GEBCs[iIdx].total_likes = count;
              next[gIdx].GEBC_result.GEBCs[iIdx].is_liked = is_liked;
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

  useEffect(() => {
    if (isSavedMode) return;
    if (!(searchQuery?.trim()?.length > 0)) return;

    const timeout = setTimeout(() => {
      dispatch(searchEbic({ token, searchQuery, userId: user?.id }))
        .unwrap()
        .then((data) => {
          const items = normalizeSearchItems(data?.GEBCs || data?.gebc || data?.data || []);
          setEbic(items);
          fetchCommentsForItems(items, false);
          // likes, is_liked, is_saved already included in API response — no separate fetch needed
        })
        .catch((error) => {
          console.error(error);
        });
    }, 300);

    return () => clearTimeout(timeout);
  }, [searchQuery, reload, user?.id, token, isSavedMode, dispatch]);

  useEffect(() => {
    if (isSavedMode) return;
    if (searchQuery?.trim()?.length > 0) return;
    if (!activeCategory) return;

    const timeout = setTimeout(() => {
      dispatch(getEbicByCategory({ token, id: activeCategory?.id, userId: user?.id }))
        .unwrap()
        .then((data) => {
          const items = data?.data || [];
          setEbic(items);
          fetchCommentsForItems(items, true);
          // likes, is_liked, is_saved already included in API response — no separate fetch needed
        })
        .catch((error) => {
          console.error(error);
        });
    }, RESTORE_DEFAULT_DELAY_MS);

    return () => clearTimeout(timeout);
  }, [activeCategory, reload, searchQuery, user?.id, token, isSavedMode, dispatch]);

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
                  <BreadCrumb items={[{ label: t("ebicTitle") }]} />
                </div>
              </div>
            ) : (
              <BreadCrumb items={[{ label: t("ebicTitle") }]} />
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

          <div ref={categoriesRef} className="flex gap-5 items-center overflow-x-auto scrollbar-hidden px-10 md:px-12">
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

      {/* Top EBIC*/}
      {/* COMMENTED OUT - Banner only shows in dashboard
      {!isDashboard && !isSavedMode && (
        <div className=" space-y-5 px-5 lg:px-0">
          <ModuleBanner moduleName="gebc_category" />
        </div>
      )}
      */}
      {!isSavedMode && (
        <MainModuleContainer title={""} icon={null}>
          <div className="flex items-center mt-1 w-full">
          {isTopEbicFetching ? (
            <Spinner />
          ) : effectiveTopEbic ? (
            <TopRecord moduleKey={TOP_MODULES.EBIC} categoryId={activeCategory?.id}
              video={effectiveTopEbic}
              showPlayIcon={Boolean(activeTopEbic?.video || activeTopEbic?.videoUrl || activeTopEbic?.file || activeTopEbic?.link)}
              textColor={textColor}
              bgColor={bgColor}
              moduleType={NOTIFICATION_MODULES.GEBC}
              onSlideChange={(idx) => setActiveTopIndex(idx)}
              onOpen={(v) => { const item = v || activeTopEbic; const id = item?.gebc_id || item?.id; navigate(`/post/ebic/${id}`, { state: { item: item } }); }}
              onLike={(e) => { e.stopPropagation(); handleLike(e); }}
              onShare={(v) => handleShare(v || activeTopEbic)}
              onCommentsClick={() => { const id = activeTopEbic?.gebc_id || activeTopEbic?.id; navigate(`/post/ebic/${id}`, { state: { item: activeTopEbic } }); }}
              likes={topLikes}
              isLiked={topIsLiked}
              commentsCount={topCommentsCount}
              compact
              onProfileClick={(targetUser, extraState) => {
                handleProfileNavigation(targetUser || activeTopEbic, activeTopEbic, location, navigate, extraState);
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
                  value={commentText}
                  onChange={() => { }}
                  onSubmit={handleAddComment}
                  onEmojiSelect={handleEmojiSelect}
                  isActive={commentText.trim().length > 0}
                  className="w-full"
                  readOnly
                />
              </div>
            </TopRecord>
          ) : !effectiveTopEbic && !isFetching ? (
            <div className="flex justify-center text-gray-400">{t("noTopEbicFound")}</div>
          ) : null}
        </div>
      </MainModuleContainer>
      )}
      {/* Sub Categories and their videos */}
      {searchQuery?.trim()?.length > 0 ? (
        <div className="mt-0">
          {(isSavedMode ? isSavedLoading : isSearching) ? (
            <div className="mt-0"><Spinner /></div>
          ) : ebic?.length > 0 && groupedSearchItems.length > 0 ? (
            <SubcategoryGrid
              groups={groupedSearchItems}
              currentLanguage={currentLanguage}
              itemsAccessor={(g) => g?.GEBC_result?.GEBCs || []}
              renderItem={(v) => (
                <GridItemWithProfile categoryId={activeCategory?.id}
                  key={v?.gebc_id || v?.id}
                  item={v}
                  moduleType={NOTIFICATION_MODULES.EBIC}
                  onLike={handleGridLike}
                  onShare={handleShare}
                  onClick={() => {
                    const id = v?.gebc_id || v?.id;
                    navigate(`/post/ebic/${id}`, { state: { item: v } });
                  }}
                />
              )}
            />
          ) : ebic?.length === 0 && !isSearching ? (
            <div className="flex justify-center text-gray-400">
              {t("noEbicFound")}
            </div>
          ) : null}
        </div>
      ) : (
        <div className={`mt-0 transition-opacity duration-200 ${(isSavedMode ? isSavedLoading : isEbicFetching) ? "opacity-75" : "opacity-100"}`}>
          {ebic?.length > 0 ? (
            <SubcategoryGrid
              groups={ebic}
              currentLanguage={currentLanguage}
              itemsAccessor={(g) => g?.GEBC_result?.GEBCs || g?.ebic_result?.ebic || []}
              renderItem={(item) => (
                <GridItemWithProfile categoryId={activeCategory?.id}
                  key={item?.gebc_id || item?.id || item?.news_id}
                  item={item}
                  moduleType={NOTIFICATION_MODULES.GEBC}
                  onLike={handleGridLike}
                  onShare={handleShare}
                  onClick={() => {
                    const id = item?.gebc_id || item?.id || item?.news_id;
                    navigate(`/post/ebic/${id}`, { state: { item } });
                  }}
                />
              )}
            />
          ) : (isSavedMode ? isSavedLoading : isEbicFetching) ? (
            <div className="mt-0"><Spinner /></div>
          ) : ebic?.length === 0 && !isEbicFetching ? (
            <div className="flex justify-center text-gray-400">
              {t("noEbicFound")}
            </div>
          ) : null}
        </div>
      )}

      {/* //** Modals  */}
      <AddModal
        isOpen={addModal}
        onClose={() => setAddModal(false)}
        title={t("addEbicTitle")}
        legacy={true}
        isLoading={isModalLoading}
      >
        <AddEbic
          setAddModal={setAddModal}
          dispatch={dispatch}
          setReload={setReload}
          categoryId={activeCategory?.id}
          setIsLoading={setIsModalLoading}
        />
      </AddModal>

      {/* //**  Image Modal  */}
      <EbicPreviewer
        image={currentEbic}
        isOpen={ebicModal}
        onClose={() => {
          setEbicModal(false);
          // Refresh parent stats when modal closes (same as VideoMania pattern)
          refreshTopStats();
        }}
      />

      {showShareModal && (
        <ShareModal
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
          onSuccess={() => setReload((r) => !r)}
          item={sharedItem}
          moduleType={NOTIFICATION_MODULES.GEBC}
          categoryId={activeCategory?.id}
        />
      )}

    </Fragment>
  );
};

export default Ebic;
