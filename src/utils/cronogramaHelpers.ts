import type {
  ConcursoInscrito,
  MealItem,
  SubtaskItem,
  TaskItem,
  WeekdayPt,
  WorkoutSession,
} from '../types/platform';
import { calcDurationDays, calcHoursPerDay, parseTimeToHours } from './scheduleMath';

export const WEEKDAYS_PT: readonly WeekdayPt[] = [
  'Segunda',
  'Terça',
  'Quarta',
  'Quinta',
  'Sexta',
  'Sábado',
  'Domingo',
] as const;

export const WEEKDAYS_SHORT_PT: readonly string[] = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'] as const;

export const MONTHS_PT: readonly string[] = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
] as const;

const JS_DAY_TO_WEEKDAY_PT: Record<number, WeekdayPt> = {
  0: 'Domingo',
  1: 'Segunda',
  2: 'Terça',
  3: 'Quarta',
  4: 'Quinta',
  5: 'Sexta',
  6: 'Sábado',
};

export function normalizeWeekdayPt(raw?: string): WeekdayPt | null {
  if (!raw) return null;
  const clean = raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (clean.startsWith('seg')) return 'Segunda';
  if (clean.startsWith('ter')) return 'Terça';
  if (clean.startsWith('qua')) return 'Quarta';
  if (clean.startsWith('qui')) return 'Quinta';
  if (clean.startsWith('sex')) return 'Sexta';
  if (clean.startsWith('sab')) return 'Sábado';
  if (clean.startsWith('dom')) return 'Domingo';
  return null;
}

export function getWeekdayPtFromIso(isoDate: string): WeekdayPt {
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return 'Segunda';
  return JS_DAY_TO_WEEKDAY_PT[d.getUTCDay()] || 'Segunda';
}

export function getMondayIndexFromIso(isoDate: string): number {
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return 0;
  // Convert JS getUTCDay (0=Sun..6=Sat) to Mon=0..Sun=6
  return (d.getUTCDay() + 6) % 7;
}

export function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  const next = new Date(d.getTime() + deltaDays * 86_400_000);
  return next.toISOString().slice(0, 10);
}

export function getMondayOfWeek(isoDate: string): string {
  const offset = getMondayIndexFromIso(isoDate);
  return shiftIsoDate(isoDate, -offset);
}

export interface WeekDayInfo {
  iso: string;
  weekday: WeekdayPt;
  shortName: string;
  label: string;
  dayMonth: string;
}

export function getWeekDatesMonToSun(anchorIso: string): WeekDayInfo[] {
  const monday = getMondayOfWeek(anchorIso);
  return WEEKDAYS_PT.map((weekday, idx) => {
    const iso = shiftIsoDate(monday, idx);
    const shortName = WEEKDAYS_SHORT_PT[idx];
    const dayMonth = `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
    return {
      iso,
      weekday,
      shortName,
      dayMonth,
      label: `${shortName} ${dayMonth}`,
    };
  });
}

export function formatHoursToTime(hours: number): string {
  const clamped = Math.max(0, Math.min(23.5, Math.round(hours * 2) / 2));
  const h = Math.floor(clamped);
  const m = Math.round((clamped - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function getDefaultMealTime(slot: MealItem['mealSlot']): string {
  switch (slot) {
    case 'Café da Manhã':
      return '07:30';
    case 'Almoço':
      return '12:30';
    case 'Lanche':
      return '16:00';
    case 'Jantar':
      return '20:00';
    default:
      return '12:00';
  }
}

export function inferMealSlotFromTime(timeStr: string): MealItem['mealSlot'] {
  const h = parseTimeToHours(timeStr);
  if (h < 10.5) return 'Café da Manhã';
  if (h < 14.5) return 'Almoço';
  if (h < 18.5) return 'Lanche';
  return 'Jantar';
}

export function getMealEffectiveTime(meal: MealItem): string {
  return meal.time && meal.time.includes(':') ? meal.time : getDefaultMealTime(meal.mealSlot);
}

export function getWorkoutEffectiveTimes(workout: WorkoutSession): { startTime: string; endTime: string } {
  const startTime = workout.startTime && workout.startTime.includes(':') ? workout.startTime : '06:30';
  if (workout.endTime && workout.endTime.includes(':')) {
    return { startTime, endTime: workout.endTime };
  }
  const durH = Math.max(0.5, (workout.durationMin || 60) / 60);
  return {
    startTime,
    endTime: formatHoursToTime(parseTimeToHours(startTime) + durH),
  };
}

export function getMealsForDay(meals: MealItem[], isoDate: string): MealItem[] {
  const targetWeekday = getWeekdayPtFromIso(isoDate);
  return meals
    .filter((m) => {
      if (m.date) return m.date === isoDate;
      const w = normalizeWeekdayPt(m.day);
      return w === targetWeekday;
    })
    .sort((a, b) => getMealEffectiveTime(a).localeCompare(getMealEffectiveTime(b)));
}

export function getWorkoutsForDay(workouts: WorkoutSession[], isoDate: string): WorkoutSession[] {
  const targetWeekday = getWeekdayPtFromIso(isoDate);
  const exactMatches = workouts.filter((w) => w.date === isoDate);
  const exactIds = new Set(exactMatches.map((w) => w.id));
  const recurringMatches = workouts.filter(
    (w) => !exactIds.has(w.id) && w.weekday && normalizeWeekdayPt(w.weekday) === targetWeekday,
  );
  return [...exactMatches, ...recurringMatches].sort((a, b) =>
    getWorkoutEffectiveTimes(a).startTime.localeCompare(getWorkoutEffectiveTimes(b).startTime),
  );
}

export function isMealDoneOnDate(meal: MealItem, isoDate: string): boolean {
  return Boolean(meal.doneDates?.includes(isoDate));
}

export function isWorkoutDoneOnDate(workout: WorkoutSession, isoDate: string): boolean {
  if (workout.doneDates?.includes(isoDate)) return true;
  if (workout.date === isoDate && workout.done) return true;
  return false;
}

export function toggleDateInList(list: string[] | undefined, isoDate: string): string[] {
  const curr = list || [];
  return curr.includes(isoDate) ? curr.filter((d) => d !== isoDate) : [...curr, isoDate];
}

// ---------- DRAG & DROP STATE TRANSITIONS ----------

export type ScheduleDragPayload =
  | { kind: 'task'; id: string; sourceDate?: string }
  | { kind: 'meal'; id: string; sourceDate?: string }
  | { kind: 'workout'; id: string; sourceDate?: string };

export function shiftTaskToDate(task: TaskItem, targetIso: string): Partial<TaskItem> {
  const durationDays = calcDurationDays(task.startDate, task.endDate);
  const newEndDate = shiftIsoDate(targetIso, Math.max(0, durationDays - 1));
  return {
    startDate: targetIso,
    endDate: newEndDate,
  };
}

export function shiftTaskToTimeSlot(
  task: TaskItem,
  newStartTime: string,
  fallbackDurationHours = 1.5,
): Partial<TaskItem> {
  const dur = Math.max(0.5, calcHoursPerDay(task.startTime, task.endTime) || fallbackDurationHours);
  const startH = parseTimeToHours(newStartTime);
  const endH = Math.min(23.5, startH + dur);
  const safeEnd = endH <= startH ? Math.min(23.5, startH + 0.5) : endH;
  return {
    startTime: formatHoursToTime(startH),
    endTime: formatHoursToTime(safeEnd),
  };
}

export function moveMealToDayOrTime(
  meal: MealItem,
  targetIso: string,
  newTime?: string,
): Partial<MealItem> {
  const targetWeekday = getWeekdayPtFromIso(targetIso);
  const patch: Partial<MealItem> = {
    day: targetWeekday,
    ...(meal.date ? { date: targetIso } : {}),
  };
  if (newTime) {
    patch.time = newTime;
    patch.mealSlot = inferMealSlotFromTime(newTime);
  }
  return patch;
}

export function moveWorkoutToDateOrTime(
  workout: WorkoutSession,
  targetIso: string,
  newStartTime?: string,
): Partial<WorkoutSession> {
  const targetWeekday = getWeekdayPtFromIso(targetIso);
  const patch: Partial<WorkoutSession> = {
    date: targetIso,
    weekday: targetWeekday,
  };
  if (newStartTime) {
    const times = getWorkoutEffectiveTimes(workout);
    const dur = Math.max(0.5, calcHoursPerDay(times.startTime, times.endTime));
    const startH = parseTimeToHours(newStartTime);
    patch.startTime = formatHoursToTime(startH);
    patch.endTime = formatHoursToTime(Math.min(23.5, startH + dur));
  }
  return patch;
}

// ---------- MONTH & YEAR CALENDAR BUILDERS (Mon → Sun) ----------

export interface MonthDayCell {
  iso: string | null;
  dayNum: number | null;
}

export function buildMonthGridMonToSun(year: number, monthIndex0: number): MonthDayCell[] {
  const firstIso = `${year}-${String(monthIndex0 + 1).padStart(2, '0')}-01`;
  const startOffset = getMondayIndexFromIso(firstIso);
  const daysInMonth = new Date(Date.UTC(year, monthIndex0 + 1, 0)).getUTCDate();
  const cells: MonthDayCell[] = [];
  for (let i = 0; i < startOffset; i++) {
    cells.push({ iso: null, dayNum: null });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${year}-${String(monthIndex0 + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ iso, dayNum: d });
  }
  return cells;
}

export interface YearDaySummary {
  iso: string;
  dayNum: number;
  taskCount: number;
  workoutCount: number;
  mealCount: number;
  examCount: number;
  intensity: 0 | 1 | 2 | 3;
}

export interface YearMonthSummary {
  monthIndex0: number;
  monthKey: string; // YYYY-MM
  name: string;
  cells: Array<YearDaySummary | null>;
  taskCount: number;
  completedTasks: number;
  plannedHours: number;
  workoutCount: number;
  examCount: number;
  activeDays: number;
}

export interface YearOverviewData {
  year: number;
  months: YearMonthSummary[];
  totalTasks: number;
  completedTasks: number;
  totalPlannedHours: number;
  totalWorkouts: number;
  totalExams: number;
  totalActiveDays: number;
  weeklyMealsCount: number;
}

export function buildYearOverview(
  year: number,
  tasks: TaskItem[],
  workouts: WorkoutSession[],
  meals: MealItem[],
  exams: ConcursoInscrito[],
): YearOverviewData {
  const yearStartIso = `${year}-01-01`;
  const yearEndIso = `${year}-12-31`;

  // Pre-index workouts and exams by date for O(1) lookup
  const workoutsByDate = new Map<string, number>();
  const recurringWorkoutsByWeekday = new Map<WeekdayPt, number>();
  for (const w of workouts) {
    if (w.date >= yearStartIso && w.date <= yearEndIso) {
      workoutsByDate.set(w.date, (workoutsByDate.get(w.date) || 0) + 1);
    }
    if (w.weekday) {
      recurringWorkoutsByWeekday.set(w.weekday, (recurringWorkoutsByWeekday.get(w.weekday) || 0) + 1);
    }
  }

  const mealsByWeekday = new Map<WeekdayPt, number>();
  const mealsByDate = new Map<string, number>();
  for (const m of meals) {
    if (m.date) {
      mealsByDate.set(m.date, (mealsByDate.get(m.date) || 0) + 1);
    } else {
      const wd = normalizeWeekdayPt(m.day);
      if (wd) mealsByWeekday.set(wd, (mealsByWeekday.get(wd) || 0) + 1);
    }
  }

  const examsByDate = new Map<string, number>();
  for (const ex of exams) {
    if (ex.dataProva && ex.dataProva >= yearStartIso && ex.dataProva <= yearEndIso) {
      examsByDate.set(ex.dataProva, (examsByDate.get(ex.dataProva) || 0) + 1);
    }
  }

  const yearTasks = tasks.filter((t) => t.startDate <= yearEndIso && t.endDate >= yearStartIso);
  let totalPlannedHours = 0;
  let totalWorkoutsInYear = 0;
  let totalExamsInYear = 0;
  let totalActiveDays = 0;

  const months: YearMonthSummary[] = MONTHS_PT.map((name, monthIndex0) => {
    const monthKey = `${year}-${String(monthIndex0 + 1).padStart(2, '0')}`;
    const rawCells = buildMonthGridMonToSun(year, monthIndex0);
    const mStartIso = `${monthKey}-01`;
    const lastDayNum = new Date(Date.UTC(year, monthIndex0 + 1, 0)).getUTCDate();
    const mEndIso = `${monthKey}-${String(lastDayNum).padStart(2, '0')}`;

    const monthTasks = yearTasks.filter((t) => t.startDate <= mEndIso && t.endDate >= mStartIso);
    const completedTasks = monthTasks.filter((t) => t.status === 'Concluído').length;

    let monthHours = 0;
    let monthWorkouts = 0;
    let monthExams = 0;
    let activeDays = 0;

    const cells: Array<YearDaySummary | null> = rawCells.map((rc) => {
      if (!rc.iso || rc.dayNum === null) return null;
      const iso = rc.iso;
      const wd = getWeekdayPtFromIso(iso);

      let dayTaskCount = 0;
      let dayMilestoneCount = 0;
      for (const t of monthTasks) {
        if (t.startDate <= iso && t.endDate >= iso) {
          dayTaskCount += 1;
          monthHours += calcHoursPerDay(t.startTime, t.endTime);
          if (t.startDate === iso || t.endDate === iso) {
            dayMilestoneCount += 1;
          }
        }
      }

      const exactWorkouts = workoutsByDate.get(iso) || 0;
      const dayWorkoutCount = exactWorkouts > 0 ? exactWorkouts : recurringWorkoutsByWeekday.get(wd) || 0;
      const dayMealCount = (mealsByDate.get(iso) || 0) + (mealsByWeekday.get(wd) || 0);
      const dayExamCount = examsByDate.get(iso) || 0;

      if (exactWorkouts > 0) monthWorkouts += exactWorkouts;
      else if (dayWorkoutCount > 0) monthWorkouts += 1;

      monthExams += dayExamCount;

      const intensity: 0 | 1 | 2 | 3 =
        dayTaskCount === 0
          ? 0
          : dayMilestoneCount >= 2
            ? 3
            : dayMilestoneCount === 1
              ? 2
              : 1;

      if (dayTaskCount > 0 || exactWorkouts > 0 || dayExamCount > 0) {
        activeDays += 1;
      }

      return {
        iso,
        dayNum: rc.dayNum,
        taskCount: dayTaskCount,
        workoutCount: dayWorkoutCount,
        mealCount: dayMealCount,
        examCount: dayExamCount,
        intensity,
      };
    });

    totalPlannedHours += Math.round(monthHours);
    totalWorkoutsInYear += monthWorkouts;
    totalExamsInYear += monthExams;
    totalActiveDays += activeDays;

    return {
      monthIndex0,
      monthKey,
      name,
      cells,
      taskCount: monthTasks.length,
      completedTasks,
      plannedHours: Math.round(monthHours),
      workoutCount: monthWorkouts,
      examCount: monthExams,
      activeDays,
    };
  });

  return {
    year,
    months,
    totalTasks: yearTasks.length,
    completedTasks: yearTasks.filter((t) => t.status === 'Concluído').length,
    totalPlannedHours,
    totalWorkouts: totalWorkoutsInYear,
    totalExams: totalExamsInYear,
    totalActiveDays,
    weeklyMealsCount: meals.length,
  };
}

const ITA_WORD_REGEX = /\bita\b/i;

export function isItaStudyTask(task: TaskItem): boolean {
  const fields = [task.title, task.subtopic, task.description, ...(task.tags || [])];
  if (fields.some((f) => typeof f === 'string' && ITA_WORD_REGEX.test(f))) {
    return true;
  }
  return false;
}

export function removeItaStudyTasks(
  tasks: TaskItem[],
  subtasks: SubtaskItem[],
): { tasks: TaskItem[]; subtasks: SubtaskItem[]; removedTaskIds: string[] } {
  const removedIds = new Set<string>();
  const removedEapCodes = new Set<string>();
  const keptTasks: TaskItem[] = [];

  for (const t of tasks) {
    if (isItaStudyTask(t)) {
      removedIds.add(t.id);
      if (t.eapCode) removedEapCodes.add(t.eapCode);
    } else {
      keptTasks.push(t);
    }
  }

  const sanitizedTasks = keptTasks.map((t) => {
    const nextDeps = (t.dependencies || []).filter((d) => !removedIds.has(d.targetTaskId));
    const nextDepCode = t.dependencyCode && removedEapCodes.has(t.dependencyCode) ? '' : t.dependencyCode;
    const nextOrg =
      t.organizationName && ITA_WORD_REGEX.test(t.organizationName)
        ? t.organizationName.replace(/\bITA\b/gi, 'Provas')
        : t.organizationName;
    if (
      nextDeps.length !== (t.dependencies || []).length ||
      nextDepCode !== t.dependencyCode ||
      nextOrg !== t.organizationName
    ) {
      return { ...t, dependencies: nextDeps, dependencyCode: nextDepCode, organizationName: nextOrg };
    }
    return t;
  });

  const keptSubtasks = subtasks.filter(
    (s) => !removedIds.has(s.taskId) && !ITA_WORD_REGEX.test(s.title),
  );

  return {
    tasks: sanitizedTasks,
    subtasks: keptSubtasks,
    removedTaskIds: Array.from(removedIds),
  };
}

