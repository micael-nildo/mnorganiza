import React from 'react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DailySeriesPoint, PeriodMetrics } from '../utils/dailyMoneyLogic';

export const formatBrl = (value: number, showCents = false): string =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: showCents ? 2 : 0,
    maximumFractionDigits: showCents ? 2 : 0,
  }).format(Number.isFinite(value) ? value : 0);

const tooltipContentStyle: React.CSSProperties = {
  backgroundColor: '#0F172A',
  border: '1px solid #334155',
  borderRadius: '8px',
  color: '#F8FAFC',
  fontSize: '12px',
};

export const CompactDailyTrendChart: React.FC<{
  series: DailySeriesPoint[];
  dailyGoal: number;
  selectedDate: string;
}> = ({ series, dailyGoal, selectedDate }) => {
  const last7 = series.slice(-7);

  return (
    <div data-testid="daily-money-mini-chart" className="w-full h-48">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={last7} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" vertical={false} />
          <XAxis
            dataKey="shortLabel"
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `${Math.round(Number(v))}`}
          />
          <Tooltip
            contentStyle={tooltipContentStyle}
            formatter={(value: unknown, name?: string | number) => [
              formatBrl(Number(value) || 0),
              String(name || '') === 'earned' ? 'Ganho Bruto' : String(name || ''),
            ]}
            labelFormatter={(label) => `Dia ${label}`}
          />
          <ReferenceLine
            y={dailyGoal}
            stroke="#D97706"
            strokeDasharray="4 4"
            strokeWidth={1.5}
          />
          <Bar dataKey="earned" radius={[4, 4, 0, 0]} maxBarSize={28}>
            {last7.map((entry) => {
              const isSelected = entry.date === selectedDate;
              const fill = entry.hitGoal
                ? isSelected
                  ? '#059669'
                  : '#10B981'
                : isSelected
                  ? '#2563EB'
                  : '#64748B';
              return <Cell key={entry.date} fill={fill} />;
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export const DailyMoneyAnalyticsView: React.FC<{
  metrics: PeriodMetrics;
  dailyGoal: number;
  monthlyGoal: number;
  onSelectDate: (dateIso: string) => void;
}> = ({ metrics, dailyGoal, monthlyGoal, onSelectDate }) => {
  const bestWeekday = [...metrics.weekdayPerformance].sort((a, b) => b.avgEarned - a.avgEarned)[0];
  const topStream = metrics.streamBreakdown[0];

  return (
    <div data-testid="daily-money-analytics-view" className="space-y-6">
      {/* Executive Period Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Ganho ({metrics.periodDays} dias)
          </div>
          <div className="mt-1.5 font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white">
            {formatBrl(metrics.totalEarned)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            Lucro líquido {formatBrl(metrics.totalProfit)} · Custos {formatBrl(metrics.totalCost)}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Consistência de Meta
          </div>
          <div className="mt-1.5 font-mono tabular-nums text-2xl font-bold text-emerald-700 dark:text-emerald-400">
            {metrics.daysHitGoal}/{metrics.periodDays} dias
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {metrics.consistencyPct}% na meta · Sequência atual: {metrics.currentStreakDays}d
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Projeção Mensal no Ritmo Atual
          </div>
          <div className="mt-1.5 font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white">
            {formatBrl(metrics.projectedMonthlyEarned)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {metrics.monthlyGoalProgressPct}% da meta mensal ({formatBrl(monthlyGoal)})
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Melhor Dia & Valor da Hora
          </div>
          <div className="mt-1.5 font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white">
            {metrics.bestDay ? formatBrl(metrics.bestDay.earned) : 'R$ 0'}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {metrics.bestDay ? metrics.bestDay.label : 'Sem registro'} · {formatBrl(metrics.avgHourlyRate)}/h
          </div>
        </div>
      </div>

      {/* Primary Charts Grid (2 columns) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Daily Gross & Net Profit vs Target */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Ganho Diário vs. Meta ({metrics.periodDays} dias)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Barras de receita bruta, linha de lucro líquido e meta diária de {formatBrl(dailyGoal)}
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              Média {formatBrl(metrics.avgDailyEarned)}/dia
            </span>
          </div>

          <div className="w-full h-64">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={metrics.dailySeries} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" vertical={false} />
                <XAxis
                  dataKey="shortLabel"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `R$${v}`}
                />
                <Tooltip
                  contentStyle={tooltipContentStyle}
                  formatter={(value: unknown, name?: string | number) => {
                    const key = String(name || '');
                    const labels: Record<string, string> = {
                      earned: 'Ganho Bruto',
                      profit: 'Lucro Líquido',
                      goal: 'Meta Diária',
                    };
                    return [formatBrl(Number(value) || 0), labels[key] || key];
                  }}
                />
                <ReferenceLine y={dailyGoal} stroke="#D97706" strokeDasharray="5 4" strokeWidth={1.5} />
                <Bar dataKey="earned" name="earned" radius={[4, 4, 0, 0]} maxBarSize={24}>
                  {metrics.dailySeries.map((pt) => (
                    <Cell key={pt.date} fill={pt.hitGoal ? '#10B981' : '#3B82F6'} />
                  ))}
                </Bar>
                <Line
                  type="monotone"
                  dataKey="profit"
                  name="profit"
                  stroke="#0F172A"
                  strokeWidth={2}
                  dot={{ r: 2.5, fill: '#0F172A' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
            <span>Verde: meta batida</span>
            <span aria-hidden="true">·</span>
            <span>Azul: abaixo da meta</span>
            <span aria-hidden="true">·</span>
            <span>Linha tracejada âmbar: meta ({formatBrl(dailyGoal)})</span>
          </div>
        </section>

        {/* Chart 2: Cumulative Revenue vs Target Pace */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Evolução Acumulada vs. Ritmo da Meta
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Receita acumulada comparada ao valor esperado no período
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {formatBrl(metrics.totalEarned)} / {formatBrl(metrics.totalGoal)}
            </span>
          </div>

          <div className="w-full h-64">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={metrics.dailySeries} margin={{ top: 10, right: 12, left: -6, bottom: 0 }}>
                <defs>
                  <linearGradient id="dmCumEarnedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" vertical={false} />
                <XAxis
                  dataKey="shortLabel"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `R$${v}`}
                />
                <Tooltip
                  contentStyle={tooltipContentStyle}
                  formatter={(value: unknown, name?: string | number) => [
                    formatBrl(Number(value) || 0),
                    String(name || '') === 'cumulativeEarned' ? 'Acumulado Real' : 'Meta Acumulada',
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="cumulativeEarned"
                  stroke="#059669"
                  strokeWidth={2.5}
                  fill="url(#dmCumEarnedGrad)"
                />
                <Line
                  type="monotone"
                  dataKey="cumulativeGoal"
                  stroke="#D97706"
                  strokeWidth={1.75}
                  strokeDasharray="5 4"
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            Diferença acumulada:{' '}
            <span
              className={
                metrics.totalEarned >= metrics.totalGoal
                  ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                  : 'text-amber-700 dark:text-amber-400 font-semibold'
              }
            >
              {metrics.totalEarned >= metrics.totalGoal ? '+' : '-'}
              {formatBrl(Math.abs(metrics.totalEarned - metrics.totalGoal))}
            </span>
          </div>
        </section>
      </div>

      {/* Secondary Charts Grid: Income Streams + Weekday Average */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 3: Income by Stream */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Receita por Fonte de Renda
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {topStream
                  ? `Principal fonte: ${topStream.stream} (${topStream.sharePct}% do total)`
                  : 'Conclua ações ou registre entradas para visualizar'}
              </p>
            </div>
          </div>

          {metrics.streamBreakdown.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
              Nenhuma receita registrada neste período.
            </div>
          ) : (
            <>
              <div className="w-full h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={metrics.streamBreakdown}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" horizontal={false} />
                    <XAxis
                      type="number"
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `R$${v}`}
                    />
                    <YAxis
                      type="category"
                      dataKey="stream"
                      width={130}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={tooltipContentStyle}
                      formatter={(value: unknown) => [formatBrl(Number(value) || 0), 'Receita']}
                    />
                    <Bar dataKey="earned" radius={[0, 4, 4, 0]} maxBarSize={20}>
                      {metrics.streamBreakdown.map((s) => (
                        <Cell key={s.stream} fill={s.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-4 border-t border-slate-100 dark:border-slate-800 pt-3 overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-left text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                      <th className="pb-2 font-medium">Fonte</th>
                      <th className="pb-2 font-medium text-right">Entradas</th>
                      <th className="pb-2 font-medium text-right">Bruto</th>
                      <th className="pb-2 font-medium text-right">Lucro</th>
                      <th className="pb-2 font-medium text-right">Part.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {metrics.streamBreakdown.map((s) => (
                      <tr key={s.stream} className="text-slate-700 dark:text-slate-200">
                        <td className="py-2 font-medium">{s.stream}</td>
                        <td className="py-2 text-right font-mono tabular-nums text-slate-500">{s.count}</td>
                        <td className="py-2 text-right font-mono tabular-nums font-semibold">
                          {formatBrl(s.earned)}
                        </td>
                        <td className="py-2 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                          {formatBrl(s.profit)}
                        </td>
                        <td className="py-2 text-right font-mono tabular-nums text-slate-500">{s.sharePct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>

        {/* Chart 4: Weekday Performance + Funnel Category Conversion */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Média por Dia da Semana
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {bestWeekday && bestWeekday.avgEarned > 0
                    ? `Dia mais lucrativo: ${bestWeekday.weekday} (${formatBrl(bestWeekday.avgEarned)}/dia)`
                    : 'Distribuição média de ganhos de segunda a domingo'}
                </p>
              </div>
            </div>

            <div className="w-full h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.weekdayPerformance} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                  <XAxis
                    dataKey="weekday"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `R$${v}`}
                  />
                  <Tooltip
                    contentStyle={tooltipContentStyle}
                    formatter={(value: unknown) => [formatBrl(Number(value) || 0), 'Média']}
                  />
                  <ReferenceLine y={dailyGoal} stroke="#D97706" strokeDasharray="4 4" />
                  <Bar dataKey="avgEarned" radius={[4, 4, 0, 0]} maxBarSize={28}>
                    {metrics.weekdayPerformance.map((wd) => (
                      <Cell
                        key={wd.weekday}
                        fill={wd.avgEarned >= dailyGoal ? '#10B981' : '#6366F1'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-white mb-2.5">
              Conversão por Etapa de Geração de Caixa
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                    <th className="pb-2 font-medium">Etapa</th>
                    <th className="pb-2 font-medium text-right">Concluídas</th>
                    <th className="pb-2 font-medium text-right">Taxa</th>
                    <th className="pb-2 font-medium text-right">Gerado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {metrics.categoryBreakdown.map((cat) => (
                    <tr key={cat.category} className="text-slate-700 dark:text-slate-200">
                      <td className="py-1.5 font-medium">{cat.category}</td>
                      <td className="py-1.5 text-right font-mono tabular-nums text-slate-500">
                        {cat.doneCount}/{cat.totalCount}
                      </td>
                      <td className="py-1.5 text-right font-mono tabular-nums">
                        {cat.conversionPct}%
                      </td>
                      <td className="py-1.5 text-right font-mono tabular-nums font-semibold">
                        {formatBrl(cat.earned)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>

      {/* Daily Ledger Breakdown Table */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Histórico Diário ({metrics.periodDays} dias)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Clique em qualquer dia para abrir e editar o plano daquela data
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <th className="py-2 pr-3 font-medium">Data</th>
                <th className="py-2 px-3 font-medium text-right">Ações</th>
                <th className="py-2 px-3 font-medium text-right">Ganho Bruto</th>
                <th className="py-2 px-3 font-medium text-right">Custos</th>
                <th className="py-2 px-3 font-medium text-right">Lucro Líquido</th>
                <th className="py-2 px-3 font-medium text-right">Meta</th>
                <th className="py-2 pl-3 font-medium text-right">Situação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {[...metrics.dailySeries].reverse().map((row) => (
                <tr
                  key={row.date}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <td className="py-2.5 pr-3">
                    <button
                      type="button"
                      onClick={() => onSelectDate(row.date)}
                      className="font-medium text-slate-900 dark:text-slate-100 hover:text-emerald-700 dark:hover:text-emerald-400 underline-offset-2 hover:underline cursor-pointer"
                    >
                      {row.label}
                    </button>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {row.actionsDone}/{row.actionsTotal}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                    {formatBrl(row.earned)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-500">
                    {formatBrl(row.cost)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium text-emerald-700 dark:text-emerald-400">
                    {formatBrl(row.profit)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-500">
                    {formatBrl(row.goal)}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-medium">
                    {row.hitGoal ? (
                      <span className="text-emerald-700 dark:text-emerald-400">Meta batida</span>
                    ) : row.earned > 0 ? (
                      <span className="text-amber-700 dark:text-amber-400">
                        Faltou {formatBrl(row.goal - row.earned)}
                      </span>
                    ) : (
                      <span className="text-slate-400">Sem receita</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
