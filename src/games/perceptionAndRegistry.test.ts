import { describe, expect, it } from 'vitest';
import { createRng } from '../lib/rng';
import {
  ALL_GAMES,
  GAME_MAP,
  generateDailySeven,
  generateEndlessRound,
  generateGauntletTen,
  getEndlessThreshold,
  getGauntletThreshold,
} from './registry';
import { areaTwinGame, circleGame, perfectSquareGame, straightLineGame } from './shapeDrawGames';
import { kernGame, midColorGame, oddTileGame, shadeGame } from './colorOpticalGames';
import { CLOCK_ARMING_GUARD_MS, clockGame, dotCountGame } from './timeQuantityGames';

describe('Family C — Freehand & Shape games', () => {
  it('circle and straight-line handle 1-point degenerate strokes safely (Review Focus #1)', () => {
    const cCfg = circleGame.generate(createRng('c1'), 0.5);
    expect(circleGame.score(cCfg, [{ x: 500, y: 500 }]).accuracy).toBe(0);
    expect(Number.isNaN(circleGame.score(cCfg, []).accuracy)).toBe(false);

    // Perfect sampled circle around center scores >= 96%
    const perfectPts = Array.from({ length: 72 }, (_, i) => {
      const a = (i / 72) * Math.PI * 2;
      return { x: cCfg.center.x + Math.cos(a) * 200, y: cCfg.center.y + Math.sin(a) * 200 };
    });
    perfectPts.push(perfectPts[0]);
    expect(circleGame.score(cCfg, perfectPts).accuracy).toBeGreaterThanOrEqual(96);

    const sCfg = straightLineGame.generate(createRng('s1'), 0.5);
    expect(straightLineGame.score(sCfg, [{ x: 100, y: 100 }]).accuracy).toBe(0);
    const perfectLine = Array.from({ length: 20 }, (_, i) => ({
      x: sCfg.a.x + ((sCfg.b.x - sCfg.a.x) * i) / 19,
      y: sCfg.a.y + ((sCfg.b.y - sCfg.a.y) * i) / 19,
    }));
    expect(straightLineGame.score(sCfg, perfectLine).accuracy).toBe(100);
  });

  it('area-twin and perfect-square score exact truth at 100%', () => {
    const aCfg = areaTwinGame.generate(createRng('at1'), 0.4);
    expect(areaTwinGame.score(aCfg, aCfg.truthSize).accuracy).toBe(100);

    const pCfg = perfectSquareGame.generate(createRng('ps1'), 0.3);
    expect(perfectSquareGame.score(pCfg, pCfg.truthWidth).accuracy).toBe(100);
  });
});

describe('Family D & E — Color, Optical, Time & Quantity games', () => {
  it('shade, mid-color, odd-tile, and kern score exact answers cleanly', () => {
    const shCfg = shadeGame.generate(createRng('sh1'), 0.5);
    expect(shadeGame.score(shCfg, shCfg.target).accuracy).toBe(100);

    const mcCfg = midColorGame.generate(createRng('mc1'), 0.5);
    expect(midColorGame.score(mcCfg, mcCfg.truth).accuracy).toBe(100);

    const otCfg = oddTileGame.generate(createRng('ot1'), 0.5);
    expect(otCfg.oddIndex).toBeGreaterThanOrEqual(0);
    expect(otCfg.oddIndex).toBeLessThan(otCfg.gridSize * otCfg.gridSize);
    expect(oddTileGame.score(otCfg, { pickedIndex: otCfg.oddIndex, elapsedMs: 900 }).accuracy).toBe(100);
    expect(oddTileGame.score(otCfg, { pickedIndex: (otCfg.oddIndex + 1) % (otCfg.gridSize * otCfg.gridSize), elapsedMs: 900 }).accuracy).toBe(0);

    const kCfg = kernGame.generate(createRng('k1'), 0.5);
    expect(kernGame.score(kCfg, kCfg.truthX).accuracy).toBe(100);
  });

  it('clock arming guard and dot-count non-overlapping generation', () => {
    expect(CLOCK_ARMING_GUARD_MS).toBe(250);
    const clkCfg = clockGame.generate(createRng('clk1'), 0.5);
    expect(clockGame.score(clkCfg, clkCfg.targetSec).accuracy).toBe(100);

    const dotCfg = dotCountGame.generate(createRng('dot1'), 0.6);
    expect(dotCfg.dots.length).toBe(dotCfg.actualCount);
    expect(dotCountGame.score(dotCfg, dotCfg.actualCount).accuracy).toBe(100);
    for (const p of dotCfg.dots) {
      expect(p.x).toBeGreaterThanOrEqual(100);
      expect(p.x).toBeLessThanOrEqual(900);
    }
  });
});

describe('24-game registry & Daily 7 determinism (Review Focus #3)', () => {
  it('registers all 24 unique games', () => {
    expect(ALL_GAMES.length).toBe(24);
    expect(new Set(ALL_GAMES.map((g) => g.id)).size).toBe(24);
  });

  it('generates identical Daily 7 across runs with 7 unique games and >= 4 families', () => {
    const d1 = generateDailySeven('2026-12-24');
    const d2 = generateDailySeven('2026-12-24');
    expect(d1).toEqual(d2);
    expect(d1.length).toBe(7);
    expect(new Set(d1.map((r) => r.gameId)).size).toBe(7);

    const families = new Set(d1.map((r) => GAME_MAP[r.gameId].family));
    expect(families.size).toBeGreaterThanOrEqual(4);
  });

  it('endless threshold tightens and never repeats back-to-back games', () => {
    expect(getEndlessThreshold(0)).toBe(55);
    expect(getEndlessThreshold(4)).toBe(71);
    expect(getEndlessThreshold(30)).toBe(96.5);

    const r1 = generateEndlessRound('run-xyz', 0);
    const r2 = generateEndlessRound('run-xyz', 1, r1.gameId);
    expect(r2.gameId).not.toBe(r1.gameId);
  });

  it('gauntlet 10 picks 10 unique games in randomized order with 50% -> 97% tightening curve', () => {
    const g1 = generateGauntletTen('seed-one');
    const g2 = generateGauntletTen('seed-two');
    expect(g1.length).toBe(10);
    expect(new Set(g1.map((r) => r.gameId)).size).toBe(10);
    expect(g1.map((r) => r.gameId)).not.toEqual(g2.map((r) => r.gameId));
    expect(getGauntletThreshold(0)).toBe(50);
    expect(getGauntletThreshold(9)).toBe(97);
    for (let i = 1; i < 10; i++) {
      expect(getGauntletThreshold(i)).toBeGreaterThan(getGauntletThreshold(i - 1));
    }
  });
});
