import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Brain,
  Calendar,
  CheckCircle2,
  Circle,
  ClipboardList,
  Download,
  ExternalLink,
  FileCode2,
  FileText,
  GraduationCap,
  HelpCircle,
  Layers,
  ListOrdered,
  PenTool,
  PlayCircle,
  Stethoscope,
  Youtube,
} from 'lucide-react';
import {
  ENEM_2027_LESSONS,
  ENEM_MEDICINA_PHASES,
  ENEM_MEDICINA_TRI_TARGETS,
  type EnemArea,
  type EnemLessonModule,
  type EnemQuestion,
} from '../data/enemMedicina2027';
import {
  ENEM_LESSON_DIAGRAM_MAP,
  ENEM_SIMULADOS,
  ENEM_WEEKLY_SCHEDULE,
  getAllQuestionsForEnemLesson,
} from '../data/enemStudyExtras';
import { MathText } from './MathText';
import { StudyVisualDiagram } from '../utils/studyVisualDiagrams';
import {
  downloadSummaryPdf,
  downloadSummaryVisualHtml,
  type SummaryExportPayload,
} from '../utils/studyExport';
import { InteractiveSimuladoRunner, type RunnerPack } from './InteractiveSimuladoRunner';
import { EnemEssayStudio } from './EnemEssayStudio';
import { EnemLogicalPathPanel } from './EnemLogicalPathPanel';
import type {
  EnemLearningTopic,
  EnemMedicinaProgress,
  EssaySubmission,
  ExamAttempt,
  Flashcard,
  MistakeLog,
} from '../types/platform';

interface EnemMedicinaHubProps {
  progress: EnemMedicinaProgress;
  enemTopics: EnemLearningTopic[];
  existingFlashcardIds: Set<string>;
  essaySubmissions: EssaySubmission[];
  onUpdateProgress: (next: EnemMedicinaProgress) => void;
  onSaveEnemTopics: (nextTopics: EnemLearningTopic[], toastMsg?: string) => void;
  onGenerateTopicFlashcards: (topic: EnemLearningTopic) => void;
  onGenerateAllStudiedFlashcards: () => void;
  onSyncLessonFlashcards: (lesson: EnemLessonModule) => void;
  onOpenFsrsDeck: (deckName: string) => void;
  onSendMistakeToLog: (mistake: Omit<MistakeLog, 'id'>) => void;
  onSaveSimuladoAttempt: (attempt: Omit<ExamAttempt, 'id'>) => void;
  onSaveEssaySubmission: (submission: EssaySubmission) => void;
  onDeleteEssaySubmission: (id: string) => void;
}

type EnemPageView = 'trilha' | 'conteudos' | 'cronograma' | 'simulados' | 'redacao';
type LessonTab = 'aula' | 'resumo' | 'flashcards' | 'questoes';

const AREA_FILTERS: Array<'Todas' | EnemArea> = [
  'Todas',
  'Biologia',
  'Química',
  'Física',
  'Matemática',
  'Humanas',
  'Linguagens',
  'Redação',
];

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;

export const EnemMedicinaHub: React.FC<EnemMedicinaHubProps> = ({
  progress,
  enemTopics,
  existingFlashcardIds,
  essaySubmissions,
  onUpdateProgress,
  onSaveEnemTopics,
  onGenerateTopicFlashcards,
  onGenerateAllStudiedFlashcards,
  onSyncLessonFlashcards,
  onOpenFsrsDeck,
  onSendMistakeToLog,
  onSaveSimuladoAttempt,
  onSaveEssaySubmission,
  onDeleteEssaySubmission,
}) => {
  const [pageView, setPageView] = useState<EnemPageView>('trilha');
  const [areaFilter, setAreaFilter] = useState<'Todas' | EnemArea>('Todas');
  const [lessonTabs, setLessonTabs] = useState<Record<string, LessonTab>>({});
  const [activeQuestionIdxByLesson, setActiveQuestionIdxByLesson] = useState<Record<string, number>>({});
  const [showTriTargets, setShowTriTargets] = useState(false);
  const [sentMistakes, setSentMistakes] = useState<Record<string, boolean>>({});
  const [focusedLessonId, setFocusedLessonId] = useState<string | null>(null);

  const watchedSet = useMemo(() => new Set(progress.watchedLessonIds || []), [progress.watchedLessonIds]);
  const completedPhaseSet = useMemo(() => new Set(progress.completedPhaseIds || []), [progress.completedPhaseIds]);
  const completedScheduleSet = useMemo(
    () => new Set(progress.completedScheduleIds || []),
    [progress.completedScheduleIds],
  );

  const totalScheduleTasks = useMemo(
    () => ENEM_WEEKLY_SCHEDULE.reduce((acc, wk) => acc + wk.tasks.length, 0),
    [],
  );

  const filteredLessons = useMemo(() => {
    if (areaFilter === 'Todas') return ENEM_2027_LESSONS;
    return ENEM_2027_LESSONS.filter((l) => l.area === areaFilter);
  }, [areaFilter]);

  const totalQuestionsAnswered = Object.keys(progress.answeredQuestions || {}).length;
  const totalQuestionsCorrect = Object.values(progress.answeredQuestions || {}).filter((a) => a.isCorrect).length;
  const lessonsCompletionPct = Math.round((watchedSet.size / ENEM_2027_LESSONS.length) * 100);
  const schedulePct = totalScheduleTasks > 0 ? Math.round((completedScheduleSet.size / totalScheduleTasks) * 100) : 0;

  const simuladoPacks: RunnerPack[] = useMemo(
    () =>
      ENEM_SIMULADOS.map((pack) => ({
        id: pack.id,
        title: pack.title,
        subtitle: pack.subtitle,
        badgeLabel: pack.dayTag,
        durationMin: pack.durationMin,
        questions: pack.questions.map((q) => ({
          id: q.id,
          metaLabel: q.yearRef,
          subject: q.area,
          topic: q.topic,
          difficulty: q.difficulty,
          format: 'multipla',
          statement: q.statement,
          options: q.options,
          correctIndex: q.correctIndex,
          explanation: q.explanation,
        })),
      })),
    [],
  );

  const toggleLessonWatched = (lessonId: string) => {
    const nextWatched = watchedSet.has(lessonId)
      ? progress.watchedLessonIds.filter((id) => id !== lessonId)
      : [...progress.watchedLessonIds, lessonId];
    onUpdateProgress({ ...progress, watchedLessonIds: nextWatched });
  };

  const togglePhaseCompleted = (phaseId: string) => {
    const nextPhases = completedPhaseSet.has(phaseId)
      ? progress.completedPhaseIds.filter((id) => id !== phaseId)
      : [...progress.completedPhaseIds, phaseId];
    onUpdateProgress({ ...progress, completedPhaseIds: nextPhases });
  };

  const toggleScheduleTask = (taskId: string) => {
    const curr = progress.completedScheduleIds || [];
    const next = completedScheduleSet.has(taskId)
      ? curr.filter((id) => id !== taskId)
      : [...curr, taskId];
    onUpdateProgress({ ...progress, completedScheduleIds: next });
  };

  const handleAnswerQuestion = (question: EnemQuestion, selectedIndex: number) => {
    const isCorrect = selectedIndex === question.correctIndex;
    onUpdateProgress({
      ...progress,
      answeredQuestions: {
        ...(progress.answeredQuestions || {}),
        [question.id]: { selectedIndex, isCorrect },
      },
    });
  };

  const handleSendQuestionToMistakeLog = (
    lesson: EnemLessonModule,
    question: EnemQuestion,
    selectedIndex: number,
  ) => {
    onSendMistakeToLog({
      date: new Date().toISOString().slice(0, 10),
      origin: 'ENEM',
      subject: lesson.area,
      topic: question.topic,
      questionText: `${question.yearRef} — ${question.statement}`,
      myAnswer: `${OPTION_LETTERS[selectedIndex]}) ${question.options[selectedIndex]}`,
      correctAnswer: `${OPTION_LETTERS[question.correctIndex]}) ${question.options[question.correctIndex]}`,
      rootCause: 'Lacuna Conceitual',
      resolutionLatex: lesson.keyFormulaOrRule,
      correctionRule: lesson.enemTrapAlert,
      linkedFlashcardId: lesson.flashcards[0]?.id || null,
      status: 'Aberto',
    });
    setSentMistakes((prev) => ({ ...prev, [question.id]: true }));
  };

  const buildExportPayload = (lesson: EnemLessonModule): SummaryExportPayload => ({
    trackLabel: 'ENEM 2027 · Preparação Medicina',
    area: lesson.area,
    title: lesson.title,
    youtubeChannel: lesson.youtubeChannel,
    youtubeTitle: lesson.youtubeTitle,
    youtubeUrl: lesson.youtubeUrl,
    durationLabel: lesson.durationLabel,
    summaryPoints: lesson.summaryPoints,
    keyFormulaOrRule: lesson.keyFormulaOrRule,
    trapAlert: lesson.enemTrapAlert,
    diagramId: ENEM_LESSON_DIAGRAM_MAP[lesson.id],
  });

  const jumpToLessonSummary = (lessonId: string) => {
    setAreaFilter('Todas');
    setPageView('conteudos');
    setLessonTabs((prev) => ({ ...prev, [lessonId]: 'resumo' }));
    setFocusedLessonId(lessonId);
  };

  return (
    <div className="space-y-5" data-testid="enem-medicina-hub">
      {/* Header Banner */}
      <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              <Stethoscope className="w-4 h-4" />
              Página Dedicada · ENEM 2027 Medicina (Meta TRI 805+)
            </div>
            <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
              Preparação Completa ENEM — Cronograma, Resumos Visuais, Simulados &amp; Redação
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 max-w-2xl">
              Conteúdos de alta incidência, aulas no YouTube, resumos ilustrados com exportação em PDF/HTML, 36
              questões pós-aula comentadas, simulados cronometrados e estúdio de redação com correção INEP.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center">
              <div className="font-mono font-bold text-base text-emerald-600 dark:text-emerald-400">
                {watchedSet.size}/{ENEM_2027_LESSONS.length}
              </div>
              <div className="text-[10px] text-slate-500">Aulas ({lessonsCompletionPct}%)</div>
            </div>
            <div className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center">
              <div className="font-mono font-bold text-base text-indigo-600 dark:text-indigo-400">
                {totalQuestionsAnswered}/{ENEM_2027_LESSONS.reduce((s, l) => s + getAllQuestionsForEnemLesson(l.id).length, 0)}
              </div>
              <div className="text-[10px] text-slate-500">
                {totalQuestionsAnswered > 0 ? `Questões (${totalQuestionsCorrect} acertos)` : 'Questões'}
              </div>
            </div>
            <div className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center">
              <div className="font-mono font-bold text-base text-pink-600 dark:text-pink-400">
                {essaySubmissions.length}
              </div>
              <div className="text-[10px] text-slate-500">Redações</div>
            </div>
            <button
              type="button"
              onClick={() => onOpenFsrsDeck('ENEM 2027 · Medicina')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Brain className="w-4 h-4" /> Flashcards FSRS
            </button>
          </div>
        </div>

        {/* 5 Main ENEM Page Views */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['trilha', `Ordem Lógica & Assuntos (${enemTopics.length})`, ListOrdered],
                ['conteudos', 'Aulas, Resumos & Questões', BookOpen],
                ['cronograma', `Cronograma ENEM (${schedulePct}%)`, Calendar],
                ['simulados', 'Simulados ENEM', ClipboardList],
                ['redacao', 'Redação & Correção INEP', PenTool],
              ] as Array<[EnemPageView, string, React.ComponentType<{ className?: string }>]>
            ).map(([vKey, vLabel, VIcon]) => (
              <button
                key={vKey}
                type="button"
                data-testid={`enem-subtab-${vKey}`}
                onClick={() => setPageView(vKey)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  pageView === vKey
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-emerald-400'
                }`}
              >
                <VIcon className="w-3.5 h-3.5" /> {vLabel}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowTriTargets((v) => !v)}
            className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {showTriTargets ? 'Ocultar Metas TRI Medicina' : 'Ver Metas TRI Medicina'}
          </button>
        </div>

        {/* Collapsible TRI Medicina Targets */}
        {showTriTargets && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-1">
            {ENEM_MEDICINA_TRI_TARGETS.map((item) => (
              <div
                key={item.area}
                className="rounded-xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 p-3"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 truncate">
                    {item.area}
                  </span>
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                </div>
                <div className="font-mono text-lg font-bold mt-1" style={{ color: item.color }}>
                  {item.target}
                </div>
                <div className="text-[10px] text-slate-500 leading-snug mt-0.5">{item.weightNote}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* VIEW 0: ORDEM LÓGICA DE APRENDIZADO & LISTA COMPLETA DE ASSUNTOS */}
      {pageView === 'trilha' && (
        <EnemLogicalPathPanel
          topics={enemTopics}
          existingFlashcardIds={existingFlashcardIds}
          onSaveTopics={onSaveEnemTopics}
          onGenerateTopicFlashcards={onGenerateTopicFlashcards}
          onGenerateAllStudiedFlashcards={onGenerateAllStudiedFlashcards}
          onOpenFsrsDeck={onOpenFsrsDeck}
          onOpenLinkedLesson={jumpToLessonSummary}
        />
      )}

      {/* VIEW 1: CRONOGRAMA ENEM */}
      {pageView === 'cronograma' && (
        <div className="space-y-5" data-testid="enem-cronograma-view">
          <div className="space-y-4">
            {ENEM_WEEKLY_SCHEDULE.map((week) => {
              const weekDone = week.tasks.filter((t) => completedScheduleSet.has(t.id)).length;
              return (
                <div
                  key={week.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
                >
                  <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-950/50">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                        {week.weekLabel} · {week.phaseLabel} · Meta {week.hoursTarget}h
                      </div>
                      <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white mt-0.5">
                        {week.focus}
                      </h3>
                    </div>
                    <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-200">
                      {weekDone}/{week.tasks.length} concluídas
                    </span>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {week.tasks.map((task) => {
                      const done = completedScheduleSet.has(task.id);
                      return (
                        <div
                          key={task.id}
                          className={`px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs transition-colors ${
                            done ? 'bg-emerald-50/30 dark:bg-emerald-950/10' : ''
                          }`}
                        >
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() => toggleScheduleTask(task.id)}
                              aria-label={`Marcar tarefa ${task.title}`}
                              className="mt-0.5 shrink-0 cursor-pointer"
                            >
                              {done ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                              ) : (
                                <Circle className="w-4 h-4 text-slate-400 hover:text-emerald-500" />
                              )}
                            </button>
                            <div className="min-w-0 space-y-0.5">
                              <div className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                                {task.day} · {task.area} · {task.durationMin} min
                              </div>
                              <div
                                className={`font-semibold text-slate-900 dark:text-white ${
                                  done ? 'line-through opacity-65' : ''
                                }`}
                              >
                                {task.title}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                Entrega: {task.deliverable}
                              </div>
                            </div>
                          </div>

                          {task.lessonId ? (
                            <button
                              type="button"
                              onClick={() => jumpToLessonSummary(task.lessonId!)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold hover:border-emerald-500 hover:text-emerald-700 dark:hover:text-emerald-400 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <BookOpen className="w-3.5 h-3.5" /> Abrir Aula &amp; Resumo
                            </button>
                          ) : task.area === 'Simulado' ? (
                            <button
                              type="button"
                              onClick={() => setPageView('simulados')}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <ClipboardList className="w-3.5 h-3.5" /> Ir ao Simulado
                            </button>
                          ) : task.area === 'Redação' ? (
                            <button
                              type="button"
                              onClick={() => setPageView('redacao')}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-pink-600 hover:bg-pink-700 text-white font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <PenTool className="w-3.5 h-3.5" /> Escrever Redação
                            </button>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* 4-Phase Annual Roadmap */}
          <div className="space-y-2.5">
            <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-indigo-600" />
              Macroplanejamento Anual — 4 Fases para Medicina ({completedPhaseSet.size}/4)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {ENEM_MEDICINA_PHASES.map((phase) => {
                const done = completedPhaseSet.has(phase.id);
                return (
                  <div
                    key={phase.id}
                    className={`rounded-xl border p-4 space-y-2 transition-colors ${
                      done
                        ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-mono uppercase tracking-wide text-indigo-600 dark:text-indigo-400 font-bold">
                          {phase.period}
                        </span>
                        <h4 className="font-semibold text-xs text-slate-900 dark:text-white mt-0.5">{phase.phase}</h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => togglePhaseCompleted(phase.id)}
                        aria-label={`Marcar ${phase.phase}`}
                        className="shrink-0 mt-0.5 cursor-pointer"
                      >
                        {done ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-400 hover:text-emerald-500" />
                        )}
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">{phase.focus}</p>
                    <div className="text-[10px] font-mono px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {phase.weeklyTarget}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: CONTEÚDOS, AULAS YOUTUBE, RESUMOS VISUAIS COM DESENHOS + EXPORTAR E 3 QUESTÕES PÓS-AULA */}
      {pageView === 'conteudos' && (
        <div className="space-y-4" data-testid="enem-conteudos-view">
          {/* Area Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {AREA_FILTERS.map((area) => (
                <button
                  key={area}
                  type="button"
                  onClick={() => setAreaFilter(area)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    areaFilter === area
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-emerald-400'
                  }`}
                >
                  {area}
                </button>
              ))}
            </div>
            <span className="text-xs text-slate-500">
              {filteredLessons.length} módulos · Desenhos visuais + Exportar PDF/HTML + 3 questões por aula
            </span>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {filteredLessons.map((lesson) => {
              const activeTab: LessonTab = lessonTabs[lesson.id] || 'resumo';
              const isWatched = watchedSet.has(lesson.id);
              const lessonQuestions = getAllQuestionsForEnemLesson(lesson.id);
              const activeQIdx = activeQuestionIdxByLesson[lesson.id] || 0;
              const currentQuestion = lessonQuestions[activeQIdx] || lesson.question;
              const answerRecord = progress.answeredQuestions?.[currentQuestion.id];
              const lessonCorrectCount = lessonQuestions.filter(
                (q) => progress.answeredQuestions?.[q.id]?.isCorrect,
              ).length;
              const syncedCount = lesson.flashcards.filter((fc) => existingFlashcardIds.has(fc.id)).length;
              const allSynced = syncedCount === lesson.flashcards.length;
              const deckName = 'ENEM 2027 · Medicina';
              const diagramId = ENEM_LESSON_DIAGRAM_MAP[lesson.id];

              return (
                <article
                  key={lesson.id}
                  data-testid={`enem-lesson-card-${lesson.id}`}
                  className={`rounded-xl border bg-white dark:bg-slate-900 overflow-hidden flex flex-col transition-all ${
                    focusedLessonId === lesson.id
                      ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {/* Card Header */}
                  <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        <span className="text-emerald-700 dark:text-emerald-400 font-bold">{lesson.area}</span>
                        {' · '}
                        {lesson.incidenceLabel}
                        {' · '}
                        {lesson.triPriority}
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleLessonWatched(lesson.id)}
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg border transition-colors shrink-0 cursor-pointer ${
                          isWatched
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                            : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-emerald-400'
                        }`}
                      >
                        {isWatched ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
                        {isWatched ? 'Estudada' : 'Concluir'}
                      </button>
                    </div>

                    <h3 className="font-display font-bold text-base text-slate-900 dark:text-white leading-snug">
                      {lesson.title}
                    </h3>

                    {/* 4 Lesson Sub-tabs */}
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {(
                        [
                          ['resumo', 'Resumo Visual', FileText],
                          ['aula', 'Aula YouTube', Youtube],
                          ['questoes', `Questões (${lessonCorrectCount}/${lessonQuestions.length})`, HelpCircle],
                          ['flashcards', `Flashcards (${lesson.flashcards.length})`, Layers],
                        ] as Array<[LessonTab, string, React.ComponentType<{ className?: string }>]>
                      ).map(([tKey, tLabel, TIcon]) => (
                        <button
                          key={tKey}
                          type="button"
                          data-testid={`enem-lesson-${lesson.id}-tab-${tKey}`}
                          onClick={() => setLessonTabs((prev) => ({ ...prev, [lesson.id]: tKey }))}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            activeTab === tKey
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                          }`}
                        >
                          <TIcon className="w-3 h-3" /> {tLabel}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 flex-1 text-xs space-y-3">
                    {activeTab === 'resumo' && (
                      <div className="space-y-3">
                        {/* Visual Educational Diagram */}
                        {diagramId && <StudyVisualDiagram diagramId={diagramId} />}

                        {/* Export Buttons */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                            Resumo Detalhado da Aula
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              data-testid={`btn-export-pdf-${lesson.id}`}
                              onClick={() => downloadSummaryPdf(buildExportPayload(lesson))}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-indigo-400 font-semibold text-[11px] cursor-pointer"
                            >
                              <Download className="w-3 h-3" /> Exportar PDF
                            </button>
                            <button
                              type="button"
                              data-testid={`btn-export-html-${lesson.id}`}
                              onClick={() => downloadSummaryVisualHtml(buildExportPayload(lesson))}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-indigo-200 dark:border-indigo-900 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-950/70 font-semibold text-[11px] cursor-pointer"
                            >
                              <FileCode2 className="w-3 h-3" /> HTML Visual (c/ Desenho)
                            </button>
                          </div>
                        </div>

                        <ul className="space-y-2">
                          {lesson.summaryPoints.map((pt, idx) => (
                            <li
                              key={idx}
                              className="flex items-start gap-2 text-slate-700 dark:text-slate-200 leading-relaxed"
                            >
                              <span className="w-4 h-4 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                                {idx + 1}
                              </span>
                              <span>
                                <MathText text={pt} />
                              </span>
                            </li>
                          ))}
                        </ul>

                        <div className="rounded-lg bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900 p-2.5">
                          <div className="text-[10px] font-bold uppercase text-indigo-700 dark:text-indigo-300 mb-0.5">
                            Regra de Ouro / Fórmula
                          </div>
                          <div className="text-slate-800 dark:text-slate-100 font-medium">
                            <MathText text={lesson.keyFormulaOrRule} />
                          </div>
                        </div>

                        <div className="rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 p-2.5 flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                          <div>
                            <div className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">
                              Atenção — Pegadinha do ENEM
                            </div>
                            <div className="text-slate-700 dark:text-slate-200 leading-snug mt-0.5">
                              {lesson.enemTrapAlert}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {activeTab === 'aula' && (
                      <div className="space-y-3">
                        <div className="rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/40 dark:bg-red-950/20 p-3.5 space-y-2.5">
                          <div className="text-[11px] font-bold text-red-700 dark:text-red-400 flex items-center gap-1.5">
                            <PlayCircle className="w-4 h-4" /> {lesson.youtubeChannel} · {lesson.durationLabel}
                          </div>
                          <div className="font-semibold text-sm text-slate-900 dark:text-white">
                            {lesson.youtubeTitle}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <a
                              href={lesson.youtubeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold"
                            >
                              <Youtube className="w-4 h-4" /> Assistir no YouTube
                              <ExternalLink className="w-3 h-3" />
                            </a>
                            <button
                              type="button"
                              onClick={() => setLessonTabs((prev) => ({ ...prev, [lesson.id]: 'resumo' }))}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <BookOpen className="w-3.5 h-3.5" /> Ver Resumo Visual
                            </button>
                            <button
                              type="button"
                              onClick={() => setLessonTabs((prev) => ({ ...prev, [lesson.id]: 'questoes' }))}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-medium hover:bg-emerald-50 dark:hover:bg-emerald-950/30 cursor-pointer"
                            >
                              <Award className="w-3.5 h-3.5" /> Treinar {lessonQuestions.length} Questões
                            </button>
                          </div>
                        </div>

                        <div className="rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-3">
                          <div className="text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400 mb-1">
                            Conceito / Fórmula-Chave
                          </div>
                          <div className="text-slate-800 dark:text-slate-200 font-medium leading-relaxed">
                            <MathText text={lesson.keyFormulaOrRule} />
                          </div>
                        </div>
                      </div>
                    )}

                    {activeTab === 'flashcards' && (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] text-slate-500">
                            Baralho: <strong className="text-slate-800 dark:text-slate-200">{deckName}</strong>
                          </span>
                          <div className="flex gap-1.5">
                            {!allSynced && (
                              <button
                                type="button"
                                onClick={() => onSyncLessonFlashcards(lesson)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px] cursor-pointer"
                              >
                                + Adicionar ao FSRS
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                if (!allSynced) onSyncLessonFlashcards(lesson);
                                onOpenFsrsDeck(deckName);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-[11px] cursor-pointer"
                            >
                              <Brain className="w-3 h-3" /> Revisar Agora
                            </button>
                          </div>
                        </div>

                        <div className="space-y-2">
                          {lesson.flashcards.map((fc) => {
                            const inFsrs = existingFlashcardIds.has(fc.id);
                            return (
                              <div
                                key={fc.id}
                                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3 space-y-1.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[10px] font-mono uppercase text-indigo-600 dark:text-indigo-400">
                                    {fc.cardType}
                                  </span>
                                  <span
                                    className={`text-[10px] font-semibold ${
                                      inFsrs ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                                    }`}
                                  >
                                    {inFsrs ? '✓ Ativo no FSRS' : 'Pendente'}
                                  </span>
                                </div>
                                <div className="font-semibold text-slate-900 dark:text-white">
                                  <MathText text={fc.front} />
                                </div>
                                <div className="pt-1 border-t border-slate-200/70 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                    Resposta:{' '}
                                  </span>
                                  <MathText text={fc.back} />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {activeTab === 'questoes' && (
                      <div className="space-y-3">
                        {/* Question Selector Strip (Q1 / Q2 / Q3) */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            {lessonQuestions.map((qItem, qIdx) => {
                              const rec = progress.answeredQuestions?.[qItem.id];
                              const isActive = qIdx === activeQIdx;
                              let cls =
                                'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300';
                              if (rec?.isCorrect) {
                                cls =
                                  'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300';
                              } else if (rec && !rec.isCorrect) {
                                cls =
                                  'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300';
                              }
                              if (isActive) cls += ' ring-2 ring-indigo-500';
                              return (
                                <button
                                  key={qItem.id}
                                  type="button"
                                  onClick={() =>
                                    setActiveQuestionIdxByLesson((prev) => ({ ...prev, [lesson.id]: qIdx }))
                                  }
                                  className={`px-2.5 py-1 rounded-lg border font-mono text-[11px] font-bold cursor-pointer ${cls}`}
                                >
                                  Q{qIdx + 1}
                                </button>
                              );
                            })}
                          </div>
                          <span className="font-mono text-[11px] text-slate-500">
                            {currentQuestion.yearRef} · {currentQuestion.difficulty}
                          </span>
                        </div>

                        <p className="text-slate-800 dark:text-slate-100 leading-relaxed font-medium">
                          {currentQuestion.statement}
                        </p>

                        <div className="space-y-1.5">
                          {currentQuestion.options.map((opt, idx) => {
                            const chosen = answerRecord?.selectedIndex === idx;
                            const isRightOption = idx === currentQuestion.correctIndex;
                            let btnStyle =
                              'border-slate-200 dark:border-slate-800 hover:border-indigo-400 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200';
                            if (answerRecord) {
                              if (isRightOption) {
                                btnStyle =
                                  'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-semibold';
                              } else if (chosen && !isRightOption) {
                                btnStyle =
                                  'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 font-semibold';
                              }
                            }

                            return (
                              <button
                                key={idx}
                                type="button"
                                data-testid={`enem-q-${currentQuestion.id}-opt-${idx}`}
                                onClick={() => handleAnswerQuestion(currentQuestion, idx)}
                                className={`w-full text-left px-3 py-2 rounded-lg border transition-colors flex items-start gap-2 cursor-pointer ${btnStyle}`}
                              >
                                <span className="font-mono font-bold shrink-0">{OPTION_LETTERS[idx]})</span>
                                <span>{opt}</span>
                              </button>
                            );
                          })}
                        </div>

                        {answerRecord && (
                          <div
                            data-testid={`enem-q-feedback-${currentQuestion.id}`}
                            className={`rounded-lg border p-3 space-y-2 ${
                              answerRecord.isCorrect
                                ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30'
                                : 'border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30'
                            }`}
                          >
                            <div className="font-bold text-xs">
                              {answerRecord.isCorrect
                                ? `✓ Correto! Alternativa ${OPTION_LETTERS[currentQuestion.correctIndex]} — ponto garantido na TRI.`
                                : `✗ Você marcou ${OPTION_LETTERS[answerRecord.selectedIndex]}. Gabarito: ${OPTION_LETTERS[currentQuestion.correctIndex]}.`}
                            </div>
                            <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                              {currentQuestion.explanation}
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                              {!answerRecord.isCorrect && (
                                <button
                                  type="button"
                                  disabled={Boolean(sentMistakes[currentQuestion.id])}
                                  onClick={() =>
                                    handleSendQuestionToMistakeLog(
                                      lesson,
                                      currentQuestion,
                                      answerRecord.selectedIndex,
                                    )
                                  }
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:bg-emerald-600 text-white font-semibold text-[11px] cursor-pointer"
                                >
                                  {sentMistakes[currentQuestion.id]
                                    ? '✓ Enviado ao Caderno de Erros'
                                    : '+ Enviar para Caderno de Erros'}
                                </button>
                              )}
                              {activeQIdx < lessonQuestions.length - 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setActiveQuestionIdxByLesson((prev) => ({
                                      ...prev,
                                      [lesson.id]: activeQIdx + 1,
                                    }))
                                  }
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-[11px] cursor-pointer"
                                >
                                  Próxima Questão (Q{activeQIdx + 2}) →
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 3: SIMULADOS ENEM */}
      {pageView === 'simulados' && (
        <InteractiveSimuladoRunner
          mode="enem"
          packs={simuladoPacks}
          onSaveAttempt={onSaveSimuladoAttempt}
          onSendMistakeToLog={onSendMistakeToLog}
        />
      )}

      {/* VIEW 4: REDAÇÃO & CORREÇÃO */}
      {pageView === 'redacao' && (
        <EnemEssayStudio
          submissions={essaySubmissions}
          onSaveSubmission={onSaveEssaySubmission}
          onDeleteSubmission={onDeleteEssaySubmission}
        />
      )}
    </div>
  );
};

export function createFlashcardsFromEnemLesson(lesson: EnemLessonModule, todayIso: string): Flashcard[] {
  return lesson.flashcards.map((fc) => ({
    id: fc.id,
    deckName: 'ENEM 2027 · Medicina',
    cardType: fc.cardType,
    frontText: fc.front,
    backText: fc.back,
    fsrsStability: 1.5,
    fsrsDifficulty: 4.5,
    reps: 0,
    lapses: 0,
    nextReviewAt: todayIso,
    lastReviewAt: '',
  }));
}
