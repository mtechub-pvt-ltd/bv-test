import React from "react";
import SearchBar from "../form/SearchBar";
import Button from "../form/Button";
import GridButton from "../form/GridButton";
import SearchAdd from "../ui/SearchAdd";
import { useTranslation } from "../../utils/useTranslation";
import { useSearchParams } from "react-router-dom";

const Header = ({
  title,
  onSearch,
  searchValue,
  onSearchChange,
  searchSuggestions,
  showSearchSuggestions = false,
  onSearchSuggestionClick,
  onAddButtonClick,
  onFilter,
  buttonTitle,
  buttonIcon,
  viewType,
  onViewType,
  searchBy,
  showSearchAdd = true,
}) => {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const savedUser = searchParams.get("saved_user");
  const finalShowSearchAdd = Boolean(showSearchAdd) && !Boolean(savedUser);

  return (
    <div className="header">
      <h1 className="cursor-pointer font-bold text-lg text-light_text_1 dark:text-dark_text_1">
        {title}
      </h1>

      <div className="header-items">
        {finalShowSearchAdd && (
          <SearchAdd
            placeholder={searchBy ? `${t("searchBy")} ${searchBy}` : t("search")}
            value={searchValue}
            onChange={onSearchChange}
            onSearch={onSearch}
            suggestions={searchSuggestions}
            showSuggestions={showSearchSuggestions}
            onSuggestionClick={onSearchSuggestionClick}
            onAdd={(v) => onAddButtonClick && onAddButtonClick(v)}
            onFilter={onFilter}
            addLabel={t("add")}
            filterLabel={t("filter")}
          />
        )}
        <div className="header-buttons">
          {viewType && (
            <GridButton
              onGridView={() => onViewType("GRID")}
              onListView={() => onViewType("")}
              grid={viewType === "GRID"}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default Header;
