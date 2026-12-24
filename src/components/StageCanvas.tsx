import React, { useRef, useState } from 'react';
import { Point, clamp } from '../lib/geometry';

export interface StagePointerInfo {
  point: Point;
  pointerType: string;
}

interface StageCanvasProps {
  children: React.ReactNode;
  disabled?: boolean;
  /** When true, displays a floating crosshair loupe offset above finger on touch pointers */
  enableTouchLoupe?: boolean;
  onPointerDown?: (info: StagePointerInfo) => void;
  onPointerMove?: (info: StagePointerInfo) => void;
  onPointerUp?: (info: StagePointerInfo) => void;
  /** Optional custom render inside the zoomed touch loupe */
  loupeOverlay?: React.ReactNode;
  accentBorder?: 'default' | 'lock' | 'miss';
}

export function StageCanvas({
  children,
  disabled = false,
  enableTouchLoupe = false,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  loupeOverlay,
  accentBorder = 'default',
}: StageCanvasProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [touchLoupe, setTouchLoupe] = useState<Point | null>(null);

  const toStagePoint = (e: React.PointerEvent<SVGSVGElement>): Point => {
    const svg = svgRef.current;
    if (!svg) return { x: 500, y: 500 };
    const rect = svg.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 1000;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 1000;
    return {
      x: clamp(x, 0, 1000),
      y: clamp(y, 0, 1000),
    };
  };

  const handleDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (disabled) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointerId.current = e.pointerId;
    const pt = toStagePoint(e);
    if (enableTouchLoupe && e.pointerType === 'touch') {
      setTouchLoupe(pt);
    }
    onPointerDown?.({ point: pt, pointerType: e.pointerType });
  };

  const handleMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (disabled || activePointerId.current !== e.pointerId) return;
    e.preventDefault();
    const pt = toStagePoint(e);
    if (enableTouchLoupe && e.pointerType === 'touch') {
      setTouchLoupe(pt);
    }
    onPointerMove?.({ point: pt, pointerType: e.pointerType });
  };

  const handleUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.preventDefault();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    activePointerId.current = null;
    const pt = toStagePoint(e);
    setTouchLoupe(null);
    onPointerUp?.({ point: pt, pointerType: e.pointerType });
  };

  const borderClass =
    accentBorder === 'lock'
      ? 'border-[#00A86B] ring-2 ring-[#00A86B]/30'
      : accentBorder === 'miss'
      ? 'border-[#FF3B1F] ring-2 ring-[#FF3B1F]/25'
      : 'border-[#11141B]';

  // Position loupe cleanly above finger (or below if near top edge)
  const loupePos = touchLoupe
    ? {
        cx: clamp(touchLoupe.x, 120, 880),
        cy: touchLoupe.y < 240 ? touchLoupe.y + 185 : touchLoupe.y - 185,
      }
    : null;

  return (
    <div
      className={`relative w-full aspect-square max-h-[58dvh] mx-auto rounded-2xl overflow-hidden border-[2px] ${borderClass} stage-grid shadow-[0_4px_0_#11141B] select-none transition-colors`}
    >
      <svg
        ref={svgRef}
        viewBox="0 0 1000 1000"
        className="w-full h-full block touch-none cursor-crosshair"
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
      >
        {/* Subtle optical calibration corner registration marks */}
        <g stroke="#11141B" strokeOpacity="0.22" strokeWidth="2.5" fill="none">
          <path d="M24 52 L24 24 L52 24" />
          <path d="M948 24 L976 24 L976 52" />
          <path d="M24 948 L24 976 L52 976" />
          <path d="M948 976 L976 976 L976 948" />
        </g>

        {children}

        {/* Mobile Touch Magnifier Loupe so the thumb never hides the target pixel */}
        {touchLoupe && loupePos && (
          <g pointerEvents="none">
            <defs>
              <clipPath id="sq-loupe-clip">
                <circle cx={loupePos.cx} cy={loupePos.cy} r="92" />
              </clipPath>
            </defs>
            <line
              x1={touchLoupe.x}
              y1={touchLoupe.y}
              x2={loupePos.cx}
              y2={loupePos.cy}
              stroke="#11141B"
              strokeWidth="2"
              strokeDasharray="6 6"
              opacity="0.4"
            />
            <circle cx={loupePos.cx} cy={loupePos.cy} r="94" fill="#FFFFFF" stroke="#11141B" strokeWidth="5" />
            <g clipPath="url(#sq-loupe-clip)">
              <g
                transform={`translate(${loupePos.cx}, ${loupePos.cy}) scale(2) translate(${-touchLoupe.x}, ${-touchLoupe.y})`}
              >
                {loupeOverlay ?? children}
              </g>
              {/* Loupe precision reticle */}
              <line
                x1={loupePos.cx - 24}
                y1={loupePos.cy}
                x2={loupePos.cx + 24}
                y2={loupePos.cy}
                stroke="#FF3B1F"
                strokeWidth="2.5"
              />
              <line
                x1={loupePos.cx}
                y1={loupePos.cy - 24}
                x2={loupePos.cx}
                y2={loupePos.cy + 24}
                stroke="#FF3B1F"
                strokeWidth="2.5"
              />
            </g>
            <circle cx={loupePos.cx} cy={loupePos.cy} r="92" fill="none" stroke="#11141B" strokeWidth="4" />
          </g>
        )}
      </svg>
    </div>
  );
}
