# Squint Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and verify Round 1 of **Squint** — a mobile-first, **24-game** one-shot visual-intuition web game ready for Cloudflare Pages (`squint.pages.dev`) with Daily 7, Endless Streak, Arcade Practice, procedural synth audio, and `?vs=` friend challenges.

**Architecture:** Pure static React + TypeScript + Tailwind CSS v4 SPA powered by a shared deterministic PRNG (`mulberry32`), a pure-math `src/games/` registry organized into 5 clean families (24 games total, each separating pure `generate/score` math from 5 shared responsive SVG/Canvas renderers), and `localStorage` persistence. Zero backend required for Round 1.

**Tech Stack:** Vite 6, React 19, TypeScript 5, Tailwind CSS v4, Vitest, Web Audio API, Cloudflare Pages (`dist/`).

**Spec:** `C:\Rishabh\idea\squint\docs\SPEC.md`

---

## Global Constraints

- App lives in `C:\Rishabh\idea\squint`.
- Static build via `npm run build` outputting `dist/` with `public/_redirects` for Cloudflare Pages (`squint.pages.dev`).
- Mobile-first (`390×844` primary viewport), `touch-action: none` on all interactive stages, floating touch magnifier loupe (`72px` offset above finger) on all 7 point-placement games for touch pointers.
- Exact palette from spec: `#F5F7F0` paper, `#E6E9DF` well, `#11141B` ink, `#FF3B1F` guess, `#0057FF` truth, `#00A86B` emerald lock (`≥ 96%`).
- Fonts: `Bricolage Grotesque` (UI/display) + `JetBrains Mono` (`tabular-nums` for numbers).
- All **24 games** must be deterministic given a seed, have pure unit-tested scoring functions returning `accuracy ∈ [0, 100]`, and never throw on degenerate inputs.
- Sentence-case copy, no login wall, zero external image/audio assets.

## Review Focus

1. **Degenerate freehand/drag inputs:** Single-tap without dragging on `Perfect Circle` / `Dead Straight`, or zero-length drag on `Slice It`, must never produce `NaN` or `Infinity` — must gracefully require a valid stroke or score `0%`.
2. **Touch vs. Mouse coordinate drift:** High-DPI screens (`devicePixelRatio = 2` or `3`) and scrolled/resized viewports must map `clientX/clientY` accurately into normalized stage coordinates (`0..1000`) with zero offset.
3. **Daily 7 determinism & family variety:** Same UTC date string (`YYYY-MM-DD`) must always produce the exact same 7 distinct game IDs across devices, with zero duplicate game types and at least 4 of the 5 game families represented.
4. **Malformed `?vs=` query strings:** Invalid or tampered `?vs=` URL params must silently fall back to normal Daily mode without crashing.
5. **Timed/flash edge cases:** Rapid double-tapping Start/Stop in `Hidden Clock` must enforce a `250ms` arming guard; tapping during the memorize phase of `Ghost Dot`, `Shade Memory`, or `Dot Swarm` must not prematurely submit.

---

## File Structure

```text
C:\Rishabh\idea\squint\
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── public/
│   └── _redirects
├── docs/
│   ├── SPEC.md
│   └── PLAN.md
└── src/
    ├── main.tsx
    ├── index.css
    ├── App.tsx
    ├── lib/
    │   ├── rng.ts                  # mulberry32 + hashString + UTC daily key
    │   ├── geometry.ts             # area, centroid, clipPolygon, reflect, circumcenter, lineIntersection
    │   ├── color.ts                # OKLab <-> OKLCH <-> CSS, perceptual ΔE, OKLab midpoint
    │   ├── sound.ts                # Procedural Web Audio synth
    │   ├── storage.ts              # localStorage (daily, endless PB, 24 per-game PBs, mute)
    │   └── share.ts                # Share card builder + `?vs=` encode/decode
    ├── games/
    │   ├── types.ts                # GameId (24), GameFamily (5), GameDefinition, RoundResult
    │   ├── pointGames.ts           # Family A (#1–#7): bullseye, midpoint, mirror, equidistant, converge, parallelogram, ghost-dot
    │   ├── lineAngleGames.ts       # Family B (#8–#14): slice, angle, bisect, level, ratio, parallel, same-length
    │   ├── shapeDrawGames.ts       # Family C (#15–#18): circle, straight-line, area-twin, perfect-square
    │   ├── colorOpticalGames.ts    # Family D (#19–#22): shade, odd-tile, mid-color, kern
    │   ├── timeQuantityGames.ts    # Family E (#23–#24): clock, dot-count
    │   └── registry.ts             # ALL_GAMES (24), generateDailySeven, generateEndlessRound, getEndlessThreshold
    └── components/
        ├── SquintEyes.tsx          # Animated squinting eyes mascot
        ├── Header.tsx              # Compact top bar + mode switcher + audio toggle
        ├── StageCanvas.tsx         # Shared normalized 1000×1000 SVG stage + Touch Magnifier Loupe
        ├── GameRunner.tsx          # Unified round lifecycle (play → reveal overlay → next)
        ├── ResultSummary.tsx       # Daily 7 / Endless / `?vs=` recap + 1-tap Share & Challenge
        ├── ArcadeDrawer.tsx        # Filterable grid of all 24 games with personal bests
        └── renderers/
            ├── PointGameView.tsx        # Family A (#1–#7)
            ├── LineAngleGameView.tsx    # Family B (#8–#14)
            ├── ShapeDrawGameView.tsx    # Family C (#15–#18)
            ├── ColorOpticalGameView.tsx # Family D (#19–#22)
            └── TimeQuantityGameView.tsx # Family E (#23–#24)
```

---

## Tasks

### Task 1: Project Scaffold, Tailwind v4 Tokens & Cloudflare Pages Config

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/index.css`, `src/main.tsx`, `src/App.tsx`, `public/_redirects`

**Interfaces:**
- Produces: Working Vite + React 19 + TS + Tailwind v4 + Vitest project with `Bricolage Grotesque` + `JetBrains Mono` fonts and all CSS custom properties from `SPEC.md`.

- [ ] **Step 1: Create project config files & run `npm install`**
- [ ] **Step 2: Configure `index.html`, `src/index.css` tokens, and `public/_redirects` (`/* /index.html 200`)**
- [ ] **Step 3: Verify build & test runner**
  Run: `npm run build && npx vitest run --passWithNoTests`
  Expected: Build succeeds to `dist/`, Vitest exits 0.

---

### Task 2: Core Math, Color (OKLab/OKLCH), PRNG & Share Utilities (TDD)

**Files:**
- Create: `src/lib/rng.ts`, `src/lib/geometry.ts`, `src/lib/color.ts`, `src/lib/share.ts`, `src/lib/storage.ts`, `src/lib/sound.ts`
- Test: `src/lib/core.test.ts`

**Interfaces:**
- Produces:
  - `createRng(seed)`, `getUtcDateKey(date?)`, `getDailyNumber(dateKey)`
  - `polygonArea`, `polygonCentroid`, `clipPolygonByLine`, `reflectPointAcrossLine`, `circumcenter`, `lineIntersection`, `pointToSegmentDistance`
  - `oklchToCss`, `oklchToOklab`, `oklchDistance`, `oklchMidpoint`
  - `encodeChallenge`, `parseChallenge`, `buildShareText`

- [ ] **Step 1: Write failing unit tests in `src/lib/core.test.ts`**
  Cover PRNG determinism, geometry primitives (including `lineIntersection` for `converge` and `pointToSegmentDistance` for `straight-line`), OKLab distance + midpoint, and valid/malformed `?vs=` parsing (Review Focus #4).
- [ ] **Step 2: Implement `rng.ts`, `geometry.ts`, `color.ts`, `share.ts`, `storage.ts`, `sound.ts`**
- [ ] **Step 3: Run tests**
  Run: `npx vitest run src/lib/core.test.ts`
  Expected: All PASS.

---

### Task 3: Family A & Family B Engines (14 Games: #1–#14, TDD)

**Files:**
- Create: `src/games/types.ts`, `src/games/pointGames.ts`, `src/games/lineAngleGames.ts`
- Test: `src/games/geometryGames.test.ts`

**Interfaces:**
- Produces: `GameDefinition`, `GameId` (24 union), `GameFamily`, `RoundResult`, plus all 7 Family A engines (`bullseye`, `midpoint`, `mirror`, `equidistant`, `converge`, `parallelogram`, `ghost-dot`) and all 7 Family B engines (`slice`, `angle`, `bisect`, `level`, `ratio`, `parallel`, `same-length`).

- [ ] **Step 1: Write failing tests in `src/games/geometryGames.test.ts`**
  Verify exact truth scores `≥ 99.5%`, distant inputs score `< 50%`, zero-length `slice` drag returns `0` without `NaN` (Review Focus #1), and deterministic generation per seed.
- [ ] **Step 2: Implement `types.ts`, `pointGames.ts`, and `lineAngleGames.ts`**
- [ ] **Step 3: Run tests**
  Run: `npx vitest run src/games/geometryGames.test.ts`
  Expected: All PASS.

---

### Task 4: Family C, D & E Engines (10 Games: #15–#24) + 24-Game Registry (TDD)

**Files:**
- Create: `src/games/shapeDrawGames.ts`, `src/games/colorOpticalGames.ts`, `src/games/timeQuantityGames.ts`, `src/games/registry.ts`
- Test: `src/games/perceptionAndRegistry.test.ts`

**Interfaces:**
- Produces:
  - Family C (`circle`, `straight-line`, `area-twin`, `perfect-square`)
  - Family D (`shade`, `odd-tile`, `mid-color`, `kern`)
  - Family E (`clock`, `dot-count`)
  - `ALL_GAMES` (length 24), `GAME_MAP`, `generateDailySeven(dateKey)`, `generateEndlessRound(seed, idx, prevId?)`, `getEndlessThreshold(idx)`

- [ ] **Step 1: Write failing tests in `src/games/perceptionAndRegistry.test.ts`**
  Verify: 1-point stroke on `circle`/`straight-line` returns `0` (Review Focus #1), Daily 7 returns 7 unique games spanning ≥ 4 families deterministically (Review Focus #3), `clock` arming guard constant `250ms` (Review Focus #5), `mid-color` OKLab midpoint scores `100%`, `dot-count` non-overlapping dots within stage bounds.
- [ ] **Step 2: Implement `shapeDrawGames.ts`, `colorOpticalGames.ts`, `timeQuantityGames.ts`, and `registry.ts`**
- [ ] **Step 3: Run full test suite**
  Run: `npx vitest run`
  Expected: All unit tests PASS.

---

### Task 5: Signature UI Shell, Squint Eyes Mascot & `StageCanvas` + Touch Loupe

**Files:**
- Create: `src/components/SquintEyes.tsx`, `src/components/Header.tsx`, `src/components/StageCanvas.tsx`

**Interfaces:**
- Produces: `<SquintEyes />`, `<Header />`, `<StageCanvas />` (normalized `1000×1000` viewBox, `touch-action: none`, accurate DPR/rect coordinate mapping per Review Focus #2, floating `72px` Touch Magnifier Loupe).

- [ ] **Step 1: Implement `SquintEyes.tsx`, `Header.tsx`, and `StageCanvas.tsx`**
- [ ] **Step 2: Verify TypeScript compilation**
  Run: `npx tsc --noEmit`
  Expected: 0 errors.

---

### Task 6: All 5 Renderer Views Covering All 24 Games + `GameRunner`

**Files:**
- Create: `src/components/renderers/PointGameView.tsx` (#1–#7)
- Create: `src/components/renderers/LineAngleGameView.tsx` (#8–#14)
- Create: `src/components/renderers/ShapeDrawGameView.tsx` (#15–#18)
- Create: `src/components/renderers/ColorOpticalGameView.tsx` (#19–#22)
- Create: `src/components/renderers/TimeQuantityGameView.tsx` (#23–#24)
- Create: `src/components/GameRunner.tsx`

**Interfaces:**
- Produces: Complete interactive stages and Laser Sight (`#FF3B1F`) vs. Blueprint Cobalt (`#0057FF`) / Emerald Lock (`#00A86B`) truth overlays for all 24 games, plus `GameRunner` lifecycle & memorize-phase input guards (Review Focus #5).

- [ ] **Step 1: Implement all 5 renderer views**
- [ ] **Step 2: Implement `GameRunner.tsx`**
- [ ] **Step 3: Verify TypeScript compilation**
  Run: `npx tsc --noEmit`
  Expected: 0 errors.

---

### Task 7: Result Summary, `?vs=` Friend Challenge, Filterable 24-Game Arcade & Verification

**Files:**
- Create: `src/components/ResultSummary.tsx`, `src/components/ArcadeDrawer.tsx`
- Modify: `src/App.tsx`

**Interfaces:**
- Produces: Complete playable app with Daily 7, Endless Streak, Filterable 24-Game Arcade (with per-game personal bests), `?vs=` incoming challenge banner & head-to-head recap, and 1-tap Share Card.

- [ ] **Step 1: Build `ResultSummary.tsx` and `ArcadeDrawer.tsx`**
- [ ] **Step 2: Wire `App.tsx` with `?vs=` detection, mode switching, and `localStorage` persistence**
- [ ] **Step 3: Final verification**
  Run: `npx tsc --noEmit && npx vitest run && npm run build`
  Expected: 0 TS errors, all unit tests PASS, clean static bundle in `dist/` ready for Cloudflare Pages.
