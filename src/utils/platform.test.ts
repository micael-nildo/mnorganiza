import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calcDurationDays,
  calcHoursPerDay,
  calcTaskMetrics,
  calcWeeklyFreeMargin,
} from './scheduleMath';
import {
  computeFsrsReview,
  formatClozeFront,
  formatClozeBack,
  buildFlashcardFromMistake,
} from './fsrs';
import {
  calcRcPlaneSpecs,
  calcMotoGeometry,
  calcRocketSpecs,
  calcCubeSatBudgets,
  calcMifflinGet,
  calcCmvRecipe,
  calcExamScore,
} from './engineeringCalc';

test('scheduleMath computes duration, hours/day, total hours and weekly margin', () => {
  assert.equal(calcDurationDays('2026-12-15', '2026-12-24'), 10);
  assert.equal(calcHoursPerDay('08:00', '11:30'), 3.5);
  const metrics = calcTaskMetrics({
    startDate: '2026-12-15',
    endDate: '2026-12-24',
    startTime: '08:00',
    endTime: '11:30',
    progress: 50,
  });
  assert.equal(metrics.totalHours, 35);
  assert.equal(metrics.executedHours, 17.5);

  const margin = calcWeeklyFreeMargin(
    [
      {
        id: 't1',
        eapCode: '1.1',
        pillar: 'Planejamento',
        subtopic: 'OKR',
        title: 'Planejamento',
        description: '',
        startDate: '2026-12-14',
        endDate: '2026-12-20',
        startTime: '08:00',
        endTime: '12:00',
        status: 'Em andamento',
        progress: 20,
        assigneeName: 'Titular',
        deliverableCode: 'IMG-1.1',
        dependencyCode: '',
        tags: [],
      },
    ],
    '2026-12-14',
    112,
  );
  assert.equal(margin.scheduledHours, 28);
  assert.equal(margin.freeMarginPct, 75);
  assert.equal(margin.meetsTarget, true);
});

test('FSRS schedules reviews cleanly and converts mistakes in 1 click', () => {
  const firstGood = computeFsrsReview(
    { fsrsStability: 0.5, fsrsDifficulty: 5, reps: 0, lapses: 0 },
    3,
    0.9,
    '2026-12-15',
  );
  assert.equal(firstGood.intervalDays, 3);
  assert.equal(firstGood.nextReviewAt, '2026-12-18');

  const lapse = computeFsrsReview(
    { fsrsStability: 10, fsrsDifficulty: 5, reps: 4, lapses: 0 },
    1,
    0.9,
    '2026-12-15',
  );
  assert.equal(lapse.intervalDays, 1);
  assert.ok(lapse.stability < 4);

  assert.equal(formatClozeFront('A segunda lei é {{c1::F = ma}}.'), 'A segunda lei é [ ... ].');
  assert.equal(formatClozeBack('A segunda lei é {{c1::F = ma}}.'), 'A segunda lei é F = ma.');

  const card = buildFlashcardFromMistake(
    {
      id: 'm1',
      date: '2026-12-15',
      origin: 'ITA',
      subject: 'Física',
      topic: 'Eletromagnetismo',
      questionText: 'Calcule o fluxo magnético',
      myAnswer: 'B*A',
      correctAnswer: 'B*A*cos(theta)',
      rootCause: 'Lacuna Conceitual',
      resolutionLatex: '\\Phi = \\vec{B} \\cdot \\vec{A} = BA\\cos\\theta',
      correctionRule: 'Sempre projetar B na normal da superfície.',
      status: 'Aberto',
    },
    '2026-12-15',
  );
  assert.equal(card.cardType, 'latex');
  assert.equal(card.nextReviewAt, '2026-12-15');
  assert.ok(card.backText.includes('Sempre projetar B'));
});

test('Engineering, Nutrition, CMV and Exam calculators return accurate values', () => {
  const rc = calcRcPlaneSpecs({
    wingspanCm: 140,
    rootChordCm: 24,
    tipChordCm: 18,
    weightGrams: 1200,
    batteryCellsS: 3,
    motorKv: 1100,
    tailArmCm: 62,
  });
  assert.ok(rc.wingAreaDm2 > 29 && rc.wingAreaDm2 < 30);
  assert.ok(rc.cg25Cm > 5 && rc.cg25Cm < 6);
  assert.equal(rc.tailRuleOk, true);

  const moto = calcMotoGeometry({
    rakeDeg: 24,
    tireRadiusMm: 310,
    forkOffsetMm: 35,
    wheelbaseMm: 1410,
    frontSuspensionTravelMm: 120,
    frontWeightPct: 50,
  });
  assert.equal(moto.rakeOk, true);
  assert.equal(moto.trailOk, true);
  assert.equal(moto.targetSagMm, 36);

  const rocket = calcRocketSpecs({
    diameterIn: 4,
    lengthIn: 96,
    ofRatio: 2.1,
    totalImpulseNs: 5000,
    thrustLbf: 250,
    cgFromNoseIn: 56,
    cpFromNoseIn: 64,
    meopPsi: 750,
  });
  assert.equal(rocket.stabilityCalibers, 2);
  assert.equal(rocket.stabilityOk, true);
  assert.equal(rocket.hydroTestPsi, 1125);

  const sat = calcCubeSatBudgets({
    unitsU: 1,
    subsystemMassesG: [250, 220, 180, 310, 190],
    solarGenW: 2.4,
    avgLoadW: 1.7,
    txPowerDbm: 30,
    antennaGainDb: 6,
    pathLossDb: 152,
    rxSensitivityDbm: -125,
  });
  assert.equal(sat.massOk, true);
  assert.equal(sat.powerOk, true);
  assert.equal(sat.linkOk, true);

  const get = calcMifflinGet({
    sex: 'M',
    age: 26,
    weightKg: 76,
    heightCm: 178,
    activityFactor: 1.55,
    proteinPct: 30,
    carbsPct: 45,
    fatPct: 25,
  });
  assert.ok(get.getKcal > 2600 && get.getKcal < 2850);

  const cmv = calcCmvRecipe({
    id: 'r1',
    name: 'Bowl Proteico',
    portions: 1,
    salePrice: 32,
    category: 'Estrela',
    ingredients: [
      { id: 'i1', name: 'Frango', grossWeightG: 200, correctionFactor: 1.2, unitPricePerKg: 26 },
      { id: 'i2', name: 'Arroz e Vegetais', grossWeightG: 250, correctionFactor: 1.1, unitPricePerKg: 14 },
    ],
  });
  assert.equal(cmv.exceedsAlert, false);

  const cebraspe = calcExamScore({
    totalQuestions: 120,
    correctCount: 90,
    wrongCount: 20,
    cebraspePenalty: true,
  });
  assert.equal(cebraspe.netScore, 70);
});

import {
  detectFolderProvider,
  calcSubtaskProgress,
  cascadeDependentTasks,
  shiftTimeHhmm,
  applyBulkAlarmEdit,
  getNextAlarmCountdown,
  calcProductFinancials,
  calcMicaelWeeklyCommitment,
} from './mnLogic';

test('MN v2.0 logic: folder providers, subtask auto-progress, Gantt cascade, bulk alarms, products & Micael hours', () => {
  assert.equal(detectFolderProvider('https://drive.google.com/drive/folders/123').provider, 'google_drive');
  assert.equal(detectFolderProvider('https://github.com/micael/mojave').provider, 'github');
  assert.equal(detectFolderProvider('https://www.figma.com/file/abc').provider, 'figma');
  assert.equal(detectFolderProvider('C:\\Projetos\\Casa3D').provider, 'local');

  const subProg = calcSubtaskProgress(
    [
      { id: 's1', taskId: 't1', title: 'A', isCompleted: true, assigneeName: 'Micael', orderIndex: 0 },
      { id: 's2', taskId: 't1', title: 'B', isCompleted: true, assigneeName: 'Micael', orderIndex: 1 },
      { id: 's3', taskId: 't1', title: 'C', isCompleted: false, assigneeName: 'Micael', orderIndex: 2 },
    ],
    't1',
  );
  assert.equal(subProg.done, 2);
  assert.equal(subProg.total, 3);
  assert.equal(subProg.pct, 67);

  // Gantt FS cascade
  const cascaded = cascadeDependentTasks(
    [
      {
        id: 't1',
        eapCode: '5.1',
        pillar: 'Engenharia',
        subtopic: 'RC',
        title: 'Projeto',
        description: '',
        startDate: '2027-01-01',
        endDate: '2027-01-20',
        startTime: '08:00',
        endTime: '10:00',
        status: 'Em andamento',
        progress: 50,
        assigneeName: 'Micael',
        deliverableCode: '',
        dependencyCode: '',
        tags: [],
      },
      {
        id: 't2',
        eapCode: '5.2',
        pillar: 'Engenharia',
        subtopic: 'RC',
        title: 'Construção',
        description: '',
        startDate: '2027-01-12',
        endDate: '2027-01-22',
        startTime: '08:00',
        endTime: '10:00',
        status: 'Não iniciado',
        progress: 0,
        assigneeName: 'Micael',
        deliverableCode: '',
        dependencyCode: '5.1',
        dependencies: [{ targetTaskId: 't1', type: 'FS' }],
        tags: [],
      },
    ],
    't1',
    10,
    true,
  );
  assert.equal(cascaded[1].startDate, '2027-01-21');
  assert.equal(cascaded[1].endDate, '2027-01-31');

  // Alarm shift wrapping midnight + bulk edit
  assert.equal(shiftTimeHhmm('00:15', -30), '23:45');
  assert.equal(shiftTimeHhmm('23:30', 60), '00:30');
  const bulkAlarms = applyBulkAlarmEdit(
    [
      { id: 'a1', label: 'Treino', timeHhmm: '06:00', repeatDays: [1, 3, 5], isEnabled: true, soundId: 'chime', volume: 80, snoozeMin: 10, pillarId: 'pillar-planejamento', tags: [] },
      { id: 'a2', label: 'FSRS', timeHhmm: '08:00', repeatDays: [1, 2, 3, 4, 5], isEnabled: false, soundId: 'chime', volume: 80, snoozeMin: 10, pillarId: 'pillar-estudo', tags: [] },
    ],
    new Set(['a1', 'a2']),
    { applyTimeMode: 'shift', shiftMinutes: -30, applyDaysMode: 'add', days: [6], applyEnabled: true, isEnabled: true },
  );
  assert.equal(bulkAlarms[0].timeHhmm, '05:30');
  assert.equal(bulkAlarms[1].timeHhmm, '07:30');
  assert.deepEqual(bulkAlarms[0].repeatDays, [1, 3, 5, 6]);
  assert.equal(bulkAlarms[1].isEnabled, true);

  const next = getNextAlarmCountdown(bulkAlarms, new Date('2026-12-14T05:00:00'));
  assert.ok(next && next.alarm.id === 'a1' && next.minutesUntil === 30);

  // Product margin & low-margin alert
  const finOk = calcProductFinancials({ directCost: 200, taxPercent: 10, salePrice: 1000, targetMarginPct: 30 });
  assert.equal(finOk.unitProfit, 700);
  assert.equal(finOk.netMarginPct, 70);
  assert.equal(finOk.lowMarginAlert, false);
  const finLow = calcProductFinancials({ directCost: 750, taxPercent: 10, salePrice: 1000, targetMarginPct: 30 });
  assert.equal(finLow.netMarginPct, 15);
  assert.equal(finLow.lowMarginAlert, true);

  // Micael weekly commitment
  const comm = calcMicaelWeeklyCommitment(
    [
      { id: 'o1', name: 'Empresa MN', orgType: 'Empresa', micaelRoles: ['Fundador'], micaelArea: 'Direção', micaelStatus: 'Ativo', startDate: '2026-01-01', endDate: 'Atual', weeklyHours: 24, responsibilities: '', folderUrl: '', pillarId: 'pillar-gestao' },
      { id: 'o2', name: 'Foguete Mojave', orgType: 'Equipe de Engenharia', micaelRoles: ['Líder de Propulsão'], micaelArea: 'Propulsão', micaelStatus: 'Ativo', startDate: '2026-02-01', endDate: 'Atual', weeklyHours: 28, responsibilities: '', folderUrl: '', pillarId: 'pillar-engenharia' },
    ],
    48,
  );
  assert.equal(comm.totalHours, 52);
  assert.equal(comm.overloaded, true);
});
