import React from "react";
import { Link } from "react-router-dom";
import { FiEye, FiHeart, FiMessageSquare, FiBarChart2, FiImage, FiShare2 } from "react-icons/fi";
import { copyLink } from "../../utils/copyLink";
import { useTranslation } from "../../utils/useTranslation";

const MODULE_LABELS = {
  videoMania: "VideoMania",
  picTours: "PicTours",
  onNews: "OnNews",
  qafi: "QAFI",
  ebic: "Ebic",
  openLetters: "Open Letters",
  mondoMarket: "MondoMarket",
  sports: "SportSpots",
  cinematic: "Cinematic",
  fanStarZone: "Fan Star",
  tvProgmax: "TV ProgMax",
  kidVids: "Kids Vids",
  learningAndHobbies: "InterLearning",
};

export default function TopPostsList({ posts, onViewAnalytics, viewLabel }) {
  const { t } = useTranslation();

  if (!posts?.length) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-200 dark:border-gray-800 p-8 text-center bg-gray-50/50 dark:bg-black/40">
        <FiBarChart2 className="w-8 h-8 text-gray-400 mx-auto mb-2 opacity-50" />
        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
          {t("noPostsEngagement") || "No posts with engagement in this period."}
        </p>
      </div>
    );
  }

  const handleShare = (e, href) => {
    e.stopPropagation();
    e.preventDefault();
    const linkToShare = href ? `${window.location.origin}${href}` : window.location.href;
    copyLink(linkToShare);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {posts.map((post, idx) => {
        const href =
          post.routeSlug && post.postId
            ? `/post/${encodeURIComponent(post.routeSlug)}/${post.postId}`
            : null;
        const label = MODULE_LABELS[post.module] || post.module;
        const rank = idx + 1;

        return (
          <div
            key={`${post.module}-${post.postId}`}
            className="group relative rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-dark_bg_5 p-4 shadow-sm hover:shadow-lg hover:border-yellow-500 dark:hover:border-yellow-500 transition-all duration-200 flex flex-col justify-between"
          >
            {/* Header: Rank + Image + Details */}
            <div>
              <div className="flex items-start gap-3 mb-3">
                {/* Thumbnail */}
                <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-gray-100 dark:bg-black flex-shrink-0 border border-gray-200 dark:border-gray-700">
                  {post.image ? (
                    <img
                      src={post.image}
                      alt={post.title || label}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 p-1">
                      <FiImage className="w-5 h-5 mb-0.5 opacity-60" />
                      <span className="text-[9px] uppercase font-bold tracking-tight text-center truncate w-full px-0.5">
                        {label}
                      </span>
                    </div>
                  )}

                  {/* Rank Badge overlay */}
                  <span className="absolute top-1 left-1 bg-black/75 backdrop-blur-sm text-white font-bold text-[10px] px-1.5 py-0.2 rounded-md">
                    #{rank}
                  </span>
                </div>

                {/* Module Tag & Title */}
                <div className="min-w-0 flex-1">
                  <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-yellow-700 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-950/40 px-2 py-0.5 rounded-md mb-1 border border-yellow-200/60 dark:border-yellow-800/40">
                    {label}
                  </span>
                  {href ? (
                    <Link
                      to={href}
                      className="block text-sm font-semibold text-gray-900 dark:text-gray-100 line-clamp-2 hover:text-yellow-600 dark:hover:text-yellow-400 transition-colors leading-snug"
                    >
                      {post.title || `Post #${post.postId}`}
                    </Link>
                  ) : (
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 line-clamp-2 leading-snug">
                      {post.title || `Post #${post.postId}`}
                    </h3>
                  )}
                </div>
              </div>

              {/* Engagement Stats Pills */}
              <div className="grid grid-cols-4 gap-1.5 pt-2.5 border-t border-gray-100 dark:border-gray-800">
                <div className="flex items-center justify-center gap-1 text-xs text-gray-700 dark:text-gray-300 bg-gray-100/80 dark:bg-black py-1 px-1.5 rounded-lg border border-gray-200/60 dark:border-gray-700/60" title="Views">
                  <FiEye className="w-3.5 h-3.5 text-blue-500 flex-shrink-0" />
                  <span className="font-semibold text-gray-900 dark:text-gray-100 truncate">
                    {post.views || 0}
                  </span>
                </div>

                <div className="flex items-center justify-center gap-1 text-xs text-gray-700 dark:text-gray-300 bg-gray-100/80 dark:bg-black py-1 px-1.5 rounded-lg border border-gray-200/60 dark:border-gray-700/60" title="Likes">
                  <FiHeart className="w-3.5 h-3.5 text-rose-500 flex-shrink-0" />
                  <span className="font-semibold text-gray-900 dark:text-gray-100 truncate">
                    {post.likes || 0}
                  </span>
                </div>

                <div className="flex items-center justify-center gap-1 text-xs text-gray-700 dark:text-gray-300 bg-gray-100/80 dark:bg-black py-1 px-1.5 rounded-lg border border-gray-200/60 dark:border-gray-700/60" title="Comments">
                  <FiMessageSquare className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                  <span className="font-semibold text-gray-900 dark:text-gray-100 truncate">
                    {post.comments || 0}
                  </span>
                </div>

                <div className="flex items-center justify-center gap-1 text-xs text-gray-700 dark:text-gray-300 bg-gray-100/80 dark:bg-black py-1 px-1.5 rounded-lg border border-gray-200/60 dark:border-gray-700/60" title="Shares">
                  <FiShare2 className="w-3.5 h-3.5 text-purple-500 flex-shrink-0" />
                  <span className="font-semibold text-gray-900 dark:text-gray-100 truncate">
                    {post.shares || 0}
                  </span>
                </div>
              </div>
            </div>

            {/* Action Button */}
            <button
              type="button"
              onClick={() => onViewAnalytics(post)}
              className="mt-4 w-full py-2.5 px-3 rounded-xl bg-yellow-500 hover:bg-yellow-600 text-black font-semibold text-xs flex items-center justify-center gap-1.5 transition-all duration-200 shadow-sm hover:shadow active:scale-[0.98]"
            >
              <FiBarChart2 className="w-3.5 h-3.5" />
              <span>{viewLabel}</span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
