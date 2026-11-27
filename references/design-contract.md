# Pixel Magic Carpet Page · Design Contract

Read this file before changing styles or replicating the page. All concrete values live in the template's `static/index.html`; the following documents intent and key parameters.

## 1. Page Skeleton

```
#landing                         First-level view (no instructional copy)
├── .logo                        Title (pixel font, gold pixel drop shadow)
└── .cards                       Three cards, 3-column grid; each: canvas pixel icon + .card-name
#chatview                        Second-level view
├── .hud                         Back / mode badge / online light / model picker / history / new session / theme
├── .carpet-shell                Carpet conversation box
│   ├── svg.carpet-path          Ripple carpet surface recomputed every frame (woven pattern)
│   ├── canvas#critters          Carpet critters, clipped to the carpet path
│   ├── .carpet-glint            Patrol glint
│   └── #output                  Conversation content, laid directly on the carpet
└── .composer-wrap               Drag-resizable input area (attachment bar + textarea + attach + send)
```

The first-level view may only contain the title and three cards; the second-level view must not contain any usage instructions, samples, or footer. This is a product decision, not an omission.

## 2. Fonts

- `--pxc: 'PixelUI', 'Press Start 2P', monospace`: **all UI copy** (logo, `.card-name`, HUD, badges, buttons, history, empty states).
- `--px: 'Press Start 2P', 'PixelUI', monospace`: Latin/symbol buttons and small labels.
- `--bd: 'DotGothic16', 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif`: **only** for the input box `#input` and the expert output `#output` (including `.lvl`, `.p`, attachment names).
- PixelUI is Fusion Pixel 12px (`static/fonts/pixel-ui.woff2`, SIL OFL 1.1, 679KB, common Simplified Chinese + ASCII); the `OFL.txt` license sits next to the font and may be publicly distributed with the page. The 12px pixel font is sharpest at integer multiples of 12/24/36px.
- Font sizes follow a 2px grid (10/12/13/13.5/14.5px); card names 12px, 2px letter-spacing, centered.

## 3. Colors (pixel 3D)

Dark (default):
```
--bg #16132f  --bg2 #2b2560  --pn #2d2858  --ink #07051a  --tx #f4f1ff
--gold #ffd23f  --teal #3ddc97  --pink #ff7aa9  --blue #7aa7ff
--carpet-bg #332d5e  --carpet-a rgba(255,210,63,.16)  --carpet-line rgba(244,241,255,.12)
--critter #221d40  --ask-bg #4b2b55  --ask-bg2 #3c2347  --ask-fg #ffe6f2
```
Light (`html[data-theme="light"]`):
```
--bg #9fdcff  --bg2 #e4f6ff  --pn #fff1cf  --ink #2a2140  --tx #2a2140
--carpet-bg #fff6e0  --carpet-a rgba(255,184,0,.28)  --critter #e3d3b2
--ask-bg #ffd3e1  --ask-bg2 #ffe8f0  --ask-fg #2a2140
```
Pixel borders 4px (3px/2px for small elements), inset light/dark bevels, hard drop shadow `0 6px 0 var(--ink)`; border radius is always 0.

## 4. Carpet Animation

- `buildPath(w,h,t,phase,pulse,px)` generates the path every frame: top edge `24`, bottom edge `h-24`, summed double sine waves, amplitude `min(5, h*0.03)`; when the glint pulses, a Gaussian bulge (peak `min(14, h*0.14)`) is superimposed.
- The glint patrols at random every 3–6.8 s, cycle 1.4 s.
- Frame rate capped at ~30fps (skip when `now-lastFrame<33`); under `prefers-reduced-motion` the waves and critters freeze while the page stays usable.
- The carpet surface uses a 16px woven `pattern`; the canvas must sit above the svg and below `#output`.

## 5. Pixel Critters

- All are ASCII sprites (`#` is a solid cell), drawn cell by cell with `fillRect`, colored from `--critter` (refreshed on theme switch). Canvas internal size = CSS pixels, `image-rendering: pixelated`; **the canvas itself has no opacity set** — opacity is controlled per critter.
- Size and speed (`CRITTER_DEFS`):
  | Critter | Sprite | Cell size | Speed px/s | alpha |
  |---|---|---|---|---|
  | Little ghost | 11×6, 2 frames | 2–4 | 80–150 | .62 |
  | Eyeball | 9×8, 2 frames | 2–5 | 65–130 | .60 |
  | Owl | 10×11, 2 frames | 3–6 | 38–72 | .58 |
  | Bat | 11×6, 2 frames | 3–6 | 42–80 | .58 |
  | Brontosaurus | 36×20 | ≈0.8–1.1× carpet width | 26–46 | .34 |
  | Dragon claw | 30×21 | height ≈1.8× carpet height | 46–72 | .30 |
- Spawning: the first appears after ~3.2 s, then one every 7–15 s, max 3 on screen; giant critters (8% dragon claw / 12% brontosaurus) only spawn when no giant is present, otherwise small/medium ones.
- Giant critters are clipped to the carpet path, visible only inside the carpet; the dragon claw aligns its bottom edge with the carpet bottom (`y = h - sh*s + s/2`), so it looks like a giant claw reaching in from above.
- Frame animation 320 ms (giants 900 ms); small/medium critters bob slightly; horizontal mirroring flips row by row by `dir`; enter/exit happens off-screen.

## 6. Conversation and Input

- User questions: `<details class="ask">`; both the summary bar and the expanded body use **opaque** `--ask-bg` / `--ask-bg2`; translucency and frosted glass are forbidden.
- Output rendering: `#` → gold block heading, `##` → teal left-rule heading, `###` → muted small text, `-` → square bullet list; blank lines leave 7px spacing.
- Heading recognition must handle both **`#heading` (no space)** and `# heading`; expert prompt examples are often written as headings without a space — requiring one would leak the raw `#`.
- Input area default height 116px, draggable between 84px and min(45vh, 380px); gold drag handle.
- Attachments: up to 5, text total 450k chars / 150k per file; up to 4 images, each ≤2MB, read as dataURL previews.
- Sessions: entering any card starts a new session (local session id is cleared); only follow-ups in the same view send `session_id` to continue. The server stores sessions only in per-user-hash directories, with no cross-session search.

## 7. Server

- Endpoints: `/health`, `/api/app`, `/api/models`, `/api/modes`, `/api/ask`, `/api/result/:id`, `/api/history`, `/api/history/:sid`, `/fonts/*`, `/`.
- The homepage reads the file per request and injects `window.__APP__` via the `<!--__APP_CONFIG__-->` marker (title, placeholder, mode names) with `Cache-Control: no-store`.
- `claude -p --output-format stream-json --verbose --max-turns 30 --disallowedTools ...`, prompt via `--append-system-prompt` (or `--agent`), model via `--model`, follow-ups via `--resume`.
- Images go through stream-json stdin (see the stdin-delay pitfall in SKILL.md).
- Security boundaries: session id regex, image type whitelist + base64 validation + size caps, request body cap, model-name character whitelist.
