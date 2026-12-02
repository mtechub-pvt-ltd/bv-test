import React, { useState, useRef, useEffect } from "react";
import { FaPlayCircle, FaExpand, FaCompress, FaBookmark, FaRegBookmark } from "react-icons/fa";
import { FaCopy, FaFlag, FaShare, FaRegThumbsUp, FaThumbsUp, FaRegComment, FaChevronLeft, FaChevronRight, FaThumbtack } from "react-icons/fa6";
import { useTopPin } from "../../hooks/useTopPin";
import { getTopSlideId } from "../../utils/topEntries";
import ReportItemModal from "../modal/ReportItemModal";
import { useSelector } from "react-redux";
import { useNavigate, useLocation } from "react-router-dom";
import { client } from "../../configs/client";
import { Toast } from "../../components/theme/Toast";
import ProfileCard from "../../components/card/ProfileCard";
import ItemStats from "./ItemStats";
import { nameElipse } from "../../utils/common/nameElipse";
import { copyLink } from "../../utils/copyLink";
import resolveMediaUrl from "../../utils/common/resolveMediaUrl";
import { firstGalleryImage } from "../../utils/common/firstGalleryImage";
import { useTranslation } from "../../utils/useTranslation";
import { isUserPremium } from "../../configs/subscriptionKeys";
import { getBadgeTier } from "../../utils/badgePlans";
import { NOTIFICATION_MODULES } from "../../app/features/user/global";
import { resolveSaveModuleName } from "../../utils/saveModule";
import { isVideoMediaUrl } from "../../utils/common/isVideoMediaUrl";
import { getItemAnyId } from "../../utils/profileNavigation";
import { formatMondoLocationLine } from "../../utils/mondoLocation";
import { allGalleryImageUrls } from "../../utils/common/firstGalleryImage";
import FullscreenMediaViewer from "./FullscreenMediaViewer";
import { useItemComments } from "../../hooks/useItemComments";
import extractCaptionUrl from "../../utils/common/extractCaptionUrl";

const TopRecord = ({
  video: videoProp,
  records,
  onSlideChange,
  textColor,
  bgColor,
  onOpen,
  onLike,
  onCommentsClick,
  onReport,
  onShare,
  onSave,
  disableSaveRedirect = false,
  likes,
  isLiked,
  commentsCount,
  compact,
  descriptionPosition = "top",
  showPlayIcon = false,
  showDescription = true,
  children,
  mediaWidth = 560,
  mediaHeight = 315,
  profileSubTitleSize = undefined,
  onProfileClick,
  moduleType,
  hideProfileRow = false,
  categoryId,
  /** Top List module key (see utils/topEntries.js TOP_MODULES). Enables the pin button. */
  moduleKey,
  /** When set, replaces the default image/video preview (e.g. Open Letters card beside comments). */
  primarySlot = null,
}) => {
  const { t } = useTranslation();
  const theme = useSelector((state) => state.theme);
  const authToken = useSelector((state) => state.auth?.token);
  const currentUserId = useSelector((state) => state.user?.user?.id || state.user?.user_id || state.user?.id);
  const currentUser = useSelector((state) => state.user?.user);
  const navigate = useNavigate();
  const location = useLocation();

  const useColoredBg = theme?.bgColor && !String(theme.bgColor).includes("white");
  const playBgClass = useColoredBg ? theme.bgColor : "bg-yellow-400";
  const playIconColor = useColoredBg ? "text-white" : (theme?.textColor || "text-yellow-500");

  const [isPlaying, setIsPlaying] = useState(false);
  const [topImgError, setTopImgError] = useState(false);
  const [viewMode, setViewMode] = useState("normal"); // normal | minimized | maximized
  const [isFullScreen, setIsFullScreen] = useState(false);

  // Normalize slides: support array of top records or single object
  // Pin is browser-only (localStorage). A pinned top is moved to the front of the carousel.
  const { pinnedId, pin, unpin } = useTopPin(moduleKey);

  const slides = React.useMemo(() => {
    const raw = records || videoProp;
    let list = [];
    if (Array.isArray(raw)) list = raw.filter(Boolean);
    else if (raw && Array.isArray(raw.items)) list = raw.items.filter(Boolean);
    else if (raw && typeof raw === "object") list = [raw];
    if (pinnedId && list.length > 1) {
      const i = list.findIndex((s) => getTopSlideId(s) === pinnedId);
      if (i > 0) list = [list[i], ...list.slice(0, i), ...list.slice(i + 1)];
    }
    return list;
  }, [records, videoProp, pinnedId]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const autoSlideTimerRef = useRef(null);

  useEffect(() => {
    if (currentIndex >= slides.length && slides.length > 0) {
      setCurrentIndex(0);
    }
  }, [slides.length, currentIndex]);

  const firstSlideId = slides[0]?.id || slides[0]?.video_id || slides[0]?.sports_id || slides[0]?.news_id || slides[0]?.gebc_id || slides[0]?.qafi_id || slides[0]?.post_id || slides[0]?.tour_id;
  useEffect(() => {
    setCurrentIndex(0);
    setIsPlaying(false);
  }, [firstSlideId]);

  // ---- Pin (browser-only, localStorage) ------------------------------------------------------
  // Pinned = stay on that top: the carousel no longer auto-scrolls. Unpin to resume.
  const pinnedIndex = pinnedId ? slides.findIndex((s) => getTopSlideId(s) === pinnedId) : -1;
  const isPinned = pinnedIndex !== -1;
  const canPin = Boolean(moduleKey) && slides.length > 1;

  // The pinned post is no longer one of the tops (admin changed the list): forget the pin.
  useEffect(() => {
    if (pinnedId && slides.length > 0 && pinnedIndex === -1) unpin();
  }, [pinnedId, pinnedIndex, slides.length, unpin]);

  // Come back on the pinned top (page load, tops refreshed).
  useEffect(() => {
    if (pinnedIndex !== -1) setCurrentIndex(pinnedIndex);
  }, [pinnedIndex, firstSlideId]);

  const currentSlideId = getTopSlideId(slides[currentIndex]);
  const isCurrentPinned = isPinned && currentSlideId === pinnedId;
  const togglePin = (e) => {
    e?.stopPropagation?.();
    if (!canPin || !currentSlideId) return;
    if (isCurrentPinned) unpin();
    else pin(currentSlideId);
  };

  // Auto-slide timer: slides one by one every 5 seconds.
  // Only with 2+ tops, and paused while a video plays, while hovered, or while a top is pinned.
  useEffect(() => {
    if (autoSlideTimerRef.current) {
      clearInterval(autoSlideTimerRef.current);
      autoSlideTimerRef.current = null;
    }
    if (slides.length <= 1 || isPlaying || isHovered || isPinned) return;

    autoSlideTimerRef.current = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, 5000);

    return () => {
      if (autoSlideTimerRef.current) {
        clearInterval(autoSlideTimerRef.current);
        autoSlideTimerRef.current = null;
      }
    };
  }, [slides.length, isPlaying, isHovered, isPinned, currentIndex]);

  const goToPrev = (e) => {
    e?.stopPropagation?.();
    if (slides.length <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const goToNext = (e) => {
    e?.stopPropagation?.();
    if (slides.length <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % slides.length);
  };

  // Preload top record images so slide transitions don't blink
  useEffect(() => {
    if (!slides || slides.length <= 1) return;
    slides.forEach((item) => {
      const candidate = item?.image || item?.thumbnail || item?.poster || item?.user_image;
      if (candidate && !isVideoMediaUrl(candidate)) {
        const src = resolveMediaUrl(candidate);
        if (src) {
          const img = new Image();
          img.src = src;
        }
      }
    });
  }, [slides]);

  // Current active record for the active slide
  const video = slides[currentIndex] || slides[0] || (videoProp && typeof videoProp === "object" ? videoProp : null);

  useEffect(() => {
    setIsPlaying(false);
    setTopImgError(false);
    if (typeof onSlideChange === "function" && video) {
      try {
        onSlideChange(currentIndex, video);
      } catch (e) {}
    }
  }, [currentIndex]);

  useEffect(() => {
    setTopImgError(false);
  }, [video?.gebc_id || video?.id || video?.image || video?.thumbnail]);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const videoRef = useRef(null);
  const fsRestoredRef = useRef(false);

  React.useEffect(() => {
    if (fsRestoredRef.current) return;

    try {
      const searchParams = new URLSearchParams(location.search);
      const hasUrlParam = searchParams.has("openFullscreen");
      const hasState = Boolean(location.state?.fromFullscreen);
      const hasSession =
        sessionStorage.getItem("fs_return_path") === (location.pathname + location.search) ||
        sessionStorage.getItem("fs_return_path") === location.pathname;

      if (!hasUrlParam && !hasState && !hasSession) return;

      const openFsId =
        searchParams.get("openFullscreen") ||
        (hasState ? location.state?.fullscreenItemId : null) ||
        (hasSession ? sessionStorage.getItem("fs_return_item") : null);

      const currentItemId = getItemAnyId(video);

      if (openFsId && currentItemId && String(openFsId) === String(currentItemId)) {
        fsRestoredRef.current = true;
        setFullscreenOpen(true);
        try {
          sessionStorage.removeItem("fs_return_item");
          sessionStorage.removeItem("fs_return_path");
          if (location.state?.fromFullscreen) {
            delete location.state.fromFullscreen;
            delete location.state.fullscreenItemId;
          }
          const url = new URL(window.location.href);
          url.searchParams.delete("openFullscreen");
          url.searchParams.delete("fromFs");
          url.searchParams.delete("fsItem");
          url.searchParams.delete("retPath");
          const cleanState = { ...window.history.state, usr: null };
          window.history.replaceState(cleanState, "", url.pathname + url.search);
        } catch (e) {}
      }
    } catch (err) {}
  }, [location.search, location.pathname, video]);

  const handleFullscreenOpen = (e) => {
    if (e?.stopPropagation) e.stopPropagation();
    if (e?.preventDefault) e.preventDefault();
    setFullscreenOpen(true);
  };

  const handleFullscreenClose = () => {
    fsRestoredRef.current = true;
    setFullscreenOpen(false);
    try {
      sessionStorage.removeItem("fs_return_item");
      sessionStorage.removeItem("fs_return_path");
      if (location.state?.fromFullscreen) {
        delete location.state.fromFullscreen;
        delete location.state.fullscreenItemId;
      }
      const url = new URL(window.location.href);
      url.searchParams.delete("openFullscreen");
      url.searchParams.delete("fromFs");
      url.searchParams.delete("fsItem");
      url.searchParams.delete("retPath");
      const cleanState = { ...window.history.state, usr: null };
      window.history.replaceState(cleanState, "", url.pathname + url.search);
    } catch (e) {}
  };

  // Hooks (must be declared before any conditional return)
  const itemComments = useItemComments({
    moduleType,
    item: video,
    autoFetch: false,
  });

  // Resolve the URL path used by /post/:module/:id so the fullscreen viewer
  // can "Open full page" link out to the existing PostDetailPage.
  const postDetailPath = (() => {
    const byModuleType = {
      [NOTIFICATION_MODULES.VIDEO]: "video-mania",
      [NOTIFICATION_MODULES.PIC_TOURS]: "pic-tours",
      [NOTIFICATION_MODULES.KID_VIDS]: "kid-vids",
      [NOTIFICATION_MODULES.QAFI]: "qafi",
      [NOTIFICATION_MODULES.GEBC]: "ebic",
      [NOTIFICATION_MODULES.NEWS]: "on-news",
      [NOTIFICATION_MODULES.MONDO_MARKET]: "mondo-market",
      [NOTIFICATION_MODULES.SPORTS]: "sports-&-sports",
      [NOTIFICATION_MODULES.CINEMATICS]: "cinematic",
      [NOTIFICATION_MODULES.TV_PROGMAX]: "tv-progmax",
      [NOTIFICATION_MODULES.FAN_STAR]: "fan-star-zone",
      [NOTIFICATION_MODULES.LEARNING_HOBBIES]: "learning-and-hobbies",
      [NOTIFICATION_MODULES.POST_LETTERS]: "open-letters",
    };
    if (moduleType && byModuleType[moduleType]) return byModuleType[moduleType];
    if (video?.video_id) return "video-mania";
    if (video?.tour_id || video?.pic_tour_id || video?.pic_tours_id) return "pic-tours";
    if (video?.news_id) return "on-news";
    if (video?.sports_id || video?.sport_id) return "sports-&-sports";
    if (video?.qafi_id) return "qafi";
    if (video?.gebc_id) return "ebic";
    if (video?.letter_id || video?.post_id) return "open-letters";
    if (video?.item_id || video?.mondo_market_id) return "mondo-market";
    if (isOpenLettersModule) return "open-letters";
    return null;
  })();

  const handleOpenDetail = () => {
    setFullscreenOpen(false);
    if (postDetailPath && itemId != null) {
      navigate(`/post/${postDetailPath}/${itemId}`, { state: { item: video } });
    } else if (typeof onOpen === "function") {
      onOpen(video);
    }
  };

  const isMondoMarket =
    moduleType === "item" ||
    moduleType === "MONDO_MARKET" ||
    moduleType === NOTIFICATION_MODULES.MONDO_MARKET;

  let previewImage;
  let playableVideoSrc;
  let effectiveShowPlayIcon;
  let posterImage;

  if (isMondoMarket) {
    previewImage =
      firstGalleryImage(video?.original_post?.images) ||
      firstGalleryImage(video?.images) ||
      video?.image ||
      video?.thumbnail ||
      video?.original_image ||
      video?.original_post?.image ||
      null;
    playableVideoSrc = null;
    effectiveShowPlayIcon = false;
    posterImage = previewImage;
  } else {
    const mediaType = String(video?.type || "").toLowerCase();
    const candidateImage =
      video?.thumbnail ||
      video?.image ||
      video?.original_thumbnail ||
      video?.original_image ||
      video?.original_post?.thumbnail ||
      video?.original_post?.image ||
      firstGalleryImage(video?.images) ||
      firstGalleryImage(video?.original_post?.images) ||
      null;

    playableVideoSrc =
      mediaType === "image"
        ? null
        : video?.video ||
          video?.videoUrl ||
          video?.url ||
          video?.link ||
          video?.file ||
          video?.original_video ||
          video?.original_post?.video ||
          (isVideoMediaUrl(candidateImage) ? candidateImage : null);

    effectiveShowPlayIcon =
      mediaType === "video" || showPlayIcon || Boolean(playableVideoSrc);

    posterImage =
      candidateImage && !isVideoMediaUrl(candidateImage)
        ? candidateImage
        : null;
  }

  React.useEffect(() => {
    setIsPlaying(false);
  }, [video?.id, video?.video_id, video?.sports_id, video?.sport_id, video?.news_id]);

  const handleOpen = () => {
    if (effectiveShowPlayIcon && playableVideoSrc) {
      setIsPlaying(true);
    } else if (typeof onOpen === "function") {
      onOpen(video);
    }
  };

  const handlePlayClick = (e) => {
    if (e && e.stopPropagation) e.stopPropagation();
    if (playableVideoSrc) {
      setIsPlaying(true);
    } else if (typeof onOpen === "function") {
      onOpen(video);
    }
  };

  const toggleFullscreen = () => {
    const el = videoRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      const req = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
      if (req) req.call(el);
    } else {
      const exit = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
      if (exit) exit.call(document);
    }
  };

  React.useEffect(() => {
    const onFs = () => setIsFullScreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const handleMediaClick = () => {
    if (isPlaying) return;
    if (typeof onOpen === "function") onOpen(video);
  };

  const computedMediaHeight = (() => {
    if (viewMode === "minimized") return Math.max(120, Math.floor((mediaHeight || 360) / 2));
    if (viewMode === "maximized") return Math.max(600, Math.floor((mediaHeight || 360) * 1.6));
    return mediaHeight;
  })();

  // Large screens: ~45% taller for the default/short media sizes (315 -> ~457px). Tall (portrait/square) media keep their size.
  const computedMediaHeightLg =
    (mediaHeight || 315) < 400 ? Math.round((mediaHeight || 315) * 1.45) : computedMediaHeight;

  const gridColumnsStyle =
    viewMode === "maximized" ? `100%` : `${mediaWidth}px 1fr`;

  const isMaximized = viewMode === "maximized";
  const isOpenLettersModule =
    moduleType === NOTIFICATION_MODULES.POST_LETTERS;

  const handleCopy = () => {
    try {
      copyLink(video, moduleType);
    } catch (e) {
      // swallow
    }
  };

  const [showReportModal, setShowReportModal] = React.useState(false);
  const [isSaved, setIsSaved] = React.useState(false);

  React.useEffect(() => {
    
    const bookmarked = Boolean(
      video?.is_saved ||
      video?.saved ||
      video?.isSaved ||
      video?.is_saved_by_user ||
      video?.saved_by_me ||
      video?.original_post?.is_saved
    );
    setIsSaved(bookmarked);
  }, [video]);

  const handleSave = (e) => {
    e?.stopPropagation?.();
    // optimistic update
    const prev = isSaved;
    setIsSaved(!prev);

    (async () => {
      const module =
        resolveSaveModuleName(moduleType) ||
        resolveSaveModuleName(
          video?.news_id
            ? "on-news"
            : video?.qafi_id
            ? "qafi"
            : video?.gebc_id
            ? "ebic"
            : video?.sports_id || video?.sport_id
            ? "sports"
            : video?.item_id || video?.mondo_market_id
            ? "mondo-market"
            : video?.pic_tour_id || video?.pic_tours_id || video?.tour_id
            ? "pic-tours"
            : video?.video_id || video?.video
            ? "video-mania"
            : ""
        );
      if (!module) {
        setIsSaved(prev);
        Toast("error", t("errorDuringBookmarking") || "Save is not available for this module");
        return;
      }
      const module_item_id = (
        video?.sports_id ||
        video?.sport_id ||
        video?.video_id || 
        video?.item_id || 
        video?.mondo_market_id || 
        video?.pic_tour_id || 
        video?.pic_tours_id || 
        video?.news_id || 
          video?.qafi_id || 
          video?.letter_id || 
        video?.post_id || 
        video?.tour_id || 
          video?.gebc_id || 
        video?.id ||
        video?.top_id
      ) || null;

      const payload = {
        user_id: currentUserId || null,
        module,
        module_item_id,
        main_category_id: (
          categoryId || 
          video?.main_category_id || 
          video?.category_id || 
          video?.sub_category_parent_id || 
          video?.menu_id || 
          video?.original_post?.main_category_id || 
          video?.original_post?.category_id || 
          video?.disc_category ||
          null
        ),
      };

      try {
        await client.post(`/save/toggle`, payload, { headers: { Authorization: `Bearer ${authToken}` } });
      } catch (err) {
        console.error("Failed to toggle save:", err);
        setIsSaved(prev);
        Toast("error", err?.message || "Failed to update saved state");
        return;
      }

      // Keep the local video object's save flags in sync so the useEffect
      // above (which resets from video.is_saved on every render) can't roll
      // the optimistic state back to the server's stale value.
      if (video && typeof video === "object") {
        video.is_saved = !prev;
        video.saved = !prev;
        video.isSaved = !prev;
        video.is_saved_by_user = !prev;
        video.saved_by_me = !prev;
      }

      if (typeof onSave === "function") {
        try { onSave(video, !prev); } catch (err) { }
      }
      Toast("success", !prev ? (t("saved") || "Saved") : (t("unsaved") || "Removed from saved"));

      // TopRecord save action should only toggle saved state in place.
    })();
  };
  const isEmojiText = (val) =>
    typeof val === "string" &&
    /\p{Extended_Pictographic}/u.test(val) &&
    !/^(https?:)?\/\//i.test(val) &&
    !val.startsWith("/");
  const itemId =
    video?.post_id ||
    video?.gebc_id ||
    video?.video_id ||
    video?.tour_id ||
    video?.pic_tour_id ||
    video?.news_id ||
    video?.sports_id ||
    video?.sport_id ||
    video?.qafi_id ||
    video?.letter_id ||
    video?.mondo_market_id ||
    video?.item_id ||
    video?.top_id ||
    video?.pic_tours_id ||
    video?.id;
  const reportedUserId =
    video?.gebc_id ||
    video?.user_id ||
    video?.userid ||
    video?.userId ||
    video?.created_by ||
    video?.author_id ||
    video?.author ||
    video?.uploader_id ||
    video?.owner_id ||
    video?.tour_id ||
    video?.pic_tour_id ||
    video?.pic_tours_id ||
    video?.id ||
    0;

  // Build the fullscreen-viewer props just before the render so all the
  // derived values (effectiveShowPlayIcon, playableVideoSrc, posterImage,
  // previewImage, isSaved, itemId, handlers) are already defined.

  // Resolve the gallery set for image-only modules (Mondo Market, Pic Tours).
  const fullscreenGallery = (() => {
    const sources = [];
    if (isMondoMarket || moduleType === NOTIFICATION_MODULES.PIC_TOURS) {
      const originalImages = video?.original_post?.images;
      const images = video?.images;
      if (Array.isArray(originalImages) && originalImages.length > 0) {
        sources.push(...allGalleryImageUrls(originalImages));
      }
      if (Array.isArray(images) && images.length > 0) {
        sources.push(...allGalleryImageUrls(images));
      }
    }
    if (sources.length <= 1) return null;
    return Array.from(new Set(sources));
  })();

  const fullscreenMediaUrl = fullscreenGallery
    ? fullscreenGallery[0]
    : (effectiveShowPlayIcon && playableVideoSrc) || (!effectiveShowPlayIcon && video?.video)
      ? playableVideoSrc || video?.video
      : posterImage || previewImage;
  const fullscreenMediaType =
    !fullscreenGallery && (effectiveShowPlayIcon || (playableVideoSrc && isVideoMediaUrl(playableVideoSrc)))
      ? "video"
      : "image";

  const fullscreenProps = {
    isOpen: fullscreenOpen,
    onClose: handleFullscreenClose,
    media: fullscreenMediaUrl,
    mediaType: fullscreenMediaType,
    gallery: fullscreenGallery || null,
    poster: posterImage,
    captionUrl: extractCaptionUrl(video),
    likes: Number(likes) || 0,
    comments: itemComments.comments,
    commentsCount: Math.max(Number(commentsCount) || 0, itemComments.commentsCount || 0),
    isCommentsLoading: itemComments.isLoading,
    commentsError: itemComments.error,
    onCommentSubmit: itemComments.addComment,
    onFetchComments: itemComments.fetchComments,
    isLiked: Boolean(isLiked),
    onLike: (e) => {
      if (e?.stopPropagation) e.stopPropagation();
      // views pass handlers shaped (event) => ..., so the event goes first
      if (typeof onLike === "function") onLike(e?.stopPropagation ? e : { stopPropagation() {}, preventDefault() {} }, video);
    },
    onSave: (e) => {
      if (e?.stopPropagation) e.stopPropagation();
      handleSave(e);
    },
    isSaved,
    onReport: (e) => {
      if (e?.stopPropagation) e.stopPropagation();
      if (typeof onReport === "function") {
        onReport(video);
      } else {
        setShowReportModal(true);
      }
    },
    onCopy: () => handleCopy(),
    onShare: (e) => {
      if (e?.stopPropagation) e.stopPropagation();
      if (typeof onShare === "function") onShare(video, e);
    },
    onOpenDetail: handleOpenDetail,
    userName: video?.username || video?.name || video?.user_name || video?.author,
    userImage: video?.profile_image || video?.user_image || video?.userimage,
    userId: video?.user_id || video?.userid || video?.created_by || video?.author_id || video?.id,
    author: typeof video?.user === "object" ? video.user : (typeof video?.author === "object" ? video.author : video),
    badgeTier:
      getBadgeTier(video?.user) ||
      getBadgeTier(video?.author) ||
      getBadgeTier(video?.user_details) ||
      getBadgeTier(video),
    onProfileClick: (targetUser, extraState) => {
      const uId =
        (typeof targetUser === "string" || typeof targetUser === "number")
          ? targetUser
          : (typeof targetUser === "object" ? targetUser?.id || targetUser?.user_id || targetUser?.userId : null) ||
            video?.user_id || video?.userid || video?.created_by || video?.author_id || video?.id;

      const currentItemId = getItemAnyId(video);

      if (currentItemId) {
        try {
          sessionStorage.setItem("fs_return_item", String(currentItemId));
          sessionStorage.setItem("fs_return_path", location.pathname + location.search);
        } catch (err) {}
      }

      const navState = {
        fromFullscreen: true,
        fullscreenItemId: currentItemId,
        returnPath: location.pathname + location.search,
        ...(extraState || {}),
      };

      if (uId) {
        navigate(`/profile/${uId}?fromFs=1&fsItem=${currentItemId || ""}&retPath=${encodeURIComponent(location.pathname + location.search)}`, { state: navState });
      }
    },
    title: video?.title || video?.name || "",
    description: video?.description || video?.content || "",
    itemsList: video?.sub_category_items || video?.related_items || [video],
    moduleType: moduleType,
  };

  const getSlideMediaCandidate = (item) => {
    if (!item) return null;
    if (isMondoMarket) {
      return (
        firstGalleryImage(item?.original_post?.images) ||
        firstGalleryImage(item?.images) ||
        item?.image ||
        item?.thumbnail ||
        item?.original_image ||
        item?.original_post?.image ||
        null
      );
    }
    return (
      item?.thumbnail ||
      item?.image ||
      item?.original_thumbnail ||
      item?.original_image ||
      item?.original_post?.thumbnail ||
      item?.original_post?.image ||
      firstGalleryImage(item?.images) ||
      firstGalleryImage(item?.original_post?.images) ||
      item?.poster ||
      null
    );
  };

  const renderSlideMedia = (slideItem, sIdx) => {
    let mediaCandidate = getSlideMediaCandidate(slideItem);
    const slidePlayableVideo =
      slideItem?.video ||
      slideItem?.videoUrl ||
      slideItem?.url ||
      slideItem?.link ||
      slideItem?.file ||
      slideItem?.original_video ||
      slideItem?.original_post?.video;

    if (!mediaCandidate && !effectiveShowPlayIcon) {
      mediaCandidate = slidePlayableVideo || slideItem?.image || slideItem?.thumbnail;
    }

    if (
      moduleType === "GEBC" &&
      isEmojiText(mediaCandidate)
    ) {
      return (
        <div className="w-full h-full flex items-center justify-center bg-gray-50 dark:bg-dark_bg_3 select-none">
          <span className="text-8xl md:text-9xl leading-none">{mediaCandidate}</span>
        </div>
      );
    }

    const imageSrc = mediaCandidate ? resolveMediaUrl(mediaCandidate) : null;
    if (imageSrc && !isVideoMediaUrl(imageSrc) && !topImgError) {
      return (
        <img
          src={imageSrc}
          alt={slideItem?.title || slideItem?.name || "media"}
          onError={() => {
            if (sIdx === currentIndex) setTopImgError(true);
          }}
          className="w-full h-full object-cover select-none pointer-events-none"
          loading={sIdx === 0 ? "eager" : "lazy"}
        />
      );
    }

    const rawVideoSrc = resolveMediaUrl(slidePlayableVideo);
    if (rawVideoSrc) {
      const videoPreviewSrc = rawVideoSrc.includes("#t=") ? rawVideoSrc : `${rawVideoSrc}#t=0.1`;
      return (
        <video
          key={videoPreviewSrc}
          src={videoPreviewSrc}
          className="w-full h-full object-cover bg-black pointer-events-none"
          muted
          preload="metadata"
          playsInline
        />
      );
    }

    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-gray-100 dark:bg-dark_bg_2 text-gray-400">
        <svg className="w-16 h-16 opacity-30 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <span className="text-sm font-medium opacity-50 px-4 text-center">
          {nameElipse(slideItem?.name || slideItem?.title || slideItem?.description || t("media") || "Media", 40)}
        </span>
      </div>
    );
  };

  return (
    <div className="-mt-1 w-full">
      <div
        className={`w-full flex flex-col ${
          isMaximized ? "" : "lg:grid lg:grid-rows-[auto_auto]"
        } lg:gap-5`}
        style={isMaximized ? {} : { gridTemplateColumns: gridColumnsStyle }}
      >
        {/* media (large) - sits in column 1 row 1 */}
        <div className="w-full lg:col-start-1 lg:row-start-1">
          <div
            className={`w-full ${primarySlot ? "bg-transparent" : "bg-gray-100"} rounded overflow-hidden relative ${primarySlot || isPlaying ? "" : "cursor-pointer"} transition-all duration-200 group ${primarySlot ? "h-auto min-h-0" : viewMode === "normal" ? "lg:!h-[var(--top-h-lg)]" : ""}`}
            onClick={primarySlot ? undefined : handleMediaClick}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            style={
              primarySlot && viewMode === "normal"
                ? undefined
                : {
                    height: `${computedMediaHeight}px`,
                    // Taller card on large screens so more comments fit beside the media.
                    ...(viewMode === "normal" && !primarySlot ? { "--top-h-lg": `${computedMediaHeightLg}px` } : {}),
                  }
            }
          >
            {/* Fullscreen overlay control & slide counter */}
            {(
            <div className="absolute right-3 top-3 flex items-center gap-2 z-20">
              {slides.length > 1 && (
                <span className="bg-black/60 backdrop-blur-sm text-white font-bold text-xs px-2.5 py-1 rounded-full shadow select-none">
                  {currentIndex + 1}/{slides.length}
                </span>
              )}
              {/* Pin: stops the auto-scroll (saved in this browser only) */}
              {canPin && (
                <button
                  type="button"
                  onClick={togglePin}
                  aria-pressed={isCurrentPinned}
                  aria-label={isCurrentPinned ? "Unpin this top" : "Pin this top"}
                  title={
                    isCurrentPinned
                      ? t("unpin") || "Unpin (resume auto-scroll)"
                      : t("pin") || "Pin (stop auto-scroll)"
                  }
                  className={`p-1.5 rounded shadow-md ring-1 transition-transform hover:scale-105 active:scale-95 pointer-events-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    isCurrentPinned
                      ? "bg-yellow-400 text-gray-900 ring-yellow-500/40"
                      : "bg-black/60 text-white ring-white/20 hover:bg-black/80"
                  }`}
                >
                  <FaThumbtack className={`w-4 h-4 transition-transform ${isCurrentPinned ? "" : "-rotate-45"}`} />
                </button>
              )}
              {/* Open the in-app fullscreen viewer (TikTok-style). */}
              <button
                type="button"
                onClick={handleFullscreenOpen}
                aria-label="open-fullscreen"
                title={t("openFullscreen") || "Open fullscreen"}
                className="bg-yellow-400 hover:bg-yellow-300 text-gray-900 p-1.5 rounded shadow-md ring-1 ring-yellow-500/30 transition-transform hover:scale-105 active:scale-95 pointer-events-auto"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                  <path d="M7 14H5v5h5v-2H7v-3zm0-4h2V7h3V5H7v5zm10 8h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z" />
                </svg>
              </button>
            </div>
            )}
            {primarySlot ? (
              <div
                className={`w-full min-h-0 overflow-y-auto overflow-x-hidden flex justify-start items-start p-0 bg-transparent ${
                  viewMode === "normal" ? "max-h-[min(88vh,920px)]" : ""
                }`}
                style={{
                  width: "100%",
                  ...(viewMode !== "normal" ? { height: `${computedMediaHeight}px` } : {}),
                }}
              >
                {primarySlot}
              </div>
            ) : isPlaying && playableVideoSrc ? (
              <video
                ref={videoRef}
                src={resolveMediaUrl(playableVideoSrc)}
                autoPlay
                controls
                className="w-full h-full object-cover bg-black relative z-10"
              />
            ) : (
              <>
                {/* Horizontal sliding track for carousel slides */}
                <div
                  className="flex w-full h-full transition-transform duration-500 ease-out"
                  style={{ transform: `translateX(-${currentIndex * 100}%)` }}
                >
                  {slides.map((slideItem, sIdx) => (
                    <div
                      key={slideItem?.id || slideItem?.video_id || slideItem?.sports_id || slideItem?.news_id || slideItem?.gebc_id || slideItem?.qafi_id || slideItem?.post_id || slideItem?.tour_id || sIdx}
                      className="min-w-full w-full h-full relative shrink-0 overflow-hidden bg-black flex items-center justify-center select-none"
                    >
                      {renderSlideMedia(slideItem, sIdx)}
                    </div>
                  ))}
                </div>

                <div className="absolute left-3 bottom-3 bg-black/55 backdrop-blur-sm text-white text-xs sm:text-sm px-2.5 py-1 rounded max-w-[65%] truncate z-20 pointer-events-none select-none">
                  {nameElipse(video?.name || video?.title || video?.username, 30)}
                </div>

                {effectiveShowPlayIcon && (
                  <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
                    <button
                      type="button"
                      onClick={handlePlayClick}
                      className={`${playBgClass} rounded-full p-3 drop-shadow-lg pointer-events-auto hover:scale-110 active:scale-95 transition-transform`}
                      aria-label="play-video"
                      title={t("play")}
                    >
                      <FaPlayCircle className={`w-6 h-6 ${playIconColor}`} />
                    </button>
                  </div>
                )}
              </>
            )}

            {/* Fullscreen control when playing */}
            {isPlaying && (
              <div className="absolute right-12 top-3 z-30">
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); toggleFullscreen(); }}
                  className="bg-white/80 hover:bg-white text-gray-700 p-1 rounded shadow-sm pointer-events-auto"
                  aria-label="fullscreen"
                  title={isFullScreen ? t("exitFullscreen") : t("fullscreen")}
                >
                  {isFullScreen ? <FaCompress className="w-4 h-4" /> : <FaExpand className="w-4 h-4" />}
                </button>
              </div>
            )}

            {/* Carousel Navigation Buttons (Previous & Next) */}
            {slides.length > 1 && !isPlaying && (
              <>
                <button
                  type="button"
                  onClick={goToPrev}
                  aria-label="Previous slide"
                  title={t("previous") || "Previous"}
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-full bg-black/60 hover:bg-black/85 text-white backdrop-blur-md shadow-lg border border-white/20 transition-all duration-200 hover:scale-110 active:scale-95 cursor-pointer pointer-events-auto"
                >
                  <FaChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={goToNext}
                  aria-label="Next slide"
                  title={t("next") || "Next"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-full bg-black/60 hover:bg-black/85 text-white backdrop-blur-md shadow-lg border border-white/20 transition-all duration-200 hover:scale-110 active:scale-95 cursor-pointer pointer-events-auto"
                >
                  <FaChevronRight className="w-4 h-4" />
                </button>
              </>
            )}

            {/* Slide indicator dots */}
            {slides.length > 1 && !isPlaying && (
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-20 bg-black/50 backdrop-blur-sm px-3 py-1.5 rounded-full pointer-events-auto select-none">
                {slides.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCurrentIndex(idx);
                    }}
                    className={`transition-all duration-300 rounded-full cursor-pointer ${
                      currentIndex === idx
                        ? "w-6 h-2 bg-yellow-400 shadow-sm"
                        : "w-2 h-2 bg-white/60 hover:bg-white"
                    }`}
                    aria-label={`Slide ${idx + 1}`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right column: span both rows on lg; description (top), comments (scrollable), input (pinned bottom) */}
        <div
          className={`w-full ${
            isMaximized
              ? ""
              : "lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:border-l lg:relative lg:min-h-0 lg:min-w-0"
          }`}
        >
          {/** small screens: description and children render in original flow above **/}
          <div className="block lg:hidden">
            {showDescription && descriptionPosition === "top" && (
              <div className="text-sm mb-3 break-words whitespace-pre-line">{video?.description}</div>
            )}
            {children}
          </div>

          {/** large screens: description + comments (scroll) on top; flex spacer; comment input pinned to bottom (same baseline as profile row in col 1) **/}
          {/* Not maximized: the column is absolutely positioned inside the grid cell so its content
              (comments loading, different descriptions per slide) can never change the card height.
              The card height comes only from the media + profile row; comments scroll inside it. */}
          <div
            className={`hidden lg:flex lg:flex-col lg:min-h-0 lg:min-w-0 ${
              isMaximized ? "lg:h-full" : "lg:absolute lg:inset-y-0 lg:right-0 lg:left-5"
            }`}
          >
            {showDescription && descriptionPosition === "top" && (
              <div className="text-sm mb-3 break-words whitespace-pre-line shrink-0 max-h-24 overflow-y-auto">{video?.description}</div>
            )}

            <div
              className={`w-full overflow-y-auto min-h-0 ${
                isMaximized ? "shrink-0 max-h-[min(50vh,440px)]" : "flex-1 basis-0"
              }`}
            >
              {(() => {
                const arr = React.Children.toArray(children);
                if (arr.length === 0) return null;
                const rest = arr.slice(0, arr.length - 1);
                // Description above + Comments/Newest row + avatars share one left edge.
                // Only strip padding on direct wrappers from modules (not nested chips).
                const restClass = "space-y-3 [&>.px-2]:!px-0 [&>h3]:mb-0 [&>div:first-child]:mb-0";
                return <div className={restClass}>{rest}</div>;
              })()}
            </div>

            {isMaximized && <div className="flex-1 min-h-0 min-w-0 basis-0" aria-hidden="true" />}

            <div className="mt-3 w-full flex-shrink-0">
              {(() => {
                const arr = React.Children.toArray(children);
                if (arr.length === 0) return null;
                const last = arr[arr.length - 1];
                return <div>{last}</div>;
              })()}
            </div>
          </div>
        </div>

        {/* profile row (left) - column 1 row 2 */}
        {!hideProfileRow && (
        <div
          className={`mt-3 lg:mt-0 lg:col-start-1 lg:row-start-2 w-full min-w-0 ${
            isOpenLettersModule ? "border-b-4 border-yellow-500 pb-2" : ""
          }`}
        >
          <ProfileCard
            title={video?.username || video?.name}
            image={video?.profile_image || video?.user_image || video?.userimage}
            date={video?.created_at || video?.date || video?.top_added_date}
            country={video?.country || (video?.original_post && video.original_post.country) || null}
            country_code={video?.country_code || (video?.original_post && video.original_post.country_code) || null}
            locationLine={isMondoMarket ? formatMondoLocationLine(video) : null}
            subTitleSize={profileSubTitleSize}
            compact={compact}
            onProfileClick={onProfileClick}
            isPremium={isUserPremium(video) || isUserPremium(video?.original_post)}
            badgeTier={
              getBadgeTier(video?.user) ||
              getBadgeTier(video?.author) ||
              getBadgeTier(video) ||
              getBadgeTier(video?.original_post) ||
              (currentUserId && (String(video?.user_id || video?.userid || video?.created_by || video?.author_id || video?.id) === String(currentUserId)) ? getBadgeTier(currentUser) : null)
            }
            controls={(
              <div className="flex items-center gap-5 sm:gap-8 md:gap-10 text-xs text-gray-600">
                <button
                  type="button"
                  onClick={(e) => {
                    if (typeof onLike === "function") onLike(e, video);
                  }}
                  className="inline-flex items-center gap-2 text-xs sm:text-sm text-gray-700 dark:text-white hover:text-gray-900 shrink-0"
                  aria-pressed={Boolean(isLiked ?? video?.is_liked ?? video?.isLiked)}
                >
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-800">
                    {(isLiked ?? video?.is_liked ?? video?.isLiked) ? (
                      <FaThumbsUp className="w-4 h-4 text-yellow-500" />
                    ) : (
                      <FaRegThumbsUp className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                    )}
                  </span>
                  <span className="font-semibold text-xs sm:text-sm text-gray-700 dark:text-white">
                    {(() => {
                      const num = Number(likes ?? video?.total_likes ?? video?.likes ?? video?.likes_count) || 0;
                      if (num >= 1000000) return `${(num / 1000000).toFixed(1).replace(/\.0$/, "")}M`;
                      if (num >= 1000) return `${(num / 1000).toFixed(num >= 10000 ? 0 : 1).replace(/\.0$/, "")}k`;
                      return String(num);
                    })()}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    if (typeof onCommentsClick === "function") onCommentsClick(video, e);
                  }}
                  className="inline-flex items-center gap-2 text-xs sm:text-sm text-gray-700 dark:text-white hover:text-gray-900 shrink-0"
                >
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-800">
                    <FaRegComment className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                  </span>
                  <span className="font-semibold text-xs sm:text-sm text-gray-700 dark:text-white">
                    {(() => {
                      const num = Number(video?.comment_count ?? video?.total_comments ?? commentsCount) || 0;
                      if (num >= 1000000) return `${(num / 1000000).toFixed(1).replace(/\.0$/, "")}M`;
                      if (num >= 1000) return `${(num / 1000).toFixed(num >= 10000 ? 0 : 1).replace(/\.0$/, "")}k`;
                      return String(num);
                    })()}
                  </span>
                </button>

                {typeof onShare === "function" && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onShare(video);
                    }}
                    className="inline-flex items-center gap-2 text-sm text-gray-600 dark:text-white hover:text-gray-800"
                    aria-label="share"
                    title={t("share")}
                  >
                    <FaShare className="w-5 h-5" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-2 text-sm text-gray-600 dark:text-white hover:text-gray-800"
                  aria-label="copy-link"
                >
                  <FaCopy className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={handleSave}
                  className={`inline-flex items-center gap-2 text-sm transition-colors ${
                    isSaved
                      ? "text-yellow-500 hover:text-yellow-600"
                      : "text-gray-400 dark:text-white hover:text-yellow-500"
                  }`}
                  aria-label={isSaved ? "unsave-item" : "save-item"}
                  title={isSaved ? t("saved") : t("save")}
                >
                  {isSaved ? (
                    <FaBookmark className="w-5 h-5" />
                  ) : (
                    <FaRegBookmark className="w-5 h-5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (typeof onReport === "function") {
                      onReport(video);
                    } else {
                      setShowReportModal(true);
                    }
                  }}
                  className="inline-flex items-center gap-2 text-sm text-gray-400 dark:text-white hover:text-red-500 transition-colors"
                  aria-label="report-item"
                  title={t("reportItem")}
                >
                  <FaFlag className="w-5 h-5" />
                </button>
              </div>
            )}
          />
        </div>
        )}

        {/* comments/input are rendered in the right column span above (no duplicate rendering here) */}
      </div>
      {showReportModal && (
        <ReportItemModal
          isOpen={showReportModal}
          onClose={() => setShowReportModal(false)}
          moduleType={moduleType}
          itemId={itemId}
          reportedUserId={reportedUserId}
        />
      )}

      <FullscreenMediaViewer {...fullscreenProps} />
    </div>
  );
};

export default TopRecord;

