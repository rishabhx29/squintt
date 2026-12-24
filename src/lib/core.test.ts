import { describe, expect, it } from 'vitest';
import { createRng, getDailyNumber, getUtcDateKey } from './rng';
import {
  angleDiffDeg,
  circumcenter,
  clipPolygonByLine,
  lineIntersection,
  pointToSegmentDistance,
  polygonArea,
  polygonCentroid,
  reflectPointAcrossLine,
} from './geometry';
import { oklchDistance, oklchMidpoint, oklchToHex } from './color';
import { encodeChallenge, parseChallenge } from './share';

describe('rng utilities', () => {
  it('produces identical deterministic sequences for the same seed', () => {
    const r1 = createRng('squint-2026-12-24');
    const r2 = createRng('squint-2026-12-24');
    const seq1 = Array.from({ length: 10 }, () => r1());
    const seq2 = Array.from({ length: 10 }, () => r2());
    expect(seq1).toEqual(seq2);
  });

  it('formats UTC date keys and sequential daily numbers', () => {
    const key = getUtcDateKey(new Date(Date.UTC(2026, 11, 24, 18, 0, 0)));
    expect(key).toBe('2026-12-24');
    expect(getDailyNumber('2026-12-24')).toBe(1);
    expect(getDailyNumber('2026-12-25')).toBe(2);
  });
});

describe('geometry utilities', () => {
  const square = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 100, y: 100 },
    { x: 0, y: 100 },
  ];

  it('computes exact polygon area and centroid', () => {
    expect(polygonArea(square)).toBeCloseTo(10000, 4);
    const c = polygonCentroid(square);
    expect(c.x).toBeCloseTo(50, 4);
    expect(c.y).toBeCloseTo(50, 4);
  });

  it('clips a square cleanly into 50/50 and 25/75 halves', () => {
    const [a50, b50] = clipPolygonByLine(square, { x: 50, y: -10 }, { x: 50, y: 110 });
    expect(polygonArea(a50)).toBeCloseTo(5000, 2);
    expect(polygonArea(b50)).toBeCloseTo(5000, 2);

    const [a25, b75] = clipPolygonByLine(square, { x: 25, y: -10 }, { x: 25, y: 110 });
    const areas = [polygonArea(a25), polygonArea(b75)].sort((x, y) => x - y);
    expect(areas[0]).toBeCloseTo(2500, 2);
    expect(areas[1]).toBeCloseTo(7500, 2);
  });

  it('reflects a point across a slanted mirror line', () => {
    // Reflect (0, 100) across y = x -> (100, 0)
    const r = reflectPointAcrossLine({ x: 0, y: 100 }, { x: 0, y: 0 }, { x: 100, y: 100 });
    expect(r.x).toBeCloseTo(100, 4);
    expect(r.y).toBeCloseTo(0, 4);
  });

  it('computes circumcenter, line intersection, segment distance, and angle diff', () => {
    const cc = circumcenter({ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 0, y: 100 });
    expect(cc.x).toBeCloseTo(50, 4);
    expect(cc.y).toBeCloseTo(50, 4);

    const inter = lineIntersection(
      { x: 0, y: 0 },
      { x: 10, y: 10 },
      { x: 100, y: 0 },
      { x: 90, y: 10 }
    );
    expect(inter).not.toBeNull();
    expect(inter!.x).toBeCloseTo(50, 4);
    expect(inter!.y).toBeCloseTo(50, 4);

    expect(pointToSegmentDistance({ x: 50, y: 20 }, { x: 0, y: 0 }, { x: 100, y: 0 })).toBeCloseTo(20, 4);
    expect(angleDiffDeg(355, 5, 360)).toBeCloseTo(10, 4);
    expect(angleDiffDeg(175, 5, 180)).toBeCloseTo(10, 4);
  });
});

describe('OKLab color utilities', () => {
  it('computes zero distance for identical colors and exact perceptual midpoint', () => {
    const a = { l: 0.65, c: 0.16, h: 30 };
    const b = { l: 0.65, c: 0.16, h: 210 };
    expect(oklchDistance(a, a)).toBeCloseTo(0, 6);
    expect(oklchDistance(a, b)).toBeGreaterThan(0.25);

    const mid = oklchMidpoint(a, b);
    expect(oklchDistance(a, mid)).toBeCloseTo(oklchDistance(b, mid), 5);
    expect(oklchToHex(a)).toMatch(/^#[0-9a-f]{6}$/);
  });
});

describe('?vs= challenge encoding and malformed input safety', () => {
  it('round-trips daily and custom challenges', () => {
    const token = encodeChallenge('daily', '2026-12-24', 94.6);
    expect(token).toBe('d20261224-946');
    expect(parseChallenge(`?vs=${token}`)).toEqual({
      kind: 'daily',
      seed: '2026-12-24',
      targetScore: 94.6,
    });
  });

  it('safely returns null on malformed or out-of-range ?vs= params', () => {
    expect(parseChallenge('')).toBeNull();
    expect(parseChallenge('?vs=garbage')).toBeNull();
    expect(parseChallenge('?vs=d20269999-500')).toBeNull();
    expect(parseChallenge('?vs=d20261224-9999')).toBeNull();
  });
});
