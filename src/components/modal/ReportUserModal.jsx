import React, { useState } from "react";
import AddModal from "./AddModal";
import AppTextArea from "../form/AppTextArea";
import { Toast } from "../theme/Toast";
import { client } from "../../configs/client";
import { useSelector } from "react-redux";
import { useTranslation } from "../../utils/useTranslation";
import resolveMediaUrl from "../../utils/common/resolveMediaUrl";

const ReportUserModal = ({ isOpen, onClose, reportedUserId, reportedUserName, reportedUserAvatar }) => {
    const { t } = useTranslation();
    const humanizeKey = (value = "") =>
        String(value)
            .replace(/([a-z])([A-Z])/g, "$1 $2")
            .replace(/^./, (m) => m.toUpperCase());
    const safeT = (key) => {
        const translated = t(key);
        return translated === key ? humanizeKey(key) : translated;
    };
    const [selectedReason, setSelectedReason] = useState("");
    const [otherReason, setOtherReason] = useState("");
    const [showOtherInput, setShowOtherInput] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const { user } = useSelector((state) => state.user);
    const { token } = useSelector((state) => state.auth);

    const reportReasons = [
        safeT("inappropriateContent"),
        safeT("harassmentOrBullying"),
        safeT("spamOrMisleading"),
        safeT("hateSpeech"),
        safeT("intellectualPropertyViolation"),
        safeT("fakeProfile"),
    ];

    const handleSubmit = async () => {
        const finalReason = showOtherInput ? otherReason.trim() : selectedReason;

        if (!finalReason) {
            Toast("error", t("pleaseSelectReason"));
            return;
        }

        if (!token || !user) {
            Toast("error", t("pleaseLoginToReport"));
            return;
        }

        setIsLoading(true);
        try {
            const payload = {
                reporter_id: user.id,
                reported_user_id: reportedUserId,
                reason: finalReason,
            };

            await client.post("/reported_user/report", payload, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            Toast("success", t("reportSuccess"));
            setSelectedReason("");
            setOtherReason("");
            setShowOtherInput(false);
            onClose();
        } catch (error) {
            console.error("Report error:", error);
            Toast("error", error?.response?.data?.message || t("failedToSubmitReport"));
        } finally {
            setIsLoading(false);
        }
    };

    const actions = [
        {
            title: t("cancel"),
            onClick: onClose,
        },
        {
            title: t("submitReport"),
            onClick: handleSubmit,
        },
    ];

    return (
        <div onClick={(e) => e.stopPropagation()}>
            <AddModal
                title={`${safeT("report")} ${reportedUserName || safeT("user")}`}
                isOpen={isOpen}
                onClose={onClose}
                actions={actions}
                isLoading={isLoading}
                legacy={false}
                size="md"
            >
                <div className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-dark_bg_3 rounded-lg border border-gray-100 dark:border-gray-700 mb-4">
                    <div className="h-12 w-12 rounded-full overflow-hidden border-2 border-yellow-400">
                        {reportedUserAvatar ? (
                            <img src={resolveMediaUrl(reportedUserAvatar)} alt={reportedUserName} className="h-full w-full object-cover" />
                        ) : (
                            <div className="h-full w-full bg-gray-200 dark:bg-dark_bg_4 flex items-center justify-center text-lg font-bold text-gray-500">
                                {(reportedUserName || "U")[0].toUpperCase()}
                            </div>
                        )}
                    </div>
                    <div className="flex-1">
                        <h3 className="font-semibold text-gray-800 dark:text-white">{reportedUserName || t("anonymousUser")}</h3>
                        <p className="text-xs text-gray-500">{t("userIdLabel")}: {reportedUserId}</p>
                    </div>
                </div>

                <div className="flex flex-col gap-4">
                    <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                        {safeT("selectAReason")}
                    </label>

                    <div className="grid grid-cols-1 gap-2">
                        {reportReasons.map((reason) => (
                            <button
                                key={reason}
                                type="button"
                                onClick={() => {
                                    setSelectedReason(reason);
                                    setShowOtherInput(false);
                                }}
                                className={`text-left px-4 py-2 rounded-md border transition-colors text-sm ${selectedReason === reason && !showOtherInput
                                        ? "bg-yellow-50 border-yellow-400 text-yellow-700 font-medium"
                                        : "bg-white dark:bg-dark_bg_2 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-dark_bg_4"
                                    }`}
                            >
                                {reason}
                            </button>
                        ))}
                        <button
                            type="button"
                            onClick={() => {
                                setShowOtherInput(true);
                                setSelectedReason("");
                            }}
                            className={`text-left px-4 py-2 rounded-md border transition-colors text-sm ${showOtherInput
                                    ? "bg-yellow-50 border-yellow-400 text-yellow-700 font-medium"
                                    : "bg-white dark:bg-dark_bg_2 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-dark_bg_4"
                                }`}
                        >
                            {t("otherSpecifyReason")}
                        </button>
                    </div>

                    {showOtherInput && (
                        <div className="mt-2 flex flex-col gap-2">
                            <label className="text-xs font-medium text-gray-500">
                                Detailed Reason
                            </label>
                            <AppTextArea
                                placeholder={t("describeIssueDetail")}
                                value={otherReason}
                                onChange={(e) => setOtherReason(e.target.value)}
                                rows={4}
                            />
                        </div>
                    )}

                    <p className="text-xs text-gray-400 mt-2">
                        {t("reportReviewNote")}
                    </p>
                </div>
            </AddModal>
        </div>
    );
};

export default ReportUserModal;
