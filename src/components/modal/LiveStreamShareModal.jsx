import React, { useState } from "react";
import { useSelector } from "react-redux";
import {
  FaFacebook,
  FaTwitter,
  FaWhatsapp,
  FaLinkedin,
  FaEnvelope,
  FaCopy,
  FaCheck,
} from "react-icons/fa6";
import Modal from "./Modal";
import { useTranslation } from "../../utils/useTranslation";
import { Toast } from "../theme/Toast";
import { copyLink } from "../../utils/copyLink";

const LiveStreamShareModal = ({
  isOpen,
  onClose,
  streamUrl,
  streamTitle = "Watch Live Stream",
  streamDescription = "",
  platform = "all", // 'all', 'facebook', 'twitter', 'whatsapp', 'linkedin', 'email', 'copy'
}) => {
  const { t } = useTranslation();
  const { textColor } = useSelector((state) => state.theme);
  const [copiedPlatform, setCopiedPlatform] = useState(null);

  const shareConfigs = {
    facebook: {
      name: "Facebook",
      icon: FaFacebook,
      color: "text-blue-600",
      bgColor: "bg-blue-50 dark:bg-blue-900/20",
      hoverColor: "hover:bg-blue-100 dark:hover:bg-blue-900/40",
      getUrl: (url, title, desc) =>
        `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(title)}`,
    },
    twitter: {
      name: "Twitter / X",
      icon: FaTwitter,
      color: "text-black dark:text-white",
      bgColor: "bg-gray-50 dark:bg-gray-900/20",
      hoverColor: "hover:bg-gray-100 dark:hover:bg-gray-900/40",
      getUrl: (url, title, desc) =>
        `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`,
    },
    whatsapp: {
      name: "WhatsApp",
      icon: FaWhatsapp,
      color: "text-green-600",
      bgColor: "bg-green-50 dark:bg-green-900/20",
      hoverColor: "hover:bg-green-100 dark:hover:bg-green-900/40",
      getUrl: (url, title, desc) =>
        `https://wa.me/?text=${encodeURIComponent(title + " " + url)}`,
    },
    linkedin: {
      name: "LinkedIn",
      icon: FaLinkedin,
      color: "text-blue-700",
      bgColor: "bg-blue-50 dark:bg-blue-900/20",
      hoverColor: "hover:bg-blue-100 dark:hover:bg-blue-900/40",
      getUrl: (url, title, desc) =>
        `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
    },
    email: {
      name: "Email",
      icon: FaEnvelope,
      color: "text-red-600",
      bgColor: "bg-red-50 dark:bg-red-900/20",
      hoverColor: "hover:bg-red-100 dark:hover:bg-red-900/40",
      getUrl: (url, title, desc) =>
        `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(desc + "\n\n" + url)}`,
    },
  };

  const handleShare = (platformKey) => {
    if (!streamUrl) {
      Toast("error", t("pleaseProvideLiveStreamUrl") || "Please provide a live stream URL");
      return;
    }

    if (platformKey === "copy") {
      // Handle copy to clipboard
      navigator.clipboard.writeText(streamUrl).then(() => {
        Toast("success", t("linkCopied") || "Link copied to clipboard!");
        setCopiedPlatform("copy");
        setTimeout(() => setCopiedPlatform(null), 2000);
      }).catch(() => {
        // Fallback if clipboard API fails
        copyLink(streamUrl);
        setCopiedPlatform("copy");
        setTimeout(() => setCopiedPlatform(null), 2000);
      });
      return;
    }

    if (platformKey === "email") {
      // Handle email sharing with standard location redirect for reliability
      const subject = encodeURIComponent(streamTitle);
      const body = encodeURIComponent(`${streamDescription}\n\nJoin the stream here: ${streamUrl}`);
      const mailtoLink = `mailto:?subject=${subject}&body=${body}`;
      
      window.location.href = mailtoLink;
      Toast("success", t("openingEmailClient") || "Opening email client...");
      return;
    }

    const config = shareConfigs[platformKey];
    if (!config) return;

    const shareUrl = config.getUrl(streamUrl, streamTitle, streamDescription);
    window.open(shareUrl, "_blank", "width=600,height=400");
    Toast("success", `${t("sharing") || "Sharing"} on ${config.name}...`);
  };

  const getPlatformsToShow = () => {
    if (platform === "all") {
      return Object.keys(shareConfigs);
    }
    return Array.isArray(platform) ? platform : [platform];
  };

  const platformsToShow = getPlatformsToShow();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t("shareStream") || "Share Live Stream"}
    >
      <div className="space-y-4">
        {/* Stream Info Display */}
        <div className="p-4 bg-gray-50 dark:bg-dark_bg_3 rounded-xl border border-gray-100 dark:border-gray-800 shadow-inner">
          <h3 className={`font-bold text-lg ${textColor} line-clamp-1`}>
            {streamTitle}
          </h3>
          {streamDescription && (
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
              {streamDescription}
            </p>
          )}
          <div className="mt-3 p-2 bg-white dark:bg-dark_bg_4 rounded border border-gray-200 dark:border-gray-700">
             <p className="text-[10px] text-gray-400 dark:text-gray-500 break-all leading-tight italic">
              {streamUrl}
            </p>
          </div>
        </div>

        {/* Share Options */}
        <div className="space-y-2">
          <label className={`block text-sm font-medium ${textColor}`}>
            {t("shareOn") || "Share On"}
          </label>
          <div className="grid grid-cols-2 gap-2">
            {platformsToShow.map((platformKey) => {
              const config = shareConfigs[platformKey];
              if (!config) return null;

              const Icon = config.icon;
              const isCopied = copiedPlatform === platformKey;
              const isEmail = platformKey === "email";

              const commonClasses = `flex items-center justify-center gap-2 p-3 rounded-lg transition-all duration-200 ${
                config.bgColor
              } ${config.hoverColor} border border-gray-200 dark:border-gray-700 ${
                isCopied ? "ring-2 ring-green-500" : ""
              }`;

              if (isEmail) {
                const subject = encodeURIComponent(streamTitle);
                const body = encodeURIComponent(`${streamDescription}\n\nJoin the stream here: ${streamUrl}`);
                const mailtoLink = `mailto:?subject=${subject}&body=${body}`;

                return (
                  <a
                    key={platformKey}
                    href={mailtoLink}
                    onClick={() => Toast("success", t("openingEmailClient") || "Opening email client...")}
                    className={commonClasses}
                    title={config.name}
                  >
                    <Icon className={`h-5 w-5 ${config.color}`} />
                    <span className={`text-sm font-medium ${textColor} hidden sm:inline`}>
                      {config.name}
                    </span>
                  </a>
                );
              }

              return (
                <button
                  key={platformKey}
                  onClick={() => handleShare(platformKey)}
                  className={commonClasses}
                  title={config.name}
                >
                  {isCopied ? (
                    <FaCheck className="text-green-600 h-5 w-5" />
                  ) : (
                    <Icon className={`h-5 w-5 ${config.color}`} />
                  )}
                  <span className={`text-sm font-medium ${textColor} hidden sm:inline`}>
                    {config.name}
                  </span>
                </button>
              );
            })}

            {/* Copy Link Button */}
            <button
              onClick={() => handleShare("copy")}
              className={`flex items-center justify-center gap-2 p-3 rounded-lg transition-all duration-200 bg-gray-50 dark:bg-gray-900/20 hover:bg-gray-100 dark:hover:bg-gray-900/40 border border-gray-200 dark:border-gray-700 ${
                copiedPlatform === "copy" ? "ring-2 ring-green-500" : ""
              }`}
              title="Copy Link"
            >
              {copiedPlatform === "copy" ? (
                <FaCheck className="text-green-600 h-5 w-5" />
              ) : (
                <FaCopy className={`h-5 w-5 ${textColor}`} />
              )}
              <span className={`text-sm font-medium ${textColor} hidden sm:inline`}>
                {copiedPlatform === "copy" ? t("copied") || "Copied" : t("copy") || "Copy"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default LiveStreamShareModal;
