import React from "react";
import ModulePreviewer from "../ui/ModulePreviewer";

const VideoPlayer = (props) => {
  const mapped = {
    media: props.video,
    mediaType: "video",
    isOpen: props.isOpen,
    onClose: props.onClose,
    likes: props.likes,
    comments: props.comments,
    commentText: props.commentText,
    setCommentText: props.setCommentText,
    totalComments: props.totalComments,
    OnLike: props.OnLike,
    OnCopy: props.OnCopy,
    isLoading: props.isLoading,
    isLiked: props.isLiked,
    onComment: props.onComment,
    description: props.description,
    userImage: props.userImage,
    userName: props.userName,
    title: props.title,
  };

  return <ModulePreviewer {...mapped} />;
};


export default VideoPlayer;
