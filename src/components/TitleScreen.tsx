import React, { useState } from 'react';
import { CASES, TITLE_BACKDROP_IMAGE } from '../data/cases';
import { Play, MapPin, Users } from 'lucide-react';

interface TitleScreenProps {
  selectedCaseId: string;
  onSelectCase: (caseId: string) => void;
  onStart: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selectedCaseId,
  onSelectCase,
  onStart,
}) => {
  const [imgError, setImgError] = useState(false);

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#0E1116] text-[#F3EFE6] flex items-center">
      {/* Illustrated Key-Art Backdrop */}
      {!imgError ? (
        <img
          src={TITLE_BACKDROP_IMAGE}
          alt="مكتب التحقيق الجنائي ليلاً"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="absolute inset-0 h-full w-full object-cover object-left"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-radial from-[#232934] via-[#12161D] to-[#0B0D12]"
        />
      )}

      {/* Calm Dark Negative Space Scrim on the right side (RTL reading start) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-l from-[#0E1116] via-[#0E1116]/90 to-[#0E1116]/25"
      />

      {/* Main Title Content sitting cleanly in the right negative space */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 sm:px-10 py-6 flex flex-col justify-between min-h-screen">
        <div className="my-auto max-w-4xl">
          {/* Bespoke Inline SVG Title Emblem & Lockup */}
          <div className="mb-3">
            <svg
              style={{ direction: 'ltr' }}
              viewBox="0 0 440 100"
              className="w-full max-w-[340px] h-auto"
              role="img"
              aria-label="ملف التحقيق — مسرح الجريمة"
            >
              {/* Brass Magnifier Crest (right side in RTL composition) */}
              <circle
                cx="392"
                cy="48"
                r="28"
                fill="#171C24"
                stroke="#D99B26"
                strokeWidth="2.5"
              />
              <circle
                cx="392"
                cy="48"
                r="18"
                fill="none"
                stroke="#D99B26"
                strokeOpacity="0.45"
                strokeWidth="1.2"
                strokeDasharray="3 2"
              />
              <line
                x1="371"
                y1="68"
                x2="356"
                y2="83"
                stroke="#D99B26"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <circle cx="392" cy="48" r="5" fill="#D99B26" />

              {/* Title Typography anchored at x=346 extending leftwards */}
              <text
                x="346"
                y="50"
                textAnchor="end"
                fill="#F3EFE6"
                fontFamily="Amiri, Georgia, serif"
                fontSize="44"
                fontWeight="700"
              >
                ملف التحقيق
              </text>
              <text
                x="346"
                y="78"
                textAnchor="end"
                fill="#D99B26"
                fontFamily="Cairo, sans-serif"
                fontSize="16"
                fontWeight="600"
              >
                مسرح الجريمة واستجواب المشتبهين
              </text>
            </svg>
          </div>

          <p className="text-[#C7C0B5] text-sm leading-relaxed mb-4 max-w-[58ch]">
            ادخل مسرح الجريمة، اجمع الأدلة المخبرية وافحصها بالأشعة فوق البنفسجية، ثم واجه المشتبه فيهم لكشف التناقضات وتوجيه الاتهام الحاسم.
          </p>

          {/* Case Selector (3-column Grid on desktop so all 9 cases fit cleanly above the fold) */}
          <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 mb-4"
            role="radiogroup"
            aria-label="اختر ملف القضية"
          >
            {CASES.map((c) => {
              const isSelected = c.id === selectedCaseId;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => onSelectCase(c.id)}
                  className={`w-full text-right p-3 rounded-lg border transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D99B26] ${
                    isSelected
                      ? 'bg-[#1A202B] border-[#D99B26] text-[#F3EFE6]'
                      : 'bg-[#141821]/85 border-[#2B3240] text-[#B9B3A9] hover:border-[#49546A] hover:text-[#F3EFE6]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <span className="font-display text-base font-bold text-[#F3EFE6] leading-snug">
                      {c.title}
                    </span>
                    <span className="text-[11px] font-medium text-[#D99B26] whitespace-nowrap shrink-0 pt-0.5">
                      {c.numberLabel}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#9BA3B4]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#D99B26]" aria-hidden="true" />
                      {c.location}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3 h-3 text-[#D99B26]" aria-hidden="true" />
                      {c.suspects.length} مشتبهين
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{c.clues.length} أدلة</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Primary Start CTA */}
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="inline-flex items-center justify-center gap-3 px-8 py-3.5 rounded-lg bg-[#D99B26] text-[#0E1116] font-bold text-base hover:bg-[#E7AC3B] active:scale-[0.99] transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F3EFE6]"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            <span>ابدأ التحقيق</span>
          </button>
        </div>

        {/* Single flat bottom control-hint line */}
        <p className="text-xs text-[#8D96A8] pt-4">
          انقر على العلامات لفحص الأدلة · استخدم الأشعة لكشف الأسرار · واجه المشتبهين بالدليل · Esc للإيقاف المؤقت
        </p>
      </div>
    </main>
  );
};
