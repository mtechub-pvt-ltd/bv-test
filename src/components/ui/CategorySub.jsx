import React from "react";
import { useSelector } from "react-redux";

const CategorySub = ({ title, subtitle, count, onClick, selected = false, active = false, className = "" }) => {
  const bgColor = useSelector((state) => state.theme?.bgColor) || "bg-yellow-500";
  const mode = useSelector((state) => state.theme?.mode) || "light";

  const isSelected = selected || active;

  // For subcategory "boxes" we want them to look like the main category items
  const selectedClasses = `${bgColor} border-transparent`;
  const unselectedClasses = "border border-gray-200 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800";
  
  // Title color adjustments for selected vs unselected
  const titleClasses = isSelected 
    ? "text-black font-semibold text-sm" 
    : (mode === "dark" ? "text-white font-medium text-sm" : "text-gray-700 font-medium text-sm");

  return (
    <div
      onClick={onClick}
      className={`cursor-pointer px-3 py-1.5 rounded-md border transition-all ${className} ${isSelected ? selectedClasses : unselectedClasses}`}
    >
      <div className={titleClasses}>{title}</div>
      {subtitle && <div className={`text-xs ${selected ? "text-black/70" : "text-gray-500 dark:text-gray-400"}`}>{subtitle}</div>}
      {typeof count !== "undefined" && (
        <div className={`text-xs mt-0.5 ${selected ? "text-black/70" : "text-gray-500 dark:text-gray-400"}`}>
          {count} {count === 1 ? "item" : "items"}
        </div>
      )}
    </div>
  );
};

export default CategorySub;
