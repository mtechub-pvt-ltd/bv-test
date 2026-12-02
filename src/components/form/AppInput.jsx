import React from "react";
import { useSelector } from "react-redux";
import { formatDate } from "../../utils/common/formateDateTime";

const AppInput = ({
  label,
  value,
  name,
  onChange,
  onEnterPress,
  onKeyDown: callerOnKeyDown,
  type = "text",
  icon: BtnIcon,
  onIconClick,
  iconAriaLabel,
  iconDisabled = false,
  extra,
  styles,
  rounded = "rounded-md",
  isActive = false,
  multiline = false,
  rows = 2,
  ...otherProps
}) => {
  const theme = useSelector((state) => state.theme);

  const containerClassName = multiline
    ? `flex items-center border border-gray-200 dark:border-gray-700 ${rounded} overflow-hidden focus-within:border-gray-300 dark:focus-within:border-gray-600 min-h-11 relative`
    : `flex items-center border border-gray-200 dark:border-gray-700 ${rounded} overflow-hidden focus-within:border-gray-300 dark:focus-within:border-gray-600 h-11 relative`;

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && onEnterPress && !multiline) {
      e.preventDefault();
      onEnterPress();
    }
    if (callerOnKeyDown) callerOnKeyDown(e);
  };

  return (
    <div className="text-light_text_1 dark:text-dark_text_1 w-full">
      {label && (
        <label
          htmlFor={label}
          className="flex-between text-sm font-normal text-light_text_1 dark:text-dark_text_1 mb-1 tracking-wide"
        >
          {label}
          {type === "date" && value && <p>{formatDate(value)}</p>}{" "}
        </label>
      )}
      <div className={containerClassName}>
        {extra}
        {multiline ? (
          <textarea
            name={name}
            value={value}
            onChange={onChange}
            rows={rows}
            {...otherProps}
            placeholder={otherProps.placeholder ?? (label ? label : "")}
            className={`app-textarea ${styles || ""} min-w-0 w-full resize-none max-h-32 overflow-y-auto text-sm leading-5 py-2.5 placeholder:whitespace-nowrap placeholder:overflow-hidden placeholder:text-ellipsis placeholder:text-gray-400 dark:placeholder:text-white`}
            onKeyDown={handleKeyDown}
          />
        ) : (
          <input
            type={type}
            name={name}
            value={value}
            onChange={onChange}
            {...otherProps}
            placeholder={otherProps.placeholder ?? (label ? label : "")}
            className={`app-input ${styles || ""} min-w-0 h-full text-sm placeholder:whitespace-nowrap placeholder:overflow-hidden placeholder:text-ellipsis placeholder:text-gray-400 dark:placeholder:text-white`}
            onKeyDown={handleKeyDown}
          />
        )}
        {BtnIcon && (
          <button
            type="button"
            aria-label={iconAriaLabel}
            disabled={iconDisabled}
            className={`flex items-center justify-center min-w-11 px-3 border-none outline-none flex-shrink-0 z-20 cursor-pointer bg-transparent transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed ${multiline ? "h-11" : "h-full"}`}
            onClick={onIconClick}
          >
            <BtnIcon className={`text-xl ${isActive ? (theme.textColor || 'text-yellow-500') : 'text-gray-400'}`} />
          </button>
        )}
      </div>
    </div>
  );
};

export default AppInput;
