import { useEffect, useState } from 'react';
import {
  AreaTwinConfig,
  CircleConfig,
  PerfectSquareConfig,
  StraightLineConfig,
  TwinShapeKind,
} from '../../games/shapeDrawGames';
import { GameId, RoundResult } from '../../games/types';
import { Point, clamp, dist } from '../../lib/geometry';
import { sound } from '../../lib/sound';
import { StageCanvas, StagePointerInfo } from '../StageCanvas';

interface ShapeDrawGameViewProps {
  gameId: GameId;
  config: unknown;
  revealed: boolean;
  result: RoundResult | null;
  onSubmit: (input: unknown) => void;
  accentBorder: 'default' | 'lock' | 'miss';
}

function renderTwinShape(
  kind: TwinShapeKind,
  cx: number,
  cy: number,
  size: number,
  props: { fill: string; stroke: string; strokeWidth: number; strokeDasharray?: string }
) {
  if (kind === 'square') {
    return (
      <rect
        x={cx - size / 2}
        y={cy - size / 2}
        width={size}
        height={size}
        rx="4"
        {...props}
      />
    );
  }
  if (kind === 'circle') {
    return <circle cx={cx} cy={cy} r={size} {...props} />;
  }
  if (kind === 'triangle') {
    const h = (Math.sqrt(3) / 2) * size;
    const pts = [
      `${cx},${cy - (h * 2) / 3}`,
      `${cx + size / 2},${cy + h / 3}`,
      `${cx - size / 2},${cy + h / 3}`,
    ].join(' ');
    return <polygon points={pts} strokeLinejoin="round" {...props} />;
  }
  // hexagon
  const pts = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
    return `${cx + Math.cos(a) * size},${cy + Math.sin(a) * size}`;
  }).join(' ');
  return <polygon points={pts} strokeLinejoin="round" {...props} />;
}

export function ShapeDrawGameView({
  gameId,
  config,
  revealed,
  result,
  onSubmit,
  accentBorder,
}: ShapeDrawGameViewProps) {
  const [stroke, setStroke] = useState<Point[]>([]);
  const [drawing, setDrawing] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [sizeVal, setSizeVal] = useState<number>(200);

  useEffect(() => {
    setStroke([]);
    setDrawing(false);
    setHint(null);
    if (gameId === 'area-twin') {
      setSizeVal((config as AreaTwinConfig).initialUserSize);
    } else if (gameId === 'perfect-square') {
      setSizeVal((config as PerfectSquareConfig).initialWidth);
    }
  }, [gameId, config]);

  const isLock = revealed && (result?.accuracy ?? 0) >= 96;
  const guessColor = isLock ? '#00A86B' : '#FF3B1F';

  const handleDown = (info: StagePointerInfo) => {
    if (revealed) return;
    if (gameId === 'circle' || gameId === 'straight-line') {
      setHint(null);
      setDrawing(true);
      setStroke([info.point]);
    } else if (gameId === 'perfect-square') {
      const halfW = Math.abs(info.point.x - 500);
      setSizeVal(clamp(halfW * 2, 100, 860));
    }
  };

  const handleMove = (info: StagePointerInfo) => {
    if (revealed) return;
    if (gameId === 'circle' || gameId === 'straight-line') {
      if (!drawing) return;
      setStroke((prev) => {
        const last = prev[prev.length - 1];
        if (last && dist(last, info.point) < 6) return prev;
        return [...prev, info.point];
      });
    } else if (gameId === 'perfect-square') {
      const halfW = Math.abs(info.point.x - 500);
      setSizeVal(clamp(halfW * 2, 100, 860));
    }
  };

  const handleUp = () => {
    if (revealed) return;
    if (gameId === 'circle' || gameId === 'straight-line') {
      if (!drawing) return;
      setDrawing(false);
      const minPts = gameId === 'circle' ? 12 : 6;
      if (stroke.length < minPts) {
        setHint(gameId === 'circle' ? 'Draw a full loop around the dot' : 'Drag smoothly from dot to dot');
        setStroke([]);
        return;
      }
      sound.playTick();
      onSubmit(stroke);
    }
  };

  const strokePath =
    stroke.length > 1
      ? `M ${stroke.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' L ')}`
      : '';

  return (
    <div className="flex flex-col gap-3 w-full">
      <StageCanvas
        disabled={revealed}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        accentBorder={accentBorder}
      >
        {gameId === 'circle' && (() => {
          const c = config as CircleConfig;
          const meanR = Number(result?.extra?.meanRadius ?? 0);
          return (
            <g>
              {revealed && meanR > 30 && (
                <circle
                  cx={c.center.x}
                  cy={c.center.y}
                  r={meanR}
                  fill="none"
                  stroke="#0057FF"
                  strokeWidth="5"
                  strokeDasharray="14 10"
                />
              )}
              <circle cx={c.center.x} cy={c.center.y} r="14" fill="#11141B" />
              <circle cx={c.center.x} cy={c.center.y} r="5" fill="#F5F7F0" />
              {strokePath && (
                <path
                  d={strokePath}
                  fill="none"
                  stroke={guessColor}
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
            </g>
          );
        })()}

        {gameId === 'straight-line' && (() => {
          const c = config as StraightLineConfig;
          return (
            <g>
              {revealed && (
                <line
                  x1={c.a.x}
                  y1={c.a.y}
                  x2={c.b.x}
                  y2={c.b.y}
                  stroke="#0057FF"
                  strokeWidth="5"
                  strokeDasharray="14 10"
                />
              )}
              {strokePath && (
                <path
                  d={strokePath}
                  fill="none"
                  stroke={guessColor}
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
              <circle cx={c.a.x} cy={c.a.y} r="20" fill="#11141B" />
              <circle cx={c.b.x} cy={c.b.y} r="20" fill="#11141B" />
              <circle cx={c.a.x} cy={c.a.y} r="7" fill="#F5F7F0" />
              <circle cx={c.b.x} cy={c.b.y} r="7" fill="#F5F7F0" />
            </g>
          );
        })()}

        {gameId === 'area-twin' && (() => {
          const c = config as AreaTwinConfig;
          return (
            <g>
              <line x1="500" y1="90" x2="500" y2="910" stroke="#11141B" strokeOpacity="0.12" strokeWidth="3" strokeDasharray="10 10" />
              {/* Reference Left Shape */}
              {renderTwinShape(c.refKind, 260, 500, c.refSize, {
                fill: '#11141B',
                stroke: '#11141B',
                strokeWidth: 4,
              })}
              {/* User Right Shape */}
              {renderTwinShape(c.userKind, 740, 500, sizeVal, {
                fill: isLock ? 'rgba(0,168,107,0.22)' : 'rgba(255,59,31,0.18)',
                stroke: guessColor,
                strokeWidth: 7,
              })}
              {/* Truth Right Shape Overlay */}
              {revealed &&
                renderTwinShape(c.userKind, 740, 500, c.truthSize, {
                  fill: 'none',
                  stroke: '#0057FF',
                  strokeWidth: 6,
                  strokeDasharray: '12 10',
                })}
            </g>
          );
        })()}

        {gameId === 'perfect-square' && (() => {
          const c = config as PerfectSquareConfig;
          const x = 500 - sizeVal / 2;
          const y = 500 - c.fixedHeight / 2;
          const tx = 500 - c.truthWidth / 2;
          return (
            <g>
              <rect
                x={x}
                y={y}
                width={sizeVal}
                height={c.fixedHeight}
                fill={isLock ? 'rgba(0,168,107,0.16)' : '#E6E9DF'}
                stroke="#11141B"
                strokeWidth="7"
              />
              {revealed && (
                <rect
                  x={tx}
                  y={y}
                  width={c.truthWidth}
                  height={c.fixedHeight}
                  fill="none"
                  stroke="#0057FF"
                  strokeWidth="6"
                  strokeDasharray="14 10"
                />
              )}
              {!revealed && (
                <>
                  <line
                    x1={x + sizeVal}
                    y1={y}
                    x2={x + sizeVal}
                    y2={y + c.fixedHeight}
                    stroke={guessColor}
                    strokeWidth="10"
                  />
                  <circle
                    cx={x + sizeVal}
                    cy={500}
                    r="24"
                    fill="#FFFFFF"
                    stroke={guessColor}
                    strokeWidth="7"
                  />
                  <line
                    x1={x}
                    y1={y}
                    x2={x}
                    y2={y + c.fixedHeight}
                    stroke={guessColor}
                    strokeWidth="10"
                  />
                  <circle
                    cx={x}
                    cy={500}
                    r="24"
                    fill="#FFFFFF"
                    stroke={guessColor}
                    strokeWidth="7"
                  />
                </>
              )}
            </g>
          );
        })()}

        {hint && !revealed && (
          <g>
            <rect x="220" y="880" width="560" height="58" rx="29" fill="#11141B" />
            <text x="500" y="918" textAnchor="middle" fill="#F5F7F0" fontSize="25" fontWeight="700">
              {hint}
            </text>
          </g>
        )}
      </StageCanvas>

      {/* Slider controls for Area Twin & Exact Square */}
      {!revealed && (gameId === 'area-twin' || gameId === 'perfect-square') && (
        <div className="flex flex-col gap-2.5">
          <input
            type="range"
            aria-label={gameId === 'area-twin' ? 'Shape size' : 'Rectangle width'}
            className="w-full squint-slider"
            min={gameId === 'area-twin' ? 60 : 120}
            max={gameId === 'area-twin' ? 350 : 840}
            step={1}
            value={sizeVal}
            onChange={(e) => setSizeVal(Number(e.target.value))}
          />
          <button
            type="button"
            onClick={() => {
              sound.playTick();
              onSubmit(sizeVal);
            }}
            className="w-full h-13 rounded-2xl bg-[#11141B] text-[#F5F7F0] font-bold text-[16px] btn-hardware cursor-pointer"
          >
            Lock shape
          </button>
        </div>
      )}

      {!revealed && (gameId === 'circle' || gameId === 'straight-line') && (
        <div className="h-13 rounded-2xl bg-[#E6E9DF] border-[1.5px] border-[#11141B]/25 flex items-center justify-center text-[14px] font-bold text-[#5B6270]">
          {drawing ? 'Keep going — lift to score' : 'Draw directly on the stage in one stroke'}
        </div>
      )}
    </div>
  );
}
