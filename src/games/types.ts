export type GameFamily =
  | 'point'
  | 'line-angle'
  | 'shape-draw'
  | 'color-optical'
  | 'time-quantity';

export type GameId =
  // Family A: Point & Spatial Memory (7)
  | 'bullseye'
  | 'midpoint'
  | 'mirror'
  | 'equidistant'
  | 'converge'
  | 'parallelogram'
  | 'ghost-dot'
  // Family B: Lines, Cuts & Angles (7)
  | 'slice'
  | 'angle'
  | 'bisect'
  | 'level'
  | 'ratio'
  | 'parallel'
  | 'same-length'
  // Family C: Freehand & Shape Proportions (4)
  | 'circle'
  | 'straight-line'
  | 'area-twin'
  | 'perfect-square'
  // Family D: Color & Optical Spacing (4)
  | 'shade'
  | 'odd-tile'
  | 'mid-color'
  | 'kern'
  // Family E: Time & Quantity (2)
  | 'clock'
  | 'dot-count';

export interface RoundResult {
  /** 0.0 to 100.0 */
  accuracy: number;
  /** Concise human-readable delta e.g. "4.2px off", "1.3° off", "39.4% vs 40%" */
  detail: string;
  /** Optional extra numeric readout for reveal overlay */
  extra?: Record<string, number | string>;
}

export interface GameMeta {
  id: GameId;
  name: string;
  family: GameFamily;
  tagline: string;
  /** Short 1-2 word verb tag shown on Arcade card */
  inputHint: string;
}

export interface GameDefinition<TConfig = unknown, TInput = unknown> extends GameMeta {
  generate: (rng: () => number, difficulty: number) => TConfig;
  getPrompt: (config: TConfig) => string;
  getSubPrompt?: (config: TConfig) => string;
  score: (config: TConfig, input: TInput) => RoundResult;
}

export const FAMILY_LABELS: Record<GameFamily, string> = {
  point: 'Point & Memory',
  'line-angle': 'Lines & Angles',
  'shape-draw': 'Draw & Shape',
  'color-optical': 'Color & Space',
  'time-quantity': 'Time & Count',
};
