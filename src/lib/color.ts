import { clamp } from './geometry';

export interface OklchColor {
  /** Lightness 0..1 */
  l: number;
  /** Chroma 0..0.32 (sRGB-safe typical 0.04..0.22) */
  c: number;
  /** Hue degrees 0..360 */
  h: number;
}

export interface OklabColor {
  l: number;
  a: number;
  b: number;
}

export function oklchToOklab(col: OklchColor): OklabColor {
  const rad = (col.h * Math.PI) / 180;
  return {
    l: col.l,
    a: col.c * Math.cos(rad),
    b: col.c * Math.sin(rad),
  };
}

export function oklabToOklch(lab: OklabColor): OklchColor {
  const c = Math.hypot(lab.a, lab.b);
  let h = (Math.atan2(lab.b, lab.a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return { l: lab.l, c, h };
}

/**
 * Perceptual Euclidean distance in OKLab space.
 */
export function oklchDistance(c1: OklchColor, c2: OklchColor): number {
  const a = oklchToOklab(c1);
  const b = oklchToOklab(c2);
  return Math.hypot(a.l - b.l, a.a - b.a, a.b - b.b);
}

/**
 * Exact perceptual 50/50 midpoint in OKLab space.
 */
export function oklchMidpoint(c1: OklchColor, c2: OklchColor): OklchColor {
  const a = oklchToOklab(c1);
  const b = oklchToOklab(c2);
  return oklabToOklch({
    l: (a.l + b.l) / 2,
    a: (a.a + b.a) / 2,
    b: (a.b + b.b) / 2,
  });
}

/**
 * Converts OKLCH to clamped sRGB hex string so it renders identically across every browser & SVG.
 */
export function oklchToHex(col: OklchColor): string {
  const { l, a, b } = oklchToOklab(col);
  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.2914855480 * b;

  const l3 = l_ * l_ * l_;
  const m3 = m_ * m_ * m_;
  const s3 = s_ * s_ * s_;

  const rLin = +4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
  const gLin = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
  const bLin = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.7076147010 * s3;

  const toSrgb = (x: number) => {
    const c = clamp(x, 0, 1);
    const v = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
    return Math.round(clamp(v, 0, 1) * 255);
  };

  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${toHex(toSrgb(rLin))}${toHex(toSrgb(gLin))}${toHex(toSrgb(bLin))}`;
}

export function oklchToCss(col: OklchColor): string {
  return oklchToHex(col);
}
