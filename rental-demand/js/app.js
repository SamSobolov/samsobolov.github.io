import { GROUPS, LAYERS, ZONING_VIEWS, layerByKey, fmt, buildScale, stepExpression, legendItems, isDark } from "./layers.js";
import { loadAll, loadZoning, computeIndex, acsPeriod } from "./data.js";
import { lineChart } from "./chart.js";
import { townsCsv, download } from "./export.js";
import { GUIDE, GLOSSARY, SOURCES, SOURCE_GROUPS } from "./guide.js";

const $ = (s) => document.querySelector(s);
// Published as a claude.ai artifact, the page can't fetch outside map tiles or fonts,
// so it draws on a plain ground with its own town labels and hides downloads/printing.
const ARTIFACT = !!window.__ARTIFACT__;
if (ARTIFACT) document.documentElement.classList.add("artifact");
const STYLE = () => ARTIFACT
  ? { version: 8, sources: {}, layers: [{ id: "ground", type: "background", paint: { "background-color": isDark() ? "#20201e" : "#efeee9" } }] }
  : `https://tiles.openfreemap.org/styles/${isDark() ? "dark" : "positron"}`;
const BOUNDS = [[-74.64, 40.24], [-74.19, 40.63]];

const D = await loadAll();
const T = D.towns;
const years = T.acs_years;
const nat = T.natural_vacancy;

// ---- state (mirrored into the URL hash so any view can be shared) ----
const state = Object.assign(
  { a: "demand_index", b: "ya_at_home_share", geo: "town", year: years.length - 1, cmp: false, town: null, tract: null, station: null, stations: true, listings: false, weights: null, explore: false },
  readHash(),
);

function readHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  const o = {};
  if (layerByKey[p.get("layer")]) o.a = p.get("layer");
  if (layerByKey[p.get("compare")]) { o.b = p.get("compare"); o.cmp = true; }
  if (p.get("geo") === "tract") o.geo = "tract";
  if (p.has("year")) { const i = years.indexOf(+p.get("year")); if (i >= 0) o.year = i; }
  if (p.get("town") && T.towns[p.get("town")]) o.town = p.get("town");
  if (p.get("station")) o.station = p.get("station");
  if (p.get("tract") && D.tracts.tracts[p.get("tract")]) o.tract = p.get("tract");
  if (p.get("stations") === "0") o.stations = false;
  if (p.get("listings") === "1") o.listings = true;
  return o;
}
function writeHash() {
  const p = new URLSearchParams();
  p.set("layer", state.a);
  if (state.cmp) p.set("compare", state.b);
  if (state.geo !== "town") p.set("geo", state.geo);
  if (state.year !== years.length - 1) p.set("year", years[state.year]);
  if (state.town) p.set("town", state.town);
  if (state.station) p.set("station", state.station);
  if (state.tract) p.set("tract", state.tract);
  if (!state.stations) p.set("stations", "0");
  if (state.listings) p.set("listings", "1");
  history.replaceState(null, "", "#" + p.toString());
}

// ---- values ----
let customIndex = null;
function zoningShare(layer, name) {
  const z = D.zoningMeta?.towns?.[name];
  if (!z) return null;
  if (layer.key === "zoning_redev") return z.redevelopment;
  return +(((z.housing.multi || 0) + (z.housing.mixed || 0)).toFixed(1));
}
function townValue(layer, geoid, yearIdx = state.year) {
  const t = T.towns[geoid];
  if (layer.kind === "zoning") return zoningShare(layer, t.name);
  if (layer.key === "demand_index" && customIndex) return customIndex[geoid];
  if (layer.trend && yearIdx !== years.length - 1) {
    const v = t.trend[layer.trend]?.[yearIdx];
    return layer.fromTrend ? layer.fromTrend(v, nat) : v;
  }
  return t[layer.key] ?? null;
}
function tractValue(layer, geoid) {
  return D.tracts.tracts[geoid]?.[layer.key] ?? null;
}
function geoFor(layer) {
  return state.geo === "tract" && layer.geo.includes("tract") ? "tract" : "town";
}
function allValues(layer, geo) {
  if (geo === "tract") return Object.keys(D.tracts.tracts).map((g) => tractValue(layer, g));
  const ids = Object.keys(T.towns);
  if (layer.trend) return ids.flatMap((g) => years.map((_, i) => townValue(layer, g, i)));
  return ids.map((g) => townValue(layer, g));
}
const yearApplies = (layer) => layer.trend && geoFor(layer) === "town";

// ---- maps ----
const maps = {};
function makeMap(id, which) {
  const map = new maplibregl.Map({
    container: id, style: STYLE(), bounds: BOUNDS, fitBoundsOptions: { padding: 16 },
    attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false,
  });
  map.touchZoomRotate.disableRotation();
  if (which === "a") map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
  map.on("load", () => {
    addLayers(map, which);
    map.ready = true;
    if (which === "a") map.fitBounds(BOUNDS, { padding: 12, animate: false });
    refresh();
  });
  return map;
}

// HTML labels (no font server needed): town names at each town's main-polygon centre.
function addTownLabels(map) {
  const els = [];
  for (const f of D.townGeom.features) {
    const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
    const ring = polys.reduce((a, b) => (b[0].length > a[0].length ? b : a))[0];
    const c = ring.reduce((acc, [x, y]) => [acc[0] + x / ring.length, acc[1] + y / ring.length], [0, 0]);
    const el = document.createElement("div");
    el.className = "town-label";
    el.textContent = short(f.properties.name);
    new maplibregl.Marker({ element: el }).setLngLat(c).addTo(map);
    els.push(el);
  }
  const toggle = () => els.forEach((el) => { el.hidden = map.getZoom() < 9.4; });
  map.on("zoomend", toggle);
  toggle();
}

function hatchImage() {
  const c = document.createElement("canvas"); c.width = c.height = 8;
  const g = c.getContext("2d");
  g.strokeStyle = isDark() ? "rgba(255,255,255,.55)" : "rgba(11,11,11,.45)"; g.lineWidth = 1;
  g.beginPath(); g.moveTo(0, 8); g.lineTo(8, 0); g.stroke();
  return g.getImageData(0, 0, 8, 8);
}

function addLayers(map, which) {
  const before = map.getStyle().layers.find((l) => l.type === "symbol")?.id;
  map.addImage("hatch", hatchImage());
  map.addSource("towns", { type: "geojson", data: D.townGeom, promoteId: "geoid" });
  map.addSource("tracts", { type: "geojson", data: D.tractGeom, promoteId: "geoid" });
  map.addSource("areas", { type: "geojson", data: D.areas });
  map.addSource("stations", { type: "geojson", data: D.stations });
  map.addSource("county", { type: "geojson", data: D.county });

  for (const src of ["towns", "tracts"]) {
    map.addLayer({ id: `${src}-fill`, type: "fill", source: src, paint: { "fill-color": "#ccc", "fill-opacity": 0.82 } }, before);
    map.addLayer({ id: `${src}-hatch`, type: "fill", source: src, paint: { "fill-pattern": "hatch", "fill-opacity": 0.7 }, filter: ["==", ["get", "lowrel"], true] }, before);
    map.addLayer({ id: `${src}-line`, type: "line", source: src, paint: { "line-color": isDark() ? "#1a1a19" : "#fcfcfb", "line-width": src === "towns" ? 1.2 : 0.5 } }, before);
  }
  map.addLayer({ id: "county-line", type: "line", source: "county", paint: { "line-color": isDark() ? "#c3c2b7" : "#52514e", "line-width": 1.5 } }, before);
  map.addLayer({ id: "sel-line", type: "line", source: "towns", filter: ["==", ["get", "geoid"], ""], paint: { "line-color": isDark() ? "#fff" : "#0b0b0b", "line-width": 2.5 } });
  const stn = getComputedStyle(document.documentElement).getPropertyValue("--station").trim();
  map.addLayer({ id: "areas-fill", type: "fill", source: "areas", paint: { "fill-color": stn, "fill-opacity": 0.08 } });
  map.addLayer({ id: "areas-line", type: "line", source: "areas", paint: { "line-color": stn, "line-width": 1.8, "line-dasharray": [2, 1.5] } });
  map.addSource("listings", { type: "geojson", data: D.listingPts });
  map.addLayer({ id: "listings-pt", type: "circle", source: "listings", layout: { visibility: "none" },
    paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 9, 2.2, 14, 5], "circle-color": isDark() ? "#fcfcfb" : "#0b0b0b",
      "circle-opacity": 0.75, "circle-stroke-color": isDark() ? "#1a1a19" : "#fff", "circle-stroke-width": 0.8 } });
  map.addLayer({ id: "stations-pt", type: "circle", source: "stations", paint: { "circle-radius": 5, "circle-color": stn, "circle-stroke-color": isDark() ? "#1a1a19" : "#fff", "circle-stroke-width": 2 } });
  if (ARTIFACT) addTownLabels(map);
  else map.addLayer({ id: "stations-lbl", type: "symbol", source: "stations", minzoom: 10.5,
    layout: { "text-field": ["get", "name"], "text-font": ["Noto Sans Bold"], "text-size": 11, "text-offset": [0, 1.1], "text-anchor": "top" },
    paint: { "text-color": stn, "text-halo-color": isDark() ? "#1a1a19" : "#fff", "text-halo-width": 1.5 } });

  const tip = $("#tooltip");
  const hoverLayers = ["listings-pt", "areas-fill", "zoning-fill", "towns-fill", "tracts-fill"];
  map.on("mousemove", (e) => {
    const f = map.queryRenderedFeatures(e.point, { layers: hoverLayers.filter((l) => map.getLayer(l) && map.getLayoutProperty(l, "visibility") !== "none") })
      .find((x) => x.layer.id !== "zoning-fill" || x.properties[ZONING_VIEWS[(which === "a" ? state.a : state.b)]?.prop ?? "housing"]);
    if (!f) { tip.hidden = true; map.getCanvas().style.cursor = ""; return; }
    map.getCanvas().style.cursor = "pointer";
    tip.innerHTML = tooltipHtml(f, which);
    const box = $("#maps").getBoundingClientRect(), cb = map.getContainer().getBoundingClientRect();
    let x = cb.left - box.left + e.point.x + 14, y = cb.top - box.top + e.point.y + 14;
    tip.hidden = false;
    if (x + tip.offsetWidth > box.width) x -= tip.offsetWidth + 28;
    if (y + tip.offsetHeight > box.height) y -= tip.offsetHeight + 28;
    tip.style.left = x + "px"; tip.style.top = y + "px";
  });
  map.on("mouseout", () => { tip.hidden = true; });
  map.on("click", (e) => {
    const f = map.queryRenderedFeatures(e.point, { layers: hoverLayers.filter((l) => map.getLayer(l) && map.getLayoutProperty(l, "visibility") !== "none") })[0];
    if (!f || f.layer.id === "listings-pt") return;
    state.tract = null;
    if (f.layer.id === "zoning-fill") { if (f.properties.geoid) { state.town = f.properties.geoid; state.station = null; } }
    else if (f.layer.id === "areas-fill") { state.station = f.properties.station; state.town = null; }
    else if (f.layer.id === "towns-fill") { state.town = f.properties.geoid; state.station = null; }
    else { state.tract = f.properties.geoid; state.town = null; state.station = null; }
    refresh();
  });

  // Keep compare maps in lockstep.
  map.on("move", (e) => {
    if (!e.originalEvent) return;
    const other = maps[which === "a" ? "b" : "a"];
    if (other && state.cmp) other.jumpTo({ center: map.getCenter(), zoom: map.getZoom() });
  });
}

function tooltipHtml(f, which) {
  const layer = layerByKey[which === "a" ? state.a : state.b];
  if (f.layer.id === "listings-pt") {
    const p = f.properties;
    const beds = p.beds === 0 ? "Studio" : p.beds ? `${p.beds} bed` : "";
    return `<b>${fmt(p.price, "usd")}/mo</b><span class="m">${[beds, p.type].filter(Boolean).join(" · ")}</span><br>
      Listed ${fmt(p.dom, "days")}${p.near_rail ? " · near rail" : ""}`;
  }
  if (f.layer.id === "zoning-fill") {
    const p = f.properties;
    const hl = ZONING_VIEWS.zoning_housing.cats.find((c) => c[0] === p.housing)?.[1] || "";
    return `<b>${p.code || "Zone"} · ${p.zname}</b><span class="m">${p.town || ""}</span><br>${hl}${p.redev ? `<br><span class="m">${p.redev}</span>` : ""}`;
  }
  if (f.layer.id === "areas-fill") {
    const p = f.properties;
    return `<b>${p.station} station area</b><span class="m">Half-mile walk · ${p.town}</span><br>
      ~${fmt(p.renter_hh, "int")} renter households · ${fmt(p.transit_share, "pct1")} transit commuters`;
  }
  const v = f.properties.v;
  const name = f.layer.id === "towns-fill" ? T.towns[f.properties.geoid].name : `Tract ${f.properties.name.replace("Census Tract ", "")}`;
  const rel = f.properties.lowrel ? `<br><span class="m">Low reliability (small sample)</span>` : "";
  return `<b>${name}</b><span class="v">${fmt(v === undefined ? null : v, layer.fmt)}</span><span class="m"> ${layer.label}</span>${rel}`;
}

let zoningData = null;
function ensureZoning(map) {
  if (map.getSource("zoning")) return true;
  if (!zoningData) {
    loadZoning().then((d) => { zoningData = d; refresh(); });
    return false;
  }
  const before = map.getStyle().layers.find((l) => l.type === "symbol")?.id;
  map.addSource("zoning", { type: "geojson", data: zoningData });
  map.addLayer({ id: "zoning-fill", type: "fill", source: "zoning", paint: { "fill-color": "#ccc", "fill-opacity": 0.85 } }, "towns-line");
  map.addLayer({ id: "zoning-line", type: "line", source: "zoning", minzoom: 11,
    paint: { "line-color": isDark() ? "#1a1a19" : "#fcfcfb", "line-width": 0.6 } }, "towns-line");
  return true;
}

function paintZoning(map, which, layer) {
  const view = ZONING_VIEWS[layer.key];
  const show = (id, on) => map.getLayer(id) && map.setLayoutProperty(id, "visibility", on ? "visible" : "none");
  ["towns-fill", "towns-hatch", "tracts-fill", "tracts-hatch", "tracts-line"].forEach((id) => show(id, false));
  const ready = ensureZoning(map);
  if (ready) {
    const dark = isDark();
    const match = ["match", ["coalesce", ["get", view.prop], ""]];
    view.cats.forEach(([v, , light, darkc]) => match.push(v, dark ? darkc : light));
    match.push("rgba(0,0,0,0)");
    map.setPaintProperty("zoning-fill", "fill-color", match);
    map.setPaintProperty("zoning-fill", "fill-opacity", layer.key === "zoning_redev" ? 0.75 : 0.85);
    show("zoning-fill", true); show("zoning-line", true);
  }
  for (const id of ["areas-fill", "areas-line", "stations-pt", "stations-lbl"]) show(id, state.stations);
  show("listings-pt", state.listings);
  map.setFilter("sel-line", ["==", ["get", "geoid"], state.town || ""]);
  const sel = which === "a" ? "#legendA" : "#legendB";
  $(sel).innerHTML = `<h4>${layer.label}</h4>
    <div class="rows">${view.cats.map(([, label, light, darkc]) => `<div class="row"><span class="sw" style="background:${isDark() ? darkc : light}"></span>${label}</div>`).join("")}
    ${state.stations ? `<div class="row"><span class="sw stn"></span>Half-mile walk to rail</div>` : ""}</div>
    <div class="strip"><div class="bar">${view.cats.map(([, , light, darkc]) => `<i style="background:${isDark() ? darkc : light}"></i>`).join("")}</div>
      <div class="ends"><span>Tap a zone for details</span></div></div>
    <div class="foot">${ready ? `Middlesex County zoning layer · <a href="methodology.html#zoning">about</a>` : "Loading zoning…"}</div>`;
}

function paint(map, which) {
  if (!map?.ready) return;
  const layer = layerByKey[which === "a" ? state.a : state.b];
  if (layer.kind === "zoning") return paintZoning(map, which, layer);
  if (map.getLayer("zoning-fill")) { map.setLayoutProperty("zoning-fill", "visibility", "none"); map.setLayoutProperty("zoning-line", "visibility", "none"); }
  const geo = geoFor(layer);
  const vacancyLayer = ["vacancy_gap", "rental_vacancy"].includes(layer.key);
  const src = geo === "tract" ? D.tractGeom : D.townGeom;
  for (const f of src.features) {
    const g = f.properties.geoid;
    f.properties.v = geo === "tract" ? tractValue(layer, g) : townValue(layer, g);
    const rel = geo === "tract" ? D.tracts.tracts[g]?.vacancy_reliability : T.towns[g].vacancy_reliability;
    f.properties.lowrel = vacancyLayer && rel === "low";
  }
  map.getSource(geo === "tract" ? "tracts" : "towns").setData(src);
  const scale = buildScale(layer, allValues(layer, geo));
  const show = (id, on) => map.getLayer(id) && map.setLayoutProperty(id, "visibility", on ? "visible" : "none");
  map.setPaintProperty(`${geo}s-fill`, "fill-color", stepExpression(scale, "v"));
  show("towns-fill", geo === "town"); show("towns-hatch", geo === "town");
  show("tracts-fill", geo === "tract"); show("tracts-hatch", geo === "tract"); show("tracts-line", geo === "tract");
  for (const id of ["areas-fill", "areas-line", "stations-pt", "stations-lbl"]) show(id, state.stations);
  show("listings-pt", state.listings);
  map.setFilter("sel-line", ["==", ["get", "geoid"], state.town || ""]);
  renderLegend(which === "a" ? "#legendA" : "#legendB", layer, scale, vacancyLayer, geo);
}

function renderLegend(sel, layer, scale, vacancyLayer, geo) {
  const period = yearApplies(layer) ? ` · ${acsPeriod(years[state.year])}` : layer.src === "listings" ? ` · ${T.listings?.as_of}` : "";
  const custom = layer.key === "demand_index" && customIndex ? " (custom weights)" : "";
  const items = legendItems(scale, layer.fmt);
  const lo = scale?.breaks[0], hi = scale?.breaks.at(-1);
  $(sel).innerHTML = `<h4>${layer.label}${custom}${period}</h4>
    <div class="rows">
    ${[...items].reverse().map((i) => `<div class="row"><span class="sw" style="background:${i.color}"></span>${i.label}</div>`).join("")}
    ${vacancyLayer ? `<div class="row"><span class="sw hatch"></span>Low reliability</div>` : ""}
    ${state.stations ? `<div class="row"><span class="sw stn"></span>Half-mile walk to rail</div>` : ""}
    ${state.listings ? `<div class="row"><span class="sw dot"></span>Live rental listing</div>` : ""}
    </div>
    <div class="strip"><div class="bar">${items.map((i) => `<i style="background:${i.color}"></i>`).join("")}</div>
      <div class="ends"><span>${fmt(lo, layer.fmt)}</span><span>${fmt(hi, layer.fmt)}</span></div></div>
    <div class="foot">${geo === "tract" ? "Census tracts" : "Municipalities"}${layer.scale === "div" ? " · red = more demand pressure" : ""}</div>`;
}

// ---- panel ----
function renderPanel() {
  const el = $("#panel");
  if (state.tract) return tractPanel(el, state.tract);
  if (state.station) return stationPanel(el, D.areas.features.find((f) => f.properties.station === state.station)?.properties);
  if (state.town) return townPanel(el, T.towns[state.town]);
  countyPanel(el);
}

function countyPanel(el) {
  const layer = layerByKey[state.a];
  const rows = Object.values(T.towns).map((t) => ({ t, v: townValue(layer, t.geoid) }))
    .sort((x, y) => (y.v ?? -Infinity) - (x.v ?? -Infinity));
  const scale = buildScale(layer, allValues(layer, "town"));
  const vals = rows.map((r) => r.v).filter((v) => v != null);
  const lo = Math.min(0, ...vals), hi = Math.max(...vals);
  const period = yearApplies(layer) ? acsPeriod(years[state.year]) : "";
  el.innerHTML = `
    <h2>Middlesex County</h2>
    <div class="kicker">${layer.label}${period ? " · ACS " + period : ""}</div>
    <p class="note">${layer.note || ""}</p>
    ${layer.key === "demand_index" ? exploreBlock() : ""}
    <h3>${layer.key === "zoning_housing" ? "Share of land zoned for apartments or mixed use" : layer.key === "zoning_redev" ? "Share of land in redevelopment / rehabilitation areas" : "Towns ranked"}</h3>
    <ol class="rank">${rows.map((r) => `
      <li data-town="${r.t.geoid}" tabindex="0">
        <div><div class="nm">${short(r.t.name)}${r.t.near_transit ? ' <span class="pill">rail</span>' : ""}</div>
        <div class="bar"><i style="width:${r.v == null ? 0 : Math.max(2, (100 * (r.v - lo)) / (hi - lo || 1))}%;background:${colorOf(scale, r.v)}"></i></div></div>
        <div class="val">${fmt(r.v, layer.fmt || "pct1")}</div>
      </li>`).join("")}</ol>
    <p class="note">Click a town or station area on the map for detail. Tract view shows finer patterns for Census measures.</p>
    <div class="actions"><button type="button" class="btn" id="csvPanel">Download CSV</button><button type="button" class="btn" id="copyLink">Copy link</button></div>`;
  el.querySelector("#csvPanel").onclick = () => $("#csvBtn").click();
  if (ARTIFACT) el.querySelector(".actions").hidden = true;
  el.querySelector("#copyLink").onclick = copyLink;
  el.querySelectorAll(".rank li").forEach((li) => {
    const go = () => { state.town = li.dataset.town; state.station = null; state.tract = null; refresh(); };
    li.addEventListener("click", go);
    li.addEventListener("keydown", (e) => e.key === "Enter" && go());
  });
  wireExplore(el);
}

function colorOf(scale, v) {
  if (!scale || v == null) return "var(--grid)";
  let i = 0; while (i < scale.breaks.length && v >= scale.breaks[i]) i++;
  const cols = scale.type === "seq" ? scale.colors.slice(0, scale.breaks.length + 1) : scale.colors;
  return cols[Math.min(i, cols.length - 1)];
}
const short = (n) => n.replace(/ (township|borough|city)$/, "");

function exploreBlock() {
  const comps = D.config.components;
  const w = state.weights || Object.fromEntries(comps.map((c) => [c.key, c.weight]));
  return `
    <h3>Explore the weights</h3>
    ${customIndex ? `<div class="banner">Custom weights — this is not the official index.</div>` : `<p class="note">Official weights shown. Move a slider to test other assumptions.</p>`}
    <div class="weights">${comps.map((c) => `
      <label>${c.label}<output>${Math.round(w[c.key] * 100)}%</output>
        <input type="range" min="0" max="0.5" step="0.05" value="${w[c.key]}" data-w="${c.key}"></label>`).join("")}
    </div>
    ${customIndex ? `<button type="button" class="btn" id="resetW">Reset to official weights</button>` : ""}`;
}
function wireExplore(el) {
  el.querySelectorAll("[data-w]").forEach((inp) => inp.addEventListener("change", () => {
    state.weights = Object.fromEntries([...el.querySelectorAll("[data-w]")].map((i) => [i.dataset.w, +i.value]));
    customIndex = computeIndex(T.towns, D.config, state.weights);
    refresh();
  }));
  el.querySelector("#resetW")?.addEventListener("click", () => { state.weights = null; customIndex = null; refresh(); });
}

function townPanel(el, t) {
  const layer = layerByKey[state.a];
  const v = townValue(layer, t.geoid);
  const split = T.transit_split[t.geoid];
  const period = yearApplies(layer) ? `ACS ${acsPeriod(years[state.year])}`
    : layer.key.startsWith("asking") ? `Zillow, ${T.zori_month}`
    : layer.src === "listings" ? `RentCast listings, ${T.listings?.as_of}`
    : layer.key === "demand_index" ? `ACS ${acsPeriod(T.acs_year)} + Zillow ${T.zori_month}` : `ACS ${acsPeriod(T.acs_year)}`;
  const isIndex = layer.key === "demand_index";
  const noHero = isIndex || layer.kind === "zoning";
  el.innerHTML = `
    <button class="back" type="button">← All towns</button>
    <h2>${t.name}</h2>
    <div class="kicker">${fmt(t.pop, "int")} residents · ${fmt(t.renter_hh, "int")} renter households (${fmt(t.renter_share, "pct1")})</div>
    ${noHero ? "" : `<div class="hero"><span class="num">${fmt(v, layer.fmt)}</span><span class="lbl">${layer.label}<br><span class="m">${period}</span></span></div>`}
    ${t.student_market ? `<div class="warn">Rutgers student housing shapes this market; vacancy and rent swing with the academic calendar.</div>` : ""}
    ${["vacancy_gap", "rental_vacancy"].includes(layer.key) && t.vacancy_reliability === "low" ? `<div class="warn">Small survey sample: treat this town's vacancy rate as a rough signal.</div>` : ""}
    <div id="trend"></div>
    <h3>Demand Pressure Index</h3>
    <div class="hero" style="margin-top:0"><span class="num"${isIndex ? "" : ' style="font-size:26px"'}>${fmt(customIndex?.[t.geoid] ?? t.demand_index, "idx")}</span>
      <span class="lbl">50 = county-typical${customIndex ? " · custom weights" : ""}<br><span class="m">Confidence ${Math.round(t.index_confidence * 100)}% (sample size)${isIndex ? " · " + period : ""}</span></span></div>
    <table class="cmp"><tbody>
      ${D.config.components.map((c) => `<tr><td>${c.label}</td><td>${fmt(t[c.key], layerByKey[c.key]?.fmt || "pct1")}</td></tr>`).join("")}
    </tbody></table>
    ${zoningBlock(t)}
    ${listingsBlock(t)}
    ${split ? nearTransitTable(split) : `<h3>Near transit</h3><p class="note">No NJ Transit rail station within a half-mile walk of this town.</p>`}
    <div class="actions">
      ${ARTIFACT ? "" : `<a class="btn primary" href="factsheet.html#town=${t.geoid}" target="_blank" rel="noopener">Fact sheet (PDF)</a>`}
      <button type="button" class="btn" id="copyLink">Copy link</button>
    </div>`;
  el.querySelector(".back").onclick = () => { state.town = null; refresh(); };
  el.querySelector("#copyLink").onclick = copyLink;
  drawTrend(el.querySelector("#trend"), layer, t);
}

function zoningBars(h) {
  const cats = ZONING_VIEWS.zoning_housing.cats.filter(([k]) => (h[k] || 0) >= 0.5);
  return `<div class="zbar">${cats.map(([k, label, light, darkc]) => `<i style="width:${h[k]}%;background:${isDark() ? darkc : light}" title="${label} ${h[k]}%"></i>`).join("")}</div>
    <table class="cmp"><tbody>${cats.map(([k, label, light, darkc]) => `<tr><td><span class="sw" style="background:${isDark() ? darkc : light}"></span>${label}</td><td>${fmt(h[k], "pct1")}</td></tr>`).join("")}</tbody></table>`;
}

function zoningBlock(t) {
  const z = D.zoningMeta?.towns?.[t.name];
  if (!z) return "";
  return `<h3>Zoning (share of land)</h3>
    ${zoningBars(z.housing)}
    <p class="note">${z.redevelopment ? `${fmt(z.redevelopment, "pct1")} of zoned land is in redevelopment or rehabilitation areas. ` : ""}County zoning layer last updated for this town ${z.county_layer_updated || "—"}.
    ${z.pdf ? `<a href="${z.pdf}" target="_blank" rel="noopener">Official zoning map</a> (the legal reference; may be newer).` : "No official zoning map link provided yet."}</p>
    ${(z.housing.unspecified || 0) > 20 ? `<div class="warn">${fmt(z.housing.unspecified, "pct1")} of this town is zoned "Residential" without a stated housing type. The zoning ordinance decides whether apartments are allowed.</div>` : ""}`;
}

function listingsBlock(t) {
  if (!T.listings) return "";
  const beds = t.asking_by_bed || {};
  const order = ["studio", "1", "2", "3+"].filter((k) => beds[k] != null);
  return `<h3>Live listings · ${T.listings.as_of}</h3>
    <table class="cmp"><tbody>
      <tr><td>Rentals advertised now</td><td>${fmt(t.listings_active, "int")}</td></tr>
      <tr><td>Advertised vacancy</td><td>${fmt(t.listing_vacancy, "pct2")}</td></tr>
      <tr><td>Median days listed</td><td>${fmt(t.days_on_market, "days")}</td></tr>
      ${order.map((k) => `<tr><td>Median asking, ${k === "studio" ? "studio" : k + " bed"}</td><td>${fmt(beds[k], "usd")}</td></tr>`).join("")}
    </tbody></table>
    ${t.listings_active < 15 ? `<p class="note">Few listings: medians can swing week to week.</p>` : ""}`;
}

function nearTransitTable(s) {
  const rows = [
    ["Renter share of households", "renter_share", "pct1"],
    ["Rental vacancy", "rental_vacancy", "pct1"],
    ["Commute by transit", "transit_share", "pct1"],
    ["Rent-burdened (30%+)", "rent_burden", "pct1"],
    ["Adults 18–34 with parents", "ya_at_home_share", "pct1"],
    ["Median gross rent", "median_rent", "usd"],
  ];
  const ls = T.listings?.transit_split?.[state.town];
  const lrows = ls ? `
    <tr><td>Live listings</td><td>${fmt(ls.near.active_listings, "int")}</td><td>${fmt(ls.rest.active_listings, "int")}</td></tr>
    <tr><td>Median asking rent (listings)</td><td>${fmt(ls.near.median_asking, "usd")}</td><td>${fmt(ls.rest.median_asking, "usd")}</td></tr>
    <tr><td>Median days listed</td><td>${fmt(ls.near.median_dom_active, "days")}</td><td>${fmt(ls.rest.median_dom_active, "days")}</td></tr>` : "";
  return `<h3>Near rail vs. rest of town</h3>
    <p class="note">${s.near_share_of_renters}% of the town's renters live on ${s.near_share_of_land}% of its land within a half-mile walk of a station.</p>
    <table class="cmp"><thead><tr><th></th><th>Near rail</th><th>Rest</th></tr></thead><tbody>
    ${rows.map(([l, k, f]) => `<tr><td>${l}</td><td>${fmt(s.near[k], f)}</td><td>${fmt(s.rest[k], f)}</td></tr>`).join("")}
    ${lrows}
    </tbody></table>
    <p class="note">Modeled: Census block-group estimates allocated to blocks by housing units and population. Young-adult figures are tract-based.</p>`;
}

function tractPanel(el, geoid) {
  const t = D.tracts.tracts[geoid];
  const town = T.towns[D.tractTowns[geoid]];
  const rows = LAYERS.filter((l) => l.geo?.includes("tract"));
  el.innerHTML = `
    <button class="back" type="button">← All towns</button>
    <h2>Census tract ${geoid.slice(5, 9).replace(/^0+/, "")}${geoid.slice(9) !== "00" ? "." + geoid.slice(9) : ""}</h2>
    <div class="kicker">${town ? `Mostly in <a href="#" id="toTown">${town.name}</a> · ` : ""}${fmt(t.pop, "int")} residents · ${fmt(t.renter_hh, "int")} renter households</div>
    <table class="cmp" style="margin-top:12px"><thead><tr><th></th><th>Tract</th><th>${town ? short(town.name) : "Town"}</th></tr></thead><tbody>
      ${rows.map((l) => `<tr><td>${l.label}</td><td>${fmt(t[l.key], l.fmt)}</td><td>${town ? fmt(town[l.key], l.fmt) : "—"}</td></tr>`).join("")}
    </tbody></table>
    ${t.vacancy_reliability === "low" ? `<div class="warn">Tract vacancy counts come from a small survey sample; use them to spot patterns, not exact rates.</div>` : ""}
    <p class="note">ACS ${acsPeriod(D.tracts.latest_year)} 5-year estimates.</p>`;
  el.querySelector(".back").onclick = () => { state.tract = null; refresh(); };
  el.querySelector("#toTown")?.addEventListener("click", (e) => { e.preventDefault(); state.tract = null; state.town = town.geoid; refresh(); });
}

function stationPanel(el, p) {
  if (!p) { state.station = null; return renderPanel(); }
  const lines = typeof p.lines === "string" ? JSON.parse(p.lines) : p.lines;
  el.innerHTML = `
    <button class="back" type="button">← All towns</button>
    <h2>${p.station} station area</h2>
    <div class="kicker">${lines.join(" · ")} · ${p.town} · ${fmt(p.acres, "int")} acres within a half-mile walk</div>
    <table class="cmp" style="margin-top:12px"><tbody>
      <tr><td>Residents</td><td>${fmt(p.pop, "int")}</td></tr>
      <tr><td>Renter households</td><td>${fmt(p.renter_hh, "int")}</td></tr>
      <tr><td>Renter share</td><td>${fmt(p.renter_share, "pct1")}</td></tr>
      <tr><td>Rental vacancy</td><td>${fmt(p.rental_vacancy, "pct1")}</td></tr>
      <tr><td>Commute by transit</td><td>${fmt(p.transit_share, "pct1")}</td></tr>
      <tr><td>Rent-burdened (30%+)</td><td>${fmt(p.rent_burden, "pct1")}</td></tr>
      <tr><td>Median gross rent (approx.)</td><td>${fmt(p.median_rent, "usd")}</td></tr>
      <tr><td>Adults 18–34 with parents</td><td>${fmt(p.ya_at_home_share, "pct1")} (~${fmt(p.ya_at_home, "int")})</td></tr>
      <tr><td>Housing units (2020 Census)</td><td>${fmt(p.housing_units_2020, "int")}</td></tr>
      ${(() => { const l = T.listings?.stations?.[p.station]; return l ? `
      <tr><td>Live rental listings</td><td>${fmt(l.active_listings, "int")}</td></tr>
      <tr><td>Median asking rent (listings)</td><td>${fmt(l.median_asking, "usd")}</td></tr>
      <tr><td>Median days listed</td><td>${fmt(l.median_dom_active, "days")}</td></tr>` : ""; })()}
    </tbody></table>
    ${(() => { const z = D.zoningMeta?.stations?.[p.station]; return z ? `<h3>Zoning within the walkshed</h3>${zoningBars(z.housing)}
      <p class="note">${fmt(z.redevelopment, "pct1")} of the walkshed is in redevelopment or rehabilitation areas.</p>` : ""; })()}
    ${p.renter_hh < 50 ? `<div class="warn">Few homes inside this walkshed. Land near the station is mostly non-residential, which makes it a candidate for transit-oriented housing.</div>` : ""}
    <p class="note">Walkshed follows streets and paths (OpenStreetMap). Figures are modeled from Census block groups; see Methodology.</p>
    <div class="actions"><button type="button" class="btn" id="copyLink">Copy link</button></div>`;
  el.querySelector(".back").onclick = () => { state.station = null; refresh(); };
  el.querySelector("#copyLink").onclick = copyLink;
}

function drawTrend(el, layer, t) {
  if (layer.key === "asking_rent" || layer.key === "asking_rent_yoy") {
    const z = T.zori_series[t.name];
    if (!z) { el.innerHTML = `<p class="note">Zillow does not publish an asking-rent series for this town.</p>`; return; }
    const [y0, m0] = z.start.split("-").map(Number);
    const labels = z.series.map((_, i) => { const d = new Date(y0, m0 - 1 + i); return `${d.toLocaleString("en", { month: "short" })} ${String(d.getFullYear()).slice(2)}`; });
    el.innerHTML = `<h3>Asking rent, monthly (${z.source})</h3><div></div>`;
    lineChart(el.lastElementChild, { labels, values: z.series, kind: "usd" });
    return;
  }
  if (!layer.trend) { el.innerHTML = ""; return; }
  const vals = years.map((_, i) => townValue(layer, t.geoid, i));
  el.innerHTML = `<h3>Trend, ACS 5-year periods</h3><div></div>`;
  lineChart(el.lastElementChild, {
    labels: years.map((y) => acsPeriod(y)), values: vals, kind: layer.fmt,
    ref: layer.key === "rental_vacancy" ? nat : layer.key === "vacancy_gap" ? 0 : null,
    refLabel: layer.key === "rental_vacancy" ? "balanced (5%)" : layer.key === "vacancy_gap" ? "balanced" : "",
  });
}

async function copyLink() {
  if (ARTIFACT) return;
  try { await navigator.clipboard.writeText(location.href); this.textContent = "Link copied"; }
  catch { prompt("Copy this link:", location.href); }
}

// ---- controls ----
function fillSelect(sel, value) {
  sel.innerHTML = GROUPS.map((g) => `<optgroup label="${g.label}">${LAYERS.filter((l) => l.group === g.id).map((l) =>
    `<option value="${l.key}" ${l.pending ? "disabled" : ""}>${l.label}${l.pending ? ` — ${l.pending}` : ""}</option>`).join("")}</optgroup>`).join("");
  sel.value = value;
}
fillSelect($("#layerA"), state.a);
fillSelect($("#layerB"), state.b);
$("#layerA").onchange = (e) => { state.a = e.target.value; refresh(); };
$("#layerB").onchange = (e) => { state.b = e.target.value; refresh(); };
document.querySelectorAll(".seg button").forEach((b) => b.onclick = () => { state.geo = b.dataset.geo; refresh(); });
$("#year").max = years.length - 1;
$("#year").oninput = (e) => { state.year = +e.target.value; refresh(); };
$("#showStations").onchange = (e) => { state.stations = e.target.checked; refresh(); };
$("#showListings").onchange = (e) => { state.listings = e.target.checked; refresh(); };
$("#compareBtn").onclick = () => { state.cmp = !state.cmp; refresh(); };
if (ARTIFACT) $("#csvBtn").hidden = true;
$("#csvBtn").onclick = () => download("middlesex-rental-demand-towns.csv", townsCsv(T, customIndex));

function syncControls() {
  const layer = layerByKey[state.a];
  $("#layerA").value = state.a; $("#layerB").value = state.b;
  document.querySelectorAll(".seg button").forEach((b) => {
    b.setAttribute("aria-checked", String(b.dataset.geo === state.geo));
    b.disabled = b.dataset.geo === "tract" && !layer.geo.includes("tract");
  });
  const yr = yearApplies(layer);
  $("#yearCtl").classList.toggle("disabled", !yr);
  $("#year").disabled = !yr;
  $("#year").value = yr ? state.year : years.length - 1;
  $("#yearOut").textContent = acsPeriod(years[yr ? state.year : years.length - 1]);
  $("#showStations").checked = state.stations;
  $("#showListings").checked = state.listings;
  $("#compareBtn").setAttribute("aria-pressed", String(state.cmp));
  $("#ctlB").hidden = !state.cmp;
  $("#wrapB").hidden = !state.cmp;
  $("#maps").classList.toggle("compare", state.cmp);
}

// ---- guide (side panel explaining the overlay, glossary, sources) ----
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } },
};
const guide = { open: (store.get("guideOpen") ?? String(window.innerWidth > 1180)) === "true", tab: "overlay" };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function sourceItem(id) {
  const s = SOURCES[id];
  const name = s.url ? `<a href="${s.url}" target="_blank" rel="noopener">${esc(s.name)}</a>` : esc(s.name);
  return `<li><strong>${name}</strong><span>${esc(s.by)}</span><span class="m">${esc(s.detail)}</span></li>`;
}

function readColors(layer) {
  const g = GUIDE[layer.key];
  if (layer.kind === "zoning") {
    const view = ZONING_VIEWS[layer.key];
    return `<ul class="cats">${view.cats.map(([k, label, light, darkc]) =>
      `<li><span class="sw" style="background:${isDark() ? darkc : light}"></span><div><strong>${esc(label)}</strong><span>${esc(g.cats?.[k] || "")}</span></div></li>`).join("")}</ul>`;
  }
  const colors = layer.scale === "div" ? ["#184f95", "#3987e5", "#9ec5f4", "#f0efec", "#f4b0a6", "#e66767", "#b8302f"]
    : ["#cde2fb", "#9ec5f4", "#6da7ec", "#3987e5", "#256abf", "#184f95", "#0d366b"];
  const ends = layer.scale === "div" ? ["Less pressure", "Balanced / typical", "More pressure"]
    : layer.reverse ? ["Higher", "", "Lower (tighter)"] : ["Lower", "", "Higher"];
  return `<div class="ramp">${(layer.reverse ? [...colors].reverse() : colors).map((c) => `<i style="background:${c}"></i>`).join("")}</div>
    <div class="ramp-ends">${ends.map((e) => `<span>${e}</span>`).join("")}</div>
    <p>${esc(g.read)}</p>`;
}

function overlayGuide(layer, heading) {
  const g = GUIDE[layer.key];
  if (!g) return "";
  const group = GROUPS.find((x) => x.id === layer.group)?.label;
  return `<section class="g-layer">
    ${heading ? `<p class="g-eyebrow">${heading}</p>` : ""}
    <h2>${esc(layer.label)}</h2><span class="pill">${esc(group)}</span>
    <h3>What it shows</h3><p>${esc(g.what)}</p>
    <h3>How to read the colors</h3>${readColors(layer)}
    <h3>Why it matters for rental demand</h3><p>${esc(g.why)}</p>
    <h3>Watch out for</h3><p>${esc(g.watch)}</p>
    <h3>Try this</h3><p>${esc(g.try)}</p>
    <h3>Sources</h3><ul class="src">${g.sources.map(sourceItem).join("")}</ul>
  </section>`;
}

function renderGuide() {
  const el = $("#guide");
  el.hidden = !guide.open;
  $("#layout").classList.toggle("guide-open", guide.open);
  $("#guideBtn").setAttribute("aria-pressed", String(guide.open));
  if (!guide.open) return;
  const tabs = [["overlay", "This overlay"], ["glossary", "Glossary"], ["sources", "Sources"]];
  let body;
  if (guide.tab === "glossary") {
    body = `<dl class="gloss">${GLOSSARY.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join("")}</dl>`;
  } else if (guide.tab === "sources") {
    body = SOURCE_GROUPS.map(([title, ids]) => `<h3>${title}</h3><ul class="src">${ids.map(sourceItem).join("")}</ul>`).join("")
      + `<p class="m">Official zoning map links for each town are in the town panel. Full formulas: <a href="methodology.html" target="_blank" rel="noopener">Methodology</a>.</p>`;
  } else {
    body = overlayGuide(layerByKey[state.a], state.cmp ? "Left map" : "")
      + (state.cmp ? overlayGuide(layerByKey[state.b], "Right map") : "");
  }
  el.innerHTML = `<div class="g-head">
      <div class="g-tabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${guide.tab === k}">${l}</button>`).join("")}</div>
      <button type="button" class="g-close" aria-label="Close guide">×</button>
    </div><div class="g-body">${body}</div>`;
  el.querySelectorAll("[data-tab]").forEach((b) => b.onclick = () => { guide.tab = b.dataset.tab; renderGuide(); el.querySelector(".g-body").scrollTop = 0; });
  el.querySelector(".g-close").onclick = () => setGuide(false);
}

function setGuide(open) {
  guide.open = open;
  store.set("guideOpen", String(open));
  renderGuide();
  requestAnimationFrame(() => Object.values(maps).forEach((m) => m.resize()));
}
$("#guideBtn").onclick = () => setGuide(!guide.open);

function refresh() {
  syncControls();
  if (state.cmp && !maps.b) {
    maps.b = makeMap("mapB", "b");
    maps.b.once("load", () => maps.b.jumpTo({ center: maps.a.getCenter(), zoom: maps.a.getZoom() }));
  }
  requestAnimationFrame(() => { Object.values(maps).forEach((m) => m.resize()); });
  paint(maps.a, "a");
  if (state.cmp) paint(maps.b, "b");
  renderPanel();
  renderGuide();
  writeHash();
}

// MapLibre needs a laid-out container; wait until the map pane has a real size.
await new Promise((resolve) => {
  const el = $("#mapA");
  if (el.clientWidth && el.clientHeight) return resolve();
  const ro = new ResizeObserver(() => { if (el.clientWidth && el.clientHeight) { ro.disconnect(); resolve(); } });
  ro.observe(el);
});
maps.a = makeMap("mapA", "a");
refresh();
// Follow pasted/edited share links without a reload.
window.addEventListener("hashchange", () => {
  Object.assign(state, { town: null, tract: null, station: null, cmp: false, geo: "town", year: years.length - 1, stations: true }, readHash());
  refresh();
});
window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => location.reload());
