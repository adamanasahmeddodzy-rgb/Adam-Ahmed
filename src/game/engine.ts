import { CASES, CaseDefinition, Clue, Suspect, SuspectStatement } from '../data/cases';

export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';
export type PlayTab = 'scene' | 'suspects' | 'board';

export interface InterrogationTurn {
  id: string;
  sender: 'detective' | 'suspect' | 'system';
  text: string;
  demeanor?: 'calm' | 'nervous' | 'defensive';
  tone?: 'info' | 'warning' | 'success';
}

export interface InvestigationState {
  phase: GamePhase;
  caseId: string;
  activeTab: PlayTab;
  credibility: number;
  maxCredibility: number;
  collectedClueIds: string[];
  uvAnalyzedClueIds: string[];
  exposedStatementIds: string[];
  clearedSuspectIds: string[];
  selectedClueId: string | null;
  selectedSuspectId: string | null;
  activeChallengeStatementId: string | null;
  pendingAccusationSuspectId: string | null;
  suspectChats: Record<string, InterrogationTurn[]>;
  suspectMoods: Record<string, 'calm' | 'caught' | 'cleared'>;
  lastFeedback: {
    type: 'info' | 'success' | 'error';
    message: string;
    timestamp: number;
  } | null;
  outcome: 'none' | 'victory' | 'defeat';
  verdictExplanation: string | null;
  elapsedSeconds: number;
  hintsUsed: number;
}

export const INITIAL_CREDIBILITY = 5;

export function getCaseById(caseId: string): CaseDefinition {
  return CASES.find((c) => c.id === caseId) ?? CASES[0];
}

export function createInitialState(
  caseId: string = CASES[0].id,
  phase: GamePhase = 'title',
): InvestigationState {
  const activeCase = getCaseById(caseId);
  return {
    phase,
    caseId: activeCase.id,
    activeTab: 'suspects',
    credibility: INITIAL_CREDIBILITY,
    maxCredibility: INITIAL_CREDIBILITY,
    collectedClueIds: [],
    uvAnalyzedClueIds: [],
    exposedStatementIds: [],
    clearedSuspectIds: [],
    selectedClueId: null,
    selectedSuspectId: activeCase.suspects[0]?.id ?? null,
    activeChallengeStatementId: null,
    pendingAccusationSuspectId: null,
    suspectChats: {},
    suspectMoods: {},
    lastFeedback: null,
    outcome: 'none',
    verdictExplanation: null,
    elapsedSeconds: 0,
    hintsUsed: 0,
  };
}

export function collectClue(
  state: InvestigationState,
  clueId: string,
): InvestigationState {
  const activeCase = getCaseById(state.caseId);
  const clue = activeCase.clues.find((c) => c.id === clueId);
  if (!clue) return state;

  if (state.collectedClueIds.includes(clueId)) {
    return {
      ...state,
      selectedClueId: clueId,
    };
  }

  return {
    ...state,
    collectedClueIds: [...state.collectedClueIds, clueId],
    selectedClueId: clueId,
    lastFeedback: {
      type: 'success',
      message: `تم جمع الدليل: ${clue.title}`,
      timestamp: Date.now(),
    },
  };
}

export function analyzeClueWithUv(
  state: InvestigationState,
  clueId: string,
): InvestigationState {
  const activeCase = getCaseById(state.caseId);
  const clue = activeCase.clues.find((c) => c.id === clueId);
  if (!clue) return state;

  const nextCollected = state.collectedClueIds.includes(clueId)
    ? state.collectedClueIds
    : [...state.collectedClueIds, clueId];

  if (state.uvAnalyzedClueIds.includes(clueId)) {
    return {
      ...state,
      collectedClueIds: nextCollected,
      selectedClueId: clueId,
    };
  }

  return {
    ...state,
    collectedClueIds: nextCollected,
    uvAnalyzedClueIds: [...state.uvAnalyzedClueIds, clueId],
    selectedClueId: clueId,
    lastFeedback: {
      type: 'info',
      message: `كشف الفحص المخبري تفصيلاً مخفياً في «${clue.title}».`,
      timestamp: Date.now(),
    },
  };
}

export interface ChallengeResult {
  nextState: InvestigationState;
  matched: boolean;
  statement?: SuspectStatement;
  clue?: Clue;
  suspect?: Suspect;
}

export function challengeStatementWithClue(
  state: InvestigationState,
  suspectId: string,
  statementId: string,
  clueId: string,
): ChallengeResult {
  if (state.phase !== 'playing') {
    return { nextState: state, matched: false };
  }

  const activeCase = getCaseById(state.caseId);
  const suspect = activeCase.suspects.find((s) => s.id === suspectId);
  const statement = suspect?.statements.find((st) => st.id === statementId);
  const clue = activeCase.clues.find((c) => c.id === clueId);

  if (!suspect || !statement || !clue) {
    return { nextState: state, matched: false };
  }

  if (!state.collectedClueIds.includes(clueId)) {
    return { nextState: state, matched: false, statement, clue, suspect };
  }

  if (state.exposedStatementIds.includes(statementId)) {
    return {
      nextState: {
        ...state,
        activeChallengeStatementId: null,
        lastFeedback: {
          type: 'info',
          message: 'تم كشف هذا التناقض بالفعل.',
          timestamp: Date.now(),
        },
      },
      matched: true,
      statement,
      clue,
      suspect,
    };
  }

  const isContradiction = statement.contradictedBy.includes(clueId);

  if (isContradiction) {
    return {
      nextState: {
        ...state,
        exposedStatementIds: [...state.exposedStatementIds, statementId],
        activeChallengeStatementId: null,
        lastFeedback: {
          type: 'success',
          message: `تناقض مكشوف! ${suspect.name} تراجع عن إفادته أمام دليل «${clue.title}».`,
          timestamp: Date.now(),
        },
      },
      matched: true,
      statement,
      clue,
      suspect,
    };
  }

  const nextCredibility = Math.max(0, state.credibility - 1);
  const isDefeat = nextCredibility === 0;

  return {
    nextState: {
      ...state,
      credibility: nextCredibility,
      activeChallengeStatementId: isDefeat ? null : state.activeChallengeStatementId,
      phase: isDefeat ? 'gameover' : state.phase,
      outcome: isDefeat ? 'defeat' : state.outcome,
      lastFeedback: {
        type: 'error',
        message: isDefeat
          ? 'نفد رصيد المصداقية التحقيقية! تم سحب ملف القضية.'
          : `الدليل «${clue.title}» لا يناقض هذه الإفادة (-١ مصداقية).`,
        timestamp: Date.now(),
      },
    },
    matched: false,
    statement,
    clue,
    suspect,
  };
}

export function toggleSuspectCleared(
  state: InvestigationState,
  suspectId: string,
): InvestigationState {
  const exists = state.clearedSuspectIds.includes(suspectId);
  return {
    ...state,
    clearedSuspectIds: exists
      ? state.clearedSuspectIds.filter((id) => id !== suspectId)
      : [...state.clearedSuspectIds, suspectId],
  };
}

export type InspectionMatch =
  | { type: 'clue'; clue: Clue }
  | { type: 'vague' };

export function parseInspectionCommand(
  rawInput: string,
  activeCase: CaseDefinition,
): InspectionMatch | null {
  const trimmed = rawInput.trim();
  const isInspectIntent =
    /^(?:أفحص|افحص|فحص|أفتش|افتش|تفتيش|عايز أفحص|عايز افتش|عايز أفتش|ممكن أفحص|ممكن أفتش)(?:\s|$)/i.test(
      trimmed,
    );
  if (!isInspectIntent) return null;

  for (const clue of activeCase.clues) {
    if (clue.inspectKeywords.some((kw) => trimmed.includes(kw))) {
      return { type: 'clue', clue };
    }
  }

  return { type: 'vague' };
}

export interface AccusationSubmission {
  suspectId: string;
  clueId: string;
  motiveId: string;
}

export interface AccusationOutcome {
  nextState: InvestigationState;
  isCorrect: boolean;
  requiresExplanation?: boolean;
  reason: string;
}

export function submitFinalAccusation(
  state: InvestigationState,
  submission: AccusationSubmission,
): AccusationOutcome {
  if (state.phase !== 'playing') {
    return {
      nextState: state,
      isCorrect: false,
      reason: 'التحقيق غير نشط حالياً.',
    };
  }

  const activeCase = getCaseById(state.caseId);
  const rightSuspect = submission.suspectId === activeCase.culpritId;
  const rightClue = activeCase.decisiveClueIds.includes(submission.clueId);
  const rightMotive = submission.motiveId === activeCase.correctMotiveId;

  if (rightSuspect && rightClue && rightMotive) {
    return {
      nextState: {
        ...state,
        phase: 'gameover',
        outcome: 'victory',
        pendingAccusationSuspectId: null,
        verdictExplanation: activeCase.solutionSummary,
        lastFeedback: {
          type: 'success',
          message: 'اتهام سليم! تم إغلاق القضية وتوقيف الجاني الحقيقي.',
          timestamp: Date.now(),
        },
      },
      isCorrect: true,
      reason: activeCase.solutionSummary,
    };
  }

  const nextCredibility = Math.max(0, state.credibility - 1);
  const isDefeat = nextCredibility === 0;

  let errorDetail = 'أحد عناصر الاتهام لا يتطابق مع الأدلة الجنائية.';
  if (!rightSuspect) {
    errorDetail = 'المشتبه به المُتَّهَم بريء أو لديه حجة سليمة (-١ مصداقية).';
  } else if (!rightClue) {
    errorDetail = 'تحديد الجاني وحده لا يكفي — اختر الدليل القاطع الذي يربطه بآلية التنفيذ (-١ مصداقية).';
  } else if (!rightMotive) {
    errorDetail = 'التفسير أو الدافع المختار لا يطابق آلية التنفيذ المثبتة (-١ مصداقية).';
  }

  return {
    nextState: {
      ...state,
      credibility: nextCredibility,
      phase: isDefeat ? 'gameover' : state.phase,
      outcome: isDefeat ? 'defeat' : state.outcome,
      verdictExplanation: isDefeat ? errorDetail : null,
      lastFeedback: {
        type: 'error',
        message: isDefeat ? 'فشل الاتهام ونفد رصيد المصداقية.' : errorDetail,
        timestamp: Date.now(),
      },
    },
    isCorrect: false,
    reason: errorDetail,
  };
}

export function parseAccusationCommand(
  rawInput: string,
  activeCase: CaseDefinition,
): { matchedSuspect: Suspect | null; evidenceText: string } | null {
  const trimmed = rawInput.trim();
  const match = trimmed.match(/^(?:أتهم|اتهم|أتهام|اتهام)\s+(.+)$/i);
  if (!match) return null;

  const rest = match[1].trim();
  let matchedSuspect: Suspect | null = null;

  // 1. Exact full name match first
  for (const s of activeCase.suspects) {
    if (rest.includes(s.name)) {
      matchedSuspect = s;
      break;
    }
  }

  // 2. Meaningful given-name token fallback (ignores titles like د., عم, الرائد, باشا, بيه)
  if (!matchedSuspect) {
    const ignoredTitles = new Set(['د.', 'أ.', 'م.', 'عم', 'الرائد', 'باشا', 'بيه']);
    for (const s of activeCase.suspects) {
      const nameTokens = s.name
        .split(/\s+/)
        .filter((t) => t.length >= 2 && !ignoredTitles.has(t));
      if (nameTokens.some((tok) => rest.includes(tok))) {
        matchedSuspect = s;
        break;
      }
    }
  }

  return {
    matchedSuspect,
    evidenceText: rest,
  };
}

function matchesCaseReconstruction(text: string, activeCase: CaseDefinition): boolean {
  const normalized = text.toLowerCase();
  const acceptedAnyOf = activeCase.reconstructionCriteria?.acceptedAnyOf;
  if (acceptedAnyOf && acceptedAnyOf.length > 0) {
    return acceptedAnyOf.some((ruleSet) =>
      ruleSet.every((group) =>
        group.some((kw) => normalized.includes(kw.toLowerCase())),
      ),
    );
  }
  return (
    normalized.includes('مغناطيس') ||
    (normalized.includes('مزلاج') && normalized.includes('خارج')) ||
    (normalized.includes('قفل') && normalized.includes('خارج'))
  );
}

export function evaluateFreeTextAccusation(
  state: InvestigationState,
  suspectId: string,
  evidenceText: string,
): AccusationOutcome {
  if (state.phase !== 'playing') {
    return {
      nextState: state,
      isCorrect: false,
      reason: 'التحقيق غير نشط حالياً.',
    };
  }

  const activeCase = getCaseById(state.caseId);
  const accused = activeCase.suspects.find((s) => s.id === suspectId);
  if (!accused) {
    return {
      nextState: state,
      isCorrect: false,
      reason: 'لم يتم التعرف على اسم المشتبه به.',
    };
  }

  // If case requires locked-room/scientific reconstruction and player hasn't provided it yet, ask first!
  if (
    activeCase.requiresReconstruction &&
    !matchesCaseReconstruction(evidenceText, activeCase)
  ) {
    const promptMsg =
      activeCase.reconstructionCriteria?.prompt ??
      `استنى قبل ما نعلن الحكم على «${accused.name}»: اشرحلي بالتفصيل الجريمة حصلت إزاي؟`;
    return {
      nextState: {
        ...state,
        pendingAccusationSuspectId: accused.id,
        lastFeedback: {
          type: 'info',
          message:
            activeCase.reconstructionCriteria?.banner ??
            'اشرح الجريمة اتنفذت إزاي بالتفصيل عشان نعلن الحكم.',
          timestamp: Date.now(),
        },
      },
      isCorrect: false,
      requiresExplanation: true,
      reason: promptMsg,
    };
  }

  // Accusing an innocent person triggers immediate loss
  if (suspectId !== activeCase.culpritId) {
    const defeatReason = `اتهام غلط! ${accused.name} بريء ومالوش علاقة بالجريمة. ${accused.motiveNote} وكده المجرم الحقيقي هرب!`;
    return {
      nextState: {
        ...state,
        credibility: 0,
        phase: 'gameover',
        outcome: 'defeat',
        pendingAccusationSuspectId: null,
        verdictExplanation: defeatReason,
        lastFeedback: {
          type: 'error',
          message: defeatReason,
          timestamp: Date.now(),
        },
      },
      isCorrect: false,
      reason: defeatReason,
    };
  }

  const hasCollectedDecisive = state.collectedClueIds.some((id) =>
    activeCase.decisiveClueIds.includes(id),
  );
  const hasExposedCulpritLie = accused.statements.some(
    (st) => st.isCulpritLie && state.exposedStatementIds.includes(st.id),
  );
  const normalized = evidenceText.toLowerCase();
  const keywordSignals = [
    'مفك',
    'زجاج',
    'كسر',
    'جيب',
    'حمام',
    'مكالمة',
    'شبكة',
    'بدلة',
    'خيط',
    'مادة',
    'ترميم',
    'كاميرا',
    'سم',
    'سكرية',
    'سكر',
    'قفاز',
    'جوانتي',
    'سلة',
    'مغناطيس',
    'مزلاج',
    'هاتف',
    'بطارية',
    'موبايل',
    'شاي',
    'تهوية',
    'فتحة',
    'عصا',
    'تلسكوب',
    'حامل',
    'صدغ',
    'ارتطام',
    'عصير',
    'برتقال',
    'كبسول',
    'ضغط',
    'حموض',
    'مزدوج',
    'غاز',
    'جبس',
    'جص',
    'مزيف',
    'ذوب',
    'إذابة',
    'أذاب',
    'مصرف',
    'تأمين',
    'ديون',
    'مراية',
    'مرايه',
    'مرآة',
    'انعكاس',
    'شباك',
    'أشول',
    'شولاء',
    'شمال',
    'يمين',
    'طعنة',
    'دم',
    'ساعة',
    'توقيت',
    'سيرفر',
    'فلاشة',
    'خزنة',
    'ملاحظة',
    'نايم',
    'كافيه',
    'سجل',
  ];
  const citedEvidence = keywordSignals.some((kw) => normalized.includes(kw));

  if (hasCollectedDecisive || hasExposedCulpritLie || citedEvidence) {
    return {
      nextState: {
        ...state,
        phase: 'gameover',
        outcome: 'victory',
        pendingAccusationSuspectId: null,
        verdictExplanation: activeCase.solutionSummary,
        lastFeedback: {
          type: 'success',
          message: `برافو يا حضرة المحقق! اتهامك لـ ${accused.name} كشف الحقيقة كاملة.`,
          timestamp: Date.now(),
        },
      },
      isCorrect: true,
      reason: activeCase.solutionSummary,
    };
  }

  const weakReason =
    'كلامك في محله بس مفيش دليل مادي معاك! فتش مسرح الجريمة الأول أو قول الدليل اللي يثبت كلامك.';
  return {
    nextState: {
      ...state,
      pendingAccusationSuspectId: null,
      credibility: Math.max(1, state.credibility - 1),
      lastFeedback: {
        type: 'error',
        message: weakReason,
        timestamp: Date.now(),
      },
    },
    isCorrect: false,
    reason: weakReason,
  };
}

export function evaluateReconstructionExplanation(
  state: InvestigationState,
  explanationText: string,
): AccusationOutcome {
  const suspectId = state.pendingAccusationSuspectId;
  if (!suspectId) {
    return {
      nextState: state,
      isCorrect: false,
      reason: 'مفيش اتهام معلق دلوقتي.',
    };
  }

  const activeCase = getCaseById(state.caseId);
  const accused = activeCase.suspects.find((s) => s.id === suspectId);

  if (suspectId !== activeCase.culpritId) {
    const defeatReason = `اتهام غلط! ${accused?.name ?? 'الشخص ده'} بريء ملوش علاقة بالجريمة. ${accused?.motiveNote ?? ''}`;
    return {
      nextState: {
        ...state,
        credibility: 0,
        phase: 'gameover',
        outcome: 'defeat',
        pendingAccusationSuspectId: null,
        verdictExplanation: defeatReason,
        lastFeedback: {
          type: 'error',
          message: defeatReason,
          timestamp: Date.now(),
        },
      },
      isCorrect: false,
      reason: defeatReason,
    };
  }

  if (matchesCaseReconstruction(explanationText, activeCase)) {
    return {
      nextState: {
        ...state,
        phase: 'gameover',
        outcome: 'victory',
        pendingAccusationSuspectId: null,
        verdictExplanation: activeCase.solutionSummary,
        lastFeedback: {
          type: 'success',
          message: `تحليل عبقري يا باشا! أثبتّ جريمة ${accused?.name} وكشفت اللغز كله.`,
          timestamp: Date.now(),
        },
      },
      isCorrect: true,
      reason: activeCase.solutionSummary,
    };
  }

  const baseFail =
    activeCase.reconstructionCriteria?.failureReason ??
    'تحديد الجاني لوحده مش كفاية — تفسيرك لطريقة الجريمة مش مظبوط!';
  const wrongMechanismReason = `${baseFail} الحقيقة الكاملة: ${activeCase.solutionSummary}`;
  return {
    nextState: {
      ...state,
      credibility: 0,
      phase: 'gameover',
      outcome: 'defeat',
      pendingAccusationSuspectId: null,
      verdictExplanation: wrongMechanismReason,
      lastFeedback: {
        type: 'error',
        message: 'فشل تفسير لغز القضية!',
        timestamp: Date.now(),
      },
    },
    isCorrect: false,
    reason: wrongMechanismReason,
  };
}

export function getNextHint(state: InvestigationState): {
  hintText: string;
  nextState: InvestigationState;
} {
  const activeCase = getCaseById(state.caseId);

  if (activeCase.noFreeHints) {
    const strictText =
      'لا توجد تلميحات مجانية في القضية الصعبة دي — فتش الأماكن المحددة بدقة وقارن التناقضات بنفسك.';
    return {
      hintText: strictText,
      nextState: {
        ...state,
        lastFeedback: {
          type: 'info',
          message: strictText,
          timestamp: Date.now(),
        },
      },
    };
  }

  const uncollectedClue = activeCase.clues.find(
    (c) => !state.collectedClueIds.includes(c.id),
  );

  let hintText = '';

  if (uncollectedClue) {
    hintText = `توجيه مسرح الجريمة: افحص «${uncollectedClue.title}» عند ${uncollectedClue.locationLabel}.`;
  } else {
    const unanalyzedUv = activeCase.clues.find(
      (c) => !state.uvAnalyzedClueIds.includes(c.id),
    );
    if (unanalyzedUv) {
      hintText = `توجيه مخبري: استخدم الفحص المخبري (UV) على دليل «${unanalyzedUv.title}» لكشف تفصيل خفي.`;
    } else {
      const culprit = activeCase.suspects.find((s) => s.id === activeCase.culpritId);
      const unexposedLie = culprit?.statements.find(
        (st) => st.isCulpritLie && !state.exposedStatementIds.includes(st.id),
      );
      if (culprit && unexposedLie) {
        hintText = `توجيه استجواب: قارن إفادة «${culprit.name}» حول (${unexposedLie.topic}) مع أدلتك المجمعة.`;
      } else {
        hintText = 'اكتملت الصورة الجنائية — افتح نافذة «توجيه الاتهام» أو اكتب «أتهم [الاسم]» مع دليلك.';
      }
    }
  }

  return {
    hintText,
    nextState: {
      ...state,
      hintsUsed: state.hintsUsed + 1,
      lastFeedback: {
        type: 'info',
        message: hintText,
        timestamp: Date.now(),
      },
    },
  };
}

export function getDetectiveRank(state: InvestigationState): string {
  if (state.outcome !== 'victory') return 'قضية معلّقة';
  if (state.credibility >= 5 && state.hintsUsed === 0) return 'محقق أسطوري';
  if (state.credibility >= 3) return 'محقق بارع';
  return 'محقق مثابر';
}

export function formatElapsedClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
