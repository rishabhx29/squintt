import { useState } from 'react';
import { ALL_GAMES } from '../games/registry';
import { FAMILY_LABELS, GameFamily, GameId } from '../games/types';

interface ArcadeDrawerProps {
  gameBests: Record<string, number>;
  onPickGame: (gameId: GameId) => void;
}

const FAMILIES: ('all' | GameFamily)[] = [
  'all',
  'point',
  'line-angle',
  'shape-draw',
  'color-optical',
  'time-quantity',
];

export function ArcadeDrawer({ gameBests, onPickGame }: ArcadeDrawerProps) {
  const [filter, setFilter] = useState<'all' | GameFamily>('all');

  const visible =
    filter === 'all' ? ALL_GAMES : ALL_GAMES.filter((g) => g.family === filter);

  const masteredCount = ALL_GAMES.filter((g) => (gameBests[g.id] ?? 0) >= 96).length;

  return (
    <div className="w-full max-w-[520px] mx-auto px-3 py-2 safe-bottom flex flex-col gap-3">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-[22px] font-extrabold tracking-[-0.03em] text-[#11141B] leading-tight">
            All 24 challenges
          </h1>
          <p className="text-[13px] text-[#5B6270] font-medium">
            Practice any game and chase 96%+ dead-on mastery
          </p>
        </div>
        <span className="font-mono-num px-2.5 py-1 rounded-xl bg-[#E6E9DF] border border-[#11141B]/25 text-[12px] font-bold text-[#11141B] shrink-0">
          {masteredCount}/24 🎯
        </span>
      </div>

      {/* Family filter pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {FAMILIES.map((fam) => {
          const active = filter === fam;
          const label = fam === 'all' ? `All (${ALL_GAMES.length})` : FAMILY_LABELS[fam];
          return (
            <button
              key={fam}
              type="button"
              onClick={() => setFilter(fam)}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-[12px] font-bold border-[1.5px] transition-colors cursor-pointer ${
                active
                  ? 'bg-[#11141B] text-[#F5F7F0] border-[#11141B]'
                  : 'bg-[#FFFFFF] text-[#11141B] border-[#11141B]/25 hover:border-[#11141B]'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* 2-column mobile-friendly grid */}
      <div className="grid grid-cols-2 gap-2.5 pb-4">
        {visible.map((game) => {
          const best = gameBests[game.id];
          const isMastered = (best ?? 0) >= 96;
          return (
            <button
              key={game.id}
              type="button"
              onClick={() => onPickGame(game.id)}
              className="text-left p-3 rounded-2xl bg-[#FFFFFF] btn-hardware flex flex-col justify-between gap-2 cursor-pointer"
            >
              <div>
                <div className="flex items-start justify-between gap-1.5">
                  <span className="text-[15px] font-extrabold text-[#11141B] leading-snug">
                    {game.name}
                  </span>
                  {best !== undefined && (
                    <span
                      className={`font-mono-num text-[11px] font-extrabold px-1.5 py-0.5 rounded-md shrink-0 ${
                        isMastered
                          ? 'bg-[#00A86B] text-[#FFFFFF]'
                          : 'bg-[#E6E9DF] text-[#11141B]'
                      }`}
                    >
                      {best.toFixed(0)}%
                    </span>
                  )}
                </div>
                <p className="text-[12px] text-[#5B6270] font-medium mt-0.5 leading-snug">
                  {game.tagline}
                </p>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-[#11141B]/10">
                <span className="text-[11px] font-bold text-[#5B6270]">
                  {game.inputHint}
                </span>
                <span className="text-[11px] font-extrabold text-[#0057FF]">
                  Play →
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
