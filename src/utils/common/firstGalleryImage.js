/**
 * Normalize `images` from APIs: may be `["https://..."]`, `[{ image, url }]`, or `[null, "url"]`.
 */
export function firstGalleryImage(arr) {
  if (!Array.isArray(arr)) return null;
  for (const el of arr) {
    if (el == null) continue;
    if (typeof el === "string" && String(el).trim()) return el.trim();
    if (typeof el === "object") {
      const u = el.image || el.url || el.path || el.secure_url;
      if (u) return u;
    }
  }
  return null;
}

/** All usable gallery URLs in order (strings / objects), for letter attachments strip */
export function allGalleryImageUrls(arr) {
  if (!Array.isArray(arr)) return [];
  const out = [];
  for (const el of arr) {
    if (el == null) continue;
    if (typeof el === "string" && String(el).trim()) {
      out.push(String(el).trim());
      continue;
    }
    if (typeof el === "object") {
      const u = el.image || el.url || el.path || el.secure_url;
      if (u) out.push(String(u));
    }
  }
  return out;
}
