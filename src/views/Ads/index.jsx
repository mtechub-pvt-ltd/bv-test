import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import * as Yup from "yup";
import moment from "moment";
import { useTranslation } from "../../utils/useTranslation";
import { getVideoCategories } from "../../app/features/videomania";
import { getTvProgmaxCategories } from "../../app/features/tvprogmax";
import { getSportsAndSportsCategories } from "../../app/features/sportsandsports";
import { getQafiCategories } from "../../app/features/qafi";
import { getPicTourCategories } from "../../app/features/pictours";
import { getLetterCategories } from "../../app/features/openletters";
import { getOnNewsCategories } from "../../app/features/onnews";
import { getMondoMarketCategories } from "../../app/features/mondomarket";
import { getLearningHobbiesCategories } from "../../app/features/learningandhobbies";
import { getKidVidsCategories } from "../../app/features/kidvids";
import { getFanStarCategories } from "../../app/features/fanstarzone";
import { getEbicCategories } from "../../app/features/ebic";
import { getCinematicCategories } from "../../app/features/cinematic";
import { createBanner } from "../../app/features/banner";
import { createCheckoutSession, verifyPayment } from "../../app/features/payments";
import { uploadImage } from "../../utils/permanentMedia";
import { Toast } from "../../components/theme/Toast";
import Form from "../../components/form/Form";
import AppInput from "../../components/form/AppInput";
import AppSelect from "../../components/form/AppSelect";
import Button from "../../components/form/Button";
import ErrorMessage from "../../components/form/ErrorMessage";
import UploadTile from "../../components/ui/UploadTile";
import Header from "../../components/header";
import BreadCrumb from "../../components/breadcrumb";
import ImageCropper from "../../components/ui/ImageCropper";
import { BANNER_SUBSCRIPTION_KEY } from "../../configs/subscriptionKeys";
import { client } from "../../configs/client";

import moduleMapping from "../../utils/moduleMapping.json";
import {
    BANNER_TIERS,
    BANNER_TIER_CONFIG,
    DURATION_OPTIONS,
    getModulesByTier,
    getLookupKeyForTier,
    getTierForModule,
    getTierLabel,
    getTierDailyRate,
    TIER_DAILY_RATES_DEFAULT,
    TIER_RATE_USD_PER_3SEC,
} from "../../utils/bannerTierConfig";

const Ads = () => {
    const { t } = useTranslation();
    const dispatch = useDispatch();
    const { token } = useSelector((state) => state.auth);
    const { user } = useSelector((state) => state.user);
    const { bgColor, borderColor } = useSelector((state) => state.theme);
    const categories = useSelector((state) => state.videomania?.categories);
    const isFetching = useSelector((state) => state.videomania?.isFetching);
    const { isLoading } = useSelector((state) => state.banner);
    const { isLoading: isPaying } = useSelector((state) => state.payments);

    const [modules] = useState(moduleMapping.map(m => ({ id: m.value, name: m.label })));
    const [selectedModule, setSelectedModule] = useState("");
    const [moduleCategories, setModuleCategories] = useState([]);
    const todayISO = new Date().toISOString().split("T")[0];
    const todayStart = new Date(`${todayISO}T00:00:00`);

    // Tier daily rates (dynamic from backend or default)
    const [tierDailyRates, setTierDailyRates] = useState(TIER_DAILY_RATES_DEFAULT);

    useEffect(() => {
        const fetchTierRates = async () => {
            try {
                const { data } = await client.get("/bannerConfig/getTierPrices");
                if (data?.prices) {
                    setTierDailyRates({
                        premium: Number(data.prices.top) || 5.00,
                        middle: Number(data.prices.middle) || 2.50,
                        lower: Number(data.prices.lower) || 1.00,
                    });
                }
            } catch (err) {
                console.warn("Could not fetch tier rates, using defaults:", err);
            }
        };
        fetchTierRates();
    }, []);

    const getDurationInDays = (durationOption, customDays) => {
        if (durationOption === "custom") {
            const parsed = parseInt(customDays, 10);
            return isNaN(parsed) || parsed < 1 ? 1 : Math.min(parsed, 31);
        }
        const parsed = parseInt(durationOption, 10);
        return isNaN(parsed) || parsed < 1 ? 1 : parsed;
    };

    const computeEndDate = (startDateStr, days) => {
        if (!startDateStr) return "";
        return moment(startDateStr).add(days - 1, "days").format("YYYY-MM-DD");
    };

    // Cropper State
    const [isCropperOpen, setIsCropperOpen] = useState(false);
    const [imageToCrop, setImageToCrop] = useState(null);
    const [cropTargetField, setCropTargetField] = useState("image"); // "image" or "french_image"
    const BANNER_LOOKUP_KEY = BANNER_SUBSCRIPTION_KEY;

    // Initial fetch for video categories if not present (handled by selection now)

    // Helper to extract categories from response
    const extractCategories = (data) => {
        if (!data) return [];
        return data.AllCategories || data.all_categories || data.categories || data.data || (Array.isArray(data) ? data : []);
    };

    const fetchCategoriesForModule = async (moduleId) => {
        let action = null;
        switch (moduleId) {
            case "video_category": action = getVideoCategories; break;
            case "tv_progmax_category": action = getTvProgmaxCategories; break;
            case "pic_category": action = getPicTourCategories; break;
            case "news_category": action = getOnNewsCategories; break;
            case "sports_category": action = getSportsAndSportsCategories; break;
            case "disc_category": action = getLetterCategories; break;
            case "qafi_category": action = getQafiCategories; break;
            case "learning_hobbies_category": action = getLearningHobbiesCategories; break;
            case "kid_vids_category": action = getKidVidsCategories; break;
            case "fan_star_category": action = getFanStarCategories; break;
            case "cinematics_category": action = getCinematicCategories; break;
            case "gebc_category": action = getEbicCategories; break;
            case "item_category": action = getMondoMarketCategories; break;
            default: action = null;
        }

        if (action) {
            try {
                const result = await dispatch(action({ token })).unwrap();
                const cats = extractCategories(result);
                const sortedCats = Array.isArray(cats)
                    ? [...cats].sort((a, b) => (a.index ?? 1000) - (b.index ?? 1000))
                    : [];
                setModuleCategories(sortedCats);
            } catch (error) {
                console.error("Failed to fetch categories", error);
                setModuleCategories([]);
            }
        } else {
            setModuleCategories([]);
        }
    };

    // Handle module selection changes
    useEffect(() => {
        if (selectedModule && token) {
            fetchCategoriesForModule(selectedModule);
        } else {
            setModuleCategories([]);
        }
    }, [selectedModule, token, dispatch]);

    // Handle redirect back from Stripe
    useEffect(() => {
        const queryParams = new URLSearchParams(window.location.search);
        const success = queryParams.get("success");
        const cancel = queryParams.get("cancel");
        const sessionId = queryParams.get("session_id");

        if (success === "true" && sessionId) {
            const savedAdData = localStorage.getItem("pendingAdData");
            if (savedAdData) {
                const adData = JSON.parse(savedAdData);
                handleVerifyAndCreate(sessionId, adData);
                localStorage.removeItem("pendingAdData");
                // Clear URL params
                window.history.replaceState({}, document.title, window.location.pathname);
            }
        } else if (cancel === "true") {
            Toast("warning", "Payment cancelled.");
            localStorage.removeItem("pendingAdData");
            window.history.replaceState({}, document.title, window.location.pathname);
        }
    }, [token]);

    const handleVerifyAndCreate = async (sessionId, adData) => {
        try {
            // Verify payment first
            const verifyResult = await dispatch(verifyPayment({
                token,
                payload: { sessionId, plan_id: adData.plan_id }
            })).unwrap();

            if (verifyResult?.success && verifyResult?.result?.status === 'paid') {
                handleCreateBanner(adData);
            } else {
                Toast("error", verifyResult?.message || "Payment verification failed");
            }
        } catch (error) {
            console.error(error);
            Toast("error", error?.message || "An error occurred during verification");
        }
    };

    const handleCreateBanner = async (payload) => {
        try {
            const result = await dispatch(createBanner({ token, payload })).unwrap();
            if (result?.statusCode === 201 || result?.status === 'success' || result?.statusCode === 200) {
                Toast("success", "Banner created successfully");
                setSelectedModule("");
            } else {
                Toast("error", result?.message || "Failed to create banner");
            }
        } catch (error) {
            console.error(error);
            Toast("error", error?.message || "An error occurred");
        }
    };


    const handleSubmit = async (values, { resetForm }) => {
        try {
            // Upload English image first (mandatory)
            const uploadedImageUrl = await uploadImage(values.image, undefined, token);
            if (!uploadedImageUrl) {
                Toast("error", "Failed to upload English banner image");
                return;
            }

            // Upload French image if provided (optional)
            let uploadedFrenchImageUrl = null;
            if (values.french_image) {
                uploadedFrenchImageUrl = await uploadImage(values.french_image, undefined, token);
                if (!uploadedFrenchImageUrl) {
                    Toast("warning", "Could not upload French banner image, using English banner as fallback");
                }
            }

            const durationDays = getDurationInDays(values.durationOption, values.customDays);
            const bannerTier = values.tier || getTierForModule(values.module);
            const dailyRate = getTierDailyRate(bannerTier, tierDailyRates);
            const campaignFee = Number((durationDays * dailyRate).toFixed(2));
            const bannerLookupKey = getLookupKeyForTier(bannerTier);
            const computedEndDate = computeEndDate(values.startDate || todayISO, durationDays);

            const payload = {
                user_id: user?.id,
                banner_link: values.banner_link,
                price: campaignFee,
                startDate: values.startDate || todayISO,
                endDate: computedEndDate,
                paid_status: true,
                image: uploadedImageUrl,
                french_image: uploadedFrenchImageUrl || null,
                top_banner: bannerTier === "premium",
                banner_tier: bannerTier,
                category_table: values.module,
                category_id: null,
                plan_id: bannerLookupKey
            };

            // Save payload to localStorage for retrieval after redirect
            localStorage.setItem("pendingAdData", JSON.stringify(payload));

            const checkoutPayload = {
                lookupKey: bannerLookupKey,
                successUrl: `${window.location.origin}${window.location.pathname}?success=true&session_id={CHECKOUT_SESSION_ID}`,
                cancelUrl: `${window.location.origin}${window.location.pathname}?cancel=true`
            };

            const result = await dispatch(createCheckoutSession({ token, payload: checkoutPayload })).unwrap();

            if (result?.success && result?.result?.url) {
                window.location.href = result.result.url;
            } else {
                Toast("error", result?.message || "Failed to initiate payment");
            }

        } catch (error) {
            console.error(error);
            Toast("error", error?.message || "An error occurred during payment init");
        }
    };

    const handleFileSelect = (file, targetField = "image") => {
        setCropTargetField(targetField);
        if (file instanceof File) {
            const reader = new FileReader();
            reader.onload = () => {
                setImageToCrop(reader.result);
                setIsCropperOpen(true);
            };
            reader.readAsDataURL(file);
        }
    };

    return (
        <div className="w-full p-5">
            <Header
                title={<BreadCrumb items={[{ label: t("Ads") || "Ads" }]} />}
                showSearchAdd={false}
            />

            <Form
                initialValues={{
                    tier: "",
                    module: "",
                    category_id: "",
                    banner_link: "",
                    startDate: todayISO,
                    durationOption: "1",
                    customDays: "",
                    image: "",
                    french_image: ""
                }}
                validationSchema={Yup.object().shape({
                    tier: Yup.string().required("Please select a placement tier"),
                    module: Yup.string().required("Please select a module"),
                    banner_link: Yup.string().url("Must be a valid URL").nullable(),
                    startDate: Yup.date()
                        .required("Start date is required")
                        .min(todayStart, "Past dates are not allowed"),
                    durationOption: Yup.string().required("Please select duration"),
                    customDays: Yup.mixed().when("durationOption", {
                        is: "custom",
                        then: () => Yup.number()
                            .typeError("Please enter a valid number of days")
                            .required("Number of days is required")
                            .min(1, "Minimum duration is 1 day")
                            .max(31, "Maximum duration is 31 days"),
                        otherwise: () => Yup.mixed().nullable(),
                    }),
                    image: Yup.mixed().required("English banner image is required"),
                    french_image: Yup.mixed().nullable()
                })}
                onSubmit={handleSubmit}
            >
                {({ values, handleChange, setFieldValue, setFieldTouched, handleSubmit }) => {
                    const selectedTier = values.tier || (values.module ? getTierForModule(values.module) : null);
                    const durationDays = getDurationInDays(values.durationOption, values.customDays);
                    const dailyRate = selectedTier ? getTierDailyRate(selectedTier, tierDailyRates) : 2.50;
                    const calculatedFee = Number((durationDays * dailyRate).toFixed(2));
                    const computedEndDate = computeEndDate(values.startDate || todayISO, durationDays);
                    const availableModules = selectedTier ? getModulesByTier(selectedTier) : [];

                    return (
                        <div className="w-full">
                            {!values.tier ? (
                                /* STEP 1: ONLY Show the 3 Pricing Cards */
                                <div className="max-w-5xl mx-auto py-2">
                                    <div className="text-center mb-8">
                                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                                            Choose Your Banner Placement
                                        </h2>
                                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                            Select an advertising tier below to get started. All tiers require qualified exposure (≥ 3 seconds).
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        {BANNER_TIER_CONFIG.map((tierItem) => (
                                            <div
                                                key={tierItem.key}
                                                role="button"
                                                tabIndex={0}
                                                onClick={() => {
                                                    setFieldValue("tier", tierItem.key);
                                                    setFieldTouched?.("tier", true, false);
                                                    const modulesInTier = getModulesByTier(tierItem.key);
                                                    const isCurrentModuleInTier = modulesInTier.some((m) => m.id === values.module);
                                                    if (!isCurrentModuleInTier) {
                                                        if (modulesInTier.length === 1) {
                                                            setFieldValue("module", modulesInTier[0].id);
                                                            setSelectedModule(modulesInTier[0].id);
                                                        } else {
                                                            setFieldValue("module", "");
                                                            setSelectedModule("");
                                                        }
                                                    }
                                                }}
                                                onKeyDown={(e) => {
                                                    if (e.key === "Enter" || e.key === " ") {
                                                        e.preventDefault();
                                                        setFieldValue("tier", tierItem.key);
                                                        setFieldTouched?.("tier", true, false);
                                                    }
                                                }}
                                                className="group relative flex flex-col justify-between p-6 rounded-2xl border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/60 hover:border-amber-400 dark:hover:border-amber-500 hover:shadow-lg transition-all duration-300 cursor-pointer text-left select-none"
                                            >
                                                <div>
                                                    <div className="flex items-center justify-between mb-3">
                                                        <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                                                            {tierItem.badge}
                                                        </span>
                                                        <span className="text-xs font-semibold text-gray-400 dark:text-gray-500">
                                                            {tierItem.ratioLabel}
                                                        </span>
                                                    </div>

                                                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                                                        {tierItem.label}
                                                    </h3>
                                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 mb-4">
                                                        {tierItem.tagline}
                                                    </p>

                                                    <div className="flex items-baseline gap-1 mb-1">
                                                        <span className="text-3xl font-extrabold text-gray-900 dark:text-white">
                                                            ${getTierDailyRate(tierItem.key, tierDailyRates).toFixed(2)}
                                                        </span>
                                                        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                                                            USD / day
                                                        </span>
                                                    </div>
                                                    <div className="text-xs font-medium text-amber-600 dark:text-amber-400 mb-5">
                                                        Daily Rate: ${getTierDailyRate(tierItem.key, tierDailyRates).toFixed(2)}/day • Choose 1, 3, 5, 7 or custom days
                                                    </div>

                                                    <hr className="border-gray-100 dark:border-gray-700 mb-4" />

                                                    <ul className="space-y-2.5 mb-6">
                                                        {tierItem.features.map((feat, idx) => (
                                                            <li key={idx} className="flex items-start gap-2 text-xs text-gray-700 dark:text-gray-300">
                                                                <div className="shrink-0 w-4 h-4 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 flex items-center justify-center mt-0.5">
                                                                    <svg className="w-2.5 h-2.5 fill-current" viewBox="0 0 20 20">
                                                                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                                                    </svg>
                                                                </div>
                                                                <span>{feat}</span>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </div>

                                                <button
                                                    type="button"
                                                    className="w-full py-2.5 px-4 rounded-xl text-xs font-bold transition-all duration-200 flex items-center justify-center gap-2 border border-amber-500 text-amber-600 dark:text-amber-400 group-hover:bg-amber-500 group-hover:text-white shadow-sm"
                                                >
                                                    <span>Select This Tier →</span>
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                /* STEP 2: ONLY Show the Form */
                                <div className="w-full py-2">
                                    {/* Top Navigation Bar to Change Tier */}
                                    <div className="max-w-2xl mx-auto mb-4 flex items-center justify-between">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setFieldValue("tier", "");
                                            }}
                                            className="inline-flex items-center gap-2 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 transition-colors py-2 px-3.5 rounded-lg border border-amber-300 dark:border-amber-700/60 bg-amber-50/50 dark:bg-amber-950/20 hover:bg-amber-100/60 cursor-pointer"
                                        >
                                            <svg className="w-4 h-4 fill-none stroke-current" viewBox="0 0 24 24" strokeWidth="2.5">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
                                            </svg>
                                            <span>Change Tier</span>
                                        </button>

                                        <div className="flex items-center gap-2 text-xs">
                                            <span className="text-gray-500 dark:text-gray-400">Selected Tier:</span>
                                            <span className="font-bold text-gray-900 dark:text-white">
                                                {getTierLabel(selectedTier)}
                                            </span>
                                            <span className="font-extrabold text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 rounded">
                                                ${dailyRate.toFixed(2)} / day
                                            </span>
                                        </div>
                                    </div>

                                    {/* Form Box */}
                                    <div className={`mt-0 max-w-2xl mx-auto p-8 rounded-lg border-2 ${borderColor || 'border-amber-400'} bg-transparent`}>
                                        <div className="flex flex-col gap-6">
                                            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-gray-700">
                                                <div>
                                                    <h3 className="text-base font-bold text-gray-900 dark:text-white">
                                                        Configure {getTierLabel(selectedTier)} Banner
                                                    </h3>
                                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                                        Select a module under this tier and configure your banner link and image.
                                                    </p>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setFieldValue("tier", "");
                                                    }}
                                                    className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                                                >
                                                    Change
                                                </button>
                                            </div>

                                            {/* Module Select */}
                                            <div className="input-container">
                                                <AppSelect
                                                    label="Select Module"
                                                    name="module"
                                                    value={values.module}
                                                    onChange={(e) => {
                                                        handleChange(e);
                                                        setSelectedModule(e.target.value);
                                                    }}
                                                    options={availableModules}
                                                />
                                                <ErrorMessage name="module" />
                                            </div>

                                            {/* Redirect URL */}
                                            <div className="input-container">
                                                <AppInput
                                                    label="Redirect URL"
                                                    name="banner_link"
                                                    value={values.banner_link}
                                                    onChange={handleChange}
                                                    placeholder="https://example.com"
                                                />
                                                <ErrorMessage name="banner_link" />
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                {/* Start Date */}
                                                <div className="input-container">
                                                    <AppInput
                                                        label="Start Date"
                                                        name="startDate"
                                                        type="date"
                                                        value={values.startDate}
                                                        onChange={handleChange}
                                                        min={todayISO}
                                                    />
                                                    <ErrorMessage name="startDate" />
                                                </div>

                                                {/* Duration (Number of Days) Dropdown */}
                                                <div className="input-container">
                                                    <AppSelect
                                                        label="Duration (Number of Days)"
                                                        name="durationOption"
                                                        value={values.durationOption}
                                                        onChange={(e) => {
                                                            handleChange(e);
                                                            if (e.target.value !== "custom") {
                                                                setFieldValue("customDays", "");
                                                            }
                                                        }}
                                                        options={DURATION_OPTIONS}
                                                    />
                                                    <ErrorMessage name="durationOption" />
                                                </div>
                                            </div>

                                            {/* Custom Days Input when "custom" is selected */}
                                            {values.durationOption === "custom" && (
                                                <div className="input-container">
                                                    <AppInput
                                                        label="Enter Custom Number of Days (Max 31 Days)"
                                                        name="customDays"
                                                        type="number"
                                                        min="1"
                                                        max="31"
                                                        value={values.customDays}
                                                        onChange={handleChange}
                                                        placeholder="e.g. 10"
                                                    />
                                                    <ErrorMessage name="customDays" />
                                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                                        Enter duration between 1 and 31 days.
                                                    </p>
                                                </div>
                                            )}

                                            {/* Campaign Duration & End Date Schedule Badge */}
                                            {values.startDate && (
                                                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-300">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-base shrink-0">📅</span>
                                                        <span>
                                                            Campaign Duration: <strong>{durationDays} {durationDays === 1 ? 'Day' : 'Days'}</strong>
                                                            {" "}(from <strong>{moment(values.startDate).format("MMM DD, YYYY")}</strong> to{" "}
                                                            <strong>{moment(computedEndDate).format("MMM DD, YYYY")}</strong>)
                                                        </span>
                                                    </div>
                                                    <span className="font-semibold text-amber-700 dark:text-amber-400 shrink-0">
                                                        Ends: {moment(computedEndDate).format("MMM DD, YYYY")}
                                                    </span>
                                                </div>
                                            )}

                                            {/* English & French Banner Images */}
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
                                                {/* English Banner Image (Required) */}
                                                <div className="w-full bg-slate-50/70 dark:bg-dark_bg_3/60 border border-slate-200 dark:border-slate-700/60 rounded-xl p-3.5 flex flex-col justify-between">
                                                    <div>
                                                        <div className="flex items-center justify-between gap-2 mb-1.5">
                                                            <div className="flex items-center gap-1.5 min-w-0">
                                                                <span className="text-base shrink-0">🇺🇸</span>
                                                                <label className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                                                                    English Banner
                                                                </label>
                                                                <span className="text-red-500 font-bold shrink-0">*</span>
                                                            </div>
                                                            <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 border border-amber-300/40">
                                                                Default
                                                            </span>
                                                        </div>
                                                        <p className="text-xs text-gray-500 dark:text-gray-400 min-h-[32px] line-clamp-2 leading-relaxed mb-3">
                                                            Displayed by default and when English language is selected.
                                                        </p>
                                                    </div>
                                                    <UploadTile
                                                        value={values.image}
                                                        onFileSelect={(file) => {
                                                            handleFileSelect(file, "image");
                                                            window._setFieldValue = setFieldValue;
                                                        }}
                                                        accept="image/*"
                                                        placeholder="Upload English Banner"
                                                        bgColor={bgColor}
                                                        errorName="image"
                                                    />
                                                </div>

                                                {/* French Banner Image (Optional) */}
                                                <div className="w-full bg-slate-50/70 dark:bg-dark_bg_3/60 border border-slate-200 dark:border-slate-700/60 rounded-xl p-3.5 flex flex-col justify-between">
                                                    <div>
                                                        <div className="flex items-center justify-between gap-2 mb-1.5">
                                                            <div className="flex items-center gap-1.5 min-w-0">
                                                                <span className="text-base shrink-0">🇫🇷</span>
                                                                <label className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                                                                    French Banner
                                                                </label>
                                                            </div>
                                                            <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-700 dark:bg-gray-700 dark:text-gray-300">
                                                                Optional
                                                            </span>
                                                        </div>
                                                        <p className="text-xs text-gray-500 dark:text-gray-400 min-h-[32px] line-clamp-2 leading-relaxed mb-3">
                                                            Displayed in French mode (defaults to English if empty).
                                                        </p>
                                                    </div>
                                                    <UploadTile
                                                        value={values.french_image}
                                                        onFileSelect={(file) => {
                                                            handleFileSelect(file, "french_image");
                                                            window._setFieldValue = setFieldValue;
                                                        }}
                                                        accept="image/*"
                                                        placeholder="Upload French Banner"
                                                        bgColor={bgColor}
                                                        errorName="french_image"
                                                    />
                                                </div>
                                            </div>

                                            {isCropperOpen && (
                                                <ImageCropper
                                                    image={imageToCrop}
                                                    isOpen={isCropperOpen}
                                                    onClose={() => setIsCropperOpen(false)}
                                                    title={cropTargetField === "french_image" ? "Crop French Banner (4:1 Aspect Ratio)" : "Crop English Banner (4:1 Aspect Ratio)"}
                                                    aspectRatio={4 / 1}
                                                    onImageChange={(file) => {
                                                        handleFileSelect(file, cropTargetField);
                                                    }}
                                                    onCropComplete={(croppedBlob) => {
                                                        if (window._setFieldValue) {
                                                            const fileName = cropTargetField === "french_image" ? "french_banner_image.jpg" : "english_banner_image.jpg";
                                                            const croppedFile = new File([croppedBlob], fileName, { type: "image/jpeg" });
                                                            window._setFieldValue(cropTargetField, croppedFile);
                                                        }
                                                    }}
                                                />
                                            )}

                                            {/* Banner Price Summary Card */}
                                            <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700">
                                                <div className="flex flex-col">
                                                    <span className="text-xs uppercase font-semibold tracking-wider text-gray-500 dark:text-gray-400">
                                                        Total Campaign Fee
                                                    </span>
                                                    <span className="text-xs text-gray-600 dark:text-gray-300 mt-0.5">
                                                        {getTierLabel(selectedTier)} • {durationDays} {durationDays === 1 ? 'day' : 'days'} × ${dailyRate.toFixed(2)}/day
                                                    </span>
                                                </div>
                                                <div className="flex items-baseline gap-1">
                                                    <span className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
                                                        ${calculatedFee.toFixed(2)}
                                                    </span>
                                                    <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                                                        USD
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="flex justify-end mt-2">
                                                <Button
                                                    title={isLoading || isPaying ? "Processing..." : `Pay $${calculatedFee.toFixed(2)} & Create Banner`}
                                                    onClick={handleSubmit}
                                                    width={false}
                                                    isLoading={isLoading || isPaying}
                                                    disabled={!values.module}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                }}
            </Form>
        </div>
    );
};

export default Ads;
