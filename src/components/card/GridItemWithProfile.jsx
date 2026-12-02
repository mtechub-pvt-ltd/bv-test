import React, { useState, useEffect, useRef } from "react";
import ThumbnailCard from "./ThumbnailCard";
import ProfileCardGrid from "./ProfileCardGrid";
import { FaCopy } from "react-icons/fa6";
import { useNavigate, useLocation } from "react-router-dom";
import { copyLink } from "../../utils/copyLink";
import resolveMediaUrl from "../../utils/common/resolveMediaUrl";
import { firstGalleryImage, allGalleryImageUrls } from "../../utils/common/firstGalleryImage";
import ReportItemModal from "../modal/ReportItemModal";
import ReportUserModal from "../modal/ReportUserModal";
import FullscreenMediaViewer from "../ui/FullscreenMediaViewer";
import { NOTIFICATION_MODULES } from "../../app/features/user/global";
import LetterGridItem from "./LetterGridItem";
import { useSelector } from "react-redux";
import { isUserPremium } from "../../configs/subscriptionKeys";
import { client } from "../../configs/client";
import { Toast } from "../../components/theme/Toast";
import { useTranslation } from "../../utils/useTranslation";
import { resolveSaveModuleName } from "../../utils/saveModule";
import { resolveModuleMedia } from "../../utils/common/resolveModuleMedia";
import { isVideoMediaUrl } from "../../utils/common/isVideoMediaUrl";
import { formatMondoPrice } from "../../utils/formatMondoPrice";
import { useItemComments } from "../../hooks/useItemComments";
import { getBadgeTier } from "../../utils/badgePlans";
import { getItemAnyId } from "../../utils/profileNavigation";
import extractCaptionUrl from "../../utils/common/extractCaptionUrl";


const GridItemWithProfile = ({ item, onClick, onLike, onCommentsClick, onShare: onShareProp, onReport, moduleType, categoryId, featured = false, hideStats = false, itemsList = null }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [showReportModal, setShowReportModal] = useState(false);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const fsRestoredRef = useRef(false);
  const { t } = useTranslation();

  // Auto-open fullscreen mode if returning from Profile page that was opened from Fullscreen mode
  useEffect(() => {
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

      const currentItemId = getItemAnyId(item);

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
  }, [location.search, location.pathname, item]);

  // Hooks (must be declared before any conditional return)
  const itemComments = useItemComments({ moduleType, item });

  const authToken = useSelector((state) => state.auth?.token);
  const currentUserId = useSelector((state) => state.user?.user?.id || state.user?.user_id || state.user?.id);
  const [isSaved, setIsSaved] = useState(Boolean(item?.is_saved || item?.saved || item?.is_saved_by_user || item?.saved_by_me || item?.original_post?.is_saved));

  useEffect(() => {
    setIsSaved(Boolean(item?.is_saved || item?.saved || item?.is_saved_by_user || item?.saved_by_me || item?.original_post?.is_saved));
  }, [item]);

  const handleSave = async (e) => {
    e?.stopPropagation?.();
    const prev = isSaved;
    setIsSaved(!prev);

    const module =
      resolveSaveModuleName(moduleType) ||
      resolveSaveModuleName(
        item?.news_id
          ? "on-news"
          : item?.qafi_id
          ? "qafi"
          : item?.gebc_id
          ? "ebic"
          : item?.sports_id || item?.sport_id
          ? "sports"
          : item?.item_id || item?.mondo_market_id
          ? "mondo-market"
          : item?.pic_tour_id || item?.pic_tours_id || item?.tour_id
          ? "pic-tours"
          : item?.video_id || item?.video
          ? "video-mania"
          : item?.mass_app_id
          ? "mass-app"
          : ""
      );
    if (!module) {
      setIsSaved(prev);
      Toast("error", t("errorDuringBookmarking") || "Save is not available for this module");
      return;
    }
    const module_item_id = (
      item?.sports_id ||
      item?.sport_id ||
      item?.video_id || 
      item?.item_id || 
      item?.mondo_market_id || 
      item?.pic_tour_id || 
      item?.pic_tours_id || 
      item?.news_id || 
      item?.qafi_id || 
      item?.letter_id || 
      item?.post_id || 
      item?.tour_id || 
      item?.gebc_id || 
      item?.mass_app_id ||
      item?.id ||
      item?.top_id
    ) || null;

    const payload = {
      user_id: currentUserId || null,
      module,
      module_item_id,
      main_category_id: (
        categoryId || 
        item?.main_category_id || 
        item?.category_id || 
        item?.sub_category_parent_id || 
        item?.menu_id || 
        item?.original_post?.main_category_id || 
        item?.original_post?.category_id || 
        item?.disc_category ||
        null
      ),
    };

    try {
      await client.post(`/save/toggle`, payload, { headers: { Authorization: `Bearer ${authToken}` } });
    } catch (err) {
      console.error("Failed to toggle save (grid):", err);
      setIsSaved(prev);
      Toast("error", err?.message || t("errorDuringBookmarking") || "Failed to update saved state");
      return;
    }

    // Keep the item object's save flags in sync so the in-card bookmark icon
    // (rendered by ProfileCardGrid) reflects the new state without waiting for
    // a server refresh.
    if (item && typeof item === "object") {
      item.is_saved = !prev;
      item.saved = !prev;
      item.is_saved_by_user = !prev;
      item.saved_by_me = !prev;
    }

    Toast("success", !prev ? (t("saved") || "Saved") : (t("unsaved") || "Removed from saved"));
  };
  const extractUrl = (v) => {
    if (!v) return null;
    if (typeof v === "string") return v;
    if (typeof v === "object") {
      return (
        v.secure_url ||
        v.url ||
        v.path ||
        v.thumbnail ||
        v.image ||
        v.thumb ||
        v.file ||
        v.file_url ||
        v.videoUrl ||
        v.video ||
        null
      );
    }
    return null;
  };

  const extractCount = (obj, fields) => {
    if (!obj) return 0;
    for (const field of fields) {
      const val = obj[field];
      if (val !== undefined && val !== null) {
        if (Array.isArray(val)) return val.length;
        if (typeof val === "number") return val;
        if (typeof val === "string" && !isNaN(Number(val))) return Number(val);
      }
    }
    return 0;
  };

  const likeFields = [
    "likes",
    "likes_count",
    "total_likes",
    "totalLikes",
    "TotalLikes",
    "like_count",
    "LikeCount",
  ];
  const commentFields = [
    "comments",
    "comments_count",
    "total_comments",
    "totalComments",
    "comment_count",
    "TotalComments",
    "count",
    "Comments",
  ];

  const isMondo =
    moduleType === "item" ||
    moduleType === "MONDO_MARKET" ||
    moduleType === NOTIFICATION_MODULES.MONDO_MARKET;

  let displayImage;
  let videoSrc = null;
  let showPlayIcon = false;

  if (isMondo) {
    // Mondo Market: image gallery only — never treat as video
    displayImage =
      firstGalleryImage(item?.original_post?.images) ||
      firstGalleryImage(item?.images) ||
      extractUrl(item?.original_post?.image) ||
      extractUrl(item?.image) ||
      null;
  } else {
    const imageCandidates = [
      item?.original_thumbnail,
      item?.original_image,
      (item?.original_post && (item.original_post.thumbnail || item.original_post.image || item.original_post.file || item.original_post.video)),
      firstGalleryImage(item?.original_post?.images),
      item?.thumbnail,
      item?.image,
      item?.photo,
      item?.thumb,
      item?.letter_image,
      item?.image_url,
      firstGalleryImage(item?.images),
      item?.signature_image,
      item?.signImage,
      item?.video,
      item?.videoUrl,
      item?.url,
      item?.link,
      item?.file,
    ];

    displayImage = imageCandidates.map(extractUrl).find((v) => v);
    const videoCandidates = [
      item?.original_video,
      item?.original_post?.video,
      item?.original_post?.videoUrl,
      item?.video,
      item?.videoUrl,
      item?.file,
      item?.url,
      item?.link,
    ];
    videoSrc = videoCandidates.map(extractUrl).find((v) => v);
    const mediaResolved = resolveModuleMedia(item);
    if (mediaResolved.mediaType === "video") {
      videoSrc = mediaResolved.media || videoSrc;
      displayImage = mediaResolved.image || displayImage;
    } else if (mediaResolved.mediaType === "image") {
      displayImage = mediaResolved.image || displayImage;
      if (!videoSrc && displayImage && isVideoMediaUrl(displayImage)) {
        videoSrc = displayImage;
        displayImage = item?.thumbnail || item?.original_post?.thumbnail || null;
      } else {
        videoSrc = null;
      }
    }
    showPlayIcon =
      String(item?.type || "").toLowerCase() === "video" ||
      mediaResolved.mediaType === "video" ||
      Boolean(videoSrc);
  }
  // Prefer explicit title/name fields before falling back to description
  // If the item is a shared post, show the original post's title/name first when available
  const title =
    (item?.original_name || (item?.original_post && (item.original_post.name || item.original_post.title))) ||
    item?.title ||
    item?.name ||
    item?.description ||
    item?.subject ||
    item?.subject_place;
  const currentUser = useSelector((state) => state.user?.user);
  const author =
    item?.username ||
    item?.author ||
    item?.name ||
    item?.user ||
    item?.user_name ||
    item?.original_username ||
    item?.original_post?.username ||
    item?.original_post?.user_name ||
    item?.original_post?.author;

  const authorUserId =
    item?.user_id ||
    item?.userId ||
    item?.created_by ||
    item?.author_id ||
    item?.original_post?.user_id ||
    item?.original_post?.userId;

  const isSelfCard = Boolean(
    currentUser?.id &&
    (String(authorUserId) === String(currentUser?.id) ||
     (author && String(author).toLowerCase() === String(currentUser?.username || currentUser?.name || "").toLowerCase()))
  );

  const subtitle = (() => {
    if (isMondo) {
      const priceVal = item?.original_post?.price || item?.price;
      const descVal = item?.original_description || item?.original_post?.description || item?.description || "";
      const priceStr = priceVal !== undefined && priceVal !== null ? `${formatMondoPrice(priceVal)} • ` : "";
      return priceStr + descVal;
    }
    return item?.original_description || item?.original_post?.description || item?.description || null;
  })();

  const authorImage =
    item?.profile_image ||
    item?.user_image ||
    item?.userimage ||
    item?.userImage ||
    item?.author_image ||
    item?.avatar ||
    item?.original_user_image ||
    item?.original_post?.user_image ||
    item?.original_post?.userimage ||
    item?.original_post?.userImage ||
    item?.original_post?.profile_image ||
    item?.original_post?.author_image ||
    item?.original_post?.avatar ||
    (typeof item?.user === "object" ? (item?.user?.image || item?.user?.profile_image || item?.user?.user_image || item?.user?.avatar) : null) ||
    (typeof item?.author === "object" ? (item?.author?.image || item?.author?.profile_image || item?.author?.user_image || item?.author?.avatar) : null) ||
    item?.user_details?.image ||
    item?.user_details?.profile_image ||
    (isSelfCard ? (currentUser?.image || currentUser?.user_image || currentUser?.profile_image || currentUser?.avatar) : null);

  const likes = extractCount(item, likeFields) || extractCount(item?.original_post, likeFields);
  const commentsCount = extractCount(item, commentFields) || extractCount(item?.original_post, commentFields);
  const isLiked = !!(item && (item?.is_liked || item?.liked || item?.original_post?.is_liked || item?.original_post?.liked));

  const handleCopy = (e) => {
    e?.stopPropagation?.();
    copyLink(item, moduleType);
  };

  const itemId =
    item?.video_id ||
    item?.tour_id ||
    item?.pic_tour_id ||
    item?.id ||
    item?.news_id ||
    item?.qafi_id ||
    item?.post_id ||
    item?.letter_id ||
    item?.mondo_market_id ||
    item?.item_id ||
    item?.top_id ||
    item?.pic_tours_id;
  const reportedUserId =
    item?.user_id ||
    item?.userid ||
    item?.userId ||
    item?.created_by ||
    item?.author_id ||
    item?.author ||
    item?.uploader_id ||
    item?.owner_id ||
    item?.tour_id ||
    item?.pic_tour_id ||
    item?.pic_tours_id ||
    item?.id ||
    0;

  const handleReportClick = (e) => {
    e?.stopPropagation?.();
    if (typeof onReport === "function") {
      try { onReport(item); } catch (err) { }
    } else {
      setShowReportModal(true);
    }
  };

  const handleCommentsClick = (e) => {
    e?.stopPropagation?.();
    if (typeof onCommentsClick === "function") {
      onCommentsClick(item, e);
      return;
    }
    if (typeof onClick === "function") {
      onClick(e);
    }
  };

  const isPremium = isUserPremium(item) || isUserPremium(item?.original_post);
  const badgeTier =
    getBadgeTier(item?.user) ||
    getBadgeTier(item?.author) ||
    getBadgeTier(item?.user_details) ||
    getBadgeTier(item) ||
    (isSelfCard ? getBadgeTier(currentUser) : null);

  const isLetterModule =
    moduleType === NOTIFICATION_MODULES.POST_LETTERS;

  // ---------------------------------------------------------------------------
  // Fullscreen media viewer handlers
  // ---------------------------------------------------------------------------

  const handleFullscreenOpen = (e) => {
    e?.stopPropagation?.();
    e?.preventDefault?.();
    try {
      window.dispatchEvent(new CustomEvent("app:stop-grid-videos"));
      document.querySelectorAll("video").forEach((vid) => {
        if (!vid.closest(".fullscreen-viewer-container") && !vid.closest("[data-fullscreen-modal='true']")) {
          try { vid.pause(); } catch (_) {}
        }
      });
    } catch (_) {}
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

  // Map NOTIFICATION_MODULES values / item shape → URL path segment used by /post/:module/:id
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
    // Heuristics from item shape when moduleType isn't given
    if (item?.video_id || item?.video) return "video-mania";
    if (item?.tour_id || item?.pic_tour_id || item?.pic_tours_id) return "pic-tours";
    if (item?.news_id) return "on-news";
    if (item?.sports_id || item?.sport_id) return "sports-&-sports";
    if (item?.qafi_id) return "qafi";
    if (item?.gebc_id) return "ebic";
    if (item?.letter_id || item?.post_id) return "open-letters";
    if (item?.item_id || item?.mondo_market_id) return "mondo-market";
    if (isLetterModule) return "open-letters";
    return null;
  })();

  const fullscreenItemId =
    item?.video_id || item?.tour_id || item?.pic_tour_id || item?.pic_tours_id ||
    item?.news_id || item?.sports_id || item?.sport_id ||
    item?.qafi_id || item?.gebc_id || item?.letter_id || item?.post_id ||
    item?.item_id || item?.mondo_market_id ||
    item?.id;

  const handleOpenDetail = () => {
    setFullscreenOpen(false);
    if (postDetailPath && fullscreenItemId != null) {
      navigate(`/post/${postDetailPath}/${fullscreenItemId}`, { state: { item } });
    } else if (typeof onClick === "function") {
      onClick();
    }
  };

  // Resolve the full image set (carousel) for image-only modules — Mondo
  // Market and Pic Tours commonly attach 3-8 images per item.
  const fullscreenGallery = (() => {
    const sources = [];
    if (isMondo) {
      const originalMondoImages = item?.original_post?.images;
      const mondoImages = item?.images;
      if (Array.isArray(originalMondoImages) && originalMondoImages.length > 0) {
        sources.push(...allGalleryImageUrls(originalMondoImages));
      }
      if (Array.isArray(mondoImages) && mondoImages.length > 0) {
        sources.push(...allGalleryImageUrls(mondoImages));
      }
    } else if (
      moduleType === NOTIFICATION_MODULES.PIC_TOURS
    ) {
      const picOriginalImages = item?.original_post?.images;
      const picImages = item?.images;
      if (Array.isArray(picOriginalImages) && picOriginalImages.length > 0) {
        sources.push(...allGalleryImageUrls(picOriginalImages));
      }
      if (Array.isArray(picImages) && picImages.length > 0) {
        sources.push(...allGalleryImageUrls(picImages));
      }
    }
    if (sources.length <= 1) return null;
    return Array.from(new Set(sources));
  })();

  // Build the fullscreen-viewer props in advance so both branches can share them
  const fullscreenProps = {
    isOpen: fullscreenOpen,
    onClose: handleFullscreenClose,
    media: (fullscreenGallery && fullscreenGallery[0]) || videoSrc || displayImage || null,
    // Treat as video if we have a resolvable video URL and it isn't an image-only gallery item
    mediaType: showPlayIcon && videoSrc ? "video" : "image",
    gallery: fullscreenGallery || null,
    poster: displayImage || null,
    captionUrl: extractCaptionUrl(item),
    likes,
    comments: itemComments.comments,
    commentsCount: Math.max(commentsCount, itemComments.commentsCount || 0),
    isCommentsLoading: itemComments.isLoading,
    commentsError: itemComments.error,
    onCommentSubmit: itemComments.addComment,
    onFetchComments: itemComments.fetchComments,
    isLiked,
    onLike: (e) => {
      e?.stopPropagation?.();
      if (typeof onLike === "function") onLike(item, e);
    },
    onShare: (e) => {
      e?.stopPropagation?.();
      if (typeof onShareProp === "function") onShareProp(item, e);
      else handleCopy(e);
    },
    onSave: (e) => {
      e?.stopPropagation?.();
      handleSave(e);
    },
    isSaved,
    onReport: handleReportClick,
    onCopy: handleCopy,
    onOpenDetail: handleOpenDetail,
    userName: author,
    userImage: authorImage,
    userId: item?.user_id || item?.userId || item?.created_by || item?.author_id || item?.id,
    author: typeof item?.user === "object" ? item.user : (typeof item?.author === "object" ? item.author : item),
    badgeTier: badgeTier,
    onProfileClick: (targetUser, extraState) => {
      const uId =
        (typeof targetUser === "string" || typeof targetUser === "number")
          ? targetUser
          : (typeof targetUser === "object" ? targetUser?.id || targetUser?.user_id || targetUser?.userId : null) ||
            item?.user_id || item?.userId || item?.created_by || item?.author_id || item?.id;

      const currentItemId = getItemAnyId(item);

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
    title: title,
    description: item?.original_description || item?.original_post?.description || item?.description || item?.content || "",
    itemsList: itemsList || item?.sub_category_qafis || item?.sub_category_items || item?.related_items || [item],
    moduleType: moduleType,
  };

  if (isLetterModule) {
    return (
      <>
        <LetterGridItem
          item={item}
          onClick={onClick}
          onLike={(e) => {
            e?.stopPropagation?.();
            if (typeof onLike === "function") onLike(item, e);
          }}
          onCommentsClick={handleCommentsClick}
          onCopy={(e) => {
            e?.stopPropagation?.();
            handleCopy(e);
          }}
          onShare={(e) => {
            e?.stopPropagation?.();
            if (typeof onShareProp === "function") onShareProp(item, e);
          }}
          onReport={handleReportClick}
          onSave={(e) => {
            e?.stopPropagation?.();
            handleSave(e);
          }}
          isSaved={isSaved}
          onProfileClick={() => {
            const userId =
              item?.user_id ||
              item?.userId ||
              item?.created_by ||
              item?.author_id ||
              item?.id;
            if (userId) navigate(`/profile/${userId}`);
          }}
          hideStats={hideStats}
          featured={featured}
          moduleType={moduleType}
          onFullscreen={handleFullscreenOpen}
        />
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
      </>
    );
  }

  return (
    <div
      className={`grid-item-with-profile inline-block ${featured ? "featured" : ""}`}
      style={{
        width: featured ? "432px" : "360px",
        maxWidth: "100%",
      }}
      onClick={onClick}
      role="button"
      tabIndex={0}
    >
      <ThumbnailCard
        image={displayImage}
        videoSrc={videoSrc}
        showPlayIcon={showPlayIcon}
        title={title}
        featured={featured}
        showTitle={false}
        onFullscreen={handleFullscreenOpen}
        isFullscreenOpen={fullscreenOpen}
      />

      <div className="mt-2 w-full">
        <ProfileCardGrid
          title={title}
          subtitle={subtitle}
          author={author}
          date={item?.created_at || item?.date || item?.post_date || item?.top_added_date}
          country={item?.country || (item?.original_post && item.original_post.country) || null}
          country_code={item?.country_code || (item?.original_post && item.original_post.country_code) || null}
          image={authorImage}
          likes={likes}
          comments={commentsCount}
          isLiked={isLiked}
          onLike={(e) => { e?.stopPropagation?.(); if (typeof onLike === 'function') onLike(item, e); }}
          onCommentsClick={handleCommentsClick}
          onCopy={(e) => { e?.stopPropagation?.(); handleCopy(e); }}
          onShare={(e) => { e?.stopPropagation?.(); if (typeof onShareProp === 'function') onShareProp(item, e); }}
          onProfileClick={() => {
            const userId = item?.user_id || item?.userId || item?.created_by || item?.author_id || item?.id;
            if (userId) navigate(`/profile/${userId}`);
          }}
          onReport={handleReportClick}
          onSave={(e) => { e?.stopPropagation?.(); handleSave(e); }}
          isSaved={isSaved}
          hideStats={hideStats}
          isPremium={isPremium}
          badgeTier={badgeTier}
          moduleType={moduleType}
        />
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

export default GridItemWithProfile;
