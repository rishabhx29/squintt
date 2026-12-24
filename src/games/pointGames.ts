import {
  Point,
  circumcenter,
  dist,
  errorToAccuracy,
  lineIntersection,
  polygonBoundingRadius,
  polygonCentroid,
  reflectPointAcrossLine,
} from '../lib/geometry';
import { pickOne, randInt, randRange } from '../lib/rng';
import { GameDefinition } from './types';

// 1. Bullseye — Tap the exact center of mass (centroid) of an irregular shape
export interface BullseyeConfig {
  polygon: Point[];
  truth: Point;
  boundingRadius: number;
}

function makeIrregularPolygon(rng: () => number, difficulty: number): Point[] {
  const kind = pickOne(rng, ['convex', 'lshape', 'trapezoid', 'pentagon'] as const);
  const cx = randRange(rng, 440, 560);
  const cy = randRange(rng, 440, 560);
  const rot = randRange(rng, 0, Math.PI * 2);
  const rotate = (pts: Point[]) =>
    pts.map((p) => ({
      x: cx + p.x * Math.cos(rot) - p.y * Math.sin(rot),
      y: cy + p.x * Math.sin(rot) + p.y * Math.cos(rot),
    }));

  if (kind === 'lshape') {
    const w = randRange(rng, 220, 290);
    const h = randRange(rng, 230, 300);
    const t = randRange(rng, 85, 130);
    return rotate([
      { x: -w / 2, y: -h / 2 },
      { x: -w / 2 + t, y: -h / 2 },
      { x: -w / 2 + t, y: h / 2 - t },
      { x: w / 2, y: h / 2 - t },
      { x: w / 2, y: h / 2 },
      { x: -w / 2, y: h / 2 },
    ]);
  }

  if (kind === 'trapezoid') {
    const topW = randRange(rng, 100, 170);
    const botW = randRange(rng, 260, 350);
    const h = randRange(rng, 190, 260);
    const skew = randRange(rng, -55, 55);
    return rotate([
      { x: -topW / 2 + skew, y: -h / 2 },
      { x: topW / 2 + skew, y: -h / 2 },
      { x: botW / 2, y: h / 2 },
      { x: -botW / 2, y: h / 2 },
    ]);
  }

  const sides = kind === 'pentagon' ? 5 : randInt(rng, 6, 8);
  const jitter = 0.22 + difficulty * 0.12;
  const pts: Point[] = [];
  for (let i = 0; i < sides; i++) {
    const angle = (i / sides) * Math.PI * 2 + randRange(rng, -0.15, 0.15);
    const r = randRange(rng, 185 * (1 - jitter), 270);
    pts.push({ x: Math.cos(angle) * r, y: Math.sin(angle) * r });
  }
  return rotate(pts);
}

export const bullseyeGame: GameDefinition<BullseyeConfig, Point> = {
  id: 'bullseye',
  name: 'Bullseye',
  family: 'point',
  tagline: 'Tap the exact center of mass',
  inputHint: 'Tap point',
  generate(rng, difficulty) {
    const polygon = makeIrregularPolygon(rng, difficulty);
    const truth = polygonCentroid(polygon);
    const boundingRadius = polygonBoundingRadius(polygon, truth);
    return { polygon, truth, boundingRadius };
  },
  getPrompt: () => 'Tap the exact center of this shape',
  getSubPrompt: () => 'Find the geometric balance point',
  score(config, guess) {
    const d = dist(guess, config.truth);
    const accuracy = errorToAccuracy(d / (0.62 * Math.max(80, config.boundingRadius)));
    return { accuracy, detail: `${Math.round(d)} units off center` };
  },
};

// 2. Midpoint — Halfway between two angled dots
export interface MidpointConfig {
  a: Point;
  b: Point;
  truth: Point;
  span: number;
}

export const midpointGame: GameDefinition<MidpointConfig, Point> = {
  id: 'midpoint',
  name: 'Midpoint',
  family: 'point',
  tagline: 'Tap halfway between two dots',
  inputHint: 'Tap point',
  generate(rng) {
    const angle = randRange(rng, 0, Math.PI * 2);
    const halfLen = randRange(rng, 210, 340);
    const cx = randRange(rng, 450, 550);
    const cy = randRange(rng, 450, 550);
    const a = { x: cx - Math.cos(angle) * halfLen, y: cy - Math.sin(angle) * halfLen };
    const b = { x: cx + Math.cos(angle) * halfLen, y: cy + Math.sin(angle) * halfLen };
    return { a, b, truth: { x: cx, y: cy }, span: halfLen * 2 };
  },
  getPrompt: () => 'Tap halfway between the two dots',
  getSubPrompt: () => 'Dead center on the invisible line',
  score(config, guess) {
    const d = dist(guess, config.truth);
    const accuracy = errorToAccuracy(d / (0.42 * config.span));
    return { accuracy, detail: `${Math.round(d)} units off midpoint` };
  },
};

// 3. Mirror Point — Reflect a dot across a slanted axis
export interface MirrorConfig {
  axisA: Point;
  axisB: Point;
  source: Point;
  truth: Point;
}

export const mirrorGame: GameDefinition<MirrorConfig, Point> = {
  id: 'mirror',
  name: 'Mirror Point',
  family: 'point',
  tagline: 'Tap the exact reflection',
  inputHint: 'Tap point',
  generate(rng) {
    const angle = randRange(rng, -0.85, 0.85) + (rng() > 0.5 ? Math.PI / 2 : 0);
    const cx = 500;
    const cy = 500;
    const L = 420;
    const axisA = { x: cx - Math.cos(angle) * L, y: cy - Math.sin(angle) * L };
    const axisB = { x: cx + Math.cos(angle) * L, y: cy + Math.sin(angle) * L };
    // Normal vector perpendicular to axis
    const nx = -Math.sin(angle);
    const ny = Math.cos(angle);
    const along = randRange(rng, -190, 190);
    const side = rng() > 0.5 ? 1 : -1;
    const offset = randRange(rng, 140, 270) * side;
    const source = {
      x: cx + Math.cos(angle) * along + nx * offset,
      y: cy + Math.sin(angle) * along + ny * offset,
    };
    const truth = reflectPointAcrossLine(source, axisA, axisB);
    return { axisA, axisB, source, truth };
  },
  getPrompt: () => 'Tap the exact mirror reflection',
  getSubPrompt: () => 'Reflect the black dot across the dashed mirror',
  score(config, guess) {
    const d = dist(guess, config.truth);
    const span = Math.max(160, dist(config.source, config.truth));
    const accuracy = errorToAccuracy(d / (0.55 * span));
    return { accuracy, detail: `${Math.round(d)} units off reflection` };
  },
};

// 4. Tri-Center (Equidistant) — Circumcenter of 3 dots
export interface EquidistantConfig {
  points: [Point, Point, Point];
  truth: Point;
  radius: number;
}

export const equidistantGame: GameDefinition<EquidistantConfig, Point> = {
  id: 'equidistant',
  name: 'Tri-Center',
  family: 'point',
  tagline: 'Equally far from all 3 dots',
  inputHint: 'Tap point',
  generate(rng) {
    const cx = randRange(rng, 440, 560);
    const cy = randRange(rng, 440, 560);
    const radius = randRange(rng, 210, 300);
    const base = randRange(rng, 0, Math.PI * 2);
    // Keep triangle acute so circumcenter stays comfortably inside
    const a1 = base;
    const a2 = base + randRange(rng, 1.65, 2.35);
    const a3 = a2 + randRange(rng, 1.65, 2.35);
    const pts: [Point, Point, Point] = [
      { x: cx + Math.cos(a1) * radius, y: cy + Math.sin(a1) * radius },
      { x: cx + Math.cos(a2) * radius, y: cy + Math.sin(a2) * radius },
      { x: cx + Math.cos(a3) * radius, y: cy + Math.sin(a3) * radius },
    ];
    const truth = circumcenter(pts[0], pts[1], pts[2]);
    return { points: pts, truth, radius };
  },
  getPrompt: () => 'Tap equally far from all 3 dots',
  getSubPrompt: () => 'Center of the invisible circle touching all 3',
  score(config, guess) {
    const d = dist(guess, config.truth);
    const accuracy = errorToAccuracy(d / (0.65 * config.radius));
    return { accuracy, detail: `${Math.round(d)} units off center` };
  },
};

// 5. Where They Meet (Convergence) — Classic Eyeballing Game hit
export interface ConvergeConfig {
  seg1: [Point, Point];
  seg2: [Point, Point];
  truth: Point;
}

export const convergeGame: GameDefinition<ConvergeConfig, Point> = {
  id: 'converge',
  name: 'Where They Meet',
  family: 'point',
  tagline: 'Tap where two lines intersect',
  inputHint: 'Tap point',
  generate(rng) {
    const truth = { x: randRange(rng, 280, 720), y: randRange(rng, 280, 720) };
    const dir1 = randRange(rng, 0, Math.PI * 2);
    const sep = randRange(rng, 0.72, 1.45) * (rng() > 0.5 ? 1 : -1);
    const dir2 = dir1 + sep;

    const makeSeg = (dir: number): [Point, Point] => {
      const gap = randRange(rng, 165, 250);
      const len = randRange(rng, 150, 210);
      const p1 = { x: truth.x + Math.cos(dir) * (gap + len), y: truth.y + Math.sin(dir) * (gap + len) };
      const p2 = { x: truth.x + Math.cos(dir) * gap, y: truth.y + Math.sin(dir) * gap };
      return [p1, p2];
    };

    // Keep segments inside canvas bounds
    let seg1 = makeSeg(dir1);
    let seg2 = makeSeg(dir2);
    const clampSeg = (s: [Point, Point]): [Point, Point] => {
      const inBounds = (p: Point) => p.x >= 70 && p.x <= 930 && p.y >= 70 && p.y <= 930;
      if (inBounds(s[0]) && inBounds(s[1])) return s;
      // Flip ray direction to stay inside frame
      const vx = s[0].x - truth.x;
      const vy = s[0].y - truth.y;
      const d = Math.hypot(vx, vy) || 1;
      const ux = -vx / d;
      const uy = -vy / d;
      return [
        { x: truth.x + ux * 330, y: truth.y + uy * 330 },
        { x: truth.x + ux * 170, y: truth.y + uy * 170 },
      ];
    };
    seg1 = clampSeg(seg1);
    seg2 = clampSeg(seg2);
    const exact = lineIntersection(seg1[0], seg1[1], seg2[0], seg2[1]) ?? truth;
    return { seg1, seg2, truth: exact };
  },
  getPrompt: () => 'Tap where these two lines meet',
  getSubPrompt: () => 'Extend both rays in your head',
  score(config, guess) {
    const d = dist(guess, config.truth);
    const accuracy = errorToAccuracy(d / 250);
    return { accuracy, detail: `${Math.round(d)} units off intersection` };
  },
};

// 6. 4th Corner (Parallelogram) — Fools human perspective
export interface ParallelogramConfig {
  a: Point;
  b: Point;
  c: Point;
  truth: Point;
  avgEdge: number;
}

export const parallelogramGame: GameDefinition<ParallelogramConfig, Point> = {
  id: 'parallelogram',
  name: '4th Corner',
  family: 'point',
  tagline: 'Complete the parallelogram',
  inputHint: 'Tap point',
  generate(rng) {
    const cx = 500;
    const cy = 500;
    const angle1 = randRange(rng, 0, Math.PI * 2);
    const angle2 = angle1 + randRange(rng, 0.78, 2.25);
    const len1 = randRange(rng, 210, 310);
    const len2 = randRange(rng, 200, 300);

    const v1 = { x: Math.cos(angle1) * len1, y: Math.sin(angle1) * len1 };
    const v2 = { x: Math.cos(angle2) * len2, y: Math.sin(angle2) * len2 };
    // Center the 4 corners around (cx, cy)
    const b = { x: cx - (v1.x + v2.x) / 2, y: cy - (v1.y + v2.y) / 2 };
    const a = { x: b.x + v1.x, y: b.y + v1.y };
    const c = { x: b.x + v2.x, y: b.y + v2.y };
    const truth = { x: a.x + v2.x, y: a.y + v2.y };
    return { a, b, c, truth, avgEdge: (len1 + len2) / 2 };
  },
  getPrompt: () => 'Tap the missing 4th corner',
  getSubPrompt: () => 'Make both pairs of opposite sides parallel',
  score(config, guess) {
    const d = dist(guess, config.truth);
    const accuracy = errorToAccuracy(d / (0.55 * config.avgEdge));
    return { accuracy, detail: `${Math.round(d)} units off corner` };
  },
};

// 7. Ghost Dot — Spatial flash memory
export interface GhostDotConfig {
  truth: Point;
  flashMs: number;
}

export const ghostDotGame: GameDefinition<GhostDotConfig, Point> = {
  id: 'ghost-dot',
  name: 'Ghost Dot',
  family: 'point',
  tagline: 'Tap where the dot vanished',
  inputHint: 'Memory tap',
  generate(rng, difficulty) {
    const truth = {
      x: randRange(rng, 160, 840),
      y: randRange(rng, 160, 840),
    };
    const flashMs = Math.max(850, Math.round(1350 - difficulty * 350));
    return { truth, flashMs };
  },
  getPrompt: () => 'Tap where the dot was',
  getSubPrompt: () => 'Lock it in your memory before it vanishes',
  score(config, guess) {
    const d = dist(guess, config.truth);
    const accuracy = errorToAccuracy(d / 280);
    return { accuracy, detail: `${Math.round(d)} units from ghost dot` };
  },
};

export const POINT_GAMES = [
  bullseyeGame,
  midpointGame,
  mirrorGame,
  equidistantGame,
  convergeGame,
  parallelogramGame,
  ghostDotGame,
] as const;
