// Loads the published data files and computes the Demand Index (official or custom weights).

const cache = {};
async function get(name) {
  if (!cache[name]) cache[name] = fetch(`data/${name}`).then((r) => r.json());
  return cache[name];
}

export async function loadAll() {
  const [towns, tracts, townGeom, tractGeom, county, stations, areas, config, tractTowns, zoningMeta, listingPts, econ, atlas] = await Promise.all([
    get("towns.json"), get("acs_tracts.json"), get("towns_geom.geojson"), get("tracts_geom.geojson"),
    get("county_geom.geojson"), get("stations.geojson"), get("station_areas.geojson"), get("index_config.json"),
    get("tract_towns.json"), get("zoning_meta.json").catch(() => null), ({ type: "FeatureCollection", features: [] }),
    get("economy.json").catch(() => null), get("atlas_meta.json").catch(() => null),
  ]);
  return { towns, tracts, townGeom, tractGeom, county, stations, areas, config, tractTowns, zoningMeta, listingPts, econ, atlas };
}

// The zoning layer is ~2.5 MB, so it loads only when a zoning overlay is first shown.
export const loadZoning = () => get("zoning.geojson");
// Atlas reference layers load one file each, on first use.
export const loadFeature = (key) => get(`atlas/${key}.geojson`);

// Same formula as pipeline/build.py so explore mode matches the official index at default weights.
export function computeIndex(towns, config, weights) {
  const comps = config.components.map((c) => ({ ...c, weight: weights?.[c.key] ?? c.weight }));
  const list = Object.values(towns);
  const stats = {};
  for (const c of comps) {
    const vals = list.map((t) => t[c.key]).filter((v) => v != null);
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    const sd = Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length) || 1;
    stats[c.key] = { mean, sd };
  }
  const out = {};
  for (const t of list) {
    let total = 0, wsum = 0;
    const shrink = t.renter_hh / (t.renter_hh + config.shrink_k_renters);
    for (const c of comps) {
      const v = t[c.key];
      if (v == null || !c.weight) continue;
      total += c.weight * ((v - stats[c.key].mean) / stats[c.key].sd) * shrink;
      wsum += c.weight;
    }
    const z = wsum ? total / wsum : 0;
    out[t.geoid] = Math.round(Math.max(0, Math.min(100, 50 + 15 * z)) * 10) / 10;
  }
  return out;
}

export function acsPeriod(year) {
  return `${year - 4}–${String(year).slice(2)}`;
}
