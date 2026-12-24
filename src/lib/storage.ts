export interface SavedDailyRun {
  dateKey: string;
  scores: { gameId: string; gameName: string; accuracy: number; detail: string }[];
  average: number;
}

const KEY_DAILY_PREFIX = 'squint_daily_v1_';
const KEY_ENDLESS_PB = 'squint_endless_pb_v1';
const KEY_THREELIVES_PB = 'squint_threelives_pb_v1';
const KEY_SPEEDRUN_PB = 'squint_speedrun_pb_v1';
const KEY_GAUNTLET_PB = 'squint_gauntlet_pb_v1';
const KEY_PLAYER_NAME = 'squint_player_name_v1';
const KEY_GAME_PBS = 'squint_game_pbs_v1';
const KEY_MUTED = 'squint_muted_v1';

export function loadDailyRun(dateKey: string): SavedDailyRun | null {
  try {
    const raw = localStorage.getItem(KEY_DAILY_PREFIX + dateKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedDailyRun;
    if (!parsed || !Array.isArray(parsed.scores)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveDailyRun(run: SavedDailyRun): void {
  try {
    localStorage.setItem(KEY_DAILY_PREFIX + run.dateKey, JSON.stringify(run));
  } catch {
    // ignore storage quota errors
  }
}

export function loadEndlessBest(): number {
  try {
    const v = Number(localStorage.getItem(KEY_ENDLESS_PB));
    return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  } catch {
    return 0;
  }
}

export function saveEndlessBest(streak: number): number {
  const prev = loadEndlessBest();
  const next = Math.max(prev, streak);
  try {
    localStorage.setItem(KEY_ENDLESS_PB, String(next));
  } catch {
    // ignore
  }
  return next;
}

export function loadGameBests(): Record<string, number> {
  try {
    const raw = localStorage.getItem(KEY_GAME_PBS);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, number>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function updateGameBest(gameId: string, accuracy: number): Record<string, number> {
  const current = loadGameBests();
  const prev = current[gameId] ?? 0;
  if (accuracy > prev) {
    current[gameId] = Math.round(accuracy * 10) / 10;
    try {
      localStorage.setItem(KEY_GAME_PBS, JSON.stringify(current));
    } catch {
      // ignore
    }
  }
  return current;
}

export function loadMuted(): boolean {
  try {
    return localStorage.getItem(KEY_MUTED) === '1';
  } catch {
    return false;
  }
}

export function saveMuted(muted: boolean): void {
  try {
    localStorage.setItem(KEY_MUTED, muted ? '1' : '0');
  } catch {
    // ignore
  }
}

export function loadModeBest(mode: 'three-lives' | 'speed-run' | 'gauntlet'): number {
  const key =
    mode === 'three-lives'
      ? KEY_THREELIVES_PB
      : mode === 'speed-run'
      ? KEY_SPEEDRUN_PB
      : KEY_GAUNTLET_PB;
  try {
    const v = Number(localStorage.getItem(key));
    return Number.isFinite(v) && v > 0 ? v : 0;
  } catch {
    return 0;
  }
}

export function saveModeBest(
  mode: 'three-lives' | 'speed-run' | 'gauntlet',
  score: number
): number {
  const key =
    mode === 'three-lives'
      ? KEY_THREELIVES_PB
      : mode === 'speed-run'
      ? KEY_SPEEDRUN_PB
      : KEY_GAUNTLET_PB;
  const prev = loadModeBest(mode);
  const next = Math.max(prev, score);
  try {
    localStorage.setItem(key, String(next));
  } catch {
    // ignore
  }
  return next;
}

export function loadPlayerName(): string {
  try {
    return localStorage.getItem(KEY_PLAYER_NAME) ?? '';
  } catch {
    return '';
  }
}

export function savePlayerName(name: string): void {
  try {
    localStorage.setItem(KEY_PLAYER_NAME, name.trim().slice(0, 18));
  } catch {
    // ignore
  }
}
