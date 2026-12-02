import React, { useEffect, useState } from "react";
import Form from "../../../components/form/Form";
import AuthCard from "../../../components/card/AuthCard";
import AppInput from "../../../components/form/AppInput";
import AppLogo from "../../../components/ui/AppLogo";

import * as Yup from "yup";
import { Toast } from "../../../components/theme/Toast";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { verifyOtp, resetLoading, verifyEmailOtp, resendEmailVerificationOtp, forgotPassword } from "../../../app/features/auth";
import { useTranslation } from "../../../utils/useTranslation";
import LanguagePicker from "../../../components/language/LanguagePicker";

const RESEND_COOLDOWN_SECONDS = 60;

const VerifyEmail = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isLoading } = useSelector((state) => state.auth);
  const location = useLocation();
  const { t } = useTranslation();
  const [isResending, setIsResending] = useState(false);
  const [resendTimer, setResendTimer] = useState(RESEND_COOLDOWN_SECONDS);

  useEffect(() => {
    dispatch(resetLoading());
  }, [dispatch]);

  useEffect(() => {
    if (resendTimer <= 0) return undefined;

    const interval = setInterval(() => {
      setResendTimer((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => clearInterval(interval);
  }, [resendTimer]);

  const state = location?.state;
  const isRegistration = state?.isRegistration || false;

  const handleVerifyOtp = async (data, { resetForm }) => {
    try {
      const otpDigits = data.otp.join("");
      
      if (isRegistration) {
        // Email verification after registration
        const { statusCode, message } = await dispatch(
          verifyEmailOtp({ code: otpDigits, email: state?.email, role: "user" })
        ).unwrap();
        if (statusCode === 200) {
          resetForm();
          Toast("success", message);
          setTimeout(() => {
            navigate("/", { state: { fromEmailVerification: true } });
          }, 2000);
        }
      } else {
        // OTP verification for forgot password
        const { statusCode, message, userId } = await dispatch(
          verifyOtp({ code: otpDigits, email: state?.email, role: "user" })
        ).unwrap();
        if (statusCode === 200) {
          resetForm();
          Toast("success", message);
          setTimeout(() => {
            navigate("/reset-password", { state: { userId } });
          }, 2000);
        }
      }
    } catch (error) {
      Toast("error", error?.message);
    }
  };

  const handleResendOtp = async () => {
    if (resendTimer > 0 || isResending) return;

    try {
      setIsResending(true);
      const payload = { email: state?.email, role: "user" };
      const { statusCode, message } = await dispatch(
        isRegistration
          ? resendEmailVerificationOtp(payload)
          : forgotPassword(payload)
      ).unwrap();
      if (statusCode === 200) {
        Toast("success", message);
        setResendTimer(RESEND_COOLDOWN_SECONDS);
      }
    } catch (error) {
      Toast("error", error?.message || "Failed to resend OTP");
    } finally {
      setIsResending(false);
    }
  };

  const emailDescription = (
    <>
      {t("verifyEmailDescription")}{" "}
      <span className="font-semibold">{state?.email}</span>
    </>
  );

  useEffect(() => {
    if (!state?.email) {
      if (isRegistration) {
        navigate("/sign-up");
      } else {
        navigate("/forgot-password");
      }
    }
  }, [state, navigate, isRegistration]);

  return (
    <div className="grid-2">
      <div className="logo-container">
        <div className="flex align-center items-center">
          <AppLogo
            alt="Wotcha Gotcha logo"
            className="w-25 h-auto"
            style={{ marginTop: "20%" }}
          />
        </div>
      </div>

      <div className="relative">
        <div className="absolute top-4 right-4 z-10">
          <LanguagePicker />
        </div>

        <Form
          initialValues={{ otp: ["", "", "", ""] }}
          validationSchema={Yup.object().shape({
            otp: Yup.array()
              .of(Yup.string().length(1, t("mustBeOneDigit")).required(t("required")))
              .required(t("otpRequired")),
          })}
          onSubmit={handleVerifyOtp}
        >
          {({ values, setFieldValue, handleSubmit }) => (
            <AuthCard
              title={isRegistration ? t("verifyEmailTitle") || "Verify Email" : t("verifyEmailTitle")}
              description={emailDescription}
              btnTitle={t("verify")}
              onBtnPress={handleSubmit}
              isLoading={isLoading}
            >
              <div className="flex-center gap-5">
                {values.otp.map((input, index) => (
                  <AppInput
                    key={index}
                    id={`otp-input-${index}`}
                    type="text"
                    name={`otp[${index}]`}
                    value={values.otp[index]}
                    onChange={(e) => {
                      const val = e.target.value.slice(-1);
                      setFieldValue(`otp[${index}]`, val);
                      if (val && index < 3) document.getElementById(`otp-input-${index + 1}`)?.focus();
                      if (!val && index > 0) document.getElementById(`otp-input-${index - 1}`)?.focus();
                    }}
                    styles={`w-14 h-14 text-center`}
                    maxLength="1"
                  />
                ))}
              </div>
              
              <div className="mt-6 text-center">
                <p className="text-sm text-gray-600 mb-2">{t("didntReceiveCode")}</p>
                {resendTimer > 0 ? (
                  <p className="text-sm text-gray-500">
                    {t("resendOtpIn")} {resendTimer}s
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={isResending}
                    className="text-blue-500 hover:text-blue-600 underline text-sm font-semibold disabled:opacity-50"
                  >
                    {isResending ? t("resending") : t("resendOtp")}
                  </button>
                )}
              </div>
            </AuthCard>
          )}
        </Form>
      </div>
    </div>
  );
};

export default VerifyEmail;
