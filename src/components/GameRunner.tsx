import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { GAME_MAP, RoundSpec } from '../games/registry';
import { RoundResult } from '../games/types';
import { ColorOpticalGameView } from './renderers/ColorOpticalGameView';
import { LineAngleGameView } from './renderers/LineAngleGameView';
import { PointGameView } from './renderers/PointGameView';
import { ShapeDrawGameView } from './renderers/ShapeDrawGameView';
import { TimeQuantityGameView } from './renderers/TimeQuantityGameView';

interface GameRunnerProps {
  round: RoundSpec;
  revealed: boolean;
  result: RoundResult | null;
  failed?: boolean;
  threshold?: number;
  onSubmit: (input: unknown) => void;
  onNext: () => void;
  nextLabel: string;
  /** Optional header slot above prompt (pips / endless bar / arcade bar) */
  topBar?: React.ReactNode;
  onBack?: () => void;
}

export function GameRunner({
  round,
  revealed,
  result,
  failed = false,
  threshold,
  onSubmit,
  onNext,
  nextLabel,
  topBar,
  onBack,
}: GameRunnerProps) {
  const game = GAME_MAP[round.gameId];
  const prompt = game.getPrompt(round.config);
  const subPrompt = game.getSubPrompt?.(round.config);

  const isDeadOn = revealed && !failed && (result?.accuracy ?? 0) >= 96;
  const accentBorder: 'default' | 'lock' | 'miss' = !revealed
    ? 'default'
    : failed || (result?.accuracy ?? 0) < 70
    ? 'miss'
    : isDeadOn
    ? 'lock'
    : 'default';

  const renderFamilyView = () => {
    const common = {
      key: round.seed,
      gameId: round.gameId,
      config: round.config,
      revealed,
      result,
      onSubmit,
      accentBorder,
    };

    switch (game.family) {
      case 'point':
        return <PointGameView {...common} />;
      case 'line-angle':
        return <LineAngleGameView {...common} />;
      case 'shape-draw':
        return <ShapeDrawGameView {...common} />;
      case 'color-optical':
        return <ColorOpticalGameView {...common} />;
      case 'time-quantity':
        return <TimeQuantityGameView {...common} />;
    }
  };

  const scoreColor = failed
    ? 'text-[#FF3B1F]'
    : (result?.accuracy ?? 0) >= 96
    ? 'text-[#00A86B]'
    : (result?.accuracy ?? 0) >= 85
    ? 'text-[#0057FF]'
    : 'text-[#11141B]';

  return (
    <div className="w-full max-w-[520px] mx-auto px-3 pb-4 safe-bottom flex flex-col gap-2.5">
      {topBar && <div>{topBar}</div>}

      {/* Prompt row */}
      <div className="flex items-start justify-between gap-2 pt-0.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label="Back to all games"
                className="w-7 h-7 rounded-lg bg-[#E6E9DF] border border-[#11141B] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h1 className="text-[19px] sm:text-[21px] font-extrabold tracking-[-0.02em] leading-tight text-[#11141B]">
              {prompt}
            </h1>
          </div>
          {subPrompt && !revealed && (
            <p className="text-[13px] text-[#5B6270] font-medium mt-0.5">
              {subPrompt}
            </p>
          )}
        </div>
        <span className="shrink-0 px-2 py-0.5 rounded-lg bg-[#E6E9DF] border border-[#11141B]/20 text-[12px] font-bold text-[#11141B]">
          {game.name}
        </span>
      </div>

      {/* Interactive Stage */}
      {renderFamilyView()}

      {/* Reveal Result Card + Next Action */}
      {revealed && result && (
        <div className="flex flex-col gap-2.5 animate-[fadeIn_160ms_ease-out]">
          <div className="rounded-2xl bg-[#FFFFFF] border-[1.5px] border-[#11141B] px-4 py-3 flex items-center justify-between gap-3">
            <div>
              <div className="flex items-baseline gap-2">
                <span className={`font-mono-num text-[30px] font-extrabold leading-none ${scoreColor}`}>
                  {result.accuracy.toFixed(1)}%
                </span>
                {isDeadOn && (
                  <span className="px-2 py-0.5 rounded-md bg-[#00A86B] text-[#FFFFFF] text-[11px] font-extrabold">
                    Dead on!
                  </span>
                )}
                {failed && threshold !== undefined && (
                  <span className="px-2 py-0.5 rounded-md bg-[#FF3B1F] text-[#FFFFFF] text-[11px] font-extrabold">
                    Needed {threshold.toFixed(1)}%
                  </span>
                )}
              </div>
              <p className="text-[13px] font-medium text-[#5B6270] mt-1">
                {result.detail}
              </p>
            </div>

            <div className="flex flex-col items-end gap-1 text-[11px] font-bold shrink-0">
              <span className="flex items-center gap-1.5 text-[#11141B]">
                <span
                  className="w-2.5 h-2.5 rounded-full inline-block"
                  style={{ backgroundColor: isDeadOn ? '#00A86B' : '#FF3B1F' }}
                />
                Yours
              </span>
              <span className="flex items-center gap-1.5 text-[#5B6270]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0057FF] inline-block" />
                Exact
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onNext}
            className={`w-full h-13 rounded-2xl font-extrabold text-[16px] btn-hardware flex items-center justify-center gap-2 cursor-pointer ${
              failed
                ? 'bg-[#FF3B1F] text-[#FFFFFF]'
                : 'bg-[#11141B] text-[#F5F7F0]'
            }`}
          >
            {failed ? <RotateCcw className="w-4 h-4" /> : null}
            <span>{nextLabel}</span>
            {!failed ? <ArrowRight className="w-4 h-4" /> : null}
          </button>
        </div>
      )}
    </div>
  );
}
