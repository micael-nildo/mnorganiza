import React, { useEffect, useState } from 'react';
import { Dumbbell, Save, Trash2, Utensils, X } from 'lucide-react';
import type { MealItem, WeekdayPt, WorkoutSession } from '../types/platform';
import { parseTimeToHours } from '../utils/scheduleMath';
import {
  formatHoursToTime,
  getDefaultMealTime,
  getMealEffectiveTime,
  getWeekdayPtFromIso,
  getWorkoutEffectiveTimes,
  normalizeWeekdayPt,
  WEEKDAYS_PT,
} from '../utils/cronogramaHelpers';

export const MealEditModal: React.FC<{
  meal: MealItem | null;
  onClose: () => void;
  onSave: (id: string, patch: Partial<MealItem>) => void;
  onDelete?: (id: string) => void;
}> = ({ meal, onClose, onSave, onDelete }) => {
  const [foodName, setFoodName] = useState('');
  const [day, setDay] = useState<WeekdayPt>('Segunda');
  const [mealSlot, setMealSlot] = useState<MealItem['mealSlot']>('Almoço');
  const [time, setTime] = useState('12:30');
  const [grams, setGrams] = useState(300);
  const [kcalPer100g, setKcalPer100g] = useState(145);
  const [proteinPer100g, setProteinPer100g] = useState(13);
  const [carbsPer100g, setCarbsPer100g] = useState(16);
  const [fatPer100g, setFatPer100g] = useState(3);

  useEffect(() => {
    if (!meal) return;
    setFoodName(meal.foodName);
    setDay(normalizeWeekdayPt(meal.day) || 'Segunda');
    setMealSlot(meal.mealSlot);
    setTime(getMealEffectiveTime(meal));
    setGrams(meal.grams);
    setKcalPer100g(meal.kcalPer100g);
    setProteinPer100g(meal.proteinPer100g);
    setCarbsPer100g(meal.carbsPer100g);
    setFatPer100g(meal.fatPer100g);
  }, [meal]);

  if (!meal) return null;

  const totalKcal = Math.round((grams * kcalPer100g) / 100);
  const totalProt = Math.round((grams * proteinPer100g) / 100);
  const totalCarbs = Math.round((grams * carbsPer100g) / 100);
  const totalFat = Math.round((grams * fatPer100g) / 100);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!foodName.trim()) return;
    onSave(meal.id, {
      foodName: foodName.trim(),
      day,
      mealSlot,
      time: time || getDefaultMealTime(mealSlot),
      grams: Math.max(10, Number(grams) || 100),
      kcalPer100g: Math.max(0, Number(kcalPer100g) || 0),
      proteinPer100g: Math.max(0, Number(proteinPer100g) || 0),
      carbsPer100g: Math.max(0, Number(carbsPer100g) || 0),
      fatPer100g: Math.max(0, Number(fatPer100g) || 0),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-label="Editar Alimentação"
        data-testid="modal-edit-meal"
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-xl"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Utensils className="w-4 h-4 text-emerald-600" />
            <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
              Editar Alimentação
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar edição de alimentação"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label htmlFor="edit-meal-name" className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
              Alimento / Refeição *
            </label>
            <input
              id="edit-meal-name"
              data-testid="input-edit-meal-name"
              type="text"
              required
              value={foodName}
              onChange={(e) => setFoodName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label htmlFor="edit-meal-day" className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                Dia da Semana
              </label>
              <select
                id="edit-meal-day"
                data-testid="select-edit-meal-day"
                value={day}
                onChange={(e) => setDay(e.target.value as WeekdayPt)}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {WEEKDAYS_PT.map((wd) => (
                  <option key={wd} value={wd}>{wd}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="edit-meal-slot" className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                Turno
              </label>
              <select
                id="edit-meal-slot"
                data-testid="select-edit-meal-slot"
                value={mealSlot}
                onChange={(e) => {
                  const next = e.target.value as MealItem['mealSlot'];
                  setMealSlot(next);
                  setTime(getDefaultMealTime(next));
                }}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="Café da Manhã">Café da Manhã</option>
                <option value="Almoço">Almoço</option>
                <option value="Lanche">Lanche</option>
                <option value="Jantar">Jantar</option>
              </select>
            </div>
            <div>
              <label htmlFor="edit-meal-time" className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                Horário
              </label>
              <input
                id="edit-meal-time"
                data-testid="input-edit-meal-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            <div>
              <label htmlFor="edit-meal-grams" className="block text-[11px] text-slate-500 mb-1">Porção (g)</label>
              <input
                id="edit-meal-grams"
                data-testid="input-edit-meal-grams"
                type="number"
                min={10}
                max={3000}
                value={grams}
                onChange={(e) => setGrams(Number(e.target.value))}
                className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
            </div>
            <div>
              <label htmlFor="edit-meal-kcal" className="block text-[11px] text-slate-500 mb-1">kcal / 100g</label>
              <input
                id="edit-meal-kcal"
                type="number"
                step="any"
                min={0}
                max={900}
                value={kcalPer100g}
                onChange={(e) => setKcalPer100g(Number(e.target.value))}
                className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
            </div>
            <div>
              <label htmlFor="edit-meal-prot" className="block text-[11px] text-slate-500 mb-1">Prot (g/100g)</label>
              <input
                id="edit-meal-prot"
                type="number"
                step="any"
                min={0}
                max={100}
                value={proteinPer100g}
                onChange={(e) => setProteinPer100g(Number(e.target.value))}
                className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
            </div>
            <div>
              <label htmlFor="edit-meal-carb" className="block text-[11px] text-slate-500 mb-1">Carb (g/100g)</label>
              <input
                id="edit-meal-carb"
                type="number"
                step="any"
                min={0}
                max={100}
                value={carbsPer100g}
                onChange={(e) => setCarbsPer100g(Number(e.target.value))}
                className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
            </div>
            <div>
              <label htmlFor="edit-meal-fat" className="block text-[11px] text-slate-500 mb-1">Gord (g/100g)</label>
              <input
                id="edit-meal-fat"
                type="number"
                step="any"
                min={0}
                max={100}
                value={fatPer100g}
                onChange={(e) => setFatPer100g(Number(e.target.value))}
                className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900/50 font-mono text-[11px] text-emerald-800 dark:text-emerald-300 flex flex-wrap items-center justify-between gap-2">
            <span>Total calculado da porção:</span>
            <span className="font-bold">
              {totalKcal} kcal · P {totalProt}g · C {totalCarbs}g · G {totalFat}g
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            {onDelete ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(meal.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 font-medium"
              >
                <Trash2 className="w-3.5 h-3.5" /> Excluir
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-medium"
              >
                Cancelar
              </button>
              <button
                type="submit"
                data-testid="btn-save-edit-meal"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
              >
                <Save className="w-3.5 h-3.5" /> Salvar Refeição
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export const WorkoutEditModal: React.FC<{
  workout: WorkoutSession | null;
  onClose: () => void;
  onSave: (id: string, patch: Partial<WorkoutSession>) => void;
  onDelete?: (id: string) => void;
}> = ({ workout, onClose, onSave, onDelete }) => {
  const [exercise, setExercise] = useState('');
  const [modality, setModality] = useState<WorkoutSession['modality']>('Resistido');
  const [weekday, setWeekday] = useState<WeekdayPt | ''>('Segunda');
  const [date, setDate] = useState('2026-12-15');
  const [startTime, setStartTime] = useState('06:30');
  const [durationMin, setDurationMin] = useState(60);
  const [sets, setSets] = useState(4);
  const [reps, setReps] = useState(10);
  const [loadKg, setLoadKg] = useState(0);
  const [rpe, setRpe] = useState(7.5);

  useEffect(() => {
    if (!workout) return;
    const times = getWorkoutEffectiveTimes(workout);
    setExercise(workout.exercise);
    setModality(workout.modality);
    setWeekday(workout.weekday || getWeekdayPtFromIso(workout.date));
    setDate(workout.date);
    setStartTime(times.startTime);
    setDurationMin(workout.durationMin || Math.max(15, Math.round((parseTimeToHours(times.endTime) - parseTimeToHours(times.startTime)) * 60)));
    setSets(workout.sets);
    setReps(workout.reps);
    setLoadKg(workout.loadKg);
    setRpe(workout.rpe);
  }, [workout]);

  if (!workout) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!exercise.trim()) return;
    const safeDur = Math.max(10, Number(durationMin) || 45);
    const endTime = formatHoursToTime(parseTimeToHours(startTime || '06:30') + safeDur / 60);
    onSave(workout.id, {
      exercise: exercise.trim(),
      modality,
      date: date || workout.date,
      weekday: weekday ? (weekday as WeekdayPt) : undefined,
      startTime: startTime || '06:30',
      endTime,
      durationMin: safeDur,
      sets: Math.max(1, Number(sets) || 1),
      reps: Math.max(1, Number(reps) || 1),
      loadKg: Math.max(0, Number(loadKg) || 0),
      rpe: Math.min(10, Math.max(1, Number(rpe) || 7)),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-label="Editar Exercício Físico"
        data-testid="modal-edit-workout"
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-xl"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Dumbbell className="w-4 h-4 text-amber-600" />
            <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
              Editar Exercício Físico
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar edição de exercício físico"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label htmlFor="edit-workout-name" className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
              Exercício / Treino *
            </label>
            <input
              id="edit-workout-name"
              data-testid="input-edit-workout-name"
              type="text"
              required
              value={exercise}
              onChange={(e) => setExercise(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label htmlFor="edit-workout-modality" className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                Modalidade
              </label>
              <select
                id="edit-workout-modality"
                data-testid="select-edit-workout-modality"
                value={modality}
                onChange={(e) => setModality(e.target.value as WorkoutSession['modality'])}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="Resistido">Resistido</option>
                <option value="Aeróbico Zona 2">Aeróbico Zona 2</option>
                <option value="Mobilidade">Mobilidade</option>
              </select>
            </div>
            <div>
              <label htmlFor="edit-workout-weekday" className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                Dia da Semana
              </label>
              <select
                id="edit-workout-weekday"
                data-testid="select-edit-workout-weekday"
                value={weekday}
                onChange={(e) => setWeekday(e.target.value as WeekdayPt | '')}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="">Apenas data específica</option>
                {WEEKDAYS_PT.map((wd) => (
                  <option key={wd} value={wd}>{wd}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="edit-workout-date" className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                Data
              </label>
              <input
                id="edit-workout-date"
                data-testid="input-edit-workout-date"
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  if (e.target.value && weekday) setWeekday(getWeekdayPtFromIso(e.target.value));
                }}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
            <div className="col-span-1 sm:col-span-2">
              <label htmlFor="edit-workout-time" className="block text-[11px] text-slate-500 mb-1">Horário Início</label>
              <input
                id="edit-workout-time"
                data-testid="input-edit-workout-time"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
            </div>
            <div>
              <label htmlFor="edit-workout-dur" className="block text-[11px] text-slate-500 mb-1">Min</label>
              <input
                id="edit-workout-dur"
                type="number"
                min={10}
                max={300}
                value={durationMin}
                onChange={(e) => setDurationMin(Number(e.target.value))}
                className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
            </div>
            <div>
              <label htmlFor="edit-workout-sets" className="block text-[11px] text-slate-500 mb-1">Séries</label>
              <input
                id="edit-workout-sets"
                type="number"
                min={1}
                max={20}
                value={sets}
                onChange={(e) => setSets(Number(e.target.value))}
                className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
            </div>
            <div>
              <label htmlFor="edit-workout-reps" className="block text-[11px] text-slate-500 mb-1">Reps</label>
              <input
                id="edit-workout-reps"
                type="number"
                min={1}
                max={200}
                value={reps}
                onChange={(e) => setReps(Number(e.target.value))}
                className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
            </div>
            <div>
              <label htmlFor="edit-workout-load" className="block text-[11px] text-slate-500 mb-1">Carga (kg)</label>
              <input
                id="edit-workout-load"
                data-testid="input-edit-workout-load"
                type="number"
                step="any"
                min={0}
                max={500}
                value={loadKg}
                onChange={(e) => setLoadKg(Number(e.target.value))}
                className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="edit-workout-rpe" className="text-[11px] font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
              Intensidade (RPE 1–10): <strong className="font-mono">{rpe}</strong>
            </label>
            <input
              id="edit-workout-rpe"
              type="range"
              min={1}
              max={10}
              step={0.5}
              value={rpe}
              onChange={(e) => setRpe(Number(e.target.value))}
              className="flex-1 accent-amber-600"
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            {onDelete ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(workout.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 font-medium"
              >
                <Trash2 className="w-3.5 h-3.5" /> Excluir
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-medium"
              >
                Cancelar
              </button>
              <button
                type="submit"
                data-testid="btn-save-edit-workout"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold"
              >
                <Save className="w-3.5 h-3.5" /> Salvar Exercício
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
