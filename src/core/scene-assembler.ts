/**
 * Scene Assembler
 *
 * Takes a Scene definition and its resolved components, and produces
 * a self-contained HTML document ready for Playwright capture.
 *
 * The assembled HTML includes:
 * - Brand kit as CSS custom properties
 * - All component HTML (positioned, layered by z-index)
 * - All component styles (scoped per instance)
 * - GSAP loaded from local file
 * - All component scripts assembled into a master timeline
 * - window.__MP_TIMELINE and window.__MP_READY for the capture loop
 */

import { sampleWorkDir } from "./sample-work.js";
import { captionsYieldToCover } from "./caption-yield.js";
import { placeComponentHtml, hasPin, pinScript, readPin } from "./screen-pin.js";
import { stickerData, ensureStickerFiles } from "./sticker-library.js";
import { bindSpeakerLayerData, isSpeakerLayer, speakerRendersInside } from "./speaker-layer.js";
import { normalizeHtmlUrls } from "./normalize-urls.js";
import { resolveComponentTags, transformComponentTagData, buildComponentTimelineScript, buildLogoDevUrl } from "./component-tags.js";
import { isProofSurface } from "./asset-needs.js";

/** A proof surface the storyboard cut in (SPEC-creator-cut.md): plated
 *  opaque, so a mock drawn as a floating window with margins never shows
 *  the camera through its corners (measured live on the first rendered ad). */
export function isCutInProof(comp: { type: string; enter?: any }): boolean {
  const e = comp.enter;
  const eff = typeof e === "string" ? e : (e && typeof e === "object" ? e.effect : "");
  return eff === "cut" && isProofSurface(comp.type);
}

/** Components PINNED TO THE FRAME: they never ride the camera rig. The
 *  caption lane is the film's text layer -- the reference films punch in
 *  on the person while the words hold still. Inside the rig a 1.3x
 *  punch-in pushed the chest band to 87%-103% of the frame (measured live,
 *  proj_9e650f1a scenes 6-7: the captions in the platform strip). The
 *  stacking list carried over the person is words too: a 1.12x punch-in on
 *  "seeing the numbers" pushed its left edge 20px off the frame (measured,
 *  Teaser D proj_86591051, the Claim scene). */
const FIXED_TO_FRAME = new Set(["reel-caption-lane", "stack-list",
  // The creator formats' frames (SPEC-creator-formats.md): the proof beside
  // the person, the index reel's pinned headline and window, the tier list
  // -- they hold still while the camera punches in on the person.
  "proof-frame", "index-reel", "tier-list",
  // A corner logo bug is the frame's, not the world's: inside the rig the
  // zoom into the Claude session flung the Claude + Quotient lockup off the
  // top-left (measured, Six Tabs 16:9 proj_fedfa77c, 12.9-13.5 s).
  "cobrand-lockup",
  // A name lower third is broadcast chrome too: inside the rig the 1.2x
  // punch-in on "AEO" grew Marc's nametag into the caption band (seen live,
  // Five Tools proj_85782f74, scene 2 at 4.3 s).
  "lower-third",
  // The creator app's text box is the frame's caption: a push into the screen
  // behind it must not crop or grow the words.
  "tiktok-text",
  // The creator explainer's card over the person's head and the word-by-word
  // captions under them are the frame's, the same way.
  "float-card", "word-captions"]);
export function isFixedToFrame(type: string): boolean { return FIXED_TO_FRAME.has(type); }
/** A PUNCH-IN ON THE PERSON MOVES THE PERSON, NEVER THE GRAPHICS. Over a
 *  person, a whole-scene camera move is an editor punching in on the take;
 *  the stat card, the chip and the plates hold still, as they do in every
 *  reference reel (Marc, Oct 14: "when we zoomed in the 7x graphic zoomed in
 *  too. that should not happen"). So on such a scene every component but the
 *  person, a travel-safe ground and a component a move frames by anchor is
 *  pinned like the caption lane. `personInRig` is the caller's fact that the
 *  person rides the rig (the camera video, or a speaker component). */
const WORLD_GROUNDS = new Set(["paper-ground", "sky-backdrop", "cream-ground"]);
export function pinnedToFrame(
  comp: { id?: string; type: string; data?: unknown },
  scene: { camera_moves?: Array<{ target?: string; anchor?: string }> },
  personInRig: boolean,
): boolean {
  if (isFixedToFrame(comp.type) || isSplitWrapper(comp)) return true;
  // The math-symbol field is the frame's ornament: a push on the words holds
  // the corner clusters still (Marc, Dec 9: "keep the symbols steady in the
  // corner and only be zooming in to the words"). fixed: false rides along.
  if (comp.type === "symbol-field" && (comp.data as { fixed?: unknown } | undefined)?.fixed !== false) return true;
  if (!personInRig || isSpeakerLayer(comp as any) || WORLD_GROUNDS.has(comp.type)) return false;
  const moves = (scene.camera_moves || []).filter((m) => !m.target);
  if (!moves.length) return false;
  return !moves.some((m) => typeof m.anchor === "string" && m.anchor.split(".")[0] === comp.id);
}
/** The scatter caption lane (core/captions.ts, the Air cut): words around
 *  the person that stay; over a cutaway the choreography flags the window
 *  with --mp-cut and the lane's CSS moves the running phrase down. */
export function isScatterLane(comp: { type?: string; data?: unknown }): boolean {
  const d = comp && (comp as any).data;
  return comp?.type === "reel-caption-lane" && !!d && typeof d === "object" && String((d as any).mode || "") === "scatter";
}
/** THE SPLIT (SPEC-creator-cut.md): a proof whose data says use:"split"
 *  owns the top band of a tall frame and is PINNED to the frame like the
 *  lane -- the rig slides the person under it, never it. */
export function isSplitWrapper(comp: { data?: unknown }): boolean {
  const d = comp && (comp as any).data;
  return !!d && typeof d === "object" && String((d as any).use || "") === "split";
}
/** THE MORPH'S SOURCE (SPEC-metamorph.md, settled in review): an entrance
 *  `{effect: "morph", from}` names the component it is born from -- by id,
 *  or "id.anchor" for a [data-anchor] part inside it. The board has no ids:
 *  the build gives the first of a type its type as id (repeats _2, _3), so a
 *  type resolves to its first instance too. Resolved against THIS scene's
 *  cast, because a morph only works inside one scene (both wrappers on the
 *  page at once). Null when nothing matches or it names itself -- the
 *  choreography then fades the component in instead. */
export function resolveMorphSource(
  from: unknown,
  selfId: string,
  components: Array<{ id: string; type: string }>,
): { src: string; anchor: string | null } | null {
  const s = typeof from === "string" ? from.trim() : "";
  if (!s) return null;
  const find = (k: string) => components.find((c) => c.id === k) || components.find((c) => c.type === k);
  let hit = find(s);
  let anchor: string | null = null;
  if (!hit) {
    const dot = s.lastIndexOf(".");
    if (dot > 0 && dot < s.length - 1) { hit = find(s.slice(0, dot)); anchor = s.slice(dot + 1); }
  }
  if (!hit || hit.id === selfId) return null;
  return { src: hit.id, anchor };
}
import { parseComponent, bindTemplate, scopeCSS, type ParsedComponent } from "./component-parser.js";
import type { Scene, SceneBeat, SceneComponent, BrandKit, Canvas } from "./types.js";
import { beatTimeline } from "./beats.js";
import { resolveAutoCropData, resolveScreencastAutoCrops } from "./asset-intel.js";
import { resolveBrandKitFonts } from "./font-resolve.js";
import fs from "node:fs/promises";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "../config.js";

/** Bake the logo.dev URL for a DIRECT logo component (scene.components[]).
 *  The codegen <component> path bakes __logoUrl in resolveComponentTags;
 *  the direct path skipped it, so hand-authored/template-sibling logo
 *  components rendered an img with no src -- an invisible logo. */
export function bakeDirectLogoData(comp: { type: string; data: Record<string, unknown> }): Record<string, unknown> {
  // A float-card names its logos by domain; each gets the same logo.dev URL.
  if (comp.type === "float-card") {
    const bake = (card: any) => card && Array.isArray(card.logos)
      ? { ...card, logos: card.logos.map((l: any) => (l && l.domain && !l.src ? { ...l, __url: buildLogoDevUrl({ domain: l.domain, size: 96, theme: "light" }, config.logoDevToken) } : l)) }
      : card;
    const d: Record<string, any> = { ...(comp.data || {}) };
    if (Array.isArray(d.cards)) d.cards = d.cards.map(bake);
    return bake(d);
  }
  if (comp.type !== "logo") return comp.data;
  const ld: Record<string, any> = { ...(comp.data || {}) };
  const isProminent = ld.prominent === true || ld.prominent === "true";
  ld.size = Number(ld.size) || 128;
  if (isProminent) ld.size = Math.max(ld.size, 480);
  ld.__logoUrl = buildLogoDevUrl(ld, config.logoDevToken);
  ld.__prominentClass = isProminent ? "prominent" : "";
  return ld;
}

/** THE LOGO PILL (sticker-prop kind 'logo'): the company's wordmark on a
 *  brand-colour pill. The storyboard names the pill, not the file: the
 *  brand kit's wordmark (else its full logo, else any) is filled in here,
 *  where the kit is at hand. A pill given its own src keeps it. */
export function bakeLogoPillData(comp: { type: string; data: Record<string, unknown> }, brandKit: { logos?: Array<{ url: string; variant?: string }> } | undefined): Record<string, unknown> {
  if (comp.type !== "sticker-prop" || String(comp.data?.kind || "") !== "logo" || comp.data?.src) return comp.data;
  const logos = brandKit?.logos || [];
  const pick = logos.find((l) => l.variant === "wordmark") || logos.find((l) => l.variant === "full") || logos[0];
  return pick ? { ...comp.data, src: pick.url } : comp.data;
}

/** Component types that are scene BACKDROPS: they stay outside the camera
 *  rig (the camera moves the subject, not the world) and are skipped by
 *  wrapper choreography defaults. */
export const BACKDROP_TYPES = new Set([
  "webgl-backdrop", "gradient-background", "mesh-gradient", "liquid-background",
  "depth-blur", "particle-field", "paper-ground", "sky-backdrop", "cream-ground",
]);

export interface ComponentSource {
  /** Component type name */
  type: string;
  /** Raw .component.html source */
  source: string;
}

export interface AssembleOptions {
  scene: Scene;
  components: ComponentSource[];
  brandKit: BrandKit;
  canvas: Canvas;
  /** Path to GSAP files directory */
  gsapDir: string;
  /** Path to the three.js vendor bundle dir (defaults to config.threeDir) */
  threeDir?: string;
  /** When true, keep /assets/ HTTP paths instead of converting to file:// (for preview SPA) */
  preview?: boolean;
  /** HTTP URL for the speaker video (used in preview to resolve "speaker" references) */
  speakerUrl?: string;
  /** Seconds into the speaker video where this scene starts (preview underlay sync). */
  speakerOffset?: number;
  /** The take's alpha copy (core/speaker-layer.ts): a speaker component on
   *  background alpha plays it, seeked to `speakerAlphaOffset` (the clip's
   *  own trim; defaults to speakerOffset). */
  speakerAlphaUrl?: string;
  speakerAlphaOffset?: number;
  /** The scene's own take on room or blur (file://), at its trim: a speaker
   *  drawn inside plays it in its own shape. The base is fitted to the frame,
   *  so a 9:16 take on fill 'blur' in a 4:5 frame had nothing left to
   *  contain (Oct 26). Defaults to the base at speakerOffset. */
  speakerClipUrl?: string;
  speakerClipOffset?: number;
}

/** Component type prefixes that indicate an LLM-generated (codegen) scene. */
const CODEGEN_TYPE_PREFIXES = ["scene_", "freeform_", "custom_", "template_"];

export interface AssembleSceneAutoOptions extends AssembleOptions {
  /** Component library dir, used to resolve <component> tags in codegen scenes. */
  componentLibDir: string;
}

/**
 * Load every library component (.component.html) so <component> tags inside a
 * codegen scene can be resolved. Skips the shared/ utilities dir.
 */
export async function loadLibraryComponentSources(componentLibDir: string): Promise<ComponentSource[]> {
  const out: ComponentSource[] = [];
  try {
    const cats = await fs.readdir(componentLibDir, { withFileTypes: true });
    for (const cat of cats) {
      if (!cat.isDirectory() || cat.name === "shared") continue;
      const files = await fs.readdir(path.join(componentLibDir, cat.name));
      for (const file of files) {
        if (!file.endsWith(".component.html")) continue;
        const type = file.replace(".component.html", "");
        const source = await fs.readFile(path.join(componentLibDir, cat.name, file), "utf-8");
        out.push({ type, source });
      }
    }
  } catch (e: any) {
    console.warn(`Failed to load library components from ${componentLibDir}: ${e.message}`);
  }
  return out;
}

/**
 * Single entry point for assembling a scene to HTML.
 *
 * Detects whether the scene is an LLM-generated codegen scene -- a
 * scene_/freeform_/custom_/template_ component whose source embeds <component>
 * tags -- and, if so, loads the full component library and routes through
 * assembleCodegenScene so nested library components resolve. Otherwise it uses
 * the standard assembleScene path.
 *
 * This replaces three near-identical copies of this routing (render.ts,
 * scene-worker.ts, pipeline.ts) that had drifted: the image/deck/gif/social
 * path did not load the library, so nested library components were silently
 * dropped from those formats.
 */
export async function assembleSceneAuto(options: AssembleSceneAutoOptions): Promise<string> {
  const { scene, components, brandKit, canvas, gsapDir, componentLibDir, preview, speakerUrl } = options;

  const codegenComp = (scene.components || []).find((c) =>
    CODEGEN_TYPE_PREFIXES.some((p) => c.type.startsWith(p)),
  );
  const codegenSource = codegenComp
    ? components.find((cs) => cs.type === codegenComp.type)
    : undefined;

  if (codegenComp && codegenSource && codegenSource.source.includes("<component ")) {
    const libSources = await loadLibraryComponentSources(componentLibDir);
    return assembleCodegenScene({
      sceneSource: codegenSource.source,
      componentSources: [...libSources, ...components.filter((cs) => cs.type !== codegenComp.type)],
      brandKit,
      canvas,
      duration: scene.duration_seconds || 5,
      sceneId: scene.id,
      beats: scene.beats,
      gsapDir,
      background: scene.background,
      transparentBackground: scene.transparent_background,
      preview,
      speakerUrl,
      speakerOffset: options.speakerOffset,
      motionPhysics: scene.motion_physics,
      cameraMoves: scene.camera_moves,
      mediaEdits: scene.media_edits,
    });
  }

  return assembleScene({ scene, components, brandKit, canvas, gsapDir: options.gsapDir, preview, speakerUrl, speakerOffset: options.speakerOffset, speakerAlphaUrl: options.speakerAlphaUrl, speakerAlphaOffset: options.speakerAlphaOffset, speakerClipUrl: options.speakerClipUrl, speakerClipOffset: options.speakerClipOffset });
}

/**
 * Assemble a scene into a self-contained HTML document.
 */
/**
 * A component's `@import url(...)` (the Quotient mockups load Inter this way)
 * lands in the MIDDLE of the one combined <style>, and a browser ignores an
 * @import that is not at the top of its sheet -- so the font never loaded and
 * every captured product page rendered in the system fallback. Lift each
 * import out of the <style> blocks into a <link> in the head (deduplicated).
 */
export function hoistCssImports(html: string): string {
  const hrefs: string[] = [];
  // A quoted URL may itself contain ';' (Google Fonts: wght@400;500;700), so
  // match the quotes, not the first ';'. Unquoted url(...) runs to its ')'.
  const IMPORT = /@import\s+(?:url\(\s*(["'])(.*?)\1\s*\)|(["'])(.*?)\3|url\(\s*([^"')\s]+)\s*\))[^;{}]*;/g;
  const out = html.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, (block) =>
    block.replace(IMPORT, (_m, _q1, u1, _q2, u2, u3) => {
      const href = String(u1 ?? u2 ?? u3);
      if (!hrefs.includes(href)) hrefs.push(href);
      return "";
    }));
  if (!hrefs.length) return out;
  const links = hrefs.map((h) => `<link rel="stylesheet" href="${h.replace(/"/g, "&quot;")}">`).join("\n");
  return out.replace(/<meta charset="utf-8">/i, (m) => `${m}\n${links}`);
}

export async function assembleScene(options: AssembleOptions): Promise<string> {
  const { components, canvas, preview, speakerUrl } = options;
  // Captions step aside while a full-screen cover is up (caption-yield.ts).
  const scene = captionsYieldToCover(options.scene);
  // Resolve brand fonts FIRST so the font links and --mp-font-family agree
  // on a family that actually exists (see font-resolve.ts).
  const brandKit = await resolveBrandKitFonts(options.brandKit);
  // Stickers named from the house library exist before they are drawn: a
  // name the library lacks is minted in the house style here (once, for
  // every tenant) so a preview, a layout probe and a render all find it.
  // The brand kit's own stickers answer to their names first and are never minted.
  try { await ensureStickerFiles(config.dataDir, scene.components || [], brandKit); }
  catch (e: any) { console.warn(`  stickers: ${e?.message || e}`); }

  // Build a lookup of component sources by type
  const sourceMap = new Map<string, ParsedComponent>();
  for (const cs of components) {
    sourceMap.set(cs.type, parseComponent(cs.source));
  }

  // Generate brand kit CSS variables
  const { css: brandCSS, theme: sceneTheme } = generateBrandCSS(brandKit, scene.background, preview);

  // Determine if scene should use transparent background (for full-behind speaker overlay)
  const isTransparent = scene.transparent_background === true;
  // The continuous take (SPEC-relay.md v2): no drift, no ambient layer.
  const lockedCamera = (scene as any).locked_camera === true;
  // A scene with camera moves over the camera: the camera itself rides the
  // rig, so a zoom zooms the PERSON (Marc: "I should be able to zoom in on
  // myself"). Without moves the camera stays a fixed underlay / the base.
  const rigCamera = !!speakerUrl && isTransparent && !!(scene.camera_moves && scene.camera_moves.length);
  const personInRig = rigCamera || scene.components.some((c) => isSpeakerLayer(c));

  // Process each scene component
  const componentBlocks: string[] = [];
  const componentStyles: string[] = [];
  const componentScripts: string[] = [];

  for (const comp of scene.components) {
    const parsed = sourceMap.get(comp.type);
    if (!parsed) {
      console.warn(`Component type "${comp.type}" not found, skipping`);
      continue;
    }

    // THE SPEAKER IS A VIDEO COMPONENT (core/speaker-layer.ts): on the fast
    // path the base carries the person and the component draws nothing;
    // anywhere else its token becomes the file to play (the alpha copy on
    // alpha) at the take's trim; with no take at all it is left out (a
    // black window would bury the ground).
    if (isSpeakerLayer(comp) && !speakerRendersInside(scene)) continue;
    const layerData = bindSpeakerLayerData(comp.data, { alphaUrl: options.speakerAlphaUrl, alphaOffset: options.speakerAlphaOffset, url: options.speakerClipUrl || speakerUrl, offset: options.speakerClipUrl ? options.speakerClipOffset : options.speakerOffset }, { type: comp.type });
    if (!layerData) continue;
    // Bind data to template
    // Resolve relative asset URLs to absolute for file:// protocol
    const preData0 = comp.type === "screencast-frame" ? await resolveAutoCropData(comp.data) : stickerData(comp.type, bakeDirectLogoData({ ...comp, data: bakeLogoPillData({ ...comp, data: layerData }, brandKit) }), brandKit);
    // Option-A backstop: a PiP pointing at the speaker clip by URL becomes the
    // "speaker" token regardless of how it was authored (generate, hand-edit,
    // or a client that skipped the update-tool guardrail) -- so preview dedups
    // and render sync-binds it. Keyed on speakerUrl (the resolved speaker clip).
    const preData = speakerUrl ? normalizeSpeakerPipRefs(preData0, speakerUrl).data : preData0;
    const preData1 = comp.type === "lottie-accent" ? await inlineLottieAnimation(preData) : preData;
    const resolvedData = resolveAssetUrls(preData1, preview, speakerUrl);
    let boundHtml = bindTemplate(parsed.template, resolvedData);

    // Codegen scenes without <component> tags route through here -- resolve
    // any raw <video src="speaker"> tags the model wrote (PiP contract).
    if (speakerUrl) {
      boundHtml = resolveSpeakerVideoTags(boundHtml, speakerUrl, options.speakerOffset || 0);
    }

    // Position the component
    const posStyle = buildPositionStyle(comp);

    // Wrap in container div. Backdrop components are stamped so the camera
    // rig leaves them OUTSIDE: backgrounds do not ride the camera -- zooming
    // must not drag the world and expose the canvas edge (SPEC-motion).
    const isBackdrop = BACKDROP_TYPES.has(comp.type);
    componentBlocks.push(
      `  <!-- Component: ${comp.type} (${comp.id}) -->\n` +
      `  <div class="mp-component" data-cid="${comp.id}"${isBackdrop ? ` data-mp-backdrop="1" data-ctype="${comp.type}"` : ""}${(comp as any).frame_anchor ? ` data-mp-frame="${String((comp as any).frame_anchor).replace(/"/g, "")}"` : ""}${isCutInProof(comp) ? ` data-mp-cutaway="1"` : ""}${pinnedToFrame(comp, scene, personInRig) ? ` data-mp-fixed="1"` : ""} style="${posStyle}${isCutInProof(comp) ? "; background:#fff" : ""}">\n` +
      `    ${placeComponentHtml(comp as any, boundHtml, canvas)}\n` +
      `  </div>`
    );

    // Scope and collect styles
    if (parsed.style) {
      componentStyles.push(
        `/* ${comp.type} (${comp.id}) */\n${scopeCSS(parsed.style, comp.id)}`
      );
    }

    // Collect scripts for master timeline assembly
    componentScripts.push(buildComponentScript({ ...comp, data: resolvedData }, parsed.script, scene.duration_seconds, canvas, {
      motion: brandKit.style?.motion || "cinematic",
      settled: (scene as { entrance?: string }).entrance === "settled",
    }));
  }

  // Read GSAP source (bundled locally)
  const gsapSource = await loadGsapSource(options.gsapDir);

  // three.js is heavy (~660KB) -- only inline it when a component actually uses
  // it (references the global THREE).
  const usesThree = componentScripts.some((s) => s.includes("THREE"));
  const threeSource = usesThree ? await loadThreeSource(options.threeDir || config.threeDir) : "";

  // lottie-web (~240KB) likewise: only when a component drives the player.
  const usesLottie = componentScripts.some((s) => s.includes("lottie.loadAnimation"));
  const lottieSource = usesLottie ? await loadLottieSource(config.lottieDir) : "";

  // Read shared script utilities
  const sharedSource = await loadSharedUtilities();

  // Assemble final HTML
  const html = `<!DOCTYPE html>
<html data-theme="${sceneTheme}">
<head>
<meta charset="utf-8">
${generateFontLinks(brandKit)}
<style>
/* ── Brand Kit ── */
${brandCSS}

/* ── Reset ── */
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body {
  width: ${canvas.width}px;
  height: ${canvas.height}px;
  overflow: hidden;
  clip-path: inset(0);
  background: ${isTransparent ? 'transparent' : `var(--mp-color-background, ${scene.background || canvas.background || "#000000"})`};
}

/* ── Component containers ── */
.mp-component {
  position: absolute;
  /* Clip the content, not its shadow: a card's soft shadow (the caption
     plate, a notification, a checklist) was cut off at the box into a hard
     grey rectangle (Marc, Oct 14: "a square shadow that's sitting there").
     Media components clip their own picture at their root. */
  overflow: clip;
  overflow-clip-margin: 160px;
}

/* ── Ambient visual layer (continuous flow between scenes) ── */
.mp-ambient {
  position: absolute;
  inset: -50px;
  width: calc(100% + 100px);
  height: calc(100% + 100px);
  z-index: 1;
  pointer-events: none;
  opacity: 0.12;
  background:
    radial-gradient(2px 2px at 20% 30%, var(--mp-color-primary, #6366f1), transparent),
    radial-gradient(2px 2px at 40% 70%, var(--mp-color-accent, #10b981), transparent),
    radial-gradient(1.5px 1.5px at 60% 20%, var(--mp-color-primary, #6366f1), transparent),
    radial-gradient(1.5px 1.5px at 80% 60%, var(--mp-color-accent, #10b981), transparent),
    radial-gradient(1px 1px at 10% 80%, var(--mp-color-secondary, #8b5cf6), transparent),
    radial-gradient(1px 1px at 90% 40%, var(--mp-color-secondary, #8b5cf6), transparent),
    radial-gradient(2.5px 2.5px at 50% 50%, var(--mp-color-primary, #6366f1), transparent);
  background-size: 100% 100%;
  animation: mp-ambient-drift 8s ease-in-out infinite alternate;
}
@keyframes mp-ambient-drift {
  0% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(-15px, 10px) scale(1.02); }
  100% { transform: translate(10px, -15px) scale(1.01); }
}

/* ── Safety defaults ── */
.mp-component * {
  max-width: 100%;
  box-sizing: border-box;
}
/* Captured components are FROZEN pixel layouts: baked widths are often
   wider than their parents ON PURPOSE (an email laid out at 1366px inside
   a 513px clip, scaled back down by a baked transform). The safety clamp
   reflows them into soup -- content squeezed narrow with fixed-width
   children spilling out the side. Exempt the whole captured subtree. */
.mp-component .cap-root, .mp-component .cap-root * {
  max-width: none;
}

img, video {
  max-width: 100%;
  height: auto;
}

/* ── Component Styles ── */
${componentStyles.join("\n\n")}
</style>
${threeSource ? `<!-- three.js (bundled: three + addons, global THREE). MUST be its own\n     <script>: the bundle opens with "use strict", and concatenating it with the\n     GSAP block below would make that block strict too -- a GSAP plugin's UMD\n     shim assigns the getter-only window.window (a silent no-op in sloppy mode),\n     which throws in strict mode and would abort gsap + the whole scene. -->\n<script>\n${threeSource}\n</script>\n` : ""}${lottieSource ? `<!-- lottie-web svg player (global lottie). Own <script> block for the same\n     strict-mode isolation reason as three.js above. -->\n<script>\n${lottieSource}\n</script>\n` : ""}<script>
${gsapSource}

${sharedSource}

// Register GSAP plugins
if (typeof SplitText !== 'undefined') gsap.registerPlugin(SplitText);
if (typeof CustomEase !== 'undefined') gsap.registerPlugin(CustomEase);
if (typeof CustomBounce !== 'undefined') gsap.registerPlugin(CustomBounce);
if (typeof CustomWiggle !== 'undefined') gsap.registerPlugin(CustomWiggle);
if (typeof ExpoScaleEase !== 'undefined') gsap.registerPlugin(ExpoScaleEase);
if (typeof RoughEase !== 'undefined') gsap.registerPlugin(RoughEase);
if (typeof SlowMo !== 'undefined') gsap.registerPlugin(SlowMo);
if (typeof MorphSVGPlugin !== 'undefined') gsap.registerPlugin(MorphSVGPlugin);
if (typeof DrawSVGPlugin !== 'undefined') gsap.registerPlugin(DrawSVGPlugin);
if (typeof ScrambleTextPlugin !== 'undefined') gsap.registerPlugin(ScrambleTextPlugin);
</script>
</head>
<body>
${preview && speakerUrl && isTransparent && !rigCamera ? speakerUnderlayHtml(speakerUrl, options.speakerOffset || 0) : ""}${(scene.media_edits && Object.keys(scene.media_edits).length ? `<script>${mediaEdlScript(scene.media_edits, "document.body")}</script><script>${timelapseClockScript(scene.media_edits, canvas, "document.body", "window.__MP_TIMELINE", scene.duration_seconds)}</script>` : "")}${(scene.camera_moves && scene.camera_moves.length ? `<script>${cameraMovesScript(scene.camera_moves, canvas, "document.body", "window.__MP_TIMELINE")}</script>` : "")}
<div class="mp-camera" style="position:absolute;inset:-20px;width:calc(100% + 40px);height:calc(100% + 40px);will-change:transform;">
${rigCamera ? speakerRigVideoHtml(speakerUrl!, options.speakerOffset || 0, !!preview) : ''}${isTransparent || lockedCamera ? '' : '<div class="mp-ambient"></div>'}
${buildContentRegionWrapper(scene, componentBlocks)}
</div>

<script>
// FONTS FIRST. Components measure their words while their timelines build
// (marks, labels, fitted headlines), so the build waits for the page's web
// fonts -- the brand kit's and any a component links (a handwriting face) --
// capped at 3s. Built before the font landed, every measurement was the
// fallback face's (measured: a marker circle sized to the wrong word).
function __mpAfterFonts(boot) {
  var done = false;
  function go() { if (done) return; done = true; boot(); }
  try {
    if (!document.fonts || !document.fonts.load) return go();
    var loads = [];
    document.querySelectorAll('link[href*="fonts.googleapis.com/css"]').forEach(function (l) {
      (l.getAttribute('href') || '').split(/[?&]family=/).slice(1).forEach(function (f) {
        f = decodeURIComponent(f.split('&')[0]);
        var name = f.split(':')[0].replace(/\\+/g, ' ');
        (f.split('@')[1] || '400').split(';').forEach(function (w) {
          loads.push(document.fonts.load(w.split(',').pop() + ' 32px "' + name + '"').catch(function () {}));
        });
      });
    });
    if (!loads.length) return go();
    loads.push(document.fonts.ready);
    Promise.race([Promise.all(loads), new Promise(function (r) { setTimeout(r, 3000); })]).then(go, go);
  } catch (e) { go(); }
}
</script>
<script>
__mpAfterFonts(function() {
  const master = gsap.timeline({ paused: true });
  window.__MP_LOGODEV_TOKEN = ${JSON.stringify(config.logoDevToken)};

  // ── Camera motion: subtle Ken Burns zoom + drift ──
  // (none on a locked camera: the continuous take joins scenes on identical frames)
  var cameraEl = ${lockedCamera ? "null" : "document.querySelector('.mp-camera')"};
  if (cameraEl) {
    var camDur = ${scene.duration_seconds};
    // Seed drift direction from scene id for per-scene variety
    var seed = '${scene.id || "s"}'.split('').reduce(function(a, c) { return a + c.charCodeAt(0); }, 0);
    var driftX = (seed % 2 === 0 ? 1 : -1) * (4 + (seed % 6));
    var driftY = (seed % 3 === 0 ? 1 : -1) * (3 + (seed % 5));
    master.to(cameraEl, {
      scale: 1.03,
      x: driftX,
      y: driftY,
      duration: camDur,
      ease: 'none',
    }, 0);
  }

${componentScripts.join("\n\n")}
${wrapperChoreoScript(scene.components, scene.duration_seconds, "", canvas.width, canvas.height)}
${hasPin(scene.components) ? pinScript("master", "document.body", scene.duration_seconds, canvas) : ""}
  // Fold any orphan animations the components created (loose gsap.to/from not
  // added to the master) ONTO the master, so the renderer -- which seeks the
  // master deterministically -- captures them frame-accurately instead of
  // letting them free-run and jitter between frames. (The Studio preview is
  // unaffected: it plays the composite document, not this per-scene one.)
  //
  // SCRUBBED timelines are exempt. A component played through tweenFromTo
  // (SETTLED, CARRIED) stays parked on the global timeline while a tween on
  // the master drives its playhead -- so it looks exactly like an orphan, and
  // adopting it re-parents it to the master at time 0, silently throwing the
  // scrub window away. Measured on the carried path: master's children were
  // the tweenFromTo AND the very timeline it was supposed to be scrubbing, so
  // the pre-roll had no effect at all and the element still travelled blank.
  try {
    gsap.globalTimeline.getChildren(false, true, true).forEach(function (a) {
      if (a !== master && a.parent === gsap.globalTimeline && a.data !== '__mp_scrubbed') {
        master.add(a, a.startTime());
      }
    });
  } catch (e) {}
${motionPhysicsScript(scene.motion_physics, scene.duration_seconds)}
  // POST-BUILD hooks: a component that lays out against its SIBLINGS (which
  // may build after it -- floating-pills keeps clear of the headline) runs
  // here: every component built, nothing seeked yet, so the measurement is
  // the same in every render worker.
  (window.__mpAfterBuild || []).forEach(function (fn) { try { fn(); } catch (e) { console.warn('after-build hook failed: ' + e.message); } });
  window.__mpAfterBuild = [];
  // Expose for Playwright capture
  window.__MP_TIMELINE = master;
  window.__MP_DURATION = ${scene.duration_seconds};
  window.__MP_READY = true;
});
</script>
</body>
</html>`;

  const resolved = resolveHtmlAssetUrls(normalizeHtmlUrls(hoistCssImports(html)), preview);
  // Preview surfaces must not eagerly decode scene videos (mobile tab-kill).
  return preview ? stripEagerVideoLoading(resolved) : resolved;
}

/**
 * Preview media discipline: strip `autoplay` and force `preload="metadata"`
 * on every scene <video> so opening Studio decodes NOTHING until the user
 * presses Play (syncMedia drives play/pause/seek for composite videos).
 * A 4-scene speaker film otherwise spins up 5+ eager 1080p decoders on
 * load -- survivable on desktop, a tab-kill on mobile. The camera underlay
 * (#__mp_speaker_base) is exempt: it is the lone camera in single-scene
 * previews and manages its own playback.
 */
export function stripEagerVideoLoading(html: string): string {
  return html.replace(/<video\b[^>]*>/gi, (tag) => {
    if (tag.includes("__mp_speaker_base")) return tag;
    let out = tag.replace(/\s(?:autoplay)(?:\s*=\s*["'][^"']*["'])?(?=[\s>])/gi, "");
    if (/\bpreload\s*=/i.test(out)) out = out.replace(/\bpreload\s*=\s*["'][^"']*["']/i, 'preload="metadata"');
    else out = out.replace(/^<video\b/i, '<video preload="metadata"');
    // Scene videos never own the audio (the speaker/voiceover track does) and
    // an UNMUTED video inside the preview iframe is refused play() by the
    // autoplay policy -- user activation on the parent page does not extend
    // into the frame. Force muted + playsinline so playback always starts.
    if (!/\bmuted\b/i.test(out)) out = out.replace(/^<video\b/i, "<video muted");
    if (!/\bplaysinline\b/i.test(out)) out = out.replace(/^<video\b/i, "<video playsinline");
    return out;
  });
}


/**
 * Generate the runtime JS that applies a scene's camera_moves: wraps the
 * container's content in a transform rig and adds tweens to the scene
 * timeline. Pure data -> deterministic GSAP; fixed center origin with
 * computed translate (origin jumps mid-tween cause visible pops).
 * The focal-point math: with origin at center, scaling by s maps a point at
 * offset d from center to d*s; translating by (0.5 - p) * size * s brings
 * point p to frame center.
 */
/**
 * Stamp each edited media element with its source-map as a data-mp-edl
 * attribute, resolved at runtime with the SAME target grammar as camera
 * rigs ("screencast" = largest non-speaker video; anything else = a CSS
 * selector, typically video[src*="file.mp4"]). Every consumer -- the
 * render/capture frame swappers and the Studio preview's sync loop --
 * reads the attribute, so target resolution happens exactly once.
 */
export function mediaEdlScript(
  mediaEdits: Record<string, import("./types.js").MediaEdit>,
  containerExpr: string,
): string {
  const editsJson = JSON.stringify(mediaEdits);
  return `
(function() {
  var edits = ${editsJson};
  var keys = Object.keys(edits || {});
  if (!keys.length) return;
  function largestVideo(root) {
    var best = null, bestA = 0;
    Array.prototype.slice.call(root.querySelectorAll('video')).forEach(function(v) {
      if (v.id === '__mp_speaker_base') return;
      if (/speaker/i.test(v.currentSrc || v.src || '')) return;
      var r = v.getBoundingClientRect();
      if (r.width * r.height > bestA) { bestA = r.width * r.height; best = v; }
    });
    return best;
  }
  var exact = keys.filter(function(k) { return k !== 'screencast'; });
  var tries = 0;
  (function tick() {
    // Keep retrying until every key found its element: this script can run
    // before the video tags are even parsed (single-scene documents inject
    // it early; the composite runs it at the end).
    var root = ${containerExpr};
    var missing = false;
    if (!root) {
      missing = true;
    } else {
      // File-specific selector keys stamp first and always win. The legacy
      // semantic 'screencast' key only fills a video no exact key claimed --
      // a stale 'screencast' entry must never shadow an edit saved for a
      // specific file (the lane shows one map, playback runs another).
      exact.forEach(function(k) {
        var edit = edits[k];
        if (!edit || !edit.segments || !edit.segments.length) return;
        var v = null;
        try { v = root.querySelector(k); } catch (e) {}
        if (v) v.setAttribute('data-mp-edl', JSON.stringify(edit.segments));
        else missing = true;
      });
      var legacy = edits['screencast'];
      if (legacy && legacy.segments && legacy.segments.length) {
        var lv = largestVideo(root);
        if (!lv) missing = true;
        else if (!lv.hasAttribute('data-mp-edl')) lv.setAttribute('data-mp-edl', JSON.stringify(legacy.segments));
      }
    }
    if (missing && tries++ < 300) requestAnimationFrame(tick);
    else if (missing) { try { console.warn('[edl] media-edit target(s) never matched an element:', keys.join(', ')); } catch (e2) {} }
  })();
})();
`;
}

/**
 * Elapsed-time clock for timelapse beats: while playback sits inside a tl
 * segment past the 8x sampling threshold, a small pill ("⏱ +2:47 · ⏩14×")
 * says how much real time is flying by -- the honest-storytelling half of
 * the timelapse effect. Driven by a zero-ease proxy tween ON THE SCENE
 * TIMELINE (not rAF wall-clock), so it renders identically under the
 * capture loop's .time(t) seeks and the Studio preview's playback.
 */
export function timelapseClockScript(
  mediaEdits: Record<string, import("./types.js").MediaEdit>,
  canvas: { width: number; height: number },
  containerExpr: string,
  timelineExpr: string,
  sceneDuration: number,
): string {
  const windows: { a: number; b: number; r: number }[] = [];
  for (const key of Object.keys(mediaEdits || {})) {
    const segs = (mediaEdits[key]?.segments || []) as any[];
    let acc = 0;
    for (const s of segs) {
      const holdS = typeof s.hold === "number" && s.hold > 0 ? s.hold : 0;
      let rate = Math.max(0.1, s.rate || 1);
      if (!s.tl) rate = Math.min(16, rate);
      const outDur = holdS || (s.src_end - s.src_start) / rate;
      if (s.tl && !holdS && rate > 8 && outDur > 0.2 &&
          !windows.some((w) => Math.abs(w.a - acc) < 0.2)) {
        windows.push({
          a: Math.round(acc * 1000) / 1000,
          b: Math.round((acc + outDur) * 1000) / 1000,
          r: Math.round(rate * 10) / 10,
        });
      }
      acc += outDur;
    }
  }
  if (!windows.length) return "";
  const fs = Math.max(14, Math.round(canvas.height * 0.024));
  const top = Math.round(canvas.height * 0.037);
  const right = Math.round(canvas.width * 0.03);
  return `
(function() {
  var W = ${JSON.stringify(windows)};
  var DUR = ${sceneDuration};
  var chip = null, lastTxt = '';
  function ensureChip(root) {
    if (chip && chip.parentNode) return chip;
    chip = document.createElement('div');
    chip.setAttribute('data-mp-tl-clock', '1');
    chip.style.cssText = 'position:absolute;top:${top}px;right:${right}px;z-index:9500;display:none;' +
      'background:rgba(15,23,42,0.78);color:#f8fafc;border:1px solid rgba(248,250,252,0.18);' +
      'border-radius:999px;padding:${Math.round(fs * 0.45)}px ${Math.round(fs * 0.85)}px;' +
      'font:600 ${fs}px/1.3 ui-monospace,"SF Mono",Menlo,Consolas,monospace;' +
      'font-variant-numeric:tabular-nums;letter-spacing:0.02em;pointer-events:none;' +
      '-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);';
    root.appendChild(chip);
    return chip;
  }
  var tries = 0;
  (function tick() {
    var root = ${containerExpr};
    var tl = ${timelineExpr};
    if (!root || !tl || !tl.to) {
      if (tries++ < 300) requestAnimationFrame(tick);
      return;
    }
    ensureChip(root);
    tl.to({ t: 0 }, { t: DUR, duration: DUR, ease: 'none',
      onUpdate: function() {
        var t = this.progress() * DUR;
        var w = null;
        for (var i = 0; i < W.length; i++) { if (t >= W[i].a && t < W[i].b) { w = W[i]; break; } }
        if (!w) { if (chip.style.display !== 'none') chip.style.display = 'none'; return; }
        // Elapsed SOURCE time, quantized to the same 0.45s flipbook step the
        // playback samples on -- the clock ticks exactly when the frame does.
        var elapsed = Math.floor((t - w.a) / 0.45) * 0.45 * w.r;
        var m = Math.floor(elapsed / 60), s = Math.floor(elapsed - m * 60);
        var txt = '\\u23F1 +' + m + ':' + (s < 10 ? '0' : '') + s + ' \\u00B7 \\u23E9' +
          (w.r === Math.round(w.r) ? Math.round(w.r) : w.r) + '\\u00D7';
        if (txt !== lastTxt) { chip.textContent = txt; lastTxt = txt; }
        if (chip.style.display === 'none') chip.style.display = 'block';
      } }, 0);
  })();
})();
`;
}

/**
 * The PHYSICS CONTRACT, applied to the finished master timeline.
 *
 * SPEC-creative-axes rule 2 says every value on a creative axis has to be
 * backed by machinery. `visual_system.motion: cutout-physics` was prose in a
 * prompt; this is the machinery. It runs LAST -- after every component
 * timeline is wired and the orphans are folded in -- so it covers library
 * components, templates and codegen scenes alike without any of them opting
 * in, and without any of them able to opt out.
 *
 * cutout-physics steps and boils; calm takes the overshoot out of every ease
 * (settle, never bounce); hand-drawn cuts every fade, steps on twos and
 * nothing else. `punchy` is the house default and emits nothing.
 */
export function motionPhysicsScript(
  motion: string | undefined,
  sceneDuration: number,
  /** The timeline to apply it to: "master" in a single scene, "sceneTl" in the composite. */
  tl = "master",
  /** A JS expression for the element to search: the document, or one scene of the composite. */
  root = "document",
): string {
  if (motion === "calm") return `
  // ── physics contract: calm (shared/motion-physics.js) ──
  // Settle, never bounce: back / elastic / bounce eases become power eases.
  try { if (typeof mpCalmEases === 'function') mpCalmEases(${tl}); }
  catch (e) { console.warn('calm not applied: ' + e.message); }
`;
  if (motion === "hand-drawn") return `
  // ── physics contract: hand-drawn (shared/motion-physics.js) ──
  // Cut, don't fade; everything on twos.
  try { if (typeof mpHandDrawn === 'function') mpHandDrawn(${tl}); }
  catch (e) { console.warn('hand-drawn not applied: ' + e.message); }
`;
  if (motion !== "cutout-physics") return "";
  return `
  // ── physics contract: cutout-physics (shared/motion-physics.js) ──
  // Elements step at 12fps like stop-motion; the camera stays smooth.
  // Inked elements boil on the same grid. The backdrop does neither: the
  // paper is the one thing in a print film that holds perfectly still.
  try {
    if (typeof mpStepQuantize === 'function') mpStepQuantize(${tl});
    if (typeof mpInkBoil === 'function') {
      var __inked = Array.prototype.slice.call(
        (${root}).querySelectorAll('.mp-component[data-cid]:not([data-mp-backdrop])'))
        .filter(function (el) { return !el.querySelector('video'); });
      mpInkBoil(${tl}, __inked, { duration: ${sceneDuration}, seed: 11 });
    }
  } catch (e) { console.warn('cutout-physics not applied: ' + e.message); }
`;
}

/**
 * Stage-level wrapper choreography: pose (standing 3D tilt), enter, and exit
 * on .mp-component wrappers. This is the L4 lane from
 * SPEC-motion-architecture -- the stage places and moves component WRAPPERS;
 * it never reaches inside a component's DOM. Emitted into the master-timeline
 * IIFE right after the component timelines are wired, so entrances/exits are
 * captured deterministically like everything else.
 */
export function wrapperChoreoScript(
  components: import("./types.js").SceneComponent[],
  sceneDuration: number,
  /** Composite namespaces wrapper ids ("sceneId__compId"); pass the prefix. */
  cidPrefix = "",
  /** The frame, for framing a cutaway on its region. */
  canvasW = 1920,
  canvasH = 1080,
): string {
  // The cut windows of this scene's proof (creator-cut): a pinned lane
  // with data.cut_top drops to that band for each window and comes back.
  const animOf = (v: unknown): { effect?: string; at?: unknown } | null => typeof v === "string" ? { effect: v } : (v && typeof v === "object" ? (v as any) : null);
  const cuts = components
    .filter((c) => { const e = animOf(c.enter); return !!e && e.effect === "cut" && typeof e.at === "number" && isProofSurface(c.type); })
    .map((c) => { const x = animOf(c.exit); return { at: Number((animOf(c.enter) as any).at), until: x && x.effect === "cut" && typeof x.at === "number" ? Number(x.at) : null }; });
  const moves = components
    .filter((c) => c.pose || c.enter || c.exit || (c as any).data?.cut_top != null || (c as any).frame_anchor || isScatterLane(c))
    .map((c) => ({
      cid: `${cidPrefix}${c.id}`,
      // A pinned component's place is its screen; a tilt would tip the frame.
      pose: readPin((c as any).pin) ? null : (c.pose || null),
      enter: c.enter || null,
      exit: c.exit || null,
      frame: (c as any).frame_anchor || null,
      split: isSplitWrapper(c),
      cutTop: (c as any).data?.cut_top != null ? Number((c as any).data.cut_top) : null,
      scatter: isScatterLane(c),
      top0: c.position && (c.position as any).y !== undefined ? String((c.position as any).y) : null,
      height0: c.position && (c.position as any).height !== undefined ? String((c.position as any).height) : null,
      // The morph's source, resolved here against the cast (ids, types,
      // "id.anchor"); srcExit: the author gave the source its own exit, so
      // the morph leaves the source's wrapper alone.
      morph: (() => {
        const e = animOf(c.enter) as any;
        if (!e || e.effect !== "morph") return null;
        const r = resolveMorphSource(e.from, c.id, components);
        if (!r) return null;
        const src = components.find((k) => k.id === r.src);
        return { src: `${cidPrefix}${r.src}`, anchor: r.anchor, srcExit: !!(src && src.exit) };
      })(),
    }));
  if (!moves.length) return "";
  return `
  // ── Stage wrapper choreography (pose / enter / exit) ──
  (function() {
    var CHOREO = ${JSON.stringify(moves)};
    var CUTS = ${JSON.stringify(cuts)};
    var DUR = ${sceneDuration};
    var CW = ${canvasW}, CH = ${canvasH};
    // FRAME A CUTAWAY ON ITS REGION (SPEC-creator-cut.md). A cut-in wrapper
    // with a frame anchor is scaled and shifted so the region it performs
    // in fills the width, the way the reference films crop a desktop screen
    // to the part being talked about (a desktop mock at full frame on a
    // phone fills the top quarter and leaves the rest empty -- measured).
    // Computed at the cut's FIRST RENDER, not at mount: the region may be a
    // pane the mock's own script only switches to later (measured: the
    // tasks tab was 0x0 at t=0). Layout boxes, not client rects -- the
    // camera rig may be mid-zoom at that moment. The camera's anchored zoom
    // cannot do this: it fits a region, never crops one. Clamped so the
    // wrapper always covers the frame.
    function layoutBox(node, upTo) {
      var x = 0, y = 0, n = node;
      while (n && n !== upTo) { x += n.offsetLeft || 0; y += n.offsetTop || 0; n = n.offsetParent; }
      return { x: x, y: y, w: node.offsetWidth || 0, h: node.offsetHeight || 0 };
    }
    function frameOf(el, name) {
      var a = null;
      try { a = el.querySelector('[data-anchor="' + name + '"]'); } catch (e) {}
      var W = el.offsetWidth || CW, H = el.offsetHeight || CH;
      if (!a || !a.offsetWidth || !a.offsetHeight) return { scale: 1, x: 0, y: 0 };
      var r = layoutBox(a, el);
      // About one and a half columns' worth (Marc, on 2.2: "too big for the
      // vertical screen"): the text reads on a phone and more of the screen
      // shows. A region that then still overflows is shown from its LEFT
      // edge and its TOP (where a screen's content starts -- measured:
      // centring cropped the task names off the left); one that fits is
      // centred, high. All of it in the WRAPPER's own box (W x H): a
      // full-frame cutaway and a surface that owns a band of a tall frame
      // frame the same way, and the scaled wrapper always still covers the
      // box it was given.
      var sc = Math.max(1.2, Math.min(2.2, (W * 0.94 / r.w) * 1.5));
      // A SHORT wrapper (the split's band, under 60% of the frame) fills its
      // HEIGHT with the region, cropped from the left like the reference
      // films crop a desktop screen (measured: three rows of a list at the
      // top of the band and the rest white).
      if (H < CH * 0.6) sc = Math.max(sc, Math.min(3.2, (H * 0.88) / r.h));
      var pad = 24;
      var tx = r.w * sc <= W ? W / 2 - (r.x + r.w / 2) * sc : pad - r.x * sc;
      var ty = r.h * sc <= H * 0.8 ? H * 0.4 - (r.y + r.h / 2) * sc : H * 0.08 - r.y * sc;
      tx = Math.max(W - W * sc, Math.min(0, tx));
      ty = Math.max(H - H * sc, Math.min(0, ty));
      return { scale: sc, x: tx, y: ty };
    }
    // ── THE MORPH (SPEC-metamorph.md): one component born from another's box ──
    // enter {effect:'morph', from:'A' | 'A.anchor'}: the wrapper starts ON the
    // source's box and travels to its own (FLIP: translate + non-uniform scale
    // from the top-left corner), while the source fades out in place. Scaled
    // content smears, so nothing of the target shows while the box is far
    // from home: a SKIN -- a plain surface in the source's colour and corner
    // radius, a sibling of the wrapper riding the same transform -- carries
    // the first half, and the target's content (the wrapper's own opacity)
    // dissolves in over the second half as the skin dissolves out.
    //
    // Boxes are LAYOUT boxes in page coordinates (offsets, not client rects):
    // the camera rig and the ambient push transform both wrappers alike, and
    // measuring through them would bake the push into the FLIP. An anchor's
    // box inside the source comes from client rects RELATIVE to the source
    // wrapper, divided back by the wrapper's own client/layout ratio, so the
    // fit box's scale and the component's own transforms count and the
    // camera cancels out. Measured at the morph's first render (function
    // values), like the camera's anchored moves: the part is where it is at
    // that moment, not where it was when the timeline was built.
    function pageBox(node) {
      var x = 0, y = 0, n = node;
      while (n) { x += n.offsetLeft || 0; y += n.offsetTop || 0; n = n.offsetParent; }
      return { x: x, y: y, w: node.offsetWidth || 0, h: node.offsetHeight || 0 };
    }
    function alphaOf(col) {
      var m = /rgba?\\(([^)]+)\\)/.exec(col || '');
      if (!m) return 0;
      var p = m[1].split(/[ ,\\/]+/).filter(Boolean);
      return p.length > 3 ? parseFloat(p[3]) : 1;
    }
    // The visible surface of a box: the node itself or the first descendant
    // (breadth-first, a few levels) with an opaque-ish fill that covers most
    // of it. Its colour dresses the skin; its corner radius (in box units)
    // is the skin's starting radius. A surface much smaller than the box
    // (a small card centred in a big slot) would lie about the shape: none.
    function surfaceOf(node, bw, bh) {
      var nr = node.getBoundingClientRect();
      if (!nr.width || !nr.height) return null;
      var queue = [{ n: node, d: 0 }], seen = 0;
      while (queue.length && seen < 80) {
        var q = queue.shift(); seen++;
        var cs = getComputedStyle(q.n);
        if (alphaOf(cs.backgroundColor) > 0.5) {
          var r = q.n.getBoundingClientRect();
          if (r.width >= nr.width * 0.85 && r.height >= nr.height * 0.85) {
            var kx = bw / nr.width, ky = bh / nr.height;
            var lw = q.n.offsetWidth || r.width, lh = q.n.offsetHeight || r.height;
            var raw = cs.borderTopLeftRadius || '0px';
            var rx = parseFloat(raw) || 0, ry = rx;
            if (/%/.test(raw)) { rx = rx / 100 * lw; ry = ry / 100 * lh; }
            // Local px -> client px -> box units.
            return { bg: cs.backgroundColor, rx: rx * (r.width / lw) * kx, ry: ry * (r.height / lh) * ky };
          }
        }
        if (q.d < 4) for (var i = 0; i < q.n.children.length; i++) queue.push({ n: q.n.children[i], d: q.d + 1 });
      }
      return null;
    }
    function morphSource(srcEl, anchor) {
      var sb = pageBox(srcEl);
      var part = null;
      if (anchor) {
        try { part = srcEl.querySelector('[data-anchor="' + anchor + '"]'); } catch (e) {}
      }
      if (part) {
        var wr = srcEl.getBoundingClientRect(), ar = part.getBoundingClientRect();
        var kx = wr.width / (sb.w || 1), ky = wr.height / (sb.h || 1);
        if (kx > 0 && ky > 0 && ar.width > 0 && ar.height > 0) {
          var b = { x: sb.x + (ar.left - wr.left) / kx, y: sb.y + (ar.top - wr.top) / ky, w: ar.width / kx, h: ar.height / ky };
          return { box: b, surf: surfaceOf(part, b.w, b.h) };
        }
      }
      return { box: sb, surf: surfaceOf(srcEl, sb.w, sb.h) };
    }
    function morphIn(el, srcEl, c) {
      var m = c.morph;
      var at = +c.enter.at || 0;
      var D = c.enter.duration > 0 ? +c.enter.duration : 0.8;
      var E = c.enter.ease || 'power3.inOut';
      var H = D / 2;
      var part = null;
      if (m.anchor) {
        try { part = srcEl.querySelector('[data-anchor="' + m.anchor + '"]'); } catch (e) {}
        if (!part) console.warn('[morph] ' + c.cid + ': no anchor "' + m.anchor + '" in ' + m.src + ' -- morphing from its whole box');
      }
      // The skin: a sibling in the wrapper's slot and stacking order, so the
      // one camera carries it; built now, dressed at the first render.
      var skin = document.createElement('div');
      skin.className = 'mp-morph-skin';
      skin.setAttribute('data-morph-for', c.cid);
      skin.style.cssText = 'position:absolute;pointer-events:none;box-sizing:border-box;visibility:hidden;opacity:0;' +
        'left:' + el.offsetLeft + 'px;top:' + el.offsetTop + 'px;width:' + el.offsetWidth + 'px;height:' + el.offsetHeight + 'px;' +
        'z-index:' + (getComputedStyle(el).zIndex || 0) + ';' +
        'border-radius:calc(var(--mp-mrx, 0) * 1px) / calc(var(--mp-mry, 0) * 1px);';
      el.parentNode.insertBefore(skin, el.nextSibling);
      var geo = null;
      function G() {
        if (geo) return geo;
        var t = pageBox(el), s = morphSource(srcEl, part ? m.anchor : null);
        var sx = t.w ? s.box.w / t.w : 1, sy = t.h ? s.box.h / t.h : 1;
        if (!(sx > 0) || !(sy > 0)) { sx = 1; sy = 1; }
        var ts = surfaceOf(el, t.w, t.h);
        var surf = s.surf || ts;
        geo = { x: s.box.x - t.x, y: s.box.y - t.y, sx: sx, sy: sy,
          bg: surf ? surf.bg : 'rgba(0,0,0,0)',
          // The skin is scaled with the box: divide the source's radius by
          // the scale so it READS as the source's corner at the start.
          rx0: s.surf ? s.surf.rx / sx : 0, ry0: s.surf ? s.surf.ry / sy : 0,
          rx1: ts ? ts.rx : 0, ry1: ts ? ts.ry : 0 };
        try { el.setAttribute('data-mp-morph', m.src + (part ? '.' + m.anchor : '')); } catch (e) {}
        return geo;
      }
      // Hidden until the box is nearly home, then the content resolves.
      master.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: H, ease: 'power1.out', immediateRender: true }, at + H);
      // The box travels: target and skin share one FLIP, measured once.
      master.fromTo([el, skin],
        { transformOrigin: '0 0', x: function() { return G().x; }, y: function() { return G().y; },
          scaleX: function() { return G().sx; }, scaleY: function() { return G().sy; } },
        { transformOrigin: '0 0', x: 0, y: 0, scaleX: 1, scaleY: 1, duration: D, ease: E, immediateRender: false }, at);
      // Home: a later exit (pop) scales about the centre like every other.
      master.set(el, { transformOrigin: '50% 50%' }, at + D);
      master.fromTo(skin,
        { backgroundColor: function() { return G().bg; }, '--mp-mrx': function() { return G().rx0; }, '--mp-mry': function() { return G().ry0; } },
        { backgroundColor: function() { return G().bg; }, '--mp-mrx': function() { return G().rx1; }, '--mp-mry': function() { return G().ry1; },
          duration: D, ease: E, immediateRender: false }, at);
      master.fromTo(skin, { autoAlpha: 0 }, { autoAlpha: 1, duration: D * 0.4, ease: 'power1.out', immediateRender: true }, at);
      // Out early in the half: over a target with no surface of its own
      // (type on the ground) a lingering skin reads as a grey veil.
      master.fromTo(skin, { autoAlpha: 1 }, { autoAlpha: 0, duration: H, ease: 'power1.out', immediateRender: false }, at + H);
      // The source hands itself over: its part (an anchor) or its wrapper
      // crossfades out over the first half and stays gone -- unless the
      // author gave the source an exit of its own, which wins.
      if (part) master.to(part, { autoAlpha: 0, duration: H, ease: 'power1.in' }, at);
      else if (!m.srcExit) master.to(srcEl, { autoAlpha: 0, duration: H, ease: 'power1.in' }, at);
    }
    var OFF = { 'slide-left': { x: '-115%' }, 'slide-right': { x: '115%' },
                'slide-up': { y: '-115%' }, 'slide-down': { y: '115%' },
                'rise': { y: 60, autoAlpha: 0 }, 'pop': { scale: 0.72, autoAlpha: 0 },
                'fade': { autoAlpha: 0 },
                // COLLAPSE / EXPAND (relay, Marc Oct 8: "have that component
                // collapse to zero and then have it open back up into Scott
                // and Max"): the whole piece folds to nothing about its centre,
                // or opens out of nothing. One pose, both names.
                'collapse': { scale: 0, autoAlpha: 0 }, 'expand': { scale: 0, autoAlpha: 0 },
                // A HARD cut (SPEC-creator-cut.md): the same pose as a fade,
                // played in under one frame -- the wrapper is simply there,
                // then simply gone. A set() would render on creation.
                'cut': { autoAlpha: 0 } };
    var CUT = 0.02;
    // A TRAVERSAL is an enter and an exit that CONTINUE each other: arriving
    // from the left and leaving to the right is one crossing described in two
    // halves, and playing it as enter -> park -> exit inserts a dead middle
    // that nothing in the reference film has. Jake Moran's rule for "Behind
    // the Craft" is that nothing ever comes to a stop -- a scene ends while
    // its contents are still travelling and the next opens already in flight.
    // That stop is what makes our version read as an object that slid in
    // rather than a camera that arrived: motion which halts belongs to the
    // thing, motion which only re-frames belongs to the viewer.
    //
    // So when the two ends oppose, the subject CROSSES the frame in one move:
    // a quick approach, a long slow pass through the middle where the beat is
    // performed and read, a quick departure. That is a camera panning past a
    // subject, and it is the same data -- no new field, no new concept.
    var OPPOSITE = { 'slide-left': 'slide-right', 'slide-right': 'slide-left',
                     'slide-up': 'slide-down', 'slide-down': 'slide-up' };
    CHOREO.forEach(function(c) {
      var el = document.querySelector('.mp-component[data-cid="' + c.cid + '"]');
      if (!el) return;
      // The pinned lane over a cutaway: down to the chest band for the
      // window, back where it was when the person returns.
      if (c.cutTop != null && c.top0 != null && CUTS.length) {
        // The chest band is 12% tall; a lane that came from a taller band
        // keeps its own height back where it was.
        CUTS.forEach(function(w) {
          master.set(el, { top: c.cutTop + '%', height: '12%' }, w.at);
          if (w.until != null) master.set(el, { top: c.top0, height: c.height0 || '12%' }, w.until);
        });
      }
      // A SCATTER lane over a cutaway (the Air cut): its words leave their
      // spots and the running phrase sits in the bottom band for the
      // window. The lane's own CSS reads --mp-cut; nothing moves here.
      if (c.scatter && CUTS.length) {
        CUTS.forEach(function(w) {
          master.set(el, { '--mp-cut': 1 }, w.at);
          if (w.until != null) master.set(el, { '--mp-cut': 0 }, w.until);
        });
      }
      // A framed surface with no cut (a desktop mock owning a band of a
      // tall frame): framed from its first frame, once its layout exists.
      if (c.frame && !c.enter) {
        var fr0 = (function(node, name) { return function() { return frameOf(node, name); }; })(el, c.frame);
        master.to(el, { transformOrigin: '0 0',
          scale: function() { return fr0().scale; }, x: function() { return fr0().x; }, y: function() { return fr0().y; },
          duration: 0.001, ease: 'none', immediateRender: false,
          onStart: function() { try { el.setAttribute('data-mp-framed', fr0().scale.toFixed(2)); } catch (e) {} } }, 0.01);
      }
      if (c.pose) {
        gsap.set(el, {
          rotationY: c.pose.rotate_y || 0,
          rotationX: c.pose.rotate_x || 0,
          transformPerspective: 1100,
        });
        // THE ARRIVAL (pose.from): the object comes in tilted and eases to
        // its standing pose -- the naano landing page settling flat -- on
        // the wrapper, so any component can do it. With a floor, a soft
        // shadow under it tightens as it lands, which is what reads as an
        // object over a surface rather than a rotated rectangle.
        if (c.pose.from && typeof c.pose.from === 'object') {
          var pf = c.pose.from;
          var pAt = typeof c.pose.at === 'number' ? c.pose.at : ((c.enter && typeof c.enter.at === 'number') ? c.enter.at : 0);
          var pDur = typeof c.pose.duration === 'number' && c.pose.duration > 0 ? c.pose.duration : 1.2;
          var pEase = c.pose.ease || 'power3.out';
          master.fromTo(el,
            { rotationY: pf.rotate_y !== undefined ? pf.rotate_y : (c.pose.rotate_y || 0),
              rotationX: pf.rotate_x !== undefined ? pf.rotate_x : (c.pose.rotate_x || 0),
              scale: pf.scale !== undefined ? pf.scale : 1, transformPerspective: 1100 },
            { rotationY: c.pose.rotate_y || 0, rotationX: c.pose.rotate_x || 0, scale: 1, duration: pDur, ease: pEase, immediateRender: true },
            pAt);
          if (c.pose.floor !== false) {
            master.fromTo(el,
              { filter: 'drop-shadow(0 60px 50px rgba(10, 10, 30, 0.34))' },
              { filter: 'drop-shadow(0 22px 28px rgba(10, 10, 30, 0.2))', duration: pDur, ease: pEase, immediateRender: true },
              pAt);
          }
        }
      }
      var traverses = c.enter && c.exit && OPPOSITE[c.enter.effect] === c.exit.effect;
      if (traverses) {
        var axis = (c.enter.effect === 'slide-up' || c.enter.effect === 'slide-down') ? 'y' : 'x';
        var fromV = parseFloat(OFF[c.enter.effect][axis]);
        var toV = parseFloat(OFF[c.exit.effect][axis]);
        // The pass stays NEAR centre rather than sitting on it: a few percent
        // of continuous drift is what keeps the subject alive without walking
        // it out of the composition.
        var d0 = (fromV < 0 ? -1 : 1) * 5, d1 = -d0;
        // Fixed approach/departure rather than a fraction of the scene, so a
        // long beat spends its extra time DRIFTING (the part that reads) and
        // the frame is never sparse for more than ~0.8s at either end.
        var pIn = Math.min(0.8, DUR * 0.2), pOut = Math.min(0.8, DUR * 0.2);
        var pMid = Math.max(0.1, DUR - pIn - pOut);
        var mk = function(v, dur, ease) {
          var o = { duration: dur, ease: ease, autoAlpha: 1 }; o[axis] = v + '%'; return o;
        };
        var start = { autoAlpha: 1 }; start[axis] = fromV + '%';
        master.fromTo(el, start, Object.assign(mk(d0, pIn, 'power2.out'),
          { immediateRender: true }), 0)
          .to(el, mk(d1, pMid, 'none'), pIn)
          .to(el, mk(toV, pOut, 'power2.in'), pIn + pMid);
      }
      // A morph whose source is on the page runs its own entrance; one whose
      // source is missing says so once and falls through to a fade (OFF has
      // no 'morph' pose).
      var morphed = false;
      if (c.enter && c.enter.effect === 'morph') {
        var mSrc = c.morph ? document.querySelector('.mp-component[data-cid="' + c.morph.src + '"]') : null;
        if (mSrc && mSrc !== el && el.offsetWidth && el.offsetHeight) { morphIn(el, mSrc, c); morphed = true; }
        else console.warn('[morph] ' + c.cid + ': source "' + (c.enter.from || '') + '" is not in this scene -- fading in instead');
      }
      if (c.enter && !traverses && !morphed) {
        var eCut = c.enter.effect === 'cut';
        var eFrom = OFF[c.enter.effect] || OFF['fade'];
        var eAt = c.enter.at || 0;
        var eDur = eCut ? CUT : (c.enter.duration || 0.8);
        if (eCut && c.split) {
          // THE SPLIT ARRIVES: the band slides down from above the frame on
          // the same half second the rig slides the person under it, and
          // lands on its framing (function values, first render at the cut).
          var frS = (function(node, name) { return function() { return name ? frameOf(node, name) : { scale: 1, x: 0, y: 0 }; }; })(el, c.frame);
          master.fromTo(el, { yPercent: -115, autoAlpha: 1 },
            { yPercent: 0, transformOrigin: '0 0', x: function() { return frS().x; }, y: function() { return frS().y; }, scale: function() { return frS().scale; },
              autoAlpha: 1, duration: 0.55, ease: 'power3.out', immediateRender: true,
              onStart: function() { try { el.setAttribute('data-mp-framed', frS().scale.toFixed(2)); } catch (e) {} } }, eAt);
        } else if (eCut && c.frame) {
          // The cut only shows the wrapper; the framing tween (function
          // values, first render at the cut) places it.
          master.fromTo(el, eFrom, { autoAlpha: 1, duration: eDur, ease: 'none', immediateRender: true }, eAt);
          var fr = (function(node, name) { return function() { return frameOf(node, name); }; })(el, c.frame);
          master.to(el, { transformOrigin: '0 0',
            scale: function() { return fr().scale; }, x: function() { return fr().x; }, y: function() { return fr().y; },
            duration: 0.001, ease: 'none', immediateRender: false,
            onStart: function() { try { el.setAttribute('data-mp-framed', fr().scale.toFixed(2)); } catch (e) {} } }, eAt);
        } else if (c.frame) {
          // A framed surface's entrance lands ON its framing, not on the
          // unframed pose (measured: a rise entrance tweened the framed
          // Slack window back to scale 1 half a second in).
          var frE = (function(node, name) { return function() { return frameOf(node, name); }; })(el, c.frame);
          master.fromTo(el, eFrom,
            { transformOrigin: '0 0', x: function() { return frE().x; }, y: function() { return frE().y; }, scale: function() { return frE().scale; },
              autoAlpha: 1, duration: eDur, ease: eCut ? 'none' : (c.enter.ease || 'power3.out'), immediateRender: true,
              onStart: function() { try { el.setAttribute('data-mp-framed', frE().scale.toFixed(2)); } catch (e) {} } }, eAt);
        } else {
          master.fromTo(el, eFrom,
            { x: 0, y: 0, scale: 1, autoAlpha: 1, duration: eDur,
              ease: eCut ? 'none' : (c.enter.ease || 'power3.out'), immediateRender: true }, eAt);
        }
      }
      if (c.exit && !traverses) {
        var xCut = c.exit.effect === 'cut';
        var xTo = OFF[c.exit.effect] || OFF['fade'];
        var xDur = xCut ? CUT : (c.exit.duration || 0.8);
        var xAt = c.exit.at != null ? c.exit.at : Math.max(0, DUR - xDur - 0.1);
        if (xCut && c.split) {
          // THE SPLIT LEAVES: the band lifts out the way it came while the
          // rig brings the person back up.
          master.to(el, { yPercent: -115, duration: 0.45, ease: 'power3.in' }, xAt);
        } else {
          master.to(el, Object.assign({ duration: xDur, ease: xCut ? 'none' : (c.exit.ease || 'power3.in') }, xTo), xAt);
        }
      }
    });
  })();
`;
}

/**
 * How much a backdrop must be oversized to ride INSIDE the camera rig without
 * its edge ever entering the frame. Focal math (see cameraMovesScript): at
 * scale s focused on point p, the rig translates by (0.5 - p) * size * s, so
 * a child spanning (1+2o) * size * s centered keeps the frame covered iff
 * o >= ((1 + 2|0.5 - p|s) / s - 1) / 2. Pans hold the previously-set zoom,
 * so the running scale is tracked move to move. Returns null when the moves
 * demand more than the cap -- the caller then leaves the backdrop parked
 * outside the rig exactly as before.
 */
export function backdropOverscan(moves: import("./types.js").CameraMove[]): number | null {
  let need = 0;
  let held = 1;
  let rotated = false;
  for (const m of moves) {
    if (m.type === "reset") { held = 1; continue; }
    if (m.type === "zoom" || m.type === "slide") held = Math.max(1, Number(m.scale) || 1);
    if (m.type === "rotate" || m.angle) rotated = true;
    const s = held;
    for (const p of [Number(m.x), Number(m.y)]) {
      if (!isFinite(p)) continue;
      const off = Math.abs(0.5 - p / 100);
      const o = ((1 + 2 * off * s) / s - 1) / 2;
      if (o > need) need = o;
    }
  }
  if (rotated) need += 0.25; // corner excursion bound
  const withMargin = Math.ceil((need + 0.05) * 20) / 20;
  return withMargin > 1.2 ? null : withMargin;
}

export function cameraMovesScript(
  moves: import("./types.js").CameraMove[],
  canvas: { width: number; height: number },
  containerExpr: string,
  timelineExpr: string,
): string {
  const movesJson = JSON.stringify(moves);
  const overscan = backdropOverscan(moves);
  return `
(function() {
  var moves = ${movesJson};
  if (!moves.length) return;
  var CW = ${canvas.width}, CH = ${canvas.height};
  // THE WORLD TRAVELS WITH THE CAMERA -- and mostly already did, by accident
  // of DOM shape. In the single-scene document the components sit inside
  // .mp-camera, which the rig adopts WHOLE, backdrop included: renders have
  // been moving the paper all along, with two defects. (1) No overscan, so a
  // pan/zoom-out can slide the sheet's edge into frame -- masked because the
  // exposed canvas is the same color as the paper, so the tooth just silently
  // stops. (2) The composite document (Studio preview) lays wrappers flat and
  // its rig deliberately PARKS backdrops outside, so Studio showed a still
  // sheet while the render moved it -- the preview lied about the one thing
  // that makes a move read as camera ("you can even see the paper moving" --
  // the reference film, and the whole point).
  //
  // Fix for both: a TRAVEL-SAFE surface rides the rig wherever it is, sized
  // up by OVERSCAN (precomputed from these moves; null = moves wider than
  // the cap) so its edge never enters frame. Non-travel-safe backdrops keep
  // their current behaviour on each path.
  var OVERSCAN = ${overscan === null ? "null" : overscan};
  var TRAVEL_SAFE = { 'paper-ground': 1, 'sky-backdrop': 1, 'cream-ground': 1 };
  function stretchWorld(cam) {
    if (OVERSCAN === null) return;
    Array.prototype.slice.call(cam.querySelectorAll('[data-mp-backdrop]')).forEach(function (bd) {
      var ct = bd.getAttribute('data-ctype') || '';
      if (!TRAVEL_SAFE[ct]) return;
      var pct = (OVERSCAN * 100).toFixed(1);
      var span = ((1 + 2 * OVERSCAN) * 100).toFixed(1);
      bd.style.left = '-' + pct + '%'; bd.style.top = '-' + pct + '%';
      bd.style.width = span + '%'; bd.style.height = span + '%';
    });
  }
  var riggedMedia = [];
  function buildRig(root, target) {
    // Returns { el, box() } or null. box() is the clipping container's rect --
    // the coordinate space the focal point is expressed in.
    if (!target) {
      var cam = document.createElement('div');
      cam.className = '__mp_camera_rig';
      // z-index 2: will-change makes the rig a stacking context (unit z 0/auto),
      // so backdrops left OUTSIDE the rig (z 1) would paint OVER the whole rig.
      // Bit the Studio composite: every camera_moves scene showed backdrop only.
      cam.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;will-change:transform;transform-origin:50% 50%;z-index:2;';
      // Pinned to the frame (the caption lane): hoisted to the root first,
      // because the components live inside a full-frame container
      // (.mp-camera) that rides the rig whole -- then parked outside, above
      // the rig by its own z-index, so a punch-in never moves the words.
      // The hoisted component keeps its box: it lands in a plain layer laid
      // over the container it left (.mp-camera's overscan inset), so a
      // pinned graphic sits exactly where it sits on a scene with no moves.
      // No z-index on the layer: its children still stack against the rig.
      try {
        var pinLayers = [];
        Array.prototype.slice.call(root.querySelectorAll('[data-mp-fixed]')).forEach(function(f) {
          var from = f.parentNode;
          if (from === root) return;
          var layer = null;
          for (var i = 0; i < pinLayers.length; i++) if (pinLayers[i].from === from) layer = pinLayers[i].el;
          if (!layer) {
            var l = 0, t = 0, n = from;
            while (n && n !== root && n.nodeType === 1) { l += n.offsetLeft || 0; t += n.offsetTop || 0; n = n.offsetParent; }
            layer = document.createElement('div');
            layer.className = '__mp_frame_pin';
            layer.style.cssText = 'position:absolute;left:' + l + 'px;top:' + t + 'px;width:' + from.offsetWidth + 'px;height:' + from.offsetHeight + 'px;pointer-events:none;';
            root.appendChild(layer);
            pinLayers.push({ from: from, el: layer });
          }
          layer.appendChild(f);
        });
      } catch (eFix) {}
      // A backdrop ABOVE THE RIG'S z -- a timed plate over the speaker and
      // under the proof -- rides the rig too. Parked outside, its z is weighed
      // against the rig's 2, not the components', so a z-30 plate painted over
      // every component inside (Oct 6, Marc's churn film: Studio showed a
      // blank pale frame where the calendar and charts were; the render, with
      // the plate inside .mp-camera, was right).
      var zOf = function(el) { var z = parseInt((el.style && el.style.zIndex) || getComputedStyle(el).zIndex, 10); return isNaN(z) ? 0 : z; };
      Array.prototype.slice.call(root.childNodes).forEach(function(n) {
        if (n.nodeType === 1) {
          var t = n.tagName;
          if (t === 'SCRIPT' || t === 'STYLE') return;
          if (n.id === '__mp_speaker_base') return;
          if (n.hasAttribute && n.hasAttribute('data-mp-fixed')) return;
          if (n.className === '__mp_frame_pin') return;
          // Flat-laid backdrops (the composite path): a travel-safe surface
          // now rides the rig -- Studio finally previews the same moving
          // sheet the render produces. A plate above the rig's z rides it
          // (above). Everything else stays parked outside, as before.
          if (n.hasAttribute && n.hasAttribute('data-mp-backdrop')) {
            var ct = n.getAttribute('data-ctype') || '';
            if ((OVERSCAN !== null && TRAVEL_SAFE[ct]) || zOf(n) > 2) cam.appendChild(n);
            return;
          }
          if (n.querySelector && n.children.length === 1 && n.firstElementChild && n.firstElementChild.hasAttribute && n.firstElementChild.hasAttribute('data-mp-backdrop')) return;
        }
        cam.appendChild(n);
      });
      // Whichever path put a travel-safe backdrop inside (flat adoption
      // above, or riding along inside .mp-camera), give it the overscan its
      // moves demand so its edge never enters frame.
      stretchWorld(cam);
      root.appendChild(cam);
      return { el: cam, box: function() { return { width: CW, height: CH, left: 0, top: 0 }; } };
    }
    var media = null;
    if (target !== 'screencast') {
      // Element target: any selector, typically a src-filename match
      // ('video[src*="demo.mp4"]') stamped by Studio's "zoom inside".
      try { media = root.querySelector(target); } catch (e) { media = null; }
    }
    if (!media) {
      // 'screencast' semantic -- or a stale selector after a scene rewrite:
      // fall back to the largest video that is NOT the speaker. The PiP and
      // the live camera are excluded by src and by size.
      var best = 0;
      Array.prototype.slice.call(root.querySelectorAll('video')).forEach(function(v) {
        if (v.id === '__mp_speaker_base') return;
        if (/speaker/i.test(v.currentSrc || v.src || '')) return;
        var r = v.getBoundingClientRect();
        var area = r.width * r.height;
        if (area > best) { best = area; media = v; }
      });
    }
    if (!media) return null;
    if (!media.parentElement) return null;
    // One rig per media element, even if several target keys resolve to it
    // (e.g. legacy "screencast" plus an explicit selector) -- double-wrapping
    // would compose transforms.
    for (var ri = 0; ri < riggedMedia.length; ri++) {
      if (riggedMedia[ri].media === media) return riggedMedia[ri].rig;
    }
    // A video inside a screencast-frame viewport: the viewport IS the crop
    // window (overflow hidden, correct box, geometry managed by the
    // component). Rig ITS children instead of re-deriving the video's
    // geometry -- copying it breaks the overscan crop (measured: zoom-inside
    // shrank the footage to a thumbnail on frame-hosted screencasts).
    var scfHost = media.closest ? media.closest('.scf-viewport') : null;
    if (scfHost) {
      var wrapS = document.createElement('div');
      wrapS.className = '__mp_camera_rig __mp_camera_rig--content';
      wrapS.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;will-change:transform;transform-origin:50% 50%;';
      while (scfHost.firstChild) wrapS.appendChild(scfHost.firstChild);
      scfHost.appendChild(wrapS);
      var rigS = { el: wrapS, box: function() { return scfHost.getBoundingClientRect(); } };
      riggedMedia.push({ media: media, rig: rigS });
      return rigS;
    }
    // The clip box takes over the video's OWN layout slot (self-positioned
    // inline geometry copied verbatim; flow videos get pinned dimensions), so
    // flex/grid siblings -- side-by-side demos -- keep their positions. An
    // absolute-fill wrapper inside the PARENT (the old approach) ripped the
    // video out of flow and collapsed multi-video layouts.
    var mcs = getComputedStyle(media);
    var mr = media.getBoundingClientRect();
    var clip = document.createElement('div');
    clip.className = '__mp_camera_clip';
    if (media.style.position) {
      clip.style.cssText = media.style.cssText;
    } else {
      clip.style.position = 'relative';
      clip.style.width = mr.width + 'px';
      clip.style.height = mr.height + 'px';
      clip.style.flex = '0 0 auto';
      clip.style.margin = mcs.margin;
    }
    clip.style.overflow = 'hidden';
    if (mcs.borderRadius && mcs.borderRadius !== '0px') clip.style.borderRadius = mcs.borderRadius;
    var wrap = document.createElement('div');
    wrap.className = '__mp_camera_rig __mp_camera_rig--content';
    wrap.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;will-change:transform;transform-origin:50% 50%;';
    media.parentElement.insertBefore(clip, media);
    clip.appendChild(wrap);
    wrap.appendChild(media);
    media.style.position = 'absolute';
    media.style.left = '0';
    media.style.top = '0';
    media.style.right = '';
    media.style.bottom = '';
    media.style.width = '100%';
    media.style.height = '100%';
    media.style.margin = '0';
    var rig = { el: wrap, box: function() { return clip.getBoundingClientRect(); } };
    riggedMedia.push({ media: media, rig: rig });
    return rig;
  }
  function anchorBox(root, rigEl, spec) {
    // "componentId.anchorName" -> the [data-anchor] element inside that
    // component's wrapper (composite ids are namespaced "sceneId__compId",
    // so match by exact or "__<id>" suffix). Bare name searches the scene.
    var parts = String(spec).split('.');
    var name = parts.pop();
    var comp = parts.join('.');
    // Match by component id (exact or composite "__id" suffix), by component
    // TYPE (storyboards naturally write "slack-workspace.composer"), or fall
    // back to the bare anchor name anywhere in the scene.
    var sel = comp
      ? '.mp-component[data-cid="' + comp + '"] [data-anchor="' + name + '"], ' +
        '.mp-component[data-cid$="__' + comp + '"] [data-anchor="' + name + '"], ' +
        '[data-comp-type="' + comp + '"] [data-anchor="' + name + '"]'
      : '[data-anchor="' + name + '"]';
    var el = null;
    try { el = root.querySelector(sel); } catch (e) {}
    if (!el && comp) { try { el = root.querySelector('[data-anchor="' + name + '"]'); } catch (e1) {} }
    if (!el) { try { console.warn('[camera] anchor not found: ' + spec); } catch (e2) {} return null; }
    var r = el.getBoundingClientRect();
    var rr = root.getBoundingClientRect();
    if (!rr.width || !rr.height || !r.width) return null;
    var sx = CW / rr.width, sy = CH / rr.height;
    // Viewport px -> canvas px (the root may be display-scaled in Studio).
    var cx = (r.left + r.width / 2 - rr.left) * sx;
    var cy = (r.top + r.height / 2 - rr.top) * sy;
    var w = r.width * sx, h = r.height * sy;
    // Compensate the rig's CURRENT transform so chained moves measure true
    // scene coordinates, not the already-zoomed view. Translate+scale about
    // center is exact; rotation is not compensated -- reset before rotating.
    try {
      var gs = parseFloat(gsap.getProperty(rigEl, 'scaleX')) || 1;
      var gx = parseFloat(gsap.getProperty(rigEl, 'x')) || 0;
      var gy = parseFloat(gsap.getProperty(rigEl, 'y')) || 0;
      cx = (cx - CW / 2 - gx) / gs + CW / 2;
      cy = (cy - CH / 2 - gy) / gs + CH / 2;
      w = w / gs; h = h / gs;
    } catch (e3) {}
    return { cx: cx, cy: cy, w: w, h: h };
  }
  function apply() {
    var root = ${containerExpr};
    var tl = ${timelineExpr};
    if (!root || !tl || !tl.to) return false;
    var groups = {};
    moves.forEach(function(m) {
      // Anchored moves always ride the whole-scene camera rig.
      var k = m.anchor ? '' : (m.target || '');
      (groups[k] = groups[k] || []).push(m);
    });
    Object.keys(groups).forEach(function(k) {
      var rig = buildRig(root, k || null);
      if (!rig) return;
      var st = { scale: 1, x: 0, y: 0, rotation: 0 };
      groups[k].slice().sort(function(a, b) { return a.at - b.at; }).forEach(function(m) {
        if (m.anchor && !k) {
          // Anchored move: resolve at the tween's FIRST RENDER (function-based
          // values) so it frames the anchor where it actually is at that
          // moment -- mid-entrance, posed, drifting -- not where it was when
          // the timeline was built.
          var aDur = m.duration || 1;
          var aEase = m.ease || 'power2.inOut';
          var computeA = function() {
            var a = anchorBox(root, rig.el, m.anchor);
            if (!a) return { scale: 1, x: 0, y: 0 };
            var sc = m.scale;
            if (!sc) sc = Math.max(1.05, Math.min(5, Math.min(CW / (a.w * 1.5), CH / (a.h * 1.5))));
            // Never zoom an anchor past the frame's width: framing it can
            // only crop it (measured: a 1.4x zoom on quotient-chat's
            // full-width transcript cut every line off at the left edge).
            // A full-width anchor makes the zoom a no-op, not a crop.
            sc = Math.max(1, Math.min(sc, (CW * 0.96) / a.w));
            // Cover-clamp: the camera never frames outside the canvas. An
            // edge-hugging anchor (a sidebar, a top-aligned transcript) would
            // otherwise drag the rig past the frame, cropping content and
            // exposing the backdrop.
            var mx = (sc - 1) * CW / 2, my = (sc - 1) * CH / 2;
            return { scale: sc,
              x: Math.max(-mx, Math.min(mx, (0.5 - a.cx / CW) * CW * sc)),
              y: Math.max(-my, Math.min(my, (0.5 - a.cy / CH) * CH * sc)) };
          };
          if (m.type === 'reset') {
            tl.to(rig.el, { scale: 1, x: 0, y: 0, rotation: 0, duration: aDur, ease: aEase }, m.at);
            st = { scale: 1, x: 0, y: 0, rotation: 0 };
          } else {
            tl.to(rig.el, {
              scale: function() { return computeA().scale; },
              x: function() { return computeA().x; },
              y: function() { return computeA().y; },
              duration: aDur, ease: aEase,
            }, m.at);
            st = { scale: m.scale || 2, x: 0, y: 0, rotation: 0 };
            if (m['return']) {
              tl.to(rig.el, { scale: 1, x: 0, y: 0, rotation: 0, duration: aDur, ease: aEase }, m.at + aDur + (m.hold || 0));
              st = { scale: 1, x: 0, y: 0, rotation: 0 };
            }
          }
          return;
        }
        var b = rig.box();
        var W = b.width || CW, H = b.height || CH;
        // Focal point arrives as canvas %, convert to this rig's box %.
        var fx = ((m.x != null ? m.x : 50) / 100) * CW;
        var fy = ((m.y != null ? m.y : 50) / 100) * CH;
        var px = k ? Math.max(0, Math.min(1, (fx - b.left) / W)) : fx / CW;
        var py = k ? Math.max(0, Math.min(1, (fy - b.top) / H)) : fy / CH;
        if (m.type === 'pan') {
          // PEER-EFFECT pan: PURE TRANSLATION. Pan and zoom are independent
          // effects that may run at the same time without referencing each
          // other, so a pan resolves at its tween's FIRST RENDER, not when
          // the timeline is built: it slides the camera at whatever zoom it
          // holds at that moment and NEVER touches scale (a scale on the
          // move is ignored -- "pan also zooming" read as two effects
          // fighting). At 1x the cover-clamp pins motion to zero: a wide
          // camera has nowhere to pan, and that no-op is the honest answer
          // (Studio says so at drag time). The return restores the PRE-PAN
          // position -- never yanking a still-holding zoom's framing.
          var pDur = m.duration || 1;
          var pEase = m.ease || 'power2.inOut';
          var pPrior = null;
          var pTo = null;
          var computeP = function() {
            if (pTo) return pTo;
            var cs = 1, cx0 = 0, cy0 = 0;
            try {
              cs = parseFloat(gsap.getProperty(rig.el, 'scaleX')) || 1;
              cx0 = parseFloat(gsap.getProperty(rig.el, 'x')) || 0;
              cy0 = parseFloat(gsap.getProperty(rig.el, 'y')) || 0;
            } catch (eP) {}
            pPrior = { x: cx0, y: cy0 };
            var tx = (0.5 - px) * W * cs, ty = (0.5 - py) * H * cs;
            if (!k) {
              var mxP = (cs - 1) * CW / 2, myP = (cs - 1) * CH / 2;
              tx = Math.max(-mxP, Math.min(mxP, tx));
              ty = Math.max(-myP, Math.min(myP, ty));
            }
            pTo = { x: tx, y: ty };
            return pTo;
          };
          tl.to(rig.el, {
            x: function() { return computeP().x; },
            y: function() { return computeP().y; },
            duration: pDur, ease: pEase,
          }, m.at);
          var stBefore = st;
          st = { scale: st.scale, x: 0, y: 0, rotation: st.rotation };
          if (m['return']) {
            tl.to(rig.el, {
              x: function() { return pPrior ? pPrior.x : 0; },
              y: function() { return pPrior ? pPrior.y : 0; },
              duration: pDur, ease: pEase,
            }, m.at + pDur + (m.hold || 0));
            st = stBefore;
          }
          return;
        }
        var to;
        if (m.type === 'reset') to = { scale: 1, x: 0, y: 0, rotation: 0, rotationX: 0, rotationY: 0 };
        else if (m.type === 'slide') {
          // THE SLICE UNDER THE SCREEN (creator-cut split): shift the scene
          // by dy% of the height at the given scale, no cover clamp -- the
          // pinned screen band covers what the shift exposes at the top.
          to = { scale: Math.max(1, Number(m.scale) || 1), x: 0, y: ((Number(m.dy) || 0) / 100) * CH, rotation: 0, rotationX: 0, rotationY: 0 };
        } else {
          var sc;
          if (m.type === 'zoom' && m.w && m.h) {
            // Drawn box: zoom so the outlined region just fills the rig frame.
            var bw = (m.w / 100) * CW, bh = (m.h / 100) * CH;
            sc = Math.max(1.05, Math.min(5, Math.min(W / bw, H / bh)));
          } else {
            // Zoom picks its own scale; rotate keeps the camera's current
            // zoom. (Pan never reaches here -- it has its own fire-time
            // branch above.)
            sc = m.type === 'zoom' ? (m.scale || 2) : (m.scale || st.scale);
          }
          to = {
            scale: sc,
            x: (0.5 - px) * W * sc,
            y: (0.5 - py) * H * sc,
            rotation: m.type === 'rotate' ? (m.angle || 0) : st.rotation,
          };
          if (m.type === 'rotate' && (m.axis === 'y' || m.axis === 'x')) {
            // 3D rotate: a perspective turn, not a flat spin. Focal-centering
            // and the cover-clamp don't apply (scale may drop below 1 to keep
            // the tilted frame inside the canvas); the optional signed shift
            // clears space beside/above the frame.
            // ASSERTIVE defaults: a 3D turn exists to get the frame OUT OF
            // THE WAY, so untouched knobs mean a real tilt (-26), a real
            // slide (18% away from the receding edge) and a step back
            // (0.86). All three neutral values (angle 0, shift 0, scale 1)
            // read as "untouched" and upgrade -- nobody consciously asks a
            // 3D turn to stay flat, centered and full-size.
            var ang3 = (m.angle != null && m.angle !== 0) ? m.angle : -26;
            var sh3 = (m.shift != null && m.shift !== 0) ? m.shift : (ang3 <= 0 ? 18 : -18);
            to = { scale: (m.scale != null && m.scale !== 1) ? m.scale : 0.86, x: 0, y: 0, rotation: 0 };
            to[m.axis === 'y' ? 'rotationY' : 'rotationX'] = ang3;
            to.transformPerspective = 1600;
            if (sh3) {
              if (m.axis === 'y') to.x = (sh3 / 100) * CW;
              else to.y = (sh3 / 100) * CH;
            }
          } else if (!k) {
            // Whole-scene rig: same cover-clamp as anchored moves.
            var mx2 = (sc - 1) * CW / 2, my2 = (sc - 1) * CH / 2;
            to.x = Math.max(-mx2, Math.min(mx2, to.x));
            to.y = Math.max(-my2, Math.min(my2, to.y));
          }
        }
        var dur = m.duration || 1;
        var ease = m.ease || 'power2.inOut';
        var tw = { scale: to.scale, x: to.x, y: to.y, rotation: to.rotation, duration: dur, ease: ease };
        if (to.rotationY != null) { tw.rotationY = to.rotationY; tw.transformPerspective = to.transformPerspective; delete tw.rotation; }
        if (to.rotationX != null) { tw.rotationX = to.rotationX; tw.transformPerspective = to.transformPerspective; delete tw.rotation; }
        // A scene that OPENS on a framing (a near-instant move at 0, how a
        // cut carries the punch-in across) must already hold it on its first
        // frame: a tween at 0 sits at progress 0 there, so the cut showed the
        // wide frame and then snapped back in -- for one frame in a render,
        // for as long as Studio held the scene's first frame (Five Tools,
        // scene 3 -> 4 at 26.7 s: "zooms out and back in again").
        if (m.at <= 0.05 && dur <= 0.05) {
          var opening = {};
          for (var ok in tw) if (ok !== 'duration' && ok !== 'ease') opening[ok] = tw[ok];
          gsap.set(rig.el, opening);
        }
        tl.to(rig.el, tw, m.at);
        st = to;
        if (m['return']) {
          tl.to(rig.el, { scale: 1, x: 0, y: 0, rotation: 0, rotationX: 0, rotationY: 0, duration: dur, ease: ease }, m.at + dur + (m.hold || 0));
          st = { scale: 1, x: 0, y: 0, rotation: 0 };
        }
      });
    });
    return true;
  }
  var tries = 0;
  (function tick() {
    var root = ${containerExpr};
    var tl = ${timelineExpr};
    if ((root && tl && tl.to && apply()) || tries++ > 300) return;
    requestAnimationFrame(tick);
  })();
})();
`;
}

/**
 * Rewrite codegen-authored `<video src="speaker">` tags to the resolved
 * camera URL. The "speaker" src is the renderer's magic token for "the live
 * camera, time-synced" -- the codegen prompt directs the model to write it
 * for PiP bubbles in screencast scenes. Adds data-start-at (seconds into the
 * speaker track at this scene's start) unless the author set one, and forces
 * muted so the PiP never doubles the speaker's audio.
 */
export function resolveSpeakerVideoTags(template: string, speakerUrl: string, offsetSeconds: number): string {
  return template.replace(/<video\b[^>]*\bsrc\s*=\s*["']speaker["'][^>]*>/gi, (tag) => {
    let out = tag.replace(/\bsrc\s*=\s*["']speaker["']/i, `src="${speakerUrl}"`);
    if (!/\bdata-start-at\s*=/i.test(out)) {
      out = out.replace(/^<video\b/i, `<video data-start-at="${offsetSeconds}"`);
    }
    if (!/\bmuted\b/i.test(out)) {
      out = out.replace(/^<video\b/i, "<video muted");
    }
    return out;
  });
}

/**
 * Assemble a codegen scene (.scene.html with <component> tags).
 *
 * This is the unified codegen path: the LLM generates a .scene.html file
 * that can embed library components via <component> tags alongside custom
 * HTML/CSS/GSAP. This function resolves those tags, merges styles and
 * timelines, and produces a self-contained HTML document for Playwright capture.
 */
export async function assembleCodegenScene(options: {
  /** Raw .scene.html source (the codegen output) */
  sceneSource: string;
  /** Available component sources for <component> tag resolution */
  componentSources: ComponentSource[];
  /** Brand kit for CSS variables */
  brandKit: BrandKit;
  /** Canvas dimensions */
  canvas: Canvas;
  /** Scene duration in seconds */
  duration: number;
  /** Scene id for camera drift seed */
  sceneId?: string;
  /** Beat timeline (continuous-take scenes) -- exposed on ctx.beats so scene
   *  and component timelines can sync their phases to the beat structure. */
  beats?: SceneBeat[];
  /** Path to GSAP files directory */
  gsapDir: string;
  /** Scene background color */
  background?: string;
  /** When true, use transparent background */
  transparentBackground?: boolean;
  speakerOffset?: number;
  /** Keep HTTP paths for preview */
  preview?: boolean;
  /** Speaker URL for resolving "speaker" references */
  speakerUrl?: string;
  /** The film's physics contract (Scene.motion_physics). */
  motionPhysics?: import("./types.js").Scene["motion_physics"];
  /** Direct-manipulation camera moves applied as a deterministic rig. */
  cameraMoves?: import("./types.js").CameraMove[];
  mediaEdits?: Record<string, import("./types.js").MediaEdit>;
}): Promise<string> {
  const {
    sceneSource, componentSources, canvas, duration,
    sceneId, beats, gsapDir, background, transparentBackground,
    preview, speakerUrl,
  } = options;
  // Resolve brand fonts FIRST so the font links and --mp-font-family agree
  // on a family that actually exists (see font-resolve.ts).
  const brandKit = await resolveBrandKitFonts(options.brandKit);

  // Beat timeline for ctx.beats: resolved (start, end) segments so scene and
  // component timelines can anchor phases to beats instead of guessing.
  const ctxBeatsJson = beats && beats.length >= 2
    ? JSON.stringify(beatTimeline(beats).map((b) => ({
        label: b.label, start: b.start_seconds, end: b.end_seconds,
      })))
    : "[]";

  // 1. Parse the scene source
  const { parseComponent } = await import("./component-parser.js");
  const sceneParsed = parseComponent(sceneSource);

  // Resolve raw <video src="speaker"> tags authored directly in codegen HTML.
  // The literal "speaker" token means nothing to the browser -- swap in the
  // resolved camera URL and stamp data-start-at so capture (scene-worker) and
  // preview (preview-app) seek the PiP in sync with the film timeline.
  // (Component DATA carrying "speaker" is resolved separately: render.ts
  // step 2b for renders, resolveAssetUrls below for previews.)
  if (speakerUrl) {
    sceneParsed.template = resolveSpeakerVideoTags(sceneParsed.template, speakerUrl, options.speakerOffset || 0);
  }

  // Resolve crop:"auto" on screencast-frame tags from the footage's ingest
  // analysis (asset-intel sidecar) before tag binding -- the browser gets
  // concrete per-edge trims, not a sentinel.
  sceneParsed.template = await resolveScreencastAutoCrops(sceneParsed.template);

  // Inline lottie-accent animation JSON at assembly (asset name -> embedded
  // data) -- the tag resolver's data callback is sync, so this is a pre-pass.
  sceneParsed.template = await transformComponentTagData(sceneParsed.template, "lottie-accent", inlineLottieAnimation);

  // 2. Build component source map for tag resolution
  const rawSourceMap = new Map<string, string>();
  for (const cs of componentSources) {
    rawSourceMap.set(cs.type, cs.source);
  }

  // 3. Resolve <component> tags in the scene template
  const tagResult = resolveComponentTags(
    sceneParsed.template,
    rawSourceMap,
    (data) => resolveAssetUrls(data, preview, speakerUrl),
  );

  // 4. Collect all CSS: scene CSS + resolved component CSS
  const allStyles: string[] = [];
  if (sceneParsed.style) {
    allStyles.push(`/* ── Scene Styles ── */\n${sceneParsed.style}`);
  }
  for (const comp of tagResult.components) {
    if (comp.scopedCss) {
      allStyles.push(`/* ${comp.type} (${comp.id}) */\n${comp.scopedCss}`);
    }
  }

  // 5. Build component timeline registration script
  const componentTimelineScript = buildComponentTimelineScript(
    tagResult.components,
    duration,
    canvas,
    beats && beats.length >= 2
      ? beatTimeline(beats).map((b) => ({ label: b.label, start: b.start_seconds, end: b.end_seconds }))
      : undefined,
  );

  // 6. Generate brand CSS
  const { css: brandCSS, theme: sceneTheme } = generateBrandCSS(
    brandKit, background, preview,
  );

  // 7. Load GSAP and shared utilities
  const gsapSource = await loadGsapSource(gsapDir);
  const sharedSource = await loadSharedUtilities();

  // Inline three.js only when the codegen scene or a used component references it.
  const usesThree = sceneSource.includes("THREE") || componentSources.some((c) => c.source.includes("THREE"));
  const threeSource = usesThree ? await loadThreeSource(config.threeDir) : "";

  // lottie-web likewise (the lottie-accent component drives the player).
  const usesLottie = sceneSource.includes("lottie.loadAnimation") || componentSources.some((c) => c.source.includes("lottie.loadAnimation"));
  const lottieSource = usesLottie ? await loadLottieSource(config.lottieDir) : "";

  const isTransparent = transparentBackground === true;

  const rigCameraC = !!speakerUrl && isTransparent && !!(options.cameraMoves && options.cameraMoves.length);

  // 8. Assemble final HTML
  const html = `<!DOCTYPE html>
<html data-theme="${sceneTheme}">
<head>
<meta charset="utf-8">
${generateFontLinks(brandKit)}
<style>
/* ── Brand Kit ── */
${brandCSS}

/* ── Reset ── */
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body {
  width: ${canvas.width}px;
  height: ${canvas.height}px;
  overflow: hidden;
  clip-path: inset(0);
  background: ${isTransparent ? "transparent" : `var(--mp-color-background, ${background || canvas.background || "#000000"})`};
}

/* ── Component instance containers ── */
.component-instance {
  position: relative;
  width: 100%;
  height: 100%;
}

/* ── Safety defaults ── */
.component-instance * {
  max-width: 100%;
  box-sizing: border-box;
}
/* Same captured-subtree exemption as the assembled-scene path above:
   frozen pixel layouts must keep their baked widths. */
.component-instance .cap-root, .component-instance .cap-root * {
  max-width: none;
}

img, video {
  max-width: 100%;
  height: auto;
}

/* ── Scene + Component Styles ── */
${allStyles.join("\n\n")}
</style>
${threeSource ? `<!-- three.js (bundled: three + addons, global THREE). MUST be its own\n     <script>: the bundle opens with "use strict", and concatenating it with the\n     GSAP block below would make that block strict too -- a GSAP plugin's UMD\n     shim assigns the getter-only window.window (a silent no-op in sloppy mode),\n     which throws in strict mode and would abort gsap + the whole scene. -->\n<script>\n${threeSource}\n</script>\n` : ""}${lottieSource ? `<!-- lottie-web svg player (global lottie). Own <script> block for the same\n     strict-mode isolation reason as three.js above. -->\n<script>\n${lottieSource}\n</script>\n` : ""}<script>
${gsapSource}

${sharedSource}

// Register GSAP plugins
if (typeof SplitText !== 'undefined') gsap.registerPlugin(SplitText);
if (typeof CustomEase !== 'undefined') gsap.registerPlugin(CustomEase);
if (typeof CustomBounce !== 'undefined') gsap.registerPlugin(CustomBounce);
if (typeof CustomWiggle !== 'undefined') gsap.registerPlugin(CustomWiggle);
if (typeof ExpoScaleEase !== 'undefined') gsap.registerPlugin(ExpoScaleEase);
if (typeof RoughEase !== 'undefined') gsap.registerPlugin(RoughEase);
if (typeof SlowMo !== 'undefined') gsap.registerPlugin(SlowMo);
if (typeof MorphSVGPlugin !== 'undefined') gsap.registerPlugin(MorphSVGPlugin);
if (typeof DrawSVGPlugin !== 'undefined') gsap.registerPlugin(DrawSVGPlugin);
if (typeof ScrambleTextPlugin !== 'undefined') gsap.registerPlugin(ScrambleTextPlugin);
</script>
</head>
<body>
${preview && speakerUrl && isTransparent && !rigCameraC ? speakerUnderlayHtml(speakerUrl, options.speakerOffset || 0) : ""}${(options.mediaEdits && Object.keys(options.mediaEdits).length ? `<script>${mediaEdlScript(options.mediaEdits, "document.body")}</script><script>${timelapseClockScript(options.mediaEdits, canvas, "document.body", "window.__MP_TIMELINE", duration)}</script>` : "")}${(options.cameraMoves && options.cameraMoves.length ? `<script>${cameraMovesScript(options.cameraMoves, canvas, "document.body", "window.__MP_TIMELINE")}</script>` : "")}
<div class="mp-camera" style="position:absolute;inset:-20px;width:calc(100% + 40px);height:calc(100% + 40px);will-change:transform;">
${rigCameraC ? speakerRigVideoHtml(speakerUrl!, options.speakerOffset || 0, !!preview) : ''}
${isTransparent ? "" : '<div class="mp-ambient"></div>'}
<div class="mp-scene-content" style="position:absolute;top:20px;left:20px;width:${canvas.width}px;height:${canvas.height}px;z-index:2;">
${tagResult.html}
</div>
</div>

<script>
// FONTS FIRST. Components measure their words while their timelines build
// (marks, labels, fitted headlines), so the build waits for the page's web
// fonts -- the brand kit's and any a component links (a handwriting face) --
// capped at 3s. Built before the font landed, every measurement was the
// fallback face's (measured: a marker circle sized to the wrong word).
function __mpAfterFonts(boot) {
  var done = false;
  function go() { if (done) return; done = true; boot(); }
  try {
    if (!document.fonts || !document.fonts.load) return go();
    var loads = [];
    document.querySelectorAll('link[href*="fonts.googleapis.com/css"]').forEach(function (l) {
      (l.getAttribute('href') || '').split(/[?&]family=/).slice(1).forEach(function (f) {
        f = decodeURIComponent(f.split('&')[0]);
        var name = f.split(':')[0].replace(/\\+/g, ' ');
        (f.split('@')[1] || '400').split(';').forEach(function (w) {
          loads.push(document.fonts.load(w.split(',').pop() + ' 32px "' + name + '"').catch(function () {}));
        });
      });
    });
    if (!loads.length) return go();
    loads.push(document.fonts.ready);
    Promise.race([Promise.all(loads), new Promise(function (r) { setTimeout(r, 3000); })]).then(go, go);
  } catch (e) { go(); }
}
</script>
<script>
__mpAfterFonts(function() {
  const master = gsap.timeline({ paused: true });
  window.__MP_LOGODEV_TOKEN = ${JSON.stringify(config.logoDevToken)};

  // ── Camera motion ──
  var cameraEl = document.querySelector('.mp-camera');
  if (cameraEl) {
    var camDur = ${duration};
    var seed = '${sceneId || "s"}'.split('').reduce(function(a, c) { return a + c.charCodeAt(0); }, 0);
    var driftX = (seed % 2 === 0 ? 1 : -1) * (4 + (seed % 6));
    var driftY = (seed % 3 === 0 ? 1 : -1) * (3 + (seed % 5));
    master.to(cameraEl, { scale: 1.03, x: driftX, y: driftY, duration: camDur, ease: 'none' }, 0);
  }

  // ── Component timelines ──
  ${componentTimelineScript}

  // ── Scene timeline (from codegen) ──
  var sceneCtx = {
    duration: ${duration},
    fps: 30,
    canvas: { width: ${canvas.width}, height: ${canvas.height} },
    // Beat timeline: [{label, start, end}] -- the scene's internal shot clock.
    beats: ${ctxBeatsJson},
    getComponentTimeline: (typeof __getComponentTimeline !== 'undefined'
      ? __getComponentTimeline
      : function(id) { return gsap.timeline(); }),
  };

  // Scene's own createTimeline
  ${sceneParsed.script}

  var sceneEl = document.querySelector('.mp-scene-content');
  var sceneTl = createTimeline(sceneEl, {}, sceneCtx);
  if (sceneTl) master.add(sceneTl, 0);

  // ── Auto-wire dropped component timelines ──
  // The scene's createTimeline is supposed to add each embedded <component>'s
  // timeline via ctx.getComponentTimeline(id). When it forgets (common), the
  // block renders but its motion -- including ambient background loops -- never
  // plays. Add any registered-but-unconsumed component timeline at t=0 so every
  // embedded block animates regardless of whether the codegen wired it.
  if (typeof __componentTimelines !== 'undefined') {
    for (var __cid in __componentTimelines) {
      if (__consumedComponentTimelines[__cid]) continue;
      try {
        var __autoTl = __componentTimelines[__cid]();
        if (__autoTl) master.add(__autoTl, 0);
      } catch (e) { console.warn("Auto-wire failed for " + __cid + ": " + e.message); }
    }
  }

  // Fold any orphan animations the components created (loose gsap.to/from not
  // added to the master) ONTO the master, so the renderer -- which seeks the
  // master deterministically -- captures them frame-accurately instead of
  // letting them free-run and jitter between frames. (The Studio preview is
  // unaffected: it plays the composite document, not this per-scene one.)
  //
  // SCRUBBED timelines are exempt. A component played through tweenFromTo
  // (SETTLED, CARRIED) stays parked on the global timeline while a tween on
  // the master drives its playhead -- so it looks exactly like an orphan, and
  // adopting it re-parents it to the master at time 0, silently throwing the
  // scrub window away. Measured on the carried path: master's children were
  // the tweenFromTo AND the very timeline it was supposed to be scrubbing, so
  // the pre-roll had no effect at all and the element still travelled blank.
  try {
    gsap.globalTimeline.getChildren(false, true, true).forEach(function (a) {
      if (a !== master && a.parent === gsap.globalTimeline && a.data !== '__mp_scrubbed') {
        master.add(a, a.startTime());
      }
    });
  } catch (e) {}
${motionPhysicsScript(options.motionPhysics, duration)}
  // POST-BUILD hooks: a component that lays out against its SIBLINGS (which
  // may build after it -- floating-pills keeps clear of the headline) runs
  // here: every component built, nothing seeked yet, so the measurement is
  // the same in every render worker.
  (window.__mpAfterBuild || []).forEach(function (fn) { try { fn(); } catch (e) { console.warn('after-build hook failed: ' + e.message); } });
  window.__mpAfterBuild = [];
  // Expose for Playwright capture
  window.__MP_TIMELINE = master;
  window.__MP_DURATION = ${duration};
  window.__MP_READY = true;
});
</script>
</body>
</html>`;

  const resolved = resolveHtmlAssetUrls(normalizeHtmlUrls(hoistCssImports(html)), preview);
  // Preview surfaces must not eagerly decode scene videos (mobile tab-kill).
  return preview ? stripEagerVideoLoading(resolved) : resolved;
}

/**
 * Load the brand kit's faces: Google families by link tag, and a custom face
 * that carries a `url` (a font file in the tenant's assets, e.g. a licensed
 * display serif) by @font-face. A custom face with no url is left to the
 * system, as before.
 */
export function generateFontLinks(brand: BrandKit): string {
  const links: string[] = [];
  for (const font of brand.fonts || []) {
    if (font.source === "custom" && font.url) {
      const w = font.weights?.length ? font.weights : [];
      // One weight names the file's weight; none or several means a variable
      // file that covers them all.
      const weight = w.length === 1 ? String(w[0]) : w.length ? `${Math.min(...w)} ${Math.max(...w)}` : "100 900";
      const family = font.family.replace(/["\\]/g, "");
      links.push(`<style>@font-face { font-family: "${family}"; src: url(${font.url}); font-weight: ${weight}; font-style: normal; font-display: block; }</style>`);
      continue;
    }
    if (font.source === "google") {
      const weights = font.weights?.join(";") || "400;700";
      const family = font.family.replace(/\s+/g, "+");
      links.push(
        `<link rel="preconnect" href="https://fonts.googleapis.com">` +
        `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>` +
        `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${family}:wght@${weights}&display=swap">`
      );
    }
  }
  return links.join("\n");
}

/**
 * Convert every /assets/... URL in the final assembled HTML to a resolvable URL
 * (file:// for render, kept as-is for preview). resolveAssetUrls only handles
 * component DATA, so raw codegen-written tags like <img src="/assets/.../logo.svg">
 * would otherwise stay /assets/... and fail to load under the file:// page.
 */
export function resolveHtmlAssetUrls(html: string, preview?: boolean): string {
  if (preview) return html; // preview SPA serves /assets/ over HTTP
  // Only match RELATIVE /assets/ URLs. The negative lookbehind skips /assets/
  // substrings that are already part of an absolute URL (e.g. the inner
  // /assets/ of a file:///data/.../brand-kit/assets/... path that resolveAssetUrls
  // already produced for component data). Without this guard, re-resolving that
  // inner segment hits resolveAssetPath's http fallback and concatenates an http
  // URL onto the file:// prefix, corrupting the path and hanging the render.
  // Relative URLs are always preceded by a delimiter ("/'/(/=/space) or start.
  return html.replace(/(?<![A-Za-z0-9_\-./%:])\/assets\/[A-Za-z0-9_\-./%]+/g, (m) => resolveAssetPath(m, false));
}

/** Codegen sometimes writes a brand asset's NAME as its filename (e.g.
 *  logo/extracted-icon-any-2.png for the real extracted-2.png) -- the model
 *  conflates the two fields. When the requested file doesn't exist, repair
 *  deterministically: same trailing number wins, else any image in the dir.
 *  Broken-image logos shipped in RENDERS through this. */
export function repairBrandAssetPath(abs: string): string {
  try {
    if (existsSync(abs)) return abs;
    const dir = path.dirname(abs);
    const want = path.basename(abs).toLowerCase();
    const wantNum = (want.match(/\d+/g) || []).pop();
    const files = readdirSync(dir).filter((f) => /\.(png|svg|jpe?g|webp)$/i.test(f));
    const pick = files.find((f) => wantNum && ((f.match(/\d+/g) || []).pop() === wantNum)) || files[0];
    if (pick) {
      console.warn(`  [brand-asset] repaired missing ${want} -> ${pick}`);
      return path.join(dir, pick);
    }
  } catch { /* keep original */ }
  return abs;
}

/**
 * Resolve relative /assets/ URLs in component data to absolute URLs so they
 * work when loaded via file:// protocol in Playwright.
 */
/**
 * Preview-only speaker underlay: in the Studio, transparent speaker scenes
 * were previewed over a blank page -- nothing like the final composite. This
 * injects the camera as a fixed base layer behind the scene content, seeked
 * to the scene's offset in the film and loosely drift-corrected against the
 * master timeline when one is exposed. Render-path assembly (preview=false)
 * never includes it: the real composite handles the camera there.
 */
/** The camera as a <video> the RIG can move. Inside .mp-camera it zooms
 *  and pans with the graphics; the render's capture swaps it for stills per
 *  frame (data-start-at), so the moved camera is in the frames themselves.
 *  `withSync` adds the drift-corrected seek loop for a page that plays on
 *  its own (the single-scene preview); the Studio composite syncs it. */
export function speakerRigVideoHtml(speakerUrl: string, offsetSeconds: number, withSync: boolean): string {
  const tag = `<video id="__mp_speaker_rig" src="${speakerUrl}" muted playsinline preload="auto" data-start-at="${Math.max(0, offsetSeconds)}"
  style="position:absolute; inset:0; width:100%; height:100%; object-fit:cover; z-index:0; pointer-events:none;"></video>`;
  return withSync ? tag + speakerSyncScript("__mp_speaker_rig", offsetSeconds) : tag;
}

export function speakerUnderlayHtml(speakerUrl: string, offsetSeconds: number): string {
  return `
<video id="__mp_speaker_base" src="${speakerUrl}" muted playsinline preload="auto" data-start-at="${Math.max(0, offsetSeconds)}"
  style="position:fixed; inset:0; width:100%; height:100%; object-fit:cover; z-index:-10; pointer-events:none;"></video>` + speakerSyncScript("__mp_speaker_base", offsetSeconds);
}

function speakerSyncScript(id: string, offsetSeconds: number): string {
  return `
<script>
(function(){
  var v = document.getElementById('${id}');
  var offset = ${Math.max(0, offsetSeconds)};
  if (!v) return;
  v.addEventListener('loadedmetadata', function(){
    try { v.currentTime = isFinite(v.duration) && v.duration > 0 ? (offset % v.duration) : offset; } catch(e){}
    v.play && v.play().catch(function(){});
  });
  // Loose drift correction against the scene master timeline, when present.
  function tick(){
    try {
      var tl = window.__MP_TIMELINE;
      if (tl && typeof tl.time === 'function') {
        var want = offset + tl.time();
        if (isFinite(v.duration) && v.duration > 0) want = want % v.duration;
        if (Math.abs(v.currentTime - want) > 0.35) v.currentTime = want;
      }
    } catch(e){}
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
</scr` + `ipt>
`;
}

/**
 * Component-data key that carries the camera PiP reference. Deliberately scoped
 * to `pip_source` only: `source`/`src` are a component's MAIN media (e.g. the
 * screencast footage in st-screencast), and rewriting those would be wrong. A
 * PiP, by definition, is the camera bubble -- if it points at the speaker clip
 * it should be the "speaker" token.
 */
const SPEAKER_PIP_KEYS = ["pip_source"] as const;

/** Last path segment of an /assets/ url or file path (for basename compare). */
function assetBasename(v: string): string {
  const noQuery = v.split(/[?#]/)[0];
  const seg = noQuery.split("/").filter(Boolean).pop() || noQuery;
  return seg.toLowerCase();
}

/**
 * Option-A guardrail (single source of truth for the camera).
 *
 * When a screencast/PiP component references the SAME clip that is already the
 * project's speaker_track -- but does so by a plain URL instead of the literal
 * "speaker" token -- that is the redundant, drift-prone anti-pattern: two
 * independent references to one camera (Studio shows a duplicate media file,
 * and the PiP is not sync-bound to the speaker track at render time). This
 * rewrites any such plain-URL PiP reference to "speaker" so there is exactly
 * one reference, muted + auto-synced. Returns the (possibly new) data object
 * and the list of keys it corrected, so callers can surface a warning.
 *
 * `speakerSource` is the raw stored speaker clip source (e.g.
 * "/assets/<tenant>/.../camera.mp4"); matching is by exact value OR basename so
 * it holds across the /assets vs file:// vs http url forms of the same file.
 */
export function normalizeSpeakerPipRefs(
  data: Record<string, any>,
  speakerSource: string | undefined | null,
): { data: Record<string, any>; corrected: string[] } {
  if (!data || !speakerSource || typeof speakerSource !== "string") {
    return { data, corrected: [] };
  }
  const targetBase = assetBasename(speakerSource);
  const corrected: string[] = [];
  let out: Record<string, any> | null = null;
  for (const key of SPEAKER_PIP_KEYS) {
    const val = data[key];
    if (typeof val !== "string" || val === "speaker" || val.length === 0) continue;
    if (val === speakerSource || assetBasename(val) === targetBase) {
      if (!out) out = { ...data };
      out[key] = "speaker";
      corrected.push(key);
    }
  }
  return { data: out || data, corrected };
}

export function resolveAssetUrls(data: Record<string, any>, preview?: boolean, speakerUrl?: string): Record<string, any> {
  const baseUrl = `http://localhost:${config.port}`;
  const resolved = { ...data };
  for (const [key, val] of Object.entries(resolved)) {
    // In preview mode, resolve "speaker" to the speaker clip HTTP URL
    if (preview && speakerUrl && typeof val === "string" && val === "speaker") {
      resolved[key] = speakerUrl;
      continue;
    }
    if (typeof val === "string" && val.startsWith("/assets/")) {
      resolved[key] = resolveAssetPath(val, preview);
    } else if (typeof val === "string" && val.startsWith("/api/")) {
      resolved[key] = preview ? val : `${baseUrl}${val}`;
    } else if (preview && typeof val === "string" && val.startsWith("file://")) {
      // In preview mode, convert file:// paths back to HTTP-servable paths.
      // file://{dataDir}/{tenant}/... -> /assets/{tenant}/...
      resolved[key] = fileUrlToHttpUrl(val);
    } else if (Array.isArray(val)) {
      resolved[key] = val.map((v: any) =>
        typeof v === "string" && v.startsWith("/assets/")
          ? resolveAssetPath(v, preview)
          : typeof v === "string" && v.startsWith("/api/")
          ? (preview ? v : `${baseUrl}${v}`)
          : preview && typeof v === "string" && v.startsWith("file://")
          ? fileUrlToHttpUrl(v)
          : v
      );
    }
  }
  return resolved;
}

/**
 * Convert a file:// URL back to an HTTP /assets/ URL for preview mode.
 * Handles paths under the data dir for both project assets and brand-kit assets.
 * Falls back to /work/ route for _work directory files (e.g. speaker_base).
 */
function fileUrlToHttpUrl(fileUrl: string): string {
  const filePath = fileUrl.replace("file://", "");
  const dataDir = config.dataDir;

  // {dataDir}/{tenant}/projects/{projectId}/assets/{rest} -> /assets/{tenant}/projects/{projectId}/assets/{rest}
  const projMatch = filePath.match(new RegExp(`^${dataDir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/([^/]+)/projects/([^/]+)/assets/(.+)$`));
  if (projMatch) {
    return `/assets/${projMatch[1]}/projects/${projMatch[2]}/assets/${projMatch[3]}`;
  }

  // {dataDir}/{tenant}/brand-kit/assets/{rest} -> /assets/{tenant}/brand-kit/{rest}
  const brandMatch = filePath.match(new RegExp(`^${dataDir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/([^/]+)/brand-kit/assets/(.+)$`));
  if (brandMatch) {
    return `/assets/${brandMatch[1]}/brand-kit/${brandMatch[2]}`;
  }

  // {dataDir}/{tenant}/projects/{projectId}/_work/{rest} -> /work/{tenant}/projects/{projectId}/{rest}
  const workMatch = filePath.match(new RegExp(`^${dataDir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/([^/]+)/projects/([^/]+)/_work/(.+)$`));
  if (workMatch) {
    return `/work/${workMatch[1]}/projects/${workMatch[2]}/${workMatch[3]}`;
  }

  // {dataDir}/{tenant}/assets/{rest} -> /assets/{tenant}/assets/{rest}  (tenant-level assets)
  const tenantMatch = filePath.match(new RegExp(`^${dataDir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/([^/]+)/assets/(.+)$`));
  if (tenantMatch) {
    return `/assets/${tenantMatch[1]}/assets/${tenantMatch[2]}`;
  }

  // Can't convert -- return as-is (will fail in browser but at least won't crash)
  return fileUrl;
}

/**
 * Resolve /assets/ URL paths to file:// URIs pointing at the actual filesystem path.
 * This allows Playwright to load and seek videos properly (HTTP video seeking fails
 * in headless Chromium). Falls back to http://localhost for unrecognized patterns.
 */
function resolveAssetPath(urlPath: string, preview?: boolean): string {
  // In preview mode, keep HTTP paths so the browser can load them
  if (preview) {
    return urlPath;
  }
  // /assets/_system/stickers/{file} -> {dataDir}/_system/stickers/{file} (the house sticker library)
  const stickerMatch = urlPath.match(/^\/assets\/_system\/stickers\/([^/]+)$/);
  if (stickerMatch) {
    return `file://${path.resolve(config.dataDir, "_system", "stickers", stickerMatch[1])}`;
  }
  // /assets/_system/sample-work/{file} -> the committed house sample work
  const workMatch = urlPath.match(/^\/assets\/_system\/sample-work\/([^/]+)$/);
  if (workMatch) {
    return `file://${path.join(sampleWorkDir(), workMatch[1])}`;
  }
  // /assets/{tenant}/brand-kit/{rest} -> {dataDir}/{tenant}/brand-kit/assets/{rest}
  const brandMatch = urlPath.match(/^\/assets\/([^/]+)\/brand-kit\/(.+)$/);
  if (brandMatch) {
    const abs = path.resolve(config.dataDir, brandMatch[1], "brand-kit", "assets", brandMatch[2]);
    return `file://${repairBrandAssetPath(abs)}`;
  }
  // /assets/{tenant}/projects/{projectId}/assets/{rest} -> {dataDir}/{tenant}/projects/{projectId}/assets/{rest}
  const projMatch = urlPath.match(/^\/assets\/([^/]+)\/projects\/([^/]+)\/assets\/(.+)$/);
  if (projMatch) {
    return `file://${path.resolve(config.dataDir, projMatch[1], "projects", projMatch[2], "assets", projMatch[3])}`;
  }
  // Fallback: HTTP
  return `http://localhost:${config.port}${urlPath}`;
}

/**
 * Generate CSS custom properties from the brand kit.
 */
/**
 * Determine if a hex color is "light" (luminance > 0.5).
 */
function isLightColor(hex: string): boolean {
  const c = hex.replace('#', '');
  const r = parseInt(c.substring(0, 2), 16) / 255;
  const g = parseInt(c.substring(2, 4), 16) / 255;
  const b = parseInt(c.substring(4, 6), 16) / 255;
  // Relative luminance (sRGB)
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.5;
}

/**
 * Generate CSS custom properties from the brand kit.
 *
 * Theme-aware: detects whether the effective scene background is light or dark,
 * and emits appropriate text colors. Templates are dark-themed by default and
 * reference vars like var(--mp-color-text, #ffffff). This function ensures the
 * CSS vars match the actual scene theme so text is always readable.
 *
 * Also emits:
 *   --mp-color-cta: CTA button color (from accent)
 *   --mp-color-glow: glow/shadow color based on primary
 */
export function generateBrandCSS(brand: BrandKit, sceneBackground?: string, preview?: boolean): { css: string; theme: "dark" | "light" } {
  const vars: string[] = [];

  // ── Determine effective theme ──
  // Decide per-scene: use the explicit scene background color if provided,
  // otherwise fall back to the brand background color.
  const effectiveBg = sceneBackground || brand.colors?.background || '#0f172a';
  const bgIsLight = isLightColor(effectiveBg);

  const sceneIsDark = !bgIsLight;

  // ── Colors ──
  if (brand.colors) {
    for (const [key, value] of Object.entries(brand.colors)) {
      // Skip text and text_muted -- we handle them theme-aware below
      if (key === 'text' || key === 'text_muted') continue;
      vars.push(`  --mp-color-${key.replace(/_/g, '-')}: ${value};`);
    }
  }

  // A brand-kit "background" image is NEVER painted behind a scene on its
  // own: a scene without a background sits on the brand colour (and the
  // film's world). Marc, Oct 8: "that annoying background that we have as
  // part of our brand ... I almost never want you to use that." A scene
  // that wants it places it as an image component.

  // ── Theme-aware text colors ──
  // On dark backgrounds: white text, light muted text
  // On light backgrounds: use brand text colors
  if (sceneIsDark) {
    vars.push('  --mp-color-text: #ffffff;');
    vars.push('  --mp-color-text-muted: #94a3b8;');
  } else {
    vars.push(`  --mp-color-text: ${brand.colors?.text || '#0f172a'};`);
    vars.push(`  --mp-color-text-muted: ${brand.colors?.text_muted || '#64748b'};`);
  }

  // ── Complete the text-color vocabulary ──
  // Codegen text colors are TOKENS-ONLY (raw hex in `color:` is rejected at
  // finish_scene) -- so every legitimate case needs a var. These cover the
  // cases that used to push the model to raw literals: text inside a dark
  // panel on a light scene (and vice versa), and text on accent/primary fills
  // (picked by fill luminance so it always clears contrast).
  vars.push('  --mp-color-on-dark: #ffffff;');
  vars.push('  --mp-color-on-dark-muted: rgba(255,255,255,0.72);');
  vars.push(`  --mp-color-on-light: ${brand.colors?.text || '#0f172a'};`);
  vars.push(`  --mp-color-on-light-muted: ${brand.colors?.text_muted || '#64748b'};`);
  const accentFill = brand.colors?.accent || brand.colors?.primary || '#6366f1';
  const primaryFill = brand.colors?.primary || accentFill;
  vars.push(`  --mp-color-on-accent: ${isLightColor(accentFill) ? '#111318' : '#ffffff'};`);
  vars.push(`  --mp-color-on-primary: ${isLightColor(primaryFill) ? '#111318' : '#ffffff'};`);

  // Always provide a theme-aware surface + hairline border so component cards
  // and borders are visible on BOTH light and dark scenes even when the brand
  // kit doesn't define them. (Components reference var(--mp-color-surface) /
  // var(--mp-color-border); without these defaults they'd fall back to the
  // dark-theme literals baked into the component and vanish on a light brand.)
  const _colorsAny = (brand.colors || {}) as unknown as Record<string, unknown>;
  if (!_colorsAny.surface) {
    vars.push(`  --mp-color-surface: ${sceneIsDark ? '#1b2030' : '#ffffff'};`);
  }
  if (!_colorsAny.border) {
    vars.push(`  --mp-color-border: ${sceneIsDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.10)'};`);
  }

  // Scene-level background override
  if (sceneBackground) {
    vars.push(`  --mp-color-background: ${sceneBackground};`);
  } else if (sceneIsDark && bgIsLight) {
    // Brand bg is light but scene is dark (dark bg image selected).
    // Force a dark background so the body doesn't flash white.
    vars.push('  --mp-color-background: #0a0a0f;');
  }

  // ── Font ──
  if (brand.fonts?.length) {
    vars.push(`  --mp-font-family: '${brand.fonts[0].family}', sans-serif;`);
  }

  // ── Style props ──
  if (brand.style?.border_radius) {
    vars.push(`  --mp-border-radius: ${brand.style.border_radius};`);
  }
  if (brand.style?.motion) {
    vars.push(`  --mp-motion-style: ${brand.style.motion};`);
  }


  // ── CTA color (accent) ──
  if (brand.colors?.accent) {
    vars.push(`  --mp-color-cta: ${brand.colors.accent};`);
  }

  // ── Glow color (derived from primary) ──
  if (brand.colors?.primary) {
    vars.push(`  --mp-color-glow: ${brand.colors.primary};`);
  }

  // ── Theme hint ──
  vars.push(`  --mp-theme: ${sceneIsDark ? 'dark' : 'light'};`);

  return { css: `:root {\n${vars.join('\n')}\n}`, theme: sceneIsDark ? 'dark' : 'light' };
}


/**
 * Build inline position style for a component container.
 */
export function buildPositionStyle(comp: SceneComponent): string {
  const parts: string[] = [];
  const pos = comp.position;
  const z = comp.z_index ?? 0;
  // A pinned component's wrapper is the frame: its screen box inside
  // carries the place (core/screen-pin.ts), and the zoom goes in there too.
  if (readPin(comp.pin)) return `left:0; top:0; width:100%; height:100%; pointer-events:none; z-index:${z}`;

  if (!pos) {
    // Default: fill entire scene
    parts.push("left:0", "top:0", "width:100%", "height:100%");
  } else {
    // Handle "center" shorthand
    if (pos.x === "center" && pos.y === "center") {
      parts.push("left:0", "top:0", "width:100%", "height:100%");
    } else {
      const x = typeof pos.x === "number" ? `${pos.x}px` : pos.x;
      const y = typeof pos.y === "number" ? `${pos.y}px` : pos.y;
      parts.push(`left:${x}`, `top:${y}`);
    }

    if (pos.width) {
      const w = typeof pos.width === "number" ? `${pos.width}px` : pos.width;
      parts.push(`width:${w}`);
    } else if (!pos.x || pos.x === "center") {
      parts.push("width:100%");
    }

    if (pos.height) {
      const h = typeof pos.height === "number" ? `${pos.height}px` : pos.height;
      parts.push(`height:${h}`);
    } else if (!pos.y || pos.y === "center") {
      parts.push("height:100%");
    }
  }

  parts.push(`z-index:${z}`);
  // Percent geometry on an absolutely positioned box resolves against the
  // stage's real size even under zoom, so the slot holds and only the
  // content inside grows (measured: a 100%-wide host under zoom 1.8 still
  // spans the stage, at 1/1.8 the layout units).
  if (typeof comp.zoom === "number" && comp.zoom > 0 && comp.zoom !== 1) parts.push(`zoom:${comp.zoom}`);

  return parts.join("; ");
}

/**
 * Wrap component blocks in a content_region container when specified.
 * If no content_region is set, returns the blocks joined normally.
 *
 * When content_region is present, all components are placed inside a
 * positioned div that occupies the specified side and width of the frame.
 * This leaves the other side clear for the speaker video (full-behind mode).
 */
export function buildContentRegionWrapper(scene: Scene, componentBlocks: string[]): string {
  const blocks = componentBlocks.join("\n\n");

  if (!scene.content_region) {
    return blocks;
  }

  const { side, width, offset } = scene.content_region;
  const edgeOffset = offset || "0px";

  // Build CSS for the wrapper
  // The wrapper is absolutely positioned and fills the full height.
  // Components inside use their normal positioning relative to this container.
  let positionCSS: string;
  if (side === "left") {
    positionCSS = `left: ${edgeOffset}; top: 0; width: ${width}; height: 100%;`;
  } else {
    positionCSS = `right: ${edgeOffset}; top: 0; width: ${width}; height: 100%;`;
  }

  const wrapperStyle = `position: absolute; ${positionCSS} overflow: hidden; box-sizing: border-box;`;

  return (
    `<div class="mp-content-region" data-side="${side}" style="${wrapperStyle}">\n` +
    blocks.split("\n").map(line => "  " + line).join("\n") +
    `\n</div>`
  );
}

/**
 * Build a script block that creates a component's GSAP timeline
 * and adds it to the master timeline.
 */
export function buildComponentScript(
  comp: SceneComponent,
  scriptSource: string,
  duration: number,
  canvas: Canvas,
  options?: { motion?: string; settled?: boolean },
): string {
  // SETTLED entrances: pre-roll the component's clock so entrances (and
  // count-ups etc.) are already resolved when the cut lands -- the master
  // plays only the [PRE, PRE + duration] window of the component timeline.
  // ctx.duration is NOT extended: components author exactly as for a normal
  // short scene, and the `ctx.duration > 2` exit guards keep exits out of
  // the window. That guard is also why the flag only applies to scenes
  // <= 2s -- on longer scenes an authored exit (at duration - x) would land
  // inside or before the pre-roll and the cut would open on faded content.
  const SETTLE_PRE = 2.2;
  const settled = !!options?.settled && duration <= 2;

  // A TRAVELLING ELEMENT MUST NOT TRAVEL EMPTY.
  //
  // The wrapper entrance runs from `enter.at` while the component's own
  // timeline was added at 0, and every component opens on nothing: sticker-prop
  // holds autoAlpha 0 until data.at (0.4) then throws in over 0.45s, so it is
  // first visible at ~0.85 -- a hair AFTER an 0.8s slide has already parked it.
  // Watched on proj_4cd19f8b, and Marc's read of it is exactly right: the
  // places "may be sliding in from a side, but they're not appearing for a
  // second or two, so by the time they appear they've already slid in". The
  // motion was real and invisible, and an invisible entrance is why the slides
  // read as subtle.
  //
  // The fix is a HEAD START, not a delay: give the component's clock a lead so
  // its own reveal resolves OFF-FRAME and the thing arrives already formed --
  // the stamp rides in stamped, the type arrives part-written and finishes on
  // screen. The travel becomes the entrance, which is what the wrapper effect
  // was always claiming to be.
  //
  // Only TRAVELLING effects get this. fade/rise/pop are in-place reveals whose
  // whole job is to overlap the component's own reveal; pre-rolling those would
  // just make content pop in fully formed.
  const TRAVELLING = new Set(["slide-left", "slide-right", "slide-up", "slide-down"]);
  const enterEff = String((comp as any).enter?.effect || "");
  // One second clears every component's default lead-in (data.at 0.4 plus a
  // 0.35-0.55s reveal beat) with margin, and is short enough that a performing
  // component (typewriter, pen-script) still does most of its work on screen.
  const CARRY_LEAD = 1.0;
  // Scenes under ~2.5s cannot spare the tail, and a travelling entrance needs
  // room to read anyway; `settled` already owns the pre-roll on short cuts.
  const carryLead = TRAVELLING.has(enterEff) && !settled && duration >= 2.5 ? CARRY_LEAD : 0;
  // The component authors for the FULL window it is scrubbed across, so its
  // own exit (authored at ctx.duration - x) still lands x before the cut.
  const ctxDuration = duration + carryLead;

  // Normalize component scripts: strip ES module syntax (illegal outside <script type="module">)
  const normalizedScript = scriptSource
    .replace(/export\s+default\s+function\s+/g, "function ")
    .replace(/^\s*export\s+/gm, "");

  // Wrap the component's createTimeline in an IIFE
  // Pass the component's DOM element, data, and context
  const safeId = comp.id.replace(/[^a-zA-Z0-9_]/g, "_");

  return `  // ── ${comp.type} (${comp.id}) ──
  (function() {
    var el = document.querySelector('[data-cid="${comp.id}"]');
    // A pinned component lays out on its screen (core/screen-pin.ts): the
    // screen box (or the zoom layer inside it) is its el, not the frame-wide wrapper.
    if (el && el.firstElementChild && el.firstElementChild.classList.contains('mp-pin')) {
      el = el.firstElementChild;
      if (el.firstElementChild && el.firstElementChild.classList.contains('mp-pin-zoom')) el = el.firstElementChild;
    }
    // A legacy widget lays out in its design box (core/fit-box.ts): that box is its el.
    if (el && el.firstElementChild && el.firstElementChild.classList.contains('mp-fit')) {
      // Exact scale from the slot's real layout size (a % slot resolves against
      // its container, which can be wider than the canvas -- the camera's bleed).
      var __slot = el; el = el.firstElementChild;
      var __sw = __slot.clientWidth, __sh = __slot.clientHeight, __dw = el.clientWidth;
      if (__sw && __sh && __dw) {
        // Lay out in the VISIBLE part of the slot: a full-frame slot is the
        // camera layer, 20px wider than the frame on every side (measured: a
        // full-frame quotient-chat's first letters sat at -3px). When the slot
        // overhangs, the design box scales into the frame with a small margin.
        var __x0 = 0, __y0 = 0, __x1 = __sw, __y1 = __sh;
        try {
          var __r = __slot.getBoundingClientRect(), __z = __r.width / __sw || 1;
          var __fe = __slot.closest('.mp-scene[data-scene-id]'), __f = __fe ? __fe.getBoundingClientRect() : { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
          __x0 = Math.max(0, (__f.left - __r.left) / __z); __y0 = Math.max(0, (__f.top - __r.top) / __z);
          __x1 = Math.min(__sw, (__f.right - __r.left) / __z); __y1 = Math.min(__sh, (__f.bottom - __r.top) / __z);
          if (__x0 > 0.5 || __y0 > 0.5 || __x1 < __sw - 0.5 || __y1 < __sh - 0.5) { var __m = Math.min(__x1 - __x0, __y1 - __y0) * 0.02; __x0 += __m; __y0 += __m; __x1 -= __m; __y1 -= __m; }
          if (__x1 - __x0 < 10 || __y1 - __y0 < 10) { __x0 = 0; __y0 = 0; __x1 = __sw; __y1 = __sh; }
        } catch (__e) {}
        var __s = (__x1 - __x0) / __dw;
        el.style.height = ((__y1 - __y0) / __s) + 'px';
        el.style.transform = 'translate(' + __x0 + 'px,' + __y0 + 'px) scale(' + __s + ')';
      }
    }
    var data = ${JSON.stringify(comp.data)};
    var ctx = {
      duration: ${ctxDuration},
      // Scene seconds the component's box enters (null: from the start). A
      // component's clock is the scene's, so an entrance it plays itself
      // keys off this to land when the box appears, not at second 0.
      enter_at: ${typeof (comp as any).enter?.at === "number" ? (comp as any).enter.at : "null"},
      fps: ${canvas.fps},
      canvas: { width: ${canvas.width}, height: ${canvas.height} },
      motion: "${options?.motion || "cinematic"}",
      // Self-contained components may orchestrate nested sub-component timelines
      // via ctx.getComponentTimeline(id). Provide the same fallback the scene-level
      // ctx uses (empty timeline) so a missing/internal id is a no-op rather than
      // a thrown "ctx.getComponentTimeline is not a function" that blocks __MP_READY.
      getComponentTimeline: (typeof __getComponentTimeline !== 'undefined'
        ? __getComponentTimeline
        : function(id) { return gsap.timeline(); })
    };

    // Component's createTimeline function
    var createTimeline = (function() {
      ${scriptSource}
      return createTimeline;
    })();

    if (typeof createTimeline === 'function') {
      // One component throwing (e.g. a tween on an element a revise removed)
      // must degrade to THAT scene rendering static -- not kill the whole
      // document's boot and freeze the film.
      var tl_${safeId} = null;
      try {
        tl_${safeId} = createTimeline(el, data, ctx);
      } catch (eCT_${safeId}) {
        try { console.error('[scene] createTimeline crashed for ${safeId}:', eCT_${safeId} && eCT_${safeId}.message); } catch (e2_${safeId}) {}
      }
      if (tl_${safeId}) {
${settled ? `        // SETTLED: play only the [${SETTLE_PRE}, ${SETTLE_PRE + duration}] window of the
        // component's clock -- entrances already resolved, cut lands on
        // standing content. tweenFromTo scrubs the child deterministically
        // under the seek-driven master (loops inside keep advancing).
        try {
          tl_${safeId}.data = '__mp_scrubbed';   // exempt from the orphan-fold below
          master.add(tl_${safeId}.tweenFromTo(${SETTLE_PRE}, ${SETTLE_PRE + duration}, { ease: 'none' }), 0);
        } catch (eSW_${safeId}) { tl_${safeId}.data = null; master.add(tl_${safeId}, 0); }`
    : `        // MICRO-SHOT compression: component entrances are authored for 4-8s
        // scenes; a sub-1.4s editorial hard cut would spend its whole life
        // mid-entrance (measured: sub-second shots sampled as empty frames).
        // Speed the component's timeline so content lands in the first ~40%
        // of the shot -- the fast-cut grammar's rule is visible-from-frame-1.
        var __dur_${safeId} = (typeof ctx !== 'undefined' && ctx && ctx.duration) || 0;
        if (__dur_${safeId} > 0 && __dur_${safeId} <= 1.4) {
          try { tl_${safeId}.timeScale(Math.max(1, 2.2 / __dur_${safeId})); } catch (eTS_${safeId}) {}
        }
${carryLead ? `        // CARRIED: this component rides a travelling wrapper entrance, so play
        // only the [${carryLead}, ${carryLead + duration}] window of its clock -- its own reveal
        // resolved off-frame and it arrives already formed. Same tweenFromTo
        // scrub as SETTLED, which is deterministic under the seek-driven master.
        try {
          tl_${safeId}.data = '__mp_scrubbed';   // exempt from the orphan-fold below
          master.add(tl_${safeId}.tweenFromTo(${carryLead}, ${carryLead + duration}, { ease: 'none' }), 0);
        } catch (eCW_${safeId}) { tl_${safeId}.data = null; master.add(tl_${safeId}, 0); }`
    : `        master.add(tl_${safeId}, 0);`}`}
      }
    }
  })();`;
}

/**
 * Load GSAP source from the local gsap directory.
 * Falls back to a CDN URL in script tag if local files not found.
 */
/**
 * Load the vendored three.js bundle (a single IIFE that defines global THREE
 * plus the addons we bundled: EffectComposer, RenderPass, UnrealBloomPass,
 * ShaderPass, RoundedBoxGeometry). Returns "" if the bundle is absent, so
 * scenes without WebGL components are unaffected.
 */
export async function loadLottieSource(lottieDir: string): Promise<string> {
  const filePath = path.join(lottieDir, "lottie_svg.min.js");
  try {
    return await fs.readFile(filePath, "utf-8");
  } catch {
    console.warn(`lottie player bundle not found: ${filePath}`);
    return "";
  }
}

/** Inline a lottie-accent's animation JSON into its data at assembly time.
 *  data.asset names a curated file in components/shared/lottie/; data.src is
 *  an /assets/ path to an uploaded .json. Embedding the JSON (instead of the
 *  component fetching it) keeps file:// frame capture deterministic and
 *  network-free. No-op if neither resolves -- the component warns at runtime. */
export async function inlineLottieAnimation(data: Record<string, any>): Promise<Record<string, any>> {
  if (data.animation) return data;
  try {
    let jsonPath: string | null = null;
    if (typeof data.asset === "string" && data.asset) {
      const safe = data.asset.replace(/[^a-z0-9-]/gi, "");
      const thisDir = path.dirname(fileURLToPath(import.meta.url));
      jsonPath = path.join(thisDir, "..", "components", "shared", "lottie", `${safe}.json`);
    } else if (typeof data.src === "string" && data.src.startsWith("/assets/")) {
      const m = data.src.match(/^\/assets\/([^/]+)\/(.+)$/);
      if (m) jsonPath = path.join(config.dataDir, m[1], m[2].startsWith("projects/") ? m[2] : path.join("brand-kit", "assets", m[2].replace(/^brand-kit\//, "")));
    }
    if (!jsonPath) return data;
    const parsed = JSON.parse(await fs.readFile(jsonPath, "utf-8"));
    if (parsed && typeof parsed.fr === "number") return { ...data, animation: parsed };
  } catch (e: any) {
    console.warn(`lottie-accent: could not inline animation (asset=${data.asset || data.src}): ${e?.message || e}`);
  }
  return data;
}

export async function loadThreeSource(threeDir: string): Promise<string> {
  const filePath = path.join(threeDir, "three.min.js");
  try {
    return await fs.readFile(filePath, "utf-8");
  } catch {
    console.warn(`three.js bundle not found: ${filePath}`);
    return "";
  }
}

export async function loadGsapSource(gsapDir: string): Promise<string> {
  const files = [
    "gsap.min.js",
    "SplitText.min.js",
    "CustomEase.min.js",
    "CustomBounce.min.js",
    "CustomWiggle.min.js",
    "EasePack.min.js",
    "MorphSVGPlugin.min.js",
    "DrawSVGPlugin.min.js",
    "ScrambleTextPlugin.min.js",
  ];
  const sources: string[] = [];

  for (const file of files) {
    const filePath = path.join(gsapDir, file);
    try {
      const content = await fs.readFile(filePath, "utf-8");
      sources.push(`// ── ${file} ──\n${content}`);
    } catch {
      // If local file not available, we'll use a stub that warns
      console.warn(`GSAP file not found: ${filePath}`);
    }
  }

  if (sources.length === 0) {
    // Fallback: return a minimal stub that creates a no-op gsap object
    // This shouldn't happen in production
    return `
console.warn("GSAP not loaded -- using stub");
var gsap = {
  timeline: function(opts) {
    return {
      paused: true,
      to: function() { return this; },
      from: function() { return this; },
      set: function() { return this; },
      add: function() { return this; },
      time: function() { return this; },
      duration: function() { return 0; }
    };
  },
  to: function() {},
  from: function() {},
  set: function() {}
};`;
  }

  return sources.join("\n\n");
}

/**
 * Load shared script utilities (cursor, typing, camera, script-runner).
 * These are plain .js files that get inlined into the assembled HTML
 * alongside GSAP, making them available to all component scripts.
 */
export async function loadSharedUtilities(): Promise<string> {
  // Resolve path relative to this source file's location in the repo
  const thisDir = path.dirname(fileURLToPath(import.meta.url));
  const sharedDir = path.join(thisDir, "..", "components", "shared");

  const sharedFiles = ["cursor.js", "typing.js", "camera.js", "script-runner.js", "spring-presets.js", "parallax.js", "text-effects.js", "video-sync.js", "atmosphere.js", "motion-physics.js", "hand-motifs.js", "capture-performance.js", "activity-feed.js", "lead-score.js", "samples.js", "icons.js"];
  const sources: string[] = [];

  for (const file of sharedFiles) {
    try {
      const content = await fs.readFile(path.join(sharedDir, file), "utf-8");
      sources.push(`// ── shared/${file} ──\n${content}`);
    } catch {
      // Shared utilities are optional; warn but don't fail
      console.warn(`Shared utility not found: ${file}`);
    }
  }

  return sources.join("\n\n");
}
