import React, { useCallback, useMemo, useState } from "react";
import { IoClose } from "react-icons/io5";
import { FaRegHeart, FaCopy, FaHeart, FaDownload } from "react-icons/fa6";
import ItemStats from "./ItemStats";
import ProfileCard from "../card/ProfileCard";
import { useSelector } from "react-redux";
import Previewer from "../modal/Previewer";
import PostDetail from "./PostDetail";
import { useTranslation } from "../../utils/useTranslation";

const ModulePreviewer = ({
  media, // string URL or emoji
  mediaType = "image", // 'image' | 'video' | 'emoji'
  isOpen,
  onClose,
  likes = 0,
  comments = [],
  commentText,
  setCommentText,
  totalComments = 0,
  OnLike,
  OnCopy,
  isLoading,
  isLiked,
  onComment,
  onShare,
  onSave,
  isSaved = false,
  onReport,
  description,
  userImage,
  userName,
  isEmoji = false,
  title,
  layoutStyle = "default",
  sharedFrom = null,
  /** Optional callback when the user wants full comments — used to navigate to detail page */
  onOpenDetail,
}) => {
  const textColor = useSelector((state) => state.theme?.textColor);
  const { t } = useTranslation();
  const [seeMore, setSeeMore] = useState(false);

  const handleLike = useCallback(() => !isLoading && OnLike && OnLike(), [OnLike, isLoading]);
  const handleCopy = useCallback(() => !isLoading && OnCopy && OnCopy(), [OnCopy, isLoading]);

  const profileTitle = useMemo(() => <ProfileCard image={userImage} title={userName} />, [userImage, userName]);

  const handleDownload = async () => {
    if (!media || typeof media !== "string") return;
    const downloadUrl = media.includes("/upload/") ? media.replace("/upload/", "/upload/fl_attachment/") : media;
    const filename = downloadUrl.split("/").pop().split("?")[0] || "file";
    try {
      const res = await fetch(downloadUrl, { mode: "cors" });
      if (!res.ok) throw new Error("network response was not ok");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
  };

  return (
    <Previewer isOpen={isOpen} onClose={onClose} size="lg">
      <div className="viewer-container relative">
        <IoClose
          className="h-7 w-7 cursor-pointer text-gray-800 dark:text-white hover:text-red-500 absolute top-5 right-3 bg-white dark:bg-dark_bg_4 rounded-full p-1 md:bg-transparent md:p-0"
          onClick={onClose}
        />

        <div className="px-3">
          <PostDetail
            breadcrumb={[]}
            author={{ name: userName, avatar: userImage }}
            date={null}
            title={title}
            image={mediaType === "image" ? media : null}
            media={mediaType === "video" ? media : null}
            mediaType={mediaType === "video" ? "video" : "image"}
            content={description}
            stats={{
              likes,
              comments: totalComments,
              isLiked,
              onLike: handleLike,
              onShare,
              onSave,
              isSaved,
              onReport,
              onCopy: handleCopy,
              onCommentsClick: () => {
                if (typeof onOpenDetail === "function") {
                  onOpenDetail();
                }
              },
            }}
            comments={comments}
            onCommentSubmit={onComment}
            sharedFrom={sharedFrom}
            className="max-w-[1200px] mx-auto"
            mediaWidth={layoutStyle === 'portrait' ? 320 : undefined}
            mediaHeight={layoutStyle === 'portrait' ? 520 : 240}
          />
        </div>
      </div>
    </Previewer>
  );
};

export default ModulePreviewer;
