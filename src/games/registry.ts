import { createRng, shuffle } from '../lib/rng';
import { COLOR_OPTICAL_GAMES } from './colorOpticalGames';
import { LINE_ANGLE_GAMES } from './lineAngleGames';
import { POINT_GAMES } from './pointGames';
import { SHAPE_DRAW_GAMES } from './shapeDrawGames';
import { TIME_QUANTITY_GAMES } from './timeQuantityGames';
import { GameDefinition, GameFamily, GameId } from './types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const ALL_GAMES: readonly GameDefinition<any, any>[] = [
  ...POINT_GAMES,
  ...LINE_ANGLE_GAMES,
  ...SHAPE_DRAW_GAMES,
  ...COLOR_OPTICAL_GAMES,
  ...TIME_QUANTITY_GAMES,
];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const GAME_MAP: Record<GameId, GameDefinition<any, any>> = Object.fromEntries(
  ALL_GAMES.map((g) => [g.id, g])
// eslint-disable-next-line @typescript-eslint/no-explicit-any
) as Record<GameId, GameDefinition<any, any>>;

/** Fast-action games suitable for 60s Speed Run (excludes waiting/memorize timers) */
const SPEED_RUN_EXCLUDED = new Set<GameId>(['clock', 'shade', 'ghost-dot', 'dot-count']);
export const SPEED_RUN_GAMES = ALL_GAMES.filter((g) => !SPEED_RUN_EXCLUDED.has(g.id));

export interface RoundSpec {
  roundIndex: number;
  gameId: GameId;
  seed: string;
  difficulty: number;
  config: unknown;
}

/**
 * Main Mode — 10-Round Gauntlet shrinking tolerance curve:
 * Starts forgiving at 50% on Round 1 and tightens every round up to 97% on Round 10!
 */
export const GAUNTLET_THRESHOLDS = [50, 60, 68, 74, 80, 85, 89, 92, 95, 97] as const;

export function getGauntletThreshold(roundIndex: number): number {
  const idx = Math.max(0, Math.min(GAUNTLET_THRESHOLDS.length - 1, roundIndex));
  return GAUNTLET_THRESHOLDS[idx];
}

/**
 * Generates a fresh randomized 10-game Gauntlet run in random order with 10 distinct games.
 */
export function generateGauntletTen(runSeed: string): RoundSpec[] {
  const rng = createRng(`squint-gauntlet-v1:${runSeed}`);
  const picked = shuffle(rng, ALL_GAMES).slice(0, 10);
  return picked.map((game, idx) => {
    const difficulty = Math.min(0.95, 0.1 + idx * 0.095);
    const roundSeed = `${runSeed}:g${idx}:${game.id}`;
    return {
      roundIndex: idx,
      gameId: game.id,
      seed: roundSeed,
      difficulty,
      config: game.generate(createRng(roundSeed), difficulty),
    };
  });
}

/**
 * Generates today's Daily 7 deterministically from a UTC dateKey (or custom `?vs=` seed).
 * Guarantees 7 unique games spanning at least 4 of the 5 game families.
 */
export function generateDailySeven(seedKey: string): RoundSpec[] {
  const rng = createRng(`squint-daily-v1:${seedKey}`);
  const families: GameFamily[] = [
    'point',
    'line-angle',
    'shape-draw',
    'color-optical',
    'time-quantity',
  ];

  const selectedIds = new Set<GameId>();
  const picked: GameId[] = [];

  for (const fam of shuffle(rng, families)) {
    const famGames = ALL_GAMES.filter((g) => g.family === fam);
    const chosen = shuffle(rng, famGames)[0];
    if (chosen && !selectedIds.has(chosen.id)) {
      selectedIds.add(chosen.id);
      picked.push(chosen.id);
    }
  }

  const remaining = shuffle(
    rng,
    ALL_GAMES.filter((g) => !selectedIds.has(g.id))
  );
  for (const extra of remaining) {
    if (picked.length >= 7) break;
    selectedIds.add(extra.id);
    picked.push(extra.id);
  }

  const ordered = shuffle(rng, picked);
  return ordered.map((gameId, idx) => {
    const difficulty = Math.min(0.95, 0.15 + idx * 0.12);
    const roundSeed = `${seedKey}:r${idx}:${gameId}`;
    const game = GAME_MAP[gameId];
    return {
      roundIndex: idx,
      gameId,
      seed: roundSeed,
      difficulty,
      config: game.generate(createRng(roundSeed), difficulty),
    };
  });
}

/**
 * Endless Streak shrinking tolerance curve:
 * Starts at 55% and ramps smoothly up to 96.5%.
 */
export function getEndlessThreshold(roundIndex: number): number {
  const raw = 55 + roundIndex * 4 - Math.max(0, roundIndex - 6) * 2.5;
  return Math.min(96.5, Math.round(raw * 10) / 10);
}

/**
 * Three Lives shrinking tolerance curve:
 * Starts at 60% and tightens gently toward 95%.
 */
export function getThreeLivesThreshold(roundIndex: number): number {
  const raw = 60 + roundIndex * 3 - Math.max(0, roundIndex - 7) * 1.8;
  return Math.min(95, Math.round(raw * 10) / 10);
}

/**
 * Generates an endless / three-lives round with shuffled bag fairness so you see varied games in random order.
 */
export function generateRandomRound(
  runSeed: string,
  roundIndex: number,
  prevGameId?: GameId,
  poolOverride?: readonly GameDefinition<any, any>[]
): RoundSpec {
  const basePool = poolOverride ?? ALL_GAMES;
  const rng = createRng(`squint-rand:${runSeed}:r${roundIndex}`);
  const pool = prevGameId ? basePool.filter((g) => g.id !== prevGameId) : basePool;
  const chosen = pool[Math.floor(rng() * pool.length)];
  const difficulty = Math.min(1, 0.15 + roundIndex * 0.065);
  const roundSeed = `${runSeed}:rand:${roundIndex}:${chosen.id}`;
  return {
    roundIndex,
    gameId: chosen.id,
    seed: roundSeed,
    difficulty,
    config: chosen.generate(createRng(roundSeed), difficulty),
  };
}

export function generateEndlessRound(
  runSeed: string,
  roundIndex: number,
  prevGameId?: GameId
): RoundSpec {
  return generateRandomRound(runSeed, roundIndex, prevGameId, ALL_GAMES);
}

export function generateSpeedRunRound(
  runSeed: string,
  roundIndex: number,
  prevGameId?: GameId
): RoundSpec {
  return generateRandomRound(runSeed, roundIndex, prevGameId, SPEED_RUN_GAMES);
}

export function generateArcadeRound(gameId: GameId, attemptIndex: number, runSeed: string): RoundSpec {
  const game = GAME_MAP[gameId];
  const difficulty = Math.min(0.9, 0.25 + (attemptIndex % 5) * 0.15);
  const roundSeed = `${runSeed}:arcade:${gameId}:${attemptIndex}`;
  return {
    roundIndex: attemptIndex,
    gameId,
    seed: roundSeed,
    difficulty,
    config: game.generate(createRng(roundSeed), difficulty),
  };
}
