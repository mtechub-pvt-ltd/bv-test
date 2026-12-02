import { useState, useCallback } from "react";
import { Toast } from "../components/theme/Toast";

/**
 * Custom hook for managing live stream share modal state and functionality
 * @param {object} config - Configuration object
 * @returns {object} Hook state and methods
 */
export const useLiveStreamShare = (config = {}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [streamData, setStreamData] = useState({
    url: config.url || "",
    title: config.title || "Watch Live Stream",
    description: config.description || "",
    platforms: config.platforms || "all", // 'all', or array of platforms
  });

  const openShareModal = useCallback(
    (url, title = "", description = "", platforms = "all") => {
      if (!url) {
        Toast("error", "Stream URL is required");
        return false;
      }

      setStreamData({
        url,
        title: title || "Watch Live Stream",
        description: description || "",
        platforms: platforms || "all",
      });

      setIsOpen(true);
      return true;
    },
    []
  );

  const closeShareModal = useCallback(() => {
    setIsOpen(false);
  }, []);

  const updateStreamData = useCallback((data) => {
    setStreamData((prev) => ({
      ...prev,
      ...data,
    }));
  }, []);

  const resetShareModal = useCallback(() => {
    setIsOpen(false);
    setStreamData({
      url: config.url || "",
      title: config.title || "Watch Live Stream",
      description: config.description || "",
      platforms: config.platforms || "all",
    });
  }, [config]);

  return {
    isOpen,
    streamData,
    openShareModal,
    closeShareModal,
    updateStreamData,
    resetShareModal,
  };
};
