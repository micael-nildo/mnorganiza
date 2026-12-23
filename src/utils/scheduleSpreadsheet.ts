import type {
  MealItem,
  SubtaskItem,
  TaskItem,
  TaskStatus,
  WeekdayPt,
  WorkoutSession,
} from '../types/platform';
import { getTodayIsoLocal, shiftIsoDate } from './mnLogic';

export type SpreadsheetSheetId = 'tasks' | 'subtasks' | 'meals' | 'workouts';

export type SortDirection = 'asc' | 'desc';

export interface SpreadsheetSortState {
  columnKey: string;
  direction: SortDirection;
}

export interface SpreadsheetColumnDef {
  key: string;
  letter: string;
  label: string;
  widthClass: string;
  inputType: 'text' | 'number' | 'date' | 'time' | 'select' | 'checkbox' | 'readonly';
  options?: string[];
  min?: number;
  max?: number;
  step?: number;
  align?: 'left' | 'right' | 'center';
}

export const TASK_STATUS_OPTIONS: TaskStatus[] = [
  'Backlog',
  'Não iniciado',
  'Em andamento',
  'Em revisão',
  'Concluído',
];

export const TASK_PRIORITY_OPTIONS: Array<'Alta' | 'Média' | 'Baixa'> = ['Alta', 'Média', 'Baixa'];

export const WEEKDAY_PT_OPTIONS: WeekdayPt[] = [
  'Segunda',
  'Terça',
  'Quarta',
  'Quinta',
  'Sexta',
  'Sábado',
  'Domingo',
];

export const MEAL_SLOT_OPTIONS: Array<MealItem['mealSlot']> = [
  'Café da Manhã',
  'Almoço',
  'Lanche',
  'Jantar',
];

export const WORKOUT_MODALITY_OPTIONS: Array<WorkoutSession['modality']> = [
  'Resistido',
  'Aeróbico Zona 2',
  'Mobilidade',
];

export function colIndexToLetter(index: number): string {
  let n = index;
  let label = '';
  while (n >= 0) {
    label = String.fromCharCode((n % 26) + 65) + label;
    n = Math.floor(n / 26) - 1;
  }
  return label;
}

export function formatCellRef(colIndex: number, rowIndex: number): string {
  return `${colIndexToLetter(colIndex)}${rowIndex + 1}`;
}

export function getSpreadsheetColumns(
  sheet: SpreadsheetSheetId,
  pillarNames: string[],
  taskOptions: Array<{ id: string; label: string }> = [],
): SpreadsheetColumnDef[] {
  const raw: Array<Omit<SpreadsheetColumnDef, 'letter'>> =
    sheet === 'tasks'
      ? [
          { key: 'eapCode', label: 'EAP', widthClass: 'w-20', inputType: 'text' },
          { key: 'pillar', label: 'Pilar', widthClass: 'w-32', inputType: 'select', options: pillarNames },
          { key: 'subtopic', label: 'Subtópico', widthClass: 'w-36', inputType: 'text' },
          { key: 'title', label: 'Título da Tarefa', widthClass: 'w-64', inputType: 'text' },
          { key: 'status', label: 'Status', widthClass: 'w-32', inputType: 'select', options: TASK_STATUS_OPTIONS },
          { key: 'priority', label: 'Prioridade', widthClass: 'w-24', inputType: 'select', options: TASK_PRIORITY_OPTIONS },
          { key: 'startDate', label: 'Início', widthClass: 'w-32', inputType: 'date' },
          { key: 'endDate', label: 'Término', widthClass: 'w-32', inputType: 'date' },
          { key: 'startTime', label: 'Hora Ini.', widthClass: 'w-24', inputType: 'time' },
          { key: 'endTime', label: 'Hora Fim', widthClass: 'w-24', inputType: 'time' },
          { key: 'progress', label: 'Prog. %', widthClass: 'w-20', inputType: 'number', min: 0, max: 100, step: 5, align: 'right' },
          { key: 'assigneeName', label: 'Responsável', widthClass: 'w-32', inputType: 'text' },
          { key: 'organizationName', label: 'Organização', widthClass: 'w-36', inputType: 'text' },
          { key: 'folderUrl', label: 'Link / Pasta', widthClass: 'w-44', inputType: 'text' },
          { key: 'tags', label: 'Tags (vírgula)', widthClass: 'w-40', inputType: 'text' },
        ]
      : sheet === 'subtasks'
        ? [
            {
              key: 'taskId',
              label: 'Tarefa Pai',
              widthClass: 'w-56',
              inputType: 'select',
              options: taskOptions.map((t) => t.id),
            },
            { key: 'title', label: 'Título da Subtarefa', widthClass: 'w-64', inputType: 'text' },
            { key: 'isCompleted', label: 'Feita', widthClass: 'w-16', inputType: 'checkbox', align: 'center' },
            { key: 'assigneeName', label: 'Responsável', widthClass: 'w-32', inputType: 'text' },
            { key: 'startDate', label: 'Início', widthClass: 'w-32', inputType: 'date' },
            { key: 'endDate', label: 'Término', widthClass: 'w-32', inputType: 'date' },
            { key: 'startTime', label: 'Hora Ini.', widthClass: 'w-24', inputType: 'time' },
            { key: 'endTime', label: 'Hora Fim', widthClass: 'w-24', inputType: 'time' },
            { key: 'folderUrl', label: 'Link / Pasta', widthClass: 'w-44', inputType: 'text' },
          ]
        : sheet === 'meals'
          ? [
              { key: 'day', label: 'Dia', widthClass: 'w-28', inputType: 'select', options: WEEKDAY_PT_OPTIONS },
              { key: 'time', label: 'Horário', widthClass: 'w-24', inputType: 'time' },
              { key: 'mealSlot', label: 'Refeição', widthClass: 'w-36', inputType: 'select', options: MEAL_SLOT_OPTIONS },
              { key: 'foodName', label: 'Alimento / Preparo', widthClass: 'w-64', inputType: 'text' },
              { key: 'grams', label: 'Gramas', widthClass: 'w-24', inputType: 'number', min: 0, max: 5000, step: 10, align: 'right' },
              { key: 'kcalPer100g', label: 'Kcal/100g', widthClass: 'w-24', inputType: 'number', min: 0, max: 1200, step: 1, align: 'right' },
              { key: 'proteinPer100g', label: 'Prot/100g', widthClass: 'w-24', inputType: 'number', min: 0, max: 100, step: 0.5, align: 'right' },
              { key: 'carbsPer100g', label: 'Carb/100g', widthClass: 'w-24', inputType: 'number', min: 0, max: 100, step: 0.5, align: 'right' },
              { key: 'fatPer100g', label: 'Gord/100g', widthClass: 'w-24', inputType: 'number', min: 0, max: 100, step: 0.5, align: 'right' },
              { key: 'computedKcal', label: 'Total Kcal', widthClass: 'w-24', inputType: 'readonly', align: 'right' },
            ]
          : [
              { key: 'weekday', label: 'Dia', widthClass: 'w-28', inputType: 'select', options: WEEKDAY_PT_OPTIONS },
              { key: 'date', label: 'Data', widthClass: 'w-32', inputType: 'date' },
              { key: 'startTime', label: 'Início', widthClass: 'w-24', inputType: 'time' },
              { key: 'endTime', label: 'Fim', widthClass: 'w-24', inputType: 'time' },
              { key: 'durationMin', label: 'Min', widthClass: 'w-20', inputType: 'number', min: 5, max: 480, step: 5, align: 'right' },
              { key: 'modality', label: 'Modalidade', widthClass: 'w-36', inputType: 'select', options: WORKOUT_MODALITY_OPTIONS },
              { key: 'exercise', label: 'Exercício / Sessão', widthClass: 'w-64', inputType: 'text' },
              { key: 'sets', label: 'Séries', widthClass: 'w-20', inputType: 'number', min: 1, max: 50, step: 1, align: 'right' },
              { key: 'reps', label: 'Reps', widthClass: 'w-20', inputType: 'number', min: 1, max: 500, step: 1, align: 'right' },
              { key: 'loadKg', label: 'Carga (kg)', widthClass: 'w-24', inputType: 'number', min: 0, max: 1000, step: 1, align: 'right' },
              { key: 'rpe', label: 'RPE', widthClass: 'w-20', inputType: 'number', min: 1, max: 10, step: 0.5, align: 'right' },
            ];

  return raw.map((col, idx) => ({
    ...col,
    letter: colIndexToLetter(idx),
  }));
}

export function computeMealTotalKcal(meal: Pick<MealItem, 'grams' | 'kcalPer100g'>): number {
  const g = Number(meal.grams) || 0;
  const k = Number(meal.kcalPer100g) || 0;
  return Math.round((g * k) / 100);
}

export function clampNumber(raw: unknown, min: number, max: number, fallback = 0): number {
  const n = Number(String(raw ?? '').replace(',', '.'));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function applyTaskCellPatch(task: TaskItem, columnKey: string, rawValue: unknown): TaskItem {
  const str = String(rawValue ?? '');
  switch (columnKey) {
    case 'eapCode':
      return { ...task, eapCode: str.trim() };
    case 'pillar':
      return { ...task, pillar: str.trim() || task.pillar };
    case 'subtopic':
      return { ...task, subtopic: str };
    case 'title':
      return { ...task, title: str };
    case 'status': {
      const nextStatus = TASK_STATUS_OPTIONS.includes(str as TaskStatus)
        ? (str as TaskStatus)
        : task.status;
      const nextProgress =
        nextStatus === 'Concluído' ? 100 : nextStatus === 'Não iniciado' || nextStatus === 'Backlog' ? 0 : task.progress;
      return { ...task, status: nextStatus, progress: nextProgress };
    }
    case 'priority': {
      const p = TASK_PRIORITY_OPTIONS.includes(str as 'Alta' | 'Média' | 'Baixa')
        ? (str as 'Alta' | 'Média' | 'Baixa')
        : 'Média';
      return { ...task, priority: p };
    }
    case 'startDate': {
      const startDate = str || task.startDate;
      const endDate = task.endDate && startDate > task.endDate ? startDate : task.endDate;
      return { ...task, startDate, endDate };
    }
    case 'endDate': {
      const endDate = str || task.endDate;
      const startDate = task.startDate && endDate < task.startDate ? endDate : task.startDate;
      return { ...task, startDate, endDate };
    }
    case 'startTime':
      return { ...task, startTime: str || '08:00' };
    case 'endTime':
      return { ...task, endTime: str || '10:00' };
    case 'progress': {
      const progress = Math.round(clampNumber(rawValue, 0, 100, task.progress));
      const status: TaskStatus =
        progress >= 100 ? 'Concluído' : progress > 0 && task.status === 'Não iniciado' ? 'Em andamento' : task.status;
      return { ...task, progress, progressMode: 'manual', status };
    }
    case 'assigneeName':
      return { ...task, assigneeName: str };
    case 'organizationName':
      return { ...task, organizationName: str };
    case 'folderUrl':
      return { ...task, folderUrl: str.trim() };
    case 'tags':
      return {
        ...task,
        tags: str
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      };
    default:
      return task;
  }
}

export function applySubtaskCellPatch(sub: SubtaskItem, columnKey: string, rawValue: unknown): SubtaskItem {
  const str = String(rawValue ?? '');
  switch (columnKey) {
    case 'taskId':
      return { ...sub, taskId: str || sub.taskId };
    case 'title':
      return { ...sub, title: str };
    case 'isCompleted':
      return { ...sub, isCompleted: Boolean(rawValue === true || rawValue === 'true' || rawValue === '1' || rawValue === 'Sim') };
    case 'assigneeName':
      return { ...sub, assigneeName: str };
    case 'startDate':
      return { ...sub, startDate: str };
    case 'endDate':
      return { ...sub, endDate: str, dueDate: str || sub.dueDate };
    case 'startTime':
      return { ...sub, startTime: str };
    case 'endTime':
      return { ...sub, endTime: str, dueTime: str || sub.dueTime };
    case 'folderUrl':
      return { ...sub, folderUrl: str.trim() };
    default:
      return sub;
  }
}

export function applyMealCellPatch(meal: MealItem, columnKey: string, rawValue: unknown): MealItem {
  const str = String(rawValue ?? '');
  switch (columnKey) {
    case 'day':
      return { ...meal, day: WEEKDAY_PT_OPTIONS.includes(str as WeekdayPt) ? str : meal.day };
    case 'time':
      return { ...meal, time: str || meal.time };
    case 'mealSlot':
      return {
        ...meal,
        mealSlot: MEAL_SLOT_OPTIONS.includes(str as MealItem['mealSlot'])
          ? (str as MealItem['mealSlot'])
          : meal.mealSlot,
      };
    case 'foodName':
      return { ...meal, foodName: str };
    case 'grams':
      return { ...meal, grams: Math.round(clampNumber(rawValue, 0, 5000, meal.grams)) };
    case 'kcalPer100g':
      return { ...meal, kcalPer100g: clampNumber(rawValue, 0, 1200, meal.kcalPer100g) };
    case 'proteinPer100g':
      return { ...meal, proteinPer100g: clampNumber(rawValue, 0, 100, meal.proteinPer100g) };
    case 'carbsPer100g':
      return { ...meal, carbsPer100g: clampNumber(rawValue, 0, 100, meal.carbsPer100g) };
    case 'fatPer100g':
      return { ...meal, fatPer100g: clampNumber(rawValue, 0, 100, meal.fatPer100g) };
    default:
      return meal;
  }
}

export function applyWorkoutCellPatch(
  workout: WorkoutSession,
  columnKey: string,
  rawValue: unknown,
): WorkoutSession {
  const str = String(rawValue ?? '');
  switch (columnKey) {
    case 'weekday':
      return {
        ...workout,
        weekday: WEEKDAY_PT_OPTIONS.includes(str as WeekdayPt) ? (str as WeekdayPt) : workout.weekday,
      };
    case 'date':
      return { ...workout, date: str || workout.date };
    case 'startTime':
      return { ...workout, startTime: str };
    case 'endTime':
      return { ...workout, endTime: str };
    case 'durationMin':
      return { ...workout, durationMin: Math.round(clampNumber(rawValue, 5, 480, workout.durationMin || 45)) };
    case 'modality':
      return {
        ...workout,
        modality: WORKOUT_MODALITY_OPTIONS.includes(str as WorkoutSession['modality'])
          ? (str as WorkoutSession['modality'])
          : workout.modality,
      };
    case 'exercise':
      return { ...workout, exercise: str };
    case 'sets':
      return { ...workout, sets: Math.round(clampNumber(rawValue, 1, 50, workout.sets)) };
    case 'reps':
      return { ...workout, reps: Math.round(clampNumber(rawValue, 1, 500, workout.reps)) };
    case 'loadKg':
      return { ...workout, loadKg: clampNumber(rawValue, 0, 1000, workout.loadKg) };
    case 'rpe':
      return { ...workout, rpe: clampNumber(rawValue, 1, 10, workout.rpe) };
    default:
      return workout;
  }
}

export function createNewSpreadsheetTask(existingTasks: TaskItem[], defaultPillar = 'Planejamento'): TaskItem {
  const today = getTodayIsoLocal();
  const nextIndex = existingTasks.length + 1;
  return {
    id: `task-sheet-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    eapCode: `9.${nextIndex}`,
    pillar: defaultPillar,
    subtopic: 'Geral',
    title: `Nova tarefa ${nextIndex}`,
    description: '',
    startDate: today,
    endDate: shiftIsoDate(today, 3),
    startTime: '09:00',
    endTime: '11:00',
    status: 'Não iniciado',
    progress: 0,
    progressMode: 'manual',
    priority: 'Média',
    organizationName: '',
    folderUrl: '',
    assigneeName: 'Micael Nildo',
    deliverableCode: '',
    dependencyCode: '',
    tags: [],
  };
}

export function createNewSpreadsheetSubtask(
  existingSubtasks: SubtaskItem[],
  parentTaskId: string,
): SubtaskItem {
  const today = getTodayIsoLocal();
  return {
    id: `sub-sheet-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    taskId: parentTaskId,
    title: `Nova subtarefa ${existingSubtasks.length + 1}`,
    isCompleted: false,
    assigneeName: 'Micael Nildo',
    startDate: today,
    endDate: shiftIsoDate(today, 1),
    startTime: '10:00',
    endTime: '11:00',
    dueDate: shiftIsoDate(today, 1),
    dueTime: '11:00',
    folderUrl: '',
    orderIndex: existingSubtasks.length,
  };
}

export function createNewSpreadsheetMeal(defaultDay: WeekdayPt = 'Segunda'): MealItem {
  return {
    id: `meal-sheet-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    day: defaultDay,
    time: '12:00',
    mealSlot: 'Almoço',
    foodName: 'Nova refeição',
    grams: 150,
    kcalPer100g: 140,
    proteinPer100g: 15,
    carbsPer100g: 14,
    fatPer100g: 3,
  };
}

export function createNewSpreadsheetWorkout(defaultDay: WeekdayPt = 'Segunda'): WorkoutSession {
  return {
    id: `wrk-sheet-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    date: getTodayIsoLocal(),
    weekday: defaultDay,
    startTime: '07:00',
    endTime: '08:00',
    durationMin: 60,
    modality: 'Resistido',
    exercise: 'Novo treino',
    sets: 4,
    reps: 10,
    loadKg: 20,
    rpe: 7.5,
  };
}

export function sortSpreadsheetRows<T extends Record<string, unknown>>(
  rows: T[],
  sort: SpreadsheetSortState | null,
  getValue: (row: T, columnKey: string) => string | number | boolean,
): T[] {
  if (!sort) return rows;
  const dir = sort.direction === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const va = getValue(a, sort.columnKey);
    const vb = getValue(b, sort.columnKey);
    if (typeof va === 'number' && typeof vb === 'number') {
      return (va - vb) * dir;
    }
    if (typeof va === 'boolean' && typeof vb === 'boolean') {
      return (Number(va) - Number(vb)) * dir;
    }
    return String(va ?? '').localeCompare(String(vb ?? ''), 'pt-BR', { numeric: true }) * dir;
  });
}

function escapeCsvCell(val: unknown): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function serializeSheetToCsv(
  headers: string[],
  rows: Array<Array<string | number | boolean>>,
): string {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ];
  return `\uFEFF${lines.join('\r\n')}`;
}

export function parseDelimitedTable(rawText: string): string[][] {
  const cleaned = String(rawText || '').replace(/^\uFEFF/, '').trim();
  if (!cleaned) return [];

  const firstLine = cleaned.split(/\r?\n/)[0] || '';
  const tabCount = (firstLine.match(/\t/g) || []).length;
  const semiCount = (firstLine.match(/;/g) || []).length;
  const commaCount = (firstLine.match(/,/g) || []).length;
  const delimiter = tabCount >= Math.max(semiCount, commaCount) && tabCount > 0 ? '\t' : semiCount > commaCount ? ';' : ',';

  const result: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c !== '')) result.push(row);
      row = [];
      cell = '';
    } else if (ch !== '\r') {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c !== '')) result.push(row);
  return result;
}

export function parseTasksFromTableText(rawText: string, defaultPillar = 'Planejamento'): TaskItem[] {
  const grid = parseDelimitedTable(rawText);
  if (grid.length === 0) return [];
  const firstRowJoined = grid[0].join(' ').toLowerCase();
  const hasHeader =
    firstRowJoined.includes('título') ||
    firstRowJoined.includes('titulo') ||
    firstRowJoined.includes('pilar') ||
    firstRowJoined.includes('eap') ||
    firstRowJoined.includes('início') ||
    firstRowJoined.includes('inicio');

  const dataRows = hasHeader ? grid.slice(1) : grid;
  const today = getTodayIsoLocal();

  return dataRows
    .map((cols, idx) => {
      // Support compact paste (Title only, or Pillar | Title | Start | End) OR full exported CSV (15 cols)
      if (cols.length >= 6) {
        const [
          eapCode,
          pillar,
          subtopic,
          title,
          status,
          priority,
          startDate,
          endDate,
          startTime,
          endTime,
          progress,
          assigneeName,
          organizationName,
          folderUrl,
          tags,
        ] = cols;
        if (!title && !eapCode) return null;
        let task: TaskItem = {
          id: `task-imp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
          eapCode: eapCode || `9.${idx + 1}`,
          pillar: pillar || defaultPillar,
          subtopic: subtopic || 'Importado',
          title: title || eapCode || `Tarefa ${idx + 1}`,
          description: '',
          startDate: /^\d{4}-\d{2}-\d{2}$/.test(startDate || '') ? startDate : today,
          endDate: /^\d{4}-\d{2}-\d{2}$/.test(endDate || '') ? endDate : shiftIsoDate(today, 2),
          startTime: /^\d{2}:\d{2}$/.test(startTime || '') ? startTime : '09:00',
          endTime: /^\d{2}:\d{2}$/.test(endTime || '') ? endTime : '11:00',
          status: 'Não iniciado',
          progress: 0,
          progressMode: 'manual',
          priority: 'Média',
          organizationName: organizationName || '',
          folderUrl: folderUrl || '',
          assigneeName: assigneeName || 'Micael Nildo',
          deliverableCode: '',
          dependencyCode: '',
          tags: [],
        };
        if (status) task = applyTaskCellPatch(task, 'status', status);
        if (priority) task = applyTaskCellPatch(task, 'priority', priority);
        if (progress !== undefined && progress !== '') task = applyTaskCellPatch(task, 'progress', progress);
        if (tags) task = applyTaskCellPatch(task, 'tags', tags);
        return task;
      }
      const title = cols.length === 1 ? cols[0] : cols[1] || cols[0];
      if (!title) return null;
      const pillar = cols.length >= 2 && cols[0] ? cols[0] : defaultPillar;
      const startDate = cols[2] && /^\d{4}-\d{2}-\d{2}$/.test(cols[2]) ? cols[2] : today;
      const endDate = cols[3] && /^\d{4}-\d{2}-\d{2}$/.test(cols[3]) ? cols[3] : shiftIsoDate(startDate, 2);
      return {
        id: `task-imp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        eapCode: `9.${idx + 1}`,
        pillar,
        subtopic: 'Importado',
        title,
        description: '',
        startDate,
        endDate,
        startTime: '09:00',
        endTime: '11:00',
        status: 'Não iniciado' as TaskStatus,
        progress: 0,
        progressMode: 'manual' as const,
        priority: 'Média' as const,
        organizationName: '',
        folderUrl: '',
        assigneeName: 'Micael Nildo',
        deliverableCode: '',
        dependencyCode: '',
        tags: [],
      };
    })
    .filter((x): x is TaskItem => x !== null);
}
