import React, { useState } from 'react';
import { CASES, CaseDefinition } from '../data/cases';
import {
  AccusationSubmission,
  InvestigationState,
  formatElapsedClock,
  getDetectiveRank,
} from '../game/engine';
import { SuspectPortrait } from './SuspectPortrait';
import { AlertCircle, Award, Gavel, Home, Play, RotateCcw, X } from 'lucide-react';

interface AccusationModalProps {
  activeCase: CaseDefinition;
  state: InvestigationState;
  errorMsg: string | null;
  onClose: () => void;
  onSubmit: (submission: AccusationSubmission) => void;
  onGoToScene: () => void;
}

export const AccusationModal: React.FC<AccusationModalProps> = ({
  activeCase,
  state,
  errorMsg,
  onClose,
  onSubmit,
  onGoToScene,
}) => {
  const collectedClues = activeCase.clues.filter((c) =>
    state.collectedClueIds.includes(c.id),
  );

  const [suspectId, setSuspectId] = useState<string>(
    activeCase.suspects[0]?.id ?? '',
  );
  const [clueId, setClueId] = useState<string>(collectedClues[0]?.id ?? '');
  const [motiveId, setMotiveId] = useState<string>(activeCase.motives[0]?.id ?? '');

  const effectiveClueId = collectedClues.some((c) => c.id === clueId)
    ? clueId
    : collectedClues[0]?.id ?? '';

  const canSubmit = Boolean(suspectId && effectiveClueId && motiveId);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="accusation-modal-title"
      className="fixed inset-0 z-50 bg-[#07090D]/80 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-2xl rounded-xl border border-[#343C4D] bg-[#141821] p-6 space-y-5 my-auto">
        <div className="flex items-start justify-between gap-4 border-b border-[#262C38] pb-4">
          <div>
            <h2
              id="accusation-modal-title"
              className="font-display text-2xl font-bold text-[#F3EFE6]"
            >
              قرار الاتهام النهائي
            </h2>
            <p className="text-xs text-[#9BA3B4] mt-1">
              حدّد الجاني والدليل القاطع والدافع. أي خطأ يخصم ١ نقطة مصداقية.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة الاتهام"
            className="w-9 h-9 rounded-lg text-[#9BA3B4] hover:text-[#F3EFE6] hover:bg-[#1E2430] inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-lg border border-[#C94A4A]/60 bg-[#2A1518] p-3 flex items-center gap-2 text-xs text-[#FECACA]"
          >
            <AlertCircle className="w-4 h-4 shrink-0 text-[#F87171]" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Step 1: Select Culprit */}
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-[#D99B26]">
            ١. من هو الجاني الحقيقي؟
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {activeCase.suspects.map((s) => {
              const selected = suspectId === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSuspectId(s.id)}
                  className={`p-2.5 rounded-lg border text-center flex flex-col items-center gap-2 transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#D99B26] bg-[#1F2532]'
                      : 'border-[#2A313E] bg-[#181D27] hover:border-[#49546A]'
                  }`}
                >
                  <SuspectPortrait
                    appearance={s.appearance}
                    name={s.name}
                    mood="calm"
                    className="w-12 h-12"
                  />
                  <span className="text-xs font-bold text-[#F3EFE6] leading-tight">
                    {s.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Select Decisive Clue */}
        <div className="space-y-2">
          <label
            htmlFor="decisive-clue-select"
            className="block text-sm font-semibold text-[#D99B26]"
          >
            ٢. ما هو الدليل المادي القاطع؟
          </label>
          {collectedClues.length === 0 ? (
            <div className="rounded-lg border border-[#2C3342] bg-[#181D27] p-3.5 flex items-center justify-between gap-3 text-xs text-[#9BA3B4]">
              <span>يجب جمع دليل واحد على الأقل من مسرح الجريمة أولاً.</span>
              <button
                type="button"
                onClick={onGoToScene}
                className="text-[#D99B26] font-semibold hover:underline cursor-pointer"
              >
                اذهب لمسرح الجريمة
              </button>
            </div>
          ) : (
            <select
              id="decisive-clue-select"
              value={effectiveClueId}
              onChange={(e) => setClueId(e.target.value)}
              className="w-full rounded-lg border border-[#323B4D] bg-[#181D27] px-3.5 py-2.5 text-sm text-[#F3EFE6] focus-visible:outline-2 focus-visible:outline-[#D99B26]"
            >
              {collectedClues.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.title} ({c.summary})
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Step 3: Select Motive / Mechanism */}
        <div className="space-y-2">
          <span className="block text-sm font-semibold text-[#D99B26]">
            {activeCase.requiresReconstruction
              ? '٣. ما هي آلية التنفيذ والدافع وراء الجريمة؟'
              : '٣. ما هو الدافع وراء الجريمة؟'}
          </span>
          <div className="space-y-2">
            {activeCase.motives.map((m) => {
              const selected = motiveId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMotiveId(m.id)}
                  className={`w-full text-right px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#D99B26] bg-[#1F2532] text-[#F3EFE6] font-semibold'
                      : 'border-[#2A313E] bg-[#181D27] text-[#C7C0B5] hover:border-[#49546A]'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#262C38]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-lg border border-[#2F3746] text-xs sm:text-sm font-semibold text-[#C7C0B5] hover:text-[#F3EFE6] cursor-pointer"
          >
            العودة للتحقيق
          </button>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() =>
              onSubmit({ suspectId, clueId: effectiveClueId, motiveId })
            }
            className="px-6 py-2.5 rounded-lg bg-[#C94A4A] hover:bg-[#D85A5A] disabled:opacity-45 disabled:cursor-not-allowed text-white font-bold text-xs sm:text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Gavel className="w-4 h-4" aria-hidden="true" />
            <span>تأكيد توجيه الاتهام</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface PauseModalProps {
  activeCase: CaseDefinition;
  state: InvestigationState;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  activeCase,
  state,
  onResume,
  onRestart,
  onTitle,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
      className="fixed inset-0 z-50 bg-[#07090D]/85 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-xl border border-[#343C4D] bg-[#141821] p-6 space-y-5 text-center">
        <div>
          <span className="text-xs font-semibold text-[#D99B26]">
            {activeCase.numberLabel} · توقف مؤقت
          </span>
          <h2
            id="pause-modal-title"
            className="font-display text-2xl font-bold text-[#F3EFE6] mt-1"
          >
            التحقيق متوقف مؤقتاً
          </h2>
        </div>

        <div className="grid grid-cols-3 gap-2.5 py-2">
          <div className="rounded-lg border border-[#282F3D] bg-[#181D27] p-3">
            <div className="text-[11px] text-[#9BA3B4]">الأدلة</div>
            <div className="font-mono-num text-lg font-bold text-[#D99B26]">
              {state.collectedClueIds.length}/{activeCase.clues.length}
            </div>
          </div>
          <div className="rounded-lg border border-[#282F3D] bg-[#181D27] p-3">
            <div className="text-[11px] text-[#9BA3B4]">المصداقية</div>
            <div className="font-mono-num text-lg font-bold text-[#F3EFE6]">
              {state.credibility}/{state.maxCredibility}
            </div>
          </div>
          <div className="rounded-lg border border-[#282F3D] bg-[#181D27] p-3">
            <div className="text-[11px] text-[#9BA3B4]">الوقت</div>
            <div className="font-mono-num text-lg font-bold text-[#C7C0B5]">
              {formatElapsedClock(state.elapsedSeconds)}
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 px-4 rounded-lg bg-[#D99B26] hover:bg-[#E7AC3B] text-[#0E1116] font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            <span>استئناف التحقيق</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="w-full py-2.5 px-4 rounded-lg border border-[#2F3746] bg-[#1A202B] hover:border-[#D99B26] text-[#F3EFE6] font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>إعادة القضية</span>
          </button>

          <button
            type="button"
            onClick={onTitle}
            className="w-full py-2.5 px-4 rounded-lg text-[#9BA3B4] hover:text-[#F3EFE6] text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            <span>العودة لقائمة القضايا</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface GameOverModalProps {
  activeCase: CaseDefinition;
  state: InvestigationState;
  onPlayAgain: () => void;
  onNextCase: (nextCaseId: string) => void;
  onTitle: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  activeCase,
  state,
  onPlayAgain,
  onNextCase,
  onTitle,
}) => {
  const isVictory = state.outcome === 'victory';
  const rank = getDetectiveRank(state);
  const currentIdx = CASES.findIndex((c) => c.id === activeCase.id);
  const nextCase =
    currentIdx >= 0 && currentIdx + 1 < CASES.length ? CASES[currentIdx + 1] : null;
  const culprit = activeCase.suspects.find((s) => s.id === activeCase.culpritId);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-modal-title"
      className="fixed inset-0 z-50 bg-[#07090D]/88 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-lg rounded-xl border border-[#343C4D] bg-[#141821] p-6 sm:p-7 space-y-5 my-auto">
        <div className="text-center space-y-2">
          <div
            className={`w-12 h-12 rounded-full mx-auto flex items-center justify-center border ${
              isVictory
                ? 'bg-[#132920] border-[#2E9E6B] text-[#6EE7B7]'
                : 'bg-[#2A1518] border-[#C94A4A] text-[#FCA5A5]'
            }`}
          >
            {isVictory ? (
              <Award className="w-6 h-6" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-6 h-6" aria-hidden="true" />
            )}
          </div>

          <div className="text-xs font-semibold text-[#D99B26]">
            {isVictory ? `قضية مغلقة · ${rank}` : 'سُحب ملف القضية'}
          </div>
          <h2
            id="gameover-modal-title"
            className="font-display text-3xl font-bold text-[#F3EFE6]"
          >
            {isVictory ? 'تم كشف الجاني بنجاح' : 'فشل التحقيق'}
          </h2>
        </div>

        {/* Mastery / Progress Metrics */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-lg border border-[#282F3D] bg-[#181D27] p-3 text-center">
            <div className="text-[11px] text-[#9BA3B4]">الأدلة</div>
            <div className="font-mono-num text-lg font-bold text-[#D99B26]">
              {state.collectedClueIds.length}/{activeCase.clues.length}
            </div>
          </div>
          <div className="rounded-lg border border-[#282F3D] bg-[#181D27] p-3 text-center">
            <div className="text-[11px] text-[#9BA3B4]">المصداقية</div>
            <div className="font-mono-num text-lg font-bold text-[#F3EFE6]">
              {state.credibility}/{state.maxCredibility}
            </div>
          </div>
          <div className="rounded-lg border border-[#282F3D] bg-[#181D27] p-3 text-center">
            <div className="text-[11px] text-[#9BA3B4]">الزمن</div>
            <div className="font-mono-num text-lg font-bold text-[#C7C0B5]">
              {formatElapsedClock(state.elapsedSeconds)}
            </div>
          </div>
        </div>

        {isVictory ? (
          <div className="rounded-lg border border-[#2C3342] bg-[#181D27] p-4 space-y-2">
            <div className="flex items-center gap-3">
              {culprit && (
                <SuspectPortrait
                  appearance={culprit.appearance}
                  name={culprit.name}
                  mood="caught"
                  className="w-12 h-12"
                />
              )}
              <div>
                <div className="text-xs text-[#D99B26] font-semibold">
                  ملخص الحل الجنائي
                </div>
                <div className="text-sm font-bold text-[#F3EFE6]">
                  الجاني: {culprit?.name}
                </div>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-[#C7C0B5] leading-relaxed">
              {activeCase.solutionSummary}
            </p>
          </div>
        ) : (
          <p className="text-sm text-[#C7C0B5] text-center leading-relaxed">
            {state.verdictExplanation ||
              'نفد رصيد المصداقية بعد تكرار المواجهات أو الاتهامات غير المدعومة بأدلة قاطعة. راجع مسرح الجريمة بدقة وحاول مجدداً.'}
          </p>
        )}

        <div className="flex flex-col gap-2.5 pt-1">
          {isVictory && nextCase && (
            <button
              type="button"
              onClick={() => onNextCase(nextCase.id)}
              className="w-full py-3 px-4 rounded-lg bg-[#D99B26] hover:bg-[#E7AC3B] text-[#0E1116] font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>القضية التالية: {nextCase.title}</span>
            </button>
          )}

          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className={`w-full py-2.5 px-4 rounded-lg font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer ${
              isVictory && nextCase
                ? 'border border-[#2F3746] bg-[#1A202B] hover:border-[#D99B26] text-[#F3EFE6]'
                : 'bg-[#D99B26] hover:bg-[#E7AC3B] text-[#0E1116]'
            }`}
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>{isVictory ? 'إعادة لعب القضية' : 'حاول مجدداً'}</span>
          </button>

          <button
            type="button"
            onClick={onTitle}
            className="w-full py-2 px-4 rounded-lg text-[#9BA3B4] hover:text-[#F3EFE6] text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            <span>العودة لقائمة القضايا</span>
          </button>
        </div>
      </div>
    </div>
  );
};
