import { Home, Trophy, Volume2, VolumeX } from 'lucide-react';
import { EyeMood, SquintEyes } from './SquintEyes';

export type AppScreen =
  | 'home'
  | 'gauntlet'
  | 'endless'
  | 'three-lives'
  | 'speed-run'
  | 'daily'
  | 'arcade'
  | 'leaderboard'
  | 'stats';

interface HeaderProps {
  screen: AppScreen;
  onGoHome: () => void;
  onOpenLeaderboard: () => void;
  muted: boolean;
  onToggleMute: () => void;
  eyeMood: EyeMood;
  eyeIntensity: number;
}

const MODE_LABELS: Partial<Record<AppScreen, string>> = {
  gauntlet: '10-Round',
  endless: 'Endless',
  'three-lives': 'Three Lives',
  'speed-run': 'Speed Run',
  daily: 'Daily 7',
  arcade: 'All 24',
};

export function Header({
  screen,
  onGoHome,
  onOpenLeaderboard,
  muted,
  onToggleMute,
  eyeMood,
  eyeIntensity,
}: HeaderProps) {
  const modeLabel = MODE_LABELS[screen];

  return (
    <header className="w-full max-w-[520px] mx-auto px-3.5 pt-2.5 pb-1.5 flex items-center justify-between gap-2">
      <button
        type="button"
        onClick={onGoHome}
        className="flex items-center gap-2 text-left cursor-pointer focus:outline-none"
        aria-label="Squint home"
      >
        <SquintEyes mood={eyeMood} intensity={eyeIntensity} size="sm" />
        <span className="text-[21px] font-extrabold tracking-[-0.04em] leading-none text-[#11141B]">
          squintt
        </span>
      </button>

      <div className="flex items-center gap-1.5">
        {modeLabel && (
          <button
            type="button"
            onClick={onGoHome}
            className="h-9 px-2.5 rounded-xl bg-[#E6E9DF] border-[1.5px] border-[#11141B] text-[12px] font-extrabold text-[#11141B] inline-flex items-center gap-1.5 cursor-pointer active:translate-y-[1px]"
          >
            <Home className="w-3.5 h-3.5" />
            <span>{modeLabel}</span>
          </button>
        )}

        {screen === 'home' && (
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="h-9 px-2.5 rounded-xl bg-[#FFFFFF] border-[1.5px] border-[#11141B] text-[12px] font-extrabold text-[#11141B] inline-flex items-center gap-1.5 cursor-pointer active:translate-y-[1px]"
          >
            <Trophy className="w-3.5 h-3.5 text-[#D97706]" />
            <span>Ranks</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute sound' : 'Mute sound'}
          className="w-9 h-9 rounded-xl bg-[#FFFFFF] border-[1.5px] border-[#11141B] flex items-center justify-center cursor-pointer active:translate-y-[1px]"
        >
          {muted ? (
            <VolumeX className="w-4 h-4 text-[#5B6270]" />
          ) : (
            <Volume2 className="w-4 h-4 text-[#11141B]" />
          )}
        </button>
      </div>
    </header>
  );
}
