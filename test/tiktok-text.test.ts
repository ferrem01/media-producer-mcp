import { describe, it, expect } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { assembleScene } from "../src/core/scene-assembler.js";

// tiktok-text: the creator app's text box. Each line its own box, sized to
// fill the placed box without spilling, popping on its cue, held to the cut.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(__dirname, "../src/components/captions/tiktok-text.component.html");

describe("tiktok-text", () => {
  it("fits a long line inside its box, pops each line on its cue and holds to the cut", async () => {
    const html = await assembleScene({
      scene: { id: "s", label: "s", duration_seconds: 3, background: "#fcefe0",
        components: [{ id: "cap", type: "tiktok-text", position: { x: "4%", y: "60%", width: "92%", height: "14%" },
          data: { lines: [{ text: "The inbound marketing platform", at: 0.5 }, { text: "*your agent runs.*", at: 1.0 }], style: "classic" } }] } as any,
      components: [{ type: "tiktok-text", source: await fs.readFile(SRC, "utf-8") }],
      brandKit: { colors: { background: "#fcefe0", text: "#17171c", primary: "#e2784e" }, fonts: [] } as any,
      canvas: { width: 1080, height: 1920 } as any,
      gsapDir: path.resolve(__dirname, "../vendor/gsap"),
    } as any);
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "tkt-"));
    const file = path.join(dir, "scene.html");
    await fs.writeFile(file, html);
    const browser = await chromium.launch({ executablePath: process.env.MP_CHROMIUM_PATH || undefined });
    try {
      const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
      await page.route(/^https?:/, (r) => r.abort());
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(`file://${file}`);
      await page.waitForFunction(() => (window as any).__MP_READY === true, undefined, { timeout: 30000 });
      const at = (t: number) => page.evaluate((tt) => {
        (window as any).__MP_TIMELINE.time(tt);
        const box = document.querySelector('[data-cid="cap"]')!.getBoundingClientRect();
        return [...document.querySelectorAll(".tkt-line")].map((l) => {
          const r = l.getBoundingClientRect();
          return { vis: getComputedStyle(l).visibility !== "hidden" && Number(getComputedStyle(l).opacity) > 0.5,
            inside: r.left >= box.left - 1 && r.right <= box.right + 1 && (l as HTMLElement).scrollWidth <= (l as HTMLElement).clientWidth + 1,
            bg: getComputedStyle(l).backgroundColor };
        });
      }, t);
      expect((await at(0.3)).map((l) => l.vis)).toEqual([false, false]);
      expect((await at(0.8)).map((l) => l.vis)).toEqual([true, false]);
      const end = await at(2.95);
      expect(end.map((l) => l.vis)).toEqual([true, true]);
      expect(end.every((l) => l.inside)).toBe(true);
      expect(end[0].bg).toBe("rgb(255, 255, 255)");
      expect(errors).toEqual([]);
    } finally {
      await browser.close();
      await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
    }
  }, 60000);
});
