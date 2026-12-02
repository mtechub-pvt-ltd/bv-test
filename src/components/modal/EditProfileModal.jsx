import React, { useState, useEffect } from "react";
import Modal from "./Modal";
import { useDispatch, useSelector } from "react-redux";
import { updateUserProfile } from "../../app/features/user";
import { Toast } from "../theme/Toast";
import AppInput from "../form/AppInput";
import AppTextArea from "../form/AppTextArea";
import Button from "../form/Button";
import CountrySelect from "../form/CountrySelect";
import { Spinner } from "../theme/Loader";
import { useTranslation } from "../../utils/useTranslation";
import { uploadImage } from "../../utils/permanentMedia";
import { FaCamera } from "react-icons/fa6";
import resolveMediaUrl from "../../utils/common/resolveMediaUrl";

const Toggle = ({ label, enabled, onChange }) => (
  <div className="flex items-center justify-between py-2">
    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{label}</span>
    <button
      type="button"
      onClick={() => onChange(!enabled)}
      className={`${
        enabled ? "bg-yellow-500" : "bg-gray-200 dark:bg-gray-700"
      } relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none`}
    >
      <span
        aria-hidden="true"
        className={`${
          enabled ? "translate-x-5" : "translate-x-0"
        } pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out`}
      />
    </button>
  </div>
);

const EditProfileModal = ({ isOpen, onClose }) => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { token } = useSelector((state) => state.auth);
  const user = useSelector((state) => state.user?.user);
  const [loading, setLoading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [formData, setFormData] = useState({
    image: user?.image || user?.profile_image || user?.user_image || user?.userimage || "",
    username: user?.username || "",
    bio: user?.bio || "",
    profession: user?.profession || "",
    city: user?.city || "",
    state: user?.state || "",
    province: user?.province || "",
    region: user?.region || "",
    country_code: user?.country_code || "",
    hide_email: user?.hide_email || false,
    hide_location: user?.hide_location || false,
    hide_profession: user?.hide_profession || false,
  });

  useEffect(() => {
    if (user && isOpen) {
      setFormData({
        image: user?.image || user?.profile_image || user?.user_image || user?.userimage || "",
        username: user?.username || "",
        bio: user?.bio || "",
        profession: user?.profession || "",
        city: user?.city || "",
        state: user?.state || "",
        province: user?.province || "",
        region: user?.region || "",
        country_code: user?.country_code || "",
        hide_email: user?.hide_email || false,
        hide_location: user?.hide_location || false,
        hide_profession: user?.hide_profession || false,
      });
    }
  }, [user, isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleToggle = (name, value) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) return;

    setLoading(true);
    try {
      const payload = {
        id: user?.id,
        ...formData,
      };

      await dispatch(updateUserProfile({ payload, token })).unwrap();
      Toast("success", t("profileUpdatedSuccess"));
      onClose();
    } catch (error) {
      console.error("Update profile error:", error);
      Toast("error", error?.message || t("failedToUpdateProfile"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t("editProfile")} size="md">
      <form onSubmit={handleSubmit} className="space-y-4 p-1">
        <div className="mb-4">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">
            {t("profileImage") || "Profile Image"}
          </label>
          <div className="flex items-center gap-4">
            <input
              id="profile-image-upload-input"
              type="file"
              accept="image/*"
              className="hidden"
              disabled={uploadingImage}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) {
                  try {
                    setUploadingImage(true);
                    const secureUrl = await uploadImage(file, undefined, token);
                    if (secureUrl) setFormData((prev) => ({ ...prev, image: secureUrl }));
                  } catch (err) {
                    console.error("Image upload failed", err);
                    Toast("error", "Image upload failed");
                  } finally {
                    setUploadingImage(false);
                  }
                }
              }}
            />
            <label
              htmlFor="profile-image-upload-input"
              className={`px-4 py-2 border rounded-lg cursor-pointer text-sm font-medium transition flex items-center gap-2 shadow-sm ${
                uploadingImage
                  ? "opacity-60 cursor-not-allowed bg-gray-100 text-gray-400 border-gray-300"
                  : "bg-white hover:bg-gray-50 text-gray-700 border-gray-300 dark:bg-dark_bg_3 dark:text-gray-200 dark:border-gray-600 dark:hover:bg-dark_bg_2"
              }`}
            >
              <FaCamera className="text-gray-500 dark:text-gray-400" />
              {uploadingImage
                ? (t("uploading") || "Uploading...")
                : formData.image
                ? (t("updateImage") || "Update Image")
                : (t("chooseImage") || "Choose Image")}
            </label>
            {formData.image && (
              <img
                src={resolveMediaUrl(formData.image)}
                alt={t("preview") || "Preview"}
                className="w-16 h-16 object-cover rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm"
              />
            )}
          </div>
        </div>

        <AppInput
          label={t("username")}
          name="username"
          value={formData.username}
          onChange={handleChange}
          placeholder={t("usernamePlaceholder")}
        />

        <AppTextArea
          label={t("bio")}
          name="bio"
          value={formData.bio}
          onChange={handleChange}
          placeholder={t("tellUsAboutYourself")}
          rows={3}
        />

        <div className="mb-4">
          <AppInput
            label={t("profession")}
            name="profession"
            value={formData.profession}
            onChange={handleChange}
            placeholder={t("professionPlaceholder")}
          />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <AppInput
            label={t("city")}
            name="city"
            value={formData.city}
            onChange={handleChange}
            placeholder={t("city")}
          />
          <AppInput
            label={t("stateProvinceRegion")}
            name="province"
            value={formData.province}
            onChange={(e) => {
                const val = e.target.value;
                setFormData(p => ({ ...p, province: val, state: val, region: val }));
            }}
            placeholder={t("stateProvinceRegion")}
          />
          <CountrySelect
            label={t("country")}
            name="country_code"
            value={formData.country_code}
            onChange={(e) => setFormData(p => ({ ...p, country_code: e.target.value }))}
          />
        </div>

        <div className="border-t pt-4 mt-6">
          <h4 className="text-sm font-bold text-gray-900 dark:text-gray-100 mb-3 uppercase tracking-wider">{t("privacySettings")}</h4>
          <div className="space-y-1">
            <Toggle
              label={t("hideEmail")}
              enabled={formData.hide_email}
              onChange={(val) => handleToggle("hide_email", val)}
            />
            <Toggle
              label={t("hideLocation")}
              enabled={formData.hide_location}
              onChange={(val) => handleToggle("hide_location", val)}
            />
            <Toggle
              label={t("hideProfession")}
              enabled={formData.hide_profession}
              onChange={(val) => handleToggle("hide_profession", val)}
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-8">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2 rounded-lg border border-gray-300 dark:border-gray-600 font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            {t("cancel")}
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-8 py-2 rounded-lg bg-yellow-500 text-white font-bold shadow-md hover:bg-yellow-600 hover:shadow-lg transition-all flex items-center gap-2 disabled:opacity-70"
          >
            {loading && <Spinner size="sm" />}
            {t("saveChanges")}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default EditProfileModal;
