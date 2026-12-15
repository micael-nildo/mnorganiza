import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpDown,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Edit3,
  Plus,
  Trash2,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { getPillarHex, type ChapterItem, type ModuleKey, type PillarName } from '../types/platform';
import { calcMonthlyLoad, calcPillarHours, calcTaskMetrics, isTaskOverdue } from '../utils/scheduleMath';
import { getEffectiveTaskProgress } from '../utils/mnLogic';
import { EmptyModuleState } from '../components/EmptyModuleState';

const TODAY_ISO = '2026-12-15';

export const DashboardModule: React.FC = () => {
  const {
    activeWorkspace,
    updateWorkspace,
    setActiveModule,
    importModuleTemplate,
    setQuickCreateOpen,
    activePillarFilter,
    setActivePillarFilter,
    setEditingPillarId,
    setPillarModalOpen,
  } = usePlatform();

  const activePillars = useMemo(
    () =>
      [...activeWorkspace.pillars]
        .filter((p) => !p.isArchived)
        .sort((a, b) => a.orderIndex - b.orderIndex),
    [activeWorkspace.pillars],
  );

  const selectedPillar = activePillarFilter || 'Todos';
  const setSelectedPillar = (val: string) => setActivePillarFilter(val === 'Todos' ? null : val);

  const [kpiOrder, setKpiOrder] = useState<string[]>(['tasks', 'hours', 'finance', 'study', 'content']);
  const [expandedPillars, setExpandedPillars] = useState<Record<string, boolean>>({
    'ch-1': true,
    'ch-2': true,
    'ch-3': false,
    'ch-4': false,
    'ch-5': true,
    'ch-6': true,
  });
  const [editingChapter, setEditingChapter] = useState<ChapterItem | null>(null);
  const [newChapterTitle, setNewChapterTitle] = useState('');
  const [newChapterPillar, setNewChapterPillar] = useState<PillarName>(activePillars[0]?.name || 'Planejamento');

  const filteredTasks = useMemo(() => {
    if (selectedPillar === 'Todos') return activeWorkspace.tasks;
    return activeWorkspace.tasks.filter((t) => t.pillar === selectedPillar);
  }, [activeWorkspace.tasks, selectedPillar]);

  const taskStats = useMemo(() => {
    let completed = 0;
    let inProgress = 0;
    let overdue = 0;
    let plannedH = 0;
    let executedH = 0;
    let progressSum = 0;

    for (const t of filteredTasks) {
      const effProg = getEffectiveTaskProgress(t, activeWorkspace.subtasks);
      if (t.status === 'Concluído') completed++;
      else if (t.status === 'Em andamento' || t.status === 'Em revisão') inProgress++;
      if (isTaskOverdue(t, TODAY_ISO)) overdue++;
      const m = calcTaskMetrics({ ...t, progress: effProg });
      plannedH += m.totalHours;
      executedH += m.executedHours;
      progressSum += effProg;
    }
    const overallPct = filteredTasks.length ? Math.round(progressSum / filteredTasks.length) : 0;
    return {
      total: filteredTasks.length,
      completed,
      inProgress,
      overdue,
      overallPct,
      plannedH: Math.round(plannedH),
      executedH: Math.round(executedH),
    };
  }, [filteredTasks, activeWorkspace.subtasks]);

  const financeStats = useMemo(() => {
    let income = 0;
    let expense = 0;
    let plannedExp = 0;
    for (const tx of activeWorkspace.transactions) {
      if (tx.type === 'income') income += tx.actualAmount || tx.plannedAmount;
      else {
        expense += tx.actualAmount || tx.plannedAmount;
        plannedExp += tx.plannedAmount;
      }
    }
    const balance = income - expense;
    const deviationPct = plannedExp > 0 ? Math.round(((expense - plannedExp) / plannedExp) * 100) : 0;
    const monthlyNeed = Math.max(1, (activeWorkspace.personalProfile.monthlyIncome || 6000) * 0.5);
    const reserveTarget = monthlyNeed * activeWorkspace.personalProfile.emergencyReserveMonthsTarget;
    const reservePct = Math.min(100, Math.round((activeWorkspace.personalProfile.emergencyReserveCurrent / reserveTarget) * 100));
    return { income, expense, balance, deviationPct, reservePct };
  }, [activeWorkspace.transactions, activeWorkspace.personalProfile]);

  const studyStats = useMemo(() => {
    const dueToday = activeWorkspace.flashcards.filter((c) => c.nextReviewAt <= TODAY_ISO).length;
    const totalQ = activeWorkspace.examAttempts.reduce((s, e) => s + e.totalQuestions, 0);
    const totalCorrect = activeWorkspace.examAttempts.reduce((s, e) => s + e.correctCount, 0);
    const accuracyPct = totalQ > 0 ? Math.round((totalCorrect / totalQ) * 100) : 0;
    return { dueToday, accuracyPct, streak: activeWorkspace.studyStreakDays };
  }, [activeWorkspace.flashcards, activeWorkspace.examAttempts, activeWorkspace.studyStreakDays]);

  const contentStats = useMemo(() => {
    const published = activeWorkspace.contentPieces.filter((c) => c.stage === 'Publicado').length;
    const activePortfolio = activeWorkspace.portfolioItems.length;
    return { published, totalContent: activeWorkspace.contentPieces.length, activePortfolio };
  }, [activeWorkspace.contentPieces, activeWorkspace.portfolioItems]);

  const pillarHoursData = useMemo(
    () => calcPillarHours(activeWorkspace.tasks, activePillars.map((p) => p.name)),
    [activeWorkspace.tasks, activePillars],
  );
  const monthlyLoadData = useMemo(() => calcMonthlyLoad(filteredTasks), [filteredTasks]);

  const financeByCostCenter = useMemo(() => {
    const map = new Map<string, { centro: string; receitas: number; despesas: number }>();
    for (const tx of activeWorkspace.transactions) {
      const cur = map.get(tx.costCenter) || { centro: tx.costCenter, receitas: 0, despesas: 0 };
      if (tx.type === 'income') cur.receitas += tx.actualAmount || tx.plannedAmount;
      else cur.despesas += tx.actualAmount || tx.plannedAmount;
      map.set(tx.costCenter, cur);
    }
    return Array.from(map.values()).slice(0, 6);
  }, [activeWorkspace.transactions]);

  const studyRadarData = useMemo(() => {
    const bySubj = new Map<string, { sum: number; count: number }>();
    for (const item of activeWorkspace.syllabusItems) {
      const key = item.subject.split(' ')[0] + (item.subject.includes('ITA') ? ' ITA' : '');
      const cur = bySubj.get(key) || { sum: 0, count: 0 };
      cur.sum += item.accuracyPct;
      cur.count += 1;
      bySubj.set(key, cur);
    }
    return Array.from(bySubj.entries())
      .slice(0, 6)
      .map(([subject, v]) => ({
        subject,
        acerto: Math.round(v.sum / v.count),
        meta: 85,
      }));
  }, [activeWorkspace.syllabusItems]);

  const macroGanttData = useMemo(() => {
    const vehName = (type: string, fallback: string) =>
      activeWorkspace.vehicles.find((v) => v.vehicleType === type)?.name.split('—')[0].split('(')[0].trim() || fallback;

    const rcName = vehName('rc_plane', 'Aeronave RC');
    const carName = vehName('car', 'Carro');
    const rocketName = vehName('rocket', 'Foguete');
    const satName = vehName('satellite', 'Satélite CubeSat');
    const motoName = vehName('moto', 'Moto Protótipo');

    const groups = [
      { label: 'Casa 3D', filters: ['Casa 3D'], color: getPillarHex('Planejamento', activeWorkspace.pillars) },
      { label: 'Gestão & Negócios', filters: ['Gestão'], color: getPillarHex('Gestão', activeWorkspace.pillars) },
      { label: 'Artes & Jogos', filters: ['Artes'], color: getPillarHex('Artes', activeWorkspace.pillars) },
      { label: rcName, filters: [rcName, 'Aeronave RC'], color: getPillarHex('Engenharia', activeWorkspace.pillars) },
      { label: carName, filters: [carName, 'Carro', 'Carro F1/FS'], color: getPillarHex('Engenharia', activeWorkspace.pillars) },
      { label: rocketName, filters: [rocketName, 'Foguete', 'Foguete Mojave'], color: getPillarHex('Engenharia', activeWorkspace.pillars) },
      { label: satName, filters: [satName, 'Satélite CubeSat'], color: getPillarHex('Engenharia', activeWorkspace.pillars) },
      { label: motoName, filters: [motoName, 'Moto'], color: getPillarHex('Engenharia', activeWorkspace.pillars) },
    ];
    return groups.map((g) => {
      const matched = activeWorkspace.tasks.filter(
        (t) => g.filters.includes(t.subtopic) || g.filters.includes(t.pillar),
      );
      const progress = matched.length
        ? Math.round(
            matched.reduce((s, t) => s + getEffectiveTaskProgress(t, activeWorkspace.subtasks), 0) /
              matched.length,
          )
        : 0;
      const start = matched.length ? matched.map((t) => t.startDate).sort()[0] : '2027-01-01';
      const end = matched.length ? matched.map((t) => t.endDate).sort().slice(-1)[0] : '2027-12-31';
      return { ...g, progress, start, end, tasksCount: matched.length };
    });
  }, [activeWorkspace.tasks, activeWorkspace.subtasks, activeWorkspace.pillars, activeWorkspace.vehicles]);

  const rotateKpi = (key: string) => {
    setKpiOrder((prev) => {
      const idx = prev.indexOf(key);
      if (idx <= 0) return prev;
      const copy = [...prev];
      [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
      return copy;
    });
  };

  const handleAddChapter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChapterTitle.trim()) return;
    const parent = activeWorkspace.chapters.find((c) => c.parentId === null && c.pillar === newChapterPillar);
    const siblingCount = activeWorkspace.chapters.filter((c) => c.parentId === (parent?.id ?? null)).length;
    const code = parent ? `${parent.code}.${siblingCount + 1}` : `${activeWorkspace.chapters.length + 1}`;
    updateWorkspace((ws) => ({
      ...ws,
      chapters: [
        ...ws.chapters,
        {
          id: `ch-${Date.now()}`,
          parentId: parent?.id ?? null,
          code,
          title: newChapterTitle.trim(),
          pillar: newChapterPillar,
          color: getPillarHex(newChapterPillar, ws.pillars),
          orderIndex: ws.chapters.length + 1,
        },
      ],
    }));
    setNewChapterTitle('');
  };

  const handleSaveChapterEdit = () => {
    if (!editingChapter) return;
    updateWorkspace((ws) => ({
      ...ws,
      chapters: ws.chapters.map((c) => (c.id === editingChapter.id ? editingChapter : c)),
    }));
    setEditingChapter(null);
  };

  const handleDeleteChapter = (ch: ChapterItem) => {
    updateWorkspace(
      (ws) => ({
        ...ws,
        chapters: ws.chapters.filter((c) => c.id !== ch.id && c.parentId !== ch.id),
      }),
      `Capítulo "${ch.title}" removido.`,
    );
  };

  if (
    activeWorkspace.tasks.length === 0 &&
    activeWorkspace.transactions.length === 0 &&
    activeWorkspace.flashcards.length === 0
  ) {
    return (
      <EmptyModuleState
        title="Seu Painel Principal MN está limpo"
        description="Este workspace foi criado do zero. Crie sua primeira tarefa ou importe o modelo completo MN Organiza (6 Pilares, 51+ tarefas, gráficos e sumário)."
        primaryLabel="Criar primeira tarefa"
        onCreateFirst={() => setQuickCreateOpen(true)}
        onImportTemplate={() => importModuleTemplate('dashboard')}
        templateLabel="Importar Cronograma e Sumário MN"
      />
    );
  }

  const kpiCardsMap: Record<string, React.ReactNode> = {
    tasks: (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Tarefas & Progresso</span>
          <button type="button" onClick={() => rotateKpi('tasks')} aria-label="Mover cartão Tarefas" className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
            <ArrowUpDown className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">{taskStats.overallPct}%</span>
          <span className="text-xs text-slate-500 tabular-nums">{taskStats.total} tarefas</span>
        </div>
        <div className="mt-2 text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5 tabular-nums">
          <span className="text-emerald-600 dark:text-emerald-400 font-medium">{taskStats.completed} concl.</span>
          <span>·</span>
          <span>{taskStats.inProgress} andam.</span>
          <span>·</span>
          <span className={taskStats.overdue > 0 ? 'text-red-600 dark:text-red-400 font-medium' : ''}>{taskStats.overdue} atras.</span>
        </div>
      </div>
    ),
    hours: (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Horas Planejadas vs. Exec.</span>
          <button type="button" onClick={() => rotateKpi('hours')} aria-label="Mover cartão Horas" className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
            <ArrowUpDown className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {taskStats.executedH.toLocaleString('pt-BR')} h
          </span>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            / {taskStats.plannedH.toLocaleString('pt-BR')} h
          </span>
        </div>
        <div className="mt-2 w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-indigo-600 rounded-full"
            style={{ width: `${taskStats.plannedH ? Math.min(100, (taskStats.executedH / taskStats.plannedH) * 100) : 0}%` }}
          />
        </div>
      </div>
    ),
    finance: (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Saúde Financeira</span>
          <button type="button" onClick={() => rotateKpi('finance')} aria-label="Mover cartão Finanças" className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
            <ArrowUpDown className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className={`font-mono text-2xl font-bold tabular-nums ${financeStats.balance >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
            R$ {financeStats.balance.toLocaleString('pt-BR')}
          </span>
        </div>
        <div className="mt-2 text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5 tabular-nums">
          <span>Reserva {financeStats.reservePct}%</span>
          <span>·</span>
          <span>Desvio {financeStats.deviationPct > 0 ? `+${financeStats.deviationPct}%` : `${financeStats.deviationPct}%`}</span>
        </div>
      </div>
    ),
    study: (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Estudos & FSRS Hoje</span>
          <button type="button" onClick={() => rotateKpi('study')} aria-label="Mover cartão Estudos" className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
            <ArrowUpDown className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="font-mono text-2xl font-bold tabular-nums text-indigo-700 dark:text-indigo-400">
            {studyStats.dueToday} cards
          </span>
          <span className="text-xs text-slate-500 tabular-nums">{studyStats.accuracyPct}% acerto</span>
        </div>
        <div className="mt-2 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
          Sequência ativa: {studyStats.streak} dias · Retenção alvo {Math.round(activeWorkspace.targetRetention * 100)}%
        </div>
      </div>
    ),
    content: (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Conteúdo & Portfólio</span>
          <button type="button" onClick={() => rotateKpi('content')} aria-label="Mover cartão Conteúdo" className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
            <ArrowUpDown className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="font-mono text-2xl font-bold tabular-nums text-violet-700 dark:text-violet-400">
            {contentStats.published}/{contentStats.totalContent}
          </span>
          <span className="text-xs text-slate-500">publicadas</span>
        </div>
        <div className="mt-2 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
          {contentStats.activePortfolio} projetos ativos no Portfólio 3D
        </div>
      </div>
    ),
  };

  const rootChapters = activeWorkspace.chapters.filter((c) => c.parentId === null);

  const resolveModuleForPillar = (pillar: string): ModuleKey => {
    if (pillar === 'Planejamento') return 'planejamento';
    if (pillar === 'Estudo') return 'estudos';
    if (pillar === 'Gestão') return 'gestao';
    if (pillar === 'Artes') return 'portfolio';
    if (pillar === 'Engenharia') return 'engenharia';
    if (pillar === 'Equipe') return 'equipe';
    return 'cronograma';
  };

  return (
    <div className="space-y-6">
      {/* Header & Dynamic Pillar Filter Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Painel Principal MN
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Visão consolidada dos {activePillars.length} pilares ativos (2026–2027) · Clique em um pilar para filtrar
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
          <button
            type="button"
            onClick={() => setSelectedPillar('Todos')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              selectedPillar === 'Todos'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Todos
          </button>
          {activePillars.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedPillar(p.name)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                selectedPillar === p.name
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.colorHex }} />
              {p.name}
            </button>
          ))}
        </div>
      </div>

      {/* 5 Reorderable KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        {kpiOrder.map((key) => (
          <React.Fragment key={key}>{kpiCardsMap[key]}</React.Fragment>
        ))}
      </div>

      {/* Row 1 Charts: Gantt Macro + Hours by Pillar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                Gantt Macro das Grandes Entregas
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Casa 3D, Gestão, Artes e 5 Veículos de Engenharia (Dez/2026 – Dez/2027)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('cronograma')}
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
            >
              Abrir Cronograma →
            </button>
          </div>
          <div className="space-y-3">
            {macroGanttData.map((item) => (
              <div key={item.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-800 dark:text-slate-200">{item.label}</span>
                  <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    {item.start.slice(0, 7)} → {item.end.slice(0, 7)} · {item.progress}%
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${Math.max(4, item.progress)}%`, backgroundColor: item.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            Horas por Pilar (Planejado vs. Realizado)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Clique em uma barra para filtrar o painel por pilar
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pillarHoursData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="pillar" tick={{ fontSize: 11 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 11 }} stroke="#64748b" />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar
                  dataKey="planejado"
                  name="Planejado (h)"
                  fill="#94A3B8"
                  radius={[4, 4, 0, 0]}
                  onClick={(d) => {
                    const pillar = (d?.payload as { pillar?: PillarName } | undefined)?.pillar;
                    if (pillar) setSelectedPillar(pillar);
                  }}
                >
                  {pillarHoursData.map((entry) => (
                    <Cell
                      key={entry.pillar}
                      fill={getPillarHex(entry.pillar, activeWorkspace.pillars)}
                      fillOpacity={0.35}
                    />
                  ))}
                </Bar>
                <Bar
                  dataKey="realizado"
                  name="Realizado (h)"
                  fill="#4F46E5"
                  radius={[4, 4, 0, 0]}
                  onClick={(d) => {
                    const pillar = (d?.payload as { pillar?: PillarName } | undefined)?.pillar;
                    if (pillar) setSelectedPillar(pillar);
                  }}
                >
                  {pillarHoursData.map((entry) => (
                    <Cell
                      key={entry.pillar}
                      fill={getPillarHex(entry.pillar, activeWorkspace.pillars)}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Row 2 Charts: Monthly Load + Finance + Study Radar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            Carga Mensal (Dez/26 – Dez/27)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">Densidade horária planejada</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyLoadData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 10 }} stroke="#64748b" />
                <Tooltip />
                <Area type="monotone" dataKey="hours" name="Horas/mês" stroke="#4F46E5" fill="#4F46E5" fillOpacity={0.18} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            Financeiro por Centro de Custo
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">Receitas vs. Despesas (R$)</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={financeByCostCenter} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="centro" tick={{ fontSize: 10 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 10 }} stroke="#64748b" />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="receitas" name="Receitas" fill="#059669" radius={[4, 4, 0, 0]} />
                <Bar dataKey="despesas" name="Despesas" fill="#DC2626" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            Desempenho em Estudos (%)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">Taxa de acerto por frente vs. meta 85%</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={studyRadarData}>
                <PolarGrid stroke="#94a3b8" strokeOpacity={0.3} />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: '#64748b' }} />
                <Radar name="Acerto %" dataKey="acerto" stroke="#4F46E5" fill="#4F46E5" fillOpacity={0.35} />
                <Radar name="Meta" dataKey="meta" stroke="#059669" fill="none" strokeDasharray="4 4" />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Interactive Book Guide Summary Tree + "+ Novo Pilar" button */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-slate-500" />
            <div>
              <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                Sumário Interativo MN (Pilares & Capítulos)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                01. Planejamento até 06. Equipe e pilares personalizados · Sincronizado com Cronograma e Mapa Mental
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setEditingPillarId(null);
                setPillarModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-950/70 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Novo Pilar
            </button>

            <form onSubmit={handleAddChapter} className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Pilar do novo capítulo"
                value={newChapterPillar}
                onChange={(e) => setNewChapterPillar(e.target.value as PillarName)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              >
                {activePillars.map((p) => (
                  <option key={p.id} value={p.name}>{p.name}</option>
                ))}
              </select>
              <input
                type="text"
                value={newChapterTitle}
                onChange={(e) => setNewChapterTitle(e.target.value)}
                placeholder="Novo capítulo ou subtópico..."
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs w-44"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Capítulo
              </button>
            </form>
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {rootChapters.map((root) => {
            const children = activeWorkspace.chapters.filter((c) => c.parentId === root.id);
            const rootTasks = activeWorkspace.tasks.filter((t) => t.pillar === root.pillar);
            const rootPct = rootTasks.length
              ? Math.round(
                  rootTasks.reduce((s, t) => s + getEffectiveTaskProgress(t, activeWorkspace.subtasks), 0) /
                    rootTasks.length,
                )
              : 0;
            const rootColor = getPillarHex(root.pillar, activeWorkspace.pillars);
            const isOpen = expandedPillars[root.id] ?? false;

            return (
              <div key={root.id} className="py-2.5">
                <div className="flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => setExpandedPillars((prev) => ({ ...prev, [root.id]: !isOpen }))}
                    className="flex items-center gap-2 text-left text-sm font-semibold text-slate-900 dark:text-slate-100"
                  >
                    {isOpen ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                    <span className="font-mono text-xs" style={{ color: rootColor }}>{root.code}.</span>
                    <span>{root.title}</span>
                    <span className="text-xs font-normal text-slate-500">· {children.length} seções</span>
                  </button>
                  <div className="flex items-center gap-3 w-44">
                    <div className="flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${rootPct}%`, backgroundColor: rootColor }} />
                    </div>
                    <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400 w-9 text-right">{rootPct}%</span>
                  </div>
                </div>

                {isOpen && children.length > 0 && (
                  <div className="mt-2 ml-6 pl-4 border-l border-slate-200 dark:border-slate-800 space-y-2">
                    {children.map((ch) => {
                      const chTasks = activeWorkspace.tasks.filter((t) => t.eapCode.startsWith(ch.code));
                      const chPct = chTasks.length
                        ? Math.round(
                            chTasks.reduce((s, t) => s + getEffectiveTaskProgress(t, activeWorkspace.subtasks), 0) /
                              chTasks.length,
                          )
                        : 0;
                      const targetModule = resolveModuleForPillar(ch.pillar);

                      return (
                        <div key={ch.id} className="flex items-center justify-between gap-3 py-1 text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-mono text-slate-500 tabular-nums">{ch.code}</span>
                            <button
                              type="button"
                              onClick={() => setActiveModule(targetModule)}
                              className="text-slate-800 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 font-medium truncate text-left"
                            >
                              {ch.title}
                            </button>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <div className="w-24 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden hidden sm:block">
                              <div className="h-full rounded-full" style={{ width: `${chPct}%`, backgroundColor: rootColor }} />
                            </div>
                            <span className="font-mono tabular-nums text-slate-500 w-8 text-right">{chPct}%</span>
                            <button
                              type="button"
                              onClick={() => setEditingChapter(ch)}
                              aria-label={`Editar capítulo ${ch.title}`}
                              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteChapter(ch)}
                              aria-label={`Excluir capítulo ${ch.title}`}
                              className="p-1 text-slate-400 hover:text-red-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Edit Chapter Modal */}
      {editingChapter && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-xl">
            <h3 className="font-display font-semibold text-base">Editar Capítulo do Sumário</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">Código</label>
                <input
                  type="text"
                  value={editingChapter.code}
                  onChange={(e) => setEditingChapter({ ...editingChapter, code: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Título</label>
                <input
                  type="text"
                  value={editingChapter.title}
                  onChange={(e) => setEditingChapter({ ...editingChapter, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingChapter(null)} className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium">
                Cancelar
              </button>
              <button type="button" onClick={handleSaveChapterEdit} className="px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium">
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
