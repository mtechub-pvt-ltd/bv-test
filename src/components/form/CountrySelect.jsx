import React, { useState, useRef, useEffect } from "react";
import { useSelector } from "react-redux";
import { countryOptions, getFlagUrl } from "../../utils/countries";
import { IoChevronDown } from "react-icons/io5";

const CountrySelect = ({ label, value, onChange, placeholder = "Select Country", name, regionFilter, flatList = false }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const dropdownRef = useRef(null);
  const theme = useSelector((state) => state.theme);

  const selectedCountry = countryOptions.find((c) => c.id === value);

  // Filter countries based on search and regionFilter
  const filteredCountries = countryOptions.filter((c) => {
    const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase());
    const matchesRegion = regionFilter ? c.region === regionFilter : true;
    return matchesSearch && matchesRegion;
  });

  // Group by region if no regionFilter is provided (unless flatList is requested)
  const regions = ["Africa", "Americas", "Asia", "Europe"];
  const grouped = flatList
    ? { All: [...filteredCountries].sort((a, b) => a.name.localeCompare(b.name)) }
    : regionFilter
      ? { [regionFilter]: filteredCountries }
      : regions.reduce((acc, reg) => {
          const countries = filteredCountries.filter((c) => c.region === reg);
          if (countries.length > 0) acc[reg] = countries;
          return acc;
        }, {});

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (country) => {
    onChange({ target: { name, value: country.id, name_text: country.name } });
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
        className={`flex items-center justify-between px-3 py-2 border rounded-md cursor-pointer bg-white dark:bg-dark_bg_4 border-gray-300 dark:border-gray-600 ${isOpen ? "ring-2 ring-blue-500" : ""}`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex items-center gap-2 overflow-hidden">
          {selectedCountry ? (
            <>
              <img src={getFlagUrl(selectedCountry.id)} alt="" className="w-5 h-3.5 object-cover" />
              <span className="truncate dark:text-white">{selectedCountry.name}</span>
            </>
          ) : (
            <span className="text-gray-400">{placeholder}</span>
          )}
        </div>
        <IoChevronDown className={`transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </div>

      {isOpen && (
        <div className="absolute z-[1000] w-full mt-1 bg-white dark:bg-dark_bg_4 border border-gray-300 dark:border-gray-600 rounded-md shadow-lg max-h-60 flex flex-col overflow-hidden">
          <div className="p-2 border-b dark:border-gray-600">
            <input
              type="text"
              className="w-full px-2 py-1 text-sm border rounded dark:bg-dark_bg_3 dark:border-gray-600 dark:text-white outline-none"
              placeholder="Search country..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClick={(e) => e.stopPropagation()}
              autoFocus
            />
          </div>
          <div className="overflow-y-auto flex-1">
            {Object.keys(grouped).length === 0 && (
              <div className="p-3 text-center text-gray-500 text-sm">No countries found</div>
            )}
            {Object.entries(grouped).map(([region, countries]) => (
              <div key={region}>
                {!regionFilter && !flatList && (
                  <div className="px-3 py-1 bg-gray-100 dark:bg-dark_bg_3 text-xs font-bold text-gray-500 uppercase tracking-wider">
                    {region}
                  </div>
                )}
                {countries.map((country) => (
                  <div
                    key={country.id}
                    className="flex items-center gap-2 px-3 py-2 hover:bg-gray-100 dark:hover:bg-dark_bg_3 cursor-pointer transition-colors"
                    onClick={() => handleSelect(country)}
                  >
                    <img src={getFlagUrl(country.id)} alt="" className="w-5 h-3.5 object-cover" />
                    <span className="text-sm dark:text-white">{country.name}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default CountrySelect;
