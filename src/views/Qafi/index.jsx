import React, { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import BreadCrumb from "../../components/breadcrumb";
import { FaPlus, FaArrowLeft, FaChevronLeft, FaChevronRight } from "react-icons/fa";
import Header from "../../components/header";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "../../utils/useTranslation";
import { useTopEntries } from "../../hooks/useTopEntries";
import { TOP_MODULES } from "../../utils/topEntries";
import { useNavigate, useSearchParams } from "react-router-dom";
import { client } from "../../configs/client";

import GridItemWithProfile from "../../components/card/GridItemWithProfile";
import { Spinner } from "../../components/theme/Loader";
import AddModal from "../../components/modal/AddModal";
import ProfileCard from "../../components/card/ProfileCard";
import ShareModal from "../../components/modal/ShareModal";
import { useReloadAfterShare } from "../../utils/hooks/useReloadAfterShare";
import TopRecord from "../../components/ui/TopRecord";
import { handleProfileNavigation } from "../../utils/profileNavigation";
import { FaRegHeart, FaMessage, FaHeart } from "react-icons/fa6";
import ItemStats from "../../components/ui/ItemStats";

import { IoSend } from "react-icons/io5";
import MainModuleContainer from "../../components/ui/MainModuleContainer";
import CategorySub from "../../components/ui/CategorySub";
import CategoryMain from "../../components/ui/CategoryMain";
import SubcategoryGrid from "../../components/ui/SubcategoryGrid";
import ModuleBanner from "../../components/ui/ModuleBanner";
import CommentList from "../../components/ui/CommentList";
import EmojiInput from "../../components/ui/EmojiInput";
import { createNotification } from "../../app/features/notification";
import { NOTIFICATION_MODULES } from "../../app/features/user/global";

import {
  getQafiByCategory,
  getQafiCategories,
  getQafiLikes,
  getQafiComments,
  addCommentOnQafi,
  searchQafi,
  likeUnlikeQafi,
} from "../../app/features/qafi";
import { AddQafi, QafiPreviewer } from "../../services/qafi";
import {
  buildSearchMainCategories,
  categoryTabExists,
  filterSearchByCategory,
  groupSearchResultsBySubcategory,
  normalizeSearchItems,
} from "../../utils/moduleSearchHelpers";
const Qafi = ({ isDashboard = false }) => {
  const RESTORE_DEFAULT_DELAY_MS = 0; // likes/is_saved already included in API response — no delay needed
  const [searchQuery, setSearchQuery] = useState("");

  const [addModal, setAddModal] = useState(false);
  const [qafiModal, setQafiModal] = useState(false);
  const [reload, setReload] = useState(false);
  useReloadAfterShare(setReload);
  const [isModalLoading, setIsModalLoading] = useState(false);

  const [qafi, setQafi] = useState([]);

  const [activeTopIndex, setActiveTopIndex] = useState(0);
  const [topLikes, setTopLikes] = useState(0);
  const [topIsLiked, setTopIsLiked] = useState(false);
  const [topCommentsCount, setTopCommentsCount] = useState(0);
  const [topComments, setTopComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [replyingTo, setReplyingTo] = useState(null);
  const [activeCategory, setActiveCategory] = useState(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [sharedItem, setSharedItem] = useState(null);
  const [currentQafi, setCurrentQafi] = useState(null);
  const [isCommentsLoading, setIsCommentsLoading] = useState(true);
  const [isSavedLoading, setIsSavedLoading] = useState(false);

  // Top posts of this module (max 3, set by admins). One endpoint for every module.
  const { slides: topSlides, loading: isTopQafiFetching } = useTopEntries(TOP_MODULES.QAFI, {
    enabled: true,
    reloadKey: reload,
  });
  const effectiveTopQafi = topSlides.length > 0 ? topSlides : null;

  const activeTopQafi = useMemo(() => {
    if (!effectiveTopQafi) return null;
    if (Array.isArray(effectiveTopQafi)) {
      return effectiveTopQafi[activeTopIndex] || effectiveTopQafi[0] || null;
    }
    return effectiveTopQafi;
  }, [effectiveTopQafi, activeTopIndex]);

  const [searchParams] = useSearchParams();
  const savedUser = searchParams.get("saved_user");
  const isSavedMode = Boolean(savedUser);

  const navigate = useNavigate();
  const { t, currentLanguage } = useTranslation();
  const dispatch = useDispatch();
  const { bgColor, textColor } = useSelector((state) => state.theme);
  const { token } = useSelector((state) => state.auth);
  const {
    categories,
    isFetching,
    isQafiFetching,
    isSearching,
  } = useSelector((state) => state.qafi);
  const { user } = useSelector((state) => state.user);

  const filteredSearchItems = useMemo(
    () => filterSearchByCategory(qafi, searchQuery, activeCategory),
    [qafi, searchQuery, activeCategory?.id, activeCategory?.name]
  );

  const groupedSearchItems = useMemo(
    () => groupSearchResultsBySubcategory(filteredSearchItems, searchQuery, "qafi"),
    [filteredSearchItems, searchQuery]
  );

  const searchMainCategories = useMemo(
    () => buildSearchMainCategories(qafi, searchQuery),
    [qafi, searchQuery]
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

  const handleLike = async (e) => {
    e.stopPropagation();

    const id = activeTopQafi?.qafi_id || activeTopQafi?.id;
    if (!id) return;

    const previousIsLiked = topIsLiked;
    const previousLikes = topLikes;

    // Optimistic update using captured values
    setTopIsLiked(!previousIsLiked);
    setTopLikes(previousIsLiked ? Math.max(0, previousLikes - 1) : previousLikes + 1);

    try {
      const payload = {
        user_id: user?.id,
        QAFI_id: id,
      };

      await dispatch(likeUnlikeQafi({ payload, token })).unwrap();

      // Always refresh authoritative stats after toggling like
      await refreshTopStats();

      // Fire notification only when it was a new like (not an unlike)
      if (!previousIsLiked) {
        const receiverId = activeTopQafi?.user_id || activeTopQafi?.userid;
        if (receiverId && receiverId !== user?.id) {
          dispatch(createNotification({
            token,
            payload: {
              sender_id: user?.id,
              receiver_id: receiverId,
              type: 1,
              moduletype: NOTIFICATION_MODULES.QAFI,
              item_id: id,
              title: t("newLike"),
              content: `${user?.name || user?.username || t("someone")} ${t("likedYourQAPost")}`,
            },
          }));
        }
      }
    } catch (error) {
      console.error('Error liking qafi:', error);
      // Revert on error
      setTopIsLiked(previousIsLiked);
      setTopLikes(previousLikes);
    }
  };

  const handleGridLike = async (item, e) => {
    e?.stopPropagation?.();
    if (!token) return;

    const id = item?.qafi_id || item?.id;
    if (!id) return;

    // Optimistic Update
    setQafi((prevQafi) => {
      if (searchQuery?.trim()?.length > 0) {
        // Search results: flat array
        return (prevQafi || []).map((q) => {
          if ((q.qafi_id || q.id) === id) {
            const isLiked = !Boolean(q.is_liked || q.liked);
            const likesCount = (q.total_likes ?? q.likes ?? q.likes_count ?? 0) + (isLiked ? 1 : -1);
            return {
              ...q,
              is_liked: isLiked,
              liked: isLiked,
              total_likes: Math.max(0, likesCount),
              likes: Math.max(0, likesCount),
              likes_count: Math.max(0, likesCount),
            };
          }
          return q;
        });
      } else {
        // Categorized: groups
        return (prevQafi || []).map((group) => ({
          ...group,
          QAFI_result: {
            ...group.QAFI_result,
            QAFIs: (group.QAFI_result?.QAFIs || []).map((q) => {
              if ((q.qafi_id || q.id) === id) {
                const isLiked = !Boolean(q.is_liked || q.liked);
                const likesCount = (q.total_likes ?? q.likes ?? q.likes_count ?? 0) + (isLiked ? 1 : -1);
                return {
                  ...q,
                  is_liked: isLiked,
                  liked: isLiked,
                  total_likes: Math.max(0, likesCount),
                  likes: Math.max(0, likesCount),
                  likes_count: Math.max(0, likesCount),
                };
              }
              return q;
            }),
          },
        }));
      }
    });

    try {
      const payload = {
        user_id: user?.id,
        QAFI_id: id,
      };

      await dispatch(likeUnlikeQafi({ payload, token })).unwrap();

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
              moduletype: NOTIFICATION_MODULES.QAFI,
              item_id: id,
              title: t("newLike"),
              content: `${user?.name || user?.username || t("someone")} ${t("likedYourQAPost")}`,
            },
          }));
        }
      }
    } catch (error) {
      console.error("Error liking qafi grid item:", error);
    }
  };

  const fetchLikesForItems = async (items, isGrouped) => {
    if (!token) return;
    const fetchQueue = [];
    if (isGrouped) {
      items.forEach((group, gIdx) => {
        (group?.QAFI_result?.QAFIs || []).forEach((item, iIdx) => {
          const id = item.qafi_id || item.id;
          if (id) fetchQueue.push({ id, gIdx, iIdx });
        });
      });
    } else {
      items.forEach((item, idx) => {
        const id = item.qafi_id || item.id;
        if (id) fetchQueue.push({ id, idx });
      });
    }

    if (fetchQueue.length === 0) return;

    // Optimized API fetch using Promise.allSettled
    const results = await Promise.allSettled(
      fetchQueue.map(async (req) => {
        const res = await dispatch(getQafiLikes({ token, id: req.id })).unwrap();
        const userLiked = Array.isArray(res?.AllLikes) && res.AllLikes.some((l) => l?.user_id === user?.id);
        return { ...req, count: res?.totalLikes || 0, is_liked: !!userLiked };
      })
    );

    // Update state seamlessly and deeply
    setQafi((prev) => {
      const next = JSON.parse(JSON.stringify(prev || []));
      results.forEach((r) => {
        if (r.status === "fulfilled") {
          const { gIdx, iIdx, idx, count, is_liked } = r.value;
          if (isGrouped) {
            if (next[gIdx]?.QAFI_result?.QAFIs?.[iIdx]) {
              next[gIdx].QAFI_result.QAFIs[iIdx].total_likes = count;
              next[gIdx].QAFI_result.QAFIs[iIdx].is_liked = is_liked;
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

  // ** Hooks ---

  useEffect(() => {
    dispatch(getQafiCategories({ token }))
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


  // Fetch likes/comments for top qafi to show inline counts
  const refreshTopStats = useCallback(async () => {
    const id = activeTopQafi?.qafi_id || activeTopQafi?.id;
    if (!id) return;
    try {
      setIsCommentsLoading(true);
      const likesData = await dispatch(getQafiLikes({ token, id })).unwrap();
      setTopLikes(likesData?.totalLikes || 0);
      const userHasLiked =
        Array.isArray(likesData?.AllLikes) &&
        likesData.AllLikes.some((l) => l.user_id === user?.id);
      setTopIsLiked(userHasLiked);

      const commentsData = await dispatch(getQafiComments({ token, id })).unwrap();
      setTopCommentsCount(commentsData?.totalComments || 0);
      setTopComments(commentsData?.AllComments || []);
    } catch (err) {
      // ignore
    } finally {
      setIsCommentsLoading(false);
    }
  }, [activeTopQafi?.qafi_id, activeTopQafi?.id, token, dispatch, user?.id]);

  useEffect(() => {
    refreshTopStats();
  }, [refreshTopStats]);

  // When in saved mode, fetch saved qafi items
  useEffect(() => {
    if (!isSavedMode || !savedUser) return;
    if (!token) return;

    const fetchSaved = async () => {
      setIsSavedLoading(true);
      try {
        const { data } = await client.get(`/save`, {
          headers: { Authorization: `Bearer ${token}` },
          params: { user_id: savedUser, module: "qafi" },
        });

        const groups = (data?.data || []).map((sub) => {
          const itemsList = sub.QAFI_result?.QAFIs || sub.data || sub.items || [];
          const filtered = (itemsList || []).filter((it) => !(it?.is_top || it?.top_id || it?.banner || it?.is_banner));
          return {
            sub_category_id: sub.sub_category_id || sub.id || sub.main_category_id,
            sub_category_name: sub.sub_category_name || sub.name || sub.title || "",
            QAFI_result: { QAFIs: filtered },
          };
        }).filter((g) => !/top|banner/i.test(String(g.sub_category_name || '')));

        setQafi(groups);
      } catch (err) {
        console.error("Qafi: Failed to fetch saved items:", err);
        setQafi([]);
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

  useEffect(() => {
    if (isSavedMode) return;
    if (!(searchQuery?.trim()?.length > 0)) return;

    const timeout = setTimeout(() => {
      dispatch(searchQafi({ token, searchQuery, userId: user?.id }))
        .unwrap()
        .then((data) => {
          const items = normalizeSearchItems(data?.qafis || data?.QAFIs || data?.data || []);
          setQafi(items);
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
      dispatch(getQafiByCategory({ token, id: activeCategory?.id, userId: user?.id }))
        .unwrap()
        .then((data) => {
          const items = data?.data || [];
          setQafi(items);
          // likes, is_liked, is_saved already included in API response — no separate fetch needed
        })
        .catch((error) => {
          console.error(error);
        });
    }, RESTORE_DEFAULT_DELAY_MS);

    return () => clearTimeout(timeout);
  }, [activeCategory, reload, searchQuery, user?.id, token, isSavedMode, dispatch]);

  const handleShare = (item, e) => {
    e?.stopPropagation?.();
    setSharedItem(item);
    setShowShareModal(true);
  };

  const handleAddComment = () => {
    const id = activeTopQafi?.qafi_id || activeTopQafi?.id;
    if (!commentText?.trim() || !id) return;

    const payload = {
      user_id: user?.id,
      QAFI_id: id,
      comment: commentText.trim(),
      parent_comment_id: replyingTo ? replyingTo.id : null,
    };

    dispatch(addCommentOnQafi({ payload, token }))
      .unwrap()
      .then(() => {
        setCommentText("");
        setReplyingTo(null);
        dispatch(getQafiComments({ token, id }))
          .unwrap()
          .then((data) => {
            const all = data?.AllComments || data?.AllComents || data?.comments || data?.Comments || [];
            setTopCommentsCount(data?.totalComments ?? data?.total_comments ?? (Array.isArray(all) ? all.length : 0));
            setTopComments(Array.isArray(all) ? all : []);
          });
        // Fire notification
        const receiverId = activeTopQafi?.user_id || activeTopQafi?.userid;
      })
      .catch((err) => console.error(err));
  };

  // Emoji handler for comment input
  const handleEmojiSelect = (em) => {
    setCommentText((c) => (c || "") + em);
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
                  <BreadCrumb items={[{ label: t("qafi") || "QA & A" }]} />
                </div>
              </div>
            ) : (
              <BreadCrumb items={[{ label: t("qafi") || "QA & A" }]} />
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
      {/* Top Qafi*/}
      {/* COMMENTED OUT - Banner only shows in dashboard
      {!isDashboard && !isSavedMode && (
        <div className=" space-y-5 px-5 lg:px-0">
          <ModuleBanner moduleName="qafi_category" />
        </div>
      )}
      */}
      {!isSavedMode && (
        <MainModuleContainer title={""} icon={null}>
          <div className="flex items-center mt-1 w-full">
          {isTopQafiFetching ? (
            <Spinner />
          ) : effectiveTopQafi ? (
            <TopRecord moduleKey={TOP_MODULES.QAFI} categoryId={activeCategory?.id}
              video={effectiveTopQafi}
              showPlayIcon={activeTopQafi?.type === "video" || Boolean(activeTopQafi?.video)}
              textColor={textColor}
              bgColor={bgColor}
              moduleType={NOTIFICATION_MODULES.QAFI}
              onSlideChange={(idx) => setActiveTopIndex(idx)}
              onOpen={(v) => { const item = v || activeTopQafi; const id = item?.qafi_id || item?.id; navigate(`/post/qafi/${id}`, { state: { item: item } }); }}
              onLike={(e) => { e.stopPropagation(); handleLike(e); }}
              onShare={(v) => handleShare(v || activeTopQafi)}
              onCommentsClick={() => { const id = activeTopQafi?.qafi_id || activeTopQafi?.id; navigate(`/post/qafi/${id}`, { state: { item: activeTopQafi } }); }}
              likes={topLikes}
              isLiked={topIsLiked}
              commentsCount={topCommentsCount}
              compact
              onProfileClick={(targetUser, extraState) => {
                handleProfileNavigation(targetUser || activeTopQafi, activeTopQafi, location, navigate, extraState);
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
          ) : !effectiveTopQafi && !isTopQafiFetching ? (
            <div className="flex justify-center text-gray-400">
              {t("noTopQafiFound")}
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
          ) : qafi?.length > 0 && groupedSearchItems.length > 0 ? (
            <SubcategoryGrid
              groups={groupedSearchItems}
              currentLanguage={currentLanguage}
              itemsAccessor={(g) => g?.QAFI_result?.QAFIs || []}
              renderItem={(pic, idx) => (
                <GridItemWithProfile categoryId={activeCategory?.id} item={pic} moduleType={NOTIFICATION_MODULES.QAFI} onLike={handleGridLike} onShare={handleShare} onClick={() => { const id = pic?.qafi_id || pic?.news_id || pic?.id; navigate(`/post/qafi/${id}`, { state: { item: pic } }); }} key={pic?.qafi_id || pic?.id || idx} />
              )}
            />
          ) : qafi?.length === 0 && !isSearching ? (
            <div className="flex justify-center text-gray-400">
              {t("noQafiFound")}
            </div>
          ) : null}
        </div>
      ) : (
        <div className={`mt-0 transition-opacity duration-200 ${(isSavedMode ? isSavedLoading : isQafiFetching) ? "opacity-75" : "opacity-100"}`}>
          {qafi?.length > 0 ? (
            <SubcategoryGrid
              groups={qafi}
              currentLanguage={currentLanguage}
              itemsAccessor={(g) => g?.QAFI_result?.QAFIs || []}
              renderItem={(item, idx) => (
                <GridItemWithProfile categoryId={activeCategory?.id}
                  key={item?.qafi_id || item?.id || idx}
                  item={item}
                  moduleType={NOTIFICATION_MODULES.QAFI}
                  onLike={handleGridLike}
                  onShare={handleShare}
                  onClick={() => {
                    const id = item?.qafi_id || item?.news_id || item?.id;
                    navigate(`/post/qafi/${id}`, { state: { item } });
                  }}
                />
              )}
            />
          ) : (isSavedMode ? isSavedLoading : isQafiFetching) ? (
            <Spinner />
          ) : qafi?.length === 0 && !isQafiFetching ? (
            <div className="flex justify-center text-gray-400">
              {t("noQafiFound")}
            </div>
          ) : null}
        </div>
      )}
      {/* //** Modals  */}{" "}
      <AddModal
        isOpen={addModal}
        onClose={() => setAddModal(false)}
        title={t("addQafi")}
        legacy={true}
        isLoading={isModalLoading}
      >
        <AddQafi
          setAddModal={setAddModal}
          dispatch={dispatch}
          setReload={setReload}
          categoryId={activeCategory?.id}
          setIsLoading={setIsModalLoading}
        />
      </AddModal>
      {/* //**  Image Modal  */}
      <QafiPreviewer
        image={currentQafi}
        isOpen={qafiModal}
        onClose={() => {
          setQafiModal(false);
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
          moduleType={NOTIFICATION_MODULES.QAFI}
          categoryId={activeCategory?.id}
        />
      )}

    </Fragment>
  );
};

export default Qafi;
