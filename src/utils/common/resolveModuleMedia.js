import { isVideoMediaUrl } from "./isVideoMediaUrl";

/**
 * Media URL is always in `image`; `type` is "image" | "video" (legacy rows may infer from URL).
 */
export function resolveModuleMedia(item) {
  const shared = item?.original_post || null;
  const typeRaw = String(item?.type || shared?.type || "").toLowerCase().trim();
  const thumbnail = item?.thumbnail || shared?.thumbnail || null;
  const image = item?.image || shared?.image || null;
  const video = item?.video || shared?.video || null;
  const videoUrl = video || (image && isVideoMediaUrl(image) ? image : null);

  if (typeRaw === "video" || videoUrl) {
    const mediaUrl = videoUrl || image;
    const poster =
      thumbnail ||
      (image && image !== mediaUrl && !isVideoMediaUrl(image) ? image : null) ||
      null;
    return {
      type: "video",
      mediaType: "video",
      image: poster,
      media: mediaUrl,
    };
  }

  if (typeRaw === "image") {
    return {
      type: "image",
      mediaType: "image",
      image: image || thumbnail || null,
      media: null,
    };
  }

  const fallbackUrl = image;
  if (fallbackUrl && isVideoMediaUrl(fallbackUrl)) {
    return {
      type: "video",
      mediaType: "video",
      image: thumbnail || null,
      media: fallbackUrl,
    };
  }

  return {
    type: "image",
    mediaType: "image",
    image: image || thumbnail || null,
    media: null,
  };
}

export default resolveModuleMedia;
