import { Volume2, VolumeX } from 'lucide-react';
import { EyeMood, SquintEyes } from './SquintEyes';

export type AppMode = 'daily' | 'endless' | 'arcade';

interface HeaderProps {
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
  muted: boolean;
  onToggleMute: () => void;
  eyeMood: EyeMood;
  eyeIntensity: number;
}

export function Header({
  mode,
  onModeChange,
  muted,
  onToggleMute,
  eyeMood,
  eyeIntensity,
}: HeaderProps) {
  const tabs: { id: AppMode; label: string }[] = [
    { id: 'daily', label: 'Daily 7' },
    { id: 'endless', label: 'Endless' },
    { id: 'arcade', label: 'All 24' },
  ];

  return (
    <header className="w-full max-w-[520px] mx-auto px-3 pt-2.5 pb-1.5 flex items-center justify-between gap-2">
      <button
        type="button"
        onClick={() => onModeChange('daily')}
        className="flex items-center gap-2 text-left cursor-pointer focus:outline-none"
        aria-label="Squint home"
      >
        <SquintEyes mood={eyeMood} intensity={eyeIntensity} size="sm" />
        <span className="text-[21px] font-extrabold tracking-[-0.04em] leading-none text-[#11141B]">
          squint
        </span>
      </button>

      <nav
        aria-label="Game modes"
        className="flex items-center p-0.5 rounded-xl bg-[#E6E9DF] border-[1.5px] border-[#11141B]"
      >
        {tabs.map((tab) => {
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onModeChange(tab.id)}
              className={`px-2.5 py-1 rounded-[9px] text-[13px] font-bold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#11141B] text-[#F5F7F0]'
                  : 'text-[#11141B]/75 hover:text-[#11141B]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={onToggleMute}
        aria-label={muted ? 'Unmute sound' : 'Mute sound'}
        className="w-9 h-9 rounded-xl bg-[#FFFFFF] border-[1.5px] border-[#11141B] flex items-center justify-center cursor-pointer active:translate-y-[1px]"
      >
        {muted ? <VolumeX className="w-4 h-4 text-[#5B6270]" /> : <Volume2 className="w-4 h-4 text-[#11141B]" />}
      </button>
    </header>
  );
}
