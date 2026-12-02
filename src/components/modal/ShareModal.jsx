import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import AddModal from "./AddModal";
import EmojiInput from "../ui/EmojiInput";
import { useTranslation } from "../../utils/useTranslation";
import { Toast } from "../theme/Toast";

// Import thunks for different modules
import { addVideoMania } from "../../app/features/videomania";
import { addPicTour } from "../../app/features/pictours";
import { addMondoMarketItem } from "../../app/features/mondomarket";
import { addQafi } from "../../app/features/qafi";
import { addEbic } from "../../app/features/ebic";
import { addOnNews } from "../../app/features/onnews";
import { addSportsAndSports } from "../../app/features/sportsandsports";
import { addCinematic } from "../../app/features/cinematic";
import { addFanStar } from "../../app/features/fanstarzone";
import { addTvProgmax } from "../../app/features/tvprogmax";
import { addKidVids } from "../../app/features/kidvids";
import { addLearningHobbies } from "../../app/features/learningandhobbies";
import { addLetter } from "../../app/features/openletters";

const ShareModal = ({ isOpen, onClose, onSuccess, item, moduleType, categoryId, subCategoryId }) => {
    const { t } = useTranslation();
    const dispatch = useDispatch();
    const [description, setDescription] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const user = useSelector((state) => state.auth?.user || state.user?.user);
    const token = useSelector((state) => state.auth?.token || state.user?.token);

    const handleShare = async () => {
        if (!user?.id && !user?._id) {
            Toast("error", "Please login to share");
            return;
        }

        // Safety: sometimes callers pass a generic video module (xpi_videos)
        // even when the item is a cinematic post. Detect cinematic-shaped
        // items and prefer the cinematic action so the share uses the
        // cinematic API (`/cinematics/create`) instead of the XPI API.
        let resolvedModuleType = moduleType;
        try {
            // Cinematic lists can hand us video-shaped items; detect them and share as cinematics
            if (
                item &&
                (moduleType === "xpi_videos" || moduleType === "VIDEO" || moduleType === "VIDEO_MANIA")
            ) {
                // heuristics: cinematic lists often include `video_result` or flags like `isCinematic`
                if (item.video_result || (item?.video_id && (item?.video_result || item?.isCinematic || item?.cinema_id || item?.cinematic_id))) {
                    resolvedModuleType = "cinematics_videos";
                }
            }
        } catch (e) {
            resolvedModuleType = moduleType;
        }

        const isMondoMarket = resolvedModuleType === "MONDO_MARKET" || resolvedModuleType === "item";
        const isOpenLetters =
            resolvedModuleType === "post_letters" ||
            resolvedModuleType === "POST_LETTERS";

        let payload;
        if (isMondoMarket) {
            const originalPost = item?.original_post || item;
            payload = {
                user_id: user?.id || user?._id,
                shared_post_id: item?.item_id || item?.itemId || item?.id,
                item_category: originalPost?.item_category || originalPost?.category_id || categoryId || 110,
                sub_category: originalPost?.sub_category || originalPost?.sub_category_id || subCategoryId || 101,
                title: originalPost?.title || "Mondo Marketplace Item",
                description: description.trim(),
                price: originalPost?.price || 0,
                condition: originalPost?.condition || "new",
                location: originalPost?.location || "Your Location",
                region: originalPost?.region || "us",
                paid_status: originalPost?.paid_status || "unpaid",
                images: originalPost?.images || [],
            };
        } else if (isOpenLetters) {
            // Share creates a new letter via createLetter. Do not send paid_status — the API
            // derives it from post_type. Do not copy private/friends from the source letter;
            // shared posts are created as public so server validation stays consistent.
            payload = {
                user_id: user?.id || user?._id,
                shared_post_id: item?.post_id || item?.letter_id || item?.id,
                post_type: "public",
                receiver_type: "general",
                disc_category: item?.disc_category ?? categoryId ?? 1,
                name: item?.name || user?.name || user?.username || "Shared Letter",
                greetings: "Hello",
                body: description.trim() || item?.body || "Sharing this letter",
            };
        } else {
            payload = {
                user_id: user?.id || user?._id,
                shared_post_id:
                    item?.video_id ||
                    item?.gebc_id ||
                    (item?.original_post && (item.original_post.gebc_id || item.original_post.id)) ||
                    item?.xpi_video_id ||
                    item?.image_id ||
                    item?.post_id ||
                    item?.letter_id ||
                    item?.news_id ||
                    item?.sports_id ||
                    item?.sport_id ||
                    item?.item_id ||
                    item?.itemId ||
                    item?.tour_id ||
                    item?.qafi_id ||
                    item?.disc_id ||
                    item?.blog_id ||
                    item?.id,
                description: description.trim(),
                category_id: item?.category_id || item?.video_category || item?.main_category_id || item?.item_category || item?.category || item?.categoryId || item?.main_category || categoryId || null,
                main_category_id: item?.main_category_id || item?.category_id || item?.video_category || item?.item_category || item?.category || item?.categoryId || item?.main_category || categoryId || null,
                sub_category_id: item?.sub_category_id || item?.sub_category || item?.subCategoryId || item?.video_subcategory || item?.news_subcategory || item?.sport_subcategory || item?.gebc_subcategory || item?.qafi_subcategory || subCategoryId || null,
            };
        }


        setIsLoading(true);
        try {
            let action;
            // Map moduleType to the correct "add" thunk
            // Matching both common names and NOTIFICATION_MODULES values
            switch (resolvedModuleType) {
                case "VIDEO":
                case "VIDEO_MANIA":
                case "xpi_videos":
                    action = addVideoMania;
                    break;
                case "PIC_TOURS":
                case "pic_tours":
                    action = addPicTour;
                    break;
                case "MONDO_MARKET":
                case "item":
                    action = addMondoMarketItem;
                    break;
                case "QAFI":
                    action = addQafi;
                    break;
                case "GEBC":
                    action = addEbic;
                    break;
                case "NEWS":
                    action = addOnNews;
                    break;
                case "SPORTS":
                case "sports":
                    action = addSportsAndSports;
                    break;
                case "CINEMATICS":
                case "cinematics_videos":
                    action = addCinematic;
                    break;
                case "FAN_STAR":
                case "fan_star_videos":
                    action = addFanStar;
                    break;
                case "TV_PROGMAX":
                case "tv_progmax_videos":
                    action = addTvProgmax;
                    break;
                case "KID_VIDS":
                case "kid_vids_videos":
                    action = addKidVids;
                    break;
                case "LEARNING_HOBBIES":
                case "learning_hobbies_videos":
                    action = addLearningHobbies;
                    break;
                case "post_letters":
                case "POST_LETTERS":
                    action = addLetter;
                    break;
                default:
                    // General fallback
                    action = addVideoMania;
                    break;
            }

            const result = await dispatch(action({ token, payload })).unwrap();
            Toast("success", "Post shared successfully!");
            if (typeof onSuccess === "function") {
              onSuccess(result);
            } else {
              try {
                sessionStorage.setItem("wg_needs_reload", "1");
              } catch {
                /* ignore */
              }
            }
            onClose();
        } catch (error) {
            console.error("Share error:", error);
            Toast("error", error?.message || "Failed to share post");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <AddModal
            title={t("share")}
            isOpen={isOpen}
            onClose={onClose}
            isLoading={isLoading}
            actions={[
                { title: t("share"), onClick: handleShare }
            ]}
        >
            <div className="space-y-4">
                <p className="text-sm text-gray-500">
                    Share this post with your followers. You can add an optional description below.
                </p>
                <textarea
                    placeholder={t("writeComment") || "Write a description..."}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full p-3 rounded-md border border-gray-300 dark:border-gray-600 focus:outline-none focus:ring-1 focus:ring-yellow-500 bg-transparent text-gray-800 dark:text-gray-100 placeholder-gray-400 resize-none"
                    rows={3}
                />
            </div>
        </AddModal>
    );
};

export default ShareModal;
