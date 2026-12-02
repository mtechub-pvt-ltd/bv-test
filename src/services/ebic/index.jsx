import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import * as Yup from "yup";
import data from "@emoji-mart/data";
import Picker from "@emoji-mart/react";
import AppInput from "../../components/form/AppInput";

import AppSelect from "../../components/form/AppSelect";
import Button from "../../components/form/Button";
import ErrorMessage from "../../components/form/ErrorMessage";
import Form from "../../components/form/Form";
import { Spinner } from "../../components/theme/Loader";
import AppTextArea from "../../components/form/AppTextArea";

import { Toast } from "../../components/theme/Toast";

import { copyLink } from "../../utils/copyLink";
import { useTranslation } from "../../utils/useTranslation";

import {
  addCommentOnEbic,
  getEbicComments,
  getEbicLikes,
  likeUnlikeEbic,
  addEbic,
  getEbicSubCategoryByCategory,
} from "../../app/features/ebic";
import { createNotification } from "../../app/features/notification";
import { NOTIFICATION_MODULES } from "../../app/features/user/global";
import ImagePreviewer from "../../components/previewers/ImagePreviewer";
import Modal from "../../components/modal/Modal";
import { FaPlusCircle, FaRegSmile } from "react-icons/fa";

export const AddEbic = ({ setAddModal, dispatch, setReload, categoryId, hideSubmitButton = false, setIsLoading: setModalLoading }) => {
  const { t } = useTranslation();
  const { user } = useSelector((state) => state.user);
  const { token } = useSelector((state) => state.auth);
  const { mode, borderColor, bgColor, textColor } = useSelector(
    (state) => state.theme
  );

  const [subCategory, setSubCategory] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isEmojiModalOpen, setIsEmojiModalOpen] = useState(false);

  const handleAddEbic = async (data, { resetForm }) => {
    setIsLoading(true);
    setModalLoading?.(true);
    try {
      const { statusCode } = await dispatch(
        addEbic({ token, payload: data })
      ).unwrap();

      if (statusCode === 201) {
        Toast("success", t("ebicUploadSuccess"));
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
              moduletype: NOTIFICATION_MODULES.GEBC,
              item_id: 0,
              title: t("newGEBCPost"),
              content: `${user?.name || user?.username || t("someone")} ${t("justPostedGEBC")}`,
            },
          })
        );

        setAddModal(false);
        resetForm();
      }
    } catch (error) {
      console.error("Upload Error:", error);
      Toast("error", error?.message || t("errorUploadingEbic"));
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
            getEbicSubCategoryByCategory({ token, id: categoryId })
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
          user_id: user?.id,
        }}
        validationSchema={Yup.object().shape({
          name: Yup.string().required(t("nameRequired")),
          description: Yup.string().required(t("descriptionRequired")),
          sub_category: Yup.string().required(t("subCategoryRequired")),
          image: Yup.mixed().required(t("imageRequired")),
        })}
        onSubmit={handleAddEbic}
      >
        {({ handleSubmit, values, handleChange, setFieldValue }) => (
          <div className="flex-col-center gap-5 w-full">
            <div className="w-full flex items-stretch gap-5">
              <div
                className={`relative flex-1 h-36`}
                onClick={() => setIsEmojiModalOpen(true)}
              >
                {!values.image ? (
                  <div className="relative h-full w-full bg-gray-50 border border-gray-200 rounded-lg flex flex-col items-center justify-center gap-3 text-gray-400 cursor-pointer">
                    <FaRegSmile size={30} />
                    <p>{t("selectEmoji")}</p>
                  </div>
                ) : (
                  <div className="relative h-full w-full bg-gray-50 border border-gray-200 rounded-lg overflow-hidden flex items-center justify-center">
                    <div className={`px-2 ${bgColor} rounded-full text-white absolute top-2 left-2`}>
                      {t("changeEmoji")}
                    </div>
                    <div className="text-6xl">{values.image}</div>
                  </div>
                )}

                <div className="absolute left-0 -bottom-5">
                  <ErrorMessage name="image" />
                </div>
              </div>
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
              <AppTextArea
                label={t("ebicDescription")}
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

            <Modal
              isOpen={isEmojiModalOpen}
              onClose={() => setIsEmojiModalOpen(false)}
              title={t("selectEmoji")}
            >
              <Picker
                data={data}
                onEmojiSelect={(emoji) => {
                  setFieldValue("image", emoji.native);
                  setIsEmojiModalOpen(false);
                }}
                perLine={window.screen.width > 768 ? 13 : 8}
                emojiSize={24}
                previewPosition="none"
                theme={`${mode === "dark" ? "dark" : "light"}`}
              />
            </Modal>
          </div>
        )}
      </Form>
    </>
  );
};

export const EbicPreviewer = ({ image, isOpen, onClose }) => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.user);
  const { token } = useSelector((state) => state.auth);
  const { isLoading } = useSelector((state) => state.ebic);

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
        GEBC_id: image?.gebc_id,
        comment: commentText,
      };

      setComments((prev) => [...prev, commentText]);

      const { statusCode } = await dispatch(
        addCommentOnEbic({ payload, token })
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
    if (!image?.gebc_id) return;

    const previousIsLiked = isLiked;
    const previousLikes = likes;

    // Optimistic update using captured values
    setIsLiked(!previousIsLiked);
    setLikes(previousIsLiked ? Math.max(0, previousLikes - 1) : previousLikes + 1);

    try {
      const payload = {
        user_id: user?.id,
        GEBC_id: image?.gebc_id,
      };

      const { statusCode } = await dispatch(
        likeUnlikeEbic({ payload, token })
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
                moduletype: NOTIFICATION_MODULES.GEBC,
                item_id: image?.gebc_id,
                title: t("newLike"),
                content: `${user?.name || user?.username || t("someone")} ${t("likedYourGEBCPost")}`,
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
    if (!image?.gebc_id) return;

    try {
      const data = await dispatch(
        getEbicLikes({ token, id: image?.gebc_id })
      ).unwrap();

      setLikes(data?.totalLikes || 0);

      const userHasLiked =
        Array.isArray(data?.AllLikes) &&
        data.AllLikes.some((like) => like.user_id === user?.id);

      setIsLiked(userHasLiked);
    } catch (error) {
      console.error("Error fetching likes:", error);
    }
  };

  const getAllComments = async () => {
    if (!image?.gebc_id) return;

    try {
      const data = await dispatch(
        getEbicComments({ token, id: image?.gebc_id })
      ).unwrap();

      setTotalComments(data?.totalComments || 0);

      setComments(data?.AllComments);
    } catch (error) {
      console.error("Error fetching comments:", error);
    }
  };

  useEffect(() => {
    getAllLikes();
    getAllComments();
  }, [image?.gebc_id]);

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
        isEmoji: !(
          typeof image?.image === "string" && /^(https?:)?\/\//.test(image.image)
        ),
      }}
      comments={comments}
      OnLike={handleLike}
      OnCopy={() => copyLink(image, NOTIFICATION_MODULES.EBIC)}
      onComment={handleComment}
      description={image?.description}
      userImage={image?.user_image || image?.userimage}
      userName={image?.username}
    />
  );
};
