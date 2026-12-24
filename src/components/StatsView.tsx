import { ArrowLeft, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { GAME_MAP } from '../games/registry';
import { GameId } from '../games/types';
import { SquintEyes } from './SquintEyes';

interface StatsResponse {
  updatedAt: string;
  totalVisits: number;
  uniqueVisitors: number;
  todayVisits: number;
  totalRounds: number;
  todayRounds: number;
  avgRoundAccuracy: number;
  dailyCompletions: number;
  avgDailyAccuracy: number;
  endlessRuns: number;
  recordEndlessStreak: number;
  totalShares: number;
  modes: Record<string, number>;
  games: { gameId: string; plays: number; avgAccuracy: number }[];
}

interface StatsViewProps {
  onBack: () => void;
}

export function StatsView({ onBack }: StatsViewProps) {
  const [data, setData] = useState<StatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/stats', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as StatsResponse;
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load live stats');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchStats();
  }, [fetchStats]);

  return (
    <div className="min-h-dvh bg-[#F5F7F0] text-[#11141B] px-3 py-4 safe-bottom">
      <div className="w-full max-w-[560px] mx-auto flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to game"
              className="w-9 h-9 rounded-xl bg-[#FFFFFF] border-[1.5px] border-[#11141B] flex items-center justify-center cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <SquintEyes mood="idle" size="sm" />
            <div>
              <h1 className="text-[20px] font-extrabold tracking-[-0.03em] leading-none">
                squint live stats
              </h1>
              <p className="text-[12px] text-[#5B6270] font-medium mt-0.5">
                Cloudflare D1 real-time telemetry
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void fetchStats()}
            className="px-3 h-9 rounded-xl bg-[#FFFFFF] border-[1.5px] border-[#11141B] text-[13px] font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-[#FF3B1F]/10 border-[1.5px] border-[#FF3B1F] text-[13px] font-bold text-[#11141B]">
            Could not load stats ({error}). Note: `/api/stats` runs on Cloudflare Pages in production.
          </div>
        )}

        {data && (
          <>
            {/* Top KPI Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <StatCard label="Total visits" value={data.totalVisits.toLocaleString()} sub={`${data.todayVisits.toLocaleString()} today`} />
              <StatCard label="Unique players" value={data.uniqueVisitors.toLocaleString()} sub="All-time" />
              <StatCard label="Rounds played" value={data.totalRounds.toLocaleString()} sub={`${data.todayRounds.toLocaleString()} today`} />
              <StatCard
                label="Daily 7 finishes"
                value={data.dailyCompletions.toLocaleString()}
                sub={`Avg ${data.avgDailyAccuracy.toFixed(1)}%`}
              />
              <StatCard
                label="Record streak"
                value={String(data.recordEndlessStreak)}
                sub={`${data.endlessRuns.toLocaleString()} endless runs`}
                accent="#FF3B1F"
              />
              <StatCard
                label="Shares & duels"
                value={data.totalShares.toLocaleString()}
                sub={`Avg round ${data.avgRoundAccuracy.toFixed(1)}%`}
                accent="#0057FF"
              />
            </div>

            {/* Mode Breakdown */}
            <div className="rounded-2xl bg-[#FFFFFF] border-[1.5px] border-[#11141B] p-4">
              <h2 className="text-[14px] font-extrabold mb-2.5">Rounds by mode</h2>
              <div className="grid grid-cols-3 gap-2 text-center">
                {(['daily', 'endless', 'arcade'] as const).map((m) => (
                  <div key={m} className="p-2.5 rounded-xl bg-[#F5F7F0] border border-[#11141B]/12">
                    <div className="text-[12px] font-bold text-[#5B6270] capitalize">{m}</div>
                    <div className="font-mono-num text-[22px] font-extrabold text-[#11141B]">
                      {(data.modes[m] ?? 0).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Per-Game Table */}
            <div className="rounded-2xl bg-[#FFFFFF] border-[1.5px] border-[#11141B] p-4">
              <h2 className="text-[14px] font-extrabold mb-2.5">
                Per-game plays & average accuracy
              </h2>
              {data.games.length === 0 ? (
                <p className="text-[13px] text-[#5B6270]">No rounds recorded yet.</p>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {data.games.map((g) => {
                    const meta = GAME_MAP[g.gameId as GameId];
                    return (
                      <div
                        key={g.gameId}
                        className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#F5F7F0] text-[13px]"
                      >
                        <span className="font-bold text-[#11141B]">
                          {meta ? meta.name : g.gameId}
                        </span>
                        <div className="flex items-center gap-3 font-mono-num">
                          <span className="text-[#5B6270] font-bold">
                            {g.plays.toLocaleString()} plays
                          </span>
                          <span className="font-extrabold text-[#0057FF] w-14 text-right">
                            {g.avgAccuracy.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string;
  sub: string;
  accent?: string;
}) {
  return (
    <div className="rounded-2xl bg-[#FFFFFF] border-[1.5px] border-[#11141B] shadow-[0_3px_0_#11141B] p-3.5">
      <div className="text-[12px] font-bold text-[#5B6270]">{label}</div>
      <div
        className="font-mono-num text-[28px] font-extrabold leading-tight mt-1"
        style={{ color: accent ?? '#11141B' }}
      >
        {value}
      </div>
      <div className="text-[11px] font-medium text-[#5B6270] mt-0.5">{sub}</div>
    </div>
  );
}
