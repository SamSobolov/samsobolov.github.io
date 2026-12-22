// Overlay definitions, formatting and color scales shared by the map, fact sheet and CSV export.

export const GROUPS = [
  { id: "reference", label: "Locations only" },
  { id: "zoning", label: "Zoning" },
  { id: "food", label: "Food access" },
  { id: "jobs", label: "Jobs & industry sectors" },
  { id: "parks", label: "Parks" },
  { id: "comms", label: "Communications" },
  { id: "environment", label: "Environment & site risk" },
  { id: "agri", label: "Agriculture" },
  { id: "live", label: "Housing demand: live market" },
  { id: "structural", label: "Housing demand: structural" },
  { id: "latent", label: "Housing demand: latent" },
  { id: "index", label: "Housing demand: composite" },
];

// Categorical zoning views. Colors come from the reference categorical palette;
// every category is also named in the legend and tooltip, never color alone.
export const ZONING_VIEWS = {
  zoning_use: {
    prop: "zclass",
    cats: [
      ["residential", "Residential", "#9ec5f4", "#3987e5"],
      ["mixed", "Mixed use", "#e87ba4", "#d55181"],
      ["commercial", "Commercial / retail", "#eb6834", "#d95926"],
      ["office", "Office / research", "#2a78d6", "#86b6ef"],
      ["industrial", "Industrial / port", "#4a3aa7", "#9085e9"],
      ["special", "Redevelopment / special district", "#eda100", "#c98500"],
      ["public", "Public / institutional", "#c3c2b7", "#6b6a64"],
      ["open_space", "Parks / conservation", "#1baf7a", "#199e70"],
    ],
  },
  zoning_housing: {
    prop: "housing",
    cats: [
      ["multi", "Apartments / townhouses", "#eb6834", "#d95926"],
      ["mixed", "Commercial zone allowing housing", "#e87ba4", "#d55181"],
      ["two", "One- and two-family", "#3987e5", "#3987e5"],
      ["single", "Single-family only", "#9ec5f4", "#9ec5f4"],
      ["unspecified", "Residential, type not stated", "#c3c2b7", "#6b6a64"],
      ["none", "No housing (commercial / industrial)", "#e9e8e2", "#2c2c2a"],
      ["public", "Public / open space", "#1baf7a", "#199e70"],
    ],
  },
  zoning_redev: {
    prop: "redev",
    cats: [
      ["Redevelopment with Condemnation", "Redevelopment area (with condemnation)", "#e34948", "#e66767"],
      ["Redevelopment without Condemnation", "Redevelopment area (no condemnation)", "#eda100", "#c98500"],
      ["Rehabilitation", "Rehabilitation area", "#2a78d6", "#3987e5"],
    ],
  },
};

// scale: "seq" = one hue light->dark (magnitude); "div" = pressure (red) vs slack (blue) around `center`.
// geo: which geographies carry the measure. trend: key in town.trend (enables the year slider).
const SECTOR_OVERLAYS = [
  ["manufacturing", "Manufacturing"], ["transport", "Transportation & warehousing"], ["wholesale", "Wholesale trade"],
  ["retail", "Retail"], ["information", "Information & communications"], ["professional", "Professional, scientific & technical (R&D)"],
  ["health", "Health care"], ["education", "Education"], ["food_service", "Hotels & restaurants"], ["agriculture", "Agriculture"],
  ["construction", "Construction"], ["utilities", "Utilities"],
];

export const LAYERS = [
  { key: "none", group: "reference", kind: "none", label: "Nothing: show locations only", geo: ["town"],
    note: "Town boundaries only, so the layers you switch on stand out." },

  { key: "zoning_use", group: "zoning", kind: "zoning", label: "Zoning: land use", fmt: "pct1", geo: ["town"],
    note: "Every zoning district in the county, grouped by what it's zoned for. Read from zone names in the county's standardized zoning layer; the municipal ordinance governs." },

  { key: "grocery_far_1", group: "food", src: "econ", label: "Residents more than 1 mile from a supermarket", scale: "seq", fmt: "pct1", geo: ["town", "tract"],
    note: "Share of residents (2020 Census blocks) whose straight-line distance to the nearest supermarket or warehouse club is over one mile." },
  { key: "grocery_far_half", group: "food", src: "econ", label: "Residents more than ½ mile from a supermarket", scale: "seq", fmt: "pct1", geo: ["town", "tract"],
    note: "Share of residents more than half a mile (about a 10-minute walk) in a straight line from the nearest supermarket." },
  { key: "grocery_any_far_half", group: "food", src: "econ", label: "Residents more than ½ mile from any grocery", scale: "seq", fmt: "pct1", geo: ["town", "tract"],
    note: "As above, but counting smaller grocery and produce markets too, not only supermarkets." },
  { key: "grocery_mean_mi", group: "food", src: "econ", label: "Average distance to a supermarket", scale: "seq", fmt: "mi", geo: ["town", "tract"],
    note: "Population-weighted average straight-line distance from home to the nearest supermarket." },

  { key: "carless_share", group: "food", src: "econ", label: "Households without a car", scale: "seq", fmt: "pct1", geo: ["town", "tract"],
    note: "Share of households with no vehicle available (ACS 5-year, table B25044)." },
  { key: "carless_far_half", group: "food", src: "econ", label: "Car-free residents more than ½ mile from a supermarket (modeled)", scale: "seq", fmt: "pct1", geo: ["town", "tract"],
    note: "Modeled estimate: each block's residents × its tract's share of car-free households, counted where the nearest supermarket is over half a mile away in a straight line. Shown as a share of all residents." },

  { key: "jobs_total", group: "jobs", src: "econ", label: "Jobs located here (all sectors)", scale: "seq", fmt: "int", geo: ["town", "tract"],
    note: "Jobs by workplace location (Census LEHD LODES). Counts where people work, not where they live." },
  { key: "jobs_density", group: "jobs", src: "econ", label: "Jobs per square mile", scale: "seq", fmt: "int", geo: ["town", "tract"],
    note: "Workplace jobs per square mile of land." },
  ...SECTOR_OVERLAYS.map(([k, label]) => ({ key: `jobs_${k}_share`, group: "jobs", src: "econ", sector: k, label: `${label}: share of local jobs`,
    scale: "seq", fmt: "pct1", geo: ["town", "tract"],
    note: `${label} jobs as a share of all jobs located in the area (Census LEHD LODES). Click a town for counts and its full sector mix.` })),

  { key: "no_broadband_share", group: "comms", src: "econ", label: "Households without home broadband", scale: "seq", fmt: "pct1", geo: ["town", "tract"],
    note: "Share of households without a broadband internet subscription of any type: cable, fiber, DSL, satellite or cellular data plan (ACS 5-year, table B28002)." },
  { key: "no_internet_share", group: "comms", src: "econ", label: "Households with no internet access at all", scale: "seq", fmt: "pct1", geo: ["town", "tract"],
    note: "Share of households with no internet access of any kind (ACS 5-year, table B28002)." },

  { key: "flood_1pct_share", group: "environment", src: "econ", label: "Land in the 1% (100-year) flood zone", scale: "seq", fmt: "pct1", geo: ["town", "tract"],
    note: "Share of land inside FEMA's Special Flood Hazard Area (1% annual chance, including floodways and coastal V zones)." },
  { key: "flood_any_share", group: "environment", src: "econ", label: "Land in any mapped flood zone (incl. 0.2%)", scale: "seq", fmt: "pct1", geo: ["town", "tract"],
    note: "Share of land inside the 1% or 0.2% annual chance flood zones on FEMA's effective maps." },

  { key: "prime_soil_share", group: "agri", src: "econ", label: "Land with prime or statewide-important farm soils", scale: "seq", fmt: "pct1", geo: ["town", "tract"],
    note: "Share of land whose soils NRCS rates as prime farmland or farmland of statewide importance, whether or not it's farmed today." },
  { key: "crop_acres", group: "agri", src: "econ", label: "Cropland acres (satellite-classified)", scale: "seq", fmt: "int", geo: ["town"],
    note: "Acres classified as crops (not pasture, forest or lawn) in USDA's Cropland Data Layer." },

  { key: "park_acres_per_1k", group: "parks", src: "atlas", label: "Park & open space acres per 1,000 residents", scale: "seq", fmt: "dec1", geo: ["town"],
    note: "Publicly owned or preserved open space (state, county, municipal, nonprofit; NJDEP Green Acres inventory) per 1,000 residents." },
  { key: "park_acres_local", group: "parks", src: "atlas", label: "County & municipal park acres", scale: "seq", fmt: "int", geo: ["town"],
    note: "Acres of open space owned by Middlesex County or the municipality." },

  { key: "vacancy_gap", group: "live", label: "Vacancy gap vs. balanced (5%)", scale: "div", center: 0, fmt: "pts",
    geo: ["town", "tract"], trend: "rental_vacancy", fromTrend: (v, nat) => v == null ? null : +(nat - v).toFixed(1),
    note: "Balanced-market rental vacancy (5%) minus actual. Positive = tighter than balanced, which pushes rents up." },
  { key: "rental_vacancy", group: "live", label: "Rental vacancy rate", scale: "seq", reverse: true, fmt: "pct1",
    geo: ["town", "tract"], trend: "rental_vacancy",
    note: "Units vacant and for rent ÷ all rental units (occupied + for rent + rented, not yet occupied)." },
  { key: "asking_rent", group: "live", label: "Typical asking rent (Zillow)", scale: "seq", fmt: "usd", geo: ["town"],
    note: "Zillow Observed Rent Index: smoothed typical asking rent for listed rentals, latest month." },
  { key: "asking_rent_yoy", group: "live", label: "Asking-rent growth, 12 months", scale: "div", center: 0, fmt: "chg", geo: ["town"],
    note: "Change in Zillow's asking-rent index over the last 12 months." },
  { key: "days_on_market", group: "live", src: "listings", label: "Median days listed (live listings)", scale: "seq", fmt: "days", geo: ["town"],
    note: "Median days on market of rentals currently advertised (RentCast). Short = units rent fast. New buildings in lease-up can push this up." },
  { key: "listing_vacancy", group: "live", src: "listings", label: "Advertised vacancy (listings ÷ rental stock)", scale: "seq", reverse: true, fmt: "pct2", geo: ["town"],
    note: "Live rental listings as a share of all rental homes (ACS). A current-month complement to the Census vacancy rate; listing sites miss some small landlords." },
  { key: "listing_median_rent", group: "live", src: "listings", label: "Median asking rent (live listings)", scale: "seq", fmt: "usd", geo: ["town"],
    note: "Median advertised rent across currently listed rentals of all sizes (RentCast)." },

  { key: "renter_hh_growth", group: "structural", label: "Renter household growth, 5 yr", scale: "div", center: 0, fmt: "chg", geo: ["town"],
    note: "Change in renter-occupied homes between the 2015–19 and 2020–24 ACS samples (net absorption proxy)." },
  { key: "median_rent", group: "structural", label: "Median gross rent (all renters)", scale: "seq", fmt: "usd", geo: ["town", "tract"],
    trend: "median_rent", note: "What current renters pay including utilities (ACS), not what new listings ask." },
  { key: "median_rent_growth", group: "structural", label: "Median rent growth, 5 yr", scale: "div", center: 0, fmt: "chg", geo: ["town"],
    note: "Change in median gross rent between the 2015–19 and 2020–24 ACS samples (not inflation-adjusted)." },
  { key: "rent_burden", group: "structural", label: "Renters cost-burdened (30%+)", scale: "seq", fmt: "pct1", geo: ["town", "tract"],
    trend: "rent_burden", note: "Share of renter households spending 30% or more of income on gross rent." },
  { key: "severe_burden", group: "structural", label: "Severely cost-burdened (50%+)", scale: "seq", fmt: "pct1", geo: ["town", "tract"],
    note: "Share of renter households spending half or more of income on rent." },
  { key: "renter_share", group: "structural", label: "Renter share of households", scale: "seq", fmt: "pct1", geo: ["town", "tract"],
    note: "Renter-occupied ÷ all occupied homes." },
  { key: "transit_share", group: "structural", label: "Commute by public transit", scale: "seq", fmt: "pct1", geo: ["town", "tract"],
    trend: "transit_share", note: "Share of workers 16+ commuting by bus, train, subway or ferry." },
  { key: "demand_gap", group: "structural", label: "Units needed for balance (HUD method)", pending: "Needs permit + projection data (next phase)" },

  { key: "ya_at_home_share", group: "latent", label: "Adults 18–34 living with parents", scale: "seq", fmt: "pct1", geo: ["town", "tract"],
    trend: "ya_at_home_share", note: "Adults 18–34 who are the child of the householder ÷ all adults 18–34 (ACS B09021). Includes college students living at home." },
  { key: "ya_at_home", group: "latent", label: "Adults 18–34 living with parents (count)", scale: "seq", fmt: "int", geo: ["town", "tract"],
    note: "Estimated number of adults 18–34 living in a parent's home." },
  { key: "user_overlay", group: "latent", label: "Post-college adults at home (your data)", pending: "Awaiting your municipal file" },

  { key: "zoning_housing", group: "zoning", kind: "zoning", label: "Housing allowed by zoning", fmt: "pct1", geo: ["town"],
    note: "What housing each zoning district allows, read from Middlesex County's standardized zoning layer. Many towns name districts only \"Residential\"; those are shown as type not stated until checked against the ordinance." },
  { key: "zoning_redev", group: "zoning", kind: "zoning", label: "Redevelopment & rehabilitation areas", fmt: "pct1", geo: ["town"],
    note: "Areas designated under the NJ Local Redevelopment and Housing Law, where towns can adopt plans that override base zoning, often the fastest route to new housing near transit." },

  { key: "demand_index", group: "index", label: "Demand Pressure Index", scale: "div", center: 50, fmt: "idx", geo: ["town"],
    note: "Weighted blend of the measures above. 50 = county-typical; higher = more demand pressure." },
];

export const layerByKey = Object.fromEntries(LAYERS.map((l) => [l.key, l]));

export function fmt(v, kind) {
  if (v == null || Number.isNaN(v)) return "—";
  switch (kind) {
    case "usd": return "$" + Math.round(v).toLocaleString();
    case "pct1": return v.toFixed(1) + "%";
    case "chg": return (v > 0 ? "+" : "") + v.toFixed(1) + "%";
    case "pts": return (v > 0 ? "+" : "") + v.toFixed(1) + " pts";
    case "idx": return v.toFixed(0);
    case "int": return Math.round(v).toLocaleString();
    case "pct2": return v.toFixed(2) + "%";
    case "days": return Math.round(v) + " days";
    case "mi": return v.toFixed(2) + " mi";
    case "dec1": return v.toFixed(1);
    default: return String(v);
  }
}

// Reference palette: sequential blue, diverging blue <-> gray <-> red.
const SEQ = ["#cde2fb", "#9ec5f4", "#6da7ec", "#3987e5", "#256abf", "#184f95", "#0d366b"];
const DIV_LIGHT = ["#184f95", "#3987e5", "#9ec5f4", "#f0efec", "#f4b0a6", "#e66767", "#b8302f"];

export function isDark() {
  const t = document.documentElement.dataset.theme;
  if (t) return t === "dark";
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

// Build a classed scale from every value the layer can show (all years), so
// colors mean the same thing as the year slider moves.
export function buildScale(layer, values) {
  const vals = values.filter((v) => v != null && !Number.isNaN(v)).sort((a, b) => a - b);
  if (!vals.length) return null;
  if (layer.scale === "div") {
    const c = layer.center ?? 0;
    const q = (p) => vals[Math.min(vals.length - 1, Math.floor(p * (vals.length - 1)))];
    const span = Math.max(Math.abs(q(0.05) - c), Math.abs(q(0.95) - c)) || 1;
    const step = span / 3;
    const breaks = [c - 2.5 * step, c - 1.5 * step, c - 0.5 * step, c + 0.5 * step, c + 1.5 * step, c + 2.5 * step];
    // Same ramp in both themes: dark at the extremes, pale neutral in the middle.
    return { type: "div", breaks, colors: DIV_LIGHT, center: c };
  }
  const n = 7;
  const breaks = [];
  for (let i = 1; i < n; i++) breaks.push(vals[Math.floor((i / n) * (vals.length - 1))]);
  // Drop breaks at the minimum so no class is empty (e.g. many towns at 0% vacancy).
  while (breaks.length && breaks[0] <= vals[0]) breaks.shift();
  const colors = layer.reverse ? [...SEQ].reverse() : SEQ;
  return { type: "seq", breaks: dedupe(breaks), colors };
}

function dedupe(b) {
  const out = [];
  for (const x of b) if (!out.length || x > out[out.length - 1]) out.push(x);
  return out;
}

export function colorFor(scale, v) {
  if (!scale || v == null || Number.isNaN(v)) return null;
  let i = 0;
  while (i < scale.breaks.length && v >= scale.breaks[i]) i++;
  const cols = scale.type === "seq" ? scale.colors.slice(0, scale.breaks.length + 1) : scale.colors;
  return cols[Math.min(i, cols.length - 1)];
}

// MapLibre "step" expression over a feature property.
export function stepExpression(scale, prop) {
  const noData = isDark() ? "#2c2c2a" : "#e1e0d9";
  if (!scale) return noData;
  const cols = scale.type === "seq" ? scale.colors.slice(0, scale.breaks.length + 1) : scale.colors;
  const expr = ["step", ["to-number", ["get", prop]], cols[0]];
  scale.breaks.forEach((b, i) => expr.push(b, cols[Math.min(i + 1, cols.length - 1)]));
  return ["case", ["==", ["get", prop], null], noData, expr];
}

export function legendItems(scale, kind) {
  if (!scale) return [];
  const cols = scale.type === "seq" ? scale.colors.slice(0, scale.breaks.length + 1) : scale.colors;
  return cols.map((c, i) => {
    const lo = i === 0 ? null : scale.breaks[i - 1];
    const hi = i >= scale.breaks.length ? null : scale.breaks[i];
    const label = lo == null ? `< ${fmt(hi, kind)}` : hi == null ? `≥ ${fmt(lo, kind)}` : `${fmt(lo, kind)} – ${fmt(hi, kind)}`;
    return { color: c, label };
  });
}
