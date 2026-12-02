import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { FaArrowLeft, FaChartLine, FaLock } from "react-icons/fa";
import { getBadgeTier } from "../../utils/badgePlans";
import { useTranslation } from "../../utils/useTranslation";
import { Toast } from "../../components/theme/Toast";
import MetricLineChart from "../../components/analytics/MetricLineChart";
import TopPostsList from "../../components/analytics/TopPostsList";
import PostAnalyticsModal from "../../components/analytics/PostAnalyticsModal";
import BadgeSubscriptionModal from "../../components/modal/BadgeSubscriptionModal";
import {
  fetchCreatorAnalyticsSummary,
  fetchCreatorAnalyticsPosts,
  fetchCreatorPostAnalytics,
} from "../../services/analytics/creatorAnalytics";

const BLUE_DAY_OPTIONS = [7, 14, 30];
const GOLD_DAY_OPTIONS = [7, 14, 30, 90, 365];

const CreatorAnalytics = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { token } = useSelector((state) => state.auth);
  const user = useSelector((state) => state.user?.user);
  const badgeTier = getBadgeTier(user);

  const isGoldTier = badgeTier && String(badgeTier).toLowerCase().includes("gold");
  const isBlueTier = badgeTier && String(badgeTier).toLowerCase().includes("blue");

  const dayOptions = useMemo(
    () => (isGoldTier ? GOLD_DAY_OPTIONS : BLUE_DAY_OPTIONS),
    [isGoldTier]
  );

  const [days, setDays] = useState(30);
  const [summary, setSummary] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showBadgeModal, setShowBadgeModal] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);
  const [postDetail, setPostDetail] = useState(null);
  const [postDetailLoading, setPostDetailLoading] = useState(false);

  useEffect(() => {
    if (!token) {
      navigate("/", { replace: true });
    }
  }, [token, navigate]);

  const loadAnalytics = useCallback(async () => {
    if (!token || !badgeTier) return;
    setLoading(true);
    try {
      const summaryData = await fetchCreatorAnalyticsSummary({ token, days });
      setSummary(summaryData);
      if (isGoldTier) {
        const postsData = await fetchCreatorAnalyticsPosts({ token, days });
        setPosts(postsData?.posts || []);
      } else {
        setPosts([]);
      }
    } catch (error) {
      const msg = error?.response?.data?.message || error?.message || "Failed to load analytics";
      Toast("error", msg);
    } finally {
      setLoading(false);
    }
  }, [token, badgeTier, isGoldTier, days]);

  useEffect(() => {
    if (badgeTier) {
      loadAnalytics();
    }
  }, [badgeTier, loadAnalytics]);

  const handleViewPostAnalytics = async (post) => {
    setSelectedPost(post);
    setPostDetail(null);
    setPostDetailLoading(true);
    try {
      const detail = await fetchCreatorPostAnalytics({
        token,
        module: post.module,
        postId: post.postId,
        days,
      });
      setPostDetail(detail);
    } catch (error) {
      Toast("error", error?.response?.data?.message || "Failed to load post analytics");
      setSelectedPost(null);
    } finally {
      setPostDetailLoading(false);
    }
  };

  if (!badgeTier) {
    return (
      <div className="w-full px-4 md:px-6 py-10">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm text-gray-600 mb-6"
        >
          <FaArrowLeft /> {t("back") || "Back"}
        </button>
        <div className="rounded-2xl border border-gray-200 dark:border-gray-700 p-8 text-center bg-white dark:bg-black">
          <FaLock className="mx-auto text-3xl text-gray-400 mb-4" />
          <h1 className="text-xl font-bold mb-2">{t("creatorAnalytics") || "Analytics"}</h1>
          <p className="text-gray-500 mb-6">
            {t("analyticsLocked") || "Analytics requires a Blue or Gold badge."}
          </p>
          <button
            type="button"
            onClick={() => setShowBadgeModal(true)}
            className="px-6 py-2 rounded-lg bg-yellow-500 text-black font-semibold"
          >
            {t("getBadge") || "Get Badge"}
          </button>
        </div>
        <BadgeSubscriptionModal isOpen={showBadgeModal} onClose={() => setShowBadgeModal(false)} />
      </div>
    );
  }

  const totals = summary?.totals || { views: 0, likes: 0, comments: 0, shares: 0 };
  const series = summary?.series || [];

  return (
    <div className="w-full px-4 md:px-6 py-6 pb-16">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <Link to={`/profile/${user?.id}`} className="text-gray-500 hover:text-gray-800">
            <FaArrowLeft />
          </Link>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FaChartLine className="text-yellow-500" />
            {t("creatorAnalytics") || "Analytics"}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="border rounded-lg px-3 py-2 text-sm bg-white dark:bg-black dark:border-gray-700"
            disabled={loading}
          >
            {dayOptions.map((d) => (
              <option key={d} value={d}>
                {d} {t("days") || "days"}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <div className="rounded-xl border p-4 bg-white dark:bg-black dark:border-gray-700">
          <p className="text-xs uppercase text-gray-500">{t("views") || "Views"}</p>
          <p className="text-2xl font-bold">{totals.views}</p>
        </div>
        <div className="rounded-xl border p-4 bg-white dark:bg-black dark:border-gray-700">
          <p className="text-xs uppercase text-gray-500">{t("likes") || "Likes"}</p>
          <p className="text-2xl font-bold">{totals.likes}</p>
        </div>
        <div className="rounded-xl border p-4 bg-white dark:bg-black dark:border-gray-700">
          <p className="text-xs uppercase text-gray-500">{t("comments") || "Comments"}</p>
          <p className="text-2xl font-bold">{totals.comments}</p>
        </div>
        <div className="rounded-xl border p-4 bg-white dark:bg-black dark:border-gray-700">
          <p className="text-xs uppercase text-gray-500">{t("share") || "Shares"}</p>
          <p className="text-2xl font-bold">{totals.shares || 0}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 mb-8">
        <MetricLineChart title={t("views") || "Views"} data={series} dataKey="views" color="#3b82f6" />
        <MetricLineChart title={t("likes") || "Likes"} data={series} dataKey="likes" color="#FF6600" />
        <MetricLineChart title={t("comments") || "Comments"} data={series} dataKey="comments" color="#10b981" />
        <MetricLineChart title={t("share") || "Shares"} data={series} dataKey="shares" color="#8b5cf6" />
      </div>

      {isGoldTier && (
        <section>
          <h2 className="text-lg font-semibold mb-3">
            {t("topPerformingPosts") || "Top performing posts"}
          </h2>
          <TopPostsList
            posts={posts}
            onViewAnalytics={handleViewPostAnalytics}
            viewLabel={t("viewAnalytics") || "View analytics"}
          />
        </section>
      )}

      <PostAnalyticsModal
        isOpen={Boolean(selectedPost)}
        onClose={() => {
          setSelectedPost(null);
          setPostDetail(null);
        }}
        detail={postDetail}
        loading={postDetailLoading}
        labels={{
          postAnalytics: t("postAnalytics") || "Post analytics",
          views: t("views") || "Views",
          likes: t("likes") || "Likes",
          comments: t("comments") || "Comments",
          shares: t("share") || "Shares",
        }}
      />
    </div>
  );
};

export default CreatorAnalytics;
