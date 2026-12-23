import type {
  DailyIncomeConfig,
  DailyIncomeEntry,
  DailyMoneyAction,
  DailyMoneyCategory,
  DailyMoneyWorkspace,
} from '../types/platform';

export const DEFAULT_INCOME_STREAMS: string[] = [
  'Estúdio 3D',
  'Serviços / Freelance',
  'Produtos Digitais',
  'Vendas Diretas',
  'Aluguel / Operação',
  'Conteúdo / Afiliados',
];

export const DAILY_MONEY_CATEGORIES: DailyMoneyCategory[] = [
  'Prospecção',
  'Vendas',
  'Entrega',
  'Marketing',
  'Cobrança',
  'Produto',
];

export const STREAM_COLORS: string[] = [
  '#10B981', // Emerald
  '#2563EB', // Blue
  '#F59E0B', // Amber
  '#8B5CF6', // Violet
  '#06B6D4', // Cyan
  '#EC4899', // Pink
  '#EA580C', // Orange
  '#64748B', // Slate
];

const WEEKDAY_SHORT_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function getLocalTodayIso(referenceDate: Date = new Date()): string {
  const y = referenceDate.getFullYear();
  const m = String(referenceDate.getMonth() + 1).padStart(2, '0');
  const d = String(referenceDate.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftIsoDate(dateIso: string, deltaDays: number): string {
  const parts = dateIso.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return dateIso;
  const dt = new Date(parts[0], parts[1] - 1, parts[2] + deltaDays);
  return getLocalTodayIso(dt);
}

export function formatIsoShortPt(dateIso: string): string {
  const parts = dateIso.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return dateIso;
  return `${String(parts[2]).padStart(2, '0')}/${String(parts[1]).padStart(2, '0')}`;
}

export function getWeekdayIndexFromIso(dateIso: string): number {
  const parts = dateIso.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return 0;
  return new Date(parts[0], parts[1] - 1, parts[2]).getDay();
}

export function formatIsoWithWeekdayPt(dateIso: string): string {
  const wd = WEEKDAY_SHORT_PT[getWeekdayIndexFromIso(dateIso)] || '';
  return `${wd}, ${formatIsoShortPt(dateIso)}`;
}

export function createEmptyDailyMoneyWorkspace(): DailyMoneyWorkspace {
  return {
    config: {
      dailyGoal: 500,
      monthlyGoal: 12000,
      workDaysPerMonth: 24,
      streams: [...DEFAULT_INCOME_STREAMS],
    },
    actions: [],
    entries: [],
  };
}

export function buildSeedDailyMoneyWorkspace(todayIso: string = getLocalTodayIso()): DailyMoneyWorkspace {
  const config: DailyIncomeConfig = {
    dailyGoal: 500,
    monthlyGoal: 12000,
    workDaysPerMonth: 24,
    streams: [...DEFAULT_INCOME_STREAMS],
  };

  // Historical 13 days before today (deterministic, realistic variability for charts & streaks)
  const historySpec: Array<{
    offset: number;
    actions: Array<{
      title: string;
      stream: string;
      category: DailyMoneyCategory;
      minutes: number;
      expected: number;
      earned: number;
      done: boolean;
      time: string;
    }>;
    extraEntry?: {
      title: string;
      stream: string;
      amount: number;
      cost: number;
      method: DailyIncomeEntry['paymentMethod'];
    };
  }> = [
    {
      offset: -13,
      actions: [
        { title: 'Prospecção ativa de 10 arquitetos (ArchViz)', stream: 'Estúdio 3D', category: 'Prospecção', minutes: 45, expected: 200, earned: 220, done: true, time: '09:00' },
        { title: 'Entrega de pacote de 3 renders internos', stream: 'Estúdio 3D', category: 'Entrega', minutes: 120, expected: 320, earned: 320, done: true, time: '14:00' },
      ],
      extraEntry: { title: 'Venda guia digital 3D', stream: 'Produtos Digitais', amount: 79, cost: 18, method: 'Plataforma' },
    },
    {
      offset: -12,
      actions: [
        { title: 'Follow-up de 5 orçamentos abertos no WhatsApp', stream: 'Serviços / Freelance', category: 'Vendas', minutes: 40, expected: 250, earned: 250, done: true, time: '09:30' },
        { title: 'Consultoria técnica CAD 1h', stream: 'Serviços / Freelance', category: 'Entrega', minutes: 60, expected: 180, earned: 180, done: true, time: '15:00' },
      ],
      extraEntry: { title: 'Anúncio tráfego pago + venda kit', stream: 'Produtos Digitais', amount: 110, cost: 45, method: 'Cartão' },
    },
    {
      offset: -11,
      actions: [
        { title: 'Diária aluguel quarto executivo', stream: 'Aluguel / Operação', category: 'Cobrança', minutes: 25, expected: 190, earned: 190, done: true, time: '10:00' },
        { title: 'Publicar Reels de antes/depois + CTA de orçamento', stream: 'Conteúdo / Afiliados', category: 'Marketing', minutes: 60, expected: 150, earned: 95, done: true, time: '16:30' },
      ],
    },
    {
      offset: -10,
      actions: [
        { title: 'Fechamento de sinal 50% projeto fachada 3D', stream: 'Estúdio 3D', category: 'Vendas', minutes: 50, expected: 450, earned: 450, done: true, time: '10:30' },
        { title: 'Venda direta de peça impressa 3D sob demanda', stream: 'Vendas Diretas', category: 'Produto', minutes: 45, expected: 140, earned: 140, done: true, time: '14:30' },
      ],
      extraEntry: { title: 'Insumos filamento + frete', stream: 'Vendas Diretas', amount: 0, cost: 38, method: 'PIX' },
    },
    {
      offset: -9,
      actions: [
        { title: 'Envio de 8 propostas personalizadas para clínicas', stream: 'Estúdio 3D', category: 'Prospecção', minutes: 50, expected: 200, earned: 0, done: false, time: '09:00' },
        { title: 'Revisão e entrega final de modelagem mecânica', stream: 'Serviços / Freelance', category: 'Entrega', minutes: 110, expected: 380, earned: 380, done: true, time: '13:30' },
      ],
      extraEntry: { title: 'Comissão afiliado software', stream: 'Conteúdo / Afiliados', amount: 165, cost: 0, method: 'Plataforma' },
    },
    {
      offset: -8,
      actions: [
        { title: 'Diária quarto + taxa limpeza', stream: 'Aluguel / Operação', category: 'Cobrança', minutes: 30, expected: 210, earned: 210, done: true, time: '11:00' },
        { title: 'Pacote 2 vendas e-book técnico', stream: 'Produtos Digitais', category: 'Vendas', minutes: 35, expected: 160, earned: 158, done: true, time: '17:00' },
      ],
    },
    {
      offset: -7,
      actions: [
        { title: 'Venda rápida domingo — 3 templates de planilha', stream: 'Produtos Digitais', category: 'Produto', minutes: 40, expected: 240, earned: 270, done: true, time: '11:30' },
        { title: 'Diária final de semana', stream: 'Aluguel / Operação', category: 'Cobrança', minutes: 20, expected: 240, earned: 240, done: true, time: '15:00' },
      ],
    },
    {
      offset: -6,
      actions: [
        { title: 'Prospecção 12 leads qualificados LinkedIn/IG', stream: 'Estúdio 3D', category: 'Prospecção', minutes: 55, expected: 250, earned: 300, done: true, time: '08:30' },
        { title: 'Cobrança parcela final cliente Studio', stream: 'Estúdio 3D', category: 'Cobrança', minutes: 20, expected: 350, earned: 350, done: true, time: '11:00' },
      ],
      extraEntry: { title: 'Custo tráfego + ferramentas', stream: 'Estúdio 3D', amount: 0, cost: 52, method: 'Cartão' },
    },
    {
      offset: -5,
      actions: [
        { title: 'Reunião de fechamento de serviço de animação', stream: 'Estúdio 3D', category: 'Vendas', minutes: 45, expected: 400, earned: 420, done: true, time: '10:00' },
        { title: 'Mentoria individual 1h engenharia/3D', stream: 'Serviços / Freelance', category: 'Entrega', minutes: 60, expected: 180, earned: 180, done: true, time: '16:00' },
      ],
    },
    {
      offset: -4,
      actions: [
        { title: 'Oferta relâmpago nos Stories com link PIX', stream: 'Produtos Digitais', category: 'Marketing', minutes: 35, expected: 220, earned: 237, done: true, time: '09:30' },
        { title: 'Entrega peças protótipo sob encomenda', stream: 'Vendas Diretas', category: 'Entrega', minutes: 75, expected: 290, earned: 290, done: true, time: '14:30' },
      ],
      extraEntry: { title: 'Custo embalagem e envio', stream: 'Vendas Diretas', amount: 0, cost: 34, method: 'PIX' },
    },
    {
      offset: -3,
      actions: [
        { title: 'Follow-up de clientes antigos (upsell render)', stream: 'Estúdio 3D', category: 'Vendas', minutes: 40, expected: 360, earned: 360, done: true, time: '09:00' },
        { title: 'Diária aluguel quarto', stream: 'Aluguel / Operação', category: 'Cobrança', minutes: 20, expected: 195, earned: 195, done: true, time: '12:00' },
      ],
    },
    {
      offset: -2,
      actions: [
        { title: 'Fechamento pacote 4 renders comerciais', stream: 'Estúdio 3D', category: 'Vendas', minutes: 50, expected: 480, earned: 480, done: true, time: '10:00' },
        { title: 'Venda templates + comissões afiliado', stream: 'Conteúdo / Afiliados', category: 'Marketing', minutes: 45, expected: 160, earned: 145, done: true, time: '15:30' },
      ],
      extraEntry: { title: 'Impulsionamento Reels oferta', stream: 'Conteúdo / Afiliados', amount: 0, cost: 40, method: 'Cartão' },
    },
    {
      offset: -1,
      actions: [
        { title: 'Entrega de consultoria de precificação & CAD', stream: 'Serviços / Freelance', category: 'Entrega', minutes: 90, expected: 320, earned: 320, done: true, time: '09:30' },
        { title: 'Diária quarto + venda direta acessório', stream: 'Aluguel / Operação', category: 'Cobrança', minutes: 30, expected: 230, earned: 230, done: true, time: '14:00' },
      ],
    },
  ];

  const actions: DailyMoneyAction[] = [];
  const entries: DailyIncomeEntry[] = [];

  historySpec.forEach((daySpec, dIdx) => {
    const date = shiftIsoDate(todayIso, daySpec.offset);
    daySpec.actions.forEach((a, aIdx) => {
      actions.push({
        id: `dm-act-h-${dIdx}-${aIdx}`,
        date,
        title: a.title,
        stream: a.stream,
        category: a.category,
        priority: a.expected >= 300 ? 'Alta' : 'Média',
        startTime: a.time,
        estimatedMinutes: a.minutes,
        expectedAmount: a.expected,
        earnedAmount: a.done ? a.earned : 0,
        status: a.done ? 'Concluído' : 'Pendente',
        isRecurringDaily: aIdx === 0,
        isTemplateSeed: true,
      });
    });
    if (daySpec.extraEntry) {
      entries.push({
        id: `dm-ent-h-${dIdx}`,
        date,
        title: daySpec.extraEntry.title,
        stream: daySpec.extraEntry.stream,
        amount: daySpec.extraEntry.amount,
        cost: daySpec.extraEntry.cost,
        paymentMethod: daySpec.extraEntry.method,
        time: '18:00',
        isTemplateSeed: true,
      });
    }
  });

  // Today's clear, actionable daily money playbook (mix of done, in-progress, and pending)
  const todayActions: DailyMoneyAction[] = [
    {
      id: 'dm-act-today-1',
      date: todayIso,
      title: 'Prospectar 10 escritórios de arquitetura com portfólio 3D e oferta direta',
      stream: 'Estúdio 3D',
      category: 'Prospecção',
      priority: 'Alta',
      startTime: '08:30',
      estimatedMinutes: 45,
      expectedAmount: 180,
      earnedAmount: 180,
      status: 'Concluído',
      notes: 'Enviar mensagem curta + 2 renders de alto impacto + proposta de entrega em 72h.',
      isRecurringDaily: true,
      isTemplateSeed: true,
    },
    {
      id: 'dm-act-today-2',
      date: todayIso,
      title: 'Confirmar recebimento PIX da diária de aluguel / operação',
      stream: 'Aluguel / Operação',
      category: 'Cobrança',
      priority: 'Alta',
      startTime: '10:00',
      estimatedMinutes: 20,
      expectedAmount: 195,
      earnedAmount: 195,
      status: 'Concluído',
      notes: 'Conferir comprovante e enviar instruções de check-in.',
      isRecurringDaily: false,
      isTemplateSeed: true,
    },
    {
      id: 'dm-act-today-3',
      date: todayIso,
      title: 'Fazer follow-up nos 4 orçamentos quentes e fechar sinal de 50%',
      stream: 'Estúdio 3D',
      category: 'Vendas',
      priority: 'Alta',
      startTime: '11:30',
      estimatedMinutes: 40,
      expectedAmount: 250,
      earnedAmount: 0,
      status: 'Em execução',
      notes: 'Oferecer bônus de 1 imagem extra fechando ainda hoje.',
      isRecurringDaily: true,
      isTemplateSeed: true,
    },
    {
      id: 'dm-act-today-4',
      date: todayIso,
      title: 'Publicar Reels de bastidores + link de checkout do produto digital',
      stream: 'Produtos Digitais',
      category: 'Marketing',
      priority: 'Média',
      startTime: '14:30',
      estimatedMinutes: 50,
      expectedAmount: 140,
      earnedAmount: 0,
      status: 'Pendente',
      notes: 'CTA claro nos primeiros 3 segundos e link direto nos Stories.',
      isRecurringDaily: true,
      isTemplateSeed: true,
    },
    {
      id: 'dm-act-today-5',
      date: todayIso,
      title: 'Entregar pacote freelance de modelagem CAD e liberar parcela final',
      stream: 'Serviços / Freelance',
      category: 'Entrega',
      priority: 'Alta',
      startTime: '16:00',
      estimatedMinutes: 75,
      expectedAmount: 220,
      earnedAmount: 0,
      status: 'Pendente',
      notes: 'Enviar arquivos STEP + renderização final + chave PIX.',
      isRecurringDaily: false,
      isTemplateSeed: true,
    },
  ];

  actions.push(...todayActions);

  entries.push({
    id: 'dm-ent-today-1',
    date: todayIso,
    title: 'Venda automática template de gestão (checkout)',
    stream: 'Produtos Digitais',
    amount: 79,
    cost: 22,
    paymentMethod: 'Plataforma',
    time: '09:42',
    notes: 'Taxa de plataforma + tráfego diário contabilizados no custo.',
    isTemplateSeed: true,
  });

  return {
    config,
    actions,
    entries,
  };
}

export interface DaySummaryMetrics {
  date: string;
  dailyGoal: number;
  grossEarned: number;
  actionEarned: number;
  entryEarned: number;
  totalCosts: number;
  netProfit: number;
  marginPct: number;
  goalProgressPct: number;
  gapToGoal: number;
  surplusOverGoal: number;
  projectedFromPending: number;
  plannedTotal: number;
  planCoversGoal: boolean;
  actionsTotal: number;
  actionsDone: number;
  actionCompletionPct: number;
  focusedMinutes: number;
  plannedMinutes: number;
  effectiveHourlyRate: number;
}

export function computeDaySummary(
  workspace: DailyMoneyWorkspace,
  dateIso: string,
): DaySummaryMetrics {
  const dailyGoal = Math.max(1, Number(workspace.config.dailyGoal) || 500);
  const dayActions = workspace.actions.filter((a) => a.date === dateIso);
  const dayEntries = workspace.entries.filter((e) => e.date === dateIso);

  let actionEarned = 0;
  let projectedFromPending = 0;
  let actionsDone = 0;
  let focusedMinutes = 0;
  let plannedMinutes = 0;

  for (const a of dayActions) {
    const mins = Math.max(0, Number(a.estimatedMinutes) || 0);
    plannedMinutes += mins;
    if (a.status === 'Concluído') {
      actionsDone += 1;
      actionEarned += Math.max(0, Number(a.earnedAmount) || 0);
      focusedMinutes += mins;
    } else {
      projectedFromPending += Math.max(0, Number(a.expectedAmount) || 0);
    }
  }

  let entryEarned = 0;
  let totalCosts = 0;
  for (const e of dayEntries) {
    entryEarned += Math.max(0, Number(e.amount) || 0);
    totalCosts += Math.max(0, Number(e.cost) || 0);
  }

  const grossEarned = actionEarned + entryEarned;
  const netProfit = grossEarned - totalCosts;
  const marginPct = grossEarned > 0 ? Math.round((netProfit / grossEarned) * 100) : 0;
  const goalProgressPct = Math.round((grossEarned / dailyGoal) * 100);
  const gapToGoal = Math.max(0, dailyGoal - grossEarned);
  const surplusOverGoal = Math.max(0, grossEarned - dailyGoal);
  const plannedTotal = grossEarned + projectedFromPending;
  const actionsTotal = dayActions.length;
  const actionCompletionPct = actionsTotal > 0 ? Math.round((actionsDone / actionsTotal) * 100) : 0;
  const effectiveHourlyRate = focusedMinutes > 0 ? Math.round((grossEarned / (focusedMinutes / 60)) * 100) / 100 : 0;

  return {
    date: dateIso,
    dailyGoal,
    grossEarned,
    actionEarned,
    entryEarned,
    totalCosts,
    netProfit,
    marginPct,
    goalProgressPct,
    gapToGoal,
    surplusOverGoal,
    projectedFromPending,
    plannedTotal,
    planCoversGoal: plannedTotal >= dailyGoal,
    actionsTotal,
    actionsDone,
    actionCompletionPct,
    focusedMinutes,
    plannedMinutes,
    effectiveHourlyRate,
  };
}

export interface DailySeriesPoint {
  date: string;
  label: string;
  shortLabel: string;
  earned: number;
  profit: number;
  cost: number;
  goal: number;
  cumulativeEarned: number;
  cumulativeGoal: number;
  actionsDone: number;
  actionsTotal: number;
  hitGoal: boolean;
}

export interface StreamMetric {
  stream: string;
  earned: number;
  cost: number;
  profit: number;
  sharePct: number;
  count: number;
  color: string;
}

export interface CategoryMetric {
  category: DailyMoneyCategory;
  expected: number;
  earned: number;
  doneCount: number;
  totalCount: number;
  conversionPct: number;
}

export interface WeekdayMetric {
  weekday: string;
  avgEarned: number;
  daysCount: number;
}

export interface PeriodMetrics {
  periodDays: number;
  dailySeries: DailySeriesPoint[];
  totalEarned: number;
  totalProfit: number;
  totalCost: number;
  totalGoal: number;
  avgDailyEarned: number;
  avgDailyProfit: number;
  bestDay: { date: string; label: string; earned: number } | null;
  daysHitGoal: number;
  consistencyPct: number;
  currentStreakDays: number;
  projectedMonthlyEarned: number;
  monthlyGoalProgressPct: number;
  avgHourlyRate: number;
  streamBreakdown: StreamMetric[];
  categoryBreakdown: CategoryMetric[];
  weekdayPerformance: WeekdayMetric[];
}

export function computePeriodMetrics(
  workspace: DailyMoneyWorkspace,
  endDateIso: string,
  periodDays: 7 | 14 | 30,
): PeriodMetrics {
  const dailyGoal = Math.max(1, Number(workspace.config.dailyGoal) || 500);
  const workDays = Math.max(1, Number(workspace.config.workDaysPerMonth) || 24);
  const monthlyGoal = Math.max(1, Number(workspace.config.monthlyGoal) || dailyGoal * workDays);

  const dateWindow: string[] = [];
  for (let i = periodDays - 1; i >= 0; i--) {
    dateWindow.push(shiftIsoDate(endDateIso, -i));
  }
  const dateSet = new Set(dateWindow);

  let cumulativeEarned = 0;
  let cumulativeGoal = 0;
  let totalEarned = 0;
  let totalProfit = 0;
  let totalCost = 0;
  let daysHitGoal = 0;
  let totalFocusedMin = 0;
  let bestDay: { date: string; label: string; earned: number } | null = null;

  const weekdayTotals = Array.from({ length: 7 }, () => ({ sum: 0, count: 0 }));

  const dailySeries: DailySeriesPoint[] = dateWindow.map((date) => {
    const day = computeDaySummary(workspace, date);
    cumulativeEarned += day.grossEarned;
    cumulativeGoal += dailyGoal;
    totalEarned += day.grossEarned;
    totalProfit += day.netProfit;
    totalCost += day.totalCosts;
    totalFocusedMin += day.focusedMinutes;
    const hitGoal = day.grossEarned >= dailyGoal;
    if (hitGoal) daysHitGoal += 1;

    if (!bestDay || day.grossEarned > bestDay.earned) {
      bestDay = {
        date,
        label: formatIsoWithWeekdayPt(date),
        earned: day.grossEarned,
      };
    }

    const wdIdx = getWeekdayIndexFromIso(date);
    weekdayTotals[wdIdx].sum += day.grossEarned;
    weekdayTotals[wdIdx].count += 1;

    return {
      date,
      label: formatIsoWithWeekdayPt(date),
      shortLabel: formatIsoShortPt(date),
      earned: day.grossEarned,
      profit: day.netProfit,
      cost: day.totalCosts,
      goal: dailyGoal,
      cumulativeEarned,
      cumulativeGoal,
      actionsDone: day.actionsDone,
      actionsTotal: day.actionsTotal,
      hitGoal,
    };
  });

  // Compute current streak ending at endDateIso (if today isn't hit yet, check consecutive days ending yesterday)
  let currentStreakDays = 0;
  const lastIdx = dailySeries.length - 1;
  const startStreakIdx =
    lastIdx >= 0 && dailySeries[lastIdx].hitGoal
      ? lastIdx
      : lastIdx - 1;
  for (let i = startStreakIdx; i >= 0; i--) {
    if (dailySeries[i].hitGoal) currentStreakDays += 1;
    else break;
  }

  // Stream breakdown within the selected period
  const streamMap = new Map<string, { earned: number; cost: number; count: number }>();
  for (const a of workspace.actions) {
    if (!dateSet.has(a.date) || a.status !== 'Concluído') continue;
    const key = a.stream || 'Outros';
    const cur = streamMap.get(key) || { earned: 0, cost: 0, count: 0 };
    cur.earned += Math.max(0, Number(a.earnedAmount) || 0);
    cur.count += 1;
    streamMap.set(key, cur);
  }
  for (const e of workspace.entries) {
    if (!dateSet.has(e.date)) continue;
    const key = e.stream || 'Outros';
    const cur = streamMap.get(key) || { earned: 0, cost: 0, count: 0 };
    cur.earned += Math.max(0, Number(e.amount) || 0);
    cur.cost += Math.max(0, Number(e.cost) || 0);
    if (e.amount > 0) cur.count += 1;
    streamMap.set(key, cur);
  }

  const streamTotalEarned = Array.from(streamMap.values()).reduce((s, x) => s + x.earned, 0);
  const streamBreakdown: StreamMetric[] = Array.from(streamMap.entries())
    .map(([stream, v], idx) => ({
      stream,
      earned: v.earned,
      cost: v.cost,
      profit: v.earned - v.cost,
      sharePct: streamTotalEarned > 0 ? Math.round((v.earned / streamTotalEarned) * 100) : 0,
      count: v.count,
      color: STREAM_COLORS[idx % STREAM_COLORS.length],
    }))
    .sort((a, b) => b.earned - a.earned);

  // Category conversion breakdown
  const catMap = new Map<DailyMoneyCategory, { expected: number; earned: number; done: number; total: number }>();
  for (const cat of DAILY_MONEY_CATEGORIES) {
    catMap.set(cat, { expected: 0, earned: 0, done: 0, total: 0 });
  }
  for (const a of workspace.actions) {
    if (!dateSet.has(a.date)) continue;
    const cur = catMap.get(a.category) || { expected: 0, earned: 0, done: 0, total: 0 };
    cur.total += 1;
    cur.expected += Math.max(0, Number(a.expectedAmount) || 0);
    if (a.status === 'Concluído') {
      cur.done += 1;
      cur.earned += Math.max(0, Number(a.earnedAmount) || 0);
    }
    catMap.set(a.category, cur);
  }

  const categoryBreakdown: CategoryMetric[] = DAILY_MONEY_CATEGORIES.map((category) => {
    const v = catMap.get(category)!;
    return {
      category,
      expected: v.expected,
      earned: v.earned,
      doneCount: v.done,
      totalCount: v.total,
      conversionPct: v.total > 0 ? Math.round((v.done / v.total) * 100) : 0,
    };
  });

  // Order Monday -> Sunday for business readability
  const monToSunOrder = [1, 2, 3, 4, 5, 6, 0];
  const weekdayPerformance: WeekdayMetric[] = monToSunOrder.map((wdIdx) => {
    const info = weekdayTotals[wdIdx];
    return {
      weekday: WEEKDAY_SHORT_PT[wdIdx],
      avgEarned: info.count > 0 ? Math.round(info.sum / info.count) : 0,
      daysCount: info.count,
    };
  });

  const activeDaysWithActivity = dailySeries.filter((d) => d.earned > 0 || d.actionsTotal > 0).length;
  const avgDailyEarned = Math.round(totalEarned / Math.max(1, periodDays));
  const avgDailyProfit = Math.round(totalProfit / Math.max(1, periodDays));
  const projectedMonthlyEarned = Math.round(
    (totalEarned / Math.max(1, activeDaysWithActivity || periodDays)) * workDays,
  );
  const monthlyGoalProgressPct = Math.round((projectedMonthlyEarned / monthlyGoal) * 100);
  const avgHourlyRate =
    totalFocusedMin > 0 ? Math.round((totalEarned / (totalFocusedMin / 60)) * 100) / 100 : 0;

  const topDay = dailySeries.reduce<{ date: string; label: string; earned: number } | null>(
    (best, pt) => (!best || pt.earned > best.earned ? { date: pt.date, label: pt.label, earned: pt.earned } : best),
    null,
  );

  return {
    periodDays,
    dailySeries,
    totalEarned,
    totalProfit,
    totalCost,
    totalGoal: cumulativeGoal,
    avgDailyEarned,
    avgDailyProfit,
    bestDay: topDay && topDay.earned > 0 ? topDay : null,
    daysHitGoal,
    consistencyPct: Math.round((daysHitGoal / Math.max(1, periodDays)) * 100),
    currentStreakDays,
    projectedMonthlyEarned,
    monthlyGoalProgressPct,
    avgHourlyRate,
    streamBreakdown,
    categoryBreakdown,
    weekdayPerformance,
  };
}

export function toggleDailyMoneyAction(
  workspace: DailyMoneyWorkspace,
  actionId: string,
  actualAmountOverride?: number,
): DailyMoneyWorkspace {
  return {
    ...workspace,
    actions: workspace.actions.map((a) => {
      if (a.id !== actionId) return a;
      const isDone = a.status === 'Concluído';
      if (isDone) {
        return {
          ...a,
          status: 'Pendente',
          earnedAmount: 0,
        };
      }
      const nextEarned =
        typeof actualAmountOverride === 'number' && !Number.isNaN(actualAmountOverride)
          ? Math.max(0, actualAmountOverride)
          : a.earnedAmount > 0
            ? a.earnedAmount
            : a.expectedAmount;
      return {
        ...a,
        status: 'Concluído',
        earnedAmount: nextEarned,
      };
    }),
  };
}

export function duplicatePlaybookToDate(
  workspace: DailyMoneyWorkspace,
  sourceDateIso: string,
  targetDateIso: string,
): DailyMoneyWorkspace {
  const sourceActions = workspace.actions.filter((a) => a.date === sourceDateIso);
  const fallbackRecurring =
    sourceActions.length > 0
      ? sourceActions
      : workspace.actions.filter((a) => a.isRecurringDaily).slice(0, 5);

  if (fallbackRecurring.length === 0) return workspace;

  const existingTitles = new Set(
    workspace.actions.filter((a) => a.date === targetDateIso).map((a) => a.title.trim().toLowerCase()),
  );

  const cloned: DailyMoneyAction[] = fallbackRecurring
    .filter((a) => !existingTitles.has(a.title.trim().toLowerCase()))
    .map((a, idx) => ({
      ...a,
      id: `dm-act-copy-${targetDateIso}-${Date.now()}-${idx}`,
      date: targetDateIso,
      status: 'Pendente',
      earnedAmount: 0,
      isTemplateSeed: false,
    }));

  if (cloned.length === 0) return workspace;
  return {
    ...workspace,
    actions: [...workspace.actions, ...cloned],
  };
}

function escapeCsvCell(val: string | number): string {
  const s = String(val ?? '');
  if (/[",\n\r;]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function serializeDailyMoneyCsv(series: DailySeriesPoint[]): string {
  const header = ['Data', 'Dia', 'Ganho Bruto (R$)', 'Custos (R$)', 'Lucro Liquido (R$)', 'Meta Diaria (R$)', 'Meta Batida', 'Acoes Concluidas', 'Total Acoes'];
  const rows = series.map((p) => [
    p.date,
    p.label,
    p.earned.toFixed(2),
    p.cost.toFixed(2),
    p.profit.toFixed(2),
    p.goal.toFixed(2),
    p.hitGoal ? 'Sim' : 'Nao',
    p.actionsDone,
    p.actionsTotal,
  ]);
  return '\uFEFF' + [header, ...rows].map((r) => r.map(escapeCsvCell).join(',')).join('\n');
}
