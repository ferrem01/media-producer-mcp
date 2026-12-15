import { describe, it, expect, beforeAll } from "vitest";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  parseExportTarget, planExport, exportRender, renderIsStale, PLATFORM_PRESETS, type ExportTarget,
} from "../src/core/render-export.js";
import { probeVideoMeta } from "../src/core/asset-intel.js";

const run = promisify(execFile);
const target = (s: string) => parseExportTarget(s) as ExportTarget;
const FILM = { width: 1920, height: 1080, duration: 94.2 };

describe("parseExportTarget", () => {
  it("reads a platform and an exact size", () => {
    expect(parseExportTarget("X")).toMatchObject({ kind: "preset", name: "x" });
    expect(parseExportTarget("1280x720")).toMatchObject({ kind: "size", width: 1280, height: 720, name: "1280x720" });
    expect(parseExportTarget("1280×720")).toMatchObject({ kind: "size", width: 1280, height: 720 });
  });
  it("refuses odd sizes and unknown names with the reason", () => {
    expect(parseExportTarget("1281x720")).toHaveProperty("error");
    expect((parseExportTarget("tiktokk") as any).error).toMatch(/x/);
  });
});

describe("planExport", () => {
  it("X: the 1080p master fits inside 1280x1024 as 1280x720", () => {
    expect(planExport(FILM, target("x"))).toEqual({ ok: true, width: 1280, height: 720, already_fits: false });
  });
  it("X: a tall 9x16 film fits by its height", () => {
    const plan = planExport({ width: 1080, height: 1920, duration: 30 }, target("x"));
    expect(plan).toMatchObject({ ok: true, height: 1024 });
    if (plan.ok) {
      expect(plan.width % 2).toBe(0);
      expect(plan.width / plan.height).toBeCloseTo(1080 / 1920, 2);
    }
  });
  it("X: a render already inside the cap is passed through", () => {
    expect(planExport({ width: 1280, height: 720, duration: 10 }, target("x"))).toMatchObject({ ok: true, already_fits: true });
  });
  it("X: longer than 2:20 is refused -- a resize cannot shorten it", () => {
    expect(planExport({ ...FILM, duration: 150 }, target("x"))).toMatchObject({ ok: false, code: "length" });
    expect(PLATFORM_PRESETS.x.maxSeconds).toBe(140);
  });
  it("an exact size of the same shape", () => {
    expect(planExport(FILM, target("1280x720"))).toEqual({ ok: true, width: 1280, height: 720, already_fits: false });
    expect(planExport(FILM, target("1366x768"))).toMatchObject({ ok: true }); // 16:9 within 1%
  });
  it("another shape is refused -- that is a re-layout", () => {
    const plan = planExport(FILM, target("1080x1080"));
    expect(plan).toMatchObject({ ok: false, code: "shape" });
    if (!plan.ok) expect(plan.reason).toMatch(/new frame/);
  });
  it("larger than the render is refused -- scaling up blurs", () => {
    expect(planExport(FILM, target("3840x2160"))).toMatchObject({ ok: false, code: "upscale" });
  });
});

describe("renderIsStale", () => {
  it("is stale only past the 2 s save slack", () => {
    const mtime = new Date("2026-12-10T23:34:43Z");
    expect(renderIsStale("2026-12-10T22:52:44Z", mtime)).toBe(false);
    expect(renderIsStale("2026-12-10T23:34:44Z", mtime)).toBe(false);
    expect(renderIsStale("2026-12-10T23:40:00Z", mtime)).toBe(true);
    expect(renderIsStale(undefined, mtime)).toBe(false);
  });
});

async function hasFfmpeg(): Promise<boolean> {
  try { await run("ffmpeg", ["-version"]); return true; } catch { return false; }
}

describe("exportRender (ffmpeg)", () => {
  let ok = false;
  let dir = "";
  beforeAll(async () => {
    ok = await hasFfmpeg();
    if (!ok) return;
    dir = await fs.mkdtemp(path.join(os.tmpdir(), "mp-export-"));
    // A one-second 1920x1080 "master" with a sound track.
    await run("ffmpeg", [
      "-y", "-f", "lavfi", "-i", "testsrc=size=1920x1080:rate=30:duration=1",
      "-f", "lavfi", "-i", "sine=frequency=440:duration=1",
      "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest",
      path.join(dir, "output.mp4"),
    ]);
  }, 60_000);

  it("X: writes output.x.mp4 at 1280x720 and leaves the master alone", async (ctx) => {
    if (!ok) ctx.skip();
    const before = await fs.stat(path.join(dir, "output.mp4"));
    const res = await exportRender({ outputDir: dir, target: target("x") });
    expect(res).toMatchObject({ ok: true, width: 1280, height: 720, filename: "output.x.mp4" });
    const meta = await probeVideoMeta(path.join(dir, "output.x.mp4"));
    expect(meta).toMatchObject({ width: 1280, height: 720 });
    const { stderr } = await run("ffmpeg", ["-i", path.join(dir, "output.x.mp4")]).catch((e) => e);
    expect(stderr).toMatch(/Audio: aac/);
    expect(stderr).toMatch(/Video: h264/);
    const after = await fs.stat(path.join(dir, "output.mp4"));
    expect(after.mtimeMs).toBe(before.mtimeMs);
    expect(after.size).toBe(before.size);
  }, 60_000);

  it("refuses a stale render, a running render and a missing one", async (ctx) => {
    if (!ok) ctx.skip();
    const future = new Date(Date.now() + 60_000).toISOString();
    expect(await exportRender({ outputDir: dir, projectUpdatedAt: future, target: target("x") }))
      .toMatchObject({ ok: false, code: "stale" });
    expect(await exportRender({ outputDir: dir, rendering: true, target: target("x") }))
      .toMatchObject({ ok: false, code: "rendering" });
    const empty = await fs.mkdtemp(path.join(os.tmpdir(), "mp-export-none-"));
    expect(await exportRender({ outputDir: empty, target: target("x") }))
      .toMatchObject({ ok: false, code: "no_render" });
  });

  it("refuses another shape and an upscale without writing a file", async (ctx) => {
    if (!ok) ctx.skip();
    expect(await exportRender({ outputDir: dir, target: target("1080x1080") })).toMatchObject({ ok: false, code: "shape" });
    expect(await exportRender({ outputDir: dir, target: target("3840x2160") })).toMatchObject({ ok: false, code: "upscale" });
    const files = await fs.readdir(dir);
    expect(files.filter((f) => f.includes("1080x1080") || f.includes("3840x2160"))).toEqual([]);
  });
});
