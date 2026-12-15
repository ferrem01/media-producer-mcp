/**
 * Export: a finished render, resized for where it ships.
 *
 * A platform that caps the picture (X refuses video wider than 1280 px or
 * taller than 1024 px) does not need a new render when the SHAPE stays the
 * same: the 1920x1080 master scales down evenly to 1280x720 and nothing
 * moves relative to anything else. So an export takes the film's current
 * output.mp4 and re-encodes it smaller -- seconds, not a render.
 *
 * It refuses, with the reason, the three things a resize cannot do:
 *   - another SHAPE (1:1 from 16:9): that is a re-layout -- a copy of the
 *     project with the new frame, then a render;
 *   - LARGER than the render: scaling up only blurs -- render bigger;
 *   - a STALE render (the film was edited after the MP4): the export would
 *     ship the old cut -- render first.
 * A platform preset also checks what a resize cannot fix (length) and what
 * the encode must land under (file size).
 *
 * The master is never touched: each export is its own file beside it,
 * output.<target>.mp4.
 */
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs/promises";
import path from "node:path";
import { probeVideoMeta } from "./asset-intel.js";

const execFileAsync = promisify(execFile);

export interface PlatformPreset {
  label: string;
  /** The largest picture the platform accepts; the export fits inside it. */
  maxWidth: number;
  maxHeight: number;
  /** Longest video the platform accepts, seconds. */
  maxSeconds: number;
  /** Largest file the platform accepts, bytes. */
  maxBytes: number;
}

/** Platforms whose upload limits we have hit and confirmed. Add one only
 *  with its limits checked against the platform's own spec. */
export const PLATFORM_PRESETS: Record<string, PlatformPreset> = {
  // X rejected the 1920x1080 lead-scoring launch film: "wider than 1280px
  // or taller than 1024px". 2:20 and 512 MB are its standard-account caps.
  x: { label: "X", maxWidth: 1280, maxHeight: 1024, maxSeconds: 140, maxBytes: 512 * 1024 * 1024 },
};

export type ExportTarget =
  | { kind: "preset"; name: string; preset: PlatformPreset }
  | { kind: "size"; name: string; width: number; height: number };

/** "x" (a platform) or "1280x720" (an exact size). */
export function parseExportTarget(raw: string): ExportTarget | { error: string } {
  const s = String(raw || "").trim().toLowerCase();
  const preset = PLATFORM_PRESETS[s];
  if (preset) return { kind: "preset", name: s, preset };
  const m = s.match(/^(\d{2,5})\s*[x×]\s*(\d{2,5})$/);
  if (m) {
    const width = Number(m[1]);
    const height = Number(m[2]);
    if (width % 2 || height % 2) return { error: `${width}x${height}: H.264 needs even dimensions.` };
    return { kind: "size", name: `${width}x${height}`, width, height };
  }
  return { error: `Unknown export "${raw}". Use a platform (${Object.keys(PLATFORM_PRESETS).join(", ")}) or a size like 1280x720.` };
}

export type ExportPlan =
  | { ok: true; width: number; height: number; already_fits: boolean }
  | { ok: false; code: "shape" | "upscale" | "length"; reason: string };

const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);

/** The size the export lands at, or why a resize cannot produce it. Pure. */
export function planExport(
  src: { width: number; height: number; duration: number },
  target: ExportTarget,
): ExportPlan {
  if (target.kind === "preset") {
    const p = target.preset;
    if (src.duration > p.maxSeconds + 0.05) {
      return {
        ok: false, code: "length",
        reason: `${p.label} takes up to ${p.maxSeconds} s; this film runs ${src.duration.toFixed(1)} s. A resize cannot shorten it -- cut a shorter version first.`,
      };
    }
    const scale = Math.min(1, p.maxWidth / src.width, p.maxHeight / src.height);
    if (scale >= 1) return { ok: true, width: src.width, height: src.height, already_fits: true };
    return { ok: true, width: even(src.width * scale), height: even(src.height * scale), already_fits: false };
  }
  const { width, height } = target;
  // Same shape within 1% (1366x768 is "16:9" too).
  const srcRatio = src.width / src.height;
  const ratio = width / height;
  if (Math.abs(ratio - srcRatio) / srcRatio > 0.01) {
    return {
      ok: false, code: "shape",
      reason: `${width}x${height} is another shape than the render (${src.width}x${src.height}). A resize cannot change the shape -- that needs a re-layout: copy the project with the new frame, then render it.`,
    };
  }
  if (width > src.width || height > src.height) {
    return {
      ok: false, code: "upscale",
      reason: `${width}x${height} is larger than the render (${src.width}x${src.height}). Scaling up only blurs -- render at the bigger size instead.`,
    };
  }
  return { ok: true, width, height, already_fits: width === src.width && height === src.height };
}

/** The film was edited after its MP4 was written (2 s of slack for the
 *  save that lands with a render). One rule for every place that asks. */
export function renderIsStale(projectUpdatedAt: string | undefined, renderMtime: Date): boolean {
  return !!(projectUpdatedAt && new Date(projectUpdatedAt).getTime() > renderMtime.getTime() + 2000);
}

export function exportFileName(target: ExportTarget): string {
  return `output.${target.name}.mp4`;
}

export type ExportResult =
  | { ok: true; file: string; filename: string; width: number; height: number; duration: number; size_bytes: number; already_fits: boolean; target: string }
  | { ok: false; code: "no_render" | "rendering" | "stale" | "shape" | "upscale" | "length" | "too_big" | "probe" | "encode"; reason: string };

/** Export the film's current render (outputDir/output.mp4) for a target. */
export async function exportRender(opts: {
  outputDir: string;
  projectUpdatedAt?: string;
  /** A render of this film is running: output.mp4 is about to change. */
  rendering?: boolean;
  target: ExportTarget;
}): Promise<ExportResult> {
  const { outputDir, target } = opts;
  if (opts.rendering) {
    return { ok: false, code: "rendering", reason: "This film is rendering right now. Export once it finishes, so the export is of the new cut." };
  }
  const master = path.join(outputDir, "output.mp4");
  const st = await fs.stat(master).catch(() => null);
  if (!st) return { ok: false, code: "no_render", reason: "This film has not been rendered yet. Render it first; the export resizes the finished MP4." };
  if (renderIsStale(opts.projectUpdatedAt, st.mtime)) {
    return {
      ok: false, code: "stale",
      reason: "The film was edited after its MP4 was rendered, so an export would ship the old cut. Render again, then export.",
    };
  }
  const meta = await probeVideoMeta(master);
  if (!meta) return { ok: false, code: "probe", reason: "Could not read the rendered MP4's size." };

  const plan = planExport(meta, target);
  if (!plan.ok) return { ok: false, code: plan.code, reason: plan.reason };

  const filename = exportFileName(target);
  const out = path.join(outputDir, filename);
  const tmp = out + ".part.mp4";
  try {
    const args = plan.already_fits
      // Already inside the limits: the master as it is, no generation loss.
      ? ["-y", "-i", master, "-c", "copy", "-movflags", "+faststart", tmp]
      : [
          "-y", "-i", master,
          "-vf", `scale=${plan.width}:${plan.height}:flags=lanczos`,
          "-c:v", "libx264", "-profile:v", "high", "-preset", "medium", "-crf", "18",
          "-maxrate", "16M", "-bufsize", "32M", "-pix_fmt", "yuv420p",
          "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
          "-movflags", "+faststart",
          tmp,
        ];
    await execFileAsync("ffmpeg", args, { maxBuffer: 10 * 1024 * 1024 });
  } catch (e: any) {
    await fs.unlink(tmp).catch(() => {});
    return { ok: false, code: "encode", reason: `The resize failed: ${String(e?.stderr || e?.message || e).slice(-300)}` };
  }
  const size = (await fs.stat(tmp)).size;
  if (target.kind === "preset" && size > target.preset.maxBytes) {
    await fs.unlink(tmp).catch(() => {});
    return {
      ok: false, code: "too_big",
      reason: `The export is ${(size / 1048576).toFixed(0)} MB; ${target.preset.label} takes up to ${(target.preset.maxBytes / 1048576).toFixed(0)} MB.`,
    };
  }
  await fs.rename(tmp, out);
  return {
    ok: true, file: out, filename,
    width: plan.width, height: plan.height, duration: meta.duration,
    size_bytes: size, already_fits: plan.already_fits, target: target.name,
  };
}
