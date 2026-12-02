import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import * as Yup from "yup";

import AppInput from "../../components/form/AppInput";
import AppSelect from "../../components/form/AppSelect";
import Button from "../../components/form/Button";
import ErrorMessage from "../../components/form/ErrorMessage";
import Form from "../../components/form/Form";
import { Spinner } from "../../components/theme/Loader";
import AppTextArea from "../../components/form/AppTextArea";

import {
  addCommentOnVideo,
  addVideoMania,
  getVideoAllComments,
  getVideoAllLikes,
  getVideoSubCategoryByCategory,
  likeUnlikeVideo,
} from "../../app/features/videomania";
import { createNotification } from "../../app/features/notification";
import { NOTIFICATION_MODULES } from "../../app/features/user/global";
import { FaPlusCircle } from "react-icons/fa";
// videoIcon removed; UploadTile handles preview visuals
import { Toast } from "../../components/theme/Toast";
import { uploadImage, uploadVideo } from "../../utils/permanentMedia";

import VideoPlayer from "../../components/previewers/VideoPlayer";
import UploadTile from "../../components/ui/UploadTile";
import { copyLink } from "../../utils/copyLink";
import { useTranslation } from "../../utils/useTranslation";

export const AddVideoMania = ({
  setAddModal,
  dispatch,
  setReload,
  categoryId,
  hideSubmitButton = false,
  setIsLoading: setModalLoading,
}) => {
  const { user } = useSelector((state) => state.user);
  const { token } = useSelector((state) => state.auth);
  const { bgColor, textColor } = useSelector((state) => state.theme);
  const { t } = useTranslation();

  const videoRef = useRef(null);
  const thumbnailRef = useRef(null);

  const [subCategory, setSubCategory] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const handleAddVideoMania = async (data, { resetForm }) => {
    setIsLoading(true);
    setModalLoading?.(true);
    try {
      const video = await uploadVideo(data.video, undefined, token);
      if (!video) throw new Error(t("failedToUploadVideo"));

      const thumbnail = await uploadImage(data.thumbnail, undefined, token);
      if (!thumbnail) throw new Error(t("failedToUploadThumbnail"));

      const payload = { ...data, video, thumbnail };
      const result = await dispatch(
        addVideoMania({ token, payload })
      ).unwrap();

      if (result?.statusCode === 201) {
        Toast("success", t("videoManiaUploadedSuccessfully"));
        setReload((prev) => !prev);

        // Fire global notification
        dispatch(createNotification({
          token,
          payload: {
            sender_id: user?.id,
            receiver_id: 0, // Broadcast
            is_all_user: true,
            type: 1,
            moduletype: NOTIFICATION_MODULES.VIDEO,
            item_id: result?.data?.xpi_video_id || result?.video_id || result?.id || 0,
            title: t("newVideoUploaded"),
            content: `${user?.name || user?.username || t("someone")} ${t("justUploadedVideo")}`,
          },
        }));

        setAddModal(false);
        resetForm();
      }
    } catch (error) {
      console.error("Upload Error:", error);
      Toast("error", error?.message || t("errorUploadingVideoMania"));
    } finally {
      setIsLoading(false);
      setModalLoading?.(false);
    }
  };
  useEffect(() => {
    const fetchSubCategories = async () => {
      if (categoryId) {
        try {
          const result = await dispatch(
            getVideoSubCategoryByCategory({ token, id: categoryId })
          ).unwrap();

          setSubCategory(result.AllCategories || []);
        } catch (error) {
          console.error("Error fetching subcategories:", error);
          setSubCategory([]);
        }
      } else {
        setSubCategory([]);
      }
    };

    fetchSubCategories();
  }, [categoryId, dispatch, token]);

  return (
    <>
      <Form
        initialValues={{
          name: "",
          description: "",
          video_category: categoryId,
          sub_category: "",
          video: "",
          thumbnail: "",
          user_id: user?.id,
        }}
        validationSchema={Yup.object().shape({
          name: Yup.string().required(t("nameRequired")),
          description: Yup.string().required(t("descriptionRequired")),
          sub_category: Yup.string().required(t("subCategoryRequired")),
          video: Yup.mixed().required(t("videoRequired")),
          thumbnail: Yup.mixed().required(t("thumbnailRequired")),
        })}
        onSubmit={handleAddVideoMania}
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
            </div>{" "}
            <div className="input-container">
              <AppSelect
                label={t("subCategory")}
                name="sub_category"
                value={values.sub_category}
                onChange={handleChange}
                options={subCategory}
              />
              <ErrorMessage name="sub_category" />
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

export const EditVideoMania = async () => { };
export const DeleteVideoMania = async () => { };

export const VideoManiaPlayer = ({ video, isOpen, onClose, dispatch, parentLikes, parentIsLiked, parentComments, parentTotalComments }) => {
  const { user } = useSelector((state) => state.user);
  const { token } = useSelector((state) => state.auth);
  // defensive: state.video_mania may be undefined during initial renders
  const isLoading = useSelector((state) => state.video_mania?.isLoading);
  const { t } = useTranslation();

  const [likes, setLikes] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  const [comments, setComments] = useState([]);
  const [totalComments, setTotalComments] = useState(0);
  const [commentText, setCommentText] = useState("");

  const handleComment = async () => {
    if (!commentText.trim()) return;

    const previousComments = [...comments];

    try {
      const videoId = video?.video_id || video?.id;
      const payload = {
        user_id: user?.id,
        video_id: videoId,
        comment: commentText,
      };

      setComments((prev) => [...prev, commentText]);

      const { statusCode } = await dispatch(
        addCommentOnVideo({ payload, token })
      ).unwrap();

      if (statusCode === 201) {
        setCommentText("");
        await getAllComments();
        // Fire notification to video owner (skip self-notification)
        const receiverId = video?.user_id || video?.userid;
      } else {
        setComments(previousComments);
      }
    } catch (error) {
      setComments(previousComments);
    }
  };

  const handleLike = async () => {
    const videoId = video?.video_id || video?.id;
    if (!videoId) return;

    // Capture before optimistic update to determine like vs unlike
    const wasLiked = isLiked;

    setIsLiked((prev) => !prev);
    setLikes((prev) => (isLiked ? prev - 1 : prev + 1));

    try {
      const payload = {
        user_id: user?.id,
        video_id: videoId,
      };

      const { statusCode } = await dispatch(likeUnlikeVideo({ payload, token })).unwrap();

      if (statusCode === 201) {
        await getAllLikes();
        // Fire notification only when it was a new like (not an unlike)
        if (!wasLiked) {
          const receiverId = video?.user_id || video?.userid;
          if (receiverId && receiverId !== user?.id) {
            dispatch(createNotification({
              token,
              payload: {
                sender_id: user?.id,
                receiver_id: receiverId,
                type: 1,
                moduletype: NOTIFICATION_MODULES.VIDEO,
                item_id: videoId,
                title: t("newLike"),
                content: `${user?.name || user?.username || t("someone")} ${t("likedYourVideo")}`,
              },
            }));
          }
        }
      }
    } catch (error) {
      setIsLiked((prev) => !prev);
      setLikes((prev) => (isLiked ? prev + 1 : prev - 1));
    }
  };

  const getAllLikes = async () => {
    const videoId = video?.video_id || video?.id;
    if (!videoId) return;

    try {
      const data = await dispatch(getVideoAllLikes({ token, id: videoId })).unwrap();

      setLikes(data?.totalLikes || 0);

      const userHasLiked = Array.isArray(data?.AllLikes) && data.AllLikes.some((like) => like.user_id === user?.id);
      setIsLiked(userHasLiked);
    } catch (error) {
      console.error("Error fetching likes:", error);
    }
  };

  const getAllComments = async () => {
    const videoId = video?.video_id || video?.id;
    if (!videoId) return;

    try {
      const data = await dispatch(getVideoAllComments({ token, id: videoId })).unwrap();

      const total = data?.totalComments || data?.TotalComments || 0;
      const all = data?.AllComments || data?.AllComents || data?.Comments || data?.comments || [];
      setTotalComments(total);
      setComments(all);
    } catch (error) {
      console.error("Error fetching comments:", error);
    }
  };

  // Sync initial data when video changes
  useEffect(() => {
    getAllLikes();
    getAllComments();
  }, [video?.video_id, video?.id]);

  // Keep modal in sync with parent (when parent updates top stats)
  useEffect(() => {
    if (typeof parentLikes !== 'undefined') setLikes(parentLikes);
  }, [parentLikes]);

  useEffect(() => {
    if (typeof parentIsLiked !== 'undefined') setIsLiked(parentIsLiked);
  }, [parentIsLiked]);

  useEffect(() => {
    if (typeof parentTotalComments !== 'undefined') setTotalComments(parentTotalComments);
  }, [parentTotalComments]);

  useEffect(() => {
    if (Array.isArray(parentComments)) setComments(parentComments);
  }, [parentComments]);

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
      onComment={handleComment}
      OnCopy={() => copyLink(video, NOTIFICATION_MODULES.VIDEO)}
      description={video?.description}
      userImage={video?.userimage || video?.user_image}
      userName={video?.username}
      title={video?.name}
      isLiked={isLiked}
      isLoading={isLoading}
    />
  );
};
