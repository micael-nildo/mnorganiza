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
  filterSubtasks,
  isMicaelAssignee,
  calcTimeSpanHours,
  buildDefaultMicaelTimeLogs,
  aggregateMicaelWorkedHours,
  formatFirebaseAuthError,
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

test('filterSubtasks filters by search, status, assignee, pillar, taskId and date range', () => {
  const tasks = new Map([
    [
      't1',
      {
        id: 't1',
        eapCode: '5.1',
        pillar: 'Engenharia' as const,
        subtopic: 'Aeronave RC',
        title: 'Projeto Aerodinâmico',
        description: '',
        startDate: '2027-01-01',
        endDate: '2027-02-01',
        startTime: '08:00',
        endTime: '10:00',
        status: 'Em andamento' as const,
        progress: 50,
        assigneeName: 'Micael Nildo',
        deliverableCode: '',
        dependencyCode: '',
        tags: [],
      },
    ],
    [
      't2',
      {
        id: 't2',
        eapCode: '2.1',
        pillar: 'Estudo' as const,
        subtopic: 'ITA',
        title: 'Simulado Física',
        description: '',
        startDate: '2027-03-01',
        endDate: '2027-03-10',
        startTime: '14:00',
        endTime: '17:00',
        status: 'Não iniciado' as const,
        progress: 0,
        assigneeName: 'Nome 1',
        deliverableCode: '',
        dependencyCode: '',
        tags: [],
      },
    ],
  ]);

  const subs = [
    {
      id: 's1',
      taskId: 't1',
      title: 'Simulação XFLR5 da asa',
      isCompleted: true,
      assigneeName: 'Micael Nildo',
      startDate: '2027-01-05',
      endDate: '2027-01-12',
      startTime: '08:00',
      endTime: '10:00',
      orderIndex: 0,
    },
    {
      id: 's2',
      taskId: 't1',
      title: 'Corte laser das nervuras',
      isCompleted: false,
      assigneeName: 'Nome 1',
      startDate: '2027-01-15',
      endDate: '2027-01-25',
      startTime: '14:00',
      endTime: '17:00',
      orderIndex: 1,
    },
    {
      id: 's3',
      taskId: 't2',
      title: 'Resolver prova ITA 2024',
      isCompleted: false,
      assigneeName: 'Micael Nildo',
      startDate: '2027-03-02',
      endDate: '2027-03-05',
      startTime: '14:00',
      endTime: '17:00',
      orderIndex: 0,
    },
  ];

  assert.equal(filterSubtasks(subs, tasks, {}).length, 3);
  assert.deepEqual(
    filterSubtasks(subs, tasks, { status: 'completed' }).map((s) => s.id),
    ['s1'],
  );
  assert.deepEqual(
    filterSubtasks(subs, tasks, { status: 'pending', assignee: 'Nome 1' }).map((s) => s.id),
    ['s2'],
  );
  assert.deepEqual(
    filterSubtasks(subs, tasks, { pillar: 'Engenharia', search: 'nervuras' }).map((s) => s.id),
    ['s2'],
  );
  assert.deepEqual(
    filterSubtasks(subs, tasks, { search: 'ITA' }).map((s) => s.id),
    ['s3'],
  );
  assert.deepEqual(
    filterSubtasks(subs, tasks, { taskId: 't1', dateFrom: '2027-01-14', dateTo: '2027-01-31' }).map((s) => s.id),
    ['s2'],
  );
});

import {
  normalizeModuleOrder,
  deriveFlashcardDecks,
  exportDecksToJson,
  exportCardsToCsv,
  parseImportedDecksAndCards,
  exportTasksToJson,
  parseImportedTasks,
  applyGlobalTextReplace,
  buildVehicleThreeMonthSchedule,
  buildAnimationOneMonthSchedule,
} from './mnLogic';
import { createEmptyWorkspace } from '../data/seedData';

test('normalizeModuleOrder preserves custom order, deduplicates, and appends missing modules', () => {
  const custom = normalizeModuleOrder(['configuracoes', 'estudos', 'configuracoes', 'engenharia']);
  assert.equal(custom[0], 'configuracoes');
  assert.equal(custom[1], 'estudos');
  assert.equal(custom[2], 'engenharia');
  assert.equal(custom.length, 15);
  assert.equal(new Set(custom).size, 15);
});

test('Flashcard decks & cards JSON/CSV export and import roundtrip cleanly', () => {
  const cards = [
    {
      id: 'fc-1',
      deckName: 'ITA · Física',
      cardType: 'latex' as const,
      frontText: 'Qual a lei de Gauss?',
      backText: '$$\\Phi = q/\\varepsilon_0$$',
      fsrsStability: 2,
      fsrsDifficulty: 5,
      reps: 1,
      lapses: 0,
      nextReviewAt: '2026-12-15',
      lastReviewAt: '',
    },
  ];
  const decks = deriveFlashcardDecks(cards, [{ id: 'd1', name: 'ITA · Física', colorHex: '#6366F1', description: 'Física ITA' }]);
  assert.equal(decks.length, 1);

  const json = exportDecksToJson(decks, cards);
  const impJson = parseImportedDecksAndCards(json, 'baralhos.json');
  assert.equal(impJson.error, undefined);
  assert.equal(impJson.decks.length, 1);
  assert.equal(impJson.flashcards.length, 1);
  assert.equal(impJson.flashcards[0].deckName, 'ITA · Física');

  const csv = exportCardsToCsv(cards);
  const impCsv = parseImportedDecksAndCards(csv, 'cartoes.csv');
  assert.equal(impCsv.error, undefined);
  assert.equal(impCsv.flashcards.length, 1);
  assert.equal(impCsv.flashcards[0].frontText, 'Qual a lei de Gauss?');
});

test('Schedule tasks JSON and CSV export/import preserve tasks and linked subtasks', () => {
  const tasks = [
    {
      id: 't-orig-1',
      eapCode: '5.1',
      pillar: 'Engenharia',
      subtopic: 'Satélite',
      title: 'Integração FlatSat',
      description: 'Bancada',
      startDate: '2027-04-01',
      endDate: '2027-04-15',
      startTime: '19:00',
      endTime: '21:00',
      status: 'Em andamento' as const,
      progress: 40,
      assigneeName: 'Micael Nildo',
      deliverableCode: 'SAT-1',
      dependencyCode: '',
      tags: [],
    },
  ];
  const subs = [
    {
      id: 's-orig-1',
      taskId: 't-orig-1',
      title: 'Testar barramento I2C',
      isCompleted: true,
      assigneeName: 'Micael Nildo',
      startDate: '2027-04-02',
      endDate: '2027-04-05',
      startTime: '19:00',
      endTime: '20:30',
      orderIndex: 0,
    },
  ];

  const json = exportTasksToJson(tasks, subs);
  const impJson = parseImportedTasks(json, 'cronograma.json');
  assert.equal(impJson.error, undefined);
  assert.equal(impJson.tasks.length, 1);
  assert.equal(impJson.subtasks.length, 1);
  assert.equal(impJson.subtasks[0].taskId, impJson.tasks[0].id);

  const csv = 'EAP,Pilar,Subtópico,Título,Início,Fim,Hora Início,Hora Fim,Status,Progresso %,Responsável\n1.1,Planejamento,Rotina,"Revisão Semanal, Domingo",2027-01-03,2027-01-03,18:00,19:00,Em andamento,50,Micael Nildo';
  const impCsv = parseImportedTasks(csv, 'tarefas.csv');
  assert.equal(impCsv.error, undefined);
  assert.equal(impCsv.tasks.length, 1);
  assert.equal(impCsv.tasks[0].title, 'Revisão Semanal, Domingo');
});

test('applyGlobalTextReplace replaces text across selected pages and counts matches accurately', () => {
  const ws = createEmptyWorkspace();
  ws.tasks = [
    {
      id: 't1',
      eapCode: '1.1',
      pillar: 'Engenharia',
      subtopic: 'Satélite',
      title: 'Protótipo Alpha',
      description: '',
      startDate: '2027-01-01',
      endDate: '2027-01-10',
      startTime: '08:00',
      endTime: '10:00',
      status: 'Não iniciado',
      progress: 0,
      assigneeName: 'Micael Nildo',
      deliverableCode: '',
      dependencyCode: '',
      tags: [],
    },
  ];
  ws.alarms = [
    {
      id: 'a1',
      label: 'Revisar Alpha',
      timeHhmm: '08:00',
      repeatDays: [1],
      isEnabled: true,
      soundId: 'chime',
      volume: 80,
      snoozeMin: 5,
      pillarId: 'pillar-engenharia',
      tags: [],
    },
  ];

  const res = applyGlobalTextReplace(ws, 'Alpha', 'Beta', new Set(['cronograma', 'alarmes']), false);
  assert.equal(res.totalReplacements, 2);
  assert.equal(res.byPage.cronograma, 1);
  assert.equal(res.byPage.alarmes, 1);
  assert.equal(res.workspace.tasks[0].title, 'Protótipo Beta');
  assert.equal(res.workspace.alarms[0].label, 'Revisar Beta');
});

test('buildVehicleThreeMonthSchedule builds 90-day 6-phase 12-subtask plan and buildAnimationOneMonthSchedule builds 30-day 4-week 12-subtask plan', () => {
  const vehPlan = buildVehicleThreeMonthSchedule(
    { id: 'veh-sat', vehicleType: 'satellite', name: 'Satélite' },
    '2027-04-01',
    '5.4',
  );
  assert.equal(vehPlan.tasks.length, 6);
  assert.equal(vehPlan.subtasks.length, 12);
  assert.equal(vehPlan.tasks[0].startDate, '2027-04-01');
  assert.equal(vehPlan.tasks[5].endDate, '2027-06-29'); // 90 days inclusive (0..89)
  assert.equal(calcDurationDays(vehPlan.tasks[0].startDate, vehPlan.tasks[5].endDate), 90);

  const animPlan = buildAnimationOneMonthSchedule('2027-01-04');
  assert.equal(animPlan.tasks.length, 4);
  assert.equal(animPlan.subtasks.length, 12);
  assert.equal(animPlan.tasks[0].startDate, '2027-01-04');
  assert.equal(animPlan.tasks[3].endDate, '2027-02-02'); // 30 days inclusive (0..29)
  assert.equal(calcDurationDays(animPlan.tasks[0].startDate, animPlan.tasks[3].endDate), 30);
});

test('aggregateMicaelWorkedHours computes day/week/month/year/total and tag/organization/product breakdowns', () => {
  assert.equal(isMicaelAssignee('Micael Nildo'), true);
  assert.equal(isMicaelAssignee('Nome 1'), false);
  assert.equal(calcTimeSpanHours('08:30', '11:00'), 2.5);

  const logs = [
    { id: 'l1', date: '2026-12-15', hours: 3.5, tag: 'CAD 3D', organization: 'Equipe Carro', product: 'Carro' },
    { id: 'l2', date: '2026-12-15', hours: 1.5, tag: 'Gestão', organization: 'Empresa MN', product: 'MN Organiza' },
    { id: 'l3', date: '2026-12-14', hours: 4.0, tag: 'CAD 3D', organization: 'Equipe Carro', product: 'Carro' },
    { id: 'l4', date: '2026-12-02', hours: 5.0, tag: 'Simulação', organization: 'Equipe Foguete', product: 'Foguete' },
    { id: 'l5', date: '2026-09-10', hours: 6.0, tag: 'Eletrônica', organization: 'Laboratório Satélite', product: 'Satélite' },
    { id: 'l6', date: '2025-11-20', hours: 10.0, tag: 'Engenharia', organization: 'Equipe Aeronave RC', product: 'Aeronave RC' },
  ];

  const res = aggregateMicaelWorkedHours({
    timeLogs: logs,
    tasks: [],
    subtasks: [],
    includeSchedule: false,
    referenceDate: '2026-12-15',
  });

  assert.equal(res.totals.todayHours, 5.0);
  assert.equal(res.totals.weekHours, 9.0); // Dec 14 (Mon) + Dec 15 (Tue)
  assert.equal(res.totals.monthHours, 14.0); // Dec 02 + Dec 14 + Dec 15
  assert.equal(res.totals.yearHours, 20.0); // All 2026 entries
  assert.equal(res.totals.allTimeHours, 30.0); // 2025 + 2026
  assert.equal(res.byYear.length, 2);
  assert.equal(res.byTag[0].name, 'Engenharia');
  assert.equal(res.byTag[0].hours, 10.0);
  assert.equal(res.byOrganization.find((o) => o.name === 'Equipe Carro')?.hours, 7.5);
  assert.equal(res.byProduct.find((p) => p.name === 'Carro')?.hours, 7.5);

  // Filter by product
  const filtered = aggregateMicaelWorkedHours({
    timeLogs: logs,
    tasks: [],
    subtasks: [],
    includeSchedule: false,
    referenceDate: '2026-12-15',
    filterProduct: 'Carro',
  });
  assert.equal(filtered.totals.allTimeHours, 7.5);
  assert.equal(filtered.totals.todayHours, 3.5);

  // Default seed builder produces non-empty buckets across all granularities
  const seeded = buildDefaultMicaelTimeLogs('2026-12-15');
  const seededRes = aggregateMicaelWorkedHours({
    timeLogs: seeded,
    tasks: [],
    subtasks: [],
    includeSchedule: false,
    referenceDate: '2026-12-15',
  });
  assert.ok(seededRes.totals.todayHours > 0);
  assert.ok(seededRes.totals.weekHours >= seededRes.totals.todayHours);
  assert.ok(seededRes.totals.monthHours >= seededRes.totals.weekHours);
  assert.ok(seededRes.totals.yearHours >= seededRes.totals.monthHours);
  assert.ok(seededRes.totals.allTimeHours > seededRes.totals.yearHours);
  assert.ok(seededRes.byTag.length >= 5);
  assert.ok(seededRes.byOrganization.length >= 5);
  assert.ok(seededRes.byProduct.length >= 5);
});

test('formatFirebaseAuthError maps common Firebase Auth codes to clear Portuguese messages', () => {
  assert.match(formatFirebaseAuthError({ code: 'auth/popup-blocked' }), /bloqueou o pop-up/i);
  assert.match(formatFirebaseAuthError({ code: 'auth/popup-closed-by-user' }), /fechada antes de concluir/i);
  assert.match(formatFirebaseAuthError({ code: 'auth/unauthorized-domain' }), /não está autorizado/i);
  assert.match(formatFirebaseAuthError(new Error('auth/network-request-failed')), /Falha de conexão/i);
});


