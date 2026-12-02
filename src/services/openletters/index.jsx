import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { setPremiumModal } from "../../app/features/user";
import { isUserPremium } from "../../configs/subscriptionKeys";
import * as Yup from "yup";
import { MdSkipNext, MdSkipPrevious, MdVerified } from "react-icons/md";
import SignatureCanvas from "react-signature-canvas";
import { useTranslation } from "../../utils/useTranslation";

import AppInput from "../../components/form/AppInput";
import AppSelect from "../../components/form/AppSelect";
import Button from "../../components/form/Button";
import ErrorMessage from "../../components/form/ErrorMessage";
import Form from "../../components/form/Form";
import { Spinner } from "../../components/theme/Loader";
import AppTextArea from "../../components/form/AppTextArea";
import TiptapEditor from "../../components/form/TiptapEditor";
import { FaPlusCircle, FaRegCheckCircle } from "react-icons/fa";
import { Toast } from "../../components/theme/Toast";
import { uploadImage, uploadVideo } from "../../utils/permanentMedia";
import Modal from "../../components/modal/Modal";
import ProfileCard from "../../components/card/ProfileCard";
import { FaDownload } from "react-icons/fa6";
import {
  addLetter,
  addSignature,
  getLetterSubByCategory,
} from "../../app/features/openletters";
import videoIcon from "../../assets/videoIcon.svg";

export const AddOpenLetter = ({
  setAddModal,
  dispatch,
  setReload,
  categoryId,
  hideSubmitButton = false,
  setIsLoading: setModalLoading,
}) => {
  const { t } = useTranslation();
  const { user } = useSelector((state) => state.user);
  const { token } = useSelector((state) => state.auth);

  const imageRef = useRef(null);
  const sigCanvas = useRef(null);
  const videoRef = useRef(null);

  const [subCategory, setSubCategory] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [images, setImages] = useState([]);
  const [sigImage, setSigImage] = useState(null);

  const handleClear = () => {
    sigCanvas.current.clear();
  };

  const handleSave = () => {
    const dataUrl = sigCanvas.current.toDataURL();
    setSigImage(dataUrl);
  };

  const handleAddLetter = async (data, { resetForm }) => {
    setIsLoading(true);
    setModalLoading?.(true);
    try {
      const signatureImageUrl = await uploadImage(sigImage, undefined, token);
      if (!signatureImageUrl) throw new Error(t("signatureRequired"));

      const sigPayload = {
        image: signatureImageUrl,
        user_id: user?.id,
      };

      const { data: signatureData } = await dispatch(
        addSignature({ token, payload: sigPayload })
      ).unwrap();

      let uploadedImages = [];
      let videoUrl = null;

      if (Array.isArray(images) && images?.length > 0) {
        const imageUploadPromises = images.map((img) => uploadImage(img, undefined, token));
        uploadedImages = await Promise.all(imageUploadPromises);

        if (uploadedImages.some((url) => !url)) {
          throw new Error(t("errorUploadingLetter"));
        }
      } else if (data?.video) {
        videoUrl = await uploadVideo(data.video, undefined, token);
        if (!videoUrl) throw new Error(t("errorUploadingLetter"));
      }

      const payload = {
        ...data,
        signature_id: signatureData?.signature_id,
        image: uploadedImages || [],
        video: videoUrl,
      };

      const { statusCode } = await dispatch(
        addLetter({ token, payload })
      ).unwrap();

      if (statusCode === 201) {
        Toast("success", t("letterUploadSuccess"));
        setReload((prev) => !prev);
        setAddModal(false);
        resetForm();
        setImages([]);
      }
    } catch (error) {
      console.error("Upload Error:", error);
      Toast("error", error?.message || t("errorUploadingLetter"));
    } finally {
      setIsLoading(false);
      setModalLoading?.(false);
    }
  };

  const validateForm = (values) => {
    if (step === 1) {
      if (
        !values.name ||
        !values.address ||
        !values.email ||
        !values.disc_sub_category
      ) {
        Toast("error", t("fillAllSenderInfo"));
        return false;
      }
    } else if (step === 2) {
      if (!values?.subject_place || !values?.body) {
        Toast("error", t("letterDescRequired") || "Letter description is required");
        return false;
      }
    } else if (step === 3) {
      if (!sigImage) {
        Toast("error", t("signatureRequired") || "Signature is required");
        return false;
      }
    } else if (step === 4) {
      if (images.length === 0 && !values?.video) {
        Toast("error", t("atLeastOneMediaRequired"));
        return false;
      }
    }
    return true;
  };

  useEffect(() => {
    const fetchSubCategories = async () => {
      if (categoryId) {
        try {
          const { data } = await dispatch(
            getLetterSubByCategory({ token, id: categoryId })
          ).unwrap();

          setSubCategory(data || []);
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
          address: "",
          email: "",
          contact_no: "",
          subject_place: "",
          post_date: new Date(Date.now()),
          body: "",
          video: "",
          user_id: user?.id || "",
          disc_category: categoryId,
          disc_sub_category: "",
          post_type: "public",
          receiver_type: "leader",
          paid_status: false,
          form_of_appeal: "letter",
        }}
        onSubmit={handleAddLetter}
      >
        {({ handleSubmit, values, handleChange, setFieldValue }) => (
          <>
            <span className="w-full flex justify-center font-bold text-lg dark:text-dark_text_1 text-dark_bg_5 pr-1">
              {step === 1
                ? t("senderInformation")
                : step === 2
                  ? t("letterDescription")
                  : step === 3
                    ? t("signature")
                    : step === 4
                      ? t("relevantMedia")
                      : null}
              ({step}/4)
            </span>

            {/* step 1  */}
            {step === 1 && (
              <div className="flex-col-start gap-5">
                {/* Name Input */}
                <div className="input-container">
                  <AppInput
                    label={t("name")}
                    name="name"
                    value={values.name}
                    onChange={handleChange}
                  />
                </div>

                {/* Address Input */}
                <div className="input-container">
                  <AppInput
                    label={t("address")}
                    name="address"
                    value={values.address}
                    onChange={handleChange}
                  />
                </div>

                {/* Contact Number Input (Optional) */}
                <div className="input-container">
                  <AppInput
                    type="number"
                    label={`${t("contactNumber")} (${t("optional") || "Optional"})`}
                    placeholder={t("optional") || "Optional"}
                    name="contact_no"
                    value={values.contact_no}
                    onChange={handleChange}
                  />
                </div>

                {/* Email Input */}
                <div className="input-container">
                  <AppInput
                    type="email"
                    label={t("email")}
                    name="email"
                    value={values.email}
                    onChange={handleChange}
                  />
                </div>

                {/* Sub Category Select */}
                <div className="input-container">
                  <AppSelect
                    label={t("subCategory")}
                    name="disc_sub_category"
                    value={values.disc_sub_category}
                    onChange={handleChange}
                    options={subCategory}
                  />
                </div>
              </div>
            )}

            {/* step 2  */}
            {step === 2 && (
              <div className="flex-col-start gap-5">
                <div className="input-container">
                  <AppInput
                    label={t("subject")}
                    name="subject_place"
                    value={values.subject_place}
                    onChange={handleChange}
                  />
                </div>

                <div className="input-container">
                  <TiptapEditor
                    label={t("description")}
                    name="body"
                    value={values.body}
                    onChange={handleChange}
                  />
                </div>
              </div>
            )}

            {/* /* step 3   */}
            {step === 3 && (
              <div className="flex flex-col w-full justify-center mt-5 gap-1 relative">
                <h2 className="text-dark_bg_5 dark:text-dark_bg_5">
                  {t("drawSignature")}
                </h2>
                <SignatureCanvas
                  penColor="black"
                  onEnd={handleSave}
                  canvasProps={{
                    width: 400,
                    height: 200,
                    className: "sigCanvas",
                  }}
                  ref={sigCanvas}
                />

                <button
                  className="absolute top-3 right-0 bg-red-500 text-white px-2 py-1 w-30 rounded"
                  onClick={handleClear}
                >
                  {t("clear")}
                </button>
              </div>
            )}

            {/* step 4  */}

            {step === 4 && (
              <div className="flex flex-col w-full justify-center mt-5">
                {/* Images Section  */}
                {!values?.video && (
                  <div className="mt-2 mb-5 flex flex-col gap-2">
                    <h2 className="text-dark_bg_5 dark:text-dark_bg_5">
                      {t("images")} (max 3)
                    </h2>

                    <div className="flex flex-wrap gap-5 items-center">
                      {images.map((image, index) => (
                        <div
                          key={index}
                          className={`capture-container relative`}
                        >
                          <img
                            src={URL.createObjectURL(image)}
                            alt="Preview"
                            className="h-full w-full"
                          />
                          <button
                            className="flex bg-red-500  w-5 h-5 justify-center p-1 rounded-full text-white absolute items-center right-0 top-0"
                            onClick={() =>
                              setImages(images.filter((_, i) => i !== index))
                            }
                          >
                            X
                          </button>
                        </div>
                      ))}
                      {images.length < 3 && (
                        <div
                          className={`capture-container`}
                          onClick={() => imageRef.current.click()}
                        >
                          <input
                            ref={imageRef}
                            type="file"
                            multiple
                            accept="image/*"
                            hidden
                            onChange={(e) => {
                              const files = Array.from(e.target.files);
                              setImages((prev) =>
                                [...prev, ...files].slice(0, 3)
                              );
                            }}
                          />
                          <FaPlusCircle size={25} />
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Video Section  */}
                {images?.length === 0 && (
                  <div className="mt-2 mb-5 flex flex-col gap-2">
                    <h2 className="text-dark_bg_5 dark:text-dark_bg_5">
                      {t("video")} (max 1)
                    </h2>
                    {!values?.video ? (
                      <div
                        className={`relative capture-container`}
                        onClick={() => videoRef.current.click()}
                      >
                        <input
                          name="video"
                          onChange={(e) => {
                            const file = e.target.files[0];
                            setFieldValue("video", file);
                          }}
                          ref={videoRef}
                          type="file"
                          accept="video/*"
                          hidden
                        />

                        <FaPlusCircle size={25} />
                      </div>
                    ) : (
                      <div
                        className={`relative capture-container`}
                        onClick={() => videoRef.current.click()}
                      >
                        <div>
                          <p
                            className={`w-5 h-5 p-1 rounded-full text-white absolute bg-red-500 top-0 right-0 flex justify-center items-center`}
                            onClick={() => {
                              setFieldValue("video", null);
                            }}
                          >
                            X
                          </p>
                          <img
                            style={{
                              imageRendering: "-webkit-optimize-contrast",
                            }}
                            src={videoIcon}
                            alt="Video"
                            className="w-full h-full"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Next Button */}
            <div className="btn-container mt-5 gap-2">
              {step !== 1 && (
                <Button
                  title={t("back")}
                  icon={MdSkipPrevious}
                  width={false}
                  onClick={() => {
                    setStep((prev) => prev - 1);
                  }}
                />
              )}

              <Button
                type={step === 4 ? "submit" : "button"}
                title={step === 4 ? t("post") : t("next")}
                icon={!isLoading && step === 4 && FaRegCheckCircle}
                lastIcon={step !== 4 && MdSkipNext}
                width={false}
                onClick={(e) => {
                  if (step < 4) {
                    e.preventDefault();
                    if (validateForm(values)) {
                      setStep((prev) => prev + 1);
                    }
                  } else {
                    if (!validateForm(values)) {
                      e.preventDefault();
                    }
                    // if it is step 4 and valid, the type="submit" will naturally trigger Formik's onSubmit
                  }
                }}
                isLoading={isLoading}
              />
            </div>
          </>
        )}
      </Form>
    </>
  );
};

export const OpenLetterPreviewer = ({ letter, isOpen, onClose }) => {
  const { t } = useTranslation();
  const user = useSelector((state) => state.user?.user);
  const isPremium = isUserPremium(user);
  const hasValidImages = Array.isArray(letter?.images) && letter.images.some((img) => img !== null);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t("letterDetails")}
      size="md"
    >
      {/* Profile Section */}
      <div className="border-b border-gray-200 pb-3">
        <ProfileCard
          image={letter?.userimage}
          title={letter?.username}
          subTitle={`${letter?.address}, ${new Date(
            letter?.post_date
          ).toLocaleDateString(t("dateLocale") || "en-US", {
            dateStyle: "long",
          })}`}
          subTitleSize="text-sm"
        />
      </div>

      {/* Letter Subject */}
      {letter?.subject_place && (
        <div className="mt-5 flex items-center gap-2">
          <span className="text-base font-semibold">{t("subjectLabel")}</span>
          <p className="text-sm text-gray-700 dark:text-dark_text_1 break-all whitespace-pre-line">
            {letter.subject_place}
          </p>
        </div>
      )}

      {/* Letter Body */}
      <div className="flex flex-col gap-1 text-sm text-gray-700 dark:text-dark_text_1 my-4">
        {letter?.introduction && (
          <span className="break-words whitespace-pre-line">
            {letter.introduction},
          </span>
        )}
        {letter?.body && (
          <div
            className="prose prose-sm dark:prose-invert max-w-none break-words my-3 ml-4"
            dangerouslySetInnerHTML={{ __html: letter.body }}
          />
        )}
        {letter?.greetings && (
          <span className="break-words whitespace-pre-line">
            {letter.greetings}
          </span>
        )}
      </div>

      {/* Signature */}
      {letter?.signature_image && (
        <div className="w-full flex justify-end mt-4">
          <img
            src={letter.signature_image}
            className="w-30 h-20 object-contain"
            alt="Signature"
            loading="lazy"
            style={{ imageRendering: "-webkit-optimize-contrast" }}
          />
        </div>
      )}

      {/* Letter Images */}
      {hasValidImages ? (
        <div className="flex justify-center flex-wrap gap-5 my-4 overflow-x-auto">
          {letter?.images?.map((image, index) => (
            <img
              key={index}
              src={image}
              loading="lazy"
              className="w-32 h-32 object-cover rounded-md cursor-pointer"
              alt={`Image ${index + 1}`}
              onClick={() => {
                window.open(image, "_blank");
              }}
            />
          ))}
        </div>
      ) : letter?.video ? (
          <div className="w-full flex flex-col items-center my-4 gap-3">
            <video
              id="video"
              controls
              controlsList={isPremium ? "" : "nodownload"}
              className="w-full max-w-md h-auto object-cover rounded-md"
            >
              <source src={letter?.video} type="video/mp4" />
              {t("videoNotSupported")}
            </video>
            <button
              onClick={() => {
                if (!isPremium) {
                  dispatch(setPremiumModal(true));
                } else {
                  // Handle actual download here if needed, or rely on controls
                  window.open(letter.video, "_blank");
                }
              }}
              className="flex items-center gap-2 px-4 py-2 bg-yellow-500 text-white rounded-md hover:bg-yellow-600 transition-colors"
            >
              <FaDownload className="w-4 h-4" />
              <span>{t("downloadVideo")}</span>
            </button>
        </div>
      ) : null}
    </Modal>
  );
};
