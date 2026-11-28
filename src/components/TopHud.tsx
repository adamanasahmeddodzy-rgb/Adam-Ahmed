import React from 'react';
import { CaseDefinition } from '../data/cases';
import { InvestigationState, formatElapsedClock } from '../game/engine';
import { Gavel, Lightbulb, Pause, Volume2, VolumeX } from 'lucide-react';

interface TopHudProps {
  activeCase: CaseDefinition;
  state: InvestigationState;
  isMuted: boolean;
  onToggleMute: () => void;
  onHint: () => void;
  onPause: () => void;
  onOpenAccuse: () => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  activeCase,
  state,
  isMuted,
  onToggleMute,
  onHint,
  onPause,
  onOpenAccuse,
}) => {
  const totalClues = activeCase.clues.length;
  const foundCount = state.collectedClueIds.length;
  const exposedCount = state.exposedStatementIds.length;

  return (
    <header className="w-full bg-[#131720] border-b border-[#29303D] px-3 sm:px-6 py-2 shrink-0">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        {/* Case Identity */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <svg viewBox="0 0 28 28" className="w-6 h-6 sm:w-7 sm:h-7 shrink-0" aria-hidden="true">
            <circle cx="15" cy="13" r="8" fill="#1C222D" stroke="#D99B26" strokeWidth="1.8" />
            <line x1="9" y1="19" x2="4" y2="24" stroke="#D99B26" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="15" cy="13" r="2.2" fill="#D99B26" />
          </svg>
          <div className="min-w-0">
            <h1 className="font-display text-base sm:text-xl font-bold text-[#F3EFE6] truncate leading-tight">
              {activeCase.title}
            </h1>
            <p className="hidden sm:block text-xs text-[#9BA3B4] truncate">
              {activeCase.location} · {activeCase.incidentTime}
            </p>
          </div>
        </div>

        {/* Live Telemetry Readouts */}
        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          {/* Evidence Counter */}
          <div className="flex items-baseline gap-2">
            <span className="text-xs text-[#9BA3B4]">الأدلة</span>
            <span className="font-mono-num text-base sm:text-lg font-semibold text-[#D99B26]">
              {foundCount}/{totalClues}
            </span>
          </div>

          {/* Contradictions Counter */}
          <div className="hidden sm:flex items-baseline gap-2">
            <span className="text-xs text-[#9BA3B4]">التناقضات</span>
            <span className="font-mono-num text-base sm:text-lg font-semibold text-[#F3EFE6]">
              {exposedCount}
            </span>
          </div>

          {/* Credibility Sockets */}
          <div className="flex items-center gap-2" aria-label={`نقاط المصداقية: ${state.credibility} من ${state.maxCredibility}`}>
            <span className="text-xs text-[#9BA3B4]">المصداقية</span>
            <div className="flex items-center gap-1" aria-hidden="true">
              {Array.from({ length: state.maxCredibility }).map((_, idx) => {
                const active = idx < state.credibility;
                return (
                  <svg key={idx} viewBox="0 0 16 18" className="w-3.5 h-4">
                    <path
                      d="M8 1 L14 3.5 V8.5 C14 12.5 11.4 15.6 8 17 C4.6 15.6 2 12.5 2 8.5 V3.5 Z"
                      fill={active ? '#D99B26' : '#1F2530'}
                      stroke={active ? '#F3EFE6' : '#3C4557'}
                      strokeOpacity={active ? 0.5 : 1}
                      strokeWidth="1.2"
                    />
                  </svg>
                );
              })}
            </div>
            <span className="font-mono-num text-xs font-semibold text-[#F3EFE6]">
              {state.credibility}/{state.maxCredibility}
            </span>
          </div>

          {/* Timer */}
          <div className="hidden md:flex items-baseline gap-1.5">
            <span className="text-xs text-[#9BA3B4]">الوقت</span>
            <span className="font-mono-num text-sm text-[#C7C0B5]">
              {formatElapsedClock(state.elapsedSeconds)}
            </span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onHint();
            }}
            aria-label="طلب تلميح (H)"
            title="تلميح (H)"
            className="h-10 px-3 rounded-lg border border-[#2F3746] bg-[#1A202B] text-[#E6DFD3] hover:border-[#D99B26] hover:text-[#D99B26] inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            <Lightbulb className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">تلميح</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={isMuted ? 'تشغيل الصوت (M)' : 'كتم الصوت (M)'}
            title={isMuted ? 'تشغيل الصوت (M)' : 'كتم الصوت (M)'}
            className="w-10 h-10 rounded-lg border border-[#2F3746] bg-[#1A202B] text-[#E6DFD3] hover:border-[#D99B26] inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-[#9BA3B4]" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#D99B26]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="إيقاف مؤقت (Esc)"
            title="إيقاف مؤقت (Esc)"
            className="w-10 h-10 rounded-lg border border-[#2F3746] bg-[#1A202B] text-[#E6DFD3] hover:border-[#D99B26] inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <Pause className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenAccuse}
            className="h-10 px-4 rounded-lg bg-[#C94A4A] hover:bg-[#D85A5A] text-white font-semibold text-xs sm:text-sm inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Gavel className="w-4 h-4" aria-hidden="true" />
            <span>توجيه الاتهام</span>
          </button>
        </div>
      </div>
    </header>
  );
};
