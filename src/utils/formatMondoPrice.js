/** Format Mondo Market prices as $20,000.00 */
export const formatMondoPrice = (value) => {
  if (value === undefined || value === null || value === "") return "";

  const cleaned = String(value).trim().replace(/^\$/, "").replace(/,/g, "");
  const num = Number(cleaned);

  if (!Number.isFinite(num)) {
    const raw = String(value).trim();
    return raw.startsWith("$") ? raw : `$${raw}`;
  }

  return `$${num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};
