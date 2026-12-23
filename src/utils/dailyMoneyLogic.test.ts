import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSeedDailyMoneyWorkspace,
  computeDaySummary,
  computePeriodMetrics,
  createEmptyDailyMoneyWorkspace,
  duplicatePlaybookToDate,
  serializeDailyMoneyCsv,
  shiftIsoDate,
  toggleDailyMoneyAction,
} from './dailyMoneyLogic';

test('shiftIsoDate shifts across month and year boundaries accurately', () => {
  assert.equal(shiftIsoDate('2026-12-31', 1), '2027-01-01');
  assert.equal(shiftIsoDate('2026-03-01', -1), '2026-02-28');
  assert.equal(shiftIsoDate('2026-12-23', -13), '2026-12-10');
});

test('computeDaySummary aggregates actions, entries, costs, goal gap, and hourly rate', () => {
  const today = '2026-12-23';
  const ws = createEmptyDailyMoneyWorkspace();
  ws.config.dailyGoal = 600;
  ws.actions = [
    {
      id: 'a1',
      date: today,
      title: 'Fechar proposta 3D',
      stream: 'Estúdio 3D',
      category: 'Vendas',
      priority: 'Alta',
      estimatedMinutes: 60,
      expectedAmount: 300,
      earnedAmount: 350,
      status: 'Concluído',
    },
    {
      id: 'a2',
      date: today,
      title: 'Entregar consultoria',
      stream: 'Serviços / Freelance',
      category: 'Entrega',
      priority: 'Alta',
      estimatedMinutes: 60,
      expectedAmount: 250,
      earnedAmount: 0,
      status: 'Pendente',
    },
  ];
  ws.entries = [
    {
      id: 'e1',
      date: today,
      title: 'Venda checkout',
      stream: 'Produtos Digitais',
      amount: 100,
      cost: 50,
      paymentMethod: 'PIX',
    },
  ];

  const summary = computeDaySummary(ws, today);
  assert.equal(summary.grossEarned, 450);
  assert.equal(summary.totalCosts, 50);
  assert.equal(summary.netProfit, 400);
  assert.equal(summary.gapToGoal, 150);
  assert.equal(summary.projectedFromPending, 250);
  assert.equal(summary.plannedTotal, 700);
  assert.equal(summary.planCoversGoal, true);
  assert.equal(summary.actionsDone, 1);
  assert.equal(summary.actionsTotal, 2);
  assert.equal(summary.effectiveHourlyRate, 450);
});

test('toggleDailyMoneyAction credits expected amount on completion and resets when unchecked', () => {
  const today = '2026-12-23';
  const seeded = buildSeedDailyMoneyWorkspace(today);
  const pendingAction = seeded.actions.find((a) => a.date === today && a.status !== 'Concluído');
  assert.ok(pendingAction, 'expected a pending action for today');

  const before = computeDaySummary(seeded, today);
  const afterComplete = toggleDailyMoneyAction(seeded, pendingAction.id);
  const mid = computeDaySummary(afterComplete, today);
  assert.equal(mid.grossEarned, before.grossEarned + pendingAction.expectedAmount);
  assert.equal(mid.actionsDone, before.actionsDone + 1);

  const afterUndo = toggleDailyMoneyAction(afterComplete, pendingAction.id);
  const reverted = computeDaySummary(afterUndo, today);
  assert.equal(reverted.grossEarned, before.grossEarned);
  assert.equal(reverted.actionsDone, before.actionsDone);
});

test('computePeriodMetrics builds 14-day series, streaks, stream shares, and weekday averages', () => {
  const today = '2026-12-23';
  const seeded = buildSeedDailyMoneyWorkspace(today);
  const metrics = computePeriodMetrics(seeded, today, 14);

  assert.equal(metrics.dailySeries.length, 14);
  assert.ok(metrics.totalEarned > 4000);
  assert.ok(metrics.daysHitGoal >= 5);
  assert.ok(metrics.currentStreakDays >= 1);
  assert.ok(metrics.streamBreakdown.length >= 4);
  assert.equal(metrics.weekdayPerformance.length, 7);
  assert.equal(metrics.weekdayPerformance[0].weekday, 'Seg');
  assert.equal(metrics.weekdayPerformance[6].weekday, 'Dom');
});

test('duplicatePlaybookToDate copies daily revenue checklist cleanly without duplicates and CSV exports BOM', () => {
  const today = '2026-12-23';
  const tomorrow = '2026-12-24';
  const seeded = buildSeedDailyMoneyWorkspace(today);

  const copied = duplicatePlaybookToDate(seeded, today, tomorrow);
  const tomorrowActions = copied.actions.filter((a) => a.date === tomorrow);
  assert.equal(tomorrowActions.length, 5);
  assert.ok(tomorrowActions.every((a) => a.status === 'Pendente' && a.earnedAmount === 0));

  // Duplicating again should not create duplicate titles
  const copiedAgain = duplicatePlaybookToDate(copied, today, tomorrow);
  assert.equal(copiedAgain.actions.filter((a) => a.date === tomorrow).length, 5);

  const metrics = computePeriodMetrics(seeded, today, 7);
  const csv = serializeDailyMoneyCsv(metrics.dailySeries);
  assert.ok(csv.startsWith('\uFEFFData,Dia,Ganho Bruto'));
  assert.equal(csv.split('\n').length, 8);
});
