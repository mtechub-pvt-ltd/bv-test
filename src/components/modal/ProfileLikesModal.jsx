import React from "react";
import Modal from "./Modal";
import { useNavigate } from "react-router-dom";
import resolveMediaUrl from "../../utils/common/resolveMediaUrl";
import { useTranslation } from "../../utils/useTranslation";

const ProfileLikesModal = ({ isOpen, onClose, likedUsers = [], title = "" }) => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const handleUserClick = (userId) => {
        onClose();
        navigate(`/profile/${userId}`);
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={title || t("profileLikes")}>
            <div className="max-h-[400px] overflow-y-auto">
                {likedUsers.length === 0 ? (
                    <div className="p-10 text-center text-gray-500 font-medium">{t("noLikesYet")}</div>
                ) : (
                    <div className="divide-y divide-gray-100 dark:divide-gray-800">
                        {likedUsers.map((user) => (
                            <div
                                key={user.id}
                                className="flex items-center gap-4 p-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-all cursor-pointer group"
                                onClick={() => handleUserClick(user.id)}
                            >
                                <div className="relative">
                                    <div className="w-12 h-12 rounded-full overflow-hidden bg-gray-200 dark:bg-gray-700 flex-shrink-0 ring-2 ring-transparent group-hover:ring-blue-400 transition-all">
                                        {user.image ? (
                                            <img
                                                src={resolveMediaUrl(user.image)}
                                                alt={user.username}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-gray-500 font-bold bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-800">
                                                {user.username?.charAt(0).toUpperCase() || "U"}
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="font-semibold text-gray-900 dark:text-gray-100 truncate group-hover:text-blue-500 transition-colors">
                                        {user.username}
                                    </div>
                                    <div className="text-sm text-gray-500 dark:text-gray-400 truncate">
                                        {user.profession || t("member")}
                                    </div>
                                    {user.liked_at && (
                                        <div className="text-[10px] text-gray-400 mt-0.5 uppercase tracking-wider">
                                            {t("liked")} {new Date(user.liked_at).toLocaleDateString()}
                                        </div>
                                    )}
                                </div>
                                <div className="text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                        <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                                    </svg>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </Modal>
    );
};

export default ProfileLikesModal;
