import React, { useState } from "react";
import AppInput from "../../../components/form/AppInput";

import AuthCard from "../../../components/card/AuthCard";
import Form from "../../../components/form/Form";
import AppLogo from "../../../components/ui/AppLogo";

import * as Yup from "yup";
import ErrorMessage from "../../../components/form/ErrorMessage";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { useLocation, useNavigate } from "react-router-dom";
import { Toast } from "../../../components/theme/Toast";
import { useDispatch, useSelector } from "react-redux";
import { resetPassword, resetLoading } from "../../../app/features/auth";
import { useTranslation } from "../../../utils/useTranslation";
import { useEffect } from "react";
import LanguagePicker from "../../../components/language/LanguagePicker";

const ResetPassword = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { isLoading } = useSelector((state) => state.auth);
  const { t } = useTranslation();

  useEffect(() => {
    dispatch(resetLoading());
  }, [dispatch]);

  const location = useLocation();

  const state = location?.state;

  const [isPassword, setIsPassword] = useState(true);
  const [isConfirmPassword, setIsConfirmPassword] = useState(true);

  const handleResetPassword = async (data, { resetForm }) => {
    try {
      const { statusCode, message } = await dispatch(
        resetPassword({
          id: state?.userId,
          password: data.password,
          confirmPassword: data.confirmPassword,
        })
      ).unwrap();
      if (statusCode === 200) {
        Toast("success", message);
        resetForm();
        setTimeout(() => {
          navigate("/", {
            replace: true,
          });
        });
      }
    } catch (error) {
      console.error(error);
      Toast("error", error?.message);
    }
  };
  const validationSchema = Yup.object().shape({
    password: Yup.string()
      .required(t("passwordRequired"))
      .min(8, t("passwordMinLength"))
      .max(20, t("passwordMaxLength"))
      .matches(/[a-zA-Z]/, t("passwordLetterRequired"))
      .matches(/[0-9]/, t("passwordNumberRequired"))
      .matches(/[\W_]/, t("passwordSpecialCharRequired")),
    confirmPassword: Yup.string()
      .required(t("confirmPasswordRequired"))
      .oneOf([Yup.ref("password"), null], t("passwordsMustMatch")),
  });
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
        {/* Language Picker in top-right corner */}
        <div className="fixed top-4 right-4 z-50">
          <LanguagePicker />
        </div>

        <Form
          initialValues={{
            password: "",
            confirmPassword: "",
          }}
          validationSchema={validationSchema}
          onSubmit={handleResetPassword}
        >
          {({ values, handleChange, handleSubmit }) => (
            <AuthCard
              title={t("resetPasswordTitle")}
              description={t("resetPasswordDescription")}
              btnTitle={t("update")}
              onBtnPress={handleSubmit}
              isLoading={isLoading}
            >
              <AppInput
                type={`${isPassword ? "password" : "text"}`}
                label={t("password")}
                placeholder={t("passwordPlaceholder")}
                icon={isPassword ? FaEye : FaEyeSlash}
                onIconClick={() => setIsPassword((prev) => !prev)}
                name={"password"}
                onChange={handleChange("password")}
                value={values["password"]}
              />

              <ErrorMessage name={"password"} />

              <AppInput
                label={t("confirmPassword")}
                placeholder={t("passwordPlaceholder")}
                icon={isConfirmPassword ? FaEye : FaEyeSlash}
                onIconClick={() => setIsConfirmPassword((prev) => !prev)}
                type={`${isConfirmPassword ? "password" : "text"}`}
                name={"confirmPassword"}
                onChange={handleChange("confirmPassword")}
                value={values["confirmPassword"]}
              />

              <ErrorMessage name={"confirmPassword"} />
            </AuthCard>
          )}
        </Form>
      </div>
    </div>
  );
};

export default ResetPassword;
