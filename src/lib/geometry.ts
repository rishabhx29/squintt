export interface Point {
  x: number;
  y: number;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function dist(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpPoint(a: Point, b: Point, t: number): Point {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
}

export function signedPolygonArea(pts: readonly Point[]): number {
  if (pts.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % pts.length];
    sum += p1.x * p2.y - p2.x * p1.y;
  }
  return sum / 2;
}

export function polygonArea(pts: readonly Point[]): number {
  return Math.abs(signedPolygonArea(pts));
}

export function polygonCentroid(pts: readonly Point[]): Point {
  if (pts.length === 0) return { x: 500, y: 500 };
  const area = signedPolygonArea(pts);
  if (Math.abs(area) < 1e-6) {
    const sx = pts.reduce((acc, p) => acc + p.x, 0);
    const sy = pts.reduce((acc, p) => acc + p.y, 0);
    return { x: sx / pts.length, y: sy / pts.length };
  }
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < pts.length; i++) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % pts.length];
    const cross = p1.x * p2.y - p2.x * p1.y;
    cx += (p1.x + p2.x) * cross;
    cy += (p1.y + p2.y) * cross;
  }
  const factor = 1 / (6 * area);
  return { x: cx * factor, y: cy * factor };
}

export function polygonBoundingRadius(pts: readonly Point[], center: Point): number {
  let maxD = 0;
  for (const p of pts) {
    const d = dist(p, center);
    if (d > maxD) maxD = d;
  }
  return maxD;
}

/**
 * Sutherland-Hodgman polygon clipping against an infinite directed line a -> b.
 * Returns [leftHalf, rightHalf].
 */
export function clipPolygonByLine(
  poly: readonly Point[],
  a: Point,
  b: Point
): [Point[], Point[]] {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (Math.hypot(dx, dy) < 1e-6) return [[...poly], []];

  const side = (p: Point) => (p.x - a.x) * dy - (p.y - a.y) * dx;

  const clipHalf = (keepPositive: boolean): Point[] => {
    const out: Point[] = [];
    const n = poly.length;
    if (n < 3) return out;
    for (let i = 0; i < n; i++) {
      const curr = poly[i];
      const next = poly[(i + 1) % n];
      const sc = side(curr);
      const sn = side(next);
      const inCurr = keepPositive ? sc >= 0 : sc <= 0;
      const inNext = keepPositive ? sn >= 0 : sn <= 0;

      if (inCurr) out.push(curr);
      if (inCurr !== inNext) {
        const denom = sc - sn;
        if (Math.abs(denom) > 1e-9) {
          const t = sc / denom;
          out.push({
            x: curr.x + t * (next.x - curr.x),
            y: curr.y + t * (next.y - curr.y),
          });
        }
      }
    }
    return out;
  };

  return [clipHalf(true), clipHalf(false)];
}

/**
 * Reflect point P across infinite line through A and B.
 */
export function reflectPointAcrossLine(p: Point, a: Point, b: Point): Point {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-9) return { ...p };
  const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
  const projX = a.x + t * dx;
  const projY = a.y + t * dy;
  return {
    x: 2 * projX - p.x,
    y: 2 * projY - p.y,
  };
}

/**
 * Circumcenter of three non-collinear points A, B, C.
 */
export function circumcenter(a: Point, b: Point, c: Point): Point {
  const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
  if (Math.abs(d) < 1e-6) {
    return { x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3 };
  }
  const aSq = a.x * a.x + a.y * a.y;
  const bSq = b.x * b.x + b.y * b.y;
  const cSq = c.x * c.x + c.y * c.y;
  const ux = (aSq * (b.y - c.y) + bSq * (c.y - a.y) + cSq * (a.y - b.y)) / d;
  const uy = (aSq * (c.x - b.x) + bSq * (a.x - c.x) + cSq * (b.x - a.x)) / d;
  return { x: ux, y: uy };
}

/**
 * Intersection of two infinite lines (p1-p2) and (p3-p4). Returns null if parallel.
 */
export function lineIntersection(p1: Point, p2: Point, p3: Point, p4: Point): Point | null {
  const x1 = p1.x, y1 = p1.y;
  const x2 = p2.x, y2 = p2.y;
  const x3 = p3.x, y3 = p3.y;
  const x4 = p4.x, y4 = p4.y;
  const denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
  if (Math.abs(denom) < 1e-6) return null;
  const px = ((x1 * y2 - y1 * x2) * (x3 - x4) - (x1 - x2) * (x3 * y4 - y3 * x4)) / denom;
  const py = ((x1 * y2 - y1 * x2) * (y3 - y4) - (y1 - y2) * (x3 * y4 - y3 * x4)) / denom;
  return { x: px, y: py };
}

/**
 * Shortest distance from point P to line segment AB.
 */
export function pointToSegmentDistance(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-9) return dist(p, a);
  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq, 0, 1);
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/**
 * Smallest difference between two angles in degrees, modulo `period` (360 or 180).
 */
export function angleDiffDeg(a: number, b: number, period: 180 | 360 = 360): number {
  let diff = ((a - b) % period + period) % period;
  if (diff > period / 2) diff = period - diff;
  return Math.abs(diff);
}

/**
 * Standard accuracy conversion: normalizedError 0 -> 100%, >= 1 -> 0%.
 */
export function errorToAccuracy(normalizedError: number): number {
  if (!Number.isFinite(normalizedError)) return 0;
  const acc = 100 * (1 - clamp(normalizedError, 0, 1));
  return Math.round(acc * 10) / 10;
}
