import { ArrowLeft, RefreshCw, Trophy } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  LeaderboardEntry,
  LeaderboardMode,
  fetchLeaderboard,
} from '../lib/analytics';

interface LeaderboardViewProps {
  initialTab?: LeaderboardMode;
  onBack: () => void;
  onPlayMode: (mode: LeaderboardMode) => void;
}

const TABS: { id: LeaderboardMode; label: string; metric: string }[] = [
  { id: 'endless', label: 'Endless', metric: 'Streak' },
  { id: 'gauntlet', label: '10-Round', metric: 'Avg %' },
  { id: 'three-lives', label: '3 Lives', metric: 'Rounds' },
  { id: 'speed-run', label: '60s Speed', metric: 'Hits' },
];

export function LeaderboardView({
  initialTab = 'endless',
  onBack,
  onPlayMode,
}: LeaderboardViewProps) {
  const [tab, setTab] = useState<LeaderboardMode>(initialTab);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [totalPlayers, setTotalPlayers] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (mode: LeaderboardMode) => {
    setLoading(true);
    const data = await fetchLeaderboard(mode, 30);
    if (data) {
      setEntries(data.entries);
      setTotalPlayers(data.totalPlayers);
    } else {
      setEntries([]);
      setTotalPlayers(0);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load(tab);
  }, [tab, load]);

  const formatScore = (mode: LeaderboardMode, score: number, rounds: number) => {
    if (mode === 'gauntlet') {
      return rounds >= 10 ? `${score.toFixed(1)}% (10/10)` : `${rounds}/10 (${score.toFixed(1)}%)`;
    }
    if (mode === 'speed-run') return `${Math.round(score)} hits`;
    return `${Math.round(score)}`;
  };

  return (
    <div className="w-full max-w-[520px] mx-auto px-3.5 py-2 pb-8 safe-bottom flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to home"
            className="w-9 h-9 rounded-xl bg-[#FFFFFF] border-[1.5px] border-[#11141B] flex items-center justify-center cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-[20px] font-extrabold tracking-[-0.03em] leading-none flex items-center gap-1.5">
              <Trophy className="w-5 h-5 text-[#D97706]" />
              <span>Leaderboard</span>
            </h1>
            <p className="text-[12px] text-[#5B6270] font-medium mt-0.5">
              {totalPlayers} ranked {totalPlayers === 1 ? 'player' : 'players'} in this mode
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void load(tab)}
          className="px-3 h-9 rounded-xl bg-[#FFFFFF] border-[1.5px] border-[#11141B] text-[12px] font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Mode Tabs */}
      <div className="grid grid-cols-4 gap-1.5 p-1 rounded-2xl bg-[#E6E9DF] border-[1.5px] border-[#11141B]">
        {TABS.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`py-1.5 rounded-xl text-[12px] font-extrabold transition-colors cursor-pointer ${
                active ? 'bg-[#11141B] text-[#F5F7F0]' : 'text-[#11141B]/70 hover:text-[#11141B]'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Entries List */}
      <div className="rounded-2xl bg-[#FFFFFF] border-[1.5px] border-[#11141B] shadow-[0_4px_0_#11141B] overflow-hidden">
        {loading ? (
          <div className="p-6 text-center text-[13px] font-bold text-[#5B6270]">
            Loading rankings...
          </div>
        ) : entries.length === 0 ? (
          <div className="p-6 text-center flex flex-col items-center gap-3">
            <p className="text-[14px] font-bold text-[#11141B]">
              Nobody on the board yet!
            </p>
            <p className="text-[12px] text-[#5B6270]">
              Finish a run and submit your nickname to claim the #1 spot.
            </p>
            <button
              type="button"
              onClick={() => onPlayMode(tab)}
              className="px-5 py-2.5 rounded-xl bg-[#11141B] text-[#F5F7F0] text-[13px] font-extrabold btn-hardware cursor-pointer"
            >
              Play {TABS.find((t) => t.id === tab)?.label} now →
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#11141B]/10">
            {entries.map((entry) => {
              const medal =
                entry.rank === 1
                  ? '🥇'
                  : entry.rank === 2
                  ? '🥈'
                  : entry.rank === 3
                  ? '🥉'
                  : `#${entry.rank}`;
              return (
                <div
                  key={entry.id}
                  className={`px-4 py-2.5 flex items-center justify-between gap-2 text-[14px] ${
                    entry.rank === 1 ? 'bg-[#FEF3C7]/45' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono-num w-8 font-extrabold text-center shrink-0">
                      {medal}
                    </span>
                    <span className="font-bold text-[#11141B] truncate">
                      {entry.name}
                    </span>
                  </div>
                  <span className="font-mono-num font-extrabold text-[#11141B] shrink-0">
                    {formatScore(tab, entry.score, entry.rounds)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => onPlayMode(tab)}
        className="w-full h-12 rounded-2xl bg-[#11141B] text-[#F5F7F0] font-extrabold text-[15px] btn-hardware cursor-pointer"
      >
        Challenge the {TABS.find((t) => t.id === tab)?.label} board →
      </button>
    </div>
  );
}
