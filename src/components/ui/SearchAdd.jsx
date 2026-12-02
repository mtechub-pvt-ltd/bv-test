import React, { useState, useEffect } from "react";
import { FiSearch } from "react-icons/fi";
import { FaPlus, FaFilter } from "react-icons/fa";
import Button from "../form/Button";
import { useTranslation } from "../../utils/useTranslation";

const SearchAdd = ({
  placeholder,
  value,
  onChange,
  onSearch,
  suggestions = [],
  showSuggestions = false,
  onSuggestionClick,
  onAdd,
  addLabel = "Add",
  className = "",
  inputClassName = "",
  inputWidth = "w-56 md:w-72",
  buttonProps = {},
  buttonClassName = "",
  onFilter,
  filterLabel = "Filter",
  filterProps = {},
}) => {
  const { t } = useTranslation();
  const effectivePlaceholder = placeholder || t("searchByName");
  const [internalValue, setInternalValue] = useState(value ?? "");

  useEffect(() => {
    if (typeof value !== "undefined") setInternalValue(value);
  }, [value]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      const v = typeof value === "undefined" ? internalValue : value;
      onSearch && onSearch(v);
    }
  };

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="relative">
      <label className={`flex items-center gap-2 border border-gray-200 rounded-md px-3 py-1 bg-white dark:bg-dark_bg_3 shadow-sm ${inputWidth}`}>
        <FiSearch className="text-gray-400" />
        <input
          type="search"
          value={typeof value === "undefined" ? internalValue : value}
          onChange={(e) => {
            const v = e.target.value;
            if (typeof onChange === "function") onChange(v);
            if (typeof onSearch === "function") onSearch(v);
            if (typeof value === "undefined") setInternalValue(v);
          }}
          onKeyDown={handleKeyDown}
          placeholder={effectivePlaceholder}
          className={`flex-1 w-full min-w-0 outline-none bg-transparent text-sm placeholder-gray-400 ${inputClassName}`}
        />
      </label>
      {showSuggestions && Array.isArray(suggestions) && suggestions.length > 0 && (
        <div className="absolute left-0 right-0 mt-1 z-40 bg-white dark:bg-dark_bg_3 border border-gray-200 rounded-md shadow-lg max-h-72 overflow-y-auto">
          {suggestions.map((item, idx) => (
            <button
              key={item?.video_id || item?.id || idx}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onSuggestionClick && onSuggestionClick(item)}
              className="w-full text-left px-3 py-2 hover:bg-gray-100 dark:hover:bg-dark_bg_2"
            >
              <div className="text-sm text-gray-900 dark:text-dark_text_1">
                {item?.name || item?.title || item?.description || "Untitled"}
              </div>
              {item?.category_name || item?.sub_category_name ? (
                <div className="text-xs text-gray-500">
                  {[item?.category_name, item?.sub_category_name].filter(Boolean).join(" / ")}
                </div>
              ) : null}
            </button>
          ))}
        </div>
      )}
      </div>

      {onFilter && (
        <Button
          title={filterLabel}
          icon={FaFilter}
          onClick={() => onFilter && onFilter()}
          width={false}
          className={buttonClassName}
          {...filterProps}
        />
      )}

      <Button
        title={addLabel}
        icon={FaPlus}
        onClick={() => {
          const v = typeof value === "undefined" ? internalValue : value;
          onAdd && onAdd(v);
        }}
        width={false}
        className={buttonClassName}
        {...buttonProps}
      />
    </div>
  );
};

export default SearchAdd;
