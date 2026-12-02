import { useSelector } from "react-redux";
import { translations } from "./translations";

export const useTranslation = () => {
    const currentLanguage = useSelector((state) => state.language.currentLanguage);

    const t = (key) => {
        return translations[currentLanguage]?.[key] || translations.en?.[key] || key;
    };

    return { t, currentLanguage };
};
