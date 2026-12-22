// Minimal single-series SVG line chart with crosshair + hover readout.
import { fmt } from "./layers.js";

export function lineChart(el, { labels, values, kind, ref, refLabel }) {
  const pts = values.map((v, i) => ({ v, i, label: labels[i] })).filter((p) => p.v != null);
  if (pts.length < 2) {
    el.innerHTML = `<p class="note">Not enough history to chart.</p>`;
    return;
  }
  const W = 340, H = 170, m = { l: 44, r: 10, t: 10, b: 22 };
  const vs = pts.map((p) => p.v).concat(ref != null ? [ref] : []);
  let lo = Math.min(...vs), hi = Math.max(...vs);
  const pad = (hi - lo) * 0.12 || Math.abs(hi) * 0.1 || 1;
  lo -= pad; hi += pad;
  const x = (i) => m.l + (i / (values.length - 1)) * (W - m.l - m.r);
  const y = (v) => m.t + (1 - (v - lo) / (hi - lo)) * (H - m.t - m.b);
  const ticks = [lo + pad, (lo + hi) / 2, hi - pad];
  const everyN = Math.ceil(labels.length / 5);
  const xTicks = labels.map((l, i) => ({ l, i })).filter((t, k) => k % everyN === 0 || k === labels.length - 1)
    .filter((t, k, arr) => k === arr.length - 1 || arr.at(-1).i - t.i >= everyN * 0.8);

  el.innerHTML = `
    <svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Trend chart">
      ${ticks.map((t) => `<line class="gridline" x1="${m.l}" x2="${W - m.r}" y1="${y(t)}" y2="${y(t)}"/>
        <text x="${m.l - 6}" y="${y(t) + 3}" text-anchor="end">${fmt(t, kind)}</text>`).join("")}
      ${ref != null ? `<line class="ref" x1="${m.l}" x2="${W - m.r}" y1="${y(ref)}" y2="${y(ref)}"/>
        <text x="${W - m.r}" y="${y(ref) - 4}" text-anchor="end">${refLabel || ""}</text>` : ""}
      ${xTicks.map((t) => `<text x="${x(t.i)}" y="${H - 6}" text-anchor="middle">${t.l}</text>`).join("")}
      <path class="line" d="${pts.map((p, k) => `${k ? "L" : "M"}${x(p.i).toFixed(1)},${y(p.v).toFixed(1)}`).join("")}"/>
      <line class="cross" y1="${m.t}" y2="${H - m.b}" visibility="hidden"/>
      <circle class="dot" r="4" visibility="hidden"/>
      <rect x="${m.l}" y="0" width="${W - m.l - m.r}" height="${H}" fill="transparent"/>
    </svg>
    <div class="chart-tip">Latest: ${pts.at(-1).label} · ${fmt(pts.at(-1).v, kind)}</div>`;

  const svg = el.querySelector("svg"), cross = svg.querySelector(".cross"), dot = svg.querySelector(".dot");
  const tip = el.querySelector(".chart-tip");
  const show = (evt) => {
    const r = svg.getBoundingClientRect();
    const sx = ((evt.clientX - r.left) / r.width) * W;
    const p = pts.reduce((a, b) => (Math.abs(x(b.i) - sx) < Math.abs(x(a.i) - sx) ? b : a));
    cross.setAttribute("x1", x(p.i)); cross.setAttribute("x2", x(p.i)); cross.setAttribute("visibility", "visible");
    dot.setAttribute("cx", x(p.i)); dot.setAttribute("cy", y(p.v)); dot.setAttribute("visibility", "visible");
    tip.textContent = `${p.label} · ${fmt(p.v, kind)}`;
  };
  svg.addEventListener("pointermove", show);
  svg.addEventListener("pointerdown", show);
  svg.addEventListener("pointerleave", () => {
    cross.setAttribute("visibility", "hidden"); dot.setAttribute("visibility", "hidden");
    tip.textContent = `Latest: ${pts.at(-1).label} · ${fmt(pts.at(-1).v, kind)}`;
  });
}
