import React, { useState } from "react";
import Header from "../../components/header";
import MainModuleContainer from "../../components/ui/MainModuleContainer";
import { createContactMessage } from "../../services/contact";
import { Spinner } from "../../components/theme/Loader";
import { useTranslation } from "../../utils/useTranslation";
import { useSelector } from "react-redux";

const ContactUs = () => {
  const { t } = useTranslation();
  const theme = useSelector((state) => state.theme);
  const [form, setForm] = useState({ fullname: "", email_address: "", message: "" });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(null);
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    setForm((s) => ({ ...s, [e.target.name]: e.target.value }));
    // Clear the specific error when user starts typing again
    if (errors[e.target.name]) {
      setErrors((prev) => ({ ...prev, [e.target.name]: "" }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setSuccess(null);

    let newErrors = {};
    if (!form.fullname?.trim()) newErrors.fullname = t("fullNameRequired") || "Full Name is required";
    if (!form.email_address?.trim()) newErrors.email_address = t("emailRequired") || "Email is required";
    if (!form.message?.trim()) newErrors.message = t("messageRequired") || "Message is required";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    try {
      const payload = {
        Fullname: form.fullname,
        email_address: form.email_address,
        message: form.message,
      };

      await createContactMessage(payload);
      setSuccess(t("messageSent") || "Message sent successfully");
      setForm({ fullname: "", email_address: "", message: "" });
    } catch (err) {
      console.error("ContactUs: submit failed", err);
      // General API error can still be placed in a top-level general error
      setErrors({ global: err?.response?.data?.message || t("sendFailed") || "Failed to send message" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Header title={t("contactUs")} showSearchAdd={false} />

      <MainModuleContainer>
        <div className="max-w-3xl mx-auto p-6">
          {success && <div className="mb-4 text-green-600">{success}</div>}
          {errors.global && <div className="mb-4 text-red-600">{errors.global}</div>}

          <div className={`border-2 rounded p-6 ${theme.borderColor || 'border-gray-200'} bg-transparent`}>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  {t("fullName")}
                </label>
                <input
                  name="fullname"
                  value={form.fullname}
                  onChange={handleChange}
                  className={`w-full border rounded px-3 py-2 text-black dark:text-white bg-white dark:bg-dark_bg_3 ${errors.fullname ? 'border-red-500' : ''}`}
                  placeholder={t("fullNamePlaceholder")}
                />
                {errors.fullname && <p className="text-red-500 text-sm mt-1">{errors.fullname}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  {t("email")}
                </label>
                <input
                  name="email_address"
                  type="email"
                  value={form.email_address}
                  onChange={handleChange}
                  className={`w-full border rounded px-3 py-2 text-black dark:text-white bg-white dark:bg-dark_bg_3 ${errors.email_address ? 'border-red-500' : ''}`}
                  placeholder={t("emailPlaceholder")}
                />
                {errors.email_address && <p className="text-red-500 text-sm mt-1">{errors.email_address}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  {t("message")}
                </label>
                <textarea
                  name="message"
                  value={form.message}
                  onChange={handleChange}
                  rows={6}
                  className={`w-full border rounded px-3 py-2 text-black dark:text-white bg-white dark:bg-dark_bg_3 ${errors.message ? 'border-red-500' : ''}`}
                  placeholder={t("messagePlaceholder")}
                />
                {errors.message && <p className="text-red-500 text-sm mt-1">{errors.message}</p>}
              </div>

              <div className="flex justify-center mt-4">
                <button
                  type="submit"
                  className={`inline-flex items-center justify-center gap-2 px-6 py-3 rounded ${theme.bgColor || 'bg-yellow-400'} text-black dark:text-white font-semibold transition-opacity ${loading ? 'opacity-60 cursor-not-allowed' : 'hover:opacity-90'} w-40`}
                  disabled={loading}
                  aria-busy={loading}
                >
                  {loading ? <Spinner /> : t("send")}
                </button>
              </div>
            </form>
          </div>
        </div>
      </MainModuleContainer>
    </div>
  );
};

export default ContactUs;
