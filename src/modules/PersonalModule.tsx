import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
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
  Activity,
  Droplets,
  Dumbbell,
  Flame,
  HeartPulse,
  Plus,
  Ruler,
  Scale,
  ShoppingCart,
  Target,
  Trash2,
  Utensils,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { GENERATED_IMAGES } from '../data/seedData';
import { calcMifflinGet } from '../utils/engineeringCalc';
import { Viewer3D } from '../components/Viewer3D';
import { EmptyModuleState } from '../components/EmptyModuleState';
import type { MealItem, WorkoutSession } from '../types/platform';

type PersonalTab = 'okrs' | 'financas' | 'alimentacao' | 'treino' | 'casa3d';

const MACRO_COLORS = ['#10B981', '#6366F1', '#F59E0B'];
const MODALITY_COLORS: Record<WorkoutSession['modality'], string> = {
  Resistido: '#4F46E5',
  'Aeróbico Zona 2': '#10B981',
  Mobilidade: '#F59E0B',
};

function calcImc(weightKg: number, heightCm: number): number {
  const hM = Math.max(0.5, heightCm / 100);
  return Math.round((weightKg / (hM * hM)) * 10) / 10;
}

function classifyImc(imc: number): { label: string; color: string } {
  if (imc < 18.5) return { label: 'Abaixo do peso', color: 'text-sky-600 dark:text-sky-400' };
  if (imc < 25) return { label: 'Faixa saudável', color: 'text-emerald-600 dark:text-emerald-400' };
  if (imc < 30) return { label: 'Sobrepeso', color: 'text-amber-600 dark:text-amber-400' };
  return { label: 'Obesidade', color: 'text-red-600 dark:text-red-400' };
}

function imcToGaugePct(imc: number): number {
  // Maps IMC 15..35 onto 0%..100%
  return Math.max(2, Math.min(98, ((imc - 15) / 20) * 100));
}

export const PersonalModule: React.FC = () => {
  const { activeWorkspace, updateWorkspace, importModuleTemplate } = usePlatform();
  const [tab, setTab] = useState<PersonalTab>('okrs');

  // Forms state
  const [newOkrObj, setNewOkrObj] = useState('');
  const [newOkrQuarter, setNewOkrQuarter] = useState('Q2 2027');
  const [newFoodName, setNewFoodName] = useState('');
  const [newFoodSlot, setNewFoodSlot] = useState<MealItem['mealSlot']>('Almoço');
  const [newFoodGrams, setNewFoodGrams] = useState(300);

  const [newExercise, setNewExercise] = useState('');
  const [newModality, setNewModality] = useState<WorkoutSession['modality']>('Resistido');
  const [newLoad, setNewLoad] = useState(80);
  const [newRpe, setNewRpe] = useState(8);

  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomW, setNewRoomW] = useState(4.0);
  const [newRoomL, setNewRoomL] = useState(4.5);

  const profile = activeWorkspace.personalProfile;
  const getMacros = useMemo(() => calcMifflinGet(profile), [profile]);

  const targetWeightKg = profile.targetWeightKg ?? profile.weightKg;
  const targetHeightCm = profile.targetHeightCm ?? profile.heightCm;
  const waterGlasses = profile.waterGlassesToday ?? 6;
  const waterTarget = profile.waterTargetGlasses ?? 10;

  const currentImc = useMemo(() => calcImc(profile.weightKg, profile.heightCm), [profile.weightKg, profile.heightCm]);
  const targetImc = useMemo(() => calcImc(targetWeightKg, targetHeightCm), [targetWeightKg, targetHeightCm]);
  const currentImcStatus = useMemo(() => classifyImc(currentImc), [currentImc]);
  const targetImcStatus = useMemo(() => classifyImc(targetImc), [targetImc]);

  const mealTotals = useMemo(() => {
    return activeWorkspace.mealPlan.reduce(
      (acc, m) => {
        const factor = m.grams / 100;
        acc.kcal += m.kcalPer100g * factor;
        acc.protein += m.proteinPer100g * factor;
        acc.carbs += m.carbsPer100g * factor;
        acc.fat += m.fatPer100g * factor;
        return acc;
      },
      { kcal: 0, protein: 0, carbs: 0, fat: 0 },
    );
  }, [activeWorkspace.mealPlan]);

  const macroDonutData = useMemo(
    () => [
      { name: 'Proteína', value: Math.round(mealTotals.protein * 4) || getMacros.proteinG * 4, grams: Math.round(mealTotals.protein) || getMacros.proteinG },
      { name: 'Carboidratos', value: Math.round(mealTotals.carbs * 4) || getMacros.carbsG * 4, grams: Math.round(mealTotals.carbs) || getMacros.carbsG },
      { name: 'Gorduras', value: Math.round(mealTotals.fat * 9) || getMacros.fatG * 9, grams: Math.round(mealTotals.fat) || getMacros.fatG },
    ],
    [mealTotals, getMacros],
  );

  const projection12m = useMemo(() => {
    const monthlySave = (profile.monthlyIncome * profile.investPct) / 100;
    return Array.from({ length: 12 }, (_, i) => ({
      mes: `M${i + 1}`,
      reserva: Math.round(profile.emergencyReserveCurrent + monthlySave * (i + 1)),
    }));
  }, [profile.emergencyReserveCurrent, profile.monthlyIncome, profile.investPct]);

  const overloadChart = useMemo(() => {
    return activeWorkspace.workouts
      .filter((w) => w.modality === 'Resistido' && w.loadKg > 0)
      .map((w) => ({
        date: w.date.slice(5),
        exercicio: w.exercise,
        volume: w.sets * w.reps * w.loadKg,
        carga: w.loadKg,
      }));
  }, [activeWorkspace.workouts]);

  const workoutSummary = useMemo(() => {
    const totalSessions = activeWorkspace.workouts.length;
    const totalVolume = activeWorkspace.workouts.reduce((s, w) => s + w.sets * w.reps * w.loadKg, 0);
    const avgRpe =
      totalSessions > 0
        ? Math.round((activeWorkspace.workouts.reduce((s, w) => s + w.rpe, 0) / totalSessions) * 10) / 10
        : 0;
    const maxLoad = activeWorkspace.workouts.reduce((m, w) => Math.max(m, w.loadKg), 0);
    const modalityCounts: Array<{ name: WorkoutSession['modality']; sessoes: number; color: string }> = [
      {
        name: 'Resistido',
        sessoes: activeWorkspace.workouts.filter((w) => w.modality === 'Resistido').length,
        color: MODALITY_COLORS.Resistido,
      },
      {
        name: 'Aeróbico Zona 2',
        sessoes: activeWorkspace.workouts.filter((w) => w.modality === 'Aeróbico Zona 2').length,
        color: MODALITY_COLORS['Aeróbico Zona 2'],
      },
      {
        name: 'Mobilidade',
        sessoes: activeWorkspace.workouts.filter((w) => w.modality === 'Mobilidade').length,
        color: MODALITY_COLORS.Mobilidade,
      },
    ];
    const allExText = activeWorkspace.workouts.map((w) => `${w.exercise} ${w.modality}`.toLowerCase()).join(' ');
    const muscles = {
      upperPush: /supino|flexão|ombro|desenvolvimento|tríceps|peito/.test(allExText),
      upperPull: /barra|remada|costas|bíceps|puxada|terra/.test(allExText),
      core: /prancha|abdom|torácica|mobilidade|core|quadril/.test(allExText),
      legs: /agachamento|leg|terra|corrida|perna|panturrilha/.test(allExText),
      cardio: /aeróbico|zona 2|corrida|bike|natação|cardio/.test(allExText),
    };
    return { totalSessions, totalVolume, avgRpe, maxLoad, modalityCounts, muscles };
  }, [activeWorkspace.workouts]);

  const shoppingList = useMemo(() => {
    return activeWorkspace.mealPlan.map((m) => ({
      id: m.id,
      item: m.foodName,
      weeklyGrams: m.grams * 5,
    }));
  }, [activeWorkspace.mealPlan]);

  const totalHouseM2 = useMemo(
    () => Math.round(activeWorkspace.houseRooms.reduce((s, r) => s + r.widthM * r.lengthM, 0) * 10) / 10,
    [activeWorkspace.houseRooms],
  );

  const isAllEmpty =
    activeWorkspace.personalOkrs.length === 0 &&
    activeWorkspace.mealPlan.length === 0 &&
    activeWorkspace.workouts.length === 0 &&
    activeWorkspace.houseRooms.length === 0;

  if (isAllEmpty) {
    return (
      <EmptyModuleState
        title="Planejamento Pessoal ainda sem registros"
        description="Comece cadastrando seus OKRs trimestrais, rotina alimentar, treinos ou projeto Casa 3D — ou importe o modelo completo deste módulo."
        primaryLabel="Criar primeiro OKR"
        onCreateFirst={() =>
          updateWorkspace((ws) => ({
            ...ws,
            personalOkrs: [
              {
                id: `okr-${Date.now()}`,
                quarter: 'Q1 2027',
                objective: 'Novo Objetivo Pessoal',
                keyResults: [{ id: `kr-${Date.now()}`, title: 'Resultado-chave mensurável', progress: 0 }],
              },
            ],
          }))
        }
        onImportTemplate={() => importModuleTemplate('planejamento')}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Planejamento Pessoal e Rotina
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            OKRs, Regra 50/30/20, Alimentação Mifflin-St Jeor, Treino Progressivo e Casa 3D
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
          {(
            [
              ['okrs', '1. OKRs'],
              ['financas', '2. Finanças 50/30/20'],
              ['alimentacao', '3. Alimentação'],
              ['treino', '4. Exercício Físico'],
              ['casa3d', '5. Projeto Casa 3D'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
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

      {/* TAB 1: OKRs */}
      {tab === 'okrs' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newOkrObj.trim()) return;
              updateWorkspace((ws) => ({
                ...ws,
                personalOkrs: [
                  ...ws.personalOkrs,
                  {
                    id: `okr-${Date.now()}`,
                    quarter: newOkrQuarter,
                    objective: newOkrObj.trim(),
                    keyResults: [{ id: `kr-${Date.now()}`, title: 'Resultado-Chave 1', progress: 0 }],
                  },
                ],
              }));
              setNewOkrObj('');
            }}
            className="flex flex-wrap gap-2 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
          >
            <input
              type="text"
              value={newOkrQuarter}
              onChange={(e) => setNewOkrQuarter(e.target.value)}
              className="w-28 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
            />
            <input
              type="text"
              value={newOkrObj}
              onChange={(e) => setNewOkrObj(e.target.value)}
              placeholder="Novo objetivo trimestral..."
              className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            />
            <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium">
              <Plus className="w-3.5 h-3.5" /> Adicionar OKR
            </button>
          </form>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {activeWorkspace.personalOkrs.map((okr) => (
              <div key={okr.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-mono text-emerald-700 dark:text-emerald-400">{okr.quarter}</div>
                    <h3 className="font-display font-semibold text-base mt-0.5">{okr.objective}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateWorkspace(
                        (ws) => ({ ...ws, personalOkrs: ws.personalOkrs.filter((o) => o.id !== okr.id) }),
                        'OKR removido.',
                      )
                    }
                    aria-label={`Excluir OKR ${okr.objective}`}
                    className="p-1 text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-3">
                  {okr.keyResults.map((kr) => (
                    <div key={kr.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="text-slate-700 dark:text-slate-300">
                          {kr.title} {kr.linkedEap && <span className="font-mono text-slate-400">· EAP {kr.linkedEap}</span>}
                        </span>
                        <span className="font-mono font-semibold tabular-nums">{kr.progress}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={kr.progress}
                        aria-label={`Progresso de ${kr.title}`}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          updateWorkspace((ws) => ({
                            ...ws,
                            personalOkrs: ws.personalOkrs.map((o) =>
                              o.id === okr.id
                                ? { ...o, keyResults: o.keyResults.map((k) => (k.id === kr.id ? { ...k, progress: val } : k)) }
                                : o,
                            ),
                          }));
                        }}
                        className="w-full accent-emerald-600"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: FINANÇAS PESSOAIS 50/30/20 */}
      {tab === 'financas' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h2 className="font-display font-semibold text-base">Regra 50/30/20 Editável & Reserva</h2>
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

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs flex items-center justify-between">
              <span>Meta Reserva ({profile.emergencyReserveMonthsTarget} meses de custo essencial)</span>
              <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                R$ {Math.round(((profile.monthlyIncome * profile.needsPct) / 100) * profile.emergencyReserveMonthsTarget).toLocaleString('pt-BR')}
              </span>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <h2 className="font-display font-semibold text-base mb-1">Projeção de Acúmulo da Reserva (12 Meses)</h2>
            <p className="text-xs text-slate-500 mb-4">Baseada nos aportes mensais definidos ({profile.investPct}% da renda)</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={projection12m}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                  <XAxis dataKey="mes" tick={{ fontSize: 11 }} stroke="#64748b" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#64748b" />
                  <Tooltip />
                  <Line type="monotone" dataKey="reserva" name="Saldo Projetado (R$)" stroke="#059669" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ALIMENTAÇÃO & MEAL PREP */}
      {tab === 'alimentacao' && (
        <div className="space-y-6">
          {/* Editorial Visual Nutrition Banner */}
          <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 text-white">
            <img
              src={GENERATED_IMAGES.nutrition}
              alt="Planejamento alimentar equilibrado e meal prep"
              referrerPolicy="no-referrer"
              className="w-full h-44 sm:h-52 object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/65 to-slate-950/25 p-5 sm:p-6 flex flex-col justify-between">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                    <Utensils className="w-3.5 h-3.5" /> Nutrição de Alta Performance · TACO & Mifflin-St Jeor
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold mt-1">
                    Painel Alimentar & Metas Corporais
                  </h2>
                </div>
                <div className="flex items-center gap-4 font-mono tabular-nums">
                  <div className="text-right">
                    <div className="text-[10px] uppercase tracking-wider text-slate-300">Cardápio / GET</div>
                    <div className="text-lg font-bold text-emerald-300">
                      {Math.round(mealTotals.kcal)} <span className="text-xs text-slate-300">/ {getMacros.getKcal} kcal</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2 max-w-2xl">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-200">Aderência calórica diária do cardápio</span>
                  <span className="font-mono font-semibold text-emerald-300">
                    {Math.min(100, Math.round((mealTotals.kcal / Math.max(1, getMacros.getKcal)) * 100))}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white/20 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-400 transition-all"
                    style={{ width: `${Math.min(100, Math.round((mealTotals.kcal / Math.max(1, getMacros.getKcal)) * 100))}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Objetivo de Peso & Altura + Visual IMC Gauge */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-emerald-600" />
                  <h3 className="font-display font-semibold text-base">Objetivo de Peso e Altura</h3>
                </div>
                <span className="text-xs font-mono text-slate-500">
                  IMC Atual: <strong className={currentImcStatus.color}>{currentImc}</strong> → Alvo:{' '}
                  <strong className={targetImcStatus.color}>{targetImc}</strong>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Peso Atual vs Objetivo */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                      <Scale className="w-3.5 h-3.5 text-emerald-600" /> Meta de Peso (kg)
                    </span>
                    <span className="text-[11px] font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                      {profile.weightKg === targetWeightKg
                        ? 'Meta atingida'
                        : profile.weightKg > targetWeightKg
                          ? `-${(profile.weightKg - targetWeightKg).toFixed(1)} kg p/ meta`
                          : `+${(targetWeightKg - profile.weightKg).toFixed(1)} kg p/ meta`}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">Peso Atual (kg)</label>
                      <input
                        type="number"
                        step="0.5"
                        value={profile.weightKg}
                        onChange={(e) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            personalProfile: { ...ws.personalProfile, weightKg: Number(e.target.value) },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-emerald-700 dark:text-emerald-400 font-medium mb-1">
                        Objetivo Peso (kg)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        value={targetWeightKg}
                        onChange={(e) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            personalProfile: { ...ws.personalProfile, targetWeightKg: Number(e.target.value) },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-900 font-mono font-semibold text-emerald-700 dark:text-emerald-300"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{
                          width: `${Math.max(
                            8,
                            Math.min(
                              100,
                              100 - (Math.abs(profile.weightKg - targetWeightKg) / Math.max(1, targetWeightKg)) * 100,
                            ),
                          )}%`,
                        }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] font-mono text-slate-500">
                      <span>Atual: {profile.weightKg} kg</span>
                      <span>Objetivo: {targetWeightKg} kg</span>
                    </div>
                  </div>
                </div>

                {/* Altura Atual vs Objetivo */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                      <Ruler className="w-3.5 h-3.5 text-indigo-600" /> Meta de Altura / Postura (cm)
                    </span>
                    <span className="text-[11px] font-mono font-semibold text-indigo-700 dark:text-indigo-400">
                      {profile.heightCm === targetHeightCm
                        ? 'Meta atingida'
                        : `${targetHeightCm > profile.heightCm ? '+' : ''}${(targetHeightCm - profile.heightCm).toFixed(1)} cm`}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">Altura Atual (cm)</label>
                      <input
                        type="number"
                        step="0.5"
                        value={profile.heightCm}
                        onChange={(e) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            personalProfile: { ...ws.personalProfile, heightCm: Number(e.target.value) },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-indigo-700 dark:text-indigo-400 font-medium mb-1">
                        Objetivo Altura (cm)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        value={targetHeightCm}
                        onChange={(e) =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            personalProfile: { ...ws.personalProfile, targetHeightCm: Number(e.target.value) },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-indigo-300 dark:border-indigo-800 bg-white dark:bg-slate-900 font-mono font-semibold text-indigo-700 dark:text-indigo-300"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-indigo-500 transition-all"
                        style={{
                          width: `${Math.max(
                            8,
                            Math.min(100, (profile.heightCm / Math.max(1, targetHeightCm)) * 100),
                          )}%`,
                        }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] font-mono text-slate-500">
                      <span>Atual: {profile.heightCm} cm</span>
                      <span>Objetivo: {targetHeightCm} cm</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Visual IMC Spectrum Gauge */}
              <div className="pt-2 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Escala Visual de IMC — Atual ({currentImc} · {currentImcStatus.label}) vs Objetivo ({targetImc})
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono">Saudável: 18,5 – 24,9</span>
                </div>
                <div className="relative pt-5 pb-2">
                  <div className="h-3 rounded-full overflow-hidden flex">
                    <div className="w-[17.5%] bg-sky-400" title="Abaixo (<18.5)" />
                    <div className="w-[32.5%] bg-emerald-500" title="Saudável (18.5–24.9)" />
                    <div className="w-[25%] bg-amber-400" title="Sobrepeso (25–29.9)" />
                    <div className="w-[25%] bg-red-500" title="Obesidade (30+)" />
                  </div>
                  {/* Current IMC Pin */}
                  <div
                    className="absolute top-0 -translate-x-1/2 flex flex-col items-center transition-all"
                    style={{ left: `${imcToGaugePct(currentImc)}%` }}
                  >
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-900 dark:bg-white text-white dark:text-slate-900">
                      Atual {currentImc}
                    </span>
                    <div className="w-0.5 h-3.5 bg-slate-900 dark:bg-white" />
                  </div>
                  {/* Target IMC Pin */}
                  <div
                    className="absolute bottom-0 -translate-x-1/2 flex flex-col items-center transition-all"
                    style={{ left: `${imcToGaugePct(targetImc)}%` }}
                  >
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-600 border-2 border-white shadow" title={`Objetivo IMC: ${targetImc}`} />
                  </div>
                </div>
                <div className="flex justify-between text-[10px] font-mono text-slate-400">
                  <span>15</span>
                  <span>18,5</span>
                  <span>25,0</span>
                  <span>30,0</span>
                  <span>35+</span>
                </div>
              </div>
            </div>

            {/* Right Column: Macro Donut Chart + Visual Hydration Tracker */}
            <div className="lg:col-span-5 grid grid-cols-1 gap-4">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-display font-semibold text-sm">Distribuição Visual de Macros</h3>
                  <span className="text-[11px] font-mono text-slate-500">{Math.round(mealTotals.kcal)} kcal</span>
                </div>
                <div className="grid grid-cols-12 items-center gap-2">
                  <div className="col-span-6 h-36">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={macroDonutData}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={36}
                          outerRadius={58}
                          paddingAngle={3}
                        >
                          {macroDonutData.map((entry, idx) => (
                            <Cell key={entry.name} fill={MACRO_COLORS[idx % MACRO_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(val) => `${val ?? 0} kcal`} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="col-span-6 space-y-2.5 text-xs">
                    {macroDonutData.map((m, idx) => (
                      <div key={m.name} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: MACRO_COLORS[idx] }} />
                          <span className="text-slate-600 dark:text-slate-300">{m.name}</span>
                        </div>
                        <span className="font-mono font-semibold tabular-nums">{m.grams}g</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Visual Hydration Tracker */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Droplets className="w-4 h-4 text-sky-500" />
                    <h3 className="font-display font-semibold text-sm">Hidratação Diária</h3>
                  </div>
                  <span className="text-xs font-mono font-semibold text-sky-600 dark:text-sky-400">
                    {((waterGlasses * 250) / 1000).toFixed(2)}L / {((waterTarget * 250) / 1000).toFixed(2)}L
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from({ length: waterTarget }, (_, idx) => {
                    const filled = idx < waterGlasses;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            personalProfile: {
                              ...ws.personalProfile,
                              waterGlassesToday: idx + 1 === waterGlasses ? idx : idx + 1,
                            },
                          }))
                        }
                        aria-label={`Copo de água ${idx + 1}`}
                        className={`w-8 h-9 rounded-lg border flex flex-col items-center justify-center transition-all cursor-pointer ${
                          filled
                            ? 'bg-sky-500 border-sky-600 text-white shadow-sm'
                            : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-400 hover:border-sky-300'
                        }`}
                      >
                        <Droplets className="w-3.5 h-3.5" />
                        <span className="text-[9px] font-mono">{idx + 1}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Lower Row: GET Parameters + Shopping List & Modular Meal Plan */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <h3 className="font-display font-semibold text-base">Parâmetros GET (Mifflin-St Jeor) & Compras</h3>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-medium mb-1">Idade</label>
                  <input
                    type="number"
                    value={profile.age}
                    onChange={(e) =>
                      updateWorkspace((ws) => ({ ...ws, personalProfile: { ...ws.personalProfile, age: Number(e.target.value) } }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Fator Atividade</label>
                  <select
                    value={profile.activityFactor}
                    onChange={(e) =>
                      updateWorkspace((ws) => ({
                        ...ws,
                        personalProfile: { ...ws.personalProfile, activityFactor: Number(e.target.value) },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  >
                    <option value={1.2}>1.20 (Sedentário)</option>
                    <option value={1.375}>1.38 (Leve)</option>
                    <option value={1.55}>1.55 (Moderado)</option>
                    <option value={1.725}>1.73 (Intenso)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center font-mono tabular-nums">
                <div>
                  <div className="text-[10px] text-slate-500">GET</div>
                  <div className="font-bold text-emerald-700 dark:text-emerald-400">{getMacros.getKcal}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Prot</div>
                  <div className="font-semibold text-emerald-600">{getMacros.proteinG}g</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Carb</div>
                  <div className="font-semibold text-indigo-600">{getMacros.carbsG}g</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Gord</div>
                  <div className="font-semibold text-amber-600">{getMacros.fatG}g</div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2 text-xs font-semibold mb-2">
                  <ShoppingCart className="w-3.5 h-3.5 text-emerald-600" />
                  Lista Automática de Compras (5 dias Meal Prep)
                </div>
                <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  {shoppingList.map((s) => (
                    <li key={s.id} className="flex justify-between font-mono tabular-nums">
                      <span className="font-sans truncate pr-2">{s.item}</span>
                      <span>{(s.weeklyGrams / 1000).toFixed(2)} kg</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <h3 className="font-display font-semibold text-base">Cardápio Modular (Base TACO Editável)</h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newFoodName.trim()) return;
                  updateWorkspace((ws) => ({
                    ...ws,
                    mealPlan: [
                      ...ws.mealPlan,
                      {
                        id: `meal-${Date.now()}`,
                        day: 'Segunda',
                        mealSlot: newFoodSlot,
                        foodName: newFoodName.trim(),
                        grams: newFoodGrams,
                        kcalPer100g: 145,
                        proteinPer100g: 13,
                        carbsPer100g: 16,
                        fatPer100g: 3,
                      },
                    ],
                  }));
                  setNewFoodName('');
                }}
                className="flex flex-wrap gap-2 text-xs"
              >
                <select
                  value={newFoodSlot}
                  onChange={(e) => setNewFoodSlot(e.target.value as MealItem['mealSlot'])}
                  className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option>Café da Manhã</option>
                  <option>Almoço</option>
                  <option>Lanche</option>
                  <option>Jantar</option>
                </select>
                <input
                  type="text"
                  value={newFoodName}
                  onChange={(e) => setNewFoodName(e.target.value)}
                  placeholder="Alimento / refeição TACO..."
                  className="flex-1 min-w-[160px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <input
                  type="number"
                  value={newFoodGrams}
                  onChange={(e) => setNewFoodGrams(Number(e.target.value))}
                  className="w-20 px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                />
                <button type="submit" className="px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium cursor-pointer">
                  Adicionar
                </button>
              </form>

              <div className="space-y-2.5 text-xs">
                {activeWorkspace.mealPlan.map((m) => {
                  const kcal = Math.round((m.kcalPer100g * m.grams) / 100);
                  const prot = Math.round((m.proteinPer100g * m.grams) / 100);
                  const carb = Math.round((m.carbsPer100g * m.grams) / 100);
                  const fat = Math.round((m.fatPer100g * m.grams) / 100);
                  const totalMacroG = Math.max(1, prot + carb + fat);
                  return (
                    <div
                      key={m.id}
                      className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/60 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-white">{m.foodName}</div>
                          <div className="text-slate-500 font-mono tabular-nums mt-0.5">
                            {m.mealSlot} · {m.grams}g · <strong className="text-emerald-700 dark:text-emerald-400">{kcal} kcal</strong> · P {prot}g · C {carb}g · G {fat}g
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            updateWorkspace((ws) => ({ ...ws, mealPlan: ws.mealPlan.filter((x) => x.id !== m.id) }), 'Refeição removida.')
                          }
                          aria-label={`Remover ${m.foodName}`}
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {/* Stacked Macro Composition Mini-Bar */}
                      <div className="h-1.5 rounded-full overflow-hidden flex bg-slate-200 dark:bg-slate-800">
                        <div className="bg-emerald-500" style={{ width: `${(prot / totalMacroG) * 100}%` }} title={`Proteína ${prot}g`} />
                        <div className="bg-indigo-500" style={{ width: `${(carb / totalMacroG) * 100}%` }} title={`Carboidrato ${carb}g`} />
                        <div className="bg-amber-500" style={{ width: `${(fat / totalMacroG) * 100}%` }} title={`Gordura ${fat}g`} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: EXERCÍCIO FÍSICO */}
      {tab === 'treino' && (
        <div className="space-y-6">
          {/* Editorial Visual Fitness Banner */}
          <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 text-white">
            <img
              src={GENERATED_IMAGES.fitness}
              alt="Ambiente de treinamento de força e resistência"
              referrerPolicy="no-referrer"
              className="w-full h-44 sm:h-52 object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/92 via-slate-950/70 to-slate-950/25 p-5 sm:p-6 flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                  <Dumbbell className="w-3.5 h-3.5" /> Força · Resistência Zona 2 · Mobilidade Articular
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-bold mt-1">
                  Painel Visual de Treinamento & Sobrecarga
                </h2>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl">
                <div className="rounded-xl bg-white/10 backdrop-blur-sm border border-white/15 px-3 py-2">
                  <div className="text-[10px] text-slate-300 uppercase">Sessões</div>
                  <div className="font-mono text-lg font-bold">{workoutSummary.totalSessions}</div>
                </div>
                <div className="rounded-xl bg-white/10 backdrop-blur-sm border border-white/15 px-3 py-2">
                  <div className="text-[10px] text-slate-300 uppercase">Volume Total</div>
                  <div className="font-mono text-lg font-bold text-indigo-300">
                    {(workoutSummary.totalVolume / 1000).toFixed(1)}t
                  </div>
                </div>
                <div className="rounded-xl bg-white/10 backdrop-blur-sm border border-white/15 px-3 py-2">
                  <div className="text-[10px] text-slate-300 uppercase">Carga Máx.</div>
                  <div className="font-mono text-lg font-bold text-emerald-300">{workoutSummary.maxLoad} kg</div>
                </div>
                <div className="rounded-xl bg-white/10 backdrop-blur-sm border border-white/15 px-3 py-2">
                  <div className="text-[10px] text-slate-300 uppercase">RPE Médio</div>
                  <div className="font-mono text-lg font-bold text-amber-300">{workoutSummary.avgRpe}/10</div>
                </div>
              </div>
            </div>
          </div>

          {/* Visual Analytics Row: Anatomical Focus Map + Weekly Consistency + Modality Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Anatomical Muscle Focus SVG Card */}
            <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-indigo-600" />
                  <h3 className="font-display font-semibold text-sm">Mapa de Foco Muscular</h3>
                </div>
                <span className="text-[10px] font-mono text-slate-400">Ativo nos treinos</span>
              </div>

              <div className="flex items-center justify-around gap-3 py-1">
                <svg viewBox="0 0 140 215" className="w-32 h-48 shrink-0" aria-label="Mapa muscular trabalhado">
                  {/* Head */}
                  <circle cx="70" cy="22" r="13" className="fill-slate-300 dark:fill-slate-700" />
                  {/* Shoulders & Chest (Upper Push) */}
                  <rect
                    x="44"
                    y="40"
                    width="52"
                    height="32"
                    rx="10"
                    fill={workoutSummary.muscles.upperPush ? '#4F46E5' : '#cbd5e1'}
                    fillOpacity={workoutSummary.muscles.upperPush ? 0.9 : 0.45}
                  />
                  {/* Arms */}
                  <rect
                    x="24"
                    y="44"
                    width="14"
                    height="56"
                    rx="7"
                    fill={workoutSummary.muscles.upperPush || workoutSummary.muscles.upperPull ? '#6366F1' : '#cbd5e1'}
                    fillOpacity={workoutSummary.muscles.upperPush || workoutSummary.muscles.upperPull ? 0.8 : 0.45}
                  />
                  <rect
                    x="102"
                    y="44"
                    width="14"
                    height="56"
                    rx="7"
                    fill={workoutSummary.muscles.upperPush || workoutSummary.muscles.upperPull ? '#6366F1' : '#cbd5e1'}
                    fillOpacity={workoutSummary.muscles.upperPush || workoutSummary.muscles.upperPull ? 0.8 : 0.45}
                  />
                  {/* Core / Torso */}
                  <rect
                    x="49"
                    y="75"
                    width="42"
                    height="36"
                    rx="8"
                    fill={workoutSummary.muscles.core ? '#F59E0B' : '#cbd5e1'}
                    fillOpacity={workoutSummary.muscles.core ? 0.9 : 0.45}
                  />
                  {/* Legs / Quads */}
                  <rect
                    x="46"
                    y="116"
                    width="20"
                    height="78"
                    rx="9"
                    fill={workoutSummary.muscles.legs ? '#10B981' : '#cbd5e1'}
                    fillOpacity={workoutSummary.muscles.legs ? 0.9 : 0.45}
                  />
                  <rect
                    x="74"
                    y="116"
                    width="20"
                    height="78"
                    rx="9"
                    fill={workoutSummary.muscles.legs ? '#10B981' : '#cbd5e1'}
                    fillOpacity={workoutSummary.muscles.legs ? 0.9 : 0.45}
                  />
                  {/* Heart Pulse badge for Cardio Zona 2 */}
                  {workoutSummary.muscles.cardio && (
                    <circle cx="80" cy="54" r="6" fill="#EF4444" stroke="#ffffff" strokeWidth="1.5" />
                  )}
                </svg>

                <div className="space-y-2 text-xs flex-1">
                  {[
                    { label: 'Peito / Empurrar', active: workoutSummary.muscles.upperPush, color: 'bg-indigo-600' },
                    { label: 'Core / Mobilidade', active: workoutSummary.muscles.core, color: 'bg-amber-500' },
                    { label: 'Pernas / Posterior', active: workoutSummary.muscles.legs, color: 'bg-emerald-500' },
                    { label: 'Cardio Zona 2', active: workoutSummary.muscles.cardio, color: 'bg-red-500' },
                  ].map((g) => (
                    <div key={g.label} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                        <span className={`w-2.5 h-2.5 rounded-full ${g.active ? g.color : 'bg-slate-300 dark:bg-slate-700'}`} />
                        {g.label}
                      </span>
                      <span className={`text-[10px] font-mono font-semibold ${g.active ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
                        {g.active ? 'Ativo' : '—'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Modality Distribution Chart + Weekly Consistency Strip */}
            <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <HeartPulse className="w-4 h-4 text-emerald-600" />
                  <h3 className="font-display font-semibold text-sm">Equilíbrio por Modalidade</h3>
                </div>
                <p className="text-[11px] text-slate-500 mb-3">Sessões registradas por estímulo físico</p>
                <div className="h-32">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={workoutSummary.modalityCounts} layout="vertical" margin={{ left: 6, right: 14 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.18} />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} stroke="#64748b" />
                      <YAxis type="category" dataKey="name" width={92} tick={{ fontSize: 10 }} stroke="#64748b" />
                      <Tooltip />
                      <Bar dataKey="sessoes" name="Sessões" radius={[0, 6, 6, 0]}>
                        {workoutSummary.modalityCounts.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Weekly Activity Strip */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-2">
                  Consistência da Semana (Seg – Dom)
                </div>
                <div className="grid grid-cols-7 gap-1.5 text-center">
                  {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((day, i) => {
                    const active = i < Math.min(7, workoutSummary.totalSessions);
                    return (
                      <div
                        key={day}
                        className={`py-1.5 rounded-lg text-[10px] font-semibold ${
                          active
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/40'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                        }`}
                      >
                        <div>{day}</div>
                        <div className={`w-1.5 h-1.5 rounded-full mx-auto mt-1 ${active ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`} />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Progressive Overload Area/Line Chart */}
            <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Flame className="w-4 h-4 text-amber-500" />
                  <h3 className="font-display font-semibold text-sm">Sobrecarga Progressiva</h3>
                </div>
                <p className="text-[11px] text-slate-500 mb-3">Evolução de carga (kg) nas sessões resistidas</p>
              </div>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={overloadChart}>
                    <defs>
                      <linearGradient id="overloadGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="#4F46E5" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="#64748b" />
                    <YAxis tick={{ fontSize: 10 }} stroke="#64748b" />
                    <Tooltip />
                    <Area type="monotone" dataKey="carga" name="Carga (kg)" stroke="#4F46E5" strokeWidth={2.5} fill="url(#overloadGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Training Log with Visual RPE Meters */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h3 className="font-display font-semibold text-base">Training Log (Resistido · Zona 2 · Mobilidade)</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newExercise.trim()) return;
                updateWorkspace((ws) => ({
                  ...ws,
                  workouts: [
                    ...ws.workouts,
                    {
                      id: `w-${Date.now()}`,
                      date: '2026-12-15',
                      modality: newModality,
                      exercise: newExercise.trim(),
                      sets: 4,
                      reps: 8,
                      loadKg: newLoad,
                      rpe: newRpe,
                    },
                  ],
                }));
                setNewExercise('');
              }}
              className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs"
            >
              <select
                value={newModality}
                onChange={(e) => setNewModality(e.target.value as WorkoutSession['modality'])}
                className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option>Resistido</option>
                <option>Aeróbico Zona 2</option>
                <option>Mobilidade</option>
              </select>
              <input
                type="text"
                value={newExercise}
                onChange={(e) => setNewExercise(e.target.value)}
                placeholder="Exercício (ex.: Agachamento, Corrida)..."
                className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="number"
                value={newLoad}
                onChange={(e) => setNewLoad(Number(e.target.value))}
                placeholder="Carga (kg)"
                className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
              <input
                type="number"
                min={1}
                max={10}
                step={0.5}
                value={newRpe}
                onChange={(e) => setNewRpe(Number(e.target.value))}
                placeholder="RPE (1-10)"
                className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
              <button type="submit" className="px-3 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold cursor-pointer">
                Registrar
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {activeWorkspace.workouts.map((w) => {
                const modColor = MODALITY_COLORS[w.modality];
                const rpePct = Math.min(100, Math.max(10, (w.rpe / 10) * 100));
                return (
                  <div
                    key={w.id}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/60 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div className="w-1.5 self-stretch rounded-full shrink-0" style={{ backgroundColor: modColor }} />
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900 dark:text-white truncate">{w.exercise}</span>
                          <span className="font-mono text-[11px] text-slate-500 shrink-0">{w.date}</span>
                        </div>
                        <div className="text-slate-500 font-mono tabular-nums">
                          {w.modality} · {w.sets}×{w.reps} {w.loadKg > 0 ? `@ ${w.loadKg}kg` : ''}
                        </div>
                        {/* Visual RPE Intensity Bar */}
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono text-slate-400">RPE {w.rpe}/10</span>
                          <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${rpePct}%`,
                                backgroundColor: w.rpe >= 8.5 ? '#EF4444' : w.rpe >= 7 ? '#F59E0B' : '#10B981',
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateWorkspace((ws) => ({ ...ws, workouts: ws.workouts.filter((x) => x.id !== w.id) }), 'Sessão de treino excluída.')
                      }
                      aria-label={`Excluir ${w.exercise}`}
                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: PROJETO CASA 3D */}
      {tab === 'casa3d' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7">
              <Viewer3D preset="casa" heightClass="h-[380px]" title="Casa 3D · Inspeção Orbital e Upload .GLB" />
            </div>
            <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col">
              <img
                src={GENERATED_IMAGES.casa3d}
                alt="Render fotorrealista Cycles da Casa 3D"
                referrerPolicy="no-referrer"
                className="w-full h-48 object-cover"
              />
              <div className="p-5 flex-1 space-y-3">
                <h2 className="font-display font-semibold text-base">Checklist de Fases (Laser → Cycles)</h2>
                <div className="space-y-2 text-xs">
                  {profile.houseChecklist.map((c) => (
                    <label key={c.id} className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={c.done}
                        onChange={() =>
                          updateWorkspace((ws) => ({
                            ...ws,
                            personalProfile: {
                              ...ws.personalProfile,
                              houseChecklist: ws.personalProfile.houseChecklist.map((x) => (x.id === c.id ? { ...x, done: !x.done } : x)),
                            },
                          }))
                        }
                        className="mt-0.5 rounded border-slate-300"
                      />
                      <span className={c.done ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-200'}>{c.phase}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display font-semibold text-base">Lista de Cômodos e Levantamento Métrico</h3>
              <span className="font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                Área Total: {totalHouseM2} m²
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newRoomName.trim()) return;
                updateWorkspace((ws) => ({
                  ...ws,
                  houseRooms: [
                    ...ws.houseRooms,
                    { id: `hr-${Date.now()}`, name: newRoomName.trim(), widthM: newRoomW, lengthM: newRoomL, ceilingM: 2.9, phaseDone: false, notes: '' },
                  ],
                }));
                setNewRoomName('');
              }}
              className="flex flex-wrap gap-2 text-xs"
            >
              <input
                type="text"
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                placeholder="Nome do cômodo..."
                className="flex-1 min-w-[180px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input type="number" step="0.1" value={newRoomW} onChange={(e) => setNewRoomW(Number(e.target.value))} className="w-24 px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" placeholder="Larg (m)" />
              <input type="number" step="0.1" value={newRoomL} onChange={(e) => setNewRoomL(Number(e.target.value))} className="w-24 px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" placeholder="Comp (m)" />
              <button type="submit" className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium">
                + Cômodo
              </button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {activeWorkspace.houseRooms.map((r) => (
                <div key={r.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{r.name}</span>
                    <button
                      type="button"
                      onClick={() => updateWorkspace((ws) => ({ ...ws, houseRooms: ws.houseRooms.filter((x) => x.id !== r.id) }), 'Cômodo removido.')}
                      aria-label={`Remover ${r.name}`}
                      className="text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="font-mono text-slate-500 tabular-nums">
                    {r.widthM}m × {r.lengthM}m · <strong>{(r.widthM * r.lengthM).toFixed(1)} m²</strong>
                  </div>
                  {r.notes && <div className="text-[11px] text-slate-500">{r.notes}</div>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
