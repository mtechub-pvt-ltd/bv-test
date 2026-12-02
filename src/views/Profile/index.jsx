import React, { useEffect, useState } from "react";
import { useTranslation } from "../../utils/useTranslation";
import { CountCard, ImageCard } from "../../services/profile";
import { useDispatch, useSelector } from "react-redux";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { BsThreeDots } from "react-icons/bs";
import {
  FaShare,
  FaFlag,
  FaCog,
  FaUserEdit,
  FaBookmark,
  FaRegBookmark,
  FaChartLine,
  FaArrowLeft,
  FaTrophy,
  FaComments,
  FaRegCommentDots,
  FaThLarge,
  FaSearch,
  FaArrowRight,
  FaQuoteLeft,
  FaTimes,
} from "react-icons/fa";
import moment from "moment";
import resolveMediaUrl from "../../utils/common/resolveMediaUrl";
import { getUserProfileData, likeUserProfile, getProfileLikesCount, getProfileLikes, setBadgeModal } from "../../app/features/user";
import { getVideosByUser } from "../../app/features/videomania";
import { getPicTourByUser } from "../../app/features/pictours";
import { getOnNewsByUser } from "../../app/features/onnews";
import { getLetterByUser } from "../../app/features/openletters";
import { getQafiByUser } from "../../app/features/qafi";
import { getEbicByUser } from "../../app/features/ebic";
import { getSportsAndSportsByUser } from "../../app/features/sportsandsports";
import { getCinematicByUser } from "../../app/features/cinematic";
import { getFanStarByUser } from "../../app/features/fanstarzone";
import { getKidVidsByUser } from "../../app/features/kidvids";
import { getTvProgmaxByUser } from "../../app/features/tvprogmax";
import { getLearningHobbiesByUser } from "../../app/features/learningandhobbies";
import { getMondoByUser } from "../../app/features/mondomarket";
import { Spinner } from "../../components/theme/Loader";
import { copyLink } from "../../utils/copyLink";
import { client } from "../../configs/client";
import ReportUserModal from "../../components/modal/ReportUserModal";
import { isUserPremium } from "../../configs/subscriptionKeys";
import { getFollowers, toggleFollow } from "../../app/features/follower";
import FollowersModal from "../../components/modal/FollowersModal";
import { Toast } from "../../components/theme/Toast";
import Previewer from "../../components/modal/Previewer";
import ProfileSettingsModal from "../../components/modal/ProfileSettingsModal";
import { getBadgeTier, getPersistedBadgeTier, isBadgeSubscribed } from "../../utils/badgePlans";
import EditProfileModal from "../../components/modal/EditProfileModal";
import { jwtDecode } from "jwt-decode";
import { verifyPayment } from "../../app/features/payments";
import ProfileLikesModal from "../../components/modal/ProfileLikesModal";
import { upsertLiveStreamTopic } from "../../services/liveStream/streamTopics";
import TopRecord from "../../components/ui/TopRecord";
import GridItemWithProfile from "../../components/card/GridItemWithProfile";
import { NOTIFICATION_MODULES } from "../../app/features/user/global";

const getModuleLabel = (mod) => {
  switch (mod) {
    case "video-mania": return "Video-Mania";
    case "pic-tours": return "Pic Tours";
    case "on-news": return "On News";
    case "open-letters": return "Open Letters";
    case "qafi": return "QAFI";
    case "ebic": return "EmojiMagic";
    case "sports-&-sports": return "SportSpots";
    case "cinematic": return "Cinematic";
    case "fan-star-zone": return "Fan Star Zone";
    case "kid-vids": return "Kids Vids";
    case "tv-progmax": return "TV ProgMax";
    case "learning-and-hobbies": return "InterLearning";
    case "mondo-market": return "Mondo Market";
    default: return mod || "Post";
  }
};

const Profile = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.user);
  const { token } = useSelector((state) => state.auth);
  const theme = useSelector((state) => state.theme);
  const { followers, following, totalFollowers, totalFollowing } = useSelector((state) => state.follower);
  const { userId: urlUserId } = useParams();
  const navigate = useNavigate();

  let decodedUserId = null;
  try {
    decodedUserId = token ? jwtDecode(token)?.userId : null;
  } catch (error) {
    decodedUserId = null;
  }

  const currentUserId = user?.id || user?.user_id || decodedUserId;
  const activeUserId = urlUserId || currentUserId;
  const isSelf = String(activeUserId) === String(currentUserId);
  const liveChannelName = activeUserId ? `user-${activeUserId}` : "";

  const [videos, setVideos] = useState([]);
  const [picTours, setPicTours] = useState([]);
  const [news, setNews] = useState([]);
  const [letters, setLetters] = useState([]);
  const [qafi, setQafi] = useState([]);
  const [ebic, setEbic] = useState([]);
  const [sports, setSports] = useState([]);
  const [cinematics, setCinematics] = useState([]);
  const [mondomarket, setMondoMarket] = useState([]);
  const [fanstarzone, setFanStarZone] = useState([]);
  const [kidvids, setKidVids] = useState([]);
  const [tvprogmax, setTvProgMax] = useState([]);
  const [learningandhobbies, setLearningAndHobbies] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  
  const [targetUser, setTargetUser] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showFollowersModal, setShowFollowersModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [profileLikes, setProfileLikes] = useState(0);
  const [profileLikesList, setProfileLikesList] = useState([]);
  const [showLikesModal, setShowLikesModal] = useState(false);
  const [showSavedDropdown, setShowSavedDropdown] = useState(false);
  const [showSavedModal, setShowSavedModal] = useState(false);
  const [savedModule, setSavedModule] = useState(null);
  const [savedData, setSavedData] = useState([]);
  const [isFetchingSaved, setIsFetchingSaved] = useState(false);
  const [followModalType, setFollowModalType] = useState('followers'); // 'followers' or 'following'
  const [isFollowLoading, setIsFollowLoading] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [showGoLiveModal, setShowGoLiveModal] = useState(false);
  const [streamTopic, setStreamTopic] = useState("");

  const location = useLocation();
  const [activeTab, setActiveTab] = useState(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get("tab") === "comments" || location.state?.tab === "comments") {
        return "comments";
      }
    } catch (e) {}
    return "overview";
  });
  const [userCommentsCount, setUserCommentsCount] = useState(0);
  const [commentsList, setCommentsList] = useState([]);
  const [isCommentsLoading, setIsCommentsLoading] = useState(false);
  const [commentFilterModule, setCommentFilterModule] = useState("all");
  const [commentSearch, setCommentSearch] = useState("");
  const [commentsPage, setCommentsPage] = useState(1);
  const [commentsTotalPages, setCommentsTotalPages] = useState(1);

  const fetchUserComments = async (page = 1, mod = commentFilterModule, query = commentSearch) => {
    if (!activeUserId) return;
    setIsCommentsLoading(true);
    try {
      const { data: res } = await client.get(`/user/comments/${activeUserId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        params: {
          page,
          limit: 12,
          module: mod && mod !== "all" ? mod : undefined,
          search: query && query.trim() ? query.trim() : undefined,
        },
      });
      if (res?.success || res?.statusCode === 200) {
        setCommentsList(res.comments || res.data || []);
        const total = res.pagination?.total ?? (res.comments || res.data || []).length;
        setUserCommentsCount(total);
        setCommentsTotalPages(res.pagination?.totalPages || 1);
        setCommentsPage(page);
      }
    } catch (err) {
      console.error("Failed to load user comments:", err);
    } finally {
      setIsCommentsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "comments") {
      fetchUserComments(1, commentFilterModule, commentSearch);
    }
  }, [activeTab, activeUserId, commentFilterModule]);

  const handleCommentClick = (c) => {
    if (!c?.module || !c?.post_id) {
      Toast("info", "Post information is unavailable");
      return;
    }
    const targetUrl = `/post/${c.module}/${c.post_id}?comment_id=${c.id}#comments-section`;
    navigate(targetUrl, {
      state: {
        scrollToCommentId: c.id,
        scrollToComments: true,
      },
    });
  };

  const fetchLikesCount = async () => {
    if (!token || !activeUserId) return;
    try {
      const likesRes = await dispatch(getProfileLikesCount({ userId: activeUserId, token })).unwrap();
      if (likesRes?.statusCode === 200) {
        setProfileLikes(likesRes.count || likesRes.total_likes);
      }
    } catch (likesErr) {
      console.error("Failed to fetch likes count:", likesErr);
    }
  };

  const fetchProfileLikesData = async () => {
    if (!token || !activeUserId) return;
    try {
      const likesRes = await dispatch(getProfileLikes({ userId: activeUserId, token })).unwrap();
      if (likesRes?.statusCode === 200) {
        setProfileLikesList(likesRes.users || []);
        setProfileLikes(likesRes.total_likes);
      }
    } catch (likesErr) {
      console.error("Failed to fetch likes list:", likesErr);
    }
  };

  const fetchUserInfo = async () => {
    if (!token || !activeUserId) return;
    try {
      const { data } = await client.get(`/user/getUser/${activeUserId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTargetUser(data?.user);
      setIsFollowing(data?.is_followed || data?.isFollowed || false);
    } catch (err) {
      console.error("Failed to fetch user info:", err);
    }
  };

  const fetchProfileData = async () => {
    if (!token || !activeUserId) return;

    setIsLoading(true);

    try {
      // Always fetch fresh user details from the API
      await fetchUserInfo();
      // Fetch separate likes count/list
      if (isSelf) {
        fetchProfileLikesData();
      } else {
        fetchLikesCount();
      }

      const followersRes = await dispatch(getFollowers({ token, userId: activeUserId })).unwrap();
      if (!isSelf && currentUserId) {
        const followersList = followersRes?.followers || [];
        const amIFollowing = followersList.some(
          (f) => String(f.user_id || f.id || f.follower_id) === String(currentUserId)
        );
        setIsFollowing(amIFollowing);
      }
      // Use optimized backend counts API for profile cards.
      const { data: countPayload } = await client.get(`/user/profile-summary/${activeUserId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const counts = countPayload?.counts || {};
      setUserCommentsCount(counts.totalComments || 0);
      setVideos({ totalVideos: counts.videoMania || 0 });
      setPicTours({ totalTours: counts.picTours || 0 });
      setNews({ totalNews: counts.onNews || 0 });
      setLetters({ totalLetters: counts.openLetters || 0 });
      setQafi({ totalQAFIs: counts.qafi || 0 });
      setEbic({ totalGEBCs: counts.ebic || 0 });
      setSports({ totalSports: counts.sports || 0 });
      setCinematics({ totalVideos: counts.cinematic || 0 });
      setFanStarZone({ totalVideos: counts.fanStarZone || 0 });
      setKidVids({ totalVideos: counts.kidVids || 0 });
      setTvProgMax({ totalVideos: counts.tvProgmax || 0 });
      setLearningAndHobbies({ totalVideos: counts.learningAndHobbies || 0 });
      setMondoMarket({ totalItems: counts.mondoMarket || 0 });
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleFollow = async () => {
    if (!token) {
      Toast("error", t("loginToFollow"));
      return;
    }
    if (isSelf) return;

    setIsFollowLoading(true);
    try {
      const decoded = token ? jwtDecode(token) : null;
      const currentUserId = user?.id || decoded?.userId;

      if (!currentUserId) {
        Toast("error", "User information not loaded. Please try again.");
        return;
      }

      const payload = {
        follower_id: currentUserId,
        following_id: activeUserId,
      };
      const res = await dispatch(toggleFollow({ token, payload })).unwrap();
      const newFollowState =
        res?.action === "follow"
          ? true
          : res?.action === "unfollow"
          ? false
          : !isFollowing;

      setIsFollowing(newFollowState);
      // Refresh follower count
      dispatch(getFollowers({ token, userId: activeUserId }));
      Toast(
        "success",
        newFollowState
          ? (t("followedSuccess") || "Followed successfully")
          : (t("unfollowedSuccess") || "Unfollowed successfully")
      );
    } catch (error) {
      Toast("error", error?.message || t("failedToToggleFollow"));
    } finally {
      setIsFollowLoading(false);
    }
  };

  const handleLikeProfile = async () => {
    if (!token) {
      Toast("error", t("loginToLike"));
      return;
    }
    if (isSelf) return;

    try {
      const decoded = token ? jwtDecode(token) : null;
      const currentUserId = user?.id || decoded?.userId;

      if (!currentUserId) {
        Toast("error", "User information not loaded. Please try again.");
        return;
      }

      const payload = {
        liked_user_id: activeUserId,
        liked_by_user_id: currentUserId,
      };
      const result = await dispatch(likeUserProfile({ payload, token })).unwrap();
      if (result?.success || result?.statusCode === 200) {
        // Silently refresh user info (for is_liked flag) and likes count
        fetchUserInfo();
        fetchLikesCount();
      }
    } catch (error) {
      console.error("Like profile error:", error);
    }
  };

  useEffect(() => {
    fetchProfileData();
  }, [token, activeUserId]);

  // After badge checkout verify, Redux `user` updates before profile refetch — keep self profile in sync
  useEffect(() => {
    if (!isSelf || !user?.id) return;
    setTargetUser((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        is_subscribed: user.is_subscribed,
        badge: user.badge,
        badge_subscription_key: user.badge_subscription_key,
        subscription_amount: user.subscription_amount,
        is_premium: user.is_premium,
        premium_subscription_key: user.premium_subscription_key,
        two_fa_enabled: user.two_fa_enabled,
        image: user.image || prev.image,
        username: user.username || prev.username,
        bio: user.bio ?? prev.bio,
      };
    });
  }, [
    isSelf,
    user?.id,
    user?.is_subscribed,
    user?.badge,
    user?.badge_subscription_key,
    user?.subscription_amount,
    user?.is_premium,
    user?.premium_subscription_key,
    user?.two_fa_enabled,
    user?.image,
    user?.username,
    user?.bio,
  ]);

  const SAVABLE_MODULES = [
    { key: "xpi", label: t("videoMania"), route: "video-mania" },
    { key: "picTour", label: t("picTours"), route: "pic-tours" },
    { key: "news", label: t("onNewsTitle"), route: "on-news" },
    { key: "open_letters", label: t("openLettersTitle"), route: "open-letters" },
    { key: "qafi", label: t("qATitle"), route: "qafi" },
    { key: "gebc", label: t("ebicTitle"), route: "ebic" },
    { key: "sports", label: t("sportsAndSportsTitle"), route: "sports-&-sports" },
    { key: "cinematics", label: t("cinematicTitle"), route: "cinematic" },
    { key: "fanStar", label: t("fanStarZoneTitle"), route: "fan-star-zone" },
    { key: "kidVids", label: t("kidVidsTitle"), route: "kid-vids" },
    { key: "tvProgmax", label: t("tvProgmaxTitle"), route: "tv-progmax" },
    { key: "learningHobbies", label: t("learningAndHobbiesTitle"), route: "learning-and-hobbies" },
    { key: "item", label: t("mondoMarketTitle"), route: "mondo-market" },
    { key: "massApp", label: t("massApp"), route: "mass-app" },
  ];
 

  useEffect(() => {
    // Current user profile is handled by the fetch effect above.
    // This empty effect or specific profile-page events can be added here.
  }, [token, dispatch]);

  const countCardData = [
    {
      id: 1,
      total: videos?.totalVideos || 0,
      title: t("videoMania"),
      key: "xpi",
      route: "video-mania",
      fetcher: getVideosByUser,
      moduleType: NOTIFICATION_MODULES.VIDEO,
    },
    {
      id: 2,
      total: picTours?.totalTours || 0,
      title: t("picTours"),
      key: "picTour",
      route: "pic-tours",
      fetcher: getPicTourByUser,
      moduleType: NOTIFICATION_MODULES.PIC_TOURS,
    },
    {
      id: 3,
      total: news?.totalNews || 0,
      title: t("onNewsTitle"),
      key: "news",
      route: "on-news",
      fetcher: getOnNewsByUser,
      moduleType: NOTIFICATION_MODULES.NEWS,
    },
    {
      id: 4,
      total: letters?.totalLetters || 0,
      title: t("openLettersTitle"),
      key: "open_letters",
      route: "open-letters",
      fetcher: getLetterByUser,
      moduleType: NOTIFICATION_MODULES.POST_LETTERS,
    },
    {
      id: 5,
      total: qafi?.totalQAFIs || 0,
      title: t("qATitle"),
      key: "qafi",
      route: "qafi",
      fetcher: getQafiByUser,
      moduleType: NOTIFICATION_MODULES.QAFI,
    },
    {
      id: 6,
      total: ebic?.totalGEBCs || 0,
      title: t("ebicTitle"),
      key: "gebc",
      route: "ebic",
      fetcher: getEbicByUser,
      moduleType: NOTIFICATION_MODULES.GEBC,
    },
    {
      id: 7,
      total: sports?.totalSports || 0,
      title: t("sportsAndSportsTitle"),
      key: "sports",
      route: "sports-&-sports",
      fetcher: getSportsAndSportsByUser,
      moduleType: NOTIFICATION_MODULES.SPORTS,
    },
    {
      id: 8,
      total: cinematics?.totalVideos || 0,
      title: t("cinematicTitle"),
      key: "cinematics",
      route: "cinematic",
      fetcher: getCinematicByUser,
      moduleType: NOTIFICATION_MODULES.CINEMATICS,
    },
    {
      id: 9,
      total: fanstarzone?.totalVideos || 0,
      title: t("fanStarZoneTitle"),
      key: "fanStar",
      route: "fan-star-zone",
      fetcher: getFanStarByUser,
      moduleType: NOTIFICATION_MODULES.FAN_STAR,
    },
    {
      id: 10,
      total: kidvids?.totalVideos || 0,
      title: t("kidVidsTitle"),
      key: "kidVids",
      route: "kid-vids",
      fetcher: getKidVidsByUser,
      moduleType: NOTIFICATION_MODULES.KID_VIDS,
    },
    {
      id: 11,
      total: tvprogmax?.totalVideos || 0,
      title: t("tvProgmaxTitle"),
      key: "tvProgmax",
      route: "tv-progmax",
      fetcher: getTvProgmaxByUser,
      moduleType: NOTIFICATION_MODULES.TV_PROGMAX,
    },
    {
      id: 12,
      total: learningandhobbies?.totalVideos || 0,
      title: t("learningAndHobbiesTitle"),
      key: "learningHobbies",
      route: "learning-and-hobbies",
      fetcher: getLearningHobbiesByUser,
      moduleType: NOTIFICATION_MODULES.LEARNING_HOBBIES,
    },
    {
      id: 13,
      total: mondomarket?.totalItems || 0,
      title: t("mondoMarketTitle"),
      key: "item",
      route: "mondo-market",
      fetcher: getMondoByUser,
      moduleType: NOTIFICATION_MODULES.MONDO_MARKET,
    },
    {
      id: "comments",
      total: userCommentsCount,
      title: t("comments") || "Comments",
      isCommentsTab: true,
      onClick: () => setActiveTab("comments"),
    },
  ];

  const SAVED_MODULES = [
    { key: "xpi", label: t("videoMania"), route: "video-mania" },
    { key: "picTour", label: t("picTours"), route: "pic-tours" },
    { key: "news", label: t("onNewsTitle"), route: "on-news" },
    { key: "open_letters", label: t("openLettersTitle"), route: "open-letters" },
    { key: "qafi", label: t("qATitle"), route: "qafi" },
    { key: "gebc", label: t("ebicTitle"), route: "ebic" },
    { key: "sports", label: t("sportsAndSportsTitle"), route: "sports-&-sports" },
    { key: "cinematics", label: t("cinematicTitle"), route: "cinematic" },
    { key: "fanStar", label: t("fanStarZoneTitle"), route: "fan-star-zone" },
    { key: "kidVids", label: t("kidVidsTitle"), route: "kid-vids" },
    { key: "tvProgmax", label: t("tvProgmaxTitle"), route: "tv-progmax" },
    { key: "learningHobbies", label: t("learningAndHobbiesTitle"), route: "learning-and-hobbies" },
    { key: "item", label: t("mondoMarketTitle"), route: "mondo-market" },
    { key: "massApp", label: t("massApp"), route: "mass-app" },
  ];

  const fetchSavedItems = async (moduleKey) => {
    if (!token || !activeUserId) {
      Toast("error", t("loginToLike") || "Please login to view saved items");
      return;
    }
    setIsFetchingSaved(true);
    try {
      const { data } = await client.get(`/save`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { user_id: activeUserId, module: moduleKey },
      });
      // API returns { data: [ ...subcategories ] }
      setSavedData(data?.data || []);
      setShowSavedModal(true);
    } catch (err) {
      console.error("Failed to fetch saved items:", err);
      Toast("error", err?.message || t("errorDuringBookmarking") || "Failed to load saved items");
    } finally {
      setIsFetchingSaved(false);
    }
  };

  const handleStartLive = () => {
    if (!liveChannelName) {
      Toast("error", "Profile is still loading. Please wait.");
      return;
    }
    const topic = streamTopic.trim();
    if (!topic) {
      Toast("error", "Please enter stream title/topic.");
      return;
    }
    upsertLiveStreamTopic({
      channelName: liveChannelName,
      topic,
      hostId: activeUserId,
      hostName: targetUser?.username || user?.username || "Host",
      hostImage: targetUser?.image || targetUser?.profile_image || targetUser?.user_image || targetUser?.userimage || user?.image || null,
    });
    setShowGoLiveModal(false);
    setStreamTopic("");
    navigate(`/live-stream/${liveChannelName}?role=host&topic=${encodeURIComponent(topic)}`);
  };

  const handleBackNavigation = () => {
    try {
      const searchParams = new URLSearchParams(window.location.search);
      const fromFs = searchParams.get("fromFs") === "1" || location.state?.fromFullscreen;
      const fsItem = searchParams.get("fsItem") || location.state?.fullscreenItemId || sessionStorage.getItem("fs_return_item");
      const retPath = searchParams.get("retPath") || location.state?.returnPath || sessionStorage.getItem("fs_return_path");

      if (fromFs && retPath && fsItem) {
        const separator = retPath.includes("?") ? "&" : "?";
        navigate(`${retPath}${separator}openFullscreen=${fsItem}`, { replace: true });
        return;
      }
    } catch (err) {}
    navigate(-1);
  };

  return (
    <div className="w-full px-5 mt-0 relative">
      {/* Back Button */}
      <div className="absolute left-5 top-5 z-50">
        <button
          onClick={handleBackNavigation}
          className="flex items-center gap-2 px-3.5 py-2 bg-white dark:bg-gray-800 border-2 border-gray-300 dark:border-gray-600 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-all text-sm font-semibold shadow-sm cursor-pointer"
          title={t("back") || "Back"}
        >
          <FaArrowLeft className="w-3.5 h-3.5 text-gray-700 dark:text-gray-200" />
          <span className="text-xs sm:text-sm text-gray-700 dark:text-gray-200">{t("back") || "Back"}</span>
        </button>
      </div>

      <div className="absolute right-5 top-5 z-50">
        <button
          onClick={() => setShowDropdown(!showDropdown)}
          className="w-10 h-10 flex items-center justify-center border-2 border-gray-300 dark:border-gray-600 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        >
          <BsThreeDots className="w-5 h-5" />
        </button>

        {showDropdown && (
          <div className="absolute right-0 top-12 bg-white dark:bg-dark_bg_2 shadow-lg rounded-lg border border-gray-200 dark:border-gray-700 z-50 min-w-[200px]">
            <button
              onClick={() => {
                setShowDropdown(false);
                const shareUrl = `${window.location.origin}/profile/${activeUserId}`;
                copyLink(shareUrl);
              }}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-left"
            >
              <FaShare className="w-4 h-4 dark:text-white" />
              <span>{t("share")}</span>
            </button>
            {isSelf && (
              <>
                <button
                  onClick={() => {
                    setShowDropdown(false);
                    setShowEditModal(true);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-left border-t border-gray-200 dark:border-gray-700"
                >
                  <FaUserEdit className="w-4 h-4 dark:text-white" />
                  <span>{t("editProfile")}</span>
                </button>
                <button
                  onClick={() => {
                    setShowDropdown(false);
                    setShowSettingsModal(true);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-left border-t border-gray-200 dark:border-gray-700"
                >
                  <FaCog className="w-4 h-4 dark:text-white" />
                  <span>{t("settings")}</span>
                </button>
                <button
                  onClick={() => {
                    setShowDropdown(false);
                    navigate("/leaderboard");
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-left border-t border-gray-200 dark:border-gray-700"
                >
                  <FaTrophy className="w-4 h-4 text-yellow-500" />
                  <span>{t("leaderboard") || "Leaderboard"}</span>
                </button>
                {Boolean(getBadgeTier(user)) && (
                  <button
                    onClick={() => {
                      setShowDropdown(false);
                      navigate("/profile/analytics");
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-left border-t border-gray-200 dark:border-gray-700"
                  >
                    <FaChartLine className="w-4 h-4 text-blue-500" />
                    <span>{t("creatorAnalytics") || "Analytics"}</span>
                  </button>
                )}
              </>
            )}
            {!isSelf && (
              <button
                onClick={() => {
                  setShowDropdown(false);
                  setShowReportModal(true);
                }}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-left border-t border-gray-200 dark:border-gray-700"
              >
                <FaFlag className="w-4 h-4 dark:text-white" />
                <span>{t("reportOrBlock")}</span>
              </button>
            )}
          </div>
        )}
      </div>
      {isLoading ? (
        <div className="w-full h-64 flex justify-center items-center">
          <Spinner />
        </div>
      ) : (
        <>
          <ImageCard
            image={targetUser?.image || targetUser?.profile_image || targetUser?.user_image || targetUser?.userimage}
            title={targetUser?.username}
              isPremium={isUserPremium(targetUser)}
              badgeTier={getBadgeTier(targetUser) || (isSelf ? getPersistedBadgeTier(targetUser) : null)}
              bio={targetUser?.bio}
              totalLikes={profileLikes}
              isLiked={targetUser?.is_followed || targetUser?.isFollowed || targetUser?.is_liked} // repurposing or using is_liked if exists
            onLike={handleLikeProfile}
              showLike={true}
              onClickLike={() => isSelf && setShowLikesModal(true)}
            actions={isSelf ? (
              <div className="flex gap-2 flex-wrap justify-center items-center">
                <button
                  onClick={() => dispatch(setBadgeModal(true))}
                  className={`px-5 py-1.5 rounded-full font-semibold transition-all shadow-sm hover:shadow-md hover:opacity-90 text-sm ${
                    isBadgeSubscribed(targetUser)
                      ? "bg-green-500 text-white"
                      : "bg-blue-500 text-white"
                  }`}
                >
                  {isBadgeSubscribed(targetUser)
                    ? t("badgeActive")
                    : t("getBadge")}
                </button>
                <button
                  disabled={!liveChannelName}
                  onClick={() => {
                    if (!liveChannelName) {
                      Toast("error", "Profile is still loading. Please wait.");
                      return;
                    }
                    setShowGoLiveModal(true);
                  }}
                  className={`px-5 py-1.5 rounded-full font-semibold transition-all shadow-sm hover:shadow-md hover:opacity-90 text-sm ${theme.bgColor} text-white`}
                >
                  {t("goLive") || "Go Live"}
                </button>
                <button
                  onClick={() => navigate("/profile/analytics")}
                  className="px-5 py-1.5 rounded-full font-semibold transition-all shadow-sm hover:shadow-md hover:opacity-90 text-sm flex items-center gap-1.5 border border-blue-500 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 bg-white dark:bg-dark_bg_2"
                  title={t("creatorAnalytics") || "Analytics"}
                >
                  <FaChartLine className="w-3.5 h-3.5 text-blue-500" />
                  <span>{t("creatorAnalytics") || "Analytics"}</span>
                </button>
                <button
                  onClick={() => navigate("/leaderboard")}
                  className="px-5 py-1.5 rounded-full font-semibold transition-all shadow-sm hover:shadow-md hover:opacity-90 text-sm flex items-center gap-1.5 border border-yellow-500 text-yellow-600 dark:text-yellow-400 hover:bg-yellow-50 dark:hover:bg-yellow-900/20 bg-white dark:bg-dark_bg_2"
                  title={t("leaderboard") || "Leaderboard"}
                >
                  <FaTrophy className="w-3.5 h-3.5 text-yellow-500" />
                  <span>{t("leaderboard") || "Leaderboard"}</span>
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <button
                  disabled={isFollowLoading}
                  onClick={handleToggleFollow}
                  className={`px-6 py-1.5 rounded-full font-semibold transition-all shadow-sm hover:shadow-md hover:opacity-90 text-sm ${isFollowing
                    ? "bg-gray-200 dark:bg-dark_bg_4 text-gray-800 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-dark_bg_3 border dark:border-gray-700"
                    : `${theme.bgColor} text-white`
                    } ${isFollowLoading ? "opacity-70 cursor-not-allowed" : ""}`}
                >
                  {isFollowLoading ? t("pleaseWait") : isFollowing ? (t("unfollow") || "Unfollow") : (t("follow") || "Follow")}
                </button>

                <button
                  onClick={() => navigate(`/chat/${activeUserId}`)}
                  className={`px-6 py-1.5 rounded-full font-semibold transition-all shadow-sm hover:shadow-md hover:opacity-90 text-sm border dark:border-gray-700 ${theme.textColor} hover:bg-gray-100 dark:hover:bg-gray-800`}
                >
                  {t("messages")?.charAt(0).toUpperCase() + t("messages")?.slice(1)}
                </button>
                <button
                  onClick={() => navigate("/leaderboard")}
                  className="px-4 py-1.5 rounded-full font-semibold transition-all shadow-sm hover:shadow-md hover:opacity-90 text-sm flex items-center gap-1.5 border border-yellow-500 text-yellow-600 dark:text-yellow-400 hover:bg-yellow-50 dark:hover:bg-yellow-900/20 bg-white dark:bg-dark_bg_2"
                  title={t("leaderboard") || "Leaderboard"}
                >
                  <FaTrophy className="w-3.5 h-3.5 text-yellow-500" />
                  <span>{t("leaderboard") || "Leaderboard"}</span>
                </button>
                <div className="relative">
                  <button
                    disabled={!isSelf}
                    onClick={() => setShowSavedDropdown((s) => !s)}
                    className={`px-4 py-1.5 rounded-full font-semibold transition-all shadow-sm hover:shadow-md hover:opacity-90 text-sm border dark:border-gray-700 flex items-center gap-2 ${!isSelf ? "opacity-50 cursor-not-allowed" : ""}`}
                  >
                    <FaRegBookmark className="w-4 h-4" />
                    <span className="hidden sm:inline">{t("save")}</span>
                  </button>
                  {showSavedDropdown && isSelf && (
                    <div className="absolute right-0 mt-2 w-56 max-h-60 overflow-y-auto overscroll-contain bg-white dark:bg-dark_bg_2 border border-gray-200 dark:border-gray-700 rounded shadow-lg z-50">
                      {SAVABLE_MODULES.map((m) => (
                        <button
                          key={m.key}
                          onClick={() => {
                            setShowSavedDropdown(false);
                            setSavedModule(m);
                            navigate(`/${m.route}?saved_user=${activeUserId}`);
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700"
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
            subTitle={(
              <>
                {(!targetUser?.hide_email || isSelf) && <div>{targetUser?.email}</div>}
                {(!targetUser?.hide_profession || isSelf) && targetUser?.profession && (
                  <div className="text-sm text-gray-700 dark:text-gray-300 mt-1 font-medium">{targetUser?.profession}</div>
                )}
                {(!targetUser?.hide_location || isSelf) && (targetUser?.city || targetUser?.province || targetUser?.state || targetUser?.country || targetUser?.region) && (
                  <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    {[targetUser?.city, targetUser?.province || targetUser?.state, targetUser?.country, targetUser?.region]
                      .filter(Boolean)
                      .join(", ")}
                  </div>
                )}
                <div className="flex items-center justify-center gap-4 mt-3">
                  <div
                    className="cursor-pointer hover:text-blue-500 transition-colors"
                    onClick={() => {
                      setFollowModalType('followers');
                      setShowFollowersModal(true);
                    }}
                  >
                    <span className="font-bold text-gray-800 dark:text-gray-200">{totalFollowers}</span>
                    <span className="ml-1 text-sm text-gray-500">{t("following")}</span>
                  </div>
                  <div className="w-px h-3 bg-gray-300 dark:bg-gray-600"></div>
                  <div
                    className="cursor-pointer hover:text-blue-500 transition-colors"
                    onClick={() => {
                      setFollowModalType('following');
                      setShowFollowersModal(true);
                    }}
                  >
                    <span className="font-bold text-gray-800 dark:text-gray-200">{totalFollowing}</span>
                    <span className="ml-1 text-sm text-gray-500">{t("followers")}</span>
                  </div>
                  <div className="ml-3 relative">
                    <button
                      disabled={!isSelf}
                      onClick={(e) => { e.stopPropagation(); setShowSavedDropdown(!showSavedDropdown); }}
                      className={`px-3 py-1 rounded-full border text-sm bg-white dark:bg-dark_bg_2 ${!isSelf ? "opacity-50 cursor-not-allowed" : "hover:bg-gray-50 dark:hover:bg-dark_bg_3"}`}
                    >
                      {t("save") || "Saved"}
                    </button>

                    {showSavedDropdown && isSelf && (
                      <div className="absolute left-0 mt-2 min-w-[180px] max-h-60 overflow-y-auto overscroll-contain bg-white dark:bg-dark_bg_2 border border-gray-200 dark:border-gray-700 rounded shadow-lg z-50">
                        {SAVED_MODULES.map((m) => (
                          <button
                            key={m.key}
                            onClick={() => {
                              setShowSavedDropdown(false);
                              setSavedModule(m.key);
                              navigate(`/${m.route}?saved_user=${activeUserId}`);
                            }}
                            className="w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          />



          {/* Tab Navigation: Modules vs Comments */}
          <div className="flex items-center gap-2 sm:gap-3 mt-6 border-b border-gray-200 dark:border-gray-700 pb-3">
            <button
              onClick={() => setActiveTab("overview")}
              className={`flex items-center gap-2 px-4 py-2 font-semibold text-sm rounded-full transition-all cursor-pointer ${
                activeTab === "overview"
                  ? `${theme.bgColor} text-white shadow-sm`
                  : "bg-gray-100 dark:bg-dark_bg_3 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-dark_bg_4"
              }`}
            >
              <FaThLarge className="w-3.5 h-3.5" />
              <span>{t("modules") || "Content Modules"}</span>
            </button>
            <button
              onClick={() => setActiveTab("comments")}
              className={`flex items-center gap-2 px-4 py-2 font-semibold text-sm rounded-full transition-all cursor-pointer ${
                activeTab === "comments"
                  ? `${theme.bgColor} text-white shadow-sm`
                  : "bg-gray-100 dark:bg-dark_bg_3 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-dark_bg_4"
              }`}
            >
              <FaComments className="w-4 h-4" />
              <span>{t("comments") || "Comments"}</span>
              {userCommentsCount > 0 && (
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                    activeTab === "comments"
                      ? "bg-white/25 text-white"
                      : `${theme.bgColor} text-white`
                  }`}
                >
                  {userCommentsCount}
                </span>
              )}
            </button>
          </div>

          {activeTab === "overview" ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 mt-5">
              {countCardData?.map((item) => (
                <CountCard
                  key={item.id}
                  count={item.total}
                  title={item.title}
                  onClick={item.onClick || (() => navigate(`/${item.route}`))}
                />
              ))}
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {/* Comments Toolbar: Search & Module Filter */}
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white dark:bg-dark_bg_2 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                <div className="relative flex-1 max-w-md">
                  <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                  <input
                    type="text"
                    value={commentSearch}
                    onChange={(e) => setCommentSearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        fetchUserComments(1, commentFilterModule, commentSearch);
                      }
                    }}
                    placeholder={t("searchComments") || "Search comments or post titles..."}
                    className="w-full pl-10 pr-9 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-dark_bg_3 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-300 dark:focus:ring-gray-600"
                  />
                  {commentSearch && (
                    <button
                      onClick={() => {
                        setCommentSearch("");
                        fetchUserComments(1, commentFilterModule, "");
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <FaTimes className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={commentFilterModule}
                    onChange={(e) => setCommentFilterModule(e.target.value)}
                    className="px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-dark_bg_3 dark:text-white focus:outline-none focus:ring-2 focus:ring-gray-300 dark:focus:ring-gray-600 cursor-pointer"
                  >
                    <option value="all">All Modules</option>
                    <option value="video-mania">Video-Mania</option>
                    <option value="pic-tours">Pic Tours</option>
                    <option value="on-news">On News</option>
                    <option value="open-letters">Open Letters</option>
                    <option value="qafi">QAFI</option>
                    <option value="ebic">EmojiMagic</option>
                    <option value="sports-&-sports">SportSpots</option>
                    <option value="cinematic">Cinematic</option>
                    <option value="fan-star-zone">Fan Star Zone</option>
                    <option value="kid-vids">Kids Vids</option>
                    <option value="tv-progmax">TV ProgMax</option>
                    <option value="learning-and-hobbies">InterLearning</option>
                    <option value="mondo-market">Mondo Market</option>
                  </select>

                  <button
                    onClick={() => fetchUserComments(1, commentFilterModule, commentSearch)}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold text-white ${theme.bgColor} transition-opacity hover:opacity-90 cursor-pointer`}
                  >
                    Search
                  </button>
                </div>
              </div>

              {/* Comments Feed */}
              {isCommentsLoading ? (
                <div className="w-full h-48 flex justify-center items-center">
                  <Spinner />
                </div>
              ) : commentsList.length === 0 ? (
                <div className="py-16 text-center bg-white dark:bg-dark_bg_2 rounded-2xl border border-gray-200 dark:border-gray-700 p-8 shadow-sm">
                  <div className={`w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 dark:bg-dark_bg_3 flex items-center justify-center ${theme.textColor}`}>
                    <FaRegCommentDots className="w-8 h-8" />
                  </div>
                  <h4 className="text-base font-semibold text-gray-800 dark:text-gray-100">
                    {t("noCommentsFound") || "No comments found"}
                  </h4>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 max-w-sm mx-auto">
                    {commentSearch || commentFilterModule !== "all"
                      ? "No comments matched your filter criteria. Try clearing search or module filter."
                      : isSelf
                      ? "You haven't commented on any posts yet. Start engaging with posts across the platform!"
                      : "This user hasn't commented on any posts yet."}
                  </p>
                  {(commentSearch || commentFilterModule !== "all") && (
                    <button
                      onClick={() => {
                        setCommentSearch("");
                        setCommentFilterModule("all");
                        fetchUserComments(1, "all", "");
                      }}
                      className="mt-4 px-4 py-2 text-xs font-semibold rounded-full bg-gray-100 dark:bg-dark_bg_3 text-gray-700 dark:text-gray-200 hover:bg-gray-200"
                    >
                      Clear Filters
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {commentsList.map((c) => {
                    const moduleLabel = c.module_name || getModuleLabel(c.module);
                    const formattedTime =
                      c.created_at && moment.utc(c.created_at).isValid()
                        ? moment.utc(c.created_at).local().fromNow()
                        : "";

                    return (
                      <div
                        key={`${c.module}-${c.id}`}
                        onClick={() => handleCommentClick(c)}
                        className="group bg-white dark:bg-dark_bg_2 rounded-2xl border border-gray-200 dark:border-gray-700 p-4 hover:border-gray-400 dark:hover:border-gray-600 hover:shadow-md transition-all duration-200 cursor-pointer flex flex-col justify-between"
                      >
                        <div>
                          {/* Top row: Module Badge & Time */}
                          <div className="flex items-center justify-between gap-2 mb-3">
                            <span className={`text-xs px-3 py-1 rounded-full font-semibold ${theme.bgColor} text-white shadow-xs`}>
                              {moduleLabel}
                            </span>
                            <div className="text-xs text-gray-400 flex items-center gap-1.5">
                              {formattedTime && <span>{formattedTime}</span>}
                              {c.is_edited && (
                                <span className="italic text-gray-400">(edited)</span>
                              )}
                            </div>
                          </div>

                          {/* Post preview row */}
                          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-gray-50/80 dark:bg-dark_bg_3/80 border border-gray-100 dark:border-gray-700/50">
                            {c.post_image ? (
                              <img
                                src={resolveMediaUrl(c.post_image)}
                                alt={c.post_title || "Post"}
                                className="w-12 h-12 rounded-lg object-cover flex-shrink-0 bg-gray-200 dark:bg-gray-700"
                                onError={(e) => {
                                  e.currentTarget.style.display = "none";
                                }}
                              />
                            ) : (
                              <div className={`w-12 h-12 rounded-lg ${theme.bgColor} text-white flex items-center justify-center flex-shrink-0 font-bold text-xs`}>
                                {c.module_name?.slice(0, 2) || "WG"}
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="text-xs text-gray-400 font-medium">Commented on</div>
                              <div className={`text-sm font-semibold text-gray-800 dark:text-gray-100 truncate group-hover:${theme.textColor} transition-colors`}>
                                {c.post_title || "Untitled Post"}
                              </div>
                            </div>
                          </div>

                          {/* Comment text bubble */}
                          <div className="mt-3 p-3 rounded-xl bg-gray-50/90 dark:bg-dark_bg_3 text-gray-800 dark:text-gray-200 text-sm leading-relaxed border border-gray-200/80 dark:border-gray-700/80 flex items-start gap-2.5">
                            <FaQuoteLeft className={`w-3.5 h-3.5 ${theme.textColor} mt-1 flex-shrink-0 opacity-75`} />
                            <p className="break-words line-clamp-3 font-normal">
                              {c.comment}
                            </p>
                          </div>
                        </div>

                        {/* Bottom action bar */}
                        <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-700/60 flex items-center justify-between text-xs">
                          <span className="text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-300">
                            Click to view in post
                          </span>
                          <span className={`flex items-center gap-1.5 font-semibold ${theme.textColor} group-hover:translate-x-0.5 transition-transform`}>
                            <span>{t("viewInPost") || "View Comment"}</span>
                            <FaArrowRight className="w-3 h-3" />
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Pagination controls */}
              {commentsTotalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-6 pb-4">
                  <button
                    disabled={commentsPage <= 1}
                    onClick={() => fetchUserComments(commentsPage - 1, commentFilterModule, commentSearch)}
                    className="px-4 py-1.5 rounded-lg border text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-100 dark:hover:bg-dark_bg_3"
                  >
                    Previous
                  </button>
                  <span className="text-xs text-gray-500 font-semibold px-2">
                    Page {commentsPage} of {commentsTotalPages}
                  </span>
                  <button
                    disabled={commentsPage >= commentsTotalPages}
                    onClick={() => fetchUserComments(commentsPage + 1, commentFilterModule, commentSearch)}
                    className="px-4 py-1.5 rounded-lg border text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-100 dark:hover:bg-dark_bg_3"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}
      <ReportUserModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        reportedUserId={activeUserId}
        reportedUserName={targetUser?.username}
      />
      <FollowersModal
        isOpen={showFollowersModal}
        onClose={() => setShowFollowersModal(false)}
        followers={followModalType === 'followers' ? followers : following}
        title={followModalType === 'followers' ? t("following") : t("followers")}
      />
      <ProfileSettingsModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
      />
      <EditProfileModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          fetchProfileData();
        }}
      />
      <ProfileLikesModal
        isOpen={showLikesModal}
        onClose={() => setShowLikesModal(false)}
        likedUsers={profileLikesList}
      />
      {showSavedModal && (
        <div className="fixed inset-0 z-[80] bg-black/60 flex items-start justify-center p-4 overflow-auto">
          <div className="w-full max-w-5xl rounded-xl bg-white dark:bg-dark_bg_2 border border-gray-200 dark:border-gray-700 p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-bold">{t("saved") || "Saved Items"} - {SAVED_MODULES.find(m=>m.key===savedModule)?.label || ''}</h3>
              <div className="flex items-center gap-2">
                {isFetchingSaved && <div className="text-sm text-gray-500">{t("loading") || "Loading..."}</div>}
                <button onClick={() => setShowSavedModal(false)} className="px-3 py-1 rounded border">{t("close") || "Close"}</button>
              </div>
            </div>

            <div className="space-y-6 max-h-[70vh] overflow-auto pr-2">
              {(!savedData || savedData.length === 0) && !isFetchingSaved && (
                <div className="text-center text-gray-500">{t("noResults") || "No saved items found"}</div>
              )}

              {savedData?.map((sub) => {
                // skip top/banner categories
                const name = String(sub.sub_category_name || "");
                if (/top/i.test(name) || /banner/i.test(name)) return null;

                // collect items from common shapes
                const videos = sub.video_result?.Videos || [];
                const mondos = sub.mondo_result?.data || [];
                const genericItems = sub.items || sub.data || [];

                // merge into single list with normalized shape
                const items = [];
                videos.forEach((v) => {
                  // skip top flags on items
                  if (v.top_id || v.is_top) return;
                  items.push({ id: v.video_id || v.id, title: v.name || v.title || v.description, thumb: v.thumbnail || v.userimage || v.image, raw: v });
                });
                mondos.forEach((m) => {
                  if (m.top_id || m.is_top) return;
                  items.push({ id: m.id || m.item_id, title: m.title || m.name, thumb: m.thumbnail || m.image, raw: m });
                });
                genericItems.forEach((it) => {
                  if (it.top_id || it.is_top) return;
                  items.push({ id: it.id || it.item_id, title: it.title || it.name || it.description, thumb: it.thumbnail || it.image || it.userimage, raw: it });
                });

                return (
                  <div key={sub.sub_category_id || sub.sub_category_name}>
                    <h4 className="font-semibold mb-2">{sub.sub_category_name}</h4>
                    {items.length === 0 ? (
                      <div className="text-sm text-gray-500 mb-4">{t("noResults") || "No items in this subcategory"}</div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {items.map((it) => (
                          <button
                            key={it.id || it.title}
                            onClick={() => {
                              // navigate to module-specific route; use savedModule as hint
                              const routeMap = {
                                xpi: 'video-mania',
                                picTour: 'pic-tours',
                                news: 'on-news',
                                open_letters: 'open-letters',
                                qafi: 'qafi',
                                gebc: 'ebic',
                                sports: 'sports-&-sports',
                                cinematics: 'cinematic',
                                fanStar: 'fan-star-zone',
                                kidVids: 'kid-vids',
                                tvProgmax: 'tv-progmax',
                                learningHobbies: 'learning-and-hobbies',
                                item: 'mondo-market',
                              };
                              const route = routeMap[savedModule] || 'video-mania';
                              const id = it.id || (it.raw && (it.raw.video_id || it.raw.item_id || it.raw.id));
                              if (id) navigate(`/post/${route}/${id}`);
                            }}
                            className="flex flex-col items-start gap-2 p-3 border rounded hover:shadow-sm text-left"
                          >
                            {it.thumb ? (
                              <img src={resolveMediaUrl(it.thumb)} alt={it.title} className="w-full h-32 object-cover rounded" />
                            ) : (
                              <div className="w-full h-32 bg-gray-100 rounded flex items-center justify-center text-gray-400">No image</div>
                            )}
                            <div className="font-medium text-sm truncate">{it.title}</div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
      {showGoLiveModal && (
        <div className="fixed inset-0 z-[70] bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-dark_bg_2 border border-gray-200 dark:border-gray-700 p-5">
            <h3 className="text-lg font-bold mb-2">{t("goLive") || "Go Live"}</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
              Enter stream title/topic to show audience in stream cards.
            </p>
            <input
              type="text"
              value={streamTopic}
              onChange={(e) => setStreamTopic(e.target.value)}
              placeholder="e.g. Daily Tech Talk"
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-dark_bg_3"
            />
            <div className="flex justify-end gap-2 mt-4">
              <button
                type="button"
                className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700"
                onClick={() => {
                  setShowGoLiveModal(false);
                  setStreamTopic("");
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleStartLive}
                className={`px-4 py-2 rounded-lg text-white ${theme.bgColor}`}
              >
                Start Live
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
