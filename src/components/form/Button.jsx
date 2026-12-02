import React from "react";
import { useSelector } from "react-redux";
import { Spinner } from "../theme/Loader";

const Button = ({
  onClick,
  icon: BtnIcon,
  lastIcon: LastIcon,
  title,
  width = false,
  spinner = null,
  type = "submit",
  className = "",
  variant = "primary",
  isLoading = false,
  disabled = false,
}) => {
  const theme = useSelector((state) => state.theme);

  const handleClick = (e) => {
    if (isLoading || disabled) {
      e.preventDefault();
      return;
    }
    if (onClick) onClick(e);
  };

  return (
    <button
      type={type}
      onClick={handleClick}
      disabled={isLoading || disabled}
      className={`px-4 py-1 ${variant === "primary" ? theme?.bgColor : "bg-transparent border"
        } ${width && "w-full py-2"
        } rounded cursor-pointer inline-flex flex-nowrap items-center justify-center gap-2 ${className} ${(isLoading || disabled) ? "opacity-60 cursor-not-allowed" : ""
        }`}
    >
      {(isLoading || spinner) && (isLoading ? <Spinner size="sm" /> : spinner)}

      {BtnIcon && !isLoading && <BtnIcon className="text-black dark:text-white size-4 shrink-0" />}
      {title && (
        <span className="md:text-sm text-xs font-[700] tracking-wide text-black dark:text-white whitespace-nowrap">
          {title}
        </span>
      )}
      {LastIcon && <LastIcon className="text-black dark:text-white size-4 shrink-0" />}
    </button>
  );
};

export default Button;
