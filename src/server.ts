/**
 * MCP Server for media-producer-mcp.
 *
 * Consolidated tool set (~12 tools). Each tool infers the target
 * from which IDs are provided (project, scene, component).
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { vocabulary } from "./core/vocabulary.js";
import { keepClipScenes } from "./core/speaker-layer.js";
import { FILM_CAMERAS, SHOT_MOVES, setShotMove } from "./core/shot-camera.js";
import { listSamples } from "./core/sample-work.js";
import { FILL_WHEN_UNSET } from "./core/take-studio.js";
import { recipeForFormat, loadRecipes } from "./core/recipes.js";
import { FORMAT_IDS } from "./core/formats.js";
import { ensureStickerFiles, ensureStickerLibrary, mintSticker, drawSticker, cutoutSubject } from "./core/sticker-library.js";
import { DEFAULT_IMAGE_MODEL } from "./media/image-gen.js";
import { extractBriefLocks, briefLockBlock, previousBoardBlock } from "./llm/brief-locks.js";
import { z } from "zod";

/** Accept an object OR a JSON string for a nested tool argument. Some MCP
 *  clients serialize nested objects to strings in transit; a strict object
 *  schema then rejects a perfectly good call (measured live on
 *  generate.visual_system). Malformed JSON falls through to the object
 *  schema so the client still gets a precise validation error. */
function jsonish<T extends z.ZodTypeAny>(schema: T) {
  return z.preprocess((v) => {
    if (typeof v !== "string") return v;
    try { return JSON.parse(v); } catch { return v; }
  }, schema);
}
import {
  createProject,
  loadProject,
  listProjects,
  updateProject,
  deleteProject,
  saveProject,
  addScene,
  updateScene,
  removeScene,
  reorderScenes,
  addComponent,
  updateComponent,
  removeComponent, duplicateProject } from "./persistence/project.js";
import {
  loadBrandKit,
  saveBrandKit,
} from "./persistence/brand-kit.js";
import { renderProject as renderProjectCore } from "./core/render.js";
import { queueRender, getJobStatus, listJobs, activeRender } from "./core/render-queue.js";
import { exportRender, parseExportTarget, renderIsStale } from "./core/render-export.js";
import { queueJob, getJob, listAllJobs } from "./core/job-queue.js";
import { ensureSpeakerNeeds, openTakeNeeds, waitForTake, personCarries, ensureClipNeed } from "./core/take-needs.js";
import { pinFilmAxes } from "./core/film-axes.js";
import { planMarkdown, removeBoardScenes, reorderBoard } from "./core/film-plan.js";
import { normalizeSoundCues, normalizeSoundId, ensureSoundFiles } from "./core/scene-sfx.js";
import { pruneDeadAnchors } from "./core/word-anchors.js";
import { retimeScene } from "./core/measured-spine.js";
import { forgetProject, normalizeTags } from "./core/library.js";
import { openAssetNeeds } from "./core/asset-needs.js";
import { castBoardStandIns } from "./core/board-standins.js";
import { sanitizeTake } from "./core/take-sanitize.js";
import { TraceBuilder } from "./trace/index.js";
// generateComponent / saveGeneratedComponent used by pipeline internally
import { runGeneratePipeline, type PipelineTarget } from "./llm/pipeline.js";
import { llmConfigFromEnv } from "./llm/client.js";
import { reviseScene } from "./llm/scene-revise.js";
import { config } from "./config.js";
import { proposeSceneCompression, probeMediaDuration } from "./core/auto-compress.js";
import { projectDir, projectOutputDir, projectAssetsDir, tenantComponentsDir } from "./persistence/paths.js";
import { renderStoryboardCards } from "./core/storyboard-cards.js";
import { reviseDraftSceneSurgical } from "./llm/storyboard-surgical.js";
import { buildComponentCatalog } from "./llm/catalog.js";
import path from "node:path";
import fs from "node:fs/promises";
import type { Scene, SceneComponent, BrandKit, SpeakerTrack, Frame, Canvas, Project } from "./core/types.js";
import { FRAME_SPECS, frameFromDims } from "./core/types.js";
/** Canvas from the FRAME axis. Explicit pixel dimensions always win; then the
 *  pinned frame; then 16x9. (SPEC-format-and-spine.md) */
function canvasFor(frame: Frame | undefined, w?: number, h?: number): Canvas {
  if (w && h) return { width: w, height: h, frame: frameFromDims(w, h), fps: 30, background: "#0f172a" };
  const f: Frame = frame || "16x9";
  return { width: FRAME_SPECS[f].width, height: FRAME_SPECS[f].height, frame: f, fps: 30, background: "#0f172a" };
}

import { normalizeBeats } from "./core/beats.js";
import { normalizeSpeakerPipRefs } from "./core/scene-assembler.js";
import { listTenantComponents, readTenantComponent } from "./core/tenant-components.js";
import { speak, voiceSpeed, VOICE_DESCRIBE } from "./audio/tts.js";
import { searchMusic, downloadTrack } from "./audio/music.js";
import { listSfxOptions, resolveSfxChoice } from "./audio/sfx.js";
import { generateSfx } from "./audio/sfx-generate.js";
import { generateMusic, placeMusicBed, duckUnderVoice, MUSIC_BED_ID } from "./audio/music-generate.js";
import { putTrack } from "./audio/tracks.js";
import { isAuthEnabled, validateToken } from "./auth/auth.js";
import { signToken } from "./auth/jwt.js";
import { captureUrl } from "./core/capture-url.js";
import { inspectSceneLayout } from "./core/layout-inspect.js";
import { getTranscript, whisperAvailable } from "./core/transcribe.js";
import { resolveVideoPath } from "./core/video-path.js";
import { registerBrandExtractTool, extractAndStoreBrand } from "./tools/brand-extract-tool.js";
import { generateImage } from "./media/image-gen.js";
import { generateVideoClip, generatePresenterVideo, lastVideoGenError } from "./media/video-gen.js";
import { withProjectLock } from "./core/project-lock.js";

// ── Shared Zod schemas ──

const positionSchema = z.object({
  x: z.union([z.number(), z.string()]),
  y: z.union([z.number(), z.string()]),
  width: z.union([z.number(), z.string()]).optional(),
  height: z.union([z.number(), z.string()]).optional(),
}).optional();

export const animationSchema = z.object({
  effect: z.string().describe("slide-left | slide-right | slide-up | slide-down | rise | pop | fade | cut | collapse (exit: folds to nothing) | expand (enter: opens out of nothing); on enter also morph (needs from)"),
  // Scene-local start time (seconds). Enter defaults to 0; exit defaults to
  // scene end minus duration. The assembler has always honored this -- the
  // schema just used to strip it. A word ("@acts") lands it on the script:
  // resolved on the board when the cast is set (retimeScene).
  at: z.union([z.number(), z.string()]).optional().describe("Seconds, or a word anchor like \"@acts\" (lands on the spoken word)."),
  duration: z.number().optional(),
  stagger: z.number().optional(),
  ease: z.string().optional(),
  // THE MORPH (SPEC-metamorph.md): an entrance born from another component's
  // box in the same scene. Without it here, add/update would strip it.
  from: z.string().optional().describe("enter effect 'morph' only: the component it is born from -- its id, or 'id.anchor' for a [data-anchor] part inside it. Same scene; a missing source fades in instead."),
}).optional();

/** A cast plan (core/cast-plan.ts): who performs, how, with what, where. */
/** The recipe param's words, from the library itself (never a stale list). */
const FILM_CAMERA_DESCRIBE = `The FILM CAMERA (SPEC-shot-camera.md): what the film's GENERATED shots are "shot on" -- an AI presenter's start frames, Seedance takes, b-roll of a cast actor, Veo clips (a recording, stock and motion graphics never change). ${FILM_CAMERAS.filter((c) => c.film).map((c) => c.id).join(" | ")}. Omit and the director picks (phone-front for a person film made for the phone, documentary for one in 16x9, cinema otherwise); "" clears a pin. list target='vocabulary' shows them.`;
const RECIPE_DESCRIBE = `The RECIPE axis (SPEC-recipes.md): the measured cut the writer fills -- an id from the library (${loadRecipes().map((r) => r.id).join(", ")}). A recipe belongs to one grammar and implies it. Omit to let the director pick one that suits the brief, or none. list target='vocabulary' shows each with its format, grammar and frames.`;

const planSchema = z.object({
  actor: z.string().nullable().optional(),
  how: z.enum(["record", "recast", "generate", ""]).optional(),
  engine: z.string().optional(),
  location: z.string().nullable().optional(),
  setting: z.string().nullable().optional().describe("Where the person is (SPEC-creator-formats.md): selfie | sit-down | walk-talk | car | podcast | outdoor-sit | doing | second-camera. The booth shows its filming guidance; a generated performer gets its shot when none is named. '' or null clears it. list target='vocabulary' lists them."),
  look: z.string().nullable().optional().describe("A REAL PERSON's look for the scene: one of the actor's looks by id (cast update_actor looks). '' or null: their default look."),
});

const transitionSchema = z.object({
  // Keep in sync with SceneTransition (core/types.ts) -- the render engine's
  // full vocabulary. The hand-edit API rejecting engine-supported transitions
  // was measured live (shader-gravitational-lens bounced off the add tool
  // while the generate pipeline used it happily).
  type: z.enum([
    "crossfade", "blur-crossfade", "slide-reveal", "zoom-through", "glitch-cut", "morph-wipe", "scale-rotate", "curtain",
    "wipe-left", "wipe-right", "slide-up", "slide-down", "iris", "glass-turn", "match-cut", "whip-pan", "cinematic-zoom", "push",
    "shader-crosswarp", "shader-ripple", "shader-radial", "shader-directional-warp", "shader-burn", "shader-chromatic",
    "shader-lens-distortion", "shader-swirl", "shader-pixelize", "shader-flash-white", "shader-light-leak",
    "shader-gravitational-lens", "shader-thermal", "shader-domain-warp", "shader-ridged-burn", "none",
  ]),
  duration_seconds: z.number(),
}).optional();

/** Word anchors on a component, keyed by the data path they set ("at",
 *  "lines[1].at", "enter.at", "phrases[0].start"): the time lands on that
 *  spoken word -- now when the scene already has its words, and again when a
 *  take lands (the take re-times every anchor). Give a number too, so the
 *  component plays before the words are known. */
const anchorsSchema = z.record(z.object({
  word: z.string(),
  occurrence: z.number().optional(),
  edge: z.enum(["start", "end"]).optional(),
  offset: z.number().optional(),
})).optional().describe("Word anchors by data path ('at', 'lines[1].at', 'enter.at'): {word, occurrence?, edge?, offset?}. The time lands on that spoken word when the scene's words are known (now, or when the take lands); keep a numeric value in the data so it plays before then.");

/** Component 3D pose: the standing tilt, and optionally the ARRIVAL --
 *  the pose it starts in, eased to the standing pose (the object settling
 *  flat, a shadow floor tightening under it). Wrapper level: any
 *  component. */
const poseObject = z.object({
  rotate_x: z.number().optional(),
  rotate_y: z.number().optional(),
  from: z.object({ rotate_x: z.number().optional(), rotate_y: z.number().optional(), scale: z.number().optional() }).optional()
    .describe("The pose the object ARRIVES in (e.g. {rotate_x: 28, rotate_y: -12}); it eases to the standing pose over duration"),
  duration: z.number().optional().describe("Seconds the arrival takes (default 1.2)"),
  at: z.number().optional().describe("Scene seconds the arrival starts (default: the component's entrance)"),
  ease: z.string().optional().describe("GSAP ease for the arrival (default power3.out)"),
  floor: z.boolean().optional().describe("A soft shadow under the object that tightens as it settles (default true when from is set)"),
});
/** A screen pin (core/screen-pin.ts): the component laid out at a real
 *  screen's size and mapped onto four points of the frame -- the corners of
 *  a laptop screen in a photo -- with an optional handheld sway. */
const pinObject = z.object({
  corners: z.array(z.tuple([z.number(), z.number()])).length(4)
    .describe("The screen's corners in the frame, percent [x, y]: top-left, top-right, bottom-right, bottom-left"),
  width: z.number().optional().describe("The width the component lays out at, px (default 1440)"),
  aspect: z.number().optional().describe("The screen's width / height (default 1.6, a 16:10 laptop)"),
  handheld: z.number().min(0).max(1).optional().describe("Handheld sway 0-1; give the photo (pinned past the frame's edges) and its screen the same value so they move as one"),
  region: z.tuple([z.number(), z.number(), z.number(), z.number()]).optional()
    .describe("The part of the screen this component fills, percent of the screen [x, y, width, height]: an app's page in its chrome's content well, both pinned to the same corners"),
});

export const componentSchema = z.object({
  id: z.string(),
  type: z.string(),
  data: z.record(z.unknown()),
  position: positionSchema,
  z_index: z.number().optional(),
  enter: animationSchema,
  exit: animationSchema,
  anchors: anchorsSchema,
  zoom: z.number().optional().describe("CSS zoom on the wrapper (a tall frame sets 1.8 so fixed-pixel type reads on a phone); the box stays where the layout put it"),
  pose: poseObject.optional().describe("3D pose: the standing tilt and, with from, the arrival it eases in from"),
  pin: pinObject.optional().describe("Pin the component onto a screen in a photo: its four corners in the frame (percent), the layout width and aspect, and a handheld sway shared with the photo. Replaces position and pose."),
});

/** A beat: one thought inside a scene's continuous take (see SceneBeat). */
const beatSchema = z.object({
  label: z.string(),
  duration_seconds: z.number(),
  action: z.string(),
  voiceover_text: z.string().optional(),
});

/** Some MCP clients serialize object/null params as JSON strings (the same way
 *  they stringify booleans). Parse a string back to JSON so object-shaped and
 *  nullable params (and their clears) work regardless of client. */
const parseJsonParam = (v: unknown): unknown => {
  if (typeof v !== "string") return v;
  const s = v.trim();
  if (s === "" || s === "undefined") return undefined;
  try { return JSON.parse(s); } catch { return v; }
};

const poseSchema = z.preprocess(parseJsonParam, poseObject.nullable()).optional();
const pinSchema = z.preprocess(parseJsonParam, pinObject.nullable()).optional();

/** Scene audio hints (voiceover text + sync points). */
const audioHintsSchema = z.preprocess(parseJsonParam, z.object({
  voiceover_text: z.string().optional(),
  sync_points: z.array(z.object({ at: z.number(), label: z.string() })).optional(),
}).nullable()).optional();

/** Scene media edits (source-map EDL per media target). Permissive on the
 *  MediaEdit shape -- normally authored in Studio; the API needs set/clear.
 *  Pass null or {} to clear all media edits on the scene. */
const mediaEditsSchema = z.preprocess(parseJsonParam, z.record(z.any()).nullable()).optional();


function ok(data: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
}

function err(msg: string) {
  return { content: [{ type: "text" as const, text: msg }], isError: true as const };
}

/**
 * Which tenant does an MCP tool call act on? Pure decision core -- exported
 * for the tenant-enforcement regression tests.
 * - Authenticated session (extra.authInfo.extra.tenantId set): the SESSION's
 *   tenant, always. The param is ignored on mismatch -- a client must never
 *   be able to act cross-tenant by typing a different tenant_id.
 * - Admin session ("*") or unauthenticated (stdio/dev): the param, which is
 *   then required.
 */
export function effectiveTenant(
  paramTenant: string | undefined,
  authedTenant: string | undefined,
): { tenantId: string } | { error: string } {
  if (authedTenant && authedTenant !== "*") {
    return { tenantId: authedTenant };
  }
  if (paramTenant) return { tenantId: paramTenant };
  return {
    error: authedTenant === "*"
      ? "tenant_id is required for admin-scoped sessions"
      : "tenant_id is required (unauthenticated session)",
  };
}

/** Normalize a cloud-storage SHARE link into a direct-download URL the server
 *  can fetch() as raw bytes. A Drive/Dropbox "share" URL serves an HTML preview
 *  page, not the file -- fetching it would save HTML. Converts the common forms;
 *  returns the URL unchanged when it's already direct or unrecognized. */
export function normalizeDownloadUrl(raw: string): string {
  let u: URL;
  try { u = new URL(raw); } catch { return raw; }
  const host = u.hostname.replace(/^www\./, "");

  // Google Drive: /file/d/<ID>/view  |  ?id=<ID>  ->  uc?export=download&id=<ID>
  if (host === "drive.google.com") {
    const m = u.pathname.match(/\/file\/d\/([^/]+)/);
    const id = m ? m[1] : u.searchParams.get("id");
    if (id) return `https://drive.google.com/uc?export=download&id=${id}&confirm=t`;
  }
  // Google Docs "export?format=" links are already direct; leave them.

  // Dropbox: ?dl=0 / preview links -> force the raw bytes (dl=1)
  if (host === "dropbox.com" || host.endsWith(".dropbox.com")) {
    u.searchParams.set("dl", "1");
    return u.toString();
  }
  // Dropbox CDN already-direct
  if (host === "dl.dropboxusercontent.com") return raw;

  return raw;
}

/** Build the Studio SPA URL for a tenant + project.
 *  When auth is enabled, every Studio/API route is token-gated, so embed a
 *  tenant-scoped token in the link — otherwise the URL 401s on open. The token
 *  is a non-expiring JWT (when SESSION_SECRET is set) or a static AUTH_TOKENS
 *  entry the caller passed; without either, the link is plain (dev mode). */
/** Every path that attaches a speaker file gets the same ingest as the take
 *  page: orientation baked, reframed to the canvas, dialogue loudness. Only
 *  this project's own assets are touched (external URLs pass through). */
async function sanitizeSpeakerClips(project: Project): Promise<Array<{ source: string; ok: boolean; note?: string }>> {
  const out: Array<{ source: string; ok: boolean; note?: string }> = [];
  for (const clip of project.speaker_track?.clips || []) {
    const src = String(clip.source || "");
    if (!src.startsWith(`/assets/${project.tenant_id}/projects/${project.project_id}/assets/`)) continue;
    try {
      const r = await sanitizeTake(resolveVideoPath(src, config.dataDir), project.canvas);
      out.push({ source: src, ok: true, note: [r.rotation_baked ? `rotation ${r.rotation_baked} baked` : "", r.reframed ? `reframed ${r.reframed.from} -> ${r.reframed.to}` : "", r.loudness?.normalized_to_lufs != null ? `${r.loudness.measured_lufs} -> ${r.loudness.normalized_to_lufs} LUFS` : ""].filter(Boolean).join(", ") || undefined });
    } catch (e: any) {
      out.push({ source: src, ok: false, note: e?.message || String(e) });
    }
  }
  return out;
}

/** After a component lands on a built scene: when the scene has its words,
 *  resolve every word anchor on it now (the take re-times them later). */
async function landAnchorsOnWords(project: Project, sceneId: string): Promise<void> {
  const sc = (project.scenes || []).find((x: any) => x.id === sceneId) as any;
  if (!sc?.spine?.words?.length) return;
  const { applySpine } = await import("./core/word-anchors.js");
  applySpine(sc, sc.spine);
  await saveProject(project);
}

function previewUrl(tenantId: string, projectId: string, token?: string): string {
  return withStudioToken(`${config.publicUrl}/studio?tenant=${encodeURIComponent(tenantId)}&project=${encodeURIComponent(projectId)}`, tenantId, token);
}

/** The page a real person records their foundation on (SPEC-real-person.md). */
function foundationUrl(tenantId: string, actorId: string): string {
  return withStudioToken(`${config.publicUrl}/foundation?tenant=${encodeURIComponent(tenantId)}&actor=${encodeURIComponent(actorId)}`, tenantId);
}

/** A page link signed for the tenant, so it opens on a phone with no login. */
function withStudioToken(url: string, tenantId: string, token?: string): string {
  if (isAuthEnabled()) {
    let t = token;
    if (!t && process.env.SESSION_SECRET) {
      try { t = signToken({ email: "studio@media-producer", tenant_id: tenantId }); } catch { /* leave unauthenticated */ }
    }
    if (t) return `${url}&token=${encodeURIComponent(t)}`;
  }
  return url;
}

/** Human ETA suffix from seconds-remaining. */
function fmtEta(s?: number): string {
  if (!s || s <= 0) return "";
  return s < 60 ? `~${s}s left` : `~${Math.round(s / 60)}m left`;
}

/**
 * Build an onProgress callback for runGeneratePipeline that maps the pipeline's
 * 0-100 generation progress into a job's [lo,hi] percent band and writes a live
 * step/detail/ETA onto the job (so callers see per-scene progress, not a frozen bar).
 */
function genProgress(j: { progress?: { step: string; percent: number; detail?: string; etaSeconds?: number } }, lo: number, hi: number) {
  return (p: { step: string; percent: number; detail?: string; etaSeconds?: number }) => {
    const clamped = Math.max(0, Math.min(100, p.percent));
    const percent = Math.round(lo + (clamped / 100) * (hi - lo));
    const eta = fmtEta(p.etaSeconds);
    j.progress = { step: p.step, percent, detail: [p.detail, eta].filter(Boolean).join(" · ") || undefined, etaSeconds: p.etaSeconds };
  };
}

/** Enrich a project response with its live Studio link + the iterate-first
 *  workflow nudge. Studio plays scenes live in the browser (motion included)
 *  with NO render, so edits should be reviewed there before any render job. */
function withStudio<T extends { tenant_id: string; project_id: string }>(project: T) {
  return {
    ...project,
    studio_url: previewUrl(project.tenant_id, project.project_id),
    workflow_hint:
      "Iterate BEFORE rendering: review this edit live in studio_url (plays scenes with motion, no render). " +
      "Proof stills with render{scene_id}. First full motion pass: render{quality:'preview'}. Production render only to ship.",
  };
}

/** What `add` hands back: what was added and the film's scene list, not the
 *  whole project. The project echo carried the full brand kit (dozens of
 *  assets) on every call, so a hand-built 37-scene film overflowed the
 *  caller's context; `get` is there for the whole thing. */
function addedSummary(project: { tenant_id: string; project_id: string; scenes?: Array<{ id: string; duration_seconds: number }> }, added: Record<string, unknown>) {
  const scenes = (project.scenes || []).map((sc) => ({ id: sc.id, duration_seconds: sc.duration_seconds }));
  return {
    status: "added",
    project_id: project.project_id,
    ...added,
    scenes,
    total_seconds: Math.round(scenes.reduce((a, sc) => a + (sc.duration_seconds || 0), 0) * 1000) / 1000,
    studio_url: previewUrl(project.tenant_id, project.project_id),
  };
}

/** Public HTTP URL for a file in a project's output dir (the /output route
 *  serves these unauthenticated -- it's how Studio's Download button works). */
function outputUrl(tenantId: string, projectId: string, filename: string): string {
  return `${config.publicUrl}/output/${encodeURIComponent(tenantId)}/projects/${encodeURIComponent(projectId)}/${encodeURIComponent(filename)}`;
}

/** Latest-render facts for a project: does output.mp4 exist, when was it
 *  written, and is it behind the current edit state. output.mp4 is always
 *  the MOST RECENT completed render (each render overwrites it), so this is
 *  the durable answer to "give me the download link for project X" -- long
 *  after the render job's own response has scrolled away. Same stat logic
 *  as the HTTP /api/render-status route (Studio's Download button). */
export async function renderStatusFields(project: {
  tenant_id: string;
  project_id: string;
  updated_at?: string;
}): Promise<Record<string, unknown>> {
  try {
    const outPath = path.join(projectOutputDir(project.tenant_id, project.project_id), "output.mp4");
    const st = await fs.stat(outPath).catch(() => null);
    if (!st) return { rendered: false };
    const stale = renderIsStale(project.updated_at, st.mtime);
    return {
      rendered: true,
      download_url: outputUrl(project.tenant_id, project.project_id, "output.mp4"),
      rendered_at: st.mtime.toISOString(),
      render_size_bytes: st.size,
      render_stale: stale,
      ...(stale ? { render_hint: "This MP4 predates the project's latest edits -- render again to refresh it, or share it as-is if the difference doesn't matter." } : {}),
    };
  } catch {
    return { rendered: false };
  }
}

/** Enrich a job object with preview_url when tenant and project are known.
 *  Completed render jobs additionally get a public download_url and LOSE the
 *  server-local outputPath: a filesystem path is what led agents to tell
 *  users to "SSH into the server" for their film. Hand back a link instead,
 *  and say out loud that the link is the thing to share. */
export function jobWithPreview(job: Record<string, unknown>): Record<string, unknown> {
  const tenantId = job.tenantId as string | undefined;
  const projectId = job.projectId as string | undefined;
  if (!tenantId || !projectId) return job;
  const out: Record<string, unknown> = { ...job, preview_url: previewUrl(tenantId, projectId) };
  if (job.type === "render" && job.status === "completed" && job.outputPath) {
    out.download_url = outputUrl(tenantId, projectId, path.basename(String(job.outputPath)));
    out.message =
      "Film is ready. Give the user download_url (a direct MP4 link) -- or preview_url, where Studio's Download MP4 button serves the same file. The file is NOT fetched over SSH.";
    delete out.outputPath;
  }
  return out;
}

/**
 * MCP instructions, delivered to EVERY client in the MCP initialize
 * handshake. This is the calling agent's "how to be a good client" -- the
 * knowledge that otherwise gets learned one failure at a time (agents
 * telling users to SSH in for their film, production renders before the
 * storyboard was ever reviewed, generates against an empty brand kit).
 * Keep it a tight page: clients carry it in context all session.
 */
/** The board can be redrafted or edited per scene in these states; a build
 *  or render in flight, and a failed project, are locked. */
const EDITABLE_BOARD_STATES = new Set<string>(["storyboard", "draft", "generated", "rendered"]);

/** Carry the cast fields of a board across a rebuild of it (core/cast-plan.ts):
 *  per scene (by index, or by label when the scene count changed),
 *  performer / performance / cast / actor_clips. */
export function keepCastFields(before: any, after: any): void {
  if (!before || !after) return;
  const was: any[] = before.scenes || [], now: any[] = after.scenes || [];
  const sameShape = was.length === now.length;
  now.forEach((sc, i) => {
    const old = sameShape ? was[i] : was.find((w) => w && w.label && w.label === sc?.label);
    if (!sc || !old) return;
    for (const k of ["performer", "performance", "cast", "actor_clips"]) {
      if (old[k] !== undefined && sc[k] === undefined) sc[k] = old[k];
    }
  });
}

/** The film's WORLD is project-level state written once at generate time;
 *  the update tool re-derives it with the pin (brand palette + seed stay
 *  consistent), stores it, and stamps the saved treatment so builds inherit
 *  it. Shared by the project-level edit and the board edit. */
async function applyWorldPin(project: any, tenantId: string, world: "light" | "dark" | "paper" | "plain" | "sky" | "cream"): Promise<void> {
  const { deriveWorld } = await import("./llm/world.js");
  const kitForWorld = (await loadBrandKit(tenantId).catch(() => null)) || project.brand_kit || { colors: {}, fonts: [] };
  const savedT = project.treatment;
  project.world = deriveWorld({
    brandKit: kitForWorld,
    treatment: savedT,
    visualSystem: { world },
    seedSource: `${tenantId}:${String(savedT?.concept || project.prompt || project.name || "").slice(0, 80)}`,
  });
  if (savedT) savedT.visualSystem = { ...(savedT.visualSystem || {}), world };
}

export const MCP_INSTRUCTIONS = `Media Producer turns prompts into branded films (video/image/deck): code-authored motion graphics, rendered deterministically. Creative direction, storyboarding and quality gates run server-side -- your job is a good brief and the right tool at the right time.

THE GOLDEN WORKFLOW: generate returns a STORYBOARD for video, on purpose. Iterate until right -- spend revisions HERE: feedback redrafts the WHOLE board (minutes); the storyboard tool edits ONE scene. Build ONCE (mode:'full' + project_id), tweak, render. mode:'full' cold = drafts only.

BEFORE GENERATING
- Ask first: audience, goal/CTA, length, which film grammar fits.
- FILM GRAMMARS (what carries the argument; pass film_grammar to pin, omit to let the director choose):
  * launch-film -- few long cinematic scenes, one world.
  * tempo-cut -- product-first montage: driving music, bar-quantized cuts, on-screen type IS the voiceover.
  * hype-cut -- story-first hype: one-bar kinetic type interstitials alternating with longer product beats. Hook-first ads.
  * editorial -- typography-first: huge serif statements alternating with full-bleed proof.
  * data-story -- numbers-as-protagonist: claim -> proof, ONE live-drawing figure per scene; real figures only.
  * canvas-tour -- ONE unbroken shot across a single surface; beats are PLACES, type PERFORMED where it lives.
  * relay -- every beat CARRIED BY AN OBJECT: one becomes the next, or one stays as the through-line; one take.
  * screencast -- the screen carries it: a real recording, a narrator driving the clock (bubble or voice-only). Set by screencast_source.
  * speaker -- a person carries it: full-bleed on camera, graphics over them, voiceover_text holds the spoken lines. Choosable BEFORE a recording exists.
  * creator-cut -- a person explains, the screen PROVES it: each claim names its proof, cut in full-frame and back.
    Real person (both): take(project_id) -> a link the human records on (phone); the job completes when the take lands.
  Choosing: ask what carries the argument.
- FRAME (4th axis; pass frame to pin, omit to infer): 16x9 default | 9x16 Reels/TikTok (top 12%/bottom 18% = platform UI) | 4x5 feed | 1x1. A SIZE, nothing else; never changes the grammar. Instagram ad = 9x16 + any grammar.
- THE OTHER TWO AXES (omit to infer, pass to pin): visual_system {world: light|dark|paper|plain|sky|cream, motion: punchy|calm|cutout-physics, type: grotesk|editorial-serif|typewriter|script, motif:{kind:"cutout", assets, density}} is the LOOK; audio_system {music_mood, voice} is the SOUND. A cutout motif needs sticker assets in the kit -- mint them with generate_clip mode="cutout" (mode="texture": surface tiles).
- Brand comes from the tenant's brand kit. No kit? extract_brand_from_website or upload assets first, or the film is unbranded.
- A recorded screen demo? The Chrome recorder extension (/extension.zip) captures tab + voice and builds it.

REAL MEDIA (planned and fetched AUTONOMOUSLY -- steer it with the brief)
- Per beat the director picks real footage, a generated still, or motion graphics (Pexels, AI stills, Veo: only moving shots stock can't hold; 0-1 a film, ~8s, slow).
- STEER WITH LANGUAGE, not tool calls: "open on real footage of a cluttered desk". To FORCE a generated shot, say "generate this shot" -- that makes it mandatory. Mood-only briefs: motion graphics on UI/data beats, real media on emotional ones.
- TALKING HEADS are explicit by design (a synthetic presenter is the human's call). generate_clip = one Veo clip (quote the line). generate_presenter = a whole script (~60s) as consistent takes, ONE stitched clip. Feed either asset_url back as speaker_source: its voice is the soundtrack, scenes cut on its sentences. reference_image keeps the presenter consistent.

ITERATE CHEAP-TO-EXPENSIVE (never start with a production render)
1. generate mode='storyboard' -> review the beats with the human, adjust, THEN build scenes.
2. Proof one scene as a still: render{scene_id}.
3. Watch motion live in Studio (studio_url on every project response), no render. Send the HUMAN there to review and edit.
4. First full watch: render{quality:'preview'} (fast). Production render only to ship.

EDITING
- revise = a surgical natural-language change to one scene ("make the headline white"). Use it before regenerating.
- add/update/reorder/delete = structural edits. regenerate_asset re-runs one generated image.
- NEVER edit a project while its render job runs.

JOBS AND DELIVERY
- generate and render are async: they return a job_id; poll job{action:'status'} (or wait). Relay progress.
- A completed render job carries download_url (direct MP4) and preview_url (Studio). GIVE THE HUMAN THOSE LINKS; never SSH or server filesystem access.
- Later, get(project_id) / list return rendered, download_url and render_stale (the MP4 predates the latest edits; offer a re-render).

If a scene looks wrong, get{target:'layout'} measures real geometry (boxes, crop math, warnings) -- diagnose before writing a revise.`;

/**
 * Queue a build-scenes-from-storyboard job (generate mode='full' on a
 * storyboarded project). Shared by the MCP generate tool and Studio's
 * "Build scenes" button (POST /api/generate-scenes). Returns null when the
 * project has no usable storyboard (caller decides what that means),
 * {error} when generation cannot start, else {job}.
 */
export async function queueBuildFromStoryboard(
  tenantId: string,
  projectId: string,
  opts: { creativity?: number; film_grammar?: import("./llm/creative-director.js").FilmGrammar; visual_system?: import("./llm/creative-director.js").VisualSystem; max_revisions?: number; voiceover?: boolean; background_music?: boolean; voice?: string } = {},
): Promise<{ job: { id: string } } | { error: string } | null> {
  const project = await loadProject(tenantId, projectId);
  // Any project that HAS a storyboard rebuilds from it. Only 'rendering' is
  // excluded (don't swap scenes mid-render).
  if (!project || !project.storyboard || project.status === "rendering") return null;

  const storyboardPrompt = buildPromptFromStoryboard(project.storyboard);

  // THE FILM'S COMMITTED AXES SURVIVE A REBUILD. The treatment is stored on
  // the project; without reusing it, a storyboard rebuild re-decided the
  // grammar from scratch -- so a component-first film (editorial /
  // canvas-tour) lost its creativity clamp and codegen invented a bespoke
  // component per scene, discarding the library components the storyboard
  // had cast (measured live on "The Ink Line": 5 of 8 scenes came back as
  // scene_scene_00N customs instead of paper-ground + typewriter +
  // pen-script). A caller-passed grammar still wins.
  const savedTreatment = (project as any).treatment as
    | { filmGrammar?: import("./llm/creative-director.js").FilmGrammar;
        visualSystem?: import("./llm/creative-director.js").VisualSystem;
        audioSystem?: import("./llm/creative-director.js").AudioSystem }
    | undefined;
  const rebuildGrammar = opts.film_grammar || savedTreatment?.filmGrammar;

  let llmConfig;
  try {
    llmConfig = llmConfigFromEnv();
  } catch (e: any) {
    return { error: `LLM not configured: ${e.message}` };
  }

  const brandKit = await loadBrandKit(tenantId);
  // A project with a speaker track already HAS its narration (a real
  // recording). Auto-TTS on top of it double-voices the film, and
  // auto-music fights the recording.
  const hasNarration = !!(project.speaker_track && project.speaker_track.clips && project.speaker_track.clips.length);
  // TTS is opt-in, not a storyboard-build default: forcing `!hasNarration`
  // here put phantom voiceover (and its ducking music double-add) on
  // text-as-voiceover grammars like hype-cut/tempo-cut whose storyboards
  // carry no VO lines at all. Default = "the storyboard actually wrote
  // voiceover text"; an explicit opts.voiceover always wins.
  const hasVoText = (project.storyboard.scenes || []).some(
    (s: any) => typeof s.voiceover_text === "string" && s.voiceover_text.trim().length > 0);
  const wantVoiceover = opts.voiceover ?? (hasVoText && !hasNarration);
  const wantMusic = opts.background_music ?? !hasNarration;
  const job = queueJob("generate", tenantId, async (j) => {
    const trace = new TraceBuilder("generate", tenantId, "", storyboardPrompt);
    try {
      j.progress = { step: "generating_from_storyboard", percent: 10 };
      const pipelineResult = await runGeneratePipeline({
        prompt: storyboardPrompt,
        target: "video",
        tenant_id: tenantId,
        llmConfig,
        onProgress: genProgress(j, 10, 95),
        brandKit: brandKit || project.brand_kit,
        canvas: project.canvas,
        creativity: opts.creativity,
        film_grammar: rebuildGrammar,
        // Caller pin wins over the saved treatment -- same precedence the
        // grammar has (a build is the last chance to re-pin the look, e.g.
        // switching a light-mesh film to the plain flat-white world).
        visual_system: opts.visual_system ?? savedTreatment?.visualSystem,
        audio_system: savedTreatment?.audioSystem,
        maxRevisions: opts.max_revisions,
        project_id: project.project_id,
        voiceover: wantVoiceover,
        backgroundMusic: wantMusic,
        voice: opts.voice || project.storyboard!.audio.voice,
        sceneCount: project.storyboard!.scenes.length,
        // BUILD THE BOARD, DON'T REDRAFT IT: the approved storyboard goes in
        // verbatim, and the saved full treatment replaces a fresh concept
        // pass. The prompt round-trip above (buildPromptFromStoryboard) now
        // only serves as fallback context for paths that still need prose.
        presetStoryboard: project.storyboard!,
        presetTreatment: (project as any).treatment,
      });

      // Copy generated scenes, audio, and assets from the new project back to the original storyboarded project
      // Use the in-memory project object from pipelineResult instead of re-loading from disk
      // to avoid race conditions where disk write hasn't completed yet
      const generatedProject = (pipelineResult as any)?.project;
      const newProjectId = generatedProject?.project_id || (pipelineResult as any)?.projectId || (pipelineResult as any)?.project_id;
      if (newProjectId && newProjectId !== projectId) {
        const origProject = await loadProject(tenantId, projectId);
        if (generatedProject && origProject) {
          // THE BED THE FILM WAS CUT AGAINST SURVIVES A REBUILD. The pipeline
          // re-selects music on every build (music-first is how tempo-cut
          // earns its bar grid), so the auto-pick used to silently overwrite
          // a track the user had chosen by hand -- measured live on
          // proj_efc4ae45, where a deliberate swap to the reference film's
          // bed came back reverted, mix settings and all. Generated
          // VOICEOVER is new every build and must come through; the MUSIC
          // lane is the one the human owns.
          // ...but only a bed a PERSON chose (Studio's picker writes
          // project.music; the audio tool's generate_music marks the track
          // chosen). The bed the board drafted with is the pipeline's own
          // pick: kept, it beat the film's generated bed (proj_bd43e545,
          // Oct 8: the Jamendo pick from the storyboard pass shipped).
          const personChose = (origProject.music && origProject.music.source !== "auto") || (origProject.audio?.tracks || []).some((t: any) => t.type === "music" && t.chosen);
          const priorMusic = personChose ? (origProject.audio?.tracks || []).filter((t: any) => t.type === "music") : [];
          // The build ran in a WORKING COPY (a fresh project dir); every
          // reference into it -- b-roll, generated stills, voiceover, the
          // take -- is retargeted to the original, whose files are copied
          // below, so the copy can be removed afterwards instead of
          // lingering as a duplicate "generated" project in the tenant's
          // list (measured live: one stray twin per build of proj_9e650f1a).
          const retarget = <T,>(v: T): T => v === undefined ? v
            : JSON.parse(JSON.stringify(v).split(`/projects/${newProjectId}/`).join(`/projects/${projectId}/`));
          origProject.scenes = retarget(generatedProject.scenes);
          origProject.audio = generatedProject.audio;
          // The working copy's audio tracks reference ITS project dir; the
          // files are copied below, so retarget the sources or the original
          // project plays (and later prunes) another project's files.
          for (const tr of origProject.audio?.tracks || []) {
            if (typeof (tr as any).source === "string") {
              (tr as any).source = (tr as any).source.split(`/projects/${newProjectId}/`).join(`/projects/${projectId}/`);
            }
          }
          if (origProject.music?.source === "none") {
            origProject.audio = { ...(origProject.audio || {}), tracks: (origProject.audio?.tracks || []).filter((t: any) => t.type !== "music") };
            console.log("  Build-from-storyboard: the board says no music bed");
          } else if (wantMusic && priorMusic.length) {
            const rebuilt = (origProject.audio?.tracks || []).filter((t: any) => t.type !== "music");
            origProject.audio = { ...(origProject.audio || {}), tracks: [...priorMusic, ...rebuilt] };
            console.log(`  Build-from-storyboard: kept the project's own music bed (${priorMusic.map((t: any) => t.id).join(", ")}) over the pipeline's re-pick`);
          }
          origProject.assets = retarget(generatedProject.assets);
          // The build fills needs on the storyboard (a fetched clip, a drawn
          // illustration: path + status "provided"); without this the original
          // kept its pre-build board and every need stayed open in Studio.
          if (generatedProject.storyboard) {
            const before: any = origProject.storyboard;
            origProject.storyboard = retarget(generatedProject.storyboard);
            // Who performs each scene is the user's plan, not the writer's:
            // each scene's plan, performances, recast casting and b-roll
            // survive the build (measured live, proj_d872a7e4: the build
            // dropped cast_plan and the film read "Me · Record" again).
            keepCastFields(before, origProject.storyboard);
          }
          origProject.canvas = generatedProject.canvas;
          // Never WIPE a speaker track the user already attached: the
          // pipeline only produces one in speaker-source mode, so an
          // undefined here used to clobber a narration set via `add`.
          if (generatedProject.speaker_track) origProject.speaker_track = retarget(generatedProject.speaker_track);
          origProject.status = "generated";
          origProject.updated_at = new Date().toISOString();
          await saveProject(origProject);

          // Copy component HTML, voiceover audio, and downloaded assets
          // from the working-copy project to the original. Recursive
          // (component dirs can nest) and LOUD on failure -- a silent
          // skip here leaves the original with scenes that reference
          // components it doesn't have (an empty preview).
          const srcDir = projectDir(tenantId, newProjectId);
          const dstDir = projectDir(tenantId, projectId);
          let copyFailed = false;
          for (const subdir of ["components", "voiceover", "assets"]) {
            const srcSub = path.join(srcDir, subdir);
            const dstSub = path.join(dstDir, subdir);
            try {
              await fs.access(srcSub);
            } catch {
              continue; // nothing generated for this subdir
            }
            try {
              await fs.cp(srcSub, dstSub, { recursive: true, force: true });
              console.log(`  Build-from-storyboard: copied ${subdir}/ from ${newProjectId}`);
            } catch (copyErr: any) {
              copyFailed = true;
              console.error(`  Build-from-storyboard: FAILED to copy ${subdir}/ from ${newProjectId}: ${copyErr?.message || copyErr}`);
            }
          }

          console.log(`  Build-from-storyboard: copied ${generatedProject.scenes.length} scenes from ${newProjectId} to ${projectId}`);
          // The working copy has served: remove it (kept only when a copy
          // failed, so nothing the original references is lost), and hand
          // the caller the project it asked to build, not the twin.
          if (copyFailed) {
            console.error(`  Build-from-storyboard: keeping the working copy ${newProjectId} (a copy failed)`);
          } else {
            await deleteProject(tenantId, newProjectId);
            console.log(`  Build-from-storyboard: removed the working copy ${newProjectId}`);
          }
          (pipelineResult as any).project = origProject;
        }
      } else {
        // Pipeline wrote to the same project
        const updated = await loadProject(tenantId, projectId);
        if (updated) {
          updated.status = "generated";
          updated.updated_at = new Date().toISOString();
          await saveProject(updated);
        }
      }

      if (pipelineResult && typeof pipelineResult === "object" && "project_id" in (pipelineResult as any)) {
        j.projectId = (pipelineResult as any).project_id;
      }

      // Scenes the cast plan has an actor generate: their lines read in the
      // actor's voice now, the read their takes will be made to.
      try {
        j.progress = { step: "voices", percent: 97, detail: "Voicing the scenes in the cast's voices" };
        const { voicePlanScenes } = await import("./core/scene-performance.js");
        const voiced = await voicePlanScenes(tenantId, projectId);
        if (voiced.length) console.log(`  Build-from-storyboard: voiced scenes ${voiced.map((x) => x + 1).join(", ")} in the plan's actor's voice`);
      } catch (e: any) { console.warn(`  Build-from-storyboard: voicing the plan failed: ${e?.message || e}`); }

      j.progress = { step: "complete", percent: 100 };
      trace.setOutcome("success");
      return pipelineResult;
    } catch (pipelineErr: any) {
      trace.setOutcome("failed", pipelineErr.message);
      throw pipelineErr;
    } finally {
      trace.finish();
    }
  });
  job.projectId = projectId;
  return { job };
}

/**
 * Queue the storyboard-stage generation job -- fresh boards AND
 * feedback-driven revisions (the golden workflow's iterate loop). ONE
 * path for every caller: the MCP generate tool and Studio's revise
 * endpoint both land here, which is also what guarantees the cards
 * re-photograph on every pass.
 */
export async function queueStoryboardGeneration(params: {
  tenant_id: string;
  prompt: string;
  target?: string;
  project_id?: string;
  feedback?: string;
  canvas_width?: number;
  canvas_height?: number;
  /** The FRAME axis, pinned by the caller (omit -> the director infers). */
  frame?: Frame;
  creativity?: number;
  film_grammar?: import("./llm/creative-director.js").FilmGrammar;
  recipe?: string;
  film_camera?: string;
  visual_system?: import("./llm/creative-director.js").VisualSystem;
  audio_system?: import("./llm/creative-director.js").AudioSystem;
  max_revisions?: number;
  voiceover?: boolean;
  voice?: string;
}): Promise<{ job: { id: string } } | { error: string }> {
  let llmConfig;
  try {
    llmConfig = llmConfigFromEnv();
  } catch (e: any) {
    return { error: `LLM not configured: ${e.message}` };
  }

  const brandKit = await loadBrandKit(params.tenant_id);

  // Build the prompt, incorporating feedback for revisions
  let storyboardPrompt = params.prompt;
  let redraftBrief: string | undefined;
  if (params.project_id && params.feedback) {
    const existingProject = await loadProject(params.tenant_id, params.project_id);
    if (!existingProject) return { error: "Project not found for storyboard revision" };
    // THE BOARD STAYS EDITABLE AFTER THE BUILD: a built or rendered film is
    // rebuilt from its board (generate mode='full' + project_id), so a
    // redraft after a build is the normal loop, not an error (measured live,
    // proj_120bdb3d: one data-only scene edit refused on a rendered film).
    // Only a build or render in flight, or a failed project, is locked.
    if (!EDITABLE_BOARD_STATES.has(existingProject.status)) {
      return { error: `Cannot revise storyboard: project is in '${existingProject.status}' state` };
    }
    // THE REDRAFT CARRIES THE BRIEF (SPEC-briefs.md). Measured live on
    // proj_3ce292de: a redraft handed only the feedback and the previous
    // narrative rewrote the hook and dropped the storyline's burst. Now the
    // prompt is the original brief (or the caller's), what the brief LOCKS,
    // the whole previous board, and then the feedback.
    const brief = String(params.prompt || existingProject.brief || (String(existingProject.prompt || "").startsWith("undefined") ? "" : existingProject.prompt) || "");
    redraftBrief = existingProject.brief || brief;
    const locks = extractBriefLocks(redraftBrief);
    storyboardPrompt = brief;
    const lockBlock = briefLockBlock(locks);
    if (lockBlock) storyboardPrompt += `\n\n${lockBlock}`;
    const prev = previousBoardBlock(existingProject.storyboard);
    if (prev) storyboardPrompt += `\n\n${prev}`;
    storyboardPrompt += `\n\n## Revision Feedback\n${params.feedback}`;
  }

  // Narration-first storyboarding: when the project already carries a
  // real speaker recording, transcribe it and hand the builder the
  // ACTUAL script with timings -- scenes land on spoken sentence
  // boundaries instead of an invented script, and no TTS will be
  // layered on it later (the narration rule).
  if (params.project_id) {
    try {
      const proj0 = await loadProject(params.tenant_id, params.project_id);
      const clip0 = proj0?.speaker_track?.clips?.[0];
      if (clip0?.source && await whisperAvailable()) {
        const audioPath = resolveVideoPath(clip0.source);
        const cacheDir = path.join(projectDir(params.tenant_id, params.project_id), "thumbs");
        const { segments } = await getTranscript(audioPath, cacheDir);
        if (segments.length) {
          const total = segments[segments.length - 1].end;
          const lines: string[] = [];
          let buf: string[] = [];
          let t0 = -1;
          for (const s of segments) {
            const w = s.text.trim();
            if (t0 < 0) t0 = s.start;
            buf.push(w);
            if (/[.?!]$/.test(w)) { lines.push(`[${t0.toFixed(1)}s] ${buf.join(" ")}`); buf = []; t0 = -1; }
          }
          if (buf.length) lines.push(`[${t0.toFixed(1)}s] ${buf.join(" ")}`);
          storyboardPrompt += `\n\n## RECORDED NARRATION (the project's speaker track -- this IS the soundtrack)\n` +
            `Total narration length: ${total.toFixed(1)}s. Scene durations MUST sum to this, and scene cuts MUST land on the sentence boundaries below. ` +
            `Do NOT write new voiceover scripts (no TTS will be generated on top of this recording); each scene's voiceover_text must QUOTE its span of the narration verbatim.\n` +
            lines.join("\n");
          console.log(`  Storyboard: injected recorded narration (${segments.length} words, ${total.toFixed(1)}s)`);
        }
      }
    } catch (e: any) {
      console.warn(`  Storyboard: narration transcript skipped: ${e?.message || e}`);
    }
  }

  // Storyboarding runs the creative director + storyboard builder (two LLM
  // passes) -- well over a connector's tool timeout -- so run it as an async
  // job and return a job_id to poll, same as full generation.
  const sbTarget = (params.target === "component" || params.target === "scene") ? "video" : (params.target || "video") as PipelineTarget;
  const sbJob = queueJob("generate", params.tenant_id, async (j) => {
    j.progress = { step: "storyboarding", percent: 10 };
    const pipelineResult = await runGeneratePipeline({
      prompt: storyboardPrompt,
      target: sbTarget,
      tenant_id: params.tenant_id,
      llmConfig,
      onProgress: genProgress(j, 10, 95),
      brandKit: brandKit || {
        colors: { primary: "#5B21B6", secondary: "#7C3AED", accent: "#A78BFA", background: "#0f172a", surface: "#1e293b", text: "#ffffff", text_muted: "#94a3b8" },
        fonts: [{ family: "Inter", source: "google" as const, weights: [400, 600, 800] }],
        style: { border_radius: "12px", motion: "cinematic" as const },
      },
      // FRAME: explicit pixels > pinned frame > 16x9. When neither is given
      // the director may still infer a frame and the pipeline resizes.
      canvas: canvasFor(params.frame, params.canvas_width, params.canvas_height),
      frame: params.frame,
      recipe: params.recipe,
      film_camera: params.film_camera,
      creativity: params.creativity,
      film_grammar: params.film_grammar,
      visual_system: params.visual_system,
      audio_system: params.audio_system,
      maxRevisions: params.max_revisions,
      project_id: params.project_id,
      voiceover: params.voiceover,
      storyboardOnly: true,
      brief: redraftBrief,
    });
    if (pipelineResult.status === "error") throw new Error(pipelineResult.error || "Storyboard failed");
    let project = pipelineResult.project!;

    // If updating an existing project, copy the storyboard over.
    if (params.project_id && params.project_id !== project.project_id) {
      const origProject = await loadProject(params.tenant_id, params.project_id);
      if (origProject) {
        const scratchId = project.project_id;
        origProject.prompt = project.prompt;
        origProject.storyboard = project.storyboard;
        origProject.status = "storyboard";
        ensureSpeakerNeeds(origProject);
        origProject.updated_at = new Date().toISOString();
        await saveProject(origProject);
        project = origProject;
        // THE REDRAFT RAN IN A SCRATCH PROJECT. Once its board is copied
        // over, the scratch is a stale twin in the tenant's films (measured
        // live: a redraft of proj_4dfaa63e left proj_2f214503). The build
        // path already removes its working copy; this is the same cleanup
        // for a redraft -- unless the board still points into the scratch
        // dir, in which case keeping it is the safe side.
        if (!JSON.stringify(origProject.storyboard || {}).includes(scratchId)) {
          await deleteProject(params.tenant_id, scratchId).catch(() => false);
          forgetProject(params.tenant_id, scratchId);
        } else {
          console.warn(`  Redraft: scratch ${scratchId} kept -- the board still references it`);
        }
      }
    }
    j.projectId = project.project_id;
    // THE TRUE STORYBOARD: render the visual cards for the iterate
    // loop -- real assembled frames, zero LLM calls. Cards failing
    // must never fail the storyboard itself (the text board is still
    // fully usable), so this degrades to a warning.
    let cardsUrl: string | undefined;
    let cardStills: Array<string | null> | undefined;
    try {
      j.progress = { step: "storyboard-cards", percent: 90, detail: "Photographing the storyboard" };
      const outDir = projectOutputDir(params.tenant_id, project.project_id);
      const res = await renderStoryboardCards(project as any, {
        componentLibDir: config.componentLibDir, gsapDir: config.gsapDir, dataDir: config.dataDir,
        tenantComponentLibDir: tenantComponentsDir(params.tenant_id), outDir,
      });
      cardsUrl = outputUrl(params.tenant_id, project.project_id, path.basename(res.sheet));
      cardStills = res.stills.map((s) =>
        s ? outputUrl(params.tenant_id, project.project_id, path.basename(s)) : null);
    } catch (e: any) {
      console.warn(`  storyboard-cards failed (storyboard still usable): ${e?.message}`);
    }
    j.progress = { step: "complete", percent: 100 };
    return {
      status: "storyboard",
      project_id: project.project_id,
      preview_url: previewUrl(params.tenant_id, project.project_id),
      ...(cardsUrl ? { storyboard_cards_url: cardsUrl, scene_still_urls: cardStills } : {}),
      // THE PLAN: the whole film as one table (beat, time, shot, line) --
      // show this to the person first; it is what they react to.
      plan: planMarkdown(project),
      storyboard: project.storyboard,
    };
  });
  return { job: sbJob };
}

/**
 * Queue a SURGICAL scene op (revise one scene in place, or author + insert
 * one new scene) -- the golden workflow's "punch up one panel" move, next
 * to queueStoryboardGeneration's "re-break the whole story". Splice-based:
 * the other scenes stay byte-identical by construction. Cards re-shoot
 * before the job completes so the client's reload sees fresh frames.
 */
export function queueSurgicalSceneOp(
  tenantId: string,
  projectId: string,
  op: import("./llm/storyboard-surgical.js").SurgicalSceneOp,
): { job: { id: string } } | { error: string } {
  // Delete is pure data; only the LLM ops (revise/insert) need a key.
  let llmConfig: any = null;
  if (op.delete_index === undefined) {
    try {
      llmConfig = llmConfigFromEnv();
    } catch (e: any) {
      return { error: `LLM not configured: ${e.message}` };
    }
  }
  const job = queueJob("generate", tenantId, async (j) => {
    j.progress = { step: "scene-revise", percent: 20,
      detail: op.delete_index !== undefined ? "Removing the scene"
        : op.insert_at !== undefined ? "Authoring the new scene" : "Revising the scene" };
    // The writer from load to save holds the film: an edit made while the
    // scene is being written waits, and is not saved over.
    const { project, scene } = await withProjectLock(tenantId, projectId, async () => {
      const project = await loadProject(tenantId, projectId);
      if (!project?.storyboard?.scenes) throw new Error("Project has no storyboard");
      if (!EDITABLE_BOARD_STATES.has(project.status)) {
        throw new Error(`Cannot revise storyboard: project is in '${project.status}' state`);
      }
      let catalog: import("./llm/catalog.js").ComponentCatalogEntry[] | undefined;
      try { catalog = await buildComponentCatalog(config.componentLibDir, tenantComponentsDir(tenantId)); } catch { catalog = undefined; }
      const scene = await reviseDraftSceneSurgical(project, op, llmConfig, catalog);
      project.updated_at = new Date().toISOString();
      try { await castBoardStandIns(project, config.dataDir); } catch (e: any) { console.warn(`  Board stand-ins: ${e?.message || e}`); }
      await saveProject(project);
      return { project, scene };
    });
    j.progress = { step: "storyboard-cards", percent: 75, detail: "Photographing the storyboard" };
    try {
      await renderStoryboardCards(project as any, {
        componentLibDir: config.componentLibDir, gsapDir: config.gsapDir, dataDir: config.dataDir,
        tenantComponentLibDir: tenantComponentsDir(tenantId),
        outDir: projectOutputDir(tenantId, projectId),
      });
    } catch (e: any) {
      console.warn(`  storyboard-cards after surgical op failed (board still usable): ${e?.message}`);
    }
    j.progress = { step: "complete", percent: 100 };
    return { status: "storyboard", project_id: projectId, scene_label: scene.label };
  });
  job.projectId = projectId;
  return { job };
}

/**
 * Re-photograph a draft board's cards after a direct storyboard edit (the
 * MCP update tool), so the stills never lie about the data under them.
 * Fire-and-forget with a short settle delay and a per-project in-flight
 * guard -- an edit burst gets one shoot, and a failure only warns (the
 * text board stays authoritative).
 */
const cardsReshootInFlight = new Set<string>();
export function reshootStoryboardCardsSoon(tenantId: string, projectId: string): void {
  const key = `${tenantId}/${projectId}`;
  if (cardsReshootInFlight.has(key)) return;
  cardsReshootInFlight.add(key);
  setTimeout(async () => {
    try {
      const project = await loadProject(tenantId, projectId);
      // Built or not: the board's stills are shown wherever the board is,
      // and a need provided after the build must show on them too.
      if (project?.storyboard?.scenes?.length) {
        await renderStoryboardCards(project as any, {
          componentLibDir: config.componentLibDir,
          gsapDir: config.gsapDir, dataDir: config.dataDir,
          tenantComponentLibDir: tenantComponentsDir(tenantId),
          outDir: projectOutputDir(tenantId, projectId),
        });
      }
    } catch (e: any) {
      console.warn(`  storyboard-cards refresh failed (board still usable): ${e?.message}`);
    } finally {
      cardsReshootInFlight.delete(key);
    }
  }, 1500);
}

/** The tools that change a film in the call itself (load, edit, save): one
 *  at a time per film. The ones that start a job (generate, render, cast,
 *  storyboard) return at once; the storyboard op, a performance, a take's
 *  attach and matte and the render's status take the lock where they save. */
const FILM_EDIT_TOOLS = new Set(["add", "update", "delete", "reorder", "audio", "edit_speaker"]);

export function createMcpServer(): McpServer {
  const server = new McpServer({
    name: "media-producer-mcp",
    version: "0.1.0",
  }, {
    instructions: MCP_INSTRUCTIONS,
  });

  // Tenant-enforcing tool registrar. The HTTP layer stamps the session's
  // authenticated tenant into req.auth (surfaced here as extra.authInfo);
  // every tool acts on THAT tenant -- params.tenant_id is only honored for
  // admin ("*") or unauthenticated (stdio/dev) sessions. Register every
  // tool through this, never through server.tool directly.
  const tool = (
    name: string,
    description: string,
    schema: Record<string, unknown>,
    handler: (params: any, extra?: any) => any,
  ) =>
    server.tool(name, description, schema as any, (async (params: any, extra: any) => {
      const authed = extra?.authInfo?.extra?.tenantId as string | undefined;
      const resolved = effectiveTenant(params?.tenant_id, authed);
      if ("error" in resolved) return err(resolved.error);
      if (params && params.tenant_id !== resolved.tenantId) {
        if (params.tenant_id) console.warn(`  [mcp] ${name}: tenant_id "${params.tenant_id}" overridden by session tenant "${resolved.tenantId}"`);
        params.tenant_id = resolved.tenantId;
      }
      // An edit to a film holds the film for its whole call: a slow one (a
      // storyboard update re-timing every scene) makes the next edit wait
      // instead of saving the film it loaded before it (core/project-lock.ts).
      if (FILM_EDIT_TOOLS.has(name) && typeof params?.project_id === "string" && params.project_id) {
        return withProjectLock(resolved.tenantId, params.project_id, async () => handler(params, extra));
      }
      return handler(params, extra);
    }) as any);

  // ─────────────────────────────────────────────
  // create - Create a new project
  // ─────────────────────────────────────────────

  tool(
    "create",
    "Create a new media project (video, image, presentation, one-pager, slideshow, gif, social)",
    {
      tenant_id: z.string().optional().describe("Tenant identifier (optional on authenticated sessions -- the session's tenant is used)"),
      name: z.string().describe("Project name. Copying and leaving it out names the copy \"<original> (copy)\"."),
      copy_of: z.string().optional().describe("DUPLICATE an existing project instead of starting empty: its project_id. The copy renders exactly what the original renders -- scenes, storyboard, audio, takes and assets all come along, with every reference re-pointed at the copy. The render itself is not inherited (a copy has never been rendered). Use it before trying an edit you may want to throw away."),
      include_output: z.boolean().optional().describe("copy_of only: also copy the original's rendered mp4 (an archive copy). Default false."),
      format: z.enum(["video", "image", "slideshow", "presentation", "one-pager", "gif", "social", "email-header", "thumbnail"]).optional().describe("Output format"),
      frame: z.enum(["16x9", "9x16", "4x5", "1x1"]).optional().describe("The FRAME axis -- the delivery geometry (default: 16x9). 9x16 for Reels/TikTok/Shorts, 4x5 for feed posts, 1x1 square."),
      film_grammar: z.enum(["launch-film", "tempo-cut", "hype-cut", "editorial", "data-story", "canvas-tour", "relay", "screencast", "speaker", "creator-cut"]).optional().describe("The FILM GRAMMAR, pinned on a board you write yourself (generate sets it from the brief): what carries the argument. speaker / creator-cut = a person carries the film, so the booth records the takes as the speaker (voice-only included) and the board asks for one take per spoken scene; any other grammar makes a camera take a clip on one scene. A recipe implies its grammar."),
      recipe: z.string().optional().describe(RECIPE_DESCRIBE),
      film_camera: z.string().optional().describe(FILM_CAMERA_DESCRIBE),
      fps: z.number().optional().describe("Frames per second for video/slideshow/gif (default: 30)"),
    },
    async (params) => {
      if (params.copy_of) {
        const copy = await duplicateProject(params.tenant_id!, params.copy_of, {
          name: params.name, include_output: params.include_output,
        });
        if (!copy) return err(`Project not found: ${params.copy_of}`);
        console.log(`  Duplicated ${params.copy_of} -> ${copy.project_id} ("${copy.name}")`);
        return ok(copy);
      }
      if (!params.format) return err("format is required (omit it only when copy_of duplicates an existing project)");
      const project = await createProject({
        tenant_id: params.tenant_id,
        name: params.name,
        format: params.format as any,
        frame: params.frame,
        fps: params.fps,
      });
      if (params.film_grammar || params.recipe || params.film_camera) {
        const bad = pinFilmAxes(project, { film_grammar: params.film_grammar, film_camera: params.film_camera, recipe: params.recipe });
        if (bad) return err(bad);
        await saveProject(project);
      }
      return ok(withStudio(project));
    },
  );

  // ─────────────────────────────────────────────
  // get - Get project, brand kit, or component catalog
  // ─────────────────────────────────────────────

  tool(
    "get",
    "Get a project's state, tenant brand kit, a single scene, or a scene's MEASURED layout. Pass project_id for project, 'brand_kit' target for brand kit, project_id + scene_id for a single scene. target='layout' (with project_id + scene_id, optional selector) renders the scene headless and returns real element boxes, container chains, video intrinsic sizes and object-fit crop math, plus plain-English warnings -- use it to diagnose WHY something looks wrong (e.g. \"video runs over the frame\") before writing a revise instruction.",
    {
      tenant_id: z.string().optional(),
      project_id: z.string().optional(),
      scene_id: z.string().optional(),
      target: z.enum(["project", "brand_kit", "job", "jobs", "layout", "motion", "component"]).optional().describe("What to get (default: project). Use 'job' with job_id for single job status, 'jobs' for all tenant jobs, 'layout' for measured scene geometry, 'motion' (with project_id + scene_id) for sampled per-component motion across scene time -- verify 'did the zoom/entrance actually fire' without rendering. 'component' (with component_type) opens one of the TENANT'S OWN components (a web capture or a playground save, listed by list target='components' with tenant: true): its schema, html source and, for a capture, the reference screenshot."),
      component_type: z.string().optional().describe("The tenant component to open (use with target='component')"),
      job_id: z.string().optional().describe("Job ID to check status (use with target='job')"),
      job_type: z.enum(["render", "generate", "take"]).optional().describe("Filter jobs by type (use with target='jobs')"),
      selector: z.string().optional().describe("CSS selector to also measure specific element(s) (use with target='layout')"),
      at_time: z.number().optional().describe("Timeline second to measure at (use with target='layout'; default mid-scene)"),
      samples: z.number().optional().describe("Evenly spaced sample count across the scene (use with target='motion'; default 13, max 40)"),
    },
    async (params) => {
      const target = params.target || "project";

      if (target === "motion") {
        if (!params.project_id || !params.scene_id) return err("project_id and scene_id are required for target='motion'");
        const { inspectSceneMotion } = await import("./core/motion-inspect.js");
        const motion = await inspectSceneMotion({
          tenantId: params.tenant_id,
          projectId: params.project_id,
          sceneId: params.scene_id,
          samples: params.samples,
        });
        return motion.ok ? ok(motion) : err(motion.error || "Motion inspection failed");
      }

      if (target === "component") {
        if (!params.tenant_id || !params.component_type) return err("tenant_id and component_type are required for target='component'");
        const comp = await readTenantComponent(params.tenant_id, params.component_type);
        if (!comp) return err(`No tenant component "${params.component_type}" (list target='components' shows the tenant's own with tenant: true)`);
        const { refPath, source, ...meta } = comp;
        const content: Array<{ type: "text"; text: string } | { type: "image"; data: string; mimeType: string }> = [
          { type: "text", text: JSON.stringify({ ...meta, source_bytes: source.length }, null, 2) },
          { type: "text", text: source },
        ];
        if (refPath) content.push({ type: "image", data: (await fs.readFile(refPath)).toString("base64"), mimeType: "image/png" });
        return { content };
      }

      if (target === "brand_kit") {
        const kit = await loadBrandKit(params.tenant_id);
        return ok(kit || { message: "No brand kit configured" });
      }

      if (target === "layout") {
        if (!params.project_id || !params.scene_id) return err("project_id and scene_id are required for target='layout'");
        const inspection = await inspectSceneLayout({
          tenantId: params.tenant_id,
          projectId: params.project_id,
          sceneId: params.scene_id,
          selector: params.selector,
          atTime: params.at_time,
        });
        return inspection.ok ? ok(inspection) : err(inspection.error || "Layout inspection failed");
      }

      if (target === "job") {
        if (!params.job_id) return err("job_id required for target='job'");
        const job = getJob(params.job_id);
        if (!job) return err("Job not found");
        return ok(jobWithPreview(job as unknown as Record<string, unknown>));
      }

      if (target === "jobs") {
        const jobs = listAllJobs(params.tenant_id, params.job_type);
        return ok(jobs);
      }

      if (!params.project_id) return err("project_id required");

      const project = await loadProject(params.tenant_id, params.project_id);
      if (!project) return err("Project not found");

      if (params.scene_id) {
        const scene = project.scenes.find((s) => s.id === params.scene_id);
        if (!scene) return err("Scene not found");
        return ok(scene);
      }

      return ok({ ...withStudio(project), ...(await renderStatusFields(project)) });
    },
  );

  // ─────────────────────────────────────────────
  // list - List projects or available components
  // ─────────────────────────────────────────────

  tool(
    "list",
    "List projects for a tenant (each with its tags), or available component types. Pass tag to list only the films carrying it. Pass target='components' to see the component catalog. Pass target='vocabulary' for the creator vocabulary (SPEC-creator-formats.md): every option of the four hard concepts -- grammars (film), recipes grouped by viral format (film), settings (scene: where the person is), proof uses (beat: where the proof sits) -- the frames, and the generated shot's camera (film_cameras, shot_moves: SPEC-shot-camera.md). Pass target='samples' for the Sample library: finished marketing work for made-up brands (full-length emails tagged by lifecycle flow, social posts by platform, blogs, landing pages, event pieces), the same for every tenant, like the music and sound libraries. Use a piece by its src: an image component's data.src, an index-reel item's src, or asset-wall (which picks from the library itself).",
    {
      tenant_id: z.string().optional(),
      target: z.enum(["projects", "components", "vocabulary", "samples"]).optional().describe("What to list (default: projects)"),
      samples: z.object({
        kind: z.string().optional().describe("email | social | blog | landing | event | slide"),
        brand: z.string().optional().describe("flowpath | oliva | lumen | bloom | volt | nimbus | mare | bonsai | kiln | atlas | penny | fern"),
        platform: z.string().optional().describe("social: linkedin | instagram | story | tiktok | x | youtube | pinterest"),
        flow: z.string().optional().describe("email: the lifecycle step, e.g. welcome, activation, trial-ending, cart, browse, order, shipping, review, win-back"),
        q: z.string().optional().describe("Words in the title"),
      }).optional().describe("target='samples': narrow the library"),
      tag: z.union([z.string(), z.array(z.string())]).optional().describe("Projects: only films carrying this tag (or every one of these tags)"),
    },
    async (params) => {
      const target = params.target || "projects";

      if (target === "components") {
        const catalog = await listComponentCatalog();
        // The tenant's own captures and saves sit after the library, marked
        // tenant: true -- open one with get target='component'.
        const own = params.tenant_id ? await listTenantComponents(params.tenant_id) : [];
        return ok([...catalog, ...own.map((c) => ({ ...c, tenant: true }))]);
      }
      if (target === "vocabulary") return ok(vocabulary());
      if (target === "samples") return ok(listSamples(params.samples || {}));

      const want = normalizeTags(params.tag ?? []);
      const projects = (await listProjects(params.tenant_id)).filter((p) => want.every((t) => normalizeTags(p.tags).includes(t)));
      // Per-project latest-render facts, so "which of these can I download?"
      // needs no follow-up call per project.
      const enriched = await Promise.all(projects.map(async (p) => ({
        ...p,
        ...(await renderStatusFields({ tenant_id: params.tenant_id!, project_id: p.project_id, updated_at: (p as any).updated_at })),
      })));
      return ok(enriched);
    },
  );

  // ─────────────────────────────────────────────
  // add - Add a scene or component
  // ─────────────────────────────────────────────

  tool(
    "add",
    "Add a scene to a project, or a component to a scene. If scene_id is provided, adds a component to that scene. Otherwise adds a new scene. Answers with what was added and the film's scene list (ids, durations, total); use get for the whole project.",
    {
      tenant_id: z.string().optional(),
      project_id: z.string(),
      scene_id: z.string().optional().describe("If provided, adds a component to this scene"),

      // Scene fields (when adding a scene)
      scene: z.object({
        id: z.string(),
        label: z.string().optional(),
        duration_seconds: z.number(),
        background: z.string().optional(),
        transition_in: transitionSchema,
        entrance: z.enum(["settled", "animated"]).optional().describe("'settled': component entrances are pre-rolled so the cut lands on standing content (editorial fast-cut holds). Default plays entrances normally."),
        locked_camera: z.boolean().optional().describe("true: no ambient drift or dot layer -- the scene's last frame is exactly the next scene's first (relay's continuous take). camera_moves still play."),
        beats: z.array(beatSchema).optional().describe("Beat timeline: the scene's internal thoughts (continuous-take scenes)"),
        components: z.array(componentSchema).default([]),
      }).optional(),
      position: z.number().optional().describe("Insert position for scene (0-based, appends if omitted)"),
      auto_compress: z.boolean().optional().describe("When adding a scene that contains a screen recording, auto-detect the dead 'waiting' stretches and attach a PROPOSED compress-the-waiting media-EDL (idle stretches time-lapsed 8x, active parts at 1x) so Studio opens with it on the timeline, fully editable. Default true; set false to add the raw clip untouched."),

      // Component fields (when adding a component to a scene)
      component: componentSchema.optional(),


      // Speaker track (when setting a speaker track on the project)
      speaker_track: z.object({
        clips: z.array(z.object({
          source: z.string(),
          start: z.number().optional(),
          trim_start: z.number().optional(),
          trim_end: z.number().optional(),
          scene_index: z.number().int().min(0).optional().describe("The scene this clip plays (a film with one take per scene). Omitted: a clip with the same source keeps the scene it had."),
          fit: z.boolean().optional().describe("Time-fit this clip to the film's total duration (single-clip bases). Use when a raw screen recording runs longer than a separately de-silenced narration so the whole walkthrough plays start-to-finish instead of being truncated."),
        })),
      }).optional().describe("Speaker track: continuous speaker video as base layer with content overlaid on top. To show the speaker as PiP inside a component, set the component data prop \"source\" or \"pip_source\" to the string \"speaker\" — the render pipeline resolves it to the actual speaker video path automatically."),
    },
    async (params) => {
      if (params.speaker_track) {
        const project = await loadProject(params.tenant_id, params.project_id);
        if (!project) return err("Project not found");
        project.speaker_track = params.speaker_track as SpeakerTrack;
        const sanitized = await sanitizeSpeakerClips(project);
        await saveProject(project);
        return ok({ message: "Speaker track set", speaker_track: project.speaker_track, sanitized });
      }

      if (params.scene_id && params.component) {
        // Adding a component to a scene
        const project = await addComponent(
          params.tenant_id,
          params.project_id,
          params.scene_id,
          params.component as SceneComponent,
        );
        if (!project) return err("Project or scene not found");
        await landAnchorsOnWords(project, params.scene_id);
        // A sticker named from the house library: a name it lacks is drawn
        // now, in the house style, so the preview finds it.
        const stk = await ensureStickerFiles(config.dataDir, [params.component as any], await loadBrandKit(params.tenant_id).catch(() => null)).catch((e: any) => ({ minted: [], failed: [{ name: "?", error: String(e?.message || e) }] }));
        const addedComp = { scene_id: params.scene_id, component_id: (params.component as SceneComponent).id };
        if (stk.minted.length || stk.failed.length) return ok({ ...addedSummary(project, addedComp), stickers: stk });
        return ok(addedSummary(project, addedComp));
      }

      if (params.scene) {
        // Adding a scene
        const project = await addScene(
          params.tenant_id,
          params.project_id,
          params.scene as Scene,
          params.position,
        );
        if (!project) return err("Project not found");
        // Auto-propose compress-the-waiting on any screen recording in the new
        // scene: detect dead stretches and attach a PROPOSED media-EDL so Studio
        // opens with the time-lapse already on the timeline (fully editable).
        if (params.auto_compress !== false) {
          const addedId = (params.scene as Scene).id;
          const added = project.scenes.find((s) => s.id === addedId);
          if (added) {
            try {
              // Fit the compression to the narration length when the project
              // has a voiceover: the talk track IS the film's real length, so
              // solve the idle-rate to land the video on it (no frozen tail).
              const vo = (project.audio?.tracks || []).find((t: any) => t.type === "voiceover" && t.source);
              const targetDuration = vo ? await probeMediaDuration(vo.source, config.dataDir) : 0;
              const res = await proposeSceneCompression(added, {
                dataDir: config.dataDir,
                targetDuration: targetDuration > 0.5 ? targetDuration : undefined,
              });
              if (res.applied.length) {
                await saveProject(project);
                console.log(`  auto-compress: ${addedId}: ${res.applied.map((a) => `${a.target} ${a.source_duration}s->${a.output_duration}s @${a.idle_rate}x (${a.idle_ranges} idle)`).join(", ")}${res.scene_duration ? ` | scene->${res.scene_duration}s${targetDuration > 0.5 ? ` (fit to ${Math.round(targetDuration)}s VO)` : ""}` : ""}`);
              }
            } catch (e: any) {
              console.warn(`  auto-compress skipped for scene ${addedId}: ${e?.message || e}`);
            }
          }
        }
        return ok(addedSummary(project, { scene_id: (params.scene as Scene).id }));
      }

      return err("Provide either 'scene' (to add a scene), 'scene_id' + 'component' (to add a component)");
    },
  );

  // ─────────────────────────────────────────────
  // update - Update project, scene, or component
  // ─────────────────────────────────────────────

  tool(
    "update",
    "Update a project, scene, component, or storyboard. Infers target from which IDs are provided. Use provide_asset to upload assets for a storyboard scene. Use storyboard to directly edit the storyboard.",
    {
      tenant_id: z.string().optional(),
      project_id: z.string(),
      scene_id: z.string().optional(),
      component_id: z.string().optional(),
      anchors: anchorsSchema,

      // Project-level updates
      name: z.string().optional(),
      canvas: z.object({
        width: z.number().optional(),
        height: z.number().optional(),
        frame: z.enum(["16x9", "9x16", "4x5", "1x1"]).optional(),
        recipe: z.string().optional().describe(RECIPE_DESCRIBE),
        fps: z.number().optional(),
        background: z.string().optional(),
      }).optional(),
      film_grammar: z.enum(["launch-film", "tempo-cut", "hype-cut", "editorial", "data-story", "canvas-tour", "relay", "screencast", "speaker", "creator-cut"]).optional().describe("The FILM GRAMMAR, pinned on a board you write yourself (generate sets it from the brief): what carries the argument. speaker / creator-cut = a person carries the film, so the booth records the takes as the speaker (voice-only included) and the board asks for one take per spoken scene; any other grammar makes a camera take a clip on one scene. A recipe implies its grammar."),
      film_camera: z.string().optional().describe(FILM_CAMERA_DESCRIBE),
      status: z.enum(["draft", "storyboard", "generated", "rendering", "rendered", "failed"]).optional(),
      world: z.enum(["light", "dark", "paper", "plain", "sky", "cream"]).optional().describe("Re-derive and store the film's WORLD (the continuous ground every scene sits on): light (airy mesh), dark (cinematic), paper (print sheet), plain (FLAT brand-white, no backdrop at all), sky (cumulus clouds drifting on the brand color; type floats, the product sits on white cards), cream (flat warm editorial cream with a soft centre glow -- the st-statement canvas under every scene). Project-level; storyboard cards re-photograph on the new world, and builds inherit it."),

      // Scene-level updates
      label: z.string().optional(),
      duration_seconds: z.number().optional(),
      background: z.string().optional(),
      transparent_background: z.union([z.boolean(), z.enum(["true", "false"])]).transform((v) => v === true || v === "true").optional().describe("Speaker films: whether this scene composites OVER the camera (true = transparent, camera shows through -- floating content) or covers it (false = opaque, e.g. a full-frame screencast with the camera only in a PiP). When a speaker_track is set, scenes default to transparent unless this is explicitly false. Set false for an opaque full-frame screencast that should hide the camera base except in its PiP bubble. (Accepts a boolean or the strings \"true\"/\"false\" -- some MCP clients serialize booleans as strings.)"),
      transition_in: transitionSchema,
      entrance: z.enum(["settled", "animated"]).optional().describe("'settled': component entrances are pre-rolled so the cut lands on standing content (editorial fast-cut holds). 'animated' (default) plays entrances normally."),
      clear_quality: z.boolean().optional().describe("Scene: true dismisses the scene's critique report (the 'N unresolved' badge) when it no longer describes the scene -- e.g. its custom graphic was removed by hand."),
      locked_camera: z.boolean().optional().describe("Scene: true locks the frame -- no ambient drift or dot layer, so scene joins land on identical frames (relay's continuous take). camera_moves still play."),
      motion_physics: z.enum(["punchy", "calm", "cutout-physics", "hand-drawn"]).nullable().optional().describe("The scene's physics contract (same shape as entrance -- a film-level fact stamped per scene). 'cutout-physics' steps element motion at 12fps like stop-motion while the camera stays smooth, and adds the sub-pixel ink boil -- most of the print feel on a paper world. 'hand-drawn' is a hand-made brand film: a pure fade becomes a cut and everything moves on twos (15 poses a second). A move that also fades keeps its motion. 'calm' takes the overshoot out of every entrance and move (back / elastic / bounce eases become power eases): settle, never bounce. Generated films get it from visual_system.motion; hand-built scenes had NO way to switch it on. Pass null to clear."),
      beats: z.array(beatSchema).optional().describe("Replace the scene's beat timeline"),
      content_region: z.object({
        side: z.enum(["left", "right"]),
        width: z.string(),
        offset: z.string().optional(),
      }).nullable().optional().describe("Confine the scene's components to one side of the frame (speaker films). Pass null to clear it so the scene lays out full-frame."),
      camera_moves: z.array(z.object({
        at: z.number(),
        type: z.enum(["zoom", "pan", "rotate", "reset"]),
        target: z.string().optional(),
        anchor: z.string().optional().describe("'componentId.anchorName' — frame a component's [data-anchor] region (preferred over raw x/y)"),
        w: z.number().optional(),
        h: z.number().optional(),
        x: z.number().optional(),
        y: z.number().optional(),
        scale: z.number().optional(),
        angle: z.number().optional(),
        duration: z.number().optional(),
        hold: z.number().optional(),
        return: z.boolean().optional(),
        ease: z.string().optional(),
      })).nullable().optional().describe("Deterministic scene-camera moves (zoom/pan/rotate at a time+point). Pass null to clear."),
      media_edits: mediaEditsSchema.describe("Scene media source-maps (EDL) keyed by media target selector (e.g. 'screencast' or 'video[src*=\"cam.mp4\"]'). Normally authored in Studio; here you can replace the whole map or clear it. Pass null or {} to remove ALL media edits on the scene (drops the media lane)."),
      audio_hints: audioHintsSchema.describe("Scene audio hints (voiceover_text + sync_points). Pass null to clear."),

      // Component-level updates
      data: z.record(z.unknown()).optional(),
      position: positionSchema,
      z_index: z.number().optional(),
      enter: animationSchema,
      exit: animationSchema,
      pin: pinSchema.describe("Pin the component onto a screen in a photo (a laptop on a desk): corners [[x,y] x4, percent, TL TR BR BL], width (layout px, default 1440), aspect (default 1.6), handheld 0-1 (the same on the photo, pinned past the frame edges, so both sway as one), region [x,y,w,h] percent of the screen (a page inside an app shell on the same corners). Replaces position and pose. Pass null to clear."),
      pose: poseSchema.describe("Component 3D pose: the standing tilt (rotate_x / rotate_y degrees) and, with from, the ARRIVAL it eases in from (the naano landing page: from {rotate_x: 28, rotate_y: -12} to flat over 1.2 s, a shadow floor under it). Pass null to clear."),

      // Overlay-level updates

      // Speaker track update
      speaker_track: z.object({
        clips: z.array(z.object({
          source: z.string(),
          start: z.number().optional(),
          trim_start: z.number().optional(),
          trim_end: z.number().optional(),
          scene_index: z.number().int().min(0).optional().describe("The scene this clip plays (a film with one take per scene). Omitted: a clip with the same source keeps the scene it had."),
          fit: z.boolean().optional().describe("Time-fit this clip to the film's total duration (single-clip bases). Use when a raw screen recording runs longer than a separately de-silenced narration so the whole walkthrough plays start-to-finish instead of being truncated."),
        })).optional(),
        volume: z.number().min(0).max(1).optional().describe("The voice's level in the film, 0-1 (default 1, the take as normalised). Pass alone ({volume: 0.7}) to change only the level; the clips are kept."),
      }).nullable().optional().describe("Update speaker track configuration. To show the speaker as PiP inside a component, set the component data prop \"source\" or \"pip_source\" to \"speaker\" — resolved automatically at render time. Pass null (or an empty clips array) to CLEAR the speaker track. {volume} alone sets the voice's level and keeps the clips."),

      tags: z.array(z.string()).optional().describe("Project: the film's whole TAG list for the library (free-form, e.g. ['analytics', 'creator ad']); [] clears. Not an edit to the film."),
      add_tags: z.array(z.string()).optional().describe("Project: tags to add to the film (kept with the ones it has)."),
      remove_tags: z.array(z.string()).optional().describe("Project: tags to take off the film."),
      // Some MCP clients send an array they have no schema for as a JSON
      // string; accept that form too (as booleans are accepted as strings).
      fonts: z.preprocess((v) => { if (typeof v !== "string") return v; try { return JSON.parse(v); } catch { return v; } }, z.array(z.object({
        family: z.string(),
        source: z.enum(["google", "custom", "system"]).optional(),
        weights: z.array(z.number()).optional(),
        url: z.string().optional(),
      })).min(1)).optional().describe("Project: THIS film's fonts, in order (the first is the face every mockup and `font: 'brand'` type uses), e.g. [{family: 'Inter', weights: [400, 500, 600, 700]}]. A face that is not on Google Fonts loads from its file: source 'custom' with url = the font uploaded to the brand kit (upload asset_type 'font'), weights = the weight the file draws (one value) or its range (variable). Type components name a face with font: '<family>'. Edits the film's own copy of the brand kit; the tenant kit and other films are untouched."),
      sfx_palette: z.record(z.enum(["attention", "transition", "tension", "payoff", "right", "wrong", "comedy"]), z.string()).nullable().optional()
        .describe("The film's SOUND PALETTE: the one sound each job plays (e.g. {transition: 'camera-flash', payoff: 'gen-impact-1a2b3c'}); every cue with that role plays it. Merged into the current palette; null clears it (house defaults). Re-points the film's role cues at once."),

      // Storyboard modifications (direct edits, no LLM)
      storyboard: z.object({
        narrative: z.string().optional(),
        estimated_duration: z.number().optional(),
        audio: z.object({
          music_mood: z.string().optional(),
          voice: z.string().optional(),
          pacing: z.enum(["slow", "moderate", "fast"]).optional(),
        }).optional(),
        scenes: z.array(z.object({
          index: z.number().optional().describe("Index of existing scene to update. Omit to append a new scene."),
          label: z.string().optional(),
          purpose: z.string().optional(),
          template: z.string().optional(),
          voiceover_text: z.string().optional(),
          duration_seconds: z.number().optional(),
          visual_notes: z.string().optional(),
          shot: z.string().optional().describe("The plan table's one line for this scene: what fills the frame, in plain words. Empty string hands the cell back to the visual notes."),
          shot_move: z.string().optional().describe(`The CAMERA MOVE of this scene's generated shot (SPEC-shot-camera.md): its AI presenter's take and its gen_video clip. ${SHOT_MOVES.map((m) => m.id + (m.speaking ? "" : "*")).join(" | ")} (* not on a speaking shot: lip sync and the face do not hold). Omitted on a performed scene: its setting's move. "" clears it.`),
          sfx: z.array(z.object({
            at: z.union([z.number(), z.string(), z.object({ word: z.string(), occurrence: z.number().optional(), edge: z.enum(["start", "end"]).optional(), offset: z.number().optional() })]).describe("Scene seconds, or the word it lands on: \"@emails\" / {word, edge, offset}"),
            id: z.string().optional().describe("A sound: a house name (ding, thud, pop, whoosh-soft, whoosh-fast, click, tick, swell, riser, deflate, camera-shutter, keyboard, paper-drop, monkey, attention, camera-flash, riser-metal, right, wrong, boom, bass-impact) or an id from action='search_sfx'. Omit when role is set."),
            role: z.enum(["attention", "transition", "tension", "payoff", "right", "wrong", "comedy"]).optional().describe("The sound's JOB; the film's palette (project sfx_palette, else the house default) picks the sound, the same one for every cue with that job"),
            lands: z.boolean().optional().describe("`at` is where the sound ENDS (a riser building into its moment). Default true for role 'tension'."),
            volume: z.number().optional().describe("0-1, default 0.8"),
          })).optional().describe("Replace this scene's SOUND CUES: point sounds tied to moments on screen, on the Effects lane beside the camera moves; they re-time with the words. Pass [] to clear. Beds (music, room tone) stay on the audio tracks. SOUND JOBS (the house style): give a cue a role instead of a sound and the film's palette picks it, the same sound for the same job every time -- attention (FAHHH: the hook's first beat, once), transition (camera flash: on a hard cut or a card slamming in -- every one the same), tension (metallic riser: builds INTO the payoff; its `at` is where it LANDS), payoff (bass impact: the hype hit on the payoff itself, right where the riser lands), right / wrong (a correct chime / a buzzer: do vs don't, fact vs myth), comedy (boom: the gag beat). Pick TWO OR THREE jobs for the whole film and use each the same way every time -- consistency reads as a style; a different sound on every beat is noise."),
          components: z.array(z.object({
            type: z.string().describe("A library component type (see the catalog), e.g. kinetic-text, card-fan, checklist-toggles"),
            data: z.record(z.unknown()).optional(),
            position: positionSchema,
            z_index: z.number().optional(),
            enter: animationSchema,
            exit: animationSchema,
            anchors: z.record(z.unknown()).optional(),
            pose: poseObject.optional().describe("3D pose: the standing tilt and, with from, the arrival it eases in from"),
          })).optional().describe("Replace this scene's CAST on the board, deterministically: the full list of components in stack order (type + data; a position is honored by the build, an unplaced component is laid out by it). Omit to keep the cast; pass [] to clear it. Works before any build -- a built film is rebuilt from the board with generate mode='full'. A scene template on the scene is dropped unless scene_template is passed too."),
          scene_template: z.object({ type: z.string(), data: z.record(z.unknown()).optional() }).nullable().optional().describe("Set the scene's template (a full-frame card such as st-logo-close) or pass null to drop it."),
          transparent_background: z.union([z.boolean(), z.enum(["true", "false"])]).transform((v) => v === true || v === "true").optional().describe("Person films: false makes this a full graphic beat -- the person's VOICE carries on over it but the picture is the cast (a split of two phones, a full-screen flow); true (the default on a person film) puts the cast over the person."),
          performer: planSchema.nullable().optional().describe("Who performs THIS scene, how and where (same fields as cast_plan; actor null = me; '' puts a field back to its default). null clears the scene's plan. Nothing is made."),
          transition_in: transitionSchema.describe("The cut INTO this scene, kept on the board so a rebuild keeps it: a named transition with duration_seconds, or type 'none' for a hard cut (the render's default is a half-second crossfade)."),
          assets: z.array(z.object({
            type: z.enum(["screenshot", "screen_recording", "stock_footage", "mockup", "illustration", "camera_video"]),
            description: z.string(),
            status: z.enum(["needed", "provided"]).optional(),
            path: z.string().optional(),
            use: z.enum(["cutaway", "card", "split", "clip"]).optional(),
            priority: z.enum(["critical", "recommended", "nice_to_have"]).optional(),
            at: z.number().optional(),
            until: z.number().optional(),
          })).optional().describe("Replace this scene's NEEDS on the board, deterministically: the full list of assets the scene asks for. Pass [] when the cast IS the plan (a library stand-in for a screen nobody will record) -- an open screen need would otherwise cast a slate over it. Omit to keep the needs."),
        })).optional(),
        cast_plan: planSchema.nullable().optional().describe("Set WHO performs, HOW and WHERE on EVERY scene at once (speaker / creator-cut films) -- written into each scene's own plan, nothing kept on the film: {actor (a cast actor id; null = me), how: record | recast | generate, engine (recast: higgsfield = Genjutsu, kling, heygen, runway; generate: seedance, heygen; omitted = the best for the actor), location (generate with Seedance: a location id), setting (where the person is: selfie, sit-down, walk-talk, car, podcast, outdoor-sit, doing, second-camera -- the booth guidance and a generated shot)}. Only the fields you pass change ('' puts one back to its default); null clears every scene's plan. For one scene use scenes[].performer. NOTHING IS MADE: scenes whose take no longer matches show state 'stale' (cast action='scenes') until performed again."),
        remove_scenes: z.array(z.number()).optional().describe("Indices of storyboard scenes to remove"),
        reorder_scenes: z.array(z.number()).optional().describe("Current indices in desired order"),
      }).optional().describe("Direct storyboard edits. Partial updates -- only fields you pass get changed. Works in the storyboard state. scenes[].components sets a scene's cast deterministically (no writer)."),

      // Asset provision
      provide_asset: z.object({
        scene_index: z.number(),
        asset_index: z.number(),
        path: z.string(),
      }).optional().describe("Provide an asset for a storyboard scene. Updates status from 'needed' to 'provided'."),
    },
    async (params) => {
      // ── Tags alone: a library label, not an edit to the film ──
      // (updated_at stays, so tagging never marks a render stale).
      const tagKeys = ["tags", "add_tags", "remove_tags"];
      const given = Object.keys(params).filter((k) => (params as any)[k] !== undefined && k !== "tenant_id" && k !== "project_id");
      const tagsGiven = given.some((k) => tagKeys.includes(k));
      // The film's tags after this call: tags replaces, add_tags / remove_tags
      // adjust. Every branch that saves the project applies it -- a storyboard
      // edit sent with tags used to drop the tags and still report "updated".
      const nextTags = (current: unknown): string[] => {
        let next = params.tags !== undefined ? normalizeTags(params.tags) : normalizeTags(current);
        if (params.add_tags) next = normalizeTags([...next, ...params.add_tags]);
        if (params.remove_tags) { const drop = normalizeTags(params.remove_tags); next = next.filter((t) => !drop.includes(t)); }
        return next;
      };
      const setTags = (project: any) => { const next = nextTags(project.tags); if (next.length) project.tags = next; else delete project.tags; };
      if (given.length && given.every((k) => tagKeys.includes(k))) {
        const project = await loadProject(params.tenant_id, params.project_id);
        if (!project) return err("Project not found");
        const next = nextTags(project.tags);
        await updateProject(params.tenant_id!, params.project_id, { tags: next });
        forgetProject(params.tenant_id!, params.project_id);
        return ok({ status: "updated", project_id: params.project_id, tags: next });
      }
      // ── Storyboard modifications ──
      if (params.storyboard || params.provide_asset) {
        const project = await loadProject(params.tenant_id, params.project_id);
        if (!project) return err("Project not found");

        if (params.storyboard) {
          if (!project.storyboard) {
            // Create a new storyboard from scratch
            project.storyboard = {
              narrative: params.storyboard.narrative || "",
              scenes: [],
              audio: {
                music_mood: params.storyboard.audio?.music_mood || "corporate",
                ...(params.storyboard.audio?.voice ? { voice: params.storyboard.audio.voice } : {}),
                pacing: (params.storyboard.audio?.pacing as any) || "moderate",
              },
              estimated_duration: params.storyboard.estimated_duration || 0,
            };
          }

          // Merge top-level fields
          if (params.storyboard.narrative !== undefined) project.storyboard.narrative = params.storyboard.narrative;
          if (params.storyboard.estimated_duration !== undefined) project.storyboard.estimated_duration = params.storyboard.estimated_duration;
          if (params.storyboard.audio) {
            if (params.storyboard.audio.music_mood !== undefined) project.storyboard.audio.music_mood = params.storyboard.audio.music_mood;
            if (params.storyboard.audio.voice !== undefined) project.storyboard.audio.voice = params.storyboard.audio.voice;
            if (params.storyboard.audio.pacing !== undefined) project.storyboard.audio.pacing = params.storyboard.audio.pacing;
          }

          // Remove scenes (process before adds/updates, use descending order)
          // (takes and speaker clips follow their scenes -- core/film-plan.ts)
          if (params.storyboard.remove_scenes?.length) {
            removeBoardScenes(project, params.storyboard.remove_scenes);
          }

          // Reorder scenes
          if (params.storyboard.reorder_scenes?.length) {
            reorderBoard(project, params.storyboard.reorder_scenes);
          }

          // Update or append scenes
          if (params.storyboard.scenes?.length) {
            for (const sceneUpdate of params.storyboard.scenes) {
              if (sceneUpdate.index !== undefined && sceneUpdate.index < project.storyboard.scenes.length) {
                // Update existing scene
                const existing = project.storyboard.scenes[sceneUpdate.index];
                if (sceneUpdate.label !== undefined) existing.label = sceneUpdate.label;
                if (sceneUpdate.purpose !== undefined) existing.purpose = sceneUpdate.purpose;
                if (sceneUpdate.template !== undefined) existing.template = sceneUpdate.template;
                if (sceneUpdate.voiceover_text !== undefined) existing.voiceover_text = sceneUpdate.voiceover_text;
                if (sceneUpdate.duration_seconds !== undefined) existing.duration_seconds = sceneUpdate.duration_seconds;
                if (sceneUpdate.visual_notes !== undefined) existing.visual_notes = sceneUpdate.visual_notes;
                if (sceneUpdate.sfx !== undefined) {
                  const cues = normalizeSoundCues(sceneUpdate.sfx, (project as any).sfx_palette);
                  if (cues.length) existing.sfx = cues; else delete existing.sfx;
                  // The built scene plays the same sounds (a board edit on a
                  // built film is heard without a rebuild).
                  const builtSc: any = project.scenes?.[sceneUpdate.index];
                  if (builtSc) { if (cues.length) builtSc.sfx = JSON.parse(JSON.stringify(cues)); else delete builtSc.sfx; }
                }
                if (sceneUpdate.shot !== undefined) {
                  if (sceneUpdate.shot.trim()) existing.shot = sceneUpdate.shot.trim(); else delete existing.shot;
                }
                // A person film's scene is spoken: only the gentle moves.
                if (sceneUpdate.shot_move !== undefined) {
                  try { setShotMove(existing, sceneUpdate.shot_move, personCarries((project as any).treatment?.filmGrammar)); }
                  catch (e: any) { return err(e.message); }
                }
                // The cast, set directly: the whole list replaces what the
                // writer put there; a template would cover it, so it goes
                // unless the caller sets one in the same edit.
                if (sceneUpdate.components !== undefined) {
                  existing.components = sceneUpdate.components as any;
                  if (sceneUpdate.scene_template === undefined) delete existing.scene_template;
                }
                if (sceneUpdate.scene_template !== undefined) {
                  if (sceneUpdate.scene_template === null) delete existing.scene_template;
                  else existing.scene_template = { type: sceneUpdate.scene_template.type, data: sceneUpdate.scene_template.data || {} };
                }
                if (sceneUpdate.transition_in !== undefined) existing.transition_in = sceneUpdate.transition_in as any;
                if (sceneUpdate.transparent_background !== undefined) (existing as any).transparent_background = sceneUpdate.transparent_background;
                // The needs, set directly: what the scene asks for is the
                // caller's list, whole; [] means the cast is the plan.
                if (sceneUpdate.assets !== undefined) {
                  existing.assets = sceneUpdate.assets.map((a: any) => ({ ...a, status: a.status || "needed", priority: a.priority || (a.type === "camera_video" ? "critical" : "recommended") })) as any;
                }
                // SET BY HAND: a cast or needs list written directly is the
                // plan -- the build's recipe passes, slates and b-roll fetch
                // leave this scene as it is (measured live, proj_b7fa998e: a
                // mock swapped for a "screen recording needed" slate, a stock
                // clip stacked over the chosen b-roll, cleared needs re-added).
                if (sceneUpdate.components !== undefined || sceneUpdate.assets !== undefined) (existing as any).hand_set = true;
              } else {
                // Append new scene
                project.storyboard.scenes.push({
                  label: sceneUpdate.label || "New Scene",
                  purpose: sceneUpdate.purpose || "",
                  template: sceneUpdate.template || "C1",
                  voiceover_text: sceneUpdate.voiceover_text,
                  duration_seconds: sceneUpdate.duration_seconds || 5,
                  assets: (sceneUpdate.assets || []).map((a: any) => ({ ...a, status: a.status || "needed", priority: a.priority || (a.type === "camera_video" ? "critical" : "recommended") })) as any,
                  visual_notes: sceneUpdate.visual_notes || "",
                  ...(sceneUpdate.transition_in !== undefined ? { transition_in: sceneUpdate.transition_in as any } : {}),
                  ...(sceneUpdate.components !== undefined ? { components: sceneUpdate.components as any } : {}),
                  ...(sceneUpdate.scene_template ? { scene_template: { type: sceneUpdate.scene_template.type, data: sceneUpdate.scene_template.data || {} } } : {}),
                  ...(sceneUpdate.components !== undefined || sceneUpdate.assets !== undefined ? { hand_set: true } : {}),
                } as any);
              }
            }
          }

          // The cast plan: the film's and each scene's (core/cast-plan.ts).
          const planScenes = (params.storyboard.scenes || []).filter((u: any) => u.performer !== undefined && u.index !== undefined).map((u: any) => ({ index: u.index as number, performer: u.performer }));
          if (params.storyboard.cast_plan !== undefined || planScenes.length) {
            const { applyPlanEdit } = await import("./core/cast-plan.js");
            try { await applyPlanEdit(params.tenant_id, project, { cast_plan: params.storyboard.cast_plan as any, scenes: planScenes }); }
            catch (e: any) { return err(e?.message || String(e)); }
          }

          // Recalculate estimated duration
          project.storyboard.estimated_duration = project.storyboard.scenes.reduce(
            (sum, s) => sum + s.duration_seconds, 0
          );

          // A BOARD EDIT DOES NOT UNBUILD THE FILM. This used to knock every
          // project back to "storyboard", so editing the board of a built --
          // or RENDERED -- film relabelled it a board and lost that it had
          // ever been made. Staleness is already derived (render_stale
          // compares the mp4's mtime against updated_at), so the status does
          // not need to carry it. Only a film that has not been built yet
          // moves forward into the board state.
          if (project.status === "draft") project.status = "storyboard";
        }

        // Asset provision
        if (params.provide_asset) {
          if (!project.storyboard) return err("Project has no storyboard");
          const { scene_index, asset_index, path } = params.provide_asset;
          if (scene_index < 0 || scene_index >= project.storyboard.scenes.length) {
            return err(`Invalid scene_index: ${scene_index}`);
          }
          const scene = project.storyboard.scenes[scene_index];
          if (asset_index < 0 || asset_index >= scene.assets.length) {
            return err(`Invalid asset_index: ${asset_index}`);
          }
          scene.assets[asset_index].status = "provided";
          scene.assets[asset_index].path = path;
        }

        // A world pin sent with a board edit lands in the same call (this
        // branch returns before the project-level edits below; measured:
        // world:"sky" beside a scenes edit did nothing).
        if (params.world !== undefined) await applyWorldPin(project, params.tenant_id, params.world);
        try { await castBoardStandIns(project, config.dataDir); } catch (e: any) { console.warn(`  Board stand-ins: ${e?.message || e}`); }
        // Sound cues: word times resolved against the scene's words, files
        // copied in, so the board's sounds play in Studio right away.
        // Edited lines re-time the scene too, as the board's own edit does:
        // every word time resolves against the new words and a caption lane
        // that no longer matches them is recast (core/captions.ts).
        for (const u of params.storyboard?.scenes || []) {
          if (u.index === undefined || (u.sfx === undefined && u.voiceover_text === undefined && u.components === undefined)) continue;
          const sb: any = project.storyboard?.scenes?.[u.index];
          const linesEdited = u.voiceover_text !== undefined;
          // Components set directly carry word times ("@acts") too: resolve
          // them now, or they sit at 0 until something else re-times the scene.
          if (linesEdited || u.components !== undefined || sb?.sfx?.some((c: any) => c.anchor)) { try { await retimeScene(project, u.index, config.dataDir); } catch { /* the words resolve at the next re-time */ } }
          const bs: any = project.scenes?.[u.index];
          if (bs && u.sfx !== undefined && sb?.sfx) bs.sfx = JSON.parse(JSON.stringify(sb.sfx));
        }
        if ((params.storyboard?.scenes || []).some((u: any) => u.voiceover_text !== undefined)) ensureSpeakerNeeds(project);
        try { await ensureSoundFiles(project, (id) => resolveSfxChoice(id, projectAssetsDir(params.tenant_id, project.project_id))); } catch (e: any) { console.warn(`  sound cues: ${e?.message || e}`); }
        if (tagsGiven) setTags(project);
        project.updated_at = new Date().toISOString();
        await saveProject(project);
        // The stills must follow the data: a direct board edit re-photographs
        // the cards in the background.
        reshootStoryboardCardsSoon(params.tenant_id, project.project_id);
        return ok({ status: "updated", project_id: project.project_id, storyboard: project.storyboard, ...(params.world !== undefined ? { world: (project as any).world } : {}), ...(tagsGiven ? { tags: (project as any).tags || [] } : {}) });
      }

      // ── Property updates (status, name, canvas, scene/component props) ──
      {
        const project = await loadProject(params.tenant_id, params.project_id);
        if (!project) return err("Project not found");

        let updated = false;

        if (params.status !== undefined) {
          project.status = params.status;
          updated = true;
        }
        if (params.name !== undefined) {
          project.name = params.name;
          updated = true;
        }
        // The film's WORLD is project-level state written once at generate
        // time; without this there was NO edit path -- a film storyboarded
        // on the light mesh could never be reviewed or built on another
        // world (measured live: proj_b97b2be8's "blotchy" light-mesh cards).
        // Re-derive with the pin (brand palette + seed stay consistent),
        // store it, and stamp the saved treatment so builds inherit it.
        if (params.world !== undefined) {
          await applyWorldPin(project, params.tenant_id, params.world);
          updated = true;
        }
        // The grammar and the recipe are the film's, not the canvas's: they
        // live on the treatment, where every reader looks.
        if (params.film_grammar !== undefined || params.canvas?.recipe !== undefined || params.film_camera !== undefined) {
          const bad = pinFilmAxes(project, { film_grammar: params.film_grammar, recipe: params.canvas?.recipe, film_camera: params.film_camera });
          if (bad) return err(bad);
          updated = true;
        }
        if (params.canvas !== undefined) {
          const { recipe: _recipe, ...dims } = params.canvas as { recipe?: string; width?: number; height?: number; frame?: Frame };
          const c = dims;
          Object.assign(project.canvas, dims);
          // Frame and dimensions are one fact: a frame with no explicit size
          // sets the size; a size with no explicit frame re-derives it.
          if (c.frame && !(c.width || c.height)) {
            project.canvas.width = FRAME_SPECS[c.frame].width;
            project.canvas.height = FRAME_SPECS[c.frame].height;
          } else if ((c.width || c.height) && !c.frame) {
            project.canvas.frame = frameFromDims(project.canvas.width, project.canvas.height);
          }
          updated = true;
        }
        // speaker_track is a PROJECT-level field (the film's canonical camera +
        // audio). It must persist on a project-level update, independent of any
        // scene_id -- gating it behind the scene branch below silently dropped
        // it on `update({canvas, speaker_track})` while still reporting success.
        if (tagsGiven) { setTags(project); updated = true; }
        if (params.fonts) {
          project.brand_kit = { ...project.brand_kit, fonts: params.fonts.map((f: { family: string; source?: "google" | "custom" | "system"; weights?: number[]; url?: string }) => ({ family: f.family, source: f.source || (f.url ? "custom" : "google"), weights: f.weights?.length ? f.weights : [400, 500, 600, 700], ...(f.url ? { url: f.url } : {}) })) };
          updated = true;
        }
        if (params.sfx_palette !== undefined) {
          const pal: Record<string, string> = params.sfx_palette === null ? {} : { ...((project as any).sfx_palette || {}) };
          for (const [role, id] of Object.entries(params.sfx_palette || {})) {
            const sid = normalizeSoundId(id);
            if (!sid) return err(`sfx_palette.${role}: unknown sound "${id}" (a house name, gen-..., or freesound-...)`);
            pal[role] = sid;
          }
          if (Object.keys(pal).length) (project as any).sfx_palette = pal; else delete (project as any).sfx_palette;
          // The film's role cues follow the palette now (board and built).
          for (const sc of [...(project.storyboard?.scenes || []), ...(project.scenes || [])] as any[]) {
            if (Array.isArray(sc?.sfx) && sc.sfx.some((c: any) => c?.role)) sc.sfx = normalizeSoundCues(sc.sfx, (project as any).sfx_palette);
          }
          await ensureSoundFiles(project, (id) => resolveSfxChoice(id, projectAssetsDir(params.tenant_id, project.project_id))).catch(() => 0);
          updated = true;
        }
        if (params.speaker_track !== undefined) {
          const st = params.speaker_track as any;
          // null, or an empty clips array, clears the speaker track entirely.
          // {volume} alone is the voice's level: the clips stay (it used to
          // read as "no clips" and clear the track).
          const vol = st && typeof st.volume === "number" ? Math.max(0, Math.min(1, st.volume)) : undefined;
          if (st && !st.clips && vol !== undefined) {
            if (!project.speaker_track) return err("This film has no speaker track to set a volume on");
            project.speaker_track.volume = vol;
          } else if (st === null || !st.clips || st.clips.length === 0) {
            delete project.speaker_track;
          } else {
            const keepVol = vol !== undefined ? vol : project.speaker_track?.volume;
            project.speaker_track = { ...st, clips: keepClipScenes(project.speaker_track?.clips, st.clips), ...(keepVol !== undefined ? { volume: keepVol } : {}) };
            await sanitizeSpeakerClips(project);
          }
          updated = true;
        }

        // Scene-level property updates (non-removal)
        if (params.scene_id && !params.component_id) {
          const scene = project.scenes.find((s: any) => s.id === params.scene_id);
          if (!scene) return err("Scene not found");
          if (params.label !== undefined) { scene.label = params.label; updated = true; }
          if (params.duration_seconds !== undefined) { scene.duration_seconds = params.duration_seconds; updated = true; }
          if (params.background !== undefined) { scene.background = params.background; updated = true; }
          if (params.transparent_background !== undefined) { scene.transparent_background = params.transparent_background; updated = true; }
          if (params.transition_in !== undefined) { scene.transition_in = params.transition_in; updated = true; }
          if (params.entrance !== undefined) { scene.entrance = params.entrance; updated = true; }
          if (params.locked_camera !== undefined) { (scene as any).locked_camera = params.locked_camera || undefined; updated = true; }
          if (params.clear_quality === true && (scene as any).quality) { delete (scene as any).quality; updated = true; }
          if (params.motion_physics !== undefined) {
            if (params.motion_physics === null) delete scene.motion_physics;
            else scene.motion_physics = params.motion_physics;
            updated = true;
          }
          if (params.beats !== undefined) {
            // Normalize against the scene's (possibly just-updated) duration;
            // an empty array clears the beat timeline.
            scene.beats = normalizeBeats(params.beats, scene.duration_seconds || 5);
            updated = true;
          }
          if (params.content_region !== undefined) {
            if (params.content_region === null) delete scene.content_region;
            else scene.content_region = params.content_region as any;
            updated = true;
          }
          if (params.camera_moves !== undefined) {
            if (params.camera_moves === null) delete scene.camera_moves;
            else scene.camera_moves = params.camera_moves as any;
            updated = true;
          }
          if (params.media_edits !== undefined) {
            // null or {} clears ALL media edits (drops the media lane).
            if (params.media_edits === null || Object.keys(params.media_edits).length === 0) {
              delete scene.media_edits;
            } else {
              scene.media_edits = params.media_edits as any;
            }
            updated = true;
          }
          if (params.audio_hints !== undefined) {
            if (params.audio_hints === null) delete scene.audio_hints;
            else scene.audio_hints = params.audio_hints as any;
            updated = true;
          }
          // (speaker_track is handled at the project level above -- it is not a
          // scene-scoped field.)
        }

        // Component-level property updates (non-removal)
        let pipWarning: string | undefined;
        if (params.scene_id && params.component_id) {
          const scene = project.scenes.find((s: any) => s.id === params.scene_id);
          if (!scene) return err("Scene not found");
          const comp = scene.components.find((c: any) => c.id === params.component_id);
          if (!comp) return err("Component not found");
          if (params.data !== undefined) {
            Object.assign(comp.data, params.data);
            // Option-A guardrail: if this component's PiP/source now points at
            // the SAME clip that is the project's speaker_track (by URL rather
            // than the "speaker" token), that is a redundant, drift-prone second
            // reference. Auto-correct it to "speaker" (single source, muted +
            // render-synced) and tell the caller what we did.
            const spkSource = project.speaker_track?.clips?.[0]?.source;
            if (spkSource) {
              const { data: fixed, corrected } = normalizeSpeakerPipRefs(comp.data, spkSource);
              if (corrected.length) {
                comp.data = fixed;
                pipWarning =
                  `Auto-corrected ${corrected.join(", ")} to "speaker": it referenced the same clip as the ` +
                  `speaker track by URL, which duplicates the camera and breaks PiP<->voice sync. ` +
                  `The PiP now binds to the single speaker track.`;
              }
            }
            updated = true;
          }
          if (params.position !== undefined) { comp.position = params.position; updated = true; }
          if (params.z_index !== undefined) { comp.z_index = params.z_index; updated = true; }
          if (params.enter !== undefined) { comp.enter = params.enter; updated = true; }
          if (params.exit !== undefined) { comp.exit = params.exit; updated = true; }
          if (params.pose !== undefined) {
            if (params.pose === null) delete (comp as any).pose;
            else (comp as any).pose = params.pose;
            updated = true;
          }
          if (params.pin !== undefined) {
            if (params.pin === null) delete (comp as any).pin;
            else (comp as any).pin = params.pin;
            updated = true;
          }
          if (params.anchors !== undefined) {
            (comp as any).anchors = { ...((comp as any).anchors || {}), ...params.anchors };
            updated = true;
          }
          // Merged anchors can outlive the data they pointed into (a script
          // replaced by a shorter one): the dead ones go.
          if (params.anchors !== undefined || params.data !== undefined || params.enter !== undefined || params.exit !== undefined) pruneDeadAnchors(comp as any);
          if (params.data !== undefined) {
            const stk = await ensureStickerFiles(config.dataDir, [comp as any], await loadBrandKit(params.tenant_id).catch(() => null)).catch(() => null);
            if (stk?.failed.length) pipWarning = [pipWarning, `Sticker not drawn: ${stk.failed.map((f) => `${f.name} (${f.error})`).join("; ")}`].filter(Boolean).join(" ");
          }
        }

        // An edited scene that already has its words lands every word
        // anchor now ("@word" shorthand included), not only when a take
        // lands -- an edit timed to a word plays on the word today.
        if (updated && params.scene_id) {
          const sc = project.scenes.find((x: any) => x.id === params.scene_id) as any;
          if (sc?.spine?.words?.length) {
            const { applySpine } = await import("./core/word-anchors.js");
            applySpine(sc, sc.spine);
          }
        }

        if (updated) {
          project.updated_at = new Date().toISOString();
          await saveProject(project);
          // A world change repaints every card's ground -- the stills must
          // follow the data, same rule as direct board edits.
          if (params.world !== undefined && project.storyboard?.scenes?.length) {
            reshootStoryboardCardsSoon(params.tenant_id, project.project_id);
          }
          return ok({
            status: "updated", project_id: project.project_id,
            ...(params.world !== undefined ? { world: (project as any).world } : {}),
            ...(pipWarning ? { warning: pipWarning } : {}),
          });
        }
      }

      // No update fields matched. Deletion is intentionally NOT performed here:
      // this tool used to fall through to removing the project/scene/component,
      // which silently destroyed data on a no-op update. Use the `delete` tool.
      return err(
        "No update fields were provided, so nothing was changed. To remove a project, scene, or component, use the `delete` tool.",
      );
    },
  );

  // ─────────────────────────────────────────────
  // delete - Remove a project, scene, component, or brand asset
  // ─────────────────────────────────────────────

  tool(
    "team",
    "Who shares this tenant (SPEC-team.md). Everyone at the same company domain lands in one tenant on login; action='invite' adds an email from outside it (or pre-approves one), action='remove' takes a member out (they get a tenant of their own on their next login), action='list' shows members and pending invites. Members see every project and the brand kit; there are no per-project permissions.",
    {
      tenant_id: z.string(),
      action: z.enum(["list", "invite", "remove"]).default("list"),
      email: z.string().optional().describe("The member to invite or remove (invite/remove only)."),
    },
    async (params, extra) => {
      const { listTeam, inviteMember, removeMember } = await import("./auth/team-store.js");
      const actor = String(extra?.authInfo?.extra?.email || "mcp@media-producer");
      try {
        if (params.action === "invite") {
          if (!params.email) return err("email is required to invite");
          const r = await inviteMember(params.tenant_id, params.email, actor);
          return ok({ ...r, team: await listTeam(params.tenant_id) });
        }
        if (params.action === "remove") {
          if (!params.email) return err("email is required to remove");
          const r = await removeMember(params.tenant_id, params.email, actor);
          return ok({ ...r, team: await listTeam(params.tenant_id) });
        }
        return ok(await listTeam(params.tenant_id));
      } catch (e: any) {
        return err(e?.message || String(e));
      }
    },
  );

  tool(
    "cast",
    "CAST: who performs a SPEAKER / CREATOR-CUT film's person. Three ways: the recording itself; RECAST -- the recording performed by a cast actor through a vendor (HeyGen hears the voice and draws the whole person -- the most natural; Kling / Higgsfield / Runway copy the recording's gestures onto a portrait); GENERATE -- no recording: the storyboard's lines voiced (HeyGen or ElevenLabs) and performed by the actor through any vendor (Kling and Runway animate the portrait from the voice), attached as the film's take. Actors are HeyGen looks (the user's own twin and photo looks, or HeyGen stock presenters), real people (consent; built from their foundation recording), or generated people (fictional: true -- a start frame as the portrait plus the model sheet it was drawn from; Higgsfield reads both). SCENE BY SCENE (one film can mix them): perform_scene -- a cast actor performs ONE scene with no recording: a start frame drawn for the shot (start_frame first to see and redraw it -- cheap), the scene's line voiced in the actor's ElevenLabs voice (voice_source script), the scene's recording converted to it (take: the delivery kept), or the recording as is (recording: the speaker's own voice, no clone), Seedance 2.5 performs it, attached as that scene's take (quality draft = 480p preview ~2 min; then final = the same shot at 1080p); recast with scenes:[...] -- only those scenes' recordings, performed one-to-one (Higgsfield) and those scenes cast as the actor; WHERE A RECAST IS FRAMED differs by vendor (list shows each one's framedBy): HeyGen -- the look (pick or new_look another for another room); Higgsfield -- the shot (recast shot, else the scene's setting: the actor drawn there, the recording's performance only); Kling / Runway -- the recording's own camera; hear_voice -- the scene's voice alone, before any video (a delivery with v4 tags, pauses, CAPS, /IPA/); continue_from -- the scene starts from another scene's LAST frame (default the one before), so they link without a jump; restore_take -- an EARLIER performance of a scene back as its take (take_url: a take-performed asset of that scene, e.g. a draft url from action='scenes'), nothing made; scene_cast -- who plays a scene (an actor, 'recording', or 'film' to follow the film); actor_clip -- b-roll of the actor, no speech, over a scene (shot, seconds, at); scenes -- every scene's performer, its PLAN (set with the update tool's storyboard cast_plan / scenes[].performer: who, how, engine, where) and state (ready / todo / stale: made for another plan), and any job. A perform_scene or start_frame with no actor or location uses the plan's; choosing one there writes it into the scene's plan. LOCATIONS (Seedance only; a HeyGen look is its own setting): a tenant library of sets, each a clean plate (the room with nobody in it) -- add_location from a prompt (drawn), or an image (a frame of a take: the person is removed; clean:false keeps it as is), async: it lists as 'drawing' until it lands; locations lists them; scene_location sets a scene's (or pass location on start_frame / perform_scene). A REAL PERSON (add_actor real: true, consent: true, no image) is built from a FOUNDATION they record once on their phone -- three clips at foundation_url (far ~3 m, close ~1 m, a head turn); foundation reports which are in. A real person performs a scene FROM the foundation: no start frame (start_frame / continue_from refuse) -- Seedance gets the stills and reference video of their own recording, the location and the voice; the shot words set the framing; their LOOKS (update_actor looks: name + wardrobe in words, default_look) say what they wear, a scene picks one with perform_scene look (or the storyboard performer.look). Actions: list (actors + vendors), looks (the user's HeyGen looks, or public:true for stock presenters, paged), new_look (a new HeyGen look from a prompt on one of theirs), look_status, add_actor, update_actor (name, voice_id -- the actor's ElevenLabs voice, used by generate / perform_scene and by a recast with voice_id 'actor'; '' clears -- sheet for a generated person, looks / default_look for a real person), remove_actor, foundation (a real person's clips and recording link), voices, recast, generate, status, clear (back to the recording), frame (pull a made recast back or push it in: framing tight / medium / wide). Recast and generate are async: poll action='status'. A recast swaps only the picture (the take stays the clock; clear undoes it). GENERATE REPLACES the film's take and re-times its scenes -- duplicate the project first (create copy_of) unless the user asked for it on this film. Neither renders.",
    {
      tenant_id: z.string(),
      action: z.enum(["list", "looks", "new_look", "look_status", "add_actor", "foundation", "update_actor", "remove_actor", "voices", "recast", "generate", "status", "clear", "scenes", "start_frame", "continue_from", "pick_frame", "hear_voice", "perform_scene", "restore_take", "scene_cast", "actor_clip", "locations", "add_location", "remove_location", "scene_location", "frame"]),
      voice_speed: z.number().min(0.8).max(1.25).optional().describe("hear_voice / perform_scene: the scene's pace (1 = as Seedance performs it; 1.1-1.2 is a fast creator pace). Kept on the scene; the voice goes to Seedance as read and the take plays at this speed (pitch kept) once it lands -- the Pace Studio shows."),
      engine: z.enum(["seedance", "heygen"]).optional().describe("perform_scene: who makes it -- seedance (a frame, a location, a 480p draft then the 1080p final) or heygen (a HeyGen look speaks the line; the look is the setting; one render, no draft). Omitted: the scene's plan, else the best for the actor (HeyGen for a look)."),
      look: z.string().optional().describe("perform_scene, a REAL PERSON: the look they wear (an id from update_actor looks; '' = their default). Another look is another take."),
      looks: z.array(z.object({ id: z.string().optional(), name: z.string(), wardrobe: z.string(), glasses: z.boolean().optional() })).optional().describe("update_actor, a REAL PERSON: their looks (the whole list) -- what they wear, in words (Seedance dresses them as described; the foundation is who they are). e.g. [{name:'Founder', wardrobe:'a plain black overshirt over a dark t-shirt'}]."),
      default_look: z.string().optional().describe("update_actor: the look a scene wears when it names none (a look id)."),
      move: z.string().optional().describe(`The CAMERA MOVE (SPEC-shot-camera.md). start_frame / perform_scene: the scene's move, kept as its shot_move ('' = its setting's) -- a speaking shot takes only ${SHOT_MOVES.filter((m) => m.speaking).map((m) => m.id).join(" | ")}. actor_clip: this clip's move, any of ${SHOT_MOVES.map((m) => m.id).join(" | ")} (orbit, crane and fpv are made without the model sheet: it pins the camera to the first frame). Omitted on a clip: none.`),
      camera: z.string().optional().describe(`actor_clip: the camera it is shot on (${FILM_CAMERAS.map((c) => c.id).join(" | ")}); omitted, the film's camera (create / update film_camera). drone is for clips only.`),
      location: z.string().optional().describe("start_frame / perform_scene / scene_location / actor_clip ('' = a one-off place the shot describes): the LOCATION the scene is set in (a location id from action='locations'; '' none) -- the start frame is drawn in that room and its clean plate goes to Seedance as the room reference, so the room holds from scene to scene. remove_location: the location to remove."),
      clean: z.boolean().optional().describe("add_location with image: false keeps the image as it is (default: the person is removed -- a clean plate pins the room, not a pose)."),
      shape: z.enum(["wide", "tall", "square"]).optional().describe("add_location: the plate's shape (default wide from a prompt, the image's own from an image)."),
      delivery: z.string().optional().describe("hear_voice / perform_scene with voice_source script: HOW the line is said, read by ElevenLabs v4 -- the line with tags in brackets ([excited], [whispers], [sighs], [laughs], [sarcastic]), '...' or dashes for pauses (no <break> tags), CAPITALS for emphasis, /IPA/ for a pronunciation. Kept apart from the script (never in captions). '' back to the plain line."),
      force: z.boolean().optional().describe("perform_scene: make it even if the PITCH CHECK stops it (the voice more than 10% off the actor's other scenes in this film; the scene's performance.pitch_check says by how much). Nothing is sent to Seedance when the check stops a scene."),
      from_scene: z.number().int().min(0).optional().describe("continue_from: the scene whose LAST frame starts this one (0-based; default the scene before) -- the two scenes link without a jump."),
      scene_index: z.number().int().min(0).optional().describe("start_frame / pick_frame / perform_scene / restore_take / scene_cast / actor_clip: the scene (0-based)."),
      take_url: z.string().optional().describe("restore_take: the earlier performance to put back (a /assets/.../take-performed-<actor>-s<N>-draft|final-*.mp4 of this scene)."),
      scenes: z.array(z.number().int().min(0)).optional().describe("recast / clear / frame: only these scenes (0-based); the rest of the film stays as it is."),
      framing: z.enum(["tight", "medium", "wide"]).optional().describe("recast / frame: how far back a recast sits when the actor's picture is another shape (a landscape HeyGen look in a portrait film). tight covers the frame (the middle third of a 16:9 picture, close); medium and wide pull back and fill above and below with a soft copy of the shot. action='frame' refits a made recast from the kept original -- no vendor call, no credits; a recast made before originals were kept is listed as skipped."),
      shot: z.string().optional().describe("start_frame / perform_scene / actor_clip: where the actor is and what they do ('walks toward the camera down a bright office hallway, medium-wide'). recast with Higgsfield: the shot the recording is performed in ('seated at a table in a bright office, medium-wide') -- a start picture of the actor is drawn for it and only the performance comes from the recording; omitted, the last recast's shot or the scene's setting; '' = the recording's own camera. Other vendors ignore it (HeyGen: the look is the setting; Kling / Runway: the recording's camera)."),
      voice_source: z.enum(["script", "take", "recording"]).optional().describe("perform_scene: the scene's line read in the actor's voice (script, default), the scene's recording converted to it (take), or the recording as is -- the speaker's own voice, no clone (recording). The recording: the scene's voice-only one (recorded on the take page's Voice only) or its video take's sound."),
      recording_from: z.enum(["voice", "video", ""]).optional().describe("perform_scene with voice_source take/recording, when the scene has both: its voice-only recording or its video take's sound ('' = the newest, the default)."),
      quality: z.enum(["draft", "final"]).optional().describe("perform_scene: draft (480p preview, default) or final (the draft's shot at 1080p)."),
      stock: z.string().optional().describe("add_location: a STOCK place's id (action='locations' lists them: living-room, home-office, bright-office, executive-office, dark-studio, kitchen, podcast-studio, cafe, meeting-room, studio, park -- real photos of real rooms) -- copied into the library once, no drawing."),
      frame_url: z.string().optional().describe("pick_frame: which drawn frame the scene uses (from action='scenes'). recast with Higgsfield and a shot: the drawn start picture to perform in (start_frame first, look at it, then recast with its url) -- else one is drawn."),
      frame_prompt: z.string().optional().describe("start_frame / perform_scene: the WHOLE prompt GPT Image draws the start frame from, in place of the default built from the shot (action='scenes' shows the default). '' goes back to the default."),
      video_prompt: z.string().optional().describe("perform_scene: the WHOLE prompt Seedance gets, in place of the default built from the shot (action='scenes' shows it). Name the references @Image1 (the first frame), @Image2 (the sheet), @Audio1 (the voice), or they are named for you. '' goes back to the default."),
      cast: z.string().optional().describe("scene_cast: an actor id, 'recording' (the recorded person), or 'film' (follow the film)."),
      seconds: z.number().optional().describe("actor_clip: how long Seedance makes it, 4-15 s (default: show rounded up, else 5)."),
      show: z.number().optional().describe("actor_clip: how long it is ON SCREEN, s (a montage beat: 0.6-2.5 s of a 4 s shot). Several clips per scene, one per `at` (a new clip at the same at replaces it)."),
      clip_in: z.number().min(0).optional().describe("actor_clip: seconds into the clip where it starts when it cuts in (default 1 s when the clip has it to spare: Seedance eases in, and a one-second cutaway was over before the action got going)."),
      at: z.number().optional().describe("actor_clip: when it starts in the scene, seconds (default 0)."),
      project_id: z.string().optional().describe("recast / generate / status / clear: the film."),
      actor: z.string().optional().describe("recast / generate / update_actor / remove_actor: a cast actor id (from list)."),
      performer: z.enum(["heygen", "kling", "higgsfield", "runway"]).optional().describe("recast / generate: the vendor. Default: HeyGen for a HeyGen look, else the best configured vendor (Kling first)."),
      voice: z.enum(["heygen", "elevenlabs"]).optional().describe("generate: who voices the script (default heygen: the look's own voice)."),
      voice_id: z.string().optional().describe("recast: the voice it speaks in -- omitted or 'mine' keeps the recording's voice, 'actor' converts to the actor's ElevenLabs voice, any other id converts to that ElevenLabs voice. generate: the HeyGen or ElevenLabs voice to read with. hear_voice: TRY the scene's line in this ElevenLabs voice -- only heard, nothing changes (set the actor's voice with update_actor)."),
      fresh: z.boolean().optional().describe("recast: make it again even if this performance exists."),
      motion: z.string().optional().describe("recast / generate / perform_scene with HeyGen: a direction for the invented movement (Avatar V motion_prompt), e.g. 'calm, head level, small nods'. generate defaults to a grounded presenter; '' for none."),
      heygen_look_id: z.string().optional().describe("add_actor: a HeyGen look id (from looks). new_look: the look to base the new one on."),
      image: z.string().optional().describe("add_actor: a portrait, tenant-relative path (needs consent). add_location: the room, a tenant-relative path or an asset url of a film (a drawn frame)."),
      name: z.string().optional().describe("add_actor / new_look / add_location: a name."),
      consent: z.boolean().optional().describe("add_actor with image: the user confirmed this is them, or a person who agreed to be cast."),
      fictional: z.boolean().optional().describe("add_actor with image: instead of consent, a generated person (nobody real), e.g. an image model's start frame."),
      real: z.boolean().optional().describe("add_actor: a REAL PERSON built from their own recordings (no image; consent: true): returns foundation_url, the page the person records three clips on (far, close, turn) -- the foundation every take of them is made from."),
      sheet: z.string().optional().describe("add_actor / update_actor: the model sheet the portrait was drawn from (tenant-relative image); Higgsfield gets it as a second reference."),
      prompt: z.string().optional().describe("new_look: the setting and clothes ('on a couch in a grey sweater'). add_location: the room to draw ('a bright loft lounge, a grey linen couch, plants by tall windows'), or with image a note on what to keep."),
      look_id: z.string().optional().describe("look_status: the new look's id."),
      public: z.boolean().optional().describe("looks: HeyGen's stock presenters instead of the user's own."),
      gender: z.string().optional().describe("looks with public: 'male' or 'female'."),
      token: z.string().optional().describe("looks with public: the next page's token."),
    },
    async (params) => {
      const t = params.tenant_id;
      try {
        const { listCast, addActor, removeActor, getActor } = await import("./core/cast.js");
        const { performerList } = await import("./core/performers/index.js");
        const at = await import("./core/actor-test.js");
        const { startRecast, getRecastStatus } = await import("./core/recast.js");
        const { startGeneratedTake, getGeneratedTakeStatus } = await import("./core/generated-take.js");
        const needProject = () => { if (!params.project_id) throw new Error("project_id is required"); return params.project_id as string; };
        const needActor = () => { if (!params.actor) throw new Error("actor is required (a cast actor id from action='list')"); return params.actor as string; };
        switch (params.action) {
          case "list": {
            const quota = process.env.HEYGEN_API_KEY ? await at.heygenQuota().catch(() => null) : null;
            return ok({ cast: await listCast(t), performers: performerList(), ...(quota ? { heygen_api_credits: (quota as any)?.details?.api ?? (quota as any)?.remaining_quota } : {}) });
          }
          case "looks":
            return ok(params.public ? await at.heygenLookPage({ ownership: "public", token: params.token, gender: params.gender }) : { looks: await at.listHeygenLooks() });
          case "new_look":
            if (!params.heygen_look_id) return err("heygen_look_id is required: the look to base the new one on (from action='looks')");
            return ok({ ...(await at.createHeygenLook({ prompt: String(params.prompt || ""), name: params.name, avatar_id: params.heygen_look_id })), message: "Generating (usually under a minute). Poll action='look_status' with look_id; when completed, add_actor with heygen_look_id." });
          case "look_status":
            if (!params.look_id) return err("look_id is required");
            return ok(await at.getHeygenLook(params.look_id));
          case "add_actor": {
            const added = await addActor(t, { name: params.name, image: params.image, heygen_look_id: params.heygen_look_id, voice_id: params.voice_id, consent: params.consent === true, fictional: params.fictional === true, sheet: params.sheet, real: params.real === true });
            // A real person: the next step is the human's -- record the foundation.
            return ok(params.real === true ? { ...added, foundation_url: foundationUrl(t, added.id), next: "Send the person foundation_url: they record three clips (far, close, turn) on their phone. Poll action='foundation'." } : added);
          }
          // A REAL PERSON'S FOUNDATION (SPEC-real-person.md): which clips are in,
          // and the link to record them on.
          case "foundation": {
            const a = await getActor(t, needActor());
            if (!a) return err("No such actor");
            if (!a.foundation) return err(`${a.name} is not a real person with a foundation (add one with add_actor real: true)`);
            const { foundationState } = await import("./core/actor-foundation.js");
            return ok({ actor: a.id, ...foundationState(a), clips: a.foundation.clips, stills: a.foundation.stills.map((x) => x.kind), made_at: a.foundation.made_at, foundation_url: foundationUrl(t, a.id) });
          }
          case "update_actor": {
            const { updateActor } = await import("./core/cast.js");
            if (params.looks !== undefined || params.default_look !== undefined) {
              const { setLooks } = await import("./core/actor-foundation.js");
              const cur = await getActor(t, needActor());
              await setLooks(t, needActor(), params.looks || cur?.looks || [], params.default_look);
            }
            return ok(await updateActor(t, needActor(), { name: params.name, voice_id: params.voice_id, sheet: params.sheet }));
          }
          case "remove_actor":
            return ok({ removed: await removeActor(t, needActor()) });
          case "voices": {
            const [eleven, hey] = await Promise.all([
              process.env.ELEVENLABS_API_KEY ? at.listVoices().catch(() => []) : Promise.resolve([]),
              process.env.HEYGEN_API_KEY ? at.listHeygenVoices().catch(() => []) : Promise.resolve([]),
            ]);
            return ok({ elevenlabs: eleven.map((v: any) => ({ id: v.voice_id, name: v.name, category: v.category })), heygen: hey });
          }
          case "recast":
            return ok({ ...(await startRecast(t, needProject(), needActor(), { performer: params.performer, voice_id: params.voice_id, fresh: params.fresh === true, motion: params.motion, scenes: params.scenes, frame: params.framing, shot: params.shot, start_frame: params.frame_url })), message: "Running. Poll action='status'." });
          case "frame": {
            if (!params.framing) return err("frame needs framing: tight, medium or wide");
            const { reframeRecast } = await import("./core/recast.js");
            const r = await reframeRecast(t, needProject(), params.framing, params.scenes);
            return ok({ ...r, message: r.scenes.length ? `Refitting ${r.scenes.length} scene(s) at ${r.frame}; each lands in Studio as it finishes.` : "Nothing to refit." });
          }
          case "scenes": {
            const sp = await import("./core/scene-performance.js");
            return ok({ scenes: await sp.getScenePerformances(t, needProject()), studio_url: previewUrl(t, needProject()) });
          }
          case "start_frame":
          case "continue_from":
          case "hear_voice":
          case "pick_frame":
          case "perform_scene":
          case "restore_take":
          case "actor_clip":
          case "scene_location":
          case "scene_cast": {
            if (params.scene_index === undefined) return err("scene_index is required (0-based)");
            const sp = await import("./core/scene-performance.js");
            const pid = needProject(), si = params.scene_index;
            if (params.action === "start_frame") return ok({ ...(await sp.startSceneFrame(t, pid, si, { actor: params.actor, shot: params.shot, frame_prompt: params.frame_prompt, location: params.location, move: params.move })), message: "Drawing (~20-60 s). Poll action='scenes'; redraw with another start_frame, or pick_frame an earlier one." });
            if (params.action === "hear_voice") return ok({ ...(await sp.previewSceneVoice(t, pid, si, { actor: params.actor, voice_source: params.voice_source, delivery: params.delivery, voice_id: params.voice_id, voice_speed: params.voice_speed })), message: "The voice alone (no video made): listen to url. perform_scene when it is right." });
            if (params.action === "continue_from") return ok({ ...(await sp.continueSceneFrom(t, pid, si, { actor: params.actor, from_scene: params.from_scene ?? si - 1, shot: params.shot })), message: "The start frame is that scene's last frame. perform_scene next." });
            if (params.action === "pick_frame") { if (!params.frame_url) return err("frame_url is required"); return ok(await sp.pickSceneFrame(t, pid, si, params.frame_url, params.actor)); }
            if (params.action === "perform_scene") return ok({ ...(await sp.startScenePerformance(t, pid, si, { actor: params.actor, shot: params.shot, voice_source: params.voice_source, recording_from: params.recording_from, quality: params.quality, frame_prompt: params.frame_prompt, video_prompt: params.video_prompt, force: params.force === true, delivery: params.delivery, location: params.location, engine: params.engine, motion: params.motion, voice_speed: params.voice_speed, move: params.move, look: params.look })), message: params.quality === "final" ? "Rendering the final (1080p). Poll action='scenes'." : "Making the draft (480p, ~2-4 min): frame (if none), voice, Seedance, attach. Poll action='scenes'; when it is right, perform_scene quality='final'." });
            if (params.action === "restore_take") { if (!params.take_url) return err("take_url is required"); return ok({ ...(await sp.restoreSceneTake(t, pid, si, { url: params.take_url })), message: "Put back as the scene's take; nothing was made." }); }
            if (params.action === "scene_location") return ok({ ...(await sp.setSceneLocation(t, pid, si, String(params.location ?? ""))), message: params.location ? "Set. The next frame is drawn there and every take sends its plate as the room." : "Cleared." });
            if (params.action === "actor_clip") return ok({ ...(await sp.startActorClip(t, pid, si, { actor: params.actor, shot: String(params.shot || ""), seconds: params.seconds, at: params.at, show: params.show, location: params.location, clip_in: params.clip_in, move: params.move, camera: params.camera })), message: "Making the clip (~3-5 min). Poll action='scenes'." });
            const { setSceneCast } = await import("./core/recast.js");
            const c = params.cast;
            if (!c) return err("cast is required: an actor id, 'recording' or 'film'");
            // The recording back -- re-attached if a performance replaced it.
            if (c === "recording") return ok({ ...(await sp.useSceneRecording(t, pid, si)), scenes: await sp.getScenePerformances(t, pid) });
            return ok({ scenes: await setSceneCast(t, pid, [si], c === "film" ? undefined : c === "recording" ? null : c) });
          }
          case "locations": {
            const { listLocations, refreshStockLocations } = await import("./core/locations.js");
            const { STOCK_LOCATIONS } = await import("./core/stock-locations.js");
            // The stock places too: add_location with stock:<id> copies one in.
            await refreshStockLocations(t).catch(() => 0);
            return ok({ locations: await listLocations(t), stock: STOCK_LOCATIONS.map((s) => ({ id: s.id, name: s.name, prompt: s.prompt })) });
          }
          case "add_location": {
            const { addLocation, addStockLocation } = await import("./core/locations.js");
            if (params.stock) { const st = await addStockLocation(t, params.stock); return ok({ ...st, message: "Added from stock." }); }
            const loc = await addLocation(t, { name: String(params.name || ""), prompt: params.prompt, image: params.image, clean: params.clean, shape: params.shape });
            return ok({ ...loc, message: loc.status === "drawing" ? "Drawing the clean plate (~20-60 s). Poll action='locations'." : "Added." });
          }
          case "remove_location": {
            if (!params.location) return err("location is required (an id from action='locations')");
            const { removeLocation } = await import("./core/locations.js");
            return ok({ removed: await removeLocation(t, params.location) });
          }
          case "generate":
            return ok({ ...(await startGeneratedTake(t, needProject(), { actor: needActor(), performer: params.performer, voice: params.voice, voice_id: params.voice_id, motion: params.motion })), message: "Running: voice, then the performance, then the attach (the scenes re-time to it). Poll action='status'." });
          case "status": {
            const pid = needProject();
            const project = await loadProject(t, pid);
            if (!project) return err("Project not found");
            return ok({ speaker_cast: (project as any).speaker_cast || null, recast: await getRecastStatus(t, pid), generated_take: await getGeneratedTakeStatus(t, pid), studio_url: previewUrl(t, pid) });
          }
          case "clear":
            return ok({ ...(await startRecast(t, needProject(), null, { scenes: params.scenes })), message: params.scenes?.length ? "The recording's own person is back on those scenes." : "The recording's own person is back." });
        }
      } catch (e: any) {
        return err(e?.message || String(e));
      }
    },
  );

  tool(
    "take",
    "Ask the human for a camera take of a SPEAKER or CREATOR-CUT film (SPEC-take-flow.md). Returns the Studio link to hand them (on a phone it is the phone Studio: what is still needed, Record on each scene, Upload; add scene_index to point the booth at one scene), the open needs, and a job that completes when the take lands -- poll job(action='status'). On arrival the file is sanitized (orientation, frame, dialogue loudness), attached as that scene's base, and the scene's need flips to provided. Then build with generate(mode='full') and render.",
    {
      tenant_id: z.string(),
      project_id: z.string(),
      scene_index: z.number().int().min(0).optional().describe("0-based storyboard scene to record. Omit to wait for a take on any scene."),
      as: z.enum(["speaker", "clip"]).optional().describe("speaker (default on speaker/creator-cut films): the person's take -- the film's voice and clock. clip: a LIVE-ACTION MOMENT on one scene of any film (a founder's two-second cameo on a hype-cut sketch): recorded in the same booth, attached as a video component on that scene, never the speaker track. Requires scene_index; the default on a film no person carries."),
    },
    async (params) => {
      const project = await loadProject(params.tenant_id, params.project_id);
      if (!project) return err("Project not found");
      if (!project.storyboard?.scenes?.length) return err("This project has no storyboard yet. Build one with generate(mode='storyboard') first.");
      const personFilm = personCarries((project.treatment as any)?.filmGrammar);
      const asClip = params.as === "clip" || (!personFilm && params.as !== "speaker");
      if (asClip && params.scene_index === undefined) return err("A clip lands on ONE scene: pass scene_index.");
      if (!personFilm && !asClip) {
        return err(`Takes are for films a person carries (speaker, creator-cut); this project's grammar is '${(project.treatment as any)?.filmGrammar || "unset"}'. For a live-action moment on one scene pass as: "clip".`);
      }
      if (asClip) {
        if (!project.storyboard.scenes[params.scene_index!]) return err(`scene_index ${params.scene_index} is out of range (${project.storyboard.scenes.length} scenes).`);
        ensureClipNeed(project, params.scene_index!);
        // The board shows the clip: the slate is cast now and the cards re-shoot.
        try { await castBoardStandIns(project, config.dataDir); } catch (e: any) { console.warn(`  Board stand-ins: ${e?.message || e}`); }
        project.updated_at = new Date().toISOString(); await saveProject(project);
        reshootStoryboardCardsSoon(params.tenant_id, params.project_id);
      } else if (ensureSpeakerNeeds(project)) { project.updated_at = new Date().toISOString(); await saveProject(project); }
      const open = openTakeNeeds(project);
      const openProof = openAssetNeeds(project);
      const sceneIndex = params.scene_index;
      if (sceneIndex !== undefined && !project.storyboard.scenes[sceneIndex]) return err(`scene_index ${sceneIndex} is out of range (${project.storyboard.scenes.length} scenes).`);
      const job = queueJob("take", params.tenant_id, async (j) => {
        j.projectId = params.project_id;
        j.progress = { step: "waiting for the take", percent: 0, detail: sceneIndex !== undefined ? `scene ${sceneIndex + 1}` : `${open.length} open need(s)` };
        const take = await waitForTake(params.tenant_id, params.project_id, sceneIndex);
        const after = await loadProject(params.tenant_id, params.project_id);
        return {
          take,
          take_url: `${config.publicUrl}${take.source}`,
          open_needs: after ? openTakeNeeds(after) : [],
          speaker_track: after?.speaker_track,
          studio_url: previewUrl(params.tenant_id, params.project_id),
          message: asClip ? "The clip is on the scene as a video component. Build with generate(mode='full', project_id) and then render." : "The take is attached. Build with generate(mode='full', project_id) and then render.",
        };
      });
      const studioUrl = previewUrl(params.tenant_id, params.project_id);
      const takeUrl = studioUrl.replace("/studio?", "/take?") + (sceneIndex !== undefined ? `&scene=${sceneIndex}` : "&scene=all");
      return ok({
        status: "waiting",
        job_id: job.id,
        studio_url: studioUrl,
        take_url: takeUrl,
        open_needs: open,
        ...(openProof.length ? { open_proof: openProof } : {}),
        script: (sceneIndex !== undefined ? [project.storyboard.scenes[sceneIndex]] : project.storyboard.scenes)
          .map((sc, i) => ({ scene_index: sceneIndex !== undefined ? sceneIndex : i, label: sc.label, lines: sc.voiceover_text || "" })),
        message: `Hand the human studio_url (or take_url to open the booth directly). Poll job(action='status', job_id='${job.id}'); it completes when the take is attached.`,
      });
    },
  );

  tool(
    "delete",
    "Delete a project, scene, component, or brand asset. Infers the target from the IDs you provide: project_id + scene_id + component_id removes a component; project_id + scene_id removes a scene; project_id alone deletes the whole project. Set target='brand' with asset_names to remove brand assets from the tenant kit. This is the safe, explicit counterpart to add/update.",
    {
      tenant_id: z.string().optional(),
      target: z.enum(["project", "brand"]).optional().describe("Defaults to project-scoped deletion. Set 'brand' to remove brand assets by name."),
      project_id: z.string().optional(),
      scene_id: z.string().optional().describe("With project_id, removes this scene. With component_id too, removes that component."),
      component_id: z.string().optional().describe("With project_id + scene_id, removes this component."),
      asset_names: z.union([z.array(z.string()), z.string()]).optional().describe("For target='brand': the brand asset name(s) to remove. Accepts an array, a comma-separated string, or a JSON array string."),
    },
    async (params) => {
      // Normalize asset_names: tolerate array, comma-separated string, or a
      // JSON-array string (some MCP clients serialize array params as strings).
      const toNames = (v: unknown): string[] => {
        if (Array.isArray(v)) return v.map(String);
        if (typeof v === "string") {
          const s = v.trim();
          if (s.startsWith("[")) {
            try { const p = JSON.parse(s); if (Array.isArray(p)) return p.map(String); } catch { /* fall through */ }
          }
          return s.split(",").map((x) => x.trim()).filter(Boolean);
        }
        return [];
      };

      // ── Brand asset removal ──
      if (params.target === "brand") {
        const names = toNames(params.asset_names);
        if (names.length === 0) return err("Provide asset_names to remove from the brand kit.");
        const kit = await loadBrandKit(params.tenant_id);
        if (!kit) return err("No brand kit configured");
        const before = (kit.assets || []).length;
        const toRemove = new Set(names);
        kit.assets = (kit.assets || []).filter((a) => !toRemove.has(a.name));
        const removed = before - (kit.assets?.length || 0);
        if (removed === 0) return err(`No matching brand assets found for: ${names.join(", ")}`);
        await saveBrandKit(params.tenant_id, kit);
        return ok({ removed: "brand_assets", count: removed, names });
      }

      // ── Project-scoped deletion (target inferred from IDs) ──
      if (!params.project_id) return err("project_id is required (or set target='brand' with asset_names).");

      if (params.scene_id && params.component_id) {
        const project = await removeComponent(params.tenant_id, params.project_id, params.scene_id, params.component_id);
        if (!project) return err("Project, scene, or component not found");
        return ok({ removed: "component", component_id: params.component_id });
      }
      if (params.scene_id) {
        const project = await removeScene(params.tenant_id, params.project_id, params.scene_id);
        if (!project) return err("Project or scene not found");
        return ok({ removed: "scene", scene_id: params.scene_id });
      }
      const deleted = await deleteProject(params.tenant_id, params.project_id);
      if (!deleted) return err("Project not found");
      return ok({ removed: "project", project_id: params.project_id });
    },
  );

  // ─────────────────────────────────────────────
  // reorder - Reorder scenes
  // ─────────────────────────────────────────────

  tool(
    "reorder",
    "Reorder scenes in a project by providing scene IDs in the desired order",
    {
      tenant_id: z.string().optional(),
      project_id: z.string(),
      scene_ids: z.array(z.string()).describe("Scene IDs in desired order"),
    },
    async (params) => {
      const project = await reorderScenes(params.tenant_id, params.project_id, params.scene_ids);
      if (!project) return err("Project not found or invalid scene IDs");
      return ok(withStudio(project));
    },
  );

  // ─────────────────────────────────────────────
  // edit_speaker - Cut/restore talk-track time (the re-fit referee)
  // ─────────────────────────────────────────────

  tool(
    "edit_speaker",
    "Edit the TALK TRACK of a narrated recorder film. action='cut' removes a span of FILM time from the speaker: the voice loses it, the film shortens, captions ripple -- and the SCREEN keeps every frame (its map re-fits through pins; only the camera bubble mirrors the cut so lips match). action='restore' gives a previous cut's time back. action='list' shows the speaker clip and its cuts, each with the film-time seam where it sits, so you can pick what to restore. Times are FILM seconds -- what the Studio timeline shows. Use for requests like 'cut the dead air at 1:16' or 'remove where I said um'. A CAMERA-TAKE film (one take per scene) edits each scene's take instead: pass scene_index -- action='trim' takes head/tail seconds off the take's start/end (negative gives them back), action='cut' removes from/to in SCENE seconds (a jump cut; the take's blur, alpha and recast copies follow), action='restore' gives a cut back, action='list' shows every scene's take window and cuts; action='speed' sets a take's pace (speed 0.75-1.5, pitch kept; no scene_index = every scene); the scene re-times to what is left. action='look' sets the soft look on the booth take behind scene_index -- look 'soft' with strength 0-1 (skin smoothing; 0.5 the house pick) or 'natural'; correct:false turns off the studio colour/exposure correction every take gets (true back on); fill 0-1 sets the fill light on the face's shadows (default off; 0.5 a gentle lift, 0 off) -- re-graded from the kept original in the background (every scene cut from the same recording follows; Studio refreshes when it lands).",
    {
      tenant_id: z.string().optional(),
      project_id: z.string(),
      action: z.enum(["list", "cut", "restore", "look", "trim", "speed"]),
      // coerce: a client holding the tool's older schema sends these as strings.
      scene_index: z.coerce.number().optional().describe("look/trim/cut/restore on a camera-take film: 0-based scene whose take"),
      speed: z.coerce.number().optional().describe("speed (camera-take film): the take's pace, 0.75-1.5 (1 = as recorded, 1.15 a touch faster; pitch kept). The picture, voice, captions and word-timed graphics follow; omit scene_index to set every scene's take."),
      head: z.coerce.number().optional().describe("trim: seconds off the take's start (negative gives back)"),
      tail: z.coerce.number().optional().describe("trim: seconds off the take's end (negative gives back)"),
      look: z.enum(["soft", "natural"]).optional().describe("look: the grade"),
      strength: z.coerce.number().min(0).max(1).optional().describe("look: skin smoothing 0-1 (default 0.5)"),
      correct: z.boolean().optional().describe("look: studio correction on/off (omit to keep)"),
      fill: z.coerce.number().min(0).max(1).optional().describe("look: fill light on the face's shadows 0-1 (omit to keep)"),
      from: z.number().optional().describe("cut: film-time start in seconds"),
      to: z.number().optional().describe("cut: film-time end in seconds"),
      src_start: z.number().optional().describe("restore: the cut's src_start (from action='list')"),
      src_end: z.number().optional().describe("restore: the cut's src_end (from action='list')"),
    },
    async (params) => {
      const project = await loadProject(params.tenant_id, params.project_id);
      if (!project) return err("Project not found");
      if (params.action === "look") {
        const { activeTake } = await import("./core/take-needs.js");
        const { takeCopies } = await import("./core/speaker-layer.js");
        const { queueTakeGrade, markLookPending } = await import("./core/take-grade.js");
        const lk = params.look || "soft";
        const take = activeTake(project, Number(params.scene_index ?? 0));
        if (!take) return err(`Scene ${Number(params.scene_index ?? 0) + 1} has no take`);
        const raw = takeCopies(take).raw;
        if (!raw.startsWith(`/assets/${project.tenant_id}/projects/${project.project_id}/assets/`)) return err("The take is not a file of this project");
        const strength = lk === "soft" ? (params.strength ?? 0.5) : undefined;
        await markLookPending(project.tenant_id, project.project_id, raw, lk, strength);
        queueTakeGrade({
          tenantId: project.tenant_id, projectId: project.project_id, rawUrl: raw, look: lk, strength, correct: params.correct, fill: params.fill, dataDir: config.dataDir,
          resolvePath: (u) => resolveVideoPath(u, config.dataDir), loadProject: (t, p) => loadProject(t, p), saveProject,
          afterSave: (t, p) => reshootStoryboardCardsSoon(t, p),
        });
        const scenes = (project.takes || []).filter((t) => takeCopies(t).raw === raw).map((t) => t.scene_index + 1);
        return ok({ status: "grading", look: lk, strength, correct: params.correct ?? take.correct !== false, fill: params.fill ?? take.fill ?? FILL_WHEN_UNSET, scenes, note: "Re-grading in the background from the kept original (about a minute); the project saves when it lands." });
      }
      // A camera-take film: each scene's take (core/take-edits.ts).
      const perSceneTakes = !(project as any).speaker?.clips?.length && (project.speaker_track?.clips || []).some((c) => c.scene_index !== undefined);
      if (params.action === "speed") {
        if (!perSceneTakes) return err("speed is for a camera-take film (one take per scene)");
        if (!(Number(params.speed) > 0)) return err("speed is required (0.75-1.5; 1 = as recorded)");
        const te = await import("./core/take-edits.js");
        const scenesToPace = params.scene_index !== undefined ? [Number(params.scene_index)]
          : [...new Set((project.speaker_track?.clips || []).map((c) => c.scene_index).filter((i): i is number => i !== undefined))];
        const done: Array<{ scene_index: number; plays_seconds: number }> = [];
        for (const si of scenesToPace) {
          try { const r = await te.editSceneTake(project.tenant_id, project.project_id, si, { op: "speed", speed: Number(params.speed) }, config.dataDir); done.push({ scene_index: si, plays_seconds: r.seconds }); }
          catch (e: any) { return err(`scene ${si + 1}: ${e?.message || e}`); }
        }
        return ok({ status: "paced", speed: Number(params.speed), scenes: done, studio_url: previewUrl(project.tenant_id, project.project_id) });
      }
      if (params.action === "trim" || (perSceneTakes && params.action !== "list" && params.scene_index !== undefined) || (perSceneTakes && params.action === "list")) {
        const te = await import("./core/take-edits.js");
        const { activeTake } = await import("./core/take-needs.js");
        if (params.action === "list") {
          const takes = (project.speaker_track?.clips || []).filter((c) => c.scene_index !== undefined).map((c) => {
            const t = activeTake(project, c.scene_index!);
            return t ? { scene_index: c.scene_index, window: te.takeWindow(t), plays_seconds: te.keptSeconds(t), cuts: t.cuts || [], speed: te.speedOf(t) } : { scene_index: c.scene_index, take: null };
          });
          return ok({ project_id: project.project_id, takes, note: "window and cuts are in seconds of the recording; trim/cut take seconds of what the scene plays" });
        }
        if (params.scene_index === undefined) return err("scene_index is required: which scene's take");
        const edit = params.action === "trim" ? { op: "trim" as const, head: params.head, tail: params.tail }
          : params.action === "cut" ? { op: "cut" as const, from: Number(params.from), to: Number(params.to) }
          : { op: "restore" as const, src_start: Number(params.src_start), src_end: Number(params.src_end) };
        try {
          const r = await te.editSceneTake(project.tenant_id, project.project_id, Number(params.scene_index), edit, config.dataDir);
          return ok({ status: "edited", scene_index: r.scene_index, plays_seconds: r.seconds, shortened: r.shortened, window: r.window, cuts: r.cuts, studio_url: previewUrl(project.tenant_id, project.project_id) });
        } catch (e: any) { return err(e?.message || String(e)); }
      }
      const { cutSpeakerAndSave, restoreSpeakerAndSave } = await import("./core/speaker-edl.js");

      if (params.action === "list") {
        const clips = (project as any).speaker?.clips || [];
        if (!clips.length) return err("This film has no speaker lane (assembled before the speaker EDL existed?). Regenerate it from the recording to edit the talk track.");
        const clip = clips[0];
        const cuts: Array<{ src_start: number; src_end: number }> = clip.edl?.cuts || [];
        let removedBefore = 0;
        const listed = cuts.map((c) => {
          const seamFilm = (clip.at || 0) + (c.src_start - removedBefore);
          removedBefore += c.src_end - c.src_start;
          return {
            src_start: c.src_start,
            src_end: c.src_end,
            seconds: Math.round((c.src_end - c.src_start) * 100) / 100,
            film_seam: Math.round(seamFilm * 100) / 100,
          };
        });
        return ok({ clip: { at: clip.at, source: clip.source }, cuts: listed });
      }

      if (params.action === "cut") {
        if (params.from == null || params.to == null) return err("cut requires from and to (film seconds)");
        const done = await cutSpeakerAndSave(project.tenant_id, project.project_id, params.from, params.to, config.dataDir);
        if (!done) return err("Project not found");
        const { result } = done;
        return ok({
          status: "cut",
          removed_seconds: result.removed_seconds,
          speaker_cut: result.speaker_cut,
          note: "Screen footage preserved (re-fit through pins); the camera bubble mirrored the cut.",
        });
      }

      if (params.src_start == null || params.src_end == null) return err("restore requires src_start and src_end -- run action='list' first");
      const done = await restoreSpeakerAndSave(project.tenant_id, project.project_id, params.src_start, params.src_end, config.dataDir);
      if (!done) return err("Project not found");
      const { result } = done;
      return ok({ status: "restored", restored_seconds: result.restored_seconds });
    },
  );

  // ─────────────────────────────────────────────
  // brand - Get/set brand kit, manage brand assets
  // ─────────────────────────────────────────────

  tool(
    "brand",
    "Get, set, or extract a tenant's brand kit (colors, fonts, logo, style, assets). Pass a url to extract + store the brand kit from a website. Pass no fields to get the current brand kit. Pass fields to update.",
    {
      tenant_id: z.string().optional(),
      url: z.string().optional().describe("Extract + store the brand kit from this website URL (colors, fonts, logos, theme) -- no video is generated."),
      enhance: z.boolean().optional().describe("Run LLM brand analysis during URL extraction (slower, richer guidelines)."),
      include_images: z.boolean().optional().describe("During URL extraction, also crawl the site (entry + interior product/feature pages), download product/background imagery, caption each with a vision LLM, and store them as described brand assets."),
      crawl_depth: z.number().int().min(0).max(2).optional().describe("Link-hops beyond the entry page to crawl for imagery (0=entry only, max 2). Only used with include_images."),
      max_images: z.number().int().min(1).max(40).optional().describe("Max images to keep, ranked largest-first. Only used with include_images."),
      colors: z.object({
        primary: z.string().optional(),
        secondary: z.string().optional(),
        accent: z.string().optional(),
        background: z.string().optional(),
        surface: z.string().optional(),
        text: z.string().optional(),
        text_muted: z.string().optional(),
      }).optional(),
      fonts: z.array(z.object({
        family: z.string(),
        source: z.enum(["google", "custom", "system"]),
        weights: z.array(z.number()).optional(),
        url: z.string().optional(),
      })).optional(),
      logo: z.object({
        url: z.string(),
        placement: z.string().optional(),
        height: z.number().optional(),
      }).optional(),
      logos: z.array(z.object({
        name: z.string(),
        url: z.string(),
        variant: z.enum(["full", "icon", "wordmark"]),
        theme: z.enum(["dark", "light", "any"]),
        height: z.number().optional(),
      })).optional().describe("Logo variants (full, icon, wordmark) for different backgrounds"),
      assets: z.array(z.object({
        name: z.string(),
        url: z.string(),
        type: z.enum(["background", "intro", "outro", "watermark", "music", "product", "screenshot", "image"]).describe("Asset type"),
        description: z.string().optional().describe("Model-readable caption so the AI can pick the right asset"),
        tags: z.array(z.string()).optional(),
        source_url: z.string().optional().describe("Original image/page URL the asset came from"),
        width: z.number().optional(),
        height: z.number().optional(),
        duration: z.number().optional().describe("Duration in seconds (video/audio assets)"),
        person: z.object({ name: z.string(), title: z.string().optional(), say: z.string().optional().describe("How the voice says the name when it differs, e.g. 'Max DAA-vish'") }).optional().describe("A person in the picture (a host, a founder): the writer casts them by this name and title, with this picture as their headshot"),
        crop: z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1), w: z.number().gt(0).max(1), h: z.number().gt(0).max(1) }).optional().describe("The part of the picture to show, as fractions (a face cut from a flyer or team photo)"),
      })).optional().describe("Brand assets (backgrounds, intros, outros, watermarks, music, and the brand library: product/screenshot/image surfaces -- real emails, landing pages, ads, tool logos, people's headshots -- that the storyboard writer reaches for before a plain card)"),
      style: z.object({
        border_radius: z.string().optional(),
        motion: z.enum(["minimal", "punchy", "cinematic"]).optional(),
      }).optional(),
      guidelines: z.string().optional().describe("Free-form brand rules for the AI (e.g. logo placement, color usage, tone). Injected into generation prompts."),
      remove_assets: z.array(z.string()).optional().describe("Names of existing brand assets to remove from the kit (e.g. to prune duplicates)."),
    },
    async (params) => {
      // Extract + store the brand kit from a URL (no video generated).
      if (params.url) {
        try {
          const { kit, summary } = await extractAndStoreBrand(params.tenant_id, params.url, params.enhance ?? false, {
            includeImages: params.include_images ?? false,
            depth: params.crawl_depth,
            maxImages: params.max_images,
          });
          return ok({ status: "brand_extracted", tenant_id: params.tenant_id, source_url: params.url, brand_kit: kit, summary });
        } catch (e: any) {
          return err(`Brand extraction failed for ${params.url}: ${e?.message || e}`);
        }
      }

      const hasUpdates = params.colors || params.fonts || params.logo || params.logos || params.assets || params.style || params.guidelines || (params.remove_assets && params.remove_assets.length > 0);

      if (!hasUpdates) {
        // Get brand kit
        const kit = await loadBrandKit(params.tenant_id);
        return ok(kit || { message: "No brand kit configured" });
      }

      // Set/update brand kit
      const existing = await loadBrandKit(params.tenant_id);
      // Merge logos: append new, replace by name
      let mergedLogos: any[] = existing?.logos || [];
      const upsertLogo = (newLogo: any) => {
        const idx = mergedLogos.findIndex((l: any) => l.name === newLogo.name);
        if (idx >= 0) mergedLogos[idx] = newLogo;
        else mergedLogos.push(newLogo);
      };
      if (params.logos) {
        for (const newLogo of params.logos) upsertLogo(newLogo);
      }
      // Back-compat: the single `logo` param is coerced into the logos array
      // (the brand kit only carries `logos[]` now -- the storyboard builder reads that).
      if (params.logo) {
        upsertLogo({
          name: "primary",
          url: params.logo.url,
          variant: "full" as const,
          theme: "any" as const,
          height: params.logo.height,
          placement: params.logo.placement,
        });
      }

      // Merge assets: append new, replace by name+type
      let mergedAssets: any[] = existing?.assets || [];
      if (params.assets) {
        for (const newAsset of params.assets) {
          const idx = mergedAssets.findIndex((a: any) => a.name === newAsset.name && a.type === newAsset.type);
          if (idx >= 0) mergedAssets[idx] = newAsset as any;
          else mergedAssets.push(newAsset as any);
        }
      }
      // Remove assets by name (e.g. pruning duplicates).
      if (params.remove_assets && params.remove_assets.length > 0) {
        const toRemove = new Set(params.remove_assets);
        mergedAssets = mergedAssets.filter((a: any) => !toRemove.has(a.name));
      }

      const kit: BrandKit = {
        colors: {
          primary: "#5B21B6",
          secondary: "#7C3AED",
          accent: "#A78BFA",
          background: "#0f172a",
          surface: "#1e293b",
          text: "#ffffff",
          text_muted: "#94a3b8",
          ...existing?.colors,
          ...params.colors,
        },
        fonts: params.fonts || existing?.fonts || [
          { family: "Inter", source: "google" as const, weights: [400, 500, 600, 700, 800] },
        ],
        logos: mergedLogos.length > 0 ? mergedLogos : undefined,
        assets: mergedAssets.length > 0 ? mergedAssets : undefined,
        style: {
          border_radius: "12px",
          motion: "cinematic" as const,
          ...existing?.style,
          ...params.style,
        },
        guidelines: params.guidelines ?? existing?.guidelines,
      };

      await saveBrandKit(params.tenant_id, kit);
      return ok(kit);
    },
  );

  // ─────────────────────────────────────────────
  // render - Render project or scene preview
  // ─────────────────────────────────────────────

  tool(
    "revise",
    "Surgically revise ONE scene from a natural-language instruction. Patches the scene's codegen source (fast SEARCH/REPLACE), versions the prior source, and re-runs the fast legibility/runtime gates. Pass `element` to scope the change to a selected element; omit it to revise the whole scene. For a full from-scratch redo of a scene use generate with target='scene'.",
    {
      tenant_id: z.string().optional(),
      project_id: z.string(),
      scene_id: z.string().describe("The scene to revise"),
      instruction: z.string().describe("What to change, in plain language"),
      element: z.object({
        tagName: z.string().optional(),
        classList: z.array(z.string()).optional(),
        text: z.string().optional(),
        outerHTMLSnippet: z.string().optional(),
        compType: z.string().optional(),
      }).optional().describe("The selected element's context (omit for a whole-scene revise)"),
      skip_gates: z.boolean().optional().describe("Skip the fast legibility/runtime gates (faster)"),
      token: z.string().optional().describe("Auth token (required when AUTH_TOKENS is configured)"),
    },
    async (params) => {
      // Transport already enforces auth; per-tool `token` is optional (validate if present).
      if (isAuthEnabled() && params.token && !validateToken(params.token)) {
        return err("Invalid token");
      }
      let llmConfig;
      try { llmConfig = llmConfigFromEnv(); } catch (e: any) { return err(`LLM not configured: ${e.message}`); }
      const result = await reviseScene({
        tenantId: params.tenant_id,
        projectId: params.project_id,
        sceneId: params.scene_id,
        instruction: params.instruction,
        element: params.element,
        llmConfig,
        skipGates: params.skip_gates,
      });
      if (!result.ok) return err(result.error || "Revise failed");
      // Don't echo the full scene HTML back to the model (it's large); summarize.
      return ok({
        ok: true,
        component_type: result.componentType,
        revision_id: result.revisionId,
        blocks_applied: result.blocksApplied,
        full_rewrite: result.fullRewrite,
        defects: result.defects,
        // Post-apply verification: declared CSS the browser did NOT honor
        // (clamped by another rule, or the selector matched nothing). If
        // non-empty, the visual change you asked for likely did NOT land --
        // fix the named cause in a follow-up revise.
        layout_warnings: result.layout_warnings,
        scene_html_bytes: result.sceneHtml?.length ?? 0,
      });
    },
  );

  // ─────────────────────────────────────────────
  // storyboard - Surgical per-scene ops on a DRAFT board
  // ─────────────────────────────────────────────
  // The MCP twin of Studio's draft-view ✕ / card-revise / "+" strip. Without
  // this, the only MCP path to "delete two scenes" was a whole-board redraft
  // (minutes of LLM, every scene mutable). Same queueSurgicalSceneOp the
  // Studio route uses: splice semantics, other scenes byte-identical, cards
  // re-photographed before the job completes.
  tool(
    "storyboard",
    "Surgically edit ONE scene of a project's storyboard (before or after a build; a built film is rebuilt from its board with generate mode='full') -- the per-scene grain of the golden workflow's iterate loop. Exactly one of: delete_index (remove that scene -- instant, data-only, no LLM), scene_index + feedback (re-author just that scene from the feedback), insert_at + feedback (author ONE new scene and splice it in at that position). All other scenes stay byte-identical, and the storyboard cards re-photograph before the job completes. Whole-board redrafts stay generate(mode='storyboard') + feedback. Indices are 0-based positions in the current board (check with get first if unsure). Returns a job -- poll with job(action='status').",
    {
      tenant_id: z.string().optional(),
      project_id: z.string(),
      delete_index: z.number().int().min(0).optional()
        .describe("Remove the scene at this 0-based position (instant; no feedback needed)"),
      scene_index: z.number().int().min(0).optional()
        .describe("Re-author ONLY the scene at this 0-based position from `feedback`"),
      insert_at: z.number().int().min(0).optional()
        .describe("Author ONE new scene from `feedback` and splice it in at this 0-based position"),
      feedback: z.string().optional()
        .describe("What the revised/inserted scene should be (required for scene_index / insert_at)"),
    },
    async (params) => {
      const tenantId = params.tenant_id; // stamped by the tool registrar
      if (!tenantId) return err("tenant_id could not be resolved");
      const ops = [params.delete_index, params.scene_index, params.insert_at]
        .filter((v) => v !== undefined).length;
      if (ops !== 1) {
        return err("Pass exactly one of delete_index, scene_index, or insert_at");
      }
      if (params.delete_index === undefined && !String(params.feedback || "").trim()) {
        return err("feedback is required for scene_index / insert_at");
      }
      const project = await loadProject(tenantId, params.project_id);
      if (!project) return err(`Project ${params.project_id} not found`);
      const boardLen = project.storyboard?.scenes?.length || 0;
      if (!boardLen) return err("Project has no draft storyboard (already built? use revise/update on scenes instead)");
      const idx = params.delete_index ?? params.scene_index ?? params.insert_at ?? 0;
      const maxIdx = params.insert_at !== undefined ? boardLen : boardLen - 1;
      if (idx > maxIdx) return err(`Index ${idx} out of range (board has ${boardLen} scenes)`);
      const res = queueSurgicalSceneOp(tenantId, params.project_id, {
        delete_index: params.delete_index,
        scene_index: params.scene_index,
        insert_at: params.insert_at,
        feedback: String(params.feedback || "").trim(),
      });
      if ("error" in res) return err(res.error);
      return ok({
        status: "queued",
        job_id: res.job.id,
        op: params.delete_index !== undefined ? "delete" : params.scene_index !== undefined ? "revise" : "insert",
        index: idx,
        board_scenes_before: boardLen,
        message: `Surgical ${params.delete_index !== undefined ? "delete" : params.scene_index !== undefined ? "scene revise" : "scene insert"} queued. Poll with job(action='status', job_id='${res.job.id}').`,
      });
    },
  );

  tool(
    "render",
    "Render a project to its output format, or render a single scene as a preview image (pass scene_id). " +
      "ITERATE BEFORE YOU RENDER -- the cheap-to-expensive ladder: (1) paper-edit the beats and get sign-off, " +
      "(2) proof layout with single-scene stills (scene_id), (3) review motion LIVE in the project's studio_url " +
      "(every project response includes it; Studio plays scenes in the browser with no render), " +
      "(4) first full motion pass with quality:'preview' (lower fps, much faster), (5) production render only to ship. " +
      "A production render captures every scene frame-by-frame (~2min/scene cold; unchanged scenes are free via the scene cache). " +
      "NEVER edit a project while its render job runs.",
    {
      tenant_id: z.string().optional(),
      project_id: z.string(),
      scene_id: z.string().optional().describe("If provided, renders a single scene preview image"),
      at_time: z.coerce.number().optional().describe("With scene_id: the scene second the still is taken at (default a third of the way in) -- proof the beat you mean, e.g. the moment a card lands"),
      quality: z.enum(["preview", "production"]).optional().describe("Render quality (default: production)"),
      format: z.enum(["video", "image", "slideshow", "gif", "social", "email-header", "thumbnail"]).optional().describe("Override output format (default: project format)"),
      audio_only: z.boolean().optional().describe("Skip scene rendering; only (re-)apply audio mix + overlays to the existing rendered video. Requires a prior full render."),
      export: z.string().optional().describe("Resize the film's FINISHED render for where it ships, in seconds and without rendering: a platform ('x': fits X's 1280x1024 cap, checks its length and file limits) or an exact size of the same shape ('1280x720'). Writes output.<target>.mp4 beside the master and returns its download_url. Refuses another shape (needs a re-layout), a larger size (render bigger) and a stale render (render first)."),

      token: z.string().optional().describe("Auth token (required when AUTH_TOKENS is configured)"),
    },
    async (params) => {
      // Auth check
      // The /mcp transport already enforces auth (Bearer) before any tool runs,
      // so the per-tool `token` arg is optional — connectors authenticate at the
      // transport, not by passing a token argument. Validate it only if supplied
      // (back-compat for static-token / curl callers).
      if (isAuthEnabled() && params.token && !validateToken(params.token)) {
        return err("Invalid token");
      }
      const project = await loadProject(params.tenant_id, params.project_id);
      if (!project) return err("Project not found");

      // Status gating. A DRAFT WITH SCENES is a hand-built film (scenes
      // added one by one with add, no storyboard ever made): it renders.
      // Measured on proj_790dc4fa (the develop. rebuild): five built scenes
      // refused with "needs a storyboard first" until the status was set by hand.
      if (project.status === "draft" && !(project.scenes || []).length) {
        return err("Project needs a storyboard first. Run generate with mode='storyboard' to create a storyboard.");
      }
      if (project.status === "storyboard") {
        return err("Project has a storyboard but scenes haven't been generated yet. Run generate with mode='full' to build scenes from the storyboard.");
      }

      // Scene preview
      if (params.scene_id) {
        const scene = project.scenes.find((s) => s.id === params.scene_id);
        if (!scene) return err("Scene not found");

        try {
          const sceneAssembler = await import("./core/scene-assembler.js");
          const captureModule = await import("./core/capture.js");

          const types = new Set(scene.components.map((c) => c.type));
          // loadSource searches project -> TENANT -> library (recursively, so
          // captured components living FLAT in the tenant dir resolve too).
          // The old local helper skipped the tenant library entirely, so a
          // scene cast with a captured/custom component previewed BLANK.
          const { loadSource } = await import("./core/layout-inspect.js");
          const components: Array<{ type: string; source: string }> = [];
          for (const t of types) {
            const source = await loadSource(t, params.tenant_id!, params.project_id);
            if (source) components.push({ type: t, source });
          }

          const html = await sceneAssembler.assembleScene({
            scene, components, brandKit: project.brand_kit, canvas: project.canvas, gsapDir: config.gsapDir,
          });

          const workDir = path.join(projectDir(params.tenant_id, params.project_id), "_work");
          const htmlPath = path.join(workDir, `preview_${scene.id}.html`);
          const outputPath = path.join(
            projectOutputDir(params.tenant_id, params.project_id),
            `preview_${scene.id}.png`,
          );

          await fs.mkdir(workDir, { recursive: true });
          await fs.writeFile(htmlPath, html);

          await captureModule.captureSingleFrame({
            htmlPath, outputPath,
            width: project.canvas.width, height: project.canvas.height,
            atTime: params.at_time != null
              ? Math.max(0, Math.min(params.at_time, scene.duration_seconds - 0.05))
              : scene.duration_seconds / 3,
          });

          return ok({
            status: "rendered",
            scene_id: scene.id,
            image_url: outputUrl(params.tenant_id!, params.project_id, path.basename(outputPath)),
          });
        } catch (e: any) {
          return err(`Scene render failed: ${e.message}`);
        }
      }

      // Export: resize the finished render, no new render.
      if (params.export) {
        const target = parseExportTarget(params.export);
        if ("error" in target) return err(target.error);
        const res = await exportRender({
          outputDir: projectOutputDir(params.tenant_id!, params.project_id),
          projectUpdatedAt: project.updated_at,
          rendering: !!activeRender(params.tenant_id!, params.project_id),
          target,
        });
        if (!res.ok) return err(res.reason);
        return ok({
          status: "exported",
          target: res.target,
          width: res.width,
          height: res.height,
          duration_seconds: Number(res.duration.toFixed(2)),
          size_bytes: res.size_bytes,
          download_url: outputUrl(params.tenant_id!, params.project_id, res.filename),
          message: res.already_fits
            ? "The render already fits " + res.target + "; the export is the master as it is."
            : "Resized from the finished render -- same film, " + res.width + "x" + res.height + ". The master output.mp4 is unchanged.",
        });
      }

      // Full project render -- queue it and return immediately
      if (project.scenes.length === 0) return err("Project has no scenes");

      // Apply format override if specified (e.g. render video project as social batch)
      if (params.format && params.format !== project.format) {
        project.format = params.format;
        const { saveProject } = await import("./persistence/project.js");
        await saveProject(project);
      }

      const job = queueRender(params.tenant_id, params.project_id, {
        quality: params.quality,
        audioOnly: params.audio_only,
      });

      return ok({
        status: job.reused ? "already_rendering" : "queued",
        job_id: job.id,
        project_id: project.project_id,
        message: (job.reused
          ? "This film is ALREADY rendering (job " + job.id + ", " + (job.progress?.percent ?? 0) + "%). " +
            "Returning that job rather than starting a second render beside it -- two renders of one film " +
            "each fork a browser per scene and both crawl. "
          : "Render queued. ") +
          "Use get(target='job', job_id='" + job.id + "') to check status; the completed job includes download_url -- a direct MP4 link to give the user (no server access needed).",
      });
    },
  );

  // ─────────────────────────────────────────────
  // upload - Upload an asset to a project
  // ─────────────────────────────────────────────

  // ─────────────────────────────────────────────
  // sticker - the house sticker library
  // ─────────────────────────────────────────────
  tool(
    "sticker",
    "The HOUSE STICKER LIBRARY (shared by every tenant): die-cut stickers in one house style -- a stack of cash on 'money', a chimp on 'MailChimp' (never a brand's logo), a rocket on 'launch'. action='list' returns every sticker by name with its tags. action='make' draws a new one in the house style from a name and a subject (what to draw) and adds it to the library (~15 s). Use a sticker by NAME on a component: sticker-prop {kind:'image', sticker:'money-stack'} for one sticker popping in, sticker-rain {sticker:'dollar-bill'} for a shower. A name the library lacks is also drawn automatically the first time a component uses it.",
    {
      tenant_id: z.string().optional(),
      action: z.enum(["list", "make"]).describe("list: the library. make: draw a new sticker."),
      name: z.string().optional().describe("make: the sticker's name (e.g. 'taco'); becomes its address"),
      subject: z.string().optional().describe("make: what to draw, plainly (e.g. 'a cartoon taco with a happy face'). No logos or text -- the house style forbids them."),
      query: z.string().optional().describe("list: filter by a word (matches names and tags)"),
    },
    async (params) => {
      if (params.action === "make") {
        if (!params.name) return err("make needs a name");
        try {
          const entry = await mintSticker(config.dataDir, params.name, params.subject);
          return ok({ sticker: entry, use: { type: "sticker-prop", data: { kind: "image", sticker: entry.name } } });
        } catch (e: any) { return err(`Could not draw the sticker: ${e?.message || e}`); }
      }
      const lib = await ensureStickerLibrary(config.dataDir);
      const q = String(params.query || "").toLowerCase().trim();
      const rows = lib.filter((e) => !q || e.name.includes(q) || e.tags.some((t) => t.includes(q)));
      return ok({ count: rows.length, stickers: rows.map((e) => ({ name: e.name, tags: e.tags, url: e.url, source: e.source })) });
    },
  );

  tool(
    "generate_clip",
    "Generate a standalone AI video clip with Veo (diffusion video) from a text prompt -- a talking-head take (Veo generates the VOICE too: put the spoken line in quotes inside the prompt), a branded shot no stock library has, or b-roll to attach to a project later. Async: returns a job_id to poll with get(target='job'); the completed job carries download_url, and the clip is saved as a tenant brand video asset so it can be referenced in briefs/uploads. Clips are ~8 seconds. ASSET MODES: mode='cutout' draws a TRANSPARENT PNG sticker with the image model instead of Veo (~15 s, no clip; prompt = what to draw, e.g. 'a cartoon taco'), saved as a *-cutout.png brand image; mode='texture' high-passes a frame of a Veo clip into a neutral surface tile (prompt 'extreme close-up macro photograph of <surface>, filling the frame, static'). Clip and texture need GEMINI_API_KEY on the server.",
    {
      tenant_id: z.string().optional(),
      prompt: z.string().describe("The shot as a cinematography direction: subject, action, camera move, light. For speech, include the line in quotes: \"a friendly woman looks into the camera and says: 'One conversation becomes a campaign.'\" For mode='cutout': just what to draw (a cartoon taco). For mode='texture': a macro surface photo filling the frame, static."),
      aspect_ratio: z.enum(["16:9", "9:16"]).optional().describe("Clip aspect (default 16:9; use 9:16 for reels)"),
      name: z.string().optional().describe("Filename stem for the saved clip (default: clip_<jobid>)"),
      reference_image: z.string().optional().describe("CHARACTER CONSISTENCY: an /assets/... URL or server path to an image the clip animates FROM (first-frame conditioning). Use a frame of a prior take (or a character still) to keep the same presenter across clips."),
      mode: z.enum(["clip", "cutout", "texture"]).optional().describe("clip (default): just the video. cutout: a transparent PNG sticker drawn by the image model (no video). texture: also high-pass a frame -> neutral surface tile asset (paper/linen worlds)."),
    },
    async (params) => {
      // Register a minted still in the kit's assets[] -- writing the PNG to
      // the images directory is NOT enough. Both consumers of a minted still
      // read the MANIFEST, not the disk: deriveWorld resolves the paper
      // world's photographic tooth from `*-texture.png` entries, and the motif
      // resolver auto-fills `visual_system.motif.assets` from `*-cutout.png`
      // entries. Unregistered, a minted texture silently never reaches the
      // paper, and a minted sticker set still throws "no cutout assets exist".
      const registerStill = async (tid: string, stem: string, mode: string, stillUrl: string, description: string) => {
        try {
          const kit = await loadBrandKit(tid);
          if (!kit) return;
          if (!kit.assets) kit.assets = [];
          const entry = { name: `${stem}-${mode}`, url: stillUrl, type: "image" as const, description, tags: [mode, "generated"] };
          const at = kit.assets.findIndex((a: any) => a?.url === stillUrl);
          if (at >= 0) kit.assets[at] = entry as any;
          else kit.assets.push(entry as any);
          await saveBrandKit(tid, kit);
        } catch (regErr: any) {
          console.warn("Failed to register the generated still in the brand kit:", regErr?.message);
        }
      };
      // A CUTOUT IS A STILL: drawn by the image model with a transparent
      // ground (core/sticker-library.ts, the house sticker style), not keyed
      // off a frame of an 8-second Veo video. The video route took minutes,
      // cost a clip, and left green fringes; this one is ~15 s. Same contract:
      // a job, and a `*-cutout.png` brand image the motif resolver finds.
      if (params.mode === "cutout") {
        const tid = params.tenant_id!;
        const job = queueJob("generate", tid, async (j) => {
          j.progress = { step: "cutout", percent: 20, detail: "Drawing the sticker (image model, ~15 s)" };
          const stem = (params.name || `sticker_${j.id.replace(/^job_/, "")}`).replace(/[^a-zA-Z0-9_-]/g, "_");
          const imgDir = path.join(config.dataDir, tid, "brand-kit", "assets", "images");
          const pngName = `${stem}-cutout.png`;
          const subject = cutoutSubject(params.prompt);
          await drawSticker(subject, path.join(imgDir, pngName), { format: "png", maxSide: 1024 });
          const stillUrl = `/assets/${tid}/brand-kit/images/${pngName}`;
          await registerStill(tid, stem, "cutout", stillUrl, `Illustrated cutout with a transparent ground (house sticker style): ${subject.slice(0, 160)}`);
          j.progress = { step: "done", percent: 100, detail: "Sticker ready" };
          return {
            asset_url: stillUrl,
            download_url: `${config.publicUrl}${stillUrl}`,
            still: { asset_url: stillUrl, download_url: `${config.publicUrl}${stillUrl}`, kind: "cutout" },
            model: DEFAULT_IMAGE_MODEL,
            note: "A brand image asset -- place it on a scene (sticker-prop kind 'image' with src) or let a cutout motif pick it up. For a sticker every tenant can use by name, the sticker tool's make is the same drawing.",
          };
        });
        return ok({ job_id: job.id, status: job.status, message: `Sticker queued (image model, ~15 s). Poll with get(target='job', job_id='${job.id}').` });
      }
      if (!process.env.GEMINI_API_KEY) {
        return err("GEMINI_API_KEY is not configured on this server -- diffusion video is unavailable.");
      }
      const tenantId = params.tenant_id!;
      const aspect = params.aspect_ratio || "16:9";
      // Resolve a reference image (/assets URL or raw server path) to disk.
      let referenceImagePath: string | undefined;
      if (params.reference_image) {
        const ref = params.reference_image;
        const brandMatch = ref.match(/^\/assets\/([^/]+)\/brand-kit\/(.+)$/);
        const projMatch = ref.match(/^\/assets\/([^/]+)\/projects\/([^/]+)\/assets\/(.+)$/);
        const resolvedRef: string = brandMatch
          ? path.resolve(config.dataDir, brandMatch[1], "brand-kit", "assets", decodeURIComponent(brandMatch[2]))
          : projMatch
            ? path.resolve(config.dataDir, projMatch[1], "projects", projMatch[2], "assets", decodeURIComponent(projMatch[3]))
            : ref;
        try {
          await fs.access(resolvedRef);
        } catch {
          return err(`reference_image not found on the server: ${ref}`);
        }
        referenceImagePath = resolvedRef;
      }
      const job = queueJob("generate", tenantId, async (j) => {
        j.progress = { step: "veo", percent: 10, detail: "Generating the clip (Veo -- typically 1-3 minutes)" };
        const stem = (params.name || `clip_${j.id.replace(/^job_/, "")}`).replace(/[^a-zA-Z0-9_-]/g, "_");
        const filename = `${stem}.mp4`;
        const outputDir = path.join(config.dataDir, tenantId, "brand-kit", "assets", "video");
        const clip = await generateVideoClip({ prompt: params.prompt, aspectRatio: aspect, outputDir, filename, referenceImagePath });
        if (!clip) {
          throw new Error(`Veo returned no clip: ${lastVideoGenError() || "unknown failure (see server logs)"}`);
        }
        const servedUrl = `/assets/${tenantId}/brand-kit/video/${filename}`;
        // Asset modes: distill the clip into a still brand asset (task #54).
        let still: { asset_url: string; download_url: string; kind: string } | undefined;
        if (params.mode === "texture") {
          j.progress = { step: params.mode, percent: 80, detail: `Processing the ${params.mode} still` };
          const { processClipToTexture } = await import("./media/video-gen.js");
          const imgDir = path.join(config.dataDir, tenantId, "brand-kit", "assets", "images");
          await fs.mkdir(imgDir, { recursive: true });
          const pngName = `${stem}-${params.mode}.png`;
          const pngPath = path.join(imgDir, pngName);
          await processClipToTexture(path.join(outputDir, filename), pngPath);
          const stillUrl = `/assets/${tenantId}/brand-kit/images/${pngName}`;
          still = { asset_url: stillUrl, download_url: `${config.publicUrl}${stillUrl}`, kind: params.mode };
          await registerStill(tenantId, stem, params.mode, stillUrl, `Neutral-gray surface tooth tile, distilled from a generated clip: ${params.prompt.slice(0, 160)}`);
        }
        j.progress = { step: "done", percent: 100, detail: still ? `Clip + ${still.kind} still ready` : "Clip ready" };
        return {
          asset_url: servedUrl,
          download_url: `${config.publicUrl}${servedUrl}`,
          ...(still ? { still } : {}),
          model: clip.model,
          aspect_ratio: aspect,
          note: still
            ? `The ${still.kind} still is a brand image asset -- reference still.asset_url in briefs or place it on a scene (cutout: an image component / illustrated prop; texture: a surface tile for feathered-stamp compositing).`
            : "Attach to a film by referencing this /assets URL in a generate/revise brief, or place it on a scene as a video component src.",
        };
      });
      return ok({
        job_id: job.id,
        status: job.status,
        message: `Veo clip queued. Poll with get(target='job', job_id='${job.id}') -- the completed job includes download_url.`,
      });
    },
  );

  tool(
    "generate_presenter",
    "Generate a consistent AI presenter delivering a FULL SCRIPT (script-to-presenter). Splits the speech into ~8s Veo takes at sentence boundaries, anchors every take to a reference frame from take 1 (same face/framing/light; voice consistency is best-effort), whisper-verifies each take, and stitches them into ONE clip saved as a tenant brand video asset -- ready to pass to generate as speaker_source for a speaker-led film. Async job; caps at 8 takes (~60s of speech). Requires GEMINI_API_KEY.",
    {
      tenant_id: z.string().optional(),
      script: z.string().describe("The full speech, verbatim. Written sentences -- each take covers ~22 words, split at sentence boundaries."),
      presenter: z.string().optional().describe("Presenter description: appearance, setting, light. Default: a friendly professional presenter at a bright modern desk."),
      aspect_ratio: z.enum(["16:9", "9:16"]).optional().describe("Clip aspect (default 16:9)"),
      name: z.string().optional().describe("Filename stem (default presenter_<jobid>)"),
    },
    async (params) => {
      if (!process.env.GEMINI_API_KEY) {
        return err("GEMINI_API_KEY is not configured on this server -- diffusion video is unavailable.");
      }
      const tenantId = params.tenant_id!;
      const aspect = params.aspect_ratio || "16:9";
      const job = queueJob("generate", tenantId, async (j) => {
        const stem = (params.name || `presenter_${j.id.replace(/^job_/, "")}`).replace(/[^a-zA-Z0-9_-]/g, "_");
        const outputDir = path.join(config.dataDir, tenantId, "brand-kit", "assets", "video");
        const result = await generatePresenterVideo({
          script: params.script,
          presenter: params.presenter,
          aspectRatio: aspect,
          outputDir,
          nameStem: stem,
          onProgress: (detail, fraction) => {
            j.progress = { step: "presenter", percent: Math.round(5 + fraction * 90), detail };
          },
        });
        j.progress = { step: "done", percent: 100, detail: "Presenter clip ready" };
        const servedUrl = `/assets/${tenantId}/brand-kit/video/${stem}.mp4`;
        return {
          asset_url: servedUrl,
          download_url: `${config.publicUrl}${servedUrl}`,
          model: result.model,
          takes: result.takes.map((t, i) => ({
            take: i + 1,
            asset_url: `/assets/${tenantId}/brand-kit/video/${t.filename}`,
            scripted_line: t.line,
            heard_by_whisper: t.transcript ?? "(transcription unavailable)",
          })),
          seam_seconds: result.seams,
          note: "Pass asset_url to generate as speaker_source for a speaker-led film (her voice becomes the soundtrack; scenes cut on her sentences). Compare scripted_line vs heard_by_whisper per take -- Veo occasionally paraphrases; regenerate a single take with generate_clip + reference_image if one drifted. Voice consistency across takes is best-effort; listen before shipping. seam_seconds marks each take boundary in the stitched clip: the cuts are trimmed and pose-matched, but the surest hide is an editor's -- brief the film to cut away to the product surface at those moments.",
        };
      });
      return ok({
        job_id: job.id,
        status: job.status,
        message: `Presenter generation queued (one Veo take per ~22 words -- expect 1-3 min per take). Poll with get(target='job', job_id='${job.id}').`,
      });
    },
  );

  tool(
    "upload",
    "Upload an asset (image, video, audio) to a project or to the tenant brand kit. Set target='brand' to upload a brand asset.",
    {
      tenant_id: z.string().optional(),
      project_id: z.string().optional(),
      target: z.enum(["project", "brand"]).optional().describe("Upload target (default: project)"),
      url: z.string().optional().describe("URL to download the asset from"),
      name: z.string().describe("Asset name/filename"),
      asset_type: z.enum(["image", "video", "audio", "logo", "font", "intro", "outro", "background", "watermark", "music", "other"]).optional(),
    },
    async (params) => {
      const target = params.target || "project";

      if (target === "brand") {
        if (!params.url) return err("url is required for brand asset upload");
        const assetType = params.asset_type || "other";

        // Download the file from URL (normalize Drive/Dropbox share links first)
        try {
          const response = await fetch(normalizeDownloadUrl(params.url));
          if (!response.ok) return err(`Failed to download: HTTP ${response.status}`);
          const buffer = Buffer.from(await response.arrayBuffer());

          // Determine filename
          const filename = params.name.includes(".") ? params.name : `${params.name}.${guessExtension(response.headers.get("content-type") || "")}`;

          // Save to brand-kit assets directory
          const assetDir = path.join(config.dataDir, params.tenant_id, "brand-kit", "assets", assetType);
          await fs.mkdir(assetDir, { recursive: true });
          const filePath = path.join(assetDir, filename);
          await fs.writeFile(filePath, buffer);

          // Return the served URL
          const servedUrl = `/assets/${params.tenant_id}/brand-kit/${assetType}/${filename}`;

          // Auto-register a logo upload into the brand kit's logos[] (the storyboard builder
          // reads logos[], so an uploaded logo must land there to be usable).
          if (assetType === "logo") {
            try {
              const kit = await loadBrandKit(params.tenant_id) || {
                colors: { primary: "#5B21B6", secondary: "#7C3AED", accent: "#A78BFA", background: "#0f172a", surface: "#1e293b", text: "#ffffff", text_muted: "#94a3b8" },
                fonts: [{ family: "Inter", source: "google" as const, weights: [400, 600, 800] }],
                style: { border_radius: "12px", motion: "cinematic" as const },
              };
              if (!kit.logos) kit.logos = [];
              const newLogo = { name: params.name, url: servedUrl, variant: "full" as const, theme: "any" as const };
              const existingIdx = kit.logos.findIndex((l) => l.name === newLogo.name);
              if (existingIdx >= 0) kit.logos[existingIdx] = newLogo;
              else kit.logos.push(newLogo);
              await saveBrandKit(params.tenant_id, kit);
            } catch (regErr: any) {
              console.warn("Failed to auto-register brand logo:", regErr.message);
            }
          }

          // Auto-register in brand kit metadata
          const brandAssetTypes = ["background", "intro", "outro", "watermark", "music"];
          if (brandAssetTypes.includes(assetType)) {
            try {
              const kit = await loadBrandKit(params.tenant_id) || {
                colors: { primary: "#5B21B6", secondary: "#7C3AED", accent: "#A78BFA", background: "#0f172a", surface: "#1e293b", text: "#ffffff", text_muted: "#94a3b8" },
                fonts: [{ family: "Inter", source: "google" as const, weights: [400, 600, 800] }],
                style: { border_radius: "12px", motion: "cinematic" as const },
              };
              if (!kit.assets) kit.assets = [];

              // Probe media metadata via ffprobe
              let assetWidth: number | undefined;
              let assetHeight: number | undefined;
              let assetDuration: number | undefined;
              try {
                const { execFile: execFileCb } = await import("node:child_process");
                const { promisify } = await import("node:util");
                const execFileP = promisify(execFileCb);
                const probe = await execFileP("ffprobe", [
                  "-v", "quiet", "-print_format", "json", "-show_format", "-show_streams", filePath,
                ]);
                const probeData = JSON.parse(probe.stdout);
                const videoStream = probeData.streams?.find((s: any) => s.codec_type === "video");
                if (videoStream) {
                  assetWidth = videoStream.width;
                  assetHeight = videoStream.height;
                }
                const imageStream = !videoStream && probeData.streams?.find((s: any) => s.codec_type === "video" || s.codec_name === "png" || s.codec_name === "mjpeg");
                if (imageStream && !assetWidth) {
                  assetWidth = imageStream.width;
                  assetHeight = imageStream.height;
                }
                if (probeData.format?.duration) {
                  assetDuration = parseFloat(probeData.format.duration);
                }
              } catch { /* probe failed, skip metadata */ }

              // ── Normalize video keyframes for seekability ──
              // Chromium headless can only seek to keyframes. Re-encode if too sparse.
              if (assetDuration && assetDuration > 0.5) {
                try {
                  const { execFile: execFileCb2 } = await import("node:child_process");
                  const { promisify: promisify2 } = await import("node:util");
                  const execFileP2 = promisify2(execFileCb2);
                  const kfProbe = await execFileP2("ffprobe", [
                    "-v", "quiet", "-select_streams", "v",
                    "-show_entries", "packet=flags",
                    "-of", "csv", filePath,
                  ]);
                  const keyframeCount = (kfProbe.stdout.match(/K/g) || []).length;
                  const totalFrames = (kfProbe.stdout.trim().split("\n") || []).length;
                  const keyframeInterval = totalFrames > 0 ? totalFrames / Math.max(keyframeCount, 1) : 0;
                  // Re-encode if keyframes are more than 1 second apart
                  if (keyframeInterval > 30 || keyframeCount <= 1) {
                    console.log(`  Video keyframe normalization: ${keyframeCount} keyframes in ${totalFrames} frames (interval: ${keyframeInterval.toFixed(0)}). Re-encoding with -g 15...`);
                    const tmpPath = filePath + ".tmp.mp4";
                    await execFileP2("ffmpeg", [
                      "-y", "-i", filePath,
                      "-c:v", "libx264", "-profile:v", "baseline", "-level", "3.0",
                      "-preset", "medium", "-crf", "18",
                      "-g", "15", "-keyint_min", "15",
                      "-pix_fmt", "yuv420p",
                      "-c:a", "aac", "-b:a", "192k",
                      "-movflags", "+faststart",
                      tmpPath,
                    ], { maxBuffer: 50 * 1024 * 1024 });
                    const fsMod = await import("node:fs/promises");
                    await fsMod.rename(tmpPath, filePath);
                    console.log(`  Re-encoded with proper keyframes: ${filePath}`);
                  }
                } catch (kfErr: any) {
                  console.warn("Keyframe normalization failed (non-fatal):", kfErr.message);
                }
              }

              const brandAsset: any = {
                name: params.name,
                url: servedUrl,
                type: assetType,
                width: assetWidth,
                height: assetHeight,
                duration: assetDuration,
              };

              // Replace existing asset with same name+type, or append
              const existingIdx = kit.assets.findIndex((a: any) => a.name === brandAsset.name && a.type === brandAsset.type);
              if (existingIdx >= 0) kit.assets[existingIdx] = brandAsset;
              else kit.assets.push(brandAsset);

              await saveBrandKit(params.tenant_id, kit);
            } catch (regErr: any) {
              console.warn("Failed to auto-register brand asset:", regErr.message);
            }
          }

          return ok({
            status: "uploaded",
            name: params.name,
            path: filePath,
            url: servedUrl,
            asset_type: assetType,
            size: buffer.length,
          });
        } catch (e: any) {
          return err(`Upload failed: ${e.message}`);
        }
      }

      // Project asset upload
      if (!params.project_id) return err("project_id required for project asset upload");
      if (!params.url) return err("url is required for asset upload");

      try {
        const response = await fetch(normalizeDownloadUrl(params.url));
        if (!response.ok) return err(`Failed to download: HTTP ${response.status}`);
        const buffer = Buffer.from(await response.arrayBuffer());

        const filename = params.name.includes(".") ? params.name : `${params.name}.${guessExtension(response.headers.get("content-type") || "")}`;
        const assetDir = path.join(config.dataDir, params.tenant_id, "projects", params.project_id, "assets");
        await fs.mkdir(assetDir, { recursive: true });
        const filePath = path.join(assetDir, filename);
        await fs.writeFile(filePath, buffer);

        const servedUrl = `/assets/${params.tenant_id}/projects/${params.project_id}/assets/${filename}`;

        // ── Normalize video keyframes for seekability ──
        const ext = path.extname(filename).toLowerCase();
        if (['.mp4', '.mov', '.webm', '.mkv'].includes(ext)) {
          try {
            const { execFile: execFileCb3 } = await import("node:child_process");
            const { promisify: promisify3 } = await import("node:util");
            const execFileP3 = promisify3(execFileCb3);
            const kfProbe = await execFileP3("ffprobe", [
              "-v", "quiet", "-select_streams", "v",
              "-show_entries", "packet=flags",
              "-of", "csv", filePath,
            ]);
            const keyframeCount = (kfProbe.stdout.match(/K/g) || []).length;
            const totalFrames = (kfProbe.stdout.trim().split("\n") || []).length;
            const keyframeInterval = totalFrames > 0 ? totalFrames / Math.max(keyframeCount, 1) : 0;
            if (keyframeInterval > 30 || keyframeCount <= 1) {
              console.log(`  Project asset keyframe normalization: ${keyframeCount} keyframes in ${totalFrames} frames. Re-encoding...`);
              const tmpPath = filePath + ".tmp.mp4";
              await execFileP3("ffmpeg", [
                "-y", "-i", filePath,
                "-c:v", "libx264", "-profile:v", "baseline", "-level", "3.0",
                "-preset", "medium", "-crf", "18",
                "-g", "15", "-keyint_min", "15",
                "-pix_fmt", "yuv420p",
                "-c:a", "aac", "-b:a", "192k",
                "-movflags", "+faststart",
                tmpPath,
              ], { maxBuffer: 50 * 1024 * 1024 });
              const fsMod = await import("node:fs/promises");
              await fsMod.rename(tmpPath, filePath);
            }
          } catch (kfErr: any) {
            console.warn("Keyframe normalization failed (non-fatal):", kfErr.message);
          }
        }

        return ok({
          status: "uploaded",
          name: params.name,
          path: filePath,
          url: servedUrl,
          size: buffer.length,
        });
      } catch (e: any) {
        return err(`Upload failed: ${e.message}`);
      }
    },
  );

  // ─────────────────────────────────────────────
  // audio - Manage audio tracks
  // ─────────────────────────────────────────────

  tool(
    "audio",
    "Add, update, or remove audio tracks (voiceover, music, SFX) on a project. For voiceover tracks, provide 'text' instead of 'source' to auto-generate TTS. Use sync_points with scene_id to store timing markers in a scene's audio_hints.",
    {
      tenant_id: z.string().optional(),
      project_id: z.string(),
      action: z.enum(["add", "update", "remove", "search", "search_sfx", "generate_sfx", "generate_music", "fit_voiceover"]).describe("Action to perform. 'fit_voiceover' (a narrated film): each scene re-cut to its voice line (vo_scene_<i>) plus a breath -- shorter or longer -- the line's words measured as the scene's spine so anything anchored to a word ({word} anchors) re-times, the lines placed at their scenes' starts and the music trimmed to the film; run it after re-voicing. 'generate_music' MAKES the film's own music bed from `prompt` with ElevenLabs music (genre, tempo, energy, where it builds; instrumental unless `instrumental:false`), `seconds` long (default: the film's length + 1 s), and places it as the film's ONE music track ('music_bed', replacing any other; `track.volume` default 0.14 under a voice) -- prefer it to search, whose library repeats. 'search' searches the Jamendo music library; 'search_sfx' lists SOUND EFFECTS -- the house set (made here or found free: whooshes, ticks, thuds, dings, a riser, camera flash, right/wrong, boom, bass impact; always there), the GENERATED shelf, and, where a free FREESOUND_API_KEY is set, Creative-Commons-0 matches for `query`. 'generate_sfx' MAKES a sound from `prompt` with ElevenLabs sound effects (optional `seconds`, `name`) and adds it to the generated shelf as gen-<name>-<hash> -- for a sound no library has (a voice, a meme-style hit). Place one with action='add' and track.sfx, or as a scene cue / palette entry."),
      prompt: z.string().optional().describe("generate_sfx: the sound in words, e.g. 'a man yelling FAHHH, loud and drawn out, comedic meme exclamation, dry, no music'. generate_music: the music in words, e.g. 'driving electronic, 120 BPM, punchy drums, confident and modern, builds at 15 s'"),
      seconds: z.number().min(0.5).max(600).optional().describe("generate_sfx: length in seconds, up to 22 (omit to let the model choose). generate_music: 3-600 (default the film's length + 1 s)"),
      instrumental: z.boolean().optional().describe("generate_music: false allows vocals (default true: a bed under a voice)"),
      name: z.string().optional().describe("generate_sfx: a short name for the shelf (e.g. 'fahhh')"),
      query: z.string().optional().describe("Search query for music (use with action='search')"),
      mood: z.string().optional().describe("Mood filter for music search (e.g. 'happy', 'calm')"),
      genre: z.string().optional().describe("Genre filter for music search"),
      scene_id: z.string().optional().describe("Scene ID to attach sync_points to (stored in scene audio_hints)"),
      sync_points: z.array(z.object({
        at: z.number().describe("Time in seconds within the scene"),
        label: z.string().describe("Label for the sync point (e.g. 'feature-reveal', 'stat-counter')"),
      })).optional().describe("Timing sync points to store in the scene's audio_hints for animation synchronization"),
      track: z.object({
        id: z.string(),
        type: z.enum(["voiceover", "music", "sfx"]).optional(),
        source: z.string().optional().describe("Audio file path. Omit for voiceover with text."),
        sfx: z.string().optional().describe("A sound effect id from action='search_sfx' (e.g. 'house-whoosh-soft', 'freesound-12345'). The file is copied into the project and becomes this track's source -- pass type 'sfx' and a start_time."),
        text: z.string().optional().describe("Text to generate TTS voiceover from (type must be voiceover)"),
        voice: z.string().optional().describe(`Voiceover with text: who reads it. ${VOICE_DESCRIBE} Unset: the brand kit's voice, else the default.`),
        speed: z.number().min(0.8).max(1.25).optional().describe("Voiceover with text: read speed, pitch kept (1.1-1.25 is a fast creator pace)"),
        volume: z.number().min(0).max(1).optional(),
        start_time: z.number().optional(),
        trim_start: z.number().min(0).optional().describe("Skip this many seconds of the source before it plays -- land a song's drop on the film's beat (music: the drop at source 17.0 s on film 11.25 s = trim_start 5.75)."),
        duration: z.number().positive().optional().describe("Play only this many seconds of the source (after trim_start). Two clips of one song repeat a bar: {trim_start: 17.9, duration: 23.5} then {trim_start: 39.4, start_time: 23.5}."),
        loop: z.boolean().optional(),
        fade_in: z.number().optional(),
        fade_out: z.number().optional(),
      }).optional().describe("The track to add, update or remove. The search actions need no track."),
      ducking: z.object({
        enabled: z.boolean(),
        duck_track: z.string().describe("Track ID to duck (usually music)"),
        trigger_track: z.string().describe("Track ID that triggers ducking (usually voiceover)"),
        ducked_volume: z.number().min(0).max(1).optional(),
        attack: z.number().optional(),
        release: z.number().optional(),
      }).optional().describe("Configure audio ducking"),
    },
    async (params) => {
      const project = await loadProject(params.tenant_id, params.project_id);
      if (!project) return err("Project not found");

      if (params.action === "generate_sfx") {
        if (!params.prompt) return err("prompt required for generate_sfx: describe the sound");
        try {
          const made = await generateSfx({ prompt: params.prompt, seconds: params.seconds, name: params.name });
          return ok({ generated: made, preview_url: `/assets/_system/sfx/generated/${encodeURIComponent(made.file)}`,
            note: `Place it with id "${made.id}" -- a scene cue, track.sfx, or the film's sfx_palette.` });
        } catch (e: any) {
          return err(`Sound generation failed: ${e.message}`);
        }
      }

      if (params.action === "generate_music") {
        if (!params.prompt) return err("prompt required for generate_music: describe the music (genre, tempo, energy, where it builds)");
        const filmSeconds = (project.scenes || []).reduce((t, s) => t + (Number(s.duration_seconds) || 0), 0);
        const seconds = params.seconds ?? Math.ceil(filmSeconds + 1);
        let made;
        try {
          made = await generateMusic({ prompt: params.prompt, seconds, instrumental: params.instrumental, name: params.name,
            outDir: path.join(projectAssetsDir(params.tenant_id, params.project_id), "audio") });
        } catch (e: any) {
          return err(`Music generation failed: ${e.message}`);
        }
        const track = placeMusicBed(project as any, {
          source: made.file,
          chosen: true,
          volume: params.track?.volume ?? 0.14,
          start_time: params.track?.start_time ?? 0,
          ...(made.seconds ? { duration: made.seconds } : {}),
          fade_in: params.track?.fade_in ?? 0.2,
          fade_out: params.track?.fade_out ?? 0.8,
        });
        duckUnderVoice(project as any);
        await saveProject(project);
        return ok({ generated: made, track, note: `The film's music is now "${MUSIC_BED_ID}" (any earlier music track replaced). Change its level with action='update', or make another with a new prompt.` });
      }

      if (params.action === "fit_voiceover") {
        const { fitFilmToVoice } = await import("./core/voice-lines.js");
        const changes = await fitFilmToVoice(project, config.dataDir, path.join(projectAssetsDir(params.tenant_id, params.project_id), "audio"));
        if (!changes) return err("No narration to fit: the film has no vo_scene_<i> voice tracks");
        await saveProject(project);
        return ok({
          fitted: changes,
          scenes: project.scenes.map((sc: any, i: number) => ({ scene: i, seconds: sc.duration_seconds, words: sc.spine?.words?.length || 0, source: sc.spine?.source })),
          total_seconds: Math.round(project.scenes.reduce((t: number, sc: any) => t + (Number(sc.duration_seconds) || 0), 0) * 100) / 100,
        });
      }

      // Handle search action (no project needed)
      if (params.action === "search_sfx") {
        try {
          const opts = await listSfxOptions({ query: params.query });
          return ok({
            ...opts,
            note: opts.freesound_configured
              ? "house-* is the set made here; freesound-* is CC0 (public domain)."
              : "The house set only. A free Freesound API key (FREESOUND_API_KEY) adds the CC0 catalogue -- no subscription.",
          });
        } catch (e: any) {
          return err(`Sound-effect search failed: ${e.message}`);
        }
      }

      if (params.action === "search") {
        if (!params.query) return err("query required for search action");
        try {
          const results = await searchMusic(params.query, {
            mood: params.mood,
            genre: params.genre,
          });
          return ok(results);
        } catch (e: any) {
          return err(`Music search failed: ${e.message}`);
        }
      }

      if (!project.audio) {
        project.audio = { tracks: [] };
      }

      if (!params.track) return err("track is required for add, update and remove");

      if (params.action === "add") {
        if (!params.track.type) {
          return err("Track type required for add");
        }

        let source = params.track.source;

        // Auto-generate TTS if type is voiceover and text is provided without a source
        if (params.track.type === "voiceover" && params.track.text && !source) {
          const assetsDir = projectAssetsDir(params.tenant_id, params.project_id);
          const audioDir = path.join(assetsDir, "audio");
          await fs.mkdir(audioDir, { recursive: true });

          const outputPath = path.join(audioDir, `${params.track.id}.mp3`);
          try {
            await speak({ text: params.track.text, out: outputPath, voice: params.track.voice || project.brand_kit?.voice, speed: params.track.speed, tenant: params.tenant_id });
          } catch (e: any) { return err(`Voiceover: ${e.message}`); }
          source = outputPath;
        }

        // Download from Jamendo if source starts with "jamendo:"
        // A SOUND EFFECT BY ID: the library file is copied into the project
        // and becomes this track's source (audio/sfx.ts).
        if (!source && params.track.sfx) {
          try {
            const picked = await resolveSfxChoice(params.track.sfx, projectAssetsDir(params.tenant_id, params.project_id));
            source = picked.url;
          } catch (e: any) {
            return err(`Sound effect: ${e.message}`);
          }
        }

        // (source is the jamendo: id itself here -- the old `!source` test made this dead code)
        if (source && source.startsWith("jamendo:")) {
          const trackId = source.replace("jamendo:", "");
          const assetsDir = projectAssetsDir(params.tenant_id, params.project_id);
          const audioDir = path.join(assetsDir, "audio");
          await fs.mkdir(audioDir, { recursive: true });
          const outputPath = path.join(audioDir, `jamendo_${trackId}.mp3`);
          try {
            await downloadTrack(trackId, outputPath);
            source = outputPath;
          } catch (e: any) {
            return err(`Failed to download Jamendo track: ${e.message}`);
          }
        }

        if (!source) {
          return err("Track source or text (for voiceover) required for add");
        }

        project.audio.tracks = putTrack(project.audio.tracks, {
          id: params.track.id,
          type: params.track.type,
          source,
          volume: params.track.volume ?? 1.0,
          start_time: params.track.start_time,
          // A read line keeps what it was read from (Studio's voice card re-reads it).
          ...(params.track.type === "voiceover" && params.track.text && !params.track.source
            ? { text: params.track.text, ...(params.track.voice || project.brand_kit?.voice ? { voice: params.track.voice || project.brand_kit?.voice } : {}), speed: voiceSpeed(params.track.speed) }
            : {}),
          ...(params.track.trim_start !== undefined ? { trim_start: params.track.trim_start } : {}),
          ...(params.track.duration !== undefined ? { duration: params.track.duration } : {}),
          loop: params.track.loop,
          fade_in: params.track.fade_in,
          fade_out: params.track.fade_out,
        });
      } else if (params.action === "update") {
        const existing = project.audio.tracks.find((t) => t.id === params.track.id);
        if (!existing) return err("Track not found");

        // If updating voiceover with new text, regenerate TTS
        if (existing.type === "voiceover" && params.track.text) {
          const assetsDir = projectAssetsDir(params.tenant_id, params.project_id);
          const audioDir = path.join(assetsDir, "audio");
          await fs.mkdir(audioDir, { recursive: true });

          // A fresh file name: the player and render must not keep the old read.
          const outputPath = path.join(audioDir, `${existing.id}-${Date.now().toString(36)}.mp3`);
          try {
            await speak({ text: params.track.text, out: outputPath, voice: params.track.voice || project.brand_kit?.voice, speed: params.track.speed, tenant: params.tenant_id });
          } catch (e: any) { return err(`Voiceover: ${e.message}`); }
          existing.source = outputPath;
          existing.text = params.track.text;
          const v = params.track.voice || project.brand_kit?.voice;
          if (v) existing.voice = v; else delete existing.voice;
          existing.speed = voiceSpeed(params.track.speed);
          delete existing.take;
        }

        if (params.track.volume !== undefined) existing.volume = params.track.volume;
        if (params.track.source !== undefined) existing.source = params.track.source;
        if (params.track.loop !== undefined) existing.loop = params.track.loop;
        if (params.track.trim_start !== undefined) existing.trim_start = params.track.trim_start;
        if (params.track.duration !== undefined) existing.duration = params.track.duration;
        if (params.track.start_time !== undefined) existing.start_time = params.track.start_time;
        if (params.track.fade_in !== undefined) existing.fade_in = params.track.fade_in;
        if (params.track.fade_out !== undefined) existing.fade_out = params.track.fade_out;
      } else if (params.action === "remove") {
        project.audio.tracks = project.audio.tracks.filter((t) => t.id !== params.track.id);
      }

      // Update ducking config if provided
      if (params.ducking) {
        project.audio.ducking = {
          enabled: params.ducking.enabled,
          duck_track: params.ducking.duck_track,
          trigger_track: params.ducking.trigger_track,
          ducked_volume: params.ducking.ducked_volume ?? 0.1,
          attack: params.ducking.attack ?? 0.3,
          release: params.ducking.release ?? 0.5,
        };
      }

      // Store sync_points in scene audio_hints if provided
      if (params.scene_id && params.sync_points && params.sync_points.length > 0) {
        const scene = project.scenes.find((s) => s.id === params.scene_id);
        if (scene) {
          if (!scene.audio_hints) {
            scene.audio_hints = {};
          }
          scene.audio_hints.sync_points = params.sync_points;
        }
      }

      // Store voiceover text in scene audio_hints if adding voiceover with text and scene_id
      if (params.scene_id && params.action === "add" && params.track.type === "voiceover" && params.track.text) {
        const scene = project.scenes.find((s) => s.id === params.scene_id);
        if (scene) {
          if (!scene.audio_hints) {
            scene.audio_hints = {};
          }
          scene.audio_hints.voiceover_text = params.track.text;
        }
      }

      await saveProject(project);
      return ok(project.audio);
    },
  );

  // ─────────────────────────────────────────────
  // generate - LLM generates a custom component
  // ─────────────────────────────────────────────

  tool(
    "generate",
    "Generate media from a natural language prompt. THE GOLDEN WORKFLOW (how every good film here was made): (1) generate -> you get a STORYBOARD, not a film -- its finished job carries plan, the whole film as a markdown table (beat | time | shot | line): show the person that table first; (2) iterate the storyboard round and round with mode='storyboard' + feedback until every beat is right -- this is the cheap, fast loop, spend your revisions HERE; (3) build the scenes ONCE with mode='full' + project_id; (4) after that only small tweaks (update/revise/Studio), then render. For video targets mode defaults to 'storyboard' -- generating a film cold stops at the storyboard on purpose; building is a deliberate second call. Pass mode='full' explicitly to build in one shot (quick drafts, fire-and-forget). Non-video targets (image, component, scene revisions) are one-shot as before. Rendering to MP4 is the separate render tool. Recorder films (screen recordings from the Quotient Recorder extension) assemble automatically on upload and get a SPEAKER lane -- edit their talk track with edit_speaker, not by regenerating.",
    {
      tenant_id: z.string().optional(),
      prompt: z.string().default("").describe("Description of what to generate. Optional when the project already has a storyboard (uses its narrative)."),
      target: z.enum(["component", "scene", "video", "image", "presentation"]).optional().default("video").describe("What to generate (default: video)"),
      id: z.string().optional().describe("ID of existing content to revise. Component: component name. Scene: scene_id (requires project_id). Video/image/presentation: project_id."),
      project_id: z.string().optional().describe("Project ID (required for scene revision)"),
      canvas_width: z.number().optional().describe("Explicit canvas width. For images, auto-inferred from prompt if omitted."),
      canvas_height: z.number().optional().describe("Explicit canvas height. For images, auto-inferred from prompt if omitted."),
      creativity: z.number().min(0).max(1).optional().describe("Creativity level 0-1. Low (0) prefers library components. High (0.7-1.0) creates one self-contained custom component per scene. Default: 0.5."),
      // Object-or-JSON-STRING: some MCP clients serialize nested object
      // arguments as strings before they reach the server (observed live --
      // a claude.ai-side call sent visual_system as a JSON string and the
      // strict object schema rejected it). Accept both so the axes are
      // usable from every client; flat params like film_grammar were never
      // affected.
      visual_system: jsonish(z.object({
        world: z.enum(["light", "dark", "paper", "plain", "sky", "cream"]).optional().describe("The film's continuous surface: light (airy mesh), dark (cinematic), paper (painted print/letterpress sheet with the ink channel), plain (FLAT brand-white canvas, no backdrop at all -- for product-first films where UI chrome is the star), sky (cumulus clouds drifting slowly on a sky in the brand color -- the launch-film world: type floats in it, the product sits on white cards inside it), cream (flat warm editorial cream with a soft centre glow -- the st-statement canvas under every scene, templates included)."),
        motion: z.enum(["punchy", "calm", "cutout-physics"]).optional().describe("The physics contract: punchy (house slams/pushes), calm (settle-never-bounce editorial restraint), cutout-physics (rigid flat pieces that drop/settle/swing like stickers)."),
        type: z.enum(["grotesk", "editorial-serif", "typewriter", "script"]).optional().describe("Display-type voice for the film's big text."),
        motif: z.object({
          kind: z.enum(["cutout"]).describe("The recurring element family. cutout = illustrated sticker set threading the film."),
          assets: z.array(z.string()).optional().describe("Brand-kit cutout asset URLs (the sticker set). Omit to auto-resolve *-cutout.png brand images; the build FAILS LOUDLY if none exist (mint them first with generate_clip mode='cutout')."),
          density: z.enum(["accent", "lead"]).optional().describe("accent (default): recurring garnish on key beats. lead: the stickers carry the film -- every scene features one performing."),
        }).optional(),
      })).optional().describe("The LOOK axis (film-craft triad: film_grammar = rhythm, visual_system = look, audio_system = sound). Omit any subfield and the creative director infers it from the prompt; provide it and it is pinned. Accepts an object or a JSON string."),
      audio_system: jsonish(z.object({
        music_mood: z.enum(["driving", "jazzy", "ambient", "playful", "cinematic", "warm", "none"]).optional().describe("The music bed's personality ('none' suppresses music even where the grammar wants a bed)."),
        voice: z.string().optional().describe(`The narrator. ${VOICE_DESCRIBE}`),
      })).optional().describe("The SOUND axis. Omit -> the creative director infers the music mood from the emotional arc. Accepts an object or a JSON string."),
      film_grammar: z.enum(["launch-film", "tempo-cut", "hype-cut", "editorial", "data-story", "canvas-tour", "relay", "screencast", "speaker", "creator-cut"]).optional().describe("L4 film grammar to commit the whole film to -- WHAT CARRIES THE ARGUMENT. launch-film: few long cinematic worlds. tempo-cut: music-first bar-quantized hard cuts, text-as-voiceover, component-built. hype-cut: story-first hype -- one-bar kinetic type interstitials alternating with longer scripted product beats that form ONE continuous session; premise-first open, two-act escalation, click-driven cut into the payoff app. editorial: typography-first -- huge serif statements on cream/dark canvases alternating with full-bleed evidence beats. data-story: numbers-as-protagonist -- claim/proof beats, one live-drawing figure per scene escalating to the money number, real figures only. canvas-tour: one unbroken shot across a single surface -- beats are PLACES the camera travels between (no nameable cuts), type is PERFORMED where it lives. relay: every beat carried by an OBJECT -- a handoff (the thing ending one beat becomes the start of the next: point -> logo -> dot -> search bar) or a through-line (one object stays while the beats change around it); by default ONE continuous take -- scenes join on identical frames (a black flood that contracts into the next shape, or the same full-frame photo), a cursor drives every change, a beat on every beat, the last frame = the first; or 1-3 long oners with hard-cut type punctuation between them. screencast: the screen carries it -- a real screen recording with a narrator driving the clock (selected automatically by screencast_source). speaker: a person carries it -- full-bleed on camera, graphics ride over them, voiceover_text holds the spoken lines; choosable BEFORE a recording exists. creator-cut: a person explains and the screen PROVES it -- every claim names its proof (screenshot, recording, b-roll, mock) that cuts in full-frame and back; the board asks for each piece; punchy ~30s ad or calm 60-90s tutorial. Where the film ships is NOT a grammar -- see frame. Omit to let the creative director choose."),
      frame: z.enum(["16x9", "9x16", "4x5", "1x1"]).optional().describe("The FRAME axis -- the delivery geometry, and nothing else. 16x9 (default): embeds, landing pages, YouTube. 9x16: Reels, TikTok, Shorts, Stories (top 12% / bottom 18% are platform UI). 4x5: Instagram or LinkedIn feed post (shown whole). 1x1: square. Omit to let the director infer it from where the prompt says the film ships; pass to pin. Explicit canvas_width/canvas_height override it. A frame never changes the grammar."),
      recipe: z.string().optional().describe(RECIPE_DESCRIBE),
      film_camera: z.string().optional().describe(FILM_CAMERA_DESCRIBE),
      creator_format: z.enum(FORMAT_IDS as [string, ...string[]]).optional().describe("The VIRAL FORMAT (SPEC-creator-formats.md): talking-head | screen-share | listicle | ranking | reaction | clone | split-screen | green-screen | voiceover-broll | yap. Picks the format's default recipe (for the frame when one is proven there) when no recipe is pinned; recipe wins. list target='vocabulary' shows every format's recipes."),
      max_revisions: z.number().int().min(1).max(6).optional().describe("Critique revision rounds per scene (default: 1, draft-first). Raise to 3-4 for unattended generate-and-render runs so defects are ground out instead of shipped with badges."),
      token: z.string().optional().describe("Auth token"),
      voiceover: z.boolean().optional().describe("Narrate each scene's voiceover_text in an ElevenLabs voice -- audio_system.voice, else the brand kit's, else the default (default: false)"),
      background_music: z.boolean().optional().describe("Add royalty-free background music with voiceover ducking (requires JAMENDO_CLIENT_ID)"),
      speaker_source: z.string().optional().describe("Path or URL to speaker video. When provided, uses speaker track mode: speaker video plays full-screen as base layer with content overlaid on top."),
      screencast_source: z.string().optional().describe("Path or URL to a SCREEN RECORDING to feature. Providing this selects the deterministic film_grammar:'screencast' path (NO LLM storyboard, NO codegen): the recording's dead 'waiting' stretches are auto-time-lapsed and fit to the narration length, bookended by the brand intro/outro. Pair with speaker_source as the narration (audio-only narration = no camera; a camera+voice recording = talking head). The fast, reliable path for a narrated product walkthrough."),
      speaker_start: z.number().optional().describe("Start offset in seconds into the speaker video (skip dead air at start)"),
      speaker_trim_start: z.number().optional().describe("Trim: only use speaker video from this timestamp"),
      speaker_trim_end: z.number().optional().describe("Trim: stop using speaker video at this timestamp"),
      mode: z.enum(["storyboard", "full"]).optional().describe("'storyboard' (DEFAULT for video) = produce/revise the storyboard and stop -- the iterate-here step of the golden workflow. 'full' = build the scenes: from the project's existing storyboard if it has one (honoring your edits), else storyboard-then-build in one shot. Non-video targets always behave as 'full'. Rendering the final video is the separate render tool."),
      feedback: z.string().optional().describe("Natural language feedback to revise an existing storyboard. Requires project_id with a project in the storyboard state."),
      reference_images: z.array(z.object({
        url: z.string().describe("HTTPS URL or base64 data URI (data:image/...)"),
        role: z.enum(["ui_reference", "style_reference", "brand_reference", "screenshot"]),
        label: z.string().optional().describe("Human label for this reference, e.g. 'Claude chat UI'"),
      })).max(10).optional().describe(
        "Reference images the LLM can see while building the storyboard and generating scenes. " +
        "Use for UI screenshots, style references, or brand materials."
      ),
    },
    async (params) => {
      // A FORMAT PICKS ITS RECIPE (SPEC-creator-formats.md) unless one is pinned.
      if (!params.recipe && params.creator_format) {
        const fr = recipeForFormat(params.creator_format, params.frame);
        if (fr) params.recipe = fr.id;
      }
      // Auth check
      // The /mcp transport already enforces auth (Bearer) before any tool runs,
      // so the per-tool `token` arg is optional — connectors authenticate at the
      // transport, not by passing a token argument. Validate it only if supplied
      // (back-compat for static-token / curl callers).
      if (isAuthEnabled() && params.token && !validateToken(params.token)) {
        return err("Invalid token");
      }
      try {
        // ── film_grammar: "screencast" (deterministic assemble) ──
        // A screencast_source is the screencast declaration. Route it
        // through the SHARED pipeline: runGrammarPrep returns the "assemble"
        // mandate and the pipeline places + compresses the recording (no LLM
        // storyboard). Run inline (it's fast) rather than as a background job.
        if (params.screencast_source && params.target !== "image") {
          let llmConfig;
          try { llmConfig = llmConfigFromEnv(); } catch (e: any) { return err(`LLM not configured: ${e.message}`); }
          const brandKit = await loadBrandKit(params.tenant_id);
          const canvas = canvasFor(params.frame, params.canvas_width, params.canvas_height);
          const result = await runGeneratePipeline({
            prompt: params.prompt || "Narrated Screencast",
            target: "video" as PipelineTarget,
            tenant_id: params.tenant_id,
            project_id: params.project_id,
            llmConfig,
            brandKit: (brandKit || {}) as any,
            canvas,
            film_grammar: "screencast",
            screencast_source: params.screencast_source,
            speaker_source: params.speaker_source,
          });
          const project = (result as any).project;
          if (!project) return err("Narrated-screencast assembly produced no project");
          return ok(withStudio(project));
        }

        // ── THE GOLDEN WORKFLOW DEFAULT: for video, generate stops at the
        // storyboard. Both of the tenant's best films (and the maker workflow
        // in SPEC-canvas-tour's addendum) were made by iterating the
        // storyboard until it was right and only then building scenes once --
        // so that loop is now the API's shape, not tribal knowledge. Building
        // is a deliberate second call (mode:'full' + project_id). Non-video
        // targets and the deterministic screencast path stay one-shot; an
        // explicit mode always wins.
        const effectiveMode = params.mode
          ?? (params.target === "video" && !params.id ? "storyboard" : "full");

        // ── Storyboard mode: run unified pipeline in storyboard-only mode ──
        if (effectiveMode === "storyboard") {
          const sbRes = await queueStoryboardGeneration({
            tenant_id: params.tenant_id,
            prompt: params.prompt,
            target: params.target,
            project_id: params.project_id,
            feedback: params.feedback,
            canvas_width: params.canvas_width,
            canvas_height: params.canvas_height,
            frame: params.frame,
            recipe: params.recipe,
            film_camera: params.film_camera,
            creativity: params.creativity,
            film_grammar: params.film_grammar,
            visual_system: params.visual_system as any,
            audio_system: params.audio_system as any,
            max_revisions: params.max_revisions,
            voiceover: params.voiceover,
            voice: (params.audio_system as any)?.voice,
          });
          if ("error" in sbRes) return err(sbRes.error);
          return ok({
            status: "queued",
            job_id: sbRes.job.id,
            message: `Building the storyboard. Poll with get(target='job', job_id='${sbRes.job.id}') or job(action='wait', job_id='${sbRes.job.id}').`,
          });
        }

        // ── Build from an existing approved storyboard ──
        // In full mode, if the project has already been storyboarded (and possibly
        // edited), build the scenes from THAT storyboard instead of storyboarding a new
        // one. Anything else (no project, a draft project, or a revision via `id`)
        // falls through to the fresh storyboard+scenes run below.
        if (params.project_id && !params.id) {
          const sbBuild = await queueBuildFromStoryboard(params.tenant_id, params.project_id, {
            creativity: params.creativity,
            film_grammar: params.film_grammar,
            // The look axis still acts at build time (deriveWorld runs in the
            // build pipeline), so a caller's visual_system pin passes through
            // and outranks the saved treatment. audio_system stays
            // treatment-owned (music/voice were already committed).
            visual_system: params.visual_system as any,
            max_revisions: params.max_revisions,
            voiceover: params.voiceover,
            background_music: params.background_music,
            voice: (params.audio_system as any)?.voice,
          });
          if (sbBuild) {
            if ("error" in sbBuild) return err(sbBuild.error);
            return ok({
              status: "queued",
              job_id: sbBuild.job.id,
              project_id: params.project_id,
              preview_url: previewUrl(params.tenant_id, params.project_id),
              message: "Generating scenes from storyboard. Use get(target='job', job_id='" + sbBuild.job.id + "') to check status.",
            });
          }
          // No approved storyboard on this project -> fall through to a fresh run.
        }

        // ── Full mode (default) and revision mode below ──

        // ── Revision mode: load existing content when id is provided ──
        let existingSource: string | undefined;
        let revisionName: string | undefined;
        let revisionProjectId: string | undefined;
        let revisionSceneId: string | undefined;

        if (params.id) {
          if (params.target === "component") {
            // Try to load existing component source
            const customPath = path.join(config.dataDir, params.tenant_id, "components", "custom", `${params.id}.component.html`);
            try {
              existingSource = await fs.readFile(customPath, "utf-8");
              revisionName = params.id;
            } catch {
              // Try other categories
              const compBase = path.join(config.dataDir, params.tenant_id, "components");
              try {
                const categories = await fs.readdir(compBase, { withFileTypes: true });
                for (const cat of categories) {
                  if (!cat.isDirectory()) continue;
                  const catPath = path.join(compBase, cat.name, `${params.id}.component.html`);
                  try {
                    existingSource = await fs.readFile(catPath, "utf-8");
                    revisionName = params.id;
                    break;
                  } catch { /* skip */ }
                }
              } catch { /* no components dir */ }
              if (!existingSource) {
                return err(`Component "${params.id}" not found in tenant "${params.tenant_id}"`);
              }
            }
          } else if (params.target === "scene") {
            if (!params.project_id) {
              return err("project_id is required for scene revision");
            }
            revisionProjectId = params.project_id;
            revisionSceneId = params.id;
          } else if (params.target === "video" || params.target === "image") {
            revisionProjectId = params.id;
            // Load project to serialize as context
            const proj = await loadProject(params.tenant_id, params.id);
            if (!proj) {
              return err(`Project "${params.id}" not found for revision`);
            }
            existingSource = JSON.stringify(proj, null, 2);
          }
        }

        // No source provided -- run the LLM pipeline async via job queue
        let llmConfig;
        try {
          llmConfig = llmConfigFromEnv();
        } catch (e: any) {
          return err(`LLM not configured: ${e.message}`);
        }

        const brandKit = await loadBrandKit(params.tenant_id);
        const job = queueJob("generate", params.tenant_id, async (j) => {
          const trace = new TraceBuilder("generate", params.tenant_id, "", params.prompt);
          try {
            j.progress = { step: "running_pipeline", percent: 10 };
            const pipelineResult = await runGeneratePipeline({
              prompt: params.prompt,
              target: params.target as PipelineTarget,
              tenant_id: params.tenant_id,
              llmConfig,
              onProgress: genProgress(j, 10, 95),
              brandKit: brandKit || {
                colors: { primary: "#5B21B6", secondary: "#7C3AED", accent: "#A78BFA", background: "#0f172a", surface: "#1e293b", text: "#ffffff", text_muted: "#94a3b8" },
                fonts: [{ family: "Inter", source: "google" as const, weights: [400, 600, 800] }],
                style: { border_radius: "12px", motion: "cinematic" as const },
              },
              canvas: canvasFor(params.frame, params.canvas_width, params.canvas_height),
              frame: params.frame,
              canvasWidth: params.canvas_width,
              canvasHeight: params.canvas_height,
              creativity: params.creativity,
              film_grammar: params.film_grammar,
              visual_system: params.visual_system,
              audio_system: params.audio_system,
              maxRevisions: params.max_revisions,
              existingSource,
              name: revisionName,
              project_id: revisionProjectId || params.project_id,
              sceneId: revisionSceneId,
              voiceover: params.voiceover,
              backgroundMusic: params.background_music,
              voice: (params.audio_system as any)?.voice,
              speaker_source: params.speaker_source,
              speaker_start: params.speaker_start,
              speaker_trim_start: params.speaker_trim_start,
              speaker_trim_end: params.speaker_trim_end,
              referenceImages: params.reference_images,
            });

            // If pipeline created a project, track the projectId
            if (pipelineResult && typeof pipelineResult === "object") {
              j.projectId = (pipelineResult as any).projectId || (pipelineResult as any).project_id;
            }

            j.progress = { step: "complete", percent: 100 };
            trace.setOutcome("success");
            return pipelineResult;
          } catch (pipelineErr: any) {
            trace.setOutcome("failed", pipelineErr.message);
            throw pipelineErr;
          } finally {
            trace.finish();
          }
        });

        return ok({
          status: "queued",
          job_id: job.id,
          message: "Use get(target='job', job_id='" + job.id + "') to check status.",
        });
      } catch (e: any) {
        return err(`Generate failed: ${e.message}`);
      }
    },
  );


  // ─────────────────────────────────────────────
  // job - Dedicated job management tool
  // ─────────────────────────────────────────────

  tool(
    "job",
    "Check or wait for any async job (generate, render). action=status to poll, action=wait to block until done or timeout, action=list to list jobs for a tenant.",
    {
      action: z.enum(["status", "wait", "list"]),
      job_id: z.string().optional().describe("Job ID to check (required for status/wait)"),
      tenant_id: z.string().optional().describe("Tenant ID (required for list)"),
      job_type: z.enum(["render", "generate", "take"]).optional().describe("Filter by job type (for list)"),
      timeout_seconds: z.number().optional().default(120).describe("Max seconds to wait (for wait action, default 120)"),
    },
    async (params) => {
      if (params.action === "list") {
        if (!params.tenant_id) return err("tenant_id required for list");
        const jobs = listAllJobs(params.tenant_id, params.job_type);
        return ok(jobs.map((j) => jobWithPreview(j as unknown as Record<string, unknown>)));
      }

      if (params.action === "status") {
        if (!params.job_id) return err("job_id required for status");
        const job = getJob(params.job_id);
        if (!job) return err("Job not found");
        return ok(jobWithPreview(job as unknown as Record<string, unknown>));
      }

      if (params.action === "wait") {
        if (!params.job_id) return err("job_id required for wait");
        const timeoutMs = (params.timeout_seconds || 120) * 1000;
        const start = Date.now();
        while (Date.now() - start < timeoutMs) {
          const job = getJob(params.job_id);
          if (!job) return err("Job not found");
          if (job.status === "completed" || job.status === "failed") {
            return ok(jobWithPreview(job as unknown as Record<string, unknown>));
          }
          await new Promise((r) => setTimeout(r, 2000));
        }
        // Timeout -- return current state
        const job = getJob(params.job_id);
        return ok(jobWithPreview({
          ...job,
          _timeout: true,
          message: "Wait timed out. Job is still " + (job?.status || "unknown"),
        } as Record<string, unknown>));
      }

      return err("Unknown action");
    },
  );

  // ─────────────────────────────────────────────
  // capture - Screenshot URLs for component creation
  // ─────────────────────────────────────────────

  tool(
    "capture",
    "Capture a screenshot of a URL. Can save as a project asset or create an image-showcase component from it.",
    {
      tenant_id: z.string().optional(),
      url: z.string().describe("URL to screenshot"),
      project_id: z.string().optional().describe("Project to save asset to (optional)"),
      viewport_width: z.number().optional().default(1920).describe("Viewport width"),
      viewport_height: z.number().optional().default(1080).describe("Viewport height"),
      full_page: z.boolean().optional().default(false).describe("Capture full scrollable page"),
      selector: z.string().optional().describe("CSS selector to capture (captures only that element)"),
      delay_ms: z.number().optional().default(2000).describe("Wait ms after page load before capture"),
      create_component: z.boolean().optional().default(false).describe("Auto-create an image-showcase component using the screenshot"),
      token: z.string().optional(),
    },
    async (params) => {
      // Auth check
      // The /mcp transport already enforces auth (Bearer) before any tool runs,
      // so the per-tool `token` arg is optional — connectors authenticate at the
      // transport, not by passing a token argument. Validate it only if supplied
      // (back-compat for static-token / curl callers).
      if (isAuthEnabled() && params.token && !validateToken(params.token)) {
        return err("Invalid token");
      }

      const timestamp = Date.now();
      const captureDir = path.join(config.dataDir, params.tenant_id, "assets", "captures");
      const outputPath = path.join(captureDir, `capture_${timestamp}.png`);

      try {
        const result = await captureUrl({
          url: params.url,
          outputPath,
          width: params.viewport_width,
          height: params.viewport_height,
          fullPage: params.full_page,
          selector: params.selector,
          delayMs: params.delay_ms,
        });

        // If project_id provided, also copy to project assets dir
        if (params.project_id) {
          const projAssetsDir = projectAssetsDir(params.tenant_id, params.project_id);
          const projCapturePath = path.join(projAssetsDir, "captures", `capture_${timestamp}.png`);
          await fs.mkdir(path.dirname(projCapturePath), { recursive: true });
          await fs.copyFile(outputPath, projCapturePath);
        }

        // If create_component requested, create an image-showcase component entry
        if (params.create_component && params.project_id) {
          const project = await loadProject(params.tenant_id, params.project_id);
          if (project && project.scenes.length > 0) {
            const scene = project.scenes[project.scenes.length - 1];
            const compId = `comp_capture_${timestamp}`;
            const component: SceneComponent = {
              id: compId,
              type: "image-showcase",
              data: {
                src: result.path,
                alt: `Screenshot of ${params.url}`,
                width: result.width,
                height: result.height,
              },
              z_index: 10,
            };
            await addComponent(params.tenant_id, params.project_id, scene.id, component);
          }
        }

        return ok({
          status: "captured",
          path: result.path,
          width: result.width,
          height: result.height,
          url: params.url,
        });
      } catch (e: any) {
        return err(`Capture failed: ${e.message}`);
      }
    },
  );

  // ── Brand extraction tool ──
  registerBrandExtractTool(server);

  // ─────────────────────────────────────────────
  // website_to_video - one-shot: URL -> on-brand launch video
  // ─────────────────────────────────────────────
  tool(
    "website_to_video",
    "One-shot: turn a website URL into an on-brand, rendered launch video. Extracts the brand kit from the URL (colors, fonts, logos, theme), generates scenes, and renders -- in a single async job. Returns a job_id; poll with get(target='job').",
    {
      tenant_id: z.string().optional(),
      url: z.string().describe("Website URL to brand the video from (e.g. https://getquotient.ai)"),
      prompt: z.string().optional().describe("Optional creative direction. If omitted, launch-video direction is derived from the brand."),
      target_duration: z.number().optional().default(24).describe("Target video length in seconds (default 24)"),
      voiceover: z.boolean().optional().default(false),
      background_music: z.boolean().optional().default(false),
      quality: z.enum(["preview", "production"]).optional().default("preview"),
      enhance_brand: z.boolean().optional().default(false).describe("Run LLM brand analysis during extraction (slower, richer guidelines)"),
    },
    async (params) => {
      let llmConfig;
      try { llmConfig = llmConfigFromEnv(); } catch (e: any) { return err(`LLM not configured: ${e.message}`); }

      const job = queueJob("generate", params.tenant_id, async (j) => {
        // 1. Extract + store the brand kit from the URL.
        j.progress = { step: "extracting_brand", percent: 5 };
        const { kit, summary } = await extractAndStoreBrand(params.tenant_id, params.url, params.enhance_brand ?? false);

        // 2. Generate scenes on that brand.
        j.progress = { step: "generating", percent: 25 };
        const duration = params.target_duration ?? 24;
        const domain = params.url.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
        const prompt = params.prompt
          || `A polished ~${duration}-second product LAUNCH video for ${domain}. Open on a brand hero/title, then 2-4 beats covering the core value props and any proof points, and close on a clear call to action. Use the brand kit (colors, fonts, logo) and match the brand's theme. Premium, confident pacing.`;
        const pipelineResult = await runGeneratePipeline({
          prompt,
          target: "video" as PipelineTarget,
          tenant_id: params.tenant_id,
          llmConfig,
          onProgress: genProgress(j, 25, 68),  // render takes it from 70 -> 100
          brandKit: kit,
          canvas: { width: 1920, height: 1080, frame: "16x9" as const, fps: 30, background: kit.colors?.background || "#0f172a" },
          voiceover: params.voiceover ?? false,
          backgroundMusic: params.background_music ?? false,
          sceneCount: Math.max(3, Math.min(10, Math.round(duration / 5.5))),
        });
        if (pipelineResult.status !== "completed" || !pipelineResult.project) {
          throw new Error("generation failed: " + (pipelineResult.error || "no project produced"));
        }
        const projectId = pipelineResult.project.project_id;
        j.projectId = projectId;

        // 3. Render (reuses the render queue: preview fps, editorial vision, etc.).
        j.progress = { step: "rendering", percent: 70 };
        const renderJob = queueRender(params.tenant_id, projectId, { quality: params.quality ?? "preview" });
        // Wait for the render job to finish.
        for (;;) {
          await new Promise((r) => setTimeout(r, 3000));
          const rs = getJobStatus(renderJob.id);
          if (!rs) continue;
          if (rs.status === "completed") {
            j.progress = { step: "complete", percent: 100 };
            return {
              status: "completed",
              project_id: projectId,
              download_url: rs.outputPath
                ? outputUrl(params.tenant_id!, projectId, path.basename(rs.outputPath))
                : undefined,
              preview_url: previewUrl(params.tenant_id, projectId),
              brand: { theme: summary.colors, fonts: summary.typography, logos: summary.logos?.length || 0 },
            };
          }
          if (rs.status === "failed") throw new Error("render failed: " + (rs.error || "unknown"));
        }
      });
      job.projectId = "";

      return ok({
        status: "queued",
        job_id: job.id,
        message: `Building an on-brand launch video from ${params.url}. Poll with get(target='job', job_id='${job.id}').`,
      });
    },
  );

  // ─────────────────────────────────────────────
  // regenerate_asset - re-run a generated asset in place (roadmap #3)
  // ─────────────────────────────────────────────
  tool(
    "regenerate_asset",
    "Re-run a generated image asset in place using its stored generation params (prompt, model, size, quality) -- optionally with a tweak -- without rebuilding the whole video. Writes a new version, re-wires the scene that uses it, and saves. Re-render the project to see the new asset in the video.",
    {
      tenant_id: z.string().optional(),
      project_id: z.string(),
      asset_id: z.string().describe("Id of the generated asset to re-run (see project.assets[])"),
      prompt: z.string().optional().describe("Override prompt. If omitted, reuses the asset's stored prompt verbatim."),
      prompt_append: z.string().optional().describe("A tweak appended to the stored prompt (e.g. 'make it warmer, more saturated'). Ignored if 'prompt' is given."),
      size: z.enum(["1024x1024", "1536x1024", "1024x1536", "auto"]).optional().describe("Override image size (defaults to the asset's stored size)."),
      quality: z.enum(["low", "medium", "high", "auto"]).optional().describe("Override image quality (defaults to the asset's stored quality)."),
    },
    async (params) => {
      try {
        const project = await loadProject(params.tenant_id, params.project_id);
        if (!project) return err(`Project not found: ${params.project_id}`);
        const asset = (project.assets || []).find((a) => a.id === params.asset_id);
        if (!asset) return err(`Asset not found: ${params.asset_id}`);
        if (asset.type !== "ai_image") return err(`Asset ${params.asset_id} is type '${asset.type}' -- only ai_image assets are re-runnable.`);
        if (!asset.prompt && !params.prompt) return err(`Asset ${params.asset_id} has no stored prompt; provide 'prompt' to regenerate it.`);

        const basePrompt = params.prompt ?? asset.prompt ?? "";
        const prompt = params.prompt
          ? basePrompt
          : (params.prompt_append ? `${basePrompt}\n\n${params.prompt_append}` : basePrompt);
        const size = (params.size ?? asset.size ?? "1536x1024") as any;
        const quality = (params.quality ?? asset.quality ?? "high") as any;
        const version = (asset.version ?? 1) + 1;

        // New versioned filename next to the old asset so render caches don't collide.
        const assetsDir = projectAssetsDir(params.tenant_id, params.project_id);
        await fs.mkdir(assetsDir, { recursive: true });
        const oldBase = path.basename(asset.path).replace(/(_v\d+)?(\.[a-z0-9]+)$/i, "");
        const ext = (path.extname(asset.path) || ".png").toLowerCase();
        const filename = `${oldBase}_v${version}${ext}`;
        const outputPath = path.join(assetsDir, filename);

        const result = await generateImage({ prompt, size, quality, outputPath });

        const newUrl = `/assets/${params.tenant_id}/projects/${params.project_id}/assets/${filename}`;
        const oldUrl = `/assets/${params.tenant_id}/projects/${params.project_id}/assets/${path.basename(asset.path)}`;

        // Update the asset record in place.
        asset.path = result.path;
        asset.prompt = prompt;
        asset.size = size;
        asset.quality = quality;
        asset.width = result.width;
        asset.height = result.height;
        asset.version = version;
        asset.created_at = new Date().toISOString();

        // Re-wire any scene component that pointed at the old asset to the new file.
        let rewired = 0;
        for (const scene of project.scenes) {
          for (const comp of scene.components || []) {
            const src = (comp.data as any)?.src;
            if (src && (src === oldUrl || src === asset.path || path.basename(String(src)) === path.basename(oldUrl))) {
              (comp.data as any).src = newUrl;
              rewired++;
            }
          }
        }

        await saveProject(project);

        return ok({
          status: "regenerated",
          asset_id: asset.id,
          version,
          prompt,
          size,
          quality,
          path: result.path,
          url: newUrl,
          scene_components_rewired: rewired,
          preview_url: previewUrl(params.tenant_id, params.project_id),
          note: "Re-render the project to bake the new asset into the video.",
        });
      } catch (e: any) {
        return err(`Asset regeneration failed: ${e.message}`);
      }
    },
  );

  return server;
}

// ── Helpers ──

async function listComponentCatalog(): Promise<Array<{ type: string; category: string; label?: string; description?: string }>> {
  const catalog: Array<{ type: string; category: string; label?: string; description?: string }> = [];

  try {
    const categories = await fs.readdir(config.componentLibDir, { withFileTypes: true });
    for (const cat of categories) {
      if (!cat.isDirectory() || cat.name === "shared") continue;
      const catDir = path.join(config.componentLibDir, cat.name);
      const files = await fs.readdir(catDir);

      for (const file of files) {
        if (!file.endsWith(".component.html")) continue;
        const type = file.replace(".component.html", "");

        // Try to load companion schema
        let label: string | undefined;
        let description: string | undefined;
        try {
          const schemaPath = path.join(catDir, `${type}.schema.json`);
          const schemaRaw = await fs.readFile(schemaPath, "utf-8");
          const schema = JSON.parse(schemaRaw);
          label = schema.label;
          description = schema.description;
        } catch { /* no schema */ }

        catalog.push({ type, category: cat.name, label, description });
      }
    }
  } catch { /* component dir doesn't exist */ }

  return catalog;
}

/**
 * Build a rich prompt from a storyboard for the unified pipeline.
 * Converts the storyboard's script into a format the storyboard builder understands.
 */
function buildPromptFromStoryboard(storyboard: import("./core/types.js").Storyboard): string {
  let prompt = storyboard.narrative;
  prompt += "\n\n## Script (FOLLOW THIS EXACTLY)\n";
  prompt += `Narrative: ${storyboard.narrative}\n\n`;

  for (let i = 0; i < storyboard.scenes.length; i++) {
    const s = storyboard.scenes[i];
    prompt += `Scene ${i + 1}: "${s.label}"\n`;
    prompt += `  Purpose: ${s.purpose}\n`;
    // `s.template` was always "" -- this line shipped blank on every rebuild.
    // The real cast is scene_template, and naming it here is what makes an
    // approved storyboard rebuild into the same film: without it the rebuild
    // re-decided every scene's composition from the prose alone.
    if (s.scene_template?.type) {
      prompt += `  Scene template (KEEP THIS CAST): ${s.scene_template.type} with data ${JSON.stringify(s.scene_template.data || {})}\n`;
    }
    prompt += `  Duration: ${s.duration_seconds}s\n`;
    if (s.voiceover_text) prompt += `  Voiceover: "${s.voiceover_text}"\n`;
    prompt += `  Visuals: ${s.visual_notes}\n`;

    // Asset directives
    if (s.assets && s.assets.length > 0) {
      for (const asset of s.assets) {
        if (asset.status === "provided" && asset.path) {
          // Real asset -- tell the storyboard builder to use it
          if (asset.type === "screen_recording" || asset.type === "camera_video") {
            prompt += `  ASSET: Use video component with src="${asset.path}"\n`;
          } else if (asset.type === "screenshot" || asset.type === "photo" || asset.type === "product_shot") {
            prompt += `  ASSET: Use image component with src="${asset.path}"\n`;
          }
        } else if (asset.status === "needed" || asset.status === "fallback") {
          // Missing asset -- use placeholder component
          const typeLabel = asset.type.replace(/_/g, " ");
          prompt += `  ASSET MISSING: Use an asset-placeholder component with data: { "text": "${asset.description}", "asset_type": "${typeLabel}" }. Do NOT generate a mockup -- use the asset-placeholder component.\n`;
        } else if (asset.status === "generated" && asset.path) {
          // AI-generated asset
          prompt += `  ASSET: Use image component with src="${asset.path}"\n`;
        }
      }
    }

    prompt += "\n";
  }

  prompt += `\n## Asset Placeholder Rule\n`;
  prompt += `When a scene has a MISSING ASSET directive, you MUST use the "asset-placeholder" component type with the specified text and asset_type in the data object. Do NOT attempt to generate HTML mockups, fake dashboards, or UI simulations. Use the asset-placeholder component exactly as directed.\n\n`;

  prompt += `Music mood: ${storyboard.audio.music_mood}\n`;
  prompt += `Pacing: ${storyboard.audio.pacing}\n`;

  return prompt;
}

function guessExtension(contentType: string): string {
  const map: Record<string, string> = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/gif": "gif",
    "image/webp": "webp",
    "image/svg+xml": "svg",
    "video/mp4": "mp4",
    "audio/mpeg": "mp3",
    "audio/wav": "wav",
    "font/woff2": "woff2",
    "font/woff": "woff",
    "font/ttf": "ttf",
    "font/otf": "otf",
  };
  return map[contentType] || "bin";
}

