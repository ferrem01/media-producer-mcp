/**
 * Preview SPA - single HTML string export.
 *
 * Light-themed video player style preview for media-producer-mcp.
 * Vanilla JS, no build step, no framework.
 */

import { QUOTIENT_CSS } from "../quotient-theme.js";
import { DEFAULT_MOTION } from "../core/generated-take.js";
import { FILM_CAMERAS, SHOT_MOVES } from "../core/shot-camera.js";

export function getPreviewHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Studio — Media Producer</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap">
<style>
${QUOTIENT_CSS}
  *, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }
  html, body {
    width: 100%; height: 100%;
    font-family: var(--font-sans);
    background: var(--core-panel-bg);
    color: var(--content-primary);
    overflow: hidden;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }
  /* Thin, quiet scrollbars everywhere chrome allows them. */
  ::-webkit-scrollbar { width: 8px; height: 8px; }
  ::-webkit-scrollbar-thumb { background: var(--gray-50); border-radius: 4px; }
  ::-webkit-scrollbar-thumb:hover { background: var(--gray-100); }
  ::-webkit-scrollbar-track { background: transparent; }

  /* Layout */
  #app {
    display: grid;
    grid-template-rows: 48px 1fr auto;
    grid-template-columns: 232px 1fr;
    height: 100vh;
  }

  /* WATCH MODE (?view=watch): the player alone, full screen, on black --
     no scene list, inspector, lanes or editing controls. */
  body.watch-mode #app { grid-template-columns: 1fr; grid-template-rows: 44px 1fr auto; height: 100vh; height: 100dvh; background: #000; }
  body.watch-mode header { background: #000; }
  body.watch-mode header h1, body.watch-mode .hdr-sep, body.watch-mode .header-controls { display: none !important; }
  body.watch-mode #project-name { color: #fff; pointer-events: none; }
  body.watch-mode #hdr-tags { display: none; }
  body.watch-mode #sidebar, body.watch-mode #inspector, body.watch-mode #draft-footer, body.watch-mode #tl-resizer,
  body.watch-mode .tl-zoom-seg, body.watch-mode #lane-gutter, body.watch-mode #rate-badge, body.watch-mode #vol-control,
  body.watch-mode #timeline-track > :not(#timeline-slider), body.watch-mode #job-pill, body.watch-mode #rendering-banner,
  body.watch-mode #prompter-bar, body.watch-mode #booth-overlay { display: none !important; }
  body.watch-mode #main { grid-column: 1 / -1; border: 0; border-radius: 0; box-shadow: none; background: #000; }
  body.watch-mode #preview-iframe { box-shadow: none; }
  body.watch-mode #watch-tap { position: absolute; inset: 0; z-index: 6; cursor: pointer; }
  body.watch-mode #preview-placeholder { position: relative; z-index: 7; color: #bbb; }
  body.watch-mode #playback-bar { height: auto !important; min-height: 0 !important; display: flex; align-items: center; gap: 12px;
    padding: 8px 14px calc(10px + env(safe-area-inset-bottom)); background: #000; border: 0; }
  body.watch-mode #transport-left { display: flex; align-items: center; gap: 10px; width: auto !important; }
  /* The bar is exactly the screen's width: the editor's zoomed track (width
     = zoom x 100%, scrolled) ran the scrubber off the right edge on a phone. */
  body.watch-mode #playback-bar { width: 100%; max-width: 100vw; box-sizing: border-box; overflow: hidden; }
  body.watch-mode #slider-wrap { overflow-x: hidden !important; width: auto !important; max-width: 100%; }
  body.watch-mode #timeline-track { width: 100% !important; min-width: 0 !important; left: 0 !important; transform: none !important; }
  body.watch-mode #slider-wrap { flex: 1; min-width: 0; position: relative; display: block; height: auto !important;
    background: transparent !important; border: 0 !important; box-shadow: none !important; padding: 0 !important; overflow: visible !important; }
  body.watch-mode #timeline-track { position: relative; height: 28px !important; min-height: 0 !important; }
  body.watch-mode #timeline-track { background: transparent !important; border: 0 !important; box-shadow: none !important; overflow: visible !important; }
  body.watch-mode #timeline-slider { position: absolute; left: 0; right: 0; top: 50%; transform: translateY(-50%); width: 100%; margin: 0; opacity: 1;
    height: 4px; border-radius: 2px; background: linear-gradient(to right, #fff var(--p, 0%), rgba(255,255,255,.3) var(--p, 0%)); }
  body.watch-mode #timeline-slider::-webkit-slider-runnable-track { height: 4px; background: transparent; }
  body.watch-mode #timeline-slider::-moz-range-track { height: 4px; background: transparent; }
  body.watch-mode #timeline-slider::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 16px; height: 16px; margin-top: -6px; border-radius: 50%; background: #fff; border: 0; opacity: 1; }
  body.watch-mode #timeline-slider::-moz-range-thumb { width: 16px; height: 16px; border-radius: 50%; background: #fff; border: 0; opacity: 1; }
  body.watch-mode .time-display, body.watch-mode #time-cur, body.watch-mode #time-total { color: #fff; }

  /* Header */
  /* The top bar: Quotient's 48px bar on the canvas -- transparent, no
     blur, no rule; the white panels below carry the depth. */
  header {
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 0 16px 0 12px;
    background: transparent;
    z-index: 10;
  }
  header h1 { font-size: 14px; font-weight: 500; color: var(--content-primary); white-space: nowrap; letter-spacing: -0.01em;
    display: flex; align-items: center; gap: 8px; }
  /* Wordmark tile: near-black, like the app's primary. */
  header h1::before { content: ''; width: 18px; height: 18px; border-radius: 6px; flex: none;
    background: var(--surface-action); box-shadow: var(--shadow-weak); }
  .header-controls {
    display: flex; align-items: center; gap: 8px; margin-left: auto;
  }
  /* The film's name, renamed in place: plain text until you click it, then
     the same focus ring as a Plan cell. It replaced the project picker --
     switching films is Home's job (the Films arrow). */
  .hdr-sep { color: var(--content-tertiary); font-size: 14px; margin: 0 -8px; }
  .hdr-name {
    font: 500 14px/20px var(--font-sans); color: var(--content-primary); letter-spacing: -0.01em;
    min-width: 40px; max-width: 44vw; padding: 3px 6px; border-radius: 6px; outline: none; cursor: text;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .hdr-name:hover { background: var(--surface-secondary); }
  .hdr-name:focus { background: var(--surface-primary); box-shadow: 0 0 0 1.5px var(--accent-blue); text-overflow: clip; }
  .hdr-name:empty::before { content: attr(data-ph); color: var(--content-tertiary); }
  .hdr-name.saving { opacity: .6; }
  .hdr-name.failed { box-shadow: 0 0 0 1.5px #dc2626; }
  /* The film's tags, after its name: the same free-form tags as the Films
     cards. A chip opens the Films page filtered to it; x removes it. */
  .hdr-tags { display: flex; align-items: center; gap: 4px; min-width: 0; flex-wrap: nowrap; overflow: hidden; }
  .htag { display: inline-flex; align-items: center; gap: 2px; font-size: 11px; line-height: 18px; padding: 0 7px;
    border: 1px solid var(--border-secondary); border-radius: 999px; color: var(--content-secondary); cursor: pointer; white-space: nowrap; }
  .htag:hover { border-color: var(--accent-blue); color: var(--content-primary); }
  .htag .x { display: none; opacity: .6; padding-left: 2px; }
  .htag:hover .x { display: inline; }
  .htag .x:hover { opacity: 1; }
  .hdr-addtag { font: inherit; font-size: 11px; line-height: 18px; padding: 0 7px; border: 1px dashed var(--border-secondary);
    border-radius: 999px; background: none; color: var(--content-tertiary); cursor: pointer; white-space: nowrap; }
  .hdr-addtag:hover { color: var(--content-primary); border-color: var(--accent-blue); }
  .hdr-taginput { font: inherit; font-size: 12px; width: 150px; padding: 1px 8px; border: 1px solid var(--accent-blue);
    border-radius: 999px; outline: none; background: var(--surface-primary); }
  .header-controls label { font-size: 12px; font-weight: 500; color: var(--content-secondary); }
  .header-controls input, .header-controls select {
    height: 32px; background: var(--surface-primary); border: 1px solid var(--input); color: var(--content-primary);
    padding: 4px 10px; border-radius: var(--radius); font-size: 13px; font-weight: 400; font-family: inherit;
    outline: none; transition: all 150ms cubic-bezier(.4,0,.2,1);
    box-shadow: var(--shadow-weak);
  }
  .header-controls input:focus, .header-controls select:focus {
    border-color: var(--ring);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--ring) 35%, transparent);
  }
  .header-controls select { min-width: 200px; cursor: pointer; -webkit-appearance: none; appearance: none; padding-right: 28px;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2354545F' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
    background-repeat: no-repeat; background-position: right 8px center; }
  /* Buttons: Quotient's compact button (32px, 13px medium, 12px radius) for
     the dense chrome; the primary is near-black; every button dips 1px on press. */
  .btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 6px;
    height: 32px; padding: 0 12px; border: 1px solid transparent; border-radius: var(--radius);
    font-size: 13px; font-weight: 500; font-family: inherit; line-height: 1; white-space: nowrap;
    cursor: pointer; transition: all 150ms cubic-bezier(.4,0,.2,1); -webkit-appearance: none; appearance: none;
  }
  .btn:active { transform: translateY(1px); }
  .btn:focus-visible { outline: none; border-color: var(--ring); box-shadow: 0 0 0 3px color-mix(in srgb, var(--ring) 35%, transparent); }
  .btn-primary { background: var(--primary); color: var(--primary-foreground); box-shadow: var(--shadow-weak); }
  /* Render button states + edit lock while a render runs (edits made
     mid-render get clobbered by the job's write-back -- lock is load-bearing) */
  #render-btn.rendering { background: var(--content-secondary); cursor: default; opacity: 0.9; }
  #render-btn.failed { background: var(--destructive); }
  #download-btn.stale::after { content: ''; display: inline-block; width: 7px; height: 7px; border-radius: 50%;
    background: var(--orange-400); margin-left: 6px; vertical-align: 1px; }
  #render-menu { position: fixed; z-index: 200; background: #fff; border: 1px solid var(--border-secondary); border-radius: var(--radius);
    box-shadow: 0 8px 24px rgb(44 51 69 / 0.14); padding: 4px; display: none; }
  #render-menu button { display: block; width: 100%; text-align: left; border: none; background: none;
    font-size: 12px; padding: 7px 12px; border-radius: var(--radius-sm); cursor: pointer; color: var(--content-primary); }
  #render-menu button:hover { background: var(--surface-tertiary); }
  #share-pop { position: fixed; z-index: 200; width: 360px; background: #fff; border: 1px solid var(--border-secondary); border-radius: var(--radius);
    box-shadow: 0 8px 24px rgb(44 51 69 / 0.14); padding: 12px; display: none; font-size: 12px; color: var(--content-primary); }
  #share-pop h4 { margin: 0 0 4px; font-size: 13px; }
  #share-pop .sp-note { color: var(--content-secondary); margin: 0 0 10px; line-height: 1.4; }
  #share-pop .sp-note.stale { color: var(--orange-500, #c2410c); }
  #share-pop .sp-row { display: flex; gap: 6px; align-items: center; margin-top: 8px; }
  #share-pop .sp-row input { flex: 1; min-width: 0; font-size: 12px; padding: 5px 7px; border: 1px solid var(--border-secondary); border-radius: var(--radius-sm); background: var(--surface-secondary, #f7f7f9); }
  #share-pop .sp-row button, #share-pop .sp-create { font-size: 12px; padding: 5px 9px; border-radius: var(--radius-sm); cursor: pointer; border: 1px solid var(--border-secondary); background: #fff; }
  #share-pop .sp-create { width: 100%; background: var(--blue-500, #2563eb); color: #fff; border-color: transparent; font-weight: 600; padding: 7px 10px; }
  #share-pop .sp-meta { color: var(--content-tertiary); font-size: 11px; margin-top: 3px; }
  #rendering-banner { display: none; position: fixed; top: 48px; left: 0; right: 0; z-index: 90;
    background: #eff6ff; border-bottom: 1px solid var(--blue-200); color: var(--blue-500); font-size: 12px; font-weight: 500;
    text-align: center; padding: 5px 0; }
  body.mp-rendering #rendering-banner { display: block; }
  body.mp-rendering #slider-wrap, body.mp-rendering #lane-gutter, body.mp-rendering #inspector,
  body.mp-rendering .scene-sb-btn, body.mp-rendering #booth-btn, body.mp-rendering #inspect-btn {
    pointer-events: none; opacity: 0.55; }
  .btn-primary:hover { background: color-mix(in srgb, var(--primary) 90%, transparent); }
  .btn-secondary { background: var(--surface-primary); color: var(--content-primary); border: 1px solid var(--border-secondary); box-shadow: var(--shadow-weak); }
  .btn-secondary:hover { background: var(--accent); }
  /* Render is a split button: main action + options caret share one pill. */
  #render-btn { border-radius: var(--radius) 0 0 var(--radius); }
  /* The caret hides while a render runs (and on failure) -- the primary is
     alone then and gets its full pill back, not a squared 'cut off' edge. */
  #render-btn.rendering, #render-btn.failed { border-radius: var(--radius); }
  #render-menu-btn { border-radius: 0 var(--radius) var(--radius) 0; padding: 0 8px; margin-left: -7px;
    box-shadow: var(--shadow-weak); border-left: 1px solid rgba(255,255,255,0.28); }
  .btn:disabled { opacity: 0.5; cursor: not-allowed; }

  /* Narration booth (Mode B): bottom-right card so the film stays watchable
     while recording. */
  #booth-overlay { position: fixed; inset: 0; display: none; align-items: flex-end; justify-content: flex-end; padding: 20px 20px 76px; pointer-events: none; z-index: 300; }
  #booth-card { pointer-events: auto; width: 320px; background: #ffffff; border: 1px solid var(--border-secondary); border-radius: 14px; box-shadow: 0 12px 40px rgba(0,0,0,0.18); padding: 16px; font-size: 12.5px; color: var(--content-primary); }
  #booth-card h3 { font-size: 13px; font-weight: 600; margin-bottom: 6px; display: flex; align-items: center; gap: 6px; }
  #booth-card p { color: var(--content-secondary); line-height: 1.5; margin-bottom: 10px; }
  #booth-card .booth-row { display: flex; gap: 8px; margin-top: 10px; }
  /* Draft-in-progress: indeterminate sweep -- honest about not knowing the
     total, alive enough that minutes never read as a hang. */
  .booth-draft-bar { position: relative; height: 4px; border-radius: 2px; background: var(--border-secondary); overflow: hidden; margin-top: 10px; }
  .booth-draft-fill { position: absolute; top: 0; bottom: 0; width: 34%; border-radius: 2px; background: linear-gradient(90deg, var(--blue-300), var(--accent-blue)); animation: booth-sweep 1.6s ease-in-out infinite; }
  @keyframes booth-sweep { 0% { left: -34%; } 100% { left: 100%; } }
  #booth-card .booth-row .btn { flex: 1; padding: 8px 10px; }
  .booth-count { font-size: 64px; font-weight: 700; text-align: center; padding: 18px 0; color: var(--accent-blue); font-variant-numeric: tabular-nums; }
  .booth-live { display: flex; align-items: center; gap: 8px; font-weight: 600; font-variant-numeric: tabular-nums; }
  .booth-dot { width: 10px; height: 10px; border-radius: 50%; background: var(--destructive); animation: boothPulse 1.2s ease-in-out infinite; }
  @keyframes boothPulse { 0%,100% { opacity: 1; } 50% { opacity: 0.35; } }
  #booth-card audio { width: 100%; margin: 8px 0 2px; }
  #booth-card textarea { width: 100%; box-sizing: border-box; height: 180px; font: 11px/1.5 'JetBrains Mono', monospace; border: 1px solid var(--border-tertiary); border-radius: var(--radius); padding: 8px; resize: vertical; }

  /* Teleprompter: bottom-center, above the playback bar, out of the film's way. */
  #prompter-bar { position: fixed; left: 50%; transform: translateX(-50%); bottom: 96px; width: min(760px, 68vw); background: rgba(15,18,32,0.9); color: #fff; border-radius: 12px; padding: 14px 22px; z-index: 290; display: none; text-align: center; box-shadow: 0 10px 32px rgba(0,0,0,0.35); }
  #prompter-cur { font-size: 19px; font-weight: 600; line-height: 1.45; min-height: 27px; }
  #prompter-next { font-size: 13.5px; color: rgba(255,255,255,0.55); margin-top: 6px; line-height: 1.4; }

  /* Sidebar - spans rows 2 and 3. Transparent on the canvas, like the
     app's nav; the scene list is the nav. */
  #sidebar {
    grid-row: 2 / 4;
    background: transparent;
    border-right: 0;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    padding: 0 8px 8px 10px;
  }
  .sidebar-header {
    font-size: 12px; font-weight: 500; text-transform: none;
    letter-spacing: 0; color: var(--content-tertiary);
    padding: 14px 8px 6px;
  }
  /* A scene row is a nav item: 12px radius, white with a faint border and
     shadow-soft when active, white on hover. */
  .scene-item {
    display: flex; align-items: center; gap: 9px;
    padding: 6px 8px; cursor: pointer; font-size: 13px;
    transition: all 150ms cubic-bezier(.4,0,.2,1);
    background: transparent;
    border: 1px solid transparent;
    border-radius: var(--radius);
    margin: 1px 0;
    color: var(--content-secondary);
  }
  .scene-item:hover { background: var(--surface-primary); color: var(--content-primary); }
  .scene-prov { display: inline-block; margin-right: 5px; font-size: 10px; line-height: 1; vertical-align: 1px; cursor: help; }
  .scene-prov.sp-template { color: var(--accent-turquoise); }
  .scene-prov.sp-composition { color: var(--accent-blue); }
  .scene-prov.sp-custom { color: var(--orange-400); }
  .scene-item.active {
    background: var(--surface-primary);
    color: var(--content-primary);
    border-color: var(--border-secondary);
    box-shadow: var(--shadow-soft);
  }
  .scene-item.active .scene-thumb { box-shadow: 0 0 0 2px var(--surface-action); border-color: transparent; }
  .scene-thumb {
    width: 56px; height: 32px;
    border-radius: 6px; background: var(--border-secondary);
    border: 1px solid var(--border-secondary);
    flex-shrink: 0; overflow: hidden;
    position: relative;
    box-shadow: 0 1px 2px rgb(44 51 69 / 0.06);
    transition: box-shadow 0.15s ease;
  }
  .scene-thumb iframe {
    width: 1920px; height: 1080px;
    transform: scale(0.03333);
    transform-origin: top left;
    border: none; pointer-events: none;
    position: absolute; top: 0; left: 0;
  }
  .scene-info { flex: 1; min-width: 0; }
  .scene-label {
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    font-size: 13px; font-weight: 500; color: inherit; line-height: 18px;
  }
  .scene-dur {
    font-size: 12px; color: var(--content-tertiary); font-variant-numeric: tabular-nums;
    padding: 0; border-radius: 0; background: none;
    display: inline-block; cursor: pointer;
  }
  .scene-dur:hover { color: var(--content-primary); text-decoration: underline; text-underline-offset: 3px; }
  .scene-dur-input {
    width: 44px; font-size: 10px; border: 1px solid var(--accent-blue); border-radius: var(--radius-sm);
    padding: 0 3px; outline: none; background: #fff; color: var(--content-primary);
  }
  .scene-meta-row { margin-top: 2px; display: flex; align-items: center; flex-wrap: wrap; gap: 6px; min-height: 18px; }
  .empty-state {
    display: flex; align-items: center; justify-content: center;
    height: 100%; color: var(--content-tertiary); font-size: 12px; text-align: center; padding: 16px;
  }

  /* Main: the white core panel, rounded on its left corners, on the canvas. */
  #main {
    display: flex; flex-direction: column; overflow: hidden;
    background: var(--surface-primary);
    border: 1px solid var(--border-secondary);
    border-right: 0;
    border-radius: var(--radius-xl) 0 0 var(--radius-xl);
    box-shadow: var(--shadow-soft);
  }
  #preview-container {
    flex: 1; display: flex; align-items: center; justify-content: center;
    position: relative; overflow: hidden;
  }
  .preview-wrapper { position: relative; }
  #preview-iframe {
    background: #000; border: none;
    transition: opacity 0.15s ease;
    box-shadow: 0 1px 2px rgb(44 51 69 / 0.10), 0 12px 32px rgb(44 51 69 / 0.14), 0 0 0 1px rgb(44 51 69 / 0.06);
    border-radius: var(--radius-md);
    transform-origin: top left;
  }
  /* PAINT CONTAINMENT: the preview is a 1920x1080 iframe scaled down, and
     overflow:hidden + border-radius alone does not clip 3D-transformed
     layers in Chromium (a tilted float screencast-frame and its lifted
     callout): measured in Arc, the cream scene document flashed over the
     whole timeline dock at the frame the recording flipped dark.
     clip-path + contain:paint clip composited descendants too. */
  .preview-wrapper { overflow: hidden; border-radius: var(--radius-md);
    clip-path: inset(0 round var(--radius-md)); contain: paint; isolation: isolate; }
  .no-scene { color: var(--content-tertiary); font-size: 13px; text-align: center; }

  /* Playback controls */
  #playback-bar {
    position: relative;
    display: flex; align-items: center; gap: 10px;
    padding: 12px 16px 14px;
    background: var(--surface-primary);
    border-top: 1px solid var(--border-secondary);
  }
  /* Timeline resizer: grab the seam above the strip; the player re-fits. */
  #tl-resizer { position: absolute; top: -4px; left: 0; right: 0; height: 9px; cursor: ns-resize; z-index: 55; }
  #tl-resizer::after { content: ''; position: absolute; left: 50%; top: 3px; width: 44px; height: 4px;
    transform: translateX(-50%); border-radius: 2px; background: var(--gray-50); opacity: 0; transition: opacity 0.12s ease; }
  #tl-resizer:hover::after, #tl-resizer.dragging::after { opacity: 1; background: var(--blue-300); }
  .play-btn {
    width: 32px; height: 32px;
    background: var(--primary);
    border: none; border-radius: 50%; cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    flex-shrink: 0; transition: all 150ms cubic-bezier(.4,0,.2,1);
    box-shadow: var(--shadow-weak);
  }
  .play-btn:hover { background: color-mix(in srgb, var(--primary) 90%, transparent); }
  .play-btn:active { transform: translateY(1px); }
  .play-btn:disabled { opacity: 0.4; cursor: not-allowed; }
  .play-btn svg { fill: var(--primary-foreground); }
  #slider-wrap { position: relative; flex: 1; height: 122px; overflow-x: auto; overflow-y: hidden; scrollbar-width: none;
    background: var(--surface-secondary); border: 1px solid var(--border-secondary); border-radius: var(--radius-md); }
  #slider-wrap::-webkit-scrollbar { display: none; }
  #timeline-track { position: relative; height: 100%; min-width: 100%; width: 100%; }
  /* Fixed lane gutter: one icon per visible lane, stationary at the left of
     the timeline no matter where the track is scrolled. NO align-self
     override: the gutter and #slider-wrap are the same height (y.total), so
     both must use the row's centered alignment -- pinning the gutter to
     flex-start while the wrap centered made every icon ride high whenever
     the lane stack was shorter than the transport controls (the bare
     screen-only timeline). */
  #lane-gutter { position: relative; width: 22px; flex: none; }
  .lg-ic { position: absolute; left: 2px; width: 16px; height: 16px; color: var(--content-tertiary); }
  .lg-ic svg { width: 16px; height: 16px; display: block; }
  /* Lane beds: each track paints on its own surface so the layers read as
     layers; the ruler band on top is visually a different kind of thing. */
  .lane-bed { position: absolute; left: 0; right: 0; pointer-events: none; box-sizing: border-box; }
  .lane-bed.ruler { background: linear-gradient(180deg, var(--surface-tertiary), var(--gray-25)); border-bottom: 1px solid var(--border-tertiary); }
  .lane-bed.screen { background: rgb(143 143 159 / 0.07); border: 1px solid rgb(143 143 159 / 0.20); border-radius: var(--radius-sm); }
  .lane-bed.speaker { background: rgb(45 99 225 / 0.05); border: 1px solid rgb(45 99 225 / 0.18); border-radius: var(--radius-sm); }
  .lane-bed.music { background: rgb(143 143 159 / 0.08); border: 1px solid rgb(143 143 159 / 0.16); border-radius: 5px; pointer-events: auto; cursor: pointer; }
  .lane-bed.music:hover { background: rgb(45 99 225 / 0.08); border-color: rgb(45 99 225 / 0.3); }
  .audio-lane-seg.music { cursor: pointer; }
  #lane-gutter .lg-ic.lg-music { cursor: pointer; }
  #lane-gutter .lg-ic.lg-fx { cursor: pointer; }
  #lane-gutter .lg-ic.lg-fx:hover { color: var(--purple-500); }
  /* A sound is a moment, not a span: its block keeps a readable minimum so
     the name shows, whatever the zoom. */
  .fx-seg.fx-sfx { background: #fef3c7; color: #92400e; box-shadow: inset 0 0 0 1px rgba(217,119,6,0.35); min-width: 58px; }
  .lane-bed.comps { background: transparent; border: none; }
  /* Components band: every scene's cast as lane-packed micro-bars, always
     visible (no click-into-scene needed). Rows cap at 4; a "+N" chip covers
     the overflow and opens focus mode. */
  #comp-lane { position: absolute; left: 0; right: 0; pointer-events: none; }
  /* Filmstrip lane: each scene's poster frame stretched across its segment. */
  #film-lane { position: absolute; left: 0; right: 0; pointer-events: none; }
  .film-cell { position: absolute; top: 0; height: 100%; overflow: hidden; border-radius: 5px;
    background: var(--surface-tertiary); border: 1px solid rgb(44 51 69 / 0.10); pointer-events: auto; cursor: pointer;
    box-sizing: border-box; }
  .film-cell img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .film-cell:hover { box-shadow: 0 0 0 1.5px rgb(45 99 225 / 0.55); z-index: 2; }
  .film-cell.active { box-shadow: 0 0 0 2px var(--accent-blue); z-index: 2; }
  /* Scene resize: grab the poster's right edge and pull. */
  .film-edge { position: absolute; right: 0; top: 0; bottom: 0; width: 8px; cursor: ew-resize;
    border-radius: 0 5px 5px 0; }
  .film-cell:hover .film-edge { background: linear-gradient(90deg, transparent, rgb(45 99 225 / 0.45)); }
  .film-cell.resizing { overflow: visible; box-shadow: 0 0 0 2px var(--accent-blue); z-index: 5; }
  .film-cell.resizing .film-edge { background: rgb(45 99 225 / 0.65); }
  .film-edge-chip { position: absolute; top: -24px; right: 0; background: var(--gray-950); color: #fff;
    font: 600 10px Inter, sans-serif; padding: 3px 8px; border-radius: var(--radius-sm); white-space: nowrap;
    pointer-events: none; z-index: 6; }
  /* Scene blocks: zebra containers grouping each scene's component bars. */
  .scene-blk { position: absolute; box-sizing: border-box; pointer-events: auto; cursor: pointer;
    border-right: 1px solid rgb(44 51 69 / 0.06); }
  .scene-blk.odd { background: rgb(45 99 225 / 0.045); }
  .scene-blk:hover { background: rgb(45 99 225 / 0.08); }
  .comp-bar { position: absolute; height: 12px; border-radius: 5px; pointer-events: auto; cursor: pointer;
    box-sizing: border-box; overflow: hidden; opacity: 0.85; }
  .comp-bar:hover { opacity: 1; box-shadow: 0 0 0 1.5px rgb(23 23 27 / 0.35); z-index: 3; }
  .comp-bar.comp-active { opacity: 1; box-shadow: 0 0 0 1.5px var(--blue-500); z-index: 3; }
  .comp-bar.comp-custom { background-image: repeating-linear-gradient(135deg, rgba(255,255,255,0.35) 0 3px, transparent 3px 6px); }
  .comp-bar-label { display: block; font-size: 9px; line-height: 12px; font-weight: 600; color: #ffffff;
    padding: 0 4px; white-space: nowrap; overflow: hidden; text-overflow: clip; letter-spacing: 0.02em;
    text-shadow: 0 0 2px rgba(0,0,0,0.25); pointer-events: none; }
  .comp-more { position: absolute; height: 12px; border-radius: 5px; pointer-events: auto; cursor: pointer;
    background: var(--border-secondary); border: 1px solid var(--border-tertiary); color: var(--content-secondary); font-size: 9px; line-height: 10px;
    font-weight: 700; text-align: center; box-sizing: border-box; }
  .comp-more:hover { background: var(--border-tertiary); }
  /* The playhead: one line through every lane, driven by the master clock. */
  #playhead-line { position: absolute; top: 22px; bottom: 0; width: 1.5px; background: var(--accent-blue); opacity: 0.45; z-index: 40; pointer-events: none; }
  /* Audio lanes under the scrubber: music coverage + voiceover clip windows. */
  #audio-lanes { position: absolute; left: 0; right: 0; top: 86px; height: 10px; pointer-events: none; }
  .audio-lane-seg { position: absolute; height: 4px; border-radius: 2px; pointer-events: auto; }
  .audio-lane-seg.music { top: 0; height: 6px; background: linear-gradient(90deg, rgb(45 99 225 / 0.15), rgb(45 99 225 / 0.55) 12%, rgb(45 99 225 / 0.55)); }
  .audio-lane-seg.voiceover { top: 5px; background: var(--orange-400); opacity: 0.75; }
  .audio-lane-seg.sfx { top: 5px; background: var(--green-500); opacity: 0.6; }
  #timeline-slider {
    position: absolute; left: 0; top: 66px; width: 100%; -webkit-appearance: none; appearance: none;
    height: 22px; background: transparent;
    outline: none; cursor: pointer; margin: 0; z-index: 4;
  }
  #timeline-slider::-webkit-slider-runnable-track { height: 22px; background: transparent; }
  #timeline-slider::-moz-range-track { height: 22px; background: transparent; }
  /* Beat/scene markers over the timeline: scene cuts are strong ticks, beats are soft ticks. */
  /* Our own scrubber line: a plain div at the ruler's exact center --
     the native slider track's vertical placement is browser lottery. */
  #ruler-line { position: absolute; left: 0; right: 0; top: 10px; height: 2px; border-radius: 1px;
    background: #bfc7d6; z-index: 3; pointer-events: none; }
  #beat-ticks { position: absolute; left: 0; right: 0; top: 66px; height: 5px; pointer-events: none; }
  .beat-tick { position: absolute; top: 50%; width: 1px; height: 9px; transform: translateY(-50%); background: #b3bdf7; opacity: 0.8; border-radius: 1px; }
  .beat-tick.scene-cut { width: 2px; height: 15px; background: var(--accent-blue); opacity: 1; }
  /* Camera-move pills on the scrubber: one clickable pill per zoom/pan/rotate. */
  #cam-pills { position: absolute; left: 0; right: 0; top: 52px; height: 16px; pointer-events: none; }
  .cam-pill {
    position: absolute; top: -3px; transform: translateX(-50%);
    width: 15px; height: 15px; border-radius: 50%;
    background: var(--accent-blue); color: #fff; border: 1.5px solid #fff;
    font-size: 9px; line-height: 12px; text-align: center;
    cursor: pointer; pointer-events: auto; box-sizing: border-box;
    box-shadow: 0 1px 4px rgb(45 99 225 / 0.45);
    transition: transform 0.1s ease;
    /* Above the (invisible, 18px-tall) scrub input z:4 and the playhead
       line z:5 -- below them the pill is visually buried and unclickable. */
    z-index: 6;
  }
  .cam-pill:hover { transform: translateX(-50%) scale(1.3); }
  .cam-pill.active { background: #312e81; transform: translateX(-50%) scale(1.3); }
  /* Effects lane: zooms/pans/rotates/callouts as DURATION blocks -- how
     long each effect is in force, not just where it starts. */
  #fx-lane { position: absolute; left: 0; right: 0; height: 32px; pointer-events: auto; cursor: copy; }
  .fx-seg { position: absolute; top: 3px; height: 26px; box-sizing: border-box; border-radius: 4px;
    border: 1px solid #fff; background: #ddd6fe; color: var(--purple-500);
    box-shadow: inset 0 0 0 1px rgba(124,58,237,0.28);
    font-size: 11px; font-weight: 600; line-height: 24px; padding: 0 5px;
    overflow: hidden; white-space: nowrap; pointer-events: auto; cursor: pointer; }
  .fx-seg:hover { box-shadow: 0 0 0 1.5px #7c3aed, inset 0 0 0 1px rgba(124,58,237,0.28); }
  .fx-seg.active { box-shadow: 0 0 0 1.5px var(--purple-500), inset 0 0 0 1px rgba(124,58,237,0.4); }
  /* Parallel effects: blocks that overlap in time split the bar height --
     each concurrent effect gets a skinnier bar so parallelism is visible
     in the lane itself (top/height are set inline per block). */
  .fx-seg.fx-thin { font-size: 9px; line-height: 11px; padding: 0 4px; border-radius: 3px; }
  /* Open-ended effect (no return): fades out instead of hard-stopping --
     the effect stays applied, there is no end to draw. */
  .fx-seg.fx-open { border-right: none; border-top-right-radius: 0; border-bottom-right-radius: 0;
    -webkit-mask-image: linear-gradient(to right, #000 72%, transparent);
    mask-image: linear-gradient(to right, #000 72%, transparent); }
  /* Chapter cards: title overlays drawn on the film -- effects, per Marc's
     ruling ("the scrubber is sacred; a chapter card is an overlay"). */
  .fx-chap { background: #fff; color: #312e81; border: 1.5px solid var(--accent-blue);
    box-shadow: inset 0 0 0 1px rgb(45 99 225 / 0.15); }
  .fx-chap:hover { box-shadow: 0 0 0 1.5px var(--accent-blue); }
  .lane-bed.fx { background: rgba(139,92,246,0.05); border: 1px solid rgba(139,92,246,0.18); border-radius: var(--radius-sm); }
  /* Media lane: each video's source-map as blocks (color = rate). */
  #media-lane { position: absolute; left: 0; right: 0; top: 0; height: 52px; pointer-events: none; }
  .ml-row { position: absolute; left: 0; right: 0; height: 26px; }
  .ml-row-tag { position: absolute; top: -1px; z-index: 3; margin-left: 3px; padding: 0 5px; height: 13px; line-height: 13px;
    font-size: 9px; letter-spacing: 0.02em; color: rgba(255,255,255,0.85); background: rgba(15,17,26,0.72);
    border-radius: 3px; pointer-events: none; max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ml-seg { position: absolute; height: 100%; border-radius: 4px; pointer-events: auto; cursor: pointer; opacity: 0.92; box-sizing: border-box;
    border: 1px solid #fff; box-shadow: inset 0 0 0 1px rgba(0,0,0,0.10);
    font-size: 12px; line-height: 24px; font-weight: 600; color: rgba(255,255,255,0.97); text-align: center; overflow: hidden; white-space: nowrap; }
  .ml-seg.r-plain, .ml-seg.r-freeze { color: var(--content-secondary); }
  .ml-seg:hover { opacity: 1; box-shadow: 0 0 0 1.5px var(--accent-blue); z-index: 2; }
  .ml-seg.r-normal { background: var(--blue-300); }
  .ml-seg.r-fast { background: var(--orange-300); }
  .ml-seg.r-turbo { background: var(--red-300); }
  .ml-seg.r-freeze { background: repeating-linear-gradient(45deg, var(--border-tertiary), var(--border-tertiary) 3px, var(--surface-tertiary) 3px, var(--surface-tertiary) 6px); }
  .ml-seg.r-plain { background: #eff6ff; border: 1px dashed var(--blue-300); }
  /* THE DASHED BLOCK IS AN OPEN SLOT: the board's need, where its file will
     land and when. Click it for the picker; it becomes the footage block
     when the file arrives. */
  .ml-seg.ml-need, .spk-clip.spk-need { background: repeating-linear-gradient(135deg, #fffbeb 0 8px, #fef3c7 8px 16px); border: 1.5px dashed var(--orange-400); color: #7b3306; font: 600 10px/1 var(--font-sans, inherit); display: flex; align-items: center; padding: 0 8px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; opacity: 1; box-shadow: none; }
  .ml-seg.ml-need:hover, .spk-clip.spk-need:hover { border-color: var(--accent-blue); color: var(--accent-blue); }
  /* Timelapse: a SEGMENT type, not an effect -- it maps 1:1 onto a span of
     footage, exactly like every other rate block in this lane. */
  .ml-seg.r-tl { background: repeating-linear-gradient(135deg, var(--accent-blue) 0 6px, var(--blue-300) 6px 12px);
    color: #fff; box-shadow: inset 0 0 0 1.5px var(--blue-500); }
  /* Suggestion tag riding a fast segment: "make this stretch deliberate". */
  .ml-tl-suggest { display: inline-block; margin-left: 6px; padding: 0 5px; border-radius: 4px;
    border: 1.5px dashed rgba(255,255,255,0.85); background: rgba(49,46,129,0.35);
    color: #fff; cursor: pointer; line-height: 19px; }
  .ml-tl-suggest:hover { background: rgba(49,46,129,0.6); }
  /* Pins: the user's sync anchors -- a diamond above the lane. Color = health. */
  /* Pin marker: a clean map-pin head floating ABOVE the lane, tip on the
     exact pinned film time, with a hairline guide dropping through the
     blocks toward the timeline. The lane itself keeps only blocks + chips,
     so co-located edits stop piling into one blob. */
  .ml-pin { --pin-c: var(--accent-blue); position: absolute; top: -2px; margin-left: -9px; width: 18px; height: 58px;
    cursor: pointer; pointer-events: auto; z-index: 6; background: transparent; }
  .ml-pin::before { content: ''; position: absolute; left: 1px; top: 0; width: 14px; height: 14px;
    background: var(--pin-c); border: 2.5px solid #fff; border-radius: 50% 50% 50% 0;
    transform: rotate(-45deg); box-shadow: 0 1px 5px rgba(20,20,40,0.45); transition: transform 0.12s ease; }
  .ml-pin::after { content: ''; position: absolute; left: 8px; top: 16px; width: 1.5px; height: 40px;
    background: var(--pin-c); opacity: 0.55; }
  .ml-pin:hover::before { transform: rotate(-45deg) scale(1.3); }
  .ml-pin-strained { --pin-c: var(--orange-400); }
  .ml-pin-broken { --pin-c: var(--destructive); animation: mlPinPulse 1.2s ease-in-out infinite; }
  @keyframes mlPinPulse { 50% { opacity: 0.45; } }
  /* Cuts: restorable removed footage -- a scissors chip at the seam. */
  .ml-cut { position: absolute; top: 2px; margin-left: -8px; width: 16px; height: 18px; line-height: 18px; text-align: center;
    font-size: 11px; cursor: pointer; pointer-events: auto; z-index: 4; color: var(--destructive);
    background: #fff; border: 1px solid var(--red-300); border-radius: 4px; box-shadow: 0 1px 3px rgba(0,0,0,0.15); }
  .ml-cut:hover { transform: scale(1.2); }
  /* Speaker/words lane: what's being said, beat by beat; click to seek. */
  #word-lane { position: absolute; left: 0; right: 0; top: 94px; height: 26px; pointer-events: none; }
  .wl-word {
    position: absolute; top: 6px; height: 14px; box-sizing: border-box;
    font-size: 10px; line-height: 14px; color: var(--content-secondary);
    padding: 0 3px; white-space: nowrap;
    background: rgba(255,255,255,0.88);
    cursor: pointer; pointer-events: auto; border-radius: 3px;
  }
  .wl-word:hover { color: var(--accent-blue); background: rgb(45 99 225 / 0.07); }
  #wave-strip { position: absolute; left: 0; right: 0; top: 94px; height: 26px; pointer-events: none; opacity: 0.28; }

  /* Merged speaker lane (ROADMAP #8): ONE row reads as the speaker's clip --
     a block spanning where the voice sits on the film clock, with the
     waveform and the words drawn inside it and the speaker EDL's own cut
     seams marked on it. */
  /* Speaker pieces read exactly like media segments: white-bordered blocks
     whose shared edges form the seam (no extra divider lines). */
  .spk-clip { position: absolute; height: 26px; box-sizing: border-box;
    background: rgba(224,231,255,0.95); border: 1px solid #fff; border-radius: 4px;
    box-shadow: inset 0 0 0 1px rgb(45 99 225 / 0.28);
    pointer-events: auto; cursor: pointer; }
  /* Hover highlights WITHOUT raising the piece: the words (and their pin
     targets) always stay on top of the block. */
  .spk-clip:hover { box-shadow: 0 0 0 1.5px var(--accent-blue), inset 0 0 0 1px rgb(45 99 225 / 0.28); }
  /* A camera take's edges drag to trim it; its cuts show as red seams
     (core/take-edits.ts). */
  /* The take itself stays UNDER the words and the waveform; only its edges
     and seams rise above them, so they can be grabbed. */
  .spk-clip .spk-h { position: absolute; top: -1px; bottom: -1px; width: 8px; cursor: ew-resize; z-index: 6; }
  .spk-clip .spk-h.l { left: -1px; border-radius: 4px 0 0 4px; }
  .spk-clip .spk-h.r { right: -1px; border-radius: 0 4px 4px 0; }
  .spk-clip:hover .spk-h, .spk-clip .spk-h.on { background: rgb(45 99 225 / 0.55); }
  .spk-clip .spk-seam { position: absolute; top: -2px; bottom: -2px; width: 3px; margin-left: -1px; background: var(--red-500); border-radius: 2px; cursor: pointer; z-index: 6; }
  .spk-clip .spk-drag { position: absolute; top: 5px; left: 50%; transform: translateX(-50%); font: 600 10px/14px Inter, sans-serif; color: #fff;
    background: var(--accent-blue); border-radius: 3px; padding: 0 5px; white-space: nowrap; pointer-events: none; }
  .tk-row { display: flex; align-items: center; gap: 6px; margin-bottom: 6px; font-size: 12px; color: var(--content-secondary); }
  .tk-row .tk-lab { flex: 1; }
  .tk-row button { min-width: 44px; }
  .spk-cut { position: absolute; margin-left: -8px; width: 16px; height: 18px; line-height: 17px; text-align: center;
    font-size: 11px; z-index: 5; color: var(--accent-blue); background: #fff; border: 1px solid var(--blue-300); border-radius: 4px;
    box-shadow: 0 1px 3px rgba(0,0,0,0.12); pointer-events: auto; cursor: pointer; }
  .spk-cut:hover { transform: scale(1.15); }

  /* Word-cut selection (stage 4): shift-click two words to mark a span. */
  .wl-word.wl-sel { background: #fde68a; border-color: var(--orange-400); color: #78350f; }
  #word-cut-btn { position: absolute; z-index: 40; font: 600 10px Inter, sans-serif; background: var(--red-500); color: #fff; border: 0; border-radius: var(--radius-sm); padding: 3px 8px; cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,0.25); }
  /* The native thumb is INVISIBLE (it keeps a fat grab/drag target over the
     ruler) -- the visible circle is drawn on the playhead line instead. A
     range thumb's center travels a band inset by half the thumb width, so
     it can never line up with percent-positioned lanes at the edges. */
  #timeline-slider::-webkit-slider-thumb {
    -webkit-appearance: none; width: 20px; height: 18px; opacity: 0; cursor: pointer;
  }
  #timeline-slider::-moz-range-thumb {
    width: 20px; height: 18px; opacity: 0; cursor: pointer; border: none;
  }
  #playhead-line::before {
    content: ''; position: absolute; top: -18.5px; left: 50%; transform: translateX(-50%);
    width: 15px; height: 15px; border-radius: 50%;
    background: #3730a3; border: 2px solid #fff;
    box-shadow: 0 1px 4px rgba(55,48,163,0.5);
  }
  /* Transport column: play button with the clock stacked beneath it. A fixed
     narrow width (vs an inline time readout) hands ~160px back to the
     scrubber, and the ticking clock still never reflows the timeline. */
  #transport-left {
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 9px;
    flex-shrink: 0; width: 64px; align-self: stretch;
  }
  .tl-zoom-seg { display: flex; border: 1px solid var(--border-secondary); border-radius: var(--radius-sm); overflow: hidden;
    background: var(--surface-primary); box-shadow: var(--shadow-weak); }
  .tl-zoom-seg button { border: none; background: none; width: 24px; height: 22px; font-size: 12px;
    line-height: 1; color: var(--content-secondary); cursor: pointer; padding: 0; }
  .tl-zoom-seg button + button { border-left: 1px solid var(--border-secondary); }
  .tl-zoom-seg button:hover { background: var(--accent); color: var(--content-primary); }
  .time-display {
    display: flex; flex-direction: column; align-items: center;
    font-family: 'JetBrains Mono', 'SF Mono', monospace;
    font-variant-numeric: tabular-nums; line-height: 1.3;
  }
  #time-cur { font-size: 11px; color: var(--content-secondary); font-weight: 500; }
  #time-total { font-size: 9px; color: var(--content-tertiary); }
  /* Rate badge floats below the clock, out of the flex flow, so its
     appearing/resizing never reflows the timeline. */
  #time-stack { position: relative; flex-shrink: 0; display: inline-block; }
  #rate-badge {
    display: none; position: absolute; left: 50%; transform: translateX(-50%);
    top: calc(100% + 3px);
    font: 600 9px Inter, sans-serif; padding: 1px 6px; border-radius: 999px;
    white-space: nowrap; pointer-events: none;
  }

  /* Audio cluster (right edge): one ♪ icon = mute toggle + track-count chip;
     the volume slider lives in a hover/focus flyout so it costs no bar width. */
  .vol-control {
    position: relative; display: flex; align-items: center; gap: 4px;
    flex-shrink: 0; border-radius: 999px;
  }
  .vol-control .vol-icon { width: 21px; height: 21px; display: flex; align-items: center; justify-content: center;
    font-size: 12px; color: var(--content-secondary); cursor: pointer; user-select: none;
    border: 1px solid var(--border-secondary); border-radius: 50%; background: #fff;
    box-shadow: 0 1px 2px rgb(44 51 69 / 0.04); transition: all 0.15s ease; }
  .vol-control:hover .vol-icon { color: var(--accent-blue); border-color: #c7cdf5; background: #f6f7ff; }
  .vol-control .vol-icon.muted { color: var(--border-tertiary); }
  .audio-indicator {
    font-size: 10px; font-weight: 600; color: var(--content-tertiary); white-space: nowrap;
    background: var(--surface-tertiary); padding: 0 5px; border-radius: 999px; line-height: 15px;
  }
  .audio-indicator:empty { display: none; }
  .audio-indicator.has-audio { color: var(--accent-blue); background: #eff6ff; }
  /* In the left transport column: clear the floating rate badge, and open
     the flyout to the RIGHT (right:0 would push it off the screen edge). */
  /* Reserve the rate badge's floating slot below the clock: it renders at
     time-stack bottom +3..+16px, so the volume button keeps clear of it
     whether or not a rate is showing (no reflow either way). */
  #transport-left .vol-control { margin-top: 11px; }
  .vol-flyout {
    position: absolute; left: 0; bottom: calc(100% + 6px); z-index: 20;
    display: flex; align-items: center; padding: 8px 10px;
    background: #fff; border: 1px solid var(--border-secondary); border-radius: var(--radius);
    box-shadow: 0 4px 16px rgba(0,0,0,0.12);
    opacity: 0; pointer-events: none; transition: opacity 0.12s ease;
  }
  /* Invisible bridge over the 6px gap so the flyout survives the mouse travel. */
  .vol-flyout::after { content: ''; position: absolute; top: 100%; left: 0; right: 0; height: 10px; }
  .vol-control:hover .vol-flyout, .vol-control:focus-within .vol-flyout { opacity: 1; pointer-events: auto; }
  #vol-slider { width: 90px; cursor: pointer; accent-color: var(--accent-blue); display: block; }

  /* Bottom panels */
  #bottom-panels {
    grid-column: 2;
    display: grid;
    grid-template-columns: 1fr 1fr;
    height: 200px;
    background: #ffffff;
    border-top: 1px solid var(--border-secondary);
  }

  /* Component Layers */
  #storyboard-panel {
    border-right: 1px solid var(--border-secondary);
    overflow-y: auto;
  }
  .panel-header {
    font-size: 12px; font-weight: 500; text-transform: none;
    letter-spacing: 0; color: var(--content-tertiary);
    padding: 12px 14px 6px;
    border-bottom: 0;
  }
  #storyboard-body { padding: 8px 12px; }
  .sb-row { display: flex; flex-direction: column; gap: 3px; margin-bottom: 8px; }
  .sb-label {
    font-size: 10px; font-weight: 600; text-transform: uppercase;
    letter-spacing: 0.04em; color: var(--content-tertiary);
  }
  .sb-input {
    width: 100%; box-sizing: border-box; resize: vertical;
    padding: 6px 8px; font-size: 12px; font-family: inherit; line-height: 1.35;
    border: 1px solid var(--border-secondary); border-radius: var(--radius); background: #fff; color: var(--content-primary);
  }
  .sb-input:focus { outline: none; border-color: var(--accent-blue); box-shadow: 0 0 0 3px rgb(45 99 225 / 0.12); }
  .sb-actions { display: flex; gap: 6px; margin-top: 4px; }
  .sb-hint { font-size: 10px; color: var(--content-secondary); margin-top: 4px; }
  /* Compact read-only storyboard preview (full editing happens in the dialog). */
  .sb-preview { max-height: 86px; overflow-y: auto; margin-bottom: 8px; }
  .sb-prev-row { margin-bottom: 6px; }
  .sb-beat-line { margin-bottom: 3px; }
  .sb-beat-line .sb-beat-time { font-family: 'JetBrains Mono', 'SF Mono', monospace; font-size: 10px; color: var(--accent-blue); }
  /* Critique verdict badges -- the observability gap: a scene that exhausted
     its revision budget and shipped still-defective ships with this visible
     instead of only in server logs. */
  /* Status is a Quotient pill: 8px radius, 12px medium, tinted border. */
  .scene-quality-badge { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; font-weight: 500; line-height: 14px; padding: 1px 6px; border-radius: var(--radius-sm); border: 1px solid transparent; white-space: nowrap; }
  .scene-quality-badge.qb-pass { background: #f0fdf4; border-color: rgb(0 166 62 / .2); color: #0d542b; }
  .scene-quality-badge.qb-warn { background: #fffbeb; border-color: rgb(225 113 0 / .2); color: #7b3306; }
  .sb-quality-block { margin-bottom: 10px; padding: 8px 10px; border-radius: var(--radius); }
  .sb-quality-block.qb-pass { background: rgba(16,185,129,0.08); border: 1px solid rgba(16,185,129,0.25); }
  .sb-quality-block.qb-warn { background: rgba(245,158,11,0.08); border: 1px solid rgba(245,158,11,0.3); }
  .sb-quality-head { font-size: 11px; font-weight: 700; margin-bottom: 4px; }
  .sb-quality-head.qb-pass { color: var(--green-500); }
  .sb-quality-head.qb-warn { color: var(--orange-400); }
  .sb-quality-defect { font-size: 11px; color: var(--border-tertiary); margin-bottom: 2px; line-height: 1.35; }
  .sb-prev-label { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--content-tertiary); }
  .sb-prev-text { font-size: 12px; color: var(--content-secondary); line-height: 1.35; white-space: pre-wrap; }
  .sb-prev-text.empty { color: var(--content-tertiary); font-style: italic; }

  /* ── Studio modal (storyboard editor + regenerate progress) ── */
  /* Quotient's dialog: white, 12px, an overlay at 20%, 150ms ease-out. */
  .studio-modal-backdrop {
    position: fixed; inset: 0; background: var(--surface-overlay);
    z-index: 9999; display: flex; align-items: center; justify-content: center;
  }
  .studio-modal-card {
    background: var(--surface-primary); color: var(--foreground); width: min(760px, calc(100% - 32px));
    max-height: 86vh; overflow-y: auto; border-radius: var(--radius);
    border: 1px solid var(--border-secondary); box-shadow: var(--shadow-tw-lg);
    padding: 24px;
  }
  .sm-title { font-size: 18px; font-weight: 600; letter-spacing: -0.025em; margin: 0 0 6px; }
  .sm-desc { font-size: 14px; color: var(--muted-foreground); margin: 0 0 16px; }
  .sm-field { display: flex; flex-direction: column; gap: 6px; margin-bottom: 14px; }
  .sm-field label { font-size: 14px; font-weight: 500; text-transform: none; letter-spacing: 0; color: var(--foreground); }
  .sm-field textarea {
    width: 100%; box-sizing: border-box; resize: vertical; min-height: 90px;
    padding: 8px 12px; font: 14px/20px inherit; border-radius: var(--radius);
    border: 1px solid var(--input); background: var(--surface-primary); color: var(--foreground);
  }
  .sm-field textarea:focus { outline: none; border-color: var(--ring); box-shadow: 0 0 0 3px color-mix(in srgb, var(--ring) 35%, transparent); }
  .sm-field input { width: 100%; box-sizing: border-box; height: 36px; padding: 8px 12px; font: 14px/20px inherit; border-radius: var(--radius); border: 1px solid var(--input); background: var(--surface-primary); color: var(--foreground); }
  .sm-field input:focus { outline: none; border-color: var(--ring); box-shadow: 0 0 0 3px color-mix(in srgb, var(--ring) 35%, transparent); }
  .sm-row2 { display: flex; gap: 12px; }
  .sm-row2 .sm-field { flex: 1; }
  .sm-actions { display: flex; gap: 8px; justify-content: flex-end; margin-top: 6px; }
  /* Structured beat rows in the storyboard editor */
  .sm-beat-row { display: grid; grid-template-columns: 110px 62px 1fr 180px auto; gap: 6px; margin-bottom: 6px; align-items: center; }
  .sm-beat-row input { width: 100%; box-sizing: border-box; height: 32px; padding: 4px 8px; font: 12px/16px inherit; border-radius: var(--radius-sm); border: 1px solid var(--input); background: var(--surface-primary); color: var(--foreground); }
  .sm-beat-row input:focus { outline: none; border-color: var(--ring); box-shadow: 0 0 0 3px color-mix(in srgb, var(--ring) 35%, transparent); }
  .sbr-btns { display: flex; gap: 2px; }
  .sbr-btns button { width: 24px; height: 24px; border: 1px solid var(--border-secondary); background: var(--surface-primary); color: var(--content-tertiary); border-radius: var(--radius-sm); cursor: pointer; font-size: 12px; padding: 0; }
  .sbr-btns button:hover { background: var(--accent); color: var(--content-primary); }
  .sm-beat-head { display: grid; grid-template-columns: 110px 62px 1fr 180px auto; gap: 6px; margin-bottom: 3px; font-size: 12px; text-transform: none; letter-spacing: 0; color: var(--muted-foreground); }
  #sm-beat-add { margin-top: 2px; }
  .sm-beat-total { font-size: 11px; color: var(--content-tertiary); margin-left: 10px; }
  .sm-btn { display: inline-flex; align-items: center; justify-content: center; height: 36px; padding: 0 12px; font-size: 14px; font-weight: 500; font-family: inherit; border-radius: var(--radius); cursor: pointer; border: 1px solid var(--border-secondary); background: var(--surface-primary); color: var(--foreground); box-shadow: var(--shadow-weak); transition: all 150ms cubic-bezier(.4,0,.2,1); }
  .sm-btn:hover { background: var(--accent); }
  .sm-btn:active { transform: translateY(1px); }
  .sm-btn:disabled { opacity: 0.5; cursor: default; }
  .sm-btn.primary { background: var(--primary); border-color: transparent; color: var(--primary-foreground); }
  .sm-btn.primary:hover { background: color-mix(in srgb, var(--primary) 90%, transparent); }
  .sm-progress-bar { height: 4px; border-radius: 999px; background: var(--muted); overflow: hidden; margin: 16px 0 8px; }
  .sm-progress-fill { height: 100%; background: var(--primary); width: 5%; border-radius: 999px; transition: width 0.4s ease; }
  .sm-phase { font-size: 14px; color: var(--foreground); }
  .sm-sub { font-size: 13px; color: var(--muted-foreground); margin-top: 6px; }
  .sm-status { font-size: 13px; margin-top: 10px; min-height: 16px; }
  .sm-status.ok { color: #0d542b; }
  .sm-status.err { color: var(--red-300); }

  /* Inspector drawer (scene structure) */
  #inspector {
    position: fixed; top: 48px; right: 0; bottom: 0; width: 360px; z-index: 60;
    background: var(--surface-primary); border-left: 1px solid var(--border-secondary); box-shadow: var(--shadow-overlay);
    transform: translateX(100%); transition: transform 150ms ease-out; display: flex; flex-direction: column;
  }
  #inspector.open { transform: translateX(0); }
  .insp-head { display: flex; align-items: center; gap: 8px; height: 56px; padding: 8px 12px 8px 16px; border-bottom: 1px solid var(--border-secondary); background: var(--surface-primary); }
  #insp-title { font-size: 14px; font-weight: 500; color: var(--content-primary); flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .insp-prov { font-size: 11px; font-weight: 500; line-height: 14px; padding: 1px 6px; border-radius: var(--radius-sm); border: 1px solid var(--border-secondary); background: var(--surface-secondary); color: var(--content-secondary); cursor: help; }
  .insp-prov.sp-template { color: #1c398e; background: #eff6ff; border-color: rgb(21 93 252 / .2); }
  .insp-prov.sp-composition { color: var(--content-secondary); }
  .insp-prov.sp-custom { color: #7b3306; background: #fffbeb; border-color: rgb(225 113 0 / .2); }
  #insp-close { width: 24px; height: 24px; border: none; background: none; border-radius: var(--radius-sm); font-size: 16px; color: var(--content-tertiary); cursor: pointer; line-height: 1; display: inline-flex; align-items: center; justify-content: center; opacity: .7; }
  #insp-close:hover { opacity: 1; background: var(--accent); }
  #insp-tree { max-height: 38%; overflow-y: auto; border-bottom: 1px solid var(--border-secondary); padding: 4px 8px 8px; }
  .insp-node { display: flex; align-items: center; gap: 8px; padding: 6px 8px;
    border-radius: var(--radius-sm); cursor: pointer; font-size: 13px; color: var(--content-secondary); }
  .insp-node:hover { background: var(--accent); color: var(--content-primary); }
  .insp-node.active { background: var(--accent); color: var(--content-primary); }
  .insp-node .in-type { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; }
  .insp-node .in-dot { width: 8px; height: 8px; border-radius: 3px; flex: none; align-self: center;
    box-shadow: inset 0 0 0 1px rgb(44 51 69 / 0.08); }
  .insp-node .in-meta { font-size: 10px; color: var(--content-tertiary); flex-shrink: 0; }
  .insp-choreo { display: flex; gap: 8px; padding: 6px 10px 10px 22px; }
  .insp-choreo .ch-row { display: flex; align-items: center; gap: 5px; flex: 1; min-width: 0; }
  .insp-choreo .ch-lbl { font-size: 10px; color: var(--content-secondary); flex: none; }
  .insp-choreo .ch-sel { font: 11px Inter, sans-serif; flex: 1; min-width: 0;
    padding: 3px 4px; border: 1px solid var(--border-secondary); border-radius: 5px; background: #fff; color: var(--content-secondary); }
  #prop-editor { flex: 1; overflow-y: auto; padding: 4px 10px 16px; }
  .prop-script-row { display: flex; gap: 5px; align-items: center; margin-bottom: 4px; }
  .prop-script-row .ps-at { width: 54px; font-size: 11px; padding: 3px 4px; border: 1px solid var(--border-secondary); border-radius: var(--radius-sm); }
  .prop-script-row .ps-action { font-size: 10px; font-weight: 600; color: var(--accent-blue); width: 92px; flex-shrink: 0;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .prop-script-row .ps-text { flex: 1; font-size: 11px; padding: 3px 5px; border: 1px solid var(--border-secondary); border-radius: var(--radius-sm); min-width: 0; }

  /* Scene focus mode: detail rows ON THE SAME timeline -- same scrubber,
     same playhead, same zoom. Rows live in FILM coordinates, spanning the
     scene's segment of the track; the rest of the film is dimmed. Sits
     below the ruler so the film scrubber stays visible and in charge. */
  #focus-lane { position: absolute; left: 0; right: 0; top: 22px; z-index: 25;
    background: #eff6ff; border: 1px solid var(--blue-200); border-radius: var(--radius-sm);
    overflow: visible; pointer-events: auto; }
  #focus-lane * { pointer-events: auto; }
  .fm-shade { position: absolute; top: 0; bottom: 0; background: rgb(143 143 159 / 0.22); pointer-events: none !important; }
  /* The header rides the scrollport, not the track: sticky so "where am I"
     and the way out are visible no matter where you scroll or zoom. */
  .fm-head { position: sticky; left: 6px; top: 0; z-index: 8; display: inline-flex; width: max-content;
    align-items: center; gap: 8px; height: 24px; padding: 0 4px; }
  #fm-exit { border: 1px solid var(--blue-300); background: #ffffff; color: var(--blue-500); font-size: 11px; font-weight: 600;
    padding: 2px 10px; border-radius: 999px; cursor: pointer; box-shadow: 0 1px 3px rgba(67,56,202,0.15); }
  #fm-exit:hover { background: #eff6ff; border-color: var(--accent-blue); }
  .fm-title { font-size: 10px; color: #6470a5; letter-spacing: 0.02em; white-space: nowrap;
    background: rgba(255,255,255,0.85); padding: 2px 8px; border-radius: 999px; }
  .fm-track { position: absolute; left: 0; right: 0; top: 26px; bottom: 4px; }
  .fm-grid { position: absolute; top: 0; bottom: 0; width: 1px; background: rgba(100,116,139,0.16); pointer-events: none !important; }
  .fm-grid.fm-beat { background: rgb(45 99 225 / 0.45); }
  .fm-row { position: absolute; left: 0; right: 0; height: 22px; }
  .fm-bar { position: absolute; top: 3px; height: 15px; background: linear-gradient(180deg, var(--accent-blue), var(--accent-blue));
    border-radius: 4px; opacity: 0.95; overflow: hidden; }
  .fm-bar .fm-bar-label { font-size: 9px; color: #e0e7ff; padding: 1.5px 8px; display: block;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap; pointer-events: none !important; }
  .fm-bar.fm-custom { background: repeating-linear-gradient(45deg, var(--border-tertiary), var(--border-tertiary) 6px, var(--border-tertiary) 6px, var(--border-tertiary) 12px); }
  .fm-bar.fm-custom .fm-bar-label { color: var(--content-secondary); }
  .fm-edge { position: absolute; top: -2px; bottom: -2px; width: 8px; cursor: ew-resize; border-radius: 3px; }
  .fm-edge:hover { background: rgba(255,255,255,0.5); }
  .fm-edge-l { left: -3px; } .fm-edge-r { right: -3px; }
  .fm-diamond { position: absolute; top: 6px; width: 9px; height: 9px; margin-left: -4.5px; background: var(--orange-400);
    transform: rotate(45deg); cursor: grab; border-radius: 2px; box-shadow: 0 0 0 1.5px #ffffff; z-index: 3; }
  .fm-diamond:hover { background: var(--orange-300); }

  /* Prop Editor */
  #props-panel {
    overflow-y: auto;
  }
  .props-content { padding: 8px 12px; }
  .prop-component-type {
    font-size: 13px; font-weight: 600; color: var(--accent-blue);
    margin-bottom: 8px; letter-spacing: -0.01em;
  }
  .prop-row {
    display: flex; flex-direction: column; gap: 3px;
    margin-bottom: 8px;
  }
  .prop-label {
    font-size: 11px; font-weight: 500; color: var(--content-secondary);
  }
  .prop-box { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; }
  .prop-box-f { display: flex; align-items: center; gap: 3px; font-size: 10px; color: var(--content-tertiary); }
  .prop-box-f .prop-input { padding: 5px 4px; min-width: 0; }
  .prop-input {
    width: 100%; padding: 6px 10px;
    font-size: 12px; font-family: inherit;
    background: #ffffff; color: var(--content-primary);
    border: 1px solid var(--border-secondary); border-radius: var(--radius);
    outline: none; transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }
  .prop-input:focus { border-color: var(--accent-blue); box-shadow: 0 0 0 3px rgb(45 99 225 / 0.1); }
  /* Media prop preview: the asset itself, with the path demoted below it. */
  .prop-media { border: 1px solid #e2e6ef; border-radius: var(--radius); overflow: hidden; background: #0f1117; margin-bottom: 6px; }
  .prop-media-el { display: block; width: 100%; max-height: 160px; object-fit: contain; }
  .prop-media-path { font-family: 'JetBrains Mono', ui-monospace, monospace; font-size: 10px; color: var(--content-tertiary); }
  textarea.prop-input {
    resize: vertical; min-height: 40px;
    font-family: 'JetBrains Mono', 'SF Mono', monospace;
    font-size: 11px;
    background: var(--surface-secondary);
  }
  .prop-check {
    width: 14px; height: 14px;
    accent-color: var(--accent-blue);
  }
  .prop-readonly-json {
    font-size: 11px; color: var(--content-secondary);
    background: var(--surface-secondary); padding: 6px 8px;
    border-radius: var(--radius-sm); border: 1px solid var(--border-secondary);
    font-family: 'JetBrains Mono', 'SF Mono', monospace;
    white-space: pre-wrap; word-break: break-all;
    max-height: 80px; overflow-y: auto;
  }

  /* Smart prop editor styles */
  .prop-color-row {
    display: flex; align-items: center; gap: 6px;
  }
  .prop-color-picker {
    width: 28px; height: 28px; padding: 1px 2px;
    border: 1px solid var(--border-tertiary); border-radius: var(--radius-sm);
    background: #ffffff; cursor: pointer; flex-shrink: 0;
    transition: border-color 0.15s ease;
  }
  .prop-color-picker:focus { border-color: var(--accent-blue); box-shadow: 0 0 0 3px rgb(45 99 225 / 0.1); }
  .prop-color-text {
    flex: 1; padding: 6px 10px; font-size: 12px; font-family: inherit;
    background: #ffffff; color: var(--content-primary);
    border: 1px solid var(--border-tertiary); border-radius: var(--radius-sm);
    outline: none; transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }
  .prop-color-text:focus { border-color: var(--accent-blue); box-shadow: 0 0 0 3px rgb(45 99 225 / 0.1); }

  .prop-number-row {
    display: flex; flex-direction: column; gap: 2px;
  }
  .prop-range {
    width: 100%; -webkit-appearance: none; appearance: none;
    height: 3px; background: var(--border-secondary); border-radius: 3px;
    outline: none; cursor: pointer;
  }
  .prop-range::-webkit-slider-thumb {
    -webkit-appearance: none; width: 10px; height: 10px;
    border-radius: 50%; background: var(--accent-blue); cursor: pointer;
    transition: transform 0.1s ease;
  }
  .prop-range::-webkit-slider-thumb:hover { transform: scale(1.2); }
  .prop-range::-moz-range-thumb {
    width: 10px; height: 10px; border-radius: 50%;
    background: var(--accent-blue); cursor: pointer; border: none;
  }

  .prop-toggle {
    position: relative; display: inline-block; width: 34px; height: 18px;
  }
  .prop-toggle input { opacity: 0; width: 0; height: 0; }
  .prop-toggle-slider {
    position: absolute; cursor: pointer; inset: 0;
    background: var(--border-tertiary); border-radius: 18px; transition: 0.2s ease;
  }
  .prop-toggle-slider::before {
    content: ''; position: absolute; width: 14px; height: 14px;
    left: 2px; bottom: 2px;
    background: #fff; border-radius: 50%; transition: 0.2s;
  }
  .prop-toggle input:checked + .prop-toggle-slider { background: var(--accent-blue); }
  .prop-toggle input:checked + .prop-toggle-slider::before { transform: translateX(16px); }

  .prop-url-row {
    display: flex; flex-direction: column; gap: 3px;
  }
  .prop-url-link {
    font-size: 11px; color: var(--accent-blue); text-decoration: none;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    max-width: 100%; display: block;
  }
  .prop-url-link:hover { text-decoration: underline; }

  .prop-select {
    width: 100%; padding: 6px 10px;
    font-size: 12px; font-family: inherit;
    background: #ffffff; color: var(--content-primary);
    border: 1px solid var(--border-tertiary); border-radius: var(--radius-sm);
    outline: none; transition: border-color 0.15s ease, box-shadow 0.15s ease;
    cursor: pointer;
  }
  .prop-select:focus { border-color: var(--accent-blue); box-shadow: 0 0 0 3px rgb(45 99 225 / 0.1); }

  .prop-json-error {
    font-size: 10px; color: var(--destructive); margin-top: 2px;
  }

  /* Scrollbar */
  ::-webkit-scrollbar { width: 5px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: transparent; border-radius: 5px; transition: background 0.2s; }
  *:hover > ::-webkit-scrollbar-thumb,
  ::-webkit-scrollbar-thumb:hover { background: var(--border-tertiary); }
  ::-webkit-scrollbar-thumb:active { background: var(--content-tertiary); }

  /* Loading spinner */
  .buffer-overlay {
    display: none;
    position: absolute;
    inset: 0;
    z-index: 100;
    background: rgba(0,0,0,0.7);
    align-items: center;
    justify-content: center;
    border-radius: var(--radius);
    backdrop-filter: blur(4px);
  }

  .loading-state {
    display: flex; align-items: center; justify-content: center;
    height: 100%; color: var(--content-tertiary); font-size: 12px; text-align: center; padding: 16px;
    gap: 8px;
  }
  .loading-dots { display: inline-flex; gap: 4px; }
  .loading-dots span {
    width: 5px; height: 5px; border-radius: 50%; background: var(--content-tertiary);
    animation: dotPulse 1.2s ease-in-out infinite;
  }
  .loading-dots span:nth-child(2) { animation-delay: 0.15s; }
  .loading-dots span:nth-child(3) { animation-delay: 0.3s; }
  @keyframes dotPulse {
    0%, 80%, 100% { opacity: 0.3; transform: scale(0.8); }
    40% { opacity: 1; transform: scale(1); }
  }

  /* ── Studio revise UI (light, consistent with the rest of the app) ── */
  #revise-panel { padding: 10px 12px; font-size: 12px; color: var(--content-secondary); display: flex; flex-direction: column; gap: 8px; }
  #revise-panel .rv-sel { font-size: 11px; color: var(--content-secondary); min-height: 16px; }
  #revise-panel .rv-sel b { color: var(--content-primary); }
  #revise-panel .rv-scope-row { display: flex; align-items: center; gap: 8px; }
  #revise-panel .rv-scope-label { font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: var(--content-tertiary); flex: 0 0 auto; }
  #revise-panel .rv-scope { display: flex; gap: 4px; flex: 1; }
  #revise-panel .rv-scope button { flex: 1; padding: 6px 8px; font-size: 11px; font-weight: 500; border: 1px solid var(--border-tertiary); background: #fff; color: var(--content-secondary); border-radius: 7px; cursor: pointer; transition: all 0.12s ease; }
  #revise-panel .rv-scope button:hover { background: var(--surface-secondary); }
  #revise-panel .rv-scope button.active { background: var(--accent-blue); color: #fff; border-color: var(--accent-blue); }
  #revise-panel textarea { width: 100%; box-sizing: border-box; resize: vertical; min-height: 46px; padding: 8px 10px; font-size: 12px; font-family: inherit; background: #fff; color: var(--content-primary); border: 1px solid var(--border-tertiary); border-radius: var(--radius); }
  #revise-panel textarea:focus { outline: none; border-color: var(--accent-blue); box-shadow: 0 0 0 3px rgb(45 99 225 / 0.12); }
  #revise-panel textarea:disabled { opacity: 0.5; }
  #revise-panel .rv-status, .sb-actions ~ .rv-status, #sb-status { font-size: 11px; min-height: 16px; }
  .rv-status.ok { color: #059669; }
  .rv-status.warn { color: var(--orange-400); }
  .rv-status.err { color: var(--destructive); }

  /* Shared button system (used by both Revise + Storyboard panels) */
  .rv-go {
    display: inline-flex; align-items: center; justify-content: center;
    padding: 8px 14px; font-size: 12px; font-weight: 600; font-family: inherit;
    background: var(--accent-blue); color: #fff; border: 1px solid var(--accent-blue); border-radius: var(--radius);
    cursor: pointer; transition: all 0.12s ease; white-space: nowrap;
  }
  .rv-go:hover { background: var(--accent-blue); border-color: var(--accent-blue); }
  .rv-go:disabled { opacity: 0.5; cursor: default; }
  /* Secondary (Edit storyboard, Undo): clearly a button on a light surface */
  .rv-go.secondary { background: #fff; color: var(--content-secondary); border: 1px solid var(--border-tertiary); box-shadow: 0 1px 2px rgba(0,0,0,0.04); }
  .rv-go.secondary:hover { background: var(--surface-secondary); border-color: var(--content-tertiary); }
  #studio-ctx { position: fixed; z-index: 9999; display: none; min-width: 180px; padding: 5px; border-radius: var(--radius-md);
    background: rgba(15,18,30,0.92); backdrop-filter: blur(12px); border: 1px solid rgba(255,255,255,0.10); box-shadow: 0 12px 40px rgba(0,0,0,0.5); }
  #studio-ctx button { display: block; width: 100%; text-align: left; padding: 7px 10px; font-size: 12px; color: var(--border-secondary); background: none; border: none; border-radius: var(--radius-sm); cursor: pointer; }
  #studio-ctx button:hover { background: rgb(45 99 225 / 0.25); }
  #studio-ctx .ctx-sep { height: 1px; margin: 4px 6px; background: rgba(255,255,255,0.08); }
  /* Floating popovers: revise-next-to-the-element + camera-move editor on a pill. */
  .studio-pop {
    position: fixed; z-index: 9998; display: none; width: 320px;
    background: #fff; border: 1px solid var(--border-secondary); border-radius: 12px;
    box-shadow: 0 12px 32px rgb(44 51 69 / 0.18); padding: 10px 12px;
    font-size: 12px; color: var(--content-secondary); box-sizing: border-box;
  }
  .studio-pop .sp-head { display: flex; align-items: center; gap: 6px; margin-bottom: 7px; }
  .studio-pop .sp-title { flex: 1; font-size: 11px; color: var(--content-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .studio-pop .sp-title b { color: var(--content-primary); }
  .studio-pop .sp-x { flex: 0 0 auto; border: 0; background: none; color: var(--content-tertiary); cursor: pointer; font-size: 14px; line-height: 1; padding: 2px; }
  .studio-pop .sp-x:hover { color: var(--content-secondary); }
  .studio-pop textarea { width: 100%; box-sizing: border-box; resize: vertical; min-height: 52px; padding: 8px 10px; font-size: 12px; font-family: inherit; background: #fff; color: var(--content-primary); border: 1px solid var(--border-tertiary); border-radius: var(--radius); }
  .studio-pop textarea:focus { outline: none; border-color: var(--accent-blue); box-shadow: 0 0 0 3px rgb(45 99 225 / 0.12); }
  .studio-pop textarea:disabled { opacity: 0.5; }
  .studio-pop .sp-row { display: flex; gap: 6px; margin-top: 7px; align-items: center; }
  .studio-pop .sp-scope { display: flex; gap: 4px; margin-bottom: 7px; }
  .studio-pop .sp-scope button { flex: 1; padding: 5px 8px; font-size: 11px; font-weight: 500; border: 1px solid var(--border-tertiary); background: #fff; color: var(--content-secondary); border-radius: 7px; cursor: pointer; }
  .studio-pop .sp-scope button.active { background: var(--accent-blue); color: #fff; border-color: var(--accent-blue); }
  .studio-pop .sp-status { font-size: 11px; min-height: 14px; margin-top: 5px; }
  .studio-pop .sp-fields { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 10px; margin-bottom: 4px; }
  .studio-pop .sp-fields label { display: flex; align-items: center; justify-content: space-between; gap: 6px; font-size: 11px; color: var(--content-secondary); }
  .studio-pop .sp-fields input[type="number"] { width: 56px; padding: 4px 6px; font-size: 11px; border: 1px solid var(--border-tertiary); border-radius: var(--radius-sm); }
  .studio-pop .sp-region { grid-column: 1 / -1; font-size: 11px; color: var(--content-secondary); }
  /* Transient status toast (the bottom panels that used to host status lines are gone). */
  #studio-toast {
    position: fixed; left: 50%; bottom: 18px; transform: translateX(-50%) translateY(8px);
    z-index: 9997; max-width: 640px; padding: 8px 16px; border-radius: 999px;
    background: rgba(17,24,39,0.92); color: var(--border-secondary); font-size: 12px;
    box-shadow: 0 8px 24px rgb(44 51 69 / 0.25);
    opacity: 0; pointer-events: none; transition: opacity 0.18s ease, transform 0.18s ease;
  }
  #studio-toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }
  #studio-toast.ok { background: rgba(5,102,72,0.94); color: #d1fae5; }
  #studio-toast.warn { background: rgba(146,64,14,0.94); color: var(--orange-200); }
  #studio-toast.err { background: rgba(153,27,27,0.94); color: var(--red-200); }
  /* THE JOB PILL: the take's background work (re-grade, blur, cut-out)
     where the toast lives, and it STAYS until the work is done -- Marc: "have
     it stay there until it's done, to remind the user that there's a
     process happening in the background". Toasts stack above it. */
  #job-pill {
    position: fixed; left: 50%; bottom: 18px; transform: translateX(-50%) translateY(8px);
    z-index: 9996; max-width: min(900px, 92vw); padding: 8px 16px 10px; border-radius: 999px; overflow: hidden;
    background: rgba(17,24,39,0.94); color: #f3f4f6; font-size: 12px; line-height: 18px; white-space: nowrap;
    box-shadow: 0 8px 24px rgb(44 51 69 / 0.25);
    opacity: 0; pointer-events: none; transition: opacity 0.18s ease, transform 0.18s ease;
  }
  #job-pill.show { opacity: 1; transform: translateX(-50%) translateY(0); pointer-events: auto; }
  #job-pill.done { background: rgba(5,102,72,0.94); color: #d1fae5; }
  #job-pill.err { background: rgba(153,27,27,0.94); color: #fecaca; white-space: normal; border-radius: 16px; }
  #job-pill .jp-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #f59e0b; margin-right: 8px; vertical-align: 0; animation: jpPulse 1.2s ease-in-out infinite; }
  @keyframes jpPulse { 50% { opacity: .35; } }
  #job-pill .jp-note { opacity: .65; margin-left: 8px; }
  #job-pill .jp-bar { position: absolute; left: 0; bottom: 0; height: 3px; background: #f59e0b; transition: width .6s ease; }
  #job-pill a { color: inherit; text-decoration: underline; margin-left: 10px; cursor: pointer; }
  body.has-job-pill #studio-toast { bottom: 62px; }
  /* Storyboard button on each scene row */
  .scene-sb-btn {
    flex: 0 0 auto; border: none; background: none; color: var(--content-tertiary);
    font-size: 12px; font-weight: 500; padding: 0; border-radius: 0; cursor: pointer; font-family: inherit;
  }
  .scene-sb-btn:hover { color: var(--content-primary); text-decoration: underline; text-underline-offset: 3px; }
  .scene-quality-badge { cursor: pointer; }

  /* ── This scene needs (SPEC-take-flow.md, SPEC-creator-cut.md): in the
     scene's own card, draft view and storyboard editor alike. ── */
  .np-block { margin: 12px 0 8px; padding: 12px 14px; border: 1px solid var(--border-secondary); border-radius: var(--radius); background: var(--surface-primary); box-shadow: var(--shadow-sub); }
  .np-lead { font-size: 12px; font-weight: 500; letter-spacing: 0; color: var(--content-tertiary); text-transform: none; margin-bottom: 4px; }
  .np-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: flex-start; padding: 6px 0; border-top: 1px solid var(--border-secondary); }
  .np-row .np-what { flex: 1; min-width: 0; font-size: 12px; color: var(--content-secondary); line-height: 1.35; }
  .np-row .np-what small { display: block; color: var(--content-secondary); font-size: 11px; }
  .np-row .np-what small b { color: var(--orange-500); font-weight: 700; }
  .np-row .np-what small b.ok { color: #047857; }
  .np-view { flex-basis: 100%; padding: 6px 0 2px; }
  .np-view .np-view-el { display: block; max-width: 100%; max-height: 360px; border-radius: 10px; background: #000; margin: 0 auto; }
  .np-view img.np-view-el { background: transparent; }
  .np-view .np-view-meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 6px; font-size: 11px; color: var(--content-secondary); }
  .np-row .np-act { display: flex; flex-direction: column; gap: 4px; }
  .np-btn { display: inline-flex; align-items: center; height: 28px; font-size: 12px; font-weight: 500; padding: 0 8px; border-radius: var(--radius-sm); border: 1px solid var(--border-secondary); background: var(--surface-primary); color: var(--content-primary); cursor: pointer; text-decoration: none; white-space: nowrap; box-shadow: var(--shadow-weak); transition: all 150ms cubic-bezier(.4,0,.2,1); font-family: inherit; }
  .np-btn:hover { background: var(--accent); }
  .np-btn:active { transform: translateY(1px); }
  .np-btn.active { background: var(--content-primary); color: var(--surface-primary); border-color: var(--content-primary); }
  .np-btn.armed { background: var(--content-primary); color: var(--surface-primary); border-color: var(--content-primary); animation: np-armed-pulse 900ms ease-out 1; }
  @keyframes np-armed-pulse { 0% { box-shadow: 0 0 0 0 rgb(45 99 225 / 0.55); } 100% { box-shadow: 0 0 0 14px rgb(45 99 225 / 0); } }
  /* The recast's status, take by take (core/recast.ts files[] + the vendor's
     last reply): where it is and when it will be done. */
  .rc-status { margin-top: 10px; border: 1px solid var(--border-secondary); border-radius: var(--radius); overflow: hidden; }
  .rc-head { display: flex; justify-content: space-between; gap: 8px; padding: 8px 10px; background: rgb(45 99 225 / 0.06); font-size: 12px; color: var(--content-primary); }
  .rc-head b { color: var(--accent-blue); }
  .rc-bar { height: 3px; background: rgb(45 99 225 / 0.12); }
  .rc-bar span { display: block; height: 100%; background: var(--accent-blue); transition: width .4s ease; }
  .rc-row { display: grid; grid-template-columns: 74px 1fr auto; gap: 8px; align-items: baseline; padding: 6px 10px; border-top: 1px solid var(--border-secondary); font-size: 12px; }
  .rc-take { color: var(--content-secondary); font-variant-numeric: tabular-nums; }
  .rc-what { color: var(--content-primary); }
  .rc-what small { display: block; color: var(--content-tertiary); font-size: 11px; margin-top: 1px; word-break: break-all; }
  .rc-time { color: var(--content-tertiary); font-variant-numeric: tabular-nums; }
  .rc-row.done .rc-what { color: #15803d; }
  .rc-row.failed .rc-what { color: var(--destructive, #dc2626); }
  .rc-row.reused .rc-what { color: var(--content-tertiary); }
  .np-armed { display: inline-flex; align-items: center; gap: 6px; margin-right: 6px; padding: 2px 8px; border-radius: 999px; background: rgb(45 99 225 / 0.10); color: var(--accent-blue); font-weight: 600; font-size: 12px; }
  .np-armed i { width: 8px; height: 8px; border-radius: 50%; background: var(--accent-blue); animation: np-wait-blink 1.2s ease-in-out infinite; }
  @keyframes np-wait-blink { 0%, 100% { opacity: 1; } 50% { opacity: 0.25; } }
  .np-tabs { display: flex; gap: 6px; margin: 4px 0 10px; }
  .np-note { font-size: 11px; color: var(--content-secondary); margin-top: 8px; }
  /* THE SOURCES: each need collects its own way, inline under its row. */
  .np-act { display: flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end; }
  .np-btn.primary { background: var(--primary); border-color: transparent; color: var(--primary-foreground); }
  .np-btn.primary:hover { background: color-mix(in srgb, var(--primary) 90%, transparent); }
  .np-btn.primary:disabled { opacity: .5; }
  .np-groups { align-items: center; }
  .pf-vpick { margin: -4px 0 12px 86px; padding: 10px; border: 1px solid var(--border-secondary); border-radius: 8px; max-height: 360px; overflow: auto; }
  .pf-voice { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 6px 0; border-top: 1px solid var(--border-secondary); font-size: 13px; flex-wrap: wrap; }
  .pf-voice.cur .pf-vname b { color: #15803d; }
  .pf-vname small { color: var(--content-tertiary, #888); }
  .pf-vmeta { display: block; }
  .pf-voice .pf-acts { margin: 0; }
  .pf-status { padding: 4px 2px; }
  .pf-st-head { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; font-size: 14px; margin-bottom: 8px; }
  .pf-st-head span { color: var(--content-tertiary, #888); font-variant-numeric: tabular-nums; font-size: 13px; }
  .pf-bar { height: 6px; border-radius: 3px; background: var(--border-secondary); overflow: hidden; margin-bottom: 14px; }
  .pf-bar i { display: block; height: 100%; background: var(--primary); transition: width .8s ease; }
  .pf-steps { list-style: none; margin: 0 0 12px; padding: 0; display: flex; flex-direction: column; gap: 10px; font-size: 13px; }
  .pf-steps li { display: flex; align-items: center; gap: 10px; color: var(--content-tertiary, #888); flex-wrap: wrap; }
  .pf-steps li.done, .pf-steps li.now { color: var(--content-primary); }
  .pf-steps li.now { font-weight: 600; }
  .pf-steps li small { flex-basis: 100%; margin-left: 30px; font-weight: 400; color: var(--content-tertiary, #888); }
  .pf-dot { width: 20px; height: 20px; border-radius: 50%; border: 1.5px solid var(--border-secondary); display: inline-flex; align-items: center; justify-content: center; font-size: 11px; flex: 0 0 20px; }
  .pf-steps li.done .pf-dot { background: #15803d; border-color: #15803d; color: #fff; }
  .pf-steps li.now .pf-dot { border-color: var(--primary); }
  .pf-steps li.now .pf-dot i { width: 8px; height: 8px; border-radius: 50%; background: var(--primary); animation: pfPulse 1s ease-in-out infinite; }
  @keyframes pfPulse { 0%, 100% { opacity: .3; } 50% { opacity: 1; } }
  .pf-video { width: 100%; max-height: 420px; background: #000; border-radius: 6px; margin: 4px 0 8px; }
  .np-group { font-size: 10px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--content-tertiary, #888); margin: 0 2px 0 6px; }
  .np-group:first-child { margin-left: 0; }
  .pf-head { font-size: 13px; margin: 0 0 10px; }
  .pf-head b.ok { color: #15803d; } .pf-head b.warn { color: #b45309; }
  .pf-row { display: flex; gap: 10px; align-items: center; margin: 0 0 10px; font-size: 13px; }
  .pf-row.top { align-items: flex-start; }
  .pf-row > label { flex: 0 0 76px; color: var(--content-tertiary, #888); font-size: 12px; }
  .pf-row select { max-width: 280px; }
  .pf-link { font-size: 12px; margin-left: auto; }
  .pf-engines { display: flex; flex-direction: column; gap: 4px; }
  .pf-eng { cursor: pointer; } .pf-eng.dis { opacity: .45; cursor: default; }
  .pf-eng small { color: var(--content-tertiary, #888); }
  .pf-acts { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin: 6px 0; }
  .pf-acts small { color: var(--content-tertiary, #888); }
  .pf-make { margin: 12px 0 6px; padding-top: 10px; border-top: 1px solid var(--border-secondary); }
  .pf-frames { display: flex; gap: 6px; flex-wrap: wrap; }
  .pf-frame { position: relative; width: 64px; aspect-ratio: 9 / 16; border-radius: 4px; overflow: hidden; cursor: pointer; border: 1px solid var(--border-secondary); background: #111; }
  .pf-frame.sel { outline: 2px solid var(--content-primary); outline-offset: -2px; }
  .pf-frame img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .pf-frame small { position: absolute; left: 2px; bottom: 2px; font-size: 9px; background: rgba(0,0,0,.6); color: #fff; padding: 0 3px; border-radius: 3px; }
  .pf-wiz { list-style: none; display: flex; gap: 4px; padding: 0; margin: 0 0 12px; flex-wrap: wrap; font-size: 12px; }
  .pf-wiz li { display: flex; align-items: center; gap: 6px; padding: 4px 10px 4px 4px; border-radius: 999px; color: var(--content-tertiary, #888); border: 1px solid transparent; }
  .pf-wiz li span { width: 18px; height: 18px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; font-size: 10px; border: 1px solid var(--border-secondary); }
  .pf-wiz li.now { color: var(--content-primary); font-weight: 600; border-color: var(--border-secondary); }
  .pf-wiz li.now span { background: var(--primary); color: var(--primary-foreground); border-color: transparent; }
  .pf-wiz li.done { color: var(--content-primary); } .pf-wiz li.done span { background: #15803d; border-color: #15803d; color: #fff; }
  .pf-wiz li[data-pf-stepto] { cursor: pointer; } .pf-wiz li[data-pf-stepto]:hover { border-color: var(--border-secondary); }
  .pf-chosen { display: flex; align-items: center; gap: 8px; font-size: 12px; margin: -4px 0 10px; color: var(--content-secondary); }
  .pf-chosen img { width: 28px; height: 35px; object-fit: cover; border-radius: 4px; background: #111; }
  .pf-step { min-height: 80px; }
  #studio-modal-card .pf-wizbox { display: flex; flex-direction: column; height: min(66vh, 720px); }
  #studio-modal-card .pf-wizbox .pf-step { flex: 1 1 auto; min-height: 0; overflow-y: auto; overflow-x: hidden; padding: 2px 4px 2px 2px; }
  #studio-modal-card .pf-wizbox .pf-nav { flex: 0 0 auto; margin-top: 10px; }
  .pf-cast { display: flex; gap: 8px; flex-wrap: wrap; margin: 6px 0 12px; }
  .pf-castpic { flex: 0 0 76px; border: 1px solid var(--border-secondary); border-radius: var(--radius-sm); background: #111; padding: 0; overflow: hidden; cursor: pointer; position: relative; aspect-ratio: 4 / 5; }
  .pf-castpic img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .pf-castpic span { position: absolute; left: 0; right: 0; bottom: 0; font-size: 10px; line-height: 13px; padding: 2px 4px; background: rgba(0,0,0,.6); color: #fff; text-align: left; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .pf-castpic.sel { outline: 3px solid var(--primary); outline-offset: -3px; }
  .pf-picked { display: flex; gap: 12px; align-items: flex-start; padding: 10px; border: 1px solid var(--border-secondary); border-radius: 8px; margin: 4px 0 8px; font-size: 13px; }
  .pf-picked img { width: 96px; height: 120px; object-fit: cover; border-radius: 6px; background: #111; flex: 0 0 96px; }
  .pf-picked small { display: block; color: var(--content-tertiary, #888); margin-top: 3px; }
  .pf-engcard { display: block; width: 100%; text-align: left; padding: 8px 10px; border: 1px solid var(--border-secondary); border-radius: 8px; background: none; cursor: pointer; font: inherit; font-size: 13px; color: inherit; }
  .pf-engcard.sel { border-color: var(--primary); box-shadow: 0 0 0 1px var(--primary); }
  .pf-engcard.dis { opacity: .45; cursor: default; }
  .pf-engcard small { display: block; color: var(--content-tertiary, #888); } .pf-engcard .pf-fb { margin-top: 2px; }
  .pf-sub { font-size: 11px; font-weight: 700; letter-spacing: .05em; text-transform: uppercase; color: var(--content-tertiary, #888); margin: 12px 0 6px; }
  .pf-places { display: grid; grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); gap: 8px; }
  .pf-place { position: relative; aspect-ratio: 3 / 2; border: 1px solid var(--border-secondary); border-radius: 6px; overflow: hidden; padding: 0; cursor: pointer; background: var(--surface-secondary, #f4f4f5); font: inherit; color: inherit; }
  .pf-place img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .pf-place span { position: absolute; left: 0; right: 0; bottom: 0; font-size: 11px; line-height: 14px; padding: 3px 6px; background: rgba(0,0,0,.6); color: #fff; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .pf-place i { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: 11px; color: var(--content-tertiary, #888); font-style: normal; }
  .pf-place.sel { outline: 3px solid var(--primary); outline-offset: -3px; }
  .pf-place.none span, .pf-place.add span { position: static; background: none; color: var(--content-secondary); white-space: normal; text-align: center; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; }
  .pf-place.none small { display: block; font-size: 10px; color: var(--content-tertiary, #888); }
  .pf-place.add { border-style: dashed; }
  .pf-newplace { margin: 8px 0 0; padding: 10px; border: 1px dashed var(--border-secondary); border-radius: 8px; }
  .pf-step .pf-frame { width: 84px; }
  .pf-step .pf-frame small { right: 2px; font-size: 9px; line-height: 1.25; white-space: normal; }
  .pf-frame.ph { display: flex; align-items: center; justify-content: center; background: var(--surface-secondary, #f4f4f5); border-style: dashed; }
  .pf-frame.ph i { font-style: normal; font-size: 11px; text-align: center; color: var(--content-secondary); line-height: 1.3; }
  .pf-chips { display: flex; gap: 6px; flex-wrap: wrap; margin: 4px 0 8px; }
  .pf-shotview { display: flex; gap: 12px; align-items: flex-start; margin-top: 8px; }
  .pf-shotbig { width: 180px; aspect-ratio: 9 / 16; object-fit: cover; border-radius: 6px; background: #111; flex: 0 0 180px; }
  .pf-still { width: 72px; aspect-ratio: 3 / 4; object-fit: cover; border-radius: 6px; background: #111; }
  .pf-nav { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 14px; padding-top: 10px; border-top: 1px solid var(--border-secondary); }
  .pf-nav-r { display: flex; align-items: center; gap: 8px; } .pf-nav-r small { color: var(--content-tertiary, #888); font-size: 12px; }
  .pf-sum { border-collapse: collapse; font-size: 13px; margin: 0 0 6px; }
  .pf-sum td { padding: 5px 10px 5px 0; vertical-align: middle; } .pf-sum td:first-child { color: var(--content-tertiary, #888); font-size: 12px; width: 76px; }
  .pf-sum img { width: 32px; height: 40px; object-fit: cover; border-radius: 4px; vertical-align: middle; background: #111; }
  .pf-sum img.pf-sumshot { width: 54px; height: 96px; } .pf-sum small { color: var(--content-tertiary, #888); }
  .pf-made { margin-bottom: 10px; font-size: 13px; } .pf-made .pf-video { max-height: 320px; }
  .pf-cut { margin-top: 10px; font-size: 13px; } .pf-cut summary { cursor: pointer; color: var(--content-secondary); }
  .np-panel { flex-basis: 100%; margin: 6px 0 2px; padding: 10px; border: 1px solid var(--border-secondary); border-radius: var(--radius-sm); background: var(--surface-secondary, var(--core-panel-bg)); }
  .np-panel .np-search { display: flex; gap: 6px; margin-bottom: 8px; }
  .np-panel input, .np-panel textarea { flex: 1; min-width: 0; box-sizing: border-box; padding: 6px 10px; font: 13px/18px inherit; border-radius: var(--radius-sm); border: 1px solid var(--input); background: var(--surface-primary); color: var(--foreground); }
  .np-panel textarea { width: 100%; min-height: 56px; resize: vertical; margin-bottom: 8px; }
  .np-panel input:focus, .np-panel textarea:focus { outline: none; border-color: var(--ring); box-shadow: 0 0 0 3px color-mix(in srgb, var(--ring) 35%, transparent); }
  .np-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(112px, 1fr)); gap: 6px; max-height: 40vh; overflow-y: auto; }
  #rv-pop .np-row, #cam-pop .np-row { flex-wrap: wrap; }
  #rv-pop .np-what, #cam-pop .np-what { color: var(--foreground); }
  .np-cand { position: relative; border: 1px solid var(--border-secondary); border-radius: var(--radius-sm); overflow: hidden; cursor: pointer; background: #111; aspect-ratio: 16 / 10; }
  .np-cand.tall { aspect-ratio: 4 / 5; }
  .np-cand img, .np-cand video { width: 100%; height: 100%; object-fit: cover; display: block; }
  .np-cand small { position: absolute; right: 4px; bottom: 4px; font-size: 10px; padding: 1px 5px; border-radius: 4px; background: rgba(0,0,0,.6); color: #fff; }
  .np-cand:hover { border-color: var(--ring); }
  .np-cand.busy { opacity: .5; pointer-events: none; }
  .cast-actor { position: relative; cursor: pointer; }
  .cast-actor.sel, .np-cand.sel { outline: 2px solid var(--content-primary); outline-offset: -2px; }
  .cast-actor .cast-x { position: absolute; top: 4px; right: 4px; width: 20px; height: 20px; border-radius: 50%; border: none; background: rgba(0,0,0,.55); color: #fff; font-size: 13px; line-height: 20px; padding: 0; cursor: pointer; opacity: 0; }
  .cast-actor:hover .cast-x { opacity: 1; }
  .cast-add { display: flex; align-items: center; justify-content: center; cursor: pointer; color: #bbb; }
  .cast-perf { cursor: pointer; }
  .cast-perf.dis { opacity: .45; cursor: default; }
  .cast-addp { margin-top: 8px; }
  .np-hint { font-size: 12px; color: var(--content-secondary); line-height: 1.5; }
  .np-hint b { color: var(--foreground); }
  .np-empty { font-size: 12px; color: var(--content-secondary); padding: 6px 0; }
  .rv-go.secondary.active { border-color: var(--accent-blue); color: var(--accent-blue); box-shadow: inset 0 0 0 1px var(--accent-blue); }
  /* THE RECORDER over the board (src/take-page.ts, its studio layout): the
     whole window, so the lines, the controls and Record fit with no scroll. */
  .np-booth { position: fixed; inset: 0; width: 100vw; height: 100vh; border: 0; z-index: 10050; background: var(--background, #fff); }
  .np-phone { display: flex; gap: 14px; align-items: center; }
  .np-phone img { flex: 0 0 auto; border: 1px solid var(--border-secondary); border-radius: var(--radius-sm); background: #fff; }
  /* THE MUSIC CHOICE: the film's bed, picked in the dialog. */
  .mu-now { display: flex; gap: 10px; align-items: center; padding: 10px 12px; border: 1px solid var(--border-secondary); border-radius: var(--radius); background: var(--surface-secondary, var(--core-panel-bg)); margin-bottom: 12px; font-size: 14px; }
  .mu-now .mu-what { flex: 1; min-width: 0; }
  .mu-now small { display: block; color: var(--content-secondary); font-size: 12px; }
  .mu-group { font-size: 12px; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; color: var(--content-secondary); margin: 12px 0 4px; }
  .mu-row { display: flex; gap: 8px; align-items: center; padding: 6px 0; border-top: 1px solid var(--border-secondary); font-size: 13px; }
  .mu-row:first-of-type { border-top: 0; }
  .mu-row .mu-t { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .mu-row .mu-t small { color: var(--content-secondary); margin-left: 6px; }
  .mu-row.busy { opacity: .5; pointer-events: none; }
  .mu-search { display: flex; gap: 6px; margin: 10px 0 4px; }
  .mu-search input { flex: 1; min-width: 0; box-sizing: border-box; height: 32px; padding: 0 10px; font: 13px/18px inherit; border-radius: var(--radius-sm); border: 1px solid var(--input); background: var(--surface-primary); color: var(--foreground); }
  .mu-list { max-height: 46vh; overflow-y: auto; }
  .mu-level { padding: 8px 12px 10px; border: 1px solid var(--border-secondary); border-radius: var(--radius); margin-bottom: 12px; font-size: 13px; }
  .mu-level label { display: flex; align-items: center; gap: 10px; margin: 4px 0; }
  .mu-level label b { width: 110px; font-weight: 500; }
  .mu-level label input { flex: 1; min-width: 0; }
  .mu-level label span { width: 40px; text-align: right; font-variant-numeric: tabular-nums; color: var(--content-secondary); }
  /* THE SAMPLE LIBRARY: finished marketing work for made-up brands, the same
     for every tenant -- beside the music and sound libraries. */
  .sa-chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 4px 0 10px; }
  .sa-chip { height: 28px; padding: 0 12px; border-radius: 14px; border: 1px solid var(--border-secondary); background: var(--surface-primary); color: var(--foreground); font: 500 12px/26px inherit; cursor: pointer; }
  .sa-chip.on { border-color: var(--accent-blue); color: var(--accent-blue); box-shadow: inset 0 0 0 1px var(--accent-blue); }
  .sa-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px; max-height: 52vh; overflow-y: auto; padding: 2px; }
  .sa-tile { display: flex; flex-direction: column; gap: 6px; border: 1px solid var(--border-secondary); border-radius: var(--radius); padding: 8px; background: var(--surface-primary); }
  .sa-tile.busy { opacity: .5; pointer-events: none; }
  .sa-thumb { height: 170px; border-radius: var(--radius-sm); background: var(--surface-secondary, #f3f3f6) center top / cover no-repeat; }
  .sa-t { font-size: 12px; line-height: 1.3; min-height: 2.6em; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
  .sa-t small { display: block; color: var(--content-secondary); font-size: 11px; }
  .sa-act { display: flex; gap: 6px; }
  .sa-act .np-btn { flex: 1; padding: 0 6px; }
  .mu-level small { display: block; color: var(--content-secondary); font-size: 12px; margin-top: 4px; }

  /* ── Storyboard draft view: THE TRUE STORYBOARD, one card at a time ──
     Rail = thumbnail strip (pick a scene). Main = that scene's full card:
     the photographed frame plus the record (purpose, VO, beats, camera
     copy, component scripts) and a feedback box. Footer = the board's
     duration segments + board feedback + Build. */
  /* The still is the FILM's frame (--mp-frame, set from the project's
     canvas): a Reel's card shows a tall frame beside its record instead of
     a wide crop of its middle, where a speaker film's graphics never sit. */
  .dv-still { width: 100%; aspect-ratio: var(--mp-frame, 16/9); object-fit: cover; border-radius: var(--radius-md);
    border: 1px solid var(--border-secondary); margin-bottom: 14px; display: block; background: var(--border-secondary); }
  .dv-still-ph { width: 100%; aspect-ratio: var(--mp-frame, 16/9); border-radius: var(--radius-md); border: 2px dashed var(--border-tertiary);
    margin-bottom: 14px; display: flex; align-items: center; justify-content: center;
    color: var(--content-tertiary); font-size: 13px; background: var(--surface-tertiary); }
  body.frame-tall .dv-card { display: grid; grid-template-columns: 300px minmax(0, 1fr); gap: 22px; align-items: start; }
  body.frame-tall .dv-card > .dv-still, body.frame-tall .dv-card > .dv-still-ph { margin-bottom: 0; position: sticky; top: 0; }
  body.frame-tall .dv-body { min-width: 0; }
  /* The draft view is a Quotient page: 32px padding, a 20px/500 title,
     cards with shadow-sub, status as pills. */
  #draft-view { position: absolute; inset: 0; overflow: auto; background: var(--surface-primary); display: none;
    padding: 32px 32px 40px; z-index: 5; }
  .dv-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px;
    max-width: 980px; margin: 0 auto 16px; }
  .dv-title { font-size: 20px; line-height: 28px; font-weight: 500; color: var(--content-primary); letter-spacing: -0.01em; }
  .dv-sub { font-size: 14px; color: var(--muted-foreground); margin-top: 2px; }
  .dv-narr { font-size: 14px; line-height: 20px; color: var(--muted-foreground); margin-top: 8px; max-width: 640px; }
  .dv-card { background: var(--card); border: 1px solid var(--border-secondary); border-radius: var(--radius); padding: 24px;
    box-shadow: var(--shadow-sub); max-width: 980px; margin: 0 auto 16px; }
  .dv-card-head { display: flex; align-items: baseline; gap: 10px; margin-bottom: 6px; }
  .dv-num { font-size: 12px; font-weight: 500; color: var(--content-tertiary); font-variant-numeric: tabular-nums; }
  .dv-label { font-size: 18px; font-weight: 500; letter-spacing: -0.025em; color: var(--content-primary); flex: 1; }
  .dv-dur { font-size: 12px; font-weight: 500; line-height: 16px; color: var(--content-secondary); background: var(--surface-secondary); border: 1px solid var(--border-secondary);
    padding: 2.5px 8px; border-radius: var(--radius-sm); box-shadow: var(--shadow-tw-xs); font-variant-numeric: tabular-nums; }
  .dv-purpose { font-size: 14px; color: var(--content-primary); margin-bottom: 4px; }
  .dv-notes { font-size: 14px; color: var(--content-secondary); line-height: 20px; margin-bottom: 8px; }
  .dv-sect { font-size: 12px; font-weight: 500; letter-spacing: 0; color: var(--content-tertiary);
    border-top: 1px solid var(--border-secondary); margin-top: 14px; padding-top: 12px; }
  .dv-beats { font-size: 12px; color: var(--content-secondary); }
  .dv-beat { margin: 5px 0 0 2px; }
  .dv-beat b { color: var(--accent-blue); }
  .dv-beat .tc { color: var(--content-tertiary); font-variant-numeric: tabular-nums; margin-right: 4px; }
  .dv-beat-vo { color: var(--content-tertiary); font-style: italic; margin-left: 34px; }
  .dv-mono { font-family: 'SF Mono', 'Menlo', monospace; font-size: 11.5px; color: var(--content-secondary);
    margin: 3px 0 0 12px; }
  .dv-mono.mut { color: var(--content-tertiary); }
  .dv-comp-type { font-size: 12.5px; font-weight: 700; color: var(--content-primary); margin-top: 8px; }
  .dv-chips { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; }
  .dv-chip { font-size: 12px; font-weight: 500; line-height: 16px; padding: 2.5px 8px; border-radius: var(--radius-sm);
    background: var(--surface-secondary); color: var(--content-secondary); border: 1px solid var(--border-secondary); box-shadow: var(--shadow-tw-xs); }
  .dv-chip.authored { background: #f0fdf4; color: #0d542b; border-color: rgb(0 166 62 / .2); }
  .dv-vo { font-size: 12px; color: var(--content-secondary); font-style: italic; margin-bottom: 2px; }
  .dv-vo-edit textarea { width: 100%; box-sizing: border-box; min-height: 96px; resize: vertical; border: 1px solid var(--border-secondary);
    border-radius: var(--radius); padding: 8px 10px; font: inherit; font-size: 13px; line-height: 1.45; color: var(--content-primary); }
  .dv-vo-row { display: flex; align-items: center; gap: 10px; margin: 8px 0 4px; }
  /* ── PLAN VIEW: the film as one table -- beat, time, shot, line ─────
     Every scene at once, with the four things a reviewer weighs. Same
     store as the board; each cell writes through the board's PATCH. */
  .pv-wrap { max-width: 1180px; margin: 0 auto; padding: 22px 24px 40px; }
  .pv-head { margin-bottom: 16px; }
  .pv-title { font: 600 18px/24px var(--font-sans); letter-spacing: -0.01em; }
  .pv-sub { font-size: 13px; color: var(--content-secondary); margin-top: 4px; }
  .pv-sub b { color: var(--content-primary); font-weight: 600; font-variant-numeric: tabular-nums; }
  .pv-note {
    background: var(--surface-secondary); border: 1px solid var(--border-secondary);
    border-radius: var(--radius); padding: 10px 12px; font-size: 13px;
    color: var(--content-secondary); margin-bottom: 14px;
  }
  .pv-table {
    width: 100%; border-collapse: separate; border-spacing: 0; table-layout: fixed;
    background: var(--surface-primary); border: 1px solid var(--border-secondary);
    border-radius: 12px; overflow: hidden; font-size: 14px; line-height: 1.45;
  }
  .pv-table th {
    text-align: left; font: 600 13px/1 var(--font-sans); color: var(--content-primary);
    background: var(--surface-secondary); padding: 12px 12px; border-bottom: 1px solid var(--border-secondary);
  }
  .pv-table th:nth-child(3) { width: 16%; }
  .pv-table th:nth-child(4) { width: 10%; }
  .pv-table th:nth-child(5) { width: 34%; }
  .pv-table .pv-grip-h { width: 22px; padding: 0; }
  .pv-table .pv-num-h { width: 34px; }
  .pv-table td { padding: 11px 12px; vertical-align: top; border-bottom: 1px solid var(--border-secondary); }
  .pv-row:last-child td { border-bottom: none; }
  .pv-row.sel td { background: color-mix(in srgb, var(--accent-blue) 4%, transparent); }
  .pv-row.dragging { opacity: .45; }
  .pv-row.drop-above td { box-shadow: inset 0 2px 0 var(--accent-blue); }
  .pv-row.drop-below td { box-shadow: inset 0 -2px 0 var(--accent-blue); }
  .pv-grip { cursor: grab; color: var(--content-tertiary); padding: 12px 0 0 6px !important; user-select: none; font-size: 15px; }
  .pv-grip:hover { color: var(--content-primary); }
  .pv-open {
    display: inline-block; cursor: pointer; font: 600 13px/20px var(--font-sans); font-variant-numeric: tabular-nums;
    color: var(--content-secondary); padding: 0 6px; border-radius: 5px; background: var(--surface-tertiary);
  }
  .pv-open:hover { background: var(--accent-blue); color: #fff; }
  .pv-time { font-variant-numeric: tabular-nums; color: var(--content-secondary); white-space: nowrap; }
  .pv-fit { color: #b45309; font-size: 11.5px; font-weight: 600; margin-top: 3px; white-space: normal; }
  .pv-kind { font-weight: 700; color: var(--content-primary); }
  .pv-who { margin-top: 4px; font-size: 11px; color: var(--content-secondary); }
  .pv-who.st-stale b { color: #d97706; }
  .sp-state { font-size: 10px; padding: 1px 6px; border-radius: 8px; margin-left: 6px; background: var(--surface-secondary, #eee); }
  .sp-state.stale { background: #fde68a; color: #78350f; }
  .sp-state.ready { background: #bbf7d0; color: #14532d; }
  .sp-plan { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin: 6px 0; font-size: 12px; }
  .sp-plan select { max-width: 160px; }
  .pv-cell {
    outline: none; border-radius: 5px; padding: 1px 4px; margin: -1px -4px; min-height: 20px;
    white-space: pre-wrap; word-break: break-word; cursor: text;
  }
  .pv-cell:hover { background: var(--surface-secondary); }
  .pv-cell:focus { background: var(--surface-primary); box-shadow: 0 0 0 1.5px var(--accent-blue); }
  .pv-cell:empty::before { content: attr(data-ph); color: var(--content-tertiary); font-style: italic; }
  .pv-beat { font-weight: 500; }
  .pv-shot { display: inline; }
  .pv-shot:focus, .pv-shot:empty { display: block; }
  .pv-shot.derived { color: var(--content-secondary); }
  .pv-cell.saving { opacity: .6; }
  .pv-cell.failed { box-shadow: 0 0 0 1.5px #dc2626; }
  .dv-rail-over { color: #b45309; font-weight: 600; }
  #scene-list-head { padding: 8px 10px; }
  .dv-modes { display: inline-flex; gap: 2px; background: var(--surface-tertiary); border-radius: 999px; padding: 2px; }
  .dv-mode {
    height: 26px; padding: 0 12px; border: none; background: transparent; cursor: pointer;
    border-radius: 999px; font: 500 12px/1 var(--font-sans); color: var(--content-secondary);
  }
  .dv-mode.on { background: var(--surface-primary); color: var(--content-primary); box-shadow: var(--shadow-weak); }
  .dv-btn, #draft-view button:not(.btn):not(.np-btn):not(.sm-btn) { display: inline-flex; align-items: center; justify-content: center; height: 32px; padding: 0 12px; white-space: nowrap;
    border: 1px solid var(--border-secondary); border-radius: var(--radius); background: var(--surface-primary); color: var(--content-primary);
    font: 500 13px/1 var(--font-sans); cursor: pointer; box-shadow: var(--shadow-weak); transition: all 150ms cubic-bezier(.4,0,.2,1); -webkit-appearance: none; appearance: none; }
  .dv-btn:hover, #draft-view button:not(.btn):not(.np-btn):not(.sm-btn):hover { background: var(--accent); }
  .dv-btn:active { transform: translateY(1px); }
  .dv-btn:disabled { opacity: .5; pointer-events: none; }
  .dv-vo-hint { font-size: 11px; color: var(--content-secondary); }
  .dv-vo-legend code { font: 600 11px/1 ui-monospace, 'SF Mono', Menlo, monospace; background: var(--surface-secondary, #f2f2f6);
    border: 1px solid rgb(44 51 69 / 0.10); border-radius: 4px; padding: 1px 4px; color: var(--content-primary); }
  .dv-feedback { display: flex; gap: 8px; margin-top: 14px; }
  .dv-feedback textarea { flex: 1; resize: vertical; min-height: 40px; border: 1px solid var(--border-secondary);
    border-radius: var(--radius); padding: 8px 10px; font: inherit; font-size: 12.5px; color: var(--content-primary);
    background: var(--surface-secondary); }
  .dv-feedback textarea:focus { outline: none; border-color: var(--blue-300); background: #fff; }
  .dv-feedback button { align-self: flex-end; }
  /* Rail (scene list) in draft mode */
  .dv-rail-item { display: flex; flex-direction: column; gap: 6px; padding: 8px 8px 10px; margin: 1px 0;
    cursor: pointer; border: 1px solid transparent; border-radius: var(--radius); color: var(--content-secondary); transition: all 150ms cubic-bezier(.4,0,.2,1); }
  .dv-rail-item:hover { background: var(--surface-primary); color: var(--content-primary); }
  .dv-rail-item.active { background: var(--surface-primary); border-color: var(--border-secondary); box-shadow: var(--shadow-soft); color: var(--content-primary); }
  .dv-rail-thumb { width: 100%; aspect-ratio: var(--mp-frame, 16/9); object-fit: cover; border-radius: var(--radius-sm);
    border: 1px solid var(--border-secondary); background: var(--border-secondary); display: block; }
  body.frame-tall .dv-rail-thumb, body.frame-tall .dv-rail-thumb-ph { width: 46%; }
  .dv-rail-thumb-ph { width: 100%; aspect-ratio: var(--mp-frame, 16/9); border-radius: var(--radius-sm); border: 1px dashed var(--border-tertiary);
    background: var(--surface-tertiary); display: flex; align-items: center; justify-content: center;
    color: #b3b9c9; font-size: 10px; }
  .dv-rail-label { font-size: 13px; font-weight: 500; color: inherit; }
  .dv-rail-meta { font-size: 12px; color: var(--content-tertiary); }
  .dv-rail-add { height: 14px; margin: 0 12px; border-radius: 7px; display: flex; align-items: center;
    justify-content: center; color: transparent; font-size: 12px; font-weight: 700; cursor: pointer;
    line-height: 1; }
  .dv-rail-add:hover { background: #eff6ff; color: var(--accent-blue); }
  .dv-del { border: none; background: none; color: #c2c7d4; font-size: 14px; cursor: pointer;
    padding: 2px 6px; border-radius: var(--radius-sm); line-height: 1; }
  .dv-del:hover { background: var(--red-200); color: var(--destructive); }
  /* Footer: replaces the (meaningless pre-build) transport bar */
  #draft-footer { display: none; align-items: center; gap: 14px; padding: 10px 16px;
    background: #fff; border-top: 1px solid var(--border-secondary); }
  /* The clock, not a nav: the rail owns scene selection, this bar just
     shows the board's pacing and follows along. */
  #df-segments { flex: 1; display: flex; gap: 3px; height: 8px; }
  .df-seg { border-radius: 4px; background: #e3e7f0; min-width: 10px; }
  .df-seg.active { background: var(--accent-blue); }
  #df-total { font-size: 11.5px; color: var(--content-secondary); white-space: nowrap; font-variant-numeric: tabular-nums; }
  #df-feedback { width: 300px; border: 1px solid var(--border-secondary); border-radius: var(--radius); padding: 7px 10px;
    font: inherit; font-size: 12px; background: var(--surface-secondary); }
  #df-feedback:focus { outline: none; border-color: var(--blue-300); background: #fff; }

  /* ── Brand kit panel ── */
</style>
</head>
<body>
<div id="app">
  <header>
    <a class="btn btn-secondary" id="library-btn" style="text-decoration:none;" title="All the films in this tenant">&#8592; Films</a>
    <h1>Studio</h1>
    <span class="hdr-sep">/</span>
    <div id="project-name" class="hdr-name" contenteditable="plaintext-only" spellcheck="false" title="Click to rename this film" data-ph="Loading&#8230;"></div>
    <div id="hdr-tags" class="hdr-tags"></div>
    <datalist id="hdr-alltags"></datalist>
    <div class="header-controls">
      <button class="btn btn-secondary" id="project-delete-btn" style="display:none;" title="Delete this project &#8212; scenes, assets and rendered MP4. Asks first; cannot be undone.">&#128465;</button>
      <button class="btn btn-secondary" id="booth-btn" style="display:none;" title="Record a voiceover while the cut plays (narration booth)">&#127908; Narrate</button>
      <button class="btn btn-secondary" id="inspect-btn" title="Scene structure: what this scene is made of &#8212; components, data, scripts">&#11026; Inspect</button>
      <span id="render-wrap" style="display:none;align-items:center;gap:8px;">
        <button class="btn btn-primary" id="render-btn" title="Render the film to MP4 (production quality)">&#8681; Render</button>
        <button class="btn btn-primary" id="render-menu-btn" title="Render options">&#9662;</button>
        <a class="btn btn-primary" id="download-btn" style="display:none;text-decoration:none;" download>&#8681; Download MP4</a>
        <button class="btn btn-secondary" id="export-x-btn" style="display:none;" title="Download a copy sized for X (fits its 1280x1024 cap) -- resized from this render in seconds, no new render">&#8681; For X</button>
        <button class="btn btn-secondary" id="share-btn" style="display:none;" title="Get a link anyone can watch -- full quality, no download">&#128279; Share</button>
        <button class="btn btn-secondary" id="rerender-btn" style="display:none;" title="Render again with the latest edits">&#8635; Re-render</button>
      </span>
      <span id="user-chip" style="display:none;align-items:center;gap:6px;margin-left:12px;font-size:11px;color:var(--content-secondary);">
        <img id="user-pic" width="20" height="20" style="border-radius:50%;display:none;" alt="">
        <span id="user-email"></span>
        <a href="/auth/logout" style="color:var(--content-tertiary);text-decoration:none;margin-left:2px;">Sign out</a>
      </span>
    </div>
  </header>

  <div id="sidebar">
    <!-- The needs live in each scene's card (draft view and the storyboard
         editor), not here (Marc). One hidden picker serves every Upload. -->
    <input type="file" id="np-file" accept="image/*,video/*" style="display:none">
    <div class="sidebar-header" id="scene-list-head">Scenes</div>
    <div id="scene-list"><div class="empty-state">Load a project</div></div>
  </div>

  <!-- Inspector drawer (SPEC-studio-structure): the current scene's cast --
       component tree + typed data editor. Structure lives on the side;
       time lives on the bottom. -->
  <div id="inspector">
    <div class="insp-head">
      <span id="insp-title">Scene</span>
      <span id="insp-prov" class="insp-prov"></span>
      <button id="insp-close" title="Close">&#215;</button>
    </div>
    <div class="panel-header">Cast</div>
    <div id="insp-tree"><div class="empty-state">Load a project</div></div>
    <div class="panel-header">Properties</div>
    <div id="prop-editor"><div class="empty-state">Select a component</div></div>
  </div>

  <div id="main">
    <div id="preview-container">
      <div class="no-scene" id="preview-placeholder">Select a scene to preview</div>
      <div class="preview-wrapper" id="preview-wrapper" style="display:none;">
        <video id="speaker-bg" muted playsinline preload="metadata" style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;z-index:0;display:none;border-radius:8px;"></video>
        <video id="speaker-bg2" muted playsinline preload="auto" style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;z-index:0;display:none;border-radius:8px;"></video>
        <img id="blur-preview" alt="" style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;z-index:0;display:none;border-radius:8px;pointer-events:none;">
        <div id="blur-preview-badge" style="position:absolute;top:10px;left:10px;z-index:5;display:none;font:600 11px/16px Inter,system-ui,sans-serif;padding:4px 8px;border-radius:6px;background:rgba(12,12,18,.78);color:#fff;pointer-events:none;"></div>
        <iframe id="preview-iframe" allow="autoplay; fullscreen"></iframe>
        <div id="buffer-overlay" class="buffer-overlay"><div class="loading-state">Buffering media<div class="loading-dots"><span></span><span></span><span></span></div></div></div>
      </div>
    </div>

    <div id="playback-bar">
      <div id="tl-resizer" title="Drag to resize the timeline (the player re-fits)"></div>
      <span id="transport-left">
        <span class="tl-zoom-seg">
          <button id="tl-zoom-out" title="Zoom timeline out">&minus;</button>
          <button id="tl-zoom-in" title="Zoom timeline in">+</button>
        </span>
        <button class="play-btn" id="play-btn" disabled>
          <svg id="play-icon" width="14" height="14" viewBox="0 0 14 14">
            <polygon points="3,1 12,7 3,13"/>
          </svg>
        </button>
        <span id="time-stack"><span id="rate-badge" title="Live media rate: the active segment's mapped speed, and the measured actual advance of the video's clock"></span><span class="time-display" id="time-display"><span id="time-cur">0.0s</span><span id="time-total">0.0s</span></span></span>
        <span class="vol-control" id="vol-control">
          <span class="vol-icon" id="vol-icon" title="Mute / unmute" tabindex="0">&#9834;</span>
          <span class="audio-indicator" id="audio-indicator"></span>
          <span class="vol-flyout"><input type="range" id="vol-slider" min="0" max="100" value="100" step="1"></span>
        </span>
      </span>
      <span id="lane-gutter"></span>
      <span id="slider-wrap">
        <div id="timeline-track">
        <input type="range" id="timeline-slider" min="0" max="1000" value="0" step="any" disabled>
        <div id="ruler-line"></div>
        <div id="beat-ticks"></div>
        <div id="audio-lanes"></div>
        <div id="cam-pills"></div>
        <div id="fx-lane"></div>
        <div id="media-lane"></div>
        <div id="film-lane"></div>
        <div id="comp-lane"></div>
        <div id="focus-lane" style="display:none;"></div>
        <canvas id="wave-strip"></canvas>
        <div id="word-lane"></div>
        <div id="playhead-line" style="display:none"></div>
        </div>
      </span>
    </div>

    <!-- Draft-mode footer: the board's clock and its two actions. Replaces
         the transport bar while nothing is built (a scrubber with no film
         is a dead control). -->
    <div id="draft-footer">
      <div id="df-segments"></div>
      <span id="df-total"></span>
      <input id="df-feedback" type="text" placeholder="Re-draft the whole board&hellip; (all scenes may change)">
      <button class="btn" id="df-revise" title="Re-draft the ENTIRE storyboard against this direction — every scene may be re-interpreted. For one scene, use the box on its card.">&#8635; Re-draft board</button>
      <button class="btn btn-primary" id="df-build" title="Generate the scenes from this storyboard (a few minutes)">&#9654; Build scenes</button>
    </div>
  </div>

</div>

<div id="booth-overlay"><div id="booth-card"></div></div>
<div id="prompter-bar"><div id="prompter-cur"></div><div id="prompter-next"></div></div>

<div id="studio-toast"></div>
<div id="job-pill"></div>
<div id="rendering-banner">&#9881; Rendering&#8230; editing is paused until the render finishes &#8212; edits made now would not appear in the MP4 anyway.</div>
<div id="share-pop"></div>
<div id="render-menu">
  <button data-quality="production">&#127916; Production render <span style="color:var(--content-tertiary);">&#8212; full quality</span></button>
  <button data-quality="preview">&#9193; Preview render <span style="color:var(--content-tertiary);">&#8212; faster, lower res</span></button>
</div>
<div id="studio-ctx"></div>
<div id="rv-pop" class="studio-pop"></div>
<div id="cam-pop" class="studio-pop" style="width:280px;"></div>

<div id="studio-modal" class="studio-modal-backdrop" style="display:none;">
  <div class="studio-modal-card" id="studio-modal-card"></div>
</div>


<script>
(function() {
  // State
  var state = {
    tenantId: '',
    projects: [],
    currentProject: null,
    currentSceneIndex: -1,
    currentComponentIndex: -1,
    playing: false,
    playAll: false,
    duration: 0,
    totalDuration: 0,
    animFrameId: null,
    audioElements: [],
    audioDuckingInterval: null,
    musicStarted: false,
    masterVolume: 1,
    // Master clock
    masterTime: 0,
    lastTickTime: 0,
    // Composite mode: single document with all scenes
    compositeLoaded: false,
    // Unified media clip registry for Phase 2 sync
    mediaClips: [],
    forceSync: false,
    // The ACTIVE speaker clip (single source of truth for every seek and
    // for the one-stream clock). One continuous track: clips[0] from film
    // time 0. Per-scene takes: the current scene's clip, whose source time
    // trim_start is the scene's film start.
    speakerTrimStart: 0,
    speakerTrimEnd: Infinity,
    speakerSceneStart: 0
  };

  // DOM refs
  var els = {
    projectName: document.getElementById('project-name'),
    sceneList: document.getElementById('scene-list'),
    previewPlaceholder: document.getElementById('preview-placeholder'),
    previewWrapper: document.getElementById('preview-wrapper'),
    camHint: document.getElementById('cam-hint'),
    previewIframe: document.getElementById('preview-iframe'),
    speakerBg: document.getElementById('speaker-bg'),
    // The standby camera: preloaded with the NEXT scene's take so the cut
    // is a swap, not a reload (a reload showed a blank frame at every cut).
    speakerBg2: document.getElementById('speaker-bg2'),
    previewContainer: document.getElementById('preview-container'),
    playBtn: document.getElementById('play-btn'),
    playIcon: document.getElementById('play-icon'),
    slider: document.getElementById('timeline-slider'),
    timeCur: document.getElementById('time-cur'),
    timeTotal: document.getElementById('time-total'),
    bufferOverlay: document.getElementById('buffer-overlay'),
    audioIndicator: document.getElementById('audio-indicator'),
    volSlider: document.getElementById('vol-slider'),
    volIcon: document.getElementById('vol-icon'),
    sbPreview: document.getElementById('sb-preview'),
    propEditor: document.getElementById('prop-editor')
  };

  // Auth token from URL
  window.__MP_SYNCDEBUG = new URLSearchParams(window.location.search).has('syncdebug');
  // Which build is this browser actually running? (/health is unauthenticated;
  // its commit field is set by the deploy.) First line of every debug session.
  try {
    fetch('/health').then(function(r) { return r.json(); }).then(function(j) {
      console.log('[studio] build', (j && j.commit) || '?', window.__MP_SYNCDEBUG ? '(syncdebug on)' : '');
    }).catch(function() {});
  } catch (eB) {}
  var _token = new URLSearchParams(window.location.search).get('token');
  var _urlTenant = new URLSearchParams(window.location.search).get('tenant');

  // ── Session log shipping ──
  // Every console line (ours and the browser's errors) lands in a ring
  // buffer and is shipped to the server every few seconds, so a remote
  // debugger can tail THIS browser session's [scene]/[chase]/[edl]/error
  // channels without asking the user to open devtools and copy-paste.
  var _slBuf = [];
  var _slSid = new Date().toISOString().slice(0, 10) + '-' + Math.random().toString(36).slice(2, 8);
  (function() {
    ['log', 'warn', 'error'].forEach(function(lv) {
      var orig = console[lv].bind(console);
      console[lv] = function() {
        try {
          var msg = Array.prototype.slice.call(arguments).map(function(a) {
            if (typeof a === 'string') return a;
            try { return JSON.stringify(a); } catch (e) { return String(a); }
          }).join(' ');
          _slBuf.push({ t: Date.now(), l: lv, m: msg.slice(0, 600) });
          if (_slBuf.length > 800) _slBuf.splice(0, _slBuf.length - 800);
        } catch (e) { /* never break the console */ }
        orig.apply(null, arguments);
      };
    });
    window.addEventListener('error', function(e) {
      console.error('[uncaught]', (e && e.message) || '?', (e && e.filename) || '', (e && e.lineno) || '');
    });
    window.addEventListener('unhandledrejection', function(e) {
      console.error('[unhandledrejection]', String(e && e.reason).slice(0, 300));
    });
  })();
  function _slFlush(useBeacon) {
    if (!_slBuf.length) return;
    var tenant = (typeof state !== 'undefined' && state.tenantId) || _urlTenant;
    if (!tenant) return;
    var batch = _slBuf.splice(0, _slBuf.length);
    var proj = (typeof state !== 'undefined' && state.currentProject && state.currentProject.project_id) || null;
    var url = '/api/studio-log/' + encodeURIComponent(tenant) + '?session=' + _slSid +
      (_token ? '&token=' + encodeURIComponent(_token) : '');
    var body = JSON.stringify({ project: proj, lines: batch });
    try {
      if (useBeacon && navigator.sendBeacon) { navigator.sendBeacon(url, body); return; }
      fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body }).catch(function() {});
    } catch (e) { /* logging must never break the app */ }
  }
  setInterval(function() { _slFlush(false); }, 5000);
  window.addEventListener('beforeunload', function() { _slFlush(true); });
  console.log('[studio] session log id', _slSid);

  // Mobile budget: phones cannot boot 5 live scene runtimes (GSAP + up to
  // several WebGL contexts) on open -- the tab gets killed. On coarse-pointer
  // / small screens, thumbnails render as static tiles and the composite
  // loads only when the user taps to load the preview.
  var IS_MOBILE = (function() {
    try {
      return window.matchMedia('(pointer: coarse)').matches || Math.min(window.screen.width, window.screen.height) < 700;
    } catch (e) { return false; }
  })();
  // WATCH MODE (?view=watch): the same player, full screen, nothing to edit
  // -- the phone Studio's Preview (Marc: "I don't want to make edits just
  // want to watch"). What plays is exactly what the Studio plays, so it
  // matches the render. Tap the picture to play or pause; the slider scrubs.
  var WATCH = new URLSearchParams(window.location.search).get('view') === 'watch';
  function watchBufferText(msg) {
    var ov = document.getElementById('buffer-overlay');
    var ls = ov && ov.querySelector('.loading-state');
    if (ls && ls.firstChild && ls.firstChild.nodeType === 3) ls.firstChild.nodeValue = msg;
  }
  // Inside the user's tap: give the speaker players the opening take and
  // play/pause them, so the phone lets them play (with sound) later.
  function watchPrimeMedia() {
    resumeAudioLevels();
    try {
      var first = speakerClipForTime(0);
      var els2 = [els.speakerBg, els.speakerBg2];
      els2.forEach(function(v) {
        if (v && first && first.url && (!v.src || v.src === window.location.href)) { v.preload = 'auto'; v.src = first.url; }
      });
      // The music / sfx players too (made on load, before any tap).
      var all = els2.concat(Array.prototype.slice.call(document.querySelectorAll('audio')));
      all.forEach(function(v) {
        if (!v || !v.src || v.src === window.location.href) return;
        var wasMuted = v.muted; v.muted = true; // silent: this only earns the permission
        var done = function() { try { v.pause(); } catch (e0) {} v.muted = wasMuted; };
        var pr = v.play();
        if (pr && pr.then) pr.then(done, done); else done();
      });
    } catch (e) {}
  }
  // The spinner while a starved take holds the film (watch mode).
  var watchBufOn = false;
  function watchBuffering(on) {
    if (on === watchBufOn) return;
    watchBufOn = on;
    var ov = document.getElementById('buffer-overlay');
    if (!ov) return;
    if (on) watchBufferText('Loading');
    ov.style.display = on ? 'flex' : 'none';
  }
  if (WATCH) {
    document.body.classList.add('watch-mode');
    (function wireWatch() {
      var pc = document.getElementById('preview-container');
      var tap = document.createElement('div'); tap.id = 'watch-tap';
      tap.addEventListener('click', function() { var b = document.getElementById('play-btn'); if (b && !b.disabled) b.click(); });
      if (pc) pc.appendChild(tap);
      // The bar's white fill follows the playhead (the slider's own value).
      setInterval(function() {
        var sl = document.getElementById('timeline-slider');
        if (sl) sl.style.setProperty('--p', ((Number(sl.value) || 0) / (Number(sl.max) || 1) * 100).toFixed(2) + '%');
      }, 200);
      // Back goes to the phone Studio of the same film (the link without ?desktop).
      var lib = document.getElementById('library-btn');
      if (lib) {
        var q = new URLSearchParams(window.location.search); q.delete('view'); q.delete('desktop');
        lib.setAttribute('href', '/studio?' + q.toString());
        lib.innerHTML = '&#8592; Back';
      }
    })();
  }

  // Append the URL token as a query param. The Authorization header alone is
  // not enough: proxies and middleboxes routinely strip Authorization from
  // plain-HTTP requests, silently 401-ing every Studio API call. Query params
  // survive any proxy, and the server accepts both.
  function withToken(path) {
    if (!_token) return path;
    return path + (path.indexOf('?') === -1 ? '?' : '&') + 'token=' + encodeURIComponent(_token);
  }

  // API helper
  function api(methodOrPath, pathOrBody, bodyArg) {
    // Support both api(path) and api(method, path, body)
    var method, path, body;
    if (pathOrBody && typeof pathOrBody === 'string') {
      method = methodOrPath;
      path = pathOrBody;
      body = bodyArg;
    } else {
      method = 'GET';
      path = methodOrPath;
      body = pathOrBody;
    }
    var opts = { method: method, headers: {} };
    if (_token) opts.headers['Authorization'] = 'Bearer ' + _token;
    if (body) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    // Live-sync: our OWN mutations bump updated_at too. Mark them so the
    // external-change watcher adopts the new version instead of reloading
    // the preview out from under the edit that caused it.
    if (method !== 'GET' && state.currentProject && path.indexOf(state.currentProject.project_id) !== -1) {
      liveSync.suppressUntil = Date.now() + 8000;
    }
    return fetch('/api' + withToken(path), opts).then(function(r) {
      if (!r.ok) {
        // Surface the server's error message -- "API error 400" hides the
        // actionable reason the route body carries.
        return r.json().catch(function() { return null; }).then(function(b) {
          throw new Error((b && b.error) ? b.error : ('API error ' + r.status));
        });
      }
      return r.json();
    });
  }

  // Fetch HTML with auth (for srcdoc approach)
  function fetchHtml(path) {
    var opts = { headers: {} };
    if (_token) opts.headers['Authorization'] = 'Bearer ' + _token;
    return fetch('/api' + withToken(path), opts).then(function(r) {
      if (!r.ok) throw new Error('Fetch error ' + r.status);
      return r.text();
    });
  }

  // Utils
  function escHtml(s) { var d = document.createElement('div'); d.textContent = s || ''; return d.innerHTML; }
  function escAttr(s) { return (s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  // Calculate total video duration
  // The composite's REAL scene positions: transitions OVERLAP scenes (scene
  // B starts transition-duration before A's naive end), so cumulative
  // duration sums drift late by the accumulated overlap. Prefer the meta
  // the composite publishes; fall back to naive sums before it's loaded.
  function compositeMeta() {
    try {
      var m = els.previewIframe.contentWindow.__MP_SCENE_META;
      var p = state.currentProject;
      return (m && p && p.scenes && m.length === p.scenes.length) ? m : null;
    } catch (e) { return null; }
  }

  function calcTotalDuration() {
    var m = compositeMeta();
    if (m && m.length) {
      var last = m[m.length - 1];
      return last.start + last.duration;
    }
    var p = state.currentProject;
    if (!p || !p.scenes) return 0;
    var total = 0;
    p.scenes.forEach(function(s) { total += s.duration_seconds || 0; });
    return total;
  }

  // Calculate cumulative time offset for a scene index
  function sceneOffset(index) {
    var m = compositeMeta();
    if (m && m[index]) return m[index].start;
    var p = state.currentProject;
    if (!p || !p.scenes) return 0;
    var offset = 0;
    for (var i = 0; i < index && i < p.scenes.length; i++) {
      offset += p.scenes[i].duration_seconds || 0;
    }
    return offset;
  }

  // Render scene-cut + beat markers over the global timeline slider.
  // Scene boundaries are strong ticks; each scene's beat starts are soft ticks.
  function renderBeatTicks() {
    var wrap = document.getElementById('beat-ticks');
    if (!wrap) return;
    wrap.innerHTML = '';
    var p = state.currentProject;
    if (!p || !p.scenes || !p.scenes.length) return;
    var total = calcTotalDuration();
    if (!(total > 0)) return;
    p.scenes.forEach(function(s, si) {
      var offset = sceneOffset(si);
      if (si > 0) {
        var cut = document.createElement('div');
        cut.className = 'beat-tick scene-cut';
        cut.style.left = ((offset / total) * 100).toFixed(2) + '%';
        cut.title = 'Scene ' + (si + 1);
        wrap.appendChild(cut);
      }
      var beats = s.beats || (p.storyboard && p.storyboard.scenes && p.storyboard.scenes[si] && p.storyboard.scenes[si].beats) || [];
      var bt = offset;
      beats.forEach(function(b, bi) {
        if (bi > 0) {
          var tick = document.createElement('div');
          tick.className = 'beat-tick';
          tick.style.left = ((bt / total) * 100).toFixed(2) + '%';
          tick.title = (b.label || ('beat ' + (bi + 1)));
          wrap.appendChild(tick);
        }
        bt += (b.duration_seconds || 0);
      });
    });
  }


  // Sync audio currentTime to the global video timeline position
  function syncAudioToGlobalTime(globalTime) {
    state.audioElements.forEach(function(audio) {
      var dur = audio.duration;
      if (!dur || !isFinite(dur)) return;

      if (audio._trackType === 'music' && audio.loop) {
        var target = globalTime % dur;
        if (Math.abs(audio.currentTime - target) > 0.5) {
          audio.currentTime = target;
        }
      } else {
        // Non-looping: if past end of track, leave it alone
        if (globalTime >= dur) return;
        var target = Math.min(globalTime, dur);
        if (Math.abs(audio.currentTime - target) > 0.5) {
          audio.currentTime = target;
        }
      }
    });
  }

  // ── Unified Media Sync (Phase 2) ──

  var HARD_SYNC_THRESHOLD = 0.5;
  var STRICT_SYNC_THRESHOLD = 0.04;
  var FORCE_SYNC_THRESHOLD = 0.02;
  var STRICT_REQUIRED_SAMPLES = 2;
  // How long a stalled (seeking/buffering) speaker may hold the film before
  // the wall clock takes over -- a dead connection must not freeze Studio.
  var SPEAKER_STALL_HOLD_MS = 1500;
  // Watch mode is a video player: a starved speaker holds the film (with a
  // spinner) until it has data -- on a phone 1.5 s ran the clock on past a
  // frozen picture ("would play a few seconds and then lock up").
  if (WATCH) SPEAKER_STALL_HOLD_MS = 120000;
  // A sound cue keeps ringing this long past its window before it is cut:
  // play() starts late, and a 50ms tick that starts 150ms late is still due.
  var CUE_RING_S = 0.6;

  // Build/rebuild the media clip registry from current project state.
  // Called once on project load and when composite finishes init.
  function buildMediaClips() {
    state.mediaClips = [];
    var project = state.currentProject;
    if (!project) return;

    var totalDur = state.totalDuration || 0;

    // 1. Speaker video -- continuous base layer for the full project duration
    var speakerEl = els.speakerBg;
    if (speakerEl && project.speaker_track && project.speaker_track.clips && project.speaker_track.clips.length) {
      var spkClip = project.speaker_track.clips[0];
      state.speakerTrimStart = spkClip.trim_start != null ? spkClip.trim_start : (spkClip.start || 0);
      state.speakerTrimEnd = spkClip.trim_end != null ? spkClip.trim_end : Infinity;
      state.speakerSceneStart = 0;
      state.mediaClips.push({
        el: speakerEl,
        kind: 'speaker',
        start: 0,
        end: totalDur,
        lastOffset: null,
        driftSamples: 0
      });
    }

    // 2. Audio elements (music, voiceover, sfx). A non-looping clip plays only
    //    within [start, start+clipDuration]; looping music spans the timeline.
    state.audioElements.forEach(function(audio) {
      state.mediaClips.push({
        el: audio,
        kind: 'audio',
        trackType: audio._trackType || 'sfx',
        loop: !!audio.loop,
        start: audio._startTime || 0,
        end: totalDur,
        offset: 0,
        lastOffset: null,
        driftSamples: 0,
        baseVolume: audio._baseVolume || audio.volume,
        fadeIn: audio._fadeIn || 0,
        fadeOut: audio._fadeOut || 0
      });
    });

    // 3. Scene videos (inside composite iframe) are discovered dynamically
    //    in syncMedia because they live in the iframe DOM
  }

  // Discover scene videos from the composite iframe and add to registry if not already tracked.
  function discoverSceneVideos() {
    if (!state.compositeLoaded) return;
    try {
      var doc = els.previewIframe.contentWindow && els.previewIframe.contentWindow.document;
      if (!doc) return;
      var meta = els.previewIframe.contentWindow.__MP_SCENE_META;
      if (!meta) return;
      var videos = doc.querySelectorAll('video');
      for (var vi = 0; vi < videos.length; vi++) {
        var v = videos[vi];
        if (v._mpRegistered) continue;
        var sceneEl = v.closest('.mp-scene');
        if (!sceneEl) continue;
        var sceneId = sceneEl.getAttribute('data-scene-id');
        var sceneMeta = null;
        for (var mi = 0; mi < meta.length; mi++) {
          if (meta[mi].id === sceneId) { sceneMeta = meta[mi]; break; }
        }
        if (!sceneMeta) continue;
        var startAt = parseFloat(v.getAttribute('data-start-at') || '0');
        v._mpRegistered = true;
        v._mpSceneEl = sceneEl;
        // Scene videos never own the audio; unmuted media in the iframe is
        // also refused play() by the autoplay policy (parent-page clicks
        // don't activate the frame). Enforce as a property too -- component
        // scripts can undo the attribute.
        try { v.muted = true; } catch (eM) {}
        // The transport owns every scene-video clock. Codegen components
        // sometimes author their own scrub drivers (a GSAP proxy writing
        // currentTime every frame from its own t=0 clock, canplay->pause
        // handlers) -- two drivers on one clock reads as "the video snaps
        // back to the start, crawls behind the film, then jumps". Shadow
        // the setter: component writes are ignored; the sync loop seeks
        // through the native setter (_mpSeek).
        try {
          var win0 = v.ownerDocument.defaultView;
          var ctDesc = Object.getOwnPropertyDescriptor(win0.HTMLMediaElement.prototype, 'currentTime');
          if (ctDesc && ctDesc.set) {
            v._mpSeek = (function(vv, dd) { return function(t9) { dd.set.call(vv, t9); }; })(v, ctDesc);
            Object.defineProperty(v, 'currentTime', {
              configurable: true,
              get: (function(vv, dd) { return function() { return dd.get.call(vv); }; })(v, ctDesc),
              set: (function(vv) { return function(x9) {
                if (window.__MP_SYNCDEBUG && !vv._mpCtBlockLogged) {
                  vv._mpCtBlockLogged = true;
                  try { console.log('[ct-blocked] component script tried to seek', (vv.currentSrc || vv.src || '?').split('/').pop().slice(0, 40), 'to', Number(x9).toFixed(2), '-- the transport owns this clock'); } catch (eCB) {}
                }
              }; })(v)
            });
          }
        } catch (eSh) {}
        if (window.__MP_SYNCDEBUG) {
          ['emptied', 'abort', 'stalled', 'error', 'loadstart'].forEach(function(evn) {
            v.addEventListener(evn, function() {
              try { console.log('[media-ev]', evn, (v.currentSrc || v.src || '?').split('/').pop().slice(0, 40), 'ct', v.currentTime.toFixed(2), 'rs', v.readyState, 'net', v.networkState); } catch (eE) {}
            });
          });
        }
        // Detect if this video is the speaker track (PiP speaker scenes)
        var isSpeakerVideo = !!(v.src && isSpeakerVideoSrc(v.src));
        state.mediaClips.push({
          el: v,
          kind: 'scene-video',
          sceneEl: sceneEl,
          sceneId: sceneId,
          start: sceneMeta.start,
          end: sceneMeta.start + sceneMeta.duration,
          offset: startAt,
          isSpeaker: !!isSpeakerVideo,
          derived: !!v.getAttribute('data-mp-derived'),
          lastOffset: null,
          driftSamples: 0
        });
      }
    } catch(e) {}
  }

  // Media source-map (EDL) client math -- MUST match core/media-edl.ts.
  // Maps a video's output clock (scene-local time) to source time through
  // ordered {src_start, src_end, rate} segments; past the end -> freeze.
  function edlMapClient(segs, t) {
    var acc = 0;
    for (var i = 0; i < segs.length; i++) {
      var s = segs[i];
      // Hold/freeze: park frame src_start for its hold-seconds (frozen so the
      // preview holds the exact frame instead of creeping at 0.1x).
      if (typeof s.hold === 'number' && s.hold > 0) {
        if (t < acc + s.hold) return { src: s.src_start, rate: 0, frozen: true };
        acc += s.hold;
        continue;
      }
      // Timelapse segments are cap-exempt (mirrors mapSourceTime in
      // media-edl.ts EXACTLY -- clamping tl to 16x here made the preview
      // play the beat ~15% long and land every later pin late).
      var rate = s.tl ? Math.min(2000, Math.max(0.1, s.rate || 1)) : Math.min(16, Math.max(0.1, s.rate || 1));
      if (s.src_end <= s.src_start) continue;
      var outDur = (s.src_end - s.src_start) / rate;
      if (t < acc + outDur) {
        if (s.tl && rate > 8) {
          // Sampled flipbook, same 0.45s quantum as the render; the final
          // step parks on the landing frame so the boundary is seamless.
          if (t - acc > outDur - 0.45) return { src: Math.max(s.src_start, s.src_end - 0.05), rate: rate, frozen: false };
          var q = Math.floor((t - acc) / 0.45) * 0.45;
          return { src: Math.min(s.src_end - 0.05, s.src_start + q * rate), rate: rate, frozen: false };
        }
        return { src: s.src_start + (t - acc) * rate, rate: rate, frozen: false };
      }
      acc += outDur;
    }
    var last = segs[segs.length - 1];
    if (last && typeof last.hold === 'number' && last.hold > 0) return { src: last.src_start, rate: 1, frozen: true };
    return { src: Math.max(last.src_start, last.src_end - 0.05), rate: 1, frozen: true };
  }

  // Unified media sync -- three-tier drift correction for all media elements.
  function syncMedia(time, playing) {
    // Discover any new scene videos from iframe
    discoverSceneVideos();

    for (var ci = 0; ci < state.mediaClips.length; ci++) {
      var clip = state.mediaClips[ci];
      var el = clip.el;

      // ── Speaker: continuous base layer, always playing when state.playing ──
      if (clip.kind === 'speaker') {
        // The clip for THIS film time: per-scene takes swap the source at
        // the cut (measured live, proj_780a33d0: one element playing take
        // one for the whole film seeked past its end on scenes 2 and 3 and
        // shuddered there). A scene with no take shows no camera.
        var want = speakerClipForTime(time);
        if (!want) { el.style.display = 'none'; continue; }
        var wantBase = want.url.split('/').pop();
        var swapped = false;
        if (!el.src || el.src === '' || el.src === window.location.href || el.src.indexOf(wantBase) < 0) {
          swapped = true;
          var sby = els.speakerBg2;
          if (sby && sby.src && sby.src.indexOf(wantBase) >= 0) {
            // HARD CUT: the standby already holds this take at its trim.
            // Swap roles; the old active becomes the standby for the scene
            // after this one.
            sby.style.display = el.style.display;
            sby.muted = el.muted;
            el.style.display = 'none';
            try { el.pause(); } catch (eP0) {}
            el.muted = true;
            els.speakerBg = sby; els.speakerBg2 = el;
            el = sby; clip.el = sby;
          } else {
            el.src = want.url;
            el.load();
          }
          clip.lastOffset = null;
          clip.driftSamples = 0;
        }
        preloadNextSpeakerClip(time);
        state.speakerTrimStart = want.trimStart;
        state.speakerTrimEnd = want.trimEnd;
        state.speakerSceneStart = want.sceneStart;
        // ONE RECORDING, SEVERAL TAKES: the clips are windows of ONE file,
        // so the source never changes at the cut and the swap above never
        // fires -- the voice played straight through the dead air between
        // takes and ran ~1.2s behind the mouth from scene 2 on (measured
        // live, proj_9e650f1a: the scene's own rig camera cut to 5.85s,
        // this element kept playing from 4.66s, and the guard below treats
        // < 2s as "the speaker is the clock"). A new window on the same
        // file IS a cut: seek to its trim, once.
        var winKey = wantBase + '|' + want.trimStart + '|' + want.sceneStart;
        // A take just trimmed or cut: land on the new frame exactly -- the
        // play-through guard below swallowed a 0.1 s trim (Marc).
        var edited = clip._edit !== (state._takeEditN || 0);
        clip._edit = state._takeEditN || 0;
        if (edited && swapped) {
          var eT = speakerSourceTime(time);
          if (eT > want.trimEnd) eT = want.trimEnd;
          try { if (Math.abs((Number(el.currentTime) || 0) - eT) > 0.02) el.currentTime = eT; } catch (eE) {}
        }
        if (clip._window !== undefined && (clip._window !== winKey || edited) && !swapped) {
          var cutT = speakerSourceTime(time);
          if (cutT > want.trimEnd) cutT = want.trimEnd;
          // CONTIGUOUS WINDOWS PLAY THROUGH: "record all" cuts one file into
          // windows that meet end to start, so at the cut the element is
          // already where the next window begins. Seeking a playing video
          // to (almost) its own position stalls it for a few frames -- the
          // small repeat at every cut (measured live, proj_25b2858c at
          // 17.9s). Seek only when the jump is real (a de-aired gap, a
          // scrub); drift correction below keeps the rest honest.
          var curT = 0;
          try { curT = Number(el.currentTime) || 0; } catch (eCur) {}
          if (Math.abs(curT - cutT) > (edited ? 0.02 : 0.12)) {
            try { el.currentTime = cutT; } catch (eCut) {}
            clip._lastSeekTs = (window.performance && performance.now) ? performance.now() : Date.now();
          }
          clip.lastOffset = null;
          clip.driftSamples = 0;
        }
        clip._window = winKey;
        // Visibility: show on speaker scenes, hide on opaque scenes -- and
        // hide when the scene carries its own camera inside the rig (a
        // scene with camera moves): that one zooms, this one only plays
        // the voice underneath.
        var speakerActive = isSpeakerScene(state.currentSceneIndex) && !sceneHasRigCamera(state.currentSceneIndex);
        if (speakerActive) {
          el.style.display = 'block';
          els.previewIframe.style.background = 'transparent';
        } else {
          el.style.display = 'none';
        }
        // Always sync time + play/pause regardless of visibility
        // Speaker plays continuously so audio is uninterrupted
        // Film time -> source time of the active clip (its trim, from the
        // scene it belongs to).
        var target = speakerSourceTime(time);
        if (target > state.speakerTrimEnd) target = state.speakerTrimEnd;
        var spkDrift = Math.abs(el.currentTime - target);
        if (!playing && el.paused) {
          // PAUSED IS A FRAME: show exactly the frame under the playhead. The
          // drift tiers below (hard sync only past 0.5 s) are for a rolling
          // clock; parked, they left a scene click or a 0.3 s trim showing
          // the wrong frame. A file still loading gets the seek when it can.
          if (el.readyState >= 1) {
            if (spkDrift > 0.04) { try { el.currentTime = target; } catch (eF) {} }
          } else if (el.src && el._mpSeekOnMeta !== el.src) {
            // Once per file being loaded (an element with no file yet never
            // fires, so the guard is the file, not a flag).
            // (\`el\` is this loop's var: the next clip reassigns it before
            // the event fires -- hold this element.)
            var spkEl = el;
            spkEl._mpSeekOnMeta = spkEl.src;
            spkEl.addEventListener('loadedmetadata', function() {
              if (!spkEl.paused) return;
              var tt = speakerSourceTime(state.masterTime || 0);
              if (tt > state.speakerTrimEnd) tt = state.speakerTrimEnd;
              try { spkEl.currentTime = tt; } catch (eM) {}
            }, { once: true });
          }
        } else if (playing && !el.paused && el.readyState >= 3 && !state.forceSync && spkDrift < 2) {
          // The speaker IS the clock while rolling: never corrective-seek it
          // (that snaps the picture AND blips the voice). The clock follows
          // it instead (see animLoop).
        } else {
          syncElement(clip, el, target, playing, false);
        }
        if (playing && el.paused) { try { el.play().catch(function(eP) { if (!clip._playFailLogged) { clip._playFailLogged = true; console.warn('[play-fail] speaker', eP && eP.name, String((eP && eP.message) || '').slice(0, 100)); } }); } catch (eS) {} }
        else if (!playing && !el.paused) el.pause();
        // Unmute when playing (audio should be heard even on non-speaker scenes)
        el.muted = !playing;
        // THE VOICE HAS A LEVEL: the film's (speaker_track.volume) times the
        // transport's slider. The slider used to reach only the audio tracks,
        // so on a speaker film -- where the voice IS this element -- it did
        // nothing (Marc: "it works sometimes. It's not working right now").
        // Set every tick on the active element: the A/B swap at a cut hands
        // over a standby that never heard the slider.
        var spkVol = speakerVoiceLevel();
        if (Math.abs((el.volume || 0) - spkVol) > 0.005) { try { el.volume = spkVol; } catch (eV) {} }
        continue;
      }

      // ── Scene videos: only active when their scene is visible ──
      if (clip.kind === 'scene-video') {
        var sceneVisible = false;
        try {
          sceneVisible = clip.sceneEl.style.visibility !== 'hidden' && parseFloat(clip.sceneEl.style.opacity || '0') > 0;
        } catch(e) {}
        if (!sceneVisible) {
          if (!el.paused) el.pause();
          clip.lastOffset = null;
          clip.driftSamples = 0;
          continue;
        }
        var localTime = time - clip.start;
        if (localTime < 0 || localTime > (clip.end - clip.start)) {
          if (!el.paused) el.pause();
          continue;
        }
        // Derived mirrors (callout clones) always follow their BASE clip's
        // adopted source-map: the clone may have been created before the
        // EDL stamp landed on the base, so its own attrs cannot be trusted.
        if (clip.derived) {
          if (!clip.baseClip) {
            for (var bi = 0; bi < state.mediaClips.length; bi++) {
              var bc = state.mediaClips[bi];
              if (bc !== clip && bc.kind === 'scene-video' && !bc.derived && bc.sceneId === clip.sceneId &&
                  (bc.el.getAttribute('src') || '') === (el.getAttribute('src') || '')) { clip.baseClip = bc; break; }
            }
          }
          if (clip.baseClip) {
            clip.edl = clip.baseClip.edl;
            clip.offset = clip.baseClip.offset;
          }
        }
        // Media source-map: the stamp script writes data-mp-edl during doc
        // parse; read it lazily (once seen, cached on the clip).
        if (clip.edl === undefined && !clip.isSpeaker) {
          var edlRaw = el.getAttribute('data-mp-edl');
          if (edlRaw) {
            try { clip.edl = JSON.parse(edlRaw); } catch (e) { clip.edl = null; }
            if (clip.edl && !clip.edl.length) clip.edl = null;
            if (clip.edl && window.__MP_SYNCDEBUG) {
              try { console.log('[edl] adopted', (el.currentSrc || el.src || '').split('/').pop().slice(0, 40), edlRaw); } catch (e5) {}
            }
          }
        }
        var target;
        if (clip.isSpeaker && speakerTrackIsPerScene()) {
          // A TAKE PER SCENE: this scene's speaker video plays ITS OWN take
          // from its own trim (data-start-at), held on its last frame. The
          // shared speaker clock is the scene the playhead is in, so through
          // a crossfade the OUTGOING scene's camera read the incoming take's
          // clock -- 0.15 s -- and showed its own opening frame (Marc,
          // proj_54cbf8e0 at 9.5 s: "showing me sitting down again").
          target = clip.offset + localTime;
          var ownEnd = speakerTrimEndForScene(clip.sceneId);
          if (target > ownEnd) target = ownEnd;
        } else if (clip.isSpeaker) {
          // Speaker-sourced video: sync to speaker track timeline
          // Uses same trim values as the speaker bg -- single source of truth
          target = speakerSourceTime(time);
          if (target > state.speakerTrimEnd) target = state.speakerTrimEnd;
        } else if (clip.edl) {
          // Edited media: map through the source-map; play at the active
          // segment's rate so the clock advances at the same slope the
          // target does (drift stays flat between corrections).
          var m = edlMapClient(clip.edl, localTime);
          target = m.src;
          if (m.frozen) {
            if (el.playbackRate !== 1) { try { el.playbackRate = 1; } catch (e) {} }
            clip._edlFast = false;
            // Source exhausted: hold the last frame for the rest of the scene.
            syncElement(clip, el, target, false, true);
            continue;
          }
          if (m.rate > 4) {
            // Browsers can't DECODE H.264 at timelapse rates -- playbackRate
            // silently underdelivers and the picture looks ~1x. Render
            // timelapse honestly as rapid seeks of a paused element.
            clip._edlFast = true;
            if (el.playbackRate !== 1) { try { el.playbackRate = 1; } catch (e) {} }
            syncElement(clip, el, target, false, true);
            continue;
          }
          clip._edlFast = false;
          clip._baseRate = m.rate;
          if (!clip._chasing && el.playbackRate !== m.rate) { try { el.playbackRate = m.rate; } catch (e) {} }
        } else {
          // Regular video asset: start_at is source offset
          target = clip.offset + localTime;
          clip._baseRate = 1;
          // A TIMED clip before its cue (start_at = -at): parked on its first
          // frame, paused. It used to PLAY unseen from the scene's start --
          // re-seeked to 0 every 1.25 s, and once starved never seeked, so a
          // 4 s cutaway ran off its end before it landed and showed as a
          // frozen still (Marc, proj_b1f4b7cd: "in a car, it's just a frozen
          // still"). Primed with preload so it is ready when it cuts in.
          if (target < 0) {
            if (!el.paused) el.pause();
            if (el.preload !== 'auto') { try { el.preload = 'auto'; } catch (eP) {} }
            if (el.currentTime > 0.05 && el.readyState >= 1) { try { if (el._mpSeek) el._mpSeek(0); else el.currentTime = 0; } catch (eS) {} }
            clip.lastOffset = null;
            clip.driftSamples = 0;
            continue;
          }
        }
        syncElement(clip, el, target, playing, true);
        continue;
      }

      // ── Audio: global timeline ──
      if (clip.kind === 'audio') {
        // Sound cues are one-shots, 50-90ms long: shorter than play()'s own
        // start-up. Windowed like a voiceover, a cue started late and the
        // next tick paused it past its window -- unheard (Marc, proj_86591051:
        // "the sound effects are in the effects layer but you can't hear
        // them"). A cue FIRES when the playhead crosses its start and rings
        // out; only a cue far outside its window is stopped.
        if (el._cue) {
          var prevT = clip._prevTime;
          clip._prevTime = time;
          var cueDur = (el.duration && isFinite(el.duration)) ? el.duration : 0.3;
          var cueLocal = time - (clip.start || 0);
          if (!playing) { if (!el.paused) el.pause(); continue; }
          // Crossed its start since the last tick (a janky tick can step
          // clean over a 90ms cue -- it still fires, from the top), or the
          // playhead landed inside it by a seek / play.
          var crossed = (prevT !== undefined && prevT !== null && prevT < clip.start && cueLocal >= 0 && cueLocal < cueDur + CUE_RING_S) ||
            ((prevT === undefined || prevT === null || prevT > time) && cueLocal >= 0 && cueLocal < cueDur);
          if (crossed) {
            try { el.currentTime = cueLocal < cueDur ? cueLocal : 0; } catch (eCq) {}
            el.play().catch(function() {});
          } else if (!el.paused && (cueLocal < -0.05 || cueLocal > cueDur + CUE_RING_S)) {
            el.pause();
          }
          continue;
        }
        var dur = el.duration;
        if (!dur || !isFinite(dur)) continue;
        var trim = el._trimStart || 0;
        if (clip.loop) {
          // Looping music: spans the whole timeline.
          syncElement(clip, el, (trim + time) % dur, playing, false);
        } else {
          // Voiceover/sfx/music: only audible inside its window on the global
          // timeline. Source position is time relative to the clip's start,
          // after the trimmed head, for the clip's length.
          var local = time - (clip.start || 0);
          var span = el._clipDur > 0 ? Math.min(el._clipDur, dur - trim) : dur - trim;
          if (local < 0 || local >= span) {
            if (!el.paused) el.pause();
            clip.lastOffset = null;
            continue;
          }
          syncElement(clip, el, trim + local, playing, false);
        }
        continue;
      }
    }
  }

  // Live media-rate badge (next to the time display): the ACTIVE scene's
  // edited video, its mapped segment rate, and the measured actual advance.
  // Called from updateTimeDisplay so it works PAUSED and while scrubbing,
  // not just during playback; self-throttled.
  function updateRateBadge(time) {
    var el = document.getElementById('rate-badge');
    if (!el) return;
    var nowRb = (window.performance && performance.now) ? performance.now() : Date.now();
    if (state._rbTs && nowRb - state._rbTs < 300) return;
    state._rbTs = nowRb;
    var best = null;
    for (var i = 0; i < (state.mediaClips || []).length; i++) {
      var c = state.mediaClips[i];
      if (c.kind !== 'scene-video' || c.isSpeaker || !c.edl) continue;
      var visible = false;
      try { visible = c.sceneEl.style.visibility !== 'hidden' && parseFloat(c.sceneEl.style.opacity || '0') > 0; } catch (eV) {}
      if (!visible) continue;
      var local = time - c.start;
      if (local < 0 || local > (c.end - c.start)) continue;
      best = { clip: c, m: edlMapClient(c.edl, local) };
      break;
    }
    if (!best) { el.style.display = 'none'; state._rbPrev = null; return; }
    var label, bg, fg;
    if (best.m.frozen) {
      label = '❄ frozen';
      bg = 'var(--border-secondary)'; fg = 'var(--content-secondary)';
      state._rbPrev = null;
    } else {
      var rate = best.m.rate;
      var meas = '';
      var ct = best.clip.el.currentTime;
      var prev = state._rbPrev;
      if (state.playing && prev && prev.clip === best.clip && time > prev.time + 0.3) {
        var actual = (ct - prev.ct) / (time - prev.time);
        if (isFinite(actual) && actual >= 0) meas = ' · actual ' + actual.toFixed(1) + '×';
      }
      state._rbPrev = { clip: best.clip, ct: ct, time: time };
      label = '\u25B6 ' + fmtRate(rate) + meas;
      bg = rate >= 6 ? 'var(--red-200)' : (rate > 1.2 ? 'var(--orange-200)' : '#eff6ff');
      fg = rate >= 6 ? 'var(--red-500)' : (rate > 1.2 ? '#92400e' : 'var(--blue-500)');
    }
    el.textContent = label;
    el.style.display = 'inline-block';
    el.style.background = bg;
    el.style.color = fg;
  }

  // Core drift-correcting sync for a single element.
  function syncElement(clip, el, target, playing, isSceneVideo) {
    var drift = Math.abs(el.currentTime - target);
    var offset = target - el.currentTime;
    var prevOffset = clip.lastOffset;
    clip.lastOffset = offset;

    // Seeking a *playing* media element re-buffers and glitches the output, so
    // we never micro-correct playing audio OR video -- only hard-sync on a large
    // jump. (Previously audio was micro-seeked every few frames at clip start,
    // where play() latency briefly inflates drift -> seconds of garbled stutter
    // until it stabilized.) A clean clock advances on its own once playing.
    var isPlayingMedia = !el.paused && (el.tagName === 'VIDEO' || el.tagName === 'AUDIO');

    // Seek-storm guards. Seeking a STARVED element restarts its buffering, the
    // element stalls again, drift regrows, we seek again -- a visible ~1s
    // shudder-loop. (1) Never seek the same clip more than once per 750ms.
    // (2) While a playing video is starved (readyState < 3), let it buffer
    // instead of correcting, unless drift is truly runaway (>3s).
    var now = (window.performance && performance.now) ? performance.now() : Date.now();
    var seekAllowed = !clip._lastSeekTs || (now - clip._lastSeekTs) > (clip._edlFast ? 200 : 1250);
    var starved = (el.tagName === 'VIDEO') ? el.readyState < 3 : (isPlayingMedia && el.readyState < 3);
    // A starving video gets exactly ONE positioning seek (so the browser
    // fetches from the right offset), then we stop touching it: every
    // further seek past the buffer edge aborts the download and restarts
    // it, pinning readyState at 1 indefinitely.
    var seekBlocked = starved && clip._starveSeeked === true;
    function doSeek(t) {
      if (starved) clip._starveSeeked = true;
      if (window.__MP_SYNCDEBUG) {
        try { console.log('[sync-seek]', (el.currentSrc || el.src || el.tagName).split('/').pop().slice(0, 40), 'film', (state.masterTime || 0).toFixed(2), 'from', el.currentTime.toFixed(2), 'to', t.toFixed(2), 'drift', drift.toFixed(2), 'rs', el.readyState, 'playing', !el.paused, 'starved', starved, 'recovered', justRecovered); } catch (e4) {}
      }
      if (el._mpSeek) el._mpSeek(t); else el.currentTime = t;
      clip._lastSeekTs = now;
      clip.driftSamples = 0;
      clip._wasStarved = false;
    }

    // Smooth catch-up: a healthy, PLAYING, muted scene video that's moderately
    // off chases sync (1.6x behind / 0.7x ahead) instead of hard-seeking -- the
    // seek is a visible snap, the chase is invisible on screen content.
    //
    // The speaker PiP is a MUTED picture of the camera whose audio lives on the
    // separate speaker-bg element (the clock). It must chase that clock TIGHTLY
    // or the face lip-syncs ~0.5s off the voice. Bending a muted bubble's rate
    // is inaudible, so it chases like any other scene video -- just to a tighter
    // lock. (The actual audio element is kind:'speaker', handled elsewhere and
    // never reaches here, so its rate is still never bent.) Cuts still seek.
    var chaseStart = clip.isSpeaker ? 0.1 : 0.3;   // start locking sooner for the PiP
    var chaseEnd = clip.isSpeaker ? 0.05 : 0.12;   // and hold it tighter (~1 frame)
    var chaseEligible = isSceneVideo && isPlayingMedia && el.readyState >= 3;
    if (chaseEligible && drift > chaseStart && drift <= 3 && !firstTick && !(prevOffset !== null && Math.abs(offset - prevOffset) > 0.5)) {
      var base = clip._baseRate || 1;
      var chase = (target > el.currentTime) ? Math.min(4, base * 1.6) : Math.max(0.5, base * 0.7);
      if (el.playbackRate !== chase) { try { el.playbackRate = chase; } catch (e6) {} }
      if (!clip._chasing && window.__MP_SYNCDEBUG) {
        try { console.log('[chase] start', (el.currentSrc || '').split('/').pop().slice(0, 40), 'film', (state.masterTime || 0).toFixed(2), 'drift', drift.toFixed(2), 'rate', chase.toFixed(2)); } catch (e8) {}
      }
      clip._chasing = true;
      return;
    }
    if (clip._chasing && (drift <= chaseEnd || !isPlayingMedia)) {
      var base2 = clip._baseRate || 1;
      if (el.playbackRate !== base2) { try { el.playbackRate = base2; } catch (e7) {} }
      clip._chasing = false;
      if (window.__MP_SYNCDEBUG) {
        try { console.log('[chase] end', (el.currentSrc || '').split('/').pop().slice(0, 40), 'film', (state.masterTime || 0).toFixed(2), 'drift', drift.toFixed(2)); } catch (e9) {}
      }
    }

    // A starved clip is NEVER seeked -- seeking restarts its buffering, which
    // is the storm's fuel. A frozen frame that catches up beats a shuddering
    // one. The moment it recovers (readyState >= 3), one hard sync realigns it.
    if (starved) {
      if (!clip._wasStarved) {
        clip._starveT0 = now;
        if (window.__MP_SYNCDEBUG) {
          try { console.log('[starve] begin', (el.currentSrc || '').split('/').pop().slice(0, 40), 'film', (state.masterTime || 0).toFixed(2), 'ct', el.currentTime.toFixed(2), 'rs', el.readyState); } catch (eA) {}
        }
      }
      clip._wasStarved = true;
    }
    else { clip._starveSeeked = false; }
    var justRecovered = !starved && clip._wasStarved === true;
    if (justRecovered && window.__MP_SYNCDEBUG) {
      try { console.log('[starve] end', (el.currentSrc || '').split('/').pop().slice(0, 40), 'film', (state.masterTime || 0).toFixed(2), 'after', ((now - (clip._starveT0 || now)) / 1000).toFixed(1) + 's', 'drift', drift.toFixed(2)); } catch (eC) {}
    }

    // Tier 1: Hard sync (>500ms drift)
    var firstTick = prevOffset === null;
    var offsetJumped = !firstTick && Math.abs(offset - prevOffset) > 0.5;
    if (drift > HARD_SYNC_THRESHOLD && (firstTick || offsetJumped || justRecovered || drift > 3)) {
      // offsetJumped = a discrete map jump (segment boundary / cut), not
      // drift: exempt from the anti-storm cooldown so dense EDLs (many
      // segments close together) cut on time. Starvation still gates.
      if ((seekAllowed || offsetJumped || justRecovered) && !seekBlocked) doSeek(target);
    }
    // Tier 2: Strict sync (>40ms, 2 consecutive -- skip for playing media to avoid stutter)
    else if (!isPlayingMedia && !seekBlocked && drift > STRICT_SYNC_THRESHOLD) {
      clip.driftSamples = (clip.driftSamples || 0) + 1;
      if (clip.driftSamples >= STRICT_REQUIRED_SAMPLES && seekAllowed) {
        doSeek(target);
      }
    }
    // Tier 3: Force sync (>20ms, on seek/play/pause transitions only)
    else if (!isPlayingMedia && !seekBlocked && state.forceSync && drift > FORCE_SYNC_THRESHOLD) {
      if (seekAllowed) doSeek(target);
    }
    else {
      clip.driftSamples = 0;
    }

    // Play/pause
    if (playing && el.paused) {
      // The user is playing now -- let the browser buffer aggressively
      // (preview surfaces load with preload="metadata" to keep OPEN cheap).
      if (el.preload !== 'auto') { try { el.preload = 'auto'; } catch (e) {} }
      el.play().catch(function(err) {
        // A rejected play() is invisible otherwise -- the element just sits
        // paused while the film rolls (the autoplay-policy failure mode).
        // Always logged (once per element): it lands in the session log so
        // remote debugging sees WHY sound/picture stayed dead.
        if (!clip._playFailLogged) {
          clip._playFailLogged = true;
          try { console.warn('[play-fail]', (el.currentSrc || el.src || '?').split('/').pop().slice(0, 40), err && err.name, String((err && err.message) || '').slice(0, 100)); } catch (eF) {}
        }
      });
    } else if (!playing && !el.paused) {
      el.pause();
    }
  }

  // ── Audio Management ──

  function resolveAudioUrl(source) {
    if (!source) return null;
    if (source.indexOf('http') === 0) return source;
    var prefix = '/data/media-producer/';
    if (source.indexOf(prefix) === 0) {
      return '/assets/' + source.substring(prefix.length);
    }
    return source;
  }

  // A PHONE IGNORES A MEDIA ELEMENT'S VOLUME: iOS plays every <audio> at full
  // level whatever .volume says, so the music bed set to 0.14 under the voice
  // played at 1.0 in the phone Preview (Marc, Oct 21: "a thumping music track
  // ... very loud"). On a phone each track's level goes through a Web Audio
  // gain instead, which iOS honours: the element stays at 1 and its .volume
  // reads and writes the gain, so every fade, duck and slider in this file
  // works unchanged. The context is resumed inside the tap (resumeAudioLevels).
  var audioLevelCtx = null;
  function levelThroughGain(audio) {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioLevelCtx) audioLevelCtx = new AC();
      var gain = audioLevelCtx.createGain();
      audioLevelCtx.createMediaElementSource(audio).connect(gain);
      gain.connect(audioLevelCtx.destination);
      var level = audio.volume;
      Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'volume').set.call(audio, 1);
      gain.gain.value = level;
      Object.defineProperty(audio, 'volume', {
        configurable: true,
        get: function() { return level; },
        set: function(v) { level = Math.max(0, Math.min(1, Number(v) || 0)); gain.gain.value = level; }
      });
    } catch (e) {}
  }
  // Inside a tap: a phone starts an audio context suspended.
  function resumeAudioLevels() {
    try { if (audioLevelCtx && audioLevelCtx.state !== 'running') audioLevelCtx.resume(); } catch (e) {}
  }
  function initAudio() {
    destroyAudio();
    state.musicStarted = false;
    var p = state.currentProject;
    // The scenes' sound cues play as sfx elements at the scene's start + at
    // (flagged _cue: they draw on the Effects lane, not the audio lane).
    var cueTracks = [];
    ((p && p.scenes) || []).forEach(function(sc, si) {
      (sc.sfx || []).forEach(function(cue) {
        if (!cue || !cue.src) return;
        cueTracks.push({ source: cue.src, type: 'sfx', id: 'cue:' + cue.id, volume: cue.volume != null ? cue.volume : 0.8,
          // A cue that LANDS on its moment (a riser) starts its length before it.
          start_time: sceneOffset(si) + Math.max(0, (Number(cue.at) || 0) - (cue.lands && Number(cue.duration) > 0 ? Number(cue.duration) : 0)), _cue: true });
      });
    });
    if (!p || ((!p.audio || !p.audio.tracks || !p.audio.tracks.length) && !cueTracks.length)) {
      els.audioIndicator.innerHTML = '';
      els.audioIndicator.className = 'audio-indicator';
      return;
    }

    var tracks = ((p.audio && p.audio.tracks) || []).concat(cueTracks);
    var count = 0;
    tracks.forEach(function(track) {
      var url = resolveAudioUrl(track.source);
      if (!url) return;

      var audio = document.createElement('audio');
      audio.preload = 'auto';
      audio.src = url;
      audio.volume = typeof track.volume === 'number' ? track.volume : 1;
      if (track.loop) audio.loop = true;

      audio._trackType = track.type || 'sfx';
      audio._trackId = track.id || '';
      audio._fadeIn = track.fade_in || 0;
      audio._fadeOut = track.fade_out || 0;
      audio._baseVolume = audio.volume;
      // When on the global timeline this track begins (voiceover clips are
      // staggered per scene). Looping music spans the whole timeline.
      audio._startTime = typeof track.start_time === 'number' ? track.start_time : 0;
      // The source head skipped (a drop landed on the film's beat) and the
      // clip length (a bar repeated by two clips of one song) -- the render
      // honours both, so the preview must too (it played the song from 0).
      audio._trimStart = Number(track.trim_start) > 0 ? Number(track.trim_start) : 0;
      audio._clipDur = Number(track.duration) > 0 ? Number(track.duration) : 0;
      audio._cue = !!track._cue;
      if (IS_MOBILE) levelThroughGain(audio);

      // Kick off buffering now (on project load) so the first clip is decoded
      // well before the user hits play -- avoids a cold-start garble on scene 1.
      try { audio.load(); } catch (e) {}

      state.audioElements.push(audio);
      count++;
    });

    if (count > 0) {
      // Compact count chip next to the volume icon; the word "tracks" lives
      // in the tooltip so the bar stays narrow.
      els.audioIndicator.textContent = String(count);
      els.audioIndicator.title = count + ' audio track' + (count > 1 ? 's' : '');
      els.audioIndicator.className = 'audio-indicator has-audio';
    } else {
      els.audioIndicator.innerHTML = '';
      els.audioIndicator.className = 'audio-indicator';
    }
    buildMediaClips();
    renderAudioLanes();
    // Clip widths need each track's real duration -- re-render as metadata lands.
    state.audioElements.forEach(function(audio) {
      audio.addEventListener('loadedmetadata', renderAudioLanes);
    });
  }

  // Draw music coverage + voiceover/sfx clip windows under the timeline slider,
  // so where the music starts (and any silent gaps) is VISIBLE in the studio.
  function renderAudioLanes() {
    var wrap = document.getElementById('audio-lanes');
    if (!wrap) return;
    wrap.innerHTML = '';
    var total = state.totalDuration || calcTotalDuration();
    if (!(total > 0) || !state.audioElements.length) return;
    // With a speaker lane, the narration is drawn as the speaker clip block
    // (waveform + words inside it) -- the extra voiceover line is noise.
    var hasSpkLane = laneLayout().speaker >= 0;
    state.audioElements.forEach(function(audio) {
      if (hasSpkLane && audio._trackType === 'voiceover') return;
      if (audio._cue) return; // a sound cue draws on the Effects lane
      var start = audio._startTime || 0;
      var dur = (audio.duration && isFinite(audio.duration)) ? audio.duration : 0;
      if (dur > 0) dur = audio._clipDur > 0 ? Math.min(audio._clipDur, dur - (audio._trimStart || 0)) : dur - (audio._trimStart || 0);
      // Looping music covers from its start to the end of the film.
      var end = audio.loop ? total : (dur > 0 ? Math.min(start + dur, total) : total);
      if (end <= start) return;
      var seg = document.createElement('div');
      seg.className = 'audio-lane-seg ' + (audio._trackType || 'sfx');
      seg.style.left = ((start / total) * 100).toFixed(2) + '%';
      seg.style.width = (((end - start) / total) * 100).toFixed(2) + '%';
      var name = (audio._trackId || audio._trackType || 'audio');
      seg.title = name + ': ' + start.toFixed(1) + 's \\u2192 ' + end.toFixed(1) + 's'
        + (audio._fadeIn ? ' (fade-in ' + audio._fadeIn + 's)' : '')
        + (audio.loop ? ' (loops)' : '');
      if (audio._trackType === 'music') {
        seg.title = musicLaneTitle();
        seg.addEventListener('click', function(ev) { ev.stopPropagation(); if (state.currentProject) openMusicCard(state.currentProject); });
      }
      wrap.appendChild(seg);
    });
    // The speaker clip block sizes itself from the narration element's
    // duration -- redraw the lane once metadata is in (same trigger as us).
    renderLaneLabels();
  }

  function destroyAudio() {
    state.audioElements.forEach(function(audio) {
      audio.pause();
      audio.src = '';
    });
    state.audioElements = [];
    state.musicStarted = false;
    if (state.audioDuckingInterval) {
      clearInterval(state.audioDuckingInterval);
      state.audioDuckingInterval = null;
    }
  }

  // Effective per-track volume = the track's mixed level scaled by the master
  // volume the user controls in the transport bar.
  // The voice's level on a speaker film: the film's own setting
  // (speaker_track.volume, default 1) scaled by the transport's slider.
  function speakerVoiceLevel() {
    var p = state.currentProject;
    var fv = p && p.speaker_track && typeof p.speaker_track.volume === 'number' ? p.speaker_track.volume : 1;
    var mv = (typeof state.masterVolume === 'number') ? state.masterVolume : 1;
    return Math.max(0, Math.min(1, fv)) * mv;
  }
  function effVolume(audio) {
    var mv = (typeof state.masterVolume === 'number') ? state.masterVolume : 1;
    return (audio._baseVolume != null ? audio._baseVolume : 1) * mv;
  }

  // Start or resume audio. Per-clip play/pause + seek is owned by syncMedia
  // (which knows each clip's window); playAudio only unlocks playback within the
  // user gesture and sets levels. It never forces currentTime -- doing so made
  // every staggered voiceover restart from 0 and overlap.
  function playAudio() {
    resumeAudioLevels();
    state.audioElements.forEach(function(audio) {
      // Apply fade-in (music) or the track's level, scaled by master volume.
      if (!state.musicStarted && audio._fadeIn > 0) {
        var targetVol = effVolume(audio);
        audio.volume = 0;
        var fadeSteps = Math.ceil(audio._fadeIn * 20);
        var step = 0;
        var fadeInterval = setInterval(function() {
          step++;
          audio.volume = Math.min(targetVol, (step / fadeSteps) * targetVol);
          if (step >= fadeSteps) clearInterval(fadeInterval);
        }, 50);
      } else {
        audio.volume = effVolume(audio);
      }
      // Unlock the element within the gesture (a phone plays only what the
      // tap started). A clip that is not due yet unlocks MUTED and is paused
      // once play() lands: the old "syncMedia pauses it on the same tick"
      // lost the race on a phone, and every voice line of the film started
      // together over scene 1 (Marc, Oct 8, the Six Tabs mobile preview:
      // "multiple audio tracks playing over themselves").
      if (audio.paused) {
        var due = audioDueAt(audio, state.masterTime || 0);
        if (!due) audio.muted = true;
        audio.play().then(function() {
          if (!due && !audioDueAt(audio, state.masterTime || 0)) audio.pause();
          audio.muted = false;
        }).catch(function(eP) {
          audio.muted = false;
          if (!audio._playFailLogged) {
            audio._playFailLogged = true;
            console.warn('[play-fail] audio', (audio.src || '?').split('/').pop().split('?')[0].slice(0, 40), eP && eP.name, String((eP && eP.message) || '').slice(0, 100));
          }
        });
      }
    });
    state.musicStarted = true;
    startDucking();
  }

  // Is this audio track inside its window at film time t? Looping music
  // always is; a cue or a line only from its start for its length.
  function audioDueAt(audio, t) {
    if (audio.loop) return true;
    var local = t - (audio._startTime || 0);
    if (local < 0) return false;
    var dur = audio.duration;
    var trim = audio._trimStart || 0;
    var span = (dur && isFinite(dur)) ? (audio._clipDur > 0 ? Math.min(audio._clipDur, dur - trim) : dur - trim) : (audio._clipDur > 0 ? audio._clipDur : Infinity);
    return local < span;
  }

  function pauseAudio() {
    state.audioElements.forEach(function(audio) {
      audio.pause();
    });
    stopDucking();
  }

  function stopAudioFull() {
    state.audioElements.forEach(function(audio) {
      audio.pause();
      audio.currentTime = 0;
    });
    state.musicStarted = false;
    stopDucking();
  }

  function startDucking() {
    stopDucking();
    var p = state.currentProject;
    if (!p || !p.audio || !p.audio.ducking) return;
    var mv = (typeof state.masterVolume === 'number') ? state.masterVolume : 1;
    state.audioDuckingInterval = setInterval(function() {
      // THE NARRATION IS ONE SPAN: the bed stays down from the first line to
      // the last, through the breath between lines (the render mixer's
      // DUCK_BRIDGE_S). Keyed on whether a line was playing, it jumped back
      // up in every 0.45 s gap at a cut -- the volume bouncing scene to scene.
      var voActive = inNarration(state.masterTime || 0);

      var curMv = (typeof state.masterVolume === 'number') ? state.masterVolume : 1;
      // Read every tick: the music card's "Under the voice" dial moves it live.
      var cp = state.currentProject;
      var dk = cp && cp.audio && cp.audio.ducking;
      var duckedVolume = (dk && typeof dk.ducked_volume === 'number') ? dk.ducked_volume : 0.12;
      state.audioElements.forEach(function(audio) {
        if (audio._trackType === 'music') {
          // ducked_volume is a RELATIVE multiplier of the track's own level --
          // matching the render mixer, which applies volume=duckedVol on top
          // of the already-volume-filtered track. Treating it as an absolute
          // level made "ducking" RAISE a quiet bed (0.22 base, 0.35 ducked)
          // for the whole narration.
          var base = audio._baseVolume != null ? audio._baseVolume : 1;
          // Ease toward the level (about 0.3 s down, 1 s back up), never a step.
          var want = Math.min(1, (voActive ? base * duckedVolume : base) * curMv);
          var cur = audio.volume;
          var step = (want < cur ? 0.1 / 0.3 : 0.1 / 1.0) * Math.max(base * curMv, 0.01);
          audio.volume = Math.abs(want - cur) <= step ? want : (want > cur ? cur + step : cur - step);
        }
      });
    }, 100);
  }

  var DUCK_BRIDGE_S = 1.5;
  // Is film time t inside the narration -- a voice line, or a breath of under
  // DUCK_BRIDGE_S between two of them?
  function inNarration(t) {
    var wins = [];
    state.audioElements.forEach(function(a) {
      if (a._trackType !== 'voiceover') return;
      var d = a.duration;
      var len = a._clipDur > 0 ? a._clipDur : ((d && isFinite(d)) ? d - (a._trimStart || 0) : 0);
      if (len > 0) wins.push([a._startTime || 0, (a._startTime || 0) + len]);
    });
    wins.sort(function(x, y) { return x[0] - y[0]; });
    var merged = [];
    wins.forEach(function(w) {
      var last = merged[merged.length - 1];
      if (last && w[0] <= last[1] + DUCK_BRIDGE_S) last[1] = Math.max(last[1], w[1]);
      else merged.push([w[0], w[1]]);
    });
    for (var i = 0; i < merged.length; i++) if (t >= merged[i][0] && t < merged[i][1]) return true;
    return false;
  }

  function stopDucking() {
    if (state.audioDuckingInterval) {
      clearInterval(state.audioDuckingInterval);
      state.audioDuckingInterval = null;
    }
    state.audioElements.forEach(function(audio) {
      if (audio._trackType === 'music') {
        audio.volume = effVolume(audio);
      }
    });
  }

  // Auto-load tenant from URL -- handled at end of init (see bottom)

  // Load projects for tenant
  // ── The film's name, renamed in place ──
  function showProjectName(project) {
    var el = els.projectName;
    if (!el || document.activeElement === el) return;
    el.textContent = project.name || project.project_id;
    el.setAttribute('data-ph', 'Untitled film');
    document.title = (project.name || project.project_id) + ' \u00b7 Studio';
  }
  function wireProjectName() {
    var el = els.projectName;
    if (!el) return;
    el.addEventListener('focus', function() {
      el.dataset.was = el.textContent;
      // Select it all: a rename usually replaces the name.
      try { var r = document.createRange(); r.selectNodeContents(el); var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r); } catch (e) {}
    });
    el.addEventListener('keydown', function(e) {
      if (e.key === 'Enter') { e.preventDefault(); el.blur(); }
      if (e.key === 'Escape') { el.textContent = el.dataset.was || ''; el.blur(); }
    });
    el.addEventListener('blur', function() {
      el.scrollLeft = 0;
      var p = state.currentProject;
      var name = String(el.textContent || '').replace(/\\s+/g, ' ').trim();
      if (!p) return;
      if (!name) { el.textContent = p.name || p.project_id; return; }
      if (name === (p.name || '')) { el.textContent = name; return; }
      el.textContent = name;
      el.classList.remove('failed');
      el.classList.add('saving');
      api('PATCH', '/projects/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(p.project_id), { name: name }).then(function(res) {
        el.classList.remove('saving');
        p.name = (res && res.name) || name;
        document.title = p.name + ' \u00b7 Studio';
        // The page titles in the Plan and on the board read the same name.
        document.querySelectorAll('.pv-title, .dv-title').forEach(function(t) { t.textContent = p.name; });
      }).catch(function(err) {
        el.classList.remove('saving');
        el.classList.add('failed');
        el.textContent = el.dataset.was || p.name || '';
        studioStatus('Could not rename: ' + (err.message || err), 'err');
      });
    });
  }

  // ── The film's tags (the Films cards' tags, here too) ──
  var hdrTags = { loaded: false };
  function tagLibraryHref(tag) {
    var ltok = new URLSearchParams(window.location.search).get('token');
    var q = [];
    if (state.tenantId) q.push('tenant=' + encodeURIComponent(state.tenantId));
    if (ltok) q.push('token=' + encodeURIComponent(ltok));
    q.push('tag=' + encodeURIComponent(tag));
    return '/library?' + q.join('&');
  }
  function showProjectTags(project) {
    var box = document.getElementById('hdr-tags');
    if (!box || !project || box.querySelector('input')) return;
    var tags = project.tags || [];
    box.innerHTML = tags.map(function(t) {
      return '<span class="htag" data-htag="' + escAttr(t) + '" title="All films tagged ' + escAttr(t) + '">' + escHtml(t)
        + '<span class="x" data-hun="' + escAttr(t) + '" title="Remove this tag">\u00d7</span></span>';
    }).join('') + '<button class="hdr-addtag" data-hadd="1" title="Tag this film (comma for several)">+ tag</button>';
  }
  function saveProjectTags(next) {
    var p = state.currentProject;
    if (!p) return;
    var was = p.tags || [];
    p.tags = next;
    showProjectTags(p);
    api('PATCH', '/projects/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(p.project_id), { tags: next }).then(function(res) {
      p.tags = (res && res.tags) || next;
      showProjectTags(p);
    }).catch(function(err) {
      p.tags = was;
      showProjectTags(p);
      studioStatus('Could not save tags: ' + (err.message || err), 'err');
    });
  }
  function fillTagChoices() {
    if (hdrTags.loaded || !state.tenantId) return;
    hdrTags.loaded = true;
    api('/library/' + encodeURIComponent(state.tenantId) + '?limit=1').then(function(r) {
      var dl = document.getElementById('hdr-alltags');
      if (dl && r && r.tag_counts) dl.innerHTML = r.tag_counts.map(function(t) { return '<option value="' + escAttr(t.tag) + '">'; }).join('');
    }).catch(function() { hdrTags.loaded = false; });
  }
  function openProjectTagInput(btn) {
    var p = state.currentProject;
    if (!p) return;
    fillTagChoices();
    var input = document.createElement('input');
    input.className = 'hdr-taginput';
    input.setAttribute('list', 'hdr-alltags');
    input.placeholder = 'tag, another';
    btn.replaceWith(input);
    input.focus();
    var done = false;
    function commit(save) {
      if (done) return;
      done = true;
      var add = save ? String(input.value || '').split(',').map(function(t) { return t.replace(/^#+/, '').trim().toLowerCase(); }).filter(Boolean) : [];
      var cur = (p.tags || []).slice();
      add.forEach(function(t) { if (cur.indexOf(t) < 0) cur.push(t); });
      input.remove();
      if (add.length) saveProjectTags(cur); else showProjectTags(p);
    }
    input.addEventListener('keydown', function(e) {
      if (e.key === 'Enter') { e.preventDefault(); commit(true); }
      if (e.key === 'Escape') { e.preventDefault(); commit(false); }
    });
    input.addEventListener('blur', function() { commit(true); });
  }
  function wireProjectTags() {
    var box = document.getElementById('hdr-tags');
    if (!box) return;
    box.addEventListener('click', function(e) {
      var t = e.target;
      var un = t.closest && t.closest('[data-hun]');
      if (un) {
        e.stopPropagation();
        var gone = un.getAttribute('data-hun');
        saveProjectTags((state.currentProject.tags || []).filter(function(x) { return x !== gone; }));
        return;
      }
      var add = t.closest && t.closest('[data-hadd]');
      if (add) { openProjectTagInput(add); return; }
      var chip = t.closest && t.closest('[data-htag]');
      if (chip) window.location.href = tagLibraryHref(chip.getAttribute('data-htag'));
    });
  }

  function loadProjects() {
    // tenantId comes from the session (/auth/me) or a share-link param --
    // there is no tenant field to read.
    if (!state.tenantId) return;

    // No picker: Studio opens the film named in the URL, and Home is where
    // you choose one. A bare /studio has nothing to show, so it goes home.
    var urlProject = new URLSearchParams(window.location.search).get('project');
    if (!urlProject) { window.location.href = homeHref(); return; }
    loadProject(urlProject);
  }

  // Preload all scene HTML into cache
  // Preload speaker background video so it's buffered for instant scene transitions
  function preloadSpeakerVideo() {
    var video = els.speakerBg;
    if (!video) return;
    var clipUrl = getSpeakerClipUrl();
    if (!clipUrl) return;
    if (!video.src || !video.src.includes(clipUrl.split('/').pop())) {
      video.src = clipUrl;
      video.load();
    }
  }

  // Wait for all video elements to buffer enough for smooth playback.
  // Returns a Promise that resolves when speaker bg + all iframe videos
  // have fired canplaythrough (or timeout after 8s).
  function waitForMediaReady() {
    return new Promise(function(resolve) {
      var videos = [];
      // Watch mode on a phone: the take streams slower than a desk's pipe;
      // wait for it (with a % on the overlay) rather than start on nothing.
      var timeout = WATCH ? 60000 : 8000;
      if (WATCH && els.speakerBg) {
        // The take is attached only once playback reaches it -- too late to
        // buffer. Attach the opening clip now and fetch it before play.
        try {
          var sp = els.speakerBg;
          if (!sp.src || sp.src === window.location.href) { var w0 = speakerClipForTime(0); if (w0 && w0.url) sp.src = w0.url; }
          sp.preload = 'auto';
          if (sp.src && sp.readyState === 0) sp.load();
        } catch (eP) {}
      }
      if (WATCH && els.speakerBg && els.speakerBg.src) {
        var pct = setInterval(function() {
          var v = els.speakerBg, p = 0;
          try { if (v.duration && v.buffered.length) p = Math.min(99, Math.round(v.buffered.end(v.buffered.length - 1) / v.duration * 100)); } catch (eB) {}
          if (els.bufferOverlay.style.display === 'none') { clearInterval(pct); return; }
          watchBufferText('Loading ' + p + '%');
        }, 400);
      }

      // Speaker bg
      var spk = els.speakerBg;
      if (spk && spk.src && spk.src !== window.location.href) {
        videos.push(spk);
      }

      // Scene videos inside composite iframe
      try {
        var doc = els.previewIframe.contentWindow && els.previewIframe.contentWindow.document;
        if (doc) {
          var iframeVids = doc.querySelectorAll('video');
          for (var i = 0; i < iframeVids.length; i++) {
            videos.push(iframeVids[i]);
          }
        }
      } catch(e) {}

      if (videos.length === 0) { resolve(); return; }

      var remaining = videos.length;
      var resolved = false;

      function onReady() {
        remaining--;
        if (remaining <= 0 && !resolved) {
          resolved = true;
          resolve();
        }
      }

      for (var i = 0; i < videos.length; i++) {
        var v = videos[i];
        // readyState 4 = HAVE_ENOUGH_DATA (canplaythrough already fired)
        if (v.readyState >= 4) {
          onReady();
        } else {
          v.addEventListener('canplaythrough', onReady, { once: true });
          // A file that fails to load is not worth waiting on (in watch mode
          // the wait is a minute): count it done, the transport comes up.
          v.addEventListener('error', onReady, { once: true });
          // Also trigger a load if the video hasn't started loading
          if (v.readyState === 0 && v.src) {
            v.load();
          }
        }
      }

      // Timeout fallback -- don't block forever on slow connections
      setTimeout(function() {
        if (!resolved) {
          resolved = true;
          resolve();
        }
      }, timeout);
    });
  }


  // Load composite HTML (all scenes in one document) for transport clock mode
  function loadComposite(project) {
    state.compositeLoaded = false;
    state._compositeHtml = null;
    if (!project || !project.scenes || !project.scenes.length) return Promise.resolve();
    var compositePath = '/preview-composite/' + state.tenantId + '/' + project.project_id;
    return fetchHtml(compositePath).then(function(html) {
      state._compositeHtml = html;
    }).catch(function(err) {
      console.warn('[preview] composite load failed, using per-scene mode:', err);
      state._compositeHtml = null;
    });
  }

  // Initialize composite mode: write composite HTML to iframe
  function initComposite() {
    if (!state._compositeHtml) return false;
    // document.write reuses the SAME window, so the previous document's
    // __MP_READY/__MP_TIMELINE survive the rewrite. Without clearing them,
    // waitForCompositeReady can fire against the OLD detached timeline; the
    // new composite is then never seeked and sits at the blank intro frame
    // (fully transparent -> the camera shows through). studioReload had this
    // guard; every composite write needs it.
    try {
      var w0 = els.previewIframe.contentWindow;
      if (w0) { w0.__MP_READY = false; w0.__MP_TIMELINE = null; w0.__MP_SCENE_META = null; }
    } catch (e) {}
    writeSceneToIframe(state._compositeHtml);
    // Make iframe background transparent so speaker video shows through
    // for transparent_background scenes in composite mode
    els.previewIframe.style.background = 'transparent';
    return true;
  }

  // Wait for composite document to be ready (all scene timelines registered)
  function waitForCompositeReady(cb) {
    var attempts = 0;
    var check = setInterval(function() {
      attempts++;
      try {
        var w = els.previewIframe.contentWindow;
        if (w && w.__MP_READY && w.__MP_TIMELINE && w.__MP_SCENE_META) {
          clearInterval(check);
          state.compositeLoaded = true;
          buildMediaClips();
          state.totalDuration = w.__MP_DURATION || state.totalDuration;
          // The strip geometry (ticks, film cells, scene blocks, comp bars)
          // was drawn with naive duration sums before the composite's REAL
          // overlapped scene positions existed -- redraw against the meta so
          // scene cuts sit where the film actually cuts.
          try { renderBeatTicks(); renderLaneLabels(); } catch (eG) {}
          setTimeout(function() { auditEdlStamps(0); }, 6000);
          cb(w.__MP_TIMELINE);
        }
      } catch(e) { clearInterval(check); }
      // 30s: a cold server + slow pipe can take >10s to hand over the
      // composite's GSAP + scene registrations; giving up too early strands
      // the Studio in per-scene mode with empty media/word lanes.
      if (attempts > 600) {
        clearInterval(check);
        console.warn('[preview] composite ready timeout, falling back to per-scene mode');
      }
    }, 50);
  }

  // Get the master timeline from the composite document
  function getCompositeMasterTimeline() {
    try {
      var w = els.previewIframe.contentWindow;
      return w && w.__MP_TIMELINE;
    } catch(e) { return null; }
  }

  // Sync all video elements inside the composite iframe to the master time

  // Determine which scene index a global time falls in (composite-aware)
  function compositeSceneForTime(globalTime) {
    try {
      var meta = els.previewIframe.contentWindow.__MP_SCENE_META;
      if (!meta || !meta.length) return { index: 0, localTime: 0 };
      for (var i = meta.length - 1; i >= 0; i--) {
        if (globalTime >= meta[i].start) {
          return { index: i, localTime: globalTime - meta[i].start };
        }
      }
      return { index: 0, localTime: 0 };
    } catch(e) {
      return { index: 0, localTime: 0 };
    }
  }


  // ── Live sync: external edits (MCP tools, API scripts) appear without a
  // manual reload. A cheap version probe every few seconds; on a change we
  // didn't cause, re-fetch the project and hot-reload the preview at the
  // same playhead. Skipped while playing (don't yank the film mid-watch)
  // and while a render job is followed (editing is locked anyway).
  var liveSync = { known: null, cards: null, suppressUntil: 0, inflight: false, timer: null };
  function liveSyncTick() {
    var p = state.currentProject;
    if (!p || !p.project_id || document.hidden || liveSync.inflight) return;
    if (state.playing || state.playAll) return;
    if (render.job) return;
    liveSync.inflight = true;
    api('/project-version/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(p.project_id)).then(function(v) {
      liveSync.inflight = false;
      if (!v || !v.updated_at) return;
      // Still on the same project? (User may have switched mid-request.)
      if (!state.currentProject || state.currentProject.project_id !== p.project_id) return;
      // The board cards are photographed a few seconds after a need lands,
      // so the stills on the page can be older than the data under them:
      // when the cards' time moves, swap every still's cache key in place
      // (no re-render: an edit in progress is left alone).
      if (v.cards_shot_at && v.cards_shot_at !== liveSync.cards) {
        var first = liveSync.cards === null;
        liveSync.cards = v.cards_shot_at;
        if (!first) refreshDraftStills(v.cards_shot_at);
      }
      if (liveSync.known === null) { liveSync.known = v.updated_at; return; }
      if (v.updated_at === liveSync.known) return;
      liveSync.known = v.updated_at;
      // Our own edit bumped the version -- adopt it, no reload.
      if (Date.now() < liveSync.suppressUntil) return;
      liveSyncReload();
    }).catch(function() { liveSync.inflight = false; });
  }
  function refreshDraftStills(v) {
    state.cardsV = v;
    document.querySelectorAll('img.dv-still, img.dv-rail-thumb').forEach(function(img) {
      img.src = img.src.split('?')[0] + '?v=' + encodeURIComponent(v);
    });
  }
  function liveSyncReload() {
    var p = state.currentProject;
    if (!p) return;
    // Watch mode edits nothing, and its track is the joined take (watchJoinTakes).
    if (WATCH) return;
    api('/projects/' + state.tenantId + '/' + p.project_id).then(function(project) {
      if (!state.currentProject || state.currentProject.project_id !== project.project_id) return;
      // Draft/storyboard-state projects have their own view -- full reload path.
      var hasScenes = project.scenes && project.scenes.length;
      if (!hasScenes) { loadProject(project.project_id); return; }
      // A take re-graded in place keeps its url: the speaker elements hold
      // the old pictures in their buffers, so they load again (the server
      // makes a take revalidate; the fresh file comes down).
      var gradeKey = function(pr) { return ((pr && pr.takes) || []).map(function(t) { return [t.graded_at || '', t.blur || '', t.blur_strength == null ? '' : t.blur_strength, t.alpha || ''].join(','); }).join('|'); };
      var regraded = gradeKey(state.currentProject) !== gradeKey(project);
      // A take or recast landed, or a take was trimmed or cut outside
      // Studio: the words, the waveform and the take pictures are all
      // derived from the speaker lane, and each was fetched once per film.
      // The preview reloaded but the lanes kept the pre-take words and wave
      // (Marc, Oct 6: "it updates the preview area but the scrubber is not
      // updated"). Drop them; the composite-ready pass fetches them again.
      var laneChanged = speakerLaneKey(state.currentProject) !== speakerLaneKey(project);
      if (laneChanged) {
        state._transcript = null; state._transcriptFor = null;
        state._wavePeaks = null; state._wavePeaksFor = null; state._wavePeaksLoading = null;
      }
      state.currentProject = project;
      state.totalDuration = calcTotalDuration();
      if (state.masterTime > state.totalDuration) state.masterTime = Math.max(0, state.totalDuration - 0.1);
      if (regraded) {
        hideBlurPreview();
        [els.speakerBg, els.speakerBg2].forEach(function(v) { if (v) { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (eR) {} } });
        (state.mediaClips || []).forEach(function(c) { if (c.kind === 'speaker') c._window = undefined; });
      }
      initAudio();
      renderSceneList();
      studioStatus(regraded ? '↻ The take\u2019s new look landed — preview refreshed' : '↻ Updated outside Studio — preview refreshed', 'ok');
      // Mobile boots the composite on demand; don't force it here.
      if (IS_MOBILE && !state._compositeHtml) return;
      startCompositePreview(project, {
        time: state.masterTime,
        sceneIndex: Math.max(0, Math.min(state.currentSceneIndex, project.scenes.length - 1)),
      });
    }).catch(function() {});
  }
  liveSync.timer = setInterval(liveSyncTick, 4000);
  // What the speaker lane is made of: which file each scene plays, and each
  // take's trim and cuts. Any change makes the lane's words and wave stale.
  function speakerLaneKey(pr) {
    var clips = ((pr && pr.speaker_track && pr.speaker_track.clips) || []).map(function(c) { return [c.scene_index, c.source, c.trim_start || 0, c.trim_end || 0].join(','); });
    var takes = ((pr && pr.takes) || []).map(function(t) { return [t.id, t.trim_start || 0, t.trim_end || 0, (t.cuts || []).length, t.speed || 1].join(','); });
    return clips.join('|') + '#' + takes.join('|');
  }

  // Load a specific project
  // WATCH MODE plays the takes as ONE file (core/preview-speaker.ts): a phone
  // does not load the next take ahead of a cut, so the per-scene swap waited
  // for each take from nothing and the sound stopped between scenes (Marc,
  // Oct 21). The server joins the takes on the film's clock, the way the
  // render does; here the track becomes that one continuous clip. Watch mode
  // edits nothing, so the swap is never saved.
  function watchJoinTakes(project) {
    var clips = (project && project.speaker_track && project.speaker_track.clips) || [];
    var perScene = clips.some(function(c) { return c.scene_index !== undefined && c.scene_index !== null; });
    if (!WATCH || !perScene || clips.length < 2) return project;
    watchBuffering(true);
    watchBufferText('Preparing the takes');
    return api('/preview-speaker/' + state.tenantId + '/' + project.project_id).then(function(r) {
      if (r && r.url) project.speaker_track = Object.assign({}, project.speaker_track, { clips: [{ source: withToken(r.url), trim_start: 0 }] });
      return project;
    }).catch(function() { return project; }).then(function(p) { watchBuffering(false); return p; });
  }
  function loadProject(projectId) {
    if (!projectId || !state.tenantId) return;
    api('/projects/' + state.tenantId + '/' + projectId).then(watchJoinTakes).then(function(project) {
      state.currentProject = project;
      showProjectName(project);
      showProjectTags(project);
      // Work already running on this film's takes (another tab, the booth,
      // the agent) shows in the job pill from the start.
      jobPillHide(); takeStatus.wasBusy = false;
      setTimeout(watchTakeStatus, 0);
      liveSync.known = project.updated_at || null;
      liveSync.suppressUntil = 0;
      state.currentSceneIndex = -1;
      state.currentComponentIndex = -1;
      state.totalDuration = calcTotalDuration();
      state.masterTime = 0;
      stopPlayback();
      renderSceneList();
      clearPreview();
      clearLayers();
      clearProps();

      // Initialize audio tracks once for the project
      initAudio();

      // Render button: reflect this project's downloadable-film state. A
      // render left running on a previously open project keeps going
      // server-side; we just stop following it here.
      if (render.timer) { clearTimeout(render.timer); render.timer = null; }
      render.job = null; render.status = null; render.lastFailed = false;
      renderLock(false);
      updateRenderUI();
      renderStatusRefresh();

      var projDelBtnEl = document.getElementById('project-delete-btn');
      if (projDelBtnEl) projDelBtnEl.style.display = '';

      // Storyboard-state project: show the SCRIPT (draft view), not an empty
      // timeline. Everything below assumes built scenes.
      hideDraftView();
      var dvScenes = project.scenes && project.scenes.length;
      var dvSb = project.storyboard && project.storyboard.scenes && project.storyboard.scenes.length;
      if (!dvScenes && dvSb) {
        // Another film opens on its plan; the same film keeps the view you
        // were in (a revision reloads it, and should not bounce you out).
        if (draftModeFor !== project.project_id) { draftMode = 'plan'; draftModeFor = project.project_id; }
        renderDraftView(project);
        return;
      }

      // Narration booth: offered on ANY built film. Recording a take makes YOU
      // the speaker -- the take becomes the film-level speaker lane, which no
      // more needs a screen recording than a music bed does. It used to be
      // gated on a screencast-frame component because the attach threw without
      // one; that throw was guarding a caption-offset calculation, not the
      // audio, so you could not narrate your own hype-cut.
      var boothBtnEl = document.getElementById('booth-btn');
      if (boothBtnEl) {
        boothBtnEl.style.display = (project.scenes || []).length ? '' : 'none';
      }
      try { booth.script = null; } catch (eBS) {} // re-fetch per project
      // Cast: offered on a built film a person carries (speaker / creator-cut, or any film with a take).
      // (No Cast button, nothing about performers in the scene list: who
      // performs a scene is chosen in its take and on the storyboard; actors
      // and locations are tenant pages in the rail.)

      // Mobile: don't boot the composite (all scenes' runtimes in one doc)
      // until the user asks for it.
      if (IS_MOBILE) {
        els.previewPlaceholder.innerHTML = '<button id="mobile-load-preview" style="font:600 15px Inter,sans-serif;padding:14px 26px;border-radius:999px;border:0;background:var(--accent-blue);color:#fff;cursor:pointer;">' + (WATCH ? '\u25b6 Tap to watch' : '\u25b6 Tap to load preview') + '</button>';
        els.previewPlaceholder.style.display = '';
        var mlp = document.getElementById('mobile-load-preview');
        if (mlp) mlp.addEventListener('click', function() {
          // Watch mode: the tap means PLAY. A phone lets media sound only
          // from a tap, and the film is ready only seconds later -- so wake
          // the speaker players inside the tap (attach the opening take,
          // play + pause: the permission sticks to the element), and start
          // playback the moment the film is loaded.
          if (WATCH) { state.watchAutoplay = true; watchPrimeMedia(); }
          startCompositePreview(state.currentProject);
        }, { once: true });
        return;
      }
      startCompositePreview(project);
    }).catch(function() {
      els.sceneList.innerHTML = '<div class="empty-state">Failed to load project</div>';
      if (els.projectName) { els.projectName.textContent = ''; els.projectName.setAttribute('data-ph', 'Film not found'); }
    });
  }

  function startCompositePreview(project, resume) {
      // resume: { time, sceneIndex } -- restore position after an in-place
      // reload (e.g. saving a camera move). Without it, boot at the start.
      // Any open popover is anchored to the outgoing document -- close it.
      camPopClose();
      rvPopClose();
      // Show loading state while preloading scenes
      els.previewPlaceholder.innerHTML = '<div class="loading-state">Preloading scenes<div class="loading-dots"><span></span><span></span><span></span></div></div>';
      els.previewPlaceholder.style.display = '';

      // Load composite (all scenes in one doc) alongside individual scenes
      loadComposite(project).then(function() {
        if (state._compositeHtml && project.scenes && project.scenes.length > 0) {
          // Composite mode: write single document to iframe
          els.previewPlaceholder.textContent = 'Loading composite preview...';
          initComposite();
          waitForCompositeReady(function(masterTl) {
            var idx = (resume && resume.sceneIndex >= 0 && resume.sceneIndex < project.scenes.length) ? resume.sceneIndex : 0;
            var t = resume ? Math.max(0.001, Math.min(resume.time || 0, state.totalDuration || 0)) : 0.001;
            state.currentSceneIndex = idx;
            state.currentComponentIndex = -1;
            state.duration = project.scenes[idx].duration_seconds || 0;
            updateActiveScene(idx);
            renderLayers();
            clearProps();
            updateSceneIndicator();
            // An edit that reloads the preview keeps the component it was
            // made on selected (Marc: a box change dropped back to "Select a
            // component").
            if (resume && resume.componentIndex >= 0 && project.scenes[idx].components && project.scenes[idx].components[resume.componentIndex]) {
              state.currentComponentIndex = resume.componentIndex;
              renderLayers();
              renderProps();
            }
            renderCamPills();
            renderMediaLane();
            renderWordLane();
            renderWaveStrip();
            loadTranscript();
            // Desktop: buffer the ACTIVE scene's videos (blanket load() of
            // everything just made five files fight for bandwidth).
            if (!IS_MOBILE) preloadSceneVideos(idx);
            masterTl.time(t);
            state.masterTime = t;
            els.slider.value = state.totalDuration > 0 ? Math.round((t / state.totalDuration) * 1000) : 0;
            updateTimeDisplay(t);
            // Show speaker bg if first scene needs it
            // Show preview with buffering overlay on top
            els.previewPlaceholder.style.display = 'none';
            els.previewWrapper.style.display = '';
            els.bufferOverlay.style.display = 'flex';
            waitForMediaReady().then(function() {
              els.slider.disabled = false;
              els.playBtn.disabled = false;
              els.bufferOverlay.style.display = 'none';
              // Re-assert the restored frame: a late-loading video can reset
              // the GSAP render, leaving the transparent blank frame (camera
              // showing through) while the transport still reports t.
              if (masterTl) { masterTl.time(t); masterTl.pause(); }
              state.forceSync = true;
              syncMedia(t, false);
              state.forceSync = false;
              // "Tap to watch" was a request to play: honor it now it's loaded.
              if (WATCH && state.watchAutoplay) {
                state.watchAutoplay = false;
                setTimeout(function() { if (!state.playing && !els.playBtn.disabled) els.playBtn.click(); }, 60);
              }
            });
          });
        } else {
          els.previewPlaceholder.textContent = 'Failed to load composite preview';
        }
      }).catch(function(err) {
        console.error('[preview] composite load error:', err);
        els.previewPlaceholder.textContent = 'Failed to load preview';
      });
  }

  // Render scene list in sidebar
  // ── Scene provenance (SPEC-studio-structure) ──
  // How a scene was built determines how it edits: template and composition
  // scenes are structured data (instant, deterministic edits); custom scenes
  // are generated code (edits go through the AI revise pass).
  function sceneProvenance(scene) {
    var comps = (scene && scene.components) || [];
    if (comps.some(function(c) { return typeof c.type === 'string' && c.type.indexOf('st-') === 0; })) return 'template';
    if (comps.some(function(c) { return /^scene_/.test(c.type || ''); })) return 'custom';
    return 'composition';
  }
  var PROVENANCE = {
    template:    { glyph: '\\u25a6', label: 'Template',    tip: 'Template scene \\u2014 designer-built composition. Edits are instant slot-data edits.' },
    composition: { glyph: '\\u2b12', label: 'Composition', tip: 'Composition \\u2014 structured library components with data (and scripts). Edits apply directly.' },
    custom:      { glyph: '\\u2726', label: 'Custom',      tip: 'Custom scene \\u2014 bespoke generated code. Edits go through an AI revise pass.' },
  };

  function renderSceneList() {
    var project = state.currentProject;
    if (!project || !project.scenes || !project.scenes.length) {
      els.sceneList.innerHTML = '<div class="empty-state">No scenes</div>';
      return;
    }
    var html = '';
    project.scenes.forEach(function(scene, i) {
      var active = i === state.currentSceneIndex;
      // The row already numbers the scene; a label that starts "Scene 3 - "
      // would say it twice and truncate the part that means something.
      var label = String(scene.label || ('Scene ' + (i + 1))).replace(/^scene\s*\d+\s*[-\u2013:.]\s*/i, '') || ('Scene ' + (i + 1));
      var beatCount = (scene.beats && scene.beats.length)
        || (project.storyboard && project.storyboard.scenes && project.storyboard.scenes[i] && project.storyboard.scenes[i].beats && project.storyboard.scenes[i].beats.length)
        || 0;
      var q = scene.quality;
      var badgeHtml = '';
      if (q) {
        if (q.passed) {
          badgeHtml = '<span class="scene-quality-badge qb-pass" title="Passed critique clean">clean</span>';
        } else {
          var n = (q.unresolved_defects || []).length;
          badgeHtml = '<span class="scene-quality-badge qb-warn" title="' + escAttr((q.unresolved_defects || []).join('\\n')) + '">' + n + ' unresolved</span>';
        }
      }
      var prov = PROVENANCE[sceneProvenance(scene)];
      html += '<div class="scene-item' + (active ? ' active' : '') + '" data-index="' + i + '">'
        + '<div class="scene-thumb" data-scene-id="' + escHtml(scene.id) + '"></div>'
        + '<div class="scene-info">'
        + '<div class="scene-label"><span class="scene-prov sp-' + sceneProvenance(scene) + '" title="' + escAttr(prov.tip) + '">' + prov.glyph + '</span>' + (i + 1) + '. ' + escHtml(label) + '</div>'
        + '<div class="scene-meta-row">'
        + '<span class="scene-dur" data-index="' + i + '" title="Click to edit scene duration">' + (scene.duration_seconds || 0).toFixed(1) + 's' + (beatCount ? ' \\u00b7 ' + beatCount + ' beats' : '') + '</span>'
        + '<button class="scene-sb-btn" data-index="' + i + '" title="Storyboard, defects &amp; regenerate">&#x2261; Storyboard</button>'
        + badgeHtml
        + '</div>'
        + '</div>'
        + '</div>';
    });
    els.sceneList.innerHTML = html;
    renderBeatTicks();
    renderAudioLanes();
    renderCamPills();

    // Duration chip: click-to-edit the BUILT scene's runtime in place.
    els.sceneList.querySelectorAll('.scene-dur').forEach(function(el) {
      el.addEventListener('click', function(ev) {
        ev.stopPropagation();
        editSceneDuration(parseInt(el.dataset.index, 10), el);
      });
    });

    els.sceneList.querySelectorAll('.scene-item').forEach(function(el) {
      el.addEventListener('click', function() {
        selectScene(parseInt(el.dataset.index, 10));
      });
      // Double-click: TOGGLE scene focus mode -- the timeline becomes this
      // scene's component timeline (SPEC-studio-structure).
      el.addEventListener('dblclick', function() {
        var idx = parseInt(el.dataset.index, 10);
        if (focusSceneIdx === idx) { exitFocus(); return; }
        selectScene(idx);
        enterFocus(idx);
      });
    });

    // Storyboard button (and the defect badge) open the storyboard dialog
    // for that scene -- the dialog now also carries the defect report and
    // the Regenerate action.
    function openSbFor(idx, ev) {
      ev.stopPropagation();
      selectScene(idx);
      renderLayers();
      openStoryboardEditor();
    }
    els.sceneList.querySelectorAll('.scene-sb-btn').forEach(function(btn) {
      btn.addEventListener('click', function(ev) { openSbFor(parseInt(btn.dataset.index, 10), ev); });
    });
    els.sceneList.querySelectorAll('.scene-quality-badge').forEach(function(badge) {
      var item = badge.closest('.scene-item');
      if (item) badge.addEventListener('click', function(ev) { openSbFor(parseInt(item.dataset.index, 10), ev); });
    });

    // Thumbnails are captured STILLS (videos + speaker camera included, taken
    // a few seconds into the scene) -- an <img>, so they're cheap enough for
    // mobile too. The server caches per scene content; the timestamp busts
    // the browser cache so a revised scene shows its new frame.
    els.sceneList.querySelectorAll('.scene-thumb').forEach(function(thumb) {
      var sceneId = thumb.dataset.sceneId;
      var img = document.createElement('img');
      img.setAttribute('loading', 'lazy');
      img.alt = '';
      img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;';
      img.addEventListener('error', function() { img.remove(); });
      // Cache-Control:no-cache + ETag on the server: the browser revalidates
      // on every project load and gets a fast 304 until the scene changes.
      img.src = '/api' + withToken('/scene-thumb/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(project.project_id) + '/' + encodeURIComponent(sceneId));
      thumb.appendChild(img);
    });
  }

  // Select a scene for INSPECTION only: no seek, no pause -- the playhead
  // and playback state stay exactly where they are. Used by timeline
  // component bars and scene blocks (the filmstrip and rail still JUMP).
  function selectSceneQuiet(index) {
    state.currentSceneIndex = index;
    if (focusSceneIdx >= 0 && focusSceneIdx !== index) exitFocus();
    if (inspOpen()) setTimeout(renderInspector, 0);
    updateActiveScene(index);
  }

  function selectScene(index) {
    var wasPlaying = state.playing;
    state.currentSceneIndex = index;
    state.currentComponentIndex = -1;
    if (focusSceneIdx >= 0 && focusSceneIdx !== index) exitFocus();
    if (inspOpen()) setTimeout(renderInspector, 0);

    // Stop the animation loop but preserve music state
    if (state.animFrameId) {
      cancelAnimationFrame(state.animFrameId);
      state.animFrameId = null;
    }
    state.playing = false;
    state.playAll = false;
    updatePlayIcon();

    // Don't touch music audio on manual scene click. Only pause voiceover/sfx.

    updateActiveScene(index);

    if (!state.compositeLoaded) return;
    {
      // Composite mode: seek master timeline to scene start
      var meta = els.previewIframe.contentWindow.__MP_SCENE_META;
      var sceneStart = meta && meta[index] ? meta[index].start : sceneOffset(index);
      state.masterTime = sceneStart;
      var masterTl = getCompositeMasterTimeline();
      if (masterTl) {
        masterTl.time(sceneStart);
        masterTl.pause();
      }
      els.slider.value = state.totalDuration > 0 ? Math.round((sceneStart / state.totalDuration) * 1000) : 0;
      updateTimeDisplay(sceneStart);
      updateSceneIndicator();
      // The media follow, as a scrub does: on a speaker film the camera IS
      // the picture, and a click that moved only the playhead left scene 1's
      // take on screen (Marc: "it doesn't work anymore").
      state.forceSync = true;
      syncMedia(sceneStart, false);
      state.forceSync = false;
      renderLayers();
      clearProps();
    }
  }

  // Buffer one scene's videos ahead of need (no load(): that resets and
  // refetches; flipping preload lets the browser continue sensibly).
  function preloadSceneVideos(index) {
    try {
      var p2 = state.currentProject;
      if (!p2 || !p2.scenes || !p2.scenes[index]) return;
      var sid = p2.scenes[index].id;
      var root = els.previewIframe.contentDocument.querySelector('.mp-scene[data-scene-id="' + sid + '"]');
      if (!root) return;
      var vs2 = root.querySelectorAll('video');
      for (var vb = 0; vb < vs2.length; vb++) {
        if (vs2[vb].preload !== 'auto') vs2[vb].preload = 'auto';
      }
      // Pre-position a HIDDEN scene's paused videos at their scene-entry
      // source frame: the cut then lands on the right content immediately
      // (no visible snap back from a stale frame left by an earlier
      // viewing), and the browser buffers from the right offset instead of
      // wherever the element happened to sit.
      var hidden = root.style.visibility === 'hidden' || !(parseFloat(root.style.opacity || '0') > 0);
      if (!hidden) return;
      for (var ci = 0; ci < state.mediaClips.length; ci++) {
        var c = state.mediaClips[ci];
        if (c.kind !== 'scene-video' || c.sceneId !== sid || !c.el.paused) continue;
        var entry;
        if (c.isSpeaker) {
          entry = speakerSourceTime(c.start);
        } else {
          var segs2 = c.edl;
          if (segs2 === undefined) {
            var raw2 = c.el.getAttribute('data-mp-edl');
            if (raw2) { try { segs2 = JSON.parse(raw2); } catch (e6) { segs2 = null; } }
          }
          entry = (segs2 && segs2.length) ? edlMapClient(segs2, 0).src : c.offset;
        }
        if (entry != null && isFinite(entry) && Math.abs(c.el.currentTime - entry) > 0.75) {
          if (window.__MP_SYNCDEBUG) {
            try { console.log('[preload] pre-positioned', (c.el.currentSrc || '').split('/').pop().slice(0, 40), c.el.currentTime.toFixed(2), '->', entry.toFixed(2)); } catch (e8) {}
          }
          try { if (c.el._mpSeek) c.el._mpSeek(entry); else c.el.currentTime = entry; } catch (e7) {}
        }
      }
    } catch (e5) {}
  }

  // Update scene list active highlight without re-rendering
  function updateActiveScene(index) {
    if (window.__MP_SYNCDEBUG) {
      try {
        var p9 = state.currentProject;
        var sid9 = p9 && p9.scenes && p9.scenes[index] && p9.scenes[index].id;
        var vids9 = [];
        (state.mediaClips || []).forEach(function(c9) {
          if (c9.kind !== 'scene-video' || c9.sceneId !== sid9) return;
          var e9 = c9.el, b9 = 'none';
          try { if (e9.buffered.length) b9 = e9.buffered.start(0).toFixed(1) + '-' + e9.buffered.end(0).toFixed(1); } catch (eb9) {}
          vids9.push((e9.currentSrc || e9.src || '?').split('/').pop().slice(0, 30)
            + ' ct=' + e9.currentTime.toFixed(2) + ' rs=' + e9.readyState + ' buf=' + b9
            + (e9.paused ? ' paused' : ' playing') + (c9.edl ? ' edl' : ''));
        });
        console.log('[scene] -> ' + (index + 1) + ' film ' + (state.masterTime || 0).toFixed(2)
          + (vids9.length ? ' | ' + vids9.join(' | ') : ' (no scene videos)'));
      } catch (e10) {}
    }
    if (!IS_MOBILE) { preloadSceneVideos(index); preloadSceneVideos(index + 1); }
    var items = els.sceneList.querySelectorAll('.scene-item');
    items.forEach(function(el) {
      var i = parseInt(el.dataset.index, 10);
      if (i === index) {
        el.classList.add('active');
      } else {
        el.classList.remove('active');
      }
    });
  }


  // Build transition HTML from two data URI frames


  // GSAP source cache for transition HTML
  var _gsapSrcCache = null;

  // Write cached HTML into the preview iframe
  function writeSceneToIframe(html) {
    var iframe = els.previewIframe;
    var project = state.currentProject;
    // Reset any residual styles from previous scenes
    iframe.style.transform = "";
    iframe.style.clipPath = "";
    iframe.style.filter = "";
    iframe.style.zIndex = "";
    iframe.width = (project && project.canvas && project.canvas.width) || 1920;
    iframe.height = (project && project.canvas && project.canvas.height) || 1080;

    // Hide iframe during content swap to prevent flash
    iframe.style.opacity = '0';
    els.previewWrapper.style.display = 'block';
    els.previewPlaceholder.style.display = 'none';

    try {
      iframe.contentDocument.open();
      iframe.contentDocument.write(html);
      iframe.contentDocument.close();
    } catch(e) {
      iframe.srcdoc = html;
    }
    updatePreviewScale();
    // Attach Studio selection to the (same-origin) iframe doc; retry until body exists.
    (function attachStudioHook(tries) {
      try {
        var d = iframe.contentDocument || (iframe.contentWindow && iframe.contentWindow.document);
        if (d && d.body) { if (typeof studioAttach === 'function') studioAttach(d); return; }
      } catch(e) { console.warn('[studio] attach error', e); return; }
      if (tries > 0) setTimeout(function(){ attachStudioHook(tries - 1); }, 60);
    })(20);

    // Show once content is ready (videos + speaker bg)
    function reveal() { iframe.style.opacity = '1'; }

    try {
      var doc = iframe.contentDocument || iframe.contentWindow.document;
      var vids = doc.querySelectorAll('video');
      var waitCount = vids.length;

      // Also wait for speaker bg on speaker scenes
      if (isSpeakerScene(state.currentSceneIndex) && els.speakerBg && els.speakerBg.readyState < 2) {
        waitCount++;
      }

      if (waitCount > 0) {
        var loaded = 0;
        var revealed = false;
        var done = function() {
          loaded++;
          if (loaded >= waitCount && !revealed) { revealed = true; reveal(); }
        };

        // Speaker bg wait
        if (isSpeakerScene(state.currentSceneIndex) && els.speakerBg && els.speakerBg.readyState < 2) {
          els.speakerBg.addEventListener('canplay', done, { once: true });
        }

        for (var i = 0; i < vids.length; i++) {
          if (vids[i].readyState >= 2) { done(); }
          else { vids[i].addEventListener('canplay', done, { once: true }); }
        }

        // Fallback: show after 400ms no matter what
        setTimeout(function() { if (!revealed) { revealed = true; reveal(); } }, 400);
      } else {
        reveal();
      }
    } catch(e) {
      reveal();
    }
  }



  function updatePreviewScale() {
    var container = els.previewContainer;
    var iframe = els.previewIframe;
    var wrapper = els.previewWrapper;
    if (!container || !iframe || wrapper.style.display === 'none') return;

    var project = state.currentProject;
    var nW = (project && project.canvas && project.canvas.width) || 1920;
    var nH = (project && project.canvas && project.canvas.height) || 1080;

    var rect = container.getBoundingClientRect();
    var pad = WATCH ? 6 : 24;
    var scaleX = (rect.width - pad * 2) / nW;
    var scaleY = (rect.height - pad * 2) / nH;
    var scale = Math.min(scaleX, scaleY, 1);

    iframe.style.width = nW + 'px';
    iframe.style.height = nH + 'px';
    iframe.style.transform = 'scale(' + scale + ')';

    wrapper.style.width = (nW * scale) + 'px';
    wrapper.style.height = (nH * scale) + 'px';
  }
  window.addEventListener('resize', updatePreviewScale);

  // ── Timeline height drag: resize the strip; lanes fit with priority
  // collapse (filmstrip first, then component rows) and the player re-fits
  // to whatever height is left. Persisted per browser. ──
  (function wireTlResizer() {
    var rz = document.getElementById('tl-resizer');
    if (!rz) return;
    rz.addEventListener('pointerdown', function(ev) {
      ev.preventDefault();
      rz.setPointerCapture(ev.pointerId);
      rz.classList.add('dragging');
      var sw = document.getElementById('slider-wrap');
      var startH = sw ? sw.getBoundingClientRect().height : 128;
      var startY = ev.clientY;
      function mv(e2) {
        var h = Math.round(Math.min(480, Math.max(64, startH + (startY - e2.clientY))));
        state.tlHeight = h;
        renderMediaLane();
        renderLaneLabels();
        updatePreviewScale();
      }
      function up() {
        rz.classList.remove('dragging');
        rz.removeEventListener('pointermove', mv);
        rz.removeEventListener('pointerup', up);
        try { localStorage.setItem('mp_tl_height', String(state.tlHeight || 0)); } catch (e3) {}
      }
      rz.addEventListener('pointermove', mv);
      rz.addEventListener('pointerup', up);
    });
    rz.addEventListener('dblclick', function() {
      state.tlHeight = 0;
      try { localStorage.removeItem('mp_tl_height'); } catch (e4) {}
      renderMediaLane();
      renderLaneLabels();
      updatePreviewScale();
    });
  })();

  function clearPreview() {
    els.previewWrapper.style.display = 'none';
    els.previewPlaceholder.style.display = '';
    try { els.previewIframe.contentDocument.open(); els.previewIframe.contentDocument.write(''); els.previewIframe.contentDocument.close(); } catch(e) {}
    els.slider.disabled = true;
    els.playBtn.disabled = true;
    els.slider.value = 0;
    state.duration = 0;
    updateTimeDisplay(0);
    updateSceneIndicator();
    stopPlayback();
  }

  // ── Component Layers ──

  // The left bottom panel is the editable Storyboard for the current scene.
  // (renderLayers/clearLayers keep their names so the existing scene-change call
  // sites refresh the storyboard; there is one codegen component per scene now, so a
  // component-layer list conveyed nothing.) Values come from the scene's edited
  // storyboard fields, falling back to the original storyboard entry.
  // A board scene's components are EITHER a bare type name or a full object
  // ({type, data, ...}). The scene editor showed them with .join(', '), which
  // turns every object into the string "[object Object]" -- and then saved that
  // string back, destroying the type AND its data. Both ends go through here.
  function boardCompNames(list) {
    return (Array.isArray(list) ? list : []).map(function(c) {
      return typeof c === 'string' ? c : (c && c.type) || '';
    }).filter(Boolean);
  }
  // Typed names -> the ORIGINAL entries where the name still matches, so
  // editing the text field keeps each component's data instead of flattening
  // it to a bare name.
  function boardCompsFromNames(names, original) {
    var orig = Array.isArray(original) ? original : [];
    return names.map(function(n) {
      for (var i = 0; i < orig.length; i++) {
        var c = orig[i];
        if (c && typeof c === 'object' && c.type === n) return c;
      }
      return n;
    });
  }

  // Map a StoryboardScene (project.storyboard.scenes[idx]) into the editor's field shape.
  function storyboardSceneToFields(ps) {
    ps = ps || {};
    return {
      purpose: ps.purpose || '',
      script: ps.voiceover_text || '',
      visual_notes: ps.visual_notes || '',
      duration_seconds: (typeof ps.duration_seconds === 'number') ? ps.duration_seconds : '',
      broll_query: ps.broll_query || '',
      hero_image: ps.hero_image || '',
      components: Array.isArray(ps.components) ? ps.components : [],
      beats: Array.isArray(ps.beats) ? ps.beats : [],
    };
  }

  // ── Structured beat editor (rows of label / seconds / action / voiceover) ──

  function beatRowHtml(b) {
    b = b || {};
    return '<div class="sm-beat-row">' +
      '<input class="sbr-label" placeholder="label" value="' + escAttr(b.label || '') + '">' +
      '<input class="sbr-secs" type="number" min="0.5" step="0.5" placeholder="s" value="' + escAttr(b.duration_seconds != null && b.duration_seconds !== '' ? '' + b.duration_seconds : '') + '">' +
      '<input class="sbr-action" placeholder="what HAPPENS -- motion verbs, what transforms" value="' + escAttr(b.action || '') + '">' +
      '<input class="sbr-vo" placeholder="voiceover (optional)" value="' + escAttr(b.voiceover_text || '') + '">' +
      '<span class="sbr-btns">' +
        '<button type="button" class="sbr-up" title="Move up">\\u2191</button>' +
        '<button type="button" class="sbr-down" title="Move down">\\u2193</button>' +
        '<button type="button" class="sbr-del" title="Remove beat">\\u00d7</button>' +
      '</span></div>';
  }

  // Read every row as-is (no filtering) -- used for reorder/remove so indexes hold.
  function readBeatRowsRaw() {
    var beats = [];
    document.querySelectorAll('#sm-beat-rows .sm-beat-row').forEach(function(row) {
      beats.push({
        label: row.querySelector('.sbr-label').value.trim(),
        duration_seconds: parseFloat(row.querySelector('.sbr-secs').value) || 0,
        action: row.querySelector('.sbr-action').value.trim(),
        voiceover_text: row.querySelector('.sbr-vo').value.trim()
      });
    });
    return beats;
  }

  // Beats for saving: drop rows with no action, tidy fields.
  function readBeatRowsForSave() {
    var out = [];
    readBeatRowsRaw().forEach(function(b) {
      if (!b.action) return;
      var beat = { label: b.label || ('beat ' + (out.length + 1)), duration_seconds: b.duration_seconds, action: b.action };
      if (b.voiceover_text) beat.voiceover_text = b.voiceover_text;
      out.push(beat);
    });
    return out;
  }

  function renderBeatRows(beats) {
    var host = document.getElementById('sm-beat-rows');
    if (!host) return;
    host.innerHTML = (beats || []).map(beatRowHtml).join('');
    updateBeatTotal();
  }

  function updateBeatTotal() {
    var el = document.getElementById('sm-beat-total');
    if (!el) return;
    var sum = 0;
    readBeatRowsRaw().forEach(function(b) { sum += b.duration_seconds || 0; });
    el.textContent = sum > 0 ? 'beats total: ' + (Math.round(sum * 10) / 10) + 's (rescaled to fit the scene on save)' : '';
  }

  function wireBeatEditor(initialBeats) {
    renderBeatRows(initialBeats);
    var host = document.getElementById('sm-beat-rows');
    var addBtn = document.getElementById('sm-beat-add');
    if (addBtn) addBtn.addEventListener('click', function() {
      var beats = readBeatRowsRaw();
      beats.push({ label: '', duration_seconds: '', action: '', voiceover_text: '' });
      renderBeatRows(beats);
    });
    if (!host) return;
    host.addEventListener('click', function(e) {
      var btn = e.target.closest ? e.target.closest('button') : null;
      if (!btn) return;
      var row = e.target.closest('.sm-beat-row');
      var rows = Array.prototype.slice.call(host.querySelectorAll('.sm-beat-row'));
      var i = rows.indexOf(row);
      if (i < 0) return;
      var beats = readBeatRowsRaw();
      if (btn.className.indexOf('sbr-del') >= 0) beats.splice(i, 1);
      else if (btn.className.indexOf('sbr-up') >= 0 && i > 0) { var t = beats[i - 1]; beats[i - 1] = beats[i]; beats[i] = t; }
      else if (btn.className.indexOf('sbr-down') >= 0 && i < beats.length - 1) { var t2 = beats[i + 1]; beats[i + 1] = beats[i]; beats[i] = t2; }
      else return;
      renderBeatRows(beats);
    });
    host.addEventListener('input', function(e) {
      if (e.target.className && e.target.className.indexOf('sbr-secs') >= 0) updateBeatTotal();
    });
  }

  function renderLayers() {
    // Keeps studio.sb (the storyboard dialog's data source) in step with the
    // active scene. The old bottom-panel preview is gone; the DOM part is a
    // no-op unless the panel exists.
    var project = state.currentProject;
    var idx = state.currentSceneIndex;
    var scene = project && idx >= 0 && project.scenes[idx];
    if (!scene) { clearLayers(); return; }
    var storyboardScene = (project.storyboard && project.storyboard.scenes && project.storyboard.scenes[idx]) || {};
    studio.sb = storyboardSceneToFields(storyboardScene);
    studio.sb.quality = scene.quality || null;
    renderStoryboardPreview();
  }

  function renderStoryboardPreview() {
    if (!els.sbPreview) return;
    var b = studio.sb || {};
    // Critique verdict: what shipped and why. This is the observability the
    // studio previously had none of -- a scene that lost its fight with the
    // critic (exhausted its revision budget) is now visible here, not just
    // in server logs, so it can be targeted with Revise/Regenerate directly.
    var qualityHtml = '';
    if (b.quality) {
      var q = b.quality;
      var cls = q.passed ? 'qb-pass' : 'qb-warn';
      var head = q.passed
        ? '\\u2713 Passed critique clean (score ' + q.score + ', ' + q.attempts + ' attempt' + (q.attempts === 1 ? '' : 's') + ')'
        : '\\u26a0 Shipped with ' + (q.unresolved_defects || []).length + ' unresolved defect' + ((q.unresolved_defects || []).length === 1 ? '' : 's') + ' (score ' + q.score + ', ' + q.attempts + ' attempt' + (q.attempts === 1 ? '' : 's') + ')';
      var defectsHtml = (q.unresolved_defects || []).map(function(d) {
        return '<div class="sb-quality-defect">\\u2022 ' + escHtml(d) + '</div>';
      }).join('');
      qualityHtml = '<div class="sb-quality-block ' + cls + '"><div class="sb-quality-head ' + cls + '">' + head + '</div>' + defectsHtml + '</div>';
    }
    function row(label, text) {
      var has = text && ('' + text).trim();
      return '<div class="sb-prev-row"><div class="sb-prev-label">' + label + '</div>'
        + '<div class="sb-prev-text' + (has ? '' : ' empty') + '">' + escHtml(has ? text : '\\u2014') + '</div></div>';
    }
    var meta = [];
    if (b.duration_seconds) meta.push(b.duration_seconds + 's');
    if (b.components && b.components.length) meta.push(b.components.length + ' component' + (b.components.length === 1 ? '' : 's'));
    if (b.broll_query) meta.push('b-roll');
    else if (b.hero_image) meta.push('hero image');
    var metaHtml = meta.length
      ? '<div class="sb-prev-row"><div class="sb-prev-label">Setup</div><div class="sb-prev-text">' + escHtml(meta.join(' \\u00b7 ')) + '</div></div>'
      : '';
    // Beat timeline: the scene's internal shot clock, one line per beat.
    var beatsHtml = '';
    if (b.beats && b.beats.length) {
      var t = 0;
      var lines = b.beats.map(function(beat, i) {
        var start = t; t += (beat.duration_seconds || 0);
        return '<div class="sb-beat-line"><span class="sb-beat-time">' + start.toFixed(1) + 's</span> <b>' + escHtml(beat.label || ('beat ' + (i + 1))) + '</b> \\u2014 ' + escHtml(beat.action || '') + '</div>';
      }).join('');
      beatsHtml = '<div class="sb-prev-row"><div class="sb-prev-label">Beats (' + b.beats.length + ')</div><div class="sb-prev-text">' + lines + '</div></div>';
    }
    els.sbPreview.innerHTML = qualityHtml + row('Purpose', b.purpose) + row('Script', b.script) + row('Visual notes', b.visual_notes) + beatsHtml + metaHtml;
  }

  function clearLayers() {
    state.currentComponentIndex = -1;
    studio.sb = { purpose: '', script: '', visual_notes: '', duration_seconds: '', broll_query: '', hero_image: '', components: [], beats: [], quality: null };
    if (els.sbPreview) els.sbPreview.innerHTML = '<div class="sb-prev-text empty">No scene selected</div>';
  }

  // ── Smart Prop Editor ──

  // Known enum mappings: key pattern -> possible values
  var ENUM_MAP = {
    'mode': ['words', 'letters', 'lines'],
    'effect': ['scale', 'fade', 'slide', 'none'],
    'animation': ['scale', 'fade', 'slide', 'bounce', 'none'],
    'transition': ['fade', 'slide', 'wipe', 'cut', 'none'],
    'direction': ['left', 'right', 'up', 'down'],
    'alignment': ['left', 'center', 'right'],
    'align': ['left', 'center', 'right'],
    'textAlign': ['left', 'center', 'right'],
    'text_align': ['left', 'center', 'right'],
    'position': ['top', 'center', 'bottom', 'left', 'right'],
    'fontWeight': ['normal', 'bold', '100', '200', '300', '400', '500', '600', '700', '800', '900'],
    'font_weight': ['normal', 'bold', '100', '200', '300', '400', '500', '600', '700', '800', '900'],
    'easing': ['linear', 'ease', 'ease-in', 'ease-out', 'ease-in-out'],
    'blend': ['normal', 'multiply', 'screen', 'overlay'],
    'blendMode': ['normal', 'multiply', 'screen', 'overlay'],
    'blend_mode': ['normal', 'multiply', 'screen', 'overlay']
  };

  var NAMED_COLORS = [
    'red','blue','green','black','white','yellow','orange','purple','pink','cyan',
    'magenta','gray','grey','brown','transparent','aliceblue','antiquewhite','aqua',
    'aquamarine','azure','beige','bisque','blanchedalmond','blueviolet','burlywood',
    'cadetblue','chartreuse','chocolate','coral','cornflowerblue','cornsilk','crimson',
    'darkblue','darkcyan','darkgoldenrod','darkgray','darkgreen','darkgrey','darkkhaki',
    'darkmagenta','darkolivegreen','darkorange','darkorchid','darkred','darksalmon',
    'darkseagreen','darkslateblue','darkslategray','darkslategrey','darkturquoise',
    'darkviolet','deeppink','deepskyblue','dimgray','dimgrey','dodgerblue','firebrick',
    'floralwhite','forestgreen','fuchsia','gainsboro','ghostwhite','gold','goldenrod',
    'greenyellow','honeydew','hotpink','indianred','indigo','ivory','khaki','lavender',
    'lavenderblush','lawngreen','lemonchiffon','lightblue','lightcoral','lightcyan',
    'lightgoldenrodyellow','lightgray','lightgreen','lightgrey','lightpink','lightsalmon',
    'lightseagreen','lightskyblue','lightslategray','lightslategrey','lightsteelblue',
    'lightyellow','lime','limegreen','linen','maroon','mediumaquamarine','mediumblue',
    'mediumorchid','mediumpurple','mediumseagreen','mediumslateblue','mediumspringgreen',
    'mediumturquoise','mediumvioletred','midnightblue','mintcream','mistyrose','moccasin',
    'navajowhite','navy','oldlace','olive','olivedrab','orangered','orchid',
    'palegoldenrod','palegreen','paleturquoise','palevioletred','papayawhip','peachpuff',
    'peru','plum','powderblue','rebeccapurple','rosybrown','royalblue','saddlebrown',
    'salmon','sandybrown','seagreen','seashell','sienna','silver','skyblue','slateblue',
    'slategray','slategrey','snow','springgreen','steelblue','tan','teal','thistle',
    'tomato','turquoise','violet','wheat','whitesmoke','yellowgreen'
  ];

  function isColorValue(val) {
    if (typeof val !== 'string') return false;
    var v = val.trim().toLowerCase();
    if (/^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v)) return true;
    if (/^(rgb|hsl)a?\\s*\\(/i.test(v)) return true;
    if (NAMED_COLORS.indexOf(v) >= 0) return true;
    return false;
  }

  function isUrlValue(val) {
    return typeof val === 'string' && /^https?:\\/\\//i.test(val.trim());
  }

  // THE LIBRARY'S OWN CHOICES: a schema that declares an enum for a field
  // (a lower third's eight styles, its side) makes that field a dropdown
  // (Marc: "what is style? should it be a dropdown?"). Loaded once.
  var schemaDefs = null;
  function loadSchemaEnums() {
    if (schemaDefs) return;
    schemaDefs = {};
    var o = { headers: {} }; if (_token) o.headers['Authorization'] = 'Bearer ' + _token;
    fetch(withToken('/playground/api/components/catalog'), o).then(function(r) { return r.ok ? r.json() : []; }).then(function(cat) {
      (cat || []).forEach(function(c) { if (c && c.type && c.data && typeof c.data === 'object') schemaDefs[c.type] = c.data; });
      if (els.propEditor && els.propEditor.innerHTML) renderProps();
    }).catch(function() {});
  }
  function schemaDefsOf(type) { return (schemaDefs && schemaDefs[type]) || null; }
  function schemaEnum(type, key) {
    var d = schemaDefsOf(type); var f = d && d[key];
    return f && Array.isArray(f.enum) && f.enum.length ? f.enum.map(String) : null;
  }
  function getEnumOptions(key, currentVal) {
    // Check exact key match
    var k = key.toLowerCase().replace(/[-_]/g, '');
    for (var enumKey in ENUM_MAP) {
      if (enumKey.toLowerCase().replace(/[-_]/g, '') === k) {
        return ENUM_MAP[enumKey];
      }
    }
    // Check if key ends with a known enum suffix
    for (var enumKey2 in ENUM_MAP) {
      var suffix = enumKey2.toLowerCase().replace(/[-_]/g, '');
      if (k.length > suffix.length && k.slice(-suffix.length) === suffix) {
        return ENUM_MAP[enumKey2];
      }
    }
    return null;
  }

  // Convert any color string to hex for the color picker (best effort)
  function colorToHex(val) {
    if (/^#([0-9a-f]{6})$/i.test(val)) return val;
    if (/^#([0-9a-f]{3})$/i.test(val)) {
      var c = val.slice(1);
      return '#' + c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
    }
    // For named/rgb/hsl, use a canvas to convert
    try {
      var ctx = document.createElement('canvas').getContext('2d');
      ctx.fillStyle = val;
      return ctx.fillStyle; // returns hex
    } catch(e) { return '#000000'; }
  }

  function getNumberRange(val) {
    // Determine slider range based on value
    if (val >= 0 && val <= 1) return { min: 0, max: 1, step: 0.01 };
    if (val >= 0 && val <= 10) return { min: 0, max: 20, step: 0.1 };
    if (val >= 0 && val <= 100) return { min: 0, max: 200, step: 1 };
    if (val >= 0 && val <= 1000) return { min: 0, max: 2000, step: 1 };
    var absVal = Math.abs(val) || 1;
    return { min: -absVal * 2, max: absVal * 2, step: absVal > 100 ? 1 : 0.1 };
  }

  // A component's box as % of the frame (it may be stored as "N%" or px).
  function boxPercents(pos, canvas) {
    pos = pos || {};
    var W = (canvas && canvas.width) || 1920, H = (canvas && canvas.height) || 1080;
    var out = {};
    [['x', W], ['y', H], ['width', W], ['height', H]].forEach(function(f) {
      var v = pos[f[0]];
      if (v == null || v === '') return;
      var n = parseFloat(v);
      if (!isFinite(n)) return;
      out[f[0]] = Math.round((/%$/.test(String(v)) ? n : (n / f[1]) * 100) * 10) / 10;
    });
    return out;
  }

  function renderProps() {
    if (!els.propEditor) return; // obsolete prop editor removed; Revise panel handles edits
    loadSchemaEnums();
    var project = state.currentProject;
    var scene = project && project.scenes[state.currentSceneIndex];
    var comp = scene && scene.components && scene.components[state.currentComponentIndex];
    if (!comp) { clearProps(); return; }

    var html = '<div class="props-content">';
    html += '<div class="prop-component-type">' + escHtml(comp.type) + '</div>';
    // THE BOX: where the component sits and how big it is, in % of the frame
    // (Marc: x/y/w/h were editable only through the agent).
    var bx = boxPercents(comp.position, project.canvas);
    html += '<div class="prop-row"><label class="prop-label" title="Where it sits and how big it is, in % of the frame">box (% of frame)</label><div class="prop-box">'
      + [['x', 'x'], ['y', 'y'], ['width', 'w'], ['height', 'h']].map(function(f) {
          return '<label class="prop-box-f"><span>' + f[1] + '</span><input type="number" step="0.5" class="prop-input prop-box-in" data-box="' + f[0] + '" value="' + (bx[f[0]] != null ? bx[f[0]] : '') + '"></label>';
        }).join('') + '</div></div>';

    var data = comp.data || {};
    var keys = Object.keys(data);
    // EVERY FIELD THE COMPONENT DECLARES (Marc: "the inspector does not
    // show all the fields"): the schema's fields first, in its order --
    // an empty optional one (a lower third's title, its vertical) shows
    // as an empty input with its default as the placeholder -- then any
    // key the data carries beyond the schema.
    var sdef = schemaDefsOf(comp.type) || {};
    var SKIP_TYPES = { array: 1, object: 1 };
    var declared = Object.keys(sdef).filter(function(k) { return data[k] !== undefined || !SKIP_TYPES[String(sdef[k] && sdef[k].type)]; });
    keys = declared.concat(keys.filter(function(k) { return !(k in sdef); }));
    // THE SPEAKER IS A COMPONENT (core/speaker-layer.ts): its token and
    // marker are internals; what a person sets is the background -- Room,
    // Blur, Alpha -- through the route that mattes a missing copy.
    var isSpk = comp.type === 'video' && !!(data.src === 'speaker' || data.src === 'speaker-alpha' || data.speaker_layer === true);
    if (isSpk) {
      keys = keys.filter(function(k) { return k !== 'speaker_layer' && k !== 'alpha' && k !== 'speaker_opaque' && k !== 'start_at'; });
      if (keys.indexOf('background') < 0) { data.background = 'room'; keys.unshift('background'); }
      if (keys.indexOf('shape') < 0) { data.shape = 'rectangle'; keys.push('shape'); }
    }

    if (!keys.length) {
      html += '<div class="empty-state" style="height:auto;padding:8px 0;">No properties</div>';
    } else {
      keys.forEach(function(key) {
        var val = data[key];
        var def = sdef[key] || null;
        html += '<div class="prop-row">';
        html += '<label class="prop-label"' + (def && def.description ? ' title="' + escAttr(String(def.description)) + '"' : '') + '>' + escHtml(key) + (def && def.optional === false ? '' : '') + '</label>';

        if (val === undefined && def) {
          // A declared field the data does not carry yet.
          var dflt = def.default !== undefined ? def.default : def.placeholder;
          var dtype = String(def.type || 'string');
          var enumD = Array.isArray(def.enum) && def.enum.length ? def.enum.map(String) : null;
          if (dtype === 'boolean') {
            html += '<label class="prop-toggle"><input type="checkbox" class="prop-toggle-input" data-key="' + escAttr(key) + '"' + (dflt === true ? ' checked' : '') + '><span class="prop-toggle-slider"></span></label>';
          } else if (dtype === 'number') {
            html += '<input type="number" class="prop-input prop-num-input" data-key="' + escAttr(key) + '" value="" placeholder="' + escAttr(dflt !== undefined ? String(dflt) : '') + '">';
          } else if (enumD) {
            html += '<select class="prop-select" data-key="' + escAttr(key) + '"><option value="" selected>' + escHtml(dflt !== undefined ? '\u2014 default: ' + String(dflt) + ' \u2014' : '\u2014 not set \u2014') + '</option>';
            enumD.forEach(function(opt) { html += '<option value="' + escAttr(opt) + '">' + escHtml(opt) + '</option>'; });
            html += '</select>';
          } else {
            html += '<input type="text" class="prop-input" data-schema-empty="1" data-key="' + escAttr(key) + '" value="" placeholder="' + escAttr(dflt !== undefined ? String(dflt) : (def.label || '')) + '">';
          }
          html += '</div>';
          return;
        }

        if (typeof val === 'boolean') {
          // Toggle switch
          html += '<label class="prop-toggle"><input type="checkbox" class="prop-toggle-input" data-key="' + escAttr(key) + '"' + (val ? ' checked' : '') + '><span class="prop-toggle-slider"></span></label>';

        } else if (typeof val === 'number') {
          // Number input + range slider
          var range = getNumberRange(val);
          html += '<div class="prop-number-row">';
          html += '<input type="number" class="prop-input prop-num-input" data-key="' + escAttr(key) + '" value="' + val + '" step="' + range.step + '">';
          html += '<input type="range" class="prop-range" data-key="' + escAttr(key) + '" min="' + range.min + '" max="' + range.max + '" step="' + range.step + '" value="' + val + '">';
          html += '</div>';

        } else if (isSpk && key === 'src') {
          // The token, with the take it stands for (this scene's clip; the
          // alpha copy when the scene is on alpha) -- the same preview any
          // other clip gets.
          var spkUrl = null;
          try {
            var clipsS = (project.speaker_track && project.speaker_track.clips) || [];
            var own = clipsS.filter(function(cl) { return cl.scene_index === state.currentSceneIndex; })[0] || clipsS[0];
            if (own) spkUrl = speakerClipUrlOf((data.background === 'alpha' && own.alpha) ? own.alpha : own.source);
          } catch (eS) {}
          if (spkUrl) {
            var spkSrc = spkUrl.charAt(0) === '/' && _token ? spkUrl + (spkUrl.indexOf('?') >= 0 ? '&' : '?') + 'token=' + encodeURIComponent(_token) : spkUrl;
            html += '<div class="prop-media"><video class="prop-media-el" src="' + escAttr(spkSrc) + '" controls muted preload="metadata"></video></div>';
          } else {
            html += '<div class="prop-media" style="padding:6px 0;color:var(--content-tertiary);font-size:12px;">No take yet for this scene</div>';
          }
          html += '<input type="text" class="prop-input prop-url-input prop-media-path" data-key="src" value="' + escAttr(val) + '">';
        } else if (typeof val === 'string') {
          var enumOpts = (isSpk && key === 'background') ? ['room', 'blur', 'alpha'] : (isSpk && key === 'shape') ? ['rectangle', 'rounded', 'circle'] : (schemaEnum(comp.type, key) || getEnumOptions(key, val));
          if (enumOpts) {
            // Enum select dropdown
            html += '<select class="prop-select" data-key="' + escAttr(key) + '">';
            var hasCurrentVal = enumOpts.indexOf(val) >= 0;
            if (!hasCurrentVal) {
              html += '<option value="' + escAttr(val) + '" selected>' + escHtml(val) + '</option>';
            }
            enumOpts.forEach(function(opt) {
              html += '<option value="' + escAttr(opt) + '"' + (opt === val ? ' selected' : '') + '>' + escHtml(opt) + '</option>';
            });
            html += '</select>';
          } else if (isColorValue(val)) {
            // Color picker + text input
            var hexVal = colorToHex(val);
            html += '<div class="prop-color-row">';
            html += '<input type="color" class="prop-color-picker" data-key="' + escAttr(key) + '" value="' + escAttr(hexVal) + '">';
            html += '<input type="text" class="prop-color-text" data-key="' + escAttr(key) + '" value="' + escAttr(val) + '">';
            html += '</div>';
          } else if ((/\\.(png|jpe?g|webp|gif|svg|avif|mp4|webm|mov|m4v)(\\?|$)/i.test(val) || /^\\/assets\\//.test(val)) && (val.charAt(0) === '/' || /^https?:/.test(val))) {
            // Media prop: show the ACTUAL image/video -- a server path means
            // nothing to a user. The path stays editable below the preview.
            var isVid = /\\.(mp4|webm|mov|m4v)(\\?|$)/i.test(val);
            var mediaSrc = val.charAt(0) === '/' && _token
              ? val + (val.indexOf('?') >= 0 ? '&' : '?') + 'token=' + encodeURIComponent(_token)
              : val;
            html += '<div class="prop-media">';
            html += isVid
              ? '<video class="prop-media-el" src="' + escAttr(mediaSrc) + '" controls muted preload="metadata"></video>'
              : '<img class="prop-media-el" src="' + escAttr(mediaSrc) + '" alt="" onerror="this.parentNode.style.display=&quot;none&quot;">';
            html += '</div>';
            html += '<input type="text" class="prop-input prop-url-input prop-media-path" data-key="' + escAttr(key) + '" value="' + escAttr(val) + '">';
          } else if (isUrlValue(val)) {
            // URL link + text input
            html += '<div class="prop-url-row">';
            html += '<a class="prop-url-link" href="' + escAttr(val) + '" target="_blank" rel="noopener">' + escHtml(val) + '</a>';
            html += '<input type="text" class="prop-input prop-url-input" data-key="' + escAttr(key) + '" value="' + escAttr(val) + '">';
            html += '</div>';
          } else if (val.length > 50) {
            // Long string textarea
            html += '<textarea class="prop-input" data-key="' + escAttr(key) + '" rows="3">' + escHtml(val) + '</textarea>';
          } else {
            // Short string text input
            html += '<input type="text" class="prop-input" data-key="' + escAttr(key) + '" value="' + escAttr(val) + '">';
          }

        } else if (key === 'script' && Array.isArray(val) && val.length && val.every(function(a) { return a && typeof a === 'object' && a.action; })) {
          // Scripted performance: ordered action rows (at + action + text).
          // The at times are the scene's choreography -- same data the focus
          // mode diamonds drag.
          html += '<div class="prop-script" data-key="script">';
          val.forEach(function(a, ai) {
            html += '<div class="prop-script-row">'
              + '<input type="number" step="0.1" min="0" class="ps-at" data-ai="' + ai + '" value="' + (typeof a.at === 'number' ? a.at : '') + '" title="scene-local time (s)">'
              + '<span class="ps-action" title="' + escAttr(a.action) + '">' + escHtml(a.action) + '</span>'
              + (typeof a.text === 'string'
                  ? '<input type="text" class="ps-text" data-ai="' + ai + '" value="' + escAttr(a.text) + '">'
                  : '<span class="ps-text" style="border:none;color:var(--content-tertiary);">' + escHtml(JSON.stringify(a).slice(0, 60)) + '</span>')
              + '</div>';
          });
          html += '</div>';

        } else if (Array.isArray(val)) {
          // Array: check if it's an array of color strings
          var isColorArray = val.length > 0 && val.every(function(v) { return isColorValue(v); });
          if (isColorArray) {
            html += '<div class="prop-color-array" data-key="' + escAttr(key) + '">';
            val.forEach(function(c, ci) {
              var hexC = colorToHex(c);
              html += '<div class="prop-color-row" style="margin-bottom:4px;">';
              html += '<input type="color" class="prop-color-picker prop-arr-color" data-key="' + escAttr(key) + '" data-ci="' + ci + '" value="' + escAttr(hexC) + '">';
              html += '<input type="text" class="prop-color-text prop-arr-color-text" data-key="' + escAttr(key) + '" data-ci="' + ci + '" value="' + escAttr(c) + '">';
              html += '</div>';
            });
            html += '</div>';
          } else {
            // Editable JSON textarea
            html += '<textarea class="prop-input prop-json-input" data-key="' + escAttr(key) + '" rows="3">' + escHtml(JSON.stringify(val, null, 2)) + '</textarea>';
            html += '<div class="prop-json-error" data-key="' + escAttr(key) + '" style="display:none;"></div>';
          }

        } else if (typeof val === 'object' && val !== null) {
          // Object: editable JSON textarea
          html += '<textarea class="prop-input prop-json-input" data-key="' + escAttr(key) + '" rows="3">' + escHtml(JSON.stringify(val, null, 2)) + '</textarea>';
          html += '<div class="prop-json-error" data-key="' + escAttr(key) + '" style="display:none;"></div>';

        } else {
          html += '<input type="text" class="prop-input" data-key="' + escAttr(key) + '" value="' + escAttr(String(val)) + '">';
        }

        html += '</div>';
      });
    }

    if (isSpk) {
      // WHERE THE PERSON SITS: full frame, or a bubble in a corner (the
      // position lives on the wrapper; a preset writes it).
      var pos0 = comp.position || {};
      var curPlace = (parseFloat(pos0.width) === 100 && parseFloat(pos0.height) === 100) ? 'full' : 'custom';
      html += '<div class="prop-row"><label class="prop-label">place</label><select class="prop-select prop-place">' +
        ['full', 'bottom-right', 'bottom-left', 'top-right', 'top-left'].map(function(pl) { return '<option value="' + pl + '"' + (pl === curPlace ? ' selected' : '') + '>' + (pl === 'full' ? 'full frame' : pl.replace('-', ' ')) + '</option>'; }).join('') +
        (curPlace === 'custom' ? '<option value="custom" selected>custom</option>' : '') + '</select></div>';
      // THE SOFT LOOK, ON A DIAL (core/take-grade.ts): the take behind this
      // scene, re-graded from its kept original in the background.
      var lookTake = sceneTakeFor(state.currentSceneIndex);
      // A RECAST plays a vendor's drawing of the actor (HeyGen draws the
      // whole person from the voice), not the recording: the soft look and
      // the fill light grade the recording, so on a recast they did nothing
      // (Marc, Oct 8, proj_3bd9cad6). Say so instead of offering them.
      var lookClip = ((project.speaker_track && project.speaker_track.clips) || []).filter(function(c) { return c.scene_index === state.currentSceneIndex; })[0];
      var lookRecast = !!(lookTake && lookClip && /\\.actor-/.test(String(lookClip.source || '')));
      if (lookTake && lookRecast) {
        html += '<div class="prop-row"><label class="prop-label">soft look</label><span style="font-size:12px;color:var(--content-secondary);">This scene plays a recast — the soft look and fill light grade your recording, so they don’t apply here.</span></div>';
      } else if (lookTake) {
        // THE ASKED-FOR LOOK while its grade runs (look_pending): the box
        // shows what was clicked, with "applying", not the file's old look.
        var lookPend = lookTake.look_pending;
        var lookOn = (lookPend ? lookPend.look : lookTake.look) === 'soft';
        var lookS = lookPend && typeof lookPend.strength === 'number' ? lookPend.strength : typeof lookTake.soft_strength === 'number' ? lookTake.soft_strength : (lookOn ? 0 : 0.5);
        html += '<div class="prop-row"><label class="prop-label" title="Skin smoothing and warmth on the take. Re-graded from the original in about a minute; every scene cut from the same recording follows.">soft look' + (lookPend ? ' <span class="prop-soft-pend" style="font-weight:400;color:var(--content-tertiary);">applying…</span>' : '') + '</label>' +
          '<input type="checkbox" class="prop-soft-on"' + (lookOn ? ' checked' : '') + ' style="flex:0 0 auto;margin-right:8px;">' +
          '<input type="range" class="prop-soft" min="0" max="1" step="0.05" value="' + lookS + '"' + (lookOn ? '' : ' disabled') + ' style="flex:1;min-width:0;" title="light \u2194 strong smoothing">' +
          '<span class="prop-soft-val" style="flex:0 0 34px;text-align:right;font-size:11px;color:var(--content-secondary);">' + Math.round(lookS * 100) + '</span></div>';
        // THE FILL LIGHT (core/take-studio.ts): the face's shadows lifted --
        // the dark cheek and the under-eye -- on the same re-grade.
        var fillV = typeof lookTake.fill === 'number' ? lookTake.fill : 0; // unset = off (the default)
        var fillOn = fillV > 0;
        html += '<div class="prop-row"><label class="prop-label" title="Lifts the shadows on your face only -- the darker cheek and under the eyes -- like a fill light. Re-graded from the original; every scene cut from the same recording follows.">fill light</label>' +
          '<input type="checkbox" class="prop-fill-on"' + (fillOn ? ' checked' : '') + ' style="flex:0 0 auto;margin-right:8px;">' +
          '<input type="range" class="prop-fill" min="0.05" max="1" step="0.05" value="' + (fillOn ? fillV : 0.5) + '"' + (fillOn ? '' : ' disabled') + ' style="flex:1;min-width:0;" title="gentle \u2194 strong fill">' +
          '<span class="prop-fill-val" style="flex:0 0 34px;text-align:right;font-size:11px;color:var(--content-secondary);">' + (fillOn ? Math.round(fillV * 100) : 'off') + '</span></div>';
        if ((comp.data && comp.data.background) === 'blur') {
          var blurV = typeof lookTake.blur_strength === 'number' ? lookTake.blur_strength : 0.6;
          html += '<div class="prop-row"><label class="prop-label" title="How far out of focus the room goes. A new amount re-makes the blurred copy in the background (a few minutes); the current one plays until it lands.">blur amount</label>' +
            '<input type="range" class="prop-blur" min="0" max="1" step="0.05" value="' + blurV + '" style="flex:1;min-width:0;" title="light \u2194 deep blur">' +
            '<span class="prop-blur-val" style="flex:0 0 34px;text-align:right;font-size:11px;color:var(--content-secondary);">' + Math.round(blurV * 100) + '</span></div>';
        }
      }
      // WHAT THE TAKE IS DOING (core/take-jobs.ts): the re-grade and the
      // blur run for minutes in the background; this line says so, counts,
      // and says when one failed (Marc: "I wonder if it actually worked").

    }
    html += '</div>';
    els.propEditor.innerHTML = html;

    // ── Wire up event handlers ──

    // The box: any of x/y/w/h, saved on Enter or leaving the field.
    els.propEditor.querySelectorAll('.prop-box-in').forEach(function(input) {
      function commit() {
        var v = parseFloat(input.value);
        var k = input.getAttribute('data-box');
        var cur = boxPercents(comp.position, project.canvas);
        if (!isFinite(v) || cur[k] === Math.round(v * 10) / 10) return;
        var next = {};
        ['x', 'y', 'width', 'height'].forEach(function(f) { if (cur[f] != null) next[f] = cur[f] + '%'; });
        next[k] = (Math.round(v * 10) / 10) + '%';
        var patchPath = '/projects/' + state.tenantId + '/' + project.project_id + '/scenes/' + scene.id + '/components/' + comp.id;
        input.disabled = true;
        api('PATCH', patchPath, { position: next }).then(function() {
          comp.position = next;
          input.disabled = false;
          studioStatus('Box: ' + k + ' ' + next[k] + ' \u2713', 'ok');
          // The light refresh a data edit uses: the preview redraws in place,
          // the component stays selected and the playhead stays put.
          refreshCompositeInPlace();
        }).catch(function(e) { input.disabled = false; studioStatus('Box change failed: ' + e.message, 'err'); });
      }
      input.addEventListener('keydown', function(e) { if (e.key === 'Enter') { e.preventDefault(); input.blur(); } });
      input.addEventListener('change', commit);
    });

    // Toggle switches (boolean)
    els.propEditor.querySelectorAll('.prop-toggle-input').forEach(function(input) {
      input.addEventListener('change', function() {
        comp.data[input.dataset.key] = input.checked;
        savePropDebounced();
      });
    });

    // Number inputs + linked range sliders
    els.propEditor.querySelectorAll('.prop-num-input').forEach(function(numInput) {
      var key = numInput.dataset.key;
      var rangeInput = els.propEditor.querySelector('.prop-range[data-key="' + key + '"]');
      numInput.addEventListener('input', function() {
        var v = parseFloat(numInput.value) || 0;
        comp.data[key] = v;
        if (rangeInput) rangeInput.value = v;
        savePropDebounced();
      });
      if (rangeInput) {
        rangeInput.addEventListener('input', function() {
          var v = parseFloat(rangeInput.value) || 0;
          comp.data[key] = v;
          numInput.value = v;
          savePropDebounced();
        });
      }
    });

    var softOn = els.propEditor.querySelector('.prop-soft-on');
    var softDial = els.propEditor.querySelector('.prop-soft');
    if (softOn && softDial) {
      var softVal = els.propEditor.querySelector('.prop-soft-val');
      var sendLook = function() {
        var siL = state.currentSceneIndex, on = softOn.checked, st = parseFloat(softDial.value);
        softDial.disabled = !on;
        api('POST', '/take-look/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(project.project_id), on ? { scene_index: siL, look: 'soft', strength: st } : { scene_index: siL, look: 'natural' })
          .then(function(r) {
            // Held here at once too (the server keeps it as look_pending): the
            // inspector re-opens on what was clicked, not the file's old look.
            var tkL = sceneTakeFor(siL);
            if (tkL) tkL.look_pending = on ? { look: 'soft', strength: st } : { look: 'natural' };
            var sc = (r.scenes || []).length > 1 ? 'Scenes ' + r.scenes.join(', ') : 'Scene ' + (siL + 1);
            studioStatus(sc + ': ' + (on ? 'smoothing at ' + Math.round(st * 100) : 'soft look off') + ' \u2014 about a minute; the preview refreshes when it lands.', 'ok');
          })
          .catch(function(e) { studioStatus('Soft look: ' + (e.message || String(e)), 'err'); });
      };
      softDial.addEventListener('input', function() { if (softVal) softVal.textContent = Math.round(parseFloat(softDial.value) * 100); });
      softDial.addEventListener('change', function() { sendLook(); watchTakeStatus(); });
      softOn.addEventListener('change', function() { sendLook(); watchTakeStatus(); });
    }
    var fillOnEl = els.propEditor.querySelector('.prop-fill-on');
    var fillDial = els.propEditor.querySelector('.prop-fill');
    if (fillOnEl && fillDial) {
      var fillValEl = els.propEditor.querySelector('.prop-fill-val');
      var sendFill = function() {
        var siF = state.currentSceneIndex, onF = fillOnEl.checked, fv = onF ? parseFloat(fillDial.value) : 0;
        fillDial.disabled = !onF;
        if (fillValEl) fillValEl.textContent = onF ? Math.round(fv * 100) : 'off';
        var tk = sceneTakeFor(siF) || {};
        var softNow = tk.look === 'soft';
        api('POST', '/take-look/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(project.project_id), softNow ? { scene_index: siF, look: 'soft', strength: typeof tk.soft_strength === 'number' ? tk.soft_strength : 0.5, fill: fv } : { scene_index: siF, look: 'natural', fill: fv })
          .then(function(r) {
            var sc = (r.scenes || []).length > 1 ? 'Scenes ' + r.scenes.join(', ') : 'Scene ' + (siF + 1);
            studioStatus(sc + ': ' + (onF ? 'fill light at ' + Math.round(fv * 100) : 'fill light off') + ' \u2014 about a minute; the preview refreshes when it lands.', 'ok');
            watchTakeStatus();
          })
          .catch(function(e) { studioStatus('Fill light: ' + (e.message || String(e)), 'err'); });
      };
      fillDial.addEventListener('input', function() { if (fillValEl) fillValEl.textContent = Math.round(parseFloat(fillDial.value) * 100); });
      fillDial.addEventListener('change', sendFill);
      fillOnEl.addEventListener('change', sendFill);
    }
    var blurDial = els.propEditor.querySelector('.prop-blur');
    if (blurDial) {
      var blurValEl = els.propEditor.querySelector('.prop-blur-val');
      blurDial.addEventListener('input', function() { if (blurValEl) blurValEl.textContent = Math.round(parseFloat(blurDial.value) * 100); });
      blurDial.addEventListener('change', function() {
        var siU = state.currentSceneIndex, bv = parseFloat(blurDial.value);
        showBlurPreview(siU, bv);
        api('POST', '/speaker-background/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(project.project_id), { scene_index: siU, background: 'blur', strength: bv })
          .then(function(r) {
            if (r.project) state.currentProject = r.project;
            studioStatus('Scene ' + (siU + 1) + ': blur at ' + Math.round(bv * 100) + (r.matte === 'running' ? ' \u2014 re-making the blurred copy, a few minutes; the current one plays until it lands.' : '.'), 'ok');
            watchTakeStatus();
          })
          .catch(function(e) { studioStatus('Blur amount: ' + (e.message || String(e)), 'err'); });
      });
    }
    if (isSpk) takeStatusTick();

    // Select dropdowns (enum)
    var placeSel = els.propEditor.querySelector('.prop-place');
    if (placeSel) placeSel.addEventListener('change', function() {
      var pl = placeSel.value; if (pl === 'custom') return;
      var cv = (state.currentProject && state.currentProject.canvas) || { width: 1920, height: 1080 };
      var pos;
      if (pl === 'full') pos = { x: 0, y: 0, width: '100%', height: '100%' };
      else {
        // A bubble about a fifth of the frame's long side, square in pixels.
        var wide = cv.width >= cv.height;
        var bw = wide ? 20 : 36, bh = Math.round(bw * cv.width / cv.height * 10) / 10;
        var mx = 4, my = Math.round(mx * cv.width / cv.height * 10) / 10;
        pos = { x: (pl.indexOf('right') >= 0 ? 100 - bw - mx : mx) + '%', y: (pl.indexOf('bottom') >= 0 ? 100 - bh - my : my) + '%', width: bw + '%', height: bh + '%' };
        if (!comp.data.shape || comp.data.shape === 'rectangle') { comp.data.shape = 'circle'; }
      }
      placeSel.disabled = true;
      api('PATCH', '/projects/' + state.tenantId + '/' + project.project_id + '/scenes/' + scene.id + '/components/' + encodeURIComponent(comp.id || ('idx:' + state.currentComponentIndex)), { position: pos, data: { shape: comp.data.shape || 'rectangle' } })
        .then(function() { placeSel.disabled = false; comp.position = pos; studioStatus(pl === 'full' ? 'The speaker fills the frame.' : 'The speaker sits ' + pl.replace('-', ' ') + '.', 'ok'); renderProps(); startCompositePreview(state.currentProject, { time: state.masterTime, sceneIndex: state.currentSceneIndex }); })
        .catch(function(e) { placeSel.disabled = false; studioStatus('Place: ' + (e.message || String(e)), 'err'); });
    });
    els.propEditor.querySelectorAll('.prop-select').forEach(function(sel) {
      if (sel.classList.contains('prop-place')) return;
      sel.addEventListener('change', function() {
        if (isSpk && sel.dataset.key === 'background') {
          // The same route as the take card: re-points the clips, mattes a
          // missing copy in the background; a plain data write would not.
          var siB = state.currentSceneIndex, modeB = sel.value;
          sel.disabled = true;
          api('POST', '/speaker-background/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(project.project_id), { scene_index: siB, background: modeB })
            .then(function(r) {
              sel.disabled = false;
              comp.data.background = modeB;
              if (r.project) { state.currentProject = r.project; }
              var wordB = modeB === 'room' ? 'the room' : modeB === 'blur' ? 'a blurred room' : 'whatever the scene puts behind you';
              studioStatus(r.matte === 'running' ? 'Scene ' + (siB + 1) + ': ' + (modeB === 'blur' ? 'blurring' : 'cutting you out') + ' \u2014 a few minutes; the scene switches when it lands.' : (r.has_take ? 'Scene ' + (siB + 1) + ' plays you over ' + wordB + '.' : 'Scene ' + (siB + 1) + ' will use ' + wordB + ' when a take lands.'), 'ok');
              startCompositePreview(state.currentProject, { time: state.masterTime, sceneIndex: siB });
              renderProps();
              watchTakeStatus();
            })
            .catch(function(e) { sel.disabled = false; studioStatus('Background: ' + (e.message || String(e)), 'err'); });
          return;
        }
        comp.data[sel.dataset.key] = sel.value;
        savePropDebounced();
      });
    });

    // Color pickers (single value)
    els.propEditor.querySelectorAll('.prop-color-picker:not(.prop-arr-color)').forEach(function(picker) {
      var key = picker.dataset.key;
      var textInput = els.propEditor.querySelector('.prop-color-text[data-key="' + key + '"]');
      picker.addEventListener('input', function() {
        comp.data[key] = picker.value;
        if (textInput) textInput.value = picker.value;
        savePropDebounced();
      });
      if (textInput) {
        textInput.addEventListener('change', function() {
          comp.data[key] = textInput.value;
          if (isColorValue(textInput.value)) {
            picker.value = colorToHex(textInput.value);
          }
          savePropDebounced();
        });
      }
    });

    // Color array pickers
    els.propEditor.querySelectorAll('.prop-arr-color').forEach(function(picker) {
      var key = picker.dataset.key;
      var ci = parseInt(picker.dataset.ci, 10);
      var textInput = els.propEditor.querySelector('.prop-arr-color-text[data-key="' + key + '"][data-ci="' + ci + '"]');
      picker.addEventListener('input', function() {
        if (Array.isArray(comp.data[key])) {
          comp.data[key][ci] = picker.value;
        }
        if (textInput) textInput.value = picker.value;
        savePropDebounced();
      });
      if (textInput) {
        textInput.addEventListener('change', function() {
          if (Array.isArray(comp.data[key])) {
            comp.data[key][ci] = textInput.value;
          }
          if (isColorValue(textInput.value)) {
            picker.value = colorToHex(textInput.value);
          }
          savePropDebounced();
        });
      }
    });

    // URL inputs
    els.propEditor.querySelectorAll('.prop-url-input').forEach(function(input) {
      input.addEventListener('change', function() {
        comp.data[input.dataset.key] = input.value;
        // Update the link
        var link = input.parentElement.querySelector('.prop-url-link');
        if (link) { link.href = input.value; link.textContent = input.value; }
        savePropDebounced();
      });
    });

    // JSON textarea inputs (arrays/objects) with validation on blur
    els.propEditor.querySelectorAll('.prop-json-input').forEach(function(ta) {
      var key = ta.dataset.key;
      var errEl = els.propEditor.querySelector('.prop-json-error[data-key="' + key + '"]');
      ta.addEventListener('blur', function() {
        try {
          var parsed = JSON.parse(ta.value);
          comp.data[key] = parsed;
          if (errEl) { errEl.style.display = 'none'; errEl.textContent = ''; }
          ta.style.borderColor = '';
          savePropDebounced();
        } catch(e) {
          if (errEl) { errEl.style.display = 'block'; errEl.textContent = 'Invalid JSON: ' + e.message; }
          ta.style.borderColor = 'var(--destructive)';
        }
      });
    });

    // Generic text/textarea inputs (short strings, long strings)
    els.propEditor.querySelectorAll('.prop-input:not(.prop-num-input):not(.prop-json-input):not(.prop-url-input)').forEach(function(input) {
      if (input.dataset.key && ((comp.data.hasOwnProperty(input.dataset.key) && typeof comp.data[input.dataset.key] === 'string') || input.dataset.schemaEmpty)) {
        var handler = function() { comp.data[input.dataset.key] = input.value; savePropDebounced(); };
        input.addEventListener('input', handler);
      }
    });

    // Script rows: retime an action or rewrite its text
    els.propEditor.querySelectorAll('.prop-script .ps-at').forEach(function(inp) {
      inp.addEventListener('change', function() {
        var a = (comp.data.script || [])[parseInt(inp.dataset.ai, 10)];
        if (a) { a.at = parseFloat(inp.value) || 0; savePropDebounced(); }
      });
    });
    els.propEditor.querySelectorAll('.prop-script input.ps-text').forEach(function(inp) {
      inp.addEventListener('input', function() {
        var a = (comp.data.script || [])[parseInt(inp.dataset.ai, 10)];
        if (a) { a.text = inp.value; savePropDebounced(); }
      });
    });
  }

  function clearProps() {
    // Obsolete data-driven prop editor (replaced by the Revise panel). No-op now.
    if (!els.propEditor) return;
    els.propEditor.innerHTML = '<div class="empty-state">Select a component</div>';
  }
  // ── Save prop to server and reload preview ──
  var _saveTimer = null;
  function savePropDebounced() {
    if (_saveTimer) clearTimeout(_saveTimer);
    _saveTimer = setTimeout(savePropNow, 400);
  }

  // ── Inspector drawer (SPEC-studio-structure) ──
  // The scene's cast: one node per component; selecting one drives the
  // typed prop editor below. Hover outlines the element on canvas.
  function inspOpen() {
    var el = document.getElementById('inspector');
    return !!(el && el.classList.contains('open'));
  }
  // The effects wrapperChoreoScript can actually run. The four slides are the
  // travelling ones -- they are what pair across a boundary (something that
  // exits toward one edge is picked up entering from the opposite one).
  var CHOREO_EFFECTS = ['slide-left', 'slide-right', 'slide-up', 'slide-down', 'rise', 'pop', 'fade'];
  // A morph (born from another component's box) is an entrance with a source:
  // shown on Enters only, and it keeps the source the board gave it.
  var ENTER_ONLY_EFFECTS = ['morph'];
  function choreoSelect(which, label, current, ci) {
    var h = '<label class="ch-row"><span class="ch-lbl">' + label + '</span>'
      + '<select class="ch-sel" data-ch="' + which + '" data-ci="' + ci + '">'
      + '<option value=""' + (current ? '' : ' selected') + '>\\u2014 none \\u2014</option>';
    CHOREO_EFFECTS.concat(which === 'enter' ? ENTER_ONLY_EFFECTS : []).forEach(function(e) {
      h += '<option value="' + e + '"' + (e === current ? ' selected' : '') + '>' + e + '</option>';
    });
    return h + '</select></label>';
  }

  function renderInspector() {
    var host = document.getElementById('insp-tree');
    if (!host) return;
    var project = state.currentProject;
    var scene = project && project.scenes && project.scenes[state.currentSceneIndex];
    var titleEl = document.getElementById('insp-title');
    var provEl = document.getElementById('insp-prov');
    if (!scene) {
      host.innerHTML = '<div class="empty-state">No scene selected</div>';
      if (titleEl) titleEl.textContent = 'Scene';
      if (provEl) { provEl.textContent = ''; provEl.title = ''; }
      clearProps();
      return;
    }
    var kind = sceneProvenance(scene);
    var prov = PROVENANCE[kind];
    if (titleEl) titleEl.textContent = scene.label || scene.id;
    if (provEl) { provEl.textContent = prov.glyph + ' ' + prov.label; provEl.title = prov.tip; provEl.className = 'insp-prov sp-' + kind; }
    var html = '';
    (scene.components || []).forEach(function(c, i) {
      var isCustom = /^scene_/.test(c.type || '');
      var scripts = (c.data && Array.isArray(c.data.script)) ? c.data.script.length : 0;
      var inAt = (c.enter && typeof c.enter.at === 'number') ? c.enter.at : null;
      var meta = [];
      if (scripts) meta.push(scripts + ' actions');
      if (inAt !== null) meta.push('in @' + inAt.toFixed(1) + 's');
      var eff = function(a) { return (a && a.effect) || ''; };
      if (eff(c.enter)) meta.push('\\u2192 ' + eff(c.enter));
      if (eff(c.exit)) meta.push(eff(c.exit) + ' \\u2192');
      html += '<div class="insp-node' + (i === state.currentComponentIndex ? ' active' : '') + '" data-ci="' + i + '">'
        + '<span class="in-dot" style="background:' + (isCustom ? 'var(--content-tertiary)' : compColor(c.type)) + '"></span>'
        + '<span class="in-type">' + escHtml(isCustom ? 'Custom scene (generated)' : c.type) + '</span>'
        + '<span class="in-meta">' + escHtml(meta.join(' \\u00b7 ')) + '</span>'
        + '</div>';
      // DIRECTION, not just timing. Dragging a bar in the timeline only ever
      // set enter.at/exit.at and defaulted a missing effect to 'fade' -- so a
      // storyboard that authored "this slides in from the right" was silently
      // flattened to a fade by the first drag, with no UI that would ever have
      // shown it. Content direction is what makes a cut read as continuous
      // (the camera rig is rebuilt per scene and cannot cross a boundary), so
      // it needs to be visible and editable, not implicit.
      if (i === state.currentComponentIndex) {
        html += '<div class="insp-choreo">'
          + choreoSelect('enter', 'Enters', eff(c.enter), i)
          + choreoSelect('exit', 'Exits', eff(c.exit), i)
          + '</div>';
      }
    });
    host.innerHTML = html || '<div class="empty-state">No components</div>';
    host.querySelectorAll('.insp-node').forEach(function(node) {
      var ci = parseInt(node.dataset.ci, 10);
      node.addEventListener('click', function() {
        state.currentComponentIndex = ci;
        renderInspector();
        renderProps();
      });
      node.addEventListener('mouseenter', function() { outlineComp(ci, true); });
      node.addEventListener('mouseleave', function() { outlineComp(ci, false); });
    });
    host.querySelectorAll('.ch-sel').forEach(function(sel) {
      sel.addEventListener('change', function() {
        var comp = (scene.components || [])[parseInt(sel.dataset.ci, 10)];
        if (!comp) return;
        var which = sel.dataset.ch;
        var effect = sel.value;
        // Keep whatever timing the timeline drag already set; only the effect
        // is being chosen here. Clearing removes the animation entirely rather
        // than leaving an effect-less object behind.
        var next = null;
        if (effect) {
          var prev = comp[which] || {};
          next = { effect: effect };
          if (typeof prev.at === 'number') next.at = prev.at;
          if (typeof prev.duration === 'number') next.duration = prev.duration;
          if (effect === 'morph' && typeof prev.from === 'string') next.from = prev.from;
        }
        if (next) comp[which] = next; else delete comp[which];
        var body = {}; body[which] = next;
        var p = state.currentProject;
        api('PATCH', '/projects/' + state.tenantId + '/' + p.project_id
          + '/scenes/' + scene.id + '/components/' + comp.id, body)
          .then(function() { refreshCompositeQuiet(); renderInspector(); })
          .catch(function() {});
      });
    });
    renderProps();
  }
  function outlineComp(ci, on) {
    try {
      var scene = state.currentProject.scenes[state.currentSceneIndex];
      var comp = scene.components[ci];
      if (!comp) return;
      var doc = els.previewIframe.contentDocument;
      var el = doc.querySelector('[data-cid="' + scene.id + '__' + comp.id + '"]')
        || doc.querySelector('[data-cid="' + comp.id + '"]');
      if (el) el.style.outline = on ? '2px solid var(--accent-blue)' : '';
    } catch (e) {}
  }
  (function wireInspector() {
    var btn = document.getElementById('inspect-btn');
    var panel = document.getElementById('inspector');
    var close = document.getElementById('insp-close');
    if (btn && panel) btn.addEventListener('click', function() {
      panel.classList.toggle('open');
      if (panel.classList.contains('open')) renderInspector();
    });
    if (close && panel) close.addEventListener('click', function() { panel.classList.remove('open'); });
  })();

  // ── Delete project (header trash, one-by-one library triage) ──
  // Deletes the OPEN project after an explicit confirm that names it and
  // spells out what goes with it. On success the page reloads with no
  // ?project param, so every bit of per-project state resets honestly.
  (function wireProjectDelete() {
    var btn = document.getElementById('project-delete-btn');
    if (!btn) return;
    btn.addEventListener('click', function() {
      var p = state.currentProject;
      if (!p) return;
      var name = p.name || p.project_id;
      var sceneCount = (p.scenes || []).length || ((p.storyboard && p.storyboard.scenes) || []).length;
      if (!window.confirm('Delete project "' + name + '"?\\n\\nThis removes its ' + sceneCount +
          ' scene(s), assets, and any rendered MP4 from the server. It cannot be undone.')) return;
      btn.disabled = true;
      api('DELETE', '/projects/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(p.project_id), null)
        .then(function(r) {
          if (!r || r.ok === false) {
            btn.disabled = false;
            studioStatus('Delete failed: ' + ((r && r.error) || 'unknown'), 'err');
            return;
          }
          // The film you were editing is gone, so there is nothing for Studio
          // to show: go HOME, to the shelf, where the next one is.
          window.location.href = homeHref();
        })
        .catch(function(e) {
          btn.disabled = false;
          studioStatus('Delete failed: ' + e.message, 'err');
        });
    });
  })();

  // ── Render & download (the film must be reachable from Studio -- no SSH) ──
  // States: idle -> rendering (poll /job every 5s, editing locked) -> done
  // (Download MP4 with a stale dot if the project changed since) / failed.
  var render = { job: null, timer: null, status: null };
  function renderEls() {
    return {
      wrap: document.getElementById('render-wrap'),
      btn: document.getElementById('render-btn'),
      menuBtn: document.getElementById('render-menu-btn'),
      menu: document.getElementById('render-menu'),
      dl: document.getElementById('download-btn'),
      share: document.getElementById('share-btn'),
      exportX: document.getElementById('export-x-btn'),
      rr: document.getElementById('rerender-btn')
    };
  }
  function renderLock(on) { document.body.classList.toggle('mp-rendering', !!on); }
  function updateRenderUI() {
    var r = renderEls();
    if (!r.wrap) return;
    var p = state.currentProject;
    // A storyboard draft has nothing to render -- no scenes exist yet. The
    // draft footer's Build scenes is that state's only forward action.
    var draft = p && !(p.scenes && p.scenes.length) &&
      p.storyboard && p.storyboard.scenes && p.storyboard.scenes.length;
    r.wrap.style.display = (p && !draft) ? 'inline-flex' : 'none';
    if (!p || draft) return;
    if (render.job) {
      var pct = render.job.percent;
      r.btn.style.display = '';
      r.btn.className = 'btn btn-primary rendering';
      r.btn.textContent = '⏳ Rendering…' + (pct > 0 ? ' ' + Math.round(pct) + '%' : '');
      r.menuBtn.style.display = 'none';
      r.dl.style.display = 'none';
      r.rr.style.display = 'none';
      if (r.share) r.share.style.display = 'none';
      if (r.exportX) r.exportX.style.display = 'none';
      return;
    }
    var rs = render.status;
    if (rs && rs.rendered) {
      r.btn.style.display = 'none';
      r.menuBtn.style.display = 'none';
      r.dl.style.display = '';
      r.dl.className = 'btn btn-primary' + (rs.stale ? ' stale' : '');
      r.dl.href = rs.output_url;
      // NB: explicit character classes -- backslash classes (\w, \s) get
      // eaten by the outer template literal and mangle the regex.
      var fname = ((p.name || p.project_id) + '').replace(/[^A-Za-z0-9 _-]/g, '').replace(/ +/g, '-').replace(/^-+|-+$/g, '');
      r.dl.setAttribute('download', (fname || p.project_id) + '.mp4');
      r.dl.title = rs.stale
        ? 'The film changed after this MP4 was rendered — re-render to pick up the latest edits'
        : 'Download the rendered film (' + fmtMB(rs.size_bytes) + ')';
      r.rr.style.display = '';
      if (r.share) r.share.style.display = '';
      if (r.exportX) r.exportX.style.display = '';
    } else {
      r.btn.style.display = '';
      r.btn.className = 'btn btn-primary' + (render.lastFailed ? ' failed' : '');
      r.btn.textContent = render.lastFailed ? '↻ Retry render' : '⬇ Render';
      r.menuBtn.style.display = '';
      r.dl.style.display = 'none';
      r.rr.style.display = 'none';
      if (r.share) r.share.style.display = 'none';
      if (r.exportX) r.exportX.style.display = 'none';
    }
  }
  function fmtMB(bytes) {
    if (!bytes) return '';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }
  function renderStatusRefresh() {
    var p = state.currentProject;
    if (!p || !state.tenantId) return;
    api('/render-status/' + state.tenantId + '/' + p.project_id).then(function(rs) {
      render.status = rs;
      // A render already running (started before a reload, from the phone,
      // or by the agent): pick it up -- progress on the button, editing
      // paused -- instead of offering the last finished MP4 as if done.
      if (rs && rs.active_job && !render.job && state.currentProject === p) {
        render.job = { id: rs.active_job.id, percent: rs.active_job.percent || 0 };
        renderLock(true);
        studioStatus('A render of this film is running — progress is on the Render button.', 'ok');
        render.timer = setTimeout(pollRenderJob, 3000);
      }
      updateRenderUI();
    }).catch(function() { updateRenderUI(); });
  }
  function startRender(quality) {
    var p = state.currentProject;
    if (!p || render.job) return;
    render.lastFailed = false;
    api('POST', '/render/' + state.tenantId + '/' + p.project_id, { quality: quality || 'production' })
      .then(function(resp) {
        render.job = { id: resp.job_id, percent: 0 };
        renderLock(true);
        updateRenderUI();
        studioStatus('Render started (' + (resp.quality || 'production') + ') — the Download button appears here when it finishes.', 'ok');
        render.timer = setTimeout(pollRenderJob, 4000);
      })
      .catch(function(e) {
        studioStatus('Could not start the render: ' + e.message, 'err');
      });
  }
  function pollRenderJob() {
    if (!render.job) return;
    api('/job/' + state.tenantId + '/' + render.job.id).then(function(job) {
      if (!render.job) return;
      if (job.status === 'completed') { finishRender(true); return; }
      if (job.status === 'failed') { finishRender(false, job.error); return; }
      render.job.percent = (job.progress && job.progress.percent) || 0;
      updateRenderUI();
      render.timer = setTimeout(pollRenderJob, 5000);
    }).catch(function() {
      // Transient poll failure (server restart, network blip): keep trying.
      render.timer = setTimeout(pollRenderJob, 8000);
    });
  }
  function finishRender(ok, err) {
    if (render.timer) { clearTimeout(render.timer); render.timer = null; }
    render.job = null;
    renderLock(false);
    render.lastFailed = !ok;
    if (ok) studioStatus('✓ Render complete — Download MP4 is ready.', 'ok');
    else studioStatus('Render failed: ' + (err || 'unknown error'), 'err');
    renderStatusRefresh();
  }
  (function wireRender() {
    var r = renderEls();
    if (!r.btn) return;
    r.btn.addEventListener('click', function() {
      if (render.job) return; // already rendering
      startRender('production');
    });
    r.rr.addEventListener('click', function() { startRender('production'); });
    r.menuBtn.addEventListener('click', function(ev) {
      ev.stopPropagation();
      var open = r.menu.style.display === 'block';
      if (open) { r.menu.style.display = 'none'; return; }
      var rect = r.menuBtn.getBoundingClientRect();
      r.menu.style.top = (rect.bottom + 4) + 'px';
      r.menu.style.left = Math.max(8, rect.right - 220) + 'px';
      r.menu.style.display = 'block';
    });
    r.menu.querySelectorAll('button').forEach(function(b) {
      b.addEventListener('click', function() {
        r.menu.style.display = 'none';
        startRender(b.getAttribute('data-quality') || 'production');
      });
    });
    document.addEventListener('click', function() { r.menu.style.display = 'none'; });

    // ── Share: a link anyone can watch (core/shares.ts). Each link is a
    // snapshot of the render it was made from; turning it off kills it. ──
    var sp = document.getElementById('share-pop');
    function spEl(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
    function spCopy(url, btn) {
      var done = function() { btn.textContent = 'Copied'; setTimeout(function() { btn.textContent = 'Copy'; }, 1500); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function() { window.prompt('Copy this link', url); });
      else window.prompt('Copy this link', url);
    }
    function spRender(shares, busy) {
      var p = state.currentProject; var rs = render.status || {};
      sp.innerHTML = '';
      sp.appendChild(spEl('h4', '', 'Share this film'));
      sp.appendChild(spEl('p', 'sp-note' + (rs.stale ? ' stale' : ''), rs.stale
        ? 'The film changed after the last render. A new link shares that last render -- re-render first to include your latest edits.'
        : 'Anyone with the link can watch it, full quality, on any device. A link keeps the render it was made from.'));
      var create = spEl('button', 'sp-create', busy ? 'Creating link…' : 'Create a link');
      create.disabled = !!busy;
      create.addEventListener('click', function(ev) {
        ev.stopPropagation();
        spRender(shares, true);
        api('POST', '/share/' + state.tenantId + '/' + p.project_id, { title: p.name || '' }).then(function(sh) {
          var next = [sh].concat(shares || []);
          spRender(next);
          var btn = sp.querySelector('.sp-row button');
          if (btn) spCopy(sh.url, btn);
          studioStatus('Share link copied: ' + sh.url, 'ok');
        }).catch(function(e) { spRender(shares); studioStatus('Could not create a link: ' + (e && e.message || e), 'err'); });
      });
      sp.appendChild(create);
      (shares || []).forEach(function(sh) {
        var row = spEl('div', 'sp-row');
        var input = spEl('input'); input.readOnly = true; input.value = sh.url;
        input.addEventListener('click', function(ev) { ev.stopPropagation(); input.select(); });
        var copy = spEl('button', '', 'Copy');
        copy.addEventListener('click', function(ev) { ev.stopPropagation(); spCopy(sh.url, copy); });
        var off = spEl('button', '', 'Turn off');
        off.title = 'The link stops working';
        off.addEventListener('click', function(ev) {
          ev.stopPropagation();
          api('DELETE', '/share/' + state.tenantId + '/' + p.project_id + '/' + sh.token).then(function() {
            spRender((shares || []).filter(function(x) { return x.token !== sh.token; }));
          }).catch(function(e) { studioStatus('Could not turn the link off: ' + (e && e.message || e), 'err'); });
        });
        row.appendChild(input); row.appendChild(copy); row.appendChild(off);
        sp.appendChild(row);
        var when = new Date(sh.rendered_at || sh.created_at);
        sp.appendChild(spEl('div', 'sp-meta', 'Render of ' + when.toLocaleString() + (sh.duration ? ' · ' + Math.round(sh.duration) + 's' : '')));
      });
    }
    // For X: the finished render resized to fit X's cap (core/render-export.ts).
    // The server refuses a stale render or one mid-render with the reason.
    if (r.exportX) r.exportX.addEventListener('click', function() {
      var p = state.currentProject;
      if (!p || r.exportX.disabled) return;
      r.exportX.disabled = true;
      var label = r.exportX.innerHTML;
      r.exportX.textContent = '⏳ Sizing for X…';
      api('POST', '/render-export/' + state.tenantId + '/' + p.project_id, { target: 'x' })
        .then(function(resp) {
          var a = document.createElement('a');
          a.href = resp.output_url;
          var fname = ((p.name || p.project_id) + '').replace(/[^A-Za-z0-9 _-]/g, '').replace(/ +/g, '-').replace(/^-+|-+$/g, '');
          a.setAttribute('download', (fname || p.project_id) + '-x.mp4');
          document.body.appendChild(a); a.click(); a.remove();
          studioStatus('Sized for X: ' + resp.width + 'x' + resp.height + ', ' + fmtMB(resp.size_bytes) + '.', 'ok');
        })
        .catch(function(e) { studioStatus('Could not size it for X: ' + (e && e.message || e), 'err'); })
        .then(function() { r.exportX.disabled = false; r.exportX.innerHTML = label; });
    });
    if (r.share) r.share.addEventListener('click', function(ev) {
      ev.stopPropagation();
      if (sp.style.display === 'block') { sp.style.display = 'none'; return; }
      var p = state.currentProject; if (!p) return;
      var rect = r.share.getBoundingClientRect();
      sp.style.top = (rect.bottom + 4) + 'px';
      sp.style.left = Math.max(8, Math.min(window.innerWidth - 372, rect.right - 360)) + 'px';
      sp.style.display = 'block';
      spRender([], false);
      api('/share/' + state.tenantId + '/' + p.project_id).then(function(res) { spRender(res.shares || []); }).catch(function() {});
    });
    sp.addEventListener('click', function(ev) { ev.stopPropagation(); });
    document.addEventListener('click', function() { sp.style.display = 'none'; });
  })();

  // ── Storyboard draft view: THE TRUE STORYBOARD, one card at a time ──
  // A storyboard-state project opens as the director's working surface:
  // the rail is a thumbnail strip of photographed frames, the main window
  // is the selected scene's full card, and the footer carries the board's
  // clock, board-level feedback and Build. The golden workflow's
  // iterate-round-and-round loop lives HERE, not only in the MCP.
  var draftBuild = { job: null, timer: null, kind: null };
  var draftSel = 0;
  // 'plan' = the whole film as one table (beat, time, shot, line) -- where a
  // film opens, because it is what two people react to first. 'board' = a
  // scene at a time, with its frame. Same store either way.
  var draftMode = 'plan';
  var draftModeFor = null;
  // ── This scene needs ──
  // A scene's needs (assets[] with status needed/provided) -- the camera
  // take when it has lines, and on a creator-cut film the proof the claim
  // asked for -- live in the scene's OWN card: the draft view before a
  // build, the storyboard editor after (Marc: in the scene details, not a
  // section in the nav). Record opens the booth for that scene (webcam
  // here, phone there); Upload pushes a file through the same routes the
  // phone view uses (upload-asset, then take or provide-asset).
  var NP_LABELS = { camera_video: 'Camera take', screenshot: 'Screenshot', screen_recording: 'Screen recording', stock_footage: 'B-roll', mockup: 'Product mock', illustration: 'Illustration' };
  // THE SOURCES (SPEC-briefs.md): how each kind of need is collected, in
  // the board. Record and Upload have their own paths; find (Pexels) and
  // draw (image generation) open a panel under the row and end in the
  // same write an upload makes (need-source -> provideAsset).
  // ACROSS THE ROOM (SPEC-remote-booth.md): a wide take from 6-10 ft --
  // the phone on a tripod is the camera, this screen the prompter and the
  // remote. It opens the remote booth in its own tab for the scene.
  var NP_SOURCES = { camera_video: ['booth', 'phone', 'room', 'upload', 'recast', 'generate'], screen_recording: ['recorder', 'upload'], screenshot: ['recorder', 'upload'], stock_footage: ['find', 'upload'], illustration: ['draw', 'upload'], mockup: ['draw', 'upload'] };
  var NP_SOURCE_LABELS = { find: 'Find b-roll', draw: 'Draw it', recorder: 'Record with the Recorder', booth: 'Record here', phone: 'On your phone', room: 'Across the room', recast: 'Recast my recording', generate: 'Generate' };
  var npPick = null;
  function sceneNeedsHtml(project, si) {
    var s = ((project.storyboard && project.storyboard.scenes) || [])[si];
    if (!s) return '';
    var rows = [];
    (s.assets || []).forEach(function(a, ai) {
      if (!a || !a.type) return;
      if (a.status !== 'needed' && a.status !== 'provided') return;
      if (a.status === 'needed' && needCoveredByCast((project.scenes || [])[si], a)) return;
      rows.push({ ai: ai, need: a });
    });
    if (!rows.length) return '';
    // A voice-only recording (voice_take) is half the scene's take: the
    // voice is in, the video of the person is still to make from it (Marc,
    // Oct 13: "it shows that i still 'need' the asset ... we're going to
    // generate the ... video once we have the audio").
    var voiced = function(a) { return !!s.voice_take && a.type === 'camera_video' && a.use !== 'clip' && a.status === 'needed'; };
    var open = rows.filter(function(r) { return r.need.status === 'needed'; }).length;
    var h = '<div class="np-block" data-np-block="' + si + '"><div class="np-lead">This scene needs' + (open ? '' : ' · all in') + '</div>';
    rows.forEach(function(r) {
      var a = r.need, have = a.status === 'provided' && a.path, voice = voiced(a);
      var kind = NP_LABELS[a.type] || a.type;
      var what = a.type === 'camera_video' ? (a.use === 'clip' ? 'A live-action clip on this scene' + (a.description && a.description !== 'A live-action clip for this scene (a cameo on camera)' ? ' · ' + escHtml(a.description) : '') : 'A take of the lines') : escHtml(a.description || '');
      var srcs = NP_SOURCES[a.type] || ['upload'];
      var acts = have ? '<button class="np-btn np-view" data-np-src="view" data-np-scene="' + si + '" data-np-asset="' + r.ai + '">View</button>' : '';
      srcs.forEach(function(src) {
        // A cast member performs the scene's TAKE; a cameo clip is footage.
        if ((src === 'recast' || src === 'generate') && a.use === 'clip') return;
        if (src === 'upload') {
          acts += '<button class="np-btn" data-np-scene="' + si + '" data-np-asset="' + r.ai + '" data-np-type="' + escAttr(a.type) + '">' + (have ? 'Replace' : 'Upload') + '</button>';
        } else {
          var lbl = NP_SOURCE_LABELS[src];
          if (have && src === 'find') lbl = 'Find another';
          if (have && src === 'draw') lbl = 'Redraw';
          if ((have || voice) && src === 'booth') lbl = 'Re-record here';
          acts += '<button class="np-btn" data-np-src="' + src + '" data-np-scene="' + si + '" data-np-asset="' + r.ai + '">' + lbl + '</button>';
        }
      });
      h += '<div class="np-row"><div class="np-what">' + what +
        '<small>' + escHtml(a.use === 'clip' ? 'Camera clip' : kind) + (a.use === 'card' ? ' · card' : (a.use === 'split' ? ' · split' : (a.use === 'clip' ? ' · on the scene' : (a.type !== 'camera_video' ? ' · cutaway' : '')))) +
        ' · ' + (have ? '<b class="ok">provided</b>' : voice ? '<b class="ok">voice in</b> · <b>video next</b>' : (a.priority === 'nice_to_have' ? 'optional' : '<b>needed</b>')) + '</small></div>' +
        '<div class="np-act">' + acts + '</div>' +
        '<div class="np-panel" data-np-panel="' + si + '-' + r.ai + '" style="display:none"></div></div>';
    });
    var built = !!(project.scenes && project.scenes.length);
    if (rows.some(function(r) { return voiced(r.need); })) h += '<div class="np-note">Your voice is in for this scene. The video is next: Generate makes the video of you speaking it. Or record the scene on camera instead.</div>';
    if (rows.some(function(r) { return r.need.type !== 'camera_video'; })) h += '<div class="np-note">' + (built ? 'A found, drawn or uploaded file takes its slot in the scene right away.' : 'A found, drawn or uploaded file takes its slot at the build. The film builds without it.') + '</div>';
    return h + '</div>';
  }
  // The provided file, playable: a clip or recording as a <video> with
  // controls (sound on -- a cameo has a line), a still as an <img>. The
  // path is what the need holds; the token rides along for the asset route.
  function npIsVideoPath(pth, type) {
    if (/\\.(mp4|webm|mov|m4v)(\\?|$)/i.test(String(pth || ''))) return true;
    if (/\\.(png|jpe?g|webp|gif|svg)(\\?|$)/i.test(String(pth || ''))) return false;
    return type === 'camera_video' || type === 'screen_recording' || type === 'stock_footage';
  }
  function npViewHtml(need) {
    var pth = String(need.path || '');
    if (!pth) return '<div class="np-empty">Nothing in this slot yet.</div>';
    var src = pth.charAt(0) === '/' ? withToken(pth) : pth;
    var name = pth.split('/').pop().split('?')[0];
    var isVid = npIsVideoPath(pth, need.type);
    var media = isVid
      ? '<video class="np-view-el" src="' + escAttr(src) + '" controls playsinline preload="metadata"></video>'
      : '<img class="np-view-el" src="' + escAttr(src) + '" alt="">';
    return '<div class="np-view">' + media +
      '<div class="np-view-meta"><span>' + escHtml(name) + (need.use === 'clip' ? ' · a live-action clip on this scene' : '') + '</span>' +
      '<button class="np-btn np-view-close">Close</button></div></div>';
  }
  function npProjectTall(project) {
    var f = String((project.treatment && project.treatment.frame) || '16x9');
    return f === '9x16' || f === '4x5';
  }
  function npProvide(project, si, ai, body, busyEl, doneMsg) {
    if (busyEl) busyEl.classList.add('busy');
    studioStatus(body.source === 'draw' ? 'Drawing… (about half a minute)' : 'Fetching the clip…', 'ok');
    return api('POST', '/need-source/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(project.project_id), Object.assign({ scene_index: si, asset_index: ai }, body))
      .then(function(r) { studioStatus(doneMsg + npRecastNote(r), 'ok'); studioModalClose(); loadProject(project.project_id); })
      .catch(function(e) { if (busyEl) busyEl.classList.remove('busy'); studioStatus(e.message || String(e), 'err'); });
  }
  // What happened to the film: in a built scene the file is in its slot now
  // (the composite re-assembles from the record); on a board, the build casts it.
  function npRecastNote(r) {
    var rc = r && r.recast;
    if (rc && rc.changed) return ' — in the scene now (' + rc.how + ').';
    if (rc) return ' — the scene has no slot for it yet; rebuild the scene to cast it.';
    return ' — the build casts it.';
  }
  // launch: a click on the source's button (not the dialog opening on it)
  // -- the recorder takes the whole window only when asked.
  function npOpenPanel(project, root, src, si, ai, launch) {
    var panel = (root || document).querySelector('[data-np-panel="' + si + '-' + ai + '"]');
    if (!panel) return;
    // A second click on the source already open is not "close it": the
    // picker opens the booth on its own, so the first "Record here" a
    // person pressed toggled the booth AWAY and the button read as dead
    // (Marc, on the speaker lane). Keep it, bring it into view.
    if (panel.style.display !== 'none' && panel.dataset.src === src) {
      if (src === 'view') { panel.style.display = 'none'; panel.dataset.src = ''; panel.innerHTML = ''; return; }
      if (src === 'booth' && launch) openTakeStudio(project, si);
      try { panel.scrollIntoView({ block: 'nearest' }); } catch (e0) {} return;
    }
    panel.dataset.src = src; panel.style.display = ''; panel.innerHTML = '';
    var scene = ((project.storyboard && project.storyboard.scenes) || [])[si] || {};
    var need = (scene.assets || [])[ai] || {};
    if (src === 'view') {
      // WHAT IS IN THE SLOT (Marc: "I kind of wanted to watch the videos
      // that have been generated and I couldn't inside the storyboard"):
      // the provided file itself, playable, right under its row. A second
      // click on View folds it away.
      panel.innerHTML = npViewHtml(need);
      var vClose = panel.querySelector('.np-view-close');
      if (vClose) vClose.addEventListener('click', function() { panel.style.display = 'none'; panel.dataset.src = ''; panel.innerHTML = ''; });
      return;
    }
    if (src === 'recast' || src === 'generate') { perfPanel(project, panel, src, si); return; }
    if (src === 'booth') {
      // RECORD HERE: the take page over the whole window, on this scene
      // (openTakeStudio). The panel keeps the way back in.
      panel.innerHTML = '<div class="np-act" style="justify-content:flex-start"><button class="np-btn np-booth-open">Open the recorder</button>' +
        '<span class="np-hint">Your camera and mic (or your voice only), the scene\u2019s lines as a rolling prompter, the full window. Move between scenes inside it; each take lands in its scene. <a href="' + escAttr(withToken('/take?tenant=' + encodeURIComponent(state.tenantId) + '&project=' + encodeURIComponent(project.project_id) + '&scene=' + si)) + '" target="_blank">Open it in its own tab</a> if you prefer.</span></div>';
      panel.querySelector('.np-booth-open').addEventListener('click', function() { openTakeStudio(project, si); });
      if (launch) openTakeStudio(project, si);
      return;
    }
    if (src === 'phone') {
      // ON YOUR PHONE: the same take link as a code, drawn on this server.
      var qrUrl = withToken('/api/take-qr/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(project.project_id) + '?scene=' + si);
      panel.innerHTML = '<div class="np-phone"><img src="' + escAttr(qrUrl) + '" alt="Scan to record scene ' + (si + 1) + ' on your phone" width="220" height="220">' +
        '<div class="np-hint">Scan with your phone\u2019s camera. It opens the recorder for <b>scene ' + (si + 1) + '</b>, lines on screen; stop, and the take lands here. The code carries your sign-in, so don\u2019t share it.</div></div>';
      return;
    }
    if (src === 'room') {
      // ACROSS THE ROOM: the remote booth for this scene, in THIS tab (it
      // takes the whole screen: the prompter is read from 8-10 ft), and
      // its "← Studio" comes back here. The phone pairs once and follows
      // the booth between films: the pairing lives in localStorage.
      var roomUrl = withToken('/remote-booth?tenant=' + encodeURIComponent(state.tenantId) + '&project=' + encodeURIComponent(project.project_id) + '&scene=' + si);
      panel.innerHTML = '<div class="np-hint">Opening the remote booth for <b>scene ' + (si + 1) + '</b>\u2026 <a href="' + escAttr(roomUrl) + '">Open it</a> if nothing happens.</div>';
      window.location.href = roomUrl;
      return;
    }
    if (src === 'recorder') {
      // THE ARMED NEED: clicking "Record with the Recorder" points the
      // extension at this slot. Open it on the page to record; stop, and
      // the file lands here (live-sync reloads the film). The BUTTON
      // answers too (Marc: "you hit it and nothing happens, when in fact
      // it worked"): arming, then armed with a pulse; the panel keeps a
      // live "waiting" mark until the recording lands.
      var kindR = NP_KIND[need.type] || need.type;
      var armBtn = (root || document).querySelector('button[data-np-src="recorder"][data-np-scene="' + si + '"][data-np-asset="' + ai + '"]');
      if (armBtn) { armBtn.disabled = true; armBtn.classList.remove('armed'); armBtn.textContent = 'Arming\u2026'; }
      panel.innerHTML = '<div class="np-hint">Pointing the Recorder at this ' + escHtml(kindR) + '\u2026</div>';
      api('POST', '/arm-need/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(project.project_id), { scene_index: si, asset_index: ai })
        .then(function() {
          if (armBtn) { armBtn.disabled = false; armBtn.textContent = '\u2713 Recorder armed'; armBtn.classList.remove('armed'); void armBtn.offsetWidth; armBtn.classList.add('armed'); }
          panel.innerHTML = '<div class="np-hint"><span class="np-armed"><i></i>Armed \u00b7 waiting for the recording</span> Open the <b>Quotient Recorder</b> on the page you want to record \u2014 it opens on <b>' + escHtml(project.name || project.project_id) + ' \u00b7 Scene ' + (si + 1) + '</b>. Record, stop, and the ' + escHtml(kindR) + ' lands here on its own.' +
            ' <span class="np-empty" style="display:inline">Don\u2019t have it? <a href="/extension.zip">Get the extension</a>.</span></div>';
          studioStatus('Recorder armed for scene ' + (si + 1) + ' \u2014 record on the page; the ' + kindR + ' lands here.', 'ok');
        })
        .catch(function(e) {
          if (armBtn) { armBtn.disabled = false; armBtn.textContent = NP_SOURCE_LABELS.recorder; }
          panel.innerHTML = '<div class="np-hint">Open the <b>Quotient Recorder</b> on the page to record, choose <b>' + escHtml(project.name || project.project_id) + '</b> under Save to and <b>Scene ' + (si + 1) + '</b> under For, then Record. (' + escHtml(e.message || String(e)) + ')</div>';
          studioStatus('Could not arm the Recorder: ' + (e.message || String(e)), 'err');
        });
      return;
    }
    if (src === 'draw') {
      panel.innerHTML = '<textarea class="np-draw-prompt" placeholder="What to draw">' + escHtml(need.description || '') + '</textarea>' +
        '<div class="np-act" style="justify-content:flex-start"><button class="np-btn np-draw-go">' + (need.status === 'provided' ? 'Redraw' : 'Draw') + '</button><span class="np-hint">One object, flat art, no words — the build’s own look.</span></div>';
      panel.querySelector('.np-draw-go').addEventListener('click', function() {
        var prompt = panel.querySelector('.np-draw-prompt').value.trim();
        npProvide(project, si, ai, { source: 'draw', prompt: prompt || undefined }, panel, 'Drawn for scene ' + (si + 1));
      });
      return;
    }
    // find: search Pexels, pick one.
    var tall = npProjectTall(project);
    panel.innerHTML = '<div class="np-search"><input class="np-q" type="text" placeholder="Search b-roll" value="' + escAttr(need.description || '') + '"><button class="np-btn np-go">Search</button></div><div class="np-grid"></div>';
    var grid = panel.querySelector('.np-grid');
    function search() {
      var q = panel.querySelector('.np-q').value.trim(); if (!q) return;
      grid.innerHTML = '<div class="np-empty">Searching…</div>';
      api('/stock-search/' + encodeURIComponent(state.tenantId) + '?q=' + encodeURIComponent(q) + '&orientation=' + (tall ? 'portrait' : 'landscape'))
        .then(function(r) {
          var hits = (r && r.results) || [];
          grid.innerHTML = hits.length ? '' : '<div class="np-empty">Nothing found. Try other words.</div>';
          hits.forEach(function(c) {
            var d = document.createElement('div'); d.className = 'np-cand' + (tall ? ' tall' : ''); d.title = 'Use this clip';
            d.innerHTML = '<img src="' + escAttr(c.image || '') + '" alt=""><small>' + Math.round(c.duration || 0) + 's</small>';
            if (c.preview) {
              d.addEventListener('mouseenter', function() {
                if (d.querySelector('video')) return;
                var v = document.createElement('video'); v.src = c.preview; v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true;
                d.insertBefore(v, d.firstChild); v.play().catch(function() {});
              });
              d.addEventListener('mouseleave', function() { var v = d.querySelector('video'); if (v) v.remove(); });
            }
            d.addEventListener('click', function() { npProvide(project, si, ai, { source: 'find', pick_id: c.id }, panel, 'B-roll picked for scene ' + (si + 1)); });
            grid.appendChild(d);
          });
        })
        .catch(function(e) { grid.innerHTML = '<div class="np-empty">' + escHtml(e.message || String(e)) + '</div>'; });
    }
    panel.querySelector('.np-go').addEventListener('click', search);
    panel.querySelector('.np-q').addEventListener('keydown', function(e) { if (e.key === 'Enter') { e.preventDefault(); search(); } });
    search();
  }
  function bindSceneNeeds(project, root) {
    (root || document).querySelectorAll('button[data-np-scene]').forEach(function(btn) {
      if (btn.dataset.npBound) return; btn.dataset.npBound = '1';
      btn.addEventListener('click', function() {
        var si = parseInt(btn.dataset.npScene, 10), ai = parseInt(btn.dataset.npAsset, 10);
        if (btn.dataset.npSrc) { npOpenPanel(project, root, btn.dataset.npSrc, si, ai, true); return; }
        npPick = { scene: si, asset: ai, type: btn.dataset.npType, project: project.project_id };
        var f = document.getElementById('np-file');
        f.accept = npPick.type === 'camera_video' ? 'video/*' : 'image/*,video/*';
        f.value = ''; f.click();
      });
    });
  }
  // ── THE MUSIC CHOICE (SPEC-briefs.md, the sources) ──
  // The film's bed is a need like any other: pick it from your own tracks,
  // the library or Jamendo (a search), upload one, or ship without. The
  // pick writes the bed so the player carries it now and the build keeps
  // it (and cuts against it). Lives in the dialog: film-level, any state.
  var muAudio = null;
  function muFmt(sec) { sec = Math.round(Number(sec) || 0); return sec ? Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0') : ''; }
  function muStop() { if (muAudio) { try { muAudio.pause(); } catch (e) {} muAudio = null; } document.querySelectorAll('.mu-play').forEach(function(b) { b.textContent = '\u25b6'; }); }
  function muChoiceLine(r) {
    var c = r.choice || { source: 'auto' };
    if (c.source === 'none') return { what: 'No music', how: 'the film ships without a bed' };
    if (c.source === 'auto' || !c.source) return { what: r.bed ? 'Picked by the build' : 'The build picks a track', how: 'by the storyboard\u2019s mood: ' + escHtml(r.mood || 'corporate') + (r.bed ? ' \u00b7 ' + escHtml((r.bed.source || '').split('/').pop()) : '') };
    var src = { 'brand-kit': 'your brand kit', stock: 'the library', jamendo: 'Jamendo', upload: 'uploaded' }[c.source] || c.source;
    return { what: escHtml(c.title || (c.path || '').split('/').pop() || 'Chosen track') + (c.artist ? ' <small style="display:inline">\u00b7 ' + escHtml(c.artist) + '</small>' : ''), how: 'chosen \u00b7 ' + src + (c.duration ? ' \u00b7 ' + muFmt(c.duration) : '') + ' \u00b7 the build keeps it' };
  }
  function musicLaneTitle() {
    var p = state.currentProject, c = (p && p.music) || { source: 'auto' };
    var bed = (((p && p.audio) || {}).tracks || []).filter(function(t) { return t.type === 'music'; })[0];
    var what = c.source === 'none' ? 'no music' : (c.source && c.source !== 'auto' ? (c.title || (c.path || '').split('/').pop()) : (bed ? 'picked by the build: ' + (bed.source || '').split('/').pop() : 'the build picks a track'));
    return 'MUSIC \u2014 ' + what + '. Click to change it.';
  }
  // THE VOICE'S LEVEL (speaker_track.volume, what the render mixes the
  // speaker at): heard at once while dragging, saved on release.
  function openVoiceCard(project) {
    var st = project.speaker_track;
    if (!st) {
      // A voice-only film: its lines' level, and a way into each line.
      if (!voiceLines(project).length) { studioStatus('This film has no voice to set.', 'err'); return; }
      var lv = Math.round(voiceLinesLevel(project) * 100);
      studioModalOpen('<h3 class="sm-title">Voice</h3><p class="sm-desc">How loud the voice lines sit in the film. The render uses the same level. Click a scene\u2019s line on the speaker lane to change its pace, re-read it or record it yourself.</p>' +
        '<div class="mu-level"><label><b>Voice level</b><input type="range" id="vo-vol" min="0" max="100" step="1" value="' + lv + '"><span id="vo-vol-n">' + lv + '%</span></label></div>' +
        '<div class="sm-actions"><button class="sm-btn" id="vo-close">Close</button></div>');
      document.getElementById('vo-close').addEventListener('click', function() { studioModalClose(); });
      var el0 = document.getElementById('vo-vol'), n0 = document.getElementById('vo-vol-n');
      el0.addEventListener('input', function() { n0.textContent = el0.value + '%'; voiceLinesApplyLevel(parseInt(el0.value, 10) / 100); });
      el0.addEventListener('change', function() { voiceLinesSaveLevel(project, parseInt(el0.value, 10) / 100); });
      return;
    }
    var v = Math.round((typeof st.volume === 'number' ? st.volume : 1) * 100);
    studioModalOpen('<h3 class="sm-title">Voice</h3><p class="sm-desc">How loud the speaker sits in the film. The render uses the same level.</p>' +
      '<div class="mu-level"><label><b>Voice level</b><input type="range" id="vo-vol" min="0" max="100" step="1" value="' + v + '"><span id="vo-vol-n">' + v + '%</span></label></div>' +
      '<div class="sm-actions"><button class="sm-btn" id="vo-close">Close</button></div>');
    document.getElementById('vo-close').addEventListener('click', function() { studioModalClose(); });
    var el = document.getElementById('vo-vol'), n = document.getElementById('vo-vol-n');
    el.addEventListener('input', function() {
      n.textContent = el.value + '%';
      if (state.currentProject && state.currentProject.speaker_track) state.currentProject.speaker_track.volume = parseInt(el.value, 10) / 100;
      [els.speakerBg, els.speakerBg2].forEach(function(x) { if (x) { try { x.volume = speakerVoiceLevel(); } catch (eV) {} } });
    });
    el.addEventListener('change', function() {
      api('POST', '/speaker-level/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(project.project_id), { volume: parseInt(el.value, 10) / 100 })
        .then(function() { studioStatus('Voice level: ' + el.value + '%.', 'ok'); })
        .catch(function(e) { studioStatus(e.message || String(e), 'err'); });
    });
  }
  function openMusicCard(project) {
    muStop();
    studioModalOpen('<h3 class="sm-title">Music</h3><p class="sm-desc">The film\u2019s bed. Pick one of your tracks, one from the library, search Jamendo, or upload. The player carries it right away; the build keeps it and cuts to its bars.</p><div id="mu-body"><div class="np-empty">Loading\u2026</div></div><div class="sm-actions"><button class="sm-btn" id="mu-close">Close</button></div>');
    document.getElementById('mu-close').addEventListener('click', function() { muStop(); studioModalClose(); });
    muLoad(project, '');
  }
  function muSet(project, body, row, doneMsg) {
    if (row) row.classList.add('busy');
    muStop();
    return api('POST', '/music/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(project.project_id), body)
      .then(function(r) {
        studioStatus(doneMsg, 'ok');
        // The choice is on the record now: the card re-reads it from the
        // server, and the player picks the new bed up on the project reload.
        muLoad(project, '');
        loadProject(project.project_id);
      })
      .catch(function(e) { if (row) row.classList.remove('busy'); studioStatus(e.message || String(e), 'err'); });
  }
  // THE BED'S LEVEL (audio/music-level.ts): how loud the music sits, and how
  // far it dips under a voiceover. Heard at once while dragging; saved on
  // release. A speaker film's voice is the speaker track, which ducking does
  // not hear, so there the card says so instead of offering a dead dial.
  function muLevelHtml(lv) {
    if (!lv || lv.volume == null) return '';
    var v = Math.round(lv.volume * 100);
    var d = Math.round((lv.ducked_volume != null ? lv.ducked_volume : 0.12) * 100);
    var h = '<div class="mu-level"><label><b>Music level</b><input type="range" id="mu-vol" min="0" max="100" step="1" value="' + v + '"><span id="mu-vol-n">' + v + '%</span></label>';
    if (lv.ducks) h += '<label><b>Under the voice</b><input type="range" id="mu-duck" min="0" max="100" step="1" value="' + d + '"><span id="mu-duck-n">' + d + '%</span></label><small>While the voiceover plays, the music drops to this share of its level.</small>';
    else if (lv.speaker) h += '<small>Your voice is the speaker track, so the music plays at this level under the whole film. It does not dip.</small>';
    else h += '<small>No voiceover to dip under: the music plays at this level throughout.</small>';
    return h + '</div>';
  }
  function muApplyLevel(volume, ducked) {
    var a = (state.currentProject && state.currentProject.audio) || {};
    if (volume != null) {
      (a.tracks || []).forEach(function(t) { if (t.type === 'music') t.volume = volume; });
      state.audioElements.forEach(function(audio) {
        if (audio._trackType !== 'music') return;
        audio._baseVolume = volume;
        // The ducking loop re-reads the level every tick; set it here only when it isn't running.
        if (!state.audioDuckingInterval) audio.volume = effVolume(audio);
      });
    }
    if (ducked != null && a.ducking) a.ducking.ducked_volume = ducked;
  }
  function muLevelWire(project) {
    [['mu-vol', 'volume'], ['mu-duck', 'ducked_volume']].forEach(function(k) {
      var el = document.getElementById(k[0]); if (!el) return;
      var n = document.getElementById(k[0] + '-n');
      el.addEventListener('input', function() {
        var x = parseInt(el.value, 10) / 100;
        if (n) n.textContent = el.value + '%';
        if (k[1] === 'volume') muApplyLevel(x, null); else muApplyLevel(null, x);
      });
      el.addEventListener('change', function() {
        var body = {}; body[k[1]] = parseInt(el.value, 10) / 100;
        api('POST', '/music-level/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(project.project_id), body)
          .then(function() { studioStatus(k[1] === 'volume' ? 'Music level: ' + el.value + '%.' : 'Under the voice: ' + el.value + '% of the music level.', 'ok'); })
          .catch(function(e) { studioStatus(e.message || String(e), 'err'); });
      });
    });
  }
  function muLoad(project, q) {
    var body = document.getElementById('mu-body'); if (!body) return;
    api('/music-options/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(project.project_id) + (q ? '?q=' + encodeURIComponent(q) : ''))
      .then(function(r) {
        if (!document.getElementById('mu-body')) return;
        var line = muChoiceLine(r);
        var h = '<div class="mu-now"><div class="mu-what">' + line.what + '<small>' + line.how + '</small></div>' +
          '<div class="np-act"><button class="np-btn" id="mu-upload">Upload</button>' +
          ((r.choice || {}).source !== 'none' ? '<button class="np-btn" id="mu-none">No music</button>' : '') +
          ((r.choice || {}).source && (r.choice || {}).source !== 'auto' ? '<button class="np-btn" id="mu-auto">Let the build pick</button>' : '') + '</div></div>';
        h += muLevelHtml(r.level);
        h += '<div class="mu-search"><input id="mu-q" type="text" placeholder="Search Jamendo by mood or words (' + escAttr(r.mood || 'corporate') + ')" value="' + escAttr(q || '') + '"><button class="np-btn" id="mu-go">Search</button></div>';
        h += '<div class="mu-list">';
        var groups = [['Your tracks', r.brand || []], ['Library', r.stock || []], ['Jamendo' + (r.jamendo_configured ? '' : ' (not configured on this server)'), r.jamendo || []]];
        groups.forEach(function(g) {
          if (!g[1].length && g[0] !== 'Jamendo') return;
          h += '<div class="mu-group">' + escHtml(g[0]) + '</div>';
          if (!g[1].length) h += '<div class="np-empty">Nothing here yet.</div>';
          g[1].forEach(function(t, i) {
            h += '<div class="mu-row" data-mu="' + escAttr(t.source) + '|' + i + '"><button class="np-btn mu-play" title="Preview" data-src="' + escAttr(t.preview_url || '') + '">\u25b6</button>' +
              '<div class="mu-t">' + escHtml(t.title) + '<small>' + escHtml(t.artist || '') + (t.duration ? ' \u00b7 ' + muFmt(t.duration) : '') + ((t.moods || []).length ? ' \u00b7 ' + escHtml(t.moods.slice(0, 3).join(', ')) : '') + '</small></div>' +
              '<button class="np-btn mu-use">Use</button></div>';
          });
        });
        h += '</div>';
        body.innerHTML = h;
        var all = { 'brand-kit': r.brand || [], stock: r.stock || [], jamendo: r.jamendo || [] };
        body.querySelectorAll('.mu-row').forEach(function(row) {
          var k = row.dataset.mu.split('|'); var t = (all[k[0]] || [])[parseInt(k[1], 10)]; if (!t) return;
          row.querySelector('.mu-play').addEventListener('click', function() {
            var b = this;
            if (muAudio && muAudio.dataset.src === b.dataset.src) { muStop(); return; }
            muStop();
            if (!b.dataset.src) return;
            muAudio = new Audio(withToken(b.dataset.src)); muAudio.dataset.src = b.dataset.src; muAudio.volume = 0.6;
            muAudio.play().catch(function() {}); b.textContent = '\u25a0';
          });
          row.querySelector('.mu-use').addEventListener('click', function() {
            muSet(project, { source: t.source, id: t.id, title: t.title, artist: t.artist, license: t.license, duration: t.duration, download_url: t.download_url }, row, 'Music: \u201c' + t.title + '\u201d is the bed now.');
          });
        });
        var none = document.getElementById('mu-none'); if (none) none.addEventListener('click', function() { muSet(project, { source: 'none' }, null, 'Music: the film ships without a bed.'); });
        var auto = document.getElementById('mu-auto'); if (auto) auto.addEventListener('click', function() { muSet(project, { source: 'auto' }, null, 'Music: the build picks by mood again.'); });
        document.getElementById('mu-upload').addEventListener('click', function() {
          npPick = { scene: -1, asset: -1, type: 'music', project: project.project_id };
          var f = document.getElementById('np-file'); f.accept = 'audio/*'; f.value = ''; f.click();
        });
        muLevelWire(project);
        function go() { muStop(); muLoad(project, document.getElementById('mu-q').value.trim()); }
        document.getElementById('mu-go').addEventListener('click', go);
        document.getElementById('mu-q').addEventListener('keydown', function(e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
      })
      .catch(function(e) { body.innerHTML = '<div class="np-empty">' + escHtml(e.message || String(e)) + '</div>'; });
  }
  // THE SAMPLE LIBRARY (core/sample-work.ts): browse the house set by area,
  // put one piece into the scene at the playhead (an image, framed to its
  // shape) or a moving set of that area (asset-wall: emails and blogs
  // scroll, posts rise in their platform frames, event pieces fly).
  var SA_AREAS = [['', 'All'], ['email', 'Emails'], ['social', 'Social'], ['blog', 'Blogs'], ['event', 'Events'], ['landing', 'Landing pages'], ['slide', 'Slides']];
  var SA_SET = { email: { layout: 'scroll', kinds: ['email'] }, blog: { layout: 'scroll', kinds: ['blog'] }, social: { layout: 'feed' }, event: { layout: 'fly', kinds: ['event'] }, landing: { layout: 'wall', kinds: ['landing'] }, slide: { layout: 'rolodex' } };
  function openSamplesCard(project) {
    studioModalOpen('<h3 class="sm-title">Samples</h3><p class="sm-desc">The Sample library: finished emails, posts, blogs, landing pages and event pieces for made-up brands, shared by every film. Add one piece to this scene at the playhead, or a moving set of its kind.</p><div id="sa-body"><div class="np-empty">Loading\u2026</div></div><div class="sm-actions"><button class="sm-btn" id="sa-close">Close</button></div>');
    document.getElementById('sa-close').addEventListener('click', studioModalClose);
    saLoad(project, '', '');
  }
  function saLoad(project, kind, q) {
    var body = document.getElementById('sa-body'); if (!body) return;
    api('/sample-options/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(project.project_id) + '?kind=' + encodeURIComponent(kind) + '&q=' + encodeURIComponent(q))
      .then(function(r) {
        if (!document.getElementById('sa-body')) return;
        var list = r.samples || [];
        var h = '<div class="sa-chips">' + SA_AREAS.map(function(a) { return '<button class="sa-chip' + (a[0] === kind ? ' on' : '') + '" data-k="' + a[0] + '">' + a[1] + '</button>'; }).join('') + '</div>';
        h += '<div class="mu-search"><input id="sa-q" type="text" placeholder="Search titles (welcome, cart, Kiln, LinkedIn\u2026)" value="' + escAttr(q) + '"><button class="np-btn" id="sa-go">Search</button></div>';
        h += '<div class="sa-grid">';
        if (!list.length) h += '<div class="np-empty">Nothing matches.</div>';
        list.forEach(function(pc, i) {
          var tag = [pc.flow, pc.platform, pc.page].filter(Boolean).join(' \u00b7 ');
          h += '<div class="sa-tile" data-i="' + i + '"><div class="sa-thumb" style="background-image:url(' + escAttr(withToken(pc.src)) + ')"></div>' +
            '<div class="sa-t">' + escHtml(pc.title) + '<small>' + escHtml(pc.kind + (tag ? ' \u00b7 ' + tag : '')) + '</small></div>' +
            '<div class="sa-act"><button class="np-btn sa-add" title="This piece, framed to its shape, at the playhead">Add</button>' +
            (SA_SET[pc.kind] ? '<button class="np-btn sa-set" title="A moving set of this kind, full frame behind the scene">Set</button>' : '') + '</div></div>';
        });
        h += '</div>';
        body.innerHTML = h;
        body.querySelectorAll('.sa-chip').forEach(function(b) { b.addEventListener('click', function() { saLoad(project, b.dataset.k, document.getElementById('sa-q').value.trim()); }); });
        body.querySelectorAll('.sa-tile').forEach(function(tile) {
          var pc = list[parseInt(tile.dataset.i, 10)];
          tile.querySelector('.sa-add').addEventListener('click', function() { saAdd(pc, 'piece', tile); });
          var sb = tile.querySelector('.sa-set'); if (sb) sb.addEventListener('click', function() { saAdd(pc, 'set', tile); });
        });
        function go() { saLoad(project, kind, document.getElementById('sa-q').value.trim()); }
        document.getElementById('sa-go').addEventListener('click', go);
        document.getElementById('sa-q').addEventListener('keydown', function(e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
      })
      .catch(function(e) { body.innerHTML = '<div class="np-empty">' + escHtml(e.message || String(e)) + '</div>'; });
  }
  function saAdd(pc, mode, tile) {
    var si = state.currentSceneIndex, scene = currentSceneEntry(), p = state.currentProject;
    if (!scene || !p) return;
    var cw = (p.canvas && p.canvas.width) || 1920, ch = (p.canvas && p.canvas.height) || 1080;
    var dur = scene.duration_seconds || 5;
    var at = Math.round(Math.max(0, Math.min(dur - 0.5, (state.masterTime || 0) - sceneStartFor(si))) * 10) / 10;
    var comp;
    if (mode === 'set') {
      comp = { id: 'samples_' + Date.now().toString(36), type: 'asset-wall', z_index: 1, position: { x: 0, y: 0, width: '100%', height: '100%' },
        data: Object.assign({ at: at }, SA_SET[pc.kind]) };
    } else {
      // Framed to the piece's own shape: 78% of the frame's height, narrower than 80% of its width.
      var hPx = ch * 0.78, wPx = hPx / (pc.ratio || 1);
      if (wPx > cw * 0.8) { wPx = cw * 0.8; hPx = wPx * (pc.ratio || 1); }
      var wP = Math.round(wPx / cw * 1000) / 10, hP = Math.round(hPx / ch * 1000) / 10;
      comp = { id: 'sample_' + Date.now().toString(36), type: 'image', z_index: 40,
        position: { x: Math.round((100 - wP) / 2 * 10) / 10 + '%', y: Math.round((100 - hP) / 2 * 10) / 10 + '%', width: wP + '%', height: hP + '%' },
        data: { src: pc.src, fit: 'contain', drift: false, at: at } };
    }
    if (tile) tile.classList.add('busy');
    api('POST', '/projects/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(p.project_id) +
        '/scenes/' + encodeURIComponent(scene.id) + '/components', { component: comp })
      .then(function(r) {
        if (tile) tile.classList.remove('busy');
        if (!r || r.ok === false) { studioStatus('Add sample failed: ' + ((r && r.error) || 'unknown'), 'err'); return; }
        if (r.scene) p.scenes[si] = r.scene;
        studioModalClose();
        studioStatus(mode === 'set' ? 'A moving set of ' + pc.kind + ' pieces is behind scene ' + (si + 1) + '. Click it to revise or remove.' : '\u201c' + pc.title + '\u201d added at ' + at.toFixed(1) + 's. Drag or click it to place, revise or remove.', 'ok');
        startCompositePreview(p, { time: state.masterTime, sceneIndex: si });
      })
      .catch(function(e) { if (tile) tile.classList.remove('busy'); studioStatus('Add sample failed: ' + e.message, 'err'); });
  }
  // RECORD HERE (Marc, Oct 13: in the card it was "scroll all over the
  // place, and there's like different scroll areas"): the take page over
  // the whole window -- the scenes across its top, the scene's whole script
  // as the prompter, every control in one bar, the keyboard driving it. It
  // moves between scenes itself; the board reloads behind each take.
  function openTakeStudio(project, si) {
    closeTakeStudio();
    var f = document.createElement('iframe');
    f.className = 'np-booth'; f.id = 'take-studio';
    f.setAttribute('allow', 'camera; microphone; autoplay');
    f.title = 'Record the takes, from scene ' + (si + 1);
    f.src = withToken('/take?tenant=' + encodeURIComponent(state.tenantId) + '&project=' + encodeURIComponent(project.project_id) + '&scene=' + si + '&embed=1');
    // The keys work from the first press: focus goes into the recorder.
    f.addEventListener('load', function() { try { f.contentWindow.focus(); } catch (e) {} });
    document.body.appendChild(f);
  }
  // Unloaded, not hidden: a recorder left in the page keeps the camera on.
  function closeTakeStudio() {
    var f = document.getElementById('take-studio');
    if (f) { try { f.src = 'about:blank'; } catch (e) {} f.remove(); }
  }
  // The recorder says a take is attached: reload the film (the take is the
  // scene's now); with no scene left to record, the picker under it closes.
  window.addEventListener('message', function(ev) {
    if (ev.origin !== window.location.origin || !ev.data || ev.data.type !== 'mp-take-attached') return;
    var p = state.currentProject; if (!p || (ev.data.project && ev.data.project !== p.project_id)) return;
    studioStatus((ev.data.voice ? 'Voice attached' : 'Take attached') + (typeof ev.data.scene_index === 'number' ? ' to scene ' + (ev.data.scene_index + 1) : '') + '.', 'ok');
    // A next scene still to record: the booth stays open on its done
    // screen (Next scene / Done); the film reloads behind it.
    if (!ev.data.next) studioModalClose();
    loadProject(p.project_id);
  });
  // The recorder's ← Board / Done: back to the board.
  window.addEventListener('message', function(ev) {
    if (ev.origin !== window.location.origin || !ev.data || ev.data.type !== 'mp-take-close') return;
    closeTakeStudio();
    studioModalClose();
  });
  (function bindNeedsUpload() {
    var f = document.getElementById('np-file');
    if (!f) return;
    f.addEventListener('change', function() {
      var file = f.files && f.files[0]; if (!file || !npPick) return;
      var pick = npPick; npPick = null;
      var ext = (file.name.split('.').pop() || 'bin').toLowerCase();
      var isTake = pick.type === 'camera_video', isMusic = pick.type === 'music';
      var name = isMusic ? ('music-' + new Date().toISOString().replace(/[:.]/g, '-') + '.' + ext)
        : (isTake ? 'take-' : 'proof-') + new Date().toISOString().replace(/[:.]/g, '-') + '-scene' + (pick.scene + 1) + (isTake ? '' : '-' + (pick.asset + 1)) + '.' + ext;
      var xhr = new XMLHttpRequest();
      xhr.open('POST', withToken('/api/upload-asset/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(pick.project) + '?name=' + encodeURIComponent(name)));
      xhr.setRequestHeader('Content-Type', 'application/octet-stream');
      if (_token) xhr.setRequestHeader('Authorization', 'Bearer ' + _token);
      xhr.upload.onprogress = function(e) { if (e.lengthComputable) studioStatus('Uploading\u2026 ' + Math.round((e.loaded / e.total) * 100) + '%', 'ok'); };
      xhr.onerror = function() { studioStatus('Upload failed (network).', 'err'); };
      xhr.onload = function() {
        var up; try { up = JSON.parse(xhr.responseText); } catch (e) { up = {}; }
        if (xhr.status < 200 || xhr.status >= 300 || !up.url) { studioStatus('Upload failed: ' + (up.error || ('HTTP ' + xhr.status)), 'err'); return; }
        studioStatus('Attaching\u2026', 'ok');
        if (isMusic) {
          muSet({ project_id: pick.project }, { source: 'upload', url: up.url, title: file.name.replace(/\.[^.]+$/, '') }, null, 'Music: \u201c' + file.name + '\u201d is the bed now.');
          return;
        }
        var req = isTake
          ? api('POST', '/take/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(pick.project), { url: up.url, scene_index: pick.scene, capture: 'upload', mime: file.type, look: 'soft' })
          : api('POST', '/provide-asset/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(pick.project), { url: up.url, scene_index: pick.scene, asset_index: pick.asset });
        req.then(function(r) { studioStatus(isTake ? 'Take attached to scene ' + (pick.scene + 1) + '.' : 'File attached to scene ' + (pick.scene + 1) + npRecastNote(r), 'ok'); if (!isTake) studioModalClose(); loadProject(pick.project); })
          .catch(function(e) { studioStatus(e.message || String(e), 'err'); });
      };
      xhr.send(file);
    });
  })();
  function hideDraftView() {
    var dv = document.getElementById('draft-view');
    if (dv) dv.style.display = 'none';
    var df = document.getElementById('draft-footer');
    if (df) df.style.display = 'none';
    var pb = document.getElementById('playback-bar');
    if (pb) pb.style.display = '';
    if (draftBuild.timer) { clearTimeout(draftBuild.timer); draftBuild.timer = null; }
    draftBuild.job = null; draftBuild.kind = null;
  }
  function draftStillUrl(project, i) {
    // Cache-busted on updated_at so a revision's re-photographed cards
    // replace the stale frames the moment the board reloads.
    return '/output/' + encodeURIComponent(project.tenant_id) + '/projects/' +
      encodeURIComponent(project.project_id) + '/storyboard_card_scene_' + (i + 1) + '.png' +
      '?v=' + encodeURIComponent(state.cardsV || project.updated_at || '');
  }
  function draftIsAuthored(s) {
    // Frames exist for authored component scenes AND template (st-*) scenes
    // -- both instantiate deterministically, so both get photographed. Only
    // true codegen scenes wait for the build.
    return (s.components || []).some(function(c) { return c && typeof c === 'object' && c.type && c.data; })
      || !!(s.scene_template && String(s.scene_template.type || '').indexOf('st-') === 0);
  }
  function renderDraftView(project) {
    var pc = document.getElementById('preview-container');
    var dv = document.getElementById('draft-view');
    if (!dv) { dv = document.createElement('div'); dv.id = 'draft-view'; pc.appendChild(dv); }
    els.previewPlaceholder.style.display = 'none';
    var pw = document.getElementById('preview-wrapper');
    if (pw) pw.style.display = 'none';
    var scenes = (project.storyboard || {}).scenes || [];
    if (draftSel >= scenes.length) draftSel = 0;
    // The frame the film ships in drives every still on the page.
    var cv = project.canvas || {};
    var fw = Number(cv.width) || 1920, fh = Number(cv.height) || 1080;
    document.documentElement.style.setProperty('--mp-frame', fw + '/' + fh);
    document.body.classList.toggle('frame-tall', fh > fw);
    renderDraftModes(project);
    if (draftMode === 'plan') {
      renderPlanView(project);
      renderDraftRail(project);
      renderDraftFooter(project);
    } else {
      renderDraftCard(project);
      renderDraftRail(project);
      renderDraftFooter(project);
    }
    dv.style.display = 'block';
    resumeDraftJob(project);
  }

  // WHERE THIS LIVES MATTERS. It was in the content header, above a single
  // scene's card -- a control that silently changed the page's SCOPE while
  // appearing to belong to the scene under it. Board shows one scene; Plan
  // shows the whole film. That is a navigation mode, so it belongs on the
  // navigator: the top of the scene rail, which is the film-level list in
  // both modes.
  function renderDraftModes(project) {
    var head = document.getElementById('scene-list-head');
    if (!head) return;
    head.innerHTML = '<span class="dv-modes">' +
      '<button class="dv-mode' + (draftMode === 'board' ? ' on' : '') + '" data-mode="board" ' +
        'title="One scene at a time, with its frame">Board</button>' +
      '<button class="dv-mode' + (draftMode === 'plan' ? ' on' : '') + '" data-mode="plan" ' +
        'title="The whole film as one table: beat, time, shot, line">Plan</button></span>';
    head.querySelectorAll('.dv-mode').forEach(function(b) {
      b.addEventListener('click', function() {
        var m = b.getAttribute('data-mode');
        if (m === draftMode) return;
        draftMode = m;
        renderDraftView(project);
      });
    });
  }

  // ── THE PLAN VIEW ─────────────────────────────────────────────────────
  // The film as one table -- beat, time, shot, line -- one row per scene.
  // The board opens one scene with every field; the plan shows every scene
  // with the four things two people planning a film weigh: what the beat is
  // for, when it lands, what fills the frame, and what is said. Same store
  // as the board: each cell writes through the board's own per-scene PATCH.
  // The shot's KIND is read off the scene's data on the server
  // (core/film-plan.ts), the same reading the generate reply's table uses.

  // Narration runs about 2.6 words a second (~155 wpm). A line that says only
  // (pause) is the board's beat convention and holds silence, not words.
  var SPEECH_WPS = 2.6, PAUSE_SECONDS = 0.6;
  function speechSeconds(text) {
    var secs = 0, words = 0;
    String(text || '').split('\\n').forEach(function(line) {
      var t = line.trim();
      if (!t) return;
      if (/^\\(pause\\)$/i.test(t)) { secs += PAUSE_SECONDS; return; }
      words += t.split(/\\s+/).filter(Boolean).length;
    });
    return secs + words / SPEECH_WPS;
  }
  function clockOf(sec) {
    var s = Math.max(0, Math.round(sec));
    var m = Math.floor(s / 60);
    return m ? m + ':' + String(s % 60).padStart(2, '0') : s + 's';
  }
  // The per-scene fit needs a decimal: rounded to the second, a scene that
  // runs half a second long read "3s of speech in 3s" and was flagged over,
  // which just looks broken.
  function fitSecs(sec) {
    if (sec >= 60) return clockOf(sec);
    return (Math.round(sec * 10) / 10) + 's';
  }
  // Does this film TALK? A voice-led grammar, or any board that already has
  // lines in it. On a tempo-cut the on-screen type IS the voiceover.
  function filmHasVoice(project, scenes) {
    var g = (project.treatment && project.treatment.filmGrammar) || '';
    if (['speaker', 'screencast', 'creator-cut', 'launch-film', 'editorial'].indexOf(g) !== -1) return true;
    return scenes.some(function(s) { return String(s.voiceover_text || '').trim(); });
  }
  function planSpan(a, b) {
    function n(x) { return Math.round(x * 10) % 10 ? (Math.round(x * 10) / 10).toFixed(1) : String(Math.round(x)); }
    return n(a) + '–' + n(b) + 's';
  }
  // The field each editable cell writes, on the board's PATCH.
  var PLAN_FIELDS = { beat: 'label', shot: 'shot', line: 'voiceover_text' };
  var planState = { rows: [], project: null };

  function planUrl(project, tail) {
    return '/storyboard/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(project.project_id) + tail;
  }

  function renderPlanView(project) {
    var dv = document.getElementById('draft-view');
    planState.project = project;
    dv.innerHTML = '<div class="pv-wrap"><div class="pv-head">' +
      '<div class="pv-title">' + escHtml(project.name || project.project_id) + '</div>' +
      '<div class="pv-sub" id="pv-sub">Reading the plan…</div></div>' +
      '<div id="pv-body"></div></div>';
    api('GET', planUrl(project, '/plan')).then(function(r) {
      if (planState.project !== project || draftMode !== 'plan') return;
      planState.rows = (r && r.rows) || [];
      drawPlan(project);
    }).catch(function(e) {
      var sub = document.getElementById('pv-sub');
      if (sub) sub.textContent = 'Could not read the plan: ' + (e.message || e);
    });
  }

  function planSub(project) {
    var sub = document.getElementById('pv-sub');
    if (!sub) return;
    var rows = planState.rows;
    var end = rows.length ? rows[rows.length - 1].end : 0;
    var spoken = 0;
    rows.forEach(function(r) { spoken += speechSeconds(r.line); });
    sub.innerHTML = '<b>' + rows.length + '</b> beat' + (rows.length === 1 ? '' : 's') +
      ' · runs <b>' + clockOf(end) + '</b>' +
      (spoken ? ' · <b>' + clockOf(spoken) + '</b> of speech' : '') +
      ' · click a cell to edit · drag ⠇ to move a beat';
  }

  function planFitHtml(r) {
    var dur = r.end - r.start;
    var says = speechSeconds(r.line);
    if (!says || !(dur > 0) || says <= dur + 0.25) return '';
    return '<div class="pv-fit">' + fitSecs(says) + ' of speech</div>';
  }

  function drawPlan(project) {
    var body = document.getElementById('pv-body');
    if (!body) return;
    var scenes = (project.storyboard || {}).scenes || [];
    var voiced = filmHasVoice(project, scenes);
    var h = '';
    if (!voiced) {
      h += '<div class="pv-note">This film’s argument is carried on screen, not by a voice — ' +
        'the Line column is empty on purpose. You can still write lines here.</div>';
    }
    h += '<table class="pv-table"><thead><tr><th class="pv-grip-h"></th><th class="pv-num-h">#</th>' +
      '<th>Beat</th><th>Time</th><th>Shot</th><th>Line</th></tr></thead><tbody>';
    planState.rows.forEach(function(r, i) {
      h += '<tr class="pv-row' + (i === draftSel ? ' sel' : '') + '" data-i="' + i + '">' +
        '<td class="pv-grip" title="Drag to move this beat">⠇</td>' +
        '<td class="pv-num"><span class="pv-open" role="button" tabindex="0" data-i="' + i + '" title="Open this scene on the board">' + (i + 1) + '</span></td>' +
        '<td><div class="pv-cell pv-beat" contenteditable="plaintext-only" spellcheck="true" data-k="beat" data-i="' + i + '">' + escHtml(r.beat) + '</div></td>' +
        '<td class="pv-time" data-i="' + i + '">' + planSpan(r.start, r.end) + planFitHtml(r) + '</td>' +
        '<td><span class="pv-kind k-' + escAttr(r.shot_kind) + '">' + escHtml(r.shot_label) + ':</span> ' +
          '<div class="pv-cell pv-shot' + (r.shot_written ? '' : ' derived') + '" contenteditable="plaintext-only" spellcheck="true" data-k="shot" data-i="' + i + '" ' +
          'data-ph="What fills the frame, in a few words">' + escHtml(r.shot) + '</div>' +
          // Who performs the beat (the cast plan) and whether its take is that.
          (r.performer ? '<div class="pv-who st-' + escAttr(r.performer_state || '') + '" title="' + escAttr(r.performer_why || '') + '">' + escHtml(r.performer) +
            (r.performer_state === 'stale' ? ' · <b>stale</b>' : r.performer_state === 'todo' ? ' · to make' : ' · &#10003;') + '</div>' : '') + '</td>' +
        '<td><div class="pv-cell pv-line" contenteditable="plaintext-only" spellcheck="true" data-k="line" data-i="' + i + '" ' +
          'data-ph="' + (voiced ? 'What is said' : 'Silent') + '">' + escHtml(r.line) + '</div></td>' +
        '</tr>';
    });
    h += '</tbody></table>';
    body.innerHTML = h;
    planSub(project);
    wirePlan(project);
  }

  function planCellText(el) {
    return String(el.innerText || '').replace(/\\u00a0/g, ' ').replace(/\\n{3,}/g, '\\n\\n').trim();
  }

  function wirePlan(project) {
    var body = document.getElementById('pv-body');
    var scenes = (project.storyboard || {}).scenes || [];

    body.querySelectorAll('.pv-open').forEach(function(b) {
      function open() {
        draftSel = parseInt(b.getAttribute('data-i'), 10);
        draftMode = 'board';
        renderDraftView(project);
      }
      b.addEventListener('click', open);
      b.addEventListener('keydown', function(e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });

    body.querySelectorAll('.pv-cell').forEach(function(el) {
      var k = el.getAttribute('data-k');
      el.addEventListener('focus', function() {
        var i = parseInt(el.getAttribute('data-i'), 10);
        el.dataset.was = planCellText(el);
        if (i !== draftSel) {
          draftSel = i;
          body.querySelectorAll('.pv-row').forEach(function(tr) { tr.classList.toggle('sel', parseInt(tr.getAttribute('data-i'), 10) === i); });
          renderDraftRail(project);
          syncDraftFooterActive();
        }
      });
      el.addEventListener('keydown', function(e) {
        // A beat name and a shot line are one line: Enter commits. A spoken
        // line is one sentence per line, so Enter there is a new sentence.
        if (e.key === 'Enter' && (k !== 'line' || e.metaKey || e.ctrlKey)) { e.preventDefault(); el.blur(); }
        if (e.key === 'Escape') { el.innerText = el.dataset.was || ''; el.blur(); }
      });
      if (k === 'line') {
        el.addEventListener('input', function() {
          var i = parseInt(el.getAttribute('data-i'), 10);
          var r = planState.rows[i];
          if (!r) return;
          var live = { start: r.start, end: r.end, line: planCellText(el) };
          var td = body.querySelector('.pv-time[data-i="' + i + '"]');
          if (td) td.innerHTML = planSpan(r.start, r.end) + planFitHtml(live);
        });
      }
      el.addEventListener('blur', function() {
        var i = parseInt(el.getAttribute('data-i'), 10);
        var r = planState.rows[i];
        var txt = planCellText(el);
        if (!r || txt === (el.dataset.was || '')) return;
        if (k === 'beat' && !txt) { el.innerText = r.beat; return; }
        var payload = {};
        payload[PLAN_FIELDS[k]] = txt;
        el.classList.add('saving');
        api('PATCH', planUrl(project, '/scenes/' + i), payload).then(function(res) {
          el.classList.remove('saving');
          if (res && res.scene && scenes[i]) scenes[i] = Object.assign(scenes[i], res.scene);
          if (k === 'beat') { r.beat = txt; renderDraftRail(project); }
          if (k === 'line') r.line = txt;
          if (k === 'shot') {
            // Emptied: the cell hands back to the visual notes' first
            // sentence, which only the server reads -- ask it.
            return api('GET', planUrl(project, '/plan')).then(function(pr) {
              var fresh = pr && pr.rows && pr.rows[i];
              if (!fresh) return;
              planState.rows[i] = fresh;
              if (document.activeElement !== el) el.innerText = fresh.shot;
              el.classList.toggle('derived', !fresh.shot_written);
            });
          }
          planSub(project);
        }).catch(function(e) {
          el.classList.remove('saving');
          el.classList.add('failed');
          studioStatus('Could not save: ' + (e.message || e), 'err');
        });
      });
    });

    // Drag a beat by its grip. Only the grip arms the row -- a draggable row
    // would steal every text selection in its cells.
    var dragFrom = -1;
    body.querySelectorAll('.pv-row').forEach(function(tr) {
      var grip = tr.querySelector('.pv-grip');
      grip.addEventListener('mousedown', function() { tr.setAttribute('draggable', 'true'); });
      grip.addEventListener('mouseup', function() { tr.removeAttribute('draggable'); });
      tr.addEventListener('dragstart', function(e) {
        dragFrom = parseInt(tr.getAttribute('data-i'), 10);
        tr.classList.add('dragging');
        try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(dragFrom)); } catch (err) {}
      });
      tr.addEventListener('dragend', function() {
        tr.removeAttribute('draggable');
        tr.classList.remove('dragging');
        body.querySelectorAll('.pv-row').forEach(function(x) { x.classList.remove('drop-above', 'drop-below'); });
      });
      tr.addEventListener('dragover', function(e) {
        if (dragFrom < 0) return;
        e.preventDefault();
        var rect = tr.getBoundingClientRect();
        var below = e.clientY > rect.top + rect.height / 2;
        body.querySelectorAll('.pv-row').forEach(function(x) { x.classList.remove('drop-above', 'drop-below'); });
        tr.classList.add(below ? 'drop-below' : 'drop-above');
      });
      tr.addEventListener('drop', function(e) {
        e.preventDefault();
        var over = parseInt(tr.getAttribute('data-i'), 10);
        var below = tr.classList.contains('drop-below');
        var from = dragFrom;
        dragFrom = -1;
        if (from < 0) return;
        var to = over + (below ? 1 : 0);
        if (to > from) to--;
        if (to === from) return;
        planMove(project, from, to);
      });
    });
  }

  // The new order as the server takes it: order[k] = the old index of the
  // scene that lands at k.
  function planOrder(n, from, to) {
    var order = [];
    for (var i = 0; i < n; i++) order.push(i);
    var moved = order.splice(from, 1)[0];
    order.splice(to, 0, moved);
    return order;
  }

  function planMove(project, from, to) {
    var scenes = (project.storyboard || {}).scenes || [];
    var order = planOrder(scenes.length, from, to);
    studioStatus('Moving the beat…');
    api('POST', planUrl(project, '/order'), { order: order }).then(function(res) {
      project.storyboard.scenes = order.map(function(o) { return scenes[o]; });
      planState.rows = (res && res.rows) || planState.rows;
      draftSel = to;
      // The stills were renamed with their scenes; re-read them.
      state.cardsV = String(Date.now());
      drawPlan(project);
      renderDraftRail(project);
      renderDraftFooter(project);
      studioStatus('Moved “' + (scenes[from].label || 'the beat') + '” to ' + (to + 1), 'ok');
    }).catch(function(e) {
      studioStatus('Could not move it: ' + (e.message || e), 'err');
    });
  }

  function planScrollTo(i) {
    var tr = document.querySelector('#pv-body .pv-row[data-i="' + i + '"]');
    if (!tr) return;
    document.querySelectorAll('#pv-body .pv-row').forEach(function(x) { x.classList.toggle('sel', x === tr); });
    tr.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  function renderDraftCard(project) {
    var dv = document.getElementById('draft-view');
    var sb = project.storyboard || {};
    var scenes = sb.scenes || [];
    var s = scenes[draftSel];
    var total = 0;
    scenes.forEach(function(x) { total += Number(x.duration_seconds) || 0; });
    var h = '<div class="dv-head"><div>' +
      '<div class="dv-title">' + escHtml(project.name || project.project_id) + '</div>' +
      '<div class="dv-sub">Storyboard draft — ' + scenes.length + ' scenes · ~' + Math.round(total) + 's · nothing built yet · iterate here, then build once</div>' +
      (sb.narrative ? '<div class="dv-narr">' + escHtml(sb.narrative) + '</div>' : '') +
      '</div></div>';
    if (!s) { dv.innerHTML = h + '<div class="dv-card">No scenes in this storyboard.</div>'; return; }
    h += '<div class="dv-card">';
    h += draftIsAuthored(s)
      ? '<img class="dv-still" src="' + escAttr(draftStillUrl(project, draftSel)) + '" onerror="this.remove()">'
      : '<div class="dv-still-ph">codegen scene — frame appears after build</div>';
    h += '<div class="dv-body">';
    h += '<div class="dv-card-head"><span class="dv-num">' + String(draftSel + 1).padStart(2, '0') + '</span>' +
      '<span class="dv-label">' + escHtml(s.label || ('Scene ' + (draftSel + 1))) + '</span>' +
      (scenes.length > 1 ? '<button class="dv-del" id="dv-scene-delete" title="Delete this scene from the board">✕</button>' : '') +
      '<span class="dv-dur">' + (Number(s.duration_seconds) || 0) + 's</span></div>';
    if (s.purpose) h += '<div class="dv-purpose">' + escHtml(s.purpose) + '</div>';
    // The spoken lines, editable in place (the same route the phone board
    // uses): one sentence per line; a line that says only (pause) is a beat.
    h += '<div class="dv-vo-edit"><div class="dv-sect">LINES (what is said)</div>' +
      // The notation legend: what the prompter and captions read in a line
      // (Marc: "a small legend that lets the user know how to signify
      // pauses and emphasis").
      '<textarea id="dv-vo-text" placeholder="One sentence per line.&#10;Today we\u2019re introducing \u2014 *Quotient Analytics*.&#10;(pause)">' + escHtml(s.voiceover_text || '') + '</textarea>' +
      '<div class="dv-vo-row"><button class="dv-btn" id="dv-vo-save">Save lines</button><span class="dv-vo-hint dv-vo-legend">One sentence per line · <code>*word*</code> lean on it · <code>\u2014</code> or <code>\u2026</code> short beat · <code>,</code> tiny beat · <code>(pause)</code> on its own line: full stop</span></div></div>';
    h += sceneNeedsHtml(project, draftSel);
    var tpl = (s.scene_template && s.scene_template.type) || s.template;
    if (tpl) h += '<div class="dv-chips"><span class="dv-chip dv-chip-tpl">' + escHtml('template: ' + tpl) + '</span></div>';
    if (s.visual_notes) h += '<div class="dv-sect">VISUAL NOTES</div><div class="dv-notes">' + escHtml(s.visual_notes) + '</div>';
    var beats = s.beats || [];
    h += '<div class="dv-sect">BEATS</div>';
    if (beats.length) {
      var t = 0;
      h += '<div class="dv-beats">';
      beats.forEach(function(b) {
        h += '<div class="dv-beat"><span class="tc">' + t.toFixed(1) + 's</span><b>' + escHtml(b.label || '') + '</b>' +
          ' <span style="color:var(--content-tertiary);">(' + (Number(b.duration_seconds) || 0) + 's)</span>' +
          (b.action ? ' — ' + escHtml(b.action) : '') + '</div>';
        if (b.voiceover_text) h += '<div class="dv-beat-vo">VO: “' + escHtml(b.voiceover_text) + '”</div>';
        t += Number(b.duration_seconds) || 0;
      });
      h += '</div>';
    } else h += '<div class="dv-mono mut">(no beats)</div>';
    // Camera moves are copy at this stage: the frame above is the staging,
    // this section is the coverage plan the film will shoot.
    var cams = s.camera_moves || [];
    if (cams.length) {
      h += '<div class="dv-sect">CAMERA</div>';
      cams.forEach(function(m) {
        h += '<div class="dv-mono">@' + m.at + 's ' + escHtml(m.type || '') +
          (m.scale ? ' ×' + m.scale : '') + (m.anchor ? ' → ' + escHtml(m.anchor) : '') +
          (m.duration ? ' (' + m.duration + 's)' : '') + '</div>';
      });
    }
    h += '<div class="dv-sect">COMPONENTS &amp; SCRIPTS</div>';
    // A template scene performs from its SLOT DATA -- print it, or a
    // revision that only touches slots looks like nothing happened.
    if (s.scene_template && s.scene_template.type) {
      h += '<div class="dv-comp-type">template: ' + escHtml(s.scene_template.type) + '</div>';
      var tplData = s.scene_template.data || {};
      var tplRows = [];
      Object.keys(tplData).forEach(function(k) {
        var v = tplData[k];
        if (v == null) return;
        if (Object.prototype.toString.call(v) === '[object Array]') {
          var labels = v.map(function(it) { return (it && typeof it === 'object') ? (it.label || it.value || '') : String(it); })
            .filter(Boolean).join(', ');
          tplRows.push(escHtml(k) + ': [' + escHtml(labels.slice(0, 90)) + ']');
          return;
        }
        if (typeof v === 'object') return;
        if (typeof v === 'string' && v.length > 56) v = v.slice(0, 56) + '…';
        tplRows.push(escHtml(k) + ': ' + escHtml(String(v)));
      });
      h += tplRows.length ? '<div class="dv-mono">' + tplRows.join(' · ') + '</div>' : '<div class="dv-mono mut">(no slots)</div>';
    }
    var comps = s.components || [];
    if (comps.length) {
      comps.forEach(function(c) {
        if (typeof c === 'string') { h += '<div class="dv-comp-type">' + escHtml(c) + ' <span style="color:var(--content-tertiary);font-weight:400;">(codegen)</span></div>'; return; }
        if (!c || !c.type) return;
        h += '<div class="dv-comp-type">' + escHtml(c.type) + '</div>';
        var script = (c.data || {}).script || [];
        if (script.length) {
          script.forEach(function(a) {
            var extra = a.text != null ? a.text : (a.result != null ? a.result : (a.tool != null ? a.tool : (a.target != null ? a.target : (a.published_date != null ? a.published_date : ''))));
            h += '<div class="dv-mono">@' + a.at + ' ' + escHtml(a.action || '') +
              (extra ? ' “' + escHtml(String(extra).slice(0, 64)) + '”' : '') + '</div>';
          });
        } else {
          // No script array does NOT mean nothing happens: data-driven
          // performers (composer, typewriter…) act from these fields --
          // "the ask types itself" IS text + at + send_at. Print the
          // performance data so the card never contradicts the beats.
          var dataRows = [];
          Object.keys(c.data || {}).forEach(function(k) {
            var v = c.data[k];
            if (v == null || typeof v === 'object') return;
            if (typeof v === 'string' && v.length > 56) v = v.slice(0, 56) + '…';
            dataRows.push(escHtml(k) + ': ' + escHtml(String(v)));
          });
          h += dataRows.length
            ? '<div class="dv-mono">' + dataRows.join(' · ') + '</div>'
            : '<div class="dv-mono mut">(no data)</div>';
        }
      });
    } else if (!(s.scene_template && s.scene_template.type)) h += '<div class="dv-mono mut">(none cast)</div>';
    h += '<div class="dv-feedback">' +
      '<textarea id="dv-scene-feedback" placeholder="Direct this scene… (e.g. hold the terminal longer, brighter surface)"></textarea>' +
      '<button class="btn" id="dv-scene-revise">✎ Revise</button></div>';
    h += '</div></div>';
    dv.innerHTML = h;
    bindSceneNeeds(project, dv);
    var fb = document.getElementById('dv-scene-feedback');
    var sceneBtn = document.getElementById('dv-scene-revise');
    if (sceneBtn) sceneBtn.addEventListener('click', function() {
      var txt = ((fb && fb.value) || '').trim();
      if (!txt) { studioStatus('Type the direction for this scene first.', 'err'); return; }
      // SURGICAL: scene_index makes the server revise only this scene and
      // splice it -- the other scenes stay byte-identical by construction.
      startDraftJob(project.project_id, sceneBtn,
        '/storyboard-revise/' + state.tenantId + '/' + project.project_id,
        { feedback: txt, scene_index: draftSel },
        'revise', '✎ Revise');
    });
    var voSave = document.getElementById('dv-vo-save'), voText = document.getElementById('dv-vo-text');
    if (voSave && voText) voSave.addEventListener('click', function() {
      voSave.disabled = true; voSave.textContent = 'Saving…';
      api('PATCH', '/storyboard/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(project.project_id) + '/scenes/' + draftSel, { voiceover_text: voText.value })
        .then(function(res) {
          if (res && res.scene) project.storyboard.scenes[draftSel] = res.scene;
          studioStatus(res && res.script_changed_since_take ? 'Lines saved. The take on this scene no longer matches them.' : 'Lines saved.', 'ok');
          renderDraftView(project);
        })
        .catch(function(e) { voSave.disabled = false; voSave.textContent = 'Save lines'; studioStatus('Could not save the lines: ' + (e && e.message ? e.message : e), 'err'); });
    });
    var delBtn = document.getElementById('dv-scene-delete');
    if (delBtn) delBtn.addEventListener('click', function() {
      if (!window.confirm('Delete scene ' + (draftSel + 1) + ' ("' + (s.label || '') + '") from the board?')) return;
      startDraftJob(project.project_id, delBtn,
        '/storyboard-revise/' + state.tenantId + '/' + project.project_id,
        { delete_index: draftSel },
        'revise', '✕');
    });
  }
  // The rail: a thumbnail strip of the board. Click a frame, get its card.
  // Between panels (and at both ends) a thin "+" strip inserts a NEW scene
  // exactly there -- the film-industry move of pinning a fresh panel into
  // the board. The description prompts inline; the server authors just that
  // one scene and splices it, leaving the rest untouched.
  function renderDraftRail(project) {
    var scenes = (project.storyboard || {}).scenes || [];
    var h = '';
    scenes.forEach(function(s, i) {
      h += '<div class="dv-rail-add" data-at="' + i + '" title="Insert a new scene here">+</div>';
      var frame = draftIsAuthored(s)
        ? '<img class="dv-rail-thumb" src="' + escAttr(draftStillUrl(project, i)) + '" onerror="this.remove()">'
        : '<div class="dv-rail-thumb-ph">after build</div>';
      var beats = (s.beats || []).length;
      var dur = Number(s.duration_seconds) || 0;
      // Reading the plan, the useful fact about a scene is whether its words
      // FIT it -- so the rail carries that instead of its beat count. One
      // scene list on the page, in one place, in both modes.
      var meta;
      if (draftMode === 'plan') {
        var says = speechSeconds(s.voiceover_text);
        var over = says > dur + 0.25 && dur > 0;
        meta = '<span class="' + (over ? 'dv-rail-over' : '') + '">' +
          (says > 0 ? fitSecs(says) + ' / ' + dur + 's' : dur + 's · silent') + '</span>';
      } else {
        meta = dur + 's' + (beats ? ' · ' + beats + ' beats' : '');
      }
      h += '<div class="dv-rail-item' + (i === draftSel ? ' active' : '') + '" data-index="' + i + '">' +
        frame +
        '<div><div class="dv-rail-label">' + (i + 1) + '. ' + escHtml(s.label || 'Scene') + '</div>' +
        '<div class="dv-rail-meta">' + meta + '</div></div>' +
        '</div>';
    });
    if (scenes.length) h += '<div class="dv-rail-add" data-at="' + scenes.length + '" title="Insert a new scene here">+</div>';
    els.sceneList.innerHTML = h || '<div class="empty-state">Empty storyboard</div>';
    els.sceneList.querySelectorAll('.dv-rail-item').forEach(function(el) {
      el.addEventListener('click', function() {
        draftSel = parseInt(el.dataset.index, 10);
        if (draftMode === 'plan') { planScrollTo(draftSel); renderDraftRail(project); syncDraftFooterActive(); return; }
        renderDraftCard(project);
        renderDraftRail(project);
        syncDraftFooterActive();
      });
    });
    els.sceneList.querySelectorAll('.dv-rail-add').forEach(function(el) {
      el.addEventListener('click', function() {
        var at = parseInt(el.dataset.at, 10);
        var desc = window.prompt('Describe the new scene to insert at position ' + (at + 1) + ':');
        if (!desc || !desc.trim()) return;
        draftSel = at;
        startDraftJob(project.project_id, el,
          '/storyboard-revise/' + state.tenantId + '/' + project.project_id,
          { feedback: desc.trim(), insert_at: at },
          'revise', '+');
      });
    });
  }
  // The footer: the board's clock as proportional segments, board-level
  // feedback, and Build -- the screen's shape says "approve, then build".
  function renderDraftFooter(project) {
    var pb = document.getElementById('playback-bar');
    if (pb) pb.style.display = 'none';
    var df = document.getElementById('draft-footer');
    if (!df) return;
    df.style.display = 'flex';
    var scenes = (project.storyboard || {}).scenes || [];
    var total = 0;
    scenes.forEach(function(s) { total += Number(s.duration_seconds) || 0; });
    var segs = document.getElementById('df-segments');
    segs.innerHTML = scenes.map(function(s, i) {
      var flexw = total ? Math.max(4, (Number(s.duration_seconds) || 0) / total * 100) : 10;
      return '<div class="df-seg' + (i === draftSel ? ' active' : '') + '" data-index="' + i +
        '" style="flex:' + flexw.toFixed(2) + '" title="' + escAttr((s.label || '') + ' — ' + (Number(s.duration_seconds) || 0) + 's') + '"></div>';
    }).join('');
    document.getElementById('df-total').textContent = '~' + Math.round(total) + 's';
    // The footer is a singleton in the skeleton; clone-swap the buttons so
    // re-renders never stack handlers from previous projects.
    var reviseBtn = document.getElementById('df-revise');
    var buildBtn = document.getElementById('df-build');
    var reviseClone = reviseBtn.cloneNode(true); reviseBtn.parentNode.replaceChild(reviseClone, reviseBtn);
    var buildClone = buildBtn.cloneNode(true); buildBtn.parentNode.replaceChild(buildClone, buildBtn);
    reviseClone.addEventListener('click', function() {
      var input = document.getElementById('df-feedback');
      var txt = ((input && input.value) || '').trim();
      if (!txt) { studioStatus('Type the direction for the board first.', 'err'); return; }
      startDraftJob(project.project_id, reviseClone,
        '/storyboard-revise/' + state.tenantId + '/' + project.project_id,
        { feedback: txt }, 'revise', '↻ Revise');
    });
    buildClone.addEventListener('click', function() {
      startDraftJob(project.project_id, buildClone,
        '/generate-scenes/' + state.tenantId + '/' + project.project_id,
        {}, 'build', '▶ Build scenes');
    });
  }
  function syncDraftFooterActive() {
    document.querySelectorAll('#df-segments .df-seg').forEach(function(el) {
      el.classList.toggle('active', parseInt(el.dataset.index, 10) === draftSel);
    });
  }
  // One draft job at a time (build OR revise): both re-draft the surface,
  // so both poll the same slot and reload the project when they land --
  // a revision's reload brings the new board AND its re-photographed cards.
  //
  // The in-flight job is persisted to localStorage and resumed on load: a
  // page reload must not orphan a running revision. And a job the server no
  // longer knows (jobs are in-memory; a deploy restart drops them) is a
  // TERMINAL state the user must hear about -- the first live revision was
  // lost exactly that way, with the client silently retrying a dead job id
  // forever while the button never changed.
  function draftJobKey(projectId) { return 'mp_draft_job_' + state.tenantId + '_' + projectId; }
  function clearDraftJob(projectId) {
    draftBuild.job = null; draftBuild.kind = null;
    try { localStorage.removeItem(draftJobKey(projectId)); } catch (e) {}
  }
  function startDraftJob(projectId, btn, url, body, kind, idleLabel) {
    if (draftBuild.job) { studioStatus('A ' + draftBuild.kind + ' is already running — let it land first.', 'err'); return; }
    btn.disabled = true;
    btn.textContent = kind === 'build' ? '⏳ Building…' : '⏳ Revising…';
    api('POST', url, body)
      .then(function(resp) {
        draftBuild.job = resp.job_id;
        draftBuild.kind = kind;
        try { localStorage.setItem(draftJobKey(projectId), JSON.stringify({ job: resp.job_id, kind: kind })); } catch (e) {}
        studioStatus(kind === 'build'
          ? 'Building scenes from the storyboard — this takes a few minutes; the film loads here when done.'
          : 'Revising the storyboard against your feedback — the board and its cards refresh when it lands.', 'ok');
        pollDraftJob(projectId, btn, idleLabel, 0);
      })
      .catch(function(e) {
        btn.disabled = false;
        btn.textContent = idleLabel;
        studioStatus('Could not start: ' + e.message, 'err');
      });
  }
  // Called from renderDraftView: pick a persisted in-flight job back up so
  // a reload (or a returning tab) keeps following it to the refresh.
  function resumeDraftJob(project) {
    if (draftBuild.job) return;
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(draftJobKey(project.project_id)) || 'null'); } catch (e) {}
    if (!saved || !saved.job) return;
    draftBuild.job = saved.job;
    draftBuild.kind = saved.kind || 'revise';
    var btn = document.getElementById(saved.kind === 'build' ? 'df-build' : 'df-revise');
    if (btn) { btn.disabled = true; btn.textContent = '⏳ Checking…'; }
    studioStatus('Picking up the running ' + draftBuild.kind + ' — the board refreshes when it lands.', 'ok');
    pollDraftJob(project.project_id, btn || document.createElement('button'),
      saved.kind === 'build' ? '▶ Build scenes' : '↻ Revise', 0);
  }
  function pollDraftJob(projectId, btn, idleLabel, misses) {
    if (!draftBuild.job) return;
    api('/job/' + state.tenantId + '/' + draftBuild.job).then(function(job) {
      if (!draftBuild.job) return;
      if (job.status === 'completed') {
        var kind = draftBuild.kind;
        clearDraftJob(projectId);
        studioStatus(kind === 'build' ? '✓ Scenes built — loading the film.' : '✓ Storyboard revised — reloading the board.', 'ok');
        loadProject(projectId);
        return;
      }
      if (job.status === 'failed') {
        clearDraftJob(projectId);
        btn.disabled = false;
        btn.textContent = '↻ Retry';
        studioStatus((idleLabel || 'Job') + ' failed: ' + (job.error || 'unknown error'), 'err');
        return;
      }
      var pct = (job.progress && job.progress.percent) || 0;
      var detail = (job.progress && job.progress.detail) || (job.progress && job.progress.step) || '';
      btn.textContent = '⏳ ' + pct + '%' + (detail ? ' · ' + detail : '');
      draftBuild.timer = setTimeout(function() { pollDraftJob(projectId, btn, idleLabel, 0); }, 5000);
    }).catch(function(e) {
      var gone = /not found|404/i.test((e && e.message) || '');
      var next = (misses || 0) + 1;
      if (gone || next >= 5) {
        // The server does not know this job (deploy restart drops in-memory
        // jobs) or we cannot reach it at all. Silence here loses the edit.
        clearDraftJob(projectId);
        btn.disabled = false;
        btn.textContent = idleLabel;
        studioStatus(gone
          ? 'That job is gone — the server likely restarted mid-run, so the edit did NOT land. Run it again.'
          : 'Lost contact with the server while waiting — reload the page to check whether the edit landed.', 'err');
        return;
      }
      draftBuild.timer = setTimeout(function() { pollDraftJob(projectId, btn, idleLabel, next); }, 8000);
    });
  }

  // The brand kit moved OUT of Studio: it was a tray you could only reach
  // while editing a film, and it is a place, so it is a page -- /brand, in
  // home's left rail beside Films and Team.

  // ── Scene focus mode: the scene's own clock ──
  // Double-click a scene chip: the timeline area becomes THAT scene's
  // component timeline -- bars (enter.at..exit.at), script diamonds, beat
  // gridlines, all draggable with snap. Every drag is an ordinary PATCH.
  var focusSceneIdx = -1;
  function refreshCompositeQuiet() {
    var p = state.currentProject;
    if (!p || !state.compositeLoaded) return;
    var saved = state.masterTime || 0;
    fetchHtml('/preview-composite/' + state.tenantId + '/' + p.project_id).then(function(h) {
      state._compositeHtml = h;
      writeSceneToIframe(h);
      setTimeout(function() {
        var tl = getCompositeMasterTimeline();
        if (tl) { tl.time(saved); tl.pause(); }
      }, 600);
    });
  }
  function exitFocus() {
    focusSceneIdx = -1;
    var fl = document.getElementById('focus-lane');
    if (fl) { fl.style.display = 'none'; fl.innerHTML = ''; }
    if (typeof renderCompLane === 'function') renderCompLane();
  }
  function enterFocus(idx) {
    focusSceneIdx = idx;
    renderFocusLane();
    if (typeof renderCompLane === 'function') renderCompLane(); // focus owns the track; the band steps aside
  }
  function focusBeatBounds(scene, dur) {
    var bounds = []; var acc = 0;
    (scene.beats || []).forEach(function(b) {
      acc += (b.duration_seconds || 0);
      if (acc < dur - 0.05) bounds.push(Math.round(acc * 100) / 100);
    });
    return bounds;
  }
  function renderFocusLane() {
    var fl = document.getElementById('focus-lane');
    if (!fl) return;
    var p = state.currentProject;
    var scene = p && p.scenes && p.scenes[focusSceneIdx];
    if (!scene) { exitFocus(); return; }
    var dur = scene.duration_seconds || 5;
    var comps = scene.components || [];
    var bounds = focusBeatBounds(scene, dur);
    // FILM coordinates throughout: the rows span only this scene's segment
    // of the track, so the master scrubber, playhead, zoom and play button
    // all keep working exactly as they do everywhere else.
    var total = state.totalDuration || calcTotalDuration();
    var start = fmSceneStart();
    var toPct = function(filmT) { return ((filmT / total) * 100).toFixed(3) + '%'; };
    var html = '<div class="fm-head">'
      + '<button id="fm-exit" title="Back to the film timeline (Esc, or double-click the scene again)">\\u2190 Back to film</button>'
      + '<span class="fm-title">' + escHtml(scene.label || scene.id) + ' \\u00b7 ' + dur.toFixed(1) + 's'
      + (bounds.length ? ' \\u00b7 ' + (bounds.length + 1) + ' beats (drags snap)' : '') + '</span>'
      + '</div>';
    html += '<div class="fm-track" id="fm-track">';
    // The rest of the film, dimmed -- the segment in focus stays bright.
    html += '<div class="fm-shade" style="left:0;width:' + toPct(start) + '"></div>';
    html += '<div class="fm-shade" style="left:' + toPct(start + dur) + ';right:0"></div>';
    for (var s = 1; s < dur; s++) html += '<div class="fm-grid fm-sec" style="left:' + toPct(start + s) + '"></div>';
    bounds.forEach(function(b) { html += '<div class="fm-grid fm-beat" style="left:' + toPct(start + b) + '"></div>'; });
    comps.forEach(function(c, i) {
      var isCustom = /^scene_/.test(c.type || '');
      var inAt = (c.enter && typeof c.enter.at === 'number') ? c.enter.at : 0;
      var outAt = (c.exit && typeof c.exit.at === 'number') ? c.exit.at : dur;
      html += '<div class="fm-row" style="top:' + (i * 22) + 'px" data-ci="' + i + '">'
        + '<div class="fm-bar' + (isCustom ? ' fm-custom' : '') + '" data-ci="' + i + '" style="left:' + toPct(start + inAt) + ';width:' + (((outAt - inAt) / total) * 100).toFixed(3) + '%"'
        + ' title="' + escAttr(c.type + ' \\u2014 on stage ' + inAt.toFixed(1) + 's\\u2013' + outAt.toFixed(1) + 's (scene clock)') + '">'
        + '<span class="fm-bar-label">' + escHtml(isCustom ? 'custom scene' : c.type) + '</span>'
        + (isCustom ? '' :
            '<span class="fm-edge fm-edge-l" data-ci="' + i + '" title="Drag: entrance time"></span>'
          + '<span class="fm-edge fm-edge-r" data-ci="' + i + '" title="Drag: exit time"></span>')
        + '</div>';
      var script = (c.data && Array.isArray(c.data.script)) ? c.data.script : [];
      script.forEach(function(a, si) {
        if (!a || typeof a.at !== 'number') return;
        html += '<div class="fm-diamond" data-ci="' + i + '" data-si="' + si + '" style="left:' + toPct(start + Math.min(a.at, dur)) + '"'
          + ' title="' + escAttr((a.action || 'action') + ' @ ' + a.at.toFixed(2) + 's \\u2014 drag to retime') + '"></div>';
      });
      html += '</div>';
    });
    html += '</div>';
    fl.style.display = 'block';
    fl.style.height = (30 + comps.length * 22 + 6) + 'px';
    fl.innerHTML = html;
    var ex = document.getElementById('fm-exit');
    if (ex) ex.addEventListener('click', exitFocus);
    wireFocusDrags(scene, dur, bounds, start, total);
  }
  // ── Focus transport: playhead, scrub, scene-play, Esc ──
  function fmSceneStart() {
    try {
      var meta = els.previewIframe.contentWindow.__MP_SCENE_META;
      return meta && meta[focusSceneIdx] ? meta[focusSceneIdx].start : sceneOffset(focusSceneIdx);
    } catch (e) { return sceneOffset(focusSceneIdx); }
  }
  function fmSeekLocal(t, dur) {
    var start = fmSceneStart();
    var clamped = Math.max(0, Math.min(dur, t));
    try {
      var tl = getCompositeMasterTimeline();
      if (tl && !state.playing) { tl.time(start + clamped); tl.pause(); }
      state.masterTime = start + clamped;
      // Keep the film scrubber in step -- the app's sync loop treats the
      // slider as truth, so a seek that skips it gets snapped right back.
      if (els.slider && state.totalDuration > 0) {
        els.slider.value = Math.round(((start + clamped) / state.totalDuration) * 1000);
      }
      updateTimeDisplay(start + clamped);
    } catch (e) {}
  }
  document.addEventListener('keydown', function(ev) {
    if (ev.key === 'Escape' && focusSceneIdx >= 0) { exitFocus(); ev.stopPropagation(); }
  });
  function fmSnap(t, dur, bounds) {
    var cands = bounds.slice();
    for (var s = 0; s <= Math.ceil(dur * 2); s++) cands.push(s / 2);
    var best = t, bd = 0.18;
    cands.forEach(function(c) { var d = Math.abs(c - t); if (d < bd) { bd = d; best = c; } });
    return Math.max(0, Math.min(dur, Math.round(best * 100) / 100));
  }
  function wireFocusDrags(scene, dur, bounds, segStart, filmTotal) {
    var track = document.getElementById('fm-track');
    if (!track) return;
    // px -> SCENE-LOCAL seconds (the track is film-wide; storage is local).
    function pxToT(clientX) {
      var r = track.getBoundingClientRect();
      var filmT = ((clientX - r.left) / Math.max(1, r.width)) * filmTotal;
      return fmSnap(filmT - segStart, dur, bounds);
    }
    var toPct = function(localT) { return (((segStart + localT) / filmTotal) * 100).toFixed(3) + '%'; };
    function patchComp(comp, body, done) {
      var p = state.currentProject;
      var path = '/projects/' + state.tenantId + '/' + p.project_id + '/scenes/' + scene.id + '/components/' + comp.id;
      api('PATCH', path, body).then(function() {
        refreshCompositeQuiet();
        if (inspOpen()) renderInspector();
        if (done) done();
      }).catch(function() {});
    }
    track.querySelectorAll('.fm-diamond').forEach(function(d) {
      d.addEventListener('pointerdown', function(ev) {
        ev.preventDefault(); ev.stopPropagation();
        d.setPointerCapture(ev.pointerId);
        var comp = scene.components[parseInt(d.dataset.ci, 10)];
        var si = parseInt(d.dataset.si, 10);
        function mv(e2) { var t = pxToT(e2.clientX); d._t = t; d.style.left = toPct(t); }
        function up() {
          d.removeEventListener('pointermove', mv); d.removeEventListener('pointerup', up);
          if (typeof d._t === 'number' && comp && comp.data && comp.data.script && comp.data.script[si]) {
            comp.data.script[si].at = d._t;
            patchComp(comp, { data: { script: comp.data.script } });
          }
        }
        d.addEventListener('pointermove', mv);
        d.addEventListener('pointerup', up);
      });
    });
    track.querySelectorAll('.fm-edge').forEach(function(edge) {
      edge.addEventListener('pointerdown', function(ev) {
        ev.preventDefault(); ev.stopPropagation();
        edge.setPointerCapture(ev.pointerId);
        var comp = scene.components[parseInt(edge.dataset.ci, 10)];
        var isL = edge.classList.contains('fm-edge-l');
        var bar = edge.parentElement;
        function mv(e2) {
          var t = pxToT(e2.clientX);
          edge._t = t;
          var inAt = (comp.enter && typeof comp.enter.at === 'number') ? comp.enter.at : 0;
          var outAt = (comp.exit && typeof comp.exit.at === 'number') ? comp.exit.at : dur;
          if (isL) inAt = Math.min(t, outAt - 0.2); else outAt = Math.max(t, inAt + 0.2);
          bar.style.left = toPct(inAt);
          bar.style.width = (((outAt - inAt) / filmTotal) * 100).toFixed(3) + '%';
        }
        function up() {
          edge.removeEventListener('pointermove', mv); edge.removeEventListener('pointerup', up);
          if (typeof edge._t !== 'number' || !comp) return;
          if (isL) {
            var enter = comp.enter || { effect: 'fade' };
            enter.at = Math.min(edge._t, ((comp.exit && comp.exit.at) || dur) - 0.2);
            comp.enter = enter;
            patchComp(comp, { enter: enter }, renderFocusLane);
          } else {
            // Dragging the right edge back to the scene end clears the exit.
            if (edge._t >= dur - 0.05) {
              delete comp.exit;
              patchComp(comp, { exit: null }, renderFocusLane);
            } else {
              var exitA = comp.exit || { effect: 'fade' };
              exitA.at = Math.max(edge._t, ((comp.enter && comp.enter.at) || 0) + 0.2);
              comp.exit = exitA;
              patchComp(comp, { exit: exitA }, renderFocusLane);
            }
          }
        }
        edge.addEventListener('pointermove', mv);
        edge.addEventListener('pointerup', up);
      });
    });
    // Scrub: press-and-drag anywhere that isn't a drag handle -- identical
    // gesture to the film timeline, same clock, no snapping.
    track.addEventListener('pointerdown', function(ev) {
      if (ev.target.closest && (ev.target.closest('.fm-diamond') || ev.target.closest('.fm-edge'))) return;
      ev.preventDefault();
      try { track.setPointerCapture(ev.pointerId); } catch (e) {}
      function seekFrom(e2) {
        var r = track.getBoundingClientRect();
        var filmT = ((e2.clientX - r.left) / Math.max(1, r.width)) * filmTotal;
        fmSeekLocal(filmT - segStart, dur);
      }
      seekFrom(ev);
      function mv(e2) { seekFrom(e2); }
      function up() { track.removeEventListener('pointermove', mv); track.removeEventListener('pointerup', up); }
      track.addEventListener('pointermove', mv);
      track.addEventListener('pointerup', up);
    });
  }

  // ── Scene duration editor: click the duration chip, type, Enter. ──
  // Edits the BUILT scene's runtime (PATCH /scenes/{id}) and hot-reloads
  // the composite at the same playhead -- the ±1-2s trims that don't
  // deserve a round-trip through the storyboard modal.
  function editSceneDuration(idx, chipEl) {
    var p = state.currentProject;
    var scene = p && p.scenes[idx];
    if (!scene || chipEl.querySelector('input')) return;
    var oldDur = Number(scene.duration_seconds) || 0;
    chipEl.innerHTML = '';
    var input = document.createElement('input');
    input.type = 'number'; input.step = '0.1'; input.min = '0.5';
    input.value = oldDur.toFixed(1);
    input.className = 'scene-dur-input';
    chipEl.appendChild(input);
    input.focus(); input.select();
    var done = false;
    function cancel() { if (done) return; done = true; renderSceneList(); }
    function save() {
      if (done) return; done = true;
      var v = parseFloat(input.value);
      if (isNaN(v) || v <= 0 || Math.abs(v - oldDur) < 0.01) { renderSceneList(); return; }
      saveSceneDuration(scene, v);
    }
    input.addEventListener('keydown', function(ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); save(); }
      else if (ev.key === 'Escape') { ev.preventDefault(); cancel(); }
    });
    input.addEventListener('blur', save);
    input.addEventListener('click', function(ev) { ev.stopPropagation(); });
  }

  // Shared save for both duration editors (chip input + filmstrip edge drag):
  // PATCH the built scene, retime the timeline, hot-reload the composite at
  // the same playhead.
  function saveSceneDuration(scene, v) {
    var p = state.currentProject;
    if (!p || !scene) return;
    v = Math.min(120, Math.max(0.5, Math.round(v * 10) / 10));
    var savedTime = state.masterTime || 0;
    api('PATCH', '/projects/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(p.project_id) + '/scenes/' + encodeURIComponent(scene.id), { duration_seconds: v })
      .then(function(r) {
        scene.duration_seconds = r.duration_seconds || v;
        state.totalDuration = calcTotalDuration();
        if (savedTime > state.totalDuration) savedTime = Math.max(0, state.totalDuration - 0.1);
        renderSceneList();
        renderLaneLabels();
        studioStatus('\\u23f1 ' + (scene.label || scene.id) + ' \\u2192 ' + scene.duration_seconds.toFixed(1) + 's \\u2014 reloading\\u2026', 'ok');
        if (state.compositeLoaded) {
          var compositePath = '/preview-composite/' + state.tenantId + '/' + p.project_id;
          fetchHtml(compositePath).then(function(freshHtml) {
            state._compositeHtml = freshHtml;
            writeSceneToIframe(freshHtml);
            waitForCompositeReady(function(masterTl) {
              masterTl.time(Math.max(0.001, savedTime));
              masterTl.pause();
            });
          });
        }
      })
      .catch(function(e) { studioStatus('Duration save failed: ' + e.message, 'err'); renderSceneList(); renderLaneLabels(); });
  }

  // ── Filmstrip edge drag: grab a scene poster's right edge and pull. ──
  function startFilmEdgeDrag(ev, sceneIdx, cell) {
    ev.stopPropagation();
    ev.preventDefault();
    var p = state.currentProject;
    var scene = p && p.scenes[sceneIdx];
    if (!scene) return;
    var lane = document.getElementById('film-lane');
    var laneW = lane ? lane.getBoundingClientRect().width : 1;
    var total = state.totalDuration || calcTotalDuration();
    var orig = Number(scene.duration_seconds) || 5;
    var startX = ev.clientX;
    var live = orig;
    var chip = document.createElement('div');
    chip.className = 'film-edge-chip';
    chip.textContent = orig.toFixed(1) + 's';
    cell.appendChild(chip);
    cell.classList.add('resizing');
    function onMove(e2) {
      var dSec = ((e2.clientX - startX) / laneW) * total;
      live = Math.min(120, Math.max(0.5, Math.round((orig + dSec) * 10) / 10));
      chip.textContent = orig.toFixed(1) + 's \\u2192 ' + live.toFixed(1) + 's';
      cell.style.width = 'max(6px, calc(' + ((live / total) * 100).toFixed(3) + '% - 2px))';
    }
    function onUp() {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      cell.classList.remove('resizing');
      chip.remove();
      if (Math.abs(live - orig) < 0.05) { renderLaneLabels(); return; }
      saveSceneDuration(scene, live);
    }
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  function savePropNow() {
    var project = state.currentProject;
    var scene = project && project.scenes[state.currentSceneIndex];
    var comp = scene && scene.components[state.currentComponentIndex];
    if (!project || !scene || !comp) return;

    // Remember current position before reload
    var savedMasterTime = state.masterTime || 0;
    var patchPath = '/projects/' + state.tenantId + '/' + project.project_id + '/scenes/' + scene.id + '/components/' + comp.id;
    api('PATCH', patchPath, { data: comp.data }).then(function(result) {
      refreshCompositeInPlace(savedMasterTime);
    }).catch(function(e) {
      console.error('Save failed:', e);
    });
  }

  // Redraw the composite in place after a component edit: same playhead, the
  // selection and the panels untouched (no timeline rebuild).
  function refreshCompositeInPlace(atTime) {
    var project = state.currentProject;
    if (!project || !state.compositeLoaded) return;
    var t = atTime != null ? atTime : (state.masterTime || 0);
    var compositePath = '/preview-composite/' + state.tenantId + '/' + project.project_id;
    fetchHtml(compositePath).then(function(freshHtml) {
      state._compositeHtml = freshHtml;
      writeSceneToIframe(freshHtml);
      waitForCompositeReady(function(masterTl) {
        masterTl.time(t);
        masterTl.pause();
      });
    });
  }




  // Sync <video> elements inside the preview iframe to the scene local time.
  // For live preview: let video play naturally, only seek on large drift or scrub.
  // For capture mode the scene-worker handles frame-by-frame seeking.

  // Find which scene a global time falls in, returns { index, localTime }

  // ── Speaker track preview support ──
  function speakerClipUrlOf(source) {
    if (!source) return null;
    // Already an HTTP URL
    if (source.startsWith('http')) return source;
    // Filesystem path -> tenant-level asset URL
    if (source.startsWith('/data/media-producer/')) {
      var rel = source.replace('/data/media-producer/', '');
      return '/assets/' + rel;
    }
    if (source.startsWith('/assets/')) return takeVersioned(source);
    return source;
  }
  // A booth take and its copies are re-made IN PLACE at the same url (a
  // re-grade, a new blur amount). The video element kept playing the copy
  // it had (Marc: "I just changed the fill light and it did not update the
  // video in Studio after it was done"), so each version gets its own url:
  // ?v= the grade's time, plus the blur amount for the blurred copy. The
  // server matches the path and ignores the query.
  function takeVersioned(url) {
    var takes = (state.currentProject && state.currentProject.takes) || [];
    var t = null;
    for (var i = takes.length - 1; i >= 0; i--) { var k = takes[i]; if (k && (k.source === url || k.blur === url || k.alpha === url)) { t = k; break; } }
    if (!t || !t.graded_at) return url;
    var v = t.graded_at + (url === t.blur && t.blur_strength != null ? ':' + t.blur_strength : '');
    return url + (url.indexOf('?') >= 0 ? '&' : '?') + 'v=' + encodeURIComponent(v);
  }
  // ── the blur amount, previewed on the frame on screen ─────────────────
  // POST /api/blur-preview: this frame, matted and blurred at the new
  // amount, in a second or two -- laid over the speaker video until the
  // new copy lands (a live-sync reload) or playback starts. Marc: "As I'm
  // changing the blur levels, I don't see the actual thing changing."
  var blurPrev = { seq: 0, url: null };
  function visibleSpeakerVideo() {
    var vs = [els.speakerBg, els.speakerBg2].filter(function(v) { return v && v.style.display !== 'none' && v.src; });
    return vs[0] || null;
  }
  function hideBlurPreview() {
    var img = document.getElementById('blur-preview'), badge = document.getElementById('blur-preview-badge');
    blurPrev.seq++;
    if (img) { img.style.display = 'none'; img.removeAttribute('src'); }
    if (badge) badge.style.display = 'none';
    if (blurPrev.url) { try { URL.revokeObjectURL(blurPrev.url); } catch (eU) {} blurPrev.url = null; }
  }
  function showBlurPreview(si, strength) {
    var p = state.currentProject; if (!p) return;
    var img = document.getElementById('blur-preview'), badge = document.getElementById('blur-preview-badge');
    if (!img || !badge) return;
    var v = visibleSpeakerVideo();
    var tk = sceneTakeFor(si) || {};
    var at = v && isFinite(v.currentTime) ? v.currentTime : (Number(tk.trim_start) || 0) + 0.5;
    var my = ++blurPrev.seq;
    badge.textContent = 'Blur ' + Math.round(strength * 100) + ' \u2014 making a preview\u2026';
    badge.style.display = 'block';
    var headers = { 'Content-Type': 'application/json' };
    if (_token) headers['Authorization'] = 'Bearer ' + _token;
    fetch(withToken('/api/blur-preview/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(p.project_id)), { method: 'POST', headers: headers, body: JSON.stringify({ scene_index: si, strength: strength, at: at }) })
      .then(function(r) { if (!r.ok) return r.json().then(function(j) { throw new Error(j.error || ('HTTP ' + r.status)); }, function() { throw new Error('HTTP ' + r.status); }); return r.blob(); })
      .then(function(b) {
        if (my !== blurPrev.seq) return;
        if (blurPrev.url) { try { URL.revokeObjectURL(blurPrev.url); } catch (eU) {} }
        blurPrev.url = URL.createObjectURL(b);
        img.src = blurPrev.url; img.style.display = 'block';
        badge.textContent = 'Blur ' + Math.round(strength * 100) + ' \u2014 preview of this frame; the video switches when the new copy lands';
      })
      .catch(function(e) { if (my !== blurPrev.seq) return; badge.textContent = 'Blur preview: ' + (e.message || String(e)); setTimeout(function() { if (my === blurPrev.seq) badge.style.display = 'none'; }, 5000); });
  }

  // ── the take's background jobs (GET /api/take-status) ─────────────────
  // Polled every 2.5 s while a job runs on this film (and for a moment
  // after an action, until the server has picked it up); quiet otherwise.
  var takeStatus = { timer: null, idle: 0, seen: {} };
  function watchTakeStatus() {
    takeStatus.idle = 0;
    if (!takeStatus.timer) takeStatus.timer = setInterval(takeStatusTick, 2500);
    takeStatusTick();
  }
  function fmtAgo(iso) { var s = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000)); return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); }
  function takeStatusTick() {
    var p = state.currentProject;
    if (!p || !state.tenantId) return;
    api('/take-status/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(p.project_id)).then(function(r) {
      var jobs = (r && r.jobs) || [], errors = (r && r.errors) || [];
      // A running recast is work on this film too (the pill keeps its count).
      if (r && r.recast) jobs = jobs.concat([{ kind: 'recast', raw: 'recast', recast: r.recast, started_at: r.recast.started_at }]);
      if (jobs.length) takeStatus.idle = 0; else takeStatus.idle++;
      if (takeStatus.timer && takeStatus.idle >= 3) { clearInterval(takeStatus.timer); takeStatus.timer = null; }
      // A recast that failed is an error on the pill, not "Done".
      var rf = r && r.recast_failed;
      if (rf && !jobs.length) errors = errors.concat([{ kind: 'recast', raw: 'recast', at: rf.at, message: rf.error, actor: rf.actor }]);
      renderTakeStatus(jobs, errors);
    }).catch(function() {});
  }
  function sceneRange(sc) {
    var xs = (sc || []).slice().sort(function(x, y) { return x - y; });
    if (!xs.length) return '';
    if (xs.length === 1) return 'scene ' + (xs[0] + 1);
    var contiguous = xs[xs.length - 1] - xs[0] === xs.length - 1;
    return 'scenes ' + (contiguous ? (xs[0] + 1) + '\u2013' + (xs[xs.length - 1] + 1) : xs.map(function(x) { return x + 1; }).join(', '));
  }
  function jobPillHide() {
    var pill = document.getElementById('job-pill');
    if (pill) { pill.className = ''; pill.innerHTML = ''; }
    document.body.classList.remove('has-job-pill');
  }
  function renderTakeStatus(jobs, errors) {
    var pill = document.getElementById('job-pill');
    if (!pill) return;
    var dismissed = takeStatus.dismissed || {};
    var err = errors.filter(function(e) { return !dismissed[e.raw + e.at]; })[0];
    if (jobs.length) {
      takeStatus.wasBusy = true;
      var parts = jobs.map(function(j) {
        takeStatus.seen[j.raw + j.kind] = true;
        if (j.kind === 'recast') {
          var rr = j.recast, who = (pf.data ? (pfActor(rr.actor) || {}).name : '') || String(rr.actor || '').replace(/-/g, ' ');
          return 'Recasting as ' + escHtml(who) + ' \u2014 <b>' + rr.done + ' of ' + rr.total + '</b> takes \u00b7 ' + fmtAgo(rr.started_at) + (rr.eta_seconds != null ? ' \u00b7 ' + rcLeft(rr.eta_seconds) : '');
        }
        var what = j.kind === 'grade' ? 'Applying the look' + (j.what && j.what.length ? ' (' + j.what.join(' \u00b7 ') + ')' : '')
          : ((j.what || []).indexOf('alpha') >= 0 && (j.what || []).indexOf('blur') < 0 ? 'Cutting you out' : 'Blurring the background');
        return escHtml(what) + (j.scenes && j.scenes.length ? ' \u2014 ' + sceneRange(j.scenes) : '') + (typeof j.pct === 'number' ? ' \u00b7 <b>' + j.pct + '%</b>' : '') + ' \u00b7 ' + fmtAgo(j.started_at);
      });
      var pct = jobs.filter(function(j) { return typeof j.pct === 'number'; }).map(function(j) { return j.pct; })[0];
      var rcJob = jobs.filter(function(j) { return j.kind === 'recast'; })[0];
      if (pct === undefined && rcJob && rcJob.recast.total) pct = Math.round((rcJob.recast.done / rcJob.recast.total) * 100);
      pill.className = 'show';
      pill.innerHTML = '<span class="jp-dot"></span>' + parts.join(' &nbsp;\u00b7&nbsp; ') +
        (jobs.some(function(j) { return j.kind !== 'recast'; }) ? '<span class="jp-note">edits to this take wait their turn</span>' : '') +
        (typeof pct === 'number' ? '<span class="jp-bar" style="width:' + pct + '%"></span>' : '');
      document.body.classList.add('has-job-pill');
      return;
    }
    if (err) {
      pill.className = 'show err';
      takeStatus.wasBusy = false;   // a failure is the outcome: no "Done" after it is dismissed
      var errWhat = err.kind === 'recast' ? 'The recast as ' + ((pf.data ? (pfActor(err.actor) || {}).name : '') || String(err.actor || '').replace(/-/g, ' ')) + ' failed'
        : err.kind === 'matte' ? 'The background copy failed' : 'The re-grade failed';
      pill.innerHTML = escHtml(errWhat + (err.scenes && err.scenes.length ? ' (' + sceneRange(err.scenes) + ')' : '') + ': ' + String(err.message || '').slice(0, 160)) +
        (err.kind === 'recast' ? '' : '<a class="jp-retry">Retry</a>') + '<a class="jp-close">Dismiss</a>';
      document.body.classList.add('has-job-pill');
      pill.querySelector('.jp-close').addEventListener('click', function() { takeStatus.dismissed = takeStatus.dismissed || {}; takeStatus.dismissed[err.raw + err.at] = true; jobPillHide(); });
      if (pill.querySelector('.jp-retry')) pill.querySelector('.jp-retry').addEventListener('click', function() {
        var p = state.currentProject, si = (err.scenes || [0])[0], tk = sceneTakeFor(si) || {};
        var comp0 = ((p.scenes[si] || {}).components || []).filter(function(c) { return c && c.type === 'video' && c.data && (c.data.src === 'speaker' || c.data.src === 'speaker-alpha'); })[0];
        var req = err.kind === 'matte'
          ? api('POST', '/speaker-background/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(p.project_id), { scene_index: si, background: (comp0 && comp0.data.background) || 'blur' })
          : api('POST', '/take-look/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(p.project_id), tk.look === 'soft' ? { scene_index: si, look: 'soft', strength: typeof tk.soft_strength === 'number' ? tk.soft_strength : 0.5 } : { scene_index: si, look: 'natural' });
        pill.innerHTML = 'Retrying\u2026';
        req.then(function() { watchTakeStatus(); }).catch(function(e) { studioStatus('Retry: ' + (e.message || String(e)), 'err'); });
      });
      return;
    }
    if (takeStatus.wasBusy) {
      takeStatus.wasBusy = false;
      pill.className = 'show done';
      pill.innerHTML = '\u2713 Done \u2014 the preview has the new version.';
      document.body.classList.add('has-job-pill');
      setTimeout(function() { if (pill.className === 'show done') jobPillHide(); }, 4500);
      return;
    }
    if (pill.className.indexOf('done') < 0) jobPillHide();
  }
  function getSpeakerClipUrl() {
    var project = state.currentProject;
    if (!project || !project.speaker_track || !project.speaker_track.clips || !project.speaker_track.clips.length) return null;
    return speakerClipUrlOf(project.speaker_track.clips[0].source);
  }
  // The speaker clip under a FILM time. One continuous track: clips[0] from
  // film time 0 at its trim. Per-scene takes (clips carry scene_index): the
  // scene's own clip, whose trim_start is that scene's film start; a scene
  // with no take has no camera. Mirrors speakerClipForScene on the server.
  // The newest take recorded for a scene (the one its clip plays).
  function sceneTakeFor(si) {
    var takes = ((state.currentProject && state.currentProject.takes) || []).filter(function(t) { return t.scene_index === si; });
    return takes.length ? takes[takes.length - 1] : null;
  }
  function speakerClipForTime(time) {
    var project = state.currentProject;
    var clips = (project && project.speaker_track && project.speaker_track.clips) || [];
    if (!clips.length) return null;
    var perScene = clips.some(function(c) { return c.scene_index !== undefined && c.scene_index !== null; });
    var c, sceneStart = 0;
    if (!perScene) {
      c = clips[0];
    } else {
      var info = compositeSceneForTime(time);
      var si = info && info.index >= 0 ? info.index : 0;
      c = clips.filter(function(x) { return x.scene_index === si; })[0];
      if (!c) return null;
      sceneStart = sceneStartFor(si);
    }
    var url = speakerClipUrlOf(c.source);
    if (!url) return null;
    return {
      url: url,
      trimStart: c.trim_start != null ? c.trim_start : (c.start || 0),
      trimEnd: c.trim_end != null ? c.trim_end : Infinity,
      sceneStart: sceneStart
    };
  }
  // The end of a scene's own take window (per-scene speaker track), by scene id.
  function speakerTrimEndForScene(sceneId) {
    var project = state.currentProject;
    var si = ((project && project.scenes) || []).findIndex(function(s) { return s.id === sceneId; });
    var c = (((project && project.speaker_track && project.speaker_track.clips) || []).filter(function(x) { return x.scene_index === si; }))[0];
    return c && c.trim_end != null ? c.trim_end : Infinity;
  }
  function speakerTrackIsPerScene() {
    var project = state.currentProject;
    var clips = (project && project.speaker_track && project.speaker_track.clips) || [];
    return clips.some(function(c) { return c.scene_index !== undefined && c.scene_index !== null; });
  }
  // The scene's own camera inside the composite (a scene with camera moves).
  function sceneHasRigCamera(si) {
    try {
      var doc = els.previewIframe.contentDocument;
      return !!(doc && doc.querySelector('.mp-scene[data-scene-index="' + si + '"] #__mp_speaker_rig'));
    } catch (e) { return false; }
  }
  // Within a few seconds of the next scene, load ITS take into the standby
  // element and park it at the trim, so the cut swaps elements instead of
  // reloading one (measured: a blank flash at every cut).
  function preloadNextSpeakerClip(time) {
    var sby = els.speakerBg2;
    if (!sby || !speakerTrackIsPerScene()) return;
    var info = compositeSceneForTime(time);
    var nextStart = sceneStartFor(info.index + 1);
    if (!(nextStart > time) || nextStart - time > 4) return;
    var nx = speakerClipForTime(nextStart + 0.01);
    if (!nx) return;
    var base = nx.url.split('/').pop();
    if (sby.src && sby.src.indexOf(base) >= 0) {
      // Same file, new start (the take was trimmed): park it again.
      if (sby._mpTrim !== nx.trimStart && sby.paused && sby.readyState >= 1) { try { sby.currentTime = nx.trimStart; sby._mpTrim = nx.trimStart; } catch (eR) {} }
      return;
    }
    sby.muted = true;
    sby.src = nx.url;
    sby._mpTrim = nx.trimStart;
    sby.addEventListener('loadedmetadata', function() { try { sby.currentTime = nx.trimStart; } catch (eS) {} }, { once: true });
    sby.load();
  }
  // Film time <-> source time of the ACTIVE speaker clip.
  function speakerSourceTime(time) { return (time - (state.speakerSceneStart || 0)) + (state.speakerTrimStart || 0); }
  function speakerFilmTime(srcTime) { return (state.speakerSceneStart || 0) + (srcTime - (state.speakerTrimStart || 0)); }

  // Robust "is this video the speaker?" check. The naive /speaker/ test only
  // catches the __mp_speaker_base underlay; a PiP bound to the speaker resolves
  // to the camera's real filename (e.g. camera.mp4), which has no "speaker" in
  // its src -- so also match the actual speaker clip by url/basename. Without
  // this the PiP camera shows as a SECOND editable video in the media lane.
  function isSpeakerVideoSrc(src) {
    if (!src) return false;
    if (/speaker/i.test(src)) return true;
    var project = state.currentProject;
    var clips = (project && project.speaker_track && project.speaker_track.clips) || [];
    for (var i = 0; i < clips.length; i++) {
      var spk = speakerClipUrlOf(clips[i].source);
      if (!spk) continue;
      var base = spk.split('/').pop();
      if (src === spk || (!!base && src.indexOf(base) >= 0)) return true;
      // The take as a layer: its alpha copy plays INSIDE the scene and is
      // the same take -- synced to the speaker clock, never a media file.
      var alp = clips[i].alpha ? speakerClipUrlOf(clips[i].alpha) : null;
      var abase = alp ? alp.split('/').pop() : null;
      if (alp && (src === alp || (!!abase && src.indexOf(abase) >= 0))) return true;
    }
    return false;
  }

  function isSpeakerScene(sceneIndex) {
    var project = state.currentProject;
    if (!project || !project.scenes || !project.speaker_track) return false;
    var scene = project.scenes[sceneIndex];
    if (!scene) return false;
    // Mirror the RENDER's rule: on a speaker project, every scene composites
    // over the live camera unless it explicitly opts out. (Requiring === true
    // hid the camera on every scene, since the pipeline leaves the field
    // unset -- the composite showed overlays floating on a blank background.)
    return scene.transparent_background !== false;
  }




  // ── Camera moves: direct manipulation (click a point at a time) ──
  // Deterministic data -> the assembler applies it as GSAP; no prompting.
  function currentSceneEntry() {
    var p = state.currentProject;
    if (!p || state.currentSceneIndex < 0) return null;
    return p.scenes[state.currentSceneIndex] || null;
  }

  // Scene start on the master clock: composite meta when available (includes
  // transition insertions), plain duration sum otherwise.
  function sceneStartFor(index) {
    try {
      var meta = els.previewIframe.contentWindow.__MP_SCENE_META;
      if (meta && meta[index]) return meta[index].start;
    } catch (e) {}
    return sceneOffset(index);
  }

  // The scene's "screencast": its largest non-speaker video. Mirrors how the
  // runtime rig resolves target:"screencast", so what the UI offers is what
  // the saved move will actually do.
  // All zoomable videos in a scene (anything but the shell's speaker
  // underlay). A scene can hold several -- side-by-side demos, a PiP -- and
  // each is an independent "zoom inside" target.
  function sceneVideos(doc, sceneId) {
    try {
      var root = (sceneId && doc.querySelector('.mp-scene[data-scene-id="' + sceneId + '"]')) || doc.body;
      var out = [];
      var vids = root.querySelectorAll('video');
      for (var i = 0; i < vids.length; i++) {
        if (vids[i].id === '__mp_speaker_base') continue;
        // Derived mirrors (callout clones) are synced playback copies of a
        // base video -- one LOGICAL media, so editing surfaces skip them.
        if (vids[i].getAttribute('data-mp-derived')) continue;
        out.push(vids[i]);
      }
      return out;
    } catch (e) { return []; }
  }

  // A stable target for one specific video: a src-filename selector the
  // runtime rig can resolve ("video[src*=\\"demo.mp4\\"]"). Falls back to the
  // legacy "screencast" semantic (largest non-speaker video) for videos
  // without a usable src.
  function videoTargetFor(v) {
    var src = (v.getAttribute('src') || '').split('?')[0];
    var base = src.split('/').pop() || '';
    base = base.replace(/["'\\\\\\]]/g, '');
    if (base) return 'video[src*="' + base + '"]';
    return 'screencast';
  }

  function videoLabelFor(v) {
    var src = (v.getAttribute('src') || '').split('?')[0];
    return src.split('/').pop() || 'video';
  }

  // The video the selected element refers to: the element itself, a wrapper
  // around exactly that video, or something sitting on top of it.
  function videoForSelection(sel) {
    if (!sel || !sel._el || !sel._doc) return null;
    var vids = sceneVideos(sel._doc, sel.sceneId || (currentSceneEntry() || {}).id);
    if (!vids.length) return null;
    var el = sel._el;
    if (el.tagName === 'VIDEO') return el.id === '__mp_speaker_base' ? null : el;
    var contained = vids.filter(function(v) { return el.contains(v); });
    if (contained.length === 1) return contained[0];
    try {
      var er = el.getBoundingClientRect();
      var ecx = er.left + er.width / 2, ecy = er.top + er.height / 2;
      var best = null, bestA = Infinity;
      vids.forEach(function(v) {
        var r = v.getBoundingClientRect();
        if (ecx >= r.left && ecx <= r.right && ecy >= r.top && ecy <= r.bottom) {
          var a = r.width * r.height;
          if (a < bestA) { bestA = a; best = v; }
        }
      });
      return best;
    } catch (e) { return null; }
  }

  // The video a drawn box lands in (box center inside the video's rect;
  // smallest such video wins so a PiP over a screencast picks the PiP).
  function videoForBox(doc, sceneId, boxPx) {
    var vids = sceneVideos(doc, sceneId);
    var cx = boxPx.left + boxPx.width / 2, cy = boxPx.top + boxPx.height / 2;
    var best = null, bestA = Infinity, bestRect = null;
    vids.forEach(function(v) {
      try {
        var r = v.getBoundingClientRect();
        if (cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom) {
          var a = r.width * r.height;
          if (a < bestA) { bestA = a; best = v; bestRect = r; }
        }
      } catch (e) {}
    });
    return best ? { video: best, rect: bestRect } : null;
  }

  function camMoveDesc(m) {
    return (m.target === 'screencast' ? 'screencast ' : (m.target ? 'in-video ' : '')) + (m.type || 'zoom')
      + (m.type === 'pan' ? ' (at current zoom)' : (m.w ? ' [box ' + m.w + '\u00d7' + m.h + '%]' : (m.scale ? ' ' + m.scale + '\u00d7' : '')))
      + ' @' + (m.at != null ? Number(m.at).toFixed(1) : '?') + 's'
      + ' \u2192 (' + Math.round(m.x || 50) + '%, ' + Math.round(m.y || 50) + '%)'
      + (m['return'] ? ' \u21a9' : '');
  }

  // Camera moves live on the scrubber: one pill per move, across ALL scenes.
  // Clicking a pill opens the editor popover (edit / preview / delete).
  // The EFFECTS LANE (name kept for its call sites): every zoom / pan /
  // rotate / callout as a DURATION block. A camera move holds until the
  // next move in its scene (or the scene end); a reset is a thin end-cap;
  // callouts carry their own dur. Clicking a block opens the same editor
  // the old pills did.
  function renderCamPills() {
    var wrap = document.getElementById('fx-lane');
    if (!wrap) return;
    wrap.innerHTML = '';
    wireFxLaneAdd();
    var p = state.currentProject;
    var total = state.totalDuration || calcTotalDuration();
    if (!p || !p.scenes || !(total > 0)) return;
    var glyph = { zoom: '\u2922', pan: '\u2194', rotate: '\u21BB', reset: '\u21A9' };
    // Blocks are COLLECTED, then laid out: effects are peers that may run
    // at the same time, and overlapping blocks split the bar height (1/n
    // each) so two parallel effects read as two parallel bars in the lane.
    var segs = [];
    function block(from, to, cls, text, title, onClick) {
      segs.push({ from: from, to: to, cls: cls, text: text, title: title, onClick: onClick });
    }
    function placeSegs() {
      segs.sort(function(a, b) { return a.from - b.from || a.to - b.to; });
      var EPS = 0.05;
      var clusterEnd = -1, cluster = [];
      function flushCluster() {
        if (!cluster.length) return;
        var rowEnds = [];
        cluster.forEach(function(s) {
          var r = 0;
          while (r < rowEnds.length && rowEnds[r] > s.from + EPS) r++;
          s.row = r;
          rowEnds[r] = Math.max(rowEnds[r] || 0, s.to);
        });
        cluster.forEach(function(s) { s.rows = rowEnds.length; });
        cluster = [];
      }
      segs.forEach(function(s) {
        if (s.from > clusterEnd - EPS) flushCluster();
        cluster.push(s);
        clusterEnd = Math.max(clusterEnd, s.to);
      });
      flushCluster();
      segs.forEach(function(s) {
        var b = document.createElement('div');
        b.className = 'fx-seg ' + s.cls + (s.rows > 1 ? ' fx-thin' : '');
        b.textContent = s.text;
        b.style.left = ((s.from / total) * 100).toFixed(2) + '%';
        b.style.width = Math.max(0.4, (((s.to - s.from) / total) * 100)).toFixed(2) + '%';
        if (s.rows > 1) {
          var hh = 26 / s.rows;
          b.style.top = (3 + s.row * hh).toFixed(1) + 'px';
          b.style.height = (hh - 1).toFixed(1) + 'px';
          b.style.lineHeight = Math.max(8, hh - 3).toFixed(0) + 'px';
        }
        b.title = s.title;
        b.addEventListener('click', function(ev) { ev.stopPropagation(); s.onClick(b); });
        wrap.appendChild(b);
      });
    }
    p.scenes.forEach(function(scene, si) {
      var sceneStart = sceneStartFor(si);
      var dur = scene.duration_seconds || 5;
      var raw = scene.camera_moves || [];
      var moves = raw.slice().sort(function(a, b) { return (a.at || 0) - (b.at || 0); });
      moves.forEach(function(m) {
        var mi = raw.indexOf(m);
        var from = sceneStart + (m.at || 0);
        var to;
        var holdNote;
        var open = false;
        if (m.type === 'reset') {
          to = from + 0.001; // end-cap: rendered at minimum width
          holdNote = 'release the camera';
        } else if (m.return) {
          // A returning move has a real arc: ease in + hold + ease back.
          var easeS = (m.duration != null ? Number(m.duration) : 1);
          to = from + easeS + (m.hold != null ? Number(m.hold) : 0) + easeS;
          holdNote = 'eases in ' + easeS.toFixed(1) + 's, holds ' + (m.hold != null ? Number(m.hold).toFixed(1) : '0.0') + 's, returns';
        } else {
          // No return: the effect stays applied -- open-ended until the
          // next move takes over or the scene ends (drawn with a fade).
          var next = moves.filter(function(n) { return (n.at || 0) > (m.at || 0) + 0.01; })[0];
          to = sceneStart + (next ? (next.at || 0) : dur);
          open = true;
          holdNote = 'no return \u2014 stays applied until ' + (next ? ('the next move at ' + (next.at || 0).toFixed(1) + 's') : 'the scene ends');
        }
        to = Math.min(to, sceneStart + dur);
        block(from, to, 'fx-' + m.type + (open ? ' fx-open' : ''),
          (glyph[m.type] || '\u2922') + ' ' + (m.type || 'zoom'),
          'Scene ' + (si + 1) + ': ' + camMoveDesc(m) + ' \u2014 ' + holdNote + '. Click to edit.',
          function(el2) { camPopOpen(si, mi, el2); });
      });
      (scene.components || []).forEach(function(comp) {
        if (comp.type !== 'screencast-frame' || !comp.data || !Array.isArray(comp.data.callouts)) return;
        comp.data.callouts.forEach(function(c, ci) {
          var from = sceneStart + (c.at || 0);
          var to = from + (c.dur || 5);
          block(from, Math.min(sceneStart + dur, to), 'fx-callout',
            '\u2299 callout',
            'Scene ' + (si + 1) + ': callout [' + Math.round(c.w) + '\u00D7' + Math.round(c.h) + '%] @' + Number(c.at || 0).toFixed(1) + 's for ' + Number(c.dur || 5).toFixed(1) + 's. Click to edit.',
            function(el2) { coPopOpen(si, comp.id, ci, el2); });
        });
      });
      // Sound cues: a block from the moment it plays, as long as it rings.
      (scene.sfx || []).forEach(function(cue, ci) {
        var from = sceneStart + (Number(cue.at) || 0);
        var len = Math.max(0.35, Number(cue.duration) || 0.5);
        block(from, Math.min(from + len, sceneStart + dur + len), 'fx-sfx',
          '\u{1F514} ' + sfxName(cue.id),
          'Scene ' + (si + 1) + ': ' + sfxName(cue.id) + ' @' + (Number(cue.at) || 0).toFixed(1) + 's' +
            (cue.anchor && cue.anchor.word ? ' (on \u201c' + cue.anchor.word + '\u201d)' : '') + '. Click to change, move or delete.',
          function(el2) { sfxPopOpen(si, ci, el2); });
      });
      // Chapter cards: title overlays from the narration-track component.
      // The spine drafts them; these blocks are how the user OWNS them.
      (scene.components || []).forEach(function(comp) {
        if (comp.type !== 'narration-track' || !comp.data || !Array.isArray(comp.data.chapters)) return;
        comp.data.chapters.forEach(function(ch, ci) {
          if (!ch || typeof ch.at !== 'number') return;
          var from = sceneStart + ch.at;
          var hold = (typeof ch.dur === 'number' && ch.dur >= 0.5) ? ch.dur : 2.2;
          block(from, Math.min(sceneStart + dur, from + hold + 0.4), 'fx-chap',
            '⚑ ' + (ch.title || 'Chapter'),
            'Scene ' + (si + 1) + ': chapter card "' + (ch.title || '') + '" @' + Number(ch.at).toFixed(1) + 's, shows ' + hold.toFixed(1) + 's. Click to rename, retime, or delete.',
            function(el2) { chapPopOpen(si, comp.id, ci, el2); });
        });
      });
    });
    placeSegs();
  }

  // ── SOUND CUES on the Effects lane (core/scene-sfx.ts) ──
  // A ding as a notification lands, a thud as a stamp hits: point sounds tied
  // to a moment, edited like the zooms beside them. Saved per scene through
  // /api/scene-sfx (built scene + board), word times resolved server-side.
  var sfxOptionsCache = null;
  function sfxOptions() {
    if (sfxOptionsCache) return Promise.resolve(sfxOptionsCache);
    var p = state.currentProject;
    return api('/sfx-options/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(p.project_id)).then(function(r) {
      sfxOptionsCache = ((r && r.house) || []).concat((r && r.generated) || [], (r && r.freesound) || []);
      return sfxOptionsCache;
    });
  }
  function sfxName(id) { return String(id || '').replace(/^house-/, '').replace(/^freesound-/, 'sound '); }
  function sceneWords(si) {
    var p = state.currentProject;
    var s = p && p.scenes && p.scenes[si];
    var sb = p && p.storyboard && p.storyboard.scenes && p.storyboard.scenes[si];
    var text = (sb && sb.voiceover_text) || (s && s.audio_hints && s.audio_hints.voiceover_text) || '';
    return String(text).replace(/\\(pause\\)/gi, ' ').split(/\\s+/).map(function(w) {
      return w.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9']+$/g, '');
    }).filter(Boolean);
  }
  function sceneIndexAt(t) {
    var p = state.currentProject;
    var n = (p && p.scenes || []).length, hit = 0;
    for (var i = 0; i < n; i++) if (sceneStartFor(i) <= t + 0.001) hit = i;
    return hit;
  }
  // A cue as it goes back to the server: its sound, level, time (or word,
  // with the anchor's occurrence/edge/offset), and its job and landing.
  function keepCue(c) {
    var keep = { id: c.id, volume: c.volume, at: c.anchor ? { word: c.anchor.word, occurrence: c.anchor.occurrence, edge: c.anchor.edge, offset: c.anchor.offset } : c.at };
    if (keep.at && typeof keep.at === 'object') Object.keys(keep.at).forEach(function(k) { if (keep.at[k] == null) delete keep.at[k]; });
    if (c.role) keep.role = c.role;
    if (c.lands) keep.lands = true;
    return keep;
  }
  function saveSceneSfx(si, next) {
    var p = state.currentProject;
    studioStatus('Saving sound…');
    return api('POST', '/scene-sfx/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(p.project_id),
      { scene_index: si, sfx: next }).then(function(r) {
      if (r && Array.isArray(r.sfx)) {
        if (r.sfx.length) p.scenes[si].sfx = r.sfx; else delete p.scenes[si].sfx;
      }
      initAudio();
      renderCamPills();
      applyLaneLayout(laneLayout());
      studioStatus('Sound saved', 'ok');
    }).catch(function(e) { studioStatus('Could not save the sound: ' + (e.message || e), 'err'); });
  }
  function sfxPopOpen(si, ci, anchorEl, atGuess) {
    var p = state.currentProject;
    var scene = p && p.scenes && p.scenes[si];
    var pop = document.getElementById('cam-pop');
    if (!scene || !pop) return;
    camPopClose();
    rvPopClose();
    if (anchorEl && anchorEl.classList) anchorEl.classList.add('active');
    var list = (scene.sfx || []).slice();
    var isNew = ci < 0;
    var cue = isNew ? { at: Math.max(0, Math.round((atGuess || 0) * 10) / 10), id: 'house-ding', volume: 0.8 } : list[ci];
    var sdur = scene.duration_seconds || 5;
    var words = sceneWords(si);
    var wordSel = cue.anchor && cue.anchor.word ? cue.anchor.word : '';
    var vol = Math.round(((cue.volume != null ? cue.volume : 0.8)) * 100);
    pop.innerHTML =
      '<div class="sp-head"><span class="sp-title"><b>\u{1F514} Sound</b> — scene ' + (si + 1) + '</span>' +
      '<button class="sp-x" id="sfx-x" title="Close (Esc)">✕</button></div>' +
      '<div class="sp-fields"><label style="flex:1;">sound <select id="sfx-id" style="width:100%;"><option>Loading…</option></select></label>' +
        '<button class="rv-go secondary" id="sfx-play" style="flex:0 0 auto;width:40px;padding:0;" title="Hear it">▶</button></div>' +
      '<div class="sp-fields">' +
        '<label>on word <select id="sfx-word"><option value="">(a time)</option>' +
          words.map(function(w) { return '<option' + (w === wordSel ? ' selected' : '') + '>' + escHtml(w) + '</option>'; }).join('') +
        '</select></label>' +
        '<label>at <input id="sfx-at" type="number" min="0" max="' + escAttr(String(sdur)) + '" step="0.1" value="' + escAttr(String(cue.at || 0)) + '">s</label>' +
      '</div>' +
      '<div class="sp-fields"><label style="flex:1;">volume <input id="sfx-vol" type="range" min="0" max="100" step="5" value="' + vol + '" style="width:100%;"></label></div>' +
      '<div class="sp-row">' +
        (isNew ? '' : '<button class="rv-go secondary" id="sfx-del" style="flex:0 0 auto;color:var(--destructive);border-color:var(--red-300);">Delete</button>') +
        '<button class="rv-go" id="sfx-save" style="flex:1;">' + (isNew ? 'Add sound' : 'Save') + '</button></div>';
    pop.style.display = 'block';
    var pr = anchorEl && anchorEl.getBoundingClientRect ? anchorEl.getBoundingClientRect() : { left: window.innerWidth / 2, width: 0, top: window.innerHeight / 2, bottom: window.innerHeight / 2 };
    var pw = pop.offsetWidth || 300, ph = pop.offsetHeight || 200;
    pop.style.left = Math.max(8, Math.min(pr.left + pr.width / 2 - pw / 2, window.innerWidth - pw - 8)) + 'px';
    var py = pr.top - ph - 10;
    pop.style.top = (py < 8 ? pr.bottom + 10 : py) + 'px';
    var sel = document.getElementById('sfx-id');
    var opts = [];
    sfxOptions().then(function(list2) {
      opts = list2 || [];
      sel.innerHTML = opts.map(function(o) {
        return '<option value="' + escAttr(o.id) + '"' + (o.id === cue.id ? ' selected' : '') + '>' + escHtml(o.title || sfxName(o.id)) + '</option>';
      }).join('');
      if (!opts.some(function(o) { return o.id === cue.id; })) {
        sel.insertAdjacentHTML('afterbegin', '<option value="' + escAttr(cue.id) + '" selected>' + escHtml(sfxName(cue.id)) + '</option>');
      }
    }).catch(function() { sel.innerHTML = '<option value="' + escAttr(cue.id) + '">' + escHtml(sfxName(cue.id)) + '</option>'; });
    document.getElementById('sfx-x').addEventListener('click', camPopClose);
    var preview = null;
    document.getElementById('sfx-play').addEventListener('click', function() {
      var o = opts.filter(function(x) { return x.id === sel.value; })[0];
      var url = (o && o.preview_url) || cue.src;
      if (!url) return;
      try { if (preview) preview.pause(); preview = new Audio(resolveAudioUrl(url)); preview.volume = parseInt(document.getElementById('sfx-vol').value, 10) / 100; preview.play(); } catch (e) {}
    });
    document.getElementById('sfx-word').addEventListener('change', function() {
      document.getElementById('sfx-at').disabled = !!this.value;
    });
    document.getElementById('sfx-at').disabled = !!wordSel;
    document.getElementById('sfx-save').addEventListener('click', function() {
      var w = document.getElementById('sfx-word').value;
      var atV = parseFloat(document.getElementById('sfx-at').value);
      var next = { id: sel.value, volume: parseInt(document.getElementById('sfx-vol').value, 10) / 100 };
      next.at = w ? '@' + w : Math.max(0, Math.min(sdur, isNaN(atV) ? 0 : atV));
      // A cue keeps its JOB and its landing while its sound stays the same
      // (core/scene-sfx.ts); picking another sound makes it a plain cue.
      var was = !isNew ? list[ci] : null;
      if (was && was.lands) next.lands = true;
      if (was && was.role && sel.value === was.id) next.role = was.role;
      var out = list.map(keepCue);
      if (isNew) out.push(next); else out[ci] = next;
      camPopClose();
      saveSceneSfx(si, out);
    });
    var delBtn = document.getElementById('sfx-del');
    if (delBtn) delBtn.addEventListener('click', function() {
      var out = list.filter(function(_, k) { return k !== ci; }).map(keepCue);
      camPopClose();
      saveSceneSfx(si, out);
    });
  }
  // An empty spot on the Effects row: the playhead goes there and the Sound
  // editor opens at that moment (blocks keep their own clicks).
  function wireFxLaneAdd() {
    var lane = document.getElementById('fx-lane');
    if (!lane || lane._sfxWired) return;
    lane._sfxWired = true;
    lane.title = 'Click an empty spot to add a sound here';
    lane.addEventListener('click', function(ev) {
      if (ev.target !== lane) return;
      var total = state.totalDuration || calcTotalDuration();
      var r = lane.getBoundingClientRect();
      if (!(total > 0) || !(r.width > 0)) return;
      var t = Math.max(0, Math.min(total, (ev.clientX - r.left) / r.width * total));
      if (els.slider) { els.slider.value = String(Math.round(t / total * 1000)); scrub(parseFloat(els.slider.value)); }
      var si = sceneIndexAt(t);
      var mark = document.createElement('span');
      mark.style.cssText = 'position:absolute;top:0;width:1px;height:100%;left:' + ((t / total) * 100).toFixed(2) + '%';
      lane.appendChild(mark);
      sfxPopOpen(si, -1, mark, t - sceneStartFor(si));
    });
  }
  // The Effects lane's own add: a sound at the playhead.
  function sfxAddAtPlayhead(anchorEl) {
    var p = state.currentProject;
    if (!p || !p.scenes || !p.scenes.length) return;
    var t = state.masterTime || 0;
    var si = sceneIndexAt(t);
    sfxPopOpen(si, -1, anchorEl, t - sceneStartFor(si));
  }

  // ── Callout editor popover (opens from a scrubber pill) ──
  function coPopOpen(si, compId, ci, pill) {
    var p = state.currentProject;
    var scene = p && p.scenes && p.scenes[si];
    var comp = null;
    if (scene) (scene.components || []).forEach(function(c) { if (c.id === compId) comp = c; });
    var co = comp && comp.data && Array.isArray(comp.data.callouts) && comp.data.callouts[ci];
    var pop = document.getElementById('cam-pop');
    if (!co || !pop) return;
    camPopClose();
    pill.classList.add('active');
    var sdur = scene.duration_seconds || 5;
    pop.innerHTML =
      '<div class="sp-head"><span class="sp-title"><b>Callout</b> — scene ' + (si + 1) + '</span>' +
      '<button class="sp-x" id="co-x" title="Close (Esc)">✕</button></div>' +
      '<div class="sp-fields">' +
        '<label>at <input id="co-at" type="number" min="0" max="' + escAttr('' + Math.max(0, sdur - 2).toFixed(1)) + '" step="0.1" value="' + escAttr('' + (co.at != null ? co.at : 0)) + '">s</label>' +
        '<label>hold <input id="co-dur" type="number" min="1.5" max="20" step="0.5" value="' + escAttr('' + (co.dur != null ? co.dur : 5)) + '">s</label>' +
        '<label title="Flight speed out and back">ease <input id="co-travel" type="number" min="0.35" max="2" step="0.05" value="' + escAttr('' + (co.travel || 0.9)) + '">s</label>' +
      '</div>' +
      '<div class="sp-fields">' +
        '<label>x <input id="co-xf" type="number" min="0" max="96" step="0.5" value="' + escAttr('' + (co.x || 0)) + '">%</label>' +
        '<label>y <input id="co-yf" type="number" min="0" max="96" step="0.5" value="' + escAttr('' + (co.y || 0)) + '">%</label>' +
        '<label>w <input id="co-wf" type="number" min="2" max="100" step="0.5" value="' + escAttr('' + (co.w || 30)) + '">%</label>' +
        '<label>h <input id="co-hf" type="number" min="2" max="100" step="0.5" value="' + escAttr('' + (co.h || 30)) + '">%</label>' +
      '</div>' +
      '<div class="sp-row">' +
        '<button class="rv-go secondary" id="co-del" style="flex:0 0 auto;">Delete</button>' +
        '<button class="rv-go" id="co-save" style="flex:1;">Save</button>' +
      '</div>';
    pop.style.display = 'block';
    var pr = pill.getBoundingClientRect();
    var pw = pop.offsetWidth || 280, ph = pop.offsetHeight || 180;
    var px = Math.max(8, Math.min(pr.left + pr.width / 2 - pw / 2, window.innerWidth - pw - 8));
    var py = pr.top - ph - 10;
    if (py < 8) py = pr.bottom + 10;
    pop.style.left = px + 'px';
    pop.style.top = py + 'px';
    document.getElementById('co-x').addEventListener('click', camPopClose);
    function num(id, fb) { var v = parseFloat(document.getElementById(id).value); return isNaN(v) ? fb : v; }
    document.getElementById('co-save').addEventListener('click', function() {
      var next = comp.data.callouts.slice();
      next[ci] = {
        at: Math.max(0, Math.min(sdur - 2, num('co-at', co.at || 0))),
        dur: Math.max(1.5, num('co-dur', co.dur || 5)),
        travel: Math.max(0.35, Math.min(2, num('co-travel', co.travel || 0.9))),
        x: num('co-xf', co.x || 0), y: num('co-yf', co.y || 0),
        w: num('co-wf', co.w || 30), h: num('co-hf', co.h || 30),
      };
      camPopClose();
      saveCalloutsData(si, comp, next);
    });
    document.getElementById('co-del').addEventListener('click', function() {
      var next = comp.data.callouts.slice();
      next.splice(ci, 1);
      camPopClose();
      saveCalloutsData(si, comp, next);
    });
  }

  // ── Chapter editor popover: the chapter card is a first-class edit --
  // rename / retime / resize / delete, saved to the narration-track
  // component's data. The spine only DRAFTS chapters; the chapters_edited
  // flag written here stops it from ever overwriting the user's list. ──
  function chapPopOpen(si, compId, ci, anchorEl) {
    var p = state.currentProject;
    var scene = p && p.scenes && p.scenes[si];
    var comp = null;
    if (scene) (scene.components || []).forEach(function(c) { if (c.id === compId) comp = c; });
    var chs = comp && comp.data && Array.isArray(comp.data.chapters) ? comp.data.chapters : null;
    var isNew = ci < 0;
    var ch = isNew
      ? { title: '', at: Math.max(0.2, Math.round(((state.masterTime || 0) - sceneStartFor(si)) * 10) / 10), dur: 2.2 }
      : (chs && chs[ci]);
    var pop = document.getElementById('cam-pop');
    if (!comp || !ch || !pop) return;
    camPopClose();
    rvPopClose();
    if (anchorEl && anchorEl.classList) anchorEl.classList.add('active');
    var sdur = scene.duration_seconds || 5;
    pop.innerHTML =
      '<div class="sp-head"><span class="sp-title"><b>⚑ Chapter</b> — scene ' + (si + 1) + '</span>' +
      '<button class="sp-x" id="chp-x" title="Close (Esc)">✕</button></div>' +
      '<div class="sp-fields"><label style="flex:1;">title <input id="chp-title" type="text" value="' + escAttr(ch.title || '') + '" placeholder="e.g. The Build" style="width:100%;"></label></div>' +
      '<div class="sp-fields">' +
        '<label>at <input id="chp-at" type="number" min="0.2" max="' + escAttr('' + Math.max(0.2, sdur - 1).toFixed(1)) + '" step="0.1" value="' + escAttr('' + (ch.at != null ? ch.at : 1)) + '">s</label>' +
        '<label>shows <input id="chp-dur" type="number" min="0.5" max="10" step="0.1" value="' + escAttr('' + (ch.dur != null ? ch.dur : 2.2)) + '">s</label>' +
      '</div>' +
      '<div class="sp-row">' +
      (isNew ? '' : '<button class="rv-go secondary" id="chp-del" style="flex:0 0 auto;color:var(--destructive);border-color:var(--red-300);">Delete</button>') +
      '<button class="rv-go" id="chp-save" style="flex:1;">' + (isNew ? 'Add chapter' : 'Save') + '</button></div>';
    pop.style.display = 'block';
    var pr = anchorEl && anchorEl.getBoundingClientRect
      ? anchorEl.getBoundingClientRect()
      : { left: window.innerWidth / 2 - 20, width: 40, top: window.innerHeight / 2, bottom: window.innerHeight / 2 };
    var pw = pop.offsetWidth || 280, ph = pop.offsetHeight || 170;
    var px = Math.max(8, Math.min(pr.left + pr.width / 2 - pw / 2, window.innerWidth - pw - 8));
    var py = pr.top - ph - 10;
    if (py < 8) py = pr.bottom + 10;
    pop.style.left = px + 'px';
    pop.style.top = py + 'px';
    document.getElementById('chp-x').addEventListener('click', camPopClose);
    function save(nextList, msg) {
      nextList.sort(function(a, b) { return a.at - b.at; });
      camPopClose();
      studioStatus(msg, '');
      comp.data = Object.assign({}, comp.data || {}, { chapters: nextList, chapters_edited: true });
      var patchPath = '/projects/' + state.tenantId + '/' + p.project_id + '/scenes/' + scene.id + '/components/' + comp.id;
      api('PATCH', patchPath, { data: { chapters: nextList, chapters_edited: true } }).then(function() {
        studioStatus('Chapters saved ✓ reloading preview…', 'ok');
        renderCamPills();
        startCompositePreview(p, { time: state.masterTime, sceneIndex: state.currentSceneIndex });
      }).catch(function(e) { studioStatus('Chapter save failed: ' + e.message, 'err'); });
    }
    document.getElementById('chp-save').addEventListener('click', function() {
      var title = (document.getElementById('chp-title').value || '').trim();
      if (!title) { studioStatus('Give the chapter a name.', 'warn'); return; }
      var at = parseFloat(document.getElementById('chp-at').value);
      var dr = parseFloat(document.getElementById('chp-dur').value);
      var entry = {
        title: title,
        at: isNaN(at) ? (ch.at || 1) : Math.max(0.2, Math.min(sdur - 1, at)),
        dur: isNaN(dr) ? 2.2 : Math.max(0.5, Math.min(10, dr)),
      };
      var next = (chs || []).slice();
      if (isNew) next.push(entry); else next[ci] = entry;
      save(next, isNew ? 'Adding chapter…' : 'Saving chapter…');
    });
    var del = document.getElementById('chp-del');
    if (del) del.addEventListener('click', function() {
      var next = (chs || []).slice();
      next.splice(ci, 1);
      save(next, 'Deleting chapter…');
    });
    var ti = document.getElementById('chp-title');
    ti.focus();
    ti.addEventListener('keydown', function(e) { if (e.key === 'Enter') document.getElementById('chp-save').click(); });
  }

  // ── Timelapse popover: create (from a suggestion or auto), resize, remove ──
  // The beat OWNS its film time: apply splices a matching silent gap into
  // the talk track, remove refunds it -- so resizing never desyncs anything.
  function tlPopOpen(si, tkey, tl, isNew, anchorEl) {
    var p = state.currentProject;
    var scene = p && p.scenes && p.scenes[si];
    var pop = document.getElementById('cam-pop');
    if (!scene || !pop) return;
    camPopClose();
    anchorEl.classList.add('active');
    var span = Math.max(0.1, tl.src_end - tl.src_start);
    pop.innerHTML =
      '<div class="sp-head"><span class="sp-title"><b>⏩ Timelapse</b> — scene ' + (si + 1) + '</span>' +
      '<button class="sp-x" id="tl-x" title="Close (Esc)">✕</button></div>' +
      '<div class="sp-region" style="margin-bottom:7px;">' + span.toFixed(0) + 's of footage plays as sampled frames with an elapsed-time clock — honest fast-forward, not a smear. The beat owns its film time: the talk track gets a matching silent gap.</div>' +
      '<div class="sp-fields"><label>plays in <input id="tl-out" type="number" min="1" max="60" step="0.5" value="' + escAttr('' + (tl.out_seconds || 5)) + '">s</label>' +
      '<span class="sp-title" id="tl-rate" style="opacity:0.7;"></span></div>' +
      '<div class="sp-row">' +
      (isNew ? '' : '<button class="rv-go secondary" id="tl-del" style="flex:0 0 auto;color:var(--destructive);border-color:var(--red-300);">Remove</button>') +
      '<button class="rv-go" id="tl-save" style="flex:1;">' + (isNew ? 'Make it a timelapse' : 'Save') + '</button></div>';
    pop.style.display = 'block';
    var pr = anchorEl.getBoundingClientRect();
    var pw = pop.offsetWidth || 280, ph = pop.offsetHeight || 180;
    var px = Math.max(8, Math.min(pr.left + pr.width / 2 - pw / 2, window.innerWidth - pw - 8));
    var py = pr.top - ph - 10;
    if (py < 8) py = pr.bottom + 10;
    pop.style.left = px + 'px';
    pop.style.top = py + 'px';
    function rateNote() {
      var o = parseFloat(document.getElementById('tl-out').value);
      if (!(o > 0)) o = tl.out_seconds || 5;
      document.getElementById('tl-rate').textContent = '≈ ' + fmtRate(span / o);
    }
    rateNote();
    document.getElementById('tl-out').addEventListener('input', rateNote);
    document.getElementById('tl-x').addEventListener('click', camPopClose);
    function post(body, msg) {
      camPopClose();
      studioStatus(msg, '');
      api('POST', '/timelapse/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(p.project_id), body)
        .then(function(r) {
          if (!r || r.ok === false) { studioStatus('Timelapse failed: ' + ((r && r.error) || 'unknown'), 'err'); return; }
          var res = r.result || {};
          studioStatus('⏩ ' + (body.action === 'remove' ? 'Timelapse removed' : 'Timelapse set') +
            (res.added_seconds ? ' — film ' + (res.added_seconds > 0 ? '+' : '') + Number(res.added_seconds).toFixed(1) + 's' : '') + ' ✓ reloading…', 'ok');
          afterSpeakerEdit({ project: r.project, bake_seam: res.gap_bake_at, restored_seconds: res.added_seconds },
            Math.max(0, (res.film_at || 0) - 1));
        })
        .catch(function(e) { studioStatus('Timelapse failed: ' + e.message, 'err'); });
    }
    document.getElementById('tl-save').addEventListener('click', function() {
      var o = parseFloat(document.getElementById('tl-out').value);
      if (!(o >= 1)) { studioStatus('Give the timelapse at least 1 second.', 'warn'); return; }
      post({ action: 'apply', scene_id: scene.id, key: tkey, src_start: tl.src_start, src_end: tl.src_end, out_seconds: o },
        'Building timelapse…');
    });
    var del = document.getElementById('tl-del');
    if (del) del.addEventListener('click', function() {
      post({ action: 'remove', scene_id: scene.id, key: tkey, src_start: tl.src_start }, 'Removing timelapse…');
    });
  }

  // ── Media lane: each scene video's source-map as blocks on the timeline ──
  // Color = rate (indigo 1x, amber fast, red turbo); hatched tail = freeze;
  // dashed block = untouched video (click to start editing it).
  function editForVideo(scene, v, vids) {
    var edits = scene.media_edits || {};
    var tkey = videoTargetFor(v);
    if (edits[tkey]) return { key: tkey, edit: edits[tkey] };
    // Legacy/semantic key: 'screencast' belongs to the largest non-speaker video.
    if (edits['screencast']) {
      var best = null, bestA = 0;
      vids.forEach(function(x) {
        if (isSpeakerVideoSrc(x.getAttribute('src') || '')) return;
        var r = x.getBoundingClientRect();
        if (r.width * r.height > bestA) { bestA = r.width * r.height; best = x; }
      });
      if (best === v) return { key: 'screencast', edit: edits['screencast'] };
    }
    return { key: tkey, edit: null };
  }

  // Post-reboot sanity: every saved media edit must actually be stamped on
  // its video. If the lane shows a map the runtime never attached (selector
  // no longer matches the file, or a stale key claimed the element first),
  // say so loudly instead of silently playing the wrong thing at 1x.
  //
  // Retried before it accuses: a single check 6s after boot lands while a
  // large later-scene video is still booting into the composite (an intro
  // bookend is ~6s, so the timer hit exactly at that seam) and cried wolf on
  // every project with a big screencast. Only a mismatch that PERSISTS
  // across three checks is a real detachment.
  function auditEdlStamps(attempt) {
    var p = state.currentProject;
    if (!p || !p.scenes || !state.compositeLoaded) return;
    var doc;
    try { doc = els.previewIframe.contentDocument; } catch (e) { return; }
    if (!doc) return;
    var bad = [];
    p.scenes.forEach(function(scene) {
      if (!scene.media_edits || !Object.keys(scene.media_edits).length) return;
      var vids = sceneVideos(doc, scene.id).filter(function(v) {
        if (isSpeakerVideoSrc(v.getAttribute('src') || '')) return false;
        // Callout clones are frozen still-frame copies inside .scf-callout --
        // they intentionally carry no EDL stamp and must not trip the audit.
        if (v.closest && v.closest('.scf-callout')) return false;
        return true;
      });
      vids.forEach(function(v) {
        var found = editForVideo(scene, v, vids);
        if (!found.edit || !found.edit.segments || !found.edit.segments.length) return;
        var raw = v.getAttribute('data-mp-edl');
        if (raw !== JSON.stringify(found.edit.segments)) bad.push(videoLabelFor(v));
      });
    });
    if (bad.length) {
      if ((attempt || 0) < 2) {
        setTimeout(function() { auditEdlStamps((attempt || 0) + 1); }, 5000);
        return;
      }
      try { console.warn('[edl] stamp mismatch on:', bad.join(', ')); } catch (e2) {}
      studioStatus('⚠ Media edit didn’t attach to ' + bad.join(', ') + ' — playback may ignore it. Try re-saving the edit on that video.', 'err');
    }
  }

  // Display rounding for playback rates: one decimal, integers bare, and
  // anything within a hair of 1x shows no label (it IS normal speed).
  function fmtRate(r) {
    var v = Math.round(r * 10) / 10;
    return (v === Math.round(v) ? Math.round(v) : v) + '\u00D7';
  }

  function renderMediaLane() {
    var wrap = document.getElementById('media-lane');
    if (!wrap) return;
    wrap.innerHTML = '';
    var p = state.currentProject;
    var total = state.totalDuration || calcTotalDuration();
    if (!p || !p.scenes || !(total > 0) || !state.compositeLoaded) return;
    var doc;
    try { doc = els.previewIframe.contentDocument; } catch (e) { return; }
    if (!doc) return;
    // The speaker's video rendering (camera bubble) is a FOLLOWER of the
    // speaker lane, not independent footage -- keep it off the SCREEN rows.
    var spkSrcs = (((p.speaker || {}).clips) || []).map(function(c) { return (c.source || '').split('/').pop(); }).filter(Boolean);
    p.scenes.forEach(function(scene, si) {
      var vids = sceneVideos(doc, scene.id).filter(function(v) {
        var src = v.getAttribute('src') || '';
        if (isSpeakerVideoSrc(src)) return false;
        if (spkSrcs.some(function(n) { return src.indexOf(n) !== -1; })) return false;
        if (v.closest && v.closest('.scf-callout')) return false;
        return true;
      });
      var sceneStart = sceneStartFor(si);
      var dur = scene.duration_seconds || 5;
      // One row PER independent video (followers/callout clones are already
      // filtered; the effects lane owns everything overlay-shaped). Multi-row
      // scenes are the side-by-side case: each piece of footage gets its own
      // editable timing row so the two can be aligned against each other.
      vids.slice(0, 4).forEach(function(v, row) {
        var found = editForVideo(scene, v, vids);
        var rowEl = document.createElement('div');
        rowEl.className = 'ml-row';
        rowEl.style.top = (2 + row * 26) + 'px';
        if (vids.length > 1) {
          // Filename tag so the rows are tellable-apart while aligning.
          var tag = document.createElement('span');
          tag.className = 'ml-row-tag';
          tag.textContent = videoLabelFor(v);
          tag.style.left = ((sceneStart / total) * 100).toFixed(2) + '%';
          rowEl.appendChild(tag);
        }
        function block(fromLocal, toLocal, cls, title, onClick, text) {
          var b = document.createElement('div');
          b.className = 'ml-seg ' + cls;
          if (text) b.textContent = text;
          b.style.left = (((sceneStart + fromLocal) / total) * 100).toFixed(2) + '%';
          b.style.width = Math.max(0.3, (((toLocal - fromLocal) / total) * 100)).toFixed(2) + '%';
          b.title = title;
          if (onClick) b.addEventListener('click', function(ev) { ev.stopPropagation(); onClick(b); });
          rowEl.appendChild(b);
          return b;
        }
        var label = videoLabelFor(v);
        if (!found.edit) {
          block(0, dur, 'r-plain', label + ' — untouched. Click to edit its timing.', function(el2) {
            mediaPopOpen(si, found.key, v, null, -1, el2);
          });
        } else {
          var segs = found.edit.segments || [];
          var tlist = found.edit.timelapses || [];
          var acc = 0;
          segs.forEach(function(s, i2) {
            var holdS = (typeof s.hold === 'number' && s.hold > 0) ? s.hold : 0;
            // Timelapse segments are cap-exempt: sizing them at the 16x
            // clamp drew the block too wide and shoved everything after it
            // past the pins (the lane lied while the pins told the truth).
            var rate = s.tl ? Math.max(0.1, Math.min(2000, s.rate || 1)) : Math.min(16, Math.max(0.1, s.rate || 1));
            var outDur = holdS || ((s.src_end - s.src_start) / rate);
            var isHold = holdS > 0;
            var cls = isHold ? 'r-freeze' : (s.tl ? 'r-tl' : (rate >= 6 ? 'r-turbo' : (rate > 1.2 ? 'r-fast' : 'r-normal')));
            var from = acc, to = Math.min(dur, acc + outDur);
            var ttl = isHold
              ? (label + ' — HOLD ' + holdS.toFixed(1) + 's on frame ' + s.src_start.toFixed(1) + 's')
              : s.tl
              ? (label + ' — TIMELAPSE: ' + (s.src_end - s.src_start).toFixed(0) + 's of footage in ' + outDur.toFixed(1) + 's (' + fmtRate(rate) + '), sampled with an elapsed-time clock. Click to resize or remove.')
              : (label + ' — ' + fmtRate(rate) + '  src ' + s.src_start.toFixed(1) + '-' + s.src_end.toFixed(1) + 's');
            if (to > from) {
              var clickFn;
              if (s.tl) {
                // The segment IS the timelapse -- click edits the beat, not
                // the raw segment (its duration is a constraint, not a rate).
                var tlm = null;
                tlist.forEach(function(t2) { if (Math.abs(t2.src_start - s.src_start) < 0.6) tlm = t2; });
                if (!tlm) tlm = { src_start: s.src_start, src_end: s.src_end, out_seconds: Math.round(outDur * 10) / 10 };
                clickFn = (function(tt) { return function(el2) { tlPopOpen(si, found.key, tt, false, el2); }; })(tlm);
              } else {
                clickFn = (function(idx) {
                  return function(el2) { mediaPopOpen(si, found.key, v, found.edit, idx, el2); };
                })(i2);
              }
              var bEl = block(from, to, cls, ttl, clickFn,
                isHold ? 'HOLD' : (s.tl ? '⏩ ' + fmtRate(rate) : (Math.abs(rate - 1) >= 0.05 ? fmtRate(rate) : '')));
              // Footage already forced to 8x+ reads ugly as continuous video:
              // ride a small ⏩? tag on the segment offering the deliberate
              // version (sampled frames + elapsed clock).
              if (!isHold && !s.tl && rate >= 8) {
                var sug = document.createElement('span');
                sug.className = 'ml-tl-suggest';
                sug.textContent = '⏩?';
                sug.title = 'This stretch runs at ' + fmtRate(rate) + ' — continuous video reads ugly past 8×. Click to make it a deliberate timelapse (sampled frames + elapsed clock).';
                var prop = { src_start: s.src_start, src_end: s.src_end,
                  out_seconds: Math.max(3, Math.min(8, Math.round((s.src_end - s.src_start) / 30 * 10) / 10)) };
                sug.addEventListener('click', (function(pp, sEl) {
                  return function(ev) { ev.stopPropagation(); tlPopOpen(si, found.key, pp, true, sEl); };
                })(prop, sug));
                bEl.appendChild(sug);
              }
            }
            acc += outDur;
          });
          if (acc < dur - 0.05) {
            block(acc, dur, 'r-freeze', label + ' — frozen on last frame', function(el2) {
              mediaPopOpen(si, found.key, v, found.edit, -1, el2);
            });
          }
          // Cut markers: one chip per stored cut (leading cuts included --
          // gap-walking between segments missed a cut at the very start).
          function srcToOut(srcT) {
            var a2 = 0;
            for (var k2 = 0; k2 < segs.length; k2++) {
              var g2 = segs[k2];
              if (typeof g2.hold === 'number' && g2.hold > 0) {
                if (srcT <= g2.src_start) return a2;
                a2 += g2.hold;   // a freeze occupies output time but no source range
                continue;
              }
              var rr = g2.tl ? Math.max(0.1, Math.min(2000, g2.rate || 1)) : Math.min(16, Math.max(0.1, g2.rate || 1));
              if (srcT <= g2.src_start) return a2;
              if (srcT <= g2.src_end) return a2 + (srcT - g2.src_start) / rr;
              a2 += (g2.src_end - g2.src_start) / rr;
            }
            return a2;
          }
          var cutList = found.edit.cuts;
          if (!cutList) {
            cutList = [];
            if (segs.length && segs[0].src_start > 0.05) cutList.push({ src_start: 0, src_end: segs[0].src_start });
            for (var ci = 0; ci < segs.length - 1; ci++) {
              if (segs[ci + 1].src_start - segs[ci].src_end > 0.05) cutList.push({ src_start: segs[ci].src_end, src_end: segs[ci + 1].src_start });
            }
          }
          var chipSpots = [];
          // Collision is judged in PIXELS at the current zoom (percent-of-film
          // collided chips that sat seconds apart, dropping rows for no visual
          // reason). setTimelineZoom re-renders this lane so leveling tracks zoom.
          var trackElC = document.getElementById('timeline-track');
          var trackWC = (trackElC && trackElC.offsetWidth) || 1000;
          cutList.forEach(function(c2) {
            var glen = c2.src_end - c2.src_start;
            if (glen < 0.05) return;
            var chip = document.createElement('div');
            chip.className = 'ml-cut';
            chip.textContent = '✂';
            var pctC = ((sceneStart + Math.min(srcToOut(c2.src_start), dur)) / total) * 100;
            var pxC = (pctC / 100) * trackWC;
            var liftC = 0;
            for (var cs2 = 0; cs2 < chipSpots.length; cs2++) {
              if (Math.abs(chipSpots[cs2].px - pxC) < 20 && chipSpots[cs2].lift === liftC) { liftC++; cs2 = -1; }
            }
            chipSpots.push({ px: pxC, lift: liftC });
            // Crowded seams stay INSIDE the lane: second chip takes the lower
            // in-lane row, further collisions shove sideways. (Lifting up 20px
            // per collision walked chips off the layer when several cuts
            // landed in a row.)
            if (liftC) {
              chip.style.top = (liftC % 2 ? 15 : 2) + 'px';
              var shoveC = Math.floor(liftC / 2);
              if (shoveC) chip.style.marginLeft = (-8 + shoveC * 15) + 'px';
            }
            chip.style.left = pctC.toFixed(2) + '%';
            chip.title = glen.toFixed(1) + 's of footage cut (src ' + c2.src_start.toFixed(1) + 's–' + c2.src_end.toFixed(1) + 's). Click to restore.';
            chip.addEventListener('click', function(ev) {
              ev.stopPropagation();
              cutPopOpen(si, found.key, v, c2.src_start, glen, chip, c2.src_end);
            });
            rowEl.appendChild(chip);
          });
          // Pin diamonds: the constraints. Color = health. Click = inspect/remove.
          (found.edit.pins || []).forEach(function(pn) {
            var st = ((found.edit.pin_status || []).filter(function(x) { return Math.abs(x.out - pn.out) < 0.25; })[0] || {}).status || 'ok';
            var d = document.createElement('div');
            d.className = 'ml-pin ml-pin-' + st;
            
            d.style.left = (((sceneStart + Math.min(pn.out, dur)) / total) * 100).toFixed(2) + '%';
            d.title = 'Pin: at ' + pn.out.toFixed(1) + 's show source ' + pn.src.toFixed(1) + 's' + (st !== 'ok' ? ' — ' + st.toUpperCase() : '') + '. Click to inspect/remove.';
            d.addEventListener('click', function(ev) {
              ev.stopPropagation();
              pinPopOpen(si, found.key, v, pn, st, found.edit, d);
            });
            rowEl.appendChild(d);
          });
        }
        wrap.appendChild(rowEl);
      });
      // THE OPEN SLOTS: a dashed block per need still waiting, on its own
      // row under the footage, where the file will land. Click: the picker.
      var open = openNeedsOf(p).filter(function(n) { return n.si === si && (n.need.type !== 'camera_video' || n.need.use === 'clip'); });
      open.forEach(function(n, k) {
        var row = Math.min(3, vids.length + k);
        var rowEl2 = document.createElement('div');
        rowEl2.className = 'ml-row';
        rowEl2.style.top = (2 + row * 26) + 'px';
        var w = needWindow(n.need, dur);
        var b = document.createElement('div');
        b.className = 'ml-seg ml-need';
        b.style.left = (((sceneStart + w.from) / total) * 100).toFixed(2) + '%';
        b.style.width = Math.max(0.3, (((w.to - w.from) / total) * 100)).toFixed(2) + '%';
        b.textContent = (NP_KIND[n.need.type] || n.need.type) + ' needed';
        b.title = 'Scene ' + (si + 1) + ' still needs a ' + (NP_KIND[n.need.type] || n.need.type) + (n.need.description ? ': \u201c' + n.need.description + '\u201d' : '') + '. Click to record, find, draw or upload it \u2014 it lands here.';
        b.addEventListener('click', function(ev) { ev.stopPropagation(); openNeedPicker(p, n.si, n.ai); });
        rowEl2.appendChild(b);
        wrap.appendChild(rowEl2);
      });
    });
    renderLaneLabels();
  }

  // ── Timeline v2 layout (Marc, 2026-07-18): the timeline reads as LAYERS
  // on lane beds -- SCREEN / SPEAKER / MUSIC top to bottom -- with the
  // ruler+scrubber on TOP as a visually separate, non-layer thing
  // (Descript-style), stationary lane icons in a fixed left gutter, and a
  // playhead line dropping through every lane. Lanes a film doesn't have
  // (no speaker, no music) don't render, and the whole strip shrinks. ──

  // Independent (non-speaker, non-follower) videos in the busiest scene --
  // the screen lane renders one row per video. DOM-derived (same filter as
  // renderMediaLane) so the count matches what actually plays; before the
  // composite loads it stays 1 and the next layout pass corrects it.
  function maxScreenRows() {
    try {
      var p = state.currentProject;
      if (!p || !p.scenes || !state.compositeLoaded) return 1;
      var needRows = {};
      openNeedsOf(p).forEach(function(n) { if (n.need.type !== 'camera_video' || n.need.use === 'clip') needRows[n.si] = (needRows[n.si] || 0) + 1; });
      var doc = els.previewIframe.contentDocument;
      if (!doc) return 1;
      var spkSrcs = (((p.speaker || {}).clips) || []).map(function(c) { return (c.source || '').split('/').pop(); }).filter(Boolean);
      var max = 1;
      p.scenes.forEach(function(scene) {
        var n = sceneVideos(doc, scene.id).filter(function(v) {
          var src = v.getAttribute('src') || '';
          if (isSpeakerVideoSrc(src)) return false;
          if (spkSrcs.some(function(nm) { return src.indexOf(nm) !== -1; })) return false;
          if (v.closest && v.closest('.scf-callout')) return false;
          return true;
        }).length + (needRows[p.scenes.indexOf(scene)] || 0);
        if (n > max) max = n;
      });
      return Math.min(4, max);
    } catch (e) { return 1; }
  }

  function laneLayout() {
    var p = state.currentProject || {};
    var tracks = ((p.audio || {}).tracks) || [];
    // Camera takes (speaker_track) count from the first paint: waiting for
    // the transcript drew the takes at the top for a second, then dropped
    // them into their lane (Marc).
    var hasSpk = !!((p.speaker && p.speaker.clips && p.speaker.clips.length) ||
      (p.speaker_track && p.speaker_track.clips && p.speaker_track.clips.length) ||
      (state._transcript && state._transcript.length) ||
      tracks.some(function(t) { return t.type === 'voiceover'; }));
    var hasMusic = tracks.some(function(t) { return t.type === 'music'; });
    // Open slots keep their lane on screen: a take still needed puts the
    // speaker lane up; a screen, b-roll or drawing still needed the media lane.
    var openNeeds = openNeedsOf(p);
    if (openNeeds.some(function(n) { return n.need.type === 'camera_video' && n.need.use !== 'clip'; })) hasSpk = true;
    var hasOpenMedia = openNeeds.some(function(n) { return n.need.type !== 'camera_video' || n.need.use === 'clip'; });
    // Roomy bands with real gaps between beds: squeezing speaker + music
    // against the bottom edge made them read as one smudge.
    var hasFx = ((p || {}).scenes || []).length > 0 || ((p || {}).scenes || []).some(function(s2) {
      if ((s2.camera_moves || []).length || (s2.sfx || []).length) return true;
      return (s2.components || []).some(function(c2) {
        if (c2.type === 'screencast-frame' && c2.data && Array.isArray(c2.data.callouts) && c2.data.callouts.length) return true;
        return c2.type === 'narration-track' && c2.data && Array.isArray(c2.data.chapters) && c2.data.chapters.length;
      });
    });
    // User-set strip height (drag handle). 0 = auto (content-sized).
    if (state.tlHeight === undefined) {
      var savedH = parseInt(localStorage.getItem('mp_tl_height') || '0', 10);
      state.tlHeight = (savedH >= 64 && savedH <= 480) ? savedH : 0;
    }
    var y = { ruler: 0, rulerH: 22, fx: -1, fxH: 32, screenH: 32, screenRows: 1, speakerH: 32, musicH: 16, speaker: -1, music: -1, comps: -1, compsH: 0, compRows: 0, film: -1, filmH: 30 };
    // Components band: every scene's cast, always visible. Rows = the
    // busiest scene's component count, capped at 4 (a "+N" chip covers the
    // rest). On pure motion-graphics films (no media clips) it REPLACES the
    // empty screen bed instead of stacking above it.
    var maxComps = 0;
    ((p || {}).scenes || []).forEach(function(s3) {
      maxComps = Math.max(maxComps, (s3.components || []).length);
    });
    var hasMedia = !!((state.mediaClips || []).length) || hasOpenMedia;
    y.compRows = Math.min(4, maxComps);
    y.compsH = y.compRows > 0 ? y.compRows * 16 + 6 : 0;
    // Side-by-side scenes: the screen band grows one row per independent
    // video (max across scenes), so every piece of footage gets a timeline
    // row it can be sped/cut/pinned on.
    y.screenRows = maxScreenRows();
    y.screenH = 32 + (y.screenRows - 1) * 26;
    var top = 26;
    if (hasFx) { y.fx = top; top += y.fxH + 8; }
    // Fit lanes to the user's strip height with PRIORITY COLLAPSE: the
    // filmstrip folds first, then component rows reduce 4->1 (the '+N'
    // chip absorbs the difference). Core lanes (ruler/screen/speaker/
    // music) never collapse.
    var hasScenes = (((p || {}).scenes) || []).length > 0;
    var desiredRows = y.compRows;
    function attempt(filmH, rows) {
      var a = { film: -1, filmH: filmH, comps: -1, compsH: rows > 0 ? rows * 16 + 6 : 0, compRows: rows, fx: -1, screen: -1, speaker: -1, music: -1 };
      var t = 26;
      if (hasFx) { a.fx = t; t += y.fxH + 8; }
      if (filmH > 0 && hasScenes) { a.film = t; t += filmH + 6; }
      if (rows > 0 && !hasMedia) {
        a.comps = t; t += a.compsH + 8;
      } else {
        if (rows > 0) { a.comps = t; t += a.compsH + 8; }
        a.screen = t; t += y.screenH + 8;
      }
      if (hasSpk) { a.speaker = t; t += y.speakerH + 8; }
      if (hasMusic) { a.music = t; t += y.musicH + 6; }
      a.total = t + 2;
      return a;
    }
    var H = state.tlHeight || 0;
    var configs = [[30, desiredRows]];
    if (H > 0) {
      configs.push([0, desiredRows]);
      for (var rr = desiredRows - 1; rr >= 1; rr--) configs.push([0, rr]);
    }
    var fit = null;
    for (var ci = 0; ci < configs.length; ci++) {
      fit = attempt(configs[ci][0], configs[ci][1]);
      if (H === 0 || fit.total <= H) break;
    }
    // Spare room grows the filmstrip (posters get more legible), then pads.
    if (H > 0 && fit.film >= 0 && fit.total < H) {
      var extra = Math.min(18, H - fit.total);
      fit = attempt(30 + extra, fit.compRows);
    }
    y.film = fit.film; y.filmH = fit.filmH; y.comps = fit.comps; y.compsH = fit.compsH;
    y.compRows = fit.compRows; y.fx = fit.fx; y.screen = fit.screen;
    y.speaker = fit.speaker; y.music = fit.music;
    y.total = H > 0 ? Math.max(fit.total, H) : Math.max(fit.total, 128);
    return y;
  }

  var LG_ICONS = {
    fx: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M8 2 L9.3 6.7 L14 8 L9.3 9.3 L8 14 L6.7 9.3 L2 8 L6.7 6.7 Z"/><path d="M12.8 2.2 L13.2 3.6 L14.6 4 L13.2 4.4 L12.8 5.8 L12.4 4.4 L11 4 L12.4 3.6 Z" stroke-width="0.9"/></svg>',
    screen: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><rect x="1.7" y="3" width="12.6" height="8.2" rx="1.4"/><path d="M5.6 14h4.8"/></svg>',
    speaker: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><circle cx="8" cy="5.2" r="2.6"/><path d="M2.8 14c0.8-3 2.8-4.4 5.2-4.4S12.4 11 13.2 14"/></svg>',
    music: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><circle cx="5" cy="12.2" r="1.9"/><path d="M6.9 12.2V3.6l6-1.4v8.4"/><circle cx="11" cy="10.6" r="1.9"/></svg>',
    comps: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><rect x="1.8" y="1.8" width="5.4" height="5.4" rx="1"/><rect x="8.8" y="1.8" width="5.4" height="5.4" rx="1"/><rect x="1.8" y="8.8" width="5.4" height="5.4" rx="1"/><rect x="8.8" y="8.8" width="5.4" height="5.4" rx="1"/></svg>',
    film: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><rect x="1.6" y="2.6" width="12.8" height="10.8" rx="1.6"/><path d="M4.6 2.6v10.8M11.4 2.6v10.8M1.6 5.5h3M1.6 8h3M1.6 10.5h3M11.4 5.5h3M11.4 8h3M11.4 10.5h3"/></svg>',
  };

  function applyLaneLayout(y) {
    state._laneY = y;
    var sw = document.getElementById('slider-wrap');
    var track = document.getElementById('timeline-track');
    var gut = document.getElementById('lane-gutter');
    if (!sw || !track) return;
    sw.style.height = y.total + 'px';
    if (gut) gut.style.height = y.total + 'px';
    function setTop(id, top, show) {
      var el = document.getElementById(id);
      if (!el) return;
      el.style.top = top + 'px';
      if (show === false) el.style.display = 'none'; else el.style.display = '';
    }
    // Ruler band on top: scrubber + beat ticks live in it; the camera-move
    // pills sit at the seam between ruler and the screen lane.
    setTop('timeline-slider', 0); // 18px-tall input covers the whole ruler band
    setTop('beat-ticks', 10);
    // Camera pills are retired -- effects render as duration blocks in
    // their own lane above the screen.
    setTop('cam-pills', 0, false);
    setTop('fx-lane', y.fx, y.fx >= 0);
    setTop('media-lane', Math.max(0, y.screen), y.screen >= 0);
    setTop('film-lane', y.film, y.film >= 0);
    var flEl2 = document.getElementById('film-lane');
    if (flEl2) flEl2.style.height = y.filmH + 'px';
    setTop('comp-lane', y.comps + 2, y.comps >= 0);
    var clEl = document.getElementById('comp-lane');
    if (clEl) clEl.style.height = y.compsH + 'px';
    var mlEl = document.getElementById('media-lane');
    if (mlEl) mlEl.style.height = y.screenH + 'px';
    setTop('wave-strip', y.speaker + 3, y.speaker >= 0);
    setTop('word-lane', y.speaker + 3, y.speaker >= 0);
    setTop('audio-lanes', y.music + 5, y.music >= 0);
    // Lane beds (recreated each pass; painted below all content).
    track.querySelectorAll('.lane-bed').forEach(function(n) { n.remove(); });
    function bed(cls, top, h) {
      var b = document.createElement('div');
      b.className = 'lane-bed ' + cls;
      b.style.top = top + 'px';
      b.style.height = h + 'px';
      if (cls === 'music') {
        // THE MUSIC IS ITS TRACK: click the lane to see the bed and change it.
        b.title = musicLaneTitle();
        b.addEventListener('click', function(ev) { ev.stopPropagation(); if (state.currentProject) openMusicCard(state.currentProject); });
      }
      track.insertBefore(b, track.firstChild);
    }
    bed('ruler', y.ruler, y.rulerH);
    if (y.fx >= 0) bed('fx', y.fx - 2, y.fxH + 4);
    if (y.comps >= 0) bed('comps', y.comps - 2, y.compsH + 4);
    if (y.screen >= 0) bed('screen', y.screen - 2, y.screenH + 4);
    if (y.speaker >= 0) bed('speaker', y.speaker - 2, y.speakerH + 4);
    if (y.music >= 0) bed('music', y.music, y.musicH);
    // Fixed gutter icons: stationary no matter the scroll/zoom, each
    // vertically centered on its bed.
    if (gut) {
      var html = '';
      if (y.fx >= 0) html += '<span class="lg-ic lg-fx" style="top:' + (y.fx + y.fxH / 2 - 7) + 'px" title="EFFECTS \u2014 zooms, pans, rotates, callouts and sounds. Click a block to edit it; click here to add a sound at the playhead.">' + LG_ICONS.fx + '</span>';
      if (y.film >= 0) html += '<span class="lg-ic" style="top:' + (y.film + y.filmH / 2 - 8) + 'px" title="FILM \u2014 every scene\\'s poster frame. Click to jump to the scene.">' + LG_ICONS.film + '</span>';
      if (y.comps >= 0) html += '<span class="lg-ic" style="top:' + (y.comps + y.compsH / 2 - 8) + 'px" title="COMPONENTS \u2014 every scene\\'s cast. Click a bar to inspect it; double-click to edit its timing.">' + LG_ICONS.comps + '</span>';
      if (y.screen >= 0) html += '<span class="lg-ic" style="top:' + (y.screen + y.screenH / 2 - 8) + 'px" title="SCREEN \u2014 your recording. Click a block to split, speed up or remove footage.">' + LG_ICONS.screen + '</span>';
      if (y.speaker >= 0) html += '<span class="lg-ic lg-speaker" style="top:' + (y.speaker + y.speakerH / 2 - 8) + 'px" title="SPEAKER \u2014 your voice (and camera). Click here to set the voice level; click a piece to play, split or remove talk.">' + LG_ICONS.speaker + '</span>';
      if (y.music >= 0) html += '<span class="lg-ic lg-music" style="top:' + (y.music + y.musicH / 2 - 8) + 'px" title="MUSIC \u2014 the bed under the film, ducked while you speak. Click to change it.">' + LG_ICONS.music + '</span>';
      gut.innerHTML = html;
      var lgf = gut.querySelector('.lg-fx');
      if (lgf) lgf.addEventListener('click', function(ev) { ev.stopPropagation(); sfxAddAtPlayhead(lgf); });
      var lgs = gut.querySelector('.lg-speaker');
      if (lgs) lgs.addEventListener('click', function(ev) { ev.stopPropagation(); if (state.currentProject) openVoiceCard(state.currentProject); });
      var lgm = gut.querySelector('.lg-music');
      if (lgm) lgm.addEventListener('click', function(ev) { ev.stopPropagation(); if (state.currentProject) openMusicCard(state.currentProject); });
    }
    var ph = document.getElementById('playhead-line');
    if (ph) { ph.style.top = y.rulerH + 'px'; ph.style.display = ''; }
    movePlayhead();
  }

  function movePlayhead() {
    var ph = document.getElementById('playhead-line');
    var total = state.totalDuration || 0;
    if (!ph || !(total > 0)) return;
    ph.style.left = (((state.masterTime || 0) / total) * 100).toFixed(3) + '%';
  }

  // Words lane companion: the speaker clip block, its cut seams, and the
  // linked badge (ROADMAP #8 stage 3); layout applied here since this runs
  // on every project/lane change.
  // ── Components band: every scene's cast as always-visible micro-bars ──
  // (Marc, 2026-07-28: "make the components visible the whole time in the
  // time scrubber, not something you click into.") Rows cap at 4; a "+N"
  // chip covers the overflow and opens focus mode, which remains the
  // drag-to-retime surface.
  var COMP_FAMILIES = [
    { re: /^(kinetic|headline|title|text|code|lower-third|st-)/, color: 'var(--accent-blue)' },   // type & statements
    { re: /^(x-post|spotify|social|testimonial|quote)/, color: 'var(--accent-turquoise)' },            // social proof
    { re: /^(chart|flowchart|data|counter|stat|graph|metric|timeline|table|bar-|pie-|line-)/, color: 'var(--green-500)' }, // data viz
    { re: /^(device|mockup|browser|phone|laptop|screenshot|app-)/, color: 'var(--orange-400)' }, // product surfaces
    { re: /^(glass|particle|shader|three|vignette|effect|backdrop|world|mesh|gradient)/, color: 'var(--purple-300)' }, // worlds & fx
    { re: /^(lottie|icon|logo|badge)/, color: '#ec4899' },                             // accents
    { re: /^(media|video|screencast|image)/, color: 'var(--content-tertiary)' },                       // footage
  ];
  function compColor(type) {
    var t = String(type || '').toLowerCase();
    for (var f = 0; f < COMP_FAMILIES.length; f++) if (COMP_FAMILIES[f].re.test(t)) return COMP_FAMILIES[f].color;
    var h = 0;
    for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 360;
    return 'hsl(' + h + ', 45%, 55%)';
  }
  function renderCompLane() {
    var wrap = document.getElementById('comp-lane');
    if (!wrap) return;
    wrap.innerHTML = '';
    var p = state.currentProject;
    var total = state.totalDuration || calcTotalDuration();
    if (!p || !p.scenes || !(total > 0)) return;
    if (focusSceneIdx >= 0) return; // focus mode owns the track
    var trackEl = document.getElementById('timeline-track');
    var pxTotal = trackEl ? trackEl.clientWidth : 1000;
    var CAP = (state._laneY && state._laneY.compRows) || 4;
    var filmOn = !!(state._laneY && state._laneY.film >= 0);
    // Filmstrip: each scene's poster frame stretched across its segment,
    // and a zebra scene block behind the bars so the cast groups by scene.
    var filmWrap = document.getElementById('film-lane');
    if (filmWrap) filmWrap.innerHTML = '';
    var pid2 = p.project_id;
    p.scenes.forEach(function(sc, fi) {
      var fdur = sc.duration_seconds || 5;
      var fo = sceneOffset(fi);
      // Cell spans to the NEXT scene's real start (transitions overlap), so
      // cells tile without gaps and cuts land where the film actually cuts.
      var fw = (fi < p.scenes.length - 1) ? Math.max(0.1, sceneOffset(fi + 1) - fo) : fdur;
      if (filmWrap && filmOn) {
        (function(fi2) {
          var cell = document.createElement('div');
          cell.className = 'film-cell' + (fi2 === state.currentSceneIndex ? ' active' : '');
          cell.style.left = ((fo / total) * 100).toFixed(3) + '%';
          cell.style.width = 'max(6px, calc(' + ((fw / total) * 100).toFixed(3) + '% - 2px))';
          cell.title = (fi2 + 1) + '. ' + (sc.label || sc.id) + ' \u00b7 ' + fdur.toFixed(1) + 's';
          var img = document.createElement('img');
          img.setAttribute('loading', 'lazy');
          img.alt = '';
          img.addEventListener('error', function() { img.remove(); });
          // On a speaker film the filmstrip shows the SCENE (its graphics);
          // the camera is on the speaker lane, where it belongs.
          img.src = '/api' + withToken('/scene-thumb/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(pid2) + '/' + encodeURIComponent(sc.id)) + (speakerTrackIsPerScene() ? '&camera=0' : '');
          cell.appendChild(img);
          cell.addEventListener('click', function(ev) { ev.stopPropagation(); selectScene(fi2); renderCompLane(); });
          cell.addEventListener('dblclick', function(ev) { ev.stopPropagation(); selectScene(fi2); enterFocus(fi2); });
          // Right-edge resize handle: drag to retime the scene in place.
          var edge = document.createElement('div');
          edge.className = 'film-edge';
          edge.title = 'Drag to resize this scene (' + fdur.toFixed(1) + 's)';
          edge.addEventListener('pointerdown', function(ev) { startFilmEdgeDrag(ev, fi2, cell); });
          edge.addEventListener('click', function(ev) { ev.stopPropagation(); });
          edge.addEventListener('dblclick', function(ev) { ev.stopPropagation(); });
          cell.appendChild(edge);
          filmWrap.appendChild(cell);
        })(fi);
      }
    });
    p.scenes.forEach(function(sc, bi) {
      (function(bi2) {
        var bo = sceneOffset(bi2);
        var bw = (bi2 < p.scenes.length - 1) ? Math.max(0.1, sceneOffset(bi2 + 1) - bo) : (sc.duration_seconds || 5);
        var blk = document.createElement('div');
        blk.className = 'scene-blk' + (bi2 % 2 ? ' odd' : '');
        blk.style.left = ((bo / total) * 100).toFixed(3) + '%';
        blk.style.width = ((bw / total) * 100).toFixed(3) + '%';
        blk.style.top = '-2px';
        blk.style.height = 'calc(100% + 2px)';
        blk.addEventListener('click', function(ev) { ev.stopPropagation(); selectSceneQuiet(bi2); renderCompLane(); });
        wrap.appendChild(blk);
      })(bi);
    });
    p.scenes.forEach(function(scene, si) {
      var dur = scene.duration_seconds || 5;
      var offset = sceneOffset(si);
      var comps = scene.components || [];
      var showAll = comps.length <= CAP;
      var visible = showAll ? comps.length : CAP - 1;
      for (var ci = 0; ci < visible; ci++) {
        (function(c, ci2) {
          var inAt = (c.enter && typeof c.enter.at === 'number') ? c.enter.at : 0;
          var outAt = (c.exit && typeof c.exit.at === 'number') ? c.exit.at : dur;
          var leftT = offset + Math.max(0, Math.min(inAt, dur));
          var wT = Math.max(0.05, Math.min(outAt, dur) - inAt);
          var isCustom = /^scene_/.test(c.type || '');
          var bar = document.createElement('div');
          bar.className = 'comp-bar' + (isCustom ? ' comp-custom' : '')
            + (si === state.currentSceneIndex && ci2 === state.currentComponentIndex ? ' comp-active' : '');
          bar.style.top = (ci2 * 16) + 'px';
          bar.style.left = ((leftT / total) * 100).toFixed(3) + '%';
          bar.style.width = 'max(3px, ' + ((wT / total) * 100).toFixed(3) + '%)';
          bar.style.background = compColor(c.type);
          bar.title = (isCustom ? 'custom scene' : c.type) + ' (' + (c.id || '') + ') — ' + (scene.label || scene.id)
            + '. Click: inspect. Double-click: edit timing.';
          var pxW = (wT / total) * pxTotal;
          if (pxW > 56) {
            var lab = document.createElement('span');
            lab.className = 'comp-bar-label';
            lab.textContent = isCustom ? 'custom' : c.type;
            bar.appendChild(lab);
          }
          bar.addEventListener('click', function(ev) {
            ev.stopPropagation();
            selectSceneQuiet(si);
            state.currentComponentIndex = ci2;
            var insp = document.getElementById('inspector');
            if (insp && !insp.classList.contains('open')) insp.classList.add('open');
            renderInspector();
            renderCompLane();
          });
          bar.addEventListener('dblclick', function(ev) {
            ev.stopPropagation();
            selectSceneQuiet(si);
            enterFocus(si);
          });
          wrap.appendChild(bar);
        })(comps[ci], ci);
      }
      if (!showAll) {
        var more = document.createElement('div');
        more.className = 'comp-more';
        more.style.top = ((CAP - 1) * 16) + 'px';
        more.style.left = ((offset / total) * 100).toFixed(3) + '%';
        more.style.width = 'max(14px, ' + ((dur / total) * 100).toFixed(3) + '%)';
        more.textContent = '+' + (comps.length - (CAP - 1));
        more.title = (comps.length - (CAP - 1)) + ' more components in ' + (scene.label || scene.id) + ' — click to open the scene timeline.';
        more.addEventListener('click', function(ev) {
          ev.stopPropagation();
          selectSceneQuiet(si);
          enterFocus(si);
        });
        wrap.appendChild(more);
      }
    });
  }

  function renderLaneLabels() {
    var track = document.getElementById('timeline-track');
    if (!track) return;
    track.querySelectorAll('.lane-label, #lane-link, .spk-clip, .spk-cut, .spk-split').forEach(function(n) { n.remove(); });
    var p = state.currentProject;
    if (!p) return;
    var total = state.totalDuration || calcTotalDuration();
    var y = laneLayout();
    applyLaneLayout(y);
    renderCompLane();
    var hasSpeaker = !!(p.speaker && p.speaker.clips && p.speaker.clips.length);
    if (!hasSpeaker && speakerTrackIsPerScene() && total > 0 && y.speaker >= 0) {
      // Per-scene takes: one piece per take at its scene, the way the
      // film plays them. Click a piece to jump to its scene.
      p.speaker_track.clips.forEach(function(c) {
        var si = c.scene_index; var sc0 = p.scenes[si]; if (!sc0) return;
        var f = sceneStartFor(si), d0 = sc0.duration_seconds || 0;
        if (!(d0 > 0.05)) return;
        var blk = document.createElement('div');
        blk.className = 'spk-clip';
        blk.style.top = (y.speaker + 3) + 'px';
        blk.style.left = ((f / total) * 100).toFixed(2) + '%';
        blk.style.width = ((Math.min(total - f, d0) / total) * 100).toFixed(2) + '%';
        blk.title = 'Take for scene ' + (si + 1) + ' \u2014 ' + d0.toFixed(1) + 's' + (c.trim_start ? ' (from ' + Number(c.trim_start).toFixed(1) + 's of the recording)' : '') + '. Click to jump here. Re-record it from the board.';
        // The take's own picture, tiled along the piece: the speaker lane IS
        // the camera on a speaker film.
        // The take behind the clip (the clip may play a blur, recast or cut copy of it).
        var tk = sceneTakeFor(si);
        if (tk) {
          // Keyed by the file the clip plays: the server stills the recast
          // (not the recording) once one lands, and a new key skips the
          // browser's copy of the old picture.
          var posterUrl = '/api' + withToken('/take-poster/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(p.project_id) + '/' + encodeURIComponent(tk.id));
          posterUrl += (posterUrl.indexOf('?') === -1 ? '?' : '&') + 'v=' + encodeURIComponent(String(c.source || '').split('/').pop());
          blk.style.backgroundImage = 'url(' + posterUrl + ')';
          blk.style.backgroundSize = 'auto 100%';
          blk.style.backgroundRepeat = 'repeat-x';
          blk.title = 'Take for scene ' + (si + 1) + ' \u2014 ' + d0.toFixed(1) + 's. Click: trim or cut it. Drag an edge to trim. Shift-click words to cut them.';
          blk.classList.add('spk-take');
          takeLaneEdges(blk, si, total);
          (tk.cuts || []).forEach(function(cut) {
            var at = (takeCutClock(tk.cuts, cut.src_start) - takeCutClock(tk.cuts, tk.trim_start || 0)) / (tk.speed || 1);
            if (!(at > 0 && at < d0)) return;
            var seam = document.createElement('div');
            seam.className = 'spk-seam';
            seam.style.left = ((at / d0) * 100).toFixed(2) + '%';
            seam.title = 'Cut ' + (cut.src_end - cut.src_start).toFixed(1) + 's here. Click to restore it.';
            seam.addEventListener('click', function(ev) { ev.stopPropagation(); takePopOpen(si, blk); });
            blk.appendChild(seam);
          });
        }
        blk.addEventListener('click', function(ev) {
          ev.stopPropagation();
          if (blk._dragged) { blk._dragged = false; return; }
          scrub(Math.round((f / total) * 1000)); els.slider.value = Math.round((f / total) * 1000);
          if (tk) takePopOpen(si, blk);
        });
        track.insertBefore(blk, document.getElementById('wave-strip'));
      });
    }
    // A VOICE LINE is a piece on the speaker lane, selectable like a take --
    // pace, re-read, record it yourself, level (Marc, Oct 8: "making that
    // line clickable as if it was a video speaker track"). Every scene whose
    // line plays gets one, camera takes on other scenes or not: a Voice only
    // scene among camera takes showed only a dashed "take needed" piece.
    var voicePieces = {};
    if (!hasSpeaker && total > 0 && y.speaker >= 0) {
      var takeScenes = {};
      ((p.speaker_track && p.speaker_track.clips) || []).forEach(function(c) { if (c.scene_index != null) takeScenes[c.scene_index] = true; });
      voiceLines(p).forEach(function(vl) {
        var sc2 = p.scenes[vl.si]; if (!sc2 || takeScenes[vl.si]) return;
        var f2 = sceneStartFor(vl.si), d2 = sc2.duration_seconds || 0;
        if (!(d2 > 0.05)) return;
        var vb = document.createElement('div');
        vb.className = 'spk-clip spk-voice';
        voicePieces[vl.si] = true;
        vb.style.top = (y.speaker + 3) + 'px';
        vb.style.left = ((f2 / total) * 100).toFixed(2) + '%';
        vb.style.width = ((Math.min(total - f2, d2) / total) * 100).toFixed(2) + '%';
        vb.title = 'Scene ' + (vl.si + 1) + ' voice line' + (vl.track.take ? ' (your recording)' : '') + '. Click: pace, re-read, record it yourself, level.';
        vb.addEventListener('click', function(ev) {
          ev.stopPropagation();
          scrub(Math.round((f2 / total) * 1000)); els.slider.value = Math.round((f2 / total) * 1000);
          voicePopOpen(vl.si, vb);
        });
        track.insertBefore(vb, document.getElementById('wave-strip'));
      });
    }
    // Takes still needed: a dashed piece at the scene, on the speaker lane.
    if (y.speaker >= 0 && total > 0) {
      // A scene with its voice piece is not drawn twice: its voice card leads to the picture.
      openNeedsOf(p).filter(function(n) { return n.need.type === 'camera_video' && n.need.use !== 'clip' && !voicePieces[n.si]; }).forEach(function(n) {
        var sc1 = p.scenes[n.si]; if (!sc1) return;
        var f1 = sceneStartFor(n.si), d1 = sc1.duration_seconds || 0;
        if (!(d1 > 0.05)) return;
        var nb = document.createElement('div');
        nb.className = 'spk-clip spk-need';
        nb.style.top = (y.speaker + 3) + 'px';
        nb.style.left = ((f1 / total) * 100).toFixed(2) + '%';
        nb.style.width = ((Math.min(total - f1, d1) / total) * 100).toFixed(2) + '%';
        // A scene the plan has a cast member generate says who, and whether
        // their voice for it is ready (the read the take will be made to).
        var slotLbl = pfSlotLabel(p, n.si);
        nb.textContent = slotLbl || 'take needed';
        nb.title = slotLbl ? 'Scene ' + (n.si + 1) + ': ' + slotLbl + '. Click to make the take, or record it yourself.' : 'Scene ' + (n.si + 1) + ' still needs its take. Click to record it here, on your phone, upload one, recast your recording or have a cast member generate it \u2014 it lands here.';
        nb.addEventListener('click', function(ev) { ev.stopPropagation(); openNeedPicker(p, n.si, n.ai); });
        track.insertBefore(nb, document.getElementById('wave-strip'));
      });
    }
    if (hasSpeaker && p.speaker.clips.length === 1 && total > 0) {
      var clip = p.speaker.clips[0];
      var spkCuts = (clip.edl && clip.edl.cuts) || [];
      // The clip renders as PIECES between split markers -- same interaction
      // as the media lane: click a piece for Play / Split / Remove.
      var clipAt = clip.at || 0;
      var narrEl = (state.audioElements || []).filter(function(a) { return a._trackType === 'voiceover'; })[0];
      var bakeDur = (narrEl && isFinite(narrEl.duration) && narrEl.duration > 0) ? narrEl.duration : (total - clipAt);
      var bounds = [0].concat(spkSplits().filter(function(s) { return s > 0.2 && s < bakeDur - 0.2; })).concat([bakeDur]);
      for (var bi2 = 0; bi2 < bounds.length - 1; bi2++) {
        (function(from2, to2) {
          var f = Math.min(total, clipAt + from2), t2 = Math.min(total, clipAt + to2);
          if (t2 - f < 0.05) return;
          var blk = document.createElement('div');
          blk.className = 'spk-clip';
          blk.style.top = (y.speaker + 3) + 'px';
          blk.style.left = ((f / total) * 100).toFixed(2) + '%';
          blk.style.width = (((t2 - f) / total) * 100).toFixed(2) + '%';
          blk.title = 'Speaker: ' + (to2 - from2).toFixed(1) + 's of talk. Click: play, split at playhead, or remove this piece (the screen keeps its footage and re-fits).';
          blk.addEventListener('click', function(ev) { ev.stopPropagation(); spkPopOpen(from2, to2, blk); });
          // Insert BELOW the waveform + words (positioned siblings stack in
          // DOM order), so the pieces read as the surface they sit on.
          track.insertBefore(blk, document.getElementById('wave-strip'));
        })(bounds[bi2], bounds[bi2 + 1]);
      }
      // The speaker EDL's own seams: one ✂ per cut, at the film position
      // where the removed speech used to be (source -> bake -> film).
      var removedSoFar = 0;
      spkCuts.slice().sort(function(a, b) { return a.src_start - b.src_start; }).forEach(function(c) {
        var seamFilm = clipAt + (c.src_start - removedSoFar);
        removedSoFar += (c.src_end - c.src_start);
        if (!(seamFilm >= 0 && seamFilm <= total)) return;
        var sc = document.createElement('div');
        sc.className = 'spk-cut';
        sc.textContent = '\\u2702';
        sc.style.top = (y.speaker + 7) + 'px';
        sc.style.left = ((seamFilm / total) * 100).toFixed(2) + '%';
        sc.title = (c.src_end - c.src_start).toFixed(1) + 's of talk removed here. Click to restore \\u2014 the film grows back and the screen relaxes.';
        sc.addEventListener('click', function(ev) { ev.stopPropagation(); spkRestoreOpen(c, seamFilm, sc); });
        track.appendChild(sc);
      });
      // No linked badge: camera and voice are ALWAYS one take (the follower
      // mirrors every cut by construction), so there is nothing to signal.
      var oldLk = document.getElementById('lg-link');
      if (oldLk) oldLk.remove();
    }
  }

  // Where the speaker's audio clock sits on the FILM clock: transcript and
  // waveform times are file-relative (0 = first sample), but the narration
  // is placed after the intro (speaker clip "at" / track start_time).
  function speakerFilmOffset() {
    var p = state.currentProject;
    if (!p) return 0;
    var clips = ((p.speaker || {}).clips) || [];
    if (clips.length === 1 && clips[0].at > 0) return clips[0].at;
    var narr = (((p.audio || {}).tracks) || []).filter(function(t) { return t.id === 'narration' || t.type === 'voiceover'; })[0];
    return (narr && narr.start_time) || 0;
  }

  // ── Speaker piece editing (re-fit model, 2026-07-19) ──
  // The speaker lane mirrors the media lane's interaction: click a piece
  // for Play / Split at playhead / Remove; click a ✂ seam to restore.
  // Removing talk removes TIME -- the film shortens and the screen re-fits
  // through its pins; no screen footage is deleted.

  function spkClipInfo() {
    var p = state.currentProject;
    var clips = (((p || {}).speaker) || {}).clips || [];
    if (clips.length !== 1) return null;
    var clip = clips[0];
    var narrEl = (state.audioElements || []).filter(function(a) { return a._trackType === 'voiceover'; })[0];
    var total = state.totalDuration || calcTotalDuration();
    var at = clip.at || 0;
    var bakeDur = (narrEl && isFinite(narrEl.duration) && narrEl.duration > 0) ? narrEl.duration : Math.max(1, total - at);
    return { clip: clip, at: at, bakeDur: bakeDur };
  }

  // Split markers are session-local sketch lines (bake clock): they become
  // real the moment a piece between them is removed. Cleared on any edit
  // (the bake clock changes underneath them) and per project.
  function spkSplits() {
    var p = state.currentProject;
    if (!p) return [];
    if (state._spkSplitsFor !== p.project_id) { state._spkSplitsFor = p.project_id; state._spkSplits = []; }
    if (!state._spkSplits) state._spkSplits = [];
    return state._spkSplits;
  }

  // One reload path for every speaker edit: swap in the returned project,
  // invalidate everything derived from the narration, reload.
  function afterSpeakerEdit(r, seekTo) {
    // The reload swaps the take's file under the playhead: a playing preview
    // froze on the old element (Marc, Oct 8: pace 1.15 on all scenes, "it
    // basically died and froze after my first few words").
    if (state.playing) stopPlayback();
    wordCutClear();
    camPopClose();
    state.currentProject = r.project;
    state._wavePeaksFor = null;
    state._spkSplits = [];
    // The words didn't change -- only their times. Shift the local
    // transcript in place (the server re-keys its cache the same way), so
    // the lane is correct IMMEDIATELY instead of stale-then-empty while
    // whisper re-runs.
    if (state._transcript && r.bake_from != null) {
      var dC = r.bake_to - r.bake_from;
      state._transcript = state._transcript
        .filter(function(w) { var m = (w.start + w.end) / 2; return !(m >= r.bake_from && m < r.bake_to); })
        .map(function(w) {
          var m2 = (w.start + w.end) / 2;
          if (m2 < r.bake_to) return w;
          var s2 = Math.max(r.bake_from, w.start - dC);
          return { start: s2, end: Math.max(s2 + 0.05, w.end - dC), text: w.text };
        });
      state._transcriptFor = r.project.project_id;
    } else if (state._transcript && r.bake_seam != null) {
      var dR = r.restored_seconds || 0;
      state._transcript = state._transcript
        .map(function(w) { return w.start >= r.bake_seam - 0.01 ? { start: w.start + dR, end: w.end + dR, text: w.text } : w; });
      state._transcriptFor = r.project.project_id;
      // The restored span's words are unknown locally; a page reload will
      // re-transcribe the full take (the server dropped its cache).
    } else {
      state._transcript = null;
      state._transcriptFor = null;
    }
    state.totalDuration = calcTotalDuration();
    state.masterTime = Math.max(0, Math.min(seekTo || 0, state.totalDuration - 0.1));
    initAudio();
    renderSceneList();
    renderWordLane();
    startCompositePreview(r.project, { time: state.masterTime });
  }

  function speakerCutRequest(fromFilm, toFilm, btn) {
    if (btn) { btn.disabled = true; btn.textContent = 'Cutting\\u2026'; }
    api('POST', '/speaker-cut/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(state.currentProject.project_id), { from: Math.max(0, fromFilm), to: toFilm })
      .then(function(r) {
        studioStatus('\\u2702 Removed ' + r.removed_seconds + 's of talk \\u2014 the screen keeps its footage and re-fits. Reloading\\u2026', 'ok');
        afterSpeakerEdit(r, fromFilm - 1);
      })
      .catch(function(e) {
        if (btn) { btn.disabled = false; btn.textContent = '\\u2702 Cut failed'; }
        studioStatus('Cut failed: ' + e.message, 'err');
      });
  }

  function spkPopPlace(pop, anchorEl) {
    pop.style.display = 'block';
    var r = anchorEl.getBoundingClientRect();
    var pw = pop.offsetWidth || 280, ph = pop.offsetHeight || 140;
    pop.style.left = Math.max(8, Math.min(r.left + r.width / 2 - pw / 2, window.innerWidth - pw - 8)) + 'px';
    var py = r.top - ph - 10;
    if (py < 8) py = Math.min(window.innerHeight - ph - 8, r.bottom + 10);
    pop.style.top = py + 'px';
  }

  function spkPopOpen(fromBake, toBake, anchorEl) {
    var info = spkClipInfo();
    var pop = document.getElementById('cam-pop');
    if (!info || !pop) return;
    camPopClose();
    rvPopClose();
    wordCutClear();
    var filmFrom = info.at + fromBake;
    var filmTo = info.at + toBake;
    var len = toBake - fromBake;
    var html = '<div class="sp-head"><span class="sp-title"><b>Speaker take</b> \\u2014 ' + fmtTime(filmFrom) + ' \\u2192 ' + fmtTime(filmTo) + '</span><button class="sp-x" id="sp-x2">\\u2715</button></div>' +
      '<div class="sp-region" style="margin-bottom:7px;">Removing talk removes TIME: the film gets ' + len.toFixed(1) + 's shorter and the screen re-fits around its pins \\u2014 no screen footage is deleted.</div>' +
      '<div class="sp-row"><button class="rv-go secondary" id="sp-play" style="flex:1;">\\u25B6 Play this piece</button></div>' +
      '<div class="sp-row"><button class="rv-go secondary" id="sp-split" style="flex:1;" title="Drop a seam at the playhead \\u2014 then click a piece to remove or play just it">Split at playhead</button></div>' +
      '<div class="sp-row"><button class="rv-go secondary" id="sp-remove" style="flex:1;color:var(--destructive);border-color:var(--red-300);">\\uD83D\\uDDD1 Remove this piece (' + len.toFixed(1) + 's)</button></div>' +
      (spkSplits().length ? '<div class="sp-row"><button class="rv-go secondary" id="sp-clear-splits" style="flex:1;color:var(--content-secondary);">Clear split markers</button></div>' : '');
    pop.innerHTML = html;
    spkPopPlace(pop, anchorEl);
    document.getElementById('sp-x2').addEventListener('click', camPopClose);
    document.getElementById('sp-play').addEventListener('click', function() {
      camPopClose();
      var total = state.totalDuration || 1;
      scrub((filmFrom / total) * 1000);
      els.slider.value = (filmFrom / total) * 1000;
      if (!state.playing) togglePlay();
      state._stopAt = filmTo;
    });
    document.getElementById('sp-split').addEventListener('click', function() {
      var bake = (state.masterTime || 0) - info.at;
      if (bake <= 0.2 || bake >= info.bakeDur - 0.2) { studioStatus('Park the playhead inside the speaker clip first', 'err'); return; }
      var sp = spkSplits();
      if (!sp.some(function(s) { return Math.abs(s - bake) < 0.15; })) sp.push(bake);
      sp.sort(function(a, b) { return a - b; });
      camPopClose();
      renderLaneLabels();
      studioStatus('Seam dropped at ' + fmtTime(state.masterTime || 0) + ' \\u2014 click a piece to play or remove it', '');
    });
    document.getElementById('sp-remove').addEventListener('click', function() {
      speakerCutRequest(filmFrom, filmTo, this);
    });
    var cs = document.getElementById('sp-clear-splits');
    if (cs) cs.addEventListener('click', function() { state._spkSplits = []; camPopClose(); renderLaneLabels(); });
  }

  function spkRestoreOpen(cut, seamFilm, anchorEl) {
    var pop = document.getElementById('cam-pop');
    if (!pop) return;
    camPopClose();
    rvPopClose();
    var len = cut.src_end - cut.src_start;
    pop.innerHTML = '<div class="sp-head"><span class="sp-title"><b>Removed talk</b> \\u2014 ' + len.toFixed(1) + 's</span><button class="sp-x" id="sp-x3">\\u2715</button></div>' +
      '<div class="sp-region" style="margin-bottom:7px;">Restoring puts the time back: the film grows ' + len.toFixed(1) + 's at this seam and the screen relaxes toward its natural pace. (Captions inside the span were derived text \\u2014 they do not come back.)</div>' +
      '<div class="sp-row"><button class="rv-go" id="sp-restore" style="flex:1;">\\u21A9 Restore ' + len.toFixed(1) + 's</button></div>';
    spkPopPlace(pop, anchorEl);
    document.getElementById('sp-x3').addEventListener('click', camPopClose);
    document.getElementById('sp-restore').addEventListener('click', function() {
      var btn = this;
      btn.disabled = true;
      btn.textContent = 'Restoring\\u2026';
      api('POST', '/speaker-restore/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(state.currentProject.project_id), { src_start: cut.src_start, src_end: cut.src_end })
        .then(function(r) {
          studioStatus('\\u21A9 Restored ' + r.restored_seconds + 's of talk. Reloading\\u2026', 'ok');
          afterSpeakerEdit(r, seamFilm - 1);
        })
        .catch(function(e) {
          btn.disabled = false;
          btn.textContent = 'Restore failed';
          studioStatus('Restore failed: ' + e.message, 'err');
        });
    });
  }

  // ── Camera takes: trim and cut a scene's take (core/take-edits.ts) ──
  // The take's cut list is on the recording's clock; the clip plays the cut
  // copy. These mirror core/take-clock.ts.
  function takeCutClock(cuts, src) {
    var removed = 0;
    (cuts || []).forEach(function(c) {
      if (c.src_end <= src) removed += c.src_end - c.src_start;
      else if (c.src_start < src) removed += src - c.src_start;
    });
    return src - removed;
  }
  // quiet: one of several edits in a row -- the caller reloads once at the end.
  function takeEditRequest(si, body, verb, quiet) {
    var p = state.currentProject;
    if (!p) return Promise.resolve();
    body.scene_index = si;
    studioStatus(verb + '…', '');
    return api('POST', '/take-edit/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(p.project_id), body).then(function(r) {
      state._takeEditN = (state._takeEditN || 0) + 1;
      if (quiet) { state.currentProject = r.project; return r; }
      var d = r.shortened || 0;
      studioStatus('Scene ' + (si + 1) + ' take: ' + r.seconds.toFixed(2) + 's' + (Math.abs(d) >= 0.01 ? ' (' + (d > 0 ? d.toFixed(2) + 's shorter' : (-d).toFixed(2) + 's longer') + ')' : '') + '.', 'ok');
      afterSpeakerEdit(r, Math.max(0, sceneStartFor(si) - 0.5));
      loadTranscript();
      return r;
    }).catch(function(e) { studioStatus('Take edit failed: ' + (e.message || e), 'err'); throw e; });
  }
  // Drag a take's edge to trim it: the left edge takes time off the start,
  // the right edge off the end (dragging outward gives it back).
  function takeLaneEdges(blk, si, total) {
    ['l', 'r'].forEach(function(side) {
      var h = document.createElement('div');
      h.className = 'spk-h ' + side;
      h.title = side === 'l' ? 'Drag to trim the start of the take' : 'Drag to trim the end of the take';
      h.addEventListener('click', function(ev) { ev.stopPropagation(); });
      h.addEventListener('mousedown', function(ev) {
        ev.preventDefault(); ev.stopPropagation();
        var trackEl = blk.parentElement;
        var pxPerSec = (trackEl ? trackEl.getBoundingClientRect().width : 1) / (total || 1);
        var x0 = ev.clientX, left0 = blk.offsetLeft, width0 = blk.offsetWidth, secs = 0;
        var tip = document.createElement('div');
        tip.className = 'spk-drag';
        blk.appendChild(tip);
        h.classList.add('on');
        function move(e2) {
          var dx = e2.clientX - x0;
          // Seconds taken off (negative: given back), in what plays.
          secs = Math.round((side === 'l' ? dx : -dx) / pxPerSec * 100) / 100;
          secs = Math.min(secs, Math.max(0, width0 / pxPerSec - 0.5));
          var px = secs * pxPerSec;
          if (side === 'l') { blk.style.left = (left0 + px) + 'px'; blk.style.width = Math.max(4, width0 - px) + 'px'; }
          else blk.style.width = Math.max(4, width0 - px) + 'px';
          tip.textContent = secs >= 0 ? '−' + secs.toFixed(2) + 's' : '+' + (-secs).toFixed(2) + 's';
        }
        function up() {
          document.removeEventListener('mousemove', move);
          document.removeEventListener('mouseup', up);
          h.classList.remove('on');
          tip.remove();
          blk._dragged = true;
          setTimeout(function() { blk._dragged = false; }, 0);
          if (Math.abs(secs) < 0.02) { renderLaneLabels(); return; }
          var body = { op: 'trim' };
          body[side === 'l' ? 'head' : 'tail'] = secs;
          takeEditRequest(si, body, secs > 0 ? 'Trimming the take' : 'Giving the take back').catch(function() { renderLaneLabels(); });
        }
        document.addEventListener('mousemove', move);
        document.addEventListener('mouseup', up);
      });
      blk.appendChild(h);
    });
  }
  // The take's card: nudge its edges, cut between two marks, restore a cut.
  function takePopOpen(si, anchorEl) {
    var p = state.currentProject;
    var tk = sceneTakeFor(si);
    var pop = document.getElementById('cam-pop');
    if (!p || !tk || !pop) return;
    camPopClose(); rvPopClose(); wordCutClear();
    var sc = p.scenes[si] || {};
    var mark = state._takeMark && state._takeMark.si === si ? state._takeMark.t : null;
    var cuts = tk.cuts || [];
    var h = '<div class="sp-head"><span class="sp-title"><b>Scene ' + (si + 1) + ' take</b> — ' + Number(sc.duration_seconds || 0).toFixed(2) + 's</span><button class="sp-x" id="tk-x">✕</button></div>'
      + '<div class="sp-region" style="margin-bottom:8px;">Trim or cut what plays. The scene gets shorter; a cut inside is a jump cut. The blur, alpha and recast versions follow.</div>'
      + '<div class="tk-row"><span class="tk-lab">Start</span><button class="rv-go secondary" data-tk="head" data-v="-0.1" title="Give 0.1s back">+0.1s</button><button class="rv-go secondary" data-tk="head" data-v="0.1" title="Trim 0.1s off the start">−0.1s</button></div>'
      + '<div class="tk-row"><span class="tk-lab">End</span><button class="rv-go secondary" data-tk="tail" data-v="-0.1" title="Give 0.1s back">+0.1s</button><button class="rv-go secondary" data-tk="tail" data-v="0.1" title="Trim 0.1s off the end">−0.1s</button></div>'
      + '<div class="sp-row"><button class="rv-go secondary" id="tk-mark" style="flex:1;">' + (mark == null ? 'Mark cut start at playhead' : 'Cut from ' + fmtTime(mark) + ' to playhead') + '</button></div>'
      + (mark != null ? '<div class="sp-row"><button class="rv-go secondary" id="tk-unmark" style="flex:1;color:var(--content-secondary);">Clear the mark</button></div>' : '')
      + cuts.map(function(c, i) {
          return '<div class="tk-row"><span class="tk-lab">Cut ' + (c.src_end - c.src_start).toFixed(2) + 's at ' + ((takeCutClock(cuts, c.src_start) - takeCutClock(cuts, tk.trim_start || 0)) / (tk.speed || 1)).toFixed(2) + 's</span><button class="rv-go secondary" data-tk-restore="' + i + '">↩ Restore</button></div>';
        }).join('')
      + '<div class="sp-region" style="margin-top:4px;">Or shift-click the first and last word on the word lane to cut them.</div>'
      + takePaceRow(tk)
      + takeFramingRow(p, si, tk)
      // A new take, any way: one button into the take dialog (Marc: not six here).
      + '<div class="sp-row" style="margin-top:8px;padding-top:8px;border-top:1px solid var(--border-secondary);"><button class="rv-go secondary" id="tk-replace" style="flex:1;">Replace this take&#8230;</button></div>';
    pop.innerHTML = h;
    spkPopPlace(pop, anchorEl);
    document.getElementById('tk-x').addEventListener('click', camPopClose);
    document.getElementById('tk-replace').addEventListener('click', function() { camPopClose(); openTakeDialog(p, si, tk); });
    pop.querySelectorAll('[data-tk]').forEach(function(b) {
      b.addEventListener('click', function() {
        var body = { op: 'trim' }; body[b.getAttribute('data-tk')] = Number(b.getAttribute('data-v'));
        b.disabled = true;
        takeEditRequest(si, body, 'Trimming the take').then(function() { takePopOpen(si, anchorEl.isConnected ? anchorEl : document.querySelector('.spk-clip')); }, function() { b.disabled = false; });
      });
    });
    pop.querySelectorAll('[data-tk-restore]').forEach(function(b) {
      b.addEventListener('click', function() {
        var c = cuts[Number(b.getAttribute('data-tk-restore'))];
        b.disabled = true;
        takeEditRequest(si, { op: 'restore', src_start: c.src_start, src_end: c.src_end }, 'Restoring the cut').then(function() { camPopClose(); }, function() { b.disabled = false; });
      });
    });
    // PACE: the take plays faster (or slower) than it was recorded, pitch
    // kept; the captions and word-timed graphics follow. THIS scene by
    // default (Marc, Oct 8: "I love the pace of the first scene ... the
    // second one's bad"); "All scenes" is the opt-in for the whole film.
    pop.querySelectorAll('[data-tk-pace]').forEach(function(b) {
      b.addEventListener('click', function() {
        var sp = Number(b.getAttribute('data-tk-pace'));
        var all = document.getElementById('tk-pace-all') && document.getElementById('tk-pace-all').checked;
        pop.querySelectorAll('[data-tk-pace]').forEach(function(x) { x.disabled = true; });
        var scenes = all ? (p.speaker_track && p.speaker_track.clips || []).map(function(c) { return c.scene_index; }).filter(function(x, i, a) { return x != null && a.indexOf(x) === i; }) : [si];
        // One reload at the end, not one per scene: each reload mid-playback
        // swapped a take under the playhead and froze the preview. Play
        // waits until every scene is paced.
        if (state.playing) stopPlayback();
        els.playBtn.disabled = true;
        var chain = Promise.resolve(), last = null;
        scenes.forEach(function(sx) { chain = chain.then(function() { return takeEditRequest(sx, { op: 'speed', speed: sp }, 'Setting the pace' + (all ? ' (scene ' + (sx + 1) + ' of ' + scenes.length + ')' : ''), true).then(function(r) { last = r; }); }); });
        chain.then(function() {
          els.playBtn.disabled = false;
          camPopClose();
          if (!last) return;
          studioStatus('Pace ' + sp + 'x' + (all ? ' on every scene' : ' on scene ' + (si + 1)) + '.', 'ok');
          afterSpeakerEdit(last, all ? 0 : Math.max(0, sceneStartFor(si) - 0.5));
          loadTranscript();
        }, function() {
          els.playBtn.disabled = false;
          pop.querySelectorAll('[data-tk-pace]').forEach(function(x) { x.disabled = false; });
          // Scenes already paced before the failure: show them.
          if (last) { afterSpeakerEdit(last, 0); loadTranscript(); }
        });
      });
    });
    pop.querySelectorAll('[data-tk-frame]').forEach(function(b) {
      b.addEventListener('click', function() {
        var fr = b.getAttribute('data-tk-frame');
        pop.querySelectorAll('[data-tk-frame]').forEach(function(x) { x.disabled = true; });
        api('POST', '/recast/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(p.project_id), { action: 'frame', frame: fr, scenes: [si] }).then(function(r) {
          var sk = (r && r.skipped || [])[0];
          if (sk) { studioStatus('Scene ' + (si + 1) + ': ' + sk.reason, 'err'); takePopOpen(si, anchorEl); return; }
          camPopClose();
          studioStatus('Reframing scene ' + (si + 1) + ' (' + fr + ') \u2014 it updates here when it lands', 'ok');
        }).catch(function(e) { studioStatus((e && e.message) || 'Reframing failed', 'err'); takePopOpen(si, anchorEl); });
      });
    });
    var um = document.getElementById('tk-unmark');
    if (um) um.addEventListener('click', function() { state._takeMark = null; takePopOpen(si, anchorEl); });
    document.getElementById('tk-mark').addEventListener('click', function() {
      var t = (state.masterTime || 0) - sceneStartFor(si);
      if (!(t >= 0 && t <= (sc.duration_seconds || 0))) { studioStatus('Park the playhead inside scene ' + (si + 1) + ' first', 'err'); return; }
      if (mark == null) { state._takeMark = { si: si, t: state.masterTime || 0 }; takePopOpen(si, anchorEl); return; }
      var a = Math.min(mark, state.masterTime || 0) - sceneStartFor(si), z = Math.max(mark, state.masterTime || 0) - sceneStartFor(si);
      state._takeMark = null;
      camPopClose();
      takeEditRequest(si, { op: 'cut', from: Math.max(0, a), to: z }, 'Cutting the take');
    });
  }
  // The scene's voice is kept as read; its pace is played on top (the take
  // gets it once Seedance hands the take back), so the heard read plays it too.
  document.addEventListener('play', function(e) {
    var el = e.target, r = el && el.getAttribute && Number(el.getAttribute('data-rate'));
    if (r > 0 && el.playbackRate !== r) { try { el.playbackRate = r; } catch (eR) {} }
  }, true);
  function takePaceRow(tk) {
    // The take's own speed is always one of the buttons, lit: a pace set
    // anywhere but these presets (edit_speaker speed 1.09) showed every
    // button unlit, and read as 1x.
    var cur = Math.round((tk.speed || 1) * 100) / 100;
    var paces = [1, 1.1, 1.15, 1.2];
    if (paces.indexOf(cur) < 0) paces = paces.concat([cur]).sort(function(a, b) { return a - b; });
    var btns = paces.map(function(v) {
      return '<button class="rv-go ' + (Math.abs(cur - v) < 0.001 ? '' : 'secondary') + '" data-tk-pace="' + v + '">' + v + 'x</button>';
    }).join('');
    return '<div class="tk-row" style="margin-top:8px;padding-top:8px;border-top:1px solid var(--border-secondary);"><span class="tk-lab">Pace</span>' + btns + '</div>'
      + '<div class="sp-row" style="font-size:12px;color:var(--content-secondary);"><label><input type="checkbox" id="tk-pace-all"> All scenes</label></div>';
  }
  // ── A voice-only film's lines (POST /api/voice-line, core/voice-lines.ts) ──
  function voiceLines(p) {
    var out = [];
    ((p && p.audio && p.audio.tracks) || []).forEach(function(t) {
      var m = /^vo_scene_(\\d+)$/.exec(String(t.id || ''));
      if (m && t.type === 'voiceover') out.push({ si: Number(m[1]), track: t });
    });
    return out.sort(function(a, b) { return a.si - b.si; });
  }
  function voiceLineText(p, si) {
    var vl = voiceLines(p).filter(function(x) { return x.si === si; })[0];
    var sc = (p.scenes || [])[si] || {};
    var sb = (p.storyboard && p.storyboard.scenes && p.storyboard.scenes[si]) || {};
    return String((vl && vl.track.text) || (sc.audio_hints && sc.audio_hints.voiceover_text) || sb.voiceover_text || '');
  }
  function voiceLineDone(r, si, verb) {
    studioStatus(verb, 'ok');
    afterSpeakerEdit(r, Math.max(0, sceneStartFor(si) - 0.5));
    loadTranscript();
    renderLaneLabels();
    return r;
  }
  function voiceLineRequest(si, body, verb) {
    var p = state.currentProject;
    if (!p) return Promise.resolve();
    body.scene_index = si;
    studioStatus(verb + '… (reading the line and re-fitting the film)', '');
    return api('POST', '/voice-line/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(p.project_id), body)
      .then(function(r) { return voiceLineDone(r, si, 'Scene ' + (si + 1) + ' voice updated; the film re-fit to it.'); })
      .catch(function(e) { studioStatus('Voice line failed: ' + (e.message || e), 'err'); throw e; });
  }
  function voiceLineUpload(si, blob, ext) {
    var p = state.currentProject;
    if (!p) return Promise.resolve();
    studioStatus('Uploading your recording…', '');
    var url = '/api' + withToken('/voice-line/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(p.project_id) + '?scene=' + si + '&name=line.' + ext);
    var headers = { 'Content-Type': 'application/octet-stream' };
    if (_token) headers['Authorization'] = 'Bearer ' + _token;
    liveSync.suppressUntil = Date.now() + 8000;
    return fetch(url, { method: 'POST', headers: headers, body: blob }).then(function(res) {
      return res.json().catch(function() { return null; }).then(function(j) {
        if (!res.ok) throw new Error((j && j.error) || ('API error ' + res.status));
        return voiceLineDone(j, si, 'Scene ' + (si + 1) + ': your recording is the line now.');
      });
    }).catch(function(e) { studioStatus('Recording failed: ' + (e.message || e), 'err'); throw e; });
  }
  // The voice lines' level (every line), live while dragging.
  function voiceLinesLevel(p) {
    var lines = voiceLines(p);
    return lines.length ? (typeof lines[0].track.volume === 'number' ? lines[0].track.volume : 1) : 1;
  }
  function voiceLinesApplyLevel(v) {
    var p = state.currentProject;
    voiceLines(p).forEach(function(vl) { vl.track.volume = v; });
    state.audioElements.forEach(function(a) { if (a._trackType === 'voiceover') { a._baseVolume = v; try { a.volume = effVolume(a); } catch (eL) {} } });
  }
  function voiceLinesSaveLevel(p, v) {
    return api('POST', '/speaker-level/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(p.project_id), { volume: v })
      .then(function() { studioStatus('Voice level: ' + Math.round(v * 100) + '%.', 'ok'); })
      .catch(function(e) { studioStatus(e.message || String(e), 'err'); });
  }
  function voicePopOpen(si, anchorEl) {
    var p = state.currentProject;
    var pop = document.getElementById('cam-pop');
    var vl = p && voiceLines(p).filter(function(x) { return x.si === si; })[0];
    if (!p || !pop || !vl) return;
    camPopClose(); rvPopClose(); wordCutClear();
    var sc = p.scenes[si] || {};
    var tr = vl.track;
    var cur = tr.speed || 1;
    var lvl = Math.round(voiceLinesLevel(p) * 100);
    // In a film a person carries, the voice is a scene still waiting for its
    // picture: the take dialog, on Generate (made from this voice).
    var sbV = ((p.storyboard || {}).scenes || [])[si] || {};
    var gV = (p.treatment && p.treatment.filmGrammar) || '';
    var pictureNeed = (gV === 'speaker' || gV === 'creator-cut') ? (sbV.assets || []).findIndex(function(a) { return a && a.type === 'camera_video' && a.use !== 'clip'; }) : -1;
    var esc = function(x) { return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
    var h = '<div class="sp-head"><span class="sp-title"><b>Scene ' + (si + 1) + ' voice</b> — ' + Number(sc.duration_seconds || 0).toFixed(2) + 's</span><button class="sp-x" id="vl-x">✕</button></div>'
      + '<div class="sp-region" style="margin-bottom:8px;">' + (tr.take ? 'Your recording.' : 'A generated read' + (tr.voice ? ' (' + esc(tr.voice) + ')' : '') + '.') + ' Any change re-fits the film: the scene runs to the line, and word-timed graphics and sounds follow.</div>'
      + '<div class="tk-row"><span class="tk-lab">Pace</span>' + [1, 1.1, 1.15, 1.2].map(function(v) {
          return '<button class="rv-go ' + (Math.abs(cur - v) < 0.001 ? '' : 'secondary') + '" data-vl-pace="' + v + '">' + v + 'x</button>';
        }).join('') + '</div>'
      + '<div class="sp-row" style="font-size:12px;color:var(--content-secondary);"><label><input type="checkbox" id="vl-pace-all"> All scenes</label></div>'
      + '<div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--border-secondary);"><textarea id="vl-text" rows="3" style="width:100%;box-sizing:border-box;font:13px/1.4 var(--font-sans, inherit);border:1px solid var(--border-tertiary);border-radius:6px;padding:6px;resize:vertical;">' + esc(voiceLineText(p, si)) + '</textarea></div>'
      + '<div class="sp-row"><button class="rv-go secondary" id="vl-revoice" style="flex:1;">' + (tr.take ? 'Replace my recording with a read of these words' : 'Re-read these words') + '</button></div>'
      + '<div class="sp-row" id="vl-rec-row"><button class="rv-go secondary" id="vl-rec" style="flex:1;">● Record it yourself</button></div>'
      + (pictureNeed >= 0 ? '<div class="sp-row"><button class="rv-go secondary" id="vl-picture" style="flex:1;" title="A performance of you made from this voice, or a camera take">Put a picture on it&#8230;</button></div>' : '')
      + '<div class="tk-row" style="margin-top:8px;padding-top:8px;border-top:1px solid var(--border-secondary);"><span class="tk-lab">Level</span><input type="range" id="vl-vol" min="0" max="100" step="1" value="' + lvl + '" style="flex:1;"><span id="vl-vol-n" style="min-width:38px;text-align:right;">' + lvl + '%</span></div>';
    pop.innerHTML = h;
    spkPopPlace(pop, anchorEl);
    var again = function() { return anchorEl && anchorEl.isConnected ? anchorEl : document.querySelector('.spk-voice'); };
    document.getElementById('vl-x').addEventListener('click', function() { voiceRecStop(true); camPopClose(); });
    pop.querySelectorAll('[data-vl-pace]').forEach(function(b) {
      b.addEventListener('click', function() {
        var all = document.getElementById('vl-pace-all') && document.getElementById('vl-pace-all').checked;
        pop.querySelectorAll('button').forEach(function(x) { x.disabled = true; });
        voiceLineRequest(si, { speed: Number(b.getAttribute('data-vl-pace')), all: !!all }, 'Setting the pace' + (all ? ' on every line' : ''))
          .then(function() { camPopClose(); }, function() { voicePopOpen(si, again()); });
      });
    });
    document.getElementById('vl-revoice').addEventListener('click', function() {
      var text = document.getElementById('vl-text').value.trim();
      if (!text) { studioStatus('Write the line first', 'err'); return; }
      pop.querySelectorAll('button').forEach(function(x) { x.disabled = true; });
      voiceLineRequest(si, { text: text }, 'Re-reading scene ' + (si + 1))
        .then(function() { camPopClose(); }, function() { voicePopOpen(si, again()); });
    });
    document.getElementById('vl-rec').addEventListener('click', function() { voiceRecStart(si, again); });
    var picBtn = document.getElementById('vl-picture');
    if (picBtn) picBtn.addEventListener('click', function() { camPopClose(); openNeedPicker(p, si, pictureNeed, { start: 'generate' }); });
    var vol = document.getElementById('vl-vol'), voln = document.getElementById('vl-vol-n');
    vol.addEventListener('input', function() { voln.textContent = vol.value + '%'; voiceLinesApplyLevel(parseInt(vol.value, 10) / 100); });
    vol.addEventListener('change', function() { voiceLinesSaveLevel(p, parseInt(vol.value, 10) / 100); });
  }
  // RECORD IT YOURSELF: the microphone, the line on screen to read, Stop
  // uploads it and it becomes the scene's line (levelled like every line).
  var voiceRec = null;
  function voiceRecStop(discard) {
    if (!voiceRec) return;
    var r = voiceRec; voiceRec = null;
    r.discard = !!discard;
    clearInterval(r.timer);
    try { if (r.rec.state !== 'inactive') r.rec.stop(); } catch (eS) {}
    r.stream.getTracks().forEach(function(t) { t.stop(); });
  }
  function voiceRecStart(si, anchorFn) {
    var row = document.getElementById('vl-rec-row');
    if (!row) return;
    if (!navigator.mediaDevices || !window.MediaRecorder) { studioStatus('This browser cannot record here', 'err'); return; }
    // The mic as it is: the browser's call processing rode Marc's level down
    // ~10 dB after the first two seconds of every take (B5, Oct 23), and
    // the server sets each line's loudness anyway.
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: false } }).then(function(stream) {
      var mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].filter(function(m) { return MediaRecorder.isTypeSupported(m); })[0] || '';
      var rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      var chunks = [];
      var t0 = Date.now();
      voiceRec = { rec: rec, stream: stream, discard: false, timer: 0 };
      var me = voiceRec;
      rec.ondataavailable = function(e) { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = function() {
        if (me.discard) return;
        var type = rec.mimeType || mime || 'audio/webm';
        var ext = /mp4/.test(type) ? 'm4a' : 'webm';
        var blob = new Blob(chunks, { type: type });
        row.innerHTML = '<span class="sp-region">Attaching your recording…</span>';
        voiceLineUpload(si, blob, ext).then(function() { camPopClose(); }, function() { voicePopOpen(si, anchorFn()); });
      };
      rec.start(250);
      row.innerHTML = '<button class="rv-go" id="vl-rec-stop" style="flex:1;">■ Stop — <span id="vl-rec-t">0.0s</span></button>';
      me.timer = setInterval(function() { var el = document.getElementById('vl-rec-t'); if (el) el.textContent = ((Date.now() - t0) / 1000).toFixed(1) + 's'; }, 100);
      document.getElementById('vl-rec-stop').addEventListener('click', function() { voiceRecStop(false); });
      studioStatus('Recording — read the line in the box, then Stop.', '');
    }).catch(function(e) { studioStatus('Microphone: ' + (e.message || e), 'err'); });
  }
  // FRAMING (a recast whose picture is another shape -- a landscape look in
  // a portrait film): how far back the actor sits. Refitted from the kept
  // original on the server, no vendor call (Marc: "it puts the camera so
  // close ... I have the footage").
  function takeFramingRow(p, si, tk) {
    var sb = (p.storyboard && p.storyboard.scenes && p.storyboard.scenes[si]) || {};
    var castId = sb.cast !== undefined ? sb.cast : (p.speaker_cast || null);
    var entry = castId && tk.actors ? tk.actors[castId] : null;
    if (!entry) return '';
    var cur = entry.frame || 'tight';
    var btns = [['tight', 'Tight'], ['medium', 'Medium'], ['wide', 'Wide']].map(function(f) {
      return '<button class="rv-go ' + (cur === f[0] ? '' : 'secondary') + '" data-tk-frame="' + f[0] + '"' + (entry.wide ? '' : ' disabled') + '>' + f[1] + '</button>';
    }).join('');
    return '<div class="tk-row" style="margin-top:8px;padding-top:8px;border-top:1px solid var(--border-secondary);"><span class="tk-lab">Framing</span>' + btns + '</div>'
      + (entry.wide ? '' : '<div class="sp-region">This recast was made before its wide footage was kept. Recast the scene again to change its framing.</div>');
  }
  // Shift-click two words of a camera take: cut them (one scene at a time).
  function takeWordCutSelect(seg, el) {
    if (!wcut.a) {
      wcut.a = { seg: seg, el: el };
      el.classList.add('wl-sel');
      studioStatus('First word marked — shift-click the LAST word of the span to cut', '');
      return;
    }
    wcut.b = { seg: seg, el: el };
    el.classList.add('wl-sel');
    var from = Math.min(wcut.a.seg.start, wcut.b.seg.start) - 0.04;
    var to = Math.max(wcut.a.seg.end, wcut.b.seg.end) + 0.04;
    var ia = compositeSceneForTime(Math.max(0, from + 0.05)), ib = compositeSceneForTime(Math.max(0, to - 0.05));
    if (!ia || !ib || ia.index !== ib.index) { wordCutClear(); studioStatus('A cut stays inside one scene’s take — pick two words of the same scene', 'err'); return; }
    var si = ia.index, s0 = sceneStartFor(si);
    var btn = document.createElement('button');
    btn.id = 'word-cut-btn';
    btn.textContent = '✂ Cut ' + (to - from).toFixed(1) + 's';
    btn.title = 'Cut these words out of scene ' + (si + 1) + '’s take (a jump cut; the scene gets shorter)';
    var total = state.totalDuration || 1;
    btn.style.left = Math.min(97, ((to / total) * 100)).toFixed(2) + '%';
    btn.style.top = (laneLayout().speaker + 40) + 'px';
    btn.addEventListener('click', function() {
      btn.disabled = true; btn.textContent = 'Cutting…';
      takeEditRequest(si, { op: 'cut', from: Math.max(0, from - s0), to: to - s0 }, 'Cutting the take');
    });
    document.getElementById('timeline-track').appendChild(btn);
  }

  // ── Word-cut selection (ROADMAP #8 stage 4): shift-click the first and
  // last word of a span, confirm, and the referee removes that film time
  // from speaker + screen + captions + audio in one pass. ──
  var wcut = { a: null, b: null };

  function wordCutClear() {
    document.querySelectorAll('.wl-word.wl-sel').forEach(function(n) { n.classList.remove('wl-sel'); });
    document.getElementById('word-cut-btn')?.remove();
    wcut.a = null; wcut.b = null;
  }

  function wordCutSelect(seg, el) {
    var p = state.currentProject;
    if (p && !(p.speaker && p.speaker.clips && p.speaker.clips.length) && speakerTrackIsPerScene()) { takeWordCutSelect(seg, el); return; }
    if (!p || !p.speaker || !p.speaker.clips || p.speaker.clips.length !== 1) {
      studioStatus('This film has no speaker lane to cut (older project?)', 'err');
      return;
    }
    if (!wcut.a) {
      wcut.a = { seg: seg, el: el };
      el.classList.add('wl-sel');
      studioStatus('First word marked — shift-click the LAST word of the span to cut', '');
      return;
    }
    wcut.b = { seg: seg, el: el };
    el.classList.add('wl-sel');
    var off = speakerTrackIsPerScene() ? 0 : speakerFilmOffset() - (state.speakerTrimStart || 0);
    var from = Math.min(wcut.a.seg.start, wcut.b.seg.start) + off - 0.06;
    var to = Math.max(wcut.a.seg.end, wcut.b.seg.end) + off + 0.06;
    var btn = document.createElement('button');
    btn.id = 'word-cut-btn';
    btn.textContent = '\\u2702 Cut ' + (to - from).toFixed(1) + 's';
    btn.title = 'Remove this span of speech AND the matching screen time from the film';
    var track = document.getElementById('timeline-track');
    var total = state.totalDuration || 1;
    btn.style.left = Math.min(97, ((to / total) * 100)).toFixed(2) + '%';
    btn.style.top = (laneLayout().speaker + 40) + 'px';
    btn.addEventListener('click', function() {
      speakerCutRequest(Math.max(0, from), to, btn);
    });
    track.appendChild(btn);
  }

  function renderWordLane() {
    var wrap = document.getElementById('word-lane');
    if (!wrap) return;
    wrap.innerHTML = '';
    var p = state.currentProject;
    var total = state.totalDuration || calcTotalDuration();
    if (!p || !p.scenes || !(total > 0)) return;
    wordCutClear();
    renderLaneLabels();
    function addSpan(t0, dur2, text) {
      var span = document.createElement('div');
      span.className = 'wl-word';
      span.style.left = ((t0 / total) * 100).toFixed(2) + '%';
      span.style.width = Math.max(0.5, ((dur2 / total) * 100)).toFixed(2) + '%';
      span.textContent = '“' + text + '”';
      span.title = text + ' — ' + t0.toFixed(1) + 's';
      span.addEventListener('click', function(ev) {
        ev.stopPropagation();
        scrub(Math.round((t0 / total) * 1000));
        els.slider.value = Math.round((t0 / total) * 1000);
      });
      wrap.appendChild(span);
      return span;
    }
    // The REAL transcript (whisper on the speaker recording) wins; the
    // storyboard's planned beat script is the fallback approximation.
    if (state._transcript && state._transcript.length) {
      // Word-level: every word FULLY visible (no width clamp, no clipping),
      // staggered across two mini-rows so neighbors don't collide. Clicking
      // a word seeks there and opens the pin picker -- "pin the media to
      // this word".
      // A per-scene track's transcript is already on the film clock (the
      // server lays each take at its scene); the continuous track's is in
      // the recording's own seconds.
      var wOff = (state._transcriptPerScene || speakerTrackIsPerScene()) ? 0 : speakerFilmOffset() - (state.speakerTrimStart || 0);
      state._transcript.forEach(function(seg2) {
        var t0 = Math.max(0, seg2.start + wOff);
        if (seg2.end + wOff <= 0 || t0 >= total) return;
        var sp = document.createElement('div');
        sp.className = 'wl-word';
        sp.style.left = ((t0 / total) * 100).toFixed(2) + '%';
        sp.textContent = seg2.text;
        sp.title = '“' + seg2.text + '” — ' + t0.toFixed(1) + 's. Click: jump here and pin the screencast to this word. Shift-click: mark it for a speaker cut.';
        sp.addEventListener('click', function(ev) {
          ev.stopPropagation();
          if (ev.shiftKey) { wordCutSelect(seg2, sp); return; }
          wordCutClear();
          scrub(Math.round((t0 / total) * 1000));
          els.slider.value = Math.round((t0 / total) * 1000);
          followPlayhead(true);
          pinAtPlayhead(sp);
        });
        wrap.appendChild(sp);
      });
      return;
    }
    p.scenes.forEach(function(scene, si) {
      var beats = scene.beats ||
        (p.storyboard && p.storyboard.scenes && p.storyboard.scenes[si] && p.storyboard.scenes[si].beats) || [];
      var sceneStart = sceneStartFor(si);
      var bt = 0;
      beats.forEach(function(b) {
        var bd = b.duration_seconds || 0;
        var text = (b.voiceover_text || b.voiceover || '').trim();
        if (bd > 0 && text) addSpan(sceneStart + bt, bd, text);
        bt += bd;
      });
    });
  }

  // Timeline zoom: the track grows to zoom x width inside the scroller;
  // every lane is percent-positioned, so words/blocks/pills spread together.
  // Manual ceiling 40x: pinning targets ONE word, so the lane must zoom
  // until every word is fully legible (at 8x a 2-minute narration still
  // renders as colliding fragments). The wave canvas caps its own internal
  // resolution, so a wide track costs nothing.
  function setTimelineZoom(z) {
    state.tlZoom = Math.max(1, Math.min(40, z));
    var track = document.getElementById('timeline-track');
    if (!track) return;
    track.style.width = WATCH ? '100%' : (state.tlZoom * 100) + '%';
    renderWaveStrip();
    renderMediaLane(); // chip leveling is pixel-based; recompute at the new zoom
    followPlayhead(true);
  }

  // Default zoom = the level where transcript words are actually readable:
  // estimate each word's pixel width and pick the zoom (85th percentile of
  // word-density needs, capped 8x) where neighbors stop colliding. Runs
  // once per project; manual +/- wins after first touch.
  function autoFitTimelineZoom() {
    var sw = document.getElementById('slider-wrap');
    var total = state.totalDuration || calcTotalDuration();
    var tr = state._transcript;
    if (!sw || !tr || !tr.length || !(total > 0) || state._userZoomed) return;
    var base = sw.clientWidth || 1000;
    var needs = [];
    for (var i = 0; i < tr.length - 1; i++) {
      var gap = Math.max(0.05, tr[i + 1].start - tr[i].start);
      var px = tr[i].text.length * 6 + 10;
      needs.push(px / ((gap / total) * base));
    }
    if (!needs.length) return;
    needs.sort(function(a, b) { return a - b; });
    var need = needs[Math.floor(needs.length * 0.85)];
    // Auto-fit keeps its own modest ceiling: the default view should show
    // context, not open at maximum magnification -- deep zoom is a manual +.
    if (need > 1.05) setTimelineZoom(Math.min(8, need));
  }

  // Keep the playhead in view while playing (page-scroll like every NLE).
  function followPlayhead(force) {
    var sw = document.getElementById('slider-wrap');
    var track = document.getElementById('timeline-track');
    var total = state.totalDuration || calcTotalDuration();
    if (!sw || !track || !(total > 0) || track.offsetWidth <= sw.clientWidth + 2) return;
    var px = ((state.masterTime || 0) / total) * track.offsetWidth;
    var lo = sw.scrollLeft + sw.clientWidth * 0.1;
    var hi = sw.scrollLeft + sw.clientWidth * 0.9;
    if (force || px < lo || px > hi) sw.scrollLeft = Math.max(0, px - sw.clientWidth / 2);
  }

  // Fetch the real transcript once per project; re-render the lane on arrival.
  function loadTranscript() {
    var p = state.currentProject;
    if (!p || state._transcriptFor === p.project_id) return;
    state._transcriptFor = p.project_id;
    state._transcript = null;
    api('/speaker-transcript/' + state.tenantId + '/' + p.project_id).then(function(r) {
      if (r && r.available && r.segments && r.segments.length) {
        state._transcript = r.segments;
        // Per-scene words (takes, or one generated file per scene) are
        // already on the film clock.
        state._transcriptPerScene = !!r.per_scene;
        state._userZoomed = false;
        renderWordLane();
        autoFitTimelineZoom();
      }
    }).catch(function() {});
  }

  // Waveform strip behind the words: the speaker's amplitude, so silences
  // and emphasis are visible while aligning edits.
  function renderWaveStrip() {
    var cv = document.getElementById('wave-strip');
    var p = state.currentProject;
    if (!cv || !p) return;
    // Peaks are fetched ONCE per project and drawn synchronously from the
    // cache. Fetch-in-the-draw raced: an early call (project/zoom state not
    // yet settled) could resolve LAST and leave a stale unshifted bitmap.
    if (state._wavePeaksFor === p.project_id && state._wavePeaks) {
      drawWaveStrip(cv, state._wavePeaks);
      return;
    }
    if (state._wavePeaksLoading === p.project_id) return;
    state._wavePeaksLoading = p.project_id;
    api('/speaker-waveform/' + state.tenantId + '/' + p.project_id).then(function(r) {
      state._wavePeaksLoading = null;
      if (!r || !r.peaks || !r.peaks.length) return;
      state._wavePeaks = r;
      state._wavePeaksFor = p.project_id;
      drawWaveStrip(cv, r);
    }).catch(function() { state._wavePeaksLoading = null; });
  }

  function drawWaveStrip(cv, r) {
    var total = state.totalDuration || calcTotalDuration();
    if (!(total > 0)) return;
    // Size from the TRACK, not the canvas: a canvas's width attribute
    // over-constrains left:0;right:0, so its own rect stays at the
    // unzoomed width and the wave squeezes into the film's head while
    // every other lane spreads with the zoom.
    var trackEl = document.getElementById('timeline-track');
    var w = (trackEl ? trackEl.getBoundingClientRect().width : cv.getBoundingClientRect().width) || 300;
    cv.style.width = Math.round(w) + 'px';
    cv.width = Math.max(300, Math.min(8000, Math.round(w)));
    cv.height = 15;
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, cv.width, cv.height);
    // A canvas cannot read a CSS variable: 'var(--blue-300)' fell back to
    // black, invisible on a camera take's thumbnails (Marc: "the wave did
    // not load"). Resolve it.
    var waveCol = '';
    try { waveCol = getComputedStyle(document.documentElement).getPropertyValue('--blue-300').trim(); } catch (eW) {}
    ctx.fillStyle = waveCol || '#93b4f5';
    // Over a camera take's thumbnails the faint blue underlay vanishes: light
    // bars, nearly opaque, read on any picture.
    var onTakes = !!document.querySelector('.spk-take');
    cv.style.opacity = onTakes ? '0.8' : '';
    if (onTakes) ctx.fillStyle = 'rgba(255,255,255,0.92)';
    var bps = r.buckets_per_second || 6;
    var wvOff = speakerFilmOffset() - (state.speakerTrimStart || 0);
    var visible = Math.min(r.peaks.length, Math.ceil((total - wvOff) * bps));
    for (var i = 0; i < visible; i++) {
      var x = ((wvOff + i / bps) / total) * cv.width;
      if (x < 0) continue;
      var h = Math.max(1, r.peaks[i] * cv.height);
      ctx.fillRect(x, (cv.height - h) / 2, Math.max(1, cv.width / (total * bps) - 0.5), h);
    }
  }

  // Pins ("when I say X, show Y") compile into ordinary segments: an
  // implicit {out:0, src:0} anchor, then between consecutive pins the rate
  // is whatever makes the source arrive on time; after the last pin the
  // source plays at 1x until it runs out (then freezes).
  function compilePinsToSegments(pins, srcDur) {
    var ps = pins.slice().sort(function(a, b) { return a.out - b.out; });
    var anchors = [{ out: 0, src: 0 }];
    ps.forEach(function(pn) {
      var last = anchors[anchors.length - 1];
      if (pn.out > last.out + 0.05 && pn.src > last.src + 0.01) anchors.push(pn);
      else if (pn.out <= 0.05 && anchors.length === 1) anchors[0] = { out: 0, src: Math.max(0, pn.src) };
    });
    var segs = [];
    for (var i = 1; i < anchors.length; i++) {
      var a = anchors[i - 1], b = anchors[i];
      var rate = Math.min(16, Math.max(0.1, (b.src - a.src) / (b.out - a.out)));
      segs.push({ src_start: Math.round(a.src * 10) / 10, src_end: Math.round(b.src * 10) / 10, rate: Math.round(rate * 100) / 100 });
    }
    var lastA = anchors[anchors.length - 1];
    if (srcDur > lastA.src + 0.1) segs.push({ src_start: Math.round(lastA.src * 10) / 10, src_end: Math.round(srcDur * 10) / 10, rate: 1 });
    return segs;
  }

  // Where the current map sends an output time (slider prefill for pins).
  function mapForPin(segs2, t) {
    if (!segs2 || !segs2.length) return t;
    return edlMapClient(segs2, t).src;
  }

  // The pin picker: at the current playhead, scrub a live preview of the
  // SOURCE video to the frame that should be showing, and pin it. Speeds
  // between pins recompute automatically. Reached from a media block's
  // popover or directly by clicking a word in the transcript lane.
  function openPinPicker(si, target, v, edit, anchorRect) {
    var pop = document.getElementById('cam-pop');
    var p = state.currentProject;
    var scene = p && p.scenes && p.scenes[si];
    if (!pop || !scene) return;
    camPopClose();
    rvPopClose();
    var label = videoLabelFor(v);
    var dur = scene.duration_seconds || 5;
    var segs = edit ? (edit.segments || []).slice()
      : [{ src_start: 0, src_end: (v.duration && isFinite(v.duration)) ? v.duration : dur, rate: 1 }];
    var outT = Math.max(0, Math.min(dur - 0.1, (state.masterTime || 0) - sceneStartFor(si)));
    var srcDur = (v.duration && isFinite(v.duration)) ? v.duration : Math.max(dur, 30);
    var vsrc = v.getAttribute('src') || '';
    // Frame-picking needs a real look at the frame: double the shell for
    // this popover only (camPopClose restores the default width).
    pop.style.width = Math.min(560, window.innerWidth - 24) + 'px';
    pop.innerHTML =
      '<div class="sp-head"><span class="sp-title"><b>📌 ' + escHtml(label) + '</b> — at film ' + outT.toFixed(1) + 's show…</span>' +
      '<button class="sp-x" id="mpp-x">✕</button></div>' +
      '<video id="mpp-prev" src="' + escAttr(vsrc) + '" muted preload="auto" style="width:100%;aspect-ratio:16/9;object-fit:contain;max-height:55vh;border-radius:8px;background:#111;display:block;margin-bottom:7px;"></video>' +
      '<div class="sp-row"><input id="mpp-slider" type="range" min="0" max="' + escAttr('' + Math.floor(srcDur * 10) / 10) + '" step="0.1" value="' + escAttr('' + Math.round(mapForPin(segs, outT) * 10) / 10) + '" style="flex:1;">' +
      '<span id="mpp-time" style="font-size:11px;min-width:44px;text-align:right;">0.0s</span></div>' +
      '<div class="sp-row"><button class="rv-go secondary" id="mpp-cancel" style="flex:0 0 auto;">Cancel</button>' +
      '<button class="rv-go" id="mpp-go" style="flex:1;">Pin this frame here</button></div>';
    pop.style.display = 'block';
    // The video reserves its 16:9 box via aspect-ratio, so the height
    // measured here is real; placePinPop re-clamps anyway once metadata
    // arrives (a portrait clip changes the height after load).
    function placePinPop() {
      var pw = pop.offsetWidth || 280, ph = pop.offsetHeight || 260;
      if (anchorRect) {
        pop.style.left = Math.max(8, Math.min(anchorRect.left + anchorRect.width / 2 - pw / 2, window.innerWidth - pw - 8)) + 'px';
        var py = anchorRect.top - ph - 10;
        if (py < 8) py = anchorRect.bottom + 10;
        pop.style.top = Math.max(8, Math.min(py, window.innerHeight - ph - 8)) + 'px';
      } else {
        pop.style.left = Math.max(8, (window.innerWidth - pw) / 2) + 'px';
        pop.style.top = Math.max(8, (window.innerHeight - ph) / 2) + 'px';
      }
    }
    placePinPop();
    var prev = document.getElementById('mpp-prev');
    var slider = document.getElementById('mpp-slider');
    var tlabel = document.getElementById('mpp-time');
    function syncPrev() {
      var t2 = parseFloat(slider.value) || 0;
      tlabel.textContent = t2.toFixed(1) + 's';
      try { prev.currentTime = t2; } catch (e) {}
    }
    slider.addEventListener('input', syncPrev);
    prev.addEventListener('loadedmetadata', function() {
      if (isFinite(prev.duration)) slider.max = '' + Math.floor(prev.duration * 10) / 10;
      syncPrev();
      placePinPop();
    });
    syncPrev();
    document.getElementById('mpp-x').addEventListener('click', camPopClose);
    document.getElementById('mpp-cancel').addEventListener('click', camPopClose);
    document.getElementById('mpp-go').addEventListener('click', function() {
      var srcT = parseFloat(slider.value) || 0;
      camPopClose();
      mediaOp(si, target, v, { op: 'add_pin', pin: { out: Math.round(outT * 10) / 10, src: Math.round(srcT * 10) / 10 } },
        'Pinned — this moment now always lands here');
    });
  }

  // Word-click entry: pin this scene's screencast to the word at the
  // playhead (the largest non-speaker video; other videos pin via their
  // blocks). No video in the scene -> the click just seeks.
  function pinAtPlayhead(anchorEl) {
    var p = state.currentProject;
    var t = state.masterTime || 0;
    if (!p) return;
    var info = compositeSceneForTime(t);
    var si = (info && info.index != null) ? info.index : state.currentSceneIndex;
    var scene = p.scenes && p.scenes[si];
    if (!scene) return;
    var doc;
    try { doc = els.previewIframe.contentDocument; } catch (e) { return; }
    var vids = sceneVideos(doc, scene.id).filter(function(x) {
      return !isSpeakerVideoSrc(x.getAttribute('src') || '');
    });
    if (!vids.length) return;
    var best = vids[0], bestA = 0;
    vids.forEach(function(x) {
      var r2 = x.getBoundingClientRect();
      if (r2.width * r2.height > bestA) { bestA = r2.width * r2.height; best = x; }
    });
    var found = editForVideo(scene, best, vids);
    openPinPicker(si, found.key, best, found.edit, anchorEl ? anchorEl.getBoundingClientRect() : null);
  }

  // Merge touching same-rate segments; a map that has collapsed back to one
  // full-length 1x segment is no edit at all (null -> the key is deleted and
  // the video reads "untouched" again instead of a 1x block + freeze tail).
  function tidySegments(segs, srcDur) {
    if (!segs || !segs.length) return segs;
    var out = [];
    for (var i = 0; i < segs.length; i++) {
      var s = segs[i];
      var prev = out[out.length - 1];
      if (prev && (prev.rate || 1) === (s.rate || 1) && Math.abs(prev.src_end - s.src_start) < 0.001) prev.src_end = s.src_end;
      else out.push({ src_start: s.src_start, src_end: s.src_end, rate: s.rate });
    }
    if (out.length === 1 && (out[0].rate || 1) === 1 && out[0].src_start <= 0.05
        && srcDur > 0 && out[0].src_end >= srcDur - 0.25) return null;
    return out;
  }

  // Op-based media edit: pins/cuts/rates are INTENTS; the server re-solves
  // the playback map around them, so editing one thing never silently breaks
  // another (a cut before a pin used to un-pin everything after it).
  function mediaOp(si, target, v, opBody, doneMsg) {
    var p = state.currentProject;
    var scene = p && p.scenes && p.scenes[si];
    if (!scene || !p) return;
    var srcDur = (v && v.duration && isFinite(v.duration)) ? v.duration : 0;
    if (!(srcDur > 0)) { studioStatus('Video duration not loaded yet — try again in a second.', 'warn'); return; }
    opBody.scene_id = scene.id;
    opBody.target = target;
    opBody.src_duration = Math.round(srcDur * 100) / 100;
    studioStatus('Saving media edit…', '');
    api('POST', '/media-edits/' + state.tenantId + '/' + p.project_id, opBody).then(function(r) {
      if (!r || r.ok === false) { studioStatus('Save failed: ' + ((r && r.error) || 'unknown'), 'err'); return; }
      scene.media_edits = scene.media_edits || {};
      if (r.edit) scene.media_edits[target] = r.edit;
      else { delete scene.media_edits[target]; if (!Object.keys(scene.media_edits).length) delete scene.media_edits; }
      // Screen-owned films: the server contracted the scene to the edit's
      // natural length -- the whole film gets shorter (or grows back on
      // restore). Apply before the preview restarts so the ruler agrees.
      if (r.duration_seconds != null) {
        scene.duration_seconds = r.duration_seconds;
        state.totalDuration = calcTotalDuration();
      }
      // The pin needed more than 16x, so the server made the wait a
      // deliberate timelapse (loud, visible as a striped screen-lane segment, reversible).
      if (r.timelapse_auto && r.project) {
        var ta = r.timelapse_auto;
        studioStatus('⏩ ' + (r.note || 'That wait needed more than 16× — made it a timelapse (click the striped ⏩ segment in the screen lane to resize or remove).'), 'warn');
        afterSpeakerEdit({ project: r.project, bake_seam: ta.gap_bake_at, restored_seconds: ta.added_seconds },
          Math.max(0, (ta.film_at || 0) - 1));
        return;
      }
      var warn = '';
      (r.edit && r.edit.pin_status || []).forEach(function(ps) {
        if (ps.status !== 'ok') warn += ' ⚠ pin @' + Number(ps.out).toFixed(1) + 's: ' + (ps.detail || ps.status) + '.';
      });
      studioStatus((doneMsg || 'Saved') + ' ✓' + warn + ' reloading preview…', warn ? 'warn' : 'ok');
      startCompositePreview(p, { time: state.masterTime, sceneIndex: state.currentSceneIndex });
    }).catch(function(e) { studioStatus('Save failed: ' + e.message, 'err'); });
  }

  // keepBoundaries: a Split creates two ADJACENT same-rate segments on
  // purpose -- the cut point the user is about to edit. Skip the merge for
  // that save or the split is undone before it lands.
  function saveMediaEdits(sceneIndex, target, segments, pins, doneMsg, keepBoundaries) {
    var p = state.currentProject;
    var scene = p && p.scenes && p.scenes[sceneIndex];
    if (!scene || !p) return;
    var deleteTargets;
    try {
      var doc = els.previewIframe.contentDocument;
      if (segments && segments.length && !keepBoundaries) {
        var vEl = (target !== 'screencast' && doc) ? doc.querySelector(target) : null;
        segments = tidySegments(segments, vEl && isFinite(vEl.duration) ? vEl.duration : 0);
      }
      // Saving under a file-specific key: drop a stale legacy 'screencast'
      // entry that belongs to this same video (both keys resolving to one
      // element means the lane shows one map while playback runs another).
      if (target !== 'screencast' && scene.media_edits && scene.media_edits['screencast'] && doc) {
        var vids0 = sceneVideos(doc, scene.id);
        var best0 = null, bestA0 = 0;
        vids0.forEach(function(x) {
          if (isSpeakerVideoSrc(x.getAttribute('src') || '')) return;
          var r0 = x.getBoundingClientRect();
          if (r0.width * r0.height > bestA0) { bestA0 = r0.width * r0.height; best0 = x; }
        });
        if (best0 && videoTargetFor(best0) === target) deleteTargets = ['screencast'];
      }
    } catch (eTidy) {}
    studioStatus('Saving media edit…', '');
    api('POST', '/media-edits/' + state.tenantId + '/' + p.project_id, {
      scene_id: scene.id,
      target: target,
      segments: segments && segments.length ? segments : null,
      pins: pins && pins.length ? pins : undefined,
      delete_targets: deleteTargets,
    }).then(function(r) {
      scene.media_edits = r.media_edits && Object.keys(r.media_edits).length ? r.media_edits : undefined;
      if (r.duration_seconds != null) {
        scene.duration_seconds = r.duration_seconds;
        state.totalDuration = calcTotalDuration();
      }
      studioStatus((doneMsg || 'Saved') + ' ✓ reloading preview…', 'ok');
      startCompositePreview(p, { time: state.masterTime, sceneIndex: state.currentSceneIndex });
    }).catch(function(e) {
      studioStatus('Save failed: ' + e.message, 'err');
    });
  }

  // Segment popover on the media lane (reuses the #cam-pop shell).
  function mediaPopOpen(si, target, v, edit, segIndex, anchorEl) {
    var pop = document.getElementById('cam-pop');
    var p = state.currentProject;
    var scene = p && p.scenes && p.scenes[si];
    if (!pop || !scene) return;
    camPopClose();
    rvPopClose();
    var label = videoLabelFor(v);
    var dur = scene.duration_seconds || 5;
    // An untouched video is just an implicit single 1x segment -- clicking
    // it offers Split/speed directly; the map is created on the first action.
    var implicit = !edit;
    var segs, seg;
    if (edit) {
      segs = (edit.segments || []).slice();
      seg = segIndex >= 0 ? segs[segIndex] : null;
    } else {
      var srcDur0 = (v.duration && isFinite(v.duration)) ? v.duration : dur;
      segs = [{ src_start: 0, src_end: Math.round(srcDur0 * 10) / 10, rate: 1 }];
      segIndex = 0;
      seg = segs[0];
    }
    var html = '<div class="sp-head"><span class="sp-title"><b>' + escHtml(label) + '</b>' +
      (seg ? (implicit ? '' : ' — segment ' + (segIndex + 1) + ' of ' + segs.length) : ' — frozen tail') + '</span>' +
      '<button class="sp-x" id="mp-x">✕</button></div>';
    // THE SLOT IS THE NEED, here too (Marc looked for the b-roll swap on the
    // timeline block, not the canvas): this footage is a need the board
    // asked for -- offer its card, the same one the canvas click opens.
    var needHit = needForVideoSrc(p, si, v.getAttribute('src') || '');
    if (needHit) html += needSlotLineHtml(p, needHit.si, needHit.ai, 'mp-slot');
    // THE FIT: fill the slot (crop the edges) or show the whole picture on
    // its plate. Written to the component's data (object_fit); a component
    // cast without an id is addressed by its index in the scene's cast.
    var fitComp = compForVideoSrc(scene, v.getAttribute('src') || '');
    if (fitComp) {
      var curFit = (fitComp.comp.data && fitComp.comp.data.object_fit) || 'cover';
      html += '<div class="sp-row" style="align-items:center;gap:8px;"><span class="sp-status" style="flex:0 0 auto;margin:0;">Fit</span>' +
        '<button class="rv-go secondary mp-fit' + (curFit === 'cover' ? ' active' : '') + '" data-fit="cover" style="flex:1;" title="Fill the slot; the edges may crop">Fill</button>' +
        '<button class="rv-go secondary mp-fit' + (curFit === 'contain' ? ' active' : '') + '" data-fit="contain" style="flex:1;" title="Show the whole picture on its plate">Whole</button></div>';
    }
    if (implicit) {
      html += '<div class="sp-region" style="margin-bottom:7px;">Park the playhead where a boring bit starts, then <b>Split</b>. Speed up or remove the pieces you don\\'t need — your narration never moves.</div>' +
        '<div class="sp-row" style="flex-wrap:wrap;">' +
          [1, 1.5, 2, 3, 8, 12].map(function(r2) {
            return '<button class="rv-go secondary mp-rate" data-rate="' + r2 + '" style="flex:1;padding:5px 6px;' + (r2 === 1 ? 'background:var(--accent-blue);color:#fff;border-color:var(--accent-blue);' : '') + '">' + r2 + '×</button>';
          }).join('') +
        '</div>' +
        '<div class="sp-row"><button class="rv-go" id="mp-split" style="flex:1;" title="Split this recording at the playhead">Split at playhead</button></div>' +
        '<div class="sp-row"><button class="rv-go secondary" id="mp-compress" style="flex:1;" title="Find stretches where the screen barely changes (spinners, loading) and timelapse them at 8x">⚡ Compress waiting</button></div>';
    } else if (seg) {
      html += '<div class="sp-region" style="margin-bottom:7px;">src ' + seg.src_start.toFixed(1) + 's → ' + seg.src_end.toFixed(1) + 's at <b>' + seg.rate + '×</b></div>' +
        '<div class="sp-row" style="flex-wrap:wrap;">' +
          [1, 1.5, 2, 3, 8, 12].map(function(r2) {
            return '<button class="rv-go secondary mp-rate" data-rate="' + r2 + '" style="flex:1;padding:5px 6px;' + (seg.rate === r2 ? 'background:var(--accent-blue);color:#fff;border-color:var(--accent-blue);' : '') + '">' + r2 + '×</button>';
          }).join('') +
        '</div>' +
        '<div class="sp-row" style="align-items:center;gap:6px;">' +
          '<input id="mp-rate-custom" type="number" min="0.1" max="16" step="0.1" placeholder="custom ×" style="flex:1;padding:5px 8px;border:1px solid var(--border-tertiary);border-radius:7px;font-size:12px;" />' +
          '<button class="rv-go secondary" id="mp-rate-apply" style="flex:0 0 auto;padding:5px 12px;">Set ×</button>' +
        '</div>' +
        '<div class="sp-row">' +
          '<button class="rv-go secondary" id="mp-split" style="flex:1;" title="Split this segment at the playhead">Split at playhead</button>' +
        '</div>' +
        '<div class="sp-row">' +
          '<button class="rv-go secondary" id="mp-merge" style="flex:1;" title="Dissolve this segment into its neighbor — the neighboring speed takes over this stretch">⇤ Merge into neighbor</button>' +
        '</div>' +
        '<div class="sp-row">' +
          '<button class="rv-go secondary" id="mp-cut" style="flex:1;color:var(--destructive);border-color:var(--red-300);" title="Remove this footage from the film entirely (restorable via the ✂ chip). To slice the segment in two, use Split.">🗑 Remove this footage (' + (seg.src_end - seg.src_start).toFixed(0) + 's)</button>' +
        '</div>' +
        '<div class="sp-row"><button class="rv-go secondary" id="mp-compress" style="flex:1;" title="Scan JUST this segment for stretches where the screen barely changes and timelapse them at 8x">⚡ Compress waiting in this segment</button></div>' +
        '<div class="sp-row"><button class="rv-go secondary" id="mp-clear" style="flex:1;color:var(--content-secondary);">Delete ALL edits on this video</button></div>';
    } else {
      html += '<div class="sp-region" style="margin-bottom:7px;">The source-map ends before the scene does; the last frame holds. Extend the final segment or add source.</div>' +
        '<div class="sp-row"><button class="rv-go secondary" id="mp-clear" style="flex:1;color:var(--content-secondary);">Delete ALL edits on this video</button></div>';
    }
    pop.innerHTML = html;
    pop.style.display = 'block';
    var r = anchorEl.getBoundingClientRect();
    var pw = pop.offsetWidth || 280, ph = pop.offsetHeight || 140;
    pop.style.left = Math.max(8, Math.min(r.left + r.width / 2 - pw / 2, window.innerWidth - pw - 8)) + 'px';
    var py = r.top - ph - 10;
    if (py < 8) py = Math.min(window.innerHeight - ph - 8, r.bottom + 10);
    pop.style.top = py + 'px';
    document.getElementById('mp-x').addEventListener('click', camPopClose);
    var slotBtn = document.getElementById('mp-slot');
    if (slotBtn) slotBtn.addEventListener('click', function() { openNeedPicker(p, needHit.si, needHit.ai); });
    Array.prototype.slice.call(pop.querySelectorAll('.mp-fit')).forEach(function(btn) {
      btn.addEventListener('click', function() {
        var fit = btn.dataset.fit;
        camPopClose();
        api('PATCH', '/projects/' + state.tenantId + '/' + p.project_id + '/scenes/' + scene.id + '/components/' + encodeURIComponent(fitComp.key), { data: { object_fit: fit } })
          .then(function() { fitComp.comp.data = fitComp.comp.data || {}; fitComp.comp.data.object_fit = fit; studioStatus(fit === 'contain' ? 'Showing the whole picture.' : 'Filling the slot.', 'ok'); startCompositePreview(p, { time: state.masterTime, sceneIndex: state.currentSceneIndex }); })
          .catch(function(e) { studioStatus('Fit not saved: ' + (e.message || e), 'err'); });
      });
    });
    var compressBtn = document.getElementById('mp-compress');
    if (compressBtn) compressBtn.addEventListener('click', function() {
      camPopClose();
      var body = { scene_id: scene.id, target: target, src: v.getAttribute('src') || '' };
      var scoped = !implicit && seg;
      if (scoped) { body.range_start = seg.src_start; body.range_end = seg.src_end; }
      studioStatus('Scanning ' + label + (scoped ? ' (this segment)' : '') + ' for idle stretches…', '');
      api('POST', '/compress-waiting/' + state.tenantId + '/' + p.project_id, body).then(function(r2) {
        if (!r2 || r2.ok === false) { studioStatus('Compress failed: ' + ((r2 && r2.error) || 'unknown'), 'err'); return; }
        if (!r2.idle_ranges) { studioStatus('No idle stretches found — the screen is always moving there.', 'warn'); return; }
        scene.media_edits = r2.media_edits;
        // Say exactly what was (and wasn't) found: a tiny saving with a bare
        // "✓" reads as "it turned my video 8x" when only a sliver was idle.
        var saved2 = r2.source_duration - r2.output_duration;
        var pct2 = r2.source_duration > 0 ? saved2 / r2.source_duration : 0;
        var msg2 = 'Compressed ' + r2.idle_ranges + ' idle stretch' + (r2.idle_ranges === 1 ? '' : 'es') + ': ' + r2.source_duration.toFixed(0) + 's → ' + r2.output_duration.toFixed(0) + 's (saved ' + saved2.toFixed(1) + 's) ✓';
        if (pct2 < 0.15) msg2 += ' The rest of the recording has continuous on-screen motion — to condense it further, Split it and set a speed on the busy stretches.';
        studioStatus(msg2, pct2 < 0.15 ? 'warn' : 'ok');
        startCompositePreview(p, { time: state.masterTime, sceneIndex: state.currentSceneIndex });
      }).catch(function(e2) { studioStatus('Compress failed: ' + e2.message, 'err'); });
    });
    Array.prototype.slice.call(pop.querySelectorAll('.mp-rate')).forEach(function(btn) {
      btn.addEventListener('click', function() {
        var newRate = parseFloat(btn.dataset.rate);
        camPopClose();
        mediaOp(si, target, v, { op: 'set_rate', region: { src_start: seg.src_start, src_end: seg.src_end, rate: newRate } }, 'Set to ' + newRate + '×');
      });
    });
    var splitBtn = document.getElementById('mp-split');
    if (splitBtn) splitBtn.addEventListener('click', function() {
      // Playhead -> scene-local output time -> source time; split there.
      var outT = Math.max(0, (state.masterTime || 0) - sceneStartFor(si));
      var acc = 0, srcAt = null;
      for (var i3 = 0; i3 < segs.length; i3++) {
        var s3 = segs[i3];
        var od = (s3.src_end - s3.src_start) / (s3.rate || 1);
        if (i3 === segIndex) {
          if (outT <= acc + 0.05 || outT >= acc + od - 0.05) { studioStatus('Park the playhead inside this segment to split it.', 'warn'); return; }
          srcAt = s3.src_start + (outT - acc) * (s3.rate || 1);
          break;
        }
        acc += od;
      }
      if (srcAt == null) { studioStatus('Park the playhead inside this segment to split it.', 'warn'); return; }
      srcAt = Math.round(srcAt * 10) / 10;
      camPopClose();
      mediaOp(si, target, v, { op: 'split', src: srcAt }, 'Split at ' + srcAt.toFixed(1) + 's');
    });
    var rateApply = document.getElementById('mp-rate-apply');
    if (rateApply) rateApply.addEventListener('click', function() {
      var inp = document.getElementById('mp-rate-custom');
      var rv2 = parseFloat(inp && inp.value);
      if (!(rv2 >= 0.1 && rv2 <= 16)) { studioStatus('Enter a rate between 0.1 and 16.', 'warn'); return; }
      camPopClose();
      mediaOp(si, target, v, { op: 'set_rate', region: { src_start: seg.src_start, src_end: seg.src_end, rate: rv2 } }, 'Set to ' + rv2 + '×');
    });
    var mergeBtn = document.getElementById('mp-merge');
    if (mergeBtn) mergeBtn.addEventListener('click', function() {
      camPopClose();
      mediaOp(si, target, v, { op: 'merge_region', region: { src_start: seg.src_start, src_end: seg.src_end } }, 'Merged into neighbor');
    });
    var cutBtn = document.getElementById('mp-cut');
    if (cutBtn) cutBtn.addEventListener('click', function() {
      // Two-click confirm: removing footage is the most consequential edit in
      // the lane (measured: two accidental removals in one session). First
      // click arms; second click within the same popover fires.
      if (!cutBtn.dataset.armed) {
        cutBtn.dataset.armed = '1';
        cutBtn.textContent = 'Really remove ' + (seg.src_end - seg.src_start).toFixed(0) + 's? Click again';
        cutBtn.style.background = 'var(--destructive)';
        cutBtn.style.color = '#fff';
        return;
      }
      camPopClose();
      mediaOp(si, target, v, { op: 'add_cut', cut: { src_start: seg.src_start, src_end: seg.src_end } },
        'Footage removed 🗑 (the ✂ chip on the lane restores it)');
    });
    var clearBtn = document.getElementById('mp-clear');
    if (clearBtn) clearBtn.addEventListener('click', function() {
      camPopClose();
      mediaOp(si, target, v, { op: 'clear' }, 'All edits removed');
    });
  }

  // Pin popover: status + remove. A pin is the user's constraint -- it gets
  // its own visual and its own delete, independent of every other edit.
  function pinPopOpen(si, target, v, pn, st, edit, anchorEl) {
    var pop = document.getElementById('cam-pop');
    if (!pop) return;
    camPopClose(); rvPopClose();
    var detail = ((edit.pin_status || []).filter(function(x) { return Math.abs(x.out - pn.out) < 0.25; })[0] || {}).detail;
    var stLine = st === 'ok' ? 'Holding: every other edit re-solves around this anchor.'
      : '<b style="color:' + (st === 'broken' ? 'var(--destructive)' : 'var(--orange-400)') + ';">' + st.toUpperCase() + '</b> — ' + escHtml(detail || '');
    pop.innerHTML = '<div class="sp-head"><span class="sp-title"><b>⧫ Pin</b> — film ' + pn.out.toFixed(1) + 's → source ' + pn.src.toFixed(1) + 's</span>' +
      '<button class="sp-x" id="pp-x">✕</button></div>' +
      '<div class="sp-region" style="margin-bottom:7px;">' + stLine + '</div>' +
      '<div class="sp-row"><button class="rv-go secondary" id="pp-remove" style="flex:1;color:var(--destructive);border-color:var(--red-300);">Remove this pin</button></div>';
    pop.style.display = 'block';
    var r = anchorEl.getBoundingClientRect();
    var pw = pop.offsetWidth || 280, ph = pop.offsetHeight || 120;
    pop.style.left = Math.max(8, Math.min(r.left - pw / 2, window.innerWidth - pw - 8)) + 'px';
    pop.style.top = Math.max(8, r.top - ph - 10) + 'px';
    document.getElementById('pp-x').addEventListener('click', camPopClose);
    document.getElementById('pp-remove').addEventListener('click', function() {
      camPopClose();
      mediaOp(si, target, v, { op: 'remove_pin', out: pn.out }, 'Pin removed');
    });
  }

  // Cut popover: the footage isn't gone, just skipped -- offer restore.
  function cutPopOpen(si, target, v, gapSrcStart, gapLen, anchorEl, gapSrcEnd) {
    var pop = document.getElementById('cam-pop');
    if (!pop) return;
    camPopClose(); rvPopClose();
    pop.innerHTML = '<div class="sp-head"><span class="sp-title"><b>✂ Cut</b> — ' + gapLen.toFixed(1) + 's removed (source ' + gapSrcStart.toFixed(1) + 's–' + (gapSrcStart + gapLen).toFixed(1) + 's)</span>' +
      '<button class="sp-x" id="cp-x">✕</button></div>' +
      '<div class="sp-region" style="margin-bottom:7px;">The footage is skipped, not deleted. Restoring re-solves the timing around your pins.</div>' +
      '<div class="sp-row"><button class="rv-go" id="cp-restore" style="flex:1;">Restore this footage</button></div>';
    pop.style.display = 'block';
    var r = anchorEl.getBoundingClientRect();
    var pw = pop.offsetWidth || 280, ph = pop.offsetHeight || 120;
    pop.style.left = Math.max(8, Math.min(r.left - pw / 2, window.innerWidth - pw - 8)) + 'px';
    pop.style.top = Math.max(8, r.top - ph - 10) + 'px';
    var axSel = document.getElementById('cp-axis');
    if (axSel) axSel.addEventListener('change', function() {
      var agI = document.getElementById('cp-angle');
      var shI = document.getElementById('cp-shift');
      var scI = document.getElementById('cp-scale');
      if (axSel.value === 'y' || axSel.value === 'x') {
        if (agI && (!agI.value || Math.abs(parseFloat(agI.value)) <= 8)) agI.value = '-26';
        if (shI && (!shI.value || parseFloat(shI.value) === 0)) shI.value = '18';
        if (scI && (!scI.value || parseFloat(scI.value) === 1 || parseFloat(scI.value) === 1.4)) scI.value = '0.86';
      }
    });
    document.getElementById('cp-x').addEventListener('click', camPopClose);
    document.getElementById('cp-restore').addEventListener('click', function() {
      camPopClose();
      mediaOp(si, target, v, { op: 'remove_cut', src_start: gapSrcStart, src_end: (gapSrcEnd != null ? gapSrcEnd : gapSrcStart + gapLen) }, 'Footage restored');
    });
  }

  function saveCameraMovesForScene(sceneIndex, moves) {
    var p = state.currentProject;
    var scene = p && p.scenes && p.scenes[sceneIndex];
    if (!scene || !p) return;
    studioStatus('Saving camera move\u2026', '');
    api('POST', '/camera-moves/' + state.tenantId + '/' + p.project_id, {
      scene_id: scene.id,
      camera_moves: moves.length ? moves : null,
    }).then(function(r) {
      scene.camera_moves = r.camera_moves && r.camera_moves.length ? r.camera_moves : undefined;
      studioStatus('Saved \u2713 reloading preview\u2026', 'ok');
      renderCamPills();
      // Full composite reboot (same path as project load) with the playhead
      // restored -- a bare re-init leaves the new iframe unseeked (scene
      // content hidden, camera showing through) and media clips stale.
      startCompositePreview(p, { time: state.masterTime, sceneIndex: state.currentSceneIndex });
    }).catch(function(e) {
      studioStatus('Save failed: ' + e.message, 'err');
    });
  }

  // \u2500\u2500 Camera-move popover (opens from a scrubber pill) \u2500\u2500
  var camPop = { si: -1, mi: -1 };

  function camPopClose() {
    var pop = document.getElementById('cam-pop');
    if (pop) { pop.style.display = 'none'; pop.style.width = '280px'; }
    camPop.si = camPop.mi = -1;
    document.querySelectorAll('.cam-pill.active, .fx-seg.active, .ml-seg.active').forEach(function(el) { el.classList.remove('active'); });
  }

  function camPopOpen(si, mi, pill) {
    var p = state.currentProject;
    var scene = p && p.scenes && p.scenes[si];
    var m = scene && scene.camera_moves && scene.camera_moves[mi];
    var pop = document.getElementById('cam-pop');
    if (!m || !pop) return;
    camPopClose();
    camPop.si = si; camPop.mi = mi;
    pill.classList.add('active');
    var isBox = m.w != null && m.h != null;
    var dur = scene.duration_seconds || 5;
    pop.innerHTML =
      '<div class="sp-head"><span class="sp-title"><b>' + escHtml((m.target === 'screencast' ? 'Screencast ' : '') + (m.type || 'zoom')) + '</b> \u2014 scene ' + (si + 1) + '</span>' +
      '<button class="sp-x" id="cp-x" title="Close">\u2715</button></div>' +
      '<div class="sp-fields">' +
        '<label>at <input id="cp-at" type="number" min="0" max="' + escAttr('' + Math.max(0, dur - 0.2).toFixed(1)) + '" step="0.1" value="' + escAttr('' + (m.at != null ? Number(m.at).toFixed(1) : '0')) + '">s</label>' +
        (isBox
          ? '<label>hold <input id="cp-hold" type="number" min="0" max="10" step="0.5" value="' + escAttr('' + (m.hold != null ? m.hold : 0)) + '">s</label>' +
            '<div class="sp-region">Region ' + Math.round(m.w) + '\u00d7' + Math.round(m.h) + '% at (' + Math.round(m.x || 50) + '%, ' + Math.round(m.y || 50) + '%) \u2014 redraw the box to change it.</div>'
          : (m.type === 'rotate'
              ? '<label>angle <input id="cp-angle" type="number" min="-45" max="45" step="1" value="' + escAttr('' + (m.angle != null ? m.angle : 8)) + '">\u00b0</label>' +
                '<label title="z = flat spin; y = 3D book-page turn; x = 3D tilt toward/away">axis <select id="cp-axis">' +
                  ['z', 'y', 'x'].map(function(ax) { return '<option value="' + ax + '"' + ((m.axis || 'z') === ax ? ' selected' : '') + '>' + (ax === 'z' ? 'z (flat)' : ax === 'y' ? 'y (3D turn)' : 'x (3D tilt)') + '</option>'; }).join('') +
                '</select></label>' +
                '<label title="3D axes only: signed canvas-% shift to clear space beside the tilted frame (negative = left/up)">shift <input id="cp-shift" type="number" min="-40" max="40" step="1" value="' + escAttr('' + (m.shift != null ? m.shift : 0)) + '">%</label>'
              : '') +
            (m.type === 'pan'
              ? '' // a pan has no scale: pure translation at the camera's zoom
              : '<label>scale <input id="cp-scale" type="number" min="1" max="5" step="0.1" value="' + escAttr('' + (m.scale || (m.type === 'zoom' ? 1.8 : 1.4))) + '">\u00d7</label>') +
            '<label>hold <input id="cp-hold" type="number" min="0" max="10" step="0.5" value="' + escAttr('' + (m.hold != null ? m.hold : 0)) + '">s</label>') +
        '<label>ease <input id="cp-dur" type="number" min="0.2" max="3" step="0.1" value="' + escAttr('' + (m.duration || 0.8)) + '">s</label>' +
        '<label title="Ease back to wide afterwards">return <input id="cp-return" type="checkbox"' + (m['return'] ? ' checked' : '') + '></label>' +
      '</div>' +
      '<div class="sp-row">' +
        '<button class="rv-go secondary" id="cp-prev" style="flex:0 0 auto;" title="Jump the playhead just before this move and play">Preview</button>' +
        '<button class="rv-go secondary" id="cp-del" style="flex:0 0 auto;color:var(--destructive);border-color:var(--red-300);" title="Remove this camera move">Delete</button>' +
        '<button class="rv-go" id="cp-save" style="flex:1;">Save</button>' +
      '</div>';
    pop.style.display = 'block';
    // Anchor above the pill, clamped to the viewport.
    var r = pill.getBoundingClientRect();
    var pw = pop.offsetWidth || 280, ph = pop.offsetHeight || 150;
    var x = Math.max(8, Math.min(r.left + r.width / 2 - pw / 2, window.innerWidth - pw - 8));
    var y = r.top - ph - 10;
    if (y < 8) y = Math.min(window.innerHeight - ph - 8, r.bottom + 10);
    pop.style.left = x + 'px';
    pop.style.top = y + 'px';
    var axSel = document.getElementById('cp-axis');
    if (axSel) axSel.addEventListener('change', function() {
      var agI = document.getElementById('cp-angle');
      var shI = document.getElementById('cp-shift');
      var scI = document.getElementById('cp-scale');
      if (axSel.value === 'y' || axSel.value === 'x') {
        if (agI && (!agI.value || Math.abs(parseFloat(agI.value)) <= 8)) agI.value = '-26';
        if (shI && (!shI.value || parseFloat(shI.value) === 0)) shI.value = '18';
        if (scI && (!scI.value || parseFloat(scI.value) === 1 || parseFloat(scI.value) === 1.4)) scI.value = '0.86';
      }
    });
    document.getElementById('cp-x').addEventListener('click', camPopClose);
    document.getElementById('cp-del').addEventListener('click', function() {
      var moves = (scene.camera_moves || []).slice();
      moves.splice(mi, 1);
      camPopClose();
      saveCameraMovesForScene(si, moves);
    });
    document.getElementById('cp-save').addEventListener('click', function() {
      var moves = (scene.camera_moves || []).slice();
      var next = {};
      for (var k in m) next[k] = m[k];
      var atEl = document.getElementById('cp-at');
      var at = parseFloat(atEl && atEl.value);
      if (!isNaN(at)) next.at = Math.max(0, Math.min(dur - 0.2, Math.round(at * 10) / 10));
      var scEl = document.getElementById('cp-scale');
      if (scEl) { var sc = parseFloat(scEl.value); if (!isNaN(sc)) next.scale = sc; }
      if (next.type === 'pan') delete next.scale; // pan never zooms

      var agEl = document.getElementById('cp-angle');
      if (agEl) { var ag = parseFloat(agEl.value); if (!isNaN(ag)) next.angle = Math.max(-45, Math.min(45, ag)); }
      var axEl = document.getElementById('cp-axis');
      if (axEl) next.axis = axEl.value === 'y' ? 'y' : axEl.value === 'x' ? 'x' : 'z';
      var shEl = document.getElementById('cp-shift');
      if (shEl) { var sh = parseFloat(shEl.value); if (!isNaN(sh)) next.shift = Math.max(-40, Math.min(40, sh)); }
      var hdEl = document.getElementById('cp-hold');
      if (hdEl) { var hd = parseFloat(hdEl.value); if (!isNaN(hd)) next.hold = hd; }
      var duEl = document.getElementById('cp-dur');
      if (duEl) { var du = parseFloat(duEl.value); if (!isNaN(du)) next.duration = du; }
      var rtEl = document.getElementById('cp-return');
      next['return'] = !!(rtEl && rtEl.checked);
      moves[mi] = next;
      camPopClose();
      saveCameraMovesForScene(si, moves);
    });
    document.getElementById('cp-prev').addEventListener('click', function() {
      var total = state.totalDuration || calcTotalDuration();
      if (!(total > 0)) return;
      var atEl = document.getElementById('cp-at');
      var at = parseFloat(atEl && atEl.value);
      var t = sceneStartFor(si) + Math.max(0, (isNaN(at) ? (m.at || 0) : at) - 1);
      camPopClose();
      scrub(Math.round((t / total) * 1000));
      els.slider.value = Math.round((t / total) * 1000);
      if (!state.playing) togglePlay();
    });
  }

  // Close the camera popover on any outside press (pills stop propagation).
  document.addEventListener('mousedown', function(e) {
    var pop = document.getElementById('cam-pop');
    if (pop && pop.style.display === 'block' && !pop.contains(e.target)) {
      camPopClose();
      if (studio.dragCancel) studio.dragCancel();
    }
  });

  // ── Draw-a-zoom confirm popover: a drag on the scene (captured inside the
  // iframe by studioAttach) draws a marquee; on release this opens anchored to
  // the box. Nothing is saved until "Add zoom" -- a stray drag costs one Esc. ──
  function zoomConfirmOpen(doc, boxPx) {
    var pop = document.getElementById('cam-pop');
    var si = state.currentSceneIndex;
    var scene = currentSceneEntry();
    if (!pop || !scene) { if (studio.dragCancel) studio.dragCancel(); return; }
    camPopClose();
    rvPopClose();
    var cw = parseInt(els.previewIframe.width, 10) || 1920;
    var ch = parseInt(els.previewIframe.height, 10) || 1080;
    var dur = scene.duration_seconds || 5;
    var at = Math.max(0, Math.min(dur - 0.2, (state.masterTime || 0) - sceneStartFor(si)));
    // Which video (if any) does this box target? An armed "Zoom inside"
    // (studio.pendingInside) wins; otherwise the video whose rect holds the
    // box center -- smallest wins, so a PiP over a screencast picks the PiP.
    var inside = null;
    var hitVideo = null;
    if (studio.pendingInside) {
      inside = studio.pendingInside;
      studio.pendingInside = null;
    } else {
      var hit = videoForBox(doc, scene.id, boxPx);
      if (hit) {
        hitVideo = hit.video;
        var fully = boxPx.left >= hit.rect.left && boxPx.top >= hit.rect.top &&
          boxPx.left + boxPx.width <= hit.rect.right && boxPx.top + boxPx.height <= hit.rect.bottom;
        inside = { target: videoTargetFor(hit.video), label: videoLabelFor(hit.video), checked: fully };
      }
    }
    // A box on a screencast-frame can also become a CALLOUT (the reverse
    // zoom: the region lifts OUT toward the camera in a glow shell instead
    // of the camera diving in). Same gesture, two treatments.
    var scf = null;
    try {
      var scfVid = hitVideo || (inside && inside.target && inside.target !== 'screencast' ? doc.querySelector(inside.target) : null);
      if (scfVid && !scfVid.hasAttribute('data-mp-derived')) {
        // The screencast-frame markup root is .scf-stage; the component
        // wrapper above it carries data-cid (scene assembler) or
        // data-comp-id (composite assembler).
        var stageEl = scfVid.closest('.scf-stage');
        if (stageEl) {
          var cidEl = stageEl.closest('[data-cid], [data-comp-id]');
          var vpEl = scfVid.closest('.scf-viewport') || scfVid;
          // Composite mode namespaces the id ("scene_003__tpl_video");
          // strip the scene prefix to get the component id.
          var rawCid = cidEl ? (cidEl.getAttribute('data-cid') || cidEl.getAttribute('data-comp-id')) : null;
          if (rawCid && rawCid.indexOf('__') !== -1) rawCid = rawCid.slice(rawCid.indexOf('__') + 2);
          scf = {
            compId: rawCid,
            vpRect: vpEl.getBoundingClientRect(),
            isFloat: stageEl.classList.contains('is-float'),
          };
        }
      }
    } catch (e) { scf = null; }
    pop.innerHTML =
      '<div class="sp-head"><span class="sp-title"><b>Zoom here</b> — scene ' + (si + 1) + '</span>' +
      '<button class="sp-x" id="zc-x" title="Cancel (Esc)">✕</button></div>' +
      '<div class="sp-fields">' +
        (scf ? '<label class="sp-region" title="Zoom in: the camera dives into the region. Call out: the region lifts OUT toward the camera in a glow shell (the reverse zoom -- the float-stage treatment)">treatment <select id="zc-mode">' +
          '<option value="zoom"' + (scf.isFloat ? '' : ' selected') + '>Zoom in (camera)</option>' +
          '<option value="callout"' + (scf.isFloat ? ' selected' : '') + '>Call out (lift)</option>' +
        '</select></label>' : '') +
        '<label>at <input id="zc-at" type="number" min="0" max="' + escAttr('' + Math.max(0, dur - 0.2).toFixed(1)) + '" step="0.1" value="' + escAttr('' + (Math.round(at * 10) / 10)) + '">s</label>' +
        '<label>hold <input id="zc-hold" type="number" min="0" max="10" step="0.5" value="1.5">s</label>' +
        '<label>ease <input id="zc-dur" type="number" min="0.2" max="3" step="0.1" value="0.8">s</label>' +
        '<label title="Ease back to wide afterwards">return <input id="zc-return" type="checkbox" checked></label>' +
        (inside ? '<label class="sp-region" id="zc-cast-row" title="The footage magnifies inside its own frame; everything around it stays put">inside ' + escHtml(inside.label) + ' only <input id="zc-cast" type="checkbox"' + (inside.checked !== false ? ' checked' : '') + '></label>' : '') +
      '</div>' +
      '<div class="sp-row">' +
        '<button class="rv-go secondary" id="zc-cancel" style="flex:0 0 auto;">Cancel</button>' +
        '<button class="rv-go" id="zc-add" style="flex:1;">Add zoom</button>' +
      '</div>';
    pop.style.display = 'block';
    // Anchor next to the drawn box (box is in canvas px; scale to the screen).
    var irect = els.previewIframe.getBoundingClientRect();
    var sx = irect.width / cw, sy = irect.height / ch;
    var pw = pop.offsetWidth || 280, ph = pop.offsetHeight || 160;
    var px = irect.left + (boxPx.left + boxPx.width / 2) * sx - pw / 2;
    var py = irect.top + (boxPx.top + boxPx.height) * sy + 10;
    if (py + ph > window.innerHeight - 8) py = Math.max(8, irect.top + boxPx.top * sy - ph - 10);
    pop.style.left = Math.max(8, Math.min(px, window.innerWidth - pw - 8)) + 'px';
    pop.style.top = py + 'px';
    function closeCancel() { camPopClose(); if (studio.dragCancel) studio.dragCancel(); }
    document.getElementById('zc-x').addEventListener('click', closeCancel);
    document.getElementById('zc-cancel').addEventListener('click', closeCancel);
    // Treatment toggle: callout mode hides the camera-only fields and
    // relabels the confirm (the callout always returns by design).
    var modeSel = document.getElementById('zc-mode');
    function zcMode() { return modeSel && modeSel.value === 'callout' ? 'callout' : 'zoom'; }
    function zcSyncMode() {
      var isCo = zcMode() === 'callout';
      var castRow = document.getElementById('zc-cast-row');
      if (castRow) castRow.style.display = isCo ? 'none' : '';
      var retInput = document.getElementById('zc-return');
      if (retInput && retInput.parentElement) retInput.parentElement.style.display = isCo ? 'none' : '';
      document.getElementById('zc-add').textContent = isCo ? 'Add callout' : 'Add zoom';
      var head = pop.querySelector('.sp-title');
      if (head) head.innerHTML = '<b>' + (isCo ? 'Call out here' : 'Zoom here') + '</b> — scene ' + (si + 1);
    }
    if (modeSel) { modeSel.addEventListener('change', zcSyncMode); zcSyncMode(); }
    document.getElementById('zc-add').addEventListener('click', function() {
      var atV = parseFloat(document.getElementById('zc-at').value);
      var atClamped = isNaN(atV) ? Math.round(at * 10) / 10 : Math.max(0, Math.min(dur - 0.2, Math.round(atV * 10) / 10));
      if (zcMode() === 'callout' && scf && scf.compId) {
        // Region in % of the DISPLAYED footage (the viewport box), the
        // coordinate space the callout choreography uses. In float the
        // viewport rect is the 3D projection -- close enough to author
        // against; fine-tune numbers in the revise panel if needed.
        var vr = scf.vpRect;
        var co = {
          at: atClamped,
          dur: Math.max(1.5, parseFloat(document.getElementById('zc-hold').value) || 4),
          travel: Math.max(0.35, Math.min(2, parseFloat(document.getElementById('zc-dur').value) || 0.9)),
          x: Math.round(Math.max(0, Math.min(96, ((boxPx.left - vr.left) / vr.width) * 100)) * 10) / 10,
          y: Math.round(Math.max(0, Math.min(96, ((boxPx.top - vr.top) / vr.height) * 100)) * 10) / 10,
          w: Math.round(Math.max(2, Math.min(100, (boxPx.width / vr.width) * 100)) * 10) / 10,
          h: Math.round(Math.max(2, Math.min(100, (boxPx.height / vr.height) * 100)) * 10) / 10,
        };
        closeCancel();
        saveCalloutForComponent(si, scf.compId, co);
        return;
      }
      var move = {
        at: atClamped,
        type: 'zoom',
        x: Math.round(((boxPx.left + boxPx.width / 2) / cw) * 100),
        y: Math.round(((boxPx.top + boxPx.height / 2) / ch) * 100),
        w: Math.round((boxPx.width / cw) * 100),
        h: Math.round((boxPx.height / ch) * 100),
        duration: parseFloat(document.getElementById('zc-dur').value) || 0.8,
        hold: parseFloat(document.getElementById('zc-hold').value) || 0,
        'return': !!document.getElementById('zc-return').checked,
      };
      var castEl = document.getElementById('zc-cast');
      if (castEl && castEl.checked && inside) move.target = inside.target;
      var moves = (scene.camera_moves || []).slice();
      moves.push(move);
      closeCancel();
      saveCameraMovesForScene(si, moves);
    });
  }

  // Persist a component's full callout list (append, edit, or delete), mirror
  // it to an st-screencast shell sibling so the scene data stays coherent,
  // then reboot the composite with the playhead restored.
  function saveCalloutsData(sceneIndex, comp, callouts) {
    var p = state.currentProject;
    var scene = p && p.scenes && p.scenes[sceneIndex];
    if (!p || !scene || !comp) return;
    comp.data = comp.data || {};
    comp.data.callouts = callouts;
    var shell = null;
    scene.components.forEach(function(c) { if (c.type === 'st-screencast') shell = c; });
    studioStatus('Saving callout…', '');
    var patchPath = '/projects/' + state.tenantId + '/' + p.project_id + '/scenes/' + scene.id + '/components/' + comp.id;
    var work = api('PATCH', patchPath, { data: comp.data });
    if (shell) {
      shell.data = shell.data || {};
      shell.data.callouts = callouts;
      var shellPath = '/projects/' + state.tenantId + '/' + p.project_id + '/scenes/' + scene.id + '/components/' + shell.id;
      work = work.then(function() { return api('PATCH', shellPath, { data: shell.data }); });
    }
    work.then(function() {
      studioStatus('Callout saved ✓ reloading preview…', 'ok');
      renderCamPills();
      startCompositePreview(p, { time: state.masterTime, sceneIndex: state.currentSceneIndex });
    }).catch(function(e) {
      studioStatus('Callout save failed: ' + e.message, 'err');
    });
  }

  function saveCalloutForComponent(sceneIndex, compId, callout) {
    var p = state.currentProject;
    var scene = p && p.scenes && p.scenes[sceneIndex];
    if (!p || !scene || !scene.components) return;
    var comp = null;
    scene.components.forEach(function(c) { if (c.id === compId) comp = c; });
    if (!comp) { scene.components.forEach(function(c) { if (!comp && c.type === 'screencast-frame') comp = c; }); }
    if (!comp) { studioStatus('No screencast component found for callout', 'err'); return; }
    saveCalloutsData(sceneIndex, comp, ((comp.data || {}).callouts || []).concat([callout]));
  }

  document.addEventListener('keydown', function(ev) {
    if (ev.key === 'Escape') {
      if (studio.dragCancel) studio.dragCancel();
      camPopClose();
      rvPopClose();
    }
  });

  // One-line playback health snapshot -> console -> session log. Answers
  // "which element is silently dead" without asking the user for devtools:
  // per element: ready(0-4) / t=currentTime / p=paused / e=media-error code.
  function reportMediaHealth(tag) {
    try {
      var parts = [];
      (state.audioElements || []).forEach(function(a) {
        parts.push('a:' + (a._trackType || '?') + '/' + (a.src || '').split('/').pop().split('?')[0].slice(0, 24) +
          ' r' + a.readyState + ' t' + a.currentTime.toFixed(1) + (a.paused ? ' PAUSED' : '') +
          ' v' + a.volume.toFixed(2) + (a.muted ? ' MUTED' : '') + (a.error ? ' ERR' + a.error.code : ''));
      });
      (state.mediaClips || []).forEach(function(c) {
        if (c.kind !== 'scene-video' && c.kind !== 'speaker') return;
        var el2 = c.el;
        parts.push('v:' + ((el2.currentSrc || el2.src || el2.getAttribute('src') || '?').split('/').pop().split('?')[0].slice(0, 24)) +
          ' r' + el2.readyState + ' t' + el2.currentTime.toFixed(1) + (el2.paused ? ' PAUSED' : '') +
          (el2.error ? ' ERR' + el2.error.code : ''));
      });
      console.log('[media]', tag, 'film=' + (state.masterTime || 0).toFixed(1), parts.join(' | '));
    } catch (eH) {}
  }

  function togglePlay() {
    hideBlurPreview();
    if (state.playing) {
      // PAUSE
      if (state.animFrameId) {
        cancelAnimationFrame(state.animFrameId);
        state.animFrameId = null;
      }
      state.playing = false;
      state.playAll = false;
      state._stopAt = null;
      updatePlayIcon();

      // Composite mode: master timeline is always paused, we just stop the clock
      // Videos will be paused by syncMedia on next tick
      pauseAudio();
      // syncMedia will handle speaker pause+mute on next tick
      state.forceSync = true;
      syncMedia(state.masterTime, false);
      state.forceSync = false;
    } else {
      // RESUME / PLAY
      state.playing = true;
      state.playAll = true;
      updatePlayIcon();

      var globalTime = state.masterTime || 0;

      if (state.compositeLoaded) {
        // Composite mode: just start the transport clock loop
        // Master timeline is always paused; we seek it on each tick
        // Re-prime buffering for here + the next cut: the browser throttles
        // preload on hidden videos, so ask again the moment play starts.
        if (!IS_MOBILE) { preloadSceneVideos(state.currentSceneIndex); preloadSceneVideos(state.currentSceneIndex + 1); }
        state.lastTickTime = performance.now();
        // Unified media sync handles speaker + audio
        state.forceSync = true;
        playAudio();
        syncMedia(globalTime, true);
        state.forceSync = false;
        setTimeout(function() { if (state.playing) reportMediaHealth('play+2.5s'); }, 2500);
        setTimeout(function() { if (state.playing) reportMediaHealth('play+10s'); }, 10000);
        animLoop();
        return;
      }
    }
  }

  function stopPlayback() {
    state.playing = false;
    state.playAll = false;
    if (WATCH) watchBuffering(false);
    updatePlayIcon();
    if (state.animFrameId) {
      cancelAnimationFrame(state.animFrameId);
      state.animFrameId = null;
    }
  }

  function animLoop() {
    if (!state.playing) return;

    // Master clock: compute elapsed real time
    var now = performance.now();
    var elapsed = (now - state.lastTickTime) / 1000;
    state.lastTickTime = now;
    // One-stream clock: while the speaker (voice+camera) is rolling, IT is
    // the film clock -- masterTime reads from its playhead, so camera/voice
    // can never drift from the timeline by construction. Wall clock is the
    // fallback (no speaker track, ended, or mid-scrub repositioning).
    //
    // The film never runs BACKWARDS. A cut between windows of one take seeks
    // the speaker; while it re-buffers the wall clock ran the film on, then
    // the clock followed the late speaker back up to 0.75s -- behind the cut,
    // which re-cut and re-seeked: the crossfade played, snapped back, played
    // again (measured live, proj_86591051 at the scene 2->3 cut, 0.36s back).
    // So a stalled speaker HOLDS the film (bounded, like any NLE buffering),
    // and a speaker behind the film holds it until it catches up.
    var spkEl = els.speakerBg;
    var spkRolling = !!(spkEl && !spkEl.paused && spkEl.currentTime > 0);
    var spkReady = spkRolling && spkEl.readyState >= 3 && !spkEl.seeking;
    var spkT = spkReady ? speakerFilmTime(spkEl.currentTime) : null;
    if (spkT !== null && spkT > state.masterTime - 0.75 && spkT < state.masterTime + 2) {
      if (spkT > state.masterTime) state.masterTime = spkT;
      state._spkStallT0 = 0;
    } else if (spkRolling && !spkReady && (!state._spkStallT0 || now - state._spkStallT0 < SPEAKER_STALL_HOLD_MS)) {
      if (!state._spkStallT0) state._spkStallT0 = now;
    } else {
      state.masterTime += elapsed;
    }
    if (WATCH) watchBuffering(!!state._spkStallT0 && now - state._spkStallT0 > 300);

    var globalTime = state.masterTime;
    var totalDur = state.totalDuration;

    // ── Composite mode: transport clock drives master timeline ──
    if (state.compositeLoaded) {
      // Clamp
      if (globalTime >= totalDur) {
        state.masterTime = totalDur;
        globalTime = totalDur;
        stopPlayback();
        stopAudioFull();
        syncMedia(globalTime, false);
        updateTimeDisplay(globalTime);
        els.slider.value = 1000;
        return;
      }

      // Seek master timeline (GSAP is always paused, we drive it)
      var masterTl = getCompositeMasterTimeline();
      if (masterTl) {
        masterTl.time(globalTime);
      }

      // Update UI. Fractional value + step="any": at timeline zoom the
      // track is thousands of px wide, so 1000 integer steps made the
      // thumb hop ~9px at a time.
      els.slider.value = totalDur > 0 ? (globalTime / totalDur) * 1000 : 0;
      followPlayhead(false);
      updateTimeDisplay(globalTime);

      // Track which scene we're in for sidebar highlight
      var cInfo = compositeSceneForTime(globalTime);
      if (cInfo.index !== state.currentSceneIndex) {
        state.currentSceneIndex = cInfo.index;
        state.currentComponentIndex = -1;
        var project = state.currentProject;
        if (project && project.scenes) {
          state.duration = project.scenes[cInfo.index].duration_seconds || 0;
        }
        updateActiveScene(cInfo.index);
        renderLayers();
        clearProps();
        updateSceneIndicator();
        // Speaker track visibility handled by syncMedia
      }

      // Unified media sync (Phase 2)
      syncMedia(globalTime, true);
      state.forceSync = false;

      // Debug heartbeat: once a second, the active scene's videos in one
      // line -- shows exactly when a clock freezes or readyState collapses.
      if (window.__MP_SYNCDEBUG) {
        var nowHb = performance.now();
        if (!state._hbTs || nowHb - state._hbTs > 1000) {
          state._hbTs = nowHb;
          try {
            var sidH = state.currentProject.scenes[state.currentSceneIndex].id;
            var partsH = [];
            state.mediaClips.forEach(function(cH) {
              if (cH.kind !== 'scene-video' || cH.sceneId !== sidH) return;
              var eH = cH.el, bH = 'none';
              try { if (eH.buffered.length) bH = eH.buffered.end(eH.buffered.length - 1).toFixed(1); } catch (eB2) {}
              partsH.push((eH.currentSrc || '').split('/').pop().slice(0, 25) + ' ct=' + eH.currentTime.toFixed(2) + ' rs=' + eH.readyState + ' rate=' + eH.playbackRate + (eH.paused ? ' P' : ' >') + ' buf<=' + bH);
            });
            if (partsH.length) console.log('[hb] film ' + globalTime.toFixed(2) + ' | ' + partsH.join(' | '));
          } catch (eHb) {}
        }
      }

      state.animFrameId = requestAnimationFrame(animLoop);
      return;
    }

  }

  // Wrap animLoop with error recovery so the rAF chain never breaks
  var _rawAnimLoop = animLoop;
  animLoop = function() {
    try { _rawAnimLoop(); }
    catch(e) {
      console.error('[preview] animLoop error:', e);
      // Keep the loop alive
      state.animFrameId = requestAnimationFrame(animLoop);
    }
  };

  function scrub(sliderVal) {
    // The take is glued to the film clock and a browser recorder can only
    // APPEND: scrubbing back mid-take replays film the mic then records a
    // second time, so every later word plays late (live case: three
    // scrub-backs made a 116s take over a 107s film -- the elapsed readout
    // shows FILM time, so it even LOOKS like the recorder rewound; it
    // cannot). Lock scrubbing during a take; the booth's own start-at-zero
    // seek passes via _internalScrub.
    if ((booth.phase === 'recording' || booth.phase === 'countdown') && !booth._internalScrub) {
      studioStatus('⛔ Scrubbing is locked while recording — the take is glued to the film clock. Pause to catch your breath, or stop the take and retake.', 'warn');
      movePlayhead();
      return;
    }
    var totalDur = state.totalDuration;
    if (totalDur <= 0) return;
    state._stopAt = null;
    var targetGlobal = (sliderVal / 1000) * totalDur;

    var project = state.currentProject;
    if (!project || !project.scenes) return;

    // Update master clock
    state.masterTime = targetGlobal;

    updateTimeDisplay(targetGlobal);
    // ── Composite mode: just seek the master timeline ──
    if (state.compositeLoaded) {
      var masterTl = getCompositeMasterTimeline();
      if (masterTl) {
        masterTl.time(targetGlobal);
      }
      // Update scene highlight
      var cInfo = compositeSceneForTime(targetGlobal);
      if (cInfo.index !== state.currentSceneIndex) {
        state.currentSceneIndex = cInfo.index;
        state.currentComponentIndex = -1;
        state.duration = project.scenes[cInfo.index].duration_seconds || 0;
        updateActiveScene(cInfo.index);
        renderLayers();
        clearProps();
        updateSceneIndicator();
        // Speaker track visibility handled by syncMedia
      }
      state.forceSync = true;
      syncMedia(targetGlobal, false);
      state.forceSync = false;
      stopPlayback();
      // Paused scrub: scene visibility settles a frame after the timeline
      // seek, and no animLoop tick follows to refresh the rate badge --
      // re-read it once the new scene is actually visible.
      setTimeout(function() {
        state._rbTs = 0;
        try { updateRateBadge(state.masterTime || 0); } catch (eRB2) {}
      }, 250);
      return;
    }


  }

  function updateTimeDisplay(globalTime) {
    var total = state.totalDuration || 0;
    els.timeCur.textContent = fmtTime(globalTime || 0);
    els.timeTotal.textContent = fmtTime(total);
    try { updateRateBadge(globalTime || 0); } catch (eRB) {}
    try { movePlayhead(); } catch (ePh) {}
    // Piece audition: "Play this piece" arms a stop point.
    if (state._stopAt != null && state.playing && (globalTime || 0) >= state._stopAt - 0.05) {
      state._stopAt = null;
      togglePlay();
    }
  }

  function fmtTime(sec) {
    sec = sec || 0;
    if (sec < 60) return sec.toFixed(1) + 's';
    var m = Math.floor(sec / 60);
    var s = sec - m * 60;
    return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
  }

  function updateSceneIndicator() {
    // The bar's "Scene N/M" pill is gone -- the scene list in the left nav
    // already shows which scene is active. Kept as a no-op so the six
    // scene-change call sites stay untouched.
  }

  function updatePlayIcon() {
    if (state.playing) {
      els.playIcon.innerHTML = '<rect x="3" y="2" width="3" height="10" rx="0.5"/><rect x="8" y="2" width="3" height="10" rx="0.5"/>';
    } else {
      els.playIcon.innerHTML = '<polygon points="3,1 12,7 3,13"/>';
    }
  }

  // Events
  wireProjectName();
  wireProjectTags();
  els.playBtn.addEventListener('click', togglePlay);
  els.slider.addEventListener('input', function() { scrub(parseFloat(els.slider.value)); });
  if (els.volSlider) {
    // THE LISTENING LEVEL IS YOURS, NOT THE FILM'S: kept in this browser, so a
    // film opens at the level you left it. It came back at 100 on every load,
    // so the speaker track got turned down instead -- and that is saved into
    // the film (Marc, Oct 27: two ads left at 55% voice under their music).
    // A mute is not kept: a film never opens silent.
    try {
      var savedVol = parseInt(localStorage.getItem('mp_volume') || '', 10);
      if (savedVol > 0 && savedVol <= 100) { els.volSlider.value = String(savedVol); state.masterVolume = savedVol / 100; }
    } catch (eVs) {}
    els.volSlider.addEventListener('input', function() {
      var v = parseInt(els.volSlider.value, 10);
      if (isNaN(v)) v = 100;
      state.masterVolume = v / 100;
      if (v > 0) { try { localStorage.setItem('mp_volume', String(v)); } catch (eVw) {} }
      // Live-apply: non-music directly; music too when the ducking loop isn't
      // running (when it is, it re-reads masterVolume every tick).
      state.audioElements.forEach(function(audio) {
        if (audio._trackType !== 'music' || !state.audioDuckingInterval) {
          audio.volume = effVolume(audio);
        }
      });
      // The voice too, at once (syncMedia keeps it there every tick).
      [els.speakerBg, els.speakerBg2].forEach(function(v) { if (v) { try { v.volume = speakerVoiceLevel(); } catch (eV) {} } });
      if (els.volIcon) els.volIcon.className = state.masterVolume === 0 ? 'vol-icon muted' : 'vol-icon';
    });
  }
  // Click the ♪ icon = mute toggle (restores the pre-mute level). Reuses the
  // slider's input handler so there is exactly one volume code path.
  if (els.volIcon && els.volSlider) {
    els.volIcon.addEventListener('click', function() {
      var cur = parseInt(els.volSlider.value, 10);
      if (isNaN(cur)) cur = 100;
      if (cur > 0) { state._preMuteVol = cur; els.volSlider.value = '0'; }
      else { els.volSlider.value = String(state._preMuteVol || 100); }
      els.volSlider.dispatchEvent(new Event('input'));
    });
  }

  // ─────────────────────────────────────────────
  // Narration booth (Mode B, SPEC-recorder.md): play the locked cut from 0
  // while recording the mic; the take becomes the film's soundtrack with
  // captions + chapters attached server-side. Picture is never re-solved.
  // ─────────────────────────────────────────────
  var booth = { phase: 'closed', stream: null, rec: null, chunks: [], blob: null, url: null, startTs: 0, mon: null, script: null, wantCam: false };

  function boothCard(html) {
    document.getElementById('booth-overlay').style.display = 'flex';
    document.getElementById('booth-card').innerHTML = html;
  }

  function boothClose() {
    booth.phase = 'closed';
    if (state.currentProject) els.slider.disabled = false;
    if (booth.mon) { clearInterval(booth.mon); booth.mon = null; }
    if (booth.rec && booth.rec.state === 'recording') { try { booth.rec.stop(); } catch (e) {} }
    booth.rec = null;
    if (booth.stream) { booth.stream.getTracks().forEach(function(t) { t.stop(); }); booth.stream = null; }
    if (booth.url) { URL.revokeObjectURL(booth.url); booth.url = null; }
    boothMute(false);
    document.getElementById('booth-overlay').style.display = 'none';
    document.getElementById('prompter-bar').style.display = 'none';
  }

  // Program audio must not bleed into the take (or fight the narrator's
  // ears): everything the transport can sound goes silent while recording.
  function boothMute(m) {
    state.audioElements.forEach(function(a) { a.muted = !!m; });
    if (els.speakerBg) {
      if (m) { booth._spkWasMuted = els.speakerBg.muted; els.speakerBg.muted = true; }
      else if (booth._spkWasMuted !== undefined) { els.speakerBg.muted = booth._spkWasMuted; booth._spkWasMuted = undefined; }
    }
  }

  // ── Teleprompter script plumbing ──
  function boothScriptPath() {
    var p = state.currentProject;
    return '/booth-script/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(p.project_id);
  }

  function fmtCue(t) {
    var m = Math.floor(t / 60);
    var s = t - m * 60;
    return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
  }

  function cuesToText(cues) {
    return (cues || []).map(function(c) { return '[' + fmtCue(c.at) + '] ' + c.text; }).join('\\n');
  }

  function textToCues(text) {
    var cues = [];
    (text || '').split('\\n').forEach(function(line) {
      var m = line.match(/^\\s*\\[([0-9:.]+)\\]\\s*(.+)$/);
      if (!m) { if (line.trim() && cues.length) cues[cues.length - 1].text += ' ' + line.trim(); return; }
      var parts = m[1].split(':');
      var at = parts.length === 2 ? parseInt(parts[0], 10) * 60 + parseFloat(parts[1]) : parseFloat(m[1]);
      if (!isNaN(at)) cues.push({ at: at, text: m[2].trim() });
    });
    return cues;
  }

  function boothIdleCard() {
    booth.phase = 'idle';
    var scriptLine = booth.script && booth.script.length
      ? 'Script ready: ' + booth.script.length + ' cue(s) &mdash; the teleprompter will scroll it in sync.'
      : 'No script yet &mdash; you can improvise, or draft one from the film.';
    boothCard(
      '<h3>&#127908; Narration booth</h3>' +
      '<p>The film plays from the start while your mic records. Watch and narrate &mdash; your take becomes the soundtrack, and captions + chapter cards are built from it automatically. The cut itself never changes.</p>' +
      '<p id="booth-script-line">' + scriptLine + '</p>' +
      '<label style="display:flex;align-items:center;gap:6px;font-size:12px;cursor:pointer;margin-bottom:4px;">' +
      '<input type="checkbox" id="booth-cam"' + (booth.wantCam ? ' checked' : '') + ' style="margin:0;"> &#128247; Include camera bubble (face + voice)</label>' +
      '<div class="booth-row"><button class="btn btn-primary" id="booth-start">&#9210; Start take</button>' +
      '<button class="btn btn-secondary" id="booth-script-btn">' + (booth.script && booth.script.length ? 'Edit script' : '&#128220; Draft script') + '</button>' +
      '<button class="btn btn-secondary" id="booth-cancel">Close</button></div>'
    );
    document.getElementById('booth-cam').addEventListener('change', function(e) {
      booth.wantCam = !!e.target.checked;
      // A camera-less stream can't grow a camera track -- re-request on next take.
      if (booth.stream) { booth.stream.getTracks().forEach(function(t) { t.stop(); }); booth.stream = null; }
    });
    document.getElementById('booth-start').addEventListener('click', boothBegin);
    document.getElementById('booth-cancel').addEventListener('click', boothClose);
    document.getElementById('booth-script-btn').addEventListener('click', function() {
      if (booth.script && booth.script.length) boothScriptCard();
      else boothDraftScript();
    });
    // Lazy-load a stored script the first time the booth opens on a project.
    if (booth.script === null) {
      api(boothScriptPath()).then(function(j) {
        booth.script = (j.script && j.script.cues) || [];
        if (booth.phase === 'idle') boothIdleCard();
      }).catch(function() { booth.script = []; });
    }
  }

  function boothDraftScript() {
    // Drafting is a real model run -- often 1-2 minutes. Show a live clock +
    // staged status so it never reads as a hang, and survive a gateway
    // cutting the long request: the server keeps writing and SAVES the
    // script, so on transport error we poll for it before declaring failure.
    booth.phase = 'drafting';
    var t0 = Date.now();
    boothCard(
      '<h3>&#128220; Drafting script&hellip; <span id="booth-draft-timer" style="font-variant-numeric:tabular-nums;color:var(--accent-blue);">0:00</span></h3>' +
      '<p id="booth-draft-stage">Reading the cut &mdash; its real-time spans, timelapses, pages and clicks&hellip;</p>' +
      '<div class="booth-draft-bar"><div class="booth-draft-fill"></div></div>' +
      '<p style="font-size:10px;color:var(--content-tertiary);margin-top:6px;">Usually 1&ndash;2 minutes &mdash; the director reads every span before writing a word.</p>'
    );
    var tick = setInterval(function() {
      if (booth.phase !== 'drafting') { clearInterval(tick); return; }
      var s = Math.floor((Date.now() - t0) / 1000);
      var timer = document.getElementById('booth-draft-timer');
      var stage = document.getElementById('booth-draft-stage');
      if (!timer) { clearInterval(tick); return; }
      timer.textContent = Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
      if (stage) stage.textContent =
        s < 25 ? 'Reading the cut — its real-time spans, timelapses, pages and clicks…'
        : s < 75 ? 'Writing cues timed to the film clock…'
        : s < 160 ? 'Still writing — longer films take a couple of minutes…'
        : 'Almost there…';
    }, 1000);
    function finish(cues) { clearInterval(tick); booth.script = cues || []; boothScriptCard(); }
    function fail(msg) { clearInterval(tick); studioStatus('Script drafting failed: ' + msg, 'err'); boothIdleCard(); }
    api('POST', boothScriptPath(), {}).then(function(j) {
      finish(j.script && j.script.cues);
    }).catch(function(e) {
      // Transport died (proxy/gateway timeout) but the server may still be
      // drafting -- it saves the script when done. Poll up to 3 more minutes.
      var polls = 0;
      var stage = document.getElementById('booth-draft-stage');
      if (stage) stage.textContent = 'Connection hiccup — still drafting on the server, checking for the result…';
      var poll = setInterval(function() {
        polls++;
        api(boothScriptPath()).then(function(j) {
          var cues = j.script && j.script.cues;
          if (cues && cues.length) { clearInterval(poll); finish(cues); }
          else if (polls >= 18) { clearInterval(poll); fail(e.message); }
        }).catch(function() { if (polls >= 18) { clearInterval(poll); fail(e.message); } });
      }, 10000);
    });
  }

  function boothScriptCard() {
    booth.phase = 'script';
    boothCard(
      '<h3>&#128220; Narration script</h3>' +
      '<p>One cue per line: [m:ss] what you\\'ll say. Edit freely &mdash; times are when each line should start on the film clock.</p>' +
      '<textarea id="booth-script-text"></textarea>' +
      '<div class="booth-row"><button class="btn btn-primary" id="booth-script-save">Save</button>' +
      '<button class="btn btn-secondary" id="booth-script-redraft">Re-draft</button>' +
      '<button class="btn btn-secondary" id="booth-script-back">Back</button></div>'
    );
    document.getElementById('booth-script-text').value = cuesToText(booth.script);
    document.getElementById('booth-script-save').addEventListener('click', function() {
      var cues = textToCues(document.getElementById('booth-script-text').value);
      if (!cues.length) { studioStatus('No usable cues -- lines look like [0:12] text', 'err'); return; }
      api('POST', boothScriptPath(), { cues: cues }).then(function(j) {
        booth.script = (j.script && j.script.cues) || cues;
        boothIdleCard();
      }).catch(function(e) { studioStatus('Script save failed: ' + e.message, 'err'); });
    });
    document.getElementById('booth-script-redraft').addEventListener('click', boothDraftScript);
    document.getElementById('booth-script-back').addEventListener('click', boothIdleCard);
  }

  // Prompter: current cue lands ~1.2s early so the eye leads the clock.
  function boothPrompterTick(t) {
    var bar = document.getElementById('prompter-bar');
    if (!booth.script || !booth.script.length) { bar.style.display = 'none'; return; }
    bar.style.display = '';
    var cur = null, next = null;
    for (var i = 0; i < booth.script.length; i++) {
      if (booth.script[i].at <= t + 1.2) cur = booth.script[i];
      else { next = booth.script[i]; break; }
    }
    document.getElementById('prompter-cur').textContent = cur ? cur.text : '\\u2014';
    document.getElementById('prompter-next').textContent = next ? ('[' + fmtCue(next.at) + '] ' + next.text) : '';
  }

  function boothBegin() {
    if (!state.compositeLoaded || !(state.totalDuration > 0)) {
      studioStatus('Load the preview first, then start the take', 'err');
      return;
    }
    // Mic access only exists in secure contexts (https / localhost). Studio
    // on a bare-IP http origin has NO navigator.mediaDevices at all -- guard
    // with instructions instead of a TypeError banner.
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      boothCard(
        '<h3>&#127908; Narration booth</h3>' +
        '<p>The browser blocks microphone access on plain-HTTP pages. To record here, tell Chrome to treat this origin as secure:</p>' +
        '<p style="font-family:monospace;font-size:11px;user-select:all;background:var(--surface-tertiary);border-radius:6px;padding:6px 8px;">chrome://flags/#unsafely-treat-insecure-origin-as-secure</p>' +
        '<p>Add <span style="font-family:monospace;font-size:11px;user-select:all;">' + escHtml(location.origin) + '</span>, set it to Enabled, relaunch Chrome, and start the take again. (Long-term fix: serve Studio over HTTPS.)</p>' +
        '<div class="booth-row"><button class="btn btn-secondary" id="booth-cancel">Close</button></div>'
      );
      document.getElementById('booth-cancel').addEventListener('click', boothClose);
      return;
    }
    var ready = booth.stream
      ? Promise.resolve(booth.stream)
      : navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: false },
          video: booth.wantCam ? { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' } : false
        });
    ready.then(function(stream) {
      booth.stream = stream;
      boothCountdown(3);
    }).catch(function(e) {
      boothCard('<h3>&#127908; Narration booth</h3><p>Microphone unavailable: ' + escHtml(e.message || String(e)) +
        '. Allow mic access for this site and try again.</p>' +
        '<div class="booth-row"><button class="btn btn-secondary" id="booth-cancel">Close</button></div>');
      document.getElementById('booth-cancel').addEventListener('click', boothClose);
    });
  }

  function boothCountdown(n) {
    booth.phase = 'countdown';
    if (n <= 0) { boothRecord(); return; }
    boothCard('<div class="booth-count">' + n + '</div>');
    setTimeout(function() { if (booth.phase === 'countdown') boothCountdown(n - 1); }, 900);
  }

  function boothRecord() {
    booth._internalScrub = true;
    try { scrub(0); } finally { booth._internalScrub = false; }
    boothMute(true);
    var hasCam = booth.stream && booth.stream.getVideoTracks().length > 0;
    var mime = hasCam
      ? (MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus') ? 'video/webm;codecs=vp9,opus' : 'video/webm')
      : ((window.MediaRecorder && MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) ? 'audio/webm;codecs=opus' : 'audio/webm');
    try {
      booth.rec = new MediaRecorder(booth.stream, hasCam
        ? { mimeType: mime, audioBitsPerSecond: 128000, videoBitsPerSecond: 2500000 }
        : { mimeType: mime, audioBitsPerSecond: 128000 });
    } catch (e) {
      boothMute(false);
      studioStatus('Recording not supported in this browser: ' + e.message, 'err');
      boothClose();
      return;
    }
    booth.chunks = [];
    booth.rec.ondataavailable = function(e) { if (e.data && e.data.size) booth.chunks.push(e.data); };
    booth.rec.onstop = boothReview;
    booth.rec.start(500);
    booth.startTs = performance.now();
    booth.phase = 'recording';
    booth.desynced = false;
    booth.lastFilmT = 0;
    if (!state.playing) togglePlay();
    boothRecCard(false);
    // The recorder is glued to the FILM clock: pausing the transport pauses
    // the take (catch your breath, then press play to resume -- both pick up
    // together), and only reaching the end of the film ends it.
    els.slider.disabled = true; // visual affordance for the scrub lock
    booth._stallTicks = 0;
    booth.mon = setInterval(function() {
      if (booth.phase !== 'recording') return;
      boothMute(true); // idempotent guard: audio elements can be rebuilt under us
      if (state.masterTime >= state.totalDuration - 0.05) { boothStopTake(); return; }
      // The take is glued to the FILM CLOCK, not just the transport: a
      // buffering stall freezes masterTime while "playing" stays true, and
      // a mic that keeps rolling through it makes the take LONGER than the
      // film -- every later word then plays late (seen live: a 116s take
      // over a 107s film, narration drifting into the outro). Pause the
      // recorder whenever the clock stops advancing; resume when it moves.
      var advancing = (state.masterTime - booth.lastFilmT) > 0.03;
      if (state.playing && !advancing) booth._stallTicks++;
      else booth._stallTicks = 0;
      var buffering = state.playing && booth._stallTicks >= 2; // ~500ms frozen
      var paused = booth.rec.state === 'paused';
      if (!state.playing && !paused) {
        try { booth.rec.pause(); } catch (e) {}
        boothRecCard(true); // deliberate pause: show the paused card
      } else if (buffering && !paused) {
        try { booth.rec.pause(); } catch (e) {} // silent: stalls are sub-second noise
      } else if (state.playing && !buffering && paused) {
        try { booth.rec.resume(); } catch (e) {}
        boothRecCard(false);
      }
      // A scrub while paused breaks the film-clock == take-clock invariant;
      // flag it so the review card can suggest a retake.
      if (!state.playing && Math.abs(state.masterTime - booth.lastFilmT) > 0.6) booth.desynced = true;
      booth.lastFilmT = state.masterTime;
      boothPrompterTick(state.masterTime);
      var el = document.getElementById('booth-elapsed');
      if (el) el.textContent = fmtTime(state.masterTime) + ' / ' + fmtTime(state.totalDuration) + (buffering ? ' · buffering…' : '');
    }, 250);
    boothPrompterTick(0);
  }

  function boothRecCard(paused) {
    var hasCam = booth.stream && booth.stream.getVideoTracks().length > 0;
    boothCard(
      (paused
        ? '<h3>&#9208; Paused</h3><p class="booth-live" id="booth-elapsed"></p>' +
          '<p>Recording is paused with the film. Press play (or Resume) and both continue together. Don\\'t scrub the timeline &mdash; the take is glued to the film clock.</p>'
        : '<h3><span class="booth-dot"></span> Recording</h3><p class="booth-live" id="booth-elapsed"></p>' +
          '<p>Speak as you watch. Pause the film to catch your breath &mdash; the recording pauses with it. The take ends itself when the film does.</p>') +
      (hasCam ? '<video id="booth-selfview" muted autoplay playsinline style="width:100%;border-radius:10px;margin:4px 0 8px;transform:scaleX(-1);"></video>' : '') +
      (paused
        ? '<div class="booth-row"><button class="btn btn-primary" id="booth-resume">&#9205; Resume</button>' +
          '<button class="btn btn-secondary" id="booth-stop">&#9209; Finish take</button></div>'
        : '<div class="booth-row"><button class="btn btn-secondary" id="booth-stop">&#9209; Stop</button></div>')
    );
    var sv = document.getElementById('booth-selfview');
    if (sv) { try { sv.srcObject = booth.stream; } catch (eSV) {} }
    var rs = document.getElementById('booth-resume');
    if (rs) rs.addEventListener('click', function() { if (!state.playing) togglePlay(); });
    document.getElementById('booth-stop').addEventListener('click', boothStopTake);
    var el = document.getElementById('booth-elapsed');
    if (el) el.textContent = fmtTime(state.masterTime) + ' / ' + fmtTime(state.totalDuration);
  }

  function boothStopTake() {
    if (booth.phase !== 'recording') return;
    booth.phase = 'review';
    els.slider.disabled = false;
    if (booth.mon) { clearInterval(booth.mon); booth.mon = null; }
    document.getElementById('prompter-bar').style.display = 'none';
    if (state.playing) togglePlay();
    boothMute(false);
    try { booth.rec.stop(); } catch (e) { boothReview(); }
  }

  function boothReview() {
    if (booth.phase !== 'review') return;
    var camTake = booth.stream && booth.stream.getVideoTracks().length > 0;
    booth.blob = new Blob(booth.chunks, { type: camTake ? 'video/webm' : 'audio/webm' });
    if (booth.url) URL.revokeObjectURL(booth.url);
    booth.url = URL.createObjectURL(booth.blob);
    boothCard(
      '<h3>&#127908; Take recorded (' + fmtTime(state.masterTime) + ' of film covered)</h3>' +
      (booth.desynced ? '<p style="color:var(--orange-500);">&#9888; The timeline was scrubbed mid-take, so voice and picture may be out of step &mdash; listen before using, or retake.</p>' : '') +
      (camTake
        ? '<video id="booth-take-el" controls playsinline src="' + booth.url + '" style="width:100%;border-radius:10px;margin:8px 0 2px;"></video>'
        : '<audio id="booth-take-el" controls src="' + booth.url + '"></audio>') +
      '<p id="booth-drift-warn" style="display:none;color:var(--orange-500);font-size:11px;"></p>' +
      '<div class="booth-row"><button class="btn btn-primary" id="booth-use">Use this take</button>' +
      '<button class="btn btn-secondary" id="booth-retake">Retake</button>' +
      '<button class="btn btn-secondary" id="booth-discard">Discard</button></div>'
    );
    // Measure the take against the film clock it was recorded over: a take
    // materially LONGER than the film time covered means clock drift (e.g.
    // buffering the recorder didn't catch) and every later word will play
    // late. Warn before it gets attached.
    (function() {
      var el = document.getElementById('booth-take-el');
      var covered = state.masterTime || 0;
      if (!el || !(covered > 1)) return;
      el.addEventListener('loadedmetadata', function() {
        var drift = (isFinite(el.duration) ? el.duration : 0) - covered;
        if (drift > 1.5) {
          var w = document.getElementById('booth-drift-warn');
          if (w) {
            w.style.display = '';
            w.textContent = '⚠ This take is ' + drift.toFixed(1) + 's longer than the film it covered — playback stalled while the mic rolled, so later words will land late. A retake is recommended.';
          }
        }
      });
    })();
    document.getElementById('booth-use').addEventListener('click', boothUpload);
    document.getElementById('booth-retake').addEventListener('click', function() { boothCountdown(3); });
    document.getElementById('booth-discard').addEventListener('click', boothClose);
  }

  function boothUpload() {
    var p = state.currentProject;
    if (!p || !booth.blob) return;
    booth.phase = 'uploading';
    // Two legs with different truths: the UPLOAD has a real percentage (XHR
    // upload progress on a known blob size); the server work (whisper
    // transcription + captions + chapters) does not, so it gets the elapsed
    // clock + staged messages + sweep. A dropped connection mid-server-work
    // is survivable -- the attach completes and saves, so we poll the
    // project for the new voiceover before calling it failed.
    var t0 = Date.now();
    var t0iso = new Date().toISOString();
    var totalMB = booth.blob.size / 1048576;
    var uploaded = false;
    boothCard(
      '<h3>&#127908; Attaching narration&hellip; <span id="booth-att-timer" style="font-variant-numeric:tabular-nums;color:var(--accent-blue);">0:00</span></h3>' +
      '<p id="booth-att-stage">Uploading the take&hellip; 0% of ' + totalMB.toFixed(1) + ' MB</p>' +
      '<div class="booth-draft-bar"><div class="booth-draft-fill" id="booth-att-fill"></div></div>' +
      '<p style="font-size:10px;color:var(--content-tertiary);margin-top:6px;">Transcription runs on the server &mdash; long takes take a few minutes.</p>'
    );
    var tick = setInterval(function() {
      if (booth.phase !== 'uploading') { clearInterval(tick); return; }
      var timer = document.getElementById('booth-att-timer');
      if (!timer) { clearInterval(tick); return; }
      var s = Math.floor((Date.now() - t0) / 1000);
      timer.textContent = Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
      if (uploaded) {
        var stage = document.getElementById('booth-att-stage');
        if (stage) stage.textContent =
          s < 90 ? 'Transcribing the take and building captions + chapter cards…'
          : s < 210 ? 'Still transcribing — longer takes take longer…'
          : 'Almost there…';
      }
    }, 1000);
    function attachedCard(summary) {
      clearInterval(tick);
      booth.phase = 'done';
      boothCard(
        '<h3>&#10003; Narration attached</h3>' +
        '<p>' + escHtml(summary || 'Done.') + '</p>' +
        '<div class="booth-row"><button class="btn btn-primary" id="booth-done">Close</button></div>'
      );
      document.getElementById('booth-done').addEventListener('click', boothClose);
      // The pre-attach transcript fetch cached "nothing to transcribe" for
      // this project, and the once-per-project gate would block the refetch
      // -- the take just CREATED the transcript, so drop the gate or the
      // word lane stays empty until a hard reload.
      state._transcriptFor = null;
      state._transcript = null;
      // Reload so the captions overlay, audio lanes and spine show up.
      loadProject(p.project_id);
    }
    function failedCard(msg) {
      clearInterval(tick);
      booth.phase = 'review';
      boothCard(
        '<h3>Upload failed</h3><p>' + escHtml(msg) + '</p>' +
        '<div class="booth-row"><button class="btn btn-primary" id="booth-use">Retry</button>' +
        '<button class="btn btn-secondary" id="booth-discard">Discard</button></div>'
      );
      document.getElementById('booth-use').addEventListener('click', boothUpload);
      document.getElementById('booth-discard').addEventListener('click', boothClose);
    }
    function recover(errMsg) {
      // The server keeps attaching after a transport cut; look for its result.
      var stage0 = document.getElementById('booth-att-stage');
      if (stage0) stage0.textContent = 'Connection hiccup — the server may still be attaching, checking for the result…';
      var polls = 0;
      var poll = setInterval(function() {
        polls++;
        api('/projects/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(p.project_id)).then(function(r) {
          var proj = r.project || r;
          var hasVo = ((proj.audio || {}).tracks || []).some(function(t) { return t.type === 'voiceover'; });
          if (hasVo && proj.updated_at > t0iso) { clearInterval(poll); attachedCard('Narration attached (recovered after a connection drop).'); }
          else if (polls >= 18) { clearInterval(poll); failedCard(errMsg); }
        }).catch(function() { if (polls >= 18) { clearInterval(poll); failedCard(errMsg); } });
      }, 10000);
    }
    var name = 'booth-take-' + new Date().toISOString().replace(/[:.]/g, '-') + '.webm';
    var url = withToken('/api/booth-narration/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(p.project_id) + '?name=' + encodeURIComponent(name));
    var xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.setRequestHeader('Content-Type', 'application/octet-stream');
    if (_token) xhr.setRequestHeader('Authorization', 'Bearer ' + _token);
    xhr.upload.onprogress = function(e) {
      if (!e.lengthComputable || uploaded) return;
      var pct = Math.min(100, Math.round((e.loaded / e.total) * 100));
      var stage = document.getElementById('booth-att-stage');
      if (stage) stage.textContent = 'Uploading the take… ' + pct + '% of ' + totalMB.toFixed(1) + ' MB';
      // Determinate bar while the percentage is real; sweep resumes after.
      var fill = document.getElementById('booth-att-fill');
      if (fill) { fill.style.animation = 'none'; fill.style.left = '0'; fill.style.width = pct + '%'; }
    };
    xhr.upload.onload = function() {
      uploaded = true;
      var fill = document.getElementById('booth-att-fill');
      if (fill) { fill.style.animation = ''; fill.style.left = ''; fill.style.width = ''; }
    };
    xhr.onload = function() {
      var j = null;
      try { j = JSON.parse(xhr.responseText); } catch (e2) {}
      if (xhr.status >= 200 && xhr.status < 300 && j && j.ok) attachedCard(j.summary);
      else if (xhr.status >= 500 || xhr.status === 0) recover((j && j.error) || ('HTTP ' + xhr.status));
      else failedCard((j && j.error) || ('HTTP ' + xhr.status));
    };
    xhr.onerror = function() { recover('network error during attach'); };
    xhr.send(booth.blob);
  }

  var boothBtn = document.getElementById('booth-btn');
  if (boothBtn) boothBtn.addEventListener('click', function() {
    if (booth.phase === 'closed') boothIdleCard();
    else if (booth.phase === 'idle' || booth.phase === 'done') boothClose();
  });

  // Global error handler - show errors visually
  window.addEventListener('error', function(e) {
    console.error('[preview] Uncaught error:', e.error || e.message);
    var banner = document.getElementById('error-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'error-banner';
      banner.style.cssText = 'position:fixed;top:0;left:0;right:0;background:var(--destructive);color:#fff;padding:8px 16px;font-size:13px;z-index:9999;font-family:monospace;cursor:pointer;';
      banner.onclick = function() { banner.remove(); };
      document.body.appendChild(banner);
    }
    banner.textContent = 'Error: ' + (e.message || 'Unknown') + ' (line ' + e.lineno + ')';
  });

  // ── Boot: who am I, and whose projects load? ──
  // Share links still carry ?tenant= (+ ?token=) and win when present.
  // A BARE /studio resolves the tenant from the login session (/auth/me,
  // cookie-authenticated); signed out -> bounce through Google and back.
  function showUserChip(me) {
    var chip = document.getElementById('user-chip');
    if (!chip || !me) return;
    document.getElementById('user-email').textContent = me.email || '';
    var pic = document.getElementById('user-pic');
    if (me.picture) { pic.src = me.picture; pic.style.display = 'inline-block'; }
    chip.style.display = 'inline-flex';
  }
  // Home, on the EXACT view left behind (search, filter and all) when this
  // Studio was opened from there. Used by the back arrow and by anything that
  // leaves Studio with nothing to come back to.
  function homeHref() {
    var last = null;
    try { last = sessionStorage.getItem('mp.library.last'); } catch (e) {}
    if (last) return last;
    var ltok = new URLSearchParams(window.location.search).get('token');
    return '/library' + (state.tenantId ? '?tenant=' + encodeURIComponent(state.tenantId) : '') +
      (ltok ? (state.tenantId ? '&' : '?') + 'token=' + encodeURIComponent(ltok) : '');
  }
  function wireHomeLink() {
    if (WATCH) return; // watch mode's Back goes to the phone Studio of this film (wireWatch)
    var lib = document.getElementById('library-btn');
    if (lib) lib.href = homeHref();
  }
  var params = new URLSearchParams(window.location.search);
  var tenantParam = params.get('tenant');
  if (tenantParam) {
    state.tenantId = tenantParam;
    wireHomeLink();
    loadProjects();
    fetch('/auth/me').then(function(r) { return r.ok ? r.json() : null; })
      .then(showUserChip).catch(function() {});
  } else {
    fetch('/auth/me').then(function(r) {
      if (!r.ok) throw new Error('signed out');
      return r.json();
    }).then(function(me) {
      state.tenantId = me.tenant_id;
      showUserChip(me);
      wireHomeLink();
      loadProjects();
    }).catch(function() {
      window.location.href = '/auth/google/login?return_to=' +
        encodeURIComponent(window.location.pathname + window.location.search);
    });
  }

  // ─────────────────────────────────────────────
  // Studio: element selection + direct-manipulation revise
  // ─────────────────────────────────────────────
  var studio = { sel: null, scope: 'element', busy: false, sb: { purpose: '', script: '', visual_notes: '', duration_seconds: '', broll_query: '', hero_image: '', components: [], beats: [], quality: null } };

  function studioCurrentSceneId() {
    var p = state.currentProject, i = state.currentSceneIndex;
    if (p && p.scenes && p.scenes[i]) return p.scenes[i].id;
    return null;
  }

  // Walk up from a clicked element to gather scene id + component context.
  function studioContextOf(el, doc) {
    var sceneId = null, compType = null, compId = null, node = el;
    while (node && node !== doc.body) {
      if (node.getAttribute) {
        if (!sceneId) { var s = node.getAttribute('data-scene-id'); if (s) sceneId = s; }
        if (!compType) { var t = node.getAttribute('data-comp-type'); if (t) compType = t; }
        if (!compId) { var c = node.getAttribute('data-comp-id'); if (c) compId = c; }
        // Assembled component wrappers carry data-cid, namespaced
        // "sceneId__compId" in the composite -- without reading it the
        // selection never knew WHICH component was clicked (the camera
        // bubble's placement controls never appeared; label read "div").
        if (!compId) { var c1 = node.getAttribute('data-cid'); if (c1) compId = c1; }
      }
      node = node.parentElement;
    }
    if (!sceneId) sceneId = studioCurrentSceneId();
    if (compId && sceneId && compId.indexOf(sceneId + '__') === 0) compId = compId.slice(sceneId.length + 2);
    if (compId && !compType) {
      // The wrapper has no type attr; recover it from project data so the
      // selection label names the component, not its inner div.
      var p0 = state.currentProject;
      (p0 && p0.scenes || []).forEach(function(s0) {
        if (s0.id !== sceneId) return;
        (s0.components || []).forEach(function(c0) { if (c0.id === compId) compType = c0.type; });
      });
    }
    var cls = (el.className && typeof el.className === 'string') ? el.className.split(/\\s+/).filter(Boolean) : [];
    return {
      sceneId: sceneId, compType: compType, compId: compId,
      tagName: (el.tagName || '').toLowerCase(), classList: cls,
      text: (el.textContent || '').trim().slice(0, 80),
      outerHTMLSnippet: (el.outerHTML || '').slice(0, 600),
      _el: el, _doc: doc
    };
  }

  // Geometric hit-test: find the smallest VISIBLE element under (x,y), ignoring
  // pointer-events (captions over b-roll set pointer-events:none, so native
  // hit-testing falls through to the full-bleed <video>). Strongly prefers an
  // element that directly holds text, so hovering a caption word selects the word.
  function studioHitTest(doc, x, y) {
    var win = doc.defaultView || window;
    var all = doc.querySelectorAll('body *');
    var best = null, bestScore = Infinity;
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el.id === '__studio_hi' || el.id === '__studio_busy') continue;
      if (el.getAttribute && el.getAttribute('data-scene-id') != null) continue; // scene root, too broad
      var cs;
      try { cs = win.getComputedStyle(el); } catch (e) { continue; }
      if (!cs || cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) === 0) continue;
      var r = el.getBoundingClientRect();
      if (r.width < 3 || r.height < 3) continue;
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
      var hasOwnText = false;
      for (var n = 0; n < el.childNodes.length; n++) {
        if (el.childNodes[n].nodeType === 3 && (el.childNodes[n].textContent || '').trim()) { hasOwnText = true; break; }
      }
      var score = (r.width * r.height) - (hasOwnText ? 1e12 : 0); // text-bearing wins; else smallest area
      if (score < bestScore) { bestScore = score; best = el; }
    }
    return best;
  }

  // Attach hover/click/right-click selection to the (same-origin) iframe document.
  function studioAttach(doc) {
    if (!doc || !doc.body) return;
    // Watch mode edits nothing: no hover or selection boxes on the film.
    if (WATCH) return;
    // Idempotent: document.write reuses the SAME document object across reloads,
    // so a one-shot guard flag would persist while the body (and our overlay
    // boxes) get wiped -- leaving the scene unselectable after a revise/regen.
    // Tear down any prior wiring and rebuild against the fresh body every time.
    try {
      var prev = doc.__studioHandlers;
      if (prev) {
        doc.removeEventListener('mousemove', prev.move, true);
        doc.removeEventListener('mouseleave', prev.leave, true);
        doc.removeEventListener('click', prev.click, true);
        doc.removeEventListener('contextmenu', prev.ctx, true);
        if (prev.down) doc.removeEventListener('mousedown', prev.down, true);
        if (prev.dragmove) doc.removeEventListener('mousemove', prev.dragmove, true);
        if (prev.up) doc.removeEventListener('mouseup', prev.up, true);
        if (prev.dragstart) doc.removeEventListener('dragstart', prev.dragstart, true);
        if (prev.key) doc.removeEventListener('keydown', prev.key, true);
      }
    } catch (e) {}
    try { var oh = doc.getElementById('__studio_hi'); if (oh) oh.remove(); } catch (e) {}
    try { var os = doc.getElementById('__studio_sel'); if (os) os.remove(); } catch (e) {}
    try { var om = doc.getElementById('__studio_mq'); if (om) om.remove(); } catch (e) {}
    studio.dragBox = null;
    studio.panMode = false; // a fresh preview never inherits an armed pan-drag
    studio.panInside = null;

    // Make it obvious the scene is clickable for revising.
    try { doc.body.style.cursor = 'crosshair'; } catch(e) {}
    function boxRect(el) {
      var r = el.getBoundingClientRect();
      var sx = (doc.documentElement.scrollLeft || doc.body.scrollLeft || 0);
      var sy = (doc.documentElement.scrollTop || doc.body.scrollTop || 0);
      return { left: r.left + sx, top: r.top + sy, w: r.width, h: r.height };
    }
    // Hover box (dashed, light)
    var hi = doc.createElement('div');
    hi.id = '__studio_hi';
    hi.style.cssText = 'position:absolute;pointer-events:none;z-index:2147483646;border:2px dashed var(--blue-300);border-radius:4px;background:rgb(45 99 225 / 0.07);display:none;box-sizing:border-box;';
    doc.body.appendChild(hi);
    // Persistent SELECTION box (solid + glow + label) -- stays on the clicked element
    var selb = doc.createElement('div');
    selb.id = '__studio_sel';
    selb.style.cssText = 'position:absolute;pointer-events:none;z-index:2147483645;border:2px solid var(--accent-blue);border-radius:4px;background:rgb(45 99 225 / 0.10);box-shadow:0 0 0 2px rgb(45 99 225 / 0.25),0 0 14px rgb(45 99 225 / 0.35);display:none;box-sizing:border-box;';
    var selLabel = doc.createElement('div');
    selLabel.style.cssText = 'position:absolute;top:-21px;left:-2px;max-width:320px;overflow:hidden;text-overflow:ellipsis;padding:1px 7px;font:600 11px sans-serif;color:#fff;background:var(--accent-blue);border-radius:4px;white-space:nowrap;';
    selb.appendChild(selLabel);
    doc.body.appendChild(selb);
    studio.hoverBox = hi; studio.selBox = selb; studio.selLabel = selLabel; studio.boxRect = boxRect; studio.boxDoc = doc;

    function showHi(el) {
      var b = boxRect(el);
      hi.style.left = b.left + 'px'; hi.style.top = b.top + 'px';
      hi.style.width = b.w + 'px'; hi.style.height = b.h + 'px';
      hi.style.display = 'block';
    }
    var _lastMove = 0;
    function onMove(e) {
      if (studio.busy) return;
      var now = +new Date(); if (now - _lastMove < 30) return; _lastMove = now;
      var el = studioHitTest(doc, e.clientX, e.clientY);
      if (el) showHi(el); else hi.style.display = 'none';
      studioPositionSel();
    }
    function onLeave() { hi.style.display = 'none'; }
    // Drag = draw a zoom region (Figma convention: click selects, drag draws).
    // Captured here because mouse events over the preview land in the iframe's
    // document and never reach the parent page.
    var drag = null;
    function marqueeEl() {
      if (!studio.dragBox || !studio.dragBox.isConnected) {
        var mq = doc.createElement('div');
        mq.id = '__studio_mq';
        mq.style.cssText = 'position:absolute;z-index:2147483646;border:2px solid var(--accent-blue);background:rgb(45 99 225 / 0.12);border-radius:4px;pointer-events:none;display:none;';
        doc.body.appendChild(mq);
        studio.dragBox = mq;
      }
      return studio.dragBox;
    }
    studio.dragCancel = function() {
      if (drag && drag.pan) { try { drag.pan.el.style.transform = drag.pan.o; } catch (eC) {} }
      if (studio.panMode || (drag && drag.pan)) {
        studio.panMode = false;
        studio.panInside = null;
        try { doc.body.style.cursor = 'crosshair'; } catch (eC2) {}
      }
      drag = null;
      studio.pendingInside = null;
      if (studio.dragBox) studio.dragBox.style.display = 'none';
    };
    // ── Pan-drag support: grab the picture, drag it where the camera should
    // look. Feedback rides the real camera rig when the scene has one;
    // otherwise the scene root stands in (close enough for feedback -- the
    // save reloads the preview through the true rig either way). ──
    function panTargetEl() {
      // The SCENE rig specifically -- an in-video content rig must not
      // stand in for the whole-scene camera.
      var rigEl = doc.querySelector('.__mp_camera_rig:not(.__mp_camera_rig--content)');
      if (rigEl) return rigEl;
      var sid = studioCurrentSceneId();
      var sc = sid ? doc.querySelector('.mp-scene[data-scene-id="' + sid + '"]') : null;
      return sc || doc.body;
    }
    // Pan-inside: the content rig wrapping the targeted video's footage.
    // Exists only once an inside-zoom has run in this scene -- which is
    // also the only state where panning inside means anything.
    function panInsideRig(target) {
      var v = null;
      if (target && target !== 'screencast') {
        try { v = doc.querySelector(target); } catch (eR) {}
      }
      if (!v) {
        var best = 0;
        Array.prototype.slice.call(doc.querySelectorAll('video')).forEach(function(vv) {
          if (vv.id === '__mp_speaker_base') return;
          var r = vv.getBoundingClientRect();
          if (r.width * r.height > best) { best = r.width * r.height; v = vv; }
        });
      }
      if (!v || !v.closest) return null;
      return v.closest('.__mp_camera_rig--content');
    }
    function readXf(el) {
      // Current translate/scale. GSAP's own reader first (it parses every
      // serialization, including the matrix3d form transforms take during
      // playback); computed-matrix parsing as the fallback.
      try {
        var g = doc.defaultView && doc.defaultView.gsap;
        if (g && g.getProperty) {
          return { s: parseFloat(g.getProperty(el, 'scaleX')) || 1,
            x: parseFloat(g.getProperty(el, 'x')) || 0,
            y: parseFloat(g.getProperty(el, 'y')) || 0 };
        }
      } catch (eG) {}
      var tr = '';
      try { tr = getComputedStyle(el).transform || ''; } catch (eX) {}
      var mm = /^matrix\(([^)]+)\)/.exec(tr);
      if (mm) {
        var v = mm[1].split(',').map(parseFloat);
        return { s: v[0] || 1, x: v[4] || 0, y: v[5] || 0 };
      }
      var m3 = /^matrix3d\(([^)]+)\)/.exec(tr);
      if (m3) {
        var v3 = m3[1].split(',').map(parseFloat);
        return { s: v3[0] || 1, x: v3[12] || 0, y: v3[13] || 0 };
      }
      return { s: 1, x: 0, y: 0 };
    }
    // The zoom IN FORCE at a scene-local time, read from the DATA -- the
    // DOM only shows the current instant, and a pan grabbed right where a
    // zoom block STARTS (Marc's case: playhead at the zoom's own at) finds
    // a still-wide rig even though the author's intent is "pan inside that
    // zoom". Window = ease-in ramp + hold (+ ease-out when returning, or
    // until the next move / scene end when open-ended).
    function zoomInForceAt(sceneD, t) {
      var best = null;
      var mvs = (sceneD && sceneD.camera_moves) || [];
      mvs.forEach(function(m) {
        if (m.type !== 'zoom') return;
        var ez = m.duration != null ? Number(m.duration) : 1;
        var end;
        if (m['return']) end = (m.at || 0) + ez + (m.hold != null ? Number(m.hold) : 0) + ez;
        else {
          var nxt = null;
          mvs.forEach(function(n) { if (n !== m && (n.at || 0) > (m.at || 0) + 0.01 && (!nxt || (n.at || 0) < (nxt.at || 0))) nxt = n; });
          end = nxt ? (nxt.at || 0) : (sceneD.duration_seconds || 5);
        }
        // A beat of pre-window: grabbing just before the block still means
        // "pan that zoom" (the saved pan is nudged to after it settles).
        if (t >= (m.at || 0) - 0.75 && t < end - 0.1) {
          if (!best || (m.at || 0) >= (best.at || 0)) best = m;
        }
      });
      return best;
    }
    function zoomSettledScale(zm, boxW, boxH) {
      if (zm.scale) return zm.scale;
      if (zm.w && zm.h) {
        var cwS = parseInt(els.previewIframe.width, 10) || 1920;
        var chS = parseInt(els.previewIframe.height, 10) || 1080;
        var bw = (zm.w / 100) * cwS, bh = (zm.h / 100) * chS;
        return Math.max(1.05, Math.min(5, Math.min((boxW || cwS) / bw, (boxH || chS) / bh)));
      }
      return 2;
    }
    function insideSpecFor(rigEl) {
      var v = rigEl && rigEl.querySelector && rigEl.querySelector('video');
      return v ? { target: videoTargetFor(v), label: videoLabelFor(v) } : null;
    }
    // The camera bubble is DIRECTLY draggable -- grabbing it moves the
    // bubble instead of drawing a zoom marquee.
    function bubbleWrapOf(t) {
      var el = t && t.closest ? t.closest('.mp-component') : null;
      var cid = el && (el.getAttribute('data-cid') || '');
      return (el && /(?:^|__)(?:camera|booth)_pip$/.test(cid)) ? el : null;
    }
    function onDown(e) {
      if (studio.busy || e.button !== 0) return;
      if (studio.panMode) {
        // What is pannable here? Resolved in priority order -- the lane's
        // DATA outranks the DOM's current instant, because a grab right at
        // a zoom block's start (Marc's case) finds a still-wide rig even
        // though the intent is plainly "pan inside that zoom":
        //   1. a zoom whose ease-in ramp covers the playhead -> ride it
        //      (preview jumps to its settled framing; the saved pan starts
        //      once the zoom settles, so the two run parallel)
        //   2. the rig the button asked for, magnified NOW
        //   3. the other rig, magnified now ("pan what I see")
        //   4. a settled zoom window from the data (DOM read misfired)
        //   5. nothing -> honest refusal.
        var wIn = studio.panInside || null;
        var sceneG = currentSceneEntry();
        var tG = (state.masterTime || 0) - sceneStartFor(state.currentSceneIndex);
        var cwG = parseInt(els.previewIframe.width, 10) || 1920;
        var chG = parseInt(els.previewIframe.height, 10) || 1080;
        var pick = null;
        var zm = sceneG ? zoomInForceAt(sceneG, tG) : null;
        var zmEase = zm ? (zm.duration != null ? Number(zm.duration) : 1) : 0;
        var zmRamp = !!(zm && tG < (zm.at || 0) + zmEase + 0.05);
        var rideZoom = function() {
          var el3 = null, box3 = null, in3 = null;
          if (zm.target) {
            el3 = panInsideRig(zm.target);
            if (!el3) return null;
            in3 = { target: zm.target, label: '' };
            try { box3 = el3.parentElement.getBoundingClientRect(); } catch (eZ0) {}
          } else {
            el3 = panTargetEl();
            if (!el3) return null;
          }
          var s3 = zoomSettledScale(zm, box3 && box3.width, box3 && box3.height);
          var fx3 = ((zm.x != null ? zm.x : 50) / 100) * cwG;
          var fy3 = ((zm.y != null ? zm.y : 50) / 100) * chG;
          var tx3, ty3;
          if (in3 && box3) {
            var px3 = Math.max(0, Math.min(1, (fx3 - box3.left) / (box3.width || 1)));
            var py3 = Math.max(0, Math.min(1, (fy3 - box3.top) / (box3.height || 1)));
            tx3 = (0.5 - px3) * box3.width * s3;
            ty3 = (0.5 - py3) * box3.height * s3;
          } else {
            tx3 = (0.5 - fx3 / cwG) * cwG * s3;
            ty3 = (0.5 - fy3 / chG) * chG * s3;
            var mx3 = (s3 - 1) * cwG / 2, my3 = (s3 - 1) * chG / 2;
            tx3 = Math.max(-mx3, Math.min(mx3, tx3));
            ty3 = Math.max(-my3, Math.min(my3, ty3));
          }
          return { el: el3, s: s3, x: tx3, y: ty3, inside: in3, box: box3, afterZoom: zm, jump: true,
            note: (in3 ? '⊕ Panning the footage inside the zoom at ' : '↔ Panning inside the zoom at ') + (zm.at || 0).toFixed(1) + 's — the pan starts once it settles.' };
        };
        if (zm && zmRamp) pick = rideZoom();
        if (!pick) {
          var aEl = wIn ? panInsideRig(wIn.target) : panTargetEl();
          var aXf = aEl ? readXf(aEl) : { s: 1, x: 0, y: 0 };
          if (aEl && aXf.s > 1.05) {
            var aBox = null;
            if (wIn) { try { aBox = aEl.parentElement.getBoundingClientRect(); } catch (eA0) {} }
            pick = { el: aEl, s: aXf.s, x: aXf.x, y: aXf.y, inside: wIn, box: aBox, note: '' };
          }
        }
        if (!pick) {
          var bEl = wIn ? panTargetEl() : doc.querySelector('.__mp_camera_rig--content');
          var bXf = bEl ? readXf(bEl) : { s: 1, x: 0, y: 0 };
          if (bEl && bXf.s > 1.05) {
            var bIn = wIn ? null : insideSpecFor(bEl);
            if (wIn || bIn) {
              var bBox = null;
              if (bIn) { try { bBox = bEl.parentElement.getBoundingClientRect(); } catch (eB0) {} }
              pick = { el: bEl, s: bXf.s, x: bXf.x, y: bXf.y, inside: bIn, box: bBox,
                note: wIn ? '↔ That zoom is a scene zoom — panning the scene camera instead.'
                  : '⊕ The scene camera is wide but the footage is magnified — panning inside the frame instead.' };
            }
          }
        }
        if (!pick && zm) pick = rideZoom();
        // Pan NEVER zooms: it slides the camera at its current zoom. With
        // nothing zoomed now and no zoom block here, there is nowhere to
        // pan -- say so honestly instead of faking it.
        if (!pick) {
          studio.panMode = false;
          studio.panInside = null;
          try { doc.body.style.cursor = 'crosshair'; } catch (eD0) {}
          studioStatus(wIn
            ? '⊕ Nothing is magnified here and no zoom covers the playhead — Zoom inside… first (or scrub onto a zoom block), then pan.'
            : '↔ The camera is wide — it already sees everything, so there is nothing to pan. Add a zoom (or scrub onto a zoom block), then drag.', 'warn');
          return;
        }
        studio.panInside = null;
        drag = { x0: e.clientX, y0: e.clientY, moved: false,
          pan: { el: pick.el, s: pick.s, x: pick.x, y: pick.y, cx: pick.x, cy: pick.y,
            o: pick.el.style.transform || '', inside: pick.inside, box: pick.box, afterZoom: pick.afterZoom || null } };
        if (pick.jump) {
          try { pick.el.style.transform = 'translate(' + pick.x.toFixed(1) + 'px, ' + pick.y.toFixed(1) + 'px) scale(' + pick.s + ')'; } catch (eJ) {}
        }
        if (pick.note) studioStatus(pick.note, '');
        e.preventDefault();
        try { doc.body.style.cursor = 'grabbing'; } catch (eD) {}
        return;
      }
      var bw = bubbleWrapOf(e.target);
      drag = { x0: e.clientX, y0: e.clientY, moved: false, bub: bw,
        bubLeft: bw ? bw.offsetLeft : 0, bubTop: bw ? bw.offsetTop : 0 };
    }
    function onDragMove(e) {
      if (!drag) return;
      if (drag.pan) {
        drag.moved = true;
        e.preventDefault();
        hi.style.display = 'none';
        var cwD = parseInt(els.previewIframe.width, 10) || 1920;
        var chD = parseInt(els.previewIframe.height, 10) || 1080;
        // Grab-the-world: the picture follows the cursor. Iframe-interior
        // pixels ARE canvas pixels (the iframe's viewport is the canvas).
        var nx = drag.pan.x + (e.clientX - drag.x0);
        var ny = drag.pan.y + (e.clientY - drag.y0);
        if (drag.pan.inside) {
          // Inside a frame the crop masks the motion; clamp to the
          // footage's own travel so the drag can't slide it out of view.
          var bW = (drag.pan.box && drag.pan.box.width) || cwD;
          var bH = (drag.pan.box && drag.pan.box.height) || chD;
          var mxI = (drag.pan.s - 1) * bW / 2, myI = (drag.pan.s - 1) * bH / 2;
          nx = Math.max(-mxI, Math.min(mxI, nx));
          ny = Math.max(-myI, Math.min(myI, ny));
        } else {
          // Live cover-clamp: the drag can't expose the canvas edge.
          var mxD = (drag.pan.s - 1) * cwD / 2, myD = (drag.pan.s - 1) * chD / 2;
          nx = Math.max(-mxD, Math.min(mxD, nx));
          ny = Math.max(-myD, Math.min(myD, ny));
        }
        drag.pan.cx = nx; drag.pan.cy = ny;
        drag.pan.el.style.transform = 'translate(' + nx.toFixed(1) + 'px, ' + ny.toFixed(1) + 'px) scale(' + drag.pan.s + ')';
        return;
      }
      var w = Math.abs(e.clientX - drag.x0), h = Math.abs(e.clientY - drag.y0);
      if (drag.bub) {
        if (!drag.moved && w + h < 6) return;
        if (!drag.moved) { rvPopClose(); try { drag.bub.style.right = 'auto'; drag.bub.style.bottom = 'auto'; } catch (e2) {} }
        drag.moved = true;
        e.preventDefault();
        hi.style.display = 'none';
        drag.bub.style.left = (drag.bubLeft + (e.clientX - drag.x0)) + 'px';
        drag.bub.style.top = (drag.bubTop + (e.clientY - drag.y0)) + 'px';
        return;
      }
      if (!drag.moved && w + h < 10) return;
      if (!drag.moved) rvPopClose(); // marquee takes over; don't stack popovers
      drag.moved = true;
      e.preventDefault();
      hi.style.display = 'none';
      var mq = marqueeEl();
      mq.style.display = 'block';
      mq.style.left = Math.min(drag.x0, e.clientX) + 'px';
      mq.style.top = Math.min(drag.y0, e.clientY) + 'px';
      mq.style.width = w + 'px';
      mq.style.height = h + 'px';
    }
    function onUp(e) {
      if (!drag) return;
      var d = drag; drag = null;
      if (d.pan) {
        studio.panMode = false;
        studio.panInside = null;
        try { doc.body.style.cursor = 'crosshair'; } catch (eU) {}
        if (!d.moved) {
          // A click without a drag places nothing -- the gesture IS the drag.
          try { d.pan.el.style.transform = d.pan.o; } catch (eU2) {}
          studioStatus('Pan needs a DRAG — click Pan again, then grab the picture and pull it.', 'warn');
          return;
        }
        studio._justDragged = +new Date();
        var sceneU = currentSceneEntry();
        var siU = state.currentSceneIndex;
        if (!sceneU) { try { d.pan.el.style.transform = d.pan.o; } catch (eU3) {} return; }
        var cwU = parseInt(els.previewIframe.width, 10) || 1920;
        var chU = parseInt(els.previewIframe.height, 10) || 1080;
        // Final framing -> focal point: rig x = (0.5 - fx) * W * s, where W
        // is the rig's own box (the canvas for scene pans, the frame's clip
        // box for inside pans -- focal is stored as canvas % either way).
        var fxU, fyU;
        if (d.pan.inside && d.pan.box) {
          var bWU = d.pan.box.width || cwU, bHU = d.pan.box.height || chU;
          fxU = Math.round(((d.pan.box.left + (0.5 - (d.pan.cx || 0) / (bWU * d.pan.s)) * bWU) / cwU) * 100);
          fyU = Math.round(((d.pan.box.top + (0.5 - (d.pan.cy || 0) / (bHU * d.pan.s)) * bHU) / chU) * 100);
        } else {
          fxU = Math.round((0.5 - (d.pan.cx || 0) / (cwU * d.pan.s)) * 100);
          fyU = Math.round((0.5 - (d.pan.cy || 0) / (chU * d.pan.s)) * 100);
        }
        var sdU = sceneU.duration_seconds || 5;
        var atU = Math.round(Math.max(0, Math.min(sdU - 0.2, (state.masterTime || 0) - sceneStartFor(siU))) * 10) / 10;
        if (d.pan.afterZoom) {
          // Riding a zoom grabbed during its ramp: start the pan once the
          // zoom settles so the two run parallel instead of fighting.
          var zU = d.pan.afterZoom;
          var setU = (zU.at || 0) + (zU.duration != null ? Number(zU.duration) : 1) + 0.1;
          atU = Math.round(Math.max(atU, Math.min(sdU - 0.2, setU)) * 10) / 10;
        }
        // No scale on the saved move -- a pan is pure translation at the
        // camera's zoom when it fires; scale is never written.
        var mvU = { at: atU, type: 'pan', x: Math.max(0, Math.min(100, fxU)), y: Math.max(0, Math.min(100, fyU)), duration: 0.9, hold: 1.5, 'return': true };
        if (d.pan.inside) mvU.target = d.pan.inside.target;
        var mvsU = (sceneU.camera_moves || []).slice();
        mvsU.push(mvU);
        studio.panInside = null;
        saveCameraMovesForScene(siU, mvsU);
        studioStatus((d.pan.inside ? '⊕ Pan inside added at ' : '↔ Pan added at ') + atU.toFixed(1) + 's — it slides at the camera’s zoom at that moment. Click its block to retime.', 'ok');
        return;
      }
      if (!d.moved) return; // plain click: onClick handles selection
      studio._justDragged = +new Date();
      if (d.bub) {
        bubbleCommitMove(d.bub.getAttribute('data-cid') || '',
          d.bubLeft + (e.clientX - d.x0), d.bubTop + (e.clientY - d.y0));
        return;
      }
      var w = Math.abs(e.clientX - d.x0), h = Math.abs(e.clientY - d.y0);
      if (w < 24 || h < 24) { studio.dragCancel(); return; } // too small to mean a zoom
      zoomConfirmOpen(doc, { left: Math.min(d.x0, e.clientX), top: Math.min(d.y0, e.clientY), width: w, height: h });
    }
    function onDragStart(e) { e.preventDefault(); }
    // Esc must work while focus sits inside the iframe (it usually does after
    // clicking the scene) -- the parent document's keydown never fires then.
    function onKey(e) {
      if (e.key === 'Escape') {
        studio.dragCancel();
        camPopClose();
        studioClearSel();
      }
    }
    function onClick(e) {
      // Swallow the click that follows a drag-release.
      if (studio._justDragged && (+new Date() - studio._justDragged) < 400) {
        e.preventDefault(); e.stopPropagation();
        return;
      }
      var el = studioHitTest(doc, e.clientX, e.clientY);
      if (!el) {
        // Nothing under the pointer: select the SCENE itself.
        var sid = studioCurrentSceneId();
        if (sid) el = doc.querySelector('.mp-scene[data-scene-id="' + sid + '"]');
      }
      if (!el) return;
      e.preventDefault(); e.stopPropagation();
      studioSelect(el, doc);
    }
    function onCtx(e) {
      var el = studioHitTest(doc, e.clientX, e.clientY);
      if (!el) return;
      e.preventDefault();
      studioSelect(el, doc);
      var ifr = els.previewIframe, rect = ifr.getBoundingClientRect();
      var sxr = rect.width / (ifr.width || 1920), syr = rect.height / (ifr.height || 1080);
      studioShowCtx(rect.left + e.clientX * sxr, rect.top + e.clientY * syr);
    }
    doc.addEventListener('mousemove', onMove, true);
    doc.addEventListener('mouseleave', onLeave, true);
    doc.addEventListener('click', onClick, true);
    doc.addEventListener('contextmenu', onCtx, true);
    doc.addEventListener('mousedown', onDown, true);
    doc.addEventListener('mousemove', onDragMove, true);
    doc.addEventListener('mouseup', onUp, true);
    doc.addEventListener('dragstart', onDragStart, true);
    doc.addEventListener('keydown', onKey, true);
    doc.__studioHandlers = { move: onMove, leave: onLeave, click: onClick, ctx: onCtx, down: onDown, dragmove: onDragMove, up: onUp, dragstart: onDragStart, key: onKey };
  }

  // Deselect: clears the canvas selection highlight + popover. Wired to
  // Escape (inside the canvas and in Studio) and to clicks on the player
  // surround outside the canvas.
  function studioClearSel() {
    studio.sel = null;
    studio.pendingInside = null;
    studio.panInside = null;
    if (studio.selBox) studio.selBox.style.display = 'none';
    if (studio.selLabel) studio.selLabel.textContent = '';
    rvPopClose();
  }

  (function wireDeselect() {
    window.addEventListener('keydown', function(e) {
      if (e.key !== 'Escape') return;
      var t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      studioClearSel();
    });
    var pc = document.getElementById('preview-container');
    if (pc) pc.addEventListener('click', function(e) {
      // Only clicks on the surround itself -- the canvas (iframe) handles
      // its own clicks, and popover clicks must not self-dismiss.
      if (e.target === pc || e.target.id === 'preview-wrapper') studioClearSel();
    });
  })();

  function studioSelect(el, doc) {
    studio.pendingInside = null; // new selection = new intent
    studio.panInside = null;
    studio.sel = studioContextOf(el, doc);
    var isScene = !!(el.getAttribute && el.getAttribute('data-scene-id') != null);
    studio.sel._isScene = isScene;
    var label, txt = '';
    if (isScene) {
      var sIdx = state.currentSceneIndex;
      var sEnt = currentSceneEntry();
      label = 'Scene ' + (sIdx >= 0 ? (sIdx + 1) : '');
      if (sEnt && sEnt.label) txt = ' \\u2014 "' + escHtml(String(sEnt.label).slice(0, 40)) + '"';
    } else {
      label = studio.sel.compType || studio.sel.tagName || 'element';
      txt = studio.sel.text ? ' \\u2014 "' + escHtml(studio.sel.text.slice(0, 40)) + '"' : '';
    }
    studio.sel._label = label;
    studio.sel._fullBleed = false;
    if (studio.selLabel) studio.selLabel.textContent = label + (!isScene && studio.sel.text ? ' \\u2014 ' + studio.sel.text.slice(0, 32) : '');
    // A near-full-canvas element (a full-bleed background wrapper) almost
    // always means "the scene" to the person clicking -- default the scope
    // accordingly; the toggle is still there to narrow it back.
    var fullBleed = false;
    if (!isScene && studio.sel._el) {
      try {
        var r0 = studio.sel._el.getBoundingClientRect();
        var cw0 = parseInt(els.previewIframe.width, 10) || 1920;
        var ch0 = parseInt(els.previewIframe.height, 10) || 1080;
        fullBleed = (r0.width * r0.height) >= 0.95 * cw0 * ch0;
      } catch (e) {}
    }
    studio.sel._fullBleed = fullBleed;
    studioSetScope(isScene || fullBleed ? 'scene' : 'element');
    studioPositionSel();
    rvPopShow();
  }

  // Speaker-bubble placement: corner presets + S/M/L sizes as canvas
  // percentages (16:9 box on the 16:9 canvas -> h% == w%). Keeps a bottom
  // margin so the bubble never sits on the caption band.
  function bubblePlace(compId, corner, size) {
    var p = state.currentProject;
    var scene = p && p.scenes && p.scenes[state.currentSceneIndex];
    if (!p || !scene) return;
    var comp = null;
    (scene.components || []).forEach(function(c) { if (c.id === compId) comp = c; });
    if (!comp) return;
    var pos = comp.position || { x: '74%', y: '58%', width: '23%', height: '30%' };
    var w = parseFloat(pos.width) || 23;
    if (size) w = size === 'S' ? 15 : size === 'L' ? 30 : 22;
    // A circle bubble needs a square box in PIXELS: on the 16:9 canvas
    // that's h% = w% * 16/9. Other shapes keep the 16:9-ish box (h% == w%).
    var circ = comp.data && comp.data.shape === 'circle';
    var h = circ ? Math.round(w * (16 / 9) * 10) / 10 : w;
    var x = parseFloat(pos.x) || 74;
    var y = parseFloat(pos.y) || 58;
    if (corner) {
      x = (corner === 'tl' || corner === 'bl') ? 3 : 97 - w;
      y = (corner === 'tl' || corner === 'tr') ? 5 : 88 - h;
    } else {
      // Size-only change: keep the current corner's anchor edges.
      x = x > 50 ? 97 - w : 3;
      y = y > 40 ? 88 - h : 5;
    }
    comp.position = { x: x + '%', y: y + '%', width: w + '%', height: h + '%' };
    studioStatus('Placing bubble…', '');
    var patchPath = '/projects/' + state.tenantId + '/' + p.project_id + '/scenes/' + scene.id + '/components/' + comp.id;
    api('PATCH', patchPath, { position: comp.position }).then(function() {
      studioStatus('Bubble placed ✓ reloading preview…', 'ok');
      startCompositePreview(p, { time: state.masterTime, sceneIndex: state.currentSceneIndex });
    }).catch(function(e) {
      studioStatus('Bubble placement failed: ' + e.message, 'err');
    });
  }

  // Bubble shape: rect / rounded / circle. Writes component data through the
  // PATCH route; circle also squares the position box (see bubblePlace).
  function bubbleShape(compId, shape) {
    var p = state.currentProject;
    var scene = p && p.scenes && p.scenes[state.currentSceneIndex];
    if (!p || !scene) return;
    var comp = null;
    (scene.components || []).forEach(function(c) { if (c.id === compId) comp = c; });
    if (!comp) return;
    var pos = comp.position || { x: '74%', y: '58%', width: '23%', height: '30%' };
    var w = parseFloat(pos.width) || 23;
    var h = shape === 'circle' ? Math.round(w * (16 / 9) * 10) / 10 : w;
    var x = Math.max(0, Math.min(100 - w, parseFloat(pos.x) || 74));
    var y = Math.max(0, Math.min(88 - h, parseFloat(pos.y) || 58));
    comp.position = { x: x + '%', y: y + '%', width: w + '%', height: h + '%' };
    var data = shape === 'circle' ? { shape: 'circle' }
      : shape === 'rect' ? { shape: null, corner_radius: 0 }
      : { shape: null, corner_radius: 18 };
    comp.data = Object.assign({}, comp.data || {}, data);
    studioStatus('Reshaping bubble…', '');
    var patchPath = '/projects/' + state.tenantId + '/' + p.project_id + '/scenes/' + scene.id + '/components/' + comp.id;
    api('PATCH', patchPath, { data: data, position: comp.position }).then(function() {
      studioStatus('Bubble reshaped ✓ reloading preview…', 'ok');
      startCompositePreview(p, { time: state.masterTime, sceneIndex: state.currentSceneIndex });
    }).catch(function(e) {
      studioStatus('Bubble reshape failed: ' + e.message, 'err');
    });
  }

  // Commit a drag-placed bubble: wrapper px (canvas coordinates) -> position
  // percentages. No preview reload -- the wrapper is already where it landed.
  function bubbleCommitMove(cid, leftPx, topPx) {
    var p = state.currentProject;
    if (!p) return;
    var m = cid.match(/^(?:(.*)__)?((?:camera|booth)_pip)$/);
    var sceneId = m && m[1], compId = m ? m[2] : cid;
    var scene = null;
    (p.scenes || []).forEach(function(s) { if (s.id === sceneId) scene = s; });
    if (!scene) scene = p.scenes && p.scenes[state.currentSceneIndex];
    if (!scene) return;
    var comp = null;
    (scene.components || []).forEach(function(c) { if (c.id === compId) comp = c; });
    if (!comp) return;
    var cw = parseInt(els.previewIframe.width, 10) || 1920;
    var ch = parseInt(els.previewIframe.height, 10) || 1080;
    var pos = comp.position || { width: '23%', height: '30%' };
    var w = parseFloat(pos.width) || 23, h = parseFloat(pos.height) || 30;
    var x = Math.max(0, Math.min(100 - w, (leftPx / cw) * 100));
    var y = Math.max(0, Math.min(100 - h, (topPx / ch) * 100));
    comp.position = { x: Math.round(x * 10) / 10 + '%', y: Math.round(y * 10) / 10 + '%', width: w + '%', height: h + '%' };
    studioStatus('Placing bubble…', '');
    var patchPath = '/projects/' + state.tenantId + '/' + p.project_id + '/scenes/' + scene.id + '/components/' + compId;
    api('PATCH', patchPath, { position: comp.position }).then(function() {
      studioStatus('Bubble moved ✓', 'ok');
    }).catch(function(e) {
      studioStatus('Bubble move failed: ' + e.message, 'err');
    });
  }

  // ── Floating revise popover: opens next to the clicked element so surgical
  // revisions happen where you're looking, not in the bottom panel. ──
  function rvPopClose() {
    var pop = document.getElementById('rv-pop');
    if (pop) pop.style.display = 'none';
  }

  // Rebuilt on every show: the contents are contextual (element vs scene vs
  // media). No scope toggle -- what you clicked IS the scope: an element
  // revises that element, the scene (or a full-bleed wrapper) revises the
  // whole scene.
  // ── THE SLOT IS THE NEED (SPEC-briefs.md, the sources) ──
  // In a built scene, the thing you click is often a need's slot: the
  // screen slate, the b-roll ground, a drawn object, a provided screen,
  // the take under everything. Clicking it offers the same need card the
  // board has -- the scene's storyboard dialog, scrolled to that row.
  var NP_KIND = { camera_video: 'camera take', screenshot: 'screenshot', screen_recording: 'screen recording', stock_footage: 'b-roll', mockup: 'product mock', illustration: 'illustration' };
  function needForSelection(project, sel) {
    if (!project || !sel || !project.storyboard) return null;
    var si = (project.scenes || []).findIndex(function(x) { return x.id === sel.sceneId; });
    if (si < 0) return null;
    var sb = (project.storyboard.scenes || [])[si]; if (!sb) return null;
    var needs = sb.assets || []; if (!needs.length) return null;
    var built = project.scenes[si];
    var comp = null;
    if (!sel._isScene && sel.compId) (built.components || []).forEach(function(c) { if (c.id === sel.compId) comp = c; });
    var found = -1;
    if (comp) {
      var d = comp.data || {};
      if (comp.type === 'asset-placeholder' && d.need) found = needs.findIndex(function(a) { return a && a.description === d.need; });
      if (found < 0 && (comp.type === 'image' || comp.type === 'video') && d.src) found = needs.findIndex(function(a) { return a && a.path && a.path === d.src; });
      if (found < 0 && comp.type === 'video' && d.src) found = needs.findIndex(function(a) { return a && a.type === 'camera_video' && a.path && a.path.split('/').pop() === String(d.src).split('/').pop(); });
      if (found < 0 && /^(quotient-|claude-|slack-|linkedin-|x-post|email-compose|chat-simulator|ui-terminal-agent|browser-|app-|ui-|device-showcase|metric-dashboard|gmail-|calendar-view|code-editor|kanban-board)/.test(comp.type)) {
        found = needs.findIndex(function(a) { return a && (a.type === 'screen_recording' || a.type === 'screenshot' || a.type === 'mockup'); });
      }
    }
    // The scene itself (or a full-bleed ground) on a film a person carries: the take.
    if (found < 0 && (sel._isScene || sel._fullBleed || !comp)) {
      found = needs.findIndex(function(a) { return a && a.type === 'camera_video'; });
      if (found < 0 && (sel._isScene || sel._fullBleed)) found = needs.findIndex(function(a) { return a && a.type === 'stock_footage'; });
    }
    if (found < 0) return null;
    return { si: si, ai: found, need: needs[found] };
  }
  // A video on the media lane, by its file: the board's need it fills.
  // THE OPEN SLOTS of a built film: every need still waiting, with the scene
  // it belongs to. Camera takes go to the speaker lane, the rest to the
  // media lane.
  // A slated need (a screen, a live-action clip) the built scene covered:
  // its slate is gone from the cast -- replaced by a mock or removed -- so
  // nothing is waiting on it (core/asset-needs.ts needCoveredByCast).
  function needCoveredByCast(scene, need) {
    if (!scene || !need) return false;
    var slated = need.type === 'screen_recording' || need.type === 'screenshot' || (need.type === 'camera_video' && need.use === 'clip');
    if (!slated) return false;
    return !(scene.components || []).some(function(c) { return c && c.type === 'asset-placeholder' && c.data && c.data.need === need.description; });
  }
  function openNeedsOf(project) {
    var out = [];
    if (!project || !project.scenes || !project.storyboard) return out;
    (project.storyboard.scenes || []).forEach(function(sb, si) {
      if (!project.scenes[si]) return;
      (sb.assets || []).forEach(function(a, ai) {
        if (needCoveredByCast(project.scenes[si], a)) return;
        if (a && a.status === 'needed' && !a.path && a.priority !== 'nice_to_have') out.push({ si: si, ai: ai, need: a });
      });
    });
    return out;
  }
  function needWindow(need, dur) {
    var at = typeof need.at === 'number' ? need.at : null, until = typeof need.until === 'number' ? need.until : null;
    var isMedia = need.type === 'stock_footage' || need.type === 'screen_recording' || need.type === 'screenshot' || need.type === 'camera_video';
    if (at === null) at = isMedia ? 0 : dur * 0.3;
    if (until === null || until <= at) until = isMedia ? dur : dur * 0.8;
    return { from: Math.max(0, Math.min(dur, at)), to: Math.max(0, Math.min(dur, until)) };
  }
  // A video on the media lane, by its file: the built scene's component that
  // plays it, addressed by id or, cast without one, by index ("idx:<n>").
  function compForVideoSrc(scene, src) {
    var base = String(src || '').split('?')[0].split('/').pop();
    if (!scene || !base) return null;
    var comps = scene.components || [];
    for (var i = 0; i < comps.length; i++) {
      var c = comps[i];
      if (c && c.type === 'video' && c.data && String(c.data.src || '').split('?')[0].split('/').pop() === base) return { comp: c, key: c.id || ('idx:' + i) };
    }
    return null;
  }
  function needForVideoSrc(project, si, src) {
    if (!project || !project.storyboard || !src) return null;
    var base = String(src).split('?')[0].split('/').pop();
    var sb = (project.storyboard.scenes || [])[si]; if (!sb || !base) return null;
    var ai = (sb.assets || []).findIndex(function(a) { return a && a.path && String(a.path).split('?')[0].split('/').pop() === base; });
    return ai >= 0 ? { si: si, ai: ai, need: sb.assets[ai] } : null;
  }
  // The need's sources, inline wherever its slot is clicked (Marc: "why not
  // just replace directly from the popover?"): the same buttons the card
  // has, the find/draw panel opening right under them. Bind with
  // bindSceneNeeds(project, root) after the html is in the document.
  function needSourcesHtml(project, si, ai) {
    var sb = ((project.storyboard || {}).scenes || [])[si]; var a = sb && (sb.assets || [])[ai];
    if (!a) return '';
    var have = a.status === 'provided' && a.path;
    var acts = have ? '<button class="np-btn np-view" data-np-src="view" data-np-scene="' + si + '" data-np-asset="' + ai + '">View</button>' : '';
    (NP_SOURCES[a.type] || ['upload']).forEach(function(src) {
      if (src === 'upload') acts += '<button class="np-btn" data-np-scene="' + si + '" data-np-asset="' + ai + '" data-np-type="' + escAttr(a.type) + '">' + (have ? 'Replace' : 'Upload') + '</button>';
      else acts += '<button class="np-btn" data-np-src="' + src + '" data-np-scene="' + si + '" data-np-asset="' + ai + '">' + (have && src === 'find' ? 'Find another' : (have && src === 'draw' ? 'Redraw' : (have && src === 'booth' ? 'Re-record here' : NP_SOURCE_LABELS[src]))) + '</button>';
    });
    return '<div class="np-row" style="border-top:0;padding:4px 0 6px;"><div class="np-what">The <b>' + escHtml(NP_KIND[a.type] || a.type) + '</b> the board asked for' + (a.description && a.type !== 'camera_video' ? ' — “' + escHtml(String(a.description).slice(0, 70)) + '”' : '') +
      '<small>' + (have ? '<b class="ok">provided</b>' : '<b>needed</b>') + ' · a pick lands in the scene right away</small></div>' +
      '<div class="np-act">' + acts + '</div><div class="np-panel" data-np-panel="' + si + '-' + ai + '" style="display:none"></div></div>';
  }
  // The compact line a popover carries: what the slot is, one button that
  // opens the picker in the dialog (the grid needs room the popover lacks --
  // Marc: "you can see how the search button drops below the line").
  function needSlotLineHtml(project, si, ai, btnId) {
    var sb = ((project.storyboard || {}).scenes || [])[si]; var a = sb && (sb.assets || [])[ai];
    if (!a) return '';
    var have = a.status === 'provided' && a.path, kind = NP_KIND[a.type] || a.type;
    return '<div class="sp-row" style="align-items:center;gap:8px;"><span class="sp-status" style="flex:1;margin:0;">The <b>' + escHtml(kind) + '</b> the board asked for · ' + (have ? 'provided' : 'still needed') + '</span>' +
      '<button class="rv-go secondary" id="' + btnId + '" data-si="' + si + '" data-ai="' + ai + '" style="flex:0 0 auto;">' + (have ? 'Replace ' : 'Provide ') + escHtml(kind) + '…</button></div>';
  }
  // THE PICKER: the need's sources in the dialog, the make-it panel already
  // open (find for b-roll, draw for a drawing), Upload beside it. A pick
  // lands in the scene at once and the dialog closes.
  // ── WHO PERFORMS THIS SCENE (SPEC-cast-scenes.md): the take's other two
  // sources, beside Record / phone / room / upload -- in the take dialog and
  // on the storyboard's need row, one panel for both (Marc, Oct 5: "it should
  // be both in take and storyboard"). RECAST performs the scene's recording
  // as a cast member; GENERATE has one perform the scene with no recording
  // (Seedance in a location, or a HeyGen look in its own setting). Every
  // choice here is written into the scene's plan, so the board reads the same.
  var pf = { data: null, loading: null, draft: {}, open: [], timer: null, audio: null, making: {}, stageAt: {} };
  var PF_ENGINES = { recast: [['higgsfield', 'Genjutsu', 'one-to-one: your gestures, the actor’s face'], ['kling', 'Kling', 'one-to-one'], ['heygen', 'HeyGen', 'hears your voice, draws its own movement'], ['runway', 'Runway', 'one-to-one, a glossier look']],
    generate: [['seedance', 'Seedance', 'any shot, in a location you pick'], ['heygen', 'HeyGen', 'a HeyGen look speaks the line in its own setting']] };
  var PF_STAGE = { frame: 'drawing the first frame', voice: 'voicing the line', draft: 'Seedance is making the draft', final: 'Seedance is making the 1080p final', heygen: 'HeyGen is performing it', attach: 'putting it on the scene' };
  function pfT() { return encodeURIComponent(state.tenantId); }
  function pfP(project) { return encodeURIComponent(project.project_id); }
  function pfLoad(project, force) {
    if (pf.data && !force && pf.data.pid === project.project_id) return Promise.resolve(pf.data);
    if (pf.loading && !force) return pf.loading;
    pf.loading = Promise.all([
      api('/cast/' + pfT()),
      api('/locations/' + pfT()).catch(function() { return { locations: [] }; }),
      api('/scene-performance/' + pfT() + '/' + pfP(project)),
      api('/recast/' + pfT() + '/' + pfP(project)).catch(function() { return {}; }),
    ]).then(function(r) {
      pf.loading = null;
      pf.data = { pid: project.project_id, cast: r[0].cast || [], performers: r[0].performers || [], locations: r[1].locations || [], stock: r[1].stock || [], scenes: r[2].scenes || [], recast: r[3].recast || null };
      return pf.data;
    }, function(e) { pf.loading = null; throw e; });
    return pf.loading;
  }
  function pfActor(id) { return ((pf.data && pf.data.cast) || []).filter(function(a) { return a.id === id; })[0] || null; }
  function pfOpt(v, label, cur, dis) { return '<option value="' + escAttr(v) + '"' + (v === cur ? ' selected' : '') + (dis ? ' disabled' : '') + '>' + escHtml(label) + '</option>'; }
  // What a Seedance draft of the scene costs: the voice's length (heard),
  // else the scene's; 4 s at least, whole seconds, $0.134/s at 480p.
  function pfCost(project, si, perS) {
    var s = pf.data.scenes[si] || {}, vp = (s.performance || {}).voice_preview;
    var secs = vp && vp.seconds ? vp.seconds : Number(((project.scenes || [])[si] || {}).duration_seconds) || 5;
    return '$' + (Math.max(4, Math.ceil(secs + 0.3)) * perS).toFixed(2);
  }
  // The scene's take state in words, for the panel's head.
  function pfStateLine(s) {
    var st = s.state === 'ready' ? '<b class="ok">&#10003; ready</b>' : s.state === 'stale' ? '<b class="warn">stale</b>' : 'to make';
    return '<div class="pf-head"><b>' + escHtml(s.plan_line || '') + '</b> &#183; ' + st + (s.why && s.state === 'stale' ? ' <small>' + escHtml(s.why) + '</small>' : '') + '</div>';
  }
  // What makes the take follows from who: a HeyGen look is performed by
  // HeyGen (the look is the setting); anyone else by Seedance, anywhere.
  function pfGenEngine(a) { return a && a.heygen_look_id ? 'heygen' : 'seedance'; }
  function pfRecastEngines(a) { return a && a.heygen_look_id ? PF_ENGINES.recast.filter(function(e) { return e[0] === 'heygen'; }) : PF_ENGINES.recast; }
  function rcLeft(sec) { if (sec == null) return ''; if (sec < 20) return 'any moment'; return '~' + (sec < 90 ? Math.round(sec / 10) * 10 + ' s' : Math.round(sec / 60) + ' min') + ' left'; }
  // The vendor's status word, said plainly.
  function rcVendorWord(v) {
    var st = String(v.status || '').toLowerCase();
    var word = /queue|pending|waiting|submitted/.test(st) ? 'queued' : /progress|processing|running|rendering|generating/.test(st) ? 'working'
      : /complete|succeed|success|ready/.test(st) ? 'finished' : /fail|error|cancel/.test(st) ? 'failed' : (v.status || 'waiting');
    var extra = [];
    if (typeof v.queue === 'number') extra.push('#' + (v.queue + 1) + ' in line');
    if (typeof v.progress === 'number') extra.push(Math.round(v.progress * 100) + '%');
    return word + (extra.length ? ' (' + extra.join(', ') + ')' : '');
  }
  // ── The progress screen: each step, a percentage, what the vendor says. ──
  var PF_EXPECT = { draft: 150, final: 200, heygen: 180, frame: 25, voice: 8, attach: 10 };
  function pfSteps(perf, making) {
    var what = (making && making.what) || (perf.stage === 'final' ? 'final' : perf.stage === 'heygen' ? 'heygen' : 'draft');
    if (what === 'heygen') return [['voice', 'Voicing the line'], ['heygen', 'HeyGen performs it'], ['attach', 'Putting it on the scene']];
    if (what === 'final' && perf.draft && perf.draft.draft_id) return [['final', 'Seedance renders the 1080p final'], ['attach', 'Putting it on the scene']];
    var made = [['voice', 'Voicing the line'], [what === 'final' ? 'final' : 'draft', what === 'final' ? 'Seedance makes the 1080p take' : 'Seedance makes the 480p draft'], ['attach', 'Putting it on the scene']];
    return pfReal(pfActor(perf.actor)) ? made : [['frame', 'Drawing the first frame']].concat(made);
  }
  function pfClock(sec) { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + ('0' + (sec % 60)).slice(-2); }
  function pfStatusHtml(project, si, s, perf) {
    var making = pf.making[si] || {};
    var steps = pfSteps(perf, making);
    var stage = perf.stage || steps[0][0];
    // When each stage began (seen here), for its share of the bar.
    var seen = pf.stageAt[si];
    if (!seen || seen.stage !== stage) seen = pf.stageAt[si] = { stage: stage, at: Date.now() };
    var cur = Math.max(0, steps.map(function(x) { return x[0]; }).indexOf(stage));
    // The first frame is drawn only when the scene has none: a skipped step counts as done.
    var weights = steps.map(function(x) { return x[0] === 'draft' || x[0] === 'final' || x[0] === 'heygen' ? 75 : 25 / (steps.length - 1); });
    var total = weights.reduce(function(a, b) { return a + b; }, 0), doneW = 0;
    for (var i = 0; i < cur; i++) doneW += weights[i];
    var inStage = Math.min(0.95, (Date.now() - seen.at) / 1000 / (PF_EXPECT[stage] || 20));
    var pct = Math.min(99, Math.round(((doneW + weights[cur] * inStage) / total) * 100));
    var started = making.at || (perf.started_at ? Date.parse(perf.started_at) : Date.now());
    var v = s.vendor || {};
    var vend = v.status ? 'Seedance: ' + rcVendorWord(v) : '';
    var h = '<div class="pf-status"><div class="pf-st-head"><b>Making scene ' + (si + 1) + '</b><span>' + pct + '% &#183; ' + pfClock((Date.now() - started) / 1000) + '</span></div>'
      + '<div class="pf-bar"><i style="width:' + pct + '%"></i></div><ol class="pf-steps">';
    steps.forEach(function(st, k) {
      var state = k < cur ? 'done' : k === cur ? 'now' : 'next';
      h += '<li class="' + state + '"><span class="pf-dot">' + (state === 'done' ? '&#10003;' : state === 'now' ? '<i></i>' : '') + '</span>' + st[1]
        + (state === 'now' && (st[0] === 'draft' || st[0] === 'final' || st[0] === 'heygen') ? '<small>' + (vend ? escHtml(vend) + ' &#183; ' : '') + 'usually ' + Math.round((PF_EXPECT[st[0]] || 60) / 60) + '-' + Math.round((PF_EXPECT[st[0]] || 60) / 60 + 2) + ' min</small>' : '') + '</li>';
    });
    h += '</ol><div class="np-hint">You can close this: it keeps going, and the take lands on the scene by itself.</div></div>';
    return h;
  }
  function pfDoneHtml(project, si, s, perf) {
    var url = perf.final ? perf.final.url : perf.draft ? perf.draft.url : '';
    var isFinal = !!perf.final && (!perf.draft || String(perf.final.made_at) >= String(perf.draft.made_at));
    var h = '<div class="pf-status"><div class="pf-st-head"><b>&#10003; Scene ' + (si + 1) + ' is made</b><span>' + (isFinal ? (perf.made_with && perf.made_with.engine === 'heygen' ? 'HeyGen take' : '1080p final') : '480p draft') + '</span></div>'
      + (url ? '<video class="pf-video" controls playsinline src="' + escAttr(withToken(url)) + '"></video>' : '')
      + '<div class="pf-acts">';
    if (!isFinal && perf.draft && perf.draft.draft_id) h += '<button class="np-btn primary" data-pf-go="final">Make the 1080p final &#183; ' + pfCost(project, si, 0.30) + '</button>';
    h += '<button class="np-btn" data-pf-go="back">Back to the scene</button></div><div class="np-hint">It is already this scene’s take: play the film to see it in place.</div></div>';
    return h;
  }
  function pfFailHtml(si, perf) {
    return '<div class="pf-status"><div class="pf-st-head"><b>Scene ' + (si + 1) + ' did not finish</b></div><div class="np-note">' + escHtml(perf.error || 'Something went wrong.') + '</div>'
      + '<div class="pf-acts">' + (perf.pitch_check ? '<button class="np-btn primary" data-pf-go="force">Make it anyway</button>' : '') + '<button class="np-btn" data-pf-go="back">Back to the scene</button></div></div>';
  }
  // ── THE VOICE PICKER: who the actor speaks as. Your voices read the line at
  // once; Voice Library voices play a free sample and are added to the
  // ElevenLabs account only when chosen. Changing the voice marks scenes made
  // in the old one stale.
  function pfVoiceName(id) {
    var v = ((pf.voices && pf.voices.elevenlabs) || []).filter(function(x) { return x.id === id; })[0];
    return v ? String(v.name).split(' - ')[0] : id ? 'a voice' : 'no voice';
  }
  function pfVoiceRow(v, a, lib) {
    var meta = [v.gender, v.age, v.accent, v.use_case].filter(Boolean).join(' \u00b7 ');
    var cur = a && a.voice_id === v.id;
    return '<div class="pf-voice' + (cur ? ' cur' : '') + '"><div class="pf-vname"><b>' + escHtml(String(v.name).split(' - ')[0]) + '</b>' + (String(v.name).indexOf(' - ') > 0 ? ' <small>' + escHtml(String(v.name).split(' - ').slice(1).join(' - ')) + '</small>' : '')
      + (meta ? '<small class="pf-vmeta">' + escHtml(meta) + '</small>' : '') + '</div><div class="pf-acts">'
      + (v.preview ? '<button class="np-btn" data-pf-vplay="' + escAttr(v.preview) + '" title="Its own sample">&#9654;</button>' : '')
      + (lib ? '<button class="np-btn" data-pf-vadd="' + escAttr(v.owner + '|' + v.id + '|' + v.name) + '">Add &amp; use for ' + escHtml(a ? a.name : 'them') + '</button>'
        : '<button class="np-btn" data-pf-vhear="' + escAttr(v.id) + '">Hear this line</button>'
          + (cur ? '<small>&#10003; ' + escHtml(a ? a.name : '') + '\u2019s voice</small>' : '<button class="np-btn" data-pf-vuse="' + escAttr(v.id + '|' + v.name) + '">Use for ' + escHtml(a ? a.name : 'them') + '</button>'))
      + '</div></div>';
  }
  function pfVoicePickerHtml(si, a) {
    var dr = pf.draft[si] || {}, tab = dr.vtab || 'mine';
    var h = '<div class="pf-vpick"><div class="np-tabs"><button class="np-btn' + (tab === 'mine' ? ' active' : '') + '" data-pf-vtab="mine">Your voices</button><button class="np-btn' + (tab === 'lib' ? ' active' : '') + '" data-pf-vtab="lib">Voice Library</button></div>';
    if (tab === 'mine') {
      if (!pf.voices) return h + '<div class="np-hint">Loading the voices&#8230;</div></div>';
      var list = (pf.voices.elevenlabs || []).slice().sort(function(x, y) { var g = function(v) { return v.category === 'premade' ? 1 : 0; }; return g(x) - g(y) || ((x.gender === 'female') === (y.gender === 'female') ? 0 : x.gender === 'female' ? -1 : 1); });
      h += '<div class="np-hint">On your ElevenLabs account. <b>Hear this line</b> reads ' + escHtml(a ? a.name : 'the actor') + '\u2019s line for this scene in that voice (cents).</div>' + list.map(function(v) { return pfVoiceRow(v, a, false); }).join('');
    } else {
      var res = pf.lib;
      h += '<div class="pf-acts"><input data-pf="vq" class="np-search" placeholder="Search: calm, creator, British\u2026" value="' + escAttr(dr.vq || '') + '" style="flex:1;min-width:140px">'
        + '<select data-pf="vgender">' + pfOpt('female', 'Female', dr.vgender || 'female') + pfOpt('male', 'Male', dr.vgender || 'female') + pfOpt('', 'Any', dr.vgender || 'female') + '</select>'
        + '<select data-pf="vuse">' + [['conversational', 'Conversational'], ['social_media', 'Social media'], ['advertisement', 'Ads'], ['narrative_story', 'Narration'], ['', 'Any use']].map(function(o) { return pfOpt(o[0], o[1], dr.vuse != null ? dr.vuse : 'conversational'); }).join('') + '</select>'
        + '<button class="np-btn" data-pf-go="vsearch">Search</button></div>'
        + '<div class="np-hint">ElevenLabs\u2019 community voices. &#9654; plays their sample (free); <b>Add</b> puts the voice on your ElevenLabs account so it can read lines.</div>';
      if (!res) h += '<div class="np-hint">Searching&#8230;</div>';
      else if (!res.voices.length) h += '<div class="np-hint">Nothing found.</div>';
      else h += res.voices.map(function(v) { return pfVoiceRow(v, a, true); }).join('');
    }
    return h + '</div>';
  }
  function pfLoadVoices(project, panel, kind, si, lib) {
    var dr = pf.draft[si] = pf.draft[si] || {};
    if (!lib) {
      if (pf.voices) return;
      api('/cast/' + pfT() + '/voices').then(function(r) { pf.voices = r; pfRender(project, panel, kind, si); }).catch(function(e) { pfSay(panel, e.message || String(e), true); });
      return;
    }
    pf.lib = null; pfRender(project, panel, kind, si);
    var q = '?library=1&gender=' + encodeURIComponent(dr.vgender != null ? dr.vgender : 'female') + '&use_case=' + encodeURIComponent(dr.vuse != null ? dr.vuse : 'conversational') + (dr.vq ? '&search=' + encodeURIComponent(dr.vq) : '');
    api('/cast/' + pfT() + '/voices' + q).then(function(r) { pf.lib = r; pfRender(project, panel, kind, si); }).catch(function(e) { pf.lib = { voices: [] }; pfRender(project, panel, kind, si); pfSay(panel, e.message || String(e), true); });
  }
  function pfRender(project, panel, kind, si) {
    if (!panel || !panel.isConnected) return;
    var d = pf.data, s = d.scenes[si];
    if (!s) { panel.innerHTML = '<div class="np-hint">This scene is not on the board.</div>'; return; }
    var perf = s.performance || {}, plan = s.plan || {}, dr = pf.draft[si] = pf.draft[si] || {};
    var cast = d.cast || [];
    var ta = 'width:100%;box-sizing:border-box;resize:vertical;font:inherit;font-size:13px;line-height:1.45;padding:8px 10px;';
    var run = s.running || perf.status === 'running';
    // Making it: the progress screen, not the form.
    if (kind === 'generate' && (run || pf.making[si])) {
      if (run) { panel.innerHTML = pfStatusHtml(project, si, s, perf); return; }
      if (perf.status === 'failed') { panel.innerHTML = pfFailHtml(si, perf); return; }
      if (perf.status === 'done') { panel.innerHTML = pfDoneHtml(project, si, s, perf); return; }
    }
    if (!cast.length) {
      panel.innerHTML = pfStateLine(s) + '<div class="np-hint">No cast yet. <a href="' + escAttr(withToken('/cast?tenant=' + pfT())) + '" target="_blank">Add an actor in Cast</a>, then come back.</div>';
      return;
    }
    var actorId = dr.actor || (kind === 'generate' ? (plan.how === 'generate' && plan.actor) || perf.actor : (plan.how === 'recast' && plan.actor) || s.cast) || '';
    if (actorId && !pfActor(actorId)) actorId = '';
    var a = pfActor(actorId);
    var eng = kind === 'recast' ? pfRecastEngine(a, dr, plan) : pfGenEngine(a);
    var steps = pfWizSteps(kind, a, eng);
    var ids = steps.map(function(x) { return x[0]; });
    // Each tab keeps its own place (Recast and Generate share the scene's draft).
    var SK = kind === 'recast' ? 'rstep' : 'gstep';
    var cur = ids.indexOf(dr[SK]);
    if (cur < 0) cur = 0;
    // A step that no longer applies (another actor, another vendor): back to the
    // first step whose answer is missing, or the last.
    var reach = 0;
    while (reach < steps.length - 1 && !pfStepWhy(kind, steps[reach][0], s, perf, a, eng, dr)) reach++;
    if (cur > reach) cur = reach;
    dr[SK] = ids[cur]; dr[SK + 's'] = ids;
    var step = ids[cur];
    var h = pfStateLine(s) + '<ol class="pf-wiz">' + steps.map(function(x, k) {
      var cls = k < cur ? 'done' : k === cur ? 'now' : k <= reach ? 'open' : '';
      return '<li class="' + cls + '"' + (k <= reach && k !== cur ? ' data-pf-stepto="' + x[0] + '"' : '') + '><span>' + (k < cur ? '&#10003;' : (k + 1)) + '</span>' + x[1] + '</li>';
    }).join('') + '</ol>';
    // What is chosen so far, always in view: each step knows the ones before it.
    if (a && step !== 'who') h += pfChosen(kind, a, eng, s, perf, dr);
    h += '<div class="pf-step">' + pfStepBody(project, kind, step, si, s, perf, plan, dr, a, eng) + '</div>';
    if (step !== 'make') {
      var why = pfStepWhy(kind, step, s, perf, a, eng, dr);
      h += '<div class="pf-nav">' + (cur > 0 ? '<button class="np-btn" data-pf-step="prev">&#8592; Back</button>' : '<span></span>')
        + '<span class="pf-nav-r">' + (why ? '<small>' + escHtml(why) + '</small>' : '') + '<button class="np-btn primary" data-pf-step="next"' + (why ? ' disabled' : '') + '>Next: ' + escHtml(steps[cur + 1][1]) + ' &#8594;</button></span></div>';
    } else if (cur > 0) h += '<div class="pf-nav"><button class="np-btn" data-pf-step="prev">&#8592; Back</button><span></span></div>';
    // One size for every step (Marc: "keep the dialog the same size between
    // steps"): the step scrolls inside, Back / Next stay put at the bottom.
    var keep = panel.querySelector('.pf-step'), top = keep ? keep.scrollTop : 0, was = keep ? keep.getAttribute('data-step') : '';
    panel.innerHTML = '<div class="pf-wizbox">' + h.replace('<div class="pf-step">', '<div class="pf-step" data-step="' + step + '">') + '</div>';
    if (was === step && top) panel.querySelector('.pf-step').scrollTop = top;
  }
  // ── THE WIZARD (Marc, Oct 7: "a wizard that takes the user step wise
  // through the process ... every step is aware of the selection. Only show
  // the steps that matter for that model and action."). Who -> with (when
  // there is a choice) -> the shot (a vendor that takes one, or Seedance) ->
  // the voice -> make it. The cheap step comes before the dear one: the shot
  // is drawn and looked at (cents) before anything is sent to the vendor.
  function pfHeadUrl(a) { return withToken('/api/cast/' + pfT() + '/' + encodeURIComponent(a.id) + '/portrait'); }
  function pfKindOf(a) { return a.heygen_look_id ? 'HeyGen look' : a.fictional ? 'Generated person' : 'Photo'; }
  function pfPerformer(id) { return ((pf.data && pf.data.performers) || []).filter(function(x) { return x.id === id; })[0] || {}; }
  function pfRecastEngine(a, dr, plan) {
    var engs = pfRecastEngines(a);
    var e = dr.engine || (plan.how === 'recast' && plan.engine) || engs[0][0];
    return engs.some(function(x) { return x[0] === e; }) ? e : engs[0][0];
  }
  function pfEngLabel(kind, eng) {
    var list = kind === 'recast' ? PF_ENGINES.recast : PF_ENGINES.generate;
    return (list.filter(function(e) { return e[0] === eng; })[0] || [eng, eng])[1];
  }
  // The shot step's frames belong to the actor they were drawn for.
  function pfFrameOf(perf, a) { return perf && a && perf.actor === a.id && perf.frame ? perf.frame : ''; }
  // A REAL PERSON (SPEC-real-person.md): made from their foundation -- the
  // three clips they recorded -- so there is no first frame to draw.
  function pfReal(a) { return !!(a && a.foundation); }
  function pfFoundationDone(a) { var f = a && a.foundation; return !!(f && (f.clips || []).length >= 3 && f.ref_video); }
  function pfWizSteps(kind, a, eng) {
    var st = [['who', 'Who']];
    if (kind === 'recast') {
      if (a && pfRecastEngines(a).length > 1) st.push(['with', 'With']);
      if (pfPerformer(eng).takesShot) st.push(['shot', 'The shot']);
      if (a && a.voice_id) st.push(['voice', 'Voice']);
      st.push(['make', 'Recast']);
    } else {
      if (!a || pfGenEngine(a) === 'seedance') st.push(['shot', 'The shot']);
      st.push(['voice', 'Voice']);
      st.push(['make', 'Make it']);
    }
    return st;
  }
  // Why a step cannot move on yet ('' = it can).
  function pfStepWhy(kind, step, s, perf, a, eng, dr) {
    if (step === 'who') return !a ? 'Pick who plays the scene.' : kind !== 'recast' && pfReal(a) && !pfFoundationDone(a) ? a.name + '’s foundation is not finished: record it on the Cast page.' : '';
    if (step === 'with') return pfPerformer(eng).available ? '' : pfEngLabel(kind, eng) + ' is not set up on this server.';
    if (step === 'shot') {
      if (kind !== 'recast' && pfReal(a)) return '';
      if (perf.status === 'running' && perf.stage === 'frame') return 'Drawing the shot…';
      if (kind === 'recast' && dr.rcamera) return '';
      if (!pfFrameOf(perf, a)) return 'Draw the shot first, so you see it before ' + (kind === 'recast' ? pfEngLabel(kind, eng) : 'Seedance') + ' makes it.';
      // The picture must be of what is asked now: the same place, the same words.
      if (pfWhere(dr, s.plan || {}, perf) !== String(perf.location || '')) return 'The place was changed: draw it again to see it.';
      var words = dr[kind === 'recast' ? 'rshot' : 'shot'];
      if (words != null && words.trim() && words.trim() !== String(perf.shot || '').trim()) return 'The shot was changed: draw it again to see it.';
      return '';
    }
    if (step === 'voice') {
      if (kind === 'generate' && a && pfGenEngine(a) === 'seedance' && !a.voice_id) return a.name + ' has no voice yet: pick one.';
      return '';
    }
    return '';
  }
  // The choices so far, one line with the face: every later step shows it.
  function pfChosen(kind, a, eng, s, perf, dr) {
    var bits = ['<b>' + escHtml(a.name) + '</b>', escHtml(pfEngLabel(kind, eng))];
    var fr = pfFrameOf(perf, a);
    var pl = ((pf.data && pf.data.locations) || []).filter(function(l) { return l.id === pfWhere(dr, s.plan || {}, perf); })[0];
    if (pl && !(kind === 'recast' && dr.rcamera)) bits.push(escHtml(pl.name));
    if (kind === 'recast' && pfPerformer(eng).takesShot) bits.push(dr.rcamera ? 'your camera' : fr ? 'the shot drawn' : 'shot to draw');
    if (kind === 'recast') bits.push(dr.rvoice === 'actor' && a.voice_id ? escHtml(a.name) + '’s voice' : 'your voice');
    return '<div class="pf-chosen"><img src="' + escAttr(pfHeadUrl(a)) + '" alt="">' + (fr && !(kind === 'recast' && dr.rcamera) ? '<img src="' + escAttr(withToken(fr)) + '" alt="">' : '') + '<span>' + bits.join(' &#183; ') + '</span></div>';
  }
  // THE CAMERA (SPEC-shot-camera.md): what the film is shot on, how the
  // camera moves in a shot -- the server's own lists.
  var PF_CAMERAS = ${JSON.stringify(FILM_CAMERAS.map((c) => ({ id: c.id, name: c.name, film: c.film })))};
  var PF_MOVES = ${JSON.stringify(SHOT_MOVES.map((m) => ({ id: m.id, name: m.name, speaking: m.speaking })))};
  // HOW FAR BACK: one click fills the shot's words (the place is picked apart).
  var PF_FRAMINGS = [
    ['Close-up', 'A close-up, head and shoulders, talking straight to the camera'],
    ['Medium', 'A medium shot from the waist up, talking straight to the camera'],
    ['Seated at a table', 'Seated at a table, a medium-wide shot from about two metres away: upper body, forearms on the table and the tabletop in frame, talking straight to the camera'],
    ['On a couch', 'Sitting back on a couch, a wide shot with the whole body in frame, talking straight to the camera'],
    ['Standing, wide', 'Standing, a wide full-body shot, talking straight to the camera'],
    ['Walking', 'Walking slowly toward the camera, a medium-wide tracking shot, talking to it'],
  ];
  // Examples for a place of your own: a click fills the box, to edit or draw.
  var PF_PLACE_EXAMPLES = [
    ['Rooftop at sunset', 'A rooftop terrace at sunset with string lights, potted plants and city views'],
    ['Car, parked', 'The front seat of a modern car, parked, daylight through the windows'],
    ['Bookshop', 'A cosy independent bookshop with tall wooden shelves and warm lamps'],
    ['Hotel lobby', 'A bright hotel lobby with marble floors, velvet chairs and big plants'],
    ['Workshop', 'A tidy garage workshop with tools on a pegboard and a wooden workbench'],
  ];
  // The place a scene's shot is drawn in: the one picked here, else its plan's.
  function pfWhere(dr, plan, perf) { return dr.loc != null ? dr.loc : (plan.location || perf.location || ''); }
  function pfStepBody(project, kind, step, si, s, perf, plan, dr, a, eng) {
    var ta = 'width:100%;box-sizing:border-box;resize:vertical;font:inherit;font-size:13px;line-height:1.45;padding:8px 10px;';
    var cast = pf.data.cast || [], h = '';
    if (step === 'who') {
      // Faces, not a list of names: grouped by what each one is.
      var groups = [['Real people', function(x) { return !!x.foundation; }], ['Generated people', function(x) { return !x.heygen_look_id && x.fictional; }], ['HeyGen looks', function(x) { return !!x.heygen_look_id; }], ['Photos', function(x) { return !x.heygen_look_id && !x.fictional && !x.foundation; }]];
      groups.forEach(function(g) {
        var list = cast.filter(g[1]);
        if (!list.length) return;
        h += '<div class="np-group">' + g[0] + '</div><div class="pf-cast">' + list.map(function(x) {
          return '<button class="pf-castpic' + (a && x.id === a.id ? ' sel' : '') + '" data-pf-actor="' + escAttr(x.id) + '" title="' + escAttr(x.name) + '"><img loading="lazy" src="' + escAttr(pfHeadUrl(x)) + '" alt=""><span>' + escHtml(x.name) + '</span></button>';
        }).join('') + '</div>';
      });
      if (a) {
        h += '<div class="pf-picked"><img src="' + escAttr(pfHeadUrl(a)) + '" alt=""><div><b>' + escHtml(a.name) + '</b><small>' + pfKindOf(a)
          + (a.voice_id ? ' &#183; speaks as ' + escHtml(String(a.voice_name || 'their voice').split(' - ')[0]) : ' &#183; no voice of their own') + '</small>'
          + '<small>' + (kind === 'recast' ? (a.heygen_look_id ? 'HeyGen performs your recording as this look, in the look’s own room.' : 'Copies your recording onto this face.') : (a.heygen_look_id ? 'HeyGen speaks the line as this look, in its own room.' : 'Seedance performs the line in any shot you describe.')) + '</small></div></div>';
      }
      h += '<div class="pf-acts"><a class="pf-link" style="margin-left:0" href="' + escAttr(withToken('/cast?tenant=' + pfT())) + '" target="_blank">Manage cast &#8599;</a></div>';
      return h;
    }
    if (step === 'with') {
      return '<div class="pf-engines">' + pfRecastEngines(a).map(function(e) {
        var p = pfPerformer(e[0]);
        return '<button class="pf-engcard' + (e[0] === eng ? ' sel' : '') + (p.available ? '' : ' dis') + '" data-pf-eng="' + e[0] + '"' + (p.available ? '' : ' disabled') + '><b>' + e[1] + '</b><small>' + e[2] + (p.available ? '' : ' &#183; not set up') + '</small>'
          + (p.framedBy ? '<small class="pf-fb">Framing: ' + escHtml(p.framedBy) + '</small>' : '') + '</button>';
      }).join('') + '</div>';
    }
    if (step === 'shot') {
      // THE SHOT, in three parts (Marc, Oct 7: "9 stock backgrounds or let
      // them generate one via prompt with examples ... see the custom one and
      // select it"): WHERE (a place you can see: your locations, the stock
      // ones, or one you describe), HOW FAR BACK (the framing), then the actor
      // drawn there -- cents -- before anything is sent to the vendor.
      var frames = perf.actor === a.id ? (perf.frames || []) : [];
      var fr = pfFrameOf(perf, a);
      var drawing = perf.status === 'running' && perf.stage === 'frame';
      var SKEY = kind === 'recast' ? 'rshot' : 'shot';
      var locs = pf.data.locations || [];
      var where = pfWhere(dr, plan, perf);
      var place = locs.filter(function(l) { return l.id === where; })[0] || null;
      var vendor = kind === 'recast' ? pfEngLabel(kind, eng) : 'Seedance';
      if (kind === 'recast') h += '<div class="pf-row" style="justify-content:flex-end;margin:-4px 0 4px"><button class="np-btn" data-pf-go="rcamera">' + (dr.rcamera ? '&#10003; ' : '') + 'Keep my camera instead</button></div>';
      if (kind === 'recast' && dr.rcamera) return h + '<div class="np-hint">Your recording’s own camera and room: nothing is drawn, and ' + escHtml(vendor) + ' keeps your framing.</div>';
      // Start pictures this actor already has in the film's other scenes.
      var others = [], seenU = {};
      (pf.data.scenes || []).forEach(function(o, j) {
        if (j === si) return;
        var op = o.performance || {};
        [op.actor === a.id ? op.frame : '', o.cast === a.id ? o.recast_start_frame : ''].forEach(function(u) {
          if (u && !seenU[u]) { seenU[u] = 1; others.push({ url: u, scene: j }); }
        });
      });
      h += '<div class="pf-sub">1 &#183; Where</div><div class="pf-places">';
      // A REAL room first (Marc, Oct 8: "the background is what looks the most
      // AI created"): a phone photo of any room, kept as it is, is what made
      // the CEO sit-down hold up.
      h += '<button class="pf-place add photo" data-pf-go="roomphoto"><span>+ Use a photo of a room<small>a real room looks real</small></span></button>';
      h += '<button class="pf-place none' + (!where ? ' sel' : '') + '" data-pf-place=""><span>No set place<small>the words say where</small></span></button>';
      locs.forEach(function(l) {
        var img = l.image ? '<img loading="lazy" src="' + escAttr(withToken('/api/locations/' + pfT() + '/' + encodeURIComponent(l.id) + '/image')) + '" alt="">' : '<i>' + (l.status === 'failed' ? 'failed' : 'drawing&#8230;') + '</i>';
        h += '<button class="pf-place' + (l.id === where ? ' sel' : '') + (l.image ? '' : ' wait') + '" data-pf-place="' + escAttr(l.id) + '" title="' + escAttr(l.prompt || l.name) + '">' + img + '<span>' + escHtml(l.name) + '</span></button>';
      });
      (pf.data.stock || []).filter(function(st) { return !locs.some(function(l) { return l.stock === st.id; }); }).forEach(function(st) {
        h += '<button class="pf-place" data-pf-stock="' + escAttr(st.id) + '"><img loading="lazy" src="' + escAttr(withToken('/api/locations/' + pfT() + '/stock-' + encodeURIComponent(st.id) + '/image')) + '" alt=""><span>' + escHtml(st.name) + '</span></button>';
      });
      h += '<button class="pf-place add' + (dr.newPlace ? ' sel' : '') + '" data-pf-go="newplace"><span>+ Describe a place</span></button></div>';
      if (dr.newPlace) {
        h += '<div class="pf-newplace"><div class="pf-chips">' + PF_PLACE_EXAMPLES.map(function(p, k) { return '<button class="np-btn" data-pf-placeex="' + k + '">' + escHtml(p[0]) + '</button>'; }).join('') + '</div>'
          + '<textarea data-pf="place_prompt" rows="2" maxlength="600" style="' + ta + '" placeholder="A rooftop terrace at sunset with string lights and city views">' + escHtml(dr.place_prompt || '') + '</textarea>'
          + '<div class="pf-acts"><button class="np-btn primary" data-pf-go="drawplace">Draw this place</button><small>an empty room, a few cents, ~30 s: it joins your locations, and you can pick it for any scene</small></div></div>';
      }
      h += '<div class="pf-sub">2 &#183; How far back</div>';
      h += '<div class="pf-chips">' + PF_FRAMINGS.map(function(p, k) { return '<button class="np-btn" data-pf-preset="' + k + '">' + p[0] + '</button>'; }).join('') + '</div>';
      var words = dr[SKEY] != null ? dr[SKEY] : (perf.actor === a.id && perf.shot ? perf.shot : (kind === 'recast' ? (s.recast_shot || s.setting_shot || '') : ''));
      h += '<textarea data-pf="' + SKEY + '" rows="2" maxlength="1000" style="' + ta + '" placeholder="Seated at a table, a medium-wide shot, upper body and the tabletop in frame">' + escHtml(words) + '</textarea>';
      // THE CAMERA: the film's look (every scene) and this shot's move --
      // a speaking shot takes only the gentle moves.
      if (kind !== 'recast') {
        var setMove = (PF_MOVES.filter(function(m) { return m.id === s.move && !s.shot_move; })[0] || {}).name;
        h += '<div class="pf-row"><label>Camera</label><div class="pf-acts">'
          + '<select data-pf="film_camera" title="What the whole film is shot on">' + PF_CAMERAS.filter(function(c) { return c.film; }).map(function(c) { return pfOpt(c.id, c.name, s.film_camera || 'cinema'); }).join('') + '</select>'
          + ' <select data-pf="move" title="How the camera moves in this shot">' + pfOpt('', setMove ? 'Move: the setting’s (' + setMove.toLowerCase() + ')' : 'Move: none', s.shot_move || '')
          + PF_MOVES.filter(function(m) { return m.speaking; }).map(function(m) { return pfOpt(m.id, 'Move: ' + m.name.toLowerCase(), s.shot_move || ''); }).join('') + '</select>'
          + '<small>the camera is the whole film’s; the move is this shot’s</small></div></div>';
        if (s.move_note) h += '<div class="np-hint">' + escHtml(s.move_note) + '</div>';
      }
      if (kind !== 'recast' && pfReal(a)) {
        // No first frame: the person comes from their own recording; the
        // look is what they wear (words), saved on the scene's plan.
        var rp = s.real_person || {}, looks = a.looks || [], lk = (plan && plan.look) || rp.look || a.default_look || '';
        h += '<div class="pf-sub">3 &#183; ' + escHtml(a.name) + ', from their foundation</div>';
        h += '<div class="pf-acts">' + ['front', 'left', 'right'].filter(function(k) { return (rp.stills || []).indexOf(k) >= 0; }).map(function(k) {
          return '<img class="pf-still" alt="" src="' + escAttr(withToken('/api/cast/' + pfT() + '/' + encodeURIComponent(a.id) + '/still/' + k)) + '">';
        }).join('') + '</div>';
        h += '<div class="np-hint">No first frame is drawn: Seedance makes ' + escHtml(a.name) + ' from their own recording, in this place and framing.</div>';
        h += '<div class="pf-row"><label>Look</label><div class="pf-acts">' + (looks.length
          ? '<select data-pf="look" title="What they wear in this scene">' + looks.map(function(l) { return pfOpt(l.id, l.name + ' — ' + l.wardrobe, lk); }).join('') + '</select>'
          : '<small>No looks yet: they wear what they wore in the recording. Add looks on the Cast page.</small>') + '</div></div>';
        return h;
      }
      h += '<div class="pf-sub">3 &#183; See ' + escHtml(a.name) + ' there</div>';
      var waitPlace = place && !place.image;
      h += '<div class="pf-acts"><button class="np-btn' + (fr ? '' : ' primary') + '" data-pf-go="' + (kind === 'recast' ? 'rdraw' : 'frame') + '"' + (drawing || waitPlace ? ' disabled' : '') + '>' + (drawing ? 'Drawing…' : (fr ? 'Draw it again' : 'Draw ' + escHtml(a.name) + ' here')) + '</button>'
        + '<small>' + (waitPlace ? 'the place is still being drawn' : 'GPT Image, a few cents, ~30 s &#183; ' + escHtml(vendor) + ' runs only at the last step') + '</small>'
        + '</div>';
      if (drawing) h += '<div class="np-armed"><span></span>Drawing ' + escHtml(a.name) + (place ? ' in ' + escHtml(place.name) : '') + '&#8230;</div>';
      // PICK ONE (Marc, Oct 7: "these should just be choices in this little
      // pick one line ... beginning of scene one ... end of previous scene"):
      // the start of another scene (its start picture: the same place and
      // framing), the end of the scene before (its last frame), and the
      // pictures drawn here. A choice is picked, never copied again.
      var picks = [], own = {}, endOf = {};
      frames.slice().reverse().forEach(function(f) {
        if (own[f.url]) return;
        var end = f.from_scene != null && f.from_kind !== 'start';
        if (end && endOf[f.from_scene]) return;   // one end frame per scene (older copies hidden)
        own[f.url] = 1; if (end) endOf[f.from_scene] = 1;
        picks.push({ url: f.url, label: f.from_scene == null ? 'Drawn' : (end ? 'End' : 'Start') + ' of scene ' + (f.from_scene + 1), order: f.from_scene == null ? 2 : end ? 1 : 0, mine: true });
      });
      others.forEach(function(o) { if (!own[o.url]) picks.push({ url: o.url, label: 'Start of scene ' + (o.scene + 1), order: 0, adopt: true }); });
      if (si > 0 && !endOf[si - 1]) picks.push({ label: 'End of scene ' + si, order: 1, end: true });
      picks.sort(function(x, y) { return x.order - y.order; });
      var tiles = picks.map(function(p) {
        if (p.end) return '<div class="pf-frame ph" data-pf-go="continue" title="Pick up exactly where scene ' + si + ' ends"><i>End of<br>scene ' + si + '</i></div>';
        return '<div class="pf-frame' + (p.url === fr ? ' sel' : '') + '" ' + (p.adopt ? 'data-pf-adopt' : 'data-pf-pick') + '="' + escAttr(p.url) + '" title="' + escAttr(p.label) + '"><img src="' + escAttr(withToken(p.url)) + '" alt=""><small>' + escHtml(p.label) + '</small></div>';
      }).join('');
      var pickHint = '<div class="np-hint">' + (kind === 'recast' ? 'This is the shot ' + escHtml(vendor) + ' performs; only your lips, head, hands and timing come from your recording.' : 'The first frame Seedance starts from.') + ' Start of a scene: its place and framing. End: picks up where that scene ends.</div>';
      if (fr) h += '<div class="pf-shotview"><img class="pf-shotbig" src="' + escAttr(withToken(fr)) + '" alt=""><div>' + (tiles ? '<div class="np-hint" style="margin-top:0">Pick one:</div><div class="pf-frames">' + tiles + '</div>' : '') + pickHint + '</div></div>';
      else if (tiles) h += '<div class="np-hint">Or pick one:</div><div class="pf-frames">' + tiles + '</div>';
      return h;
    }
    if (step === 'voice') {
      if (kind === 'recast') {
        var rv = dr.rvoice === 'actor' && a.voice_id ? 'actor' : 'mine';
        return '<div class="pf-engines">'
          + '<label class="pf-eng"><input type="radio" name="pf-rv-' + si + '" data-pf="rvoice" value="mine"' + (rv === 'mine' ? ' checked' : '') + '> <b>My recording’s voice</b> <small>your voice, exactly as recorded</small></label>'
          + '<label class="pf-eng"><input type="radio" name="pf-rv-' + si + '" data-pf="rvoice" value="actor"' + (rv === 'actor' ? ' checked' : '') + '> <b>' + escHtml(a.name) + '’s voice</b> <small>' + escHtml(String(a.voice_name || 'their ElevenLabs voice').split(' - ')[0]) + ', converted from your delivery (timing kept)</small></label></div>';
      }
      if (pfGenEngine(a) === 'heygen') return '<div class="np-hint" style="margin-top:0">' + escHtml(a.name) + ' speaks in the HeyGen look’s own voice' + (a.voice_id ? ' (or ' + escHtml(String(a.voice_name || '').split(' - ')[0]) + ', set in Cast)' : '') + '.</div>';
      h += '<div class="pf-row"><label>Speaks as</label><div class="pf-acts"><b>' + escHtml(a.voice_id ? (pf.voices ? pfVoiceName(a.voice_id) : String(a.voice_name || 'their voice').split(' - ')[0]) : 'no voice yet') + '</b>'
        + '<button class="np-btn" data-pf-go="vpick">' + (dr.vpick ? 'Close the voices' : 'Change voice&#8230;') + '</button></div></div>';
      if (dr.vpick) h += pfVoicePickerHtml(si, a);
      var src = dr.voice_source || perf.voice_source || 'script';
      h += '<div class="pf-row"><label>Voice</label><div class="pf-engines">'
        + '<label class="pf-eng"><input type="radio" name="pf-vs-' + si + '" data-pf="voice_source" value="script"' + (src === 'script' ? ' checked' : '') + '> Read the script in ' + escHtml(a.name) + '’s voice</label>'
        + '<label class="pf-eng' + (s.has_voice ? '' : ' dis') + '"><input type="radio" name="pf-vs-' + si + '" data-pf="voice_source" value="take"' + (src === 'take' ? ' checked' : '') + (s.has_voice ? '' : ' disabled') + '> My recording, in their voice' + (s.has_voice ? '' : ' <small>(record your voice or the scene first)</small>') + '</label>'
        + '<label class="pf-eng' + (s.has_voice ? '' : ' dis') + '"><input type="radio" name="pf-vs-' + si + '" data-pf="voice_source" value="recording"' + (src === 'recording' ? ' checked' : '') + (s.has_voice ? '' : ' disabled') + '> My recording, my own voice' + (s.has_voice ? '' : ' <small>(record your voice or the scene first)</small>') + '</label></div></div>';
      // WHICH RECORDING: a voice-only one and a video take's sound can both
      // voice the scene (Marc: "I could pick the one I recorded. I could pick
      // the one from the video"); the newest unless one is picked.
      if (src !== 'script' && s.has_voice) {
        var rfrom = dr.recording_from || perf.recording_from || s.recording_used;
        if (s.voice_take && s.has_recording) h += '<div class="pf-row"><label>From</label><div class="pf-engines">'
          + '<label class="pf-eng"><input type="radio" name="pf-rf-' + si + '" data-pf="recording_from" value="voice"' + (rfrom === 'voice' ? ' checked' : '') + '> My voice recording</label>'
          + '<label class="pf-eng"><input type="radio" name="pf-rf-' + si + '" data-pf="recording_from" value="video"' + (rfrom === 'video' ? ' checked' : '') + '> My video take&#8217;s sound</label></div></div>';
        else h += '<div class="pf-row"><label>From</label><div class="pf-acts"><small>' + (s.voice_take ? 'your voice recording' : 'your video take&#8217;s sound') + '</small></div></div>';
      }
      if (src === 'script') {
        var del = dr.delivery != null ? dr.delivery : (perf.delivery || String(s.lines || ''));
        h += '<div class="pf-row top"><label>Delivery</label><div style="flex:1;min-width:0"><textarea data-pf="delivery" rows="3" maxlength="4000" style="' + ta + '">' + escHtml(del) + '</textarea>'
          + '<div class="np-hint">How it is said: [excited] [whispers] [sighs] [laughs], ... or a dash for a pause, CAPITALS for emphasis. Keep the words the same as the line (the captions read the line).</div></div></div>';
      }
      var vp = perf.voice_preview;
      var vpFresh = vp && vp.actor === a.id && (src !== 'script' || (vp.delivery || '') === (perf.delivery || ''));
      h += '<div class="pf-row"><label></label><div class="pf-acts"><button class="np-btn" data-pf-go="hear">' + (vpFresh ? 'Hear it again' : 'Hear the voice') + '</button>'
        + (vp ? '<audio controls src="' + escAttr(withToken(vp.url)) + '"' + (perf.voice_speed && perf.voice_speed !== 1 ? ' data-rate="' + perf.voice_speed + '"' : '') + ' style="height:32px;max-width:260px"></audio><small>' + (vpFresh ? '&#10003; voice ready' : 'the last one heard') + ' &#183; ' + vp.seconds + ' s' + (vp.hz ? ' &#183; ' + vp.hz + ' Hz' : '') + '</small>' : '<small>just the voice, no video: cents</small>') + '</div></div>';
      return h;
    }
    // MAKE IT: the summary, then the one button that spends.
    var fr2 = pfFrameOf(perf, a);
    if (kind === 'recast') {
      var p = pfPerformer(eng), rc = pf.data.recast && pf.data.recast.status === 'running' ? pf.data.recast : null;
      var secs = Number(((project.scenes || [])[si] || {}).duration_seconds) || 6;
      var mins = Math.max(2, Math.round((p.minutesPer30s || 6) * secs / 30 + 2));
      if (s.recast_file && s.cast === a.id && s.recast_engine === eng) h += '<div class="pf-made"><b>&#10003; Scene ' + (si + 1) + ' is ' + escHtml(a.name) + ' now</b><video class="pf-video" controls playsinline src="' + escAttr(withToken(s.recast_file)) + '"></video></div>';
      h += '<table class="pf-sum"><tr><td>Who</td><td><img src="' + escAttr(pfHeadUrl(a)) + '" alt=""> ' + escHtml(a.name) + '</td></tr>'
        + '<tr><td>With</td><td>' + escHtml(pfEngLabel(kind, eng)) + (p.framedBy && !p.takesShot ? ' <small>' + escHtml(p.framedBy) + '</small>' : '') + '</td></tr>'
        + (p.takesShot ? '<tr><td>The shot</td><td>' + (dr.rcamera || !fr2 ? 'your recording’s camera' : '<img class="pf-sumshot" src="' + escAttr(withToken(fr2)) + '" alt=""> <small>' + escHtml(String(perf.shot || '').slice(0, 140)) + '</small>') + '</td></tr>' : '')
        + '<tr><td>Voice</td><td>' + (dr.rvoice === 'actor' && a.voice_id ? escHtml(a.name) + '’s voice' : 'your recording’s voice') + '</td></tr></table>';
      if (!s.has_recording && s.voice_take) h += '<div class="np-note">You recorded <b>your voice only</b> for this scene. A recast copies a video performance, so it needs the scene on camera (Record here, On your phone, Across the room). Generate makes a performance of you from your voice.</div>';
      else if (!s.has_recording) h += '<div class="np-note">A recast performs <b>your recording</b> of this scene: record it first (Record here, On your phone, Across the room), then recast it.</div>';
      else if (rc) h += '<div class="np-armed"><span></span>Recasting' + (rc.scenes ? ' scene ' + rc.scenes.map(function(x) { return x + 1; }).join(', ') : '') + ' as ' + escHtml((pfActor(rc.actor) || {}).name || rc.actor) + '&#8230; ' + (rc.files && rc.files[0] && rc.files[0].stage === 'frame' ? 'drawing the shot' : 'usually ~' + mins + ' min') + '</div>';
      else h += '<div class="pf-acts pf-make"><button class="np-btn primary" data-pf-go="recast">Recast scene ' + (si + 1) + ' as ' + escHtml(a.name) + '</button><small>' + escHtml(pfEngLabel(kind, eng)) + ' credits &#183; ~' + mins + ' min</small></div>'
        + '<div class="np-hint">Your words, timing and cuts stay; only the person changes. Your recording is kept: Record here puts you back.</div>';
      if (s.has_recording && (s.cast || (s.take && s.take.performed_by))) h += '<div class="pf-acts"><button class="np-btn" data-pf-go="mine">Back to my recording</button></div>';
      return h;
    }
    var geng = pfGenEngine(a);
    var hasDraft = !!(perf.draft && perf.actor === a.id);
    h += '<table class="pf-sum"><tr><td>Who</td><td><img src="' + escAttr(pfHeadUrl(a)) + '" alt=""> ' + escHtml(a.name) + '</td></tr>'
      + '<tr><td>With</td><td>' + (geng === 'heygen' ? 'HeyGen <small>the look speaks the line in its own room</small>' : 'Seedance') + '</td></tr>'
      + (geng === 'seedance' ? '<tr><td>The shot</td><td>' + (fr2 ? '<img class="pf-sumshot" src="' + escAttr(withToken(fr2)) + '" alt="">' : 'drawn when it is made') + '</td></tr>' : '')
      + '<tr><td>Voice</td><td>' + ((dr.voice_source || perf.voice_source) === 'recording' ? 'your recording, your own voice' : (dr.voice_source || perf.voice_source) === 'take' ? 'your recording, in ' + escHtml(a.name) + '’s voice' : 'the script, read as ' + escHtml(a.voice_id ? String(a.voice_name || 'their voice').split(' - ')[0] : 'the look')) + '</td></tr></table>';
    h += '<div class="pf-acts pf-make">';
    if (geng === 'heygen') h += '<button class="np-btn primary" data-pf-go="draft">Make it with HeyGen</button><small>HeyGen API credits &#183; one render, no draft</small>';
    else {
      h += '<button class="np-btn primary" data-pf-go="draft">' + (hasDraft ? 'Make a new draft' : 'Make the draft') + ' &#183; ' + pfCost(project, si, 0.134) + '</button>';
      if (hasDraft && perf.draft.draft_id) h += '<button class="np-btn" data-pf-go="final">Make the 1080p final &#183; ' + pfCost(project, si, 0.30) + '</button>';
      h += '<small>480p preview first; the final renders the same shot.</small>';
    }
    h += '</div>';
    if (perf.status === 'failed') h += '<div class="np-note">The last try failed: ' + escHtml(perf.error || '') + '</div>';
    else if (perf.final && perf.actor === a.id) h += '<div class="np-hint">&#10003; The ' + (perf.made_with && perf.made_with.engine === 'heygen' ? 'HeyGen take' : '1080p final') + ' is this scene’s take. <a href="#" data-pf-go="watch">Watch</a></div>';
    else if (hasDraft) h += '<div class="np-hint">&#10003; The draft is this scene’s take. <a href="#" data-pf-go="watch">Watch</a> &#183; happy? make the final.</div>';
    // Extra shots: the actor with no speech, shown over the scene's voice.
    var clips = s.actor_clips || [];
    h += '<details class="pf-cut"' + (clips.length || dr.cutOpen ? ' open' : '') + '><summary>Extra shots over this scene (' + clips.length + ')</summary>'
      + '<div class="np-hint">Short silent shots of ' + escHtml(a.name) + ' doing something (driving, walking, at a laptop), shown over the line while the voice keeps going, like the montage in the reel.</div>';
    clips.forEach(function(c) {
      h += '<div class="np-hint">At ' + escHtml(String(c.at)) + ' s &#183; ' + escHtml(c.shot || '') + ' &#183; ' + (c.show || c.seconds) + ' s on screen' + (c.status === 'running' ? ' &#183; making&#8230;' : c.status === 'failed' ? ' &#183; failed: ' + escHtml(c.error || '') : ' &#183; &#10003;') + '</div>';
    });
    h += '<div class="pf-row top"><label>Add one</label><div style="flex:1;min-width:0"><input data-pf="cut_shot" class="np-search" style="width:100%" maxlength="1000" placeholder="Talks into her phone while driving" value="' + escAttr(dr.cut_shot || '') + '">'
      + '<div class="pf-acts">Starts at <input data-pf="cut_at" type="number" step="0.1" min="0" value="' + escAttr(dr.cut_at != null ? dr.cut_at : 0) + '" style="width:64px"> s, on screen for <select data-pf="cut_show">' + [0.8, 1.2, 1.6, 2, 3, 4].map(function(n) { return pfOpt(String(n), n + ' s', String(dr.cut_show || 2)); }).join('') + '</select>'
      + ' <select data-pf="cut_where">' + pfOpt('scene', 'In this scene’s location', dr.cut_where || 'scene') + pfOpt('elsewhere', 'Somewhere else (the description says where)', dr.cut_where || 'scene') + '</select>'
      + ' <select data-pf="cut_move" title="How the camera moves">' + pfOpt('', 'No camera move', dr.cut_move || '') + PF_MOVES.map(function(m) { return pfOpt(m.id, m.name, dr.cut_move || ''); }).join('') + '</select>'
      + ' <select data-pf="cut_camera" title="What it is shot on">' + pfOpt('', 'The film’s camera', dr.cut_camera || '') + PF_CAMERAS.map(function(c) { return pfOpt(c.id, c.name, dr.cut_camera || ''); }).join('') + '</select>'
      + '<button class="np-btn" data-pf-go="cut">Add it &#183; ~$0.80</button></div></div></div></details>';
    return h;
  }
  function pfTyping(panel) { var x = document.activeElement; return !!(x && panel.contains(x) && (x.tagName === 'TEXTAREA' || x.tagName === 'INPUT')); }
  // Look again while something on the film is being made; redraw the open panels.
  function pfPoll(project) {
    clearTimeout(pf.timer);
    pf.timer = setTimeout(function() {
      pf.open = pf.open.filter(function(o) { return o.panel.isConnected && o.panel.dataset.src === o.kind; });
      if (!pf.open.length) return;
      pfLoad(project, true).then(function(d) {
        pf.open.forEach(function(o) { if (!pfTyping(o.panel)) pfRender(project, o.panel, o.kind, o.si); });
        var busy = d.scenes.some(function(s) { return s.running || (s.performance && s.performance.status === 'running') || (s.actor_clips || []).some(function(c) { return c.status === 'running'; }); }) || (d.recast && d.recast.status === 'running')
          || (d.locations || []).some(function(l) { return l.status === 'drawing'; });
        if (busy) pfPoll(project);
        else if (pf.wasBusy) loadProject(project.project_id);
        pf.wasBusy = busy;
      }).catch(function() { pfPoll(project); });
    }, Object.keys(pf.making).length ? 2000 : 4000);
  }
  function pfSay(panel, msg, err) {
    var x = panel.querySelector('.pf-say');
    if (!x) { x = document.createElement('div'); x.className = 'pf-say np-hint'; panel.appendChild(x); }
    x.textContent = msg || ''; x.style.color = err ? 'var(--danger, #b91c1c)' : '';
  }
  // POST a scene-performance action, then reload and redraw.
  // si null posts to the film (a plan); the panel's own scene is redrawn (rsi).
  function pfPost(project, panel, kind, si, body, said, rsi) {
    pfSay(panel, said || 'Working…');
    return api('POST', '/scene-performance/' + pfT() + '/' + pfP(project) + (si == null ? '' : '/' + si), body).then(function(r) {
      return pfLoad(project, true).then(function() { pfRender(project, panel, kind, si == null ? rsi : si); pf.wasBusy = true; pfPoll(project); return r; });
    }).catch(function(e) { pfSay(panel, e.message || String(e), true); });
  }
  function perfPanel(project, panel, kind, si) {
    panel.innerHTML = '<div class="np-hint">Loading the cast&#8230;</div>';
    pf.open = pf.open.filter(function(o) { return o.panel !== panel && o.panel.isConnected; });
    pf.open.push({ panel: panel, kind: kind, si: si });
    pfLoad(project, true).then(function() { pfRender(project, panel, kind, si); pfPoll(project); })
      .catch(function(e) { panel.innerHTML = '<div class="np-note"></div>'; panel.firstChild.textContent = e.message || String(e); });
    var dr = function() { return (pf.draft[si] = pf.draft[si] || {}); };
    panel.oninput = function(ev) {
      var k = ev.target.getAttribute && ev.target.getAttribute('data-pf');
      if (k && ['shot', 'rshot', 'delivery', 'cut_shot', 'cut_at', 'vq', 'place_prompt'].indexOf(k) >= 0) dr()[k] = ev.target.value;
    };
    // Who and with are the scene's plan: the board says them too.
    var pickActor = function(id) {
      var d = dr();
      if (d.actor === id) return;
      d.actor = id; delete d.engine; delete d.rcamera;
      var perfm = kind === 'recast' ? { actor: id, how: 'recast' } : { actor: id, how: 'generate' };
      pfPost(project, panel, kind, null, { action: 'plan', scenes: [{ index: si, performer: perfm }] }, 'Saved: ' + ((pfActor(id) || {}).name || id) + ' plays scene ' + (si + 1) + '.', si);
    };
    var pickEngine = function(id) {
      var d = dr();
      d.engine = id;
      var who = d.actor || ((pf.data.scenes[si] || {}).plan || {}).actor;
      pfPost(project, panel, kind, null, { action: 'plan', scenes: [{ index: si, performer: { actor: who || undefined, how: kind === 'recast' ? 'recast' : 'generate', engine: id } }] }, 'Saved.', si);
    };
    panel.onchange = function(ev) {
      var t = ev.target, k = t.getAttribute && t.getAttribute('data-pf');
      if (!k) return;
      var d = dr();
      if (k === 'actor') { pickActor(t.value); return; }
      if (k === 'engine') { pickEngine(t.value); return; }
      if (k === 'move') { pfPost(project, panel, kind, si, { action: 'move', move: t.value }, t.value ? 'Set: the camera ' + t.options[t.selectedIndex].text.replace(/^Move: /, '') + '. Draw the frame again so it starts right.' : 'The setting’s move.'); return; }
      if (k === 'film_camera') { pfPost(project, panel, kind, si, { action: 'film_camera', film_camera: t.value }, 'The whole film is shot on ' + t.options[t.selectedIndex].text + ': the next frames are drawn in that look.'); return; }
      if (k === 'cut_move' || k === 'cut_camera') { d[k] = t.value; return; }
      if (k === 'location') { d.location = t.value; pfPost(project, panel, kind, si, { action: 'location', location: t.value }, t.value ? 'Set: the frame is drawn there, and every take keeps the room.' : 'No location.'); return; }
      if (k === 'look') { pfPost(project, panel, kind, null, { action: 'plan', scenes: [{ index: si, performer: { look: t.value } }] }, 'Set: ' + t.options[t.selectedIndex].text.split(' — ')[0] + ' for this scene.', si); return; }
      if (k === 'voice_source') { d.voice_source = t.value; pfRender(project, panel, kind, si); return; }
      if (k === 'recording_from') { d.recording_from = t.value; pfRender(project, panel, kind, si); return; }
      if (k === 'rvoice') { d.rvoice = t.value; return; }
      if (k === 'cut_show' || k === 'cut_where') { d[k] = t.value; return; }
      if (k === 'vgender' || k === 'vuse') { d[k] = t.value; pfLoadVoices(project, panel, kind, si, true); return; }
    };
    panel.onclick = function(ev) {
      var t = ev.target.closest ? ev.target.closest('[data-pf-go],[data-pf-pick],[data-pf-vtab],[data-pf-vplay],[data-pf-vhear],[data-pf-vuse],[data-pf-vadd],[data-pf-actor],[data-pf-eng],[data-pf-step],[data-pf-stepto],[data-pf-preset],[data-pf-place],[data-pf-placeex],[data-pf-stock],[data-pf-adopt]') : null;
      if (!t) return;
      var d = dr(), s = pf.data.scenes[si] || {}, perf = s.performance || {};
      var actor = d.actor || (s.plan || {}).actor || perf.actor;
      var playUrl = function(u) { try { if (pf.audio) pf.audio.pause(); pf.audio = new Audio(u); pf.audio.play(); } catch (e) {} };
      var setVoice = function(id, name, said) {
        return api('PATCH', '/cast/' + pfT() + '/' + encodeURIComponent(actor), { voice_id: id, voice_name: name }).then(function() {
          pf.voices = null; pfLoadVoices(project, panel, kind, si, false);
          return pfLoad(project, true).then(function() { pfRender(project, panel, kind, si); pfSay(panel, said); });
        });
      };
      // The wizard: who, with, a ready-made shot, back / next / a step by name.
      if (t.hasAttribute('data-pf-actor')) { pickActor(t.getAttribute('data-pf-actor')); return; }
      if (t.hasAttribute('data-pf-eng')) { pickEngine(t.getAttribute('data-pf-eng')); return; }
      var SK = kind === 'recast' ? 'rstep' : 'gstep';
      if (t.hasAttribute('data-pf-stepto')) { d[SK] = t.getAttribute('data-pf-stepto'); pfRender(project, panel, kind, si); return; }
      if (t.hasAttribute('data-pf-step')) {
        var ids = d[SK + 's'] || [], at = ids.indexOf(d[SK]);
        d[SK] = ids[Math.max(0, Math.min(ids.length - 1, at + (t.getAttribute('data-pf-step') === 'next' ? 1 : -1)))];
        pfRender(project, panel, kind, si);
        return;
      }
      if (t.hasAttribute('data-pf-preset')) {
        var ps = PF_FRAMINGS[Number(t.getAttribute('data-pf-preset'))];
        if (ps) { if (kind === 'recast') { d.rshot = ps[1]; delete d.rcamera; } else d.shot = ps[1]; pfRender(project, panel, kind, si); }
        return;
      }
      // Another scene's start picture: its place and words come with it, so the
      // shot step reads as answered (no redraw asked for).
      var takeOn = function(r) { if (!r) return; d.loc = r.location || ''; if (kind === 'recast') { d.rshot = r.shot || ''; delete d.rcamera; } else d.shot = r.shot || ''; pfRender(project, panel, kind, si); };
      if (t.hasAttribute('data-pf-adopt')) { pfPost(project, panel, kind, si, { action: 'pick', url: t.getAttribute('data-pf-adopt'), actor: actor }, 'Using that start picture.').then(takeOn); return; }
      // WHERE: a place you can see. A stock one joins the library when chosen.
      if (t.hasAttribute('data-pf-place')) { d.loc = t.getAttribute('data-pf-place'); pfRender(project, panel, kind, si); return; }
      if (t.hasAttribute('data-pf-placeex')) { var pe = PF_PLACE_EXAMPLES[Number(t.getAttribute('data-pf-placeex'))]; if (pe) d.place_prompt = pe[1]; pfRender(project, panel, kind, si); return; }
      if (t.hasAttribute('data-pf-stock')) {
        pfSay(panel, 'Adding it to your locations…');
        api('POST', '/locations/' + pfT(), { stock: t.getAttribute('data-pf-stock') }).then(function(loc) {
          d.loc = loc.id;
          return pfLoad(project, true).then(function() { pfRender(project, panel, kind, si); pfSay(panel, loc.name + ' is in your locations.'); });
        }).catch(function(e) { pfSay(panel, e.message || String(e), true); });
        return;
      }
      if (t.hasAttribute('data-pf-vtab')) { d.vtab = t.getAttribute('data-pf-vtab'); pfRender(project, panel, kind, si); if (d.vtab === 'lib' && !pf.lib) pfLoadVoices(project, panel, kind, si, true); else pfLoadVoices(project, panel, kind, si, false); return; }
      if (t.hasAttribute('data-pf-vplay')) { playUrl(t.getAttribute('data-pf-vplay')); return; }
      if (t.hasAttribute('data-pf-vhear')) {
        var vid = t.getAttribute('data-pf-vhear');
        pfSay(panel, 'Reading the line in ' + pfVoiceName(vid) + '\u2019s voice…');
        api('POST', '/scene-performance/' + pfT() + '/' + pfP(project) + '/' + si, { action: 'voice', actor: actor, voice_id: vid, delivery: d.delivery != null ? d.delivery : undefined })
          .then(function(r) { pfSay(panel, pfVoiceName(vid) + ': ' + r.seconds + ' s' + (r.hz ? ' \u00b7 ' + r.hz + ' Hz' : '')); playUrl(withToken(r.url)); })
          .catch(function(e) { pfSay(panel, e.message || String(e), true); });
        return;
      }
      if (t.hasAttribute('data-pf-vuse')) {
        var vu = t.getAttribute('data-pf-vuse').split('|');
        var nm = (pfActor(actor) || {}).name || 'The actor';
        if (!confirm(nm + ' will speak as ' + String(vu[1]).split(' - ')[0] + ' in every film. Scenes already made in the old voice will show stale until you make them again. Go ahead?')) return;
        setVoice(vu[0], vu[1], nm + ' now speaks as ' + String(vu[1]).split(' - ')[0] + '.').catch(function(e) { pfSay(panel, e.message || String(e), true); });
        return;
      }
      if (t.hasAttribute('data-pf-vadd')) {
        var va = t.getAttribute('data-pf-vadd').split('|');
        var nm2 = (pfActor(actor) || {}).name || 'The actor';
        if (!confirm('Add ' + va[2] + ' to your ElevenLabs account and make it ' + nm2 + '\u2019s voice in every film? Scenes made in the old voice will show stale.')) return;
        pfSay(panel, 'Adding ' + va[2] + ' to your ElevenLabs voices…');
        api('POST', '/cast/' + pfT() + '/voices', { owner: va[0], id: va[1], name: va[2] }).then(function(r) {
          d.vtab = 'mine';
          return setVoice(r.voice_id, va[2], va[2] + ' is on your account, and ' + nm2 + ' speaks as them now.');
        }).catch(function(e) { pfSay(panel, e.message || String(e), true); });
        return;
      }
      var pick = t.getAttribute('data-pf-pick');
      if (pick) { pfPost(project, panel, kind, si, { action: 'pick', url: pick }, 'Using that frame.'); return; }
      var go = t.getAttribute('data-pf-go');
      if (go === 'vpick') { d.vpick = !d.vpick; pfRender(project, panel, kind, si); if (d.vpick) pfLoadVoices(project, panel, kind, si, (d.vtab || 'mine') === 'lib'); return; }
      if (go === 'vsearch') { pfLoadVoices(project, panel, kind, si, true); return; }
      if (go === 'back') { delete pf.making[si]; pfRender(project, panel, kind, si); return; }
      if (go === 'watch') { ev.preventDefault(); pf.making[si] = { what: 'done', at: Date.now() }; pfRender(project, panel, kind, si); return; }
      var shot = d.shot != null ? d.shot : undefined;
      var engine = d.engine || ((s.plan || {}).how === 'generate' ? (s.plan || {}).engine : undefined);
      if (go === 'rdraw') {
        // The shot drawn first (cents), looked at before the vendor is paid.
        var rs = (d.rshot != null ? d.rshot : (perf.actor === actor && perf.shot && perf.frame ? perf.shot : (s.recast_shot || s.setting_shot || ''))).trim();
        if (!rs) { pfSay(panel, 'Say where ' + ((pfActor(actor) || {}).name || 'the actor') + ' is first, or pick one of the ready-made shots.', true); return; }
        d.rshot = rs; delete d.rcamera;
        pfPost(project, panel, kind, si, { action: 'frame', actor: actor, shot: rs, location: pfWhere(d, s.plan || {}, perf) }, 'Drawing the shot…');
        return;
      }
      if (go === 'rcamera') { d.rcamera = !d.rcamera; pfRender(project, panel, kind, si); return; }
      if (go === 'newplace') { d.newPlace = !d.newPlace; pfRender(project, panel, kind, si); return; }
      if (go === 'roomphoto') {
        // Upload the photo, then add it to the library as it is (clean: false
        // keeps every real pixel; nothing is drawn).
        var fin = document.createElement('input');
        fin.type = 'file'; fin.accept = 'image/*';
        fin.onchange = function() {
          var f = fin.files && fin.files[0];
          if (!f) return;
          var base = String(f.name || '').replace(/[.][^.]+$/, '').replace(/[-_]+/g, ' ').trim();
          var rname = !base || /^(img|pxl|dsc|dji|photo|image|screenshot)?[ 0-9]*$/i.test(base) || /^(img|pxl|dsc) ?[0-9]/i.test(base) ? 'My room' : base.slice(0, 40);
          var ext = (String(f.name || '').match(/[.]([a-z0-9]+)$/i) || [])[1] || 'jpg';
          pfSay(panel, 'Uploading the photo…');
          fetch(withToken('/api/upload-asset/' + pfT() + '/' + pfP(project) + '?name=' + encodeURIComponent('room-' + Date.now() + '.' + ext.toLowerCase())), { method: 'POST', body: f })
            .then(function(r) { return r.json().then(function(j) { if (!r.ok || !j.url) throw new Error(j.error || ('upload failed (' + r.status + ')')); return j; }); })
            .then(function(up) { return api('POST', '/locations/' + pfT(), { name: rname, image: up.url, clean: false }); })
            .then(function(loc) {
              d.loc = loc.id; d.newPlace = false;
              return pfLoad(project, true).then(function() { pfRender(project, panel, kind, si); pfSay(panel, loc.name + ' is in your locations: rename it there any time.'); });
            }).catch(function(e) { pfSay(panel, e.message || String(e), true); });
        };
        fin.click();
        return;
      }
      if (go === 'drawplace') {
        var pp = (d.place_prompt || '').trim();
        if (!pp) { pfSay(panel, 'Describe the place first, or pick an example.', true); return; }
        var pname = pp.replace(/^(a|an|the)\\s+/i, '').split(/[,.:;]/)[0].split(/\\s+/).slice(0, 4).join(' ');
        pname = pname.charAt(0).toUpperCase() + pname.slice(1);
        var tall = (Number((project.canvas || {}).height) || 1920) > (Number((project.canvas || {}).width) || 1080);
        pfSay(panel, 'Drawing the place…');
        api('POST', '/locations/' + pfT(), { name: pname, prompt: pp, shape: tall ? 'tall' : 'wide' }).then(function(loc) {
          d.loc = loc.id; d.newPlace = false; d.place_prompt = '';
          return pfLoad(project, true).then(function() { pfRender(project, panel, kind, si); pf.wasBusy = true; pfPoll(project); pfSay(panel, 'Drawing ' + loc.name + ' (~30 s): it shows here when it lands.'); });
        }).catch(function(e) { pfSay(panel, e.message || String(e), true); });
        return;
      }
      if (go === 'recast') {
        var eng = pfRecastEngine(pfActor(actor), d, s.plan || {});
        // In a shot: the very picture that was drawn and looked at, and its words.
        var inShot = pfPerformer(eng).takesShot && !d.rcamera && perf.actor === actor && perf.frame;
        pfSay(panel, 'Starting the recast…');
        api('POST', '/recast/' + pfT() + '/' + pfP(project), { actor: actor, performer: eng, scenes: [si], voice_id: d.rvoice === 'actor' ? 'actor' : 'mine', shot: inShot ? String(perf.shot || '') : '', start_frame: inShot ? perf.frame : undefined }).then(function() {
          // Started: the dialog closes and the pill at the bottom carries it
          // (Marc: "hit recast and it closed the dialog and then the status pill appears").
          var x = document.getElementById('np-picker-close');
          if (x && panel.closest && panel.closest('#studio-modal-card')) x.click();
          watchTakeStatus();
          return pfLoad(project, true).then(function() { pfRender(project, panel, kind, si); pf.wasBusy = true; pfPoll(project); });
        }).catch(function(e) { pfSay(panel, e.message || String(e), true); });
        return;
      }
      if (go === 'mine') { pfPost(project, panel, kind, si, { action: 'recording' }, 'Your recording is back on scene ' + (si + 1) + '.').then(function() { loadProject(project.project_id); }); return; }
      if (go === 'frame') { pfPost(project, panel, kind, si, { action: 'frame', actor: actor, shot: shot, location: pfWhere(d, s.plan || {}, perf) }, 'Drawing the first frame…'); return; }
      if (go === 'continue') { pfPost(project, panel, kind, si, { action: 'continue', actor: actor, from_scene: si - 1, shot: kind === 'recast' ? (d.rshot != null ? d.rshot : undefined) : shot }, 'Taking scene ' + si + '’s last frame…').then(takeOn); return; }
      if (go === 'hear') {
        pfSay(panel, 'Making the voice…');
        api('POST', '/scene-performance/' + pfT() + '/' + pfP(project) + '/' + si, { action: 'voice', actor: actor, voice_source: d.voice_source || undefined, recording_from: d.recording_from || undefined, delivery: d.delivery != null ? d.delivery : undefined }).then(function(r) {
          return pfLoad(project, true).then(function() {
            pfRender(project, panel, kind, si);
            try { if (pf.audio) pf.audio.pause(); pf.audio = new Audio(withToken(r.url)); pf.audio.play(); } catch (e) {}
          });
        }).catch(function(e) { pfSay(panel, e.message || String(e), true); });
        return;
      }
      if (go === 'draft' || go === 'final' || go === 'force') {
        var gEng = pfGenEngine(pfActor(actor));
        engine = gEng;
        pf.making[si] = { what: go === 'final' ? 'final' : gEng === 'heygen' ? 'heygen' : 'draft', at: Date.now() };
        delete pf.stageAt[si];
        pfPost(project, panel, kind, si, { action: 'perform', actor: actor, engine: engine, shot: shot, voice_source: d.voice_source || undefined, recording_from: d.recording_from || undefined,
          delivery: d.delivery != null ? d.delivery : undefined, quality: go === 'final' ? 'final' : 'draft', force: go === 'force' || undefined },
          go === 'final' ? 'Making the 1080p final…' : engine === 'heygen' ? 'HeyGen is performing it (a few minutes)…' : 'Making the draft (2-4 minutes)…');
        return;
      }
      if (go === 'cut') {
        var cs = (d.cut_shot || '').trim();
        if (!cs) { pfSay(panel, 'Say what ' + ((pfActor(actor) || {}).name || 'the actor') + ' does in the cutaway.', true); return; }
        d.cutOpen = true;
        pfPost(project, panel, kind, si, { action: 'clip', actor: actor, shot: cs, at: Number(d.cut_at) || 0, show: Number(d.cut_show) || 2, location: d.cut_where === 'elsewhere' ? '' : undefined, move: d.cut_move || undefined, camera: d.cut_camera || undefined }, 'Making the cutaway (a frame, then Seedance)…')
          .then(function() { d.cut_shot = ''; });
        return;
      }
    };
  }
  // The take slot's words for a scene the plan has a cast member perform.
  function pfSlotLabel(project, si) {
    var sb = project.storyboard || {}, sc = (sb.scenes || [])[si] || {}, own = sc.performer || {};
    var how = own.how, actor = own.actor;
    if (!actor || (how && how !== 'generate' && how !== 'recast')) return '';
    var a = pf.data && pf.data.pid === project.project_id ? pfActor(actor) : null;
    var name = (a && a.name) || String(actor).charAt(0).toUpperCase() + String(actor).slice(1);
    if (how === 'recast') return name + ' \u00b7 recast my recording';
    var perf = sc.performance || {}, vp = perf.voice_preview;
    var ready = vp && vp.actor === actor && (vp.line === undefined || vp.line === String(sc.voiceover_text || '')) && (vp.delivery || '') === (perf.delivery || '');
    if (perf.status === 'running') return name + ' \u00b7 making the take\u2026';
    return name + (ready ? ' \u00b7 voice ready \u00b7 make the take' : ' \u00b7 make the take');
  }
  // The scene's plan says how its take is made: open that source first.
  function pfDefaultSource(project, si) {
    var own = (((project.storyboard || {}).scenes || [])[si] || {}).performer || {};
    var how = own.how, actor = own.actor;
    if (how === 'generate' && actor) return 'generate';
    if (how === 'recast' && actor) return 'recast';
    return 'booth';
  }
  // Replace a scene's take: the take dialog, opened on what made this one --
  // Generate for a performance, Recast for a recast, else Record here.
  function openTakeDialog(project, si, tk) {
    var sb = ((project.storyboard || {}).scenes || [])[si] || {};
    var ai = (sb.assets || []).findIndex(function(a) { return a && a.type === 'camera_video' && a.use !== 'clip'; });
    var cast = sb.cast !== undefined ? sb.cast : project.speaker_cast;
    var start = tk && tk.performed_by ? 'generate' : cast ? 'recast' : 'booth';
    openNeedPicker(project, si, ai, { start: start });
  }
  function openNeedPicker(project, si, ai, opts) {
    var sb = ((project.storyboard || {}).scenes || [])[si]; var a = sb && (sb.assets || [])[ai];
    // A scene whose take came without a need on the board still opens the take dialog.
    if (!a && opts && opts.start) { a = { type: 'camera_video', status: 'provided', path: 'take' }; if (ai < 0) ai = 0; }
    if (!a) return;
    rvPopClose(); camPopClose(); muStop();
    var kind = NP_KIND[a.type] || a.type, have = a.status === 'provided' && a.path;
    if (a.type === 'camera_video') {
      // THE CAMERA TAKE (Marc: "why is there these buttons and there is radio
      // buttons in the body?"): one header, one row of tabs for HOW the take
      // arrives, the recorder open underneath. Soft look and the background
      // are chosen in the recorder, where they apply to the take being made;
      // a take already on the scene changes its background in Inspect.
      var lbl = sb.label ? String(sb.label).replace(/^Scene \\d+\\s*[-–—:·]\\s*/i, '') : '';
      var tk = (project.takes || []).filter(function(t) { return t.scene_index === si; }).slice(-1)[0];
      var tkDur = tk && tk.duration ? Math.round(tk.duration * 10) / 10 + ' s' : '';
      var pfStart = (opts && opts.start) || pfDefaultSource(project, si);
      studioModalOpen('<h3 class="sm-title">Camera take \u00b7 Scene ' + (si + 1) + (lbl ? ' \u00b7 ' + escHtml(lbl) : '') + '</h3>' +
        '<p class="sm-desc">' + (have ? 'A take is on this scene' + (tkDur ? ' (' + tkDur + ')' : '') + '; a new one replaces it.' : 'No take on this scene yet.') + ' Soft look and the background are set in the recorder and apply to the take you make.</p>' +
        // WHO PERFORMS IT: me (record, phone, room, upload) or a cast member
        // (recast my recording, generate with no recording) -- one dialog.
        '<div class="np-tabs np-groups">' +
          '<button class="np-btn' + (pfStart === 'booth' ? ' active' : '') + '" data-np-src="booth" data-np-scene="' + si + '" data-np-asset="' + ai + '">Record here</button>' +
          '<button class="np-btn" data-np-src="phone" data-np-scene="' + si + '" data-np-asset="' + ai + '">On your phone</button>' +
          '<button class="np-btn" data-np-src="room" data-np-scene="' + si + '" data-np-asset="' + ai + '">Across the room</button>' +
          '<button class="np-btn" data-np-scene="' + si + '" data-np-asset="' + ai + '" data-np-type="camera_video">Upload a file</button>' +
          '<button class="np-btn' + (pfStart === 'recast' ? ' active' : '') + '" data-np-src="recast" data-np-scene="' + si + '" data-np-asset="' + ai + '">Recast my recording</button>' +
          '<button class="np-btn' + (pfStart === 'generate' ? ' active' : '') + '" data-np-src="generate" data-np-scene="' + si + '" data-np-asset="' + ai + '">Generate</button>' +
        '</div><div class="np-panel" data-np-panel="' + si + '-' + ai + '" style="display:none"></div>' +
        '<div class="sm-actions"><button class="sm-btn" id="np-picker-close">Close</button></div>');
      var cardC = document.getElementById('studio-modal-card');
      bindSceneNeeds(project, cardC);
      cardC.querySelectorAll('.np-tabs .np-btn').forEach(function(b) { b.addEventListener('click', function() { cardC.querySelectorAll('.np-tabs .np-btn').forEach(function(x) { x.classList.toggle('active', x === b); }); }); });
      document.getElementById('np-picker-close').addEventListener('click', function() { muStop(); studioModalClose(); });
      npOpenPanel(project, cardC, pfStart, si, ai);
      return;
    }
    studioModalOpen('<h3 class="sm-title">' + (have ? 'Replace the ' : 'Provide the ') + escHtml(kind) + '</h3>' +
      '<p class="sm-desc">Scene ' + (si + 1) + (a.description && a.type !== 'camera_video' ? ' — “' + escHtml(a.description) + '”' : '') + '. A pick lands in the scene right away.</p>' +
      needSourcesHtml(project, si, ai) +
      '<div class="sm-actions"><button class="sm-btn" id="np-picker-close">Close</button></div>');
    var card = document.getElementById('studio-modal-card');
    bindSceneNeeds(project, card);
    document.getElementById('np-picker-close').addEventListener('click', function() { muStop(); studioModalClose(); });
    var first = (NP_SOURCES[a.type] || [])[0];
    // The make-it panel opens on its own for a search or a drawing; the
    // Recorder does NOT arm on open (Marc: "it seems to be arming itself the
    // second the dialog opens") -- the button arms, the panel just says so.
    if (first === 'find' || first === 'draw' || first === 'booth') npOpenPanel(project, card, first, si, ai);
    else if (first === 'recorder') {
      var panelR = card.querySelector('[data-np-panel="' + si + '-' + ai + '"]');
      if (panelR) { panelR.style.display = ''; panelR.dataset.src = ''; panelR.innerHTML = '<div class="np-hint">Press <b>Record with the Recorder</b> to point the Quotient Recorder at this slot, then record on the page; the file lands here on its own.</div>'; }
    }
  }
  function openNeedInEditor(si, ai) {
    openStoryboardEditor();
    setTimeout(function() {
      var btn = document.querySelector('#studio-modal-card [data-np-scene="' + si + '"][data-np-asset="' + ai + '"]');
      var row = btn && btn.closest ? btn.closest('.np-row') : null;
      if (!row) return;
      row.scrollIntoView({ block: 'center' });
      row.style.transition = 'background 600ms';
      row.style.background = 'rgb(45 99 225 / 0.12)';
      setTimeout(function() { row.style.background = ''; }, 1600);
    }, 60);
  }
  function slotRowHtml(sel) {
    var hit = needForSelection(state.currentProject, sel);
    return hit ? needSlotLineHtml(state.currentProject, hit.si, hit.ai, 'rv-pop-slot') : '';
  }
  function rvPopBuild(pop) {
    var sel = studio.sel;
    var isScene = !!(sel && (sel._isScene || sel._fullBleed));
    var keepText = '';
    var prevTa = document.getElementById('rv-pop-input');
    if (prevTa) keepText = prevTa.value || '';
    // Media selection: the element is (or wraps, or sits over) one of the
    // scene's videos -- offer the inside-that-video zoom too. Works for any
    // video in the scene (side-by-side demos, the PiP), not just the largest.
    var selVideo = (!isScene && sel) ? videoForSelection(sel) : null;
    var camRow;
    if (isScene) {
      camRow = '<button class="rv-go secondary" id="rv-pop-draw" style="flex:1 1 45%;" title="Drag on the scene to outline the region the camera should push into">⤢ Draw zoom region…</button>' +
        '<button class="rv-go secondary" id="rv-pop-pan" style="flex:1 1 45%;" title="Grab the picture and drag it to where the camera should look — release places the pan at the playhead. Pan slides at the camera’s current zoom (zoom in first; a wide camera has nowhere to pan).">↔ Pan (drag)…</button>' +
        '<button class="rv-go secondary" id="rv-pop-sound" style="flex:1 1 45%;" title="Add a sound effect (ding, thud, whoosh...) at the playhead -- it lands on the Effects lane beside the zooms.">\u{1F514} Add sound</button>' +
        '<button class="rv-go secondary" id="rv-pop-samples" style="flex:1 1 45%;" title="Open the Sample library: finished emails, posts, blogs and event pieces to drop into this scene">\u{1F5BC} Add sample</button>';
    } else {
      camRow = '<button class="rv-go secondary" id="rv-pop-zoom" style="flex:1 1 45%;" title="Push the camera toward this element so it fills the frame (at the playhead)">⤢ Zoom to this</button>' +
        (selVideo ? '<button class="rv-go secondary" id="rv-pop-zoom-inside" style="flex:1 1 45%;" title="Draw a box on ' + escAttr(videoLabelFor(selVideo)) + ' -- its footage magnifies inside its frame; everything around it stays put">⊕ Zoom inside…</button>' : '') +
        '<button class="rv-go secondary" id="rv-pop-pan" style="flex:1 1 45%;" title="Grab the picture and drag it to where the camera should look — release places the pan at the playhead. Pan slides at the camera’s current zoom (zoom in first; a wide camera has nowhere to pan).">↔ Pan (drag)…</button>' +
        (selVideo ? '<button class="rv-go secondary" id="rv-pop-pan-inside" style="flex:1 1 45%;" title="Grab ' + escAttr(videoLabelFor(selVideo)) + '’s footage and drag it within its frame — travel across a magnified recording without moving the frame. Needs a Zoom inside… first.">⊕ Pan inside…</button>' : '') +
        '<button class="rv-go secondary" id="rv-pop-rot" style="flex:1 1 45%;" title="Rotate the camera on this element at the playhead. The block edits angle, AXIS (flat spin / 3D book-turn / tilt) and a sideways shift to clear space.">↻ Rotate</button>' +
        '<button class="rv-go secondary" id="rv-pop-text" style="flex:1 1 45%;" title="Drop type-on brand text at the playhead where you clicked. Click the text afterwards to revise or remove it.">T Add text here</button>' +
        '<button class="rv-go secondary" id="rv-pop-sound" style="flex:1 1 45%;" title="Add a sound effect (ding, thud, whoosh...) at the playhead -- it lands on the Effects lane beside the zooms.">\u{1F514} Add sound</button>' +
        '<button class="rv-go secondary" id="rv-pop-samples" style="flex:1 1 45%;" title="Open the Sample library: finished emails, posts, blogs and event pieces to drop into this scene">\u{1F5BC} Add sample</button>';
    }
    // Speaker bubble selected: direct placement beats prose. Corners + sizes
    // write the component position through the PATCH route -- no LLM, instant.
    var isBubble = !isScene && sel && (sel.compId === 'camera_pip' || sel.compId === 'booth_pip');
    var isText = !isScene && sel && sel.compType === 'kinetic-text';
    var textRow = isText
      ? '<div class="sp-row"><button class="rv-go secondary" id="rv-pop-remove" style="flex:1;color:var(--destructive);border-color:var(--red-300);" title="Delete this text component">🗑 Remove this text</button></div>'
      : '';
    var bubbleRow = isBubble
      ? '<div class="sp-row" style="gap:4px;" title="Place the camera bubble">' +
          ['tl:&#8598;', 'tr:&#8599;', 'bl:&#8601;', 'br:&#8600;'].map(function(c) {
            var p = c.split(':');
            return '<button class="rv-go secondary rv-bub-corner" data-corner="' + p[0] + '" style="flex:1;">' + p[1] + '</button>';
          }).join('') +
          ['S', 'M', 'L'].map(function(s) {
            return '<button class="rv-go secondary rv-bub-size" data-size="' + s + '" style="flex:1;">' + s + '</button>';
          }).join('') +
        '</div>' +
        '<div class="sp-row" style="gap:4px;" title="Bubble shape">' +
          [['rect', '&#9645; Rect'], ['round', '&#9634; Round'], ['circle', '&#9711; Circle']].map(function(sh) {
            return '<button class="rv-go secondary rv-bub-shape" data-shape="' + sh[0] + '" style="flex:1;">' + sh[1] + '</button>';
          }).join('') +
        '</div>' +
        '<div class="sp-status">Or just drag the bubble to place it anywhere.</div>'
      : '';
    // Chapter card: an overlay on the film (an effect). Clicking the card
    // itself edits that chapter; clicking anywhere else offers "add here".
    var chapComp = null;
    var chapSceneEnt = currentSceneEntry();
    if (chapSceneEnt) (chapSceneEnt.components || []).forEach(function(c) { if (c.type === 'narration-track') chapComp = c; });
    var chapCard = !isScene && sel && sel._el && sel._el.closest && sel._el.closest('.ntrk-chapter');
    var chapRow = chapComp
      ? '<div class="sp-row"><button class="rv-go secondary" id="rv-pop-chap" style="flex:1;" title="' +
        (chapCard ? 'Rename, retime, or delete this chapter card'
          : 'Drop a chapter card at the playhead (a brief title over a dimmed frame)') + '">' +
        (chapCard ? '⚑ Edit this chapter…' : '⚑ Add chapter here…') + '</button></div>'
      : '';
    pop.innerHTML =
      '<div class="sp-head"><span class="sp-title" id="rv-pop-title"></span>' +
      '<button class="sp-x" id="rv-pop-x" title="Close (Esc)">✕</button></div>' +
      '<textarea id="rv-pop-input" placeholder="' + (isScene ? 'What should change in this scene?' : 'What should change? e.g. make this bigger, use the brand green') + '"></textarea>' +
      '<div class="sp-row">' +
        '<button class="rv-go secondary" id="rv-pop-undo" style="flex:0 0 auto;" title="Undo the last revise on this scene">Undo</button>' +
        '<button class="rv-go" id="rv-pop-go" style="flex:1;">' + (isScene ? 'Revise scene' : 'Revise') + '</button>' +
      '</div>' +
      bubbleRow +
      '<div class="sp-row" style="flex-wrap:wrap;">' + camRow + '</div>' +
      textRow +
      chapRow +
      slotRowHtml(sel) +
      '<div class="sp-status" id="rv-pop-status"></div>';
    document.getElementById('rv-pop-x').addEventListener('click', rvPopClose);
    var slotBtn = document.getElementById('rv-pop-slot');
    if (slotBtn) slotBtn.addEventListener('click', function() { openNeedPicker(state.currentProject, parseInt(slotBtn.dataset.si, 10), parseInt(slotBtn.dataset.ai, 10)); });
    document.getElementById('rv-pop-go').addEventListener('click', rvPopGo);
    document.getElementById('rv-pop-undo').addEventListener('click', studioUndo);
    var zb = document.getElementById('rv-pop-zoom');
    if (zb) zb.addEventListener('click', zoomToSelection);
    var zi = document.getElementById('rv-pop-zoom-inside');
    if (zi) zi.addEventListener('click', zoomInsideSelection);
    var pb = document.getElementById('rv-pop-pan');
    if (pb) pb.addEventListener('click', panDragStart);
    var pib = document.getElementById('rv-pop-pan-inside');
    if (pib) pib.addEventListener('click', panInsideSelection);
    var rb = document.getElementById('rv-pop-rot');
    if (rb) rb.addEventListener('click', rotateToSelection);
    var tb = document.getElementById('rv-pop-text');
    if (tb) tb.addEventListener('click', addTextAtPlayhead);
    var sndb = document.getElementById('rv-pop-sound');
    if (sndb) sndb.addEventListener('click', function() { rvPopClose(); sfxAddAtPlayhead(sndb); });
    var smpb = document.getElementById('rv-pop-samples');
    if (smpb) smpb.addEventListener('click', function() { rvPopClose(); if (state.currentProject) openSamplesCard(state.currentProject); });
    var rmb = document.getElementById('rv-pop-remove');
    if (rmb) rmb.addEventListener('click', removeSelectedComponent);
    var db = document.getElementById('rv-pop-draw');
    if (db) db.addEventListener('click', function() {
      rvPopClose();
      studioStatus('Drag on the scene to draw the zoom region (Esc cancels).', '');
      if (els.camHint) els.camHint.textContent = 'Drag on the scene to draw the zoom region (Esc cancels).';
    });
    if (isBubble) {
      pop.querySelectorAll('.rv-bub-corner').forEach(function(b) {
        b.addEventListener('click', function() { bubblePlace(sel.compId, b.getAttribute('data-corner'), null); });
      });
      pop.querySelectorAll('.rv-bub-size').forEach(function(b) {
        b.addEventListener('click', function() { bubblePlace(sel.compId, null, b.getAttribute('data-size')); });
      });
      pop.querySelectorAll('.rv-bub-shape').forEach(function(b) {
        b.addEventListener('click', function() { bubbleShape(sel.compId, b.getAttribute('data-shape')); });
      });
    }
    var chapBtn = document.getElementById('rv-pop-chap');
    if (chapBtn && chapComp) chapBtn.addEventListener('click', function() {
      var si2 = state.currentSceneIndex;
      var idx = -1;
      if (chapCard) {
        // Which chapter is the card showing? The one whose window covers the
        // playhead; fall back to the nearest by start time.
        var tl0 = (state.masterTime || 0) - sceneStartFor(si2);
        var chsA = (chapComp.data && chapComp.data.chapters) || [];
        chsA.forEach(function(c3, i3) {
          var hold = (typeof c3.dur === 'number' && c3.dur >= 0.5) ? c3.dur : 2.2;
          if (tl0 >= c3.at - 0.3 && tl0 <= c3.at + hold + 0.6) idx = i3;
        });
        if (idx < 0 && chsA.length) {
          var bd = 1e9;
          chsA.forEach(function(c3, i3) { var d0 = Math.abs(c3.at - tl0); if (d0 < bd) { bd = d0; idx = i3; } });
        }
      }
      rvPopClose();
      chapPopOpen(si2, chapComp.id, idx, null);
    });
    var ta = document.getElementById('rv-pop-input');
    ta.value = keepText;
    ta.addEventListener('keydown', function(e) {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); rvPopGo(); }
    });
  }

  // "Zoom to this": a whole-scene camera push whose box is auto-fitted to the
  // selected element's on-screen rect (with breathing room), at the playhead.
  function zoomToSelection() {
    var sel = studio.sel;
    var si = state.currentSceneIndex;
    var scene = currentSceneEntry();
    if (!sel || !sel._el || sel._isScene || !scene) return;
    var r;
    try { r = sel._el.getBoundingClientRect(); } catch (e) { return; }
    if (!r || r.width < 4 || r.height < 4) { studioStatus('That element has no visible box to zoom to.', 'warn'); return; }
    var cw = parseInt(els.previewIframe.width, 10) || 1920;
    var ch = parseInt(els.previewIframe.height, 10) || 1080;
    var w = Math.min(100, (r.width / cw) * 100 * 1.15);
    var h = Math.min(100, (r.height / ch) * 100 * 1.15);
    if (w >= 96 && h >= 96) { studioStatus('This element already fills the frame \\u2014 draw a smaller region instead.', 'warn'); return; }
    var dur = scene.duration_seconds || 5;
    var at = Math.max(0, Math.min(dur - 0.2, (state.masterTime || 0) - sceneStartFor(si)));
    var move = {
      at: Math.round(at * 10) / 10,
      type: 'zoom',
      x: Math.round(((r.left + r.width / 2) / cw) * 100),
      y: Math.round(((r.top + r.height / 2) / ch) * 100),
      w: Math.round(Math.max(6, w)),
      h: Math.round(Math.max(6, h)),
      duration: 0.8,
      hold: 1.5,
      'return': true,
    };
    var moves = (scene.camera_moves || []).slice();
    moves.push(move);
    rvPopClose();
    saveCameraMovesForScene(si, moves);
  }

  // Shared: the selected element's focal point + scene-local playhead time,
  // or null (with a status message) when there is nothing to aim at.
  function camMoveBasis() {
    var sel = studio.sel;
    var si = state.currentSceneIndex;
    var scene = currentSceneEntry();
    if (!sel || !sel._el || sel._isScene || !scene) return null;
    var r;
    try { r = sel._el.getBoundingClientRect(); } catch (e) { return null; }
    if (!r || r.width < 4 || r.height < 4) { studioStatus('That element has no visible box to aim the camera at.', 'warn'); return null; }
    var cw = parseInt(els.previewIframe.width, 10) || 1920;
    var ch = parseInt(els.previewIframe.height, 10) || 1080;
    var dur = scene.duration_seconds || 5;
    return {
      si: si, scene: scene,
      at: Math.round(Math.max(0, Math.min(dur - 0.2, (state.masterTime || 0) - sceneStartFor(si))) * 10) / 10,
      x: Math.round(((r.left + r.width / 2) / cw) * 100),
      y: Math.round(((r.top + r.height / 2) / ch) * 100),
    };
  }

  // "Pan": grab-the-picture drag. The button ARMS pan mode; the user then
  // drags the preview footage to where the camera should look (maps
  // convention: the picture follows the cursor) and releases to drop a pan
  // block at the playhead. A pan NEVER zooms -- it is pure translation at
  // whatever zoom the camera holds when it fires, so the saved move carries
  // no scale and a wide (1x) camera has nothing to pan (the grab says so).
  function panDragStart() {
    var scene = currentSceneEntry();
    if (!scene) return;
    if (state.playing) togglePlay(); // pan is placed on a paused frame
    studio.panMode = true;
    studio.panInside = null;
    rvPopClose();
    try {
      var docP = els.previewIframe.contentDocument;
      if (docP && docP.body) docP.body.style.cursor = 'grab';
    } catch (eP) {}
    studioStatus('↔ Grab the picture and drag it to where the camera should look — release places the pan (Esc cancels). Pan slides at the camera’s current zoom.', '');
    if (els.camHint) els.camHint.textContent = 'Drag the picture; release places the pan. Esc cancels.';
  }

  // "Pan inside": zoom-inside's sibling. Same grab-drag, aimed at the
  // FOOTAGE living inside the selected video's frame instead of the whole
  // stage -- travel across a magnified recording without moving its frame.
  // Meaningful only after a Zoom inside… has magnified the footage; the
  // grab says so otherwise.
  function panInsideSelection() {
    var sel = studio.sel;
    if (!sel) return;
    var vid = videoForSelection(sel);
    if (!vid) { studioStatus('No video under this selection to pan inside.', 'warn'); return; }
    if (state.playing) togglePlay();
    studio.panMode = true;
    studio.panInside = { target: videoTargetFor(vid), label: videoLabelFor(vid) };
    rvPopClose();
    try {
      var docP2 = els.previewIframe.contentDocument;
      if (docP2 && docP2.body) docP2.body.style.cursor = 'grab';
    } catch (eP2) {}
    var hintP = '⊕ Grab ' + videoLabelFor(vid) + '’s footage and drag it — release places the inside-pan (Esc cancels).';
    studioStatus(hintP, '');
    if (els.camHint) els.camHint.textContent = hintP;
  }

  // "Rotate": tilt the rig on the selected element. Angle is a taste knob --
  // 8 degrees reads as intent without seasickness; edit it on the block.
  function rotateToSelection() {
    var b = camMoveBasis();
    if (!b) return;
    var move = { at: b.at, type: 'rotate', x: b.x, y: b.y, angle: 8, duration: 0.8, hold: 1.5, 'return': true };
    var moves = (b.scene.camera_moves || []).slice();
    moves.push(move);
    rvPopClose();
    saveCameraMovesForScene(b.si, moves);
  }

  // "Add text here": text is a PRIMITIVE, not a camera trick -- a real
  // kinetic-text component dropped at the playhead where the user clicked.
  // Being a component, the existing tools take over from there: click it to
  // revise ("make it bigger", "change the words") or remove it; compose it
  // freely with a 3D rotate to build the aside-style beat.
  function addTextAtPlayhead() {
    var sel = studio.sel;
    var si = state.currentSceneIndex;
    var scene = currentSceneEntry();
    var p = state.currentProject;
    if (!scene || !p) return;
    var cw = parseInt(els.previewIframe.width, 10) || 1920;
    var cx = 25; var cy = 40; // default: left third, upper-middle
    try {
      if (sel && sel._el) {
        var r = sel._el.getBoundingClientRect();
        cx = Math.round(((r.left + r.width / 2) / cw) * 100);
        cy = Math.round(((r.top + r.height / 2) / (parseInt(els.previewIframe.height, 10) || 1080)) * 100);
      }
    } catch (e0) {}
    var dur = scene.duration_seconds || 5;
    var at = Math.round(Math.max(0, Math.min(dur - 0.5, (state.masterTime || 0) - sceneStartFor(si))) * 10) / 10;
    var comp = {
      id: 'text_' + Date.now().toString(36),
      type: 'kinetic-text',
      z_index: 60,
      position: { x: Math.max(2, Math.min(60, cx - 18)) + '%', y: Math.max(5, Math.min(70, cy - 12)) + '%', width: '36%', height: '30%' },
      data: { text: 'Your words here', entrance: 'type-on', at: at },
    };
    rvPopClose();
    api('POST', '/projects/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(p.project_id) +
        '/scenes/' + encodeURIComponent(scene.id) + '/components', { component: comp })
      .then(function(r) {
        if (!r || r.ok === false) { studioStatus('Add text failed: ' + ((r && r.error) || 'unknown'), 'err'); return; }
        if (r.scene) { p.scenes[si] = r.scene; }
        studioStatus('T Text added at ' + at.toFixed(1) + 's — click it to revise the words, style or timing; the popover offers Remove.', 'ok');
        startCompositePreview(p, { time: state.masterTime, sceneIndex: si });
      })
      .catch(function(e) { studioStatus('Add text failed: ' + e.message, 'err'); });
  }

  // Selected text components get a direct Remove (revise handles the rest).
  function removeSelectedComponent() {
    var sel = studio.sel;
    var si = state.currentSceneIndex;
    var scene = currentSceneEntry();
    var p = state.currentProject;
    if (!sel || !sel.compId || !scene || !p) return;
    api('DELETE', '/projects/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(p.project_id) +
        '/scenes/' + encodeURIComponent(scene.id) + '/components/' + encodeURIComponent(sel.compId), null)
      .then(function(r) {
        if (!r || r.ok === false) { studioStatus('Remove failed: ' + ((r && r.error) || 'unknown'), 'err'); return; }
        scene.components = (scene.components || []).filter(function(c) { return c.id !== sel.compId; });
        rvPopClose();
        studioStatus('Removed ✓ reloading preview…', 'ok');
        startCompositePreview(p, { time: state.masterTime, sceneIndex: si });
      })
      .catch(function(e) { studioStatus('Remove failed: ' + e.message, 'err'); });
  }

  // "Zoom inside": arm the draw gesture scoped to the selected video. The
  // user outlines the region; the confirm popover opens with "inside <video>"
  // pre-checked so the zoom targets that video's content, not the scene.
  function zoomInsideSelection() {
    var sel = studio.sel;
    if (!sel) return;
    var vid = videoForSelection(sel);
    if (!vid) { studioStatus('No video under this selection to zoom inside.', 'warn'); return; }
    studio.pendingInside = { target: videoTargetFor(vid), label: videoLabelFor(vid), checked: true };
    rvPopClose();
    var hint = 'Draw a box on ' + videoLabelFor(vid) + ' to zoom into (Esc cancels).';
    studioStatus(hint, '');
    if (els.camHint) els.camHint.textContent = hint;
  }

  function rvPopGo() {
    studioRevise();
  }

  function rvPopSetBusy(busy) {
    ['rv-pop-go', 'rv-pop-undo', 'rv-pop-input', 'rv-pop-zoom', 'rv-pop-draw'].forEach(function(id) {
      var el = document.getElementById(id); if (el) el.disabled = busy;
    });
  }

  function rvPopShow() {
    var pop = document.getElementById('rv-pop');
    var sel = studio.sel;
    if (!pop || !sel) return;
    rvPopBuild(pop);
    var label = sel._label || sel.compType || sel.tagName || 'element';
    document.getElementById('rv-pop-title').innerHTML = '<b>' + escHtml(label) + '</b>' +
      (!sel._isScene && sel.text ? ' \\u2014 \\u201c' + escHtml(sel.text.slice(0, 40)) + '\\u201d' : '');
    rvPopSetBusy(!!studio.busy);
    rvPopSyncScope();
    pop.style.display = 'block';
    rvPopPosition();
    var ta = document.getElementById('rv-pop-input');
    if (ta) ta.focus();
  }

  function rvPopSyncScope() {
    var e1 = document.getElementById('rv-pop-scope-el'), e2 = document.getElementById('rv-pop-scope-scene');
    if (e1) e1.classList.toggle('active', studio.scope === 'element');
    if (e2) e2.classList.toggle('active', studio.scope === 'scene');
  }

  // Anchor the popover next to the selected element: the element's rect is in
  // iframe content coordinates (1920x1080), scaled to the on-screen iframe box.
  function rvPopPosition() {
    var pop = document.getElementById('rv-pop');
    var sel = studio.sel;
    if (!pop || !sel || !sel._el) return;
    var ifr = els.previewIframe;
    var rect = ifr.getBoundingClientRect();
    var sxr = rect.width / (ifr.width || 1920), syr = rect.height / (ifr.height || 1080);
    var pw = pop.offsetWidth || 320, ph = pop.offsetHeight || 170;
    if (sel._isScene) {
      // Scene selection has no meaningful anchor rect -- center over the stage.
      pop.style.left = Math.max(8, rect.left + rect.width / 2 - pw / 2) + 'px';
      pop.style.top = Math.max(8, rect.top + rect.height / 2 - ph / 2) + 'px';
      return;
    }
    var r = null;
    try { r = sel._el.getBoundingClientRect(); } catch (e) {}
    var cx = rect.left + (r ? (r.left + r.width / 2) * sxr : rect.width / 2);
    var x = Math.max(8, Math.min(cx - pw / 2, window.innerWidth - pw - 8));
    var y = rect.top + (r ? r.bottom * syr : rect.height) + 10;
    if (y + ph > window.innerHeight - 8) {
      y = rect.top + (r ? r.top * syr : 0) - ph - 10;
      if (y < 8) y = Math.max(8, window.innerHeight - ph - 8);
    }
    pop.style.left = x + 'px';
    pop.style.top = y + 'px';
  }

  // Keep the persistent selection box on the selected element (if it's in the
  // currently attached doc and still on screen).
  function studioPositionSel() {
    var s = studio.selBox;
    if (!s) return;
    var sel = studio.sel;
    if (!sel || !sel._el || sel._doc !== studio.boxDoc || !sel._el.isConnected || !studio.boxRect) {
      s.style.display = 'none';
      return;
    }
    var b = studio.boxRect(sel._el);
    if (b.w < 1 || b.h < 1) { s.style.display = 'none'; return; }
    s.style.left = b.left + 'px'; s.style.top = b.top + 'px';
    s.style.width = b.w + 'px'; s.style.height = b.h + 'px';
    s.style.display = 'block';
  }

  function studioSetScope(scope) {
    // Scope is implied by the selection now (element vs scene); no toggles.
    studio.scope = scope;
  }

  function studioShowCtx(x, y) {
    var m = document.getElementById('studio-ctx');
    m.innerHTML = '';
    function item(label, fn) { var b = document.createElement('button'); b.textContent = label; b.onclick = function() { m.style.display = 'none'; fn(); }; m.appendChild(b); }
    item('Revise this element\\u2026', function() { studioSetScope('element'); rvPopShow(); });
    item('Revise whole scene\\u2026', function() { studioSetScope('scene'); rvPopShow(); });
    var hit = needForSelection(state.currentProject, studio.sel);
    if (hit) {
      var have = hit.need.status === 'provided' && hit.need.path;
      item((have ? 'Replace the ' : 'Provide the ') + (NP_KIND[hit.need.type] || hit.need.type) + '\\u2026', function() { openNeedPicker(state.currentProject, hit.si, hit.ai); });
    }
    var sep = document.createElement('div'); sep.className = 'ctx-sep'; m.appendChild(sep);
    item('Cancel', function() {});
    m.style.left = Math.max(4, Math.min(x, window.innerWidth - 190)) + 'px';
    m.style.top = Math.max(4, Math.min(y, window.innerHeight - 130)) + 'px';
    m.style.display = 'block';
  }
  document.addEventListener('click', function() { var m = document.getElementById('studio-ctx'); if (m) m.style.display = 'none'; });

  function studioBusyOverlay(on, label) {
    var sel = studio.sel; if (!sel || !sel._doc) return;
    var doc = sel._doc, ov = doc.getElementById('__studio_busy');
    if (!on) { if (ov) ov.remove(); return; }
    if (!ov) { ov = doc.createElement('div'); ov.id = '__studio_busy'; doc.body.appendChild(ov); }
    var left = 0, top = 0, w = (doc.documentElement.clientWidth || 1920), h = (doc.documentElement.clientHeight || 1080);
    if (studio.scope === 'element' && sel._el) {
      var r = sel._el.getBoundingClientRect();
      var sx = (doc.documentElement.scrollLeft || 0), sy = (doc.documentElement.scrollTop || 0);
      left = r.left + sx; top = r.top + sy; w = r.width; h = r.height;
    }
    ov.style.cssText = 'position:absolute;left:' + left + 'px;top:' + top + 'px;width:' + w + 'px;height:' + h + 'px;z-index:2147483647;display:flex;align-items:center;justify-content:center;background:rgba(10,12,24,0.55);backdrop-filter:blur(2px);color:#fff;font:600 18px sans-serif;border-radius:6px;';
    ov.textContent = label || 'Revising\\u2026';
  }

  var _toastTimer = null;
  function studioStatus(msg, cls) {
    // Toast (the bottom status lines are gone) + mirror into the revise
    // popover when it's open.
    var t = document.getElementById('studio-toast');
    if (t) {
      t.className = (cls ? cls + ' ' : '') + (msg ? 'show' : '');
      t.textContent = msg;
      if (_toastTimer) clearTimeout(_toastTimer);
      if (msg) _toastTimer = setTimeout(function() { t.className = ''; }, cls === 'err' ? 8000 : 4500);
    }
    var ps = document.getElementById('rv-pop-status');
    if (ps) {
      ps.className = 'sp-status rv-status' + (cls ? ' ' + cls : '');
      ps.textContent = msg;
    }
  }

  // Re-fetch the composite and actually re-render it (hot-swap), preserving time.
  function studioReload() {
    var p = state.currentProject; if (!p) return;
    var idx = state.currentSceneIndex;
    // Remember where the playhead was so we can land back on a CONTENT-VISIBLE
    // frame after the swap (seeking to a scene's first frame shows blank because
    // the GSAP intro animations start everything at opacity:0 / off-screen).
    var keepTime = state.masterTime || 0;
    // Clear stale selection (the old element is gone after a re-render).
    studio.sel = null;
    if (studio.selBox) studio.selBox.style.display = 'none';
    rvPopClose();
    loadComposite(p).then(function() {
      // CRITICAL: document.write reuses the iframe window, so the PREVIOUS
      // document's __MP_READY/__MP_TIMELINE are still set when we rewrite.
      // Without clearing them, waitForCompositeReady can fire against the OLD
      // (now-detached) timeline; we then seek a dead timeline and the new
      // composite sits at master-time 0 (the blank intro frame). Clear first so
      // we wait for the genuinely-new document. (This is why loadProject — which
      // runs against a fresh iframe — works but a re-load went blank.)
      try {
        var w0 = els.previewIframe.contentWindow;
        if (w0) { w0.__MP_READY = false; w0.__MP_TIMELINE = null; w0.__MP_SCENE_META = null; }
      } catch (e) {}
      if (!initComposite()) { console.warn('[studio] reload: no composite html'); return; }
      waitForCompositeReady(function(masterTl) {
        console.log('[studio] reload ready; timeline=', !!masterTl);
        // Re-attach selection to the fresh document (defensive; the write hook
        // may have run before the body was ready).
        try { var d = els.previewIframe.contentDocument; if (d) studioAttach(d); } catch (e) {}
        // Mirror loadProject's reveal sequence so the swapped scene is actually
        // shown (without it the wrapper stays hidden / buffer overlay sticks and
        // the canvas reads as blank after a revise).
        var si = idx >= 0 ? idx : 0;
        state.currentSceneIndex = si;
        state.currentComponentIndex = -1;
        if (p.scenes && p.scenes[si]) state.duration = p.scenes[si].duration_seconds || 0;
        updateActiveScene(si);
        renderLayers();
        updateSceneIndicator();
        // Compute a settled, content-visible time inside the revised scene:
        // prefer the user's prior playhead, but never the blank intro frame.
        var meta = null;
        try { meta = els.previewIframe.contentWindow.__MP_SCENE_META; } catch (e) {}
        var sceneStart = (meta && meta[si]) ? meta[si].start : sceneOffset(si);
        var sceneDur = (p.scenes && p.scenes[si]) ? (p.scenes[si].duration_seconds || 0) : 0;
        var settled = sceneStart + Math.min(0.6, sceneDur > 0 ? sceneDur * 0.4 : 0.6);
        var target = Math.max(keepTime, settled);
        if (sceneDur > 0) target = Math.min(target, sceneStart + sceneDur - 0.05);
        console.log('[studio] reload seek: scene', si, 'start', sceneStart, 'target', target, 'keepTime', keepTime);
        if (masterTl) { masterTl.time(target); masterTl.pause(); }
        state.masterTime = target;
        els.slider.value = state.totalDuration > 0 ? Math.round((target / state.totalDuration) * 1000) : 0;
        updateTimeDisplay(target);
        els.previewPlaceholder.style.display = 'none';
        els.previewWrapper.style.display = '';
        els.bufferOverlay.style.display = 'flex';
        waitForMediaReady().then(function() {
          els.slider.disabled = false;
          els.playBtn.disabled = false;
          els.bufferOverlay.style.display = 'none';
          // Re-assert the settled frame after media is ready (a late-loading
          // video can reset the GSAP render; keep the content visible).
          if (masterTl) { masterTl.time(target); masterTl.pause(); }
        });
      });
    });
  }

  function studioRevise() {
    if (studio.busy) return;
    var ta = document.getElementById('rv-pop-input');
    var instruction = ((ta && ta.value) || '').trim();
    if (!instruction) { studioStatus('Type what to change first.', 'warn'); return; }
    var sceneId = (studio.sel && studio.sel.sceneId) || studioCurrentSceneId();
    if (!sceneId) { studioStatus('Select an element or load a scene first.', 'warn'); return; }
    var p = state.currentProject;
    if (!p) { studioStatus('Load a project first.', 'warn'); return; }
    var element = (studio.scope === 'element' && studio.sel) ? {
      tagName: studio.sel.tagName, classList: studio.sel.classList, text: studio.sel.text,
      outerHTMLSnippet: studio.sel.outerHTMLSnippet, compType: studio.sel.compType,
      // compId routes speaker-film revises to the clicked LIBRARY component's
      // data (those scenes have no codegen source; without it the server 400s).
      compId: studio.sel.compId
    } : undefined;

    studio.busy = true;
    rvPopSetBusy(true);
    studioToggleControls(true);
    studioStatus('Revising\\u2026 (' + (studio.scope === 'scene' ? 'whole scene' : 'element') + ')', '');
    studioBusyOverlay(true);

    function done() {
      studio.busy = false;
      rvPopSetBusy(false);
      studioToggleControls(false);
      studioBusyOverlay(false);
    }
    api('POST', '/revise/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(p.project_id),
        { scene_id: sceneId, instruction: instruction, element: element })
      .then(function(res) {
        done();
        console.log('[studio] revise response:', res);
        if (!res || res.ok === false) { studioStatus('Failed: ' + ((res && res.error) || 'unknown'), 'err'); return; }
        var defs = res.defects || [];
        var geo = res.layout_warnings || [];
        var n = res.blocks_applied != null ? res.blocks_applied : (res.blocksApplied || 0);
        var full = res.full_rewrite != null ? res.full_rewrite : res.fullRewrite;
        // Always report how much actually changed at the source so a no-op
        // (0 edits) is visible rather than reading as "nothing happened".
        var edits = full ? 'rewrote scene' : (n + ' edit' + (n === 1 ? '' : 's'));
        if (n === 0 && !full) {
          studioStatus('No change applied \\u2014 the revise did not match anything. Try rephrasing, or use Regenerate scene.', 'warn');
        } else if (geo.length) {
          // The patch was applied but the browser refused part of it -- that
          // is the "revise said ok but nothing changed on screen" trap.
          studioStatus('Applied (' + edits + ') but part did NOT take effect: ' + geo.join(' | '), 'warn');
        } else if (defs.length) {
          studioStatus('Updated (' + edits + ') \\u26a0 ' + defs.length + ' issue(s): ' + defs.map(function(d) { return d.detail; }).join('; '), 'warn');
        } else {
          studioStatus('Updated \\u2713 (' + edits + ')', 'ok');
        }
        var pi = document.getElementById('rv-pop-input'); if (pi) pi.value = '';
        studioReload();
      })
      .catch(function(e) { done(); studioStatus('Error: ' + e.message, 'err'); });
  }

  function studioUndo() {
    if (studio.busy) return;
    var sceneId = (studio.sel && studio.sel.sceneId) || studioCurrentSceneId();
    if (!sceneId) { studioStatus('Select a scene first.', 'warn'); return; }
    var p = state.currentProject; if (!p) { studioStatus('Load a project first.', 'warn'); return; }
    studio.busy = true;
    rvPopSetBusy(true);
    studioToggleControls(true);
    studioStatus('Undoing\\u2026', '');
    function done() {
      studio.busy = false;
      rvPopSetBusy(false);
      studioToggleControls(false);
    }
    api('POST', '/revise/undo/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(p.project_id), { scene_id: sceneId })
      .then(function(res) {
        done();
        if (!res || res.ok === false) { studioStatus('Undo failed: ' + ((res && res.error) || 'unknown'), 'err'); return; }
        if (!res.restored) { studioStatus('Nothing to undo.', 'warn'); return; }
        var rem = res.remaining || 0;
        studioStatus('Reverted \\u2713 (' + rem + ' earlier revision' + (rem === 1 ? '' : 's') + ' left)', 'ok');
        studioReload();
      })
      .catch(function(e) { done(); studioStatus('Error: ' + e.message, 'err'); });
  }

  // Storyboard statuses go to the same toast (its panel is gone).
  function sbStatus(msg, cls) {
    studioStatus(msg, cls);
  }

  // ── Studio modal (storyboard editor + regenerate progress) ──
  function studioModalOpen(html) {
    var card = document.getElementById('studio-modal-card');
    var back = document.getElementById('studio-modal');
    if (!card || !back) return;
    card.innerHTML = html;
    back.style.display = 'flex';
  }
  function studioModalClose() {
    var back = document.getElementById('studio-modal');
    if (back) back.style.display = 'none';
  }

  // Enable/disable every scene-mutating control at once (popover + modal).
  function studioToggleControls(disabled) {
    ['rv-pop-go', 'rv-pop-undo', 'rv-pop-input', 'sm-save', 'sm-regen'].forEach(function(id) {
      var b = document.getElementById(id); if (b) b.disabled = disabled;
    });
  }

  // Open the roomy storyboard editor dialog (the scene's full storyboard entry).
  function openStoryboardEditor() {
    var sceneId = (studio.sel && studio.sel.sceneId) || studioCurrentSceneId();
    if (!sceneId) { sbStatus('Select or load a scene first.', 'warn'); return; }
    var b = studio.sb || {};
    // Critique verdict lives here now (the bottom panel is gone): what
    // shipped and why, so defects can be targeted with Revise/Regenerate.
    var qualityHtml = '';
    if (b.quality) {
      var q = b.quality;
      var qcls = q.passed ? 'qb-pass' : 'qb-warn';
      var qhead = q.passed
        ? '\\u2713 Passed critique clean (score ' + q.score + ', ' + q.attempts + ' attempt' + (q.attempts === 1 ? '' : 's') + ')'
        : '\\u26a0 Shipped with ' + (q.unresolved_defects || []).length + ' unresolved defect' + ((q.unresolved_defects || []).length === 1 ? '' : 's') + ' (score ' + q.score + ', ' + q.attempts + ' attempt' + (q.attempts === 1 ? '' : 's') + ')';
      qualityHtml = '<div class="sb-quality-block ' + qcls + '"><div class="sb-quality-head ' + qcls + '">' + qhead + '</div>' +
        (q.unresolved_defects || []).map(function(d) { return '<div class="sb-quality-defect">\\u2022 ' + escHtml(d) + '</div>'; }).join('') +
        '</div>';
    }
    var html =
      '<h3 class="sm-title">Scene storyboard</h3>' +
      '<p class="sm-desc">Save keeps your edits; Regenerate rebuilds the scene from scratch (slow) to fulfill this storyboard.</p>' +
      qualityHtml +
      '<div class="sm-field"><label>Purpose</label><textarea id="sm-purpose" placeholder="What this scene communicates">' + escHtml(b.purpose || '') + '</textarea></div>' +
      '<div class="sm-field"><label>Script (voiceover / on-screen)</label><textarea id="sm-script" placeholder="The narration or on-screen copy">' + escHtml(b.script || '') + '</textarea></div>' +
      '<div class="sm-field"><label>Visual notes (the WORLD: setting, layers, what persists)</label><textarea id="sm-visual" style="min-height:130px;" placeholder="Layout, motion, imagery, hierarchy">' + escHtml(b.visual_notes || '') + '</textarea></div>' +
      '<div class="sm-field"><label>Beats (what HAPPENS, in order \\u2014 one thought per beat)</label>' +
        '<div class="sm-beat-head"><span>Label</span><span>Secs</span><span>Action</span><span>Voiceover</span><span></span></div>' +
        '<div id="sm-beat-rows"></div>' +
        '<div><button type="button" class="sm-btn" id="sm-beat-add">+ Add beat</button><span class="sm-beat-total" id="sm-beat-total"></span></div>' +
      '</div>' +
      '<div class="sm-row2">' +
        '<div class="sm-field"><label>Duration (seconds)</label><input id="sm-duration" type="number" min="1" step="0.5" value="' + escAttr('' + (b.duration_seconds || '')) + '"></div>' +
        '<div class="sm-field"><label>B-roll search</label><input id="sm-broll" type="text" placeholder="e.g. team collaborating in office" value="' + escAttr(b.broll_query || '') + '"></div>' +
      '</div>' +
      '<div class="sm-field"><label>Hero image prompt</label><input id="sm-hero" type="text" placeholder="AI background image (leave blank if using b-roll)" value="' + escAttr(b.hero_image || '') + '"></div>' +
      '<div class="sm-field"><label>Components (comma-separated)</label><input id="sm-components" type="text" placeholder="e.g. cta-card, stat-grid" value="' + escAttr(boardCompNames(b.components).join(', ')) + '"></div>' +
      (function() {
        var p = state.currentProject; if (!p || !p.scenes) return '';
        var si = p.scenes.findIndex(function(x) { return x.id === sceneId; });
        return si >= 0 ? sceneNeedsHtml(p, si) : '';
      })() +
      '<div class="sm-status" id="sm-edit-status"></div>' +
      '<div class="sm-actions">' +
        '<button class="sm-btn" id="sm-cancel">Cancel</button>' +
        '<button class="sm-btn" id="sm-regen" title="Rebuild this scene from scratch (storyboard builder + generate + critique). Slow.">Regenerate scene</button>' +
        '<button class="sm-btn primary" id="sm-save">Save storyboard</button>' +
      '</div>';
    studioModalOpen(html);
    wireBeatEditor(b.beats || []);
    if (state.currentProject) bindSceneNeeds(state.currentProject);
    document.getElementById('sm-cancel').addEventListener('click', studioModalClose);
    document.getElementById('sm-save').addEventListener('click', function() { saveStoryboardFromModal(sceneId); });
    document.getElementById('sm-regen').addEventListener('click', function() { studioRegenerate(); });
  }

  function modalVal(id) { var el = document.getElementById(id); return el ? (el.value || '') : ''; }

  function saveStoryboardFromModal(sceneId) {
    var p = state.currentProject; if (!p) return;
    var durRaw = modalVal('sm-duration').trim();
    var bodyS = {
      scene_id: sceneId,
      purpose: modalVal('sm-purpose'),
      script: modalVal('sm-script'),
      visual_notes: modalVal('sm-visual'),
      broll_query: modalVal('sm-broll'),
      hero_image: modalVal('sm-hero'),
      components: boardCompsFromNames(
        modalVal('sm-components').split(',').map(function(c) { return c.trim(); }).filter(Boolean),
        (studio.sb && studio.sb.components) || []),
      beats: readBeatRowsForSave(),
    };
    if (durRaw && !isNaN(parseFloat(durRaw))) bodyS.duration_seconds = parseFloat(durRaw);
    var st = document.getElementById('sm-edit-status');
    var saveBtn = document.getElementById('sm-save'); if (saveBtn) saveBtn.disabled = true;
    if (st) { st.className = 'sm-status'; st.textContent = 'Saving\\u2026'; }
    api('POST', '/storyboard-scene/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(p.project_id), bodyS)
      .then(function(res) {
        if (!res || res.ok === false) {
          if (st) { st.className = 'sm-status err'; st.textContent = 'Save failed: ' + ((res && res.error) || 'unknown'); }
          if (saveBtn) saveBtn.disabled = false;
          return;
        }
        // Keep the in-memory storyboard in sync so it survives scene switches without reload.
        var idx = p.scenes ? p.scenes.findIndex(function(s) { return s.id === sceneId; }) : -1;
        if (idx >= 0 && res.scene) {
          if (!p.storyboard) p.storyboard = { narrative: '', scenes: [], audio: {}, estimated_duration: 0 };
          if (!p.storyboard.scenes) p.storyboard.scenes = [];
          p.storyboard.scenes[idx] = res.scene;
        }
        var keptQuality = studio.sb && studio.sb.quality;
        studio.sb = storyboardSceneToFields(res.scene);
        studio.sb.quality = keptQuality || null;
        renderStoryboardPreview();
        studioModalClose();
        sbStatus('Storyboard saved \\u2713', 'ok');
      })
      .catch(function(e) {
        if (st) { st.className = 'sm-status err'; st.textContent = 'Error: ' + e.message; }
        if (saveBtn) saveBtn.disabled = false;
      });
  }

  // Regenerate the whole scene from scratch (heavy storyboard builder+generate+critique
  // pipeline, run as an async job) to fulfill the storyboard, with a
  // prominent progress dialog. Unlike Revise (a surgical patch), this rebuilds
  // a broken or empty scene.
  function studioRegenerate() {
    if (studio.busy) return;
    var sceneId = (studio.sel && studio.sel.sceneId) || studioCurrentSceneId();
    if (!sceneId) { sbStatus('Select or load a scene first.', 'warn'); return; }
    var p = state.currentProject; if (!p) { sbStatus('Load a project first.', 'warn'); return; }
    if (!window.confirm('Rebuild this entire scene from scratch? This replaces the current scene and can take a minute or two.')) return;

    studio.busy = true;
    studioToggleControls(true);

    var startedAt = Date.now();
    studioModalOpen(
      '<h3 class="sm-title">Regenerating scene</h3>' +
      '<p class="sm-desc">Rebuilding from the storyboard: storyboard builder \\u2192 generate \\u2192 critique. You can hide this \\u2014 it keeps running in the background.</p>' +
      '<div class="sm-progress-bar"><div class="sm-progress-fill" id="sm-fill" style="width:5%"></div></div>' +
      '<div class="sm-phase" id="sm-phase">Starting\\u2026</div>' +
      '<div class="sm-sub" id="sm-elapsed">0s elapsed</div>' +
      '<div class="sm-status" id="sm-modal-status"></div>' +
      '<div class="sm-actions"><button class="sm-btn" id="sm-hide">Hide</button></div>'
    );
    var hideBtn = document.getElementById('sm-hide');
    if (hideBtn) hideBtn.addEventListener('click', studioModalClose);
    var elapsedTimer = setInterval(function() {
      var el = document.getElementById('sm-elapsed');
      if (el) el.textContent = Math.round((Date.now() - startedAt) / 1000) + 's elapsed';
    }, 1000);

    sbStatus('Regenerating scene\\u2026', '');

    function finish() {
      studio.busy = false;
      studioToggleControls(false);
      clearInterval(elapsedTimer);
    }

    // Regenerate rebuilds from the SAVED storyboard; edits are persisted via
    // the editor's Save, so we only need to identify the scene here.
    var body = { scene_id: sceneId };
    api('POST', '/regenerate/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(p.project_id), body)
      .then(function(res) {
        if (!res || res.ok === false || !res.job_id) {
          finish();
          var msg = 'Failed to start: ' + ((res && res.error) || 'unknown');
          var ms = document.getElementById('sm-modal-status'); if (ms) { ms.className = 'sm-status err'; ms.textContent = msg; }
          sbStatus(msg, 'err');
          return;
        }
        pollRegenJob(res.job_id, finish);
      })
      .catch(function(e) {
        finish();
        var ms = document.getElementById('sm-modal-status'); if (ms) { ms.className = 'sm-status err'; ms.textContent = 'Error: ' + e.message; }
        sbStatus('Error: ' + e.message, 'err');
      });
  }

  // Poll a regenerate job to completion, streaming progress into the modal + status line.
  function pollRegenJob(jobId, finish) {
    var started = Date.now();
    var maxMs = 10 * 60 * 1000;
    function setProg(pct, phase) {
      var f = document.getElementById('sm-fill');
      if (f && pct != null) f.style.width = Math.max(5, Math.min(100, pct)) + '%';
      var ph = document.getElementById('sm-phase');
      if (ph && phase) ph.textContent = phase;
    }
    function tick() {
      api('/jobs/' + encodeURIComponent(jobId)).then(function(job) {
        if (!job) { finish(); sbStatus('Job not found.', 'err'); return; }
        if (job.status === 'completed') {
          setProg(100, 'Done \\u2713');
          finish();
          sbStatus('Scene regenerated \\u2713', 'ok');
          var ms = document.getElementById('sm-modal-status'); if (ms) { ms.className = 'sm-status ok'; ms.textContent = 'Scene regenerated \\u2713 \\u2014 updating preview\\u2026'; }
          // The scene changed on disk; refresh the in-memory project so the
          // storyboard panel + scene metadata match, then hot-swap the preview.
          setTimeout(function() {
            studioModalClose();
            var pp = state.currentProject;
            if (pp && pp.project_id) {
              api('/projects/' + encodeURIComponent(state.tenantId) + '/' + encodeURIComponent(pp.project_id))
                .then(function(fresh) { if (fresh && fresh.project_id) state.currentProject = fresh; })
                .catch(function() {})
                .then(function() { studioReload(); });
            } else {
              studioReload();
            }
          }, 700);
          return;
        }
        if (job.status === 'failed') {
          finish();
          var emsg = 'Regenerate failed: ' + (job.error || 'unknown');
          sbStatus(emsg, 'err');
          var ms2 = document.getElementById('sm-modal-status'); if (ms2) { ms2.className = 'sm-status err'; ms2.textContent = emsg; }
          var hb = document.getElementById('sm-hide'); if (hb) hb.textContent = 'Close';
          return;
        }
        var pr = job.progress || {};
        var phase = pr.detail || pr.step || 'Working\\u2026';
        setProg(pr.percent, phase);
        var pct = pr.percent != null ? (' ' + pr.percent + '%') : '';
        sbStatus('Regenerating scene\\u2026' + pct + ' \\u2014 ' + phase, '');
        if (Date.now() - started > maxMs) { finish(); sbStatus('Still working\\u2026 longer than expected; check back shortly.', 'warn'); return; }
        setTimeout(tick, 2000);
      }).catch(function(e) {
        if (Date.now() - started > maxMs) { finish(); sbStatus('Error polling job: ' + e.message, 'err'); return; }
        setTimeout(tick, 3000);
      });
    }
    tick();
  }

  // Revise + storyboard controls live in the selection popover and the
  // storyboard dialog (wired where they're built).
  document.getElementById('tl-zoom-in').addEventListener('click', function() { state._userZoomed = true; setTimelineZoom((state.tlZoom || 1) * 1.6); });
  document.getElementById('tl-zoom-out').addEventListener('click', function() { state._userZoomed = true; setTimelineZoom((state.tlZoom || 1) / 1.6); });
})();
</script>
</body>
</html>`;
}
