// CSV export of the town table (every published field, one row per municipality).

const COLUMNS = [
  ["geoid", "GEOID"], ["name", "Municipality"], ["pop", "Population"], ["renter_hh", "Renter households"],
  ["renter_share", "Renter share %"], ["rental_stock", "Rental stock (occupied + vacant rental)"],
  ["vacant_for_rent", "Vacant for rent"], ["rental_vacancy", "Rental vacancy %"],
  ["vacancy_gap", "Vacancy gap vs 5% (pts)"], ["vacancy_reliability", "Vacancy reliability"],
  ["asking_rent", "Asking rent (Zillow)"], ["asking_rent_yoy", "Asking rent 12-mo change %"],
  ["asking_rent_source", "Zillow area"], ["median_rent", "Median gross rent (ACS)"],
  ["median_rent_growth", "Median rent 5-yr change %"], ["renter_hh_change", "Renter households 5-yr change"],
  ["renter_hh_growth", "Renter households 5-yr change %"], ["rent_burden", "Rent-burdened 30%+ %"],
  ["severe_burden", "Rent-burdened 50%+ %"], ["transit_share", "Transit commute %"],
  ["ya_total", "Adults 18-34"], ["ya_at_home", "Adults 18-34 living with parents"],
  ["ya_at_home_share", "Adults 18-34 living with parents %"], ["near_share_of_renters", "Renters within half-mile walk of rail %"],
  ["listings_active", "Live rental listings (RentCast)"], ["listing_vacancy", "Advertised vacancy %"],
  ["days_on_market", "Median days listed"], ["listing_median_rent", "Median asking rent (listings)"],
  ["demand_index", "Demand Pressure Index (official)"], ["index_confidence", "Index confidence"],
  ["student_market", "Rutgers student market"],
];

export function townsCsv(T, customIndex) {
  const cols = customIndex ? [...COLUMNS, ["custom_index", "Demand index (custom weights)"]] : COLUMNS;
  const esc = (v) => (v == null ? "" : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  const lines = [cols.map((c) => esc(c[1])).join(",")];
  for (const t of Object.values(T.towns)) {
    const row = { ...t, custom_index: customIndex?.[t.geoid] };
    lines.push(cols.map(([k]) => esc(row[k])).join(","));
  }
  lines.push("", `Sources: ACS 5-year ${T.acs_year - 4}-${T.acs_year} (US Census Bureau); Zillow Observed Rent Index ${T.zori_month};${T.listings ? ` RentCast listings ${T.listings.as_of};` : ""} OpenStreetMap walk network. Built ${T.built}.`);
  return lines.join("\n");
}

export function download(name, text) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
