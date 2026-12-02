import React from "react";
import Modal from "./Modal";
import { useNavigate } from "react-router-dom";
import resolveMediaUrl from "../../utils/common/resolveMediaUrl";
import { useTranslation } from "../../utils/useTranslation";
import BadgeIcon, { getBadgeRingClass } from "../ui/BadgeIcon";
import { getBadgeTier } from "../../utils/badgePlans";
import { isUserPremium } from "../../configs/subscriptionKeys";
import { FaCrown } from "react-icons/fa6";

const FollowersModal = ({ isOpen, onClose, followers = [], title = "" }) => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const handleUserClick = (userId) => {
        onClose();
        navigate(`/profile/${userId}`);
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={title}>
            <div className="max-h-[400px] overflow-y-auto">
                {followers.length === 0 ? (
                    <div className="p-10 text-center text-gray-500">{t("noFound", { type: (title || t("users")).toLowerCase() })}</div>
                ) : (
                    <div className="divide-y divide-gray-100 dark:divide-gray-800">
                        {followers.map((follower) => {
                            const bTier = getBadgeTier(follower);
                            const isPremium = !bTier && isUserPremium(follower);
                            const bRing = bTier
                                ? getBadgeRingClass(bTier)
                                : isPremium
                                ? "ring-2 ring-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.5)]"
                                : "";
                            return (
                                <div
                                    key={follower.follow_id || follower.user_id || follower.id}
                                    className="flex items-center gap-3 p-3 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                                    onClick={() => handleUserClick(follower.user_id || follower.id)}
                                >
                                    <div className={`w-10 h-10 rounded-full overflow-hidden bg-gray-200 dark:bg-gray-700 flex-shrink-0 ${bRing}`}>
                                        {follower.image ? (
                                            <img
                                                src={resolveMediaUrl(follower.image)}
                                                alt={follower.username}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-gray-500 font-semibold">
                                                {follower.username?.charAt(0).toUpperCase() || "U"}
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="font-medium text-gray-900 dark:text-white truncate flex items-center gap-1">
                                            <span>{follower.username}</span>
                                            {bTier && <BadgeIcon tier={bTier} size="xs" />}
                                            {!bTier && isPremium && (
                                                <FaCrown className="text-yellow-500 w-3.5 h-3.5 flex-shrink-0" title="Premium User" />
                                            )}
                                        </div>
                                        {follower.follow_date && (
                                            <div className="text-xs text-gray-500">
                                                {t("followedOn")} {new Date(follower.follow_date).toLocaleDateString()}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </Modal>
    );
};

export default FollowersModal;
