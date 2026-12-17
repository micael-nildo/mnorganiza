import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { ExamAttempt, MistakeLog } from '../types/platform';
import { estimateEnemTriScore } from '../utils/studyExport';

export interface RunnerQuestion {
  id: string;
  metaLabel: string;
  subject: string;
  topic: string;
  difficulty?: string;
  format?: 'multipla' | 'certo_errado';
  statement: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface RunnerPack {
  id: string;
  title: string;
  subtitle: string;
  badgeLabel: string;
  durationMin: number;
  cebraspePenalty?: boolean;
  questions: RunnerQuestion[];
}

interface InteractiveSimuladoRunnerProps {
  mode: 'enem' | 'concurso';
  packs: RunnerPack[];
  onSaveAttempt: (attempt: Omit<ExamAttempt, 'id'>) => void;
  onSendMistakeToLog: (mistake: Omit<MistakeLog, 'id'>) => void;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;

function formatTimer(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const InteractiveSimuladoRunner: React.FC<InteractiveSimuladoRunnerProps> = ({
  mode,
  packs,
  onSaveAttempt,
  onSendMistakeToLog,
}) => {
  const [activePackId, setActivePackId] = useState<string | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [elapsedSec, setElapsedSec] = useState(0);
  const [running, setRunning] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [applyPenalty, setApplyPenalty] = useState(false);
  const [sentMistakeIds, setSentMistakeIds] = useState<Record<string, boolean>>({});
  const [savedFeedback, setSavedFeedback] = useState(false);

  const activePack = useMemo(
    () => packs.find((p) => p.id === activePackId) || null,
    [packs, activePackId],
  );

  useEffect(() => {
    if (!running || submitted || !activePack) return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [running, submitted, activePack]);

  const startPack = (pack: RunnerPack) => {
    setActivePackId(pack.id);
    setCurrentIdx(0);
    setAnswers({});
    setElapsedSec(0);
    setRunning(true);
    setSubmitted(false);
    setApplyPenalty(Boolean(pack.cebraspePenalty));
    setSentMistakeIds({});
    setSavedFeedback(false);
  };

  const resetCurrentPack = () => {
    if (!activePack) return;
    startPack(activePack);
  };

  const handleSelectOption = (questionId: string, optionIdx: number) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: optionIdx }));
  };

  const handleClearAnswer = (questionId: string) => {
    if (submitted) return;
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
  };

  const results = useMemo(() => {
    if (!activePack) return null;
    let correct = 0;
    let wrong = 0;
    let blank = 0;
    const itemOutcomes = activePack.questions.map((q) => {
      const chosen = answers[q.id];
      if (chosen === undefined) {
        blank += 1;
        return { q, chosen: undefined, isCorrect: false, status: 'blank' as const };
      }
      const isCorrect = chosen === q.correctIndex;
      if (isCorrect) correct += 1;
      else wrong += 1;
      return { q, chosen, isCorrect, status: isCorrect ? ('correct' as const) : ('wrong' as const) };
    });

    const total = activePack.questions.length;
    const netScore = applyPenalty ? Math.max(0, correct - wrong) : correct;
    const pct = total > 0 ? Math.round((netScore / total) * 100) : 0;
    const tri =
      mode === 'enem'
        ? estimateEnemTriScore(
            itemOutcomes.map((it) => ({
              difficulty: it.q.difficulty,
              isCorrect: it.isCorrect,
            })),
          )
        : null;

    return { total, correct, wrong, blank, netScore, pct, tri, itemOutcomes };
  }, [activePack, answers, applyPenalty, mode]);

  const handleSubmit = () => {
    if (!activePack || !results) return;
    setSubmitted(true);
    setRunning(false);
    onSaveAttempt({
      track: mode === 'enem' ? 'ENEM' : 'Concurso',
      title: activePack.title,
      date: new Date().toISOString().slice(0, 10),
      totalQuestions: results.total,
      correctCount: results.correct,
      wrongCount: results.wrong,
      blankCount: results.blank,
      durationMin: Math.max(1, Math.round(elapsedSec / 60)),
      cebraspePenalty: mode === 'concurso' && applyPenalty,
      essayScores: null,
    });
    setSavedFeedback(true);
  };

  const handleSendMistake = (q: RunnerQuestion, chosenIdx: number | undefined) => {
    const isCE = q.format === 'certo_errado' || q.options.length === 2;
    const formatOpt = (idx: number | undefined) => {
      if (idx === undefined) return 'Em branco';
      return isCE ? q.options[idx] : `${LETTERS[idx]}) ${q.options[idx]}`;
    };
    onSendMistakeToLog({
      date: new Date().toISOString().slice(0, 10),
      origin: mode === 'enem' ? 'ENEM' : 'Concurso',
      subject: q.subject,
      topic: q.topic,
      questionText: `${q.metaLabel} — ${q.statement}`,
      myAnswer: formatOpt(chosenIdx),
      correctAnswer: formatOpt(q.correctIndex),
      rootCause: 'Lacuna Conceitual',
      resolutionLatex: q.topic,
      correctionRule: q.explanation,
      linkedFlashcardId: null,
      status: 'Aberto',
    });
    setSentMistakeIds((prev) => ({ ...prev, [q.id]: true }));
  };

  if (!activePack) {
    return (
      <div className="space-y-4" data-testid={`simulado-selector-${mode}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
              {mode === 'enem' ? 'Simulados Cronometrados ENEM (com Estimativa TRI)' : 'Simulados Interativos por Banca de Concurso'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {mode === 'enem'
                ? 'Treine no ritmo de prova real, receba estimativa de coerência TRI e salve automaticamente no histórico.'
                : 'Simulados no padrão Vunesp/FCC/FGV e Cebraspe (Certo ou Errado com fator de anulação).'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {packs.map((pack) => (
            <div
              key={pack.id}
              data-testid={`simulado-pack-${pack.id}`}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4 hover:border-indigo-400 dark:hover:border-indigo-600 transition-colors"
            >
              <div className="space-y-2">
                <div className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                  {pack.badgeLabel} · {pack.questions.length} questões · {pack.durationMin} min
                </div>
                <h4 className="font-display font-bold text-sm text-slate-900 dark:text-white leading-snug">
                  {pack.title}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{pack.subtitle}</p>
              </div>

              <button
                type="button"
                data-testid={`btn-start-${pack.id}`}
                onClick={() => startPack(pack)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" /> Iniciar Simulado
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const currentQuestion = activePack.questions[currentIdx];
  const answeredCount = Object.keys(answers).length;
  const remainingSec = Math.max(0, activePack.durationMin * 60 - elapsedSec);
  const isCE = currentQuestion.format === 'certo_errado' || currentQuestion.options.length === 2;

  return (
    <div className="space-y-4" data-testid={`simulado-active-${activePack.id}`}>
      {/* Control Header */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              setActivePackId(null);
              setRunning(false);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Voltar
          </button>
          <div className="min-w-0">
            <div className="font-display font-bold text-sm text-slate-900 dark:text-white truncate">
              {activePack.title}
            </div>
            <div className="text-[11px] text-slate-500">
              {answeredCount}/{activePack.questions.length} respondidas · Meta {activePack.durationMin} min
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mode === 'concurso' && !submitted && (
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={applyPenalty}
                onChange={(e) => setApplyPenalty(e.target.checked)}
                className="accent-indigo-600"
              />
              Fator Cebraspe (-1)
            </label>
          )}

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-mono text-xs font-bold text-slate-800 dark:text-slate-100 tabular-nums">
            <Clock className="w-3.5 h-3.5 text-indigo-500" />
            {formatTimer(elapsedSec)}
            <span className="text-slate-400 font-normal">/ {formatTimer(remainingSec)} rest.</span>
          </div>

          {!submitted && (
            <>
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                aria-label={running ? 'Pausar cronômetro' : 'Retomar cronômetro'}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                data-testid="btn-submit-simulado"
                onClick={handleSubmit}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
              >
                <Award className="w-3.5 h-3.5" /> Finalizar e Corrigir
              </button>
            </>
          )}

          {submitted && (
            <button
              type="button"
              onClick={resetCurrentPack}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Refazer
            </button>
          )}
        </div>
      </div>

      {/* Results Banner when submitted */}
      {submitted && results && (
        <div
          data-testid="simulado-results-panel"
          className="rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/20 p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Resultado Consolidado
              </div>
              <h4 className="font-display font-bold text-lg text-slate-900 dark:text-white mt-0.5">
                {results.pct}% de Aproveitamento ({results.netScore}/{results.total} pontos líquidos)
              </h4>
              {savedFeedback && (
                <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-0.5">
                  ✓ Simulado salvo automaticamente em Simulados &amp; Erros e nos gráficos de evolução.
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2.5 text-center">
              <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400">
                  {results.correct}
                </div>
                <div className="text-[10px] text-slate-500">Acertos</div>
              </div>
              <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="font-mono text-lg font-bold text-rose-600 dark:text-rose-400">
                  {results.wrong}
                </div>
                <div className="text-[10px] text-slate-500">Erros</div>
              </div>
              <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="font-mono text-lg font-bold text-slate-600 dark:text-slate-300">
                  {results.blank}
                </div>
                <div className="text-[10px] text-slate-500">Em branco</div>
              </div>
              {results.tri && (
                <div className="px-4 py-2 rounded-xl bg-indigo-600 text-white">
                  <div className="font-mono text-lg font-bold">{results.tri.estimatedTri}</div>
                  <div className="text-[10px] text-indigo-100">TRI Estimada</div>
                </div>
              )}
            </div>
          </div>

          {results.tri && (
            <div className="text-xs text-slate-700 dark:text-slate-200 bg-white/80 dark:bg-slate-900/70 rounded-lg px-3 py-2 border border-indigo-200/70 dark:border-indigo-900/50">
              <strong>Diagnóstico TRI:</strong> {results.tri.coherenceLabel}. Tempo total: {formatTimer(elapsedSec)}.
            </div>
          )}
        </div>
      )}

      {/* Question Navigator Strip */}
      <div className="flex flex-wrap gap-1.5">
        {activePack.questions.map((q, idx) => {
          const isCurrent = idx === currentIdx;
          const chosen = answers[q.id];
          let cls =
            'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300';
          if (submitted) {
            if (chosen === q.correctIndex) {
              cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300';
            } else if (chosen !== undefined) {
              cls = 'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300';
            }
          } else if (chosen !== undefined) {
            cls = 'border-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300';
          }
          if (isCurrent) {
            cls += ' ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-slate-950';
          }
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => setCurrentIdx(idx)}
              className={`w-8 h-8 rounded-lg border font-mono text-xs font-bold transition-all cursor-pointer ${cls}`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      {/* Active Question View (when taking or reviewing one-by-one) */}
      {!submitted && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-indigo-600 dark:text-indigo-400">
              Questão {currentIdx + 1} de {activePack.questions.length} · {currentQuestion.metaLabel}
            </span>
            <span className="text-slate-500">
              {currentQuestion.subject} · {currentQuestion.topic}
              {currentQuestion.difficulty ? ` · ${currentQuestion.difficulty}` : ''}
            </span>
          </div>

          <p className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed font-medium">
            {currentQuestion.statement}
          </p>

          <div className="space-y-2">
            {currentQuestion.options.map((opt, idx) => {
              const selected = answers[currentQuestion.id] === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  data-testid={`sim-q-opt-${idx}`}
                  onClick={() => handleSelectOption(currentQuestion.id, idx)}
                  className={`w-full text-left px-4 py-3 rounded-xl border text-xs sm:text-sm transition-colors flex items-start gap-2.5 cursor-pointer ${
                    selected
                      ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-950 dark:text-indigo-100 font-semibold'
                      : 'border-slate-200 dark:border-slate-800 hover:border-indigo-400 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {!isCE && <span className="font-mono font-bold shrink-0">{LETTERS[idx]})</span>}
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium disabled:opacity-40 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Anterior
              </button>
              {answers[currentQuestion.id] !== undefined && (
                <button
                  type="button"
                  onClick={() => handleClearAnswer(currentQuestion.id)}
                  className="px-3 py-2 rounded-lg text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  Deixar em branco
                </button>
              )}
            </div>

            {currentIdx < activePack.questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => Math.min(activePack.questions.length - 1, i + 1))}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
              >
                Próxima <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
              >
                <Award className="w-3.5 h-3.5" /> Finalizar e Ver Gabarito
              </button>
            )}
          </div>
        </div>
      )}

      {/* Full Annotated Gabarito Review after submission */}
      {submitted && results && (
        <div className="space-y-3">
          <h4 className="font-display font-bold text-sm text-slate-900 dark:text-white">
            Gabarito Comentado ({results.total} questões)
          </h4>
          {results.itemOutcomes.map(({ q, chosen, isCorrect, status }, idx) => {
            const qIsCE = q.format === 'certo_errado' || q.options.length === 2;
            const correctText = qIsCE
              ? q.options[q.correctIndex]
              : `${LETTERS[q.correctIndex]}) ${q.options[q.correctIndex]}`;
            const chosenText =
              chosen === undefined
                ? 'Em branco'
                : qIsCE
                  ? q.options[chosen]
                  : `${LETTERS[chosen]}) ${q.options[chosen]}`;
            return (
              <div
                key={q.id}
                className={`rounded-xl border p-4 space-y-2 text-xs ${
                  status === 'correct'
                    ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/30 dark:bg-emerald-950/15'
                    : status === 'wrong'
                      ? 'border-rose-200 dark:border-rose-900/60 bg-rose-50/30 dark:bg-rose-950/15'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                    {status === 'correct' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : status === 'wrong' ? (
                      <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <span>
                      Q{idx + 1} · {q.subject} · {q.topic}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500">{q.metaLabel}</span>
                </div>

                <p className="text-slate-800 dark:text-slate-200 leading-relaxed">{q.statement}</p>

                <div className="flex flex-wrap gap-4 text-[11px] pt-1">
                  <div>
                    <span className="text-slate-500">Sua resposta: </span>
                    <strong className={isCorrect ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}>
                      {chosenText}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Gabarito: </span>
                    <strong className="text-emerald-700 dark:text-emerald-400">{correctText}</strong>
                  </div>
                </div>

                <div className="rounded-lg bg-white/80 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-2.5 text-slate-700 dark:text-slate-300 leading-relaxed">
                  <strong>Comentário:</strong> {q.explanation}
                </div>

                {!isCorrect && (
                  <button
                    type="button"
                    disabled={Boolean(sentMistakeIds[q.id])}
                    onClick={() => handleSendMistake(q, chosen)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:bg-emerald-600 text-white font-semibold text-[11px] cursor-pointer"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    {sentMistakeIds[q.id] ? '✓ Enviada ao Caderno de Erros' : '+ Enviar para Caderno de Erros'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
