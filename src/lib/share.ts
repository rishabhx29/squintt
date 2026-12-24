export interface FriendChallenge {
  kind: 'daily' | 'custom';
  seed: string;
  targetScore: number; // 0..100
}

export interface RankTier {
  label: string;
  emoji: string;
  blurb: string;
}

export function getSquintRank(avgAccuracy: number): RankTier {
  if (avgAccuracy >= 96) {
    return { label: 'Laser', emoji: '🎯', blurb: 'Surgically calibrated eyes.' };
  }
  if (avgAccuracy >= 91) {
    return { label: 'Eagle', emoji: '🦅', blurb: 'Scarily sharp intuition.' };
  }
  if (avgAccuracy >= 84) {
    return { label: 'Sharp', emoji: '👁️', blurb: 'Better than most humans.' };
  }
  if (avgAccuracy >= 75) {
    return { label: 'Squinter', emoji: '😑', blurb: 'Close-ish. Squint harder.' };
  }
  return { label: 'Needs Glasses', emoji: '👓', blurb: 'Time for an eye exam.' };
}

/**
 * Encodes a zero-backend friend challenge token:
 * Daily format: dYYYYMMDD-SSS (score in tenths, 0..1000)
 * Custom seed:  c<alnum>-SSS
 */
export function encodeChallenge(kind: 'daily' | 'custom', seed: string, score: number): string {
  const tenths = Math.max(0, Math.min(1000, Math.round(score * 10)));
  if (kind === 'daily') {
    const compact = seed.replace(/-/g, '');
    return `d${compact}-${tenths}`;
  }
  const cleanSeed = seed.replace(/[^a-zA-Z0-9]/g, '').slice(0, 12) || 'run1';
  return `c${cleanSeed}-${tenths}`;
}

export function parseChallenge(search: string): FriendChallenge | null {
  try {
    const params = new URLSearchParams(search);
    const raw = params.get('vs');
    if (!raw) return null;

    const dailyMatch = /^d(\d{4})(\d{2})(\d{2})-(\d{1,4})$/.exec(raw.trim());
    if (dailyMatch) {
      const [, y, m, d, scoreStr] = dailyMatch;
      const month = Number(m);
      const day = Number(d);
      const tenths = Number(scoreStr);
      if (month < 1 || month > 12 || day < 1 || day > 31 || tenths < 0 || tenths > 1000) {
        return null;
      }
      return {
        kind: 'daily',
        seed: `${y}-${m}-${d}`,
        targetScore: tenths / 10,
      };
    }

    const customMatch = /^c([a-zA-Z0-9]{1,12})-(\d{1,4})$/.exec(raw.trim());
    if (customMatch) {
      const [, seed, scoreStr] = customMatch;
      const tenths = Number(scoreStr);
      if (tenths < 0 || tenths > 1000) return null;
      return {
        kind: 'custom',
        seed,
        targetScore: tenths / 10,
      };
    }

    return null;
  } catch {
    return null;
  }
}

export function accuracyToPipEmoji(accuracy: number): string {
  if (accuracy >= 96) return '🟩';
  if (accuracy >= 86) return '🟦';
  if (accuracy >= 72) return '🟨';
  return '🟥';
}

export function buildDailyShareText(opts: {
  dailyNumber: number;
  dateKey: string;
  scores: { gameName: string; accuracy: number }[];
  origin: string;
}): string {
  const avg =
    opts.scores.reduce((acc, s) => acc + s.accuracy, 0) / Math.max(1, opts.scores.length);
  const avgRounded = Math.round(avg * 10) / 10;
  const rank = getSquintRank(avgRounded);
  const pips = opts.scores.map((s) => accuracyToPipEmoji(s.accuracy)).join('');
  const best = [...opts.scores].sort((a, b) => b.accuracy - a.accuracy)[0];
  const token = encodeChallenge('daily', opts.dateKey, avgRounded);
  const url = `${opts.origin}/?vs=${token}`;
  return [
    `😑 Squint Daily #${opts.dailyNumber} — ${avgRounded.toFixed(1)}% (${rank.label} ${rank.emoji})`,
    pips,
    best ? `Best: ${best.accuracy.toFixed(1)}% on ${best.gameName}` : '',
    `Beat my eyes: ${url}`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildEndlessShareText(opts: {
  streak: number;
  killedBy: string;
  lastAccuracy: number;
  threshold: number;
  origin: string;
}): string {
  return [
    `🔥 ${opts.streak} streak on Squint Endless`,
    `Eliminated by ${opts.killedBy} (${opts.lastAccuracy.toFixed(1)}% vs ${opts.threshold.toFixed(1)}% needed)`,
    `Try to beat ${opts.streak}: ${opts.origin}`,
  ].join('\n');
}
