import { Point, clamp, dist, errorToAccuracy } from '../lib/geometry';
import { pickOne, randInt, randRange } from '../lib/rng';
import { GameDefinition } from './types';

// 23. Hidden Clock — Internal time sense (fades out after 1.0s)
export const CLOCK_ARMING_GUARD_MS = 250;
export const CLOCK_HIDE_AT_MS = 1000;

export interface ClockConfig {
  targetSec: number;
  hideAtSec: number;
}

export const clockGame: GameDefinition<ClockConfig, number> = {
  id: 'clock',
  name: 'Hidden Clock',
  family: 'time-quantity',
  tagline: 'Stop the invisible timer dead-on',
  inputHint: 'Tap timer',
  generate(rng, difficulty) {
    const easyTargets = [3.0, 3.5, 4.0, 4.2, 5.0];
    const spicyTargets = [3.33, 4.2, 4.5, 5.25, 6.0, 6.5];
    const targetSec = pickOne(rng, difficulty < 0.45 ? easyTargets : spicyTargets);
    return { targetSec, hideAtSec: CLOCK_HIDE_AT_MS / 1000 };
  },
  getPrompt: (c) => `Stop the clock at ${c.targetSec.toFixed(2)}s`,
  getSubPrompt: () => 'The display fades out after 1.00s — count in your head',
  score(config, actualSec) {
    if (!Number.isFinite(actualSec) || actualSec <= 0) {
      return { accuracy: 0, detail: 'Timer not run' };
    }
    const delta = actualSec - config.targetSec;
    const accuracy = errorToAccuracy(Math.abs(delta) / (0.35 * config.targetSec));
    const sign = delta >= 0 ? '+' : '';
    return {
      accuracy,
      detail: `${actualSec.toFixed(2)}s (${sign}${delta.toFixed(2)}s)`,
    };
  },
};

// 24. Dot Swarm — Viral Perceptle-style numerosity flash estimation
export interface DotCountConfig {
  dots: Point[];
  dotRadius: number;
  actualCount: number;
  minGuess: number;
  maxGuess: number;
  flashMs: number;
}

export const dotCountGame: GameDefinition<DotCountConfig, number> = {
  id: 'dot-count',
  name: 'Dot Swarm',
  family: 'time-quantity',
  tagline: 'Estimate how many dots flashed',
  inputHint: 'Slide count',
  generate(rng, difficulty) {
    const minCount = difficulty < 0.3 ? 14 : 20;
    const maxCount = difficulty < 0.3 ? 38 : 66;
    const actualCount = randInt(rng, minCount, maxCount);
    const dotRadius = actualCount > 45 ? 16 : 20;
    const minSpacing = dotRadius * 2.7;

    const dots: Point[] = [];
    let attempts = 0;
    while (dots.length < actualCount && attempts < 3000) {
      attempts++;
      const candidate = {
        x: randRange(rng, 110, 890),
        y: randRange(rng, 110, 890),
      };
      let ok = true;
      for (const existing of dots) {
        if (dist(existing, candidate) < minSpacing) {
          ok = false;
          break;
        }
      }
      if (ok) dots.push(candidate);
    }

    const finalCount = dots.length;
    const minGuess = Math.max(5, Math.floor(finalCount * 0.45));
    const maxGuess = Math.min(99, Math.ceil(finalCount * 1.65));
    const flashMs = Math.max(1250, Math.round(1700 - difficulty * 350));

    return {
      dots,
      dotRadius,
      actualCount: finalCount,
      minGuess,
      maxGuess,
      flashMs,
    };
  },
  getPrompt: () => 'How many dots were on screen?',
  getSubPrompt: () => 'Watch closely — they vanish fast',
  score(config, userGuess) {
    if (!Number.isFinite(userGuess)) return { accuracy: 0, detail: 'Invalid guess' };
    const rounded = Math.round(clamp(userGuess, 1, 200));
    const diff = rounded - config.actualCount;
    const accuracy = errorToAccuracy(Math.abs(diff) / (0.4 * config.actualCount));
    const sign = diff > 0 ? '+' : '';
    return {
      accuracy,
      detail: `Guessed ${rounded} vs ${config.actualCount} (${diff === 0 ? 'exact!' : `${sign}${diff}`})`,
    };
  },
};

export const TIME_QUANTITY_GAMES = [clockGame, dotCountGame] as const;
