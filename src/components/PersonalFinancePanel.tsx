import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  Check,
  Edit3,
  PiggyBank,
  Plus,
  Search,
  Trash2,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { FolderLinkButton } from './FolderLinkButton';
import type { BudgetTransaction } from '../types/platform';

const CATEGORY_COLORS = ['#10B981', '#6366F1', '#F59E0B', '#EF4444', '#06B6D4', '#8B5CF6', '#EC4899', '#14B8A6'];

const DEFAULT_CATEGORIES = [
  'Moradia',
  'Alimentação',
  'Transporte',
  'Saúde & Treino',
  'Educação & Estudos',
  'Lazer',
  'Investimentos',
  'Salário / Pró-Labore',
  'Freelance / Serviços',
  'Aluguel / Renda Passiva',
  'Operacional',
];

export const PersonalFinancePanel: React.FC = () => {
  const { activeWorkspace, updateWorkspace } = usePlatform();
  const profile = activeWorkspace.personalProfile;

  // Scope: Personal only vs All cost centers
  const [scope, setScope] = useState<'pessoal' | 'todos'>('pessoal');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [statusFilter, setStatusFilter] = useState<'Todos' | BudgetTransaction['status']>('Todos');
  const [search, setSearch] = useState('');

  // Quick Add Form
  const [txType, setTxType] = useState<'expense' | 'income'>('expense');
  const [txCategory, setTxCategory] = useState('Alimentação');
  const [txDesc, setTxDesc] = useState('');
  const [txPlanned, setTxPlanned] = useState<number>(400);
  const [txActual, setTxActual] = useState<number>(400);
  const [txDueDate, setTxDueDate] = useState('2026-12-20');
  const [txRecurrence, setTxRecurrence] = useState<BudgetTransaction['recurrence']>('Mensal');
  const [txPayment, setTxPayment] = useState('PIX');
  const [txStatus, setTxStatus] = useState<BudgetTransaction['status']>('Pago');
  const [txFileUrl, setTxFileUrl] = useState('');

  // Inline Edit
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<BudgetTransaction | null>(null);

  const scopedTransactions = useMemo(() => {
    if (scope === 'todos') return activeWorkspace.transactions;
    return activeWorkspace.transactions.filter((t) => t.costCenter === 'Pessoal');
  }, [activeWorkspace.transactions, scope]);

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedTransactions.filter((t) => {
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      if (statusFilter !== 'Todos' && t.status !== statusFilter) return false;
      if (q) {
        const hay = `${t.description} ${t.category} ${t.costCenter} ${t.paymentMethod}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [scopedTransactions, typeFilter, statusFilter, search]);

  const kpis = useMemo(() => {
    let incomePlanned = 0;
    let incomeActual = 0;
    let expensePlanned = 0;
    let expenseActual = 0;

    for (const t of scopedTransactions) {
      if (t.type === 'income') {
        incomePlanned += t.plannedAmount;
        incomeActual += t.actualAmount || t.plannedAmount;
      } else {
        expensePlanned += t.plannedAmount;
        expenseActual += t.actualAmount || t.plannedAmount;
      }
    }

    const balance = incomeActual - expenseActual;
    const savingsRatePct = incomeActual > 0 ? Math.round((balance / incomeActual) * 100) : 0;
    const budgetVariance = expensePlanned - expenseActual; // positive = under budget (good)
    return {
      incomePlanned,
      incomeActual,
      expensePlanned,
      expenseActual,
      balance,
      savingsRatePct,
      budgetVariance,
    };
  }, [scopedTransactions]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, { category: string; previsto: number; realizado: number }>();
    for (const t of scopedTransactions) {
      if (t.type !== 'expense') continue;
      const cur = map.get(t.category) || { category: t.category, previsto: 0, realizado: 0 };
      cur.previsto += t.plannedAmount;
      cur.realizado += t.actualAmount || t.plannedAmount;
      map.set(t.category, cur);
    }
    return Array.from(map.values())
      .map((item) => {
        const pctUsed = item.previsto > 0 ? Math.round((item.realizado / item.previsto) * 100) : 100;
        return {
          ...item,
          pctUsed,
          overBudget: item.realizado > item.previsto && item.previsto > 0,
        };
      })
      .sort((a, b) => b.realizado - a.realizado);
  }, [scopedTransactions]);

  const expensePieData = useMemo(
    () => categoryBreakdown.filter((c) => c.realizado > 0).map((c) => ({ name: c.category, value: c.realizado })),
    [categoryBreakdown],
  );

  const projection12m = useMemo(() => {
    const monthlySave = (profile.monthlyIncome * profile.investPct) / 100;
    return Array.from({ length: 12 }, (_, i) => ({
      mes: `M${i + 1}`,
      reserva: Math.round(profile.emergencyReserveCurrent + monthlySave * (i + 1)),
    }));
  }, [profile.emergencyReserveCurrent, profile.monthlyIncome, profile.investPct]);

  const emergencyTarget = Math.round(
    ((profile.monthlyIncome * profile.needsPct) / 100) * profile.emergencyReserveMonthsTarget,
  );
  const emergencyProgressPct =
    emergencyTarget > 0 ? Math.min(100, Math.round((profile.emergencyReserveCurrent / emergencyTarget) * 100)) : 0;

  const handleAddTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!txDesc.trim()) return;
    const entry: BudgetTransaction = {
      id: `tx-plan-${Date.now()}`,
      costCenter: 'Pessoal',
      type: txType,
      category: txCategory.trim() || 'Operacional',
      description: txDesc.trim(),
      plannedAmount: Math.max(0, Number(txPlanned) || 0),
      actualAmount: Math.max(0, Number(txActual) || 0),
      dueDate: txDueDate || '2026-12-20',
      recurrence: txRecurrence,
      paymentMethod: txPayment.trim() || 'PIX',
      status: txStatus,
      fileUrl: txFileUrl.trim() || undefined,
    };
    updateWorkspace(
      (ws) => ({ ...ws, transactions: [entry, ...ws.transactions] }),
      `${txType === 'income' ? 'Receita' : 'Custo'} "${entry.description}" registrado.`,
    );
    setTxDesc('');
    setTxFileUrl('');
  };

  const handleSaveEdit = () => {
    if (!draft || !draft.description.trim()) return;
    updateWorkspace(
      (ws) => ({
        ...ws,
        transactions: ws.transactions.map((t) =>
          t.id === draft.id
            ? {
                ...draft,
                description: draft.description.trim(),
                category: draft.category.trim() || 'Operacional',
                fileUrl: draft.fileUrl?.trim() || undefined,
              }
            : t,
        ),
      }),
      `Lançamento "${draft.description.trim()}" atualizado.`,
    );
    setEditingId(null);
    setDraft(null);
  };

  return (
    <div className="space-y-6">
      {/* Header & Scope Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
            <Wallet className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            Gestão de Finanças, Controle do Orçamento, Custos & Receitas
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Acompanhe receitas, custos previstos vs. realizados por categoria, taxa de poupança e regra 50/30/20 integrados ao Orçamento
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 text-xs">
          <button
            type="button"
            onClick={() => setScope('pessoal')}
            className={`px-3 py-1.5 rounded-md font-medium whitespace-nowrap ${
              scope === 'pessoal'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Centro Pessoal
          </button>
          <button
            type="button"
            onClick={() => setScope('todos')}
            className={`px-3 py-1.5 rounded-md font-medium whitespace-nowrap ${
              scope === 'todos'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Todos os Centros ({activeWorkspace.transactions.length})
          </button>
        </div>
      </div>

      {/* 5 Financial KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Receitas</span>
            <ArrowUpCircle className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-mono text-xl font-bold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
            R$ {kpis.incomeActual.toLocaleString('pt-BR')}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
            Previsto: R$ {kpis.incomePlanned.toLocaleString('pt-BR')}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Custos & Despesas</span>
            <ArrowDownCircle className="w-4 h-4 text-red-600" />
          </div>
          <div className="font-mono text-xl font-bold text-red-600 dark:text-red-400 mt-1 tabular-nums">
            R$ {kpis.expenseActual.toLocaleString('pt-BR')}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
            Orçado: R$ {kpis.expensePlanned.toLocaleString('pt-BR')}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Saldo Líquido</span>
            <Wallet className="w-4 h-4 text-indigo-600" />
          </div>
          <div
            className={`font-mono text-xl font-bold mt-1 tabular-nums ${
              kpis.balance >= 0 ? 'text-slate-900 dark:text-white' : 'text-red-600 dark:text-red-400'
            }`}
          >
            {kpis.balance >= 0 ? '+' : ''}R$ {kpis.balance.toLocaleString('pt-BR')}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {kpis.balance >= 0 ? 'Superávit no período' : 'Déficit — revisar custos'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Taxa de Poupança</span>
            <PiggyBank className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-mono text-xl font-bold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
            {kpis.savingsRatePct}%
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Meta 50/30/20: {profile.investPct}%</div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Desvio do Orçamento</span>
            <TrendingUp className="w-4 h-4 text-amber-600" />
          </div>
          <div
            className={`font-mono text-xl font-bold mt-1 tabular-nums ${
              kpis.budgetVariance >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
            }`}
          >
            {kpis.budgetVariance >= 0 ? 'Economia ' : 'Estouro '}R${' '}
            {Math.abs(kpis.budgetVariance).toLocaleString('pt-BR')}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {kpis.budgetVariance >= 0 ? 'Dentro do teto previsto' : 'Acima do orçamento'}
          </div>
        </div>
      </div>

      {/* Budget Control by Category + Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Category Budget Limits & Bar Chart */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div>
            <h3 className="font-display font-semibold text-sm">Controle de Orçamento por Categoria (Previsto vs. Realizado)</h3>
            <p className="text-xs text-slate-500">Monitore o teto de cada categoria de custo com alerta de estouro</p>
          </div>

          {categoryBreakdown.length > 0 ? (
            <>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryBreakdown} margin={{ top: 6, right: 12, left: -12, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                    <XAxis dataKey="category" tick={{ fontSize: 10 }} stroke="#64748b" />
                    <YAxis tick={{ fontSize: 10 }} stroke="#64748b" />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="previsto" name="Previsto (R$)" fill="#94A3B8" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                    <Bar dataKey="realizado" name="Realizado (R$)" fill="#10B981" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                {categoryBreakdown.map((cat) => (
                  <div key={cat.category} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                        {cat.category}
                        {cat.overBudget && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-red-600 dark:text-red-400">
                            <AlertTriangle className="w-3 h-3" /> Estourado
                          </span>
                        )}
                      </span>
                      <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        R$ {cat.realizado.toLocaleString('pt-BR')} / R$ {cat.previsto.toLocaleString('pt-BR')} ({cat.pctUsed}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${cat.overBudget ? 'bg-red-500' : 'bg-emerald-500'}`}
                        style={{ width: `${Math.min(100, cat.pctUsed)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="py-10 text-center text-xs text-slate-400">
              Registre custos abaixo para acompanhar o consumo por categoria.
            </div>
          )}
        </div>

        {/* Cost Distribution Donut + Quick 50/30/20 */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div>
            <h3 className="font-display font-semibold text-sm">Distribuição de Custos</h3>
            <p className="text-xs text-slate-500">Participação de cada categoria nas saídas</p>
          </div>
          <div className="h-56">
            {expensePieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expensePieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="46%"
                    innerRadius={46}
                    outerRadius={76}
                    paddingAngle={3}
                    isAnimationActive={false}
                  >
                    {expensePieData.map((_, i) => (
                      <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Sem custos registrados neste escopo.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add Income / Expense Form + Editable Ledger Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-semibold text-base">Lançamentos de Receitas e Custos</h3>
            <p className="text-xs text-slate-500">
              Cadastre, filtre e edite cada receita ou custo com controle de previsto vs. realizado e anexo de comprovante
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar lançamento..."
                className="pl-8 pr-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            {(
              [
                ['all', 'Todos'],
                ['income', 'Receitas'],
                ['expense', 'Custos'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTypeFilter(k)}
                className={`px-2.5 py-1.5 rounded-lg border font-medium ${
                  typeFilter === k
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {lbl}
              </button>
            ))}
            <select
              aria-label="Filtrar lançamentos por status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'Todos' | BudgetTransaction['status'])}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="Todos">Todos Status</option>
              <option value="Pago">Pago</option>
              <option value="Pendente">Pendente</option>
              <option value="Previsto">Previsto</option>
            </select>
          </div>
        </div>

        <form
          onSubmit={handleAddTransaction}
          className="grid grid-cols-2 md:grid-cols-10 gap-2 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
        >
          <select
            aria-label="Tipo de lançamento financeiro"
            value={txType}
            onChange={(e) => setTxType(e.target.value as 'income' | 'expense')}
            className="px-2 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-medium"
          >
            <option value="expense">Custo / Despesa</option>
            <option value="income">Receita</option>
          </select>
          <input
            type="text"
            list="personal-finance-cats"
            value={txCategory}
            onChange={(e) => setTxCategory(e.target.value)}
            placeholder="Categoria"
            className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
          <datalist id="personal-finance-cats">
            {DEFAULT_CATEGORIES.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <input
            type="text"
            value={txDesc}
            onChange={(e) => setTxDesc(e.target.value)}
            placeholder="Descrição (ex.: Supermercado, Salário...)"
            className="col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
          <input
            type="number"
            min={0}
            value={txPlanned}
            onChange={(e) => setTxPlanned(Number(e.target.value))}
            placeholder="Orçado R$"
            title="Valor Previsto / Orçado (R$)"
            className="px-2 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
          />
          <input
            type="number"
            min={0}
            value={txActual}
            onChange={(e) => setTxActual(Number(e.target.value))}
            placeholder="Realizado R$"
            title="Valor Realizado (R$)"
            className="px-2 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
          />
          <input
            type="date"
            value={txDueDate}
            onChange={(e) => setTxDueDate(e.target.value)}
            className="px-2 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
          />
          <select
            aria-label="Recorrência"
            value={txRecurrence}
            onChange={(e) => setTxRecurrence(e.target.value as BudgetTransaction['recurrence'])}
            className="px-2 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="Mensal">Mensal</option>
            <option value="Único">Único</option>
            <option value="Anual">Anual</option>
          </select>
          <input
            type="url"
            value={txFileUrl}
            onChange={(e) => setTxFileUrl(e.target.value)}
            placeholder="Link comprovante..."
            className="px-2 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" /> Registrar
          </button>
        </form>

        <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 bg-slate-50/70 dark:bg-slate-950/40">
                <th className="py-2.5 px-3 font-medium">Tipo · Categoria</th>
                <th className="py-2.5 px-3 font-medium">Descrição · Comprovante</th>
                <th className="py-2.5 px-3 font-medium">Vencimento</th>
                <th className="py-2.5 px-3 font-medium text-right">Orçado</th>
                <th className="py-2.5 px-3 font-medium text-right">Realizado</th>
                <th className="py-2.5 px-3 font-medium">Status</th>
                <th className="py-2.5 px-3 font-medium text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    Nenhum lançamento encontrado para os filtros atuais.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) =>
                  editingId === tx.id && draft ? (
                    <tr key={tx.id} className="bg-emerald-50/40 dark:bg-emerald-950/20">
                      <td colSpan={7} className="p-3">
                        <div className="grid grid-cols-2 md:grid-cols-8 gap-2 items-center">
                          <select
                            aria-label="Editar tipo"
                            value={draft.type}
                            onChange={(e) => setDraft({ ...draft, type: e.target.value as 'income' | 'expense' })}
                            className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          >
                            <option value="expense">Custo</option>
                            <option value="income">Receita</option>
                          </select>
                          <input
                            type="text"
                            value={draft.category}
                            onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                            placeholder="Categoria"
                            className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                          <input
                            type="text"
                            value={draft.description}
                            onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                            placeholder="Descrição"
                            className="col-span-2 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                          <input
                            type="number"
                            value={draft.plannedAmount}
                            onChange={(e) => setDraft({ ...draft, plannedAmount: Number(e.target.value) })}
                            placeholder="Orçado"
                            className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                          />
                          <input
                            type="number"
                            value={draft.actualAmount}
                            onChange={(e) => setDraft({ ...draft, actualAmount: Number(e.target.value) })}
                            placeholder="Realizado"
                            className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                          />
                          <input
                            type="url"
                            value={draft.fileUrl || ''}
                            onChange={(e) => setDraft({ ...draft, fileUrl: e.target.value })}
                            placeholder="Link arquivo..."
                            className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={handleSaveEdit}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-emerald-600 text-white font-semibold"
                            >
                              <Check className="w-3.5 h-3.5" /> Salvar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(null);
                                setDraft(null);
                              }}
                              aria-label="Cancelar edição financeira"
                              className="p-1.5 rounded border border-slate-300 dark:border-slate-700"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    <tr key={tx.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            tx.type === 'income' ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {tx.type === 'income' ? 'Receita' : 'Custo'}
                        </span>
                        <span className="text-slate-400 mx-1">·</span>
                        <span className="text-slate-700 dark:text-slate-300">{tx.category}</span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center flex-wrap gap-2">
                          <span className="font-medium text-slate-900 dark:text-slate-100">{tx.description}</span>
                          {tx.fileUrl && <FolderLinkButton url={tx.fileUrl} compact />}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {tx.costCenter} · {tx.recurrence} · {tx.paymentMethod}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums">{tx.dueDate}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        R$ {tx.plannedAmount.toLocaleString('pt-BR')}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono font-semibold tabular-nums ${
                          tx.type === 'income' ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'} R$ {tx.actualAmount.toLocaleString('pt-BR')}
                      </td>
                      <td className="py-2.5 px-3">
                        <select
                          aria-label={`Status ${tx.description}`}
                          value={tx.status}
                          onChange={(e) =>
                            updateWorkspace((ws) => ({
                              ...ws,
                              transactions: ws.transactions.map((x) =>
                                x.id === tx.id ? { ...x, status: e.target.value as BudgetTransaction['status'] } : x,
                              ),
                            }))
                          }
                          className="bg-transparent border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-xs"
                        >
                          <option>Pago</option>
                          <option>Pendente</option>
                          <option>Previsto</option>
                        </select>
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(tx.id);
                            setDraft({ ...tx });
                          }}
                          aria-label={`Editar ${tx.description}`}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 mr-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Editar
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateWorkspace(
                              (ws) => ({ ...ws, transactions: ws.transactions.filter((x) => x.id !== tx.id) }),
                              'Lançamento excluído.',
                            )
                          }
                          aria-label={`Excluir ${tx.description}`}
                          className="p-1 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ),
                )
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Regra 50/30/20 & Emergency Reserve Projection */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <h3 className="font-display font-semibold text-base">Regra 50/30/20 Editável & Reserva de Emergência</h3>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-medium mb-1">Renda Mensal (R$)</label>
              <input
                type="number"
                value={profile.monthlyIncome}
                onChange={(e) =>
                  updateWorkspace((ws) => ({
                    ...ws,
                    personalProfile: { ...ws.personalProfile, monthlyIncome: Number(e.target.value) },
                  }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Reserva Atual (R$)</label>
              <input
                type="number"
                value={profile.emergencyReserveCurrent}
                onChange={(e) =>
                  updateWorkspace((ws) => ({
                    ...ws,
                    personalProfile: { ...ws.personalProfile, emergencyReserveCurrent: Number(e.target.value) },
                  }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs">
            {(
              [
                ['needsPct', 'Necessidades %'],
                ['wantsPct', 'Desejos %'],
                ['investPct', 'Investimentos %'],
              ] as const
            ).map(([field, label]) => (
              <div key={field}>
                <label className="block font-medium mb-1">{label}</label>
                <input
                  type="number"
                  value={profile[field]}
                  onChange={(e) =>
                    updateWorkspace((ws) => ({
                      ...ws,
                      personalProfile: { ...ws.personalProfile, [field]: Number(e.target.value) },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                />
                <div className="mt-1 font-mono text-[11px] text-slate-500 tabular-nums">
                  R$ {Math.round((profile.monthlyIncome * profile[field]) / 100).toLocaleString('pt-BR')}
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                Meta Reserva
                <select
                  aria-label="Meses de meta de reserva"
                  value={profile.emergencyReserveMonthsTarget}
                  onChange={(e) =>
                    updateWorkspace((ws) => ({
                      ...ws,
                      personalProfile: { ...ws.personalProfile, emergencyReserveMonthsTarget: Number(e.target.value) },
                    }))
                  }
                  className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                >
                  <option value={3}>3 meses</option>
                  <option value={6}>6 meses</option>
                  <option value={12}>12 meses</option>
                </select>
              </span>
              <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                R$ {emergencyTarget.toLocaleString('pt-BR')} ({emergencyProgressPct}%)
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div className="h-full rounded-full bg-emerald-600" style={{ width: `${emergencyProgressPct}%` }} />
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h3 className="font-display font-semibold text-base mb-1">Projeção de Acúmulo da Reserva (12 Meses)</h3>
          <p className="text-xs text-slate-500 mb-4">Baseada nos aportes mensais definidos ({profile.investPct}% da renda)</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={projection12m}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="mes" tick={{ fontSize: 11 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 11 }} stroke="#64748b" />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="reserva"
                  name="Saldo Projetado (R$)"
                  stroke="#059669"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
