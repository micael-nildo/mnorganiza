import React, { useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CalendarDays,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  Dumbbell,
  Edit3,
  GripVertical,
  ListChecks,
  Plus,
  Trash2,
  Utensils,
} from 'lucide-react';
import { MealEditModal, WorkoutEditModal } from './MealWorkoutEditModals';
import {
  getPillarHex,
  type ConcursoInscrito,
  type MealItem,
  type PersonalProfile,
  type PillarDefinition,
  type TaskItem,
  type WorkoutSession,
} from '../types/platform';
import { calcTaskMetrics, calcWeeklyFreeMargin, parseTimeToHours } from '../utils/scheduleMath';
import {
  buildMonthGridMonToSun,
  buildYearOverview,
  formatHoursToTime,
  getDefaultMealTime,
  getMealEffectiveTime,
  getMealsForDay,
  getMondayOfWeek,
  getWeekDatesMonToSun,
  getWeekdayPtFromIso,
  getWorkoutEffectiveTimes,
  getWorkoutsForDay,
  isMealDoneOnDate,
  isWorkoutDoneOnDate,
  moveMealToDayOrTime,
  moveWorkoutToDateOrTime,
  shiftIsoDate,
  shiftTaskToDate,
  shiftTaskToTimeSlot,
  toggleDateInList,
  WEEKDAYS_SHORT_PT,
  type ScheduleDragPayload,
} from '../utils/cronogramaHelpers';

export interface ScheduleCalendarCommonProps {
  tasks: TaskItem[];
  pillars: PillarDefinition[];
  meals: MealItem[];
  workouts: WorkoutSession[];
  exams: ConcursoInscrito[];
  personalProfile: PersonalProfile;
  onOpenNewTask: (preset?: Partial<TaskItem>) => void;
  onOpenEditTask: (task: TaskItem) => void;
  onPatchTask: (id: string, patch: Partial<TaskItem>, toastMsg?: string) => void;
  onAddMeal: (meal: Omit<MealItem, 'id'>) => void;
  onPatchMeal: (id: string, patch: Partial<MealItem>, toastMsg?: string) => void;
  onDeleteMeal: (id: string) => void;
  onAddWorkout: (workout: Omit<WorkoutSession, 'id'>) => void;
  onPatchWorkout: (id: string, patch: Partial<WorkoutSession>, toastMsg?: string) => void;
  onDeleteWorkout: (id: string) => void;
  onToggleWeeklyChecklist: (itemId: string) => void;
  onSelectDayAndNavigate: (isoDate: string) => void;
  onSelectMonthAndNavigate: (monthKey: string) => void;
}

function readDragPayload(
  e: React.DragEvent,
  fallbackRef: React.MutableRefObject<ScheduleDragPayload | null>,
): ScheduleDragPayload | null {
  try {
    const raw = e.dataTransfer.getData('application/json') || e.dataTransfer.getData('text/plain');
    if (raw && raw.startsWith('{')) {
      const parsed = JSON.parse(raw) as ScheduleDragPayload;
      if (parsed && parsed.kind && parsed.id) return parsed;
    }
  } catch {
    // Fallback to ref
  }
  return fallbackRef.current;
}

function writeDragPayload(
  e: React.DragEvent,
  payload: ScheduleDragPayload,
  fallbackRef: React.MutableRefObject<ScheduleDragPayload | null>,
) {
  fallbackRef.current = payload;
  const serialized = JSON.stringify(payload);
  e.dataTransfer.effectAllowed = 'move';
  try {
    e.dataTransfer.setData('application/json', serialized);
    e.dataTransfer.setData('text/plain', serialized);
  } catch {
    // Some synthetic drag events restrict setData
  }
}

function calcMealKcal(m: MealItem): number {
  return Math.round((m.grams / 100) * m.kcalPer100g);
}

function calcMealProtein(m: MealItem): number {
  return Math.round((m.grams / 100) * m.proteinPer100g);
}

// ============================================================================
// 1. DIA VIEW (Mon–Sun Routine: Tarefas + Alimentação + Exercício + Drag & Drop)
// ============================================================================

export const ScheduleDayView: React.FC<
  ScheduleCalendarCommonProps & {
    activeDay: string;
    onChangeActiveDay: (iso: string) => void;
  }
> = ({
  activeDay,
  onChangeActiveDay,
  tasks,
  pillars,
  meals,
  workouts,
  onOpenNewTask,
  onOpenEditTask,
  onPatchTask,
  onAddMeal,
  onPatchMeal,
  onDeleteMeal,
  onAddWorkout,
  onPatchWorkout,
  onDeleteWorkout,
}) => {
  const dragRef = useRef<ScheduleDragPayload | null>(null);
  const [dropTargetKey, setDropTargetKey] = useState<string | null>(null);
  const [editingMeal, setEditingMeal] = useState<MealItem | null>(null);
  const [editingWorkout, setEditingWorkout] = useState<WorkoutSession | null>(null);

  // Quick-add meal state
  const [mealFood, setMealFood] = useState('');
  const [mealSlot, setMealSlot] = useState<MealItem['mealSlot']>('Almoço');
  const [mealTime, setMealTime] = useState('12:30');
  const [mealKcal, setMealKcal] = useState('450');

  // Quick-add workout state
  const [workoutName, setWorkoutName] = useState('');
  const [workoutModality, setWorkoutModality] = useState<WorkoutSession['modality']>('Resistido');
  const [workoutStart, setWorkoutStart] = useState('06:30');
  const [workoutDuration, setWorkoutDuration] = useState('60');

  const weekDays = useMemo(() => getWeekDatesMonToSun(activeDay), [activeDay]);
  const activeWeekday = getWeekdayPtFromIso(activeDay);

  const dayTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.startDate <= activeDay && t.endDate >= activeDay)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [tasks, activeDay],
  );

  const dayMeals = useMemo(() => getMealsForDay(meals, activeDay), [meals, activeDay]);
  const dayWorkouts = useMemo(() => getWorkoutsForDay(workouts, activeDay), [workouts, activeDay]);

  const totalKcal = useMemo(() => dayMeals.reduce((acc, m) => acc + calcMealKcal(m), 0), [dayMeals]);
  const totalProtein = useMemo(() => dayMeals.reduce((acc, m) => acc + calcMealProtein(m), 0), [dayMeals]);

  const handleDropOnTimeSlot = (e: React.DragEvent, slotStart: string) => {
    e.preventDefault();
    setDropTargetKey(null);
    const payload = readDragPayload(e, dragRef);
    dragRef.current = null;
    if (!payload) return;

    if (payload.kind === 'task') {
      const task = tasks.find((t) => t.id === payload.id);
      if (!task) return;
      const patch = shiftTaskToTimeSlot(task, slotStart);
      onPatchTask(task.id, patch, `Tarefa "${task.title}" movida para ${patch.startTime}–${patch.endTime}.`);
    } else if (payload.kind === 'meal') {
      const meal = meals.find((m) => m.id === payload.id);
      if (!meal) return;
      const patch = moveMealToDayOrTime(meal, activeDay, slotStart);
      onPatchMeal(meal.id, patch, `Refeição "${meal.foodName}" movida para ${slotStart}.`);
    } else if (payload.kind === 'workout') {
      const workout = workouts.find((w) => w.id === payload.id);
      if (!workout) return;
      const patch = moveWorkoutToDateOrTime(workout, activeDay, slotStart);
      onPatchWorkout(workout.id, patch, `Treino "${workout.exercise}" movido para ${slotStart}.`);
    }
  };

  const handleDropOnWeekdayBar = (e: React.DragEvent, targetIso: string) => {
    e.preventDefault();
    setDropTargetKey(null);
    const payload = readDragPayload(e, dragRef);
    dragRef.current = null;
    if (!payload) return;
    const targetLabel = getWeekdayPtFromIso(targetIso);

    if (payload.kind === 'task') {
      const task = tasks.find((t) => t.id === payload.id);
      if (!task) return;
      onPatchTask(task.id, shiftTaskToDate(task, targetIso), `Tarefa "${task.title}" movida para ${targetLabel} (${targetIso}).`);
    } else if (payload.kind === 'meal') {
      const meal = meals.find((m) => m.id === payload.id);
      if (!meal) return;
      onPatchMeal(meal.id, moveMealToDayOrTime(meal, targetIso), `Refeição "${meal.foodName}" movida para ${targetLabel}.`);
    } else if (payload.kind === 'workout') {
      const workout = workouts.find((w) => w.id === payload.id);
      if (!workout) return;
      onPatchWorkout(workout.id, moveWorkoutToDateOrTime(workout, targetIso), `Treino "${workout.exercise}" movido para ${targetLabel} (${targetIso}).`);
    }
  };

  const handleQuickAddMeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mealFood.trim()) return;
    const kcalTotal = Math.max(50, Number(mealKcal) || 400);
    onAddMeal({
      day: activeWeekday,
      time: mealTime || getDefaultMealTime(mealSlot),
      mealSlot,
      foodName: mealFood.trim(),
      grams: 300,
      kcalPer100g: Math.round(kcalTotal / 3),
      proteinPer100g: 10,
      carbsPer100g: 14,
      fatPer100g: 3.5,
      isTemplateSeed: false,
    });
    setMealFood('');
  };

  const handleQuickAddWorkout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!workoutName.trim()) return;
    const dur = Math.max(15, Number(workoutDuration) || 45);
    const endTime = formatHoursToTime(parseTimeToHours(workoutStart) + dur / 60);
    onAddWorkout({
      date: activeDay,
      weekday: activeWeekday,
      startTime: workoutStart || '06:30',
      endTime,
      durationMin: dur,
      modality: workoutModality,
      exercise: workoutName.trim(),
      sets: workoutModality === 'Resistido' ? 4 : 1,
      reps: workoutModality === 'Resistido' ? 10 : dur,
      loadKg: 0,
      rpe: 7,
      isTemplateSeed: false,
    });
    setWorkoutName('');
  };

  const timeSlots = useMemo(
    () =>
      Array.from({ length: 13 }, (_, idx) => {
        const startH = 5 + idx * 1.5;
        const endH = startH + 1.5;
        return {
          startH,
          endH,
          slotStart: formatHoursToTime(startH),
          slotEnd: formatHoursToTime(Math.min(23.5, endH)),
        };
      }),
    [],
  );

  return (
    <div className="space-y-5" data-testid="schedule-view-dia">
      {/* Top Bar + Mon-Sun Interactive Strip (also drop zones!) */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-600" />
              <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                Rotina do Dia — {activeWeekday} ({activeDay.slice(8, 10)}/{activeDay.slice(5, 7)}/{activeDay.slice(0, 4)})
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Tarefas do dia, alimentação e exercício físico integrados · Arraste qualquer card entre horários ou solte nos dias de Segunda a Domingo.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChangeActiveDay(shiftIsoDate(activeDay, -1))}
              aria-label="Dia anterior"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              id="active-day-input"
              aria-label="Selecionar data do dia"
              type="date"
              value={activeDay}
              onChange={(e) => e.target.value && onChangeActiveDay(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
            />
            <button
              type="button"
              onClick={() => onChangeActiveDay(shiftIsoDate(activeDay, 1))}
              aria-label="Próximo dia"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mon -> Sun Switcher & Drop Strip */}
        <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="Dias da semana de Segunda a Domingo">
          {weekDays.map((wd) => {
            const isSelected = wd.iso === activeDay;
            const isDropOver = dropTargetKey === `bar-${wd.iso}`;
            const dTasks = tasks.filter((t) => t.startDate <= wd.iso && t.endDate >= wd.iso).length;
            const dMeals = getMealsForDay(meals, wd.iso).length;
            const dWorkouts = getWorkoutsForDay(workouts, wd.iso).length;
            return (
              <button
                key={wd.iso}
                type="button"
                data-testid={`day-bar-${wd.weekday.toLowerCase()}`}
                onClick={() => onChangeActiveDay(wd.iso)}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropTargetKey(`bar-${wd.iso}`);
                }}
                onDragLeave={() => setDropTargetKey((prev) => (prev === `bar-${wd.iso}` ? null : prev))}
                onDrop={(e) => handleDropOnWeekdayBar(e, wd.iso)}
                className={`p-2 rounded-lg border text-left transition-all ${
                  isDropOver
                    ? 'border-indigo-500 ring-2 ring-indigo-500/40 bg-indigo-50 dark:bg-indigo-950/60'
                    : isSelected
                      ? 'border-indigo-600 bg-indigo-50/80 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-100'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-bold truncate">{wd.weekday}</span>
                  <span className="font-mono text-[10px] text-slate-500">{wd.dayMonth}</span>
                </div>
                <div className="mt-1 flex items-center gap-2 text-[10px] font-mono text-slate-500">
                  <span title="Tarefas do dia">{dTasks}T</span>
                  <span className="text-emerald-600 dark:text-emerald-400" title="Refeições">{dMeals}A</span>
                  <span className="text-amber-600 dark:text-amber-400" title="Exercícios">{dWorkouts}E</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3-Column Daily Pillars: Tarefas do Dia | Alimentação | Exercício Físico */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Column 1: Tarefas do dia */}
        <section
          data-testid="day-section-tarefas"
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <ListChecks className="w-4 h-4 text-indigo-600" />
              <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                Tarefas do Dia ({dayTasks.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onOpenNewTask({ startDate: activeDay, endDate: activeDay })}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-[11px] font-semibold hover:bg-indigo-100"
            >
              <Plus className="w-3 h-3" /> Tarefa
            </button>
          </div>

          <div className="space-y-2 flex-1 max-h-[340px] overflow-y-auto pr-1">
            {dayTasks.length === 0 ? (
              <div className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
                Nenhuma tarefa agendada para {activeWeekday}.
              </div>
            ) : (
              dayTasks.map((t) => {
                const isDone = t.status === 'Concluído';
                return (
                  <div
                    key={t.id}
                    draggable
                    data-testid={`day-task-card-${t.id}`}
                    onDragStart={(e) => writeDragPayload(e, { kind: 'task', id: t.id, sourceDate: activeDay }, dragRef)}
                    className="group flex items-start gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50 hover:border-indigo-400 cursor-grab active:cursor-grabbing"
                  >
                    <GripVertical className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                    <button
                      type="button"
                      aria-label={`Marcar tarefa ${t.title}`}
                      onClick={() =>
                        onPatchTask(
                          t.id,
                          { status: isDone ? 'Em andamento' : 'Concluído', progress: isDone ? 50 : 100 },
                          isDone ? `"${t.title}" reaberta.` : `"${t.title}" concluída!`,
                        )
                      }
                      className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                        isDone
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {isDone && <Check className="w-3 h-3" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onOpenEditTask(t)}
                        className={`text-xs font-medium text-left hover:text-indigo-600 line-clamp-2 ${
                          isDone ? 'line-through text-slate-400' : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {t.title}
                      </button>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[10px] font-mono text-slate-500">
                        <span style={{ color: getPillarHex(t.pillar, pillars) }} className="font-semibold">
                          {t.pillar}
                        </span>
                        <span>·</span>
                        <span>{t.startTime}–{t.endTime}</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Column 2: Alimentação */}
        <section
          data-testid="day-section-alimentacao"
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <Utensils className="w-4 h-4 text-emerald-600" />
              <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                Alimentação ({dayMeals.length})
              </h3>
            </div>
            <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
              {totalKcal} kcal · {totalProtein}g P
            </span>
          </div>

          <div className="space-y-2 flex-1 max-h-[250px] overflow-y-auto pr-1">
            {dayMeals.length === 0 ? (
              <div className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
                Nenhuma refeição planejada para {activeWeekday}.
              </div>
            ) : (
              dayMeals.map((m) => {
                const done = isMealDoneOnDate(m, activeDay);
                const mTime = getMealEffectiveTime(m);
                return (
                  <div
                    key={m.id}
                    draggable
                    data-testid={`day-meal-card-${m.id}`}
                    onDragStart={(e) => writeDragPayload(e, { kind: 'meal', id: m.id, sourceDate: activeDay }, dragRef)}
                    className="group flex items-start gap-2 p-2.5 rounded-lg border border-emerald-200/80 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/20 hover:border-emerald-400 cursor-grab active:cursor-grabbing"
                  >
                    <GripVertical className="w-3.5 h-3.5 text-emerald-500/70 mt-0.5 shrink-0" />
                    <button
                      type="button"
                      aria-label={`Concluir refeição ${m.foodName}`}
                      onClick={() =>
                        onPatchMeal(m.id, { doneDates: toggleDateInList(m.doneDates, activeDay) })
                      }
                      className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                        done
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-emerald-400 dark:border-emerald-700'
                      }`}
                    >
                      {done && <Check className="w-3 h-3" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1 text-[10px] font-mono text-emerald-700 dark:text-emerald-400 font-semibold">
                        <span>{m.mealSlot}</span>
                        <span>{mTime} · {calcMealKcal(m)} kcal</span>
                      </div>
                      <div className={`text-xs mt-0.5 ${done ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-100'}`}>
                        {m.foodName}
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        data-testid={`btn-edit-day-meal-${m.id}`}
                        aria-label={`Editar refeição ${m.foodName}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingMeal(m);
                        }}
                        className="p-1 text-slate-400 hover:text-emerald-600 opacity-80 group-hover:opacity-100 cursor-pointer"
                        title="Editar refeição"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Excluir refeição ${m.foodName}`}
                        onClick={() => onDeleteMeal(m.id)}
                        className="p-1 text-slate-400 hover:text-red-600 opacity-70 group-hover:opacity-100 cursor-pointer"
                        title="Excluir refeição"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={handleQuickAddMeal} className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <input
              type="text"
              aria-label="Adicionar refeição do dia"
              value={mealFood}
              onChange={(e) => setMealFood(e.target.value)}
              placeholder={`Nova refeição (${activeWeekday})...`}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
            />
            <div className="flex items-center gap-1.5">
              <select
                aria-label="Turno da refeição"
                value={mealSlot}
                onChange={(e) => {
                  const nextSlot = e.target.value as MealItem['mealSlot'];
                  setMealSlot(nextSlot);
                  setMealTime(getDefaultMealTime(nextSlot));
                }}
                className="flex-1 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px]"
              >
                <option value="Café da Manhã">Café da Manhã</option>
                <option value="Almoço">Almoço</option>
                <option value="Lanche">Lanche</option>
                <option value="Jantar">Jantar</option>
              </select>
              <input
                type="time"
                aria-label="Horário da refeição"
                value={mealTime}
                onChange={(e) => setMealTime(e.target.value)}
                className="w-20 px-1.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px] font-mono"
              />
              <input
                type="number"
                aria-label="Calorias da refeição"
                value={mealKcal}
                onChange={(e) => setMealKcal(e.target.value)}
                min={50}
                max={2500}
                className="w-16 px-1.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px] font-mono"
                title="kcal"
              />
              <button
                type="submit"
                data-testid="btn-add-day-meal"
                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold whitespace-nowrap"
              >
                + Refeição
              </button>
            </div>
          </form>
        </section>

        {/* Column 3: Exercício Físico */}
        <section
          data-testid="day-section-exercicio"
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <Dumbbell className="w-4 h-4 text-amber-600" />
              <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                Exercício Físico ({dayWorkouts.length})
              </h3>
            </div>
            <span className="font-mono text-[11px] text-amber-700 dark:text-amber-400 font-semibold">
              {dayWorkouts.reduce((acc, w) => acc + (w.durationMin || 45), 0)} min
            </span>
          </div>

          <div className="space-y-2 flex-1 max-h-[250px] overflow-y-auto pr-1">
            {dayWorkouts.length === 0 ? (
              <div className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
                Nenhum exercício físico agendado para {activeWeekday}.
              </div>
            ) : (
              dayWorkouts.map((w) => {
                const done = isWorkoutDoneOnDate(w, activeDay);
                const times = getWorkoutEffectiveTimes(w);
                return (
                  <div
                    key={w.id}
                    draggable
                    data-testid={`day-workout-card-${w.id}`}
                    onDragStart={(e) => writeDragPayload(e, { kind: 'workout', id: w.id, sourceDate: activeDay }, dragRef)}
                    className="group flex items-start gap-2 p-2.5 rounded-lg border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/40 dark:bg-amber-950/20 hover:border-amber-400 cursor-grab active:cursor-grabbing"
                  >
                    <GripVertical className="w-3.5 h-3.5 text-amber-500/70 mt-0.5 shrink-0" />
                    <button
                      type="button"
                      aria-label={`Concluir treino ${w.exercise}`}
                      onClick={() =>
                        onPatchWorkout(w.id, {
                          doneDates: toggleDateInList(w.doneDates, activeDay),
                          done: w.date === activeDay ? !done : w.done,
                        })
                      }
                      className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                        done
                          ? 'bg-amber-600 border-amber-600 text-white'
                          : 'border-amber-400 dark:border-amber-700'
                      }`}
                    >
                      {done && <Check className="w-3 h-3" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1 text-[10px] font-mono text-amber-700 dark:text-amber-400 font-semibold">
                        <span>{w.modality}</span>
                        <span>{times.startTime}–{times.endTime}</span>
                      </div>
                      <div className={`text-xs font-medium mt-0.5 ${done ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-100'}`}>
                        {w.exercise}
                      </div>
                      <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                        {w.modality === 'Resistido'
                          ? `${w.sets}×${w.reps}${w.loadKg > 0 ? ` · ${w.loadKg} kg` : ''} · RPE ${w.rpe}`
                          : `${w.durationMin || w.reps} min · RPE ${w.rpe}`}
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        data-testid={`btn-edit-day-workout-${w.id}`}
                        aria-label={`Editar exercício ${w.exercise}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingWorkout(w);
                        }}
                        className="p-1 text-slate-400 hover:text-amber-600 opacity-80 group-hover:opacity-100 cursor-pointer"
                        title="Editar exercício físico"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Excluir treino ${w.exercise}`}
                        onClick={() => onDeleteWorkout(w.id)}
                        className="p-1 text-slate-400 hover:text-red-600 opacity-70 group-hover:opacity-100 cursor-pointer"
                        title="Excluir exercício físico"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={handleQuickAddWorkout} className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <input
              type="text"
              aria-label="Adicionar exercício físico do dia"
              value={workoutName}
              onChange={(e) => setWorkoutName(e.target.value)}
              placeholder={`Novo exercício (${activeWeekday})...`}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
            />
            <div className="flex items-center gap-1.5">
              <select
                aria-label="Modalidade do exercício"
                value={workoutModality}
                onChange={(e) => setWorkoutModality(e.target.value as WorkoutSession['modality'])}
                className="flex-1 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px]"
              >
                <option value="Resistido">Resistido</option>
                <option value="Aeróbico Zona 2">Aeróbico Zona 2</option>
                <option value="Mobilidade">Mobilidade</option>
              </select>
              <input
                type="time"
                aria-label="Horário do exercício"
                value={workoutStart}
                onChange={(e) => setWorkoutStart(e.target.value)}
                className="w-20 px-1.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px] font-mono"
              />
              <input
                type="number"
                aria-label="Duração em minutos"
                value={workoutDuration}
                onChange={(e) => setWorkoutDuration(e.target.value)}
                min={10}
                max={240}
                className="w-14 px-1.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px] font-mono"
                title="minutos"
              />
              <button
                type="submit"
                data-testid="btn-add-day-workout"
                className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold whitespace-nowrap"
              >
                + Treino
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* Interactive Timeline 05:00 – 23:30 with Drag & Drop across Time Slots */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
              Linha do Tempo do Dia (05:00 às 23:30) — Arraste e Solte para Reagendar Horários
            </h3>
            <p className="text-[11px] text-slate-500">
              Arraste tarefas, refeições ou treinos para qualquer faixa de horário abaixo ou para os dias da semana no topo.
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-indigo-500" /> Tarefas</span>
            <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Alimentação</span>
            <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" /> Exercício</span>
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {timeSlots.map(({ startH, endH, slotStart, slotEnd }) => {
            const slotTasks = dayTasks.filter((t) => {
              const ts = parseTimeToHours(t.startTime);
              const te = parseTimeToHours(t.endTime);
              return ts < endH && te > startH;
            });
            const slotMeals = dayMeals.filter((m) => {
              const mh = parseTimeToHours(getMealEffectiveTime(m));
              return mh >= startH && mh < endH;
            });
            const slotWorkouts = dayWorkouts.filter((w) => {
              const times = getWorkoutEffectiveTimes(w);
              const ws = parseTimeToHours(times.startTime);
              const we = parseTimeToHours(times.endTime);
              return ws < endH && we > startH;
            });

            const slotKey = `slot-${slotStart}`;
            const isOver = dropTargetKey === slotKey;

            return (
              <div
                key={slotStart}
                data-testid={`day-slot-${slotStart}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropTargetKey(slotKey);
                }}
                onDragLeave={() => setDropTargetKey((prev) => (prev === slotKey ? null : prev))}
                onDrop={(e) => handleDropOnTimeSlot(e, slotStart)}
                className={`py-2.5 px-2 -mx-2 rounded-lg flex flex-col sm:flex-row sm:items-center gap-3 transition-colors ${
                  isOver ? 'bg-indigo-50/90 dark:bg-indigo-950/50 ring-2 ring-indigo-500/50' : ''
                }`}
              >
                <div className="w-28 shrink-0 font-mono text-xs text-slate-500 tabular-nums">
                  {slotStart} – {slotEnd}
                </div>
                <div className="flex-1 flex flex-wrap items-center gap-2">
                  {slotWorkouts.map((w) => {
                    const times = getWorkoutEffectiveTimes(w);
                    return (
                      <div
                        key={`slot-w-${w.id}`}
                        draggable
                        data-testid={`timeline-workout-${w.id}`}
                        onDragStart={(e) => writeDragPayload(e, { kind: 'workout', id: w.id, sourceDate: activeDay }, dragRef)}
                        className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-xs cursor-grab active:cursor-grabbing"
                      >
                        <GripVertical className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <Dumbbell className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <button
                          type="button"
                          onClick={() => setEditingWorkout(w)}
                          className="text-left hover:underline cursor-pointer"
                          title="Clique para editar exercício"
                        >
                          <div className="font-semibold text-amber-950 dark:text-amber-100">{w.exercise}</div>
                          <div className="text-[10px] font-mono text-amber-700 dark:text-amber-400">
                            {w.modality} · {times.startTime}–{times.endTime}
                          </div>
                        </button>
                        <button
                          type="button"
                          aria-label={`Editar treino ${w.exercise} na linha do tempo`}
                          onClick={() => setEditingWorkout(w)}
                          className="p-1 text-amber-600/80 hover:text-amber-800 dark:hover:text-amber-200 cursor-pointer"
                          title="Editar exercício"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}

                  {slotMeals.map((m) => (
                    <div
                      key={`slot-m-${m.id}`}
                      draggable
                      data-testid={`timeline-meal-${m.id}`}
                      onDragStart={(e) => writeDragPayload(e, { kind: 'meal', id: m.id, sourceDate: activeDay }, dragRef)}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-xs cursor-grab active:cursor-grabbing"
                    >
                      <GripVertical className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <Utensils className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <button
                        type="button"
                        onClick={() => setEditingMeal(m)}
                        className="text-left hover:underline cursor-pointer"
                        title="Clique para editar refeição"
                      >
                        <div className="font-semibold text-emerald-950 dark:text-emerald-100">
                          {m.mealSlot}: {m.foodName}
                        </div>
                        <div className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400">
                          {getMealEffectiveTime(m)} · {calcMealKcal(m)} kcal
                        </div>
                      </button>
                      <button
                        type="button"
                        aria-label={`Editar refeição ${m.foodName} na linha do tempo`}
                        onClick={() => setEditingMeal(m)}
                        className="p-1 text-emerald-600/80 hover:text-emerald-800 dark:hover:text-emerald-200 cursor-pointer"
                        title="Editar refeição"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}

                  {slotTasks.map((t) => (
                    <div
                      key={`slot-t-${t.id}`}
                      draggable
                      data-testid={`timeline-task-${t.id}`}
                      onDragStart={(e) => writeDragPayload(e, { kind: 'task', id: t.id, sourceDate: activeDay }, dragRef)}
                      className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-xs min-w-[240px] cursor-grab active:cursor-grabbing hover:border-indigo-400"
                    >
                      <div className="flex items-start gap-1.5">
                        <GripVertical className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                        <div>
                          <button
                            type="button"
                            onClick={() => onOpenEditTask(t)}
                            className="font-semibold text-slate-900 dark:text-white hover:underline text-left"
                          >
                            {t.eapCode} · {t.title}
                          </button>
                          <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                            <span style={{ color: getPillarHex(t.pillar, pillars) }} className="font-semibold">
                              {t.pillar}
                            </span>{' '}
                            · {t.startTime}–{t.endTime} ({calcTaskMetrics(t).hoursPerDay}h/dia)
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const nextEnd = Math.min(23.5, parseTimeToHours(t.endTime) + 0.5);
                          onPatchTask(t.id, { endTime: formatHoursToTime(nextEnd) });
                        }}
                        className="px-2 py-1 rounded border border-slate-300 dark:border-slate-600 text-[11px] hover:bg-white dark:hover:bg-slate-900 whitespace-nowrap"
                      >
                        +30m
                      </button>
                    </div>
                  ))}

                  {isOver && (
                    <span className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 px-2">
                      Soltar em {slotStart}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenNewTask({ startDate: activeDay, endDate: activeDay, startTime: slotStart, endTime: slotEnd })}
                    className="px-2.5 py-1.5 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-[11px] text-slate-500 hover:text-slate-900 dark:hover:text-white hover:border-slate-400"
                  >
                    + Bloco 90m
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {editingMeal && (
        <MealEditModal
          meal={editingMeal}
          onClose={() => setEditingMeal(null)}
          onSave={(id, patch) => {
            onPatchMeal(id, patch, `Refeição "${patch.foodName || editingMeal.foodName}" atualizada.`);
            setEditingMeal(null);
          }}
          onDelete={(id) => {
            onDeleteMeal(id);
            setEditingMeal(null);
          }}
        />
      )}

      {editingWorkout && (
        <WorkoutEditModal
          workout={editingWorkout}
          onClose={() => setEditingWorkout(null)}
          onSave={(id, patch) => {
            onPatchWorkout(id, patch, `Exercício "${patch.exercise || editingWorkout.exercise}" atualizado.`);
            setEditingWorkout(null);
          }}
          onDelete={(id) => {
            onDeleteWorkout(id);
            setEditingWorkout(null);
          }}
        />
      )}
    </div>
  );
};

// ============================================================================
// 2. SEMANA VIEW (Monday → Sunday with Tarefas, Alimentação, Exercício & DnD)
// ============================================================================

export const ScheduleWeekView: React.FC<
  ScheduleCalendarCommonProps & {
    activeWeekStart: string;
    onChangeWeekStart: (iso: string) => void;
  }
> = ({
  activeWeekStart,
  onChangeWeekStart,
  tasks,
  pillars,
  meals,
  workouts,
  personalProfile,
  onOpenNewTask,
  onOpenEditTask,
  onPatchTask,
  onPatchMeal,
  onDeleteMeal,
  onPatchWorkout,
  onDeleteWorkout,
  onToggleWeeklyChecklist,
  onSelectDayAndNavigate,
}) => {
  const dragRef = useRef<ScheduleDragPayload | null>(null);
  const [dropDayIso, setDropDayIso] = useState<string | null>(null);
  const [editingMeal, setEditingMeal] = useState<MealItem | null>(null);
  const [editingWorkout, setEditingWorkout] = useState<WorkoutSession | null>(null);

  const mondayIso = useMemo(() => getMondayOfWeek(activeWeekStart), [activeWeekStart]);
  const weekDays = useMemo(() => getWeekDatesMonToSun(mondayIso), [mondayIso]);
  const weeklyMargin = useMemo(() => calcWeeklyFreeMargin(tasks, mondayIso), [tasks, mondayIso]);

  const handleDropOnDay = (e: React.DragEvent, targetIso: string) => {
    e.preventDefault();
    setDropDayIso(null);
    const payload = readDragPayload(e, dragRef);
    dragRef.current = null;
    if (!payload) return;
    const targetWeekday = getWeekdayPtFromIso(targetIso);

    if (payload.kind === 'task') {
      const task = tasks.find((t) => t.id === payload.id);
      if (!task) return;
      onPatchTask(task.id, shiftTaskToDate(task, targetIso), `Tarefa "${task.title}" movida para ${targetWeekday} (${targetIso}).`);
    } else if (payload.kind === 'meal') {
      const meal = meals.find((m) => m.id === payload.id);
      if (!meal) return;
      onPatchMeal(meal.id, moveMealToDayOrTime(meal, targetIso), `Refeição "${meal.foodName}" movida para ${targetWeekday}.`);
    } else if (payload.kind === 'workout') {
      const workout = workouts.find((w) => w.id === payload.id);
      if (!workout) return;
      onPatchWorkout(workout.id, moveWorkoutToDateOrTime(workout, targetIso), `Treino "${workout.exercise}" movido para ${targetWeekday} (${targetIso}).`);
    }
  };

  return (
    <div className="space-y-4" data-testid="schedule-view-semana">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeWeekStart(shiftIsoDate(mondayIso, -7))}
            aria-label="Semana anterior"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <label htmlFor="week-start-input" className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Semana (Seg → Dom):
          </label>
          <input
            id="week-start-input"
            type="date"
            value={mondayIso}
            onChange={(e) => e.target.value && onChangeWeekStart(getMondayOfWeek(e.target.value))}
            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
          />
          <button
            type="button"
            onClick={() => onChangeWeekStart(shiftIsoDate(mondayIso, 7))}
            aria-label="Próxima semana"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono text-slate-500">
            {weekDays[0].label} até {weekDays[6].label}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums">
          <span>
            Alocado: <strong className="font-mono">{weeklyMargin.scheduledHours} h</strong>
          </span>
          <span
            className={
              weeklyMargin.meetsTarget
                ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                : 'text-red-600 dark:text-red-400 font-semibold'
            }
          >
            Margem Livre: {weeklyMargin.freeMarginPct}% ({weeklyMargin.meetsTarget ? 'Meta ≥ 15%' : 'Abaixo de 15%'})
          </span>
        </div>
      </div>

      {/* 7-Day Monday -> Sunday Drag & Drop Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-7 gap-3">
        {weekDays.map((day) => {
          const dayTasks = tasks.filter((t) => t.startDate <= day.iso && t.endDate >= day.iso);
          const dayMeals = getMealsForDay(meals, day.iso);
          const dayWorkouts = getWorkoutsForDay(workouts, day.iso);
          const isOver = dropDayIso === day.iso;

          return (
            <div
              key={day.iso}
              data-testid={`week-day-col-${day.iso}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDropDayIso(day.iso);
              }}
              onDragLeave={() => setDropDayIso((prev) => (prev === day.iso ? null : prev))}
              onDrop={(e) => handleDropOnDay(e, day.iso)}
              className={`rounded-xl border p-3 flex flex-col gap-3 min-h-[420px] transition-all ${
                isOver
                  ? 'border-indigo-500 ring-2 ring-indigo-500/40 bg-indigo-50/70 dark:bg-indigo-950/40'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
              }`}
            >
              {/* Day Column Header */}
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <button
                  type="button"
                  onClick={() => onSelectDayAndNavigate(day.iso)}
                  className="text-left group"
                  title="Abrir rotina detalhada deste dia"
                >
                  <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-indigo-600">
                    {day.weekday}
                  </div>
                  <div className="font-mono text-[10px] text-slate-500">{day.dayMonth}</div>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenNewTask({ startDate: day.iso, endDate: day.iso })}
                  aria-label={`Adicionar tarefa em ${day.iso}`}
                  className="p-1 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* 1. Tarefas do dia */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  <span className="inline-flex items-center gap-1">
                    <ListChecks className="w-3 h-3" /> Tarefas ({dayTasks.length})
                  </span>
                </div>
                {dayTasks.length === 0 ? (
                  <div className="text-[10px] text-slate-400 italic px-1">Sem tarefas</div>
                ) : (
                  dayTasks.slice(0, 3).map((t) => (
                    <div
                      key={t.id}
                      draggable
                      data-testid={`week-task-card-${t.id}-${day.iso}`}
                      onDragStart={(e) => writeDragPayload(e, { kind: 'task', id: t.id, sourceDate: day.iso }, dragRef)}
                      onClick={() => onOpenEditTask(t)}
                      className="p-1.5 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 hover:border-indigo-400 cursor-grab active:cursor-grabbing transition-colors"
                    >
                      <div className="flex items-center justify-between gap-1 text-[10px] font-semibold">
                        <span style={{ color: getPillarHex(t.pillar, pillars) }} className="truncate">
                          {t.pillar}
                        </span>
                        <span className="font-mono text-slate-400 shrink-0">{t.startTime}</span>
                      </div>
                      <div className="text-[11px] font-medium text-slate-900 dark:text-slate-100 line-clamp-1 mt-0.5">
                        {t.title}
                      </div>
                    </div>
                  ))
                )}
                {dayTasks.length > 3 && (
                  <button
                    type="button"
                    onClick={() => onSelectDayAndNavigate(day.iso)}
                    className="w-full text-[10px] text-indigo-600 dark:text-indigo-400 hover:underline text-center"
                  >
                    +{dayTasks.length - 3} tarefas · ver dia
                  </button>
                )}
              </div>

              {/* 2. Exercício Físico */}
              <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  <span className="inline-flex items-center gap-1">
                    <Dumbbell className="w-3 h-3" /> Exercício ({dayWorkouts.length})
                  </span>
                </div>
                {dayWorkouts.length === 0 ? (
                  <div className="text-[10px] text-slate-400 italic px-1">Descanso</div>
                ) : (
                  dayWorkouts.map((w) => {
                    const done = isWorkoutDoneOnDate(w, day.iso);
                    const times = getWorkoutEffectiveTimes(w);
                    return (
                      <div
                        key={w.id}
                        draggable
                        data-testid={`week-workout-card-${w.id}`}
                        onDragStart={(e) => writeDragPayload(e, { kind: 'workout', id: w.id, sourceDate: day.iso }, dragRef)}
                        className="flex items-start gap-1.5 p-1.5 rounded-lg border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/40 dark:bg-amber-950/20 cursor-grab active:cursor-grabbing"
                      >
                        <button
                          type="button"
                          aria-label={`Marcar exercício ${w.exercise}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onPatchWorkout(w.id, {
                              doneDates: toggleDateInList(w.doneDates, day.iso),
                              done: w.date === day.iso ? !done : w.done,
                            });
                          }}
                          className={`mt-0.5 w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${
                            done
                              ? 'bg-amber-600 border-amber-600 text-white'
                              : 'border-amber-400 dark:border-amber-700'
                          }`}
                        >
                          {done && <Check className="w-2.5 h-2.5" />}
                        </button>
                        <div className="min-w-0 flex-1">
                          <div className="text-[10px] font-mono text-amber-700 dark:text-amber-400 font-semibold truncate">
                            {times.startTime} · {w.modality}
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingWorkout(w);
                            }}
                            className={`text-left text-[11px] line-clamp-2 hover:underline cursor-pointer ${done ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-200'}`}
                            title="Clique para editar exercício"
                          >
                            {w.exercise}
                          </button>
                        </div>
                        <button
                          type="button"
                          data-testid={`btn-edit-week-workout-${w.id}`}
                          aria-label={`Editar exercício ${w.exercise}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingWorkout(w);
                          }}
                          className="p-0.5 text-amber-600/70 hover:text-amber-800 dark:hover:text-amber-300 shrink-0 cursor-pointer"
                          title="Editar exercício"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              {/* 3. Alimentação */}
              <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  <span className="inline-flex items-center gap-1">
                    <Utensils className="w-3 h-3" /> Alimentação ({dayMeals.length})
                  </span>
                </div>
                {dayMeals.length === 0 ? (
                  <div className="text-[10px] text-slate-400 italic px-1">Sem refeições</div>
                ) : (
                  dayMeals.map((m) => {
                    const done = isMealDoneOnDate(m, day.iso);
                    return (
                      <div
                        key={m.id}
                        draggable
                        data-testid={`week-meal-card-${m.id}`}
                        onDragStart={(e) => writeDragPayload(e, { kind: 'meal', id: m.id, sourceDate: day.iso }, dragRef)}
                        className="flex items-start gap-1.5 p-1.5 rounded-lg border border-emerald-200/70 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/20 cursor-grab active:cursor-grabbing"
                      >
                        <button
                          type="button"
                          aria-label={`Marcar refeição ${m.mealSlot} ${day.weekday}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onPatchMeal(m.id, { doneDates: toggleDateInList(m.doneDates, day.iso) });
                          }}
                          className={`mt-0.5 w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${
                            done
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-emerald-400 dark:border-emerald-700'
                          }`}
                        >
                          {done && <Check className="w-2.5 h-2.5" />}
                        </button>
                        <div className="min-w-0 flex-1">
                          <div className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 font-semibold truncate">
                            {getMealEffectiveTime(m)} · {m.mealSlot}
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingMeal(m);
                            }}
                            className={`text-left text-[11px] truncate max-w-full hover:underline cursor-pointer block ${done ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-200'}`}
                            title="Clique para editar refeição"
                          >
                            {m.foodName}
                          </button>
                        </div>
                        <button
                          type="button"
                          data-testid={`btn-edit-week-meal-${m.id}`}
                          aria-label={`Editar refeição ${m.foodName}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingMeal(m);
                          }}
                          className="p-0.5 text-emerald-600/70 hover:text-emerald-800 dark:hover:text-emerald-300 shrink-0 cursor-pointer"
                          title="Editar refeição"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Checklist de Revisão Semanal */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="flex items-center gap-2 mb-3">
          <CheckSquare className="w-4 h-4 text-emerald-600" />
          <h3 className="font-display font-semibold text-sm">Checklist de Revisão Semanal</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {personalProfile.weeklyReviewChecklist.map((item) => (
            <label key={item.id} className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={item.done}
                onChange={() => onToggleWeeklyChecklist(item.id)}
                className="rounded border-slate-300"
              />
              <span className={item.done ? 'line-through text-slate-400' : ''}>{item.item}</span>
            </label>
          ))}
        </div>
      </div>

      {editingMeal && (
        <MealEditModal
          meal={editingMeal}
          onClose={() => setEditingMeal(null)}
          onSave={(id, patch) => {
            onPatchMeal(id, patch, `Refeição "${patch.foodName || editingMeal.foodName}" atualizada.`);
            setEditingMeal(null);
          }}
          onDelete={(id) => {
            onDeleteMeal(id);
            setEditingMeal(null);
          }}
        />
      )}

      {editingWorkout && (
        <WorkoutEditModal
          workout={editingWorkout}
          onClose={() => setEditingWorkout(null)}
          onSave={(id, patch) => {
            onPatchWorkout(id, patch, `Exercício "${patch.exercise || editingWorkout.exercise}" atualizado.`);
            setEditingWorkout(null);
          }}
          onDelete={(id) => {
            onDeleteWorkout(id);
            setEditingWorkout(null);
          }}
        />
      )}
    </div>
  );
};

// ============================================================================
// 3. MÊS VIEW (Mon → Sun Calendar Grid with Full Drag & Drop Across Days)
// ============================================================================

export const ScheduleMonthView: React.FC<
  ScheduleCalendarCommonProps & {
    activeMonth: string;
    onChangeActiveMonth: (monthKey: string) => void;
  }
> = ({
  activeMonth,
  onChangeActiveMonth,
  tasks,
  pillars,
  meals,
  workouts,
  exams,
  onOpenNewTask,
  onOpenEditTask,
  onPatchTask,
  onPatchMeal,
  onPatchWorkout,
  onDeleteWorkout,
  onSelectDayAndNavigate,
}) => {
  const dragRef = useRef<ScheduleDragPayload | null>(null);
  const [dropCellIso, setDropCellIso] = useState<string | null>(null);
  const [editingWorkout, setEditingWorkout] = useState<WorkoutSession | null>(null);

  const [yearNum, monthNum] = useMemo(() => {
    const parts = activeMonth.split('-').map(Number);
    return [parts[0] || 2026, parts[1] || 12];
  }, [activeMonth]);

  const monthCells = useMemo(() => buildMonthGridMonToSun(yearNum, monthNum - 1), [yearNum, monthNum]);

  const stepMonth = (delta: number) => {
    const d = new Date(Date.UTC(yearNum, monthNum - 1 + delta, 1));
    const nextKey = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    onChangeActiveMonth(nextKey);
  };

  const handleDropOnCell = (e: React.DragEvent, targetIso: string) => {
    e.preventDefault();
    setDropCellIso(null);
    const payload = readDragPayload(e, dragRef);
    dragRef.current = null;
    if (!payload) return;

    if (payload.kind === 'task') {
      const task = tasks.find((t) => t.id === payload.id);
      if (!task) return;
      onPatchTask(task.id, shiftTaskToDate(task, targetIso), `Tarefa "${task.title}" movida para ${targetIso}.`);
    } else if (payload.kind === 'workout') {
      const workout = workouts.find((w) => w.id === payload.id);
      if (!workout) return;
      onPatchWorkout(workout.id, moveWorkoutToDateOrTime(workout, targetIso), `Treino "${workout.exercise}" movido para ${targetIso}.`);
    } else if (payload.kind === 'meal') {
      const meal = meals.find((m) => m.id === payload.id);
      if (!meal) return;
      onPatchMeal(meal.id, moveMealToDayOrTime(meal, targetIso), `Refeição "${meal.foodName}" movida para ${getWeekdayPtFromIso(targetIso)}.`);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4" data-testid="schedule-view-mes">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-indigo-600" />
            <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
              Calendário Mensal — Arrasta e Solta de Tarefas, Treinos e Marcos
            </h2>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Arraste tarefas ou exercícios para qualquer dia do mês · Clique no número do dia para abrir a rotina completa (Dia).
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => stepMonth(-1)}
            aria-label="Mês anterior"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <input
            type="month"
            aria-label="Selecionar mês"
            value={activeMonth}
            onChange={(e) => e.target.value && onChangeActiveMonth(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
          />
          <button
            type="button"
            onClick={() => stepMonth(1)}
            aria-label="Próximo mês"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mon -> Sun Weekday Headers */}
      <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold text-slate-500">
        {WEEKDAYS_SHORT_PT.map((d) => (
          <div key={d} className="py-1">{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-2">
        {monthCells.map((cell, idx) => {
          if (!cell.iso) {
            return <div key={`empty-${idx}`} className="min-h-[112px] rounded-lg bg-slate-50/40 dark:bg-slate-950/30" />;
          }

          const iso = cell.iso;
          const starts = tasks.filter((t) => t.startDate === iso);
          const ends = tasks.filter((t) => t.endDate === iso && t.startDate !== iso);
          const dayExams = exams.filter((c) => c.dataProva === iso);
          const dayWorkouts = getWorkoutsForDay(workouts, iso);
          const dayMealsCount = getMealsForDay(meals, iso).length;
          const isOver = dropCellIso === iso;

          return (
            <div
              key={iso}
              data-testid={`month-day-cell-${iso}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDropCellIso(iso);
              }}
              onDragLeave={() => setDropCellIso((prev) => (prev === iso ? null : prev))}
              onDrop={(e) => handleDropOnCell(e, iso)}
              className={`min-h-[116px] rounded-lg border p-2 text-left flex flex-col gap-1 transition-all ${
                isOver
                  ? 'border-indigo-500 ring-2 ring-indigo-500/40 bg-indigo-50/80 dark:bg-indigo-950/50'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={() => onSelectDayAndNavigate(iso)}
                  className="font-mono text-xs font-bold tabular-nums text-slate-800 dark:text-slate-100 hover:text-indigo-600"
                  title="Abrir rotina do dia"
                >
                  {cell.dayNum}
                </button>
                <div className="flex items-center gap-1">
                  {dayMealsCount > 0 && (
                    <span
                      className="inline-flex items-center gap-0.5 text-[10px] font-mono text-emerald-600 dark:text-emerald-400"
                      title={`${dayMealsCount} refeições planejadas`}
                    >
                      <Utensils className="w-2.5 h-2.5" />
                      {dayMealsCount}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenNewTask({ startDate: iso, endDate: iso })}
                    aria-label={`Nova tarefa em ${iso}`}
                    className="text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {dayExams.map((ex) => (
                <div key={ex.id} className="text-[10px] font-semibold text-indigo-700 dark:text-indigo-400 truncate">
                  Prova: {ex.orgao}
                </div>
              ))}

              {dayWorkouts.slice(0, 1).map((w) => (
                <div
                  key={`mw-${w.id}-${iso}`}
                  draggable
                  data-testid={`month-workout-${w.id}-${iso}`}
                  onDragStart={(e) => writeDragPayload(e, { kind: 'workout', id: w.id, sourceDate: iso }, dragRef)}
                  onClick={() => setEditingWorkout(w)}
                  className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-900/50 hover:border-amber-400 text-[10px] text-amber-800 dark:text-amber-300 truncate cursor-pointer"
                  title={`Clique para editar ou arraste para mover treino: ${w.exercise}`}
                >
                  <Dumbbell className="w-2.5 h-2.5 shrink-0" />
                  <span className="truncate">{w.exercise}</span>
                </div>
              ))}

              {starts.slice(0, 2).map((t) => (
                <div
                  key={t.id}
                  draggable
                  data-testid={`month-task-${t.id}`}
                  onDragStart={(e) => writeDragPayload(e, { kind: 'task', id: t.id, sourceDate: iso }, dragRef)}
                  onClick={() => onOpenEditTask(t)}
                  className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100/90 dark:bg-slate-800/80 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-[10px] font-medium text-slate-800 dark:text-slate-200 truncate cursor-grab active:cursor-grabbing"
                  title={`Arraste para mudar a data de início: ${t.title}`}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: getPillarHex(t.pillar, pillars) }}
                  />
                  <span className="truncate">{t.eapCode} {t.title}</span>
                </div>
              ))}

              {ends.slice(0, 1).map((t) => (
                <button
                  key={`end-${t.id}`}
                  type="button"
                  onClick={() => onOpenEditTask(t)}
                  className="text-[10px] truncate text-left text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  ✓ Entrega {t.deliverableCode || t.eapCode}
                </button>
              ))}

              {starts.length > 2 && (
                <button
                  type="button"
                  onClick={() => onSelectDayAndNavigate(iso)}
                  className="text-[10px] text-indigo-600 dark:text-indigo-400 hover:underline text-left"
                >
                  +{starts.length - 2} mais
                </button>
              )}
            </div>
          );
        })}
      </div>

      {editingWorkout && (
        <WorkoutEditModal
          workout={editingWorkout}
          onClose={() => setEditingWorkout(null)}
          onSave={(id, patch) => {
            onPatchWorkout(id, patch, `Exercício "${patch.exercise || editingWorkout.exercise}" atualizado.`);
            setEditingWorkout(null);
          }}
          onDelete={(id) => {
            onDeleteWorkout(id);
            setEditingWorkout(null);
          }}
        />
      )}
    </div>
  );
};

// ============================================================================
// 4. ANO VIEW (12-Month Annual Calendar & Density Overview)
// ============================================================================

export const ScheduleYearView: React.FC<{
  activeYear: number;
  onChangeActiveYear: (year: number) => void;
  tasks: TaskItem[];
  workouts: WorkoutSession[];
  meals: MealItem[];
  exams: ConcursoInscrito[];
  onSelectMonth: (monthKey: string) => void;
  onSelectDay: (isoDate: string) => void;
}> = ({
  activeYear,
  onChangeActiveYear,
  tasks,
  workouts,
  meals,
  exams,
  onSelectMonth,
  onSelectDay,
}) => {
  const overview = useMemo(
    () => buildYearOverview(activeYear, tasks, workouts, meals, exams),
    [activeYear, tasks, workouts, meals, exams],
  );

  const dayHeatClass = (intensity: 0 | 1 | 2 | 3, hasExam: boolean) => {
    if (hasExam) return 'bg-rose-500 text-white font-bold';
    if (intensity === 3) return 'bg-indigo-600 text-white font-semibold';
    if (intensity === 2) return 'bg-indigo-200 dark:bg-indigo-800/80 text-indigo-950 dark:text-indigo-100 font-medium';
    if (intensity === 1) return 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300';
    return 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800';
  };

  return (
    <div className="space-y-5" data-testid="schedule-view-ano">
      {/* Year Header + KPIs */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-indigo-600" />
              <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                Visão Anual — Calendário Completo {activeYear}
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Acompanhe os 12 meses de tarefas, horas planejadas, treinos e provas · Clique em um mês ou dia para abrir o detalhe.
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChangeActiveYear(activeYear - 1)}
              aria-label="Ano anterior"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            {[2026, 2027, 2028].map((yr) => (
              <button
                key={yr}
                type="button"
                data-testid={`btn-year-${yr}`}
                onClick={() => onChangeActiveYear(yr)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-colors ${
                  activeYear === yr
                    ? 'bg-indigo-600 text-white'
                    : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {yr}
              </button>
            ))}
            <button
              type="button"
              onClick={() => onChangeActiveYear(activeYear + 1)}
              aria-label="Próximo ano"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Annual Metrics Row */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
            <div className="text-[11px] text-slate-500">Tarefas em {activeYear}</div>
            <div className="font-mono font-bold text-lg text-slate-900 dark:text-white mt-0.5">
              {overview.totalTasks}
            </div>
            <div className="text-[10px] text-emerald-600 dark:text-emerald-400">
              {overview.completedTasks} concluídas
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
            <div className="text-[11px] text-slate-500">Horas Planejadas</div>
            <div className="font-mono font-bold text-lg text-indigo-600 dark:text-indigo-400 mt-0.5">
              {overview.totalPlannedHours.toLocaleString('pt-BR')} h
            </div>
            <div className="text-[10px] text-slate-500">Média {Math.round(overview.totalPlannedHours / 12)} h/mês</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
            <div className="text-[11px] text-slate-500">Exercício Físico</div>
            <div className="font-mono font-bold text-lg text-amber-600 dark:text-amber-400 mt-0.5">
              {overview.totalWorkouts}
            </div>
            <div className="text-[10px] text-slate-500">Sessões previstas no ano</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
            <div className="text-[11px] text-slate-500">Alimentação Semanal</div>
            <div className="font-mono font-bold text-lg text-emerald-600 dark:text-emerald-400 mt-0.5">
              {overview.weeklyMealsCount}
            </div>
            <div className="text-[10px] text-slate-500">Refeições Seg → Dom</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800">
            <div className="text-[11px] text-slate-500">Dias Ativos & Provas</div>
            <div className="font-mono font-bold text-lg text-slate-900 dark:text-white mt-0.5">
              {overview.totalActiveDays}
            </div>
            <div className="text-[10px] text-rose-600 dark:text-rose-400">
              {overview.totalExams} prova(s) marcada(s)
            </div>
          </div>
        </div>

        {/* Heat Legend */}
        <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 pt-1">
          <span>Legenda anual:</span>
          <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-indigo-50 border border-indigo-200" /> Dia com tarefas</span>
          <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-indigo-200" /> 1 marco / entrega</span>
          <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-indigo-600" /> 2+ marcos / entregas</span>
          <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-rose-500" /> Dia de Prova</span>
        </div>
      </div>

      {/* 12 Months Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {overview.months.map((m) => (
          <div
            key={m.monthKey}
            data-testid={`year-month-card-${m.monthKey}`}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col gap-3 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
              <button
                type="button"
                onClick={() => onSelectMonth(m.monthKey)}
                className="font-display font-bold text-sm text-slate-900 dark:text-white hover:text-indigo-600 text-left"
              >
                {m.name} {activeYear}
              </button>
              <button
                type="button"
                onClick={() => onSelectMonth(m.monthKey)}
                className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
              >
                Abrir mês →
              </button>
            </div>

            {/* Mini Calendar Grid (Mon -> Sun) */}
            <div>
              <div className="grid grid-cols-7 gap-0.5 text-center text-[10px] font-semibold text-slate-400 mb-1">
                {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((l, idx) => (
                  <div key={`${m.monthKey}-h-${idx}`}>{l}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-0.5">
                {m.cells.map((cell, idx) => {
                  if (!cell) return <div key={`${m.monthKey}-e-${idx}`} className="h-6" />;
                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      onClick={() => onSelectDay(cell.iso)}
                      title={`${cell.iso}: ${cell.taskCount} tarefa(s), ${cell.mealCount} refeição(ões), ${cell.workoutCount} treino(s)${cell.examCount ? `, ${cell.examCount} prova(s)` : ''}`}
                      className={`h-6 rounded text-[10px] font-mono tabular-nums flex items-center justify-center transition-colors ${dayHeatClass(
                        cell.intensity,
                        cell.examCount > 0,
                      )}`}
                    >
                      {cell.dayNum}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Month Footer Stats */}
            <div className="mt-auto pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-500">
              <span>{m.taskCount} tarefas</span>
              <span>{m.plannedHours}h</span>
              <span className="text-amber-600 dark:text-amber-400">{m.workoutCount}E</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
