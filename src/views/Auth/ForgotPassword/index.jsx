import React from "react";
import AppInput from "../../../components/form/AppInput";
import AppLogo from "../../../components/ui/AppLogo";

import AuthCard from "../../../components/card/AuthCard";
import Form from "../../../components/form/Form";

import * as Yup from "yup";
import ErrorMessage from "../../../components/form/ErrorMessage";
import { useDispatch, useSelector } from "react-redux";
import { Toast } from "../../../components/theme/Toast";
import { useNavigate } from "react-router-dom";
import { forgotPassword, resetLoading } from "../../../app/features/auth";
import { useTranslation } from "../../../utils/useTranslation";
import { useEffect } from "react";
import LanguagePicker from "../../../components/language/LanguagePicker";

const ForgotPassword = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isLoading } = useSelector((state) => state.auth);
  const { t } = useTranslation();

  useEffect(() => {
    dispatch(resetLoading());
  }, [dispatch]);

  const handleSendCode = async (data, { resetForm }) => {
    data.role = "user";
    try {
      const { statusCode, message, userEmailExistResult } = await dispatch(
        forgotPassword(data)
      ).unwrap();
      if (statusCode === 200) {
        resetForm();
        Toast("success", message);
        setTimeout(() => {
          navigate("/verify-email", {
            state: { email: userEmailExistResult?.email },
          });
        }, 2000);
      }
    } catch (error) {
      Toast("error", error?.message);
    }
  };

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
        <div className="fixed top-4 right-4 z-50">
          <LanguagePicker />
        </div>

        <Form
          initialValues={{ email: "" }}
          validationSchema={Yup.object().shape({
            email: Yup.string()
              .email(t("invalidEmailAddress"))
              .required(t("emailRequired")),
          })}
          onSubmit={handleSendCode}
        >
          {({ values, handleChange, handleSubmit }) => (
            <AuthCard
              title={t("forgotPasswordTitle")}
              description={t("forgotPasswordDescription")}
              btnTitle={t("sendCode")}
              onBtnPress={handleSubmit}
              isLoading={isLoading}
            >
              <AppInput
                label={t("email")}
                placeholder={t("emailPlaceholder")}
                type="email"
                name={"email"}
                onChange={handleChange}
                value={values.email}
              />

              <ErrorMessage name={"email"} />
            </AuthCard>
          )}
        </Form>
      </div>
    </div>
  );
};

export default ForgotPassword;
