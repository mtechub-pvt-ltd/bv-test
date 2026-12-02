import React from "react";
import ModulePreviewer from "../ui/ModulePreviewer";

const ImagePreviewer = (props) => {
  const mapped = {
    media: props.image,
    mediaType: props.isEmoji ? "emoji" : "image",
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
    isEmoji: props.isEmoji,
    title: props.title,
    layoutStyle: props.layoutStyle,
  };

  return <ModulePreviewer {...mapped} />;
};

export default ImagePreviewer;
