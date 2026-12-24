# Squint — Product Spec & Visual Design System

> **Tagline:** *How accurate are your eyes, really?*
> **Deployment:** Cloudflare Pages (`squint.pages.dev`)
> **Round 1 Scope:** Solo-first, zero-backend, mobile-first web game with **24 distinct one-shot visual-intuition micro-games**, Daily 7, Endless Sudden Death, Arcade Practice, and zero-backend URL friend challenges (`?vs=`). Live 1v1 Duels & global leaderboards are scoped for Round 2.

---

## 1. Core Concept & Viral Loop

**Squint** tests pure human visual and temporal intuition — no trivia, no language barrier, no login wall. Open the link and you are playing within 2 seconds with one thumb.

### Why It Spreads
1. **Universal & language-free:** Anyone from age 10 to 70 in any country immediately understands *"Tap the exact center"*, *"Cut 40% off this shape"*, or *"Match this shade from memory."*
2. **Instant shock & ego-bait:** Every round produces an exact precision readout (`98.7%`, `±0.8°`, `0.04s off`) with an unmistakable visual overlay showing your mark vs. the mathematical truth.
3. **Shrinking-margin tension (Endless):** Round 1 lets you pass at `82%` accuracy; every round tightens the passing bar (`82% → 85% → 88% → 91% → 94%...`). One miss and you're out.
4. **Daily ritual (Daily 7):** Everyone gets the exact same 7 seeded challenges each UTC day (never repeating a game type in the same daily run).
5. **Zero-backend friend challenges:** Your score card includes a `?vs=` link encoding the exact seed + your score (e.g. `squint.pages.dev/?vs=d20261224-942`), so a friend plays the identical 7 rounds and sees a live *"Target to beat: 94.2%"* banner.

### Round 1 vs. Round 2 Scope
| Feature | Round 1 (Ship Now) | Round 2 (Next Wave) |
|---|---|---|
| **24 procedural one-shot visual games** | Yes | + Seasonal packs |
| **Daily 7** (UTC seeded from all 24) | Yes | + Global percentile curve (Cloudflare KV/D1) |
| **Endless Streak** (shrinking tolerance) | Yes | + Global weekly leaderboard |
| **All Games Arcade** (practice any of the 24) | Yes | — |
| **Share Card + `?vs=` Friend Challenge** | Yes (client-side URL) | + Async ghost replay |
| **Live 1v1 Strangers Duel** | Deferred | Cloudflare Durable Objects + bot fallback |
| Mobile-first touch loupe & haptics/synth audio | Yes | — |

---

## 2. Visual Design System (Two-Pass Design Plan)

### Subject Matter Grounding
Squint draws from **optometry calibration sheets, Dieter Rams / Braun instruments, and Teenage Engineering hardware** — crisp, clinical, playful, and razor-accurate.

### Pass 1 → Pass 2 Self-Critique (Avoiding AI Defaults)
- **Rejected defaults:** Generic dark `#0B0B0B` + neon acid-green; warm cream `#F4F1EA` + serif + terracotta; uniform SaaS cards with soft grey drop shadows; tracked ALL-CAPS eyebrows everywhere.
- **Deliberate choices for Squint:**
  - **Light-first optical drafting surface** (`#F5F7F0`) so colors, thin reticles, and geometry pop with maximum legibility on bright mobile screens outdoors.
  - **Semantic dual-ink reveal:** Player's input is always **Laser Sight** (`#FF3B1F`); mathematical ground truth is always **Blueprint Cobalt** (`#0057FF`); a `≥ 96%` hit snaps both into **Calibration Emerald** (`#00A86B`). Zero ambiguity without needing text explanations.
  - **One bold signature element:** The **Squint Eyes** mascot in the top bar — two geometric eyes that dynamically *squint* tighter as tolerance shrinks, widen on a `98%+` dead-on hit, and wince on a miss. Everything else stays quiet, structural, and hairline-crisp.

### Color Tokens
| Token | Hex | Role |
|---|---|---|
| `--bg-paper` | `#F5F7F0` | Primary optical drafting surface |
| `--bg-well` | `#E6E9DF` | Recessed control trays, inactive pips, canvas surround |
| `--ink-primary` | `#11141B` | Primary geometry, text, crisp `1.5px` structural borders |
| `--ink-muted` | `#5B6270` | Secondary instructions, helper ticks |
| `--accent-guess` | `#FF3B1F` | Player's live mark, drag handle, error delta |
| `--accent-truth` | `#0057FF` | Revealed mathematical truth overlay |
| `--accent-lock` | `#00A86B` | Dead-on hit (`≥ 96%`), passed streak state |
| `--accent-warn` | `#D97706` | Close pass (`80%–89%`) |

### Typography
- **Display & UI:** `Bricolage Grotesque` (weights 500, 700, 800) — expressive, slightly quirky optical character.
- **Precision Readouts:** `JetBrains Mono` (weights 500, 700) with `font-variant-numeric: tabular-nums` exclusively for live scores, angles, percentages, and timers (`98.4%`, `±0.7°`, `3.48s`).
- **Copy rules:** Sentence case, plain active verbs (*"Tap the center"*, *"Cut 40%"*, *"Lock guess"*), zero filler.

### Mobile-First Layout (390×844 Target, Scales Cleanly to Desktop)
```text
┌────────────────────────────────────┐
│  [◉ ◉] squint        Daily #1  🔊  │  ← 48px compact header (live squinting eyes)
│  ● ● ● ○ ○ ○ ○       Streak: 3     │  ← 7-round pip strip / endless tolerance bar
├────────────────────────────────────┤
│  Cut 40% off this shape            │  ← 1-line bold prompt + subtle unit hint
├────────────────────────────────────┤
│  ┌──────────────────────────────┐  │
│  │                              │  │
│  │     INTERACTIVE CANVAS       │  │  ← Square/4:5 full-width stage
│  │     (touch-action: none)     │  │     (60%+ of viewport height)
│  │     + Floating Touch Loupe   │  │     Zero scroll jank on drag/tap
│  │                              │  │
│  └──────────────────────────────┘  │
├────────────────────────────────────┤
│  [      Lock In / Next Round     ] │  ← 56px thumb-zone primary action bar
└────────────────────────────────────┘
```
- **Touch Ergonomics:**
  - `touch-action: none` and `user-select: none` on the stage so dragging never scrolls or rubber-bands iOS Safari / Android Chrome.
  - **Floating Magnifier Loupe:** On touch pointers (`pointerType === 'touch'`), point-placement games (`Bullseye`, `Midpoint`, `Mirror`, `Equidistant`) render a zoomed crosshair loupe `72px` *above* the user's thumb so the finger never obscures the target pixel.
  - Safe-area padding (`env(safe-area-inset-bottom)`) for iPhone home indicator.

---

## 3. The 24 One-Shot Micro-Games (Mechanics & Exact Scoring Math)

Every game is **one-shot** (1 tap, 1 drag, 1 stroke, or 1 slider — 3 to 8 seconds per round, zero tutorial needed) and implements the shared `GameDefinition` contract:
- `generate(rng, difficulty) → RoundConfig` (100% deterministic from seeded PRNG)
- `score(config, userInput) → RoundResult` returning `{ accuracy: 0..100, detail: string, truthOverlay }`
- **Universal Accuracy Curve:** `accuracy = clamp(100 * (1 - normalizedError), 0, 100)` calibrated so human "pretty close" lands in `85–95%` and `99%+` feels legendary.

### Family A — Point-Tap & Spatial Memory (7 games, all with Touch Loupe)
| # | ID | Name | Prompt Example | Input | Exact Math & Scoring |
|---|---|---|---|---|---|
| 1 | `bullseye` | **Bullseye** | *"Tap the exact center"* | Tap/drag point | Centroid of irregular convex/L-shape polygon via signed-area shoelace formula. `err = dist(guess, centroid) / (0.65 * boundingRadius)`. |
| 2 | `midpoint` | **Midpoint** | *"Tap halfway between the dots"* | Tap/drag point | Midpoint `M = (A + B) / 2`. `err = dist(guess, M) / (0.45 * dist(A, B))`. |
| 3 | `mirror` | **Mirror Point** | *"Tap the exact reflection"* | Tap/drag point | Reflect dot `P` across slanted mirror line `L`. `err = dist(guess, P') / (0.55 * dist(P, P'))`. |
| 4 | `equidistant` | **Tri-Center** | *"Tap equally far from all 3 dots"* | Tap/drag point | Circumcenter `O` of 3 acute-triangle vertices. `err = dist(guess, O) / (0.65 * circumRadius)`. |
| 5 | `converge` | **Where They Meet** | *"Tap where these lines intersect"* | Tap/drag point | Classic Eyeballing Game hit: 2D intersection `I` of two short angled segments pointing into open space. `err = dist(guess, I) / 260`. |
| 6 | `parallelogram` | **4th Corner** | *"Tap the missing 4th corner"* | Tap/drag point | 3 vertices + 2 edges of a rotated parallelogram shown; fools perspective intuition. `D = A + C - B`. `err = dist(guess, D) / (0.55 * avgEdge)`. |
| 7 | `ghost-dot` | **Ghost Dot** | *"Tap where the dot was"* | Memorize 1.2s → tap | Dot flashes on blank stage then disappears. `err = dist(guess, target) / 280`. |

### Family B — Lines, Cuts & Angles (7 games)
| # | ID | Name | Prompt Example | Input | Exact Math & Scoring |
|---|---|---|---|---|---|
| 8 | `slice` | **Slice It** | *"Slice off 40%"* | Drag cut line across shape | Sutherland-Hodgman polygon clip + shoelace area. `err = |actualPct - targetPct| / 35`. |
| 9 | `angle` | **Angle Snap** | *"Set the angle to 65°"* | Drag ray handle | Base ray at random rotation; user drags second ray. `err = |userDeg - targetDeg| / 45`. |
| 10 | `bisect` | **Split the Angle** | *"Cut this angle in half"* | Drag middle ray | Two fixed rays form `45°–150°`; user bisects it. `err = |userDeg - midDeg| / 22`. |
| 11 | `level` | **Level It** | *"Make the bar dead level"* | Drag to rotate | Random initial tilt (`±8°` to `±38°`). `delta = wrappedAngle(angle, 0)`. `err = delta / 18`. |
| 12 | `ratio` | **Split the Line** | *"Place the mark at 37%"* | Drag tick along bar | Horizontal or tilted bar of random length. `err = |userPct - targetPct| / 30`. |
| 13 | `parallel` | **Parallel** | *"Make the lines parallel"* | Drag to rotate second line | Acute angle delta mod `180°`. `err = delta / 22`. |
| 14 | `same-length` | **Same Length** | *"Match the exact length"* | Drag end of second line | Perpendicular/slanted second line triggers the vertical-horizontal optical illusion. `err = |L_user - L_ref| / (0.35 * L_ref)`. |

### Family C — Freehand & Shape Proportions (4 games)
| # | ID | Name | Prompt Example | Input | Exact Math & Scoring |
|---|---|---|---|---|---|
| 15 | `circle` | **Perfect Circle** | *"Draw a circle around the dot"* | 1-stroke freehand | Radial CV (`std(r)/mean(r)`) + closure gap + angular coverage (`≥ 320°`). |
| 16 | `straight-line` | **Dead Straight** | *"Connect the dots in one stroke"* | 1-stroke freehand | Perpendicular RMS wobble from segment `AB` + start/end snap error. |
| 17 | `area-twin` | **Area Twin** | *"Match the exact area"* | Drag/slide to resize | Left fixed shape (e.g. square), right different shape (circle/triangle/hex). `err = |sqrt(A_user) - sqrt(A_ref)| / (0.45 * sqrt(A_ref))`. |
| 18 | `perfect-square` | **Exact Square** | *"Make a perfect 1:1 square"* | Drag handle | Stretched/squished box resized to `1:1` (or `2:1`). `err = |Math.log(userRatio / targetRatio)| / 0.45`. |

### Family D — Color & Optical Spacing (4 games)
| # | ID | Name | Prompt Example | Input | Exact Math & Scoring |
|---|---|---|---|---|---|
| 19 | `shade` | **Shade Memory** | *"Match the color from memory"* | Memorize 2.5s → OKLCH sliders | Perceptual OKLab Euclidean distance `dE / 0.32`. |
| 20 | `odd-tile` | **Odd One Out** | *"Tap the different shade"* | 1-tap on `N×N` grid | `3×3` to `6×6` grid with 1 OKLCH-shifted tile. Correct tap = `90..100%` by speed; wrong tap = `0%`. |
| 21 | `mid-color` | **50/50 Mix** | *"Mix the exact middle shade"* | 2D Hue/Lightness pad (randomized start) | Target = exact OKLab midpoint `(A + B) / 2` between two flanking swatches. `err = dE / 0.28`. |
| 22 | `kern` | **Even Space** | *"Balance the spacing"* | Slide middle glyph/block left–right | KernType-inspired: 3 bold letters/shapes; slide middle one to exact optical/bounding center. `err = |userX - idealX| / (0.35 * span)`. |

### Family E — Time & Quantity Estimation (2 games)
| # | ID | Name | Prompt Example | Input | Exact Math & Scoring |
|---|---|---|---|---|---|
| 23 | `clock` | **Hidden Clock** | *"Stop at exactly 4.20s"* | Tap Start → hides at 1.0s → Tap Stop | `performance.now()` delta with `250ms` arming guard. `err = |actual - target| / (0.35 * target)`. |
| 24 | `dot-count` | **Dot Swarm** | *"How many dots?"* | Flash 1.5s → drag count slider | Viral Perceptle hit: `14–68` non-overlapping dots flash then vanish. `err = |guess - actual| / (0.4 * actual)`. |

---

## 4. Modes, Progression & Shareable Output

### Mode 1: Daily 7 (Default Entry)
- Deterministic UTC date key (`YYYY-MM-DD`) → `mulberry32` PRNG selects **7 distinct games** from the **24-game pool** (balanced across families so every daily run mixes geometry, color, freehand, and time/quantity), gently escalating from approachable (Round 1) to spicy (Round 7).
- Persists today's completion in `localStorage` so refreshing shows your completed summary + countdown to next Daily.
- **Squint Rank Tiers (Daily average):**
  - `96%+` — **Laser** (🎯)
  - `91–95.9%` — **Eagle** (🦅)
  - `84–90.9%` — **Sharp** (👁️)
  - `75–83.9%` — **Squinter** (😑)
  - `< 75%` — **Needs Glasses** (👓)

### Mode 2: Endless Streak
- Infinite random sequence of all 24 games (no back-to-back repeats).
- **Passing threshold curve:**
  `threshold(round) = Math.min(96, 80 + Math.floor((round - 1) * 1.5))`
  (Round 1: `80%`, Round 5: `86%`, Round 10: `93.5%`, Round 12+: `96%`).
- One miss ends the run immediately with a dramatic red reveal + **"Share Streak"** + **"Play Again"** (1 tap, zero delay).

### Mode 3: All 24 Games (Arcade)
- Clean filterable grid of all 24 games (filterable by *All / Point / Line & Angle / Draw & Shape / Color / Time & Count*) showing your personal best `%` per game. Tap any game to play unlimited rounds of just that mechanic.

### Share Card & `?vs=` Friend Challenge
- Example copied text:
  ```text
  😑 Squint Daily #1 — 93.8% (Eagle)
  🟩🟩🟨🟩🟩🟩🟨
  Best: 99.4% on Slice It
  Beat my score: https://squint.pages.dev/?vs=d20261224-938
  ```
- When someone opens `/?vs=d20261224-938`, a crisp banner appears: *"Friend scored 93.8% on this run — beat them."* At the end, it shows side-by-side `You vs. Friend` win/loss!

---

## 5. Technical Architecture & Cloudflare Pages Deployment

- **Stack:** Vite 6 + React 19 + TypeScript + Tailwind CSS v4 + Vitest.
- **Zero runtime backend** for Round 1 → `npm run build` outputs a pure static `dist/` folder (~80–120KB gzipped).
- **Cloudflare Pages:** Connect repo or deploy via `wrangler pages deploy dist --project-name=squint` → live at `squint.pages.dev` (plus `public/_redirects` for SPA fallback).
- **Audio:** Procedural Web Audio API synthesizer (`src/lib/sound.ts`) — crisp mechanical click on drag/lock, ascending harmonic chord on `≥ 96%`, soft low thud on miss. Zero audio file downloads.
- **Accessibility & Polish:** Respects `prefers-reduced-motion`, full keyboard support where applicable, high-contrast colors (WCAG AA+), crisp `devicePixelRatio` canvas rendering.
