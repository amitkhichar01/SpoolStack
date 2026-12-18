import { useId } from 'react';
import type { RingColor } from '../types/game';
import { RING_COLORS } from '../utils/gameLogic';

interface SpoolRingProps {
  color: RingColor;
  isTop?: boolean;
  isSelected?: boolean;
  isGhost?: boolean;
  isJustDropped?: boolean;
}

export function SpoolRing({
  color,
  isTop = false,
  isSelected = false,
  isGhost = false,
  isJustDropped = false,
}: SpoolRingProps) {
  const uid = useId().replace(/:/g, '');
  const meta = RING_COLORS[color];

  return (
    <div
      className={[
        'relative w-full select-none transition-all duration-150 ease-out',
        isSelected ? 'scale-105 drop-shadow-[0_12px_14px_rgba(0,0,0,0.45)]' : '',
        isGhost ? 'opacity-35 scale-95' : '',
        isJustDropped ? 'animate-[spoolDrop_180ms_ease-out]' : '',
        isTop && !isSelected && !isGhost ? 'group-hover:-translate-y-0.5' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-label={`${meta.label} ring`}
    >
      <svg
        viewBox="0 0 110 30"
        className="block w-full h-auto overflow-visible"
        role="img"
        aria-hidden="true"
      >
        <defs>
          {/* Horizontal cylindrical shading across the hourglass spool */}
          <linearGradient id={`body-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" style={{ stopColor: meta.dark }} />
            <stop offset="20%" style={{ stopColor: meta.primary }} />
            <stop offset="38%" style={{ stopColor: meta.light }} />
            <stop offset="58%" style={{ stopColor: meta.primary }} />
            <stop offset="85%" style={{ stopColor: meta.rim }} />
            <stop offset="100%" style={{ stopColor: meta.dark }} />
          </linearGradient>

          {/* Top lip highlight */}
          <linearGradient id={`top-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" style={{ stopColor: meta.rim }} />
            <stop offset="35%" style={{ stopColor: meta.light }} />
            <stop offset="70%" style={{ stopColor: meta.primary }} />
            <stop offset="100%" style={{ stopColor: meta.dark }} />
          </linearGradient>

          {/* Specular vertical sheen */}
          <linearGradient id={`sheen-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.52" />
            <stop offset="45%" stopColor="#ffffff" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.22" />
          </linearGradient>
        </defs>

        {/* Concave hourglass spool silhouette matching the physical toy rings */}
        <path
          d="
            M 12,7
            C 12,3.5 100,3.5 100,7
            L 100,10
            C 93,14 93,20 100,24
            L 100,27.5
            C 100,31.5 12,31.5 12,27.5
            L 12,24
            C 19,20 19,14 12,10
            Z
          "
          fill={`url(#body-${uid})`}
          stroke={meta.dark}
          strokeOpacity="0.55"
          strokeWidth="1"
        />

        {/* Glossy top rim ellipse */}
        <ellipse
          cx="56"
          cy="6.8"
          rx="43.5"
          ry="4.2"
          fill={`url(#top-${uid})`}
          stroke={meta.light}
          strokeOpacity="0.45"
          strokeWidth="0.7"
        />

        {/* Center bore shadow where the steel rod enters */}
        <ellipse cx="56" cy="6.6" rx="9" ry="2.2" fill="rgba(15,23,42,0.45)" />

        {/* Vertical specular highlight band */}
        <path
          d="
            M 34,7.5
            L 45,7.5
            C 42,14 42,20 45,28.5
            L 34,28.5
            C 32,20 32,14 34,7.5
            Z
          "
          fill={`url(#sheen-${uid})`}
        />

        {/* Subtle waist crease */}
        <path
          d="M 19,17 Q 56,20.5 93,17"
          fill="none"
          stroke="rgba(0,0,0,0.16)"
          strokeWidth="1.1"
        />
      </svg>
    </div>
  );
}
