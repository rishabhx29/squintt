import {
  ArrowRight,
  Calendar,
  Flame,
  Grid2x2,
  Heart,
  Swords,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  LeaderboardEntry,
  LeaderboardMode,
  LivePulseStats,
  fetchLeaderboard,
  fetchLivePulse,
} from '../lib/analytics';

export type PlayableMode =
  | 'gauntlet'
  | 'endless'
  | 'three-lives'
  | 'speed-run'
  | 'daily'
  | 'arcade';

interface HomeViewProps {
  dailyNumber: number;
  endlessBest: number;
  gauntletBest: number;
  threeLivesBest: number;
  speedRunBest: number;
  masteredCount: number;
  muted: boolean;
  onStartMode: (mode: PlayableMode) => void;
  onInviteFriend: () => void;
  inviteCopied: boolean;
  onOpenLeaderboard: (tab?: LeaderboardMode) => void;
  onOpenStats: () => void;
  onToggleMute: () => void;
}

export function HomeView({
  dailyNumber,
  endlessBest,
  gauntletBest,
  threeLivesBest,
  speedRunBest,
  masteredCount,
  muted,
  onStartMode,
  onInviteFriend,
  inviteCopied,
  onOpenLeaderboard,
  onOpenStats,
  onToggleMute,
}: HomeViewProps) {
  const [pulse, setPulse] = useState<LivePulseStats | null>(null);
  const [lbTab, setLbTab] = useState<LeaderboardMode>('endless');
  const [lbEntries, setLbEntries] = useState<LeaderboardEntry[]>([]);
  const [lbPlayers, setLbPlayers] = useState<number>(0);

  useEffect(() => {
    void fetchLivePulse().then((data) => {
      if (data) setPulse(data);
    });
  }, []);

  useEffect(() => {
    void fetchLeaderboard(lbTab, 4).then((data) => {
      if (data) {
        setLbEntries(data.entries);
        setLbPlayers(data.totalPlayers);
      } else {
        setLbEntries([]);
        setLbPlayers(0);
      }
    });
  }, [lbTab]);

  const formatScore = (mode: LeaderboardMode, score: number, rounds: number) => {
    if (mode === 'gauntlet') {
      return rounds >= 10 ? `${score.toFixed(1)}%` : `${rounds}/10`;
    }
    if (mode === 'speed-run') return `${Math.round(score)} hits`;
    return `${Math.round(score)}`;
  };

  return (
    <div className="w-full max-w-[520px] mx-auto px-3.5 pt-1 pb-8 safe-bottom flex flex-col gap-4">
      {/* Live Pulse Ticker */}
      <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[11px] font-mono-num font-bold text-[#5B6270] tracking-tight border-b border-[#11141B]/15 pb-2">
        <span className="inline-flex items-center gap-1.5 text-[#11141B]">
          <span className="w-2 h-2 rounded-full bg-[#00A86B] animate-pulse" />
          {pulse ? `${pulse.totalRounds.toLocaleString()} ROUNDS PLAYED` : '24 VISUAL GAMES LIVE'}
        </span>
        <span>·</span>
        <span>
          {pulse ? `${pulse.uniqueVisitors.toLocaleString()} PLAYERS` : 'ZERO LOGIN'}
        </span>
        {pulse && pulse.todayRounds > 0 && (
          <>
            <span>·</span>
            <span className="text-[#FF3B1F]">{pulse.todayRounds.toLocaleString()} TODAY</span>
          </>
        )}
      </div>

      {/* Hero Editorial Headline */}
      <section className="flex flex-col gap-2">
        <h1 className="text-[38px] sm:text-[42px] font-extrabold tracking-[-0.04em] leading-[1.02] text-[#11141B]">
          Trust your <span className="italic font-bold text-[#FF3B1F]">eyes?</span>
        </h1>
        <p className="text-[15px] text-[#5B6270] font-medium leading-snug">
          Find the dead center, slice 40%, match shades from memory.{' '}
          <span className="text-[#11141B] font-bold">Most people miss by miles.</span>
        </p>

        {/* Two Tilted Optical Specimen Cards (Interactive Preview) */}
        <div className="grid grid-cols-2 gap-3 my-2 px-1">
          <button
            type="button"
            onClick={() => onStartMode('gauntlet')}
            className="group relative bg-[#FFFFFF] rounded-xl border-[1.5px] border-[#11141B] shadow-[0_4px_0_#11141B] p-3 text-left -rotate-2 hover:rotate-0 transition-transform cursor-pointer"
          >
            <div className="flex items-center justify-between text-[10px] font-mono-num font-bold text-[#0057FF] border-b border-[#0057FF]/25 pb-1 mb-2">
              <span>PRECISION</span>
              <span>99.4%</span>
            </div>
            <svg viewBox="0 0 180 110" className="w-full h-[78px] block">
              <polygon
                points="32,20 144,14 156,74 96,98 22,82"
                fill="#E6E9DF"
                stroke="#11141B"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              <circle cx="91" cy="56" r="10" fill="none" stroke="#0057FF" strokeWidth="2.5" />
              <circle cx="95" cy="54" r="9" fill="none" stroke="#FF3B1F" strokeWidth="2.5" />
              <line x1="82" y1="54" x2="108" y2="54" stroke="#FF3B1F" strokeWidth="2" />
              <line x1="95" y1="41" x2="95" y2="67" stroke="#FF3B1F" strokeWidth="2" />
            </svg>
            <div className="text-[14px] font-extrabold text-[#11141B] text-center mt-1">
              Bullseye
            </div>
          </button>

          <button
            type="button"
            onClick={() => onStartMode('gauntlet')}
            className="group relative bg-[#FFFFFF] rounded-xl border-[1.5px] border-[#11141B] shadow-[0_4px_0_#11141B] p-3 text-left rotate-2 hover:rotate-0 transition-transform cursor-pointer"
          >
            <div className="flex items-center justify-between text-[10px] font-mono-num font-bold text-[#FF3B1F] border-b border-[#FF3B1F]/25 pb-1 mb-2">
              <span>SLICE 40%</span>
              <span>39.8%</span>
            </div>
            <svg viewBox="0 0 180 110" className="w-full h-[78px] block">
              <polygon
                points="90,10 156,52 142,98 38,98 24,52"
                fill="#E6E9DF"
                stroke="#11141B"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              <polygon
                points="90,10 156,52 148,76 74,40"
                fill="rgba(0,87,255,0.2)"
              />
              <line
                x1="44"
                y1="26"
                x2="162"
                y2="82"
                stroke="#FF3B1F"
                strokeWidth="3.5"
                strokeDasharray="6 4"
                strokeLinecap="round"
              />
              <circle cx="44" cy="26" r="5" fill="#FF3B1F" />
              <circle cx="162" cy="82" r="5" fill="#FF3B1F" />
            </svg>
            <div className="text-[14px] font-extrabold text-[#11141B] text-center mt-1">
              Slice It
            </div>
          </button>
        </div>

        {/* Primary Play CTA */}
        <div className="flex flex-col gap-1.5 mt-1">
          <button
            type="button"
            onClick={() => onStartMode('gauntlet')}
            className="w-full sm:w-auto sm:self-start px-7 h-13 rounded-2xl bg-[#11141B] text-[#F5F7F0] font-extrabold text-[17px] btn-hardware inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Play now</span>
            <ArrowRight className="w-5 h-5" />
          </button>
          <p className="text-[12px] font-mono-num text-[#5B6270] font-medium">
            10 random games · tolerance shrinks 50% → 97% · how far can you go?
          </p>
        </div>
      </section>

      {/* Live Leaderboard Preview Box (Olderr-style) */}
      <section className="rounded-2xl bg-[#FFFFFF] border-[1.5px] border-[#11141B] shadow-[0_4px_0_#11141B] overflow-hidden">
        <div className="px-3.5 py-2.5 bg-[#F5F7F0] border-b border-[#11141B]/15 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono-num font-bold tracking-wide text-[#5B6270]">
              TOP SCORES
            </span>
            <div className="flex items-center gap-1">
              {(
                [
                  ['endless', 'Endless'],
                  ['gauntlet', '10-Rnd'],
                  ['three-lives', '3 Lives'],
                  ['speed-run', '60s'],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setLbTab(m)}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer transition-colors ${
                    lbTab === m
                      ? 'bg-[#11141B] text-[#F5F7F0]'
                      : 'text-[#5B6270] hover:text-[#11141B]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-[10px] font-mono-num font-extrabold text-[#FF3B1F] shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FF3B1F] animate-pulse" />
            LIVE
          </span>
        </div>

        <div className="px-3.5 py-2.5 flex flex-col gap-1.5">
          {lbEntries.length === 0 ? (
            <div className="py-2 text-center text-[13px] text-[#5B6270] font-medium">
              No scores posted here yet — play a run and claim <strong className="text-[#11141B]">#1</strong>!
            </div>
          ) : (
            lbEntries.slice(0, 3).map((entry) => (
              <div
                key={entry.id}
                className="flex items-baseline gap-2 text-[13px] font-mono-num"
              >
                <span
                  className={`w-5 font-extrabold shrink-0 ${
                    entry.rank === 1 ? 'text-[#D97706]' : 'text-[#5B6270]'
                  }`}
                >
                  {entry.rank === 1 ? '★' : entry.rank}
                </span>
                <span className="font-bold text-[#11141B] truncate">
                  {entry.name}
                </span>
                <span className="flex-1 border-b border-dotted border-[#11141B]/25 mx-1" />
                <span
                  className={`font-extrabold shrink-0 ${
                    entry.rank === 1 ? 'text-[#D97706]' : 'text-[#11141B]'
                  }`}
                >
                  {formatScore(lbTab, entry.score, entry.rounds)}
                </span>
              </div>
            ))
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpenLeaderboard(lbTab)}
          className="w-full px-3.5 py-2 border-t border-[#11141B]/12 bg-[#F5F7F0]/60 text-left text-[12px] font-mono-num font-bold text-[#5B6270] hover:text-[#11141B] flex items-center justify-between cursor-pointer"
        >
          <span>
            {lbPlayers > 0
              ? `${lbPlayers} ranked players · can you top #1?`
              : 'Open full global leaderboard'}
          </span>
          <span>→</span>
        </button>
      </section>

      {/* 2-Column Tactile Mode Grid (Olderr-inspired accessibility) */}
      <section className="grid grid-cols-2 gap-2.5">
        {/* 1. Main 10-Round Gauntlet (Featured Dark Card) */}
        <button
          type="button"
          onClick={() => onStartMode('gauntlet')}
          className="relative text-left p-3 rounded-xl bg-[#11141B] text-[#F5F7F0] border-[1.5px] border-[#11141B] border-l-[5px] border-l-[#FF3B1F] shadow-[0_3px_0_#11141B] active:translate-y-[2px] active:shadow-[0_1px_0_#11141B] transition-all cursor-pointer flex flex-col justify-between min-h-[104px]"
        >
          <span className="absolute -top-2 right-2 px-1.5 py-0.5 rounded bg-[#FF3B1F] text-[#FFFFFF] text-[9px] font-mono-num font-extrabold">
            MAIN
          </span>
          <div className="flex items-start gap-2">
            <Target className="w-5 h-5 text-[#FF3B1F] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-[15px] font-extrabold leading-tight">10-Round</div>
              <p className="text-[11px] text-[#F5F7F0]/75 leading-snug mt-0.5">
                50% → 97% tightening bar.
              </p>
            </div>
          </div>
          <div className="text-[10px] font-mono-num font-extrabold text-[#FF3B1F] mt-2">
            {gauntletBest > 0 ? `BEST: ${gauntletBest.toFixed(1)}%` : 'START HERE'}
          </div>
        </button>

        {/* 2. Play a Friend (?vs=) */}
        <button
          type="button"
          onClick={onInviteFriend}
          className="relative text-left p-3 rounded-xl bg-[#FFFFFF] text-[#11141B] border-[1.5px] border-[#11141B] border-l-[5px] border-l-[#FF3B1F] shadow-[0_3px_0_#11141B] active:translate-y-[2px] active:shadow-[0_1px_0_#11141B] transition-all cursor-pointer flex flex-col justify-between min-h-[104px]"
        >
          <span className="absolute -top-2 right-2 px-1.5 py-0.5 rounded bg-[#FF3B1F] text-[#FFFFFF] text-[9px] font-mono-num font-extrabold">
            NEW
          </span>
          <div className="flex items-start gap-2">
            <Swords className="w-5 h-5 text-[#FF3B1F] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-[15px] font-extrabold leading-tight">Play a friend</div>
              <p className="text-[11px] text-[#5B6270] leading-snug mt-0.5">
                Same random 7. Settle it.
              </p>
            </div>
          </div>
          <div className="text-[10px] font-mono-num font-extrabold text-[#FF3B1F] mt-2">
            {inviteCopied ? 'LINK COPIED!' : 'INVITE IN 1 TAP'}
          </div>
        </button>

        {/* 3. Endless Streak */}
        <button
          type="button"
          onClick={() => onStartMode('endless')}
          className="text-left p-3 rounded-xl bg-[#FFFFFF] text-[#11141B] border-[1.5px] border-[#11141B] border-l-[5px] border-l-[#EA580C] shadow-[0_3px_0_#11141B] active:translate-y-[2px] active:shadow-[0_1px_0_#11141B] transition-all cursor-pointer flex flex-col justify-between min-h-[100px]"
        >
          <div className="flex items-start gap-2">
            <Flame className="w-5 h-5 text-[#EA580C] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-[15px] font-extrabold leading-tight">Endless</div>
              <p className="text-[11px] text-[#5B6270] leading-snug mt-0.5">
                One miss and you're out.
              </p>
            </div>
          </div>
          <div className="text-[10px] font-mono-num font-extrabold text-[#EA580C] mt-2">
            {endlessBest > 0 ? `YOUR BEST: ${endlessBest}` : 'INFINITE STREAK'}
          </div>
        </button>

        {/* 4. Three Lives */}
        <button
          type="button"
          onClick={() => onStartMode('three-lives')}
          className="text-left p-3 rounded-xl bg-[#FFFFFF] text-[#11141B] border-[1.5px] border-[#11141B] border-l-[5px] border-l-[#DB2777] shadow-[0_3px_0_#11141B] active:translate-y-[2px] active:shadow-[0_1px_0_#11141B] transition-all cursor-pointer flex flex-col justify-between min-h-[100px]"
        >
          <div className="flex items-start gap-2">
            <Heart className="w-5 h-5 text-[#DB2777] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-[15px] font-extrabold leading-tight">Three Lives</div>
              <p className="text-[11px] text-[#5B6270] leading-snug mt-0.5">
                3 chances. Still not enough.
              </p>
            </div>
          </div>
          <div className="text-[10px] font-mono-num font-extrabold text-[#DB2777] mt-2">
            {threeLivesBest > 0 ? `BEST: ${threeLivesBest} ROUNDS` : 'GOOD FOR WARM-UPS'}
          </div>
        </button>

        {/* 5. Speed Run (60s) */}
        <button
          type="button"
          onClick={() => onStartMode('speed-run')}
          className="text-left p-3 rounded-xl bg-[#FFFFFF] text-[#11141B] border-[1.5px] border-[#11141B] border-l-[5px] border-l-[#CA8A04] shadow-[0_3px_0_#11141B] active:translate-y-[2px] active:shadow-[0_1px_0_#11141B] transition-all cursor-pointer flex flex-col justify-between min-h-[100px]"
        >
          <div className="flex items-start gap-2">
            <Zap className="w-5 h-5 text-[#CA8A04] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-[15px] font-extrabold leading-tight">Speed Run</div>
              <p className="text-[11px] text-[#5B6270] leading-snug mt-0.5">
                60 seconds. Pure panic.
              </p>
            </div>
          </div>
          <div className="text-[10px] font-mono-num font-extrabold text-[#CA8A04] mt-2">
            {speedRunBest > 0 ? `BEST: ${speedRunBest} HITS` : 'BEAT THE CLOCK'}
          </div>
        </button>

        {/* 6. Daily 7 */}
        <button
          type="button"
          onClick={() => onStartMode('daily')}
          className="text-left p-3 rounded-xl bg-[#FFFFFF] text-[#11141B] border-[1.5px] border-[#11141B] border-l-[5px] border-l-[#0057FF] shadow-[0_3px_0_#11141B] active:translate-y-[2px] active:shadow-[0_1px_0_#11141B] transition-all cursor-pointer flex flex-col justify-between min-h-[100px]"
        >
          <div className="flex items-start gap-2">
            <Calendar className="w-5 h-5 text-[#0057FF] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-[15px] font-extrabold leading-tight">Daily 7</div>
              <p className="text-[11px] text-[#5B6270] leading-snug mt-0.5">
                Everyone gets the same 7.
              </p>
            </div>
          </div>
          <div className="text-[10px] font-mono-num font-extrabold text-[#0057FF] mt-2">
            NO. {dailyNumber} IS LIVE
          </div>
        </button>

        {/* 7. All 24 Games / Practice */}
        <button
          type="button"
          onClick={() => onStartMode('arcade')}
          className="text-left p-3 rounded-xl bg-[#FFFFFF] text-[#11141B] border-[1.5px] border-[#11141B] border-l-[5px] border-l-[#00A86B] shadow-[0_3px_0_#11141B] active:translate-y-[2px] active:shadow-[0_1px_0_#11141B] transition-all cursor-pointer flex flex-col justify-between min-h-[100px]"
        >
          <div className="flex items-start gap-2">
            <Grid2x2 className="w-5 h-5 text-[#00A86B] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-[15px] font-extrabold leading-tight">All 24 Games</div>
              <p className="text-[11px] text-[#5B6270] leading-snug mt-0.5">
                Pick any game & master it.
              </p>
            </div>
          </div>
          <div className="text-[10px] font-mono-num font-extrabold text-[#00A86B] mt-2">
            {masteredCount}/24 MASTERED
          </div>
        </button>

        {/* 8. Global Leaderboard */}
        <button
          type="button"
          onClick={() => onOpenLeaderboard('endless')}
          className="text-left p-3 rounded-xl bg-[#FFFFFF] text-[#11141B] border-[1.5px] border-[#11141B] border-l-[5px] border-l-[#7C3AED] shadow-[0_3px_0_#11141B] active:translate-y-[2px] active:shadow-[0_1px_0_#11141B] transition-all cursor-pointer flex flex-col justify-between min-h-[100px]"
        >
          <div className="flex items-start gap-2">
            <Trophy className="w-5 h-5 text-[#7C3AED] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-[15px] font-extrabold leading-tight">Leaderboard</div>
              <p className="text-[11px] text-[#5B6270] leading-snug mt-0.5">
                Global sharpest eyes.
              </p>
            </div>
          </div>
          <div className="text-[10px] font-mono-num font-extrabold text-[#7C3AED] mt-2">
            LIVE RANKINGS →
          </div>
        </button>
      </section>

      {/* Clean Footer Links */}
      <footer className="pt-2 border-t border-[#11141B]/15 flex items-center justify-between text-[12px] font-mono-num text-[#5B6270]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onOpenLeaderboard('endless')}
            className="underline underline-offset-4 hover:text-[#11141B] cursor-pointer"
          >
            Leaderboard
          </button>
          <button
            type="button"
            onClick={onOpenStats}
            className="underline underline-offset-4 hover:text-[#11141B] cursor-pointer"
          >
            Live stats
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="underline underline-offset-4 hover:text-[#11141B] cursor-pointer"
          >
            {muted ? 'Sound off' : 'Sound on'}
          </button>
        </div>
        <span className="font-bold text-[#11141B]">squintt</span>
      </footer>
    </div>
  );
}
