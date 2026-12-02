import React from "react";
import { useSelector } from "react-redux";

const MainModuleContainer = ({ title, icon, children, className = "" }) => {
  const textColor = useSelector((state) => state.theme?.textColor);

  return (
    <section className={`w-full mb-6 ${className}`}>
      <div className="flex items-center gap-3 mb-1">
        {icon && (
          <span className={`inline-flex items-center justify-center w-8 h-8 ${textColor}`}>
            {React.isValidElement(icon) ? React.cloneElement(icon, { className: `${icon.props.className || ""}` }) : icon}
          </span>
        )}
        {title ? <h3 className="text-lg font-semibold dark:text-white">{title}</h3> : null}
      </div>

      <div>{children}</div>
    </section>
  );
};

export default MainModuleContainer;
