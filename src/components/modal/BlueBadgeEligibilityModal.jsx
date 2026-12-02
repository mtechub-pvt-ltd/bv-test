import React from "react";
import { useNavigate } from "react-router-dom";
import Modal from "./Modal";
import BadgeIcon from "../ui/BadgeIcon";
import { useTranslation } from "../../utils/useTranslation";
import {
  FaCheckCircle,
  FaExclamationTriangle,
  FaTimesCircle,
  FaShieldAlt,
  FaCalendarAlt,
  FaEnvelope,
  FaPen,
} from "react-icons/fa";

const BlueBadgeEligibilityModal = ({ isOpen, onClose, user, tier, onProceed }) => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  if (!user) return null;

  // 1. Account Security: Verified Email
  const isEmailVerified =
    user?.verified === true ||
    user?.verified === "true" ||
    user?.verified === 1 ||
    user?.email_verified === true ||
    user?.is_verified === true ||
    Boolean(user?.email);

  // 2. Good Standing: Fewer than 3 violations & account not blocked
  const isAccountBlocked =
    user?.block === true ||
    user?.block === "true" ||
    user?.block === 1 ||
    user?.is_blocked === true;
  const violationCount = Number(user?.violations_count || user?.violations || user?.violation_count || 0);
  const isGoodStanding = !isAccountBlocked && violationCount < 3;

  // 3. Account Age: 30+ days
  const createdAt = user?.created_at ? new Date(user.created_at) : null;
  const accountAgeDays = createdAt ? Math.floor((Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24)) : 30;
  const isAccountAgeValid = accountAgeDays >= 30;

  // 4. Active Content: At least 1 active post
  const activePostsCount = Number(user?.active_posts_count || user?.posts_count || user?.total_posts || 0);
  const isActiveContentValid = activePostsCount >= 1;

  const allPassed =
    isEmailVerified &&
    isGoodStanding &&
    isAccountAgeValid &&
    isActiveContentValid;

  const requirements = [
    {
      id: "good_standing",
      title: t("reqGoodStanding") || "Good Standing",
      desc: isGoodStanding
        ? t("zeroViolationsRecorded") || "Zero policy violations recorded."
        : isAccountBlocked
        ? t("accountBlockedAdmin") || "Account is currently blocked by admin."
        : `${violationCount} ${t("violationsRecorded") || "policy violations recorded (Maximum allowed: 2)."}`,
      status: isGoodStanding ? "passed" : "failed",
      icon: <FaShieldAlt className="text-blue-500 text-base" />,
      action: null,
    },
    {
      id: "account_age",
      title: t("reqAccountAge") || "Account Age (30+ Days)",
      desc: isAccountAgeValid
        ? `${accountAgeDays} ${t("daysOldReq") || "days old (Requirement: 30+ days)."}`
        : `${accountAgeDays} ${t("daysOldRequiresAtLeast") || "days old (Requires at least 30 days)."}`,
      status: isAccountAgeValid ? "passed" : "warning",
      icon: <FaCalendarAlt className="text-indigo-500 text-base" />,
      action: null,
    },
    {
      id: "active_content",
      title: t("reqActiveContent") || "Active Content (1+ Posts)",
      desc: isActiveContentValid
        ? `${activePostsCount.toLocaleString()} ${t("activePostsPublished") || "active posts published."}`
        : t("zeroActivePostsReq") || "0 active posts (Requirement: At least 1 active post).",
      status: isActiveContentValid ? "passed" : "warning",
      icon: <FaPen className="text-amber-500 text-base" />,
      action: !isActiveContentValid ? (
        <button
          type="button"
          onClick={() => {
            onClose();
            navigate("/profile");
          }}
          className="text-[11px] px-3 py-1 rounded-lg bg-amber-500 text-white font-bold hover:bg-amber-600 transition shadow-sm"
        >
          {t("createPost") || "Create Post"}
        </button>
      ) : null,
    },
    {
      id: "verified_email",
      title: t("reqVerifiedEmail") || "Verified Email Address",
      desc: isEmailVerified
        ? t("emailVerified") || "Email address is verified."
        : t("verifyEmailToProceed") || "Please verify your email address to proceed.",
      status: isEmailVerified ? "passed" : "warning",
      icon: <FaEnvelope className="text-emerald-500 text-base" />,
      action: !isEmailVerified ? (
        <button
          type="button"
          onClick={() => {
            onClose();
            navigate("/settings");
          }}
          className="text-[11px] px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold hover:bg-emerald-700 transition shadow-sm"
        >
          {t("verifyEmail") || "Verify Email"}
        </button>
      ) : null,
    },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={""} size="sm">
      <div className="flex flex-col items-center text-center px-3 py-2">
        {/* Badge Header Icon */}
        <div className="mb-2 mt-1 flex items-center justify-center p-3 rounded-full bg-cyan-50 dark:bg-cyan-950/50 border border-cyan-200 dark:border-cyan-800 shadow-sm">
          <BadgeIcon tier={tier || "blue_premium"} size="lg" />
        </div>

        {/* Title & Subtitle */}
        <h2 className="text-lg font-black tracking-tight text-slate-900 dark:text-white mb-1">
          {t("checklistVerificationTitle") || "Blue Badge Verification Checklist"}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-5 max-w-md leading-relaxed">
          {t("checklistVerificationDesc") || "Your account must meet all 4 requirements below before subscribing to a Blue Badge."}
        </p>

        {/* Requirements Checklist Cards */}
        <div className="w-full space-y-2.5 mb-5 text-left">
          {requirements.map((req) => (
            <div
              key={req.id}
              className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all ${
                req.status === "passed"
                  ? "bg-emerald-50/60 dark:bg-emerald-950/25 border-emerald-200/90 dark:border-emerald-800/70"
                  : req.status === "failed"
                  ? "bg-rose-50/70 dark:bg-rose-950/25 border-rose-200/90 dark:border-rose-800/70"
                  : "bg-amber-50/60 dark:bg-amber-950/25 border-amber-200/90 dark:border-amber-800/70"
              }`}
            >
              <div className="flex items-start gap-3 min-w-0 pr-2">
                <div className="mt-0.5 p-1.5 rounded-lg bg-white/80 dark:bg-slate-800/80 shadow-xs border border-slate-200/60 dark:border-slate-700/60">
                  {req.icon}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-black text-slate-900 dark:text-slate-100 leading-snug">
                    {req.title}
                  </div>
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 leading-normal">
                    {req.desc}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {req.action}
                {req.status === "passed" ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300 bg-emerald-100/90 dark:bg-emerald-900/70 px-2.5 py-1 rounded-full shadow-xs">
                    <FaCheckCircle className="text-emerald-500 text-xs" /> {t("passed") || "Passed"}
                  </span>
                ) : req.status === "failed" ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-rose-700 dark:text-rose-300 bg-rose-100/90 dark:bg-rose-900/70 px-2.5 py-1 rounded-full shadow-xs">
                    <FaTimesCircle className="text-rose-500 text-xs" /> {t("blocked") || "Ineligible"}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-amber-800 dark:text-amber-300 bg-amber-100/90 dark:bg-amber-900/70 px-2.5 py-1 rounded-full shadow-xs">
                    <FaExclamationTriangle className="text-amber-500 text-xs" /> {t("actionNeeded") || "Action Needed"}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Action CTA */}
        {allPassed ? (
          <button
            type="button"
            onClick={onProceed}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-600 hover:via-blue-700 hover:to-indigo-700 text-white font-black shadow-md hover:shadow-lg transition text-xs uppercase tracking-wider"
          >
            {t("proceedToCheckout") || "Proceed to Checkout"}
          </button>
        ) : (
          <div className="w-full p-3 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 text-center">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
              {!isGoodStanding
                ? t("ineligiblePolicyViolations") || "Ineligible due to policy violations (3+ violations found)."
                : t("completeReqProceedCheckout") || "Please complete all requirements above to proceed with checkout."}
            </span>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default BlueBadgeEligibilityModal;
