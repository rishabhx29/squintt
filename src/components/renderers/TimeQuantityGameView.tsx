import { useEffect, useRef, useState } from 'react';
import {
  CLOCK_ARMING_GUARD_MS,
  CLOCK_HIDE_AT_MS,
  ClockConfig,
  DotCountConfig,
} from '../../games/timeQuantityGames';
import { GameId, RoundResult } from '../../games/types';
import { sound } from '../../lib/sound';
import { StageCanvas } from '../StageCanvas';

interface TimeQuantityGameViewProps {
  gameId: GameId;
  config: unknown;
  revealed: boolean;
  result: RoundResult | null;
  onSubmit: (input: number) => void;
  accentBorder: 'default' | 'lock' | 'miss';
}

export function TimeQuantityGameView({
  gameId,
  config,
  revealed,
  result,
  onSubmit,
  accentBorder,
}: TimeQuantityGameViewProps) {
  // Hidden Clock state
  const [clockPhase, setClockPhase] = useState<'ready' | 'running' | 'stopped'>('ready');
  const [elapsedMs, setElapsedMs] = useState(0);
  const startRef = useRef<number>(0);
  const rafRef = useRef<number>(0);

  // Dot Swarm state
  const [flashing, setFlashing] = useState(gameId === 'dot-count');
  const [dotGuess, setDotGuess] = useState(25);

  useEffect(() => {
    cancelAnimationFrame(rafRef.current);
    setClockPhase('ready');
    setElapsedMs(0);

    if (gameId === 'dot-count') {
      const c = config as DotCountConfig;
      setDotGuess(Math.round((c.minGuess + c.maxGuess) / 2));
      setFlashing(true);
      const t = window.setTimeout(() => setFlashing(false), c.flashMs);
      return () => window.clearTimeout(t);
    }
    setFlashing(false);
    return () => cancelAnimationFrame(rafRef.current);
  }, [gameId, config]);

  const borderClass =
    accentBorder === 'lock'
      ? 'border-[#00A86B] ring-2 ring-[#00A86B]/30'
      : accentBorder === 'miss'
      ? 'border-[#FF3B1F] ring-2 ring-[#FF3B1F]/25'
      : 'border-[#11141B]';

  // #23 Hidden Clock
  if (gameId === 'clock') {
    const c = config as ClockConfig;
    const isHidden = clockPhase === 'running' && elapsedMs >= CLOCK_HIDE_AT_MS;
    const canStop = clockPhase === 'running' && elapsedMs >= CLOCK_ARMING_GUARD_MS;

    const handleClockTap = () => {
      if (revealed) return;
      if (clockPhase === 'ready') {
        sound.playTick();
        startRef.current = performance.now();
        setClockPhase('running');
        const tick = () => {
          const now = performance.now() - startRef.current;
          setElapsedMs(now);
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
        return;
      }
      if (clockPhase === 'running') {
        // Review Focus #5: enforce 250ms arming guard against double-tap
        const actualMs = performance.now() - startRef.current;
        if (actualMs < CLOCK_ARMING_GUARD_MS) return;
        cancelAnimationFrame(rafRef.current);
        setElapsedMs(actualMs);
        setClockPhase('stopped');
        sound.playTick();
        onSubmit(actualMs / 1000);
      }
    };

    const isLock = revealed && (result?.accuracy ?? 0) >= 96;

    return (
      <div className="flex flex-col gap-3 w-full">
        <div
          className={`w-full aspect-square max-h-[58dvh] mx-auto rounded-2xl bg-[#FFFFFF] border-[2px] ${borderClass} shadow-[0_4px_0_#11141B] flex flex-col items-center justify-center p-6 text-center select-none`}
        >
          <div className="text-[13px] font-bold text-[#5B6270] mb-2">
            Target time
          </div>
          <div className="font-mono-num text-[34px] font-bold text-[#0057FF] leading-none mb-6">
            {c.targetSec.toFixed(2)}s
          </div>

          <div
            className={`w-full max-w-[290px] py-6 px-4 rounded-2xl border-[2px] border-[#11141B] transition-colors ${
              isHidden
                ? 'bg-[#11141B] text-[#F5F7F0]'
                : revealed
                ? isLock
                  ? 'bg-[#00A86B]/15 text-[#00A86B]'
                  : 'bg-[#FF3B1F]/10 text-[#11141B]'
                : 'bg-[#F5F7F0] text-[#11141B]'
            }`}
          >
            {isHidden ? (
              <div className="flex flex-col items-center gap-1.5">
                <span className="inline-block w-3 h-3 rounded-full bg-[#FF3B1F] animate-pulse" />
                <span className="font-mono-num text-[28px] font-bold tracking-wider">
                  ?.??s
                </span>
                <span className="text-[12px] text-[#F5F7F0]/70 font-medium">
                  Clock hidden — count in your head
                </span>
              </div>
            ) : (
              <div className="font-mono-num text-[52px] font-bold leading-none">
                {(elapsedMs / 1000).toFixed(2)}s
              </div>
            )}
          </div>
        </div>

        {!revealed && (
          <button
            type="button"
            disabled={clockPhase === 'running' && !canStop}
            onPointerDown={(e) => {
              e.preventDefault();
              handleClockTap();
            }}
            className={`w-full h-14 rounded-2xl font-extrabold text-[18px] btn-hardware cursor-pointer ${
              clockPhase === 'running'
                ? 'bg-[#FF3B1F] text-[#FFFFFF]'
                : 'bg-[#11141B] text-[#F5F7F0]'
            }`}
          >
            {clockPhase === 'ready' ? 'Start clock' : 'STOP NOW'}
          </button>
        )}
      </div>
    );
  }

  // #24 Dot Swarm
  const c = config as DotCountConfig;
  return (
    <div className="flex flex-col gap-3 w-full">
      <StageCanvas disabled accentBorder={accentBorder}>
        {(flashing || revealed) &&
          c.dots.map((pt, idx) => (
            <circle
              key={idx}
              cx={pt.x}
              cy={pt.y}
              r={c.dotRadius}
              fill={revealed ? '#0057FF' : '#11141B'}
            />
          ))}

        {flashing && (
          <g>
            <rect x="330" y="32" width="340" height="52" rx="26" fill="#11141B" />
            <text x="500" y="66" textAnchor="middle" fill="#F5F7F0" fontSize="25" fontWeight="700">
              Count fast...
            </text>
          </g>
        )}

        {!flashing && !revealed && (
          <g>
            <text
              x="500"
              y="475"
              textAnchor="middle"
              fill="#5B6270"
              fontSize="30"
              fontWeight="700"
            >
              Your estimate
            </text>
            <text
              x="500"
              y="585"
              textAnchor="middle"
              fill="#FF3B1F"
              fontSize="128"
              fontWeight="800"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {dotGuess}
            </text>
          </g>
        )}

        {revealed && (
          <g>
            <rect x="290" y="32" width="420" height="60" rx="30" fill="#11141B" />
            <text x="500" y="71" textAnchor="middle" fill="#F5F7F0" fontSize="28" fontWeight="700">
              Actual: {c.actualCount} dots
            </text>
          </g>
        )}
      </StageCanvas>

      {!revealed && (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-3 bg-[#FFFFFF] border-[1.5px] border-[#11141B] rounded-2xl px-3.5 py-2.5">
            <span className="font-mono-num text-[13px] font-bold text-[#5B6270] w-7">
              {c.minGuess}
            </span>
            <input
              type="range"
              disabled={flashing}
              aria-label="Dot count estimate"
              className="flex-1 squint-slider"
              min={c.minGuess}
              max={c.maxGuess}
              step={1}
              value={dotGuess}
              onChange={(e) => setDotGuess(Number(e.target.value))}
            />
            <span className="font-mono-num text-[13px] font-bold text-[#5B6270] w-7 text-right">
              {c.maxGuess}
            </span>
          </div>
          <button
            type="button"
            disabled={flashing}
            onClick={() => {
              sound.playTick();
              onSubmit(dotGuess);
            }}
            className="w-full h-13 rounded-2xl bg-[#11141B] text-[#F5F7F0] font-bold text-[16px] btn-hardware cursor-pointer"
          >
            {flashing ? 'Watching swarm...' : `Lock ${dotGuess} dots`}
          </button>
        </div>
      )}
    </div>
  );
}
