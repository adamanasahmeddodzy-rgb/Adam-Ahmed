import React from 'react';
import { CaseDefinition } from '../data/cases';
import { InvestigationState } from '../game/engine';
import { ClueGraphic } from './ClueGraphic';
import { SuspectPortrait } from './SuspectPortrait';
import { Eye, Gavel, Search, Users } from 'lucide-react';

interface DeductionBoardViewProps {
  activeCase: CaseDefinition;
  state: InvestigationState;
  onInspectClueInScene: (clueId: string) => void;
  onAnalyzeUv: (clueId: string) => void;
  onInspectSuspect: (suspectId: string) => void;
  onOpenAccuse: () => void;
}

export const DeductionBoardView: React.FC<DeductionBoardViewProps> = ({
  activeCase,
  state,
  onInspectClueInScene,
  onAnalyzeUv,
  onInspectSuspect,
  onOpenAccuse,
}) => {
  const collectedClues = activeCase.clues.filter((c) =>
    state.collectedClueIds.includes(c.id),
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Collected Evidence Matrix */}
      <section className="lg:col-span-7 rounded-xl border border-[#29303D] bg-[#141821] p-5 space-y-4">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#262C38]">
          <div>
            <h2 className="font-display text-xl font-bold text-[#F3EFE6]">
              ملف الأدلة الجنائية ({collectedClues.length}/{activeCase.clues.length})
            </h2>
            <p className="text-xs text-[#9BA3B4] mt-0.5">
              راجع المعاينات المخبرية للأدلة المجمعة أو أجرِ فحص الأشعة (UV).
            </p>
          </div>
          <button
            type="button"
            onClick={() => onInspectClueInScene(activeCase.clues[0].id)}
            className="text-xs text-[#D99B26] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
            <span>مسرح الجريمة</span>
          </button>
        </div>

        {collectedClues.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#9BA3B4]">
            لم تقم بجمع أي دليل مادي بعد. ابدأ بتفحص مسرح الجريمة لجمع القرائن.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {collectedClues.map((clue) => {
              const hasUv = state.uvAnalyzedClueIds.includes(clue.id);
              return (
                <div
                  key={clue.id}
                  className="rounded-lg border border-[#282F3D] bg-[#181D27] p-3.5 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <ClueGraphic
                      icon={clue.icon}
                      uvActive={hasUv}
                      className="w-12 h-12"
                    />
                    <div className="min-w-0">
                      <div className="font-mono-num text-[11px] text-[#D99B26]">
                        {clue.code} · {clue.locationLabel}
                      </div>
                      <h3 className="text-sm font-bold text-[#F3EFE6] leading-snug">
                        {clue.title}
                      </h3>
                    </div>
                  </div>

                  <p className="text-xs text-[#C7C0B5] leading-relaxed">
                    {hasUv ? clue.uvReveal : clue.initialObservation}
                  </p>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#242B38]">
                    <span className="text-[11px] text-[#9BA3B4] truncate">
                      {hasUv ? clue.labTag : 'بانتظار فحص UV'}
                    </span>
                    {!hasUv && (
                      <button
                        type="button"
                        onClick={() => onAnalyzeUv(clue.id)}
                        className="text-xs font-semibold text-[#93C5FD] hover:text-white inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>فحص UV</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Suspects Deduction & Contradictions Matrix */}
      <section className="lg:col-span-5 rounded-xl border border-[#29303D] bg-[#141821] p-5 space-y-4">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#262C38]">
          <div>
            <h2 className="font-display text-xl font-bold text-[#F3EFE6]">
              سجل المشتبهين والتناقضات
            </h2>
            <p className="text-xs text-[#9BA3B4] mt-0.5">
              قارن التناقضات المكشوفة قبل توجيه الاتهام النهائي.
            </p>
          </div>
          <Users className="w-4 h-4 text-[#D99B26] shrink-0" aria-hidden="true" />
        </div>

        <div className="space-y-3">
          {activeCase.suspects.map((suspect) => {
            const exposedStatements = suspect.statements.filter((st) =>
              state.exposedStatementIds.includes(st.id),
            );
            const cleared = state.clearedSuspectIds.includes(suspect.id);
            const mood =
              exposedStatements.length > 0
                ? 'caught'
                : cleared
                  ? 'cleared'
                  : 'calm';

            return (
              <div
                key={suspect.id}
                className="rounded-lg border border-[#282F3D] bg-[#181D27] p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <SuspectPortrait
                      appearance={suspect.appearance}
                      name={suspect.name}
                      mood={mood}
                      className="w-12 h-12"
                    />
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[#F3EFE6] truncate">
                        {suspect.name}
                      </h3>
                      <p className="text-xs text-[#9BA3B4] truncate">
                        {suspect.role}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onInspectSuspect(suspect.id)}
                    className="px-3 py-1.5 rounded-md border border-[#323B4D] bg-[#131720] hover:border-[#D99B26] text-xs font-medium text-[#E6DFD3] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    استجواب
                  </button>
                </div>

                {exposedStatements.length > 0 ? (
                  <div className="text-xs text-[#FCA5A5] space-y-1 pt-1">
                    {exposedStatements.map((st) => (
                      <div key={st.id}>
                        • تناقض في ({st.topic}): {st.confessionReveal}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#9BA3B4]">
                    {cleared
                      ? 'تم استبعاده مبدئياً في مذكرة التحقيق.'
                      : `حجة الغياب المعلنة: ${suspect.alibiSummary}`}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenAccuse}
          className="w-full py-3 px-4 rounded-lg bg-[#C94A4A] hover:bg-[#D85A5A] text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Gavel className="w-4 h-4" aria-hidden="true" />
          <span>إصدار قرار الاتهام النهائي</span>
        </button>
      </section>
    </div>
  );
};
