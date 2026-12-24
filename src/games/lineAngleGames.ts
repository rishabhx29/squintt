import {
  Point,
  angleDiffDeg,
  clamp,
  clipPolygonByLine,
  dist,
  errorToAccuracy,
  polygonArea,
} from '../lib/geometry';
import { pickOne, randInt, randRange } from '../lib/rng';
import { GameDefinition } from './types';

// 8. Slice It — Drag a straight cut line to slice off an exact target %
export interface SliceConfig {
  polygon: Point[];
  targetPct: number; // e.g., 50, 40, 33, 25
  totalArea: number;
}

export interface SliceInput {
  a: Point;
  b: Point;
}

function makeSliceShape(rng: () => number): Point[] {
  const kind = pickOne(rng, ['circle', 'triangle', 'quad', 'pentagon', 'house'] as const);
  const cx = 500;
  const cy = 500;
  const rot = randRange(rng, 0, Math.PI * 2);
  const rotPts = (pts: Point[]) =>
    pts.map((p) => ({
      x: cx + p.x * Math.cos(rot) - p.y * Math.sin(rot),
      y: cy + p.x * Math.sin(rot) + p.y * Math.cos(rot),
    }));

  if (kind === 'circle') {
    const r = randRange(rng, 240, 290);
    return Array.from({ length: 48 }, (_, i) => {
      const a = (i / 48) * Math.PI * 2;
      return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
    });
  }
  if (kind === 'triangle') {
    return rotPts([
      { x: 0, y: -290 },
      { x: 280, y: 210 },
      { x: -260, y: 230 },
    ]);
  }
  if (kind === 'house') {
    return rotPts([
      { x: 0, y: -280 },
      { x: 220, y: -70 },
      { x: 200, y: 250 },
      { x: -200, y: 250 },
      { x: -220, y: -70 },
    ]);
  }
  const n = kind === 'quad' ? 4 : 5;
  return rotPts(
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + randRange(rng, -0.18, 0.18);
      const r = randRange(rng, 220, 300);
      return { x: Math.cos(a) * r, y: Math.sin(a) * r };
    })
  );
}

export const sliceGame: GameDefinition<SliceConfig, SliceInput> = {
  id: 'slice',
  name: 'Slice It',
  family: 'line-angle',
  tagline: 'Cut off an exact percentage',
  inputHint: 'Drag cut',
  generate(rng, difficulty) {
    const polygon = makeSliceShape(rng);
    const targets = difficulty < 0.35 ? [50, 40, 30, 25] : [50, 40, 35, 33, 25, 20];
    const targetPct = pickOne(rng, targets);
    return { polygon, targetPct, totalArea: polygonArea(polygon) };
  },
  getPrompt: (c) => `Slice off ${c.targetPct}% of this shape`,
  getSubPrompt: () => 'Drag a straight cut line across the shape',
  score(config, input) {
    if (!input || dist(input.a, input.b) < 25) {
      return { accuracy: 0, detail: 'Cut line too short', extra: { actualPct: 0 } };
    }
    const [h1, h2] = clipPolygonByLine(config.polygon, input.a, input.b);
    const a1 = polygonArea(h1);
    const a2 = polygonArea(h2);
    if (a1 < 1 || a2 < 1 || config.totalArea <= 0) {
      return { accuracy: 0, detail: 'Missed the shape (0%)', extra: { actualPct: 0 } };
    }
    const pct1 = (a1 / config.totalArea) * 100;
    const pct2 = (a2 / config.totalArea) * 100;
    const smaller = Math.min(pct1, pct2);
    const actualPct = Math.round(smaller * 10) / 10;
    const delta = Math.abs(actualPct - config.targetPct);
    const accuracy = errorToAccuracy(delta / 34);
    return {
      accuracy,
      detail: `Cut ${actualPct.toFixed(1)}% (target ${config.targetPct}%)`,
      extra: { actualPct },
    };
  },
};

// 9. Angle Snap — Set an exact angle from a base ray
export interface AngleConfig {
  vertex: Point;
  baseAngleDeg: number;
  targetDeg: number;
  initialUserDeg: number;
}

export const angleGame: GameDefinition<AngleConfig, number> = {
  id: 'angle',
  name: 'Angle Snap',
  family: 'line-angle',
  tagline: 'Dial in an exact angle',
  inputHint: 'Drag ray',
  generate(rng) {
    const baseAngleDeg = randRange(rng, -160, 160);
    const targetDeg = pickOne(rng, [30, 45, 60, 75, 90, 105, 120, 135, 150]);
    const initialUserDeg = clamp(targetDeg + (rng() > 0.5 ? 32 : -32), 15, 168);
    return {
      vertex: { x: 500, y: 540 },
      baseAngleDeg,
      targetDeg,
      initialUserDeg,
    };
  },
  getPrompt: (c) => `Set the angle to ${c.targetDeg}°`,
  getSubPrompt: () => 'Drag the red handle around the vertex',
  score(config, userDeg) {
    if (!Number.isFinite(userDeg)) return { accuracy: 0, detail: 'Invalid angle' };
    const delta = Math.abs(userDeg - config.targetDeg);
    const accuracy = errorToAccuracy(delta / 42);
    return {
      accuracy,
      detail: `${userDeg.toFixed(1)}° (${delta.toFixed(1)}° off)`,
    };
  },
};

// 10. Split the Angle (Bisector)
export interface BisectConfig {
  vertex: Point;
  ray1Deg: number;
  spreadDeg: number;
  truthDeg: number; // midpoint offset from ray1 = spreadDeg / 2
  initialOffsetDeg: number;
}

export const bisectGame: GameDefinition<BisectConfig, number> = {
  id: 'bisect',
  name: 'Split the Angle',
  family: 'line-angle',
  tagline: 'Cut an angle cleanly in half',
  inputHint: 'Drag ray',
  generate(rng) {
    const ray1Deg = randRange(rng, -170, 170);
    const spreadDeg = randInt(rng, 52, 148);
    const truthDeg = spreadDeg / 2;
    const skew = (rng() > 0.5 ? 1 : -1) * randRange(rng, 14, Math.min(34, truthDeg - 10));
    return {
      vertex: { x: 500, y: 530 },
      ray1Deg,
      spreadDeg,
      truthDeg,
      initialOffsetDeg: clamp(truthDeg + skew, 10, spreadDeg - 10),
    };
  },
  getPrompt: () => 'Cut this angle cleanly in half',
  getSubPrompt: () => 'Drag the red ray to the exact bisector',
  score(config, userOffsetDeg) {
    if (!Number.isFinite(userOffsetDeg)) return { accuracy: 0, detail: 'Invalid angle' };
    const delta = Math.abs(userOffsetDeg - config.truthDeg);
    const accuracy = errorToAccuracy(delta / 22);
    return {
      accuracy,
      detail: `${delta.toFixed(1)}° off half (${config.truthDeg.toFixed(1)}°)`,
    };
  },
};

// 11. Level It — Horizon tilt back to 0.0°
export interface LevelConfig {
  initialDeg: number;
  targetDeg: number; // 0 (horizontal)
  barLength: number;
}

export const levelGame: GameDefinition<LevelConfig, number> = {
  id: 'level',
  name: 'Level It',
  family: 'line-angle',
  tagline: 'Make the bar dead-level',
  inputHint: 'Rotate bar',
  generate(rng) {
    const sign = rng() > 0.5 ? 1 : -1;
    const initialDeg = sign * randRange(rng, 9, 34);
    return { initialDeg, targetDeg: 0, barLength: randRange(rng, 520, 680) };
  },
  getPrompt: () => 'Make the bar dead-level',
  getSubPrompt: () => 'Drag either end until it sits at 0.0°',
  score(config, userDeg) {
    if (!Number.isFinite(userDeg)) return { accuracy: 0, detail: 'Invalid angle' };
    const delta = angleDiffDeg(userDeg, config.targetDeg, 180);
    const accuracy = errorToAccuracy(delta / 16);
    return {
      accuracy,
      detail: delta < 0.15 ? 'Dead level (0.0°)' : `Tilted by ${delta.toFixed(1)}°`,
    };
  },
};

// 12. Split the Line (Ratio Bar)
export interface RatioConfig {
  a: Point;
  b: Point;
  targetPct: number; // 15..85
  initialPct: number;
}

export const ratioGame: GameDefinition<RatioConfig, number> = {
  id: 'ratio',
  name: 'Split the Line',
  family: 'line-angle',
  tagline: 'Place the tick at an exact %',
  inputHint: 'Slide tick',
  generate(rng) {
    const tilt = randRange(rng, -0.28, 0.28);
    const halfLen = randRange(rng, 290, 380);
    const cx = 500;
    const cy = 500;
    const a = { x: cx - Math.cos(tilt) * halfLen, y: cy - Math.sin(tilt) * halfLen };
    const b = { x: cx + Math.cos(tilt) * halfLen, y: cy + Math.sin(tilt) * halfLen };
    const targetPct = pickOne(rng, [20, 25, 33, 37, 40, 62, 67, 75, 80]);
    const initialPct = targetPct > 50 ? 22 : 78;
    return { a, b, targetPct, initialPct };
  },
  getPrompt: (c) => `Place the mark at ${c.targetPct}%`,
  getSubPrompt: () => 'Measured from the left endpoint',
  score(config, userPct) {
    if (!Number.isFinite(userPct)) return { accuracy: 0, detail: 'Invalid position' };
    const clamped = clamp(userPct, 0, 100);
    const delta = Math.abs(clamped - config.targetPct);
    const accuracy = errorToAccuracy(delta / 28);
    return {
      accuracy,
      detail: `Placed at ${clamped.toFixed(1)}% (${delta.toFixed(1)}% off)`,
    };
  },
};

// 13. Parallel — Rotate an offset line until perfectly parallel
export interface ParallelConfig {
  refCenter: Point;
  userCenter: Point;
  refAngleDeg: number;
  initialUserDeg: number;
  length: number;
}

export const parallelGame: GameDefinition<ParallelConfig, number> = {
  id: 'parallel',
  name: 'Parallel',
  family: 'line-angle',
  tagline: 'Align two offset lines',
  inputHint: 'Rotate line',
  generate(rng) {
    const refAngleDeg = randRange(rng, -68, 68);
    const offsetSign = rng() > 0.5 ? 1 : -1;
    const initialUserDeg = refAngleDeg + offsetSign * randRange(rng, 14, 38);
    return {
      refCenter: { x: randRange(rng, 340, 440), y: 310 },
      userCenter: { x: randRange(rng, 540, 660), y: 690 },
      refAngleDeg,
      initialUserDeg,
      length: randRange(rng, 380, 480),
    };
  },
  getPrompt: () => 'Make the red line parallel',
  getSubPrompt: () => 'Drag either handle to match the black line angle',
  score(config, userDeg) {
    if (!Number.isFinite(userDeg)) return { accuracy: 0, detail: 'Invalid angle' };
    const delta = angleDiffDeg(userDeg, config.refAngleDeg, 180);
    const accuracy = errorToAccuracy(delta / 20);
    return {
      accuracy,
      detail: `${delta.toFixed(1)}° off parallel`,
    };
  },
};

// 14. Same Length — Vertical-horizontal / slanted optical illusion
export interface SameLengthConfig {
  refA: Point;
  refB: Point;
  refLength: number;
  userAnchor: Point;
  userAngleRad: number;
  initialLength: number;
}

export const sameLengthGame: GameDefinition<SameLengthConfig, number> = {
  id: 'same-length',
  name: 'Same Length',
  family: 'line-angle',
  tagline: 'Match the line length at another angle',
  inputHint: 'Drag length',
  generate(rng) {
    const refLength = randRange(rng, 220, 360);
    // Horizontal reference on top, vertical/slanted user line below (triggers vertical-horizontal illusion!)
    const refAngle = randRange(rng, -0.18, 0.18);
    const refCx = randRange(rng, 420, 580);
    const refCy = 250;
    const refA = {
      x: refCx - (Math.cos(refAngle) * refLength) / 2,
      y: refCy - (Math.sin(refAngle) * refLength) / 2,
    };
    const refB = {
      x: refCx + (Math.cos(refAngle) * refLength) / 2,
      y: refCy + (Math.sin(refAngle) * refLength) / 2,
    };
    const userAngleRad = Math.PI / 2 + randRange(rng, -0.35, 0.35);
    const userAnchor = { x: randRange(rng, 440, 560), y: 420 };
    const initialLength = clamp(refLength * (rng() > 0.5 ? 0.55 : 1.35), 110, 440);
    return { refA, refB, refLength, userAnchor, userAngleRad, initialLength };
  },
  getPrompt: () => 'Match the exact length',
  getSubPrompt: () => 'Drag the red tip until both lines are equal',
  score(config, userLength) {
    if (!Number.isFinite(userLength) || userLength <= 0) {
      return { accuracy: 0, detail: 'Invalid length' };
    }
    const pctDiff = ((userLength - config.refLength) / config.refLength) * 100;
    const accuracy = errorToAccuracy(Math.abs(userLength - config.refLength) / (0.35 * config.refLength));
    const sign = pctDiff >= 0 ? '+' : '';
    return {
      accuracy,
      detail: `${sign}${pctDiff.toFixed(1)}% vs reference`,
    };
  },
};

export const LINE_ANGLE_GAMES = [
  sliceGame,
  angleGame,
  bisectGame,
  levelGame,
  ratioGame,
  parallelGame,
  sameLengthGame,
] as const;
