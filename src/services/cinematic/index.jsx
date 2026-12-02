import React, { useEffect, useRef, useState } from "react";
import { IoHeart, IoChatbubbleEllipses, IoSend } from "react-icons/io5";
import { useSelector } from "react-redux";
import * as Yup from "yup";
import AppInput from "../../components/form/AppInput";
import ProfileCard from "../../components/card/ProfileCard";
import Modal from "../../components/modal/Modal";
import {
  addCinematic,
  addCommentOnCinematic,
  getCinematicComments,
  getCinematicLikes,
  getCinematicSubCategoriesByCategory,
  likeUnlikeCinematic,
} from "../../app/features/cinematic";
import { createNotification } from "../../app/features/notification";
import { NOTIFICATION_MODULES } from "../../app/features/user/global";
import { Toast } from "../../components/theme/Toast";
import Form from "../../components/form/Form";
import { FaCopy, FaPlusCircle } from "react-icons/fa";
import ErrorMessage from "../../components/form/ErrorMessage";
import AppSelect from "../../components/form/AppSelect";
import AppTextArea from "../../components/form/AppTextArea";
import Button from "../../components/form/Button";
import { Spinner } from "../../components/theme/Loader";
import { uploadImage, uploadVideo } from "../../utils/permanentMedia";
import videoIcon from "../../assets/videoIcon.svg";
import UploadTile from "../../components/ui/UploadTile";
import { copyLink } from "../../utils/copyLink";
import VideoPlayer from "../../components/previewers/VideoPlayer";
import { useTranslation } from "../../utils/useTranslation";

export const AddCinematic = ({
  setAddModal,
  dispatch,
  setReload,
  categoryId,
  hideSubmitButton = false,
  setIsLoading: setModalLoading,
}) => {
  const { user } = useSelector((state) => state.user);
  const { token } = useSelector((state) => state.auth);
  const { textColor, borderColor, bgColor } = useSelector(
    (state) => state.theme
  );

  // ** Translation Hook for Multi-language Support **
  const { t } = useTranslation();

  const videoRef = useRef(null);
  const thumbnailRef = useRef(null);

  const [subCategory, setSubCategory] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const handleAddCinematic = async (data, { resetForm }) => {
    setIsLoading(true);
    setModalLoading?.(true);
    try {
      const video = await uploadVideo(data.video, undefined, token);
      if (!video) throw new Error(t("failedToUploadVideo"));

      const thumbnail = await uploadImage(data.thumbnail, undefined, token);
      if (!thumbnail) throw new Error(t("failedToUploadThumbnail"));

      const payload = { ...data, video, thumbnail };
      const { statusCode } = await dispatch(
        addCinematic({ token, payload })
      ).unwrap();
      if (statusCode === 201) {
        Toast("success", t("cinematicUploadedSuccessfully"));
        setReload((prev) => !prev);

        // Fire global notification
        dispatch(
          createNotification({
            token,
            payload: {
              sender_id: user?.id,
              receiver_id: 0, // Broadcast
              is_all_user: true,
              type: 1,
              moduletype: NOTIFICATION_MODULES.CINEMATICS,
              item_id: 0,
              title: t("newCinematicVideo"),
              content: `${user?.name || user?.username || t("someone")} ${t("justUploadedCinematic")}`,
            },
          })
        );

        setAddModal(false);
        resetForm();
      }
    } catch (error) {
      console.error("Upload Error:", error);
      Toast("error", error?.message || t("errorUploadingCinematic"));
    } finally {
      setIsLoading(false);
      setModalLoading?.(false);
    }
  };
  useEffect(() => {
    const fetchSubCategories = async () => {
      if (categoryId) {
        try {
          const { AllCategories } = await dispatch(
            getCinematicSubCategoriesByCategory({ token, id: categoryId })
          ).unwrap();

          setSubCategory(AllCategories);
        } catch (error) {
          console.error(t("errorFetchingSubcategories"), error);
        }
      }
    };

    fetchSubCategories();
  }, [categoryId, dispatch, token, t]); // Added t to dependencies

  return (
    <>
      <Form
        initialValues={{
          name: "",
          description: "",
          category_id: categoryId,
          sub_category_id: "",
          video: "",
          thumbnail: "",
          user_id: user?.id,
        }}
        validationSchema={Yup.object().shape({
          name: Yup.string().required(t("nameRequired")),
          description: Yup.string().required(t("descriptionRequired")),
          sub_category_id: Yup.string().required(t("subCategoryRequired")),
          video: Yup.mixed().required(t("videoRequired")),
          thumbnail: Yup.mixed().required(t("thumbnailRequired")),
        })}
        onSubmit={handleAddCinematic}
      >
        {({ handleSubmit, values, handleChange, setFieldValue }) => (
          <div className="flex-col-start gap-5">
            <div className="w-full flex items-stretch gap-5">
              <UploadTile
                value={values.video}
                onFileSelect={(file) => setFieldValue("video", file)}
                accept="video/*"
                placeholder={t("uploadVideo")}
                bgColor={bgColor}
                errorName="video"
              />

              <UploadTile
                value={values.thumbnail}
                onFileSelect={(file) => setFieldValue("thumbnail", file)}
                accept="image/*"
                placeholder={t("videoThumbnail")}
                bgColor={bgColor}
                errorName="thumbnail"
              />
            </div>
            <div className="input-container">
              <AppInput
                label={t("name")}
                name="name"
                value={values.name}
                onChange={handleChange}
              />
              <ErrorMessage name="name" />
            </div>
            <div className="input-container">
              <AppSelect
                label={t("subCategory")}
                name="sub_category_id"
                value={values.sub_category_id}
                onChange={handleChange}
                options={subCategory}
              />
              <ErrorMessage name="sub_category_id" />
            </div>
            <div className="input-container">
              <AppTextArea
                label={t("description")}
                name="description"
                value={values.description}
                onChange={handleChange}
              />
              <ErrorMessage name="description" />
            </div>
            {!hideSubmitButton && (
              <div className="btn-container">
                <Button
                  title={t("add")}
                  icon={FaPlusCircle}
                  width={false}
                  onClick={handleSubmit}
                  isLoading={isLoading}
                />
              </div>
            )}
          </div>
        )}
      </Form>
    </>
  );
};

export const CinematicPlayer = ({ video, isOpen, onClose, dispatch }) => {
  const { user } = useSelector((state) => state.user);
  const { token } = useSelector((state) => state.auth);
  const { isLoading } = useSelector((state) => state.cinematics);
  const { textColor } = useSelector((state) => state.theme);

  // ** Translation Hook for Multi-language Support **
  const { t } = useTranslation(); // Added useTranslation hook

  const [likes, setLikes] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  const [comments, setComments] = useState([]);
  const [totalComments, setTotalComments] = useState(0);
  const [commentText, setCommentText] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleComment = async () => {
    if (!commentText.trim()) return;

    const previousComments = [...comments];

    try {
      const payload = {
        user_id: user?.id,
        video_id: video?.video_id,
        comment: commentText,
      };

      setComments((prev) => [...prev, commentText]);

      const { statusCode } = await dispatch(
        addCommentOnCinematic({ payload, token })
      ).unwrap();

      if (statusCode === 201) {
        setCommentText("");
        await getAllComments();

        // Fire notification
        const receiverId = video?.user_id || video?.userid;
      } else {
        setComments(previousComments);
      }
    } catch (error) {
      setComments(previousComments);
    }
  };

  const handleLike = async () => {
    if (!video?.video_id) return;

    const previousIsLiked = isLiked;
    const previousLikes = likes;

    setIsLiked((prev) => !prev);
    setLikes((prev) => (isLiked ? prev - 1 : prev + 1));

    try {
      const payload = {
        user_id: user?.id,
        video_id: video?.video_id,
      };

      const { statusCode } = await dispatch(
        likeUnlikeCinematic({ payload, token })
      ).unwrap();

      if (statusCode === 201) {
        await getAllLikes();

        // Fire notification only when it was a new like (not an unlike)
        if (!previousIsLiked) {
          const receiverId = video?.user_id || video?.userid;
          if (receiverId && receiverId !== user?.id) {
            dispatch(createNotification({
              token,
              payload: {
                sender_id: user?.id,
                receiver_id: receiverId,
                type: 1,
                moduletype: NOTIFICATION_MODULES.CINEMATICS,
                item_id: video?.video_id,
                title: t("newLike"),
                content: `${user?.name || user?.username || t("someone")} ${t("likedYourCinematic")}`,
              },
            }));
          }
        }
      }
    } catch (error) {
      setIsLiked(previousIsLiked);
      setLikes(previousLikes);
    }
  };

  const getAllLikes = async () => {
    if (!video?.video_id) return;

    try {
      const data = await dispatch(
        getCinematicLikes({ token, id: video.video_id })
      ).unwrap();

      setLikes(data?.likes || 0);

      const userHasLiked =
        Array.isArray(data?.allLikes) &&
        data.allLikes.some((like) => like.user_id === user?.id);

      setIsLiked(userHasLiked);
    } catch (error) {
      console.error(t("errorFetchingLikes"), error);
    }
  };

  const getAllComments = async () => {
    if (!video?.video_id) return;

    try {
      const data = await dispatch(
        getCinematicComments({ token, id: video.video_id })
      ).unwrap();

      setTotalComments(data?.totalComments || 0);

      setComments(data?.comments);
    } catch (error) {
      console.error(t("errorFetchingComments"), error);
    }
  };

  useEffect(() => {
    getAllLikes();
    getAllComments();
  }, [video?.video_id, t]); // Added t to dependencies

  return (
    <VideoPlayer
      video={video?.video}
      isOpen={isOpen}
      onClose={onClose}
      likes={likes}
      comments={comments}
      commentText={commentText}
      setCommentText={setCommentText}
      totalComments={totalComments}
      OnLike={handleLike}
      OnCopy={() => copyLink(video, NOTIFICATION_MODULES.CINEMATIC)}
      isLoading={isLoading}
      isLiked={isLiked}
      onComment={handleComment}
      description={video?.description}
      userImage={video?.user_image || video?.userimage}
      userName={video?.username}
      title={video?.name}
    />
  );
};
