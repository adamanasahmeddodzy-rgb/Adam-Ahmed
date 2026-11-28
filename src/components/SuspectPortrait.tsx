import React from 'react';
import { PortraitAppearance } from '../data/cases';

interface SuspectPortraitProps {
  appearance: PortraitAppearance;
  name: string;
  mood?: 'calm' | 'caught' | 'cleared';
  className?: string;
}

export const SuspectPortrait: React.FC<SuspectPortraitProps> = ({
  appearance,
  name,
  mood = 'calm',
  className = 'w-20 h-20',
}) => {
  const { skinTone, hairColor, hairStyle, outfitColor, accentColor, accessory, gender } =
    appearance;

  const isCaught = mood === 'caught';
  const isCleared = mood === 'cleared';

  return (
    <svg
      viewBox="0 0 120 120"
      className={`${className} select-none shrink-0`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`bg-${name.replace(/\s+/g, '')}`} cx="50%" cy="40%" r="70%">
          <stop offset="0%" stopColor={isCaught ? '#3F1D1D' : isCleared ? '#182A24' : '#252B36'} />
          <stop offset="100%" stopColor="#11151C" />
        </radialGradient>
      </defs>

      {/* Frame background */}
      <rect
        x="2"
        y="2"
        width="116"
        height="116"
        rx="10"
        fill={`url(#bg-${name.replace(/\s+/g, '')})`}
        stroke={isCaught ? '#C94A4A' : isCleared ? '#2E9E6B' : '#3A4252'}
        strokeWidth="2"
      />

      {/* Noir venetian blind shadow stripe */}
      <path d="M12 10 L108 42 L108 54 L12 22 Z" fill="#000000" opacity="0.16" />
      <path d="M12 34 L108 66 L108 78 L12 46 Z" fill="#000000" opacity="0.12" />

      {/* Back Hair for female / waves / bun */}
      {hairStyle === 'bun' && (
        <circle cx="60" cy="22" r="13" fill={hairColor} stroke="#0B0E14" strokeWidth="1.5" />
      )}
      {hairStyle === 'waves' && (
        <path
          d="M34 50 C32 30, 44 20, 60 20 C76 20, 88 30, 86 50 L89 82 C82 86, 75 84, 72 78 L48 78 C45 84, 38 86, 31 82 Z"
          fill={hairColor}
          stroke="#0B0E14"
          strokeWidth="1.5"
        />
      )}

      {/* Shoulders & Coat */}
      <path
        d="M20 116 C22 92, 36 82, 60 82 C84 82, 98 92, 100 116 Z"
        fill={outfitColor}
        stroke="#0B0E14"
        strokeWidth="1.8"
      />
      {/* Shirt V-collar */}
      <path d="M47 83 L60 105 L73 83 Z" fill="#EAE2D3" />
      {gender === 'male' && (
        <path d="M57 86 L63 86 L61 106 L59 106 Z" fill={accentColor} />
      )}
      {accessory === 'scarf' && (
        <path
          d="M42 84 Q60 98 78 84 L74 104 Q60 110 46 104 Z"
          fill={accentColor}
          opacity="0.92"
        />
      )}
      {accessory === 'badge' && (
        <polygon
          points="80,96 83,101 88,102 84,106 85,111 80,108 75,111 76,106 72,102 77,101"
          fill="#D99B26"
        />
      )}

      {/* Neck */}
      <rect x="52" y="72" width="16" height="14" rx="5" fill={skinTone} />
      <path d="M52 74 Q60 80 68 74 L68 78 Q60 83 52 78 Z" fill="#000000" opacity="0.2" />

      {/* Head */}
      <path
        d="M41 44 C41 31, 79 31, 79 44 C80 62, 73 77, 60 77 C47 77, 40 62, 41 44 Z"
        fill={skinTone}
        stroke="#0B0E14"
        strokeWidth="1.5"
      />
      {/* Chiaroscuro face shadow */}
      <path
        d="M60 34 C72 34, 79 40, 79 45 C79 62, 72 76, 60 76 Z"
        fill="#000000"
        opacity="0.12"
      />

      {/* Hair Front */}
      {hairStyle === 'bun' && (
        <path
          d="M39 46 C39 30, 50 25, 60 25 C70 25, 81 30, 81 46 C75 38, 66 36, 60 38 C54 36, 45 38, 39 46 Z"
          fill={hairColor}
        />
      )}
      {hairStyle === 'short-part' && (
        <path
          d="M39 46 C38 29, 48 24, 60 24 C73 24, 82 30, 81 46 C77 37, 69 34, 56 35 C49 36, 43 40, 39 46 Z"
          fill={hairColor}
        />
      )}
      {hairStyle === 'slick-back' && (
        <path
          d="M40 44 C39 27, 50 22, 60 22 C70 22, 81 27, 80 44 C75 34, 66 32, 60 32 C54 32, 45 34, 40 44 Z"
          fill={hairColor}
        />
      )}
      {hairStyle === 'waves' && (
        <path
          d="M39 48 C41 30, 52 24, 61 24 C72 24, 80 32, 81 48 C74 37, 64 34, 54 38 C46 41, 42 44, 39 48 Z"
          fill={hairColor}
        />
      )}

      {/* Brows */}
      {isCaught ? (
        <>
          <path d="M46 49 L55 46" stroke="#1A1615" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M74 49 L65 46" stroke="#1A1615" strokeWidth="2.2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M46 47 Q51 45 55 47" stroke="#1A1615" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M65 47 Q69 45 74 47" stroke="#1A1615" strokeWidth="2" fill="none" strokeLinecap="round" />
        </>
      )}

      {/* Eyes */}
      <circle cx="51" cy="53" r={isCaught ? 2.6 : 2.2} fill="#14171F" />
      <circle cx="69" cy="53" r={isCaught ? 2.6 : 2.2} fill="#14171F" />
      <circle cx="50.4" cy="52.2" r="0.7" fill="#FFFFFF" opacity="0.75" />
      <circle cx="68.4" cy="52.2" r="0.7" fill="#FFFFFF" opacity="0.75" />

      {/* Nose */}
      <path d="M60 52 L58 61 L62 61" stroke="#000000" strokeOpacity="0.28" strokeWidth="1.5" fill="none" strokeLinecap="round" />

      {/* Mouth */}
      {isCaught ? (
        <ellipse cx="60" cy="68" rx="4.5" ry="2.8" fill="#472323" />
      ) : isCleared ? (
        <path d="M54 67 Q60 70 66 67" stroke="#6E443B" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M55 68 L65 67" stroke="#6E443B" strokeWidth="1.8" strokeLinecap="round" />
      )}

      {/* Eyewear */}
      {accessory === 'glasses' && (
        <g stroke="#D99B26" strokeWidth="1.4" fill="none">
          <rect x="44" y="48" width="13" height="9" rx="2.5" />
          <rect x="63" y="48" width="13" height="9" rx="2.5" />
          <line x1="57" y1="52" x2="63" y2="52" />
        </g>
      )}
      {accessory === 'monocle' && (
        <g>
          <circle cx="69" cy="53" r="6.5" stroke="#D99B26" strokeWidth="1.4" fill="none" />
          <line x1="75" y1="56" x2="77" y2="82" stroke="#D99B26" strokeWidth="0.9" strokeDasharray="2 1.5" />
        </g>
      )}

      {/* Sweat drop when caught */}
      {isCaught && (
        <path
          d="M78 44 C78 44 82 50 82 52.5 C82 54.5 80.2 56 78 56 C75.8 56 74 54.5 74 52.5 C74 50 78 44 78 44 Z"
          fill="#7DD3FC"
          opacity="0.88"
        />
      )}
    </svg>
  );
};
