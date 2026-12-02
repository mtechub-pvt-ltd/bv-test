import { Toast } from "../components/theme/Toast";
import { getPostUrl } from "./getPostUrl";

export const copyLink = async (target, moduleType) => {
  if (!target) {
    Toast("error", "Nothing to copy");
    return;
  }

  let finalLink = "";

  if (typeof target === "object") {
    finalLink = getPostUrl(target, moduleType);
  } else if (typeof target === "string") {
    // If string is already a website path or full URL
    if (target.startsWith("http://") || target.startsWith("https://") || target.startsWith("/")) {
      finalLink = target.startsWith("/") ? `${window.location.origin}${target}` : target;
    } else {
      finalLink = target;
    }
  }

  if (!finalLink && typeof window !== "undefined") {
    finalLink = window.location.href;
  }

  const copyToClipboard = async (text) => {
    // 1. Try modern Navigator API
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (err) {
        console.error("Navigator clipboard failed:", err);
      }
    }

    // 2. Fallback to older execCommand approach
    try {
      const textArea = document.createElement("textarea");
      textArea.value = text;

      // Ensure the textarea is off-screen but still part of the DOM
      textArea.style.position = "fixed";
      textArea.style.left = "-999999px";
      textArea.style.top = "-999999px";
      document.body.appendChild(textArea);

      textArea.focus();
      textArea.select();

      const successful = document.execCommand('copy');
      document.body.removeChild(textArea);
      return successful;
    } catch (err) {
      console.error("Fallback copy failed:", err);
      return false;
    }
  };

  const success = await copyToClipboard(finalLink);

  if (success) {
    Toast("success", "Link copied to clipboard");
  } else {
    Toast("error", "Failed to copy link");
  }
};
