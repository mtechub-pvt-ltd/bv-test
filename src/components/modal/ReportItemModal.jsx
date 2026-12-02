import React, { useState } from "react";
import AddModal from "./AddModal";
import AppTextArea from "../form/AppTextArea";
import { Toast } from "../theme/Toast";
import { client } from "../../configs/client";
import { useSelector } from "react-redux";
import { useTranslation } from "../../utils/useTranslation";

const ReportItemModal = ({
    isOpen,
    onClose,
    moduleType,
    itemId,
    reportedUserId,
}) => {
    const { t } = useTranslation();
    const reasonKeys = [
        "inappropriateContent",
        "spamOrMisleading",
        "harassmentOrBullying",
        "hateSpeech",
        "copyrightViolation",
        "fakeOrScam",
        "violenceOrDangerous",
        "other",
    ];
    const humanizeKey = (value = "") =>
        String(value)
            .replace(/([a-z])([A-Z])/g, "$1 $2")
            .replace(/^./, (m) => m.toUpperCase());
    const safeT = (key) => {
        const translated = t(key);
        return translated === key ? humanizeKey(key) : translated;
    };
    const REPORT_REASONS = reasonKeys.map((key) => safeT(key));
    const [selectedReason, setSelectedReason] = useState("");
    const [details, setDetails] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const { user } = useSelector((state) => state.user);
    const { token } = useSelector((state) => state.auth);

    const resetForm = () => {
        setSelectedReason("");
        setDetails("");
    };

    const handleClose = () => {
        resetForm();
        onClose();
    };

    const handleSubmit = async () => {
        if (!selectedReason) {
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
                // include both variants to be compatible with different backend expectations
                module_type: moduleType,
                moduletype: moduleType,
                item_id: itemId,
                itemid: itemId,
                reporter_user_id: user?.id,
                reporter_userid: user?.id,
                reported_user_id: reportedUserId || itemId || 0,
                reported_userid: reportedUserId || itemId || 0,
                reason: selectedReason,
                ...(selectedReason === "Other" && details.trim() ? { details: details.trim() } : {}),
            };

            // Debug: show payload in console to help trace missing fields

            // Basic validation before sending to avoid server errors
            // Note: reported_user_id is optional — not all items have a distinct owner
            const missing = [];
            if (!payload.module_type && !payload.moduletype) missing.push("module_type/moduletype");
            if (!payload.item_id && !payload.itemid) missing.push("item_id/itemid");
            if (!payload.reporter_user_id && !payload.reporter_userid) missing.push("reporter_user_id/reporter_userid");
            if (!payload.reason) missing.push("reason");

            if (missing.length > 0) {
                // show debug info to help identify which prop is missing
                Toast("error", `Missing required fields: ${missing.join(", ")}`);
                setIsLoading(false);
                return;
            }


            await client.post("/itemReport/", payload, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            Toast("success", t("reportSuccess"));
            resetForm();
            onClose();
        } catch (error) {
            console.error("Report item error:", error);
            Toast(
                "error",
                error?.response?.data?.message || t("failedToSubmitReport")
            );
        } finally {
            setIsLoading(false);
        }
    };

    const actions = [
        {
            title: t("cancel"),
            onClick: handleClose,
        },
        {
            title: t("submitReport"),
            onClick: handleSubmit,
        },
    ];

    return (
        <div onClick={(e) => e.stopPropagation()}>
            <AddModal
                title={safeT("reportItem")}
                isOpen={isOpen}
                onClose={handleClose}
                actions={actions}
                isLoading={isLoading}
                legacy={false}
                size="md"
            >
                <div className="flex flex-col gap-4">
                    {/* Reason Dropdown */}
                    <div className="flex flex-col gap-1">
                        <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                            {safeT("reasonForReporting")} <span className="text-red-500">*</span>
                        </label>
                        <select
                            value={selectedReason}
                            onChange={(e) => setSelectedReason(e.target.value)}
                            className="w-full px-3 py-2 rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-dark_bg_2 text-sm text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-yellow-400 transition"
                        >
                            <option value="" disabled>
                                {safeT("selectAReason")}
                            </option>
                            {REPORT_REASONS.map((reason) => (
                                <option key={reason} value={reason}>
                                    {reason}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Additional Details */}
                    {selectedReason === t("other") && (
                        <div className="flex flex-col gap-1">
                            <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                                {t("additionalDetails")}{" "}
                                <span className="text-gray-400 font-normal">({t("optional")})</span>
                            </label>
                            <AppTextArea
                                placeholder={t("describeIssueDetail")}
                                value={details}
                                onChange={(e) => setDetails(e.target.value)}
                                rows={4}
                            />
                        </div>
                    )}

                    <p className="text-xs text-gray-400">
                        {t("reportReviewNote")}
                    </p>
                </div>
            </AddModal>
        </div>
    );
};

export default ReportItemModal;
