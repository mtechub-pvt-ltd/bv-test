import { countryOptions } from "./countries";

function trimOptional(value) {
  if (value === undefined || value === null) return null;
  const trimmed = String(value).trim();
  return trimmed === "" ? null : trimmed;
}

export const buildMondoLocationPayload = (data, existing = {}) => {
  const countryCode = data.country || data.country_code || existing.country_code || "";
  const selectedCountry = countryOptions.find((c) => c.id === countryCode);
  const stateName =
    data.state_name || data.state || existing.state || "";
  const cityName = data.city ?? existing.city ?? "";

  return {
    country: selectedCountry?.name || data.country || existing.country || "",
    country_code: selectedCountry?.id || countryCode || null,
    region: selectedCountry?.region
      ? String(selectedCountry.region).toLowerCase()
      : trimOptional(data.region) ?? trimOptional(existing.region),
    city: trimOptional(cityName),
    state: trimOptional(stateName),
    location:
      trimOptional(cityName) ||
      trimOptional(data.location) ||
      trimOptional(existing.location) ||
      null,
  };
};

/** Prefer original post location when viewing a shared Mondo item */
export const getMondoLocationSource = (item = {}) => {
  const shared = item?.original_post;
  if (shared && (shared.city || shared.state || shared.country || shared.location)) {
    return shared;
  }
  return item;
};

/** Display line: City, State, Country (e.g. Rawalpindi, Punjab, Pakistan) */
export const formatMondoLocationLine = (item = {}) => {
  const source = getMondoLocationSource(item);
  const parts = [source?.city, source?.state, source?.country]
    .map((value) => trimOptional(value))
    .filter(Boolean);

  if (parts.length) return parts.join(", ");

  return trimOptional(source?.location) || trimOptional(item?.location);
};
