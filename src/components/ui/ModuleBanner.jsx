import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { getBannersByModule } from "../../app/features/banner";
import { useTranslation } from "../../utils/useTranslation";
import { isUserPremium } from "../../configs/subscriptionKeys";
import { getTierForModule } from "../../utils/bannerTierConfig";
import resolveMediaUrl from "../../utils/common/resolveMediaUrl";

const ModuleBanner = ({ moduleName, categoryId, tier: tierProp }) => {
    const placementTier = tierProp || getTierForModule(moduleName);
    const dispatch = useDispatch();
    const { token } = useSelector((state) => state.auth);
    const { bannersByModule } = useSelector((state) => state.banner);
    const { currentLanguage } = useTranslation();
    const user = useSelector((state) => state.user?.user);

    const isPremium = isUserPremium(user);

    // Track active banner index and hover pause state
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [failedBannerIds, setFailedBannerIds] = useState({});

    useEffect(() => {
        if (moduleName && !isPremium) {
            dispatch(getBannersByModule({
                token,
                module: moduleName,
                id: categoryId,
                tier: placementTier,
            }));
        }
    }, [dispatch, token, moduleName, categoryId, isPremium, placementTier]);

    const bannerKey = categoryId
        ? `${moduleName}_${placementTier}_${categoryId}`
        : `${moduleName}_${placementTier}`;

    const banners =
        bannersByModule[bannerKey]
        || bannersByModule[moduleName]
        || Object.entries(bannersByModule).find(([k, v]) => k.startsWith(moduleName) && Array.isArray(v) && v.length > 0)?.[1]
        || [];

    // Clean URL helper: filters out "null", "undefined", or blank strings
    const cleanUrl = (url) => {
        if (!url || typeof url !== "string") return null;
        const s = url.trim();
        if (!s || s === "null" || s === "undefined") return null;
        return s;
    };

    // Filter only active banners that have an image and haven't failed to load
    const activeBanners = useMemo(() => {
        if (!Array.isArray(banners)) return [];
        return banners.filter((b) => {
            if (!b) return false;
            if (b.status && b.status.toLowerCase() !== "active") return false;
            if (failedBannerIds[b.id]) return false;
            return Boolean(cleanUrl(b.image) || cleanUrl(b.french_image));
        });
    }, [banners, failedBannerIds]);

    // Reset index when module/tier changes or active banners change
    useEffect(() => {
        setCurrentIndex(0);
    }, [bannerKey, activeBanners.length]);

    // Helper to resolve the correct image URL for a given banner based on language and host
    const lang = String(currentLanguage || "").toLowerCase().trim();
    const isFrench = lang === "fr" || lang.startsWith("fr");

    const getBannerSrc = useCallback((banner) => {
        if (!banner) return null;
        const englishRaw = cleanUrl(banner.image);
        const frenchRaw = cleanUrl(banner.french_image);

        let chosenRawSrc = null;
        if (isFrench && frenchRaw) {
            chosenRawSrc = frenchRaw;
        } else if (englishRaw) {
            chosenRawSrc = englishRaw;
        } else if (frenchRaw) {
            chosenRawSrc = frenchRaw;
        }

        if (!chosenRawSrc) return null;

        let resolved = resolveMediaUrl(chosenRawSrc);
        if (typeof window !== "undefined" && window.location && window.location.hostname) {
            const host = window.location.hostname;
            if (host !== "localhost" && host !== "127.0.0.1" && resolved.includes("localhost:3801")) {
                resolved = resolved.replace("localhost:3801", `${host}:3801`);
            }
        }
        return resolved;
    }, [isFrench]);

    // Preload all active banner images in the background so transitions are 100% instant and blink-free
    useEffect(() => {
        if (!activeBanners || activeBanners.length === 0) return;
        activeBanners.forEach((b) => {
            const src = getBannerSrc(b);
            if (src) {
                const img = new Image();
                img.src = src;
            }
        });
    }, [activeBanners, getBannerSrc]);

    // 4-second rotation timer across multiple banners (paused on hover)
    useEffect(() => {
        if (activeBanners.length <= 1 || isPaused) return;

        const intervalId = setInterval(() => {
            setCurrentIndex((prev) => (prev + 1) % activeBanners.length);
        }, 4000);

        return () => clearInterval(intervalId);
    }, [activeBanners.length, isPaused]);

    if (isPremium || activeBanners.length === 0) {
        return null;
    }

    const safeIndex = currentIndex < activeBanners.length ? currentIndex : 0;

    const getFormattedLink = (link) => {
        if (!link || typeof link !== "string" || !link.trim()) return null;
        const trimmed = link.trim();
        return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    };

    return (
        <div
            className="w-full mt-4 mb-3"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
        >
            {/* Stable fixed-height container: prevents layout shifts and screen blinking */}
            <div className="relative w-full h-32 sm:h-44 md:h-56 lg:h-64 overflow-hidden rounded-xl shadow-md bg-neutral-900 group">
                {activeBanners.map((banner, idx) => {
                    const isCurrent = idx === safeIndex;
                    const src = getBannerSrc(banner);
                    const link = getFormattedLink(banner?.banner_link);

                    if (!src) return null;

                    const content = (
                        <img
                            src={src}
                            alt={banner?.title || (isFrench ? "Bannière publicitaire" : "Promotion Banner")}
                            onError={() => {
                                setFailedBannerIds((prev) => ({ ...prev, [banner.id]: true }));
                            }}
                            className="w-full h-full object-cover select-none"
                            loading={idx === 0 ? "eager" : "lazy"}
                            decoding="async"
                        />
                    );

                    return (
                        <div
                            key={banner.id || idx}
                            aria-hidden={!isCurrent}
                            className={`absolute inset-0 w-full h-full transition-opacity duration-700 ease-in-out ${
                                isCurrent
                                    ? "opacity-100 z-10 pointer-events-auto"
                                    : "opacity-0 z-0 pointer-events-none"
                            }`}
                        >
                            {link ? (
                                <a
                                    href={link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="block w-full h-full focus:outline-none"
                                >
                                    {content}
                                </a>
                            ) : (
                                content
                            )}
                        </div>
                    );
                })}

                {/* Multi-banner indicator dots */}
                {activeBanners.length > 1 && (
                    <div className="absolute bottom-2 left-0 right-0 flex items-center justify-center gap-1.5 z-20 pointer-events-none">
                        {activeBanners.map((b, idx) => (
                            <button
                                key={b.id || idx}
                                type="button"
                                onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setCurrentIndex(idx);
                                }}
                                className={`pointer-events-auto h-2 rounded-full transition-all duration-300 ${
                                    idx === safeIndex
                                        ? "w-7 bg-yellow-400 shadow-md ring-1 ring-black/20"
                                        : "w-2 bg-white/60 hover:bg-white"
                                }`}
                                aria-label={`Go to banner ${idx + 1}`}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default ModuleBanner;
