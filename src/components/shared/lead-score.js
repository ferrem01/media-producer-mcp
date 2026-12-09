/**
 * Lead score runtime -- the Quotient LEAD SCORING screen as pieces.
 *
 * Hand-built from Marc's captures of the real page (getquotient.ai
 * lead-scoring/<id>, Oct 21 and Dec 8 2026). One file draws and animates every
 * part, so a piece looks and moves the same alone or inside the whole screen:
 *
 *   header     -- the tab bar: Rules / People, the "Scores ready" pill, the
 *                 kebab and Save                       (lead-score-tabs)
 *   rule card  -- one scoring rule: criteria chips (or "Applies to
 *                 everyone"), Add filter, and the points: a fixed Add /
 *                 Subtract amount, or points per event over a lookback
 *                                                      (lead-score-rule)
 *   rules      -- "Scoring rules" + "Add rule" over rule cards
 *                                                      (lead-score-rules)
 *   people     -- the search bar and the ranked list; a row's score that
 *                 climbs past another re-ranks the list (lead-score-people)
 *   breakdown  -- one person's "Published score" and "How this score was
 *                 calculated": every rule, matched or not, and its points
 *                                                      (lead-score-breakdown)
 *   screen     -- all of it, wired: the tabs swap the view, a match climbs
 *                 the score AND the person's row, select opens another
 *                 person                               (lead-score-screen)
 *
 * Each component's createTimeline is one line: LeadScore.mount<Piece>(el,
 * data, ctx). The CSS is injected once per page (class prefix lsx-), because
 * a component's own <style scoped> only reaches its own instance. Every
 * name, email, rule and number is data; the defaults are made up (the
 * captures carry real leads, so they never ship).
 *
 * Uses `var` throughout -- inlined into assembled HTML, no bundler.
 */

var LeadScore = (function () {
  var C = { ink: '#31231D', muted: '#5E534D', faint: '#746A64', line: '#F2F0ED', panel: '#F5F3F0', sel: '#F8F6F3',
    score: '#b4357b', accent: '#445BD1', green: '#10762D', save: '#928A85' };

  var CSS = [
    '.lsx, .lsx * { box-sizing: border-box; max-width: none; }',
    '.lsx { --u: 1px; --lsx-score: ' + C.score + '; --lsx-accent: ' + C.accent + '; position: absolute; inset: 0; padding: 6px 4px; font-family: Inter, "Inter Fallback", system-ui, -apple-system, sans-serif; color: ' + C.ink + '; font-size: calc(16 * var(--u)); line-height: 1.5; -webkit-font-smoothing: antialiased; }',
    '.lsx svg { fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; display: block; flex: none; }',
    '.lsx-card { position: relative; width: 100%; height: 100%; background: #fff; border: 2px solid #DEDBD9; border-radius: calc(14 * var(--u)); box-shadow: 0 10px 32px rgba(46, 42, 40, 0.16); display: flex; flex-direction: column; overflow: hidden; }',
    '.lsx.is-docked { padding: 0; }',
    '.lsx.is-docked .lsx-card { border: 0; box-shadow: none; border-radius: 0; }',
    '.lsx-body { flex: 1; min-height: 0; display: flex; flex-direction: column; }',
    /* header */
    '.lsx-top { flex: none; position: relative; z-index: 2; display: flex; align-items: flex-end; justify-content: space-between; gap: calc(8 * var(--u)); height: calc(56 * var(--u)); padding: 0 calc(8 * var(--u)); border-bottom: 1px solid ' + C.line + '; background: #fff; font-weight: 500; }',
    '.lsx-tabs { display: flex; align-items: center; padding-left: calc(16 * var(--u)); transform: translateY(calc(1.5 * var(--u))); }',
    '.lsx-tab { position: relative; display: flex; align-items: center; height: calc(34 * var(--u)); padding: calc(6 * var(--u)) calc(12 * var(--u)); border-bottom: calc(2 * var(--u)) solid transparent; color: ' + C.muted + '; font-size: calc(14 * var(--u)); line-height: calc(20 * var(--u)); white-space: nowrap; }',
    '.lsx-tab svg { width: calc(16 * var(--u)); height: calc(16 * var(--u)); margin-right: calc(8 * var(--u)); }',
    '.lsx-tab.is-active { color: ' + C.ink + '; border-bottom-color: ' + C.ink + '; }',
    '.lsx-actions { flex: none; align-self: center; display: flex; align-items: center; gap: calc(8 * var(--u)); }',
    '.lsx-status { position: relative; display: flex; align-items: center; gap: calc(4 * var(--u)); height: calc(23 * var(--u)); padding: 0 calc(8 * var(--u)); border: 1px solid ' + C.line + '; border-radius: calc(8 * var(--u)); color: ' + C.muted + '; font-size: calc(12 * var(--u)); line-height: calc(16 * var(--u)); white-space: nowrap; box-shadow: 0 1px 2px rgba(46, 42, 40, 0.05); }',
    '.lsx-dot { width: calc(6 * var(--u)); height: calc(6 * var(--u)); border-radius: 50%; background: ' + C.green + '; }',
    '.lsx-sq { display: flex; align-items: center; justify-content: center; width: calc(36 * var(--u)); height: calc(36 * var(--u)); border: 1px solid ' + C.line + '; border-radius: calc(12 * var(--u)); background: #fff; color: ' + C.ink + '; }',
    '.lsx-sq svg { width: calc(16 * var(--u)); height: calc(16 * var(--u)); }',
    '.lsx-save { position: relative; display: flex; align-items: center; height: calc(36 * var(--u)); padding: 0 calc(12 * var(--u)); border-radius: calc(12 * var(--u)); background: ' + C.save + '; color: #fff; font-size: calc(14 * var(--u)); font-weight: 500; }',
    /* people */
    '.lsx-people { flex: 1; min-height: 0; display: flex; flex-direction: column; padding: calc(20 * var(--u)) calc(20 * var(--u)) calc(16 * var(--u)); gap: calc(16 * var(--u)); }',
    '.lsx-search { flex: none; display: flex; align-items: center; gap: calc(12 * var(--u)); height: calc(36 * var(--u)); padding: 0 calc(12 * var(--u)); border: 1px solid ' + C.line + '; border-radius: calc(12 * var(--u)); color: ' + C.faint + '; font-size: calc(14 * var(--u)); }',
    '.lsx-search svg { width: calc(16 * var(--u)); height: calc(16 * var(--u)); color: ' + C.muted + '; }',
    '.lsx-split { flex: 1; min-height: 0; display: flex; border: 1px solid ' + C.line + '; border-radius: calc(12 * var(--u)); overflow: hidden; }',
    '.lsx-list { flex: 1; min-width: 0; display: flex; flex-direction: column; min-height: 0; overflow: hidden; }',
    '.lsx-split > .lsx-list { flex: none; width: calc(296 * var(--u)); border-right: 1px solid ' + C.line + '; }',
    '.lsx-split > .lsx-list:only-child { width: auto; flex: 1; border-right: 0; }',
    '.lsx.is-stack .lsx-split { flex-direction: column; }',
    '.lsx.is-stack .lsx-split > .lsx-list { width: auto; border-right: 0; border-bottom: 1px solid ' + C.line + '; }',
    '.lsx-list-head { flex: none; display: flex; align-items: center; justify-content: space-between; height: calc(44 * var(--u)); padding: 0 calc(26 * var(--u)) 0 calc(16 * var(--u)); border-bottom: 1px solid ' + C.line + '; color: ' + C.muted + '; font-size: calc(12 * var(--u)); font-weight: 500; }',
    '.lsx-sort { display: flex; align-items: center; gap: calc(4 * var(--u)); font-size: calc(13 * var(--u)); }',
    '.lsx-sort svg { width: calc(12 * var(--u)); height: calc(12 * var(--u)); }',
    '.lsx-rows { position: relative; flex: none; overflow: hidden; }',
    '.lsx-row { position: absolute; left: 0; right: 0; top: 0; display: flex; align-items: center; gap: calc(12 * var(--u)); height: calc(62 * var(--u)); padding: 0 calc(16 * var(--u)); background: #fff; border-bottom: 1px solid ' + C.line + '; border-left: calc(3 * var(--u)) solid transparent; }',
    '.lsx-row.is-sel { background: ' + C.sel + '; border-left-color: var(--lsx-score); }',
    '.lsx-track { position: absolute; left: 0; right: 0; top: 0; }',
    '.lsx-total { font-variant-numeric: tabular-nums; color: ' + C.ink + '; font-weight: 600; }',
    '.lsx-src { flex: none; padding: calc(3 * var(--u)) calc(10 * var(--u)); border-radius: calc(999 * var(--u)); background: ' + C.panel + '; color: ' + C.muted + '; font-size: calc(12 * var(--u)); font-weight: 500; white-space: nowrap; }',
    '.lsx-row.is-mark { background: color-mix(in srgb, var(--lsx-mark, #F27141) 9%, #fff); border-left-color: var(--lsx-mark, #F27141); }',
    '.lsx-row.is-mark .lsx-src { background: var(--lsx-mark, #F27141); color: #fff; }',
    '.lsx-av { flex: none; display: flex; align-items: center; justify-content: center; width: calc(28 * var(--u)); height: calc(28 * var(--u)); border-radius: 50%; color: #fff; font-size: calc(11 * var(--u)); font-weight: 500; letter-spacing: 0.02em; }',
    '.lsx-who { flex: 1; min-width: 0; }',
    '.lsx-name { font-size: calc(14 * var(--u)); line-height: calc(20 * var(--u)); font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.lsx-email { color: ' + C.muted + '; font-size: calc(12 * var(--u)); line-height: calc(16 * var(--u)); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.lsx-row-score { flex: none; color: var(--lsx-score); font-size: calc(14 * var(--u)); font-weight: 600; font-variant-numeric: tabular-nums; }',
    /* breakdown */
    '.lsx-detail { position: relative; flex: 1; min-width: 0; min-height: 0; display: flex; flex-direction: column; overflow: hidden; }',
    '.lsx-pane { position: absolute; inset: 0; display: flex; flex-direction: column; padding: calc(20 * var(--u)) calc(20 * var(--u)) 0; background: #fff; }',
    '.lsx-d-head { flex: none; display: flex; justify-content: space-between; align-items: flex-start; gap: calc(16 * var(--u)); padding-bottom: calc(22 * var(--u)); border-bottom: 1px solid ' + C.line + '; }',
    '.lsx-d-who { display: flex; gap: calc(12 * var(--u)); min-width: 0; }',
    '.lsx-d-who .lsx-av { margin-top: calc(2 * var(--u)); }',
    '.lsx-d-id { min-width: 0; }',
    '.lsx-d-name { display: flex; align-items: center; gap: calc(8 * var(--u)); font-size: calc(16 * var(--u)); line-height: calc(24 * var(--u)); font-weight: 500; white-space: nowrap; }',
    '.lsx-d-name svg { width: calc(12 * var(--u)); height: calc(12 * var(--u)); color: ' + C.muted + '; }',
    '.lsx-d-email, .lsx-d-title { color: ' + C.muted + '; font-size: calc(14 * var(--u)); line-height: calc(20 * var(--u)); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.lsx-d-title { font-size: calc(12 * var(--u)); line-height: calc(18 * var(--u)); }',
    '.lsx-d-score { position: relative; flex: none; text-align: right; }',
    '.lsx-d-score-label, .lsx-d-eval { color: ' + C.muted + '; font-size: calc(12 * var(--u)); line-height: calc(16 * var(--u)); font-weight: 500; white-space: nowrap; }',
    '.lsx-d-eval { font-weight: 400; }',
    '.lsx-d-score-val { color: var(--lsx-score); font-size: calc(30 * var(--u)); line-height: calc(36 * var(--u)); font-weight: 600; font-variant-numeric: tabular-nums; }',
    '.lsx-d-rule-head { flex: none; padding: calc(22 * var(--u)) 0 calc(6 * var(--u)); }',
    '.lsx-d-rtitle { font-size: calc(14 * var(--u)); line-height: calc(20 * var(--u)); font-weight: 500; }',
    '.lsx-d-sub { color: ' + C.muted + '; font-size: calc(12 * var(--u)); line-height: calc(16 * var(--u)); }',
    '.lsx-breakdown { flex: 1; min-height: 0; overflow: hidden; }',
    '.lsx-br { position: relative; display: flex; align-items: flex-start; gap: calc(12 * var(--u)); padding: calc(12 * var(--u)) 0; border-bottom: 1px solid ' + C.line + '; }',
    '.lsx-br-ico { position: relative; flex: none; width: calc(14 * var(--u)); height: calc(20 * var(--u)); }',
    '.lsx-br-ico svg { position: absolute; left: 0; top: calc(3 * var(--u)); width: calc(14 * var(--u)); height: calc(14 * var(--u)); }',
    '.lsx-br-dash { color: ' + C.muted + '; }',
    '.lsx-br-check { color: var(--lsx-score); stroke-width: 2.5; }',
    '.lsx-br-main { flex: 1; min-width: 0; }',
    '.lsx-br-label { color: ' + C.muted + '; font-size: calc(14 * var(--u)); line-height: calc(20 * var(--u)); font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.lsx-br-note { color: ' + C.muted + '; font-size: calc(12 * var(--u)); line-height: calc(16 * var(--u)); }',
    '.lsx-br-pts { flex: none; color: ' + C.muted + '; font-size: calc(14 * var(--u)); line-height: calc(20 * var(--u)); font-weight: 500; font-variant-numeric: tabular-nums; }',
    '.lsx-br.is-on .lsx-br-label { color: ' + C.ink + '; }',
    '.lsx-br.is-on .lsx-br-pts { color: var(--lsx-score); }',
    /* rules */
    '.lsx-rules { flex: 1; min-height: 0; display: flex; flex-direction: column; padding: calc(16 * var(--u)) calc(20 * var(--u)); gap: calc(16 * var(--u)); }',
    '.lsx-rules-head { flex: none; display: flex; align-items: center; justify-content: space-between; }',
    '.lsx-rules-title { font-size: calc(16 * var(--u)); line-height: calc(24 * var(--u)); font-weight: 500; }',
    '.lsx-btn { position: relative; display: flex; align-items: center; gap: calc(8 * var(--u)); height: calc(36 * var(--u)); padding: 0 calc(12 * var(--u)); border: 1px solid ' + C.line + '; border-radius: calc(12 * var(--u)); background: #fff; font-size: calc(14 * var(--u)); font-weight: 500; white-space: nowrap; box-shadow: 0 calc(1.5 * var(--u)) calc(1.5 * var(--u)) rgba(46, 42, 40, 0.04); }',
    '.lsx-btn svg { width: calc(16 * var(--u)); height: calc(16 * var(--u)); }',
    '.lsx-rule-list { flex: 1; min-height: 0; overflow: hidden; display: flex; flex-direction: column; gap: calc(14 * var(--u)); }',
    '.lsx-rule { position: relative; flex: none; border: 1px solid ' + C.line + '; border-radius: calc(12 * var(--u)); overflow: hidden; background: #fff; }',
    '.lsx-solo .lsx-rule { height: 100%; }',
    '.lsx-rule-top { display: flex; align-items: center; justify-content: space-between; height: calc(54 * var(--u)); padding: 0 calc(16 * var(--u)) 0 calc(20 * var(--u)); border-bottom: 1px solid ' + C.line + '; }',
    '.lsx-rule-name { font-size: calc(14 * var(--u)); font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.lsx-rule-tools { display: flex; gap: calc(16 * var(--u)); color: ' + C.ink + '; }',
    '.lsx-rule-tools svg { width: calc(16 * var(--u)); height: calc(16 * var(--u)); }',
    '.lsx-rule-body { display: flex; }',
    '.lsx-solo .lsx-rule-body { height: calc(100% - 54 * var(--u)); }',
    '.lsx-crit { flex: 1; min-width: 0; padding: calc(16 * var(--u)) calc(20 * var(--u)) calc(18 * var(--u)); }',
    '.lsx-sec { display: flex; align-items: center; justify-content: space-between; margin-bottom: calc(14 * var(--u)); font-size: calc(14 * var(--u)); font-weight: 500; }',
    '.lsx-sec-l { display: flex; align-items: center; gap: calc(8 * var(--u)); }',
    '.lsx-sec svg { width: calc(16 * var(--u)); height: calc(16 * var(--u)); color: var(--lsx-score); }',
    '.lsx-sec .lsx-dots { color: ' + C.muted + '; }',
    '.lsx-mini { display: inline-flex; align-items: center; height: calc(28 * var(--u)); padding: 0 calc(10 * var(--u)); border: 1px solid ' + C.line + '; border-radius: calc(8 * var(--u)); font-size: calc(12 * var(--u)); font-weight: 500; }',
    '.lsx-chips { display: inline-flex; align-items: stretch; border: 1px solid ' + C.line + '; border-radius: calc(10 * var(--u)); box-shadow: 0 calc(1 * var(--u)) calc(2 * var(--u)) rgba(46, 42, 40, 0.25); max-width: 100%; overflow: hidden; background: #fff; }',
    '.lsx-chip { display: flex; align-items: center; gap: calc(6 * var(--u)); height: calc(34 * var(--u)); padding: 0 calc(10 * var(--u)); border-right: 1px solid ' + C.line + '; font-size: calc(13 * var(--u)); white-space: nowrap; }',
    '.lsx-chip:last-child { border-right: 0; }',
    '.lsx-chip svg { width: calc(14 * var(--u)); height: calc(14 * var(--u)); color: ' + C.muted + '; }',
    '.lsx-gap { height: calc(8 * var(--u)); }',
    '.lsx-addf { display: inline-flex; align-items: center; gap: calc(6 * var(--u)); margin-top: calc(12 * var(--u)); height: calc(30 * var(--u)); padding: 0 calc(10 * var(--u)); border: 1px solid ' + C.line + '; border-radius: calc(10 * var(--u)); font-size: calc(13 * var(--u)); font-weight: 500; }',
    '.lsx-addf svg { width: calc(14 * var(--u)); height: calc(14 * var(--u)); color: ' + C.muted + '; }',
    '.lsx-pts { flex: none; width: calc(320 * var(--u)); padding: calc(16 * var(--u)) calc(20 * var(--u)) calc(18 * var(--u)); background: ' + C.panel + '; border-left: 1px solid ' + C.line + '; }',
    '.lsx-select { display: flex; align-items: center; justify-content: space-between; gap: calc(8 * var(--u)); height: calc(34 * var(--u)); padding: 0 calc(12 * var(--u)); background: #fff; border: 1px solid ' + C.line + '; border-radius: calc(10 * var(--u)); font-size: calc(13 * var(--u)); white-space: nowrap; }',
    '.lsx-select > span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; display: flex; align-items: center; gap: calc(8 * var(--u)); }',
    '.lsx-select svg { width: calc(14 * var(--u)); height: calc(14 * var(--u)); color: ' + C.muted + '; }',
    '.lsx-fl { margin: calc(12 * var(--u)) 0 calc(6 * var(--u)); font-size: calc(13 * var(--u)); font-weight: 500; }',
    '.lsx-pair { display: flex; gap: calc(10 * var(--u)); }',
    '.lsx-pair > div { flex: 1; min-width: 0; }',
    '.lsx-amt { display: flex; align-items: center; width: calc(140 * var(--u)); height: calc(34 * var(--u)); padding: 0 calc(12 * var(--u)); background: #fff; border: 1px solid ' + C.line + '; border-radius: calc(10 * var(--u)); font-size: calc(13 * var(--u)); font-variant-numeric: tabular-nums; }',
    '.lsx-pair .lsx-amt { width: auto; }',
    '.lsx.is-tall .lsx-rule-body { flex-direction: column; }',
    '.lsx.is-tall .lsx-pts { width: auto; border-left: 0; border-top: 1px solid ' + C.line + '; }',
    /* tiers: the Distribution tab */
    '.lsx-dist { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: calc(24 * var(--u)); padding: calc(20 * var(--u)) calc(24 * var(--u)); overflow: hidden; }',
    '.lsx-sec-head { flex: none; display: flex; align-items: center; justify-content: space-between; gap: calc(16 * var(--u)); min-height: calc(24 * var(--u)); margin-bottom: calc(12 * var(--u)); }',
    '.lsx-h2 { display: flex; align-items: center; gap: calc(8 * var(--u)); font-size: calc(16 * var(--u)); line-height: calc(24 * var(--u)); font-weight: 500; white-space: nowrap; }',
    '.lsx-h2 svg { width: calc(16 * var(--u)); height: calc(16 * var(--u)); color: ' + C.muted + '; }',
    '.lsx-h2 .lsx-h2-sub { font-size: calc(14 * var(--u)); font-weight: 400; color: ' + C.muted + '; }',
    '.lsx-aside { color: ' + C.muted + '; font-size: calc(14 * var(--u)); line-height: calc(20 * var(--u)); white-space: nowrap; display: flex; align-items: center; gap: calc(4 * var(--u)); }',
    '.lsx-aside svg { width: calc(14 * var(--u)); height: calc(14 * var(--u)); }',
    '.lsx-tiers { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; background: #fff; border: 1px solid ' + C.line + '; border-radius: calc(12 * var(--u)); overflow: hidden; }',
    '.lsx-tall-grid .lsx-tiers { grid-auto-flow: row; grid-template-columns: 1fr 1fr; }',
    '.lsx-tier { position: relative; display: flex; flex-direction: column; gap: calc(4 * var(--u)); padding: calc(14 * var(--u)) calc(16 * var(--u)); min-width: 0; border-left: 1px solid ' + C.line + '; }',
    '.lsx-tier:first-child { border-left: 0; }',
    '.lsx-tall-grid .lsx-tier:nth-child(odd) { border-left: 0; }',
    '.lsx-tall-grid .lsx-tier:nth-child(n+3) { border-top: 1px solid ' + C.line + '; }',
    '.lsx-tier.is-sel { background: rgba(245, 243, 240, 0.75); }',
    '.lsx-tier-name { display: flex; align-items: center; gap: calc(6 * var(--u)); color: ' + C.muted + '; font-size: calc(12 * var(--u)); line-height: calc(16 * var(--u)); font-weight: 500; white-space: nowrap; }',
    '.lsx-tier-dot { flex: none; width: calc(10 * var(--u)); height: calc(10 * var(--u)); border-radius: 50%; }',
    '.lsx-tier-count { font-size: calc(18 * var(--u)); line-height: calc(28 * var(--u)); font-weight: 600; font-variant-numeric: tabular-nums; }',
    '.lsx-tier-range { color: ' + C.muted + '; font-size: calc(12 * var(--u)); line-height: calc(16 * var(--u)); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.lsx-chart { position: relative; background: #fff; border: 1px solid ' + C.line + '; border-radius: calc(12 * var(--u)); padding: calc(16 * var(--u)) calc(16 * var(--u)) calc(10 * var(--u)) calc(56 * var(--u)); }',
    '.lsx-plot { position: relative; flex: 1; min-height: calc(var(--lsx-plot-h, 218) * var(--u)); }',
    '.lsx-chart-wrap { flex: 1; min-height: 0; display: flex; flex-direction: column; }',
    '.lsx-chart-wrap .lsx-chart { flex: 1; min-height: 0; display: flex; flex-direction: column; }',
    '.lsx-grid-line { position: absolute; left: 0; right: 0; height: 0; border-top: 1px solid rgba(236, 233, 230, 0.7); }',
    '.lsx-ylab { position: absolute; right: calc(100% + 10 * var(--u)); transform: translateY(-50%); color: ' + C.muted + '; font-size: calc(12 * var(--u)); font-variant-numeric: tabular-nums; white-space: nowrap; }',
    '.lsx-bars { position: absolute; inset: 0; display: flex; align-items: flex-end; gap: calc(6 * var(--u)); }',
    '.lsx-bar { position: relative; flex: 1; min-width: 0; border-radius: calc(4 * var(--u)) calc(4 * var(--u)) 0 0; transform-origin: 50% 100%; }',
    '.lsx-xlabs { display: flex; gap: calc(6 * var(--u)); padding-top: calc(8 * var(--u)); }',
    '.lsx-xlab { flex: 1; min-width: 0; text-align: center; color: ' + C.muted + '; font-size: calc(12 * var(--u)); font-variant-numeric: tabular-nums; white-space: nowrap; }',
    '.lsx-tlist { background: #fff; border: 1px solid ' + C.line + '; border-radius: calc(12 * var(--u)); overflow: hidden; }',
    '.lsx-trow { display: flex; align-items: center; gap: calc(12 * var(--u)); height: calc(62 * var(--u)); padding: 0 calc(16 * var(--u)); border-top: 1px solid ' + C.line + '; }',
    '.lsx-trow:first-child { border-top: 0; }',
    '.lsx-trow .lsx-av { width: calc(32 * var(--u)); height: calc(32 * var(--u)); font-size: calc(12.8 * var(--u)); }',
    '.lsx-trow-score { flex: none; font-size: calc(14 * var(--u)); font-weight: 600; font-variant-numeric: tabular-nums; }',
    '.lsx-tlist-empty { padding: calc(20 * var(--u)) calc(16 * var(--u)); color: ' + C.muted + '; font-size: calc(14 * var(--u)); }',
    /* the Edit tiers dialog */
    '.lsx-dialog { position: relative; display: flex; flex-direction: column; padding: calc(24 * var(--u)) calc(24 * var(--u)) calc(24 * var(--u)) calc(25 * var(--u)); background: #fff; }',
    '.lsx-dlg-title { font-size: calc(18 * var(--u)); line-height: calc(28 * var(--u)); font-weight: 600; }',
    '.lsx-dlg-x { position: absolute; top: calc(20 * var(--u)); right: calc(20 * var(--u)); color: ' + C.muted + '; }',
    '.lsx-dlg-x svg { width: calc(16 * var(--u)); height: calc(16 * var(--u)); }',
    '.lsx-dlg-help { margin-top: calc(4 * var(--u)); color: ' + C.muted + '; font-size: calc(14 * var(--u)); line-height: calc(20 * var(--u)); }',
    '.lsx-ed-head, .lsx-ed-row { display: grid; grid-template-columns: calc(24 * var(--u)) calc(16 * var(--u)) 1fr calc(88 * var(--u)) calc(60 * var(--u)) calc(24 * var(--u)); align-items: center; gap: calc(10 * var(--u)); }',
    '.lsx-ed-head { margin-top: calc(20 * var(--u)); color: ' + C.muted + '; font-size: calc(12 * var(--u)); font-weight: 500; }',
    '.lsx-ed-head .lsx-r, .lsx-ed-row .lsx-r { text-align: right; }',
    '.lsx-ed-rows { display: flex; flex-direction: column; gap: calc(8 * var(--u)); margin-top: calc(8 * var(--u)); }',
    '.lsx-ed-row { height: calc(36 * var(--u)); font-size: calc(14 * var(--u)); }',
    '.lsx-ed-row .lsx-grip svg { width: calc(16 * var(--u)); height: calc(16 * var(--u)); color: ' + C.muted + '; }',
    '.lsx-ed-row .lsx-tier-dot { width: calc(14 * var(--u)); height: calc(14 * var(--u)); box-shadow: 0 0 0 calc(2 * var(--u)) #fff, 0 0 0 calc(3 * var(--u)) ' + C.line + '; }',
    '.lsx-input { display: flex; align-items: center; height: calc(36 * var(--u)); padding: 0 calc(12 * var(--u)); border: 1px solid ' + C.line + '; border-radius: calc(10 * var(--u)); background: #fff; white-space: nowrap; overflow: hidden; }',
    '.lsx-input.lsx-r { justify-content: flex-end; font-variant-numeric: tabular-nums; }',
    '.lsx-ed-any { color: ' + C.muted + '; padding-right: calc(12 * var(--u)); }',
    '.lsx-ed-to { font-variant-numeric: tabular-nums; }',
    '.lsx-ed-row .lsx-trash svg { width: calc(16 * var(--u)); height: calc(16 * var(--u)); color: ' + C.muted + '; }',
    '.lsx-ed-add { align-self: flex-start; margin-top: calc(14 * var(--u)); }',
    '.lsx-ed-foot { display: flex; justify-content: flex-end; gap: calc(8 * var(--u)); margin-top: calc(20 * var(--u)); }',
    '.lsx-btn.lsx-dark { background: ' + C.ink + '; color: #fff; border-color: transparent; }',
    '.lsx-caret { display: inline-block; width: calc(1.5 * var(--u)); height: 1.1em; margin-left: 1px; background: ' + C.ink + '; vertical-align: middle; }',
    /* highlight ring (script verb) */
    '.lsx-hl { position: absolute; inset: calc(-3 * var(--u)); border-radius: calc(10 * var(--u)); pointer-events: none; z-index: 3; border: calc(2.5 * var(--u)) solid var(--lsx-accent); opacity: 0; visibility: hidden; }'
  ].join('\n');

  function ensureStyles() {
    if (typeof document === 'undefined' || document.getElementById('lsx-styles')) return;
    var s = document.createElement('style');
    s.id = 'lsx-styles';
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  // ── small helpers ──
  function num(v, d) { var n = Number(v); return v !== null && v !== '' && isFinite(n) ? n : d; }
  function norm(s) { return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9%]+/g, ' ').trim(); }
  function slug(s) { return norm(s).replace(/\s+/g, '-'); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function initials(n) { var p = String(n || '').trim().split(/\s+/); return ((p[0] || '')[0] || '').toUpperCase() + ((p[1] || '')[0] || (p[0] || '')[1] || '').toUpperCase(); }
  function signed(v) { return v > 0 ? '+' + v : String(v); }
  function div(cls, html) { var d = document.createElement('div'); if (cls) d.className = cls; if (html != null) d.innerHTML = html; return d; }
  function svg(paths, cls) { return '<svg viewBox="0 0 24 24"' + (cls ? ' class="' + cls + '"' : '') + '>' + paths + '</svg>'; }

  var I = {
    chart: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    layers: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
    grip: '<circle cx="9" cy="12" r="1"/><circle cx="9" cy="5" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="19" r="1"/>',
    close: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    rules: '<path d="M13 5h8"/><path d="M13 12h8"/><path d="M13 19h8"/><path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/>',
    people: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/>',
    kebab: '<circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    down: '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
    up: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
    ext: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    dash: '<path d="M5 12h14"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    plusc: '<circle cx="12" cy="12" r="10"/><path d="M8 12h8"/><path d="M12 8v8"/>',
    filter: '<path d="M10 20a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341L21.74 4.67A1 1 0 0 0 21 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14z"/>',
    users: '<path d="M18 21a8 8 0 0 0-16 0"/><circle cx="10" cy="8" r="5"/><path d="M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3"/>',
    points: '<path d="M18 7V5a1 1 0 0 0-1-1H6.5a.5.5 0 0 0-.4.8l4.5 6a2 2 0 0 1 0 2.4l-4.5 6a.5.5 0 0 0 .4.8H17a1 1 0 0 0 1-1v-2"/>',
    dots: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
    chev: '<path d="m6 9 6 6 6-6"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    trash: '<path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>'
  };
  /** Criteria icons, by the kind of signal. */
  var CICON = {
    event: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/><path d="m9 16 2 2 4-4"/>',
    noshow: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="m17 8 5 5"/><path d="m22 8-5 5"/>',
    page: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/>',
    email: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    click: '<path d="M9.037 9.69a.498.498 0 0 1 .653-.653l11 4.5a.5.5 0 0 1-.074.949l-4.349 1.041a1 1 0 0 0-.74.739l-1.04 4.35a.5.5 0 0 1-.95.074z"/>',
    form: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 13H8"/><path d="M16 17H8"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    company: '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>',
    product: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>'
  };
  var AV = ['linear-gradient(135deg,#f08a4b,#d9562b)', 'linear-gradient(135deg,#445BD1,#445BD1)', 'linear-gradient(135deg,#10762D,#10762D)',
    'linear-gradient(135deg,#f4a259,#e07a2f)', 'linear-gradient(135deg,#995674,#995674)'];

  // ── made-up defaults, shaped like the product's rules today (Dec 2026) ──
  var PEOPLE = [
    { name: 'Sarah Chen', email: 'sarah@northwind.co', score: 114, title: 'Head of Marketing · Northwind' },
    { name: 'Marcus Reed', email: 'marcus@lumenlabs.io', score: 104 },
    { name: 'Priya Nair', email: 'priya@fernhealth.com', score: 96 },
    { name: 'Diego Alvarez', email: 'diego@kilnworks.co', score: 88 },
    { name: 'Hannah Brooks', email: 'hannah@atlasrow.com', score: 79 },
    { name: 'Tom Okafor', email: 'tom@bonsaihq.com', score: 72 },
    { name: 'Lena Fischer', email: 'lena@marestudio.de', score: 65 },
    { name: 'Owen Park', email: 'owen@voltgrid.io', score: 58 },
    { name: 'Maya Lopez', email: 'maya@pennyworks.co', score: 41 },
    { name: 'Jonas Weber', email: 'jonas@marehaus.de', score: 33 },
    { name: 'Ava Kim', email: 'ava@bloomlane.co', score: 22 },
    { name: 'Ravi Shah', email: 'ravi@nimbusops.io', score: 12 }
  ];
  var BREAKDOWN = [
    { label: 'Free trial start (90 days)', points: 40, matched: true },
    { label: 'Billing page viewed (90 days)', points: 15, matched: true },
    { label: 'Onboarding setup completed (90 days)', points: 15, matched: true },
    { label: 'Integration connected (90 days)', points: 10, matched: true },
    { label: 'Teammate invited (90 days)', points: 10, matched: true },
    { label: 'Marketing leadership role', points: 10, matched: true },
    { label: 'Marketing site page views (30 days)', points: 8, matched: true, note: '4 events' },
    { label: 'Recent marketing email clicks', points: 6, matched: true, note: '3 events' },
    { label: 'Demo scheduled (90 days)', points: 30, matched: false },
    { label: 'Webinar attendance', points: 25, matched: false },
    { label: 'No user activity (30 days)', points: -20, matched: false },
    { label: 'Unsubscribed contacts', points: -50, matched: false }
  ];
  var RULES = [
    { name: 'Webinar attendance', criteria: [{ icon: 'event', field: 'Event Attendance', op: 'greater than or equal to', value: '# 1', window: 'all time' }], amount: 25 },
    { name: 'Free trial start (90 days)', criteria: [{ icon: 'product', field: 'Trial Started', op: 'greater than or equal to', value: '# 1', window: 'last 90 days' }], amount: 40 },
    { name: 'Recent marketing email clicks', action: 'Points per event', event: 'Email Clicked', amount: 2, lookback: { amount: 30, unit: 'days' } },
    { name: 'Marketing leadership role', criteria: [{ icon: 'user', field: 'Job Title', op: 'contains', value: 'Marketing' }, { icon: 'user', field: 'Seniority', op: 'is', value: 'Director or above' }], amount: 10 },
    { name: 'Unsubscribed contacts', criteria: [{ icon: 'email', field: 'Email Subscription', op: 'is', value: 'Unsubscribed' }], action: 'Subtract points', amount: 50 }
  ];

  // ── the frame every piece shares: a root that scales by --u, the card ──
  // base: the box the piece is drawn for in capture px -- [w, h], or a
  // function returning one (the screen's size changes with its tab).
  // tallAt: the height/width ratio past which the box counts as tall (the
  // stacked layouts); a lone rule card stacks sooner than a whole screen.
  function frame(el, data, base, tallAt) {
    ensureStyles();
    var host = el.querySelector('.lsx-host') || el;
    var root = div('lsx');
    host.appendChild(root);
    var card = div('lsx-card');
    root.appendChild(card);
    var docked = !!data.docked;
    if (docked) root.classList.add('is-docked');
    root.style.setProperty('--lsx-accent', data.accent || C.accent);
    if (data.score_color) root.style.setProperty('--lsx-score', data.score_color);
    if (data.card_background) card.style.background = data.card_background;
    var w0 = el.clientWidth || 1600, h0 = el.clientHeight || 900;
    var tall = h0 > w0 * (tallAt || 1.1);
    if (tall) root.classList.add('is-tall');
    var f = {
      root: root, card: card, docked: docked, tall: tall, header: null,
      fit: function () {
        var w = el.clientWidth || root.clientWidth || 1600, h = el.clientHeight || root.clientHeight || 900;
        var b = typeof base === 'function' ? base() : base;
        var hh = f.header ? 56 : 0;
        var u = Math.max(0.4, Math.min(w / b[0], h / (b[1] + hh)) * num(data.scale, 1));
        root.style.setProperty('--u', u.toFixed(4) + 'px');
      },
      u: function () { return parseFloat(getComputedStyle(root).getPropertyValue('--u')) || 1; }
    };
    return f;
  }
  function observe(el, f) {
    f.fit();
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(function () { f.fit(); }).observe(el);
  }

  // A number that rolls on the timeline, scrub-safe.
  function countTo(tl, elx, from, to, at, dur, fmt) {
    var o = { v: from };
    var show = fmt || String;
    tl.fromTo(o, { v: from }, { v: to, duration: dur, ease: 'power2.out', immediateRender: false,
      onUpdate: function () { elx.textContent = show(this.progress() >= 1 ? to : Math.round(o.v)); } }, at);
  }
  // A discrete state change (class, text) at a time, scrub-safe.
  function flipAt(tl, at, fn) {
    var o = { p: 0 };
    tl.fromTo(o, { p: 0 }, { p: 1, duration: 0.01, immediateRender: false, onUpdate: function () { fn(this.progress() > 0); } }, at);
  }

  // ── HEADER: Rules / People, the status pill, the kebab, Save ──
  function header(data) {
    var top = div('lsx-top');
    top.setAttribute('data-anchor', 'header');
    top.innerHTML =
      '<div class="lsx-tabs" data-anchor="tabs">' +
        '<div class="lsx-tab" data-tab="rules" data-cursor-target="tab-rules">' + svg(I.rules) + '<span>Rules</span></div>' +
        '<div class="lsx-tab" data-tab="people" data-cursor-target="tab-people">' + svg(I.people) + '<span>People</span></div>' +
        '<div class="lsx-tab" data-tab="distribution" data-cursor-target="tab-distribution">' + svg(I.chart) + '<span>Distribution</span></div>' +
      '</div>' +
      '<div class="lsx-actions">' +
        '<span class="lsx-status" data-anchor="status" data-cursor-target="status"><span class="lsx-dot"></span><span class="lsx-status-label"></span></span>' +
        '<span class="lsx-sq" data-cursor-target="more">' + svg(I.kebab) + '</span>' +
        '<span class="lsx-save" data-anchor="save" data-cursor-target="save">Save</span>' +
      '</div>';
    var statusEl = top.querySelector('.lsx-status');
    top.querySelector('.lsx-status-label').textContent = typeof data.status === 'string' ? data.status : 'Scores ready';
    if (data.status === false) statusEl.style.display = 'none';
    var tabs = [].slice.call(top.querySelectorAll('.lsx-tab')).map(function (t) { return { el: t, name: t.getAttribute('data-tab') }; });
    var h = {
      el: top, tabs: tabs, statusEl: statusEl,
      show: function (name) { tabs.forEach(function (t) { t.el.classList.toggle('is-active', t.name === name); }); },
      find: function (t) { var n = norm(t); return tabs.filter(function (x) { return x.name === n; })[0] || null; },
      enter: function (tl, P, u) {
        var bits = [].slice.call(top.querySelectorAll('.lsx-tab, .lsx-actions > *'));
        gsap.set(bits, { autoAlpha: 0, y: 6 * u });
        tl.to(bits, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out', stagger: 0.04 }, P(0.12));
      }
    };
    return h;
  }

  // ── RULE CARD ──
  function ruleCard(r, i) {
    var c = div('lsx-rule');
    c.setAttribute('data-anchor', 'card-' + i);
    c.setAttribute('data-cursor-target', 'rule-' + slug(r.name));
    var action = r.action || 'Add points';
    var perEvent = norm(action) === 'points per event';
    var crit = Array.isArray(r.criteria) ? r.criteria : [];
    var chips = crit.map(function (k) {
      return '<div class="lsx-chips">' +
        '<span class="lsx-chip">' + svg(CICON[k.icon] || CICON.event) + esc(k.field || '') + '</span>' +
        (k.op ? '<span class="lsx-chip">' + esc(k.op) + '</span>' : '') +
        (k.value != null ? '<span class="lsx-chip">' + esc(k.value) + '</span>' : '') +
        (k.window ? '<span class="lsx-chip">' + svg(I.clock) + esc(k.window) + '</span>' : '') +
        '<span class="lsx-chip">' + svg(I.trash) + '</span></div>';
    }).join('<div class="lsx-gap"></div>');
    var critHtml = crit.length
      ? '<div class="lsx-sec"><span class="lsx-sec-l">' + svg(I.filter) + 'Criteria</span>' + svg(I.dots, 'lsx-dots') + '</div>' +
        chips + '<div><span class="lsx-addf">' + svg(I.plusc) + 'Add filter</span></div>'
      : '<div class="lsx-sec"><span class="lsx-sec-l">' + svg(I.users) + 'Applies to everyone</span><span class="lsx-mini">Add criteria</span></div>';
    var lb = r.lookback || { amount: 30, unit: 'days' };
    if (typeof lb !== 'object') { var m = /^\s*(\d+)\s*(\w+)/.exec(String(lb)); lb = m ? { amount: Number(m[1]), unit: m[2] } : { amount: 30, unit: 'days' }; }
    var amount = num(r.amount, 0);
    var ptsHtml = '<div class="lsx-sec"><span class="lsx-sec-l">' + svg(I.points) + 'Points</span></div>' +
      '<div class="lsx-select lsx-f"><span>' + esc(action) + '</span>' + svg(I.chev) + '</div>' +
      (perEvent
        ? '<div class="lsx-f"><div class="lsx-fl">Event</div><div class="lsx-select"><span>' + svg(CICON.click) + esc(r.event || 'Email Clicked') + '</span>' + svg(I.chev) + '</div></div>' +
          '<div class="lsx-f"><div class="lsx-fl">Points per event</div><div class="lsx-amt lsx-amount">' + amount + '</div></div>' +
          '<div class="lsx-f"><div class="lsx-fl">Lookback</div><div class="lsx-select"><span>' + esc(r.lookback_mode || 'Within a time window') + '</span>' + svg(I.chev) + '</div></div>' +
          '<div class="lsx-pair lsx-f"><div><div class="lsx-fl">Lookback amount</div><div class="lsx-amt lsx-lookback">' + num(lb.amount, 30) + '</div></div>' +
            '<div><div class="lsx-fl">Time unit</div><div class="lsx-select"><span>' + esc(lb.unit || 'days') + '</span>' + svg(I.chev) + '</div></div></div>'
        : '<div class="lsx-f"><div class="lsx-fl">Amount</div><div class="lsx-amt lsx-amount">' + amount + '</div></div>');
    c.innerHTML = '<div class="lsx-rule-top"><span class="lsx-rule-name">' + esc(r.name) + '</span><span class="lsx-rule-tools">' +
      svg(I.up) + svg(I.down) + svg(I.trash) + '</span></div>' +
      '<div class="lsx-rule-body"><div class="lsx-crit">' + critHtml + '</div><div class="lsx-pts">' + ptsHtml + '</div></div>';
    var o = { el: c, def: r, name: norm(r.name), perEvent: perEvent, amtEl: c.querySelector('.lsx-amount'), last: amount, amount: amount };
    // The card BUILDS: chips land in turn, the points fields after, the amount counts up.
    o.build = function (tl, at, u) {
      var bits = [].slice.call(c.querySelectorAll('.lsx-chips, .lsx-addf, .lsx-mini'));
      gsap.set(bits, { autoAlpha: 0, x: -8 * u });
      tl.to(bits, { autoAlpha: 1, x: 0, duration: 0.3, ease: 'power3.out', stagger: 0.14 }, at);
      var fields = [].slice.call(c.querySelectorAll('.lsx-f'));
      var at2 = at + 0.14 * bits.length + 0.05;
      gsap.set(fields, { autoAlpha: 0, y: 6 * u });
      tl.to(fields, { autoAlpha: 1, y: 0, duration: 0.3, ease: 'power3.out', stagger: 0.1 }, at2);
      var amtAt = at2 + 0.1 * Math.max(0, fields.length - 1);
      countTo(tl, o.amtEl, 0, amount, amtAt, 0.6);
      var lbEl = c.querySelector('.lsx-lookback');
      if (lbEl) countTo(tl, lbEl, 0, num(lb.amount, 30), amtAt + 0.2, 0.6);
      return amtAt + 0.6;
    };
    return o;
  }

  // ── RULES: "Scoring rules" + "Add rule" over the cards ──
  function rulesView(data) {
    var v = div('lsx-rules');
    v.setAttribute('data-anchor', 'rules');
    v.innerHTML = '<div class="lsx-rules-head"><div class="lsx-rules-title"></div>' +
      '<span class="lsx-btn" data-anchor="add-rule" data-cursor-target="add-rule">' + svg(I.plus) + '<span>Add rule</span></span></div><div class="lsx-rule-list"></div>';
    v.querySelector('.lsx-rules-title').textContent = data.rules_title != null ? data.rules_title : 'Scoring rules';
    var list = v.querySelector('.lsx-rule-list');
    var defs = Array.isArray(data.rules) && data.rules.length ? data.rules : RULES;
    var cards = defs.map(function (r, i) { var o = ruleCard(r, i); list.appendChild(o.el); return o; });
    var r = {
      el: v, cards: cards, list: list,
      find: function (t) { var n = norm(t); return cards.filter(function (c) { return c.name === n; })[0] || null; },
      enter: function (tl, P, u) {
        var hd = v.querySelector('.lsx-rules-head');
        gsap.set(hd, { autoAlpha: 0, y: 8 * u });
        tl.to(hd, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power3.out' }, P(0.2));
        cards.forEach(function (c, i) {
          if (c.added) return;
          gsap.set(c.el, { autoAlpha: 0, y: 16 * u });
          tl.to(c.el, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power3.out' }, P(0.3 + i * 0.12));
        });
      },
      // add-rule: a new card joins the list at `at` (at the top, as the product does) and builds.
      add: function (tl, def, at, u) {
        var o = ruleCard(def, cards.length);
        o.added = true;
        list.insertBefore(o.el, list.firstChild);
        cards.push(o);
        flipAt(tl, at, function (on) { o.el.style.display = on ? '' : 'none'; });
        o.el.style.display = 'none';
        tl.fromTo(o.el, { autoAlpha: 0, y: -12 * u }, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power3.out', immediateRender: false }, at);
        o.build(tl, at + 0.3, u);
        return o;
      }
    };
    return r;
  }

  // ── PEOPLE: the search bar and the ranked list ──
  // unscored: the list before lead scoring -- people in the order given, each
  // with the SOURCE they came from where the score would be. crowd: N made-up
  // people put ahead of the given ones, so the list is long enough to scroll.
  var SOURCES = ['Newsletter', 'Webinar', 'Free trial', 'Site visit'];
  var FIRST = ['Alex', 'Jamie', 'Noah', 'Emma', 'Liam', 'Zoe', 'Ethan', 'Mia', 'Lucas', 'Chloe', 'Mateo', 'Isla', 'Sam', 'Nora', 'Leo', 'Ruby', 'Kai', 'Elena', 'Omar', 'Grace', 'Hugo', 'Ivy', 'Felix', 'Julia'];
  var LAST = ['Martin', 'Patel', 'Novak', 'Rossi', 'Berg', 'Tanaka', 'Moreau', 'Silva', 'Quinn', 'Hale', 'Costa', 'Lind', 'Ward', 'Sato', 'Brandt', 'Reyes', 'Kowal', 'Dunn', 'Ito', 'Vance'];
  var DOMAINS = ['brightpath.io', 'oakline.co', 'helixhq.com', 'tidewell.io', 'cobaltworks.co', 'pinegrove.com', 'loomly.io', 'redfern.co', 'stackyard.io', 'quillhouse.com'];
  function crowdOf(n, seed, sources) {
    var x = (num(seed, 7) * 9301 + 49297) % 233280 || 1;
    var rnd = function () { x = (x * 9301 + 49297) % 233280; return x / 233280; };
    var out = [], used = {};
    for (var i = 0; i < n; i++) {
      var f, l, tries = 0;
      do { f = FIRST[Math.floor(rnd() * FIRST.length)]; l = LAST[Math.floor(rnd() * LAST.length)]; } while (used[f + l] && ++tries < 20);
      used[f + l] = true;
      out.push({ name: f + ' ' + l, email: f.toLowerCase() + '@' + DOMAINS[Math.floor(rnd() * DOMAINS.length)],
        score: Math.floor(rnd() * 60), source: sources[Math.floor(rnd() * sources.length)] });
    }
    return out;
  }
  function peopleList(data, opts) {
    var unscored = data.unscored === true;
    var sources = Array.isArray(data.sources) && data.sources.length ? data.sources : SOURCES;
    var wrap = div('lsx-list');
    wrap.setAttribute('data-anchor', 'list');
    var hasTotal = data.total != null;
    wrap.innerHTML = '<div class="lsx-list-head"><span>' + (hasTotal ? '<span class="lsx-total"></span> people' : 'Person') + '</span>' +
      (unscored ? '<span class="lsx-sort">Source</span>' : '<span class="lsx-sort">Score' + svg(I.down) + '</span>') + '</div><div class="lsx-rows"><div class="lsx-track"></div></div>';
    var totalEl = wrap.querySelector('.lsx-total');
    if (totalEl) totalEl.textContent = fmt(num(data.total, 0));
    var rowsWrap = wrap.querySelector('.lsx-rows');
    var track = wrap.querySelector('.lsx-track');
    var given = Array.isArray(data.people) && data.people.length ? data.people : PEOPLE;
    var crowd = Math.max(0, Math.min(400, Math.round(num(data.crowd, 0))));
    var defs = crowd ? crowdOf(crowd, data.seed, sources).concat(given) : given;
    var max = Math.max(1, num(data.rows, opts.rows || 12));
    // Without a crowd the list shows its first `rows`; with one every row is
    // built and `rows` is the window the list scrolls through.
    var shown = crowd ? defs : defs.slice(0, max);
    var win = Math.min(max, shown.length);
    rowsWrap.style.height = 'calc(' + win + ' * 62 * var(--u))';
    track.style.height = 'calc(' + shown.length + ' * 62 * var(--u))';
    var rows = shown.map(function (p, i) {
      var r = div('lsx-row');
      r.setAttribute('data-anchor', 'row-' + i);
      r.setAttribute('data-cursor-target', 'row-' + slug(p.name));
      var color = p.color || AV[i % AV.length];
      r.innerHTML = '<span class="lsx-av" style="background:' + color + '">' + esc(p.initials || initials(p.name)) + '</span>' +
        '<div class="lsx-who"><div class="lsx-name">' + esc(p.name) + '</div><div class="lsx-email">' + esc(p.email || '') + '</div></div>' +
        (unscored ? '<span class="lsx-src"></span>' : '<span class="lsx-row-score"></span>');
      track.appendChild(r);
      var v = num(p.score, 0);
      var o = { el: r, scoreEl: r.querySelector('.lsx-row-score'), name: norm(p.name), def: p, value: v, now: v, color: color, index: i };
      if (unscored) r.querySelector('.lsx-src').textContent = p.source || sources[i % sources.length];
      else o.scoreEl.textContent = String(v);
      return o;
    });
    // Rank order: the highest score first, ties keep the given order. An
    // unscored list keeps the order it was given.
    var ranks = function () {
      var order = unscored ? rows.slice() : rows.slice().sort(function (a, b) { return b.now - a.now || a.index - b.index; });
      var m = {}; order.forEach(function (o, k) { m[o.index] = k; }); return m;
    };
    var rank = ranks();
    rows.forEach(function (o) { gsap.set(o.el, { yPercent: rank[o.index] * 100 }); });
    var selected = null;
    var top = 0;
    var L = {
      el: wrap, rows: rows,
      find: function (t) { var n = norm(t); return rows.filter(function (o) { return o.name === n; })[0] || null; },
      // A row's score set before the film starts (a climb starts low): re-rank now.
      setNow: function (o, v) {
        o.now = v; o.scoreEl.textContent = String(v);
        rank = ranks();
        rows.forEach(function (x) { gsap.set(x.el, { yPercent: rank[x.index] * 100 }); });
      },
      selectNow: function (o) { rows.forEach(function (x) { x.el.classList.toggle('is-sel', x === o); }); selected = o; },
      selectAt: function (tl, o, at) {
        var was = selected;
        flipAt(tl, at, function (on) { rows.forEach(function (x) { x.el.classList.toggle('is-sel', x === (on ? o : was)); }); });
        selected = o;
      },
      // A row's score rolls to `to`; rows it passes slide into their new places.
      count: function (tl, o, to, at, dur) {
        if (!o.scoreEl) return;
        countTo(tl, o.scoreEl, o.now, to, at, dur);
        o.now = to;
        var next = ranks();
        rows.forEach(function (x) {
          if (next[x.index] === rank[x.index]) return;
          tl.fromTo(x.el, { yPercent: rank[x.index] * 100 }, { yPercent: next[x.index] * 100, duration: 0.5, ease: 'power2.inOut', immediateRender: false }, at + dur * 0.4);
        });
        rank = next;
      },
      // The list scrolls so row `to` (a name, an index or 'end') sits at the top
      // of the window; it never scrolls past the last row.
      scroll: function (tl, to, at, dur, ease) {
        var k = to === 'end' ? rows.length - win : (typeof to === 'number' ? to : (L.find(to) ? rank[L.find(to).index] : 0));
        k = Math.max(0, Math.min(rows.length - win, Math.round(k)));
        tl.fromTo(track, { yPercent: -top / rows.length * 100 }, { yPercent: -k / rows.length * 100, duration: dur, ease: ease || 'power2.inOut', immediateRender: false }, at);
        top = k;
      },
      total: function (tl, to, at, dur) { if (totalEl) countTo(tl, totalEl, num(data.total, 0), to, at, dur, fmt); },
      // mark: these rows light up (the brand edge and a warm wash); dim: every
      // row not marked by then fades back.
      mark: function (tl, list, at, color) {
        list.forEach(function (o) {
          o.marked = true;
          if (color) o.el.style.setProperty('--lsx-mark', color);
          flipAt(tl, at, function (on) { o.el.classList.toggle('is-mark', on); });
        });
      },
      dim: function (tl, at, dur) {
        var rest = rows.filter(function (o) { return !o.marked; }).map(function (o) { return o.el; });
        if (rest.length) tl.to(rest, { opacity: 0.28, filter: 'grayscale(1)', duration: dur, ease: 'power1.out' }, at);
      },
      enter: function (tl, P, u, skip) {
        rows.forEach(function (o, i) {
          if (i >= win + 2) return;
          var at = 0.3 + i * 0.06;
          gsap.set(o.el, { autoAlpha: 0, x: -10 * u });
          tl.to(o.el, { autoAlpha: 1, x: 0, duration: 0.35, ease: 'power3.out' }, P(at));
          if (o !== skip && o.scoreEl) countTo(tl, o.scoreEl, 0, o.value, P(at + 0.05), 0.8);
        });
      }
    };
    return L;
  }
  function searchBar(data) {
    var s = div('lsx-search', svg(I.search) + '<span class="lsx-search-ph"></span>');
    s.setAttribute('data-anchor', 'search');
    s.querySelector('.lsx-search-ph').textContent = data.search_placeholder != null ? data.search_placeholder : 'Search people...';
    return s;
  }

  // ── BREAKDOWN: one person's published score and how it was calculated ──
  // person: {name, email, title?, initials?, color?, score?}; defs: the rule rows.
  function breakdownPane(data, person, defs, climb) {
    var pane = div('lsx-pane');
    pane.setAttribute('data-anchor', 'detail');
    pane.innerHTML =
      '<div class="lsx-d-head"><div class="lsx-d-who"><span class="lsx-av"></span><div class="lsx-d-id">' +
        '<div class="lsx-d-name"><span class="lsx-d-name-text"></span>' + svg(I.ext) + '</div><div class="lsx-d-email"></div><div class="lsx-d-title"></div></div></div>' +
        '<div class="lsx-d-score" data-anchor="score"><div class="lsx-d-score-label"></div><div class="lsx-d-score-val"></div><div class="lsx-d-eval"></div></div></div>' +
      '<div class="lsx-d-rule-head"><div class="lsx-d-rtitle"></div><div class="lsx-d-sub"></div></div>' +
      '<div class="lsx-breakdown" data-anchor="breakdown"></div>';
    var av = pane.querySelector('.lsx-av');
    av.textContent = person.initials || initials(person.name);
    av.style.background = person.color || AV[0];
    pane.querySelector('.lsx-d-name-text').textContent = person.name || '';
    pane.querySelector('.lsx-d-email').textContent = person.email || '';
    var title = pane.querySelector('.lsx-d-title');
    if (person.title) title.textContent = person.title; else title.style.display = 'none';
    pane.querySelector('.lsx-d-score-label').textContent = data.score_label != null ? data.score_label : 'Published score';
    pane.querySelector('.lsx-d-eval').textContent = data.evaluated != null ? data.evaluated : 'Evaluated today, 9:41 AM';
    pane.querySelector('.lsx-d-rtitle').textContent = data.breakdown_title != null ? data.breakdown_title : 'How this score was calculated';
    pane.querySelector('.lsx-d-sub').textContent = data.breakdown_subtitle != null ? data.breakdown_subtitle : 'Rules from the last completed evaluation.';
    if (!defs.length) pane.querySelector('.lsx-d-rule-head').style.display = 'none';
    var brWrap = pane.querySelector('.lsx-breakdown');
    var rules = defs.map(function (b, i) {
      var r = div('lsx-br');
      r.setAttribute('data-anchor', 'rule-' + i);
      r.innerHTML = '<span class="lsx-br-ico">' + svg(I.dash, 'lsx-br-dash') + svg(I.check, 'lsx-br-check') + '</span>' +
        '<div class="lsx-br-main"><div class="lsx-br-label">' + esc(b.label) + '</div><div class="lsx-br-note"></div></div><span class="lsx-br-pts"></span>';
      brWrap.appendChild(r);
      var o = { el: r, def: b, name: norm(b.label), pts: num(b.points, 0),
        noteEl: r.querySelector('.lsx-br-note'), ptsEl: r.querySelector('.lsx-br-pts'),
        dash: r.querySelector('.lsx-br-dash'), check: r.querySelector('.lsx-br-check') };
      o.onNote = 'Matched' + (b.note ? ' · ' + b.note : '');
      o.offNote = b.off_note || "Didn't match";
      o.final = !!b.matched;
      o.on = o.final && !climb;
      return o;
    });
    var paint = function (o, on) {
      o.el.classList.toggle('is-on', on);
      o.noteEl.textContent = on ? o.onNote : o.offNote;
      o.ptsEl.textContent = on ? signed(o.pts) : '0';
      o.dash.style.opacity = on ? 0 : 1;
      o.check.style.opacity = on ? 1 : 0;
    };
    rules.forEach(function (o) { paint(o, o.on); });
    var scoreEl = pane.querySelector('.lsx-d-score-val');
    var settled = rules.reduce(function (s, o) { return s + (o.final ? o.pts : 0); }, 0);
    var published = person.score != null ? num(person.score, settled) : settled;
    var base = published - settled;   // points from rules the list doesn't show
    var B = {
      el: pane, rules: rules, scoreEl: scoreEl, published: published, now: climb ? base : published,
      find: function (t) { var n = norm(t); return rules.filter(function (o) { return o.name === n; })[0] || rules.filter(function (o) { return n && o.name.indexOf(n) >= 0; })[0] || null; },
      // match: the rule turns Matched and the score climbs by its points.
      // onScore(from, to, at, dur) lets the screen move the person's row too.
      match: function (tl, o, at, onScore) {
        if (o.on) return;
        o.on = true;
        flipAt(tl, at, function (on) { o.el.classList.toggle('is-on', on); o.noteEl.textContent = on ? o.onNote : o.offNote; });
        tl.fromTo(o.dash, { opacity: 1 }, { opacity: 0, duration: 0.15, immediateRender: false }, at);
        tl.fromTo(o.check, { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.35, ease: 'back.out(2.4)', immediateRender: false }, at);
        countTo(tl, o.ptsEl, 0, o.pts, at, 0.5, signed);
        B.count(tl, B.now + o.pts, at, 0.6, onScore);
      },
      count: function (tl, to, at, dur, onScore) {
        countTo(tl, scoreEl, B.now, to, at, dur);
        if (onScore) onScore(B.now, to, at, dur);
        B.now = to;
      },
      enter: function (tl, P, u) {
        var head = pane.querySelector('.lsx-d-head');
        gsap.set(head, { autoAlpha: 0, y: 10 * u });
        tl.to(head, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power3.out' }, P(0.35));
        if (!climb) countTo(tl, scoreEl, 0, published, P(0.45), 1.1);
        var rh = pane.querySelector('.lsx-d-rule-head');
        gsap.set(rh, { autoAlpha: 0 });
        tl.to(rh, { autoAlpha: 1, duration: 0.35 }, P(0.55));
        rules.forEach(function (o, i) {
          gsap.set(o.el, { autoAlpha: 0, y: 8 * u });
          tl.to(o.el, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power3.out' }, P(0.65 + i * 0.08));
        });
      }
    };
    scoreEl.textContent = String(B.now);
    return B;
  }

  // ── the script: verbs every piece shares, plus its own ──
  // own: { verb: function (action, at, target) -> true when handled }
  // findEl(target) -> element for highlight / set-text / cursor targets.
  function script(tl, el, root, data, ctx, own, findEl, regions) {
    var find = function (t) {
      var e = findEl(t); if (e) return e;
      var g = regions[norm(t)]; if (g) return root.querySelector(g);
      var n = norm(t); if (!n) return null;
      var all = root.querySelectorAll('.lsx-card *');
      for (var i = 0; i < all.length; i++) if (all[i].children.length === 0 && norm(all[i].textContent) === n) return all[i];
      return null;
    };
    var cursorSlug = function (t) {
      var e = find(t);
      while (e && e !== root) { if (e.getAttribute && e.getAttribute('data-cursor-target')) return e.getAttribute('data-cursor-target'); e = e.parentNode; }
      return t;
    };
    var steps = (Array.isArray(data.script) ? data.script : []).filter(Boolean).slice()
      .sort(function (a, b) { return num(a.at, 0) - num(b.at, 0); });
    var passOn = [];
    steps.forEach(function (a) {
      var at = Math.max(0, num(a.at, 0));
      var tgt = a.target != null ? a.target : a.text;
      if (own[a.action] && own[a.action](a, at, tgt)) return;
      if (a.action === 'highlight') {
        var host = find(tgt);
        if (!host) return;
        if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
        var ring = div('lsx-hl');
        var col = a.color || data.accent || C.accent;
        ring.style.borderColor = col;
        var m = /^#?([0-9a-f]{6})$/i.exec(col);
        if (m) { var n = parseInt(m[1], 16); ring.style.background = 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',0.07)'; }
        host.appendChild(ring);
        tl.fromTo(ring, { autoAlpha: 0, scale: 1.04 }, { autoAlpha: 1, scale: 1, duration: 0.25, ease: 'power2.out', immediateRender: false }, at);
        if (a.hold !== true) tl.to(ring, { autoAlpha: 0, duration: 0.35, ease: 'power1.in' }, at + 0.25 + num(a.duration, 1.6));
        return;
      }
      if (a.action === 'set-text') {
        var te = find(tgt);
        if (!te) return;
        var was = te.textContent, now = String(a.to != null ? a.to : '');
        flipAt(tl, at, function (on) { te.textContent = on ? now : was; });
        return;
      }
      var copy = {}; for (var key in a) copy[key] = a[key];
      if (copy.target != null) copy.target = cursorSlug(copy.target);
      passOn.push(copy);
    });
    if (passOn.length) runScript(tl, el, passOn, data.cursor_targets || {}, ctx, {});
  }

  function cardIn(tl, f, P) {
    if (f.docked) return;
    gsap.set(f.card, { autoAlpha: 0, y: 16 * f.u() });
    tl.to(f.card, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power3.out' }, P(0.05));
  }
  function addHeader(f, data, tab) {
    var h = header(data);
    f.card.appendChild(h.el);
    f.header = h;
    h.show(tab);
    return h;
  }
  function whichTab(t) { var n = norm(t); return n === 'rules' || n === 'distribution' ? n : 'people'; }
  function timing(data) { var AT = num(data.at, 0); return function (t) { return Math.max(0, t + AT); }; }
  function climbing(data) { return { on: !!data.climb, at: num(data.climb_at, 1.4), step: num(data.climb_interval, 0.55) }; }

  // ════════════ TIERS: the Distribution tab ════════════
  // A tier is a score band, highest first: [{name, from, color}]; the last
  // catches everyone else (its from is ignored). The chart's buckets carry the
  // counts; a bucket belongs to the tier its lower edge falls in, so the cards,
  // the bars and the list always agree. A "state" is the bands plus the
  // selected tier; set-tier / select-tier move between states on the timeline.
  var TIER_COLORS = ['#A24734', '#F27040', '#425AD1', '#10762D', '#995674', '#B98A1E'];
  var TIERS = [{ name: 'Hot', from: 90 }, { name: 'Warm', from: 50 }, { name: 'Cold' }];
  var BUCKETS = [1850, 1420, 1080, 860, 720, 640, 560, 470, 390, 320, 260, 180, 120];
  var TINTS = [['#986101', 'rgba(214, 160, 40, 0.2)'], ['#425AD1', 'rgba(66, 90, 209, 0.14)'], ['#10762D', 'rgba(16, 118, 45, 0.14)'],
    ['#A24734', 'rgba(162, 71, 52, 0.14)'], ['#995674', 'rgba(153, 86, 116, 0.16)']];
  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }
  function rgba(hex, a) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return hex;
    var n = parseInt(m[1], 16);
    return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  function tierModel(data) {
    var defs = Array.isArray(data.tiers) && data.tiers.length ? data.tiers : TIERS;
    var tiers = defs.map(function (t, i) { return { name: String(t.name || 'Tier ' + (i + 1)), color: t.color || TIER_COLORS[i % TIER_COLORS.length], count: t.count }; });
    var froms = defs.map(function (t, i) { return i === defs.length - 1 ? null : num(t.from, 0); });
    var size = Math.max(1, num(data.bucket_size, 10));
    var raw = Array.isArray(data.buckets) && data.buckets.length ? data.buckets : BUCKETS;
    var buckets = raw.map(function (b, i) {
      var o = typeof b === 'object' && b ? b : { count: b };
      var from = num(o.from, i * size);
      return { from: from, count: num(o.count, 0), label: o.label != null ? String(o.label) : (i === raw.length - 1 ? from + '+' : String(from)) };
    });
    var people = (Array.isArray(data.people) && data.people.length ? data.people : PEOPLE).map(function (p, i) {
      var t = TINTS[i % TINTS.length];
      return { def: p, name: norm(p.name), score: num(p.score, 0), ink: t[0], tint: t[1] };
    });
    var unscored = Math.max(0, num(data.unscored, 0));
    var scored = buckets.reduce(function (s, b) { return s + b.count; }, 0);
    var M = {
      tiers: tiers, buckets: buckets, people: people, unscored: unscored, scored: scored, size: size,
      tierOf: function (score, fr) { for (var i = 0; i < fr.length; i++) if (fr[i] != null && score >= fr[i]) return i; return fr.length - 1; },
      find: function (t) { var n = norm(t); for (var i = 0; i < tiers.length; i++) if (norm(tiers[i].name) === n) return i; return n === 'unscored' ? -2 : -1; },
      // Everything a state shows, worked out once.
      state: function (fr, sel, initial) {
        var counts = tiers.map(function () { return 0; });
        buckets.forEach(function (b) { counts[M.tierOf(b.from, fr)] += b.count; });
        if (initial) tiers.forEach(function (t, i) { if (t.count != null) counts[i] = num(t.count, counts[i]); });
        var all = scored + unscored || 1;
        var ranges = fr.map(function (f, i) {
          if (fr.length === 1) return 'Everyone';
          if (i === 0) return f + ' and up';
          if (i === fr.length - 1) return 'Below ' + fr[i - 1];
          return f + ' to ' + (fr[i - 1] - 1);
        });
        return { froms: fr.slice(), sel: sel, counts: counts, ranges: ranges,
          pcts: counts.map(function (c) { return Math.round(c / all * 100) + '%'; }), unPct: Math.round(unscored / all * 100) + '%' };
      }
    };
    var sel0 = data.selected_tier != null ? M.find(data.selected_tier) : 0;
    M.start = M.state(froms, sel0 < 0 && sel0 !== -2 ? 0 : sel0, true);
    return M;
  }

  // The controller: every widget registers apply(state) (the look at a state)
  // and change(tl, from, to, at) (what animates between two states).
  function tierCtl(tl, M) {
    var ws = [];
    var C2 = {
      cur: M.start,
      add: function (w) { ws.push(w); if (w.apply) w.apply(C2.cur); return w; },
      go: function (next, at) {
        var prev = C2.cur;
        flipAt(tl, at, function (on) { ws.forEach(function (w) { if (w.apply) w.apply(on ? next : prev); }); });
        ws.forEach(function (w) { if (w.change) w.change(tl, prev, next, at); });
        C2.cur = next;
      },
      select: function (name, at) { var i = M.find(name); if (i === -1 || i === C2.cur.sel) return; C2.go(M.state(C2.cur.froms, i), at); },
      setFrom: function (name, from, at) {
        var i = M.find(name); if (i < 0 || i === M.tiers.length - 1) return;
        var fr = C2.cur.froms.slice(); fr[i] = num(from, fr[i]);
        for (var k = 1; k < fr.length - 1; k++) if (fr[k] != null && fr[k] >= fr[k - 1]) return;   // bands must stay in order
        C2.go(M.state(fr, C2.cur.sel), at);
      }
    };
    return C2;
  }

  // ── the tier cards: Hot / Warm / Cold / Unscored ──
  function tierCards(M, data) {
    var wrap = div('');
    var head = div('lsx-sec-head', '<span class="lsx-h2">' + svg(I.layers) + '<span>Tiers</span></span>' +
      '<span class="lsx-btn" data-anchor="edit-tiers" data-cursor-target="edit-tiers"><span>Edit tiers</span></span>');
    if (data.tiers_title === false) head.style.display = 'none';
    wrap.appendChild(head);
    var grid = div('lsx-tiers');
    grid.setAttribute('data-anchor', 'tiers');
    wrap.appendChild(grid);
    var card = function (name, color, i) {
      var c = div('lsx-tier', '<div class="lsx-tier-name"><span class="lsx-tier-dot" style="background:' + color + '"></span><span>' + esc(name) + '</span></div>' +
        '<div class="lsx-tier-count">0</div><div class="lsx-tier-range"></div>');
      c.setAttribute('data-anchor', 'tier-' + i);
      c.setAttribute('data-cursor-target', 'tier-' + slug(name));
      grid.appendChild(c);
      return { el: c, count: c.querySelector('.lsx-tier-count'), range: c.querySelector('.lsx-tier-range') };
    };
    var cards = M.tiers.map(function (t, i) { return card(t.name, t.color, i); });
    var un = data.show_unscored === false ? null : card('Unscored', C.ink, 'unscored');
    var W = {
      el: wrap, cards: cards,
      apply: function (s) {
        cards.forEach(function (c, i) { c.el.classList.toggle('is-sel', s.sel === i); c.range.textContent = s.pcts[i] + ' · ' + s.ranges[i]; });
        if (un) { un.el.classList.toggle('is-sel', s.sel === -2); un.range.textContent = s.unPct + ' · Not scored yet'; }
      },
      change: function (tl, a, b, at) { cards.forEach(function (c, i) { if (a.counts[i] !== b.counts[i]) countTo(tl, c.count, a.counts[i], b.counts[i], at, 0.7, fmt); }); },
      enter: function (tl, P, u, s) {
        gsap.set(head, { autoAlpha: 0, y: 6 * u });
        tl.to(head, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power3.out' }, P(0.15));
        gsap.set(grid, { autoAlpha: 0, y: 10 * u });
        tl.to(grid, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power3.out' }, P(0.2));
        cards.forEach(function (c, i) { countTo(tl, c.count, 0, s.counts[i], P(0.3 + i * 0.08), 1.1, fmt); });
        if (un) countTo(tl, un.count, 0, M.unscored, P(0.3 + cards.length * 0.08), 1.1, fmt);
      },
      settle: function (s) { cards.forEach(function (c, i) { c.count.textContent = fmt(s.counts[i]); }); if (un) un.count.textContent = fmt(M.unscored); }
    };
    return W;
  }

  // ── the score distribution: one bar per bucket, coloured by its tier ──
  function tierChart(M, data, plotH) {
    var wrap = div('lsx-chart-wrap');
    var head = div('lsx-sec-head', '<span class="lsx-h2">Score distribution</span><span class="lsx-aside"></span>');
    head.querySelector('.lsx-aside').textContent = fmt(M.scored) + ' scored · ' + fmt(M.unscored) + ' unscored';
    wrap.appendChild(head);
    var box = div('lsx-chart');
    box.setAttribute('data-anchor', 'chart');
    box.style.setProperty('--lsx-plot-h', String(plotH));
    var plot = div('lsx-plot');
    box.appendChild(plot);
    var max = M.buckets.reduce(function (m, b) { return Math.max(m, b.count); }, 1);
    var raw = max / 4, mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
    var step = [1, 2, 2.5, 3, 5, 10].map(function (k) { return k * mag; }).filter(function (v) { return v >= raw; })[0] || raw;
    var top = step * 4;
    for (var g = 0; g <= 4; g++) {
      var y = (1 - g / 4) * 100;
      var line = div('lsx-grid-line'); line.style.top = y + '%'; plot.appendChild(line);
      var lab = div('lsx-ylab'); lab.style.top = y + '%'; lab.textContent = String(Math.round(step * g)); plot.appendChild(lab);
    }
    var barsEl = div('lsx-bars');
    plot.appendChild(barsEl);
    var xl = div('lsx-xlabs');
    box.appendChild(xl);
    var bars = M.buckets.map(function (b, i) {
      var e = div('lsx-bar');
      e.style.height = (b.count / top * 100) + '%';
      e.setAttribute('data-anchor', 'bar-' + i);
      e.setAttribute('data-cursor-target', 'bar-' + i);
      barsEl.appendChild(e);
      var l = div('lsx-xlab'); l.textContent = b.label; xl.appendChild(l);
      return { el: e, b: b };
    });
    wrap.appendChild(box);
    var emph = data.emphasis !== false;
    var W = {
      el: wrap, bars: bars,
      // A bar takes its tier's colour; the selected tier's bars stand forward.
      apply: function (s) {
        bars.forEach(function (o) {
          var t = M.tierOf(o.b.from, s.froms);
          var a = !emph || s.sel < 0 ? 0.42 : (t === s.sel ? 0.85 : 0.22);
          o.el.style.background = rgba(M.tiers[t].color, a);
          o.el.setAttribute('data-tier', M.tiers[t].name);
        });
      },
      enter: function (tl, P) {
        bars.forEach(function (o, i) {
          gsap.set(o.el, { scaleY: 0 });
          tl.to(o.el, { scaleY: 1, duration: 0.6, ease: 'power3.out' }, P(0.45 + i * 0.05));
        });
      }
    };
    return W;
  }

  // ── the people in the selected tier ──
  function tierList(M, data, rows) {
    var wrap = div('');
    var head = div('lsx-sec-head', '<span class="lsx-h2"><span class="lsx-tl-name"></span><span class="lsx-h2-sub"></span></span>' +
      '<span class="lsx-aside" data-cursor-target="open-people">Open in People tab' + svg(I.ext) + '</span>');
    wrap.appendChild(head);
    var box = div('lsx-tlist');
    box.setAttribute('data-anchor', 'tier-list');
    wrap.appendChild(box);
    var nameEl = head.querySelector('.lsx-tl-name'), subEl = head.querySelector('.lsx-h2-sub');
    var els = M.people.map(function (p) {
      var r = div('lsx-trow', '<span class="lsx-av" style="background:' + p.tint + ';color:' + p.ink + '">' + esc(p.def.initials || initials(p.def.name)) + '</span>' +
        '<div class="lsx-who"><div class="lsx-name">' + esc(p.def.name) + '</div><div class="lsx-email">' + esc(p.def.email || '') + '</div></div>' +
        '<span class="lsx-trow-score">' + p.score + '</span>');
      r.setAttribute('data-cursor-target', 'person-' + slug(p.def.name));
      box.appendChild(r);
      return { el: r, p: p };
    });
    var empty = div('lsx-tlist-empty', 'No one in this tier yet.');
    box.appendChild(empty);
    var W = {
      el: wrap,
      apply: function (s) {
        var name = s.sel === -2 ? 'Unscored' : (M.tiers[s.sel] || M.tiers[0]).name;
        var count = s.sel === -2 ? M.unscored : s.counts[Math.max(0, s.sel)];
        nameEl.textContent = name;
        subEl.textContent = fmt(count) + (count === 1 ? ' person' : ' people');
        var mine = s.sel === -2 ? [] : els.filter(function (o) { return M.tierOf(o.p.score, s.froms) === Math.max(0, s.sel); })
          .sort(function (a, b) { return b.p.score - a.p.score; }).slice(0, rows);
        els.forEach(function (o) { o.el.style.display = 'none'; });
        mine.forEach(function (o, k) { o.el.style.display = ''; o.el.style.order = String(k); box.appendChild(o.el); });
        empty.style.display = mine.length ? 'none' : '';
      },
      // A new tier: the list re-fills -- old rows out, new rows in.
      change: function (tl, a, b, at) {
        if (a.sel === b.sel && a.froms.join() === b.froms.join()) return;
        tl.fromTo(box, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power3.out', immediateRender: false }, at);
        tl.fromTo(head, { autoAlpha: 0.3 }, { autoAlpha: 1, duration: 0.3, immediateRender: false }, at);
      },
      enter: function (tl, P, u) {
        gsap.set(wrap, { autoAlpha: 0, y: 10 * u });
        tl.to(wrap, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power3.out' }, P(0.9));
      }
    };
    return W;
  }

  // ── the Edit tiers dialog ──
  function tierEditor(M, data) {
    var d = div('lsx-dialog');
    d.setAttribute('data-anchor', 'dialog');
    d.innerHTML = '<div class="lsx-dlg-title">Tiers</div><span class="lsx-dlg-x">' + svg(I.close) + '</span>' +
      '<div class="lsx-dlg-help">Set where each tier starts, highest first. Each tier ends where the one above it begins, and the last tier catches everyone else. Drag a tier to change its place.</div>' +
      '<div class="lsx-ed-head"><span></span><span></span><span>Tier</span><span class="lsx-r">From</span><span class="lsx-r">To</span><span></span></div>' +
      '<div class="lsx-ed-rows"></div>' +
      '<span class="lsx-btn lsx-ed-add" data-anchor="add-tier" data-cursor-target="add-tier">' + svg(I.plus) + '<span>Add tier</span></span>' +
      '<div class="lsx-ed-foot"><span class="lsx-btn" data-cursor-target="cancel">Cancel</span><span class="lsx-btn lsx-dark" data-anchor="save-tiers" data-cursor-target="save-tiers">Save tiers</span></div>';
    var list = d.querySelector('.lsx-ed-rows');
    var mk = function (t) {
      var r = div('lsx-ed-row', '<span class="lsx-grip">' + svg(I.grip) + '</span><span class="lsx-tier-dot" style="background:' + t.color + '"></span>' +
        '<span class="lsx-input lsx-ed-name"></span><span class="lsx-ed-from"></span><span class="lsx-r lsx-ed-to"></span><span class="lsx-trash">' + svg(I.trash) + '</span>');
      r.querySelector('.lsx-ed-name').textContent = t.name;
      r.setAttribute('data-cursor-target', 'edit-' + slug(t.name));
      return { el: r, name: r.querySelector('.lsx-ed-name'), from: r.querySelector('.lsx-ed-from'), to: r.querySelector('.lsx-ed-to') };
    };
    var rows = M.tiers.map(function (t) { var o = mk(t); list.appendChild(o.el); return o; });
    var paint = function (fr) {
      rows.forEach(function (o, i) {
        var last = i === fr.length - 1;
        o.from.className = last ? 'lsx-ed-from lsx-r lsx-ed-any' : 'lsx-ed-from lsx-input lsx-r';
        o.from.textContent = last ? 'Any' : String(fr[i]);
        o.to.textContent = i === 0 ? 'Any' : String(fr[i - 1] - 1);
        o.to.classList.toggle('lsx-ed-any', i === 0);
      });
    };
    var W = {
      el: d, rows: rows,
      apply: function (s) { if (s.froms.length === rows.length) paint(s.froms); },
      // The From number rolls; the To of the tier below follows.
      change: function (tl, a, b, at) {
        rows.forEach(function (o, i) {
          if (i < b.froms.length - 1 && a.froms[i] !== b.froms[i]) countTo(tl, o.from, a.froms[i], b.froms[i], at, 0.5);
        });
      },
      // add-tier: a row slides in above the catch-all and its name types itself.
      add: function (tl, def, at, u, fr) {
        var t = { name: String(def.name || 'New tier'), color: def.color || TIER_COLORS[rows.length % TIER_COLORS.length] };
        var o = mk(t);
        list.insertBefore(o.el, rows[rows.length - 1].el);
        o.from.className = 'lsx-ed-from lsx-input lsx-r'; o.from.textContent = def.from != null ? String(def.from) : '';
        var below = rows[rows.length - 1];
        var prevTo = below.to.textContent;
        o.to.textContent = rows.length > 1 ? String(num(fr[rows.length - 2], 0) - 1) : 'Any';
        flipAt(tl, at, function (on) {
          o.el.style.display = on ? '' : 'none';
          below.to.textContent = on && def.from != null ? String(num(def.from, 0) - 1) : prevTo;
        });
        o.el.style.display = 'none';
        tl.fromTo(o.el, { autoAlpha: 0, y: -8 * u }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power3.out', immediateRender: false }, at);
        typeInto(tl, o.name, t.name, at + 0.35, num(def.speed, 0.07));
      },
      enter: function (tl, P, u) {
        rows.forEach(function (o, i) {
          gsap.set(o.el, { autoAlpha: 0, y: 6 * u });
          tl.to(o.el, { autoAlpha: 1, y: 0, duration: 0.3, ease: 'power3.out' }, P(0.3 + i * 0.08));
        });
      }
    };
    return W;
  }
  // Text typed one character at a time, with a caret while it types.
  function typeInto(tl, el, text, at, per) {
    var o = { n: 0 };
    el.textContent = '';
    tl.fromTo(o, { n: 0 }, { n: text.length, duration: Math.max(0.05, text.length * per), ease: 'none', immediateRender: false,
      onUpdate: function () { var k = Math.round(o.n); el.innerHTML = esc(text.slice(0, k)) + (k < text.length ? '<span class="lsx-caret"></span>' : ''); } }, at);
  }

  // The Distribution view's script verbs, shared by every piece that shows it.
  function tierVerbs(ctl, extra) {
    var v = {
      'select-tier': function (a, at, tgt) { ctl.select(tgt, at); return true; },
      'set-tier': function (a, at, tgt) { ctl.setFrom(tgt, a.from != null ? a.from : a.to, at); return true; }
    };
    for (var k in extra || {}) v[k] = extra[k];
    return v;
  }
  function tierFind(M, W) {
    return function (t) {
      var i = M.find(t);
      if (W.cards && i >= 0 && W.cards.cards[i]) return W.cards.cards[i].el;
      var m = /^bar[- ]?(\d+)$/.exec(norm(t).replace(/ /g, '-'));
      if (m && W.chart && W.chart.bars[+m[1]]) return W.chart.bars[+m[1]].el;
      return null;
    };
  }
  // Builds the Distribution view's parts into `host`, wires them, runs the entrance.
  function distributionView(host, M, data, opts) {
    var v = div('lsx-dist');
    v.setAttribute('data-anchor', 'distribution');
    if (opts.tall) v.classList.add('lsx-tall-grid');
    var W = {};
    if (opts.cards) { W.cards = tierCards(M, data); v.appendChild(W.cards.el); }
    if (opts.chart) { W.chart = tierChart(M, data, opts.plotH || 218); v.appendChild(W.chart.el); }
    if (opts.list) { W.list = tierList(M, data, opts.rows || 4); v.appendChild(W.list.el); }
    host.appendChild(v);
    W.el = v;
    W.wire = function (ctl) { ['cards', 'chart', 'list'].forEach(function (k) { if (W[k]) ctl.add(W[k]); }); };
    W.enter = function (tl, P, u) { ['cards', 'chart', 'list'].forEach(function (k) { if (W[k] && W[k].enter) W[k].enter(tl, P, u, M.start); }); };
    W.settle = function () { if (W.cards) W.cards.settle(M.start); };
    return W;
  }
  var DIST_REGIONS = { tiers: '.lsx-tiers', chart: '.lsx-chart', 'tier list': '.lsx-tlist', 'edit tiers': '[data-anchor="edit-tiers"]', distribution: '.lsx-dist',
    header: '.lsx-top', tabs: '.lsx-tabs', dialog: '.lsx-dialog', 'add tier': '.lsx-ed-add', 'save tiers': '[data-anchor="save-tiers"]' };

  // One mount for the four Distribution pieces: which parts it shows.
  function mountDist(el, data, ctx, parts) {
    var tl = gsap.timeline();
    var M = tierModel(data);
    var rows = Math.max(1, num(data.rows, 4));
    var base = function () {
      var h = 40, w = f.tall ? 600 : 1300;
      if (parts.cards) h += 48 + (f.tall ? 186 : 93) + 24;
      if (parts.chart) h += 36 + (f.tall ? 200 : 244) + 34 + 24;
      if (parts.list) h += 36 + 62 * rows + 24;
      if (parts.cards && !parts.chart && !parts.list) w = f.tall ? 600 : 1100;
      if (parts.list && !parts.chart && !parts.cards) w = f.tall ? 600 : 900;
      return [w, h - 24];
    };
    var f = frame(el, data, base, parts.cards && !parts.chart && !parts.list ? 0.6 : 1.1);
    var h = data.header ? addHeader(f, data, 'distribution') : null;
    if (!parts.chart) f.card.style.height = 'auto';
    var V = distributionView(f.card, M, data, { cards: parts.cards, chart: parts.chart, list: parts.list, rows: rows, tall: f.tall, plotH: f.tall ? 200 : 218 });
    observe(el, f);
    var ctl = tierCtl(tl, M);
    V.wire(ctl);
    var P = timing(data);
    if ((data.entrance || 'rise') !== 'none') { cardIn(tl, f, P); if (h) h.enter(tl, P, f.u()); V.enter(tl, P, f.u()); } else V.settle();
    script(tl, el, f.root, data, ctx, tierVerbs(ctl), tierFind(M, V), DIST_REGIONS);
    return tl;
  }
  function mountTiers(el, data, ctx) { return mountDist(el, data, ctx, { cards: true }); }
  function mountDistribution(el, data, ctx) { return mountDist(el, data, ctx, { chart: true }); }
  function mountTierList(el, data, ctx) { return mountDist(el, data, ctx, { list: true }); }
  function mountDistributionView(el, data, ctx) { return mountDist(el, data, ctx, { cards: true, chart: true, list: true }); }

  // lead-score-tier-editor: the Edit tiers dialog.
  function mountTierEditor(el, data, ctx) {
    var tl = gsap.timeline();
    var M = tierModel(data);
    var f = frame(el, data, function () { return [512, 330 + 44 * (M.tiers.length + 1)]; }, 9);
    var E = tierEditor(M, data);
    f.card.appendChild(E.el);
    f.card.style.height = 'auto';
    observe(el, f);
    var ctl = tierCtl(tl, M);
    ctl.add(E);
    var P = timing(data);
    if ((data.entrance || 'rise') !== 'none') { cardIn(tl, f, P); E.enter(tl, P, f.u()); }
    script(tl, el, f.root, data, ctx, tierVerbs(ctl, {
      'add-tier': function (a, at) { E.add(tl, a.tier && typeof a.tier === 'object' ? a.tier : a, at, f.u(), ctl.cur.froms); return true; },
      'select-tier': function () { return true; }
    }), function (t) { var i = M.find(t); return i >= 0 && E.rows[i] ? E.rows[i].el : null; }, DIST_REGIONS);
    return tl;
  }

  // ════════════ the pieces ════════════

  // lead-score-tabs: the tab bar alone. switch-tab moves the underline.
  function mountTabs(el, data, ctx) {
    var tl = gsap.timeline();
    var f = frame(el, data, [800, 0]);
    var cur = whichTab(data.tab);
    var h = addHeader(f, data, cur);
    f.card.style.height = 'auto';
    h.el.style.borderBottom = '0';
    observe(el, f);
    var P = timing(data);
    if ((data.entrance || 'rise') !== 'none') { cardIn(tl, f, P); h.enter(tl, P, f.u()); }
    script(tl, el, f.root, data, ctx, {
      'switch-tab': function (a, at, tgt) {
        var t = h.find(a.to != null ? a.to : tgt); if (!t) return true;
        var from = cur; cur = t.name;
        flipAt(tl, at, function (on) { h.show(on ? t.name : from); });
        return true;
      }
    }, function (t) { var x = h.find(t); return x ? x.el : null; }, { tabs: '.lsx-tabs', status: '.lsx-status', save: '.lsx-save', header: '.lsx-top' });
    return tl;
  }

  // lead-score-rule: ONE rule card that builds itself.
  function mountRule(el, data, ctx) {
    var tl = gsap.timeline();
    var def = data.rule && typeof data.rule === 'object' ? data.rule : RULES[0];
    var per = norm(def.action) === 'points per event';
    var f = frame(el, data, function () { return f.tall ? [560, per ? 760 : 520] : [1100, per ? 470 : 300]; }, 0.55);
    f.root.classList.add('lsx-solo');
    f.card.style.background = 'transparent'; f.card.style.border = '0'; f.card.style.boxShadow = 'none';
    var o = ruleCard(def, 0);
    o.el.style.boxShadow = f.docked ? 'none' : '0 10px 32px rgba(46, 42, 40, 0.16)';
    f.card.appendChild(o.el);
    observe(el, f);
    var P = timing(data);
    var u = f.u();
    if ((data.entrance || 'build') !== 'none') {
      gsap.set(o.el, { autoAlpha: 0, y: 16 * u });
      tl.to(o.el, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power3.out' }, P(0.05));
      if (data.entrance !== 'rise') o.build(tl, P(0.35), u);
    }
    script(tl, el, f.root, data, ctx, {
      count: function (a, at) { var to = num(a.to, 0); countTo(tl, o.amtEl, o.last, to, at, num(a.duration, 1)); o.last = to; return true; }
    }, function () { return null; }, { amount: '.lsx-amount', points: '.lsx-pts', criteria: '.lsx-crit', 'add filter': '.lsx-addf', name: '.lsx-rule-name' });
    return tl;
  }

  // lead-score-rules: the Rules view -- title, Add rule, the cards.
  function mountRules(el, data, ctx) {
    var tl = gsap.timeline();
    var f = frame(el, data, function () { return f.tall ? [640, 900] : [1300, 760]; });
    var h = data.header ? addHeader(f, data, 'rules') : null;
    var v = rulesView(data);
    f.card.appendChild(v.el);
    observe(el, f);
    var P = timing(data);
    if ((data.entrance || 'rise') !== 'none') { cardIn(tl, f, P); if (h) h.enter(tl, P, f.u()); v.enter(tl, P, f.u()); }
    script(tl, el, f.root, data, ctx, {
      'add-rule': function (a, at) { if (a.rule && typeof a.rule === 'object') v.add(tl, a.rule, at, f.u()); return true; },
      count: function (a, at, tgt) { var c = v.find(tgt); if (!c) return true; var to = num(a.to, 0); countTo(tl, c.amtEl, c.last, to, at, num(a.duration, 1)); c.last = to; return true; }
    }, function (t) { var c = v.find(t); if (c) return c.el; if (h) { var x = h.find(t); if (x) return x.el; } return null; },
    { header: '.lsx-top', tabs: '.lsx-tabs', 'add rule': '.lsx-btn', title: '.lsx-rules-title', rules: '.lsx-rules' });
    return tl;
  }

  // lead-score-people: the search bar and the ranked list.
  function mountPeople(el, data, ctx) {
    var tl = gsap.timeline();
    var f = frame(el, data, [460, 640]);
    var h = data.header ? addHeader(f, data, 'people') : null;
    var body = div('lsx-people');
    body.setAttribute('data-anchor', 'people');
    if (data.search !== false) body.appendChild(searchBar(data));
    var split = div('lsx-split');
    var L = peopleList(data, {});
    split.appendChild(L.el);
    body.appendChild(split);
    f.card.appendChild(body);
    if (data.selected) { var s0 = L.find(data.selected); if (s0) L.selectNow(s0); }
    observe(el, f);
    var P = timing(data);
    if ((data.entrance || 'rise') !== 'none') {
      cardIn(tl, f, P); if (h) h.enter(tl, P, f.u());
      var sb = body.querySelector('.lsx-search');
      if (sb) { gsap.set(sb, { autoAlpha: 0, y: 8 * f.u() }); tl.to(sb, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power3.out' }, P(0.2)); }
      L.enter(tl, P, f.u());
    }
    script(tl, el, f.root, data, ctx, {
      count: function (a, at, tgt) { var p = L.find(tgt); if (p) L.count(tl, p, num(a.to, 0), at, num(a.duration, 1)); return true; },
      select: function (a, at, tgt) { var p = L.find(tgt); if (p) L.selectAt(tl, p, at); return true; },
      scroll: function (a, at) { L.scroll(tl, a.to != null ? a.to : 'end', at, num(a.duration, 1.5), a.ease); return true; },
      total: function (a, at) { L.total(tl, num(a.to, 0), at, num(a.duration, 1.2)); return true; },
      mark: function (a, at, tgt) {
        var names = Array.isArray(a.targets) ? a.targets : [tgt];
        L.mark(tl, names.map(L.find).filter(Boolean), at, a.color); return true;
      },
      dim: function (a, at) { L.dim(tl, at, num(a.duration, 0.5)); return true; }
    }, function (t) { var p = L.find(t); if (p) return p.el; if (h) { var x = h.find(t); if (x) return x.el; } return null; },
    { header: '.lsx-top', tabs: '.lsx-tabs', list: '.lsx-list', search: '.lsx-search' });
    return tl;
  }

  // lead-score-breakdown: one person's score and every rule behind it.
  function mountBreakdown(el, data, ctx) {
    var tl = gsap.timeline();
    var f = frame(el, data, [520, 700]);
    var h = data.header ? addHeader(f, data, 'people') : null;
    var cl = climbing(data);
    var list = Array.isArray(data.people) && data.people.length ? data.people : null;
    var named = list && data.selected ? list.filter(function (x) { return norm(x.name) === norm(data.selected); })[0] : null;
    var person = data.person && typeof data.person === 'object' ? data.person : named || (list && list[0]) || PEOPLE[0];
    var p = {}; for (var k in person) p[k] = person[k];
    var custom = Array.isArray(data.breakdown) && data.breakdown.length;
    // The published score: set outright, else the sum of the given rules,
    // else the person's own score (the defaults agree with their rules).
    p.score = data.score != null ? data.score : (custom ? null : p.score);
    if (p.color == null) p.color = AV[0];
    var defs = custom ? data.breakdown : BREAKDOWN;
    var detail = div('lsx-detail');
    var B = breakdownPane(data, p, defs, cl.on);
    detail.appendChild(B.el);
    f.card.appendChild(detail);
    observe(el, f);
    var P = timing(data);
    if ((data.entrance || 'rise') !== 'none') { cardIn(tl, f, P); if (h) h.enter(tl, P, f.u()); B.enter(tl, P, f.u()); }
    var events = [];
    if (cl.on) B.rules.filter(function (o) { return o.final; }).forEach(function (o, k) { events.push({ at: P(cl.at + k * cl.step), o: o }); });
    script(tl, el, f.root, data, ctx, {
      match: function (a, at, tgt) { var o = B.find(tgt); if (o) events.push({ at: at, o: o }); return true; },
      count: function (a, at, tgt) { if (norm(tgt) === 'score' || norm(tgt) === 'published score' || !tgt) events.push({ at: at, to: num(a.to, 0), dur: num(a.duration, 1) }); return true; }
    }, function (t) { var o = B.find(t); return o ? o.el : (h && h.find(t) ? h.find(t).el : null); },
    { header: '.lsx-top', tabs: '.lsx-tabs', score: '.lsx-d-score', breakdown: '.lsx-breakdown', detail: '.lsx-pane', person: '.lsx-d-who' });
    events.sort(function (a, b) { return a.at - b.at; }).forEach(function (e) { if (e.o) B.match(tl, e.o, e.at); else B.count(tl, e.to, e.at, e.dur); });
    return tl;
  }

  // lead-score-screen: everything, wired.
  function mountScreen(el, data, ctx) {
    var tl = gsap.timeline();
    var tab = whichTab(data.tab);
    var f = frame(el, data, function () {
      if (tab === 'rules') return f.tall ? [640, 900] : [1300, 760];
      if (tab === 'distribution') return f.tall ? [600, 1060] : [1300, 820];
      return layout === 'stack' ? [560, 1000] : [1040, 640];
    });
    var layout = data.layout === 'stack' || data.layout === 'split' ? data.layout : (f.tall ? 'stack' : 'split');
    if (layout === 'stack') f.root.classList.add('is-stack');
    var h = data.header === false ? null : addHeader(f, data, tab);
    var cl = climbing(data);
    // People view
    var pv = div('lsx-people');
    pv.setAttribute('data-anchor', 'people');
    pv.appendChild(searchBar(data));
    var split = div('lsx-split');
    var L = peopleList(data, { rows: layout === 'stack' ? 3 : 12 });
    split.appendChild(L.el);
    var detail = div('lsx-detail');
    split.appendChild(detail);
    pv.appendChild(split);
    var sel = (data.selected && L.find(data.selected)) || L.rows[0];
    L.selectNow(sel);
    // one breakdown pane per person it opens; the first is the selected one
    var panes = [];
    var paneFor = function (row, first) {
      var pd = {}; for (var k in row.def) pd[k] = row.def[k];
      pd.color = row.color;
      // Its rules: the person's own, else (the open person) data.breakdown or
      // the defaults; anyone else opened without rules shows their score alone.
      var own = Array.isArray(row.def.breakdown) && row.def.breakdown.length ? row.def.breakdown : null;
      var custom = Array.isArray(data.breakdown) && data.breakdown.length;
      var defs = own || (first ? (custom ? data.breakdown : BREAKDOWN) : []);
      if (first && !own) pd.score = data.score != null ? data.score : (custom ? null : pd.score);
      var B = breakdownPane(data, pd, defs, first && cl.on);
      B.row = row;
      detail.appendChild(B.el);
      if (!first) B.el.style.visibility = 'hidden';
      panes.push(B);
      return B;
    };
    var cur = paneFor(sel, true);
    if (cl.on) L.setNow(sel, cur.now);
    // Rules view
    var rv = rulesView(data);
    // Distribution view: tier cards, the chart, the people in the selected tier
    var TM = tierModel(data);
    var dv = distributionView(f.card, TM, data, { cards: true, chart: true, list: true, rows: Math.max(1, num(data.tier_rows, 4)), tall: f.tall, plotH: f.tall ? 200 : 218 });
    var tctl = tierCtl(tl, TM);
    dv.wire(tctl);
    var views = { people: pv, rules: rv.el, distribution: dv.el };
    f.card.appendChild(pv);
    f.card.appendChild(rv.el);
    f.card.appendChild(dv.el);
    var showView = function (name) { for (var k in views) views[k].style.display = k === name ? '' : 'none'; if (h) h.show(name); };
    showView(tab);
    observe(el, f);
    var P = timing(data);
    var u = f.u();
    if ((data.entrance || 'rise') !== 'none') {
      cardIn(tl, f, P); if (h) h.enter(tl, P, u);
      if (tab === 'people') {
        var sb = pv.querySelector('.lsx-search');
        gsap.set(sb, { autoAlpha: 0, y: 8 * u });
        tl.to(sb, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power3.out' }, P(0.2));
        L.enter(tl, P, u, cl.on ? sel : null);
        cur.enter(tl, P, u);
      } else if (tab === 'rules') rv.enter(tl, P, u);
      else dv.enter(tl, P, u);
    }
    // A view that does not open the film is settled when it is switched to.
    if ((data.entrance || 'rise') === 'none' || tab !== 'distribution') dv.settle();
    // A score change in the open pane moves that person's row too.
    var link = function (B) { return function (from, to, at, dur) { L.count(tl, B.row, to, at, dur); }; };
    var events = [];
    if (cl.on) cur.rules.filter(function (o) { return o.final; }).forEach(function (o, k) { events.push({ at: P(cl.at + k * cl.step), kind: 'match', o: o, B: cur }); });
    var open = cur;
    script(tl, el, f.root, data, ctx, {
      match: function (a, at, tgt) { var o = open.find(tgt); if (o) events.push({ at: at, kind: 'match', o: o, B: open }); return true; },
      count: function (a, at, tgt) {
        var to = num(a.to, 0), dur = num(a.duration, 1);
        var n = norm(tgt);
        if (n === 'score' || n === 'published score') { events.push({ at: at, kind: 'score', B: open, to: to, dur: dur }); return true; }
        var p = L.find(tgt);
        if (p) { var pane = panes.filter(function (x) { return x.row === p; })[0]; events.push(pane ? { at: at, kind: 'score', B: pane, to: to, dur: dur } : { at: at, kind: 'row', p: p, to: to, dur: dur }); return true; }
        var c = rv.find(tgt);
        if (c) { countTo(tl, c.amtEl, c.last, to, at, dur); c.last = to; }
        return true;
      },
      select: function (a, at, tgt) {
        var p = L.find(tgt); if (!p) return true;
        var to = panes.filter(function (x) { return x.row === p; })[0] || paneFor(p, false);
        var from = open;
        L.selectAt(tl, p, at);
        flipAt(tl, at, function (on) { panes.forEach(function (x) { x.el.style.visibility = x === (on ? to : from) ? 'visible' : 'hidden'; }); });
        tl.fromTo(to.el, { autoAlpha: 0, x: 12 * u }, { autoAlpha: 1, x: 0, duration: 0.35, ease: 'power3.out', immediateRender: false }, at);
        open = to;
        return true;
      },
      'switch-tab': function (a, at, tgt) {
        var t = h ? h.find(a.to != null ? a.to : tgt) : { name: norm(a.to != null ? a.to : tgt) };
        if (!t || !views[t.name]) return true;
        var from = tab; tab = t.name;
        flipAt(tl, at, function (on) { showView(on ? t.name : from); });
        tl.fromTo(views[t.name], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25, immediateRender: false }, at);
        return true;
      },
      'add-rule': function (a, at) { if (a.rule && typeof a.rule === 'object') rv.add(tl, a.rule, at, u); return true; },
      'select-tier': function (a, at, tgt) { tctl.select(tgt, at); return true; },
      'set-tier': function (a, at, tgt) { tctl.setFrom(tgt, a.from != null ? a.from : a.to, at); return true; }
    }, function (t) {
      if (tab === 'distribution' || TM.find(t) >= 0 || /^bar/.test(norm(t))) { var d0 = tierFind(TM, dv)(t); if (d0) return d0; }
      var o = open.find(t); if (o) return o.el;
      var p = L.find(t); if (p) return p.el;
      var c = rv.find(t); if (c) return c.el;
      if (h) { var x = h.find(t); if (x) return x.el; }
      return null;
    }, { header: '.lsx-top', tabs: '.lsx-tabs', list: '.lsx-list', detail: '.lsx-detail', breakdown: '.lsx-breakdown', score: '.lsx-d-score',
         search: '.lsx-search', status: '.lsx-status', save: '.lsx-save', 'add rule': '.lsx-rules .lsx-btn', rules: '.lsx-rules',
         tiers: '.lsx-tiers', chart: '.lsx-chart', 'tier list': '.lsx-tlist', 'edit tiers': '[data-anchor="edit-tiers"]', distribution: '.lsx-dist' });
    events.sort(function (a, b) { return a.at - b.at; }).forEach(function (e) {
      if (e.kind === 'match') e.B.match(tl, e.o, e.at, link(e.B));
      else if (e.kind === 'score') e.B.count(tl, e.to, e.at, e.dur, link(e.B));
      else L.count(tl, e.p, e.to, e.at, e.dur);
    });
    return tl;
  }

  return {
    mountTabs: mountTabs, mountRule: mountRule, mountRules: mountRules,
    mountPeople: mountPeople, mountBreakdown: mountBreakdown, mountScreen: mountScreen,
    mountTiers: mountTiers, mountDistribution: mountDistribution, mountTierList: mountTierList,
    mountDistributionView: mountDistributionView, mountTierEditor: mountTierEditor,
    defaults: { people: PEOPLE, breakdown: BREAKDOWN, rules: RULES }
  };
})();
