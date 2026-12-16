import { describe, it, expect } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { assembleScene, bakeDirectLogoData, isFixedToFrame } from "../src/core/scene-assembler.js";

// The creator-explainer cut: float-card (one card over the person's head,
// swapping on their words) and word-captions (the spoken word lit up).
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const src = (p: string) => fs.readFile(path.resolve(__dirname, "../src/components", p), "utf-8");

async function withScene(components: any[], sources: Array<{ type: string; source: string }>,
  probe: (at: (t: number, fn: string) => Promise<any>) => Promise<void>) {
  const html = await assembleScene({
    scene: { id: "s", label: "s", duration_seconds: 4, background: "#1a1512", components } as any,
    components: sources,
    brandKit: { colors: { background: "#fcefe0", text: "#17171c", primary: "#e2784e" }, fonts: [] } as any,
    canvas: { width: 1080, height: 1920 } as any,
    gsapDir: path.resolve(__dirname, "../vendor/gsap"),
  } as any);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "cex-"));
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
    await probe((t, fn) => page.evaluate(([tt, f]) => {
      (window as any).__MP_TIMELINE.time(tt as number);
      // eslint-disable-next-line no-new-func
      return new Function(f as string)();
    }, [t, fn] as const));
    expect(errors).toEqual([]);
  } finally {
    await browser.close();
    await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}

describe("float-card", () => {
  it("shows one card at a time, swapping on each card's at, inside its box; types and ticks on cue", async () => {
    const comp = { id: "card", type: "float-card", position: { x: "7%", y: "12%", width: "86%", height: "23%" },
      data: { cards: [
        { at: 0.3, kicker: "meanwhile, your peers are", headline: "running marketing\n*with AI*", caps: true },
        { at: 1.5, kicker: "and you're still using it to", headline: "write *drafts*", field: { text: "Write me a post", type_at: 1.7, per_char: 0.05 } },
        { at: 2.8, kicker: "just start with", headline: "*one* job", checklist: [{ text: "Follow up", at: 3.2 }] },
      ] } };
    await withScene([comp], [{ type: "float-card", source: await src("props/float-card.component.html") }], async (at) => {
      const state = `
        const box = document.querySelector('[data-cid="card"]').getBoundingClientRect();
        const cards = [...document.querySelectorAll('.flc-card')];
        return { shown: cards.map((c) => getComputedStyle(c).visibility !== 'hidden' && Number(getComputedStyle(c).opacity) > 0.5),
          inside: cards.every((c) => { const r = c.getBoundingClientRect(); return getComputedStyle(c).visibility === 'hidden' || (r.left >= box.left - 2 && r.right <= box.right + 2 && r.bottom <= box.bottom + 2); }),
          typed: (document.querySelector('.flc-typed') || {}).textContent || '',
          ticked: Number(getComputedStyle(document.querySelector('.flc-box-on')).opacity) > 0.5,
          acc: getComputedStyle(document.querySelector('.flc-acc')).color };`;
      expect((await at(0.1, state)).shown).toEqual([false, false, false]);
      const one = await at(1.0, state);
      expect(one.shown).toEqual([true, false, false]);
      expect(one.inside).toBe(true);
      expect(one.acc).toBe("rgb(226, 120, 78)");
      const two = await at(2.5, state);
      expect(two.shown).toEqual([false, true, false]);
      expect(two.typed).toBe("Write me a post");
      expect((await at(3.0, state)).ticked).toBe(false);
      const three = await at(3.6, state);
      expect(three.shown).toEqual([false, false, true]);
      expect(three.ticked).toBe(true);
    });
  }, 60000);

  it("gets a logo.dev url for each logo named by domain, and is pinned to the frame", () => {
    const d = bakeDirectLogoData({ type: "float-card", data: { cards: [{ at: 0, logos: [{ domain: "claude.ai" }, { src: "/x.png" }] }] } }) as any;
    expect(d.cards[0].logos[0].__url).toMatch(/^https:\/\/img\.logo\.dev\/claude\.ai\?/);
    expect(d.cards[0].logos[1].__url).toBeUndefined();
    expect(isFixedToFrame("float-card")).toBe(true);
    expect(isFixedToFrame("word-captions")).toBe(true);
  });
});

describe("float-card partner equation", () => {
  it("leads with the logos, joined by the mark, then the headline", async () => {
    const comp = { id: "card", type: "float-card", position: { x: "7%", y: "12%", width: "86%", height: "23%" },
      data: { cards: [{ at: 0.1, logos: [{ src: "/a.png", label: "Claude" }, { src: "/b.png", label: "Quotient" }], join: "+", logos_first: true, headline: "= *goated* marketing" }] } };
    await withScene([comp], [{ type: "float-card", source: await src("props/float-card.component.html") }], async (at) => {
      const order = await at(1.0, `
        const card = document.querySelector('.flc-card');
        return { kids: [...card.children].map((k) => k.className), join: [...card.querySelectorAll('.flc-join')].map((j) => j.textContent),
          logosAbove: card.querySelector('.flc-logos').getBoundingClientRect().bottom <= card.querySelector('.flc-head').getBoundingClientRect().top + 1 };`);
      expect(order.kids).toEqual(["flc-logos", "flc-head"]);
      expect(order.join).toEqual(["+"]);
      expect(order.logosAbove).toBe(true);
    });
  }, 60000);
});

describe("filmed-laptop", () => {
  it("frames the screen box: the bezel hugs it, the keyboard sits below it, and the frame takes the screen's pose", async () => {
    const box = { x: "-10%", y: "22%", width: "120%", height: "50%" };
    const pose = { rotate_x: 14, rotate_y: -16 };
    const comps = [
      { id: "screen", type: "filmed-laptop-probe", position: box, pose, z_index: 3, data: {} },
      { id: "laptop", type: "filmed-laptop", position: box, pose, z_index: 4, data: {} },
    ];
    const probe = '<template><div style="position:absolute;inset:0;background:#fff"></div></template><script>function createTimeline(){return gsap.timeline();}</script>';
    await withScene(comps, [
      { type: "filmed-laptop", source: await src("effects/filmed-laptop.component.html") },
      { type: "filmed-laptop-probe", source: probe },
    ], async (at) => {
      const r = await at(1.0, `
        const s = document.querySelector('[data-cid="screen"]'), l = document.querySelector('[data-cid="laptop"]');
        // Layout offsets, not projected rects: under the 3D pose a wider deck's
        // projected box overlaps the bezel's even though it sits below it.
        const base = l.querySelector('.fl-base'), bez = l.querySelector('.fl-bezel');
        return { sameTransform: getComputedStyle(s).transform === getComputedStyle(l).transform && getComputedStyle(l).transform !== 'none',
          baseBelow: base.offsetTop >= bez.offsetTop + bez.offsetHeight,
          bezelShadow: getComputedStyle(bez).boxShadow.includes('0px 0px 0px') };`);
      expect(r.sameTransform).toBe(true);
      expect(r.baseBelow).toBe(true);
      expect(r.bezelShadow).toBe(true);
    });
  }, 60000);
});

describe("word-captions", () => {
  it("shows three-word chunks on the real word times, the spoken word lit, a sentence never straddled", async () => {
    const words = [
      { text: "Your", at: 0.4 }, { text: "peers", at: 0.6 }, { text: "are", at: 0.85 }, { text: "running", at: 1.0 },
      { text: "AI.", at: 1.4 }, { text: "You're", at: 2.0 }, { text: "still", at: 2.3 },
    ];
    const comp = { id: "cap", type: "word-captions", position: { x: "5%", y: "70%", width: "90%", height: "7%" },
      data: { words, style: "clean", accent: "#e2784e" } };
    await withScene([comp], [{ type: "word-captions", source: await src("captions/word-captions.component.html") }], async (at) => {
      const state = `
        const box = document.querySelector('[data-cid="cap"]').getBoundingClientRect();
        const chunks = [...document.querySelectorAll('.wcp-chunk')];
        const shown = chunks.filter((c) => getComputedStyle(c).visibility !== 'hidden' && Number(getComputedStyle(c).opacity) > 0.5);
        return { chunks: chunks.map((c) => c.textContent.replace(/\\s+/g, ' ').trim()),
          shown: shown.map((c) => [...c.querySelectorAll('.wcp-w')].map((w) => w.textContent).join(' ')),
          lit: shown.length ? [...shown[0].querySelectorAll('.wcp-w')].filter((w) => getComputedStyle(w).color === 'rgb(226, 120, 78)').map((w) => w.textContent) : [],
          inside: shown.every((c) => { const r = c.getBoundingClientRect(); return r.left >= box.left - 2 && r.right <= box.right + 2; }) };`;
      const before = await at(0.2, state);
      expect(before.shown).toEqual([]);
      // "AI." ends a sentence: it closes its chunk, so "You're" starts the next.
      expect(before.chunks.length).toBe(3);
      const a = await at(0.7, state);
      expect(a.shown).toEqual(["Your peers are"]);
      expect(a.lit).toEqual(["peers"]);
      expect(a.inside).toBe(true);
      const b = await at(1.5, state);
      expect(b.shown).toEqual(["running AI"]);
      expect(b.lit).toEqual(["AI"]);
      expect((await at(2.4, state)).shown).toEqual(["You're still"]);
    });
  }, 60000);
});
