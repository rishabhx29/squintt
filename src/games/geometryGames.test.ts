import { describe, expect, it } from 'vitest';
import { createRng } from '../lib/rng';
import {
  bullseyeGame,
  convergeGame,
  equidistantGame,
  ghostDotGame,
  midpointGame,
  mirrorGame,
  parallelogramGame,
} from './pointGames';
import {
  angleGame,
  bisectGame,
  levelGame,
  parallelGame,
  ratioGame,
  sameLengthGame,
  sliceGame,
} from './lineAngleGames';

describe('Family A — 7 Point & Memory games', () => {
  const games = [
    bullseyeGame,
    midpointGame,
    mirrorGame,
    equidistantGame,
    convergeGame,
    parallelogramGame,
    ghostDotGame,
  ] as const;

  for (const game of games) {
    it(`${game.id}: exact truth scores 100%, far miss scores < 50%, deterministic`, () => {
      const cfg1 = game.generate(createRng('seed-a'), 0.4);
      const cfg2 = game.generate(createRng('seed-a'), 0.4);
      expect(cfg1).toEqual(cfg2);

      const perfect = game.score(cfg1 as never, cfg1.truth);
      expect(perfect.accuracy).toBe(100);

      const farMiss = game.score(cfg1 as never, { x: cfg1.truth.x + 500, y: cfg1.truth.y + 500 });
      expect(farMiss.accuracy).toBeLessThan(50);
      expect(farMiss.accuracy).toBeGreaterThanOrEqual(0);
    });
  }
});

describe('Family B — 7 Line & Angle games', () => {
  it('slice: scores exact 50% cut near 100% and handles zero-length degenerate drag safely', () => {
    const squareCfg = {
      polygon: [
        { x: 200, y: 200 },
        { x: 800, y: 200 },
        { x: 800, y: 800 },
        { x: 200, y: 800 },
      ],
      targetPct: 50,
      totalArea: 360000,
    };
    expect(sliceGame.score(squareCfg, { a: { x: 500, y: 100 }, b: { x: 500, y: 900 } }).accuracy).toBe(100);
    // Review Focus #1: zero-length drag must not produce NaN
    const degenerate = sliceGame.score(squareCfg, { a: { x: 500, y: 500 }, b: { x: 500, y: 500 } });
    expect(degenerate.accuracy).toBe(0);
    expect(Number.isNaN(degenerate.accuracy)).toBe(false);
  });

  it('angle, bisect, level, ratio, parallel, and same-length score exact truth at 100%', () => {
    const rng = createRng('seed-b');

    const aCfg = angleGame.generate(rng, 0.5);
    expect(angleGame.score(aCfg, aCfg.targetDeg).accuracy).toBe(100);

    const bCfg = bisectGame.generate(rng, 0.5);
    expect(bisectGame.score(bCfg, bCfg.truthDeg).accuracy).toBe(100);

    const lCfg = levelGame.generate(rng, 0.5);
    expect(levelGame.score(lCfg, 0).accuracy).toBe(100);
    expect(levelGame.score(lCfg, 180).accuracy).toBe(100);

    const rCfg = ratioGame.generate(rng, 0.5);
    expect(ratioGame.score(rCfg, rCfg.targetPct).accuracy).toBe(100);

    const pCfg = parallelGame.generate(rng, 0.5);
    expect(parallelGame.score(pCfg, pCfg.refAngleDeg).accuracy).toBe(100);

    const sCfg = sameLengthGame.generate(rng, 0.5);
    expect(sameLengthGame.score(sCfg, sCfg.refLength).accuracy).toBe(100);
    expect(sameLengthGame.score(sCfg, 0).accuracy).toBe(0);
  });
});
