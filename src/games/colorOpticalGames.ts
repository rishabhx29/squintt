import {
  OklchColor,
  oklchDistance,
  oklchMidpoint,
} from '../lib/color';
import { clamp, errorToAccuracy } from '../lib/geometry';
import { pickOne, randInt, randRange } from '../lib/rng';
import { GameDefinition } from './types';

// 19. Shade Memory — Memorize an OKLCH swatch for 2.5s, then recreate it
export interface ShadeConfig {
  target: OklchColor;
  initial: OklchColor;
  memorizeMs: number;
}

export const shadeGame: GameDefinition<ShadeConfig, OklchColor> = {
  id: 'shade',
  name: 'Shade Memory',
  family: 'color-optical',
  tagline: 'Recreate a color from memory',
  inputHint: 'Color sliders',
  generate(rng, difficulty) {
    const target: OklchColor = {
      l: randRange(rng, 0.42, 0.78),
      c: randRange(rng, 0.08, 0.21),
      h: randRange(rng, 0, 360),
    };
    const initial: OklchColor = {
      l: 0.6,
      c: 0.14,
      h: (target.h + randRange(rng, 95, 265)) % 360,
    };
    const memorizeMs = Math.max(1800, Math.round(2500 - difficulty * 500));
    return { target, initial, memorizeMs };
  },
  getPrompt: () => 'Match the color from memory',
  getSubPrompt: () => 'Scored by human perceptual OKLab distance',
  score(config, guess) {
    const dE = oklchDistance(config.target, guess);
    const accuracy = errorToAccuracy(dE / 0.32);
    return {
      accuracy,
      detail: `ΔE ${(dE * 100).toFixed(1)} perceptual delta`,
    };
  },
};

// 20. Odd One Out — Spot the subtly shifted OKLCH tile in an N×N grid
export interface OddTileConfig {
  gridSize: number; // 3..6
  oddIndex: number;
  baseColor: OklchColor;
  oddColor: OklchColor;
  deltaL: number;
}

export interface OddTileInput {
  pickedIndex: number;
  elapsedMs: number;
}

export const oddTileGame: GameDefinition<OddTileConfig, OddTileInput> = {
  id: 'odd-tile',
  name: 'Odd One Out',
  family: 'color-optical',
  tagline: 'Spot the single shifted shade',
  inputHint: 'Tap tile',
  generate(rng, difficulty) {
    const gridSize = difficulty < 0.25 ? 3 : difficulty < 0.55 ? 4 : difficulty < 0.8 ? 5 : 6;
    const total = gridSize * gridSize;
    const oddIndex = randInt(rng, 0, total - 1);
    const baseColor: OklchColor = {
      l: randRange(rng, 0.45, 0.72),
      c: randRange(rng, 0.1, 0.19),
      h: randRange(rng, 0, 360),
    };
    // Subtle but fair OKLab lightness/hue delta
    const sign = baseColor.l > 0.6 ? -1 : 1;
    const deltaL = clamp(0.088 - difficulty * 0.044, 0.036, 0.09);
    const deltaH = (rng() > 0.5 ? 1 : -1) * clamp(14 - difficulty * 7, 5, 15);
    const oddColor: OklchColor = {
      l: clamp(baseColor.l + sign * deltaL, 0.2, 0.92),
      c: baseColor.c,
      h: (baseColor.h + deltaH + 360) % 360,
    };
    return { gridSize, oddIndex, baseColor, oddColor, deltaL };
  },
  getPrompt: () => 'Tap the odd shade out',
  getSubPrompt: () => 'Faster spot earns up to 100%',
  score(config, input) {
    if (input.pickedIndex !== config.oddIndex) {
      return { accuracy: 0, detail: 'Wrong tile' };
    }
    const sec = Math.max(0, input.elapsedMs / 1000);
    // Under 1.2s = 100%, gently decays down to 84% at 9s so any correct find stays rewarding
    const penalty = clamp((sec - 1.2) * 2.1, 0, 16);
    const accuracy = Math.round((100 - penalty) * 10) / 10;
    return {
      accuracy,
      detail: `Spotted in ${sec.toFixed(2)}s`,
    };
  },
};

// 21. 50/50 Mix (Mid-Color) — Mix the exact perceptual OKLab midpoint between two colors
export interface MidColorConfig {
  left: OklchColor;
  right: OklchColor;
  truth: OklchColor;
  initial: OklchColor;
}

export const midColorGame: GameDefinition<MidColorConfig, OklchColor> = {
  id: 'mid-color',
  name: '50/50 Mix',
  family: 'color-optical',
  tagline: 'Mix the exact middle shade',
  inputHint: 'Color sliders',
  generate(rng) {
    const h1 = randRange(rng, 0, 360);
    const h2 = (h1 + randRange(rng, 65, 135)) % 360;
    const left: OklchColor = {
      l: randRange(rng, 0.42, 0.72),
      c: randRange(rng, 0.12, 0.2),
      h: h1,
    };
    const right: OklchColor = {
      l: randRange(rng, 0.45, 0.78),
      c: randRange(rng, 0.12, 0.2),
      h: h2,
    };
    const truth = oklchMidpoint(left, right);
    // Start visibly off so the player must dial by eye
    const initial: OklchColor = {
      l: clamp(truth.l + (rng() > 0.5 ? 0.18 : -0.18), 0.25, 0.88),
      c: clamp(truth.c * 0.7, 0.05, 0.22),
      h: (truth.h + (rng() > 0.5 ? 55 : -55) + 360) % 360,
    };
    return { left, right, truth, initial };
  },
  getPrompt: () => 'Mix the exact 50/50 midpoint color',
  getSubPrompt: () => 'Tune the middle swatch to sit halfway between both sides',
  score(config, guess) {
    const dE = oklchDistance(config.truth, guess);
    const accuracy = errorToAccuracy(dE / 0.28);
    return {
      accuracy,
      detail: `ΔE ${(dE * 100).toFixed(1)} from exact midpoint`,
    };
  },
};

// 22. Even Space (Kern) — KernType-inspired optical spacing balance
export interface KernConfig {
  letters: [string, string, string];
  leftX: number;
  rightX: number;
  truthX: number;
  initialX: number;
}

const KERN_TRIOS: readonly [string, string, string][] = [
  ['A', 'V', 'A'],
  ['H', 'O', 'H'],
  ['T', 'A', 'T'],
  ['M', 'I', 'N'],
  ['W', 'A', 'V'],
  ['S', 'Q', 'U'],
  ['E', 'Y', 'E'],
  ['P', 'O', 'P'],
  ['K', 'E', 'Y'],
  ['V', 'O', 'X'],
];

export const kernGame: GameDefinition<KernConfig, number> = {
  id: 'kern',
  name: 'Even Space',
  family: 'color-optical',
  tagline: 'Balance the letter spacing by eye',
  inputHint: 'Slide letter',
  generate(rng) {
    const letters = pickOne(rng, KERN_TRIOS);
    const leftX = 210;
    const rightX = 790;
    const truthX = (leftX + rightX) / 2;
    const offset = (rng() > 0.5 ? 1 : -1) * randRange(rng, 75, 160);
    return {
      letters,
      leftX,
      rightX,
      truthX,
      initialX: clamp(truthX + offset, leftX + 110, rightX - 110),
    };
  },
  getPrompt: () => 'Center the middle letter perfectly',
  getSubPrompt: () => 'Drag the red letter left or right until gaps look equal',
  score(config, userX) {
    if (!Number.isFinite(userX)) return { accuracy: 0, detail: 'Invalid position' };
    const span = config.rightX - config.leftX;
    const delta = Math.abs(userX - config.truthX);
    const accuracy = errorToAccuracy(delta / (0.28 * span));
    return {
      accuracy,
      detail: `${Math.round(delta)} units off optical center`,
    };
  },
};

export const COLOR_OPTICAL_GAMES = [
  shadeGame,
  oddTileGame,
  midColorGame,
  kernGame,
] as const;
