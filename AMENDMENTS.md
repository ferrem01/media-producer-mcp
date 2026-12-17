# AMENDMENTS.md — change & decision log

Running log of substantive changes and decisions, newest first. Pair with `SPEC.md`
(the design) and `CLAUDE.md` (how to work in the repo). Reference commits/PRs so a new
session can pick up mid-thread.

---

## 2026-12-16 — The screen pin: a phone filming a real laptop

Marc on the Nia cut's laptop beats: "make it almost like someone's holding a
phone, recording their actual laptop ... a certain shape to it and a certain
lighting." Drawn chrome (filmed-laptop's bezel and keyboard on a posed box)
reads as a graphic, however good. A photograph reads as a room.

`pin` (component level, core/screen-pin.ts): the component lays out at a real
screen's size (`width`, `aspect`, default 1440 at 16:10) and one CSS matrix3d
lands its four corners on four points of the frame (`corners`, percent, TL TR
BR BL) -- the corners of a blank laptop screen in a photo. The photo is the
shot; the screen is live. `region` puts a component on part of that screen,
in perspective, so an app's chrome and the page inside it (quotient-app-shell
and quotient-flow) are two components pinned to the same corners -- components
cannot nest. `handheld` (0-1) sways the pin the way a phone in a hand sways:
a function of time alone, applied about the frame's centre, so the photo
(pinned past the frame's edges) and its screen move as one object at the same
value. filmed-laptop with bezel 0 and keyboard false is the panel's sheen,
pinned on the same corners.

Measured on the way (the local still harness, the Nia s3 beat):
- A pinned component measured the frame-wide wrapper, not its screen: the
  flow laid out a 1000x1750 stage and drew nothing on the screen. The
  component's `el` is now the screen box (or its zoom layer).
- The render's camera box overscans the frame by 20px; a pin computed in frame
  pixels landed 20px up and left. The pin script takes the wrapper's layout
  offset out at boot (the Studio composite has no overscan and gets 0).
- The global max-width clamp squeezed a photo pinned past the frame to the
  camera box's width, leaving a black bar where the sway pulled it in.
- `pose` on a pinned component is ignored (a tilt would tip the frame).
- The add tool's component schema did not list `pose`: zod dropped it, so a
  laptop beat added with a tilt rendered flat. `pose` and `pin` are both in
  it now (test/screen-pin.test.ts guards it).

## 2026-12-16 — The creator-explainer cut: float-card and word-captions

Marc pointed the UGC ad at two Reels by an AI-tools creator (@aiwithunnati).
Measured, not guessed (the second Reel's edit model came with its post
data): something new on screen every 1.5-3 s, the person sitting LOW with
the top third free, and two pieces of graphic that carry it -- a card over
their head whose content swaps on the words they say, and burned-in captions
two to four words at a time with the spoken word lit up. The library had
neither (tiktok-text boxes read as a meme; caption-karaoke and
reel-caption-lane spread words evenly instead of on the take's times).

`float-card` (props): one cream card, a small italic serif kicker over a
heavy sans headline (PP Museum over Inter on the Quotient kit), swapping on
each card's `at`; a card can carry logos by domain (baked to logo.dev URLs
in bakeDirectLogoData, like the logo component), a typing field, a checklist
that ticks, a screenshot or sticker, a button a cursor clicks.
`word-captions` (captions): chunks of up to three words from the take's own
word times, breaking after punctuation, the spoken word in the accent;
clean (white + shadow), outline (white italic, black stroke -- reads on a
light screen) and pill. Both are the frame's, so FIXED_TO_FRAME.

Then the ad that started the thread (Gojiberry's "= GOATED LEADS"): a
person, a partner equation over their head, and a phone filming the laptop
through the real setup. `filmed-laptop` (effects) is that phone's view: a
bezel, the keyboard deck and a glare, laid as an OVERLAY on the same box and
pose as the live screen component under it -- the assembler has no nesting,
so frame and screen tilt together by sharing both (the sway is the scene
camera's, never the frame's alone, or the bezel would slide off the screen).
float-card gained `join` and `logos_first` for the equation
("[Claude] + [Quotient] = goated marketing").

---

## 2026-12-15 — Export: the finished render, resized for where it ships

X refused the lead-scoring launch film: it takes nothing wider than 1280 px
or taller than 1024 px, and our renders are 1920x1080. The shape was fine,
only the pixel count was not, so the fix was a resize of the finished MP4,
not a render. Marc: make that a feature.

`render(project_id, export: 'x' | '1280x720')`, and a "For X" button beside
Download MP4 in Studio (POST /api/render-export), resize output.mp4 into
output.<target>.mp4 in seconds (18 s for the 94 s film). The master is never
touched. `core/render-export.ts` refuses, with the reason, the three things a
resize cannot do: another shape (a re-layout: copy the project with the new
frame), a larger size (render bigger; scaling up blurs) and a stale render
(the film was edited after the MP4: render first). A platform preset also
checks what a resize cannot fix (length) and the file-size cap after encode.
Only X is a preset, because only its limits were hit and checked; add a
platform with its limits from its own spec. The stale rule (`renderIsStale`)
is now one function used by render-status, get/list and export.

---

## 2026-12-14 — tiktok-text: the creator app's text box (UGC ads)

Marc asked for the Claude + Quotient Reels ad to look like UGC. The library
had editorial and kinetic type but not the cue that makes a vertical ad read
as made on a phone: the TikTok "classic" text box, each line in its own
rounded box with heavy sans type. New `tiktok-text` (captions): styles classic
(white box, black type), dark, color and outline; lines pop on their cue and
hold to the cut; *stars* colour a word; the type sizes itself to the box,
measured by scrollWidth (a flex item reports the box's width, not the text's)
and re-measured on each pop and when web fonts land.

It is the frame's caption, so it joins FIXED_TO_FRAME in scene-assembler: a
camera push into the screen behind it never crops or grows the words.

---

## 2026-12-09 — The math-symbol field holds still while the camera pushes in

`symbol-field` is the frame's ornament, so it is now pinned to the frame like
the caption lane and the lower third: a push on a type card zooms the words
and leaves the corner clusters where they are (Marc, lead scoring launch
film). `fixed: false` lets a field ride the camera with the scene. One rule in
`pinnedToFrame` (core/scene-assembler.ts); test in `test/punch-in-pin.test.ts`.

---

## 2026-12-09 — The People list before scoring: a crowd that scrolls, by source

For the lead-scoring launch film's "hundreds of leads" beat Marc chose the
real People tab, unsorted, over a wall of cards. `lead-score-people` gains:

- `unscored: true` -- the list keeps the order given and shows a SOURCE pill
  (Newsletter / Webinar / Free trial / Site visit, or each person's `source`)
  where the score would be.
- `crowd: N` -- N made-up people (seeded) ahead of the given ones, so the list
  is long enough to scroll; `rows` becomes the window.
- `total` -- "N people" in the list head; the `total` verb rolls it.
- Verbs `scroll {to: name | index | 'end'}`, `mark {targets, color?}` (the
  rows light: a coloured edge, a warm wash, the pill filled) and `dim` (every
  unmarked row fades to grey).

Rows sit in a track inside the window; scroll moves the track by yPercent of
its own height, so it stays right when the frame refits. Without a crowd the
list builds as before.

---

## 2026-12-08 — Lead scoring's Distribution tab: tiers, the score chart, the people in a tier

Lead scoring gained a third tab on staging, Distribution: tier cards (Hot /
Warm / Cold / Unscored -- count, share and range), a score distribution chart
whose bars take their tier's colour, and the people in the selected tier, plus
an Edit tiers dialog (name, From, To; each tier ends where the one above
begins, the last catches everyone else). Marc captured all three; selecting a
tier re-fills the list with its people. Five new lead-score pieces, drawn by
the same shared file:

- `lead-score-tiers`, `lead-score-distribution`, `lead-score-tier-list` --
  each part alone; `lead-score-distribution-view` -- all three wired.
- `lead-score-tier-editor` -- the dialog; `set-tier` rolls a From and the To
  below follows, `add-tier` slides a row in and types its name.
- `lead-score-tabs` and `lead-score-screen` gain the Distribution tab.

One model drives them (`tierModel` in `shared/lead-score.js`): buckets carry
the counts, a bucket belongs to the tier its lower edge falls in, a person to
the tier their score falls in -- so cards, bars and list cannot disagree. A
"state" is the bands plus the selected tier; `select-tier` and `set-tier` flip
between states on the timeline (scrub-safe) and the counts roll between them.
The default curve is made up and shaped so Hot reads on screen (the staging
capture has nearly everyone at 0); four made-up Cold leads join the default
people. The captures hold a real lead's name and email and stay reference only.

## 2026-12-08 — Lead scoring as pieces: the lead-score family replaces quotient-lead-score

Marc captured the lead-scoring page again (Dec 8) and wants it as pieces he
can use alone or reassembled: "sometimes I want to show the whole thing ...
sometimes a rule or a list of rules ... or the people tab with just the list
of people or with the list of people and the details." `quotient-lead-score`
was one component with layout crops, so it is deleted and replaced by six:

- `lead-score-tabs` -- the tab bar alone (switch-tab moves the underline).
- `lead-score-rule` -- one rule card that BUILDS: chips land in turn, then the
  points fields, the amount counting up. Two card kinds, from the capture: a
  criteria rule (chips + Add filter, Add / Subtract points + Amount) and a
  points-per-event rule ("Applies to everyone", Event, points per event,
  lookback amount + time unit).
- `lead-score-rules` -- "Scoring rules" + Add rule over the cards; `add-rule`
  slides a new card in at the top and builds it.
- `lead-score-people` -- search + the ranked list; a score that climbs past
  another RE-RANKS the list (rows slide to their places); `select` marks a row.
- `lead-score-breakdown` -- one person's published score and how it was
  calculated; `climb` / `match` tick rules on and the score climbs.
- `lead-score-screen` -- all of it wired: a match climbs the score AND the
  person's row, `select` opens another person's breakdown, `switch-tab`
  swaps views.

They are not copies: every piece is drawn by ONE shared file,
`components/shared/lead-score.js` (inlined like `activity-feed.js`), and each
component's script is a single call into it, so a rule row or a person row is
the same code alone or inside the screen. Its CSS is injected once per page
(prefix `lsx-`), because a component's scoped style only reaches its own
instance. The tab bar is `header: true` on any piece. Defaults follow the
product's rules today (free trial +40, billing page +15, onboarding +15 ...),
with made-up people (Sarah Chen at Northwind, 114): the Dec 8 captures hold
real leads and stay in the tenant as reference only. Matched points now show
signed (+40), as the product does.

Saved films convert on load (`migrateLeadScore` in `persistence/project.ts`):
`layout:'detail'` -> `lead-score-breakdown` with its tab bar, `'list'` ->
`lead-score-people`, anything else -> `lead-score-screen`; `show_header:false`
-> `header:false`. B1b (proj_05770c9e) and B2 (proj_0575913b) use the detail
crop; they now show today's default rules.

## 2026-12-04 — The co-brand lockup shows Claude's real spark

Marc, on the Claude for Lead Nurture film: "where are we getting that logo from?"
The `cobrand-lockup` built-in `claude` mark was drawn in code: twelve rounded
lines in #d97757, a lookalike of the spark and not Anthropic's own mark. It now
loads Claude's spark from logo.dev by domain (`claude.ai`, the same source the
Claude and Quotient mockups use), with the 'Claude' label beside it as before.
The drawn version and its `color` option are gone. Test: `webinar-cover.test.ts`
checks the mark is logo.dev's claude.ai image. First cut read the key from
`window.__MP_LOGODEV_TOKEN`, which only the single-scene assembler sets; Studio
plays the whole film through `composite-assembler`, which does not, so Studio
showed a broken image (Marc's screenshot). The key now sits in the URL, as in
the logo.dev mockups.

## 2026-12-03 — A film longer than its recording renders its end card

Marc, on the S2 render: "the final scene does not render... it just has the 2 of us
in the video frozen." The film ran 99.9 s, but its single speaker recording (the
master) was 94.7 s. `buildSpeakerBase` cut the base at the recording's end, and the
final composite (`compositeContentOverlay`, `overlay ... shortest=1` plus
`-shortest`) stops at the shorter input. The output's picture therefore ended at
94.7 s, its sound ran on to 99.9 s, and players froze on the last camera frame
over the end card's music. A single clip with no `fit` and no `trim_end` now
holds its last frame (`tpad=stop_mode=clone`) and pads its sound with silence
(`apad`), and `-t` caps both at the film's length. Test:
`speaker-slots.test.ts` "a single recording shorter than the film".

## 2026-12-03 — The Quotient app mockups move to the 2026 brand

Marc: "we might have to update all the Quotient components to the new brand." The
app itself was rebranded on `quotientai/quotient` main
(`packages/core/design-tokens/colors.js`, `apps/mothership/app/globals.css`): it
kept Inter and its layouts and re-toned colour IN PLACE. Every cool grey became the
warm neutral of the same luminance (brown over paper for text, ink over paper for
fills and borders), and the indigo accent became brand blue (`blue-500` and
`chart-1` are #445BD1 exactly). Primary buttons are brown, and status colours are
brand red and green. The captured mockups still carried the old palette (#17171c,
#54545f, #eff0f6, #393bf5).

`scripts/rebrand-colors.mjs` is that same mapping, applied to the 21
`quotient-*` / `audience-*` mockups plus the shared `activity-feed.js` and
`capture-performance.js`:
- Neutrals are matched by luminance. A neutral is low HSL saturation OR low chroma:
  a near-white like #eff0f6 reads 28% saturated in HSL but is grey.
- Blue, red and green mid-tones snap to the brand colour itself. Tints and deep
  shades keep their luminance.
- Faint shadows warm to ink, and white stays white.
- Other hues are left alone, because they are third parties' own colours
  (LinkedIn, Slack and so on).

Run the script on any new capture of the app before it joins the library.
`test/quotient-brand-palette.test.ts` fails when an old tell-tale colour comes back.
Four tests that pinned old colour values now pin the new ones.

## 2026-12-03 — A focused activity feed hides the page above it

Marc, on the S2 launch film's activity beat: "we are clipping the activity screen."
A `focus: "feed"` fit keeps 56 px of padding around the feed so it is not flush to
the box edge, and above the feed that padding showed the bottom of the person page's
header cards, sliced along the box's top edge. `capFitFocusOnce`
(`shared/activity-feed.js`) now clips the page from 12 px above the focused region
(`clip-path` on the captured frame), and the box shows the page's own ground there,
so nothing behind the page shows through. The whole-page fit clears the clip. Test:
`audience-components.test.ts` "shows nothing of the page above the feed".

## 2026-12-03 — `add` answers with what it added, not the whole project

Building the brand-launch S1 film by hand (37 scenes on a three-camera master)
stalled after five adds: every `add` echoed the entire project, brand kit and
all (dozens of assets, ~20k tokens), and the echo grew with each scene. A
helper agent ran out of room four adds in.

`add` now answers with `{status, project_id, scene_id | component_id, scenes:
[{id, duration_seconds}], total_seconds, studio_url}` (plus `stickers` when it
drew one). The scene list is what a builder checks after an add (order and the
film's length); `get` still returns the whole project. Test:
`speaker-pip-guardrail.test.ts`, "add answers with what it added".

## 2026-11-17 — Studio plays the scene's motion physics

Marc rendered the rebranded Flows film and it did not match Studio: the
words shook the whole time, and the symbol ball at 7.4s collapsed
differently. Studio's preview builds the whole film with
`assembleComposite`, which never applied a scene's `motion_physics`; the
render (`assembleScene`) always did. So Studio played smooth fades and
still words, and the render played the hand-drawn layer: fades cut, motion
on twos, the drawn pieces wiggling.

The fix: `motionPhysicsScript` takes the timeline and the root to search
(`master` and the document for one scene; `sceneTl` and that scene's
element in the composite), and the composite applies it to each scene last,
after its components, choreography and camera moves. `mpHandDrawn` takes a
`root` option and sizes "small piece" from it. Calm and cutout-physics get
the same scoping. Test: `hand-made-brand.test.ts`, "hand-drawn physics in
Studio" (a hand-drawn scene's fade is cut in the composite; a plain scene
beside it still fades).

The same render had a second bug: scene 15's AI email panel rendered as an
empty white block. The physics passes swapped eases by setting `vars.ease`
and calling `invalidate()`. An invalidated `from()` re-reads its END state
from the element, and its own immediate render had already set that to the
START state, so `from({autoAlpha:0})` became 0 -> 0 and the panel never
appeared. Now `mpSetEase` swaps the ease in place (`vars.ease`, plus the
parsed `_ease` on a tween that has already initialised) and nothing
invalidates; calm and cutout-physics use it too. Test: "hand-drawn physics
keeps a from() entrance" (fails without the fix).

And a third: with Studio now playing the physics, Marc saw the image-swarm
ball (Flows film, ~7.4s) stop collapsing into the logo; the cards just
vanished. Each card's collapse is ONE tween that flies, shrinks and fades;
the cut rule saw the fade and cut the whole tween, so the card held still
and dropped out at the end. Now only a PURE fade is cut (`mpTweenMoves`):
a tween that also moves keeps its motion, on twos. Test: "hand-drawn
physics keeps a move that fades".

Then Marc watched the wiggle in Studio and asked for it gone. Hand-drawn
is now two rules, cut and on twos; the wiggle is deleted along with
everything that only fed it: `mpHandJitter`, the `data-boil` marks in
type-relay, symbol-field, symbol-gather, mockup-frame, quotient-lockup and
quotient-home, type-relay's clear-and-restore of translate/rotate while it
measures, and the `root` option on `mpHandDrawn`. The "pure fade" check now
compares start and end, so a fade entrance that also pins x:0, scale:1 is
still cut.

## 2026-11-17 — A hand-made brand: the Quotient rebrand in a film

Marc asked for the Flows launch film in Quotient's new brand (the `rebrand`
branch of quotientai/quotient: cream and brown, flat brand colours, PP Museum
serif headlines, mono labels, math-symbol motifs, no shadows or gradients) and
said to follow its video rules everywhere: cut, don't fade; animate on twos;
once things land, they wiggle. A copy of the film carries it
(proj_a2a460dc) so he can compare. What the library gained:

- **Custom faces load.** `BrandFont.url` existed and nothing read it.
  `generateFontLinks` now writes an `@font-face` for a custom face with a url
  (one weight names the file's weight, several mean a variable file). The
  update tool's `fonts` takes `url`; its claim that an unknown family "is
  swapped for the closest free face" was false and is gone. PP Museum Light
  went into the tenant's brand kit as a Latin subset (15 KB woff2).
- **`motion_physics: "hand-drawn"`** (`mpHandDrawn` in
  `shared/motion-physics.js`): every opacity / autoAlpha tween lands in one
  frame (an entrance is there on its first frame, an exit gone on its last);
  everything else is stepped at 15 fps (on twos; the camera exempt, as in
  cutout-physics); and every drawn piece -- a component part marked
  `[data-boil]` and any non-video component under a quarter of the frame --
  takes a new pose every four frames, up to 3 px and 0.9 degrees, through the
  CSS `translate` / `rotate` properties so it never fights the piece's own
  transform. Product mockups (full-frame) stay still. The stepped-tween
  marker moved from `tween.vars.__mpStepped` to a WeakSet: GSAP re-reads vars
  on invalidate and warned about the unknown key on DOM targets.
- **`symbol-gather`** (Nov 17, Marc saw it in the rebrand's animated share
  images): "Quotient" in symbols (the rebrand's `wordmark` preset, now in
  `hand-motifs.js` with `mpMarkFormation`, the mark drawn in symbols) flies
  into the mark and back -- `gatherAnimation` from `lib/og/video`, the same
  pairing, bowed flights and ripples. `end: "mark"` stops on the mark, turns
  it solid at `solid_at` and lands a mono tag: the Flows film's end card.
  The swap was a hard cut (Marc: "jarring"); the solid now spreads out from
  the dot over `solid_over` (0.6 s), the mark's own ripple carried on, each
  symbol swelling and thickening as the edge reaches it, then swallowed.
- **type-relay `highlight`** (Nov 17, Marc: the 50% grey second half read
  "bland"): a flat, square-ended block of brand colour set down a little
  crooked behind the accent words, cutting in once they land -- the
  rebrand's own word-search highlight (its brand-video rules dropped pills,
  highlighter strokes and loops for it). One block per row of accent words.
  Layout now measures words without the wiggle's translate / rotate, which
  getBoundingClientRect counts.
- **type-relay**: `font` names a face (not just `'brand'`), `reveal: "cut"`
  (each word simply there on its beat), `tag` (a mono label with a coloured
  bar on its left over the words) and `squiggle` (the cursive loops under
  them, drawn in three poses on threes). Every word is a drawn piece.
- **`look: "2026"`** on quotient-flow, quotient-home and ai-email-rewrite: the
  product as the rebrand's marketing site draws it (`mock-flow-node.tsx`):
  warm canvas, two-layer nodes (the step type on a tinted header, what it does
  on a white card), brown text, icons in the family colour (flow steps brick,
  email orange, people mauve, the agent's new mark), no shadows, flat orange
  highlights, a flat envelope. Omitted, the old look renders exactly as
  before (tested).
- **New motifs**, ported from the rebrand's brand components into
  `shared/hand-motifs.js` (seeded random, symbol layouts and glyphs with the
  partner flip, the squiggle path, the worn-edge filter): `mockup-frame` (the
  brick paper panel under a product, worn edges, symbol fields at two
  corners), `symbol-field` (a field that lands whole or builds in handfuls,
  then flips), `quotient-lockup` (the logo built as the product's loader
  builds it, + to x to - to division sign to the mark, then the wordmark a
  letter at a time). Test: `test/hand-made-brand.test.ts`.

---

## 2026-11-13 — The Flows launch pieces

The Flows launch film (proj_e515e3df, built on the Analytics story cut) needed
the lead's side of each use case and a flow that performs, not just sits.

- **Lead-side screens** (#1247): `signup-form`, `booking-confirmed`,
  `onboarding-checklist`. Captions are plain uppercase type, never pills (Marc
  hates pills). Photos for the people (#1249): `email-reader.avatar_url`,
  `booking-confirmed.rows[].avatars`. `quotient-home.hide_chips` drops the
  pill-shaped category row.
- **quotient-flow**: every trigger type from the docs; script `card` (the
  agent's findings), `send` (an envelope leaves a step; `to: camera` fills the
  frame for the cut into the inbox, flying OVER the cards, #1248), `live` (many
  leads, counted); `open_on` (#1250): the shot starts tight on the trigger and
  pulls back fast -- the lead's click landing in the system. The script's eased
  camera moves are a fixed 0.9 s, too slow for 1.5 s cuts.
- **ai-email-rewrite** (new): one AI step, one email, rewritten for each
  person. The selection moves down a list of leads and the parts that are only
  theirs (To, subject, greeting, opening line) type themselves again while the
  same-for-everyone parts hold still. Marc: the AI step was "pretty cool" but
  the film did not show it. A first try, leads streaming through a step box
  with emails coming out (ai-step-stream), "does not visually make sense": a
  diagram the viewer has to decode. One email changing in place reads at once,
  and the still parts make the contrast with a template.
- **What the cut taught**: seven use cases in ~28 s left half-second flow
  shots where all you saw was the envelope. Four distinct use cases (signup,
  pricing intent, meeting + agent, handoff), each flow shot 2.5-4 s. The
  customer in the examples is a made-up brand (Lumen AI, from the Sample
  library), never Quotient: a Quotient film showing Quotient pages as the
  customer's was confusing.

## 2026-10-29 — A render cleans up its work dir

Every render writes its scratch into `<project>/_work/<job_id>`: each scene's
PNG frames, the transitions, the speaker base. Nothing removed it. By Oct 28
those dirs held 90 GB of the droplet's 155 GB disk; at 100% full, takes failed
to attach, a Seedance perform stuck as "already being worked on", and MegaMedia
calls timed out until Marc deleted them by hand.

Now `runRender` removes its job's work dir when it ends, success or failure,
and BEFORE it publishes the job as `completed` or `failed` (Nov 14: in `finally`
it ran after the status flipped, so a poller could see a finished job with its
frames still on disk -- the CI flake in this test; a slow-`rm` case now makes
that race certain and holds the order).
Nothing reads it after the job: the scene cache copies its mp4s out to
`scene-cache/`, `audio_only` re-muxes `output.mp4`, and Studio's speaker comes
from the project's assets. At startup `sweepRenderWorkDirs` clears `_work/job_*`
dirs older than an hour, the ones a killed or redeployed server left behind.
The other `_work` entries (performs, voice previews, recasts) are reused caches
and stay. Test: `test/render-work-cleanup.test.ts`.

## 2026-10-27 — The pace is played on the take, never sped into the voice

`voice_speed` used to speed the scene's voice (atempo) BEFORE Seedance heard
it. Seedance re-times the line to fill its whole-second clip (4 s at least),
so the take came back anywhere from 0.84x to 1.25x of the natural read, a
different amount each scene, and C and D needed hand-measured `edit_speaker`
speeds (1.06-1.21) on top. Marc: "whatever comes back from Seedance is the
pace ... if we want to accelerate it, then that's an increase in pace."

Now the voice goes to Seedance (and HeyGen) as read, and the scene's
`voice_speed` is the take's playback speed (pitch kept), set when the take
lands (`paceTake`): a draft gets `voice_speed`, a final keeps the pace of the
take it replaces. That is the one number Studio's Pace row shows. A new pace
no longer drops the draft (it is no longer a new read). The heard voice in
Studio and the board's scratch read play at the pace; the kept file is the
read as sent. Saved `voice_preview.speed` (a read heard sped up) is never
sent -- the take would get the pace twice. Test: `test/scene-performance.test.ts`.

## 2026-10-27 — Studio's Pace shows the take's real speed

The Pace row lit a button only on an exact preset (1, 1.1, 1.15, 1.2). The
per-scene corrections on C and D (`edit_speaker` speed 1.06-1.21, set to bring
each Seedance take back to the pace it was asked for) lit nothing, so Marc read
every scene as 1x. The take's speed is now always a lit button, added in order
when it is not a preset ("1.09x"). It is the playback speed on top of the take,
not the heard pace -- Seedance's own read sets that. Test:
`test/studio-cast.test.ts`.

## 2026-10-27 — Studio keeps your listening level

The transport's volume slider came back at 100 on every load, so Marc turned
the speaker track down instead -- and the speaker track's level is saved in
the film. Two homepage-test ads (C, D) ended up at 55% voice under their
music, and the music read "really loud" at 12%. The slider is now kept in the
browser (`mp_volume`, 1-100): a film opens at the level you left it. A mute is
not kept, so a film never opens silent. The film's own voice and music levels
are unchanged by it. Test: `test/voice-level-sound.test.ts`.

## 2026-10-27 — The funnel carries across cuts

The inbound homepage-test ads (C, D) tell the funnel one stage per scene --
Attract, Collect, Nurture, Qualify -- each its own spoken line, the funnel at
the same box with the camera locked. Marc: "we're resetting the animation
from 3 to 4, not just picking up where 3 ended". `lead-funnel` drew itself
in on every mount: the outline inked again, bands cued at 0 re-lit, and
every dot poured in from the chips again.

- `data.continue: true` -- the funnel picks up where the scene before left
  it: the outline is drawn, and every band, source and touch cued at 0 or
  before is already done (lit, its dots where they landed). Only the later
  cues play. SPEC-relay.md says how a through-line crosses cuts.
- Four bands now carry the dots through all four (they stopped at the third,
  so Qualify stayed empty and the hand-off took a cold dot); `collect_share`
  sets the second band's share, `nurture_share` / `qualify_share` the third
  and fourth. Two and three bands place and move exactly as before.
- `touch_band` puts the nurture touches in the band named for nurture (the
  third of Attract / Collect / Nurture / Qualify) instead of always the second.

Test: `test/lead-funnel.test.ts` (four bands; continue holds the cut frame
and plays only the later cue).

## 2026-10-26 — One writer at a time per film

Four email ads (Oct 24) lost the graphics added to them. Their storyboard
`update` calls ran past the client's 60 s timeout under load, kept running on
the server, and then saved the film they had loaded at the start -- after a
burst of component adds and deletes had landed. Every writer loads the whole
film and saves the whole film, and only the take grade and take edits took
`withProjectLock`; the rest raced.

The lock (`core/project-lock.ts`) is now re-entrant (an AsyncLocalStorage of
the films a context holds; a job started inside a lock and still running
after it waits like anyone) and is taken by: the MCP edit tools for their
whole call (`add`, `update`, `delete`, `reorder`, `audio`, `edit_speaker`),
the persistence helpers (`updateProject`, scene and component ops), Studio's
edit routes (`studioEditFilm`: projects/scenes/components, storyboard lines
and order, camera moves, sfx, media edits, levels, take edits), the
storyboard tool's job, a scene's performance (its own `chains` queue is
gone), a take's attach from its fresh load to its save, the matte, and the
render's status writes. A slow edit now makes the next one wait instead of
being saved over. `test/project-lock.test.ts`: a writer that loads before an
add and saves after it keeps the add; the edit tools wait for a held film;
a storyboard update and component edits sent together all land (the three
fail on the old code).

Open: the generate pipeline, `scene-revise`, `recast` and image enrichment
still load early and save late without the lock. They rebuild or revise a
film rather than edit it, so they rarely run beside edits, but they can
still save over one.

## 2026-10-21 — update keeps tags sent with a storyboard edit

Six HubSpot ads were tagged in the same `update` call that set their opener
lines; the lines landed, the tags did not, and the tool still answered
"updated". The storyboard branch returned before it looked at tags. The tag
arithmetic (tags replaces, add_tags / remove_tags adjust) is now one helper
in the update handler, applied in every branch that saves the project: tags
alone, the storyboard branch (its response now echoes the tags) and the
property branch. `test/update-tags.test.ts` drives the real tool in-process;
the two storyboard cases fail on the old code.

## 2026-10-21 — lead-funnel draws the loop

Marc, on the B1 and HubSpot ads: "our loop is a big differentiator" -- the
funnel "gets smarter with every click", but the graphic only showed leads
going in and one coming out. `lead-funnel` takes `loop` (true, or {label, at}):
after the hand-off an arc runs from the named lead round the right side back
up to the channel chips, the chips pulse once and take the warm outline, and
"Smarter with every click" lands above them. One arc and one line, so it reads
as how the funnel works, not a second idea beside it. Off unless set; about a
second after the hand-off (default 0.9 s after it). Tests in
`test/lead-funnel.test.ts`.

## 2026-10-21 — The phone Preview plays the music at its level

Marc, on his phone: "a thumping music track that is on both and it is very
loud", then "maybe the preview is just not respecting the volume of the
music?". It was not: iOS ignores an <audio> element's .volume and plays every
element at full level, so the bed set to 0.14 under the voice played at 1.0.
On a phone each audio track now carries its level through a Web Audio gain
(levelThroughGain in preview-app.ts): the element stays at 1, and the
element's .volume reads and writes the gain, so the fades, the ducking and the
volume slider work unchanged. The context is resumed inside the tap. Desktop
is unchanged (no gain). Checked in an iPhone 13 emulation: gain 0.14, element
1, context running, music playing; a desktop load creates no gain.

## 2026-10-21 — The phone Preview plays the takes as one file

Marc, watching proj_7d01a9e0 and proj_33f4fd99 in the phone Preview: "in
between scenes the music and sound stopped ... it is not loading". A film
with one take per scene plays in the Studio as one <video> per take, swapped
at each cut, the next take loaded a few seconds ahead into a hidden standby.
A phone does not load a hidden video ahead, so every cut waited for the next
take from nothing, and watch mode holds the film while the speaker is
starved: silence at every cut.

The render already joins the takes into one base on the film's clock
(buildSpeakerBase with slots). Watch mode now asks for that same join at half
size (`GET /api/preview-speaker/<t>/<p>`, core/preview-speaker.ts: made on
first request, cached in the output folder, keyed by the sources, their file
times, the trims and the slots) and plays it as ONE continuous clip: one
element for the whole film, nothing to load at a cut. Watch mode edits
nothing, so the swapped track is never saved, and its live reload is off.
Checked in a phone emulator (iPhone 13 profile): one element plays 0 to 12 s
through both cuts, unmuted, no hold. Test: test/preview-speaker.test.ts.

## 2026-10-21 — The phone Studio shows a built scene, not its board card

Marc, on his phone: two films the Library called built "show boards when I
click in". The phone Studio pictured every scene card with its storyboard
card (`storyboard_card_scene_N.png`) whether or not the scene was built, so a
built film looked like an unbuilt board, and a copy whose board had changed
showed drawings of scenes it no longer had. A built scene's card now shows the
scene itself through the poster route the Library already pages through
(`/api/projects/<t>/<p>/poster?scene=i`); an unbuilt scene keeps its card.

## 2026-10-21 — calm physics settles instead of bouncing

Max on the inbound ads: "jarring animations". The logos popped, the type
sprang, everything overshot -- the components' default eases are back.out and
elastic, and `motion_physics: "calm"` promised "settle, never bounce" but had
no machinery: only the motion inspector reported the overshoot after the fact.
Now calm acts at assembly, the way cutout-physics does: `mpCalmEases`
(shared/motion-physics.js) walks the built master timeline and turns every
back / elastic / bounce ease into a power ease of the same direction, so every
component, template and codegen scene lands without passing its mark. Brand,
timing and layout are untouched. The inspector keeps checking what an ease
swap can't reach (tilts, keyframed overshoot). Test: test/calm-physics.test.ts.

## 2026-10-21 — lead-funnel: the inbound engine as an object

The inbound ads argue that marketing needs a funnel the way sales has a
pipeline -- attract, nurture, qualify -- and nothing in the library could show
it: funnel-chart is a chart of shrinking numbers, not a system with people in
it. lead-funnel draws a funnel in ink whose bands light on their spoken cues;
people are dots that pour in from channel chips, warm and drop a band as
nurture touches ping, run hot when they qualify, and one leaves through the
neck as a named person -- the hand-off (anchor `handoff`) into the next piece,
a lead score or a sales note. One SVG, contained, so it reads in a phone box;
dots keep off the labels and icons (the test checks it). Built for "Ask your
sales team" and the B1 / B3 rebuilds, which share the object.

## 2026-10-21 — quotient-lead-score: the lead-scoring screen as a library component

Marc captured the product's lead-scoring page (the Rules / People tab bar, the
People tab's ranked list with the selected person's "How this score was
calculated", and the Rules tab's scoring-rule cards). Like #1021 / #1025 it is
rebuilt by hand as ONE scriptable library component, not shipped as frozen
markup: the captures carry real leads' names and emails, so every person,
rule and number is data with made-up defaults (Sarah Chen at Northwind, 92
from five matched rules). The beat the inbound ads need is the SCORE CLIMBING:
`climb:true` starts the matched rules unmatched and ticks them on in turn, the
published score and her row counting up; script `match {target: rule}` flips
one rule on a spoken cue. `switch-tab` really swaps Rules and People. A tall
(9x16) box stacks three rows over the breakdown, and `layout:'detail'` crops to
the person's score and rules -- desktop UI shrunk into a phone frame was
unreadable on B5, so the tall layouts are sized for a phone, not scaled down.
The tenant captures stay in Marc's tenant untouched.

## 2026-10-21 — The tenant's own components, readable over MCP

A web capture or a playground save lived only behind the playground HTTP API:
`list target:'components'` showed the shared library alone, and nothing on
MCP could open a capture's markup or its reference screenshot. Rebuilding a
capture as a scriptable library component (the #1021/#1025 pattern) needs
both. `core/tenant-components.ts` is now the ONE reader -- captures flat at
the root with schema + reference under `captured/`, saves in a category dir --
and every surface uses it: `list target:'components'` appends the tenant's own
(marked `tenant: true`), `get target:'component', component_type` returns the
schema, the html and the reference PNG, and the playground's tenant list /
source / schema routes call it too. A second, unreachable copy of the
playground source route (shadowed by the first, and blind to flat captures)
is deleted.

## 2026-10-20 — Brand stickers, and a headline with stickers between the words

Marc brought the refreshed brand (cream ground, PP Museum Light headlines,
hand-inked stickers per product area) and wants it in the Meta ads. The
stickers were cut from his screenshots into the tenant kit (`sticker-*`
image assets tagged `sticker`), and the kit's colours, fonts and guidelines
were rewritten (Newsreader 300 stands in for PP Museum until the font file
arrives; the dark neon imagery was removed).

- ONE RULE FOR A STICKER NAME: the brand kit's sticker by name first
  (`brandStickerUrl`), then the house library, and only a name neither has
  is minted. Before this, "sticker-flows" on a sticker-prop would have been
  redrawn by the image model. `stickerData` and `ensureStickerFiles` take the
  kit on every assembly path and in both server edit paths.
- `sticker-headline` (titles): the hero line, a light serif with `[name]`
  stickers set between the words (`[>name]` flies in from the left, the
  paper plane). Words land in reading order, each sticker pops after the
  word before it at a small tilt. Each sticker gets a fixed 1.3em slot, so
  the fit-to-box never depends on the image having loaded (the first still
  ran the last sticker off the frame).

## 2026-10-20 — A music-first cut makes its own song

Marc on Ad 2 (Oct 18): "I can't stand that fucking song. That you keep
using." The Oct 8 fix (`ownMusicBed`) gave each film its own ElevenLabs bed
at build time, but it skipped a voiceless music-first cut, because that
film's storyboard was cut on the library track's bars. And the library pick
was always the same song: Jamendo searched by `popularity_total` and took
the first hit.

- `runGrammarPrep` now makes the film's own bed BEFORE the storyboard
  (`ownFilmBed`: the mood, the estimated length + 25%) and beat-maps that,
  so the cut sits on the bed the film carries. The brand kit's music and
  the board's chosen bed still win; with no ElevenLabs key, or when the
  generation fails, the library is the fallback.
- The bed is staged under the tenant (`_staging/music`, the project has no
  id yet) and moved into the film's `assets/audio` when the build attaches it.
  The build's `ownMusicBed` leaves a `generated` bed alone.
- The library fallback picks a random playable hit from the top 20, not
  the first of 5.
- `filmMusicPrompt` puts a mood outside its table ("upbeat", "calm") at the
  head of the prompt instead of dropping it.

## 2026-10-16 — A final keeps the scene's pace

Marc set every take of The First Five Minutes to 1.1x, then asked for the
1080p finals: each final came back at 1x and the film slowed down. A final
is attached as a fresh take record, and the pace (`speed`, set with
`edit_speaker`) lived on the take it replaced. `performScene` now reads the
scene's pace before a final attaches (`scenePace`) and, when it was not 1x,
puts it back through `editSceneTake` -- the same path the speed tool takes,
so the paced copies are baked and the scene re-times (captions, sound cues
and word anchors follow). A draft is a new performance and keeps the old
rule (made at 1x).

## 2026-10-14 — Cards carry drawn glyphs, and a placed notification lands when it appears

Marc, auditing the education series: the cards "just look like they're low
quality". Three causes, all in the components:

- Emoji icons (📝 🔥 🎯 ✅) on every notification and checklist row read as a
  template. `shared/icons.js` is one set of drawn line glyphs (24-unit grid,
  2px round stroke; `mpIcons.svg`, `mpIcons.resolve`), loaded into every
  scene. A notification draws its glyph white on a filled app tile in the
  type's colour (info = brand primary); a checklist row draws it in the
  accent. Saved films keep their emoji in the data: `resolve` maps them to
  the glyph that means the same thing (the converter where old data is
  read); text with no glyph is kept as written.
- The notification had a Bootstrap-style alert stripe and one flat shadow.
  The stripe is gone; the card is 20px round with a layered soft shadow.
- A component's clock is the scene's, so a notification's own entrance
  played at second 0.4 while its box was still hidden -- only the box's
  0.25 s rise was ever seen. `ctx.enter_at` now tells a component when its
  box enters; the notification arrives then (or at `data.at`), and a card
  placed by geometry (`fill`) LANDS: tipped back 24°, a little low and soft,
  settling flat and sharp.

Sound, same day (no code): both education films now use one palette --
`transition` = soft whoosh on every cutaway in and out, `payoff` = bass
impact on each stamp and turn ("TOMORROW?", ~7x, AGREED, "Set it up once"),
plus a tick under the First Five Minutes countdown.

## 2026-10-14 — A notification card can fill its box

Marc on the MQL film: "the borders are fucked up, the spacing is fucked up".
Measured: `notification-stack` draws a fixed 380px column 40px in from a
corner of its box, so a card placed by geometry never lined up with the box
it was given -- under the phone zoom (1.8x) it sat 72px in and stopped short
of the column the checklists filled; zoomed further to fill the width it ran
off the left of the frame. `fill: true` makes the cards the box: no inset,
the box's width. The default stays the corner column (a stack docked in a
corner of a screen).

## 2026-10-14 — Shadows reach past their box; a solid notification; a still at any second

Marc, watching First Five Minutes (best): the email card at 2.3 s was
"somehow see-through" and sat on his face; the hot-lead card at 51.8 s and
the checklist at 57.6 s sat on "a square shadow". Three causes:

- Every `.mp-component` was `overflow: hidden`, so a card's soft shadow (the
  caption plate, a notification, a checklist) was cut off at the box into a
  hard grey rectangle -- on every caption of every film. Now `overflow: clip`
  with `overflow-clip-margin: 160px`: content still clips, its shadow shows.
  Media components clip their own picture at their root, so no picture bleeds.
- `notification-stack` is dark-screen glass (4% white + blur): over a person
  it goes see-through. `surface: "solid"` makes it an opaque white card with
  dark type and a shadow that fits.
- Face-safe placement was measured on the drawn START FRAMES; in the takes
  Seedance performed, the wide shot's face sits lower (y 33-48%, not 19-40%).
  Measure on the take.
- `render {scene_id, at_time}`: a still at the second you mean (it was always
  a third of the way in, which never showed the beat in question).

## 2026-10-14 — A punch-in on the person holds the graphics still

Marc, on First Five Minutes (best): "when we zoomed in the 7x graphic zoomed
in too. that should not happen." The scene camera adopts the whole
`.mp-camera` layer, and only a list of frame chrome (caption lane, lower
third, ...) was pinned out of it; the stat card, its plate and the engine
chip rode the zoom.

- `pinnedToFrame` (scene-assembler.ts), used by the render and the Studio
  composite: when the person rides the rig (the camera video under moves, or
  a speaker component), a whole-scene move pins every component but the
  person, a travel-safe ground, and a component a move frames by `anchor`
  (zooming INTO a graphic still zooms it). Full-frame graphic scenes and
  targeted media zooms are unchanged.
- The hoist keeps the pinned box: pinned components land in a plain layer
  over the container they left, so they sit where they sit on a scene with
  no move (the caption lane used to jump ~18 px between the two).
- Marc, Oct 14: "sometimes you do want to zoom into motion graphics" -- the
  anchor case covers zooming into one graphic; a per-move "graphics too"
  switch is offered, not built.

## 2026-10-13 — A build keeps the voice recorded on the board

Marc recorded all seven scenes of What an MQL Actually Is (proj_d09387ab)
voice-only on the board, then built it. The build read the film in the
stock `nova` voice and his recordings vanished from the board.
`storyboardToSaved` rebuilds every board scene field by field and had no
line for `voice_take`, and nothing turned a board recording into the
scene's line once the scene existed (`recordSceneVoice`: "no line plays
until the film is built").

- `storyboardToSaved` carries `voice_take`.
- `playBoardRecordings` (pipeline.ts) runs at the end of a build: each
  recorded scene's line becomes the recording (`recordSceneVoice`), unless
  a camera take voices the scene, and the film re-fits to its lines.
- That film's seven files were still on disk. They went back through
  `POST /api/voice-line` (the booth's own path); no re-record was needed.
- Seen while doing it: one `/api/voice-line` upload took about eight
  minutes to answer on the droplet, far past any client timeout.

## 2026-10-13 — The index reel shows a picture at the phone's width, under a mail header

Marc, on the lifecycle reel with the new house emails: "these emails are not
fitting into the iPhone." The reel filled the screen with `background-size:
cover`, and a desktop email (about 1.8:1) on a phone screen (about 2.25:1)
lost its sides. Now a picture item is an `<img>` at the screen's width, top
first -- the way a phone shows a desktop email -- and an item with a
`subject` opens under a mail-app header (sender, "now", subject) that also
fills the height the email is short of. No mobile copies of the emails needed.

---

## 2026-10-13 — The Sample library, and two whole lifecycle email series

Marc: the house examples should be a library "like the music library or the
sound library" that every film uses: "in many cases it's better to show a
beautiful email or blog ... versus a component-based simple thing". And the
lifecycle reel's emails "are crap, just text. Would be great to show real
ones that are pretty."

- **The Sample library** (`core/sample-work.ts`): the house set as one shared,
  read-only library, the same for every tenant, beside music and sound. The
  manifest stays the one the pages read (`components/shared/samples.js`, now
  with an `id` and a `title` a piece, and `flow` on emails); the server
  evaluates it once (`loadSampleLibrary`, `listSamples`). The brand kit is
  untouched: a tenant's own work already lives there.
  - **Studio:** "Add sample" in the scene and element popovers opens a Samples
    card (`GET /api/sample-options/{t}/{p}`) -- browse by area, search titles,
    Add one piece (an image framed to its shape at the playhead) or a Set
    (asset-wall of that kind behind the scene).
  - **MCP:** `list target:'samples'` with `samples: {kind, brand, platform,
    flow, q}`.
  - **The writer:** the storyboard system prompt lists every piece by title
    and exact url, and says when to reach for one (a beat that SHOWS an
    email, a flow, a post, a blog, a landing page, an event piece) and how
    (image src, index-reel items[].src, asset-wall). Codegen's media rule
    names sample-work paths as allowed.
- **24 lifecycle emails**, one brand a series so a flow reads as one company:
  Flowpath (B2B SaaS: welcome, activation, first win, feature tip, customer
  story, trial ending, upgrade, check-in, milestone, renewal, win-back,
  feedback) and Maré (ecommerce: welcome, browse and cart abandonment, order,
  shipping, review, replenish, back in stock, price drop, VIP, birthday,
  win-back). `pick` and asset-wall take `flows`.

---

## 2026-10-13 — The camera of a generated shot: film camera + shot move

Two creator reels (trypromptwise, "camera movements", "camera types") say
to name the camera in an AI video prompt. Tested on Dana before building
(`SPEC-shot-camera.md`, "What the tests showed"): a still per camera
body (GPT Image, the face held in all 12) and a 5 s silent Seedance clip
per move. Nine moves worked; orbit and dolly zoom did not. The retry,
with and without the model sheet, found the cause: **the sheet pins the
camera to the first frame's view**. Without it the orbit made a real
half-circle (the face drifted a little); dolly zoom failed both ways.

Built: `src/core/shot-camera.ts`, two closed lists of the tested words.
`treatment.filmCamera` (six film cameras + drone for clips; the director
picks, `film_camera` pins; a film made before stays `cinema`, whose words
ARE the old start-frame sentence) and `storyboard.scenes[i].shot_move`
(thirteen moves; a speaking shot takes only static / push-in / pull-out /
handheld / tracking; a performed scene with none gets its setting's;
orbit, crane and fpv go without the sheet). Read by the start frame,
Seedance (move first, camera last), actor clips, Veo `gen_video` and the
Veo presenter (its `cameraNote` now reads the list). MCP: `film_camera`
on create / update / generate, `shot_move` on the board, `cast move` /
`camera`; Studio: a Camera row in the shot step, move + camera on extra
shots. Test: `test/shot-camera.test.ts`, and the orbit clip in
`test/scene-performance.test.ts`.

Not built: stock b-roll leaning to the camera, move speed, per-setting
allowed moves, a motion check on drafts, a speaking-shot test of the
gentle moves (the clips were silent).

## 2026-10-13 — Record here opens a recording studio over the board

Marc records voice-only on the laptop now (a USB mic, the avatar performs
it). Each scene meant scrolling: Record here put the take page in a small
frame inside the scene card, inside the board's scroll, with Voice only and
Record far below the lines. The prompter showed one line and the next two,
so he read the script box instead to see where a sentence was going.

- **Record here now opens the take page over the whole window**
  (`openTakeStudio` in `preview-app.ts`). On a laptop the page uses its
  studio layout: the scenes across the top with recorded ones ticked, Prev
  and Next, the scene's whole script in the middle with `*word*` shown as
  emphasis, the take's options on the side, and speed, mic, Voice only and
  Record in one bar at the bottom. Nothing scrolls. The dialog opening on
  Record here no longer starts the camera; only a click does.
- **The prompter shows the whole scene** (`paintRoll` in `core/prompter.ts`).
  Lines already read sit dim above the live one, every line still to come
  stays readable below, and the live line holds a third of the way down.
  The phone take page has it too. The remote booth still shows the live
  line and the next two.
- **Keep & next** on the review saves the take and opens the next scene
  still missing one, ready to record. Voice only carries over.
- **Keyboard:** Space records and stops, Enter keeps, R retakes or starts
  over, → jumps a line (or changes scene on the ready screen), V toggles
  Voice only, Esc goes back to the board.
- Removed: the dialog-sized embed (`postSize`, `mp-take-size`, the
  `body.embed` CSS) and the modal's booth-iframe cleanup. The recorder is
  no longer inside the dialog. Test: the "laptop studio" case in
  `test/take-page.test.ts`.

## 2026-10-13 — A narrated film keeps its measured word times through board edits

Adding sound cues to the no-Dana Claude/GPT ad (proj_7d4e0c84) through the
board's `sfx` edit re-timed every scene against a guess. The film is
narrated (TTS `vo_scene_<i>` lines, no takes), and `spineForScene` only
measures when a scene has a take. Otherwise it spread the script over the
BOARD scene's estimated duration: scene 2's measured 8.37 s line became
words squeezed into 3.5 s. Every anchor re-resolved against that clock.
"@execute" landed at 2.16 s instead of 4.9 s, and the caption lanes in
scenes 2, 4, 5 and 6 were re-timed (scene 5's "for every campaign" at
3.2 s, spoken at 4.9 s).

`spineForScene` now keeps a measured spine the scene already carries (the
built scene's, then the board's) when its words still match the script,
re-aligned to it. It estimates only when there is no take and no measured
words fit. Test: `test/narration-spine-kept.test.ts`.

Not changed here: `recaptionIfStale` still restores a caption lane someone
trimmed by hand (scene 2's, cut to two phrases so the slams carry the rest)
whenever a re-time runs, because a trimmed lane looks stale against the
spine. And `audio action:"fit_voiceover"` timed out at the MCP client's 60 s
twice on that 8-scene film; it may want to run as a job.

## 2026-10-13 — kinetic-text line-rise lands on its `at`

On the no-Dana cut of the Claude/GPT ad (proj_7d4e0c84) scene 2 had three
slams, "Halfway." at 0.88, "It doesn't execute." at 4.42 and "Good luck."
at 6.18, and all three rose at 0.25 and sat on top of each other. Scene 7
did the same with its two lines. The default `line-rise` entrance
hard-coded 0.25 and read `at` only for type-on / assemble / focus, though
the board writer is told "a performed word is a kinetic-text with
text/at/exit_at". Line-rise now starts at `data.at` (0.25 when absent), and
the schema says `at` times every entrance. Strike, mark and ring defaults
already follow the timeline's length, so they shift with it. Test:
`test/reference-kinetics.test.ts`, "line-rise honors at".

## 2026-10-12 — Hand-built boards can say a person carries them; the booth picks the mic

Marc opened the booth on The First Five Minutes, a board written by hand
with create + update (no generate), and got "This is a clip on the scene,
not the speaker" with no Voice only. Every take path keys off
`treatment.filmGrammar` (`personCarries`), and only the creative director
sets it. A hand-built board had none, so the take tool defaulted to
`as: "clip"` and put a clip need and its slate on scene 1. The `recipe`
params were dead too: `create` never passed its on, and `update` wrote
`canvas.recipe` where nothing reads it.

`core/film-axes.ts` `pinFilmAxes` sets the grammar, or a recipe that
implies it, on the treatment. On a person film it drops the clip needs the
take tool added (only unfilled ones) with their slates, and adds the
speaker needs. On any other grammar a camera ask becomes a clip.
`create` and `update` take `film_grammar`, and `recipe` now lands on the
treatment.

The booth also gets a microphone picker. Marc's laptop had recorded from
the monitor's mic, not the one he'd plugged in. It lists the inputs, says
"Recording from: <mic>", keeps the pick per browser, and falls back to the
default when the picked mic is gone.

## 2026-10-12 — First and last words snap to the voice's edges

DTW (below) fixed the middle of a take; the ends still drifted. On the ten
lead-scoring takes (proj_9f5caa73) the last word ran to the end of the
file every time, 0.15-0.63 s past where Marc's voice had decayed, and s1's
"Everyone" sat at 0.76 s after a sharp onset at 0.44 s (his booth take of
the same line: 1.04 s against 0.74 s). Captions popped in late and de-air
trims kept a sliver of dead air.

`core/speech-edges.ts` measures where speech starts and stops: 10 ms RMS
frames, a frame is voice above max(room + 15 dB, peak - 30 dB) -- the room
is the quietest 5% of frames -- and a run counts once it lasts 50 ms, so a
click or a breath doesn't. Cached per file as `speech-edges.json` beside
the transcript. `snapToSpeechEdges` (transcribe.ts) moves only the two
ends: a first word starting late starts at the onset (up to 0.6 s), a last
word running past the offset ends there (up to 1 s, never shorter than
0.15 s). It also keeps the old lead-in packing for words whisper pins to 0
when DTW is off. It replaces `snapLeadingWords`, which found the onset on
the Studio waveform (6 buckets a second) and only handled words starting
too EARLY; all three callers (measured spine, sentence spine, Studio's
words lane) moved over.

Measured on the 10 takes after the change: every first word within 0.05 s
of the onset, every last word ending on the offset, no inner word moved.
Built films keep their stored spines until a scene is re-timed (a take
edit, a board edit on a scene with a take).

## 2026-10-12 — Take edits on one film take turns

The pacing pass on Marc's six content films fired head/tail trims at
several scenes of one film at once, and some trims vanished. Each edit
(`editSceneTake`) loaded the project, encoded and re-timed the scene --
seconds, with a re-transcribe -- then saved the whole file back, so the
last save won. The edit now holds the film's lock (`core/project-lock.ts`,
which take grades already used) from its first read to its save, so edits
queue and each starts from the last one's result. A relative trim has to
see the previous trim, so the lock covers the whole edit, encode included.

The talk-track cut/restore of a recorder film had the same read-edit-save
copied into four places (two Studio routes, two branches of the MCP
`edit_speaker` tool). They now share `cutSpeakerAndSave` /
`restoreSpeakerAndSave` in `core/speaker-edl.ts`, under the same lock.

Still open: plain `update`/`add` and Studio's scene saves don't take the
lock, so one of them landing during a take edit can still lose to it.

## 2026-10-12 — Word times from whisper's DTW alignment

On Marc's lead-scoring film (proj_9f5caa73) the measured spine of three
Seedance-performed scenes was stretched: the first words squeezed to 0 s
over ~0.7–0.9 s of lead-in air, the last words running past the take (scene
7: "have." ending at 11.70 s in a 10.04 s take), so captions, word-anchored
pills and sound cues missed; after a head/tail trim the overrun words piled
up on the scene's end. Reproduced with whisper.cpp base.en on the real
takes: the cause is whisper's segment offsets (its timestamp tokens), which
are unreliable at a short clip's ends -- not the spine code.

- **`getTranscript` runs whisper with `-dtw <preset>`** (and `-nfa` where the
  build defaults flash attention on, which leaves `t_dtw` empty), and
  `parseWhisperJson` takes each word's start from its first token's DTW time
  (less a measured 0.1 s lag) and its end from the next word's start, the
  last word ending just after its last token, everything clamped to the
  audio's length. On the three takes every word lands within ~0.1 s of the
  hand-timed truth. Offsets stay as the fallback for a build without `-dtw`
  or a model with no DTW preset (the flags are detected from `whisper-cli -h`).
- The transcript cache key gains `-dtw`, so every take re-transcribes once.
  Scenes keep their resolved times until something re-times them (a take, a
  trim, a build); proj_9f5caa73 scenes 5/7/10 carry hand offsets that were
  computed against the old spine and need zeroing when they re-time.
- Test: `test/whisper-dtw.test.ts` (the real scene-10 output).

## 2026-10-12 — the take page's Next scene works for voice-only runs, and in Studio's dialog

Marc, after voicing a film scene by scene: "I just finished the take and I
upload the take, it should come back and be like, you want to go to scene two?
... I experienced it a bunch of times and that was all on the voice only take."

- **Studio's dialog (embed=1) now offers Next.** It used to hide Next and close
  the dialog on attach. Now, while a scene is still open, the dialog stays on
  the done screen (`mp-take-attached` carries `next: true`; Studio reloads the
  film behind it); a new **Done** button posts `mp-take-close`. With nothing
  left to record it closes as before.
- **A voice-only recording counts as recorded.** `takenScenes` was takes only,
  so Next kept offering scenes already voiced; a board scene's `voice_take`
  now counts too.
- **The mode carries.** Next keeps Voice only on (it always did on the page;
  the done note now says so).

## 2026-10-11 — signal-pool: height is the lead score

Marc, on the marketing-system explainer: "every time there's an interaction
with the brand ... a little mini version of our activity log ... it makes the
lead taller. And then eventually some of the leads are just taller than the
others and they kind of stick out." And: "they're all signals."

- **`signal-pool`** (props): a pool of leads, each a sticker standing on a
  column of signal slips (one activity-log row per interaction: a dot in the
  brand guide's family colour, the signal in real words, a time). A landing
  signal slides in under the lead and lifts him; `peel` takes his newest
  signals off (back to the pool), `badge` sticks a sticker on him (the MQL
  seal), `moves` carries him out and back, `count` keeps an "N signals" tally.
  Every row in the pool reads at one type size (the longest line sets it).
  A signal with `at <= 0` is already there, so the next scene picks the pool up
  where the last left it. Built by hand because the storyboard writer could
  only describe this mechanic, not perform it.

---

## 2026-10-10 — Campaigns, events and AEO in the design story

Marc: "We don't do decks ... what else should we do besides email, social,
and blogs? We also do marketing events ... AEO SEO ... they're not very
visual." The answer: show events through the pieces they produce, show AEO
as its payoff, and show the campaign as one prompt becoming every channel.

- **12 more house pieces**: event collateral (a registration page, a speaker
  badge, a trade-show booth graphic, a dinner menu, a webinar title slide, a
  countdown post, a recap email, a speaker card, a race bib, a pop-up story)
  and Kiln Coffee's landing page and event invite, so one brand carries a full
  campaign kit (email, Instagram, TikTok, blog, landing page, event).
- **asset-wall `burst`**: one brand's pieces burst out of the middle (where a
  composer types the ask) to a ring round it, turned towards the centre, then
  float; the headline lands in the centre after the ask, fitted to half the
  width so it sits clear of the pieces.
- **`ai-answer`** (mockups): the question typed to an AI assistant, the answer
  written out with a citation chip, your article ringed and labelled as the
  source (its page as a thumbnail); beside it, a search for the same question
  with your result climbing to #1. Generic surfaces, no assistant's or search
  engine's brand.

## 2026-10-09 — A house library for email, social and blog, and the motions to show it

Marc: "We work in 3 areas. Email, social and blog. Would be great if we had a
group of brilliant and beautiful emails we could reference for all of our
films. Same with social posts from multiple platforms to blogs."

- **36 new house pieces** (`src/sample-work/`, GPT Image 2.5 through
  Higgsfield): 12 full-length emails (launch, newsletter, promo, welcome,
  event, product, win-back, webinar, seasonal guide, year-in-review, recipes,
  changelog), 14 social posts tagged by platform (LinkedIn carousel cover,
  stat post and announcement; Instagram feed and story; TikTok covers; X
  cards; a YouTube thumbnail; a Pinterest pin), 10 blog pages (eight articles,
  two blog home pages). Four new made-up brands carry part of it: Kiln
  Coffee, Atlas Trips, Penny, Fern & Co. Fictional names only, no real people.
  The manifest gains `platform` (social) and `page` (blog: post | index), and
  `pick` filters by `platforms`.
- **asset-wall `scroll`**: full-length emails or blog pages in columns on a
  plane turned in 3D, each column scrolling the other way from the next,
  dealt row by row so neighbours never repeat. **`feed`**: social posts in
  their platform's frame, drawn generic in the component (the brand's
  avatar and name, LinkedIn's Like/Comment/Repost/Send, Instagram's likes, an
  X post's counts, a YouTube title row, a Pinterest Save, a story's progress
  bars, TikTok's side controls), rising in columns at different depths. Over
  both, the headline sits in a band at the top on a fade of the ground.

## 2026-10-09 — The phone Studio lists a film with no board

Marc: the design showcase film (proj_f9443521) "won't show up in Mobile
Studio ... it doesn't show any scenes". It was made straight from components
(`add` / `update`, no `generate`), so it has scenes but no storyboard, and the
phone Studio (`studio-phone.ts`) drew its cards from the board only. A
boardless built film now lists its built scenes (label, length), and the
Rebuild button is hidden, since a rebuild would make scenes from an empty
board. Preview and Render work as before.

## 2026-10-09 — The asset wall shows real work, and moves in 3D like the Moda film

Marc on the first showcase film: the examples "look like our basic web shapes
in a pattern" -- they "need to look like really nice assets" -- and the wall
missed the reference's 3D: "all the examples flying around the screen or
looking like a rolodex".

- **House sample work** (`src/sample-work/`, `core/sample-work.ts`): 23
  finished pieces generated with GPT Image 2.5 through Higgsfield -- a
  six-slide Flowpath deck, landing pages, social posts, emails and event
  cards for the eight sample brands -- committed as webp (2 MB) and served
  straight from the build at `/assets/_system/sample-work/` (index.ts for the
  preview, `resolveAssetPath` for the render). `shared/samples.js` is now the
  manifest plus `pick` (kind / brand filters, the film's own `items`); the
  HTML-drawn cards are gone. A keynote card that put a real actor's name on
  a generated face was dropped.
- **asset-wall** draws images and gains two layouts: `rolodex` (one deck
  flipping past card by card, the front slide square to the camera, the rest
  leaning back above and folding away below, out of focus) and `fly` (work
  coming out of the deep at angles and rushing past the lens, already in
  flight on frame one). `wall` is now a 3D plane with depth of field and a
  camera push, an open centre and a soft colour pool under the headline;
  `grid` flips its cards in edge-on; `items` takes a film's own pieces. The
  `photos` option (photos for drawn picture slots) is gone with the drawn
  cards; `quotient-email-editor`'s `photos` (its hero) stays.

## 2026-10-09 — Sample brands take photos

The sample brands' picture slots were drawn (a sun, hills, a stem). Marc
asked for generated images to make them pop, so there are now 8 photos, one
per brand, generated with GPT Image through Higgsfield: a phone on a teal
desk, olive oil on linen, red light trails, a design studio, a lime running
shoe, clouds with glossy spheres, a skincare bottle on pink sand, and a
bonsai. `asset-wall` and `quotient-email-editor` (with `sample`) take
`photos: {brandId: url}`. A brand's photo fills its picture slots and
becomes its email's hero image. Without a photo, the slot is drawn as
before. Nested `/assets/` paths already resolve at the HTML level.

## 2026-10-09 — Colourful work on screen: the asset wall, agent cursors, the founder-launch recipe

Marc loved the Moda launch film (X, @anvisha) for two things: a colourful,
moving wall of beautiful work, and something pretty being made in an
editor. "The color and design makes any video pop." We had faithful copies of
our editors but grey and plain, and no examples as good as theirs, so he
chose designed samples.

- `shared/samples.js`: eight made-up brands (Flowpath, Oliva Terra, Lumen AI,
  Studio Bloom, Volt Run, Nimbus, Maré, Bonsai) and six drawn pieces each
  (deck slide, social post, email, landing page, event card, stat card).
  No network images; sized in em so they are crisp at any size.
- `media/asset-wall`: that work in four layouts. `wall` drifts in depth
  across a brand gradient with an open band for a headline; `orbit` floats
  in the side columns around a speaker; `fan` opens a stack in 3D; `grid`
  shows the same piece for many brands, landing in a wave. `tone: grey` is
  the "AI slop" contrast.
- `effects/agent-cursor`: agents as teammates' cursors (arrow plus a
  coloured name tag) flying to points or to another component's anchors
  (`email.headline`, `email.button`) where they are at that moment.
- `quotient-email-editor` takes `sample: <brand>`: the editor writes that
  brand's email, so the agents have something beautiful to build.
- Recipe `founder-launch` (creator-cut, talking-head), measured from the
  Moda film: money, what, range, problem, agents, difference, scale,
  range_2, enemy, belief, offer. It uses the new `quiet` caption style,
  which is the plated lane at 40px, in sentence case.
- Gates: the wall's cards are cropped by the frame on purpose. The plane is
  marked `data-mp-texture`, and the capture probes (`capture.ts`) skip text
  and layout checks inside it. The headline and the ground are still
  measured. Certification sweep is clean for both new components.

## 2026-10-09 — Seedance gets a voice exactly as long as the clip

Marc, on proj_54cbf8e0: "my pace of speech is so much higher than what it
turned into. It seems like I'm in slow motion." The clip was the voice plus
0.3 s, rounded up to whole seconds, and Seedance spread the line across every
second it was given. Each scene came back longer by almost exactly the slack:
+1.07 s of 1.12, +0.97 of 0.94, +0.57 of 0.52 (14-22% slower).
`fitVoiceToClip` now trims or pads the voice to the whole second that holds
its speech (leading silence stays), and the clip is that length. The hand
test on scene 2 (Higgsfield's Seedance 2.5, 8.0 s voice, 8 s clip) came back
at 0.68-4.11 and 5.16-7.59 s, against the recording's 0.70-4.18 and
5.04-7.43. Test: `test/scene-performance.test.ts`.

Then: clips are whole seconds, so speech ending just past one (scene 3, to
9.10 s) still meant a 10 s clip and came back 10% slow. Just enough of the
silence before the line now goes to fit the second below (scene 3: 0.25 s of
a 0.76 s lead), never leaving under 0.3 s of it, so a walk-in keeps nearly
all of its time.

## 2026-10-09 — A scene that opens punched-in holds it on frame one

Scenes that carry a punch-in across a cut open with a near-instant zoom at
0 s (duration 0.01). A tween at 0 sits at progress 0 on that exact frame, so
the cut showed the wide shot first and then snapped back in: one frame in a
render, as long as Studio held the first frame (Five Tools proj_85782f74,
scene 3 -> 4 at 26.7 s, Marc: "zooms out and back in again"). The camera
script now `gsap.set`s an opening framing (at <= 0.05 s, duration <= 0.05 s)
before the timeline plays; a real zoom from 0 still eases in from the wide
shot. Test: `test/camera-opening.test.ts`.

## 2026-10-09 — A crossfade no longer rewinds the outgoing scene's camera

Marc, proj_54cbf8e0 at 9.5 s: "the preview shows me sitting down again". A
scene with a camera move draws its take inside the scene (the rig video).
With a take per scene, every rig video took its time from the shared speaker
clock, which is the scene the playhead is in. Through scene 2's crossfade the
outgoing scene 1 read scene 2's clock (0.14 s) and showed its own opening
frame: the walk-in. Each rig video now plays its own take from its own trim,
held at the end of its own window. Studio only; measured in the browser on
the film (scene 1's camera at 0.14 s before, 9.56 s to 9.82 s after).

## 2026-10-09 — The name lower third is pinned to the frame

A `lower-third` rode the camera rig, so a punch-in grew the nametag with
the person (Five Tools proj_85782f74, scene 2: the 1.2x zoom pushed Marc's
name into the caption band). It joins the caption lane and the co-brand
lockup in `FIXED_TO_FRAME` (`scene-assembler.ts`): the camera moves the
person, the name holds still.

## 2026-10-09 — Captions step aside for a full-screen cover

The caption lane is pinned to the frame, so it drew over the webinar cover's
date and time on Dana's opener (Marc: "the caption sort of is like covering
up the details of the webinar"). That was hand-timed on Dana; now
`core/caption-yield.ts` does it for every film: while a `webinar-cover` with
its own sheet (`ground` cream/waves) fills the frame, the lane's phrases are
trimmed out of its window (dropped if wholly under it, cut at the edge if
they straddle it). Both assemblers play the trimmed copy; saved data is
untouched. A cover card in a box (not full-frame) does not count.

## 2026-10-09 — Seedance is told hard: no text in the frame

Dana's scene 3 (proj_d37c96fe) came back from Seedance with the spoken line
burned in as a garbled subtitle ("New Ono Teuith / Scot Murıs dashord"),
under the prompt's soft "no text on screen". Every Seedance prompt (speaking,
silent, and the Higgsfield performance prompt) now ends with `NO_TEXT`: no
subtitles, captions, words, letters, lower thirds or titles. The scene was
regenerated with it -- and came back mumbling gibberish instead of the line:
the first wording said "no words, no letters", and Seedance took "no words"
to cover speech. `NO_TEXT` now bans WRITTEN text only and says the person
still speaks every word of the audio; a test forbids "no words". `NO_TEXT` lives in `core/actor-test.ts` because
`seedance.ts` already imports that module (the other way would be a cycle).

## 2026-10-09 — Revise can remove the component it is pointed at

Marc selected the title card on Dana's scene 2, hit Revise and typed "delete
this component"; Studio answered "Deleting the component isn't a data or box
change this editor can express". On a component-composed scene Revise edited
only data and box. Now a short removal ("delete this", "remove it", "get rid
of the card") takes the component out of the scene, with no LLM call
(`wantsRemoval` in `llm/scene-revise.ts`). It fires only when the thing named
is the component itself: "remove the shadow" stays an edit. The person (a
`video` playing the speaker take) is never removed this way. The three
copies of the preview re-assembly in that file are now one `previewHtml`.
## 2026-10-08 — Record just your voice for a scene

Marc: "most cases, we're not going to ... record something and then come
back and say, oh no, only use the voice ... I'll just record the voice."
- The take page has a **Voice only** switch on the same screen (Marc: "a flag
  on the existing take screen ... so that we can still use the teleprompter"):
  the mic alone, the prompter, or an uploaded audio file, on a laptop or by
  the phone code. One scene at a time; never a clip need.
- The voice goes to `POST /api/voice-line`. `recordSceneVoice` keeps it on the
  board scene as `voice_take` and plays it as the scene's line, unless a take
  already plays there. Kept apart from the line because a take landing drops
  the line (`dropVoiceUnderTakes`), and a Seedance take would otherwise
  delete the very voice it was made from.
- "My recording" (in their voice, or my own) is now the voice take or a video
  take's sound. `pickRecording` takes the newest, or `recording_from`
  (Studio's From row when both exist). `made_with.from` names the recording;
  a newer one marks the performance stale ("made from an earlier recording").
  A heard voice from another recording is not reused.
- Recast stays video-only: `has_recording` still means a camera take. With
  only a voice, the recast panel says a recast copies a video performance and
  Generate makes one from the voice (Marc: "if there is a recording only
  sitting on the speaker layer ... recasting is not an option").

Not done: the remote booth (big screen + phone camera) has no Voice only.
The speaker lane draws a voice piece for every scene whose line plays and
has no take, camera takes elsewhere or not (it used to need an all-voice
film); the dashed take-needed piece yields to it, and its card's "Put a
picture on it…" opens the take dialog on Generate.
Tests: `test/take-page.test.ts` (browser: no camera asked, the voice route),
`test/voice-lines.test.ts`, `test/scene-performance.test.ts`, `test/studio-cast.test.ts`.

## 2026-10-08 — Seedance performs a scene from the speaker's own voice

Marc's levels of effort: no recording (the clone reads the script), a voice
recording, a recording recast (Genjutsu), the recording as is. The second
was missing: a recording always went through the actor's ElevenLabs clone.
`voice_source: "recording"` (perform_scene, Studio "My recording, my own
voice") sends the recording's voice as is; the take keeps Seedance's own
sound. Tested by hand on proj_20a19f8f scene 2 (Higgsfield, 1080p): Seedance
re-timed the line 0.9 s longer, so the raw voice laid under the picture
drifts off the lips -- Marc: "a recipe for disaster"; its own re-voicing
kept his tone and pace. Test: `test/scene-performance.test.ts`.

## 2026-10-08 — The webinar cover opens a 9:16 speaker film

Marc: "can you add a 9:16 version of the email cover opener" (Dana,
proj_d37c96fe; Five Tools next if it works). A speaker film has no cream world
under the person, so `webinar-cover` gains `ground: "cream" | "waves"` -- its
own sheet, so the card stands full-frame over the take and slides away on a
word. The wave drawing moved into `atmosphere.js` (`mpWavesSvg`), shared by
the card and `cream-ground`. A tall box stacks the date over the time and
wraps the subhead shorter: side by side they were the widest line and held
the title to postage size (measured in the still harness, 1080x1920).

## 2026-10-08 — The webinar's cover opens and closes the film; waves; a co-brand corner

Prerna on the Six Tabs 16:9 (proj_fedfa77c): "Start with the screenshot from
the email without the 2 speakers and then come back to it at the end. Waves
in the background from the Claude announce email. Claude and Quotient logo in
the upper left." Three library pieces, not hand-built frames:

- `webinar-cover` (cta): the event's cover rebuilt live -- pill, kicker, the
  title with one `*word*` in the accent italic, the line, a rule, date and
  time on tinted icon tiles. `still:true` makes the first frame the cover (the
  opener and the thumbnail); `button_text` makes it the close. Rebuilt rather
  than the PNG: the speakers are baked into the image, cropping them leaves
  half a frame empty, and the type is crisper drawn at the frame.
- `cream-ground` `pattern:"waves"`: the announce email's texture, a faint band
  of fine contour lines drawn in SVG (the original file was made in Claude
  Design and is not kept anywhere). First pass bunched the lines into a dark
  rope on the left; the spread floor is what keeps it paper.
- `cobrand-lockup` (media): partners' marks in a corner with a thin divider;
  `{builtin:"claude"}` draws the Claude spark, `{src}` takes a logo image.

Held, per Marc: "FREE WEBINAR and the Claude icon on every video" as a
standing badge -- not now. The cover carries its own pill.

## 2026-10-08 — The soft look sticks; a recast says it isn't graded

Marc on proj_3bd9cad6: "I tried to unclick [the soft look] and it claims to
have removed it ... when I open the inspector again it is checked again."
- The look was saved only when its grade landed (~a minute): re-opened before
  then, the inspector showed the old look. Now the asked-for look is saved at
  once as `look_pending` (Studio endpoint and edit_speaker look), the
  inspector shows it with "applying…", and the grade clears it (or a failure
  does).
- Each grade saved the WHOLE project: two at once on one film, the later save
  undid the earlier. A per-film lock (`core/project-lock.ts`) now serializes
  the grade's apply step and the pending write, on a fresh read.
- A scene that plays a RECAST (a vendor's drawing of the actor) is not
  touched by the grade of the recording: the inspector says so instead of
  offering the soft look and fill light.
Test: `test/take-look-sticks.test.ts`.

## 2026-10-08 — The caption lane's emphasis ink is settable

Prerna on the Six Tabs 16:9: "FREE WEBINAR IN ORANGE". reel-caption-lane takes
`accent` (a CSS colour) for its *starred* words; default the brand primary.
Test: `test/caption-accent.test.ts`.

## 2026-10-08 — Captions sit in the lower third, never mid-frame

Marc: "I just don't want the caption to be in the dead center of the screen
... Caption should be not in the middle of the screen. It should be sort of
in the lower third." On a tall speaker frame the lane took the top of the
chest band (as high as 55%) or, with a low face, the band above the
hairline. Now it always sits at CAPTION_LANE_TALL (68%-78%: under the chin,
above the platform's bottom UI); what is left of the lower band above it
stays free for a name tag or a sticker. Wide frames already put it in the
lower third. Fixed by hand on proj_85782f74 and proj_d37c96fe (captions
37% -> 68%, the overlays up to 42%-66%, Marc's name tag above the lane).

## 2026-10-08 — The brand background image is demoted; collapse / expand

Marc on the 16:9 Six Tabs: "the backdrop is that annoying background that we
have as part of our brand, which I freaking hate ... I almost never want you
to use that." Any scene without its own background got a random brand-kit
"background" image painted under it (generateBrandCSS -> pickBrandBackground),
the cream world notwithstanding.

- Removed: the auto-pick, `--mp-bg-image`, the `mp-page-bg` layer in the scene
  and Studio assemblers, the `.bg-brand-image` layer in 34 templates, and a
  stale `scene-assembler.ts.bak`. A scene with no background sits on the brand
  colour (and the world).
- The writer's "Brand Background Images (MANDATORY) ... PREFER these" became
  "only when the brief asks for them"; the revision prompt says the same; the
  walkthrough matte no longer picks the background asset.
- New wrapper effects for relay handoffs: exit `collapse` (folds to nothing
  about its centre) and enter `expand` (opens out of nothing) -- "have that
  component collapse to zero and then have it open back up into Scott and
  Max". Tests: `test/brand-background-demoted.test.ts`,
  `test/relay-collapse.test.ts`.

## 2026-10-08 — Relay collapses: logos fold into a dot, the stream smashes into one

Marc, for the 16:9 Six Tabs: "if we show a bunch of logos, those logos
should then collapse and then expand into ... an analytics screen ... then
collapse and expand into a series of customer engagements ... they should zip
across the screen and then ... zing, zing, zing, collect, smash together
again, and then open back up into a Claude session".

- tool-storm `collapse_at` (any mode): the pieces zing into one point
  (`collapse_to`), the stage folds into it, and a glowing dot stays.
- click-stream `end_mode: "smash"`: after the last stop every piece -- the
  ones off screen too, from their own side -- zings into the centre, a ring
  flashes and a dot stays (`smash_at`, `smash_duration`).
- Both dots are the anchor `core`, so the next piece is born from it with
  the shipped morph: `enter {effect: "morph", from: "<id>.core"}`.
  Test: `test/relay-collapse.test.ts`.

## 2026-10-08 — A scene's pace is that scene's

Marc: "you click on a specific scene, you set the pacing, but it changes it
for all scenes ... I love the pace of the first scene ... the second one's
bad." The "All scenes" box beside Pace (camera takes and voice-only lines)
was ticked by default. It now starts unticked: Pace changes the scene whose
take you opened; ticking "All scenes" is the opt-in for the whole film.

## 2026-10-08 — Studio: pacing every scene no longer freezes the preview

Marc set Pace 1.15x on all scenes of proj_14b6c070 and replayed: "it basically
died and froze after my first few words". "All scenes" ran one take edit per
scene in a row, each reloading the preview as it landed -- a reload mid-playback
swapped the take's file under the playhead and stalled it (reproduced in a
browser on a copy). Now Play is disabled while the pace runs, the edits go
quietly (`takeEditRequest(..., quiet)`), and the preview reloads ONCE at the
start (or at the scene, for one scene); `afterSpeakerEdit` also stops playback
before any reload, so a trim or cut can't do the same.

## 2026-10-08 — A voice-only film's lines are edited like a take

Marc on proj_f5c104bb: "when you have a speaker track that's voice only ...
you can't change its pacing. And ... there's no re-record. You can't select
the layer like you can when the speaker is a video." Clicking the voice
lane, or the voice icon, said "This film has no speaker voice to set."

- Studio draws each scene's `vo_scene_<i>` line as a piece on the speaker
  lane. Clicking it opens a card like the take card with: Pace (1x-1.2x,
  All scenes), the words with a Re-read button, Record it yourself (the mic,
  then Stop uploads it), and Level. The voice icon's card sets the lines'
  level.
- `POST /api/voice-line` (`core/voice-lines.ts`) re-reads a line, or takes
  the recording, then re-fits the film (`fitFilmToVoice`, shared with the
  audio tool's fit_voiceover). A recording is kept as `take` and re-paced
  from itself.
- A voice line remembers what it was read from (`text`, `voice`, `speed` on
  the track; set by the build and by `audio add`/`update`), so a re-read
  keeps the voice.
- A re-fit moves each sound effect with its scene (`retimeSoundTracks`);
  before, a fit left the whoosh and the click hit where the old scenes were.
- `/api/speaker-level` sets the voice lines' level on a film with no
  speaker track.

## 2026-10-08 — Adding a track with a known id replaces it

Re-voicing vo_scene_2 on proj_f5c104bb with `audio add` stacked three copies
of the line (the tool pushed; one call landed through an expired session
too). `audio add` now puts the track by id (`putTrack`, `audio/tracks.ts`):
a known id is replaced in place, a new one appended.

## 2026-10-08 — A short voice line is as loud as a long one

Marc on proj_f5c104bb: "the voice volume drops off in the last scene". Every
generated line was levelled with a single-pass `loudnorm`, which rides its
gain on a 3 s window: the 2 s closing line ("It's free. Click to save your
spot.") came out ~2 dB under the long lines (measured: 2 s -17.8 LUFS, 8 s
-16.0 from the same source). `speak` (`audio/tts.ts`) now measures the line
first (`measureLoudness`) and applies ONE gain to -14 LUFS plus a -1.5 dBTP
limiter (`levelFilter`): 2 s and 9 s lines land within 1 dB. Existing lines
keep their level until re-voiced.

## 2026-10-08 — The bed stays down through the narration

Marc on Six Tabs: "the volume is bouncing from scene to scene". Every voiced
scene ends on a 0.45 s breath; the render mixer merged voice windows only
across 0.25 s and Studio ducked on "is a line playing right now", so the bed
jumped back up at every cut and dropped again -- in Studio as a hard step.
Now voice windows within `DUCK_BRIDGE_S` (1.5 s) are one narration span in
both the mixer and Studio (`inNarration`), and Studio eases the level
(~0.3 s down, ~1 s up) instead of stepping it.

## 2026-10-08 — Studio on a phone: every voice line started at once

Marc on the Six Tabs mobile preview: "the first scene has multiple audio
tracks playing over themselves, like my voice tracks", and audio problems
on other films. Studio's play() starts EVERY audio element inside the tap
(a phone only plays what a gesture started) and relied on syncMedia pausing
the out-of-window ones on the same tick; on a phone the pause lost the race
and all six lines played together. Now a clip not yet due (`audioDueAt`)
unlocks muted and is paused when its play() lands; syncMedia starts it in
its window as before.

## 2026-10-08 — A tall voiced frame: one stage above the words

On the fresh Six Tabs build every surface was a strip: the tall-frame
layout stacked the flood, the click-stream and the caption lane as three
equal surfaces (21% each), the Claude session and the people row as two,
and stamped a sticker in the platform UI's top band. Now, on a tall frame
with no speaker: a caption lane on the scene stops the surfaces at 64% (the
lane owns 66-77%); a people row / logo band / stack list is a slim band
(0.4 of a share) and the screen the beat is about takes the rest; stickers
stamp at three spots inside the safe band; sticker-rain is a full-stage
overlay like floating-pills.

## 2026-10-08 — The fresh Six Tabs build: a black block, flat loud music

Marc on proj_27c1233f: "multiple audio tracks playing over the very techno
music" and "a black rectangle in the middle of scene 1". Causes:

- The color-flood had no slot rule, so the layout placed it as a surface in
  a band (y 18%, h 33.5%) -- the flood to black filled a rectangle. A flood
  is now the whole stage (z 30, under the words and the cursor).
- The writer's chip was a sticker pill with no text; the auto-fix inked it
  near-black -- a black block top-right. `enforceBoard` drops worded-kind
  stickers with no words.
- The voiced film's caption lane was slotted as editorial copy at z 11,
  under the flood. On a non-speaker scene it now keeps its band at z 41.
- No ducking: the bed played flat at 0.18 under every line. `duckUnderVoice`
  sets ducking whenever a film has voice tracks and a bed (the build and
  generate_music).
- The generated bed was busy ("driving modern electronic, punchy drums"):
  under a voice it is now asked to stay sparse -- no lead, no techno kick.

## 2026-10-08 — Real rooms: the stock places are photographs, and a room photo comes first

The CEO sit-down test (proj_14b6c070) settled it: Marc, "honestly, if anything,
the background is what looks the most AI created", and the boundary between
him and a drawn room is where it reads fake. Drawn into a phone photo of a real
living room, the same actor and prompt held up.

- The stock places (core/stock-locations.ts) are now real photographs from
  Pexels (free to use; each keeps its photographer and page in `credit`),
  chosen by eye: no renders, nobody in them. Two added for the sit-down look:
  Executive office and Dark study. Eleven in all.
- `STOCK_REV` (2): a library copy of the old drawn set takes the photo in place
  (`refreshStockLocations`, run when locations are listed or a stock one is
  picked) -- same id, so its scenes follow; the tenant's name for it is kept.
- Studio's shot step: "+ Use a photo of a room" is the first place -- the photo
  is uploaded and added as it is (`clean: false`, nothing redrawn).

## 2026-10-08 — The first build of the cold Six Tabs board: own music, the voice's pace, no bar rounding

Building proj_bd43e545 (the fourth cold board) shipped a Jamendo bed and ran
30.9 s for 22.5 s of lines. Three causes, all fixed:

- **The board's auto-pick beat the film's own bed.** The storyboard pass
  attaches the pipeline's music pick to the project; the build-from-board
  path kept "the project's own music bed" over the rebuild -- a rule meant
  for a bed a person chose -- so the generated bed was thrown away. It now
  keeps a prior bed only when a person chose it (Studio's picker writes
  `project.music`; `generate_music` marks the track `chosen`).
- **Bar rounding on voiced films.** `fitScenesToNarration` rounded each scene
  up to a bar of the library pick -- up to a bar a scene. The voice cuts a
  voiced film; the bar option is gone (`sceneLengthForLine(seconds)`).
- **The pace was always "moderate".** The voice speed read
  `project.storyboard.audio.pacing` on a working copy that has no board yet,
  and `storyboardToSaved` hard-coded "moderate". The pace now comes from the
  approved board, else the brief (`briefPacing`: "fast pace" -> fast), and
  `narrationSpeed` reads fast 1.2 / moderate 1.1 / slow 0.95 (Marc: the old
  default read slow; his clone at 1.2 was right).

## 2026-10-08 — A declined screen need casts no slate

The fourth cold Six Tabs board (proj_bd43e545) was right except scene 2: the
writer listed a screen_recording need described "not used; real stills
only", and the board cast a full-frame "Screen recording needed" slate over
the click-stream of real emails. `needDeclined` (core/board-standins.ts)
drops a screen need the writer declined (n/a, "not used/needed"), and -- on
a film no person carries -- one on a scene whose cast already shows real
pictures; the slate cast for it goes too. A person film's needs stay: they
are the proof the board asks the team for.

## 2026-10-08 — The start frame copies the face from real photos
## 2026-10-08 — The start frame asks for real skin (the sheet stays the face)

Marc on the CEO sit-down drafts (proj_14b6c070): "it does look like AI, not
the movements ... the texture, the quality of the picture". `framePrompt` now
asks every frame for a cinema-camera look: true-to-life skin with pores, not
airbrushed, subtle film grain. Briefly (#1155) the actor's raw photos were
sent beside the sheet too; reverted -- "the whole point of creating the model
sheet is so that that's what gets passed in, not the actual photos". It also
pulled the wardrobe from the photos. Marc's other note: the dark, backlit set
is itself a realism risk (a real dark set needs a frontal key on the face).

## 2026-10-08 — Captions show the name the voice says; the writer's captions go

Third cold Six Tabs run (proj_80559109), with the brand library filled: real
headshots and names, the real analytics report, a caption lane on every
scene. Two misses: the writer still cast its own caption-kinetic-slam with
the whole line on all six scenes, and the lane read "Max DAA-vish".

- `captionVoicedBoard` drops every writer `caption-*` component when it
  casts the lane.
- `captionLane` takes `display` (the brand's people with a spoken form,
  `peopleDisplay(brandKit)`): the caption text shows "Max Davish" while its
  anchors follow the spoken "DAA-vish". Both caption paths (person films and
  voiced films) pass it.

## 2026-10-08 — Silent b-roll asks Seedance for no sound

Marc's CEO sit-down test (proj_14b6c070): the walk-in-and-sit b-roll came back
"the generated audio may be related to copyright restrictions and was blocked
by the provider policy". `seedanceShot` sent `generate_audio: true` on every
shot, so a silent b-roll still had Seedance invent a soundtrack -- which
`actorClip` then stripped with `-an`. Sound is now asked for only when a voice
is referenced (`generate_audio: !!opts.audio`), and the silent prompt drops its
"Sound: room tone" line. Speaking shots are unchanged.

## 2026-10-08 — The brand library reaches the writer; voiced films are captioned

The second cold Six Tabs run (proj_37f3593b) followed the beats, but every
scene repeated its whole line as big kinetic text (voice-only films had no
captions, so the writer improvised them), and the hosts came out as name
cards with no faces and "Max Dāavish".

- `captionVoicedBoard` (llm/board-enforce.ts): a voiced film no person
  carries gets a caption lane on every voiced scene (pinned above the
  platform UI, anchored to the words so the measured narration re-times it),
  and display type that only repeats the line is dropped; key words stay. The
  writer is told the build captions the voice and never to put the line on
  screen.
- The brand library: product / screenshot / image assets were stored (brand
  tool, website harvest) but never shown to the storyboard writer. They are
  now listed as "The Brand Library (REAL surfaces)", and an asset with a
  `person` ({name, title, say}) and a `crop` is listed under "The Brand's
  People" as a ready people-row entry -- the on-screen name and title, the
  headshot cut from a flyer, and how the voice says the name ("Max Davish",
  said "Max DAA-vish").

## 2026-10-08 — The brief's beats are the scenes (the cold Six Tabs test)

The first cold test of the enforced board (proj_84048b0d, same prompt) came
back voiced, 22.5 s and with three cues -- and still wrong: the writer packed
beats 1-4 into one relay oner, invented two scenes (a date card, a
checklist), and enforcement then stamped the numbered lines by index, so
every line sat on the wrong picture. Also a payoff hit on three scenes, and
invented names ("Scott Murtaugh", "Max Davish").

- The writer: a brief that numbers its beats gets `briefBeatsBlock` -- exactly
  N scenes, scene i is beat i (line and picture), no merging, no added scenes;
  it overrides the grammar's scene shape. People carry the brief's names and
  titles only; a phonetic spelling stays in the line as written.
- Enforcement stamps the lines only on a board whose scenes read as the beats
  (`sceneReadsBeat`: each writer line carries its own beat's words and no
  other's); otherwise it leaves the board and says so on the board's warnings.
- One payoff hit a film: the last one.

## 2026-10-08 — One start frame for the film

Five Tools: each performed scene drew its own start frame, so Marc looked
different from cut to cut, and three scenes were redrawn from scene 1's frame
by hand. A scene performed with no frame now starts from the frame another
scene of the same actor already has in the same shot and location
(`sharedStartFrame`, the earliest such scene); a custom frame prompt still
draws its own. Overlays over the person needed nothing new in the build:
`castSpeakerLayer` already lifts the cast above the speaker; only the add
path was wrong (fixed in #1143).

## 2026-10-08 — Person films are captioned and punched in; every film gets its own music

The three webinar films were all fixed by hand the same way. Two of those
fixes are now the build's defaults:

- **Captions + punch-ins on every film a person carries** (speaker as well as
  creator-cut). The caption lane (`captionLane`, reel-caption-lane from the
  spine) was inside creator-cut's cutaway defaults; it now runs for any person
  film on a transparent scene, and the speaker writer is told the build
  captions and punches in (never cast captions, star the emphasis word). The
  punch-in rule is `personCameraMoves` (was `creatorCutCameraMoves`), gated on
  `personCarries`.
- **The film's own music** (`audio/music-generate.ts` `ownMusicBed`): at the
  end of a build the library's bed is replaced by an ElevenLabs track made for
  the film at its final length (mood, tempo when known, under the voice, a
  build into the close). Kept as picked for a board's chosen bed, a brand-kit
  bed, a music-first cut (the cuts sit on that track's bars), or when
  generation fails.
- **One bed per film** (audit bug): the bed went by three ids (`music_bed`,
  `bgm`, `music`) and `generate_music` replaced by id, so a built film could
  carry two beds. `placeMusicBed` replaces every music track by TYPE as
  `music_bed` and points ducking at it; the pipeline fallback, `generate_music`
  and the booth's bed check all use it or match by type, and
  `handAddedTracks` no longer carries an old bed through a rebuild.

## 2026-10-08 — The board is enforced, not warned about

Marc: "generate in the mcp is really not good ... I don't know how a system
that is using the same LLM that you use produces such bad videos." The Six
Tabs relay board (proj_2e79b8e2) came back with all six of the brief's lines
missing (it only WARNED "the brief locks this line"), 41 s against "~22 s",
and fifteen sound cues (a FAHHH, a buzzer, a click per click). Every fix made
by hand was deterministic, so it is now code:

- Root cause of the silence: the relay contract tells the writer "no
  narrator, voiceover_text stays empty", and nothing told it this film had a
  voice. The writer's `narratorBlock` now overrides any grammar's no-narrator
  rule when the film is voiced (it was the recipe's voice only), and a named
  narrator (`audio_system.voice`) with `voiceover` unset means voiceover on.
- `llm/board-enforce.ts` `enforceBoard`, run on every fresh board (never on a
  build-from-board -- the approved board is the edit):
  - the brief's numbered lines (`1. "..."`) go on their beats word for word
    when the count matches (voiced and person films);
  - a voiced scene runs as long as its line (2.8 words/s + the 0.45 s
    breath), its cast's times scaled with it (anchors and geometry untouched);
    an unvoiced film is scaled to the length the brief asks for; a recipe's
    seconds and a person's take keep their own length;
  - one sound cue a scene, the strongest job winning, at 0.3 (payoff 0.35),
    no meme stings (attention / comedy / monkey / boom) unless the brief asks.
- The writer's sound guidance now says the same (at most one a scene, one or
  two jobs a film, no FAHHH); the update tool keeps every job for hand use.
- Audit fix in passing: a board's chosen music bed was resolved and never
  handed to grammar prep, so a rebuild ignored it; it is handed on now.

## 2026-10-08 — The narration is the clock (voice-only films)

Six Tabs, re-voiced in Marc's clone at 1.2x, held dead air: the build only
ever LENGTHENED a scene to fit its voice line, never shortened it, and a
narrated film had no word timings, so its overlays were timed by hand.

- `core/narration-fit.ts`: `fitScenesToNarration` -- each narrated scene runs
  its line plus a 0.45 s breath (floor 1.5 s; bar-aligned on a beat grid),
  shorter or longer; the line's words (whisper, aligned to the script) become
  the scene's spine and everything anchored to a word re-times; each
  `vo_scene_<i>` sits at its scene's start; a music bed is trimmed to the film.
- The build uses it in place of the lengthen-only block (deleted).
- `audio action:"fit_voiceover"` runs it on a built film -- after re-voicing.
- The board scene gets the same length and spine: a board edit resolves its
  word anchors against the board's spine first, and a stale estimate there
  pulled re-timed cues back to the old times (Six Tabs: the logos on "six"
  landed at 1.16 s, the word was measured at 0.85 s).

## 2026-10-08 — Every narration is ElevenLabs; the OpenAI voices are gone

Marc: "OpenAI's voice sucks ... we should be using one of the many 11 labs
voices ... remove any of that OpenAI voice code" and "pick a standard
elevenlabs as the default."

- `audio/tts.ts` is now the one narration path: `speak` reads a line in an
  ElevenLabs voice -- a stock name (`STOCK_VOICES`, default `brian`), a cast
  actor id (their clone) or a voice id -- on the performed-scene model, with
  a read speed and -14 LUFS. The OpenAI TTS call, its model/apiKey options and
  `generateTTS` are deleted, and so is yesterday's `audio/clone-voice.ts`
  (folded in: `track.voice` takes an actor now; `voice_id`/`actor` are gone).
- Scene narration (`generateSceneVoiceovers`), the audio tool, `generate`'s
  `audio_system.voice` and the brand kit's voice all take that one setting.
  The flat `generate.voice` param is removed (audio_system.voice was already
  the axis); no "nova" default is written anywhere -- unset means the brand
  kit's voice, else `brian`.
- Saved films and kits that still say alloy/echo/fable/onyx/nova/shimmer read
  as a stock voice (`LEGACY_VOICES`); the brand page picker lists the stock
  voices.
- CLAUDE.md gains the clean-up rule: a replacement deletes the old path in
  the same PR.

## 2026-10-08 — A voiceover in a cloned voice

Marc: "voice six tabs with my clone." A film's narration could only be read
by the stock TTS voices (nova and friends).

- `audio add|update` voiceover with `text` + `track.actor` (a cast actor --
  their ElevenLabs voice) or `track.voice_id`, optional `track.speed`
  (0.8-1.25): read by ElevenLabs on the same model and level as a performed
  scene's line (src/audio/clone-voice.ts). An update writes a fresh file name
  so no player keeps the old read.

## 2026-10-08 — tool-storm style logo: the real logos, no windows

Marc on Five Tools: the tool windows read as "generic boxy ... supposedly
websites"; "should they be showing the logos? ... just the logo is fine."

- `tool-storm` `style:"logo"` + `logos` (image srcs): each piece is a white
  app tile holding the tool's real logo -- no window chrome, no name. Every
  mode works; fly defaults `count` to the number of logos.
- The logos already exist: the Analytics story cut (proj_c86d8f6e) carries
  ~90 `logo-*.png` in its assets (GA4, HubSpot, LinkedIn, Salesforce,
  WordPress, Facebook, Google ...), usable by url from any film of the tenant.

## 2026-10-08 — An overlay added to a speaker scene goes over the person

Five Tools' tool-storm "just flashes for like a second" in Studio while
`get target:'motion'` said it was visible from 1.6 s to the cut. Added by
hand with no z, it sat at z 0 under the speaker component at z 1; the scene
draws the person inside it (camera moves), so the windows were under him.
The motion/layout probe renders no person, so it could not see it --
reproduced on the composite with a stand-in take: captions over the video,
the windows under it.

- `zOverSpeaker` (core/speaker-layer.ts), applied in `addComponent`: a
  component added without a z to a scene with a speaker gets one over the
  highest speaker layer. Its own z, a speaker, a backdrop, or no speaker:
  unchanged.
- Still open: the probes should draw a stand-in for the person so a buried
  overlay reads as hidden.

## 2026-10-08 — people-row: the hosts' faces on their names

Marc on Five Tools: "When we mention scott and max ... I would love to show a
head shot of each of them flowing and their names as i say them." No component
showed a person's photo with their name (lower-third is type only).

- `people-row` (src/components/titles): up to 4 people, each a round headshot
  with a brand ring and a white name card, arriving on its own `at` (anchor it
  to the name: `people[0].at` -> {word:"Scott"}). layout stack (default) or
  row; sized from its box (container units).
- `crop {x, y, w, h}` (fractions of the source) cuts a face out of a bigger
  picture -- the Quotient library had the two hosts only on webinar flyers.

## 2026-10-08 — Generated music: each film its own bed (ElevenLabs music)

Marc, on the hand-fixed Five Tools: "we need to find some new music ... it's
the same fucking song. Every time." The Jamendo search returns a handful of
songs and every film landed on one of them.

- `audio action:"generate_music"` (src/audio/music-generate.ts): a prompt
  (genre, tempo, energy, where it builds) to ElevenLabs `POST /v1/music`,
  instrumental by default, `seconds` long (default the film's length + 1 s,
  clamped 3-600). The mp3 is written into the project's `assets/audio` and
  placed as the music track (`track.id`, default "music", replacing one of
  that id; volume 0.14 under a voice, fades 0.2/0.8).
- The same ElevenLabs key as voices and effects; `MP_ELEVENLABS_MUSIC_MODEL`
  picks the model (default `music_v1`).

## 2026-10-07 — Cast photos: upright, HEIC named, uploads never left behind

Marc added himself from his phone: the Photos & sheet panel showed blank
pictures, the portrait stood on its side, only one of several photos made it
in, and "when we remove a cast member i want to make sure we delete all photos
we have on the server of that person".

- Blank pictures: the panel appended `&v=` to `withToken(url)`; signed in with
  a session (no token in the address) that made `/portrait&v=1`, another path.
  Now `withParam(withToken(url), 'v', ...)`.
- Sideways: phones store portraits sideways with an EXIF Orientation tag and
  the server's ffmpeg 4.4 ignores it. core/image-orient.ts reads the tag and
  turns the picture with an explicit filter (`-noautorotate`, so a newer
  ffmpeg never turns it twice) -- portraits, photos, sheets, location uploads.
- HEIC (ffmpeg 4.4 can't read it) is named with what to do, and the Cast page
  adds photos one by one, naming any that fail, instead of stopping at the first.
- The uploads a member is made from (projects/library/assets/cast-*, cast-photo-*,
  cast-sheet-*) are deleted as soon as the cast has its copy, and removing a
  member sweeps any left in the library (`sweepIntake`).

## 2026-10-07 — Recast and Generate are wizards: faces, a place you can see, the shot drawn before the vendor is paid

Marc, on the recast panel: "I would love to see the headshot of the person
after i select them ... we should be able to see a preview of the shot before
it actually spends the money with higgsfield ... a wizard that takes the user
step wise ... only show the steps that matter for that model and action", and
"maybe we generated like 9 stock backgrounds or let them generate one via
prompt with examples. I want them to see the custom one and select it."

- Studio's Recast and Generate panels are one wizard (`pfWizSteps`): Who (the
  cast as headshots, grouped; the one picked shown big with what they are and
  their voice) -> With (only when the actor has a choice: a HeyGen look has
  one vendor) -> The shot (only a vendor that takes one, or Seedance) -> Voice
  (a recast only when the actor has a voice to offer) -> Recast / Make it (a
  summary with the face, the drawn shot and the voice, then the one button
  that spends). Every step shows the choices so far; Next waits until the step
  is answered, and a picture of another place or other words must be drawn
  again. Recast and Generate keep their own place.
- The shot: WHERE as tiles -- the tenant's locations, nine STOCK places
  (core/stock-locations.ts; plates committed in src/locations-stock, drawn once
  by the plate prompt; picking one copies it into the library), or "Describe a
  place" with examples, drawn into the library and selectable as soon as it
  lands; HOW FAR BACK as framing chips; then the actor drawn there (GPT Image,
  cents). The recast sends that very picture (`start_frame`) with its words, so
  Higgsfield performs what was seen.
- Fixed on the way: choosing an actor or vendor redrew the panel as "This scene
  is not on the board" (the plan save posts with no scene; the redraw reused it).

## 2026-10-07 — A recast's framing is the vendor's own: Higgsfield takes the scene's shot

Marc, on Kavya's Higgsfield recast "right up on her grill": "it seems like we
need specific pipelines for each model." Where a recast's framing comes from
differs by vendor, and each now says so (`framedBy` in `performerList`, shown
in Studio): HeyGen -- the look (its own room); Kling / Runway -- the
recording's camera; Higgsfield -- THE SHOT (`takesShot`). Genjutsu copied the
recording's phone-selfie camera because we told it to; given a start picture
of the actor drawn in the shot and a prompt that takes the framing from that
picture (`genjutsuShotPrompt`), it performed the same selfie seated at a table,
medium-wide, lips and hands still the recording's (actor test, Oct 7).

- `startRecast` `shot` (the cast tool's `shot`, `/api/recast` `shot`, Studio's
  "The shot" box under Higgsfield): asked, else the actor's last recast of the
  take's, else the scene's setting's (core/performer-settings.ts); '' = the
  recording's camera, as before. The start picture is drawn by
  `drawFrame` (Seedance's start frame) and kept on `take.actors[id]`
  (`shot`, `start_frame`); another shot is another performance.
- PRs #1131 (a recast keeps the recording's voice) and #1132 (a take owns a
  recast it no longer lists) were the same thread.

## 2026-10-07 — An actor's photos, and a model sheet drawn from them

Marc added himself from one younger photo and asked whether a person
should get several photos that feed a model sheet. Before: a real person
was one portrait and no sheet (only generated people had sheets), so
Higgsfield and Seedance saw one angle and guessed the rest. Now
(core/cast.ts): up to 5 `photos` beside the portrait (`addActorPhoto`,
`removeActorPhoto`); `startActorSheet` draws a sheet from the portrait and
the photos with GPT Image in the background, faithful to a real face
(`sheetPrompt`: no beautify, de-age or restyle), landing as `sheet_draft`;
`useSheetDraft` makes it the `sheet` (Higgsfield's second reference,
Seedance's start frames), `discardSheetDraft` throws it away; a failure
stays on `sheet_job`. Routes `/api/cast/{t}/{actor}/photos|sheet-draft|
model-sheet`; MCP cast actions add_photo, remove_photo, make_sheet,
use_sheet, discard_sheet; the Cast page's "Photos & sheet" panel, and
"More photos" on the add form (which draws the sheet for approval).

## 2026-10-07 — Booth takes: no soft look or fill unless asked; no stale error banner

Marc: "maybe the fill and soft should not be default on for recorded
videos." The take page's Soft look starts unchecked and an unset fill is
none (`FILL_WHEN_UNSET`, #1130; the look tool's reply now says so). And a
re-recorded scene's broken first take kept its "re-grade failed" banner in
Studio although nothing played it: `/api/take-status` now reports failures
only on takes a speaker clip plays (`takeErrors`, core/take-jobs.ts).

## 2026-10-07 — The creator vocabulary: four hard concepts, each a list

Marc, on the 10 viral formats and the 17 talking-head types: "as long as
they are hard concepts and I can see lists of options for each one." No new
layer: every name lands on grammar (film), recipe + its viral `format`
(film), `performer.setting` (scene) or a proof's `use` (beat), and
`list target:"vocabulary"` prints all of them from the code's own lists
(core/vocabulary.ts). SPEC-creator-formats.md has the tables.

- Formats (core/formats.ts): ten, each naming its recipes; recipes carry
  `format` + `variant`; `generate creator_format` picks the format's recipe
  (the frame's when proven there). The recipe param's description now lists
  the library itself instead of a pasted list.
- Settings (core/performer-settings.ts): eight; on the plan (cleanPlan,
  board line), recipe beats write them (`holdSettingToRecipe`), the take
  page shows the guidance, and `sceneShot` makes a setting the generated
  performer's shot unless a shot was written by hand.
- Proof uses (core/proof-placement.ts): fourteen. `placeProof` is the one
  placement: framed uses (tv, laptop, phone, whiteboard, card, point, react)
  become the new self-placing `proof-frame` (beside the face, fixed to the
  frame, timed on its data so the cut-in camera rules leave it alone, its
  slate in the same frame); green is the beat's ground (the speaker plays
  the alpha copy over it); clone is Take B in its half (`object_position`,
  muted); prop and demo draw nothing and need no upload. `card` builds now
  (it was skipped). Recipe beats pass their use to their needs
  (`holdUseToRecipe`; a recording beat's added need carries it too).
- Clone: `use:"clone"` camera need beside the take need (ensureSpeakerNeeds
  keeps it); the take page's Take A / Take B choice; `/api/take {as:"clone"}`
  lands Take B through the clip path in its half.
- New components: `index-reel` (headline pinned, phone example swapping
  every 0.9 s, the count; host over the person or an opaque page with the
  numbered list filling in; items with no picture draw an email),
  `tier-list`, `proof-frame`. Self-placing frames lay out inside the SEEN
  frame (the rig's overscan) and read the take's face.
- New recipes: index-reel-host, index-reel-page, ranking-tier-list,
  reaction-split, clone-dialogue, green-screen-explainer,
  voiceover-broll-story, yap-one-take. Composed, not measured from one film
  (the source says so); the index reels follow Marc's two references.
- Not yet: a reaction source's own sound, a Studio setting picker, a
  screen-share recipe with a face bubble over the recording.

## 2026-10-07 — A take's pace (1.15x, pitch kept)

Marc on the churn film: "it seems like I'm not talking fast enough." The
HeyGen recasts speak with almost no pauses, so trims bought 2.3 s of 56; the
pace had to change. `take.speed` (0.75-1.5) is BAKED into the edited copies
with the cuts (core/take-clock.ts): `bakes(take)` = cuts or a pace,
`editKey` = the cut key plus the pace, the copies' clock is
`playClock` = cut clock / speed. `bakeCut` adds `setpts=PTS/speed` and
`atempo=speed` after the concat (picture and voice together, pitch kept).
Trims and cuts take seconds of what PLAYS (through the pace); the spine's
words, the lane's words and `keptSeconds` divide by the pace, so captions,
word-timed graphics and the scene's length follow. Edit `{op:"speed"}`
(`/api/take-edit`), MCP `take` action `speed` (no scene_index = every
scene), and a Pace row on Studio's take card (1x / 1.1x / 1.15x / 1.2x, All
scenes). Test: `test/take-speed.test.ts`.

---

## 2026-10-07 — Captions read the script, timed by the recording

Marc's churn film captions read what whisper HEARD from the HeyGen recasts:
"Turn doesn't happen on Renewable Day", "Sigma 5", "it's soft", "Why are one
flow into it?", "gatequotion.ai". The measured spine was whisper's words, so
the caption lane (rebuilt from the spine) and every anchor written against
the script ("Signal", "Churn") followed the mishearings.
`alignToScript` (word-anchors.ts), called by `spineForScene`: when a scene
has a script, the measured spine keeps the SCRIPT's words and takes the
recording's timing -- matched words (longest common subsequence on
normalized tokens) keep their times, a misheard run shares the span of what
was heard there, a dropped word shares its gap. A take that left the script
(under half its words heard) keeps what was said. Test:
`test/spine-script-align.test.ts`.

---

## 2026-10-06 — An actor's model sheet opens on the Cast page

Marc: "a way to show the model sheet for cast members that have them". The
sheet was kept (`cast/<id>-sheet.jpg`) but nothing served or showed it.
`GET /api/cast/{t}/{actor}/sheet`; on the Cast page an actor with a sheet has
a Model sheet button, and the portrait opens too: a full-size viewer with
Portrait / Model sheet, Open full size, Esc or a click outside to close.

---

## 2026-10-06 — The take page's done screen: Next scene, no Desktop Studio

Marc, recording on the phone: after attaching a scene the done screen offered
Back to Studio / Record again / Desktop Studio, so the next scene meant going
back to Studio, scrolling the board and picking it. Desktop Studio is gone
(it was also a second element with id studioLink). A **Next: Scene N ·
label** button opens the next scene with lines and no take yet (wrapping
round; `NEXT_SCENE_JS`) on the same page: the URL's scene changes and the
ready screen loads its lines. Hidden in Studio's dialog (it closes on
attach) and for a whole-film take; with nothing left, Back to Studio is the
primary button.

---

## 2026-10-06 — HeyGen presenters, one card per person

Marc: "is there a way to search by gender and ethnicity? I am looking for an
Indian woman." HeyGen exposes no ethnicity (a look has gender, a name, style
tags and a preview), so nothing to filter on. What made the search hopeless
was the listing: the looks endpoint returns one person's ~20 looks together
(Dante Office 1-15, Living Room 1-7...). The presenters tab now lists PEOPLE
-- `GET /v3/avatars?ownership=public` (`heygenPeoplePage`: completed groups,
gender filtered by paging on) -- with Everyone/Women/Men, and a person opens
onto their looks (`?public=1&group=<id>`); a look click adds the actor.
Route: `/api/heygen-avatars/{t}?people=1&gender=&page=`. A described-photo
search (an AI's guess at apparent background) was offered and parked.

---

## 2026-10-06 — A recast's framing: pull it back without paying the vendor again; gentler punch-ins on cast scenes

Marc: "when I recast it puts the camera so close ... I want to be further back
and I have the footage." Two causes. His twin `marc-at-his-desk` is a
LANDSCAPE HeyGen look: covering a 9:16 frame keeps the middle third of its
width (~1.8x in). And creator-cut's punch-ins added 1.22x on top, from 0.2 s.

- **The original is kept.** A vendor picture of another shape is copied beside
  the recast as `take.actor-x-heygen.original.mp4` (`actors[id].wide`). Until
  now it lived only in the recast's work dir, which is deleted when the recast
  finishes -- so the existing recasts on proj_3bd9cad6 have no original.
- **Framing per scene:** tight (cover, as before) / medium (the picture fills
  80% of the frame's height) / wide (65%), cut to the frame's width around the
  face, centred over a blurred, darkened cover of the same shot
  (`frameFilter`). `reframeRecast` refits made recasts from the original --
  ffmpeg only -- into `.medium.mp4` / `.wide.mp4` and points the clips there
  (a take owns every framing of its recast: `recastStem` in speaker-layer).
  A new recast keeps the take's last frame; a fresh one drops the other
  frames' stale fits. Studio: a Framing row on the take card. API: POST
  /api/recast {action:"frame", frame, scenes?}. MCP: cast action `frame`
  (framing), and `framing` on recast.
- **Gentler punch-ins:** the rule's person zoom is 1.1x on a scene a cast
  actor performs (`PUNCH_ON_CAST`): at build when the scene's plan names an
  actor, and when a recast lands or is reframed (`softenCastPunchIns`, which
  only touches the rule's own unanchored 1.22x zooms).

---

## 2026-10-06 — Studio's take lanes follow a landed recast; HeyGen presenters page and filter again

Marc recorded the churn film and the HeyGen recasts landed: the preview
reloaded, but the timeline kept the old picture and lost the words and wave.

- **Lanes:** Studio fetches the words (`/speaker-transcript`) and the wave
  (`/speaker-waveform`) once per film. The live-sync reload swapped the project
  and rebuilt the preview but kept both caches, so the lanes showed what was
  there before the takes. `liveSyncReload` now compares a speaker-lane key
  (each clip's file and trim, each take's trim and cuts) and drops both caches
  when it changes; the composite-ready pass fetches them again.
- **Take picture:** the lane and the board card stilled the raw recording. A
  scene playing a recast (or blur/cut copy) now wears that copy
  (`posterSourceFor`, core/take-poster.ts), cached by the playing file, and
  Studio's URL carries the file name so the browser's old still is skipped.
- **HeyGen presenters (Cast page):** "More" sent HeyGen's cursor as `?token=`,
  which is the login token's name; the Cast page signs in by cookie, so auth
  read the cursor as the login: "Invalid token". The cursor is `?page=` now.
  The Women/Men filter went with the old Cast dialog (#1105); it is back on the
  presenters tab (the server already paged on until it found some).

---

## 2026-10-06 — Studio painted a timed plate over the whole scene

Marc's churn film: in Studio the signal visuals (calendar, charts, card fan)
never showed -- a blank pale frame with the caption -- while the thumbnails
had them. The plates (gradient-background, z 30, under the proof at z 34+)
are backdrops, and the Studio composite's camera rig PARKS backdrops outside
itself. The rig is a stacking context at z 2, so the parked plate was weighed
against 2, not against the components, and painted over every one of them.
The render was right (there the plate sits inside `.mp-camera`, which the rig
adopts whole), and `get target:'motion'` said visible (it checks opacity and
box, not what is on top).

Fix (`cameraMovesScript`, scene-assembler.ts): a backdrop with z above the
rig's 2 rides the rig, like the travel-safe surfaces already did. Low
backdrops (z 0/1) stay parked as before. Test: `composite-plate-z.test.ts`
(fails without the fix). Checked on the live film's composite with the fix
patched in: every scene's visual paints.

---

## 2026-10-06 — A built person film keeps its timed plates, rings and placed notifications

The churn film (proj_3bd9cad6) was built from a hand-set board and lost
three things: every chart's backing plate (the takeover recipe drops any
`gradient-background` on the speaker's scenes -- meant for a full-scene
backdrop over the camera, it also took the timed plates behind the charts,
and wrote the loss back to the board), the health ring (the phone-reel rule
drops every `progress-bar` -- meant for a thin rail), and the reply
notification (rewritten into a bare floating pill). Now: a plate with an
enter time or word, or an exit, is kept; a ring/stars gauge or a cut-in
`progress-bar` is kept; a cut-in `notification-stack` is kept. The film's
built scenes were patched in place (no rebuild).

## 2026-10-06 — The real cause: a full disk

Marc ran the diagnostics on the droplet: `/` at 100% (73 MB free of 155
GB), `/tmp` holding 62 GB -- 2,752 `remotion-webpack-bundle-*` folders
(43 MB each, newest June 3) left by an old Remotion experiment on the box,
nothing this repo makes. Chromium keeps its shared memory in /tmp
(--disable-dev-shm-usage), so every render died at its first screenshot
("Unable to capture screenshot", GPU process killed) while RAM was fine.
Cleared (`find /tmp -maxdepth 1 -name 'remotion-*' -mmin +60 -exec rm -rf {} +`):
62% used. The 29 browsers /health counted were 120-day-old `node -e`
Playwright probes, harmless. Guards: renders and builds are refused below
2 GB free on /tmp or the data dir, in plain words (`diskTooFull`); /health
reports `disk` and `browser_owners`.

## 2026-10-06 — Deploys that don't kill renders; a box you can see

Marc's re-render started at 01:51 while the speaker-slot deploy was
building; the reload at ~01:52 cut it off. The renders at 02:00 and 02:08
then died in screenshot capture -- Chromium's GPU process killed (exit 9),
"GPU process isn't usable" -- most likely the cut-off and failed renders'
browsers still holding memory. And every share link he made snapshotted the
last SUCCESSFUL render (01:11, before the fix), so the old glitch kept
showing. (`core/server-health.ts`)
- **Deploy lock**: /api/deploy writes `_system/deploy.lock`; while it stands
  `queueJob` refuses renders and builds ("The server is updating ...
  nothing was started"; a take still passes). `deploy.sh` removes it on
  exit, and before the pm2 reload waits up to 20 min for /health's `busy` to
  reach 0 (skipped when forced).
- **Workers die with their server**: scene and capture workers exit on IPC
  `disconnect`, taking their browser with them. The channel is then
  unref'd: a 'disconnect' listener refs it, and a FINISHED worker never
  exited (its parent waits for exit) -- the first cut hung every render in
  the suite. Verified both ways: a finished worker exits 0; a busy one
  exits when its server is SIGKILLed.
- **Startup sweep**: render workers and Playwright browsers reparented to
  init (ppid 1) -- a killed server's leftovers -- are stopped at start.
- **/health** now reports `busy`, `deploying`, `memory_mb` (total, free,
  server rss), `load_1m`, `browsers`, `render_workers`.

## 2026-10-06 — The speaker base: each take in its slot

Marc rendered the replica: "start of scene 3 freezes for a second and then
the audio scrambles" (Studio was fine). The render glued the per-scene takes
end to end with the concat demuxer, but the film puts a rendered transition
between scenes (0.25 s whip-pan, 0.2 s glitch-cut): by scene 3 the voice ran
0.45 s ahead of the film, and Seedance takes whose sound and picture end at
different times jolted the joins. `buildSpeakerBase` now takes `slots`
(`speakerSlots`: each take from its scene's film start to the next take's, so
the transitions are inside the slots): every take is cut to exactly its slot
-- the picture holds its last frame, the sound pads with silence, one clock
(30 fps, 48 kHz stereo) -- and the slots are joined with the concat FILTER.
Verified with Seedance-like takes (24 fps, sound 0.2 s short / 0.3 s long)
on ffmpeg 7 and 4.2: every take's voice lands within a frame of its scene's
film start. A continuous track (no scene_index) keeps the old path.

## 2026-10-06 — Cutaways that move: an in-point, a prompt that asks for motion

Marc on the replica: "the couch shot by the time it gets started we switch
out of it, and the car one she is barely moving" -- the pace (a cut every
~0.75-1 s) against Seedance's slow first second, and a silent prompt that
said "no speech" (a seated actor told not to speak holds still). Three fixes:
- `data.clip_in` on a timed video component: where it starts in its source
  when it cuts in (Studio and the render both read it through start_at).
  `startActorClip` defaults it to 1 s when the clip has it to spare;
  MCP/API `clip_in` overrides.
- The silent prompt asks for movement the whole time, from the first frame;
  the clip's sound is stripped anyway, so "no speech" is gone.
- Remaking a cutaway keeps its word anchors and where they landed (a remake
  used to drop them and the cut fell back to `at`).

## 2026-10-06 — Cast cleanup: experiment leftovers out

Marc: "I want to make sure we don't have cruft ... no extra garbage." Four
leftovers removed:
1. `voice_track: "converted"` and its machinery (`revoiceScene`, `layVoice`,
   `bestLag`, `envelope`, `seedance_url`, `voice_offset`; MCP `revoice` and
   `voice_track`; the API's `revoice` action). The laid-over ElevenLabs file
   was "totally off from the lips" on Oct 4; every take since keeps
   Seedance's own sound, and now that is the only path.
2. `room_url`, the room reference before Locations (no film used it); a
   location's clean plate is the one room reference.
3. `actor_clip` (singular), the "last cutaway touched"; `actor_clips` is the
   one list.
4. The film-level `storyboard.cast_plan` fallback: plans live only on scenes.
   (`cast_plan` survives as an EDIT that writes every scene, never stored.)
Old films are upgraded on load (`migrateLegacyCast` in `migrateProject`): the
film plan moves onto the scenes (a scene's own fields win), a lone
`actor_clip` joins the list, the dead performance fields are dropped. Every
fallback that read the old shapes is gone, Studio's included.

## 2026-10-05 — A timed cutaway waits on its first frame (Studio)

Marc on the replica: "in a car, it's just a frozen still" -- couch and walk
moved. Studio's sync played every scene video from the scene's start, even a
TIMED clip whose cue was seconds away (start_at = -at, so its target was
negative): it ran unseen, re-seeked to 0 every 1.25 s, and once starved was
never seeked again -- a 4 s cutaway could run off its end before it landed
and show its last frame, frozen. A scene video with a negative target is now
parked: paused on frame 0, preloading, until its cue. The render was never
affected (the capture seeks every frame). Same day, data: the replica was
remade in Jessica's voice at 1.15x, wider; the place cutaways remade "already
there" and re-anchored a quarter second ahead of their words.

## 2026-10-05 — The voice's level in Studio; the voice sounds like where it is

After the room experiment was reverted (#1113; the lisp Marc heard was in the
original take -- the Abby voice -- not anything the experiment did), two small
changes. Studio: the speaker lane's icon opens a **Voice** card, one slider
for `speaker_track.volume` (the level the render already mixes the composite
at), heard while dragging, saved on release (`POST /api/speaker-level`).
Prompts: every speaking shot told Seedance "Dry close-mic'd voice, no room
echo" -- the studio sound laid over a room. Now the voice sounds like where
the shot is (a room, outdoors, a car), and like a mic when they hold one.
The recast (Higgsfield) prompt had the same line; it now says the same.

## 2026-10-05 — The music's level, set in Studio

Marc: "can you lower the background music? what is it set to now? ... i know
it is ducking too." The replica's bed sat at 0.18 with `ducked_volume` 0.35.
But ducking only listens to voiceover TRACKS (Studio's loop and the render's
`resolveDucking` alike), and a speaker film's voice is the speaker track -- so
on his film the bed never dipped; it played at 0.18 under the whole film.
Lowered it to 0.10 in place.

The music card now has the dials: **Music level** (every music clip's
`volume`) and, only where the bed really dips, **Under the voice**
(`audio.ducking.ducked_volume`, a share of the level). On a speaker film the
card says the bed plays at its level throughout instead of offering a dead
dial. Heard at once while dragging (the ducking loop now reads the dip every
tick), saved on release through `POST /api/music-level/{t}/{p}`;
`audio/music-level.ts` holds the read and the write.

## 2026-10-05 — Cutaways froze and filled the lane: the clip's own timing

Marc on the replica (proj_b1f4b7cd): scene 2's cutaways were "freezing and
jumping" in Studio, and the media lane drew every clip across the whole
scene. The video component times itself from `data.at` / `data.exit_at`
(a timed clip plays from its own first frame); actor clips set only the
component's enter/exit, so they ran on the scene's clock -- seeked past their
4 s and frozen -- and the lane read them as full-scene. `startActorClip` now
writes `data.at` / `data.exit_at`; the replica's five clips were patched in
place, their word anchors moved onto `at` / `exit_at`.

## 2026-10-05 — The voice picker

**Read speed** (same PR): `performance.voice_speed` (0.8-1.25, 1 = as voiced)
(superseded Oct 27: now the take's playback speed) speeds the scene's voice
with a tempo change (pitch kept) before anyone hears it -- for the shot-for-shot replica of Marc's reel, whose creator talks ~3
words a second. Kept on the scene; a heard read at another speed is not the
one sent; a new speed drops the draft. `hear_voice` / `perform_scene` take
`voice_speed`.

Marc: Bella "sounds like AI"; is there a better voice? (v4 is a model, not a
voice set: any voice reads with it.) The Generate panel's "Speaks as" row opens
a picker:
- **Your voices** (the ElevenLabs account's): ▶ their sample, **Hear this line**
  (this scene's line and delivery in that voice -- `hear_voice` / the voice
  action with `voice_id`, only heard, nothing kept), **Use for <actor>** (the
  actor's voice, every film).
- **Voice Library** (ElevenLabs' community voices, searchable by words, gender,
  use): ▶ free sample, **Add & use for <actor>** (adds it to the account --
  `/api/cast/{t}/voices` POST -- then sets it).
- A take records the voice it was made in (`made_with.voice_id`); when the
  actor's voice changes, those scenes read **stale: made in another voice**.
  A heard read only counts as ready for its own voice.

Confirmed live: a voice Marc added on elevenlabs.io (Abby) appeared on the
server's list -- the server uses his ElevenLabs account.

## 2026-10-05 — Replace this take, from the take popover

Clicking a take on the speaker lane opens its trim/cut popover; Marc wanted a
way from there to every way of making a new take, without six buttons in it.
One button, **Replace this take…**, opens the take dialog for that scene on
what made the current take (Generate for a performance, Recast for a recast,
else Record here). A scene whose take came with no need on the board still
opens it.

## 2026-10-05 — A removed custom graphic takes its critique with it

proj_d872a7e4's scenes 2-3 kept "6 unresolved" / "23 unresolved" badges after
their failed codegen graphics were removed by hand (they were then just Dana
and captions). `removeComponent` now drops `scene.quality` when the removed
component is a custom graphic (`scene_*`); removing a library component keeps
the report. The `update` tool takes `clear_quality: true` on a scene to
dismiss a report that no longer describes it (used once, on those two scenes).

## 2026-10-05 — Plans per scene only; no "make all"; the Generate panel simplified

Marc, on the live take dialog and the left nav:
- **No film-level plan.** "This might be performed by many things ... it does
  not make sense to have that data stored at the film level." Plans live only
  on `scenes[i].performer`; `update` storyboard `cast_plan` now writes onto
  every scene and keeps nothing on the film; a film still carrying a
  `cast_plan` has it copied onto its scenes at its next plan edit (until then
  it reads as each scene's default). Nothing about performers in the scene
  list ("you don't need to show this in the nav").
- **"Make all" deleted**, MCP and API (`perform_all`, `finals_all`,
  `core/perform-plan.ts`): each scene is made on purpose.
- **The Generate panel**: Who first, grouped (generated people / HeyGen looks /
  photos); With follows from who (a look: HeyGen; anyone else: Seedance), no
  choice to make; no first-frame row (drawn by itself; a new shot draws a new
  one); Make opens a **progress screen** (steps ticking, a percentage, elapsed,
  the vendor's word) and ends on the draft playing in place with Make the
  1080p final; "cutaways" are now "extra shots"; the six sources in one row
  without "Me / A cast member" labels.
- **The old Cast dialog's code is deleted** (it was unreachable after the
  button went).

## 2026-10-05 — Who performs a scene: chosen in its take and on the storyboard; Cast and Locations are tenant pages

Marc's first fully generated film (proj_d872a7e4) showed the Cast dialog was
three tools in one overloaded box, the take slot offered only "me" sources,
and a generic scratch voice sat under scenes the plan gives to Dana. Agreed
layout, built:

- **Cast and Locations are tenant pages** in the rail beside Team and Brand
  (`cast-page.ts`, `/cast`, `/locations`): add a generated person (portrait +
  sheet), a real person (consent) or a HeyGen look/presenter, set each actor's
  ElevenLabs voice; draw a location from a description or clean a photo.
  Uploads go into the tenant's `library` pseudo-project (the existing route).
- **The take dialog and the storyboard's need row offer every way to fill a
  take**: Me (record here / phone / across the room / upload) or A cast member
  (Recast my recording / Generate). One performer panel (`perfPanel`) serves
  both: who, engine, location (Seedance), shot, first frame (draw / redraw /
  start from the previous scene's last frame), voice + delivery with Hear,
  Make the draft (its cost) / the 1080p final, status, cutaways. Every choice
  is written into the scene's plan. The dialog opens on the source the plan says.
- **The Cast button and dialog are gone.** Under the scene list, the film's
  plan: "Performed by Dana · Generate · Seedance · Loft lounge", counts (ready /
  to make / stale), Change (who / how / with / where) and Make all / Finals with
  the cost first.
- **The voice**: "Hear the voice" is kept on the scene (`voice_preview`); a
  perform sends that very file when it still matches (actor, source, delivery,
  line) instead of a fresh render with its own intonation; the build voices
  every Generate scene in the actor's voice (`voicePlanScenes`) and points the
  scratch read at it; the take slot says "Dana · voice ready · make the take".
  Scenes planned as Me keep the build's scratch read for timing.

## 2026-10-05 — A build keeps who performs

Building proj_d872a7e4 (the Dana x Quotient reel) copied the writer's board
back over the film's and dropped `storyboard.cast_plan`. `keepCastFields`
(server.ts) now carries the cast plan and each scene's performer /
performance / cast / actor_clip(s) across the copy (by index, or by label when
the scene count changed); a value the build wrote itself wins.

## 2026-10-05 — B-roll montages: several clips per scene, shown for a beat

The reel Marc sent to replicate (a creator UGC ad, 28.7 s, 14 shots) cuts
every ~2 s: three vignettes of the presenter in a row (loft, car, park), each on
screen 0.6-2.5 s. Actor b-roll held one clip per scene and showed all of it,
and Seedance makes 4 s at least. Now `actor_clip` takes `show` (on screen, s)
apart from `seconds` (made; default show rounded up, min 4), keeps one clip per
start time (`storyboard.scenes[i].actor_clips`; a new clip at the same `at`
replaces that one), and takes `location` ("" = a one-off place the shot
describes; omitted = the scene's).

## 2026-10-04 — Studio: the cast plan as a decision tree (SPEC-cast-scenes.md, phase E)

Cast card, Scene by scene:
- **The film's plan**: Who (Me / an actor) -> How (Record / Recast my recording
  / Generate) -> Engine (only the ones that can do that) -> Where (a location,
  only for Seedance). A change makes nothing; scenes it no longer matches show
  stale.
- **Each scene**: the same row, each select leading with "Film's" (follow the
  film), the plan's one line beside it, and a state badge (ready / to make /
  stale, the reason on hover).
- **Perform the plan / Finals at 1080p**: the scene list and the cost first,
  then "Perform them" / "Make the finals" starts it; what waits (no recording,
  one recast at a time, a vendor not set up) is said.
- **The board's plan table** shows who performs each beat under its shot, with
  the state (GET /api/storyboard/{t}/{p}/plan adds `performer`,
  `performer_state` on person films with a plan or performances).

## 2026-10-04 — HeyGen generates a scene (SPEC-cast-scenes.md, phase D)

`startScenePerformance` now dispatches on the engine: `engine: "heygen"` (or a
scene whose plan says HeyGen; a HeyGen look defaults to it) has the look --
or, for an actor with no look, the portrait -- speak the scene's line. The
look is the setting: no frame, no location, no draft (HeyGen's one render is
the take). The voice is the actor's ElevenLabs voice (v4 delivery, or the
recording converted), else the look's own HeyGen voice; ours is laid under
HeyGen's picture. The job's work dir is keyed by the voice and direction, so a
restart collects the HeyGen job instead of paying twice. Attached as
`take-performed-<actor>-s<n>-final-heygen-*.mp4` with `performed_by.engine:
"heygen"`; `made_with` records it, so the plan's state reads ready. perform_all
includes HeyGen scenes (cost: HeyGen API credits). MCP perform_scene takes
`engine` and `motion`.

## 2026-10-04 — Perform the plan / finals all (SPEC-cast-scenes.md, phase C)

`core/perform-plan.ts`. `perform_all`: every scene whose take does not answer
its plan (todo / stale), made as the plan says -- Seedance drafts side by side,
a recast per actor+engine (one recast job per film at a time; the rest are
reported to run next), the recording put back where the plan is me (free).
HeyGen-generate per scene is reported as not built (phase D); scenes waiting
for a recording say so. `finals_all`: every ready draft with no newer final,
finished at 1080p from its draft id.

Both return the scene list and the COST first (Seedance 480p $0.134/s, 1080p
final ~$0.30/s, billed whole seconds, 4 s minimum, on the built scene's
length); `confirm: true` starts them. MCP `cast` perform_all / finals_all;
POST `/api/scene-performance/{t}/{p}` `{action:"perform_all"|"finals_all",
confirm?}`.

## 2026-10-04 — The cast plan on the storyboard (SPEC-cast-scenes.md, phase B)

**Follow-up (live check, proj_566ccd05):** a film with no plan read every
Dana scene as "Me · Record · stale". A scene with no plan anywhere (no
`cast_plan`, no `performer`) now infers it from what it plays -- its
performance (actor, engine, location: generated) or its recast -- marked
`inferred`, so films made before plans read as what they are.

`core/cast-plan.ts`. The film's default on `storyboard.cast_plan`, each scene's
own on `storyboard.scenes[i].performer`: `{actor (null = me), how: record |
recast | generate, engine, location}`, any field absent = the film's (a scene's
`location: null` = none even when the film has one). No `how` anywhere: a cast
member recasts the scene's recording when there is one, else generates.
Engines: recast higgsfield (Genjutsu, the default), kling, heygen, runway;
generate seedance (default), heygen; a HeyGen look defaults to HeyGen (its
look is its setting, so a location only resolves for Seedance).

- A plan edit makes NOTHING. Each scene's state is derived (cast
  action='scenes', the scene-performance GET): ready (its take answers the
  plan), todo (nothing made), stale (made for another plan: another actor,
  engine, or location -- `performance.made_with` records what a take was made
  with). Re-performing is always asked.
- Execution reads the plan: perform / start_frame / hear_voice / b-roll with
  no actor or location use the plan's; choosing one there writes it into the
  scene's plan (performing a scene = this actor, generated, Seedance), so the
  board says what the scene now is. A final finishing its draft keeps the
  draft's location.
- Edit: the `update` tool's storyboard `cast_plan` and `scenes[].performer`
  (checked against the cast and the locations), or POST
  `/api/scene-performance/{t}/{p}` `{action:"plan"}`.

## 2026-10-04 — Locations: a clean plate per set (SPEC-cast-scenes.md, phase A)

Marc asked what happens when Dana moves room or each scene is somewhere else,
then how it all reaches the storyboard and Studio. Agreed: two functions
(Recast, Generate), three choices (me / recast / generate), the plan on the
storyboard -- written up in `SPEC-cast-scenes.md`. Phase A ships the place.

- `core/locations.ts`: a tenant library (`<tenant>/locations/`, one jpg per
  location + `locations.json`). The image is a CLEAN PLATE, nobody in it, so it
  pins the room and not a pose. Made from a prompt (GPT Image), cleaned from a
  frame (GPT Image edit, the person removed), or an image kept as it is
  (`clean: false`). Drawing is async: listed as `drawing` until it lands.
- A scene's `performance.location`: its start frame is drawn with the plate as
  the last reference image ("the last reference image is the room they are
  in"), and every take sends the plate to Seedance as the room reference (the
  mechanism that held the room on scenes 6-7). A raw `room_url` still overrides;
  choosing a location clears it. A new location drops the picked frame unless
  it was drawn there, and the draft. B-roll on the scene uses it too. A removed
  location stops a perform before anything is spent.
- Surfaces: `/api/locations/{tenant}[/{id}[/image]]`; scene-performance
  `{action:"location"}` plus `location` on frame/perform; MCP `cast` actions
  `locations`, `add_location`, `remove_location`, `scene_location`; Studio
  Scene by scene gets a Locations block (add from a description or a frame of
  the film, remove) and a Location picker per scene.

## 2026-10-04 — Sign out, then sign in as someone else

Marc signed in on his phone (Claude's in-app browser) with the wrong Gmail;
Sign out "doesn't clear it" -- every way back in landed on the same account.
Sign-out did expire the session cookie; the next sign-in bounced through
Google with no `prompt`, and Google silently returned the account the
browser was signed into. The Google redirect now always asks
`prompt=select_account` (the account chooser, with "use another account"),
and /auth/logout expires `mp_session` with the attributes it was set with
(SameSite=Lax, Secure on https) plus `Clear-Site-Data: "cookies"`.

## 2026-10-04 — Scenes performed by cast actors; cast scene by scene; actor b-roll

Marc: "I want to make sure we are building the seedance pipeline ... take an
actor defined with a model sheet, generate a first frame, pass in a script
and generate a voice file, pass all that into seedance and generate a speaker
video ... Would also like the recast ... a scene where the actor walks and
talks to the camera ... and in the next a close up where it is a genjutsu of
me talking recast as the actor." Then: "Do them all."

**1. A scene performed with no recording** (`core/scene-performance.ts`,
`core/seedance.ts`). Per scene, on the storyboard scene's `performance`:
- *Frame*: GPT Image (`editImage`, OpenAI's edits endpoint, the house model
  with gpt-image-1 as fallback) draws the actor from the portrait and sheet
  in the shot, cut to the film's shape. Cheap; redrawn and picked.
- *Voice*: the scene's line in the actor's ElevenLabs voice (`script`), or
  the scene's recording converted to it (`take`: the delivery kept). MP3 at
  -14 LUFS, at most 29 s (one Seedance call).
- *Perform*: Seedance 2.5 on Atlas, reference images (frame, sheet) and
  reference audio, the shot in the prompt, the frame named as the first
  frame. `draft` (480p, Atlas's draft id kept) then `final`: the draft's
  shot at 1080p via draft-complete, or a 1080p render if the shot changed.
  The prediction id is kept so a restart collects instead of paying again.
- *Attach*: as that scene's take (`attachTakeToScene`, capture "generated",
  no studio grade), marked `take.performed_by`, Seedance's own sound kept.

**2. Cast scene by scene.** `storyboard.scenes[i].cast`: an actor id (their
recast plays), null (the recording), absent (the film's `speaker_cast`).
`sceneCastOf` / `syncSpeakerClips` read it. `startRecast(..., {scenes})`
recasts only those scenes' recordings and casts those scenes; a recast
never redraws a `performed_by` take. `setSceneCast`; clearing the whole
film clears scene casts too.

**3. Studio**: the Cast panel's third tab, *Scene by scene*: per scene, My
recording / Recast as <actor> (the vendor picked above; Higgsfield first) /
<actor> performs it (shot box, voice source, Draw frame, frame picker, Make
draft, Make final, Seedance status) and b-roll of the actor.

**4. Actor b-roll** (`startActorClip`): a frame for the shot, a silent 720p
Seedance shot, laid over the scene as a video component from `at` for its
length (one per scene, a new one replaces it).

MCP: `cast` actions `scenes`, `start_frame`, `pick_frame`, `perform_scene`,
`scene_cast`, `actor_clip`; `recast`/`clear` take `scenes`. HTTP:
`/api/scene-performance/{t}/{p}[/{scene}]`; `/api/recast` takes `scenes`.

First live run (proj_566ccd05, a copy): scene 1 as Dana -- frame in ~16 s,
a 9 s draft in ~1.5 min (draft id returned), attached and re-timed; the
other scenes kept the film's cast. Then Marc: "make the fix so we can define
any prompt for any scene". The frame prompt no longer forces "head and
shoulders" (it pulled a couch shot into a close-up), and each scene can
carry `frame_prompt` / `video_prompt` written in full (MCP, API, Studio's
Prompts boxes prefilled with the defaults from the shot; "" back to the
default). A video prompt that names @Image1 itself is sent as written; a new
one means the draft is not finished from the old.

Linking scenes (Marc: "review the linking of scenes visually ... first and
last frame"): Seedance's first+last-frame mode cannot take reference audio,
so a speaking scene cannot pin its last frame. Instead a scene can START from
another scene's last frame (`continueSceneFrom`, MCP `continue_from`, Studio
"Start from scene N's last frame"): the frame it ends on as it plays (its
clip's file at its trim), cut by ffmpeg in the film's shape -- free and
instant, whatever plays there. Bridge clips (first+last frame, silent) for a
change of place were left for when a film needs one: a hard cut works.

One voice in every scene. Three couch scenes, all from Marc's recording
converted to Bella, came back at 200, 186 and then 160 Hz -- Marc: "almost
like a man's voice". Seedance re-renders the voice it is given; it drifts.
Now the exact voice file is laid over the video (`voice_track:
"converted"`, the default): the two reads' envelopes cross-correlated within
+-0.6 s, the file shifted to Seedance's timing (the lips), padded to the
video's length (an explicit length: apad with -shortest hung under a copied
video). The voice file and the raw Seedance video are kept as assets
(`voice_url`, `seedance_url`); a final reuses the draft's voice file (a new
conversion differs, so a "take" draft could never be finished, and the laid
file would drift off the lips). `revoiceScene` (MCP `revoice`, Studio's
Sound select) changes the sound of a made scene without making it again.

**Correction, same day.** Laid over the videos, the exact files were
"totally off from the lips" (Marc): Seedance re-performs the line, it does
not keep the reference's timing word for word, so no single shift lines a
file up. And the revoice showed the drift was never Seedance's: scene 3's
converted file itself sat at 160 Hz (Marc spoke the line lower;
speech-to-speech keeps the speaker's pitch), and Seedance copied it
faithfully. So: Seedance's own read is the default sound again
(`voice_track: "seedance"`; "converted" stays, labelled as drifting), and the
converted delivery is PITCH-MATCHED before Seedance hears it: the actor's
natural pitch measured once from a sample read in its voice
(`actor.voice_pitch`), the conversion shifted to it when more than 3% off
(asetrate + atempo: pitch moved, timing kept), `performance.voice_pitch`
recording measured, target and whether it moved.

**Correction, again.** Shifting the converted file (asetrate) moved its
formants with the pitch -- Marc: "it sounds like a chimpmunk now. does not
sound like her at all" -- and Seedance copied that too. The pitch is now
raised in the RECORDING and converted again: convert, measure, raise the
take by target/measured, convert once more; ElevenLabs rebuilds the voice in
the actor's own timbre at the new pitch. One extra conversion per scene.
`voice_pitch.result` is where the second pass landed.

**Rolled back.** The two-pass conversion garbled the words (scene 1's
transcript: "isn't on your counter. It's reading for a signal" for
"calendar" / "waiting") -- Marc: "this is going very bad". Both pitch
experiments failed (the shifted file: a chipmunk; the raised recording:
mangled speech), so the pitch step is gone entirely (no measuring, no
actor.voice_pitch): the plain conversion, Seedance's own sound. Scene 3 was
low because the line was spoken low: re-record it. Scenes 1-3 were put back
to their earlier takes with `restoreSceneTake` (API `{action:"restore",
url, draft_id?}`: an earlier take-performed file of the scene re-attached,
no generation). A final with a draft id now always finishes the draft
(draft-complete inherits frame, prompt, voice and seed): no voice is made
for it.

Scene 3 re-recorded in Marc's usual voice came out at 203 Hz (scenes 1-2:
200, 186). Then Marc: "check the pitch on the recording before you create
the Dana scene". The PITCH CHECK -- a measurement only, nothing touches the
voice: after the conversion and before Seedance is paid, the voice's median
pitch (`voicePitch`, also the recording's) against the actor's other scenes
in this film (`filmVoicePitch`: each performed scene measured once from its
take, kept as `voice_hz`). More than 10% off stops the scene with the
numbers (`performance.pitch_check`, "Nothing was sent to Seedance"); Studio
offers "Make it anyway", the MCP `force`.

Delivery (Marc: can we "control the pauses ... the inflection ... the
emphasis ... the pronunciation" in ElevenLabs text?). ElevenLabs' newest
model is v4 (`eleven_v4`, recommended over v3): tags in brackets
([excited], [whispers], [sighs], [laughs], [sarcastic]), no SSML <break>
(ellipses and dashes instead), CAPITALS for emphasis, /IPA/ for
pronunciation. A scene's script voice now reads with v4 (`SCRIPT_VOICE_MODEL`,
MP_TTS_MODEL overrides) from `performance.delivery` -- the line with those
marks, kept apart from the script so they never reach captions or another
voice; "(pause)" lines become "..." when there is none. `previewSceneVoice`
(MCP `hear_voice`, API `{action:"voice"}`, Studio "Hear the voice") makes
the voice alone for cents before any Seedance.

The room reference. All seven scenes as v4-voiced Dana drafts, each from the
one before's last frame: Marc -- the voice and inflection "sound great", but
"the apartment and the couch is changing slightly", worst in the back
scenes. Chained start frames carry each scene's small redraw into the next.
`performance.room_url` (MCP/API `room_url`, Studio "Room reference"): an
image of the set -- usually the first scene's drawn frame -- sent as the LAST
reference image and named in the prompt ("@ImageN is the room: keep this
exact room, furniture, plants, windows and light throughout").

Also: `saveProject` is now atomic (temp file, then rename). The new suite's
polls read a half-written project.json as "Project not found"; Studio's
polls during any long job could too.

## 2026-10-04 — Cast members from a model sheet; Genjutsu reads the sheet

Marc's verdict on the one-to-one test: Kling tracks his expressions "pretty
accurately" and Genjutsu was "probably the better one of the two". Items 1-3
of the cast pipeline:
1. **A cast member is a generated person.** `CastActor.fictional` (instead
   of `consent`: nobody's likeness, the adder says so; no on-screen label,
   Marc: not required) and `CastActor.sheet` (the model sheet, saved at full
   detail as `cast/<id>-sheet.jpg`; the portrait is the start frame drawn
   from it). `add_actor` takes `fictional` and `sheet`; Studio's photo tab
   offers "A generated person" and an optional character sheet; the card
   says "generated".
2. **Genjutsu gets both images**: the start frame, then the sheet, with
   `GENJUTSU_SHEET_PROMPT` naming the second as the same person's sheet. A
   Genjutsu recast made before the actor had a sheet is made again. Only the
   start frame was in the run Marc liked; the actor test's `sheet` option
   runs the two-image version on the same clip to check it before a film.
3. **The voice is set later**: `updateActor` / `cast update_actor` /
   `PATCH /api/cast/{t}/{id}` (name, voice_id, sheet). Talia is a
   Higgsfield preset and Higgsfield's API has no voice tools, so Dana's
   voice is an ElevenLabs library voice Marc adds to his account (his pick).

## 2026-10-04 — Actor test: Seedance 2.5 through Atlas Cloud (`atlas-seedance25`)

The API run with Marc's exact inputs still drifted. That points at the route,
not our prep. ByteDance's own API forbids a start frame alongside omni
references ("mutually exclusive scenarios"), so no reseller offers both. The
documented workaround is to name the first frame in the prompt. What Marc's
app run had that Higgsfield's public API lacks is `draft`. BytePlus (the
first-party API) takes no online payment from US accounts, so the test goes
through Atlas Cloud: `bytedance/seedance-2.5/reference-to-video` with
reference_images / reference_videos / reference_audios, `draft: true` (480p
preview), ratio, generate_audio. The prompt is prefixed with "@Image1 is the
first frame ... @Video1 ... @Audio1". Key: `ATLASCLOUD_API_KEY` in
`/etc/media-producer/env`. `hf_urls` works for both providers.

The Atlas run with those exact inputs played Marc's own voice under hers:
the reference video still carried his audio, and Atlas passes a video's
soundtrack to the model (Higgsfield's app evidently mutes it; its output
pitch was 188 Hz against his 113). `hf_urls.mute_video` makes a silent copy
of the URL'd video on the server and sends that.

**Correction, same day.** The "your voice under hers" Marc heard was ours.
`finishTest` laid the converted voice, or with none the source clip's
audio (a different take: scene 1 of proj_c99e52c3), over every provider's
result except fal's Seedance, so both 2.5 routes lost the voice they
lip-synced. They now keep their own audio, like fal's Seedance. The raw
outputs (`<provider>-raw.mp4`) had the real audio all along.

**Does the take's motion reach her?** With the sound fixed, Marc couldn't
tell whether his mannerisms showed up at all. Two tools for that:
`hf_urls.no_video` runs the same call with no reference video (the A/B),
and compare.mp4 now puts the clip she actually copied on the left (the
hf_urls video, kept as `ref.mp4`; before, it was the scene's take, a
different recording), then `compare_with` panels from earlier tests, then
this test's results, with her own voice as the sound.

Verdict on Seedance's reference video (Marc): "similar-ish", not tracking
-- the body turn and the mic come through, no moment-to-moment match of
expression; with and without the video both look good. It is guidance, not
motion transfer. For one-to-one, the motion-transfer models (Kling 3.0
Motion Control, Genjutsu) on the same 10 s clip, with `audio_asset` laying
the converted voice made on that same cut (same words and timing, so it fits
lips that came from Marc).

## 2026-10-04 — hf-seedance25: one voice, headroom, the app run's fields

The first API run lost lip sync partway. Marc's app run (job 040426e3)
differed in four ways. The take we sent still carried his own voice next to
the converted one; it now goes as `motion.mp4` with the audio stripped. The
duration had no headroom (9 s for 8.7 s); a voice track now gets ceil + 1
(10 s, as his). The voice goes as MP3 (`voice-ref.mp3`) and
`bitrate_mode: "standard"`, as his. Two of his fields the public endpoint
cannot express: the `start_image` role (the headshot as frame one, not a
reference) and `draft`.

The second run looked the same as the first, so `hf_urls` on the actor
test sends given public URLs exactly as they are (video, audio, images,
duration) with nothing made on our side: Marc's app run's own inputs
through the public API, so the only difference left is the route.

## 2026-10-04 — Actor test: Seedance 2.5 through Higgsfield's API (the AI cast pipeline gate)

Marc's AI cast pipeline brief (a fictional cast member from a model sheet,
voiced by ElevenLabs, performing his studio take through Seedance 2.5) was
proven through the Higgsfield MCP on Oct 3. Higgsfield's API serves
`bytedance/seedance-2.5/reference-to-video` (image_urls <=30, video_urls
<=10, audio_urls <=10; public URLs; asset:// rejected); Soul ID trains via
`POST /v1/custom-references` for Soul image endpoints only; no draft/
finalize field in the API schema. The open question is whether the API
passes a real person's take as the motion reference (fal refused faces).
- Actor-test provider `hf-seedance25` (`runHiggsfieldSeedance25`): the
  reference image at full detail (`sheet.jpg`, up to 2048 wide), the take as
  the video reference, and -- when the test converts the voice -- the voice
  as a -14 LUFS WAV audio reference with `generate_audio` on and the brief's
  performance-transfer prompt (`HF_PERFORMANCE_PROMPT`); 480p by default;
  the request saved the moment Higgsfield takes it; a refusal reported word
  for word.
- Actor test `video_asset` (a tenant file as the performance instead of a
  speaker take) and `max_seconds` (cap the source).
- Not built: the automatic "AI-generated presenter" label (Marc: not
  required).
Test: `test/hf-seedance25.test.ts`.

## 2026-10-03 — Cast: HeyGen presenters by gender actually finds women

"There is no women that come up" (Cast -> + Add actor -> HeyGen presenters
-> Women). HeyGen lists a person's ~20 looks together and has no gender
filter; the filter ran on one page of 50, and the first three pages of
stock presenters are all men (measured: 25 people, ~600 looks, 402 male,
198 female; the first woman is on page 4). `heygenLookPage` with a gender
now pages on (up to 12 pages) until it has 24 matches or runs out, and
returns the token where it stopped, so "More" continues from there.
Test: `test/heygen-looks-gender.test.ts`.

## 2026-10-03 — The film list sorts by date created

"Can you add a sorted by created date to the film list." Films store
created_at, but about half the tenant (older films) never wrote one.
- Library cards carry `created` (always present): the stored created_at,
  else the project folder's birth time, else its first take, else its last
  change -- the earliest of those -- flagged `created_guess`.
- Sort "Date created" (`sort=created`); "Newest" is renamed "Last edited"
  (it always sorted by last change). Sorted by created, each card says
  "made <date>" (with ~ when estimated).
Test: `test/library-created.test.ts`.

## 2026-10-03 — A recast's status: every take, what the vendor says, time left

"Recasting is such a big job... it's hard to tell where it is and when it's
going to be done." Studio showed one line built from the first take only.
- `core/vendor-status.ts`: every polling loop (fal's queue -- Kling, Wan,
  Seedance --, HeyGen v1/v3, Runway, Higgsfield) reports each reply
  (`reportVendor`: status word, queue place, progress, job id, message);
  whoever started the work listens for one take (`withVendorStatus`,
  AsyncLocalStorage) -- no callback threaded through every vendor call.
- The recast keeps, per take: its length, started/stage/finished times and
  the vendor's last reply; the status carries the vendor's pace.
  `recastProgress`: done / total / failed and a time left (the slowest
  unfinished take's expected time less what it ran). GET /api/recast and
  /api/take-status hand it to Studio.
- Studio's Cast panel lists every take (scene, length, stage or the vendor's
  word -- queued #n, working 42%, finished --, job id, error, time run) under
  "N of M done, m:ss, ~n min left"; the header pill keeps the count with the
  panel closed. The Direction box spans the panel (it was a third wide).
- After Marc's first real recast the speaker lane showed no words and no
  wave. Words: the lane transcribed each clip's OWN file, so a recast's seven
  new files were transcribed from scratch (13 s+, much longer cold) -- every
  copy of a take (blur, recast, cut) now reads the raw take's words through
  its cuts; and wordsForTake's silence pass (an ffmpeg run per take on every
  load, ~7 s a film) is cached beside the transcript. Wave: the canvas was
  given 'var(--blue-300)', which a canvas cannot read -> black, at 28% over
  dark take thumbnails; the colour is resolved, and over camera takes the
  bars are light and nearly opaque.
Tests: `test/recast-status.test.ts`.

## 2026-10-03 — A recast crops around the face

"I am not exactly centered in the frame" (proj_c99e52c3, recast as "Marc at
his desk"). The takes are 1080x1920; the look is a LANDSCAPE digital twin.
The recast asked HeyGen for 9:16 with fit cover, and HeyGen filled the
portrait frame by cropping the look's middle, wherever the person sat.
- HeyGen is asked for the look's own shape when its orientation differs from
  the take's (`lookAspect`, performers/heygen.ts).
- The recast's fit crops a picture of another shape around the detected
  face (`faceCrop`/`placeCrop`, recast.ts): centred across, eyes ~two fifths
  down; no face found or same shape -> the centre crop as before.
  `detectFace` takes the picture's own shape (a landscape face squashed into
  270x480 was no face to the cascade).
- `actors[id].framing` (2): an older HeyGen recast is made again, not reused.
Tests: `test/recast-face-crop.test.ts`.

## 2026-10-03 — Revise edits a component's box; the lower third has a size

Marc clicked the lower third in Studio and asked Revise to make it 50%
larger; it answered that it could not. A library component's Revise edited
its DATA only, and the lower third has no size field -- its type is sized in
frame units (2.2vw: ~24 px on a 1080-wide 9:16 frame), so even its box would
not have grown it. Marc: "I would expect the revise to be able to change x,
y, h and w."
- Revise of a library component now edits its BOX as well: the reviser sees
  the frame size and the current box, and returns `_box` ({x, y, width,
  height}, the box's own units) beside the data (`sanitizeBox`); "bigger",
  "move it up", "full width" land on `component.position`.
- The lower third places itself in the whole frame (its box is the stage --
  SELF_PLACING_TYPES), so its size is `data.scale` (0.5-3, default 1), grown
  from its anchored corner with the wrap width matched. The reviser prefers a
  data field that says it sets the size over the box.
- The lower third keeps a margin inside its box (6% from the side, 8% from
  the bottom: clear of phone corners and platform buttons), so x: 0 did not
  put it on the edge. `data.margin` (%, 0 = flush) sets it.
- Open: ~30 library components size in frame units; those that follow a box
  should size from it, self-placing ones need a size field like this one.
- Studio's Inspect shows every component's box as x / y / w / h in % of
  the frame (stored px converted), saved through the component PATCH on
  Enter/blur. Before, only the speaker had placement controls in Studio;
  the box was editable only through the agent's tools.
  A box change redraws the preview in place (`refreshCompositeInPlace`, the
  path a data edit uses) so the component stays selected -- the first cut
  restarted the preview and dropped to "Select a component".
- The recast suite's flake was real: a recast said done BEFORE deleting its
  work dirs, so a recast started the moment it read done could lose its
  pieces to the first one's cleanup. The cleanup now runs first.
Tests: `test/revise-box.test.ts`, `test/recast.test.ts`.

## 2026-10-02 — Trim and cut a camera take (speaker_track), the screencast way

Marc reshot seven per-scene takes and wanted 0.3 s off the start of one:
Studio could cut a screencast's narration (`project.speaker`, its EDL) but a
camera take had only its window. Two speaker structures, each with half of
what the other lacks; this is step 1 of converging on `speaker_track` (step 2:
move the screencast narrator onto it and delete `speaker` -- its own PR, the
three timelapse mapper twins of SPEC-timelapse are the risk).
- A take carries the speaker lane's cut list: `take.cuts` ({src_start,
  src_end}, original-recording seconds) beside its window
  (trim_start/trim_end). `core/take-clock.ts` is the pure clock (cut clock <->
  recording, kept seconds, words through cuts); `core/take-edits.ts` the edits
  (trim / cut / restore, `editSceneTake`) and the bake.
- The cut is BAKED, like the narrator's derived audio: every file of the take
  (raw, blur, alpha webm, each recast) gets a copy without the cut spans
  (`take.cut_files`, `<name>.cut-<key>.<ext>`, 10 ms audio fades at seams).
  One clock for all of them, so a cut holds for whoever performs.
  syncSpeakerClips points the clip at the copy and maps the window onto the
  cut clock; render, Studio playback, the alpha layer and the lane read a
  clip exactly as before. A trim alone makes no copy.
- The scene re-times to what is left: `takeDuration`/`windowWords` read the
  raw take's words through the cuts, so word anchors, captions and sound
  cues re-resolve. (Unanchored absolute times stay where they were.)
- A re-grade, a new matte copy or a recast re-cuts (`recutProjectTakes`,
  baked on a snapshot, landed on a fresh load).
- Studio: drag a take's edge on the speaker lane to trim it; click a take for
  its card (±0.1 s nudges, mark-in/mark-out cut at the playhead, each cut with
  Restore); cuts show as red seams; shift-click two words of one scene to cut
  them. API `POST /api/take-edit/{t}/{p}`; MCP `edit_speaker` with
  scene_index (trim / cut / restore / list).
- Not yet: a punch-in to hide a jump cut; split markers on a take.
- Marc's first pass in Studio (fixed the same day): the speaker lane drew
  at the top until the transcript landed (the layout only counted
  `project.speaker` or a transcript -- camera takes now count from the first
  paint); the takes covered the words and waveform (raised above the
  scrubber -- now only the edges and seams rise); a 0.1-0.2 s trim seemed not
  to happen (the play-through guard skips seeks under 0.12 s and a rolling
  speaker is never corrected under 2 s, and the next take's standby stayed
  parked at its old start -- an edit now re-seeks exactly and re-parks it).
- Then: "clicking a scene in the left list doesn't work anymore". It moved
  the playhead but never synced the media (a scrub does), so on a speaker
  film scene 1's take stayed on screen. selectScene now syncs like a scrub,
  and a PAUSED speaker always shows the exact frame (the drift tiers only
  hard-sync past 0.5 s); a file still loading seeks on loadedmetadata --
  holding its own element (the loop's `var el` had moved on by then).
Tests: `test/take-edits.test.ts` (real files: raw, blur and alpha copies).

## 2026-10-02 — The recast's Direction is a real box, with the default in it

The Direction field was a one-line input with grey example text that was never
sent: an empty recast got HeyGen's own movement, not the calm presenter the
generated take used, and a pasted direction was hard to see or edit. Marc: make
it a text box with the default already in it.
- Studio's Cast card: Direction is a textarea holding `DEFAULT_MOTION`
  (core/generated-take.ts), sent as written for a recast and a generated take;
  cleared, HeyGen chooses.
- A recast with a different direction is a new performance: the take's
  `actors[id].motion` is kept and compared, so it is made again instead of
  reused.
Tests: `test/cast-direction.test.ts`, `test/recast.test.ts`.

## 2026-10-02 — Free-form tags on films

About 200 films in one tenant, and the search only knew what a film says. Marc
asked for tags to narrow the Films list: free-form, his words.
- `project.tags` (lowercase, `#` stripped, deduped, 40 chars, 20 per film:
  `normalizeTags` in core/library.ts). Tagging does not bump `updated_at`, so
  a film does not jump to the top of "recent".
- Library: `?tag=` (repeatable, all-of) narrows the shelf; a search matches a
  tag like a title; `tag_counts` (most used first) feeds the filter row and
  the autocomplete.
- API: `PATCH /api/projects/{t}/{p}` takes `{tags}`; the bulk route takes
  `tag` / `untag`. MCP: `update` takes `tags` / `add_tags` / `remove_tags`
  (project level), `list` takes `tag`.
- Films page: chips on each card (click to filter, x to remove), "+ tag" with
  autocomplete, a tag filter row with counts, Tag…/Untag… in the bulk bar.
- Studio: the same chips after the film's name in the header ("+ tag" with
  autocomplete, x removes, a chip opens Films filtered to it). Marc expected
  tags on the film itself, not only on its card.
Test: `test/library-tags.test.ts`.

## 2026-10-01 — A scene set by hand is left alone; merged anchors drop dead paths

Building the creator-ad test (proj_b7fa998e), the build undid three board
edits: a cleared screen need came back with a slate over the chosen agent
mock (holdMadeToRecipe: the recipe beat is "made: recording"), a stock clip
was stacked over the chosen Veo b-roll (the writer's broll_query folded into a
stock need), and a pill timed at 0.2 s moved to the emphasis word (the
creator-cut sticker rule reads <0.5 s as a writer slip). The same recipe rule
is the likely source of "screen recording needed" on nearly every scene of the
email film. Marc: "yes on bug and override."
- A board scene whose components or needs are set directly through the update
  tool is marked `hand_set` (carried through the board save). The build skips
  it in every rewriting pass: the recipe passes (motion, needs, shot, made,
  ground, logo band), the empty-surface clean-up, the creator-cut defaults
  (mock windows, ends-on-the-person, the sticker rule, the caption cast), the
  sticker/cut fix, and the writer's broll_query (person films and stock
  fetch). Its own needs (a screen still asked for, stock it named) still slate
  and fetch.
- The update tool merges a component's anchors (one can be re-aimed without
  restating the rest); anchors whose data path is gone -- a script replaced by
  a shorter one -- now drop (`pruneDeadAnchors`, core/word-anchors.ts).
Test: `test/hand-set-scenes.test.ts`.

## 2026-10-01 — The job sounds are matched to the reel, not picked by eye

Marc: "the FAHH sounds nothing like the one in the sound video." It didn't:
the reel's FAHHH is a lo-fi, band-limited, strained ~1.1 s shout; ours was a
bright, clean 0.9 s one, chosen from a spectrogram by eye. Now every job
sound is MATCHED to the reel's own sound: five candidates per job (ElevenLabs
takes with prompts written from the measurements, plus the CC0 options)
scored on spectral shape, envelope and length against the reel's window for
that sound (the reel lays a 2.67 kHz tone under every card -- left out), the
best-shaped EQ-matched toward the reel and time-stretched to its length.
Distance to the reel (lower is closer), before -> after: FAHHH 9.0 -> 3.6,
camera flash 24.4 -> 5.7, riser 17.0 -> 5.4, right 18.1 -> 10.5, wrong
18.5 -> 8.5, boom 17.0 -> 9.9, bass impact 24.6 -> 7.0. Nothing is lifted
from the reel. The method and sources are in src/sounds/sfx/CREDITS.md.

## 2026-10-01 — A riser told not to land stays that way

The tension job lands by default (its `at` is where it ends). A cue set
`lands: false` (a riser placed to carry across a cut) lost the flag on the
first clean and came back landing on the next -- the build re-normalizes the
board -- so it ended inside its own scene. normalizeSoundCues now keeps an
explicit false. Test: `test/sound-jobs.test.ts`.

## 2026-10-01 — FAHHH and the boom are ElevenLabs takes

The two sounds with no free copy now come from ElevenLabs sound effects
(three takes each; the house keeps the one with the cleanest "F" onset and
the punchiest boom, picked from their spectra -- the other takes stay on the
generated shelf in Studio's picker). attention.wav and boom.wav replace the
synthesized shout and the "Drama Boom 02" stand-in; the synth code for the
shout is gone. Servers already holding the old files pick these up through
the found-file refresh.

## 2026-10-01 — Generated sound effects (ElevenLabs); the film's palette is settable

Marc: "What about eleven labs" -- for the sounds with no free copy (the
FAHHH meme, the Vine boom). ElevenLabs' sound-effects model makes a sound
from a sentence, and the key is already on the server.
- `generateSfx` (audio/sfx-generate.ts): POST /v1/sound-generation, kept
  as a 48 kHz mono WAV peak-matched to the house set in
  `_system/sfx/generated`, listed on a GENERATED shelf (`gen-<name>-<hash>`)
  beside house and Freesound; cues, tracks and palettes name it like any
  sound. MCP: `audio` action `generate_sfx` {prompt, seconds?, name?}.
  Studio's picker lists the shelf; `/assets/_system/sfx/generated/*.wav`
  serves its previews.
- `update` takes `sfx_palette` {job: sound}: merged into the film's palette,
  every role cue re-pointed at once and its file fetched.
- A found house file is re-copied whenever the repo's copy changes, so a
  better take promoted into src/sounds/sfx reaches servers that already
  minted the old one.
Test: `test/sfx-generate.test.ts`.

## 2026-10-01 — Sound jobs: six sounds, one palette, the same sound for the same job

Marc sent the viewcci reel ("make sure we have these sound effects and
that they are being used based on these rules"): FAHHH to get attention,
camera flash to make transitions smooth, a metallic riser to build
tension, right and wrong to make it engaging, vine boom for comedy, bass
impact to build hype before the payoff -- and "pick two or three and use
them the same way every time." The library had loose stand-ins at best
and the writer one line of examples; nothing tied a sound to a job or
asked for consistency.
- THE SOUNDS (audio/foley.ts): "find free first, synthesize only what you
  can't find." Six are CC0 recordings from Freesound kept in the repo
  (src/sounds/sfx, credits in CREDITS.md; `found` on the spec, copied into
  the library instead of synthesized; build copies src/sounds): camera-flash,
  riser-metal, right, wrong, boom, bass-impact. FAHHH has no free copy
  (it is someone's meme recording), so `attention` is synthesized: a
  breathy "f" into a falling, soft-clipped "aaah".
- THE JOBS (core/scene-sfx.ts): a cue may carry `role` (attention,
  transition, tension, payoff, right, wrong, comedy) instead of a sound;
  the film's palette (`project.sfx_palette` over DEFAULT_SFX_PALETTE)
  picks the one sound that job plays, film-wide. `lands` makes `at` the
  END of the sound (a riser builds into its moment; default for
  tension) -- honoured by the render (`cueStart`) and Studio's playback.
- THE RULES: the storyboard writer's sfx field and the update tool now
  carry the jobs and the two-or-three rule; Studio's cue editor keeps a
  cue's job and landing when it saves.
Tests: `test/sound-jobs.test.ts`.

## 2026-10-01 — The voice has a level; Studio's slider reaches it

Marc on the email-signals film: "can you lower the volume on the audio a
little bit? It's very loud" -- and "the studio volume control does not
seem to be working ... it works sometimes." Two gaps:
- Nothing could turn the voice down. A take is normalised to -16 LUFS and
  the speaker-track render's mix only ran when there were added tracks,
  passing the composite's own sound (the voice) through untouched. Now
  `speaker_track.volume` (0-1, default 1) is the voice's level: the mix
  runs when it is not 1 and scales the base (`mixAudio({baseVolume})`, a
  `volume=` on `[0:a]`).
- Studio's transport slider set only the audio tracks (music, voiceover,
  cues). On a speaker film the voice IS the speaker-bg video element, so
  the slider "worked sometimes" -- on films with tracks -- and never on the
  voice. syncMedia now sets the active speaker element to
  `speaker_track.volume x slider` every tick (the A/B swap at a cut hands
  over a standby that never heard the slider), and the slider applies it
  to both elements at once.
- The MCP `update` tool takes `speaker_track: {volume}` alone and keeps the
  clips (it used to read "no clips" as clear the track); a full clips
  update keeps the level unless given; a take attach
  (`take-needs.ts`) keeps it too.
Test: `test/voice-volume.test.ts`.

## 2026-10-01 — A need the built scene covered is not open

The email-signals film, rebuilt from library pieces, still showed "Screen
recording needed" on six of seven scenes in Studio: every view read the
needs straight off the board, and nothing closed a need whose slot the
film had filled another way. Now a SLATED need (a screen recording, a
screenshot, a live-action clip) counts as open on a built film only while
its scene still carries its slate (`needCoveredByCast`,
core/asset-needs.ts; the same rule inline in the desktop Studio's
`openNeedsOf` / scene needs block and the phone Studio's `proofOf`).
Replace the slate with a mock, or delete it, and the need is gone. An
unbuilt scene keeps every need; stock footage and camera takes are not
slated and stay as they were. Test: `test/needs-covered.test.ts`.

## 2026-10-01 — A redraft sees the board's components whole

The email-signals film (proj_c99e52c3, creator-cut, recipe
presenter-n-things) built SEVEN codegen scenes and assembled nothing from
the library. Marc: "there was no reason for any of this to be code gen."
The cause was the redraft, not the grammar, recipe or creativity:
`previousBoardBlock` (#814) handed the writer the old board with each
scene's components as NAMES ("components lower-third, sticker-prop,
quotient-flow"). A restructuring redraft wrote those names back as bare
strings in every scene, and one bare string sends a scene to codegen
(`generateScene`), discarding the authored captions, stamps and mocks.
Every earlier creator-cut board on file had zero bare strings; this one
had them in all seven scenes. The codegen scenes also baked the first
HeyGen take's file into their HTML, over the second take the voice came
from -- the mouth/word mismatch.

Now the redraft carries each authored component WHOLE (type, data,
timing) as JSON under the scene, and the summary line calls the list
"cast" so nothing in the prompt is shaped like a list of names. The
build's own casts (the spine's `captions` lane, the screen slates) are
left out: the build makes them again. Test: `test/brief-locks.test.ts`.

## 2026-10-01 — Generated take: one-pass voice, a direction for Avatar V

First end-to-end generated take (the email-signals film, the desk twin on
Avatar V, Marc's HeyGen clone): "it looks like me ... it sounds like me ...
The mannerisms were a little off. I kept sort of putting my head up high ...
in a way I would never do. There was some choppiness and awkwardness in the
voice track." Two causes, both ours:
- The voice was made LINE BY LINE (each spoken part its own speech call)
  and the clips butted with fixed silences: the delivery reset at every
  join. `speakScript` now voices the whole read in ONE call with pause marks
  (`scriptWithBreaks`: `<break time="0.6s"/>` between scenes, 1.0 s at a
  "(pause)"; SSML-wrapped and XML-escaped for HeyGen, plain text with break
  tags for ElevenLabs); a voice that refuses the marks (or a read over
  4,800 chars) falls back to line by line.
- Avatar V was given NO direction, so it invented every head move. HeyGen
  takes a `motion_prompt` on Avatar V twins and photo looks: generated takes
  now send `DEFAULT_MOTION` (a calm, grounded presenter: head level, small
  nods, no chin lifts, relaxed gestures) unless told otherwise (`motion`;
  "" for none). Recasts take an optional `motion` too. The Cast card has a
  Direction field when HeyGen performs; the MCP `cast` tool takes `motion`.

## 2026-09-30 — Actor test: the recording, never a recast; a setting for Genjutsu

The first Genjutsu trial came back clean (no face refusal, the mic hand gone,
one man for 30 s) -- but Marc spotted it was built from the HeyGen video:
Old Chimp is cast as the sofa look, so its clips point at the recast file,
and the actor test read `clip.source`. It now reads the take's RAW file
(`takeCopies(takeForClip(...)).raw`) whatever the film is cast as.
- `scene_image` (tenant-relative) for `genjutsu`: the setting as a second
  reference image (Genjutsu takes 1-8), with a prompt placing the actor in
  it while keeping the motion -- Marc: "Try it with a podcast set
  background."
- The first 1080p 30 s run used up the credits Marc had added; a `genjutsu`
  actor test now defaults to 720p (`resolution` to override); the Cast
  performer still renders films at 1080p.
- CI caught a race: a finished job was dropped from memory BEFORE its final
  status reached disk, and the write truncated then filled the file -- a
  poll in between read nothing (Studio would briefly lose the job). Recast
  and generated-take status writes are now atomic (temp file + rename),
  serialized per film (a progress write fired without waiting can never land
  after the final one), and the job leaves memory only after the final write.
- The 720p podcast-set run outlived the 25 min actor-test wait (the first
  1080p run took 20.5 min) and its job was LOST: the test kept no request
  id, so a video Higgsfield likely finished could not be collected. Genjutsu
  now waits an hour, the test writes `genjutsu-request.json` the moment
  Higgsfield takes the job, and `POST /api/actor-test/{t}/{p}/{id}
  {action:"collect"}` polls that saved job and finishes the test (no second
  submit, no second charge).

## 2026-09-30 — Higgsfield Genjutsu: a Cast vendor (and why Seedance refused)

The Seedance 2.5 recast trial (`seedance25`, take as @Video1, the generated
actor as @Image1) ran 240 s on fal and came back HTTP 422: "The images or
videos provided may contain likenesses of real people or other private
information that cannot be processed" -- the same filter as 2.0. ByteDance's
public API refuses any photoreal face, generated or not. Higgsfield's reels
do exactly this through Higgsfield's own API, which exposes **Genjutsu
Motion Transfer** (`POST api.higgsfield.ai/higgsfield/genjutsu/motion-
transfer/v1.0`: `video_url`, 1-8 `image_urls`, `prompt`, `resolution`;
public URLs only; 4-30 s, longer trimmed; `Authorization: Key ID:SECRET`;
async via `status_url`).
- `performers/higgsfield.ts`: video-driven (recast only), 30 s a call, the
  stretch and portrait by the server's public URL (`output/_cast/`), 1080p,
  the status URL kept per stretch so a restart collects the job. Keys:
  `HF_API_KEY_ID` + `HF_API_KEY_SECRET` (pm2 env, not in git). Default order
  for a portrait actor: Kling, then Higgsfield.
- Actor test: `providers:["genjutsu"]` for a side-by-side on Old Chimp.
- Studio pickers and the MCP `cast` tool list it.

## 2026-09-30 — Actor test: Seedance 2.5 as a recast (the Higgsfield Genjutsu idea)

Marc, on Higgsfield's Genjutsu reels ("literally doing what we want to do"):
"Still don't know why we got blocked." Our Seedance 2.0 reference-to-video
call was refused on a realistic face (ByteDance's filter on the public API
cannot tell a generated actor from a real person). Seedance 2.5 on fal
(`bytedance/seedance-2.5/reference-to-video`) takes videos as references
too: `providers:["seedance25"]` sends the take as @Video1 (motion, timing,
camera, room) and the portrait as @Image1 (who performs it), up to 30 s at
720p, `generate_audio: false` (the take's own voice goes under). A trial
provider to measure whether 2.5 accepts the face; a Cast performer if it does.

## 2026-09-30 — Phone Studio: Preview (watch a built film without rendering)

Marc, on the desktop Studio squeezed onto his phone: "Is there a way to
preview the video in a mobile view? I don't want to make edits just want to
watch" -- and on the phone Studio's film card: "at the bottom there is
preview and render". The phone could only play a RENDERED MP4.
- The film card shows **Preview** beside **Render** once scenes are built
  (Rebuild scenes moves to its own row). Preview opens
  `/studio?...&desktop=1&view=watch`.
- **Watch mode** (`?view=watch`, preview-app.ts): the Studio's own player --
  what plays is what renders -- full screen on black; scene list, inspector,
  lanes and editing controls hidden; "Tap to watch" (the phone gesture that
  also unlocks audio); tap the picture to play/pause; a scrubber with a white
  fill following the playhead; **Back** to the phone Studio of the film.
- Checked in Chromium as an iPhone 13 with a mocked composite: plays, pauses,
  a tap at 80% of the bar lands at 8.2 of 10 s, Back points home; no errors.
- On Marc's phone the bar ran off the right edge (the editor's zoomed track:
  width = zoom x 100%, likely a zoom kept from the desktop Studio on that
  phone) and the editor's blue selection box showed on the film. Watch mode
  now pins the track to 100% (and the bar to the screen) and skips
  studioAttach (no hover/selection boxes).
- Marc: "a loading issue at the start. It was clearly loading in the
  background but to the user it looked frozen. Would play a few seconds and
  then lock up." Two causes: the opening wait was 8 s and the take was not
  even attached yet (it is attached when playback reaches it), so play began
  on nothing; and a starved take held the film only 1.5 s before the wall
  clock ran on past a frozen picture. Watch mode now attaches the opening
  clip and buffers it before play ("Loading N%", up to a minute; a file that
  errors is not waited on -- that also ends the desktop's 8 s wait early),
  and a starved take holds the film with a "Loading" spinner until it has
  data, like any video player.
- Marc: "Tap to watch does not start the player. It just removes the button
  and then you have to still hit play." The tap now means play: inside the
  tap (the only moment a phone lets media sound) the speaker players get the
  opening take and every player is played-and-paused muted (the permission
  sticks to the element); when loading finishes, playback starts by itself.

## 2026-09-30 — Generated take: name the HeyGen speech engine

First live end-to-end run (a copy of Old Chimp, the sofa look, Marc's HeyGen
clone "marc ferrentino"): `/v3/voices/speech` refused -- "The requested or
saved voice engine is not available for speech generation. Check this
voice's available_engines". Each voice now carries `engines` /
`default_engine` from List Voices, and the speech call names one
(`pickHeygenEngine`: the saved default when still allowed, else
elevenlabs_v3 > elevenlabs > starfish > orca).

## 2026-09-30 — Cast: Wan out; Kling and Runway perform a script too

Marc: "You can remove Wan from the list. It never worked. Also kling, runway
can work from a script too as it can use eleven labs to generate the voice."
- **Wan removed** from the performers (and its whole recast method:
  reference pass, 16 fps chunks, keep-the-room composite, preview endpoint
  `POST /api/recast/.../preview`). The actor-test providers stay for
  experiments. A pre-choice recast entry reads as "wan" and is never reused.
- A vendor can now offer BOTH modes. The motion-copy modes (Kling Motion
  Control, Runway Act-Two) have nothing to copy without a recording, so a
  script needs each vendor's AUDIO-driven mode: **Kling AI Avatar v2 Pro**
  (fal `fal-ai/kling-video/ai-avatar/v2/pro`: portrait + voice, 2-60 s a
  call; a longer read is cut at its pauses into <=55 s pieces, each held to
  its stretch, concatenated) and **Runway Avatars** (`POST /v1/avatars` from
  the portrait once -- remembered as `cast/<id>.runway.json` -- then
  `POST /v1/avatar_videos` with the voice). The voice comes from ElevenLabs
  or HeyGen as before.
- A recast uses the vendor's motion copy when it has one (that is why Kling
  or Runway is picked for a recast); audio-driven otherwise.
- A vendor clip shorter than asked now holds its last frame for the WHOLE gap
  (was 2 s: a 40 s return for a 49 s piece came back short -- caught by the
  new test).

## 2026-09-30 — Cast, steps 2-3: the Cast card in the desktop and phone Studio

The Cast feature's surfaces (step 1 is the vendor layer + the `cast` tool).
- **Desktop** (preview-app.ts): a **Cast** header button on built films a
  person carries (speaker / creator-cut, or any film with a take), locked
  while rendering. The card: who performs now (+ **Back to me**); the mode
  (**Recast my recording** -- disabled without a take -- or **Generate from
  the script**); the actor grid (cast portraits via the new
  `GET /api/cast/{t}/{actor}/portrait`, × to remove); **+ Add actor** with
  four ways in: My HeyGen looks, HeyGen presenters (paged, by gender), a
  photo (upload + the consent box), a **New look** (a prompt on one of your
  looks, polled until HeyGen finishes, then cast); the vendor list (every
  vendor, what it keeps, its catch, minutes per 30 s; the ones a mode cannot
  use or the server has no key for shown disabled with why); the voice
  (recast: my recorded voice or an ElevenLabs voice; generate: the look's own
  HeyGen voice, a HeyGen voice, or ElevenLabs) with a sample button; for
  generate, **Make a copy of this film first** (on by default -- a generated
  take replaces the take and re-times the scenes). Progress is polled every
  4 s while the card is open; done reloads the film.
- **Phone** (studio-phone.ts): the same card, compact -- a **Cast** button
  in the top row, portrait chips in a scrolling row, **+ Look** from your
  HeyGen looks, vendor and voice as selects, Back to me. Generating on a
  copy moves to the copy's phone Studio with the card open (`&cast=1`).
- Checked in Chromium against mocked routes (desktop 1400 px, phone 390 px):
  no page errors, every section renders, the Go label follows the choices.

## 2026-09-30 — Cast, step 1: the vendor is a choice (performers), the cast tool

Marc: "let's build all this as a feature in megamedia and in studio ...
since we may have other vendors in the future who offer this like Kling and
runway and HeyGen and WAN we should let the user pick." Step 1 of 3 (then
the desktop Studio Cast panel, then the phone).
- `core/performers/`: one file per vendor behind one interface (types.ts).
  AUDIO-driven (`fromAudio`: HeyGen -- a look, or a portrait via Avatar IV;
  Avatar V where offered) can recast AND perform a generated take. VIDEO-
  driven (`fromVideo` + `maxSeconds`: Kling 29 s, Runway 15 s) recasts only;
  the take is cut at its pauses into calls, each held to its own length.
  Wan keeps its whole-take method (`recastTake` -> recastFile), marked
  experimental. `performerList()` feeds the picker (keeps / limits /
  minutes per 30 s / key present); `defaultPerformer`: HeyGen for a look,
  else the best video-driven vendor with a key.
- `performTakeFile` (recast.ts) is the one path: voice (the take's, or the
  actor's / a named ElevenLabs voice converted; "mine" keeps the take's) ->
  picture -> fitted to the take's frame, 30 fps, exact length. Recast
  files are `.actor-<id>-<performer>.mp4`; `take.actors[id].performer` is
  recorded, and a recast is reused only for the same vendor, voice and look.
  Large sources go to a vendor by a public URL under output/_cast/.
- Generated take: `performer` (must be audio-driven); a portrait actor can
  read too (Avatar IV from the photo) given a HeyGen voice. The take attach
  is registered from index.ts (`registerTakeAttacher`) so MCP can start one.
- Cast library: a portrait actor needs `consent: true` (this is me, or a
  person who agreed to be cast) -- a portrait can be anyone's face; HeyGen
  looks carry HeyGen's consent. `removeActor`; `GET /api/cast/{t}` returns
  the performers; `GET /api/cast/{t}/voices` (ElevenLabs + HeyGen);
  `DELETE /api/cast/{t}/{actor}`; `?public=1` pages HeyGen's stock looks.
- MCP `cast` tool: list, looks, new_look, look_status, add_actor,
  remove_actor, voices, recast, generate, status, clear.

## 2026-09-30 — Generated take: the script performed with no recording

Marc made a HeyGen video from a script in the HeyGen app ("not bad") and
wants it as an option beside record-then-recast: "My point is I want the
option." `POST /api/generated-take/{tenant}/{project} {actor, voice?:
"heygen"|"elevenlabs", voice_id?}` (core/generated-take.ts):
- The voice first, one spoken part at a time (a scene's lines, split at
  "(pause)" lines, emphasis marks dropped): HeyGen's `/v3/voices/speech`
  (the look's own `default_voice_id` -- his clone on his looks -- unless one
  is named) or ElevenLabs text-to-speech (the named voice, else the
  actor's). Parts joined with 0.6 s between scenes and 1 s for a pause.
- That read goes to HeyGen in ONE v3 call with the cast actor's look (Avatar
  V when offered, 1080p, the canvas's shape); our read is laid under the
  picture; the file lands in the project's assets as `take-generated-*.mp4`.
- Then it is attached exactly like a booth recording of every scene
  (`attachTakeToScene`, scene_index "all", capture "generated", no grade):
  transcribed, split into scene windows, scenes re-timed. A recast cast on
  the old take steps aside (the take IS the actor).
- Needs a person-carried film (speaker / creator-cut) and a HeyGen cast
  actor. A restart keeps the voiced lines and the submitted video.
- `GET /api/heygen-avatars/{tenant}?voices=1` lists the account's own voices.

## 2026-09-30 — Recast: Avatar V for every look that offers it

HeyGen's docs say Avatar V is for digital twins only, but every look on
Marc's account (photo looks included) lists it in `supported_api_engines`,
and a v3 call with `engine: avatar_v` on the beige-sofa photo look worked.
Marc: "insanely good. Even my hand motions." (164 s for 30 s vs 104 s on
Avatar IV; the two runs together cost ~276 API credits.) `heygenRecastFile`
now asks for Avatar V whenever the look lists it, not only for twins.

## 2026-09-30 — Recast with a HeyGen look (the actor tests' winner)

Marc on the v3 runs: the beige-sofa photo look and the desk twin on Avatar
V were "the best I have seen to date. The best eyes and the best mouth ...
My voice is perfectly lip synced." A stock presenter on his voice (#5) was
"pretty good too" -- the ad does not have to be him. "Yes build."
- A cast actor can be a HeyGen look: `POST /api/cast/{tenant}
  {heygen_look_id, name?, voice_id?}` -- the name defaults to the look's,
  the portrait is its preview (downloaded only from HeyGen's hosts).
- `startRecast` with such an actor skips Wan entirely (`heygenRecastFile`):
  the take's audio (or the actor's converted voice) goes to HeyGen in ONE
  v3 call at 1080p in the take's shape; a digital twin gets Avatar V, a
  photo look or stock presenter HeyGen's default. The video is covered to
  the take's frame, 30 fps, held to exactly the take's length, the audio
  laid under it -- then the same take.actors / speaker_cast plumbing as the
  Wan path. The submitted video id is kept in the work dir, so a restart
  collects it instead of paying twice. The look's own motion replaces the
  recording's gestures (HeyGen takes no driving video).
- `GET /api/heygen-avatars/{tenant}?quota=1`: the API credit balance.
  HeyGen keeps API credits apart from the web app's; the couch run failed
  "Insufficient credit ... 'api' credits" while the app showed plenty.

## 2026-09-30 — Actor test: HeyGen v3 (looks, motion prompt, expressiveness)

Marc's twin and an Avatar IV still of him, both on his own voice, came back
"pretty good"; the still read "damn close" except the eyes looked "a little
angry" and the teeth too white. He wants to try: a softer still, softer
direction, his "green shirt" photo avatars, and a new look (a couch,
different clothes) from his avatar.
- `providers:["heygen-v3"]`: HeyGen's v3 video API (`POST /v3/videos`,
  audio as a `/v3/assets` upload). `heygen_avatar_id` names a LOOK (the
  twin, a photo avatar, a generated outfit); without one it animates the
  portrait. `prompt` -> `motion_prompt`; `expressiveness` (low|medium|high,
  Avatar IV) and `engine` (avatar_iv|avatar_v|avatar_iii) pass through.
- `GET /api/heygen-avatars/{tenant}?looks=1` lists the account's own looks
  (v3 ids, type, group, engines); `POST` `{prompt, avatar_id |
  avatar_group_id, aspect_ratio?}` generates a new look (`POST /v3/avatars`
  type "prompt", 9:16 by default); `GET .../{look_id}` polls it.
- The v2 `heygen` provider already sent `prompt` as Avatar IV's
  `custom_motion_prompt`; the softer-still runs use that.

## 2026-09-30 — Actor test: Kling 3.0 Motion Control (one call, 30 s)

Recast v2 held the room and the face across seams but brought a halo around
the head and a line down the chin, and took 41 minutes for 32 s. Marc:
"Is there any other solution on the market?" Kling 3.0 Motion Control (on
fal, the same key) maps a take's motion, timing and expression onto a
character image in one call of up to 30 s -- no chunks, no seams, no
composite. `providers:["kling"]` (character_orientation "video"); a long
source goes by the test folder's public URL instead of a data URI.
- `providers:["heygen"]`: HeyGen Avatar IV (`HEYGEN_API_KEY`) -- the portrait
  and the test's voice uploaded as assets, a talking-photo video generated
  (lips to the audio, motion invented: a generated performance, not a
  transfer), status polled; HeyGen's own messages come back on failure.
- `providers:["heygen-avatar"]` + `heygen_avatar_id`: a SAVED HeyGen avatar
  (Marc's digital twin) driven by the take's own voice (`voice:false`) via
  `/v2/video/generate` -- no portrait. `GET /api/heygen-avatars/{tenant}`
  lists the account's avatars and photo avatars (id, name, preview).

## 2026-09-30 — Recast v2: one reference, one seed, 8 s chunks, the room kept

The pilot recast of Old Chimp worked end to end (32.17 s, clips pointed, the
voice converted) but every seam showed: Marc -- "background and his hair and
face changed a little between each seam", and the handheld mic became a
different object in every chunk. Each chunk was an independent Wan run
re-imagining the actor and the room. Four fixes (Marc: "try 1-4 first"):
1. **One reference.** A short reference pass redraws the take's opening; a
   frame of it (the actor as he looks in this room and light) is the image
   every chunk is drawn from, not the portrait.
2. **One seed** per actor (`actorSeed`) on every Wan call.
3. **8 s chunks at 16 fps** (Wan's rate; 8.13 s in, 8.13 s out measured):
   Old Chimp is 6 chunks, not 9. The stitch is interpolated back to 30 fps
   (`minterpolate` mci/obmc/epzs -- half the cost of aobmc+vsbmc).
4. **The room kept** (`keepRoom`): the redrawn picture pasted over the
   recording through the union of both people's mattes (grown, softened),
   so the room is the recording's everywhere and no edge of the person who
   recorded shows. The mattes are the matte's VP9 alpha copies (decoded
   with libvpx; `format=rgba` before `alphaextract`). Falls back to the
   redrawn room if the matte cannot run.
- Chunks cut under the old plan are not reused (plan v2). `fresh: true`
  re-makes a recast that exists.
- The mic: nothing in the frame fixes an object in the hand -- record with
  the lav clipped on.
- Tests: `test/recast.test.ts` (reference pass + chunks, one seed, 30 fps
  out, the composite's pixels: room red, person blue, the recorder's edge
  covered).

## 2026-09-30 — Recast resumes; every chunk at once

The first pilot run (Old Chimp, 9 chunks, 4 at a time) sat at "8 of 9" for
40 minutes -- the last chunk stalled at fal -- and Marc restarted the server
(to load a new key), which killed the job. The status read "running" forever
and a second run would have paid for all 9 chunks again.
- **Resume:** the chunk plan is kept beside the chunks (`plan.json`); a run
  on the same take keeps every finished chunk, and a chunk whose fal request
  was already submitted (its urls saved as `wan-<i>.json` the moment fal
  queues it) is collected, not paid for again. `runWan` takes `resume` and
  `onSubmit`.
- **Every chunk at once** (up to 12): one round of Wan, not three.
- **A stalled chunk gives up at 18 min** and is submitted fresh, once.
- **"interrupted":** a status left "running" by a dead server says so;
  starting the recast again resumes it.
- Tests: `test/recast.test.ts` (a resumed run makes no new Wan request and
  collects the queued one; a dead run reads as interrupted).

## 2026-09-30 — Recast: the speaker take performed by a cast actor (pilot)

The actor tests settled the route: Wan "replace" on the real recording looked
the most real (the room, the light and the performance are the recording's;
only the person is redrawn). Marc: build it -- Feature 1, "recast your
recording"; Feature 2 (a generated performance, no recording) comes later.
- **The cast** (`core/cast.ts`): per-tenant actors -- a name, a portrait
  (copied to `cast/<id>.jpg`, from a tenant image or a frame of an actor
  test) and optionally an ElevenLabs voice. `GET/POST /api/cast/{tenant}`.
- **A recast is a copy of the take**, like the matte's blur and alpha:
  `take.actors[id].file`, and `project.speaker_cast` picks who performs.
  `syncSpeakerClips` points every clip at the actor's file (and drops the
  alpha, which is of the person who recorded). The raw take is untouched;
  clearing the cast puts the recording back.
- **The engine** (`core/recast.ts`): the take cut into chunks of at most 4 s
  at its pauses (Wan returned 4.31 s for 4.75 s in -- 129 frames at 30 fps --
  so chunk + 0.25 s overrun stays under it), redrawn 4 at a time, each
  trimmed to its own length (a short return holds its last frame), stitched
  to the take's exact length and resolution. The voice is converted once
  for the whole take (delivery continuous), loudness-normalized, centered.
  Every word stays where it was, so captions, stickers and anchors land.
- `POST /api/recast/{tenant}/{project} {actor}` (null to undo), `GET` for
  progress. The actor performs only when every take file made it.
- Tests: `test/recast.test.ts` (the chunk plan, the clip switch, a full
  recast with the providers faked: two chunks, one voice pass, exact length).
- The actor test gains `source_range` (a span of the take file) and `fps`
  (the rate the source is sent at), to measure how long one Wan call can
  run: Wan appears to cap frames (129), so 16 fps may cover ~8 s a call.

## 2026-09-29 — Studio plays one-sided takes centered too

Marc's marketing lead, in Studio on her laptop (proj_86591051): music and
sound effects, no voice. Marc's machine: fine. Her Studio log showed the
take playing unmuted and in sync; the film's render had the right channel
at -inf -- the take is left-only (the lav receiver). Her audio came out of
the right side only (one earbud, a speaker, a balance setting), so the
voice was on a side she could not hear. The earlier fix centered new takes
and renders, but Studio plays the ORIGINAL take file of every film recorded
before it.
- `/assets/{t}/projects/{p}/assets/take-*` (and dot-copies) call
  `ensureCenteredTake` before serving: the first request centers a
  one-sided take in place (live channel to both sides, picture copied);
  later requests are a lookup, and concurrent first requests share one pass.
- `centerDeadChannel` picks the audio codec by container (Opus for WebM).
- The rendered film too: proj_86591051's output.mp4 had its right channel
  at -inf (voice and music). `/output/.../output.mp4` and a share's
  `/watch/{token}/video.mp4` center a one-dead-side file on first request --
  no re-render, the picture untouched. (A render whose right side carries
  the music has two live sides and is left alone; that one re-renders.)
- Test: `test/audio-channels.test.ts`.

## 2026-09-29 — A rewrite keeps the file's date

Chasing the voice on proj_86591051: its output.mp4 "rendered 21:10 today"
was 1080x1350 at 47 fps with no voice -- an OLD render from when the film
was 4:5. It read as fresh because the first request moved its index to the
front (web-ready fix), and that rewrite set the mtime to now; render-status
reads the mtime as when it was rendered, so no "edited since" warning.
- `keepFileDate` (core/encode.ts): `ensureFaststart` and `centerDeadChannel`
  restore the file's date after rewriting (+1 ms, so the size+mtime cache tag
  still changes; the stale check's 2 s tolerance reads the same date).
- proj_86591051's date is already lost; it needs a fresh render.

## 2026-09-29 — Actor test: one fixed face across scenes (Wan S2V, video_from)

Marc on the Seedance couch shot: "Really can't tell it is AI" -- but how do
scenes keep the same man? ByteDance refuses face references, so two routes:
- **`wan-s2v`:** Wan 2.2 Speech-to-Video -- one still of the actor in the
  scene plus the voice; he talks, face and body, inside that picture. The
  same still every scene is the same man in the same room. Frames cap at
  120, so the frame rate stretches to cover the line.
- **`video_from` / `image_from`:** a test can take its performance from an
  earlier test's file (a Seedance shot) and its portrait as a frame of one
  (`{test, file, at}`) -- so Wan "replace" can give every Seedance scene
  the face of the first.

## 2026-09-29 — Actor test: Seedance from text (reference faces are refused)

The first Seedance run failed: fal returned ByteDance's content-policy 422,
"may contain likenesses of real people" (partner validation) -- realistic
faces are refused as references, even a generated one. Prompts do not get
around it.
- `seedance-t2v`: text-to-video, no portrait and no audio. The man, the walk
  and the line (the scene's voiceover_text, quoted in the prompt) are all
  words; Seedance invents the face and the voice. A test run with
  `image: ""` needs no portrait.
- Provider errors are now the provider's own message, one short line: the
  422 echoed every data URI sent (350 KB of base64 into status.json).

## 2026-09-29 — Actor test: Seedance, a full AI actor

Marc: "what about full AI actors with Seedance... someone walking delivering
the same talk track?" Performance transfer needs someone to perform the
shot; Seedance invents it. `providers:["seedance"]` sends the portrait and
the test's voice (the converted one, else the take's audio) to Seedance 2.0
reference-to-video on fal (`FAL_KEY`), with a prompt (default: a selfie
walk down a sunny sidewalk, lips in sync with @Audio1). Duration is the
scene's length (4-15s), aspect from the canvas. Its output keeps the audio
Seedance placed, so the lip-sync is its own.

## 2026-09-29 — A voice on one channel plays centered

Marc, on an actor test: his own voice "seems to be coming from the upper
left-hand corner", the converted voices from the center. Measured: his lav
receiver records mono into the LEFT channel (left -16.7 dB RMS, right
-113 dB), and the rendered Old Chimp film carried it that way -- voice left
only, the right side holding just music and sfx. ElevenLabs returns mono,
which plays centered.
- `audio/channels.ts`: per-channel RMS from ffmpeg's astats; a stereo track
  with one live side (> -50 dB) and one dead side (< -60 dB) gets the live
  channel on both sides. Two live channels (a real stereo take), mono and
  silence are left alone.
- Wired where a take arrives (`take-sanitize.ts`, before loudnorm) and where
  the speaker's voice enters every speaker-track render
  (`buildSpeakerBase`, both the single-clip and concat paths) -- so takes
  recorded before the fix come out centered on their next render.
- Verified on the real clip: [-16.7, -113] -> [-16.7, -16.7].
- Test: `test/audio-channels.test.ts`.

## 2026-09-29 — Actor test round two: the voice lineup, and Wan "move"

Two tests on scene 1 of Old Chimp: Wan "replace" beat Runway both times --
it keeps the real room and light and follows the performance closely
(Runway re-sets the scene in the portrait's office, glossier, with bigger
expressions). A male actor with a male voice ("Chris") dubbed better than a
female one; Marc: still sounds dubbed, maybe a better-matched voice.
Wan's raw output carries the take's own audio -- his voice on the actor's
face -- kept as `wan-raw.mp4`.
- **Voice lineup:** `{mode:"voices", from:<test id>, voices:["Brian", ...]}`
  converts the earlier test's source audio to each voice (by name or id)
  and lays each on that test's picture: seconds per voice, no new video.
- **`wan-move`:** Wan 2.2 Animate's move endpoint animates the portrait in
  the portrait's own setting with the take's motion -- the route to a
  different room or a couch when the recording is framed to match.

## 2026-09-29 — Actor test: a scene of the take, performed by a synthetic actor

Marc wants to record anywhere ("on the toilet") and still ship a
professional film: performance transfer redraws the person, hair, light and
room from a portrait while keeping his timing, gestures and mouth. An
experiment first -- nothing in a film changes (`core/actor-test.ts`):
- `POST /api/actor-test/{tenant}/{project}` `{scene_index, image}` cuts that
  scene's slice of the speaker take (720 wide) and sends it, with the
  portrait, as data URIs to each provider that has a key: Wan 2.2 Animate
  "replace" on fal (`FAL_KEY`; the engine under Higgsfield's Character
  Swap) and Runway Act-Two (`RUNWAYML_API_SECRET`, `character_performance`,
  bodyControl on, ratio from the canvas). ElevenLabs speech-to-speech
  (`ELEVENLABS_API_KEY`, a stock premade voice, never a clone) converts the
  voice with the delivery kept, so word anchors would still hold.
- Output in `output/actor-tests/<id>/`: `wan.mp4`, `runway.mp4` (each with
  the converted voice), `voice.mp3`, and `compare.mp4` -- the take and each
  actor side by side. `GET .../{id}` reports steps and file URLs.
- Keys live in pm2's saved environment on the droplet (set with
  `--update-env` + `pm2 save`; never in `ecosystem.config.cjs`, which is in
  git).
- Test: `test/actor-test.test.ts` (providers faked: what is sent, what is
  made from what comes back, refusals).

## 2026-09-28 — Studio follows a render it did not start

Marc: "I could have sworn it showed the percentage of the render." It does
-- "⏳ Rendering… N%" on the button -- but only in the tab that clicked
Render. Reload, leave the film and come back, or start the render from the
phone or the agent, and Studio did not know a render was running: no
progress, editing not paused, and the last finished MP4 offered as if it
were done. Reproduced in a browser against a local server (render calls
faked; nothing rendered).
- `/api/render-status` now carries `active_job` ({id, status, percent,
  step} from `activeRender`, or null).
- Desktop Studio's `renderStatusRefresh` adopts it: progress on the
  button, the rendering banner, polling to the Download button.
- Phone Studio's `load()` follows it with the same job poll as its own
  Render button.
- Test: `test/studio-phone.test.ts`.

## 2026-09-28 — The prompter at ad pace, with a speed control

Feedback on the Old Chimp ad: too slow, no snap. Marc: "I was reading it at
the exact pace of the teleprompter. If not faster." Measured on the take
(ffmpeg silencedetect against the prompter's own cue clock):
- The prompter ran 35.9s; the take 36.5s. Every line began within ~0.5s of
  its cue, so the prompter's clock WAS the film's pace: ~120 wpm effective
  (2.4 w/s nominal, plus 0.3s breaths, comma beats and emphasis holds).
- Inside sentences Marc spoke faster than the cue ("At this point, he's
  about a hundred years old": 2.6s spoken, 4.2s cued), then waited for the
  next line: 6.6s of sentence-end silence, ~27% of the take silent.
- Not the scenes (the cut is the continuous take end to end) and not the
  music beats.

Changes (core/prompter.ts, shared by both booths):
- **Ad pace by default:** 3.0 w/s (180 wpm; Scale Army measured ~175),
  breath 0.15s, comma 0.12s, dash 0.3s, emphasis x1.3. The Old Chimp script
  cues at 27.4s instead of 35.9s. A written `(pause)` is still a second.
- **Speed control:** `buildCues(scenes, speed)` scales words, breaths and
  beats (0.7-1.5, steps of 0.1, shown as wpm). The arm's-length booth has
  −/+ on the ready screen; the remote booth has them in the header, and a
  change mid-take re-times the lines still to come. Remembered per film on
  the device (`mp.prompter.speed.<project>`), the last speed set anywhere
  starting a film not read yet.
- **Sentence split fix:** a sentence ends at `.!?…` followed by a space or
  the line's end, so "getquotient.ai." is one cue, not "getquotient." then
  "ai." (a second lost at the CTA).
- Left alone: the storyboard builder still estimates a board at 2.4 w/s --
  raising it would let the writer pack more words per scene; the take
  re-times the board anyway.
- Tests: `test/take-page.test.ts` (pace constants, the split, speed scaling,
  both booths carry the control, the ready screen's −/+ in a browser).

## 2026-09-28 — Watch and Share on the phone Studio

Marc, on his phone: "How can I see the film?" The phone Studio had a
player, but only while `P.status === 'rendered'` (any edit moves the
status on) and at the bottom of a long page -- hidden in practice.

- The player now follows the file: `load()` reads `/api/render-status`
  and the film card plays `output.mp4` whenever one exists, with when it
  was rendered and a note when the film was edited since.
- **Watch** and **Share** sit at the top. Watch scrolls to the player and
  plays. Share opens the phone's share sheet with a `/watch` link
  (core/shares.ts), reusing a link already made from this render; a new
  one is made first, and if the browser refuses the late share sheet the
  link is copied and the next tap shares it.

## 2026-09-28 — Share links, streaming output, web-ready renders

Marc: "I'm downloading the file and then uploading it to Slack and it's
losing resolution and it's all bad and slow... the videos we're producing
are not playing in Slack correctly." Measured on the analytics film's
render: H.264 High / yuv420p / AAC (fine), but the atoms were ftyp, free,
mdat (19 MB), moov -- the index LAST -- and /output answered a 64 KB Range
request with all 19 MB (read into memory, always 200).

- **Web-ready renders.** The final audio mux (audio/mixer.ts) and the
  stream-copy concat (encode.ts) write `+faststart`; and every completed
  render goes through `ensureFaststart` (core/encode.ts: reads the top-level
  atoms, remuxes with stream copy only when moov trails mdat).
- **Streaming output.** `core/serve-file.ts` streams from disk with byte
  ranges (206 / 416 / HEAD / ETag). /output uses it; share snapshots under
  output/shares/ are not reachable there. A render made before the fix is
  made web-ready on its first /output request (ensureFaststart, a no-op
  after), so no re-render is needed to get a file that plays.
- **Share links.** `core/shares.ts`: POST /api/share/{tenant}/{project}
  snapshots the latest output.mp4 (so a re-render never changes a link
  someone has), makes it web-ready, grabs a poster frame, and returns
  /watch/{token} -- a random 16-char token, no tenant or project id in the
  link. The public watch page plays it full quality (playsinline, poster)
  with Open Graph / Twitter tags so Slack previews it. GET lists a
  project's links; DELETE turns one off (record and files go, the link
  404s). Studio: a Share button beside Download (create, copy, turn off).

## 2026-09-28 — The Quotient email editor as a library component

On the Old Chimp film the "writes the campaign" beat used email-compose (a
Gmail-style window: Marc, "it looks like you're just composing a regular
Gmail... we need something more like a marketing email") and the captured
Quotient editor could not fit a phone. Marc captured the real editor canvas
and its Layers/Styles/Preview panel; `mockups/quotient-email-editor` is the
full-treatment rebuild: dotted canvas, email column, the selection outline,
the props panel (hidden on a tall box). The email is data-driven marketing
blocks (logo, eyebrow, hero -- a designed default or an image -- headline,
text, button, features, card, quote, divider, footer) that WRITE THEMSELVES:
blocks rise in order, text types, the button pops last (~2.2s), the outline
and the panel follow each block. Sized in em off the column (not the fit
box), so on 9x16 the body reads ~27px. Script verbs select / set-text /
type / scroll / highlight / count / switch-tab plus the cursor verbs;
anchors per block. Defaults are generic (none of the captured newsletter).

## 2026-09-28 — Product widgets read on a phone

On the Old Chimp film (9x16) Marc: "quotient email and quotient chat just
are not fitting. Period." The fit box (core/fit-box.ts) lays a legacy
widget out at the slot width clamped to its range, then scales it to the
slot -- so full-frame on a 1080px-wide frame quotient-chat laid out 760px
wide and its 14px type landed at 19px, and a component `zoom` (the tall
frame's fix for fixed-pixel stickers) is cancelled by the fit, which scales
into the visible slot. On a tall frame the design width is now the slot
width / TALL_READ (1.8, the tall zoom), never below the widget's minimum:
the chat full-frame reads at ~25px, like the em-sized activity feed Marc
said works. Wide frames are unchanged. The captured `quotient-email`
(a frozen desktop editor) still cannot shrink to a phone; the film uses
`email-compose` for that beat.

A built film also carried the builder's tall-frame framing on the chat
(`frame_anchor: "composer"`: the wrapper scaled so the composer fills the
width, meant for a desktop-width mock). With the fit box already laying
the chat out for the phone, the two scaled it 2.3x, off the side. The
builder now skips the framing for a widget the fit box makes readable on
its own (`readsOnTallFrame`: its minimum design width reaches slot /
TALL_READ); desktop-wide widgets (quotient-campaign, quotient-social) are
still framed.

## 2026-09-27 — Board edits keep each take on its scene

Merging three short beats of the Old Chimp board (proj_34225c8a) into one
meant taking two scenes off a board whose booth take was already cut per
scene. `update storyboard.remove_scenes` spliced the scenes and left every
take and speaker clip on its old index, so each later scene would have
played the recording made for the scene two further on. Studio's drag
reorder already moved takes with their scenes (`reorderBoard`); the MCP
paths did not.

- **`core/film-plan.ts`:** `removeBoardScenes` and `insertBoardScene` join
  `reorderBoard`, all through one `followScenes` step: takes and speaker
  clips follow their scene's new index; a removed scene's takes and clips go
  with it (the files stay in the assets); a continuous clip with no
  scene_index is left alone; the board re-clocks.
- **Wired into** `update storyboard.remove_scenes` / `reorder_scenes`
  (server.ts; reorder now also refuses a non-permutation instead of silently
  filtering) and the storyboard tool's `delete_index` / `insert_at`
  (llm/storyboard-surgical.ts).
- **Record-all finds a scene said loosely.** The one-take split cuts where
  each scene's opener is heard, matched word for word. Marc read
  "Drag-and-drop templates" as "Drop and drag templates" and "Your list?" as
  "Your lists", so both openers fell back to the proportional guess and
  landed at the end of the scene before (scene 6 came out 2.2s, its three
  cutaways stacked). `splitByScripts` now tries a loose match before the
  guess: plurals and one-letter slips, a compound's parts in any order,
  backed by the previous scene's last words heard just before.
- **A monkey in the house set.** The Old Chimp film wanted a monkey sound on
  "this guy"; the house shelf had none and Freesound needs a key. `monkey`
  (audio/foley.ts) is a synthesized cartoon chimp -- four "ooh-ooh-AH-AH"
  hoots: harmonics of a gliding pitch shaped by vowel formants, deterministic
  like the rest of the set. Listed in the sfx tool and the writer's prompt.
- **A brand clip in a screencast-frame is still a brand clip.** Adding the
  brand outro to the analytics film as a full-frame `screencast-frame`
  (the shape the pipeline's own bookends use) got it auto-compressed from
  5.18s to 3.3s, the same loss #747 fixed for a bare `video`.
  `isBrandClipScene` now also takes a single component whose source is a
  `/brand-kit/` asset.

## 2026-09-27 — Quotient metrics and saved reports as library components

Marc captured the product's metrics and report screens as tenant components
(frozen markup) and asked for "the full treatment": every number, name and
word controllable, numbers that roll, charts that draw, zoomable, and each
shown inside the Quotient desktop. Frozen captures can do none of that, so
each screen is rebuilt by hand from its capture (sizes, colours, icons and
the Inter font measured from the capture's own styles):

- **`mockups/quotient-metrics-campaign`**: a campaign's Metrics tab (tab bar,
  six KPI tiles, Traffic over time lines, Traffic by deliverable bars, the
  ask-the-agent footer from below the fold).
- **`mockups/quotient-metrics-email`**: an email broadcast's Metrics tab (four
  tiles, the engagement funnel, the footer).
- **`mockups/quotient-metrics-event`**: a marketing event's Metrics tab (four
  tiles, Attendance and Registration rate cards, the status breakdown).
- **`mockups/quotient-analytics-report`**: ONE component for the saved
  reports. The three captures (deliverables by traffic, top social posts,
  website traffic) share a layout -- header, Query panel, chart, table -- and
  differ only in the chart, so `chart.type` is bars | treemap | lines and
  `preset` fills each screen. A new saved report is data, not a component.

All four: numbers roll up and charts draw on the timeline (scrub-safe);
`entrance: "none"` is the settled screen (stills); `script` verbs `count`
(roll a number mid-scene), `highlight`, `set-text`, `switch-tab` and the
cursor verbs (plus `save` and `scroll` where the screen has them); camera
anchors on each region. They sit in `quotient-app-shell` with
`show_panel: false` at the content well (x 4.7%, y 8%, w 93.7%, h 89%,
`docked: true`). Defaults are a generic, strong Q3 launch (Northwind,
Flows); the tests check that none of the captured account's real names
survive. Names avoid the tenant captures' names, because a tenant
component shadows a library one of the same type.

## 2026-09-27 — The activity feed as a column: audience-activity-stream

Scene two of the Analytics story cut puts Sarah Chen's feed in the right
third of the frame while the clicks land. It was the person page
(`audience-person-detail`, a 2307px capture) with `focus: "feed"`, and in
Studio it rendered as a smooshed, several-times-zoomed slice ("3/25/2026 ago",
"Recent Act…"). Marc: "the activity component is getting smooshed because it
was not meant to be 1/3." A full-frame capture scaled and cropped into a
column is the wrong tool, whatever the fit math does.

- **New:** `mockups/audience-activity-stream`. One person's feed as a card
  built for a column: the person up top (initials, name, "title · company",
  lead score that can count), a "Recent Activity" tab with a Live pill, today's
  day header, and the product's row design (event icon, title, source pill,
  time, detail line). It is sized from its box (1em = width / 38) and row
  heights are fixed in em, so it reads the same in a third, a half or a phone
  frame, and a font that loads late cannot move it. Events land at `at`; a
  negative `at` is already there; a waiting row takes no space. It publishes
  `data-top-row` (the slot every new row lands in: aim chips at it, grow a
  flood from it). It uses the shared event types and icons.
- **Feed fixes (person and company pages):**
  - A row that has not landed takes no space: its padding, border and margins
    collapse with its height. A waiting row used to leave a gap above the
    newest one.
  - `history: false` starts the feed empty, so only the film's events show and
    the captured rows no longer read as clutter.
  - The focus fit measures in the page's own units, so a scaled ancestor no
    longer inflates the zoom.
- **Rule:** when the feed is a panel next to something else, use the stream
  card. The person page stays for full-frame beats.
- **Test:** `test/audience-components.test.ts`.

## 2026-09-27 — click-stream float: the customer journey

Marc wants the journey beat of the Analytics film to feel different from the
rush: "the mouse is sort of floating through the air, up and down, and it
finds a landing page, click; it finds an email, click; it finds a social
post, click; it finds an ad, click."

- **`layout: "float"`:** the stops and the stream sit in a 3D field inside
  the region. Pieces are scattered wider than the region at different
  depths, with slight tilts and a slow seeded bob. Far pieces sink into a
  haze of the canvas colour (`fog`), so depth reads without making anything
  transparent. The camera travels from stop to stop and breathes out a
  little on the way. Each stop comes forward, flat, to the same fit box the
  strip uses, so the click, the target and `data-last-target` work exactly
  as before. The cursor moves between targets on a cubic arc, bowing over
  or under the straight line and alternating, and settles on the target
  before the click. The default stays `strip`. Its every style was compared
  against the previous build at 10 fps and is identical.
- **The schedule is the same formula.** In float, `arrive` is when the stop
  lies flat and `leave` is when it starts to recede. Float reads calmer with
  longer travels (`travel: 0.6, last_travel: 0.4`). The default travels are
  the strip's and are unchanged.
- **The first frame is defined.** With `start: "drift"` the field is at
  opacity 0 at `at`, so the region is empty. With `start: "burst"` every
  piece sits at `burst_from` at scale 0 and flies out to its place, for a
  join from a word or a dot.
- **Captions and drops (both layouts).** `stops[i].caption` puts a label on
  a white pill at the stop's top-left corner while the stop holds. `drops`
  are system events from outside marketing: a logo tile ("Meeting booked ·
  Calendly") pops in, holds for `drop_hold`, then flies the chip's arc to
  `chip_to`. It lands at `at + chip_pop + drop_hold + chip_travel`, published
  as `data-drop-land-times`. By default a drop pops in on the band away from
  the target clicked nearest in time: the first placement landed one on top
  of the cursor.
- **Hand-offs:** `data-click-points` gives each target's centre at its
  click, in box fractions.
- **A bug the look pass caught:** the float entrance read a variable that the
  zoom end declares again later, so with `end_mode:"zoom"` every piece's
  position was NaN until stop 0 arrived. It is renamed, and the burst test
  runs with the zoom end.
- **Test:** `test/relay-click-stream.test.ts`: the float schedule matches
  the formula; each stop is flat in its fit box with the cursor tip on its
  target before every click; the path between targets bows off the chord;
  captions are fully in during holds and gone mid-travel; every chip and
  every drop lands centred on `chip_to` at its time, in both layouts; the
  float zoom end; the burst first frame; no page errors.
## 2026-09-27 — The product pages load their own font again

The Quotient mockups (report, campaign, app shell, chat, social) load Inter
with `@import url(...)` at the top of their own `<style>`. The assembler
concatenates every component's styles into ONE sheet, so the import landed in
the middle of it, and a browser ignores an `@import` that is not at the top:
every captured product page rendered in the system fallback font. Found while
rendering the Analytics screens for the Quotient Analytics film.

- **Rule:** `hoistCssImports` (scene-assembler) lifts every `@import` out of
  the `<style>` blocks into a `<link rel="stylesheet">` in the head, once per
  URL, on both assembly paths. Script text is never touched.
- **Test:** `test/css-import-hoist.test.ts`.

## 2026-09-27 — type-relay: the words of a relay film

In a relay film every beat is carried by an object, and the type beats had
no piece of their own: no type card could come out of the shape before it or
turn into the shape after it. `wordmark-squeeze` already turned one word
into a pill. `type-relay` (titles) does the same for any card of 1-3 lines.

- **What it does:** the words come out of an object and turn back into one.
  With `from`, frame `from.at` is exactly `from.shape`: a feed row, a pill, a
  dot, or the whole frame after a flood. The shape morphs onto the accent
  word, pulls off it to the right, and the other words radiate out of it.
  `to` hands the words on: `squeeze` condenses the block like an accordion
  into `to.shape` and ends exactly on that box; `flood` grows the accent
  word's box to cover the frame; `lift` and `scatter` clear it.
- **The geometry is published:** the word boxes depend on the face, so the
  root carries the measured boxes (`data-word-boxes`, `data-text-box`,
  `data-accent-box`). They are re-measured if Geist lands after the build.
  The sizes are fractions of the box's shorter side, so a 9:16 card wraps
  inside its box instead of shrinking.
- **Worth knowing:** the morph does not dissolve with a fade. A fade left a
  lavender ghost box behind the accent word, and a crossfade is on relay's
  banned list. It wipes off the word instead.
- **Test:** `test/relay-type.test.ts`.
## 2026-09-27 — screen-flash: a carousel that flashes one screen at a time

A product launch asked for "a moving carousel that flashes one screen, goes
back into the carousel, and flashes the next thing". `screen-flash` (media)
is that piece, for relay films.

- **What it does:** 4-10 screenshots stand in a carousel that never stops
  moving: a ring seen slightly from above (a wheel in a tall frame) or a
  receding rail. On each cue the front screen lifts out and fills the frame
  (`flash_fit:"full"` is exactly the component box; a fraction keeps a
  margin), holds, and drops back into its slot while the carousel keeps
  turning.
- **The screen due next is exactly in the front slot as it lifts.** The
  carousel's position is a monotone spline through those moments, so it only
  ever turns forward, and it speeds up when the schedule does. An explicit
  `index` makes it turn to that screen.
- **No screen slices through another.** Each card is its own flat
  perspective projection with one shared vanishing point, and the depth
  order is a z-index sort. In a shared 3D scene (`preserve-3d`), the lifting
  screen would cut through its neighbours on its way to the frame. Measured
  at 30 fps: no frame-to-frame spike anywhere in a five-flash cycle.
- **The schedule is published:** `at` is the arrival (the hit on the beat).
  The root carries `data-flash-times`, `data-return-times` and
  `data-settle-time`. The helper's formula is in the schema.
- **Joins:** enter from a point (`from`), collapse into a point (`to`), or
  `end:"full"`, where the last screen stays full-frame for the next scene to
  open on.
- **Test:** `test/relay-screen-flash.test.ts`. It checks that the flashed
  screen covers the box within 2 px, that all N are back after each return,
  that a seek out of order renders the same frame, the rail, and 9:16.

## 2026-09-27 — The feed a relay scene opens on: rows that were already there

The Analytics film lands six clicks in Sarah Chen's feed live, then the
purple flood carries the newest row into the NEXT scene: her full person
page. That page has to open with the five earlier rows already standing and
land only the sixth. An event at `at: 0` animates in (height 0 to full over
0.45 s), and a negative `at` put the tween at a negative position, which
shifts the whole GSAP timeline: the scene's clock ran 1 s long.

- **Rule:** an activity event with `at < 0` is already in the feed at frame 0
  (no landing, no wash, its day header standing). Events at `at >= 0` land as
  before. It is set in `shared/activity-feed.js`, so the person and company
  pages both have it.
- **Worth knowing:** a component that enters with a slide (`slide-*`, scene
  at least 2.5 s long) is CARRIED: its own clock runs `CARRY_LEAD` (1.0 s)
  ahead, so its entrance has already happened when it arrives. A feed that
  slides in and lands rows on cue needs each `at` set 1.0 s later than the
  scene time. That behaviour is deliberate and stays; it is written down here
  because it cost a measurement to find.
- **Test:** `test/audience-components.test.ts`: rows with a negative `at` are
  standing at t=0, the scene's own event is still at height 0, the clock is
  not shifted, and the event lands by t=2.

## 2026-09-27 — click-stream: the clicks that fill the feed

The Analytics film needs a person's clicks to arrive in their activity feed.
`click-stream` (media) is the piece that makes them.

- **What it does:** web content rushes past inside a `region`. It stops on
  each piece, the cursor clicks that piece's `target`, and each click throws
  a purple event chip that lands exactly at `chip_to`.
- **The schedule is a formula:** the holds shrink geometrically from
  `first_hold` to `last_hold`, and so do the travels. The component publishes
  its times on the root, because the film times the feed rows to the chip
  landings. `times` overrides the formula.
- **The end:** `end_mode:"zoom"` covers the region with the last stop and
  holds it there, with the cursor on the target. `data-last-target` is that
  target's box, so the flood can start from it. The formula for computing it
  from the data alone is in the schema.
- **Test:** `test/relay-click-stream.test.ts`.

## 2026-09-27 — A picture a relay join can land on

Building the Quotient Analytics relay film, the join from the wall's one email
to the click scene (both the same full-frame image) came out 17 levels apart
on average: the click scene opened blank.

- **The `image` component faded in over 0.6 s** from scene start, and a timed
  one started invisible and drifted. `entrance: "none"` stands from frame 0,
  with no drift unless `drift: true`.
- **Its picture is a CSS background, and the capture waits only for
  `<img>`s**, so a scene opening on it could render its first frame before
  the picture painted. The component now also loads the same URL through a
  hidden `<img>`, which is waited on and fills the cache the background
  paints from.
- **`quotient-report` takes `at`**, which shifts its whole entrance. A flood
  contracts into its first KPI card, so the performance starts under the join.
- **The motion probe** (`get target:'motion'`) counted only text, svg, img,
  video and canvas as content, so it called the image component "never
  visible" once its only `<img>` was the hidden preload. A CSS background
  picture now counts, and `aria-hidden` helpers are skipped.
- `test/relay-image-join.test.ts`. After the fix every join in the Analytics
  film compares equal to within a few cursor pixels.

## 2026-09-27 — Music clips: one song, two clips (and Studio plays the trim)

Marc wants the Quotient Analytics launch film on "the exact music" of the
develop. film. The song is Mixkit track 1077 (found by fingerprinting
Mixkit's catalogue against the film's audio: 0.86 correlation against 0.17 for
everything else). The film plays it from 17.9 s and repeats one bar in the
breakdown (at 23.5 s film time the song jumps back 2 s).

- **`duration` on an audio track** plays only that many seconds of the
  source after `trim_start`. The mixer already had it; the type, the three
  render mixes and the audio tool now carry it. A clipped track fades out at
  its own end, not the film's.
- **Studio played every track from source 0.** It ignored `trim_start`, so
  the develop. rebuild previewed the wrong part of its song. It now plays from
  the trim, for the clip's length, and draws the lane segment at that length.
- `test/music-clips.test.ts`: a clip is silent past its end; every layer
  carries the field.

## 2026-09-27 — Relay v2: the continuous take, with "develop." as the reference

Marc, on the "develop." launch film (x.com/twoclipping/status/2103835273813496100):
"a better example of the new grammar we just created ... Let's modify the relay
grammar to reflect this video and add any components or concepts we need to
recreate this video with megamedia. Then recreate it as our validation." Then:
"make this the reference video for relay".

- **The grammar** (`SPEC-relay.md` v2; director, storyboard contract, server
  instructions):
  - The continuous take is relay's default: 3-7 scenes, zero cuts.
  - Scenes join on identical frames: the same full-frame photo, or a flood
    to black that contracts into the next scene's first shape.
  - A cursor drives every change, something happens on every beat, and the
    film loops.
  - The punctuated oners (Cosmos) stay for claim-slam briefs. The relay
    scene band is now 3-14.
- **The locked camera** (`scene.locked_camera`):
  - The problem: every assembled scene drifted (Ken Burns to scale 1.03)
    over an ambient dot layer. A scene's last frame never matched the
    next's first, and the dots are the particles the reference bans.
  - Locked drops both; `camera_moves` still play.
  - The build stamps it on relay scenes, and `add` / `update` take it.
- **Ten pieces** (`SPEC-relay.md` kit table):
  - `wordmark-squeeze`, `iris`, `photo-unfold`, `glass-relight`,
    `glass-lockscreen`, `desktop-stage`, `print-shop`, `status-morph` and
    `framed-print` are new.
  - `color-flood` gains `mode:"flood"` / `"contract"`.
  - Four parallel builders made them against a shared geometry contract.
    Two were stopped mid-way by a session interruption; their work was
    complete and passing its tests, and was finished and integrated here.
- **Music:**
  - The audio tool takes `trim_start`, so a drop lands on the film's beat.
  - `jamendo:<id>` sources download again: the branch tested `!source`
    after `source` was already set to the id, so it never ran.
- **A hand-built film renders:** `render` refused any `draft` project with
  "needs a storyboard first", but a film made scene by scene with `add` never
  gets a storyboard. A draft with scenes now renders; an empty draft still
  asks for a storyboard.
- **The rebuild** (`proj_790dc4fa`):
  - 5 scenes, 28.3 s on a 123 BPM bed, with every reference time scaled by
    120/123.
  - The four joins and the loop are equal to within a few cursor pixels in
    local stills.
  - Two timing rules came out of it:
    - A component's default times are the reference's 120 BPM offsets, so
      on another tempo every `*_at` must be written.
    - A scene's last move must end a frame before the scene does. A zoom
      still finishing on the last frame left a visible jump at the join.
  - Not reproduced: the reference's hands, its breakdown (the bed has none
    under the wall), and its motion blur (a render-time subframe blend).

## 2026-09-27 — The take: a fill light, a blur amount, and a status line that says what is happening

Marc on his booth take for the Instagram ad (proj_4dfaa63e): "The dark side
of my face looks sunken and I have bags under my eyes." The correction was
not the cause. It had applied a 3% white balance and a 0.03 curve. It was
the light: a high key from one side and no fill. Then, in Studio, after
moving soft look to 80 and background to blur: "I wonder if it actually
worked ... I'm starting to wonder whether the inspector is hooked up to the
back end." It was hooked up. The blurred copy landed 6 minutes later, and
the re-grade had run. Nothing on screen said so. And: "can I get control as
to how much the blur is?"

- **Fill light** (`take-studio.ts` `faceFillGraph`, in the grade's one
  encode between the correction and the soft look; `gradeChain` composes
  them):
  - A lifted copy of the frame is laid back through a mask.
  - The mask is a feathered ellipse around the detected face, a little
    larger and lower so the cheeks and jaw are in. It is multiplied by a
    luma band, so the skin's shadows get it and the lit cheek, pupils,
    brows and beard do not.
  - The mask is computed at a quarter of the frame's size.
  - Strength runs 0-1 on `take.fill`. Absent means 0.5, the level of the
    side-by-side Marc saw. It is on for every take, including a re-grade of
    an old one. 0 is off.
  - It never runs on a guessed face.
  - Checked through the real encode on his frame; a pixel test pins shadow
    lifted, lit skin and wall untouched, and off returning the original
    byte for byte.
- **Blur amount**:
  - `matteBlurRadius` now spans 5 px (light, the room still reads) to 32
    (deep) at 1080 wide; the 0.6 default is about what shipped.
  - `take.blur_strength` holds the setting. `POST /api/speaker-background`
    takes `strength`, and a new amount re-makes the blurred copy. The old
    copy plays until the new one lands.
  - A grade's re-matte keeps the take's own amount.
- **What the take is doing** (`core/take-jobs.ts`,
  `GET /api/take-status/{t}/{p}`):
  - The grade and the matte report to an in-memory board: running or
    waiting, with the matte's frame progress (every 25 frames, the pass
    counted as 90%).
  - A failure is left on the take as `take.job_error` until that kind of
    job next succeeds.
  - In Studio, the speaker's inspector shows "Applying the look (soft 80 ·
    fill 50)… 1:05" or "Blurring the background… 42%", then "Done", or the
    failure with a Retry. It polls every 2.5 s only while something runs.
  - A re-made blur copy at the same url now reloads the preview, as a
    re-grade already did.
- **Studio dials**: **fill light** (on/off + 5-100) under soft look, and
  **blur amount** (0-100) when the scene's background is blur.
  `edit_speaker` `look` takes `fill`.
- **Found live on the first try, fixed the same day.** Marc: "As I'm
  changing the blur levels, I don't see the actual thing changing." He also
  saw the speaker lane striped as "take needed". Three causes:
  - **A stranded clip.** A re-grade drops the take's copies, but it left
    scene 1's clip on the dropped blur copy. No take owned that file, so
    the scene read as needing a take, and nothing asked for the copy again.
    - The grade now puts clips back on the raw take first.
    - `takeOwns` owns a copy by its NAME, so a project already stranded
      heals on its next sync.
  - **Dropped requests.** A matte asked for while one runs was dropped
    (`queueTakeMatte` returned false). It now waits and runs next; waiting
    requests merge, and the newest blur amount wins.
  - **No feedback for minutes.** A new blur amount takes minutes to make.
    `POST /api/blur-preview` now mattes the ONE frame on screen at the new
    amount, the same model and graph as the copy, in about 0.7 s (5 s the
    first time, while the model loads). Studio lays it over the speaker
    video until the new copy lands or playback starts.
  - The light end moved from 3 px to 5, because 3 read as no blur at all.
- **The progress moved to the pill at the bottom.** Marc: "that indicator is
  sitting inside the inspector ... it's pretty hidden. We should have it
  showing up in that little notification at the bottom and have it stay
  there until it's done, to remind the user that there's a process
  happening in the background."
  - `#job-pill` sits where the toast lives. It lists every job on the
    film's takes: what it is, the scenes it covers, the %, and the time
    elapsed. A bar along its bottom edge fills with progress. A note says
    "edits to this take wait their turn".
  - It stays until the work ends, then turns green with "Done" for a
    moment. A failure stays red with Retry and Dismiss.
  - Toasts stack above it.
  - A film opened while work is already running shows the pill from the
    start.
  - The inspector's status line is gone.
- **The new version now plays.** Marc: "I just changed the fill light and
  it did not update the video in Studio after it was done." On the server
  it had worked: fill 0.85 applied at 04:03, and the new blurred copy
  landed at 04:08. But the take and its copies are re-made in place at the
  same url, and the browser's video kept what it had.
  - Studio's speaker urls (`takeVersioned`) and the composite's speaker
    refs now carry `?v=` set to the grade's time, plus the blur amount for
    the blurred copy. So every version is a new url.
  - The asset route matches the path and ignores the query.
- **The fill's range, widened.** Marc at fill 85: "it doesn't seem to be
  doing anything". The files showed the fill applied, and the processed
  take was clearly lifted against the original. But on the dial, 0 to 50
  to 100 was a small change.
  - The curve is now 0.2 -> 0.29 and 0.45 -> 0.55 at 50, and 0.38 / 0.65
    at 100.
  - The band reaches a little higher (186/74).
  - The lifted copy is smoothed too (bilateral scaled by strength), because
    a bag is a shadow and a texture.
  - Checked on frame 3 s of his original at 0, 50 and 100.

---

## 2026-09-27 — The remote booth: a way back to Studio, and the camera's bitrate

Marc's first real pairing worked ("worked really well. amazing"), and it
surfaced three things.

- **No way out.** "Once I am in this screen on my laptop I have no way to
  get back out to the film I was working on. That giant list of todos is
  still here."
  - The control screen's film drawer (every film still owed a take) is
    gone.
  - In its place: **← Studio** goes back to the film, and a scene picker
    covers the film's own scenes.
  - Another film is picked in Studio, as on the phone. **Across the room**
    now opens the booth in the same tab rather than a new one. The stored
    session rejoins, the link's film wins, and the phone follows.
- **3024×2160, not 3840×2160.** The laptop pill showed what iPhone Safari
  gives for a bare 3840×2160 ask. The request now carries the film's
  `aspectRatio` too. Whether iOS then picks true 4K is confirmed on the
  next pairing.
- **3K recorded at 12 Mbps.** The bitrate rule gave 24 Mbps only when the
  short side reached 2160, so every in-between crop fell to 12. It now
  follows the pixel count: 12 Mbps at 1080p, about 18 at 3024×1700, 24 at
  4K.

---

## 2026-09-27 — Films on the phone: a link to the library, not a sheet in the booth

Marc, on the booth's Films sheet: "I don't need a film button that only
shows me unrecorded film." He wanted the phone Studio to open on a Films
link that shows every film as a card, like the desktop, where a tap opens
that film's phone Studio.

- `studio-phone.ts`: **← Films** sits at the top and goes to
  `/library?tenant=&token=`. The library's cards already open `/studio`,
  and a phone already gets the phone view there, so no new page was
  needed. The link is set before the missing-project check, so a bad link
  still has a way out.
- `library-app.ts`: at phone width the search field takes its own row. It
  had been squeezed to a sliver beside Select.
- `take-page.ts`: the Films sheet is gone, along with its buttons on the
  ready, review and done screens. The booth stays on one scene again.
  `/api/booth-films` stays for the remote booth's control-screen picker.
- Checked in a phone-sized Chromium: Studio → Films → a card → that film's
  Studio.

---

## 2026-09-27 — The remote booth: record from across the room, pair once, move between films

A wide 16:9 film shot 6-10 ft back breaks the booth's three assumptions.
Nobody can read a phone from 8 ft away. The rear camera is the better
camera, but its screen faces away from you. And nobody can reach Record
from their mark. SPEC-remote-booth.md (approved by Marc) splits the job:
the phone is only the camera, and a big screen is the prompter and the
remote. Marc added one thing to the spec: "Sometimes I have the rig set up
and I want to move from one recording to another between films. I have to
remove the camera from the stand and then scan the QR for each." So a
session belongs to the tenant and the device pair, not to a film.

- **Relay** (`core/remote-booth.ts`, glued in `ws.ts`): the existing `/ws`
  server gains a `remote-booth:*` family. Until now the socket carried no
  identity. It is now authenticated at the upgrade with the HTTP token.
  Membership uses `tenantAllowed`, the same decision core the HTTP choke
  point uses. A retarget reads the project in the SESSION's tenant. A
  routing table relays each message only from the role that may send it,
  and only to the other device. A session has a 4 h idle limit. The
  control screen keeps the session id in localStorage, so a reload, or a
  second Studio tab, rejoins it. After a server restart the control screen
  re-registers its id.
- **Pages** (`remote-booth-page.ts`): `/remote-booth` is the control
  screen: a QR until a phone pairs, then the preview with the booth's oval
  and light check, the film + scene picker, the large prompter, Start/Stop
  with a 3-2-1 on both devices, upload progress, review and Keep/Retake.
  With no phone paired, it runs the prompter and timer alone and can
  upload a file. `/remote-camera` is the phone's page: the rear camera,
  ideal 3840×2160 then 1920×1080 at 30 fps in the film's orientation. It
  records locally at 24 Mbps at 4K and 12 below, uploads with retries, and
  on Keep calls the booth's own `POST /api/take` with `capture: 'remote'`.
- **Films from the phone**: the arm's-length booth's ready, review and done
  screens get a Films sheet (`GET /api/booth-films/{tenant}`,
  `core/booth-films.ts`: the person-carried films, owed-a-take first). A
  tap re-points the page (URL, script, frame) and keeps the open camera.
- **Shared code instead of twins**: the prompter's timing and karaoke
  moved out of `take-page.ts` into `core/prompter.ts`, which both booths
  inline verbatim (the `LIGHT_CHECK_JS` pattern). The light check gained a
  shot size (`close` is unchanged; `medium` 0.62, `wide` 0.36 of the face,
  with the eyes rising to 0.30 h and 0.25 h).
- **Studio**: a camera take gets a new source, **Across the room**, on the
  desktop only. It opens the control screen for that scene in a new tab.
- **Measured**: a two-page Chromium test with a fake camera, paired through
  the real relay. The fake camera delivered 3840×2160 at 20 fps to the
  ideal-4K request. The phone recorded the raw track (its aspect matched
  16:9) at 24 Mbps. The take uploaded (>1 KB webm) and Keep attached with
  `{capture: 'remote', scene_index: 0, background: 'room', look: 'soft'}`.
  A retarget to a 9:16 film re-opened the camera, and the preview became
  180×320. A socket carrying another tenant's token is refused on join,
  over a real socket as well as in the hub. What real phones deliver is
  unmeasured until Marc's first wide take. iPhone Safari may cap at 1080p
  and has no exposure lock; both pages say so and point to the Upload
  fallback for true 4K.

---

## 2026-09-26 — The studio correction: every booth take lands colour- and exposure-corrected

Marc's latest test take, measured from frames: the lit cheek R/B ~2.3
(the key panel on its warm setting), the shadow cheek ~1.55 and the wall
~0.98, both neutral. The wall's luma was ~158, as bright as the face
(~130-168). Takes were never colour- or exposure-corrected. The soft look
only smoothed them, and its base made them warmer.

`core/take-studio.ts` adds a deterministic correction. Every take now goes
through `queueTakeGrade` on arrival, soft or natural, and the correction
runs in the same encode ahead of the soft look.
- MEASURE (`measureTake`): 8 frames at 160 px wide, rgb24 into Node. The
  face comes from the take's own pico detection (`take.face`). Without one
  it falls back to an assumed upper-middle ellipse. Either way a skin-colour
  mask decides which pixels count. The measure records frame and skin luma
  percentiles and the skin's lit and shadow halves, split BY SIDE. A luma
  split mixed lips and beard into "shadow" and read 2.20 vs 1.98 on Marc's
  take; the side split reads 2.36 vs 1.69, which matches his numbers. The
  background cast is the median of the near-neutral pixels well outside
  the head.
- CORRECT (`studioGradeFilter`, pure): stats in, ffmpeg filter out.
  (1) White balance from the background, luma-preserving gains, each
  clamped to ±15%. It has a skin guard: gains that would turn the face
  magenta are scaled back. On take-d the beige wall asked for blue +15%,
  and the guard scaled that to 37%.
  (2) A warm key is taken off the skin only when the lit half is ≥1.12x
  warmer than the shadow half. One neutral light gives both halves about
  the same R/B, and a darker skin tone is warm on both halves, so neither
  triggers it. The fix is a hue-keeping desaturation toward luma, done
  through `selectivecolor`'s reds range (absolute). A neutral wall at the
  same brightness has no chroma and is not touched; a highlights/midtones
  colour balance would have shifted it. The lit half goes to shadow ×1.1.
  The pull is capped at 45%, each c/m/y at 0.5, and the shadow half never
  goes under R/B 1.3. A straight red-down/blue-up turned his hands pink,
  which is why it desaturates instead.
  (3) Exposure brings the face median to the nearest edge of 0.45-0.60,
  clamped to ±0.5 stop. The curve is pinned at 0 and 1, there is no lift
  when more than 2% of the skin clips, and the face's p95 stays under 0.96.
  (4) Contrast is only the lower half of an S (shadows deepen, 0.6 and up
  stay put). A full S lifted the face and the already-bright wall. There is
  no background pull-down, because that needs a mask. A clean take returns
  `"null"`, and a natural take with nothing to fix is restored byte for
  byte.
- Measured on IMG_2755: lit cheek R/B 2.37 -> 1.90, shadow cheek 1.70 ->
  1.50, whole face 2.12 -> 1.77. The wall stays at R/B 0.99 (luma 158 ->
  157) and the face median goes 152 -> 155.
- HDR: `probeTake` reads HLG/PQ off the stream, and `sanitizeTake`
  tone-maps to SDR bt709 before any reframe. The tone map is zscale (every
  input property stated) with mobius at npl 203, BT.2408's reference white.
  On an SDR clip taken to HLG and back, mean rgb went 133.5 -> 130.5 with
  mobius, 87 with hable and 122 with reinhard. Without zscale, a
  `colorspace` + lift curve fallback runs. On that round trip the naive
  8-bit re-encode dropped chroma 31.7 -> 18.7 (washed out); the tone map
  kept 30.6.
- Control: `take.correct === false` turns the correction off, and absent
  means on. It is set by `edit_speaker` `look` with `correct: false|true`,
  `POST /api/take-look {correct}` or the booth body `correct: false`.
  A re-grade keeps the take's setting and reuses `take.grade.measured`,
  since the kept original never changes. `take.grade` also holds the
  applied gains, pull, stops, curve, notes and filter. The raw take is
  never modified: every grade runs off `.<name>.ungraded.mp4`.
## 2026-09-26 — The booth checks the light before the take

A manual review of Marc's latest booth take, measured from its frames,
found three lighting faults he could not see from behind the phone: the key
panel on WARM in a daylight room (lit cheek R/B ~2.3, shadow cheek and wall
~1.0-1.5), a wall as bright as his face (luma ~158 vs a face of ~130-168),
and no rim light. The booth now catches the first two itself.

- **Light check** (`src/core/light-check.ts`, inlined into `take-page.ts`).
  Record now opens the camera on a PREROLL: a face oval with an "eyes here"
  line on the upper third, and a card with at most three plain-English tips
  (or a green "Light looks good"). **Start recording** rolls the count-in
  and is live from the first frame, so the check never blocks. The x hides it
  for the visit (sessionStorage, try/catch), and later takes go straight to
  the count-in as before. A badge brings it back.
- **Measured, not guessed.** The frame the screen shows is sampled 2x a
  second at 160px wide. The face is the inner 70% of the oval, the
  background is the top band outside the head, and the numbers are smoothed
  over ~1.5s. Priority: dark (face luma < 70), then colour, shine (> 3% of
  face pixels > 245), wall (bg >= 0.9x face; measured 1.06x), flat
  (|L-R|/max < 0.12; the measured 168/130 is 23%).
- **Colour is read two ways, because skin is warm.** The shadow cheek read
  1.5 against a wall of 1.0 under matched light, so a "face R/B > 1.4x the
  wall" rule would flag every correct setup. Face vs room fires at 1.75x.
  The main signal compares the face with itself: halves more than 1.3x apart
  on R/B (measured 2.3/1.5 = 1.53x), which does not depend on skin tone.
  Bluer than the room (< 0.95x) and green (G/((R+B)/2) > 1.1x the wall) have
  tips of their own. Rim light is NOT measured: it needs a person mask the
  booth does not have live.
- **One source, two runtimes.** The functions are written once, as ES5 in
  `LIGHT_CHECK_JS`. The page inlines that string, and the module evaluates
  the same string for Node, so the tests run the phone's code (no twin to
  drift, unlike `MAP_SOURCE_TIME_JS`).
- **12 Mbps** (was 8): at 8, a 1080x1920 30fps take from iOS bands skin and
  wall gradients.
- **Exposure/WB lock**: 1.5s after the camera goes live, once the check is
  green, hidden or the count-in starts, `applyConstraints` freezes exposure
  and white balance at the metered values. It does this ONLY when
  `getCapabilities()` lists the modes (Chrome on Android, some desktop-Chrome
  USB webcams), and it carries the track's own constraints so the resolution
  stays put. iOS Safari exposes neither mode, so nothing changes there.
  Failures are swallowed.
- Tests: `test/booth-light-check.test.ts` (the measured case, synthetic
  frames, and a fake-camera browser run covering hide, lock and 12 Mbps).
  The prompter test in `take-page.test.ts` now taps Start recording.

---

## 2026-09-26 — Morph v1: one component born from another's box

The relay grammar hands off through coordinates, which only works for the
pieces built to meet (a dot that grows into the bar). Every other pair fell
back to a fade: the object ending one beat vanished and the next one
appeared somewhere else. Morph v1 is the smallest part of the parked
handoff engine that fixes that, exactly as the review settled it: an
ENTRANCE effect with a source, inside one scene.
`enter: {effect: "morph", from: "A" | "A.anchor", at, duration, ease}`.

- The wrapper starts on the source's box (FLIP: translate plus non-uniform
  scale from the top-left) and travels home. The source fades out over the
  first half, unless it has its own exit. An anchor source hides only that
  part.
- Scaled content smears, so the target stays hidden until halfway. A skin
  (a sibling in the source's fill and radius, on the same transform) carries
  the first half, and the content dissolves in as the skin dissolves out.
- Boxes are LAYOUT boxes (offsets), not client rects: the camera rig and
  the ambient push transform both wrappers alike and cancel. An anchor is
  read relative to its wrapper and divided back by the wrapper's
  client/layout ratio. Measured at the morph's first render, like the
  camera's anchored moves.
- One implementation (`wrapperChoreoScript`) serves the scene render and the
  Studio composite. `from` survives every layer that used to strip keys:
  the add/update/board zod schema, the authored builder's `normalizeAnim`,
  the storyboard JSON schema, recipes (`in_from`), and Studio's inspector.
- A missing source fades in and warns once, and never throws.
- RELAY FILMS tells the writer to prefer morph for any other pair.

Measured in Chromium (`test/morph.test.ts`, 1920x1080, seeking the master
the way the capture does): at `at` the target's box sits on the source's
within 3 px, under the camera's push. Halfway it is between the two. At
`at + duration` it is home, opacity 1 and unscaled, with the source hidden.
Seeking back to before `at` restores both. The composite does the same on
namespaced ids. The anchor case (`verdict-scorecard.number`) starts on the
tile's box, in the tile's dark fill.

## 2026-09-26 — The relay grammar; the Cosmos rebuild as one oner

Marc watched the first rebuild and was right: "everything's sort of just
their own little separate scenes. And then it just transitions to a new
scene." The object handoffs happened only inside scene B, and every
boundary after it was a hard cut that reset the bar, the images and the
dot. Stills matched frame for frame, but a still can't show a cut.

The rebuild now runs 1.5-19.5 s as ONE 18 s scene. Scenes b, c, d and e
merged, and c, d and e were deleted with his OK. The search bar is one
component for the whole shot: it grows from the logo's dot, types, submits,
rises to the top at 85% and holds while the fly-through lands as the
results grid. Its colour chip drops the dot that floods the frame, and it
re-queries as the image search. The close merged too (l and m): the sphere
collapses to a point, the logo assembles out of it, and the logo's dot
becomes the button. The project is now 13 scenes, still 39.5 s, and the
server layout confirms the bar at the top from 9 s to 17.5 s. PR #998 added
what this needed: search-bar `grow` and `to_y` `scale`, and cta-card
`actions_at`.

Marc then named the pattern: a through-line cut, "each object from the
previous scene is the start of the next, or a single component like the
search box creates a throughline". It is now a grammar, `relay`
(SPEC-relay.md). It has two moves, the handoff and the through-line. A film
is 1-3 oners with hard-cut type punctuation between them. The handoffs are
coordinates between library pieces, so the grammar is component-first
(creativity 0.15). Every cut is hard, and beats of 1.5 s or less land
`settled`. The first build of it taught one law, written into the contract:
a through-line that travels needs a box spanning its whole path. The
component wrapper clips, and the bar vanished the moment it rose.

## 2026-09-26 — The Cosmos recreation: the input test

Marc: "see if you recreate the Cosmos video. That input test that we achieved
our goal." Test film `proj_9c829aa3` ("Cosmos recreation (component test)",
16x9, 39.5 s, 17 scenes) rebuilds the 39.5 s promo from library components
only: no codegen, 41 Pexels stand-ins for the promo's images. Checked the
way Marc's rules require, without rendering: every scene was stilled in a
local harness at the original's beats (29 frames, original beside ours) and
tuned over three passes, then written with `add`/`update` and confirmed by
`get target:'layout'`. The stored scenes match the tuned data exactly.

What matched: every beat has its counterpart, and each handoff happens
through an object, as in the original. The wall spirals into a point, the
point becomes the logo, and the logo's dot becomes the search bar. A colour
dot floods the frame and pulls back. A keep-only step frames the red set. A
scatter pulls into a sphere, then the close.

Found and fixed while building it (this PR):
- cta-card clipped "Sign up for Cosmos": a squeezed flex item never shows as
  overflow, so the fit loop missed it. The actions no longer shrink, and
  `actions:'stack'` puts the secondary link under the button.
- The CTA button's glow was always the brand colour, which put a blue halo
  under a black button. It now follows `button_color`.
- dot-logo's tagline fade-in could outlast the collapse and linger under the
  moving dot. `formed:true` cuts onto a standing mark (the close).

Still apart: the search bar grows out of its dot over about 1.2 s, against
about 0.5 s in the original, so that beat runs about half a second late. A
`grow` duration on search-bar would close it. The original's camera also
drifts in on the search bar; ours holds still.

## 2026-09-26 — The Cosmos pieces: swarm, dot handoffs, flood, filter grid

Marc shared Zsolt Kacso's Cosmos promo (a 40s oner, HyperFrames + Opus 5.5)
and asked for everything it showed that we lacked, then a recreation to test
it. Built and measured in stills (`test/cosmos-pieces.test.ts`):
- **`image-swarm`** (threed): one set of real images moving between
  formations in CSS 3D:
  - wall, which rises in and tilts back;
  - cluster and point, the swirl-collapse;
  - scatter;
  - sphere and orbit, spun with each image counter-turned to face the camera;
  - flythrough, a camera dolly through a depth tunnel;
  - grid, a landing where the rest fly off.
  Positions come from a seeded hash. Measured and fixed along the way:
  - the flythrough started every image beyond the far plane, so nothing
    reached the lens;
  - the orbit read as noise until the spin layer was nested inside the tilt
    (`rotateX(tilt) rotateY(spin)`, not the reverse).
- **`dot-logo`** (titles): a dot ring assembles out of a point, types its
  wordmark, collapses to one dot, and the dot travels. The travel is turned
  into the ring's local frame; it had landed 115px off its mark.
- **`search-bar`** (ui-mocks): grows from a dot at its own centre, cycles a
  placeholder, types, takes a colour or image chip, bursts on submit, and
  slides to the top. The caret blink and chips are timeline-driven and
  scrub-safe. It's centred with GSAP percentages; a CSS translate was baked
  into pixels at the first width, so the dot grew from the wrong place.
- **`color-flood`** (effects): a dot drops and floods the frame with a
  contrast-picked label, then retracts.
- **`filter-grid`** (data-viz): a segmented control drives a grid:
  - blur puts a pill over the flagged tiles;
  - hide takes them out and FLIP-reflows the rest;
  - keep-only sends the rest flying and frames the survivors.
- **Small pieces**:
  - `kinetic-text` gets `entrance:'focus'` (per-word blur to sharp, in place);
  - `image-graph` (related images on drawn lines);
  - `collect-board` (the count ticks as saved images land);
  - `image-scan` (brackets, a Researching chip, images swapping).
- All of them skip the tall-frame phone zoom, since each sizes itself;
  `color-flood` is a non-surface overlay. SPEC-metamorph has an addendum.

## 2026-09-26 — The newest image model; cutouts without Veo; tilted stickers fit

Marc: "are we using the latest OpenAI image model?" No: every image call was
on gpt-image-1 (April 2025). The key's /v1/models listing showed 1-mini,
1.5, 2, and two 2.5 variants from September 2026. The same chimp prompt went
to each: every 2.x model drew richer art with a clean transparent ground.
gpt-image-2.5-flare was the fastest (~12s; gpt-image-2 took ~45s).
- `DEFAULT_IMAGE_MODEL` (`media/image-gen.ts`, overridable with
  `MP_IMAGE_MODEL`) is now used everywhere an image is drawn: stickers, scene
  hero images, the image API. The house set was redrawn with it.
  `ensureStickerLibrary` re-copies a house file whose size changed, so a
  server that already holds the old set picks up the new one.
- `generate_clip mode:'cutout'` no longer renders an 8-second Veo clip and
  keys a green frame; the image model draws the sticker directly (~15s). The
  contract is unchanged: a job and a `*-cutout.png` brand image for the motif
  resolver. `cutoutSubject` strips a prompt written for the old route
  ("...on a plain solid green background, static shot") back to what to
  draw. `processClipToCutout` is deleted; `keyStillToCutout` stays for the
  sky world.
- An image sticker fits its box at its tilt plus the entrance's 6-degree
  over-swing. Measured: the Instagram ad's chimp at -8 degrees ran 23px out
  of its box.
- Test: `test/sticker-library.test.ts`.

## 2026-09-26 — The house sticker library, stickers on demand, sticker rain

Marc: "am i supposed to like go out and find all these stickers and
stickify a bunch of things or is there like a library somewhere". He wants a
stack of money on "money" and a little chimp for MailChimp (never their
logo). The monkey in the Instagram ad was the emoji on a stamp. Asked for
all three pieces:
- **House set** (`core/sticker-library.ts`, `src/stickers/`): 44 die-cut
  stickers drawn once with gpt-image-1 in one house style (flat vector, a dark
  line, a thick white die-cut border, no text, no logos). Each is trimmed to
  its art with ffmpeg alone (the raw alpha plane gives the crop box, and
  near-transparent haze is cleared), then written as WebP with alpha: about
  35KB each, 1.4MB for the whole set. The server copies them into
  `_system/stickers` on first use (the foley pattern) and serves them at
  `/assets/_system/stickers/<name>.webp`. Render and preview resolve that
  path.
- **By name**: `sticker-prop {kind:'image', sticker:'chimp'}`. The assembler
  swaps the name for the file (`stickerData`), and the stored data keeps the
  name. The prop's schema lists every house name so the writer can cast one.
- **On demand**: a name the library lacks is drawn in the house style
  (`mintSticker`, about 15s) the first time a component uses it: on `add`/`update`,
  and at assembly as a backstop. The new sticker joins the library for every
  tenant (`minted.json`). The `sticker` tool lists the library and makes one
  ahead of time.
- **`sticker-rain`** (props): the dollar-bills shot. Pieces fall from above,
  either flutter through (sway and tumble) or pile (drop, bounce, stay). The
  pattern comes from a seeded PRNG, so a seed always gives the same shower.
  `lanes:'sides'` keeps it off the face. Measured in stills and fixed:
  staggered starts fell as one diagonal row (start order is now shuffled
  against the lanes); coins hung off the bottom and side edges (a piece now
  rests by its bottom edge, inside a margin that covers its tilt and the
  scene's camera push).
- Test: `test/sticker-library.test.ts`.

## 2026-09-26 — Teaser D restored; `add` keeps a component's zoom

Marc on the Scale Army restructure of Teaser D: "go back to the original
version". The voice no longer lined up with the pictures, because inserting
scenes left every take on its old index (the open item below). The film was
put back from the last snapshot before the restructure, using the edit tools
only: new scenes deleted, original components re-added, board restored.
- One field could not go back: two stickers carried `zoom: 1.8` (the
  tall-frame phone scale), and the `add` component schema stripped it.
  `componentSchema` now takes `zoom`.
- Test: `test/edit-anchors.test.ts`.

## 2026-09-26 — The stacking list is pinned to the frame

Teaser D's Claim scene carries the list over the person and punches in
(1.12x) on "seeing the numbers". Measured with `get target:'layout'`: inside
the camera rig the zoom put the items at x=-20, off the left edge.
- `stack-list` joins `reel-caption-lane` in `FIXED_TO_FRAME`
  (`core/scene-assembler.ts`): it is parked outside the rig, so the person
  punches in and the words hold still, as in the reference.
- Test: `test/scale-army-pieces.test.ts` (a 1.3x zoom leaves the items where
  they were; without the pin they sat at x=-96).
- Open (seen on the same film, not fixed here): `add` with `position` and the
  MCP board's `remove_scenes`/`reorder_scenes` do not move `takes[].scene_index`
  or `speaker_track.clips[].scene_index`. Studio's reorder does
  (`reorderBoard`). A scene inserted into a film with per-scene takes hands
  every later scene the previous scene's voice until the takes are recorded again.

## 2026-09-26 — Edits land on the words: anchors on add/update

Applying the Scale Army recipe to Teaser D (a built film, so update/add
only, never a rebuild) showed a gap. A component placed by hand had no way
to be timed to a spoken word:
- the `add`/`update` component schemas had no `anchors`;
- an `@word` shorthand was only resolved when a take landed.
So a hand edit timed to a word either played at a guessed second forever,
or played nothing until the next take.
- The component schema now carries `anchors` (keyed by data path: `at`,
  `lines[1].at`, `enter.at` ...), and `update` merges an `anchors` param.
- An edited scene that already has its words resolves every anchor at once
  (`applySpine`, the same pass a take runs), `@word` shorthand included.
  A new scene with no words keeps its numbers until its take lands, then
  re-times.
- Test: `test/edit-anchors.test.ts`.

## 2026-09-26 — Logo pill and the hand-boxed ask (Scale Army, pieces 4-5)

- **`sticker-prop` kind `logo`.** The company's wordmark sits on a
  brand-colour pill and pops on the name (a scale-up with an overshoot and
  a tilt settle).
  - The storyboard names the pill, not the file: `bakeLogoPillData` fills
    `src` at assembly from the brand kit's wordmark (else its full logo,
    else any).
  - The image is shown white (`brightness(0) invert(1)`), so a dark
    wordmark reads on the pill.
  - With no logo at all, the pill carries the name as bold type.
- **`st-logo-close` `cta_style: "boxed"`.** The ask is plain type, and a
  hand-drawn box sketches round it once it lands.
  - The draw-on uses a stroke-dash over `pathLength` 1, and it breathes
    no more (no pulse).
  - Two traps, both measured: `vector-effect: non-scaling-stroke` moves the
    dash into screen pixels, so the draw-on stopped short of closing; and
    the stage's global `max-width: 100%` on media capped the SVG to the
    word's own width. The box is now sized from the laid-out word with
    `max-width: none`.
- **The recipe.** `castWordmarkCards` reads `cta:boxed` on a type-card beat,
  and the ask is the scene's own name ("End_card - Book a call"). The
  founder-selfie-punch-cards recipe carries it, and its turn and close
  beats name the logo pill.
- Tests: `test/scale-army-pieces.test.ts` (logo pill fill, white, pop,
  hold; boxed close drawn round the word) and `test/recipes.test.ts` (the
  boxed close cast from the label). Full suite: 1316 passed.

## 2026-09-26 — The Scale Army pieces: tiered captions, punch card, stacking list

Marc: "there is this text highlighting too... do we have that?" We had
hand-drawn marks on `kinetic-text`, but not the look. Three pieces make the
founder-selfie-punch-cards recipe read as that cut:
- **Tiered captions** (`reel-caption-lane` `mode: "tiered"`).
  - The running words are small. The starred phrase is big on a ragged
    brush stroke of the brand colour, which wipes on left to right with a
    -1.5° tilt. The tail sits small beneath, and a phrase with no star is
    one small line.
  - `key_style: "plain"`: the payoff big in plain white caps.
  - The plate ink is white unless the brand colour is too light to carry
    it.
  - The build casts it from a recipe's `layers.captions.style: "tiered"`
    (`core/captions.ts`: six words a phrase, so lead, key and tail share
    the screen; recaption keeps the mode). The Scale Army recipe now says
    tiered.
- **`type-punch-card`** (new): a white card with big brand-colour lines at
  their own spots, mixed heavy and italic.
  - Each line streaks in along its axis with directional motion blur (an
    SVG blur per line, tweened to sharp) and can streak out.
  - `repeat` stacks copies ("MORE POSTS" x3). Lines without spots
    zig-zag down the card.
- **`stack-list`** (new): a small lead, then items rising one per word, flush
  left.
  - The carry-over is the same list cast on the next scene with
    `ground: "none"` and `settled: true`: it opens already landed, with a
    soft halo over the footage.
- The recipe's beats now name the components.
- Tests: `test/scale-army-pieces.test.ts`, 9:16 stills of each piece. Full
  suite: 1313 passed.

## 2026-09-26 — Recipe eleven: founder-selfie-punch-cards (Scale Army)

Marc sent the Scale Army ad ("I like it"): a founder's before/after on her
phone, 47.7s, 1:1. It is measured into `src/recipes/founder-selfie-punch-cards.recipe.json`.
- **Cuts:** 2.6, 5.93, 13.87, 17.67, 21.37/25.0 (a punch-in and back out),
  28.9, 32.23, 43.1. Pace is about 175 wpm.
- **The eight beats:** hook (key phrase on a brand plate), punch (white
  type card: the old way repeated, the next words blurring in), turn (a
  plate on the result, the logo pill on the company's name), proof (a
  close, shallow-focus product surface, with captions running over it),
  claim (plate plus one huge plain phrase, with a punch-in), list (white
  card, items stacking, carried back over the person), close (big plain
  payoff, the ask to camera), end card (dark brand ground, wordmark,
  hand-boxed "Book a call").
- **What the build does not perform yet:** the two-size caption with a
  brand plate, blur-in type cards, and a stacking list carried over the
  person. They are writer guidance in the recipe; the build casts its
  nearest components (the plated caption lane, kinetic type, the pill
  sticker, the logo close).
- Registered in the tool descriptions, `test/recipes.test.ts` (eleven
  recipes), and `SPEC-recipes.md`.

## 2026-09-25 — Built films play their sound cues in Studio; a plate for the number row

- **Cues without files.** Marc (proj_7adf0eb5): "the sound effects are in the
  effects layer but you can't hear them", and "this happened on the other
  film too". The build carries the board's cues onto the scenes as ids and
  times only.
  - The board's sound editor and the render were the only paths that copied
    the sound files in (`ensureSoundFiles`).
  - Studio plays a cue's file and skips a cue with none, so the Effects lane
    drew the cues and played nothing. Teaser D worked because its cues had
    gone through the editor.
  - Fix: Studio's project GET (`/api/projects/{t}/{p}`) gives every cue its
    file on open, once, without bumping `updated_at`. That also repairs films
    already built.
  - Test: `test/scene-sfx.test.ts`.
- **`number-counter-row` `plate`.** Marc asked for scene 1's numbers above
  his head. There they sit on his room, where white digits on a bright wall
  wash out.
  - `plate: true` adds a dark frosted panel (0.62 alpha, blur, a 28px radius)
    and tight banner padding.
  - Test: `test/number-counter-plate.test.ts`, a 4:5 still. The panel is
    dark, the row fits a 24% banner, and it ends above 27% of the frame.
  - Test gotcha: `page.evaluate(() => tl.time(t))` returns the GSAP
    timeline, which is a thenable that never settles while paused, so the
    test hangs. Seek inside braces.

## 2026-09-25 — The mix keeps the voice

Found while adding a music bed to Teaser D. `mixAudio` built its output from
the tracks it added and mapped that over the video. A speaker film's composite
carries the voice as the video's own audio, so any sound cue or music bed
REPLACED the voice. Measured: a 3s voiced clip plus one tick came out as the
tick and then silence. Sound cues are recent, so every speaker-film render
with a cue had lost its voice.
- The fix: when the video has an audio stream (`hasAudioStream`, which reads
  ffmpeg's own stream report because ffprobe is not on every host), it goes
  into the mix first, untouched.
- `edit_speaker` coerces `scene_index` and `strength`, because a client
  holding the tool's older schema sends them as strings.
- Test: `test/mixer-keeps-voice.test.ts`. The voice level after the tick
  matches the source, the tick sits on top, and a silent picture still mixes.

## 2026-09-25 — The soft look on a dial

Marc: "It doesn't entirely look like it was on." It was on: the take was
re-encoded by the server with the grade. But the grade was only a light
denoise plus a touch of warmth and contrast. He compared a frame side by side
with an edge-preserving smoothing added and said the smoother one looked
"definitely nicer": "something we can dial up and dial down". The checkbox
stays, checked by default.
- **The look** (`core/take-sanitize.ts`):
  - `softLookFilter(strength)` is the old base plus a bilateral
    skin-smoothing pass on a 0–1 dial. At 0.5 (the default) it is
    `sigmaS=6, sigmaR=0.06`, the frame Marc picked.
  - An ffmpeg without `bilateral` (older than 4.4) falls back to
    `smartblur`.
- **Grading from a kept original** (`gradeTake`):
  - The sanitizer no longer grades. `gradeTake` keeps the ungraded original
    beside the take (`.<name>.ungraded.<ext>`) and grades from it every
    time, so the dial goes down as well as up, and `natural` puts the
    original back.
  - Takes graded before the dial lost their original. For those, the file as
    it stands becomes the kept copy, a `.soft` marker says it already carries
    the base, and later grades add only the smoothing.
- **Background grading** (`core/take-grade.ts`):
  - The attach lands the take natural and queues the grade. A bilateral pass
    over a minute-long take runs for minutes, and the request must stay
    under the proxy limit (the reason the matte moved out of the request
    too).
  - One grade per file at a time; the last request made while one runs
    wins. Every take cut from the same recording follows.
  - Blur and alpha copies cut from the old grade are dropped, and the grade
    queues the matte again, so the matte always runs after the grade.
- **Controls:**
  - Booth: a light-to-strong slider under Soft look, off when it is
    unchecked; it sends `soft_strength`.
  - Studio: in the speaker's Inspect panel, a `soft look` checkbox and
    slider → `POST /api/take-look` `{scene_index, look, strength}`.
  - MCP: `edit_speaker` `action:'look'`.
- **Seeing the new grade:**
  - `take-*` files are now served with `no-cache` and an ETag (a 304 when
    unchanged). A re-grade keeps the url, and an hour of browser cache kept
    the old picture on screen.
  - Studio's live sync spots a changed `graded_at` and reloads the speaker
    elements.
- Tests: `test/take-sanitize.test.ts` covers the dial going up, down and back
  to the byte-identical original, and the legacy base. `test/take-grade.test.ts`
  covers two scenes from one recording, the last request winning, stale copies
  dropped, and another recording left alone. Also `test/take-page.test.ts`.

## 2026-09-25 — Studio playback: no rewinds at a cut, sound cues audible

Marc (proj_86591051, a screen recording of Studio): "during the zoom and screen
cross over the studio UI jumps ... not just sound but the whole film", and
"the sound effects are in the effects layer but you can't hear them".
- **The rewind.** Frame by frame, the scene 2->3 cut crossfaded, snapped back
  to scene 2 for about 0.2s, then crossfaded again. The film is one take cut
  into per-scene windows, so the cut seeks the speaker. While it re-buffered,
  the wall clock ran the film on; then the clock followed the late speaker
  back (it accepted a speaker up to 0.75s behind). That put the film behind
  the cut, which re-cut and re-seeked.
  - Fix (`animLoop`): a stalled speaker (seeking, or readyState < 3) holds
    the film, like NLE buffering. The hold is capped at 1.5s
    (`SPEAKER_STALL_HOLD_MS`), after which the wall clock takes over.
  - A speaker that reads behind the film holds it until it catches up. The
    film never runs backwards.
- **Sound cues.** The house cues are 50-90ms, shorter than `play()`'s own
  start-up. They were windowed like a voiceover, so the next tick paused
  them past their window before they sounded (measured: 12ms of a 50ms tick).
  - A cue now fires when the playhead crosses its start and rings out. It
    still fires, from the top, when a janky tick steps clean over it.
  - Only a cue more than 0.6s outside its window (`CUE_RING_S`) is stopped.
- Test: `test/studio-playback-clock.test.ts`, a browser harness. Its speaker
  test uses one generated 12s VP9 take with keyframes far apart, so seeks are
  slow like a phone recording, cut into three windows with overlapping scene
  starts; the playhead may not run back. Its cue test uses 50-90ms WAVs,
  each of which must play through. Both failed before the fix (0.364s back;
  12ms of 50ms).

## 2026-09-25 — The prompter reads the script's intent

Marc: "Will it understand that I emphasize certain words, that I pause on
certain words? Or rip through as if every word had equal weight?" And: no
pause between scenes, because the talk track is continuous.
- **Per-word timing** (`timeLine`): each word's time is `1/2.4s ×
  (0.55 + 0.45 × length/avg)`.
  - **Emphasized** words are held ×1.4 (`EMPH_K`). A word is emphasized if
    it is in the scene's `emphasis` list (the board already lifts `*word*`
    there) or starred in the line.
  - **Beats** fall after a comma, semicolon or colon (0.2s), and after a
    dash or ellipsis (0.4s).
  - `(pause)` stays a 1s held line.
- **No scene-boundary pause** (the 0.6s from #982 is gone). Every sentence
  ends on the same 0.3s breath, inside a scene or at its end.
- **Display:** emphasized words show violet ahead of the highlight and get a
  violet underline when lit. Dashes stay quiet. Stars never show.
- **The legend.** Studio's LINES editor now spells out the notation under
  the box: `*word*` lean on it · `—`/`…` short beat · `,` tiny beat ·
  `(pause)` on its own line. The empty box shows a worked example as its
  placeholder.
- Test: `test/take-page.test.ts`, a fake-camera browser run (served over
  local HTTP; CI's Playwright does not route `file://` fetches) covering
  emphasis from the list and from stars, the dash, continuous pace, and
  Start over.

---

## 2026-09-25 — The booth: continuous pace, karaoke, Start over

Marc, recording a four-scene take: "reading, then pausing, then reading".
He also asked for a karaoke-style pace guide and a way to retake without
leaving the recorder.
- **Speaking pace only.** A scene's cues ran for max(board seconds, speaking
  time). On a creator-cut board a 10s scene with 4s of words is 6s of held
  last line. Cues now run at `words / 2.4 + breaths`, with 0.6s between
  scenes. The take re-times every scene to the delivered words anyway, so
  the board's seconds never belonged in the prompter.
- **Karaoke.** The current line renders as word spans that light up in turn
  across its spoken time, weighted by word length; a word lights as its turn
  begins. The next TWO lines show under it, bigger and brighter than the
  old ghost line.
- **Start over.** A button beside Stop throws the take away (the recorder
  stops with its handlers detached) and re-runs the 3-2-1 on the same
  stream. No review screen, no trip back out, no second camera prompt.
  The count-in moved into `roll(s)` so both paths share it.
- Verified end to end with a fake camera: 2 scenes now 9s (the board held
  them for 22), words light in turn, the next lines cross the scene
  boundary, and Start over resets and re-rolls. Tests:
  `test/take-page.test.ts`.

---

## 2026-09-25 — The booth: Record never leaves the screen

Marc, live on his phone: "I don't see a record button anymore."
- The Room/Blur/Alpha row (#862) put its long hint beside the radios in a
  nowrap flex row, as a one-word-wide column. Measured live on an iPhone 13
  viewport: Record at y=1072 on a 664px screen.
- `#ready` was `overflow:hidden` by design ("never scroll"), so Record was
  unreachable.
- Fix:
  - The row wraps, and the hint takes its own full line.
  - Record sits in a sticky `.rec-dock` pinned to the bottom edge.
  - The ready screen may scroll as a last resort; the script card keeps a
    96px minimum.
- Test: `test/take-page.test.ts` measures Record inside the viewport on an
  iPhone SE and an iPhone 13.

---

## 2026-09-25 — screencast-frame: `glass: false`

The float presentation lays a frosted glass pane behind the tilted recording
(a second 3D surface with `backdrop-filter: blur` and `-webkit-box-reflect`).
- Marc asked "what is this layer behind the tilted screen?". Inside a
  component box shorter than the frame (y 4%, h 82%), the pane was also cut
  off at the bottom.
- `glass: false` now drops it; the recording floats alone over its pool.
  Default unchanged.
- The pane is also the prime suspect for the Studio flash, which the
  paint-containment fix did not cure: Chromium's backdrop-filter layers are
  known to paint outside their clip.
- Test: `test/screencast-frame-glass.test.ts`.
- **The slab edge dims with the screen.** The light float's solid offset
  edge (the fake thickness under the tilted plane) stayed light while the
  callout's overlay dimmed the screen, so it read as a second screen sticking
  out from underneath.
  - Its colour is now `color-mix(#05050c var(--scf-dim), edge)`.
  - `--scf-dim` tweens in lockstep with the dim overlay. It repaints only the
    shadow, never the video layer; tweening `filter` drops the video to black.

---

## 2026-09-25 — Studio preview: paint containment

On the dark-mode film, Studio (in Arc) flashed the cream scene over the whole
timeline dock.
- Trigger: scene 3's float screencast-frame (tilted in 3D) plus its lifted
  callout, with no full-frame st-screencast shell above them. The flash came
  at the frame the recording flipped dark.
- Cause: the preview is a 1920x1080 iframe scaled down inside a wrapper that
  clipped only with overflow:hidden + border-radius. Chromium does not
  reliably apply that clip to composited 3D layers.
- Fix: the wrapper now also sets `clip-path: inset(0 round r)`,
  `contain: paint` and `isolation: isolate`. Each composite `.mp-scene` gets
  `contain: paint`.
- Not reproducible headless: the sandbox Chromium cannot decode H.264. Marc
  confirms in Arc.

---

## 2026-09-25 — the cream world

Marc wanted a whole film on the cream of proj_3bb7a076's statement beats.
- `world: "cream"` is pin only, never inferred. It is a light world on a new
  `cream-ground` backdrop: st-statement's `#f4efe1` with its soft white
  centre glow. The ground is flat and still, so it is travel-safe inside the
  camera rig.
- On the cream world, light template scenes also get the cream at z0. Before
  this they fell to the page's brand white at the cut.
  - st-statement paints its own cream, so it is skipped.
  - Speaker templates keep the camera.
  - A template pinned `theme: "dark"` still gets its webgl ground.
- A template on the cream gets `backdrop_active`, so its atmosphere runs
  baseless over the cream. Measured: st-screencast's light base painted white
  over it.
- Auto-compress under a window skips a near-fit (a solved rate under 1.2x).
  Measured: a 6.0s scan of a 5.6s clip clamped to 1.2x and moved the moon
  click 0.5s ahead of its sound.
- Tests: `test/world.test.ts` (derivation, and templates on cream);
  `test/naano-props.test.ts` pinned lists widened.

---

## 2026-09-25 — auto-compress honors the board's window

The build's auto-compress time-lapsed every screen recording's idle
stretches at 8x, even when the board had already set the beat's length.
- Measured on the dark-mode film: a hand-trimmed 5.6s clip in a 5.6s beat
  came back at 1.6s, with the menu flying by.
- The pipeline now passes the scene's board duration as `window`. A
  recording that fits the window plays as shot.
- A longer recording is compressed to land on the window, not below it.
- With a narration target the old fit wins. The manual and recorder paths
  are unchanged.

Test: `test/auto-compress.test.ts`.

---

## 2026-09-25 — before-after-wipe: `padding`, and a frame that holds still

For the dark-mode launch film Marc asked for "a little space, 10-20px"
around the wipe.
- **`padding`**, in px at 1080p, sets the gap around the rounded frame. It
  is measured from the visible frame edge. Without it, the gap stays at 4%
  of the slot (about 40px).
- **The frame holds still.** Every scene's ambient camera (`.mp-camera`: a
  3% push plus a drift) grew the frame past the gap (measured: 16px at the
  start, -16px by the end).
  - With a padding set, the root cancels that ambient transform each frame
    from the timeline's single `onUpdate`. The ground keeps drifting behind
    it; the frame holds.
  - An authored camera move (the rig) still moves it.
  - `pin: false` opts out.
- **`ground`** paints the gap. Marc wanted it "more like" the cream statement
  beats of proj_3bb7a076.
  - `cream` and `dark` are st-statement's own canvases (`#f4efe1` / `#14131b`,
    with the soft centre glow).
  - Any other value is a CSS background.
  - Unset, the film's world shows through, as before.
  - Under a world, a backdrop cast on the scene is dropped (one world per
    film), so the ground has to come from the component itself.

Test: `test/product-flow.test.ts` ("holds an exact gap ... against the
ambient camera drift").

---

## 2026-09-25 — Metamorph phase 1: grid-cull, review-deck, verdict-scorecard

The three performing components from the Runneth reference
(SPEC-metamorph.md). They need no morph engine and work in every grammar
now. Each publishes anchors (`card`, `avatar`, `number`, `grid`,
`shortlist`) so phase 2 can hand off in and out of them.
- **grid-cull** (data-viz). A wall of 40–320 small record cards lands in a
  wave from the centre. The survivors ring in the accent in reading order,
  the rest blur away, and the survivors glide into a ranked column under a
  title chip, where their score badges appear.
  - The crowd is seeded: a same-seed PRNG, never `Math.random`. Only the
    survivors need real rows.
  - Times compress together when the scene is short.
- **review-deck** (ui-mocks). Record cards are dealt one at a time: a band
  scans down the card, each row ticks as the band passes its centre, the
  verdict stamps on, and kept cards leave up and left while passes drop
  down.
  - The next two cards peek behind.
  - The counter is one span per card, shown in turn with no callbacks.
  - The type grows until the tallest card fills most of the box. The scan
    band sits in its own clip layer so the stamp's 2x slam isn't cut by the
    card edge (measured).
- **verdict-scorecard** (ui-mocks). Criteria tick one by one: the circle
  fills and the check draws, and a miss gets a red ring. The dark verdict
  tile lands last. The tile sits beside the list, or under it in a tall
  box, and the panel grows to fill its box.

Test: `test/metamorph-components.test.ts` covers each behaviour, the same
crowd on every load, nothing leaving the frame at 16x9, 9x16 and 4x5, and
a seek landing on the same frame however it was reached.

---

## 2026-09-25 — speaker-3d, measured against the reference side by side

A side-by-side with the camera-3d-captions reference (same quote, a matching
AI presenter, component defaults) showed that every effect was there and on
its word, but the typography fell short. Four fixes, all defaults:
- **Big words at the reference's scale.** A centred word scales to ~70% of
  the width (capped at 42% of the height), so "fo(head)get" reads either
  side of the head. A side word is 30% of the height and keeps a margin: the
  push scales the front layer, and "forget" and "feel" ran off the edge.
- **Small lines are serif under `font: "serif"` and STACK.**
  - Rows pile up on their side at a narrow measure.
  - A stack clears on a wipe, when a big word lands on its side, or when
    it holds three rows.
  - A stack opened while a big word holds its side sits above it.
- **The ring carries its phrase once.** It's a smile-curve across the chest,
  fitted to ~85% of the near arc and italic under serif. It gives way to the
  next big word, one hero at a time.
- **A wipe clears the frame.** Any line still up leaves with it.

Test: `test/speaker-3d.test.ts` ("matches the reference's typography").

**Follow-up: behind, not beside.** Marc: "the reference has the word feel
behind the person; yours has it in front." Two faults:
- The demo spec put "forget" and "feel" on the front layer.
- A side word was parked at the frame edge, clear of the body. Behind or
  not, nothing covered it, so it read flat.

The reference tucks the first letter behind the person. The cut-out now
records where the person stands:
- `silhouetteCollector` in `core/take-matte.ts` keeps each row's typical
  (median) left and right edge over the take, on 36 rows.
- That profile is stored on the take as `take.silhouette`.
- `syncSpeakerClips` stamps it onto the scene's speaker-3d as
  `data.silhouette`, so every render path already reads it.

A side big word then puts about 60% of its first letter behind the edge at
its own letter-body height, and keeps inside the frame after the push and
its drift. With no silhouette it assumes a centred framing.

---

## 2026-09-25 — Emphasis stars no longer leak through per-beat lines

- **Bug** (measured on the analytics teasers, proj_7adf0eb5 scene 3 and
  proj_86591051 scene 3): the prompter read `*Quotient*`, and the caption
  lane doubled the marks (`**automatically*,*`).
- **Cause.** A writer that narrates per beat leaves the scene's
  `voiceover_text` empty. The first lift ran on that empty line, then
  `finalizeBeats` built the line from the beats, stars included.
- **Fix.** `liftSceneEmphasis` lifts the marks off the scene's line AND
  every beat's line into `scene.emphasis`. It runs in `normalizeSceneShape`
  and again after `finalizeBeats` builds the line.
- **Truncated answers retry once** (`llm/client.ts`). Thinking can use up
  most of `max_tokens` and leave a partial answer: a one-scene revise at
  8000 tokens came back as 2201 characters cut off mid-JSON.
  - The empty-answer self-heal now covers that case too: one retry with 4x
    the budget, capped at 32768.
  - The surgical revise also starts at 16000.
- **A one-scene revise keeps the grammar's casting contract**
  (`grammarContract` in `llm/storyboard-surgical.ts`).
  - The surgical prompt only named the grammar, so a creator-cut revise
    cast two proof mocks with no cut window. Both would have sat over the
    person for the whole scene (proj_86591051 scene 3).
  - Creator-cut and speaker now get their cutaway rule in the prompt.
- **Broken caption marks recast** (`laneMarksBroken` in `core/captions.ts`).
  - A lane cut from starred lines keeps the same words as the take, so
    `recaptionIfStale` never recast it.
  - It now also recasts when a starred token is not exactly `*word*`.

---

## 2026-09-24 — The last seven HyperFrames-audit gaps

These are the audit's remaining high-value items. All 29 are now covered.

- **media-grid** (new). 2-6 screenshots or clips as one spread: 2-up,
  hero + 2, 2x2 or 3x2 by count, and a tall frame stacks.
  - Rounded tiles, each with a caption chip and a slow push inside the
    frame.
  - Tiles land one after another; `highlight` dims the rest and rings the
    one that matters.
  - The push rides a wrapper, not the `<video>`: the capture swaps videos
    for frame stills, so a tween on the video would stop driving anything.
- **video `fill: "blur"`**. Off-aspect footage (a 16:9 clip in a 9:16
  frame) sits whole in the middle, over a blurred, scaled-up copy of itself.
  - There are no black bars and no crop.
  - Both copies are `<video>`s the capture seeks, so they stay in step.
- **feature-map** (new). A hub with 3-12 nodes on an ellipse.
  - Connectors draw out one by one, and each node lights as its line
    arrives. Signal pulses then run hub -> nodes.
  - The type shrinks until no node touches another or the hub.
- **donut-chart** (new). Segments sweep round in turn while their shares
  count up in the legend.
  - The centre shows the total or the highlighted share.
  - Colors come from the brand hue family; the highlight quiets the rest.
- **speech-bubble** (new). A bubble with a tail pointing at the speaker, on
  any of six sides.
  - Words appear in reading order, or on `word_times` to sit on the voice.
  - White over the camera or a dark ground; brand color on a light ground.
- **device-dive** (new). A phone, then a push THROUGH its screen until the
  screen covers the frame.
  - The push scales about the screen centre and carries it to the frame
    centre.
  - `after_src` then takes over, with cards floating in at their depths.
- **page-scroll** (new). A full-page screenshot in a browser window.
  - It glides and settles between `stops`, with a scrollbar and a caption
    per stop.
  - The scroll range is measured from the loaded page on each frame. The
    capture waits for images before the first seek.

Test: `test/audit-last-seven.test.ts`.

---

## 2026-09-24 — Full-frame house mocks: fit box, visible-frame fit, capped anchor zoom

Found by rendering the test film `proj_74e69eff` in full context. The new
components passed; the Quotient house mocks did not. The writer staged
quotient-chat and quotient-campaign FULL-FRAME (they are a side panel and a
centre well in the shell), then zoomed 1.4x on their full-width anchors
(`tpl_artifact.messages`, `.tasks`). The result was a huge, near-empty
window of 11px type, with every transcript line and task name cut off at
the left edge.

- **Capped anchored zoom (`cameraMovesScript`).** An anchored zoom never
  scales an anchor past the frame's width
  (`sc <= 0.96 * CW / anchor width`). Framing a full-width anchor can only
  crop it, so the zoom now becomes a no-op instead.
- **Fit box for the two mocks.** quotient-chat [480, 760] and
  quotient-campaign [1000, 1300]. In their shell slots they fall inside the
  range and lay out 1:1; full-frame, they lay out at panel size and scale up.
- **The fit box fits the VISIBLE slot.** A full-frame slot is the camera
  layer, 20px wider than the frame on each side. Measured: a full-frame
  quotient-chat's first letters sat at -3px. When a slot overhangs the frame
  (the scene frame in the composite, the viewport in a scene document), the
  runtime fit now translates and scales the design box into the visible
  region, with a 2% margin.
- **Cursor aim under a scale (`cursor.js` `elementTarget`).** Fitting the
  house mocks broke their scripted clicks: a fitted campaign mock's pointer
  missed by 41px (`cursor-aim.test.ts`). The target was measured in screen
  px, but the cursor lives inside the component box. It is now divided by
  the box's own scale, which also fixes aiming in Studio's scaled stage.

Test: `test/camera-anchor-cap.test.ts`.

---

## 2026-09-24 — Writer guidance from the first live board with the new components

The first real board (`proj_74e69eff`, a test film) cast the rebuilt funnel
with a stage LARGER than the one above: Impressions 48,200 → Conversions
187 → New Signups 2,410, with a "+1,189%" step. The payoff number had been
folded into the funnel. The notes also asked for "digits rolling like an
odometer", but no component was given `count: "roll"`.

- The funnel schema now says the stages must narrow, and that a payoff number
  belongs in its own stat beat.
- stat-card, st-hero-stat and number-counter-row name `count: "roll"` for
  "rolling / ticking digits".

Also observed: for the Quotient tenant the writer prefers the house mocks
(quotient-chat, quotient-campaign, quotient-social) over the generic
streaming-answer and screen-carousel. That is right for a brand with real
mocks, so no change was made for it.

---

## 2026-09-24 — Streaming AI answer and rolling digits (HyperFrames audit)

- **streaming-answer** (new, ui-mocks). It covers the audit's Streaming Text
  and AI Chat Reveal.
  - The ask is typed into a composer pill, followed by a "Thinking" beat.
    Then the answer streams in seeded token bursts: each word lands grey
    and settles to ink, and a caret rides the tip.
  - Paragraphs, `- ` bullets (whose dot lands with the first word) and
    `**bold**` (in the brand color) are supported.
  - Full frame keeps the finished layout, so nothing reflows. The ask pill
    is pinned at its final size.
  - `device: "phone"`: the keyboard rises for the ask, which sends as a
    bubble. The keyboard then drops and the answer's bubble GROWS as words
    arrive.
  - Everything is one pure function of time.
  - Measured along the way:
    - The caret took width and left a gap in the text; it is now
      zero-width.
    - A bottom-anchored thread overflows UPWARD, which `scrollHeight` never
      reports, so the fit check now adds up the bubbles.
- **Rolling digits.** The shared helper is
  `mpRollDigits(tl, el, at, { to })` in `atmosphere.js`. Each digit is a
  reel of 0-9 that spins into place. The last digit spins two turns and each
  lands a beat after the one to its left. Separators, prefix and suffix hold
  still, and each reel is a soft-edged window.
  - Gradient type (`background-clip: text`) does not reach glyphs inside
    transformed reels: stat-card showed only its comma. So each glyph now
    carries the gradient itself.
  - Wired as `count: "roll"` on stat-card, number-counter-row, st-hero-stat
    and dashboard-kpi.

Test: `test/streaming-and-roll.test.ts`.

---

## 2026-09-24 — Product flow and before/after (HyperFrames audit, batches 3 and 4)

Three new media components, for the audit's highest-value gaps that the ads
would use:

- **before-after-wipe** covers the audit's Before After Wipe and Comparison
  Split.
  - Two full-bleed layers, with a divider that sweeps most of the way to
    show the after, then settles at `split`.
  - A knob sits on the line and each side has a label chip that fades as
    its side closes.
  - The layers are images (`before_src` / `after_src`) or statements:
    `before_text` on a muted grey ground vs `after_text` on the brand
    ground.
  - `sweeps: [{at, to, duration}]` scripts the divider;
    `direction: vertical` is supported.
- **screen-carousel** (Screen Flow Carousel): a rail of 2-6 app screens.
  - The centre screen is primary; its neighbours recede, desaturated.
  - On each cue (`screens[i].at`, else evenly) the rail advances one screen
    while the caption under it swaps, with progress dots.
  - Screens sit in a browser window, a phone (auto on a tall box), or bare.
- **screen-swap** (Sticky Mock Swap): one pinned window that cross-fades
  through feature screens.
  - A feature list beside it lights the active feature, and its bar fills
    for the feature's time on screen.
  - On a tall frame the list collapses to the active feature, centred under
    the window.

All three render from ONE timeline `onUpdate` (the single-renderer rule), so
a seek in any direction lands on the same frame. All are laid out inside the
visible frame, and their type follows the frame, not the screen.

Test: `test/product-flow.test.ts`.

---

## 2026-09-24 — Component polish audit, part 5: floating-pills, funnel-chart, flowchart

The three most-used legacy components left after part 4 (18, 13 and 5 of
Marc's films), rebuilt and checked in their real scenes.

- **floating-pills.** It had four measured problems:
  - 12-24px chips in a 1080p frame;
  - chips stacked on each other;
  - chips on the headline ("Designer" over "Five people");
  - chips cut off by the slot and by the frame.

  Now the chips are sized from the slot and placed by seeded best-of-N
  sampling. Each chip clears every other chip, the scene's MEASURED type and
  the visible frame, drift included. If they cannot all fit, the type steps
  down and it retries. A wide, short box lays the chips out as a strip, in
  one or two jittered rows. A writer's small `font_size` is a floor, not
  the size.
- **Post-build hook (`window.__mpAfterBuild`).** Keeping clear of the
  headline means measuring a sibling that may be built after the pills. The
  scene boot now runs queued hooks once every component is built and before
  any seek, so the measurement is the same in every render worker. This is
  wired into both scene boots and the composite.
- **funnel-chart.**
  - **Log scale.** A linear scale drew 3,184 of 48,200 as a 7% stub, so the
    funnel vanished after the first row. Stages are now centred bands on a
    log scale, never narrower than 36%, joined by tapering necks.
  - **Color.** One brand hue deepens down to the money row.
  - **Numbers.** Values count up inside the bands, each step's conversion
    sits beside it, and the end-to-end rate closes.
  - **Placement and sizing.** It sits on the ground and its type is sized
    from the box.
- **flowchart.**
  - **Layout.** Layers come from the longest path, each layer ordered by its
    parents' mean position (fewer crossings).
  - **Sizing.** Labels are sized from the cells and stay on one line while
    the type stays above ~70% of its start. Measured before: "Follow-up"
    split at its hyphen.
  - **Frame.** The chart is laid out inside the visible frame.
  - **Arrowheads.** Each is its own shape that lands when its line does;
    `marker-end` showed the heads before the lines drew.
  - **Edge bug fixed.** The edge list was indexed by position while skipped
    edges shifted it, so the wrong connectors drew.
  - **Motion.** The infinite pulse and the default exit are gone.
  - **New.** `flow: true` runs a dot along each connector. `direction: "LR"`
    and `"TB"` are accepted.

Test: `test/pills-funnel-flow.test.ts`.

---

## 2026-09-24 — Component polish audit, part 4: email-compose and the CTA / proof cards

- **email-compose rebuilt.** The old one had no `data-target` hooks, so a
  scripted click on Send silently did nothing. Now:
  - `data-target`s on from, to, subject, body and send. To shows recipient
    chips with initials. The subject and body type seek-exact.
  - An optional "Drafted with Quotient" chip (`ai`), attachments, and a Send
    moment (`send_at`, `send: true`, or a scripted click on `send-button`).
    On Send the button presses, the window lifts away and a "Sent" toast
    lands.
  - The body auto-fits: a three-paragraph body showed only "Hi there,"
    before. Typing always finishes before a known Send.
- **cta-card, pricing-card, testimonial-card, social-proof, quote-block
  rebuilt at video scale.** Measured before:
  - 16px button type in a full frame;
  - 13px pricing features;
  - a 15px grey italic testimonial;
  - 20px proof figures;
  - quote-block as a 3%-white ghost card;
  - a green or black CTA, because `--mp-color-cta` is the accent, and
    Quotient's accent is near-black.

  All five now share one recipe:
  - **The card fills its slot.** Type is sized from the box: start generous,
    shrink until it fits, then hug the content.
  - **The theme is measured** (`mpGroundLum`): a dark ground gets a dark
    card. The ink follows the card's OWN surface, never the scene text var.
  - **Buttons and accents use the brand primary.**
  - **Motion follows the house rules.** Lines rise, numbers count up, rules
    draw, a single shine crosses the CTA. No blur, no pops. Cards HOLD by
    default; `exit: true` opts into a fade.
  - **Shadows are sized from the margin.** The slot clips (`overflow:
    hidden`), so a larger shadow was cut into a visible box.
  - **The margin is kept inside what is SEEN.** A full-frame slot overhangs
    the frame by the camera layer's extra 20px per side, and the camera push
    zooms in further. Measured: cards 9px from the edge.

  New per-card fields:
  - cta `eyebrow`, `secondary_text`, `url`, `press_at`, and `theme: brand`
    (a primary-colored card);
  - pricing `badge`, `compare_price`, and a price that counts up;
  - testimonial `highlight` (a marker sweep), `avatar` and `company_logo`;
  - social-proof reads each item as a figure, name, logo or line of praise;
    figures scale on their own unit, so one wide "$1.2M" never shrinks the
    labels;
  - quote-block sits on the ground by default, `highlight` takes the brand
    color, `surface: card` optional.

Test: `test/proof-cards-upgrade.test.ts`.

---

## 2026-09-24 — Component polish audit, part 3: data-viz

- **line-chart rebuilt.** It was a dark-world card (white title, 3%-white
  panel -- a blank card on light brands) with no axes, and a fixed
  `lineGrad` id that clashed between two charts. Now: themed from the
  brand background, real pixels (type sized for video), nice-rounded grid
  and tick labels, up to 4 series with a legend, each drawing left to
  right with its area wiping in under a clip, a dot keyframed along the
  curve so it rides the tip at every seek, the end value landing big, and a
  `highlight` pill at the moment that matters.
- **progress-bar `style`**: `ring` -- a hairline arc gauge that draws round
  (a tip riding the arc) while the number counts up in the centre ("98%
  deliverability"); `stars` -- five outlines and a gold fill sweeping to a
  fractional rating ("4.8 on G2"). The audit's two missing proof shapes.
- **bar-chart in the brand**: a rainbow of pink/orange/green gradients read
  as clip-art; bars are the primary now, the one that matters (`highlight`,
  default the tallest) at full strength, the rest muted; values count up
  with separators; labels at video size. `palette: "rainbow"` keeps the old
  look.
- **metric-dashboard**: separators while counting, the brand color on
  sparklines, and `good: "down"` for a fall that is good news
  (unsubscribes) so it reads green.

Test: `test/data-viz-upgrade.test.ts`.

---

## 2026-09-24 — Component polish audit, part 2: the fit box

The older widget family (charts, cards, email/chat/calendar mocks, post
cards) was built like web UI: fixed 12-16px type, layouts in % of whatever
box it got. On Marc's real films that failed two ways: a big slot showed a
small card with web-size type; the writer's narrow 14%-wide panels reflowed
email-compose / chat-simulator / calendar-view into strips (a subject line
one letter per line).

**core/fit-box.ts**: for listed legacy types the assembler (render AND the
Studio composite) wraps the template in a design box -- width = the slot
width clamped to the widget's [min, max], the slot's aspect -- scaled to the
slot, and the component's `el` becomes that box. Big slots scale the widget
up (type grows with it); narrow slots keep a sane layout and scale it down.
Two measured refinements: a wide, short slot scaled bar-chart's box so short
its title fell off the top, so a minimum design height caps the scale-UP;
and that floor never pushes a widget below 1:1 (short 80%x40% slots had
shrunk cards that fit fine). `data.fit: false` opts an instance out.

Test: `test/fit-box.test.ts`.

---

## 2026-09-24 — Component polish audit, part 1: bug fixes

The audit rendered all 205 components on real data from Marc's 256 films.
Rendering each component ALONE produced false positives: st-logo-close's
"invisible" tagline, st-quote and st-swarm all sit on a sibling dark
backdrop (webgl-backdrop via `backdrop_active`) in every real scene, so
they are fine; narration-track reads fine over its screencast. Re-rendered
in their full real scenes, the real defects were:

- **typewriter** (46 scenes): a finished text taller than its box was cut
  off the top (the flex centre pushes overflow both ways). It now steps the
  type down until the finished block fits.
- **light-leak**: a 60px filter blur on a blended layer was clipped by
  Chromium to its bounds (a hard square), and the component box cut the
  glow in a straight line. Blur removed (the radial gradient is the
  softness); the leak feathers out toward its box edges.
- **Determinism**: 10 components called `Math.random` (captions glitch /
  matrix-decode / particle-burst / emoji-pop, particle-field, particle-text,
  magnetic, portal, grid-pixelate-wipe, liquid-glass-media-controls), so two
  render workers could build different frames. Build-time randomness is a
  seeded generator (`data.seed`); per-frame randomness (particle-text's
  shimmer, matrix-decode's scramble) is a pure function of item and time.
  caption-particle-burst created its sparks in a `tl.call` with
  free-running tweens -- no seek could repeat them; they are built up front
  and flown on the timeline now.
- **Schemas**: 12 were in the old JSON-schema shape (no `data`, no
  description), so the catalog handed the writer funnel-chart, progress-bar,
  cta-card, bar-chart, line-chart, metric-dashboard, pricing-card,
  social-proof, logo-intro/outro, screenshot-zoom and image-showcase with an
  EMPTY description. Converted, with descriptions.

Test: `test/audit-bugfixes.test.ts` (two loads build the same DOM for every
formerly-random component, no component calls Math.random, typewriter fits,
every schema is in the house shape).

---

## 2026-09-24 — Pointing at UI and mobile demos (HyperFrames audit, batches 1 and 2)

The audit's high-value gaps, built into what we have where they fit.

**Pointing at UI**
- **kinetic-text** `mark`: highlight | underline | scribble | circle | box on the
  *starred* words once the line lands (or `mark_at`). `~~old=>new~~` in the
  text strikes a word and brings its replacement in after it ("Reports take
  ~~hours=>minutes~~"). The ink is drawn in real pixels measured off the word:
  a stretched viewBox with a non-scaling stroke dashes in screen units, so the
  pen line broke into segments. Adjacent starred words in type-on/assemble
  (one span per word) are ONE run, one mark. The scene's `max-width:100%`
  clamp squeezed a phrase's circle to its first word -- the ink opts out.
- **spotlight** `targets`: the frame dims and a feathered window glides from
  target to target on the words, with a thin ring, a pulse on arrival and a
  label chip per target. The old round spotlight is kept for data without
  targets; its drift is fixed instead of `Math.random`. Its schema was in the
  old JSON-schema shape (no `data` block) -- rewritten in the house format.
- **ink-callout** (props, new): a marker note writes on (Caveat), an arrow
  swoops to the target, and the target gets circled / boxed / underlined,
  the ink boiling like it was drawn. One callout at a time by default (each
  clears as the next begins; `keep` holds them); labels step clear of each
  other.

**Mobile**
- **cursor-performer** `pointer: "touch"`: a fingertip for phone UI -- no
  arrow, no hover travel; a contact dot lands, presses, ripples and lifts;
  `drag` holds contact from the previous point (a swipe).
- **imessage-thread** (mockups, new): `chat-simulator` accepted
  `platform: "imessage"` and drew its dark Slack window anyway. A real iPhone
  thread now: bubble runs with tails, standalone big emoji, photos, link
  cards, tapbacks, typing dots in each reply's slot, "Delivered" under your
  latest, auto-scroll that keeps the newest above the bar, and `keyboard`
  that raises the keyboard and types your side key by key. chat-simulator's
  schema now points phone threads here.

**Fonts first (scene-assembler).** Scenes built every timeline the moment
the page script ran, before web fonts arrived -- so any component measuring
its words measured the fallback face (a marker circle sized to the wrong
word). The boot now waits for the page's Google fonts (brand kit + any a
component links), capped at 3s.

Test: `test/pointing-and-mobile.test.ts`.

---

## 2026-09-24 — rainbow rim on edge-lit-slab, crack mode on shatter

FX6 from the X posts.
- **edge-lit-slab `rim: "rainbow"`**: a neon ring of every hue running round
  the pane (a conic gradient masked to a border, its angle tweened on the
  timeline with a finite turn count) plus its own blurred bloom; the pane's
  thickness goes pale violet so it does not fight it, and the ambient pool
  turns multi-hue (masked radial, so it fades instead of showing an ellipse).
- **shatter `mode: "crack"`**: the glass cracks and HOLDS over whatever is
  behind -- jagged rays race out from the impact (`x`, `y`, `at`, anchors
  work), branch, and web together in rings as the front passes; a crushed
  star of chips and a flash at the impact; nothing falls. First pass looked
  like lightning (too much wobble, too many branches) -- straighter rays and
  more rings read as glass.
- **shatter is now seeded**: the shard break used `Math.random`, so each page
  load (each render worker) broke different glass. `seed` picks the pattern.

Test: `test/crack-and-rainbow.test.ts`.

---

## 2026-09-24 — agent-orb: the AI agent as a recurring character

FX5 from the X posts (the glowing orb in the Bundance ad). **agent-orb**
(threed, three.js): a glossy sphere with a swirling three-color gradient
(brand primary -> pink -> gold by default), lit with a hard specular, a soft
second highlight and a fresnel rim. It pops in, flies an arcing path of
`stops` (`{ at, x%, y%, size }`, word anchors work), squashes and stretches
along its velocity, leaves a glow trail, lands on each stop with a damped
squash and a pulse ring, bobs while parked, and shrinks away on `exit_at`.
A transparent full-frame overlay, so it lands on any word or UI under it --
the same orb in every ad, pairing with the flow's path dot.

Measured on the way: a canvas made with `premultipliedAlpha: false` drew the
glow, trail and ring grey (three writes premultiplied color either way).

Test: `test/agent-orb.test.ts` (lands on each stop, arcs between, shrinks
away, seeks back exactly).

---

## 2026-09-24 — screen-cloud: product screens at depth, a real depth of field

FX4 from the X posts (the screenshot cloud). **screen-cloud** (threed,
three.js): captures or screenshots float at depth around a hero (screen 0);
the camera drifts through and `focus` pulls from screen to screen on words
(`{ at, screen }`, anchors work), each pull framing its screen centred at
about half the frame height. The blur is per screen from its true distance to
the focus plane: a 12-tap disc at a mip-biased level in the shader (mip bias
alone barely read as depth), rounded corners and a soft shadow drawn there too.
No screens -> UI mocks in the accent color.

Measured on the way:
- Only the hero showed. GSAP renders a timeline's children in start order,
  so opacity tweens starting after 0 ran AFTER the proxy render tween and it
  drew their stale (zero) values. The entrance now lives inside the one
  render pass (`apply(t)`), so every frame is a pure function of time.
- Pure-hash angles bunched half the cloud off-frame; angles are now spread
  evenly with jitter, and screens nearer than the hero stay wide of it.

Test: `test/screen-cloud.test.ts` (every region of the frame gets a screen,
the pull reframes, seeks back exactly).

---

## 2026-09-24 — card-cascade and crt-screen (from the Bundance spec ad)

Two effects Marc picked from the X posts he sent:
- **card-cascade** (props): overwhelm as a long 3D row of cards standing up
  one after the next like dominoes, the camera sliding along; a cursor
  hovers cards and tags pop ("???"); on the word the row and its ground
  drain to grey. `style` product (image/emoji, name, stars, price) or email
  (sender, subject, preview lines -- "the same email, to everyone"). CSS 3D
  (the card text stays crisp); the grey ground is its own layer (GSAP cannot
  tween background-image).
- **crt-screen** (effects): the old TV -- curved glass (an SVG displacement
  map computed once), phosphor triad, scanlines, rolling band, bloom,
  power-on from a line, glitches, power-off to a dot; a word ("2008") or an
  image (the Old Chimp on the set). It FITS its box (covering a tall box
  cropped the bezel).

Tests: `test/card-cascade.test.ts`, `test/crt-screen.test.ts`.

---

## 2026-09-24 — speaker-3d: captions that live in the room with the person

After the camera-3d-captions demo Marc sent (jake11moran / HyperFrames): a
big key word stands BEHIND the head, small words build in front, a ring of
text wraps around the person, one camera moves it all, silhouette wipes
between thoughts. We already had the hard part -- the take's alpha copy
(core/take-matte.ts) -- so it is one component that draws the take itself:
the room (raw take) under the back words under the person (alpha cut-out)
under the front words under the wipes.
- **It IS the speaker layer.** `isSpeakerLayer` counts `speaker-3d` (src
  "speaker"); `speakerBackgroundOf` is always alpha, so the scene renders
  inside (never the base fast path) and `missingSpeakerCopies` asks the
  matte for the cut-out when the take lands. `bindSpeakerLayerData` gives it
  both copies (`src` = alpha, `room_src` = raw) and, unlike a plain video
  speaker, keeps it before any take exists (the captions still perform).
- **The room and the person move as one.** The room copy holds the person,
  so offsetting the two shows a double; depth comes from the text layers
  (back 0.85x, front 1.4x the camera move) -- as the demo does.
- **Defaults that survive the cut-out.** A centred big word narrower than a
  head vanished whole behind it (measured: "feel"); it now scales to ~42% of
  the frame (capped), later big words alternate to the sides. The ring sits
  at the neck (at head height its near arc crossed the mouth).
- The silhouette wipe is the alpha copy under a `brightness(0)` WRAPPER
  (the capture swaps each <video> for a still and does not carry `filter`).

Test: `test/speaker-3d.test.ts` (speaker rules, both copies, no-take
captions, layer stack, ring halves, big-word width, anchors).

---

## 2026-09-24 — Playground cleanup: the app's skin, the session's tenant, every component opens

Marc: reskin the playground to match home and Studio; drop the tenant field;
Mockup and Scene Template components fail to load.
- **Every component opens.** The catalog groups by the schema's `category`,
  and the Playground asked for `<category>/<type>` -- but a category is not a
  folder: all 17 scene templates ("scene-template", in `scene-templates/`)
  and four mocks ("mockup", in `mockups/`) answered "Component source not
  found". They are live components (boards cast `st-logo-close`, the writer
  casts the Quotient mocks), so fixed, not deleted: catalog entries carry
  their real `dir`, the client asks by folder, and `findLibraryFile` (source,
  schema, defaults routes) resolves either (never outside the library). The
  four "mockup" schemas say "mockups": one MOCKUPS section.
- **Previews in the brand.** The preview page's defaults were the old dark
  slate theme (white text), so scene templates -- which draw their own light
  backdrop -- previewed white on white. The preview now takes the tenant's
  brand kit through the assembler's own `generateBrandCSS` / `generateFontLinks`
  (light defaults without one), and sizes its body to the iframe (1080x1920
  previews had been laid out landscape).
- **No tenant field.** The page wears the home rail (Films / Team / Brand /
  Components, Components on) and boots with the home shell's `bootHome`:
  a `?tenant=` link wins, else the login session, else sign in.
- **The app's skin.** quotient-theme tokens throughout (the transparent
  48px bar, white panels, the near-black primary, Studio's compact buttons);
  the dark slate palette is gone.

---

## 2026-09-24 — Two phones side by side (phone-lockscreen at half width, label)

The "Same customer, two companies" board puts two lock screens side by
side. At half width the component broke: the scene's `.mp-component * {
max-width: 100% }` squeezed its 1080-wide design stage to the box before
the scale applied (sliver notifications, the clock off-center) -- every
earlier use was full-frame, so it never showed. The component opts out, as
quotient-flow and the captured components do. New `label` (+ `label_color`):
a big name over the phone ("Company A"), the clock stepping down for it.

---

## 2026-09-24 — Series review fixes: flow kinds read off titles; a board beat can be voice-only

Reviewing the ten series boards (problem-first ads, one per product area)
turned up two gaps:
- The writer gave quotient-flow steps kinds it does not know ("action",
  "ai"), so Slack / Update Person / CRM steps all fell back to the mail
  icon. An unknown kind is now read off the step's title (Slack, CRM, lead
  score, HTTP, notify, owner/person, delay, conditional, agent/enrich,
  email vs AI email, events).
- `update` could set a built scene's `transparent_background` but not a
  board scene's, so a split of two phones (or a full-screen flow) could not
  be made a full graphic beat with the person's voice over it. The board
  scene edit takes it now.

---

## 2026-09-24 — The step picker joins the panel (flows-add-step)

Marc captured the flow editor's "add step" picker and asked for it in a core
component. It is the side panel in another mode (342px, the panel's width),
so it became `quotient-flow-panel`'s second view: `view: "add-step"` shows
the picker grid (Delay, Send Email, Conditional, AI Email, Update Person,
Update Lead Score, Send to CRM, Notify User, Send Slack Message, HTTP
Request, Agent -- 86px tiles, 24px icon over a 14px label, the grey hover
wash, as measured). Script: `view` switches views (seek-safe), `pick`
hovers and presses a tile. "Add step -> Send Email -> its settings" is
view add-step, pick, view settings. `quotient-flow` learned the three
kinds the picker has and it lacked (ai-email, lead-score, crm), so the two
share one vocabulary.

---

## 2026-09-24 — Word times on a cast set directly; the flow holds before it rides

Putting quotient-flow on beat 3 of the signals ad through the update tool:
- `update` re-timed a board scene only when its lines or sounds changed,
  so a cast set directly with `"@together"`/`"@acts"` kept those times at 0.
  A `components` edit now re-times the scene (anchors extracted, resolved).
- `enter.at`/`exit.at` were typed number-only, so a cut on a word bounced
  off the schema; they take a word anchor now, like component data.
- quotient-flow's camera pre-rolled into its first move: in a 3.3s beat the
  push-in began while the flow was still unfurling and the whole shape never
  showed. Without `camera: "follow"`, the first move now starts on its
  word.

---

## 2026-09-24 — A Quotient flow that builds itself (quotient-flow, quotient-flow-panel)

Marc captured the flow editor (diagram + step panel, after the capture fix
above) and asked for components: the diagram unfurling node by node,
highlighted nodes that twinkle, a path through the flow, all scripted; the
panel separately, to assemble beside the diagram in another video.

- **`quotient-flow`** (mockups): not the frozen capture -- a flow drawn from
  a list of `steps` (trigger, event, agent, conditional, email, slack, http,
  notify, update, delay, end), in the look measured off the capture (192px
  cards, 10px radius, the two-layer shadow, grey bezier connectors, True/False
  pills, trigger tab, Quotient mark on AI steps, the dotted canvas). It lays
  itself out: rows by longest path, branches side by side (a tree over
  single-parent edges), a step with two `after`s centered under what it
  merges -- the product's own shape. Unfurl: row by row, branches together,
  each connector draws in and its step pops; a step's own `at` overrides.
  Script: `highlight` (glow + finite-repeat twinkle), `path` (a dot runs
  through a list of steps, an accent trail on each connector, each step
  pulses and stays lit; curves sampled analytically, no DOM measuring),
  `focus`/`fit` camera moves. Word anchors everywhere.
  With no data it shows Marc's onboarding flow, anonymized.
- **The ride-in camera**: three branches on a 9x16 fit at UI size put text
  at ~15px on a 1080 frame. A path now rides in close (zoom 2.2) whenever the
  fitted flow is too small to read (fit zoom < 1.5), unless the board pins
  `camera: "fit"`; `camera: "follow"` also rides the unfurl.
- **`quotient-flow-panel`** (mockups): the step settings panel (Edit /
  Analytics / History tabs, sections of select / input / note / radio
  fields), default = the real trigger panel. Script: `type` (caret,
  character by character as timeline sets -- seeks both ways), `select`
  (dropdown swaps; a radio found by the option named), `highlight` (ring).
- Gotcha recorded: the scene's `.mp-component * { max-width: 100% }`
  squeezes anything inside a zero-width positioned layer (the flow's world);
  both components opt out, as captured components do.

Tests: `test/quotient-flow.test.ts` (layout, unfurl order, script: glow,
twinkle, lit path only, trail, ride-in; anchors; panel type/select/seek-back).

---

## 2026-09-24 — Capturing a flow editor (extension 0.33.5)

Marc's capture of a Quotient flow (a React Flow canvas in a centered dialog)
came back with a blank replica. Reproduced with real React Flow in a
Tailwind-v4-style dialog; four serializer faults in `recorder-extension/capture.js`:

- **The root was flung out of its box.** It was positioned like any absolute
  element: measured against a positioned ancestor OUTSIDE the pick (the
  dialog's full-screen overlay), then shifted again by the `translate:-50% -50%`
  that centered it (the standalone property, which only `transform` matrices
  were subtracted for). The root now always sits at 0,0 of its box
  (position/offsets/margins/transforms not baked; any visual scale is still
  reproduced by the root scaler).
- **Zoomed layouts squashed by zoom squared.** Absolute elements inside a
  scaled container (React Flow's viewport: translate + scale) were placed in
  VISUAL px and the baked scale applied again. They are now placed in layout
  px: `offsetLeft/Top` when the containing block is the offset parent, else
  the rect difference divided by the containing block's scale, minus the
  element's own translate (matrix or standalone, % resolved) and its margins.
  Transformed ancestors now count as containing blocks.
- **Connector lines vanished.** SVG elements were diffed against HTML probe
  defaults (`createElement("svg")` is an HTML unknown element), so the edge
  `<svg>`'s `overflow:visible` was skipped and every line clipped to the
  300x150 default box. SVG now probes as SVG.
- **Arrowheads and gradients pointed nowhere.** Ids were stripped from SVG
  elements that `url(#id)` references. SVG keeps its ids.

Test: `web-capture.test.ts` "a flow editor in a centered dialog" (fails on
the old serializer: dialog 260px off).

---

## 2026-09-24 — The captions follow the lines

Trimming three beats of the signals ad (proj_de974ad1) left their caption
lanes reading the ORIGINAL sentences ("Your customers are telling you
exactly what they need", "right email, right then"): a lane is cast once
from the scene's words and nothing rebuilt it, so the render would have put
words on screen the take never says. `recaptionIfStale` (core/captions.ts)
now runs on every re-time (retimeSceneWith, board and built scene): a lane
whose words no longer match the spine's is recast from them -- phrases and
anchors -- keeping its look (scatter/plated, scrim, fonts, position); a
matching lane is untouched. The update tool now re-times a scene whose
lines it edits (as the board's own edit route already did), so the same
follows there, and the take need's lines follow too.

---

## 2026-09-24 — Adding a sound where you would look for it

Marc, after the Effects-lane sounds shipped: "is there a way to click on the
row in the timeline and have it come up... or maybe just add it to the popup
we are using for zoom/pan." The only way in was the lane's unlabeled gutter
icon. Now:
- **Click an empty spot on the Effects row**: the playhead goes there and the
  Sound editor opens at that moment, in the scene under it (blocks keep their
  own clicks). The row shows a copy cursor and says so on hover.
- **"🔔 Add sound" in the preview-click popup**, beside Zoom / Pan / Rotate /
  Add text (scene and element selections): a sound at the playhead.
The gutter icon still works.

---

## 2026-09-24 — Sound cues: a sound effect is an EFFECT

Marc: "do we treat sound effects like other effects like zoom or pan?... these
do not feel like they should be on the music track, these feel like
effects." They were not: a sound effect was a film-level audio track at an
absolute film time, placed from Studio's picker after the build -- it
drifted whenever a scene re-timed (a take, a trim), sat on the audio lane
with the music, and the storyboard could not plan one.

- **`scene.sfx: [{at, id, volume}]`** (core/scene-sfx.ts), beside
  `camera_moves`, on the board and the built scene. `at` is scene seconds or
  a word ("@emails" / {word, edge, offset}) resolved by the same spine as
  every component time -- applySpine now resolves sound cues too, so a take
  re-times them. `id` accepts the house short names ("thud" -> house-thud).
  Files are copied into the project once (ensureSoundFiles): on an update,
  on a Studio save, and before every render.
- **Render**: each cue is an sfx track at the scene's start + at on the
  film clock (transitions included), in all three mix paths, next to the
  clips. Carried board -> build at the one choke point (generateScene) and
  in storyboardToSaved.
- **Writers**: the update tool takes `scenes[].sfx`; the storyboard writer
  has an `sfx` field (0-4 point sounds on moments the viewer SEES land;
  never beds). The Plan shows them: "🔔 ding ×3, thud".
- **Studio**: sound blocks on the EFFECTS lane (amber, named, a readable
  minimum width), not the audio lane; clicking one opens the camera-move
  style editor (sound with a ▶ preview, on a word or at a time, volume,
  delete); the Effects lane's gutter icon adds a sound at the playhead (the
  lane now shows on every built film -- it is where effects are added). The
  preview plays cues at scene start + at. Saved via
  `POST /api/scene-sfx/{t}/{p}` (built scene + board, re-timed, files in).
- Beds (room tone, a riser under a montage) and existing hand-placed sfx
  tracks stay on the audio lane, untouched.

---

## 2026-09-23 — phone-lockscreen: the consequence beat

The signals ad's beat 2 ("their clicks live in one tool, their deal in
another, your emails in a third") failed as three disconnected tool
fragments -- a diagram of systems. Research on the category (identity
resolution's "one customer, three people"; B2B skit ads) pointed at showing
a consequence instead. Marc chose the lock screen over a tools group chat:
"I don't think it's obvious in A that something bad has happened... a lot of
mental calculations."

New house component **phone-lockscreen** (mockups): date + clock, then
notifications that land at their `at` newest-on-top (older ones slide down,
as a phone stacks them), then a stamp that slams ON the newest one (over its
body, title still readable) with a jolt. Every time takes word anchors. The
stamp's first placement straddled two cards and hid "Deal moved"; under the
stack it fell into a Reel's bottom-18% caption band -- both measured, both
rejected; the test pins it on the newest card and above that band.

(chat-simulator's schema offers platform "imessage" but the component
ignores it -- always a desktop Slack window. Left as is; noted.)

---

## 2026-09-23 — The writer can see what goes inside a list

The signals ad's "one person, three strangers" beat rendered a kanban with
"UNDEFINED" column headers and an "[object Object]" card: the writer used
`name` for column titles and `{title, subtitle}` for cards. Not a writer
whim -- it could not see the fields:

- **The catalog** printed every array as `array<object>` (or
  `array<undefined>`), never the item's fields. `itemShape` now prints them:
  `columns: array<{title: string, cards: array<string>}>`, enums inline, one
  level of nesting. Every component with a list of objects (metrics,
  columns, events, markers, stats, steps...) benefits.
- **Eight schemas** declared array items malformed (fields straight under
  `items`, no `type`/`properties`): kanban-board, calendar-view, form-wizard,
  world-map, us-map, bubble-map, map-route, number-counter-row. Normalized;
  a test walks every schema so it cannot come back. The playground's array
  editor now shows their sub-fields too.
- **kanban-board** tolerates the obvious variants (name/label for a title;
  `{title, subtitle}` cards render "title · subtitle").

---

## 2026-09-23 — The audience page as a creator-cut SPLIT: refit, zoom, and the writer knows how

Re-drafting the signals ad around audience-person-detail (proj_de974ad1)
surfaced four things the component needed to be a real split:

- **A plain position does not make a split.** On a tall speaker frame the
  build re-docks every surface into bands that miss the face, so
  `{y:0, height:50%}` rendered as a strip mid-frame. The split is a cut-in
  screen whose data carries `use: "split"` (`enter {effect:"cut", at:0}` for
  the whole beat): pinned to the top, sized from the face, the rig slides
  the person under it. The storyboard writer's `enter` description now says
  so; the Plan reads such a component as **Split**.
- **Fit after layout.** The box is sized after the component builds; a fit
  computed once used the fallback size (a feed focus showed the Details
  column). capFitFocus refits on a ResizeObserver.
- **`data.zoom`.** Even filling the band, feed titles were ~12px in a 1080
  frame -- unreadable in a Reel. zoom closes in from the region's top-left
  (the newest rows); 2 puts titles at ~25px.
- **Edges clamp.** Padding around a region at the page's edge exposed the
  speaker behind it as a dark strip; the translate now stops at the page.
- Beat 7 on a 9x16 uses `focus: "feed"`: a landscape page contained in a
  tall frame is a thin band; the full-height feed is the story.

---

## 2026-09-23 — Quotient audience pages in the house library; the activity feed moves

Marc captured three Quotient pages into his tenant (audience-person-detail,
audience-company-details, audience-people-list) and asked for them as shared
components, with the detail pages' activity feeds scriptable ("new activities
entering the feed... grouped like you see in the component... all event
types, including custom product and CRM events"), and the person page's
details column fixed (it ran off the right edge).

- **`shared/activity-feed.js`** (inlined like capture-performance.js):
  `data.activity` (or `{action:"activity"}` rows in `data.script`, which the
  capture verbs no longer trip over) lands events at `at`. Each row is CLONED
  from a real row and inserted at the top of the day group its `date` belongs
  to; a new day is cloned from an existing group and slotted in date order.
  19 event types (email sent/delivered/opened/clicked/replied/bounced,
  unsubscribed, page view, form, signup, meeting, deal stage, CRM event, lead
  score, list, property, flow, product event, custom) with `detail`, `name`,
  `source` pill, `date` (ISO | today | yesterday | -N against `data.today`),
  `time` (default "Just now"). Captures freeze every box's height, so the
  feed frees its groups' heights -- otherwise new rows were squashed into the
  old box and a cloned day kept its template's height (both seen in renders).
- **`data.focus`**: full (default, contained and centered) | feed | details.
  A named region fills the box's width or its height, whichever is bigger,
  top aligned and left aligned -- a split's top half never ends in an empty band.
- **Person page off the right edge**: it had been hand-edited to a
  right-anchored "cover" scale with `justify-content:flex-end`; it now uses
  the standard contained fit.
- **Every word was in serif** on all three, for two reasons, both fixed at
  the root: (1) `parseComponent` took the FIRST `<style>` in the file -- a
  LinkedIn icon's SVG `<defs><style>` inside the captured markup -- so the
  component's real styles (font, fit) never applied; style and script now
  come from after `</template>`. (2) The capture extension embedded Inter's
  CYRILLIC file (157 glyphs, no Latin): it took the first @font-face per
  weight and ignored `unicode-range`. It now reads the range and prefers the
  file covering Latin (extension 0.33.4). The three components carry the
  Latin variable Inter (48 KB).
- **Shared means anonymized.** House components reach every tenant; the
  captures carried a real customer (name, email, photo, workspace id), the
  Odin company's people, and twelve real subscribers' personal emails. All
  replaced with demo people (Sarah Chen at Northwind; the people list
  replaced by position, never by matching names -- matching missed four rows
  the broken layout had hidden). The one photo (75 KB, embedded 51 times,
  3.8 MB of a 4.2 MB file) is an initials SVG; the person page is 453 KB.
- **People list layout**: nested `<a>` in the capture re-parented on parse
  (avatar at the bottom, each email in the row below). The Person cell is
  rebuilt clean: initials, name over email.
- The Plan reads `audience-*` as a Screen.

---

## 2026-09-23 — Hotfix: renaming a film turned every "s" into a space

Marc: typing "Customer" into the header name saved "Cu tomer". The rename's
whitespace collapse was written `/\s+/g` in the TS source; Studio's page is
one template literal, which eats a single backslash, so the page ran
`/s+/g` -- every "s" became a space. Doubled (`/\\s+/g`); the test's
rename now contains an "s" (the old one happened not to) and asserts no
`.replace(/s+/g` or `.split(/s+/` reaches the page. proj_de974ad1's name
restored.

---

## 2026-09-23 — Studio: the film's name, renamed in place (the picker is gone)

Marc: "remove the giant project dropdown and replace it with an editable
inline project name that only shows it editable when you click on it like
with the plan fields." The header now reads `Studio / <film name>`; the name
is plain text until clicked, then takes the Plan cell's focus ring. Enter
saves, Escape reverts, an empty name reverts. It writes through a new
`PATCH /api/projects/{t}/{p} {name}`, which leaves `updated_at` alone so a
rename never marks a render stale. The Plan and board titles and the tab
title follow. Choosing a film is Home's job now (the Films arrow): Studio
opens the film in the URL, and a bare /studio goes home.

---

## 2026-09-23 — A storyboard redraft no longer leaves a scratch film behind

Marc: "why is there 2 projects now?" A redraft (generate mode=storyboard +
project_id) runs the pipeline in a scratch project and copies its board onto
the film -- and never removed the scratch, so every redraft added a second
film with a new director-given name (proj_4dfaa63e's redraft left
proj_2f214503, deleted with Marc's OK). The build path already removes its
working copy; the redraft path now does the same once the board is saved,
unless the copied board still references the scratch dir (then it is kept,
loudly). A scan of the tenant found three older leftovers of the same kind
(board-only twins of another film's board), left for Marc to confirm.

---

## 2026-09-23 — Plan is where a board opens; cutaways read as cutaways

- Studio opens an unbuilt film on **Plan** (Marc: "can you make plan the
  default tab"). Another film resets to Plan; the same film keeps the view
  you were in, so a revision's reload does not bounce you off the board.
- The Plan's shot reading missed creator-cut **cutaways**: the first draft of
  the Quotient Email reel (proj_4dfaa63e) cast Claude/Slack/Quotient as
  one-second `enter:{effect:"cut"}` flashes inside speaker scenes and every
  row read "Speaker". A proof that cuts in on a word now reads
  **Speaker + cutaway**.
- `shot` is now required on the writer's add_scene tool: the first live
  board after the Plan shipped wrote none (every cell fell back to the
  visual notes); the redraft that asked for them explicitly wrote them all.

---

## 2026-09-23 — The PLAN view: the film as one table (replaces Script)

Marc, looking at a beat-by-beat table drafted in chat for the Quotient Email
ad: "I really like this planning view of film. It is easy to digest visually
and even the script... I am looking for a easy way for my marketing head and i
to collab on a film. Our current storyboard is actually really hard to get a
feel for." The board opens ONE scene with every field; Script showed the whole
film but only its words. The table shows every scene with the four things a
reviewer weighs: what the beat is for, when it lands, what fills the frame,
and what is said.

- **Studio: Board | Plan.** Plan replaces Script on the rail switch. Columns:
  # (opens the scene on the board), Beat, Time (running span, amber "N s of
  speech" when the line outruns the beat), Shot, Line. Beat/Shot/Line edit in
  place and write through the board's own `PATCH /api/storyboard/{t}/{p}/scenes/{i}`
  -- one store. Enter commits a beat or shot; in a line it is a new sentence.
  The footer (re-draft, build) stays on screen.
- **Shot = kind + sentence.** The kind (Speaker / Split / Screen / Footage /
  Image / Motion graphic) is READ off the scene's data in `core/film-plan.ts`
  (person grammar and not a takeover -> Speaker, a `use:"split"` proof ->
  Split, product mocks / screen recordings -> Screen, ...), so it cannot
  disagree with the build. The sentence is a new optional `shot` field -- the
  storyboard writer is asked for it (under 15 words), the update tool and the
  surgical writer carry it -- falling back to the first sentence of
  `visual_notes` on older boards (shown muted). Emptying the cell hands it back.
- **Drag a beat by its grip** -> `POST /api/storyboard/{t}/{p}/order {order}`
  (`order[k]` = old index landing at k). Board-only (409 on a built film,
  whose scenes are their own list). Takes and speaker clips follow their scene
  (they point at it by position); the stills are renamed with it and the
  cards re-shoot. Only the grip arms the row, or every text selection in a
  cell would start a drag.
- **generate's storyboard job returns `plan`**, the same table as markdown,
  and the generate tool description tells the client to show it first -- so a
  film starts as a plan two people react to. (Not in MCP_INSTRUCTIONS: that
  page is capped at 5000 chars.)
- Script's one-field editor is gone with it; `speechSeconds`/`fitSecs` stay
  (the Time column and the rail's fit use them). Comments per row are the
  natural next step for the two-person loop -- deferred until the view is used.

---

## 2026-09-23 — Deleting the film you are in sends you home

It used to drop `?project` and reload Studio: an empty editor and a picker,
for a film that no longer exists. Now it goes home -- to the exact view left
behind (search, filter, sort) when Studio was opened from there, else the
tenant's shelf. The back arrow and the delete now share one `homeHref()`, so
there is a single idea of where home is.

---

## 2026-09-23 — The SCRIPT view: the film as one continuous talk track

Marc, on Descript's script editor: the viewer hears one voice, so writing the
talk track in twelve separate boxes hides how it flows. A second view of the
storyboard, not a second store.

- Studio's draft view gets a **Board | Script** switch. It took three tries to
  place, and the third one is the only defensible answer. Inline after the film
  name it read as part of scene one; opposite the title it was still a control
  sitting above ONE scene's card that silently changed the whole page's SCOPE.
  Marc: "the script view shows all the scenes in one view, while the board view
  shows you just a single scene... it doesn't seem like it belongs there."
  Right: it is a NAVIGATION mode, so it lives on the navigator -- the top of
  the scene rail, which is the film-level list in both modes.
- **ONE TEXT FIELD**, second pass. The first build was a textarea per scene,
  which LOOKED like a document but was not one: you could not select across a
  boundary or paste a whole speech in. Marc: "it's just one solid text area and
  I'm just writing my speech." It is now a single field where a line starting
  with `##` opens a scene. Placing a scene, renaming one, and moving a sentence
  across a boundary are all just typing. A speech pasted with no markers stays
  one block rather than being lost.
- **ONE scene list.** The first pass put a ledger beside the field while the
  rail sat on the left: two lists of the same scenes. The RAIL carries the fit
  now (speech against duration, amber when the words do not fit) and follows
  the caret; clicking a scene in it jumps the caret to that scene. The main
  pane is nothing but the field.
- **One store.** The script is a projection of the scenes; saving writes back
  through the SAME route the board card uses (`PATCH /storyboard/{t}/{p}/scenes/{i}`),
  one scene at a time -- and that route already takes `label`, so renaming a
  scene from its marker line came free. A copy would have meant two sources of
  truth and a sync problem forever.
- **Structure is not silently changed.** Adding or removing a `##` splits or
  merges scenes, which is a board operation (durations, components, camera
  moves), not a text one. The view counts the breaks, names exactly what
  changed, and refuses to save rather than guessing at the mapping. Deterministic
  board split/merge routes are the next step if this view earns them.
- **The fit signal**, which is the reason to look at it: narration runs about
  2.6 words a second (~155 wpm), so each scene shows "3.5s of speech in 3s" and
  goes amber when the words do not fit the cut. The board's own beat convention
  is honoured -- a line that says only `(pause)` holds 0.6s of silence, not
  words. Totals live in the header and move as you type.
- **Not offered blindly.** A voice-led grammar (speaker, screencast,
  creator-cut, launch-film, editorial) or a board that already has lines gets
  the view plainly; on a tempo-cut, where on-screen TYPE is the voiceover, it
  says so rather than inventing a talk track the film does not have.
- Duration is deliberately NOT retimed from the text. For a film with a take
  the measured spine could do it honestly; for everything else duration is
  authored, and silently recutting a film because someone typed a sentence
  would be worse than the problem.
- THE ESCAPING TAX, twice in one sitting (CLAUDE.md's standing gotcha): this
  file is one template literal, so `split('\n')` emitted a raw newline and broke
  the page, then `/^\(pause\)$/` emitted `/^(pause)$/` and `\s+` emitted `s+` --
  a word splitter that split on the letter S. Both PARSED fine and quietly
  produced nonsense (12 words costed at 1.2s). `test/script-view.test.ts` now
  asserts the regexes survive into the page, because the failure is invisible.

---

## 2026-09-23 — A built film kept being called a board

Marc: "some films that are fully built out and even rendered still have the
board tag." Five of 181, and three of them were films I had relabelled myself
an hour earlier.

- **The cause**: `update({storyboard})` ended with an unconditional
  `project.status = "storyboard"`. Editing a board -- even repairing one, which
  changes nothing about what the film shows -- knocked a BUILT or RENDERED film
  back to the board state. proj_2ba9de13 went from `rendered` to `storyboard`
  with its mp4 still sitting on disk. Now only a `draft` moves forward into the
  board state; staleness was never the status's job (`render_stale` is derived
  from the mp4's mtime against `updated_at`).
- **The deeper fault**: the card believed the record. `p.rendered` is FALSE on
  the raw project for every one of the five -- it is computed by
  `renderStatusFields()` at read time, not stored -- so a film whose status had
  drifted had nothing left saying it was ever made. The card now reads what the
  film IS: `rendered` from the mp4 ON DISK (its mtime joins the index's cache
  key, since a render does not always touch project.json), and `built` from
  whether any scene has components. A status field cannot mislabel a film again.
- The filter chips move with it: Built = has scenes with something in them;
  Board = a film with nothing in its scenes yet.
- `test/library.test.ts` pins both, including the source guard against the
  unconditional demotion. An older fixture had to change meaning with it: a
  "storyboard" film holding a component is BUILT now, which is the point.

---

## 2026-09-23 — "[object Object]" in the board: a round trip that ate its own data

Spotted while scanning every project for component types (the tenant-components
hunt): three films carried the literal string `"[object Object]"` as a scene's
component list.

- A board scene's `components` are `Array<string | StoryboardComponent>` -- a
  bare type name OR a full object. Studio's scene editor rendered the field with
  `(b.components || []).join(', ')`, which turns every OBJECT into
  `"[object Object]"`, and saved it straight back with
  `split(',').map(trim)`. So opening that modal and pressing Save on any scene
  whose board components were objects destroyed the type AND its data.
- Both ends now go through `boardCompNames()` (show the type) and
  `boardCompsFromNames()` (map the typed names back onto the ORIGINAL entries,
  so editing the text keeps each component's data; a newly typed name becomes a
  plain string).
- `test/board-components.test.ts` pins the round trip, including that adding and
  removing a name leaves the other components' data intact, and that the
  stringifying `.join(` is gone from the editor.
- The three films were repaired from their BUILT scenes, which still knew the
  real types: proj_21bd3c13 (the original) and the two copies made from it, all
  scene 5 -- one bad save, carried forward by `duplicateProject`. Re-scanned:
  0 remaining.
- Noted, not fixed: the `update` tool's board schema accepts only object-shaped
  components, while the type (and the builder) also allow bare strings.

---

## 2026-09-22 — The workshop joins the rail

"What about the component playground? would be nice to have it linked into the
home page somehow."

- The rail's icons are QUOTIENT'S OWN FAMILY: Lucide, 24-viewBox strokes, drawn
  the way the app shell draws them (`fill:none; stroke:currentColor;
  stroke-width:1.7; round caps` -- quotient-app-shell.component.html:170).
  `users` is lifted verbatim from that nav so Team looks the same in both
  places. They were emoji before.
- The rail gets a second group, under a rule: **Workshop -> Components**.
  CORRECTED same day: the link first went out WITHOUT the tenant, on the
  reasoning that the component library is global. The house library is; whose
  components to show beside it is not. The playground already has a My
  Components tab that reads `?tenant=` off its own url, with its own list /
  source / schema / delete routes that already know the captured layout (flat
  html, schema under `captured/`). Sent there tenant-less, that tab just reads
  "enter a tenant id". The link carries the tenant; the test asserts it.
- The playground gets a **Home** link in its topbar, carrying the token. It was
  an address you had to know; now it is reached from home and returns there.
- Checked before assuming: `/playground` IS behind the auth middleware (401
  unauthenticated, including its catalog API). It has no TENANT scoping, which
  is correct for a global library, not an oversight.

**A note on how this went wrong**, because the shape is worth remembering: asked
whether the tenant had user components, I answered from `list target='components'`
-- which calls `listComponentCatalog()`, house directory only, no tenant
argument. It could not have known. The "evidence" was a 194-vs-192 count whose
two extras were `film-polish` and `image`: house components with no schema file,
appearing when counting `.component.html` and vanishing when counting schemas. A
counting artifact, read as a fact about someone's data. Marc pushed back
("I one hundred percent created them"), and a scan of all 181 projects for types
absent from the house library found four of his: `linkedin-feed-post`,
`x-fox-news`, `getquotient-desktop`, `canva-skip-navigation`. THEN, still not
having read the playground's own client, I scoped a four-route rewrite around a
feature that was already finished. The tool worked; the link into it did not.
Read the client before redesigning the server.

---

## 2026-09-22 — Home is a place: one rail for Films, Team and Brand

Marc: the cards are not the same size; make this page auth like Studio; put
the left nav on Team too; and "brand is a tray that comes out on studio -- need
to turn it into a page."

- `preview-app/home-shell.ts` (new) — the shell all three share: tokens, the
  rail, and `bootHome()`, which resolves the tenant the way Studio does (the
  link, else `/auth/me`, else sign in), wires the three items, and shows WHO IS
  SIGNED IN with a sign-out. Three pages, one room.
- **The brand kit is a page.** It was a 189-line tray that slid out of Studio,
  which meant the tenant's colors, voice and assets were reachable only while
  editing a film. Ported whole to `/brand` (`preview-app/brand-page.ts`):
  colours, style, voice, guidelines, fonts, logos, assets, drag-drop upload.
  The tray and its CSS are gone from Studio -- that header was the thing to
  clean up, and it now carries only the back arrow.
- `/team` moves onto the rail too, restyled in the shell's tokens.
- **EVERY CARD THE SAME SIZE**, measured rather than eyeballed: the meta block
  reserves two title lines whether or not the title needs them, so a long name
  no longer makes its card taller than the one beside it. `test/home-pages.test.ts`
  renders a shelf of 16x9, 9x16, 1x1 and 4x5 films with titles of wildly
  different length and asserts ONE distinct width and ONE distinct height.
- The same test pins the rail on all three pages (every item present, the
  current one marked, each href carrying the tenant) and that the brand page
  kept the kit's controls. `team-access` now guards the shell, where the rail
  is defined.

---

## 2026-09-22 — Home: a rail, and cards that page through their scenes

Marc, on the library: the cards should carry the per-scene stills Studio shows
down its left side and let you cycle them; every card the same size whatever
the frame; and Team and Brand belong here, not in Studio's header ("it's a bit
of a mess"). Also -- a shelf of nothing but placeholder letters, because of the
cookie-session poster bug (previous entry).

- `core/poster.ts` — `ensureProjectPoster(t, p, sceneIndex?)`. The COVER may
  come from the render (the film as it plays); a NAMED SCENE is always
  photographed, so paging shows the scene itself rather than a guess at where
  it sits in the mp4. Cached per scene as `poster_s{N}.jpg`.
  `GET /api/projects/{t}/{p}/poster?scene=N`.
- The card pages with ‹ › on hover and an "n/total" counter. Position 0 is the
  cover; 1..n-1 are the scenes. Stills are fetched only when someone actually
  pages, so a shelf of 251 films still costs one still per card.
- HOME has a left rail: Films, Team, Brand. Studio's header loses both buttons
  and keeps the back arrow. Brand has no standalone page, so the rail deep-links
  `/studio?...&panel=brand`, which opens the panel once the tenant resolves.
- Every card is one 16x9 box; a tall film is letterboxed WHOLE inside it rather
  than cropped to a band, with its frame named in the meta line.
- ARCHIVE HIDES, IT DOES NOT DELETE (asked directly): `archived_at` is a
  timestamp on the project record, the film and its render stay on disk, and
  Restore puts it back. Permanent delete exists only inside the archive view,
  and the bulk route refuses any film that is not already archived.

---

## 2026-09-22 — The LIBRARY: 251 films, and a way to find one

Backlog item 00, shipped. The only way into a film was its project id; finding
two films he had made himself took twenty minutes. The tenant now has a shelf
in front of Studio.

- `core/library.ts` — a card per film (still, name, runtime, scenes, frame,
  state, date) and a search over three haystacks: the NAME, the INTENT (prompt,
  narrative, treatment concept, every scene's purpose/notes/voiceover) and the
  SCREEN (every string any component carries, minus urls, ids and data URIs).
  Every token must land somewhere -- a search is a filter, not a suggestion --
  and where it lands sets the rank, so the half-remembered title beats a word
  buried in a caption. The index is in memory, per project, invalidated by that
  project.json's mtime: a search over the tenant costs one stat per film.
- `touched_at` is always present. 111 of the 251 real films have no
  `updated_at` at all, so date sorting had holes in it; it falls back through
  `created_at` to the file's mtime.
- COPIES ARE THE NORM (ten "Quotient Analytics — what if you could just ask",
  eight "One brief, one campaign"). Films sharing a name collapse into one card
  led by the rendered one, with the rest carried as `copies` and expanded in
  place. The shelf shows IDEAS.
- `core/poster.ts` — the still, made on demand and cached beside the output: a
  frame a third of the way into the render when there is one (frame 0 of a film
  is usually its fade-up), otherwise the first scene photographed past its
  entrance. Behind a gate of two, and the page only asks for posters of cards
  actually on screen -- 251 films must not launch 251 browsers to show twelve.
- ARCHIVE, not `rm`: `archived_at` on the project takes a film off the shelf
  and is reversible; permanent delete only exists in the archive view, and the
  bulk route refuses to delete a film that was never archived. The way to clean
  up 251 films should not be the irreversible one.
- Routes: `GET /api/library/{tenant}`, `GET /api/projects/{t}/{p}/poster`,
  `POST .../archive`, `POST /api/library/{t}/bulk`. Page at `/library`, and
  Studio's header carries a back arrow that returns to the EXACT view left
  behind (search, filter and sort), via sessionStorage.
- `test/library.test.ts` pins the search (on-screen phrase, prompt phrase, title
  ranking, all-tokens-must-land), the grouping, the archive shelf and the date
  fallback.

---

## 2026-09-22 — The composer empties; the film should already be gone

Watching the shorter Cowork film: the home scene goes blank for nearly a
second before the cut. `send-prompt` clears the composer 0.22s after the press
(that is the app being honest), and the scene held for another 0.55s on an
empty box under a 1.8x zoom, then crossfaded. Two fixes, one of them a real
bug:

- proj_3bb7a076 scene_006: the prompt types at 50 cps from 0.25, the press is
  at 2.7 and the scene ENDS at 2.9 -- before the clear at 2.92. The last frame
  is the full prompt with the send button lit. 3.8s -> 2.9s.
- **The clear was an unpaired `tl.call`** in both `claude-cowork-home` and
  `claude-cowork-session`. A bare callback never un-does itself, so crossing
  the send BACKWARDS (the Studio scrubber) left the composer empty for the rest
  of the film. Both now write the paired boundary -- the typed text restored a
  hair before the clear -- which is the quotient-chat doctrine applied where it
  had been missed.
- `test/composer-scrub.test.ts` pins it: type, send, scrub back, the prompt is
  there. Verified it FAILS without the fix (`expected '' to be '...'`).
- Also recorded: a probe that plays past a scene's end and then seeks back is
  not measuring what the renderer sees. The renderer only ever steps FORWARD
  from 0, so a backwards-only artifact looks like a bug that is not there --
  and hid the real one, which only shows when something scrubs back.

---

## 2026-09-22 — One render per film: a second press no longer starts a second render

A film "wouldn't render". Nothing was broken: TWO render jobs were running on
the same project at once (18:44 and 18:48), both alive, both crawling -- scene
6/12 and 5/12 after nine minutes. The job queue (`job-queue.ts`) is
fire-and-forget with NO concurrency limit, so a second Render on a film that is
already rendering starts a full second render beside the first. Each render
forks a browser per scene, so the two starve each other and a five-minute
render becomes twenty.

- `render-queue.ts` — `activeRender(tenant, project)` finds the queued/running
  render for a film, and `queueRender` hands it back (`reused: true`) instead
  of starting another. Work dirs are per-job (`_work/<job.id>`), so the two
  jobs never corrupted each other -- they only competed.
- `server.ts` render tool and the Studio `POST /render` route both report
  `already_rendering` with the running job's id and percent, so the caller sees
  what it got.
- `test/render-guard.test.ts` pins it, including that one film's render is not
  confused with another's or another tenant's.
- STILL MISSING: there is no way to cancel a render. The scenes render in a
  parallel pool with no per-scene checkpoint, so cancelling means killing the
  forked workers -- a bigger change, and deploying it restarts the server,
  which kills whatever is in flight. Worth doing; not done here.

---

## 2026-09-22 — A click you can see: the ring, the tap tint, and the cut that follows

Watching the film back: "the mouse comes in, it gets to the right area, and
there's no click." The press was a 15% scale dip over two frames -- a gesture
the pointer makes to itself.

- `shared/cursor.js` — `clickCursor` now fires a RING from the arrow's point
  (0.25 -> 1.55 over 0.42s, fading out), and `clickFlash` lays a tap tint over
  the clicked element's own box for a quarter second. The tint is drawn OVER
  the mock, never into its styles, so a component's own press states keep
  working. `elementTarget` returns the box (w/h) so the tint knows its size,
  and the chat's resolver does the same for a line.
- Both carry `max-width:none`: the assembler's `.mp-component * { max-width:
  100% }` safety rule squeezed the 44px ring to the 24px cursor box and it
  rendered as an ellipse. Measured, not guessed -- the test now pins the ring's
  aspect at 1.
- `script-runner.js` — `click`/`double-click` fire the tint by default;
  `flash: false` on the action opts out.
- proj_2ba9de13: the campaign click in scene 6 lands at 9.15s and scene 7 now
  cuts in (`transition_in: none`) instead of dissolving. The click OPENS the
  campaign; a half-second crossfade smears the cause into the effect.
- Gotcha recorded: a probe that appends actions to a board it re-fetched AFTER
  writing gets two of everything. The doubled click is what made the first
  trace read non-monotonically.

---

## 2026-09-22 — A click lands ON the thing: the cursor aims at marked elements

A film that shows a pointer clicking "Created campaign" or the Tasks tab is
making a claim the viewer checks in one frame. Every mock aimed its clicks with
hardcoded percentages, which drift the moment the layout does.

- `shared/cursor.js` — `elementTarget(container, name)` returns the centre of
  `[data-cursor-target="name"]` in component pixels. The LAST match with a box
  wins: in a scrolling log the most recent thing wearing that name is the one a
  film means, and a node with no box is not a place the cursor can go.
- `shared/script-runner.js` — `move-cursor`/`click`/`double-click`/`hover`
  prefer the marked element over the mock's fallback percentages, and a target
  may now be a RESOLVER: a function called with the timeline position of the
  action asking. Only the component knows where a block that is hidden until
  its reveal will be.
- Marked up: all six `quotient-campaign` tabs, `quotient-social`'s Schedule
  button and its Publish Now row, `quotient-blog`'s Publish CTA, and every
  `quotient-chat` verb line (by entity: "campaign", "blog", "task" ...), which
  makes the conversation the LINK to the page it opens.
- `quotient-chat` publishes a resolver per entity: its blocks are built,
  measured and hidden until their reveal, so the resolver holds each line's
  place in the scroll content and subtracts the scroll the log will be at by
  the moment of the click; off-screen means there is nothing to click.
- `test/cursor-aim.test.ts` — five clicks across the four mocks, each asserted
  to land with the arrow's POINT inside the target and the cursor visible. A
  cursor that never moved is invisible, which is the silent failure mode this
  pins (the chat missed by 118px before the resolver).
- Applied to proj_2ba9de13 ("Every Call Is Content shorter v2"): scene 7 clicks
  the campaign line before the cut, scene 8 clicks Tasks before the tasks go in
  progress, scenes 11 and 13 click Schedule/Publish Now and Publish — one
  clicking language across the film, per Marc: everything that can be done in
  the UI can be done by the agent and vice versa, so there is no rule dividing
  the cursor from the highlight.

---

## 2026-09-17 — Tall-frame framing for every desktop surface, not only cutaways

The Cursor-style smoke film (proj_91b654b5, canvas-tour on 9x16): the
Slack window squeezed to the phone's width, the thread unreadable. The
framing creator-cut got (#789) applied only to cut-in proofs.

- `scene-generator.ts`: a proof surface that owns the width of a tall
  frame (slot >= 80%) with no person under it is framed on its performing
  region too (`frame_anchor`), whatever the grammar.
- `scene-assembler.ts`: `frameOf` works in the WRAPPER's own box (W x H),
  so a surface owning a band of the frame frames like a full-frame
  cutaway and always still covers its box; a framed surface with no
  entrance is framed from its first frame; a framed surface's entrance
  lands ON its framing (measured: the rise entrance tweened the framed
  window back to scale 1 half a second in).

## 2026-09-17 — The idea beat: a drawn object for a claim no screen can prove

Two more reference Story ads (Gamma: headlines over an illustrated clock,
balloons, a laptop in clouds; Cursor: one Slack thread carrying the ad)
plus Jesani's photo-and-circle cutaways. Run unpinned, the Gamma brief
came back as tempo-cut with every type beat on a bare dark field: the
writer had no way to ask for an object. The Cursor brief came back as a
canvas-tour on one slack-workspace, buildable as-is (the deploy smoke
film from here).

Decided with Marc: NOT a grammar ("idea cut") -- a grammar is rhythm, and
Jesani's film would switch grammars three times for three seconds each.
A proof KIND on the existing needs instead:
- `asset-needs.ts`: `illustration` joins PROOF_TYPES (the type already
  existed on AssetRequirementType); label "Illustration (the build draws
  it)".
- `pipeline.ts`: after media enrichment, on a person grammar, every
  `illustration` need with no file is drawn with `generateImage` (portrait
  on a tall frame), saved to the project's assets, marked provided, cast
  through `proofComponents` and its anchors resolved against the scene's
  spine (the spine pass already ran). Enrichment gets `portrait` so the
  writer's `hero_image` stills fit a tall frame too.
- `kinetic-text`: `ring: true` draws a hand-drawn loop around the LINE
  (the container that hugs the words, not the slot) once the words land,
  stroke in the brand's secondary; `ring_at`, `ring_color`.
- Writer: creator-cut THE IDEA BEAT (need + plated label + ring);
  hype-cut and tempo-cut THE OBJECT BEHIND THE WORDS (`hero_image` on a
  type beat, two or three per film); the grammar-contract test made both
  say "the world's display type", not the component's name.
- Director: a story ad (pain, flip, payoff in big lines over objects) is
  hype-cut, not tempo-cut.

## 2026-09-16 — The first full end-to-end creator-cut film: four defects, four rules

proj_f10e79cf: fresh board, one recording, built and rendered with no
hand fix. Marc: "black on black" captions; "a random little pill ...
half on, half off screen"; the captions "cracked out over the main part
of the screen" on a cutaway; "I thought we had rules for this".

- **Black on black.** The lane's plain words took the brand's text color
  (#17171c on a light brand) on the dark plate. Under a plate or a shadow
  the ink is white, whatever the brand says (`reel-caption-lane`).
- **Why the gate let it through.** Over the camera every ink finding was
  dropped ("measured against the plain page, not the camera"). Now the
  scene is measured on a DARK page and a LIGHT page as well; ink that
  fails on both fails on any camera -- the plate is its own ground -- and
  the finding stands (`pipeline.ts`, assembled-scene gates).
- **The sticker left the frame.** Side slots and bands were laid out on
  the full frame; the rig's punch-in (1.22-1.3x on the face) pushed a slot
  at the edge out of the picture. `tallSpeakerBands` now cuts the bands,
  the side slots and the corner fallbacks to the window the punch-in still
  shows; the lane, pinned to the frame, keeps the frame's own bands and
  takes 12% at the band's top, leaving the rest for a sticker or the pills
  (a close face has no side slot at all). The roomier side first.
- **The sticker read random.** The writer landed it at 0.2s and flashed
  it for a second. By rule it lands on the claim's emphasis word and stays
  until the cutaway cuts in (the cut is its exit).
- **Captions over the cutaway.** With a close face the lane sits high,
  where a framed mock's content is. For every cut window the lane drops to
  the chest band (`data.cut_top`, read by `wrapperChoreoScript`) and comes
  back with the person.

- **Rebuilt to test the four (second render):** the ink and the lane's
  drop held; two things the rebuild showed. (1) Every sticker landed on
  its emphasis word and exited on the cut-in -- the same word, so none
  showed: with the numbers resolved, a sticker needs a second before the
  cut, else it rides the cutaway and leaves with it. (2) The empty-moment
  gate ran on person scenes (the build-from-board path had no speaker
  clip wired at gate time) and its repair enlarged the caption lane to
  fill a frame the camera fills: the gate skips when the build knows the
  scene is over the camera (`opts.overCamera`).

## 2026-09-16 — The take page, third round: the lines set the floor, tap to advance, no scrolling, one camera prompt

Marc, recording the fresh creator-cut board (proj_f10e79cf) in one go:
"ripping through the words faster than any human being could actually
speak", "a long ass page ... scroll all the way down, hit record, then
scroll all the way back", "the browser keeps asking me if I can use the
camera".

- **The prompter raced** because the writer gave scene 1 twenty-four words
  and four seconds (6 words/s) and the prompter paced to the board's
  seconds. The take page now paces at speaking pace and treats the board's
  number as a floor, never a ceiling. The pipeline floors every spoken
  scene's duration at `speakingEstimate(script)` before the spine, so the
  cut windows and the captions resolve against a clock a mouth can keep
  (`core/script-lines.ts` already had the estimate). A take that lands is
  still the clock.
- **Tap to advance**: one cue at a time on its own clock; a tap on the
  stage jumps to the next line and restarts the clock there. The prompter
  can never run ahead of the person.
- **No scrolling**: the ready screen is one viewport -- the script scrolls
  inside its card, Record stays in reach; the stage is fixed to the
  viewport and every screen change scrolls to the top.
- **One camera prompt per visit**: the stream survives review, retake and
  record-again (`stopAll` no longer kills the tracks); it is released when
  the page hides.

- **Locked under the stage** (Marc, on the deploy: "I can still scroll
  the take screen up"): while the stage is up the document is locked --
  `html.lock body { position:fixed }`, the one lock iOS Safari honours --
  and touch moves are swallowed, so the recording screen cannot rubber-
  band or scroll.

## 2026-09-16 — One link, any screen: the phone Studio and the take page read the tenant from the token

Marc opened the Studio link on his phone: "Missing ?tenant= and
?project= in the link." The desktop Studio's links carry project + token
and no tenant (the token is a tenant-scoped JWT); the phone page and the
take page demanded `?tenant=`. Both now read `tenant_id` off the token
when the link has none, and say which part is missing.

## 2026-09-16 — captions: the words hold still under the punch-in

The first captioned render (proj_9e650f1a): in scenes 6 and 7 the
captions sat at 92%-97% of the frame, inside the platform strip. The lane
rode the camera rig like every other component, and the 1.3x punch-in
on the person pushed the chest band to 87%-103% (measured with the
assembled scene). The reference films punch in on the person while the
words hold still.

- `scene-assembler.ts`: `isFixedToFrame(type)` (the caption lane); the
  wrapper carries `data-mp-fixed="1"` and the rig's child loop parks it
  outside, where its own z-index (41) keeps it above the rig (z 2).
- `composite-assembler.ts` (Studio's preview): the same attribute -- and
  the cut-in plate (`data-mp-cutaway`, white) it never had, so Studio
  previews what the render draws.

## 2026-09-16 — captions: one tinted word per sentence by rule; no one-word flash

The first captioned rebuild of proj_9e650f1a (a board written before the
emphasis marks existed) rendered every caption plain -- the fallback
tinted numbers only -- and "without you even touching" / "it." flashed a
lone word.

- `fallbackEmphasis`: with no mark from the writer, ONE word per
  sentence -- a number, then a name (a capitalized word that does not
  open the sentence), then the brand's name, then the longest word of six
  letters or more; a sentence with none stays plain.
- `captionPhrases`: a lone trailing word folds back into the phrase
  before it, or the pair rebalances 3 + 2 when that phrase is full; a
  word ending on punctuation still stands alone ("done,").

## 2026-09-16 — creator-cut: the words are on screen the whole time

Four reference films (Matt Rodin, Big Picture Club, Neil Jesani, Air) share
one text layer: the SPOKEN WORDS, two to four at a time, keyed to the
voice, one word tinted. Only one of them uses chapter labels -- our first
default. Marc: "I like that there is a captions layer with certain words
emphasized in a different color. We had that in earlier versions but it
does not seem to be default anymore. I don't like chapter labels as a
default." The pieces existed (`reel-caption-lane` with `*starred*`
emphasis; the per-scene spine with word times; a contract line saying
captions are derived from the take) and nothing connected them.

- `core/captions.ts` (new): `captionPhrases` groups the spine's words into
  phrases (end punctuation, a breath > 0.6s, four words, 1.8s; each holds
  to the next; a lone trailing word folds back); `captionLane` casts the
  existing lane, plated, phone-scale, with a word anchor on every phrase
  edge so a take landing later re-times it; `emphasisFromLines` lifts the
  writer's `*stars*` off the line; `fallbackEmphasis` tints numbers (and
  the brand's name when given).
- Writer (`storyboard-builder.ts`): THE WORDS ARE ON SCREEN THE WHOLE
  TIME + MARK THE EMPHASIS; the cast is sticker + cutaway, a label ONLY
  when the claim wants a name. `normalizeSceneShape` lifts the stars into
  `scene.emphasis` (carried to the saved storyboard); the prompter, the
  needs and the spine read the clean line.
- Build (`pipeline.ts`, creator-cut defaults): the lane is cast from the
  scene's spine unless the writer cast one; the empty-cast label from the
  scene's name is gone.
- Layout (`scene-generator.ts`): the lane owns the chest band on a tall
  frame at z 41 (above the proof at 36 and a label at 39), the band above
  the hairline when the face sits low (the surfaces that wanted it are
  dropped -- the words win); the lower third centred on a wide frame.
- Decided with Marc: the AI picks the emphasized word (writer first, rule
  fallback, editable in Studio); the words sit over the chest, not beside
  the head ("not enough room next to the head on a narrow tall view");
  the captions keep running over the cutaways.
- Not yet: idea cutaways for a claim no screen can prove ("I am sure
  there will be a time"), the black-and-white beat, pills on the word.

## 2026-09-16 — Studio: one recording, several takes -- the voice fell behind

Marc: "by the second scene my mouth is moving and the sound is not
coming out yet." In Studio the voice comes from the hidden speaker
underlay and, on a scene with camera moves, the picture from the scene's
own rig camera. The underlay swaps takes when the FILE changes; seven
takes cut from one recording are seven windows of one file, so at the
cut nothing swapped, the underlay played straight through the dead air
between takes, and the drift guard ("the speaker is the clock" under 2s)
never corrected it. Separate recordings never showed it.

- `preview-app.ts` (speaker branch of `syncMedia`): the active take is
  file + trim window; a new window on the same file seeks the underlay to
  its trim, once, at the cut.
- The render cuts the audio on the same trims in ffmpeg and is unaffected.

## 2026-09-16 — Build-from-board: the working copy goes away

Every build of an approved board (`generate mode:'full' + project_id`)
runs the pipeline in a fresh working-copy project, copies scenes,
components, voiceover and assets back onto the board's project, and left
the copy behind as a duplicate "generated" project in the tenant's list
(measured live: proj_0c242038 and proj_2c64fefc, one per build of
proj_9e650f1a). The job's result also named the twin, not the board.

- `server.ts` (`queueBuildFromStoryboard`): every reference into the copy's
  project dir (scenes, assets, speaker track -- b-roll, generated stills,
  the take) is retargeted to the original before the save; the copy is
  removed once every subdir copied (a failed copy keeps it, loudly); the
  result carries the original project.
- `test/build-from-board-cleanup.test.ts`.

## 2026-09-16 — creator-cut: the plate that hid every cutaway

The second rendered ad (proj_9e650f1a, rebuilt after #789) showed NO
cutaway at all -- label, sticker, person, and the mocks never appeared.
The plate added in #789 (`background:#fff` on a cut-in proof wrapper)
was glued onto the position style with no separator, so the wrapper's
style read `z-index:36background:#fff`; the browser dropped that whole
declaration, the wrapper fell to z auto, and the camera rig's own video
(z 0, later in the DOM) painted over it. The source-regex test passed
because the text was exactly what it asserted.

- `scene-assembler.ts`: the plate is its own declaration (`; background:#fff`).
- `test/creator-cut.test.ts`: assembles a real cut-in mock and asserts the
  emitted wrapper style carries BOTH `z-index:36` and the plate.
- `pipeline.ts`: the writer's shorthand (`enter: "cut"`) is read as the
  object form before the creator-cut defaults, so a cut with no time still
  lands at 30% and the last claim still ends on the person (measured: the
  close's mock arrived as the string, kept no time, cut in at frame 0 for
  the whole claim, and the film ended on the metrics screen).

Lesson: when a fix is a string in markup, the test renders the markup.

---

## 2026-09-16 — creator-cut: motion graphics are the proof by default, the camera moves by rule

The first live board (proj_6b42ee1c) asked for seven screen recordings
and cut to nothing, and authored no camera move on any of six scenes.
Marc: why are we obsessed with a screenshot when the library is full of
motion graphics -- default to those, let the user replace one; and the
voice runs the whole time, a cutaway is only what is on screen.

- **The proof is cast, not requested.** The writer stages the library mock
  that performs each claim as a CUTAWAY in `components[]`: `enter:
  {effect: "cut", at: "@word"}`, `exit: {effect: "cut", at: "@word"}`. The
  wrapper's entrance/exit `at` takes a word anchor like any data time
  (`extractAnchors`/`resolveComponent` walk `enter`/`exit` under an
  `enter.`/`exit.` path); `cut` is a choreography effect -- the fade pose
  played in 0.02s, no ease. A real screenshot/recording is an optional
  `assets[]` need; a provided file replaces the mock cut in on the same
  word (`replaceCutWindow`). "Never ask for a recording where a still
  would do."
- **A cutaway is not a takeover, not furniture, not zoomed.** A mock cut
  in for a beat is excluded from the takeover heuristic's surfaces (the
  scene stays over the person), exempt from the phone-reel mock drop, laid
  full-stage at z 36, and never phone-zoomed (`isCutaway` in
  scene-generator).
- **The writer nests enter/exit inside data.** The second live board
  (proj_55464519) cast a mock cut-in on every claim, and every one arrived
  as `data.enter` / `data.exit`, so the anchors were extracted from there
  and the wrapper never cut. `liftWrapperAnims` (core/word-anchors.ts)
  moves them beside data, in the normalizer (fresh boards, with a note)
  and in `extractAnchors` (saved boards at build); the schema now says "a
  sibling of data, never inside it". The same board also dropped the
  chapter label and the sticker on every scene and left the hook scene
  with no cast at all, so the contract now says every scene is cast with
  three objects, the first one too.
- **The first rendered creator-cut film** (proj_9e650f1a, one continuous
  recording cut into seven takes by the transcript, 32.5s). Marc's notes
  on the frames, all fixed: the camera showed through the corners of a
  cut-in mock (the Quotient mocks draw a floating window with margins) --
  a cut-in proof surface is now plated opaque in the assembler; the
  screens read too big on the vertical frame -- the framing scale drops
  from 2.2 to 1.5 columns' worth and the region sits higher; the chapter
  labels the writer cut in WITH the proof painted under it (same layer,
  later in the DOM) -- a cut-in that is not a proof surface lays at z 39;
  the close stayed on the metrics screen -- the last claim's proof cuts
  out 1.5s before the end so the film ends on the person; the camera rule
  emitted every move twice when a label and a mock cut in on one word --
  deduped. One definition of a proof surface (`PROOF_SURFACE_RE` in
  `core/asset-needs.ts`) now serves the pipeline, the generator and the
  assembler. And the take page's prompter moves to the top of the stage,
  by the lens: "you can see my eyes looking down in every take".
- **No standing header, by rule; unresolved cut words get the default
  window.** The rerun of the tutorial brief (proj_f308b321) obeyed the
  contract in every other way -- director calm and voice-only, every
  scene cast, a mock cut in on a word on every claim -- and put "Weekly
  Newsletter · Draft / · Editing / · Scheduled / · Sent" on all seven
  scenes: a title with a per-scene tail, and no chapter labels. The
  pipeline now strips a pill head shared by (nearly) every scene and keeps
  the tail as the chapter label (else the scene's name). Same board: a cut
  whose word was not in the lines resolved to 0 -- with both ends at 0, a
  cutaway for the whole claim -- so unresolved `enter.at` / `exit.at` on a
  cut get the 30% / 80% window instead.
  Verified on the build: DRAFT / EDITING / SCHEDULED / SENT, windows of
  1.2s and up, the calm camera on every scene. One tail was a lone dash
  and became a pill reading "—"; a tail with no letter or digit now falls
  back to the scene's name.
- **The contract stands alone; the build covers a writer miss.** The
  first unpinned test (proj_0f1e1b41, a tutorial brief, nothing pinned):
  the director chose creator-cut, 9x16 and calm from the brief alone, and
  the writer cast half the scenes with nothing, staged mocks with no cut
  window, and merged the label into the sticker. Cause: creator-cut
  inherited speaker's whole section, whose tall-frame law forbids app
  mocks on a phone -- the writer split the difference. Now creator-cut's
  section restates the six spine laws it shares (verbatim, pulled from
  the speaker section) and inherits nothing. And two build-time defaults
  in the pipeline's person-grammar loop: a mock in a creator-cut scene
  with no entrance is cut in from 30% to 80% of the claim
  (`CUTAWAY_MOCK_RE`), and a scene with no cast gets its chapter label
  from its own name. The director's bullet says a tutorial has no music
  bed (it had chosen "warm").
- **The person is the base before any take** (`personBase` in the
  pipeline: speaker_source, or clips on file, OR a person grammar). The
  third live board (proj_b04fb594) was built over the slate before Marc
  recorded, and because the base was decided from the clips on file it got
  the generic layout: a world backdrop under every scene (which buries the
  camera when the take lands), no bands around the face, the phone-reel
  rules off, app mocks kept as furniture. SPEC-take-flow says build order
  is free; now it is. Same build showed a storyboard that wrote nothing
  but `reset` on four scenes (treated as no camera, so the rule applies),
  cut windows of 0.5s (held open to `CUT_MIN` 1.2s at build), and a
  calendar performance framed on the brief (`pickAnchor` now reads the
  script's actions and `active_tab`).
- **The camera moves on the person by rule** (creator-cut only,
  `creatorCutCameraMoves` in the scene generator, once the cut windows are
  seconds): a claim with no authored moves gets a punch-in aimed at the
  face (scale 1.22 in 0.45s), the camera comes to rest on each cutaway
  and back to the person on its exit, and a claim of 3.5s or more pulls
  back on the turn; calm motion gets a slow push (1.1 over 2-4s). Speaker
  films are unchanged.
- **A cutaway mock on a tall frame is FRAMED on its region.** Probed in the
  assembler: a desktop mock at full frame on a 1080x1920 canvas filled the
  top quarter and left the rest empty, and the camera's anchored zoom could
  not help (it FITS a region, never crops one; a region as wide as the
  canvas fits at 1x). So the generator stamps `frame_anchor` (the region
  the mock's script performs in, else its first content region -- read from
  the component's own `data-anchor`s) on tall-frame cutaways, and the
  wrapper choreography scales and shifts the wrapper at the cut's first
  render: about two columns' worth of zoom, an overflowing region shown
  from its left edge and top, a fitting one centred, clamped so the
  wrapper always covers the frame. First render, not mount: the region may
  be a pane the mock's script only switches to later (the tasks tab was
  0x0 at t=0). Layout boxes, not client rects: the rig may be mid-zoom.

---

## 2026-09-16 — One Studio: the phone view is Studio, and it says what it needs

Marc ran the first creator-cut board and did not know the proof had been
asked for. The requests were there, one block per scene under the take's
Record and Upload, reading like notes; nothing at the top said "I need six
takes and seven screen recordings from you". And the page was a separate
thing called "the board" with its own URL, which he had taken for Studio on
a phone the whole time. His call: one Studio, and the phone version shows
only what you do on a phone.

- **`/board` is gone.** `/studio` serves the phone view (`studio-phone.ts`,
  was `board-page.ts`) when the user agent is a phone; `?desktop=1` forces
  the desktop app; the old `/board` address 301s to `/studio`. The take
  page links back to Studio. The word "board" for the page is retired
  ("storyboard" stays what it was).
- **Then moved out of the nav.** Marc, on seeing the desktop panel: "I
  expected it to be in the scene details, not in a section on the left
  nav." The desktop list is gone; each scene's card carries its own needs
  (`sceneNeedsHtml`: the draft view under the lines, the storyboard editor
  above its actions). The phone view keeps its summary at the top, since
  there the whole page is the list of what to do.
- **Needed from you, first.** Both views open with the list: the camera
  takes and each kind of proof, counted across the film, with how many are
  still to go. The phone view keeps Record / Upload per scene under it; the
  desktop Studio (`renderNeedsPanel`, top of the sidebar, before AND after
  a build) lists every need with Record (the booth, webcam) and Upload,
  through the same routes the phone uses (`upload-asset`, then `take` or
  `provide-asset`). Screenshots are made at the desk; that is where the
  Upload has to be.

---

## 2026-09-16 — creator-cut, phase 1: the ninth grammar, its contract, the proof on the board

`SPEC-creator-cut.md` (AGREED with Marc from two Instagram references: a
creator tutorial and a creator ad). A person explains and the SCREEN PROVES
it -- the person is the spine and the voice is the clock, as in `speaker`,
but the edit is busy: every claim names its evidence and the proof cuts in
full-frame and back.

- **The value.** `creator-cut` on `film_grammar` (director, writer, tool
  schema, MCP instructions, `SPEC-creative-axes.md`). Every gate that read
  `filmGrammar === "speaker"` now reads `personCarries()` from
  `core/take-needs.ts` (`PERSON_GRAMMARS = ["speaker", "creator-cut"]`), so
  the new grammar inherits the whole take flow -- needs, the booth, the
  measured spine, the face-aware layout, the takeover recipe, the cards, the
  board -- without a second copy of any of it. `creator-cut` inherits
  speaker's writer section the way hype-cut inherits tempo-cut's, and its
  own section states where the edit departs (one claim per scene, the
  screen proves every claim, no standing header, camera on the person, a
  sticker names the thing, CTA only when asked, ad vs tutorial on motion
  and length).
- **The proof, on the existing needs.** The first cut of this introduced
  a parallel `evidence[]` field mirrored into `assets[]`, and a `cutaway`
  component type. Marc: fewer concepts unless there is overwhelming
  evidence. Both folded. The writer emits the proof as entries on the
  scene's existing `assets[]` needs (type screenshot | screen_recording |
  stock_footage | mockup, description), and a need gains four optional
  fields: `use` cutaway | card, `at` / `until` word anchors, `focus`.
  `core/asset-needs.ts` normalizes what the writer wrote into full need
  records (human kinds "recommended", the build's kinds "nice_to_have"
  until in-house generation lands); a hydrated board's needs pass through
  intact. Proof never blocks the build. The board lists every non-take
  need under its claim with Upload; the file goes through
  `/api/upload-asset` and `POST /api/provide-asset/{t}/{p}` (the HTTP twin
  of the update tool's `provide_asset`) fills it, with the take's
  asset-dir guard.
- **The cut, on the existing image and video.** A provided file becomes
  the existing `image` or `video` component, full-bleed, with `at` /
  `exit_at`. On those two components a timed window is a HARD cut -- no
  fade either side, the cut is the rhythm (sub-frame tweens, not `set()`,
  which renders on creation when placed later in a timeline; measured in
  an assembler probe). A still gets a slow push over its window; a clip
  plays from its own start (negative `data-start-at`, the capture's seek
  math clamps at 0). Cast in the pipeline before the spine pass so its
  anchors resolve with everyone else's; a full-bleed image or video is the
  proof layer in the layout (full stage at z 36, under the stage overlays,
  never re-slotted into a band, never phone-zoomed). `storyboardToSaved`
  now carries `assets` -- it wrote `assets: []`, which would have thrown
  every uploaded file away on the way back to disk after a build-from-board.
- **Not yet (phase 2).** Captions from the take's words, the evidence card,
  the focus drawn on the cutaway, b-roll and mocks made in-house, the
  tall-frame layout under the busy edit.

---

## 2026-09-15 — The booth, second round: back to the board, de-air, soft look

From Marc's notes after the fresh two-scene run:
- **Back to the board.** The take page had no way back except the browser
  button. The ready screen links back; the done screen's primary action is
  "Back to the board" (desktop Studio moved to a secondary button).
- **De-air.** Every take ends with the reach for the stop button and starts
  with a breath. The transcript already knows when the first and last words
  were said, so the attach step trims the clip to speech: first word minus
  0.35s, last word plus 0.45s (`deAirWindow` in `core/measured-spine.ts`),
  never more than 6s off either end (a transcript that missed the ending must
  not lose it). Record-all windows are tightened the same way. The trims ride
  on the take and its clip; the base builder already honours them.
- **Soft look.** A gentle grade at ingest -- temporal denoise that smooths
  skin without blurring edges, a touch of warmth and contrast
  (`SOFT_LOOK_FILTER` in `core/take-sanitize.ts`). On by default on the take
  page (a toggle), applied to board uploads, recorded as `take.look`.

## 2026-09-15 — Tall speaker frames: stack over the chest, phone-scale type

Both live 9x16 speaker films came out of the recipe with the WIDE speaker
layout: a 35%-wide right-third dock (a 378px sliver on a 1080 canvas), 17-44px
type designed for a desktop frame, and floating pills drifting across the
face. The first film only looked right because every overlay was placed by
hand; the two-scene test (`proj_234d8a01`) showed the raw output.

`authoredLayout` gains a TALL SPEAKER branch (`vertical && speaker &&
!takeover`): surfaces, heroes and captions stack FULL-WIDTH in two bands that
miss a phone selfie's face (about 22-68% of the height on both live takes) --
the LOWER band over the chest (58-82%) first, the TOP band under the platform
strip (13-30%) when the lower one is full; accents take the corners of those
bands; floating pills drift in the lower band. Four fixed-pixel components
(`sticker-prop`, `prop-strike`, `floating-pills`, `composer`) gained a `scale`
field (CSS zoom on their root); the authored-scene builder sets 1.8 on a tall
speaker frame when the board did not, and gives `auto-tagged-link` 72px. The
wide layout is untouched.

Second pass after the fresh two-scene run (`proj_7c8380c5`, chest-up at eye
level): the chin sits near 65%, so the lower band is now ONE row at 68-82%
and the top band takes the next two; accents sit in the top corners; pills
drift at 66-82% and keep their whole label inside the box. A position the
board wrote no longer wins on a tall speaker frame (its composer grew to 26%
and covered the list under it); a `text-list` becomes one plated caption
phrase (it was 44px dark slide text on his chin).

Not done: reading the face's actual band from the take (a low camera in bed
puts the face at 70% of the height; the bands are fixed for now).

## 2026-09-15 — The take flow, phase 1: needs, per-scene takes, the take job

`SPEC-take-flow.md` (agreed with Marc after the first two live takes). The take
was a dead end: it attached and nothing knew. Phase 1 gives it a place in the
model and something for the agent to wait on.

- **Needs.** A `speaker` board declares one `camera_video` need per scene with
  spoken lines (`recording_instructions` = the script), emitted
  deterministically after every storyboard save (`core/take-needs.ts`,
  `ensureSpeakerNeeds`). The concept already existed on `StoryboardScene.assets`
  and was rendered nowhere; it is now the fulfilment target.
- **Per-scene takes.** `project.take` -> `project.takes[]` (migrated), one
  ACTIVE per scene = the clip `speaker_track` carries; `SpeakerTrackClip`
  gained `scene_index`. `POST /api/take` takes `scene_index` (default: first
  open need), replaces that scene's clip, keeps every record, flips the need
  to provided. `/take?scene=N` prompts one scene's lines.
- **The `take` tool + job.** `take(project_id, scene_index?)` returns the
  Studio link, the booth link, the open needs and the script, and queues a
  `take` job that completes when the take attaches (waiters in
  `core/take-needs.ts`, released by the attach handler). Same poll contract as
  generate/render. Jobs are in-memory: a reload drops the waiter, the need on
  disk survives, the agent re-asks.
- **One ingest.** `add`/`update` with `speaker_track` now run the same
  sanitizer as the page on this project's own assets.

**Phase 2 (same PR): word anchors + the measured spine.** A component time
may be authored as a word in the scene's script -- `{"word": "dashboard"}` or
`"@dashboard"` (options: occurrence, edge start|end, offset) -- at any depth of
`data` (`at`, `send_at`, `phrases[1].start`, `script[3].at`). `core/word-anchors.ts`
lifts them into `component.anchors` (by data path) and resolves them into the
numeric field, so every renderer stays numeric. Two spines, one resolver:
ASSERTED (script words spread over the estimated duration by character
weight) at build, MEASURED (the take's whisper words, repaired like the Studio
lane) at attach -- `core/measured-spine.ts`. The build resolves anchors for
every speaker scene (`pipeline.ts`, before the takeover pass); `POST /api/take`
transcribes the take, makes it the scene's clock (duration = take length)
and re-resolves the storyboard entry AND the built scene, so create-before-
take and take-before-create are the same code path. A number set by hand in
Studio drops the anchor it overrides. The storyboard builder's SPEAKER block
now asks for anchors instead of seconds. `scene.spine` records which clock the
scene was last resolved against.

**Phase 3 (same PR): the board in your hand.** `/board?tenant&project&token`
(`src/board-page.ts`): one card per storyboard scene -- still, script, the
take need as a pill, Record (the booth for THAT scene) and Upload (the same
push path as the booth, attached with `scene_index`). "Record all" runs the
booth through every scene (`/take?scene=all`); the attach handler transcribes
once, cuts the recording where each scene's script begins
(`splitByScripts`, second-word confirmation, proportional fallback), and
attaches one WINDOWED take per scene (`trim_start/trim_end` on the take and
its clip; the base builder already honours trims; the spine re-bases the
words to the window). Build is enabled once every need is filled, Render once
built, both poll their job; a rendered film plays inline. `/studio` on a phone
302s to `/board` (`?desktop=1` forces the desktop app), so the one link Marc
passes around is still the Studio link. Verified in a headless iPhone against
a local server; the real phone is Marc's next test.

Live exit test after the merge (`take` tool on `proj_c210e5e1` through an MCP
client: tool present, job queued, links and script returned) caught two
things: a clip saved before per-scene takes carried no `scene_index`, so the
attached take read as "needed" (migration now stamps it -- #760); and a
WAITING take job counted as a job in flight, which blocked every auto-deploy
while a booth link was open. The deploy guard now ignores `take` jobs (a wait,
not work) and the job route reports them as `waiting`, not `rendering`.

**First real two-scene run (`proj_234d8a01`, Marc on his iPhone).** The
storyboard LLM wrote word anchors for all seven overlays unprompted; the
take job woke on arrival; Record-all's transcript cut landed exactly where
scene 2 begins. Three defects, all fixed the same hour:
- `/take?scene=N` prompted the WHOLE board: the page is a template literal
  and the `\d` in its scene-param regex reached the browser as `d`. Marc read
  both scenes into scene 1's take, then read scene 1 again for scene 2. The
  test now asserts on the served HTML, not the source.
- The build's copy-back was WIPED by a stale attach: the attach handler held a
  loaded project across sanitize + whisper (tens of seconds) and saved last.
  The handler now does the file work first (and primes the transcript cache),
  then loads, attaches, re-times and saves within milliseconds.
- `take.loudness.measured_lufs` read 0 on every take: the ebur128 summary
  line differs on the droplet's ffmpeg 4.x. Measurement now comes from
  loudnorm's own first pass, the numbers the normalizing pass already used.
Also seen, not yet fixed: an anchor to a word the LLM did not put in its own
script ("juggle") resolves to 0 (the storyboard prompt already forbids it;
a fuzzy fallback is the next step), and whisper hearing "Quotient" as
"question" defeats the "Quotient" anchor on one take.

Not built: a project- or need-scoped token for handing a link to someone who
is not the tenant (design it in when a second human records); the desktop
Studio still reads `speaker_track.clips[0]` only (a multi-scene speaker film
shows its first clip in the desktop lane); auto-build on arrival.

## 2026-09-15 — Take ingest sanitizer (orientation baked, reframe, loudness)

First real iPhone run of `/take` (`proj_c210e5e1`, 17s): recorded, uploaded and
attached cleanly. Two things the file needed, and one thing I got wrong on the
way.

**The file.** iOS Safari's MediaRecorder stored the sensor's LANDSCAPE frame
sideways in a 1080x1920 buffer with a -90 degree display matrix; the voice sat
at -35.7 LUFS. The phone's live preview had shown Marc a portrait cover-crop of
that landscape stream, so the honest picture is wider than what he framed.

**The wrong turn (PRs #756, #757).** I read the matrix as spurious ("frames
already upright, tag double-rotates") from a thumbnail, and stripped it. The
tag was honest: honoring it gives the upright landscape picture; stripping it
put the speaker on his side in the render, which Marc caught from the MP4.
Lesson written down so it stays written: judge orientation at full size, and
treat a container rotation tag as a claim to VERIFY by decoding, never as a
defect to remove.

**What it does now** (`core/take-sanitize.ts`, run once in `POST /api/take`,
in place):
- bakes the rotation tag into the frames (ffmpeg autorotate on decode,
  re-encode, identity matrix out) so ffmpeg, Chromium and the muxer agree;
- when the upright take is WIDER than the film's canvas, crops the center
  column at the canvas aspect and scales to the canvas -- the frame the phone
  showed the speaker. A take taller than the canvas is left alone;
- normalizes the voice to -16 LUFS (two-pass linear loudnorm);
- reports `rotation_baked`, `reframed`, `loudness` on `project.take`.
Probing is one `ffmpeg -i` stderr parse (no ffprobe on static builds).

**The page.** `/take` now records a portrait CANVAS: the live `<video>` is
drawn cover-cropped into a 1080x1920 canvas each frame and
`canvas.captureStream()` + the mic track feed the MediaRecorder, so the file
carries true portrait pixels at full resolution and no rotation tag. Falls back
to the raw track where `captureStream` is missing; `take.capture` says which.
Untested on a real iPhone at merge time -- Marc's next take is the test.

Same run, second bug, in the build: every `generateScene` call site set
`hasSpeakerTrack: !!opts.speaker_source`, so a project whose take was attached
AFTER the board (the script-first flow the take page exists for) built with
no speaker base -- the recipe painted a full-bleed mesh backdrop over Marc.
The pipeline already knew (`pipelineHasNarration` gates TTS and the `speaker`
grammar default from the loaded project); the four sites now read it too.

Not covered: takes attached by hand through the `add` tool (they never pass
this endpoint); final-MIX loudness (-14 LUFS) -- still the separate PR; the
speaker recipe's dock layout and fixed-px sticker/strike type on a 9x16
canvas (this cut was placed by hand; `reel-caption-lane` carried the words).

## 2026-09-14 — FRAME axis; `social-reel` deleted; `speaker-screencast` split

`SPEC-format-and-spine.md`. A storyboard for a performed 15-second vertical ad
came back with `voiceover_text` null on every scene (proj_ddca872c): the
`social-reel` contract forbade the field. Its own first line said "the FORMAT
carries the film" -- a delivery surface filed in the axis whose every other
value names what carries the ARGUMENT. Seven of its ten rules were phone-screen
or feed consequences; the two that were not were the two that broke.

- **`frame`** is the fourth axis: `16x9 | 9x16 | 4x5 | 1x1`. A size and the
  bands a platform draws over -- no duration, no story shape. Pinnable on
  `generate`/`create`; the director infers it from where the prompt says the
  film ships; explicit `canvas_width/height` override it. `canvas.preset` is
  gone (`canvas.frame` replaces it; on-disk projects migrate on load).
- **`social-reel` is deleted**, not aliased -- from the type, the enum, the
  director's prose, the builder's contract block, the scene band, the length
  discipline, the tool schema and the MCP instructions. Its measured
  vertical-composition laws moved to a FRAME block in the builder's universal
  preamble, gated on the canvas being tall, so they fire for ANY grammar --
  citations (`proj_56358b25`) carried verbatim. Its story arc already
  existed as `hype-cut`'s; its no-voiceover rule was the bug.
- **`speaker-screencast` split**: `screencast` (the screen carries it; the
  narrator drives the clock, on camera in a bubble or voice-only -- the
  `screencast_source` assemble path lands here) and `speaker` (a person
  carries it; full-bleed, graphics over them, `voiceover_text` required).
  The "only choose it when a recording exists" rule is deleted: `speaker` is
  chosen at script time as often as after a take. The `st-speaker-screencast`
  scene-template COMPONENT keeps its name -- components are a different
  namespace and on-disk scenes reference it.
- Spine is named in the spec as an internal concept (what the beats are
  indexed by: bars, sentences, places, figures) and never a parameter.
  Asserted vs measured spines are what make script-first production work;
  that is Phase 2.
- Known risk, called in the spec: the vertical laws were tuned inside one
  grammar and now fire against grammars that never had to obey a frame.
  Exit tests: `speaker`+`9x16` on the proj_ddca872c brief, `hype-cut`+`9x16`,
  `tempo-cut`+`16x9` as the landscape control.

## 2026-07-19 — Words-lag-audio drift: the cache shift ran on RAW words (PR #435)

Marc: after cutting, "the words in speaker track are way behind what the
actual track sounds like." Live repro (proj_7b064560): cutting the 9s
silence tore out "a social post example. Great. Here we go. All right,"
and produced non-monotonic times. Root cause: the transcript-cache shift
ran on RAW whisper words -- which are SMEARED ACROSS silences -- while
users cut on the SNAPPED clock the lane shows; dropping the cut span ate
words the snap had rescued. Fix: the cut route snaps the cached words
against the OLD bake's silences before `shiftWordsForCut` (mid-based,
seam-clamped); the client in-memory shift matches;
`GET /api/speaker-transcript?fresh=1` drops a damaged cache (used to heal
proj_2b5f790e). Rule of thumb recorded: ANY consumer that edits word
times must operate on the snapped clock, never raw whisper output.

## 2026-07-19 — RE-FIT model + speaker piece editing (design: Marc; ROADMAP #8 amended)

Marc, on cutting 9s of recorded silence: "I would not want you to also cut
9s from the media. I would want you to adjust things bc they are pinned in
the media track but not also delete the same 9s from the media clip."
That replaced the linked mirror-cut model shipped the day before.

- **applySpeakerCut rewritten (re-fit):** a speaker cut removes TIME, never
  screen content. Screen targets keep every frame and RE-SOLVE into the
  shorter scene through pins: an implicit anchor at the cut seam (sync is
  frozen up to it) + a terminal anchor at the new scene end (remaining
  footage compresses to fit), both tagged `auto: refit-<src>` /
  `refit-end` so restore can lift them; user pins ride their words left.
  FOLLOWERS (the camera bubble = the voice's own take) still mirror the
  cut in source terms — lips must lose what the voice lost. "Cut both" as
  a speaker option is REJECTED (flubbed screen action → user cuts the
  screen lane themselves). Assembly-time idle∩silence stays cut-both.
  Note: re-fit is timelapse-over-silence by another door — cutting silent
  talk now compresses the screen through the gap instead of deleting it.
- **applySpeakerRestore (reverse referee):** removes the cut, film grows at
  the seam, this cut's anchors lifted, user pins/captions/spine/cues shift
  right, follower cut removed, screens relax, bake re-derived (zero cuts →
  narration repoints at the original take, no bake). Route:
  `POST /api/speaker-restore {src_start, src_end}`.
- **Studio speaker pieces = the media-lane interaction** (Marc: "shouldn't
  we just make it the same as we have for media?"): click the clip (or a
  piece between split markers) → popover with ▶ Play this piece (arms a
  `_stopAt` audition stop), Split at playhead, 🗑 Remove this piece; ✂
  seams → Restore popover. Split markers are session-local sketch lines
  (bake clock) cleared on any edit. Shift-click words still cuts;
  word-cut + piece-remove share one `speakerCutRequest`/`afterSpeakerEdit`
  path (invalidates wave/transcript caches, reloads). 🔗 badge now means
  voice↔camera (the screen re-fits, it doesn't mirror).
- Backlogged selection sugar: click-the-gap (silence auto-select) and
  drag-select (see ROADMAP backlog).

## 2026-07-18 — Timeline v2: Marc's layout pass (PR #425)

Marc on the merged lanes: "good, not great... icons not words, stationary...
timeline at top or bottom... visual separation is kinda crap... would you
even show those tracks?" The layout is now:

- **Lane order SCREEN / SPEAKER / MUSIC top-to-bottom**, each on its own
  bordered lane bed; the **ruler+scrubber is a distinct TOP band**
  (Descript-style) with a playhead line dropping through every lane.
- **Stationary inline-SVG icons** (screen / person / note) in a fixed left
  gutter OUTSIDE the scroller — always visible, always aligned, at any
  scroll/zoom. The 🔗 linked badge lives in the gutter under the speaker
  icon (lane state, not a clock moment).
- **Conditional lanes**: `laneLayout()` computes tops from what the film
  has; no speaker / no music → lane absent, strip shrinks (verified on
  proj_2ad23344, which has no audio at all → ruler + screen only).
- Known trade-off: beat-films (no voiceover) no longer show storyboard
  beat text in a words lane — no speaker, no speaker lane. The text
  remains in the scene list; revisit if scrub-by-script is missed.

## 2026-07-18 — Merged speaker lane + wave-strip zoom bug (PRs #421, #422, #423)

The full stage-3 promise from ROADMAP #8: the speaker's four scattered
timeline artifacts (voiceover audio-line, waveform strip, word lane, camera
row) now read as ONE speaker lane.

- **`.spk-clip` block** spans where the voice sits on the film clock (clip
  `at` + narration element duration; falls back to film end until metadata
  loads); inserted below the waveform + words in stacking order so they read
  as content OF the clip. Speaker EDL cuts draw as ✂ seams at their film
  positions (source→bake→film through prior cuts). The orange voiceover
  audio-lane line is suppressed when a speaker lane exists.
- **Wave-strip zoom bug (pre-existing, exposed by the lane):** a canvas's
  `width` attribute over-constrains `left:0;right:0`, so `#wave-strip`'s
  rect stayed at the UNZOOMED width — at any timeline zoom the whole wave
  squeezed into the film's first ~10% while words/blocks spread. Found by
  bitmap-probing the live page (headless chromium via the tunnel): canvas
  cssW 901px vs track 9405px. Fix: size bitmap AND css width from
  `#timeline-track` each draw (#423). Peaks also now fetch once per project
  and draw synchronously (#422) — fetch-in-the-draw could resolve out of
  order; the word-cut success path invalidates peaks + transcript caches.
- Verified on proj_2b5f790e (regenerated from the 7/18 camera recording
  with the new pipeline: speaker EDL + snapped captions) — screenshot
  audit: block at 4.84%, 1 speaker seam, labels, 🔗, 207 words, camera
  row suppressed, intro region clean.
- Known gap (deliberate): restoring a SCREEN cut via its ✂ popover on a
  linked film edits only the screen list (speaker keeps the time) — the
  reverse referee (reinsert time everywhere) doesn't exist yet. Unlink /
  restore flows are future work.

## 2026-07-18 — "Voice and camera not playing" debug: stale JS + whisper silence-smear (PRs #418, #419)

Marc reported proj_34d1497c playing without voice or camera. Remote debugging
from the sandbox (agent-proxy notes below), two real findings:

- **Playback itself was fine** — the report was a stale pre-deploy Studio tab;
  a hard refresh fixed it. What made it undiagnosable was that a rejected
  `play()` was only logged under `__MP_SYNCDEBUG`. **PR #418**: `[play-fail]`
  is now always logged (once per element), and `reportMediaHealth` ships a
  per-element snapshot (readyState/currentTime/paused/volume/error) to the
  session log at play+2.5s and play+10s. A silent-playback report is now a
  one-line remote read.
- **Whisper smears word timestamps across long pauses** (PR #419). The film's
  baked narration is silent 71.95–81.30s, but whisper timestamped ten words
  ("and a social post example. Great. Here we go. All right,") evenly across
  the gap — the word lane and captions promised speech over dead air, and
  word-anchored edits (pins, speaker cuts) would aim at silence. Fix:
  `snapWordsOutOfSilences` (transcribe.ts) uses ffmpeg silencedetect spans as
  ground truth — words with midpoints inside a ≥1.5s silence are pulled to
  real speech, sentence-aware (through the last sentence-terminal → close the
  sentence BEFORE the pause; the rest → open the one AFTER); edge-straddlers
  clamp. Applied in `getSentenceSpine` (assembly captions) and
  `/api/speaker-transcript` (Studio lane + word-cutting). Regression test
  from the film's literal numbers in `test/word-snap.test.ts`.
- The film's remaining 9.4s of dead air is REAL (screen busy, speaker quiet —
  idle∩silence correctly kept it). The systemic answer stays parked:
  timelapse-over-silence (speed the screen through voice gaps).

**Sandbox remote-debugging notes** (cost an hour, don't rediscover):
- The agent proxy 502s ANY tunneled request carrying an `Authorization`
  header (even garbage, even /health) — Studio also auths via `?token=`, so
  strip the header when forwarding. A local CONNECT-tunnel forwarder
  (scratchpad `forward.js`: http server → CONNECT → droplet, Host rewritten
  to match the CONNECT target, retries on transient 5xx) lets headless
  Chromium drive the live droplet Studio.
- `/opt/pw-browsers/chromium` has NO AAC/H.264 — `DEMUXER_ERROR_NO_SUPPORTED_
  STREAMS` on m4a/mp4 is the sandbox browser, not the app; VP9/mp3 play.

## 2026-07-18 — Symmetric speaker EDL stages 2–4: the referee + word-cutting (ROADMAP #8)

Stage 1 made the speaker lane declarative (EDL truth, bake as cache). These
stages make it EDITABLE and make the timeline read as tracks.

- **`applySpeakerCut(project, filmFrom, filmTo)`** (`speaker-edl.ts`) — the
  referee. ONE atomic op: "remove this span of FILM time." The speaker is
  the master clock, so a speaker cut removes time itself; the op writes every
  consequence in one pass: speaker cut mapped film→bake→ORIGINAL source
  through existing kept spans (`bakeToSourceTime`), same film span mapped
  through every media_edits target's OWN segments to its OWN source clock
  (so a cut through an 8× timelapse window removes the wider source span),
  re-solve + pin-drop, scene duration shrink, caption/chapter shift
  (scene-local), spine shift (bake clock), booth-script cue shift (film
  clock), and a re-derived bake via `ensureSpeakerDerived`. Route:
  `POST /api/speaker-cut/{tenant}/{project}` `{from,to}` → result + saved
  project. Tests: `test/speaker-cut.test.ts` (mapping through existing cuts,
  timelapse-region widening, one-pass consequence audit, scene-bounds guard).
- **Stage 3, Studio lanes** (`preview-app.ts`): gutter labels name the rows
  (`screen` / `speaker` / `music`); the camera bubble's video is suppressed
  from the SCREEN rows (it's a FOLLOWER of the speaker lane, matched by
  speaker-clip source filename); a **🔗 linked** badge shows when speaker and
  screencast cut lists are identical — the recorder's shared-cut convention
  made visible.
- **Stage 4, word-cutting**: shift-click the first and last word in the
  transcript lane → ✂ Cut button for the span (+60ms pad each side) → POST
  speaker-cut → project reloads with voice, screen, captions and duration
  all rippled. Plain click still scrubs + opens the pin picker.
- **Clock fix found while wiring**: transcript + waveform times are
  FILE-relative, but Mode A narration is placed at `clip.at` (after the
  6.1s intro) — the word lane and wave strip drew everything ~6s left of
  reality on recorder films. `speakerFilmOffset()` (speaker clip `at`, else
  narration `start_time`) now shifts word placement, the wave strip, and the
  cut span sent to the referee.
- Gotcha for future studio edits: the Studio app is ONE template literal —
  a backtick inside a comment terminates it (tsc error pages away from the
  real cause). Parse-check the emitted `<script>` after edits.

## 2026-07-18 — First-contact hardening (the day real use found the plumbing)

Four bugs, one pattern: detection worked, the joint between stages dropped
the result. All found by real recordings, none by tests-in-isolation.

- **Duration-less MediaRecorder files**: Chrome writes no duration header;
  probes read 0 and "empty recording" surfaced three layers away. Remux at
  ingest + probe fallback to `ffmpeg -i` parsing (envs without ffprobe).
- **Upload ordering vs intel**: video intel analyzes before the events
  sidecar arrives, so tab captures got static-band trims of their own UI
  (271px of product sidebar read as "chrome"). recorder-events now
  re-refines saved intel on sidecar arrival (`refineSavedIntelForRecorder`).
- **Idle-range shape mismatch**: sidecar idle is `{start,end}`; the Mode A
  cut intersector read `{from,to}` -- every live-narrated film shipped
  uncut while logs showed perfect detection. Regression test drives the
  real shapes end-to-end.
- **MP_AUTO_CALLOUTS resurrection**: the parked feature's env-flag gate was
  still set in the droplet's `/etc/media-producer/env` -- parked features
  must be re-enabled by code change, not config residue. Auto-invocation
  deleted outright.
- **GOTCHA (open, systemic): deploys kill in-flight generations.**
  `recorder-generate` work runs fire-and-forget inside the server process;
  a CD deploy restarts pm2 and the assembly dies silently, leaving a draft
  shell (same class as the render-clobber gotcha). Don't merge while an
  assembly is in flight; product fix = restart-surviving job queue or
  deploy draining.
- **Recorder recipe v2** shipped the same day: brand backdrop + macOS
  browser frame (chrome bar shows the recorded host from the sidecar),
  ~matted at 96% width, crop:"auto". Deterministic component config -- the
  matte also makes crop imprecision invisible in a way full-bleed never did.
- **Backlogged**: editable cuts on narrated films with audio re-derive +
  independent speaker/media cut editing (ROADMAP second tier).

---

## 2026-07-18 — Recorder complete: teleprompter, Mode A, closed loop

All three spec modes now exist. This slice:

- **Booth teleprompter** (`booth-script.ts` + `/api/booth-script` +
  Studio prompter bar): the LLM drafts narration cues TIMED TO THE CUT --
  it sees real-time vs timelapse spans, sidecar pages/clicks/chapter marks
  mapped src→film through the EDL, and budgets ~2.4 words/sec per span.
  Editable in the booth (`[m:ss] text` lines); prompter shows current+next
  cue with 1.2s lead, driven by the film clock (pauses with pause). Since
  the script is known, captions stop depending on whisper's hearing.
- **Mode A — narrate live while demoing** (`assembleLiveNarration`): mic
  muxed onto the tab recording's clock (vp9+opus, one file). Cuts =
  sidecar idle ∩ ffmpeg silencedetect, shrunk 0.35s, min 2.5s — applied as
  HARD CUTS to video (EDL) and audio (atrim/concat → standalone m4a
  narration track) so A/V sync survives by construction; v1 deliberately
  skips timelapse (would chipmunk/desync the embedded voice — future
  polish is atempo over silent spans). `attachBoothNarration` gained
  `narrationStartsAt` so live narration (starts WITH the demo) and booth
  takes (start at film 0) share one attach path. Signalled by
  `narration_embedded` → `speaker_source === screencast_source`.
  Teleprompter opens in a SEPARATE window — tab capture films the tab, an
  in-page overlay would be in the film.
- **Booth pause = breather** (earlier same day): transport pause pauses
  the MediaRecorder; play resumes both; scrub-while-paused flags a desync
  warning. And MediaRecorder blobs (no duration header — Chrome quirk) are
  remuxed on arrival, fixing "narration take is empty or unreadable".
- **Closed loop**: after generate, the offscreen doc polls the projects
  list and notifies with a clickable Studio link (notification click opens
  the film; popup shows the link). Extension 0.5.0; 0.4.0 pinned the
  extension ID via manifest `key` so settings survive reinstalls.
- **Secure-context guard**: Studio on bare-IP http has no
  `navigator.mediaDevices`; the booth explains the
  `unsafely-treat-insecure-origin-as-secure` workaround instead of
  crashing. Real fix (domain + TLS) is on the roadmap.

---

## 2026-07-17 — Mode B narration booth (SPEC-recorder.md, MVP step 2)

First live extension recording worked end-to-end same day (proj_cac63a35:
74s tab recording → 27s sidecar-compressed cut, zero pixel decoding). Mode B
lands on top of it — narrate AGAINST the locked cut, so the "voice recorded
separately vs. video needs condensing" conflict can't exist:

- **`attachBoothNarration`** (`narrated-screencast.ts`): lays a booth take
  onto an assembled project. Picture is LOCKED — scenes, durations and media
  edits untouched, no fit-solve, no pins (the take was performed to the cut,
  sync is by construction). Attaches: narration track (replaces prior take;
  retake-idempotent), whisper spine → captions + chapter cards (scene-local
  offset past the intro; captions spoken during the intro drop), ducked
  instrumental bed (picked once, kept across retakes), `project.spine`.
  Tested with mocked probes (`test/booth-attach.test.ts`).
- **Route** `POST /api/booth-narration/{tenant}/{project}?name=` — raw audio
  body (MediaRecorder webm/opus), saves the take as a project asset, runs the
  attach synchronously (whisper on a booth-length take is seconds).
- **Studio booth UI** (`preview-app.ts`): 🎙 Narrate button (shown when the
  film has a screencast scene) → bottom-right booth card: mic permission →
  3-2-1 countdown → seeks to 0 and plays the film with ALL program audio
  muted while MediaRecorder records → auto-stops at film end → review with
  audio playback → Use take / Retake / Discard → upload + reload. Program
  mute is re-asserted every monitor tick (audio elements can be rebuilt).
- **Extension popup** now reacts to live upload status (runtime broadcast +
  storage.session change listener) instead of freezing on "uploading…".

Punch-in retakes (re-record from a timeline point) deferred; whole-take
retake is cheap at walkthrough lengths. Next slice: Mode A (live mic +
idle∩silence compression + teleprompter).

---

## 2026-07-17 — Quotient Recorder foundation (SPEC-recorder.md, MVP step 1)

Record → Stop → the film assembles itself. First slice of the recorder:

- **`recorder-extension/`** — MV3 Chrome extension, no build step. Popup
  (server/tenant/token config + record/stop), background orchestrator
  (tabCapture stream id, event collection on the recording clock, idle
  derivation from activity marks), offscreen doc (MediaRecorder WebM/VP9 +
  uploads directly: video → events sidecar → trigger generate), content
  script (clicks with element boxes + accessible names, SPA navigations via
  history hooks, DOM-mutation activity pings, ⌘/Ctrl+Shift+N chapter marks).
- **`src/core/recorder-events.ts`** — sidecar types + `eventsToMotionIntel`
  (pure, tested): idle ranges ← mutationsIdle, transitions ← navigations,
  focus ← clicked-element boxes as viewport fractions (devicePixelRatio-safe).
- **`ensureMotionIntel` prefers the sidecar** over every pixel heuristic and
  skips the decode entirely — compression + chapter pins upgrade to ground
  truth with zero changes elsewhere. Heuristics remain the Mode-C fallback.
- **Routes**: `POST /api/recorder-events/{tenant}/{project}?name=` (store
  sidecar + convert to intel immediately), `POST /api/recorder-generate/
  {tenant}` (fire-and-forget speaker-screencast assemble).

Next slices per spec: Mode B booth (narrate against the compressed cut),
then Mode A (live mic + idle∩silence compression + teleprompter).

---

## 2026-07-17 — Auto-callouts PARKED (feature off by default)

After six iterations in one day, auto-callouts still shipped boxes that miss
on real footage — set aside deliberately rather than polished forever. The
machinery is intact (`vision-grounding.ts` groundCallouts, `callout-plan.ts`,
focus events, tests) behind **`MP_AUTO_CALLOUTS=1`**; the assemble path skips
it by default. Manual callouts via screencast-frame `data.callouts` still
work and render beautifully — the RENDERER was never the problem.

**What we learned (start here on the retry):**
1. Claude models answer bounding boxes in PIXELS of the shown image no matter
   how the prompt demands percentages (computer-use training). Ask in pixels,
   convert. This part is solved.
2. Rendering/geometry is pixel-exact (verified with the layout probe): ring,
   zoom-clone crop, source→screen mapping all correct. Never re-debug those.
3. The hard problem is TIME × SEMANTICS: cues land at content-change moments;
   through a ~3-4x timelapse, fractions of a second of output cross content
   seams; and the narrator references things that aren't on screen yet
   ("it will draft the template" = future tense). Frame-sampling strategies
   (start/end verification, shift-late) reduced but did not eliminate misses.
4. Verification passes don't converge: the verifier judges a static frame,
   the viewer judges motion. Whatever ships next must be validated against
   the RENDERED WINDOW (e.g. a filmstrip of 3-4 frames judged together), or
   anchor callouts to UI elements tracked across frames, not to boxes.

**Promising directions for the retry:** filmstrip verification (one call, all
window frames); anchoring on idle stretches only (static by definition);
element-level tracking; or making callouts a Studio-first manual feature with
vision as a suggestion UI (human confirms before it ships).

---

## 2026-07-17 — Vision grounding: pins and callouts get eyes

Motion analysis sees THAT pixels changed, never WHAT they are — the root
cause of both watch-test complaints (pins too conservative, callouts
arbitrary). `src/llm/vision-grounding.ts` adds a small-model vision pass at
the two decision points of the assemble step:

- **`groundChapterPins`** — for each boundary the motion pass left unpinned,
  extract stills just after the candidate seams in a **±30s** window (wide is
  safe now: a model verifies) and ask which screen — if any — is what the
  chapter's opening narration describes. `{"match":"none"}` is valid and
  common. Confident matches merge with the motion pins (monotonic-checked,
  re-solved, strain-reverted).
- **`groundCallouts`** — for each action-cue sentence, extract the frame at
  that mapped moment and ask for the bounding box of the element the
  narrator names, or `found:false`. Replaces the motion-only callouts when
  an LLM is configured; motion heuristic remains the no-LLM fallback.

Model: `MP_VISION_MODEL` (default `claude-haiku-4-5`); ~10–15 small calls
per assemble. Character preserved: vision only grounds proposals, no
confident answer → nothing ships, everything stays editable in Studio, and
every failure degrades to the motion-only behavior.

---

## 2026-07-17 — Watch-test fixes: real ducking in Studio, instrumental bed, median callout boxes

First human watch of the full recipe surfaced three defects:

- **Studio preview ducking used `ducked_volume` as an ABSOLUTE level** while
  the render mixer applies it as a relative multiplier -- so "ducking" RAISED
  a 0.22 bed to 0.35 for the whole narration. Preview now matches the mixer
  (base × ducked_volume). Renders were always correct.
- **Bed with lyrics fights the narrator**: `selectMusic` gained
  `instrumental: true` (Jamendo `vocalinstrumental=instrumental`); the
  narrated bed uses it, volume trimmed to 0.18.
- **Callout boxes were union-inflated**: a long focus run accumulated every
  stray flicker until the box hit the size caps (all four proposals at h=56%).
  Focus events now emit the MEDIAN per-second box (typical activity region),
  per-second concentration cap 0.2, event area cap 0.16, callout caps 50/45%.
- Sidecar cache versioned (`motion_v`, MOTION_INTEL_V=2) so stale cached
  focus/transitions recompute once and upgrade in place.

---

## 2026-07-17 — Pins v2 (iterative), auto-callouts, ducked music bed

Rungs 3-4 of the speaker-screencast ladder + the pin upgrade:

- **Pins v2 — iterative refinement** (`planChapterPins` rewritten): the
  proportional guess drifts with every un-modeled pace change, so a fixed
  window around the raw guess misses correct seams (measured Δ19s). Now:
  start from the end-pin, then repeatedly (1) re-solve the map with pins so
  far, (2) recompute unpinned guesses on the CORRECTED map, (3) pin the
  single most confident match. Each accepted pin re-anchors the map. Still
  conservative (no seam in window → no pin; infeasible pin → discarded).
- **Auto-callouts** (`core/callout-plan.ts` + focus events in
  `compress-waiting.ts`): the narration says WHEN (action-cue sentences:
  click/open/type/...), the footage says WHERE (focus events = seconds of
  motion whose union bbox stays small — typing in a field, a panel
  updating; scrolls/repaints rejected, ≥2s only). A callout is proposed
  only when both agree, mapped through the PINNED media map, and rides
  screencast-frame's existing region-glow/lift rendering as plain editable
  component data. Caps: ≤6, ≥18s apart, never over a chapter card.
  (Also fixed: callout clones forced `height:auto` — collapsed to the 150px
  fallback on capture pages; now inherit the base's explicit height.)
- **Ducked music bed**: the assemble recipe now attaches a calm
  commercial-safe bed at 0.22 volume, looped, with `audio.ducking` (to 0.35×
  while the narration speaks, swelling in gaps + bookends) — the render
  mixer's existing envelope ducking does the work. Opt out with
  `background_music: false`.
- **Motion intel unified**: `ensureMotionIntel` — idle + transitions + focus
  from ONE decode, sidecar write-back upgrades older assets in place,
  in-process memoization for concurrent callers.

---

## 2026-07-17 — Chapter pins: semantic audio↔video sync (speaker-screencast)

Before this, narration and footage were only **durationally** synced (the
compression solve matches totals) — nothing guaranteed the screencast SHOWS the
broadcast screen while the narrator talks about it, and an early mismatch
drifted through the whole film. Now the spine's chapter boundaries become
**pins** on the screencast's media map:

- **`transitionsFromScores`** (`compress-waiting.ts`, now `analyzeMotion` — one
  decode, both signals): hard visual transitions = short isolated spikes in the
  same frame-diff profile idle detection uses. Sustained motion (scrolls,
  animations) is rejected; multi-step navigations within 3s collapse to one.
  Cached at ingest as `intel.transitions`.
- **`planChapterPins`** (`auto-compress.ts`, pure): per chapter boundary, take
  the proportional guess (where the current solve already lands), snap to the
  nearest transition within ±6s, keep only monotonic confident matches — **a
  boundary with no visual seam nearby gets NO pin** (a wrong pin is worse than
  none). An end-pin (scene end → source end) keeps the narration fit exact.
- **`proposeChapterPins`**: re-solves via `solveMediaEdits` (idle rate_regions
  stay the elastic between pins); **strained pins are dropped** and re-solved.
  Pins carry the chapter title as their label → they land in Studio's media
  lane named, visible, draggable. Machine proposes; human owns the last 10%.
- Wired into `assembleNarratedScreencast` after the spine; summary reports
  `N chapter pin(s) snapped to visual transitions`.

Drift is now bounded per chapter and re-anchored at every pinned boundary.
This also sets up rung 3 (callouts/punch-ins): anchored off pins, callouts
survive a human dragging one.

---

## 2026-07-17 — Speaker-screencast sentence spine: captions + chapters

The grammar's own spine, realized (the backlog item from the prep+mandate entry).
Tempo-cut snaps to **bars**; the narrated walkthrough now snaps to **sentences**.

- **`src/core/sentence-spine.ts`** — whisper word segments (transcribe.ts, on-box)
  → `buildSentences` (terminal punctuation / real pause / run-on guard) →
  `buildChapters` (breaks at long narration pauses past a min length, force-closes
  before 75s). Pure + unit-tested; leading-silence onset correction shared with the
  Studio words lane.
- **`components/captions/narration-track`** — one full-frame overlay: a lower-third
  scrim pill per sentence (auto-shrink, no flicker between back-to-back sentences)
  plus brief dimmed **chapter title moments** (kicker "CHAPTER N" + accent bar).
- **`assembleNarratedScreencast`** — builds the spine from the narration (narration
  time IS film time; overlay times are scene-local, minus the intro bookend), titles
  chapters via ONE small LLM call (`titleChapters`; on failure chapter cards are
  skipped — captions never depend on the LLM), stamps the overlay onto the
  walkthrough scene, and stores **`project.spine`** (film-time sentences + chapters)
  for Studio and the future clipping/social-cut grammar.
- Degrades cleanly: no whisper on the box → the exact pre-spine assembly.

Backlog next (rungs 3-4 of the speaker-screencast ladder): narration-timed region
callouts/punch-ins on the screencast; ducked music bed under narration; PiP camera
when a camera file exists; speaker-name lower third on the intro.

---

## 2026-07-16 — Unified grammar pipeline: prep + mandate (the "hard" L4)

**North-star architecture for how every `film_grammar` runs.** L4 originally made
`filmGrammar` a structured *field* but only a **soft** signal — it whispered to the LLM
storyboard (mandatory contract sections + a tempo-cut creativity clamp) and everything
still flowed through the same LLM generate. Music-first was the one exception: it was
already `prep (pick track → beat grid) → constrain the shared storyboard`. This
generalizes that shape to **every grammar**.

**The model — ONE pipeline, per-grammar PREP + MANDATE** (`src/llm/grammar-prep.ts`,
`runGrammarPrep`): before the storyboard, each grammar contributes
1. a **mandate** — `"generate"` (LLM invents the visuals) or `"assemble"` (materials are
   GIVEN, place them deterministically);
2. a timing **spine** the cut snaps to (music **bars** / narration **sentences**); and
3. the **given materials** it brings (music bed / a screen recording).

The deterministic-vs-LLM split is now an **emergent property of the mandate, not a
separate code path**. `runGeneratePipeline` calls `runGrammarPrep`; on `"assemble"`
(speaker-screencast + a `screencast_source`) it short-circuits *before the creative
director* into `assembleNarratedScreencast` (place the recording + compress-the-waiting
fit to the narration + brand bookends) and returns — same pipeline entry, same
project/render model, the LLM steps simply don't run. On `"generate"` it's the existing
music-first path (spine = bars) feeding the shared storyboard.

- `generate`'s `screencast_source` now routes *through* the pipeline (it was a standalone
  handler branch); `pickMusicMood` moved into `grammar-prep.ts`.
- **Backlog (logged here, not yet built):** (a) make `tempo-cut` *imply* music-first
  instead of being gated on the `background_music` flag; (b) let the selected track inform
  the *treatment*, not just the storyboard (music is picked after the concept today);
  (c) give speaker-screencast a real sentence **spine** so the shared assembly can lay
  captions/overlays timed to the narration (transcription already exists).

---

## 2026-06-30 → 07-01 — Visual-quality system + one scene vocabulary

**Shipped: PR #85 → merged to `master` (squash `3df01d5`).** Follow-up on branch
`claude/render-chromium-path` (`ae0ac1e`, unmerged).

### What changed (and why)

Videos were visually weak: washed-out "ghost" panels, empty/dead frames, scenes missing
elements the storyboard named, low-contrast text — and the critique loop let it all ship.
We hit two levers: **how scenes are generated** and **how weak scenes are caught**, plus a
naming cleanup. See `SPEC.md` for the design.

1. **Codegen NON-NEGOTIABLES** (`agentic-codegen.ts`) — top-priority prompt block: legibility
   over mood (incl. surfaces), fill the frame, real content, render every named element,
   make the emotion visible.
2. **Critique enforcement — LLM rubric** (`consolidated-critique.ts`): new blocking defect
   types `invisible_surface`, `empty_skeleton`, `dropped_element`, `dead_frame`,
   `intent_mismatch`. Auto-block via `pass = defects.length === 0`; details feed regen.
3. **Critique enforcement — measurement gate** (`layout-metrics.ts` + `layoutProbe` in
   `capture.ts`, wired in `pipeline.ts`): deterministic ghost-panel (lightness separation)
   and dead-frame (content coverage + per-color-channel backdrop spread) checks. Sits
   beside the existing `measureTextContrast` legibility gate.
4. **Transient-motion tuning** (`consolidated-critique.ts`): `dropped_element` only fires
   when a named element is in NO frame; `intent_mismatch` is judged from layout, not
   apparent motion in a still. Fixed real false positives seen in the live run.
5. **One scene vocabulary:** `DraftScene` `description`/`brief` → `purpose`/`visual_notes`
   (matches `StoryboardScene`). Storyboard LLM prompt emits the new keys; codegen bundle is
   "the spec" (`buildCodegenBrief`→`buildCodegenSpec`, `sceneBrief`→`sceneSpec`,
   `briefText`→`specText`, `formatSceneBrief`→`formatSceneNotes`). No fallback chains; a
   loud guard prevents silently dropping visual direction. No data migration.
6. **`MP_CHROMIUM_PATH` env override** at every `chromium.launch` site so captures/renders
   run where the bundled Playwright revision isn't installed. In PR #85: `capture.ts`,
   `capture-worker.ts`, `brand-extractor.ts`. On follow-up branch: `scene-worker.ts`,
   `capture-url.ts`.

### Decisions

- **Measurement vs. prompt for quantitative rules.** Prompt rules plateau on numeric
  constraints ("≥8% lightness"); the model nods and under-executes. Enforce those by
  *measuring* pixels/geometry and blocking on a threshold — not more prose. Semantic
  failures (dropped element, intent) stay with the LLM critic. The two are complementary.
- **Dead-frame metric is per-COLOR-channel in the empty strips**, not luminance over the
  whole frame. A vibrant brand gradient is luminance-flat but hugely color-varied; and
  sampling the top/bottom strips avoids the centered-text confound. (Luminance-over-frame
  was tried first and was exactly backwards — flat CTA scored higher than the gradient one.)
- **Full rename, no back-compat.** Per request: remove "brief" from the scene vocabulary
  entirely rather than keep fallback reads. Guard against silent drops with a loud warning
  instead of a legacy-key fallback.
- **Merge decision:** merged despite light-brand weakness because the change *strictly
  improves* both cases — on light brands the gates now catch inversion/low-contrast that
  previously shipped silently. Light-brand generation quality is a separate follow-up.

### Validation

- Typecheck + build clean; 109/114 unit tests (5 failures = sandbox missing Playwright
  browser, unrelated — a render test passes with a working browser).
- Live **dark**-brand end-to-end gen: 3 good scenes; gates fired and fixed ghost panels.
- Live **light**-brand end-to-end gen: gates correctly caught theme inversion + low
  contrast; output weaker than dark (see open items).
- Genuine **MCP-client** run (not the pipeline shortcut): connected over HTTP →
  `listTools` (17) → `generate` (storyboard + full) → poll `job` → `render`. Confirmed the
  rename and gates flow through the real tool surface.

### Open items / follow-ups

- **[render] final-stitch ffmpeg frames-race** (`scene-worker.ts`): parallel scene workers
  vs. frame-dir cleanup → `"Could find no file ... frames"` while the scene mp4 exists.
  Pre-existing render code (NOT touched by PR #85); possibly sandbox-timing. Per-scene
  clips render fine; only concat + transitions + audio fail. **Verify in a real env first.**
- **[codegen] light-brand reliability**: first instinct is theme inversion (purple-on-light)
  + borderline-contrast text + sparse frames. Gates catch it but the generator burns its
  revision budget. Improve the generator (not the gates).
- **[chore] merge `claude/render-chromium-path`** (the two remaining `MP_CHROMIUM_PATH`
  launch sites) if renders need to run in constrained/remote envs.
- **[docs] `ARCHITECTURE.md` is stale** — still references `plan`/`brief`; current
  vocabulary is `storyboard`/`purpose`/`visual_notes`.

## 2026-07-08 — Asset intelligence + screencast-frame + revise verification (PRs #216–#219)

Born from a live incident: presenting a screen recording inside a browser frame took an
hour of eyeballed percentages in Studio. Three capabilities close the gap:

- **A — Asset intelligence at ingest** (`core/asset-intel.ts`): sample frames across an
  uploaded video, classify rows/columns by temporal activity → per-edge trims (embedded
  window/browser chrome, letterbox), content box, light/dark theme. Sidecar
  `<file>.intel.json`; `POST /api/analyze-asset/{tenant}/{project}?name=` backfills.
  Facts flow to codegen specs (`SOURCE FOOTAGE FACTS`), the layout tool (`source_intel`
  + doubled-chrome warning), and `crop:"auto"`.
- **B — `screencast-frame` rebuilt** into a real browser-frame component: markup `<video>`
  (EDL/transport-safe), `frame_style` macos-browser|plain|none, frame = single clip shape,
  `crop:"auto"` resolved from the sidecar at assembly (both assemblers + tag rewrite),
  overscan math from intrinsic size, no self-fade. Codegen prompt + dropped-footage retry
  now route real footage here instead of hand-rolled div mocks.
- **D — revise verifies its own geometry**: diff the geometry-critical declarations a patch
  changed, boot the revised scene once, compare declared vs rendered; clamped values name
  the clamping rule (e.g. the `img,video{max-width:100%}` reset). `layout_warnings` in MCP
  + HTTP responses and the Studio status line. Runs even with `skip_gates`.

### Chrome-boundary accuracy (honest state)

Three refinement passes: interior-seam cut (#217), detail-drop split (#218), hairline
fine pass at native row resolution (#219). Synthetics land within ±4px across four
regimes (gradient chrome, chrome+static app header, detailed chrome, hairline divider).
On the real 99U Safari recording auto-detection reads **136px vs 108px ideal** (~14 CSS px
extra crop into blank app-header padding): that toolbar has no divider hairline and its
boundary step (Δ5 luma) is smaller than app-content steps below (Δ13) — no unsupervised
ordering rule picks it without breaking other cases. Judged acceptable: the trim is a
suggestion; components/agents/Studio can override with exact values.

### Open items

- Studio "crop source chrome" button = thin UI over the sidecar + `screencast-frame`.
- Generation wall-clock (~37 min for a 4-scene narration video) needs profiling
  (suspects: sequential per-scene codegen, huge scene files, critique regen loops).
- Revise fast-gates once passed a boot-crashing scene (defects:[]) — still unexplained.

## 2026-07-10 — Scene templates, atmosphere kit, match cuts (PRs #239–#246)

The composition strategy shift: **curated whole-scene templates** (the Figma-component
model — locked composition, data slots, detach later if needed) instead of asking
codegen to invent professional layouts from adjectives. Codegen remains the fallback
for footage/bespoke scenes; templates are the storyboard's FIRST choice.

- **Template library** (`src/components/scene-templates/`, category `scene-template`):
  `st-hero-stat` (count-up numeral, ghost echo, beat-phased tag walk; `theme:"dark"`),
  `st-kinetic-list` (full-width rows, ghost indices, spotlight walk), `st-quote`
  (dark contrast beat, `*emphasis*` words in secondary hue), `st-logo-close` (closing
  sting: logo bloom, pulsing gradient CTA, never self-fades).
- **Atmosphere kit** (`shared/atmosphere.js`, auto-loaded): `mpAtmosphere` (gradient base +
  drifting radial washes + animated film grain + vignette), `mpCameraPush`, `mpShimmer`,
  `mpGlow`, `mpGradientBorder`, `mpBlurFrom/To`, `mpBeatPhases` — one lighting language
  so every template feels lit by the same studio.
- **Storyboard selection → direct instantiation**: `DraftScene.scene_template`; prompt
  section "SCENE TEMPLATES (your FIRST choice)" with light/dark rhythm guidance;
  `generateScene()` instantiates st-* drafts directly (no codegen call, near-instant,
  no critique budget).
- **mpLogoOnDark** (#243): brand kits often ship only a light-theme wordmark — on dark
  templates it was invisible (Quotient: mean opaque-pixel luma 58.7). Templates measure
  the loaded logo via canvas and flip lightness keeping hue (invert + hue-rotate on a
  wrapper span, GSAP-tween-safe); glow rides the wrapper so it keeps brand color.
- **Match-cut transitions** (#244): new `match-cut` type = anchored punch-through (drive
  into A's exit anchor, land on B's entry anchor, one continuous move). Anchors are
  DECLARED in template schemas (`"match": {entry, exit}` normalized points — templates
  are fixed compositions, so no measurement pass needed); non-template scenes fall back
  to center. Prompt: default between consecutive template scenes, 0.5–0.7s.
- **Critique protection** (#245): template scenes skip per-scene critique/regen (a regen
  would CODEGEN a replacement, destroying the template) and are excluded from editorial
  `fix_scene` (no source to revise; regen fallback is a no-op that burns the budget).
- **Slot revise** (#246): Studio revise on a template scene edits slot DATA via one small
  LLM call (slot list + current data + instruction → updated JSON, with schema-echo and
  slot-def-scrub guards). Un-expressible asks (layout/size/motion) surface as a
  `layout_warnings` note instead of silently doing nothing.

### Also in this window (context)

- Generation wall-clock profiled and fixed (one-boot critique captures, trace
  concurrency, mode=full gate, footage re-attachment): 99U rebuild 21.0 min vs 23.4;
  remaining cost is LLM output time — template instantiation is the structural fix.
- Intent-based media edits shipped (pins/cuts/rate-regions first-class, solver derives
  segments; Studio pin/cut markers, HOLD blocks, custom rates, merge/restore).

### Open items

- Regenerate the 99U film end-to-end to exercise storyboard template selection +
  match cuts (Marc will review everything at once).
- Scene-preview PNG can render blank for scenes whose elements enter via timeline
  (render tool seeks dur/2) — root cause still open.
- Studio session-log shipper does not capture the scene IFRAME console, only the shell.
- Render final-stitch ffmpeg frames-race (pre-existing; verify in a real env).
- Revise fast-gates once passed a boot-crashing scene (defects:[]) — still unexplained.

---

## 2026-07-11 — Event-rate contract, template library ×11, callout authoring (PRs #274–#284)

The 99U prompt became the standing end-to-end contract test; each run's failures
became platform fixes the same night. The FILM DIRECTION report card went from
`4/4 templated | themes LLLD | float 0 | swarm 0` (clean but slideshowy) to
`3/4 | DLDc | swarm 1 | float 1 | slowest 4.3s/event` (launch-film grammar).

### Enforcement (the contract grows teeth)

- **Asset path recovery** (#274): storyboard LLM shortened a footage path → 404 → empty
  frame. `recoverAssetUrl` (basename search of the tenant asset tree, library preferred)
  at st-screencast instantiation + mapper slot snap-back to the scene's footage URL.
- **Invented callout geometry stripped** (#275): no LLM in the storyboard path sees
  frames, so mapper-returned callout rects ring arbitrary regions (blank canvas, in the
  live run). Dropped at assign time; Studio is where callouts are born (see below).
- **Event rate** (#276): a composition holding still >8s reads as a slide regardless of
  dressing. `enforceFilmDirection` counts per-scene visual events, warns loudly, and the
  report card gains `slowest N.Ns/event`. st-kinetic-list stretches CONTENT not holds
  (meta splits into phrase sub-beats with tick pulses when a takeover window runs long;
  item cap 6→8). Template mapper mines ~one item per narration sentence (34s scene went
  2 items → 6). Storyboard turn budget 8192→16000 (#277) after a kinetic-cut storyboard
  triple-truncated with zero scenes banked.
- **Type-on-photo rule** (#278): codegen NON-NEGOTIABLE #7 (never cards over a photo;
  scrim + type in the photo's world) + `card_on_photo` blocking critique defect.

### Template library (be greedy: templates for what recurs, codegen for the bespoke)

- **st-photo-close** (#279): the cinematic photo-world close as a locked template —
  baked scrim gradients guarantee type contrast on ANY image; kicker/headline/subline/
  interpunct items/logo. Mapper now offers hero-image scenes; instantiation fills
  `backdrop_image` from the enriched image. Kills the recurring codegen failure class
  (black frame, ink-on-sky, panels-on-photo — all three happened in one night).
- **st-swarm upgrades** (#278/#279): kind inference (numbers→stats, short lines→pills,
  quotes→quotes) + deterministic variants (solid brand pops, ghost outlines, oversized)
  + full TYPOGRAPHIC MODE (≥70% short items → props are bare flying type, no cards).
- **Four new templates** (#280): st-manifesto (kinetic type statement, *starred* accent
  slams), st-compare (old-way scraps vs calm column, loser collapses), st-flow (spark
  charges a rail, step takeovers), st-convergence (many→hub flare→clean fan-out).
  Library now 11; all themable, match-anchored, event-counted, boot-tested.

### Callout authoring in Studio (#281–#284)

One zoom gesture, two treatments: the draw-a-zoom crosshairs on a screencast now offer
"Zoom in (camera)" vs "Call out (lift)" — the callout IS the reverse zoom (region lifts
OUT toward the camera). Float stage defaults to callout. Fixes from Marc's live use:
wrapper detection by real structure (`.scf-stage` + `data-cid`, composite prefix
stripped) (#282/#283); callout pills + editor popover on the scrubber; clone EDL sync
(component re-copies `data-mp-edl` post-parse AND the preview transport ties derived
clips to their base clip's source-map — the clone was resurrecting removed segments);
true plane tilt (hold counter-rotation removed — it fought the orbit drift) (#284).
New scoped `PATCH /api/projects/.../components/:id` endpoint. `travel` field on
callouts = flight speed.

### Open items

- proj_d6f9dae6 is the current 99U reference film (type swarm / 6-item lock-in /
  float screencast / st-photo-close close). Not rendered to mp4 (Marc's call).
- st-photo-close scrim may read heavy on bright golden imagery — single gradient to tune.
- Scene durations can overshoot the narration length (~2s on the last scene); consider
  clamping the storyboard sum to the speaker-track duration.
- Callout region % is authored against the float plane's PROJECTED rect (approximation);
  fine-tune via the pill editor if a drawn region needs nudging.
- **BACKLOG -- WebGL screencast stage (the depth ceiling).** The float depth saga
  (PRs #288-#294) settled on the glassy-border pane -- Marc's pick -- after proving
  CSS-composited depth tops out there: painted edges vanish by contrast, 3D-face
  extrusions hide inside the silhouette at shallow tilt, panes read as stacked
  windows under camera zoom. The real next level is rendering the screencast INSIDE
  the three.js world: the video as a texture on a real slab mesh on a real glass
  plane, lit by the scene's lights -- true thickness, reflections, and parallax at
  any angle/zoom for free. Machinery half-exists (three.js runtime + deterministic
  state-tween pattern proven in webgl-backdrop); the hard problem is frame-exact
  video-texture sync in the capture pipeline (worker seeks video, texture must
  update per captured frame). Big build; big payoff.

## 2026-07-12 — Motion architecture + the silent kinetic-type explainer (PRs #297–#303)

The Quotient-in-Slack explainer became the forcing function for the biggest
architecture consolidation since beats. Three generations of the same film, each
failure turned into a deterministic rule:

- **Scripted-mock contract** (#297): slack-workspace/quotient-chat/chat-simulator/
  claude-chat-composer all had full `runScript` engines that no schema documented —
  codegen embedded them as static props and hand-animated over their DOM (double
  composers, header collisions). Schemas now document `script` + `cursor_targets` +
  action vocabularies; codegen rule "scripted components perform themselves";
  finish_scene validators for broken `<component data>` attrs and orphaned
  timeline code (`tl is not defined` after a premature `return tl;}` from
  append_script); storyboard truncation hardened (one add_scene per response,
  consecutive-only abort); `max_revisions` param on generate.
- **slack-workspace resilience** (#298, #301): no-script intro performs the thread
  (paced pops + typing bar) instead of a static screenshot; LLM alias keys
  normalized (author/time → name/timestamp — a missing name crashed the whole
  timeline into an EMPTY channel); declarative shorthand compiled to script
  (`composer_text`, `typing_indicator`, `bot_reply`) — three generations proved
  storyboards write intent keys, never action arrays.
- **SPEC-motion-architecture.md + v1 implementation** (#299, #300): four layers
  with single ownership; ONE stage camera with semantic anchors
  (`CameraMove.anchor` = "component.anchorName", resolved at tween start with
  transform compensation — frames a moving/posed component where drawn rects go
  stale; type-qualified matching in #301); pose/enter/exit as first-class wrapper
  fields in both assemblers; component tiers (performable-surface/animated-prop/
  static-prop); template pass-through rule; script-runner camera actions
  deprecated (rotate-3d reclassified as pose); ui-chat-thread deprecated;
  storyboard may author ANCHORED camera moves (sanitized, max 4). Backdrops
  stamped `data-mp-backdrop` and excluded from the camera rig — the camera moves
  the subject, not the world (#301, Marc's catch).
- **Brand voice** (#302, #303): st-artifact claims default to the BRAND display
  font (`voice:'serif'` opts into the borrowed HyperFrames editorial look);
  logo.dev URL baking mirrored into the direct-component path (hand-authored
  logo components rendered invisibly).
- **The film** (proj_2ad23344, silent by design): logo-lockup manifesto intro →
  two claim scenes over the performing slack-workspace (camera riding the typing
  via anchors) → pure kinetic-text takeover (st-manifesto) → scripted thread
  demonstration → settings-toggle close. Marc: "looks like a real hype video."

### Open items (added)

- **Slack simulator fidelity upgrade** (Marc): the slack-workspace mock is good
  enough to star but reads slightly simplified up close — richer message
  rendering (link unfurls in flight, hover states, attachments, member chips),
  smoother thread-panel open, real scroll physics. Worth a dedicated pass now
  that it is the workhorse surface of product films.
- Lane-timing coordination: storyboard-authored camera moves vs the shorthand
  compiler's typing window are aligned by hand today (observed: a zoom landing on
  an already-cleared composer). Consider auto-snapping composer-anchored zooms to
  the compiled type-message window at assembly.

## 2026-07-12 (later) — Slack simulator fidelity, from Marc's real screenshots

Marc supplied two rounds of real Slack screenshots ("I can send you screenshots
of what it really looks like and you can upgrade it").

- **Round 1 — DM views** (#305): modern left rail (64px #350D36: workspace tile,
  Home/DMs/Activity/Later/More with labels, +, self avatar w/ presence) beside
  the 236px #4A154B conversation column; "Find a conversation..." search;
  sentence-case section headers; **Agents & apps** section (icon squares, badge
  pills, active = white pill w/ #611f69 badge); app-notification message grammar
  (bold `title` line + body + blue `link_text` action link); composer rebuilt to
  the real layout — formatting bar ABOVE the field, action row below, green
  #007a5a send + chevron.
- **Round 2 — channel views + script actions** (#306): **rich Quotient unfurl
  card** ("Quotient ▾" over a white bordered card: app icon, bold title,
  "Campaign in Quotient", Start/End/Owner field chips w/ avatar, "As of ..."
  footer) — from `messages[].unfurl` AND as a script action (`unfurl`) so the
  card animates in mid-story ("unfurled items in the script to show the real
  thing"); **`thinking` script action** (bot block with pulsing "Thinking..."
  dots; next bot-message auto-replaces it; `bot_thinking` shorthand); channel
  tabs row; huddle split button; blue @Name / gold @channel mention pills;
  image-attachment block (filename + chevron + rounded image); date divider
  pills; `hover-message` floating action toolbar; thread "Also send to
  #channel" row. Contract untouched: 3 camera anchors, message_index
  addressing, shorthand compiler all verified by DOM probe.

The round-1 open item ("Slack simulator fidelity upgrade") is DONE.

## 2026-07-12 (later still) — Claude surfaces at screenshot fidelity

Marc: "the next component I wanna work on and make really good is the Claude
desktop component" → then "I want to focus on cowork specifically."

- **Taxonomy** (corrected by Marc's screenshots): terminal CLI /
  Claude Code desktop (Code tab) / Claude Cowork desktop (Home tab).
- **claude-code-session** (#315): the terminal — banner, tool blocks with
  diffs, working spinner with LIVE elapsed/token counter riding the master
  timeline, todos, streaming responses. Shorthand: prompt_text/tool_calls/
  response_text.
- **claude-desktop** (#315, rebuilt #317): the real Code tab — light bone
  theme, Home/Code toggle, numbered Recents (status dots opt-in), claude.ai-
  style pane, 'Type / for commands' composer. The invented dark fleet
  sidebar was deleted.
- **claude-cowork-home** (#317, fidelity #318/#322/#323): starburst greeting
  (real mark via logo.dev claude.ai + multiply-blend against a locally
  painted backdrop; SVG fallback), composer with Chat/Cowork toggle, plus-
  menu (hoisted to window-last child — entrance transforms + wrapper
  preserve-3d defeat z-index; DOM order is the only reliable layer), ideas.
- **claude-cowork-session** (#318, tool grammar #320/#321): the running
  task — serif prose, right rail (Progress N-of-M + step checklist,
  Outputs, Context/Connectors chips that light while in use), and the REAL
  tool-group treatment: humanized title, clock-icon thinking with code
  chips, Result pill, dotted 'Using Quotient…' spinner, ✓ Done, then
  auto-collapse to 'List Social Posts ›'. Real Quotient MCP tool names
  throughout (create-campaign, create-social-post...).
- **Camera cover-clamp** (#316): anchored/whole-scene zooms can never frame
  outside the canvas (|x| ≤ (s−1)·W/2). Anchors should hug CONTENT (the
  rail's card stack), not full-height containers (#319).
- Demo films: proj_5b7edf4f (terminal + Code desktop), proj_eb454668
  (Cowork home → running task with scripted Quotient tool calls).

## 2026-07-12 — Quotient Social fidelity (PRs #325, #326)

Marc: "lets take a look at quotient chat and quotient social... here is the
screenshots. here is social. one is a post that has been published and one
that is in draft."

- **quotient-social rebuilt** (#325) from the real editor screenshots:
  platform-aware ('x' | 'linkedin' — toolbar tile, author treatment,
  char-limit default 25,000/3,000), campaign-tag pill with progress ring,
  'Go to thread ↗', and the black Schedule split-button whose dropdown
  (Publish Now / Schedule for later) is a window-last child positioned from
  the button. Post card on the dotted grid: green '✓ Post published on …'
  bar vs gray '✎ Draft' bar + char counter, X author (brand avatar, corner
  badge, verified check, @handle) vs LinkedIn (photo, in badges), up to two
  side-by-side media cards (image / gradient headline / file chips).
  publish-post is the money beat: menu row flashes, bar flips green,
  Schedule → View. Legacy embed_*/schedule-post still map through.
- **update tool camera_moves accepted `target` but stripped `anchor`**
  (#326): zod's default key-stripping silently dropped the documented
  anchor grammar, so MCP-saved moves zoomed on frame center. One-line
  schema fix. (Symptom to remember: move plays, framing is wrong.)
- Demo: proj_8446563d scene_social — draft → dropdown → Publish Now →
  green bar, with anchored zooms on qs.status / qs.toolbar.

## 2026-07-12 — quotient-app-shell: the composable app chrome (PR #328)

Marc: "what i really want to do is build a component system. The left nav and
header......the social edit screen....the message panel to the right. Then i
can swap out the middle for different parts of the platform."

- **quotient-app-shell** (#328): icon rail (nav_active highlight + avatar),
  breadcrumb header (bell 480, Search ⌘+K, black New Chat), right AGENT
  PANEL (tabbed title, reviewed-line, collapsible 'Updated [in] LinkedIn
  post' tool cards with faded post preview, agent/user messages, typing,
  composer with Auto + mic + send). The CENTER IS AN EMPTY WELL:
  content-region contract = shell full-frame → center component at
  x 3.6%, y 6.2%, 63%×93%. quotient-social drops in today; campaign /
  email / doc / flow screens reuse the same hole. show_panel:false =
  full-width well. Anchors: content, panel, messages, composer, header, nav.
- Demo: proj_8446563d scene_shell — agent panel narrates the edit, user
  types 'Perfect — publish it.', center editor opens the Schedule menu and
  flips draft → published green while the panel confirms.

## 2026-07-12 — quotient-campaign: the campaign center (PR #330)

Marc's screenshots: Brief / Tasks / Activation / Deliverables tabs.

- **quotient-campaign** (#330): tab bar + four working views. Brief =
  rich-text doc (updated line, title, Date Range chips, Owner row,
  sections with bullets). Tasks = 'Completed 0/6' counter, To-do group,
  rows with dashed-circle checkbox / red priority bars / owner avatar /
  deliverable platform icon / 'Get Started' Quotient chip. Activation =
  week calendar (time gutter, day columns, deliverable cards with
  Published/Draft/Launched). Deliverables = green-rocket status table.
  Actions: switch-tab, complete-task (counter ticks), move-event (card
  lifts + glides between days -- the drag beat), set-event-status,
  set-deliverable-status, scroll-view. Anchors: tabs/brief/tasks/
  calendar/deliverables. Second center for quotient-app-shell.
- Demo: proj_8446563d scene_campaign — brief → tasks (2 checked) →
  activation (Marc's post dragged to Friday) → deliverables (last row
  flips Published), agent panel narrating each move.

## 2026-07-12 — polish: social footer + shell inset window (PR #332)

Marc: shell "getting clipped in your test film... make it smaller so i can
be sure the entire app is visible"; social "we lost the bottom part of the
social post."

- **quotient-social**: engagement row (Likes/Comments/Reposts/Forwards,
  show_engagement) + footer AUTHOR block (avatar w/ corner badge, name +
  badge + gray Author chip, first comment via author_comment e.g.
  'Apply here: {url}') restored from the real screenshot.
- **quotient-app-shell** is now a rounded floating window (radius/border/
  shadow) placed INSET, never full-bleed: shell {x 1.2%, y 2%, 97.6%×96%} →
  center {x 4.7%, y 8%, 61.5%×89%} (formula in the schema). Full-bleed
  placement + scene drift is what cropped the rail/header.
- Note: final-mp4 duration ≠ sum of scene durations (crossfades add time);
  compute frame-grab timestamps from ffprobe/Duration, not scene math —
  "clipped" end frames were actually mid-zoom camera moments.

## 2026-07-12 — social bottom = the real editor; rail = the real icons (PR #334)

- **quotient-social bottom**: drafts show the action strip (emoji + image +
  'Ask for Changes' with the Quotient mark); published shows the muted
  Likes/Comments/Reposts/Forwards row; publish-post swaps them live.
  Below the card: Comments section ('Comments' + 'Write a comment...'
  composer, show_comments). Long cards: script scroll-post to reveal the
  bottom on camera.
- **quotient-app-shell rail** rebuilt to Marc's screenshot: panel-collapse
  pinned at the very top (moved out of the header), then home, history,
  flag, thumbs-up, book, mail, image, file, flows NODES, calendar, people,
  scheduled CLOCK-BOX, memory BRAIN; avatar at bottom. nav_active +=
  'scheduled'.

## 2026-07-13 — quotient-chat = THE agent panel, composed into the shell (PR #337)

Marc: "the right agent panel in app shell ideally would be the same one in
quotient-chat... mainly bc it is the same one in real life."

- **quotient-chat rebuilt** from the 5 panel screenshots: tab row (running
  tab with spinning ✳, copies badge → References popover), color-coded
  verb lines (linkedin blue / x black / email+doc orange / task+campaign
  blue / blog+memory dark), **content-card = the streaming box** (the
  created/updated doc types itself into a white inner box under a top
  fade, floating scroll-down button while streaming, collapse_delay),
  task-status ('Marked N task(s) as ◑ In review' + checkbox rows),
  'Conversation summarized' divider, pink-initials user bubbles, composer.
  Legacy tool-use/asset-card actions alias to verb lines.
- **One panel everywhere**: shell keeps a simple built-in panel; fidelity
  composition = shell show_panel:false + quotient-chat at the panel slot
  (x 67.6%, y 8%, 30.5%×87% with the standard inset shell). Demo
  scene_campaign now runs the 3-component composition (shell + campaign
  center + real panel), scene_chat showcases the panel standalone.

## 2026-07-13 — Connector explainer restyled HyperFrames + render write-back gotcha (PR #339)

Marc: "WebGL backgrounds to each scene... components smaller so they're
contained... no voiceover — classic hyperframes: kinetic text, then a
scene... intro slide with the Claude logo and the Quotient logo." Then:
"the pitch is work on the idea in Claude... execute in Quotient... then
list out all the features of quotient that work."

- **proj_0890a34e restructured**: intro (logos × logos, 'Now connected.')
  → 4 manifesto interstitials (THE IDEA / THE WORK / EXECUTE / SHIP) each
  cutting to its product scene (Cowork ask, Cowork run, Quotient campaign
  trio, publish trio) → **st-swarm feature roll** ('All of Quotient. One
  connector.' over 12 flying feature words) → hero close. All product
  windows inset over webgl-backdrop worlds (Cowork 84%, shell trio 88%).
- **kinetic-text data.color** (PR #339): the component inherited
  --mp-color-text (near-black on light brands) — illegible on dark
  worlds. Optional CSS color override added.
- **GOTCHA (unfixed, real bug): editing a project while a render job is
  running gets CLOBBERED** — the job holds the project in memory and
  writes it back on completion, silently reverting any edit made
  mid-render (lost the feature-roll scene + manifesto rewrites once).
  Rule: never update/add while a render runs; re-apply after it
  completes. Product fix: render completion should patch status/output
  fields only, not write the whole project snapshot.

## L4 film grammar (this session, after the two tempo-cut generation tests)

- **`filmGrammar` is now a structured Treatment field** (`launch-film` |
  `tempo-cut` | `speaker-screencast`), not prose. The creative director
  commits to exactly one (caller can force it via the generate tool's
  `film_grammar` param); the pipeline reads it as DATA: it activates the
  matching storyboard contract section as MANDATORY, clamps creativity to
  0.15 for tempo-cut (component-first assembly), and falls back to text
  detection only for treatments that predate the field.
- **speaker-screencast codified as the third grammar** so the earlier
  speaker-track work stays first-class: the voice is the clock (cuts on
  sentences, never mid-sentence), the human narrates (no text-as-VO, no
  statement slides), overlays line-rise on the sentence that introduces
  them, music absent or ducked far under the voice. Mechanics (content
  region, takeover + PiP) were already in the speaker instructions; the
  grammar adds the editorial contract.
- Why: two A/B generation tests proved prompt-only contracts drift — run 1
  (prose only) broke scene budget/music/labels; run 2 (fixes) still picked
  a generic chat surface over the real product mock and leaked a stage
  direction. Grammar-as-data + the `generic_surface` and
  `stage_direction_leak` gates is the enforcement stack.

## Testing, tooling & distribution batch (2026-07-19, after the re-fit editing model)

- **TESTPLAN.md** — the 15-minute golden-path manual script: record with the
  extension (camera + narrate + deliberate pause + 8s silence-over-activity),
  audit auto-assembly, exercise re-fit speaker editing (word-cut, piece
  split/play/remove, restore), screen + effects edits, camera bubble + booth,
  and finish with a real render — the mp4 is the only proof of the audio mix.
- **scripts/studio-smoke.mjs** — automated post-deploy invariants driven
  through a real browser (Playwright): boot without JS errors, lane geometry
  uniform, gutter icons labeled, fx/screen blocks open their editors, speaker
  pieces + word lane sane, transcript monotonic; `--edit` adds a speaker
  cut/restore referee round-trip through the API (mutates — use a throwaway
  film). Verified 11/11 against the live droplet.
- **`edit_speaker` MCP tool** (server.ts) — list/cut/restore on the talk
  track, so an AI client can do what the Studio word-lane does. Reuses
  applySpeakerCut/applySpeakerRestore + the shared transcript-cache
  maintenance now extracted into speaker-edl.ts
  (`maintainTranscriptCacheAfterCut` / `dropTranscriptCache`, also used by the
  HTTP routes — one code path for both surfaces).
- **Landing page is now a real front door**: MCP endpoint, a Get-started
  section (connect an AI client; download + install the recorder extension),
  and `/extension.zip` serving `recorder-extension.zip` from the repo root
  (rebuild with `npm run build:ext`; extension defaults contain NO server
  URL/tenant/token — verified before zipping).
- **HTTPS via Caddy is part of deploy** (`scripts/setup-caddy.sh`, called from
  deploy.sh before the env load): idempotent apt install, managed Caddyfile
  (`reverse_proxy 127.0.0.1:$MP_PORT`), ufw 80/443, rewrites `MP_PUBLIC_URL`
  to the https domain so preview links flip automatically. Domain =
  `MP_CADDY_DOMAIN`, falling back to `<ip-with-dashes>.sslip.io` (zero-DNS);
  `MP_CADDY_DISABLE=1` opts out; a hand-written Caddyfile is never touched.
  HTTPS also retires the insecure-origins Chrome flag for getUserMedia.

## Post-deploy verification findings (same day, after the tooling batch shipped)

- **REAL BUG (fixed): applySpeakerCut only re-fitted media-edits entries that
  already existed.** A film whose assembly made no idle-silence cuts has no
  entries at all — a speaker cut then shrank the scene but silently truncated
  the screen's tail (content loss, against the re-fit contract) and never
  mirrored into the camera bubble (lip desync). Now the cut SEEDS identity
  entries first: screen = [0, oldDur] of its own clock; camera follower = the
  speaker's clock with its existing cuts. 3 new referee tests cover seed,
  seed-with-prior-cuts, and seeded round-trip. (Found because Marc's real
  film proj_2b5f790e is in exactly this state — screencast entry absent,
  camera entry present.)
- A stray NUL byte had landed in speaker-edl.ts (a python edit script wrote
  "\0" where "" was meant — in a Python string literal \0 IS the NUL byte).
  Harmless at runtime (unused fallback branch) but the file scanned as
  binary. Fixed; lesson: grep -P '\x00' after scripted edits.
- **Composite-ready window 10s → 30s** (waitForCompositeReady): on a cold
  server/slow pipe the composite takes >10s to register its timelines; the
  old window stranded the Studio in per-scene fallback with EMPTY media and
  word lanes (looked like data loss, was a timeout). studio-smoke now polls
  readiness up to 75s instead of a fixed 15s nap.

## Render-mix bug from Marc's first ground-truth watch (2026-07-19 night)

- **Ducking never engaged on speaker films (fixed).** The mixer matches its
  ducking config to mix inputs by PATH EQUALITY; inputs are built with
  resolveVideoPath but resolveDucking passed RAW track sources. Generated
  films' VO sources are already filesystem paths (match), but speaker films
  carry web-style `/assets/...` narration sources -- the trigger never
  matched and ducking silently skipped: full-blast music bed, drowned voice.
  resolveDucking now resolves both sides identically. Symptom log line to
  look for: "Ducking: duckIdx=N triggers=0".
- Marc also reported "no zoom in the render" -- frame extraction shows the
  zoom IS in the mp4 (7.6-10.7s film time, matching the stored move at
  scene-local 1.5s with return). Likely blink-and-miss; awaiting his
  re-check on the re-render.

## Camera-bubble sync investigation (2026-07-19 late night)

Marc reported the camera bubble out of sync with the voice on the rendered
film. What forensics on the mp4 established (methods: motion-event matching,
A/V envelope cross-correlation, droplet cache-frame content checks via the
new /api/render-probe):

- The narration AUDIO is placed exactly right (verified at two points:
  pre-cut offset +6.10s, post-cut film 96 -> source 95.92 vs expected 95.93).
- The bubble is IN SYNC in the pre-cut region (correlation peak at 0.0s lag).
- The droplet's frame extraction + cache are content-exact (probed at 4
  indices; ffmpeg 4.4.2 vs sandbox 7.0 -- initial suspicion of VFR resample
  divergence was WRONG; do not chase it again).
- Post-cut verdicts were unreliable on this footage: the speaker sits nearly
  motionless, so pixel methods can't discriminate candidate maps. UNRESOLVED
  whether the rendered bubble mis-maps after the seams; need Marc's eyes
  (where/when/lead-or-lag) to narrow it.
- REAL data bug found and fixed regardless: applySpeakerCut/Restore updated
  clip.edl.cuts but carried clip.edl.segments STALE (Marc's film had cuts
  [74.85, 84.88] but segments encoding only 74.85). Both now re-derive
  segments from the merged cuts (speakerSegmentsFor). No active consumer of
  the stale field was identified -- media_edits carried the correct map into
  both the render and the Studio composite -- but two encodings of one fact
  must not disagree.

## Camera-sync ROOT CAUSE (2026-07-19, after Marc's 13-16s pointer)

**Found and fixed: the stitch INSERTS transition segments (default 0.5s
crossfade at every scene boundary) into the video, while every audio track
is placed at its raw content-clock start_time.** Result: ALL scene video
after the first boundary runs late vs the audio by the accumulated
transition time -- on Marc's film exactly +0.50s from film 6.6 onward,
measured at 0.92-0.97 correlation by region-matched video-to-video
alignment (bubble AND screen; the audio itself was placed exactly). The
container math sealed it: 123.2s content + 2x0.5s inserted = 124.2s
observed duration. Preview is unaffected (no inserted transitions), which
is why the Studio looked perfect.

Fix: renderVideo records every inserted transition (content-time, seconds)
and shifts each audio track's start by the insertions at/before it; the mix
duration includes inserted time. renderAudioOnly computes the same from
project data (expectedInsertedTransitions, unit-tested).

Investigation debris worth keeping: droplet ffmpeg 4.4.2 and sandbox 7.0
produce BYTE-IDENTICAL fps-filter extractions (verified frame-by-frame with
a downloaded 4.4.1 static build) -- do not suspect VFR resampling again.
Statistical A/V-lag methods (motion-vs-envelope correlation) FAIL on
sitting-still footage; region-matched video-to-video correlation is the
reliable instrument.

OPEN QUESTION (preview-render parity): the Studio's film clock has no
transitions, the render's does -- so rendered timestamps run ahead of
studio timestamps by 0.5s per boundary. Consider OVERLAPPING transitions
(no inserted time) instead, which would unify the clocks; needs a call.

## HTTPS resolution (2026-07-19 night): it was already working

Marc was right to be surprised: this droplet has a WORKING hand-written
Caddy setup from before — caddy v2.11.2 active, valid Let's Encrypt cert
for **159-203-115-164.nip.io** (rsa4096), reverse_proxy to :3200, plus a
/hyperframes/* route to :3001. setup-caddy.sh correctly refused to touch
the unmanaged Caddyfile, but the debugging session then probed its OWN
invented fallback (sslip.io) instead of discovering the configured domain
— hence "no cert" for 35 minutes of head-scratching. Lesson: inspect the
box's actual state (now possible via GET /api/caddy-status) before
concluding anything about it.

Changes: setup-caddy.sh now ADOPTS an existing hand-written Caddyfile
that proxies our port (uses its site address for MP_PUBLIC_URL, touches
nothing); fresh installs use nip.io + `key_type rsa4096` per the proven
recipe; extension default server + docs point at
https://159-203-115-164.nip.io. Do NOT overwrite the hand-written
Caddyfile on this droplet — it carries the /hyperframes route.

## TESTPLAN run findings, round 1 (Marc, 2026-07-20)

- **Upload progress** (extension 0.8.0): a 5-minute take is a 100-300MB
  upload and the popup said only "Uploading…" — reads as a hang. The
  offscreen uploader now uses XHR (real page context, so upload.onprogress
  works; fetch has no upload progress) with ONE combined meter across tab +
  camera files; popup renders "Uploading… 42% · 38 / 91 MB", live and when
  opened mid-upload (progress rides qrLastStatus in storage.session).
- **HUD timer flash**: the PiP HUD's clock interval started when the HUD
  opened — during the 3-2-1 countdown — while rollT was still 0, so it
  rendered Date.now() as minutes for a beat. Shows 0:00 until the take
  actually rolls.

## Timelapse as a deliberate effect (2026-07-20)

Marc's experiment film (proj_c55cfce5, 217s cut, 142s of footage jammed
into a 1.8s pin window) proved the failure mode: continuous fast-forward
past ~8x reads as an ugly smear, and past 16x the pin math simply cannot
land ("lands 8.1s off"). The answer is the film-grammar move real editors
use: a TIMELAPSE beat that owns its own film time.

- **Data**: `MediaIntents.timelapses [{src_start, src_end, out_seconds}]`
  — exact-duration, cap-exempt constraints. Solver emits `tl: 1` segments
  with fixed rate (kept-span/out_seconds, clamp 0.1..2000), excluded from
  pin-window flexing. `edl.gaps [{src_at, seconds}]` on the speaker clip
  funds the beat: applyTimelapse splices a matching silence gap into the
  talk track (cutAudioToWithGaps), so captions/pins/booth cues ripple once
  and nothing desyncs. removeTimelapse refunds the gap. The camera bubble
  freezes (adjustHold) for the beat.
- **Playback**: past 8x a tl segment plays as SAMPLED frames (0.45s
  flipbook steps in mapSourceTime + MAP_SOURCE_TIME_JS) instead of
  continuous blur, with an elapsed-clock chip ("⏱ +2:47 · ⏩28×") emitted
  by timelapseClockScript — a zero-ease proxy tween on the scene timeline
  (NOT rAF wall-clock), so capture seeks and Studio playback render it
  identically. The clock ticks on the same 0.45s quantum as the frames.
- **Policy**: suggest when it's ugly, auto only when it's impossible.
  8-16x continuous segments get a dashed ⏩? chip in the effects lane
  (click → make it deliberate); a pin strained past 16x triggers
  autoTimelapseForStrain server-side — loud (studio toast), visible
  (striped ⏩ block in the effects lane), reversible (resize/remove in the
  same popover). 16x stays the continuous-video cap.
- **Routes**: POST /api/timelapse/:tenant/:project {action: apply|remove,
  scene_id, key, src_start, src_end?, out_seconds?}; /api/media-edits ops
  return `{timelapse_auto, note, project}` when the auto fires. Transcript
  cache re-keys across the gap (maintainTranscriptCacheAfterGap); the
  Studio reuses afterSpeakerEdit's bake_seam shift client-side.

Acceptance film is proj_c55cfce5: cut, pin, accept the suggestion, and
the film should read clean.

## Timelapse UI correction (Marc, 2026-07-20): it's a SEGMENT, not an effect

Marc's read on the first live version: "Why did you make it an effect? I
would have expected it to just be a segment type." He's right — a
timelapse maps 1:1 onto a span of footage, which is exactly what the
screen lane's rate blocks are; drawing it as a second bar in the effects
lane put two pictures of one truth on screen. His screenshot also caught
a real bug: renderMediaLane didn't know tl rates (clamped everything to
16x for width), so the screen lane drew the timelapsed stretch too wide
and shoved the map past the pins — while the effects block sat perfectly
between them.

Now: tl segments render IN the screen lane as a striped "⏩ 28.2×"
segment (click → resize/remove popover); fast (8x+) plain segments carry
a small ⏩? tag (click → make it deliberate); the effects lane is back to
zooms/callouts only; screen-lane widths are tl-aware so the map lines up
with the pins.

## Timelapse round 3 (Marc, 2026-07-20): "it should end at the wow"

Marc pinned "right," and "wow" with ~13s of talk left between them, and
the auto sized the beat with its default heuristic (8s) while the pins
already defined a 12.8s window. The solver then stretched the 0.5s of
leftover footage to 0.104x slow motion to fill the 4.3s surplus --
"that's the wrong math", and playback visibly didn't end at the pinned
frame. Three coordinated fixes:

- **Solver floor**: auto-flex never slows footage below min(pref, 1) --
  relaxing fast prefs toward 1x to fill a window stays; sub-1x crawl is
  gone. Whatever the floor can't fill becomes a HOLD on the pinned frame
  ("arrives early -- holds", same as every other surplus window). Also:
  adjacent same-rate tl pieces merge across hard boundaries (a rate
  region ending mid-beat split one beat into two lane blocks).
- **Auto sizing fills the window**: when the pins already define a window
  wider than the default beat, out_seconds = window - 1x-landing-residual
  (edge-to-edge, ending at the pinned word) with NO gap and NO film
  growth. Only a too-small window falls back to the funded 3..8s default.
- **Resize measures the window**: applyTimelapse's prevOut is always the
  pin-to-pin window, never the beat's stored out_seconds -- resizing a
  beat inside an already-wide window must not splice a bogus gap.

## Timelapse round 4 (Marc, 2026-07-20): preview map didn't know tl either

"Still off... the scene I pinned is happening where the playhead is" —
~1.5s late. Root cause: the Studio preview has its OWN copy of the
source-time mapper (edlMapClient in preview-app.ts) and it still clamped
every rate to 16x, so it played the 18.3x beat ~15% long and everything
after landed late. Same bug class as renderMediaLane in round 3 — there
are now three tl-aware mapper twins that must agree: mapSourceTime (TS,
render), MAP_SOURCE_TIME_JS (injected), edlMapClient (preview). Grep all
three when touching mapping.

Also: the beat's FINAL 0.45s flipbook step now parks on the landing
frame (src_end−0.05) in all three mappers — the beat settles on the
exact frame playback continues from, and the preview buffers the landing
before the boundary instead of seeking there late.

## Timelapse polish (Marc, 2026-07-20): the block ends exactly at the pin

Playback verdict after round 4: "pretty accurate and pretty tight" — one
visual complaint left: the striped block ended 0.5s before the pin (the
auto's real-speed lead-out). That lead-out is redundant since the beat's
final flipbook step parks on the landing frame, so the auto's span now
runs to the pinned frame itself (spanEnd = pin.src) and the beat fills
the window exactly: block edge == pin, visually and temporally.

## PiP bubble controls round 2 (Marc, 2026-07-20): shape + drag

Marc: "change the PIP size and location... square to rectangle to circle
... move it around the screen." What existed: corner presets + S/M/L on
the bubble popover (and a separate built-in pip_* config on
screencast-frame that pipeline scenes use). Added for the camera_pip /
booth_pip component path his films use:

- screencast-frame gains data.shape:'circle' ('none' mode): square
  cover-cropped viewport clipped to a circle (frame box fitted 1:1; the
  media branch center-crops so no letterbox wedges inside the ring).
  Studio squares the position box in px when switching (h% = w% * 16/9
  on the 16:9 canvas).
- Bubble popover: Rect / Round / Circle buttons (corner_radius 0 / 18 /
  shape:circle) via the component PATCH route.
- The bubble is now DIRECTLY draggable in the preview: grabbing it moves
  the bubble (the zoom marquee still owns drags that start anywhere
  else); release PATCHes position -- no preview reload needed.

## Chapters become first-class edits (Marc, 2026-07-20)

Design settled through debate: a chapter card is "an overlay that says
chapter on it" -- an EFFECT, not a ruler marker (Marc: "the time scrubber
should be sacred... your main navigational UI construct"; nothing lives
on the ruler, ever). Data stays where the renderer reads it, the callout
pattern: narration-track's data.chapters [{title, at, dur?}].

- Effects lane renders ⚑ blocks (white/indigo) from data.chapters; click
  → popover: title / at / shows-for / Delete → component PATCH.
- Add: click the actual screen → revise popover gains "⚑ Add chapter
  here…" (drops one at the playhead); clicking the on-screen chapter
  card itself offers "⚑ Edit this chapter…".
- chapters_edited flag: the sentence spine only DRAFTS the chapter list;
  once Studio has written it, re-attaching narration keeps the user's
  list verbatim (auto never overwrites edits).
- narration-track honors per-chapter dur (card hold, default 2.2s).

Auto policy unchanged for now: the spine still drafts chapters on first
assembly. If living with editable chapters still annoys, downgrading the
draft to a suggestion is a one-line policy change on this same UI.

## Booth draft 500 + deploy resilience (Marc, 2026-07-20)

Marc clicked booth's Draft Script and got a 500: "Anthropic returned
empty response". Root cause was NOT the film analysis (runs clean on his
project) but the LLM call budget: newer models think by default and the
thinking spends from max_tokens, so the drafter's 1500 cap was consumed
before any JSON text was emitted.

- booth-script maxTokens 1500 -> 6000 (with a comment naming the trap).
- llm client's empty-response error now reports stop_reason + returned
  block types and hints "raise maxTokens" when stop_reason=max_tokens.
- Live-verified on proj_c55cfce5: draft returns a timed cue list; the
  timelapse span correctly gets a single bridging line.

Same PR fixes the deploy wedge that took the droplet down twice:

- /api/deploy's detached child was still the app's process-tree child,
  and pm2 kills by walking ppids -- a reload mid-deploy SIGINT-killed
  `npm ci`, leaving a half-built dist crash-looping. The deploy is now
  double-forked (setsid + nohup) so it re-parents to init. Proven live:
  the first post-merge auto-deploy (old code) died at its own pm2
  reload; the second (new code) ran through reload to completion.
- New health watchdog, installed idempotently by deploy.sh: pm2
  max_memory_restart 1200M + an every-minute /etc/cron.d probe of
  /health. Escalation: 3 straight misses -> pm2 restart; 2 restarts
  without recovery -> full `deploy.sh master` under flock (the only
  cure for a corrupted dist). Any healthy probe resets the ladder.
  Log: /var/log/mp-watchdog.log.

## Revise-an-element works on speaker films (Marc, 2026-07-20)

Marc highlighted the PiP bubble, typed "can you make this even smaller?",
and got "Error: API error 400". Root cause: reviseScene only knew two
editing primitives -- patch a CODEGEN component's source, or edit an
st- TEMPLATE's slots. Speaker films are neither: pure library-component
compositions (screencast-frame, narration-track, gradient-background),
so EVERY element revise on a speaker film 400'd with "no codegen
component to revise". (The Studio also swallowed the body and showed
only the status code.)

- New third primitive: library-component DATA revise. A click that
  resolves to a library component maps the instruction onto that
  component's schema-constrained data (same LLM contract as template
  slots, incl. the _note escape hatch), MERGES new over old (a dropped
  key must never delete video_url -- that key IS the film), saves, and
  re-assembles the preview.
- Routing is now an exported pure function (resolveReviseTarget):
  element hit on a library comp -> component-data; codegen comp ->
  source patch (unchanged); st- -> slot revise (unchanged); else an
  instructive error naming the scene's components.
- Studio sends the resolved compId with the element payload, and api()
  now surfaces the server's error body instead of "API error N".
- Regression suite: test/scene-revise.test.ts -- routing matrix, LLM
  guardrails (schema echoes, garbage JSON, dropped keys), the on-disk
  component-data path with a mocked LLM, and source guards on the
  Studio template literal (compId in payload, data-cid reading, error
  body surfacing).

## Multi-tenancy phase 1: enforcement (Marc, 2026-07-20)

Analysis for the multi-tenant push found the system was multi-tenant in
storage only: authMiddleware resolved WHO you are, then every API route
took the tenant from the URL and every MCP tool from a plain tenant_id
param -- nothing compared them. Any logged-in user could read/write any
tenant. (Also: Jacob's OAuth tenant HAD been created correctly --
jacob-getquotient-ai in _system/tenants.json; it looked missing because
tenant DIRECTORIES are created lazily on first write, so `ls` of the
data dir misses login-only tenants.)

- Single choke point in index.ts after authMiddleware: every
  tenant-scoped /api route (tenant = first segment; revise/undo nested)
  403s unless the token's tenant matches. "*" is the new ADMIN scope
  (AUTH_TOKENS entry like "opstok:*") for cross-tenant operator tooling.
  ADDING A ROUTE: register it in the alternation (or, if tenant-less,
  in the test's allowlist) -- test/tenant-enforcement.test.ts scans the
  source and fails on unregistered /api routes.
- MCP tools now act on the SESSION's tenant: /mcp stamps req.auth, the
  SDK surfaces it as extra.authInfo, and a tenant-enforcing tool()
  wrapper overrides params.tenant_id with it (param still honored for
  admin/stdio-dev sessions, where it is required). tenant_id is now
  optional in every tool schema -- authenticated users stop passing it.
- Job routes (no tenant in URL): list is forced to the caller's tenant;
  single-job GET and wait answer 404 for a foreign tenant's job (job
  existence itself is cross-tenant information).
- Closed while auditing: /assets/_system/* served UNAUTHENTICATED --
  including _system/tenants.json (user emails/names) and deploy.log;
  now only _system/cache/ (music bed cache) is served. Tenant registry
  path now follows config.dataDir instead of a hardcoded
  /data/media-producer.
- Deploy note: static tokens in AUTH_TOKENS now really scope to their
  mapped tenant (DEPLOY.md documents preview123 -> marc-getquotient-ai).

Phase 2 (next): "Sign in with Google" in the recorder extension via the
server's existing OAuth PKCE endpoints -- zero fields in the popup, the
session's tenant does the rest.

## Multi-tenancy phase 2: extension "Sign in with Google" (Marc, 2026-07-20)

The bar, verbatim: "in the extension there will be nothing the user has
to enter besides logging in. I don't want to even show the tenant id or
url of the droplet or anything."

- Popup is now zero-field: signed-out shows one "Sign in with Google"
  button; signed-in shows an avatar/name/email card with Sign out. The
  record button is gated on auth (and upload terminal states cannot
  re-enable a signed-out popup).
- The extension registers itself as an OAuth client of the server's
  EXISTING surface (RFC 7591 /register, /authorize backed by Google,
  /token with PKCE + rotating refresh) -- no new server code. Flow:
  chrome.identity.launchWebAuthFlow -> code+state to the pinned
  chromiumapp.org redirect -> /token exchange -> /auth/me for
  email/tenant.
- After sign-in the account is mirrored into the SAME sync settings the
  recording pipeline has always read ({server, tenant, token}), so
  capture/upload/generate paths are untouched. The 24h JWT silently
  refreshes before auth-status renders and before every take starts.
- Server URL is baked into the build (users never see it). Manual-token
  installs are grandfathered as a "(configured token)" signed-in state.
- Manifest 0.9.0 (+"identity" permission); zip rebuilt (served at
  /extension.zip). Regression: test/extension-auth.test.ts guards the
  zero-field contract, PKCE/state/refresh wiring, and settings mirror.
- Same-account-everywhere now holds: MCP login and extension login are
  the same Google identity -> same tenant (enforcement from phase 1).

## Tenants visible from first login + admin listing (Marc, 2026-07-20)

- First OAuth login now eagerly scaffolds the tenant on disk
  (projects/, brand-kit/assets/, components/) -- lazily-created dirs
  made login-only tenants invisible to `ls`, which is exactly how
  Jacob's (correctly created) tenant read as missing. Naming stays
  slugified full email: marc@getquotient.ai -> marc-getquotient-ai,
  jacob@getquotient.ai -> jacob-getquotient-ai.
- GET /api/tenants (admin "*" scope or deploy token ONLY): registry
  entries merged with on-disk state -- tenant_id, email, name,
  created/last-login, on_disk, project count. Replaces the ls
  heuristic.
- Extension: removed the grandfathered manual-token path (Marc: only
  him + Jacob use this; no backwards compatibility wanted). Sign-in is
  now the only way in.

## Studio: session login, tenant field gone (Marc, 2026-07-20)

"If I am logged in as the right user shouldn't I be able to just use
studio without passing in tenant and token every time... I don't even
want to see that field at the top of studio anymore."

- Google login now sets an HttpOnly SameSite=Lax session cookie
  (mp_session, 30 days) and redirects back into Studio; extractToken
  accepts it alongside Bearer/?token=, so the whole API works
  cookie-authenticated. /auth/logout clears it (Sign out link in the
  header chip). return_to is constrained to on-site paths.
- A BARE /studio now just works: boot asks /auth/me (cookie), resolves
  the session's tenant, loads its projects; signed out -> bounce
  through Google and straight back. Share links with ?tenant=&token=
  still work and win when present.
- The Tenant field and Load button are GONE from the Studio header --
  replaced by the project picker plus a signed-in chip (avatar, email,
  sign out). Tenant is never typed anywhere anymore: MCP, extension,
  and Studio all derive it from the login, with phase-1 enforcement
  underneath.

## Extension badge: the take's status at a glance (Marc, 2026-07-21)

Marc: "the extension has a little 'rec' on the icon... what else can you
add to that little icon?" The badge is now a full state machine:

- Armed: amber "•" (click the page to start).
- Recording: a TICKING elapsed clock (M:SS red; >=10min "12m"). The
  offscreen document is the 1s metronome -- it is alive exactly while a
  take is, and its ticks also keep the MV3 worker from idling out.
- Paused: "⏸". Chapter mark (⌘⇧N): flashes "⚑" 1.2s so the keystroke
  visibly landed, then the clock resumes.
- Uploading: live percentage (blue). Assembling: "⋯" (indigo).
  Ready: "✓" (green). Failed: "!" (red). Opening the popup
  acknowledges terminal states and clears the badge.
- The tooltip always carries the long-form state (hover the icon).
- Extension 0.9.1; zip rebuilt; source guards added to
  test/extension-auth.test.ts.

## Screen-owned film clock (Marc, 2026-07-21)

Live report: a screen-only recording (no speaker) stayed 3:25 after Marc
cut it down to ~1:45 -- the scene kept its stale recorded duration and
the tail rendered as a long dead hatch. "Shouldn't the whole video get
shorter?" Yes:

- New concept: screenOwnsClock(project) -- true when nothing
  audio-anchored exists (no speaker clips, no voiceover; music alone
  doesn't anchor). In that world the footage IS the film clock.
- contractSceneToEdl: after every media-edit op, legacy segments save,
  and timelapse apply/remove, a screen-owned scene's duration_seconds
  becomes the EDL's natural output length (kept footage at its rates;
  clearing all edits restores the source duration). Speaker films NEVER
  move -- audio must not shift when footage is edited.
- Studio applies the contracted duration from the op response
  (scene.duration_seconds + totalDuration) before restarting the
  preview, so the ruler, hatch, and total time agree immediately.
- Regression: media-edl.test.ts covers the ownership predicate, the
  contraction math (cuts, rates, restore, speaker-film immunity), and
  that a plain cut solves to kept-footage length with no pad/hold.
  Route-level verified locally: add_cut 60..120 on a 205s scene ->
  duration 145; clear -> 205.

## Camera parity: pan + rotate join zoom in Studio (Marc, 2026-07-21)

Marc: "bring panning and rotate up to parity with zoom and callout" --
we're not only making product walkthroughs; tempo-cut films live on
camera language. The ENGINE always supported zoom/pan/rotate/reset (the
generation pipeline places them); only hand-authoring was zoom-only.

- Revise popover on any element now offers "→ Pan here" and "↻ Rotate"
  next to the zooms. Pan glides the focal point to the element keeping
  the current zoom; the first move in a scene carries its own 1.4x
  (runtime change: pan/rotate honor an explicit m.scale -- a 1x pan is
  invisible). Rotate tilts 8 degrees by default.
- The effects-lane block popover gains an angle field (rotate, +/-45)
  and shows scale for every non-box move; blocks already rendered with
  ↔ / ↻ glyphs.
- One camera runtime (cameraMovesScript) serves preview AND render, so
  no twin drift.

## 3D aside: frame tilts away, words type in, camera returns (Marc, 2026-07-21)

Marc: "take the entire browser frame, rotate it in three dimensions off
to the side, making room on the left where I could type in some words...
then have the thing pan back and fill up the entire screen."

- New camera move type "aside" (types.ts + cameraMovesScript): the
  frame's own component wrapper tilts in real perspective (rotationY,
  transformPerspective 1600, slight scale-down, slide toward the far
  side); brand-styled words TYPE ON character-by-character in the
  cleared third (word-grouped so lines never break mid-word); the words
  exit and the frame glides back to full screen. Captions, bubble and
  backdrop stay level -- asides never join the 2D rig groups.
- Studio: "◧ Aside + words" button in the revise popover (video
  selected) places one at the playhead; its ◧ effects-lane block edits
  words, side (left/right), timing, hold, scale, return.
- Verified headless: matrix3d mid-move (real z-rotation), 27 chars
  typed on, words gone before the return, frame back to visual
  identity after. One camera runtime serves preview and render.

## Composable primitives: 3D rotate + text, aside retired (Marc, 2026-07-21)

Marc, on reviewing the aside: "I would rather see if I can just simply
make rotate more robust and then use the existing tools to add the
text in." Right call -- the aside was a macro pretending to be a
primitive. Now:

- ROTATE is fully 3D: axis knob on the block (z = flat spin, y = 3D
  book-page turn, x = 3D tilt), plus a signed shift (canvas %) that
  clears space beside/above the tilted frame, plus scale. Non-z axes
  get perspective automatically; return/reset flatten rotationX/Y too.
- TEXT is a primitive: "T Add text here" in the revise popover drops a
  real kinetic-text component (type-on entrance, brand-styled) at the
  playhead where you clicked, with its own start time. Because it is a
  component, the existing tools take over: click it to revise ("make
  it bigger", "change the words") or Remove (new button when a
  kinetic-text is selected). New routes: POST/DELETE
  /api/projects/:t/:p/scenes/:sid/components (choke-point guarded).
- Marc's scene is now a recipe, not a feature: rotate(y, -26deg,
  shift 18%) + text at the playhead + return.
- The ◧ Aside button is gone; its runtime + block editor stay so any
  placed blocks keep working. Headless-verified: the 3D rotate
  produces the identical mid-move matrix3d the aside did.

## 3D rotate gets assertive; aside fully removed (Marc, 2026-07-21)

Marc on the first 3D rotate test: "the rotation is not really getting
out of the way -- I would have expected a greater tilt, greater slide.
Also, did you leave the aside effect in there?"

- The aside is now fully gone: type, runtime, block-editor fields,
  glyph. (No projects carried aside moves; verified before removal.)
- 3D rotate defaults are ASSERTIVE: on axis y/x, the neutral values
  (angle 0, shift 0, scale 1) read as "untouched" and upgrade to a
  real turn (-26deg), a real slide (18% away from the receding edge)
  and a step back (0.86). Any deliberately set value is honored. The
  block editor mirrors this: switching axis to y/x autofills the
  preset into still-default fields so what you see saved is what
  plays. Marc's existing y-axis blocks upgrade automatically.

## Pan is never a no-op (Marc, 2026-07-21)

Marc: "I hit pan and nothing happens." Root cause: pan was defined as
"move the focal point at the CURRENT zoom" -- and at 1x (the camera
returns to wide after most moves) a pan is mathematically nothing: the
whole frame is visible and the cover-clamp pins motion to zero. The
add-a-scale heuristic only fired when the scene had no earlier moves,
so any scene with existing camera work authored invisible pans.

- Authored pans always carry their own zoom (1.4x, editable on the ↔
  block) and the runtime guarantees the floor for any pan without one:
  glide at the current zoom when pushed in, drift in at 1.4x when
  wide. A pan now ALWAYS moves.
- Chaining pans glides the camera point-to-point while zoomed --
  Marc's "pan over to that box" model without a new gesture. A
  draw-a-box pan target (a la Zoom inside) remains an option if
  clicking elements isn't precise enough in practice.

## Pan is a peer effect + drag gesture + parallel lane bars (Marc, 2026-07-21)

Marc's design, refined over two rounds: (1) pan's gesture is DRAGGING
the picture to a new spot -- a box is zoom's metaphor, pan is
movement; (2) pan and zoom are SEPARATE effects, unaware of each
other, that may run at the same time (a pan riding a zoom's hold);
(3) when two effects overlap in time, the effects-lane bars split the
height and run in parallel -- peers should look like peers.

- Runtime (cameraMovesScript): a pan resolves at its tween's FIRST
  RENDER, not at build time. It adopts whatever scale the camera
  holds at that moment (a holding zoom keeps its zoom; a wide camera
  gets the 1.4x floor so motion is never invisible) and its return
  restores the PRE-PAN framing -- never yanking a still-holding zoom
  back to wide. The zoom's own return still carries the camera home
  from wherever the pan left it (GSAP return tweens read live state).
  Headless-verified: pan inside a 2.5x hold glides at 2.5x to the
  focal, returns to the zoom framing, zoom return lands identity;
  bare pan floors at 1.4x with the cover-clamp.
- Studio gesture: the ↔ Pan button (element AND scene popovers) ARMS
  grab-drag mode -- drag the preview footage where the camera should
  look (maps convention: the picture follows the cursor), release
  drops the pan block at the playhead. Live feedback rides the real
  camera rig (scene root stands in when no rig exists yet); a wide
  camera snaps to 1.4x on grab so the drag previews the truth. Esc
  cancels and restores. Saved drag-pans carry NO scale -- the block
  editor shows scale as "auto" (blank = adopt at fire time).
- Effects lane: blocks are collected then laid out; transitively
  overlapping blocks cluster, get greedy row assignment, and each
  concurrent block renders at 1/n of the 26px bed (.fx-thin) --
  parallel effects read as parallel bars. Generalizes past two but
  two is the practical case.
- Tests: test/camera-pan.test.ts pins the fire-time contract, the
  no-scale drag-pan, the dual popover entry, the lane split, and
  syntax-parses the generated Studio JS (the template-literal trap).

## Pan v3: pure translation + pan-inside (Marc, 2026-07-21)

Marc: "when I pan, it seems to also be zooming... I don't think we
should be doing [the 1.4x]" and: should pan get an inside variant to
match zoom-inside? Yes to both.

- Pan NEVER zooms. The 1.4x floor is deleted everywhere -- it was a
  leftover from the click era, when invisible pans were a FEEDBACK
  problem patched with forced zoom. The runtime tweens x/y only (a
  scale on the move is ignored), the drag saves no scale, and the
  block editor has no scale field for pans (and strips scale from
  legacy pan blocks on save).
- A wide (1x) camera has nowhere to pan: the cover-clamp pins the
  motion to zero and that no-op is the HONEST answer. Studio says so
  the moment you grab at wide ("add a zoom, then drag during its
  hold") instead of faking motion.
- ⊕ Pan inside…: zoom-inside's sibling, shown when the selection is
  (or contains) a video. Same grab-drag, aimed at the footage inside
  the frame -- travel across a magnified recording without moving the
  browser frame. Requires an inside-zoom first (the grab says so);
  the saved move carries the same video[src*=...] target zoom-inside
  uses, feedback rides the content rig, and the frame's crop masks
  the travel (clamped to the footage's own range).
- Scene-pan feedback now targets the SCENE rig specifically
  (:not(--content)) so an in-video rig can't stand in for the camera.
- Probe re-verified: pan inside a 2.5x hold still glides at 2.5x and
  returns to the zoom framing; a bare pan on a wide camera measures
  identity throughout (deliberate no-op).

## Pan inside falls back to the scene zoom (Marc, 2026-07-21)

Marc, zoomed on the composer via a SCENE zoom, clicked Pan inside and
was told "nothing to pan inside yet" -- technically correct (the
footage inside the frame wasn't magnified; only Zoom inside... does
that), humanly wrong (he was looking at a zoomed picture). "Pan what
I see" wins: when Pan inside finds no magnified footage but the scene
camera IS zoomed, the grab falls back to a scene pan with a status
note explaining the switch. The refusal now only fires when nothing
is zoomed at all (and mentions scrubbing into the zoom's hold as the
other likely miss).

## Pan reads the lane, not just the pixels (Marc, 2026-07-21)

Marc, with a genuine Zoom inside... block AT the playhead, clicked
Pan inside and was told nothing was magnified. Root cause: the grab
checked the DOM's current instant, and at a zoom block's own start
the rig hasn't eased in yet -- measured wide, refused, and my status
message then misdiagnosed his zoom as scene-level (it was targeted;
verified in proj_c55cfce5's data). The author's intent lives in the
LANE, so the grab now resolves in priority order:
 1. a zoom whose window (ease ramp included, plus a 0.75s pre-window)
    covers the playhead -> RIDE IT: preview jumps to its settled
    framing, the drag happens in the frame the pan will play in, and
    the saved pan's at is nudged to just after the zoom settles so
    the two run parallel (targeted zoom -> inside pan on its target;
    scene zoom -> scene pan);
 2. the rig the button asked for, magnified now;
 3. the other rig, magnified now ("pan what I see", with a note);
 4. a settled zoom window from the data (DOM read misfired);
 5. honest refusal, now mentioning "scrub onto a zoom block".
Also: readXf reads scale/x/y through the iframe's gsap.getProperty
(with matrix AND matrix3d parsing as fallback) -- computed-style
regex parsing missed the matrix3d serialization transforms take
during playback.
## Scripted surfaces: performances survive storyboard → codegen (Marc, 2026-07-22)

Regression test (regenerate the Claude-connector tempo cut from one prompt,
proj_1031fb41) vs the hand-built original (proj_0890a34e): the new film's
mocks arrived FROZEN — static end-state data (progress 3/3, tool calls
already green), no typing, no firing, and the two Quotient scenes hand-rolled
+ failed gates at -46. Root causes, all structural:

- The storyboard's `components` was a STRING array — the prompt said "put the
  full interaction sequence in data.script" but the schema had nowhere to put
  it outside `scene_template.data`, and the sanitizer flattened any object to
  its type string.
- `buildCodegenSpec`'s Component Schemas section listed data fields but never
  `script_actions` — codegen literally never saw that a surface could perform.

Fixed (fix 1+2 of 3; deterministic critique gate deferred):
- `components` entries are now string | {type, data} end to end (DraftScene,
  StoryboardScene, sanitizer keeps authored data, template-assign skips
  scenes carrying it, pipeline helpers normalized). Storyboard prompt +
  tempo-cut contract: performable mocks MUST be staged as objects with a
  timed data.script (static_surface = blocking).
- Codegen spec now carries a "Storyboard-Authored Component Data (embed
  VERBATIM)" section + 🎬 PERFORMABLE schema blocks with the full action
  vocabulary; system prompt: performable surfaces arrive MID-PERFORMANCE.
- Scene-generator enforcement extended: an authored script that doesn't
  survive into the scene HTML triggers the corrective retry (same mechanism
  as the zero-<component>-tags check).
- test/scripted-surfaces.test.ts covers the pass-through.

## Authored compositions skip codegen (Marc, 2026-07-23)

v3 rerun postmortem: with scripts flowing (see previous entry), the mock
scenes STILL shipped broken -- codegen's only remaining job was layout and
it sized a cowork mock 2545px wide inside a 1719px clipping card (content
painted off both edges, rail clipped to "Outpu"/"Cont", 3 revision rounds
burned re-inventing the framing). Marc: hand-built films work because hands
write structured component scenes, not HTML.

- New deterministic path in scene-generator: when every non-backdrop
  component hint is an authored object (data + scripts) the scene is
  instantiated directly -- components with the standard inset framings
  (quotient trio recipe: shell 1.2%/2% 97.6%x96% + center 61.5% + chat
  30.5% with show_panel:false; single window 8%/6.5% 84%x87%), webgl
  backdrop world, ids = types so authored camera anchors resolve, marked
  scene.authored_composition.
- Critique loop + editorial fix pass treat authored compositions like
  template scenes (boot gate only; regen would rebuild the same scene).
- Instant instead of minutes per mock scene; immune to codegen drops.

## Studio structure: badges + inspector + scene focus mode (Marc, 2026-07-23)

Marc: should Studio expose what scenes are made of? Yes -- the data IS the
film now. SPEC-studio-structure.md; rule: structure on the side, time on
the bottom, film-wide lanes only for film-wide things.

- Scene chips: provenance glyph (▦ template / ⬒ composition / ✦ custom)
  -- tells the user how the scene edits before they touch it.
- Inspector drawer (header ⬒ Inspect): scene cast as a tree + the
  resurrected typed prop editor (it was fully built and disabled --
  els.propEditor just had no DOM home). script arrays render as ordered
  at+action+text rows. Saves ride the existing component PATCH.
- Scene focus mode (dblclick a chip): timeline becomes the scene's own
  clock -- row per component, bars enter.at..exit.at with draggable
  edges, script diamonds draggable, beat gridlines with snap. Custom
  scenes render one opaque bar. Every drag is an ordinary PATCH, so
  Studio and MCP edits stay one system.
- animationSchema accepts `at` (assembler honored it since the motion
  architecture; the zod schema silently stripped it).
- Live-verified on proj_fa58e846: 8▦+5⬒ badges, inspector tree +
  7 script rows on the cowork scene, focus lane with 7 diamonds and
  3 beat gridlines on the 13.5s scene clock.

## Authored-layout intelligence + film continuity pass (Marc, 2026-07-28)

Marc on the e2e world film: "generally looks kinda like crap... things
are not lined up correctly... looks like a bunch of separate scenes."
Root causes: the authored-layout fallback stacked every recipe-less
component into the SAME 84% inset (scene 6: stat-card + kinetic-text
center-collided), and nothing enforced cross-cut continuity (cursor cast
in 7/8 scenes with broken handoffs). "Implement them both."

- authoredLayout is now per-INSTANCE and role-aware (scene-generator.ts):
  captions (kinetic-text/annotation/typewriter/caption-*) and heroes
  (stat-card/number-counter-row/headline-carousel/hero-reveal/quote-block)
  never become windows. One surface + copy -> window docks left 58%, copy
  stacks in a real right column; recipes/pairs + copy -> lower-third band;
  no surfaces -> heroes center stage, captions lower third; 3+ recipe-less
  surfaces -> even row, never a stack. ghost-type full-stage z4 (behind
  windows), floating-pills full-stage z38, storyboard-authored backdrops
  DROPPED in world films (one world, one backdrop). Same-type instances
  get unique ids (type, type_2...) and distinct frames. All prior recipes
  (trio/pair/84% inset/accent corners/cursor overlay) pinned unchanged.
- New deterministic continuity pass (src/llm/continuity.ts,
  enforceFilmContinuity) runs in pipeline.ts the moment the scene list
  exists: (1) MATCH-CUT PINNING -- consecutive authored scenes sharing a
  surface type get the later instance pinned to the earlier frame +
  data.match_cut stamped, skipped when the inherited frame would bury a
  sibling column; (2) THE ONE HAND -- cursor-performer capped to the
  first consecutive chain (max 4 scenes), the rest removed, handoffs
  repaired so scene N's first path point = scene N-1's last.
- test/continuity.test.ts (12 tests) pins all of it.
- Post-ship addendum (same day): WORLD INK CLAMP -- the verification
  film exposed storyboards authoring dark-era caption ink (#f5f6fa) on
  the light world (invisible headline). Authored comps skip codegen
  contrast gates, so buildAuthoredCompositionScene now deterministically
  clamps caption/hero ink that matches the world's lightness (or is
  absent on a light world) to the world's ink (brand text / #f5f6fa).

## Off-canvas + text-collision gates; deterministic payoff/close (Marc, 2026-07-28)

Marc on the verified film: scenes 6-7 (the codegen tail) had "some overlap
and some misplacement... the start free trial thing sort of under the
bottom of the canvas." The deterministic path is now the quality path; two
fixes shrink codegen's blast radius:

- Layout probe (capture.ts) now reports offCanvasContent (buttons/media/
  panels/text hanging >=25% past a canvas edge, or buttons/media parked
  fully outside but near -- the CTA-below-the-fold class was invisible to
  every gate because onCanvas() skipped such elements before any check)
  and textCollisions (two text elements overlapping >=40% where neither
  contains the other -- sibling copy on sibling copy). measureLayout
  aggregates both with >=2-probe persistence (entrance/exit transients
  don't count) and emits blocking off_canvas_content / text_collision
  defects; pipeline maps them into the critique loop.
- Tempo-cut storyboard contract: THE PAYOFF BEAT is deterministic
  (stat-card / number-counter-row object -- the layout engine now gives
  heroes center stage), THE CLOSE is a template (st-logo-close), and
  OBJECTS, NOT STRINGS (one plain-string hint silently dropped a whole
  scene to the codegen path this grammar forbids).
- test/layout-gates.test.ts: 4 live-browser gate tests + 2 source guards.

## Editorial grammar + HyperFrames block parity (Marc, 2026-07-28)

Marc on the HyperFrames catalog film (miguel07code's X post): our tempo-cuts
lack that polish; the reference tells its story in huge rolling serif type
alternating with motion-graphic evidence. "Yes build it" + port the missing
blocks. Frame-by-frame analysis showed the polish is typography + grammar,
not block count (our caption family is already 1:1 with theirs).

- NEW FILM GRAMMAR "editorial": typography-first manifesto dialect --
  st-statement beats (huge display-serif thought, ONE *starred* word in
  gradient italic, cream/near-black canvas) ALTERNATING with full-bleed
  evidence beats. Registered end-to-end: creative-director FilmGrammar +
  prompt, storyboard contract (THE ALTERNATION / TEMPERATURE IS RHYTHM /
  ONE EMPHASIS PER STATEMENT / EVIDENCE PERFORMS / KICKERS AS CHAPTERS),
  server zod enum, pipeline policy (component-first creativity clamp 0.15,
  music bed default ON -> bar quantization via the shared music-first prep).
- st-statement scene template: Instrument Serif (Google font, system-serif
  fallback), *emphasis* -> gradient-italic span, data.lines rolling
  sequences (each thought rises from a line mask, holds, rolls up and out),
  themes cream (default, 'light' aliases) / dark (the chapter flip), no
  webgl backdrop ever injected (it paints its own canvas).
- SHADER TRANSITIONS: engine already had 9 gl-transitions + ~20 GSAP types
  (Marc was right to be surprised) -- they just weren't in the scene
  contract. Added 6 new GLSL shaders for HyperFrames parity
  (shader-flash-white, shader-light-leak, shader-gravitational-lens,
  shader-thermal, shader-domain-warp, shader-ridged-burn) and exposed the
  FULL shader family + whip-pan/cinematic-zoom/push in the SceneTransition
  union + storyboard vocabulary.
- NEW BLOCKS (agent-built, conventions-checked): lower-third (8 broadcast
  presets: clean-bar, accent-underline, bold-block, color-block, dark-card,
  kicker-name, mask-reveal, soft-pill), terminal-run theme presets (8
  macOS-Terminal-inspired: pro, ocean, red-sands, homebrew, novel,
  silver-aerogel, grass, clear-dark via CSS-var retune), map-route
  (stylized dot-matrix world/US map with bezier route arcs + pulsing
  markers), device-showcase (CSS-3D iPhone/MacBook/duo glamour shells with
  screenshot slots + float).
- Tests: editorial.test.ts (9), hyperframes-blocks.test.ts (4),
  hyperframes-blocks2.test.ts (6). Full suite 568 passed (same 4
  pre-existing env failures). st-statement proof frames captured
  headlessly: cream + gradient emphasis + dark variant all correct.

## Shot-per-shot recreation round 2: fidelity fixes (Marc, 2026-07-28)

Marc: "I don't think what we built looks like the reference video shot per
shot at all." He was right -- the first pass sampled 12 stills of a
~28-shot sub-second montage and called it shot-per-shot. Round 2 rebuilt
against the definitive 3fps shot list (28 shots incl. X-post card, phone
trio, 52-counter pair, Spotify card, npx line, 01-04 step sequence,
build-up checklist, 5 category cards, github URL) and forced out real
product fixes:

- MICRO-SHOT ENTRANCE COMPRESSION (scene-assembler): component entrances
  are authored for 4-8s scenes; sub-1.4s cuts sampled EMPTY. Scenes
  <=1.4s now play each component timeline at 2.2/duration speed.
  + scene-cache CACHE_VERSION bump (assembler changes now bust the cache;
  a stale 273ms "re-render" proved they didn't).
- glass-shard-wall (threed): three.js beveled glass mosaic with teal
  text ghosting through -- the reference's one build-from-scratch visual.
- vignette-spot (effects): radial ellipse wash (category-card backdrop).
- code-block style:"bare" (+font_size/color): naked mono lines on the
  scene canvas -- terminal-line beats and checklists were invisible
  dark-on-dark inside the window chrome.
- kinetic-text font_size: hero numerals ("52" at 16vw) vs the 60px
  caption default.
- flowchart FIT TO THE SHOT: the 5s draw choreography now scales to
  complete by ~55% of the scene -- micro-shots show the whole tree.

## Recreation closed: 28-for-28 + settled entrances (Marc, 2026-07-28)

The HyperFrames catalog recreation (proj_3acdc1c8) reached visual-twin
state and Marc closed the arc. Final rounds (PRs #535-#539):

- Typography/scale controls: kinetic-text font/letter_spacing/font_weight/
  accent_color/align; st-manifesto data.uniform (no small-word shrink);
  x-post-card + spotify data.scale. GOTCHA FOUND: an inline CSS transform
  scale was silently overwritten by the first GSAP tween touching scale --
  display scale must be folded into the tween values themselves.
- spotify-now-playing layout:"card" (portrait hero: big square art +
  note glyph + Spotify badge); x-post-card count-ups parse K/M suffixes
  ("2.3K" ticked to 2 before); flowchart per-node color chips (sticky-note
  style, auto text contrast) + edge_color; device-showcase screen presets
  (app-hero/app-stats/app-chart) + data.rotate for fanned trios;
  glass-shard-wall cool silver-blue palette + text_front.
- PACING: Marc "seems much faster than the original" -- two real causes:
  15fps preview choppiness (production 30fps fixed most of it) and four
  scene durations diverging from the reference cut rhythm (matched; film
  now 24.2s vs ref 24.1s, cut-for-cut).
- SETTLED ENTRANCES (scene.entrance:"settled", PR #538): assembler plays
  each component timeline's [2.2s, 2.2s+dur] window via tweenFromTo --
  hard cuts land on STANDING content (entrances/count-ups resolved,
  ambient still running). ctx.duration deliberately NOT extended: the
  components' `duration > 2` exit guards keep exits out of the window,
  which also limits the flag to scenes <= 2s. CACHE_VERSION 4. Applied to
  the 25 hold shots; the glass wall drift + checklist build stay animated.
- Operator playbook now carries the four-grammar cheat sheet (product
  demos the product = tempo-cut; words carry the argument = editorial;
  one cinematic world = launch-film; human on camera = speaker-screencast)
  so driving agents ask the right question and pin film_grammar.

Next up (Marc's backlog): Studio scrubber component bars always visible
(design the density problem), narration/script-from-video test+fix pass,
Studio aesthetic polish.

## Auto-fix loop: gate defects become data repairs (2026-07-31)

Component-assembled scenes (speaker films, takeovers, most of tempo-cut,
data-story and social-reel) have no codegen source, so every gate finding
shipped as `quality: {passed:false, attempts:0}` -- an honest measurement
nobody could act on. `src/core/scene-repair.ts` (PRs #584, #585) turns the
findings into deterministic DATA patches, applied inside a
measure -> repair -> re-measure loop in the authored branch of
`pipeline.ts`, bounded by `maxRetries`. The stamp is now honest in both
directions: `passed` can be true, `attempts` counts repair passes, and a
`repairs` log says what was changed.

The table (each family derived from a repair performed BY HAND earlier in
the session, then re-derived from the first live run):
- clipped_text / off_canvas -> font_size x0.8 + container height x1.5
- off_canvas_content -> clamp the box back inside (full-bleed exempt)
- illegible -> repaint `data.color` from the backdrop luminance the gate
  measured: < 0.18 -> #ffffff, else #101014
- dead_entrance -> entrance = "settled"
- dead_frame / empty_moment -> enlarge the primary surface x1.3 (94%/80% caps)

Deliberately NOT patched: intent_mismatch, empty_skeleton, stray_ui
(judgment -- a data patch cannot make a scene mean something different),
and contrast INSIDE a component's own chrome (quotient-social's "Likes"
label at 2.59:1) -- no scene-data color exists there, so claiming a fix
would be a lie. Those stay reports.

FIRST LIVE RUN (proj_0a31e568, social-reel, 7.7 min): scene 5 came back
`attempts:2` with four repairs -- the loop works -- and the report was a
to-do list. `illegible` was 8 of 13 unresolved findings and had NO patch
(added, above; `measureTextContrast` now reports `backdropLuminance`).
Two real bugs: the loop asked `bg` for a border (a backdrop is SUPPOSED
to melt into the page) and grew a `sticker-prop` 36% -> 60% to fill a dead
frame while the subject stayed small. Backdrops and props are now excluded
from both patches. `COLOR_CAPABLE` is a verified list, not a guess --
grep `data.color` in src/components.

### Per-stage wall clock (#39 prerequisite)

`createStageTimer` in `pipeline.ts` times every stage off the single
onProgress callback (injectable clock, only closes on an actual CHANGE of
step) and attaches `stage_timings` to PipelineResult, which the generate
job returns verbatim. 20-minute generates were previously unauditable:
percentages, never durations.

### Open, needs a decision (not a patch)

`assembled-scene-gates` -> st-statement measures 13% content coverage
against the layout gate's 16% floor and takes a `dead_frame` badge. Fails
identically on master, and only surfaces where a real browser exists --
i.e. it is live on the droplet. The editorial grammar's deliberate
negative space and the gate's coverage floor genuinely disagree.


### Round 3: the loop's own two bugs (proj_de47d492)

The second live run fired repairs on 5 of 7 scenes -- and both new
behaviours were wrong.

1. **invisible_surface was a NO-OP.** It set `data.border`/`data.shadow`
   and logged "border + shadow requested". It fired on five scenes, the
   defect survived every time, and the reason is flat: **not one component
   in the library reads `data.border`** (grep it). A patch that writes data
   nothing consumes reports a repair that never happened -- strictly worse
   than the badge it replaced. The patch is DELETED; a ghosting panel's
   fill lives inside the component.
2. **A clipped run got shrunk four times in one pass.** One overflowing
   line reports as several clipped_text defects (the gate samples the
   truncation at different widths) and each patched the SAME component:
   32px -> 16.38px, 15% -> 60% tall, still clipped. Now ONE patch per
   component per pass, then re-measure. And text also reported
   `off_canvas_content` is skipped entirely -- it sat 51% past the LEFT
   edge, which no font size can fix.

THE RULE, recorded at the top of scene-repair.ts: never add a patch
without first verifying the component actually reads the field.
COLOR_CAPABLE exists for exactly this reason.

### The real remaining defect is the component library, not the scenes

Across both runs the surviving findings are overwhelmingly the Quotient
mock components' own chrome: quotient-chat's "Type a message..." at
2.59:1, its checklist rows at 1.32-1.40:1, quotient-campaign's tab labels
("Brief"/"Tasks"/"Deliverables") at 3.5:1, quotient-social's "Likes" at
2.59:1, and `div.qch`/`div.qch-composer` panels at 1.1-4.5% lightness
separation (needs 8%). No scene-data patch can reach any of it. This is
the next real piece of work.

### #39 answered by the first stage_timings

proj_de47d492, 515s total: storyboarding 225.3s (44%), scenes 140.7s
(27%), concept 62.5s, media 49.9s, editorial 36.3s (7%). The editorial
pass -- the thing #39 assumed was worth cutting -- is the SMALLEST LLM
stage. The storyboard builder is the target.

### Round 4: the accent word (proj_0b762363)

Verification 3 confirmed round 3 -- zero border no-ops, the shrink ran ONCE,
and the contrast patch fired for real on a live film:
`kinetic-text: color -> #101014 (backdrop luminance 0.996)`. It also showed
one more gap.

`Every *word*, written.` reports as TWO runs: the base "Every , written."
at 1.01:1 and the accent "word" at 2.53:1. Neither is a substring of the
authored line (the stars, and the accent span being its own text node), so
componentCarriesText matched neither -- and `*starred*` words take the brand
PRIMARY rather than `data.color`, which on a near-white page is its own
defect. Fixed: text matching falls back to word overlap (all needle words
present, at least one >= 4 chars) and strips the star markers, and a repaint
sets `accent_color` too. Legibility over mood is codegen non-negotiable #1.
Substring matching now requires >= 3 characters -- "on"/"to" appear inside
almost any line by coincidence, and repainting a headline off the back of
that would be a guess.

## #43 + #39: the two fixes the auto-fix arc pointed at (2026-08-02)

### Quotient mocks: legible chrome, real elevation, no phantom initials (#43)

The surviving gate findings on every assembled film were the mocks' own
chrome. Three mechanisms, fixed at the source (see the commit for the
numbers): the shared warm grays (#9c9a94/#a3a19a/#8b8983 at 2.3-3.5:1)
darkened to #6b6963/#63615c (4.8-6.0:1, hierarchy preserved); shells and
flagged panels bumped to 1.5px #dedcd6 borders + >= 0.12-alpha shadows (what
the ghost-panel gate credits as a visible edge -- .qsp had NO edge at all);
avatar initials moved into a span that hides when the photo loads (they were
being measured against the photo's pixels at 1:1) with the fallback ink
darkened to #3d5c94 because in a sandboxed render the photo never loads and
the fallback IS the frame. test/quotient-mock-legibility.test.ts boots the
real components on a light page and runs the real gates; the stills confirm
the mocks still read as the Quotient app.

### Storyboard batching (#39, first cut)

The bottleneck was a prompt fossil: "HARD CHUNKING RULE: at most ONE
add_scene call per response" -- 15+ sequential round-trips per film, each
re-reading the whole growing conversation. The rule predated the
truncation-recovery machinery that makes batching safe (discard the turn,
retry smaller, strikes). The prompt now targets 2-4 add_scene calls per
turn; the recovery path still forces one-scene turns after a truncation.
The loop mechanics needed no change (it always processed every tool call in
a response). Expected effect: storyboarding drops from ~15 turns to ~3-5.
Verify against stage_timings on the next live runs before claiming a number.

### Verification 4 (proj_65e702e3): #43 verified, #39 measured, one new class

Same brief, fourth run, on the build with the mock fixes + storyboard
batching.

**#43 verified.** The old defect class is GONE from a live film: zero
muted-chrome contrast findings ("Type a message", tab labels, "Likes"),
zero div.qch/div.qsp ghost panels, zero phantom initials. One straggler
found and fixed: composer's .cmpz-card needed the same shell recipe.

**#39 measured honestly.** storyboarding 188.9s vs 221.4/225.3 baseline --
~15% faster raw, ~25% per-scene (this board drew 8 scenes, baselines 7).
Real, not the hoped-for collapse; the model appears to batch only
partially. Next lever if more is needed: count turns via the trace, and
consider merging concept (72s, also sequential) into the storyboard call.

**New class exposed (task #44): the gates fight the camera.** The campaign
board was staged at x:0 width:100% -- fully on-canvas -- yet reported
"Tasks" 67% past the left edge and buttons entirely off the right. The
cursor-performer's mid-scene ZOOMS scale the stage; the gates probe at
45/70/90% of scene time -- mid-zoom -- and flag content the zoom
legitimately pushed off-frame. The auto-fix loop then burned its budget
shrinking kinetic-text that was never too big (twice per scene, four
scenes, defect survived every pass). Fix belongs in the gates
(camera-neutral probe times, or skip clipped/off-canvas checks when the
stage root carries a scale transform at probe time). Precedent:
cameraIsBackground already skips the empty-canvas gate on speaker scenes.

## #44: camera-aware gates -- a zoom is a shot, not a bug (2026-08-02)

Marc: "we will be zooming in the future or panning so this cant happen."

captureSingleFrame now measures the camera rig's transform AT THE PROBED
INSTANT (after the timeline seek): any .__mp_camera_rig / .__mp_camera_clip /
.mp-camera holding scale outside [0.95, 1.05] or |translate| > 14px marks the
frame cameraActive. Thresholds sit above the ambient Ken Burns (1.03 +
<=10px drift inside its 20px overscan), so only real camera_moves trip it.

On a cameraActive frame the gates skip GEOMETRY findings only -- clipped
text, off-canvas content, edge bleed, text collisions in measureLayout, and
the "clipped" reason in measureTextContrast. Scale-invariant checks still
run: contrast ratios, ghost-panel fill separation, dead-frame coverage.
Detection is live-DOM rather than camera_moves window math on purpose: it
needs no timing model, and it covers every zoom mechanism (camera_moves,
Studio zoom-inside rigs, future pans) identically.

Behavioral test (test/camera-aware-gates.test.ts): a held 1.6x zoom that
pushes half the layout off-frame produces zero geometry findings, while the
SAME content genuinely off-canvas without a camera still flags -- the
control that proves the skip informed the gate rather than neutering it.

### Verification 5 (proj_b8eb5c3b): the series' fastest and cleanest run

379.7s total (series: 463 / 515 / 443 / 485). storyboarding 168.1s (was
221-225 pre-batching, -25%), scenes 95.2s, editorial 21.5s. Unresolved
defects 12 (was 22 on run 4); the camera false-positive class -- titles and
buttons "off-frame" mid-zoom -- is fully gone.

What remains is the long tail, each noted with its cause:
- quotient-chat's placeholder stayed visible UNDER the typed message (100%
  text-on-text collision): the `filled` class rides a gsap .call() that does
  not fire on a deterministic seek. Fixed structurally in CSS:
  `.qch-input-text:not(:empty) ~ .qch-placeholder { display:none }`.
- sticker-prop pill text overflowing its fixed-size pill ("1 AGENT / 12
  POSTS / 5 CHANNELS", ~84px past, then measured white-on-white at 1.18:1
  outside the pill). The container-growth repair cannot fix a fixed-CSS
  pill font; the component needs wrap/auto-shrink. (#36 territory.)
- text_collision comparing kinetic-text's full CONTAINER box against a pill
  placed inside its empty corner -- glyph-level boxes would be the honest
  comparison. Refinement, not a blocker.
- Two inner-chip ghost panels (div.qch-cc live at 1.1% despite the 1.5px
  border locally passing; div.qcp-ev calendar chips) -- inner-chip styling,
  next component polish pass.
- Template/theme text contrast on 2 headlines (2.86-3.17:1) with no
  data.color channel -- template typography, #36.

## #36: hero-number scale + the long tail, closed (2026-08-02)

The last open backlog item, plus everything verification 5 traced to
component interiors:

- **Bar-quantize re-inflation (the original #36 bug)**: LENGTH_DISCIPLINE
  clamps run BEFORE quantizeScenesToBars, and toBars rounded to the NEAREST
  bar -- a 6s-capped social-reel scene on a 3.4s bar re-inflated to 6.8s.
  The quantizer now takes the grammar's sceneCap and snaps DOWN when
  rounding up would breach it: the cut stays on the grid AND the film keeps
  its promised length.
- **Hero-number scale**: number-counter-row's fixed 72px (6.7% of a 1080p
  frame) now yields to data: data.font_size directly, or data.hero (one
  stat ~26vh, rows share proportionally); data.color repaints. The
  data-story contract carries "HERO TYPE IS DATA, NOT HOPE" and the
  component joined COLOR_CAPABLE -- only after it actually read the field.
- **Chromium border rounding (the qch-cc mystery solved)**: Chromium
  computes a 1.5px border as 1px at DPR 1 (measured with a live probe) --
  under the gate's MIN_VISIBLE_BORDER floor AND visually a hairline. Every
  1.5px panel border from the #588 pass is now 2px, .qcp-ev calendar chips
  included. The mock-legibility test now SCRIPTS a content card into
  existence, closing the blind spot that let the empty-shell test pass
  while the live film flagged.
- **sticker-prop fits its own box**: long pill text shrinks to fit (floor
  11px, wrap as last resort) instead of spilling ~84px past the pill and
  reading white-on-white.
- **Transient entrance dimness**: a low-contrast finding measured ONLY
  mid-fade (opacity 0.5-0.85), for text that reaches full opacity and
  PASSES at another probe, is the entrance animation -- dropped in
  measureTextContrast's finalize. Persistently dim text keeps its finding.
  reasoning-stream's receded rows also land at 0.45/0.35 opacity now
  (below the gate's decorative threshold; 0.5 composited dark ink to a
  ~3.2:1 mid-gray on light washes).
- **Glyph-box collisions**: the collision probe unions each element's own
  text-node line rects instead of the container box -- a pill in a
  container's EMPTY corner no longer reads as a 100% collision. Type-on
  words not yet revealed (zero-size rects) are ignored.
- **quotient-chat placeholder** (already merged in #591) completed the set.

### Data-story verification (proj_b75ca862): the caps held; the flag needed a second spelling

33.0s total (cap 42), max scene EXACTLY 7s (cap 7) -- the quantize snap-down
worked on a live film, and the storyboard adopted "hero": true on every
counter. But it wrote the flag INSIDE the stat object, not at data root, so
the scale never applied ("1 AGENT" measured 1% coverage). The component now
accepts both spellings. Two more theme leaks fixed the same way as the
quotient mocks: number-counter-row's fixed slate label (#64748b, 3.43:1 on
every ground) now rides the value's ink at 0.72 presence, and email-compose
-- a HARDCODED-dark card -- was painting var(--mp-color-text) (dark ink on
light brands) on #1a1a22: 1.03:1 on every address line. A fixed-dark mock
pins its own light ink.

Remaining, known, template-side: st- template claim/tagline text has no
data.color channel, so a light-theme template over a dark mesh patch stays
a report (scene_001's claim at 1.09:1). Template typography theming is its
own arc.

## #45: ground-measured ink -- the theme flag loses to the actual page (2026-08-02)

The task was filed as "template typography theming", but the evidence
reshaped it. proj_b75ca862's 1.09:1 claim was NOT an st- template: it was
the ANNOTATION component, which carries no plate of its own -- theme:"dark"
only flips its ink light for use on dark grounds -- authored with
theme:"dark" AND color:"#17171c" on a LIGHT film. The component obeyed the
flag (near-white ink on a near-white mesh) and ignored the color field
entirely, which would have been perfect. (The tagline case that motivated
option (b) turned out to be the transient-fade class, already fixed in the
gate.)

The fix is (b) in spirit, without pixel reads: the scene page's background
IS the brand ground and it is measurable. atmosphere.js gains
mpGroundLum() (page luminance; null on transparent speaker pages),
mpParseColor(), mpInkContrast(). Annotation now derives dark/light from the
MEASURED ground (WCAG midpoint 0.18, matching the ink-repair loop); the
authored theme flag only decides when the page is transparent. An authored
data.color is honored when it clears 4.5:1 on the measured ground and
ignored when it cannot be read.

Behavioral proof (test/ground-ink.test.ts, real assembler + real gate): the
exact authored data from proj_b75ca862 now measures clean on a white page;
the mirrored case (dark ink authored on a dark film) measures clean too;
a passing authored ink is honored. The helpers are global -- any ink-only
component can adopt the same two lines.

## CI: the suite goes green and a robot finally watches it (2026-08-02)

"Is there any testing?" exposed the structural gap: 82 test files and no CI
-- each round ran only the suites neighboring its change, which is exactly
how three playbook assertions stayed broken through eight merges (#595).

Now: .github/workflows/ci.yml runs typecheck + build + the FULL vitest
suite (Chromium + ffmpeg installed) on every PR and on master. Three repairs
made the suite honestly green rather than green-by-exclusion:
- MP_WORKER_DIR: render.ts and capture.ts fork their workers from
  import.meta.url's directory, which under vitest is src/ (no .js). The env
  var points TS runners at dist/core; CI builds first and sets it. This
  un-broke render.test.ts and showcase.test.ts EVERYWHERE, not just CI.
- integration.test.ts is a main()-style script, never a vitest suite --
  excluded in vitest.config.ts (run it directly with tsx).
- The two genuinely-failing tests are marked it.fails WITH their stories
  (codegen-e2e's pure-custom __componentTimelines drift; the st-statement
  negative-space vs 16%-coverage-floor design decision). Green without
  hiding them: the day either behavior changes, .fails flips red and forces
  the call.

Full suite: 81/81 files. First fully-green run of the project.

### CI's first day: three catches before it was even merged

Run 1 (PR #596): three speaker suites used "/nonexistent" as a data dir to
mean "never touches disk" -- ensureSpeakerDerived mkdirs its assets dir, and
only the root sandbox could create /nonexistent. Fixed with real mkdtemp
scratch dirs.

Run 2: three MORE suites (live-narration-cuts, reference-images,
scene-cache) leaned on the /data/media-producer default -- also
root-only. Fixed systemically: vitest.config.ts mkdtemps a scratch dir and
sets MP_DATA_DIR for every run, killing the class.

Run 3: GREEN. The lesson, recorded: this sandbox runs as ROOT, so any test
that writes an absolute path silently passes here and fails on every normal
machine. CI is the only guard that sees it.

## The st-statement decision: declaration over exemption (2026-08-02)

DECIDED: deliberate negative space is a property the template DECLARES and
the gate honors. st-statement's root carries [data-mp-deliberate-space];
the layout probe reports it only from a VISIBLE, near-full-bleed declarer;
deadFrameDefect halves its floor (16% -> 8%) when set. st-statement's 13%
passes as the design it is, a genuinely blank frame (~0-2%: the statement
never rendered) still flags, and the gate stays sharp for every component
that doesn't earn the flag. The known-failing test flipped back to a real
assertion. Only type-on-empty templates may declare it.

### End-to-end run 1 on the final build (proj_a0bc86f4): 3/5 clean, finale perfect

Same data-story brief as proj_b75ca862. Unresolved defects 5 (was 15).
Scenes 1, 4 and 5 -- INCLUDING the money-number finale, "1 AGENT" at 26vh
with stat-level hero + authored 26vh font -- passed every gate. Caps held
again (33.0s / max 7s). Two blemishes, both fixed as self-defending
components:
- The hero "12" (26vh) overflowed a box sized for the old 72px row (8% digit
  clip, label 23px past the frame). number-counter-row now measures its
  built row against its own box and scales the type down proportionally.
- st-kinetic-list's "01 / 05" item numbers rode the raw brand PRIMARY --
  tuned for the light page -- over the template's own dark WebGL world
  (~2:1). Dark theme now lifts the primary toward light (color-mix 35%
  primary / 65% #f4f4f8): hue kept, legibility earned. Same token-leak
  class as email-compose.

## The certification sweep: the whole library goes clean (2026-08-02)

Films sample 4-6 components per generation from a library of ~140, so
chasing component chrome one film at a time was a slot machine.
test/component-certification.test.ts boots EVERY component with synthesized
schema data (test/helpers/sample-data.ts) on a light AND a dark ground and
measures it with the production gates. Gated behind MP_CERT_SWEEP=1 (heavy;
hundreds of browser boots), MP_CERT_ONLY=list for fast fix loops,
MP_CERT_REPORT for parallel runs.

First audit: 111 raw findings -> rig fixes (honest dual probes, sane sample
data) -> TRUE BASELINE: 127 findings across 54 components. Four parallel
agents fixed every one -- none claimed as rig artifacts:
- The dominant class: chrome riding PAGE tokens on surfaces the component
  painted itself (the email-compose token-leak doctrine, now library-wide).
- The "0:1 clipped at rest" mysteries were INPUT VALIDATION bugs: scale:42
  and split:42 blowing layouts to 4200% -- clamped in-component.
- ios26-home-screen's "1:1 storm": the fixed 480x1000 phone never fit its
  box; all chrome sat off-view. It now scale-fits its stage.
- A dozen composer/sidebar ghost panels took 2px borders / >=0.12-alpha
  hairlines in their own divider colors.
- stat-card's count-up printed raw tween floats mid-count; precision now
  derives from the target.
- Dark-world template kickers lift the brand primary toward light, resolved
  to rgb() at boot.

FINAL: full-library integration sweep = 0 findings.

CORE FOLLOW-UP (found independently by three agents): parseRgb in
text-contrast.ts cannot parse the `color(srgb r g b)` serialization Chromium
emits for computed color-mix() values -- it reads the 0-1 floats as 0-255
and scores the ink near-black. Components work around it by resolving mixes
to rgb() in JS. The gate should learn the color() syntax.

### The all-clean attempt on the certified library (proj_36750f52)

FIRST passed:true STAMP IN PROJECT HISTORY: scene_001 reported
passed:true, attempts:1, with two live repairs (ink repainted white against
a measured 0.063-luminance backdrop; the starred accent followed). Four of
six scenes fully clean; 4 unresolved findings total (series: 15 -> 5 -> 8 ->
4). The two failing scenes, honestly:
- scene_002 stacked FIVE panels (stat-card + chat + browser + email over a
  mesh); the chat's own certified text measured 3.2-3.5:1 against sampled
  backdrops that mix overlapping panel edges -- a scene COMPOSITION class
  (overlap sampling), not component chrome. browser-frame's viewport also
  ghosted at 0.0% (it paints the page color) -- fixed: inset bezel ring.
- scene_006's tagline measured 1.08:1 live (the signature of #f4f4f8 on
  white -- the light class seemingly never applied), but the EXACT scene
  data + code measures CLEAN in local repro. Unreproduced; left open rather
  than guessed at. Watch the next close scene.

## hype-cut: the seventh grammar (distilled from the Cowork x Quotient film)

The "Word for Word" film (proj_bf247f37) started as a tempo-cut and was
directed, note by note, into something tempo-cut forbids: seven one-bar
st-statement interstitials woven BETWEEN product beats (tempo-cut law:
"never a statement slide mid-film"), a premise-first type cold open, all
Cowork beats carrying one continuous session transcript, a typed follow-up
ask escalating the story into a second act, and a cursor click inside the
session driving the cut into the payoff app. That is editorial's
statement/evidence alternation at tempo-cut's bar-quantized pace -- a
distinct dialect, not a tuning: "the words hype what the product proves."
Registered as film_grammar "hype-cut" (director row + storyboard contract +
component-first creativity clamp + music-first default + generate-tool
enum). Reference cut: proj_bf247f37, 15 scenes / 49.7s.

Two of the film's lessons were NOT new-grammar material and landed as
defaults instead:
- tempo-cut gains CONTINUITY OF STATE (consecutive scenes on the same
  surface resume state via history/start_scrolled, never reset) -- the
  "looks like separate scenes, not one continuous video" complaint predates
  this film and was a contract gap, not a dialect difference.
- The text-as-voiceover strip now covers tempo-cut/hype-cut/editorial too
  (backlog #49): proj_bf247f37 shipped EIGHT baked voiceover tracks reading
  its scene LABELS out loud because the strip only covered
  social-reel/data-story.

## canvas-tour: specced, not built (the three-video analysis arc)

Marc had three reference films analyzed frame-by-frame (Lenny's Product Pass
launch, HeyGen's "Behind the Craft" letterpress film, the Remotion Agent
Skills "Shipper" film). Two local prototypes came out of it (print-palette
world; the Behind-the-Craft recreation with photographic paper texture,
font+mask pen-write cursive, and a one-canvas camera route) plus a design
review that repeatedly SHRANK the scope by mapping "new features" onto
existing concepts:

- The "camera rig" the tour needs already exists: typed CameraMove
  (core/types.ts) + __mp_camera_rig. The only change is policy (pipeline may
  emit moves; today Studio-only) plus a derivation function.
- "Dive into the built product" (Shipper film's best beat) is NOT a feature:
  it is docking + camera + timed actions we already have — a recipe plus a
  slot-card variant on quotient-chat (task #57).
- Station = fields on a scene (flat list preserved; the nested-scene draft
  was rejected as un-DRY); the "one continuous film" container is the
  EXISTING composite assembler gaining a spatial layout mode; the camera
  track is DERIVED from stations, never stored.

Full design: SPEC-canvas-tour.md (status DESIGN — open questions must be
resolved before code). Backlog: #54 paper/illustrated world bundle, #56
canvas-tour, #57 Shipper steals. Build order agreed with Marc: performed-type
components first, textured-world system second, grammar third.

## The creative axes: visual_system + audio_system on generate

Marc's consistency ruling closed the three-video arc: film_grammar was the
only creative field on generate while WorldSpec lived as invisible machinery
and motion/motif were prose or proposals -- "I would just love some
consistency here." The fix is the film-craft triad as the operator surface:
film_grammar (rhythm) + visual_system (look: world/motion/type/motif) +
audio_system (sound: music_mood/voice), every subfield omit-to-infer /
provide-to-pin, resolved by the creative director into the treatment as
typed data. Motif is pin-only and asset-validated (no sticker film without
stickers -- the build fails loudly pointing at generate_clip mode='cutout').
music_mood drives the existing Jamendo search at both selection sites;
'none' suppresses the bed. The axis map, current + anticipated enum values,
and the four anti-sprawl growth rules live in SPEC-creative-axes.md -- read
it before replicating the next video from X.

## canvas-tour + kinetic continuity (the eighth grammar, doctrine-only)

Shipped as prompts, not machinery: the storyboard contract now carries
KINETIC CONTINUITY for every grammar (boundaries CAUSED by the outgoing
scene, momentum matched across the cut, direction continuous, one element
carried over -- Jake Moran's "every transition is something the outgoing
scene causes"), and canvas-tour registers as the eighth film_grammar (one
unbroken shot across a single surface; beats are places; performed type;
one stitching element; 55-75% bare surface). Component-first like
editorial, quiet bed on, text-as-voiceover. The station/canvas spatial
machinery in SPEC-canvas-tour.md remains a re-review-gated contingency --
the doctrine version came first deliberately, and the "Ink Line" storyboard
(proj_81ceb251) had already invented a one-continuous-desk film from the
paper world alone, which is what argued for doctrine over machinery.

## The photographic tooth never once reached the paper

Two bugs, one silent failure, found only by reading a shipped film's stored
world instead of looking at it. `generate_clip mode='texture'` wrote the
distilled tile to `brand-kit/assets/images/` and returned its URL, but never
added it to `brandKit.assets` -- and `deriveWorld` resolves the tooth by
scanning that manifest, not the disk. So the world came back as
`surface {tone, intensity}` with no `texture` key, on a film explicitly
built to show the paper look. The motif resolver had the identical hole,
while its own error message told callers minted cutouts "land in the brand
kit". With registration fixed and the URL finally arriving, the tooth still
never stamped: `paper-ground` set `img.src` and tested `img.complete` in the
same tick, which is always false for an uncached image, and there was no
onload path at all.

The lesson worth keeping is the failure SHAPE, not the two fixes. Paper with
no photo on it still looks like paper. Every screenshot, every contrast gate,
every layout gate read as healthy for three merged PRs, because the
degradation was to a plausible-looking fallback rather than to something
broken. Wherever a component's premium path can quietly fall back to a
procedural one, the component now has to say which path it took:
`paper-ground` writes `data-mp-tooth` (absent = none requested, 0 =
requested but not painted, 1 = stamped) and `test/paper-tooth.test.ts`
asserts all three through a real browser. Apply the same rule to the next
asset-fed component before trusting a gate to catch it.

Related: CI had been red on master since the playbook grew to eight film
grammars and the two new axes (5900 chars against a 5000 ceiling). Cut back
to 4995 rather than raised -- the deletion that mattered was the "rule of
thumb" line restating all eight grammars a second time.

## cutout-physics stops being an adjective

SPEC-creative-axes rule 2 says every value on a creative axis has to be backed
by machinery. `visual_system.motion: cutout-physics` shipped without any: the
director was told to describe rigid flat pieces, the codegen was free to
ignore it, and nothing measured whether it had. An operator could pin the axis
and get a film indistinguishable from `punchy`.

It now has both halves. Positively, the assembler applies the contract to the
finished master timeline, LAST -- after every component timeline is wired and
the orphans are folded in -- so library components, templates and codegen
scenes are all covered without any of them opting in and none able to opt out:
`mpStepQuantize` puts element tweens on a 12fps grid while the camera stays
smooth (a stepped camera reads as dropped frames, not stop-motion), and
`mpInkBoil` wobbles inked edges by a fraction of a pixel while the backdrop
holds perfectly still. Jake Moran named those two as most of the print feel.

Both are scrub-safe by construction, which drove the implementation. The
renderer SEEKS rather than plays and GSAP suppresses callbacks on seek, so
neither could use onUpdate: stepping is an EASE (`base(floor(p*n)/n)` -- it
steps the input, so the ease shape survives and a settle still settles, just
visibly), and the boil is a sequence of zero-duration `set` tweens over a
pre-rolled seed sequence. The boil displaces at the FILTER level for the same
reason a transform-jitter version cannot exist: it would have to write x/y
that the element's own tween already owns.

Negatively, `checkBannedMoves` measures what each contract forbids and reports
it in `get(target:'motion')` -- overshoot for both calm and cutout-physics,
tilt for calm only (a sticker landing askew is the cutout look, not a defect),
soft bloom for cutout-physics. Morph is listed as unmeasured rather than
shipped as a check that silently never fires.

The film's value reaches the assembler as `Scene.motion_physics`, stamped per
scene by the pipeline exactly the way `entrance` is -- the assembler only ever
sees one scene, so a film-level fact has to ride on each one.

## The layout follows the face

Two live tall-frame runs (kitchen take, bed take) put graphics on Marc's
face because the band layout assumed a chest-up selfie: chin at 65%,
captions in the top 13-30%, accents beside a head that was presumed at the
middle. The bed take had the face at 61% with the head filling 41% of the
height; the kitchen take at 49%. One fixed set of bands cannot serve both.

The take now carries a measured `face` (`{cx, cy, size, confidence}` as
frame fractions). `detectFace` in `core/face-band.ts` samples six frames
through ffmpeg as raw gray 270x480 and runs the vendored pico.js cascade
(`src/vendor/pico`, MIT, nenadmarkus/picojs -- no native deps, ~1-2s per
take) and keeps the median box when at least half the frames agree.
Measured once at attach and written on the `Take`, so the layout never
re-opens the file.

`tallSpeakerBands(face, frameRatio)` in `scene-generator.ts` builds the
slots from that box: the lower band starts just under the chin (only if the
chin leaves room above the platform UI zone), the top band ends above the
hairline (only if there is 8% or more to fill), and the side slots hug the
head at eye level, each only if 18% of the width remains. The authored tall
branch places surfaces lower-band-first, then top-band rows, drops what
does not fit (logged), puts accents in the side slots, pills in whichever
band no surface uses. Without a face the old defaults stand, so a take with
no face found lays out exactly as before.

The pipeline hands `take_face` to the layout per scene through the draft,
next to the spine. Existing takes have no face until re-attached; the
default bands cover them.

## Lines edited by thumb; silences written into the script

Two asks from the second live run. Marc wanted to pass the board link
around and iterate the spoken lines from a phone, and a reader of the
script could not see where the pauses were.

Editing: the board card gets "Edit the lines" (a textarea, Save, Cancel)
against a new `PATCH /api/storyboard/{t}/{p}/scenes/{i}` that edits the
STORYBOARD record by index. The existing storyboard-scene route needs a
built scene id, and the board runs before anything is built. On a speaker
board the save re-points the need's recording instructions and resolves the
anchors again (measured spine if a take is attached, speaking pace
otherwise) so the film stays aligned with the new words until the next take.
A take now records the lines it was performed against (`Take.lines`, set in
`attachTake` from the storyboard); the card flags a take the lines have
moved past and offers Re-record. The route name is in the tenant guard.

Silences: the notation is one sentence per line (a breath, 0.3s) and a line
that says only `(pause)` (a beat, 1s). `core/script-lines.ts` is the one
parser; the prompter cues by line and shows the beat as "•••" for its
second; the asserted spine takes the gaps out of the usable span before the
words share the rest (over-paused short scenes shrink the gaps together
rather than starving the words); the board and booth keep the lines. The
markers are never words: `scriptWords` drops them, so anchors, record-all
cuts and the speaking-pace estimate never see "(pause)". The storyboard
builder's SPEAKER contract now asks for the notation and tells the LLM to
budget the scene for it. Old single-line scripts read exactly as before.

## Two accent-level fixes from the v4 film

Measured on proj_7c8380c5 after the face-aware layout landed.

"Mail" still clipped the right edge. Two causes, one in the pill and one
in the stage. The clamp read the pill's `offsetWidth`, which ignores the
depth `scale()` that grows a near pill about its centre by up to 30%; and
its left-edge push was a `Math.min` no-op. Deeper: the clamp measured
against the HOST, and a full-width component's host is not the frame --
the camera rig bleeds 20px past the canvas on every side, so a 0-100% box
starts at -20 and ends at 1100. The pill now works out where the frame is
in host units from its own bounding rect, keeps the visual box (measured x
depth) inside it, and uses its own drift amplitude as the margin. Under
CSS `zoom`, GSAP lands a translate of `amp` at amp x zoom host px
(measured: amp 11.1 at zoom 1.8 moved the pill 20 host px), so the margin
scales with the zoom. Verified over 30 frames across three seeds: every
pill inside 1080 at every phase of the drift.

"QUOTIENT" beside the head was 32px tall: the stamp fits itself to its
slot, and the right of that head left 18% of the width. A side slot now
needs 26% (below that the stamp shrinks past legibility); when only one
side has room, the second accent stacks under the first on that side
instead of squeezing into the narrow one.

## The lines are editable in the desktop Studio too; an inline (pause) reads

Marc expected to change the voiceover in Studio's storyboard. Before a
build the draft view showed the lines read-only, and the after-build
storyboard editor's save skipped the follow-through the board's edit does.
The draft view now carries a "Lines" textarea and Save on every card,
wired to the same by-index route as the phone board; the after-build save
(`/api/storyboard-scene`) runs the same `afterLinesEdit` (need re-pointed,
anchors re-resolved against the measured or asserted spine) and reports
`script_changed_since_take`. One helper, two routes, three surfaces.

The first board written under the notation put "(pause)" at the end of a
sentence twice instead of on its own line. `scriptLines` now splits a line
at an inline marker into its text and the beat, and both page prompters
do the same, so either spelling is the same second of held silence.

## The preview shows the scene's own take

Third end-to-end run (proj_37d090da, three per-scene takes): Marc saw the
first take play and the other two scenes show "some final second" of a
take. The film had not been rendered; that was the Studio scene preview.
Its camera underlay was always the FIRST clip, seeked to the scene's film
start (9.99s, 16.66s) modulo the file length -- the last frame of take
one, twice. The render was never wrong: it concatenates the clips.

`speakerClipForScene` picks the camera for a preview: with per-scene
takes, that scene's clip from its own trim; with one continuous track,
the first clip at the film start as before; a per-scene track with no
take for the scene shows no camera rather than the wrong one.

## A board with no furniture only takes over on the explicit opt-out

Same run: the payoff scene's browser-frame became a 10-second takeover
that covered Marc. The takeover recipe's heuristic ("a product surface
with no speaker furniture on the scene") was written for films whose
presenter scenes carry a lower-third; it needs furniture somewhere to
compare against. A take-flow speaker board carries none, so under it every
surface scene was a takeover. The heuristic now only fires when the film
has furniture on some scene; otherwise the board's explicit
`transparent_background: false` is the only way to cover the camera, which
is what the SPEAKER contract already told the storyboard writer.

## Phone reel graphics: one zoom for every component, no desktop furniture

Marc, on the third run: the animations are "just not very nice". What was
on screen: a notification stack as thin grey lines under his chin, a
progress bar as a tiny percentage rail on every scene, a browser window
too small to read. Two causes.

The phone scale reached four component types through their own
`data.scale`; every other type rendered at desktop pixels. The scale is now
a wrapper property (`SceneComponent.zoom`, CSS `zoom` on `.mp-component`):
percent geometry on an absolutely positioned box resolves against the
stage even under zoom, so the layout slot holds and only the content
grows. Every component on a tall speaker frame gets 1.8x, except the ones
that size themselves (font floors, the caption lane, the stage overlay).
The pill clamp derives its zoom from real px over layout units so it works
whichever element carries it.

Some components have no phone form at all. Before the layout, a
progress-bar on a speaker reel is dropped and a notification-stack becomes
floating pills of its app names (anchors and `at` carried). The SPEAKER
contract now tells the storyboard writer what a tall-frame graphic IS (a
performed word or number, one per beat, entering on its word) and what it
never is (a dashboard, a rail, a list, a browser, a grid), in principle
rather than by component name, as the grammar contract requires.

## The desktop Studio's camera follows the scene

Fourth run (proj_780a33d0): three per-scene takes, Build from the board,
refresh the desktop Studio -- the first take plays, then scenes 2 and 3
show nothing and shudder. Studio drove ONE speaker <video> from
`clips[0]` everywhere: the source, the trim, the film-time mapping
(`time + trimStart`) and the one-stream clock (`currentTime - trimStart`).
With per-scene takes that seeks take one past its end and the seek-storm
guards fight the wall clock.

Two speaker models have to hold (Marc): one continuous recording as the
spine of the whole film, and several takes strung together, one per
scene. `speakerClipForTime(time)` picks the clip under a film time -- the
first clip from film time 0 when no clip carries `scene_index`, the
scene's own clip (trim_start = the scene's film start) when they do, and
no camera for a scene with no take. The sync loop swaps the element's
source at the cut (a Record-all board is one file windowed per scene, so
it never reloads), and every film<->source mapping goes through
`speakerSourceTime` / `speakerFilmTime` of the ACTIVE clip, the clock
included. Speaker-video detection matches any clip, not just the first.

## Every Studio lane follows the scene

After #773 the camera played per scene, but the timeline still read the
FIRST clip for everything else: the transcript lane showed take one's
words only, the waveform was take one's, the scene stills for scenes 2 and
3 were blank (the still seeked take one to the scene's film start), the
speaker lane drew no pieces (its piece editor is the single-recording
model), and a storyboard "zoom" chip sat on a scene where the camera is
the picture. Marc, rightly: "what a mess".

`core/speaker-lane.ts` lays a per-scene track on the film clock:
`laneClips` (each take at its scene's film start with its window),
`laneWords` (each take's cached words, windowed and shifted -- the same
words the spine used), `lanePeaks` (each take's peaks cut to its window,
silence between). The transcript and waveform routes use them when the
track is per-scene; a continuous track keeps its path. The scene-still
route passes the scene's own clip and trim. Studio draws one piece per
take on the speaker lane (click to jump), and reads a per-scene
transcript as film time instead of shifting it by the first clip's trim.

Over-camera scenes lose their storyboard camera moves in the takeover
recipe: the stage camera rides the overlay only, so a zoom there moves the
graphics and not the person -- a chip that visibly does nothing.

## The speaker is the spine: the camera rides the rig, the lane wears the takes, cuts are swaps

Marc, on the fourth run's Studio: the zoom chip should ZOOM HIM, the takes
belong on the speaker row not the filmstrip, and every cut flashed blank.

The camera rides the rig. On a speaker scene with camera moves the camera
is a <video> INSIDE .mp-camera (`speakerRigVideoHtml`) instead of the fixed
underlay behind the page: the rig transforms it with the graphics, so a
zoom zooms the person. In the render the capture already swaps in-page
videos for stills per frame (data-start-at), so the moved camera is in the
frames; in the single-scene preview the video carries the drift-corrected
seek loop; in the Studio composite it is registered like any scene video
and synced per scene, and Studio hides its own camera element behind that
scene. Scenes without moves are untouched. The takeover recipe no longer
drops over-camera camera moves (#774's stopgap); it re-aims them: a move
the board anchored on a graphic loses its anchor and gets the face as its
focal point (the take's measured face; the upper middle before a take).

The lane wears the takes. `/api/take-poster/{t}/{p}/{takeId}` makes one
still per take at its trim (cached); the speaker-lane pieces tile it. The
timeline filmstrip of a speaker film asks the still route for `camera=0`:
the scene's graphics alone. The sidebar keeps the composite still.

Cuts are swaps. A second camera element is preloaded with the NEXT scene's
take, parked at its trim, four seconds ahead; at the cut the two swap roles
(display, mute, the clock's element) instead of one reloading its source.

## The storyboard card is the film's frame, and shows the person

Marc: a 9x16 board's cards looked like "a giant screen", and nothing on
a speaker board told the reader a person was expected in the frame.

The stills were always photographed at the canvas size; the SHEET cropped
every one to 16:9. The card now takes the film's aspect ratio, and a tall
film's card lays the frame beside its record (420px column) instead of
above it. On a speaker film every over-camera card carries a
head-and-shoulders outline in the chest-up framing the layout assumes,
labeled "SPEAKER ON CAMERA" down in the platform zone, under the scene's
graphics -- and once a take is attached, that take's still instead. The
card also lays the graphics out the way the build will (the speaker
bands, the measured face when there is one), so the board previews the
film's layout doctrine rather than a wide-frame guess of it.

`core/take-poster.ts` makes the take still (ffmpeg, at the trim, cached
beside the thumbnails); the speaker-lane route and the cards share it.

## Three writer habits, three rules (the fifth board)

The first board under the new cards showed three things the storyboard
writer does that the prompt alone does not stop, so each is now a rule.

Lines arrived with literal "\n" in them -- the writer double-escaped its
line breaks -- so the prompter would have read one long line with
backslashes in it. `unescapeLines` in the storyboard builder's scene
normalization turns them (and escaped quotes) back into characters, on
the scene's lines and each beat's.

Scene 3 cast quotient-chat, the third app mock in three boards. On a
phone speaker reel any app mock (`PHONE_REEL_MOCK_RE`: quotient-*,
claude-*, slack-*, chat-simulator, browser-frame, dashboards, editors,
post cards, st-* templates) is dropped before the layout, with a log; the
composer is the one mock with a phone form and stays.

Scene 2's beats said "camera slowly pushes in on Marc's face" and
camera_moves was empty. In the takeover recipe, an over-camera scene with
no moves whose beat prose describes a push-in gets one: a slow 1.2x zoom
from that beat's start, held to the cut, aimed at the face by the re-aim
that follows.

## The surgical revise holds the same shape as the whole board

Re-authoring one scene of proj_4488f790 through the surgical path returned
a sticker-prop carrying an invented "script" array and lines with literal
"\n" -- the two things the whole-board builder's normalization catches,
which the surgical path skipped entirely, and the writer had never seen
the component library's data fields (its prompt named types only).

`normalizeSceneShape` is now one exported function (unescape the lines,
normalize component entries, sanitize camera moves, drop unknown types)
used by both writers. The surgical prompt carries the library, with the
rule that a component's data has only its type's fields, and the server
builds the catalog for it.

## Studio's draft view is the film's frame; the placeholder is a picture

Marc, on the first tall board in Studio: the still sat in a landscape box
("everything is landscape") and none of the graphics showed. The still was
photographed tall; the draft view's CSS cropped it to 16:9 through its
middle -- where a speaker film's graphics never sit (above the hairline,
below the chin). And the placeholder was "brown and crappy": a schematic,
not a picture.

The draft view now sets `--mp-frame` from the project's canvas: the still
and the rail thumbnails take the film's aspect ratio, and on a tall film
the card lays the still beside its record in a 300px column (sticky), the
thumbnails at half width. The placeholder is a camera-off avatar: a dim
room with radial falloff, a soft filled bust with a faint rim, the label
quiet in the platform zone. Light type on plates reads on it the way it
will on a real take.

## A continuous speaker track keeps no scene markers

Transcribing two reference films on a scratch project (one clip, no
scenes) returned nothing: the migration from #760 stamped `scene_index` on
EVERY clip that lacked one ("one per scene in order"), so a single
continuous recording read as scene 0's take. With no built scenes the
per-scene lane was empty, so the transcript and waveform routes served
nothing; with built scenes every scene after the first would have lost
its camera. That was the second speaker model Marc named -- one recording
as the spine of the whole film -- silently broken by the first.

A clip is per-scene only when a recorded take says so (its source matches
a take). Every other clip stays unstamped and plays from film time 0. And
a per-scene track with nothing to lay its markers on is not a lane; the
routes fall back to the continuous path.

## B-roll rides the idea-beat lane (creator-cut stock_footage needs are fetched by the build)

Measured on the founder-story reference (a 45s LinkedIn creator-cut): two of its
seven beats are stock-style office b-roll. Our creator-cut writer can ask for a
`stock_footage` need, but the build never fetched it -- only codegen scenes
with a `broll_query` reached Pexels, landscape only -- so the need sat on the
human's list. Now the same block that draws illustrations fetches stock needs
(Pexels, portrait on a tall frame, gated by `PEXELS_API_KEY`), marks them
provided and cuts them in on their words. What the build cannot find stays a
need for the human. Files: `pipeline.ts` (idea-beat block), `media/stock-footage.ts`
(`orientation` option), `test/creator-cut.test.ts`.

## The world beat (creator-cut contract line for stock b-roll)

Three boards in a row from the founder-story brief never asked for stock
footage, even when the brief named it beat by beat: the creator-cut contract
told the writer about the drawn object (illustration) and nothing about found
footage. Added THE WORLD BEAT beside THE IDEA BEAT in `storyboard-builder.ts`:
a line about people or a place with no product surface asks for a
`stock_footage` need that the build fetches and cuts in on the words, captions
still running, no sticker. Test in `test/creator-cut.test.ts`.

## Founder-story build: b-roll is a need on a person film; the filled board copies back

Measured on proj_120bdb3d (the founder-story creator-cut). Two faults: (1) the
writer put a `broll_query` on the two b-roll beats, which routes a scene to
freeform codegen (the authored recipe refuses drafts with one) -- the caption
lane vanished and the stock need was ignored. On person-carried grammars the
pipeline now folds `broll_query` into a `stock_footage` need and clears it.
(2) Build-from-board copied scenes, audio and assets back to the original
project but not the storyboard, so every need the build had filled (fetched
clip, drawn illustration) still read "needed" in Studio. `server.ts` now copies
the filled storyboard back, retargeted.

## The whole-board prompter is a whole-board take

Measured live on proj_120bdb3d: Marc opened the `take` tool's direct link
(no scene in it), the prompter ran all seven scenes, and the server pinned the
whole 49s recording to scene 1. The page only asked for the per-scene cut when
the link said `?scene=all` (Studio's "Record all" button); the tool's own link
never did. Not a regression of the split -- the direct link had always been
this way; Studio's button was the path that worked. Now the page treats a
whole-board prompter as a whole-board take, and the tool's link says
`scene=all`. Files: `take-page.ts`, `server.ts`, `test/take-page.test.ts`.

## The split: screen top, person bottom, on tall frames

From the founder-story reference (the laptop beat: product floating over the
over-the-shoulder shot) and Marc's second example (talking head under a
screencast). Neither existed: a creator-cut proof was a full-frame cutaway or
nothing, and a speaker screencast on 9x16 was the desktop picture with a corner
bubble. Added `use: "split"` as the third placement on a proof need (types,
normalizer, cast), the layout slot in the tall-frame recipe, the speaker
screencast template's tall-canvas branch (recording in the top band, no PiP,
scene transparent so the person shows), and the writer's contract line THE
SPLIT. `splitScreenHeight(face)` is the one rule both callers use. Tests in
`speaker-tall-layout.test.ts` and `creator-cut.test.ts`. Not touched: the
narrated-screencast assembler (`screencast_source` films) still places a
corner PiP on every canvas -- the next caller of the same rule.

## The board stays editable after the build

Measured live on proj_120bdb3d: a data-only scene edit (mark the beat-3 mocks
as the split) was refused because the film was "rendered". The storyboard
tool and the feedback redraft only accepted storyboard/draft projects, yet a
built film is rebuilt from its board with generate mode='full' -- so editing
the board after a build is the normal loop. `EDITABLE_BOARD_STATES` in
`server.ts` now admits generated and rendered; only a build or render in
flight, or a failed project, is locked. The tool text no longer says DRAFT.

## The split, second pass: the slice under the screen, the band's entrance, the band's framing

Measured on the first split render of proj_120bdb3d: the 34% band clipped
Marc's head (a selfie take has the face mid-frame), and the campaign mock
sat as three rows at the top of the band with the rest white. Three rules:

- THE SLICE: never shrink the take (a 9:16 take in a shorter box
  pillarboxes). The rig SLIDES the scene so the hairline sits just under the
  screen's edge (`splitSlide(face)`: +7% down for Marc's take, no zoom); a
  face that would have to move up zooms in just enough to cover the bottom.
  New camera move `slide` (dy%, scale, no cover clamp) in the rig runtime;
  the split band is pinned to the frame (`data-mp-fixed`, hoisted out of the
  rig) so the rig moves the person and not the screen.
- THE ENTRANCE: the band slides down from above the frame on the same
  half second as the rig's slide, landing on its framing; on exit it lifts
  out while the rig brings the person back up. The cut stays a "cut" on the
  board; the assembler plays a split's cut as the slide.
- THE FRAMING: a short wrapper (under 60% of the frame) fills its height
  with the anchor region, cropped from the left, capped at 3.2x.

## Team access to a tenant (SPEC-team.md)

Marc: "only I can see my projects" -- correct, a tenant was one email. Now a
tenant has members: an invite, a membership, or the company domain decides
where a login lands; consumer domains stay per-email; the founder's existing
tenant becomes the company's so nothing moves. `/api/team`, the `/team`
page from both Studios, and the `team` MCP tool list, invite and remove.
Everyone in a tenant sees everything; the tenant switcher is not built.
Follow-up: founding adopts the domain's OLDEST existing tenant, whoever's it
is -- a colleague signing in before the owner used to found a fresh empty
tenant that the owner then joined, their projects out of view.

## Studio, the take page and the team page look like Quotient

Marc: make Studio and the take page look like the Quotient app, with its
polish. The app's design system was extracted from its UI layer (tokens,
type, component recipes, layout numbers) into `src/quotient-theme.ts`: a
blue-violet tinted neutral scale, near-black as the accent, borders almost
invisible with shadows doing the separating, 12px radius on controls and
8px on small things, Inter at 14px medium for anything clickable, gray focus
rings, 150ms motion with a 1px press dip, dark mode by system preference.
Every page this server serves to a person includes it. The desktop Studio's
palette was mapped onto the tokens (its indigo became Quotient's blue for
selection and information; buttons became near-black), its chrome rewritten
as the app's: transparent top bar and sidebar on the canvas gradient, the
main area a white core panel rounded on its left corners, scene rows as nav
items. The phone Studio, take page and team page were restyled outright; the
take page's camera stage stays black. Measured on screenshots of all four
against a seeded project.
Second pass, after Marc refreshed and saw only the buttons change: the shell
itself. Scene rows are nav items (13px/500 label without the redundant
"Scene N -" prefix, 12px muted meta, status as a Quotient pill reading "1
unresolved"), the inspector is a white panel with the app's 56px compact
header and popup-style rows, the storyboard modal is the app's dialog (white,
12px, 20% overlay) instead of a dark card, the needs block is a card with
28px outline buttons, the timeline sits in a 10px bordered container, and
the draft view is a Quotient page (32px padding, 20px/500 title, cards with
shadow-sub, chips as pills). Checked on a seeded board and a built project.

## The sheet-row test: three things the system dropped (SPEC-briefs.md)

Row 1 of the marketing sheet produced a board, then a single "add the end
line and tighten" redraft rewrote the hook, dropped the burst of task cards
the storyline was built on, and left an empty gradient scene -- the redraft
was handed only the feedback and the previous narrative (and `params.prompt`
was undefined, so the project's prompt became "undefined\n## Revision
Feedback…"). Three fixes: (1) a redraft carries the original brief, what it
LOCKS (`brief-locks.ts`), and the whole previous board; the brief is
persisted once as `project.brief`; a board missing a locked line warns.
(2) A `stock_footage` need is fetched on any grammar; on a film nobody
carries it becomes the scene's ground via the media-backdrop channel. The
writer's assets schema and launch-film guidance say so. (3) A framed desktop
mock (data-mp-frame) crops its own edges on purpose; the off-canvas gate no
longer reports its toolbar buttons as content below the fold.

## The mock is the placeholder: screen recordings are a need on every grammar

Marc, on the sheet-row test: storyboard-first opens a needs concept we had
for images, b-roll and the speaker but not for screen recordings. A scene on
any grammar that stages a product mock as its payoff now also lists a
`screen_recording` need (writer contract, assets schema); the mock performs
until the team's recording is uploaded, then `castProvidedScreens` gives the
recording the mock's exact slot, layer and timing (full-bleed when the scene
has no mock). Person films keep cutting provided screens in on their words.

## The screen slate: an open screen need is never shipped as a mock

Marc, on scenes 4 and 5 of the sheet-row film: the Quotient mock standing in
for a screen recording is not honest -- it is the real components and looks
finished; he wants the speaker treatment, a placeholder that plainly says
"this is replaced by the actual video". The mock-as-placeholder rule (#815)
is superseded: `castScreenSlates` (`core/asset-needs.ts`) casts the
library's `asset-placeholder` in the mock's slot (same position, layer and
cut window; the mock leaves) for every open `screen_recording` /
`screenshot` need, full-bleed on the need's times when there is no mock
(word anchors pass through on person films and resolve against the spine
in the pipeline). `asset-placeholder` is now a proof surface, so it is
plated, cut in, framed and split like the screen it waits for, and
`castProvidedScreens` gives the uploaded recording the slate's slot first.
Idempotent on rebuild; a slate whose need was filled is cleared. The
component itself was redrawn as a deliberate slate (dashed frame, REC dot
for recordings, the description, "Upload the real one in Studio"). The
writer still casts the mock on the board -- it is how the build knows where
the screen goes -- and the contract says so.

## The sources: find, draw, record, upload -- each need collected in the board

Marc: needs are collected each its own way (the take page for a speaker,
the Recorder for a screencast, a b-roll library, image generation, music),
so the board should offer each need its ways, and the built film should
open the same card. This pass does the board. `NEED_SOURCES`
(`core/need-sources.ts`) is the table; the desktop and phone need cards
render it (Record / Recorder / Find b-roll / Draw it / Upload), with find
and draw as inline panels under the row (the card also lives inside the
storyboard dialog, so no second modal). Two routes: `stock-search`
(Pexels candidates -- `searchStockFootage`, split out of the build's
fetch; `downloadStockFootage` takes the pick by id) and `need-source`
(find or draw into the project's assets, then `provideAsset`, the same
write an upload makes). The build's idea-beat prompt moved to
`drawPrompt` so a redraw from Studio matches. The Recorder lists the
chosen project's open screen needs under For; a recording made for one is
uploaded into that project and posted to `provide-asset` (no events, no
assembly) and the popup links to Studio. Left for the next passes: music
as a need; click-the-slot in a built scene opening the same card.

## Music is a need: the bed chosen in the board, kept and cut against by the build

The sources pass left music to the build. Now `project.music`
(`MusicChoice`: auto | none | brand-kit | stock | jamendo | upload) is
written from Studio's Music card (desktop header button -> dialog; phone
needs area): `listMusicOptions` (`audio/music.ts`) offers the tenant's
tracks, the library mood-first and Jamendo hits (`searchJamendoTracks`,
split out of the pick); `resolveMusicChoice` turns the choice into the
track (a Jamendo pick downloads into the project's assets). The pick
route writes the `music_bed` track too, so the player carries it at once
and the existing keep-the-prior-bed rule holds it through a rebuild; the
inner pipeline resolves the choice and hands it to the prep as
`chosenMusic`, which skips its own pick and reads the beat grid from that
file, so a tempo-cut is cut against the bed it ships with. `none` sets
`backgroundMusic` off and strips the bed after a build-from-board.
Library previews stream from `/assets/_system/stock-music/` (audio
extensions only).

## The slot is the need: click it in the built film to open the same card

The last of Marc's sources arc: in a built scene, the thing you click is
often a need's slot. `needForSelection` (desktop Studio) maps the
selected component to the storyboard scene's need -- the slate by its
`data.need`, a provided image/video by `data.src`, a product mock to the
scene's screen need, the scene itself (or a full-bleed ground) to the
take, else the b-roll -- and the revise popover and the context menu
offer "Provide / Replace the <kind>...", which opens the scene's
storyboard dialog scrolled to that need's row with a brief highlight.
Nothing new to persist: the row is the one the board has, the write is
`provideAsset`, and a rebuild casts the new file into the slot.

## The pick applies now: a provided need takes its slot in the built scene

Marc: "you select the new video and hit save storyboard and nothing
changes -- does that make sense?" It did not. Providing a need on a built
film wrote the board and waited for a rebuild; music, by contrast,
played at once. `recastProvidedNeed` (`core/asset-needs.ts`, pure) now
patches the built scene from both provide routes: a swap replaces the
old file wherever it was cast (the b-roll ground, a still, a cut-in, a
provided screen); a first provision takes the slate's or mock's slot
(`castProvidedScreens`), lays the b-roll ground on a film nobody carries
(the generator's own `bg` shape), or cuts in on the need's seconds on a
person film. The composite is assembled from the record on every
request, so Studio shows it on reload; Studio's messages say "in the
scene now" and the dialog closes. A board with no built scene keeps
today's path: the build casts it.

## The dashed block is an open slot: needs still waiting are on the timeline

Marc: after the build there was no place to click for the screen
recording the board asked for -- only the slate image, which is a
component, not media. Rule: every lane block is a slot; dashed = open,
solid = the file is in it; both open the picker. `openNeedsOf` lists the
built film's needs still waiting; the media lane draws a dashed block
per screen / b-roll / drawing in its window on a row under the footage,
the speaker lane a dashed piece per take at its scene, and `laneLayout`
keeps those lanes up for open slots alone. The slate on the canvas and
the block on the lane are two faces of one need. Earlier today: the
popover carries one Replace button that opens THE PICKER in the dialog
(the grid needs room), a pick lands in the built scene at once
(`recastProvidedNeed`), and the sources live under every slot.

## The armed need: Studio points the Recorder at the slot

The Recorder handoff Marc described: click Record with the Recorder,
open the extension, record, stop, and the file replaces the empty spot.
Studio's Recorder source now arms the need (`arm-need`; one record per
tenant, two hours); the popup reads `armed-need` on open and sets Save
to and For to it, with a banner and a "Not this one" that disarms; the
recording that lands through `provide-asset` clears the record and
live-sync reloads the film. Only screen recordings and screenshots can
be armed. Extension zip rebuilt.

## The camera picker: record here, or on your phone

A take's slot now offers the same one-door flow as a screen: Record here
embeds the take page in the picker (`embed=1`: no back-links, and an
`mp-take-attached` postMessage closes the picker and reloads the film),
On your phone shows the take link as a QR drawn on this server
(`core/qr.ts`, byte mode, ECC L, versions 1-20, verified against a
reference decoder; the link carries the tenant token so it is never sent
out to be drawn), and Upload. The header's Record link on the board card
became the same two buttons.

## The board carries its stand-ins: the screen slate is cast when the board is written

Marc, on the 16:9 creator-cut board: scene 5 asks for a speaker and a
screencast but the card and the components show only the speaker. It
was not a blip: on a person film the proof was a need only, cast at
build; on a film nobody carries the writer cast a mock. Now
`castBoardStandIns` runs at every board save (the storyboard-only save
in the pipeline, the surgical revise, the direct board edit) and casts
the screen slate for every open screen need on any grammar; on a person
film `spineForScene` + `retimeSceneWith` turn the need's word anchors
into seconds at speaking pace (the anchors stay on the component for the
take's measured spine), with the creator-cut default window when the
script does not carry the word. `settledMoment` photographs a cut-in
inside its window, so the card shows the slate.

## The recipe: the third axis, a measured cut the writer fills

Marc: the reference films are tight because of their editing, and
generate asks the writer to invent that rhythm from prose every time.
`SPEC-recipes.md`. A recipe (`src/recipes/*.recipe.json`) is the
measured cut of one film with the content removed: identity and suits,
a spine of beats with [min, target, max] seconds and word budgets at
the recipe's pace, repeats, what enters on each beat and how the cutaway
lands; rhythm numbers; the layers' behavior; asks and latitude; and the
motion vocabulary in the assembler's own effect names. `core/recipes.ts`
loads and validates the library, feeds the director a menu (a pinned
recipe implies its grammar), hands the writer the mandatory block and
the scene budget, checks the finished board (warnings beside the brief
locks), and applies the motion to stamps, pills, lower-thirds and
keywords without overriding the writer; a fixed camera marks the scene
so the generator invents no punch-in. `generate` takes `recipe`. Five
recipes measured today from the films Marc sent: the Clay presenter
(presenter-n-things), bigpictureclub's split tour, Lieberman's founder
story with b-roll, Jesani's kinetic claims, Rodin's one-take cards.

## After Marc's first full run of the recipe board: three fixes and a check

Marc recorded the take on his phone and the three screens with the
Recorder on proj_179c8dfa (presenter-n-things, 16:9) and built it.
(1) A 9:16 take on a 16:9 film came through as a zoomed face: the
sanitizer only cropped takes wider than the canvas and left taller ones
to <video>'s object-fit: cover. `reframePad` now pillarboxes a tall take
(scaled to the canvas height, padded on a dark field) and records
`reframed.mode: "pillarbox"`. (2) The Recorder's recording reached the
built scene but the card kept the slate: the provide routes now recast
the BOARD scene too, and the card inlines provided media (a frame one
second into a clip via `ensureMediaPoster`, a still as a data URL) since
the card page is file:// and /assets never loads there. (3) The writer
authored a zoom on a fixed-camera recipe beat: `applyRecipeMotion` now
clears the writer's moves on a fixed beat. The check itself: the recipe
was committed, the board matched its spine, every stamp and lower-third
carried its motion; the take's measured spine stretched two beats past
the recipe's max (the take is the clock, by design).

## The fit is on the footage popover

Marc: "is fit something we can expose on the video component?" It was
already in the component's data (`object_fit`); what was missing was a
switch and an address. The footage popover now carries Fill / Whole,
written through the component PATCH route; a screen cast by the build
gets an id (`screen_<n>`), and a component cast without one (the films
before this) is addressed as `idx:<n>`. Provided screens default to
Whole (#836); providing the same screen again refits an older one.


## Two more recipes: the story ad with no person, and the location hop

Marc sent two films to add to the library. The Gamma story ad (16s, 9x16,
no person, no voice) and the Air ad (50s, 9x16, a founder with a handheld
mic in a new place on every cut).

- **story-ad-idea-beats** is the first recipe on hype-cut, and the first
  with no take: the on-screen line IS the voice (`layers.voice: "type"`,
  `asks.take: "none"`), typed on word by word, one illustrated object per
  beat sliding up under it. Feeling, pain over the object, wordmark
  reveal, product output fanning in, a wordless drift, payoff, end card
  with a pill button. Cut every 2.3s, nothing past 5s. Measured cuts at
  2.0, 4.5, 6.5, 8.5, 10.0, 12.0.
- **presenter-location-hop** is creator-cut. What makes it: the person is
  the constant and the place changes on every cut (so the take is one
  clip per beat, not continuous); each spoken word lands where it is said,
  staggered around the person, and stays until the cut ("scatter"
  captions, no plate); who-it-is-for over animal gag clips, a second
  each; kept outtakes as one-second breathers between sections; screens
  full-frame on the product's name with the words continuing at the
  bottom; a wide shot with URL and wordmark to close. Cut every 2.5s,
  the longest hold 5.5s, 180 wpm.

Nothing in the build changed; the loader validates both, the director's
menu grows by two, the test pins their bands (6-9 and 9-17 scenes) and
their word budgets. The scatter caption style and the per-scene take are
described to the writer in the block; making the assembler lay words
where they are said is the next step if the board asks for it.

## The scatter lane: the recipe's caption style reaches the build

The Air recipe says `captions.style: "scatter"` and, until now, only the
writer read it: the build cast the same plated chest-band lane for every
creator-cut film. Marc: go.

- `captionLane(spine, emphasis, { style })` -- the pipeline passes the
  recipe's `layers.captions.style`. "scatter" groups three words at most
  per phrase (`captionPhrases` takes `maxWords`) and casts the lane with
  `mode: "scatter"`, a shadow instead of a plate, left-aligned, 72px.
- `reel-caption-lane` learned the mode: each phrase gets its own spot
  (eight spots, left and right columns stepping down the frame from 5%
  to 64%), pops in word by word and STAYS; the ninth phrase clears the
  board. The phrase before the running one is marked `--rcl-old`.
- The lane owns the whole frame (scene generator: full-frame slot, no
  `cut_top`); over a cutaway the choreography sets `--mp-cut: 1` on the
  wrapper for the window (`isScatterLane`, scene-assembler) and the
  lane's CSS collapses every spot to the bottom band with only the
  running phrase visible -- the reference keeps the words at the foot of
  a full-frame screen.
- Verified in Chromium over an Air frame with a 2.6-5.2s cut window: the
  words accumulate around the person, the window shows one phrase low,
  everything returns when the person does. The plated lane is untouched.

## The recipe's cut is the edit: no bar grid, no b-roll of the person

Two things the first two Air-recipe boards (proj_421b06e9, proj_f20bd5da)
showed, both fixed in code, not by hand:

- Every person beat carried a `stock_footage` ask describing the person in
  the place ("handheld shot of a man walking ... talking to camera"): the
  writer sourcing "new place" as found footage. `pruneNeedsByRecipe` drops
  a b-roll ask from a beat whose shot is `person` with no cutaway; the gag
  clips on `broll` beats and every other need stay.
- The music's bar grid re-snapped the recipe's cut: one-second audience
  gags came out at 2.08s on a 115 BPM bed. With a recipe pinned the
  storyboard pass does not quantize; the recipe is the measured cut and
  the bed ducks under the voice.
- `checkBoardAgainstRecipe` now holds a scene named for its beat to that
  beat's own range, so the over-long beats are reported by name.

What is NOT fixed by code: the writer over-writes the beats (14 words on a
3.5s promise, 19 on the big picture), so the board runs 59s against a
42-55s recipe. The take is the clock in creator-cut, so the recording
decides; the block's word budgets are the lever, and a trim pass is the
next step if the boards keep running long.

Third board (proj_8147620f), two more, same fix in code: a feature beat's
"location" b-roll ask is dropped too (a beat carries b-roll only when the
recipe says its footage is found: a broll shot or a stock_footage
cutaway); a person beat keeps the person (`holdShotToRecipe` drops the
scene template the writer reached for -- st-photo-close on the big
picture, st-logo-close on the CTA -- since a card would cover the take);
and the writer is no longer handed the music's bar grid when a recipe is
pinned, so the beats are authored in the recipe's seconds.

## The still follows the data: the page learns when the cards were re-shot

Marc recorded a screen with the Recorder; the need flipped to provided,
the board scene was recast (the slate replaced by the recording, cut in
on its words), the card was re-photographed with the recording -- and
Studio kept showing the slate. The cards are shot a few seconds AFTER the
save, and the page's stills are keyed on `updated_at`, which moved at the
save: Studio refreshed, fetched the old still, and never looked again.

- `GET /api/project-version` now carries `cards_shot_at` (the contact
  sheet's mtime). Studio's live sync swaps every draft still's cache key
  in place when it moves -- no re-render, an edit in progress is left
  alone.
- A landed take re-shoots the cards (it never did; a provided screen
  did), and a built board re-shoots too: the board's stills are shown
  wherever the board is, and a need provided after the build must show.

## Record all: two scenes that open with the same words

Marc's film replayed a segment around 30s. Scenes 9 and 10 both open
with "Quotient builds"; `splitByScripts` searched for scene 10's opening
words from the index where scene 9's had just matched, found the same
two words at the same moment, and cut there: scene 9 got a zero-length
window (take_8, 29.32-29.32s) and scene 10 got both lines. The composite
then played scene 9 over an empty clip.

Fix: the next scene's words are searched only after at least half the
previous scene's words have been said, and a window shorter than a
breath counts as not found (proportional fallback). Marc's take was
re-split on the deployed fix.

## Contiguous take windows play through the cut

After the re-split Marc heard a tiny hiccup at 17.9s, the cut between
scenes 5 and 6. "Record all" cuts one file into windows that meet end to
start, so at the cut the preview's camera element is already where the
next window begins; the composite still seeked it there, and seeking a
playing video to its own position stalls it for a few frames -- a small
repeat at every cut. The preview now seeks only when the jump is real
(more than 0.12s: a de-aired gap, a scrub). The render was never affected
(the speaker base is concatenated by ffmpeg).

## The eighth recipe: ask, work, result (the Runway-in-ChatGPT ad)

Marc sent Runway's ad (28.5s, 1x1, no person, no voice of its own) and
said go. `ask-work-result` under canvas-tour: a second of the payoff with
the title, the ask typed in full into the product's chat surface, the
agent's checklist ticking through its tool calls and then the elapsed
time (the honesty beat), the deliverable full frame for nearly half the
film with two claim lines landing one at a time, one CTA line over its
last shot, the wordmark on black. Four lines of type in the whole film;
the lines fade rather than type on. It asks the human for one thing: the
deliverable (a recording or screenshot of the real output, or a generated
clip); the surface is a scripted library mock. Measured cuts at 1.57,
5.93, 10.77, 14.13 and, inside the deliverable, 17.0, 19.0, 22.0, 23.97,
26.67.

## The recipe says how each beat is made; the ninth recipe (Grade)

Marc: "I would like as part of the recipe when it should be motion
graphics vs a screencast." The format only implied it (a cutaway's kind).
Now every beat carries `made`: take | recording | motion | broll |
illustration | type, inferred from the shot when absent (`madeOf`), told
to the writer in the block ("MADE AS: MOTION GRAPHICS -- ... ask the human
for NOTHING on this beat" / "a REAL screen recording the human provides
-- list a screen_recording need ..."), and held by the build
(`holdMadeToRecipe`, in the recipe pass): a motion beat's screen needs
and slates are dropped, a recording beat that forgot to ask gets a
screen_recording need from its purpose. A recording that already landed
is never dropped. All eight recipes now say it beat by beat.

The ninth recipe, `founder-bookends-chapters`, measured from Voicepanel's
Grade film (88.5s, 16x9, five outer cuts): a founder on a couch with a
lower-third and a card beside the head per thing named, all badged on
the turn; the wordmark drawing on white; the promise and "let me show
you how"; two or three chapters of MOTION GRAPHICS on white, each named
by a kicker bottom-left with step dots bottom-right, one surface
building while the voice continues (a change every 4-5s, nothing past
6); back to the founder with a band of customer logos on the proof
line; wordmark and URL. No captions. The chapters ask the human for
nothing. Two small components the recipe names and the library lacks
(a kicker with step dots; a logo band behind the person) degrade to a
stamp and a logo wall until built.

## Two components the Grade recipe names: chapter-kicker, logo-band

Marc: build the two missing components, go. Both are full-frame overlays
that place themselves (a new SELF_PLACING list in the scene generator, z
42 on every layout), and both take the recipe's motion table
(`applyRecipeMotion`: kicker, logo_band).

- `chapter-kicker` {text, step, steps, at, ink, side}: the walkthrough's
  table of contents -- the kicker names the step bottom-left with its
  number, the step dots sit bottom-right, the steps before are filled,
  this one fills a beat after the name lands. Dark ink for a white
  ground, light for a dark one.
- `logo-band` {logos:[{src}|{text}], at, hold, y, speed, plate, ink}: a
  strip of customer logos at the upper third, repeated to fill twice the
  width, drifting left on the timeline (seek-safe), on a translucent
  plate over footage.

Verified in Chromium at 16x9 and 9x16. Type sizes off the larger axis so
a tall frame reads as big as a wide one.

## First board on the Grade recipe (proj_2384e533): three things the build now owns

The chapters came in as motion graphics from the library (quotient-chat,
quotient-campaign, flowchart, each with a cursor) and asked for no
screen; the logo band was cast on the return. Three misses, fixed in the
recipe pass, not the prompt:

- The chapter kicker was not cast. `castChapterKickers`: a beat whose
  `enters` names chapter-kicker gets one from the chapter scenes
  themselves -- the name from the label, the number from its place, the
  count from how many.
- Captions were laid on every scene though the recipe says none. The
  build now honors `captions.style: "none"`: no lane cast, a lane it cast
  earlier dropped.
- Every chapter asked for a camera take. No person on the beat means no
  take ask: `holdMadeToRecipe` drops `camera_video` on any beat whose
  shot is not a person.

Same board, two more, from the cards: chapter 3 (a flowchart, not a
proof surface) and the wordmark reveal were drawn OVER the person, and
the reveal and the close each got a ring where the wordmark belongs.
`holdGroundToRecipe` makes every no-person beat opaque
(`transparent_background: false`); `castWordmarkCards` casts the
logo-close template on a type_card beat that names stamp:wordmark (the
URL from the lines when it also names stamp:url) and drops the ring.
The logo band invented customers (Framer, Linear, Nestle): the recipe
and the component now say only customers the brief names, never
invented ones, and no band when none are named.

Second Grade board (proj_87b44c22): the writer cast the lower-third, the
props, the kickers and the logo-close cards itself this time -- and every
chapter still asked for a take, and none was opaque. Two plumbing gaps:
`storyboardToSaved` dropped `transparent_background` on the way to disk,
and `ensureSpeakerNeeds` (run on every load) re-added a camera_video need
to every scene with lines. The flag is now carried, and an opaque scene
takes no take need (a needed one it carried is withdrawn; a landed take
is kept).

Third Grade board (proj_7b306f5b): the chapters came in right -- opaque,
no asks, a kicker and a scripted mock each. The writer cast tool-window
mocks on the hook and the build turned them into screen_recording asks
with slates over the person. A beat made as the person's take (or as
type) asks for no screen either: `holdMadeToRecipe` drops its screen
needs and slates the way it does for motion graphics.

And the logo band invented customers a second time (Fable, Brightline,
Acme, Nova) despite the instruction. `holdLogoBandToBrief`: a text logo
not present in the brief is dropped, image logos from the tenant's
assets are trusted, a band left with nothing goes.

## "Record here" read as dead on the speaker lane

The need picker opens the booth panel on its own for a camera take, and a
click on a source already open toggled its panel closed -- so the first
"Record here" a person pressed closed the booth (Marc: "the record here
button does not work"). Reproduced locally in Chromium on the built
board. A second click on the open source now keeps it and scrolls it
into view; nothing toggles away.

## The take follows the film's frame

Marc recorded on his laptop for a 16x9 film and got a 1080x1920 take:
the take page's capture canvas was the phone's, fixed portrait, whatever
the film. It now reads the project's canvas once the page loads: a tall
film records 1080x1920 as before, a wide film 1920x1080 (1x1 -> 1080x1080,
4x5 -> 1080x1350), the camera is asked for that size, and on a wide film
the stage is the frame itself, centred, so what you see is what is
recorded. The server's sanitizer then has nothing to reframe.

## The take is the voice; the camera goes off

Marc recorded on his laptop into a BUILT film: the camera stayed lit
after "Use this take", and the scene played his take under the generated
line. Two causes. The build had laid a generated voiceover clip per scene
(vo_scene_<i>) because no take existed yet, and the take route never
removed it: `dropVoiceUnderTakes` now drops every scene's generated clip
once a take lands on it (Studio and the render both read the same
tracks). The embedded booth kept its stream after the attach: the take
page releases the camera the moment the take is in, and Studio unloads
any booth iframe when a dialog closes.

## A pile of props spreads

The sheet-row board's scene 2 ("the sentence splits"): thirteen task
cards popping out of the typed line, and the card showed two -- eleven
were stacked on the second of the two accent spots a plain scene had.
Props past the second now walk a ring of twelve spots around the frame
(sides alternating, the middle band left to the line they orbit).

## ask-work-result: the CTA line rides the result; a ground under the work

The sheet-row board on this recipe asked for a second screen recording
for its CTA beat, and the recipe pass stripped the office footage the row
asked for under the chaos. Two recipe edits, one format word:

- The CTA is not a beat: in the reference the ask of the viewer lands
  over the LAST shot of the deliverable, the same footage continuing. The
  beat is gone; the result beat runs 11-15s and its `enters` carry the
  CTA line at -3s. Band 4-5.
- `ground: "broll"` (new on the format): a beat that is motion graphics
  may still have found footage under it when the brief asks. The work
  beat has it; `pruneNeedsByRecipe` keeps a stock_footage need there and
  the block tells the writer.

Marc, on the row's scene 1: "do the visual notes seem to be connected to
the mock image?" They were not: the notes described a wooden desk and a
lamp and the scene cast only the composer on the brand world. On a
library-built scene the notes are prose; a ground has to be cast. The
ask beat (and the payoff open) now allow the footage ground too.

## Background blur at attach (the real one)

Marc, 2026-09-15: "how easy is it to add a blurry background to the take";
2026-09-20: "let's do the real one." Person matting on the server, per
take, as an option next to the soft look (`core/take-matte.ts`):

- Robust Video Matting (rvm_mobilenetv3, ONNX, CPU through
  onnxruntime-node) sees the sanitized take at a 288px short side and
  gives a soft per-frame alpha; its recurrent states carry frame to frame,
  so no flicker. ffmpeg then blurs the whole frame (boxblur, 8-32px at
  1080 wide by strength) and lays the sharp person back over it through
  the alpha, scaled up with a soft edge; the sound is carried.
- The raw take is KEPT. The blur is a copy beside it (<name>-blur.mp4);
  the take's `source` is the copy, `background.source_raw` the raw, so it
  can be undone or re-run. A failure never blocks the attach: the take
  lands unblurred and the note says why.
- Cost, measured here on four cores: about 85 ms a frame, a 15 s take in
  under a minute. The model (15 MB) is fetched once into
  <dataDir>/_system/models and checked by hash.
- The booth offers it as "Blur the background" (off by default, next to
  Soft look); the attach body carries `background: "blur"`.
- Install note: onnxruntime-node's install script tries to download CUDA
  binaries on Linux x64; `.npmrc` sets `onnxruntime-node-install-cuda=skip`
  so `npm ci` on CI and the droplet stays offline-safe.

Live check on the droplet: the attach with the blur inline held the
request past the proxy's 300 s limit and the connection dropped. The
blur now runs AFTER the attach (`queueTakeBlur`): the take lands at once,
unblurred, the matte runs in the background, and every take, clip and
need that points at the raw file swaps to the blurred copy when it is
done; the save bumps the version so Studio's live sync picks it up and
the cards re-shoot.

Measured live on the droplet: a 14 s take took about five minutes to
matte (two cores, ~600 ms a frame), against under a minute on four
cores here. The take is usable at once; the booth's hint and the attach
note now say "a few minutes". Halving it (every other frame, or a 224px
short side) is the next lever if it matters.

The five minutes had a cause: a canvas take carries a 120 fps timebase
with variable frames, and decoding it as-is duplicated every frame four
times for the model. The matte now runs at most 30 frames a second
(`MATTE_MAX_FPS`), the alpha muxed at the same rate against the original
timeline. Same picture, a quarter of the work.

## 2026-09-20 -- The take as a layer: alpha, and a ground under the person

Marc: "Couldn't you simplify this a little bit and have the background
just be alpha, meaning that it's transparent? ... if the component that's
underneath the speaker video is a video of the product or an image, it
would make the speaker look like it had that as the background." Yes --
and it is one model for blur, footage and stills alike.

- The camera was only ever the BASE: every speaker scene renders
  transparent over it (core/speaker-mode.ts), so nothing could lie under
  the person. The matte (core/take-matte.ts) now also writes
  `<name>-alpha.webm` -- the person on a transparent frame (VP9 with
  alpha, the one alpha video Chromium plays; ffmpeg decodes it through
  libvpx). One matte pass feeds both copies; the blur stays the default
  room when nothing lies under the person.
- `core/speaker-layer.ts`: a built person-film scene with a GROUND -- a
  full-stage clip, still or mock that holds the whole beat -- carries the
  take INSIDE the scene: a `video` component on the `speaker-alpha` token,
  cast right over the ground (z 1 / z 2) and under every graphic. The
  compositing rule reads it: such a scene renders OPAQUE, so the base is
  not doubled underneath. The board's `transparent_background` is never
  touched, so the take need stays open on it.
- Cast in two places: the pipeline after the build (a person film's scenes
  with a ground) and the take route at attach (boards built before the
  rule). The attach then asks the matte for the alpha copy whenever a
  scene carries the layer; the blur toggle keeps asking for the blur.
- Resolution everywhere the token can be seen: preview, composite,
  thumbnail and cards bind the token to this scene's alpha copy at the
  take's trim (`speakerClipForScene` now carries `alpha`); the render
  resolves it to the file before the worker; with no alpha copy yet the
  token falls back to the plain take (the person shows, the ground waits),
  and with no take at all the layer is left out (a black window would
  bury the ground). The `video` component honours `start_at`.
- The render workers keep the alpha: a `.webm` source is extracted as
  WebP (alpha kept, ~40 KB a frame at 1080x1920) through the libvpx
  decoder -- the native vp9 decoder drops the alpha plane; the frame
  cache key carries the format. Studio treats the alpha copy as the
  speaker (synced to the speaker clock, never listed as a media file).
- Verified here: Chromium composites a VP9 alpha WebM over a page
  background (a red page showed through the transparent corner); a 3 s
  slice matted to an alpha copy in 27 s on four cores; a one-scene film
  with a test-pattern ground, the alpha take and a lower third rendered
  through the speaker pipeline with the person over the pattern.
- Not done: Safari cannot play VP9 alpha (it wants HEVC with alpha); the
  Studio preview there shows the plain take over the ground. A light
  wrap on the matte's edge is the next lever if the halo shows on bright
  grounds.

## 2026-09-20 -- The speaker is a component: room, blur or alpha

Marc, on the alpha layer shipped this morning: "I thought we were going
to be able to choose background of blur or alpha ... make speaker track
be something that is only shown via a video component. By moving it to
the component it means we can put anything behind it, so we never have
to have an explicit replace-with-clip for the background." His model is
cleaner than the ground-detection shortcut, and it is now the model.

- Every speaker scene carries ONE `video` component on the `speaker`
  token (`speaker_layer: true`) with `data.background`: `room` (the raw
  take), `blur` (the blurred copy), `alpha` (the person cut out). Room
  and blur keep the fast path: the camera is the ffmpeg base under a
  transparent scene and the component draws nothing. Alpha plays the
  take's alpha copy INSIDE the scene at the component's place in the
  stack and the scene renders opaque -- whatever lies under it (a mock,
  footage, a still, the brand colour) is the room behind the person.
- The pipeline casts the component on every built scene over the camera
  of a person film: alpha over a ground (found footage, a still, a mock
  holding the whole beat), room otherwise. The take attach casts it on a
  film built before the rule and writes the booth's choice on it.
- The copies are made on request, never during recording, and once per
  take: the booth's choice (Room / Blur / Alpha, defaulting to the
  scene's setting) or Studio's Background row on the take's card
  (`POST /api/speaker-background {scene_index, background}`) queues the
  matte for the copy the setting lacks; the scene shows the raw take
  until it lands, a few minutes for a 15 s take on the server. Flipping
  a setting whose copy exists is instant. Takes recorded before today
  get their copies the same way -- no re-recording.
- The take record keeps `source` as the RAW take and carries `blur` and
  `alpha` urls (older takes stored the blurred copy as the source with
  the raw at `background.source_raw`; `takeCopies` reads both shapes).
  `syncSpeakerClips` points each clip of the speaker track at the copy
  its scene wants (the blurred copy as the base under a blur scene, the
  raw take otherwise, the alpha copy carried on the clip); `activeTake`
  matches a clip through any of the take's files. One matte job per file
  at a time; a copy asked for while it ran is queued when it ends.
- Verified here: the three settings through the built assembler (room and
  blur draw nothing over the underlay; alpha binds the alpha copy at the
  trim and the scene is opaque); the one-scene test film still renders
  the person over the pattern; the full suite green.

## 2026-09-20 -- One rule: a video component on the speaker token

Marc: "if the video component had the ability to play source speaker or
a file, you wouldn't need a special speaker component ... add position
and size fields and you have lots of control. Does that collapse some
concepts?" It does, and it is mostly deletion.

- The marker flag (`speaker_layer`) is gone from new data (still read).
  A `video` component whose `src` is `speaker` is the person -- any
  position, size, shape (`rectangle|rounded|circle`), any place in the
  stack, any number of them. `background` room|blur|alpha picks the copy.
- The camera base is an optimisation, not a concept: `speakerUsesBase`
  (one full-frame speaker on room or blur with nothing under it) keeps
  the fast path; anything else -- alpha, a ground, a corner bubble, a
  second speaker -- draws where it sits and the scene renders opaque.
  The render no longer rewrites the component's data: the worker binds
  the token at assembly, handed the scene's alpha copy at its trim, so
  the compositing rule reads the same data everywhere.
- Inspect: the cast row says "speaker"; background and shape are
  choices; a "place" preset writes the wrapper position (full frame or a
  circle bubble in a corner, about a fifth of the frame). The route
  behind the background choice is unchanged.
- Kept apart on purpose: the speaker TRACK (the take's audio, trims,
  word timings, the base) is the film's clock and voice; the component
  is only the picture. Legacy `pip_source: "speaker"` on screencast
  frames and generated `<video src="speaker">` bubbles keep their paths.
- Not yet: the pipeline still casts screencast scenes with the PiP
  property; a screencast board arriving as two video components (the
  recording as the ground, the speaker as a corner bubble) is the next
  step, once the hand-laid test film proves the combinations.
- Known limit: the copy is chosen per SCENE (the clip the speaker track
  plays there), so two speaker components in one scene share it -- a
  room and a blur speaker side by side both show the scene's clip.
  Alpha is per component (its own copy). Verified here through the
  built assembler: seven stacks (full room/blur on the base, full alpha,
  alpha over a ground, a room and an alpha circle over a screencast, two
  speakers) bind the file and the trim each one should.

## 2026-09-20 -- Sharper takes: the recorder's bitrate, the alpha copy's quality

Marc: "the camera quality on the laptop camera seems to be of low
quality. Is that normal?" Partly. The booth created its MediaRecorder
without a bitrate, so the browser's default (near 2.5 Mbps) smeared hair
and skin at 1080p; it now asks for 8 Mbps video and 128 kbps audio. The
alpha copy was encoded at crf 32 / cpu-used 5 for speed and read soft on
the cut-out scenes; crf 24 / cpu-used 4 costs no time (measured here:
the same 17 s on a 3 s slice, the file 1.7x larger). The soft look
(temporal denoise) stays a per-take choice, on by default -- turn it off
for a sharper take. Light on the face beats any setting.

## 2026-09-21 -- One Recorder session, both pieces

Marc recorded scene 7's page with the Recorder's sound and camera on and
asked what should happen. Nothing useful did: the armed-slot path took
the tab video for the need and dropped the camera file (it was only used
on the Recorder's new-project path). Now, for a screen-recording need on
a person film, the camera file beside the tab recording (sent as
`camera_url`, or found as `camera-<stamp>` next to `recording-<stamp>`)
is attached as the scene's take through `attachTakeToScene` -- the body
of `POST /api/take`, extracted so both routes share it: sanitize, prime
the words, face, de-air, re-time, drop the generated voice, the speaker
component's background (alpha over the page), the matte. The extension
(0.33.1) sends `camera_url`; older installs are covered by the sibling
lookup. Record the tab with the mic and camera on, and the scene gets
the page and you, cut out in front of it, in one go.
- The Recorder's camera now records like the booth: 1080p at 30 fps,
  8 Mbps video, 128 kbps audio (was 720p at 2.5 Mbps -- soft and dark
  as a take next to a booth take, measured on scene 7). Extension 0.33.2.
- Measured live the same night: Marc re-recorded scene 7 with the new
  extension and it became a scene 8 with two screencast frames. The
  popup caches the armed slot into settings when it opens; a slot armed
  in Studio after that was invisible to the recorder, and the take went
  the append route (into the library). The extension (0.33.3) now asks
  the server for the armed slot at stop -- a live arm wins over the
  cache -- and a recording for a project lands in that project. The
  append route casts the new scene in the component model too: the tab
  recording as the ground, a circle speaker component bottom-right, the
  camera file attached as the scene's take.

## 2026-09-21 -- From the naano launch film: motion blur on type, two props, a tenth recipe

Marc sent a 30 s launch film made in HyperFrames (naano, on X) and asked
what to take from it. It is the same stack as ours (HTML, CSS, JS to
frames); the gap was craft. Four of the seven takeaways, shipped:
- **Motion blur on kinetic type** (`kinetic-text`, `data.blur`, default
  on): a word in flight streaks along its own axis (one SVG
  `feGaussianBlur` per word, its vertical deviation tweened to zero with
  the climb, the filter dropped on landing so the line renders crisp and
  costs nothing); the smear-up exit blurs the leaving words. This is most
  of why the naano type reads as After Effects and ours read as a
  transform tween.
- **`checklist-toggles`** (props): a feature as rows (icon, label, switch)
  sliding into a stack of white pill cards, each switch flipping to the
  accent color at its own `at` -- a word anchor -- else on an interval.
  Rows size themselves to the box; a long label shrinks its row before it
  clips; `theme: dark` for a dark ground.
- **`card-fan`** (props): a group as three to six cards (image or initials
  avatar, label, sublabel) spreading into a 3D arc from below, a slow yaw
  while it holds, an optional `focus` card that comes forward. Sized to
  the box; deterministic poses, no Math.random.
- **`launch-what-if-features`** (hype-cut, 16x9, 26-34 s): the cut of the
  naano film with its content removed. Hook question in type that climbs
  in; one or two "what if" wishes over an object each; the wordmark;
  three features as one moving object each (the checklist, the fan, the
  product's surface); the proof on a surface with real numbers; URL pill
  and cursor to close. The beat notes name the two props by component
  type so the writer casts the catalog entry.
- `applyRecipeMotion`: a recipe's `keyword.in` of `type-on`/`assemble`
  and `keyword.out` of `smear-up` are the type's own entrances, not
  assembler effects -- they now land on the kinetic-text `data`
  (`entrance`, `exit`) when the writer set none. The two props take the
  recipe's `checklist`/`cards` elements (a cut: they animate themselves).
- Both props are excluded from the phone zoom (they size to their box).
Left for later, from the same list: perspective tilt on mocks, the call
and URL pills as props, a sky world.

## 2026-09-21 -- The card ring: the turn is the feature

Marc: the beat he liked in the naano film is not a fan, it is a ring --
photo cards standing on a circle, the whole ring turning, the card
nearest the camera biggest and sharpest, the far ones small behind
(frames 12.4-15.7 s). `card-fan` gains `layout: "ring"`: slots on a
circle (`rotateY(a) translateZ(R) rotateY(-a)`, so every card faces the
camera as in the video), `turn` degrees across the beat at a constant
rate (or `speed` in deg/s), `start`, `radius`, `tilt` (seen from slightly
above), `collapse_at` (the cards shrink away one by one). Parameters, not
a script: the rotation is the component's own timeline.
- Two things measured on the way. GSAP's `seek()` suppresses callbacks,
  so an `onUpdate`-driven ring froze under the capture's frame seeking
  (the proxy value moved, the styles did not). The ring is now ONE custom
  property (`--cf-rot`) tweened on the stage; each slot's transform,
  scale, opacity and depth blur are CSS `calc()`/`cos()` of it, so a seek
  renders it. And the assembler's safety rule (`.mp-component * {
  max-width: 100% }`) collapsed a card inside a zero-width slot to 0 px:
  the slot now carries the card's size.


## 2026-09-21 -- The cast is set on the board, deterministically

Putting the ring on scene 6 of the naano test board took a paragraph of
feedback and a writer call for what is a data edit: the update tool's
scene edit took lines only (label, purpose, notes, duration), and Studio
Inspect edits built scenes. The update tool's `storyboard.scenes[]` now
takes `components` -- the whole cast in stack order, each `{type, data,
position?, z_index?, enter?, exit?, anchors?}` (`StoryboardComponent` in
types.ts) -- and `scene_template` (set one, or null to drop it). Omit
`components` to keep the cast, pass `[]` to clear it; a cast set on a
templated scene drops the template unless one is passed in the same edit
(a template covers the cast). An appended scene takes a cast too. The
cards re-photograph after the edit as before. Test:
`update-board-cast.test.ts`, against the in-process MCP server.

## 2026-09-21 -- Two props from the naano film: the call pill and the URL pill

Marc's pick 5. Two moments the film makes physical: an invitation as an
incoming call, and the close as a link you click.
- **`call-pill`** (props): a dark bar (white on `theme: light`) with an
  icon, a line that types on word by word (`type_at`, `word_interval` or
  `word_times`, *stars* for the accent word) and the two round buttons,
  decline and accept. `answer` presses one at `answer_at`: a press, a
  ring, the other button dims; `answered_text` swaps the line after an
  accept ("Joined the conversation"); a decline takes the pill away. The
  bar sizes to its box. Words are laid out from the first frame and only
  revealed (visibility), so a late font swap cannot clip the line, and
  the text never yields to the buttons (a shrinkable flex child hides its
  overflow from scrollWidth; measured: "got answered" clipped).
- **sticker-prop `kind: "url"`**: the address as a glassy pill (translucent
  white, hairline, inner highlight, arrow), rising in with a smear and
  breathing; `cursor` (default on) brings a cursor from bottom-right to
  click it at `click_at` -- the pill presses, a ring pulses. `ink: dark`
  for a light ground. Sized to its box: a close-beat pill is the subject
  of its corner, not seasoning. Uses the shared cursor helpers;
  cursor-performer remains the way to thread one hand across scenes.
- The launch recipe's beat notes name both by component type.

## 2026-09-21 -- The sky world

Marc's pick 6 from the naano film, a net new world beside light, dark,
paper and plain: cumulus clouds drifting slowly on a sky in the brand
color, type floating in it, the product on white cards inside it.
- `deriveWorld`: `visual_system.world: "sky"` (pin) or the prose keyword
  ("sky", "clouds") lands on `sky-backdrop`; a dark-theme world (white
  type on the color); `surface.tone` is the palette's primary (the sky),
  `surface.intensity` the cloud density (0.35; "overcast"/"cloudy" 0.6).
  `worldBackground` returns the sky color; the prompt block says ONE SKY
  and names the materials (white cards: the mocks and the props).
- `sky-backdrop` (effects): the sky as a vertical gradient of the primary
  (deeper at the top, lighter at the horizon), clouds drawn from the
  world seed -- shaded puffs, turbulence edges, a soft halo -- in slots
  that keep the upper corners and peek in at the bottom edge, never the
  middle band or the lower third (a white pill on a white cloud is
  invisible; measured on the first probe). Drift is clocked to film time
  (`time_offset`), wrapped, with parallax by size. `clouds` takes sprite
  URLs from the brand kit in place of the drawn clouds (the photographic
  upgrade, when a tenant has them). Nothing random, no wall clock.
- Wired everywhere a backdrop is known: the generator's backdrop-cast
  list and world injection (density rides in), the builder's backdrop
  set, the assembler's backdrop types and travel-safe list, the director's
  world picks, the tool enums and instructions, SPEC-world's worlds list.

## 2026-09-21 -- The pose arrival: any component can come in tilted and settle

Marc's pick 3 from the naano film, on the wrapper for every component
rather than on one mock: `pose` already held the standing 3D tilt
(`rotate_x`, `rotate_y`, a `gsap.set` on the wrapper with perspective).
It now takes `from` (the pose the object arrives in, plus a `scale`),
`duration` (1.2 s), `at` (default: the component's entrance) and `ease`
(power3.out), and the assembler tweens the wrapper from the one to the
other. With `floor` (default on when `from` is set) a soft drop shadow
under the object tightens as it lands -- what reads as an object over a
surface rather than a rotated rectangle. The naano landing page is a
browser-frame with `pose: { from: { rotate_x: 30, rotate_y: -14, scale:
0.94 }, duration: 1.4 }`; the same fields work on a dashboard, a
screenshot, a card. Pose stays the object; the camera stays the scene.
- The board's `pose` rides through the build (the generator passed
  position, anchors, enter and exit but dropped it), through the update
  tool's board cast and the built-scene component edit (`poseObject`
  shared by both), and `StoryboardComponent` names it.

## 2026-09-21 -- The world pin lands with a board edit; the big clouds hang from the top

Proving the three naano features on the test board: `update` with
`world: "sky"` beside a `storyboard.scenes` edit did nothing to the
world -- the board branch returned before the project-level edits. The
pin is now `applyWorldPin`, shared by both branches, and the board edit's
reply carries the new world. And on the board the line at the top of
scene 2 ran into the upper cloud (the two big clouds sat at 4-34% of the
height): they now hang from the top edge, cut by it as in the film, and
end by about 18%, so a line at the top stays clear.

## 2026-09-21 -- An empty surface is dropped

Proving the naano features on the test board: the writer put an empty
white browser-frame under scenes 5 to 9 (`content_html` a blank div)
and a number-counter-row with no data on the proof -- a white rectangle
and an empty slot on the film. `holdEmptySurfaces` (recipes.ts, run on
every board after the recipe holds) drops a browser-frame whose content
has no text, image or screenshot, and a number-counter-row or
dashboard-kpi with no figures, when the scene keeps something else; a
scene with nothing else keeps its window so the gates report it rather
than the board going blank. The launch recipe's feature notes now say
ALONE on the world, no window, and the proof note says the figures must
be filled in.

## 2026-09-21 -- Photographic clouds: cutouts in the kit become the sky's sprites

Two cloud cutouts minted with generate_clip mode='cutout' (Veo, keyed
off a green ground) into the tenant's kit; `deriveWorld` now resolves
every kit image named cloud-*.png into `surface.sprites` and the
generator passes them as the backdrop's `clouds`, so the drawn puffs
give way to photographs -- the same move as the paper world's tooth.
Measured: one of the two clips came back as a cloud bank cut by the
frame (a hard bottom edge), unusable as a sprite; the prompt must ask
for a single cloud with sky all around it.

## 2026-09-21 -- From the rendered test film: clouds in the corners, the URL-pill close stands

The first render of the naano test board (proj_ff9e68e4, 32 s) proved
the motion -- the blurred climb, the call pill typing on, the toggles,
the ring turning, the arrival -- and showed three things. (1) A title
line at the top measured white-on-white where it crossed a hanging
cloud, and the repair flipped its ink to dark on the blue: the two big
clouds now keep to the corners (the centre of the top band, about 24-76%
of the width, stays clear). (2) The recipe re-cast the dark logo-close
template over a close that already carried the URL pill: a sticker-prop
kind "url" on the close now counts as cast, and the recipe's close note
says the wordmark card only when the brief asks for it. (3) dashboard-kpi
renders small in a big box (its own 1100 px cap); the proof beat uses
number-counter-row on the test board, and the mock is a follow-up. Also
seen: the two wish beats carry generated illustrations as full-frame
grounds from before the world switch, which cover the sky -- on a sky
world an illustration should be an object on the sky, not a ground.

## 2026-09-21 -- The recipe's voice, objects on the sky, the mock fills its box, templates on the sky

Four follow-ups from the rendered naano test film, Marc's "voice: 1, and
2-4":
- **The recipe's voice wins over the grammar's.** A recipe measured from a
  voiced film (`layers.voice: "voiceover"`) puts a narrator on a grammar
  whose contract says "text is the voiceover" (hype-cut inherits it from
  tempo-cut). `recipeWantsVoice` (storyboard-builder.ts): the writer gets
  a narrator block after the recipe block -- every scene carries
  voiceover_text, the type shows the key words -- and the pipeline's
  voiceover strip skips the film and turns TTS on unless the caller said
  otherwise. Measured: the launch recipe on hype-cut came back silent.
- **On the sky world a still is an object, not a ground.** The hero-image
  enrichment asks for ONE object on a plain green field (`cutout`), keys
  it to alpha with the generate_clip cutout keyer (`keyStillToCutout`,
  factored out of `processClipToCutout`), and the generator sets it in the
  middle band over the sky at 46% with no darkening overlay, the sky
  staying. Measured: two wish beats went black under generated stills.
- **dashboard-kpi fills its box.** Designed at 1100 px with fixed-pixel
  type, it sat at 75% of a 1460 px slot; it now zooms to the box it was
  given, up to 1.8x, never past its height.
- **Template scenes on the sky sit on the sky.** The reveal and the close
  (st-logo-close) dropped to dark webgl ribbons in a sky film; on the sky
  world the injected z0 backdrop is the sky-backdrop with the world's
  data, the wordmark in white on the brand color.

## 2026-09-21 -- The voiced test film: three more holds

The first voiced launch film (proj_d8a2d6a7, 46.5 s): the narrator is
there on every beat, the reveal sits on the sky, the props stand alone.
Three things it showed. (1) A bottom-band caption over the low cloud
peeking in at the centre measured white-on-white and had its ink flipped
dark, like the top line before it: the low cloud keeps to a corner too.
(2) The writer labeled the feature beats "Feature 1/2/3" instead of
naming the roles, so `roleOfLabel` matched none of them -- no hold, no
motion, and a screen-recording slate shipped on a motion-graphics beat.
A numbered family label now maps to the N-th role sharing that stem.
(3) The in-house illustration draw runs only on person films, so a
hype-cut wish beat asking for its object got nothing: on the sky world
an illustration need becomes the scene's hero_image and rides the cutout
path on any grammar. Also measured: the voice is the clock, and the
writer's 15-word line on a 3.5 s beat doubled the beat (28 s board,
42.5 s film); the voice block now says so and holds the writer to the
beat's word budget.

## 2026-09-21 -- A clip, not the speaker: a live-action moment on one scene of any film

The "So... What Worked?" brief is a sketch: a founder's two-second line
on camera, a silent marketer, the screen and the music carrying the
rest. That is hype-cut's rhythm with one live-action beat, and the take
machinery only served films a person carries. The rare path, added
beside the norm: a `camera_video` need with `use: "clip"`
(`isClipNeed`, `ensureClipNeed`, core/take-needs.ts). The `take` tool
takes `as: "clip"` (the default on a film no person carries; needs a
scene_index) and puts the need on the scene; the same booth records it
(no room/blur/alpha choice -- the page says it is a clip on the scene);
`POST /api/take` routes a clip need, or any scene of a non-person film,
to `attachClipToScene`: the file lands as a `video` component on that
scene (the need's position, else the whole frame, cover), the need flips
to provided, a scene shorter than the clip grows to it, the take job's
waiter is released -- and nothing about the speaker runs: no speaker
track, matte, words or re-time. The writer may ask for one ("ANY FILM
for a LIVE-ACTION CAMEO", never stock footage of "a founder"); the
recipe's take hold leaves it alone; Studio lists it as a camera clip on
the scene with the booth, phone and upload sources, on the media lane.
- The board shows the clip: an open clip need casts a slate like a screen
  need ("Live-action clip needed -- record it in Studio"), and the card
  draws the head-and-shoulders outline labeled CAMEO ON CAMERA under the
  scene's graphics on any grammar (measured live, proj_45e6d1bb: a hook
  with only a clip need photographed as an empty codegen frame -- "there
  doesn't seem to be any speaker placeholder").
- On a film no person carries a camera ask IS a clip: the writer listed
  the sketch's three cameos as camera_video needs and wrote no use
  (measured live, proj_09b6d0cb); `normalizeClipNeeds` marks them at the
  board stand-ins pass, `ensureClipNeed` converts a writer's own camera
  ask instead of doubling it, and the take tool's clip branch casts the
  slate and re-shoots the cards.
- The clip landed, the cards went black (measured live, proj_09b6d0cb:
  three AI cameos attached, scenes 1 and 9 photographed as pure black).
  Three faults, one arc. The card shooter swapped the clip for its poster
  on a staged copy and then handed the authored builder the pre-swap list
  -- the file page shot a `<video>` with no source (`stageProvidedMedia`,
  exported, is now the one list the builder gets). The builder treated the
  clip as a cut-in proof: plated white, framed on a region of the tall
  frame (a 9x16 pillarbox on a 4x5 card) and layered over the caption. A
  clip (`data.clip`) on a film no person carries is now the scene's
  PICTURE: the media-backdrop slot, full-bleed, cover, under the type,
  exactly as b-roll -- over a speaker it stays a cutaway (the person is
  the picture there). And the slate the board cast for the need stayed
  under the clip: `attachClipToScene` clears it on the board and the
  built scene when the clip arrives.

## 2026-09-21 -- What is in the slot: View on a provided need

Marc, on the sketch board with three AI cameos attached: "I kind of wanted
to watch the videos that have been generated and I couldn't inside the
storyboard... when something gets uploaded, we can still see what the hell
we put in there." A provided need's row (the scene card and the popover's
need row) now leads with View: the panel under the row plays the file
itself -- a clip or recording as a video with controls and sound, a still
as an image -- with its file name, folding away on a second click or
Close. The path is the need's own; the token rides along for the asset
route. Replace, Re-record and the rest stay beside it.

## 2026-09-21 -- The clip's sound: a cameo's line reaches the mix

The rendered sketch (proj_09b6d0cb, three AI cameos on scenes 1, 2 and 9)
had music and no "So, what worked?": the mixer only knew the project's
tracks, and a clip on a scene is a component. Each `video` component with
`data.clip` is now a voice-level track in the final mix -- at its scene's
film start (transitions included) plus its cut-in, from its own
`start_at`, cut to the scene so it never spills into the next -- and the
bed ducks under it exactly as under narration (`clipAudioTracks`,
`duckUnderClips`, core/render.ts, on both render paths). The mixer takes a
per-track `duration` (the cut, and the ducking window without a probe).
The mix runs when clips alone exist, with no project tracks. Verified on
the mixer directly: the CMO's line at 4.1 s with the clip placed at 1 s,
gone when the cut lands before it.
- The board's own no survives a rebuild. Two edits made on the built film
  vanished on the next build (measured live, proj_09b6d0cb): the music
  bed removed and the board's mood set to none came back as the
  treatment's driving track, and the hard cut into the marketer's line
  went back to the render's default white dissolve. The pipeline now
  reads `storyboard.audio.music_mood === "none"` as the same no as the
  music choice; a scene's `transition_in` lives on the board
  (`StoryboardScene`, the update tool's scene edit) and rides through the
  builder INCLUDING "none" (`boardTransition`), which the two builder
  paths used to drop as "no transition" -- and the render then inserted
  its crossfade.
- ...and the board's mood outlives the build: the full build wrote the
  board back from the writer's draft with the treatment's mood, so the
  "none" the update tool had set read "driving" again after one rebuild.
  The mood read at the start of the build is what is written back.
- ...and the cut is carried on the save: `storyboardToSaved` wrote the
  board back without `transition_in` (the same omission scene_template
  and camera_moves had before it), so a hard cut set on the board built
  once and was gone from the board on the next save. The board's mood
  now rides on the build options (`boardMusicMood`): the unified pipeline
  saves a fresh project object, which is why reading it off the project
  never saw the board's none.
- The clip keeps its whole picture. The take sanitizer crops a take wider
  than the frame and PILLARBOXES one taller (right for a speaker's head),
  and the clip path passed the canvas through -- so every 9:16 Veo cameo
  on the 4:5 sketch shipped with 140px bars baked into the file (Marc:
  "these veo clips did not fill the full screen"). A clip is sanitized
  without a canvas now (rotation, loudness); the video component's cover
  fit frames it at render.

## 2026-09-22 -- The storm: she comes apart while the tools multiply

Marc, on the sketch: the montage should be funny -- "flashes of her
getting progressively more flustered... and overlaid on top of that all
these screens flashing by or rotating in a circle... making five screens
look like a hundred", then a cartoon narrator's "Four days later" before
she delivers. Two props:
- `tool-storm`: the five tools as lightweight window cards (colour, mark,
  the shape of the surface; no cursors, no figures) over the person. Three
  modes escalate: fly (one by one from the sides, stacking), ring (they
  circle her, the same five coming round), storm (a blizzard crossing on
  their own lines with white flashes). Every position is a function of
  the card's index. The storm's crossings are two tweens per card at
  positive positions -- a negative position means "from the end" to
  GSAP, which emptied the first probe.
- `time-card`: ornate script on a painted sky with a slow push -- a parody
  of the form, nothing borrowed -- for a one-line read-over. The script
  face is fetched from Google Fonts the way the kit's own faces are.
Both are self-placing full-stage props, never phone-zoomed. The narrator
line ("Four days later..." with a French accent) is made with the
instruction-following TTS and placed on the audio track at the card.
- A track a person put on the film by hand outlives a rebuild. The
  unified pipeline starts the film's audio from nothing, so the narrator
  line placed with the audio tool was gone after the next build. Tracks
  that are not the build's own (`music_bed`, `vo_*`) are read at the
  start of the build (`handAddedTracks`, on the options as
  `keptAudioTracks`) and put back once the build's audio is assembled.
- The board's cut is the cut. Two storm beats came back blur-crossfade
  on a rebuild while the board said none, twice, from somewhere in the
  build the board does not own. After the build, every scene the board
  has a transition for (none included) gets it back.

## 2026-09-22 -- A sound-effect library: the house set is synthesized, the free shelf is CC0

Marc, after the first cut of the sketch went out with nothing but a
narrator line: "I don't know of any library for sound effects... maybe we
should start building a library." Every free catalogue wants an API key
and every good one wants a subscription, so the library starts with
sounds we MAKE.
- `audio/foley.ts`: fourteen effects synthesized from noise and sine
  partials shaped by envelopes and a state-variable filter -- whooshes
  (soft, fast), a whirr loop, tick, click, a keyboard burst, pop, thud,
  paper drop, ding, swell, riser, deflate, camera shutter. Seeded PRNG,
  never the platform's: the same id is the same sound on every machine.
  Peak-normalized to a common level, faded at both ends so the mixer can
  start one anywhere. Minted into `_system/sfx` on first use (or first
  request for a preview), so a fresh server has the shelf with no deploy
  step and no files in the repo. Auditioned by spectrogram, which is how
  the first pass was caught: one bandpass left the whooshes reading as
  broadband hiss, so they cascade two and roll off the top -- air moving,
  not noise.
- `audio/sfx.ts`: the shelves. The house set is always there; Freesound is
  searched ONLY for Creative Commons 0 (public domain, no attribution,
  safe in a paid ad), with the licence in the query rather than a
  post-filter, and a second check before anything is cached. It needs a
  free FREESOUND_API_KEY -- no subscription -- and without one the shelf
  is simply absent.
- The `audio` tool lists them (`action: "search_sfx"`) and places one by
  id (`track.sfx`): the file is copied into the project's assets and
  becomes the track's source. Studio has `/api/sfx-options` and the house
  files are served for preview. An effect placed this way is the person's,
  so it rides through a rebuild like any hand-added track.
- ...and the audio tool's `track` was required by the schema, so neither
  search action could be called at all (measured live: the first
  `search_sfx` came back a validation error naming `track`). It is
  optional now, with one guard before the branches that write.
- Room tone joins the set. The scored sketch had four seconds of ABSOLUTE
  silence under its close (-180 dB, measured on the render): a film with
  dialogue and effects and then nothing reads as broken audio, not as a
  quiet moment. `room-tone` is a loopable four seconds of low-mid air that
  breathes slightly, laid under a whole film at a level nobody notices
  until it is missing.

## 2026-09-22 -- Duplicate a project: copy it before you try something

Marc wanted a shorter cut of a film he liked, without risking the film he
liked. There was no copy tool, so the copy was hand-assembled: create a
project, POST all twelve built scenes, copy the music track, copy the
board, flip the status. Two of those five steps were wrong -- the render
refused because the copy had no storyboard, and the board arrived with 14
scenes where the built film had 12, so a later rebuild of that copy would
not have matched what was watched. "I guess we dont have a copy or
duplicate function/tool?"
`duplicateProject` (persistence/project.ts) copies the project DIRECTORY --
scenes, storyboard, audio, takes, assets, board cards -- so the copy
renders exactly what the original renders. Then a new id and name, and
every mention of the old id inside the record re-pointed at the new one
(a whole-record replace: the id is a long unique token, and this catches
the asset URLs, take sources and clip srcs that a field-by-field copy
forgets -- the files came along, so the paths must follow). The RENDER is
not inherited: output/ stays behind, the render flags are cleared, and a
"rendered" project copies as "generated", because a copy has never been
rendered. `include_output: true` keeps the mp4 for an archive copy.
Reachable as `create` with `copy_of` (and an optional new `name`), and as
`POST /api/projects/{tenant}/{project}/duplicate` for Studio.
- ...and `format` is optional when copying: a copy takes the original's
  format, and the tool demanded one on the first live call.

## 2026-09-22 -- A task can be PICKED UP, not only finished

The campaign mock could only complete a task, so a film could show work
landing but never work starting. Marc, restructuring the call film: the
agent should "quickly move to the tasks tab... and then each one of those
need to move into like in progress status", and only later, after the
posts and the blog exist, come back so each task "has each task item,
check, check, check, all done". That is two beats, and the component had
one. `start-task {index, label?}` (quotient-campaign): the row's ring
half-fills in the brand colour and its chip reads "In progress";
`complete-task` clears that state on its way to the green check, so the
same row can start in one scene and finish in another.
- ...and then the tasks view was rebuilt to group by status, the way the
  product does. Marc sent the real screen beside the mock: the product
  splits tasks into sections -- In review, In progress, To-do -- each with
  its own header, icon and count, and moving a task moves it between
  sections. The mock had one hardcoded "To-do" group and said the status
  in a chip. Now: `status` on a task ('todo' default, 'in_progress',
  'in_review', 'done'), sections in that order (Completed first, To-do
  last), a section with nothing in it is not drawn, and the rings are the
  product's own (dashed grey, blue radio, purple half, green check). The
  Chat column goes; the product shows five.
  `set-task-status {index, status}` moves a task, with `start-task` and
  `complete-task` as the named aliases. Because the renderer SEEKS the
  timeline, a row cannot be reparented at play time: every row a task will
  ever occupy is built up front, one per (task, status) the script visits,
  and the timeline only opens one and closes another. Counts and the
  Completed n/N follow each move.
- ...and a section's height is never animated. Tweening it to `auto`
  measures the section while its FIRST row is still opening and then locks
  that value, so the rows that land after it sit inside a box too short for
  them. It only shows when the film PLAYS: a seek re-measures at the
  moment it renders, so every rendered frame looked right while Studio's
  preview cut the list off mid-row (Marc, on scenes 7 and 11: "you're kind
  of cutting off the bottom there"). A section is now simply in the
  layout or not (`is-empty`), and only the rows animate their height.
  Worth keeping as a rule: a component checked by seeking alone is not
  checked -- play it.

## Voice only on an unbuilt board (Oct 13)

Marc recorded voice only on Your Old Leads Aren't Dead, a board with no
built scenes, and "Use this take" answered "Could not attach your voice
(400): scene is required": `POST /api/voice-line?scene=` and
`recordSceneVoice` looked only at built scenes. A board scene is enough
now: the recording is kept as the board scene's `voice_take` (what a
performance is made from, `scene-performance.ts` reads it from the board)
and nothing plays until the film is built, so no line is attached and the
fit is a no-op.

## A voice-only recording shows on the board (Oct 13)

After the voice landed on the unbuilt board, the scene's "A take of the
lines" row still read "needed", as if nothing had been recorded. A voice
is half that take: the video of the person is still to make from it
(Generate). The row, in the desktop Studio and on the phone, now reads
"voice in · video next" with a note pointing at Generate; the need stays
open, because the scene still has no video.

## A real person is built from a foundation recording (Oct 14, SPEC-real-person.md phase 1)

Ten Seedance tests on proj_0b19db0e scene 3 (Oct 10-14) settled it: a
drawn start frame wins over real photos and reads as "a drawing"; a real
recording of the person as a reference video was "really really real"; and
the take copies the light in that recording, flaws included. Marc: "There
is an AI avatar with model sheet and then there is a real person. They are
kind of not the same thing" -- and the Cast should walk a person through
recording what the avatar is made from.

The Cast page's "A real person" tab is now a name and consent, no photo
(`addActor` with `real: true`), then the foundation panel: a QR code to the
new `/foundation` page, which says the clips are the foundation, coaches
the light (front-side, never overhead), and records three clips hands-free
-- far (75 s at ~3 m), close (30 s at ~1 m), a head turn (12 s) -- with a
countdown to reach the chair, a timer readable from it, and an auto-stop.
Each clip goes to `POST /api/cast/{t}/{actor}/foundation/{kind}`
(`core/actor-foundation.ts`): transcoded to 1080p h264, the close clip's
middle frame becomes the front still and the portrait, the turn clip gives
the three-quarter stills, the far clip's most-spoken 15 s (Seedance's
reference limit) becomes the reference video. A clip can be redone or
uploaded on its own. A real person with no foundation yet has no picture,
and recast / generate / perform say "record their foundation first"
(`needPicture`). MCP: `add_actor real: true` returns `foundation_url`; the
`foundation` action reports the clips. Nothing performs FROM the foundation
yet -- that is phase 2, which also deletes the photos/sheet path for real
people.

## A real person performs from their foundation; looks; the photos path is gone (Oct 14, SPEC-real-person.md phase 2)

`perform_scene` for an actor whose foundation is complete draws no start
frame: Seedance gets the foundation's stills (front, three-quarter left and
right: who they are), its 15 s reference video (`reference_videos`: how
they move), the location's room and the scene's voice, with
`realPersonPrompt` -- the framing first ("the references say WHO, never how
close the camera is", the Oct 13 finding), the video for identity and motion
only (not its room, chair, framing or light), then the look. `start_frame`
and `continue_from` refuse a real person; a half-recorded foundation is
refused before anything is spent.

LOOKS: a real person carries named wardrobes in words (`looks`,
`default_look`; Cast page panel, `update_actor looks`, the phone's last
step picks one). A scene's plan names one (`performer.look`, Studio's look
picker, `perform_scene look`); another look makes the take stale.
Higgsfield recasts take the foundation's three-quarter still as their
second picture.

DELETED with it, per the clean-code rule: the photos + sheet-from-photos
path -- `addActorPhoto` / `removeActorPhoto` / `startActorSheet` /
`useSheetDraft` / `discardSheetDraft`, the photos / sheet-draft /
model-sheet routes, the MCP actions, the Cast page's Photos & sheet panel,
`sheetPrompt` and test/actor-photos-sheet.test.ts. An old actor's `photos`
and `sheet_draft` are saved data only (removed with the actor). Not built:
the Cast page's "Try it" sample performance (it needs a film).

## Take ids are unique; an earlier performance can be put back from the tool (Oct 14)

On What an MQL Actually Is (proj_d09387ab) three scenes played their Oct-13
takes after a trim. Take ids were `take_<count>`, and removing board scenes
drops their takes (`followScenes`), so the new drafts reused ids still held
by older takes; `editSceneTake` saves by id, found the older one first and
re-pointed the clip at its file. `nextTakeId` now numbers past the highest
`take_<n>`, and `migrateProject` renumbers a repeated id on load (the first
keeps it), which repairs saved films. The cast tool gains `restore_take`
(Studio's existing re-attach, `restoreSceneTake`): an earlier performance of
a scene back as its take with nothing made -- the way to put the MQL scenes
back on their Oct-14 drafts.
