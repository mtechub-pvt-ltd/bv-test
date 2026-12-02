import React from "react";
import Modal from "./Modal";
import BlueBadgeEligibilityModal from "./BlueBadgeEligibilityModal";
import GoldBadgeVerificationModal from "./GoldBadgeVerificationModal";
import { fetchGoldBadgeStatus } from "../../services/goldBadge";
import { useDispatch, useSelector } from "react-redux";
import { createCheckoutSession } from "../../app/features/payments";
import { Toast } from "../theme/Toast";
import BadgeIcon from "../ui/BadgeIcon";
import { useTranslation } from "../../utils/useTranslation";
import {
  BADGE_PLANS,
  getBadgeTier,
  isActiveBadgePlan,
  isLowerBadgeTier,
} from "../../utils/badgePlans";

const BADGE_FEATURES = {
  blue: [
    { labelKey: "badgeFeatSearch", valueKey: "badgeBlueSearch" },
    { labelKey: "badgeFeatSecurity", valueKey: "badgeBlueSecurity" },
    { labelKey: "badgeFeatLive", valueKey: "badgeBlueLive" },
    { labelKey: "badgeFeatAnalytics", valueKey: "badgeBlueAnalytics" },
    { labelKey: "badgeFeatUpload", valueKey: "badgeBlueUpload" },
    { labelKey: "badgeFeatRecognition", valueKey: "badgeBlueRecognition" },
  ],
  gold: [
    { labelKey: "badgeFeatSearch", valueKey: "badgeGoldSearch" },
    { labelKey: "badgeFeatSecurity", valueKey: "badgeGoldSecurity" },
    { labelKey: "badgeFeatLive", valueKey: "badgeGoldLive" },
    { labelKey: "badgeFeatAnalytics", valueKey: "badgeGoldAnalytics" },
    { labelKey: "badgeFeatUpload", valueKey: "badgeGoldUpload" },
    { labelKey: "badgeFeatRecognition", valueKey: "badgeGoldRecognition" },
  ],
};

const StatusIndicator = ({ type, text, colorClass = "" }) => {
  if (type === "cross") {
    return (
      <div className="flex flex-col items-center justify-center gap-1 py-1">
        <svg className="w-4 h-4 text-red-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" />
        </svg>
        {text && <span className="text-[10px] text-gray-400 dark:text-gray-500 font-semibold uppercase tracking-wider">{text}</span>}
      </div>
    );
  }
  if (type === "check") {
    return (
      <div className="flex items-center justify-center py-1">
        {text && <span className={`text-[10px] font-semibold uppercase tracking-wider ${colorClass}`}>{text}</span>}
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center justify-center py-1">
      <span className={`text-[12px] font-bold ${colorClass}`}>
        {text}
      </span>
    </div>
  );
};

const BadgeSubscriptionModal = ({ isOpen, onClose }) => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { token } = useSelector((state) => state.auth);
  const user = useSelector((state) => state.user?.user);
  const [showEligibilityModal, setShowEligibilityModal] = React.useState(false);
  const [eligibilityTier, setEligibilityTier] = React.useState("blue_premium");
  const [planType, setPlanType] = React.useState("annual");
  const [loadingTier, setLoadingTier] = React.useState(null);
  const openingCheckoutRef = React.useRef(false);
  const currentBadgeTier = getBadgeTier(user);

  const proceedToCheckout = async (tier) => {
    if (openingCheckoutRef.current) return;
    const selectedPlanKey = BADGE_PLANS[tier][planType].key;
    openingCheckoutRef.current = true;
    setLoadingTier(tier);

    try {
      const currentPath = `${window.location.pathname}${window.location.search}${window.location.hash || ""}`;
      const baseUrl = window.location.origin + window.location.pathname;
      const encodedReturnPath = encodeURIComponent(currentPath);

      const checkoutPayload = {
        lookupKey: selectedPlanKey,
        successUrl: `${baseUrl}?success=true&session_id={CHECKOUT_SESSION_ID}&plan_id=${selectedPlanKey}&return_path=${encodedReturnPath}`,
        cancelUrl: `${baseUrl}?cancel=true&return_path=${encodedReturnPath}`,
      };

      const result = await dispatch(
        createCheckoutSession({ token, payload: checkoutPayload })
      ).unwrap();

      if (result?.success && result?.result?.url) {
        onClose();
        setShowEligibilityModal(false);
        window.location.href = result.result.url;
      } else {
        Toast("error", result?.message || t("failedToInitiatePayment"));
      }
    } catch (error) {
      console.error("Badge subscription error:", error);
      Toast("error", error?.message || t("errorDuringSubscription"));
    } finally {
      openingCheckoutRef.current = false;
      setLoadingTier(null);
    }
  };

  const [showGoldModal, setShowGoldModal] = React.useState(false);
  const [goldModalTier, setGoldModalTier] = React.useState("gold_premium");

  const [goldBadgeStatus, setGoldBadgeStatus] = React.useState(null);

  React.useEffect(() => {
    if (isOpen && token) {
      fetchGoldBadgeStatus({ token })
        .then((res) => setGoldBadgeStatus(res))
        .catch(() => setGoldBadgeStatus(null));
    }
  }, [isOpen, token]);

  const handleSubscriptionClick = async (tier) => {
    if (openingCheckoutRef.current) return;
    if (isActiveBadgePlan(user, tier, planType)) return;
    if (!token) {
      Toast("error", t("pleaseLoginToSubscribe"));
      return;
    }

    const isBlueTierPlan = String(tier || "").toLowerCase().includes("blue");
    const isGoldTierPlan = String(tier || "").toLowerCase().includes("gold");

    if (isBlueTierPlan) {
      setEligibilityTier(tier);
      setShowEligibilityModal(true);
      return;
    }

    if (isGoldTierPlan) {
      if (goldBadgeStatus?.status === "approved") {
        await proceedToCheckout(tier);
        return;
      }
      setGoldModalTier(tier);
      setShowGoldModal(true);
      return;
    }

    await proceedToCheckout(tier);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t("badgeSubscription")}
      size="badge"
    >
      <div className="flex flex-col gap-5 w-full py-1">
        {/* Toggle Selector */}
        <div className="flex bg-gray-100 dark:bg-dark_bg_3 p-1 rounded-full self-center w-full max-w-[280px] shadow-inner">
          <button
            onClick={() => setPlanType("monthly")}
            className={`flex-1 py-2 text-xs font-bold rounded-full transition-all duration-200 ${
              planType === "monthly"
                ? "bg-white dark:bg-gray-700 shadow-sm text-blue-600 dark:text-blue-400"
                : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
            }`}
          >
            {t("monthly")}
          </button>
          <button
            onClick={() => setPlanType("annual")}
            className={`flex-1 py-2 text-xs font-bold rounded-full transition-all duration-200 ${
              planType === "annual"
                ? "bg-white dark:bg-gray-700 shadow-sm text-blue-600 dark:text-blue-400"
                : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
            }`}
          >
            <div className="relative inline-block px-1">
              {t("annual")}
              <span className="absolute -top-3 -right-8 bg-green-500 text-white text-[8px] font-extrabold px-1.5 py-0.5 rounded-full scale-90">
                -16%
              </span>
            </div>
          </button>
        </div>

        {/* Comparison Table */}
        <div className="w-full overflow-x-auto border border-gray-100 dark:border-gray-800/80 rounded-2xl shadow-sm">
          <table className="w-full min-w-[780px] border-collapse bg-white dark:bg-dark_bg_3">
            <thead>
              <tr className="border-b border-gray-100 dark:border-gray-800 bg-gradient-to-r from-slate-50 to-white dark:from-dark_bg_4/20 dark:to-dark_bg_4/10">
                <th className="p-2 align-top w-[20%]">
                  <div className="flex h-[88px] w-full flex-col justify-center rounded-2xl border border-slate-200/70 bg-slate-50/80 px-3 py-2 text-left shadow-sm dark:border-white/10 dark:bg-dark_bg_4/60">
                    <div className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                      {t("badgeFeatTitle") || "Compare Plans"}
                    </div>
                    <div className="mt-0.5 text-[9px] text-gray-400 dark:text-gray-500 font-medium leading-3">
                      {t("badgeFeatDesc") || "Select Basic or Premium tier."}
                    </div>
                  </div>
                </th>
                {/* Free Plan */}
                <th className="p-2 align-top w-[16%]">
                  <div className="flex h-[88px] w-full flex-col items-center justify-center gap-1 rounded-2xl border border-yellow-200/70 bg-gradient-to-br from-yellow-50 to-orange-50 px-2 py-2 text-center shadow-sm dark:border-yellow-900/40 dark:from-yellow-950/20 dark:to-orange-950/20">
                    <div className="text-[9px] leading-none font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                      {t("freePlan") || "FREE"}
                    </div>
                    <div className="text-xl leading-none font-black text-slate-900 dark:text-slate-100">$0.00</div>
                  </div>
                </th>
                {/* Blue Basic */}
                <th className="p-2 align-top w-[16%]">
                  <div className="flex h-[88px] w-full flex-col items-center justify-center gap-1 rounded-2xl border border-cyan-200/70 bg-gradient-to-br from-cyan-50 to-blue-50 px-2 py-2 text-center shadow-sm dark:border-cyan-900/40 dark:from-cyan-950/20 dark:to-blue-950/20">
                    <div className="flex items-center justify-center gap-1 leading-none">
                      <BadgeIcon tier="blue_basic" size="sm" />
                      <span className="font-extrabold uppercase tracking-wider text-[9px] text-cyan-700 dark:text-cyan-300">Blue Basic</span>
                    </div>
                    <div className="text-xl font-black leading-none text-cyan-700 dark:text-cyan-300">
                      ${BADGE_PLANS.blue[planType].price}
                    </div>
                    <div className="text-[8px] leading-none text-gray-400 dark:text-gray-500 font-medium">
                      /{planType === "monthly" ? t("monthly") : t("annual")}
                    </div>
                  </div>
                </th>
                {/* Blue Premium */}
                <th className="p-2 align-top w-[16%]">
                  <div className="flex h-[88px] w-full flex-col items-center justify-center gap-1 rounded-2xl border border-blue-300/80 bg-gradient-to-br from-blue-100/60 to-cyan-100/60 px-2 py-2 text-center shadow-sm dark:border-blue-800/60 dark:from-blue-900/30 dark:to-cyan-900/30">
                    <div className="flex items-center justify-center gap-1 leading-none">
                      <BadgeIcon tier="blue_premium" size="sm" />
                      <span className="font-extrabold uppercase tracking-wider text-[9px] text-blue-700 dark:text-blue-300">Blue Premium</span>
                    </div>
                    <div className="text-xl font-black leading-none text-blue-700 dark:text-blue-300">
                      ${BADGE_PLANS.blue_premium[planType].price}
                    </div>
                    <div className="text-[8px] leading-none text-gray-400 dark:text-gray-500 font-medium">
                      /{planType === "monthly" ? t("monthly") : t("annual")}
                    </div>
                  </div>
                </th>
                {/* Gold Basic */}
                <th className="p-2 align-top w-[16%]">
                  <div className="flex h-[88px] w-full flex-col items-center justify-center gap-1 rounded-2xl border border-amber-200/70 bg-gradient-to-br from-amber-50 to-orange-50 px-2 py-2 text-center shadow-sm dark:border-amber-900/40 dark:from-amber-950/20 dark:to-orange-950/20">
                    <div className="flex items-center justify-center gap-1 leading-none">
                      <BadgeIcon tier="gold" size="sm" />
                      <span className="font-extrabold uppercase tracking-wider text-[9px] text-amber-700 dark:text-amber-300">Gold Basic</span>
                    </div>
                    <div className="text-xl font-black leading-none text-amber-700 dark:text-amber-300">
                      ${BADGE_PLANS.gold[planType].price}
                    </div>
                    <div className="text-[8px] leading-none text-gray-400 dark:text-gray-500 font-medium">
                      /{planType === "monthly" ? t("monthly") : t("annual")}
                    </div>
                  </div>
                </th>
                {/* Gold Premium */}
                <th className="p-2 align-top w-[16%]">
                  <div className="flex h-[88px] w-full flex-col items-center justify-center gap-1 rounded-2xl border border-amber-400/80 bg-gradient-to-br from-amber-100/70 to-yellow-100/70 px-2 py-2 text-center shadow-sm dark:border-amber-700/60 dark:from-amber-900/40 dark:to-yellow-900/40">
                    <div className="flex items-center justify-center gap-1 leading-none">
                      <BadgeIcon tier="gold_premium" size="sm" />
                      <span className="font-extrabold uppercase tracking-wider text-[9px] text-amber-800 dark:text-amber-200">Gold Premium</span>
                    </div>
                    <div className="text-xl font-black leading-none text-amber-800 dark:text-amber-200">
                      ${BADGE_PLANS.gold_premium[planType].price}
                    </div>
                    <div className="text-[8px] leading-none text-gray-400 dark:text-gray-500 font-medium">
                      /{planType === "monthly" ? t("monthly") : t("annual")}
                    </div>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              {/* Row 1: Verification Checkmark */}
              <tr className="border-b border-gray-100 dark:border-gray-800/80 hover:bg-gray-50/10 dark:hover:bg-dark_bg_3/10 transition-colors">
                <td className="p-3 text-left">
                  <div className="font-bold text-[12px] text-gray-900 dark:text-gray-100">Verification Checkmark</div>
                  <div className="text-[9px] text-gray-400 dark:text-gray-500 font-medium">Distinct verified checkmark inside badge.</div>
                </td>
                <td className="p-3 text-center bg-gray-50/10 dark:bg-dark_bg_4/5">
                  <StatusIndicator type="cross" text="NO CHECKMARK" />
                </td>
                <td className="p-3 text-center bg-cyan-50/10 dark:bg-cyan-950/5 border-x border-cyan-100/30">
                  <StatusIndicator type="cross" text="NO CHECKMARK" />
                </td>
                <td className="p-3 text-center bg-blue-50/10 dark:bg-blue-950/5 border-x border-blue-100/30">
                  <StatusIndicator type="check" text="WITH CHECKMARK" colorClass="text-blue-600 dark:text-blue-400 font-bold" />
                </td>
                <td className="p-3 text-center bg-amber-50/10 dark:bg-amber-950/5 border-x border-amber-100/30">
                  <StatusIndicator type="cross" text="NO CHECKMARK" />
                </td>
                <td className="p-3 text-center bg-amber-100/10 dark:bg-amber-900/10 border-x border-amber-200/30">
                  <StatusIndicator type="check" text="WITH CHECKMARK" colorClass="text-amber-600 dark:text-amber-400 font-bold" />
                </td>
              </tr>

              {/* Row 2: Search Visibility */}
              <tr className="border-b border-gray-100 dark:border-gray-800/80 hover:bg-gray-50/10 dark:hover:bg-dark_bg_3/10 transition-colors">
                <td className="p-3 text-left">
                  <div className="font-bold text-[12px] text-gray-900 dark:text-gray-100">{t("badgeFeatSearch") || "Search visibility"}</div>
                  <div className="text-[9px] text-gray-400 dark:text-gray-500 font-medium">{t("searchVisDesc") || "Get more visibility in search results."}</div>
                </td>
                <td className="p-3 text-center bg-gray-50/10 dark:bg-dark_bg_4/5">
                  <StatusIndicator type="text" text="Normal" colorClass="text-gray-500 dark:text-gray-400" />
                </td>
                <td className="p-3 text-center bg-cyan-50/10 dark:bg-cyan-950/5 border-x border-cyan-100/30">
                  <StatusIndicator type="text" text="Enhanced" colorClass="text-blue-600 dark:text-blue-400" />
                </td>
                <td className="p-3 text-center bg-blue-50/10 dark:bg-blue-950/5 border-x border-blue-100/30">
                  <StatusIndicator type="text" text="Enhanced" colorClass="text-blue-600 dark:text-blue-400" />
                </td>
                <td className="p-3 text-center bg-amber-50/10 dark:bg-amber-950/5 border-x border-amber-100/30">
                  <StatusIndicator type="text" text="Highest priority" colorClass="text-amber-600 dark:text-amber-400" />
                </td>
                <td className="p-3 text-center bg-amber-100/10 dark:bg-amber-900/10 border-x border-amber-200/30">
                  <StatusIndicator type="text" text="Highest priority" colorClass="text-amber-600 dark:text-amber-400" />
                </td>
              </tr>

              {/* Row 3: Live Streaming */}
              <tr className="border-b border-gray-100 dark:border-gray-800/80 hover:bg-gray-50/10 dark:hover:bg-dark_bg_3/10 transition-colors">
                <td className="p-3 text-left">
                  <div className="font-bold text-[12px] text-gray-900 dark:text-gray-100">{t("badgeFeatLive") || "Live streaming"}</div>
                  <div className="text-[9px] text-gray-400 dark:text-gray-500 font-medium">{t("liveStreamDesc") || "Enjoy better stream quality and longer live sessions."}</div>
                </td>
                <td className="p-3 text-center bg-gray-50/10 dark:bg-dark_bg_4/5">
                  <StatusIndicator type="text" text="480p / 1h" colorClass="text-gray-500 dark:text-gray-400" />
                </td>
                <td className="p-3 text-center bg-cyan-50/10 dark:bg-cyan-950/5 border-x border-cyan-100/30">
                  <StatusIndicator type="text" text="720p / 2.5h" colorClass="text-blue-600 dark:text-blue-400" />
                </td>
                <td className="p-3 text-center bg-blue-50/10 dark:bg-blue-950/5 border-x border-blue-100/30">
                  <StatusIndicator type="text" text="720p / 2.5h" colorClass="text-blue-600 dark:text-blue-400" />
                </td>
                <td className="p-3 text-center bg-amber-50/10 dark:bg-amber-950/5 border-x border-amber-100/30">
                  <StatusIndicator type="text" text="1080p / 4h" colorClass="text-amber-600 dark:text-amber-400" />
                </td>
                <td className="p-3 text-center bg-amber-100/10 dark:bg-amber-900/10 border-x border-amber-200/30">
                  <StatusIndicator type="text" text="1080p / 4h" colorClass="text-amber-600 dark:text-amber-400" />
                </td>
              </tr>

              {/* Row 4: Upload Limits */}
              <tr className="border-b border-gray-100 dark:border-gray-800/80 hover:bg-gray-50/10 dark:hover:bg-dark_bg_3/10 transition-colors">
                <td className="p-3 text-left">
                  <div className="font-bold text-[12px] text-gray-900 dark:text-gray-100">{t("badgeFeatUpload") || "Upload limits"}</div>
                  <div className="text-[9px] text-gray-400 dark:text-gray-500 font-medium">{t("uploadLimitsDesc") || "Upload larger files and longer videos."}</div>
                </td>
                <td className="p-3 text-center bg-gray-50/10 dark:bg-dark_bg_4/5">
                  <StatusIndicator type="text" text="20MB / 2m" colorClass="text-gray-500 dark:text-gray-400" />
                </td>
                <td className="p-3 text-center bg-cyan-50/10 dark:bg-cyan-950/5 border-x border-cyan-100/30">
                  <StatusIndicator type="text" text="50MB / 10m" colorClass="text-blue-600 dark:text-blue-400" />
                </td>
                <td className="p-3 text-center bg-blue-50/10 dark:bg-blue-950/5 border-x border-blue-100/30">
                  <StatusIndicator type="text" text="50MB / 10m" colorClass="text-blue-600 dark:text-blue-400" />
                </td>
                <td className="p-3 text-center bg-amber-50/10 dark:bg-amber-950/5 border-x border-amber-100/30">
                  <StatusIndicator type="text" text="200MB / 60m" colorClass="text-amber-600 dark:text-amber-400" />
                </td>
                <td className="p-3 text-center bg-amber-100/10 dark:bg-amber-900/10 border-x border-amber-200/30">
                  <StatusIndicator type="text" text="200MB / 60m" colorClass="text-amber-600 dark:text-amber-400" />
                </td>
              </tr>

              {/* Row: Daily Video Uploads */}
              <tr className="border-b border-gray-100 dark:border-gray-800/80 hover:bg-gray-50/10 dark:hover:bg-dark_bg_3/10 transition-colors">
                <td className="p-3 text-left">
                  <div className="font-bold text-[12px] text-gray-900 dark:text-gray-100">{t("badgeFeatDailyUploads") || "Daily video uploads"}</div>
                  <div className="text-[9px] text-gray-400 dark:text-gray-500 font-medium">{t("dailyVideoUploadsDesc") || "Max uploadable videos per day."}</div>
                </td>
                <td className="p-3 text-center bg-gray-50/10 dark:bg-dark_bg_4/5">
                  <StatusIndicator type="text" text="3 / day" colorClass="text-gray-500 dark:text-gray-400" />
                </td>
                <td className="p-3 text-center bg-cyan-50/10 dark:bg-cyan-950/5 border-x border-cyan-100/30">
                  <StatusIndicator type="text" text="6 / day" colorClass="text-blue-600 dark:text-blue-400 font-semibold" />
                </td>
                <td className="p-3 text-center bg-blue-50/10 dark:bg-blue-950/5 border-x border-blue-100/30">
                  <StatusIndicator type="text" text="10 / day" colorClass="text-blue-600 dark:text-blue-400 font-bold" />
                </td>
                <td className="p-3 text-center bg-amber-50/10 dark:bg-amber-950/5 border-x border-amber-100/30">
                  <StatusIndicator type="text" text="20 / day" colorClass="text-amber-600 dark:text-amber-400 font-semibold" />
                </td>
                <td className="p-3 text-center bg-amber-100/10 dark:bg-amber-900/10 border-x border-amber-200/30">
                  <StatusIndicator type="text" text="50 / day" colorClass="text-amber-600 dark:text-amber-400 font-bold" />
                </td>
              </tr>

              {/* Row 5: Analytics */}
              <tr className="border-b border-gray-100 dark:border-gray-800/80 hover:bg-gray-50/10 dark:hover:bg-dark_bg_3/10 transition-colors">
                <td className="p-3 text-left">
                  <div className="font-bold text-[12px] text-gray-900 dark:text-gray-100">{t("badgeFeatAnalytics") || "Analytics"}</div>
                  <div className="text-[9px] text-gray-400 dark:text-gray-500 font-medium">{t("analyticsDesc") || "Access creator insights and performance analytics."}</div>
                </td>
                <td className="p-3 text-center bg-gray-50/10 dark:bg-dark_bg_4/5">
                  <StatusIndicator type="cross" text="NONE" />
                </td>
                <td className="p-3 text-center bg-cyan-50/10 dark:bg-cyan-950/5 border-x border-cyan-100/30">
                  <StatusIndicator type="check" text="BASIC" colorClass="text-blue-600 dark:text-blue-400" />
                </td>
                <td className="p-3 text-center bg-blue-50/10 dark:bg-blue-950/5 border-x border-blue-100/30">
                  <StatusIndicator type="check" text="BASIC" colorClass="text-blue-600 dark:text-blue-400" />
                </td>
                <td className="p-3 text-center bg-amber-50/10 dark:bg-amber-950/5 border-x border-amber-100/30">
                  <StatusIndicator type="check" text="ADVANCED" colorClass="text-amber-600 dark:text-amber-400" />
                </td>
                <td className="p-3 text-center bg-amber-100/10 dark:bg-amber-900/10 border-x border-amber-200/30">
                  <StatusIndicator type="check" text="ADVANCED" colorClass="text-amber-600 dark:text-amber-400" />
                </td>
              </tr>

              {/* Row 6: Security */}
              <tr className="border-b border-gray-100 dark:border-gray-800/80 hover:bg-gray-50/10 dark:hover:bg-dark_bg_3/10 transition-colors">
                <td className="p-3 text-left">
                  <div className="font-bold text-[12px] text-gray-900 dark:text-gray-100">{t("badgeFeatSecurity") || "Security"}</div>
                  <div className="text-[9px] text-gray-400 dark:text-gray-500 font-medium">{t("securityDesc") || "Add stronger account protection and login alerts."}</div>
                </td>
                <td className="p-3 text-center bg-gray-50/10 dark:bg-dark_bg_4/5">
                  <StatusIndicator type="cross" text="NONE" />
                </td>
                <td className="p-3 text-center bg-cyan-50/10 dark:bg-cyan-950/5 border-x border-cyan-100/30">
                  <StatusIndicator type="check" text="OPTIONAL" colorClass="text-blue-600 dark:text-blue-400" />
                </td>
                <td className="p-3 text-center bg-blue-50/10 dark:bg-blue-950/5 border-x border-blue-100/30">
                  <StatusIndicator type="check" text="OPTIONAL" colorClass="text-blue-600 dark:text-blue-400" />
                </td>
                <td className="p-3 text-center bg-amber-50/10 dark:bg-amber-950/5 border-x border-amber-100/30">
                  <StatusIndicator type="check" text="AUTO-ON" colorClass="text-amber-600 dark:text-amber-400" />
                </td>
                <td className="p-3 text-center bg-amber-100/10 dark:bg-amber-900/10 border-x border-amber-200/30">
                  <StatusIndicator type="check" text="AUTO-ON" colorClass="text-amber-600 dark:text-amber-400" />
                </td>
              </tr>

              {/* Row 7: Community recognition */}
              <tr className="border-b border-gray-100 dark:border-gray-800/80 hover:bg-gray-50/10 dark:hover:bg-dark_bg_3/10 transition-colors">
                <td className="p-3 text-left">
                  <div className="font-bold text-[12px] text-gray-900 dark:text-gray-100">{t("badgeFeatRecognition") || "Community recognition"}</div>
                  <div className="text-[9px] text-gray-400 dark:text-gray-500 font-medium">{t("recognitionDesc") || "Showcase a premium badge on your profile."}</div>
                </td>
                <td className="p-3 text-center bg-gray-50/10 dark:bg-dark_bg_4/5">
                  <StatusIndicator type="cross" text="NONE" />
                </td>
                <td className="p-3 text-center bg-cyan-50/10 dark:bg-cyan-950/5 border-x border-cyan-100/30">
                  <StatusIndicator type="text" text="BLUE SHIELD" colorClass="text-blue-600 dark:text-blue-400 font-semibold" />
                </td>
                <td className="p-3 text-center bg-blue-50/10 dark:bg-blue-950/5 border-x border-blue-100/30">
                  <StatusIndicator type="text" text="BLUE SHIELD ✓" colorClass="text-blue-600 dark:text-blue-400 font-bold" />
                </td>
                <td className="p-3 text-center bg-amber-50/10 dark:bg-amber-950/5 border-x border-amber-100/30">
                  <StatusIndicator type="text" text="GOLD MEDAL" colorClass="text-amber-600 dark:text-amber-400 font-semibold" />
                </td>
                <td className="p-3 text-center bg-amber-100/10 dark:bg-amber-900/10 border-x border-amber-200/30">
                  <StatusIndicator type="text" text="GOLD MEDAL ✓" colorClass="text-amber-600 dark:text-amber-400 font-bold" />
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr className="border-t border-gray-100 dark:border-gray-800 bg-gray-50/10 dark:bg-dark_bg_4/5">
                <td className="p-3"></td>
                {/* Free Button */}
                <td className="p-3 text-center bg-gray-50/20 dark:bg-dark_bg_4/5 rounded-b-xl">
                  <button
                    disabled
                    type="button"
                    className="py-2 px-2 w-full bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500 text-[10px] font-bold rounded-xl cursor-default uppercase tracking-wider"
                  >
                    {!currentBadgeTier ? t("active") : t("freePlan") || "FREE"}
                  </button>
                </td>
                {/* Blue Basic Button */}
                <td className="p-3 text-center bg-cyan-50/20 dark:bg-cyan-950/10 border-x border-b border-cyan-100/30 rounded-b-xl">
                  <button
                    onClick={() => handleSubscriptionClick("blue")}
                    disabled={(currentBadgeTier === "blue" || currentBadgeTier === "blue_basic") || isLowerBadgeTier(user, "blue") || Boolean(loadingTier)}
                    type="button"
                    className={`py-2 px-2 w-full text-[10px] font-extrabold uppercase tracking-wider rounded-xl transition-all duration-300 flex items-center justify-center gap-1 ${
                      (currentBadgeTier === "blue" || currentBadgeTier === "blue_basic")
                        ? "bg-green-100 text-green-600 cursor-default"
                        : isLowerBadgeTier(user, "blue")
                        ? "bg-gray-200 text-gray-400 dark:bg-gray-800 dark:text-gray-500 cursor-not-allowed shadow-none"
                        : "bg-cyan-600 hover:bg-cyan-500 text-white shadow-sm"
                    }`}
                  >
                    {loadingTier === "blue"
                      ? "..."
                      : (currentBadgeTier === "blue" || currentBadgeTier === "blue_basic")
                      ? t("badgeActive")
                      : isLowerBadgeTier(user, "blue")
                      ? "Unavailable"
                      : "Subscribe"}
                  </button>
                </td>
                {/* Blue Premium Button */}
                <td className="p-3 text-center bg-blue-50/20 dark:bg-blue-950/10 border-x border-b border-blue-100/30 rounded-b-xl">
                  <button
                    onClick={() => handleSubscriptionClick("blue_premium")}
                    disabled={currentBadgeTier === "blue_premium" || isLowerBadgeTier(user, "blue_premium") || Boolean(loadingTier)}
                    type="button"
                    className={`py-2 px-2 w-full text-[10px] font-extrabold uppercase tracking-wider rounded-xl transition-all duration-300 flex items-center justify-center gap-1 ${
                      currentBadgeTier === "blue_premium"
                        ? "bg-green-100 text-green-600 cursor-default"
                        : isLowerBadgeTier(user, "blue_premium")
                        ? "bg-gray-200 text-gray-400 dark:bg-gray-800 dark:text-gray-500 cursor-not-allowed shadow-none"
                        : "bg-blue-600 hover:bg-blue-500 text-white shadow-sm"
                    }`}
                  >
                    {loadingTier === "blue_premium"
                      ? "..."
                      : currentBadgeTier === "blue_premium"
                      ? t("badgeActive")
                      : isLowerBadgeTier(user, "blue_premium")
                      ? "Unavailable"
                      : "Subscribe"}
                  </button>
                </td>
                {/* Gold Basic Button */}
                <td className="p-3 text-center bg-amber-50/20 dark:bg-amber-950/10 border-x border-b border-amber-100/30 rounded-b-xl">
                  <button
                    onClick={() => handleSubscriptionClick("gold")}
                    disabled={currentBadgeTier === "gold" || isLowerBadgeTier(user, "gold") || Boolean(loadingTier)}
                    type="button"
                    className={`py-2 px-2 w-full text-[10px] font-extrabold uppercase tracking-wider rounded-xl transition-all duration-300 flex items-center justify-center gap-1 ${
                      currentBadgeTier === "gold"
                        ? "bg-green-100 text-green-600 cursor-default"
                        : isLowerBadgeTier(user, "gold")
                        ? "bg-gray-200 text-gray-400 dark:bg-gray-800 dark:text-gray-500 cursor-not-allowed shadow-none"
                        : "bg-amber-500 hover:bg-amber-400 text-white shadow-sm"
                    }`}
                  >
                    {loadingTier === "gold"
                      ? "..."
                      : currentBadgeTier === "gold"
                      ? t("badgeActive")
                      : isLowerBadgeTier(user, "gold")
                      ? "Unavailable"
                      : "Subscribe"}
                  </button>
                </td>
                {/* Gold Premium Button */}
                <td className="p-3 text-center bg-amber-100/20 dark:bg-amber-900/10 border-x border-b border-amber-200/30 rounded-b-xl">
                  <button
                    onClick={() => handleSubscriptionClick("gold_premium")}
                    disabled={currentBadgeTier === "gold_premium" || isLowerBadgeTier(user, "gold_premium") || Boolean(loadingTier)}
                    type="button"
                    className={`py-2 px-2 w-full text-[10px] font-extrabold uppercase tracking-wider rounded-xl transition-all duration-300 flex items-center justify-center gap-1 ${
                      currentBadgeTier === "gold_premium"
                        ? "bg-green-100 text-green-600 cursor-default"
                        : isLowerBadgeTier(user, "gold_premium")
                        ? "bg-gray-200 text-gray-400 dark:bg-gray-800 dark:text-gray-500 cursor-not-allowed shadow-none"
                        : "bg-amber-600 hover:bg-amber-500 text-white shadow-sm"
                    }`}
                  >
                    {loadingTier === "gold_premium"
                      ? "..."
                      : currentBadgeTier === "gold_premium"
                      ? t("badgeActive")
                      : isLowerBadgeTier(user, "gold_premium")
                      ? "Unavailable"
                      : "Subscribe"}
                  </button>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
      <BlueBadgeEligibilityModal
        isOpen={showEligibilityModal}
        onClose={() => setShowEligibilityModal(false)}
        user={user}
        tier={eligibilityTier}
        onProceed={() => proceedToCheckout(eligibilityTier)}
      />
      <GoldBadgeVerificationModal
        isOpen={showGoldModal}
        onClose={() => setShowGoldModal(false)}
        token={token}
        user={user}
        tier={goldModalTier}
        onProceedCheckout={(t) => proceedToCheckout(t)}
      />
    </Modal>
  );
};

export default BadgeSubscriptionModal;
