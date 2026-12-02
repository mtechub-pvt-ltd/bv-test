import React, { useState } from "react";
import AddModal from "./AddModal";
import AppTextArea from "../form/AppTextArea";
import { Toast } from "../theme/Toast";
import { useSelector } from "react-redux";
import { useTranslation } from "../../utils/useTranslation";
import { reportCommentApi } from "../../services/comment/commentService";
import { translations } from "../../utils/translations";

const ReportCommentModal = ({
    isOpen,
    onClose,
    commentId,
    reportedUserId,
    reportedUserName = "User",
    commentText = "",
    module = null,
    onSuccess,
}) => {
    const { t } = useTranslation();
    const humanizeKey = (value = "") =>
        String(value)
            .replace(/([a-z])([A-Z])/g, "$1 $2")
            .replace(/^./, (m) => m.toUpperCase());
    const safeT = (key) => {
        const translated = t(key);
        return translated === key ? humanizeKey(key) : translated;
    };

    const reasonKeys = [
        "harassmentOrBullying",
        "hateSpeech",
        "inappropriateContent",
        "spamOrMisleading",
        "copyrightViolation",
        "violenceOrDangerous",
        "other",
    ];

    // the label the user sees (translated) + the fixed English text that is stored for the admin
    const REPORT_REASONS = reasonKeys.map((key) => ({
        key,
        label: safeT(key),
        stored: translations.en?.[key] || humanizeKey(key),
    }));

    const [selectedKey, setSelectedKey] = useState("");
    const selectedReason = REPORT_REASONS.find((r) => r.key === selectedKey) || null;
    const [details, setDetails] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const { user } = useSelector((state) => state.user);
    const { token } = useSelector((state) => state.auth);

    const resetForm = () => {
        setSelectedKey("");
        setDetails("");
    };

    const handleClose = () => {
        resetForm();
        onClose();
    };

    const handleSubmit = async () => {
        if (!selectedReason) {
            Toast("error", t("pleaseSelectReason") || "Please select a reason");
            return;
        }

        if (!token || !user) {
            Toast("error", t("pleaseLoginToReport") || "Please login to report this comment");
            return;
        }

        setIsLoading(true);
        try {
            await reportCommentApi({
                module,
                commentId,
                reason: selectedReason.stored,
                details: selectedKey === "other" ? details.trim() || null : null,
                token,
            });

            Toast("success", t("reportSuccess") || "Comment reported successfully. Admin will review it.");
            resetForm();
            onSuccess?.();
            onClose();
        } catch (error) {
            console.error("Report comment error:", error);
            Toast(
                "error",
                error?.response?.data?.message || t("failedToSubmitReport") || "Failed to submit comment report"
            );
        } finally {
            setIsLoading(false);
        }
    };

    const actions = [
        {
            title: t("cancel") || "Cancel",
            onClick: handleClose,
        },
        {
            title: isLoading ? (t("submitting") || "Submitting...") : (t("submit") || "Submit Report"),
            onClick: handleSubmit,
            primary: true,
            disabled: isLoading || !selectedKey,
        },
    ];

    return (
        <AddModal
            isOpen={isOpen}
            onClose={handleClose}
            title={t("reportComment") || "Report Comment"}
            actions={actions}
            isLoading={isLoading}
        >
            <div className="space-y-4">
                {/* Comment Preview */}
                {commentText && (
                    <div className="bg-gray-50 dark:bg-dark_bg_2 p-3 rounded-xl border border-gray-100 dark:border-dark_bg_3">
                        <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">
                            {reportedUserName ? `${reportedUserName}'s comment:` : "Reported comment:"}
                        </div>
                        <p className="text-sm text-gray-700 dark:text-gray-200 italic line-clamp-3">
                            "{commentText}"
                        </p>
                    </div>
                )}

                <fieldset className="space-y-2">
                    <legend className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        {t("selectReason") || "Why are you reporting this comment?"}
                    </legend>
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                        {REPORT_REASONS.map((reason) => (
                            <label
                                key={reason.key}
                                className={`flex items-center space-x-3 p-2.5 min-h-11 rounded-lg border cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-blue-500 ${
                                    selectedKey === reason.key
                                        ? "border-primary bg-primary/5 text-primary dark:border-primary dark:bg-primary/10"
                                        : "border-gray-200 dark:border-dark_bg_3 hover:bg-gray-50 dark:hover:bg-dark_bg_2 text-gray-700 dark:text-gray-300"
                                }`}
                            >
                                <input
                                    type="radio"
                                    name="reportReason"
                                    value={reason.key}
                                    checked={selectedKey === reason.key}
                                    onChange={(e) => setSelectedKey(e.target.value)}
                                    className="text-primary focus:ring-primary h-4 w-4"
                                />
                                <span className="text-sm font-medium">{reason.label}</span>
                            </label>
                        ))}
                    </div>
                </fieldset>

                {selectedKey === "other" && (
                    <div className="space-y-2">
                        <label htmlFor="report-details" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            {t("additionalDetails") || "Additional Details"}
                        </label>
                        <AppTextArea
                            id="report-details"
                            value={details}
                            onChange={(e) => setDetails(e.target.value)}
                            placeholder={t("provideMoreDetails") || "Please describe the issue..."}
                            rows={3}
                        />
                    </div>
                )}
            </div>
        </AddModal>
    );
};

export default ReportCommentModal;
