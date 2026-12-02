import React from "react";
import { useSelector } from "react-redux";
import { useTranslation } from "../../utils/useTranslation";

const AppSelect = ({
  label,
  value,
  name,
  onChange,
  options = [],
  styles,
  icon: BtnIcon,
  onIconClick,
  placeholder,
  ...otherProps
}) => {
  const theme = useSelector((state) => state.theme);
  const { t, currentLanguage } = useTranslation();
  const placeholderText = placeholder || (label ? `${t("select")} ${label}` : t("selectAnOption"));

  return (
    <div className="text-light_text_1 w-full dark:text-dark_text_1">
      {label && (
        <label
          htmlFor={name}
          className="text-light_text_1 text-sm block dark:text-dark_text_1 font-normal mb-1 tracking-wide"
        >
          {label}
        </label>
      )}
      <div
        className={`flex items-center border border-gray-200 dark:border-gray-700 rounded-md overflow-hidden focus-within:border-gray-300 dark:focus-within:border-gray-600 h-11 relative bg-white dark:bg-gray-800`}
      >
        <select
          name={name}
          id={name}
          value={value}
          onChange={onChange}
          {...otherProps}
          className={`app-select ${styles} h-full bg-transparent appearance-none cursor-pointer`}
          style={{ backgroundImage: 'none' }}
        >
          <option value="" disabled>
            {placeholderText}
          </option>
          {options.map((option) => (
            <option key={option.id} value={String(option.id)} className="dark:bg-gray-800">
              {currentLanguage === "fr"
                ? option?.french_name || option?.sub_category_french_name || option?.name
                : option?.name}
            </option>
          ))}
        </select>
        {/* Custom Arrow to ensure premium look and consistency */}
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-400">
          <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
            <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
          </svg>
        </div>
      </div>
    </div>
  );
};

export default AppSelect;
