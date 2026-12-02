import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { useDispatch, useSelector } from "react-redux";
import { setLanguage } from "../../app/features/language";
import { useTranslation } from "../../utils/useTranslation";
import { MdLanguage } from "react-icons/md";

const LanguagePicker = () => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const buttonRef = useRef(null);
  const [coords, setCoords] = useState(null);
  const dispatch = useDispatch();
  const { supportedLanguages, currentLanguage } = useSelector(
    (state) => state.language
  );
  const { t } = useTranslation();

  const handleLanguageChange = (languageCode) => {
    dispatch(setLanguage(languageCode));
    setIsOpen(false);
  };

  const handleClickOutside = (event) => {
    if (
      dropdownRef.current &&
      !dropdownRef.current.contains(event.target) &&
      buttonRef.current &&
      !buttonRef.current.contains(event.target)
    ) {
      setIsOpen(false);
    }
  };

  useEffect(() => {
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const currentLang = supportedLanguages.find(
    (lang) => lang.code === currentLanguage
  );

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        onClick={() => {
          if (!isOpen && buttonRef.current) {
            const rect = buttonRef.current.getBoundingClientRect();
            setCoords({ top: rect.bottom + window.scrollY, left: rect.right + window.scrollX });
          }
          setIsOpen((s) => !s);
        }}
        className="flex items-center gap-2 p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        aria-label={t("language")}
      >
        <MdLanguage
          size={20}
          className="text-light_text_1 dark:text-dark_text_1"
        />
        <span className="text-sm font-medium text-light_text_1 dark:text-dark_text_1 uppercase flex items-center">
          <span className="hidden md:inline mr-1">
            {currentLang?.flag && currentLang.flag !== currentLang.code.toUpperCase() ? currentLang.flag : ""}
          </span>
          {currentLang?.code}
        </span>
      </button>

      {isOpen && coords && createPortal(
        <div
          ref={dropdownRef}
          style={{ position: "absolute", top: coords.top + 6, left: coords.left - 160 }}
          className="bg-white dark:bg-black border border-gray-200 dark:border-gray-600 rounded-md shadow-lg z-[9999] min-w-[140px]"
        >
          {supportedLanguages.filter(lang => lang.code !== 'es').map((language) => (
            <button
              key={language.code}
              onClick={() => handleLanguageChange(language.code)}
              className={`w-full px-3 py-2 text-left hover:bg-gray-100 dark:hover:bg-white/10 transition-colors flex items-center gap-2 ${
                currentLanguage === language.code
                  ? "bg-gray-100 dark:bg-white/10"
                  : ""
              }`}
            >
              <span className="text-lg">{language.flag}</span>
              <span className="text-sm text-light_text_1 dark:text-dark_text_1">
                {language.name}
              </span>
            </button>
          ))}
        </div>,
        document.body
      )}
    </div>
  );
};

export default LanguagePicker;
