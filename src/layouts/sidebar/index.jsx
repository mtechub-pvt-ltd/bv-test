import React, { useState } from "react";
import routes from "../../navigation/vertical";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "../../utils/useTranslation";
import { toggleSideBar } from "../../app/features/theme";
import { FaCrown, FaPodcast } from "react-icons/fa";
import { setPremiumModal, setBadgeModal } from "../../app/features/user";
import { Toast } from "../../components/theme/Toast";
import BadgeIcon from "../../components/ui/BadgeIcon";
import { upsertLiveStreamTopic } from "../../services/liveStream/streamTopics";
import { getBadgeTier } from "../../utils/badgePlans";

const SidebarLayout = () => {
  const theme = useSelector((state) => state.theme);
  const { user } = useSelector((state) => state.user);
  const { isSideBarOpen } = theme;
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [showGoLiveModal, setShowGoLiveModal] = useState(false);
  const [streamTopic, setStreamTopic] = useState("");

  const activeUserId = user?.id || user?.user_id;
  const liveChannelName = activeUserId ? `user-${activeUserId}` : "";

  const handleStartLive = () => {
    if (!liveChannelName) return;
    const topic = streamTopic.trim();
    if (!topic) {
      Toast("error", "Please enter stream title/topic.");
      return;
    }
    upsertLiveStreamTopic({
      channelName: liveChannelName,
      topic,
      hostId: activeUserId,
      hostName: user?.username || "Host",
      hostImage: user?.image || user?.profile_image || user?.user_image || user?.userimage || null,
    });
    setShowGoLiveModal(false);
    setStreamTopic("");
    navigate(`/live-stream/${liveChannelName}?role=host&topic=${encodeURIComponent(topic)}`);
    if (isSideBarOpen) dispatch(toggleSideBar());
  };

  const location = useLocation();

  const handleLinkClick = () => {
    // Automatically close the sidebar when a link is clicked, regardless of screen size
    if (isSideBarOpen) {
      dispatch(toggleSideBar());
    }
  };

  const dashboardHomeRoute = routes.filter((item) => item.id === "home");
  const dashboardStreamsRoute = routes.filter((item) => item.id === "streams");
  
  // App routes (excluding home, streams, leaderboard, privacy, contact, terms, ads)
  const appRoutes = routes.filter(
    (item) => !["home", "streams", "leaderboard", "privacy", "contact", "terms", "ads"].includes(item.id)
  );

  const adsRoutes = routes.filter((item) => item.id === "ads");

  // Reorder legal routes as: Contact, Privacy, Terms
  const legalRoutes = [
    ...routes.filter((item) => item.id === "contact"),
    ...routes.filter((item) => item.id === "privacy"),
    ...routes.filter((item) => item.id === "terms"),
  ];

  const renderRouteList = (list) => {
    return list.map((item, i) => {
      const isActive = location.pathname === item.path;

      return (
        <div
          className={`link-container ${isActive ? `${theme.bgColor} drop-shadow-md` : ""
            } `}
          key={item.id}
        >
          {" "}
          <Link to={item.path} className="links" onClick={handleLinkClick}>
            <p className={`text-black dark:text-white`}>{item.icon}</p>
            <h1 className={`text-sm text-black dark:text-white`}>
              {t(item.titleKey)}
            </h1>
          </Link>
        </div>
      );
    });
  };

  const Divider = () => (
    <div className="border-t border-gray-200 dark:border-gray-700 my-2 mx-4" />
  );

  return (
    <div className="pb-5 pr-1 transition-all duration-300">
      {/* Dashboard Section */}
      <div className="sidebar-section mb-2">
        {renderRouteList(dashboardHomeRoute)}
        <div className="link-container">
          <div
            className="links flex items-center gap-1.5 whitespace-nowrap overflow-hidden text-ellipsis cursor-pointer"
            onClick={() => {
              handleLinkClick();
              dispatch(setPremiumModal(true));
            }}
          >
            <p className="text-black dark:text-white shrink-0">
              <FaCrown size={20} className="text-yellow-500" />
            </p>
            <h1 className="text-sm text-black dark:text-white hover:text-yellow-500 transition-colors">
              {t("premium")}
            </h1>
          </div>
        </div>
        {user && (
          <div className="link-container">
            <div
              className="links cursor-pointer"
              onClick={() => {
                if (!liveChannelName) {
                  Toast("error", "Profile is not loaded or you are not logged in.");
                  return;
                }
                setShowGoLiveModal(true);
              }}
            >
              <p className="text-black dark:text-white">
                <FaPodcast size={18} className="" />
              </p>
              <h1 className="text-sm text-black dark:text-white">
                {t("goLive") || "Go Live"}
              </h1>
            </div>
          </div>
        )}
        {renderRouteList(dashboardStreamsRoute)}
      </div>

      <Divider />

      {/* Categories Section */}
      <div className="sidebar-section mb-2 py-1">
        {renderRouteList(appRoutes)}
      </div>

      <Divider />

      {/* Banner Ads Section */}
      <div className="sidebar-section mb-2">
        {renderRouteList(adsRoutes)}
      </div>

      <Divider />

      {/* Info/Legal Section */}
      <div className="sidebar-section">
        {renderRouteList(legalRoutes)}
      </div>

      {showGoLiveModal && (
        <div className="fixed inset-0 z-[70] bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-dark_bg_2 border border-gray-200 dark:border-gray-700 p-5">
            <h3 className="text-lg font-bold mb-2 dark:text-white">Go Live</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
              Enter stream title/topic to show audience in stream cards.
            </p>
            <input
              type="text"
              value={streamTopic}
              onChange={(e) => setStreamTopic(e.target.value)}
              placeholder="e.g. Daily Tech Talk"
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-dark_bg_3 dark:text-white"
            />
            <div className="flex justify-end gap-2 mt-4">
              <button
                type="button"
                className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 dark:text-white"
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

export default SidebarLayout;
