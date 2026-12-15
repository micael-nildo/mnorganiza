import React, { useMemo, useState } from 'react';
import { ArrowRight, Briefcase, CheckCircle2, Package, Trash2 } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { GENERATED_IMAGES } from '../data/seedData';
import { EmptyModuleState } from '../components/EmptyModuleState';
import type { CrmDeal } from '../types/platform';

type GestaoTab = 'negocios' | 'crm';
const CRM_STAGES: CrmDeal['stage'][] = ['Lead', 'Contato', 'Diagnóstico', 'Proposta Enviada', 'Negociação', 'Fechado', 'Perdido'];

export const ManagementModule: React.FC = () => {
  const { activeWorkspace, updateWorkspace, importModuleTemplate, setActiveModule } = usePlatform();
  const [tab, setTab] = useState<GestaoTab>('negocios');

  // CRM new deal state
  const [dealClient, setDealClient] = useState('');
  const [dealTitle, setDealTitle] = useState('');
  const [dealValue, setDealValue] = useState(5000);
  const [dealUnit, setDealUnit] = useState('Estúdio 3D');

  // DRE summary
  const dre = useMemo(() => {
    const bizCenters = ['Estúdio 3D', 'Aluguel de Quartos', 'Restaurante', 'Consultoria', 'Produtos'];
    const rev = activeWorkspace.transactions
      .filter((t) => bizCenters.includes(t.costCenter) && t.type === 'income')
      .reduce((s, t) => s + (t.actualAmount || t.plannedAmount), 0);
    const costs = activeWorkspace.transactions
      .filter((t) => bizCenters.includes(t.costCenter) && t.type === 'expense')
      .reduce((s, t) => s + (t.actualAmount || t.plannedAmount), 0);
    const ebitda = rev - costs;
    const margin = rev > 0 ? Math.round((ebitda / rev) * 100) : 0;
    return { rev, costs, ebitda, margin };
  }, [activeWorkspace.transactions]);

  if (
    activeWorkspace.businessUnits.studioPackages.length === 0 &&
    activeWorkspace.crmDeals.length === 0
  ) {
    return (
      <EmptyModuleState
        title="Pilar Gestão sem registros comerciais"
        description="Importe as Unidades de Negócio (Empresa 3D NBR 9050, Estúdio Criativo, Aluguel de Quartos, Restaurante) e o Funil CRM/DRE — ou cadastre seu primeiro negócio."
        primaryLabel="Abrir Funil CRM"
        onCreateFirst={() => setTab('crm')}
        onImportTemplate={() => importModuleTemplate('gestao')}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <Briefcase className="w-3.5 h-3.5" />
            </span>
            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Pilar 03 · Administrativo & Comercial
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
            Gestão Empresarial, Negócios & CRM
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Unidades de Negócio (Empresa 3D, Estúdio Criativo, Aluguel, Restaurante), Funil de Vendas e DRE Consolidada
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveModule('produtos')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50/70 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-xs font-semibold hover:bg-amber-100 whitespace-nowrap"
          >
            <Package className="w-3.5 h-3.5" />
            Produtos & Serviços ({activeWorkspace.productsServices.length})
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
            {(
              [
                ['negocios', 'Unidades de Negócio'],
                ['crm', 'CRM & DRE'],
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
      </div>

      {/* SUBTAB 1: UNIDADES DE NEGÓCIO */}
      {tab === 'negocios' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Empresa 3D NBR 9050 */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h2 className="font-display font-semibold text-base">Modelo 3D da Empresa (Zoneamento NBR 9050)</h2>
            <img src={GENERATED_IMAGES.empresa3d} alt="Sede Estúdio 3D" referrerPolicy="no-referrer" className="w-full h-44 object-cover rounded-lg" />
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {activeWorkspace.businessUnits.company3dZones.map((z) => (
                <div key={z.id} className="py-2 flex items-center justify-between">
                  <div>
                    <div className="font-semibold">{z.zone}</div>
                    <div className="text-slate-500 font-mono">{z.areaM2} m² · NBR 9050: {z.nbr9050Ok ? 'Conforme' : 'Pendente'}</div>
                  </div>
                  <span className="font-mono font-semibold">R$ {z.budgetEstimate.toLocaleString('pt-BR')}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Estúdio 3D */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h2 className="font-display font-semibold text-base">Estúdio 3D / Animação (Esteira de Aprovação)</h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {activeWorkspace.businessUnits.studioPackages.map((p) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold">{p.name}</div>
                    <div className="text-slate-500">{p.client} · R$ {p.price.toLocaleString('pt-BR')}</div>
                  </div>
                  <select
                    value={p.stage}
                    aria-label={`Estágio estúdio ${p.name}`}
                    onChange={(e) =>
                      updateWorkspace((ws) => ({
                        ...ws,
                        businessUnits: {
                          ...ws.businessUnits,
                          studioPackages: ws.businessUnits.studioPackages.map((x) =>
                            x.id === p.id ? { ...x, stage: e.target.value as typeof p.stage } : x,
                          ),
                        },
                      }))
                    }
                    className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-transparent text-xs"
                  >
                    <option>Briefing</option><option>Blockout</option><option>Lookdev</option><option>Entrega</option>
                  </select>
                </div>
              ))}
            </div>
          </div>

          {/* Aluguel de Quartos */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h2 className="font-display font-semibold text-base">Aluguel de Quartos & Turnover 45 min</h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {activeWorkspace.businessUnits.roomsRental.map((r) => (
                <div key={r.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold">{r.roomName}</div>
                    <div className="text-slate-500 font-mono">Mín R$ {r.minDailyRate} · Dinâmica R$ {r.dynamicRate} · Wi-Fi: {r.wifiPass}</div>
                  </div>
                  <span className="font-mono text-xs text-amber-700 dark:text-amber-400">{r.status}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Restaurante POPs ANVISA */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h2 className="font-display font-semibold text-base">Restaurante — POPs ANVISA RDC 216</h2>
            <div className="space-y-2.5 text-xs">
              {activeWorkspace.businessUnits.restaurantPops.map((pop) => (
                <label key={pop.id} className="flex items-center justify-between gap-3 cursor-pointer p-2 rounded-lg border border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={pop.checked}
                      onChange={() =>
                        updateWorkspace((ws) => ({
                          ...ws,
                          businessUnits: {
                            ...ws.businessUnits,
                            restaurantPops: ws.businessUnits.restaurantPops.map((x) =>
                              x.id === pop.id ? { ...x, checked: !x.checked } : x,
                            ),
                          },
                        }))
                      }
                      className="rounded border-slate-300"
                    />
                    <span className={pop.checked ? 'line-through text-slate-400' : ''}>{pop.task}</span>
                  </div>
                  <span className="font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">{pop.tempC}°C ({pop.targetRange})</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: CRM & DRE */}
      {tab === 'crm' && (
        <div className="space-y-6">
          {/* DRE Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-xs text-slate-500">Receita Bruta Empresas</div>
              <div className="font-mono text-xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">R$ {dre.rev.toLocaleString('pt-BR')}</div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-xs text-slate-500">Custos & Despesas</div>
              <div className="font-mono text-xl font-bold text-red-600 dark:text-red-400 tabular-nums">R$ {dre.costs.toLocaleString('pt-BR')}</div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-xs text-slate-500">Resultado Operacional (DRE)</div>
              <div className="font-mono text-xl font-bold tabular-nums">R$ {dre.ebitda.toLocaleString('pt-BR')}</div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="text-xs text-slate-500">Margem Líquida</div>
              <div className="font-mono text-xl font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">{dre.margin}%</div>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!dealClient.trim() || !dealTitle.trim()) return;
              updateWorkspace((ws) => ({
                ...ws,
                crmDeals: [
                  {
                    id: `deal-${Date.now()}`,
                    businessUnit: dealUnit,
                    clientName: dealClient.trim(),
                    title: dealTitle.trim(),
                    stage: 'Lead',
                    value: dealValue,
                    probability: 25,
                    depositPaid: false,
                    finalPaid: false,
                  },
                  ...ws.crmDeals,
                ],
              }));
              setDealClient('');
              setDealTitle('');
            }}
            className="grid grid-cols-2 md:grid-cols-5 gap-2 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs"
          >
            <select value={dealUnit} onChange={(e) => setDealUnit(e.target.value)} className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
              <option>Estúdio 3D</option>
              <option>Aluguel de Quartos</option>
              <option>Restaurante</option>
              <option>Consultoria</option>
            </select>
            <input type="text" value={dealClient} onChange={(e) => setDealClient(e.target.value)} placeholder="Cliente..." className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <input type="text" value={dealTitle} onChange={(e) => setDealTitle(e.target.value)} placeholder="Proposta / Projeto..." className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <input type="number" value={dealValue} onChange={(e) => setDealValue(Number(e.target.value))} placeholder="Valor R$" className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
            <button type="submit" className="px-3 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium">
              + Novo Negócio
            </button>
          </form>

          <div className="flex gap-3 overflow-x-auto pb-4">
            {CRM_STAGES.map((stage) => {
              const deals = activeWorkspace.crmDeals.filter((d) => d.stage === stage);
              const stageSum = deals.reduce((s, d) => s + d.value, 0);
              return (
                <div key={stage} className="w-60 shrink-0 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-slate-900/60 p-3 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>{stage}</span>
                    <span className="font-mono text-slate-500">R$ {stageSum.toLocaleString('pt-BR')}</span>
                  </div>
                  {deals.map((d) => (
                    <div key={d.id} className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3 space-y-1.5 text-xs">
                      <div className="text-[11px] text-amber-700 dark:text-amber-400 font-medium">{d.businessUnit}</div>
                      <div className="font-semibold text-slate-900 dark:text-white">{d.title}</div>
                      <div className="text-slate-500">{d.clientName}</div>
                      <div className="font-mono font-bold tabular-nums">R$ {d.value.toLocaleString('pt-BR')}</div>
                      <div className="flex items-center gap-2 text-[11px] pt-1">
                        <button
                          type="button"
                          onClick={() => updateWorkspace((ws) => ({ ...ws, crmDeals: ws.crmDeals.map((x) => (x.id === d.id ? { ...x, depositPaid: !x.depositPaid } : x)) }))}
                          className={`inline-flex items-center gap-1 ${d.depositPaid ? 'text-emerald-600 font-semibold' : 'text-slate-400'}`}
                        >
                          <CheckCircle2 className="w-3 h-3" /> 50% Sinal
                        </button>
                        <button
                          type="button"
                          onClick={() => updateWorkspace((ws) => ({ ...ws, crmDeals: ws.crmDeals.map((x) => (x.id === d.id ? { ...x, finalPaid: !x.finalPaid } : x)) }))}
                          className={`inline-flex items-center gap-1 ${d.finalPaid ? 'text-emerald-600 font-semibold' : 'text-slate-400'}`}
                        >
                          <CheckCircle2 className="w-3 h-3" /> 50% Entrega
                        </button>
                      </div>
                      <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800">
                        <select
                          aria-label={`Estágio CRM ${d.title}`}
                          value={d.stage}
                          onChange={(e) =>
                            updateWorkspace((ws) => ({
                              ...ws,
                              crmDeals: ws.crmDeals.map((x) => (x.id === d.id ? { ...x, stage: e.target.value as CrmDeal['stage'] } : x)),
                            }))
                          }
                          className="bg-transparent text-[11px] outline-none max-w-[130px]"
                        >
                          {CRM_STAGES.map((st) => <option key={st}>{st}</option>)}
                        </select>
                        <button
                          type="button"
                          onClick={() => updateWorkspace((ws) => ({ ...ws, crmDeals: ws.crmDeals.filter((x) => x.id !== d.id) }), 'Negócio CRM excluído.')}
                          aria-label={`Excluir negócio ${d.title}`}
                          className="text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
