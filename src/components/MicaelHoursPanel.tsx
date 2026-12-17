import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  Building2,
  Calendar,
  CalendarDays,
  CalendarRange,
  Check,
  Clock,
  Edit3,
  FileSpreadsheet,
  FileText,
  Filter,
  Layers,
  Package,
  Plus,
  RotateCcw,
  Tag,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import {
  aggregateMicaelWorkedHours,
  buildMicaelHoursReportCsv,
  buildMicaelHoursReportFilename,
  getTodayIsoLocal,
} from '../utils/mnLogic';
import { downloadMicaelHoursPdf } from '../utils/micaelReportPdf';
import type { MicaelTimeLog } from '../types/platform';

type TimeGranularity = 'day' | 'week' | 'month' | 'year' | 'summary';

const TAG_PALETTE = [
  '#06B6D4',
  '#6366F1',
  '#F59E0B',
  '#10B981',
  '#EC4899',
  '#8B5CF6',
  '#EF4444',
  '#14B8A6',
];

const ORG_PALETTE = [
  '#2563EB',
  '#DB2777',
  '#EF4444',
  '#8B5CF6',
  '#8B4513',
  '#10B981',
  '#F59E0B',
  '#0891B2',
];

function getProductColor(name: string, index: number): string {
  const n = name.toLowerCase();
  if (n.includes('carro')) return '#DB2777';
  if (n.includes('moto')) return '#8B4513';
  if (n.includes('aeronave') || n.includes('rc')) return '#2563EB';
  if (n.includes('foguete')) return '#EF4444';
  if (n.includes('satélite') || n.includes('satelite')) return '#8B5CF6';
  if (n.includes('anima') || n.includes('archviz')) return '#F59E0B';
  if (n.includes('organiza')) return '#06B6D4';
  return TAG_PALETTE[index % TAG_PALETTE.length];
}

function formatHours(h: number): string {
  if (!Number.isFinite(h)) return '0h';
  return `${Number.isInteger(h) ? h : h.toFixed(1).replace('.', ',')}h`;
}

export const MicaelHoursPanel: React.FC = () => {
  const { activeWorkspace, updateWorkspace } = usePlatform();

  const [granularity, setGranularity] = useState<TimeGranularity>('day');
  const [includeSchedule, setIncludeSchedule] = useState(false);
  const [filterTag, setFilterTag] = useState('ALL');
  const [filterOrg, setFilterOrg] = useState('ALL');
  const [filterProduct, setFilterProduct] = useState('ALL');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formDate, setFormDate] = useState(getTodayIsoLocal());
  const [formHours, setFormHours] = useState('2.5');
  const [formTag, setFormTag] = useState('Engenharia');
  const [formOrg, setFormOrg] = useState('Equipe Aeronave RC');
  const [formProduct, setFormProduct] = useState('Aeronave RC');
  const [formNotes, setFormNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);

  const timeLogs = useMemo(() => activeWorkspace.micaelTimeLogs || [], [activeWorkspace.micaelTimeLogs]);

  const analytics = useMemo(
    () =>
      aggregateMicaelWorkedHours({
        timeLogs,
        tasks: activeWorkspace.tasks,
        subtasks: activeWorkspace.subtasks,
        includeSchedule,
        filterTag,
        filterOrg,
        filterProduct,
      }),
    [
      timeLogs,
      activeWorkspace.tasks,
      activeWorkspace.subtasks,
      includeSchedule,
      filterTag,
      filterOrg,
      filterProduct,
    ],
  );

  // Suggestions for datalists
  const suggestedOrgs = useMemo(() => {
    const set = new Set<string>([
      ...analytics.availableOrganizations,
      ...activeWorkspace.organizations.map((o) => o.name),
      'Empresa MN',
      'Estúdio Criativo MN',
      'MN Acadêmico',
    ]);
    return Array.from(set).filter(Boolean).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [analytics.availableOrganizations, activeWorkspace.organizations]);

  const suggestedProducts = useMemo(() => {
    const set = new Set<string>([
      ...analytics.availableProducts,
      ...activeWorkspace.vehicles.map((v) => v.name),
      ...activeWorkspace.productsServices.map((p) => p.name),
      'MN Organiza',
      'Animação 3D',
      'ArchViz 4K',
    ]);
    return Array.from(set).filter(Boolean).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [analytics.availableProducts, activeWorkspace.vehicles, activeWorkspace.productsServices]);

  const suggestedTags = useMemo(() => {
    const set = new Set<string>([
      ...analytics.availableTags,
      'Engenharia',
      'CAD 3D',
      'Simulação',
      'Eletrônica',
      'Desenvolvimento',
      'Animação 3D',
      'Gestão',
      'Estudos',
      'Reunião',
    ]);
    return Array.from(set).filter(Boolean).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [analytics.availableTags]);

  const hasActiveFilter = filterTag !== 'ALL' || filterOrg !== 'ALL' || filterProduct !== 'ALL';

  const summarySeries = useMemo(
    () => [
      { key: 'day', label: 'Hoje (Dia)', hours: analytics.totals.todayHours, color: '#06B6D4' },
      { key: 'week', label: 'Semana', hours: analytics.totals.weekHours, color: '#6366F1' },
      { key: 'month', label: 'Mês', hours: analytics.totals.monthHours, color: '#8B5CF6' },
      { key: 'year', label: 'Ano', hours: analytics.totals.yearHours, color: '#F59E0B' },
      { key: 'total', label: 'Total Geral', hours: analytics.totals.allTimeHours, color: '#10B981' },
    ],
    [analytics.totals],
  );

  const activeTimeSeries = useMemo(() => {
    if (granularity === 'day') return analytics.byDay;
    if (granularity === 'week') return analytics.byWeek;
    if (granularity === 'month') return analytics.byMonth;
    if (granularity === 'year') return analytics.byYear;
    return summarySeries;
  }, [granularity, analytics, summarySeries]);

  const sortedLogs = useMemo(() => {
    return [...timeLogs]
      .filter((l) => {
        if (filterTag !== 'ALL' && l.tag !== filterTag) return false;
        if (filterOrg !== 'ALL' && l.organization !== filterOrg) return false;
        if (filterProduct !== 'ALL' && l.product !== filterProduct) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [timeLogs, filterTag, filterOrg, filterProduct]);

  const openNewForm = () => {
    setEditingId(null);
    setFormDate(getTodayIsoLocal());
    setFormHours('2.5');
    setFormTag(filterTag !== 'ALL' ? filterTag : 'Engenharia');
    setFormOrg(filterOrg !== 'ALL' ? filterOrg : suggestedOrgs[0] || 'Empresa MN');
    setFormProduct(filterProduct !== 'ALL' ? filterProduct : suggestedProducts[0] || 'Aeronave RC');
    setFormNotes('');
    setFormError('');
    setShowForm(true);
  };

  const openEditForm = (log: MicaelTimeLog) => {
    setEditingId(log.id);
    setFormDate(log.date);
    setFormHours(String(log.hours));
    setFormTag(log.tag);
    setFormOrg(log.organization);
    setFormProduct(log.product);
    setFormNotes(log.notes || '');
    setFormError('');
    setShowForm(true);
  };

  const handleSaveLog = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedHours = Number(String(formHours).replace(',', '.'));
    if (!formDate) {
      setFormError('Informe a data do registro.');
      return;
    }
    if (!Number.isFinite(parsedHours) || parsedHours <= 0 || parsedHours > 24) {
      setFormError('Informe um total de horas válido entre 0,1 e 24.');
      return;
    }
    if (!formTag.trim() || !formOrg.trim() || !formProduct.trim()) {
      setFormError('Preencha etiqueta, organização e produto.');
      return;
    }

    const entry: MicaelTimeLog = {
      id: editingId || `mlog-${Date.now()}`,
      date: formDate,
      hours: Math.round(parsedHours * 100) / 100,
      tag: formTag.trim(),
      organization: formOrg.trim(),
      product: formProduct.trim(),
      notes: formNotes.trim(),
    };

    updateWorkspace(
      (ws) => {
        const list = ws.micaelTimeLogs || [];
        const nextList = editingId
          ? list.map((item) => (item.id === editingId ? entry : item))
          : [entry, ...list];
        return { ...ws, micaelTimeLogs: nextList };
      },
      editingId ? 'Registro de horas de Micael atualizado.' : `${formatHours(entry.hours)} registradas para Micael.`,
    );

    setShowForm(false);
    setEditingId(null);
    setFormError('');
  };

  const handleDeleteLog = (log: MicaelTimeLog) => {
    updateWorkspace(
      (ws) => ({
        ...ws,
        micaelTimeLogs: (ws.micaelTimeLogs || []).filter((item) => item.id !== log.id),
      }),
      `Registro de ${formatHours(log.hours)} (${log.product}) excluído.`,
    );
  };

  const activeFiltersLabel = useMemo(() => {
    const parts: string[] = [];
    if (filterTag !== 'ALL') parts.push(`Etiqueta: ${filterTag}`);
    if (filterOrg !== 'ALL') parts.push(`Organização: ${filterOrg}`);
    if (filterProduct !== 'ALL') parts.push(`Produto: ${filterProduct}`);
    return parts.length > 0 ? parts.join(' · ') : 'Sem filtros (todos os dados)';
  }, [filterTag, filterOrg, filterProduct]);

  const showTemporaryExportFeedback = (message: string) => {
    setExportFeedback(message);
    window.setTimeout(() => {
      setExportFeedback((prev) => (prev === message ? null : prev));
    }, 5000);
  };

  const handleExportCsv = () => {
    const filename = buildMicaelHoursReportFilename('csv');
    const csv = buildMicaelHoursReportCsv({
      analytics,
      logs: sortedLogs,
      workspaceName: activeWorkspace.name,
      filtersLabel: activeFiltersLabel,
      includeSchedule,
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showTemporaryExportFeedback(`Relatório CSV consolidado exportado: ${filename}`);
  };

  const handleExportPdf = () => {
    const { filename, pageCount } = downloadMicaelHoursPdf({
      analytics,
      logs: sortedLogs,
      workspaceName: activeWorkspace.name,
      filtersLabel: activeFiltersLabel,
      includeSchedule,
    });
    showTemporaryExportFeedback(
      `Relatório PDF consolidado exportado (${pageCount} ${pageCount === 1 ? 'página' : 'páginas'}): ${filename}`,
    );
  };

  return (
    <div className="space-y-6" data-testid="micael-hours-panel">
      {/* KPI Strip: Dia, Semana, Mês, Ano e Total */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3.5">
        <div className="rounded-xl border border-cyan-200/80 dark:border-cyan-900/60 bg-white dark:bg-slate-900 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-cyan-600 dark:text-cyan-400">
              Hoje (Dia)
            </span>
            <Clock className="w-4 h-4 text-cyan-500" />
          </div>
          <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-2" data-testid="kpi-today-hours">
            {formatHours(analytics.totals.todayHours)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Média/dia ativo: <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">{formatHours(analytics.totals.avgDailyHours)}</span>
          </div>
        </div>

        <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-900/60 bg-white dark:bg-slate-900 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-indigo-600 dark:text-indigo-400">
              Esta Semana
            </span>
            <CalendarDays className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-2" data-testid="kpi-week-hours">
            {formatHours(analytics.totals.weekHours)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Semana atual (Seg–Dom)
          </div>
        </div>

        <div className="rounded-xl border border-violet-200/80 dark:border-violet-900/60 bg-white dark:bg-slate-900 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-violet-600 dark:text-violet-400">
              Este Mês
            </span>
            <Calendar className="w-4 h-4 text-violet-500" />
          </div>
          <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-2" data-testid="kpi-month-hours">
            {formatHours(analytics.totals.monthHours)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Acumulado no mês corrente
          </div>
        </div>

        <div className="rounded-xl border border-amber-200/80 dark:border-amber-900/60 bg-white dark:bg-slate-900 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-amber-600 dark:text-amber-400">
              Este Ano
            </span>
            <CalendarRange className="w-4 h-4 text-amber-500" />
          </div>
          <div className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-2" data-testid="kpi-year-hours">
            {formatHours(analytics.totals.yearHours)}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Ano calendário atual
          </div>
        </div>

        <div className="col-span-2 md:col-span-1 rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/25 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-emerald-700 dark:text-emerald-400">
              Total Geral
            </span>
            <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="font-mono text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300 mt-2" data-testid="kpi-total-hours">
            {formatHours(analytics.totals.allTimeHours)}
          </div>
          <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
            {analytics.totals.entriesCount} registros · {analytics.totals.activeDays} dias ativos
          </div>
        </div>
      </div>

      {/* Filter & Actions Bar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
              <Filter className="w-3.5 h-3.5 text-cyan-500" /> Filtros:
            </span>

            <select
              aria-label="Filtrar por etiqueta"
              value={filterTag}
              onChange={(e) => setFilterTag(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100"
            >
              <option value="ALL">Todas as etiquetas</option>
              {analytics.availableTags.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por organização"
              value={filterOrg}
              onChange={(e) => setFilterOrg(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100"
            >
              <option value="ALL">Todas as organizações</option>
              {analytics.availableOrganizations.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por produto"
              value={filterProduct}
              onChange={(e) => setFilterProduct(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100"
            >
              <option value="ALL">Todos os produtos</option>
              {analytics.availableProducts.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={() => {
                  setFilterTag('ALL');
                  setFilterOrg('ALL');
                  setFilterProduct('ALL');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-700"
              >
                <RotateCcw className="w-3 h-3" /> Limpar
              </button>
            )}
          </div>

          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={includeSchedule}
              onChange={(e) => setIncludeSchedule(e.target.checked)}
              className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
            />
            Somar tarefas do Cronograma
          </label>
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Relatório consolidado ({analytics.totals.entriesCount} registros · {formatHours(analytics.totals.allTimeHours)} no recorte atual)
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              data-testid="btn-export-micael-csv"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Exportar CSV
            </button>

            <button
              type="button"
              onClick={handleExportPdf}
              data-testid="btn-export-micael-pdf"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-indigo-50/70 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-200 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" /> Exportar PDF
            </button>

            <button
              type="button"
              onClick={openNewForm}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-semibold shadow-xs transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" /> Registrar Horas
            </button>
          </div>
        </div>
      </div>

      {exportFeedback && (
        <div
          role="status"
          data-testid="micael-export-feedback"
          className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/30 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-emerald-800 dark:text-emerald-200"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            {exportFeedback}
          </span>
          <button
            type="button"
            onClick={() => setExportFeedback(null)}
            aria-label="Fechar aviso de exportação"
            className="p-0.5 text-emerald-700 dark:text-emerald-300 hover:text-emerald-950 dark:hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Inline Add / Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSaveLog}
          className="rounded-xl border border-cyan-300 dark:border-cyan-800 bg-cyan-50/40 dark:bg-cyan-950/20 p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">
              {editingId ? 'Editar Registro de Horas de Micael' : 'Registrar Novo Bloco de Horas Trabalhadas'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              aria-label="Fechar formulário de horas"
              className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-semibold text-slate-600 dark:text-slate-300">Data</span>
              <input
                type="date"
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
                required
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-slate-600 dark:text-slate-300">Horas (ex: 2.5)</span>
              <input
                type="number"
                step="0.25"
                min="0.1"
                max="24"
                value={formHours}
                onChange={(e) => setFormHours(e.target.value)}
                required
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-slate-600 dark:text-slate-300">Etiqueta</span>
              <input
                type="text"
                list="micael-tag-suggestions"
                value={formTag}
                onChange={(e) => setFormTag(e.target.value)}
                placeholder="Ex: CAD 3D"
                required
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <datalist id="micael-tag-suggestions">
                {suggestedTags.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-slate-600 dark:text-slate-300">Organização</span>
              <input
                type="text"
                list="micael-org-suggestions"
                value={formOrg}
                onChange={(e) => setFormOrg(e.target.value)}
                placeholder="Ex: Equipe Carro"
                required
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <datalist id="micael-org-suggestions">
                {suggestedOrgs.map((o) => (
                  <option key={o} value={o} />
                ))}
              </datalist>
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-slate-600 dark:text-slate-300">Produto</span>
              <input
                type="text"
                list="micael-prod-suggestions"
                value={formProduct}
                onChange={(e) => setFormProduct(e.target.value)}
                placeholder="Ex: Carro"
                required
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <datalist id="micael-prod-suggestions">
                {suggestedProducts.map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
            </label>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <input
              type="text"
              value={formNotes}
              onChange={(e) => setFormNotes(e.target.value)}
              placeholder="Descrição breve da entrega ou atividade realizada (opcional)"
              aria-label="Observação da atividade"
              className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-semibold"
              >
                <Check className="w-3.5 h-3.5" /> {editingId ? 'Salvar Alterações' : 'Salvar Registro'}
              </button>
            </div>
          </div>

          {formError && <p className="text-xs font-semibold text-red-600 dark:text-red-400">{formError}</p>}
        </form>
      )}

      {/* Main Temporal Chart Card: Dia / Semana / Mês / Ano / Resumo Total */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
                Horas Trabalhadas por Período — Micael
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Alterne entre visão diária, semanal, mensal, anual e comparativo acumulado total
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800" role="tablist" aria-label="Granularidade de horas">
            {(
              [
                ['day', 'Por Dia'],
                ['week', 'Por Semana'],
                ['month', 'Por Mês'],
                ['year', 'Por Ano'],
                ['summary', 'Comparativo Total'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={granularity === k}
                onClick={() => setGranularity(k)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  granularity === k
                    ? 'bg-white dark:bg-slate-950 text-cyan-700 dark:text-cyan-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="h-[270px] w-full" data-testid="micael-temporal-chart">
          {activeTimeSeries.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-500">
              Nenhuma hora encontrada para os filtros selecionados.
            </div>
          ) : granularity === 'day' || granularity === 'week' ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activeTimeSeries} margin={{ top: 12, right: 16, left: 0, bottom: 8 }}>
                <defs>
                  <linearGradient id="micaelHoursFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={granularity === 'day' ? '#06B6D4' : '#6366F1'} stopOpacity={0.35} />
                    <stop offset="95%" stopColor={granularity === 'day' ? '#06B6D4' : '#6366F1'} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} height={32} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} unit="h" width={42} />
                <Tooltip
                  formatter={(value) => [`${formatHours(Number(value ?? 0))}`, 'Horas trabalhadas']}
                  contentStyle={{
                    borderRadius: '0.75rem',
                    border: '1px solid #334155',
                    backgroundColor: '#0F172A',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                  itemStyle={{ color: '#F8FAFC' }}
                  labelStyle={{ color: '#94A3B8', fontWeight: 600 }}
                />
                <Area
                  type="monotone"
                  dataKey="hours"
                  stroke={granularity === 'day' ? '#06B6D4' : '#6366F1'}
                  strokeWidth={2.5}
                  fill="url(#micaelHoursFill)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activeTimeSeries} margin={{ top: 12, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} height={32} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} unit="h" width={46} />
                <Tooltip
                  formatter={(value) => [`${formatHours(Number(value ?? 0))}`, 'Horas trabalhadas']}
                  contentStyle={{
                    borderRadius: '0.75rem',
                    border: '1px solid #334155',
                    backgroundColor: '#0F172A',
                    color: '#F8FAFC',
                    fontSize: '12px',
                  }}
                  itemStyle={{ color: '#F8FAFC' }}
                  labelStyle={{ color: '#94A3B8', fontWeight: 600 }}
                />
                <Bar dataKey="hours" radius={[6, 6, 0, 0]} maxBarSize={52} isAnimationActive={false}>
                  {activeTimeSeries.map((entry, idx) => (
                    <Cell
                      key={entry.key}
                      fill={
                        'color' in entry && typeof entry.color === 'string'
                          ? entry.color
                          : granularity === 'month'
                            ? '#8B5CF6'
                            : TAG_PALETTE[idx % TAG_PALETTE.length]
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* 3 Breakdown Charts: Por Etiqueta, Por Organização, Por Produto */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 1. Horas por Etiqueta */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-cyan-500/15 text-cyan-600 dark:text-cyan-400">
                <Tag className="w-4 h-4" />
              </span>
              <div>
                <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                  Horas por Etiqueta
                </h3>
                <p className="text-[11px] text-slate-500">{analytics.byTag.length} etiquetas ativas</p>
              </div>
            </div>
            <span className="font-mono text-xs font-bold text-slate-600 dark:text-slate-300">
              {formatHours(analytics.totals.allTimeHours)}
            </span>
          </div>

          <div className="h-[220px] w-full" data-testid="chart-by-tag">
            {analytics.byTag.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">Sem registros</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.byTag.slice(0, 7)} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.18} horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 10, fill: '#64748B' }} unit="h" />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} width={96} />
                  <Tooltip
                    formatter={(v) => [`${formatHours(Number(v ?? 0))}`, 'Horas']}
                    contentStyle={{ borderRadius: '0.6rem', border: '1px solid #334155', backgroundColor: '#0F172A', color: '#F8FAFC', fontSize: '12px' }}
                    itemStyle={{ color: '#F8FAFC' }}
                    labelStyle={{ color: '#94A3B8', fontWeight: 600 }}
                  />
                  <Bar dataKey="hours" radius={[0, 6, 6, 0]} maxBarSize={20} isAnimationActive={false}>
                    {analytics.byTag.slice(0, 7).map((item, idx) => (
                      <Cell key={item.name} fill={TAG_PALETTE[idx % TAG_PALETTE.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            {analytics.byTag.slice(0, 5).map((item, idx) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: TAG_PALETTE[idx % TAG_PALETTE.length] }} />
                  <span className="text-slate-700 dark:text-slate-200 truncate">{item.name}</span>
                </div>
                <span className="font-mono text-[11px] font-semibold tabular-nums text-slate-900 dark:text-white shrink-0">
                  {formatHours(item.hours)} <span className="text-slate-400">({item.pct}%)</span>
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 2. Horas por Organização */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                <Building2 className="w-4 h-4" />
              </span>
              <div>
                <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                  Horas por Organização
                </h3>
                <p className="text-[11px] text-slate-500">{analytics.byOrganization.length} organizações</p>
              </div>
            </div>
            <span className="font-mono text-xs font-bold text-slate-600 dark:text-slate-300">
              {formatHours(analytics.totals.allTimeHours)}
            </span>
          </div>

          <div className="h-[220px] w-full" data-testid="chart-by-organization">
            {analytics.byOrganization.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">Sem registros</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.byOrganization}
                    dataKey="hours"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={84}
                    paddingAngle={2}
                    isAnimationActive={false}
                  >
                    {analytics.byOrganization.map((item, idx) => (
                      <Cell key={item.name} fill={ORG_PALETTE[idx % ORG_PALETTE.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v) => [`${formatHours(Number(v ?? 0))}`, 'Horas']}
                    contentStyle={{ borderRadius: '0.6rem', border: '1px solid #334155', backgroundColor: '#0F172A', color: '#F8FAFC', fontSize: '12px' }}
                    itemStyle={{ color: '#F8FAFC' }}
                    labelStyle={{ color: '#94A3B8', fontWeight: 600 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            {analytics.byOrganization.slice(0, 5).map((item, idx) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: ORG_PALETTE[idx % ORG_PALETTE.length] }} />
                  <span className="text-slate-700 dark:text-slate-200 truncate">{item.name}</span>
                </div>
                <span className="font-mono text-[11px] font-semibold tabular-nums text-slate-900 dark:text-white shrink-0">
                  {formatHours(item.hours)} <span className="text-slate-400">({item.pct}%)</span>
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Horas por Produto */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-pink-500/15 text-pink-600 dark:text-pink-400">
                <Package className="w-4 h-4" />
              </span>
              <div>
                <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                  Horas por Produto
                </h3>
                <p className="text-[11px] text-slate-500">{analytics.byProduct.length} produtos / projetos</p>
              </div>
            </div>
            <span className="font-mono text-xs font-bold text-slate-600 dark:text-slate-300">
              {formatHours(analytics.totals.allTimeHours)}
            </span>
          </div>

          <div className="h-[220px] w-full" data-testid="chart-by-product">
            {analytics.byProduct.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">Sem registros</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.byProduct.slice(0, 7)} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.18} horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 10, fill: '#64748B' }} unit="h" />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} width={96} />
                  <Tooltip
                    formatter={(v) => [`${formatHours(Number(v ?? 0))}`, 'Horas']}
                    contentStyle={{ borderRadius: '0.6rem', border: '1px solid #334155', backgroundColor: '#0F172A', color: '#F8FAFC', fontSize: '12px' }}
                    itemStyle={{ color: '#F8FAFC' }}
                    labelStyle={{ color: '#94A3B8', fontWeight: 600 }}
                  />
                  <Bar dataKey="hours" radius={[0, 6, 6, 0]} maxBarSize={20} isAnimationActive={false}>
                    {analytics.byProduct.slice(0, 7).map((item, idx) => (
                      <Cell key={item.name} fill={getProductColor(item.name, idx)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            {analytics.byProduct.slice(0, 5).map((item, idx) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: getProductColor(item.name, idx) }} />
                  <span className="text-slate-700 dark:text-slate-200 truncate">{item.name}</span>
                </div>
                <span className="font-mono text-[11px] font-semibold tabular-nums text-slate-900 dark:text-white shrink-0">
                  {formatHours(item.hours)} <span className="text-slate-400">({item.pct}%)</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* History Table of Logged Hours */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-slate-500" />
            <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">
              Diário de Horas Trabalhadas de Micael ({sortedLogs.length})
            </h3>
          </div>
          <span className="text-[11px] text-slate-500">
            Clique em editar para ajustar data, horas, etiqueta, organização ou produto
          </span>
        </div>

        <div className="overflow-x-auto max-h-[340px]">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-slate-950/70 text-[11px] uppercase tracking-wider text-slate-500 sticky top-0 z-10">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Data</th>
                <th className="px-4 py-2.5 font-semibold text-right">Horas</th>
                <th className="px-4 py-2.5 font-semibold">Etiqueta</th>
                <th className="px-4 py-2.5 font-semibold">Organização</th>
                <th className="px-4 py-2.5 font-semibold">Produto</th>
                <th className="px-4 py-2.5 font-semibold">Atividade</th>
                <th className="px-4 py-2.5 font-semibold text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {sortedLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    Nenhum registro de horas para os filtros atuais. Clique em "Registrar Horas" para adicionar.
                  </td>
                </tr>
              ) : (
                sortedLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-2.5 font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {log.date}
                    </td>
                    <td className="px-4 py-2.5 font-mono font-bold text-right text-cyan-700 dark:text-cyan-400 whitespace-nowrap">
                      {formatHours(log.hours)}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium text-[11px]">
                        {log.tag}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-700 dark:text-slate-200 whitespace-nowrap">
                      {log.organization}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: getProductColor(log.product, 0) }}
                        />
                        {log.product}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400 max-w-[260px] truncate">
                      {log.notes || '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditForm(log)}
                          aria-label={`Editar registro ${log.date} ${log.product}`}
                          className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteLog(log)}
                          aria-label={`Excluir registro ${log.date} ${log.product}`}
                          className="p-1 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
