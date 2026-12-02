/**
 * Live Stream Share Utilities
 * Helper functions for generating social media share URLs
 */

/**
 * Generate a Facebook share URL
 * @param {string} streamUrl - The URL of the live stream
 * @param {string} title - Stream title
 * @param {string} description - Stream description
 * @returns {string} Facebook share URL
 */
export const generateFacebookShareUrl = (streamUrl, title = "", description = "") => {
  const params = new URLSearchParams({
    u: streamUrl,
    quote: title || description || streamUrl,
  });
  return `https://www.facebook.com/sharer/sharer.php?${params.toString()}`;
};

/**
 * Generate a Twitter share URL
 * @param {string} streamUrl - The URL of the live stream
 * @param {string} title - Stream title
 * @param {string} hashtags - Hashtags (comma-separated)
 * @returns {string} Twitter share URL
 */
export const generateTwitterShareUrl = (streamUrl, title = "", hashtags = "") => {
  const text = title ? `${title} ${streamUrl}` : streamUrl;
  const params = new URLSearchParams({
    url: streamUrl,
    text: text,
    ...(hashtags && { hashtags }),
  });
  return `https://twitter.com/intent/tweet?${params.toString()}`;
};

/**
 * Generate a WhatsApp share URL
 * @param {string} streamUrl - The URL of the live stream
 * @param {string} title - Stream title
 * @param {string} description - Stream description
 * @returns {string} WhatsApp share URL
 */
export const generateWhatsAppShareUrl = (streamUrl, title = "", description = "") => {
  const message = title
    ? `${title}\n${description}\n${streamUrl}`
    : `${description}\n${streamUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
};

/**
 * Generate a LinkedIn share URL
 * @param {string} streamUrl - The URL of the live stream
 * @returns {string} LinkedIn share URL
 */
export const generateLinkedInShareUrl = (streamUrl) => {
  const params = new URLSearchParams({
    url: streamUrl,
  });
  return `https://www.linkedin.com/sharing/share-offsite/?${params.toString()}`;
};

/**
 * Generate an email share URL
 * @param {string} streamUrl - The URL of the live stream
 * @param {string} title - Stream title
 * @param {string} description - Stream description
 * @returns {string} Email share URL
 */
export const generateEmailShareUrl = (streamUrl, title = "", description = "") => {
  const subject = title || "Check out this live stream!";
  const body = description
    ? `${description}\n\nWatch here: ${streamUrl}`
    : `Watch this live stream: ${streamUrl}`;

  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
};

/**
 * Open share URL in a new window
 * @param {string} url - The share URL
 * @param {string} title - Window title
 * @param {number} width - Window width
 * @param {number} height - Window height
 */
export const openShareWindow = (
  url,
  title = "Share",
  width = 600,
  height = 400
) => {
  const left = (window.innerWidth - width) / 2;
  const top = (window.innerHeight - height) / 2;
  window.open(
    url,
    title,
    `width=${width},height=${height},left=${left},top=${top}`
  );
};

/**
 * Generate multiple share URLs at once
 * @param {string} streamUrl - The URL of the live stream
 * @param {object} options - Configuration options
 * @returns {object} Object with all share URLs
 */
export const generateAllShareUrls = (
  streamUrl,
  {
    title = "",
    description = "",
    hashtags = "",
  } = {}
) => {
  return {
    facebook: generateFacebookShareUrl(streamUrl, title, description),
    twitter: generateTwitterShareUrl(streamUrl, title, hashtags),
    whatsapp: generateWhatsAppShareUrl(streamUrl, title, description),
    linkedin: generateLinkedInShareUrl(streamUrl),
    email: generateEmailShareUrl(streamUrl, title, description),
    direct: streamUrl,
  };
};

/**
 * Share to a specific platform
 * @param {string} platform - Platform name (facebook, twitter, whatsapp, linkedin, email)
 * @param {string} streamUrl - The URL of the live stream
 * @param {object} options - Configuration options
 */
export const shareToSocialPlatform = (
  platform,
  streamUrl,
  {
    title = "",
    description = "",
    hashtags = "",
  } = {}
) => {
  let shareUrl;

  switch (platform.toLowerCase()) {
    case "facebook":
      shareUrl = generateFacebookShareUrl(streamUrl, title, description);
      break;
    case "twitter":
    case "x":
      shareUrl = generateTwitterShareUrl(streamUrl, title, hashtags);
      break;
    case "whatsapp":
      shareUrl = generateWhatsAppShareUrl(streamUrl, title, description);
      break;
    case "linkedin":
      shareUrl = generateLinkedInShareUrl(streamUrl);
      break;
    case "email":
      shareUrl = generateEmailShareUrl(streamUrl, title, description);
      break;
    default:
      return null;
  }

  openShareWindow(shareUrl, `Share on ${platform}`);
  return shareUrl;
};
