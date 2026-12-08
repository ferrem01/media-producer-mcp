/**
 * Project persistence.
 *
 * CRUD operations for projects stored at:
 *   {tenant}/projects/proj_{id}/project.json
 */

import fs from "node:fs/promises";
import path from "node:path";
import { normalizeAllUrls } from "../core/normalize-urls.js";
import { v4 as uuidv4 } from "uuid";
import type { Project, OutputFormat, Canvas, BrandKit, Scene, Storyboard, StoryboardScene } from "../core/types.js";
import { ensureSpeakerNeeds, dropVoiceUnderTakes, nextTakeId } from "../core/take-needs.js";
import { type Frame, FRAME_SPECS, frameFromDims } from "../core/types.js";
import {
  projectsDir,
  projectDir,
  projectJsonPath,
  projectAssetsDir,
  projectOutputDir,
  tenantDir,
} from "./paths.js";
import { loadBrandKit } from "./brand-kit.js";
import { withProjectLock } from "../core/project-lock.js";

// ── Defaults ──

const DEFAULT_CANVAS: Canvas = {
  width: 1920,
  height: 1080,
  frame: "16x9",
  fps: 30,
  background: "#0f172a",
};

const DEFAULT_BRAND_KIT: BrandKit = {
  colors: {
    primary: "#5B21B6",
    secondary: "#7C3AED",
    accent: "#A78BFA",
    background: "#0f172a",
    surface: "#1e293b",
    text: "#ffffff",
    text_muted: "#94a3b8",
  },
  fonts: [{ family: "Inter", source: "google", weights: [400, 500, 600, 700, 800] }],
  style: { border_radius: "12px", motion: "cinematic" },
};

// ── Create ──

export interface CreateProjectInput {
  tenant_id: string;
  name: string;
  format: OutputFormat;
  frame?: Frame;
  fps?: number;
  brand_kit?: Partial<BrandKit>;
}

export async function createProject(input: CreateProjectInput): Promise<Project> {
  const id = `proj_${uuidv4().replace(/-/g, "").slice(0, 8)}`;

  // Resolve canvas from the frame
  const frame = input.frame || "16x9";
  const dims = { width: FRAME_SPECS[frame].width, height: FRAME_SPECS[frame].height };
  const canvas: Canvas = {
    ...dims,
    frame,
    fps: input.fps ?? DEFAULT_CANVAS.fps,
    background: DEFAULT_CANVAS.background,
  };

  // Try to load tenant brand kit, fall back to defaults
  const tenantBrand = await loadBrandKit(input.tenant_id);
  const brand_kit: BrandKit = {
    ...DEFAULT_BRAND_KIT,
    ...tenantBrand,
    ...input.brand_kit,
  };

  const project: Project = {
    project_id: id,
    tenant_id: input.tenant_id,
    name: input.name,
    format: input.format,
    status: "draft",
    canvas,
    brand_kit,
    scenes: [],
  };

  // Create directory structure
  const dir = projectDir(input.tenant_id, id);
  await fs.mkdir(projectAssetsDir(input.tenant_id, id), { recursive: true });
  await fs.mkdir(projectOutputDir(input.tenant_id, id), { recursive: true });

  // Write project.json
  await saveProject(project);

  return project;
}

/**
 * DUPLICATE A PROJECT. "Copy it and try something" is how the work actually
 * goes (Marc, after a hand-assembled copy that took five steps and got two
 * of them wrong: "i guess we dont have a copy or duplicate function/tool?").
 *
 * The whole directory is copied -- scenes, storyboard, audio, takes, assets,
 * board cards -- so the copy renders EXACTLY what the original renders. Then:
 *  - a new id and name,
 *  - every reference to the old project id inside the record re-pointed at
 *    the new one (asset URLs, take sources, clip srcs: the files came along,
 *    so the paths must follow or the copy plays the original's media and
 *    breaks when the original is deleted),
 *  - the RENDER is not inherited: a copy has never been rendered, whatever
 *    the original's state, so output/ is left behind and the render flags
 *    are cleared.
 * `include_output` keeps the original's mp4 for a copy meant as an archive.
 */
export async function duplicateProject(
  tenantId: string,
  projectId: string,
  opts: { name?: string; include_output?: boolean } = {},
): Promise<Project | null> {
  const source = await loadProject(tenantId, projectId);
  if (!source) return null;
  const newId = `proj_${uuidv4().replace(/-/g, "").slice(0, 8)}`;
  const from = projectDir(tenantId, projectId);
  const to = projectDir(tenantId, newId);
  await fs.mkdir(to, { recursive: true });
  const entries = await fs.readdir(from, { withFileTypes: true });
  for (const e of entries) {
    if (e.name === "project.json") continue;             // rewritten below
    if (e.name === "output" && !opts.include_output) continue;
    await fs.cp(path.join(from, e.name), path.join(to, e.name), { recursive: true });
  }
  await fs.mkdir(path.join(to, "assets"), { recursive: true });
  await fs.mkdir(path.join(to, "output"), { recursive: true });

  // Re-point every mention of the old id. The record is JSON, the id is a
  // long unique token, so a whole-record replace is exact and catches the
  // places a field-by-field copy forgets.
  const repointed = JSON.parse(
    JSON.stringify(source).split(projectId).join(newId),
  ) as Project;
  repointed.project_id = newId;
  repointed.name = opts.name || `${source.name} (copy)`;
  repointed.created_at = new Date().toISOString();
  repointed.updated_at = repointed.created_at;
  if (!opts.include_output) {
    delete (repointed as any).rendered;
    delete (repointed as any).rendered_at;
    delete (repointed as any).render_size_bytes;
    delete (repointed as any).render_stale;
    delete (repointed as any).download_url;
    // "rendered" is not a state a copy can be in; it is as built as its source.
    if (repointed.status === "rendered" || repointed.status === "rendering") {
      repointed.status = (repointed.scenes || []).length ? "generated" : "storyboard";
    }
  }
  await saveProject(repointed);
  return repointed;
}

// ── Read ──

/**
 * On-disk projects predate the FRAME axis and the grammar split
 * (SPEC-format-and-spine.md). Map the retired shapes forward on load so no
 * migration script is needed: `canvas.preset` -> `canvas.frame`, and the
 * retired `speaker-screencast` grammar -> `screencast` (every such film WAS a
 * screencast; the speaker rode along in a bubble).
 */
export function migrateProject(p: any): Project {
  if (p && p.canvas && !p.canvas.frame) {
    const w = Number(p.canvas.width) || 1920;
    const h = Number(p.canvas.height) || 1080;
    p.canvas.frame = frameFromDims(w, h);
    delete p.canvas.preset;
  }
  const t = p?.treatment;
  if (t && t.filmGrammar === "speaker-screencast") t.filmGrammar = "screencast";
  // The single `take` record became `takes[]`, one active per scene.
  if (p && p.take && !Array.isArray(p.takes)) {
    p.takes = [{ id: "take_0", scene_index: 0, capture: "raw", ...p.take }];
    delete p.take;
  }
  // Take ids were `take_<count>`, and a board scene removed takes its takes
  // with it, so a later take could reuse a live id; an edit found by id then
  // landed on the older take (Marc, Oct 14, proj_d09387ab: three scenes
  // played their Oct-13 takes after a trim). A repeated id is renumbered.
  if (p && Array.isArray(p.takes)) {
    const seen = new Set<string>();
    for (const t of p.takes) {
      if (!t || typeof t !== "object") continue;
      if (t.id && !seen.has(t.id)) { seen.add(t.id); continue; }
      t.id = nextTakeId(p.takes);
      seen.add(t.id);
    }
  }
  // A clip that is a recorded take belongs to that take's scene. Any other
  // clip carries NO scene_index: it is the continuous-track model -- one
  // recording (or a legacy concatenation) as the spine of the whole film,
  // playing from film time 0. Stamping those "one per scene in order" (the
  // first version of this migration) made a single continuous clip look
  // like scene 0's take: every later scene lost its camera, and a project
  // with no built scenes lost its transcript and waveform lanes entirely
  // (measured live, proj_27b6ce13).
  if (p && Array.isArray(p.speaker_track?.clips)) {
    p.speaker_track.clips.forEach((c: any) => {
      if (c && c.scene_index === undefined) {
        const t = (p.takes || []).find((t: any) => t.source === c.source);
        if (t) c.scene_index = t.scene_index;
      }
    });
  }
  if (p && p.storyboard) migrateLegacyCast(p);
  // A speaker board always carries its take needs (idempotent; boards saved
  // before needs existed get them on first load).
  if (p && p.storyboard) ensureSpeakerNeeds(p as Project);
  // The take is the voice: a film whose takes landed after the build sheds
  // the generated clips under them on load (self-healing for saved films).
  if (p && p.storyboard) dropVoiceUnderTakes(p as Project);
  migrateLeadScore(p);
  return p as Project;
}

/** `quotient-lead-score` became the lead-score family (Dec 8): its
 *  `layout:'detail'` crop is `lead-score-breakdown`, `'list'` is
 *  `lead-score-people`, anything else the wired `lead-score-screen`. The old
 *  tab bar showed unless `show_header:false`; the pieces take `header`. The
 *  rest of the data keeps its names. Saved B1b / B2 ads use the detail crop. */
function migrateLeadScore(p: any): void {
  const OLD = "quotient-lead-score";
  const convert = (c: any) => {
    if (!c || typeof c !== "object" || c.type !== OLD) return;
    const d = { ...(c.data || {}) };
    const layout = d.layout;
    c.type = layout === "detail" ? "lead-score-breakdown" : layout === "list" ? "lead-score-people" : "lead-score-screen";
    if (layout === "detail" || layout === "list") delete d.layout;
    if (d.show_header === false) d.header = false;
    else if (c.type !== "lead-score-screen") d.header = true;
    delete d.show_header;
    c.data = d;
  };
  for (const s of Array.isArray(p?.scenes) ? p.scenes : []) for (const c of s?.components || []) convert(c);
  for (const s of Array.isArray(p?.storyboard?.scenes) ? p.storyboard.scenes : []) {
    if (!Array.isArray(s?.components)) continue;
    s.components = s.components.map((c: any) => (c === OLD ? "lead-score-screen" : (convert(c), c)));
  }
}

/** Cast shapes retired on Oct 6 (Marc: "no extra garbage"), upgraded in
 *  place: the film-level `cast_plan` becomes each scene's own plan (a scene's
 *  own fields win -- plans live per scene); the single `actor_clip` record
 *  joins `actor_clips`; a performance sheds `voice_track` / `voice_offset` /
 *  `seedance_url` (the laid-over ElevenLabs file, off the lips, Oct 4) and
 *  `room_url` (the room reference before Locations). */
function migrateLegacyCast(p: any): void {
  const sb = p.storyboard;
  if (sb.cast_plan) {
    for (const sc of sb.scenes || []) if (sc) sc.performer = { ...sb.cast_plan, ...(sc.performer || {}) };
    delete sb.cast_plan;
  }
  for (const sc of sb.scenes || []) {
    if (!sc) continue;
    if (sc.actor_clip) {
      if (!Array.isArray(sc.actor_clips) || !sc.actor_clips.length) sc.actor_clips = [sc.actor_clip];
      delete sc.actor_clip;
    }
    const perf = sc.performance;
    if (perf) for (const k of ["voice_track", "voice_offset", "seedance_url", "room_url"]) delete perf[k];
  }
}

export async function loadProject(tenantId: string, projectId: string): Promise<Project | null> {
  try {
    const raw = await fs.readFile(projectJsonPath(tenantId, projectId), "utf-8");
    return migrateProject(JSON.parse(raw));
  } catch {
    return null;
  }
}

/**
 * Ensure the project has a storyboard whose `scenes[]` aligns 1:1 by index with the
 * realized `scenes[]`, creating a minimal storyboard / entries as needed.
 * Returns the StoryboardScene for the given index (the single source of truth that
 * Studio edits and Regenerate reads).
 */
export function ensureStoryboardScene(project: Project, sceneIndex: number): StoryboardScene {
  if (!project.storyboard) {
    project.storyboard = {
      narrative: "",
      scenes: [],
      audio: { music_mood: "", pacing: "moderate" },
      estimated_duration: project.scenes.reduce((s, sc) => s + (sc.duration_seconds || 0), 0),
    } as Storyboard;
  }
  const sb = project.storyboard;
  for (let i = 0; i < project.scenes.length; i++) {
    const sc = project.scenes[i];
    if (!sb.scenes[i]) {
      sb.scenes[i] = {
        label: sc.label || `Scene ${i + 1}`,
        purpose: "",
        template: "",
        voiceover_text: "",
        duration_seconds: sc.duration_seconds || 5,
        assets: [],
        visual_notes: "",
        components: [],
      };
    }
  }
  return sb.scenes[sceneIndex];
}

/** Every project of a tenant, loaded whole (the booth's film list reads
 *  each board's needs, which the summary listing below drops). */
export async function loadProjects(tenantId: string): Promise<Project[]> {
  try {
    const entries = await fs.readdir(projectsDir(tenantId), { withFileTypes: true });
    const out: Project[] = [];
    for (const entry of entries) {
      if (!entry.isDirectory() || !entry.name.startsWith("proj_")) continue;
      const p = await loadProject(tenantId, entry.name);
      if (p) out.push(p);
    }
    return out;
  } catch {
    return [];
  }
}

export async function listProjects(tenantId: string): Promise<Array<{ project_id: string; name: string; format: OutputFormat; status: string; scene_count: number; updated_at?: string; tags?: string[] }>> {
  const dir = projectsDir(tenantId);
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    const results: Array<{ project_id: string; name: string; format: OutputFormat; status: string; scene_count: number; updated_at?: string; tags?: string[] }> = [];

    for (const entry of entries) {
      if (!entry.isDirectory() || !entry.name.startsWith("proj_")) continue;
      const project = await loadProject(tenantId, entry.name);
      if (project) {
        results.push({
          project_id: project.project_id,
          name: project.name,
          format: project.format,
          status: project.status,
          scene_count: project.scenes?.length ?? 0,
          updated_at: project.updated_at,
          ...(project.tags && project.tags.length ? { tags: project.tags } : {}),
        });
      }
    }

    return results;
  } catch {
    return [];
  }
}

// ── Update ──

export async function saveProject(project: Project): Promise<void> {
  const dir = projectDir(project.tenant_id, project.project_id);
  await fs.mkdir(dir, { recursive: true });
  // Normalize all URLs to relative paths (never persist localhost URLs)
  const normalized = normalizeAllUrls(project) as Project;
  // Atomic: written beside, then renamed over. A reader landing mid-write
  // read a half file and saw "Project not found" (measured: a Studio-style
  // poll during a scene performance's saves, Oct 4).
  const file = projectJsonPath(project.tenant_id, project.project_id);
  const tmp = `${file}.${process.pid}.${Math.random().toString(36).slice(2, 8)}.tmp`;
  try {
    await fs.writeFile(tmp, JSON.stringify(normalized, null, 2));
    await fs.rename(tmp, file);
  } catch (e) {
    await fs.rm(tmp, { force: true }).catch(() => {});
    throw e;
  }
}

export async function updateProject(
  tenantId: string,
  projectId: string,
  updates: Partial<Pick<Project, "name" | "canvas" | "brand_kit" | "status" | "audio" | "tags">>,
): Promise<Project | null> {
  return withProjectLock(tenantId, projectId, async () => {
    const project = await loadProject(tenantId, projectId);
    if (!project) return null;

    if (updates.name !== undefined) project.name = updates.name;
    if (updates.canvas) project.canvas = { ...project.canvas, ...updates.canvas };
    if (updates.brand_kit) project.brand_kit = { ...project.brand_kit, ...updates.brand_kit };
    if (updates.status !== undefined) project.status = updates.status;
    if (updates.audio !== undefined) project.audio = updates.audio;
    if (updates.tags !== undefined) { if (updates.tags.length) project.tags = updates.tags; else delete project.tags; }

    await saveProject(project);
    return project;
  });
}

// ── Delete ──

export async function deleteProject(tenantId: string, projectId: string): Promise<boolean> {
  const dir = projectDir(tenantId, projectId);
  try {
    await fs.access(dir);
    await fs.rm(dir, { recursive: true, force: true });
    return true;
  } catch {
    return false;
  }
}

// ── Scene operations ──

export async function addScene(
  tenantId: string,
  projectId: string,
  scene: Scene,
  position?: number,
): Promise<Project | null> {
  return withProjectLock(tenantId, projectId, async () => {
    const project = await loadProject(tenantId, projectId);
    if (!project) return null;

    if (position !== undefined && position >= 0 && position <= project.scenes.length) {
      project.scenes.splice(position, 0, scene);
    } else {
      project.scenes.push(scene);
    }

    await saveProject(project);
    return project;
  });
}

export async function updateScene(
  tenantId: string,
  projectId: string,
  sceneId: string,
  updates: Partial<Pick<Scene, "label" | "duration_seconds" | "background" | "transition_in" | "components">>,
): Promise<Project | null> {
  return withProjectLock(tenantId, projectId, async () => {
    const project = await loadProject(tenantId, projectId);
    if (!project) return null;

    const scene = project.scenes.find((s) => s.id === sceneId);
    if (!scene) return null;

    if (updates.label !== undefined) scene.label = updates.label;
    if (updates.duration_seconds !== undefined) scene.duration_seconds = updates.duration_seconds;
    if (updates.background !== undefined) scene.background = updates.background;
    if (updates.transition_in !== undefined) scene.transition_in = updates.transition_in;
    if (updates.components !== undefined) scene.components = updates.components;

    await saveProject(project);
    return project;
  });
}

export async function removeScene(
  tenantId: string,
  projectId: string,
  sceneId: string,
): Promise<Project | null> {
  return withProjectLock(tenantId, projectId, async () => {
    const project = await loadProject(tenantId, projectId);
    if (!project) return null;

    project.scenes = project.scenes.filter((s) => s.id !== sceneId);
    await saveProject(project);
    return project;
  });
}

export async function reorderScenes(
  tenantId: string,
  projectId: string,
  sceneIds: string[],
): Promise<Project | null> {
  return withProjectLock(tenantId, projectId, async () => {
    const project = await loadProject(tenantId, projectId);
    if (!project) return null;

    const sceneMap = new Map(project.scenes.map((s) => [s.id, s]));
    const reordered: Scene[] = [];

    for (const id of sceneIds) {
      const scene = sceneMap.get(id);
      if (!scene) return null; // invalid scene id
      reordered.push(scene);
    }

    // Verify all scenes accounted for
    if (reordered.length !== project.scenes.length) return null;

    project.scenes = reordered;
    await saveProject(project);
    return project;
  });
}

// ── Component operations (within a scene) ──

export async function addComponent(
  tenantId: string,
  projectId: string,
  sceneId: string,
  component: import("../core/types.js").SceneComponent,
): Promise<Project | null> {
  return withProjectLock(tenantId, projectId, async () => {
    const project = await loadProject(tenantId, projectId);
    if (!project) return null;

    const scene = project.scenes.find((s) => s.id === sceneId);
    if (!scene) return null;

    const { zOverSpeaker } = await import("../core/speaker-layer.js");
    const { BACKDROP_TYPES } = await import("../core/scene-assembler.js");
    const z = zOverSpeaker(scene as any, component as any, (t) => BACKDROP_TYPES.has(t));
    scene.components.push(z == null ? component : { ...component, z_index: z });
    await saveProject(project);
    return project;
  });
}

export async function updateComponent(
  tenantId: string,
  projectId: string,
  sceneId: string,
  componentId: string,
  updates: Partial<Pick<import("../core/types.js").SceneComponent, "data" | "position" | "z_index" | "enter" | "exit">>,
): Promise<Project | null> {
  return withProjectLock(tenantId, projectId, async () => {
    const project = await loadProject(tenantId, projectId);
    if (!project) return null;

    const scene = project.scenes.find((s) => s.id === sceneId);
    if (!scene) return null;

    const comp = scene.components.find((c) => c.id === componentId);
    if (!comp) return null;

    if (updates.data !== undefined) comp.data = { ...comp.data, ...updates.data };
    if (updates.position !== undefined) comp.position = updates.position;
    if (updates.z_index !== undefined) comp.z_index = updates.z_index;
    if (updates.enter !== undefined) comp.enter = updates.enter;
    if (updates.exit !== undefined) comp.exit = updates.exit;

    await saveProject(project);
    return project;
  });
}

export async function removeComponent(
  tenantId: string,
  projectId: string,
  sceneId: string,
  componentId: string,
): Promise<Project | null> {
  return withProjectLock(tenantId, projectId, async () => {
    const project = await loadProject(tenantId, projectId);
    if (!project) return null;

    const scene = project.scenes.find((s) => s.id === sceneId);
    if (!scene) return null;

    const removed = scene.components.find((c) => c.id === componentId);
    scene.components = scene.components.filter((c) => c.id !== componentId);
    // A scene's custom graphic (a codegen scene_* component) is what its
    // critique report described: with it gone, the report goes too -- it read
    // "6 unresolved" on a scene that was then just the person and captions
    // (proj_d872a7e4, Oct 5).
    if (removed && /^scene_/.test(String(removed.type || "")) && (scene as any).quality) delete (scene as any).quality;
    await saveProject(project);
    return project;
  });
}
