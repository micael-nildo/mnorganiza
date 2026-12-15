import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Edit3,
  ListChecks,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { getPillarHex, type SubtaskItem, type TaskItem, type TaskStatus } from '../types/platform';
import {
  calcTaskMetrics,
  calcWeeklyFreeMargin,
  parseTimeToHours,
} from '../utils/scheduleMath';
import {
  calcSubtaskProgress,
  exportTasksToJson,
  filterSubtasks,
  getEffectiveTaskProgress,
  parseImportedTasks,
  type SubtaskStatusFilter,
} from '../utils/mnLogic';
import { EmptyModuleState } from '../components/EmptyModuleState';
import { FolderLinkButton } from '../components/FolderLinkButton';
import { TaskDetailDrawer } from '../components/TaskDetailDrawer';
import { KanbanBoard } from '../components/KanbanBoard';
import { InteractiveGantt } from '../components/InteractiveGantt';

type ScheduleView = 'kanban' | 'tabela' | 'subtarefas' | 'dia' | 'semana' | 'mes' | 'ano';

const STATUSES: TaskStatus[] = ['Backlog', 'Não iniciado', 'Em andamento', 'Em revisão', 'Concluído'];

const BLANK_TASK: Omit<TaskItem, 'id'> = {
  eapCode: '1.1.9',
  pillar: 'Planejamento',
  subtopic: 'Geral',
  title: '',
  description: '',
  startDate: '2026-12-15',
  endDate: '2026-12-22',
  startTime: '08:00',
  endTime: '09:30',
  status: 'Não iniciado',
  progress: 0,
  progressMode: 'auto',
  priority: 'Média',
  organizationName: '',
  folderUrl: '',
  extraLinks: [],
  kanbanColumnId: 'todo',
  kanbanOrder: 500,
  dependencies: [],
  assigneeName: 'Micael Nildo',
  deliverableCode: 'IMG-NEW',
  dependencyCode: '',
  tags: [],
  isTemplateSeed: false,
};

interface SubtaskDraftState {
  id: string;
  taskId: string;
  title: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  assigneeName: string;
  folderUrl: string;
  isCompleted: boolean;
}

export const ScheduleModule: React.FC = () => {
  const { activeWorkspace, updateWorkspace, importModuleTemplate, activePillarFilter } = usePlatform();
  const [view, setView] = useState<ScheduleView>('kanban');
  const [pillarFilter, setPillarFilter] = useState<string>(activePillarFilter || 'Todos');
  const [statusFilter, setStatusFilter] = useState<string>('Todos');
  const [search, setSearch] = useState('');
  const [groupByPillar, setGroupByPillar] = useState(false);
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});

  // Subtask filters & inline editor state
  const [subtaskStatusFilter, setSubtaskStatusFilter] = useState<SubtaskStatusFilter>('all');
  const [subtaskAssigneeFilter, setSubtaskAssigneeFilter] = useState<string>('Todos');
  const [subtaskTaskFilter, setSubtaskTaskFilter] = useState<string>('Todas');
  const [subtaskDateFrom, setSubtaskDateFrom] = useState<string>('');
  const [subtaskDateTo, setSubtaskDateTo] = useState<string>('');
  const [tableSubtaskPresence, setTableSubtaskPresence] = useState<'all' | 'with_subs' | 'pending_subs' | 'done_subs'>('all');

  const [editingSubtask, setEditingSubtask] = useState<SubtaskDraftState | null>(null);
  const [subtaskEditError, setSubtaskEditError] = useState('');

  // Quick-add subtask in Subtarefas view
  const [quickSubTaskId, setQuickSubTaskId] = useState<string>('');
  const [quickSubTitle, setQuickSubTitle] = useState('');
  const [quickSubStartDate, setQuickSubStartDate] = useState('2027-01-15');
  const [quickSubEndDate, setQuickSubEndDate] = useState('2027-01-20');
  const [quickSubStartTime, setQuickSubStartTime] = useState('08:00');
  const [quickSubEndTime, setQuickSubEndTime] = useState('10:00');
  const [quickSubAssignee, setQuickSubAssignee] = useState('Micael Nildo');

  // Date navigation states for Dia / Semana / Mês
  const [activeDay, setActiveDay] = useState('2026-12-15');
  const [activeWeekStart, setActiveWeekStart] = useState('2026-12-14');
  const [activeMonth, setActiveMonth] = useState('2027-01');

  // Task editor drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);

  // Import/Export modal state
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importRawText, setImportRawText] = useState('');
  const [importFilename, setImportFilename] = useState('tarefas.json');
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [importFeedback, setImportFeedback] = useState<string>('');

  const activePillars = useMemo(
    () => activeWorkspace.pillars.filter((p) => !p.isArchived).sort((a, b) => a.orderIndex - b.orderIndex),
    [activeWorkspace.pillars],
  );

  const teamNames = useMemo(() => {
    const names = ['Micael Nildo', ...activeWorkspace.teamMembers.map((m) => m.name)];
    return Array.from(new Set(names));
  }, [activeWorkspace.teamMembers]);

  const tasksById = useMemo(
    () => new Map(activeWorkspace.tasks.map((t) => [t.id, t])),
    [activeWorkspace.tasks],
  );

  const filteredTasks = useMemo(() => {
    return activeWorkspace.tasks.filter((t) => {
      if (pillarFilter !== 'Todos' && t.pillar !== pillarFilter) return false;
      if (statusFilter !== 'Todos' && t.status !== statusFilter) return false;

      const taskSubs = activeWorkspace.subtasks.filter((s) => s.taskId === t.id);
      if (view === 'tabela') {
        if (tableSubtaskPresence === 'with_subs' && taskSubs.length === 0) return false;
        if (tableSubtaskPresence === 'pending_subs' && !taskSubs.some((s) => !s.isCompleted)) return false;
        if (tableSubtaskPresence === 'done_subs' && !taskSubs.some((s) => s.isCompleted)) return false;
      }

      if (search.trim()) {
        const q = search.toLowerCase();
        const taskMatches =
          t.title.toLowerCase().includes(q) ||
          t.eapCode.toLowerCase().includes(q) ||
          t.subtopic.toLowerCase().includes(q) ||
          t.deliverableCode.toLowerCase().includes(q) ||
          t.assigneeName.toLowerCase().includes(q);
        const subtaskMatches = taskSubs.some(
          (s) => s.title.toLowerCase().includes(q) || s.assigneeName.toLowerCase().includes(q),
        );
        return taskMatches || subtaskMatches;
      }
      return true;
    });
  }, [activeWorkspace.tasks, activeWorkspace.subtasks, pillarFilter, statusFilter, search, view, tableSubtaskPresence]);

  const filteredAllSubtasks = useMemo(() => {
    const list = filterSubtasks(activeWorkspace.subtasks, tasksById, {
      search,
      status: subtaskStatusFilter,
      assignee: subtaskAssigneeFilter,
      pillar: pillarFilter,
      taskId: subtaskTaskFilter,
      dateFrom: subtaskDateFrom,
      dateTo: subtaskDateTo,
    });
    return [...list].sort((a, b) => {
      const da = a.startDate || a.dueDate || '';
      const db = b.startDate || b.dueDate || '';
      return da.localeCompare(db) || a.orderIndex - b.orderIndex;
    });
  }, [
    activeWorkspace.subtasks,
    tasksById,
    search,
    subtaskStatusFilter,
    subtaskAssigneeFilter,
    pillarFilter,
    subtaskTaskFilter,
    subtaskDateFrom,
    subtaskDateTo,
  ]);

  const hasSubtaskFilters = Boolean(
    search.trim() ||
      pillarFilter !== 'Todos' ||
      subtaskStatusFilter !== 'all' ||
      subtaskAssigneeFilter !== 'Todos' ||
      subtaskTaskFilter !== 'Todas' ||
      subtaskDateFrom ||
      subtaskDateTo,
  );

  const startEditSubtask = (sub: SubtaskItem) => {
    setEditingSubtask({
      id: sub.id,
      taskId: sub.taskId,
      title: sub.title,
      startDate: sub.startDate || '',
      endDate: sub.endDate || sub.dueDate || '',
      startTime: sub.startTime || '',
      endTime: sub.endTime || sub.dueTime || '',
      assigneeName: sub.assigneeName || 'Micael Nildo',
      folderUrl: sub.folderUrl || '',
      isCompleted: sub.isCompleted,
    });
    setSubtaskEditError('');
  };

  const saveEditSubtask = () => {
    if (!editingSubtask) return;
    const trimmed = editingSubtask.title.trim();
    if (!trimmed) {
      setSubtaskEditError('Informe o título da subtarefa.');
      return;
    }
    if (editingSubtask.startDate && editingSubtask.endDate && editingSubtask.endDate < editingSubtask.startDate) {
      setSubtaskEditError('A data fim deve ser igual ou posterior à data início.');
      return;
    }
    updateWorkspace(
      (ws) => ({
        ...ws,
        subtasks: ws.subtasks.map((s) =>
          s.id === editingSubtask.id
            ? {
                ...s,
                taskId: editingSubtask.taskId,
                title: trimmed,
                startDate: editingSubtask.startDate,
                endDate: editingSubtask.endDate,
                dueDate: editingSubtask.endDate,
                startTime: editingSubtask.startTime,
                endTime: editingSubtask.endTime,
                dueTime: editingSubtask.endTime,
                assigneeName: editingSubtask.assigneeName,
                folderUrl: editingSubtask.folderUrl.trim(),
                isCompleted: editingSubtask.isCompleted,
              }
            : s,
        ),
      }),
      `Subtarefa "${trimmed}" atualizada.`,
    );
    setEditingSubtask(null);
    setSubtaskEditError('');
  };

  const handleQuickAddSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    const targetTaskId = quickSubTaskId || activeWorkspace.tasks[0]?.id;
    if (!targetTaskId || !quickSubTitle.trim()) return;
    const siblingCount = activeWorkspace.subtasks.filter((s) => s.taskId === targetTaskId).length;
    const item: SubtaskItem = {
      id: `sub-${Date.now()}`,
      taskId: targetTaskId,
      title: quickSubTitle.trim(),
      isCompleted: false,
      assigneeName: quickSubAssignee,
      startDate: quickSubStartDate,
      endDate: quickSubEndDate,
      dueDate: quickSubEndDate,
      startTime: quickSubStartTime,
      endTime: quickSubEndTime,
      dueTime: quickSubEndTime,
      orderIndex: siblingCount,
    };
    updateWorkspace(
      (ws) => ({ ...ws, subtasks: [...ws.subtasks, item] }),
      `Subtarefa "${item.title}" adicionada.`,
    );
    setQuickSubTitle('');
  };

  const toggleExpandAllSubtasks = () => {
    const tasksWithSubs = filteredTasks.filter((t) => activeWorkspace.subtasks.some((s) => s.taskId === t.id));
    const allExpanded = tasksWithSubs.length > 0 && tasksWithSubs.every((t) => expandedRows[t.id]);
    const next: Record<string, boolean> = { ...expandedRows };
    for (const t of tasksWithSubs) {
      next[t.id] = !allExpanded;
    }
    setExpandedRows(next);
  };

  const totals = useMemo(() => {
    let totalDays = 0;
    let totalHours = 0;
    let executedHours = 0;
    for (const t of filteredTasks) {
      const eff = getEffectiveTaskProgress(t, activeWorkspace.subtasks);
      const m = calcTaskMetrics({ ...t, progress: eff });
      totalDays += m.durationDays;
      totalHours += m.totalHours;
      executedHours += m.executedHours;
    }
    return {
      count: filteredTasks.length,
      totalDays,
      totalHours: Math.round(totalHours),
      executedHours: Math.round(executedHours),
    };
  }, [filteredTasks, activeWorkspace.subtasks]);

  const openNewTask = (preset?: Partial<TaskItem>) => {
    setEditingTask({
      id: '',
      ...BLANK_TASK,
      pillar: activePillars[0]?.name || 'Planejamento',
      ...preset,
    });
    setDrawerOpen(true);
  };

  const openEditTask = (task: TaskItem) => {
    setEditingTask({ ...task });
    setDrawerOpen(true);
  };

  const handleInlinePatch = (id: string, patch: Partial<TaskItem>) => {
    updateWorkspace((ws) => ({
      ...ws,
      tasks: ws.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  };

  const handleDuplicateTask = (task: TaskItem) => {
    const clone: TaskItem = {
      ...task,
      id: `task-${Date.now()}`,
      title: `${task.title} (Cópia)`,
      isTemplateSeed: false,
    };
    updateWorkspace((ws) => ({ ...ws, tasks: [clone, ...ws.tasks] }), `Tarefa "${task.title}" duplicada.`);
  };

  const handleDeleteTask = (task: TaskItem) => {
    updateWorkspace(
      (ws) => ({
        ...ws,
        tasks: ws.tasks.filter((t) => t.id !== task.id),
        subtasks: ws.subtasks.filter((s) => s.taskId !== task.id),
      }),
      `Tarefa "${task.title}" excluída.`,
    );
  };

  const handleExportCsv = () => {
    const header = [
      'EAP',
      'Pilar',
      'Subtópico',
      'Título',
      'Início',
      'Fim',
      'Hora Início',
      'Hora Fim',
      'Dias',
      'Horas/Dia',
      'Total Horas',
      'Status',
      'Progresso %',
      'Responsável',
      'Pasta',
      'Entregável',
    ];
    const rows = filteredTasks.map((t) => {
      const eff = getEffectiveTaskProgress(t, activeWorkspace.subtasks);
      const m = calcTaskMetrics({ ...t, progress: eff });
      return [
        t.eapCode,
        t.pillar,
        t.subtopic,
        `"${t.title.replace(/"/g, '""')}"`,
        t.startDate,
        t.endDate,
        t.startTime,
        t.endTime,
        m.durationDays,
        m.hoursPerDay,
        m.totalHours,
        t.status,
        eff,
        t.assigneeName,
        t.folderUrl || '',
        t.deliverableCode,
      ].join(',');
    });
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cronograma-mn-organiza.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const json = exportTasksToJson(filteredTasks, activeWorkspace.subtasks);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cronograma-mn-organiza.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const parsedImportPreview = useMemo(() => {
    if (!importRawText.trim()) return null;
    return parseImportedTasks(importRawText, importFilename, activePillars[0]?.name || 'Planejamento');
  }, [importRawText, importFilename, activePillars]);

  const handleImportFileRead = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFilename(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setImportRawText(typeof reader.result === 'string' ? reader.result : '');
      setImportFeedback('');
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleConfirmImportTasks = () => {
    if (!parsedImportPreview || parsedImportPreview.error || parsedImportPreview.tasks.length === 0) {
      setImportFeedback(parsedImportPreview?.error || 'Cole ou selecione um arquivo JSON ou CSV válido.');
      return;
    }
    const { tasks: newTasks, subtasks: newSubs } = parsedImportPreview;
    updateWorkspace(
      (ws) => ({
        ...ws,
        tasks: importMode === 'replace' ? newTasks : [...newTasks, ...ws.tasks],
        subtasks: importMode === 'replace' ? newSubs : [...ws.subtasks, ...newSubs],
      }),
      importMode === 'replace'
        ? `Cronograma substituído com ${newTasks.length} tarefas e ${newSubs.length} subtarefas.`
        : `Importadas ${newTasks.length} tarefas e ${newSubs.length} subtarefas.`,
    );
    setImportModalOpen(false);
    setImportRawText('');
    setImportFeedback('');
  };

  // Week view helpers
  const weekDays = useMemo(() => {
    const start = new Date(`${activeWeekStart}T00:00:00Z`);
    const names = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start.getTime() + i * 86_400_000);
      const iso = d.toISOString().slice(0, 10);
      return { iso, label: `${names[d.getUTCDay()]} ${iso.slice(8, 10)}/${iso.slice(5, 7)}` };
    });
  }, [activeWeekStart]);

  const weeklyMargin = useMemo(
    () => calcWeeklyFreeMargin(activeWorkspace.tasks, activeWeekStart),
    [activeWorkspace.tasks, activeWeekStart],
  );

  // Month view calendar cells
  const monthCells = useMemo(() => {
    const [y, m] = activeMonth.split('-').map(Number);
    const firstDay = new Date(Date.UTC(y, m - 1, 1));
    const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const startOffset = firstDay.getUTCDay();
    const cells: Array<{ iso: string | null; dayNum: number | null }> = [];
    for (let i = 0; i < startOffset; i++) cells.push({ iso: null, dayNum: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ iso, dayNum: d });
    }
    return cells;
  }, [activeMonth]);

  if (activeWorkspace.tasks.length === 0) {
    return (
      <EmptyModuleState
        title="Cronograma & Kanban MN vazio"
        description="Adicione sua primeira tarefa ou importe as 51+ tarefas oficiais (Dez/2026 a Dez/2027) sincronizadas entre Kanban, Tabela, Dia, Semana, Mês e Gantt."
        primaryLabel="Criar primeira tarefa"
        onCreateFirst={() => openNewTask()}
        onImportTemplate={() => importModuleTemplate('cronograma')}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Header & 7 View Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Cronograma & Kanban Integrado
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            7 visualizações sincronizadas (Arrasta e Solta + Subtarefas + Pastas) · {totals.count} tarefas · {activeWorkspace.subtasks.length} subtarefas · {totals.totalHours.toLocaleString('pt-BR')} h
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80" role="tablist" aria-label="Visualizações do cronograma">
            {(
              [
                ['kanban', 'Kanban'],
                ['ano', 'Gantt'],
                ['tabela', 'Tabela'],
                ['subtarefas', 'Subtarefas'],
                ['dia', 'Dia'],
                ['semana', 'Semana'],
                ['mes', 'Mês'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={view === k}
                onClick={() => setView(k)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  view === k
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar JSON
          </button>

          <button
            type="button"
            onClick={() => {
              setImportModalOpen(true);
              setImportFeedback('');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-950/70 whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            Importar Tarefas
          </button>

          <button
            type="button"
            onClick={() => openNewTask()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium hover:opacity-90 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Nova Tarefa
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            aria-label={view === 'subtarefas' ? 'Buscar subtarefas' : 'Buscar tarefas e subtarefas'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              view === 'subtarefas'
                ? 'Buscar subtarefa por título, tarefa pai, EAP ou responsável...'
                : 'Buscar por EAP, título, subtarefa, entregável (IMG/VID) ou responsável...'
            }
            className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
          />
        </div>
        <select
          aria-label="Filtrar por pilar"
          value={pillarFilter}
          onChange={(e) => setPillarFilter(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
        >
          <option value="Todos">Todos os Pilares</option>
          {activePillars.map((p) => (
            <option key={p.id} value={p.name}>{p.code} · {p.name}</option>
          ))}
        </select>

        {view !== 'subtarefas' ? (
          <select
            aria-label="Filtrar por status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
          >
            <option value="Todos">Todos os Status</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        ) : (
          <>
            <select
              aria-label="Filtrar status da subtarefa"
              value={subtaskStatusFilter}
              onChange={(e) => setSubtaskStatusFilter(e.target.value as SubtaskStatusFilter)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            >
              <option value="all">Todas subtarefas</option>
              <option value="pending">Pendentes</option>
              <option value="completed">Concluídas</option>
            </select>
            <select
              aria-label="Filtrar responsável da subtarefa"
              value={subtaskAssigneeFilter}
              onChange={(e) => setSubtaskAssigneeFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            >
              <option value="Todos">Todos responsáveis</option>
              {teamNames.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
            <select
              aria-label="Filtrar por tarefa principal"
              value={subtaskTaskFilter}
              onChange={(e) => setSubtaskTaskFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs max-w-[220px]"
            >
              <option value="Todas">Todas tarefas principais</option>
              {activeWorkspace.tasks
                .filter((t) => pillarFilter === 'Todos' || t.pillar === pillarFilter)
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.eapCode} · {t.title}
                  </option>
                ))}
            </select>
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-400">De:</span>
              <input
                type="date"
                aria-label="Filtrar subtarefas a partir de"
                value={subtaskDateFrom}
                onChange={(e) => setSubtaskDateFrom(e.target.value)}
                className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
              />
              <span className="text-slate-400">Até:</span>
              <input
                type="date"
                aria-label="Filtrar subtarefas até"
                value={subtaskDateTo}
                onChange={(e) => setSubtaskDateTo(e.target.value)}
                className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
              />
            </div>
            {hasSubtaskFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setPillarFilter('Todos');
                  setSubtaskStatusFilter('all');
                  setSubtaskAssigneeFilter('Todos');
                  setSubtaskTaskFilter('Todas');
                  setSubtaskDateFrom('');
                  setSubtaskDateTo('');
                }}
                className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
              >
                Limpar filtros
              </button>
            )}
          </>
        )}

        {view === 'tabela' && (
          <>
            <select
              aria-label="Filtrar tarefas por subtarefas"
              value={tableSubtaskPresence}
              onChange={(e) => setTableSubtaskPresence(e.target.value as 'all' | 'with_subs' | 'pending_subs' | 'done_subs')}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            >
              <option value="all">Subtarefas: Todas</option>
              <option value="with_subs">Com subtarefas</option>
              <option value="pending_subs">Com pendentes</option>
              <option value="done_subs">Com concluídas</option>
            </select>
            <button
              type="button"
              onClick={toggleExpandAllSubtasks}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-indigo-400"
            >
              Expandir / Recolher Subtarefas
            </button>
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={groupByPillar}
                onChange={(e) => setGroupByPillar(e.target.checked)}
                className="rounded border-slate-300"
              />
              Agrupar por Pilar
            </label>
          </>
        )}
      </div>

      {/* VIEW 0: KANBAN DRAG-AND-DROP */}
      {view === 'kanban' && (
        <KanbanBoard
          tasks={filteredTasks}
          onOpenTask={openEditTask}
          onCreateTaskInColumn={(status, kanbanColumnId) => openNewTask({ status, kanbanColumnId })}
        />
      )}

      {/* VIEW 1: TABELA (With Expandable & Editable Subtasks + Folder Link Column) */}
      {view === 'tabela' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                <th className="py-3 px-3 font-medium">EAP</th>
                <th className="py-3 px-3 font-medium">Pilar · Subtópico</th>
                <th className="py-3 px-3 font-medium min-w-[230px]">Título & Subtarefas</th>
                <th className="py-3 px-3 font-medium">Período</th>
                <th className="py-3 px-3 font-medium">Horário</th>
                <th className="py-3 px-3 font-medium text-right">Total h</th>
                <th className="py-3 px-3 font-medium">Status</th>
                <th className="py-3 px-3 font-medium text-right">Prog.</th>
                <th className="py-3 px-3 font-medium">Pasta</th>
                <th className="py-3 px-3 font-medium text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {(groupByPillar
                ? [...filteredTasks].sort((a, b) => a.pillar.localeCompare(b.pillar))
                : filteredTasks
              ).map((t) => {
                const effProg = getEffectiveTaskProgress(t, activeWorkspace.subtasks);
                const m = calcTaskMetrics({ ...t, progress: effProg });
                const subInfo = calcSubtaskProgress(activeWorkspace.subtasks, t.id);
                const allTaskSubs = activeWorkspace.subtasks
                  .filter((s) => s.taskId === t.id)
                  .sort((a, b) => a.orderIndex - b.orderIndex);
                const subs = allTaskSubs.filter((s) => {
                  if (tableSubtaskPresence === 'pending_subs' && s.isCompleted) return false;
                  if (tableSubtaskPresence === 'done_subs' && !s.isCompleted) return false;
                  return true;
                });
                const isExp = expandedRows[t.id] ?? false;
                const pColor = getPillarHex(t.pillar, activeWorkspace.pillars);

                return (
                  <React.Fragment key={t.id}>
                    <tr className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-2.5 px-3 font-mono font-medium text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        <div className="flex items-center gap-1">
                          {subInfo.total > 0 ? (
                            <button
                              type="button"
                              onClick={() => setExpandedRows((prev) => ({ ...prev, [t.id]: !isExp }))}
                              aria-label={`Expandir subtarefas de ${t.title}`}
                              className="text-slate-400 hover:text-slate-800 dark:hover:text-white"
                            >
                              {isExp ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                            </button>
                          ) : (
                            <span className="w-3.5" />
                          )}
                          <span>{t.eapCode}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span className="font-semibold" style={{ color: pColor }}>{t.pillar}</span>
                        <span className="text-slate-400 mx-1">·</span>
                        <span className="text-slate-600 dark:text-slate-400">{t.subtopic}</span>
                      </td>
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => openEditTask(t)}
                          className="font-medium text-slate-900 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 text-left"
                        >
                          {t.title}
                        </button>
                        <div className="text-[11px] text-slate-500 flex items-center gap-2">
                          <span>{t.assigneeName}</span>
                          {subInfo.total > 0 && (
                            <button
                              type="button"
                              onClick={() => setExpandedRows((prev) => ({ ...prev, [t.id]: !isExp }))}
                              className="font-mono text-emerald-600 dark:text-emerald-400 font-semibold hover:underline"
                            >
                              ✓ {subInfo.done}/{subInfo.total}
                            </button>
                          )}
                          {t.deliverableCode && <span className="font-mono">{t.deliverableCode}</span>}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] tabular-nums whitespace-nowrap">
                        <input
                          type="date"
                          aria-label={`Data inicial ${t.eapCode}`}
                          value={t.startDate}
                          onChange={(e) => handleInlinePatch(t.id, { startDate: e.target.value })}
                          className="bg-transparent border-b border-transparent hover:border-slate-300 focus:border-indigo-500 outline-none w-28"
                        />
                        <span className="mx-1 text-slate-400">→</span>
                        <input
                          type="date"
                          aria-label={`Data final ${t.eapCode}`}
                          value={t.endDate}
                          onChange={(e) => handleInlinePatch(t.id, { endDate: e.target.value })}
                          className="bg-transparent border-b border-transparent hover:border-slate-300 focus:border-indigo-500 outline-none w-28"
                        />
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] tabular-nums whitespace-nowrap">
                        {t.startTime}–{t.endTime}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                        {m.totalHours}h
                      </td>
                      <td className="py-2.5 px-3">
                        <select
                          aria-label={`Status ${t.eapCode}`}
                          value={t.status}
                          onChange={(e) => {
                            const status = e.target.value as TaskStatus;
                            const col = activeWorkspace.kanbanColumns.find((c) => c.statusValue === status);
                            handleInlinePatch(t.id, {
                              status,
                              kanbanColumnId: col?.id || t.kanbanColumnId,
                              progress: status === 'Concluído' ? 100 : t.progress,
                            });
                          }}
                          className="bg-transparent border border-slate-200 dark:border-slate-700 rounded px-1.5 py-1 text-xs"
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          aria-label={`Progresso ${t.eapCode}`}
                          value={effProg}
                          onChange={(e) =>
                            handleInlinePatch(t.id, {
                              progress: Math.min(100, Math.max(0, Number(e.target.value))),
                              progressMode: 'manual',
                            })
                          }
                          className="w-12 text-right bg-transparent border-b border-slate-200 dark:border-slate-700 focus:border-indigo-500 outline-none"
                        />
                        %
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {t.folderUrl ? (
                          <FolderLinkButton url={t.folderUrl} compact />
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <button type="button" onClick={() => openEditTask(t)} aria-label={`Editar ${t.title}`} className="p-1 text-slate-400 hover:text-slate-800 dark:hover:text-white">
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => handleDuplicateTask(t)} aria-label={`Duplicar ${t.title}`} className="p-1 text-slate-400 hover:text-indigo-600">
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => handleDeleteTask(t)} aria-label={`Excluir ${t.title}`} className="p-1 text-slate-400 hover:text-red-600">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                    {isExp &&
                      subs.map((sub) => {
                        const isEditingRow = editingSubtask?.id === sub.id;
                        if (isEditingRow && editingSubtask) {
                          return (
                            <tr key={sub.id} className="bg-indigo-50/60 dark:bg-indigo-950/30 text-[11px]">
                              <td className="py-2 px-3 pl-8 font-mono text-indigo-500">✎</td>
                              <td colSpan={9} className="py-2.5 px-3">
                                <div className="space-y-2 max-w-[920px]">
                                  {subtaskEditError && (
                                    <div className="text-red-600 font-medium">{subtaskEditError}</div>
                                  )}
                                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-end">
                                    <div className="md:col-span-5">
                                      <label className="block text-[10px] text-slate-500 mb-0.5">Título da subtarefa *</label>
                                      <input
                                        type="text"
                                        aria-label="Editar título subtarefa na tabela"
                                        value={editingSubtask.title}
                                        onChange={(e) => setEditingSubtask({ ...editingSubtask, title: e.target.value })}
                                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                                      />
                                    </div>
                                    <div className="md:col-span-3">
                                      <label className="block text-[10px] text-slate-500 mb-0.5">Responsável</label>
                                      <select
                                        aria-label="Editar responsável subtarefa na tabela"
                                        value={editingSubtask.assigneeName}
                                        onChange={(e) => setEditingSubtask({ ...editingSubtask, assigneeName: e.target.value })}
                                        className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                                      >
                                        {teamNames.map((n) => (
                                          <option key={n} value={n}>{n}</option>
                                        ))}
                                      </select>
                                    </div>
                                    <div className="md:col-span-4">
                                      <label className="block text-[10px] text-slate-500 mb-0.5">Link da pasta (opcional)</label>
                                      <input
                                        type="url"
                                        aria-label="Editar link pasta subtarefa na tabela"
                                        value={editingSubtask.folderUrl}
                                        onChange={(e) => setEditingSubtask({ ...editingSubtask, folderUrl: e.target.value })}
                                        placeholder="https://drive.google.com/..."
                                        className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                                      />
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-end">
                                    <div>
                                      <label className="block text-[10px] text-slate-500 mb-0.5">Data início</label>
                                      <input
                                        type="date"
                                        aria-label="Editar data início subtarefa na tabela"
                                        value={editingSubtask.startDate}
                                        onChange={(e) => setEditingSubtask({ ...editingSubtask, startDate: e.target.value })}
                                        className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[10px] text-slate-500 mb-0.5">Data fim</label>
                                      <input
                                        type="date"
                                        aria-label="Editar data fim subtarefa na tabela"
                                        value={editingSubtask.endDate}
                                        onChange={(e) => setEditingSubtask({ ...editingSubtask, endDate: e.target.value })}
                                        className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[10px] text-slate-500 mb-0.5">Hora início</label>
                                      <input
                                        type="time"
                                        aria-label="Editar hora início subtarefa na tabela"
                                        value={editingSubtask.startTime}
                                        onChange={(e) => setEditingSubtask({ ...editingSubtask, startTime: e.target.value })}
                                        className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[10px] text-slate-500 mb-0.5">Hora fim</label>
                                      <input
                                        type="time"
                                        aria-label="Editar hora fim subtarefa na tabela"
                                        value={editingSubtask.endTime}
                                        onChange={(e) => setEditingSubtask({ ...editingSubtask, endTime: e.target.value })}
                                        className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                                      />
                                    </div>
                                    <div className="col-span-2 flex items-center justify-end gap-2">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingSubtask(null);
                                          setSubtaskEditError('');
                                        }}
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-medium"
                                      >
                                        <X className="w-3 h-3" /> Cancelar
                                      </button>
                                      <button
                                        type="button"
                                        onClick={saveEditSubtask}
                                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                                      >
                                        <Check className="w-3 h-3" /> Salvar
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          );
                        }

                        return (
                          <tr key={sub.id} className="bg-slate-50/80 dark:bg-slate-950/50 text-[11px]">
                            <td className="py-1.5 px-3 pl-8 font-mono text-slate-400">↳</td>
                            <td className="py-1.5 px-3 text-slate-400">Subtarefa</td>
                            <td className="py-1.5 px-3">
                              <label className="inline-flex items-center gap-2 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={sub.isCompleted}
                                  onChange={() =>
                                    updateWorkspace((ws) => ({
                                      ...ws,
                                      subtasks: ws.subtasks.map((x) =>
                                        x.id === sub.id ? { ...x, isCompleted: !x.isCompleted } : x,
                                      ),
                                    }))
                                  }
                                  className="rounded border-slate-300"
                                />
                                <span className={sub.isCompleted ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-300'}>
                                  {sub.title}
                                </span>
                              </label>
                            </td>
                            <td className="py-1.5 px-3 font-mono text-slate-500 whitespace-nowrap">
                              {sub.startDate || '—'} → {sub.endDate || sub.dueDate || '—'}
                            </td>
                            <td className="py-1.5 px-3 font-mono text-slate-500 whitespace-nowrap">
                              {sub.startTime || '—'}–{sub.endTime || sub.dueTime || '—'}
                            </td>
                            <td className="py-1.5 px-3 text-right font-mono text-slate-400">—</td>
                            <td className="py-1.5 px-3 text-slate-500">{sub.assigneeName}</td>
                            <td className="py-1.5 px-3 text-right font-mono text-slate-500">{sub.isCompleted ? '100%' : '0%'}</td>
                            <td className="py-1.5 px-3">{sub.folderUrl ? <FolderLinkButton url={sub.folderUrl} compact /> : '—'}</td>
                            <td className="py-1.5 px-3 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => startEditSubtask(sub)}
                                aria-label={`Editar subtarefa ${sub.title}`}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px] font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-600 mr-1"
                              >
                                <Edit3 className="w-3 h-3" /> Editar
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateWorkspace(
                                    (ws) => ({ ...ws, subtasks: ws.subtasks.filter((x) => x.id !== sub.id) }),
                                    `Subtarefa "${sub.title}" excluída.`,
                                  )
                                }
                                aria-label={`Excluir subtarefa ${sub.title}`}
                                className="p-1 text-slate-400 hover:text-red-600 align-middle"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                  </React.Fragment>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-semibold text-xs">
                <td colSpan={5} className="py-3 px-3">Totais ({totals.count} tarefas filtradas)</td>
                <td className="py-3 px-3 text-right font-mono tabular-nums">{totals.totalHours.toLocaleString('pt-BR')}h</td>
                <td colSpan={4} className="py-3 px-3 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                  Executado: {totals.executedHours.toLocaleString('pt-BR')}h
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {/* VIEW 1B: SUBTAREFAS (Dedicated Filterable & Editable View) */}
      {view === 'subtarefas' && (
        <div className="space-y-4">
          {/* Quick-Add Subtask Bar */}
          <form
            onSubmit={handleQuickAddSubtask}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ListChecks className="w-4 h-4 text-indigo-600" />
                <h2 className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                  Gerenciador de Subtarefas — Filtrar & Editar
                </h2>
              </div>
              <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                Mostrando {filteredAllSubtasks.length} de {activeWorkspace.subtasks.length} ·{' '}
                {filteredAllSubtasks.filter((s) => s.isCompleted).length} concluídas
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-end">
              <div className="md:col-span-5">
                <label className="block text-[10px] text-slate-500 mb-0.5">Tarefa principal</label>
                <select
                  aria-label="Tarefa principal para nova subtarefa"
                  value={quickSubTaskId || activeWorkspace.tasks[0]?.id || ''}
                  onChange={(e) => setQuickSubTaskId(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                >
                  {activeWorkspace.tasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.eapCode} · {t.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-5">
                <label className="block text-[10px] text-slate-500 mb-0.5">Nova subtarefa</label>
                <input
                  type="text"
                  value={quickSubTitle}
                  onChange={(e) => setQuickSubTitle(e.target.value)}
                  placeholder="Descreva a subtarefa..."
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-[10px] text-slate-500 mb-0.5">Responsável</label>
                <select
                  aria-label="Responsável nova subtarefa"
                  value={quickSubAssignee}
                  onChange={(e) => setQuickSubAssignee(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                >
                  {teamNames.map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-end text-[11px]">
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">Data início</label>
                <input
                  type="date"
                  value={quickSubStartDate}
                  onChange={(e) => setQuickSubStartDate(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">Data fim</label>
                <input
                  type="date"
                  value={quickSubEndDate}
                  onChange={(e) => setQuickSubEndDate(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">Hora início</label>
                <input
                  type="time"
                  value={quickSubStartTime}
                  onChange={(e) => setQuickSubStartTime(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-0.5">Hora fim</label>
                <input
                  type="time"
                  value={quickSubEndTime}
                  onChange={(e) => setQuickSubEndTime(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
                />
              </div>
              <button
                type="submit"
                className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold h-[32px]"
              >
                <Plus className="w-3.5 h-3.5" /> Subtarefa
              </button>
            </div>
          </form>

          {/* Filtered Subtasks Table */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                  <th className="py-3 px-3 font-medium w-8">St.</th>
                  <th className="py-3 px-3 font-medium min-w-[220px]">Subtarefa</th>
                  <th className="py-3 px-3 font-medium min-w-[180px]">Tarefa Principal · Pilar</th>
                  <th className="py-3 px-3 font-medium">Data início → fim</th>
                  <th className="py-3 px-3 font-medium">Horário</th>
                  <th className="py-3 px-3 font-medium">Responsável</th>
                  <th className="py-3 px-3 font-medium">Pasta</th>
                  <th className="py-3 px-3 font-medium text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredAllSubtasks.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-400">
                      Nenhuma subtarefa encontrada com os filtros selecionados.
                    </td>
                  </tr>
                ) : (
                  filteredAllSubtasks.map((sub) => {
                    const parent = tasksById.get(sub.taskId);
                    const pColor = parent ? getPillarHex(parent.pillar, activeWorkspace.pillars) : '#64748B';
                    const isEditingRow = editingSubtask?.id === sub.id;

                    if (isEditingRow && editingSubtask) {
                      return (
                        <tr key={sub.id} className="bg-indigo-50/60 dark:bg-indigo-950/30 text-xs">
                          <td colSpan={8} className="p-3.5">
                            <div className="space-y-2.5">
                              <div className="flex items-center justify-between">
                                <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                                  Editando subtarefa
                                </span>
                                {subtaskEditError && (
                                  <span className="text-red-600 font-medium">{subtaskEditError}</span>
                                )}
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
                                <div className="md:col-span-5">
                                  <label className="block text-[10px] text-slate-500 mb-0.5">Título da subtarefa *</label>
                                  <input
                                    type="text"
                                    aria-label="Editar título da subtarefa"
                                    value={editingSubtask.title}
                                    onChange={(e) => setEditingSubtask({ ...editingSubtask, title: e.target.value })}
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                                  />
                                </div>
                                <div className="md:col-span-4">
                                  <label className="block text-[10px] text-slate-500 mb-0.5">Tarefa principal</label>
                                  <select
                                    aria-label="Editar tarefa principal da subtarefa"
                                    value={editingSubtask.taskId}
                                    onChange={(e) => setEditingSubtask({ ...editingSubtask, taskId: e.target.value })}
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                                  >
                                    {activeWorkspace.tasks.map((t) => (
                                      <option key={t.id} value={t.id}>
                                        {t.eapCode} · {t.title}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div className="md:col-span-3">
                                  <label className="block text-[10px] text-slate-500 mb-0.5">Responsável</label>
                                  <select
                                    aria-label="Editar responsável da subtarefa"
                                    value={editingSubtask.assigneeName}
                                    onChange={(e) => setEditingSubtask({ ...editingSubtask, assigneeName: e.target.value })}
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                                  >
                                    {teamNames.map((n) => (
                                      <option key={n} value={n}>{n}</option>
                                    ))}
                                  </select>
                                </div>
                              </div>
                              <div className="grid grid-cols-2 md:grid-cols-12 gap-2 items-end text-[11px]">
                                <div className="md:col-span-2">
                                  <label className="block text-[10px] text-slate-500 mb-0.5">Data início</label>
                                  <input
                                    type="date"
                                    aria-label="Editar data início"
                                    value={editingSubtask.startDate}
                                    onChange={(e) => setEditingSubtask({ ...editingSubtask, startDate: e.target.value })}
                                    className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                                  />
                                </div>
                                <div className="md:col-span-2">
                                  <label className="block text-[10px] text-slate-500 mb-0.5">Data fim</label>
                                  <input
                                    type="date"
                                    aria-label="Editar data fim"
                                    value={editingSubtask.endDate}
                                    onChange={(e) => setEditingSubtask({ ...editingSubtask, endDate: e.target.value })}
                                    className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                                  />
                                </div>
                                <div className="md:col-span-2">
                                  <label className="block text-[10px] text-slate-500 mb-0.5">Hora início</label>
                                  <input
                                    type="time"
                                    aria-label="Editar hora início"
                                    value={editingSubtask.startTime}
                                    onChange={(e) => setEditingSubtask({ ...editingSubtask, startTime: e.target.value })}
                                    className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                                  />
                                </div>
                                <div className="md:col-span-2">
                                  <label className="block text-[10px] text-slate-500 mb-0.5">Hora fim</label>
                                  <input
                                    type="time"
                                    aria-label="Editar hora fim"
                                    value={editingSubtask.endTime}
                                    onChange={(e) => setEditingSubtask({ ...editingSubtask, endTime: e.target.value })}
                                    className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                                  />
                                </div>
                                <div className="col-span-2 md:col-span-4">
                                  <label className="block text-[10px] text-slate-500 mb-0.5">Link da pasta</label>
                                  <input
                                    type="url"
                                    aria-label="Editar link da pasta"
                                    value={editingSubtask.folderUrl}
                                    onChange={(e) => setEditingSubtask({ ...editingSubtask, folderUrl: e.target.value })}
                                    placeholder="https://drive.google.com/..."
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                                  />
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={editingSubtask.isCompleted}
                                    onChange={(e) =>
                                      setEditingSubtask({ ...editingSubtask, isCompleted: e.target.checked })
                                    }
                                    className="rounded border-slate-300"
                                  />
                                  Marcar como concluída
                                </label>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingSubtask(null);
                                      setSubtaskEditError('');
                                    }}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-medium"
                                  >
                                    <X className="w-3.5 h-3.5" /> Cancelar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={saveEditSubtask}
                                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                                  >
                                    <Check className="w-3.5 h-3.5" /> Salvar alterações
                                  </button>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    }

                    return (
                      <tr key={sub.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-2.5 px-3">
                          <input
                            type="checkbox"
                            checked={sub.isCompleted}
                            aria-label={`Concluir subtarefa ${sub.title}`}
                            onChange={() =>
                              updateWorkspace((ws) => ({
                                ...ws,
                                subtasks: ws.subtasks.map((x) =>
                                  x.id === sub.id ? { ...x, isCompleted: !x.isCompleted } : x,
                                ),
                              }))
                            }
                            className="rounded border-slate-300"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={
                              sub.isCompleted
                                ? 'line-through text-slate-400'
                                : 'font-medium text-slate-900 dark:text-slate-100'
                            }
                          >
                            {sub.title}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          {parent ? (
                            <button
                              type="button"
                              onClick={() => openEditTask(parent)}
                              className="text-left hover:underline"
                            >
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono text-[10px] text-slate-500">{parent.eapCode}</span>
                                <span className="text-[11px] font-semibold" style={{ color: pColor }}>
                                  {parent.pillar}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-1">
                                {parent.title}
                              </div>
                            </button>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {sub.startDate || '—'} → {sub.endDate || sub.dueDate || '—'}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {sub.startTime || '—'}–{sub.endTime || sub.dueTime || '—'}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {sub.assigneeName}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {sub.folderUrl ? <FolderLinkButton url={sub.folderUrl} compact /> : <span className="text-slate-400">—</span>}
                        </td>
                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => startEditSubtask(sub)}
                            aria-label={`Editar subtarefa ${sub.title}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-600 mr-1"
                          >
                            <Edit3 className="w-3 h-3" /> Editar
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateWorkspace(
                                (ws) => ({ ...ws, subtasks: ws.subtasks.filter((x) => x.id !== sub.id) }),
                                `Subtarefa "${sub.title}" excluída.`,
                              )
                            }
                            aria-label={`Excluir subtarefa ${sub.title}`}
                            className="p-1 text-slate-400 hover:text-red-600 align-middle"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 2: DIA (Timeboxing 05:00 - 23:30) */}
      {view === 'dia' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-600" />
              <h2 className="font-display font-semibold text-base">Grade Diária — Timeboxing 90 min (05:00 às 23:30)</h2>
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="active-day-input" className="text-xs text-slate-500">Data:</label>
              <input
                id="active-day-input"
                type="date"
                value={activeDay}
                onChange={(e) => setActiveDay(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {Array.from({ length: 13 }, (_, idx) => {
              const startH = 5 + idx * 1.5;
              const endH = startH + 1.5;
              const fmt = (h: number) => `${String(Math.floor(h)).padStart(2, '0')}:${h % 1 === 0 ? '00' : '30'}`;
              const slotStart = fmt(startH);
              const slotEnd = fmt(endH);

              const slotTasks = filteredTasks.filter((t) => {
                if (!(t.startDate <= activeDay && t.endDate >= activeDay)) return false;
                const ts = parseTimeToHours(t.startTime);
                const te = parseTimeToHours(t.endTime);
                return ts < endH && te > startH;
              });

              return (
                <div key={slotStart} className="py-2.5 flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="w-28 shrink-0 font-mono text-xs text-slate-500 tabular-nums">
                    {slotStart} – {slotEnd}
                  </div>
                  <div className="flex-1 flex flex-wrap items-center gap-2">
                    {slotTasks.map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-xs min-w-[260px]"
                      >
                        <div>
                          <button type="button" onClick={() => openEditTask(t)} className="font-semibold text-slate-900 dark:text-white hover:underline text-left">
                            {t.eapCode} · {t.title}
                          </button>
                          <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                            <span style={{ color: getPillarHex(t.pillar, activeWorkspace.pillars) }} className="font-semibold">
                              {t.pillar}
                            </span>{' '}
                            · {t.startTime}–{t.endTime} ({calcTaskMetrics(t).hoursPerDay}h/dia)
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const nextEnd = Math.min(23.5, parseTimeToHours(t.endTime) + 0.5);
                            handleInlinePatch(t.id, { endTime: fmt(nextEnd) });
                          }}
                          className="px-2 py-1 rounded border border-slate-300 dark:border-slate-600 text-[11px] hover:bg-white dark:hover:bg-slate-900 whitespace-nowrap"
                        >
                          +30m
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => openNewTask({ startDate: activeDay, endDate: activeDay, startTime: slotStart, endTime: slotEnd })}
                      className="px-2.5 py-1.5 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-[11px] text-slate-500 hover:text-slate-900 dark:hover:text-white hover:border-slate-400"
                    >
                      + Bloco 90m
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 3: SEMANA */}
      {view === 'semana' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <label htmlFor="week-start-input" className="text-xs font-medium text-slate-600 dark:text-slate-400">Início da Semana:</label>
              <input
                id="week-start-input"
                type="date"
                value={activeWeekStart}
                onChange={(e) => setActiveWeekStart(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
              />
            </div>
            <div className="flex items-center gap-4 text-xs tabular-nums">
              <span>Alocado: <strong className="font-mono">{weeklyMargin.scheduledHours} h</strong></span>
              <span className={weeklyMargin.meetsTarget ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-red-600 dark:text-red-400 font-semibold'}>
                Margem Livre: {weeklyMargin.freeMarginPct}% ({weeklyMargin.meetsTarget ? 'Dentro da meta ≥ 15%' : 'Abaixo da meta de 15%'})
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
            {weekDays.map((day) => {
              const dayTasks = filteredTasks.filter((t) => t.startDate <= day.iso && t.endDate >= day.iso);
              return (
                <div key={day.iso} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 flex flex-col gap-2 min-h-[260px]">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                    <span className="font-mono text-xs font-semibold">{day.label}</span>
                    <button
                      type="button"
                      onClick={() => openNewTask({ startDate: day.iso, endDate: day.iso })}
                      aria-label={`Adicionar tarefa em ${day.iso}`}
                      className="text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="space-y-2 flex-1">
                    {dayTasks.slice(0, 8).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => openEditTask(t)}
                        className="w-full text-left p-2 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 hover:border-indigo-400 transition-colors"
                      >
                        <div className="text-[10px] font-semibold" style={{ color: getPillarHex(t.pillar, activeWorkspace.pillars) }}>
                          {t.pillar} · {t.startTime}
                        </div>
                        <div className="text-xs font-medium text-slate-900 dark:text-slate-100 line-clamp-2 mt-0.5">
                          {t.title}
                        </div>
                      </button>
                    ))}
                    {dayTasks.length > 8 && (
                      <div className="text-[11px] text-slate-500 text-center">+{dayTasks.length - 8} tarefas</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <div className="flex items-center gap-2 mb-3">
              <CheckSquare className="w-4 h-4 text-emerald-600" />
              <h3 className="font-display font-semibold text-sm">Checklist de Revisão Semanal</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {activeWorkspace.personalProfile.weeklyReviewChecklist.map((item) => (
                <label key={item.id} className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={item.done}
                    onChange={() =>
                      updateWorkspace((ws) => ({
                        ...ws,
                        personalProfile: {
                          ...ws.personalProfile,
                          weeklyReviewChecklist: ws.personalProfile.weeklyReviewChecklist.map((c) =>
                            c.id === item.id ? { ...c, done: !c.done } : c,
                          ),
                        },
                      }))
                    }
                    className="rounded border-slate-300"
                  />
                  <span className={item.done ? 'line-through text-slate-400' : ''}>{item.item}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 4: MÊS */}
      {view === 'mes' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-600" />
              <h2 className="font-display font-semibold text-base">Calendário Mensal — Marcos, Provas e Entregas</h2>
            </div>
            <input
              type="month"
              aria-label="Selecionar mês"
              value={activeMonth}
              onChange={(e) => setActiveMonth(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
            />
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-xs font-medium text-slate-500">
            {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((d) => (
              <div key={d} className="py-1">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {monthCells.map((cell, idx) => {
              if (!cell.iso) return <div key={`empty-${idx}`} className="min-h-[96px] rounded-lg bg-slate-50/40 dark:bg-slate-950/30" />;
              const starts = filteredTasks.filter((t) => t.startDate === cell.iso);
              const ends = filteredTasks.filter((t) => t.endDate === cell.iso && t.startDate !== cell.iso);
              const exams = activeWorkspace.concursosInscritos.filter((c) => c.dataProva === cell.iso);
              return (
                <div
                  key={cell.iso}
                  className="min-h-[96px] rounded-lg border border-slate-200 dark:border-slate-800 p-2 text-left flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold tabular-nums">{cell.dayNum}</span>
                    <button
                      type="button"
                      onClick={() => openNewTask({ startDate: cell.iso!, endDate: cell.iso! })}
                      aria-label={`Nova tarefa em ${cell.iso}`}
                      className="text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  {exams.map((ex) => (
                    <div key={ex.id} className="text-[10px] font-semibold text-indigo-700 dark:text-indigo-400 truncate">
                      Prova: {ex.orgao}
                    </div>
                  ))}
                  {starts.slice(0, 2).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => openEditTask(t)}
                      className="text-[11px] truncate text-left font-medium text-slate-800 dark:text-slate-200 hover:text-indigo-600"
                    >
                      ▸ {t.eapCode} {t.title}
                    </button>
                  ))}
                  {ends.slice(0, 2).map((t) => (
                    <button
                      key={`end-${t.id}`}
                      type="button"
                      onClick={() => openEditTask(t)}
                      className="text-[11px] truncate text-left text-emerald-700 dark:text-emerald-400 hover:underline"
                    >
                      ✓ Entrega {t.deliverableCode || t.eapCode}
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 5: INTERACTIVE GANTT */}
      {view === 'ano' && <InteractiveGantt tasks={filteredTasks} onOpenTask={openEditTask} />}

      {/* Upgraded Task Detail Drawer (Folder Links + Subtasks + Dependencies) */}
      <TaskDetailDrawer open={drawerOpen} task={editingTask} onClose={() => setDrawerOpen(false)} />

      {/* Import Tasks Modal (JSON / CSV) */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-label="Importar Tarefas no Cronograma"
            className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
                  Importar Tarefas (JSON ou CSV)
                </h2>
                <p className="text-xs text-slate-500">
                  Suporta arquivos JSON (tarefas + subtarefas) e planilhas CSV exportadas pelo Cronograma MN.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                aria-label="Fechar modal de importação"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-semibold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Escolher arquivo (.json / .csv)
                  <input
                    type="file"
                    accept=".json,.csv,application/json,text/csv"
                    onChange={handleImportFileRead}
                    className="hidden"
                  />
                </label>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'merge'}
                      onChange={() => setImportMode('merge')}
                    />
                    <span>Mesclar com existentes</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'replace'}
                      onChange={() => setImportMode('replace')}
                    />
                    <span className="text-amber-700 dark:text-amber-400 font-medium">Substituir cronograma</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-medium mb-1">Ou cole o conteúdo JSON / CSV diretamente:</label>
                <textarea
                  rows={6}
                  value={importRawText}
                  onChange={(e) => {
                    setImportRawText(e.target.value);
                    setImportFeedback('');
                  }}
                  placeholder={'EAP,Pilar,Subtópico,Título,Início,Fim,Hora Início,Hora Fim,Status,Progresso %,Responsável\n1.9,Planejamento,Geral,Minha Tarefa,2027-01-10,2027-01-15,08:00,10:00,Não iniciado,0,Micael Nildo'}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-[11px]"
                />
              </div>

              {parsedImportPreview && !parsedImportPreview.error && (
                <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200">
                  Pronto para importar: <strong>{parsedImportPreview.tasks.length}</strong> tarefa(s) e{' '}
                  <strong>{parsedImportPreview.subtasks.length}</strong> subtarefa(s).
                </div>
              )}

              {(parsedImportPreview?.error || importFeedback) && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300">
                  {parsedImportPreview?.error || importFeedback}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-medium"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmImportTasks}
                disabled={!parsedImportPreview || Boolean(parsedImportPreview.error) || parsedImportPreview.tasks.length === 0}
                className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold disabled:opacity-40"
              >
                Importar Tarefas
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
