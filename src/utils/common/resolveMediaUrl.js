import { client } from "../../configs/client";

const isAbsolute = (url) => /^(https?:)?\/\//i.test(url);

export default function resolveMediaUrl(src) {
  if (!src) return "";
  let url = src;
  if (isAbsolute(url)) {
    if (url.includes("storjshare.io") && !url.includes("response-content-disposition=inline")) {
      const sep = url.includes("?") ? "&" : "?";
      url = `${url}${sep}response-content-disposition=inline`;
    }
    return url;
  }
  const base = client && client.defaults && client.defaults.baseURL ? client.defaults.baseURL : "";
  if (!base) return url;
  if (url.startsWith("/")) return `${base}${url}`;
  return `${base}/${url}`;
}

