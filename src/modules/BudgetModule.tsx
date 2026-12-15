import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, Edit3, ExternalLink, Paperclip, Plus, Trash2, X } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { calcCmvRecipe } from '../utils/engineeringCalc';
import { EmptyModuleState } from '../components/EmptyModuleState';
import { FolderLinkButton } from '../components/FolderLinkButton';
import type { BomItem, BudgetTransaction, CmvRecipe, VehicleType } from '../types/platform';

type BudgetTab = 'fluxo' | 'bom' | 'cmv';

const DEFAULT_VEHICLE_LABELS: Record<VehicleType, string> = {
  rc_plane: 'Aeronave RC',
  car: 'Carro',
  rocket: 'Foguete',
  satellite: 'Satélite',
  moto: 'Moto',
};

export const BudgetModule: React.FC = () => {
  const { activeWorkspace, updateWorkspace, importModuleTemplate } = usePlatform();
  const [tab, setTab] = useState<BudgetTab>('fluxo');
  const [centerFilter, setCenterFilter] = useState('Todos');

  const VEHICLE_LABELS = useMemo<Record<VehicleType, string>>(() => {
    const map = { ...DEFAULT_VEHICLE_LABELS };
    for (const v of activeWorkspace.vehicles) {
      map[v.vehicleType] = v.name.split('—')[0].split('(')[0].trim() || map[v.vehicleType];
    }
    return map;
  }, [activeWorkspace.vehicles]);

  const vehicleNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const v of activeWorkspace.vehicles) {
      map[v.id] = v.name.split('—')[0].split('(')[0].trim() || v.name;
    }
    return map;
  }, [activeWorkspace.vehicles]);

  const COST_CENTERS = useMemo(() => {
    const base = [
      'Todos',
      'Pessoal',
      'Estúdio 3D',
      'Aluguel de Quartos',
      'Restaurante',
      VEHICLE_LABELS.rc_plane,
      VEHICLE_LABELS.car,
      VEHICLE_LABELS.rocket,
      VEHICLE_LABELS.satellite,
      VEHICLE_LABELS.moto,
    ];
    for (const v of activeWorkspace.vehicles) {
      const short = v.name.split('—')[0].split('(')[0].trim();
      if (short && !base.includes(short)) base.push(short);
    }
    for (const tx of activeWorkspace.transactions) {
      if (tx.costCenter && !base.includes(tx.costCenter)) base.push(tx.costCenter);
    }
    return base;
  }, [VEHICLE_LABELS, activeWorkspace.vehicles, activeWorkspace.transactions]);

  const [vehicleFilter, setVehicleFilter] = useState<VehicleType | 'all'>('all');

  // New transaction form
  const [txDesc, setTxDesc] = useState('');
  const [txCenter, setTxCenter] = useState('Pessoal');
  const [txType, setTxType] = useState<'income' | 'expense'>('expense');
  const [txCategory, setTxCategory] = useState('Operacional');
  const [txPlanned, setTxPlanned] = useState(500);
  const [txActual, setTxActual] = useState(500);
  const [txFileUrl, setTxFileUrl] = useState('');

  // Edit transaction state
  const [editingTxId, setEditingTxId] = useState<string | null>(null);
  const [txDraft, setTxDraft] = useState<BudgetTransaction | null>(null);

  // New BOM form
  const [bomVehicle, setBomVehicle] = useState<VehicleType>('rc_plane');
  const [bomSubsystem, setBomSubsystem] = useState('Estrutura');
  const [bomItemName, setBomItemName] = useState('');
  const [bomSpec, setBomSpec] = useState('');
  const [bomQty, setBomQty] = useState(1);
  const [bomUnitCost, setBomUnitCost] = useState(150);
  const [bomShipping, setBomShipping] = useState(30);
  const [bomFileUrl, setBomFileUrl] = useState('');

  // Edit BOM state
  const [editingBomId, setEditingBomId] = useState<string | null>(null);
  const [bomDraft, setBomDraft] = useState<BomItem | null>(null);

  // New CMV recipe form
  const [recipeName, setRecipeName] = useState('');
  const [recipeSalePrice, setRecipeSalePrice] = useState(42);
  const [recipeFileUrl, setRecipeFileUrl] = useState('');
  const [ingName, setIngName] = useState('Proteína Principal');
  const [ingGrams, setIngGrams] = useState(200);
  const [ingFc, setIngFc] = useState(1.2);
  const [ingPriceKg, setIngPriceKg] = useState(36);

  // Edit CMV recipe state
  const [editingRecipeId, setEditingRecipeId] = useState<string | null>(null);
  const [recipeDraft, setRecipeDraft] = useState<CmvRecipe | null>(null);

  const filteredTx = useMemo(() => {
    if (centerFilter === 'Todos') return activeWorkspace.transactions;
    return activeWorkspace.transactions.filter((t) => t.costCenter === centerFilter);
  }, [activeWorkspace.transactions, centerFilter]);

  const bomTotalAll = useMemo(
    () => activeWorkspace.bomItems.reduce((s, i) => s + i.qty * i.unitCost + i.shippingTax, 0),
    [activeWorkspace.bomItems],
  );

  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;
    let plannedExp = 0;
    for (const t of filteredTx) {
      if (t.type === 'income') income += t.actualAmount || t.plannedAmount;
      else {
        expense += t.actualAmount || t.plannedAmount;
        plannedExp += t.plannedAmount;
      }
    }
    return { income, expense, balance: income - expense, plannedExp };
  }, [filteredTx]);

  const filteredBom = useMemo(() => {
    if (vehicleFilter === 'all') return activeWorkspace.bomItems;
    return activeWorkspace.bomItems.filter((b) => b.vehicleType === vehicleFilter);
  }, [activeWorkspace.bomItems, vehicleFilter]);

  const saveEditedTx = () => {
    if (!txDraft || !txDraft.description.trim()) return;
    updateWorkspace(
      (ws) => ({
        ...ws,
        transactions: ws.transactions.map((x) =>
          x.id === txDraft.id
            ? {
                ...txDraft,
                description: txDraft.description.trim(),
                category: txDraft.category.trim() || 'Operacional',
                fileUrl: txDraft.fileUrl?.trim() || undefined,
              }
            : x,
        ),
      }),
      `Lançamento "${txDraft.description.trim()}" atualizado.`,
    );
    setEditingTxId(null);
    setTxDraft(null);
  };

  const saveEditedBom = () => {
    if (!bomDraft || !bomDraft.itemName.trim()) return;
    updateWorkspace(
      (ws) => ({
        ...ws,
        bomItems: ws.bomItems.map((b) =>
          b.id === bomDraft.id
            ? {
                ...bomDraft,
                itemName: bomDraft.itemName.trim(),
                subsystem: bomDraft.subsystem.trim() || 'Geral',
                supplierUrl: bomDraft.supplierUrl.trim(),
                fileUrl: bomDraft.fileUrl?.trim() || undefined,
              }
            : b,
        ),
      }),
      `Item BOM "${bomDraft.itemName.trim()}" atualizado.`,
    );
    setEditingBomId(null);
    setBomDraft(null);
  };

  const saveEditedRecipe = () => {
    if (!recipeDraft || !recipeDraft.name.trim()) return;
    updateWorkspace(
      (ws) => ({
        ...ws,
        cmvRecipes: ws.cmvRecipes.map((r) =>
          r.id === recipeDraft.id
            ? {
                ...recipeDraft,
                name: recipeDraft.name.trim(),
                portions: Math.max(1, Number(recipeDraft.portions) || 1),
                fileUrl: recipeDraft.fileUrl?.trim() || undefined,
              }
            : r,
        ),
      }),
      `Ficha CMV "${recipeDraft.name.trim()}" atualizada.`,
    );
    setEditingRecipeId(null);
    setRecipeDraft(null);
  };

  if (
    activeWorkspace.transactions.length === 0 &&
    activeWorkspace.bomItems.length === 0 &&
    activeWorkspace.cmvRecipes.length === 0
  ) {
    return (
      <EmptyModuleState
        title="Orçamento e BOM ainda vazios"
        description="Comece registrando sua primeira receita/despesa ou importe o modelo completo com centros de custo, BOM dos veículos e fichas CMV."
        primaryLabel="Criar primeiro lançamento"
        onCreateFirst={() =>
          updateWorkspace((ws) => ({
            ...ws,
            transactions: [
              {
                id: `tx-${Date.now()}`,
                costCenter: 'Pessoal',
                type: 'income',
                category: 'Receita Inicial',
                description: 'Primeiro Lançamento',
                plannedAmount: 5000,
                actualAmount: 5000,
                dueDate: '2026-12-15',
                recurrence: 'Mensal',
                paymentMethod: 'PIX',
                status: 'Pago',
              },
            ],
          }))
        }
        onImportTemplate={() => importModuleTemplate('orcamento')}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Orçamento, BOM & CMV
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Fluxo de caixa editável com anexos de arquivo, Bill of Materials integrado e fichas técnicas do restaurante
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
          {(
            [
              ['fluxo', 'Fluxo de Caixa'],
              ['bom', `BOM Engenharia (R$ ${Math.round(bomTotalAll).toLocaleString('pt-BR')})`],
              ['cmv', 'Calculadora CMV'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                tab === k
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500">Receitas ({centerFilter})</div>
          <div className="font-mono text-xl font-bold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
            R$ {summary.income.toLocaleString('pt-BR')}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500">Despesas ({centerFilter})</div>
          <div className="font-mono text-xl font-bold text-red-600 dark:text-red-400 mt-1 tabular-nums">
            R$ {summary.expense.toLocaleString('pt-BR')}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500">Saldo Líquido</div>
          <div className="font-mono text-xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            R$ {summary.balance.toLocaleString('pt-BR')}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500">Total BOM Veículos</div>
          <div className="font-mono text-xl font-bold text-indigo-700 dark:text-indigo-400 mt-1 tabular-nums">
            R$ {Math.round(bomTotalAll).toLocaleString('pt-BR')}
          </div>
        </div>
      </div>

      {/* TAB 1: FLUXO DE CAIXA */}
      {tab === 'fluxo' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {COST_CENTERS.map((cc) => (
              <button
                key={cc}
                type="button"
                onClick={() => setCenterFilter(cc)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                  centerFilter === cc
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-400'
                }`}
              >
                {cc}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!txDesc.trim()) return;
              const entry: BudgetTransaction = {
                id: `tx-${Date.now()}`,
                costCenter: txCenter,
                type: txType,
                category: txCategory.trim() || 'Operacional',
                description: txDesc.trim(),
                plannedAmount: txPlanned,
                actualAmount: txActual,
                dueDate: '2026-12-15',
                recurrence: 'Único',
                paymentMethod: 'PIX',
                status: 'Pago',
                fileUrl: txFileUrl.trim() || undefined,
              };
              updateWorkspace(
                (ws) => ({ ...ws, transactions: [entry, ...ws.transactions] }),
                `Lançamento "${entry.description}" adicionado.`,
              );
              setTxDesc('');
              setTxFileUrl('');
            }}
            className="grid grid-cols-2 md:grid-cols-9 gap-2 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs"
          >
            <select
              aria-label="Centro de custo do novo lançamento"
              value={txCenter}
              onChange={(e) => setTxCenter(e.target.value)}
              className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              {COST_CENTERS.filter((c) => c !== 'Todos').map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <select
              aria-label="Tipo do novo lançamento"
              value={txType}
              onChange={(e) => setTxType(e.target.value as 'income' | 'expense')}
              className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="expense">Despesa</option>
              <option value="income">Receita</option>
            </select>
            <input
              type="text"
              value={txDesc}
              onChange={(e) => setTxDesc(e.target.value)}
              placeholder="Descrição do lançamento..."
              className="col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              type="number"
              value={txPlanned}
              onChange={(e) => setTxPlanned(Number(e.target.value))}
              placeholder="Previsto R$"
              className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
            />
            <input
              type="number"
              value={txActual}
              onChange={(e) => setTxActual(Number(e.target.value))}
              placeholder="Realizado R$"
              className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
            />
            <input
              type="url"
              value={txFileUrl}
              onChange={(e) => setTxFileUrl(e.target.value)}
              placeholder="Link do arquivo / nota..."
              className="col-span-2 px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium"
            >
              <Plus className="w-3.5 h-3.5" /> Lançar
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 bg-slate-50/70 dark:bg-slate-950/40">
                  <th className="py-3 px-3 font-medium">Centro de Custo</th>
                  <th className="py-3 px-3 font-medium">Descrição · Categoria · Arquivo</th>
                  <th className="py-3 px-3 font-medium">Vencimento</th>
                  <th className="py-3 px-3 font-medium text-right">Previsto</th>
                  <th className="py-3 px-3 font-medium text-right">Realizado</th>
                  <th className="py-3 px-3 font-medium">Status</th>
                  <th className="py-3 px-3 font-medium text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredTx.map((tx) =>
                  editingTxId === tx.id && txDraft ? (
                    <tr key={tx.id} className="bg-indigo-50/40 dark:bg-indigo-950/20">
                      <td colSpan={7} className="p-3">
                        <div className="space-y-2.5">
                          <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
                            <select
                              aria-label="Editar centro de custo"
                              value={txDraft.costCenter}
                              onChange={(e) => setTxDraft({ ...txDraft, costCenter: e.target.value })}
                              className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                            >
                              {COST_CENTERS.filter((c) => c !== 'Todos').map((c) => (
                                <option key={c}>{c}</option>
                              ))}
                            </select>
                            <select
                              aria-label="Editar tipo do lançamento"
                              value={txDraft.type}
                              onChange={(e) => setTxDraft({ ...txDraft, type: e.target.value as 'income' | 'expense' })}
                              className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                            >
                              <option value="expense">Despesa</option>
                              <option value="income">Receita</option>
                            </select>
                            <input
                              type="text"
                              value={txDraft.description}
                              onChange={(e) => setTxDraft({ ...txDraft, description: e.target.value })}
                              placeholder="Descrição"
                              className="col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                            />
                            <input
                              type="text"
                              value={txDraft.category}
                              onChange={(e) => setTxDraft({ ...txDraft, category: e.target.value })}
                              placeholder="Categoria"
                              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                            />
                            <input
                              type="date"
                              value={txDraft.dueDate}
                              onChange={(e) => setTxDraft({ ...txDraft, dueDate: e.target.value })}
                              className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                            />
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-7 gap-2 items-center">
                            <input
                              type="number"
                              value={txDraft.plannedAmount}
                              onChange={(e) => setTxDraft({ ...txDraft, plannedAmount: Number(e.target.value) })}
                              placeholder="Previsto R$"
                              className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                            />
                            <input
                              type="number"
                              value={txDraft.actualAmount}
                              onChange={(e) => setTxDraft({ ...txDraft, actualAmount: Number(e.target.value) })}
                              placeholder="Realizado R$"
                              className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                            />
                            <input
                              type="text"
                              value={txDraft.paymentMethod}
                              onChange={(e) => setTxDraft({ ...txDraft, paymentMethod: e.target.value })}
                              placeholder="Pagamento (PIX/Cartão)"
                              className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                            />
                            <input
                              type="url"
                              value={txDraft.fileUrl || ''}
                              onChange={(e) => setTxDraft({ ...txDraft, fileUrl: e.target.value })}
                              placeholder="Link do arquivo / nota fiscal / Drive..."
                              className="col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                            />
                            <select
                              aria-label="Editar status do lançamento"
                              value={txDraft.status}
                              onChange={(e) =>
                                setTxDraft({ ...txDraft, status: e.target.value as BudgetTransaction['status'] })
                              }
                              className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                            >
                              <option>Pago</option>
                              <option>Pendente</option>
                              <option>Previsto</option>
                            </select>
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={saveEditedTx}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold"
                              >
                                <Check className="w-3.5 h-3.5" /> Salvar
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingTxId(null);
                                  setTxDraft(null);
                                }}
                                className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700"
                                aria-label="Cancelar edição"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    <tr key={tx.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-3 font-medium whitespace-nowrap">{tx.costCenter}</td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center flex-wrap gap-2">
                          <span className="font-medium text-slate-900 dark:text-slate-100">{tx.description}</span>
                          {tx.fileUrl && <FolderLinkButton url={tx.fileUrl} compact />}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {tx.category} · {tx.recurrence} · {tx.paymentMethod}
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
                          value={tx.status}
                          aria-label={`Status lançamento ${tx.description}`}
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
                            setEditingTxId(tx.id);
                            setTxDraft({ ...tx });
                          }}
                          aria-label={`Editar lançamento ${tx.description}`}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 mr-1"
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
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: BOM ENGENHARIA */}
      {tab === 'bom' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setVehicleFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                vehicleFilter === 'all'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
              }`}
            >
              Todos os Veículos
            </button>
            {(Object.keys(VEHICLE_LABELS) as VehicleType[]).map((vk) => (
              <button
                key={vk}
                type="button"
                onClick={() => setVehicleFilter(vk)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                  vehicleFilter === vk
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                }`}
              >
                {VEHICLE_LABELS[vk]}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!bomItemName.trim()) return;
              const newItem: BomItem = {
                id: `bom-${Date.now()}`,
                vehicleType: bomVehicle,
                subsystem: bomSubsystem.trim() || 'Estrutura',
                itemName: bomItemName.trim(),
                spec: bomSpec.trim(),
                supplierUrl: '',
                fileUrl: bomFileUrl.trim() || undefined,
                qty: bomQty,
                unitCost: bomUnitCost,
                shippingTax: bomShipping,
                status: 'Cotando',
              };
              const subtotal = bomQty * bomUnitCost + bomShipping;
              updateWorkspace(
                (ws) => ({
                  ...ws,
                  bomItems: [newItem, ...ws.bomItems],
                  transactions: [
                    {
                      id: `tx-bom-${Date.now()}`,
                      costCenter: VEHICLE_LABELS[bomVehicle],
                      type: 'expense',
                      category: `BOM · ${newItem.subsystem}`,
                      description: `${bomItemName.trim()} (x${bomQty})`,
                      plannedAmount: subtotal,
                      actualAmount: 0,
                      dueDate: '2027-01-15',
                      recurrence: 'Único',
                      paymentMethod: 'Cartão',
                      status: 'Previsto',
                      fileUrl: bomFileUrl.trim() || undefined,
                    },
                    ...ws.transactions,
                  ],
                }),
                `Item BOM "${newItem.itemName}" adicionado.`,
              );
              setBomItemName('');
              setBomSpec('');
              setBomFileUrl('');
            }}
            className="grid grid-cols-2 md:grid-cols-10 gap-2 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs"
          >
            <select
              aria-label="Veículo do item BOM"
              value={bomVehicle}
              onChange={(e) => setBomVehicle(e.target.value as VehicleType)}
              className="px-2 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              {(Object.keys(VEHICLE_LABELS) as VehicleType[]).map((vk) => (
                <option key={vk} value={vk}>
                  {VEHICLE_LABELS[vk]}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={bomSubsystem}
              onChange={(e) => setBomSubsystem(e.target.value)}
              placeholder="Subsistema"
              className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              type="text"
              value={bomItemName}
              onChange={(e) => setBomItemName(e.target.value)}
              placeholder="Nome do componente BOM..."
              className="col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              type="number"
              min={1}
              value={bomQty}
              onChange={(e) => setBomQty(Number(e.target.value))}
              placeholder="Qtd"
              className="px-2 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
            />
            <input
              type="number"
              value={bomUnitCost}
              onChange={(e) => setBomUnitCost(Number(e.target.value))}
              placeholder="Unit R$"
              className="px-2 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
            />
            <input
              type="number"
              value={bomShipping}
              onChange={(e) => setBomShipping(Number(e.target.value))}
              placeholder="Frete R$"
              className="px-2 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
            />
            <input
              type="url"
              value={bomFileUrl}
              onChange={(e) => setBomFileUrl(e.target.value)}
              placeholder="Link arquivo / datasheet..."
              className="col-span-2 px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium"
            >
              + Item BOM
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 bg-slate-50/70 dark:bg-slate-950/40">
                  <th className="py-3 px-3 font-medium">Veículo · Subsistema</th>
                  <th className="py-3 px-3 font-medium">Item / Especificação / Arquivo</th>
                  <th className="py-3 px-3 font-medium text-right">Qtd</th>
                  <th className="py-3 px-3 font-medium text-right">Unitário</th>
                  <th className="py-3 px-3 font-medium text-right">Frete/Imp.</th>
                  <th className="py-3 px-3 font-medium text-right">Subtotal</th>
                  <th className="py-3 px-3 font-medium">Status</th>
                  <th className="py-3 px-3 font-medium text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredBom.map((item) => {
                  const sub = item.qty * item.unitCost + item.shippingTax;
                  const vehicleLabel = (item.vehicleId && vehicleNameById[item.vehicleId]) || VEHICLE_LABELS[item.vehicleType];
                  return editingBomId === item.id && bomDraft ? (
                    <tr key={item.id} className="bg-indigo-50/40 dark:bg-indigo-950/20">
                      <td colSpan={8} className="p-3">
                        <div className="space-y-2">
                          <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
                            <select
                              aria-label="Editar veículo BOM"
                              value={bomDraft.vehicleType}
                              onChange={(e) => setBomDraft({ ...bomDraft, vehicleType: e.target.value as VehicleType })}
                              className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                            >
                              {(Object.keys(VEHICLE_LABELS) as VehicleType[]).map((vk) => (
                                <option key={vk} value={vk}>
                                  {VEHICLE_LABELS[vk]}
                                </option>
                              ))}
                            </select>
                            <input
                              type="text"
                              value={bomDraft.subsystem}
                              onChange={(e) => setBomDraft({ ...bomDraft, subsystem: e.target.value })}
                              placeholder="Subsistema"
                              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                            />
                            <input
                              type="text"
                              value={bomDraft.itemName}
                              onChange={(e) => setBomDraft({ ...bomDraft, itemName: e.target.value })}
                              placeholder="Nome do item"
                              className="col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                            />
                            <input
                              type="text"
                              value={bomDraft.spec}
                              onChange={(e) => setBomDraft({ ...bomDraft, spec: e.target.value })}
                              placeholder="Especificação técnica"
                              className="col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                            />
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-8 gap-2 items-center">
                            <input
                              type="number"
                              min={1}
                              value={bomDraft.qty}
                              onChange={(e) => setBomDraft({ ...bomDraft, qty: Number(e.target.value) })}
                              placeholder="Qtd"
                              className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                            />
                            <input
                              type="number"
                              value={bomDraft.unitCost}
                              onChange={(e) => setBomDraft({ ...bomDraft, unitCost: Number(e.target.value) })}
                              placeholder="Unitário R$"
                              className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                            />
                            <input
                              type="number"
                              value={bomDraft.shippingTax}
                              onChange={(e) => setBomDraft({ ...bomDraft, shippingTax: Number(e.target.value) })}
                              placeholder="Frete R$"
                              className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                            />
                            <input
                              type="url"
                              value={bomDraft.supplierUrl}
                              onChange={(e) => setBomDraft({ ...bomDraft, supplierUrl: e.target.value })}
                              placeholder="Link fornecedor"
                              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                            />
                            <input
                              type="url"
                              value={bomDraft.fileUrl || ''}
                              onChange={(e) => setBomDraft({ ...bomDraft, fileUrl: e.target.value })}
                              placeholder="Link do arquivo / cotação / datasheet..."
                              className="col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                            />
                            <select
                              aria-label="Editar status BOM"
                              value={bomDraft.status}
                              onChange={(e) => setBomDraft({ ...bomDraft, status: e.target.value as BomItem['status'] })}
                              className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                            >
                              <option>Cotando</option>
                              <option>Comprado</option>
                              <option>Recebido</option>
                            </select>
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={saveEditedBom}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold"
                              >
                                <Check className="w-3.5 h-3.5" /> Salvar
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingBomId(null);
                                  setBomDraft(null);
                                }}
                                aria-label="Cancelar edição BOM"
                                className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    <tr key={item.id}>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span className="font-semibold text-red-700 dark:text-red-400">{vehicleLabel}</span>
                        <span className="text-slate-400 mx-1">·</span>
                        <span>{item.subsystem}</span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-slate-900 dark:text-slate-100 flex items-center flex-wrap gap-1.5">
                          <span>{item.itemName}</span>
                          {item.supplierUrl && (
                            <a
                              href={item.supplierUrl}
                              target="_blank"
                              rel="noreferrer"
                              aria-label="Link fornecedor"
                              className="text-indigo-500 hover:text-indigo-700"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          {item.fileUrl && <FolderLinkButton url={item.fileUrl} compact />}
                        </div>
                        <div className="text-[11px] text-slate-500">{item.spec}</div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">{item.qty}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        R$ {item.unitCost.toLocaleString('pt-BR')}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        R$ {item.shippingTax.toLocaleString('pt-BR')}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums">
                        R$ {sub.toLocaleString('pt-BR')}
                      </td>
                      <td className="py-2.5 px-3">
                        <select
                          value={item.status}
                          aria-label={`Status BOM ${item.itemName}`}
                          onChange={(e) =>
                            updateWorkspace((ws) => ({
                              ...ws,
                              bomItems: ws.bomItems.map((b) =>
                                b.id === item.id ? { ...b, status: e.target.value as BomItem['status'] } : b,
                              ),
                            }))
                          }
                          className="bg-transparent border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-xs"
                        >
                          <option>Cotando</option>
                          <option>Comprado</option>
                          <option>Recebido</option>
                        </select>
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBomId(item.id);
                            setBomDraft({ ...item });
                          }}
                          aria-label={`Editar item ${item.itemName}`}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 mr-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Editar
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateWorkspace(
                              (ws) => ({ ...ws, bomItems: ws.bomItems.filter((b) => b.id !== item.id) }),
                              'Item BOM excluído.',
                            )
                          }
                          aria-label={`Excluir item ${item.itemName}`}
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
        </div>
      )}

      {/* TAB 3: CALCULADORA DE CMV (RESTAURANTE) */}
      {tab === 'cmv' && (
        <div className="space-y-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!recipeName.trim()) return;
              updateWorkspace(
                (ws) => ({
                  ...ws,
                  cmvRecipes: [
                    ...ws.cmvRecipes,
                    {
                      id: `cmv-${Date.now()}`,
                      name: recipeName.trim(),
                      portions: 1,
                      salePrice: recipeSalePrice,
                      category: 'Estrela',
                      fileUrl: recipeFileUrl.trim() || undefined,
                      ingredients: [
                        {
                          id: `ing-${Date.now()}`,
                          name: ingName,
                          grossWeightG: ingGrams,
                          correctionFactor: ingFc,
                          unitPricePerKg: ingPriceKg,
                        },
                      ],
                    },
                  ],
                }),
                `Ficha CMV "${recipeName.trim()}" criada.`,
              );
              setRecipeName('');
              setRecipeFileUrl('');
            }}
            className="grid grid-cols-2 md:grid-cols-9 gap-2 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs"
          >
            <input
              type="text"
              value={recipeName}
              onChange={(e) => setRecipeName(e.target.value)}
              placeholder="Nome do prato / ficha técnica..."
              className="col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              type="number"
              value={recipeSalePrice}
              onChange={(e) => setRecipeSalePrice(Number(e.target.value))}
              placeholder="Venda R$"
              className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
            />
            <input
              type="text"
              value={ingName}
              onChange={(e) => setIngName(e.target.value)}
              placeholder="Ingrediente base"
              className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              type="number"
              value={ingGrams}
              onChange={(e) => setIngGrams(Number(e.target.value))}
              placeholder="Peso bruto (g)"
              className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
            />
            <input
              type="number"
              step="0.05"
              value={ingFc}
              onChange={(e) => setIngFc(Number(e.target.value))}
              placeholder="FC"
              className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
            />
            <input
              type="url"
              value={recipeFileUrl}
              onChange={(e) => setRecipeFileUrl(e.target.value)}
              placeholder="Link do arquivo / ficha..."
              className="col-span-2 px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium"
            >
              + Ficha CMV
            </button>
          </form>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {activeWorkspace.cmvRecipes.map((rec) => {
              const res = calcCmvRecipe(rec);
              const isEditing = editingRecipeId === rec.id && recipeDraft;

              if (isEditing && recipeDraft) {
                return (
                  <div
                    key={rec.id}
                    className="rounded-xl border-2 border-indigo-500 bg-white dark:bg-slate-900 p-5 space-y-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-indigo-600 dark:text-indigo-400">Editando Ficha CMV</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={saveEditedRecipe}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-semibold"
                        >
                          <Check className="w-3.5 h-3.5" /> Salvar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingRecipeId(null);
                            setRecipeDraft(null);
                          }}
                          className="p-1 rounded-lg border border-slate-300 dark:border-slate-700"
                          aria-label="Cancelar edição ficha"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={recipeDraft.name}
                        onChange={(e) => setRecipeDraft({ ...recipeDraft, name: e.target.value })}
                        placeholder="Nome do prato"
                        className="col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
                      />
                      <select
                        aria-label="Categoria CMV"
                        value={recipeDraft.category}
                        onChange={(e) =>
                          setRecipeDraft({ ...recipeDraft, category: e.target.value as CmvRecipe['category'] })
                        }
                        className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      >
                        <option value="Estrela">Estrela</option>
                        <option value="Cavalo de Batalha">Cavalo de Batalha</option>
                        <option value="Enigma">Enigma</option>
                        <option value="Abacaxi">Abacaxi</option>
                      </select>
                      <input
                        type="number"
                        min={1}
                        value={recipeDraft.portions}
                        onChange={(e) => setRecipeDraft({ ...recipeDraft, portions: Number(e.target.value) })}
                        placeholder="Porções"
                        className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                      />
                      <input
                        type="number"
                        value={recipeDraft.salePrice}
                        onChange={(e) => setRecipeDraft({ ...recipeDraft, salePrice: Number(e.target.value) })}
                        placeholder="Preço venda R$"
                        className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                      />
                      <input
                        type="url"
                        value={recipeDraft.fileUrl || ''}
                        onChange={(e) => setRecipeDraft({ ...recipeDraft, fileUrl: e.target.value })}
                        placeholder="Link do arquivo / planilha..."
                        className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>

                    <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-600 dark:text-slate-300">Ingredientes</span>
                        <button
                          type="button"
                          onClick={() =>
                            setRecipeDraft({
                              ...recipeDraft,
                              ingredients: [
                                ...recipeDraft.ingredients,
                                {
                                  id: `ing-${Date.now()}`,
                                  name: 'Novo ingrediente',
                                  grossWeightG: 100,
                                  correctionFactor: 1.1,
                                  unitPricePerKg: 25,
                                },
                              ],
                            })
                          }
                          className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
                        >
                          + Ingrediente
                        </button>
                      </div>
                      {recipeDraft.ingredients.map((ing, idx) => (
                        <div key={ing.id} className="grid grid-cols-12 gap-1 items-center">
                          <input
                            type="text"
                            value={ing.name}
                            onChange={(e) =>
                              setRecipeDraft({
                                ...recipeDraft,
                                ingredients: recipeDraft.ingredients.map((x, i) =>
                                  i === idx ? { ...x, name: e.target.value } : x,
                                ),
                              })
                            }
                            className="col-span-5 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                          <input
                            type="number"
                            value={ing.grossWeightG}
                            onChange={(e) =>
                              setRecipeDraft({
                                ...recipeDraft,
                                ingredients: recipeDraft.ingredients.map((x, i) =>
                                  i === idx ? { ...x, grossWeightG: Number(e.target.value) } : x,
                                ),
                              })
                            }
                            title="Peso bruto (g)"
                            className="col-span-2 px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                          />
                          <input
                            type="number"
                            step="0.05"
                            value={ing.correctionFactor}
                            onChange={(e) =>
                              setRecipeDraft({
                                ...recipeDraft,
                                ingredients: recipeDraft.ingredients.map((x, i) =>
                                  i === idx ? { ...x, correctionFactor: Number(e.target.value) } : x,
                                ),
                              })
                            }
                            title="Fator de correção"
                            className="col-span-2 px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                          />
                          <input
                            type="number"
                            value={ing.unitPricePerKg}
                            onChange={(e) =>
                              setRecipeDraft({
                                ...recipeDraft,
                                ingredients: recipeDraft.ingredients.map((x, i) =>
                                  i === idx ? { ...x, unitPricePerKg: Number(e.target.value) } : x,
                                ),
                              })
                            }
                            title="Preço R$/kg"
                            className="col-span-2 px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setRecipeDraft({
                                ...recipeDraft,
                                ingredients: recipeDraft.ingredients.filter((_, i) => i !== idx),
                              })
                            }
                            aria-label="Remover ingrediente"
                            className="col-span-1 text-slate-400 hover:text-red-600 flex justify-center"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={rec.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs text-amber-700 dark:text-amber-400 font-medium">{rec.category}</div>
                      <h3 className="font-display font-semibold text-base">{rec.name}</h3>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingRecipeId(rec.id);
                          setRecipeDraft({
                            ...rec,
                            ingredients: rec.ingredients.map((ing) => ({ ...ing })),
                          });
                        }}
                        aria-label={`Editar ficha ${rec.name}`}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Editar
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateWorkspace(
                            (ws) => ({ ...ws, cmvRecipes: ws.cmvRecipes.filter((r) => r.id !== rec.id) }),
                            'Ficha CMV removida.',
                          )
                        }
                        aria-label={`Remover ficha ${rec.name}`}
                        className="p-1 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {rec.fileUrl ? (
                    <div className="flex items-center gap-1.5 text-xs">
                      <Paperclip className="w-3.5 h-3.5 text-slate-400" />
                      <FolderLinkButton url={rec.fileUrl} compact />
                    </div>
                  ) : null}

                  <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {rec.ingredients.map((ing) => (
                      <div key={ing.id} className="py-1.5 flex justify-between font-mono tabular-nums">
                        <span className="font-sans text-slate-700 dark:text-slate-300">
                          {ing.name} ({ing.grossWeightG}g × FC {ing.correctionFactor})
                        </span>
                        <span>R$ {(((ing.grossWeightG * ing.correctionFactor) / 1000) * ing.unitPricePerKg).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs font-mono tabular-nums">
                    <div className="flex justify-between">
                      <span className="font-sans text-slate-500">Custo por Porção</span>
                      <span className="font-semibold">R$ {res.costPerPortion.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="font-sans text-slate-500">Preço de Venda (editável)</span>
                      <input
                        type="number"
                        step="1"
                        aria-label={`Preço venda ${rec.name}`}
                        value={rec.salePrice}
                        onChange={(e) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            cmvRecipes: ws.cmvRecipes.map((r) =>
                              r.id === rec.id ? { ...r, salePrice: Number(e.target.value) } : r,
                            ),
                          }))
                        }
                        className="w-20 text-right px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                    <div className="flex justify-between items-center pt-1">
                      <span className="font-sans font-semibold">CMV (%)</span>
                      <span
                        className={`font-bold flex items-center gap-1 ${
                          res.exceedsAlert ? 'text-red-600 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {res.exceedsAlert && <AlertTriangle className="w-3.5 h-3.5" />}
                        {res.cmvPct}% {res.exceedsAlert ? '(Acima de 35%!)' : '(Saudável)'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 font-sans">
                      Preço sugerido para CMV 30%: <strong>R$ {res.suggestedPrice30.toFixed(2)}</strong>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
