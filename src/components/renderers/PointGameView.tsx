import { useEffect, useState } from 'react';
import {
  BullseyeConfig,
  ConvergeConfig,
  EquidistantConfig,
  GhostDotConfig,
  MidpointConfig,
  MirrorConfig,
  ParallelogramConfig,
} from '../../games/pointGames';
import { GameId, RoundResult } from '../../games/types';
import { Point } from '../../lib/geometry';
import { sound } from '../../lib/sound';
import { StageCanvas, StagePointerInfo } from '../StageCanvas';

interface PointGameViewProps {
  gameId: GameId;
  config: unknown;
  revealed: boolean;
  result: RoundResult | null;
  onSubmit: (guess: Point) => void;
  accentBorder: 'default' | 'lock' | 'miss';
}

function pointsToSvg(pts: Point[]): string {
  return pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

export function PointGameView({
  gameId,
  config,
  revealed,
  result,
  onSubmit,
  accentBorder,
}: PointGameViewProps) {
  const [guess, setGuess] = useState<Point | null>(null);
  const [memorizing, setMemorizing] = useState(gameId === 'ghost-dot');

  useEffect(() => {
    setGuess(null);
    if (gameId === 'ghost-dot') {
      const cfg = config as GhostDotConfig;
      setMemorizing(true);
      const t = window.setTimeout(() => setMemorizing(false), cfg.flashMs);
      return () => window.clearTimeout(t);
    }
    setMemorizing(false);
  }, [gameId, config]);

  const handlePointer = (info: StagePointerInfo) => {
    if (revealed || memorizing) return;
    setGuess(info.point);
  };

  const getTruth = (): Point => {
    return (config as { truth: Point }).truth;
  };

  const truth = getTruth();
  const isLock = revealed && (result?.accuracy ?? 0) >= 96;
  const guessColor = isLock ? '#00A86B' : '#FF3B1F';

  const renderBaseGeometry = () => {
    switch (gameId) {
      case 'bullseye': {
        const c = config as BullseyeConfig;
        return (
          <polygon
            points={pointsToSvg(c.polygon)}
            fill="#E6E9DF"
            stroke="#11141B"
            strokeWidth="6"
            strokeLinejoin="round"
          />
        );
      }
      case 'midpoint': {
        const c = config as MidpointConfig;
        return (
          <g>
            {revealed && (
              <line
                x1={c.a.x}
                y1={c.a.y}
                x2={c.b.x}
                y2={c.b.y}
                stroke="#0057FF"
                strokeWidth="3.5"
                strokeDasharray="10 10"
              />
            )}
            <circle cx={c.a.x} cy={c.a.y} r="18" fill="#11141B" />
            <circle cx={c.b.x} cy={c.b.y} r="18" fill="#11141B" />
            <circle cx={c.a.x} cy={c.a.y} r="6" fill="#F5F7F0" />
            <circle cx={c.b.x} cy={c.b.y} r="6" fill="#F5F7F0" />
          </g>
        );
      }
      case 'mirror': {
        const c = config as MirrorConfig;
        return (
          <g>
            <line
              x1={c.axisA.x}
              y1={c.axisA.y}
              x2={c.axisB.x}
              y2={c.axisB.y}
              stroke="#11141B"
              strokeWidth="5"
              strokeDasharray="16 12"
            />
            {revealed && (
              <line
                x1={c.source.x}
                y1={c.source.y}
                x2={c.truth.x}
                y2={c.truth.y}
                stroke="#0057FF"
                strokeWidth="3"
                strokeDasharray="8 8"
                opacity="0.7"
              />
            )}
            <circle cx={c.source.x} cy={c.source.y} r="18" fill="#11141B" />
            <circle cx={c.source.x} cy={c.source.y} r="6" fill="#F5F7F0" />
          </g>
        );
      }
      case 'equidistant': {
        const c = config as EquidistantConfig;
        return (
          <g>
            {revealed && (
              <circle
                cx={c.truth.x}
                cy={c.truth.y}
                r={c.radius}
                fill="none"
                stroke="#0057FF"
                strokeWidth="3.5"
                strokeDasharray="12 10"
              />
            )}
            {c.points.map((pt, i) => (
              <g key={i}>
                <circle cx={pt.x} cy={pt.y} r="18" fill="#11141B" />
                <circle cx={pt.x} cy={pt.y} r="6" fill="#F5F7F0" />
              </g>
            ))}
          </g>
        );
      }
      case 'converge': {
        const c = config as ConvergeConfig;
        return (
          <g>
            {revealed && (
              <g stroke="#0057FF" strokeWidth="3.5" strokeDasharray="10 10" opacity="0.75">
                <line x1={c.seg1[1].x} y1={c.seg1[1].y} x2={c.truth.x} y2={c.truth.y} />
                <line x1={c.seg2[1].x} y1={c.seg2[1].y} x2={c.truth.x} y2={c.truth.y} />
              </g>
            )}
            <line
              x1={c.seg1[0].x}
              y1={c.seg1[0].y}
              x2={c.seg1[1].x}
              y2={c.seg1[1].y}
              stroke="#11141B"
              strokeWidth="10"
              strokeLinecap="round"
            />
            <line
              x1={c.seg2[0].x}
              y1={c.seg2[0].y}
              x2={c.seg2[1].x}
              y2={c.seg2[1].y}
              stroke="#11141B"
              strokeWidth="10"
              strokeLinecap="round"
            />
          </g>
        );
      }
      case 'parallelogram': {
        const c = config as ParallelogramConfig;
        return (
          <g>
            <polyline
              points={pointsToSvg([c.a, c.b, c.c])}
              fill="none"
              stroke="#11141B"
              strokeWidth="7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {revealed && (
              <polyline
                points={pointsToSvg([c.a, c.truth, c.c])}
                fill="none"
                stroke="#0057FF"
                strokeWidth="4.5"
                strokeDasharray="12 10"
                strokeLinejoin="round"
              />
            )}
            {[c.a, c.b, c.c].map((pt, idx) => (
              <g key={idx}>
                <circle cx={pt.x} cy={pt.y} r="16" fill="#11141B" />
                <circle cx={pt.x} cy={pt.y} r="5.5" fill="#F5F7F0" />
              </g>
            ))}
          </g>
        );
      }
      case 'ghost-dot': {
        const c = config as GhostDotConfig;
        return (
          <g>
            {memorizing && (
              <g>
                <circle
                  cx={c.truth.x}
                  cy={c.truth.y}
                  r="42"
                  fill="none"
                  stroke="#FF3B1F"
                  strokeWidth="4"
                  opacity="0.35"
                />
                <circle cx={c.truth.x} cy={c.truth.y} r="18" fill="#11141B" />
                <circle cx={c.truth.x} cy={c.truth.y} r="6" fill="#FF3B1F" />
              </g>
            )}
          </g>
        );
      }
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col gap-3 w-full">
      <StageCanvas
        disabled={revealed || memorizing}
        enableTouchLoupe={!revealed && !memorizing}
        onPointerDown={handlePointer}
        onPointerMove={handlePointer}
        accentBorder={accentBorder}
        loupeOverlay={renderBaseGeometry()}
      >
        {renderBaseGeometry()}

        {/* Memorizing status pill on stage */}
        {memorizing && (
          <g>
            <rect x="330" y="34" width="340" height="54" rx="27" fill="#11141B" />
            <text
              x="500"
              y="69"
              textAnchor="middle"
              fill="#F5F7F0"
              fontSize="26"
              fontWeight="700"
            >
              Memorize the spot...
            </text>
          </g>
        )}

        {/* Reveal delta line + Blueprint Cobalt truth crosshair */}
        {revealed && (
          <g>
            {guess && (
              <line
                x1={guess.x}
                y1={guess.y}
                x2={truth.x}
                y2={truth.y}
                stroke={isLock ? '#00A86B' : '#11141B'}
                strokeWidth="3.5"
                strokeDasharray="8 6"
              />
            )}
            <circle
              cx={truth.x}
              cy={truth.y}
              r="24"
              fill="none"
              stroke={isLock ? '#00A86B' : '#0057FF'}
              strokeWidth="5"
            />
            <line
              x1={truth.x - 34}
              y1={truth.y}
              x2={truth.x + 34}
              y2={truth.y}
              stroke={isLock ? '#00A86B' : '#0057FF'}
              strokeWidth="4"
            />
            <line
              x1={truth.x}
              y1={truth.y - 34}
              x2={truth.x}
              y2={truth.y + 34}
              stroke={isLock ? '#00A86B' : '#0057FF'}
              strokeWidth="4"
            />
            <circle cx={truth.x} cy={truth.y} r="7" fill={isLock ? '#00A86B' : '#0057FF'} />
          </g>
        )}

        {/* Player's Laser Sight reticle */}
        {guess && (
          <g pointerEvents="none">
            <circle
              cx={guess.x}
              cy={guess.y}
              r="22"
              fill="none"
              stroke={guessColor}
              strokeWidth="5"
            />
            <line
              x1={guess.x - 32}
              y1={guess.y}
              x2={guess.x + 32}
              y2={guess.y}
              stroke={guessColor}
              strokeWidth="4"
            />
            <line
              x1={guess.x}
              y1={guess.y - 32}
              x2={guess.x}
              y2={guess.y + 32}
              stroke={guessColor}
              strokeWidth="4"
            />
            <circle cx={guess.x} cy={guess.y} r="6.5" fill={guessColor} />
          </g>
        )}
      </StageCanvas>

      {!revealed && (
        <button
          type="button"
          disabled={!guess || memorizing}
          onClick={() => {
            if (!guess) return;
            sound.playTick();
            onSubmit(guess);
          }}
          className="w-full h-13 rounded-2xl bg-[#11141B] text-[#F5F7F0] font-bold text-[16px] btn-hardware cursor-pointer"
        >
          {memorizing ? 'Watch closely...' : guess ? 'Lock guess' : 'Tap stage to place mark'}
        </button>
      )}
    </div>
  );
}
