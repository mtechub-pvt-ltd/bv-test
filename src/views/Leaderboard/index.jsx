import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { client } from "../../configs/client";
import { Spinner } from "../../components/theme/Loader";
import BadgeIcon from "../../components/ui/BadgeIcon";
import { useTranslation } from "../../utils/useTranslation";
import { Toast } from "../../components/theme/Toast";
import { FaCrown, FaTrophy, FaArrowLeft } from "react-icons/fa6";
import { FiHeart, FiMessageSquare, FiShare2, FiAward, FiEye, FiUsers } from "react-icons/fi";
import "./leaderboard.css";

function hasUsableImage(url) {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  return /^https?:\/\//i.test(trimmed);
}

const Avatar = ({ image, username, size = "md" }) => {
  const [broken, setBroken] = useState(false);
  const initial = (username || "?").charAt(0).toUpperCase();

  if (!hasUsableImage(image) || broken) {
    return <div className={`lb-avatar ${size}`}>{initial}</div>;
  }

  return (
    <div className={`lb-avatar ${size}`}>
      <img src={image} alt="" onError={() => setBroken(true)} />
    </div>
  );
};

const RingedAvatar = ({ row, size }) => {
  const tier = row.badge_tier;
  const ringClass =
    tier === "gold" ? "gold" : tier === "blue" ? "blue" : "";

  if (!ringClass) {
    return <Avatar image={row.image} username={row.username} size={size} />;
  }

  return (
    <span className={`lb-avatar-ring ${ringClass}`}>
      <Avatar image={row.image} username={row.username} size={size} />
    </span>
  );
};

const NameWithBadge = ({ row, isYou, t }) => (
  <>
    <span className="truncate">{row.username}</span>
    {(row.badge_tier === "blue" || row.badge_tier === "gold") && (
      <BadgeIcon tier={row.badge_tier} size="sm" />
    )}
    {isYou && <span className="lb-you-chip">{t("you") || "YOU"}</span>}
  </>
);

const Leaderboard = () => {
  const { t, currentLanguage } = useTranslation();
  const navigate = useNavigate();
  const currentUser = useSelector((state) => state.user?.user);
  const currentUserId = currentUser?.id || currentUser?.user_id;
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      try {
        const { data } = await client.get("/user/leaderboard");
        if (!cancelled) setRows(data?.leaderboard || []);
      } catch (e) {
        if (!cancelled) {
          Toast("error", t("leaderboardError") || "Could not load leaderboard.");
          setRows([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { first, second, third, rest } = useMemo(() => {
    const byRank = [...rows].sort((a, b) => a.rank - b.rank);
    return {
      first: byRank.find((r) => r.rank === 1) || null,
      second: byRank.find((r) => r.rank === 2) || null,
      third: byRank.find((r) => r.rank === 3) || null,
      rest: byRank.filter((r) => r.rank > 3),
    };
  }, [rows]);

  const openProfile = (id) => navigate(`/profile/${id}`);
  const isYou = (row) =>
    currentUserId != null && String(row.id) === String(currentUserId);

  const yourRow = useMemo(() => {
    return rows.find((r) => isYou(r));
  }, [rows, currentUserId]);

  const yourRank = yourRow ? `#${yourRow.rank}` : "N/A";

  if (loading) {
    return (
      <div className="lb-page lb-loading">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="lb-page">
      <div className="mb-4">
        <button
          type="button"
          onClick={() => (window.history.state && window.history.state.idx > 0 ? navigate(-1) : navigate("/profile"))}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-gray-700 dark:text-gray-200 bg-gray-100 hover:bg-gray-200 dark:bg-dark_bg_3 dark:hover:bg-dark_bg_4 rounded-full transition-all shadow-sm hover:shadow cursor-pointer"
        >
          <FaArrowLeft className="w-3.5 h-3.5" />
          <span>{t("back") || "Back"}</span>
        </button>
      </div>

      <div className="lb-layout">
        {/* Left Sidebar */}
        <aside className="lb-sidebar">
          <div className="lb-sidebar-header">
            <h1 className="lb-sidebar-title">
              {t("leaderboard") || "LEADERBOARD"}
            </h1>
            <p className="lb-sidebar-sub">
              {t("leaderboardSubtitle") ||
                "Top creators ranked by total likes, comments, and shares on their posts."}
            </p>
          </div>

          <div className="lb-stats-stack">
            <div className="lb-stat-card">
              <span>{t("rankedCreators") || "Ranked creators"}</span>
              <strong>{rows.length || 0}</strong>
            </div>
            <div className="lb-stat-card">
              <span>{t("topSpots") || "Top spots"}</span>
              <strong>10</strong>
            </div>
            <div className="lb-stat-card is-highlight">
              <span>{t("yourRank") || "Your rank"}</span>
              <strong className="text-yellow-600 dark:text-yellow-400">{yourRank}</strong>
            </div>
          </div>

          <div className="lb-sidebar-footer">
            <div className="lb-footer-kicker">{t("medalTiers") || "MEDAL TIERS"}</div>
            <ul className="lb-tier-list">
              <li><span className="dot gold">•</span> {t("goldRank") || "Gold — Rank 1"}</li>
              <li><span className="dot silver">•</span> {t("silverRank") || "Silver — Rank 2"}</li>
              <li><span className="dot bronze">•</span> {t("bronzeRank") || "Bronze — Rank 3"}</li>
            </ul>
          </div>
        </aside>

        {/* Right Main Area */}
        <main className="lb-main">
          {rows.length === 0 ? (
            <div className="lb-empty">
              <FiAward className="w-10 h-10 text-gray-400 mx-auto mb-2 opacity-50" />
              <p>
                {t("leaderboardEmpty") ||
                  "No rankings yet. Be the first to get profile likes!"}
              </p>
            </div>
          ) : (
            <>
              {/* Top 3 Podium Cards Row */}
              {(first || second || third) && (
                <div className="lb-podium-grid">
                  {/* Card #2 (Silver) */}
                  {second && (
                    <button
                      type="button"
                      className="lb-card is-second"
                      onClick={() => openProfile(second.id)}
                    >
                      <div className="lb-card-header">#2 — {t("silver") || "SILVER"}</div>
                      <RingedAvatar row={second} size="lg" />
                      <div className="lb-card-name">
                        <NameWithBadge row={second} isYou={isYou(second)} t={t} />
                      </div>
                      <div className="lb-card-score">
                        <span className="score-val">{second.engagement_score ?? 0}</span>
                        <span className="score-lbl">{t("engagement") || "ENGAGEMENT"}</span>
                      </div>
                      <div className="lb-card-breakdown">
                        <span title="Followers"><FiUsers className="text-sky-500 inline w-3.5 h-3.5 mr-1" />{second.followers ?? 0}</span>
                        <span title="Views"><FiEye className="text-amber-500 inline w-3.5 h-3.5 mr-1" />{second.post_views ?? 0}</span>
                        <span title="Likes"><FiHeart className="text-rose-500 inline w-3.5 h-3.5 mr-1" />{second.post_likes ?? 0}</span>
                        <span title="Comments"><FiMessageSquare className="text-emerald-500 inline w-3.5 h-3.5 mr-1" />{second.post_comments ?? 0}</span>
                        <span title="Shares"><FiShare2 className="text-purple-500 inline w-3.5 h-3.5 mr-1" />{second.post_shares ?? 0}</span>
                      </div>
                    </button>
                  )}

                  {/* Card #1 (Gold / Champion) */}
                  {first && (
                    <button
                      type="button"
                      className="lb-card is-first"
                      onClick={() => openProfile(first.id)}
                    >
                      <div className="lb-card-header text-yellow-600 dark:text-yellow-400">
                        <FaCrown className="inline w-3.5 h-3.5 mr-1 text-yellow-500" />
                        #1 — {t("champion") || "CHAMPION"}
                      </div>
                      <RingedAvatar row={first} size="xl" />
                      <div className="lb-card-name">
                        <NameWithBadge row={first} isYou={isYou(first)} t={t} />
                      </div>
                      <div className="lb-card-score">
                        <span className="score-val text-yellow-600 dark:text-yellow-400">
                          {first.engagement_score ?? 0}
                        </span>
                        <span className="score-lbl">{t("engagement") || "ENGAGEMENT"}</span>
                      </div>
                      <div className="lb-card-breakdown">
                        <span title="Followers"><FiUsers className="text-sky-500 inline w-3.5 h-3.5 mr-1" />{first.followers ?? 0}</span>
                        <span title="Views"><FiEye className="text-amber-500 inline w-3.5 h-3.5 mr-1" />{first.post_views ?? 0}</span>
                        <span title="Likes"><FiHeart className="text-rose-500 inline w-3.5 h-3.5 mr-1" />{first.post_likes ?? 0}</span>
                        <span title="Comments"><FiMessageSquare className="text-emerald-500 inline w-3.5 h-3.5 mr-1" />{first.post_comments ?? 0}</span>
                        <span title="Shares"><FiShare2 className="text-purple-500 inline w-3.5 h-3.5 mr-1" />{first.post_shares ?? 0}</span>
                      </div>
                    </button>
                  )}

                  {/* Card #3 (Bronze) */}
                  {third && (
                    <button
                      type="button"
                      className="lb-card is-third"
                      onClick={() => openProfile(third.id)}
                    >
                      <div className="lb-card-header">#3 — {t("bronze") || "BRONZE"}</div>
                      <RingedAvatar row={third} size="lg" />
                      <div className="lb-card-name">
                        <NameWithBadge row={third} isYou={isYou(third)} t={t} />
                      </div>
                      <div className="lb-card-score">
                        <span className="score-val">{third.engagement_score ?? 0}</span>
                        <span className="score-lbl">{t("engagement") || "ENGAGEMENT"}</span>
                      </div>
                      <div className="lb-card-breakdown">
                        <span title="Followers"><FiUsers className="text-sky-500 inline w-3.5 h-3.5 mr-1" />{third.followers ?? 0}</span>
                        <span title="Views"><FiEye className="text-amber-500 inline w-3.5 h-3.5 mr-1" />{third.post_views ?? 0}</span>
                        <span title="Likes"><FiHeart className="text-rose-500 inline w-3.5 h-3.5 mr-1" />{third.post_likes ?? 0}</span>
                        <span title="Comments"><FiMessageSquare className="text-emerald-500 inline w-3.5 h-3.5 mr-1" />{third.post_comments ?? 0}</span>
                        <span title="Shares"><FiShare2 className="text-purple-500 inline w-3.5 h-3.5 mr-1" />{third.post_shares ?? 0}</span>
                      </div>
                    </button>
                  )}
                </div>
              )}

              {/* Table below podium */}
              {rest.length > 0 && (
                <div className="lb-table-card">
                  <div className="lb-table-head">
                    <span>{t("rank") || "RANK"}</span>
                    <span>{t("creator") || "CREATOR"}</span>
                    <span className="text-center">{t("breakdown") || "BREAKDOWN"}</span>
                    <span className="text-right">{t("engagement") || "ENGAGEMENT"}</span>
                  </div>
                  {rest.map((row) => (
                    <div
                      key={row.id}
                      role="button"
                      tabIndex={0}
                      className={[
                        "lb-table-row",
                        row.badge_tier === "gold" ? "is-gold" : "",
                        isYou(row) ? "is-you" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      onClick={() => openProfile(row.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          openProfile(row.id);
                        }
                      }}
                    >
                      <span className="lb-row-rank">#{row.rank}</span>
                      <div className="lb-row-user">
                        <RingedAvatar row={row} size="sm" />
                        <NameWithBadge row={row} isYou={isYou(row)} t={t} />
                      </div>
                      <div className="lb-row-breakdown">
                        <span title="Followers"><FiUsers className="text-sky-500 inline w-3.5 h-3.5 mr-1" />{row.followers ?? 0}</span>
                        <span title="Views"><FiEye className="text-amber-500 inline w-3.5 h-3.5 mr-1" />{row.post_views ?? 0}</span>
                        <span title="Likes"><FiHeart className="text-rose-500 inline w-3.5 h-3.5 mr-1" />{row.post_likes ?? 0}</span>
                        <span title="Comments"><FiMessageSquare className="text-emerald-500 inline w-3.5 h-3.5 mr-1" />{row.post_comments ?? 0}</span>
                        <span title="Shares"><FiShare2 className="text-purple-500 inline w-3.5 h-3.5 mr-1" />{row.post_shares ?? 0}</span>
                      </div>
                      <div className="lb-row-score">
                        <strong>{row.engagement_score ?? 0}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default Leaderboard;
