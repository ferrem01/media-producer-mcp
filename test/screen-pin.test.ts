import { describe, it, expect } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { assembleScene, buildPositionStyle } from "../src/core/scene-assembler.js";
import { pinBox, pinTransformAt, readPin, placeComponentHtml } from "../src/core/screen-pin.js";

// The screen pin: a component laid out at a real screen's size and mapped
// onto four points of the frame (a laptop's screen in a photo), with an
// optional handheld sway shared by the photo and its screen.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const src = (p: string) => fs.readFile(path.resolve(__dirname, "../src/components", p), "utf-8");
const CANVAS = { width: 1080, height: 1920 };
const SCREEN: Array<[number, number]> = [[4.25, 32.33], [79.91, 30.39], [87.69, 58.33], [13.25, 66.08]];

/** Apply a CSS matrix3d to a point of the layout box. */
function project(transform: string, x: number, y: number): [number, number] {
  const m = transform.slice("matrix3d(".length, -1).split(",").map(Number);
  const w = m[3] * x + m[7] * y + m[15];
  return [(m[0] * x + m[4] * y + m[12]) / w, (m[1] * x + m[5] * y + m[13]) / w];
}
const px = (c: [number, number]) => [c[0] / 100 * CANVAS.width, c[1] / 100 * CANVAS.height];

describe("screen pin math", () => {
  it("lands the layout box's corners on the four frame points", () => {
    const pin = { corners: SCREEN, width: 1024, aspect: 1.6 };
    const b = pinBox(pin, CANVAS);
    expect([b.w, b.h]).toEqual([1024, 640]);
    const got = [[0, 0], [b.w, 0], [b.w, b.h], [0, b.h]].map(([x, y]) => project(b.transform, x, y));
    got.forEach((p, i) => { const want = px(SCREEN[i]); expect(p[0]).toBeCloseTo(want[0], 1); expect(p[1]).toBeCloseTo(want[1], 1); });
  });

  it("a region is that part of the screen, in perspective, at its own layout size", () => {
    const whole = pinBox({ corners: SCREEN, width: 1000, aspect: 1.6 }, CANVAS);
    const part = pinBox({ corners: SCREEN, width: 1000, aspect: 1.6, region: [10, 20, 50, 40] }, CANVAS);
    expect([part.w, part.h]).toEqual([500, 250]);
    // The region's top-left is the whole screen's point (100, 125).
    const a = project(part.transform, 0, 0), b = project(whole.transform, 100, 125);
    expect(a[0]).toBeCloseTo(b[0], 1); expect(a[1]).toBeCloseTo(b[1], 1);
    const c = project(part.transform, 500, 250), d = project(whole.transform, 600, 375);
    expect(c[0]).toBeCloseTo(d[0], 1); expect(c[1]).toBeCloseTo(d[1], 1);
  });

  it("handheld sways with time, and the photo and its screen sway as one", () => {
    const screen = { corners: SCREEN, width: 1024, aspect: 1.6, handheld: 0.6 };
    const photo = { corners: [[-10, -10], [110, -10], [110, 110], [-10, 110]] as Array<[number, number]>, width: 1296, aspect: 0.5625, handheld: 0.6 };
    expect(pinTransformAt(screen, CANVAS, 0.5)).not.toBe(pinTransformAt(screen, CANVAS, 2.5));
    expect(pinTransformAt({ ...screen, handheld: 0 }, CANVAS, 0.5)).toBe(pinTransformAt({ ...screen, handheld: 0 }, CANVAS, 2.5));
    // The screen's top-left corner is a point of the photo: wherever the
    // sway carries one, it carries the other.
    for (const t of [0.7, 1.9, 3.3]) {
      const s = project(pinTransformAt(screen, CANVAS, t), 0, 0);
      const [fx, fy] = px(SCREEN[0]);
      const ux = (fx + 0.1 * CANVAS.width) / (1.2 * CANVAS.width) * 1296, uy = (fy + 0.1 * CANVAS.height) / (1.2 * CANVAS.height) * 2304;
      const p = project(pinTransformAt(photo, CANVAS, t), ux, uy);
      expect(p[0]).toBeCloseTo(s[0], 0); expect(p[1]).toBeCloseTo(s[1], 0);
    }
  });

  it("refuses a malformed pin and leaves the component unpinned", () => {
    expect(readPin({ corners: [[0, 0], [1, 0], [1, 1]] })).toBeNull();
    expect(readPin({ corners: SCREEN, region: [0, 0, 0, 10] })).toBeNull();
    const comp = { id: "x", type: "filmed-laptop", position: { x: "10%", y: "10%", width: "50%", height: "20%" }, pin: { corners: [[0, 0]] } } as any;
    expect(buildPositionStyle(comp)).toContain("left:10%");
    expect(placeComponentHtml(comp, "<i></i>", CANVAS)).not.toContain("mp-pin");
  });
});

describe("screen pin in the page", () => {
  it("the component lays out on its screen, lands on the frame points through the camera's overscan, and sways", async () => {
    const comp = { id: "sheen", type: "filmed-laptop", data: { bezel: 0, keyboard: false },
      pin: { corners: SCREEN, width: 1024, aspect: 1.6, handheld: 0.6 }, pose: { rotate_x: 20 } };
    const html = await assembleScene({
      scene: { id: "s", label: "s", duration_seconds: 4, background: "#1a1512", components: [comp] } as any,
      components: [{ type: "filmed-laptop", source: await src("effects/filmed-laptop.component.html") }],
      brandKit: { colors: { background: "#fcefe0", text: "#17171c", primary: "#e2784e" }, fonts: [] } as any,
      canvas: CANVAS as any,
      gsapDir: path.resolve(__dirname, "../vendor/gsap"),
    } as any);
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "pin-"));
    const file = path.join(dir, "scene.html");
    await fs.writeFile(file, html);
    const browser = await chromium.launch({ executablePath: process.env.MP_CHROMIUM_PATH || undefined });
    try {
      const page = await browser.newPage({ viewport: CANVAS });
      await page.route(/^https?:/, (r) => r.abort());
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(`file://${file}`);
      await page.waitForFunction(() => (window as any).__MP_READY === true, undefined, { timeout: 30000 });
      const at = (t: number) => page.evaluate((tt) => {
        (window as any).__MP_TIMELINE.time(tt);
        const pin = document.querySelector('[data-cid="sheen"] .mp-pin') as HTMLElement;
        const corner = (x: number, y: number) => {
          const d = document.createElement("i");
          d.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:0;height:0;`;
          pin.appendChild(d);
          const r = d.getBoundingClientRect(); d.remove();
          return [r.left, r.top];
        };
        // Undo the camera's own drift: measure against the camera box.
        const cam = (document.querySelector(".mp-camera") as HTMLElement).getBoundingClientRect();
        return { tl: corner(0, 0), br: corner(1024, 640), cam: [cam.left, cam.top, cam.width],
          font: getComputedStyle(document.querySelector('[data-cid="sheen"] .fl') as Element).fontSize,
          wrapperTransform: getComputedStyle(document.querySelector('.mp-component[data-cid="sheen"]') as Element).transform };
      }, t);
      const a = await at(0);
      // The component measured the screen (1024 wide), not the frame-wide wrapper.
      expect(parseFloat(a.font)).toBeCloseTo(1024 / 60, 1);
      // A pose is ignored on a pinned component: the wrapper does not tilt.
      expect(a.wrapperTransform === "none" || !/matrix3d/.test(a.wrapperTransform)).toBe(true);
      // At t=0 the camera has not drifted: the corners sit on the frame points.
      const want = pinTransformAt(comp.pin as any, CANVAS, 0);
      const tl = project(want, 0, 0), br = project(want, 1024, 640);
      expect(a.tl[0]).toBeCloseTo(tl[0], 0); expect(a.tl[1]).toBeCloseTo(tl[1], 0);
      expect(a.br[0]).toBeCloseTo(br[0], 0); expect(a.br[1]).toBeCloseTo(br[1], 0);
      // Later the hand has moved the screen.
      const b = await at(2.2);
      expect(Math.hypot(b.tl[0] - a.tl[0], b.tl[1] - a.tl[1])).toBeGreaterThan(2);
      expect(errors).toEqual([]);
    } finally {
      await browser.close();
      await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
    }
  });
});

describe("the add tool's component schema", () => {
  it("keeps pose and pin (zod drops keys it does not list: a pose passed to add vanished)", async () => {
    const { componentSchema } = await import("../src/server.js");
    const parsed = componentSchema.parse({ id: "c", type: "image", data: {}, pose: { rotate_x: 14 },
      pin: { corners: SCREEN, width: 1024, handheld: 0.5, region: [0, 0, 50, 50] } });
    expect(parsed.pose).toEqual({ rotate_x: 14 });
    expect(parsed.pin?.corners).toHaveLength(4);
    expect(parsed.pin?.region).toEqual([0, 0, 50, 50]);
  });
});
