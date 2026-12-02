import React from "react";
import { FaRegThumbsUp, FaThumbsUp, FaRegComment } from "react-icons/fa6";

const formatCount = (n) => {
  const num = Number(n) || 0;
  if (num >= 1000000) return `${(num / 1000000).toFixed(1).replace(/\.0$/, "")}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(num >= 10000 ? 0 : 1).replace(/\.0$/, "")}k`;
  return String(num);
};

const ItemStats = ({ likes = 0, comments = 0, isLiked = false, onLike, onCommentsClick, date = null, className = "", compact = false, hideComments = false }) => {
  const formatDate = (d) => {
    if (!d) return null;
    try {
      const dt = new Date(d);
      if (isNaN(dt)) return String(d);
      return dt.toLocaleString();
    } catch (e) {
      return String(d);
    }
  };
  const dateStr = formatDate(date);
  const circleSize = compact ? "w-6 h-6" : "w-8 h-8";
  const iconSize = compact ? "w-3 h-3" : "w-4 h-4";
  const textClass = compact ? "text-xs" : "text-sm";

  return (
    <div className={`flex items-center ${compact ? "gap-2" : "gap-3"} ${className}`}>
      <button
        type="button"
        onClick={onLike}
        className={`flex items-center ${compact ? "gap-1" : "gap-2"} ${textClass} text-gray-700 hover:text-gray-900`}
        aria-pressed={isLiked}
      >
        <span className={`inline-flex items-center justify-center ${circleSize} rounded-full ${isLiked ? "bg-yellow-50" : "bg-gray-100"}`}>
          {isLiked ? (
            <FaThumbsUp className={`${iconSize} text-yellow-500`} />
          ) : (
            <FaRegThumbsUp className={`${iconSize} text-gray-600`} />
          )}
        </span>
        <span className={`${textClass} font-medium text-gray-700 dark:text-white`}>{formatCount(likes)}</span>
      </button>

      {!hideComments && (
        <button type="button" onClick={onCommentsClick} className={`flex items-center ${compact ? "gap-1" : "gap-2"} ${textClass} text-gray-700 hover:text-gray-900`}>
          <span className={`inline-flex items-center justify-center ${circleSize} rounded-full bg-gray-100`}>
            <FaRegComment className={`${iconSize} text-gray-600`} />
          </span>
          <span className={`${textClass} font-medium text-gray-700 dark:text-white`}>{formatCount(comments)}</span>
        </button>
      )}
      {dateStr && <div className={`${compact ? "text-xs" : "text-sm"} text-gray-600 ml-3`}>{dateStr}</div>}
    </div>
  );
};

export default ItemStats;
