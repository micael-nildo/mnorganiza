import type { AlarmItem, OrganizationItem, ProductServiceItem, SubtaskItem, TaskItem } from '../types/platform';

export type FolderProvider =
  | 'google_drive'
  | 'onedrive'
  | 'dropbox'
  | 'github'
  | 'figma'
  | 'notion'
  | 'local'
  | 'web';

export function detectFolderProvider(url?: string): { provider: FolderProvider; label: string; color: string } {
  const u = (url || '').trim().toLowerCase();
  if (!u) return { provider: 'web', label: 'Link', color: '#64748B' };
  if (u.includes('drive.google.com') || u.includes('docs.google.com')) {
    return { provider: 'google_drive', label: 'Google Drive', color: '#10B981' };
  }
  if (u.includes('onedrive.live.com') || u.includes('sharepoint.com') || u.includes('1drv.ms')) {
    return { provider: 'onedrive', label: 'OneDrive', color: '#0284C7' };
  }
  if (u.includes('dropbox.com')) {
    return { provider: 'dropbox', label: 'Dropbox', color: '#2563EB' };
  }
  if (u.includes('github.com') || u.includes('gitlab.com')) {
    return { provider: 'github', label: 'GitHub', color: '#0F172A' };
  }
  if (u.includes('figma.com')) {
    return { provider: 'figma', label: 'Figma', color: '#8B5CF6' };
  }
  if (u.includes('notion.so') || u.includes('notion.site')) {
    return { provider: 'notion', label: 'Notion', color: '#334155' };
  }
  if (u.startsWith('file://') || /^[a-z]:\\/i.test(u) || u.startsWith('/')) {
    return { provider: 'local', label: 'Pasta Local', color: '#D97706' };
  }
  return { provider: 'web', label: 'Pasta Web', color: '#4F46E5' };
}

export function calcSubtaskProgress(subtasks: SubtaskItem[], taskId: string): { done: number; total: number; pct: number | null } {
  const list = subtasks.filter((s) => s.taskId === taskId);
  if (list.length === 0) return { done: 0, total: 0, pct: null };
  const done = list.filter((s) => s.isCompleted).length;
  return { done, total: list.length, pct: Math.round((done / list.length) * 100) };
}

export function getEffectiveTaskProgress(task: TaskItem, subtasks: SubtaskItem[]): number {
  const sub = calcSubtaskProgress(subtasks, task.id);
  if (sub.total > 0 && task.progressMode !== 'manual') {
    return sub.pct ?? task.progress;
  }
  return task.progress;
}

export function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

/**
 * Applies dependency cascade (FS, SS, FF) when a predecessor task's dates change.
 */
export function cascadeDependentTasks(
  tasks: TaskItem[],
  changedTaskId: string,
  deltaDays: number,
  enableCascade: boolean,
): TaskItem[] {
  if (!enableCascade || deltaDays === 0) return tasks;

  const byId = new Map(tasks.map((t) => [t.id, { ...t }]));
  const changed = byId.get(changedTaskId);
  if (!changed) return tasks;

  const queue: string[] = [changedTaskId];
  const visited = new Set<string>([changedTaskId]);

  while (queue.length > 0) {
    const predId = queue.shift()!;
    const pred = byId.get(predId);
    if (!pred) continue;

    for (const candidate of byId.values()) {
      if (visited.has(candidate.id)) continue;
      const depMatch =
        candidate.dependencies?.some((d) => d.targetTaskId === pred.id) ||
        (candidate.dependencyCode && candidate.dependencyCode === pred.eapCode);
      if (!depMatch) continue;

      const depType = candidate.dependencies?.find((d) => d.targetTaskId === pred.id)?.type || 'FS';
      const origSpanDays = Math.max(
        0,
        Math.round(
          (new Date(`${candidate.endDate}T00:00:00Z`).getTime() -
            new Date(`${candidate.startDate}T00:00:00Z`).getTime()) /
            86400000,
        ),
      );

      if (depType === 'FS') {
        const minStart = shiftIsoDate(pred.endDate, 1);
        if (candidate.startDate < minStart) {
          candidate.startDate = minStart;
          candidate.endDate = shiftIsoDate(minStart, origSpanDays);
          visited.add(candidate.id);
          queue.push(candidate.id);
        }
      } else if (depType === 'SS') {
        if (candidate.startDate < pred.startDate) {
          candidate.startDate = pred.startDate;
          candidate.endDate = shiftIsoDate(pred.startDate, origSpanDays);
          visited.add(candidate.id);
          queue.push(candidate.id);
        }
      } else if (depType === 'FF') {
        if (candidate.endDate < pred.endDate) {
          candidate.endDate = pred.endDate;
          candidate.startDate = shiftIsoDate(pred.endDate, -origSpanDays);
          visited.add(candidate.id);
          queue.push(candidate.id);
        }
      }
    }
  }

  return tasks.map((t) => byId.get(t.id) || t);
}

/**
 * Shifts an HH:MM string by deltaMinutes, wrapping cleanly within 00:00-23:59.
 */
export function shiftTimeHhmm(timeHhmm: string, deltaMinutes: number): string {
  const [hhStr, mmStr] = timeHhmm.split(':');
  const hh = Number(hhStr) || 0;
  const mm = Number(mmStr) || 0;
  const total = (((hh * 60 + mm + deltaMinutes) % 1440) + 1440) % 1440;
  const outH = Math.floor(total / 60);
  const outM = total % 60;
  return `${String(outH).padStart(2, '0')}:${String(outM).padStart(2, '0')}`;
}

export interface BulkAlarmPatch {
  applyTimeMode?: 'none' | 'set' | 'shift';
  setTimeHhmm?: string;
  shiftMinutes?: number;
  applyDaysMode?: 'none' | 'replace' | 'add' | 'remove';
  days?: number[];
  applySound?: boolean;
  soundId?: AlarmItem['soundId'];
  applyVolume?: boolean;
  volume?: number;
  applySnooze?: boolean;
  snoozeMin?: number;
  applyPillar?: boolean;
  pillarId?: string;
  applyEnabled?: boolean;
  isEnabled?: boolean;
}

export function applyBulkAlarmEdit(
  alarms: AlarmItem[],
  selectedIds: Set<string>,
  patch: BulkAlarmPatch,
): AlarmItem[] {
  return alarms.map((alarm) => {
    if (!selectedIds.has(alarm.id)) return alarm;
    const next = { ...alarm };

    if (patch.applyTimeMode === 'set' && patch.setTimeHhmm) {
      next.timeHhmm = patch.setTimeHhmm;
    } else if (patch.applyTimeMode === 'shift' && typeof patch.shiftMinutes === 'number') {
      next.timeHhmm = shiftTimeHhmm(next.timeHhmm, patch.shiftMinutes);
    }

    if (patch.applyDaysMode && patch.applyDaysMode !== 'none' && Array.isArray(patch.days)) {
      if (patch.applyDaysMode === 'replace') {
        next.repeatDays = [...new Set(patch.days)].sort((a, b) => a - b);
      } else if (patch.applyDaysMode === 'add') {
        next.repeatDays = [...new Set([...next.repeatDays, ...patch.days])].sort((a, b) => a - b);
      } else if (patch.applyDaysMode === 'remove') {
        const rm = new Set(patch.days);
        next.repeatDays = next.repeatDays.filter((d) => !rm.has(d));
      }
    }

    if (patch.applySound && patch.soundId) next.soundId = patch.soundId;
    if (patch.applyVolume && typeof patch.volume === 'number') next.volume = patch.volume;
    if (patch.applySnooze && typeof patch.snoozeMin === 'number') next.snoozeMin = patch.snoozeMin;
    if (patch.applyPillar && typeof patch.pillarId === 'string') next.pillarId = patch.pillarId;
    if (patch.applyEnabled && typeof patch.isEnabled === 'boolean') next.isEnabled = patch.isEnabled;

    return next;
  });
}

export function getNextAlarmCountdown(alarms: AlarmItem[], now: Date): { alarm: AlarmItem; minutesUntil: number; formatted: string } | null {
  const active = alarms.filter((a) => a.isEnabled);
  if (active.length === 0) return null;

  const curDay = now.getDay();
  const curMin = now.getHours() * 60 + now.getMinutes();

  let best: { alarm: AlarmItem; minutesUntil: number } | null = null;

  for (const alarm of active) {
    const [h, m] = alarm.timeHhmm.split(':').map(Number);
    const alarmMin = (h || 0) * 60 + (m || 0);
    const days = alarm.repeatDays.length > 0 ? alarm.repeatDays : [curDay, (curDay + 1) % 7];

    for (let offset = 0; offset < 7; offset++) {
      const checkDay = (curDay + offset) % 7;
      if (!days.includes(checkDay)) continue;
      const diff = offset * 1440 + (alarmMin - curMin);
      if (diff > 0) {
        if (!best || diff < best.minutesUntil) {
          best = { alarm, minutesUntil: diff };
        }
        break;
      }
    }
    if (!best) {
      const diff = 7 * 1440 + (alarmMin - curMin);
      best = { alarm, minutesUntil: diff };
    }
  }

  if (!best) return null;
  const hrs = Math.floor(best.minutesUntil / 60);
  const mins = best.minutesUntil % 60;
  const formatted = hrs >= 24 ? `${Math.floor(hrs / 24)}d ${hrs % 24}h` : hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
  return { ...best, formatted };
}

export function calcProductFinancials(item: Pick<ProductServiceItem, 'directCost' | 'taxPercent' | 'salePrice' | 'targetMarginPct'>) {
  const taxAmount = (item.salePrice * item.taxPercent) / 100;
  const unitProfit = item.salePrice - item.directCost - taxAmount;
  const netMarginPct = item.salePrice > 0 ? (unitProfit / item.salePrice) * 100 : 0;
  const lowMarginAlert = netMarginPct < (item.targetMarginPct ?? 25);
  return {
    taxAmount: Math.round(taxAmount * 100) / 100,
    unitProfit: Math.round(unitProfit * 100) / 100,
    netMarginPct: Math.round(netMarginPct * 10) / 10,
    lowMarginAlert,
  };
}

export function calcMicaelWeeklyCommitment(orgs: OrganizationItem[], limitHours = 48) {
  const activeOrgs = orgs.filter((o) => o.micaelStatus === 'Ativo' || o.micaelStatus === 'Em transição');
  const totalHours = activeOrgs.reduce((sum, o) => sum + (Number(o.weeklyHours) || 0), 0);
  return {
    activeCount: activeOrgs.length,
    totalHours: Math.round(totalHours * 10) / 10,
    limitHours,
    overloaded: totalHours > limitHours,
  };
}
