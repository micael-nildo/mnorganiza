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
import { createMicaelHoursPdfDocument } from './micaelReportPdf';
import {
  ENEM_LESSON_DIAGRAM_MAP,
  ENEM_SIMULADOS,
  ENEM_WEEKLY_SCHEDULE,
  getAllQuestionsForEnemLesson,
} from '../data/enemStudyExtras';
import {
  CONCURSO_SIMULADOS,
  CONCURSO_STUDY_MODULES,
  CONCURSO_STUDY_SCHEDULE,
  OPEN_CONCURSOS_CATALOG,
} from '../data/concursosData';
import { getDiagramSvgMarkup } from './studyVisualDiagrams';
import {
  analyzeEnemEssayLocal,
  buildVisualSummaryHtml,
  createSummaryPdfDocument,
  estimateEnemTriScore,
} from './studyExport';
import {
  buildMonthGridMonToSun,
  buildYearOverview,
  getMealsForDay,
  getMondayOfWeek,
  getWeekDatesMonToSun,
  getWorkoutsForDay,
  isItaStudyTask,
  moveMealToDayOrTime,
  moveWorkoutToDateOrTime,
  removeItaStudyTasks,
  shiftTaskToDate,
  shiftTaskToTimeSlot,
  WEEKDAYS_PT,
} from './cronogramaHelpers';
import { createSeededWorkspace } from '../data/seedData';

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
      origin: 'Prova',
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
  buildMicaelHoursReportCsv,
  buildMicaelHoursReportFilename,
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
  captureDeletedItemsIntoTrash,
  restoreTrashItemFromWorkspace,
  restoreAllTrashItems,
  permanentlyDeleteTrashItem,
  emptyWorkspaceTrash,
  computeStudyEvolutionStats,
} from './mnLogic';
import { createEmptyWorkspace } from '../data/seedData';
import {
  ENEM_2027_LESSONS,
  ENEM_2027_ESSAY_THEMES,
  ENEM_MEDICINA_PHASES,
  buildEnemMedicinaFlashcards,
  buildDefaultStudySessions,
  buildDefaultStudyPrepConfig,
} from '../data/enemMedicina2027';

test('normalizeModuleOrder preserves custom order, deduplicates, and places resumos_visuais right after estudos', () => {
  const custom = normalizeModuleOrder(['configuracoes', 'estudos', 'configuracoes', 'engenharia']);
  assert.equal(custom[0], 'configuracoes');
  assert.equal(custom[1], 'estudos');
  assert.equal(custom[2], 'resumos_visuais');
  assert.equal(custom[3], 'engenharia');
  assert.equal(custom.indexOf('jogo'), custom.indexOf('produtos') + 1);
  assert.equal(custom.length, 17);
  assert.equal(new Set(custom).size, 17);
  assert.ok(custom.includes('resumos_visuais'));
  assert.ok(custom.includes('jogo'));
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

test('buildMicaelHoursReportCsv and buildMicaelHoursReportFilename build consolidated UTF-8 BOM CSV with metrics and breakdowns', () => {
  assert.equal(buildMicaelHoursReportFilename('csv', '2026-12-17'), 'relatorio-horas-micael-2026-12-17.csv');
  assert.equal(buildMicaelHoursReportFilename('pdf', '2026-12-17'), 'relatorio-horas-micael-2026-12-17.pdf');

  const logs = [
    { id: '1', date: '2026-12-17', hours: 3.5, tag: 'CAD 3D', organization: 'Equipe Carro', product: 'Carro', notes: 'Chassi, suspensão e "FEA"' },
    { id: '2', date: '2026-12-10', hours: 2.0, tag: 'Gestão', organization: 'Empresa MN', product: 'MN Organiza', notes: 'Planejamento' },
  ];
  const analytics = aggregateMicaelWorkedHours({
    timeLogs: logs,
    tasks: [],
    subtasks: [],
    includeSchedule: false,
    referenceDate: '2026-12-17',
  });
  const csv = buildMicaelHoursReportCsv({
    analytics,
    logs,
    workspaceName: 'MN Completo',
    filtersLabel: 'Sem filtros',
    includeSchedule: false,
    generatedAt: '2026-12-17 10:25:00',
  });

  assert.equal(csv.startsWith('\uFEFF'), true);
  assert.match(csv, /RESUMO EXECUTIVO/);
  assert.match(csv, /Hoje \(Dia\),3\.50 h/);
  assert.match(csv, /Total Geral,5\.50 h/);
  assert.match(csv, /HORAS POR ETIQUETA/);
  assert.match(csv, /CAD 3D,3\.50,63\.6%/);
  assert.match(csv, /HORAS POR ORGANIZAÇÃO/);
  assert.match(csv, /Equipe Carro,3\.50,63\.6%/);
  assert.match(csv, /HORAS POR PRODUTO/);
  assert.match(csv, /EVOLUÇÃO POR MÊS/);
  assert.match(csv, /"Chassi, suspensão e ""FEA"""/);
});

test('createMicaelHoursPdfDocument generates a valid compressed multi-section PDF document', () => {
  const logs = buildDefaultMicaelTimeLogs('2026-12-17');
  const analytics = aggregateMicaelWorkedHours({
    timeLogs: logs,
    tasks: [],
    subtasks: [],
    includeSchedule: false,
    referenceDate: '2026-12-17',
  });
  const doc = createMicaelHoursPdfDocument({
    analytics,
    logs,
    workspaceName: 'MN Completo',
    filtersLabel: 'Sem filtros (todos os dados)',
    includeSchedule: false,
    generatedAt: '17/12/2026 10:25',
    referenceDate: '2026-12-17',
  });

  const buffer = Buffer.from(doc.output('arraybuffer'));
  assert.equal(buffer.subarray(0, 5).toString('ascii'), '%PDF-');
  assert.ok(buffer.byteLength > 2000, `Expected PDF > 2000 bytes, got ${buffer.byteLength}`);
  assert.ok(doc.getNumberOfPages() >= 1);
});

test('custom modules integrate with normalizeModuleOrder and Trash Bin captures, restores, and permanently deletes items', () => {
  const customMod = {
    id: 'custom-mod-iot',
    name: 'Laboratório IoT',
    description: 'Sensores e telemetria',
    icon: 'Cpu',
    colorHex: '#06B6D4',
    items: [
      {
        id: 'citem-1',
        title: 'Calibrar IMU MPU-6050',
        content: 'Offsets X/Y/Z',
        tag: 'Hardware',
        done: false,
        updatedAt: '2026-12-17T10:00:00.000Z',
      },
    ],
    createdAt: '2026-12-17T10:00:00.000Z',
  };

  const orderWithCustom = normalizeModuleOrder(['custom-mod-iot', 'dashboard', 'deleted-mod'], [customMod]);
  assert.equal(orderWithCustom[0], 'custom-mod-iot');
  assert.equal(orderWithCustom.includes('deleted-mod'), false);
  assert.equal(orderWithCustom.length, 18);

  const wsPrev = createEmptyWorkspace('ws-trash-test', 'Teste Lixeira');
  wsPrev.customModules = [customMod];
  wsPrev.moduleOrder = orderWithCustom;
  wsPrev.tasks = [
    {
      id: 't-del-1',
      eapCode: '9.1',
      pillar: 'Engenharia',
      subtopic: 'Telemetria',
      title: 'Testar rádio LoRa',
      description: '',
      startDate: '2026-12-17',
      endDate: '2026-12-18',
      startTime: '09:00',
      endTime: '11:00',
      status: 'Em andamento',
      progress: 30,
      assigneeName: 'Micael Nildo',
      deliverableCode: '',
      dependencyCode: '',
      tags: [],
    },
  ];

  // 1. Delete a task + custom module note -> both land in trashItems automatically
  const wsAfterItemDel = captureDeletedItemsIntoTrash(
    wsPrev,
    {
      ...wsPrev,
      tasks: [],
      customModules: [{ ...customMod, items: [] }],
    },
    '2026-12-17T11:00:00.000Z',
  );
  assert.equal(wsAfterItemDel.trashItems?.length, 2);
  assert.ok(wsAfterItemDel.trashItems?.some((t) => t.entityKey === 'tasks' && t.itemId === 't-del-1'));
  assert.ok(wsAfterItemDel.trashItems?.some((t) => t.entityKey === 'customModuleItems' && t.itemId === 'citem-1'));

  // 2. Delete the custom module itself -> captured in trash too
  const wsAfterModDel = captureDeletedItemsIntoTrash(
    wsAfterItemDel,
    {
      ...wsAfterItemDel,
      customModules: [],
      moduleOrder: normalizeModuleOrder(wsAfterItemDel.moduleOrder, []),
    },
    '2026-12-17T11:05:00.000Z',
  );
  assert.equal(wsAfterModDel.trashItems?.length, 3);

  // 3. Restore a single task from trash
  const taskTrash = wsAfterModDel.trashItems!.find((t) => t.itemId === 't-del-1')!;
  const afterRestoreTask = restoreTrashItemFromWorkspace(wsAfterModDel, taskTrash.id);
  assert.equal(afterRestoreTask.workspace.tasks.length, 1);
  assert.equal(afterRestoreTask.workspace.tasks[0].title, 'Testar rádio LoRa');
  assert.equal(afterRestoreTask.workspace.trashItems?.length, 2);

  // 4. Restore all remaining items (custom module + its child note re-attach cleanly)
  const afterRestoreAll = restoreAllTrashItems(afterRestoreTask.workspace);
  assert.equal(afterRestoreAll.count, 2);
  assert.equal(afterRestoreAll.workspace.trashItems?.length, 0);
  assert.equal(afterRestoreAll.workspace.customModules?.length, 1);
  assert.equal(afterRestoreAll.workspace.customModules?.[0].items.length, 1);
  assert.equal(afterRestoreAll.workspace.moduleOrder?.includes('custom-mod-iot'), true);

  // 5. Permanently delete single item and empty trash
  const trashedAgain = captureDeletedItemsIntoTrash(afterRestoreAll.workspace, {
    ...afterRestoreAll.workspace,
    tasks: [],
    customModules: [],
  });
  assert.equal(trashedAgain.trashItems?.length, 2);
  const afterPermOne = permanentlyDeleteTrashItem(trashedAgain, trashedAgain.trashItems![0].id);
  assert.equal(afterPermOne.trashItems?.length, 1);
  const afterEmpty = emptyWorkspaceTrash(afterPermOne);
  assert.equal(afterEmpty.trashItems?.length, 0);
});

test('ENEM 2027 Medicina dataset has 12 complete modules with YouTube lessons, summaries, flashcards, and 5-option ENEM questions', () => {
  assert.equal(ENEM_2027_LESSONS.length, 12);
  assert.equal(ENEM_MEDICINA_PHASES.length, 4);
  assert.ok(ENEM_2027_ESSAY_THEMES.length >= 4);

  for (const lesson of ENEM_2027_LESSONS) {
    assert.ok(lesson.youtubeUrl.startsWith('https://www.youtube.com/'), `Invalid YouTube URL in ${lesson.id}`);
    assert.ok(lesson.summaryPoints.length >= 2, `Missing summary in ${lesson.id}`);
    assert.ok(lesson.flashcards.length >= 1, `Missing flashcards in ${lesson.id}`);
    assert.equal(lesson.question.options.length, 5, `Question must have 5 options A-E in ${lesson.id}`);
    assert.ok(lesson.question.correctIndex >= 0 && lesson.question.correctIndex <= 4);
    assert.ok(lesson.question.explanation.length > 20);
  }

  const cards = buildEnemMedicinaFlashcards();
  assert.ok(cards.length >= 12);
  assert.ok(cards.every((c) => c.deckName === 'ENEM 2027 · Medicina'));
});

test('computeStudyEvolutionStats calculates hours, accuracy, streak, daily series, and Trash captures studyCategories & studySessionLogs', () => {
  const sessions = buildDefaultStudySessions();
  const prepConfig = buildDefaultStudyPrepConfig();
  const stats = computeStudyEvolutionStats({
    sessions,
    syllabusItems: [],
    flashcards: buildEnemMedicinaFlashcards(),
    enemProgress: {
      watchedLessonIds: ['enem-bio-ecologia', 'enem-mat-basica-estatistica', 'enem-qui-estequiometria'],
      answeredQuestions: {},
      completedPhaseIds: ['med-p1'],
    },
    totalEnemLessons: ENEM_2027_LESSONS.length,
    prepConfig,
    referenceDate: '2026-12-15',
  });

  assert.ok(stats.totalHours > 0);
  assert.ok(stats.accuracyPct > 0 && stats.accuracyPct <= 100);
  assert.equal(stats.dailySeries.length, 14);
  assert.equal(stats.enemCompletionPct, 25); // 3/12 = 25%
  assert.ok(stats.bySubject.length >= 3);

  // Trash capture & restore for studyCategories and studySessionLogs
  const ws = createEmptyWorkspace('ws-study-trash', 'Teste Estudos');
  ws.studyCategories = [
    {
      id: 'scat-bio',
      name: 'Resumo e Grafo · Biologia',
      description: 'Conexões de Fisiologia e Ecologia',
      icon: 'BookOpen',
      colorHex: '#10B981',
      items: [],
      createdAt: '2026-12-15',
    },
  ];
  ws.studySessionLogs = [sessions[0]];

  const afterDel = captureDeletedItemsIntoTrash(ws, {
    ...ws,
    studyCategories: [],
    studySessionLogs: [],
  });
  assert.equal(afterDel.trashItems?.length, 2);
  assert.ok(afterDel.trashItems?.some((t) => t.entityKey === 'studyCategories' && t.itemId === 'scat-bio'));
  assert.ok(afterDel.trashItems?.some((t) => t.entityKey === 'studySessionLogs' && t.itemId === sessions[0].id));

  const restored = restoreAllTrashItems(afterDel);
  assert.equal(restored.workspace.studyCategories?.length, 1);
  assert.equal(restored.workspace.studySessionLogs?.length, 1);
});

test('ENEM study extras provide 36 post-lesson questions, 12 SVG visual diagrams, weekly schedule, and 3 timed simulados', () => {
  let totalQuestions = 0;
  for (const lesson of ENEM_2027_LESSONS) {
    const qs = getAllQuestionsForEnemLesson(lesson.id);
    assert.equal(qs.length, 3, `Expected 3 questions for ${lesson.id}, got ${qs.length}`);
    totalQuestions += qs.length;
    const diagramId = ENEM_LESSON_DIAGRAM_MAP[lesson.id];
    assert.ok(diagramId, `Missing diagram mapping for ${lesson.id}`);
    const svg = getDiagramSvgMarkup(diagramId);
    assert.ok(svg.includes('<svg') && svg.includes('</svg>'), `Invalid SVG markup for ${diagramId}`);
  }
  assert.equal(totalQuestions, 36);
  assert.equal(ENEM_WEEKLY_SCHEDULE.length, 3);
  assert.equal(ENEM_SIMULADOS.length, 3);
  assert.ok(ENEM_SIMULADOS.every((s) => s.questions.length >= 9));
});

test('Concursos dataset provides open registrations catalog, 6 study modules with 18 questions, SVG diagrams, schedule, and 3 simulados', () => {
  assert.ok(OPEN_CONCURSOS_CATALOG.length >= 9);
  assert.ok(OPEN_CONCURSOS_CATALOG.some((c) => c.status === 'Inscrições Abertas'));
  assert.equal(CONCURSO_STUDY_MODULES.length, 6);
  let totalQ = 0;
  for (const mod of CONCURSO_STUDY_MODULES) {
    assert.ok(mod.youtubeUrl.startsWith('https://www.youtube.com/'));
    assert.equal(mod.questions.length, 3);
    totalQ += mod.questions.length;
    const svg = getDiagramSvgMarkup(mod.diagramId);
    assert.ok(svg.includes('<svg') && svg.includes('</svg>'));
  }
  assert.equal(totalQ, 18);
  assert.equal(CONCURSO_STUDY_SCHEDULE.length, 3);
  assert.equal(CONCURSO_SIMULADOS.length, 3);
  assert.ok(CONCURSO_SIMULADOS.some((s) => s.cebraspePenalty));
});

test('Summary PDF/HTML export, TRI score estimator, and local INEP essay rubric analyzer work deterministically', () => {
  const sampleLesson = ENEM_2027_LESSONS[0];
  const payload = {
    trackLabel: 'ENEM 2027 · Medicina',
    area: sampleLesson.area,
    title: sampleLesson.title,
    youtubeChannel: sampleLesson.youtubeChannel,
    youtubeTitle: sampleLesson.youtubeTitle,
    youtubeUrl: sampleLesson.youtubeUrl,
    durationLabel: sampleLesson.durationLabel,
    summaryPoints: sampleLesson.summaryPoints,
    keyFormulaOrRule: sampleLesson.keyFormulaOrRule,
    trapAlert: sampleLesson.enemTrapAlert,
    diagramId: ENEM_LESSON_DIAGRAM_MAP[sampleLesson.id],
  };

  const html = buildVisualSummaryHtml(payload);
  assert.ok(html.includes('<!DOCTYPE html>'));
  assert.ok(html.includes('<svg'));
  assert.ok(html.includes(sampleLesson.title));

  const pdfDoc = createSummaryPdfDocument(payload);
  const pdfBuf = Buffer.from(pdfDoc.output('arraybuffer'));
  assert.equal(pdfBuf.subarray(0, 5).toString('ascii'), '%PDF-');
  assert.ok(pdfBuf.byteLength > 1500);

  // TRI rewards coherent accuracy on easy items
  const coherent = estimateEnemTriScore([
    { difficulty: 'Fácil (TRI Base)', isCorrect: true },
    { difficulty: 'Fácil (TRI Base)', isCorrect: true },
    { difficulty: 'Média (TRI Alvo)', isCorrect: true },
    { difficulty: 'Difícil', isCorrect: false },
  ]);
  const incoherent = estimateEnemTriScore([
    { difficulty: 'Fácil (TRI Base)', isCorrect: false },
    { difficulty: 'Fácil (TRI Base)', isCorrect: false },
    { difficulty: 'Média (TRI Alvo)', isCorrect: true },
    { difficulty: 'Difícil', isCorrect: true },
  ]);
  assert.ok(coherent.estimatedTri > incoherent.estimatedTri);

  // Essay local structural rubric differentiates complete 4-paragraph essay with 5 C5 elements vs short draft
  const strongEssay = `A Constituição Federal de 1988 assegura a saúde pública como direito de todos. Entretanto, a desinformação científica nas redes sociais compromete vacinas e diagnósticos no Brasil, gerando grave problema social.

Em primeiro lugar, evidencia-se que os algoritmos amplificam notícias falsas. Segundo o filósofo Byung-Chul Han, o excesso informacional enfraquece a análise crítica. Dessa forma, cidadãos acabam expostos a tratamentos sem comprovação científica e a desigualdade sanitária aumenta.

Ademais, a falta de letramento midiático escolar agrava a vulnerabilidade coletiva. Conforme o sociólogo Durkheim, instituições educacionais devem promover coesão e responsabilidade social. Sob essa ótica, sem formação crítica na escola básica, a desinformação se propaga em grupos familiares e sobrecarrega o SUS.

Portanto, cabe ao Ministério da Saúde, órgão responsável pelas políticas nacionais de prevenção, implementar campanhas permanentes de checagem científica e oficinas escolares, por meio de investimentos públicos e parcerias com prefeituras e escolas, a fim de combater a desinformação e ampliar a cobertura vacinal em todo o país.`;

  const strongResult = analyzeEnemEssayLocal('Desafios para combater a desinformação científica e vacinal no Brasil', strongEssay);
  assert.equal(strongResult.source, 'local_rubric');
  assert.equal(strongResult.competencies.length, 5);
  assert.ok(strongResult.totalScore >= 840, `Expected strong essay >= 840, got ${strongResult.totalScore}`);
  assert.equal(strongResult.c5Checklist.agente, true);
  assert.equal(strongResult.c5Checklist.acao, true);
  assert.equal(strongResult.c5Checklist.meioModo, true);
  assert.equal(strongResult.c5Checklist.finalidade, true);

  const weakResult = analyzeEnemEssayLocal('Desafios para combater a desinformação', 'A gente acha que fake news é uma coisa ruim pra saúde né.');
  assert.ok(weakResult.totalScore < strongResult.totalScore);
  assert.ok(weakResult.improvementPoints.length >= 3);
});

test('Cronograma Mon-Sun helpers cover Segunda to Domingo meals & workouts, drag-and-drop transitions, and 12-month Year overview', () => {
  const ws = createSeededWorkspace();

  // 2026-12-17 (Quinta) snaps cleanly to Monday 2026-12-14 -> Sunday 2026-12-20
  assert.equal(getMondayOfWeek('2026-12-17'), '2026-12-14');
  const week = getWeekDatesMonToSun('2026-12-17');
  assert.equal(week.length, 7);
  assert.deepEqual(
    week.map((w) => w.weekday),
    [...WEEKDAYS_PT],
  );
  assert.equal(week[0].iso, '2026-12-14');
  assert.equal(week[6].iso, '2026-12-20');

  // Every day Segunda..Domingo has meals and workouts in seeded workspace
  for (const day of week) {
    const dayMeals = getMealsForDay(ws.mealPlan, day.iso);
    const dayWorkouts = getWorkoutsForDay(ws.workouts, day.iso);
    assert.ok(dayMeals.length >= 4, `Expected >=4 meals on ${day.weekday}, got ${dayMeals.length}`);
    assert.ok(dayWorkouts.length >= 1, `Expected >=1 workout on ${day.weekday}, got ${dayWorkouts.length}`);
  }

  // Drag-and-drop task date shift preserves duration in days
  const sampleTask = ws.tasks[0];
  const origDays = calcDurationDays(sampleTask.startDate, sampleTask.endDate);
  const shiftedDate = shiftTaskToDate(sampleTask, '2027-02-10');
  assert.equal(shiftedDate.startDate, '2027-02-10');
  assert.equal(calcDurationDays(shiftedDate.startDate!, shiftedDate.endDate!), origDays);

  // Drag-and-drop task time slot shift preserves daily duration
  const origH = calcHoursPerDay(sampleTask.startTime, sampleTask.endTime);
  const shiftedTime = shiftTaskToTimeSlot(sampleTask, '14:00');
  assert.equal(shiftedTime.startTime, '14:00');
  assert.equal(calcHoursPerDay(shiftedTime.startTime!, shiftedTime.endTime!), origH);

  // Drag-and-drop meal & workout onto another weekday / time slot
  const movedMeal = moveMealToDayOrTime(ws.mealPlan[0], '2026-12-18', '13:00');
  assert.equal(movedMeal.day, 'Sexta');
  assert.equal(movedMeal.time, '13:00');
  assert.equal(movedMeal.mealSlot, 'Almoço');

  const movedWorkout = moveWorkoutToDateOrTime(ws.workouts[4], '2026-12-19', '17:00');
  assert.equal(movedWorkout.date, '2026-12-19');
  assert.equal(movedWorkout.weekday, 'Sábado');
  assert.equal(movedWorkout.startTime, '17:00');

  // Month grid (Mon -> Sun) & 12-month Year overview
  const decGrid = buildMonthGridMonToSun(2026, 11);
  // 2026-12-01 is Tuesday -> offset 1 leading empty cell + 31 days = 32 cells
  assert.equal(decGrid[0].iso, null);
  assert.equal(decGrid[1].iso, '2026-12-01');
  assert.equal(decGrid.length, 32);

  const year2027 = buildYearOverview(2027, ws.tasks, ws.workouts, ws.mealPlan, ws.concursosInscritos);
  assert.equal(year2027.year, 2027);
  assert.equal(year2027.months.length, 12);
  assert.equal(year2027.months[0].name, 'Janeiro');
  assert.equal(year2027.months[11].name, 'Dezembro');
  assert.ok(year2027.totalTasks > 0);
  assert.ok(year2027.totalPlannedHours > 0);
  assert.ok(year2027.weeklyMealsCount >= 28);
});

test('removeItaStudyTasks strips all ITA study tasks, linked subtasks, and dangling dependencies while preserving non-ITA tasks', () => {
  const ws = createSeededWorkspace();

  // Seeded workspace itself must already contain zero ITA study tasks
  assert.equal(ws.tasks.some((t) => isItaStudyTask(t)), false);

  const legacyTasks = [
    {
      ...ws.tasks[0],
      id: 't-ita-1',
      eapCode: '2.4.1',
      pillar: 'Estudo' as const,
      subtopic: 'ITA',
      title: 'Estudo de Física para o ITA (Eletromagnetismo)',
      tags: ['ita', 'fisica'],
      organizationName: 'Universidade & Preparação ITA/ENEM',
    },
    {
      ...ws.tasks[0],
      id: 't-ita-2',
      eapCode: '2.4.2',
      pillar: 'Estudo' as const,
      subtopic: 'Simulado',
      title: 'Simulado 1ª Fase ITA 2026',
      tags: ['simulado'],
    },
    {
      ...ws.tasks[0],
      id: 't-enem-1',
      eapCode: '2.3.1',
      pillar: 'Estudo' as const,
      subtopic: 'ENEM 2027',
      title: 'ENEM 2027 Medicina: Biologia e Química',
      dependencyCode: '2.4.1',
      dependencies: [{ targetTaskId: 't-ita-1', type: 'FS' as const }],
      organizationName: 'Universidade & Preparação ITA/ENEM',
      tags: ['enem'],
    },
  ];

  const legacySubtasks = [
    { id: 's-ita-1', taskId: 't-ita-1', title: 'Resolver provas anteriores', isCompleted: false, assigneeName: 'Micael', orderIndex: 0 },
    { id: 's-ita-2', taskId: 't-enem-1', title: 'Lista extra ITA', isCompleted: false, assigneeName: 'Micael', orderIndex: 1 },
    { id: 's-keep', taskId: 't-enem-1', title: 'Revisar Estequiometria ENEM', isCompleted: true, assigneeName: 'Micael', orderIndex: 2 },
  ];

  const cleaned = removeItaStudyTasks(legacyTasks, legacySubtasks);
  assert.deepEqual(cleaned.removedTaskIds, ['t-ita-1', 't-ita-2']);
  assert.equal(cleaned.tasks.length, 1);
  assert.equal(cleaned.tasks[0].id, 't-enem-1');
  assert.equal(cleaned.tasks[0].dependencyCode, '');
  assert.deepEqual(cleaned.tasks[0].dependencies, []);
  assert.equal(cleaned.tasks[0].organizationName, 'Universidade & Preparação Provas/ENEM');
  assert.equal(cleaned.subtasks.length, 1);
  assert.equal(cleaned.subtasks[0].id, 's-keep');
});

import {
  buildDefaultEnemLearningTopics,
  sortEnemTopicsInLogicalOrder,
  reorderEnemTopic,
  generateFlashcardsForEnemTopic,
  generateFlashcardsForStudiedEnemTopics,
} from '../data/enemCurriculum';
import {
  buildDefaultVisualSummaries,
  latexToReadablePdfText,
  createVisualSummaryPdfDocument,
} from './visualSummaryPdf';

test('ENEM logical learning path orders stages 1..4, supports reordering, and generates flashcards for studied topics', () => {
  const topics = buildDefaultEnemLearningTopics();
  assert.ok(topics.length >= 25);

  const sorted = sortEnemTopicsInLogicalOrder([...topics].reverse());
  for (let i = 1; i < sorted.length; i += 1) {
    assert.ok(
      sorted[i - 1].stage <= sorted[i].stage,
      `Stage out of order at index ${i}`,
    );
  }

  // Reorder within stage 1
  const firstId = sorted[0].id;
  const secondId = sorted[1].id;
  const movedDown = reorderEnemTopic(sorted, firstId, 'down');
  assert.equal(movedDown[0].id, secondId);
  assert.equal(movedDown[1].id, firstId);

  // Generate flashcards for a single topic
  const cards = generateFlashcardsForEnemTopic(sorted[0], '2026-12-17');
  assert.ok(cards.length >= 2);
  assert.ok(cards[0].deckName.startsWith('ENEM · '));

  // Batch generate only for studied topics without duplicating existing IDs
  const marked = sorted.map((t, idx) => ({
    ...t,
    studyStatus: idx < 2 ? ('estudado' as const) : ('nao_iniciado' as const),
  }));
  const existing = new Set<string>(cards.map((c) => c.id));
  const batch = generateFlashcardsForStudiedEnemTopics(marked, '2026-12-17', existing);
  assert.ok(batch.newCards.length >= 2);
  assert.equal(batch.newCards.some((c) => existing.has(c.id)), false);
  assert.ok((batch.updatedTopics[1].generatedFlashcardIds || []).length >= 2);
});

test('Visual Summaries LaTeX converter and colorful A4 PDF generator produce clean text and valid PDF output', () => {
  const summaries = buildDefaultVisualSummaries();
  assert.ok(summaries.length >= 3);

  const readable = latexToReadablePdfText(
    '$$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$ com $\\Delta \\ge 0$ e $U = R \\cdot i \\implies \\Omega$',
  );
  assert.ok(readable.includes('(-b ± sqrt(b² - 4ac))/(2a)'));
  assert.ok(readable.includes('Delta >= 0'));
  assert.ok(readable.includes('Ohm'));

  const pdf = createVisualSummaryPdfDocument(summaries[0]);
  const bytes = pdf.output('arraybuffer');
  const header = new TextDecoder().decode(new Uint8Array(bytes).slice(0, 5));
  assert.equal(header, '%PDF-');
  assert.ok(bytes.byteLength > 2000);
});

import {
  detectProductDomain,
  createProductionGameState,
  stepProductionGame,
  enqueueProductionBatch,
  boostWorkerSpeed,
  upgradeProductionStation,
  hireExtraWorker,
} from './gameSimulation';

test('3D Production Game engine adapts 5-stage flow to workspace products, animates workers, completes units, upgrades stations, and hires extra workers', () => {
  const ws = createSeededWorkspace();
  const rcProduct = ws.productsServices.find((p) => p.sku === 'PRD-002')!;
  const bowlProduct = ws.productsServices.find((p) => p.sku === 'PRD-001')!;
  const archvizService = ws.productsServices.find((p) => p.sku === 'SRV-001')!;

  assert.equal(detectProductDomain(rcProduct), 'engineering');
  assert.equal(detectProductDomain(bowlProduct), 'food');
  assert.equal(detectProductDomain(archvizService), 'studio3d');

  let state = createProductionGameState(rcProduct, ws.teamMembers);
  assert.equal(state.stations.length, 5);
  assert.equal(state.workers.length, 5);
  assert.equal(state.workers[0].name, 'Micael Nildo');
  assert.equal(state.productName, rcProduct.name);

  // Boost worker 1 and enqueue extra batch
  state = enqueueProductionBatch(state, 2);
  state = boostWorkerSpeed(state, state.workers[0].id, 8);
  assert.ok(state.workers[0].boostRemainingSec > 0);

  // Run simulation forward ~35 simulated seconds -> workers walk, process, carry across all 5 stations and finish units
  let completedEvents = 0;
  for (let tick = 0; tick < 350; tick += 1) {
    const res = stepProductionGame(state, 0.1, 2);
    state = res.state;
    if (res.unitCompletedThisStep) completedEvents += 1;
  }
  assert.ok(state.completedUnits >= 1, 'Expected at least 1 finished unit after full 5-stage flow');
  assert.equal(completedEvents, state.completedUnits);
  assert.ok(state.totalRevenue >= state.unitSalePrice);
  assert.ok(state.totalProfit > 0);

  // Upgrade Station 1
  const upg = upgradeProductionStation(state, 0);
  assert.equal(upg.upgraded, true);
  assert.equal(upg.state.stations[0].level, 2);

  // Hire an extra 3D worker from workspace team
  const hired = hireExtraWorker(upg.state, 1, ws.teamMembers);
  assert.equal(hired.hired, true);
  assert.equal(hired.state.workers.length, 6);
});





