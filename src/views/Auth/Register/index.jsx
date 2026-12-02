import React, { useState } from "react";
import AppInput from "../../../components/form/AppInput";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import Button from "../../../components/form/Button";
import AppLogo from "../../../components/ui/AppLogo";
import { useDispatch, useSelector } from "react-redux";
import { uploadImage } from "../../../utils/permanentMedia";
import Form from "../../../components/form/Form";
import * as Yup from "yup";
import ErrorMessage from "../../../components/form/ErrorMessage";
import { Toast } from "../../../components/theme/Toast";
import { Link, useNavigate } from "react-router-dom";
import { registerUser, resetLoading } from "../../../app/features/auth";
import { useTranslation } from "../../../utils/useTranslation";
import { useEffect } from "react";
import LanguagePicker from "../../../components/language/LanguagePicker";
import CountrySelect from "../../../components/form/CountrySelect";
import { countryOptions } from "../../../utils/countries";

const Register = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isLoading } = useSelector((state) => state.auth);
  const [isPassword, setIsPassword] = useState(true);
  const [isConfirmPassword, setIsConfirmPassword] = useState(true);
  const { t } = useTranslation();

  useEffect(() => {
    dispatch(resetLoading());
  }, [dispatch]);

  const handleSignUP = async (data, { resetForm }) => {
    try {
      // Ensure payload contains city, country and province (may be empty strings)
      // The user enters one value for "State/Province/Region" stored as `province`
      // We pass it to backend for all three fields
      // Resolve country name from the country code selected via CountrySelect
      const selectedCountry = countryOptions.find((c) => c.id === data.country);
      const payload = {
        ...data,
        profession: data.profession || "",
        image: data.image || "",
        profile_image: data.image || "",
        user_image: data.image || "",
        city: data.city || "",
        country: selectedCountry?.name || data.country || "",
        country_code: data.country || "",
        province: data.province || "",
        state: data.province || "",
        region: data.province || "",
        address: data.address || "",
      };

      const { statusCode, email } = await dispatch(registerUser(payload)).unwrap();
      if (statusCode === 200) {
        resetForm();
        Toast("success", t("signUpSuccessfully"));
        // Redirect to email verification screen
        setTimeout(() => {
          navigate("/verify-email", { state: { email, isRegistration: true } });
        }, 1000);
      }
    } catch (error) {
      Toast("error", error?.message || t("errorDuringRegistration"));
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

      <div className="relative w-full h-full flex items-center justify-center p-4 sm:p-6 lg:p-10 overflow-hidden">
        {/* Language Picker in top-right corner */}
        <div className="fixed top-4 right-4 z-50">
          <LanguagePicker />
        </div>

        <Form
          initialValues={{
            email: "",
            password: "",
            confirmPassword: "",
            username: "",
            role: "user",
            profession: "",
            image: "",
            city: "",
            country: "",
            province: "",
            address: "",
          }}
          validationSchema={Yup.object().shape({
            username: Yup.string()
              .required(t("usernameRequired")),
            email: Yup.string()
              .email(t("invalidEmailAddress"))
              .required(t("emailRequired")),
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
            city: Yup.string().nullable().required(t("cityRequired")),
            country: Yup.string().nullable().required(t("countryRequired")),
            province: Yup.string().nullable().required(t("stateRequired")),
            profession: Yup.string().nullable().required(t("professionRequired")),
          })}
          onSubmit={handleSignUP}
        >
          {({ handleSubmit, values, handleChange, setFieldValue }) => (
            <div className="form-container">
              <div className="lg:hidden w-full flex justify-center mb-1">
                <AppLogo alt="Wotcha Gotcha logo" className="h-12 w-auto object-contain" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white mb-1">
                {t("welcomeMessage")}
              </h1>

              {/* Username & Email */}
              <div className="input-container grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <AppInput
                    type="text"
                    label={t("username")}
                    placeholder={t("usernamePlaceholder")}
                    name="username"
                    value={values.username}
                    onChange={handleChange}
                  />
                  <ErrorMessage name={"username"} />
                </div>
                <div>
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
              </div>

              {/* City & State */}
              <div className="input-container grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <AppInput
                    type="text"
                    label={t("city")}
                    placeholder={t("city")}
                    name="city"
                    value={values.city}
                    onChange={handleChange}
                  />
                  <ErrorMessage name={"city"} />
                </div>
                <div>
                  <AppInput
                    type="text"
                    label={t("stateProvinceRegion")}
                    placeholder={t("stateProvinceRegion")}
                    name="province"
                    value={values.province}
                    onChange={handleChange}
                  />
                  <ErrorMessage name={"province"} />
                </div>
              </div>

              {/* Country & Profession */}
              <div className="input-container grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <CountrySelect
                    label={t("country")}
                    name="country"
                    value={values.country}
                    onChange={(e) => {
                      setFieldValue("country", e.target.value);
                    }}
                    placeholder={t("selectCountry")}
                  />
                  <ErrorMessage name={"country"} />
                </div>
                <div>
                  <AppInput
                    type="text"
                    label={t("profession")}
                    placeholder={t("professionPlaceholder")}
                    name="profession"
                    value={values.profession}
                    onChange={handleChange}
                  />
                  <ErrorMessage name={"profession"} />
                </div>
              </div>

              {/* Address & Profile Image */}
              <div className="input-container grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <div>
                  <AppInput
                    type="text"
                    label={t("address")}
                    placeholder={t("addressPlaceholder")}
                    name="address"
                    value={values.address}
                    onChange={handleChange}
                  />
                  <ErrorMessage name={"address"} />
                </div>
                <div>
                  <label className="text-sm mb-1.5 block font-semibold">{t("profileImage")}</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="file"
                      accept="image/*"
                      className="text-xs text-gray-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-yellow-500 file:text-black hover:file:bg-yellow-600"
                      onChange={async (e) => {
                        const file = e.target.files && e.target.files[0];
                        if (!file) return;
                        try {
                          const secureUrl = await uploadImage(file);
                          if (secureUrl) setFieldValue("image", secureUrl);
                        } catch (err) {
                          console.error("Image upload failed", err);
                        }
                      }}
                    />
                    {values.image && (
                      <img src={values.image} alt={t("preview")} className="w-9 h-9 object-cover rounded-full border" />
                    )}
                  </div>
                </div>
              </div>

              {/* Password & Confirm Password */}
              <div className="input-container grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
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
                <div>
                  <AppInput
                    type={`${isConfirmPassword ? "password" : "text"}`}
                    label={t("confirmPassword")}
                    placeholder={t("passwordPlaceholder")}
                    icon={isConfirmPassword ? FaEye : FaEyeSlash}
                    onIconClick={() => setIsConfirmPassword((prev) => !prev)}
                    name="confirmPassword"
                    value={values.confirmPassword}
                    onChange={handleChange}
                  />
                  <ErrorMessage name={"confirmPassword"} />
                </div>
              </div>

              <Button
                title={t("signUp")}
                width={true}
                onClick={handleSubmit}
                isLoading={isLoading}
              />

              <Link
                to={"/"}
                className={`mt-2 text-light_text_1 dark:text-dark_text_1 `}
              >
                {t("alreadyHaveAccount")}{" "}
                <span className="text-blue-500 underline">{t("signIn")}</span>{" "}
              </Link>
            </div>
          )}
        </Form>
      </div>
    </div>
  );
};

export default Register;
