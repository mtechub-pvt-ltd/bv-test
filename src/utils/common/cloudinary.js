import { uploadAndGetPermanentUrl } from "../permanentMedia.js";

/*
// LEGACY CLOUDINARY UPLOADER (COMMENTED OUT AS REQUESTED)
import axios from "axios";
import { CLOUDINARY_IMAGE_URL, CLOUDINARY_VIDEO_URL, UPLOAD_PRESET } from "../../configs/cloudinary";
import { APP_ENV } from "../../configs/client";

const DEFAULT_FALLBACK_PRESETS = [
  UPLOAD_PRESET,
  "ml_default",
  "challenge_images",
].filter(Boolean);

const uploadToCloudinary = async ({ url, file, onProgress, presets, folder }) => {
  const formData = new FormData();
  formData.append("file", file);
  for (const preset of presets) {
    formData.delete("upload_preset");
    formData.append("upload_preset", preset);
    if (folder) formData.set("folder", folder);
    try {
      const response = await axios.post(url, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (progressEvent) => {
          if (!onProgress || !progressEvent.total) return;
          onProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total));
        },
      });
      return { ...response.data, preset_used: preset };
    } catch (error) {
      // try next preset
    }
  }
  throw new Error("All Cloudinary presets failed");
};
*/

/** Poster frame from a video URL (fallback for poster frame). */
export const cloudinaryVideoPosterUrl = (videoUrl) => {
  /* LEGACY CLOUDINARY POSTER TRANSFORMATION (COMMENTED OUT)
  if (typeof videoUrl !== "string" || !videoUrl.includes("cloudinary.com")) return "";
  if (!videoUrl.includes("/video/upload/")) return "";
  const [base, rest] = videoUrl.split("/video/upload/");
  if (!rest) return "";
  return `${base}/video/upload/so_0,w_600,h_400,c_fill/${rest}`;
  */
  return "";
};

export const uploadImage = async (file, onProgress) => {
  const result = await uploadAndGetPermanentUrl({ file, onProgress });
  return result.url;
};

export const uploadVideo = async (file, onProgress) => {
  const result = await uploadAndGetPermanentUrl({ file, onProgress });
  return result.url;
};
