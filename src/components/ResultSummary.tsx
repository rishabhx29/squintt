import { Check, Copy, Flame, Home, RotateCcw, Share2, Swords, Trophy } from 'lucide-react';
import { useState } from 'react';
import {
  LeaderboardMode,
  submitLeaderboardScore,
  trackEvent,
} from '../lib/analytics';
import {
  FriendChallenge,
  buildDailyShareText,
  buildEndlessShareText,
  encodeChallenge,
  getSquintRank,
} from '../lib/share';
import { loadPlayerName, savePlayerName } from '../lib/storage';
import { SquintEyes } from './SquintEyes';

export interface DailyScoreItem {
  gameId: string;
  gameName: string;
  accuracy: number;
  detail: string;
}

interface DailySummaryProps {
  kind: 'daily';
  dailyNumber: number;
  dateKey: string;
  isCustomFriendRun?: boolean;
  scores: DailyScoreItem[];
  challenge: FriendChallenge | null;
  onPlayGauntlet: () => void;
  onGoHome: () => void;
}

interface RunSummaryProps {
  kind: 'gauntlet' | 'endless' | 'three-lives' | 'speed-run';
  /** Main score metric: avg % (gauntlet), streak (endless), rounds survived (three-lives), hits (speed-run) */
  score: number;
  roundsCompleted: number;
  cleared?: boolean;
  bestScore: number;
  isNewBest: boolean;
  killedBy?: string;
  lastAccuracy?: number;
  threshold?: number;
  scores?: DailyScoreItem[];
  onRetry: () => void;
  onGoHome: () => void;
  onOpenLeaderboard: (tab: LeaderboardMode) => void;
}

type ResultSummaryProps = DailySummaryProps | RunSummaryProps;

export function ResultSummary(props: ResultSummaryProps) {
  const [copiedKey, setCopiedKey] = useState<'share' | 'link' | null>(null);
  const [playerName, setPlayerName] = useState<string>(() => loadPlayerName());
  const [submittingLb, setSubmittingLb] = useState(false);
  const [lbRank, setLbRank] = useState<number | null>(null);
  const [lbError, setLbError] = useState<string | null>(null);

  const origin =
    typeof window !== 'undefined' && window.location.origin.startsWith('http')
      ? window.location.origin
      : 'https://squintt.pages.dev';

  const copyText = async (text: string, key: 'share' | 'link') => {
    trackEvent({ type: 'share', mode: props.kind });
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2200);
  };

  if (props.kind !== 'daily') {
    const modeTitle =
      props.kind === 'gauntlet'
        ? props.cleared
          ? '10-Round Gauntlet cleared!'
          : `Stopped at Round ${props.roundsCompleted + 1} of 10`
        : props.kind === 'three-lives'
        ? 'Three Lives ended'
        : props.kind === 'speed-run'
        ? '60s Speed Run complete!'
        : 'Endless streak ended';

    const heroNumber =
      props.kind === 'gauntlet'
        ? props.cleared
          ? `${props.score.toFixed(1)}%`
          : `${props.roundsCompleted}/10`
        : props.kind === 'speed-run'
        ? `${Math.round(props.score)}`
        : `${Math.round(props.score)}`;

    const heroSub =
      props.kind === 'gauntlet'
        ? props.cleared
          ? 'Average across all 10 tightening rounds'
          : `Avg accuracy so far: ${props.score.toFixed(1)}%`
        : props.kind === 'speed-run'
        ? `hits ≥ 75% in 60 seconds (${props.roundsCompleted} played)`
        : props.kind === 'three-lives'
        ? 'rounds survived with 3 hearts'
        : 'consecutive rounds passed';

    // Leaderboard numeric score: for gauntlet we combine rounds cleared * 100 + avg so 10/10 beats 9/10 cleanly?
    // Even cleaner: store avg accuracy for cleared runs or rounds+avg, and API sorts by score DESC, rounds DESC!
    // Wait: let's make gauntlet leaderboard store avg % when cleared, or (rounds * 10 + avg/100)? No — keeping score = avg% and sorting by rounds DESC? In leaderboard API it sorts by score DESC, rounds DESC.
    // Let's send score = props.kind === 'gauntlet' ? (props.cleared ? props.score : props.roundsCompleted) : props.score — actually if someone clears 10/10 with 92.4%, score is 92.4, while someone who dies at 5/10 has rounds=5, score=5! That means 10/10 (score 85–100) ALWAYS ranks above any unfinished run (score 0–9)! Genius and clean!
    const lbSubmitScore =
      props.kind === 'gauntlet'
        ? props.cleared
          ? props.score
          : props.roundsCompleted
        : props.score;

    const canSubmitLb =
      props.kind === 'gauntlet' ? props.roundsCompleted > 0 : props.score > 0;

    const handleSubmitLb = async (e: React.FormEvent) => {
      e.preventDefault();
      if (submittingLb || lbRank !== null) return;
      const trimmed = playerName.trim();
      if (trimmed.length < 2) {
        setLbError('Enter 2–18 characters');
        return;
      }
      setSubmittingLb(true);
      setLbError(null);
      savePlayerName(trimmed);
      const res = await submitLeaderboardScore({
        mode: props.kind,
        name: trimmed,
        score: lbSubmitScore,
        rounds: props.roundsCompleted,
      });
      setSubmittingLb(false);
      if (res.ok) {
        setLbRank(res.rank ?? 1);
      } else {
        setLbError(res.error ?? 'Could not post score');
      }
    };

    const shareText =
      props.kind === 'endless' && props.killedBy && props.threshold !== undefined
        ? buildEndlessShareText({
            streak: props.score,
            killedBy: props.killedBy,
            lastAccuracy: props.lastAccuracy ?? 0,
            threshold: props.threshold,
            origin,
          })
        : props.kind === 'gauntlet'
        ? `🎯 Squintt 10-Round Gauntlet — ${
            props.cleared
              ? `CLEARED 10/10 (${props.score.toFixed(1)}% avg)`
              : `Reached Round ${props.roundsCompleted + 1}/10`
          }\n50% → 97% shrinking tolerance\nTry it: ${origin}`
        : props.kind === 'three-lives'
        ? `❤️ ${Math.round(props.score)} rounds on Squintt Three Lives\nBeat me: ${origin}`
        : `⚡ ${Math.round(props.score)} hits in 60s on Squintt Speed Run\nBeat me: ${origin}`;

    return (
      <div className="w-full max-w-[520px] mx-auto px-3.5 py-3 pb-8 safe-bottom flex flex-col gap-3">
        <div className="rounded-2xl bg-[#FFFFFF] border-[2px] border-[#11141B] shadow-[0_4px_0_#11141B] p-5 flex flex-col items-center text-center">
          <SquintEyes
            mood={props.cleared || props.score >= 5 ? 'shock' : 'wince'}
            size="md"
          />
          <div className="mt-3 text-[14px] font-bold text-[#5B6270]">{modeTitle}</div>
          <div className="font-mono-num text-[58px] font-extrabold leading-none text-[#11141B] mt-1">
            {heroNumber}
          </div>
          <div className="text-[12px] font-medium text-[#5B6270] mt-1">{heroSub}</div>

          <div className="flex items-center gap-2 mt-2.5">
            <span className="px-2.5 py-1 rounded-lg bg-[#E6E9DF] text-[12px] font-mono-num font-bold text-[#11141B]">
              Best:{' '}
              {props.kind === 'gauntlet'
                ? `${props.bestScore.toFixed(1)}%`
                : Math.round(props.bestScore)}
            </span>
            {props.isNewBest && props.score > 0 && (
              <span className="px-2.5 py-1 rounded-lg bg-[#00A86B] text-[#FFFFFF] text-[12px] font-extrabold">
                New record!
              </span>
            )}
          </div>

          {props.killedBy && props.threshold !== undefined && props.lastAccuracy !== undefined && (
            <div className="w-full mt-4 p-3 rounded-xl bg-[#FF3B1F]/10 border border-[#FF3B1F]/30 text-[13px] font-bold text-[#11141B]">
              Eliminated by <span className="text-[#FF3B1F]">{props.killedBy}</span> —{' '}
              <span className="font-mono-num">{props.lastAccuracy.toFixed(1)}%</span> (needed{' '}
              <span className="font-mono-num">{props.threshold.toFixed(1)}%</span>)
            </div>
          )}
        </div>

        {/* Global Leaderboard Submission */}
        {canSubmitLb && (
          <div className="rounded-2xl bg-[#FFFFFF] border-[1.5px] border-[#11141B] p-3.5">
            {lbRank !== null ? (
              <div className="flex items-center justify-between gap-2">
                <div className="text-[13px] font-extrabold text-[#00A86B] flex items-center gap-1.5">
                  <Trophy className="w-4 h-4" />
                  <span>Posted! You ranked #{lbRank} globally</span>
                </div>
                <button
                  type="button"
                  onClick={() => props.onOpenLeaderboard(props.kind)}
                  className="text-[12px] font-extrabold text-[#0057FF] underline cursor-pointer"
                >
                  View board →
                </button>
              </div>
            ) : (
              <form onSubmit={(e) => void handleSubmitLb(e)} className="flex flex-col gap-2">
                <div className="text-[12px] font-bold text-[#5B6270] flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-[#D97706]" />
                  <span>Post your score to the global leaderboard</span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={18}
                    placeholder="Your nickname"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    className="flex-1 h-10 px-3 rounded-xl bg-[#F5F7F0] border-[1.5px] border-[#11141B] text-[14px] font-bold text-[#11141B] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={submittingLb}
                    className="px-4 h-10 rounded-xl bg-[#11141B] text-[#F5F7F0] text-[13px] font-extrabold btn-hardware cursor-pointer shrink-0"
                  >
                    {submittingLb ? 'Saving...' : 'Post'}
                  </button>
                </div>
                {lbError && <div className="text-[12px] font-bold text-[#FF3B1F]">{lbError}</div>}
              </form>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={props.onRetry}
          className="w-full h-13 rounded-2xl bg-[#11141B] text-[#F5F7F0] font-extrabold text-[16px] btn-hardware flex items-center justify-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Play again (new random order)</span>
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => void copyText(shareText, 'share')}
            className="h-12 rounded-2xl bg-[#FFFFFF] text-[#11141B] font-bold text-[14px] btn-hardware flex items-center justify-center gap-2 cursor-pointer"
          >
            {copiedKey === 'share' ? (
              <Check className="w-4 h-4 text-[#00A86B]" />
            ) : (
              <Share2 className="w-4 h-4" />
            )}
            <span>{copiedKey === 'share' ? 'Copied!' : 'Share result'}</span>
          </button>

          <button
            type="button"
            onClick={props.onGoHome}
            className="h-12 rounded-2xl bg-[#E6E9DF] text-[#11141B] font-bold text-[14px] btn-hardware flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>All modes</span>
          </button>
        </div>
      </div>
    );
  }

  // Daily 7 / Friend Challenge Summary
  const avg =
    props.scores.reduce((acc, s) => acc + s.accuracy, 0) / Math.max(1, props.scores.length);
  const avgRounded = Math.round(avg * 10) / 10;
  const rank = getSquintRank(avgRounded);

  const challengeKind = props.isCustomFriendRun ? 'custom' : 'daily';
  const duelToken = encodeChallenge(challengeKind, props.dateKey, avgRounded);
  const duelUrl = `${origin}/?vs=${duelToken}`;

  const shareText = props.isCustomFriendRun
    ? `😑 I scored ${avgRounded.toFixed(1)}% (${rank.label} ${rank.emoji}) on Squintt!\nPlay the exact same 7 random games and try to beat me:\n${duelUrl}`
    : buildDailyShareText({
        dailyNumber: props.dailyNumber,
        dateKey: props.dateKey,
        scores: props.scores,
        origin,
      });

  const beatFriend = props.challenge ? avgRounded >= props.challenge.targetScore : null;

  return (
    <div className="w-full max-w-[520px] mx-auto px-3.5 py-3 pb-8 safe-bottom flex flex-col gap-3">
      {props.challenge && (
        <div
          className={`rounded-2xl border-[2px] border-[#11141B] px-4 py-3 flex items-center justify-between ${
            beatFriend ? 'bg-[#00A86B] text-[#FFFFFF]' : 'bg-[#FF3B1F] text-[#FFFFFF]'
          }`}
        >
          <div className="flex items-center gap-2 font-extrabold text-[15px]">
            <Swords className="w-4 h-4 shrink-0" />
            <span>{beatFriend ? 'You beat your friend!' : 'Your friend won this round'}</span>
          </div>
          <span className="font-mono-num text-[14px] font-bold">
            {avgRounded.toFixed(1)}% vs {props.challenge.targetScore.toFixed(1)}%
          </span>
        </div>
      )}

      <div className="rounded-2xl bg-[#FFFFFF] border-[2px] border-[#11141B] shadow-[0_4px_0_#11141B] p-4 flex flex-col items-center text-center">
        <div className="flex items-center gap-2 text-[13px] font-bold text-[#5B6270]">
          <span>{props.isCustomFriendRun ? 'Friend Challenge (7 Random)' : `Daily #${props.dailyNumber}`}</span>
          {!props.isCustomFriendRun && (
            <>
              <span>·</span>
              <span>{props.dateKey}</span>
            </>
          )}
        </div>

        <div className="mt-2 font-mono-num text-[56px] font-extrabold leading-none text-[#11141B]">
          {avgRounded.toFixed(1)}%
        </div>

        <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#11141B] text-[#F5F7F0] text-[13px] font-extrabold">
          <span>{rank.emoji}</span>
          <span>{rank.label}</span>
        </div>
        <p className="text-[13px] text-[#5B6270] font-medium mt-1.5">{rank.blurb}</p>

        <div className="w-full mt-4 flex flex-col gap-1.5 text-left">
          {props.scores.map((s, idx) => {
            const barColor =
              s.accuracy >= 96
                ? '#00A86B'
                : s.accuracy >= 86
                ? '#0057FF'
                : s.accuracy >= 72
                ? '#D97706'
                : '#FF3B1F';
            return (
              <div
                key={`${s.gameId}-${idx}`}
                className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#F5F7F0] border border-[#11141B]/12"
              >
                <div className="min-w-0">
                  <div className="text-[13px] font-bold text-[#11141B] truncate">
                    {idx + 1}. {s.gameName}
                  </div>
                  <div className="text-[11px] text-[#5B6270] truncate">{s.detail}</div>
                </div>
                <span className="font-mono-num text-[14px] font-extrabold shrink-0" style={{ color: barColor }}>
                  {s.accuracy.toFixed(1)}%
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => void copyText(shareText, 'share')}
          className="h-13 rounded-2xl bg-[#11141B] text-[#F5F7F0] font-extrabold text-[15px] btn-hardware flex items-center justify-center gap-2 cursor-pointer"
        >
          {copiedKey === 'share' ? <Check className="w-4 h-4 text-[#00A86B]" /> : <Share2 className="w-4 h-4" />}
          <span>{copiedKey === 'share' ? 'Copied!' : 'Share score'}</span>
        </button>

        <button
          type="button"
          onClick={() => void copyText(duelUrl, 'link')}
          className="h-13 rounded-2xl bg-[#0057FF] text-[#FFFFFF] font-extrabold text-[15px] btn-hardware flex items-center justify-center gap-2 cursor-pointer"
        >
          {copiedKey === 'link' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          <span>{copiedKey === 'link' ? 'Link copied!' : 'Challenge friend'}</span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={props.onPlayGauntlet}
          className="h-12 rounded-2xl bg-[#FF3B1F] text-[#FFFFFF] font-extrabold text-[14px] btn-hardware flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Flame className="w-4 h-4" />
          <span>10-Round Mode</span>
        </button>

        <button
          type="button"
          onClick={props.onGoHome}
          className="h-12 rounded-2xl bg-[#FFFFFF] text-[#11141B] font-bold text-[14px] btn-hardware flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Home className="w-4 h-4" />
          <span>All modes</span>
        </button>
      </div>
    </div>
  );
}
