import React from "react";
import Modal from "./Modal";
import { useDispatch, useSelector } from "react-redux";
import { createCheckoutSession } from "../../app/features/payments";
import { updateUserProfile } from "../../app/features/user";
import { Toast } from "../theme/Toast";
import { FaGem, FaDownload, FaCrown, FaBan, FaShieldAlt } from "react-icons/fa";
import Button from "../form/Button";
import { useTranslation } from "../../utils/useTranslation";
import { getBadgeTier } from "../../utils/badgePlans";
import { PREMIUM_MONTHLY_KEY, PREMIUM_ANNUAL_KEY, PREMIUM_KEYS, isUserPremium } from "../../configs/subscriptionKeys";

const ProfileSettingsModal = ({ isOpen, onClose }) => {
    const { t } = useTranslation();
    const dispatch = useDispatch();
    const { token } = useSelector((state) => state.auth);
    const { isLoading } = useSelector((state) => state.payments);
    const theme = useSelector((state) => state.theme);
    const user = useSelector((state) => state.user?.user);
    const badgeTier = getBadgeTier(user);
    const [activeTab, setActiveTab] = React.useState("price"); // "price" | "security"
    const [planType, setPlanType] = React.useState("monthly"); // "monthly" or "annual"
    const [twoFaEnabled, setTwoFaEnabled] = React.useState(Boolean(user?.two_fa_enabled));
    const [securityUpdating, setSecurityUpdating] = React.useState(false);
    const openingCheckoutRef = React.useRef(false);

    React.useEffect(() => {
        if (!isOpen) return;
        setActiveTab("price");
        setTwoFaEnabled(Boolean(user?.two_fa_enabled));
    }, [isOpen, user?.two_fa_enabled]);

    const buildProfilePayload = (securityOverrides = {}) => ({
        id: user?.id,
        username: user?.username || "",
        bio: user?.bio || "",
        city: user?.city || "",
        state: user?.state || "",
        province: user?.province || "",
        region: user?.region || "",
        profession: user?.profession || "",
        image: user?.image || user?.profile_image || user?.user_image || user?.userimage || "",
        hide_email: Boolean(user?.hide_email),
        hide_location: Boolean(user?.hide_location),
        hide_profession: Boolean(user?.hide_profession),
        two_fa_enabled: twoFaEnabled,
        ...securityOverrides,
    });

    const handleSecurityToggle = async (nextValue) => {
        if (!token || securityUpdating) return;

        const prevTwoFa = twoFaEnabled;
        setTwoFaEnabled(nextValue);

        setSecurityUpdating(true);
        try {
            await dispatch(
                updateUserProfile({
                    token,
                    payload: buildProfilePayload({
                        two_fa_enabled: nextValue,
                    }),
                })
            ).unwrap();
            Toast("success", t("settingsSaved") || "Settings saved");
        } catch (error) {
            setTwoFaEnabled(prevTwoFa);
            console.error("Security settings error:", error);
            Toast("error", error?.message || t("failedToUpdateProfile") || "Failed to save settings");
        } finally {
            setSecurityUpdating(false);
        }
    };

    const isSubscribed = isUserPremium(user);
    const currentPlanKey = user?.premium_subscription_key || user?.banner_subscript_key;
    const selectedPlanKey = planType === "monthly" ? PREMIUM_MONTHLY_KEY : PREMIUM_ANNUAL_KEY;
    const persistedPlanKey = (() => {
        try { return window.localStorage.getItem("wg_premium_plan_key"); } catch (e) { return null; }
    })();
    const knownPlanKeys = new Set(PREMIUM_KEYS);
    // Prefer the last verified plan stored locally (Stripe redirect) when it is known,
    // because some environments always return lookup keys even for annual subscribers.
    const effectivePlanKey = knownPlanKeys.has(persistedPlanKey) ? persistedPlanKey : currentPlanKey;
    // If backend doesn't provide a plan key for an already-premium user, still dim/disable
    // the currently viewed plan to avoid showing an actionable "Subscribe" button.
    const isActiveSelectedPlan = Boolean(isSubscribed && (!effectivePlanKey || effectivePlanKey === selectedPlanKey));

    const handleSubscriptionClick = async (e) => {
        e?.preventDefault?.();
        e?.stopPropagation?.();
        if (openingCheckoutRef.current) return;
        if (isSubscribed && (!effectivePlanKey || effectivePlanKey === selectedPlanKey)) return;
        if (!token) {
            Toast("error", t("pleaseLoginToSubscribe"));
            return;
        }

        openingCheckoutRef.current = true;
        try {
            const currentPath = `${window.location.pathname}${window.location.search}${window.location.hash || ""}`;
            const baseUrl = window.location.origin + window.location.pathname;
            const encodedReturnPath = encodeURIComponent(currentPath);
            
            const checkoutPayload = {
                lookupKey: selectedPlanKey,
                successUrl: `${baseUrl}?success=true&session_id={CHECKOUT_SESSION_ID}&plan_id=${selectedPlanKey}&return_path=${encodedReturnPath}`,
                cancelUrl: `${baseUrl}?cancel=true&return_path=${encodedReturnPath}`
            };

            const result = await dispatch(createCheckoutSession({ token, payload: checkoutPayload })).unwrap();

            if (result?.success && result?.result?.url) {
                // Persist the return path so PostDetailPage can recover the item
                // after Stripe redirects back (location.state is wiped on external nav).
                // PostDetailPage writes the serialised item under 'wg_pending_download_item'
                // just before this modal is triggered.
                const savedItem = sessionStorage.getItem('wg_pending_download_item');
                if (savedItem) {
                    sessionStorage.setItem('wg_post_item_' + window.location.pathname, savedItem);
                }
                onClose();
                window.location.href = result.result.url;
            } else {
                Toast("error", result?.message || t("failedToInitiatePayment"));
            }
        } catch (error) {
            console.error("Subscription error:", error);
            Toast("error", error?.message || t("errorDuringSubscription"));
        } finally {
            openingCheckoutRef.current = false;
        }
    };

    return (
        <Modal 
            isOpen={isOpen} 
            onClose={onClose} 
            title={t("settings") || t("subscription")}
            size="xs"
        >
            <div className={`flex flex-col gap-4`}>
                {/* Top-level tabs: Price (default) | Security */}
                <div className="flex bg-gray-100 dark:bg-dark_bg_3 p-1 rounded-xl self-center w-full">
                    <button
                        type="button"
                        onClick={() => setActiveTab("price")}
                        className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                            activeTab === "price"
                                ? "bg-white dark:bg-gray-700 shadow-sm text-amber-600 dark:text-amber-400"
                                : "text-gray-500 dark:text-gray-400"
                        }`}
                    >
                        {t("priceTab") || "Price"}
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab("security")}
                        className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                            activeTab === "security"
                                ? "bg-white dark:bg-gray-700 shadow-sm text-amber-600 dark:text-amber-400"
                                : "text-gray-500 dark:text-gray-400"
                        }`}
                    >
                        {t("securitySettings") || "Security"}
                    </button>
                </div>

                {activeTab === "security" ? (
                    <div className="p-5 rounded-2xl border border-blue-200 dark:border-blue-900/50 bg-white dark:bg-dark_bg_3 shadow-sm">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 flex items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-900/20 text-blue-500">
                                <FaShieldAlt className="w-5 h-5" />
                            </div>
                            <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">
                                {t("securitySettings") || "Security"}
                            </h3>
                        </div>

                        {badgeTier ? (
                            <div className="space-y-4">
                                <label className="flex items-start gap-3 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={twoFaEnabled}
                                        disabled={securityUpdating}
                                        onChange={(e) => handleSecurityToggle(e.target.checked)}
                                        className="mt-1 h-4 w-4 rounded border-gray-300 text-amber-600 focus:ring-amber-500 disabled:opacity-50"
                                    />
                                    <div>
                                        <span className="text-sm font-bold text-gray-800 dark:text-gray-200">
                                            {t("twoFactorAuth") || "Two-factor authentication"}
                                        </span>
                                        <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed mt-0.5">
                                            {t("twoFactorAuthDesc") ||
                                                "Require an email OTP when signing in. Login alert emails are sent automatically to Blue and Gold badge users after a successful login."}
                                        </p>
                                    </div>
                                </label>
                            </div>
                        ) : (
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                {t("securityRequiresBadge") ||
                                    "Security settings are available with an active Blue or Gold badge."}
                            </p>
                        )}
                    </div>
                ) : (
                    <>
                {/* Plan Selector */}
                <div className="flex bg-gray-100 dark:bg-dark_bg_3 p-1 rounded-xl self-center w-full max-w-[280px]">
                        <button
                            onClick={() => setPlanType("monthly")}
                            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${planType === "monthly" ? "bg-white dark:bg-gray-700 shadow-sm text-amber-600 dark:text-amber-400" : "text-gray-500 dark:text-gray-400"}`}
                        >
                            {t("monthly")}
                        </button>
                        <button
                            onClick={() => setPlanType("annual")}
                            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${planType === "annual" ? "bg-white dark:bg-gray-700 shadow-sm text-amber-600 dark:text-amber-400" : "text-gray-500 dark:text-gray-400"}`}
                        >
                            <div className="relative inline-block">
                                {t("annual")}
                                <span className="absolute -top-3 -right-6 bg-green-500 text-white text-[8px] px-1 rounded-md animate-pulse">
                                    -16%
                                </span>
                            </div>
                        </button>
                    </div>
                {/* Plan Card */}
                <div className={`relative overflow-hidden p-5 rounded-2xl border ${isSubscribed ? "border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-dark_bg_3/30" : "border-amber-200 dark:border-amber-900/50 bg-white dark:bg-dark_bg_3"} shadow-sm`}>
                    {!isSubscribed && (
                        <div className="absolute top-0 right-0 p-2 opacity-10">
                            <FaGem className="w-20 h-20 -mr-6 -mt-6" />
                        </div>
                    )}
                    
                    <div className="flex items-center gap-3 mb-5">
                        <div className={`w-12 h-12 flex items-center justify-center rounded-xl ${isSubscribed ? "bg-gray-100 dark:bg-gray-800 text-gray-400" : "bg-gradient-to-br from-amber-400 to-yellow-600 text-white"} shadow-sm`}>
                            <FaGem className="w-6 h-6" />
                        </div>
                        <div className="flex-1">
                            <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 tracking-tight">
                                {planType === "monthly" ? t("vipPremiumMonthly") : t("vipPremiumAnnual")}
                            </h3>
                            <div className="flex items-baseline gap-1 mt-0.5">
                                <span className="text-xl font-extrabold text-amber-600 dark:text-amber-400">
                                    {planType === "monthly" ? "$15.00" : "$150.00"}
                                </span>
                                <span className="text-[10px] text-gray-400 font-medium">
                                    {planType === "monthly" ? `/${t("monthly")}` : `/${t("annual")}`}
                                </span>
                                {planType === "annual" && (
                                    <span className="ml-2 text-[10px] bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 px-1.5 py-0.5 rounded font-bold">
                                        16% OFF
                                    </span>
                                )}
                            </div>
                            <p className="text-[11px] text-gray-500 dark:text-gray-400 uppercase font-medium tracking-wider mt-1">
                                {isSubscribed ? t("activeMember") : (planType === "annual" ? t("saveWithAnnual") : t("recommendedPlan"))}
                            </p>
                        </div>
                        {isSubscribed && effectivePlanKey === selectedPlanKey && (
                            <div className="bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 text-[10px] font-bold px-2.5 py-1 rounded-full border border-green-100 dark:border-green-800/30">
                                {t("active")}
                            </div>
                        )}
                    </div>

                    <div className="space-y-4">
                        <div className="flex gap-4">
                            <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full bg-red-50 dark:bg-red-900/20 text-red-500">
                                <FaBan className="w-3.5 h-3.5" />
                            </div>
                            <div>
                                <h4 className="text-sm font-bold text-gray-800 dark:text-gray-200">{t("adFreeExperience")}</h4>
                                <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">{t("adFreeDesc")}</p>
                            </div>
                        </div>

                        <div className="flex gap-4">
                            <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full bg-blue-50 dark:bg-blue-900/20 text-blue-500">
                                <FaDownload className="w-3.5 h-3.5" />
                            </div>
                            <div>
                                <h4 className="text-sm font-bold text-gray-800 dark:text-gray-200">{t("fullAccess")}</h4>
                                <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">{t("fullAccessDesc")}</p>
                            </div>
                        </div>

                        <div className="flex gap-4">
                            <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full bg-amber-50 dark:bg-amber-900/20 text-amber-500">
                                <FaCrown className="w-3.5 h-3.5" />
                            </div>
                            <div>
                                <h4 className="text-sm font-bold text-gray-800 dark:text-gray-200">{t("vipBranding")}</h4>
                                <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">{t("vipBrandingDesc")}</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="w-full flex justify-center pt-2">
                    <Button
                        title={
                            isSubscribed
                                ? (effectivePlanKey === selectedPlanKey
                                    ? t("alreadySubscribed")
                                    : t("subscribeNow"))
                                : t("subscribeNow")
                        }
                        onClick={handleSubscriptionClick}
                        type="button"
                        isLoading={isLoading}
                        disabled={isSubscribed && (!effectivePlanKey || effectivePlanKey === selectedPlanKey)}
                        width={true}
                        className={`rounded-xl shadow-lg hover:shadow-xl transition-all h-12 ${(isSubscribed && (!effectivePlanKey || effectivePlanKey === selectedPlanKey)) ? "grayscale cursor-not-allowed opacity-70" : ""}`}
                    />
                </div>
                    </>
                )}

            </div>
        </Modal>
    );
};

export default ProfileSettingsModal;
