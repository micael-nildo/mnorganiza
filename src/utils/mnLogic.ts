import {
  DEFAULT_MODULE_ORDER,
  type AlarmItem,
  type CardType,
  type CustomModuleDefinition,
  type CustomModuleNote,
  type EnemMedicinaProgress,
  type EnglishSkill,
  type Flashcard,
  type FlashcardDeck,
  type MicaelTimeLog,
  type ModuleKey,
  type OrganizationItem,
  type ProductServiceItem,
  type StudyPrepConfig,
  type StudySessionLog,
  type StudySyllabusItem,
  type SubtaskItem,
  type TaskItem,
  type TaskStatus,
  type TrashEntityKey,
  type TrashItem,
  type WorkspaceData,
} from '../types/platform';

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

export type SubtaskStatusFilter = 'all' | 'pending' | 'completed';

export interface SubtaskFilterCriteria {
  search?: string;
  status?: SubtaskStatusFilter;
  assignee?: string;
  pillar?: string;
  taskId?: string;
  dateFrom?: string;
  dateTo?: string;
}

export function filterSubtasks(
  subtasks: SubtaskItem[],
  tasksById: Map<string, TaskItem>,
  criteria: SubtaskFilterCriteria,
): SubtaskItem[] {
  const q = (criteria.search || '').trim().toLowerCase();
  const status = criteria.status || 'all';
  const assignee = criteria.assignee || 'Todos';
  const pillar = criteria.pillar || 'Todos';
  const taskId = criteria.taskId || 'Todas';
  const dateFrom = (criteria.dateFrom || '').trim();
  const dateTo = (criteria.dateTo || '').trim();

  return subtasks.filter((sub) => {
    if (status === 'pending' && sub.isCompleted) return false;
    if (status === 'completed' && !sub.isCompleted) return false;
    if (assignee !== 'Todos' && sub.assigneeName !== assignee) return false;
    if (taskId !== 'Todas' && sub.taskId !== taskId) return false;

    const parent = tasksById.get(sub.taskId);
    if (pillar !== 'Todos' && parent?.pillar !== pillar) return false;

    const effStart = sub.startDate || sub.dueDate || '';
    const effEnd = sub.endDate || sub.dueDate || effStart;
    if (dateFrom && effEnd && effEnd < dateFrom) return false;
    if (dateTo && effStart && effStart > dateTo) return false;

    if (q) {
      const hay = [
        sub.title,
        sub.assigneeName,
        sub.startDate || '',
        sub.endDate || sub.dueDate || '',
        parent?.title || '',
        parent?.eapCode || '',
        parent?.pillar || '',
        parent?.subtopic || '',
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });
}

// ============================================================
// Module Order Normalization (Built-in + Custom Modules)
// ============================================================
export function normalizeModuleOrder(
  order?: ModuleKey[],
  customModules?: CustomModuleDefinition[],
): ModuleKey[] {
  const customIds = (customModules || []).map((m) => m.id);
  const allValid: ModuleKey[] = [...DEFAULT_MODULE_ORDER, ...customIds];
  const validSet = new Set<ModuleKey>(allValid);
  const result: ModuleKey[] = [];
  const seen = new Set<ModuleKey>();

  if (Array.isArray(order)) {
    for (const key of order) {
      if (validSet.has(key) && !seen.has(key)) {
        result.push(key);
        seen.add(key);
      }
    }
  }
  for (const key of allValid) {
    if (!seen.has(key)) {
      if (key === 'resumos_visuais') {
        const estudosIdx = result.indexOf('estudos');
        if (estudosIdx >= 0) {
          result.splice(estudosIdx + 1, 0, key);
        } else {
          result.push(key);
        }
      } else if (key === 'jogo') {
        const produtosIdx = result.indexOf('produtos');
        if (produtosIdx >= 0) {
          result.splice(produtosIdx + 1, 0, key);
        } else {
          const cfgIdx = result.indexOf('configuracoes');
          if (cfgIdx >= 0) result.splice(cfgIdx, 0, key);
          else result.push(key);
        }
      } else {
        result.push(key);
      }
      seen.add(key);
    }
  }
  return result;
}

// ============================================================
// CSV Parser Helper (RFC-4180 compatible)
// ============================================================
export function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  const normalized = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (inQuotes) {
      if (ch === '"') {
        if (normalized[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      if (row.some((cell) => cell.trim() !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  row.push(field);
  if (row.some((cell) => cell.trim() !== '')) rows.push(row);
  return rows;
}

function escapeCsvField(val: unknown): string {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

// ============================================================
// Flashcard Decks & Cards Import / Export
// ============================================================
const DECK_PALETTE = ['#6366F1', '#0EA5E9', '#8B5CF6', '#10B981', '#F59E0B', '#EF4444', '#06B6D4', '#EC4899'];

export function deriveFlashcardDecks(
  flashcards: Flashcard[],
  existingDecks?: FlashcardDeck[],
): FlashcardDeck[] {
  const result: FlashcardDeck[] = [];
  const byName = new Map<string, FlashcardDeck>();

  for (const d of existingDecks || []) {
    const cleanName = d.name.trim();
    if (!cleanName || byName.has(cleanName.toLowerCase())) continue;
    const item: FlashcardDeck = {
      id: d.id || `deck-${result.length + 1}`,
      name: cleanName,
      description: d.description || '',
      colorHex: d.colorHex || DECK_PALETTE[result.length % DECK_PALETTE.length],
      category: d.category || 'Geral',
      createdAt: d.createdAt || '2026-12-15',
      isTemplateSeed: d.isTemplateSeed,
    };
    byName.set(cleanName.toLowerCase(), item);
    result.push(item);
  }

  for (const c of flashcards) {
    const cleanName = (c.deckName || 'Geral').trim();
    if (!byName.has(cleanName.toLowerCase())) {
      const isEnglish = Boolean(c.englishSkill) || cleanName.toLowerCase().includes('inglês');
      const item: FlashcardDeck = {
        id: `deck-auto-${result.length + 1}`,
        name: cleanName,
        description: isEnglish ? 'Baralho de prática de Inglês' : 'Baralho FSRS de estudos',
        colorHex: DECK_PALETTE[result.length % DECK_PALETTE.length],
        category: isEnglish ? 'Inglês' : 'Exatas / Editais',
        createdAt: '2026-12-15',
        isTemplateSeed: c.isTemplateSeed,
      };
      byName.set(cleanName.toLowerCase(), item);
      result.push(item);
    }
  }

  return result;
}

export function exportDecksToJson(
  decks: FlashcardDeck[],
  flashcards: Flashcard[],
  onlyDeckName?: string,
): string {
  const targetCards = onlyDeckName
    ? flashcards.filter((c) => c.deckName === onlyDeckName)
    : flashcards;
  const targetDecks = onlyDeckName
    ? decks.filter((d) => d.name === onlyDeckName)
    : decks;
  return JSON.stringify(
    {
      format: 'mn-organiza-flashcards-v1',
      exportedAt: new Date().toISOString(),
      decks: targetDecks,
      flashcards: targetCards,
    },
    null,
    2,
  );
}

export function exportCardsToCsv(flashcards: Flashcard[]): string {
  const headers = ['deckName', 'cardType', 'frontText', 'backText', 'englishSkill', 'expectedAnswer', 'vocabularyHint', 'nextReviewAt'];
  const lines = [headers.join(',')];
  for (const c of flashcards) {
    lines.push(
      [
        c.deckName,
        c.cardType,
        c.frontText,
        c.backText,
        c.englishSkill || '',
        c.expectedAnswer || '',
        c.vocabularyHint || '',
        c.nextReviewAt,
      ]
        .map(escapeCsvField)
        .join(','),
    );
  }
  return lines.join('\n');
}

export function parseImportedDecksAndCards(
  content: string,
  filename: string,
  todayIso = '2026-12-15',
): { decks: FlashcardDeck[]; flashcards: Flashcard[]; error?: string } {
  const trimmed = content.trim();
  if (!trimmed) {
    return { decks: [], flashcards: [], error: 'Arquivo vazio.' };
  }

  const isJson = filename.toLowerCase().endsWith('.json') || trimmed.startsWith('{') || trimmed.startsWith('[');
  const now = Date.now();

  if (isJson) {
    try {
      const parsed = JSON.parse(trimmed);
      const rawDecks: Partial<FlashcardDeck>[] = Array.isArray(parsed?.decks) ? parsed.decks : [];
      const rawCards: Partial<Flashcard>[] = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.flashcards)
          ? parsed.flashcards
          : Array.isArray(parsed?.cards)
            ? parsed.cards
            : [];

      const validTypes: CardType[] = ['basic', 'cloze', 'latex', 'occlusion'];
      const validSkills: EnglishSkill[] = ['writing', 'reading', 'listening', 'speaking'];

      const flashcards: Flashcard[] = rawCards
        .filter((c) => typeof c?.frontText === 'string' && c.frontText.trim().length > 0)
        .map((c, idx) => ({
          id: `fc-imp-${now}-${idx}`,
          deckName: (typeof c.deckName === 'string' && c.deckName.trim()) || 'Importado',
          cardType: validTypes.includes(c.cardType as CardType) ? (c.cardType as CardType) : 'basic',
          frontText: c.frontText!.trim(),
          backText: typeof c.backText === 'string' ? c.backText.trim() : '',
          englishSkill: validSkills.includes(c.englishSkill as EnglishSkill)
            ? (c.englishSkill as EnglishSkill)
            : undefined,
          expectedAnswer: typeof c.expectedAnswer === 'string' ? c.expectedAnswer : undefined,
          phonetic: typeof c.phonetic === 'string' ? c.phonetic : undefined,
          vocabularyHint: typeof c.vocabularyHint === 'string' ? c.vocabularyHint : undefined,
          media: c.media,
          occlusion: c.occlusion ?? null,
          fsrsStability: Number.isFinite(Number(c.fsrsStability)) ? Number(c.fsrsStability) : 0.5,
          fsrsDifficulty: Number.isFinite(Number(c.fsrsDifficulty)) ? Number(c.fsrsDifficulty) : 5.0,
          reps: Number.isFinite(Number(c.reps)) ? Number(c.reps) : 0,
          lapses: Number.isFinite(Number(c.lapses)) ? Number(c.lapses) : 0,
          nextReviewAt: typeof c.nextReviewAt === 'string' && c.nextReviewAt ? c.nextReviewAt : todayIso,
          lastReviewAt: typeof c.lastReviewAt === 'string' ? c.lastReviewAt : '',
        }));

      const decks: FlashcardDeck[] = rawDecks
        .filter((d) => typeof d?.name === 'string' && d.name.trim().length > 0)
        .map((d, idx) => ({
          id: `deck-imp-${now}-${idx}`,
          name: d.name!.trim(),
          description: typeof d.description === 'string' ? d.description : '',
          colorHex: typeof d.colorHex === 'string' && d.colorHex ? d.colorHex : DECK_PALETTE[idx % DECK_PALETTE.length],
          category: typeof d.category === 'string' ? d.category : 'Importado',
          createdAt: todayIso,
        }));

      if (decks.length === 0 && flashcards.length === 0) {
        return { decks: [], flashcards: [], error: 'Nenhum baralho ou cartão válido encontrado no JSON.' };
      }

      return { decks: deriveFlashcardDecks(flashcards, decks), flashcards };
    } catch {
      return { decks: [], flashcards: [], error: 'JSON inválido. Verifique a estrutura do arquivo.' };
    }
  }

  // CSV mode
  const rows = parseCsvRows(trimmed);
  if (rows.length < 2) {
    return { decks: [], flashcards: [], error: 'CSV precisa ter cabeçalho e ao menos 1 linha de cartão.' };
  }
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const colIdx = (aliases: string[]) => headers.findIndex((h) => aliases.includes(h));

  const idxDeck = colIdx(['deckname', 'deck', 'baralho']);
  const idxType = colIdx(['cardtype', 'tipo', 'type']);
  const idxFront = colIdx(['fronttext', 'front', 'frente', 'pergunta']);
  const idxBack = colIdx(['backtext', 'back', 'verso', 'resposta']);
  const idxSkill = colIdx(['englishskill', 'skill', 'habilidade']);
  const idxExp = colIdx(['expectedanswer', 'esperado']);
  const idxHint = colIdx(['vocabularyhint', 'dica']);
  const idxNext = colIdx(['nextreviewat', 'proxima_revisao']);

  if (idxFront === -1) {
    return { decks: [], flashcards: [], error: 'CSV deve conter uma coluna "frontText" ou "frente".' };
  }

  const validTypes: CardType[] = ['basic', 'cloze', 'latex', 'occlusion'];
  const validSkills: EnglishSkill[] = ['writing', 'reading', 'listening', 'speaking'];
  const flashcards: Flashcard[] = [];

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const front = (r[idxFront] || '').trim();
    if (!front) continue;
    const rawType = (idxType >= 0 ? r[idxType] : 'basic')?.trim().toLowerCase() as CardType;
    const rawSkill = (idxSkill >= 0 ? r[idxSkill] : '')?.trim().toLowerCase() as EnglishSkill;
    flashcards.push({
      id: `fc-csv-${now}-${i}`,
      deckName: (idxDeck >= 0 && r[idxDeck]?.trim()) || 'Importado CSV',
      cardType: validTypes.includes(rawType) ? rawType : 'basic',
      frontText: front,
      backText: (idxBack >= 0 ? r[idxBack] : '')?.trim() || '',
      englishSkill: validSkills.includes(rawSkill) ? rawSkill : undefined,
      expectedAnswer: idxExp >= 0 && r[idxExp]?.trim() ? r[idxExp].trim() : undefined,
      vocabularyHint: idxHint >= 0 && r[idxHint]?.trim() ? r[idxHint].trim() : undefined,
      fsrsStability: 0.5,
      fsrsDifficulty: 5.0,
      reps: 0,
      lapses: 0,
      nextReviewAt: (idxNext >= 0 && r[idxNext]?.trim()) || todayIso,
      lastReviewAt: '',
    });
  }

  if (flashcards.length === 0) {
    return { decks: [], flashcards: [], error: 'Nenhum cartão válido encontrado no CSV.' };
  }

  return { decks: deriveFlashcardDecks(flashcards, []), flashcards };
}

// ============================================================
// Schedule Tasks & Subtasks Import / Export
// ============================================================
export function exportTasksToJson(tasks: TaskItem[], subtasks: SubtaskItem[]): string {
  const taskIds = new Set(tasks.map((t) => t.id));
  return JSON.stringify(
    {
      format: 'mn-organiza-schedule-v1',
      exportedAt: new Date().toISOString(),
      tasks,
      subtasks: subtasks.filter((s) => taskIds.has(s.taskId)),
    },
    null,
    2,
  );
}

const VALID_TASK_STATUSES: TaskStatus[] = ['Backlog', 'Não iniciado', 'Em andamento', 'Em revisão', 'Concluído'];

export function parseImportedTasks(
  content: string,
  filename: string,
  defaultPillar = 'Planejamento',
): { tasks: TaskItem[]; subtasks: SubtaskItem[]; error?: string } {
  const trimmed = content.trim();
  if (!trimmed) {
    return { tasks: [], subtasks: [], error: 'Arquivo vazio.' };
  }

  const isJson = filename.toLowerCase().endsWith('.json') || trimmed.startsWith('{') || trimmed.startsWith('[');
  const now = Date.now();

  if (isJson) {
    try {
      const parsed = JSON.parse(trimmed);
      const rawTasks: Partial<TaskItem>[] = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.tasks)
          ? parsed.tasks
          : [];
      const rawSubs: Partial<SubtaskItem>[] = Array.isArray(parsed?.subtasks) ? parsed.subtasks : [];

      const idMap = new Map<string, string>();
      const tasks: TaskItem[] = [];

      rawTasks.forEach((t, idx) => {
        if (typeof t?.title !== 'string' || !t.title.trim()) return;
        const newId = `task-imp-${now}-${idx}`;
        if (typeof t.id === 'string' && t.id) idMap.set(t.id, newId);
        const status: TaskStatus = VALID_TASK_STATUSES.includes(t.status as TaskStatus)
          ? (t.status as TaskStatus)
          : 'Não iniciado';
        tasks.push({
          id: newId,
          eapCode: (typeof t.eapCode === 'string' && t.eapCode.trim()) || `IMP.${idx + 1}`,
          pillar: (typeof t.pillar === 'string' && t.pillar.trim()) || defaultPillar,
          subtopic: (typeof t.subtopic === 'string' && t.subtopic.trim()) || 'Geral',
          title: t.title.trim(),
          description: typeof t.description === 'string' ? t.description : '',
          startDate: typeof t.startDate === 'string' && t.startDate ? t.startDate : '2026-12-15',
          endDate: typeof t.endDate === 'string' && t.endDate ? t.endDate : '2026-12-22',
          startTime: typeof t.startTime === 'string' && t.startTime ? t.startTime : '08:00',
          endTime: typeof t.endTime === 'string' && t.endTime ? t.endTime : '10:00',
          status,
          progress: Math.max(0, Math.min(100, Number(t.progress) || 0)),
          progressMode: t.progressMode === 'manual' ? 'manual' : 'auto',
          priority: t.priority === 'Alta' || t.priority === 'Baixa' ? t.priority : 'Média',
          organizationName: typeof t.organizationName === 'string' ? t.organizationName : '',
          folderUrl: typeof t.folderUrl === 'string' ? t.folderUrl : '',
          extraLinks: Array.isArray(t.extraLinks) ? t.extraLinks : [],
          kanbanColumnId: typeof t.kanbanColumnId === 'string' ? t.kanbanColumnId : 'todo',
          kanbanOrder: Number.isFinite(Number(t.kanbanOrder)) ? Number(t.kanbanOrder) : 500 + idx * 10,
          dependencies: [],
          assigneeName: (typeof t.assigneeName === 'string' && t.assigneeName.trim()) || 'Micael Nildo',
          deliverableCode: typeof t.deliverableCode === 'string' ? t.deliverableCode : '',
          dependencyCode: typeof t.dependencyCode === 'string' ? t.dependencyCode : '',
          tags: Array.isArray(t.tags) ? t.tags.map(String) : [],
        });
      });

      const subtasks: SubtaskItem[] = [];
      rawSubs.forEach((s, idx) => {
        if (typeof s?.title !== 'string' || !s.title.trim()) return;
        const mappedTaskId = s.taskId ? idMap.get(s.taskId) : undefined;
        if (!mappedTaskId) return;
        subtasks.push({
          id: `sub-imp-${now}-${idx}`,
          taskId: mappedTaskId,
          title: s.title.trim(),
          isCompleted: Boolean(s.isCompleted),
          assigneeName: (typeof s.assigneeName === 'string' && s.assigneeName.trim()) || 'Micael Nildo',
          startDate: typeof s.startDate === 'string' ? s.startDate : undefined,
          endDate: typeof s.endDate === 'string' ? s.endDate : typeof s.dueDate === 'string' ? s.dueDate : undefined,
          dueDate: typeof s.dueDate === 'string' ? s.dueDate : typeof s.endDate === 'string' ? s.endDate : undefined,
          startTime: typeof s.startTime === 'string' ? s.startTime : undefined,
          endTime: typeof s.endTime === 'string' ? s.endTime : typeof s.dueTime === 'string' ? s.dueTime : undefined,
          dueTime: typeof s.dueTime === 'string' ? s.dueTime : typeof s.endTime === 'string' ? s.endTime : undefined,
          folderUrl: typeof s.folderUrl === 'string' ? s.folderUrl : undefined,
          orderIndex: Number.isFinite(Number(s.orderIndex)) ? Number(s.orderIndex) : idx,
        });
      });

      if (tasks.length === 0) {
        return { tasks: [], subtasks: [], error: 'Nenhuma tarefa válida encontrada no JSON.' };
      }
      return { tasks, subtasks };
    } catch {
      return { tasks: [], subtasks: [], error: 'JSON inválido. Verifique a formatação do arquivo.' };
    }
  }

  // CSV mode (supports the exact format exported by ScheduleModule!)
  const rows = parseCsvRows(trimmed);
  if (rows.length < 2) {
    return { tasks: [], subtasks: [], error: 'CSV precisa ter cabeçalho e ao menos 1 tarefa.' };
  }
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const colIdx = (aliases: string[]) => headers.findIndex((h) => aliases.includes(h));

  const idxEap = colIdx(['eap', 'eapcode', 'código']);
  const idxPillar = colIdx(['pilar', 'pillar']);
  const idxSub = colIdx(['subtópico', 'subtopico', 'subtopic']);
  const idxTitle = colIdx(['título', 'titulo', 'title', 'tarefa', 'nome']);
  const idxStart = colIdx(['início', 'inicio', 'startdate', 'data início']);
  const idxEnd = colIdx(['fim', 'enddate', 'data fim']);
  const idxStartTime = colIdx(['hora início', 'hora inicio', 'starttime']);
  const idxEndTime = colIdx(['hora fim', 'endtime']);
  const idxStatus = colIdx(['status']);
  const idxProg = colIdx(['progresso %', 'progresso', 'progress']);
  const idxAss = colIdx(['responsável', 'responsavel', 'assigneename', 'assignee']);
  const idxFolder = colIdx(['pasta', 'folderurl', 'link']);
  const idxDeliv = colIdx(['entregável', 'entregavel', 'deliverablecode']);

  if (idxTitle === -1) {
    return { tasks: [], subtasks: [], error: 'CSV deve conter uma coluna "Título" ou "title".' };
  }

  const tasks: TaskItem[] = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const title = (r[idxTitle] || '').trim();
    if (!title) continue;
    const rawStatus = (idxStatus >= 0 ? r[idxStatus] : '')?.trim() as TaskStatus;
    const status: TaskStatus = VALID_TASK_STATUSES.includes(rawStatus) ? rawStatus : 'Não iniciado';
    const colId =
      status === 'Backlog'
        ? 'backlog'
        : status === 'Não iniciado'
          ? 'todo'
          : status === 'Em andamento'
            ? 'doing'
            : status === 'Em revisão'
              ? 'review'
              : 'done';
    tasks.push({
      id: `task-csv-${now}-${i}`,
      eapCode: (idxEap >= 0 && r[idxEap]?.trim()) || `IMP.${i}`,
      pillar: (idxPillar >= 0 && r[idxPillar]?.trim()) || defaultPillar,
      subtopic: (idxSub >= 0 && r[idxSub]?.trim()) || 'Geral',
      title,
      description: '',
      startDate: (idxStart >= 0 && r[idxStart]?.trim()) || '2026-12-15',
      endDate: (idxEnd >= 0 && r[idxEnd]?.trim()) || '2026-12-22',
      startTime: (idxStartTime >= 0 && r[idxStartTime]?.trim()) || '08:00',
      endTime: (idxEndTime >= 0 && r[idxEndTime]?.trim()) || '10:00',
      status,
      progress: Math.max(0, Math.min(100, Number(idxProg >= 0 ? r[idxProg] : 0) || 0)),
      progressMode: 'auto',
      priority: 'Média',
      organizationName: '',
      folderUrl: idxFolder >= 0 ? r[idxFolder]?.trim() || '' : '',
      extraLinks: [],
      kanbanColumnId: colId,
      kanbanOrder: 500 + i * 10,
      dependencies: [],
      assigneeName: (idxAss >= 0 && r[idxAss]?.trim()) || 'Micael Nildo',
      deliverableCode: idxDeliv >= 0 ? r[idxDeliv]?.trim() || '' : '',
      dependencyCode: '',
      tags: [],
    });
  }

  if (tasks.length === 0) {
    return { tasks: [], subtasks: [], error: 'Nenhuma tarefa válida encontrada no CSV.' };
  }
  return { tasks, subtasks: [] };
}

// ============================================================
// Global Bulk Edit & Find/Replace Across All Pages
// ============================================================
export type BulkPageKey =
  | 'cronograma'
  | 'subtarefas'
  | 'orcamento'
  | 'estudos'
  | 'engenharia'
  | 'produtos'
  | 'conteudo'
  | 'portfolio'
  | 'equipe'
  | 'alarmes';

export const BULK_PAGE_OPTIONS: Array<{ key: BulkPageKey; label: string }> = [
  { key: 'cronograma', label: 'Cronograma & Tarefas' },
  { key: 'subtarefas', label: 'Subtarefas' },
  { key: 'orcamento', label: 'Orçamento, BOM & CMV' },
  { key: 'estudos', label: 'Estudos, Baralhos, Cards & Cursos' },
  { key: 'engenharia', label: 'Engenharia & Veículos' },
  { key: 'produtos', label: 'Produtos & Serviços' },
  { key: 'conteudo', label: 'Conteúdo Social' },
  { key: 'portfolio', label: 'Portfólio' },
  { key: 'equipe', label: 'Equipe & Organizações' },
  { key: 'alarmes', label: 'Alarmes' },
];

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function replaceTextInString(
  source: string | undefined,
  findText: string,
  replaceText: string,
  caseSensitive: boolean,
): { value: string | undefined; matches: number } {
  if (!source || !findText) return { value: source, matches: 0 };
  const regex = new RegExp(escapeRegExp(findText), caseSensitive ? 'g' : 'gi');
  const found = source.match(regex);
  if (!found || found.length === 0) return { value: source, matches: 0 };
  return { value: source.replace(regex, replaceText), matches: found.length };
}

export function applyGlobalTextReplace(
  ws: WorkspaceData,
  findText: string,
  replaceText: string,
  pages: Set<BulkPageKey>,
  caseSensitive = false,
): { workspace: WorkspaceData; totalReplacements: number; byPage: Record<BulkPageKey, number> } {
  const byPage: Record<BulkPageKey, number> = {
    cronograma: 0,
    subtarefas: 0,
    orcamento: 0,
    estudos: 0,
    engenharia: 0,
    produtos: 0,
    conteudo: 0,
    portfolio: 0,
    equipe: 0,
    alarmes: 0,
  };

  if (!findText) {
    return { workspace: ws, totalReplacements: 0, byPage };
  }

  const next: WorkspaceData = { ...ws };

  const rep = (page: BulkPageKey, val: string | undefined): string => {
    const res = replaceTextInString(val, findText, replaceText, caseSensitive);
    byPage[page] += res.matches;
    return res.value ?? '';
  };

  const repOpt = (page: BulkPageKey, val: string | undefined): string | undefined => {
    if (val === undefined) return undefined;
    const res = replaceTextInString(val, findText, replaceText, caseSensitive);
    byPage[page] += res.matches;
    return res.value;
  };

  if (pages.has('cronograma')) {
    next.tasks = ws.tasks.map((t) => ({
      ...t,
      title: rep('cronograma', t.title),
      subtopic: rep('cronograma', t.subtopic),
      description: rep('cronograma', t.description),
      assigneeName: rep('cronograma', t.assigneeName),
      organizationName: repOpt('cronograma', t.organizationName),
      folderUrl: repOpt('cronograma', t.folderUrl),
    }));
  }

  if (pages.has('subtarefas')) {
    next.subtasks = ws.subtasks.map((s) => ({
      ...s,
      title: rep('subtarefas', s.title),
      assigneeName: rep('subtarefas', s.assigneeName),
      folderUrl: repOpt('subtarefas', s.folderUrl),
    }));
  }

  if (pages.has('orcamento')) {
    next.transactions = ws.transactions.map((tx) => ({
      ...tx,
      costCenter: rep('orcamento', tx.costCenter),
      category: rep('orcamento', tx.category),
      description: rep('orcamento', tx.description),
      fileUrl: repOpt('orcamento', tx.fileUrl),
    }));
    next.bomItems = ws.bomItems.map((b) => ({
      ...b,
      subsystem: rep('orcamento', b.subsystem),
      itemName: rep('orcamento', b.itemName),
      spec: rep('orcamento', b.spec),
      supplierUrl: rep('orcamento', b.supplierUrl),
      fileUrl: repOpt('orcamento', b.fileUrl),
    }));
    next.cmvRecipes = ws.cmvRecipes.map((r) => ({
      ...r,
      name: rep('orcamento', r.name),
      fileUrl: repOpt('orcamento', r.fileUrl),
    }));
  }

  if (pages.has('estudos')) {
    next.flashcardDecks = (ws.flashcardDecks || []).map((d) => ({
      ...d,
      name: rep('estudos', d.name),
      description: repOpt('estudos', d.description),
    }));
    next.flashcards = ws.flashcards.map((c) => ({
      ...c,
      deckName: rep('estudos', c.deckName),
      frontText: rep('estudos', c.frontText),
      backText: rep('estudos', c.backText),
    }));
    next.studyNotes = ws.studyNotes.map((n) => ({
      ...n,
      title: rep('estudos', n.title),
      contentMd: rep('estudos', n.contentMd),
      summaryMd: rep('estudos', n.summaryMd),
    }));
    next.syllabusItems = ws.syllabusItems.map((s) => ({
      ...s,
      subject: rep('estudos', s.subject),
      topic: rep('estudos', s.topic),
      subtopic: rep('estudos', s.subtopic),
    }));
    next.uniCourses = ws.uniCourses.map((u) => ({
      ...u,
      name: rep('estudos', u.name),
      deliverableProject: rep('estudos', u.deliverableProject),
    }));
    next.externalCourses = (ws.externalCourses || []).map((ec) => ({
      ...ec,
      name: rep('estudos', ec.name),
      platform: rep('estudos', ec.platform),
      studiedContent: rep('estudos', ec.studiedContent),
      filesFolderUrl: rep('estudos', ec.filesFolderUrl),
    }));
  }

  if (pages.has('engenharia')) {
    next.vehicles = ws.vehicles.map((v) => ({
      ...v,
      name: rep('engenharia', v.name),
      subtitle: rep('engenharia', v.subtitle),
      phases: v.phases.map((ph) => ({
        ...ph,
        checklist: ph.checklist.map((item) => ({
          ...item,
          label: rep('engenharia', item.label),
        })),
      })),
    }));
  }

  if (pages.has('produtos')) {
    next.productsServices = ws.productsServices.map((p) => ({
      ...p,
      name: rep('produtos', p.name),
      description: rep('produtos', p.description),
      businessUnit: rep('produtos', p.businessUnit),
      folderUrl: rep('produtos', p.folderUrl),
    }));
  }

  if (pages.has('conteudo')) {
    next.contentPieces = ws.contentPieces.map((c) => ({
      ...c,
      title: rep('conteudo', c.title),
      hook: rep('conteudo', c.hook),
      scriptMd: rep('conteudo', c.scriptMd),
      caption: repOpt('conteudo', c.caption),
    }));
  }

  if (pages.has('portfolio')) {
    next.portfolioItems = ws.portfolioItems.map((p) => ({
      ...p,
      title: rep('portfolio', p.title),
      summary: rep('portfolio', p.summary),
      specsText: rep('portfolio', p.specsText),
    }));
  }

  if (pages.has('equipe')) {
    next.organizations = ws.organizations.map((o) => ({
      ...o,
      name: rep('equipe', o.name),
      micaelArea: rep('equipe', o.micaelArea),
      responsibilities: rep('equipe', o.responsibilities),
      folderUrl: rep('equipe', o.folderUrl),
    }));
    next.teamMembers = ws.teamMembers.map((m) => ({
      ...m,
      name: rep('equipe', m.name),
      fullName: repOpt('equipe', m.fullName),
      roleTitle: rep('equipe', m.roleTitle),
      area: rep('equipe', m.area),
      subsystem: rep('equipe', m.subsystem),
    }));
  }

  if (pages.has('alarmes')) {
    next.alarms = ws.alarms.map((a) => ({
      ...a,
      label: rep('alarmes', a.label),
    }));
  }

  const totalReplacements = Object.values(byPage).reduce((sum, n) => sum + n, 0);
  return { workspace: next, totalReplacements, byPage };
}

// ============================================================
// Engineering: Detailed 3-Month (90 days / 12 weeks) Vehicle Build Schedule
// ============================================================
interface VehiclePhaseTemplate {
  phaseNum: number;
  phaseTitle: string;
  startOffsetDays: number;
  endOffsetDays: number;
  startTime: string;
  endTime: string;
  assignee: string;
  subtasks: Array<{ title: string; startOffset: number; endOffset: number; startTime: string; endTime: string; assignee?: string }>;
}

function getVehicleThreeMonthTemplates(vehicleType: string, vehicleName: string): VehiclePhaseTemplate[] {
  const short = vehicleName.split('—')[0].trim() || vehicleName;
  if (vehicleType === 'rc_plane') {
    return [
      {
        phaseNum: 1,
        phaseTitle: 'Mês 1 · Sem 1–2: Definição Aerodinâmica & Requisitos',
        startOffsetDays: 0,
        endOffsetDays: 14,
        startTime: '14:00',
        endTime: '17:00',
        assignee: 'Micael Nildo',
        subtasks: [
          { title: 'Definir missão, peso alvo (<1,2 kg), perfil Clark-Y e carga alar W/S', startOffset: 0, endOffset: 6, startTime: '14:00', endTime: '16:30' },
          { title: 'Dimensionar asa (MAC, corda), braço de cauda e superfícies de comando', startOffset: 7, endOffset: 14, startTime: '14:00', endTime: '17:00' },
        ],
      },
      {
        phaseNum: 2,
        phaseTitle: 'Mês 1 · Sem 3–4: Modelagem CAD 3D & Planta de Corte',
        startOffsetDays: 15,
        endOffsetDays: 29,
        startTime: '14:00',
        endTime: '17:30',
        assignee: 'Micael Nildo',
        subtasks: [
          { title: 'Modelar nervuras, longarina de carbono e fuselagem completa em CAD 3D', startOffset: 15, endOffset: 22, startTime: '14:00', endTime: '17:00' },
          { title: 'Validar CG a 25% MAC e gerar arquivos DXF para corte a laser', startOffset: 23, endOffset: 29, startTime: '14:00', endTime: '17:30', assignee: 'Nome 4' },
        ],
      },
      {
        phaseNum: 3,
        phaseTitle: 'Mês 2 · Sem 5–6: Simulação XFLR5 & Estabilidade',
        startOffsetDays: 30,
        endOffsetDays: 44,
        startTime: '14:00',
        endTime: '17:00',
        assignee: 'Micael Nildo',
        subtasks: [
          { title: 'Rodar polares Cl/Cd, distribuição de sustentação e margem estática no XFLR5', startOffset: 30, endOffset: 37, startTime: '14:00', endTime: '17:00' },
          { title: 'Analisar velocidade de estol, estabilidade longitudinal e ajustes de empenagem', startOffset: 38, endOffset: 44, startTime: '14:00', endTime: '16:30' },
        ],
      },
      {
        phaseNum: 4,
        phaseTitle: 'Mês 2 · Sem 7–8: BOM, Compras & Corte de Materiais',
        startOffsetDays: 45,
        endOffsetDays: 59,
        startTime: '15:00',
        endTime: '18:00',
        assignee: 'Nome 4',
        subtasks: [
          { title: 'Adquirir motor 1100KV, ESC 40A, servos MG, rádio/receptor e LiPo 3S', startOffset: 45, endOffset: 52, startTime: '15:00', endTime: '17:30', assignee: 'Nome 4' },
          { title: 'Executar corte laser em balsa/compensado e conferir tolerâncias das peças', startOffset: 53, endOffset: 59, startTime: '15:00', endTime: '18:00', assignee: 'Nome 4' },
        ],
      },
      {
        phaseNum: 5,
        phaseTitle: 'Mês 3 · Sem 9–10: Construção Estrutural & Eletrônica',
        startOffsetDays: 60,
        endOffsetDays: 74,
        startTime: '14:00',
        endTime: '18:00',
        assignee: 'Nome 4',
        subtasks: [
          { title: 'Colar asas com longarina de carbono, fuselagem e berço do motor', startOffset: 60, endOffset: 67, startTime: '14:00', endTime: '18:00', assignee: 'Nome 4' },
          { title: 'Aplicar entelagem termoencolhível, instalar servos, linkagem e eletrônica', startOffset: 68, endOffset: 74, startTime: '14:00', endTime: '18:00', assignee: 'Micael Nildo' },
        ],
      },
      {
        phaseNum: 6,
        phaseTitle: 'Mês 3 · Sem 11–12: Ensaios em Solo & Voo Inaugural',
        startOffsetDays: 75,
        endOffsetDays: 89,
        startTime: '07:00',
        endTime: '11:00',
        assignee: 'Micael Nildo',
        subtasks: [
          { title: 'Teste estático de empuxo, balanceamento de CG, alcance de rádio e táxi', startOffset: 75, endOffset: 82, startTime: '08:00', endTime: '11:00' },
          { title: 'Voo inaugural, trimagem em voo e registro de telemetria / vídeo final', startOffset: 83, endOffset: 89, startTime: '07:00', endTime: '11:00' },
        ],
      },
    ];
  }

  if (vehicleType === 'car') {
    return [
      {
        phaseNum: 1,
        phaseTitle: 'Mês 1 · Sem 1–2: Conceito, Regulamento & Arquitetura',
        startOffsetDays: 0,
        endOffsetDays: 14,
        startTime: '13:30',
        endTime: '16:30',
        assignee: 'Micael Nildo',
        subtasks: [
          { title: 'Congelar requisitos FSG/FSAE, ergonomia do cockpit e metas de massa/potência', startOffset: 0, endOffset: 6, startTime: '13:30', endTime: '16:30' },
          { title: 'Definir arquitetura de powertrain EV, entre-eixos (1550 mm) e bitolas', startOffset: 7, endOffset: 14, startTime: '13:30', endTime: '16:30', assignee: 'Nome 5' },
        ],
      },
      {
        phaseNum: 2,
        phaseTitle: 'Mês 1 · Sem 3–4: CAD Chassi Tubular, Suspensão & Aero',
        startOffsetDays: 15,
        endOffsetDays: 29,
        startTime: '13:30',
        endTime: '17:00',
        assignee: 'Nome 5',
        subtasks: [
          { title: 'Modelar chassi tubular 4130, pontos de fixação e suspensão double-wishbone', startOffset: 15, endOffset: 22, startTime: '13:30', endTime: '17:00', assignee: 'Nome 5' },
          { title: 'Modelar pacote aerodinâmico (asas, difusor) e embalagem do acumulador HV', startOffset: 23, endOffset: 29, startTime: '13:30', endTime: '17:00', assignee: 'Micael Nildo' },
        ],
      },
      {
        phaseNum: 3,
        phaseTitle: 'Mês 2 · Sem 5–6: Simulação FEA, CFD & Dinâmica Veicular',
        startOffsetDays: 30,
        endOffsetDays: 44,
        startTime: '13:30',
        endTime: '16:30',
        assignee: 'Nome 5',
        subtasks: [
          { title: 'Simular rigidez torcional FEA (>2200 Nm/deg) e análise de impacto/roll hoop', startOffset: 30, endOffset: 37, startTime: '13:30', endTime: '16:30', assignee: 'Nome 5' },
          { title: 'Rodar CFD do difusor/asas e Lap Time Simulation (Skidpad & Autocross)', startOffset: 38, endOffset: 44, startTime: '13:30', endTime: '16:30' },
        ],
      },
      {
        phaseNum: 4,
        phaseTitle: 'Mês 2 · Sem 7–8: BOM, Compras & Usinagem de Gabarito',
        startOffsetDays: 45,
        endOffsetDays: 59,
        startTime: '14:00',
        endTime: '17:30',
        assignee: 'Nome 5',
        subtasks: [
          { title: 'Comprar tubos aço 4130, células HV, inversor, freios e terminais rotulares', startOffset: 45, endOffset: 52, startTime: '14:00', endTime: '17:00' },
          { title: 'Fabricar gabarito de soldagem do chassi e usinar mangas/cubos em CNC', startOffset: 53, endOffset: 59, startTime: '14:00', endTime: '17:30', assignee: 'Nome 5' },
        ],
      },
      {
        phaseNum: 5,
        phaseTitle: 'Mês 3 · Sem 9–10: Soldagem TIG, Montagem & Chicote HV',
        startOffsetDays: 60,
        endOffsetDays: 74,
        startTime: '13:00',
        endTime: '17:30',
        assignee: 'Nome 5',
        subtasks: [
          { title: 'Soldar chassi tubular em TIG, montar suspensão, direção e sistema de freios', startOffset: 60, endOffset: 67, startTime: '13:00', endTime: '17:30', assignee: 'Nome 5' },
          { title: 'Integrar acumulador HV, BMS, inversor, chicote elétrico e carenagem', startOffset: 68, endOffset: 74, startTime: '13:00', endTime: '17:30', assignee: 'Micael Nildo' },
        ],
      },
      {
        phaseNum: 6,
        phaseTitle: 'Mês 3 · Sem 11–12: Scrutineering & Testes em Pista',
        startOffsetDays: 75,
        endOffsetDays: 89,
        startTime: '08:00',
        endTime: '13:00',
        assignee: 'Micael Nildo',
        subtasks: [
          { title: 'Executar checklist Scrutineering: Tilt 60°, frenagem 4 rodas e isolação HV', startOffset: 75, endOffset: 82, startTime: '08:00', endTime: '12:00' },
          { title: 'Shakedown dinâmico, acerto de suspensão/cambagem e coleta de telemetria', startOffset: 83, endOffset: 89, startTime: '08:00', endTime: '13:00' },
        ],
      },
    ];
  }

  if (vehicleType === 'rocket') {
    return [
      {
        phaseNum: 1,
        phaseTitle: 'Mês 1 · Sem 1–2: Arquitetura de Propulsão & Segurança',
        startOffsetDays: 0,
        endOffsetDays: 14,
        startTime: '16:00',
        endTime: '18:30',
        assignee: 'Micael Nildo',
        subtasks: [
          { title: 'Fechar parâmetros HCR-5100 (N2O/Álcool, O/F=2,1, 250 lbf, 5000 Ns)', startOffset: 0, endOffset: 6, startTime: '16:00', endTime: '18:30' },
          { title: 'Definir P&ID de alimentação, pressões MEOP (750 psi) e portões de segurança', startOffset: 7, endOffset: 14, startTime: '16:00', endTime: '18:30' },
        ],
      },
      {
        phaseNum: 2,
        phaseTitle: 'Mês 1 · Sem 3–4: CAD 3D Motor, Tanques & Fuselagem',
        startOffsetDays: 15,
        endOffsetDays: 29,
        startTime: '16:00',
        endTime: '19:00',
        assignee: 'Micael Nildo',
        subtasks: [
          { title: 'Modelar câmara de combustão, bocal, injetor e tanques pressurizados', startOffset: 15, endOffset: 22, startTime: '16:00', endTime: '19:00' },
          { title: 'Modelar fuselagem 4"×96", aletas de alumínio, baia de aviônica e paraquedas', startOffset: 23, endOffset: 29, startTime: '16:00', endTime: '19:00', assignee: 'Nome 4' },
        ],
      },
      {
        phaseNum: 3,
        phaseTitle: 'Mês 2 · Sem 5–6: Simulação Balística, Térmica & Estrutural',
        startOffsetDays: 30,
        endOffsetDays: 44,
        startTime: '16:00',
        endTime: '18:30',
        assignee: 'Micael Nildo',
        subtasks: [
          { title: 'Simular curva de empuxo (HalfCatSim) e estabilidade 1,5–2,5 cal (OpenRocket)', startOffset: 30, endOffset: 37, startTime: '16:00', endTime: '18:30' },
          { title: 'Validar margens estruturais FEA dos tanques e trajetória de recuperação', startOffset: 38, endOffset: 44, startTime: '16:00', endTime: '18:30' },
        ],
      },
      {
        phaseNum: 4,
        phaseTitle: 'Mês 2 · Sem 7–8: BOM, Compras & Usinagem CNC',
        startOffsetDays: 45,
        endOffsetDays: 59,
        startTime: '15:00',
        endTime: '18:30',
        assignee: 'Nome 4',
        subtasks: [
          { title: 'Adquirir conexões inox AN, válvulas criogênicas, tubo carbono 4" e sensores', startOffset: 45, endOffset: 52, startTime: '15:00', endTime: '18:00', assignee: 'Nome 4' },
          { title: 'Usinar placa injetora, flanges, anéis de vedação e aletas em CNC', startOffset: 53, endOffset: 59, startTime: '15:00', endTime: '18:30', assignee: 'Nome 4' },
        ],
      },
      {
        phaseNum: 5,
        phaseTitle: 'Mês 3 · Sem 9–10: Oxygen-Clean, Montagem & Aviônica',
        startOffsetDays: 60,
        endOffsetDays: 74,
        startTime: '15:00',
        endTime: '19:00',
        assignee: 'Nome 4',
        subtasks: [
          { title: 'Executar protocolo de limpeza Oxygen-Clean (inspeção UV) e montagem do motor', startOffset: 60, endOffset: 67, startTime: '15:00', endTime: '19:00', assignee: 'Nome 4' },
          { title: 'Integrar computador de voo, telemetria, sistema de ejeção e bancada de teste', startOffset: 68, endOffset: 74, startTime: '15:00', endTime: '19:00', assignee: 'Micael Nildo' },
        ],
      },
      {
        phaseNum: 6,
        phaseTitle: 'Mês 3 · Sem 11–12: Hidrostático, Cold Flow & Hot Fire',
        startOffsetDays: 75,
        endOffsetDays: 89,
        startTime: '08:00',
        endTime: '12:30',
        assignee: 'Micael Nildo',
        subtasks: [
          { title: 'Portões 1 e 2: Teste hidrostático 1,5× MEOP (1125 psi) e Cold Flow água/N2', startOffset: 75, endOffset: 82, startTime: '08:00', endTime: '12:00' },
          { title: 'Portão 3: Ensaio estático Hot Fire 250 lbf instrumentado e validação de voo', startOffset: 83, endOffset: 89, startTime: '08:00', endTime: '12:30' },
        ],
      },
    ];
  }

  if (vehicleType === 'satellite') {
    return [
      {
        phaseNum: 1,
        phaseTitle: 'Mês 1 · Sem 1–2: Missão, CDS Cal Poly & Orçamentos',
        startOffsetDays: 0,
        endOffsetDays: 14,
        startTime: '19:00',
        endTime: '21:00',
        assignee: 'Nome 6',
        subtasks: [
          { title: 'Definir requisitos de missão LEO e conformidade mecânica CDS Cal Poly (1U)', startOffset: 0, endOffset: 6, startTime: '19:00', endTime: '21:00', assignee: 'Nome 6' },
          { title: 'Fechar Mass Budget (<1330g), Power Budget e Link Budget (>3 dB)', startOffset: 7, endOffset: 14, startTime: '19:00', endTime: '21:00', assignee: 'Micael Nildo' },
        ],
      },
      {
        phaseNum: 2,
        phaseTitle: 'Mês 1 · Sem 3–4: CAD Estrutura & Stack PCBs PC/104',
        startOffsetDays: 15,
        endOffsetDays: 29,
        startTime: '19:00',
        endTime: '21:30',
        assignee: 'Nome 6',
        subtasks: [
          { title: 'Modelar chassi alumínio 1U, trilhos de ejeção e painéis solares deployables', startOffset: 15, endOffset: 22, startTime: '19:00', endTime: '21:00', assignee: 'Nome 6' },
          { title: 'Projetar esquemáticos e layout PC/104 (OBC, EPS, ADCS e transceptor UHF)', startOffset: 23, endOffset: 29, startTime: '19:00', endTime: '21:30', assignee: 'Nome 6' },
        ],
      },
      {
        phaseNum: 3,
        phaseTitle: 'Mês 2 · Sem 5–6: Simulação Orbital GMAT & Térmica',
        startOffsetDays: 30,
        endOffsetDays: 44,
        startTime: '19:00',
        endTime: '21:00',
        assignee: 'Nome 6',
        subtasks: [
          { title: 'Simular propagação orbital, eclipses e janelas de acesso no NASA GMAT', startOffset: 30, endOffset: 37, startTime: '19:00', endTime: '21:00', assignee: 'Nome 6' },
          { title: 'Validar balanço térmico orbital, controle de atitude ADCS e firmware de voo', startOffset: 38, endOffset: 44, startTime: '19:00', endTime: '21:00' },
        ],
      },
      {
        phaseNum: 4,
        phaseTitle: 'Mês 2 · Sem 7–8: BOM, Fabricação PCBs & Componentes',
        startOffsetDays: 45,
        endOffsetDays: 59,
        startTime: '19:00',
        endTime: '21:00',
        assignee: 'Nome 6',
        subtasks: [
          { title: 'Encomendar PCBs PC/104, células solares tripla junção, baterias e transceptor', startOffset: 45, endOffset: 52, startTime: '19:00', endTime: '21:00', assignee: 'Nome 6' },
          { title: 'Usinar estrutura 1U, realizar inspeção dimensional e soldagem SMD das placas', startOffset: 53, endOffset: 59, startTime: '19:00', endTime: '21:00', assignee: 'Nome 6' },
        ],
      },
      {
        phaseNum: 5,
        phaseTitle: 'Mês 3 · Sem 9–10: Bancada FlatSat & Integração Completa',
        startOffsetDays: 60,
        endOffsetDays: 74,
        startTime: '19:00',
        endTime: '21:30',
        assignee: 'Nome 6',
        subtasks: [
          { title: 'Montar e depurar subsistemas em bancada FlatSat (barramentos I2C/SPI/UART)', startOffset: 60, endOffset: 67, startTime: '19:00', endTime: '21:30', assignee: 'Nome 6' },
          { title: 'Integrar stack completo na estrutura 1U, antenas e chicotes internos', startOffset: 68, endOffset: 74, startTime: '19:00', endTime: '21:30', assignee: 'Micael Nildo' },
        ],
      },
      {
        phaseNum: 6,
        phaseTitle: 'Mês 3 · Sem 11–12: Testes Ambientais, RF & SatNOGS',
        startOffsetDays: 75,
        endOffsetDays: 89,
        startTime: '18:00',
        endTime: '21:00',
        assignee: 'Micael Nildo',
        subtasks: [
          { title: 'Executar ensaios de vibração, ciclagem térmica/TVAC e autonomia de bateria', startOffset: 75, endOffset: 82, startTime: '18:00', endTime: '21:00', assignee: 'Nome 6' },
          { title: 'Validar telemetria RF ponta a ponta com estação solo SatNOGS e dossiê final', startOffset: 83, endOffset: 89, startTime: '18:00', endTime: '21:00' },
        ],
      },
    ];
  }

  if (vehicleType === 'moto') {
    return [
      {
        phaseNum: 1,
        phaseTitle: 'Mês 1 · Sem 1–2: Geometria & Especificação do Protótipo',
        startOffsetDays: 0,
        endOffsetDays: 14,
        startTime: '14:00',
        endTime: '16:30',
        assignee: 'Nome 5',
        subtasks: [
          { title: 'Definir geometria (rake 24°, trail 98 mm, entre-eixos 1410 mm, peso 50/50)', startOffset: 0, endOffset: 6, startTime: '14:00', endTime: '16:30', assignee: 'Nome 5' },
          { title: 'Especificar conjunto motriz, ergonomia do piloto e curso de suspensão', startOffset: 7, endOffset: 14, startTime: '14:00', endTime: '16:30' },
        ],
      },
      {
        phaseNum: 2,
        phaseTitle: 'Mês 1 · Sem 3–4: CAD Chassi Treliça & Balança CNC',
        startOffsetDays: 15,
        endOffsetDays: 29,
        startTime: '14:00',
        endTime: '17:00',
        assignee: 'Nome 5',
        subtasks: [
          { title: 'Modelar chassi treliça tubular, caixa de direção e subchassi traseiro', startOffset: 15, endOffset: 22, startTime: '14:00', endTime: '17:00', assignee: 'Nome 5' },
          { title: 'Modelar balança traseira CNC, mesas de direção e link progressivo', startOffset: 23, endOffset: 29, startTime: '14:00', endTime: '17:00', assignee: 'Nome 5' },
        ],
      },
      {
        phaseNum: 3,
        phaseTitle: 'Mês 2 · Sem 5–6: Simulação FEA (1,4g) & Cinemática',
        startOffsetDays: 30,
        endOffsetDays: 44,
        startTime: '14:00',
        endTime: '16:30',
        assignee: 'Nome 5',
        subtasks: [
          { title: 'Rodar casos de carga FEA: frenagem 1,4g, impacto vertical e inclinação 50°', startOffset: 30, endOffset: 37, startTime: '14:00', endTime: '16:30', assignee: 'Nome 5' },
          { title: 'Validar curva de anti-squat (~102%) e rigidez lateral/torcional do chassi', startOffset: 38, endOffset: 44, startTime: '14:00', endTime: '16:30' },
        ],
      },
      {
        phaseNum: 4,
        phaseTitle: 'Mês 2 · Sem 7–8: BOM, Compras & Usinagem CNC',
        startOffsetDays: 45,
        endOffsetDays: 59,
        startTime: '14:00',
        endTime: '17:00',
        assignee: 'Nome 4',
        subtasks: [
          { title: 'Adquirir tubos cromo-molibdênio, suspensão invertida, freios radiais e rodas', startOffset: 45, endOffset: 52, startTime: '14:00', endTime: '17:00', assignee: 'Nome 4' },
          { title: 'Construir gabarito de alinhamento e usinar mesas, eixos e balança CNC', startOffset: 53, endOffset: 59, startTime: '14:00', endTime: '17:00', assignee: 'Nome 4' },
        ],
      },
      {
        phaseNum: 5,
        phaseTitle: 'Mês 3 · Sem 9–10: Soldagem TIG & Montagem Mecânica',
        startOffsetDays: 60,
        endOffsetDays: 74,
        startTime: '14:00',
        endTime: '17:30',
        assignee: 'Nome 4',
        subtasks: [
          { title: 'Executar soldagem TIG do chassi treliça e controle dimensional no gabarito', startOffset: 60, endOffset: 67, startTime: '14:00', endTime: '17:30', assignee: 'Nome 4' },
          { title: 'Montar motor, suspensão, freios, chicote elétrico e carenagem protótipo', startOffset: 68, endOffset: 74, startTime: '14:00', endTime: '17:30', assignee: 'Nome 5' },
        ],
      },
      {
        phaseNum: 6,
        phaseTitle: 'Mês 3 · Sem 11–12: Acerto de Sag, Dinamômetro & Pista',
        startOffsetDays: 75,
        endOffsetDays: 89,
        startTime: '08:30',
        endTime: '12:30',
        assignee: 'Micael Nildo',
        subtasks: [
          { title: 'Ajustar sag estático/dinâmico (30%), alinhamento de rodas e mapa em dinamômetro', startOffset: 75, endOffset: 82, startTime: '09:00', endTime: '12:30' },
          { title: 'Testes dinâmicos de frenagem, curvas e relatório técnico final do protótipo', startOffset: 83, endOffset: 89, startTime: '08:30', endTime: '12:30' },
        ],
      },
    ];
  }

  // Generic custom vehicle/product 3-month schedule
  return [
    {
      phaseNum: 1,
      phaseTitle: `Mês 1 · Sem 1–2: Definição de Requisitos (${short})`,
      startOffsetDays: 0,
      endOffsetDays: 14,
      startTime: '14:00',
      endTime: '17:00',
      assignee: 'Micael Nildo',
      subtasks: [
        { title: `Especificar requisitos técnicos, metas de desempenho e segurança de ${short}`, startOffset: 0, endOffset: 6, startTime: '14:00', endTime: '17:00' },
        { title: `Congelar arquitetura de subsistemas e plano de entregas de ${short}`, startOffset: 7, endOffset: 14, startTime: '14:00', endTime: '17:00' },
      ],
    },
    {
      phaseNum: 2,
      phaseTitle: `Mês 1 · Sem 3–4: Modelagem CAD 3D (${short})`,
      startOffsetDays: 15,
      endOffsetDays: 29,
      startTime: '14:00',
      endTime: '17:00',
      assignee: 'Micael Nildo',
      subtasks: [
        { title: `Modelar estrutura principal e componentes mecânicos/eletrônicos em CAD 3D`, startOffset: 15, endOffset: 22, startTime: '14:00', endTime: '17:00' },
        { title: `Revisar interferências, tolerâncias e desenhos de fabricação`, startOffset: 23, endOffset: 29, startTime: '14:00', endTime: '17:00' },
      ],
    },
    {
      phaseNum: 3,
      phaseTitle: `Mês 2 · Sem 5–6: Simulação & Validação (${short})`,
      startOffsetDays: 30,
      endOffsetDays: 44,
      startTime: '14:00',
      endTime: '17:00',
      assignee: 'Micael Nildo',
      subtasks: [
        { title: `Executar simulações estruturais/funcionais (FEA/CFD/Bancada)`, startOffset: 30, endOffset: 37, startTime: '14:00', endTime: '17:00' },
        { title: `Iterar geometria com base nos resultados e congelar revisão final`, startOffset: 38, endOffset: 44, startTime: '14:00', endTime: '17:00' },
      ],
    },
    {
      phaseNum: 4,
      phaseTitle: `Mês 2 · Sem 7–8: BOM, Compras & Fabricação de Peças`,
      startOffsetDays: 45,
      endOffsetDays: 59,
      startTime: '14:00',
      endTime: '17:00',
      assignee: 'Micael Nildo',
      subtasks: [
        { title: `Cotar e adquirir todos os itens da BOM técnica e insumos`, startOffset: 45, endOffset: 52, startTime: '14:00', endTime: '17:00' },
        { title: `Executar usinagem, impressão 3D e preparação das peças`, startOffset: 53, endOffset: 59, startTime: '14:00', endTime: '17:00' },
      ],
    },
    {
      phaseNum: 5,
      phaseTitle: `Mês 3 · Sem 9–10: Construção & Integração (${short})`,
      startOffsetDays: 60,
      endOffsetDays: 74,
      startTime: '14:00',
      endTime: '17:30',
      assignee: 'Micael Nildo',
      subtasks: [
        { title: `Montar estrutura, subsistemas mecânicos e eletrônica embarcada`, startOffset: 60, endOffset: 67, startTime: '14:00', endTime: '17:30' },
        { title: `Realizar integração completa, cabeamento e acabamento final`, startOffset: 68, endOffset: 74, startTime: '14:00', endTime: '17:30' },
      ],
    },
    {
      phaseNum: 6,
      phaseTitle: `Mês 3 · Sem 11–12: Testes, Calibração & Entrega (${short})`,
      startOffsetDays: 75,
      endOffsetDays: 89,
      startTime: '09:00',
      endTime: '12:30',
      assignee: 'Micael Nildo',
      subtasks: [
        { title: `Realizar testes em bancada, calibração e validação de segurança`, startOffset: 75, endOffset: 82, startTime: '09:00', endTime: '12:30' },
        { title: `Executar teste operacional final e fechar dossiê técnico`, startOffset: 83, endOffset: 89, startTime: '09:00', endTime: '12:30' },
      ],
    },
  ];
}

export function buildVehicleThreeMonthSchedule(
  vehicle: { id: string; vehicleType: string; name: string },
  startDate = '2027-01-01',
  eapPrefix = '5.M',
): { tasks: TaskItem[]; subtasks: SubtaskItem[] } {
  const templates = getVehicleThreeMonthTemplates(vehicle.vehicleType, vehicle.name);
  const shortName = vehicle.name.split('—')[0].trim() || vehicle.name;
  const slug = vehicle.id.replace(/[^a-z0-9_-]/gi, '').toLowerCase() || 'veh';
  const tasks: TaskItem[] = [];
  const subtasks: SubtaskItem[] = [];

  templates.forEach((tpl, idx) => {
    const taskId = `task-eng3m-${slug}-p${tpl.phaseNum}`;
    const prevId = idx > 0 ? `task-eng3m-${slug}-p${templates[idx - 1].phaseNum}` : '';
    const start = shiftIsoDate(startDate, tpl.startOffsetDays);
    const end = shiftIsoDate(startDate, tpl.endOffsetDays);
    tasks.push({
      id: taskId,
      eapCode: `${eapPrefix}.${tpl.phaseNum}`,
      pillar: 'Engenharia',
      subtopic: shortName,
      title: `[${shortName} · 3 Meses] ${tpl.phaseTitle}`,
      description: `Cronograma detalhado de construção em 3 meses (90 dias / 12 semanas) para ${vehicle.name}.`,
      startDate: start,
      endDate: end,
      startTime: tpl.startTime,
      endTime: tpl.endTime,
      status: idx === 0 ? 'Em andamento' : 'Não iniciado',
      progress: idx === 0 ? 25 : 0,
      progressMode: 'auto',
      priority: 'Alta',
      organizationName: `Equipe ${shortName}`,
      folderUrl: '',
      extraLinks: [],
      kanbanColumnId: idx === 0 ? 'doing' : 'todo',
      kanbanOrder: 600 + idx * 10,
      dependencies: prevId ? [{ targetTaskId: prevId, type: 'FS' }] : [],
      assigneeName: tpl.assignee,
      deliverableCode: `ENG-${slug.toUpperCase().slice(0, 4)}-F${tpl.phaseNum}`,
      dependencyCode: prevId ? `${eapPrefix}.${tpl.phaseNum - 1}` : '',
      tags: ['engenharia', 'cronograma-3-meses', vehicle.id, shortName],
    });

    tpl.subtasks.forEach((st, sIdx) => {
      const sStart = shiftIsoDate(startDate, st.startOffset);
      const sEnd = shiftIsoDate(startDate, st.endOffset);
      subtasks.push({
        id: `sub-eng3m-${slug}-p${tpl.phaseNum}-${sIdx + 1}`,
        taskId,
        title: st.title,
        isCompleted: false,
        assigneeName: st.assignee || tpl.assignee,
        startDate: sStart,
        endDate: sEnd,
        dueDate: sEnd,
        startTime: st.startTime,
        endTime: st.endTime,
        dueTime: st.endTime,
        orderIndex: sIdx,
      });
    });
  });

  return { tasks, subtasks };
}

// ============================================================
// Artes · Animação: Detailed 1-Month (30 days / 4 weeks) 3D Models & Animation Schedule
// ============================================================
export function buildAnimationOneMonthSchedule(
  startDate = '2027-01-04',
): { tasks: TaskItem[]; subtasks: SubtaskItem[] } {
  const weeks = [
    {
      weekNum: 1,
      eap: '4.A.1',
      title: 'Semana 1 (Dias 1–7): Conceito, Storyboard & Blockout 3D',
      desc: 'Pré-produção visual, animatic 2D, blockout de cenários e modelagem base dos personagens e props 3D.',
      startOff: 0,
      endOff: 6,
      startTime: '19:00',
      endTime: '21:30',
      assignee: 'Nome 3',
      deliverable: 'ART-3D-S1',
      subs: [
        { title: 'Roteiro visual, Moodboard, Concept Art dos modelos 3D e Storyboard/Animatic', startOff: 0, endOff: 1, startTime: '19:00', endTime: '21:30', assignee: 'Nome 3' },
        { title: 'Blockout 3D de cenário, escala real, composição de planos e câmeras guia', startOff: 2, endOff: 3, startTime: '19:00', endTime: '21:30', assignee: 'Micael Nildo' },
        { title: 'Modelagem Base (Hard-Surface e Orgânica) dos personagens principais e props', startOff: 4, endOff: 6, startTime: '19:00', endTime: '21:30', assignee: 'Nome 3' },
      ],
    },
    {
      weekNum: 2,
      eap: '4.A.2',
      title: 'Semana 2 (Dias 8–14): Escultura, Retopologia, UV & Lookdev PBR',
      desc: 'Finalização geométrica dos modelos 3D com malha pronta para deformação, UVs limpas e materiais PBR.',
      startOff: 7,
      endOff: 13,
      startTime: '19:00',
      endTime: '21:30',
      assignee: 'Nome 3',
      deliverable: 'ART-3D-S2',
      subs: [
        { title: 'Escultura High-Poly de detalhes finos e Retopologia limpa (edge loops de articulação)', startOff: 7, endOff: 8, startTime: '19:00', endTime: '21:30', assignee: 'Nome 3' },
        { title: 'Abertura de UVs (UDIMs) e Baking de mapas (Normal, AO, Curvature, Height)', startOff: 9, endOff: 10, startTime: '19:00', endTime: '21:30', assignee: 'Nome 3' },
        { title: 'Texturização PBR (Substance/Blender), Shaders e teste de Lookdev sob HDRI', startOff: 11, endOff: 13, startTime: '19:00', endTime: '21:30', assignee: 'Micael Nildo' },
      ],
    },
    {
      weekNum: 3,
      eap: '4.A.3',
      title: 'Semana 3 (Dias 15–21): Rigging, Layout & Blocking da Animação',
      desc: 'Construção do rig articulado, pintura de pesos, staging das cenas e poses-chave (blocking) da animação.',
      startOff: 14,
      endOff: 20,
      startTime: '19:00',
      endTime: '21:30',
      assignee: 'Nome 2',
      deliverable: 'ART-ANIM-S3',
      subs: [
        { title: 'Rigging completo (ossos, controles IK/FK, blendshapes faciais) e Weight Painting', startOff: 14, endOff: 15, startTime: '19:00', endTime: '21:30', assignee: 'Nome 2' },
        { title: 'Layout 3D das cenas, animação de câmeras e poses-chave (Keyframes / Extremes)', startOff: 16, endOff: 17, startTime: '19:00', endTime: '21:30', assignee: 'Nome 2' },
        { title: 'Blocking Plus: breakdowns, timing, antecipação, arcos e revisão em Playblast', startOff: 18, endOff: 20, startTime: '19:00', endTime: '21:30', assignee: 'Nome 2' },
      ],
    },
    {
      weekNum: 4,
      eap: '4.A.4',
      title: 'Semana 4 (Dias 22–30): Spline/Polish, Iluminação, Render & Pós',
      desc: 'Refinamento final das curvas de animação, iluminação cinematográfica, renderização em passes e pós-produção.',
      startOff: 21,
      endOff: 29,
      startTime: '19:00',
      endTime: '22:00',
      assignee: 'Micael Nildo',
      deliverable: 'VID-ANIM-1M',
      subs: [
        { title: 'Spline & Polish no Graph Editor, sobreposição (follow-through) e simulações secundárias', startOff: 21, endOff: 23, startTime: '19:00', endTime: '21:30', assignee: 'Nome 2' },
        { title: 'Iluminação cinematográfica final, configuração de passes e Render Cycles/Eevee', startOff: 24, endOff: 26, startTime: '19:00', endTime: '22:00', assignee: 'Micael Nildo' },
        { title: 'Compositing VFX, Color Grading (DaVinci Resolve), Sound Design e exportação Master 4K', startOff: 27, endOff: 29, startTime: '19:00', endTime: '22:00', assignee: 'Micael Nildo' },
      ],
    },
  ];

  const tasks: TaskItem[] = [];
  const subtasks: SubtaskItem[] = [];

  weeks.forEach((w, idx) => {
    const taskId = `task-art1m-w${w.weekNum}`;
    const prevId = idx > 0 ? `task-art1m-w${weeks[idx - 1].weekNum}` : '';
    tasks.push({
      id: taskId,
      eapCode: w.eap,
      pillar: 'Artes',
      subtopic: 'Animação 3D (1 Mês)',
      title: w.title,
      description: w.desc,
      startDate: shiftIsoDate(startDate, w.startOff),
      endDate: shiftIsoDate(startDate, w.endOff),
      startTime: w.startTime,
      endTime: w.endTime,
      status: idx === 0 ? 'Em andamento' : 'Não iniciado',
      progress: idx === 0 ? 33 : 0,
      progressMode: 'auto',
      priority: 'Alta',
      organizationName: 'Estúdio Criativo MN',
      folderUrl: 'https://drive.google.com/drive/folders/mn-animacao-3d-1mes',
      extraLinks: [],
      kanbanColumnId: idx === 0 ? 'doing' : 'todo',
      kanbanOrder: 450 + idx * 10,
      dependencies: prevId ? [{ targetTaskId: prevId, type: 'FS' }] : [],
      assigneeName: w.assignee,
      deliverableCode: w.deliverable,
      dependencyCode: prevId ? weeks[idx - 1].eap : '',
      tags: ['artes', 'animacao', 'modelos-3d', 'cronograma-1-mes'],
    });

    w.subs.forEach((s, sIdx) => {
      const sStart = shiftIsoDate(startDate, s.startOff);
      const sEnd = shiftIsoDate(startDate, s.endOff);
      subtasks.push({
        id: `sub-art1m-w${w.weekNum}-${sIdx + 1}`,
        taskId,
        title: s.title,
        isCompleted: idx === 0 && sIdx === 0,
        assigneeName: s.assignee,
        startDate: sStart,
        endDate: sEnd,
        dueDate: sEnd,
        startTime: s.startTime,
        endTime: s.endTime,
        dueTime: s.endTime,
        orderIndex: sIdx,
      });
    });
  });

  return { tasks, subtasks };
}

// ============================================================
// Micael Worked Hours Analytics (Day, Week, Month, Year, Total + Tag, Org, Product)
// ============================================================

export function isMicaelAssignee(name?: string): boolean {
  const n = (name || '').trim().toLowerCase();
  if (!n) return false;
  return n.includes('micael') || n.includes('titular');
}

export function calcTimeSpanHours(startTime?: string, endTime?: string, fallbackHours = 2): number {
  const parse = (t?: string): number | null => {
    if (!t || !/^\d{1,2}:\d{2}$/.test(t.trim())) return null;
    const [h, m] = t.trim().split(':').map(Number);
    if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) return null;
    return h * 60 + m;
  };
  const s = parse(startTime);
  const e = parse(endTime);
  if (s === null || e === null) return fallbackHours;
  const diff = e - s;
  if (diff <= 0) return fallbackHours;
  return Math.round((diff / 60) * 100) / 100;
}

export function getTodayIsoLocal(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getIsoWeekKey(isoDate: string): { key: string; label: string } {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return { key: '0000-W00', label: 'Sem 0' };
  const date = new Date(Date.UTC(y, m - 1, d));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  const weekYear = date.getUTCFullYear();
  const wStr = String(weekNo).padStart(2, '0');
  return {
    key: `${weekYear}-W${wStr}`,
    label: `S${wStr}/${String(weekYear).slice(-2)}`,
  };
}

const MONTH_SHORT_PT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return ym;
  return `${MONTH_SHORT_PT[m - 1]}/${String(y).slice(-2)}`;
}

function formatDayLabel(iso: string): string {
  const [, m, d] = iso.split('-');
  if (!m || !d) return iso;
  return `${d}/${m}`;
}

export function buildDefaultMicaelTimeLogs(referenceDate = getTodayIsoLocal()): MicaelTimeLog[] {
  const shift = (offsetDays: number) => shiftIsoDate(referenceDate, offsetDays);
  const rows: Array<Omit<MicaelTimeLog, 'id' | 'isTemplateSeed'>> = [
    // Hoje & Esta Semana
    { date: shift(0), hours: 3.5, tag: 'CAD 3D', organization: 'Equipe Aeronave RC', product: 'Aeronave RC', notes: 'Revisão estrutural das nervuras e longarina principal' },
    { date: shift(0), hours: 2.0, tag: 'Desenvolvimento', organization: 'Empresa MN', product: 'MN Organiza', notes: 'Automação de indicadores e painéis executivos' },
    { date: shift(-1), hours: 4.0, tag: 'Engenharia', organization: 'Equipe Carro', product: 'Carro', notes: 'Cinemática da suspensão double wishbone e FEA' },
    { date: shift(-1), hours: 2.5, tag: 'Estudos', organization: 'MN Acadêmico', product: 'ENEM / Concursos', notes: 'Bloco de Mecânica Clássica e revisão FSRS' },
    { date: shift(-2), hours: 3.0, tag: 'Simulação', organization: 'Equipe Foguete', product: 'Foguete', notes: 'Curva de empuxo N2O/Etanol e estabilidade OpenRocket' },
    { date: shift(-2), hours: 2.5, tag: 'Animação 3D', organization: 'Estúdio Criativo MN', product: 'Animação 3D', notes: 'Lookdev PBR e bloqueio de câmeras cinematográficas' },
    { date: shift(-3), hours: 3.5, tag: 'Eletrônica', organization: 'Laboratório Satélite', product: 'Satélite', notes: 'Orçamento de potência EPS 1U/3U e telemetria UHF' },
    { date: shift(-4), hours: 3.0, tag: 'Engenharia', organization: 'Equipe Moto', product: 'Moto', notes: 'Geometria do chassi treliça e ergonomia de pilotagem' },
    { date: shift(-5), hours: 2.5, tag: 'Gestão', organization: 'Empresa MN', product: 'Consultoria 3D', notes: 'Proposta comercial, precificação e reuniões com clientes' },
    // Semanas anteriores do mesmo mês
    { date: shift(-8), hours: 4.5, tag: 'CAD 3D', organization: 'Equipe Carro', product: 'Carro', notes: 'Modelagem do chassi tubular e pontos de fixação' },
    { date: shift(-10), hours: 3.5, tag: 'Simulação', organization: 'Equipe Aeronave RC', product: 'Aeronave RC', notes: 'Análise XFLR5 de perfil aerodinâmico e estabilidade' },
    { date: shift(-12), hours: 3.0, tag: 'Animação 3D', organization: 'Estúdio Criativo MN', product: 'ArchViz 4K', notes: 'Iluminação HDRI e renderização de interiores 4K' },
    { date: shift(-15), hours: 4.0, tag: 'Engenharia', organization: 'Equipe Foguete', product: 'Foguete', notes: 'Dimensionamento de injetor e tanque pressurizado' },
    { date: shift(-19), hours: 3.5, tag: 'Desenvolvimento', organization: 'Empresa MN', product: 'MN Organiza', notes: 'Módulo financeiro e cronograma de engenharia' },
    { date: shift(-23), hours: 3.0, tag: 'Eletrônica', organization: 'Laboratório Satélite', product: 'Satélite', notes: 'Firmware OBC e integração de sensores IMU' },
    // Meses anteriores do mesmo ano
    { date: shift(-38), hours: 5.5, tag: 'Engenharia', organization: 'Equipe Aeronave RC', product: 'Aeronave RC', notes: 'Corte laser, entelagem e ensaio estático da asa' },
    { date: shift(-45), hours: 4.5, tag: 'CAD 3D', organization: 'Equipe Moto', product: 'Moto', notes: 'Modelagem do tanque, balança traseira e carenagem' },
    { date: shift(-62), hours: 5.0, tag: 'Animação 3D', organization: 'Estúdio Criativo MN', product: 'Animação 3D', notes: 'Rigging de personagens e animação de cenas-chave' },
    { date: shift(-78), hours: 6.0, tag: 'Simulação', organization: 'Equipe Foguete', product: 'Foguete', notes: 'Teste de paraquedas e recuperação dual-deploy' },
    { date: shift(-95), hours: 5.0, tag: 'Gestão', organization: 'Empresa MN', product: 'Consultoria 3D', notes: 'Planejamento trimestral e captação de projetos' },
    { date: shift(-120), hours: 6.5, tag: 'Estudos', organization: 'MN Acadêmico', product: 'ENEM / Concursos', notes: 'Maratona de simulados e caderno de erros' },
    { date: shift(-155), hours: 5.5, tag: 'Engenharia', organization: 'Equipe Carro', product: 'Carro', notes: 'Balanço aerodinâmico e difusor traseiro' },
    { date: shift(-190), hours: 4.5, tag: 'Eletrônica', organization: 'Laboratório Satélite', product: 'Satélite', notes: 'Revisão CDR e testes de vibração estrutural' },
    // Ano anterior (para gráfico anual multi-ano)
    { date: shift(-380), hours: 8.0, tag: 'Engenharia', organization: 'Equipe Aeronave RC', product: 'Aeronave RC', notes: 'Projeto conceitual e primeiros voos de protótipo' },
    { date: shift(-410), hours: 7.5, tag: 'CAD 3D', organization: 'Equipe Carro', product: 'Carro', notes: 'Conceito inicial de chassi e ergonomia' },
    { date: shift(-445), hours: 6.5, tag: 'Animação 3D', organization: 'Estúdio Criativo MN', product: 'ArchViz 4K', notes: 'Entrega de portfólio comercial de maquetes 3D' },
    { date: shift(-490), hours: 7.0, tag: 'Desenvolvimento', organization: 'Empresa MN', product: 'MN Organiza', notes: 'Arquitetura inicial da plataforma MN Organiza' },
    { date: shift(-540), hours: 6.0, tag: 'Simulação', organization: 'Equipe Foguete', product: 'Foguete', notes: 'Estudos preliminares de propulsão híbrida' },
  ];

  return rows.map((r, idx) => ({
    ...r,
    id: `mlog-seed-${idx + 1}`,
    isTemplateSeed: true,
  }));
}

export interface MicaelHoursBucket {
  key: string;
  label: string;
  hours: number;
}

export interface MicaelDimensionSlice {
  name: string;
  hours: number;
  pct: number;
}

export interface MicaelHoursAnalytics {
  totals: {
    todayHours: number;
    weekHours: number;
    monthHours: number;
    yearHours: number;
    allTimeHours: number;
    avgDailyHours: number;
    activeDays: number;
    entriesCount: number;
  };
  byDay: MicaelHoursBucket[];
  byWeek: MicaelHoursBucket[];
  byMonth: MicaelHoursBucket[];
  byYear: MicaelHoursBucket[];
  byTag: MicaelDimensionSlice[];
  byOrganization: MicaelDimensionSlice[];
  byProduct: MicaelDimensionSlice[];
  availableTags: string[];
  availableOrganizations: string[];
  availableProducts: string[];
}

export function aggregateMicaelWorkedHours(params: {
  timeLogs: MicaelTimeLog[];
  tasks: TaskItem[];
  subtasks: SubtaskItem[];
  includeSchedule?: boolean;
  referenceDate?: string;
  filterTag?: string;
  filterOrg?: string;
  filterProduct?: string;
}): MicaelHoursAnalytics {
  const refDate = params.referenceDate || getTodayIsoLocal();
  const refWeekKey = getIsoWeekKey(refDate).key;
  const refMonthKey = refDate.slice(0, 7);
  const refYearKey = refDate.slice(0, 4);

  interface NormalizedEntry {
    date: string;
    hours: number;
    tag: string;
    organization: string;
    product: string;
  }

  const allEntries: NormalizedEntry[] = [];

  for (const log of params.timeLogs || []) {
    if (!log || !log.date || !(Number(log.hours) > 0)) continue;
    allEntries.push({
      date: log.date.slice(0, 10),
      hours: Math.round(Number(log.hours) * 100) / 100,
      tag: (log.tag || 'Geral').trim() || 'Geral',
      organization: (log.organization || 'Pessoal / MN').trim() || 'Pessoal / MN',
      product: (log.product || 'Geral').trim() || 'Geral',
    });
  }

  if (params.includeSchedule) {
    const taskById = new Map<string, TaskItem>();
    for (const t of params.tasks || []) {
      taskById.set(t.id, t);
      if (!isMicaelAssignee(t.assigneeName)) continue;
      const pct = t.status === 'Concluído' ? 1 : Math.max(0, Math.min(100, Number(t.progress) || 0)) / 100;
      if (pct <= 0) continue;
      const baseHours = calcTimeSpanHours(t.startTime, t.endTime, 2);
      const workedHours = Math.round(baseHours * pct * 100) / 100;
      if (workedHours <= 0) continue;
      const dateStr = (t.startDate || t.endDate || refDate).slice(0, 10);
      const tag = (t.tags && t.tags.length > 0 && t.tags[0]) ? t.tags[0] : (t.pillar || 'Cronograma');
      const org = (t.organizationName || '').trim() || `Pilar ${t.pillar || 'Geral'}`;
      const product = (t.subtopic || '').trim() || t.pillar || 'Geral';
      allEntries.push({ date: dateStr, hours: workedHours, tag, organization: org, product });
    }

    for (const s of params.subtasks || []) {
      if (!s.isCompleted || !isMicaelAssignee(s.assigneeName)) continue;
      const parent = taskById.get(s.taskId);
      const hours = calcTimeSpanHours(s.startTime || parent?.startTime, s.endTime || parent?.endTime, 1.5);
      const dateStr = (s.endDate || s.dueDate || s.startDate || parent?.startDate || refDate).slice(0, 10);
      const tag = (parent?.tags && parent.tags[0]) ? parent.tags[0] : (parent?.pillar || 'Subtarefa');
      const org = (parent?.organizationName || '').trim() || `Pilar ${parent?.pillar || 'Geral'}`;
      const product = (parent?.subtopic || '').trim() || parent?.pillar || 'Geral';
      allEntries.push({ date: dateStr, hours, tag, organization: org, product });
    }
  }

  const availableTags = Array.from(new Set(allEntries.map((e) => e.tag))).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const availableOrganizations = Array.from(new Set(allEntries.map((e) => e.organization))).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const availableProducts = Array.from(new Set(allEntries.map((e) => e.product))).sort((a, b) => a.localeCompare(b, 'pt-BR'));

  const filtered = allEntries.filter((e) => {
    if (params.filterTag && params.filterTag !== 'ALL' && e.tag !== params.filterTag) return false;
    if (params.filterOrg && params.filterOrg !== 'ALL' && e.organization !== params.filterOrg) return false;
    if (params.filterProduct && params.filterProduct !== 'ALL' && e.product !== params.filterProduct) return false;
    return true;
  });

  const round2 = (v: number) => Math.round(v * 100) / 100;

  let todayHours = 0;
  let weekHours = 0;
  let monthHours = 0;
  let yearHours = 0;
  let allTimeHours = 0;

  const dayMap = new Map<string, number>();
  const weekMap = new Map<string, { label: string; hours: number }>();
  const monthMap = new Map<string, number>();
  const yearMap = new Map<string, number>();
  const tagMap = new Map<string, number>();
  const orgMap = new Map<string, number>();
  const productMap = new Map<string, number>();

  for (const e of filtered) {
    allTimeHours += e.hours;
    const wk = getIsoWeekKey(e.date);
    const ym = e.date.slice(0, 7);
    const yr = e.date.slice(0, 4);

    if (e.date === refDate) todayHours += e.hours;
    if (wk.key === refWeekKey) weekHours += e.hours;
    if (ym === refMonthKey) monthHours += e.hours;
    if (yr === refYearKey) yearHours += e.hours;

    dayMap.set(e.date, (dayMap.get(e.date) || 0) + e.hours);
    const curW = weekMap.get(wk.key);
    weekMap.set(wk.key, { label: wk.label, hours: (curW?.hours || 0) + e.hours });
    monthMap.set(ym, (monthMap.get(ym) || 0) + e.hours);
    yearMap.set(yr, (yearMap.get(yr) || 0) + e.hours);

    tagMap.set(e.tag, (tagMap.get(e.tag) || 0) + e.hours);
    orgMap.set(e.organization, (orgMap.get(e.organization) || 0) + e.hours);
    productMap.set(e.product, (productMap.get(e.product) || 0) + e.hours);
  }

  const byDay: MicaelHoursBucket[] = Array.from(dayMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-14)
    .map(([key, hours]) => ({ key, label: formatDayLabel(key), hours: round2(hours) }));

  const byWeek: MicaelHoursBucket[] = Array.from(weekMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-12)
    .map(([key, v]) => ({ key, label: v.label, hours: round2(v.hours) }));

  const byMonth: MicaelHoursBucket[] = Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-12)
    .map(([key, hours]) => ({ key, label: formatMonthLabel(key), hours: round2(hours) }));

  const byYear: MicaelHoursBucket[] = Array.from(yearMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, hours]) => ({ key, label: key, hours: round2(hours) }));

  const toSlices = (map: Map<string, number>): MicaelDimensionSlice[] =>
    Array.from(map.entries())
      .map(([name, hours]) => ({
        name,
        hours: round2(hours),
        pct: allTimeHours > 0 ? Math.round((hours / allTimeHours) * 1000) / 10 : 0,
      }))
      .sort((a, b) => b.hours - a.hours);

  const activeDays = dayMap.size;
  return {
    totals: {
      todayHours: round2(todayHours),
      weekHours: round2(weekHours),
      monthHours: round2(monthHours),
      yearHours: round2(yearHours),
      allTimeHours: round2(allTimeHours),
      avgDailyHours: activeDays > 0 ? round2(allTimeHours / activeDays) : 0,
      activeDays,
      entriesCount: filtered.length,
    },
    byDay,
    byWeek,
    byMonth,
    byYear,
    byTag: toSlices(tagMap),
    byOrganization: toSlices(orgMap),
    byProduct: toSlices(productMap),
    availableTags,
    availableOrganizations,
    availableProducts,
  };
}

export function isUnauthorizedDomainError(err: unknown): boolean {
  const code =
    typeof err === 'object' && err !== null && 'code' in err && typeof (err as { code?: unknown }).code === 'string'
      ? (err as { code: string }).code
      : '';
  const rawMsg = err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  return code === 'auth/unauthorized-domain' || rawMsg.includes('auth/unauthorized-domain');
}

export function buildFirebaseAuthorizedDomainsUrl(projectId: string): string {
  const clean = String(projectId || '').trim();
  if (!clean) return 'https://console.firebase.google.com/';
  return `https://console.firebase.google.com/project/${encodeURIComponent(clean)}/authentication/settings`;
}

export function formatFirebaseAuthError(err: unknown, hostname?: string): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err && typeof (err as { code?: unknown }).code === 'string'
      ? (err as { code: string }).code
      : '';
  const rawMsg = err instanceof Error ? err.message : typeof err === 'string' ? err : '';

  if (code === 'auth/popup-closed-by-user' || rawMsg.includes('auth/popup-closed-by-user')) {
    return 'A janela de login do Google foi fechada antes de concluir. Clique novamente para tentar.';
  }
  if (code === 'auth/cancelled-popup-request' || rawMsg.includes('auth/cancelled-popup-request')) {
    return 'Já existe uma janela de login do Google aberta. Finalize o login nela ou tente novamente.';
  }
  if (code === 'auth/popup-blocked' || rawMsg.includes('auth/popup-blocked')) {
    return 'O navegador bloqueou o pop-up de login do Google. Permita pop-ups para este site (ou abra o aplicativo em uma nova aba) e clique novamente.';
  }
  if (code === 'auth/unauthorized-domain' || rawMsg.includes('auth/unauthorized-domain')) {
    const hostLabel = hostname ? ` (${hostname})` : '';
    return `Este domínio${hostLabel} não está autorizado no Firebase Auth. Use o login por E-mail e Senha abaixo agora mesmo ou adicione este domínio nas configurações do Firebase.`;
  }
  if (code === 'auth/network-request-failed' || rawMsg.includes('auth/network-request-failed')) {
    return 'Falha de conexão ao contatar o Google. Verifique sua internet e tente novamente.';
  }
  if (code === 'auth/operation-not-allowed' || rawMsg.includes('auth/operation-not-allowed')) {
    return 'O provedor Google não está habilitado neste projeto Firebase.';
  }
  return rawMsg || 'Falha ao autenticar com o Google. Tente novamente.';
}

export function buildMicaelHoursReportFilename(ext: 'csv' | 'pdf', referenceDate = getTodayIsoLocal()): string {
  const safeDate = (referenceDate || getTodayIsoLocal()).replace(/[^0-9-]/g, '').slice(0, 10) || 'relatorio';
  return `relatorio-horas-micael-${safeDate}.${ext}`;
}

export function buildMicaelHoursReportCsv(params: {
  analytics: MicaelHoursAnalytics;
  logs: MicaelTimeLog[];
  workspaceName: string;
  filtersLabel: string;
  includeSchedule: boolean;
  generatedAt?: string;
}): string {
  const esc = (val: string | number | undefined | null): string => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const row = (cols: Array<string | number | undefined | null>) => cols.map(esc).join(',');
  const fmtH = (h: number) => Number(h || 0).toFixed(2);
  const { analytics, logs, workspaceName, filtersLabel, includeSchedule } = params;
  const generatedAt = params.generatedAt || new Date().toISOString().slice(0, 19).replace('T', ' ');

  const lines: string[] = [
    row(['RELATÓRIO CONSOLIDADO DE HORAS TRABALHADAS E MÉTRICAS — MICAEL']),
    row(['Workspace', workspaceName]),
    row(['Gerado em', generatedAt]),
    row(['Filtros aplicados', filtersLabel]),
    row(['Inclui tarefas do Cronograma', includeSchedule ? 'Sim' : 'Não']),
    '',
    row(['RESUMO EXECUTIVO (MÉTRICAS)']),
    row(['Indicador', 'Valor']),
    row(['Hoje (Dia)', `${fmtH(analytics.totals.todayHours)} h`]),
    row(['Esta Semana', `${fmtH(analytics.totals.weekHours)} h`]),
    row(['Este Mês', `${fmtH(analytics.totals.monthHours)} h`]),
    row(['Este Ano', `${fmtH(analytics.totals.yearHours)} h`]),
    row(['Total Geral', `${fmtH(analytics.totals.allTimeHours)} h`]),
    row(['Média por Dia Ativo', `${fmtH(analytics.totals.avgDailyHours)} h`]),
    row(['Dias Ativos', analytics.totals.activeDays]),
    row(['Total de Registros Contabilizados', analytics.totals.entriesCount]),
    '',
    row(['HORAS POR ETIQUETA']),
    row(['Etiqueta', 'Horas', 'Participação (%)']),
    ...analytics.byTag.map((item) => row([item.name, fmtH(item.hours), `${item.pct.toFixed(1)}%`])),
    '',
    row(['HORAS POR ORGANIZAÇÃO']),
    row(['Organização', 'Horas', 'Participação (%)']),
    ...analytics.byOrganization.map((item) => row([item.name, fmtH(item.hours), `${item.pct.toFixed(1)}%`])),
    '',
    row(['HORAS POR PRODUTO']),
    row(['Produto', 'Horas', 'Participação (%)']),
    ...analytics.byProduct.map((item) => row([item.name, fmtH(item.hours), `${item.pct.toFixed(1)}%`])),
    '',
    row(['EVOLUÇÃO POR DIA (ÚLTIMOS DIAS ATIVOS)']),
    row(['Data', 'Rótulo', 'Horas']),
    ...analytics.byDay.map((b) => row([b.key, b.label, fmtH(b.hours)])),
    '',
    row(['EVOLUÇÃO POR SEMANA']),
    row(['Semana ISO', 'Rótulo', 'Horas']),
    ...analytics.byWeek.map((b) => row([b.key, b.label, fmtH(b.hours)])),
    '',
    row(['EVOLUÇÃO POR MÊS']),
    row(['Ano-Mês', 'Rótulo', 'Horas']),
    ...analytics.byMonth.map((b) => row([b.key, b.label, fmtH(b.hours)])),
    '',
    row(['EVOLUÇÃO POR ANO']),
    row(['Ano', 'Horas']),
    ...analytics.byYear.map((b) => row([b.key, fmtH(b.hours)])),
    '',
    row(['DIÁRIO DETALHADO DE HORAS REGISTRADAS']),
    row(['Data', 'Horas', 'Etiqueta', 'Organização', 'Produto', 'Atividade']),
    ...logs.map((l) => row([l.date, fmtH(l.hours), l.tag, l.organization, l.product, l.notes || ''])),
  ];

  return `\uFEFF${lines.join('\r\n')}`;
}

// ============================================================
// Automatic Trash Bin (Lixeira): Capture, Restore & Permanent Delete
// ============================================================

type CollectionTrashSpec = {
  key: Exclude<TrashEntityKey, 'customModuleItems'>;
  label: string;
  getTitle: (item: Record<string, unknown>) => string;
  getSubtitle?: (item: Record<string, unknown>) => string;
};

const TRASH_COLLECTION_SPECS: CollectionTrashSpec[] = [
  {
    key: 'customModules',
    label: 'Módulo Personalizado',
    getTitle: (i) => String(i.name || 'Módulo sem nome'),
    getSubtitle: (i) => String(i.description || ''),
  },
  {
    key: 'pillars',
    label: 'Pilar',
    getTitle: (i) => `${i.code ? `${i.code} · ` : ''}${String(i.name || 'Pilar')}`,
    getSubtitle: (i) => String(i.description || ''),
  },
  {
    key: 'tasks',
    label: 'Tarefa',
    getTitle: (i) => `${i.eapCode ? `${i.eapCode} · ` : ''}${String(i.title || 'Tarefa')}`,
    getSubtitle: (i) => [i.pillar, i.status, i.startDate].filter(Boolean).join(' · '),
  },
  {
    key: 'subtasks',
    label: 'Subtarefa',
    getTitle: (i) => String(i.title || 'Subtarefa'),
    getSubtitle: (i) => [i.assigneeName, i.startDate || i.dueDate].filter(Boolean).join(' · '),
  },
  {
    key: 'chapters',
    label: 'Capítulo',
    getTitle: (i) => `${i.code ? `${i.code} · ` : ''}${String(i.title || 'Capítulo')}`,
    getSubtitle: (i) => String(i.pillar || ''),
  },
  {
    key: 'transactions',
    label: 'Lançamento Financeiro',
    getTitle: (i) => String(i.description || 'Lançamento'),
    getSubtitle: (i) => [i.costCenter, i.category, i.actualAmount !== undefined ? `R$ ${i.actualAmount}` : ''].filter(Boolean).join(' · '),
  },
  {
    key: 'bomItems',
    label: 'Item BOM',
    getTitle: (i) => String(i.itemName || 'Item BOM'),
    getSubtitle: (i) => [i.subsystem, i.status].filter(Boolean).join(' · '),
  },
  {
    key: 'cmvRecipes',
    label: 'Receita CMV',
    getTitle: (i) => String(i.name || 'Receita'),
    getSubtitle: (i) => String(i.category || ''),
  },
  {
    key: 'vehicles',
    label: 'Veículo',
    getTitle: (i) => String(i.name || 'Veículo'),
    getSubtitle: (i) => String(i.subtitle || ''),
  },
  {
    key: 'productsServices',
    label: 'Produto / Serviço',
    getTitle: (i) => `${i.sku ? `${i.sku} · ` : ''}${String(i.name || 'Produto')}`,
    getSubtitle: (i) => [i.businessUnit, i.status].filter(Boolean).join(' · '),
  },
  {
    key: 'salesOrders',
    label: 'Pedido de Venda',
    getTitle: (i) => `Venda: ${String(i.clientName || 'Cliente')}`,
    getSubtitle: (i) => [i.saleDate, i.totalAmount !== undefined ? `R$ ${i.totalAmount}` : ''].filter(Boolean).join(' · '),
  },
  {
    key: 'organizations',
    label: 'Organização',
    getTitle: (i) => String(i.name || 'Organização'),
    getSubtitle: (i) => [i.orgType, i.micaelArea].filter(Boolean).join(' · '),
  },
  {
    key: 'teamMembers',
    label: 'Integrante',
    getTitle: (i) => String(i.name || 'Integrante'),
    getSubtitle: (i) => [i.roleTitle, i.area].filter(Boolean).join(' · '),
  },
  {
    key: 'micaelTimeLogs',
    label: 'Registro de Horas',
    getTitle: (i) => `${String(i.date || '')} · ${String(i.hours ?? 0)}h (${String(i.product || 'Atividade')})`,
    getSubtitle: (i) => [i.tag, i.organization, i.notes].filter(Boolean).join(' · '),
  },
  {
    key: 'flashcardDecks',
    label: 'Baralho FSRS',
    getTitle: (i) => String(i.name || 'Baralho'),
    getSubtitle: (i) => String(i.description || i.category || ''),
  },
  {
    key: 'flashcards',
    label: 'Flashcard',
    getTitle: (i) => String(i.frontText || 'Flashcard').slice(0, 90),
    getSubtitle: (i) => [i.deckName, i.cardType].filter(Boolean).join(' · '),
  },
  {
    key: 'studyNotes',
    label: 'Resumo de Estudo',
    getTitle: (i) => String(i.title || 'Resumo'),
    getSubtitle: (i) => String(i.tagPath || ''),
  },
  {
    key: 'syllabusItems',
    label: 'Tópico do Edital',
    getTitle: (i) => `${String(i.subject || '')}${i.topic ? ` · ${i.topic}` : ''}`.trim() || 'Tópico',
    getSubtitle: (i) => [i.subtopic, i.status].filter(Boolean).join(' · '),
  },
  {
    key: 'concursosInscritos',
    label: 'Concurso',
    getTitle: (i) => `${String(i.orgao || 'Concurso')} · ${String(i.cargo || '')}`.trim(),
    getSubtitle: (i) => [i.banca, i.dataProva].filter(Boolean).join(' · '),
  },
  {
    key: 'examAttempts',
    label: 'Simulado / Prova',
    getTitle: (i) => String(i.title || 'Simulado'),
    getSubtitle: (i) => [i.track, i.date].filter(Boolean).join(' · '),
  },
  {
    key: 'mistakeLogs',
    label: 'Caderno de Erros',
    getTitle: (i) => `${String(i.subject || 'Erro')}: ${String(i.topic || i.questionText || '').slice(0, 70)}`,
    getSubtitle: (i) => [i.origin, i.rootCause].filter(Boolean).join(' · '),
  },
  {
    key: 'uniCourses',
    label: 'Disciplina Univ.',
    getTitle: (i) => String(i.name || 'Disciplina'),
    getSubtitle: (i) => [i.periodLabel, i.semester].filter(Boolean).join(' · '),
  },
  {
    key: 'externalCourses',
    label: 'Curso Externo',
    getTitle: (i) => String(i.name || 'Curso'),
    getSubtitle: (i) => [i.platform, i.status].filter(Boolean).join(' · '),
  },
  {
    key: 'studyCategories',
    label: 'Categoria de Estudo',
    getTitle: (i) => String(i.name || 'Categoria'),
    getSubtitle: (i) => String(i.description || ''),
  },
  {
    key: 'studySessionLogs',
    label: 'Sessão de Estudo',
    getTitle: (i) => `${String(i.date || '')} · ${String(i.subject || 'Estudo')} (${String(i.durationMin ?? 0)} min)`,
    getSubtitle: (i) => [i.track, i.notes].filter(Boolean).join(' · '),
  },
  {
    key: 'contentPieces',
    label: 'Conteúdo Social',
    getTitle: (i) => String(i.title || 'Conteúdo'),
    getSubtitle: (i) => [i.channel, i.stage, i.publishDate].filter(Boolean).join(' · '),
  },
  {
    key: 'portfolioItems',
    label: 'Item de Portfólio',
    getTitle: (i) => String(i.title || 'Projeto'),
    getSubtitle: (i) => String(i.category || ''),
  },
  {
    key: 'crmDeals',
    label: 'Negócio CRM',
    getTitle: (i) => `${String(i.clientName || '')}${i.title ? ` · ${i.title}` : ''}`.trim() || 'Deal',
    getSubtitle: (i) => [i.businessUnit, i.stage].filter(Boolean).join(' · '),
  },
  {
    key: 'personalOkrs',
    label: 'OKR Pessoal',
    getTitle: (i) => String(i.objective || 'OKR'),
    getSubtitle: (i) => String(i.quarter || ''),
  },
  {
    key: 'mealPlan',
    label: 'Refeição',
    getTitle: (i) => String(i.foodName || 'Refeição'),
    getSubtitle: (i) => [i.day, i.mealSlot].filter(Boolean).join(' · '),
  },
  {
    key: 'workouts',
    label: 'Treino',
    getTitle: (i) => String(i.exercise || 'Treino'),
    getSubtitle: (i) => [i.date, i.modality].filter(Boolean).join(' · '),
  },
  {
    key: 'houseRooms',
    label: 'Cômodo Casa 3D',
    getTitle: (i) => String(i.name || 'Cômodo'),
    getSubtitle: (i) => String(i.notes || ''),
  },
  {
    key: 'mindMaps',
    label: 'Mapa Mental',
    getTitle: (i) => String(i.title || 'Mapa Mental'),
    getSubtitle: (i) => String(i.mode || ''),
  },
  {
    key: 'alarms',
    label: 'Alarme',
    getTitle: (i) => `${String(i.timeHhmm || '')} · ${String(i.label || 'Alarme')}`,
    getSubtitle: (i) => String(i.soundId || ''),
  },
];

function cloneRecord<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

export function captureDeletedItemsIntoTrash(
  prev: WorkspaceData,
  next: WorkspaceData,
  deletedAt = new Date().toISOString(),
): WorkspaceData {
  const newlyTrashed: TrashItem[] = [];
  let seq = 0;

  for (const spec of TRASH_COLLECTION_SPECS) {
    const prevList = prev[spec.key];
    const nextList = next[spec.key];
    if (!Array.isArray(prevList) || prevList.length === 0) continue;

    const nextIds = new Set(
      (Array.isArray(nextList) ? nextList : [])
        .map((item) => String((item as unknown as Record<string, unknown>)?.id || ''))
        .filter(Boolean),
    );

    for (const raw of prevList) {
      const rec = raw as unknown as Record<string, unknown>;
      const id = String(rec?.id || '');
      if (!id || nextIds.has(id)) continue;
      seq += 1;
      newlyTrashed.push({
        id: `trash-${Date.now()}-${seq}-${Math.random().toString(36).slice(2, 6)}`,
        entityKey: spec.key,
        entityLabel: spec.label,
        itemId: id,
        title: spec.getTitle(rec),
        subtitle: spec.getSubtitle ? spec.getSubtitle(rec) : undefined,
        deletedAt,
        payload: cloneRecord(rec),
      });
    }
  }

  // Also capture items deleted inside surviving custom modules
  const prevMods = prev.customModules || [];
  const nextModsById = new Map((next.customModules || []).map((m) => [m.id, m]));
  for (const pMod of prevMods) {
    const nMod = nextModsById.get(pMod.id);
    if (!nMod) continue; // Whole module deletion already captured above
    const nItemIds = new Set((nMod.items || []).map((it) => it.id));
    for (const it of pMod.items || []) {
      if (!nItemIds.has(it.id)) {
        seq += 1;
        newlyTrashed.push({
          id: `trash-${Date.now()}-${seq}-${Math.random().toString(36).slice(2, 6)}`,
          entityKey: 'customModuleItems',
          entityLabel: `Item de "${pMod.name}"`,
          itemId: it.id,
          parentId: pMod.id,
          title: it.title || 'Registro sem título',
          subtitle: [it.tag, it.content?.slice(0, 60)].filter(Boolean).join(' · '),
          deletedAt,
          payload: cloneRecord(it as unknown as Record<string, unknown>),
        });
      }
    }
  }

  if (newlyTrashed.length === 0) return next;

  const existing = next.trashItems || [];
  const seenKeys = new Set(newlyTrashed.map((t) => `${t.entityKey}:${t.itemId}`));
  const mergedTrash = [
    ...newlyTrashed,
    ...existing.filter((t) => !seenKeys.has(`${t.entityKey}:${t.itemId}`)),
  ].slice(0, 500);

  return {
    ...next,
    trashItems: mergedTrash,
  };
}

export function restoreTrashItemFromWorkspace(
  ws: WorkspaceData,
  trashId: string,
): { workspace: WorkspaceData; restoredTitle: string | null } {
  const trash = ws.trashItems || [];
  const target = trash.find((t) => t.id === trashId);
  if (!target) return { workspace: ws, restoredTitle: null };

  const remainingTrash = trash.filter((t) => t.id !== trashId);
  let updated: WorkspaceData = { ...ws, trashItems: remainingTrash };

  if (target.entityKey === 'customModuleItems') {
    const note = cloneRecord(target.payload) as unknown as CustomModuleNote;
    const mods = updated.customModules || [];
    const targetMod = mods.find((m) => m.id === target.parentId) || mods[0];
    if (targetMod) {
      updated = {
        ...updated,
        customModules: mods.map((m) =>
          m.id === targetMod.id
            ? {
                ...m,
                items: m.items.some((x) => x.id === note.id) ? m.items : [note, ...m.items],
              }
            : m,
        ),
      };
    }
    return { workspace: updated, restoredTitle: target.title };
  }

  const key = target.entityKey;
  const currentList = (Array.isArray(updated[key]) ? updated[key] : []) as unknown as Array<Record<string, unknown>>;
  const alreadyExists = currentList.some((item) => String(item?.id || '') === target.itemId);
  const nextList = alreadyExists ? currentList : [cloneRecord(target.payload), ...currentList];

  updated = {
    ...updated,
    [key]: nextList,
  } as WorkspaceData;

  if (key === 'customModules') {
    const nextCustomMods = (updated.customModules || []) as CustomModuleDefinition[];
    updated = {
      ...updated,
      moduleOrder: normalizeModuleOrder(updated.moduleOrder, nextCustomMods),
    };
  }

  return { workspace: updated, restoredTitle: target.title };
}

export function restoreAllTrashItems(ws: WorkspaceData): { workspace: WorkspaceData; count: number } {
  const trash = ws.trashItems || [];
  if (trash.length === 0) return { workspace: ws, count: 0 };

  // Restore customModules first so customModuleItems can re-attach cleanly
  const ordered = [
    ...trash.filter((t) => t.entityKey === 'customModules'),
    ...trash.filter((t) => t.entityKey !== 'customModules'),
  ];

  let current = ws;
  let restored = 0;
  for (const item of ordered) {
    const res = restoreTrashItemFromWorkspace(current, item.id);
    current = res.workspace;
    if (res.restoredTitle !== null) restored += 1;
  }

  return { workspace: { ...current, trashItems: [] }, count: restored };
}

export function permanentlyDeleteTrashItem(ws: WorkspaceData, trashId: string): WorkspaceData {
  return {
    ...ws,
    trashItems: (ws.trashItems || []).filter((t) => t.id !== trashId),
  };
}

export function emptyWorkspaceTrash(ws: WorkspaceData): WorkspaceData {
  return {
    ...ws,
    trashItems: [],
  };
}

// ============================================================
// Study Space & Evolution Metrics (Pure Deterministic Computation)
// ============================================================
export interface StudyEvolutionStats {
  todayMin: number;
  todayHours: number;
  weekHours: number;
  weekGoalHours: number;
  weekHoursPct: number;
  weekQuestions: number;
  weekGoalQuestions: number;
  totalHours: number;
  totalQuestions: number;
  totalCorrect: number;
  accuracyPct: number;
  streakDays: number;
  dueCards: number;
  masteredCards: number;
  enemCompletionPct: number;
  dailySeries: Array<{
    date: string;
    label: string;
    hours: number;
    questions: number;
    accuracyPct: number;
  }>;
  bySubject: Array<{
    subject: string;
    hours: number;
    questions: number;
    accuracyPct: number;
  }>;
}

export function computeStudyEvolutionStats(params: {
  sessions: StudySessionLog[];
  syllabusItems: StudySyllabusItem[];
  flashcards: Flashcard[];
  enemProgress?: EnemMedicinaProgress;
  totalEnemLessons?: number;
  prepConfig?: StudyPrepConfig;
  referenceDate?: string;
}): StudyEvolutionStats {
  const {
    sessions = [],
    syllabusItems = [],
    flashcards = [],
    enemProgress,
    totalEnemLessons = 12,
    prepConfig,
    referenceDate = new Date().toISOString().slice(0, 10),
  } = params;

  const refDate = new Date(`${referenceDate}T12:00:00Z`);
  const weekCutoff = new Date(refDate);
  weekCutoff.setUTCDate(weekCutoff.getUTCDate() - 6);
  const weekCutoffIso = weekCutoff.toISOString().slice(0, 10);

  let todayMin = 0;
  let weekMin = 0;
  let weekQuestions = 0;
  let totalMin = 0;
  let totalQuestions = 0;
  let totalCorrect = 0;

  const dayMap = new Map<string, { min: number; q: number; c: number }>();
  const subjMap = new Map<string, { min: number; q: number; c: number }>();
  const activeDates = new Set<string>();

  for (const s of sessions) {
    const mins = Math.max(0, Number(s.durationMin) || 0);
    const q = Math.max(0, Number(s.questionsTotal) || 0);
    const c = Math.max(0, Math.min(q, Number(s.questionsCorrect) || 0));
    totalMin += mins;
    totalQuestions += q;
    totalCorrect += c;
    if (s.date) activeDates.add(s.date);
    if (s.date === referenceDate) todayMin += mins;
    if (s.date >= weekCutoffIso && s.date <= referenceDate) {
      weekMin += mins;
      weekQuestions += q;
    }

    const dCur = dayMap.get(s.date) || { min: 0, q: 0, c: 0 };
    dCur.min += mins;
    dCur.q += q;
    dCur.c += c;
    dayMap.set(s.date, dCur);

    const subjKey = (s.subject || 'Geral').trim() || 'Geral';
    const sCur = subjMap.get(subjKey) || { min: 0, q: 0, c: 0 };
    sCur.min += mins;
    sCur.q += q;
    sCur.c += c;
    subjMap.set(subjKey, sCur);
  }

  // Build 14-day rolling series ending at referenceDate
  const dailySeries: StudyEvolutionStats['dailySeries'] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(refDate);
    d.setUTCDate(d.getUTCDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const entry = dayMap.get(iso) || { min: 0, q: 0, c: 0 };
    dailySeries.push({
      date: iso,
      label: `${iso.slice(8, 10)}/${iso.slice(5, 7)}`,
      hours: Number((entry.min / 60).toFixed(1)),
      questions: entry.q,
      accuracyPct: entry.q > 0 ? Math.round((entry.c / entry.q) * 100) : 0,
    });
  }

  // Compute consecutive study streak up to referenceDate (or yesterday)
  let streakDays = 0;
  const cursor = new Date(refDate);
  if (!activeDates.has(referenceDate)) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  while (activeDates.has(cursor.toISOString().slice(0, 10))) {
    streakDays += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  // Merge syllabus accuracy into bySubject when sessions have no questions for a subject
  for (const syl of syllabusItems) {
    const key = syl.subject.split('—')[0].split('(')[0].trim();
    if (!subjMap.has(key) && syl.accuracyPct > 0) {
      subjMap.set(key, { min: 0, q: 10, c: Math.round(syl.accuracyPct / 10) });
    }
  }

  const bySubject = Array.from(subjMap.entries())
    .map(([subject, v]) => ({
      subject: subject.length > 18 ? `${subject.slice(0, 17)}…` : subject,
      hours: Number((v.min / 60).toFixed(1)),
      questions: v.q,
      accuracyPct: v.q > 0 ? Math.round((v.c / v.q) * 100) : 0,
    }))
    .sort((a, b) => b.hours - a.hours || b.accuracyPct - a.accuracyPct)
    .slice(0, 8);

  const weekGoalHours = Math.max(1, prepConfig?.weeklyHoursGoal ?? 28);
  const weekGoalQuestions = Math.max(1, prepConfig?.weeklyQuestionsGoal ?? 180);
  const weekHours = Number((weekMin / 60).toFixed(1));
  const weekHoursPct = Math.min(100, Math.round((weekHours / weekGoalHours) * 100));

  const watchedCount = enemProgress?.watchedLessonIds?.length ?? 0;
  const enemCompletionPct =
    totalEnemLessons > 0 ? Math.min(100, Math.round((watchedCount / totalEnemLessons) * 100)) : 0;

  const dueCards = flashcards.filter((c) => c.nextReviewAt <= referenceDate).length;
  const masteredCards = flashcards.filter((c) => c.reps >= 2 && c.fsrsStability >= 5).length;

  return {
    todayMin,
    todayHours: Number((todayMin / 60).toFixed(1)),
    weekHours,
    weekGoalHours,
    weekHoursPct,
    weekQuestions,
    weekGoalQuestions,
    totalHours: Number((totalMin / 60).toFixed(1)),
    totalQuestions,
    totalCorrect,
    accuracyPct: totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0,
    streakDays,
    dueCards,
    masteredCards,
    enemCompletionPct,
    dailySeries,
    bySubject,
  };
}
