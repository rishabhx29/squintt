import { useEffect, useRef, useState } from 'react';
import {
  KernConfig,
  MidColorConfig,
  OddTileConfig,
  ShadeConfig,
} from '../../games/colorOpticalGames';
import { GameId, RoundResult } from '../../games/types';
import { OklchColor, oklchToCss } from '../../lib/color';
import { clamp } from '../../lib/geometry';
import { sound } from '../../lib/sound';
import { StageCanvas, StagePointerInfo } from '../StageCanvas';

interface ColorOpticalGameViewProps {
  gameId: GameId;
  config: unknown;
  revealed: boolean;
  result: RoundResult | null;
  onSubmit: (input: unknown) => void;
  accentBorder: 'default' | 'lock' | 'miss';
}

export function ColorOpticalGameView({
  gameId,
  config,
  revealed,
  result,
  onSubmit,
  accentBorder,
}: ColorOpticalGameViewProps) {
  const [memorizing, setMemorizing] = useState(gameId === 'shade');
  const [color, setColor] = useState<OklchColor>({ l: 0.6, c: 0.14, h: 180 });
  const [pickedTile, setPickedTile] = useState<number | null>(null);
  const [kernX, setKernX] = useState<number>(500);
  const startTimeRef = useRef<number>(performance.now());

  useEffect(() => {
    setPickedTile(null);
    startTimeRef.current = performance.now();

    if (gameId === 'shade') {
      const c = config as ShadeConfig;
      setColor(c.initial);
      setMemorizing(true);
      const t = window.setTimeout(() => setMemorizing(false), c.memorizeMs);
      return () => window.clearTimeout(t);
    }
    setMemorizing(false);

    if (gameId === 'mid-color') {
      setColor((config as MidColorConfig).initial);
    } else if (gameId === 'kern') {
      setKernX((config as KernConfig).initialX);
    }
  }, [gameId, config]);

  const isLock = revealed && (result?.accuracy ?? 0) >= 96;
  const borderClass =
    accentBorder === 'lock'
      ? 'border-[#00A86B] ring-2 ring-[#00A86B]/30'
      : accentBorder === 'miss'
      ? 'border-[#FF3B1F] ring-2 ring-[#FF3B1F]/25'
      : 'border-[#11141B]';

  // #20 Odd One Out
  if (gameId === 'odd-tile') {
    const c = config as OddTileConfig;
    const baseHex = oklchToCss(c.baseColor);
    const oddHex = oklchToCss(c.oddColor);
    const total = c.gridSize * c.gridSize;

    return (
      <div className="flex flex-col gap-3 w-full">
        <div
          className={`w-full aspect-square max-h-[58dvh] mx-auto p-3.5 rounded-2xl bg-[#FFFFFF] border-[2px] ${borderClass} shadow-[0_4px_0_#11141B] grid gap-2 select-none`}
          style={{
            gridTemplateColumns: `repeat(${c.gridSize}, minmax(0, 1fr))`,
          }}
        >
          {Array.from({ length: total }, (_, idx) => {
            const isOdd = idx === c.oddIndex;
            const isPicked = idx === pickedTile;
            return (
              <button
                key={idx}
                type="button"
                disabled={revealed}
                aria-label={`Color tile ${idx + 1}`}
                onClick={() => {
                  if (revealed) return;
                  const elapsedMs = performance.now() - startTimeRef.current;
                  setPickedTile(idx);
                  sound.playTick();
                  onSubmit({ pickedIndex: idx, elapsedMs });
                }}
                style={{ backgroundColor: isOdd ? oddHex : baseHex }}
                className={`w-full h-full rounded-xl transition-transform active:scale-95 cursor-pointer relative ${
                  revealed && isOdd
                    ? 'ring-4 ring-[#0057FF] ring-offset-2 z-10'
                    : revealed && isPicked && !isOdd
                    ? 'ring-4 ring-[#FF3B1F] ring-offset-2 z-10'
                    : 'border border-black/10'
                }`}
              />
            );
          })}
        </div>
        {!revealed && (
          <div className="h-13 rounded-2xl bg-[#E6E9DF] border-[1.5px] border-[#11141B]/25 flex items-center justify-center text-[14px] font-bold text-[#5B6270]">
            Tap the single different square
          </div>
        )}
      </div>
    );
  }

  // #22 Even Space (Kern)
  if (gameId === 'kern') {
    const c = config as KernConfig;
    const handleKern = (info: StagePointerInfo) => {
      if (revealed) return;
      setKernX(clamp(info.point.x, c.leftX + 100, c.rightX - 100));
    };
    return (
      <div className="flex flex-col gap-3 w-full">
        <StageCanvas
          disabled={revealed}
          onPointerDown={handleKern}
          onPointerMove={handleKern}
          accentBorder={accentBorder}
        >
          {/* Baseline guide */}
          <line x1="90" y1="615" x2="910" y2="615" stroke="#11141B" strokeOpacity="0.18" strokeWidth="3" />

          {/* Left & Right fixed letters */}
          <text
            x={c.leftX}
            y="605"
            textAnchor="middle"
            fontSize="260"
            fontWeight="800"
            fill="#11141B"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {c.letters[0]}
          </text>
          <text
            x={c.rightX}
            y="605"
            textAnchor="middle"
            fontSize="260"
            fontWeight="800"
            fill="#11141B"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {c.letters[2]}
          </text>

          {/* Truth ghost overlay */}
          {revealed && (
            <g>
              <text
                x={c.truthX}
                y="605"
                textAnchor="middle"
                fontSize="260"
                fontWeight="800"
                fill="none"
                stroke="#0057FF"
                strokeWidth="5"
                strokeDasharray="12 8"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {c.letters[1]}
              </text>
              <line x1={c.truthX} y1="330" x2={c.truthX} y2="680" stroke="#0057FF" strokeWidth="4" strokeDasharray="10 8" />
            </g>
          )}

          {/* Draggable middle letter */}
          <text
            x={kernX}
            y="605"
            textAnchor="middle"
            fontSize="260"
            fontWeight="800"
            fill={isLock ? '#00A86B' : '#FF3B1F'}
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {c.letters[1]}
          </text>

          {!revealed && (
            <g>
              <line x1={kernX - 42} y1="710" x2={kernX + 42} y2="710" stroke="#FF3B1F" strokeWidth="6" strokeLinecap="round" />
              <circle cx={kernX} cy="710" r="14" fill="#FFFFFF" stroke="#FF3B1F" strokeWidth="5" />
            </g>
          )}
        </StageCanvas>

        {!revealed && (
          <button
            type="button"
            onClick={() => {
              sound.playTick();
              onSubmit(kernX);
            }}
            className="w-full h-13 rounded-2xl bg-[#11141B] text-[#F5F7F0] font-bold text-[16px] btn-hardware cursor-pointer"
          >
            Lock spacing
          </button>
        )}
      </div>
    );
  }

  // #19 Shade Memory & #21 50/50 Mix (both share OKLCH sliders)
  const isShade = gameId === 'shade';
  const shadeCfg = isShade ? (config as ShadeConfig) : null;
  const mixCfg = !isShade ? (config as MidColorConfig) : null;
  const guessHex = oklchToCss(color);
  const truthHex = oklchToCss(isShade ? shadeCfg!.target : mixCfg!.truth);

  const hueGradient =
    'linear-gradient(to right, #e64545, #d9822b, #b3b324, #2eb85c, #20b2aa, #3377ff, #8a4fff, #e645a8, #e64545)';
  const lightGradient = `linear-gradient(to right, ${oklchToCss({ ...color, l: 0.2 })}, ${oklchToCss({ ...color, l: 0.55 })}, ${oklchToCss({ ...color, l: 0.9 })})`;
  const chromaGradient = `linear-gradient(to right, ${oklchToCss({ ...color, c: 0.01 })}, ${oklchToCss({ ...color, c: 0.23 })})`;

  return (
    <div className="flex flex-col gap-3 w-full">
      {/* Swatch Stage */}
      <div
        className={`w-full aspect-[4/3] max-h-[42dvh] mx-auto rounded-2xl overflow-hidden border-[2px] ${borderClass} shadow-[0_4px_0_#11141B] flex relative select-none`}
      >
        {isShade ? (
          memorizing ? (
            <div
              className="w-full h-full flex items-end justify-center p-4"
              style={{ backgroundColor: truthHex }}
            >
              <span className="px-4 py-1.5 rounded-full bg-[#11141B] text-[#F5F7F0] text-[13px] font-bold">
                Memorize this shade...
              </span>
            </div>
          ) : revealed ? (
            <>
              <div
                className="w-1/2 h-full flex items-end justify-center p-3 border-r-[2px] border-[#11141B]"
                style={{ backgroundColor: guessHex }}
              >
                <span className="px-2.5 py-1 rounded-lg bg-[#11141B]/85 text-[#F5F7F0] text-[12px] font-bold">
                  Yours
                </span>
              </div>
              <div
                className="w-1/2 h-full flex items-end justify-center p-3"
                style={{ backgroundColor: truthHex }}
              >
                <span className="px-2.5 py-1 rounded-lg bg-[#0057FF] text-[#FFFFFF] text-[12px] font-bold">
                  Exact
                </span>
              </div>
            </>
          ) : (
            <div className="w-full h-full" style={{ backgroundColor: guessHex }} />
          )
        ) : (
          // 50/50 Mix: Left + Editable Center + Right
          <>
            <div
              className="w-1/3 h-full border-r-[1.5px] border-[#11141B]/20"
              style={{ backgroundColor: oklchToCss(mixCfg!.left) }}
            />
            <div className="w-1/3 h-full flex flex-col">
              {revealed ? (
                <>
                  <div
                    className="h-1/2 w-full flex items-center justify-center border-b-[2px] border-[#11141B]"
                    style={{ backgroundColor: guessHex }}
                  >
                    <span className="px-2 py-0.5 rounded bg-[#11141B]/85 text-[#F5F7F0] text-[11px] font-bold">
                      Yours
                    </span>
                  </div>
                  <div
                    className="h-1/2 w-full flex items-center justify-center"
                    style={{ backgroundColor: truthHex }}
                  >
                    <span className="px-2 py-0.5 rounded bg-[#0057FF] text-[#FFFFFF] text-[11px] font-bold">
                      50/50
                    </span>
                  </div>
                </>
              ) : (
                <div
                  className="w-full h-full flex items-center justify-center"
                  style={{ backgroundColor: guessHex }}
                >
                  <span className="px-2 py-0.5 rounded bg-[#11141B]/75 text-[#F5F7F0] text-[11px] font-bold">
                    Mix
                  </span>
                </div>
              )}
            </div>
            <div
              className="w-1/3 h-full border-l-[1.5px] border-[#11141B]/20"
              style={{ backgroundColor: oklchToCss(mixCfg!.right) }}
            />
          </>
        )}
      </div>

      {/* Tactile OKLCH Sliders */}
      {!revealed && (
        <div className="flex flex-col gap-3 bg-[#FFFFFF] border-[1.5px] border-[#11141B] rounded-2xl p-3.5">
          <label className="flex items-center gap-3 text-[13px] font-bold">
            <span className="w-14 text-[#5B6270]">Hue</span>
            <input
              type="range"
              disabled={memorizing}
              className="flex-1 squint-slider"
              style={{ background: hueGradient }}
              min={0}
              max={360}
              step={1}
              value={Math.round(color.h)}
              onChange={(e) => setColor((c) => ({ ...c, h: Number(e.target.value) }))}
            />
          </label>
          <label className="flex items-center gap-3 text-[13px] font-bold">
            <span className="w-14 text-[#5B6270]">Light</span>
            <input
              type="range"
              disabled={memorizing}
              className="flex-1 squint-slider"
              style={{ background: lightGradient }}
              min={20}
              max={90}
              step={1}
              value={Math.round(color.l * 100)}
              onChange={(e) => setColor((c) => ({ ...c, l: Number(e.target.value) / 100 }))}
            />
          </label>
          <label className="flex items-center gap-3 text-[13px] font-bold">
            <span className="w-14 text-[#5B6270]">Vivid</span>
            <input
              type="range"
              disabled={memorizing}
              className="flex-1 squint-slider"
              style={{ background: chromaGradient }}
              min={2}
              max={23}
              step={0.5}
              value={Math.round(color.c * 1000) / 10}
              onChange={(e) => setColor((c) => ({ ...c, c: Number(e.target.value) / 100 }))}
            />
          </label>
        </div>
      )}

      {!revealed && (
        <button
          type="button"
          disabled={memorizing}
          onClick={() => {
            sound.playTick();
            onSubmit(color);
          }}
          className="w-full h-13 rounded-2xl bg-[#11141B] text-[#F5F7F0] font-bold text-[16px] btn-hardware cursor-pointer"
        >
          {memorizing ? 'Memorizing...' : isShade ? 'Lock shade' : 'Lock 50/50 mix'}
        </button>
      )}
    </div>
  );
}
