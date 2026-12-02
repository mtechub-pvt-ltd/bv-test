import React, { useRef } from "react";
import uploadIcon from "../../assets/upload.svg";
import ErrorMessage from "../form/ErrorMessage";
import { useTranslation } from "../../utils/useTranslation";

const UploadTile = ({
  value,
  onFileSelect,
  accept = "image/*",
  placeholder,
  className = "",
  bgColor = "bg-yellow-400",
  errorName,
  multiple = false,
  fullWidth = false,
}) => {
  const inputRef = useRef(null);
  const { t } = useTranslation();

  const handleClick = () => inputRef.current && inputRef.current.click();
  const handleChange = (e) => {
    const files = e.target.files;
    if (!files) return;
    if (multiple) {
      const arr = Array.from(files);
      if (onFileSelect) onFileSelect(arr);
      e.target.value = ""; // Clear for multiple as well
      return;
    }
    const file = files[0];
    if (file && onFileSelect) onFileSelect(file);
    e.target.value = ""; // Clear value so the same file can be selected again
  };

  const renderPreview = () => {
    // Treat empty arrays as no value
    if (
      value == null ||
      (Array.isArray(value) && value.length === 0) ||
      (typeof value === "string" && value.trim() === "")
    )
      return null;

    // multiple files
    if (Array.isArray(value) && value.length > 0) {
      const first = value[0];
      return (
        <img
          style={{ imageRendering: "-webkit-optimize-contrast" }}
          src={first instanceof File ? URL.createObjectURL(first) : first}
          alt={t("image")}
          className="w-full h-full object-cover"
        />
      );
    }

    if (value instanceof File && value.type && value.type.startsWith("video")) {
      return (
        <video controls className="w-full h-full object-cover">
          <source src={URL.createObjectURL(value)} type={value.type} />
          {t("videoNotSupported")}
        </video>
      );
    }

    return (
      <img
        style={{ imageRendering: "-webkit-optimize-contrast" }}
        src={value instanceof File ? URL.createObjectURL(value) : value}
        alt={t("image")}
        className="w-full h-full object-cover"
      />
    );
  };

  const looksLikeVideo = () => {
    // prefer explicit accept prop when provided
    if (typeof accept === "string" && accept.toLowerCase().includes("video")) return true;

    // single file value
    if (value instanceof File && value.type && value.type.startsWith("video")) return true;

    // array of files
    if (Array.isArray(value) && value.length > 0) {
      const first = value[0];
      if (first instanceof File && first.type && first.type.startsWith("video")) return true;
    }

    return false;
  };

  const isVideo = looksLikeVideo();

  return (
    <div className={`relative ${fullWidth ? "w-full" : "flex-1"} h-36 ${className}`} onClick={handleClick}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleChange}
        hidden
        multiple={multiple}
      />

      {(
        value == null ||
        (Array.isArray(value) && value.length === 0) ||
        (typeof value === "string" && value.trim() === "")
      ) ? (
        <div className="relative h-full w-full bg-gray-50 border border-gray-200 rounded-lg flex flex-col items-center justify-center gap-3 text-gray-400 cursor-pointer">
          <img src={uploadIcon} alt="upload" className="h-10 w-10" />
          <p className="text-sm">{placeholder || (isVideo ? t("uploadVideo") : t("uploadImage"))}</p>
        </div>
      ) : (
        <div className="relative h-full w-full bg-gray-50 border border-gray-200 rounded-lg overflow-hidden">
          <div className={`px-2 ${bgColor} rounded-full text-white absolute top-2 left-2`}>{isVideo ? t("changeVideo") : t("changeImage")}</div>
          <div className="w-full h-full">{renderPreview()}</div>
        </div>
      )}

      {errorName && <div className="absolute left-0 -bottom-5"><ErrorMessage name={errorName} /></div>}
    </div>
  );
};

export default UploadTile;
