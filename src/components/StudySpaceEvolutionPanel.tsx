import React, { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  Award,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Settings2,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { ENEM_2027_LESSONS } from '../data/enemMedicina2027';
import { computeStudyEvolutionStats } from '../utils/mnLogic';
import type { StudyPrepConfig, StudySessionLog, WorkspaceData } from '../types/platform';

interface StudySpaceEvolutionPanelProps {
  workspace: WorkspaceData;
  todayIso: string;
  onLogSession: (session: Omit<StudySessionLog, 'id'>) => void;
  onDeleteSession: (sessionId: string) => void;
  onUpdatePrepConfig: (config: StudyPrepConfig) => void;
  onGoToTab: (tab: string) => void;
}

const TIMER_PRESETS = [
  { id: 'pomodoro', label: 'Pomodoro 25/5', minutes: 25 },
  { id: 'deep50', label: 'Bloco 50/10', minutes: 50 },
  { id: 'enem90', label: 'Simulado 90m', minutes: 90 },
  { id: 'free', label: 'Cronômetro Livre', minutes: 0 },
] as const;

const SUBJECT_OPTIONS = [
  'Biologia',
  'Química',
  'Física',
  'Matemática',
  'Redação',
  'Ciências Humanas',
  'Linguagens',
  'Provas / Simulado',
  'Concursos',
  'Universidade',
];

const TRACK_OPTIONS = ['ENEM 2027 · Medicina', 'Provas', 'Concursos', 'Universidade', 'Cursos'];

function formatClock(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const StudySpaceEvolutionPanel: React.FC<StudySpaceEvolutionPanelProps> = ({
  workspace,
  todayIso,
  onLogSession,
  onDeleteSession,
  onUpdatePrepConfig,
  onGoToTab,
}) => {
  const prepConfig: StudyPrepConfig = workspace.studyPrepConfig || {
    targetExam: 'ENEM 2027 — Medicina (SISU)',
    targetDate: '2027-11-07',
    weeklyHoursGoal: 30,
    weeklyQuestionsGoal: 180,
    weeklyEssaysGoal: 2,
    dailyChecklist: [],
  };

  // Focus Study Timer
  const [presetId, setPresetId] = useState<(typeof TIMER_PRESETS)[number]['id']>('deep50');
  const [timerSeconds, setTimerSeconds] = useState<number>(50 * 60);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [focusSubject, setFocusSubject] = useState('Biologia');
  const [focusTrack, setFocusTrack] = useState('ENEM 2027 · Medicina');
  const [focusNotes, setFocusNotes] = useState('');

  // Manual session log form
  const [showManualForm, setShowManualForm] = useState(false);
  const [logDate, setLogDate] = useState(todayIso);
  const [logSubject, setLogSubject] = useState('Biologia');
  const [logTrack, setLogTrack] = useState('ENEM 2027 · Medicina');
  const [logDuration, setLogDuration] = useState(60);
  const [logQuestionsTotal, setLogQuestionsTotal] = useState(20);
  const [logQuestionsCorrect, setLogQuestionsCorrect] = useState(17);
  const [logNotes, setLogNotes] = useState('');

  // Prep Goals editor
  const [editingGoals, setEditingGoals] = useState(false);
  const [goalExam, setGoalExam] = useState(prepConfig.targetExam);
  const [goalDate, setGoalDate] = useState(prepConfig.targetDate);
  const [goalHours, setGoalHours] = useState(prepConfig.weeklyHoursGoal);
  const [goalQuestions, setGoalQuestions] = useState(prepConfig.weeklyQuestionsGoal);
  const [goalEssays, setGoalEssays] = useState(prepConfig.weeklyEssaysGoal);

  // Daily checklist quick add
  const [newCheckLabel, setNewCheckLabel] = useState('');

  const isStopwatch = presetId === 'free';

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((e) => e + 1);
      if (isStopwatch) {
        setTimerSeconds((s) => s + 1);
      } else {
        setTimerSeconds((s) => {
          if (s <= 1) {
            setTimerRunning(false);
            return 0;
          }
          return s - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, isStopwatch]);

  const handleSelectPreset = (nextId: (typeof TIMER_PRESETS)[number]['id']) => {
    const preset = TIMER_PRESETS.find((p) => p.id === nextId);
    setTimerRunning(false);
    setPresetId(nextId);
    setElapsedSeconds(0);
    setTimerSeconds((preset?.minutes || 0) * 60);
  };

  const handleResetTimer = () => {
    const preset = TIMER_PRESETS.find((p) => p.id === presetId);
    setTimerRunning(false);
    setElapsedSeconds(0);
    setTimerSeconds((preset?.minutes || 0) * 60);
  };

  const handleSaveTimerSession = () => {
    const preset = TIMER_PRESETS.find((p) => p.id === presetId);
    const computedMin =
      elapsedSeconds >= 60
        ? Math.round(elapsedSeconds / 60)
        : preset && preset.minutes > 0
          ? preset.minutes
          : 25;
    onLogSession({
      date: todayIso,
      durationMin: computedMin,
      subject: focusSubject,
      track: focusTrack,
      questionsTotal: 0,
      questionsCorrect: 0,
      notes: focusNotes.trim() || `Bloco de foco (${preset?.label || 'Estudo'})`,
    });
    setFocusNotes('');
    handleResetTimer();
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const qTot = Math.max(0, Number(logQuestionsTotal) || 0);
    const qCor = Math.max(0, Math.min(qTot, Number(logQuestionsCorrect) || 0));
    onLogSession({
      date: logDate || todayIso,
      durationMin: Math.max(5, Number(logDuration) || 30),
      subject: logSubject,
      track: logTrack,
      questionsTotal: qTot,
      questionsCorrect: qCor,
      notes: logNotes.trim() || undefined,
    });
    setLogNotes('');
    setShowManualForm(false);
  };

  const handleSaveGoals = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdatePrepConfig({
      ...prepConfig,
      targetExam: goalExam.trim() || 'ENEM 2027 — Medicina (SISU)',
      targetDate: goalDate || '2027-11-07',
      weeklyHoursGoal: Math.max(1, Number(goalHours) || 28),
      weeklyQuestionsGoal: Math.max(1, Number(goalQuestions) || 150),
      weeklyEssaysGoal: Math.max(0, Number(goalEssays) || 2),
    });
    setEditingGoals(false);
  };

  const handleToggleChecklist = (itemId: string) => {
    onUpdatePrepConfig({
      ...prepConfig,
      dailyChecklist: prepConfig.dailyChecklist.map((c) => (c.id === itemId ? { ...c, done: !c.done } : c)),
    });
  };

  const handleAddChecklist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCheckLabel.trim()) return;
    onUpdatePrepConfig({
      ...prepConfig,
      dailyChecklist: [
        ...prepConfig.dailyChecklist,
        { id: `chk-${Date.now()}`, label: newCheckLabel.trim(), done: false },
      ],
    });
    setNewCheckLabel('');
  };

  const handleRemoveChecklist = (itemId: string) => {
    onUpdatePrepConfig({
      ...prepConfig,
      dailyChecklist: prepConfig.dailyChecklist.filter((c) => c.id !== itemId),
    });
  };

  const sessions = workspace.studySessionLogs || [];
  const stats = useMemo(
    () =>
      computeStudyEvolutionStats({
        sessions,
        syllabusItems: workspace.syllabusItems,
        flashcards: workspace.flashcards,
        enemProgress: workspace.enemMedicinaProgress,
        totalEnemLessons: ENEM_2027_LESSONS.length,
        prepConfig,
        referenceDate: todayIso,
      }),
    [sessions, workspace.syllabusItems, workspace.flashcards, workspace.enemMedicinaProgress, prepConfig, todayIso],
  );

  const daysUntilExam = useMemo(() => {
    const target = new Date(`${prepConfig.targetDate || '2027-11-07'}T12:00:00Z`).getTime();
    const ref = new Date(`${todayIso}T12:00:00Z`).getTime();
    return Math.max(0, Math.ceil((target - ref) / 86_400_000));
  }, [prepConfig.targetDate, todayIso]);

  const checklistDone = prepConfig.dailyChecklist.filter((c) => c.done).length;
  const checklistPct =
    prepConfig.dailyChecklist.length > 0
      ? Math.round((checklistDone / prepConfig.dailyChecklist.length) * 100)
      : 0;

  return (
    <div className="space-y-5" data-testid="study-space-evolution-panel">
      {/* Top KPI Evolution Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Horas na Semana</span>
            <Clock className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {stats.weekHours}h
            </span>
            <span className="text-xs text-slate-500 tabular-nums">/ {stats.weekGoalHours}h meta</span>
          </div>
          <div className="mt-2 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${stats.weekHoursPct}%` }} />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Precisão em Questões</span>
            <Target className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {stats.accuracyPct}%
            </span>
            <span className="text-xs text-slate-500 tabular-nums">
              {stats.totalCorrect}/{stats.totalQuestions} acertos
            </span>
          </div>
          <div className="mt-1.5 text-[11px] text-slate-500 tabular-nums">
            Semana: {stats.weekQuestions}/{stats.weekGoalQuestions} questões
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Ritmo & Sequência</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
              {stats.streakDays} dias
            </span>
            <span className="text-xs text-slate-500 tabular-nums">Hoje: {stats.todayMin} min</span>
          </div>
          <div className="mt-1.5 text-[11px] text-slate-500 tabular-nums">
            Total acumulado: {stats.totalHours}h estudadas
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Contagem Regressiva</span>
            <Calendar className="w-4 h-4 text-pink-500" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold tabular-nums text-pink-600 dark:text-pink-400">
              {daysUntilExam}d
            </span>
            <span className="text-xs text-slate-500 truncate">{prepConfig.targetDate}</span>
          </div>
          <div className="mt-1.5 text-[11px] text-slate-500 truncate" title={prepConfig.targetExam}>
            {prepConfig.targetExam}
          </div>
        </div>
      </div>

      {/* Main Study Space Row: Focus Timer + Prep Goals & Daily Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Focus Study Space Timer (7 cols) */}
        <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                Espaço de Estudo Ativo (Timer de Foco)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Escolha o método, estude sem distrações e salve automaticamente no histórico de evolução
              </p>
            </div>
            <div className="flex flex-wrap gap-1">
              {TIMER_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPreset(p.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                    presetId === p.id
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-slate-950 text-white p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-center sm:text-left">
              <div className="text-[11px] uppercase tracking-wider text-indigo-300 font-semibold">
                {focusTrack} · {focusSubject}
              </div>
              <div
                data-testid="study-timer-display"
                className="font-mono text-4xl sm:text-5xl font-bold tracking-tight tabular-nums mt-1"
              >
                {formatClock(timerSeconds)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                {timerRunning ? 'Sessão em andamento — foco total' : 'Pronto para iniciar o bloco de estudo'}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                data-testid="btn-study-timer-toggle"
                onClick={() => setTimerRunning((r) => !r)}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-semibold text-xs transition-colors ${
                  timerRunning ? 'bg-amber-500 hover:bg-amber-600 text-slate-950' : 'bg-emerald-500 hover:bg-emerald-600 text-slate-950'
                }`}
              >
                {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {timerRunning ? 'Pausar' : 'Iniciar Foco'}
              </button>
              <button
                type="button"
                onClick={handleResetTimer}
                title="Reiniciar timer"
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                data-testid="btn-study-timer-save"
                onClick={handleSaveTimerSession}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs"
              >
                <Save className="w-3.5 h-3.5" /> Registrar Bloco
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Matéria em foco</label>
              <select
                value={focusSubject}
                onChange={(e) => setFocusSubject(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {SUBJECT_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Trilha / Objetivo</label>
              <select
                value={focusTrack}
                onChange={(e) => setFocusTrack(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {TRACK_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Tópico / Nota rápida</label>
              <input
                type="text"
                value={focusNotes}
                onChange={(e) => setFocusNotes(e.target.value)}
                placeholder="Ex.: Fisiologia Renal + 15 questões"
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          {/* Quick Jump Shortcuts */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 text-[11px] font-medium">Acesso rápido:</span>
            <button
              type="button"
              onClick={() => onGoToTab('enem')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-950/60 cursor-pointer"
            >
              <Award className="w-3.5 h-3.5" /> ENEM ({stats.enemCompletionPct}%)
            </button>
            <button
              type="button"
              onClick={() => onGoToTab('concursos')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-semibold hover:bg-amber-100 dark:hover:bg-amber-950/60 cursor-pointer"
            >
              Concursos Abertos
            </button>
            <button
              type="button"
              onClick={() => onGoToTab('universidade')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 font-semibold hover:bg-sky-100 dark:hover:bg-sky-950/60 cursor-pointer"
            >
              Universidade
            </button>
            <button
              type="button"
              onClick={() => onGoToTab('fsrs')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-950/60 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" /> FSRS ({stats.dueCards} pendentes)
            </button>
          </div>
        </section>

        {/* Preparation Goals & Daily Checklist (5 cols) */}
        <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <Target className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Preparação & Rotina Diária
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {checklistDone}/{prepConfig.dailyChecklist.length} hábitos de estudo concluídos hoje ({checklistPct}%)
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setGoalExam(prepConfig.targetExam);
                setGoalDate(prepConfig.targetDate);
                setGoalHours(prepConfig.weeklyHoursGoal);
                setGoalQuestions(prepConfig.weeklyQuestionsGoal);
                setGoalEssays(prepConfig.weeklyEssaysGoal);
                setEditingGoals((v) => !v);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Settings2 className="w-3.5 h-3.5" /> Metas
            </button>
          </div>

          {editingGoals && (
            <form
              onSubmit={handleSaveGoals}
              className="rounded-lg border border-indigo-200 dark:border-indigo-900 bg-indigo-50/40 dark:bg-indigo-950/20 p-3 space-y-2 text-xs"
            >
              <input
                type="text"
                value={goalExam}
                onChange={(e) => setGoalExam(e.target.value)}
                placeholder="Objetivo / Prova alvo"
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-500">Data da Prova</label>
                  <input
                    type="date"
                    value={goalDate}
                    onChange={(e) => setGoalDate(e.target.value)}
                    className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500">Meta Horas/Sem</label>
                  <input
                    type="number"
                    min={1}
                    value={goalHours}
                    onChange={(e) => setGoalHours(Number(e.target.value))}
                    className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500">Questões/Sem</label>
                  <input
                    type="number"
                    min={1}
                    value={goalQuestions}
                    onChange={(e) => setGoalQuestions(Number(e.target.value))}
                    className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500">Redações/Sem</label>
                  <input
                    type="number"
                    min={0}
                    value={goalEssays}
                    onChange={(e) => setGoalEssays(Number(e.target.value))}
                    className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setEditingGoals(false)}
                  className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700"
                >
                  Cancelar
                </button>
                <button type="submit" className="px-3 py-1 rounded bg-indigo-600 text-white font-semibold">
                  Salvar Metas
                </button>
              </div>
            </form>
          )}

          {/* Checklist Progress Bar */}
          <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${checklistPct}%` }} />
          </div>

          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
            {prepConfig.dailyChecklist.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-xs"
              >
                <button
                  type="button"
                  onClick={() => handleToggleChecklist(item.id)}
                  className="flex items-center gap-2 text-left flex-1 min-w-0"
                >
                  {item.done ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                  <span className={item.done ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-200'}>
                    {item.label}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveChecklist(item.id)}
                  aria-label="Remover item do checklist"
                  className="text-slate-400 hover:text-red-500 p-0.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddChecklist} className="flex gap-1.5 text-xs pt-1">
            <input
              type="text"
              value={newCheckLabel}
              onChange={(e) => setNewCheckLabel(e.target.value)}
              placeholder="Adicionar hábito diário de estudo..."
              className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </form>
        </section>
      </div>

      {/* Evolution Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-indigo-500" />
                Evolução Diária de Estudo (Últimos 14 dias)
              </h3>
              <p className="text-[11px] text-slate-500">Horas estudadas por dia na rotina de preparação</p>
            </div>
            <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              {stats.totalHours}h total
            </span>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.dailySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.15} />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} unit="h" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0F172A', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
                  itemStyle={{ color: '#F8FAFC' }}
                  labelStyle={{ color: '#94A3B8', fontWeight: 600 }}
                  formatter={(value) => [`${value}h`, 'Estudo']}
                />
                <Area
                  type="monotone"
                  dataKey="hours"
                  stroke="#6366F1"
                  fill="#6366F1"
                  fillOpacity={0.22}
                  strokeWidth={2}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                <Award className="w-4 h-4 text-emerald-500" />
                Desempenho & Acerto (%) por Matéria
              </h3>
              <p className="text-[11px] text-slate-500">Monitoramento de evolução para atingir meta Medicina (80%+)</p>
            </div>
            <span className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              Média {stats.accuracyPct}%
            </span>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.bySubject}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.15} />
                <XAxis dataKey="subject" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} domain={[0, 100]} unit="%" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0F172A', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }}
                  itemStyle={{ color: '#F8FAFC' }}
                  labelStyle={{ color: '#94A3B8', fontWeight: 600 }}
                  formatter={(value) => [`${value}%`, 'Taxa de Acerto']}
                />
                <Bar dataKey="accuracyPct" fill="#10B981" radius={[6, 6, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Session History & Manual Logger */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-semibold text-sm text-slate-900 dark:text-white">
              Diário de Sessões de Estudo ({sessions.length})
            </h3>
            <p className="text-xs text-slate-500">
              Registre blocos manuais com questões e acertos para alimentar os gráficos de evolução
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowManualForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" /> Registrar Sessão Manual
          </button>
        </div>

        {showManualForm && (
          <form
            onSubmit={handleManualSubmit}
            className="rounded-lg border border-indigo-200 dark:border-indigo-900 bg-indigo-50/40 dark:bg-indigo-950/20 p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs"
          >
            <div>
              <label className="block text-[10px] text-slate-500 mb-0.5">Data</label>
              <input
                type="date"
                value={logDate}
                onChange={(e) => setLogDate(e.target.value)}
                className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-500 mb-0.5">Matéria</label>
              <select
                value={logSubject}
                onChange={(e) => setLogSubject(e.target.value)}
                className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {SUBJECT_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-slate-500 mb-0.5">Trilha</label>
              <select
                value={logTrack}
                onChange={(e) => setLogTrack(e.target.value)}
                className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {TRACK_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-slate-500 mb-0.5">Duração (min)</label>
              <input
                type="number"
                min={5}
                value={logDuration}
                onChange={(e) => setLogDuration(Number(e.target.value))}
                className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-500 mb-0.5">Questões (Acertos / Total)</label>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={0}
                  value={logQuestionsCorrect}
                  onChange={(e) => setLogQuestionsCorrect(Number(e.target.value))}
                  className="w-1/2 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <span>/</span>
                <input
                  type="number"
                  min={0}
                  value={logQuestionsTotal}
                  onChange={(e) => setLogQuestionsTotal(Number(e.target.value))}
                  className="w-1/2 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>
            <div className="flex items-end gap-1.5">
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded bg-indigo-600 text-white font-semibold"
              >
                <Check className="w-3.5 h-3.5" /> Salvar
              </button>
            </div>
            <div className="sm:col-span-2 lg:col-span-6">
              <input
                type="text"
                value={logNotes}
                onChange={(e) => setLogNotes(e.target.value)}
                placeholder="Observações da sessão (aula assistida, assunto revisado, erros mapeados...)"
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500">
                <th className="py-2 pr-3">Data</th>
                <th className="py-2 pr-3">Matéria</th>
                <th className="py-2 pr-3">Trilha</th>
                <th className="py-2 pr-3 text-right">Tempo</th>
                <th className="py-2 pr-3 text-right">Questões</th>
                <th className="py-2 pr-3">Notas</th>
                <th className="py-2 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {[...sessions]
                .sort((a, b) => b.date.localeCompare(a.date))
                .slice(0, 12)
                .map((s) => {
                  const acc = s.questionsTotal > 0 ? Math.round((s.questionsCorrect / s.questionsTotal) * 100) : null;
                  return (
                    <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2 pr-3 font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">{s.date}</td>
                      <td className="py-2 pr-3 font-semibold text-slate-900 dark:text-white">{s.subject}</td>
                      <td className="py-2 pr-3 text-slate-500">{s.track}</td>
                      <td className="py-2 pr-3 text-right font-mono tabular-nums">{s.durationMin} min</td>
                      <td className="py-2 pr-3 text-right font-mono tabular-nums">
                        {s.questionsTotal > 0 ? (
                          <span className={acc !== null && acc >= 80 ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-amber-600 dark:text-amber-400'}>
                            {s.questionsCorrect}/{s.questionsTotal} ({acc}%)
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-2 pr-3 text-slate-500 max-w-[240px] truncate">{s.notes || '—'}</td>
                      <td className="py-2 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteSession(s.id)}
                          aria-label="Excluir sessão"
                          className="p-1 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
