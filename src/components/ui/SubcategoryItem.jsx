import React from "react";
import { useSelector } from "react-redux";

const SubcategoryItem = ({ item = {}, onClick, className = "" }) => {
  const textColor = useSelector((state) => state.theme?.textColor);

  return (
    <div onClick={() => onClick && onClick(item)} className={`cursor-pointer flex items-center gap-3 p-2 rounded-md ${className}`}>
      {item?.thumbnail ? (
        <img src={item.thumbnail} alt={item?.name || "thumbnail"} className="w-16 h-12 object-cover rounded" />
      ) : (
        <div className="w-16 h-12 bg-gray-100 rounded" />
      )}
      <div className="flex-1">
        <div className={`font-medium ${textColor}`}>{item?.name || item?.title}</div>
        {item?.subtitle && <div className="text-sm text-gray-500">{item.subtitle}</div>}
      </div>
      {item?.price && <div className="font-semibold">{item.price}</div>}
    </div>
  );
};

export default SubcategoryItem;
