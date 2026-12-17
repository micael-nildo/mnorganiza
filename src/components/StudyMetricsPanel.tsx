import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, BarChart3, BookOpen, Brain, CheckCircle2, Flame, Layers, Target } from 'lucide-react';
import type { FlashcardDeck, StudyTrack, WorkspaceData } from '../types/platform';
import { deriveFlashcardDecks } from '../utils/mnLogic';

interface StudyMetricsPanelProps {
  workspace: WorkspaceData;
  todayIso: string;
}

const CHART_COLORS = ['#6366F1', '#10B981', '#F59E0B', '#EC4899', '#06B6D4', '#8B5CF6', '#EF4444'];

const TRACK_LABELS: Record<StudyTrack, string> = {
  prova: 'Provas',
  enem: 'ENEM 2027',
  concurso_medio: 'Conc. Médio',
  concurso_superior: 'Conc. Superior',
  uni: 'Universidade',
  cursos: 'Cursos',
};

export const StudyMetricsPanel: React.FC<StudyMetricsPanelProps> = ({ workspace, todayIso }) => {
  const decks: FlashcardDeck[] = useMemo(
    () => deriveFlashcardDecks(workspace.flashcards, workspace.flashcardDecks),
    [workspace.flashcards, workspace.flashcardDecks],
  );

  const kpis = useMemo(() => {
    const totalCards = workspace.flashcards.length;
    const dueToday = workspace.flashcards.filter((c) => c.nextReviewAt <= todayIso).length;
    const masteredCards = workspace.flashcards.filter((c) => c.reps >= 2 && c.fsrsStability >= 5).length;
    const masteryPct = totalCards > 0 ? Math.round((masteredCards / totalCards) * 100) : 0;

    const avgExamPct =
      workspace.examAttempts.length > 0
        ? Math.round(
            workspace.examAttempts.reduce(
              (acc, ex) => acc + (ex.totalQuestions > 0 ? (ex.correctCount / ex.totalQuestions) * 100 : 0),
              0,
            ) / workspace.examAttempts.length,
          )
        : 0;

    const totalSyl = workspace.syllabusItems.length;
    const avgSylAcc =
      totalSyl > 0
        ? Math.round(workspace.syllabusItems.reduce((acc, s) => acc + s.accuracyPct, 0) / totalSyl)
        : 0;

    const uniLessonsWatched = workspace.uniCourses.reduce(
      (acc, u) => acc + (u.lessons || []).filter((l) => l.watched).length,
      0,
    );
    const courseLessonsWatched = (workspace.externalCourses || []).reduce(
      (acc, c) => acc + (c.lessons || []).filter((l) => l.watched).length,
      0,
    );
    const totalWatchedLessons = uniLessonsWatched + courseLessonsWatched;

    const totalMistakes = workspace.mistakeLogs.length;
    const consolidatedMistakes = workspace.mistakeLogs.filter(
      (m) => m.status === 'Consolidado' || Boolean(m.linkedFlashcardId),
    ).length;
    const mistakeHandledPct =
      totalMistakes > 0 ? Math.round((consolidatedMistakes / totalMistakes) * 100) : 100;

    return {
      totalDecks: decks.length,
      totalCards,
      dueToday,
      masteredCards,
      masteryPct,
      avgExamPct,
      avgSylAcc,
      totalWatchedLessons,
      totalMistakes,
      consolidatedMistakes,
      mistakeHandledPct,
    };
  }, [workspace, decks, todayIso]);

  const deckChartData = useMemo(() => {
    return decks.map((d) => {
      const cards = workspace.flashcards.filter((c) => c.deckName === d.name);
      const due = cards.filter((c) => c.nextReviewAt <= todayIso).length;
      const scheduled = Math.max(0, cards.length - due);
      return {
        name: d.name.length > 18 ? `${d.name.slice(0, 17)}…` : d.name,
        fullName: d.name,
        pendentes: due,
        agendados: scheduled,
        total: cards.length,
        color: d.colorHex,
      };
    });
  }, [decks, workspace.flashcards, todayIso]);

  const cardTypePieData = useMemo(() => {
    const labels: Record<string, string> = {
      basic: 'Básico / Multimídia',
      latex: 'Fórmula LaTeX',
      cloze: 'Cloze Deletion',
      occlusion: 'Oclusão de Imagem',
    };
    const counts = new Map<string, number>();
    workspace.flashcards.forEach((c) => {
      counts.set(c.cardType, (counts.get(c.cardType) || 0) + 1);
    });
    return Array.from(counts.entries()).map(([type, value]) => ({
      name: labels[type] || type,
      value,
    }));
  }, [workspace.flashcards]);

  const examTrendData = useMemo(() => {
    return [...workspace.examAttempts]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((ex, idx) => {
        const pct = ex.totalQuestions > 0 ? Math.round((ex.correctCount / ex.totalQuestions) * 100) : 0;
        return {
          label: `${ex.date.slice(5)} #${idx + 1}`,
          title: ex.title,
          acertoPct: pct,
          acertos: ex.correctCount,
          meta: 80,
        };
      });
  }, [workspace.examAttempts]);

  const trackProgressData = useMemo(() => {
    const tracks: StudyTrack[] = ['enem', 'prova', 'concurso_medio', 'concurso_superior', 'uni', 'cursos'];
    return tracks
      .map((tr) => {
        const items = workspace.syllabusItems.filter((s) => s.track === tr);
        if (items.length === 0 && tr !== 'uni' && tr !== 'cursos') return null;
        if (tr === 'uni') {
          const avgGrade =
            workspace.uniCourses.length > 0
              ? Math.round(
                  (workspace.uniCourses.reduce((s, u) => s + u.grade, 0) / workspace.uniCourses.length) * 10,
                )
              : 0;
          return {
            trilha: TRACK_LABELS[tr],
            desempenho: avgGrade,
            itens: workspace.uniCourses.length,
          };
        }
        if (tr === 'cursos') {
          const courses = workspace.externalCourses || [];
          const done = courses.filter((c) => c.status === 'Concluído').length;
          const pct = courses.length > 0 ? Math.round((done / courses.length) * 100) : 0;
          return {
            trilha: TRACK_LABELS[tr],
            desempenho: pct || (courses.length > 0 ? 55 : 0),
            itens: courses.length,
          };
        }
        const avgAcc = Math.round(items.reduce((s, i) => s + i.accuracyPct, 0) / items.length);
        return {
          trilha: TRACK_LABELS[tr],
          desempenho: avgAcc,
          itens: items.length,
        };
      })
      .filter((x): x is { trilha: string; desempenho: number; itens: number } => Boolean(x));
  }, [workspace.syllabusItems, workspace.uniCourses, workspace.externalCourses]);

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Baralhos & Cards</span>
            <Layers className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-1.5 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {kpis.totalDecks} <span className="text-sm font-normal text-slate-500">/ {kpis.totalCards}</span>
          </div>
          <div className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium mt-0.5">
            {kpis.dueToday} pendentes hoje
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Retenção Alvo</span>
            <Brain className="w-4 h-4 text-violet-600" />
          </div>
          <div className="mt-1.5 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {Math.round(workspace.targetRetention * 100)}%
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {kpis.masteredCards} cards consolidados ({kpis.masteryPct}%)
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Média Simulados</span>
            <Award className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-1.5 font-display text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {kpis.avgExamPct}%
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {workspace.examAttempts.length} provas registradas
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Acerto Editais</span>
            <Target className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-1.5 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {kpis.avgSylAcc}%
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {workspace.syllabusItems.length} tópicos monitorados
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Aulas Assistidas</span>
            <BookOpen className="w-4 h-4 text-sky-600" />
          </div>
          <div className="mt-1.5 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {kpis.totalWatchedLessons}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Universidade + Cursos
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Erros → FSRS</span>
            <Flame className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-1.5 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {kpis.mistakeHandledPct}%
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {kpis.consolidatedMistakes}/{kpis.totalMistakes} tratados · {workspace.studyStreakDays}d streak
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Chart 1: Cards per Deck */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="font-display font-semibold text-sm flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-indigo-600" /> Cartões por Baralho (Pendentes vs Agendados)
              </h3>
              <p className="text-xs text-slate-500">Distribuição atual de carga FSRS em cada baralho</p>
            </div>
          </div>
          <div className="h-72">
            {deckChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deckChartData} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                  <XAxis dataKey="name" height={64} interval={0} tick={{ fontSize: 10 }} angle={-18} textAnchor="end" stroke="#64748b" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#64748b" />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11, paddingTop: 4 }} />
                  <Bar dataKey="pendentes" name="Pendentes Hoje" stackId="a" fill="#EF4444" radius={[0, 0, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="agendados" name="Agendados" stackId="a" fill="#6366F1" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Crie baralhos e cartões para visualizar o gráfico.
              </div>
            )}
          </div>
        </div>

        {/* Chart 2: Card Types Donut */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h3 className="font-display font-semibold text-sm mb-1">Formatos de Flashcards</h3>
          <p className="text-xs text-slate-500 mb-3">Equilíbrio entre LaTeX, Cloze, Multimídia e Oclusão</p>
          <div className="h-72">
            {cardTypePieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={cardTypePieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="46%"
                    innerRadius={52}
                    outerRadius={84}
                    paddingAngle={3}
                    isAnimationActive={false}
                  >
                    {cardTypePieData.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Sem cartões cadastrados.
              </div>
            )}
          </div>
        </div>

        {/* Chart 3: Exam Score Evolution */}
        <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h3 className="font-display font-semibold text-sm mb-1">Evolução nos Simulados (% Acerto)</h3>
          <p className="text-xs text-slate-500 mb-3">Histórico cronológico de aproveitamento frente à meta de 80%</p>
          <div className="h-60">
            {examTrendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={examTrendData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="examScoreGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke="#64748b" />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} stroke="#64748b" />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="acertoPct"
                    name="% Acerto"
                    stroke="#10B981"
                    strokeWidth={2.5}
                    fill="url(#examScoreGrad)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Registre simulados na aba &quot;Simulados &amp; Erros&quot; para ver a evolução.
              </div>
            )}
          </div>
        </div>

        {/* Chart 4: Performance by Study Track */}
        <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h3 className="font-display font-semibold text-sm mb-1">Desempenho por Trilha de Estudo (%)</h3>
          <p className="text-xs text-slate-500 mb-3">Acurácia média nos editais, CR universitário e conclusão de cursos</p>
          <div className="h-60">
            {trackProgressData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trackProgressData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                  <XAxis dataKey="trilha" tick={{ fontSize: 11 }} stroke="#64748b" />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} stroke="#64748b" />
                  <Tooltip />
                  <Bar dataKey="desempenho" name="Desempenho %" radius={[6, 6, 0, 0]}>
                    {trackProgressData.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Sem dados por trilha ainda.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Checklist 6-Step Completion Breakdown */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <h3 className="font-display font-semibold text-sm">Resumo dos Baralhos Ativos</h3>
          </div>
          <span className="text-xs font-mono text-slate-500">{decks.length} baralhos</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {decks.map((deck) => {
            const cards = workspace.flashcards.filter((c) => c.deckName === deck.name);
            const due = cards.filter((c) => c.nextReviewAt <= todayIso).length;
            const avgStab =
              cards.length > 0
                ? (cards.reduce((s, c) => s + c.fsrsStability, 0) / cards.length).toFixed(1)
                : '0.0';
            return (
              <div
                key={deck.id}
                className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 flex flex-col justify-between gap-2"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: deck.colorHex }}
                  />
                  <span className="font-semibold text-xs text-slate-900 dark:text-white truncate">
                    {deck.name}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
                  <span>{cards.length} cards</span>
                  <span className={due > 0 ? 'text-amber-600 dark:text-amber-400 font-semibold' : 'text-emerald-600'}>
                    {due} pendentes
                  </span>
                  <span>S̄ {avgStab}d</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
