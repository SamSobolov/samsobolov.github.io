// Reference layers that stack on top of the base overlay: roads, parks, property,
// food, logistics, utilities, economy. Each loads its own file on first use.
// Colors follow the reference categorical order; every category is also named
// in the Layers panel and tooltip, never color alone.

const C = { // [light, dark]
  blue: ["#2a78d6", "#3987e5"], orange: ["#eb6834", "#d95926"], aqua: ["#1baf7a", "#199e70"],
  yellow: ["#eda100", "#c98500"], magenta: ["#e87ba4", "#d55181"], green: ["#008300", "#008300"],
  violet: ["#4a3aa7", "#9085e9"], red: ["#e34948", "#e66767"], gray: ["#8f8e87", "#6b6a64"],
  pale: ["#c3c2b7", "#52514e"], ink: ["#52514e", "#c3c2b7"],
};

// Order = the dropdowns across the toolbar ("Show on map").
export const THEMES = [
  { id: "food", label: "Groceries & food" },
  { id: "parks", label: "Parks" },
  { id: "water", label: "Water" },
  { id: "utilities", label: "Power & utilities" },
  { id: "roads", label: "Roads" },
  { id: "logistics", label: "Freight & trucks" },
  { id: "property", label: "Property" },
  { id: "environment", label: "Flood & contamination" },
  { id: "agriculture", label: "Farms" },
  { id: "comms", label: "Communications" },
  { id: "economy", label: "Jobs & industry" },
];

const n = (v) => (v == null ? "—" : Math.round(v).toLocaleString());
const usd = (v) => (v ? "$" + Math.round(v).toLocaleString() : "—");
const t = (s) => (s ? String(s) : "");
const title = (s) => t(s).toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

// kind: fill | line | circle. prop + cats: categorical color; cats entries are
// [value(s), label, color]. filter: optional MapLibre filter. tip(p): tooltip HTML.
// fields(p): rows for the detail panel when a feature is clicked.
export const FEATURES = [
  // ---- roads
  ...[["roads_interstate", "Interstates & toll roads (federal system)", ["interstate", "toll"]], ["roads_us", "U.S. routes (federal system)", ["us"]],
    ["roads_state", "State routes", ["state"]], ["roads_county", "County routes", ["county"]]].map(([key, label, only]) => ({
    key, theme: "roads", label, file: "roads_major", only, kind: "line", prop: "cls",
    cats: [["interstate", "Interstate", C.red], ["toll", "Toll road (Turnpike / Parkway)", C.violet], ["us", "U.S. route", C.orange],
      ["state", "State route", C.blue], ["county", "County route", C.yellow]].filter(([v]) => only.includes(v)),
    width: ["match", ["get", "cls"], ["interstate", "toll"], 3, "us", 2.6, "state", 2.2, 1.6],
    tip: (p) => `<b>${t(p.name)}</b><span class="m">${ROAD_LABEL[p.cls] || ""}</span>`,
    fields: (p) => [["Jurisdiction", ROAD_JUR[p.cls]], ["Route number", p.num], ["NJDOT route ID (SRI)", p.sri]],
    source: "njdot" })),
  { key: "roads_local", theme: "roads", label: "Municipal streets", kind: "line", color: C.gray, width: 0.8, minzoom: 10,
    tip: (p) => `<b>${title(p.name)}</b><span class="m">Municipal street</span>`,
    fields: (p) => [["Jurisdiction", "Municipality"], ["NJDOT route ID (SRI)", p.sri]], source: "njdot" },

  // ---- parks
  { key: "parks", theme: "parks", label: "Parks & open space: state, county, municipal", kind: "fill", prop: "own", opacity: 0.75,
    cats: [["state", "State parks & forests", ["#0f5c2e", "#2f8f4e"]], ["county", "Middlesex County parks", ["#3a9d4f", "#4fb865"]],
      ["municipal", "Municipal parks", ["#9fd8a4", "#8ccf92"]], [["nonprofit", "other"], "Nonprofit & other open space", C.yellow]],
    labelProp: "name",
    tip: (p) => `<b>${t(p.name) || t(p.owner) || "Open space"}</b><span class="m">${t(p.use)}${p.use ? " · " : ""}${n(p.acres)} acres</span>`,
    fields: (p) => [["Owner", p.owner], ["Owner type", title(p.own)], ["Primary use", p.use], ["Acres", n(p.acres)], ["Access", p.access], ["Town", p.town]],
    source: "greenacres" },

  // ---- property
  { key: "parcels_commercial", theme: "property", label: "Commercial & industrial property, by type", kind: "fill", prop: "kind", opacity: 0.75, minzoom: 0,
    cats: [[["retail", "shopping_center", "supermarket", "restaurant"], "Retail, shopping & dining", C.orange],
      [["office", "bank"], "Office & bank", C.blue], [["medical", "research"], "Medical & research labs", C.aqua],
      ["warehouse", "Warehouse, distribution & truck terminal", C.yellow], [["industrial", "communications"], "Industrial & manufacturing", C.violet],
      [["hotel", "recreation", "auto", "other"], "Hotel, recreation, auto & other services", C.magenta], [["apartments", "mixed"], "Apartments (5+) & mixed use", C.green],
      ["commercial_other", "Commercial, type not recorded", C.pale]],
    tip: (p) => `<b>${t(p.fac) || t(p.addr) || "Parcel"}</b><span class="m">${KIND_LABEL[p.kind] || ""}${p.desc ? " · " + p.desc : ""}</span>`,
    fields: (p) => [["Address", p.addr], ["Town", p.town], ["Type", KIND_LABEL[p.kind]], ["Tax class", CLASS_LABEL[p.cls]],
      ["Building description (assessor)", p.desc], ["Facility name", p.fac], ["Property use code", p.use], ["Year built", p.built],
      ["Lot size", p.acres != null ? p.acres + " acres" : null], ["Assessed value", usd(p.value)], ["Parcel ID", p.pin]],
    source: "modiv" },
  // Hatched ink, unlike any zoning color, so vacant lots read on top of the zoning map (whose colors show through).
  { key: "parcels_vacant", theme: "property", label: "Vacant land (¼ acre+)", kind: "fill", pattern: "hatch-vacant", opacity: 1,
    color: ["repeating-linear-gradient(135deg, #111 0 2px, transparent 2px 5px)", "repeating-linear-gradient(135deg, #f5f5f5 0 2px, transparent 2px 5px)"],
    edge: ["#111111", "#f5f5f5"],
    tip: (p) => `<b>Vacant land</b><span class="m">${t(p.addr)} · ${p.acres} acres</span>`,
    fields: (p) => [["Address", p.addr], ["Town", p.town], ["Lot size", p.acres + " acres"], ["Assessed value", usd(p.value)], ["Parcel ID", p.pin]],
    source: "modiv" },

  // ---- food
  { key: "groceries", theme: "food", label: "Grocery stores & markets", kind: "circle", prop: "kind", radius: 5.5,
    cats: [["supermarket", "Supermarket / warehouse club", C.green], ["grocery", "Grocery & produce market", C.aqua],
      ["specialty", "Specialty food (butcher, deli, seafood)", C.yellow], ["farm_market", "Farm stand / farmers market", C.orange],
      ["convenience", "Convenience store", C.pale]],
    tip: (p) => `<b>${t(p.name) || "Unnamed store"}</b><span class="m">${GROCERY_LABEL[p.kind]}${p.addr ? " · " + p.addr : ""}</span>`,
    fields: (p) => [["Type", GROCERY_LABEL[p.kind]], ["Brand", p.brand], ["Address", [p.addr, p.city].filter(Boolean).join(", ")],
      ["In Middlesex County", p.in_county ? "Yes" : "No (serves residents near the border)"], ["OpenStreetMap", p.osm]],
    source: "osm" },
  { key: "supermarkets", theme: "food", label: "Supermarkets", kind: "circle", color: C.green, radius: 7,
    tip: (p) => `<b>${t(p.name)}</b><span class="m">Supermarket${p.addr ? " · " + p.addr : ""}</span>`,
    fields: (p) => [["Address", [p.addr, p.city].filter(Boolean).join(", ")], ["Accepts SNAP", p.snap ? "Yes" : "Not on USDA's list"],
      ["Listed in", p.src], ["In Middlesex County", p.in_county ? "Yes" : "No (serves residents near the border)"]], source: "snap" },
  { key: "grocery_walksheds", theme: "food", label: "Walking distance to each supermarket (½ mi & 1 mi)", kind: "fill", prop: "band", opacity: 0.16, dashEdge: true,
    cats: [["half", "½-mile walk (about 10 minutes)", C.green], ["one", "1-mile walk (about 20 minutes)", C.yellow]],
    tip: (p) => `<b>${p.band === "half" ? "½-mile" : "1-mile"} walk to ${t(p.store)}</b><span class="m">Along streets and paths</span>`,
    fields: (p) => [["Store", p.store], ["Store address", p.addr], ["Walk", p.band === "half" ? "Within ½ mile (about 10 minutes)" : "Within 1 mile (about 20 minutes)"],
      ["Area reached", n(p.acres) + " acres"]], source: "osm" },
  { key: "grocery_reach", theme: "food", label: "Straight-line distance bands (all supermarkets)", kind: "fill", prop: "band", opacity: 0.35,
    cats: [["half", "Within ½ mile (straight line)", C.green], ["one", "½ to 1 mile", C.yellow]],
    tip: (p) => `<b>${p.band === "half" ? "Within ½ mile" : "½ to 1 mile"} of a supermarket</b><span class="m">Straight-line distance</span>`,
    fields: () => [], source: "osm" },

  // ---- logistics
  { key: "rail", theme: "logistics", label: "Rail lines (freight & passenger)", kind: "line", prop: "kind",
    cats: [["freight", "Freight or shared freight/passenger", C.violet], ["passenger", "Passenger only (Amtrak / NJ Transit)", C.gray], ["yard", "Rail yard track", C.magenta]],
    width: ["match", ["get", "kind"], "freight", 2.4, 1.6], dash: true,
    tip: (p) => `<b>${t(p.sub) || RR[p.owner] || t(p.owner) || "Rail line"}</b><span class="m">${RAIL_LABEL[p.kind]}${p.owner ? " · owner " + (RR[p.owner] || p.owner) : ""}</span>`,
    fields: (p) => [["Use", RAIL_LABEL[p.kind]], ["Owner", RR[p.owner] || p.owner], ["Trackage rights", (p.rights || "").split(" ").map((r) => RR[r] || r).join(", ")],
      ["Subdivision / branch", p.sub], ["Yard", p.yard]], source: "narn" },
  { key: "truck_routes", theme: "logistics", label: "Federal truck routes (National Network)", kind: "line", prop: "net",
    cats: [["nn", "National Network (large-truck route)", C.orange], ["nhfn", "National Highway Freight Network", C.red]],
    width: ["match", ["get", "net"], "nn", 5, 2.2], opacity: 0.75,
    tip: (p) => `<b>${t(p.route) || t(p.name)}</b><span class="m">${p.net === "nn" ? "National Network truck route" : "Highway Freight Network"}${p.trucks ? " · " + n(p.trucks) + " trucks/day" : ""}</span>`,
    fields: (p) => [["Route", p.route], ["Network", p.net === "nn" ? "National Network (STAA large trucks)" : p.nhfn], ["Vehicles per day (AADT)", n(p.aadt)], ["Trucks per day", n(p.trucks)]],
    source: "fhwa" },
  { key: "truck_network", theme: "logistics", label: "Truck access: NJ truck routes & restrictions", kind: "line", prop: "kind",
    cats: [["designated", "Designated truck route (large trucks allowed)", C.orange], ["local", "Local delivery only", C.yellow],
      ["no", "No trucks", C.red], ["limit", "Weight or height limit", C.violet]],
    width: ["match", ["get", "kind"], "designated", 2.6, 2], opacity: 0.9,
    tip: (p) => `<b>${t(p.name) || t(p.ref) || "Road"}</b><span class="m">${TRUCK_LABEL[p.kind]}${p.maxweight ? " · max " + p.maxweight + " t" : ""}${p.maxheight ? " · clearance " + p.maxheight : ""}</span>`,
    fields: (p) => [["Truck rule", TRUCK_LABEL[p.kind]], ["Road", p.name], ["Route", p.ref], ["Federal National Network", p.nn ? "Yes" : null],
      ["Weight limit", p.maxweight ? p.maxweight + " tons" : null], ["Height clearance", p.maxheight], ["OpenStreetMap", p.osm]], source: "osm" },
  { key: "ports", theme: "logistics", label: "Ports, docks, rail yards & intermodal", kind: "circle", prop: "kind", radius: 6,
    cats: [[["dock", "port"], "Port terminal / dock", C.blue], ["intermodal", "Rail-truck intermodal terminal", C.red],
      ["rail_yard", "Rail yard", C.violet], ["ferry", "Ferry terminal", C.aqua]],
    tip: (p) => `<b>${t(p.name) || "Terminal"}</b><span class="m">${PORT_LABEL[p.kind]}${p.purpose ? " · " + p.purpose : ""}</span>`,
    fields: (p) => [["Type", PORT_LABEL[p.kind]], ["Owner", p.owner], ["Operator", p.operator], ["Purpose", p.purpose], ["Commodities", p.commodities], ["Town", p.town]],
    source: "usace" },
  { key: "warehouses", theme: "logistics", label: "Large warehouses (mapped buildings)", kind: "circle", color: C.yellow, radius: 3.5,
    tip: (p) => `<b>${t(p.name) || "Warehouse"}</b><span class="m">${t(p.operator)}</span>`,
    fields: (p) => [["Name", p.name], ["Operator", p.operator]], source: "osm" },

  // ---- utilities
  { key: "power_plants", theme: "utilities", label: "Power plants & solar farms", file: "utility_sites", only: ["power_plant", "solar_farm"],
    kind: "circle", prop: "kind", radius: ["interpolate", ["linear"], ["sqrt", ["coalesce", ["get", "mw"], 1]], 1, 5, 10, 9, 28, 16],
    cats: [["power_plant", "Power plant (gas, biomass, oil)", C.red], ["solar_farm", "Grid-supply solar farm", C.yellow]],
    tip: (p) => `<b>${t(p.name) || UTIL_LABEL[p.kind]}</b><span class="m">${UTIL_LABEL[p.kind]}${p.mw ? " · " + (+p.mw).toLocaleString() + " MW" : ""}${p.fuel_raw ? " · " + p.fuel_raw : ""}</span>`,
    fields: utilFields, source: "njdep" },
  { key: "power_grid", theme: "utilities", label: "Electric grid: transmission & distribution lines", kind: "line", prop: "kind",
    cats: [["extra_high", "230 kV and up (bulk transmission)", C.red], ["high", "115–138 kV (transmission)", C.violet],
      ["subtransmission", "26–69 kV (sub-transmission)", C.orange], ["distribution", "Local distribution (mapped where known)", C.gray],
      ["cable", "Underground / submarine cable", C.blue], ["unknown", "Voltage not recorded", C.pale]],
    width: ["match", ["get", "kind"], "extra_high", 3.2, "high", 2.6, "subtransmission", 1.8, "cable", 1.8, 1],
    tip: (p) => `<b>${p.kv ? Math.round(p.kv) + " kV line" : "Power line"}</b><span class="m">${t(p.operator)}${p.name ? " · " + p.name : ""}</span>`,
    fields: (p) => [["Voltage", p.kv ? Math.round(p.kv) + " kV" : null], ["Class", GRID_LABEL[p.kind]], ["Operator", p.operator], ["Line name / ref", p.name],
      ["Circuits", p.circuits], ["OpenStreetMap", p.osm]], source: "osm" },
  { key: "substations", theme: "utilities", label: "Electric substations", file: "utility_sites", only: ["substation"], kind: "circle", color: C.violet, radius: 5,
    tip: (p) => `<b>${t(p.name) || "Substation"}</b><span class="m">Electric substation${p.voltage ? " · " + p.voltage.split(";").map((v) => Math.round(v / 1000)).join("/") + " kV" : ""}</span>`,
    fields: utilFields, source: "osm" },
  { key: "pipelines", theme: "utilities", label: "Gas & petroleum pipelines", file: "utility_lines", only: ["gas", "petroleum"], kind: "line", prop: "kind",
    cats: [["gas", "Natural gas transmission pipeline", C.orange], ["petroleum", "Petroleum products pipeline", C.ink]], width: 2, dash: true,
    tip: (p) => `<b>${p.kind === "gas" ? "Gas pipeline" : "Petroleum pipeline"}</b><span class="m">${t(p.owner)}</span>`,
    fields: (p) => [["Type", LINE_LABEL[p.kind]], ["Operator", p.owner], ["Pipeline type", p.type]], source: "eia" },
  { key: "water_facilities", theme: "utilities", label: "Water & wastewater facilities", file: "utility_sites", only: ["water_treatment", "water_storage", "wastewater"],
    kind: "circle", prop: "kind", radius: 6,
    cats: [["water_treatment", "Water treatment plant", C.blue], ["water_storage", "Water tower / storage", C.aqua], ["wastewater", "Wastewater treatment plant", C.orange]],
    tip: (p) => `<b>${t(p.name) || UTIL_LABEL[p.kind]}</b><span class="m">${UTIL_LABEL[p.kind]}${p.operator ? " · " + p.operator : ""}</span>`,
    fields: utilFields, source: "osm" },
  { key: "landfills", theme: "utilities", label: "Landfills", file: "utility_sites", only: ["landfill"], kind: "circle", color: C.gray, radius: 5,
    tip: (p) => `<b>${t(p.name) || "Landfill"}</b><span class="m">Landfill${p.town ? " · " + p.town : ""}</span>`, fields: utilFields, source: "njdep" },
  { key: "territory_electric", theme: "utilities", label: "Electric utility service areas", kind: "fill", prop: "name", auto: true, opacity: 0.3,
    tip: (p) => `<b>${t(p.name)}</b><span class="m">Electric distribution utility</span>`, fields: (p) => [["Electric utility", p.name]], source: "njdep" },
  { key: "territory_gas", theme: "utilities", label: "Gas utility service areas", kind: "fill", prop: "name", auto: true, opacity: 0.3,
    tip: (p) => `<b>${t(p.name)}</b><span class="m">Gas distribution utility</span>`, fields: (p) => [["Gas utility", p.name]], source: "njdep" },
  { key: "territory_water", theme: "utilities", label: "Public water systems (hookup areas)", kind: "fill", prop: "name", auto: true, opacity: 0.35,
    tip: (p) => `<b>${t(p.name)}</b><span class="m">Public water system${p.pwsid ? " · " + p.pwsid : ""}</span>`,
    fields: (p) => [["Water system", p.name], ["System ID (PWSID)", p.pwsid], ["Area type", p.area_type]], source: "njdep" },
  { key: "territory_sewer", theme: "utilities", label: "Sewer service areas (by treatment plant)", kind: "fill", prop: "name", auto: true, opacity: 0.35,
    tip: (p) => `<b>${t(p.name)}</b><span class="m">Sewer service area${p.type ? " · " + p.type : ""}</span>`,
    fields: (p) => [["Treatment plant / area", p.name], ["Type", p.type], ["NJPDES permit", p.njpdes], ["Population served", n(p.pop_served)]], source: "njdep" },

  // ---- economy
  { key: "job_centers", theme: "economy", label: "Where the jobs are (by leading sector)", kind: "circle", prop: "top",
    radius: ["interpolate", ["linear"], ["sqrt", ["get", "jobs"]], 5, 2.5, 30, 9, 80, 22],
    cats: [["manufacturing", "Manufacturing", C.violet], [["transport", "wholesale"], "Warehousing, transport & wholesale", C.yellow],
      ["retail", "Retail", C.orange], [["professional", "information", "management"], "Professional, research, tech & HQ", C.blue],
      [["health", "education"], "Health & education", C.aqua], [["food_service", "arts"], "Hotels, restaurants & recreation", C.magenta],
      ["agriculture", "Agriculture", C.green], [["construction", "utilities", "mining", "finance", "real_estate", "admin", "other", "public"], "Other sectors", C.pale]],
    tip: (p) => `<b>${n(p.jobs)} jobs</b><span class="m">Largest sector: ${SECTOR_LABEL[p.top] || p.top} (${p.top_share}%)</span>`,
    fields: (p) => [["Jobs located here", n(p.jobs)], ...Object.entries(SECTOR_LABEL).filter(([k]) => p[k]).sort((a, b) => p[b[0]] - p[a[0]]).map(([k, l]) => [l, n(p[k])])],
    source: "lodes" },
  { key: "anchors", theme: "economy", label: "Universities, hospitals, labs, data centers & towers", kind: "circle", prop: "kind", radius: 5.5,
    cats: [["higher_ed", "University / college", C.blue], ["hospital", "Hospital", C.red], ["research", "Research lab", C.aqua],
      ["data_center", "Data center", C.violet], ["comm_tower", "Communications tower", C.gray], ["factory", "Factory / works", C.orange], ["farm", "Farm", C.green]],
    tip: (p) => `<b>${t(p.name) || ANCHOR_LABEL[p.kind]}</b><span class="m">${ANCHOR_LABEL[p.kind]}${p.operator ? " · " + p.operator : ""}</span>`,
    fields: (p) => [["Type", ANCHOR_LABEL[p.kind]], ["Operator", p.operator], ["Product", p.product], ["Height", p.height]], source: "osm" },
  { key: "parcels_farmland", theme: "agriculture", label: "Farmland (farm-assessed parcels)", kind: "fill", color: C.green, opacity: 0.45,
    tip: (p) => `<b>Farm-assessed land</b><span class="m">${t(p.addr)} · ${p.acres} acres</span>`,
    fields: (p) => [["Address", p.addr], ["Town", p.town], ["Tax class", CLASS_LABEL[p.cls]], ["Lot size", p.acres + " acres"], ["Parcel ID", p.pin]], source: "modiv" },
  { key: "preserved_farms", theme: "agriculture", label: "Preserved farmland (easements)", kind: "fill", color: C.aqua, opacity: 0.55,
    tip: (p) => `<b>Preserved farm</b><span class="m">${t(p.program)} · ${n(p.acres)} acres${p.closed ? " · " + p.closed : ""}</span>`,
    fields: (p) => [["Program", p.program], ["Acres", n(p.acres)], ["Preserved", p.closed], ["Town", p.town]], source: "sadc" },
];

// ---- batch 2: site risk, manufacturers, towers, SNAP, soils, crops
FEATURES.push(
  { key: "flood_zones", theme: "environment", label: "FEMA flood zones", kind: "fill", prop: "zone", opacity: 0.5,
    cats: [["floodway", "Regulatory floodway", C.red], ["coastal", "Coastal high-hazard (wave action)", C.violet],
      ["1pct", "1% annual chance (100-year)", C.blue], ["0.2pct", "0.2% annual chance (500-year)", C.pale]],
    tip: (p) => `<b>${FLOOD_LABEL[p.zone]}</b><span class="m">FEMA flood hazard area</span>`,
    fields: (p) => [["Flood zone", FLOOD_LABEL[p.zone]], ["What it means", FLOOD_MEANS[p.zone]], ["Area of this piece", n(p.acres) + " acres"]],
    source: "fema" },
  { key: "contaminated_sites", theme: "environment", label: "Contaminated sites & brownfields", kind: "circle", prop: "kind", radius: 5,
    cats: [["superfund", "Superfund (National Priorities List)", C.red], ["active", "Known contaminated site, active cleanup", C.orange],
      ["post_remediation", "Cleaned up, still monitored", C.yellow], ["brownfield", "Brownfield (listed for redevelopment)", C.violet]],
    tip: (p) => `<b>${t(p.name) || "Site"}</b><span class="m">${CONTAM_LABEL[p.kind]}${p.addr ? " · " + p.addr : ""}</span>`,
    fields: (p) => [["Type", CONTAM_LABEL[p.kind]], ["Address", p.addr], ["Town", p.town], ["Status", p.status], ["Remedial level", p.rem],
      ["Groundwater restriction (CEA)", p.gw], ["Superfund", p.npl], ["Acres", p.acres], ["Former use", p.former], ["Current use", p.current],
      ["Projected use", p.projected], ["Opportunity Zone", p.oz], ["NJDEP program interest", p.pi]], source: "njdep_srp" },
  { key: "epa_facilities", theme: "economy", label: "Manufacturers & industrial facilities (EPA)", kind: "circle", prop: "kind", radius: 6,
    cats: [["chemicals", "Chemicals & pharmaceuticals", C.violet], ["petroleum", "Petroleum & fuel terminals", C.ink],
      ["metals", "Metals & metal products", C.blue], ["food", "Food & beverage", C.green], ["plastics", "Plastics & rubber", C.magenta],
      [["minerals", "electronics", "machinery", "paper", "other_mfg"], "Other manufacturing", C.orange],
      ["distribution", "Chemical & fuel distribution", C.yellow], [["waste", "utilities", "other"], "Waste, utilities & other", C.pale]],
    tip: (p) => `<b>${title(p.name)}</b><span class="m">${EPA_LABEL[p.kind] || ""} · ${title(p.city)}</span>`,
    fields: (p) => [["Industry", EPA_LABEL[p.kind]], ["NAICS code", p.naics], ["Address", [title(p.addr), title(p.city)].filter(Boolean).join(", ")],
      ["Toxic releases reported (lbs, " + (p.year || "") + ")", n(p.lbs)], ["  to air, on site", n(p.air)], ["  to water, on site", n(p.water)],
      ["EPA TRI facility ID", p.tri]], source: "epa_tri" },
  { key: "fcc_towers", theme: "comms", label: "FCC-registered antenna structures", kind: "circle", prop: "tall", radius: 5,
    cats: [[true, "60 m (200 ft) or taller", C.violet], [false, "Under 60 m", C.gray]],
    tip: (p) => `<b>${p.height_m ? Math.round(p.height_m) + " m structure" : "Antenna structure"}</b><span class="m">${t(p.owner)}</span>`,
    fields: (p) => [["Owner", p.owner], ["Height", p.height_m ? `${Math.round(p.height_m)} m (${Math.round(p.height_m * 3.281)} ft)` : null],
      ["Address", [p.addr, p.city].filter(Boolean).join(", ")], ["FCC registration", p.reg]], source: "fcc" },
  { key: "snap_retailers", theme: "food", label: "Stores that accept SNAP (USDA)", kind: "circle", prop: "kind", radius: 5,
    cats: [[["supermarket", "superstore"], "Supermarket / super store", C.green], ["grocery", "Grocery store", C.aqua],
      ["specialty", "Specialty food store", C.yellow], ["farmers", "Farmers market", C.orange], ["convenience", "Convenience store", C.pale],
      ["other", "Other (pharmacy, dollar store, etc.)", C.gray]],
    tip: (p) => `<b>${title(p.name)}</b><span class="m">${t(p.type)}${p.addr ? " · " + title(p.addr) : ""}</span>`,
    fields: (p) => [["USDA store type", p.type], ["Address", [title(p.addr), title(p.city)].filter(Boolean).join(", ")],
      ["In Middlesex County", p.in_county ? "Yes" : "No (serves residents near the border)"]], source: "snap" },
  { key: "farmland_soils", theme: "agriculture", label: "Important farmland soils", kind: "fill", prop: "soil", opacity: 0.5,
    cats: [["prime", "Prime farmland", C.green], ["statewide", "Farmland of statewide importance", C.aqua], ["local", "Unique or local importance", C.yellow]],
    tip: (p) => `<b>${SOIL_LABEL[p.soil]}</b><span class="m">NRCS soil survey · ${n(p.acres)} acres</span>`,
    fields: (p) => [["Farmland class", SOIL_LABEL[p.soil]], ["Area of this piece", n(p.acres) + " acres"]], source: "nrcs" },
  { key: "cropland", theme: "agriculture", label: "Crops grown (satellite, by field)", kind: "raster", opacity: 0.95,
    tip: () => "", fields: () => [], source: "cdl" },
);

const FLOOD_LABEL = { floodway: "Regulatory floodway", coastal: "Coastal high-hazard area (V zone)", "1pct": "1% annual chance flood zone", "0.2pct": "0.2% annual chance flood zone" };
const FLOOD_MEANS = { floodway: "The channel that must stay open to carry the 100-year flood. Building here is essentially prohibited.",
  coastal: "Flooding with waves over 3 feet. The strictest building standards apply.",
  "1pct": "Special Flood Hazard Area: flood insurance is required for federally backed mortgages and NJ's stricter flood rules apply.",
  "0.2pct": "Moderate flood hazard. Insurance isn't required, but NJ's updated rules extend some standards here." };
const CONTAM_LABEL = { superfund: "Superfund site", active: "Known contaminated site (active)", post_remediation: "Cleaned up, still monitored", brownfield: "Brownfield" };
const EPA_LABEL = { chemicals: "Chemicals & pharmaceuticals", petroleum: "Petroleum & fuel", metals: "Metals", food: "Food & beverage", plastics: "Plastics & rubber",
  minerals: "Glass, cement & minerals", electronics: "Electronics & electrical", machinery: "Machinery & vehicles", paper: "Paper & printing",
  other_mfg: "Other manufacturing", distribution: "Chemical & fuel distribution", waste: "Waste management", utilities: "Utilities", other: "Other" };
const SOIL_LABEL = { prime: "Prime farmland soil", statewide: "Farmland of statewide importance", local: "Farmland of unique or local importance" };

// ---- water (USGS National Hydrography Dataset via NJDEP)
const W = { deep: ["#2f6fb5", "#5b9be0"], mid: ["#6ea6dc", "#3f7cbf"], pale: ["#a9cdee", "#2d5f8f"], teal: ["#2a9bb0", "#3fb4c8"] };
FEATURES.push(
  { key: "water_areas", theme: "water", label: "Rivers, lakes, ponds & bays", kind: "fill", prop: "kind", opacity: 0.85, labelProp: "name", labelColor: ["#1d4f86", "#a9cdee"],
    cats: [[["river", "bay"], "Rivers, bays & tidal water", W.deep], [["lake", "pond"], "Lakes & ponds", W.mid],
      ["reservoir", "Reservoirs & stormwater basins", W.pale], ["canal", "Canals", W.teal]],
    tip: (p) => `<b>${t(p.name) || WATER_LABEL[p.kind]}</b><span class="m">${WATER_LABEL[p.kind]} · ${n(p.acres)} acres</span>`,
    fields: (p) => [["Name", p.name], ["Type", WATER_LABEL[p.kind]], ["Area", n(p.acres) + " acres"]], source: "nhd" },
  { key: "water_lines", theme: "water", label: "Rivers, streams & brooks", kind: "line", prop: "kind", labelProp: "name", labelColor: ["#1d4f86", "#a9cdee"],
    cats: [["river", "Rivers", W.deep], ["stream", "Streams & brooks", W.mid], ["canal", "Canals & ditches", W.teal]],
    width: ["match", ["get", "kind"], "river", 2.4, "canal", 1.2, ["interpolate", ["linear"], ["coalesce", ["get", "order"], 1], 1, 0.7, 4, 1.8]],
    tip: (p) => `<b>${t(p.name) || WATER_LABEL[p.kind]}</b><span class="m">${WATER_LABEL[p.kind]}${p.order ? " · stream order " + p.order : ""}</span>`,
    fields: (p) => [["Name", p.name], ["Type", WATER_LABEL[p.kind]], ["Stream order", p.order ? `${p.order} (1 = smallest headwater stream)` : null]], source: "nhd" },
);
const WATER_LABEL = { river: "River", bay: "Bay / tidal water", lake: "Lake", pond: "Pond", reservoir: "Reservoir or stormwater basin",
  canal: "Canal or ditch", stream: "Stream or brook" };

export const featureByKey = Object.fromEntries(FEATURES.map((f) => [f.key, f]));

function utilFields(p) {
  return [["Type", UTIL_LABEL[p.kind]], ["Operator", p.operator], ["Fuel", p.fuel_raw || p.fuel], ["Capacity", p.mw ? p.mw + " MW" : null],
    ["Voltage", p.voltage ? p.voltage.split(";").map((v) => Math.round(v / 1000) + " kV").join(", ") : null],
    ["Address", [p.addr, p.city].filter(Boolean).join(", ")], ["Town", p.town], ["In Middlesex County", p.in_county === false ? "No (just outside)" : p.in_county ? "Yes" : null]];
}
const TRUCK_LABEL = { designated: "Designated truck route", local: "Trucks for local delivery only", no: "No trucks", limit: "Weight or height limit" };
const GRID_LABEL = { extra_high: "Bulk transmission (230 kV+)", high: "Transmission (115–138 kV)", subtransmission: "Sub-transmission (26–69 kV)",
  distribution: "Local distribution", cable: "Underground / submarine cable", unknown: "Voltage not recorded" };
const ROAD_LABEL = { interstate: "Interstate highway", toll: "Toll road", us: "U.S. route", state: "State route", county: "County route", municipal: "Municipal street" };
const ROAD_JUR = { interstate: "Federal Interstate system, maintained by NJDOT", toll: "NJ Turnpike Authority (toll)", us: "Federal U.S. route, maintained by NJDOT",
  state: "State (NJDOT)", county: "Middlesex County", municipal: "Municipality" };
export const KIND_LABEL = { retail: "Store", shopping_center: "Shopping center / mall", supermarket: "Supermarket", restaurant: "Restaurant",
  office: "Office", bank: "Bank", medical: "Medical office / hospital", research: "Engineering / research", warehouse: "Warehouse / truck terminal",
  industrial: "Industrial / manufacturing", communications: "Telephone building / tower", hotel: "Hotel / motel", recreation: "Recreation / entertainment",
  auto: "Auto sales, service or parking", apartments: "Apartments (5+ units)", mixed: "Mixed use (shops + apartments)", commercial_other: "Commercial, type not recorded", other: "Other commercial (e.g., funeral home)" };
const CLASS_LABEL = { "4A": "4A Commercial", "4B": "4B Industrial", "4C": "4C Apartment (5+ units)", "3A": "3A Farm (regular)", "3B": "3B Farm (qualified)", 1: "1 Vacant land" };
const GROCERY_LABEL = { supermarket: "Supermarket", grocery: "Grocery / produce market", specialty: "Specialty food store", farm_market: "Farm stand / market", convenience: "Convenience store" };
const RAIL_LABEL = { freight: "Freight (may also carry passengers)", passenger: "Passenger only", yard: "Yard track" };
const RR = { CSAO: "Conrail Shared Assets", CR: "Conrail", NJT: "NJ Transit", AMTK: "Amtrak", CSXT: "CSX", NS: "Norfolk Southern", DL: "Delaware-Lackawanna",
  NYSW: "New York, Susquehanna & Western", RVRR: "Raritan Valley RR", PBRR: "Port Reading RR", CRHX: "Conrail" };
const PORT_LABEL = { dock: "Port terminal / dock", port: "Port area", intermodal: "Intermodal terminal", rail_yard: "Rail yard", ferry: "Ferry terminal" };
const UTIL_LABEL = { power_plant: "Power plant", solar_farm: "Grid-supply solar", substation: "Electric substation", water_treatment: "Water treatment plant",
  water_storage: "Water tower / storage", wastewater: "Wastewater treatment plant", landfill: "Landfill" };
const LINE_LABEL = { power: "Electric transmission line", gas: "Natural gas pipeline", petroleum: "Petroleum products pipeline" };
const ANCHOR_LABEL = { higher_ed: "University / college", hospital: "Hospital", research: "Research lab", data_center: "Data center", comm_tower: "Communications tower",
  factory: "Factory / works", farm: "Farm" };
export const SECTOR_LABEL = { agriculture: "Agriculture", mining: "Mining", utilities: "Utilities", construction: "Construction", manufacturing: "Manufacturing",
  wholesale: "Wholesale trade", retail: "Retail", transport: "Transportation & warehousing", information: "Information & communications", finance: "Finance & insurance",
  real_estate: "Real estate", professional: "Professional, scientific & technical", management: "Company HQs / management", admin: "Administrative & waste services",
  education: "Education", health: "Health care", arts: "Arts & recreation", food_service: "Hotels & restaurants", other: "Other services", public: "Public administration" };

// Named providers (electric/gas/water/sewer) get colors from the categorical
// order by size rank, and fold to gray past eight.
const AUTO = [C.blue, C.orange, C.aqua, C.yellow, C.magenta, C.green, C.violet, C.red];
export function autoCats(layer, data) {
  const area = {};
  for (const f of data.features) area[f.properties[layer.prop]] = (area[f.properties[layer.prop]] || 0) + 1;
  const names = Object.keys(area).sort((a, b) => area[b] - area[a]);
  return names.map((nm, i) => [nm, nm, AUTO[i] || C.pale]);
}

// Crop legend from the pipeline: the eight largest crops by acreage, the rest folded into "Other crops".
export function cropCats(meta) {
  const leg = meta?.layers?.cropland?.legend || [];
  const hex = (h) => [h, h];
  const top = leg.slice(0, 8).map(([v, name, color, acres]) => [v, `${name} · ${acres.toLocaleString()} ac`, hex(color)]);
  const rest = leg.slice(8).reduce((a, l) => a + l[3], 0);
  return rest ? [...top, ["other", `Other crops · ${rest.toLocaleString()} ac`, C.pale]] : top;
}

export function colorExpr(layer, dark, cats = layer.cats) {
  const pick = (c) => c[dark ? 1 : 0];
  if (!cats) return pick(layer.color);
  const m = ["match", ["get", layer.prop]];
  for (const [v, , c] of cats) m.push(v, pick(c));
  m.push(pick(C.pale));
  return m;
}
export const swatch = (c, dark) => (c || C.pale)[dark ? 1 : 0];
