import { Flame, Heart, Swords, Timer } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArcadeDrawer } from './components/ArcadeDrawer';
import { GameRunner } from './components/GameRunner';
import { AppScreen, Header } from './components/Header';
import { HomeView, PlayableMode } from './components/HomeView';
import { LeaderboardView } from './components/LeaderboardView';
import { DailyScoreItem, ResultSummary } from './components/ResultSummary';
import { EyeMood } from './components/SquintEyes';
import { StatsView } from './components/StatsView';
import {
  ALL_GAMES,
  GAME_MAP,
  RoundSpec,
  generateArcadeRound,
  generateDailySeven,
  generateEndlessRound,
  generateGauntletTen,
  generateSpeedRunRound,
  getEndlessThreshold,
  getGauntletThreshold,
  getThreeLivesThreshold,
} from './games/registry';
import { GameId, RoundResult } from './games/types';
import { LeaderboardMode, trackEvent } from './lib/analytics';
import { getDailyNumber, getUtcDateKey } from './lib/rng';
import { FriendChallenge, parseChallenge } from './lib/share';
import { sound } from './lib/sound';
import {
  loadDailyRun,
  loadEndlessBest,
  loadGameBests,
  loadModeBest,
  loadMuted,
  saveDailyRun,
  saveEndlessBest,
  saveModeBest,
  saveMuted,
  updateGameBest,
} from './lib/storage';

function makeRandomSeed(): string {
  return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
}

const SPEED_RUN_DURATION_SEC = 60;
const SPEED_RUN_PASS_BAR = 75;

export default function App() {
  const todayKey = useMemo(() => getUtcDateKey(), []);
  const todayNumber = useMemo(() => getDailyNumber(todayKey), [todayKey]);

  const incomingChallenge = useMemo<FriendChallenge | null>(
    () => (typeof window !== 'undefined' ? parseChallenge(window.location.search) : null),
    []
  );

  const [screen, setScreen] = useState<AppScreen>(() => {
    if (typeof window !== 'undefined') {
      if (window.location.pathname === '/stats') return 'stats';
      if (incomingChallenge) return 'daily';
    }
    return 'home';
  });

  const [leaderboardTab, setLeaderboardTab] = useState<LeaderboardMode>('endless');
  const [muted, setMuted] = useState<boolean>(() => loadMuted());
  const [gameBests, setGameBests] = useState<Record<string, number>>(() => loadGameBests());
  const [inviteCopied, setInviteCopied] = useState(false);

  // Sync mute & track initial visit once
  useEffect(() => {
    sound.setMuted(muted);
  }, [muted]);

  const trackedVisit = useRef(false);
  useEffect(() => {
    if (!trackedVisit.current && screen !== 'stats') {
      trackedVisit.current = true;
      trackEvent({ type: 'visit' });
    }
  }, [screen]);

  // --- 1. MAIN MODE: 10-ROUND GAUNTLET (50% -> 97% shrinking tolerance, random order) ---
  const [gauntletSeed, setGauntletSeed] = useState<string>(() => makeRandomSeed());
  const gauntletRounds = useMemo(() => generateGauntletTen(gauntletSeed), [gauntletSeed]);
  const [gauntletIdx, setGauntletIdx] = useState(0);
  const [gauntletScores, setGauntletScores] = useState<DailyScoreItem[]>([]);
  const [gauntletRevealed, setGauntletRevealed] = useState(false);
  const [gauntletResult, setGauntletResult] = useState<RoundResult | null>(null);
  const [gauntletFailed, setGauntletFailed] = useState(false);
  const [gauntletOver, setGauntletOver] = useState(false);
  const [gauntletCleared, setGauntletCleared] = useState(false);
  const [gauntletBest, setGauntletBest] = useState<number>(() => loadModeBest('gauntlet'));
  const [gauntletNewBest, setGauntletNewBest] = useState(false);

  const startGauntlet = () => {
    setGauntletSeed(makeRandomSeed());
    setGauntletIdx(0);
    setGauntletScores([]);
    setGauntletRevealed(false);
    setGauntletResult(null);
    setGauntletFailed(false);
    setGauntletOver(false);
    setGauntletCleared(false);
    setGauntletNewBest(false);
    setScreen('gauntlet');
  };

  // --- 2. ENDLESS STREAK (1 miss = out, random order) ---
  const [endlessSeed, setEndlessSeed] = useState<string>(() => makeRandomSeed());
  const [endlessIdx, setEndlessIdx] = useState(0);
  const [endlessRound, setEndlessRound] = useState<RoundSpec>(() =>
    generateEndlessRound(endlessSeed, 0)
  );
  const [endlessRevealed, setEndlessRevealed] = useState(false);
  const [endlessResult, setEndlessResult] = useState<RoundResult | null>(null);
  const [endlessFailed, setEndlessFailed] = useState(false);
  const [endlessOver, setEndlessOver] = useState(false);
  const [endlessBest, setEndlessBest] = useState<number>(() => loadEndlessBest());
  const [endlessNewBest, setEndlessNewBest] = useState(false);

  const startEndless = () => {
    const s = makeRandomSeed();
    setEndlessSeed(s);
    setEndlessIdx(0);
    setEndlessRound(generateEndlessRound(s, 0));
    setEndlessRevealed(false);
    setEndlessResult(null);
    setEndlessFailed(false);
    setEndlessOver(false);
    setEndlessNewBest(false);
    setScreen('endless');
  };

  // --- 3. THREE LIVES (3 hearts, random order) ---
  const [livesSeed, setLivesSeed] = useState<string>(() => makeRandomSeed());
  const [livesIdx, setLivesIdx] = useState(0);
  const [livesLeft, setLivesLeft] = useState(3);
  const [livesPassed, setLivesPassed] = useState(0);
  const [livesRound, setLivesRound] = useState<RoundSpec>(() =>
    generateEndlessRound(livesSeed, 0)
  );
  const [livesRevealed, setLivesRevealed] = useState(false);
  const [livesResult, setLivesResult] = useState<RoundResult | null>(null);
  const [livesMissed, setLivesMissed] = useState(false);
  const [livesOver, setLivesOver] = useState(false);
  const [livesBest, setLivesBest] = useState<number>(() => loadModeBest('three-lives'));
  const [livesNewBest, setLivesNewBest] = useState(false);

  const startThreeLives = () => {
    const s = makeRandomSeed();
    setLivesSeed(s);
    setLivesIdx(0);
    setLivesLeft(3);
    setLivesPassed(0);
    setLivesRound(generateEndlessRound(s, 0));
    setLivesRevealed(false);
    setLivesResult(null);
    setLivesMissed(false);
    setLivesOver(false);
    setLivesNewBest(false);
    setScreen('three-lives');
  };

  // --- 4. SPEED RUN (60 seconds panic!) ---
  const [speedSeed, setSpeedSeed] = useState<string>(() => makeRandomSeed());
  const [speedIdx, setSpeedIdx] = useState(0);
  const [speedHits, setSpeedHits] = useState(0);
  const [speedRound, setSpeedRound] = useState<RoundSpec>(() =>
    generateSpeedRunRound(speedSeed, 0)
  );
  const [speedRevealed, setSpeedRevealed] = useState(false);
  const [speedResult, setSpeedResult] = useState<RoundResult | null>(null);
  const [speedTimeLeft, setSpeedTimeLeft] = useState<number>(SPEED_RUN_DURATION_SEC);
  const [speedOver, setSpeedOver] = useState(false);
  const [speedBest, setSpeedBest] = useState<number>(() => loadModeBest('speed-run'));
  const [speedNewBest, setSpeedNewBest] = useState(false);

  const startSpeedRun = () => {
    const s = makeRandomSeed();
    setSpeedSeed(s);
    setSpeedIdx(0);
    setSpeedHits(0);
    setSpeedRound(generateSpeedRunRound(s, 0));
    setSpeedRevealed(false);
    setSpeedResult(null);
    setSpeedTimeLeft(SPEED_RUN_DURATION_SEC);
    setSpeedOver(false);
    setSpeedNewBest(false);
    setScreen('speed-run');
  };

  // Speed Run 60s ticker
  useEffect(() => {
    if (screen !== 'speed-run' || speedOver) return;
    const id = window.setInterval(() => {
      setSpeedTimeLeft((prev) => {
        if (prev <= 0.1) {
          window.clearInterval(id);
          setSpeedOver(true);
          return 0;
        }
        return Math.max(0, Math.round((prev - 0.1) * 10) / 10);
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [screen, speedOver]);

  // --- 5. DAILY 7 & FRIEND CHALLENGE (`?vs=`) ---
  const [customFriendSeed, setCustomFriendSeed] = useState<string | null>(null);
  const activeDailySeed = customFriendSeed ?? incomingChallenge?.seed ?? todayKey;
  const isCustomFriendRun = Boolean(customFriendSeed || incomingChallenge?.kind === 'custom');
  const activeDailyNumber = useMemo(
    () => (isCustomFriendRun ? 0 : getDailyNumber(activeDailySeed)),
    [isCustomFriendRun, activeDailySeed]
  );

  const dailyRounds = useMemo(() => generateDailySeven(activeDailySeed), [activeDailySeed]);
  const savedToday = useMemo(
    () => (incomingChallenge || customFriendSeed ? null : loadDailyRun(todayKey)),
    [incomingChallenge, customFriendSeed, todayKey]
  );

  const [dailyIdx, setDailyIdx] = useState(0);
  const [dailyScores, setDailyScores] = useState<DailyScoreItem[]>(() => savedToday?.scores ?? []);
  const [dailyDone, setDailyDone] = useState<boolean>(() => Boolean(savedToday));
  const [dailyRevealed, setDailyRevealed] = useState(false);
  const [dailyResult, setDailyResult] = useState<RoundResult | null>(null);

  const startDaily = () => {
    setCustomFriendSeed(null);
    const saved = incomingChallenge ? null : loadDailyRun(todayKey);
    if (saved) {
      setDailyScores(saved.scores);
      setDailyDone(true);
    } else {
      setDailyIdx(0);
      setDailyScores([]);
      setDailyDone(false);
      setDailyRevealed(false);
      setDailyResult(null);
    }
    setScreen('daily');
  };

  const startFriendInviteRun = () => {
    // Launch a fresh random 7-game run; finishing produces a 1-tap ?vs= invite link for a friend!
    const seed = makeRandomSeed().slice(0, 8);
    setCustomFriendSeed(seed);
    setDailyIdx(0);
    setDailyScores([]);
    setDailyDone(false);
    setDailyRevealed(false);
    setDailyResult(null);
    setInviteCopied(false);
    setScreen('daily');
  };

  // --- 6. ALL 24 ARCADE ---
  const [arcadeGameId, setArcadeGameId] = useState<GameId | null>(null);
  const [arcadeRunSeed, setArcadeRunSeed] = useState<string>(() => makeRandomSeed());
  const [arcadeAttempt, setArcadeAttempt] = useState(0);
  const [arcadeRevealed, setArcadeRevealed] = useState(false);
  const [arcadeResult, setArcadeResult] = useState<RoundResult | null>(null);

  const arcadeRound = useMemo<RoundSpec | null>(
    () => (arcadeGameId ? generateArcadeRound(arcadeGameId, arcadeAttempt, arcadeRunSeed) : null),
    [arcadeGameId, arcadeAttempt, arcadeRunSeed]
  );

  // --- NAVIGATION ---
  const handleStartMode = (mode: PlayableMode) => {
    switch (mode) {
      case 'gauntlet':
        startGauntlet();
        break;
      case 'endless':
        startEndless();
        break;
      case 'three-lives':
        startThreeLives();
        break;
      case 'speed-run':
        startSpeedRun();
        break;
      case 'daily':
        startDaily();
        break;
      case 'arcade':
        setArcadeGameId(null);
        setScreen('arcade');
        break;
    }
  };

  const toggleMute = () => {
    setMuted((m) => {
      const next = !m;
      saveMuted(next);
      sound.setMuted(next);
      return next;
    });
  };

  // --- SUBMIT HANDLERS ---
  const handleGauntletSubmit = (input: unknown) => {
    const round = gauntletRounds[gauntletIdx];
    const game = GAME_MAP[round.gameId];
    const res = game.score(round.config, input);
    const bar = getGauntletThreshold(gauntletIdx);
    const failed = res.accuracy < bar;
    setGauntletResult(res);
    setGauntletRevealed(true);
    setGauntletFailed(failed);
    sound.playScore(res.accuracy, failed);
    setGameBests(updateGameBest(round.gameId, res.accuracy));
    trackEvent({ type: 'round', mode: 'gauntlet', gameId: round.gameId, accuracy: res.accuracy });
  };

  const handleGauntletNext = () => {
    if (!gauntletResult) return;
    const round = gauntletRounds[gauntletIdx];
    const game = GAME_MAP[round.gameId];
    const updatedScores = [
      ...gauntletScores,
      {
        gameId: round.gameId,
        gameName: game.name,
        accuracy: gauntletResult.accuracy,
        detail: gauntletResult.detail,
      },
    ];
    setGauntletScores(updatedScores);

    if (gauntletFailed) {
      setGauntletOver(true);
      setGauntletCleared(false);
      return;
    }

    if (gauntletIdx + 1 >= gauntletRounds.length) {
      const avg = updatedScores.reduce((a, b) => a + b.accuracy, 0) / updatedScores.length;
      const avgRounded = Math.round(avg * 10) / 10;
      if (avgRounded > gauntletBest) {
        setGauntletBest(saveModeBest('gauntlet', avgRounded));
        setGauntletNewBest(true);
      }
      setGauntletCleared(true);
      setGauntletOver(true);
      return;
    }

    setGauntletIdx(gauntletIdx + 1);
    setGauntletRevealed(false);
    setGauntletResult(null);
    setGauntletFailed(false);
  };

  const handleEndlessSubmit = (input: unknown) => {
    const game = GAME_MAP[endlessRound.gameId];
    const res = game.score(endlessRound.config, input);
    const bar = getEndlessThreshold(endlessIdx);
    const failed = res.accuracy < bar;
    setEndlessResult(res);
    setEndlessRevealed(true);
    setEndlessFailed(failed);
    sound.playScore(res.accuracy, failed);
    setGameBests(updateGameBest(endlessRound.gameId, res.accuracy));
    trackEvent({ type: 'round', mode: 'endless', gameId: endlessRound.gameId, accuracy: res.accuracy });

    if (failed) {
      trackEvent({ type: 'endless_end', mode: 'endless', streak: endlessIdx });
    } else {
      const streak = endlessIdx + 1;
      if (streak > endlessBest) {
        setEndlessBest(saveEndlessBest(streak));
        setEndlessNewBest(true);
      }
    }
  };

  const handleEndlessNext = () => {
    if (endlessFailed) {
      setEndlessOver(true);
      return;
    }
    const nextIdx = endlessIdx + 1;
    setEndlessIdx(nextIdx);
    setEndlessRound(generateEndlessRound(endlessSeed, nextIdx, endlessRound.gameId));
    setEndlessRevealed(false);
    setEndlessResult(null);
    setEndlessFailed(false);
  };

  const handleThreeLivesSubmit = (input: unknown) => {
    const game = GAME_MAP[livesRound.gameId];
    const res = game.score(livesRound.config, input);
    const bar = getThreeLivesThreshold(livesIdx);
    const missed = res.accuracy < bar;
    setLivesResult(res);
    setLivesRevealed(true);
    setLivesMissed(missed);
    sound.playScore(res.accuracy, missed);
    setGameBests(updateGameBest(livesRound.gameId, res.accuracy));
    trackEvent({ type: 'round', mode: 'three-lives', gameId: livesRound.gameId, accuracy: res.accuracy });

    if (missed) {
      setLivesLeft((h) => Math.max(0, h - 1));
    } else {
      const nextPassed = livesPassed + 1;
      setLivesPassed(nextPassed);
      if (nextPassed > livesBest) {
        setLivesBest(saveModeBest('three-lives', nextPassed));
        setLivesNewBest(true);
      }
    }
  };

  const handleThreeLivesNext = () => {
    if (livesLeft <= 0) {
      setLivesOver(true);
      return;
    }
    const nextIdx = livesIdx + 1;
    setLivesIdx(nextIdx);
    setLivesRound(generateEndlessRound(livesSeed, nextIdx, livesRound.gameId));
    setLivesRevealed(false);
    setLivesResult(null);
    setLivesMissed(false);
  };

  const handleSpeedSubmit = (input: unknown) => {
    const game = GAME_MAP[speedRound.gameId];
    const res = game.score(speedRound.config, input);
    const hit = res.accuracy >= SPEED_RUN_PASS_BAR;
    setSpeedResult(res);
    setSpeedRevealed(true);
    sound.playScore(res.accuracy, !hit);
    setGameBests(updateGameBest(speedRound.gameId, res.accuracy));
    trackEvent({ type: 'round', mode: 'speed-run', gameId: speedRound.gameId, accuracy: res.accuracy });

    if (hit) {
      const nextHits = speedHits + 1;
      setSpeedHits(nextHits);
      if (nextHits > speedBest) {
        setSpeedBest(saveModeBest('speed-run', nextHits));
        setSpeedNewBest(true);
      }
    }
  };

  const handleSpeedNext = () => {
    const nextIdx = speedIdx + 1;
    setSpeedIdx(nextIdx);
    setSpeedRound(generateSpeedRunRound(speedSeed, nextIdx, speedRound.gameId));
    setSpeedRevealed(false);
    setSpeedResult(null);
  };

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
      if (!incomingChallenge && !customFriendSeed) {
        saveDailyRun({ dateKey: todayKey, scores: nextScores, average: avg });
      }
    } else {
      setDailyIdx(dailyIdx + 1);
    }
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

  // --- LIVE SQUINT EYES MOOD ---
  let eyeMood: EyeMood = 'idle';
  let eyeIntensity = 0.25;

  if (screen === 'gauntlet' && !gauntletOver) {
    eyeMood = gauntletRevealed
      ? gauntletFailed
        ? 'wince'
        : (gauntletResult?.accuracy ?? 0) >= 96
        ? 'shock'
        : 'idle'
      : 'squint';
    eyeIntensity = 0.15 + (gauntletIdx / 10) * 0.85;
  } else if (screen === 'endless' && !endlessOver) {
    eyeMood = endlessRevealed
      ? endlessFailed
        ? 'wince'
        : (endlessResult?.accuracy ?? 0) >= 96
        ? 'shock'
        : 'idle'
      : 'squint';
    eyeIntensity = Math.min(1, 0.2 + endlessIdx * 0.1);
  } else if (screen === 'three-lives' && !livesOver) {
    eyeMood = livesRevealed
      ? livesMissed
        ? 'wince'
        : (livesResult?.accuracy ?? 0) >= 96
        ? 'shock'
        : 'idle'
      : 'squint';
    eyeIntensity = 0.35 + (3 - livesLeft) * 0.28;
  } else if (screen === 'speed-run' && !speedOver) {
    eyeMood = speedTimeLeft <= 10 ? 'shock' : 'squint';
    eyeIntensity = 0.75;
  } else if (screen === 'daily' && !dailyDone) {
    eyeMood = dailyRevealed
      ? (dailyResult?.accuracy ?? 0) >= 96
        ? 'shock'
        : (dailyResult?.accuracy ?? 0) < 68
        ? 'wince'
        : 'idle'
      : 'squint';
    eyeIntensity = 0.25 + (dailyIdx / 7) * 0.6;
  }

  if (screen === 'stats') {
    return (
      <StatsView
        onBack={() => {
          setScreen('home');
          if (typeof window !== 'undefined' && window.location.pathname === '/stats') {
            window.history.pushState({}, '', '/');
          }
        }}
      />
    );
  }

  const masteredCount = ALL_GAMES.filter((g) => (gameBests[g.id] ?? 0) >= 96).length;
  const gauntletAvg =
    gauntletScores.length > 0
      ? Math.round(
          (gauntletScores.reduce((a, b) => a + b.accuracy, 0) / gauntletScores.length) * 10
        ) / 10
      : 0;

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F7F0] text-[#11141B]">
      <Header
        screen={screen}
        onGoHome={() => {
          setScreen('home');
          setArcadeGameId(null);
        }}
        onOpenLeaderboard={() => setScreen('leaderboard')}
        muted={muted}
        onToggleMute={toggleMute}
        eyeMood={eyeMood}
        eyeIntensity={eyeIntensity}
      />

      <main className="flex-1 flex flex-col">
        {/* HOME PAGE */}
        {screen === 'home' && (
          <HomeView
            dailyNumber={todayNumber}
            endlessBest={endlessBest}
            gauntletBest={gauntletBest}
            threeLivesBest={livesBest}
            speedRunBest={speedBest}
            masteredCount={masteredCount}
            muted={muted}
            onStartMode={handleStartMode}
            onInviteFriend={startFriendInviteRun}
            inviteCopied={inviteCopied}
            onOpenLeaderboard={(tab) => {
              if (tab) setLeaderboardTab(tab);
              setScreen('leaderboard');
            }}
            onOpenStats={() => setScreen('stats')}
            onToggleMute={toggleMute}
          />
        )}

        {/* LEADERBOARD */}
        {screen === 'leaderboard' && (
          <LeaderboardView
            initialTab={leaderboardTab}
            onBack={() => setScreen('home')}
            onPlayMode={(m) => handleStartMode(m)}
          />
        )}

        {/* 1. MAIN 10-ROUND GAUNTLET (50% -> 97%) */}
        {screen === 'gauntlet' &&
          (gauntletOver ? (
            <ResultSummary
              kind="gauntlet"
              score={gauntletAvg}
              roundsCompleted={gauntletCleared ? 10 : gauntletIdx}
              cleared={gauntletCleared}
              bestScore={gauntletBest}
              isNewBest={gauntletNewBest}
              killedBy={gauntletFailed ? GAME_MAP[gauntletRounds[gauntletIdx].gameId].name : undefined}
              lastAccuracy={gauntletFailed ? gauntletResult?.accuracy : undefined}
              threshold={gauntletFailed ? getGauntletThreshold(gauntletIdx) : undefined}
              onRetry={startGauntlet}
              onGoHome={() => setScreen('home')}
              onOpenLeaderboard={(t) => {
                setLeaderboardTab(t);
                setScreen('leaderboard');
              }}
            />
          ) : (
            <GameRunner
              round={gauntletRounds[gauntletIdx]}
              revealed={gauntletRevealed}
              result={gauntletResult}
              failed={gauntletFailed}
              threshold={getGauntletThreshold(gauntletIdx)}
              onSubmit={handleGauntletSubmit}
              onNext={handleGauntletNext}
              nextLabel={
                gauntletFailed
                  ? 'See Gauntlet summary'
                  : gauntletIdx + 1 >= 10
                  ? 'Finish Gauntlet!'
                  : `Next round (need ≥ ${getGauntletThreshold(gauntletIdx + 1)}%)`
              }
              topBar={
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-[#11141B] text-[#F5F7F0] text-[12px] font-bold">
                    <span>
                      Round{' '}
                      <span className="font-mono-num font-extrabold">
                        {gauntletIdx + 1}/10
                      </span>
                    </span>
                    <span className="font-mono-num px-2 py-0.5 rounded-md bg-[#FF3B1F] text-[#FFFFFF]">
                      Pass ≥ {getGauntletThreshold(gauntletIdx)}%
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    {gauntletRounds.map((r, i) => {
                      const done = gauntletScores[i]?.accuracy;
                      const isCurr = i === gauntletIdx;
                      const bg =
                        done !== undefined
                          ? done >= 96
                            ? 'bg-[#00A86B]'
                            : 'bg-[#0057FF]'
                          : isCurr
                          ? 'bg-[#FF3B1F]'
                          : 'bg-[#E6E9DF]';
                      return <div key={r.seed} className={`h-2 flex-1 rounded-full ${bg}`} />;
                    })}
                  </div>
                </div>
              }
            />
          ))}

        {/* 2. ENDLESS STREAK */}
        {screen === 'endless' &&
          (endlessOver ? (
            <ResultSummary
              kind="endless"
              score={endlessIdx}
              roundsCompleted={endlessIdx}
              bestScore={endlessBest}
              isNewBest={endlessNewBest}
              killedBy={GAME_MAP[endlessRound.gameId].name}
              lastAccuracy={endlessResult?.accuracy ?? 0}
              threshold={getEndlessThreshold(endlessIdx)}
              onRetry={startEndless}
              onGoHome={() => setScreen('home')}
              onOpenLeaderboard={(t) => {
                setLeaderboardTab(t);
                setScreen('leaderboard');
              }}
            />
          ) : (
            <GameRunner
              round={endlessRound}
              revealed={endlessRevealed}
              result={endlessResult}
              failed={endlessFailed}
              threshold={getEndlessThreshold(endlessIdx)}
              onSubmit={handleEndlessSubmit}
              onNext={handleEndlessNext}
              nextLabel={endlessFailed ? 'See run summary' : 'Keep streak alive'}
              topBar={
                <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#E6E9DF] border border-[#11141B]/20 text-[12px] font-bold">
                  <span className="flex items-center gap-1.5 text-[#11141B]">
                    <Flame className="w-3.5 h-3.5 text-[#FF3B1F]" />
                    Streak:{' '}
                    <span className="font-mono-num text-[14px] font-extrabold">{endlessIdx}</span>
                    <span className="text-[#5B6270] font-medium">(Best {endlessBest})</span>
                  </span>
                  <span className="font-mono-num px-2 py-0.5 rounded-md bg-[#11141B] text-[#F5F7F0]">
                    Need ≥ {getEndlessThreshold(endlessIdx).toFixed(1)}%
                  </span>
                </div>
              }
            />
          ))}

        {/* 3. THREE LIVES */}
        {screen === 'three-lives' &&
          (livesOver ? (
            <ResultSummary
              kind="three-lives"
              score={livesPassed}
              roundsCompleted={livesPassed}
              bestScore={livesBest}
              isNewBest={livesNewBest}
              killedBy={GAME_MAP[livesRound.gameId].name}
              lastAccuracy={livesResult?.accuracy ?? 0}
              threshold={getThreeLivesThreshold(livesIdx)}
              onRetry={startThreeLives}
              onGoHome={() => setScreen('home')}
              onOpenLeaderboard={(t) => {
                setLeaderboardTab(t);
                setScreen('leaderboard');
              }}
            />
          ) : (
            <GameRunner
              round={livesRound}
              revealed={livesRevealed}
              result={livesResult}
              failed={livesMissed}
              threshold={getThreeLivesThreshold(livesIdx)}
              onSubmit={handleThreeLivesSubmit}
              onNext={handleThreeLivesNext}
              nextLabel={
                livesLeft <= 0
                  ? 'Out of hearts — see summary'
                  : livesMissed
                  ? `Lost a heart (${livesLeft} left) — continue`
                  : 'Next challenge'
              }
              topBar={
                <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#E6E9DF] border border-[#11141B]/20 text-[12px] font-bold">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1" aria-label={`${livesLeft} lives left`}>
                      {[0, 1, 2].map((i) => (
                        <Heart
                          key={i}
                          className={`w-4 h-4 ${
                            i < livesLeft
                              ? 'fill-[#DB2777] text-[#DB2777]'
                              : 'text-[#11141B]/25'
                          }`}
                        />
                      ))}
                    </span>
                    <span className="font-mono-num text-[#11141B]">
                      Score: <strong>{livesPassed}</strong>
                    </span>
                  </div>
                  <span className="font-mono-num px-2 py-0.5 rounded-md bg-[#11141B] text-[#F5F7F0]">
                    Need ≥ {getThreeLivesThreshold(livesIdx).toFixed(1)}%
                  </span>
                </div>
              }
            />
          ))}

        {/* 4. SPEED RUN (60 SECONDS) */}
        {screen === 'speed-run' &&
          (speedOver ? (
            <ResultSummary
              kind="speed-run"
              score={speedHits}
              roundsCompleted={speedIdx + (speedRevealed ? 1 : 0)}
              bestScore={speedBest}
              isNewBest={speedNewBest}
              onRetry={startSpeedRun}
              onGoHome={() => setScreen('home')}
              onOpenLeaderboard={(t) => {
                setLeaderboardTab(t);
                setScreen('leaderboard');
              }}
            />
          ) : (
            <GameRunner
              round={speedRound}
              revealed={speedRevealed}
              result={speedResult}
              failed={speedRevealed && (speedResult?.accuracy ?? 0) < SPEED_RUN_PASS_BAR}
              threshold={SPEED_RUN_PASS_BAR}
              onSubmit={handleSpeedSubmit}
              onNext={handleSpeedNext}
              nextLabel="Next fast →"
              topBar={
                <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#11141B] text-[#F5F7F0] text-[12px] font-bold">
                  <span
                    className={`font-mono-num text-[15px] font-extrabold flex items-center gap-1.5 ${
                      speedTimeLeft <= 10 ? 'text-[#FF3B1F] animate-pulse' : 'text-[#FACC15]'
                    }`}
                  >
                    <Timer className="w-4 h-4" />
                    {speedTimeLeft.toFixed(1)}s
                  </span>
                  <span className="font-mono-num">
                    Hits (≥{SPEED_RUN_PASS_BAR}%): <strong className="text-[#00A86B]">{speedHits}</strong>
                  </span>
                </div>
              }
            />
          ))}

        {/* 5. DAILY 7 & FRIEND CHALLENGE */}
        {screen === 'daily' &&
          (dailyDone ? (
            <ResultSummary
              kind="daily"
              dailyNumber={activeDailyNumber || 1}
              dateKey={activeDailySeed}
              isCustomFriendRun={isCustomFriendRun}
              scores={dailyScores}
              challenge={incomingChallenge}
              onPlayGauntlet={startGauntlet}
              onGoHome={() => setScreen('home')}
            />
          ) : (
            <GameRunner
              round={dailyRounds[dailyIdx]}
              revealed={dailyRevealed}
              result={dailyResult}
              onSubmit={handleDailySubmit}
              onNext={handleDailyNext}
              nextLabel={dailyIdx + 1 >= dailyRounds.length ? 'See results' : 'Next challenge'}
              topBar={
                <div className="flex flex-col gap-1.5">
                  {(incomingChallenge || customFriendSeed) && (
                    <div className="px-3 py-1.5 rounded-xl bg-[#0057FF] text-[#FFFFFF] text-[12px] font-bold flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Swords className="w-3.5 h-3.5" />
                        {incomingChallenge ? 'Friend challenge' : 'Play 7 to generate invite link'}
                      </span>
                      {incomingChallenge && (
                        <span className="font-mono-num">
                          Beat {incomingChallenge.targetScore.toFixed(1)}%
                        </span>
                      )}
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
                        return <div key={r.seed} className={`h-2 flex-1 rounded-full ${bg}`} />;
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

        {/* 6. ALL 24 ARCADE */}
        {screen === 'arcade' &&
          (arcadeRound && arcadeGameId ? (
            <GameRunner
              round={arcadeRound}
              revealed={arcadeRevealed}
              result={arcadeResult}
              onSubmit={handleArcadeSubmit}
              onNext={() => {
                setArcadeAttempt((n) => n + 1);
                setArcadeRevealed(false);
                setArcadeResult(null);
              }}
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
