#!/usr/bin/env node
// Re-tone captured Quotient app mockups onto the 2026 brand, the way the app
// itself was re-toned (quotientai/quotient packages/core/design-tokens/colors.js):
// every cool gray becomes the warm neutral of the SAME luminance (brown over
// paper for text, ink over paper for fills and borders), the old indigo/blue
// accent becomes the brand-blue ramp at the same luminance, and status red and
// green take the brand red and green. Saturated colors of other hues (third
// party logos: LinkedIn, Slack, Google...) are left alone.
//
// Usage: node scripts/rebrand-colors.mjs <file.component.html>...   (rewrites in place)
// Re-run it on any new capture of the Quotient app before it joins the library.
import fs from "node:fs";

const hex = (h) => { h = h.replace("#", ""); if (h.length === 3) h = h.split("").map((c) => c + c).join(""); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
const PAPER = hex("#FDFBF8"), BROWN = hex("#31231D"), INK = hex("#2E2A28"), NIGHT = hex("#100C0A");
const BLUE = hex("#445BD1"), GREEN = hex("#10762D"), RED = hex("#BE372A");

const toHex = (c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const mix = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
function hsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60; if (h < 0) h += 360;
  return [h, s, l];
}
// The blend of `ink` over `ground` whose luminance matches `target`.
function matchLum(ground, ink, target) {
  let lo = 0, hi = 1;
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (lum(mix(ground, ink, m)) > target) lo = m; else hi = m; }
  return mix(ground, ink, (lo + hi) / 2);
}
// A brand hue at a luminance: lighter than the hue mixes toward paper, darker toward night.
// The mid-tones -- the accent itself: a chart's bars, a link, a selected tab -- ARE the
// brand color (the app's blue-500 and chart-1 are brand blue exactly); only tints
// (L > 0.45) and deep shades (L < 0.05) keep their luminance.
function ramp(base, target) {
  if (target >= 0.05 && target <= 0.45) return base;
  return target >= lum(base) ? matchLum(PAPER, base, target) : matchLum(base, NIGHT, target);
}

// Other companies' own brand colours stay exact, even when they fall in a hue
// range the re-tone moves (LinkedIn's blue sits next to the old indigo).
const KEEP = new Set(["#0A66C2", "#0077B5", "#1DA1F2", "#4285F4", "#36C5F0", "#2EB67D", "#ECB22E", "#E01E5A", "#FF7A59", "#00A1E0"]);

export function retone(rgb) {
  if (KEEP.has(toHex(rgb))) return rgb;
  const [h, s, l] = hsl(rgb);
  const L = lum(rgb);
  if (L >= 0.985) return rgb;                        // white stays white (cards, inputs)
  // A neutral: low saturation, or low CHROMA -- a near-white tint like the old
  // #eff0f6 reads 28% "saturated" in HSL but is a gray to the eye.
  const chroma = (Math.max(...rgb) - Math.min(...rgb)) / 255;
  if (s < 0.14 || chroma < 0.06 || l < 0.08) {
    if (L <= lum(BROWN)) return BROWN;               // text darker than brown is brown
    return L < 0.3 ? matchLum(PAPER, BROWN, L) : matchLum(PAPER, INK, L);
  }
  if (s >= 0.3 && h >= 205 && h <= 275) return ramp(BLUE, L);   // the old indigo / blue accent
  if (s >= 0.45 && (h >= 352 || h <= 8)) return ramp(RED, L);    // status red
  if (s >= 0.25 && h >= 95 && h <= 160) return ramp(GREEN, L);   // status green
  return rgb;                                         // anything else: a third party's own color
}

const same = (a, b) => a.every((v, i) => v === b[i]);

export function rebrandSource(src) {
  // rgb()/rgba() first: shadows and overlays keep their alpha; pure black/gray tints warm to ink.
  src = src.replace(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)/g, (m, r, g, b, a) => {
    const c = [+r, +g, +b];
    // Fully transparent is not a colour: scripts compare computed styles against
    // 'rgba(0, 0, 0, 0)', and rewriting it breaks the check.
    if (a !== undefined && +a === 0) return m;
    if (a !== undefined && +a < 0.5 && hsl(c)[1] < 0.35) return `rgba(${INK.join(", ")}, ${a})`;
    const n = retone(c);
    if (same(n, c)) return m;
    return a === undefined ? `rgb(${n.join(", ")})` : `rgba(${n.join(", ")}, ${a})`;
  });
  // Hex colors (not inside data: URIs or ids: only #rgb/#rrggbb/#rrggbbaa at a word edge).
  src = src.replace(/#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_-])/g, (m, h) => {
    const alpha = h.length === 8 ? h.slice(6) : "";
    const c = hex(h.slice(0, h.length === 8 ? 6 : h.length));
    const n = retone(c);
    return same(n, c) ? m : toHex(n) + alpha.toUpperCase();
  });
  return src;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const f of process.argv.slice(2)) {
    const before = fs.readFileSync(f, "utf-8");
    const after = rebrandSource(before);
    if (after !== before) fs.writeFileSync(f, after);
    console.log(`${f}: ${after === before ? "unchanged" : "re-toned"}`);
  }
}
