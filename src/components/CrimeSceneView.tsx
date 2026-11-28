import React, { useEffect, useState } from 'react';
import { CaseDefinition, Clue } from '../data/cases';
import { InvestigationState } from '../game/engine';
import { ClueGraphic } from './ClueGraphic';
import { CrimeSceneAtmosphere } from './CrimeSceneAtmosphere';
import { Check, Eye, Search, Sparkles, X } from 'lucide-react';

interface CrimeSceneViewProps {
  activeCase: CaseDefinition;
  state: InvestigationState;
  onSelectClue: (clueId: string | null) => void;
  onCollectClue: (clueId: string) => void;
  onAnalyzeUv: (clueId: string) => void;
}

export const CrimeSceneView: React.FC<CrimeSceneViewProps> = ({
  activeCase,
  state,
  onSelectClue,
  onCollectClue,
  onAnalyzeUv,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [activeCase.sceneImage]);

  const selectedClue: Clue | null =
    activeCase.clues.find((c) => c.id === state.selectedClueId) ?? null;

  const isSelectedCollected = selectedClue
    ? state.collectedClueIds.includes(selectedClue.id)
    : false;
  const isSelectedUv = selectedClue
    ? state.uvAnalyzedClueIds.includes(selectedClue.id)
    : false;

  return (
    <div className="flex flex-col lg:flex-row gap-4 h-full items-stretch">
      {/* Main Interactive Crime Scene Canvas (16:9 ratio preserved so hotspots stay exact) */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="relative w-full aspect-video max-h-[68vh] mx-auto rounded-xl overflow-hidden border border-[#2C3342] bg-[#12161E]">
          {!imgFailed ? (
            <img
              src={activeCase.sceneImage}
              alt={activeCase.sceneAlt}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover select-none"
              draggable={false}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-[#141923] text-[#9BA3B4] text-sm">
              {activeCase.sceneAlt}
            </div>
          )}

          {/* Animated floating dust & flickering spotlight */}
          <CrimeSceneAtmosphere />

          {/* Subtle vignette for marker legibility */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[6] bg-radial from-transparent via-transparent to-[#0B0E14]/55"
          />

          {/* Interactive Forensic Hotspot Markers (>= 44px touch targets) */}
          {activeCase.clues.map((clue, index) => {
            const collected = state.collectedClueIds.includes(clue.id);
            const uvDone = state.uvAnalyzedClueIds.includes(clue.id);
            const isActive = state.selectedClueId === clue.id;

            return (
              <button
                key={clue.id}
                type="button"
                onClick={() => onSelectClue(clue.id)}
                style={{
                  left: `${clue.x}%`,
                  top: `${clue.y}%`,
                  transform: 'translate(-50%, -50%)',
                }}
                aria-label={
                  collected
                    ? `تم فحص الدليل: ${clue.title}`
                    : `نقطة فحص رقم ${index + 1}`
                }
                className={`absolute w-11 h-11 rounded-full flex items-center justify-center transition-transform duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F3EFE6] ${
                  isActive ? 'scale-115 z-20' : 'hover:scale-110 z-10'
                }`}
              >
                <span
                  className={`w-7 h-7 sm:w-9 sm:h-9 rounded-full flex items-center justify-center border-2 font-mono-num text-[11px] sm:text-xs font-bold shadow-lg transition-colors ${
                    isActive
                      ? 'bg-[#D99B26] text-[#0E1116] border-[#F3EFE6]'
                      : uvDone
                        ? 'bg-[#1D4ED8] text-white border-[#93C5FD]'
                        : collected
                          ? 'bg-[#1C382D] text-[#6EE7B7] border-[#2E9E6B]'
                          : 'bg-[#141922]/90 text-[#D99B26] border-[#D99B26]'
                  }`}
                >
                  {collected ? (
                    <Check className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    index + 1
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Quiet Case Briefing Line underneath scene */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#9BA3B4] px-1">
          <span>{activeCase.briefing}</span>
          <span className="text-[#D99B26] whitespace-nowrap shrink-0">
            انقر على أي علامة مرقمة لفحص الأثر
          </span>
        </div>
      </div>

      {/* Forensic Inspection Drawer / Panel */}
      <aside
        aria-label="بطاقة الفحص الجنائي"
        className="w-full lg:w-[360px] xl:w-[390px] shrink-0 rounded-xl border border-[#2C3342] bg-[#141821] p-5 flex flex-col justify-between"
      >
        {selectedClue ? (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <ClueGraphic
                  icon={selectedClue.icon}
                  uvActive={isSelectedUv}
                  className="w-16 h-16"
                />
                <div className="min-w-0">
                  <span className="font-mono-num text-xs text-[#D99B26] block">
                    {selectedClue.code} · {selectedClue.locationLabel}
                  </span>
                  <h2 className="font-display text-xl font-bold text-[#F3EFE6] leading-snug">
                    {selectedClue.title}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectClue(null)}
                aria-label="إغلاق بطاقة الدليل"
                className="w-8 h-8 rounded-md text-[#9BA3B4] hover:text-[#F3EFE6] hover:bg-[#1E2430] inline-flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="h-px bg-[#262C38]" />

            <div>
              <h3 className="text-xs font-semibold text-[#9BA3B4] mb-1.5">
                المعاينة الميدانية
              </h3>
              <p className="text-sm text-[#EAE4D8] leading-relaxed">
                {selectedClue.initialObservation}
              </p>
            </div>

            {/* UV Lab Result */}
            {isSelectedUv ? (
              <div className="rounded-lg border border-[#3B82F6]/45 bg-[#0F1B33] p-3.5 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#93C5FD]">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>نتيجة الأشعة فوق البنفسجية (UV)</span>
                </div>
                <p className="text-sm text-[#DBEAFE] leading-relaxed">
                  {selectedClue.uvReveal}
                </p>
                <p className="text-xs text-[#93C5FD] pt-1 font-medium">
                  {selectedClue.labTag}
                </p>
              </div>
            ) : (
              <div className="rounded-lg border border-[#2A313E] bg-[#181D27] p-3.5 text-xs text-[#9BA3B4]">
                توجد آثار دقيقة قد لا تُرى بالعين المجردة — استخدم الفحص المخبري (UV) لكشفها.
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col gap-2.5 pt-2">
              {!isSelectedCollected && (
                <button
                  type="button"
                  onClick={() => onCollectClue(selectedClue.id)}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#D99B26] hover:bg-[#E7AC3B] text-[#0E1116] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Search className="w-4 h-4" aria-hidden="true" />
                  <span>جمع الدليل وإضافته للملف</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onAnalyzeUv(selectedClue.id)}
                disabled={isSelectedUv}
                className={`w-full py-2.5 px-4 rounded-lg border text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                  isSelectedUv
                    ? 'border-[#2E9E6B]/40 bg-[#132920] text-[#6EE7B7] cursor-default'
                    : 'border-[#3B82F6]/60 bg-[#15223B] hover:bg-[#1C2E52] text-[#BFDBFE] cursor-pointer'
                }`}
              >
                <Eye className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isSelectedUv ? 'اكتمل الفحص المخبري (UV)' : 'فحص بالأشعة فوق البنفسجية (UV)'}
                </span>
              </button>
            </div>
          </div>
        ) : (
          <div className="my-auto text-center py-8 px-3 space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#1C222D] border border-[#2F3746] mx-auto flex items-center justify-center text-[#D99B26]">
              <Search className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="font-display text-xl font-bold text-[#F3EFE6]">
              افحص مسرح الجريمة
            </h2>
            <p className="text-sm text-[#9BA3B4] leading-relaxed">
              اختر إحدى النقاط المرقمة على الصورة لمعاينة الأثر الجنائي، جمع الدليل، وإجراء الفحص المخبري بالأشعة فوق البنفسجية.
            </p>
            <div className="pt-2 text-xs text-[#C7C0B5] font-mono-num">
              تم جمع {state.collectedClueIds.length} من أصل {activeCase.clues.length} أدلة
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
