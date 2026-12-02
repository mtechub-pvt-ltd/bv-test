import React from "react";
import { Link } from "react-router-dom";
import Button from "../form/Button";
import { useTranslation } from "../../utils/useTranslation";

const AuthCard = ({
  title,
  description,
  children,
  btnTitle,
  onBtnPress,
  isLoading,
  showBackLink = true,
}) => {
  const { t } = useTranslation();

  return (
    <div className="auth-card">
      <div className="auth-body">
        {/* Top Header Icon */}
        <div className="w-14 h-14 rounded-full border border-gray-200 dark:border-gray-700 flex items-center justify-center mb-1">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="w-7 h-7 text-[#FF6600]"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 0121 7.5z"
            />
          </svg>
        </div>

        <h1 className="auth-text">{title}</h1>
        <p className="info-text">{description}</p>

        <div className="w-full flex flex-col gap-4">
          {children}
        </div>

        <div className="w-full mt-2">
          <Button
            title={btnTitle}
            onClick={onBtnPress}
            isLoading={isLoading}
            width={true}
          />
        </div>

        {showBackLink && (
          <Link
            to="/login"
            className="mt-4 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            {t("backToSignIn") || "Back to sign in"}
          </Link>
        )}
      </div>
    </div>
  );
};

export default AuthCard;
