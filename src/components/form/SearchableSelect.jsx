import { useEffect, useRef, useState } from "react";
import { IoChevronDown } from "react-icons/io5";

const SearchableSelect = ({
  label,
  value,
  onChange,
  options = [],
  placeholder = "Select",
  name,
  disabled = false,
  searchPlaceholder = "Search...",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const dropdownRef = useRef(null);

  const selectedOption = options.find((option) => String(option.id) === String(value));

  const filteredOptions = options.filter((option) =>
    option.name.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (option) => {
    onChange({ target: { name, value: option.id, name_text: option.name } });
    setIsOpen(false);
    setSearch("");
  };

  return (
    <div className="relative w-full" ref={dropdownRef}>
      {label && (
        <label className="text-light_text_1 text-sm block dark:text-dark_text_1 font-normal mb-1 tracking-wide">
          {label}
        </label>
      )}
      <div
        className={`flex items-center justify-between px-3 py-2 border rounded-md bg-white dark:bg-dark_bg_4 border-gray-300 dark:border-gray-600 h-11 ${
          disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
        } ${isOpen ? "ring-2 ring-blue-500" : ""}`}
        onClick={() => {
          if (!disabled) setIsOpen((prev) => !prev);
        }}
      >
        <div className="flex items-center gap-2 overflow-hidden">
          {selectedOption ? (
            <span className="truncate dark:text-white">{selectedOption.name}</span>
          ) : (
            <span className="text-gray-400">{placeholder}</span>
          )}
        </div>
        <IoChevronDown className={`transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </div>

      {isOpen && !disabled && (
        <div className="absolute z-[1000] w-full mt-1 bg-white dark:bg-dark_bg_4 border border-gray-300 dark:border-gray-600 rounded-md shadow-lg max-h-60 flex flex-col overflow-hidden">
          <div className="p-2 border-b dark:border-gray-600">
            <input
              type="text"
              className="w-full px-2 py-1 text-sm border rounded dark:bg-dark_bg_3 dark:border-gray-600 dark:text-white outline-none"
              placeholder={searchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClick={(e) => e.stopPropagation()}
              autoFocus
            />
          </div>
          <div className="overflow-y-auto flex-1">
            {filteredOptions.length === 0 && (
              <div className="p-3 text-center text-gray-500 text-sm">No options found</div>
            )}
            {filteredOptions.map((option) => (
              <div
                key={`${option.id}-${option.name}`}
                className="px-3 py-2 hover:bg-gray-100 dark:hover:bg-dark_bg_3 cursor-pointer transition-colors"
                onClick={() => handleSelect(option)}
              >
                <span className="text-sm dark:text-white">{option.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchableSelect;
