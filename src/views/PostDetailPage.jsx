import React, { useEffect, useState, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useParams, useNavigate } from "react-router-dom";
import { FaChevronLeft } from "react-icons/fa";
import PostDetail from "../components/ui/PostDetail";
import { firstGalleryImage, allGalleryImageUrls } from "../utils/common/firstGalleryImage";
import { resolveModuleMedia } from "../utils/common/resolveModuleMedia";
import ReportItemModal from "../components/modal/ReportItemModal";
import ShareModal from "../components/modal/ShareModal";
import { client } from "../configs/client";
// notifications
import { createNotification } from "../app/features/notification";
import { NOTIFICATION_MODULES } from "../app/features/user/global";
// user
import { getUserProfileData } from "../app/features/user";
import { useTranslation } from "../utils/useTranslation";
import { resolveSaveModuleName } from "../utils/saveModule";
import { formatMondoLocationLine } from "../utils/mondoLocation";
import LanguagePicker from "../components/language/LanguagePicker";
// video-mania
import { getVideoAllComments, addCommentOnVideo, getVideoAllLikes, likeUnlikeVideo } from "../app/features/videomania";
// pic tours
import { getPicTourComments, addCommentOnPicTour, getPicTourLikes, likeUnlikePicTour } from "../app/features/pictours";
// mondo market
import { getMondoMarketComments, addComment as addMondoComment, sendOffer, likeUnlikeMondoMarketItem } from "../app/features/mondomarket";
import SendOfferModal from "../components/modal/SendOfferModal";
import { Toast } from "../components/theme/Toast";
import socketService from "../services/socketService";
// cinematic
import { getCinematicComments, addCommentOnCinematic, getCinematicLikes, likeUnlikeCinematic } from "../app/features/cinematic";
// on-news
import { getOnNewsComments, addCommentOnOnNews, getOnNewsLikes, likeUnlikeOnNews } from "../app/features/onnews";
// kid vids
import { getKidVidsComments, addCommentOnKidVids, getKidVidsLikes, likeUnlikeKidVids } from "../app/features/kidvids";
// sports & sports
import { getSportsAndSportsComments, addCommentOnSportsAndSports, getSportsAndSportsLikes, likeUnlikeSportsAndSports, getSportById } from "../app/features/sportsandsports";
// ebic
import { getEbicComments, addCommentOnEbic, getEbicLikes, likeUnlikeEbic } from "../app/features/ebic";
// tv-progmax
import { getTvProgmaxComments, addCommentOnTvProgmax, getTvProgmaxLikes, likeUnlikeTvProgmax } from "../app/features/tvprogmax";
// learning and hobbies
import { getLearningHobbiesComments, addCommentOnLearningHobbies, getLearningHobbiesLikes, likeUnlikeLearningHobbies } from "../app/features/learningandhobbies";
// fan star zone
import { getFanStarComments, addCommentOnFanStar, getFanStarLikes, likeUnlikeFanStar } from "../app/features/fanstarzone";
// qafi
import { getQafiComments, addCommentOnQafi, getQafiLikes, likeUnlikeQafi } from "../app/features/qafi";
// open letters
import { getOpenLettersComments, addCommentOnOpenLetters, getOpenLettersLikes, likeUnlikeLetter } from "../app/features/openletters";

const PostDetailPage = ({ item: propItem }) => {
  const dispatch = useDispatch();
  const { token } = useSelector((state) => state.auth);
  const { user } = useSelector((state) => state.user);
  const location = useLocation();
  const params = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const moduleName = params.module; // e.g., 'video-mania', 'pic-tours', 'mondo-market', 'cinematic'
  const id = params.id;

  // ---------------------------------------------------------------------------
  // Item persistence across navigations (page refresh, Stripe redirect, etc.)
  // ---------------------------------------------------------------------------
  // Items are stored in localStorage keyed by module + id when first loaded.
  // This allows the page to render its media even after location.state is lost.
  const lsKey = `wg_item_${moduleName}_${id}`;

  // On mount: try to restore from localStorage if nothing came from location.state
  const [fetchedItem, setFetchedItem] = useState(() => {
    try {
      // First priority: sessionStorage set by ProfileSettingsModal before Stripe redirect
      const sessionKey = `wg_post_item_${location.pathname}`;
      const sessionRaw = sessionStorage.getItem(sessionKey);
      if (sessionRaw) {
        sessionStorage.removeItem(sessionKey);
        sessionStorage.removeItem('wg_pending_download_item');
        return JSON.parse(sessionRaw);
      }
      // Second priority: localStorage written on every visit
      const raw = localStorage.getItem(lsKey);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* ignore */ }
    return null;
  });

  const stateItem = location && location.state && (location.state.video || location.state.tour || location.state.mondo || location.state.item);
  const [fetchedPost, setFetchedPost] = useState(null);
  const [isItemFetching, setIsItemFetching] = useState(false);

  const item = propItem || stateItem || fetchedPost || fetchedItem || null;

  const searchParams = new URLSearchParams(location.search);
  const targetCommentId = searchParams.get("comment_id") || location.state?.scrollToCommentId || null;

  useEffect(() => {
    if (!moduleName || !id) return;
    if (propItem || stateItem || fetchedPost) return;

    setIsItemFetching(true);
    let endpoint = "";
    switch (moduleName) {
      case "video-mania":
        endpoint = `/xpi/getSpecificVideo/${id}`;
        break;
      case "pic-tours":
        endpoint = `/picTour/getSpecificPicTour/${id}`;
        break;
      case "on-news":
        endpoint = `/news/getSpecificNews/${id}`;
        break;
      case "sports-&-sports":
        endpoint = `/sports/getSpecificSport/${id}`;
        break;
      case "ebic":
        endpoint = `/gebc/getSpecificGEBC/${id}`;
        break;
      case "open-letters":
        endpoint = `/letter/getSpecificLetter/${id}`;
        break;
      case "qafi":
        endpoint = `/qafi/getSpecificQafi/${id}`;
        break;
      case "mondo-market":
        endpoint = `/item/getSpecificItem/${id}`;
        break;
      case "kid-vids":
        endpoint = `/kidVids/getSpecificKidVid/${id}`;
        break;
      case "tv-progmax":
        endpoint = `/tvProgmax/getSpecificTvProgmax/${id}`;
        break;
      case "learning-and-hobbies":
        endpoint = `/learningHobbies/getSpecificLearningHobbies/${id}`;
        break;
      case "fan-star-zone":
        endpoint = `/fanStar/getSpecificFanStar/${id}`;
        break;
      case "cinematic":
        endpoint = `/cinematics/getSpecificCinematic/${id}`;
        break;
      default:
        break;
    }

    if (endpoint) {
      const url = user?.id ? `${endpoint}?user_id=${user.id}` : endpoint;
      client
        .get(url)
        .then((res) => {
          const raw =
            res.data?.picTour ||
            res.data?.Video ||
            res.data?.postLetter ||
            res.data?.QAFI ||
            res.data?.GEBC ||
            res.data?.News ||
            res.data?.data ||
            res.data?.result ||
            res.data?.video ||
            res.data?.news ||
            res.data?.tour ||
            res.data?.item ||
            res.data?.letter ||
            res.data?.qafi ||
            res.data?.gebc ||
            res.data?.sport ||
            res.data?.sports ||
            res.data?.kidVid ||
            res.data?.tvProgmax ||
            res.data?.learningHobby ||
            res.data?.fanStar ||
            res.data?.cinematic ||
            res.data;
          const postObj = Array.isArray(raw) ? raw[0] : raw;
          if (postObj && typeof postObj === "object") {
            setFetchedPost(postObj);
          }
        })
        .catch((err) => {
          console.error("Failed to fetch post by ID:", err);
        })
        .finally(() => {
          setIsItemFetching(false);
        });
    } else {
      setIsItemFetching(false);
    }
  }, [propItem, stateItem, fetchedPost, moduleName, id]);

  const [comments, setComments] = useState([]);
  const [replyingTo, setReplyingTo] = useState(null);
  const [commentsCount, setCommentsCount] = useState(0);
  const [likes, setLikes] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    if (item) {
      setIsSaved(Boolean(item.is_saved || item.saved || item.is_saved_by_user || item.saved_by_me || item.original_post?.is_saved));
    }
  }, [item]);

  const [showOfferModal, setShowOfferModal] = useState(false);
  const [isCommentsLoading, setIsCommentsLoading] = useState(true);
  const [isOfferLoading, setIsOfferLoading] = useState(false);
  const [isSaveLoading, setIsSaveLoading] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  // Save item to localStorage whenever we have valid data so it survives refreshes,
  // external redirects (Stripe), and back-navigations.
  useEffect(() => {
    if (item && moduleName && id) {
      try {
        localStorage.setItem(lsKey, JSON.stringify(item));
        // Also write for the payment-modal sessionStorage chain
        sessionStorage.setItem('wg_pending_download_item', JSON.stringify(item));
      } catch (e) { /* ignore quota errors */ }
    }
  }, [item, lsKey]);

  const viewRecordedRef = useRef(false);
  useEffect(() => {
    viewRecordedRef.current = false;
  }, [moduleName, id]);

  useEffect(() => {
    if (!token || !id || !user?.id || viewRecordedRef.current) return;
    const headers = { Authorization: `Bearer ${token}` };
    if (moduleName === "video-mania") {
      client
        .post("/xpi/viewVideo", { video_id: Number(id), user_id: user.id }, { headers })
        .catch(() => {});
      viewRecordedRef.current = true;
    } else if (moduleName === "pic-tours") {
      client
        .post("/picTour/viewTour", { pic_tours_id: Number(id), user_id: user.id }, { headers })
        .catch(() => {});
      viewRecordedRef.current = true;
    }
  }, [token, id, moduleName, user?.id]);

  // After a successful payment Stripe returns with ?success=true.
  // Refresh the logged-in user's profile so is_premium updates immediately
  // and the download button works without requiring a manual page reload.
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    if (searchParams.get('success') === 'true' && token && user?.id) {
      dispatch(getUserProfileData({ userId: user.id, token }));
      // Remove the query params so a refresh doesn't re-trigger
      navigate(location.pathname, { replace: true });
    }
  }, [location.search, token, user?.id]);

  // Derive the NOTIFICATION_MODULES value from the URL module param
  const moduleTypeForReport = (() => {
    switch (moduleName) {
      case "video-mania": return NOTIFICATION_MODULES.VIDEO;
      case "pic-tours": return NOTIFICATION_MODULES.PIC_TOURS;
      case "on-news": return NOTIFICATION_MODULES.NEWS;
      case "kid-vids": return NOTIFICATION_MODULES.KID_VIDS;
      case "sports-&-sports": return NOTIFICATION_MODULES.SPORTS;
      case "ebic": return NOTIFICATION_MODULES.GEBC;
      case "tv-progmax": return NOTIFICATION_MODULES.TV_PROGMAX;
      case "learning-and-hobbies": return NOTIFICATION_MODULES.LEARNING_HOBBIES;
      case "fan-star-zone": return NOTIFICATION_MODULES.FAN_STAR;
      case "qafi": return NOTIFICATION_MODULES.QAFI;
      case "cinematic": return NOTIFICATION_MODULES.CINEMATICS;
      case "mondo-market": return NOTIFICATION_MODULES.MONDO_MARKET;
      case "open-letters": return NOTIFICATION_MODULES.POST_LETTERS;
      default: return moduleName;
    }
  })();

  // Resolve item ID for reporting
  const reportItemId = (
    item?.video_id ||
    item?.tour_id || item?.pic_tour_id ||
    item?.pic_tours_id ||
    item?.news_id ||
    item?.sports_id || item?.sport_id ||
    item?.gebc_id ||
    item?.qafi_id ||
    item?.post_id ||
    item?.letter_id ||
    item?.id
  ) || id;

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

  const handleSendOffer = async (values) => {
    if (!token) {
      Toast("error", t("pleaseLoginToSendOffer"));
      return;
    }
    setIsOfferLoading(true);
    try {
      const payload = {
        item_id: id,
        price: values.price,
        sender_id: user?.id,
      };
      const offerRes = await dispatch(sendOffer({ token, payload })).unwrap();
      Toast("success", t("offerSentSuccessfully"));
      setShowOfferModal(false);
      // Resolve receiver from API first, fallback to item owner fields
      const offerData = offerRes?.data || {};
      const receiverId =
        offerData?.receiver_id ||
        offerData?.user_id ||
        item?.user_id ||
        item?.userid ||
        item?.created_by;

      // Fire notification
      if (receiverId && receiverId !== user?.id) {
        const offerItemPayload = {
          item_id: offerData?.item_id || item?.id || id,
          title: offerData?.item_title || offerData?.title || item?.title || item?.name || "item",
          price: String(offerData?.offer_price ?? values.price ?? ""),
          image:
            offerData?.item_image ||
            offerData?.image ||
            item?.images?.[0]?.image ||
            item?.images?.[0]?.url ||
            item?.image ||
            item?.thumbnail ||
            "",
        };
        // Send a realtime chat message for this offer so it appears in Messages.
        socketService.connect(user?.id);
        socketService.emit("join_room", { otherUserId: receiverId });
        socketService.emit("send_message", {
          receiverId: Number(receiverId),
          content: "I can offer this item",
          messageType: "text",
          offerItem: offerItemPayload,
          offer_item: offerItemPayload,
          fileUrl: "",
          fileType: "",
        });

        dispatch(createNotification({
          token,
          payload: {
            sender_id: user?.id,
            receiver_id: receiverId,
            type: 1,
            moduletype: NOTIFICATION_MODULES.MONDO_MARKET,
            item_id: id,
            title: t("newOffer"),
            content: `${user?.name || user?.username || t("someone")} ${t("sentAnOfferForYourItem")}`,
          },
        }));
      }
    } catch (error) {
      Toast("error", error?.message || t("failedToSendOffer"));
    } finally {
      setIsOfferLoading(false);
    }
  };

  // helper: pick appropriate thunks based on module
  const getCommentThunk = () => {
    switch (moduleName) {
      case "video-mania": return (params) => dispatch(getVideoAllComments(params)).unwrap();
      case "pic-tours": return (params) => dispatch(getPicTourComments(params)).unwrap();
      case "kid-vids": return (params) => dispatch(getKidVidsComments(params)).unwrap();
      case "on-news": return (params) => dispatch(getOnNewsComments(params)).unwrap();
      case "qafi": return (params) => dispatch(getQafiComments(params)).unwrap();
      case "sports-&-sports": return (params) => dispatch(getSportsAndSportsComments(params)).unwrap();
      case "mondo-market": return (params) => dispatch(getMondoMarketComments(params)).unwrap();
      case "cinematic": return (params) => dispatch(getCinematicComments(params)).unwrap();
      case "ebic": return (params) => dispatch(getEbicComments(params)).unwrap();
      case "tv-progmax": return (params) => dispatch(getTvProgmaxComments(params)).unwrap();
      case "learning-and-hobbies": return (params) => dispatch(getLearningHobbiesComments(params)).unwrap();
      case "fan-star-zone": return (params) => dispatch(getFanStarComments(params)).unwrap();
      case "open-letters": return (params) => dispatch(getOpenLettersComments(params)).unwrap();
      default: return null;
    }
  };

  const addCommentHandler = async (text) => {
    if (!token) throw new Error("no token");
    try {
      // derive effective module: prefer URL param, fallback to heuristics from `item`
      const inferredModule = moduleName || (item && (item?.qafi_id ? "qafi" : item?.news_id ? "on-news" : item?.video_id ? "video-mania" : item?.tour_id ? "pic-tours" : item?.gebc_id ? "ebic" : item?.sports_id ? "sports-&-sports" : null));

      switch (inferredModule) {
        case "video-mania": {
          const videoId = (item && (item?.video_id || item?.id)) || id;
          const payload = { user_id: user?.id, video_id: videoId, comment: text, parent_comment_id: replyingTo ? replyingTo.id : null };
          const res = await dispatch(addCommentOnVideo({ payload, token })).unwrap();
          await refreshComments();
          setReplyingTo(null);
          // Fire notification to video owner (skip self-notification)
          const receiverId = item?.user_id || item?.userid;
          return res;
        }
        case "pic-tours": {
          const picTourId = (item && (item?.tour_id || item?.pic_tour_id || item?.pic_tours_id || item?.id)) || id;
          const payload = { user_id: user?.id, pic_tours_id: picTourId, comment: text, parent_comment_id: replyingTo ? replyingTo.id : null };
          const res = await dispatch(addCommentOnPicTour({ payload, token })).unwrap();
          await refreshComments();
          setReplyingTo(null);
          // Fire notification
          const receiverId = item?.user_id || item?.userid;
          return res;
        }
        case "mondo-market": {
          const payload = { item_id: id, user_id: user?.id, comment: text, parent_comment_id: replyingTo ? replyingTo.id : null };
          const res = await dispatch(addMondoComment({ token, payload })).unwrap();
          await refreshComments();
          setReplyingTo(null);
          // Fire notification
          const receiverId = item?.user_id || item?.userid || item?.created_by;
          return res;
        }
        case "on-news": {
          const newsId = (item && (item?.news_id || item?.id)) || id;
          const payload = { comment: text, NEWS_id: newsId, user_id: user?.id, parent_comment_id: replyingTo ? replyingTo.id : null };
          const res = await dispatch(addCommentOnOnNews({ token, payload })).unwrap();
          await refreshComments();
          setReplyingTo(null);
          // Fire notification
          const receiverId = item?.user_id || item?.userid;
          return res;
        }
        case "kid-vids": {
          const videoId = (item && (item?.video_id || item?.id)) || id;
          const payload = { user_id: user?.id, video_id: videoId, comment: text, parent_comment_id: replyingTo ? replyingTo.id : null };
          const res = await dispatch(addCommentOnKidVids({ payload, token })).unwrap();
          await refreshComments();
          setReplyingTo(null);
          // Fire notification
          const receiverId = item?.user_id || item?.userid;
          return res;
        }
        case "sports-&-sports": {
          const sportId = (item && (item?.sports_id || item?.sport_id || item?.id)) || id;
          const payload = { comment: text, sport_id: sportId, user_id: user?.id, parent_comment_id: replyingTo ? replyingTo.id : null };
          const res = await dispatch(addCommentOnSportsAndSports({ token, payload })).unwrap();
          await refreshComments();
          setReplyingTo(null);
          // Fire notification
          let sportsItem = item;
          if (!sportsItem?.user_id && !sportsItem?.userid) {
            try {
              const fetched = await dispatch(getSportById({ token, id: sportId })).unwrap();
              sportsItem = fetched?.data || fetched?.sport || fetched?.Sport || fetched;
            } catch (e) { /* ignore notification fetch failure */ }
          }
          const receiverId = sportsItem?.user_id || sportsItem?.userid || sportsItem?.created_by;
          if (receiverId && String(receiverId) !== String(user?.id)) {
          } else {
          }
          return res;
        }
        case "ebic": {
          const gebcId = (item && (item?.gebc_id || item?.id)) || id;
          const payload = { user_id: user?.id, GEBC_id: gebcId, comment: text, parent_comment_id: replyingTo ? replyingTo.id : null };
          const res = await dispatch(addCommentOnEbic({ payload, token })).unwrap();
          await refreshComments();
          setReplyingTo(null);
          // Fire notification
          const receiverId = item?.user_id || item?.userid;
          return res;
        }
        case "cinematic": {
          const videoId = id;
          const payload = { user_id: user?.id, video_id: id, comment: text, parent_comment_id: replyingTo ? replyingTo.id : null };
          const res = await dispatch(addCommentOnCinematic({ payload, token })).unwrap();
          await refreshComments();
          setReplyingTo(null);
          // Fire notification
          const receiverId = item?.user_id || item?.userid;
          return res;
        }
        case "tv-progmax": {
          const videoId = (item && (item?.video_id || item?.id)) || id;
          const payload = { user_id: user?.id, video_id: videoId, comment: text, parent_comment_id: replyingTo ? replyingTo.id : null };
          const res = await dispatch(addCommentOnTvProgmax({ payload, token })).unwrap();
          await refreshComments();
          setReplyingTo(null);
          // Fire notification
          const receiverId = item?.user_id || item?.userid;
          return res;
        }
        case "learning-and-hobbies": {
          const videoId = (item && (item?.video_id || item?.id)) || id;
          const payload = { user_id: user?.id, video_id: videoId, comment: text, parent_comment_id: replyingTo ? replyingTo.id : null };
          const res = await dispatch(addCommentOnLearningHobbies({ payload, token })).unwrap();
          await refreshComments();
          setReplyingTo(null);
          // Fire notification
          const receiverId = item?.user_id || item?.userid;
          return res;
        }
        case "fan-star-zone": {
          const videoId = (item && (item?.video_id || item?.id)) || id;
          const payload = { user_id: user?.id, video_id: videoId, comment: text, parent_comment_id: replyingTo ? replyingTo.id : null };
          const res = await dispatch(addCommentOnFanStar({ payload, token })).unwrap();
          await refreshComments();
          setReplyingTo(null);
          // Fire notification
          const receiverId = item?.user_id || item?.userid;
          return res;
        }
        case "qafi": {
          const qafiId = (item && (item?.qafi_id || item?.id)) || id;
          const payload = { comment: text, QAFI_id: qafiId, user_id: user?.id, parent_comment_id: replyingTo ? replyingTo.id : null };
          const res = await dispatch(addCommentOnQafi({ token, payload })).unwrap();
          await refreshComments();
          setReplyingTo(null);
          // Fire notification
          const receiverId = item?.user_id || item?.userid;
          return res;
        }
        case "open-letters": {
          const letterId = (item && (item?.post_id || item?.letter_id || item?.id)) || id;
          const payload = { letter_id: letterId, user_id: user?.id, comment: text, parent_comment_id: replyingTo ? replyingTo.id : null };
          const res = await dispatch(addCommentOnOpenLetters({ token, payload })).unwrap();
          await refreshComments();
          setReplyingTo(null);
          const receiverId = item?.user_id || item?.userid;
          return res;
        }
        default:
          throw new Error("unsupported module");
      }
    } catch (err) {
      throw err;
    }
  };

  const refreshComments = async () => {
    setIsCommentsLoading(true);
    const thunk = getCommentThunk();
    if (!thunk) {
      setIsCommentsLoading(false);
      return;
    }
    try {
      if (!token && moduleName !== "open-letters") {
        setComments([]);
        setCommentsCount(0);
        return;
      }
      if (moduleName === "mondo-market") {
        const data = await thunk({ token, payload: { item_id: id } });
        setComments(data?.comments || data?.AllComments || []);
        setCommentsCount(data?.totalComments || 0);
      } else {
        let params = { token, id };
        if (moduleName === "video-mania") {
          const apiId = (item && (item?.video_id || item?.id)) || id;
          params = { token, id: apiId };
        } else if (moduleName === "pic-tours") {
          const apiId = (item && (item?.tour_id || item?.pic_tour_id || item?.pic_tours_id || item?.id)) || id;
          params = { token, id: apiId };
        } else if (moduleName === "on-news") {
          const apiId = (item && (item?.news_id || item?.id)) || id;
          params = { token, id: apiId };
        } else if (moduleName === "sports-&-sports") {
          const apiId = (item && (item?.sports_id || item?.sport_id || item?.id)) || id;
          params = { token, id: apiId };
        } else if (moduleName === "kid-vids") {
          const apiId = (item && (item?.video_id || item?.id)) || id;
          params = { token, id: apiId };
        } else if (moduleName === "ebic") {
          const apiId = (item && (item?.gebc_id || item?.id)) || id;
          params = { token, id: apiId };
        } else if (moduleName === "tv-progmax") {
          const apiId = (item && (item?.video_id || item?.id)) || id;
          params = { token, id: apiId };
        } else if (moduleName === "learning-and-hobbies") {
          const apiId = (item && (item?.video_id || item?.id)) || id;
          params = { token, id: apiId };
        } else if (moduleName === "fan-star-zone") {
          const apiId = (item && (item?.video_id || item?.id)) || id;
          params = { token, id: apiId };
        } else if (moduleName === "open-letters") {
          const apiId = (item && (item?.post_id || item?.letter_id || item?.id)) || id;
          params = { token, id: apiId };
        }
        const data = await thunk(params);
        const list =
          data?.AllComents ||
          data?.AllComments ||
          data?.comments ||
          data?.Comments ||
          data?.data?.comments ||
          data?.data?.Comments ||
          [];
        setComments(Array.isArray(list) ? list : []);
        setCommentsCount(
          data?.totalComments ??
            data?.total_comments ??
            data?.TotalComments ??
            (Array.isArray(list) ? list.length : 0)
        );
      }
    } catch (err) {
      console.error("PostDetailPage: Failed to refresh comments", err);
    } finally {
      setIsCommentsLoading(false);
    }
  };

  const refreshLikes = async () => {
    try {
      if (!token && moduleName !== "open-letters") return;
      switch (moduleName) {
        case "video-mania": {
          const apiId = (item && (item?.video_id || item?.id)) || id;
          const l = await dispatch(getVideoAllLikes({ token, id: apiId })).unwrap();
          setLikes(l?.totalLikes || 0);
          setIsLiked(Array.isArray(l?.AllLikes) && l.AllLikes.some((x) => x.user_id === user?.id));
          break;
        }
        case "pic-tours": {
          const apiId = (item && (item?.tour_id || item?.pic_tour_id || item?.pic_tours_id || item?.id)) || id;
          const l = await dispatch(getPicTourLikes({ token, id: apiId })).unwrap();
          setLikes(l?.totalLikes || 0);
          setIsLiked(Array.isArray(l?.AllLikes) && l.AllLikes.some((x) => x.user_id === user?.id));
          break;
        }
        case "on-news": {
          const apiId = (item && (item?.news_id || item?.id)) || id;
          const l = await dispatch(getOnNewsLikes({ token, id: apiId })).unwrap();
          setLikes(l?.totalLikes || 0);
          setIsLiked(Array.isArray(l?.AllLikes) && l.AllLikes.some((x) => x.user_id === user?.id));
          break;
        }
        case "kid-vids": {
          const apiId = (item && (item?.video_id || item?.id)) || id;
          const l = await dispatch(getKidVidsLikes({ token, id: apiId })).unwrap();
          setLikes(l?.likes || l?.totalLikes || 0);
          setIsLiked(Array.isArray(l?.allLikes || l?.AllLikes) && (l?.allLikes || l?.AllLikes).some((x) => x.user_id === user?.id));
          break;
        }
        case "sports-&-sports": {
          const apiId = (item && (item?.sports_id || item?.sport_id || item?.id)) || id;
          const l = await dispatch(getSportsAndSportsLikes({ token, id: apiId })).unwrap();
          setLikes(l?.likes || l?.totalLikes || 0);
          setIsLiked(Array.isArray(l?.allLikes || l?.AllLikes) && (l?.allLikes || l?.AllLikes).some((x) => x.user_id === user?.id));
          break;
        }
        case "ebic": {
          const apiId = (item && (item?.gebc_id || item?.id)) || id;
          const l = await dispatch(getEbicLikes({ token, id: apiId })).unwrap();
          setLikes(l?.totalLikes || l?.likes || 0);
          setIsLiked(Array.isArray(l?.AllLikes || l?.allLikes) && (l?.AllLikes || l?.allLikes).some((x) => x.user_id === user?.id));
          break;
        }
        case "tv-progmax": {
          const apiId = (item && (item?.video_id || item?.id)) || id;
          const l = await dispatch(getTvProgmaxLikes({ token, id: apiId })).unwrap();
          setLikes(l?.totalLikes || l?.likes || 0);
          setIsLiked(Array.isArray(l?.AllLikes || l?.allLikes) && (l?.AllLikes || l?.allLikes).some((x) => x.user_id === user?.id));
          break;
        }
        case "mondo-market": {
          // Use item fields for now as there's no separate "fetch likes" API for Mondo Market.
          // The likes are persisted via the like_unlikeItem API.
          const availableLikes = extractCount(item?.likes || item?.likes_count || item?.total_likes || 0);
          setLikes(availableLikes);
          setIsLiked(Boolean(item?.is_liked || item?.liked));
          break;
        }
        case "learning-and-hobbies": {
          const apiId = (item && (item?.video_id || item?.id)) || id;
          const l = await dispatch(getLearningHobbiesLikes({ token, id: apiId })).unwrap();
          setLikes(l?.totalLikes || l?.likes || 0);
          setIsLiked(Array.isArray(l?.AllLikes || l?.allLikes) && (l?.AllLikes || l?.allLikes).some((x) => x.user_id === user?.id));
          break;
        }
        case "fan-star-zone": {
          const apiId = (item && (item?.video_id || item?.id)) || id;
          const l = await dispatch(getFanStarLikes({ token, id: apiId })).unwrap();
          setLikes(l?.totalLikes || l?.likes || 0);
          setIsLiked(Array.isArray(l?.AllLikes || l?.allLikes) && (l?.AllLikes || l?.allLikes).some((x) => x.user_id === user?.id));
          break;
        }
        case "qafi": {
          const apiId = (item && (item?.qafi_id || item?.id)) || id;
          const l = await dispatch(getQafiLikes({ token, id: apiId })).unwrap();
          setLikes(l?.totalLikes || l?.likes || 0);
          setIsLiked(Array.isArray(l?.AllLikes || l?.allLikes) && (l?.AllLikes || l?.allLikes).some((x) => x.user_id === user?.id));
          break;
        }
        case "cinematic": {
          const l = await dispatch(getCinematicLikes({ token, id })).unwrap();
          setLikes(l?.likes || 0);
          setIsLiked(Array.isArray(l?.allLikes) && l.allLikes.some((x) => x.user_id === user?.id));
          break;
        }
        case "open-letters": {
          const apiId = (item && (item?.post_id || item?.letter_id || item?.id)) || id;
          const l = await dispatch(getOpenLettersLikes({ token, id: apiId })).unwrap();
          const likeList = l?.AllLikes || l?.allLikes || [];
          setLikes(
            Number(l?.totalLikes ?? l?.likes ?? l?.total_likes ?? l?.TotalLikes ?? (Array.isArray(likeList) ? likeList.length : 0)) || 0
          );
          setIsLiked(
            Array.isArray(likeList) &&
              likeList.some((x) => String(x?.user_id ?? x?.userid) === String(user?.id))
          );
          break;
        }
        default:
          break;
      }
    } catch (err) {
      console.error("PostDetailPage: Failed to refresh likes", err);
    }
  };

  useEffect(() => {
    refreshComments();
    refreshLikes();
  }, [moduleName, id, token, user?.id, dispatch, item]);

  // Helper to safely extract a number from various fields
  const extractCount = (value) => {
    if (typeof value === 'number') return value;
    if (typeof value === 'string') return parseInt(value, 10) || 0;
    return 0;
  };

  const handleLike = async (e) => {
    try {
      e?.stopPropagation?.();
    } catch (err) { }
    if (!token) return;
    try {
      switch (moduleName) {
        case "video-mania":
          {
            const videoId = (item && (item?.video_id || item?.id)) || id;
            const wasLiked = isLiked; // capture before refresh
            await dispatch(likeUnlikeVideo({ payload: { user_id: user?.id, video_id: videoId }, token })).unwrap();
            await refreshLikes();
            // Fire notification only when it was a new like (not an unlike)
            if (!wasLiked) {
              const receiverId = item?.user_id || item?.userid;
              if (receiverId && receiverId !== user?.id) {
                dispatch(createNotification({
                  token,
                  payload: {
                    sender_id: user?.id,
                    receiver_id: receiverId,
                    type: 1,
                    moduletype: NOTIFICATION_MODULES.VIDEO,
                    item_id: videoId,
                    title: t("newLike"),
                    content: `${user?.name || user?.username || t("someone")} ${t("likedYourVideo")}`,
                  },
                }));
              }
            }
          }
          break;
        case "on-news":
          {
            const newsId = (item && (item?.news_id || item?.id)) || id;
            const wasLiked = isLiked;
            const payload = { user_id: user?.id, NEWS_id: newsId };
            await dispatch(likeUnlikeOnNews({ payload, token })).unwrap();
            await refreshLikes();
            // Fire notification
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
                    item_id: newsId,
                    title: t("newLike"),
                    content: `${user?.name || user?.username || t("someone")} ${t("likedYourNewsPost")}`,
                  },
                }));
              }
            }
          }
          break;
        case "kid-vids":
          {
            const videoId = (item && (item?.video_id || item?.id)) || id;
            const wasLiked = isLiked;
            const payload = { user_id: user?.id, video_id: videoId };
            await dispatch(likeUnlikeKidVids({ payload, token })).unwrap();
            await refreshLikes();
            // Fire notification
            if (!wasLiked) {
              const receiverId = item?.user_id || item?.userid;
              if (receiverId && receiverId !== user?.id) {
                dispatch(createNotification({
                  token,
                  payload: {
                    sender_id: user?.id,
                    receiver_id: receiverId,
                    type: 1,
                    moduletype: NOTIFICATION_MODULES.KID_VIDS,
                    item_id: videoId,
                    title: t("newLike"),
                    content: `${user?.name || user?.username || t("someone")} ${t("likedYourVideo")}`,
                  },
                }));
              }
            }
          }
          break;
        case "pic-tours":
          {
            const picTourId = (item && (item?.tour_id || item?.pic_tour_id || item?.pic_tours_id || item?.id)) || id;
            const wasLiked = isLiked;
            const payload = { user_id: user?.id, pic_tours_id: picTourId, pic_tour_id: picTourId };
            await dispatch(likeUnlikePicTour({ payload, token })).unwrap();
            await refreshLikes();
            // Fire notification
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
                    item_id: picTourId,
                    title: t("newLike"),
                    content: `${user?.name || user?.username || t("someone")} ${t("likedYourPicTour")}`,
                  },
                }));
              }
            }
          }
          break;
        case "cinematic":
          {
            const wasLiked = isLiked;
            await dispatch(likeUnlikeCinematic({ payload: { user_id: user?.id, video_id: id }, token })).unwrap();
            await refreshLikes();
            // Fire notification
            if (!wasLiked) {
              const receiverId = item?.user_id || item?.userid;
              if (receiverId && receiverId !== user?.id) {
                dispatch(createNotification({
                  token,
                  payload: {
                    sender_id: user?.id,
                    receiver_id: receiverId,
                    type: 1,
                    moduletype: NOTIFICATION_MODULES.CINEMATICS,
                    item_id: id,
                    title: t("newLike"),
                    content: `${user?.name || user?.username || t("someone")} ${t("likedYourVideo")}`,
                  },
                }));
              }
            }
          }
          break;
        case "sports-&-sports":
          {
            const sportId = (item && (item?.sports_id || item?.sport_id || item?.id)) || id;
            const wasLiked = isLiked;
            const payload = { user_id: user?.id, sport_id: sportId };
            await dispatch(likeUnlikeSportsAndSports({ payload, token })).unwrap();
            await refreshLikes();
            // Fire notification
            if (!wasLiked) {
              let sportsItem = item;
              if (!sportsItem?.user_id && !sportsItem?.userid) {
                try {
                  const fetched = await dispatch(getSportById({ token, id: sportId })).unwrap();
                  sportsItem = fetched?.data || fetched?.sport || fetched?.Sport || fetched;
                } catch (e) { /* ignore notification fetch failure */ }
              }
              const receiverId = sportsItem?.user_id || sportsItem?.userid || sportsItem?.created_by;
              if (receiverId && String(receiverId) !== String(user?.id)) {
                dispatch(createNotification({
                  token,
                  payload: {
                    sender_id: user?.id,
                    receiver_id: receiverId,
                    type: 1,
                    moduletype: NOTIFICATION_MODULES.SPORTS,
                    item_id: sportId,
                    title: t("newLike"),
                    content: `${user?.name || user?.username || t("someone")} ${t("likedYourSportsPost")}`,
                  },
                }));
              } else {
              }
            }
          }
          break;
        case "ebic":
          {
            const gebcId = (item && (item?.gebc_id || item?.id)) || id;
            const wasLiked = isLiked;
            const payload = { user_id: user?.id, GEBC_id: gebcId };
            await dispatch(likeUnlikeEbic({ payload, token })).unwrap();
            await refreshLikes();
            // Fire notification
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
                    item_id: gebcId,
                    title: t("newLike"),
                    content: `${user?.name || user?.username || t("someone")} ${t("likedYourPost")}`,
                  },
                }));
              }
            }
          }
          break;
        case "tv-progmax":
          {
            const videoId = (item && (item?.video_id || item?.id)) || id;
            const wasLiked = isLiked;
            const payload = { user_id: user?.id, video_id: videoId };
            await dispatch(likeUnlikeTvProgmax({ payload, token })).unwrap();
            await refreshLikes();
            // Fire notification
            if (!wasLiked) {
              const receiverId = item?.user_id || item?.userid;
              if (receiverId && receiverId !== user?.id) {
                dispatch(createNotification({
                  token,
                  payload: {
                    sender_id: user?.id,
                    receiver_id: receiverId,
                    type: 1,
                    moduletype: NOTIFICATION_MODULES.TV_PROGMAX,
                    item_id: videoId,
                    title: t("newLike"),
                    content: `${user?.name || user?.username || t("someone")} ${t("likedYourVideo")}`,
                  },
                }));
              }
            }
          }
          break;
        case "learning-and-hobbies":
          {
            const videoId = (item && (item?.video_id || item?.id)) || id;
            const wasLiked = isLiked;
            const payload = { user_id: user?.id, video_id: videoId };
            await dispatch(likeUnlikeLearningHobbies({ payload, token })).unwrap();
            await refreshLikes();
            // Fire notification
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
                    item_id: videoId,
                    title: t("newLike"),
                    content: `${user?.name || user?.username || t("someone")} ${t("likedYourVideo")}`,
                  },
                }));
              }
            }
          }
          break;
        case "mondo-market":
          {
            const currentlyLiked = isLiked;
            const nextLiked = !currentlyLiked;
            
            // Update derived item state (optimistic)
            setFetchedItem((prev) => {
              if (!prev) return prev;
              const baseLikes = extractCount(prev?.likes || prev?.likes_count || 0);
              const nextLikes = nextLiked ? baseLikes + 1 : Math.max(0, baseLikes - 1);
              return {
                ...prev,
                is_liked: nextLiked,
                liked: nextLiked,
                likes: nextLikes,
                likes_count: nextLikes,
              };
            });

            // Update independent likes/isLiked states (optimistic)
            setIsLiked(nextLiked);
            setLikes((prev) => nextLiked ? prev + 1 : Math.max(0, prev - 1));

            // Dispatch server API call
            await dispatch(likeUnlikeMondoMarketItem({ token, payload: { item_id: id, user_id: user?.id } })).unwrap();
            
            // Fire notification only when it was a new like (not an unlike)
            if (!currentlyLiked) {
              const receiverId = item?.user_id || item?.userid || item?.created_by;
              if (receiverId && receiverId !== user?.id) {
                dispatch(createNotification({
                  token,
                  payload: {
                    sender_id: user?.id,
                    receiver_id: receiverId,
                    type: 1,
                    moduletype: NOTIFICATION_MODULES.MONDO_MARKET,
                    item_id: id,
                    title: t("newLike"),
                    content: `${user?.name || user?.username || t("someone")} ${t("likedYourItem")}`,
                  },
                }));
              }
            }
          }
          break;
        case "fan-star-zone":
          {
            const videoId = (item && (item?.video_id || item?.id)) || id;
            const wasLiked = isLiked;
            const payload = { user_id: user?.id, video_id: videoId };
            await dispatch(likeUnlikeFanStar({ payload, token })).unwrap();
            await refreshLikes();
            // Fire notification
            if (!wasLiked) {
              const receiverId = item?.user_id || item?.userid;
              if (receiverId && receiverId !== user?.id) {
                dispatch(createNotification({
                  token,
                  payload: {
                    sender_id: user?.id,
                    receiver_id: receiverId,
                    type: 1,
                    moduletype: NOTIFICATION_MODULES.FAN_STAR,
                    item_id: videoId,
                    title: t("newLike"),
                    content: `${user?.name || user?.username || t("someone")} ${t("likedYourVideo")}`,
                  },
                }));
              }
            }
          }
          break;
        case "qafi":
          {
            const qafiId = (item && (item?.qafi_id || item?.id)) || id;
            const wasLiked = isLiked;
            const payload = { user_id: user?.id, QAFI_id: qafiId };
            await dispatch(likeUnlikeQafi({ payload, token })).unwrap();
            await refreshLikes();
            // Fire notification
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
                    item_id: qafiId,
                    title: t("newLike"),
                    content: `${user?.name || user?.username || t("someone")} ${t("likedYourQAFIPost")}`,
                  },
                }));
              }
            }
          }
          break;
        case "open-letters":
          {
            const letterId = (item && (item?.post_id || item?.letter_id || item?.id)) || id;
            const wasLiked = isLiked;
            const payload = { user_id: user?.id, letter_id: letterId };
            await dispatch(likeUnlikeLetter({ payload, token })).unwrap();
            await refreshLikes();
            // Fire notification
            if (!wasLiked) {
              const receiverId = item?.user_id || item?.userid;
              if (receiverId && receiverId !== user?.id) {
                dispatch(createNotification({
                  token,
                  payload: {
                    sender_id: user?.id,
                    receiver_id: receiverId,
                    type: 1,
                    moduletype: NOTIFICATION_MODULES.POST_LETTERS,
                    item_id: letterId,
                    title: t("newLike"),
                    content: `${user?.name || user?.username || t("someone")} ${t("likedYourPost") || "liked your letter"}`,
                  },
                }));
              }
            }
          }
          break;
        default:
          break;
      }
    } catch (err) {
      console.error("PostDetailPage: Like failed", err);
    }
  };

  const handleSave = async (e) => {
    try {
      e?.stopPropagation?.();
    } catch (err) { }
    if (!token || !user?.id) {
      Toast("error", t("pleaseLoginFirst") || "Please login first");
      return;
    }
    
    setIsSaveLoading(true);
    try {
      const moduleParam = resolveSaveModuleName(moduleName);
      if (!moduleParam) {
        Toast("error", t("failedToSaveItem") || "Save is not available for this module");
        return;
      }
      
      // Get the correct item ID based on module
      let itemId = id;
      if (moduleName === "video-mania") itemId = item?.video_id || id;
      else if (moduleName === "pic-tours") itemId = item?.tour_id || item?.pic_tour_id || item?.pic_tours_id || id;
      else if (moduleName === "kid-vids") itemId = item?.video_id || id;
      else if (moduleName === "on-news") itemId = item?.news_id || id;
      else if (moduleName === "qafi") itemId = item?.qafi_id || id;
      else if (moduleName === "sports-&-sports") itemId = item?.sports_id || item?.sport_id || id;
      else if (moduleName === "mondo-market") itemId = item?.id || id;
      else if (moduleName === "cinematic") itemId = item?.video_id || id;
      else if (moduleName === "ebic") itemId = item?.gebc_id || id;
      else if (moduleName === "tv-progmax") itemId = item?.video_id || id;
      else if (moduleName === "learning-and-hobbies") itemId = item?.video_id || id;
      else if (moduleName === "fan-star-zone") itemId = item?.video_id || id;
      else if (moduleName === "open-letters") itemId = item?.post_id || item?.letter_id || id;

      const payload = {
        user_id: user.id,
        module: moduleParam,
        module_item_id: itemId,
        main_category_id: (
          item?.main_category_id || 
          item?.category_id || 
          item?.menu_id || 
          item?.sub_category_parent_id ||
          item?.original_post?.main_category_id || 
          item?.original_post?.category_id || 
          null
        ),
      };

      await client.post("/save/toggle", payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setIsSaved(!isSaved);
      Toast("success", isSaved ? (t("removedFromSaved") || "Removed from saved") : (t("addedToSaved") || "Added to saved"));
    } catch (error) {
      console.error("PostDetailPage: Save failed", error);
      Toast("error", error?.response?.data?.message || t("failedToSaveItem") || "Failed to save item");
    } finally {
      setIsSaveLoading(false);
    }
  };

  // map item fields for PostDetail
  const mapItemToPost = (itm) => {
    if (!itm) return {};
    if (moduleName === "video-mania" || moduleName === "cinematic" || moduleName === "tv-progmax" || moduleName === "learning-and-hobbies") {
      // detect original/shared post details if present
      const shared = itm?.original_post || null;
      const sharedFrom = shared || (
        (itm?.original_name || itm?.original_description || itm?.original_video || itm?.original_thumbnail || itm?.shared_post_id) ? {
          id: itm?.shared_post_id || itm?.original_post?.id,
          name: itm?.original_name,
          description: itm?.original_description,
          video: itm?.original_video,
          thumbnail: itm?.original_thumbnail,
          username: itm?.original_username,
          user_image: itm?.original_user_image,
          created_at: itm?.original_created_at,
        } : null
      );

      return {
        author: {
          name: itm?.user_name || itm?.author || itm?.username || "",
          avatar: itm?.user_avatar || itm?.avatar || itm?.user_image || itm?.profile_image,
          user: typeof itm?.user === 'object' ? itm.user : itm,
          badge: itm?.badge || itm?.user_badge || itm?.badge_tier || itm?.original_badge || itm?.user?.badge,
          is_subscribed: itm?.is_subscribed ?? itm?.original_is_subscribed ?? itm?.user?.is_subscribed,
          badge_subscription_key: itm?.badge_subscription_key || itm?.subscription_key || itm?.user?.badge_subscription_key,
        },
        date: itm?.created_at || itm?.date,
        title: itm?.title || itm?.name || (sharedFrom && (sharedFrom.name || sharedFrom.title)) || "",
        image: itm?.thumbnail || itm?.image || (sharedFrom && (sharedFrom.thumbnail || sharedFrom.image)) || null,
        media: itm?.video || itm?.url || itm?.file || (sharedFrom && (sharedFrom.video || sharedFrom.file)) || null,
        mediaType: (itm?.video || itm?.url || itm?.file || (sharedFrom && (sharedFrom.video || sharedFrom.file))) ? "video" : "image",
        content: itm?.description || itm?.content || "",
        stats: { views: itm?.views || 0, likes: itm?.likes || 0, shares: itm?.shares || 0 },
        sharedFrom: sharedFrom,
      };
    }

    if (moduleName === "pic-tours") {
      const shared = itm?.original_post || (
        (itm?.original_image || itm?.original_name || itm?.original_description || itm?.shared_post_id) ? {
          id: itm?.shared_post_id,
          name: itm?.original_name,
          description: itm?.original_description,
          image: itm?.original_image,
          username: itm?.original_username,
          user_image: itm?.original_user_image,
          created_at: itm?.original_created_at,
        } : null
      );
      const validStr = (val) => (typeof val === "string" && val.trim().length > 0 ? val : null);
      const imgCandidate =
        validStr(itm?.image) ||
        validStr(itm?.thumbnail) ||
        validStr(itm?.images?.[0]?.image) ||
        validStr(shared?.image) ||
        validStr(shared?.thumbnail) ||
        validStr(shared?.images?.[0]?.image) ||
        null;

      return {
        author: {
          name: itm?.username || itm?.user || "",
          avatar: itm?.user_image || itm?.userimage || itm?.profile_image,
          user: typeof itm?.user === 'object' ? itm.user : itm,
          badge: itm?.badge || itm?.user_badge || itm?.badge_tier || itm?.original_badge || itm?.user?.badge,
          is_subscribed: itm?.is_subscribed ?? itm?.original_is_subscribed ?? itm?.user?.is_subscribed,
          badge_subscription_key: itm?.badge_subscription_key || itm?.subscription_key || itm?.user?.badge_subscription_key,
        },
        date: itm?.created_at || itm?.date,
        title: validStr(itm?.name) || validStr(itm?.title) || validStr(shared?.title) || validStr(shared?.name) || "",
        image: imgCandidate,
        media: null,
        mediaType: "image",
        content: validStr(itm?.description) || validStr(itm?.content) || validStr(shared?.description) || "",
        stats: { views: itm?.views || 0, likes: itm?.likes || 0 },
        sharedFrom: shared,
      };
    }

    // kid-vids: support shared posts (original_* fields or original_post object)
    if (moduleName === "kid-vids") {
      const shared = itm?.original_post || null;
      const sharedFrom = shared || (
        (itm?.original_name || itm?.original_description || itm?.original_video || itm?.original_thumbnail) ? {
          id: itm?.shared_post_id || itm?.original_post?.id,
          name: itm?.original_name,
          description: itm?.original_description,
          video: itm?.original_video,
          thumbnail: itm?.original_thumbnail,
          username: itm?.original_username,
          user_image: itm?.original_user_image,
          created_at: itm?.original_created_at,
        } : null
      );

      return {
        author: {
          name: itm?.username || itm?.user || "",
          avatar: itm?.user_image || itm?.userimage || itm?.profile_image,
          user: typeof itm?.user === 'object' ? itm.user : itm,
          badge: itm?.badge || itm?.user_badge || itm?.badge_tier || itm?.original_badge || itm?.user?.badge,
          is_subscribed: itm?.is_subscribed ?? itm?.original_is_subscribed ?? itm?.user?.is_subscribed,
          badge_subscription_key: itm?.badge_subscription_key || itm?.subscription_key || itm?.user?.badge_subscription_key,
        },
        date: itm?.created_at || itm?.date,
        title: itm?.title || itm?.name || (sharedFrom?.name || sharedFrom?.title) || t("untitled"),
        image: itm?.thumbnail || itm?.image || (sharedFrom && (sharedFrom.thumbnail || sharedFrom.image)) || null,
        media: itm?.video || (sharedFrom && (sharedFrom.video || sharedFrom.file)) || null,
        mediaType: (itm?.video || (sharedFrom && (sharedFrom.video || sharedFrom.file))) ? "video" : "image",
        content: itm?.description || "",
        stats: {},
        sharedFrom: sharedFrom,
      };
    }

    if (moduleName === "ebic") {
      const shared = itm?.original_post || null;
      const sharedFrom = shared || (
        (itm?.original_name || itm?.original_description || itm?.original_video || itm?.original_thumbnail) ? {
          id: itm?.shared_post_id || itm?.original_post?.id,
          name: itm?.original_name,
          description: itm?.original_description,
          video: itm?.original_video,
          thumbnail: itm?.original_thumbnail || itm?.original_image || itm?.original_post?.image,
          username: itm?.original_username,
          user_image: itm?.original_user_image,
          created_at: itm?.original_created_at,
          user: itm?.original_user || itm,
          badge: itm?.original_badge || itm?.badge,
          is_subscribed: itm?.original_is_subscribed ?? itm?.is_subscribed,
          badge_subscription_key: itm?.original_badge_subscription_key || itm?.badge_subscription_key,
        } : null
      );

      return {
        author: {
          name: itm?.username || itm?.user || "",
          avatar: itm?.profile_image || itm?.user_image,
          user: itm?.user || itm,
          badge: itm?.badge || itm?.user_badge,
          is_subscribed: itm?.is_subscribed,
          badge_subscription_key: itm?.badge_subscription_key,
        },
        date: itm?.created_at || itm?.date,
        title: itm?.title || itm?.name || (sharedFrom?.name || sharedFrom?.title) || t("untitled"),
        image: itm?.image || itm?.thumbnail || (sharedFrom && (sharedFrom.thumbnail || sharedFrom.image)) || null,
        media: null,
        mediaType: (itm?.video || (sharedFrom && (sharedFrom.video || sharedFrom.file))) ? "video" : "image",
        content: itm?.description || itm?.content || "",
        stats: { views: itm?.views || 0, likes: itm?.likes || 0 },
        sharedFrom: sharedFrom,
      };
    }

    if (moduleName === "mondo-market") {
      const shared = itm?.original_post || null;
      const galleryImages = shared?.images?.length
        ? allGalleryImageUrls(shared.images)
        : allGalleryImageUrls(itm?.images);

      return {
        author: {
          name: itm?.username || itm?.user || itm?.created_by || "",
          avatar: itm?.profile_image || itm?.user_image,
          user: typeof itm?.user === 'object' ? itm.user : itm,
          badge: itm?.badge || itm?.user_badge || itm?.badge_tier || itm?.original_badge || itm?.user?.badge,
          is_subscribed: itm?.is_subscribed ?? itm?.original_is_subscribed ?? itm?.user?.is_subscribed,
          badge_subscription_key: itm?.badge_subscription_key || itm?.subscription_key || itm?.user?.badge_subscription_key,
          id: itm?.user_id || itm?.userid || itm?.created_by || itm?.author_id || itm?.user?.id || itm?.id,
        },
        date: itm?.created_at || itm?.date,
        title: (shared && (shared.title || shared.name)) || itm?.title || itm?.name || "",
        image:
          galleryImages[0] ||
          (shared && (shared.images?.[0]?.image || shared.images?.[0]?.url || shared.image || shared.thumbnail)) ||
          itm?.images?.[0]?.image ||
          itm?.images?.[0]?.url ||
          itm?.image ||
          itm?.thumbnail ||
          null,
        galleryImages,
        media: null,
        mediaType: "image",
        content: itm?.description || itm?.content || "",
        stats: {
          price: (shared && (shared.price !== undefined && shared.price !== null)) ? shared.price : itm?.price,
          onOffer: () => setShowOfferModal(true)
        },
        location: formatMondoLocationLine(itm),
        sharedFrom: shared,
      };
    }


    if (moduleName === "on-news" || moduleName === "sports-&-sports" || moduleName === "qafi") {
      const resolved = resolveModuleMedia(itm);
      return {
        author: {
          name: itm?.username || itm?.user || "",
          avatar: itm?.user_image || itm?.userimage || itm?.profile_image,
          user: itm?.user || itm,
          badge: itm?.badge || itm?.user_badge,
          is_subscribed: itm?.is_subscribed,
          badge_subscription_key: itm?.badge_subscription_key,
        },
        date: itm?.created_at || itm?.date,
        title: itm?.title || itm?.name || itm?.description || t("untitled"),
        image: resolved.image,
        media: resolved.media,
        mediaType: resolved.mediaType,
        content: itm?.description || itm?.content || "",
        stats: {},
      };
    }

    if (moduleName === "fan-star-zone") {
      const resolved = resolveModuleMedia(itm);
      return {
        author: {
          name: itm?.username || itm?.user || "",
          avatar: itm?.user_image || itm?.userimage || itm?.profile_image,
          user: itm?.user || itm,
          badge: itm?.badge || itm?.user_badge,
          is_subscribed: itm?.is_subscribed,
          badge_subscription_key: itm?.badge_subscription_key,
        },
        date: itm?.created_at || itm?.date,
        title: itm?.title || itm?.name || t("untitled"),
        image: resolved.image,
        media: resolved.media,
        mediaType: resolved.mediaType,
        content: itm?.description || "",
        stats: {},
        sharedFrom: itm?.original_post || null,
      };
    }

    if (moduleName === "open-letters") {
      const coverImage =
        itm?.image ||
        itm?.thumbnail ||
        itm?.original_post?.image ||
        itm?.original_post?.thumbnail ||
        firstGalleryImage(itm?.images) ||
        firstGalleryImage(itm?.original_post?.images) ||
        null;
      const signImage =
        itm?.signature_image ||
        itm?.signImage ||
        itm?.original_post?.signature_image ||
        itm?.original_post?.signImage ||
        null;
      return {
        author: {
          name: itm?.username || itm?.user || "",
          avatar: itm?.user_image || itm?.userimage || itm?.profile_image,
          user: itm?.user || itm,
          badge: itm?.badge || itm?.user_badge,
          is_subscribed: itm?.is_subscribed,
          badge_subscription_key: itm?.badge_subscription_key,
        },
        date: itm?.top_added_date || itm?.created_at || itm?.date || itm?.post_date,
        title: itm?.subject_place || itm?.subject || itm?.title || itm?.name || t("untitled"),
        image: coverImage,
        signatureImage: signImage,
        media: null,
        mediaType: "image",
        content: itm?.body || itm?.description || itm?.content || itm?.address || "",
        stats: {},
      };
    }

    // fallback generic mapping
    return {
      author: {
        name: itm?.username || itm?.user || "",
        avatar: itm?.user_image || itm?.userimage || itm?.profile_image,
        user: itm?.user || itm,
        badge: itm?.badge || itm?.user_badge,
        is_subscribed: itm?.is_subscribed,
        badge_subscription_key: itm?.badge_subscription_key,
      },
      date: itm?.created_at || itm?.date,
      title: itm?.title || itm?.name || t("untitled"),
      image: itm?.image || itm?.thumbnail || firstGalleryImage(itm?.images),
      media: itm?.video || null,
      mediaType: itm?.video ? "video" : "image",
      content: itm?.description || itm?.content || "",
      stats: {},
    };
  };

  const mapped = mapItemToPost(item);

  // layout: portrait for pic-tours and open-letters style; wide for others
  const isPortrait = moduleName === "pic-tours" || moduleName === "open-letters";
  const mediaWidth = isPortrait ? 360 : null;
  const mediaHeight = isPortrait ? 520 : 360;

  return (
    <div className="container mx-auto px-4">
      <div className="mb-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-md bg-white border text-gray-700 hover:bg-gray-50"
        >
          <FaChevronLeft />
          <span>{t("back")}</span>
        </button>
      </div>

      <PostDetail
        item={item}
        breadcrumb={[t("dashboard"), t(moduleName), t("postDetail")]}
        author={mapped.author}
        date={mapped.date}
        title={mapped.title}
        image={mapped.image}
        galleryImages={mapped.galleryImages}
        media={mapped.media}
        mediaType={mapped.mediaType}
        content={mapped.content}
        signatureImage={mapped.signatureImage}
        sharedFrom={mapped.sharedFrom}
        location={mapped.location}
        stats={{
          ...mapped.stats,
          likes,
          isLiked,
          comments: commentsCount,
          onLike: handleLike,
          onSave: handleSave,
          isSaved,
          onReport: () => setShowReportModal(true),
          ...(item ? { onShare: () => setShowShareModal(true) } : {}),
        }}
        comments={comments}
        isLoading={isCommentsLoading}
        onCommentSubmit={addCommentHandler}
        onCommentDeleted={({ id, deleted_ids }) => {
          const idsToRemove = new Set(
            Array.isArray(deleted_ids) && deleted_ids.length > 0
              ? deleted_ids.map(String)
              : [String(id)]
          );
          const filterTree = (list) => {
            if (!Array.isArray(list)) return [];
            return list
              .filter((c) => !idsToRemove.has(String(c?.id || c?.commentid || c?.commentId || c?.comment_id)))
              .map((c) => ({
                ...c,
                replies: c.replies ? filterTree(c.replies) : [],
              }));
          };
          setComments((prev) => filterTree(prev));
          setCommentsCount((prev) => Math.max(0, prev - idsToRemove.size));
        }}
        onCommentUpdated={({ id, comment: updatedText, is_edited }) => {
          const updateTree = (list) => {
            if (!Array.isArray(list)) return [];
            return list.map((c) => {
              if (String(c?.id || c?.commentid || c?.commentId || c?.comment_id) === String(id)) {
                return { ...c, comment: updatedText, is_edited: Boolean(is_edited) };
              }
              if (c.replies && c.replies.length > 0) {
                return { ...c, replies: updateTree(c.replies) };
              }
              return c;
            });
          };
          setComments((prev) => updateTree(prev));
        }}
        replyingTo={replyingTo}
        onReply={(c) => {
          setReplyingTo(c);
          setTimeout(() => {
            const el = document.querySelector('input[type="text"]') || document.querySelector('textarea') || document.querySelector('.emoji-input-container input');
            if (el) {
              el.focus();
              el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          }, 50);
        }}
        onCancelReply={() => setReplyingTo(null)}
        showComments
        highlightedCommentId={targetCommentId}
        mediaWidth={mediaWidth}
        mediaHeight={mediaHeight}
      />

      <ReportItemModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        itemId={reportItemId}
        reportedUserId={reportedUserId}
        moduleType={moduleTypeForReport}
      />

      {showShareModal && item && (
        <ShareModal
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
          item={item}
          moduleType={moduleTypeForReport}
          categoryId={
            item?.item_category ||
            item?.disc_category ||
            item?.main_category_id ||
            item?.category_id
          }
        />
      )}

      <SendOfferModal
        isOpen={showOfferModal}
        onClose={() => setShowOfferModal(false)}
        onSubmit={handleSendOffer}
        isLoading={isOfferLoading}
        itemPrice={mapped?.stats?.price}
      />
    </div>
  );
};

export default PostDetailPage;
