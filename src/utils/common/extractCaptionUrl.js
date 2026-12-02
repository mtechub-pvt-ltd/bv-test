/**
 * Utility to extract caption / subtitle URL dynamically from an item or media URL.
 * Supports:
 * - item.caption_url
 * - item.caption
 * - item.captions (array or string)
 * - URL query parameter '?caption=...' on video or media URL
 */
export function extractCaptionUrl(item) {
  if (!item) return null;

  if (typeof item === "string") {
    const trimmed = item.trim();
    if (trimmed.endsWith(".vtt") || trimmed.endsWith(".srt") || trimmed.includes(".vtt")) {
      return trimmed;
    }
    try {
      const parsed = new URL(trimmed, window.location.origin);
      const cap = parsed.searchParams.get("caption") || parsed.searchParams.get("caption_url");
      if (cap) return cap;
    } catch (e) {
      // not a valid URL
    }
    return null;
  }

  if (item.caption_url && typeof item.caption_url === "string") {
    return item.caption_url;
  }

  if (item.caption && typeof item.caption === "string") {
    return item.caption;
  }

  if (Array.isArray(item.captions) && item.captions.length > 0) {
    const first = item.captions[0];
    if (typeof first === "string") return first;
    if (first && typeof first.src === "string") return first.src;
  }

  const mediaCandidates = [item.video, item.video_url, item.media, item.file, item.link];
  for (const candidate of mediaCandidates) {
    if (typeof candidate === "string" && candidate.includes("caption=")) {
      try {
        const parsed = new URL(candidate, window.location.origin);
        const cap = parsed.searchParams.get("caption") || parsed.searchParams.get("caption_url");
        if (cap) return cap;
      } catch (e) {}
    }
  }

  return null;
}

export default extractCaptionUrl;
