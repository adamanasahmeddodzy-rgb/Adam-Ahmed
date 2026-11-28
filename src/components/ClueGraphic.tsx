import React from 'react';
import { ClueIconType } from '../data/cases';

interface ClueGraphicProps {
  icon: ClueIconType;
  uvActive?: boolean;
  className?: string;
}

export const ClueGraphic: React.FC<ClueGraphicProps> = ({
  icon,
  uvActive = false,
  className = 'w-16 h-16',
}) => {
  const strokeMain = uvActive ? '#60A5FA' : '#D99B26';
  const fillAccent = uvActive ? '#1E3A8A' : '#3A2E1A';

  return (
    <svg
      viewBox="0 0 80 80"
      className={`${className} shrink-0`}
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="76"
        height="76"
        rx="10"
        fill={uvActive ? '#0B1426' : '#141820'}
        stroke={uvActive ? '#3B82F6' : '#343B48'}
        strokeWidth="1.5"
      />

      {uvActive && (
        <circle cx="40" cy="40" r="30" fill="#2563EB" opacity="0.16" />
      )}

      {icon === 'frame' && (
        <g stroke={strokeMain} strokeWidth="2" fill="none">
          <rect x="18" y="16" width="44" height="48" rx="2" fill={fillAccent} fillOpacity="0.4" />
          <rect x="24" y="22" width="32" height="36" strokeDasharray="3 2" />
          <path d="M26 24 L52 56" stroke="#C94A4A" strokeWidth="2.2" />
        </g>
      )}

      {icon === 'glass' && (
        <g stroke={strokeMain} strokeWidth="2" fill="none">
          <polygon points="18,54 32,26 50,30 62,56" fill={fillAccent} fillOpacity="0.35" />
          <path d="M32 26 L42 44 L56 38" />
          <circle cx="52" cy="52" r="4" fill="#C94A4A" stroke="none" />
        </g>
      )}

      {icon === 'rope' && (
        <g stroke={strokeMain} strokeWidth="2.2" fill="none">
          <line x1="22" y1="58" x2="54" y2="26" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="56" cy="24" r="5" fill={fillAccent} />
          <path d="M24 52 Q40 66 60 54" stroke="#C94A4A" strokeWidth="2.5" />
        </g>
      )}

      {icon === 'footprint' && (
        <g fill={fillAccent} stroke={strokeMain} strokeWidth="1.8">
          <ellipse cx="34" cy="36" rx="8" ry="15" transform="rotate(-12 34 36)" />
          <ellipse cx="37" cy="56" rx="6" ry="7" transform="rotate(-12 37 56)" />
          <circle cx="52" cy="28" r="2.5" stroke="none" fill={strokeMain} />
          <circle cx="56" cy="42" r="2" stroke="none" fill={strokeMain} />
        </g>
      )}

      {icon === 'terminal' && (
        <g stroke={strokeMain} strokeWidth="2" fill="none">
          <rect x="18" y="20" width="44" height="32" rx="3" fill={fillAccent} fillOpacity="0.45" />
          <line x1="24" y1="30" x2="48" y2="30" />
          <line x1="24" y1="38" x2="54" y2="38" />
          <rect x="30" y="54" width="20" height="6" rx="1" />
        </g>
      )}

      {icon === 'sensor' && (
        <g stroke={strokeMain} strokeWidth="2" fill="none">
          <path d="M26 24 L54 24 L48 38 L32 38 Z" fill={fillAccent} fillOpacity="0.5" />
          <path d="M30 46 Q40 54 50 46" />
          <path d="M24 54 Q40 64 56 54" strokeDasharray="3 2" />
        </g>
      )}

      {icon === 'safe' && (
        <g stroke={strokeMain} strokeWidth="2" fill="none">
          <rect x="20" y="20" width="40" height="40" rx="3" fill={fillAccent} fillOpacity="0.45" />
          <circle cx="40" cy="40" r="10" />
          <line x1="40" y1="30" x2="40" y2="50" />
          <line x1="30" y1="40" x2="50" y2="40" />
        </g>
      )}

      {icon === 'teacup' && (
        <g stroke={strokeMain} strokeWidth="2" fill="none">
          <path d="M22 36 L52 36 C52 50 45 56 37 56 C29 56 22 50 22 36 Z" fill={fillAccent} fillOpacity="0.45" />
          <path d="M52 39 C58 39 58 48 51 48" />
          <line x1="18" y1="60" x2="58" y2="60" />
        </g>
      )}

      {icon === 'ashes' && (
        <g stroke={strokeMain} strokeWidth="2" fill="none">
          <path d="M20 56 Q34 42 46 52 Q54 44 62 56 Z" fill={fillAccent} fillOpacity="0.6" />
          <path d="M38 42 C34 32 42 26 40 18 C46 25 48 34 43 42" stroke="#C94A4A" />
        </g>
      )}

      {icon === 'clock' && (
        <g stroke={strokeMain} strokeWidth="2" fill="none">
          <circle cx="40" cy="40" r="19" fill={fillAccent} fillOpacity="0.45" />
          <line x1="40" y1="40" x2="40" y2="28" strokeLinecap="round" />
          <line x1="40" y1="40" x2="50" y2="44" strokeLinecap="round" />
          <circle cx="40" cy="40" r="2" fill={strokeMain} />
        </g>
      )}

      {icon === 'ink' && (
        <g stroke={strokeMain} strokeWidth="2" fill="none">
          <path d="M32 24 L48 24 L50 32 L54 56 L26 56 L30 32 Z" fill={fillAccent} fillOpacity="0.55" />
          <rect x="34" y="18" width="12" height="6" rx="1" />
          <circle cx="40" cy="44" r="5" fill="#10B981" stroke="none" opacity="0.85" />
        </g>
      )}

      {icon === 'window' && (
        <g stroke={strokeMain} strokeWidth="2" fill="none">
          <path d="M24 58 L24 34 C24 22 56 22 56 34 L56 58 Z" fill={fillAccent} fillOpacity="0.35" />
          <line x1="40" y1="23" x2="40" y2="58" />
          <line x1="24" y1="42" x2="56" y2="42" />
        </g>
      )}
    </svg>
  );
};
