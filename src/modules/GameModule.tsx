import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Edit3,
  Plus,
  Search,
  Settings2,
  Square,
  Trash2,
  Wallet,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import {
  CompactDailyTrendChart,
  DailyMoneyAnalyticsView,
  formatBrl,
} from '../components/DailyMoneyCharts';
import { DailyActionModal, DailyEntryModal } from '../components/DailyMoneyModals';
import {
  DAILY_MONEY_CATEGORIES,
  DEFAULT_INCOME_STREAMS,
  buildSeedDailyMoneyWorkspace,
  computeDaySummary,
  computePeriodMetrics,
  createEmptyDailyMoneyWorkspace,
  duplicatePlaybookToDate,
  formatIsoWithWeekdayPt,
  getLocalTodayIso,
  serializeDailyMoneyCsv,
  shiftIsoDate,
  toggleDailyMoneyAction,
} from '../utils/dailyMoneyLogic';
import type {
  DailyIncomeEntry,
  DailyMoneyAction,
  DailyMoneyCategory,
  DailyMoneyWorkspace,
} from '../types/platform';

type WorkspaceTab = 'plano' | 'graficos' | 'lancamentos' | 'metas';

export const GameModule: React.FC = () => {
  const { activeWorkspace, updateWorkspace } = usePlatform();

  const todayIso = useMemo(() => getLocalTodayIso(), []);
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [periodDays, setPeriodDays] = useState<7 | 14 | 30>(14);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('plano');

  // Filters on Plano do Dia
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Todos' | 'Pendente' | 'Em execução' | 'Concluído'>('Todos');
  const [categoryFilter, setCategoryFilter] = useState<'Todas' | DailyMoneyCategory>('Todas');

  // Quick-add bar state
  const [quickTitle, setQuickTitle] = useState('');
  const [quickAmount, setQuickAmount] = useState('150');
  const [quickStream, setQuickStream] = useState<string>(DEFAULT_INCOME_STREAMS[0]);
  const [quickCategory, setQuickCategory] = useState<DailyMoneyCategory>('Vendas');

  // Modals
  const [actionModalOpen, setActionModalOpen] = useState(false);
  const [editingAction, setEditingAction] = useState<DailyMoneyAction | null>(null);
  const [entryModalOpen, setEntryModalOpen] = useState(false);

  // New stream input in Metas & Fontes
  const [newStreamName, setNewStreamName] = useState('');

  const dailyMoney: DailyMoneyWorkspace = useMemo(() => {
    if (activeWorkspace.dailyMoney && activeWorkspace.dailyMoney.config) {
      return activeWorkspace.dailyMoney;
    }
    return activeWorkspace.mode === 'empty'
      ? createEmptyDailyMoneyWorkspace()
      : buildSeedDailyMoneyWorkspace(todayIso);
  }, [activeWorkspace.dailyMoney, activeWorkspace.mode, todayIso]);

  const streams = useMemo(
    () => (dailyMoney.config.streams.length > 0 ? dailyMoney.config.streams : DEFAULT_INCOME_STREAMS),
    [dailyMoney.config.streams],
  );

  const commitDailyMoney = (
    updater: (prev: DailyMoneyWorkspace) => DailyMoneyWorkspace,
    undoLabel?: string,
  ) => {
    updateWorkspace((ws) => {
      const current =
        ws.dailyMoney && ws.dailyMoney.config
          ? ws.dailyMoney
          : ws.mode === 'empty'
            ? createEmptyDailyMoneyWorkspace()
            : buildSeedDailyMoneyWorkspace(todayIso);
      return {
        ...ws,
        dailyMoney: updater(current),
      };
    }, undoLabel);
  };

  const daySummary = useMemo(
    () => computeDaySummary(dailyMoney, selectedDate),
    [dailyMoney, selectedDate],
  );

  const periodMetrics = useMemo(
    () => computePeriodMetrics(dailyMoney, selectedDate, periodDays),
    [dailyMoney, selectedDate, periodDays],
  );

  const dayActions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dailyMoney.actions
      .filter((a) => a.date === selectedDate)
      .filter((a) => (statusFilter === 'Todos' ? true : a.status === statusFilter))
      .filter((a) => (categoryFilter === 'Todas' ? true : a.category === categoryFilter))
      .filter((a) =>
        q
          ? a.title.toLowerCase().includes(q) ||
            a.stream.toLowerCase().includes(q) ||
            a.category.toLowerCase().includes(q)
          : true,
      )
      .sort((a, b) => {
        if (a.status === 'Concluído' && b.status !== 'Concluído') return 1;
        if (a.status !== 'Concluído' && b.status === 'Concluído') return -1;
        return (a.startTime || '23:59').localeCompare(b.startTime || '23:59');
      });
  }, [dailyMoney.actions, selectedDate, statusFilter, categoryFilter, searchQuery]);

  const dayEntries = useMemo(
    () => dailyMoney.entries.filter((e) => e.date === selectedDate),
    [dailyMoney.entries, selectedDate],
  );

  const periodEntries = useMemo(() => {
    const dateSet = new Set(periodMetrics.dailySeries.map((d) => d.date));
    return [...dailyMoney.entries]
      .filter((e) => dateSet.has(e.date))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [dailyMoney.entries, periodMetrics.dailySeries]);

  const handleToggleAction = (actionId: string) => {
    commitDailyMoney((prev) => toggleDailyMoneyAction(prev, actionId));
  };

  const handleQuickAddAction = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    if (!trimmed) return;
    const expected = Math.max(0, Number(quickAmount) || 0);
    const created: DailyMoneyAction = {
      id: `dm-act-${Date.now()}`,
      date: selectedDate,
      title: trimmed,
      stream: streams.includes(quickStream) ? quickStream : streams[0],
      category: quickCategory,
      priority: expected >= 250 ? 'Alta' : 'Média',
      startTime: '09:00',
      estimatedMinutes: 45,
      expectedAmount: expected,
      earnedAmount: 0,
      status: 'Pendente',
      isRecurringDaily: true,
      isTemplateSeed: false,
    };
    commitDailyMoney(
      (prev) => ({ ...prev, actions: [...prev.actions, created] }),
      'Ação adicionada ao plano do dia.',
    );
    setQuickTitle('');
  };

  const handleSaveAction = (saved: DailyMoneyAction) => {
    commitDailyMoney((prev) => {
      const exists = prev.actions.some((a) => a.id === saved.id);
      return {
        ...prev,
        actions: exists
          ? prev.actions.map((a) => (a.id === saved.id ? saved : a))
          : [...prev.actions, saved],
      };
    }, editingAction ? 'Ação de receita atualizada.' : 'Nova ação de receita criada.');
    setEditingAction(null);
  };

  const handleInlineEarnedChange = (actionId: string, rawVal: string) => {
    const num = Math.max(0, Number(rawVal) || 0);
    commitDailyMoney((prev) => ({
      ...prev,
      actions: prev.actions.map((a) =>
        a.id === actionId
          ? {
              ...a,
              earnedAmount: num,
              status: num > 0 ? 'Concluído' : a.status,
            }
          : a,
      ),
    }));
  };

  const handleInlineStatusChange = (actionId: string, nextStatus: DailyMoneyAction['status']) => {
    commitDailyMoney((prev) => ({
      ...prev,
      actions: prev.actions.map((a) => {
        if (a.id !== actionId) return a;
        if (nextStatus === 'Concluído') {
          return {
            ...a,
            status: 'Concluído',
            earnedAmount: a.earnedAmount > 0 ? a.earnedAmount : a.expectedAmount,
          };
        }
        return {
          ...a,
          status: nextStatus,
          earnedAmount: nextStatus === 'Pendente' ? 0 : a.earnedAmount,
        };
      }),
    }));
  };

  const handleDeleteAction = (actionId: string) => {
    commitDailyMoney(
      (prev) => ({
        ...prev,
        actions: prev.actions.filter((a) => a.id !== actionId),
      }),
      'Ação removida do plano diário.',
    );
  };

  const handleSaveEntry = (entry: DailyIncomeEntry) => {
    commitDailyMoney(
      (prev) => ({ ...prev, entries: [...prev.entries, entry] }),
      'Lançamento financeiro do dia salvo.',
    );
  };

  const handleDeleteEntry = (entryId: string) => {
    commitDailyMoney(
      (prev) => ({
        ...prev,
        entries: prev.entries.filter((e) => e.id !== entryId),
      }),
      'Lançamento removido.',
    );
  };

  const handleCopyPreviousDay = () => {
    const prevDate = shiftIsoDate(selectedDate, -1);
    commitDailyMoney(
      (prev) => duplicatePlaybookToDate(prev, prevDate, selectedDate),
      'Rotina de ações copiada para o dia selecionado.',
    );
  };

  const handleExportCsv = () => {
    const csv = serializeDailyMoneyCsv(periodMetrics.dailySeries);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ganho-diario-${periodDays}d-${selectedDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddStream = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newStreamName.trim();
    if (!cleaned || streams.includes(cleaned)) return;
    commitDailyMoney((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        streams: [...prev.config.streams, cleaned],
      },
    }));
    setNewStreamName('');
  };

  const handleRemoveStream = (streamToRemove: string) => {
    if (streams.length <= 1) return;
    commitDailyMoney((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        streams: prev.config.streams.filter((s) => s !== streamToRemove),
      },
    }));
  };

  const goalProgressClamped = Math.min(100, Math.max(0, daySummary.goalProgressPct));
  const plannedProgressClamped = Math.min(
    100,
    Math.max(goalProgressClamped, Math.round((daySummary.plannedTotal / daySummary.dailyGoal) * 100)),
  );

  return (
    <div data-testid="daily-money-module" className="max-w-7xl mx-auto space-y-6 pb-10">
      {/* Header & Date/Period Controls */}
      <header className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="min-w-0 max-w-xl">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Jogo · Ganho Diário
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Organize o que precisa ser feito hoje para gerar receita, acompanhe sua meta diária e analise métricas reais.
          </p>
        </div>

        <div className="flex flex-wrap xl:flex-nowrap items-center gap-2 shrink-0">
          {/* Date Navigator */}
          <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-0.5">
            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftIsoDate(d, -1))}
              aria-label="Dia anterior"
              className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="date"
              aria-label="Selecionar data do plano financeiro"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className="bg-transparent px-2 py-1 text-xs font-mono tabular-nums font-medium text-slate-800 dark:text-slate-100 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftIsoDate(d, 1))}
              aria-label="Próximo dia"
              className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            {selectedDate !== todayIso && (
              <button
                type="button"
                onClick={() => setSelectedDate(todayIso)}
                className="px-2 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Hoje
              </button>
            )}
          </div>

          {/* Period Segmented Switch */}
          <div className="inline-flex items-center rounded-lg bg-slate-100 dark:bg-slate-800/80 p-0.5">
            {([7, 14, 30] as const).map((days) => (
              <button
                key={days}
                type="button"
                data-testid={`daily-money-period-${days}d`}
                onClick={() => setPeriodDays(days)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  periodDays === days
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {days}d
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Exportar CSV
          </button>

          <button
            type="button"
            data-testid="daily-money-new-action-btn"
            onClick={() => {
              setEditingAction(null);
              setActionModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Nova Ação
          </button>
        </div>
      </header>

      {/* Top 5 Executive KPI Strip */}
      <section aria-label="Métricas do dia" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {/* KPI 1: Earned Today */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Ganho do Dia</span>
            <span className="font-mono tabular-nums">{daySummary.goalProgressPct}%</span>
          </div>
          <div
            data-testid="kpi-day-earned"
            className="mt-1 font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white"
          >
            {formatBrl(daySummary.grossEarned)}
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden relative">
            <div
              className="absolute inset-y-0 left-0 bg-emerald-200 dark:bg-emerald-950/70"
              style={{ width: `${plannedProgressClamped}%` }}
            />
            <div
              className="absolute inset-y-0 left-0 bg-emerald-600 transition-all duration-200"
              style={{ width: `${goalProgressClamped}%` }}
            />
          </div>
          <div className="mt-1.5 text-xs font-mono tabular-nums">
            {daySummary.gapToGoal === 0 ? (
              <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                Meta {formatBrl(daySummary.dailyGoal)} batida (+{formatBrl(daySummary.surplusOverGoal)})
              </span>
            ) : (
              <span className="text-amber-700 dark:text-amber-400 font-medium">
                Faltam {formatBrl(daySummary.gapToGoal)} para {formatBrl(daySummary.dailyGoal)}
              </span>
            )}
          </div>
        </div>

        {/* KPI 2: Plan Potential */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Potencial do Plano Hoje</div>
          <div
            data-testid="kpi-day-planned"
            className="mt-1 font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white"
          >
            {formatBrl(daySummary.plannedTotal)}
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            +{formatBrl(daySummary.projectedFromPending)} em ações pendentes
          </div>
          <div className="mt-1 text-xs">
            {daySummary.planCoversGoal ? (
              <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                Plano cobre a meta do dia
              </span>
            ) : (
              <span className="text-red-700 dark:text-red-400 font-medium">
                Adicione +{formatBrl(daySummary.dailyGoal - daySummary.plannedTotal)} em ações
              </span>
            )}
          </div>
        </div>

        {/* KPI 3: Net Profit & Hourly Rate */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Lucro Líquido & R$/Hora</div>
          <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-emerald-700 dark:text-emerald-400">
            {formatBrl(daySummary.netProfit)}
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            Margem {daySummary.marginPct}% · Custos {formatBrl(daySummary.totalCosts)}
          </div>
          <div className="mt-1 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300">
            {daySummary.effectiveHourlyRate > 0
              ? `${formatBrl(daySummary.effectiveHourlyRate)}/h efetivo`
              : 'Conclua 1 ação para medir R$/h'}
          </div>
        </div>

        {/* KPI 4: Daily Actions Execution */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Execução do Dia</div>
          <div
            data-testid="kpi-day-actions"
            className="mt-1 font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white"
          >
            {daySummary.actionsDone}/{daySummary.actionsTotal}
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {daySummary.actionCompletionPct}% concluído
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {daySummary.focusedMinutes} min feitos / {daySummary.plannedMinutes} min previstos
          </div>
        </div>

        {/* KPI 5: Period Pace & Streak */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Ritmo ({periodDays}d) & Sequência</div>
          <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white">
            {formatBrl(periodMetrics.avgDailyEarned)}/dia
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            Sequência: {periodMetrics.currentStreakDays}d na meta
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            Projeção mês: {formatBrl(periodMetrics.projectedMonthlyEarned)}
          </div>
        </div>
      </section>

      {/* Workspace Segmented Navigation Tabs */}
      <nav aria-label="Seções do ganho diário" className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80">
          {(
            [
              { id: 'plano', label: 'Plano do Dia', icon: CheckSquare },
              { id: 'graficos', label: 'Gráficos & Métricas', icon: BarChart3 },
              { id: 'lancamentos', label: 'Entradas & Custos', icon: Wallet },
              { id: 'metas', label: 'Metas & Fontes', icon: Settings2 },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              data-testid={`daily-money-tab-${id}`}
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
          Dia ativo: <strong className="text-slate-900 dark:text-slate-100">{formatIsoWithWeekdayPt(selectedDate)}</strong>
        </div>
      </nav>

      {/* TAB 1: PLANO DO DIA */}
      {activeTab === 'plano' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Primary Column (8/12): Actionable Daily Money Checklist */}
          <section className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    O que precisa ser feito para ganhar dinheiro hoje
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Marque cada ação concluída e ajuste o valor real recebido para atualizar os gráficos instantaneamente.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyPreviousDay}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer self-start"
                >
                  <Copy className="w-3.5 h-3.5" /> Copiar rotina anterior
                </button>
              </div>

              {/* Quick Inline Add Bar */}
              <form onSubmit={handleQuickAddAction} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  aria-label="Adicionar ação rápida para ganhar dinheiro hoje"
                  data-testid="quick-add-title"
                  value={quickTitle}
                  onChange={(e) => setQuickTitle(e.target.value)}
                  placeholder="Nova ação de dinheiro hoje (ex.: fechar proposta de serviço)..."
                  className="sm:col-span-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <select
                  aria-label="Fonte de renda da ação rápida"
                  value={quickStream}
                  onChange={(e) => setQuickStream(e.target.value)}
                  className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-2 text-xs text-slate-900 dark:text-white"
                >
                  {streams.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Etapa da ação rápida"
                  value={quickCategory}
                  onChange={(e) => setQuickCategory(e.target.value as DailyMoneyCategory)}
                  className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-2 text-xs text-slate-900 dark:text-white"
                >
                  {DAILY_MONEY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0}
                  step={10}
                  aria-label="Valor estimado em reais"
                  data-testid="quick-add-amount"
                  value={quickAmount}
                  onChange={(e) => setQuickAmount(e.target.value)}
                  className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-xs font-mono tabular-nums text-slate-900 dark:text-white"
                  placeholder="R$"
                />
                <button
                  type="submit"
                  data-testid="quick-add-submit"
                  className="sm:col-span-2 px-3 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Adicionar
                </button>
              </form>

              {/* Filter Bar */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    aria-label="Filtrar ações do dia"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar ação ou fonte..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs text-slate-800 dark:text-slate-100"
                  />
                </div>
                <select
                  aria-label="Filtrar por status"
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as 'Todos' | 'Pendente' | 'Em execução' | 'Concluído')
                  }
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200"
                >
                  <option value="Todos">Todos os status</option>
                  <option value="Pendente">Pendente</option>
                  <option value="Em execução">Em execução</option>
                  <option value="Concluído">Concluído</option>
                </select>
                <select
                  aria-label="Filtrar por etapa"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as 'Todas' | DailyMoneyCategory)}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200"
                >
                  <option value="Todas">Todas as etapas</option>
                  {DAILY_MONEY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Action Rows */}
            {dayActions.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  Nenhuma ação de receita planejada para {formatIsoWithWeekdayPt(selectedDate)}.
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  Defina exatamente quais ações de prospecção, venda, entrega ou cobrança vão colocar dinheiro no caixa hoje.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAction(null);
                      setActionModalOpen(true);
                    }}
                    className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    + Planejar Primeira Ação
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyPreviousDay}
                    className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Copiar rotina do dia anterior
                  </button>
                </div>
              </div>
            ) : (
              <ul data-testid="daily-actions-list" className="divide-y divide-slate-100 dark:divide-slate-800">
                {dayActions.map((action) => {
                  const isDone = action.status === 'Concluído';
                  return (
                    <li
                      key={action.id}
                      data-testid={`daily-action-row-${action.id}`}
                      className={`p-4 transition-colors ${
                        isDone
                          ? 'bg-slate-50/70 dark:bg-slate-900/40'
                          : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/30'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => handleToggleAction(action.id)}
                          aria-label={
                            isDone
                              ? `Desmarcar conclusão de ${action.title}`
                              : `Concluir ação ${action.title}`
                          }
                          className={`mt-0.5 shrink-0 cursor-pointer ${
                            isDone
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-slate-400 hover:text-emerald-600'
                          }`}
                        >
                          {isDone ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5" />}
                        </button>

                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <p
                              className={`text-sm font-medium ${
                                isDone
                                  ? 'line-through text-slate-500 dark:text-slate-400'
                                  : 'text-slate-900 dark:text-white'
                              }`}
                            >
                              {action.title}
                            </p>
                            <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums text-xs">
                              <span className="text-slate-500 dark:text-slate-400">
                                Prev. {formatBrl(action.expectedAmount)}
                              </span>
                              <label className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200">
                                <span className="text-[11px] text-slate-400">Ganho R$</span>
                                <input
                                  type="number"
                                  min={0}
                                  step={10}
                                  aria-label={`Valor recebido em ${action.title}`}
                                  value={action.earnedAmount}
                                  onChange={(e) => handleInlineEarnedChange(action.id, e.target.value)}
                                  className={`w-20 rounded border px-1.5 py-0.5 text-right text-xs font-mono tabular-nums ${
                                    action.earnedAmount > 0
                                      ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 font-semibold'
                                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300'
                                  }`}
                                />
                              </label>
                            </div>
                          </div>

                          {/* Clean Unboxed Metadata Line */}
                          <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {action.startTime && (
                                <>
                                  <span className="font-mono tabular-nums">{action.startTime}</span>
                                  <span aria-hidden="true">·</span>
                                </>
                              )}
                              <span>{action.stream}</span>
                              <span aria-hidden="true">·</span>
                              <span>{action.category}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">{action.estimatedMinutes} min</span>
                              <span aria-hidden="true">·</span>
                              <span
                                className={
                                  action.priority === 'Alta'
                                    ? 'text-amber-700 dark:text-amber-400 font-medium'
                                    : ''
                                }
                              >
                                Prioridade {action.priority}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <select
                                aria-label={`Status de ${action.title}`}
                                value={action.status}
                                onChange={(e) =>
                                  handleInlineStatusChange(
                                    action.id,
                                    e.target.value as DailyMoneyAction['status'],
                                  )
                                }
                                className="rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-0.5 text-[11px] text-slate-700 dark:text-slate-200"
                              >
                                <option value="Pendente">Pendente</option>
                                <option value="Em execução">Em execução</option>
                                <option value="Concluído">Concluído</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingAction(action);
                                  setActionModalOpen(true);
                                }}
                                aria-label={`Editar ação ${action.title}`}
                                className="p-1.5 rounded text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteAction(action.id)}
                                aria-label={`Excluir ação ${action.title}`}
                                className="p-1.5 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {action.notes && (
                            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                              {action.notes}
                            </p>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Secondary Column (4/12): Live 7-day Chart + Day Cash Entries */}
          <aside className="lg:col-span-4 space-y-5">
            {/* 7-day Mini Trend */}
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <div className="flex items-baseline justify-between gap-2 mb-2">
                <div>
                  <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    Últimos 7 Dias vs. Meta
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Linha tracejada: {formatBrl(daySummary.dailyGoal)}/dia
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('graficos')}
                  className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Ver todos os gráficos
                </button>
              </div>
              <CompactDailyTrendChart
                series={periodMetrics.dailySeries}
                dailyGoal={daySummary.dailyGoal}
                selectedDate={selectedDate}
              />
              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Média ({periodDays}d)</div>
                  <div className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                    {formatBrl(periodMetrics.avgDailyEarned)}/dia
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Dias na meta</div>
                  <div className="font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                    {periodMetrics.daysHitGoal}/{periodDays} ({periodMetrics.consistencyPct}%)
                  </div>
                </div>
              </div>
            </section>

            {/* Extra Receipts & Costs for the Selected Day */}
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div>
                  <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    Entradas Extras & Custos do Dia
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Vendas automáticas, PIX avulsos ou custos diretos
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="daily-money-add-entry-btn"
                  onClick={() => setEntryModalOpen(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Registrar
                </button>
              </div>

              {dayEntries.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                  Nenhuma entrada extra ou custo registrado nesta data.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {dayEntries.map((entry) => (
                    <li key={entry.id} className="py-2.5 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-800 dark:text-slate-100 truncate">
                          {entry.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {entry.stream} · {entry.paymentMethod}
                          {entry.time ? ` · ${entry.time}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right font-mono tabular-nums text-xs">
                          {entry.amount > 0 && (
                            <div className="font-semibold text-emerald-700 dark:text-emerald-400">
                              +{formatBrl(entry.amount)}
                            </div>
                          )}
                          {entry.cost > 0 && (
                            <div className="text-[11px] text-red-600 dark:text-red-400">
                              -{formatBrl(entry.cost)}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteEntry(entry.id)}
                          aria-label={`Excluir lançamento ${entry.title}`}
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="text-slate-500 dark:text-slate-400">Saldo líquido do dia</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {formatBrl(daySummary.netProfit)}
                </span>
              </div>
            </section>
          </aside>
        </div>
      )}

      {/* TAB 2: GRÁFICOS & MÉTRICAS */}
      {activeTab === 'graficos' && (
        <DailyMoneyAnalyticsView
          metrics={periodMetrics}
          dailyGoal={dailyMoney.config.dailyGoal}
          monthlyGoal={dailyMoney.config.monthlyGoal}
          onSelectDate={(date) => {
            setSelectedDate(date);
            setActiveTab('plano');
          }}
        />
      )}

      {/* TAB 3: ENTRADAS & CUSTOS */}
      {activeTab === 'lancamentos' && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Livro de Entradas Extras e Custos Diretos ({periodDays} dias)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Receitas avulsas fora do checklist + custos diretos de tráfego, insumos e taxas.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEntryModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Novo Lançamento
            </button>
          </div>

          {periodEntries.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              Nenhum lançamento extra registrado nos últimos {periodDays} dias.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <th className="py-2 pr-3 font-medium">Data</th>
                    <th className="py-2 px-3 font-medium">Descrição</th>
                    <th className="py-2 px-3 font-medium">Fonte</th>
                    <th className="py-2 px-3 font-medium">Meio</th>
                    <th className="py-2 px-3 font-medium text-right">Entrada</th>
                    <th className="py-2 px-3 font-medium text-right">Custo</th>
                    <th className="py-2 px-3 font-medium text-right">Líquido</th>
                    <th className="py-2 pl-3 font-medium text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {periodEntries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 pr-3 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {formatIsoWithWeekdayPt(entry.date)}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-white">
                        {entry.title}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">{entry.stream}</td>
                      <td className="py-2.5 px-3 text-slate-500">{entry.paymentMethod}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                        {formatBrl(entry.amount)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-red-600 dark:text-red-400">
                        {formatBrl(entry.cost)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                        {formatBrl(entry.amount - entry.cost)}
                      </td>
                      <td className="py-2.5 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteEntry(entry.id)}
                          aria-label={`Excluir lançamento ${entry.title}`}
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 4: METAS & FONTES */}
      {activeTab === 'metas' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Metas Financeiras Diárias e Mensais
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Calibre quanto você precisa faturar por dia e por mês. Todos os gráficos recalculam automaticamente.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="dm-cfg-daily-goal" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Meta Diária (R$)
                </label>
                <input
                  id="dm-cfg-daily-goal"
                  data-testid="daily-goal-input"
                  type="number"
                  min={10}
                  step={50}
                  value={dailyMoney.config.dailyGoal}
                  onChange={(e) => {
                    const val = Math.max(10, Number(e.target.value) || 0);
                    commitDailyMoney((prev) => ({
                      ...prev,
                      config: {
                        ...prev.config,
                        dailyGoal: val,
                        monthlyGoal: val * prev.config.workDaysPerMonth,
                      },
                    }));
                  }}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label htmlFor="dm-cfg-workdays" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Dias Produtivos/Mês
                </label>
                <input
                  id="dm-cfg-workdays"
                  type="number"
                  min={1}
                  max={31}
                  value={dailyMoney.config.workDaysPerMonth}
                  onChange={(e) => {
                    const days = Math.min(31, Math.max(1, Number(e.target.value) || 1));
                    commitDailyMoney((prev) => ({
                      ...prev,
                      config: {
                        ...prev.config,
                        workDaysPerMonth: days,
                        monthlyGoal: prev.config.dailyGoal * days,
                      },
                    }));
                  }}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label htmlFor="dm-cfg-monthly-goal" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Meta Mensal (R$)
                </label>
                <input
                  id="dm-cfg-monthly-goal"
                  type="number"
                  min={100}
                  step={500}
                  value={dailyMoney.config.monthlyGoal}
                  onChange={(e) => {
                    const mVal = Math.max(100, Number(e.target.value) || 0);
                    commitDailyMoney((prev) => ({
                      ...prev,
                      config: {
                        ...prev.config,
                        monthlyGoal: mVal,
                        dailyGoal: Math.max(10, Math.round(mVal / Math.max(1, prev.config.workDaysPerMonth))),
                      },
                    }));
                  }}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 gap-3 text-xs">
              <div>
                <div className="text-slate-500 dark:text-slate-400">Alvo / hora (6h foco)</div>
                <div className="mt-0.5 font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-white">
                  {formatBrl(dailyMoney.config.dailyGoal / 6, true)}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Alvo / semana (6d)</div>
                <div className="mt-0.5 font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-white">
                  {formatBrl(dailyMoney.config.dailyGoal * 6)}
                </div>
              </div>
              <div>
                <div className="text-slate-500 dark:text-slate-400">Alvo anual</div>
                <div className="mt-0.5 font-mono tabular-nums text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                  {formatBrl(dailyMoney.config.monthlyGoal * 12)}
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Fontes de Renda Ativas
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Cadastre os canais que geram dinheiro para você acompanhar o desempenho por fonte.
              </p>
            </div>

            <form onSubmit={handleAddStream} className="flex items-center gap-2">
              <input
                type="text"
                aria-label="Nome da nova fonte de renda"
                value={newStreamName}
                onChange={(e) => setNewStreamName(e.target.value)}
                placeholder="Ex.: Consultoria, E-commerce, Mentorias..."
                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Adicionar Fonte
              </button>
            </form>

            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {streams.map((s) => (
                <li key={s} className="py-2 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-800 dark:text-slate-100">{s}</span>
                  {streams.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveStream(s)}
                      aria-label={`Remover fonte ${s}`}
                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {/* Modals */}
      <DailyActionModal
        open={actionModalOpen}
        dateIso={selectedDate}
        streams={streams}
        editingAction={editingAction}
        onClose={() => {
          setActionModalOpen(false);
          setEditingAction(null);
        }}
        onSave={handleSaveAction}
      />

      <DailyEntryModal
        open={entryModalOpen}
        dateIso={selectedDate}
        streams={streams}
        onClose={() => setEntryModalOpen(false)}
        onSave={handleSaveEntry}
      />
    </div>
  );
};
