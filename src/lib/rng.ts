/**
 * Deterministic string hash (FNV-1a 32-bit) + mulberry32 PRNG.
 */
export function hashString(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createRng(seed: string): () => number {
  let a = hashString(seed) || 1;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randRange(rng: () => number, min: number, max: number): number {
  return min + rng() * (max - min);
}

export function randInt(rng: () => number, min: number, maxInclusive: number): number {
  return Math.floor(min + rng() * (maxInclusive - min + 1));
}

export function pickOne<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)];
}

export function shuffle<T>(rng: () => number, items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * UTC date key YYYY-MM-DD so every player worldwide gets the exact same Daily 7.
 */
export function getUtcDateKey(date: Date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Sequential daily puzzle number starting from launch day 2026-12-24 (#1).
 */
export function getDailyNumber(dateKey: string): number {
  const epoch = Date.UTC(2026, 11, 24);
  const [y, m, d] = dateKey.split('-').map(Number);
  const current = Date.UTC(y, (m || 1) - 1, d || 1);
  return Math.max(1, Math.floor((current - epoch) / 86400000) + 1);
}
