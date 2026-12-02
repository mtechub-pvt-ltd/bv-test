import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import * as Yup from "yup";
import ProfileCard from "../../components/card/ProfileCard";
import Modal from "../../components/modal/Modal";
import { IoChatbubbleEllipses, IoHeart, IoSend } from "react-icons/io5";
import AppInput from "../../components/form/AppInput";
import { uploadImage, uploadVideo } from "../../utils/permanentMedia";
import Form from "../../components/form/Form";
import ErrorMessage from "../../components/form/ErrorMessage";
import Button from "../../components/form/Button";
import AppSelect from "../../components/form/AppSelect";
import AppTextArea from "../../components/form/AppTextArea";
import { FaCopy, FaPlusCircle } from "react-icons/fa";
import UploadTile from "../../components/ui/UploadTile";
import { Spinner } from "../../components/theme/Loader";
import { Toast } from "../../components/theme/Toast";
import {
  addCommentOnKidVids,
  addKidVids,
  getKidVidsComments,
  getKidVidsLikes,
  getKidVidsSubCategoriesByCategory,
  likeUnlikeKidVids,
} from "../../app/features/kidvids";
import { createNotification } from "../../app/features/notification";
import { NOTIFICATION_MODULES } from "../../app/features/user/global";
import { copyLink } from "../../utils/copyLink";
import VideoPlayer from "../../components/previewers/VideoPlayer";
import { useTranslation } from "../../utils/useTranslation";

export const AddKidVids = ({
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

  // refs removed; UploadTile manages file inputs internally

  const [subCategory, setSubCategory] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const handleAddKidVids = async (data, { resetForm }) => {
    setIsLoading(true);
    setModalLoading?.(true);
    try {
      const video = await uploadVideo(data.video, undefined, token);
      if (!video) throw new Error(t("failedToUploadVideo"));

      const thumbnail = await uploadImage(data.thumbnail, undefined, token);
      if (!thumbnail) throw new Error(t("failedToUploadThumbnail"));

      const payload = { ...data, video, thumbnail };
      const { statusCode } = await dispatch(
        addKidVids({ token, payload })
      ).unwrap();
      if (statusCode === 201) {
        Toast("success", t("kidVidUploadedSuccessfully"));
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
              moduletype: NOTIFICATION_MODULES.KID_VIDS,
              item_id: 0,
              title: t("newKidVidUploaded"),
              content: `${user?.name || user?.username || t("someone")} ${t("justUploadedKidVid")}`,
            },
          })
        );

        setAddModal(false);
        resetForm();
      }
    } catch (error) {
      console.error("Upload Error:", error);
      Toast("error", error?.message || t("errorUploadingKidVid"));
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
            getKidVidsSubCategoriesByCategory({ token, id: categoryId })
          ).unwrap();

          setSubCategory(AllCategories);
        } catch (error) {
          console.error("Error fetching subcategories:", error);
        }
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
          video: Yup.string().required(t("videoRequired")),
          thumbnail: Yup.string().required(t("thumbnailRequired")),
        })}
        onSubmit={handleAddKidVids}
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

export const KidVidsPlayer = ({ video, isOpen, onClose, dispatch }) => {
  const { user } = useSelector((state) => state.user);
  const { token } = useSelector((state) => state.auth);
  const { isLoading } = useSelector((state) => state.kidvids);

  const [likes, setLikes] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  const [comments, setComments] = useState([]);
  const [totalComments, setTotalComments] = useState(0);
  const [commentText, setCommentText] = useState("");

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
        addCommentOnKidVids({ payload, token })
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

    // Optimistic update using captured values
    setIsLiked(!previousIsLiked);
    setLikes(previousIsLiked ? Math.max(0, previousLikes - 1) : previousLikes + 1);

    try {
      const payload = {
        user_id: user?.id,
        video_id: video?.video_id,
      };

      const { statusCode } = await dispatch(
        likeUnlikeKidVids({ payload, token })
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
                moduletype: NOTIFICATION_MODULES.KID_VIDS,
                item_id: video?.video_id,
                title: t("newLike"),
                content: `${user?.name || user?.username || t("someone")} ${t("likedYourKidVids")}`,
              },
            }));
          }
        }
      } else {
        // Revert on unexpected response
        setIsLiked(previousIsLiked);
        setLikes(previousLikes);
      }
    } catch (error) {
      // Revert on error
      setIsLiked(previousIsLiked);
      setLikes(previousLikes);
    }
  };

  const getAllLikes = async () => {
    if (!video?.video_id) return;

    try {
      const data = await dispatch(
        getKidVidsLikes({ token, id: video.video_id })
      ).unwrap();

      setLikes(data?.likes || 0);

      const userHasLiked =
        Array.isArray(data?.allLikes) &&
        data.allLikes.some((like) => like.user_id === user?.id);

      setIsLiked(userHasLiked);
    } catch (error) {
      console.error("Error fetching likes:", error);
    }
  };

  const getAllComments = async () => {
    if (!video?.video_id) return;

    try {
      const data = await dispatch(
        getKidVidsComments({ token, id: video.video_id })
      ).unwrap();

      setTotalComments(data?.totalComments || 0);

      setComments(data?.comments);
    } catch (error) {
      console.error("Error fetching comments:", error);
    }
  };

  useEffect(() => {
    getAllLikes();
    getAllComments();
  }, [video?.video_id]);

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
      OnCopy={() => copyLink(video, NOTIFICATION_MODULES.KID_VIDS)}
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
