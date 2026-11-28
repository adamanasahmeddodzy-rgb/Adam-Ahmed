import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeClueWithUv,
  challengeStatementWithClue,
  collectClue,
  createInitialState,
  evaluateFreeTextAccusation,
  evaluateReconstructionExplanation,
  formatElapsedClock,
  getCaseById,
  getDetectiveRank,
  getNextHint,
  parseAccusationCommand,
  parseInspectionCommand,
  submitFinalAccusation,
  toggleSuspectCleared,
} from './engine';

test('tamer-caravan requires mirror reflection explanation and catches Engy', () => {
  let state = createInitialState('tamer-caravan', 'playing');
  const activeCase = getCaseById('tamer-caravan');

  const vague = parseInspectionCommand('أفتش الموقع كله', activeCase);
  assert.deepEqual(vague, { type: 'vague' });

  const specific = parseInspectionCommand('أفحص مراية المكياج في الكرفان', activeCase);
  assert.equal(specific?.type, 'clue');

  const parsed = parseAccusationCommand('أتهم إنجي', activeCase);
  assert.equal(parsed?.matchedSuspect?.id, 'tc_engy');

  const pending = evaluateFreeTextAccusation(state, 'tc_engy', 'إنجي');
  assert.equal(pending.requiresExplanation, true);

  state = pending.nextState;
  const win = evaluateReconstructionExplanation(
    state,
    'المراية الضخمة قدام الشباك عكست صورتها فبانت إيدها الشمال كأنها يمين، وفي جوانتي شمال عليه دم في شنطتها',
  );
  assert.equal(win.isCorrect, true);
  assert.equal(win.nextState.outcome, 'victory');
});

test('usb-dst-heist requires DST server-clock explanation and catches Karim', () => {
  let state = createInitialState('usb-dst-heist', 'playing');
  const activeCase = getCaseById('usb-dst-heist');

  const specific = parseInspectionCommand('أفحص سيرفر الكاميرات وسجل التعديلات', activeCase);
  assert.equal(specific?.type, 'clue');

  const parsed = parseAccusationCommand('أتهم كريم', activeCase);
  assert.equal(parsed?.matchedSuspect?.id, 'ud_karim');

  const pending = evaluateFreeTextAccusation(state, 'ud_karim', 'كريم');
  assert.equal(pending.requiresExplanation, true);

  state = pending.nextState;
  const win = evaluateReconstructionExplanation(
    state,
    'غيّر ساعة سيرفر الكاميرات وسرق الفلاشة الساعة 1 قبل ما يروح الكافيه الساعة 2',
  );
  assert.equal(win.isCorrect, true);
  assert.equal(win.nextState.outcome, 'victory');
});

test('studio-assal requires vent/rod and non-suicide explanation before victory', () => {
  let state = createInitialState('studio-assal', 'playing');
  const activeCase = getCaseById('studio-assal');

  const vague = parseInspectionCommand('أفتش الاستوديو كله', activeCase);
  assert.deepEqual(vague, { type: 'vague' });

  const specific = parseInspectionCommand('أفحص فتحة التهوية في غرفة الكنترول', activeCase);
  assert.equal(specific?.type, 'clue');

  const pending = evaluateFreeTextAccusation(state, 'a_hesham', 'هشام');
  assert.equal(pending.requiresExplanation, true);
  assert.equal(pending.nextState.pendingAccusationSuspectId, 'a_hesham');

  state = pending.nextState;
  const win = evaluateReconstructionExplanation(
    state,
    'أطلق النار من فتحة التهوية وأسقط السلاح بعصا تلسكوبية، والرصاصة في الصدغ الأيسر تنفي الانتحار',
  );
  assert.equal(win.isCorrect, true);
  assert.equal(win.nextState.outcome, 'victory');
});

test('prof-adel-chemistry parses honorific name "سلمى" and requires dual-poison explanation', () => {
  let state = createInitialState('prof-adel-chemistry', 'playing');
  const activeCase = getCaseById('prof-adel-chemistry');

  const parsed = parseAccusationCommand('أتهم سلمى', activeCase);
  assert.equal(parsed?.matchedSuspect?.id, 'c_salma');

  const pending = evaluateFreeTextAccusation(state, 'c_salma', 'سلمى');
  assert.equal(pending.requiresExplanation, true);

  state = pending.nextState;
  const win = evaluateReconstructionExplanation(
    state,
    'عصير البرتقال رفع حموضة المعدة وتفاعل مع كبسولة دواء الضغط لإنتاج غاز سام',
  );
  assert.equal(win.isCorrect, true);
  assert.equal(win.nextState.outcome, 'victory');
});

test('mansour-statue requires accusing Mansour Pasha with dissolved plaster explanation', () => {
  let state = createInitialState('mansour-statue', 'playing');
  const activeCase = getCaseById('mansour-statue');

  const parsed = parseAccusationCommand('أتهم منصور', activeCase);
  assert.equal(parsed?.matchedSuspect?.id, 'v_mansour');

  const pending = evaluateFreeTextAccusation(state, 'v_mansour', 'منصور');
  assert.equal(pending.requiresExplanation, true);

  state = pending.nextState;
  const win = evaluateReconstructionExplanation(
    state,
    'استبدل التمثال بنسخة جبس مزيفة وأذابها في الماء الساخن لصرف التأمين',
  );
  assert.equal(win.isCorrect, true);
  assert.equal(win.nextState.outcome, 'victory');
});

test('train-locked-room requires locked-room reconstruction before declaring victory', () => {
  let state = createInitialState('train-locked-room', 'playing');
  const activeCase = getCaseById('train-locked-room');

  // Vague inspection prompts for exact target
  const vague = parseInspectionCommand('أفتش القطار', activeCase);
  assert.deepEqual(vague, { type: 'vague' });

  // Specific inspection matches exact clue
  const specific = parseInspectionCommand('أفحص مقصورة ندى وحقيبتها', activeCase);
  assert.equal(specific?.type, 'clue');
  if (specific?.type === 'clue') {
    assert.equal(specific.clue.id, 't_nada_bag');
  }

  // Accusing Nada without explaining locked door sets pendingAccusationSuspectId
  const pending = evaluateFreeTextAccusation(state, 't_nada', 'ندى');
  assert.equal(pending.requiresExplanation, true);
  assert.equal(pending.nextState.pendingAccusationSuspectId, 't_nada');
  assert.equal(pending.nextState.phase, 'playing');

  // Providing magnet mechanism resolves to victory
  state = pending.nextState;
  const resolved = evaluateReconstructionExplanation(
    state,
    'طعنته في الظلام وأغلقت المزلاج من الخارج بالمغناطيس القوي في حقيبتها وهاتفها 0%',
  );
  assert.equal(resolved.isCorrect, true);
  assert.equal(resolved.nextState.phase, 'gameover');
  assert.equal(resolved.nextState.outcome, 'victory');
});

test('mansouri-poison accuses Dr. Sharif with trash/coffee evidence', () => {
  let state = createInitialState('mansouri-poison', 'playing');
  const win = evaluateFreeTextAccusation(
    state,
    'm_sharif',
    'د. شريف وضع السم في السكرية ورمى القفاز الطبي الأسود في سلة المهملات',
  );
  assert.equal(win.isCorrect, true);
  assert.equal(win.nextState.outcome, 'victory');

  const lose = evaluateFreeTextAccusation(state, 'm_laila', 'ليلى كانت عند الخزنة');
  assert.equal(lose.isCorrect, false);
  assert.equal(lose.nextState.outcome, 'defeat');
});

test('noFreeHints blocks free hints on train-locked-room', () => {
  const state = createInitialState('train-locked-room', 'playing');
  const res = getNextHint(state);
  assert.match(res.hintText, /لا توجد تلميحات مجانية/);
  assert.equal(res.nextState.hintsUsed, 0);
});

test('initial state creates valid playing context with 5 credibility and empty clues', () => {
  const state = createInitialState('diamond-blackout', 'playing');
  assert.equal(state.phase, 'playing');
  assert.equal(state.credibility, 5);
  assert.equal(state.collectedClueIds.length, 0);
  assert.equal(state.outcome, 'none');
});

test('parseAccusationCommand recognizes Egyptian Arabic accusation statements', () => {
  const activeCase = getCaseById('diamond-blackout');
  const parsed = parseAccusationCommand('أتهم كريم لأنه كسر الزجاج بمفك صغير', activeCase);
  assert.ok(parsed);
  assert.equal(parsed.matchedSuspect?.id, 'd_karim');

  const nonAccusation = parseAccusationCommand('كنت فين وقت قطع الكهرباء؟', activeCase);
  assert.equal(nonAccusation, null);
});

test('collectClue adds unique clues and UV analysis auto-collects if needed', () => {
  let state = createInitialState('museum-heist', 'playing');
  state = collectClue(state, 'c1_frame');
  assert.deepEqual(state.collectedClueIds, ['c1_frame']);

  state = analyzeClueWithUv(state, 'c1_ledger');
  assert.equal(state.collectedClueIds.includes('c1_ledger'), true);
  assert.equal(state.uvAnalyzedClueIds.includes('c1_ledger'), true);
});

test('challenging a statement with contradicting clue reveals lie without credibility loss', () => {
  let state = createInitialState('museum-heist', 'playing');
  state = collectClue(state, 'c1_ledger');

  const res = challengeStatementWithClue(state, 's1_nadia', 'st_nadia_2', 'c1_ledger');
  assert.equal(res.matched, true);
  assert.equal(res.nextState.credibility, 5);
  assert.equal(res.nextState.exposedStatementIds.includes('st_nadia_2'), true);
});

test('final accusation succeeds only when culprit, decisive clue, and motive align', () => {
  const activeCase = getCaseById('train-locked-room');
  let state = createInitialState('train-locked-room', 'playing');

  const badAccusation = submitFinalAccusation(state, {
    suspectId: 't_omar',
    clueId: activeCase.decisiveClueIds[0],
    motiveId: activeCase.correctMotiveId,
  });
  assert.equal(badAccusation.isCorrect, false);
  assert.equal(badAccusation.nextState.credibility, 4);

  state = badAccusation.nextState;
  const goodAccusation = submitFinalAccusation(state, {
    suspectId: activeCase.culpritId,
    clueId: activeCase.decisiveClueIds[0],
    motiveId: activeCase.correctMotiveId,
  });
  assert.equal(goodAccusation.isCorrect, true);
  assert.equal(goodAccusation.nextState.outcome, 'victory');
  assert.equal(getDetectiveRank(goodAccusation.nextState), 'محقق بارع');
});

test('toggleSuspectCleared and formatElapsedClock behave deterministically', () => {
  let state = createInitialState('museum-heist', 'playing');
  state = toggleSuspectCleared(state, 's1_layla');
  assert.deepEqual(state.clearedSuspectIds, ['s1_layla']);
  assert.equal(formatElapsedClock(125), '02:05');
});
