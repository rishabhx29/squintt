export type EyeMood = 'idle' | 'squint' | 'shock' | 'wince';

interface SquintEyesProps {
  mood: EyeMood;
  /** 0 = relaxed, 1 = intense squint */
  intensity?: number;
  size?: 'sm' | 'md';
}

export function SquintEyes({ mood, intensity = 0.25, size = 'sm' }: SquintEyesProps) {
  const w = size === 'sm' ? 46 : 64;
  const h = size === 'sm' ? 26 : 36;

  // Lid height closes down as squint intensity increases
  const lidY =
    mood === 'shock'
      ? 3
      : mood === 'squint'
      ? 7 + Math.min(1, Math.max(0, intensity)) * 6.5
      : 6;

  const irisColor =
    mood === 'shock' ? '#00A86B' : mood === 'wince' ? '#FF3B1F' : '#FF3B1F';

  return (
    <svg
      width={w}
      height={h}
      viewBox="0 0 64 36"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="1" y="1" width="62" height="34" rx="10" fill="#11141B" />
      {mood === 'wince' ? (
        <g stroke="#F5F7F0" strokeWidth="3.2" strokeLinecap="round" fill="none">
          <path d="M13 13 L23 18 L13 23" />
          <path d="M51 13 L41 18 L51 23" />
        </g>
      ) : (
        <>
          <defs>
            <clipPath id="sq-eye-l">
              <rect
                x="8"
                y={lidY}
                width="20"
                height={Math.max(5, 36 - lidY * 2)}
                rx="8"
              />
            </clipPath>
            <clipPath id="sq-eye-r">
              <rect
                x="36"
                y={lidY}
                width="20"
                height={Math.max(5, 36 - lidY * 2)}
                rx="8"
              />
            </clipPath>
          </defs>

          {/* Left Eye */}
          <g clipPath="url(#sq-eye-l)">
            <rect x="8" y="5" width="20" height="26" rx="9" fill="#F5F7F0" />
            <circle
              cx={mood === 'squint' ? 19 : 18.5}
              cy="18"
              r={mood === 'shock' ? 5.6 : 4.4}
              fill={irisColor}
            />
            <circle cx="18.5" cy="18" r="1.9" fill="#11141B" />
          </g>

          {/* Right Eye */}
          <g clipPath="url(#sq-eye-r)">
            <rect x="36" y="5" width="20" height="26" rx="9" fill="#F5F7F0" />
            <circle
              cx={mood === 'squint' ? 45 : 46.5}
              cy="18"
              r={mood === 'shock' ? 5.6 : 4.4}
              fill={irisColor}
            />
            <circle cx="46.5" cy="18" r="1.9" fill="#11141B" />
          </g>
        </>
      )}
    </svg>
  );
}
