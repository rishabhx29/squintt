import {
  Point,
  clamp,
  dist,
  errorToAccuracy,
  pointToSegmentDistance,
} from '../lib/geometry';
import { pickOne, randRange } from '../lib/rng';
import { GameDefinition } from './types';

// 15. Perfect Circle — Freehand 1-stroke circle around center anchor
export interface CircleConfig {
  center: Point;
  guideRadius: number;
}

export const circleGame: GameDefinition<CircleConfig, Point[]> = {
  id: 'circle',
  name: 'Perfect Circle',
  family: 'shape-draw',
  tagline: 'Draw a circle in one stroke',
  inputHint: 'Draw loop',
  generate(rng) {
    return {
      center: { x: randRange(rng, 470, 530), y: randRange(rng, 470, 530) },
      guideRadius: randRange(rng, 210, 260),
    };
  },
  getPrompt: () => 'Draw a perfect circle around the dot',
  getSubPrompt: () => 'One smooth continuous stroke — any size',
  score(config, points) {
    if (!points || points.length < 10) {
      return { accuracy: 0, detail: 'Too short — draw a full loop', extra: { meanRadius: 0 } };
    }
    const radii = points.map((p) => dist(p, config.center));
    const meanR = radii.reduce((a, b) => a + b, 0) / radii.length;
    if (meanR < 55) {
      return { accuracy: 0, detail: 'Too tiny — draw wider around the dot', extra: { meanRadius: meanR } };
    }

    // Angular coverage via 36 buckets (10° each)
    const buckets = new Set<number>();
    for (const p of points) {
      let deg = (Math.atan2(p.y - config.center.y, p.x - config.center.x) * 180) / Math.PI;
      if (deg < 0) deg += 360;
      buckets.add(Math.floor(deg / 10) % 36);
    }
    const coverage = buckets.size / 36;
    if (coverage < 0.72) {
      return {
        accuracy: Math.round(coverage * 45 * 10) / 10,
        detail: `Incomplete circle (${Math.round(coverage * 100)}% around)`,
        extra: { meanRadius: meanR },
      };
    }

    const variance =
      radii.reduce((acc, r) => acc + (r - meanR) * (r - meanR), 0) / radii.length;
    const radialCv = Math.sqrt(variance) / meanR;
    const closureGap = dist(points[0], points[points.length - 1]) / (2 * meanR);
    const coveragePenalty = Math.max(0, 1 - coverage) * 1.4;
    const combinedErr = radialCv * 3.1 + closureGap * 0.35 + coveragePenalty;
    const accuracy = errorToAccuracy(combinedErr);

    return {
      accuracy,
      detail: `±${(radialCv * 100).toFixed(1)}% radial wobble`,
      extra: { meanRadius: meanR },
    };
  },
};

// 16. Dead Straight — Connect Dot A to Dot B in one freehand stroke
export interface StraightLineConfig {
  a: Point;
  b: Point;
  length: number;
}

export const straightLineGame: GameDefinition<StraightLineConfig, Point[]> = {
  id: 'straight-line',
  name: 'Dead Straight',
  family: 'shape-draw',
  tagline: 'Connect two dots without wobbling',
  inputHint: 'Draw line',
  generate(rng) {
    const angle = randRange(rng, -0.75, 0.75) + (rng() > 0.5 ? Math.PI / 2 : 0);
    const halfLen = randRange(rng, 290, 360);
    const cx = 500;
    const cy = 500;
    const a = { x: cx - Math.cos(angle) * halfLen, y: cy - Math.sin(angle) * halfLen };
    const b = { x: cx + Math.cos(angle) * halfLen, y: cy + Math.sin(angle) * halfLen };
    return { a, b, length: halfLen * 2 };
  },
  getPrompt: () => 'Connect the two dots in one straight stroke',
  getSubPrompt: () => 'Start on one dot, end on the other',
  score(config, points) {
    if (!points || points.length < 6) {
      return { accuracy: 0, detail: 'Stroke too short' };
    }
    const start = points[0];
    const end = points[points.length - 1];
    // User can draw A->B or B->A
    const errAB = dist(start, config.a) + dist(end, config.b);
    const errBA = dist(start, config.b) + dist(end, config.a);
    const endpointErr = Math.min(errAB, errBA);

    if (dist(start, end) < config.length * 0.45) {
      return { accuracy: 0, detail: 'Did not reach the other dot' };
    }

    const sqSum = points.reduce((acc, p) => {
      const d = pointToSegmentDistance(p, config.a, config.b);
      return acc + d * d;
    }, 0);
    const rmsWobble = Math.sqrt(sqSum / points.length);
    const normErr = rmsWobble / 42 + endpointErr / (config.length * 1.1);
    const accuracy = errorToAccuracy(normErr);

    return {
      accuracy,
      detail: `${rmsWobble.toFixed(1)} units avg wobble`,
    };
  },
};

// 17. Area Twin — Resize a different shape until both have the exact same area
export type TwinShapeKind = 'square' | 'circle' | 'triangle' | 'hexagon';

export interface AreaTwinConfig {
  refKind: TwinShapeKind;
  userKind: TwinShapeKind;
  refSize: number; // characteristic dimension (side for square/tri, radius for circle/hex)
  refArea: number;
  truthSize: number;
  initialUserSize: number;
}

export function shapeArea(kind: TwinShapeKind, size: number): number {
  switch (kind) {
    case 'square':
      return size * size;
    case 'circle':
      return Math.PI * size * size;
    case 'triangle':
      // Equilateral triangle with side = size
      return (Math.sqrt(3) / 4) * size * size;
    case 'hexagon':
      // Regular hexagon with circumradius = size
      return ((3 * Math.sqrt(3)) / 2) * size * size;
  }
}

export function sizeForArea(kind: TwinShapeKind, area: number): number {
  switch (kind) {
    case 'square':
      return Math.sqrt(area);
    case 'circle':
      return Math.sqrt(area / Math.PI);
    case 'triangle':
      return Math.sqrt((4 * area) / Math.sqrt(3));
    case 'hexagon':
      return Math.sqrt((2 * area) / (3 * Math.sqrt(3)));
  }
}

export const areaTwinGame: GameDefinition<AreaTwinConfig, number> = {
  id: 'area-twin',
  name: 'Area Twin',
  family: 'shape-draw',
  tagline: 'Match exact area across different shapes',
  inputHint: 'Resize shape',
  generate(rng) {
    const kinds: TwinShapeKind[] = ['square', 'circle', 'triangle', 'hexagon'];
    const refKind = pickOne(rng, kinds);
    const userKind = pickOne(rng, kinds.filter((k) => k !== refKind));
    const targetArea = randRange(rng, 26000, 48000);
    const refSize = sizeForArea(refKind, targetArea);
    const truthSize = sizeForArea(userKind, targetArea);
    const initialUserSize = clamp(
      truthSize * (rng() > 0.5 ? randRange(rng, 0.55, 0.72) : randRange(rng, 1.28, 1.48)),
      50,
      360
    );
    return { refKind, userKind, refSize, refArea: targetArea, truthSize, initialUserSize };
  },
  getPrompt: () => 'Match the exact area of the black shape',
  getSubPrompt: () => 'Drag the slider until both shapes hold the same ink',
  score(config, userSize) {
    if (!Number.isFinite(userSize) || userSize <= 0) {
      return { accuracy: 0, detail: 'Invalid size' };
    }
    const userArea = shapeArea(config.userKind, userSize);
    const normErr =
      Math.abs(Math.sqrt(userArea) - Math.sqrt(config.refArea)) /
      (0.42 * Math.sqrt(config.refArea));
    const pctDiff = ((userArea - config.refArea) / config.refArea) * 100;
    const sign = pctDiff >= 0 ? '+' : '';
    return {
      accuracy: errorToAccuracy(normErr),
      detail: `Area ${sign}${pctDiff.toFixed(1)}% vs target`,
    };
  },
};

// 18. Exact Square — Resize a stretched/squished rectangle to exact 1:1 (or 2:1)
export interface PerfectSquareConfig {
  fixedHeight: number;
  targetRatio: number; // width / height (1 or 2)
  truthWidth: number;
  initialWidth: number;
  ratioLabel: string;
}

export const perfectSquareGame: GameDefinition<PerfectSquareConfig, number> = {
  id: 'perfect-square',
  name: 'Exact Square',
  family: 'shape-draw',
  tagline: 'Dial in a dead-on 1:1 square',
  inputHint: 'Drag width',
  generate(rng, difficulty) {
    const isTwoToOne = difficulty > 0.5 && rng() > 0.65;
    const targetRatio = isTwoToOne ? 2 : 1;
    const fixedHeight = isTwoToOne ? randRange(rng, 210, 270) : randRange(rng, 300, 420);
    const truthWidth = fixedHeight * targetRatio;
    const skew = rng() > 0.5 ? randRange(rng, 0.58, 0.76) : randRange(rng, 1.26, 1.46);
    const initialWidth = clamp(truthWidth * skew, 120, 820);
    return {
      fixedHeight,
      targetRatio,
      truthWidth,
      initialWidth,
      ratioLabel: isTwoToOne ? '2:1 rectangle' : '1:1 square',
    };
  },
  getPrompt: (c) => `Make a perfect ${c.ratioLabel}`,
  getSubPrompt: () => 'Drag the red side edge to dial in exact proportions',
  score(config, userWidth) {
    if (!Number.isFinite(userWidth) || userWidth <= 0) {
      return { accuracy: 0, detail: 'Invalid width' };
    }
    const userRatio = userWidth / config.fixedHeight;
    const logErr = Math.abs(Math.log(userRatio / config.targetRatio));
    const accuracy = errorToAccuracy(logErr / 0.36);
    return {
      accuracy,
      detail: `Ratio ${userRatio.toFixed(2)}:1 (target ${config.targetRatio}:1)`,
    };
  },
};

export const SHAPE_DRAW_GAMES = [
  circleGame,
  straightLineGame,
  areaTwinGame,
  perfectSquareGame,
] as const;
