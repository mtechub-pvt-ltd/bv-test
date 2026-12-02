import React from "react";
import Modal from "../modal/Modal";
import MetricLineChart from "./MetricLineChart";

export default function PostAnalyticsModal({ isOpen, onClose, detail, loading, labels }) {
  const series = detail?.series || [];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={labels?.postAnalytics || "Post analytics"}>
      {loading ? (
        <p className="text-sm text-gray-500">Loading...</p>
      ) : detail ? (
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3">
            {detail.image ? (
              <img
                src={detail.image}
                alt={detail.title || "Post"}
                className="w-16 h-16 rounded-lg object-cover flex-shrink-0 bg-gray-100"
              />
            ) : null}
            <div className="min-w-0">
              <p className="text-xs uppercase text-gray-500">{detail.module}</p>
              <p className="font-semibold text-gray-900 dark:text-gray-100 line-clamp-2">
                {detail.title || `Post #${detail.postId}`}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                {detail.totals?.views ?? 0} views · {detail.totals?.likes ?? 0} likes ·{" "}
                {detail.totals?.comments ?? 0} comments · {detail.totals?.shares ?? 0} shares
              </p>
            </div>
          </div>
          <MetricLineChart title={labels?.views || "Views"} data={series} dataKey="views" color="#3b82f6" />
          <MetricLineChart title={labels?.likes || "Likes"} data={series} dataKey="likes" color="#FF6600" />
          <MetricLineChart title={labels?.comments || "Comments"} data={series} dataKey="comments" color="#10b981" />
          <MetricLineChart title={labels?.shares || "Shares"} data={series} dataKey="shares" color="#8b5cf6" />
        </div>
      ) : (
        <p className="text-sm text-gray-500">No data available.</p>
      )}
    </Modal>
  );
}
