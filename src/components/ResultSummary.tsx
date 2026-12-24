import { Check, Copy, Flame, RotateCcw, Share2, Swords } from 'lucide-react';
import { useState } from 'react';
import { trackEvent } from '../lib/analytics';
import {
  FriendChallenge,
  buildDailyShareText,
  buildEndlessShareText,
  encodeChallenge,
  getSquintRank,
} from '../lib/share';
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
  scores: DailyScoreItem[];
  challenge: FriendChallenge | null;
  onPlayEndless: () => void;
  onBrowseArcade: () => void;
  onReplayFresh?: () => void;
}

interface EndlessSummaryProps {
  kind: 'endless';
  streak: number;
  bestStreak: number;
  isNewBest: boolean;
  killedBy: string;
  lastAccuracy: number;
  threshold: number;
  onRetry: () => void;
  onPlayDaily: () => void;
}

type ResultSummaryProps = DailySummaryProps | EndlessSummaryProps;

export function ResultSummary(props: ResultSummaryProps) {
  const [copiedKey, setCopiedKey] = useState<'share' | 'link' | null>(null);

  const origin =
    typeof window !== 'undefined' && window.location.origin.startsWith('http')
      ? window.location.origin
      : 'https://squintt.pages.dev';

  const copyOrShare = async (text: string, key: 'share' | 'link', useNativeShare = false) => {
    trackEvent({ type: 'share', mode: props.kind });
    try {
      if (useNativeShare && typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ text });
        setCopiedKey(key);
        setTimeout(() => setCopiedKey(null), 2200);
        return;
      }
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      // Fallback copy via textarea
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2200);
    }
  };

  if (props.kind === 'endless') {
    const shareText = buildEndlessShareText({
      streak: props.streak,
      killedBy: props.killedBy,
      lastAccuracy: props.lastAccuracy,
      threshold: props.threshold,
      origin,
    });

    return (
      <div className="w-full max-w-[520px] mx-auto px-3 py-4 safe-bottom flex flex-col gap-3.5">
        <div className="rounded-2xl bg-[#FFFFFF] border-[2px] border-[#11141B] shadow-[0_4px_0_#11141B] p-5 flex flex-col items-center text-center">
          <SquintEyes mood={props.streak >= 5 ? 'shock' : 'wince'} size="md" />
          <div className="mt-3 text-[13px] font-bold text-[#5B6270]">
            Endless streak ended
          </div>
          <div className="font-mono-num text-[64px] font-extrabold leading-none text-[#11141B] mt-1">
            {props.streak}
          </div>
          <div className="flex items-center gap-2 mt-2">
            <span className="px-2.5 py-1 rounded-lg bg-[#E6E9DF] text-[12px] font-bold text-[#11141B]">
              Best: {props.bestStreak}
            </span>
            {props.isNewBest && props.streak > 0 && (
              <span className="px-2.5 py-1 rounded-lg bg-[#00A86B] text-[#FFFFFF] text-[12px] font-extrabold">
                New record!
              </span>
            )}
          </div>

          <div className="w-full mt-4 p-3 rounded-xl bg-[#FF3B1F]/10 border border-[#FF3B1F]/30 text-[13px] font-bold text-[#11141B]">
            Eliminated by <span className="text-[#FF3B1F]">{props.killedBy}</span> — scored{' '}
            <span className="font-mono-num">{props.lastAccuracy.toFixed(1)}%</span> (needed{' '}
            <span className="font-mono-num">{props.threshold.toFixed(1)}%</span>)
          </div>
        </div>

        <button
          type="button"
          onClick={props.onRetry}
          className="w-full h-13 rounded-2xl bg-[#11141B] text-[#F5F7F0] font-extrabold text-[16px] btn-hardware flex items-center justify-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Run it back</span>
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => void copyOrShare(shareText, 'share', false)}
            className="h-12 rounded-2xl bg-[#FFFFFF] text-[#11141B] font-bold text-[14px] btn-hardware flex items-center justify-center gap-2 cursor-pointer"
          >
            {copiedKey === 'share' ? <Check className="w-4 h-4 text-[#00A86B]" /> : <Share2 className="w-4 h-4" />}
            <span>{copiedKey === 'share' ? 'Copied!' : 'Share streak'}</span>
          </button>

          <button
            type="button"
            onClick={props.onPlayDaily}
            className="h-12 rounded-2xl bg-[#E6E9DF] text-[#11141B] font-bold text-[14px] btn-hardware flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Play Daily 7</span>
          </button>
        </div>
      </div>
    );
  }

  // Daily 7 Summary
  const avg =
    props.scores.reduce((acc, s) => acc + s.accuracy, 0) / Math.max(1, props.scores.length);
  const avgRounded = Math.round(avg * 10) / 10;
  const rank = getSquintRank(avgRounded);

  const shareText = buildDailyShareText({
    dailyNumber: props.dailyNumber,
    dateKey: props.dateKey,
    scores: props.scores,
    origin,
  });
  const duelUrl = `${origin}/?vs=${encodeChallenge('daily', props.dateKey, avgRounded)}`;

  const beatFriend =
    props.challenge ? avgRounded >= props.challenge.targetScore : null;

  return (
    <div className="w-full max-w-[520px] mx-auto px-3 py-3 safe-bottom flex flex-col gap-3">
      {/* Friend Head-to-Head Verdict */}
      {props.challenge && (
        <div
          className={`rounded-2xl border-[2px] border-[#11141B] px-4 py-3 flex items-center justify-between ${
            beatFriend ? 'bg-[#00A86B] text-[#FFFFFF]' : 'bg-[#FF3B1F] text-[#FFFFFF]'
          }`}
        >
          <div className="flex items-center gap-2 font-extrabold text-[15px]">
            <Swords className="w-4 h-4 shrink-0" />
            <span>
              {beatFriend ? 'You beat your friend!' : 'Your friend won this round'}
            </span>
          </div>
          <span className="font-mono-num text-[14px] font-bold">
            {avgRounded.toFixed(1)}% vs {props.challenge.targetScore.toFixed(1)}%
          </span>
        </div>
      )}

      {/* Hero Score Card */}
      <div className="rounded-2xl bg-[#FFFFFF] border-[2px] border-[#11141B] shadow-[0_4px_0_#11141B] p-4 flex flex-col items-center text-center">
        <div className="flex items-center gap-2 text-[13px] font-bold text-[#5B6270]">
          <span>Daily #{props.dailyNumber}</span>
          <span>·</span>
          <span>{props.dateKey}</span>
        </div>

        <div className="mt-2 font-mono-num text-[56px] font-extrabold leading-none text-[#11141B]">
          {avgRounded.toFixed(1)}%
        </div>

        <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#11141B] text-[#F5F7F0] text-[13px] font-extrabold">
          <span>{rank.emoji}</span>
          <span>{rank.label}</span>
        </div>
        <p className="text-[13px] text-[#5B6270] font-medium mt-1.5">
          {rank.blurb}
        </p>

        {/* 7-round breakdown */}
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
                  <div className="text-[11px] text-[#5B6270] truncate">
                    {s.detail}
                  </div>
                </div>
                <span
                  className="font-mono-num text-[14px] font-extrabold shrink-0"
                  style={{ color: barColor }}
                >
                  {s.accuracy.toFixed(1)}%
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Share & Challenge CTAs */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => void copyOrShare(shareText, 'share', false)}
          className="h-13 rounded-2xl bg-[#11141B] text-[#F5F7F0] font-extrabold text-[15px] btn-hardware flex items-center justify-center gap-2 cursor-pointer"
        >
          {copiedKey === 'share' ? <Check className="w-4 h-4 text-[#00A86B]" /> : <Share2 className="w-4 h-4" />}
          <span>{copiedKey === 'share' ? 'Copied card!' : 'Share score'}</span>
        </button>

        <button
          type="button"
          onClick={() => void copyOrShare(duelUrl, 'link', false)}
          className="h-13 rounded-2xl bg-[#0057FF] text-[#FFFFFF] font-extrabold text-[15px] btn-hardware flex items-center justify-center gap-2 cursor-pointer"
        >
          {copiedKey === 'link' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          <span>{copiedKey === 'link' ? 'Link copied!' : 'Challenge friend'}</span>
        </button>
      </div>

      {/* Continue playing Endless or All 24 */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={props.onPlayEndless}
          className="h-12 rounded-2xl bg-[#FF3B1F] text-[#FFFFFF] font-extrabold text-[14px] btn-hardware flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Flame className="w-4 h-4" />
          <span>Try Endless</span>
        </button>

        <button
          type="button"
          onClick={props.onBrowseArcade}
          className="h-12 rounded-2xl bg-[#FFFFFF] text-[#11141B] font-bold text-[14px] btn-hardware flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <span>All 24 games</span>
        </button>
      </div>
    </div>
  );
}
