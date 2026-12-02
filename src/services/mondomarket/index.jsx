import { FaLocationDot, FaShare } from "react-icons/fa6";
import ProfileCard from "../../components/card/ProfileCard";
import { useDispatch, useSelector } from "react-redux";
import * as Yup from "yup";

import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, A11y, Autoplay, Pagination } from "swiper/modules";

import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";

import Modal from "../../components/modal/Modal";
import ShareModal from "../../components/modal/ShareModal";
import { Toast } from "../../components/theme/Toast";
import {
  addMondoMarketItem,
  updateMondoMarketItem,
  bookMarkItem,
  checkAlert,
  getMondoMarketCategories,
  getMondoMarketSubCategories,
  removeBookMarkItem,
  sendOffer,
  toggleAlert,
  addComment,
  getComments,
} from "../../app/features/mondomarket";
import { createNotification } from "../../app/features/notification";
import { NOTIFICATION_MODULES } from "../../app/features/user/global";
import { useEffect, useMemo, useRef, useState } from "react";
import AppInput from "../../components/form/AppInput";
import Button from "../../components/form/Button";
import { Spinner } from "../../components/theme/Loader";
import Form from "../../components/form/Form";
import { FaPlusCircle } from "react-icons/fa";
import ErrorMessage from "../../components/form/ErrorMessage";
import AppSelect from "../../components/form/AppSelect";
import AppTextArea from "../../components/form/AppTextArea";
import { uploadImage } from "../../utils/permanentMedia";
import Previewer from "../../components/modal/Previewer";
import UploadTile from "../../components/ui/UploadTile";
import CommentList from "../../components/ui/CommentList";
import EmojiInput from "../../components/ui/EmojiInput";
import { IoIosSend } from "react-icons/io";
import {
  IoBookmarkOutline,
  IoBookmark,
  IoClose,
  IoNotificationsOutline,
} from "react-icons/io5";
import { MdOutlineNotificationsActive } from "react-icons/md";
import { useTranslation } from "../../utils/useTranslation";
import CountrySelect from "../../components/form/CountrySelect";
import SearchableSelect from "../../components/form/SearchableSelect";
import { countryOptions, getFlagUrl } from "../../utils/countries";
import { getCityOptions, getStateCodeByName, getStateName, getStateOptions } from "../../utils/location";
import { buildMondoLocationPayload, formatMondoLocationLine } from "../../utils/mondoLocation";
import { formatMondoPrice } from "../../utils/formatMondoPrice";
import socketService from "../socketService";

const MondoItemLocationFields = ({ values, handleChange, setFieldValue, t }) => {
  const [stateOptions, setStateOptions] = useState([]);
  const [cityOptions, setCityOptions] = useState([]);

  useEffect(() => {
    let active = true;
    if (!values.country) {
      setStateOptions([]);
      return;
    }
    getStateOptions(values.country)
      .then((opts) => {
        if (active) setStateOptions(opts);
      })
      .catch(() => {
        if (active) setStateOptions([]);
      });
    return () => {
      active = false;
    };
  }, [values.country]);

  useEffect(() => {
    let active = true;
    if (!values.country) {
      setCityOptions([]);
      return;
    }
    getCityOptions(values.country, values.state)
      .then((opts) => {
        if (active) setCityOptions(opts);
      })
      .catch(() => {
        if (active) setCityOptions([]);
      });
    return () => {
      active = false;
    };
  }, [values.country, values.state]);

  const hasStateOptions = stateOptions.length > 0;
  const hasCityOptions = cityOptions.length > 0;

  return (
    <>
      <div className="input-container">
        <CountrySelect
          label={t("country") || "Country"}
          name="country"
          value={values.country}
          onChange={(e) => {
            setFieldValue("country", e.target.value);
            setFieldValue("state", "");
            setFieldValue("city", "");
          }}
          placeholder={t("selectCountry") || "Select Country"}
          flatList
        />
        <ErrorMessage name="country" />
      </div>

      <div className="input-container">
        {hasStateOptions ? (
          <SearchableSelect
            label={t("stateProvinceRegion")}
            name="state"
            value={values.state}
            options={stateOptions}
            disabled={!values.country}
            placeholder={values.country ? `${t("select")} ${t("stateProvinceRegion")}` : t("selectCountry")}
            searchPlaceholder={t("search") || "Search..."}
            onChange={(e) => {
              setFieldValue("state", e.target.value);
              setFieldValue("city", "");
            }}
          />
        ) : (
          <AppInput
            label={t("stateProvinceRegion")}
            name="state"
            value={values.state}
            onChange={handleChange}
            disabled={!values.country}
            placeholder={values.country ? t("stateProvinceRegion") : t("selectCountry")}
          />
        )}
        <ErrorMessage name="state" />
      </div>

      <div className="input-container">
        {hasCityOptions ? (
          <SearchableSelect
            label={t("city")}
            name="city"
            value={values.city}
            options={cityOptions}
            disabled={!values.country || (hasStateOptions && !values.state)}
            placeholder={
              !values.country
                ? t("selectCountry")
                : hasStateOptions && !values.state
                  ? `${t("select")} ${t("stateProvinceRegion")}`
                  : `${t("select")} ${t("city")}`
            }
            searchPlaceholder={t("search") || "Search..."}
            onChange={(e) => setFieldValue("city", e.target.value)}
          />
        ) : (
          <AppInput
            label={t("city")}
            name="city"
            value={values.city}
            onChange={handleChange}
            disabled={!values.country || (hasStateOptions && !values.state)}
            placeholder={
              !values.country
                ? t("selectCountry")
                : hasStateOptions && !values.state
                  ? t("stateProvinceRegion")
                  : t("city")
            }
          />
        )}
        <ErrorMessage name="city" />
      </div>
    </>
  );
};

export const AddMondoItem = ({ setAddModal, dispatch, setReload, categoryId, hideSubmitButton = false, setIsLoading: setModalLoading }) => {
  const { t } = useTranslation();
  const { user } = useSelector((state) => state.user);
  const { token } = useSelector((state) => state.auth);
  const { borderColor } = useSelector((state) => state.theme);

  const conditions = [
    { id: "new", name: t("new") },
    { id: "used_Like_new", name: t("usedLikeNew") },
    { id: "used_Good", name: t("usedGood") },
    { id: "used_Fair", name: t("usedFair") },
  ];

  // Removed hardcoded countryOptions

  const imageRef = useRef(null);

  const [categories, setCategories] = useState([]);
  const [isCatLoading, setIsCatLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [images, setImages] = useState([]);

  const handleAddMondoItem = async (data, { resetForm }) => {
    setIsLoading(true);
    setModalLoading?.(true);
    try {
      if (!images || images.length < 1) {
        Toast("error", t("pleaseUploadOneImage"));
        setIsLoading(false);
        return;
      }

      const uploadedImages = await Promise.all(
        images.map((image) => uploadImage(image, undefined, token))
      );

      let stateName = data.state;
      if (data.country && data.state) {
        try {
          const resolved = await getStateName(data.country, data.state);
          if (resolved) stateName = resolved;
        } catch (e) {}
      }
      const locationFields = buildMondoLocationPayload({ ...data, state: stateName });

      const payload = {
        ...data,
        paid_status: true,
        images: uploadedImages,
        ...locationFields,
      };
      const { statusCode } = await dispatch(
        addMondoMarketItem({ token, payload })
      ).unwrap();

      if (statusCode === 201) {
        Toast("success", t("itemAddedSuccessfully"));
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
              moduletype: NOTIFICATION_MODULES.MONDO_MARKET,
              item_id: 0,
              title: t("newItemInMondoMarket"),
              content: `${user?.name || user?.username || t("someone")} ${t("justAddedItemInMondo")}`,
            },
          })
        );

        setAddModal(false);
        resetForm();
      }
    } catch (error) {
      console.error("Upload Error:", error);
      Toast("error", error?.message || t("errorUploadingItem"));
    } finally {
      setIsLoading(false);
      setModalLoading?.(false);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      // Fetch subcategories (Asia, Africa etc.) for the Category dropdown
      if (categoryId) {
        setIsCatLoading(true);
        try {
          const subRes = await dispatch(
            getMondoMarketSubCategories({ token, categoryId })
          ).unwrap();
          setCategories(subRes?.data || []);
        } catch (err) {
          console.error("Error fetching subcategories:", err);
          setCategories([]);
        } finally {
          setIsCatLoading(false);
        }
      } else {
        // clear categories if no categoryId provided
        setCategories([]);
      }
    };
    fetchData();
  }, [dispatch, token, categoryId]);

  // keep the main category id in the form as `item_category`
  useEffect(() => {
    // nothing to do here other than ensure parent-provided categoryId is used
  }, [categoryId]);

  return (
    <>
      <Form
        initialValues={{
          user_id: user?.id,
          // main category id (provided by parent)
          item_category: categoryId || "",
          // selected subcategory id
          sub_category: "",
          title: "",
          description: "",
          price: "",
          condition: "",
          country: "",
          state: "",
          city: "",
          images: [],
        }}
        validationSchema={Yup.object().shape({
          // item_category will contain the main category id; keep requirement
          item_category: Yup.string().required(t("itemCategoryRequired")),
          // require a subcategory selection
          sub_category: Yup.string().required(t("subCategoryRequired")),
          title: Yup.string().required(t("titleRequired")),
          description: Yup.string().required(t("descriptionRequired")),
          price: Yup.number()
            .required(t("priceRequired"))
            .min(0, t("priceMin")),
          condition: Yup.string().required(t("conditionRequired")),
          country: Yup.string().required(t("countryRequired") || "Country is required"),
          state: Yup.string().required(t("stateRequired")),
          city: Yup.string().required(t("cityRequired")),
          images: Yup.array().min(1, t("pleaseUploadOneImage")),
        })}
        onSubmit={handleAddMondoItem}
      >
        {({ handleSubmit, values, handleChange, setFieldValue }) => (
          <div className="flex-col-start gap-5">
            <div className="w-full flex flex-wrap items-stretch gap-5">
              {images.map((image, index) => (
                <div key={index} className={`flex-1 min-w-[160px] relative ${borderColor}`}>
                  <div className="h-36 w-full rounded-lg overflow-hidden border border-gray-200">
                    <img
                      src={URL.createObjectURL(image)}
                      alt={t("preview")}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <button
                    className="flex bg-red-500 h-5 justify-center p-1 rounded-full text-white w-5 absolute items-center right-0 top-0"
                    onClick={() => {
                      const next = images.filter((_, i) => i !== index);
                      setImages(next);
                      setFieldValue("images", next);
                    }}
                  >
                    X
                  </button>
                </div>
              ))}
              {images.length < 10 && (
                <div className="w-full">
                  <UploadTile
                    className="w-full"
                    fullWidth={true}
                    multiple
                    // don't show duplicate preview: let thumbnails (images.map) show selected images;
                    // keep the UploadTile interactive so user can add more images but show placeholder when at least one image exists
                    value={images.length > 0 ? null : images}
                    accept="image/*"
                    onFileSelect={(files) => {
                      const nextFiles = Array.isArray(files) ? files : [files];
                      const next = [...images, ...nextFiles].slice(0, 10);
                      setImages(next);
                      setFieldValue("images", next);
                    }}
                    placeholder={t("uploadImage")}
                  />
                </div>
              )}
              <div className="w-full mt-1">
                <ErrorMessage name="images" />
              </div>
            </div>

            <div className="input-container">
              <AppInput
                label={t("title")}
                name="title"
                value={values.title}
                onChange={handleChange}
              />
              <ErrorMessage name="title" />
            </div>

            {/* Main category is passed from parent as `categoryId` and stored in `item_category`.
                Show a non-editable display of the main category and provide a subcategory select. */}
            <div className="input-container">
              <AppSelect
                label={t("subCategory", "Sub Category")}
                name="sub_category"
                value={values.sub_category}
                onChange={handleChange}
                options={categories}
                placeholder={t("selectSubCategory")}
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

            <div className="input-container">
              <AppInput
                label={t("price")}
                name="price"
                type="number"
                value={values.price}
                onChange={handleChange}
              />
              <ErrorMessage name="price" />
            </div>

            <div className="input-container">
              <AppSelect
                label={t("condition")}
                name="condition"
                value={values.condition}
                onChange={handleChange}
                options={conditions}
              />
              <ErrorMessage name="condition" />
            </div>

            <MondoItemLocationFields
              values={values}
              handleChange={handleChange}
              setFieldValue={setFieldValue}
              t={t}
            />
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

export const EditMondoItem = ({
  item,
  setEditModal,
  dispatch,
  setReload,
  categoryId,
  hideSubmitButton = false,
  setIsLoading: setModalLoading,
}) => {
  const { t } = useTranslation();
  const { user } = useSelector((state) => state.user);
  const { token } = useSelector((state) => state.auth);
  const { borderColor } = useSelector((state) => state.theme);

  const conditions = [
    { id: "new", name: t("new") },
    { id: "used_Like_new", name: t("usedLikeNew") },
    { id: "used_Good", name: t("usedGood") },
    { id: "used_Fair", name: t("usedFair") },
  ];

  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [images, setImages] = useState(() =>
    (item?.images || []).map((img) => img?.image || img?.url).filter(Boolean)
  );

  const handleUpdateMondoItem = async (data, { resetForm }) => {
    setIsLoading(true);
    setModalLoading?.(true);
    try {
      if (!images || images.length < 1) {
        Toast("error", t("pleaseUploadOneImage"));
        setIsLoading(false);
        return;
      }

      const imageUrls = await Promise.all(
        images.map(async (image) => {
          if (typeof image === "string") return image;
          return uploadImage(image, undefined, token);
        })
      );

      let stateName = data.state;
      if (data.country && data.state) {
        try {
          const resolved = await getStateName(data.country, data.state);
          if (resolved) stateName = resolved;
        } catch (e) {}
      }
      const locationFields = buildMondoLocationPayload({ ...data, state: stateName }, item);
      const payload = {
        item_id: item?.id,
        user_id: user?.id,
        item_category: data.item_category || item?.item_category || categoryId,
        sub_category: data.sub_category || item?.sub_category_id || item?.sub_category,
        title: data.title,
        description: data.description,
        price: data.price,
        condition: data.condition,
        paid_status: item?.paid_status ?? true,
        newImages: imageUrls,
        ...locationFields,
      };

      const { statusCode } = await dispatch(
        updateMondoMarketItem({ token, payload })
      ).unwrap();

      if (statusCode === 200) {
        Toast("success", t("itemUpdatedSuccessfully", "Item updated successfully"));
        setReload((prev) => !prev);
        setEditModal(false);
        resetForm();
      }
    } catch (error) {
      console.error("Update Error:", error);
      Toast("error", error?.message || t("errorUpdatingItem", "Error updating item"));
    } finally {
      setIsLoading(false);
      setModalLoading?.(false);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      const mainCategoryId = categoryId || item?.item_category;
      if (!mainCategoryId) {
        setCategories([]);
        return;
      }
      try {
        const subRes = await dispatch(
          getMondoMarketSubCategories({ token, categoryId: mainCategoryId })
        ).unwrap();
        setCategories(subRes?.data || []);
      } catch (err) {
        console.error("Error fetching subcategories:", err);
        setCategories([]);
      }
    };
    fetchData();
  }, [dispatch, token, categoryId, item?.item_category]);

  const countryCode = item?.country_code || "";
  const [initialState, setInitialState] = useState(item?.state || "");

  useEffect(() => {
    let active = true;
    if (countryCode && item?.state) {
      getStateCodeByName(countryCode, item.state)
        .then((code) => {
          if (active && code) setInitialState(code);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [countryCode, item?.state]);

  return (
    <Form
      enableReinitialize={true}
      initialValues={{
        user_id: user?.id,
        item_category: categoryId || item?.item_category || "",
        sub_category: item?.sub_category_id || item?.sub_category || "",
        title: item?.title || "",
        description: item?.description || "",
        price: item?.price ?? "",
        condition: item?.condition || "",
        country: countryCode,
        state: initialState,
        city: item?.city || item?.location || "",
        images: images,
      }}
      validationSchema={Yup.object().shape({
        item_category: Yup.string().required(t("itemCategoryRequired")),
        sub_category: Yup.string().required(t("subCategoryRequired")),
        title: Yup.string().required(t("titleRequired")),
        description: Yup.string().required(t("descriptionRequired")),
        price: Yup.number().required(t("priceRequired")).min(0, t("priceMin")),
        condition: Yup.string().required(t("conditionRequired")),
        country: Yup.string().required(t("countryRequired") || "Country is required"),
        state: Yup.string().required(t("stateRequired")),
        city: Yup.string().required(t("cityRequired")),
        images: Yup.array().min(1, t("pleaseUploadOneImage")),
      })}
      onSubmit={handleUpdateMondoItem}
    >
      {({ handleSubmit, values, handleChange, setFieldValue }) => (
        <div className="flex-col-start gap-5">
          <div className="w-full flex flex-wrap items-stretch gap-5">
            {images.map((image, index) => (
              <div key={index} className={`flex-1 min-w-[160px] relative ${borderColor}`}>
                <div className="h-36 w-full rounded-lg overflow-hidden border border-gray-200">
                  <img
                    src={typeof image === "string" ? image : URL.createObjectURL(image)}
                    alt={t("preview")}
                    className="h-full w-full object-cover"
                  />
                </div>
                <button
                  type="button"
                  className="flex bg-red-500 h-5 justify-center p-1 rounded-full text-white w-5 absolute items-center right-0 top-0"
                  onClick={() => {
                    const next = images.filter((_, i) => i !== index);
                    setImages(next);
                    setFieldValue("images", next);
                  }}
                >
                  X
                </button>
              </div>
            ))}
            {images.length < 10 && (
              <div className="w-full">
                <UploadTile
                  className="w-full"
                  fullWidth={true}
                  multiple
                  value={images.length > 0 ? null : images}
                  accept="image/*"
                  onFileSelect={(files) => {
                    const nextFiles = Array.isArray(files) ? files : [files];
                    const next = [...images, ...nextFiles].slice(0, 10);
                    setImages(next);
                    setFieldValue("images", next);
                  }}
                  placeholder={t("uploadImage")}
                />
              </div>
            )}
            <div className="w-full mt-1">
              <ErrorMessage name="images" />
            </div>
          </div>

          <div className="input-container">
            <AppInput label={t("title")} name="title" value={values.title} onChange={handleChange} />
            <ErrorMessage name="title" />
          </div>

          <div className="input-container">
            <AppSelect
              label={t("subCategory", "Sub Category")}
              name="sub_category"
              value={values.sub_category}
              onChange={handleChange}
              options={categories}
              placeholder={t("selectSubCategory")}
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

          <div className="input-container">
            <AppInput
              label={t("price")}
              name="price"
              type="number"
              value={values.price}
              onChange={handleChange}
            />
            <ErrorMessage name="price" />
          </div>

          <div className="input-container">
            <AppSelect
              label={t("condition")}
              name="condition"
              value={values.condition}
              onChange={handleChange}
              options={conditions}
            />
            <ErrorMessage name="condition" />
          </div>

          <MondoItemLocationFields
            values={values}
            handleChange={handleChange}
            setFieldValue={setFieldValue}
            t={t}
          />

          {!hideSubmitButton && (
            <div className="btn-container">
              <Button
                title={t("update")}
                width={false}
                onClick={handleSubmit}
                isLoading={isLoading}
              />
            </div>
          )}
        </div>
      )}
    </Form>
  );
};

export const MondoDetailsViewer = ({ mondo, isOpen, onClose, token }) => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { textColor, bgColor } = useSelector((state) => state.theme);
  const { isLoading } = useSelector((state) => state.mondomarket);
  const { user } = useSelector((state) => state.user);

  const isShared = !!(mondo?.shared_post_id);
  const sharedDetails = mondo?.original_post || null;
  const effectiveMondo = (isShared && sharedDetails) ? sharedDetails : mondo;

  const [offerModal, setOfferModal] = useState(false);
  const [amount, setAmount] = useState("");
  const [alertSetteled, setAlertSetteled] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [showShareModal, setShowShareModal] = useState(false);

  const handleAddComment = async () => {
    if (!newComment.trim()) {
      Toast("error", t("pleaseEnterComment"));
      return;
    }
    try {
      const payload = {
        item_id: mondo?.id,
        user_id: user?.id,
        comment: newComment,
      };

      const { statusCode, message, comment } = await dispatch(
        addComment({ token, payload })
      ).unwrap();

      if (statusCode === 201) {
        Toast("success", message);
        setComments((prev) => [...prev, comment]);
        setNewComment("");

        // Fire notification
        const receiverId = mondo?.user_id || mondo?.userid;
      }
    } catch (error) {
      Toast("error", error?.message || t("errorAddingComment"));
      console.error(error);
    }
  };

  const fetchComments = async () => {
    try {
      const payload = { item_id: mondo?.id };
      const { comments } = await dispatch(
        getComments({ token, payload })
      ).unwrap();
      setComments(comments);
    } catch (error) {
      console.error("Error fetching comments:", error);
    }
  };

  const handleBookmarkItem = async () => {
    if (!token) {
      Toast("error", t("loginToSave") || "Please login to save items");
      return;
    }
    try {
      const payload = {
        item_id: mondo?.id,
        user_id: user?.id,
      };

      const { statusCode, message } = await dispatch(
        bookMarkItem({
          token,
          payload,
        })
      ).unwrap();

      if (statusCode === 201) {
        Toast("success", message);
        setIsBookmarked(true);
      }
    } catch (error) {
      Toast("error", error?.message || t("errorDuringSaving"));
      console.error(error);
    }
  };

  const handleRemoveBookmarkItem = async () => {
    if (!token) {
      Toast("error", t("loginToSave") || "Please login to save items");
      return;
    }
    try {
      const payload = {
        item_id: mondo?.id,
        user_id: user?.id,
      };

      const { statusCode, message } = await dispatch(
        removeBookMarkItem({
          token,
          payload,
        })
      ).unwrap();

      if (statusCode === 201) {
        Toast("success", message);
        setIsBookmarked(false);
      }
    } catch (error) {
      Toast("error", error?.message || t("errorDuringBookmarking"));
      console.error(error);
    }
  };

  const handleSendOffer = async () => {
    if (!amount) {
      Toast("error", t("pleaseEnterAmount"));
      return;
    }
    try {
      const payload = {
        item_id: mondo?.id,
        price: amount,
        sender_id: user?.id,
      };

      const { statusCode, message, data: offerData } = await dispatch(
        sendOffer({ token, payload })
      ).unwrap();

      if (statusCode === 201) {
        Toast("success", message);
        setOfferModal(false);
        setAmount("");

        // Use offer API response as the source of truth for receiver/item metadata.
        const receiverId =
          offerData?.receiver_id ||
          offerData?.user_id ||
          effectiveMondo?.user_id ||
          effectiveMondo?.userid ||
          mondo?.user_id ||
          mondo?.userid;
        const offerPrice = offerData?.offer_price ?? amount;
        const itemTitle = offerData?.item_title || offerData?.title || effectiveMondo?.title || effectiveMondo?.name || "item";
        const itemId = offerData?.item_id || mondo?.id;

        if (receiverId && String(receiverId) !== String(user?.id)) {
          const offerItemPayload = {
            item_id: itemId,
            title: itemTitle,
            price: String(offerPrice),
            image:
              offerData?.item_image ||
              offerData?.image ||
              effectiveMondo?.images?.[0]?.image ||
              effectiveMondo?.images?.[0]?.url ||
              "",
          };
          // Use existing chat message event for realtime offer message.
          socketService.connect(user?.id);
          // Ensure chat room is prepared before sending message.
          socketService.emit("join_room", { otherUserId: receiverId });
          setTimeout(() => {
            const socketPayload = {
              receiverId: Number(receiverId),
              content: "I can offer this item",
              messageType: "text",
              offerItem: offerItemPayload,
              // Keep snake_case variant for backend compatibility if parser expects DB-style keys.
              offer_item: offerItemPayload,
              fileUrl: "",
              fileType: "",
            };
            socketService.emit("send_message", socketPayload);
          }, 1200);

          dispatch(createNotification({
            token,
            payload: {
              sender_id: user?.id,
              receiver_id: receiverId,
              type: 1,
              moduletype: NOTIFICATION_MODULES.MONDO_MARKET,
              item_id: itemId,
              title: t("newOffer"),
              content: `${user?.name || user?.username || t("someone")} ${t("sentOfferOnYourItem")}`,
            },
          }));
        }
      }
    } catch (error) {
      Toast("error", error?.message);
      console.error(error);
    }
  };

  const handleToggleAlert = async () => {
    try {
      const payload = {
        user_id: user?.id,
        category_id: mondo?.item_category,
      };

      const { statusCode, message } = await dispatch(
        toggleAlert({ token, payload })
      ).unwrap();

      if (statusCode === 201) {
        Toast("success", message);
        // Optimistically update UI then re-check server state
        setAlertSetteled((prev) => !prev);
        checkAlertStatus();
      }
    } catch (error) {
      Toast("error", error?.message);
      console.error(error);
    }
  };

  const checkAlertStatus = async () => {
    if (!mondo?.item_category || !user?.id) return; // Add this check
    const payload = {
      user_id: user?.id,
      category_id: mondo?.item_category,
    };

    const { alert } = await dispatch(checkAlert({ token, payload })).unwrap();

    if (alert) {
      setAlertSetteled(true);
    } else {
      setAlertSetteled(false);
    }
  };

  useEffect(() => {
    checkAlertStatus();
  }, [dispatch, token, mondo?.item_category, user?.id]);

  useEffect(() => {
    if (mondo?.id) {
      fetchComments();
    }
  }, [mondo?.id]);

  // initialize bookmark state from mondo object if available
  useEffect(() => {
    if (!mondo) return;
    const bookmarkedFlag = Boolean(
      mondo?.is_saved || mondo?.is_saved_by_user || mondo?.saved || mondo?.saved_by
    );
    setIsBookmarked(bookmarkedFlag);
  }, [mondo]);

  return (
    <>
      <Previewer isOpen={isOpen} onClose={onClose}>
        <div className="mondo-container relative">
          <IoClose
            className="h-7 w-7 cursor-pointer hover:text-red-500 absolute top-5 right-3 bg-white dark:bg-dark_bg_4 rounded-full p-1 md:bg-transparent md:p-0 z-10"
            onClick={onClose}
          />
          <div className="grid grid-cols-1 md:grid-cols-2 px-3">
            <div className="image-col w-full pt-10 relative">
              {effectiveMondo?.images?.length > 0 && (
                <div className="absolute top-12 right-6 z-10 rounded-full bg-black/60 px-3 py-1 text-xs font-medium text-white">
                  {effectiveMondo.images.length}{" "}
                  {effectiveMondo.images.length === 1 ? t("itemImageCount") : t("itemImagesCount")}
                </div>
              )}
              <Swiper
                spaceBetween={12}
                slidesPerView={1}
                speed={1500}
                loop={true}
                navigation={true}
                pagination={{
                  clickable: true,
                }}
                modules={[Navigation, A11y, Autoplay, Pagination]}
                className="h-full w-full px-3"
              >
                {effectiveMondo?.images?.length > 0 ? (
                  effectiveMondo.images.map((image, index) => (
                    <SwiperSlide key={index}>
                      <img
                        src={image?.image || image?.url}
                        alt={`${effectiveMondo?.title} ${index + 1}`}
                        className="h-full w-full object-contain"
                        style={{ imageRendering: "-webkit-optimize-contrast" }}
                      />
                    </SwiperSlide>
                  ))
                ) : (
                  <p className="text-center text-gray-500">
                    {t("noImagesAvailable")}
                  </p>
                )}
              </Swiper>
            </div>

            <div className="flex-col-start gap-3 pt-10 px-3">
              <div className="flex-between-center">
                <h1 className={`title ${textColor}`}>{effectiveMondo?.title || effectiveMondo?.name}</h1>
                <div className="flex-center gap-3">
                  <FaShare
                    className={`h-5 w-5 cursor-pointer ${textColor}`}
                    onClick={() => setShowShareModal(true)}
                  />

                  {alertSetteled ? (
                    <MdOutlineNotificationsActive
                      className={`h-6 w-6 cursor-pointer ${textColor}`}
                      onClick={handleToggleAlert}
                    />
                  ) : (
                    <IoNotificationsOutline
                      className={`h-6 w-6 cursor-pointer ${textColor}`}
                      onClick={handleToggleAlert}
                    />
                  )}

                  {isBookmarked ? (
                    <IoBookmark
                      className={`h-6 w-6 cursor-pointer ${textColor}`}
                      onClick={handleRemoveBookmarkItem}
                    />
                  ) : (
                    <IoBookmarkOutline
                      className={`h-6 w-6 cursor-pointer ${textColor}`}
                      onClick={handleBookmarkItem}
                    />
                  )}
                </div>
              </div>
              <div className="flex-start gap-1">
                <FaLocationDot className="text-primary" />
                <p className="text-sm">
                  {[effectiveMondo?.city, effectiveMondo?.state, effectiveMondo?.country]
                    .filter(Boolean)
                    .join(", ") || formatMondoLocationLine(effectiveMondo)}
                </p>
              </div>
              <div className="flex flex-col gap-2">
                {isShared && (
                  <div className="p-3 bg-yellow-50 dark:bg-dark_bg_3 text-yellow-800 dark:text-yellow-400 rounded-lg border border-yellow-100 dark:border-yellow-900 text-[12px] italic shadow-sm">
                    {mondo?.description || t("sharedThisItem")}
                  </div>
                )}
                <p className="text-sm">{effectiveMondo?.description}</p>
              </div>
              <div className="flex-between-center">
                <h1 className={`title ${textColor}`}>{formatMondoPrice(effectiveMondo?.price)}</h1>
                <Button
                  title={t("sendOffer")}
                  icon={IoIosSend}
                  onClick={() => setOfferModal(true)}
                />
              </div>
              {/* Comments Section */}
              <div className="comments-section p-3 w-full">
                <h2 className={`subtitle ${textColor}`}>{t("comments")}</h2>
                <div className="comments-list flex-col-start gap-3 max-h-[300px] overflow-y-auto">
                  <CommentList comments={comments} limit={5} />
                </div>
                <div className="add-comment flex gap-3 mt-3 w-full">
                  <EmojiInput
                    placeholder={t("addComment")}
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    onSubmit={handleAddComment}
                    onEmojiSelect={(em) => setNewComment((c) => (c || "") + em)}
                    className="w-full"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </Previewer>
      <Modal
        isOpen={offerModal}
        onClose={() => setOfferModal(false)}
        title={t("sendOffer")}
      >
        <div className="flex-col-start gap-5">
          <AppInput
            label={t("amount")}
            name={"amount"}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <Button
            title={t("send")}
            icon={IoIosSend}
            onClick={handleSendOffer}
            isLoading={isLoading}
          />
        </div>
      </Modal>

      {showShareModal && (
        <ShareModal
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
          item={mondo}
          moduleType={NOTIFICATION_MODULES.MONDO_MARKET}
          categoryId={mondo?.item_category}
        />
      )}
    </>
  );
};
