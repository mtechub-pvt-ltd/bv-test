import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import * as Yup from "yup";
import { useTranslation } from "../../utils/useTranslation";

import AppSelect from "../../components/form/AppSelect";
import AppInput from "../../components/form/AppInput";
import Button from "../../components/form/Button";
import ErrorMessage from "../../components/form/ErrorMessage";
import Form from "../../components/form/Form";
import { Spinner } from "../../components/theme/Loader";
import AppTextArea from "../../components/form/AppTextArea";
import { buildModuleVideoMediaPayload } from "../../utils/common/buildMediaPayload";
import { resolveModuleMedia } from "../../utils/common/resolveModuleMedia";

import { FaPlusCircle } from "react-icons/fa";
import UploadTile from "../../components/ui/UploadTile";
import { Toast } from "../../components/theme/Toast";

import { copyLink } from "../../utils/copyLink";

import {
  addCommentOnQafi,
  addQafi,
  getQafiComments,
  getQafiLikes,
  getQafiSubCategoryByCategory,
  likeUnlikeQafi,
} from "../../app/features/qafi";
import { createNotification } from "../../app/features/notification";
import { NOTIFICATION_MODULES } from "../../app/features/user/global";
import ImagePreviewer from "../../components/previewers/ImagePreviewer";
import ModulePreviewer from "../../components/ui/ModulePreviewer";

export const AddQafi = ({ setAddModal, dispatch, setReload, categoryId, hideSubmitButton = false, setIsLoading: setModalLoading }) => {
  const { user } = useSelector((state) => state.user);
  const { token } = useSelector((state) => state.auth);
  const { textColor, borderColor, bgColor } = useSelector(
    (state) => state.theme
  );
  const { t } = useTranslation();

  // imageRef removed; UploadTile handles input internally

  const [subCategory, setSubCategory] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const handleAddQafi = async (data, { resetForm }) => {
    setIsLoading(true);
    setModalLoading?.(true);
    try {
      const mediaFile = data?.image instanceof File ? data.image : null;
      const mediaFields = mediaFile
        ? await buildModuleVideoMediaPayload(mediaFile, data?.thumbnail, t, token)
        : { type: "image", image: "", video: "", thumbnail: "" };
      const { image: _file, thumbnail: _thumb, video: _v, ...rest } = data;
      const payload = { ...rest, ...mediaFields };
      const { statusCode } = await dispatch(
        addQafi({ token, payload })
      ).unwrap();

      if (statusCode === 201) {
        Toast("success", t("qafiUploadSuccess"));
        setReload((prev) => !prev);

        // Fire global notification
        dispatch(createNotification({
          token,
          payload: {
            sender_id: user?.id,
            receiver_id: 0, // Broadcast
            is_all_user: true,
            type: 1,
            moduletype: NOTIFICATION_MODULES.QAFI,
            item_id: 0,
            title: t("newQafipost"),
            content: `${user?.name || user?.username || t("someone")} ${t("justPostedQafi")}`,
          },
        }));

        setAddModal(false);
        resetForm();
      }
    } catch (error) {
      console.error("Upload Error:", error);
      Toast("error", error?.message || t("errorUploadingQafi"));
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
            getQafiSubCategoryByCategory({ token, id: categoryId })
          ).unwrap();

          setSubCategory(AllCategories || []);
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
          category: categoryId,
          sub_category: "",
          image: "",
          thumbnail: "",
          user_id: user?.id,
        }}
        validationSchema={Yup.object().shape({
          name: Yup.string().required(t("nameRequired")),
          description: Yup.string().required(t("descriptionRequired")),
          sub_category: Yup.string().required(t("subCategoryRequired")),
          // image/video optional for Q&A posts
        })}
        onSubmit={handleAddQafi}
      >
        {({ handleSubmit, values, handleChange, setFieldValue }) => (
          <div className="flex-col-start gap-5">
            <div className="w-full flex items-stretch gap-5 flex-wrap">
              <UploadTile
                value={values.image}
                onFileSelect={(file) => {
                  if (!file) {
                    setFieldValue("image", "");
                    setFieldValue("thumbnail", "");
                    return;
                  }
                  const isVideo = file.type && file.type.startsWith("video");
                  setFieldValue("image", file);
                  if (!isVideo) setFieldValue("thumbnail", "");
                }}
                accept="image/*,video/*"
                placeholder={t("uploadImageVideo")}
                bgColor={bgColor}
              />

              {values.image instanceof File && values.image.type.startsWith("video") && (
                <UploadTile
                  value={values.thumbnail}
                  onFileSelect={(file) => setFieldValue("thumbnail", file)}
                  accept="image/*"
                  placeholder={t("videoThumbnail")}
                  bgColor={bgColor}
                  errorName="thumbnail"
                />
              )}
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
              {" "}
              <AppTextArea
                label={t("qafiDescription")}
                name="description"
                value={values.description}
                onChange={handleChange}
              />
              <ErrorMessage name="description" />
            </div>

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

export const QafiPreviewer = ({ image, isOpen, onClose }) => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.user);
  const { token } = useSelector((state) => state.auth);
  const { isLoading } = useSelector((state) => state.qafi);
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
      const payload = {
        user_id: user?.id,
        QAFI_id: image?.qafi_id,
        comment: commentText,
      };

      setComments((prev) => [...prev, commentText]);

      const { statusCode } = await dispatch(
        addCommentOnQafi({ payload, token })
      ).unwrap();

      if (statusCode === 201) {
        setCommentText("");
        await getAllComments();
        // Fire notification
        const receiverId = image?.user_id || image?.userid;
      } else {
        setComments(previousComments);
      }
    } catch (error) {
      setComments(previousComments);
    }
  };

  const handleLike = async () => {
    if (!image?.qafi_id) return;

    const previousIsLiked = isLiked;
    const previousLikes = likes;

    // Optimistic update using captured values
    setIsLiked(!previousIsLiked);
    setLikes(previousIsLiked ? Math.max(0, previousLikes - 1) : previousLikes + 1);

    try {
      const payload = {
        user_id: user?.id,
        QAFI_id: image?.qafi_id,
      };

      const { statusCode } = await dispatch(
        likeUnlikeQafi({ payload, token })
      ).unwrap();

      if (statusCode === 201) {
        await getAllLikes();
        // Fire notification only when it was a new like (not an unlike)
        if (!previousIsLiked) {
          const receiverId = image?.user_id || image?.userid;
          if (receiverId && receiverId !== user?.id) {
            dispatch(createNotification({
              token,
              payload: {
                sender_id: user?.id,
                receiver_id: receiverId,
                type: 1,
                moduletype: NOTIFICATION_MODULES.QAFI,
                item_id: image?.qafi_id,
                title: t("newLike"),
                content: `${user?.name || user?.username || t("someone")} ${t("likedYourQafi")}`,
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
      console.error(t("errorFetchingLikes"), error);
      // Revert on error
      setIsLiked(previousIsLiked);
      setLikes(previousLikes);
    }
  };

  const getAllLikes = async () => {
    if (!image?.qafi_id) return;

    try {
      const data = await dispatch(
        getQafiLikes({ token, id: image?.qafi_id })
      ).unwrap();

      setLikes(data?.totalLikes || 0);

      const userHasLiked =
        Array.isArray(data?.AllLikes) &&
        data.AllLikes.some((like) => like.user_id === user?.id);
      setIsLiked(userHasLiked);
    } catch (error) {
      console.error(t("errorFetchingLikes"), error);
    }
  };

  const getAllComments = async () => {
    if (!image?.qafi_id) return;

    try {
      const data = await dispatch(
        getQafiComments({ token, id: image?.qafi_id })
      ).unwrap();

      setTotalComments(data?.totalComments || 0);
      setComments(data?.AllComments);
    } catch (error) {
      console.error(t("errorFetchingComments"), error);
    }
  };

  useEffect(() => {
    getAllLikes();
    getAllComments();
  }, [image?.qafi_id]);

  const resolved = resolveModuleMedia(image);

  return (
    <ModulePreviewer
      media={resolved.mediaType === "video" ? resolved.media : resolved.image}
      mediaType={resolved.mediaType}
      isOpen={isOpen}
      onClose={onClose}
      likes={likes}
      comments={comments}
      commentText={commentText}
      setCommentText={setCommentText}
      totalComments={totalComments}
      OnLike={handleLike}
      OnCopy={() => copyLink(effectiveImage, NOTIFICATION_MODULES.QAFI)}
      isLoading={isLoading}
      isLiked={isLiked}
      onComment={handleComment}
      description={image?.description}
      userImage={image?.user_image || image?.userimage}
      userName={image?.username}
      title={image?.title || image?.name}
    />
  );
};
