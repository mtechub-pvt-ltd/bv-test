import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Modal from "./Modal";
import BadgeIcon from "../ui/BadgeIcon";
import { Toast } from "../theme/Toast";
import { useTranslation } from "../../utils/useTranslation";
import {
  fetchGoldBadgeStatus,
} from "../../services/goldBadge";
import { uploadImage } from "../../utils/permanentMedia";
import {
  FaBuilding,
  FaCheckCircle,
  FaExclamationCircle,
  FaTimesCircle,
  FaGlobe,
  FaFileUpload,
  FaNewspaper,
  FaEnvelope,
  FaPhone,
  FaPlus,
  FaTrash,
  FaCreditCard,
  FaClock,
  FaShieldAlt,
  FaEdit,
} from "react-icons/fa";

const ENTITY_TYPES = [
  "Registered Business",
  "Non-Profit Organization",
  "Government Agency",
  "Public Institution",
];

const GoldBadgeVerificationModal = ({
  isOpen,
  onClose,
  token,
  user,
  tier = "gold_premium",
  onProceedCheckout,
}) => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingRegDoc, setUploadingRegDoc] = useState(false);
  const [uploadingLicense, setUploadingLicense] = useState(false);
  const [appData, setAppData] = useState(null);
  const [showForm, setShowForm] = useState(false);

  // Form State
  const [businessName, setBusinessName] = useState("");
  const [entityType, setEntityType] = useState(ENTITY_TYPES[0]);
  const [website, setWebsite] = useState("");
  const [regDocUrl, setRegDocUrl] = useState("");
  const [licenseUrl, setLicenseUrl] = useState("");
  const [mediaUrls, setMediaUrls] = useState([""]);

  const loadStatus = useCallback(async () => {
    if (!token) return;
    setLoadingStatus(true);
    try {
      const res = await fetchGoldBadgeStatus({ token });
      setAppData(res);
      if (res?.application) {
        const app = res.application;
        setBusinessName(app.business_name || "");
        setEntityType(app.entity_type || ENTITY_TYPES[0]);
        setWebsite(app.official_website || "");
        setRegDocUrl(app.registration_document_url || "");
        setLicenseUrl(app.business_license_url || "");
        setMediaUrls(
          Array.isArray(app.media_coverage_urls) && app.media_coverage_urls.length > 0
            ? app.media_coverage_urls
            : [""]
        );
        setContactEmail(app.contact_email || "");
        setContactPhone(app.contact_phone || "");
        setNotes(app.additional_notes || "");
      }
    } catch (error) {
      console.error("Failed to load Gold badge status:", error);
    } finally {
      setLoadingStatus(false);
    }
  }, [token]);

  useEffect(() => {
    if (isOpen) {
      loadStatus();
    }
  }, [isOpen, loadStatus]);

  const handleFileUpload = async (file, type) => {
    if (!file) return;
    if (type === "regDoc") setUploadingRegDoc(true);
    if (type === "license") setUploadingLicense(true);

    try {
      const uploadedUrl = await uploadImage(file, { token });
      if (type === "regDoc") {
        setRegDocUrl(uploadedUrl);
        Toast("success", t("regDocUploaded") || "Registration document uploaded!");
      } else {
        setLicenseUrl(uploadedUrl);
        Toast("success", t("licenseUploaded") || "Business license uploaded!");
      }
    } catch (error) {
      Toast("error", error?.message || "File upload failed.");
    } finally {
      if (type === "regDoc") setUploadingRegDoc(false);
      if (type === "license") setUploadingLicense(false);
    }
  };

  const handleAddMediaUrl = () => {
    setMediaUrls((prev) => [...prev, ""]);
  };

  const handleRemoveMediaUrl = (index) => {
    setMediaUrls((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMediaUrlChange = (index, value) => {
    setMediaUrls((prev) => {
      const updated = [...prev];
      updated[index] = value;
      return updated;
    });
  };

  const handleFormSubmitAndPay = async (e) => {
    e.preventDefault();
    if (!businessName.trim()) {
      Toast("error", t("businessNameRequired") || "Business / Organization name is required.");
      return;
    }

    const validMediaUrls = mediaUrls.filter((u) => u && u.trim());
    const hasAnyProof = Boolean(
      regDocUrl.trim() ||
      website.trim() ||
      licenseUrl.trim() ||
      validMediaUrls.length > 0
    );

    if (!hasAnyProof) {
      Toast(
        "error",
        "Please provide at least one proof: Registration Document, Business License, Official Website URL, or News Coverage link."
      );
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        business_name: businessName.trim(),
        entity_type: entityType,
        official_website: website.trim(),
        registration_document_url: regDocUrl.trim(),
        business_license_url: licenseUrl.trim(),
        media_coverage_urls: validMediaUrls,
      };

      try {
        localStorage.setItem("pending_gold_badge_app", JSON.stringify(payload));
      } catch (err) {}

      Toast("success", "Verification details recorded! Opening checkout...");

      if (onProceedCheckout) {
        onClose();
        onProceedCheckout(tier);
      }
    } catch (error) {
      Toast("error", error?.message || "Error preparing checkout.");
    } finally {
      setSubmitting(false);
    }
  };

  const status = appData?.status || "not_applied";
  const application = appData?.application;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={""} size="sm">
      <div className="flex flex-col items-center px-3 py-2 text-center">
        
        {/* Medallion Header Badge */}
        <div className="relative mb-2 flex items-center justify-center p-3 rounded-full bg-gradient-to-tr from-amber-500/20 via-yellow-500/10 to-amber-600/20 border border-amber-400/40 dark:border-amber-600/40 shadow-lg shadow-amber-500/10">
          <BadgeIcon tier={tier || "gold_premium"} size="lg" />
        </div>

        <h2 className="text-lg font-black text-slate-900 dark:text-white tracking-tight mb-1">
          {t("businessVerificationChecklist") || "Gold Badge Business Verification"}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 max-w-md leading-relaxed font-medium">
          {t("businessVerificationDesc") || "Demonstrated Notability: Reserved for registered businesses, non-profits, government agencies, & public institutions."}
        </p>

        {loadingStatus ? (
          <div className="py-10 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-3 border-amber-500 border-t-transparent mb-2"></div>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {t("retrievingVerificationStatus") || "Retrieving verification status..."}
            </p>
          </div>
        ) : status === "approved" ? (
          /* APPROVED SCREEN */
          <div className="w-full bg-gradient-to-b from-emerald-500/10 to-emerald-600/5 dark:from-emerald-950/40 dark:to-emerald-900/20 border border-emerald-500/30 rounded-2xl p-5 text-left shadow-sm">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2.5 rounded-xl bg-emerald-500 text-white font-extrabold text-lg shrink-0 shadow-md shadow-emerald-500/20">
                <FaCheckCircle />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  {t("businessVerificationApproved") || "Business Verification Approved"}
                </h3>
                <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {application?.business_name} • <span className="font-semibold">{application?.entity_type}</span>
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mb-4 leading-relaxed font-medium">
              {t("businessVerificationApprovedDesc") || "Your business records have been verified by the administration team. You can subscribe or upgrade to any Gold Badge plan directly."}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  if (onProceedCheckout) {
                    onClose();
                    onProceedCheckout(tier);
                  }
                }}
                className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-600 hover:via-yellow-600 text-white font-black uppercase text-xs tracking-wider shadow-md shadow-amber-500/20 transition active:scale-[0.99] flex items-center justify-center gap-2"
              >
                <FaCreditCard />
                {t("proceedToCheckout") || "Proceed to Checkout"}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="py-3.5 px-4 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs hover:bg-slate-300 transition"
              >
                {t("close") || "Close"}
              </button>
            </div>
          </div>
        ) : status === "pending" && !showForm ? (
          /* PENDING REVIEW SCREEN */
          <div className="w-full bg-gradient-to-b from-amber-500/10 via-yellow-500/5 to-amber-600/5 dark:from-amber-950/40 dark:to-amber-900/20 border border-amber-500/30 rounded-2xl p-5 text-left shadow-sm">
            
            {/* Status Header */}
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-amber-200/60 dark:border-amber-800/40">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500 text-white font-extrabold text-base shrink-0 shadow-md shadow-amber-500/20">
                  <FaClock className="animate-pulse" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    {t("applicationUnderReview") || "Application Under Review"}
                  </h3>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping"></span>
                    <span className="text-xs font-extrabold text-amber-700 dark:text-amber-400">
                      {t("inQueueForAdminVerification") || "In Queue for Admin Verification"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Application Summary Box */}
            <div className="bg-white/80 dark:bg-slate-800/80 rounded-xl p-3.5 border border-slate-200/80 dark:border-slate-700/80 mb-4 space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-500 dark:text-slate-400">{t("businessEntityLabel") || "Business / Entity:"}</span>
                <span className="font-black text-slate-900 dark:text-white">{application?.business_name}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-500 dark:text-slate-400">{t("categoryLabel") || "Category:"}</span>
                <span className="font-bold text-amber-600 dark:text-amber-400 px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800">
                  {application?.entity_type}
                </span>
              </div>
              {application?.created_at && (
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-slate-500 dark:text-slate-400">{t("submittedOnLabel") || "Submitted On:"}</span>
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {new Date(application.created_at).toLocaleDateString()}
                  </span>
                </div>
              )}
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 mb-5 leading-relaxed font-medium">
              {t("applicationUnderReviewDesc") || "Your official business registration records and proof of notability are being reviewed by the admin team. Once approved, your Gold Badge will activate automatically."}
            </p>

            {/* Action Buttons */}
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="flex-1 py-3 px-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs hover:bg-slate-50 dark:hover:bg-slate-750 transition shadow-xs flex items-center justify-center gap-1.5"
              >
                <FaEdit className="text-slate-400" />
                Edit Details
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-600 hover:to-yellow-600 text-white font-black text-xs uppercase tracking-wider shadow-md shadow-amber-500/20 transition active:scale-[0.99]"
              >
                Close
              </button>
            </div>
          </div>
        ) : status === "rejected" && !showForm ? (
          /* REJECTED SCREEN */
          <div className="w-full bg-gradient-to-b from-rose-500/10 via-rose-500/5 to-rose-600/5 dark:from-rose-950/40 dark:to-rose-900/20 border border-rose-500/30 rounded-2xl p-5 text-left shadow-sm">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2.5 rounded-xl bg-rose-600 text-white font-extrabold text-base shrink-0 shadow-md shadow-rose-600/20">
                <FaTimesCircle />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  Application Requires Revision
                </h3>
                <p className="text-xs font-bold text-rose-600 dark:text-rose-400 mt-0.5">
                  Submitted for: {application?.business_name}
                </p>
              </div>
            </div>
            {application?.rejection_reason && (
              <div className="p-3.5 bg-white/90 dark:bg-slate-800/90 rounded-xl border border-rose-200 dark:border-rose-800/60 mb-4 shadow-xs">
                <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 block mb-1 uppercase tracking-wider">
                  Admin Feedback:
                </span>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-normal font-medium">{application.rejection_reason}</p>
              </div>
            )}
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="w-full py-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs uppercase tracking-wider transition shadow-md shadow-rose-600/20 active:scale-[0.99]"
            >
              Update Details & Re-submit
            </button>
          </div>
        ) : (
          /* APPLICATION FORM */
          <form onSubmit={handleFormSubmitAndPay} className="w-full text-left space-y-3.5">
            
            {/* Section 1: Business Profile */}
            <div className="bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80 p-4 rounded-2xl space-y-3">
              <div className="flex items-center gap-2 text-sm font-black text-slate-800 dark:text-slate-200 pb-1.5 border-b border-slate-200/60 dark:border-slate-700/60">
                <FaBuilding className="text-amber-500 text-base" /> Business Profile
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
                    Business / Organization Name <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-3.5 text-slate-400 text-sm">
                      <FaBuilding />
                    </span>
                    <input
                      type="text"
                      required
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="e.g. Acme Corporation"
                      className="w-full pl-9 pr-3 py-3 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
                    Entity Category <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={entityType}
                    onChange={(e) => setEntityType(e.target.value)}
                    className="w-full px-3 py-3 text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition"
                  >
                    {ENTITY_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
                  Official Website URL
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-3.5 text-slate-400 text-sm">
                    <FaGlobe />
                  </span>
                  <input
                    type="url"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://www.company.com"
                    className="w-full pl-9 pr-3 py-3 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Verification Documents */}
            <div className="bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80 p-4 rounded-2xl space-y-3">
              <div className="flex items-center justify-between gap-2 text-sm font-black text-slate-800 dark:text-slate-200 pb-1.5 border-b border-slate-200/60 dark:border-slate-700/60">
                <div className="flex items-center gap-2">
                  <FaShieldAlt className="text-amber-500 text-base" /> Verification Records & Proof
                </div>
                <span className="text-[10px] font-extrabold text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-300/40 dark:border-amber-700/40 px-2 py-0.5 rounded-lg">
                  Provide at least 1 proof *
                </span>
              </div>

              <div className="space-y-3.5">
                {/* Registration Document */}
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
                    Registration Document
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <span className="absolute left-3 top-3.5 text-slate-400 text-sm">
                        <FaFileUpload />
                      </span>
                      <input
                        type="text"
                        value={regDocUrl}
                        onChange={(e) => setRegDocUrl(e.target.value)}
                        placeholder="Document URL (PDF / Image)"
                        className="w-full pl-9 pr-3 py-3 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition"
                      />
                    </div>
                    <label className="shrink-0 px-4 py-3 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-[0.98] text-white font-black text-xs cursor-pointer shadow-xs transition flex items-center gap-1.5">
                      <FaFileUpload className="text-xs" />
                      {uploadingRegDoc ? "Uploading..." : "Upload File"}
                      <input
                        type="file"
                        accept="image/*,.pdf,.doc,.docx"
                        onChange={(e) => handleFileUpload(e.target.files[0], "regDoc")}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {/* Business License / Proof */}
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1">
                    Business License / Proof <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <span className="absolute left-3 top-3.5 text-slate-400 text-sm">
                        <FaFileUpload />
                      </span>
                      <input
                        type="text"
                        value={licenseUrl}
                        onChange={(e) => setLicenseUrl(e.target.value)}
                        placeholder="License URL (Optional)"
                        className="w-full pl-9 pr-3 py-3 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition"
                      />
                    </div>
                    <label className="shrink-0 px-4 py-3 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-[0.98] text-white font-black text-xs cursor-pointer shadow-xs transition flex items-center gap-1.5">
                      <FaFileUpload className="text-xs" />
                      {uploadingLicense ? "Uploading..." : "Upload File"}
                      <input
                        type="file"
                        accept="image/*,.pdf,.doc,.docx"
                        onChange={(e) => handleFileUpload(e.target.files[0], "license")}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Media Proof */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
                    Media & News Coverage Links (Notability Proof)
                  </label>
                  <button
                    type="button"
                    onClick={handleAddMediaUrl}
                    className="flex items-center gap-1 text-xs font-black text-amber-600 dark:text-amber-400 hover:underline"
                  >
                    <FaPlus className="text-[9px]" /> Add Link
                  </button>
                </div>
                <div className="space-y-2">
                  {mediaUrls.map((url, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <span className="absolute left-3 top-3.5 text-slate-400 text-sm">
                          <FaNewspaper />
                        </span>
                        <input
                          type="url"
                          value={url}
                          onChange={(e) => handleMediaUrlChange(idx, e.target.value)}
                          placeholder="https://news.com/article-about-company"
                          className="w-full pl-9 pr-3 py-3 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition"
                        />
                      </div>
                      {mediaUrls.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveMediaUrl(idx)}
                          className="p-2 text-rose-500 hover:text-rose-600 transition"
                        >
                          <FaTrash className="text-sm" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Form Actions */}
            <div className="flex gap-3 pt-1">
              {status !== "not_applied" && (
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="py-3.5 px-6 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 font-extrabold text-sm hover:bg-slate-300 transition"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-4 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-600 hover:to-yellow-600 text-white font-black text-sm uppercase tracking-wider shadow-md shadow-amber-500/20 transition active:scale-[0.99] flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <FaCreditCard className="text-base" />
                {submitting ? "Opening Checkout..." : "Proceed to Payment"}
              </button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
};

export default GoldBadgeVerificationModal;
