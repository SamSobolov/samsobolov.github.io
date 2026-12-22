// Overlay definitions, formatting and color scales shared by the map, fact sheet and CSV export.

export const GROUPS = [
  { id: "live", label: "Live market signals" },
  { id: "structural", label: "Structural context" },
  { id: "latent", label: "Latent demand" },
  { id: "zoning", label: "Zoning" },
  { id: "index", label: "Composite" },
];

// Categorical zoning views. Colors come from the reference categorical palette;
// every category is also named in the legend and tooltip, never color alone.
export const ZONING_VIEWS = {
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
export const LAYERS = [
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
