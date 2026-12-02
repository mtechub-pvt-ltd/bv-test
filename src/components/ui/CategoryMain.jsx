import React from "react";
import { useSelector } from "react-redux";

const CategoryMain = ({ title, icon, selected = false, onClick, className = "" }) => {
  const bgColor = useSelector((state) => state.theme?.bgColor) || "bg-green-500";

  return (
    <div
      onClick={onClick}
      className={`cursor-pointer px-3 py-1.5 rounded-md flex items-center gap-2 text-sm ${className} ${selected ? `${bgColor}` : "border border-gray-200"}`}
    >
      {icon && <span className={`inline-flex items-center text-black dark:text-white text-sm`}>{icon}</span>}
      <span className={`text-black dark:text-white font-semibold text-sm`}>{title}</span>
    </div>
  );
};

export default CategoryMain;
