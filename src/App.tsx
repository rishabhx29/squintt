import { Flame, Swords } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ArcadeDrawer } from './components/ArcadeDrawer';
import { GameRunner } from './components/GameRunner';
import { AppMode, Header } from './components/Header';
import { DailyScoreItem, ResultSummary } from './components/ResultSummary';
import { EyeMood } from './components/SquintEyes';
import { StatsView } from './components/StatsView';
import {
  GAME_MAP,
  RoundSpec,
  generateArcadeRound,
  generateDailySeven,
  generateEndlessRound,
  getEndlessThreshold,
} from './games/registry';
import { GameId, RoundResult } from './games/types';
import { trackEvent } from './lib/analytics';
import { getDailyNumber, getUtcDateKey } from './lib/rng';
import { FriendChallenge, parseChallenge } from './lib/share';
import { sound } from './lib/sound';
import {
  loadDailyRun,
  loadEndlessBest,
  loadGameBests,
  loadMuted,
  saveDailyRun,
  saveEndlessBest,
  saveMuted,
  updateGameBest,
} from './lib/storage';

function makeRandomSeed(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export default function App() {
  const todayKey = useMemo(() => getUtcDateKey(), []);
  const incomingChallenge = useMemo<FriendChallenge | null>(
    () => (typeof window !== 'undefined' ? parseChallenge(window.location.search) : null),
    []
  );

  const activeDailySeed = incomingChallenge?.seed ?? todayKey;
  const activeDailyNumber = useMemo(
    () => (incomingChallenge?.kind === 'custom' ? 0 : getDailyNumber(activeDailySeed)),
    [incomingChallenge, activeDailySeed]
  );

  const [showStats, setShowStats] = useState<boolean>(
    () => typeof window !== 'undefined' && window.location.pathname === '/stats'
  );
  const [mode, setMode] = useState<AppMode>('daily');
  const [muted, setMuted] = useState<boolean>(() => loadMuted());
  const [gameBests, setGameBests] = useState<Record<string, number>>(() => loadGameBests());

  // Track initial visit once per page load
  useEffect(() => {
    if (!showStats) {
      trackEvent({ type: 'visit' });
    }
  }, [showStats]);

  // Sync mute preference with Web Audio engine
  useEffect(() => {
    sound.setMuted(muted);
  }, [muted]);

  // --- DAILY 7 STATE ---
  const dailyRounds = useMemo(() => generateDailySeven(activeDailySeed), [activeDailySeed]);
  const savedToday = useMemo(
    () => (incomingChallenge ? null : loadDailyRun(todayKey)),
    [incomingChallenge, todayKey]
  );

  const [dailyIdx, setDailyIdx] = useState<number>(0);
  const [dailyScores, setDailyScores] = useState<DailyScoreItem[]>(() => savedToday?.scores ?? []);
  const [dailyDone, setDailyDone] = useState<boolean>(() => Boolean(savedToday));
  const [dailyRevealed, setDailyRevealed] = useState<boolean>(false);
  const [dailyResult, setDailyResult] = useState<RoundResult | null>(null);

  // --- ENDLESS STATE ---
  const [endlessSeed, setEndlessSeed] = useState<string>(() => makeRandomSeed());
  const [endlessRoundIdx, setEndlessRoundIdx] = useState<number>(0);
  const [endlessRound, setEndlessRound] = useState<RoundSpec>(() =>
    generateEndlessRound(endlessSeed, 0)
  );
  const [endlessRevealed, setEndlessRevealed] = useState<boolean>(false);
  const [endlessResult, setEndlessResult] = useState<RoundResult | null>(null);
  const [endlessFailed, setEndlessFailed] = useState<boolean>(false);
  const [endlessOver, setEndlessOver] = useState<boolean>(false);
  const [endlessBest, setEndlessBest] = useState<number>(() => loadEndlessBest());
  const [endlessIsNewBest, setEndlessIsNewBest] = useState<boolean>(false);

  // --- ARCADE STATE ---
  const [arcadeGameId, setArcadeGameId] = useState<GameId | null>(null);
  const [arcadeRunSeed, setArcadeRunSeed] = useState<string>(() => makeRandomSeed());
  const [arcadeAttempt, setArcadeAttempt] = useState<number>(0);
  const [arcadeRevealed, setArcadeRevealed] = useState<boolean>(false);
  const [arcadeResult, setArcadeResult] = useState<RoundResult | null>(null);

  const arcadeRound = useMemo<RoundSpec | null>(
    () => (arcadeGameId ? generateArcadeRound(arcadeGameId, arcadeAttempt, arcadeRunSeed) : null),
    [arcadeGameId, arcadeAttempt, arcadeRunSeed]
  );

  const toggleMute = () => {
    setMuted((m) => {
      const next = !m;
      saveMuted(next);
      sound.setMuted(next);
      return next;
    });
  };

  // --- HANDLERS ---
  const handleDailySubmit = (input: unknown) => {
    const round = dailyRounds[dailyIdx];
    const game = GAME_MAP[round.gameId];
    const res = game.score(round.config, input);
    setDailyResult(res);
    setDailyRevealed(true);
    sound.playScore(res.accuracy);
    setGameBests(updateGameBest(round.gameId, res.accuracy));
    trackEvent({ type: 'round', mode: 'daily', gameId: round.gameId, accuracy: res.accuracy });
  };

  const handleDailyNext = () => {
    if (!dailyResult) return;
    const round = dailyRounds[dailyIdx];
    const game = GAME_MAP[round.gameId];
    const nextScores: DailyScoreItem[] = [
      ...dailyScores,
      {
        gameId: round.gameId,
        gameName: game.name,
        accuracy: dailyResult.accuracy,
        detail: dailyResult.detail,
      },
    ];
    setDailyScores(nextScores);
    setDailyRevealed(false);
    setDailyResult(null);

    if (dailyIdx + 1 >= dailyRounds.length) {
      setDailyDone(true);
      const avg = nextScores.reduce((a, b) => a + b.accuracy, 0) / nextScores.length;
      trackEvent({ type: 'daily_complete', mode: 'daily', accuracy: avg });
      if (!incomingChallenge) {
        saveDailyRun({ dateKey: todayKey, scores: nextScores, average: avg });
      }
    } else {
      setDailyIdx(dailyIdx + 1);
    }
  };

  const resetEndless = () => {
    const nextSeed = makeRandomSeed();
    setEndlessSeed(nextSeed);
    setEndlessRoundIdx(0);
    setEndlessRound(generateEndlessRound(nextSeed, 0));
    setEndlessRevealed(false);
    setEndlessResult(null);
    setEndlessFailed(false);
    setEndlessOver(false);
    setEndlessIsNewBest(false);
  };

  const handleEndlessSubmit = (input: unknown) => {
    const game = GAME_MAP[endlessRound.gameId];
    const res = game.score(endlessRound.config, input);
    const threshold = getEndlessThreshold(endlessRoundIdx);
    const failed = res.accuracy < threshold;
    setEndlessResult(res);
    setEndlessRevealed(true);
    setEndlessFailed(failed);
    sound.playScore(res.accuracy, failed);
    setGameBests(updateGameBest(endlessRound.gameId, res.accuracy));
    trackEvent({ type: 'round', mode: 'endless', gameId: endlessRound.gameId, accuracy: res.accuracy });

    if (failed) {
      trackEvent({ type: 'endless_end', mode: 'endless', streak: endlessRoundIdx });
    } else {
      const completedStreak = endlessRoundIdx + 1;
      if (completedStreak > endlessBest) {
        setEndlessBest(saveEndlessBest(completedStreak));
        setEndlessIsNewBest(true);
      }
    }
  };

  const handleEndlessNext = () => {
    if (endlessFailed) {
      setEndlessOver(true);
      return;
    }
    const nextIdx = endlessRoundIdx + 1;
    setEndlessRoundIdx(nextIdx);
    setEndlessRound(generateEndlessRound(endlessSeed, nextIdx, endlessRound.gameId));
    setEndlessRevealed(false);
    setEndlessResult(null);
    setEndlessFailed(false);
  };

  const handlePickArcadeGame = (id: GameId) => {
    setArcadeGameId(id);
    setArcadeRunSeed(makeRandomSeed());
    setArcadeAttempt(0);
    setArcadeRevealed(false);
    setArcadeResult(null);
  };

  const handleArcadeSubmit = (input: unknown) => {
    if (!arcadeRound) return;
    const game = GAME_MAP[arcadeRound.gameId];
    const res = game.score(arcadeRound.config, input);
    setArcadeResult(res);
    setArcadeRevealed(true);
    sound.playScore(res.accuracy);
    setGameBests(updateGameBest(arcadeRound.gameId, res.accuracy));
    trackEvent({ type: 'round', mode: 'arcade', gameId: arcadeRound.gameId, accuracy: res.accuracy });
  };

  const handleArcadeNext = () => {
    setArcadeAttempt((n) => n + 1);
    setArcadeRevealed(false);
    setArcadeResult(null);
  };

  // --- LIVE SQUINT EYES MOOD ---
  let eyeMood: EyeMood = 'idle';
  let eyeIntensity = 0.25;

  if (mode === 'daily' && !dailyDone) {
    if (dailyRevealed && dailyResult) {
      eyeMood = dailyResult.accuracy >= 96 ? 'shock' : dailyResult.accuracy < 68 ? 'wince' : 'idle';
    } else {
      eyeMood = 'squint';
      eyeIntensity = 0.2 + (dailyIdx / 7) * 0.65;
    }
  } else if (mode === 'endless' && !endlessOver) {
    if (endlessRevealed && endlessResult) {
      eyeMood = endlessFailed ? 'wince' : endlessResult.accuracy >= 96 ? 'shock' : 'idle';
    } else {
      eyeMood = 'squint';
      eyeIntensity = Math.min(1, 0.25 + endlessRoundIdx * 0.09);
    }
  } else if (mode === 'arcade' && arcadeRound) {
    if (arcadeRevealed && arcadeResult) {
      eyeMood = arcadeResult.accuracy >= 96 ? 'shock' : arcadeResult.accuracy < 65 ? 'wince' : 'idle';
    } else {
      eyeMood = 'squint';
      eyeIntensity = 0.4;
    }
  }

  if (showStats) {
    return (
      <StatsView
        onBack={() => {
          setShowStats(false);
          if (typeof window !== 'undefined' && window.location.pathname === '/stats') {
            window.history.pushState({}, '', '/');
          }
        }}
      />
    );
  }

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F7F0] text-[#11141B]">
      <Header
        mode={mode}
        onModeChange={(next) => {
          setMode(next);
          if (next === 'arcade') setArcadeGameId(null);
        }}
        muted={muted}
        onToggleMute={toggleMute}
        eyeMood={eyeMood}
        eyeIntensity={eyeIntensity}
      />

      <main className="flex-1 flex flex-col">
        {/* DAILY 7 MODE */}
        {mode === 'daily' &&
          (dailyDone ? (
            <ResultSummary
              kind="daily"
              dailyNumber={activeDailyNumber || 1}
              dateKey={activeDailySeed}
              scores={dailyScores}
              challenge={incomingChallenge}
              onPlayEndless={() => {
                resetEndless();
                setMode('endless');
              }}
              onBrowseArcade={() => {
                setArcadeGameId(null);
                setMode('arcade');
              }}
            />
          ) : (
            <GameRunner
              round={dailyRounds[dailyIdx]}
              revealed={dailyRevealed}
              result={dailyResult}
              onSubmit={handleDailySubmit}
              onNext={handleDailyNext}
              nextLabel={dailyIdx + 1 >= dailyRounds.length ? 'See Daily results' : 'Next challenge'}
              topBar={
                <div className="flex flex-col gap-1.5">
                  {incomingChallenge && (
                    <div className="px-3 py-1.5 rounded-xl bg-[#0057FF] text-[#FFFFFF] text-[12px] font-bold flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Swords className="w-3.5 h-3.5" />
                        Friend challenge
                      </span>
                      <span className="font-mono-num">
                        Beat {incomingChallenge.targetScore.toFixed(1)}%
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-1">
                      {dailyRounds.map((r, i) => {
                        const doneScore = dailyScores[i]?.accuracy;
                        const isCurrent = i === dailyIdx;
                        const bg =
                          doneScore !== undefined
                            ? doneScore >= 96
                              ? 'bg-[#00A86B]'
                              : doneScore >= 85
                              ? 'bg-[#0057FF]'
                              : doneScore >= 72
                              ? 'bg-[#D97706]'
                              : 'bg-[#FF3B1F]'
                            : isCurrent
                            ? 'bg-[#11141B]'
                            : 'bg-[#E6E9DF]';
                        return (
                          <div
                            key={r.seed}
                            className={`h-2 flex-1 rounded-full transition-colors ${bg}`}
                          />
                        );
                      })}
                    </div>
                    <span className="font-mono-num text-[12px] font-bold text-[#5B6270] shrink-0">
                      {dailyIdx + 1}/7
                    </span>
                  </div>
                </div>
              }
            />
          ))}

        {/* ENDLESS STREAK MODE */}
        {mode === 'endless' &&
          (endlessOver ? (
            <ResultSummary
              kind="endless"
              streak={endlessRoundIdx}
              bestStreak={endlessBest}
              isNewBest={endlessIsNewBest}
              killedBy={GAME_MAP[endlessRound.gameId].name}
              lastAccuracy={endlessResult?.accuracy ?? 0}
              threshold={getEndlessThreshold(endlessRoundIdx)}
              onRetry={resetEndless}
              onPlayDaily={() => setMode('daily')}
            />
          ) : (
            <GameRunner
              round={endlessRound}
              revealed={endlessRevealed}
              result={endlessResult}
              failed={endlessFailed}
              threshold={getEndlessThreshold(endlessRoundIdx)}
              onSubmit={handleEndlessSubmit}
              onNext={handleEndlessNext}
              nextLabel={endlessFailed ? 'See run summary' : 'Keep streak alive'}
              topBar={
                <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#E6E9DF] border border-[#11141B]/20 text-[12px] font-bold">
                  <span className="flex items-center gap-1.5 text-[#11141B]">
                    <Flame className="w-3.5 h-3.5 text-[#FF3B1F]" />
                    Streak:{' '}
                    <span className="font-mono-num text-[14px] font-extrabold">
                      {endlessRoundIdx}
                    </span>
                    <span className="text-[#5B6270] font-medium">
                      (Best {endlessBest})
                    </span>
                  </span>
                  <span className="font-mono-num px-2 py-0.5 rounded-md bg-[#11141B] text-[#F5F7F0]">
                    Need ≥ {getEndlessThreshold(endlessRoundIdx).toFixed(1)}%
                  </span>
                </div>
              }
            />
          ))}

        {/* ALL 24 ARCADE MODE */}
        {mode === 'arcade' &&
          (arcadeRound && arcadeGameId ? (
            <GameRunner
              round={arcadeRound}
              revealed={arcadeRevealed}
              result={arcadeResult}
              onSubmit={handleArcadeSubmit}
              onNext={handleArcadeNext}
              nextLabel="Another round"
              onBack={() => setArcadeGameId(null)}
              topBar={
                <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-[#E6E9DF] border border-[#11141B]/20 text-[12px] font-bold">
                  <span>Practice mode</span>
                  <span className="font-mono-num">
                    PB:{' '}
                    {gameBests[arcadeGameId] !== undefined
                      ? `${gameBests[arcadeGameId].toFixed(1)}%`
                      : '—'}
                  </span>
                </div>
              }
            />
          ) : (
            <ArcadeDrawer gameBests={gameBests} onPickGame={handlePickArcadeGame} />
          ))}
      </main>
    </div>
  );
}
