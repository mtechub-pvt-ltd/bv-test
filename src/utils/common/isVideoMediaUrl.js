/** Returns true when a media URL points to video (Cloudinary, file extension, etc.). */
export const isVideoMediaUrl = (url) => {
  if (typeof url !== "string") return false;
  const value = url.trim();
  if (!value) return false;

  // Cloudinary / similar video delivery paths
  if (/\/video\/upload\//i.test(value)) return true;

  // Explicit video file extension at end of path (before query string)
  if (/\.(mp4|webm|ogg|mov|avi)(\?.*)?$/i.test(value)) return true;

  // Transcoded / streaming format in query string
  if (/[?&]format=(mp4|webm|ogg|mov|avi)\b/i.test(value)) return true;

  // Common CDN folder segments (e.g. /videos/clip.mp4) — require extension after
  if (/\/videos?\/[^/?#]+\.(mp4|webm|ogg|mov|avi)(\?.*)?$/i.test(value)) return true;

  return false;
};

export default isVideoMediaUrl;
