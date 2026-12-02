const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || "";

export const CLOUDINARY_IMAGE_URL = cloudName
  ? `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`
  : "";
export const CLOUDINARY_VIDEO_URL = cloudName
  ? `https://api.cloudinary.com/v1_1/${cloudName}/video/upload`
  : "";
export const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || "";
export const CLOUD_NAME = cloudName;
