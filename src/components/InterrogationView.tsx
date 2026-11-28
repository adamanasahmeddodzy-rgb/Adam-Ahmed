import React, { useEffect, useRef, useState } from 'react';
import { CaseDefinition, Suspect } from '../data/cases';
import { InterrogationTurn, InvestigationState } from '../game/engine';
import { SuspectPortrait } from './SuspectPortrait';
import {
  AlertTriangle,
  CheckCircle2,
  MessageSquare,
  Send,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';

interface InterrogationViewProps {
  activeCase: CaseDefinition;
  state: InvestigationState;
  isAsking: boolean;
  chatError: string | null;
  onSelectSuspect: (suspectId: string) => void;
  onToggleCleared: (suspectId: string) => void;
  onStartChallenge: (statementId: string | null) => void;
  onSubmitChallenge: (suspectId: string, statementId: string, clueId: string) => void;
  onSendQuestion: (suspectId: string, message: string) => void;
  onGoToScene: () => void;
}

export const InterrogationView: React.FC<InterrogationViewProps> = ({
  activeCase,
  state,
  isAsking,
  chatError,
  onSelectSuspect,
  onToggleCleared,
  onStartChallenge,
  onSubmitChallenge,
  onSendQuestion,
  onGoToScene,
}) => {
  const [questionInput, setQuestionInput] = useState('');

  const selectedSuspect: Suspect =
    activeCase.suspects.find((s) => s.id === state.selectedSuspectId) ??
    activeCase.suspects[0];

  const collectedClues = activeCase.clues.filter((c) =>
    state.collectedClueIds.includes(c.id),
  );

  const suspectExposedCount = (suspect: Suspect) =>
    suspect.statements.filter((st) => state.exposedStatementIds.includes(st.id)).length;

  const isSelectedCleared = state.clearedSuspectIds.includes(selectedSuspect.id);
  const selectedExposedCount = suspectExposedCount(selectedSuspect);
  const chatMood = state.suspectMoods[selectedSuspect.id];
  const selectedMood =
    selectedExposedCount > 0 || chatMood === 'caught'
      ? 'caught'
      : isSelectedCleared
        ? 'cleared'
        : 'calm';

  const chatTurns: InterrogationTurn[] = state.suspectChats[selectedSuspect.id] ?? [];
  const lastTurnId = chatTurns[chatTurns.length - 1]?.id ?? null;
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const prevSuspectIdRef = useRef<string>(selectedSuspect.id);

  useEffect(() => {
    const switchedSuspect = prevSuspectIdRef.current !== selectedSuspect.id;
    prevSuspectIdRef.current = selectedSuspect.id;
    const behavior: ScrollBehavior = switchedSuspect ? 'auto' : 'smooth';

    const rafId = window.requestAnimationFrame(() => {
      const container = chatScrollRef.current;
      if (!container) return;
      container.scrollTo({
        top: container.scrollHeight,
        behavior,
      });
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [chatTurns.length, lastTurnId, isAsking, chatError, selectedSuspect.id]);

  const pendingAccusedSuspect = state.pendingAccusationSuspectId
    ? activeCase.suspects.find((s) => s.id === state.pendingAccusationSuspectId) ?? null
    : null;

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = questionInput.trim();
    if (!trimmed || isAsking) return;
    setQuestionInput('');
    onSendQuestion(selectedSuspect.id, trimmed);
  };

  return (
    <div className="flex flex-col lg:flex-row gap-4 items-start">
      {/* Suspect List Rail */}
      <nav
        aria-label="قائمة المشتبه فيهم"
        className="w-full lg:w-[300px] shrink-0 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2.5 lg:self-start"
      >
        {activeCase.suspects.map((suspect) => {
          const isSelected = suspect.id === selectedSuspect.id;
          const exposed = suspectExposedCount(suspect);
          const cleared = state.clearedSuspectIds.includes(suspect.id);
          const mood =
            exposed > 0 || state.suspectMoods[suspect.id] === 'caught'
              ? 'caught'
              : cleared
                ? 'cleared'
                : 'calm';

          return (
            <button
              key={suspect.id}
              type="button"
              onClick={() => {
                onSelectSuspect(suspect.id);
                onStartChallenge(null);
              }}
              aria-current={isSelected ? 'true' : undefined}
              className={`w-full text-right p-3 rounded-xl border flex items-center gap-3 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D99B26] ${
                isSelected
                  ? 'bg-[#1A212E] border-[#D99B26]'
                  : 'bg-[#141821] border-[#29303D] hover:border-[#49546A]'
              }`}
            >
              <SuspectPortrait
                appearance={suspect.appearance}
                name={suspect.name}
                mood={mood}
                className="w-14 h-14 rounded-lg"
              />
              <div className="min-w-0 flex-1">
                <div className="font-bold text-sm text-[#F3EFE6] truncate">
                  {suspect.name}
                </div>
                <div className="text-xs text-[#9BA3B4] truncate mb-1">
                  {suspect.role}
                </div>
                <div className="text-[11px] flex items-center gap-1 font-medium">
                  {exposed > 0 ? (
                    <span className="text-[#FCA5A5] inline-flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                      تناقض مكشوف ({exposed})
                    </span>
                  ) : cleared ? (
                    <span className="text-[#6EE7B7] inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                      مستبعد مبدئياً
                    </span>
                  ) : (
                    <span className="text-[#9BA3B4]">قيد الاستجواب</span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Main Suspect Dossier + Live Egyptian Arabic Interrogation */}
      <section
        aria-label={`ملف استجواب ${selectedSuspect.name}`}
        className="flex-1 rounded-xl border border-[#29303D] bg-[#141821] p-5 sm:p-6 space-y-6 min-w-0"
      >
        {/* Suspect Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#262C38]">
          <div className="flex items-center gap-4">
            <SuspectPortrait
              appearance={selectedSuspect.appearance}
              name={selectedSuspect.name}
              mood={selectedMood}
              className="w-20 h-20 sm:w-24 sm:h-24"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-2xl font-bold text-[#F3EFE6]">
                  {selectedSuspect.name}
                </h2>
                <span className="text-xs text-[#D99B26]">
                  {selectedSuspect.role} · {selectedSuspect.age} عاماً
                </span>
              </div>
              <p className="text-sm text-[#C7C0B5] mt-1">
                {selectedSuspect.relationship}
              </p>
              <p className="text-xs text-[#9BA3B4] mt-1">
                ملخص الحجة: {selectedSuspect.alibiSummary}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onToggleCleared(selectedSuspect.id)}
            className={`px-3.5 py-2 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center ${
              isSelectedCleared
                ? 'border-[#2E9E6B]/60 bg-[#132920] text-[#6EE7B7]'
                : 'border-[#2F3746] bg-[#1A202B] text-[#C7C0B5] hover:border-[#49546A]'
            }`}
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>{isSelectedCleared ? 'تم استبعاده (تراجع)' : 'استبعاد مبدئي'}</span>
          </button>
        </div>

        {/* Live Conversational Interrogation Console */}
        <div className="space-y-3 pb-5 border-b border-[#262C38]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#D99B26] inline-flex items-center gap-2">
              <MessageSquare className="w-4 h-4" aria-hidden="true" />
              <span>غرفة التحقيق المباشر — استجواب {selectedSuspect.name}</span>
            </h3>
            <span className="text-xs text-[#9BA3B4]">
              اسأل، أو اكتب «أفحص [مكان محدد]»، أو «أتهم [الاسم]»
            </span>
          </div>

          {/* Chat Transcript */}
          <div
            ref={chatScrollRef}
            aria-label={`حوار الاستجواب مع ${selectedSuspect.name}`}
            className="rounded-lg border border-[#262C38] bg-[#10141C] p-3.5 space-y-3 max-h-[260px] overflow-y-auto"
          >
            {/* Opening scene line if empty */}
            {chatTurns.length === 0 ? (
              <p className="text-xs sm:text-sm text-[#9BA3B4] leading-relaxed">
                {selectedSuspect.name}{' '}
                {selectedSuspect.appearance.gender === 'female' ? 'جالسة' : 'جالس'}{' '}
                قدامك في غرفة التحقيق. وجّه سؤالك الأول مباشرة أو اختر سؤالاً سريعاً للضغط.
              </p>
            ) : (
              chatTurns.map((turn) => {
                const systemStyle =
                  turn.tone === 'success'
                    ? 'bg-[#12271E] text-[#A7F3D0] border border-[#2E9E6B]/55'
                    : turn.tone === 'info'
                      ? 'bg-[#211C12] text-[#FDE68A] border border-[#D99B26]/55'
                      : 'bg-[#261618] text-[#FCA5A5] border border-[#C94A4A]/50';

                return (
                  <div
                    key={turn.id}
                    className={`flex flex-col ${
                      turn.sender === 'detective' ? 'items-start' : 'items-end'
                    }`}
                  >
                    <div
                      className={`max-w-[88%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${
                        turn.sender === 'detective'
                          ? 'bg-[#1D2533] text-[#F3EFE6] border border-[#303B4F]'
                          : turn.sender === 'system'
                            ? systemStyle
                            : 'bg-[#1A2029] text-[#EAE4D8] border border-[#D99B26]/35'
                      }`}
                    >
                      <div className="text-[11px] font-semibold mb-1 text-[#D99B26]">
                        {turn.sender === 'detective'
                          ? 'أنت (المحقق)'
                          : turn.sender === 'system'
                            ? 'سجل التحقيق'
                            : selectedSuspect.name}
                      </div>
                      <p>{turn.text}</p>
                    </div>
                  </div>
                );
              })
            )}

            {isAsking && (
              <div className="text-xs text-[#D99B26]">
                {selectedSuspect.name}{' '}
                {selectedSuspect.appearance.gender === 'female' ? 'بتفكر في الرد...' : 'بيفكر في الرد...'}
              </div>
            )}
          </div>

          {chatError && (
            <div
              role="alert"
              className="rounded-lg border border-[#C94A4A]/60 bg-[#271417] px-3.5 py-2.5 text-xs text-[#FECACA]"
            >
              {chatError}
            </div>
          )}

          {/* Quick Pressure Questions */}
          {selectedSuspect.quickQuestions.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {selectedSuspect.quickQuestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={isAsking}
                  onClick={() => onSendQuestion(selectedSuspect.id, q)}
                  className="text-right px-3 py-1.5 rounded-lg border border-[#2C3546] bg-[#181D27] hover:border-[#D99B26] text-xs text-[#D6CFC2] hover:text-[#F3EFE6] transition-colors cursor-pointer disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {pendingAccusedSuspect && (
            <div
              role="status"
              className="rounded-lg border border-[#D99B26]/60 bg-[#211C12] px-3.5 py-2.5 text-xs text-[#FDE68A]"
            >
              {activeCase.reconstructionCriteria?.banner ??
                `استنى قبل ما نحكم على «${pendingAccusedSuspect.name}»: اشرحلي بالتفصيل الجريمة اتنفذت إزاي.`}
            </div>
          )}

          {/* Free-text Question Input */}
          <form onSubmit={handleFormSubmit} className="flex gap-2">
            <label htmlFor="interrogation-question-input" className="sr-only">
              وجّه سؤالك إلى {selectedSuspect.name}
            </label>
            <input
              id="interrogation-question-input"
              type="text"
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              disabled={isAsking}
              placeholder={
                pendingAccusedSuspect
                  ? 'اشرح التفسير الكامل وإزاي الجريمة اتنفذت هنا...'
                  : `اسأل ${selectedSuspect.name}... (أو اكتب: أفحص [حاجة محددة] / أتهم ${selectedSuspect.name})`
              }
              className="flex-1 rounded-lg border border-[#30394B] bg-[#10141C] px-3.5 py-2.5 text-sm text-[#F3EFE6] placeholder:text-[#788296] focus-visible:outline-2 focus-visible:outline-[#D99B26]"
            />
            <button
              type="submit"
              disabled={isAsking || !questionInput.trim()}
              className="px-4 py-2.5 rounded-lg bg-[#D99B26] hover:bg-[#E7AC3B] disabled:opacity-45 disabled:cursor-not-allowed text-[#0E1116] font-bold text-sm inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{pendingAccusedSuspect ? 'تأكيد التفسير' : 'اسأل'}</span>
            </button>
          </form>
        </div>

        {/* Forensic Evidence Contradiction Statements */}
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#D99B26]">
              المواجهة بالأدلة المادية
            </h3>
            <span className="text-xs text-[#9BA3B4]">
              واجه الإفادة المشبوهة بدليل مادي من مسرح الجريمة
            </span>
          </div>

          <div className="space-y-3.5">
            {selectedSuspect.statements.map((st, idx) => {
              const isExposed = state.exposedStatementIds.includes(st.id);
              const isPickingEvidence = state.activeChallengeStatementId === st.id;

              return (
                <div
                  key={st.id}
                  className={`rounded-lg border p-4 transition-colors ${
                    isExposed
                      ? 'border-[#C94A4A]/60 bg-[#231518]'
                      : isPickingEvidence
                        ? 'border-[#D99B26] bg-[#1B202B]'
                        : 'border-[#282F3D] bg-[#181D27]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1.5 flex-1">
                      <div className="text-xs text-[#9BA3B4] font-medium">
                        {idx + 1}. حول {st.topic}
                      </div>
                      <p className="text-sm sm:text-base text-[#F3EFE6] leading-relaxed">
                        «{st.claim}»
                      </p>
                    </div>

                    {!isExposed ? (
                      <button
                        type="button"
                        onClick={() =>
                          onStartChallenge(isPickingEvidence ? null : st.id)
                        }
                        className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          isPickingEvidence
                            ? 'bg-[#D99B26] text-[#0E1116]'
                            : 'bg-[#222936] hover:bg-[#2C3546] text-[#D99B26] border border-[#384152]'
                        }`}
                      >
                        <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{isPickingEvidence ? 'إلغاء المواجهة' : 'مواجهة بدليل'}</span>
                      </button>
                    ) : (
                      <span className="text-xs font-semibold text-[#FCA5A5] inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        تناقض مثبت
                      </span>
                    )}
                  </div>

                  {isExposed && st.confessionReveal && (
                    <div className="mt-3 pt-3 border-t border-[#C94A4A]/30">
                      <div className="text-xs font-semibold text-[#FCA5A5] mb-1">
                        ردّ المشتبه به بعد المواجهة:
                      </div>
                      <p className="text-sm text-[#FEE2E2] leading-relaxed">
                        «{st.confessionReveal}»
                      </p>
                    </div>
                  )}

                  {isPickingEvidence && !isExposed && (
                    <div className="mt-4 pt-3.5 border-t border-[#2E3646]">
                      <div className="text-xs text-[#D99B26] font-semibold mb-2.5">
                        اختر دليلاً من حقيبة الأدلة لمواجهة هذه الإفادة (الاختيار الخاطئ يخصم ١ مصداقية):
                      </div>
                      {collectedClues.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {collectedClues.map((clue) => {
                            const hasUv = state.uvAnalyzedClueIds.includes(clue.id);
                            return (
                              <button
                                key={clue.id}
                                type="button"
                                onClick={() =>
                                  onSubmitChallenge(selectedSuspect.id, st.id, clue.id)
                                }
                                className="text-right p-2.5 rounded-lg border border-[#323B4D] bg-[#131720] hover:border-[#D99B26] hover:bg-[#1F2533] transition-colors cursor-pointer"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-bold text-[#F3EFE6] truncate">
                                    {clue.title}
                                  </span>
                                  <span className="font-mono-num text-[11px] text-[#9BA3B4] shrink-0">
                                    {clue.code}{hasUv ? ' · UV' : ''}
                                  </span>
                                </div>
                                <p className="text-[11px] text-[#9BA3B4] mt-1 line-clamp-1">
                                  {hasUv ? clue.labTag : clue.summary}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg bg-[#131720] border border-[#282F3D] text-xs text-[#9BA3B4]">
                          <span>لم تجمع أي أدلة من مسرح الجريمة بعد.</span>
                          <button
                            type="button"
                            onClick={onGoToScene}
                            className="text-[#D99B26] font-semibold hover:underline cursor-pointer"
                          >
                            العودة لمسرح الجريمة
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
