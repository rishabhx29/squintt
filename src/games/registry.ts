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

export interface RoundSpec {
  roundIndex: number;
  gameId: GameId;
  seed: string;
  difficulty: number;
  config: unknown;
}

/**
 * Generates today's Daily 7 deterministically from a UTC dateKey (or custom challenge seed).
 * Guarantees 7 unique games spanning at least 4 of the 5 game families, gently escalating difficulty.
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

  // Pick 1 guaranteed game from each of the 5 families first, then 2 more from the remaining pool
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
 * Round 1 (idx 0): 80.0% -> Round 5: 86.0% -> Round 10: 93.5% -> Cap: 96.0%
 */
export function getEndlessThreshold(roundIndex: number): number {
  return Math.min(96, Math.round((80 + roundIndex * 1.5) * 10) / 10);
}

/**
 * Generates an endless round without back-to-back game repeats.
 */
export function generateEndlessRound(
  runSeed: string,
  roundIndex: number,
  prevGameId?: GameId
): RoundSpec {
  const rng = createRng(`squint-endless:${runSeed}:r${roundIndex}`);
  const pool = prevGameId ? ALL_GAMES.filter((g) => g.id !== prevGameId) : ALL_GAMES;
  const chosen = pool[Math.floor(rng() * pool.length)];
  const difficulty = Math.min(1, 0.2 + roundIndex * 0.07);
  const roundSeed = `${runSeed}:endless:${roundIndex}:${chosen.id}`;
  return {
    roundIndex,
    gameId: chosen.id,
    seed: roundSeed,
    difficulty,
    config: chosen.generate(createRng(roundSeed), difficulty),
  };
}

/**
 * Generates a single practice round for a specific game ID.
 */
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
