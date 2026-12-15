import type { PillarName, TaskItem } from '../types/platform';

export function parseTimeToHours(timeStr: string): number {
  const parts = timeStr.split(':');
  if (parts.length !== 2) return 0;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h + m / 60;
}

export function calcHoursPerDay(startTime: string, endTime: string): number {
  const start = parseTimeToHours(startTime);
  const end = parseTimeToHours(endTime);
  if (end <= start) return 0.5;
  return Math.round((end - start) * 100) / 100;
}

export function calcDurationDays(startDate: string, endDate: string): number {
  const s = new Date(`${startDate}T00:00:00Z`).getTime();
  const e = new Date(`${endDate}T00:00:00Z`).getTime();
  if (Number.isNaN(s) || Number.isNaN(e) || e < s) return 1;
  return Math.floor((e - s) / 86_400_000) + 1;
}

export function calcTaskMetrics(task: Pick<TaskItem, 'startDate' | 'endDate' | 'startTime' | 'endTime' | 'progress'>) {
  const durationDays = calcDurationDays(task.startDate, task.endDate);
  const hoursPerDay = calcHoursPerDay(task.startTime, task.endTime);
  const totalHours = Math.round(durationDays * hoursPerDay * 10) / 10;
  const executedHours = Math.round(totalHours * (Math.min(100, Math.max(0, task.progress)) / 100) * 10) / 10;
  return { durationDays, hoursPerDay, totalHours, executedHours };
}

export function calcWeeklyFreeMargin(tasks: TaskItem[], weekStartIso: string, weeklyAvailableHours = 112): {
  scheduledHours: number;
  freeMarginPct: number;
  meetsTarget: boolean;
} {
  const start = new Date(`${weekStartIso}T00:00:00Z`);
  let scheduledHours = 0;

  for (let d = 0; d < 7; d++) {
    const dayDate = new Date(start.getTime() + d * 86_400_000).toISOString().slice(0, 10);
    for (const task of tasks) {
      if (task.startDate <= dayDate && task.endDate >= dayDate) {
        scheduledHours += calcHoursPerDay(task.startTime, task.endTime);
      }
    }
  }

  scheduledHours = Math.round(scheduledHours * 10) / 10;
  const freeHours = Math.max(0, weeklyAvailableHours - scheduledHours);
  const freeMarginPct = Math.round((freeHours / weeklyAvailableHours) * 1000) / 10;
  return {
    scheduledHours,
    freeMarginPct,
    meetsTarget: freeMarginPct >= 15,
  };
}

export function calcPillarHours(
  tasks: TaskItem[],
  pillarNames?: PillarName[],
): Array<{
  pillar: PillarName;
  planejado: number;
  realizado: number;
  count: number;
}> {
  const baseList =
    pillarNames && pillarNames.length > 0
      ? pillarNames
      : ['Planejamento', 'Estudo', 'Gestão', 'Artes', 'Engenharia', 'Equipe'];
  const extraFromTasks = tasks.map((t) => t.pillar).filter((p) => !baseList.includes(p));
  const pillars = Array.from(new Set([...baseList, ...extraFromTasks]));

  return pillars.map((pillar) => {
    const pTasks = tasks.filter((t) => t.pillar === pillar);
    let planejado = 0;
    let realizado = 0;
    for (const t of pTasks) {
      const m = calcTaskMetrics(t);
      planejado += m.totalHours;
      realizado += m.executedHours;
    }
    return {
      pillar,
      planejado: Math.round(planejado),
      realizado: Math.round(realizado),
      count: pTasks.length,
    };
  });
}

export function calcMonthlyLoad(tasks: TaskItem[]): Array<{ month: string; label: string; activeTasks: number; hours: number }> {
  const months = [
    { month: '2026-12', label: 'Dez/26' },
    { month: '2027-01', label: 'Jan/27' },
    { month: '2027-02', label: 'Fev/27' },
    { month: '2027-03', label: 'Mar/27' },
    { month: '2027-04', label: 'Abr/27' },
    { month: '2027-05', label: 'Mai/27' },
    { month: '2027-06', label: 'Jun/27' },
    { month: '2027-07', label: 'Jul/27' },
    { month: '2027-08', label: 'Ago/27' },
    { month: '2027-09', label: 'Set/27' },
    { month: '2027-10', label: 'Out/27' },
    { month: '2027-11', label: 'Nov/27' },
    { month: '2027-12', label: 'Dez/27' },
  ];

  return months.map(({ month, label }) => {
    const [y, m] = month.split('-').map(Number);
    const mStart = new Date(Date.UTC(y, m - 1, 1));
    const mEnd = new Date(Date.UTC(y, m, 0));
    let activeTasks = 0;
    let hours = 0;

    for (const task of tasks) {
      const tStart = new Date(`${task.startDate}T00:00:00Z`);
      const tEnd = new Date(`${task.endDate}T00:00:00Z`);
      const overlapStart = tStart > mStart ? tStart : mStart;
      const overlapEnd = tEnd < mEnd ? tEnd : mEnd;
      if (overlapEnd >= overlapStart) {
        activeTasks += 1;
        const days = Math.floor((overlapEnd.getTime() - overlapStart.getTime()) / 86_400_000) + 1;
        hours += days * calcHoursPerDay(task.startTime, task.endTime);
      }
    }

    return { month, label, activeTasks, hours: Math.round(hours) };
  });
}

export function isTaskOverdue(task: TaskItem, todayIso = '2026-12-15'): boolean {
  return task.status !== 'Concluído' && task.endDate < todayIso;
}
