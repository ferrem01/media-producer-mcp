/**
 * THE SCREEN PIN: a component laid out at a real screen's size and mapped
 * onto four points of the frame -- the corners of a laptop or phone screen
 * in a photograph -- with one perspective transform (CSS matrix3d). The
 * photo carries the shape, the lighting and the room; the component is the
 * live interface on its screen (Marc, Dec 16: "make it almost like someone's
 * holding a phone, recording their actual laptop ... a certain shape to it
 * and a certain lighting").
 *
 * HANDHELD: a pinned component can sway the way a phone held in a hand
 * sways. The sway is a function of time alone -- no seed, no state -- so the
 * photo (pinned to the full frame) and the screen pinned inside it move as
 * one object at the same amount, and every capture of a frame is the same.
 *
 * The math lives once, as page source (PIN_RUNTIME): the assembler runs it
 * in Node for the static transform and ships it to the page for the sway.
 */

import { fitBoxFor, wrapInFitBox } from "./fit-box.js";

export interface ComponentPin {
  /** The screen's corners in the frame, percent: top-left, top-right,
   *  bottom-right, bottom-left, each [x, y]. */
  corners: Array<[number, number]>;
  /** The width the component lays out at, px (default 1440: a laptop). */
  width?: number;
  /** The screen's width / height (default 1.6: a 16:10 laptop). */
  aspect?: number;
  /** Handheld sway, 0-1 (0 = a tripod). Give the photo and its screen the
   *  same value so they move together. */
  handheld?: number;
  /** The part of the screen this component fills, percent of the screen:
   *  [x, y, width, height] (default the whole screen). Components cannot
   *  nest, so an app's chrome and the page inside it are two components
   *  pinned to the same corners, the page in the chrome's content well. */
  region?: [number, number, number, number];
}

/** Page source: homography + handheld sway. Plain ES5, no closures over
 *  module state, so the same text runs in Node and in the page. */
export const PIN_RUNTIME = `
function __mpPinMatrix(w, h, q) {
  // The projective map of the rectangle (0,0)-(w,h) onto quad q (TL, TR, BR, BL).
  var x0 = q[0][0], y0 = q[0][1], x1 = q[1][0], y1 = q[1][1], x2 = q[2][0], y2 = q[2][1], x3 = q[3][0], y3 = q[3][1];
  var dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2;
  var sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  var den = dx1 * dy2 - dx2 * dy1;
  var g = den ? (sx * dy2 - dx2 * sy) / den : 0;
  var hh = den ? (dx1 * sy - sx * dy1) / den : 0;
  var a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3, c = x0;
  var d = y1 - y0 + g * y1, e = y3 - y0 + hh * y3, f = y0;
  a /= w; d /= w; g /= w; b /= h; e /= h; hh /= h;
  var m = [a, d, 0, g, b, e, 0, hh, 0, 0, 1, 0, c, f, 0, 1];
  return 'matrix3d(' + m.map(function (v) { return Math.abs(v) < 1e-12 ? 0 : +v.toPrecision(10); }).join(',') + ')';
}
function __mpPinPoint(q, u, v) {
  // The point at (u, v) of the unit square, carried onto quad q in perspective.
  var m = __mpPinMatrix(1, 1, q).slice(9, -1).split(',').map(Number);
  var w = m[3] * u + m[7] * v + 1;
  return [(m[0] * u + m[4] * v + m[12]) / w, (m[1] * u + m[5] * v + m[13]) / w];
}
function __mpHandheld(t, amount, cw, ch) {
  // A phone in a hand: slow drift, a breath, a little tremor. Pixels at 1080 wide.
  var k = amount * cw / 1080, T = 2 * Math.PI;
  return {
    x: k * (10 * Math.sin(T * 0.23 * t + 1.1) + 5 * Math.sin(T * 0.61 * t + 0.3) + 1.6 * Math.sin(T * 1.7 * t + 2.0)),
    y: k * (9 * Math.sin(T * 0.19 * t + 0.4) + 4 * Math.sin(T * 0.53 * t + 2.2) + 1.4 * Math.sin(T * 1.9 * t + 0.9)),
    r: amount * (0.45 * Math.sin(T * 0.17 * t + 0.7) + 0.18 * Math.sin(T * 0.71 * t + 1.9)) * Math.PI / 180,
    s: 1 + amount * 0.012 * Math.sin(T * 0.13 * t + 0.5)
  };
}
function __mpPinQuad(q, sway, cw, ch) {
  // The corners moved by the sway, about the frame's centre.
  if (!sway) return q;
  var cx = cw / 2, cy = ch / 2, co = Math.cos(sway.r), si = Math.sin(sway.r);
  return q.map(function (p) {
    var x = (p[0] - cx) * sway.s, y = (p[1] - cy) * sway.s;
    return [cx + x * co - y * si + sway.x, cy + x * si + y * co + sway.y];
  });
}
`;

const rt = new Function(`${PIN_RUNTIME}; return { matrix: __mpPinMatrix, handheld: __mpHandheld, quad: __mpPinQuad, point: __mpPinPoint };`)() as {
  matrix: (w: number, h: number, q: number[][]) => string;
  handheld: (t: number, amount: number, cw: number, ch: number) => { x: number; y: number; r: number; s: number };
  quad: (q: number[][], sway: unknown, cw: number, ch: number) => number[][];
  point: (q: number[][], u: number, v: number) => number[];
};

/** A usable pin, or null (four finite corners required). */
export function readPin(pin: unknown): ComponentPin | null {
  if (!pin || typeof pin !== "object") return null;
  const c = (pin as ComponentPin).corners;
  if (!Array.isArray(c) || c.length !== 4) return null;
  if (!c.every((p) => Array.isArray(p) && p.length === 2 && p.every((v) => typeof v === "number" && isFinite(v)))) return null;
  const r = (pin as ComponentPin).region;
  if (r !== undefined && !(Array.isArray(r) && r.length === 4 && r.every((v) => typeof v === "number" && isFinite(v)) && r[2] > 0 && r[3] > 0)) return null;
  return pin as ComponentPin;
}

export interface PinBox { w: number; h: number; quad: number[][]; transform: string; handheld: number }

/** The layout box and the transform that lands it on its corners. */
export function pinBox(pin: ComponentPin, canvas: { width: number; height: number }): PinBox {
  const sw = pin.width && pin.width > 0 ? pin.width : 1440;
  const aspect = pin.aspect && pin.aspect > 0 ? pin.aspect : 1.6;
  const screen = pin.corners.map(([x, y]) => [x / 100 * canvas.width, y / 100 * canvas.height]);
  // A region of the screen: its own layout box, its corners carried onto
  // the screen's quad in perspective.
  const [rx, ry, rw, rh] = (pin.region || [0, 0, 100, 100]).map((v) => v / 100);
  const w = Math.round(sw * rw);
  const h = Math.round(sw / aspect * rh);
  const quad = pin.region
    ? [[rx, ry], [rx + rw, ry], [rx + rw, ry + rh], [rx, ry + rh]].map(([u, v]) => rt.point(screen, u, v))
    : screen;
  const handheld = Math.max(0, Math.min(1, Number(pin.handheld) || 0));
  return { w, h, quad, transform: rt.matrix(w, h, quad), handheld };
}

/** The transform at scene time t (the sway applied), for tests and probes. */
export function pinTransformAt(pin: ComponentPin, canvas: { width: number; height: number }, t: number): string {
  const b = pinBox(pin, canvas);
  const sway = b.handheld ? rt.handheld(t, b.handheld, canvas.width, canvas.height) : null;
  return rt.matrix(b.w, b.h, rt.quad(b.quad, sway, canvas.width, canvas.height));
}

/** Wrap a component's bound html in its pinned screen box. The component's
 *  zoom goes on a full-size layer inside, so it lays out on the screen. */
export function wrapPinned(html: string, pin: ComponentPin, canvas: { width: number; height: number }, zoom?: number): string {
  const b = pinBox(pin, canvas);
  const inner = typeof zoom === "number" && zoom > 0 && zoom !== 1
    ? `<div class="mp-pin-zoom" style="position:absolute;left:0;top:0;width:100%;height:100%;zoom:${zoom}">${html}</div>`
    : html;
  const data = JSON.stringify({ w: b.w, h: b.h, q: b.quad, hh: b.handheld }).replace(/'/g, "&#39;");
  return `<div class="mp-pin" data-pin='${data}' style="position:absolute;left:0;top:0;width:${b.w}px;height:${b.h}px;max-width:none;max-height:none;transform-origin:0 0;transform:${b.transform};overflow:hidden;pointer-events:none;">${inner}</div>`;
}

/** Page script for a scene's pins. Lands each screen box on the FRAME's
 *  points: the wrapper's offset from the scene root (the render's camera
 *  box overscans the frame by 20px; the Studio composite does not) is taken
 *  out at boot. Then every handheld pin sways on the scene timeline. `tl`
 *  is the timeline variable (master, or sceneTl in the composite); `root`
 *  scopes the lookup (the composite holds every scene). */
export function pinScript(tl: string, root: string, duration: number, canvas: { width: number; height: number }): string {
  return `
  // ── Screen pins (core/screen-pin.ts) ──
  (function() {
    ${PIN_RUNTIME}
    var ROOT = ${root};
    if (!ROOT) return;
    var CW = ${canvas.width}, CH = ${canvas.height};
    var pins = Array.prototype.slice.call(ROOT.querySelectorAll('.mp-pin[data-pin]')).map(function (el) {
      var d; try { d = JSON.parse(el.getAttribute('data-pin')); } catch (e) { return null; }
      // Layout offsets, not client rects: the camera rig may already be moving.
      var ox = 0, oy = 0, n = el.parentNode;
      while (n && n !== ROOT && n.nodeType === 1) { ox += n.offsetLeft || 0; oy += n.offsetTop || 0; n = n.offsetParent; }
      var q = d.q.map(function (p) { return [p[0] - ox, p[1] - oy]; });
      el.style.transform = __mpPinMatrix(d.w, d.h, q);
      return { el: el, d: d, ox: ox, oy: oy };
    }).filter(function (p) { return p && p.d.hh > 0; });
    if (!pins.length) return;
    var clock = { t: 0 };
    ${tl}.to(clock, { t: ${duration}, duration: ${duration}, ease: 'none', immediateRender: true, onUpdate: function () {
      pins.forEach(function (p) {
        var q = __mpPinQuad(p.d.q, __mpHandheld(clock.t, p.d.hh, CW, CH), CW, CH).map(function (v) { return [v[0] - p.ox, v[1] - p.oy]; });
        p.el.style.transform = __mpPinMatrix(p.d.w, p.d.h, q);
      });
    } }, 0);
  })();`;
}

/** A component's html in its place: in its fit box, and on its screen when
 *  pinned (the fit box measured on the screen's layout size). */
export function placeComponentHtml(
  comp: { type: string; position?: any; data?: Record<string, unknown>; zoom?: number; pin?: unknown },
  html: string,
  canvas: { width: number; height: number },
): string {
  const pin = readPin(comp.pin);
  if (!pin) return wrapInFitBox(html, fitBoxFor(comp as any, canvas));
  const b = pinBox(pin, canvas);
  const fit = fitBoxFor({ ...comp, position: { x: 0, y: 0, width: b.w, height: b.h } } as any, canvas);
  return wrapPinned(wrapInFitBox(html, fit), pin, canvas, comp.zoom);
}

/** Does the scene hold a pinned component? (Only then is the script shipped.) */
export function hasPin(components: Array<{ pin?: unknown }>): boolean {
  return components.some((c) => !!readPin(c.pin));
}
