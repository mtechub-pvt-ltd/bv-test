import {
  cloudinaryVideoPosterUrl,
  uploadImage,
  uploadVideo,
} from "../permanentMedia";
// NOTE: migrated from `"./cloudinary"` (legacy). New code uses the
// non-expiring `/api/upload-plain` pipeline — see permanentMedia.js.

/**
 * Upload file; API stores URL in `image` and sets `type`.
 * @param {File} file
 * @param {(key: string) => string} t
 */
export async function buildMediaPayloadFromFile(file, t) {
  if (!(file instanceof File)) {
    throw new Error(t?.("imageRequired") || "Media file is required");
  }
  const isVideo = file.type.startsWith("video");
  const image = isVideo ? await uploadVideo(file) : await uploadImage(file);
  if (!image) {
    throw new Error(isVideo ? t?.("failedToUploadVideo") : t?.("failedToUploadImage"));
  }
  return { type: isVideo ? "video" : "image", image };
}

/** Sports & fan-star: image URL and video URL in separate fields. */
export async function buildSeparateMediaPayloadFromFile(file, t) {
  if (!(file instanceof File)) {
    throw new Error(t?.("imageRequired") || "Media file is required");
  }
  const isVideo = file.type.startsWith("video");
  if (isVideo) {
    const video = await uploadVideo(file);
    if (!video) throw new Error(t?.("failedToUploadVideo") || "Failed to upload video");
    return { type: "video", image: "", video };
  }
  const image = await uploadImage(file);
  if (!image) throw new Error(t?.("failedToUploadImage") || "Failed to upload image");
  return { type: "image", image, video: "" };
}

/** Sports grid poster when post is a video. */
export function finalizeSportsMediaFields(mediaFields) {
  if (mediaFields?.type === "video" && mediaFields?.video) {
    const thumbnail =
      String(mediaFields?.thumbnail || "").trim() ||
      cloudinaryVideoPosterUrl(mediaFields.video) ||
      (String(mediaFields?.image || "").trim() && !isVideoPosterCandidate(mediaFields.image, mediaFields.video)
        ? mediaFields.image
        : "");
    return {
      ...mediaFields,
      image: "",
      thumbnail,
    };
  }
  return mediaFields;
}

function isVideoPosterCandidate(image, video) {
  const img = String(image || "").trim();
  const vid = String(video || "").trim();
  return img && img !== vid;
}

/**
 * Upload image or video + optional thumbnail (on-news, qafi, sports).
 * @param {File} mediaFile
 * @param {File|null|undefined} thumbnailFile
 * @param {(key: string) => string} t
 */
export async function buildModuleVideoMediaPayload(mediaFile, thumbnailFile, t) {
  if (!(mediaFile instanceof File)) {
    throw new Error(t?.("imageRequired") || "Media file is required");
  }
  const isVideo = mediaFile.type.startsWith("video");
  if (!isVideo) {
    const image = await uploadImage(mediaFile);
    if (!image) {
      throw new Error(t?.("failedToUploadImage") || "Failed to upload image");
    }
    return { type: "image", image, video: "", thumbnail: "" };
  }

  const video = await uploadVideo(mediaFile);
  if (!video) {
    throw new Error(t?.("failedToUploadVideo") || "Failed to upload video");
  }

  let thumbnail = "";
  if (thumbnailFile instanceof File) {
    thumbnail = await uploadImage(thumbnailFile);
    if (!thumbnail) {
      throw new Error(t?.("failedToUploadThumbnail") || "Failed to upload thumbnail");
    }
  } else {
    thumbnail = cloudinaryVideoPosterUrl(video) || "";
  }

  return { type: "video", image: "", video, thumbnail };
}

/**
 * Update: upload new file if provided, otherwise keep existing URLs/type.
 * @param {File|null|undefined} file
 * @param {{ image?: string, video?: string, type?: string }} existing
 */
export async function buildSeparateMediaPayloadForUpdate(file, existing = {}, t) {
  if (file instanceof File) {
    return buildSeparateMediaPayloadFromFile(file, t);
  }
  const type = String(existing?.type || "").toLowerCase() === "video" ? "video" : "image";
  return {
    type,
    image: String(existing?.image || "").trim(),
    video: String(existing?.video || "").trim(),
  };
}

/**
 * Build PUT /sports/update body (same media rules as create).
 */
export async function buildSportsUpdatePayload({
  formData,
  existingItem,
  t,
  mediaFileField = "image",
  thumbnailFileField = "thumbnail",
}) {
  const file = formData?.[mediaFileField];
  const thumbnailFile = formData?.[thumbnailFileField];
  const hasNewFile = file instanceof File;
  const mediaFields = finalizeSportsMediaFields(
    await buildSeparateMediaPayloadForUpdate(
      hasNewFile ? file : null,
      {
        image: existingItem?.image,
        video: existingItem?.video,
        type: existingItem?.type,
        thumbnail: existingItem?.thumbnail,
      },
      t
    )
  );
  let thumbnail = String(mediaFields.thumbnail || "").trim();
  if (hasNewFile && mediaFields.type === "video") {
    if (thumbnailFile instanceof File) {
      thumbnail = await uploadImage(thumbnailFile);
      if (!thumbnail) throw new Error(t?.("failedToUploadThumbnail"));
    } else if (!thumbnail && mediaFields.video) {
      thumbnail = cloudinaryVideoPosterUrl(mediaFields.video) || "";
    }
    mediaFields.thumbnail = thumbnail;
    mediaFields.image = "";
  }
  const { [mediaFileField]: _omit, [thumbnailFileField]: _thumb, image: _i, video: _v, type: _ty, thumbnail: _th, ...rest } = formData || {};
  const payload = {
    ...rest,
    id: formData?.id ?? existingItem?.id ?? existingItem?.sport_id,
    ...mediaFields,
  };
  if (!hasNewFile) {
    delete payload.image;
    delete payload.video;
    delete payload.type;
    delete payload.thumbnail;
  }
  return payload;
}

/**
 * Build PUT /fanstar/update body (same media rules as create).
 */
export async function buildFanStarUpdatePayload({ formData, existingItem, t }) {
  const mediaFile =
    formData?.media instanceof File
      ? formData.media
      : formData?.video instanceof File
      ? formData.video
      : formData?.image instanceof File
      ? formData.image
      : null;
  const hasNewFile = mediaFile instanceof File;
  const mediaFields = await buildSeparateMediaPayloadForUpdate(
    hasNewFile ? mediaFile : null,
    {
      image: existingItem?.image,
      video: existingItem?.video,
      type: existingItem?.type,
    },
    t
  );
  let thumbnail;
  if (hasNewFile) {
    if (mediaFields.type === "video") {
      if (formData?.thumbnail instanceof File) {
        thumbnail = await uploadImage(formData.thumbnail);
        if (!thumbnail) throw new Error(t?.("failedToUploadThumbnail"));
      } else if (mediaFields.video) {
        thumbnail = cloudinaryVideoPosterUrl(mediaFields.video);
      }
    } else {
      thumbnail = mediaFields.image || "";
    }
  }
  const payload = {
    ...formData,
    id: formData?.id ?? existingItem?.id ?? existingItem?.video_id,
    thumbnail,
    ...mediaFields,
  };
  delete payload.media;
  if (!hasNewFile) {
    delete payload.image;
    delete payload.video;
    delete payload.type;
    delete payload.thumbnail;
  }
  return payload;
}

export default buildMediaPayloadFromFile;
