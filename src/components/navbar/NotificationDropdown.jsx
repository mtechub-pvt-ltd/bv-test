import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import moment from "moment";
import { Spinner } from "../theme/Loader";
import { useTranslation } from "../../utils/useTranslation";
import { useNavigate } from "react-router-dom";
import { readNotification, getUnreadNotifications, markAllAsRead } from "../../app/features/notification";
import { Toast } from "../theme/Toast";
import { getNotificationRoute } from "../../utils/notificationRoute";

const NotificationDropdown = ({ isOpen, onClose }) => {
    const { t } = useTranslation();
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { notifications, unreadNotifications, isLoading } = useSelector((state) => state.notification);
    const { token } = useSelector((state) => state.auth);
    const { user } = useSelector((state) => state.user);
    const { bgColor } = useSelector((state) => state.theme);
    
    const [activeTab, setActiveTab] = useState("all"); // "all" or "unread"
    const [showAll, setShowAll] = useState(false);

    // Fetch unread notifications when component opens
    useEffect(() => {
        if (isOpen && activeTab === "unread" && token && user?.id) {
            dispatch(getUnreadNotifications({ userId: user.id, token, page: 1, limit: 10 }));
        }
    }, [isOpen, activeTab, token, user?.id, dispatch]);

    const handleNotificationClick = async (notification) => {
        try {
            // Mark as read if not already read
            if (!notification?.is_read) {
                await dispatch(readNotification({ token, notification_id: notification.notification_id }));
            }

            // Open the post (and the exact comment for replies / mentions)
            const route = getNotificationRoute(notification);
            if (route) {
                navigate(route);
                onClose?.();
            }
        } catch (error) {
            console.error("Notification click error:", error);
            Toast("error", "Failed to process notification");
        }
    };

    const handleMarkAllAsRead = async () => {
        try {
            if (!token || !user?.id) return;
            await dispatch(markAllAsRead({ userId: user.id, token }));
            Toast("success", t("allNotificationsMarkedAsRead") || "All notifications marked as read");
            // Dropdown stays open - no onClose() call
        } catch (error) {
            console.error("Mark all as read error:", error);
            Toast("error", t("failedToMarkAsRead") || "Failed to mark as read");
        }
    };

    React.useEffect(() => {
        if (!isOpen) {
            setShowAll(false);
            setActiveTab("all");
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const displayNotifications = activeTab === "all" ? notifications : unreadNotifications;
    const finalDisplayList = showAll ? displayNotifications : displayNotifications?.slice(0, 5);
    const hasMoreItems = displayNotifications?.length > 5 && !showAll;

    return (
        <div
            className={`fixed inset-x-3 top-16 mt-2 md:mt-3 md:absolute md:inset-x-auto md:right-0 md:top-full md:w-96 max-w-md mx-auto md:mx-0 bg-white dark:bg-dark_bg_2 border dark:border-gray-700 rounded-lg shadow-xl z-50 overflow-hidden transform transition-all duration-200 ease-in-out`}
            style={{
                boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)",
            }}
        >
            {/* Header */}
            <div className="p-3 border-b dark:border-gray-700 bg-gray-50 dark:bg-dark_bg_1">
                <div className="flex justify-between items-center mb-3">
                    <h3 className="font-bold text-gray-800 dark:text-white">{t("notifications")}</h3>
                    {displayNotifications?.length > 0 && (
                        <span className={`text-xs px-2 py-0.5 rounded-full ${bgColor} text-white`}>
                            {displayNotifications.length}
                        </span>
                    )}
                </div>

                {/* Tabs */}
                <div className="flex gap-2 items-center border-b dark:border-gray-700">
                    <button
                        onClick={() => {
                            setActiveTab("all");
                            setShowAll(false);
                        }}
                        className={`px-3 py-2 text-sm font-medium border-b-2 transition-colors ${
                            activeTab === "all"
                                ? `${bgColor} border-b-2 text-white`
                                : "text-gray-600 dark:text-gray-400 border-transparent hover:text-gray-900 dark:hover:text-gray-300"
                        }`}
                    >
                        {t("all") || "All"}
                    </button>
                    <button
                        onClick={() => {
                            setActiveTab("unread");
                            setShowAll(false);
                        }}
                        className={`px-3 py-2 text-sm font-medium border-b-2 transition-colors relative ${
                            activeTab === "unread"
                                ? `${bgColor} border-b-2 text-white`
                                : "text-gray-600 dark:text-gray-400 border-transparent hover:text-gray-900 dark:hover:text-gray-300"
                        }`}
                    >
                        {t("unread") || "Unread"}
                        {unreadNotifications?.length > 0 && (
                            <span className="ml-2 inline-block w-2 h-2 bg-red-500 rounded-full"></span>
                        )}
                    </button>

                    {/* Mark All as Read Button - inline */}
                    {displayNotifications?.length > 0 && displayNotifications?.some(n => !n.is_read) && (
                        <button
                            onClick={handleMarkAllAsRead}
                            disabled={isLoading}
                            className="ml-auto px-2 py-1 text-xs font-semibold text-gray-700 dark:text-gray-300 rounded bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50 transition-colors whitespace-nowrap"
                        >
                            {isLoading ? t("marking") || "Marking..." : t("markAllAsRead") || "Mark all as read"}
                        </button>
                    )}
                </div>
            </div>

            {/* Notifications List */}
            <div className={`max-h-[calc(100vh-180px)] md:max-h-96 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-600`}>
                {isLoading ? (
                    <div className="p-8 flex justify-center items-center">
                        <Spinner size="sm" />
                    </div>
                ) : finalDisplayList?.length > 0 ? (
                    finalDisplayList.map((notification) => (
                        <div
                            key={notification.notification_id}
                            className={`p-3 border-b last:border-0 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition-colors ${
                                !notification.is_read ? "bg-blue-50/30 dark:bg-blue-900/10" : ""
                            }`}
                            role="button"
                            tabIndex={0}
                            onClick={() => handleNotificationClick(notification)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    handleNotificationClick(notification);
                                }
                            }}
                        >
                            <div className="flex gap-3">
                                <div className={`mt-1 flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-semibold ${bgColor}`}>
                                    {notification.sender_username?.charAt(0).toUpperCase() || "N"}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                                        {notification.title}
                                    </p>
                                    <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2 mt-0.5">
                                        {notification.content}
                                    </p>
                                    <div className="flex justify-between items-center mt-1">
                                        <p className="text-[10px] text-gray-400 dark:text-gray-500">
                                            {moment(notification.notification_created_at).fromNow()}
                                        </p>
                                        {!notification.is_read && (
                                            <span className="inline-block w-2 h-2 bg-red-500 rounded-full"></span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="p-10 text-center">
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            {activeTab === "unread" ? (t("noUnreadNotifications") || "No unread notifications") : (t("noNotifications") || "No notifications")}
                        </p>
                    </div>
                )}
            </div>

            {/* View All Button */}
            {hasMoreItems && (
                <div className="p-2 border-t dark:border-gray-700 text-center bg-gray-50 dark:bg-dark_bg_1">
                    <button
                        onClick={() => setShowAll(true)}
                        className="text-xs font-semibold text-gray-600 dark:text-gray-300 hover:underline w-full py-1"
                    >
                        {t("viewAll") || "View All"}
                    </button>
                </div>
            )}
        </div>
    );
};

export default NotificationDropdown;
