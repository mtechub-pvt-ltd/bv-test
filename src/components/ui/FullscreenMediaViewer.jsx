import React, { useEffect, useRef, useState, useMemo } from "react";
import SharedCommentItem from "./CommentItem";
import { countLiveComments } from "./comments/commentHelpers";
import { useSelector, shallowEqual } from "react-redux";
import { useNavigate, useLocation } from "react-router-dom";
import { client } from "../../configs/client";
import moment from "moment";
import { Toast } from "../theme/Toast";
import EmojiInput from "./EmojiInput";
import EmojiPicker from "../form/EmojiPicker";
import { IoSendOutline } from "react-icons/io5";
import {
  FaTimes,
  FaChevronLeft,
  FaChevronRight,
  FaDownload,
  FaSearch,
  FaArrowLeft,
  FaInfoCircle,
  FaEllipsisV,
  FaShare,
  FaRegCopy,
  FaFlag,
  FaCrown,
  FaTrash,
} from "react-icons/fa";
import Modal from "../modal/Modal";
import ReportCommentModal from "../modal/ReportCommentModal";
import ReportItemModal from "../modal/ReportItemModal";
import { editCommentApi, deleteCommentApi, detectCommentModule } from "../../services/comment/commentService";
import CustomVideoPlayer from "./CustomVideoPlayer";
import resolveMediaUrl from "../../utils/common/resolveMediaUrl";
import { isVideoMediaUrl } from "../../utils/common/isVideoMediaUrl";
import extractCaptionUrl from "../../utils/common/extractCaptionUrl";
import { allGalleryImageUrls } from "../../utils/common/firstGalleryImage";
import { useTranslation } from "../../utils/useTranslation";
import BadgeIcon, { getBadgeRingClass } from "../ui/BadgeIcon";
import { getBadgeTier } from "../../utils/badgePlans";
import { getItemAnyId } from "../../utils/profileNavigation";
import { isUserPremium } from "../../configs/subscriptionKeys";

/* ──────────────────────────────────────────────────────────────────────
 * TikTok-style thin-outline SVG icons.
 * Stroke-only (no filled background), 1.7px stroke, linecap/linejoin round.
 * Used by the right action rail inside the fullscreen viewer so that the
 * icons read as light overlay marks on the media instead of as buttons.
 * ────────────────────────────────────────────────────────────────────── */
const STROKE = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

// Sizes scale with screen so the rail stays TikTok-proportioned:
// mobile (default)  32px →  sm (≥640px) 38px  →  md 44px  →  lg 52px
const ICON_CLASS = "w-8 h-8 sm:w-[38px] sm:h-[38px] md:w-11 md:h-11 lg:w-[52px] lg:h-[52px]";

const HeartIcon = ({ filled }) => (
  <svg viewBox="0 0 24 24" className={ICON_CLASS} {...(filled ? { fill: "currentColor", stroke: "currentColor", strokeWidth: 0 } : STROKE)}>
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
  </svg>
);

const CommentIcon = () => (
  <svg viewBox="0 0 24 24" className={ICON_CLASS} {...STROKE}>
    <path d="M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 0 1-4.32-.97L3 21l1.4-3.78A7.97 7.97 0 0 1 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
  </svg>
);

const BookmarkIcon = ({ filled }) => (
  <svg viewBox="0 0 24 24" className={ICON_CLASS} {...(filled ? { fill: "currentColor", stroke: "currentColor", strokeWidth: 0 } : STROKE)}>
    <path d="M16 3H6a1 1 0 0 0-1 1v13.5a1 1 0 0 0 1.6.8L12 14.25l5.4 4.05A1 1 0 0 0 18 17.5V4a1 1 0 0 0-1-1z" />
  </svg>
);

const ShareIcon = () => (
  <svg viewBox="0 0 24 24" className={ICON_CLASS} {...STROKE}>
    <path d="M22 2L11 13" />
    <path d="M22 2l-7.5 20-4-9-9-4 20.5-7z" />
  </svg>
);

const MusicDiscIcon = ({ size = 36 }) => (
  <svg viewBox="0 0 36 36" width={size} height={size}>
    <circle cx="18" cy="18" r="16" fill="currentColor" />
    <rect x="14" y="3" width="3" height="6" fill="black" />
    <rect x="19" y="3" width="3" height="6" fill="black" />
  </svg>
);

const CopyIcon = () => (
  <svg viewBox="0 0 24 24" className={ICON_CLASS} {...STROKE}>
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </svg>
);

const FlagIcon = () => (
  <svg viewBox="0 0 24 24" className={ICON_CLASS} {...STROKE}>
    <path d="M4 22V4a1 1 0 0 1 1-1h12l-2 4 2 4H5v11" />
  </svg>
);

const DownloadIcon = () => (
  <svg viewBox="0 0 24 24" className={ICON_CLASS} {...STROKE}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <path d="M7 10l5 5 5-5" />
    <path d="M12 15V3" />
  </svg>
);

const CloseIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" {...STROKE}>
    <path d="M18 6L6 18M6 6l12 12" />
  </svg>
);

const resolveSearchEndpoint = (pathname, moduleType, currentItem) => {
  const p = (pathname || "").toLowerCase();
  const m = String(moduleType || "").toUpperCase();

  // 1. Video Mania / XPI Video
  if (p.includes("video-mania") || m.includes("VIDEO") || currentItem?.video_category !== undefined) {
    return {
      url: "/xpi/searchVideo",
      paramKey: "name",
      alsoParam: "query",
      extract: (data) => data?.Videos || data?.videos || [],
    };
  }

  // 2. Mondo Market
  if (p.includes("mondo-market") || m.includes("MONDO") || m === "ITEM" || currentItem?.item_category !== undefined) {
    return {
      url: "/item/searchItems",
      paramKey: "name",
      alsoParam: "query",
      extract: (data) => data?.items || [],
    };
  }

  // 3. Pic Tours
  if (p.includes("pic-tours") || m.includes("TOUR") || m.includes("PIC") || currentItem?.pic_category !== undefined) {
    return {
      url: "/picTour/searchTour",
      paramKey: "name",
      alsoParam: "query",
      extract: (data) => data?.Suppliers || data?.tours || [],
    };
  }

  // 4. On News
  if (p.includes("news") || m.includes("NEWS") || currentItem?.NEWS_id !== undefined || currentItem?.news_id !== undefined) {
    return {
      url: "/news/searchNews",
      paramKey: "name",
      alsoParam: "query",
      extract: (data) => data?.News || data?.news || [],
    };
  }

  // 5. Sports
  if (p.includes("sport") || m.includes("SPORT")) {
    return {
      url: "/sports/searchByTitle",
      paramKey: "query",
      alsoParam: "name",
      extract: (data) => data?.sports || data?.Sports || [],
    };
  }

  // 6. Cinematics
  if (p.includes("cinematic") || m.includes("CINEMATIC")) {
    return {
      url: "/cinematics/searchByTitle",
      paramKey: "query",
      alsoParam: "name",
      extract: (data) => data?.videos || data?.Videos || [],
    };
  }

  // 7. Fan Star Zone
  if (p.includes("fanstar") || m.includes("FAN_STAR") || m.includes("FANSTAR")) {
    return {
      url: "/fanStar/searchByTitle",
      paramKey: "query",
      alsoParam: "name",
      extract: (data) => data?.videos || data?.Videos || [],
    };
  }

  // 8. TV Progmax
  if (p.includes("tv-progmax") || p.includes("tvprogmax") || m.includes("TV_PROGMAX") || m.includes("TVPROGMAX")) {
    return {
      url: "/tvProgmax/searchByTitle",
      paramKey: "query",
      alsoParam: "name",
      extract: (data) => data?.videos || data?.Videos || [],
    };
  }

  // 9. Learning & Hobbies
  if (p.includes("learning") || m.includes("LEARNING")) {
    return {
      url: "/learningHobbies/searchByTitle",
      paramKey: "query",
      alsoParam: "name",
      extract: (data) => data?.videos || data?.Videos || [],
    };
  }

  // 10. Kid Vids
  if (p.includes("kid-vids") || p.includes("kidvids") || m.includes("KID")) {
    return {
      url: "/kidVids/searchByTitle",
      paramKey: "query",
      alsoParam: "name",
      extract: (data) => data?.videos || data?.Videos || [],
    };
  }

  // 11. Open Letters
  if (p.includes("open-letters") || p.includes("letter") || m.includes("LETTER")) {
    return {
      url: "/letter/searchLetters",
      paramKey: "name",
      alsoParam: "query",
      extract: (data) => data?.letters || data?.Letters || [],
    };
  }

  // 12. QAFI
  if (p.includes("qafi") || m.includes("QAFI")) {
    return {
      url: "/qafi/searchQafi",
      paramKey: "name",
      alsoParam: "query",
      extract: (data) => data?.QAFIs || data?.qafis || [],
    };
  }

  // 13. GEBC / EBIC
  if (p.includes("gebc") || p.includes("ebic") || m.includes("GEBC") || m.includes("EBIC")) {
    return {
      url: "/gebc/searchGEBCs",
      paramKey: "name",
      alsoParam: "query",
      extract: (data) => data?.GEBCs || data?.gebcs || [],
    };
  }

  // 14. Mass Apps
  if (p.includes("mass-apps") || m.includes("MASS_APP")) {
    return {
      url: "/massApp/searchApps",
      paramKey: "searchWord",
      extract: (data) => data?.Apps || data?.apps || [],
    };
  }

  // Default fallback
  return {
    url: "/xpi/searchVideo",
    paramKey: "name",
    alsoParam: "query",
    extract: (data) => data?.Videos || data?.videos || [],
  };
};

/**
 * FullscreenMediaViewer — TikTok / Instagram Reels style.
 */
const FullscreenMediaViewer = ({
  isOpen,
  onClose,
  media,
  mediaType = "image",
  poster = null,
  likes = 0,
  comments = [],
  commentsCount = 0,
  isCommentsLoading = false,
  commentsError = null,
  onCommentSubmit,
  onComment,
  onFetchComments,
  isLiked = false,
  onLike,
  onSave,
  isSaved = false,
  onShare,
  onReport,
  onCopy,
  onDownload,
  onOpenDetail,
  title = "",
  userName = "",
  userImage = null,
  userId = null,
  author = null,
  badgeTier: badgeTierProp = null,
  onProfileClick = null,
  description = "",
  gallery = null,
  onSearch = null,
  itemsList = [],
  onItemSelect = null,
  moduleType = null,
  captionUrl = null,
  captions = null,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const overlayRef = useRef(null);
  const [showComments, setShowComments] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [commentText, setCommentText] = useState("");
  const [replyingTo, setReplyingTo] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [apiSearchResults, setApiSearchResults] = useState([]);
  const [isSearchingApi, setIsSearchingApi] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [optimisticComments, setOptimisticComments] = useState([]);
  const [selectedResultItem, setSelectedResultItem] = useState(null);
  const [localSaved, setLocalSaved] = useState(isSaved);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [captionsActive, setCaptionsActive] = useState(false);
  const [editingComment, setEditingComment] = useState(null);
  const [deletingComment, setDeletingComment] = useState(null);
  const [reportingOverlayComment, setReportingOverlayComment] = useState(null);
  const [isDeletingOverlay, setIsDeletingOverlay] = useState(false);
  const [internalShowReportPost, setInternalShowReportPost] = useState(false);
  const bottomInputRef = useRef(null);

  useEffect(() => {
    if ((replyingTo || editingComment) && bottomInputRef.current) {
      bottomInputRef.current.focus();
    }
  }, [replyingTo, editingComment]);

  useEffect(() => {
    if (!isOpen) {
      setSelectedResultItem(null);
      setSearchQuery("");
      setCaptionsActive(false);
    }
  }, [isOpen]);

  const getItemMediaUrl = (it) => {
    if (!it) return null;
    const shared = it?.original_post || it?.sharedFrom || null;

    const direct =
      it?.media ||
      it?.video ||
      it?.video_url ||
      it?.image ||
      it?.user_image ||
      it?.userimage ||
      it?.avatar ||
      it?.poster ||
      it?.thumbnail ||
      shared?.media ||
      shared?.video ||
      shared?.video_url ||
      shared?.image ||
      shared?.thumbnail;

    if (typeof direct === "string" && direct.trim()) return direct.trim();

    const arrays = [
      it?.images,
      it?.item_images,
      it?.pic_tour_images,
      it?.tour_images,
      it?.news_images,
      it?.sport_images,
      it?.gebc_images,
      it?.kidvid_images,
      shared?.images,
      shared?.item_images,
    ];

    for (const arr of arrays) {
      if (Array.isArray(arr) && arr.length > 0) {
        for (const el of arr) {
          if (!el) continue;
          if (typeof el === "string" && el.trim()) return el.trim();
          if (typeof el === "object") {
            const u = el.image || el.url || el.path || el.secure_url || el.media;
            if (typeof u === "string" && u.trim()) return u.trim();
          }
        }
      }
    }
    return null;
  };

  const getItemThumbnailUrl = (it) => {
    if (!it) return null;
    const shared = it?.original_post || it?.sharedFrom || null;

    const staticImages = [
      it?.poster,
      it?.thumbnail,
      it?.user_image,
      it?.userimage,
      it?.avatar,
      shared?.thumbnail,
      shared?.poster,
    ];

    for (const img of staticImages) {
      if (typeof img === "string" && img.trim() && !isVideoMediaUrl(img)) return img.trim();
    }

    if (typeof it?.image === "string" && it.image.trim() && !isVideoMediaUrl(it.image)) {
      return it.image.trim();
    }

    const arrays = [
      it?.images,
      it?.item_images,
      it?.pic_tour_images,
      it?.tour_images,
      it?.news_images,
      it?.sport_images,
      it?.gebc_images,
      it?.kidvid_images,
      shared?.images,
      shared?.item_images,
    ];

    for (const arr of arrays) {
      if (Array.isArray(arr) && arr.length > 0) {
        for (const el of arr) {
          if (!el) continue;
          if (typeof el === "string" && el.trim() && !isVideoMediaUrl(el)) return el.trim();
          if (typeof el === "object") {
            const u = el.image || el.url || el.path || el.secure_url;
            if (typeof u === "string" && u.trim() && !isVideoMediaUrl(u)) return u.trim();
          }
        }
      }
    }

    return getItemMediaUrl(it);
  };

  const currentMediaProp = selectedResultItem
    ? getItemMediaUrl(selectedResultItem) || media
    : media;
  const currentMediaTypeProp = selectedResultItem
    ? (selectedResultItem.mediaType || (selectedResultItem.video || selectedResultItem.video_url || (currentMediaProp && isVideoMediaUrl(currentMediaProp)) ? "video" : "image"))
    : mediaType;
  const currentPosterProp = selectedResultItem
    ? getItemThumbnailUrl(selectedResultItem) || poster
    : poster;
  const currentTitleProp = selectedResultItem
    ? selectedResultItem.title || selectedResultItem.name || title
    : title;
  const currentUserNameProp = selectedResultItem
    ? selectedResultItem.username || selectedResultItem.user_name || selectedResultItem.name || (typeof selectedResultItem.user === "object" ? selectedResultItem.user?.username || selectedResultItem.user?.name : null) || userName
    : userName;
  const currentAuthorImageProp = selectedResultItem
    ? selectedResultItem.user_image || selectedResultItem.userimage || selectedResultItem.avatar || (typeof selectedResultItem.user === "object" ? selectedResultItem.user?.profile_image || selectedResultItem.user?.avatar : null) || userImage
    : userImage;
  const currentDescriptionProp = selectedResultItem
    ? selectedResultItem.description || selectedResultItem.content || selectedResultItem.original_description || description
    : description;
  const currentGalleryProp = selectedResultItem
    ? selectedResultItem.gallery || (Array.isArray(selectedResultItem.images) ? allGalleryImageUrls(selectedResultItem.images) : null) || gallery
    : gallery;

  useEffect(() => {
    setLocalSaved(isSaved);
  }, [isSaved]);

  useEffect(() => {
    if (!isOpen) setLocalSaved(isSaved);
  }, [isOpen, isSaved]);

  const handleLocalSave = (e) => {
    setLocalSaved((prev) => !prev);
    stopAndCall(onSave, e);
  };

  const token = useSelector((state) => state.auth?.token);
  const currentUser = useSelector((state) => state.user?.user);
  const commentsListRef = useRef(null);
  const commentsFetchedRef = useRef(false);

  const handleProfileRedirect = (e) => {
    e?.stopPropagation?.();
    const targetUserId =
      userId ||
      (typeof author === "object" ? author?.id || author?.user_id || author?.userId : null) ||
      author;

    const activeItem = selectedResultItem || (Array.isArray(itemsList) ? itemsList[0] : null);
    const activeItemId = getItemAnyId(activeItem) || getItemAnyId(itemsList?.[0]) || getItemAnyId(author);

    if (activeItemId) {
      try {
        sessionStorage.setItem("fs_return_item", String(activeItemId));
        sessionStorage.setItem("fs_return_path", location.pathname + location.search);
      } catch (err) {}
    }

    const navState = {
      fromFullscreen: true,
      fullscreenItemId: activeItemId,
      returnPath: location.pathname + location.search,
    };

    const targetUrl = (id) =>
      `/profile/${id}?fromFs=1&fsItem=${activeItemId || ""}&retPath=${encodeURIComponent(location.pathname + location.search)}`;

    if (typeof onProfileClick === "function") {
      onProfileClick(author || targetUserId, navState);
    } else if (targetUserId) {
      navigate(targetUrl(targetUserId), { state: navState });
    } else if (userName) {
      navigate(targetUrl(userName), { state: navState });
    }
  };

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return undefined;
    try {
      window.dispatchEvent(new CustomEvent("app:stop-grid-videos"));
      document.querySelectorAll("video").forEach((vid) => {
        if (!vid.closest(".fullscreen-viewer-container") && !vid.closest("[data-fullscreen-modal='true']")) {
          try { vid.pause(); } catch (_) {}
        }
      });
    } catch (_) {}
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  const stopAndCall = (cb, e) => {
    e?.stopPropagation?.();
    if (typeof cb === "function") cb(e);
  };

  useEffect(() => {
    if (isOpen && typeof onFetchComments === "function" && !commentsFetchedRef.current) {
      commentsFetchedRef.current = true;
      onFetchComments();
    }
  }, [isOpen, onFetchComments]);

  useEffect(() => {
    if (!isOpen) {
      commentsFetchedRef.current = false;
      setOptimisticComments([]);
      setCommentText("");
      setSearchQuery("");
      setReplyingTo(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!showComments) return;
    const el = commentsListRef.current;
    if (!el) return;
    requestAnimationFrame(() => {
      el.scrollTop = el.scrollHeight;
    });
  }, [comments, showComments, isCommentsLoading]);

  useEffect(() => {
    if (!optimisticComments.length) return;
    if (!Array.isArray(comments) || comments.length === 0) return;

    const isCommentMatch = (c, oc) => {
      if (!c) return false;
      const cText = c?.text || c?.comment || c?.message;
      if (cText === oc.comment || cText === oc.text) {
        const cUser = c?.user_id ?? c?.userid ?? c?.userId;
        const ocUser = currentUser?.id;
        if (cUser != null && ocUser != null) {
          if (String(cUser) === String(ocUser)) return true;
        } else {
          return true;
        }
      }
      if (Array.isArray(c?.replies) && c.replies.length > 0) {
        return c.replies.some((r) => isCommentMatch(r, oc));
      }
      return false;
    };

    const matchesCanonical = (oc) => comments.some((c) => isCommentMatch(c, oc));
    const remaining = optimisticComments.filter((oc) => !matchesCanonical(oc));
    if (remaining.length !== optimisticComments.length) {
      setOptimisticComments(remaining);
    }
  }, [comments, optimisticComments, currentUser]);

  const displayComments = useMemo(() => {
    const canonical = Array.isArray(comments) ? comments : [];
    return [...optimisticComments, ...canonical];
  }, [comments, optimisticComments]);

  // Live API search for Fullscreen Viewer
  useEffect(() => {
    const rawQ = searchQuery.trim();
    if (!rawQ) {
      setApiSearchResults([]);
      setIsSearchingApi(false);
      return;
    }

    let isCancelled = false;
    const timer = setTimeout(async () => {
      setIsSearchingApi(true);
      try {
        const config = resolveSearchEndpoint(
          location.pathname,
          moduleType,
          selectedResultItem || (Array.isArray(itemsList) ? itemsList[0] : null)
        );

        const params = { [config.paramKey]: rawQ };
        if (config.alsoParam) params[config.alsoParam] = rawQ;

        const headers = {};
        if (token) headers.Authorization = `Bearer ${token}`;

        const res = await client.get(config.url, { params, headers });
        if (!isCancelled) {
          const list = config.extract(res?.data) || [];
          setApiSearchResults(Array.isArray(list) ? list : []);
        }
      } catch (err) {
        console.error("Fullscreen search API error:", err);
        if (!isCancelled) setApiSearchResults([]);
      } finally {
        if (!isCancelled) setIsSearchingApi(false);
      }
    }, 300);

    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, location.pathname, moduleType, token, selectedResultItem, itemsList]);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return (apiSearchResults || []).slice(0, 20);
  }, [apiSearchResults, searchQuery]);

  const handleSelectSearchResult = (item) => {
    setSelectedResultItem(item);
    setSearchQuery("");
    if (typeof onItemSelect === "function") {
      onItemSelect(item);
    }
  };

  const handleConfirmDeleteOverlayComment = async () => {
    if (!deletingComment) return;
    const delCommentId = deletingComment.id || deletingComment.commentid || deletingComment.commentId;
    const resolvedModule = moduleType || detectCommentModule(deletingComment);
    setIsDeletingOverlay(true);
    try {
      await deleteCommentApi({
        module: resolvedModule,
        commentId: delCommentId,
        token,
        user_id: currentUser?.id,
      });
      Toast?.("success", "Comment deleted successfully");
      setDeletingComment(null);
      if (typeof onFetchComments === "function") onFetchComments();
    } catch (err) {
      Toast?.("error", err?.response?.data?.message || err?.message || "Failed to delete comment");
    } finally {
      setIsDeletingOverlay(false);
    }
  };

  const handleSubmitComment = async () => {
    const text = commentText.trim();
    if (!text) return;
    if (submitting) return; // a double tap / Enter must not post twice
    if (!token) {
      Toast?.("error", t("pleaseLogin") || "Please login to comment");
      return;
    }

    if (editingComment) {
      const editCommentId = editingComment.id || editingComment.commentid || editingComment.commentId;
      const resolvedModule = moduleType || detectCommentModule(editingComment);
      setSubmitting(true);
      try {
        await editCommentApi({
          module: resolvedModule,
          commentId: editCommentId,
          comment: text,
          token,
          user_id: currentUser?.id,
        });
        Toast?.("success", "Comment updated successfully");
        setCommentText("");
        setEditingComment(null);
        if (typeof onFetchComments === "function") onFetchComments();
      } catch (err) {
        Toast?.("error", err?.response?.data?.message || err?.message || "Failed to edit comment");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const submitFn = onCommentSubmit || onComment;
    if (typeof submitFn !== "function") {
      Toast?.("error", t("commentsNotSupported") || "Comments are not available here");
      return;
    }
    setSubmitting(true);
    const optimistic = {
      id: `optimistic-${Date.now()}`,
      comment: text,
      text,
      message: text,
      name: currentUser?.name || currentUser?.username || t("you") || "You",
      username: currentUser?.username || currentUser?.name,
      user_name: currentUser?.name || currentUser?.username,
      avatar:
        currentUser?.profile_image ||
        currentUser?.user_image ||
        currentUser?.userimage ||
        currentUser?.avatar ||
        null,
      userimage:
        currentUser?.profile_image ||
        currentUser?.user_image ||
        currentUser?.userimage ||
        currentUser?.avatar ||
        null,
      time: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      created_at: new Date().toISOString(),
      _optimistic: true,
    };
    const parentId = replyingTo ? replyingTo.id : null;
    setCommentText("");
    setReplyingTo(null);

    // Only add to top-level optimisticComments if NOT a reply to a parent comment
    if (!parentId) {
      setOptimisticComments((prev) => [...prev, optimistic]);
    }

    try {
      const res = await submitFn(text, parentId);
      if (res === false) {
        if (!parentId) {
          setOptimisticComments((prev) => prev.filter((c) => c.id !== optimistic.id));
        }
      } else {
        if (typeof onFetchComments === "function") onFetchComments();
      }
    } catch (err) {
      setOptimisticComments((prev) => prev.filter((c) => c.id !== optimistic.id));
      Toast?.("error", err?.message || t("failedToPostComment") || "Failed to post comment");
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const hasGallery = Array.isArray(currentGalleryProp) && currentGalleryProp.length > 0;
  const gallerySrc = hasGallery ? resolveMediaUrl(currentGalleryProp[galleryIndex]) : null;
  const resolvedMedia = currentMediaProp ? resolveMediaUrl(currentMediaProp) : null;
  const resolvedPoster = currentPosterProp ? resolveMediaUrl(currentPosterProp) : null;
  const resolvedAuthorImage = currentAuthorImageProp ? resolveMediaUrl(currentAuthorImageProp) : null;
  const isVideo = currentMediaTypeProp === "video" && resolvedMedia;

  const isEmojiText = (val) => {
    if (typeof val !== "string") return false;
    if (/^(https?:)?\/\//i.test(val)) return false;
    if (val.startsWith("/")) return false;
    return /\p{Extended_Pictographic}/u.test(val);
  };
  const emojiGallerySrc = hasGallery ? isEmojiText(gallery[galleryIndex]) : false;
  const emojiMedia = !hasGallery && !isVideo ? isEmojiText(media) : false;

  const isLightMedia = Boolean(emojiMedia || emojiGallerySrc);
  const textColorClass = isLightMedia ? "text-gray-900 dark:text-white" : "text-white";
  const subTextColorClass = isLightMedia ? "text-gray-700 dark:text-white/90" : "text-white/90";
  const iconColorClass = isLightMedia ? "text-gray-800 dark:text-white" : "text-white";

  const videoSrc =
    resolvedMedia && !resolvedMedia.includes("#t=") && !resolvedMedia.startsWith("blob:")
      ? `${resolvedMedia}#t=0.1`
      : resolvedMedia;

  const formatCount = (n) => {
    const num = Number(n) || 0;
    if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
    if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
    return String(num);
  };

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label="fullscreen-media-viewer"
      onClick={(e) => {
        if (e.target === overlayRef.current) onClose?.();
      }}
      className="fixed inset-0 z-[9999] bg-black dark:bg-dark_bg_1 text-gray-900 dark:text-dark_text_1 select-none"
    >
      <div
        className="absolute inset-0 flex items-center justify-center overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {isVideo ? (
          (() => {
            const detectedCaptionUrl =
              extractCaptionUrl(selectedResultItem) ||
              extractCaptionUrl(captionUrl) ||
              extractCaptionUrl(media) ||
              extractCaptionUrl(videoSrc) ||
              (typeof captions === "string" ? captions : null);

            const resolvedCaptions =
              Array.isArray(captions) && captions.length > 0
                ? captions
                : detectedCaptionUrl
                ? [{ src: resolveMediaUrl(detectedCaptionUrl), srclang: "en", label: "English" }]
                : [];

            return (
              <CustomVideoPlayer
                src={videoSrc}
                poster={resolvedPoster || undefined}
                captions={resolvedCaptions}
                onCaptionsChange={setCaptionsActive}
                autoPlay
                className="w-full h-full"
                videoClassName="w-full h-full object-cover"
                hideCast
              />
            );
          })()
        ) : emojiGallerySrc ? (
          <div className="w-full h-full flex items-center justify-center bg-white dark:bg-dark_bg_2">
            <span className="text-[18vw] sm:text-[12vw] leading-none select-none">
              {gallery[galleryIndex]}
            </span>
          </div>
        ) : emojiMedia ? (
          <div className="w-full h-full flex items-center justify-center bg-white dark:bg-dark_bg_2">
            <span className="text-[18vw] sm:text-[12vw] leading-none select-none">
              {media}
            </span>
          </div>
        ) : hasGallery ? (
          <img
            src={gallerySrc}
            alt={`${title || "image"} ${galleryIndex + 1}`}
            className="w-full h-full object-cover"
          />
        ) : resolvedMedia ? (
          <img
            src={resolvedMedia}
            alt={title || "image"}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="text-white/60 text-sm">{t("noMedia") || "No media"}</div>
        )}
      </div>

      {/* Top Header Bar: Back Button, Brand / Time, Search Bar, Info, More, Close */}
      <div
        className="absolute top-4 left-4 right-4 sm:top-6 sm:left-6 sm:right-6 z-40 flex items-center justify-between gap-2 sm:gap-4 pointer-events-none"
      >
        {/* Left: Arrow Back + Brand */}
        <div className="flex items-center gap-2 sm:gap-3 pointer-events-auto">
          <button
            type="button"
            aria-label="back"
            title="Back / Close"
            onClick={(e) => {
              e.stopPropagation();
              onClose?.();
            }}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/60 hover:bg-black/80 text-white backdrop-blur-md flex items-center justify-center transition-all hover:scale-105 active:scale-95 shadow-xl border border-white/10 shrink-0"
          >
            <FaArrowLeft className="text-sm sm:text-base" />
          </button>
          <div className="hidden md:flex flex-col text-white drop-shadow">
            <span className="font-bold text-xs sm:text-sm tracking-wide">WotchaGotcha</span>
          </div>
        </div>

        {/* Center: Search Bar */}
        <div
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          className="relative flex-1 max-w-xs sm:max-w-sm md:max-w-md pointer-events-auto"
        >
          <input
            type="text"
            placeholder={t("search") || "Search videos, creators, topics..."}
            value={searchQuery}
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (typeof onSearch === "function") onSearch(e.target.value);
            }}
            className="w-full py-2 pl-9 sm:pl-10 pr-4 rounded-full bg-white/95 dark:bg-dark_bg_3 text-gray-900 dark:text-white placeholder-gray-400 text-xs sm:text-sm border border-gray-200/40 shadow-xl outline-none focus:border-yellow-400 focus:ring-1 focus:ring-yellow-400 transition-all backdrop-blur-md"
          />
          {isSearchingApi ? (
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 border-2 border-yellow-500 border-t-transparent rounded-full animate-spin" />
          ) : (
            <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs sm:text-sm" />
          )}

          {/* Search Dropdown Results List */}
          {searchQuery.trim() && (
            <div className="absolute left-0 right-0 top-full mt-2 bg-white text-gray-900 rounded-2xl shadow-2xl border border-gray-200 p-2 max-h-72 overflow-y-auto z-50 space-y-1">
              {isSearchingApi && searchResults.length === 0 ? (
                <div className="text-xs text-gray-500 p-4 text-center flex items-center justify-center gap-2 font-medium">
                  <div className="w-3.5 h-3.5 border-2 border-yellow-500 border-t-transparent rounded-full animate-spin"></div>
                  <span>{t("searching") || "Searching..."}</span>
                </div>
              ) : searchResults.length > 0 ? (
                searchResults.map((item, idx) => {
                  const itemTitle = item?.title || item?.name || item?.qafi_name || item?.sub_category_name || "Untitled";
                  const itemUser = item?.username || item?.user_name || item?.author || (typeof item?.user === "object" ? item?.user?.username || item?.user?.name : null) || "User";
                  const itemThumb = getItemThumbnailUrl(item);
                  const isThumbVideo = isVideoMediaUrl(itemThumb) || item?.video || item?.video_url;
                  const itemCategory = item?.sub_category_name || item?.category_name || "";

                  return (
                    <div
                      key={item?.id || item?.qafi_id || idx}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectSearchResult(item);
                      }}
                      className="flex items-center gap-3 p-2 rounded-xl hover:bg-gray-100 cursor-pointer transition-all"
                    >
                      {itemThumb ? (
                        isThumbVideo && isVideoMediaUrl(itemThumb) ? (
                          <video
                            src={`${resolveMediaUrl(itemThumb)}#t=0.1`}
                            className="w-10 h-10 rounded-lg object-cover shrink-0 ring-1 ring-gray-200 bg-black"
                            muted
                            playsInline
                          />
                        ) : (
                          <img
                            src={resolveMediaUrl(itemThumb)}
                            alt={itemTitle}
                            className="w-10 h-10 rounded-lg object-cover shrink-0 ring-1 ring-gray-200"
                          />
                        )
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-gray-200 text-gray-700 font-bold flex items-center justify-center text-xs shrink-0">
                          {itemTitle.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="text-xs sm:text-sm font-semibold text-gray-900 truncate">
                          {itemTitle}
                        </div>
                        <div className="text-[11px] text-gray-500 truncate flex items-center gap-2">
                          <span>@{itemUser}</span>
                          {itemCategory ? (
                            <span className="text-[10px] bg-yellow-100 text-yellow-800 px-1.5 py-0.5 rounded font-medium">
                              {itemCategory}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-xs text-gray-500 p-3 text-center font-medium">
                  {(() => {
                    const tr = t("noResultsFound");
                    return tr && tr !== "noResultsFound" ? tr : `No items found for "${searchQuery}"`;
                  })()}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Info, More, Close */}
        <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto relative">

          <button
            type="button"
            aria-label="info"
            title="Video Information"
            onClick={(e) => {
              e.stopPropagation();
              setShowInfoModal((v) => !v);
            }}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/60 hover:bg-black/80 text-white backdrop-blur-md flex items-center justify-center transition-all hover:scale-105 active:scale-95 shadow-xl border border-white/10 shrink-0"
          >
            <FaInfoCircle className="text-xs sm:text-sm text-white" />
          </button>

          <div className="relative">
            <button
              type="button"
              aria-label="more-options"
              title="More Options"
              onClick={(e) => {
                e.stopPropagation();
                setShowMoreMenu((v) => !v);
              }}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/60 hover:bg-black/80 text-white backdrop-blur-md flex items-center justify-center transition-all hover:scale-105 active:scale-95 shadow-xl border border-white/10 shrink-0"
            >
              <FaEllipsisV className="text-xs sm:text-sm text-white" />
            </button>

            {showMoreMenu && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute right-0 top-full mt-2 w-44 bg-gray-900/95 text-white rounded-xl shadow-2xl border border-white/15 p-1.5 backdrop-blur-md z-50 text-xs space-y-1"
              >
                {typeof onShare === "function" && (
                  <button
                    type="button"
                    onClick={(e) => {
                      setShowMoreMenu(false);
                      stopAndCall(onShare, e);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-white/10 text-left transition-colors"
                  >
                    <FaShare className="text-yellow-400" />
                    <span>{t("share") || "Share"}</span>
                  </button>
                )}
                {typeof onCopy === "function" && (
                  <button
                    type="button"
                    onClick={(e) => {
                      setShowMoreMenu(false);
                      stopAndCall(onCopy, e);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-white/10 text-left transition-colors"
                  >
                    <FaRegCopy className="text-yellow-400" />
                    <span>{t("copyLink") || "Copy link"}</span>
                  </button>
                )}
                {typeof onDownload === "function" && (
                  <button
                    type="button"
                    onClick={(e) => {
                      setShowMoreMenu(false);
                      stopAndCall(onDownload, e);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-white/10 text-left transition-colors"
                  >
                    <FaDownload className="text-yellow-400" />
                    <span>{t("download") || "Download"}</span>
                  </button>
                )}
                {typeof onReport === "function" && (
                  <button
                    type="button"
                    onClick={(e) => {
                      setShowMoreMenu(false);
                      stopAndCall(onReport, e);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-white/10 text-left transition-colors text-red-400"
                  >
                    <FaFlag />
                    <span>{t("reportItem") || "Report"}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            aria-label="close-fullscreen"
            title="Close"
            onClick={(e) => {
              e.stopPropagation();
              onClose?.();
            }}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white hover:bg-gray-100 text-gray-800 border border-gray-200 flex items-center justify-center transition-all hover:scale-105 active:scale-95 flex-shrink-0 shadow-xl"
          >
            <FaTimes className="text-sm sm:text-base" />
          </button>
        </div>
      </div>

      {/* Info Modal */}
      {showInfoModal && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 pointer-events-auto"
        >
          <div className="bg-gray-900 border border-white/20 rounded-2xl p-5 max-w-md w-full text-white shadow-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <h3 className="font-bold text-base text-yellow-400">Media Information</h3>
              <button
                type="button"
                onClick={() => setShowInfoModal(false)}
                className="text-white/60 hover:text-white"
              >
                <FaTimes />
              </button>
            </div>
            <div className="text-xs space-y-2">
              {currentTitleProp && (
                <div>
                  <span className="text-gray-400">Title: </span>
                  <span className="font-semibold text-white">{currentTitleProp}</span>
                </div>
              )}
              {currentUserNameProp && (
                <div>
                  <span className="text-gray-400">Creator: </span>
                  <span className="font-semibold text-yellow-400">@{currentUserNameProp}</span>
                </div>
              )}
              <div>
                <span className="text-gray-400">Likes: </span>
                <span className="font-semibold text-white">{formatCount(likes)}</span>
                <span className="mx-2 text-gray-500">•</span>
                <span className="text-gray-400">Comments: </span>
                <span className="font-semibold text-white">{formatCount(commentsCount || displayComments.length)}</span>
              </div>
              {currentDescriptionProp && (
                <div>
                  <div className="text-gray-400 mb-0.5">Description:</div>
                  <p className="text-gray-200 leading-relaxed max-h-32 overflow-y-auto bg-black/40 p-2 rounded-lg border border-white/5">
                    {currentDescriptionProp}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}



      {/* Right-Side Action Rail */}
      <div
        className="absolute right-3 sm:right-6 md:right-8 top-1/2 -translate-y-1/2 z-30 flex flex-col items-center gap-4 sm:gap-5 md:gap-6"
        onClick={(e) => e.stopPropagation()}
      >
        {(() => {
          const activeIt = selectedResultItem || (typeof author === 'object' && author !== null ? author : { user_id: userId, userId, username: userName, user_image: userImage });
          const activeUid = activeIt?.user_id || activeIt?.userId || activeIt?.created_by || activeIt?.author_id || userId;
          const isSelfViewer = Boolean(
            currentUser?.id &&
            (String(activeUid) === String(currentUser?.id) ||
             (currentUserNameProp && String(currentUserNameProp).toLowerCase() === String(currentUser?.username || currentUser?.name || "").toLowerCase()))
          );
          const authorBadgeTier =
            badgeTierProp ||
            getBadgeTier(activeIt) ||
            getBadgeTier(activeIt?.user) ||
            getBadgeTier(activeIt?.author) ||
            getBadgeTier(author) ||
            (isSelfViewer ? getBadgeTier(currentUser) : null);

          const isAuthorPremium = isUserPremium(activeIt) || isUserPremium(activeIt?.user) || isUserPremium(author) || (isSelfViewer && isUserPremium(currentUser));
          const avatarRingClass = authorBadgeTier 
            ? getBadgeRingClass(authorBadgeTier) 
            : isAuthorPremium
            ? "ring-2 ring-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.5)]"
            : (isLightMedia ? "ring-2 ring-gray-300 dark:ring-white" : "ring-2 ring-white");

          return (userName || resolvedAuthorImage) ? (
            <div className="relative mb-2">
              {resolvedAuthorImage ? (
                <img
                  src={resolvedAuthorImage}
                  alt={userName}
                  onClick={handleProfileRedirect}
                  className={`w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-full object-cover shadow-lg cursor-pointer hover:opacity-80 transition-opacity ${avatarRingClass}`}
                />
              ) : (
                <div
                  onClick={handleProfileRedirect}
                  className={`w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-full ${isLightMedia ? 'bg-gray-200 text-gray-800 dark:bg-white/15 dark:text-white' : 'bg-white/15 text-white'} flex items-center justify-center text-base sm:text-lg md:text-xl font-bold shadow-lg cursor-pointer hover:opacity-80 transition-opacity ${avatarRingClass}`}
                >
                  {(userName || "U").charAt(0).toUpperCase()}
                </div>
              )}
              {authorBadgeTier ? (
                <div className="absolute -bottom-1 -right-1 bg-black/70 rounded-full p-0.5 backdrop-blur-sm drop-shadow-md border border-white/20 pointer-events-none">
                  <BadgeIcon tier={authorBadgeTier} size="xs" />
                </div>
              ) : isAuthorPremium ? (
                <div className="absolute -bottom-1 -right-1 bg-black/70 rounded-full p-1 backdrop-blur-sm drop-shadow-md border border-white/20 pointer-events-none flex items-center justify-center">
                  <FaCrown className="text-yellow-400 w-3 h-3 drop-shadow" />
                </div>
              ) : null}
            </div>
          ) : null;
        })()}

        {typeof onLike === "function" && (
          <button
            type="button"
            aria-label={isLiked ? "unlike" : "like"}
            title={isLiked ? t("unlike") || "Unlike" : t("like") || "Like"}
            onClick={(e) => stopAndCall(onLike, e)}
            className="group flex flex-col items-center gap-1"
          >
            <span
              className={`transition-all duration-200 active:scale-90 ${
                isLiked ? "text-red-500 scale-110" : `${iconColorClass} group-hover:scale-110`
              } drop-shadow-md`}
            >
              <HeartIcon filled={isLiked} />
            </span>
            <span className={`${textColorClass} text-[11px] sm:text-xs md:text-sm font-semibold drop-shadow-md`}>
              {formatCount(likes)}
            </span>
          </button>
        )}

        <button
          type="button"
          aria-label="comments"
          title={t("comments") || "Comments"}
          onClick={(e) => {
            e.stopPropagation();
            setShowComments((v) => !v);
          }}
          className="group flex flex-col items-center gap-1"
        >
          <span
            className={`transition-all duration-200 active:scale-90 ${
              showComments ? "text-yellow-500 scale-110" : `${iconColorClass} group-hover:scale-110`
            } drop-shadow-md`}
          >
            <CommentIcon />
          </span>
          <span className={`${textColorClass} text-[11px] sm:text-xs md:text-sm font-semibold drop-shadow-md`}>
            {formatCount(commentsCount || displayComments.length)}
          </span>
        </button>

        {typeof onSave === "function" && (
          <button
            type="button"
            aria-label={localSaved ? "unsave" : "save"}
            title={localSaved ? t("saved") || "Saved" : t("save") || "Save"}
            onClick={handleLocalSave}
            className="group flex flex-col items-center gap-1"
          >
            <span
              className={`transition-all duration-200 active:scale-90 ${
                localSaved ? "text-yellow-500 scale-110" : `${iconColorClass} group-hover:scale-110`
              } drop-shadow-md`}
            >
              <BookmarkIcon filled={localSaved} />
            </span>
            <span className={`${textColorClass} text-[10px] sm:text-[11px] font-medium drop-shadow-md`}>
              Save
            </span>
          </button>
        )}

        {typeof onShare === "function" && (
          <button
            type="button"
            aria-label="share"
            title={t("share") || "Share"}
            onClick={(e) => stopAndCall(onShare, e)}
            className="group flex flex-col items-center gap-1"
          >
            <span className={`${iconColorClass} group-hover:scale-110 active:scale-90 transition-all duration-200 drop-shadow-md`}>
              <ShareIcon />
            </span>
            <span className={`${textColorClass} text-[10px] sm:text-[11px] font-medium drop-shadow-md`}>
              Share
            </span>
          </button>
        )}

        {typeof onCopy === "function" && (
          <button
            type="button"
            aria-label="copy-link"
            title={t("copyLink") || "Copy link"}
            onClick={(e) => stopAndCall(onCopy, e)}
            className="group flex flex-col items-center gap-1"
          >
            <span className={`${iconColorClass} group-hover:scale-110 active:scale-90 transition-all duration-200 drop-shadow-md`}>
              <CopyIcon />
            </span>
            <span className={`${textColorClass} text-[10px] sm:text-[11px] font-medium drop-shadow-md`}>
              Copy
            </span>
          </button>
        )}

        {typeof onDownload === "function" && (
          <button
            type="button"
            aria-label="download"
            title={t("download") || "Download"}
            onClick={(e) => stopAndCall(onDownload, e)}
            className="group flex flex-col items-center gap-1"
          >
            <span className={`${iconColorClass} group-hover:scale-110 active:scale-90 transition-all duration-200 drop-shadow-md`}>
              <DownloadIcon />
            </span>
            <span className={`${textColorClass} text-[10px] sm:text-[11px] font-medium drop-shadow-md`}>
              Download
            </span>
          </button>
        )}

        <button
          type="button"
          aria-label="report"
          title={t("reportItem") || "Report"}
          onClick={(e) => {
            if (typeof onReport === "function") {
              stopAndCall(onReport, e);
            } else {
              e?.stopPropagation?.();
              setInternalShowReportPost(true);
            }
          }}
          className="group flex flex-col items-center gap-1"
        >
          <span className={`${iconColorClass} group-hover:text-red-400 group-hover:scale-110 active:scale-90 transition-all duration-200 drop-shadow-md`}>
            <FlagIcon />
          </span>
          <span className={`${textColorClass} text-[10px] sm:text-[11px] font-medium drop-shadow-md`}>
            Report
          </span>
        </button>
      </div>

      {/* ───────────────────────── BOTTOM CAPTION & SLIM COMMENT BAR ────────────── */}
      <div
        className={`absolute left-4 sm:left-6 right-20 sm:right-24 md:right-28 ${
          isVideo ? "bottom-16 sm:bottom-20" : "bottom-8 sm:bottom-10"
        } z-30 flex flex-col gap-2 max-h-[50vh] pointer-events-none`}
      >
        {/* Author Info & Caption */}
        <div className="max-w-md sm:max-w-lg shrink-0 pointer-events-auto">
          {(() => {
            const activeIt = selectedResultItem || (typeof author === 'object' && author !== null ? author : { user_id: userId, userId, username: userName, user_image: userImage });
            const activeUid = activeIt?.user_id || activeIt?.userId || activeIt?.created_by || activeIt?.author_id || userId;
            const isSelfViewer = Boolean(
              currentUser?.id &&
              (String(activeUid) === String(currentUser?.id) ||
               (currentUserNameProp && String(currentUserNameProp).toLowerCase() === String(currentUser?.username || currentUser?.name || "").toLowerCase()))
            );
            const authorBadgeTier =
              badgeTierProp ||
              getBadgeTier(activeIt) ||
              getBadgeTier(activeIt?.user) ||
              getBadgeTier(activeIt?.author) ||
              getBadgeTier(author) ||
              (isSelfViewer ? getBadgeTier(currentUser) : null);

            const isAuthorPremium = isUserPremium(activeIt) || isUserPremium(activeIt?.user) || isUserPremium(author) || (isSelfViewer && isUserPremium(currentUser));
            const avatarRingClass = authorBadgeTier 
              ? getBadgeRingClass(authorBadgeTier) 
              : isAuthorPremium
              ? "ring-2 ring-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.5)]"
              : (isLightMedia ? "ring-2 ring-gray-300 dark:ring-white" : "ring-2 ring-white");

            return (currentUserNameProp || resolvedAuthorImage) ? (
              <div
                onClick={handleProfileRedirect}
                className={`${textColorClass} font-bold text-sm sm:text-base md:text-lg drop-shadow-md cursor-pointer inline-flex items-center gap-2.5 mb-1.5 group/author`}
              >
                {/* Circular Profile Avatar */}
                <div className="relative shrink-0">
                  {resolvedAuthorImage ? (
                    <img
                      src={resolvedAuthorImage}
                      alt={currentUserNameProp}
                      className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover shadow-lg group-hover/author:opacity-85 transition-opacity ${avatarRingClass}`}
                    />
                  ) : (
                    <div
                      className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full ${
                        isLightMedia ? 'bg-gray-200 text-gray-800 dark:bg-white/15 dark:text-white' : 'bg-white/20 text-white'
                      } flex items-center justify-center text-xs sm:text-sm font-bold shadow-lg group-hover/author:opacity-85 transition-opacity ${avatarRingClass}`}
                    >
                      {(currentUserNameProp || "U").charAt(0).toUpperCase()}
                    </div>
                  )}
                  {authorBadgeTier ? (
                    <div className="absolute -bottom-0.5 -right-0.5 bg-black/70 rounded-full p-0.5 backdrop-blur-sm drop-shadow border border-white/20 pointer-events-none">
                      <BadgeIcon tier={authorBadgeTier} size="xs" />
                    </div>
                  ) : isAuthorPremium ? (
                    <div className="absolute -bottom-0.5 -right-0.5 bg-black/70 rounded-full p-0.5 backdrop-blur-sm drop-shadow border border-white/20 pointer-events-none flex items-center justify-center">
                      <FaCrown className="text-yellow-400 w-2.5 h-2.5 drop-shadow" />
                    </div>
                  ) : null}
                </div>

                {/* Username + verified badge / crown + Posted date below */}
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-1.5 hover:underline leading-tight">
                    <span>@{currentUserNameProp}</span>
                    {authorBadgeTier ? (
                      <BadgeIcon tier={authorBadgeTier} size="sm" />
                    ) : isAuthorPremium ? (
                      <FaCrown className="text-yellow-400 w-3.5 h-3.5 flex-shrink-0 drop-shadow" title={t("premiumUser") || "Premium User"} />
                    ) : null}
                  </div>
                  {(() => {
                    const rawDate = activeIt?.created_at || activeIt?.date || activeIt?.post_date || activeIt?.createdAt || activeIt?.timestamp;
                    const dateDisplay = rawDate && moment(rawDate).isValid() ? moment(rawDate).fromNow() : "3 days ago";
                    return (
                      <span className="text-[11px] sm:text-xs text-white/70 font-normal drop-shadow-sm leading-tight mt-0.5">
                        {dateDisplay}
                      </span>
                    );
                  })()}
                </div>
              </div>
            ) : null;
          })()}
          {!captionsActive && currentTitleProp ? (
            <div className={`${textColorClass} font-semibold text-xs sm:text-sm drop-shadow-md mb-1 line-clamp-1`}>
              {currentTitleProp}
            </div>
          ) : null}
          {!captionsActive &&
          currentDescriptionProp &&
          String(currentDescriptionProp).trim() &&
          String(currentDescriptionProp).trim() !== String(currentTitleProp || "").trim() &&
          String(currentDescriptionProp).trim() !== String(currentUserNameProp || "").trim() ? (
            <p className={`${subTextColorClass} text-xs sm:text-sm leading-relaxed drop-shadow-md line-clamp-2 mb-1.5`}>
              {currentDescriptionProp}
            </p>
          ) : null}

          {/* Multiple recent comments preview & Show More button */}
          {displayComments.length > 0 && (
            <div className="space-y-1.5 my-1.5 max-w-md">
              {displayComments.slice(0, 3).map((c, i) => {
                const cName =
                  c?.username ||
                  c?.user_name ||
                  c?.userName ||
                  (typeof c?.user === "object" ? (c?.user?.username || c?.user?.name) : null) ||
                  (typeof c?.user === "string" ? c?.user : null) ||
                  c?.author ||
                  (!c?.news_id && !c?.gebc_id && !c?.qafi_id && !c?.post_id ? c?.name : null) ||
                  c?.name ||
                  t("user") ||
                  "User";
                const cAvatar =
                  c?.userImage ||
                  c?.user_image ||
                  c?.avatar ||
                  c?.userimage ||
                  c?.user_avatar ||
                  c?.profile_image;
                const cText = (c?.is_deleted || c?.deleted_at) ? (t("commentWasDeleted") || "This comment was deleted") : (c?.text || c?.comment || c?.message || "");
                const cId = c?.id || c?.commentid || c?.commentId || c?.comment_id;
                const replies = c?.replies || [];

                return (
                  <div key={cId || i} className="flex flex-col gap-1">
                    {(() => {
                      const cIsSelf = currentUser?.id && (
                        String(c?.userId || c?.user_id || c?.user?.id || "") === String(currentUser?.id) ||
                        (cName && String(cName).toLowerCase().trim() === String(currentUser?.username || currentUser?.name || "").toLowerCase().trim())
                      );
                      const cBadgeTier = getBadgeTier(c?.user) || getBadgeTier(c?.author) || getBadgeTier(c) || (cIsSelf ? getBadgeTier(currentUser) : null);
                      const cIsPremium = !cBadgeTier && (
                        isUserPremium(c) ||
                        isUserPremium(c?.user) ||
                        isUserPremium(c?.author) ||
                        c?.is_premium ||
                        c?.premium ||
                        (cIsSelf && isUserPremium(currentUser))
                      );
                      const cAvatarRingClass = cBadgeTier
                        ? getBadgeRingClass(cBadgeTier)
                        : cIsPremium
                        ? "ring-2 ring-yellow-400 shadow-[0_0_6px_rgba(250,204,21,0.5)]"
                        : "ring-1 ring-white/30";

                      return (
                      <div className="flex items-center gap-2.5 text-xs text-white/90 drop-shadow-md w-fit">
                        <div
                          role="button"
                          tabIndex={0}
                          aria-label={`${cName}: ${cText}`}
                          onClick={() => setShowComments(true)}
                          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setShowComments(true); } }}
                          className="flex items-center gap-2 cursor-pointer hover:opacity-90 min-w-0 shrink rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                        >
                          {cAvatar ? (
                            <img
                              src={resolveMediaUrl(cAvatar)}
                              alt={cName}
                              className={`w-5 h-5 rounded-full object-cover shrink-0 ${cAvatarRingClass}`}
                            />
                          ) : (
                            <div className={`w-5 h-5 rounded-full bg-white/25 text-white flex items-center justify-center text-[10px] font-bold shrink-0 ${cAvatarRingClass}`}>
                              {cName.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <span className="font-semibold text-yellow-400 shrink-0 flex items-center gap-1">
                            <span>{cName}</span>
                            {cBadgeTier ? (
                              <BadgeIcon tier={cBadgeTier} size="xs" />
                            ) : cIsPremium ? (
                              <FaCrown className="text-yellow-400 w-2.5 h-2.5 sm:w-3 sm:h-3 flex-shrink-0 drop-shadow" title={t("premiumUser") || "Premium User"} />
                            ) : null}
                            <span>:</span>
                          </span>
                          <span className="text-white drop-shadow-sm truncate max-w-[200px] sm:max-w-[260px]">{cText}</span>
                        </div>
                      </div>
                      );
                    })()}

                    {replies && replies.length > 0 && (
                      <div className="pl-4 border-l border-white/20 ml-2.5 flex flex-col gap-1">
                        {replies.map((r, rIdx) => {
                          const rName =
                            r?.username ||
                            r?.user_name ||
                            r?.userName ||
                            (typeof r?.user === "object" ? (r?.user?.username || r?.user?.name) : null) ||
                            (typeof r?.user === "string" ? r?.user : null) ||
                            r?.author ||
                            (!r?.news_id && !r?.gebc_id && !r?.qafi_id && !r?.post_id ? r?.name : null) ||
                            r?.name ||
                            t("user") ||
                            "User";
                          const rAvatar =
                            r?.userImage ||
                            r?.user_image ||
                            r?.avatar ||
                            r?.userimage ||
                            r?.user_avatar ||
                            r?.profile_image;
                          const rText = (r?.is_deleted || r?.deleted_at) ? (t("commentWasDeleted") || "This comment was deleted") : (r?.text || r?.comment || r?.message || "");
                          const rId = r?.id || r?.commentid || r?.commentId || r?.comment_id;
                          const rIsSelf = currentUser?.id && (
                            String(r?.userId || r?.user_id || r?.user?.id || "") === String(currentUser?.id) ||
                            (rName && String(rName).toLowerCase().trim() === String(currentUser?.username || currentUser?.name || "").toLowerCase().trim())
                          );
                          const rBadgeTier = getBadgeTier(r?.user) || getBadgeTier(r?.author) || getBadgeTier(r) || (rIsSelf ? getBadgeTier(currentUser) : null);
                          const rIsPremium = !rBadgeTier && (
                            isUserPremium(r) ||
                            isUserPremium(r?.user) ||
                            isUserPremium(r?.author) ||
                            r?.is_premium ||
                            r?.premium ||
                            (rIsSelf && isUserPremium(currentUser))
                          );
                          const rAvatarRingClass = rBadgeTier
                            ? getBadgeRingClass(rBadgeTier)
                            : rIsPremium
                            ? "ring-2 ring-yellow-400 shadow-[0_0_6px_rgba(250,204,21,0.5)]"
                            : "ring-1 ring-white/30";

                          return (
                            <div key={rId || rIdx} className="flex items-center gap-2 text-[11px] text-white/80 drop-shadow-md w-fit">
                              <div
                                role="button"
                                tabIndex={0}
                                aria-label={`${rName}: ${rText}`}
                                onClick={() => setShowComments(true)}
                                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setShowComments(true); } }}
                                className="flex items-center gap-1.5 cursor-pointer hover:opacity-90 min-w-0 shrink rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                              >
                                {rAvatar ? (
                                  <img
                                    src={resolveMediaUrl(rAvatar)}
                                    alt={rName}
                                    className={`w-4 h-4 rounded-full object-cover shrink-0 ${rAvatarRingClass}`}
                                  />
                                ) : (
                                  <div className={`w-4 h-4 rounded-full bg-white/25 text-white flex items-center justify-center text-[9px] font-bold shrink-0 ${rAvatarRingClass}`}>
                                    {rName.charAt(0).toUpperCase()}
                                  </div>
                                )}
                                <span className="font-semibold text-yellow-300 shrink-0 flex items-center gap-1">
                                  <span>{rName}</span>
                                  {rBadgeTier ? (
                                    <BadgeIcon tier={rBadgeTier} size="xs" />
                                  ) : rIsPremium ? (
                                    <FaCrown className="text-yellow-400 w-2.5 h-2.5 flex-shrink-0 drop-shadow" title={t("premiumUser") || "Premium User"} />
                                  ) : null}
                                  <span>:</span>
                                </span>
                                <span className="text-white drop-shadow-sm truncate max-w-[180px] sm:max-w-[240px]">{rText}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowComments(true);
                }}
                className="text-xs font-semibold text-yellow-400 hover:text-yellow-300 hover:underline drop-shadow-md pt-0.5 cursor-pointer pointer-events-auto inline-flex items-center gap-1"
              >
                {(() => {
                  const tr = t("showMore");
                  return tr && tr !== "showMore" ? tr : "Show more";
                })()} ({commentsCount || displayComments.length}) →
              </button>
            </div>
          )}
        </div>

        {/* Sleek White Platform Standard Comment Input Bar */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md sm:max-w-lg pointer-events-auto flex flex-col gap-1.5"
        >
          {editingComment ? (
            <div className="flex items-center gap-2 text-xs text-yellow-400 font-medium bg-black/60 backdrop-blur-md border border-white/10 px-3 py-1.5 rounded-full w-fit drop-shadow-md">
              <span>Editing comment</span>
              <button
                type="button"
                onClick={() => {
                  setEditingComment(null);
                  setCommentText("");
                }}
                className="hover:text-red-400 font-bold ml-1 cursor-pointer"
              >
                ✕
              </button>
            </div>
          ) : replyingTo ? (
            <div className="flex items-center gap-2 text-xs text-yellow-400 font-medium bg-black/60 backdrop-blur-md border border-white/10 px-3 py-1.5 rounded-full w-fit drop-shadow-md">
              <span>Replying to @{replyingTo.username || replyingTo.user_name || "comment"}</span>
              <button type="button" onClick={() => setReplyingTo(null)} className="hover:text-red-400 font-bold ml-1 cursor-pointer">
                ✕
              </button>
            </div>
          ) : null}
          <div className="flex items-center gap-2 bg-white text-gray-900 rounded-full px-3 py-1.5 h-10 sm:h-11 border border-gray-200 shadow-xl focus-within:border-yellow-400 focus-within:ring-1 focus-within:ring-yellow-400 transition-all">
            {/* User Profile Avatar inside comment bar */}
            {currentUser ? (
              currentUser?.profile_image || currentUser?.user_image || currentUser?.avatar ? (
                <img
                  src={resolveMediaUrl(currentUser?.profile_image || currentUser?.user_image || currentUser?.avatar)}
                  alt="You"
                  className="w-7 h-7 rounded-full object-cover shrink-0 ring-1 ring-gray-200 shadow-sm"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-yellow-400 text-gray-900 flex items-center justify-center text-xs font-bold shrink-0 shadow-sm">
                  {(currentUser?.name || currentUser?.username || "U").charAt(0).toUpperCase()}
                </div>
              )
            ) : null}
            <EmojiPicker onSelect={(em) => setCommentText((prev) => (prev || "") + em)} />
            <input
              ref={bottomInputRef}
              type="text"
              placeholder={
                editingComment
                  ? "Edit comment..."
                  : replyingTo
                  ? `Replying to @${replyingTo.username || replyingTo.user_name || 'comment'}...`
                  : (t("writeComment") || "Add comment...")
              }
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleSubmitComment();
                }
              }}
              className="flex-1 bg-transparent text-gray-900 placeholder-gray-400 text-xs sm:text-sm outline-none border-none ring-0 min-w-0 py-0.5"
            />
            <button
              type="button"
              onClick={handleSubmitComment}
              disabled={!commentText.trim() || submitting}
              className={`p-1.5 rounded-full transition-all ${
                commentText.trim()
                  ? "bg-yellow-400 text-gray-900 hover:bg-yellow-300 scale-105 shadow-md"
                  : "text-gray-300 cursor-not-allowed"
              }`}
            >
              <IoSendOutline className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ───────────────────── GALLERY PREV / NEXT + COUNTER ───────── */}
      {hasGallery && gallery.length > 1 && (
        <>
          <button
            type="button"
            aria-label="previous-image"
            onClick={(e) => {
              e.stopPropagation();
              setGalleryIndex((i) => (i - 1 + gallery.length) % gallery.length);
            }}
            className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-black/55 hover:bg-black/80 text-white backdrop-blur-md flex items-center justify-center transition-all hover:scale-105 active:scale-95 shadow-lg border border-white/10"
          >
            <FaChevronLeft className="text-[18px]" />
          </button>
          <button
            type="button"
            aria-label="next-image"
            onClick={(e) => {
              e.stopPropagation();
              setGalleryIndex((i) => (i + 1) % gallery.length);
            }}
            className="absolute right-16 sm:right-20 md:right-24 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-black/55 hover:bg-black/80 text-white backdrop-blur-md flex items-center justify-center transition-all hover:scale-105 active:scale-95 shadow-lg border border-white/10"
          >
            <FaChevronRight className="text-[18px]" />
          </button>
          <div className="absolute bottom-20 sm:bottom-24 left-1/2 -translate-x-1/2 z-30 px-3 py-1 rounded-full bg-black/60 text-white text-xs backdrop-blur-md border border-white/10 shadow-md">
            {galleryIndex + 1} / {gallery.length}
          </div>
        </>
      )}

      {/* Overlay Comment Delete Confirmation Modal */}
      {deletingComment && (
        <Modal
          isOpen={Boolean(deletingComment)}
          onClose={() => !isDeletingOverlay && setDeletingComment(null)}
          title="Delete Comment"
          size="xs"
        >
          <div className="py-2 text-center text-gray-800 dark:text-white">
            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto mb-3 text-lg">
              <FaTrash />
            </div>
            <h3 className="text-base font-semibold">Delete this comment?</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5 leading-relaxed">
              Are you sure you want to delete your comment? This cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2.5 mt-5">
              <button
                type="button"
                disabled={isDeletingOverlay}
                onClick={() => setDeletingComment(null)}
                className="px-3.5 py-1.5 text-xs font-medium rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-dark_bg_2 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingOverlay}
                onClick={handleConfirmDeleteOverlayComment}
                className="px-4 py-1.5 text-xs font-medium rounded-lg bg-red-600 hover:bg-red-700 text-white transition disabled:opacity-50 cursor-pointer"
              >
                {isDeletingOverlay ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ───────────────────────── COMMENTS PANEL ──────────────────── */}
      {showComments && (
        <div
          className="absolute right-0 top-0 bottom-0 z-40 w-full sm:w-[420px] bg-white dark:bg-dark_bg_4 ring-1 ring-black/5 dark:ring-white/10 shadow-2xl flex flex-col text-gray-800 dark:text-dark_text_1"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-dark_bg_5 shrink-0">
            <div className="text-gray-900 dark:text-dark_text_1 font-semibold">
              {t("comments") || "Comments"}{" "}
              <span className="text-gray-500 dark:text-dark_text_2 font-normal">
                ({Array.isArray(comments) ? countLiveComments(comments) : commentsCount || 0})
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowComments(false)}
                aria-label="close-comments"
                className="w-9 h-9 rounded-full bg-gray-100 dark:bg-dark_bg_3 hover:bg-gray-200 dark:hover:bg-dark_bg_5 text-gray-700 dark:text-dark_text_1 flex items-center justify-center transition-all"
              >
                <FaTimes />
              </button>
            </div>
          </div>

          {/* Comments list */}
          <div
            ref={commentsListRef}
            className="flex-1 overflow-auto px-5 py-4 text-sm text-gray-800 dark:text-dark_text_1"
          >
            {commentsError ? (
              <div className="mb-3 px-3 py-2 rounded-md bg-red-500/10 dark:bg-red-500/20 ring-1 ring-red-500/30 text-red-700 dark:text-red-200 text-xs">
                {commentsError}
              </div>
            ) : null}

            {/* Posts that aren't auth'd / supported by the hook fall back to the hint */}
            {!onCommentSubmit && !onFetchComments ? (
              <p className="text-gray-500 dark:text-dark_text_2 italic mb-3">
                {t("openFullPageHint") ||
                  "Open the full post to view and write comments."}
              </p>
            ) : null}

            {isCommentsLoading && (!comments || comments.length === 0) && optimisticComments.length === 0 ? (
              <div className="space-y-4">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="animate-pulse flex items-start gap-3">
                    <div className="w-9 h-9 rounded-full bg-gray-200 dark:bg-dark_bg_3 shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-1/3 rounded bg-gray-200 dark:bg-dark_bg_3" />
                      <div className="h-3 w-3/4 rounded bg-gray-200 dark:bg-dark_bg_3" />
                    </div>
                  </div>
                ))}
              </div>
            ) : null}

            {!isCommentsLoading &&
            Array.isArray(comments) &&
            comments.length === 0 &&
            optimisticComments.length === 0 ? (
              <div className="text-center py-10">
                <p className="text-gray-700 dark:text-gray-200 font-semibold">
                  {t("noCommentsYet") || "No comments yet"}
                </p>
                <p className="text-gray-500 dark:text-gray-400 text-xs mt-1">
                  {t("beTheFirstToComment") || "Be the first to comment."}
                </p>
              </div>
            ) : null}

            <ul className="space-y-4">
              {/* Optimistic rows first (most recent) */}
              {optimisticComments.map((c) => (
                <CommentRow
                  key={c.id}
                  c={c}
                  optimistic
                  highlightColor="bg-yellow-50 dark:bg-yellow-400/10 ring-yellow-300 dark:ring-yellow-400/30"
                />
              ))}
              {(Array.isArray(comments) ? comments : []).map((c, idx) => (
                <CommentRow
                  key={c?.id || c?.commentid || c?.commentId || idx}
                  c={c}
                  onReply={setReplyingTo}
                  moduleType={moduleType}
                  onCommentUpdated={() => {
                    if (typeof onFetchComments === "function") onFetchComments();
                  }}
                  onCommentDeleted={() => {
                    if (typeof onFetchComments === "function") onFetchComments();
                  }}
                />
              ))}
            </ul>
          </div>

          {/* Comment input — uses the same EmojiInput (wraps AppInput) as PostDetail */}
          {onCommentSubmit || onComment ? (
            <div className="shrink-0 border-t border-gray-200 dark:border-dark_bg_5 p-3 sm:p-4 bg-gray-50 dark:bg-dark_bg_3 flex flex-col gap-1">
              {replyingTo && (
                <div className="flex items-center gap-2 text-xs text-primary font-medium bg-primary/10 px-2 py-1 rounded-md w-fit mb-1">
                  <span>Replying to @{replyingTo.username || replyingTo.user_name || "comment"}</span>
                  <button type="button" onClick={() => setReplyingTo(null)} className="hover:text-red-500 cursor-pointer">
                    ✕
                  </button>
                </div>
              )}
              {token && currentUser ? (
                <EmojiInput
                  placeholder={
                    replyingTo
                      ? `Replying to @${replyingTo.username || replyingTo.user_name || 'comment'}...`
                      : (t("writeComment") || t("writeAComment") || "Write a comment...")
                  }
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  onSubmit={() => handleSubmitComment()}
                  onEmojiSelect={(em) => setCommentText((c) => (c || "") + em)}
                  isActive={commentText?.trim?.()?.length > 0}
                  readOnly={submitting}
                />
              ) : (
                <div className="text-center text-sm text-gray-500 dark:text-dark_text_2 py-2">
                  {t("pleaseLoginToComment") || "Please log in to comment."}
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}

      {internalShowReportPost && (
        <ReportItemModal
          isOpen={internalShowReportPost}
          onClose={() => setInternalShowReportPost(false)}
          moduleType={moduleType}
          itemId={getItemAnyId(selectedResultItem) || userId}
          reportedUserId={selectedResultItem?.user_id || selectedResultItem?.userId || selectedResultItem?.created_by || selectedResultItem?.author_id || userId}
        />
      )}

      {reportingOverlayComment && (
        <ReportCommentModal
          isOpen={Boolean(reportingOverlayComment)}
          onClose={() => setReportingOverlayComment(null)}
          commentId={reportingOverlayComment.id || reportingOverlayComment.commentid || reportingOverlayComment.commentId}
          reportedUserId={
            reportingOverlayComment.userId ||
            reportingOverlayComment.user_id ||
            reportingOverlayComment.user?.id
          }
          reportedUserName={
            reportingOverlayComment.username ||
            reportingOverlayComment.user_name ||
            reportingOverlayComment.userName ||
            reportingOverlayComment.user?.username ||
            reportingOverlayComment.author ||
            "User"
          }
          commentText={
            reportingOverlayComment.text ||
            reportingOverlayComment.comment ||
            reportingOverlayComment.message ||
            ""
          }
          module={moduleType || detectCommentModule(reportingOverlayComment)}
        />
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// CommentRow
// Sub-component that renders a single comment in the slide-in panel.
// Mirrors the field-name fallbacks used elsewhere in the codebase so that any
// backend response shape works.
// ---------------------------------------------------------------------------
const CommentRow = ({
  c,
  optimistic = false,
  highlightColor = "",
  onReply,
  isNested = false,
  moduleType = null,
  onCommentUpdated,
  onCommentDeleted,
}) => (
  <SharedCommentItem
    as="li"
    commentObject={c}
    optimistic={optimistic}
    highlightColor={highlightColor}
    onReply={onReply}
    isNested={isNested}
    module={c?.module || moduleType}
    onCommentUpdated={onCommentUpdated}
    onCommentDeleted={onCommentDeleted}
  />
);

export default FullscreenMediaViewer;
