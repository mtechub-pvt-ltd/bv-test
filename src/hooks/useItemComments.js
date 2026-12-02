import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { NOTIFICATION_MODULES } from "../app/features/user/global";

import {
  getVideoAllComments,
  addCommentOnVideo,
} from "../app/features/videomania";
import {
  getPicTourComments,
  addCommentOnPicTour,
} from "../app/features/pictours";
import {
  getCinematicComments,
  addCommentOnCinematic,
} from "../app/features/cinematic";
import {
  getOnNewsComments,
  addCommentOnOnNews,
} from "../app/features/onnews";
import {
  getKidVidsComments,
  addCommentOnKidVids,
} from "../app/features/kidvids";
import {
  getQafiComments,
  addCommentOnQafi,
} from "../app/features/qafi";
import {
  getSportsAndSportsComments,
  addCommentOnSportsAndSports,
} from "../app/features/sportsandsports";
import {
  getEbicComments,
  addCommentOnEbic,
} from "../app/features/ebic";
import {
  getTvProgmaxComments,
  addCommentOnTvProgmax,
} from "../app/features/tvprogmax";
import {
  getLearningHobbiesComments,
  addCommentOnLearningHobbies,
} from "../app/features/learningandhobbies";
import {
  getFanStarComments,
  addCommentOnFanStar,
} from "../app/features/fanstarzone";
import {
  getOpenLettersComments,
  addCommentOnOpenLetters,
} from "../app/features/openletters";
import {
  getMondoMarketComments,
  addComment as addMondoMarketComment,
} from "../app/features/mondomarket";

/* eslint-disable no-console */

// ---------------------------------------------------------------------------
// Module URL slug <-> NOTIFICATION_MODULES resolver
// ---------------------------------------------------------------------------
const slugByModuleType = {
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

const inferModuleSlugFromItem = (item) => {
  if (!item) return null;
  if (item?.video_id) return "video-mania";
  if (item?.tour_id || item?.pic_tour_id || item?.pic_tours_id) return "pic-tours";
  if (item?.news_id) return "on-news";
  if (item?.sports_id || item?.sport_id) return "sports-&-sports";
  if (item?.qafi_id) return "qafi";
  if (item?.gebc_id) return "ebic";
  if (item?.letter_id || item?.post_id) return "open-letters";
  if (item?.item_id || item?.mondo_market_id) return "mondo-market";
  return null;
};

// ---------------------------------------------------------------------------
// Module-specific ID resolvers — 1:1 mirror of PostDetailPage.refreshComments
// Returns both the API id and the request params expected by the thunk.
// ---------------------------------------------------------------------------
const buildFetchParams = (moduleName, item, token) => {
  // mondomarket uses { token, payload: { item_id } }
  if (moduleName === "mondo-market") {
    const itemId =
      item?.item_id || item?.mondo_market_id || item?.id || null;
    if (!itemId) return null;
    return { token, payload: { item_id: itemId } };
  }
  // open-letters allows no-token reads
  const id = (() => {
    switch (moduleName) {
      case "video-mania":
        return (item && (item?.video_id || item?.id)) || null;
      case "pic-tours":
        return (item && (item?.tour_id || item?.pic_tour_id || item?.pic_tours_id || item?.id)) || null;
      case "on-news":
        return (item && (item?.news_id || item?.id)) || null;
      case "kid-vids":
      case "learning-and-hobbies":
      case "fan-star-zone":
      case "cinematic":
        return (item && (item?.video_id || item?.id)) || null;
      case "qafi":
        return (item && (item?.qafi_id || item?.id)) || null;
      case "sports-&-sports":
        return (item && (item?.sports_id || item?.sport_id || item?.id)) || null;
      case "ebic":
        return (item && (item?.gebc_id || item?.id)) || null;
      case "tv-progmax":
        return (item && (item?.video_id || item?.id)) || null;
      case "open-letters":
        return (item && (item?.post_id || item?.letter_id || item?.id)) || null;
      default:
        return null;
    }
  })();
  if (id == null) return null;

  const params = { token, id };
  // Mirrors PostDetailPage exactly:
  return params;
};

// ---------------------------------------------------------------------------
// Module-specific comment payload builder — 1:1 mirror of
// PostDetailPage.addCommentHandler. Field names + conditional `type` flags
// are preserved exactly so the backend receives the same body it does on
// the real detail page.
// ---------------------------------------------------------------------------
const buildCommentPayload = (moduleName, item, userId, text, parentCommentId = null) => {
  const parentObj = parentCommentId ? { parent_comment_id: parentCommentId } : {};
  switch (moduleName) {
    case "video-mania": {
      const videoId = (item && (item?.video_id || item?.id)) || null;
      const payload = { user_id: userId, video_id: videoId, comment: text, ...parentObj };
      return payload;
    }
    case "pic-tours": {
      const picTourId = (item && (item?.tour_id || item?.pic_tour_id || item?.pic_tours_id || item?.id)) || null;
      const payload = { user_id: userId, pic_tours_id: picTourId, comment: text, ...parentObj };
      return payload;
    }
    case "mondo-market": {
      return {
        item_id: (item && (item?.item_id || item?.mondo_market_id || item?.id)) || null,
        user_id: userId,
        comment: text,
        ...parentObj,
      };
    }
    case "on-news": {
      const newsId = (item && (item?.news_id || item?.id)) || null;
      return { comment: text, NEWS_id: newsId, user_id: userId, ...parentObj };
    }
    case "kid-vids":
    case "learning-and-hobbies":
    case "fan-star-zone": {
      const videoId = (item && (item?.video_id || item?.id)) || null;
      return { user_id: userId, video_id: videoId, comment: text, ...parentObj };
    }
    case "sports-&-sports": {
      const sportId = (item && (item?.sports_id || item?.sport_id || item?.id)) || null;
      return { comment: text, sport_id: sportId, user_id: userId, ...parentObj };
    }
    case "ebic": {
      const gebcId = (item && (item?.gebc_id || item?.id)) || null;
      return { user_id: userId, GEBC_id: gebcId, comment: text, ...parentObj };
    }
    case "cinematic": {
      const videoId = (item && (item?.video_id || item?.id)) || null;
      return { user_id: userId, video_id: videoId, comment: text, ...parentObj };
    }
    case "tv-progmax": {
      const videoId = (item && (item?.video_id || item?.id)) || null;
      const payload = { user_id: userId, video_id: videoId, comment: text, ...parentObj };
      return payload;
    }
    case "qafi": {
      const qafiId = (item && (item?.qafi_id || item?.id)) || null;
      return { comment: text, QAFI_id: qafiId, user_id: userId, ...parentObj };
    }
    case "open-letters": {
      const letterId = (item && (item?.post_id || item?.letter_id || item?.id)) || null;
      return { letter_id: letterId, user_id: userId, comment: text, ...parentObj };
    }
    default:
      return null;
  }
};

// ---------------------------------------------------------------------------
// Thunk-pair lookup (get + add) per module
// ---------------------------------------------------------------------------
const getThunkPair = (moduleName) => {
  switch (moduleName) {
    case "video-mania":
      return { get: getVideoAllComments, add: addCommentOnVideo };
    case "pic-tours":
      return { get: getPicTourComments, add: addCommentOnPicTour };
    case "cinematic":
      return { get: getCinematicComments, add: addCommentOnCinematic };
    case "on-news":
      return { get: getOnNewsComments, add: addCommentOnOnNews };
    case "kid-vids":
      return { get: getKidVidsComments, add: addCommentOnKidVids };
    case "qafi":
      return { get: getQafiComments, add: addCommentOnQafi };
    case "sports-&-sports":
      return { get: getSportsAndSportsComments, add: addCommentOnSportsAndSports };
    case "ebic":
      return { get: getEbicComments, add: addCommentOnEbic };
    case "tv-progmax":
      return { get: getTvProgmaxComments, add: addCommentOnTvProgmax };
    case "learning-and-hobbies":
      return { get: getLearningHobbiesComments, add: addCommentOnLearningHobbies };
    case "fan-star-zone":
      return { get: getFanStarComments, add: addCommentOnFanStar };
    case "open-letters":
      return { get: getOpenLettersComments, add: addCommentOnOpenLetters };
    case "mondo-market":
      return { get: getMondoMarketComments, add: addMondoMarketComment };
    default:
      return null;
  }
};

/**
 * useItemComments
 * ---------------
 * Fetches + posts comments using the same payloads PostDetailPage uses.
 *
 * Returns:
 *   { comments, commentsCount, isLoading, error,
 *     fetchComments, addComment, refresh,
 *     isSupported, moduleName }
 */
export const useItemComments = ({ moduleName, moduleType, item, autoFetch = false } = {}) => {
  const dispatch = useDispatch();
  const token = useSelector((state) => state.auth?.token);
  const user = useSelector((state) => state.user?.user);

  const [comments, setComments] = useState([]);
  const [commentsCount, setCommentsCount] = useState(
    Number(
      item?.comments ??
        item?.comments_count ??
        item?.total_comments ??
        item?.totalComments ??
        item?.comment_count ??
        0
    ) || 0
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Resolve module slug once per call. moduleName > moduleType > item shape.
  const effectiveModule =
    moduleName ||
    (moduleType && slugByModuleType[moduleType]) ||
    inferModuleSlugFromItem(item) ||
    null;

  const pair = getThunkPair(effectiveModule);
  const isSupported = Boolean(pair);

  // -------------------------------------------------------------------------
  // Fetch comments
  // -------------------------------------------------------------------------
  const fetchComments = useCallback(async () => {
    if (!pair?.get) return;
    const params = buildFetchParams(effectiveModule, item, token);
    if (!params) {
      setError("Missing id for this item");
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const result = await dispatch(pair.get(params)).unwrap();
      const list =
        result?.AllComents ||
        result?.AllComments ||
        result?.comments ||
        result?.Comments ||
        result?.data?.comments ||
        result?.data?.Comments ||
        [];
      setComments(Array.isArray(list) ? list : []);
      setCommentsCount(
        result?.totalComments ??
          result?.total_comments ??
          result?.TotalComments ??
          (Array.isArray(list) ? list.length : 0)
      );
    } catch (err) {
      console.error("[useItemComments] fetch failed", { module: effectiveModule, params, err });
      setError(err?.response?.data?.message || err?.message || "Failed to load comments");
    } finally {
      setIsLoading(false);
    }
  }, [dispatch, effectiveModule, item, pair, token]);

  // -------------------------------------------------------------------------
  // Post a new comment
  // -------------------------------------------------------------------------
  const addComment = useCallback(
    async (text, parentCommentId = null) => {
      const cleaned = String(text || "").trim();
      if (!cleaned) return false;
      if (!token) {
        setError("Please login to comment");
        return false;
      }
      if (!pair?.add) {
        setError("Comments not available for this item");
        return false;
      }

      const payload = buildCommentPayload(effectiveModule, item, user?.id, cleaned, parentCommentId);
      if (!payload) {
        setError("Could not build comment payload");
        return false;
      }

      const request = { token, payload };

      // Try the add up to twice - many of these endpoints intermittently
      // throw 5xx from the backend (often a Cloudflare/Lambda cold start),
      // and PostDetailPage silently retries via the navigation re-fetch. We
      // make the same pattern visible here so the user sees the comment
      // posted even after a transient failure.
      let attempts = 0;
      while (attempts < 2) {
        attempts += 1;
        try {
          await dispatch(pair.add(request)).unwrap();
          await fetchComments();
          return true;
        } catch (err) {
          const status = err?.response?.status;
          const data = err?.response?.data;
          // the request is NOT logged: it contains the login token
          console.error("[useItemComments] POST comment failed", {
            module: effectiveModule,
            status,
            data,
            attempt: attempts,
          });

          // If we have one more attempt AND the error is a 5xx (transient),
          // retry once after a short wait.
          if (attempts < 2 && status >= 500 && status < 600) {
            await new Promise((r) => setTimeout(r, 250));
            continue;
          }

          const serverMsg =
            data?.message || data?.error || data?.msg || (typeof data === "string" ? data : null);
          setError(serverMsg || err?.message || "Failed to post comment");
          return false;
        }
      }
      return false;
    },
    [dispatch, effectiveModule, fetchComments, item, pair, token, user?.id]
  );

  // -------------------------------------------------------------------------
  // Optional eager fetch on mount
  // -------------------------------------------------------------------------
  const fetchedOnceRef = useRef(false);
  useEffect(() => {
    if (autoFetch && !fetchedOnceRef.current && pair) {
      fetchedOnceRef.current = true;
      fetchComments();
    }
  }, [autoFetch, fetchComments, pair]);

  return {
    comments,
    commentsCount,
    isLoading,
    error,
    fetchComments,
    addComment,
    isSupported,
    moduleName: effectiveModule,
  };
};

export default useItemComments;
