import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import * as Yup from "yup";

import AppInput from "../../components/form/AppInput";
import AppSelect from "../../components/form/AppSelect";
import Button from "../../components/form/Button";
import ErrorMessage from "../../components/form/ErrorMessage";
import Form from "../../components/form/Form";
import { Spinner } from "../../components/theme/Loader";
import AppTextArea from "../../components/form/AppTextArea";
import { FaPlusCircle } from "react-icons/fa";
import { Toast } from "../../components/theme/Toast";
import UploadTile from "../../components/ui/UploadTile";
import { uploadImage } from "../../utils/permanentMedia";
import {
  addCommentOnPicTour,
  addPicTour,
  getPicTourComments,
  getPicTourLikes,
  getPicTourSubCategoryByCategory,
  likeUnlikePicTour,
} from "../../app/features/pictours";
import { createNotification } from "../../app/features/notification";
import { NOTIFICATION_MODULES } from "../../app/features/user/global";

import { copyLink } from "../../utils/copyLink";
import ImagePreviewer from "../../components/previewers/ImagePreviewer";
import { useTranslation } from "../../utils/useTranslation";

export const AddPicTour = ({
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
  const { t } = useTranslation();

  // imageRef removed; UploadTile handles input internally

  const [subCategory, setSubCategory] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const handleAddPicTour = async (data, { resetForm }) => {
    setIsLoading(true);
    setModalLoading?.(true);
    try {
      // Pass the token explicitly — reads from the redux store, bypassing
      // the async rehydration race in getToken().
      const image = await uploadImage(data?.image, undefined, token);
      if (!image) throw new Error(t("failedToUploadImage"));

      const payload = { ...data, image };
      const { statusCode } = await dispatch(
        addPicTour({ token, payload })
      ).unwrap();

      if (statusCode === 201) {
        Toast("success", t("picTourUploadedSuccessfully"));
        setReload((prev) => !prev);

        // Fire global notification
        dispatch(createNotification({
          token,
          payload: {
            sender_id: user?.id,
            receiver_id: 0, // Broadcast
            is_all_user: true,
            type: 1,
            moduletype: NOTIFICATION_MODULES.PIC_TOURS,
            item_id: 0,
            title: t("newPicTourUploaded"),
            content: `${user?.name || user?.username || t("someone")} ${t("justUploadedPicTour")}`,
          },
        }));

        setAddModal(false);
        resetForm();
      }
    } catch (error) {
      console.error("Upload Error:", error);
      Toast("error", error?.message || t("errorUploadingPicTour"));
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
            getPicTourSubCategoryByCategory({ token, id: categoryId })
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
          pic_category: categoryId,
          sub_category: "",
          image: "",
          user_id: user?.id,
        }}
        validationSchema={Yup.object().shape({
          name: Yup.string().required(t("nameRequired")),
          description: Yup.string().required(t("descriptionRequired")),
          sub_category: Yup.string().required(t("subCategoryRequired")),
          image: Yup.mixed().required(t("imageRequired")),
        })}
        onSubmit={handleAddPicTour}
      >
        {({ handleSubmit, values, handleChange, setFieldValue }) => (
          <div className="flex-col-start gap-5">
            <div className="w-full flex gap-5 items-center justify-center">
              <UploadTile
                value={values.image}
                onFileSelect={(file) => setFieldValue("image", file)}
                accept="image/*"
                placeholder={t("uploadImage")}
                bgColor={bgColor}
                errorName="image"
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
export const EditPicTour = async () => { };
export const DeletePicTour = async () => { };

export const PicTourPreviewer = ({ image, isOpen, onClose, parentTopId }) => {
  const isShared = !!(image?.shared_post_id);
  const sharedDetails = image?.original_post || null;
  const effectiveImage = isShared ? sharedDetails : image;

  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.user);
  const { token } = useSelector((state) => state.auth);
  const { isLoading } = useSelector((state) => state.pictours);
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
      const tourId = image?.tour_id || parentTopId || image?.pic_tour_id || image?.id;
      const payload = {
        user_id: user?.id,
        pic_tours_id: tourId,
        comment: commentText,
      };

      setComments((prev) => [...prev, commentText]);

      const { statusCode } = await dispatch(
        addCommentOnPicTour({ payload, token })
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
    const tourId = image?.tour_id || parentTopId || image?.pic_tour_id || image?.id;
    if (!tourId) return;
    const previousIsLiked = isLiked;
    const previousLikes = likes;

    // Optimistic update
    setIsLiked(!previousIsLiked);
    setLikes(previousIsLiked ? Math.max(0, previousLikes - 1) : previousLikes + 1);

    try {
      const payload = {
        user_id: user?.id,
        pic_tour_id: tourId,
      };

      const { statusCode } = await dispatch(likeUnlikePicTour({ payload, token })).unwrap();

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
                moduletype: NOTIFICATION_MODULES.PIC_TOURS,
                item_id: tourId,
                title: t("newLike"),
                content: `${user?.name || user?.username || t("someone")} ${t("likedYourPicTour")}`,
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
      // Revert optimistic update on error
      setIsLiked(previousIsLiked);
      setLikes(previousLikes);
    }
  };

  const getAllLikes = async () => {
    const tourId = image?.tour_id || parentTopId || image?.pic_tour_id || image?.id;
    if (!tourId) return;

    try {
      const data = await dispatch(getPicTourLikes({ token, id: tourId })).unwrap();

      setLikes(data?.totalLikes || 0);

      const userHasLiked = Array.isArray(data?.AllLikes) && data.AllLikes.some((like) => like.user_id === user?.id);
      setIsLiked(userHasLiked);
    } catch (error) {
      console.error("Error fetching likes:", error);
    }
  };

  const getAllComments = async () => {
    const tourId = image?.tour_id || parentTopId || image?.pic_tour_id || image?.id;
    if (!tourId) return;

    try {
      const data = await dispatch(getPicTourComments({ token, id: tourId })).unwrap();

      setTotalComments(data?.totalComments || 0);
      setComments(data?.AllComments || data?.AllComents || []);
    } catch (error) {
      console.error("Error fetching comments:", error);
    }
  };

  // Fetch stats when modal opens or image changes (same as VideoMania pattern)
  useEffect(() => {
    getAllLikes();
    getAllComments();
  }, [image?.tour_id, image?.pic_tour_id, parentTopId]);

  return (
    <ImagePreviewer
      {...{
        image: image?.image,
        isOpen,
        onClose,
        likes,
        isLoading,
        isLiked,
        commentText,
        setCommentText,
        totalComments,
        title: image?.name,
        layoutStyle: "portrait",
      }}
      comments={comments}
      OnLike={handleLike}
      OnCopy={() => copyLink(effectiveImage, NOTIFICATION_MODULES.PIC_TOURS)}
      onComment={handleComment}
      description={effectiveImage?.description}
      userImage={effectiveImage?.user_image || effectiveImage?.userimage}
      userName={effectiveImage?.username}
      sharedFrom={sharedDetails}
    />
  );
};
