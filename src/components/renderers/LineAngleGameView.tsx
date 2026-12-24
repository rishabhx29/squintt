import { useEffect, useState } from 'react';
import {
  AngleConfig,
  BisectConfig,
  LevelConfig,
  ParallelConfig,
  RatioConfig,
  SameLengthConfig,
  SliceConfig,
  SliceInput,
} from '../../games/lineAngleGames';
import { GameId, RoundResult } from '../../games/types';
import { Point, clamp, clipPolygonByLine, dist, lerpPoint, polygonArea } from '../../lib/geometry';
import { sound } from '../../lib/sound';
import { StageCanvas, StagePointerInfo } from '../StageCanvas';

interface LineAngleGameViewProps {
  gameId: GameId;
  config: unknown;
  revealed: boolean;
  result: RoundResult | null;
  onSubmit: (input: unknown) => void;
  accentBorder: 'default' | 'lock' | 'miss';
}

function ptsStr(pts: Point[]): string {
  return pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

function polar(origin: Point, deg: number, r: number): Point {
  const rad = (deg * Math.PI) / 180;
  return { x: origin.x + Math.cos(rad) * r, y: origin.y + Math.sin(rad) * r };
}

export function LineAngleGameView({
  gameId,
  config,
  revealed,
  result,
  onSubmit,
  accentBorder,
}: LineAngleGameViewProps) {
  const [sliceLine, setSliceLine] = useState<SliceInput | null>(null);
  const [numVal, setNumVal] = useState<number>(0);

  useEffect(() => {
    setSliceLine(null);
    switch (gameId) {
      case 'angle':
        setNumVal((config as AngleConfig).initialUserDeg);
        break;
      case 'bisect':
        setNumVal((config as BisectConfig).initialOffsetDeg);
        break;
      case 'level':
        setNumVal((config as LevelConfig).initialDeg);
        break;
      case 'ratio':
        setNumVal((config as RatioConfig).initialPct);
        break;
      case 'parallel':
        setNumVal((config as ParallelConfig).initialUserDeg);
        break;
      case 'same-length':
        setNumVal((config as SameLengthConfig).initialLength);
        break;
      default:
        setNumVal(0);
    }
  }, [gameId, config]);

  const isLock = revealed && (result?.accuracy ?? 0) >= 96;
  const guessColor = isLock ? '#00A86B' : '#FF3B1F';

  const updateFromPointer = (pt: Point, isStart: boolean) => {
    if (revealed) return;

    if (gameId === 'slice') {
      setSliceLine((prev) => (isStart || !prev ? { a: pt, b: pt } : { a: prev.a, b: pt }));
      return;
    }

    if (gameId === 'angle') {
      const c = config as AngleConfig;
      const rawDeg = (Math.atan2(pt.y - c.vertex.y, pt.x - c.vertex.x) * 180) / Math.PI;
      let diff = ((rawDeg - c.baseAngleDeg) % 360 + 360) % 360;
      if (diff > 180) diff = 360 - diff;
      setNumVal(clamp(diff, 5, 175));
      return;
    }

    if (gameId === 'bisect') {
      const c = config as BisectConfig;
      const rawDeg = (Math.atan2(pt.y - c.vertex.y, pt.x - c.vertex.x) * 180) / Math.PI;
      let diff = ((rawDeg - c.ray1Deg) % 360 + 360) % 360;
      if (diff > 180 && c.spreadDeg <= 180) {
        diff = diff > 270 ? 2 : c.spreadDeg - 2;
      }
      setNumVal(clamp(diff, 3, c.spreadDeg - 3));
      return;
    }

    if (gameId === 'level') {
      const dx = pt.x - 500;
      const dy = pt.y - 500;
      let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (deg > 90) deg -= 180;
      if (deg < -90) deg += 180;
      setNumVal(clamp(deg, -65, 65));
      return;
    }

    if (gameId === 'ratio') {
      const c = config as RatioConfig;
      const dx = c.b.x - c.a.x;
      const dy = c.b.y - c.a.y;
      const lenSq = dx * dx + dy * dy || 1;
      const t = clamp(((pt.x - c.a.x) * dx + (pt.y - c.a.y) * dy) / lenSq, 0, 1);
      setNumVal(t * 100);
      return;
    }

    if (gameId === 'parallel') {
      const c = config as ParallelConfig;
      const dx = pt.x - c.userCenter.x;
      const dy = pt.y - c.userCenter.y;
      let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (deg > 90) deg -= 180;
      if (deg < -90) deg += 180;
      setNumVal(deg);
      return;
    }

    if (gameId === 'same-length') {
      const c = config as SameLengthConfig;
      const ux = Math.cos(c.userAngleRad);
      const uy = Math.sin(c.userAngleRad);
      const proj = (pt.x - c.userAnchor.x) * ux + (pt.y - c.userAnchor.y) * uy;
      setNumVal(clamp(proj, 60, 520));
    }
  };

  const handleDown = (info: StagePointerInfo) => updateFromPointer(info.point, true);
  const handleMove = (info: StagePointerInfo) => updateFromPointer(info.point, false);

  const canLock = gameId === 'slice' ? Boolean(sliceLine && dist(sliceLine.a, sliceLine.b) >= 25) : true;

  const renderStage = () => {
    switch (gameId) {
      case 'slice': {
        const c = config as SliceConfig;
        let clipped: [Point[], Point[]] | null = null;
        if (revealed && sliceLine && dist(sliceLine.a, sliceLine.b) >= 25) {
          clipped = clipPolygonByLine(c.polygon, sliceLine.a, sliceLine.b);
        }
        const smallerFirst =
          clipped && polygonArea(clipped[0]) <= polygonArea(clipped[1]);

        return (
          <g>
            {!clipped ? (
              <polygon
                points={ptsStr(c.polygon)}
                fill="#E6E9DF"
                stroke="#11141B"
                strokeWidth="6"
                strokeLinejoin="round"
              />
            ) : (
              <>
                <polygon
                  points={ptsStr(smallerFirst ? clipped[0] : clipped[1])}
                  fill={isLock ? 'rgba(0,168,107,0.28)' : 'rgba(0,87,255,0.22)'}
                  stroke="#11141B"
                  strokeWidth="6"
                  strokeLinejoin="round"
                />
                <polygon
                  points={ptsStr(smallerFirst ? clipped[1] : clipped[0])}
                  fill="#E6E9DF"
                  stroke="#11141B"
                  strokeWidth="6"
                  strokeLinejoin="round"
                />
              </>
            )}

            {sliceLine && (
              <g>
                <line
                  x1={sliceLine.a.x}
                  y1={sliceLine.a.y}
                  x2={sliceLine.b.x}
                  y2={sliceLine.b.y}
                  stroke={guessColor}
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={revealed ? undefined : '14 10'}
                />
                <circle cx={sliceLine.a.x} cy={sliceLine.a.y} r="14" fill={guessColor} />
                <circle cx={sliceLine.b.x} cy={sliceLine.b.y} r="14" fill={guessColor} />
              </g>
            )}
          </g>
        );
      }

      case 'angle': {
        const c = config as AngleConfig;
        const R = 330;
        const baseEnd = polar(c.vertex, c.baseAngleDeg, R);
        const userEnd = polar(c.vertex, c.baseAngleDeg + numVal, R);
        const truthEnd = polar(c.vertex, c.baseAngleDeg + c.targetDeg, R);
        const arcR = 110;
        const arcStart = polar(c.vertex, c.baseAngleDeg, arcR);
        const arcEnd = polar(c.vertex, c.baseAngleDeg + numVal, arcR);
        const largeArc = numVal > 180 ? 1 : 0;

        return (
          <g>
            <path
              d={`M ${c.vertex.x} ${c.vertex.y} L ${arcStart.x} ${arcStart.y} A ${arcR} ${arcR} 0 ${largeArc} 1 ${arcEnd.x} ${arcEnd.y} Z`}
              fill={isLock ? 'rgba(0,168,107,0.18)' : 'rgba(255,59,31,0.14)'}
            />
            <line
              x1={c.vertex.x}
              y1={c.vertex.y}
              x2={baseEnd.x}
              y2={baseEnd.y}
              stroke="#11141B"
              strokeWidth="10"
              strokeLinecap="round"
            />
            {revealed && (
              <line
                x1={c.vertex.x}
                y1={c.vertex.y}
                x2={truthEnd.x}
                y2={truthEnd.y}
                stroke="#0057FF"
                strokeWidth="7"
                strokeDasharray="14 10"
                strokeLinecap="round"
              />
            )}
            <line
              x1={c.vertex.x}
              y1={c.vertex.y}
              x2={userEnd.x}
              y2={userEnd.y}
              stroke={guessColor}
              strokeWidth="10"
              strokeLinecap="round"
            />
            <circle cx={c.vertex.x} cy={c.vertex.y} r="16" fill="#11141B" />
            {!revealed && (
              <circle
                cx={userEnd.x}
                cy={userEnd.y}
                r="24"
                fill="#FFFFFF"
                stroke={guessColor}
                strokeWidth="7"
              />
            )}
          </g>
        );
      }

      case 'bisect': {
        const c = config as BisectConfig;
        const R = 330;
        const r1 = polar(c.vertex, c.ray1Deg, R);
        const r2 = polar(c.vertex, c.ray1Deg + c.spreadDeg, R);
        const userEnd = polar(c.vertex, c.ray1Deg + numVal, R);
        const truthEnd = polar(c.vertex, c.ray1Deg + c.truthDeg, R);
        return (
          <g>
            <line x1={c.vertex.x} y1={c.vertex.y} x2={r1.x} y2={r1.y} stroke="#11141B" strokeWidth="10" strokeLinecap="round" />
            <line x1={c.vertex.x} y1={c.vertex.y} x2={r2.x} y2={r2.y} stroke="#11141B" strokeWidth="10" strokeLinecap="round" />
            {revealed && (
              <line
                x1={c.vertex.x}
                y1={c.vertex.y}
                x2={truthEnd.x}
                y2={truthEnd.y}
                stroke="#0057FF"
                strokeWidth="7"
                strokeDasharray="14 10"
                strokeLinecap="round"
              />
            )}
            <line
              x1={c.vertex.x}
              y1={c.vertex.y}
              x2={userEnd.x}
              y2={userEnd.y}
              stroke={guessColor}
              strokeWidth="9"
              strokeLinecap="round"
            />
            <circle cx={c.vertex.x} cy={c.vertex.y} r="16" fill="#11141B" />
            {!revealed && (
              <circle cx={userEnd.x} cy={userEnd.y} r="24" fill="#FFFFFF" stroke={guessColor} strokeWidth="7" />
            )}
          </g>
        );
      }

      case 'level': {
        const c = config as LevelConfig;
        const half = c.barLength / 2;
        const p1 = polar({ x: 500, y: 500 }, numVal + 180, half);
        const p2 = polar({ x: 500, y: 500 }, numVal, half);
        return (
          <g>
            {revealed && (
              <line
                x1={500 - half - 50}
                y1={500}
                x2={500 + half + 50}
                y2={500}
                stroke="#0057FF"
                strokeWidth="4.5"
                strokeDasharray="14 10"
              />
            )}
            <line
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke="#11141B"
              strokeWidth="24"
              strokeLinecap="round"
            />
            <line
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={guessColor}
              strokeWidth="8"
              strokeLinecap="round"
            />
            <circle cx="500" cy="500" r="14" fill="#F5F7F0" stroke="#11141B" strokeWidth="5" />
            {!revealed && (
              <>
                <circle cx={p1.x} cy={p1.y} r="22" fill="#FFFFFF" stroke={guessColor} strokeWidth="6" />
                <circle cx={p2.x} cy={p2.y} r="22" fill="#FFFFFF" stroke={guessColor} strokeWidth="6" />
              </>
            )}
          </g>
        );
      }

      case 'ratio': {
        const c = config as RatioConfig;
        const userPt = lerpPoint(c.a, c.b, numVal / 100);
        const truthPt = lerpPoint(c.a, c.b, c.targetPct / 100);
        return (
          <g>
            <line
              x1={c.a.x}
              y1={c.a.y}
              x2={c.b.x}
              y2={c.b.y}
              stroke="#11141B"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <line
              x1={c.a.x}
              y1={c.a.y}
              x2={userPt.x}
              y2={userPt.y}
              stroke={guessColor}
              strokeWidth="12"
              strokeLinecap="round"
            />
            <circle cx={c.a.x} cy={c.a.y} r="14" fill="#11141B" />
            <circle cx={c.b.x} cy={c.b.y} r="14" fill="#11141B" />
            <text x={c.a.x} y={c.a.y - 34} textAnchor="middle" fontSize="26" fontWeight="700" fill="#5B6270">
              0%
            </text>
            <text x={c.b.x} y={c.b.y - 34} textAnchor="middle" fontSize="26" fontWeight="700" fill="#5B6270">
              100%
            </text>
            {revealed && (
              <g>
                <line
                  x1={truthPt.x}
                  y1={truthPt.y - 52}
                  x2={truthPt.x}
                  y2={truthPt.y + 52}
                  stroke="#0057FF"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
                <text
                  x={truthPt.x}
                  y={truthPt.y + 84}
                  textAnchor="middle"
                  fontSize="26"
                  fontWeight="700"
                  fill="#0057FF"
                >
                  {c.targetPct}%
                </text>
              </g>
            )}
            <circle cx={userPt.x} cy={userPt.y} r="24" fill="#FFFFFF" stroke={guessColor} strokeWidth="7" />
          </g>
        );
      }

      case 'parallel': {
        const c = config as ParallelConfig;
        const half = c.length / 2;
        const r1 = polar(c.refCenter, c.refAngleDeg + 180, half);
        const r2 = polar(c.refCenter, c.refAngleDeg, half);
        const u1 = polar(c.userCenter, numVal + 180, half);
        const u2 = polar(c.userCenter, numVal, half);
        const t1 = polar(c.userCenter, c.refAngleDeg + 180, half);
        const t2 = polar(c.userCenter, c.refAngleDeg, half);
        return (
          <g>
            <line x1={r1.x} y1={r1.y} x2={r2.x} y2={r2.y} stroke="#11141B" strokeWidth="12" strokeLinecap="round" />
            {revealed && (
              <line
                x1={t1.x}
                y1={t1.y}
                x2={t2.x}
                y2={t2.y}
                stroke="#0057FF"
                strokeWidth="7"
                strokeDasharray="14 10"
                strokeLinecap="round"
              />
            )}
            <line x1={u1.x} y1={u1.y} x2={u2.x} y2={u2.y} stroke={guessColor} strokeWidth="12" strokeLinecap="round" />
            <circle cx={c.userCenter.x} cy={c.userCenter.y} r="10" fill="#11141B" />
            {!revealed && (
              <>
                <circle cx={u1.x} cy={u1.y} r="22" fill="#FFFFFF" stroke={guessColor} strokeWidth="6" />
                <circle cx={u2.x} cy={u2.y} r="22" fill="#FFFFFF" stroke={guessColor} strokeWidth="6" />
              </>
            )}
          </g>
        );
      }

      case 'same-length': {
        const c = config as SameLengthConfig;
        const ux = Math.cos(c.userAngleRad);
        const uy = Math.sin(c.userAngleRad);
        const userEnd = { x: c.userAnchor.x + ux * numVal, y: c.userAnchor.y + uy * numVal };
        const truthEnd = { x: c.userAnchor.x + ux * c.refLength, y: c.userAnchor.y + uy * c.refLength };
        return (
          <g>
            {/* Reference line */}
            <line x1={c.refA.x} y1={c.refA.y} x2={c.refB.x} y2={c.refB.y} stroke="#11141B" strokeWidth="12" strokeLinecap="round" />
            <circle cx={c.refA.x} cy={c.refA.y} r="11" fill="#11141B" />
            <circle cx={c.refB.x} cy={c.refB.y} r="11" fill="#11141B" />

            {/* Truth overlay */}
            {revealed && (
              <g>
                <line
                  x1={c.userAnchor.x}
                  y1={c.userAnchor.y}
                  x2={truthEnd.x}
                  y2={truthEnd.y}
                  stroke="#0057FF"
                  strokeWidth="8"
                  strokeDasharray="12 10"
                  strokeLinecap="round"
                />
                <circle cx={truthEnd.x} cy={truthEnd.y} r="14" fill="#0057FF" />
              </g>
            )}

            {/* User line */}
            <line
              x1={c.userAnchor.x}
              y1={c.userAnchor.y}
              x2={userEnd.x}
              y2={userEnd.y}
              stroke={guessColor}
              strokeWidth="12"
              strokeLinecap="round"
            />
            <circle cx={c.userAnchor.x} cy={c.userAnchor.y} r="13" fill="#11141B" />
            {!revealed && (
              <circle cx={userEnd.x} cy={userEnd.y} r="24" fill="#FFFFFF" stroke={guessColor} strokeWidth="7" />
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
        disabled={revealed}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        accentBorder={accentBorder}
      >
        {renderStage()}
      </StageCanvas>

      {!revealed && (
        <button
          type="button"
          disabled={!canLock}
          onClick={() => {
            sound.playTick();
            onSubmit(gameId === 'slice' ? sliceLine : numVal);
          }}
          className="w-full h-13 rounded-2xl bg-[#11141B] text-[#F5F7F0] font-bold text-[16px] btn-hardware cursor-pointer"
        >
          {gameId === 'slice'
            ? canLock
              ? 'Lock cut'
              : 'Drag a line across the shape'
            : 'Lock answer'}
        </button>
      )}
    </div>
  );
}
