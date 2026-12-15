import React, { useMemo, useState } from 'react';
import { AlertTriangle, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { calcCmvRecipe } from '../utils/engineeringCalc';
import { EmptyModuleState } from '../components/EmptyModuleState';
import type { BomItem, BudgetTransaction, VehicleType } from '../types/platform';

type BudgetTab = 'fluxo' | 'bom' | 'cmv';

const DEFAULT_VEHICLE_LABELS: Record<VehicleType, string> = {
  rc_plane: 'Aeronave RC',
  car: 'Carro',
  rocket: 'Foguete',
  satellite: 'Satélite CubeSat',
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

  const COST_CENTERS = useMemo(
    () => [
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
    ],
    [VEHICLE_LABELS],
  );
  const [vehicleFilter, setVehicleFilter] = useState<VehicleType | 'all'>('all');

  // New transaction form
  const [txDesc, setTxDesc] = useState('');
  const [txCenter, setTxCenter] = useState('Pessoal');
  const [txType, setTxType] = useState<'income' | 'expense'>('expense');
  const [txCategory, setTxCategory] = useState('Operacional');
  const [txPlanned, setTxPlanned] = useState(500);
  const [txActual, setTxActual] = useState(500);

  // New BOM form
  const [bomVehicle, setBomVehicle] = useState<VehicleType>('rc_plane');
  const [bomSubsystem, setBomSubsystem] = useState('Estrutura');
  const [bomItemName, setBomItemName] = useState('');
  const [bomSpec, setBomSpec] = useState('');
  const [bomQty, setBomQty] = useState(1);
  const [bomUnitCost, setBomUnitCost] = useState(150);
  const [bomShipping, setBomShipping] = useState(30);

  // New CMV recipe form
  const [recipeName, setRecipeName] = useState('');
  const [recipeSalePrice, setRecipeSalePrice] = useState(42);
  const [ingName, setIngName] = useState('Proteína Principal');
  const [ingGrams, setIngGrams] = useState(200);
  const [ingFc, setIngFc] = useState(1.2);
  const [ingPriceKg, setIngPriceKg] = useState(36);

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

  if (
    activeWorkspace.transactions.length === 0 &&
    activeWorkspace.bomItems.length === 0 &&
    activeWorkspace.cmvRecipes.length === 0
  ) {
    return (
      <EmptyModuleState
        title="Orçamento e BOM ainda vazios"
        description="Comece registrando sua primeira receita/despesa ou importe o modelo completo com centros de custo, BOM dos 5 veículos e fichas CMV."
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
            Fluxo de caixa por centro de custo, Bill of Materials integrado e fichas técnicas do restaurante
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
          <div className="text-xs text-slate-500">Total BOM 5 Veículos</div>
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
                category: txCategory,
                description: txDesc.trim(),
                plannedAmount: txPlanned,
                actualAmount: txActual,
                dueDate: '2026-12-15',
                recurrence: 'Único',
                paymentMethod: 'PIX',
                status: 'Pago',
              };
              updateWorkspace((ws) => ({ ...ws, transactions: [entry, ...ws.transactions] }));
              setTxDesc('');
            }}
            className="grid grid-cols-2 md:grid-cols-7 gap-2 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs"
          >
            <select value={txCenter} onChange={(e) => setTxCenter(e.target.value)} className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
              {COST_CENTERS.filter((c) => c !== 'Todos').map((c) => <option key={c}>{c}</option>)}
            </select>
            <select value={txType} onChange={(e) => setTxType(e.target.value as 'income' | 'expense')} className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
              <option value="expense">Despesa</option>
              <option value="income">Receita</option>
            </select>
            <input type="text" value={txDesc} onChange={(e) => setTxDesc(e.target.value)} placeholder="Descrição do lançamento..." className="col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <input type="number" value={txPlanned} onChange={(e) => setTxPlanned(Number(e.target.value))} placeholder="Previsto R$" className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
            <input type="number" value={txActual} onChange={(e) => setTxActual(Number(e.target.value))} placeholder="Realizado R$" className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
            <button type="submit" className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium">
              <Plus className="w-3.5 h-3.5" /> Lançar
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 bg-slate-50/70 dark:bg-slate-950/40">
                  <th className="py-3 px-3 font-medium">Centro de Custo</th>
                  <th className="py-3 px-3 font-medium">Descrição · Categoria</th>
                  <th className="py-3 px-3 font-medium">Vencimento</th>
                  <th className="py-3 px-3 font-medium text-right">Previsto</th>
                  <th className="py-3 px-3 font-medium text-right">Realizado</th>
                  <th className="py-3 px-3 font-medium">Status</th>
                  <th className="py-3 px-3 font-medium text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredTx.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-3 font-medium whitespace-nowrap">{tx.costCenter}</td>
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-slate-900 dark:text-slate-100">{tx.description}</div>
                      <div className="text-[11px] text-slate-500">{tx.category} · {tx.recurrence} · {tx.paymentMethod}</div>
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums">{tx.dueDate}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">R$ {tx.plannedAmount.toLocaleString('pt-BR')}</td>
                    <td className={`py-2.5 px-3 text-right font-mono font-semibold tabular-nums ${tx.type === 'income' ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-900 dark:text-white'}`}>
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
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => updateWorkspace((ws) => ({ ...ws, transactions: ws.transactions.filter((x) => x.id !== tx.id) }), 'Lançamento excluído.')}
                        aria-label={`Excluir ${tx.description}`}
                        className="p-1 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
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
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${vehicleFilter === 'all' ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'}`}
            >
              Todos os Veículos
            </button>
            {(Object.keys(VEHICLE_LABELS) as VehicleType[]).map((vk) => (
              <button
                key={vk}
                type="button"
                onClick={() => setVehicleFilter(vk)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${vehicleFilter === vk ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'}`}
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
                subsystem: bomSubsystem,
                itemName: bomItemName.trim(),
                spec: bomSpec,
                supplierUrl: '',
                qty: bomQty,
                unitCost: bomUnitCost,
                shippingTax: bomShipping,
                status: 'Cotando',
              };
              const subtotal = bomQty * bomUnitCost + bomShipping;
              updateWorkspace((ws) => ({
                ...ws,
                bomItems: [newItem, ...ws.bomItems],
                transactions: [
                  {
                    id: `tx-bom-${Date.now()}`,
                    costCenter: VEHICLE_LABELS[bomVehicle],
                    type: 'expense',
                    category: `BOM · ${bomSubsystem}`,
                    description: `${bomItemName.trim()} (x${bomQty})`,
                    plannedAmount: subtotal,
                    actualAmount: 0,
                    dueDate: '2027-01-15',
                    recurrence: 'Único',
                    paymentMethod: 'Cartão',
                    status: 'Previsto',
                  },
                  ...ws.transactions,
                ],
              }));
              setBomItemName('');
              setBomSpec('');
            }}
            className="grid grid-cols-2 md:grid-cols-8 gap-2 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs"
          >
            <select value={bomVehicle} onChange={(e) => setBomVehicle(e.target.value as VehicleType)} className="px-2 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
              {(Object.keys(VEHICLE_LABELS) as VehicleType[]).map((vk) => <option key={vk} value={vk}>{VEHICLE_LABELS[vk]}</option>)}
            </select>
            <input type="text" value={bomSubsystem} onChange={(e) => setBomSubsystem(e.target.value)} placeholder="Subsistema" className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <input type="text" value={bomItemName} onChange={(e) => setBomItemName(e.target.value)} placeholder="Nome do componente BOM..." className="col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <input type="number" min={1} value={bomQty} onChange={(e) => setBomQty(Number(e.target.value))} placeholder="Qtd" className="px-2 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
            <input type="number" value={bomUnitCost} onChange={(e) => setBomUnitCost(Number(e.target.value))} placeholder="Unit R$" className="px-2 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
            <input type="number" value={bomShipping} onChange={(e) => setBomShipping(Number(e.target.value))} placeholder="Frete R$" className="px-2 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
            <button type="submit" className="px-3 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium">
              + Item BOM
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 bg-slate-50/70 dark:bg-slate-950/40">
                  <th className="py-3 px-3 font-medium">Veículo · Subsistema</th>
                  <th className="py-3 px-3 font-medium">Item / Especificação</th>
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
                  return (
                    <tr key={item.id}>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span className="font-semibold text-red-700 dark:text-red-400">{VEHICLE_LABELS[item.vehicleType]}</span>
                        <span className="text-slate-400 mx-1">·</span>
                        <span>{item.subsystem}</span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                          {item.itemName}
                          {item.supplierUrl && (
                            <a href={item.supplierUrl} target="_blank" rel="noreferrer" aria-label="Link fornecedor" className="text-indigo-500 hover:text-indigo-700">
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500">{item.spec}</div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">{item.qty}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">R$ {item.unitCost.toLocaleString('pt-BR')}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">R$ {item.shippingTax.toLocaleString('pt-BR')}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums">R$ {sub.toLocaleString('pt-BR')}</td>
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
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => updateWorkspace((ws) => ({ ...ws, bomItems: ws.bomItems.filter((b) => b.id !== item.id) }), 'Item BOM excluído.')}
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
              updateWorkspace((ws) => ({
                ...ws,
                cmvRecipes: [
                  ...ws.cmvRecipes,
                  {
                    id: `cmv-${Date.now()}`,
                    name: recipeName.trim(),
                    portions: 1,
                    salePrice: recipeSalePrice,
                    category: 'Estrela',
                    ingredients: [
                      { id: `ing-${Date.now()}`, name: ingName, grossWeightG: ingGrams, correctionFactor: ingFc, unitPricePerKg: ingPriceKg },
                    ],
                  },
                ],
              }));
              setRecipeName('');
            }}
            className="grid grid-cols-2 md:grid-cols-7 gap-2 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs"
          >
            <input type="text" value={recipeName} onChange={(e) => setRecipeName(e.target.value)} placeholder="Nome do prato / ficha técnica..." className="col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <input type="number" value={recipeSalePrice} onChange={(e) => setRecipeSalePrice(Number(e.target.value))} placeholder="Venda R$" className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
            <input type="text" value={ingName} onChange={(e) => setIngName(e.target.value)} placeholder="Ingrediente base" className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <input type="number" value={ingGrams} onChange={(e) => setIngGrams(Number(e.target.value))} placeholder="Peso bruto (g)" className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
            <input type="number" step="0.05" value={ingFc} onChange={(e) => setIngFc(Number(e.target.value))} placeholder="FC" className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
            <button type="submit" className="px-3 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium">
              + Ficha CMV
            </button>
          </form>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {activeWorkspace.cmvRecipes.map((rec) => {
              const res = calcCmvRecipe(rec);
              return (
                <div key={rec.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs text-amber-700 dark:text-amber-400 font-medium">{rec.category}</div>
                      <h3 className="font-display font-semibold text-base">{rec.name}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateWorkspace((ws) => ({ ...ws, cmvRecipes: ws.cmvRecipes.filter((r) => r.id !== rec.id) }), 'Ficha CMV removida.')}
                      aria-label={`Remover ficha ${rec.name}`}
                      className="text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {rec.ingredients.map((ing) => (
                      <div key={ing.id} className="py-1.5 flex justify-between font-mono tabular-nums">
                        <span className="font-sans text-slate-700 dark:text-slate-300">{ing.name} ({ing.grossWeightG}g × FC {ing.correctionFactor})</span>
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
                            cmvRecipes: ws.cmvRecipes.map((r) => (r.id === rec.id ? { ...r, salePrice: Number(e.target.value) } : r)),
                          }))
                        }
                        className="w-20 text-right px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                    <div className="flex justify-between items-center pt-1">
                      <span className="font-sans font-semibold">CMV (%)</span>
                      <span className={`font-bold flex items-center gap-1 ${res.exceedsAlert ? 'text-red-600 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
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
