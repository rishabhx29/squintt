const VID_KEY = 'squint_vid_v1';

export function getVisitorId(): string {
  try {
    let vid = localStorage.getItem(VID_KEY);
    if (!vid) {
      vid =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID().slice(0, 16)
          : Math.random().toString(36).slice(2, 14) + Date.now().toString(36).slice(-4);
      localStorage.setItem(VID_KEY, vid);
    }
    return vid;
  } catch {
    return 'anon';
  }
}

export type AnalyticsMode = 'gauntlet' | 'daily' | 'endless' | 'three-lives' | 'speed-run' | 'arcade';
export type AnalyticsEventType =
  | 'visit'
  | 'round'
  | 'daily_complete'
  | 'endless_end'
  | 'share';

export function trackEvent(payload: {
  type: AnalyticsEventType;
  mode?: AnalyticsMode;
  gameId?: string;
  accuracy?: number;
  streak?: number;
}): void {
  if (typeof window === 'undefined') return;
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    return;
  }

  const body = JSON.stringify({
    ...payload,
    visitorId: getVisitorId(),
  });

  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: 'application/json' });
      navigator.sendBeacon('/api/event', blob);
      return;
    }
    void fetch('/api/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    });
  } catch {
    // Analytics must never interrupt gameplay
  }
}

export type LeaderboardMode = 'gauntlet' | 'endless' | 'three-lives' | 'speed-run';

export interface LeaderboardEntry {
  rank: number;
  id: number;
  name: string;
  score: number;
  rounds: number;
  createdAt: string;
}

export interface LeaderboardResponse {
  mode: LeaderboardMode;
  totalPlayers: number;
  totalEntries: number;
  entries: LeaderboardEntry[];
}

export async function fetchLeaderboard(
  mode: LeaderboardMode,
  limit = 15
): Promise<LeaderboardResponse | null> {
  try {
    const res = await fetch(`/api/leaderboard?mode=${encodeURIComponent(mode)}&limit=${limit}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return (await res.json()) as LeaderboardResponse;
  } catch {
    return null;
  }
}

export async function submitLeaderboardScore(opts: {
  mode: LeaderboardMode;
  name: string;
  score: number;
  rounds: number;
}): Promise<{ ok: boolean; rank?: number; error?: string }> {
  try {
    const res = await fetch('/api/leaderboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...opts,
        visitorId: getVisitorId(),
      }),
    });
    const data = (await res.json()) as { ok: boolean; rank?: number; error?: string };
    return data;
  } catch {
    return { ok: false, error: 'Network error' };
  }
}

export interface LivePulseStats {
  totalVisits: number;
  uniqueVisitors: number;
  totalRounds: number;
  todayRounds: number;
  recordEndlessStreak: number;
}

export async function fetchLivePulse(): Promise<LivePulseStats | null> {
  try {
    const res = await fetch('/api/stats', { cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()) as LivePulseStats;
  } catch {
    return null;
  }
}
