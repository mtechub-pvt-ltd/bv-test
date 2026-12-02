import React, { useState } from "react";
import AppInput from "../../../components/form/AppInput";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { MdMarkEmailUnread } from "react-icons/md";
import Button from "../../../components/form/Button";
import AppLogo from "../../../components/ui/AppLogo";
import { useDispatch, useSelector } from "react-redux";
import Form from "../../../components/form/Form";
import * as Yup from "yup";
import ErrorMessage from "../../../components/form/ErrorMessage";
import { Toast } from "../../../components/theme/Toast";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { loginUser, resetLoading, resendEmailVerificationOtp } from "../../../app/features/auth";
import { useTranslation } from "../../../utils/useTranslation";
import { useEffect } from "react";
import LanguagePicker from "../../../components/language/LanguagePicker";

const Login = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { textColor, bgColor } = useSelector((state) => state.theme);
  const { isLoading } = useSelector((state) => state.auth);
  const [isPassword, setIsPassword] = useState(true);
  const [emailVerifyError, setEmailVerifyError] = useState(null);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [requires2FA, setRequires2FA] = useState(false);
  const [pendingLogin, setPendingLogin] = useState(null);
  const [otp, setOtp] = useState("");
  const [isVerifying2FA, setIsVerifying2FA] = useState(false);
  const [isResending2FA, setIsResending2FA] = useState(false);
  const { t } = useTranslation();

  const queryParams = new URLSearchParams(location.search);
  const returnUrl = queryParams.get("returnUrl");

  useEffect(() => {
    dispatch(resetLoading());
  }, [dispatch]);

  const finishLoginSuccess = (resetForm) => {
    if (typeof resetForm === "function") resetForm();
    setRequires2FA(false);
    setPendingLogin(null);
    setOtp("");
    Toast("success", t("loginSuccessfully"));
    if (returnUrl) {
      navigate(decodeURIComponent(returnUrl));
    } else {
      navigate("/");
    }
  };

  const handleLogin = async (data, { resetForm }) => {
    setEmailVerifyError(null);
    try {
      const result = await dispatch(loginUser(data)).unwrap();
      if (result?.requires_2fa) {
        setRequires2FA(true);
        setPendingLogin({
          email: data.email,
          password: data.password,
          role: data.role || "user",
        });
        Toast("success", t("enterLoginOtp") || "Enter the code sent to your email");
        return;
      }
      if (result?.statusCode === 200) {
        finishLoginSuccess(resetForm);
      }
    } catch (error) {
      if (error?.requiresEmailVerification) {
        setEmailVerifyError({
          message: error?.message || "Please verify your email before logging in.",
          email: error?.email || "",
        });
      } else {
        Toast("error", error?.message || t("errorDuringLogin"));
      }
    }
  };

  const handleVerify2FA = async () => {
    const cleanOtp = String(otp || "").replace(/\D/g, "");
    if (!pendingLogin || !cleanOtp) {
      Toast("error", t("enterLoginOtp") || "Enter the verification code");
      return;
    }
    setIsVerifying2FA(true);
    try {
      const result = await dispatch(
        loginUser({ ...pendingLogin, otp: cleanOtp })
      ).unwrap();
      if (result?.statusCode === 200 && result?.user?.token) {
        finishLoginSuccess();
      }
    } catch (error) {
      Toast("error", error?.message || t("errorDuringLogin"));
    } finally {
      setIsVerifying2FA(false);
    }
  };

  const handleResend2FA = async () => {
    if (!pendingLogin?.email) return;
    setIsResending2FA(true);
    try {
      await dispatch(
        resendEmailVerificationOtp({
          email: pendingLogin.email,
          role: pendingLogin.role || "user",
          purpose: "login_2fa",
        })
      ).unwrap();
      Toast("success", t("resendLoginOtp") || "Verification code resent");
    } catch (err) {
      Toast("error", err?.message || t("errorDuringLogin"));
    } finally {
      setIsResending2FA(false);
    }
  };

  const handleVerifyEmail = async () => {
    if (!emailVerifyError?.email) return;
    setIsSendingOtp(true);
    try {
      await dispatch(resendEmailVerificationOtp({
        email: emailVerifyError.email,
        role: "user",
      })).unwrap();
      Toast("success", t("otpSentSuccess") || "Verification email sent! Please check your inbox.");
    } catch (err) {
      Toast("info", t("navigatingToVerify") || "Redirecting to verification screen...");
    } finally {
      setIsSendingOtp(false);
      navigate("/verify-email", {
        state: { email: emailVerifyError.email, isRegistration: true },
      });
    }
  };

  return (
    <div className="grid-2">
      <div className="logo-container">
        <div className="flex items-center justify-center w-full h-full p-4">
          <AppLogo
            alt="Wotcha Gotcha logo"
            className="w-full max-w-2xl lg:max-w-3xl h-auto object-contain"
          />
        </div>
      </div>

      <div className="relative w-full h-full flex items-center justify-center p-4 sm:p-6 lg:p-10">
        <div className="fixed top-4 right-4 z-50">
          <LanguagePicker />
        </div>

        {requires2FA ? (
          <div className="flex h-full w-full items-center justify-center p-4">
            <div className="bg-white dark:bg-dark_bg_5 flex flex-col items-center text-center rounded-3xl shadow-xl p-8 lg:px-12 w-full max-w-md">
            <div className="w-16 h-16 rounded-full border border-gray-200 flex items-center justify-center mb-6">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-[#FF6600]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            
            <h1 className="text-2xl font-bold mb-3">{t("verifyItsYou") || "Verify it's you"}</h1>
            
            <p className="text-sm text-gray-500 mb-8">
              {t("enterCodeSentTo") || "Enter the 4-digit code we sent to"} <br/>
              <span className="font-bold text-gray-900">{pendingLogin?.email}</span>
            </p>

            <div className="flex justify-center gap-4 mb-8 w-full">
              {[0, 1, 2, 3].map((index) => (
                <AppInput
                  key={index}
                  id={`login-otp-input-${index}`}
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  name={`otp[${index}]`}
                  value={otp[index] || ""}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, "").slice(-1);
                    let newOtp = (otp || "").split("");
                    newOtp[index] = val;
                    const nextOtp = [0, 1, 2, 3].map(i => newOtp[i] || "").join("");
                    setOtp(nextOtp);
                    if (val && index < 3) document.getElementById(`login-otp-input-${index + 1}`)?.focus();
                    if (!val && index > 0) document.getElementById(`login-otp-input-${index - 1}`)?.focus();
                  }}
                  styles="w-14 h-14 text-center text-xl font-semibold"
                  maxLength="1"
                />
              ))}
            </div>

            <Button
              title={t("verifyOtp") || "Verify code"}
              width={true}
              onClick={handleVerify2FA}
              isLoading={isVerifying2FA || isLoading}
            />

            <div className="mt-6 flex items-center justify-center gap-2 text-sm w-full">
              <span className="text-gray-500">{t("didntGetIt") || "Didn't get it?"}</span>
              <button
                type="button"
                disabled={isResending2FA}
                onClick={handleResend2FA}
                className="text-[#FF6600] font-semibold hover:underline"
              >
                {isResending2FA ? (t("sending") || "Sending...") : (t("resendLoginOtp") || "Resend code")}
              </button>
            </div>

            <div className="w-full h-px bg-gray-200 my-8"></div>

            <button
              type="button"
              className="text-gray-500 text-sm font-medium flex items-center justify-center gap-2 hover:text-gray-700 w-full mb-4"
              onClick={() => {
                setRequires2FA(false);
                setPendingLogin(null);
                setOtp("");
              }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              {t("backToSignIn") || "Back to sign in"}
            </button>
          </div>
          </div>
        ) : (
          <Form
            initialValues={{
              email: "",
              password: "",
              role: "user",
            }}
            validationSchema={Yup.object().shape({
              email: Yup.string()
                .email(t("invalidEmailAddress"))
                .required(t("emailRequired")),
              password: Yup.string().required(t("passwordRequired")),
            })}
            onSubmit={handleLogin}
          >
            {({ handleSubmit, values, handleChange }) => (
              <div className="form-container">
                <div className="lg:hidden w-full flex justify-center mb-1">
                  <AppLogo alt="Wotcha Gotcha logo" className="h-12 w-auto object-contain" />
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white mb-1">
                  {t("welcomeMessage")}
                </h1>

                {emailVerifyError && (
                  <div className="w-full flex flex-col gap-3 bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-300 dark:border-yellow-700 rounded-xl px-4 py-4 mb-2">
                    <div className="flex items-start gap-3">
                      <MdMarkEmailUnread className="text-yellow-600 dark:text-yellow-400 w-6 h-6 flex-shrink-0 mt-0.5" />
                      <div className="flex flex-col gap-1">
                        <p className="text-sm font-semibold text-yellow-800 dark:text-yellow-300">
                          {t("emailNotVerified") || "Email Not Verified"}
                        </p>
                        <p className="text-sm text-yellow-700 dark:text-yellow-300">
                          {emailVerifyError.message}
                        </p>
                        {emailVerifyError.email && (
                          <p className="text-xs text-yellow-600 dark:text-yellow-400 font-mono break-all">
                            {emailVerifyError.email}
                          </p>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isSendingOtp}
                      onClick={handleVerifyEmail}
                      className={`w-full py-2 rounded-lg text-white text-sm font-bold transition-all hover:opacity-90 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${bgColor || "bg-yellow-500"}`}
                    >
                      {isSendingOtp
                        ? (t("sending") || "Sending...")
                        : (t("verifyEmail") || "Verify Email Now")}
                    </button>
                  </div>
                )}

                <div className="input-container">
                  <AppInput
                    type="email"
                    label={t("email")}
                    placeholder={t("emailPlaceholder")}
                    name="email"
                    value={values.email}
                    onChange={handleChange}
                  />
                  <ErrorMessage name={"email"} />
                </div>

                <div className="input-container">
                  <AppInput
                    type={`${isPassword ? "password" : "text"}`}
                    label={t("password")}
                    placeholder={t("passwordPlaceholder")}
                    icon={isPassword ? FaEye : FaEyeSlash}
                    onIconClick={() => setIsPassword((prev) => !prev)}
                    name="password"
                    value={values.password}
                    onChange={handleChange}
                  />
                  <ErrorMessage name={"password"} />
                </div>

                <Link
                  to={"/forgot-password"}
                  className={`forget-pass ${textColor}`}
                >
                  {t("forgotPassword")}
                </Link>

                <Button
                  title={t("signIn")}
                  width={true}
                  onClick={handleSubmit}
                  isLoading={isLoading}
                />

                <Link
                  to={"/sign-up"}
                  className={`mt-2 text-light_text_1 dark:text-dark_text_1 `}
                >
                  {t("dontHaveAccount")}{" "}
                  <span className="text-blue-500 underline">{t("signUp")}</span>{" "}
                </Link>
              </div>
            )}
          </Form>
        )}
      </div>
    </div>
  );
};

export default Login;
