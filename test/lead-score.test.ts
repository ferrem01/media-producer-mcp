import { describe, it, expect } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { assembleScene } from "../src/core/scene-assembler.js";
import { migrateProject } from "../src/persistence/project.js";

// The lead-score family: the Quotient lead-scoring page as pieces
// (tabs, rule, rules, people, breakdown) and the whole screen wired, all
// drawn by shared/lead-score.js. Every person, rule and number is data.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WIDE = { x: "4%", y: "6%", width: "92%", height: "88%" };
const TALL = { x: "5%", y: "12%", width: "90%", height: "62%" };

async function assemble(type: string, data: Record<string, unknown>, opts: { tall?: boolean; position?: Record<string, string> } = {}) {
  const src = path.resolve(__dirname, `../src/components/mockups/${type}.component.html`);
  return assembleScene({
    scene: {
      id: "s1", label: "a", duration_seconds: 8, background: "#fcefe0",
      components: [{ id: "q0", type, position: opts.position || WIDE, data }],
    } as any,
    components: [{ type, source: await fs.readFile(src, "utf-8") }],
    brandKit: { colors: { background: "#fcefe0", text: "#31231D" }, fonts: [] } as any,
    canvas: (opts.tall ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 }) as any,
    gsapDir: path.resolve(__dirname, "../vendor/gsap"),
  } as any);
}

async function withPage<T>(html: string, tall: boolean, fn: (page: import("playwright").Page) => Promise<T>): Promise<T> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "lsx-"));
  const file = path.join(dir, "scene.html");
  await fs.writeFile(file, html);
  const browser = await chromium.launch({ executablePath: process.env.MP_CHROMIUM_PATH || undefined });
  try {
    const page = await browser.newPage({ viewport: tall ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 } });
    await page.route(/^https?:/, (r) => r.abort());
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`file://${file}`);
    await page.waitForFunction(() => (window as any).__MP_READY === true, undefined, { timeout: 30000 });
    const out = await fn(page);
    expect(errors).toEqual([]);
    return out;
  } finally {
    await browser.close();
    await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}

const state = (page: import("playwright").Page, t: number) =>
  page.evaluate((tt) => {
    (window as any).__MP_TIMELINE.time(tt);
    const q = (s: string) => [...document.querySelectorAll(s)] as HTMLElement[];
    const vis = (e: Element | null) => !!e && getComputedStyle(e).display !== "none" && getComputedStyle(e).visibility !== "hidden" && e.getBoundingClientRect().height > 0;
    const card = document.querySelector(".lsx-card")!.getBoundingClientRect();
    const rows = q(".lsx-row");
    // The list's visual order: rows sorted by where they sit on screen.
    const order = rows.slice().sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)
      .map((r) => r.querySelector(".lsx-name")!.textContent);
    const openPane = q(".lsx-pane").find((p) => getComputedStyle(p).visibility !== "hidden") || null;
    return {
      score: openPane ? openPane.querySelector(".lsx-d-score-val")!.textContent : null,
      openName: openPane ? openPane.querySelector(".lsx-d-name-text")!.textContent : null,
      rowScores: rows.map((e) => e.querySelector(".lsx-row-score")?.textContent).filter((v) => v != null),
      order,
      sel: q(".lsx-row.is-sel").map((r) => r.querySelector(".lsx-name")!.textContent),
      on: openPane ? [...openPane.querySelectorAll(".lsx-br")].map((e) => e.classList.contains("is-on")) : [],
      pts: openPane ? [...openPane.querySelectorAll(".lsx-br-pts")].map((e) => e.textContent) : [],
      notes: openPane ? [...openPane.querySelectorAll(".lsx-br-note")].map((e) => e.textContent) : [],
      people: vis(document.querySelector(".lsx-people")),
      rules: vis(document.querySelector(".lsx-rules")),
      list: vis(document.querySelector(".lsx-list")),
      detail: vis(document.querySelector(".lsx-detail")),
      header: vis(document.querySelector(".lsx-top")),
      active: q(".lsx-tab.is-active").map((e) => e.textContent),
      rows: rows.length,
      cards: q(".lsx-rule").filter((c) => getComputedStyle(c).display !== "none").map((c) => c.querySelector(".lsx-rule-name")!.textContent),
      amounts: q(".lsx-amount").map((e) => e.textContent),
      text: (document.querySelector(".lsx") as HTMLElement).innerText,
      anchors: q("[data-anchor]").map((e) => e.getAttribute("data-anchor")),
      overflow: q(".lsx-top, .lsx-search, .lsx-d-head, .lsx-rule-top").some((e) => e.getBoundingClientRect().right > card.right + 1),
      nameSize: document.querySelector(".lsx-br-label") ? parseFloat(getComputedStyle(document.querySelector(".lsx-br-label")!).fontSize) : 0,
    };
  }, t);

const REAL = ["Heather", "storycode", "Moelis", "lastrada", "Short", "Santos", "Kirchberg", "Lapinski", "gmail"];

describe("lead-score-screen (the whole screen, wired)", () => {
  it("settles on the made-up defaults: the ranked list, Sarah's 114 and today's rules, none of the captured account", async () => {
    await withPage(await assemble("lead-score-screen", {}), false, async (page) => {
      const mid = await state(page, 0.6);
      const end = await state(page, 4);
      expect(end.score).toBe("114");
      expect(Number(mid.score)).toBeLessThan(114);
      expect(end.rowScores.slice(0, 3)).toEqual(["114", "104", "96"]);
      expect(end.on.slice(0, 8).every(Boolean)).toBe(true);
      expect(end.on.slice(8).some(Boolean)).toBe(false);
      expect(end.pts[0]).toBe("+40");
      expect(end.pts[8]).toBe("0");
      expect(end.notes[6]).toBe("Matched · 4 events");
      expect(end.people && end.list && end.detail && end.header).toBe(true);
      expect(end.rules).toBe(false);
      expect(end.sel).toEqual(["Sarah Chen"]);
      for (const s of ["Rules", "People", "Scores ready", "Save", "Search people...", "Sarah Chen", "sarah@northwind.co", "Head of Marketing · Northwind",
        "Published score", "How this score was calculated", "Free trial start (90 days)"]) expect(end.text).toContain(s);
      for (const bad of REAL) expect(end.text).not.toContain(bad);
      for (const a of ["header", "tabs", "list", "row-0", "detail", "score", "breakdown", "rule-0", "rules", "card-0"]) expect(end.anchors).toContain(a);
      expect(end.overflow).toBe(false);
    });
  }, 60000);

  it("climb: the rules tick on, the score climbs, and her row climbs the list with it", async () => {
    await withPage(await assemble("lead-score-screen", { climb: true, climb_at: 1, climb_interval: 0.5 }), false, async (page) => {
      const before = await state(page, 0.95);
      expect(before.score).toBe("0");
      expect(before.on.every((x) => !x)).toBe(true);
      expect(before.order[before.order.length - 1]).toBe("Sarah Chen");   // 0 points: the bottom of the list
      const end = await state(page, 7);
      expect(end.score).toBe("114");
      expect(end.rowScores[0]).toBe("114");
      expect(end.order[0]).toBe("Sarah Chen");                         // back on top
    });
  }, 60000);

  it("select opens another person's own breakdown; switch-tab swaps to Rules; add-rule adds a card", async () => {
    const people = [
      { name: "Sarah Chen", email: "sarah@northwind.co", score: 114 },
      { name: "Marcus Reed", email: "marcus@lumenlabs.io", score: 50, breakdown: [{ label: "Demo scheduled (90 days)", points: 30, matched: true }, { label: "Webinar attendance", points: 20, matched: true }] },
    ];
    await withPage(await assemble("lead-score-screen", { entrance: "none", people, script: [
      { action: "select", target: "Marcus Reed", at: 1 },
      { action: "switch-tab", to: "Rules", at: 3 },
      { action: "add-rule", at: 4, rule: { name: "Pricing page viewed", criteria: [{ icon: "page", field: "Page View", op: "contains", value: "/pricing" }], amount: 12 } },
    ] }), false, async (page) => {
      const a = await state(page, 0.5);
      expect(a.openName).toBe("Sarah Chen");
      const b = await state(page, 2);
      expect(b.openName).toBe("Marcus Reed");
      expect(b.score).toBe("50");
      expect(b.sel).toEqual(["Marcus Reed"]);
      const c = await state(page, 3.5);
      expect(c.rules).toBe(true);
      expect(c.people).toBe(false);
      expect(c.active).toEqual(["Rules"]);
      expect(c.cards).not.toContain("Pricing page viewed");
      const d = await state(page, 6);
      expect(d.cards[0]).toBe("Pricing page viewed");
    });
  }, 60000);

  it("a tall box stacks a short list over the breakdown", async () => {
    await withPage(await assemble("lead-score-screen", {}, { tall: true, position: TALL }), true, async (page) => {
      const s = await state(page, 4);
      expect(s.rows).toBe(3);
      expect(s.list && s.detail).toBe(true);
      expect(s.overflow).toBe(false);
    });
  }, 60000);
});

describe("the lead-score pieces", () => {
  it("lead-score-tabs: the tab bar alone, and switch-tab moves the underline", async () => {
    await withPage(await assemble("lead-score-tabs", { tab: "rules", script: [{ action: "switch-tab", to: "People", at: 2 }] }, { position: { x: "10%", y: "10%", width: "80%", height: "8%" } }), false, async (page) => {
      const a = await state(page, 1);
      expect(a.active).toEqual(["Rules"]);
      for (const s of ["Rules", "People", "Scores ready", "Save"]) expect(a.text).toContain(s);
      expect((await state(page, 3)).active).toEqual(["People"]);
    });
  }, 60000);

  it("lead-score-rule: one card builds -- chips, then the points, the amount counting up; per-event rules show the lookback", async () => {
    await withPage(await assemble("lead-score-rule", {}), false, async (page) => {
      const end = await state(page, 5);
      for (const s of ["Webinar attendance", "Criteria", "Event Attendance", "greater than or equal to", "all time", "Add filter", "Points", "Add points", "Amount"]) expect(end.text).toContain(s);
      expect(end.amounts).toEqual(["25"]);
      expect(end.header).toBe(false);
      const early = await page.evaluate(() => { (window as any).__MP_TIMELINE.time(0.3); return getComputedStyle(document.querySelector(".lsx-chips")!).opacity; });
      expect(Number(early)).toBeLessThan(0.5);
    });
    await withPage(await assemble("lead-score-rule", { rule: { name: "Recent marketing email clicks", action: "Points per event", event: "Email Clicked", amount: 2, lookback: { amount: 30, unit: "days" } } }), false, async (page) => {
      const s = await state(page, 5);
      for (const t of ["Applies to everyone", "Add criteria", "Points per event", "Event", "Email Clicked", "Lookback", "Within a time window", "Lookback amount", "Time unit", "days", "30"]) expect(s.text).toContain(t);
      expect(s.amounts).toEqual(["2"]);
    });
  }, 60000);

  it("lead-score-rules: the list of cards, with the tab bar on request", async () => {
    await withPage(await assemble("lead-score-rules", { header: true }), false, async (page) => {
      const s = await state(page, 4);
      expect(s.header).toBe(true);
      expect(s.active).toEqual(["Rules"]);
      expect(s.cards[0]).toBe("Webinar attendance");
      for (const t of ["Scoring rules", "Add rule", "Applies to everyone", "Subtract points"]) expect(s.text).toContain(t);
    });
  }, 60000);

  it("lead-score-people: a score that climbs past others re-ranks the list; select marks the row", async () => {
    await withPage(await assemble("lead-score-people", { entrance: "none", script: [
      { action: "count", target: "Owen Park", to: 120, duration: 1, at: 1 },
      { action: "select", target: "Owen Park", at: 3 },
    ] }), false, async (page) => {
      const a = await state(page, 0.5);
      expect(a.order[0]).toBe("Sarah Chen");
      expect(a.order.indexOf("Owen Park")).toBe(7);
      expect(a.detail).toBe(false);
      const b = await state(page, 2.5);
      expect(b.order[0]).toBe("Owen Park");
      expect(b.sel).toEqual([]);
      expect((await state(page, 3.5)).sel).toEqual(["Owen Park"]);
    });
  }, 60000);

  it("lead-score-people unscored: a crowd scrolls by source, the total rolls, marked rows light and the rest dim", async () => {
    const keep = ["Hannah Brooks", "Lena Fischer"];
    await withPage(await assemble("lead-score-people", { unscored: true, crowd: 60, rows: 8, total: 0, entrance: "none", script: [
      { action: "total", to: 640, at: 0.5, duration: 1 },
      { action: "scroll", to: "end", at: 1, duration: 2 },
      { action: "mark", targets: keep, at: 4 },
      { action: "dim", at: 5, duration: 0.4 },
    ] }), false, async (page) => {
      const a = await state(page, 0.2);
      expect(a.rows).toBe(72);
      const names = await page.evaluate(() => [...document.querySelectorAll(".lsx-name")].map((e) => e.textContent));
      expect(new Set(names).size).toBe(names.length);
      expect(a.rowScores).toEqual([]);
      expect(a.text).toContain("0 people");
      expect(a.text).toContain("Source");
      const vis = () => page.evaluate(() => {
        const box = document.querySelector(".lsx-rows")!.getBoundingClientRect();
        return [...document.querySelectorAll(".lsx-row")].filter((r) => { const b = r.getBoundingClientRect(); return b.top >= box.top - 1 && b.bottom <= box.bottom + 1; })
          .map((r) => r.querySelector(".lsx-name")!.textContent);
      });
      expect(await vis()).not.toContain("Sarah Chen");
      const b = await state(page, 3.5);
      expect(b.text).toContain("640 people");
      const shown = await vis();
      expect(shown).toHaveLength(8);
      expect(shown[shown.length - 1]).toBe("Ravi Shah");
      expect(shown).toContain("Lena Fischer");
      await state(page, 6);
      const lit = await page.evaluate(() => [...document.querySelectorAll(".lsx-row")].map((r) => ({
        n: r.querySelector(".lsx-name")!.textContent, mark: r.classList.contains("is-mark"), o: Number(getComputedStyle(r).opacity) })));
      expect(lit.filter((r) => r.mark).map((r) => r.n)).toEqual(keep);
      expect(lit.find((r) => r.n === "Owen Park")!.o).toBeLessThan(0.5);
      expect(lit.find((r) => r.n === "Hannah Brooks")!.o).toBe(1);
    });
  }, 60000);

  it("lead-score-breakdown: the score alone, climbing; match flips one rule on a cue; sized for a phone in a tall box", async () => {
    await withPage(await assemble("lead-score-breakdown", { climb: true, climb_at: 1, climb_interval: 0.4 }), false, async (page) => {
      expect((await state(page, 0.9)).score).toBe("0");
      const end = await state(page, 6);
      expect(end.score).toBe("114");
      expect(end.list).toBe(false);
    });
    await withPage(await assemble("lead-score-breakdown", { entrance: "none", script: [{ action: "match", target: "Webinar attendance", at: 2 }] }), false, async (page) => {
      expect((await state(page, 1)).score).toBe("114");
      const end = await state(page, 3.5);
      expect(end.score).toBe("139");
      expect(end.pts[9]).toBe("+25");
    });
    await withPage(await assemble("lead-score-breakdown", { header: true }, { tall: true, position: TALL }), true, async (page) => {
      const s = await state(page, 4);
      expect(s.header).toBe(true);
      expect(s.nameSize).toBeGreaterThan(22);
    });
  }, 90000);
});

const tiers = (page: import("playwright").Page, t: number) =>
  page.evaluate((tt) => {
    (window as any).__MP_TIMELINE.time(tt);
    const q = (s: string) => [...document.querySelectorAll(s)] as HTMLElement[];
    const shown = (e: HTMLElement) => getComputedStyle(e).display !== "none";
    return {
      cards: q(".lsx-tier").map((c) => ({ name: c.querySelector(".lsx-tier-name")!.textContent, count: c.querySelector(".lsx-tier-count")!.textContent,
        range: c.querySelector(".lsx-tier-range")!.textContent, sel: c.classList.contains("is-sel") })),
      bars: q(".lsx-bar").map((b) => b.getAttribute("data-tier")),
      barAlpha: q(".lsx-bar").map((b) => Number((/rgba\([^)]*,\s*([\d.]+)\)/.exec(b.style.background) || [])[1])),
      listHead: document.querySelector(".lsx-tl-name")?.parentElement?.textContent || "",
      listed: q(".lsx-trow").filter(shown).map((r) => r.querySelector(".lsx-name")!.textContent),
      edFrom: q(".lsx-ed-row").filter(shown).map((r) => r.querySelector(".lsx-ed-from")!.textContent),
      edTo: q(".lsx-ed-row").filter(shown).map((r) => r.querySelector(".lsx-ed-to")!.textContent),
      edNames: q(".lsx-ed-row").filter(shown).map((r) => r.querySelector(".lsx-ed-name")!.textContent),
      text: (document.querySelector(".lsx") as HTMLElement).innerText,
      anchors: q("[data-anchor]").map((e) => e.getAttribute("data-anchor")),
      views: q(".lsx-dist, .lsx-people, .lsx-rules").map((v) => v.className.split(" ")[0] + ":" + shown(v)),
    };
  }, t);

describe("the Distribution tab: tiers", () => {
  it("lead-score-distribution-view: cards, chart and list agree; select-tier re-fills the list and brings its bars forward", async () => {
    await withPage(await assemble("lead-score-distribution-view", { header: true, script: [{ action: "select-tier", target: "Warm", at: 3 }] }), false, async (page) => {
      const a = await tiers(page, 2.5);
      expect(a.cards.map((c) => [c.name, c.count, c.range])).toEqual([
        ["Hot", "880", "10% · 90 and up"], ["Warm", "2,060", "23% · 50 to 89"], ["Cold", "5,930", "67% · Below 50"], ["Unscored", "0", "0% · Not scored yet"]]);
      expect(a.cards.map((c) => c.sel)).toEqual([true, false, false, false]);
      expect(a.bars).toEqual(["Cold", "Cold", "Cold", "Cold", "Cold", "Warm", "Warm", "Warm", "Warm", "Hot", "Hot", "Hot", "Hot"]);
      expect(a.barAlpha[12]).toBeGreaterThan(a.barAlpha[0]);
      expect(a.listHead).toContain("Hot");
      expect(a.listed).toEqual(["Sarah Chen", "Marcus Reed", "Priya Nair"]);
      for (const s of ["Rules", "People", "Distribution", "Tiers", "Edit tiers", "Score distribution", "8,870 scored · 0 unscored", "880 people", "Open in People tab"]) expect(a.text).toContain(s);
      for (const x of ["tiers", "chart", "bar-0", "tier-list", "edit-tiers", "tier-0"]) expect(a.anchors).toContain(x);
      const b = await tiers(page, 4.5);
      expect(b.cards.map((c) => c.sel)).toEqual([false, true, false, false]);
      expect(b.listHead).toContain("Warm");
      expect(b.listHead).toContain("2,060 people");
      expect(b.listed).toEqual(["Diego Alvarez", "Hannah Brooks", "Tom Okafor", "Lena Fischer"]);
      expect(b.barAlpha[5]).toBeGreaterThan(b.barAlpha[12]);
      expect((await tiers(page, 2.9)).listed[0]).toBe("Sarah Chen");   // scrubbing back undoes it
    });
  }, 60000);

  it("set-tier moves a boundary: bars recolour, counts roll, people change tiers", async () => {
    await withPage(await assemble("lead-score-distribution-view", { entrance: "none", selected_tier: "Warm", script: [{ action: "set-tier", target: "Warm", from: 30, at: 1 }] }), false, async (page) => {
      const a = await tiers(page, 0.5);
      expect(a.listed).not.toContain("Maya Lopez");
      const b = await tiers(page, 3);
      expect(b.bars.slice(3, 9)).toEqual(["Warm", "Warm", "Warm", "Warm", "Warm", "Warm"]);
      expect(b.cards[1].count).toBe("3,640");
      expect(b.cards[1].range).toBe("41% · 30 to 89");
      expect(b.cards[2].range).toBe("49% · Below 30");
      expect(b.cards[2].count).toBe("4,350");
    });
  }, 60000);

  it("the pieces: tier cards, the chart, the tier list, each alone", async () => {
    await withPage(await assemble("lead-score-tiers", {}, { position: { x: "5%", y: "30%", width: "90%", height: "25%" } }), false, async (page) => {
      const s = await tiers(page, 3);
      expect(s.cards.length).toBe(4);
      expect(s.bars.length).toBe(0);
      expect(s.listed.length).toBe(0);
    });
    await withPage(await assemble("lead-score-distribution", { tiers: [{ name: "A", from: 60, color: "#10762D" }, { name: "B" }], buckets: [5, 10, 20, 10, 5] , bucket_size: 20 }), false, async (page) => {
      const s = await tiers(page, 3);
      expect(s.bars).toEqual(["B", "B", "B", "A", "A"]);
      expect(s.text).toContain("50 scored");
      expect(s.cards.length).toBe(0);
    });
    await withPage(await assemble("lead-score-tier-list", { selected_tier: "Cold", rows: 3 }), false, async (page) => {
      const s = await tiers(page, 3);
      expect(s.listed).toEqual(["Maya Lopez", "Jonas Weber", "Ava Kim"]);
      expect(s.text).toContain("5,930 people");
    });
  }, 90000);

  it("lead-score-tier-editor: From rolls and the To below follows; add-tier slides a row in and types its name", async () => {
    await withPage(await assemble("lead-score-tier-editor", { script: [{ action: "set-tier", target: "Warm", from: 40, at: 1 }, { action: "add-tier", name: "Lukewarm", from: 25, at: 2 }] }), false, async (page) => {
      const a = await tiers(page, 0.8);
      expect(a.edNames).toEqual(["Hot", "Warm", "Cold"]);
      expect(a.edFrom).toEqual(["90", "50", "Any"]);
      expect(a.edTo).toEqual(["Any", "89", "49"]);
      for (const t of ["Tiers", "Set where each tier starts, highest first.", "Tier", "From", "To", "Add tier", "Cancel", "Save tiers"]) expect(a.text).toContain(t);
      const b = await tiers(page, 1.8);
      expect(b.edFrom[1]).toBe("40");
      expect(b.edTo[2]).toBe("39");
      const c = await tiers(page, 2.5);
      expect(c.edNames[2].length).toBeLessThan("Lukewarm".length);
      const d = await tiers(page, 4);
      expect(d.edNames).toEqual(["Hot", "Warm", "Lukewarm", "Cold"]);
      expect(d.edFrom).toEqual(["90", "40", "25", "Any"]);
      expect(d.edTo).toEqual(["Any", "89", "39", "24"]);
    });
  }, 60000);

  it("the tab bar has Distribution, and the whole screen switches to it", async () => {
    await withPage(await assemble("lead-score-screen", { entrance: "none", script: [{ action: "switch-tab", to: "Distribution", at: 1 }, { action: "select-tier", target: "Cold", at: 2 }] }), false, async (page) => {
      const a = await tiers(page, 0.5);
      expect(a.views).toContain("lsx-people:true");
      expect(a.views).toContain("lsx-dist:false");
      const b = await tiers(page, 1.5);
      expect(b.views).toContain("lsx-dist:true");
      expect(b.views).toContain("lsx-people:false");
      expect(b.cards[0].count).toBe("880");
      const c = await tiers(page, 3);
      expect(c.listed[0]).toBe("Maya Lopez");
    });
    await withPage(await assemble("lead-score-tabs", { tab: "distribution" }, { position: { x: "10%", y: "10%", width: "80%", height: "8%" } }), false, async (page) => {
      expect((await state(page, 2)).active).toEqual(["Distribution"]);
    });
  }, 60000);
});

describe("saved films that used quotient-lead-score", () => {
  it("convert on load: the detail crop becomes lead-score-breakdown with its tab bar, the rest the screen", () => {
    const p = migrateProject({
      scenes: [{ components: [
        { id: "a", type: "quotient-lead-score", data: { layout: "detail", climb: true, evaluated: "Evaluated just now" } },
        { id: "b", type: "quotient-lead-score", data: { layout: "list", show_header: false } },
        { id: "c", type: "quotient-lead-score", data: { tab: "rules" } },
      ] }],
      storyboard: { scenes: [{ components: ["quotient-lead-score"] }] },
    }) as any;
    const [a, b, c] = p.scenes[0].components;
    expect(a).toEqual({ id: "a", type: "lead-score-breakdown", data: { climb: true, evaluated: "Evaluated just now", header: true } });
    expect(b).toEqual({ id: "b", type: "lead-score-people", data: { header: false } });
    expect(c).toEqual({ id: "c", type: "lead-score-screen", data: { tab: "rules" } });
    expect(p.storyboard.scenes[0].components).toEqual(["lead-score-screen"]);
  });
});
