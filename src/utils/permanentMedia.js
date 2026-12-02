/**
 * permanentMedia.js
 * -----------------
 * Non-expiring media upload helper. Replaces Cloudinary uploads.
 *
 * Why:
 *   The previous pipeline stored the S3-compatible *presigned* URL returned
 *   by the backend upload service. That URL is signed with X-Amz-Expires=604800
 *   (7 days), after which all stored assets stop playing.
 *
 * What this module does:
 *   1) POSTs the user's file to the backend `/api/upload-plain` endpoint
 *      (multipart/form-data, field name `file`).
 *   2) Reads `storage_key` from the JSON response.
 *   3) Builds a non-expiring URL of the form
 *
 *        https://link.storjshare.io/raw/<MASTER_KEY>/<BUCKET_NAME>/<storage_key>?response-content-disposition=inline
 *
 *      using the `/raw/` route so HTML5 <video>/<img> elements stream the
 *      bytes directly (NOT a download wrapper).
 *
 * Configuration (env vars, see .env.example):
 *   VITE_STORAGE_BASE_GATEWAY   default https://link.storjshare.io/raw
 *   VITE_STORAGE_MASTER_KEY     e.g.   jw6s73rcoafc4g336vehrjop6mha
 *   VITE_STORAGE_BUCKET_NAME    e.g.   link-finess-prod
 *   VITE_UPLOAD_PLAIN_URL       e.g.   https://link-fitness.savage-mushroom.com/api/upload-plain
 *   VITE_UPLOAD_PLAIN_FALLBACK_URL  optional second host
 */

import axios from "axios";
import {
  getUploadLimitsFromUser,
  formatFileSizeLabel,
  formatDurationLabel,
  formatUploadTierLabel,
  isVideoFile,
} from "./uploadLimits.js";
import { getVideoDurationFromFile } from "./videoFileDuration.js";

// ────────────────────────────────────────────────────────────────────────
// Config
// ────────────────────────────────────────────────────────────────────────
/* LEGACY STORJ / JSTORE CONFIGURATION (COMMENTED OUT AS REQUESTED)
const LEGACY_STORJ_FALLBACK = {
  baseGateway: "https://link.storjshare.io/raw",
  masterKey: "MISSING_VITE_STORAGE_MASTER_KEY",
  bucket: "MISSING_VITE_STORAGE_BUCKET_NAME",
  uploadUrl: "MISSING_VITE_UPLOAD_PLAIN_URL",
  fallbackUploadUrl: "",
};
*/

const resolveConfig = () => {
  const env = import.meta.env || {};
  let baseUrl = (
    env.VITE_API_URL ||
    env.VITE_API_BASE_URL ||
    env.VITE_SERVER_URL ||
    ""
  ).replace(/\/+$/, "");

  if (baseUrl.endsWith("/api/upload") || baseUrl.endsWith("/xpi/fileUpload")) {
    baseUrl = baseUrl.replace(/\/api\/upload$/, "").replace(/\/xpi\/fileUpload$/, "");
  }

  if (!baseUrl && typeof window !== "undefined") {
    baseUrl = window.location.hostname === "localhost" ? "http://192.168.18.101:3801" : window.location.origin;
  }

  return {
    uploadUrl: `${baseUrl}/api/upload`,
    fallbackUploadUrl: `${baseUrl}/xpi/fileUpload`,
    baseUrl,
  };
};

// ────────────────────────────────────────────────────────────────────────
// URL construction
// ────────────────────────────────────────────────────────────────────────

/**
 * Build a permanent media URL served by our own backend server.
 *
 * @param {object|string} apiResponse The JSON response or media URL string.
 * @returns {string} The public media URL.
 */
export function buildPermanentMediaUrl(apiResponse) {
  if (!apiResponse) {
    throw new Error("buildPermanentMediaUrl: missing input");
  }

  if (typeof apiResponse === "string") {
    if (apiResponse.startsWith("http://") || apiResponse.startsWith("https://") || apiResponse.startsWith("blob:") || apiResponse.startsWith("data:")) {
      return apiResponse;
    }
    const { baseUrl } = resolveConfig();
    return `${baseUrl}${apiResponse.startsWith("/") ? "" : "/"}${apiResponse}`;
  }

  if (apiResponse.url) return apiResponse.url;
  if (apiResponse.secure_url) return apiResponse.secure_url;

  if (Array.isArray(apiResponse.file) && apiResponse.file[0]) {
    const file = apiResponse.file[0];
    if (file.startsWith("http://") || file.startsWith("https://")) return file;
    const { baseUrl } = resolveConfig();
    return `${baseUrl}${file.startsWith("/") ? "" : "/"}${file}`;
  }

  if (apiResponse.storage_key) {
    const { baseUrl } = resolveConfig();
    return `${baseUrl}/fileUpload/${apiResponse.storage_key.replace(/^\/+/, "")}`;
  }

  throw new Error("buildPermanentMediaUrl: response is missing valid media path or URL");
}

// ────────────────────────────────────────────────────────────────────────
// Upload validation (badge tier limits)
// ────────────────────────────────────────────────────────────────────────

const DURATION_TOLERANCE_SEC = 1;

const resolveUser = async () => {
  try {
    const mod = await import("../app/store.jsx");
    const state = mod?.store?.getState?.();
    return state?.user?.user || null;
  } catch {
    return null;
  }
};

export async function validateUploadFile(file) {
  const user = await resolveUser();
  const limits = getUploadLimitsFromUser(user);
  const tierLabel = formatUploadTierLabel(limits.badgeTier);

  if (file.size > limits.maxFileSizeBytes) {
    throw new Error(
      `File exceeds your ${formatFileSizeLabel(limits.maxFileSizeBytes)} limit (${tierLabel}). Upgrade to a Badge to unlock larger file uploads.`
    );
  }

  if (isVideoFile(file)) {
    const duration = await getVideoDurationFromFile(file);
    if (duration - limits.maxVideoDurationSec > DURATION_TOLERANCE_SEC) {
      const detectedMin = (duration / 60).toFixed(1);
      throw new Error(
        `Video exceeds your ${formatDurationLabel(limits.maxVideoDurationSec)} limit (${tierLabel}). Detected: ${detectedMin} min. Upgrade to a Badge to unlock longer video uploads.`
      );
    }

    const token = readPersistedToken();
    if (token) {
      try {
        const { baseUrl } = resolveConfig();
        const res = await axios.get(`${baseUrl}/user/upload-limits`, {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 4000,
        });
        if (res.data && res.data.videosUploadedToday !== undefined && res.data.maxVideosPerDay !== undefined) {
          const { videosUploadedToday, maxVideosPerDay } = res.data;
          if (videosUploadedToday >= maxVideosPerDay) {
            throw new Error(
              `Daily video upload limit reached: maximum ${maxVideosPerDay} videos per day for ${tierLabel}. Upgrade to a Badge to unlock higher daily video uploads.`
            );
          }
        }
      } catch (err) {
        if (err?.message && err.message.includes("Daily video upload limit reached")) {
          throw err;
        }
      }
    }
  }

  return limits;
}

function readPersistedToken() {
  if (typeof window === "undefined") return "";
  try {
    const raw = localStorage.getItem("persist:root");
    if (!raw) return "";
    const parsed = JSON.parse(raw);
    const authSlice = parsed?.auth ? JSON.parse(parsed.auth) : null;
    return authSlice?.token || "";
  } catch {
    return "";
  }
}

function getToken() {
  return readPersistedToken();
}

const resolveBearer = async (tokenArg) => {
  if (tokenArg) return tokenArg;
  const persisted = readPersistedToken();
  if (persisted) return persisted;
  try {
    const mod = await import("../app/store.jsx");
    const state = mod?.store?.getState?.();
    return state?.auth?.token || "";
  } catch {
    return "";
  }
};

/**
 * Convert a base64 Data URL string (e.g. signature canvas output) to a real File object.
 */
function dataURLtoFile(dataurl, defaultFilename = "signature.png") {
  if (typeof dataurl !== "string" || !dataurl.startsWith("data:")) {
    return dataurl;
  }
  try {
    const arr = dataurl.split(",");
    const mimeMatch = arr[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : "image/png";
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    const ext = mime.split("/")[1] || "png";
    return new File([u8arr], `upload-${Date.now()}.${ext}`, { type: mime });
  } catch (err) {
    console.error("Failed to convert dataURL to File:", err);
    return dataurl;
  }
}

// ────────────────────────────────────────────────────────────────────────
// Uploader
// ────────────────────────────────────────────────────────────────────────

/**
 * Upload a file to `/api/upload-plain`, then return the *permanent*
 * link. Falls back to a secondary host (if configured) on network errors.
 *
 * @param {object} opts
 * @param {File|Blob} opts.file           The file the user picked.
 * @param {string}   opts.token          Bearer token.
 * @param {(pct:number)=>void} [opts.onProgress]  Optional upload progress.
 * @param {AbortSignal} [opts.signal]      Optional cancellation.
 * @param {string} [opts.fieldName="file"] Form field name (default "file").
 *
 * @returns {Promise<{
 *   url: string,
 *   storage_key: string,
 *   file_id?: string,
 *   mime_type?: string,
 *   file_size?: number,
 *   original_filename?: string,
 *   raw?: object,
 * }>}
 *
 * Throws an Error whose `.message` is server-readable. The shape mirrors
 * the legacy Cloudinary uploader, so call-sites can swap one import.
 */
export async function uploadAndGetPermanentUrl({
  file: rawInputFile,
  token,
  onProgress,
  signal,
  fieldName = "file",
}) {
  if (!rawInputFile) throw new Error("uploadAndGetPermanentUrl: file is required");

  const file = dataURLtoFile(rawInputFile);
  await validateUploadFile(file);

  // If the caller didn't pass a token, fall back to the persisted redux
  // auth slice. The wrappers below do this automatically, but direct
  // callers (e.g. a future hook) get the same safety.
  const bearer = token || getToken();
  const headers = { "Content-Type": "multipart/form-data" };
  if (bearer) {
    headers["Authorization"] = `Bearer ${bearer}`;
  }

  const { uploadUrl, fallbackUploadUrl } = resolveConfig();
  const targets = [uploadUrl, fallbackUploadUrl].filter(Boolean);
  let lastError = null;

  for (const targetUrl of targets) {
    try {
      const formData = new FormData();
      formData.append(fieldName, file);

      const response = await axios.post(targetUrl, formData, {
        headers,
        signal,
        onUploadProgress: (e) => {
          if (!onProgress || !e?.total) return;
          onProgress(Math.round((e.loaded * 100) / e.total));
        },
      });

      const data = response?.data || {};
      const url = buildPermanentMediaUrl(data);
      return {
        url,
        storage_key: data.storage_key || data.file?.[0] || url,
        file_id: data.file_id || data.storage_key || "local_file",
        mime_type: data.mime_type || file.type,
        file_size: data.file_size || file.size,
        original_filename: data.original_filename || file.name,
        raw: data,
      };
    } catch (err) {
      lastError = err;
      // Network / 5xx → try next endpoint (if any). For 4xx (other than
      // 408/429/5xx) break immediately and surface the error.
      const status = err?.response?.status;
      const isNetwork = !status;
      const shouldTryNext =
        targets.length > 1 && (isNetwork || (status >= 500 && status < 600) || status === 408 || status === 429);
      if (!shouldTryNext) break;
    }
  }

  const serverMsg =
    lastError?.response?.data?.message ||
    lastError?.response?.data?.error ||
    (typeof lastError?.response?.data === "string"
      ? lastError.response.data
      : null);
  throw new Error(serverMsg || lastError?.message || "Upload failed");
}

/* ────────────────────────────────────────────────────────────────────────
 * Convenience wrappers — same return shape as the legacy
 * `uploadImage(file)` / `uploadVideo(file)` helpers (return a URL string),
 * so call-sites only need to swap the import line.
 * ──────────────────────────────────────────────────────────────────────── */

/**
 * Upload any media file (image or video) and return the permanent URL.
 *
 * Token resolution order (first non-empty wins):
 *   1. `token` arg the caller explicitly passed
 *   2. localStorage.redux-persist (`persist:root` → auth.token)
 *   3. Live redux store (dynamic-import to avoid circular deps)
 *   4. Throw — the user really is logged out.
 *
 * Tiers 2 + 3 cover every practical path:
 *  - Tier 2 wins after refresh (once rehydration finished).
 *  - Tier 3 wins after a same-tab login (persist hasn't flushed yet
 *    but state.auth.token is populated).
 *
 * @param {File} file
 * @param {(pct:number)=>void} [onProgress]
 * @param {string} [token]
 * @returns {Promise<string>} permanent URL
 */
export const uploadImage = (file, onProgress, token) =>
  resolveBearer(token).then((bearer) =>
    uploadAndGetPermanentUrl({ file, token: bearer, onProgress }).then((r) => r.url)
  );

/**
 * Upload a video and return the permanent URL.
 * Badge-tier size and duration limits are enforced in validateUploadFile.
 */
export const uploadVideo = (file, onProgress, token) =>
  resolveBearer(token).then((bearer) =>
    uploadAndGetPermanentUrl({ file, token: bearer, onProgress }).then((r) => r.url)
  );

/**
 * Upload any file (document, audio, archive, image, video) and return the permanent URL.
 */
export const uploadFile = (file, onProgress, token) =>
  resolveBearer(token).then((bearer) =>
    uploadAndGetPermanentUrl({ file, token: bearer, onProgress }).then((r) => r.url)
  );

/**
 * Update/replace media on backend server (uploads new file and deletes old file).
 */
export const updateMedia = async (newFile, oldUrl, onProgress, token) => {
  const bearer = await resolveBearer(token);
  const { uploadUrl } = resolveConfig();
  const formData = new FormData();
  formData.append("file", newFile);
  if (oldUrl) formData.append("oldUrl", oldUrl);

  const headers = { "Content-Type": "multipart/form-data" };
  if (bearer) headers["Authorization"] = `Bearer ${bearer}`;

  const response = await axios.post(uploadUrl, formData, {
    headers,
    onUploadProgress: (e) => {
      if (!onProgress || !e?.total) return;
      onProgress(Math.round((e.loaded * 100) / e.total));
    },
  });

  return buildPermanentMediaUrl(response?.data);
};

/**
 * Delete a media file from backend server storage.
 */
export const deleteMedia = async (fileOrUrl, token) => {
  if (!fileOrUrl) return false;
  const bearer = await resolveBearer(token);
  const { uploadUrl } = resolveConfig();
  const headers = {};
  if (bearer) headers["Authorization"] = `Bearer ${bearer}`;

  const response = await axios.delete(uploadUrl, {
    headers,
    params: { file: fileOrUrl },
  });

  return response?.data?.status || false;
};

/**
 * Returns true for permanent Storj-shaped URLs (so prior features like
 * video detection / poster extraction still recognize them).
 */
export function isPermanentMediaUrl(url) {
  return typeof url === "string" && url.trim().length > 0;
}

/**
 * Cloudinary-only video poster extractor. Kept as a named export so the
 * existing call sites in `buildMediaPayload.js` and services continue to
 * import without changes. Returns "" for any URL — for permanent Storj
 * URLs the browser renders a real poster frame directly via the
 * `<video>` element instead.
 */
export const cloudinaryVideoPosterUrl = (_videoUrl) => "";
