import { useCallback, useEffect, useState } from 'react';
import { CASES } from './data/cases';
import {
  AccusationSubmission,
  InterrogationTurn,
  InvestigationState,
  PlayTab,
  analyzeClueWithUv,
  challengeStatementWithClue,
  collectClue,
  createInitialState,
  evaluateFreeTextAccusation,
  evaluateReconstructionExplanation,
  getCaseById,
  getNextHint,
  parseAccusationCommand,
  parseInspectionCommand,
  submitFinalAccusation,
  toggleSuspectCleared,
} from './game/engine';
import { soundFX } from './utils/sound';
import { TitleScreen } from './components/TitleScreen';
import { TopHud } from './components/TopHud';
import { CrimeSceneView } from './components/CrimeSceneView';
import { InterrogationView } from './components/InterrogationView';
import { DeductionBoardView } from './components/DeductionBoardView';
import { AccusationModal, GameOverModal, PauseModal } from './components/Modals';
import { ClipboardList, Search, Users } from 'lucide-react';

function getInitialAutoStart(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const [selectedCaseId, setSelectedCaseId] = useState<string>(CASES[0].id);
  const [state, setState] = useState<InvestigationState>(() =>
    createInitialState(CASES[0].id, getInitialAutoStart() ? 'playing' : 'title'),
  );
  const [isMuted, setIsMuted] = useState(false);
  const [showAccuseModal, setShowAccuseModal] = useState(false);
  const [accuseError, setAccuseError] = useState<string | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [flashTone, setFlashTone] = useState<'gold' | 'crimson' | null>(null);
  const [shakeBoard, setShakeBoard] = useState(false);

  const activeCase = getCaseById(state.caseId);

  useEffect(() => {
    document.body.dataset.state = state.phase;
  }, [state.phase]);

  useEffect(() => {
    if (state.phase !== 'playing') return;
    const id = window.setInterval(() => {
      setState((prev) =>
        prev.phase === 'playing'
          ? { ...prev, elapsedSeconds: prev.elapsedSeconds + 1 }
          : prev,
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, [state.phase]);

  const triggerFlash = useCallback((tone: 'gold' | 'crimson') => {
    setFlashTone(tone);
    window.setTimeout(() => setFlashTone(null), 300);
  }, []);

  const triggerShake = useCallback(() => {
    setShakeBoard(true);
    window.setTimeout(() => setShakeBoard(false), 340);
  }, []);

  const startCase = useCallback((caseIdToStart: string) => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    soundFX.playClick();
    setShowAccuseModal(false);
    setAccuseError(null);
    setChatError(null);
    setIsAsking(false);
    setSelectedCaseId(caseIdToStart);
    setState(createInitialState(caseIdToStart, 'playing'));
  }, []);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      soundFX.setMuted(next);
      return next;
    });
  }, []);

  const handleHint = useCallback(() => {
    soundFX.playClick();
    setState((prev) => getNextHint(prev).nextState);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (state.phase === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startCase(selectedCaseId);
        }
        return;
      }

      if (state.phase === 'playing') {
        if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
          e.preventDefault();
          if (showAccuseModal) {
            setShowAccuseModal(false);
          } else {
            setState((prev) => ({ ...prev, phase: 'paused' }));
          }
        } else if (e.key === 'm' || e.key === 'M') {
          e.preventDefault();
          handleToggleMute();
        } else if (e.key === 'h' || e.key === 'H') {
          e.preventDefault();
          handleHint();
        }
        return;
      }

      if (state.phase === 'paused') {
        if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
          e.preventDefault();
          setState((prev) => ({ ...prev, phase: 'playing' }));
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    state.phase,
    selectedCaseId,
    showAccuseModal,
    startCase,
    handleToggleMute,
    handleHint,
  ]);

  const handleCollectClue = (clueId: string) => {
    soundFX.playClueCollect();
    triggerFlash('gold');
    setState((prev) => collectClue(prev, clueId));
  };

  const handleAnalyzeUv = (clueId: string) => {
    soundFX.playUvScan();
    setState((prev) => analyzeClueWithUv(prev, clueId));
  };

  const handleSubmitChallenge = (
    suspectId: string,
    statementId: string,
    clueId: string,
  ) => {
    const result = challengeStatementWithClue(
      state,
      suspectId,
      statementId,
      clueId,
    );
    setState(result.nextState);
    if (result.matched) {
      soundFX.playContradiction();
      triggerFlash('crimson');
    } else {
      soundFX.playPenalty();
      triggerShake();
      if (result.nextState.outcome === 'defeat') {
        soundFX.playDefeat();
      }
    }
  };

  const handleSendQuestion = async (suspectId: string, rawMessage: string) => {
    setChatError(null);

    if (state.pendingAccusationSuspectId) {
      const outcome = evaluateReconstructionExplanation(state, rawMessage);
      const userTurn: InterrogationTurn = {
        id: `d-${Date.now()}`,
        sender: 'detective',
        text: rawMessage,
      };
      const sysTurn: InterrogationTurn = {
        id: `sys-${Date.now() + 1}`,
        sender: 'system',
        text: outcome.reason,
        tone: outcome.isCorrect ? 'success' : 'warning',
      };
      setState({
        ...outcome.nextState,
        suspectChats: {
          ...outcome.nextState.suspectChats,
          [suspectId]: [
            ...(outcome.nextState.suspectChats[suspectId] ?? []),
            userTurn,
            sysTurn,
          ],
        },
      });
      if (outcome.isCorrect) {
        soundFX.playVictory();
      } else {
        soundFX.playPenalty();
        triggerShake();
        if (outcome.nextState.outcome === 'defeat') {
          soundFX.playDefeat();
        }
      }
      return;
    }

    const inspectMatch = parseInspectionCommand(rawMessage, activeCase);
    if (inspectMatch) {
      const userTurn: InterrogationTurn = {
        id: `d-${Date.now()}`,
        sender: 'detective',
        text: rawMessage,
      };

      if (inspectMatch.type === 'vague') {
        soundFX.playClick();
        const sysTurn: InterrogationTurn = {
          id: `sys-${Date.now() + 1}`,
          sender: 'system',
          tone: 'info',
          text: 'التفتيش العام ده مش هينفع هنا يا باشا — تحب تفتش إيه في المكان بالظبط؟ حدد أوضة أو حاجة معينة، أو افتح تبويب «مسرح الجريمة».',
        };
        setState((prev) => ({
          ...prev,
          lastFeedback: {
            type: 'info',
            message: 'حدد المكان أو الحاجة اللي عايز تفتشها بالظبط.',
            timestamp: Date.now(),
          },
          suspectChats: {
            ...prev.suspectChats,
            [suspectId]: [...(prev.suspectChats[suspectId] ?? []), userTurn, sysTurn],
          },
        }));
        return;
      }

      const collectedState = collectClue(state, inspectMatch.clue.id);
      soundFX.playClueCollect();
      triggerFlash('gold');
      const sysTurn: InterrogationTurn = {
        id: `sys-${Date.now() + 1}`,
        sender: 'system',
        tone: 'success',
        text: `نتيجة فحص «${inspectMatch.clue.title}»: ${inspectMatch.clue.initialObservation}`,
      };
      setState({
        ...collectedState,
        suspectChats: {
          ...collectedState.suspectChats,
          [suspectId]: [
            ...(collectedState.suspectChats[suspectId] ?? []),
            userTurn,
            sysTurn,
          ],
        },
      });
      return;
    }

    const accusation = parseAccusationCommand(rawMessage, activeCase);

    if (accusation) {
      if (!accusation.matchedSuspect) {
        setChatError('حدد اسم المشتبه فيه بوضوح لما تقول «أتهم [الاسم]».');
        return;
      }
      const outcome = evaluateFreeTextAccusation(
        state,
        accusation.matchedSuspect.id,
        accusation.evidenceText,
      );
      const userTurn: InterrogationTurn = {
        id: `d-${Date.now()}`,
        sender: 'detective',
        text: rawMessage,
      };
      const sysTurn: InterrogationTurn = {
        id: `sys-${Date.now() + 1}`,
        sender: 'system',
        text: outcome.reason,
        tone: outcome.isCorrect
          ? 'success'
          : outcome.requiresExplanation
            ? 'info'
            : 'warning',
      };
      setState({
        ...outcome.nextState,
        suspectChats: {
          ...outcome.nextState.suspectChats,
          [suspectId]: [
            ...(outcome.nextState.suspectChats[suspectId] ?? []),
            userTurn,
            sysTurn,
          ],
        },
      });
      if (outcome.isCorrect) {
        soundFX.playVictory();
      } else if (!outcome.requiresExplanation) {
        soundFX.playPenalty();
        triggerShake();
        if (outcome.nextState.outcome === 'defeat') {
          soundFX.playDefeat();
        }
      } else {
        soundFX.playClick();
      }
      return;
    }

    const userTurn: InterrogationTurn = {
      id: `d-${Date.now()}`,
      sender: 'detective',
      text: rawMessage,
    };

    const prevHistory = state.suspectChats[suspectId] ?? [];
    setState((prev) => ({
      ...prev,
      suspectChats: {
        ...prev.suspectChats,
        [suspectId]: [...(prev.suspectChats[suspectId] ?? []), userTurn],
      },
    }));

    setIsAsking(true);
    soundFX.playClick();

    try {
      const response = await fetch('/api/interrogate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          caseId: activeCase.id,
          suspectId,
          message: rawMessage,
          history: prevHistory,
          collectedClueIds: state.collectedClueIds,
        }),
      });

      const rawBody = await response.text();
      let data: {
        reply?: string;
        demeanor?: 'calm' | 'nervous' | 'defensive';
        error?: string;
      } = {};
      try {
        data = JSON.parse(rawBody);
      } catch {
        throw new Error('حصل مشكلة في الاتصال بمحرك التحقيق، جرب تاني.');
      }

      if (!response.ok || !data.reply) {
        throw new Error(data.error || 'معرفناش نجيب رد من المشتبه فيه، جرب تاني.');
      }

      const suspectTurn: InterrogationTurn = {
        id: `s-${Date.now()}`,
        sender: 'suspect',
        text: data.reply,
        demeanor: data.demeanor,
      };

      setState((prev) => ({
        ...prev,
        suspectChats: {
          ...prev.suspectChats,
          [suspectId]: [...(prev.suspectChats[suspectId] ?? []), suspectTurn],
        },
        suspectMoods: {
          ...prev.suspectMoods,
          [suspectId]:
            data.demeanor === 'nervous' ? 'caught' : prev.suspectMoods[suspectId] ?? 'calm',
        },
      }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'حدث خطأ أثناء الاتصال بالمحرك.';
      setChatError(msg);
      soundFX.playPenalty();
    } finally {
      setIsAsking(false);
    }
  };

  const handleSubmitAccusation = (submission: AccusationSubmission) => {
    const outcome = submitFinalAccusation(state, submission);
    setState(outcome.nextState);
    if (outcome.isCorrect) {
      soundFX.playVictory();
      setShowAccuseModal(false);
      setAccuseError(null);
    } else {
      soundFX.playPenalty();
      triggerShake();
      setAccuseError(outcome.reason);
      if (outcome.nextState.outcome === 'defeat') {
        setShowAccuseModal(false);
        soundFX.playDefeat();
      }
    }
  };

  const handleTabSwitch = (tab: PlayTab) => {
    soundFX.playClick();
    setChatError(null);
    setState((prev) => ({
      ...prev,
      activeTab: tab,
      activeChallengeStatementId: null,
    }));
  };

  if (state.phase === 'title') {
    return (
      <TitleScreen
        selectedCaseId={selectedCaseId}
        onSelectCase={(id) => {
          soundFX.playClick();
          setSelectedCaseId(id);
        }}
        onStart={() => startCase(selectedCaseId)}
      />
    );
  }

  return (
    <div
      className={`min-h-screen w-full bg-[#0E1116] text-[#F3EFE6] flex flex-col relative ${
        shakeBoard ? 'animate-subtle-shake' : ''
      }`}
    >
      {flashTone && (
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 z-40 animate-noir-flash ${
            flashTone === 'crimson'
              ? 'bg-radial from-transparent to-[#C94A4A]/25'
              : 'bg-radial from-transparent to-[#D99B26]/20'
          }`}
        />
      )}

      <TopHud
        activeCase={activeCase}
        state={state}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        onHint={handleHint}
        onPause={() => setState((prev) => ({ ...prev, phase: 'paused' }))}
        onOpenAccuse={() => {
          setAccuseError(null);
          setShowAccuseModal(true);
        }}
      />

      <div className="w-full border-b border-[#222834] bg-[#11151D] px-4 sm:px-6 py-2">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="أقسام التحقيق"
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#171C26] border border-[#282F3D]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={state.activeTab === 'suspects'}
              onClick={() => handleTabSwitch('suspects')}
              className={`px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                state.activeTab === 'suspects'
                  ? 'bg-[#D99B26] text-[#0E1116]'
                  : 'text-[#B9B3A9] hover:text-[#F3EFE6]'
              }`}
            >
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              <span>المشتبهون ({activeCase.suspects.length})</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={state.activeTab === 'scene'}
              onClick={() => handleTabSwitch('scene')}
              className={`px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                state.activeTab === 'scene'
                  ? 'bg-[#D99B26] text-[#0E1116]'
                  : 'text-[#B9B3A9] hover:text-[#F3EFE6]'
              }`}
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span>مسرح الجريمة</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={state.activeTab === 'board'}
              onClick={() => handleTabSwitch('board')}
              className={`px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                state.activeTab === 'board'
                  ? 'bg-[#D99B26] text-[#0E1116]'
                  : 'text-[#B9B3A9] hover:text-[#F3EFE6]'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" aria-hidden="true" />
              <span>لوحة الاستنتاج</span>
            </button>
          </div>

          {state.lastFeedback && (
            <div
              role="status"
              aria-live="polite"
              className={`text-xs font-medium px-3 py-1.5 rounded-md border ${
                state.lastFeedback.type === 'success'
                  ? 'border-[#2E9E6B]/50 bg-[#12271E] text-[#6EE7B7]'
                  : state.lastFeedback.type === 'error'
                    ? 'border-[#C94A4A]/50 bg-[#271417] text-[#FCA5A5]'
                    : 'border-[#3B82F6]/45 bg-[#121D33] text-[#BFDBFE]'
              }`}
            >
              {state.lastFeedback.message}
            </div>
          )}
        </div>
      </div>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-5">
        {state.activeTab === 'scene' && (
          <CrimeSceneView
            activeCase={activeCase}
            state={state}
            onSelectClue={(clueId) => {
              soundFX.playClick();
              setState((prev) => ({ ...prev, selectedClueId: clueId }));
            }}
            onCollectClue={handleCollectClue}
            onAnalyzeUv={handleAnalyzeUv}
          />
        )}

        {state.activeTab === 'suspects' && (
          <div className="space-y-4">
            <p className="text-xs sm:text-sm text-[#C7C0B5] leading-relaxed px-1">
              {activeCase.briefing}
            </p>
            <InterrogationView
              activeCase={activeCase}
              state={state}
              isAsking={isAsking}
              chatError={chatError}
              onSelectSuspect={(suspectId) => {
                soundFX.playClick();
                setChatError(null);
                setState((prev) => ({ ...prev, selectedSuspectId: suspectId }));
              }}
              onToggleCleared={(suspectId) => {
                soundFX.playClick();
                setState((prev) => toggleSuspectCleared(prev, suspectId));
              }}
              onStartChallenge={(statementId) => {
                soundFX.playClick();
                setState((prev) => ({
                  ...prev,
                  activeChallengeStatementId: statementId,
                }));
              }}
              onSubmitChallenge={handleSubmitChallenge}
              onSendQuestion={handleSendQuestion}
              onGoToScene={() => handleTabSwitch('scene')}
            />
          </div>
        )}

        {state.activeTab === 'board' && (
          <DeductionBoardView
            activeCase={activeCase}
            state={state}
            onInspectClueInScene={(clueId) => {
              soundFX.playClick();
              setState((prev) => ({
                ...prev,
                activeTab: 'scene',
                selectedClueId: clueId,
              }));
            }}
            onAnalyzeUv={handleAnalyzeUv}
            onInspectSuspect={(suspectId) => {
              soundFX.playClick();
              setState((prev) => ({
                ...prev,
                activeTab: 'suspects',
                selectedSuspectId: suspectId,
              }));
            }}
            onOpenAccuse={() => {
              setAccuseError(null);
              setShowAccuseModal(true);
            }}
          />
        )}
      </main>

      {showAccuseModal && state.phase === 'playing' && (
        <AccusationModal
          activeCase={activeCase}
          state={state}
          errorMsg={accuseError}
          onClose={() => setShowAccuseModal(false)}
          onSubmit={handleSubmitAccusation}
          onGoToScene={() => {
            setShowAccuseModal(false);
            handleTabSwitch('scene');
          }}
        />
      )}

      {state.phase === 'paused' && (
        <PauseModal
          activeCase={activeCase}
          state={state}
          onResume={() => {
            soundFX.playClick();
            setState((prev) => ({ ...prev, phase: 'playing' }));
          }}
          onRestart={() => startCase(activeCase.id)}
          onTitle={() => {
            soundFX.playClick();
            setState(createInitialState(selectedCaseId, 'title'));
          }}
        />
      )}

      {state.phase === 'gameover' && (
        <GameOverModal
          activeCase={activeCase}
          state={state}
          onPlayAgain={() => startCase(activeCase.id)}
          onNextCase={(nextId) => startCase(nextId)}
          onTitle={() => {
            soundFX.playClick();
            setState(createInitialState(selectedCaseId, 'title'));
          }}
        />
      )}
    </div>
  );
}
