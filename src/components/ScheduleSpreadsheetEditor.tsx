import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CalendarClock,
  ClipboardPaste,
  Copy,
  CopyPlus,
  Download,
  Maximize2,
  Minimize2,
  Plus,
  Search,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import type {
  MealItem,
  SubtaskItem,
  TaskItem,
  WeekdayPt,
  WorkoutSession,
} from '../types/platform';
import { shiftIsoDate } from '../utils/mnLogic';
import {
  applyMealCellPatch,
  applySubtaskCellPatch,
  applyTaskCellPatch,
  applyWorkoutCellPatch,
  computeMealTotalKcal,
  createNewSpreadsheetMeal,
  createNewSpreadsheetSubtask,
  createNewSpreadsheetTask,
  createNewSpreadsheetWorkout,
  formatCellRef,
  getSpreadsheetColumns,
  parseTasksFromTableText,
  serializeSheetToCsv,
  sortSpreadsheetRows,
  TASK_STATUS_OPTIONS,
  WEEKDAY_PT_OPTIONS,
  type SpreadsheetColumnDef,
  type SpreadsheetSheetId,
  type SpreadsheetSortState,
} from '../utils/scheduleSpreadsheet';

interface ActiveCellState {
  rowId: string;
  rowIndex: number;
  colKey: string;
  colIndex: number;
}

export const ScheduleSpreadsheetEditor: React.FC = () => {
  const { activeWorkspace, updateWorkspace } = usePlatform();

  const [activeSheet, setActiveSheet] = useState<SpreadsheetSheetId>('tasks');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [pillarFilter, setPillarFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dayFilter, setDayFilter] = useState<string>('all');
  const [sortState, setSortState] = useState<SpreadsheetSortState | null>(null);
  const [selectedRowIds, setSelectedRowIds] = useState<Set<string>>(new Set());
  const [activeCell, setActiveCell] = useState<ActiveCellState | null>(null);
  const [shiftDaysInput, setShiftDaysInput] = useState<number>(7);
  const [showImportModal, setShowImportModal] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const csvFileRef = useRef<HTMLInputElement | null>(null);

  const pillarNames = useMemo(
    () => activeWorkspace.pillars.filter((p) => !p.isArchived).map((p) => p.name),
    [activeWorkspace.pillars],
  );

  const taskOptions = useMemo(
    () =>
      activeWorkspace.tasks.map((t) => ({
        id: t.id,
        label: `${t.eapCode ? `${t.eapCode} · ` : ''}${t.title}`,
      })),
    [activeWorkspace.tasks],
  );

  const taskLabelMap = useMemo(
    () => new Map(taskOptions.map((t) => [t.id, t.label])),
    [taskOptions],
  );

  const columns = useMemo(
    () => getSpreadsheetColumns(activeSheet, pillarNames, taskOptions),
    [activeSheet, pillarNames, taskOptions],
  );

  const flashFeedback = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => {
      setFeedback((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

  const handleSwitchSheet = (next: SpreadsheetSheetId) => {
    setActiveSheet(next);
    setSelectedRowIds(new Set());
    setActiveCell(null);
    setSortState(null);
    setSearchQuery('');
    setPillarFilter('all');
    setStatusFilter('all');
    setDayFilter('all');
  };

  const getCellDisplayValue = (
    sheet: SpreadsheetSheetId,
    row: TaskItem | SubtaskItem | MealItem | WorkoutSession,
    colKey: string,
  ): string | number | boolean => {
    if (sheet === 'tasks') {
      const t = row as TaskItem;
      if (colKey === 'tags') return (t.tags || []).join(', ');
      if (colKey === 'priority') return t.priority || 'Média';
      return (t as unknown as Record<string, string | number | boolean>)[colKey] ?? '';
    }
    if (sheet === 'subtasks') {
      const s = row as SubtaskItem;
      if (colKey === 'endDate') return s.endDate || s.dueDate || '';
      if (colKey === 'endTime') return s.endTime || s.dueTime || '';
      return (s as unknown as Record<string, string | number | boolean>)[colKey] ?? '';
    }
    if (sheet === 'meals') {
      const m = row as MealItem;
      if (colKey === 'computedKcal') return computeMealTotalKcal(m);
      return (m as unknown as Record<string, string | number | boolean>)[colKey] ?? '';
    }
    const w = row as WorkoutSession;
    return (w as unknown as Record<string, string | number | boolean>)[colKey] ?? '';
  };

  const visibleRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    if (activeSheet === 'tasks') {
      const filtered = activeWorkspace.tasks.filter((t) => {
        if (pillarFilter !== 'all' && t.pillar !== pillarFilter) return false;
        if (statusFilter !== 'all' && t.status !== statusFilter) return false;
        if (!q) return true;
        return `${t.eapCode} ${t.pillar} ${t.subtopic} ${t.title} ${t.assigneeName} ${t.organizationName || ''} ${(t.tags || []).join(' ')}`
          .toLowerCase()
          .includes(q);
      });
      return sortSpreadsheetRows(
        filtered as unknown as Array<Record<string, unknown>>,
        sortState,
        (r, k) => getCellDisplayValue('tasks', r as unknown as TaskItem, k),
      ) as unknown as TaskItem[];
    }

    if (activeSheet === 'subtasks') {
      const filtered = activeWorkspace.subtasks.filter((s) => {
        if (!q) return true;
        const parentLabel = taskLabelMap.get(s.taskId) || '';
        return `${parentLabel} ${s.title} ${s.assigneeName}`.toLowerCase().includes(q);
      });
      return sortSpreadsheetRows(
        filtered as unknown as Array<Record<string, unknown>>,
        sortState,
        (r, k) => {
          if (k === 'taskId') return taskLabelMap.get(String((r as unknown as SubtaskItem).taskId)) || '';
          return getCellDisplayValue('subtasks', r as unknown as SubtaskItem, k);
        },
      ) as unknown as SubtaskItem[];
    }

    if (activeSheet === 'meals') {
      const filtered = activeWorkspace.mealPlan.filter((m) => {
        if (dayFilter !== 'all' && m.day !== dayFilter) return false;
        if (!q) return true;
        return `${m.day} ${m.mealSlot} ${m.foodName}`.toLowerCase().includes(q);
      });
      return sortSpreadsheetRows(
        filtered as unknown as Array<Record<string, unknown>>,
        sortState,
        (r, k) => getCellDisplayValue('meals', r as unknown as MealItem, k),
      ) as unknown as MealItem[];
    }

    const filtered = activeWorkspace.workouts.filter((w) => {
      if (dayFilter !== 'all' && (w.weekday || '') !== dayFilter) return false;
      if (!q) return true;
      return `${w.weekday || ''} ${w.modality} ${w.exercise}`.toLowerCase().includes(q);
    });
    return sortSpreadsheetRows(
      filtered as unknown as Array<Record<string, unknown>>,
      sortState,
      (r, k) => getCellDisplayValue('workouts', r as unknown as WorkoutSession, k),
    ) as unknown as WorkoutSession[];
  }, [
    activeSheet,
    activeWorkspace.tasks,
    activeWorkspace.subtasks,
    activeWorkspace.mealPlan,
    activeWorkspace.workouts,
    searchQuery,
    pillarFilter,
    statusFilter,
    dayFilter,
    sortState,
    taskLabelMap,
  ]);

  const commitCellChange = (rowId: string, colKey: string, nextValue: unknown) => {
    if (activeSheet === 'tasks') {
      updateWorkspace((ws) => ({
        ...ws,
        tasks: ws.tasks.map((t) => (t.id === rowId ? applyTaskCellPatch(t, colKey, nextValue) : t)),
      }));
    } else if (activeSheet === 'subtasks') {
      updateWorkspace((ws) => ({
        ...ws,
        subtasks: ws.subtasks.map((s) => (s.id === rowId ? applySubtaskCellPatch(s, colKey, nextValue) : s)),
      }));
    } else if (activeSheet === 'meals') {
      updateWorkspace((ws) => ({
        ...ws,
        mealPlan: ws.mealPlan.map((m) => (m.id === rowId ? applyMealCellPatch(m, colKey, nextValue) : m)),
      }));
    } else {
      updateWorkspace((ws) => ({
        ...ws,
        workouts: ws.workouts.map((w) => (w.id === rowId ? applyWorkoutCellPatch(w, colKey, nextValue) : w)),
      }));
    }
  };

  const handleAddRow = () => {
    if (activeSheet === 'tasks') {
      const defaultPillar = pillarFilter !== 'all' ? pillarFilter : pillarNames[0] || 'Planejamento';
      const created = createNewSpreadsheetTask(activeWorkspace.tasks, defaultPillar);
      updateWorkspace((ws) => ({ ...ws, tasks: [created, ...ws.tasks] }), 'Nova linha de tarefa criada na planilha.');
      setActiveCell({ rowId: created.id, rowIndex: 0, colKey: 'title', colIndex: 3 });
      flashFeedback('Nova tarefa adicionada no topo da planilha.');
    } else if (activeSheet === 'subtasks') {
      const parentId = activeWorkspace.tasks[0]?.id || '';
      const created = createNewSpreadsheetSubtask(activeWorkspace.subtasks, parentId);
      updateWorkspace(
        (ws) => ({ ...ws, subtasks: [created, ...ws.subtasks] }),
        'Nova subtarefa criada na planilha.',
      );
      setActiveCell({ rowId: created.id, rowIndex: 0, colKey: 'title', colIndex: 1 });
      flashFeedback('Nova subtarefa adicionada na planilha.');
    } else if (activeSheet === 'meals') {
      const day = (dayFilter !== 'all' ? dayFilter : 'Segunda') as WeekdayPt;
      const created = createNewSpreadsheetMeal(day);
      updateWorkspace(
        (ws) => ({ ...ws, mealPlan: [created, ...ws.mealPlan] }),
        'Nova refeição criada na planilha.',
      );
      setActiveCell({ rowId: created.id, rowIndex: 0, colKey: 'foodName', colIndex: 3 });
      flashFeedback('Nova refeição adicionada no cronograma.');
    } else {
      const day = (dayFilter !== 'all' ? dayFilter : 'Segunda') as WeekdayPt;
      const created = createNewSpreadsheetWorkout(day);
      updateWorkspace(
        (ws) => ({ ...ws, workouts: [created, ...ws.workouts] }),
        'Novo exercício criado na planilha.',
      );
      setActiveCell({ rowId: created.id, rowIndex: 0, colKey: 'exercise', colIndex: 6 });
      flashFeedback('Novo exercício adicionado no cronograma.');
    }
  };

  const handleDuplicateSelected = () => {
    if (selectedRowIds.size === 0) return;
    const ids = new Set(selectedRowIds);
    const stamp = Date.now();
    if (activeSheet === 'tasks') {
      const copies = activeWorkspace.tasks
        .filter((t) => ids.has(t.id))
        .map((t, idx) => ({
          ...t,
          id: `task-dup-${stamp}-${idx}`,
          title: `${t.title} (cópia)`,
          isTemplateSeed: false,
        }));
      updateWorkspace((ws) => ({ ...ws, tasks: [...copies, ...ws.tasks] }), `${copies.length} tarefa(s) duplicada(s).`);
      flashFeedback(`${copies.length} linha(s) duplicada(s).`);
    } else if (activeSheet === 'subtasks') {
      const copies = activeWorkspace.subtasks
        .filter((s) => ids.has(s.id))
        .map((s, idx) => ({
          ...s,
          id: `sub-dup-${stamp}-${idx}`,
          title: `${s.title} (cópia)`,
          isTemplateSeed: false,
        }));
      updateWorkspace(
        (ws) => ({ ...ws, subtasks: [...copies, ...ws.subtasks] }),
        `${copies.length} subtarefa(s) duplicada(s).`,
      );
      flashFeedback(`${copies.length} linha(s) duplicada(s).`);
    } else if (activeSheet === 'meals') {
      const copies = activeWorkspace.mealPlan
        .filter((m) => ids.has(m.id))
        .map((m, idx) => ({
          ...m,
          id: `meal-dup-${stamp}-${idx}`,
          foodName: `${m.foodName} (cópia)`,
          isTemplateSeed: false,
        }));
      updateWorkspace(
        (ws) => ({ ...ws, mealPlan: [...copies, ...ws.mealPlan] }),
        `${copies.length} refeição(ões) duplicada(s).`,
      );
      flashFeedback(`${copies.length} linha(s) duplicada(s).`);
    } else {
      const copies = activeWorkspace.workouts
        .filter((w) => ids.has(w.id))
        .map((w, idx) => ({
          ...w,
          id: `wrk-dup-${stamp}-${idx}`,
          exercise: `${w.exercise} (cópia)`,
          isTemplateSeed: false,
        }));
      updateWorkspace(
        (ws) => ({ ...ws, workouts: [...copies, ...ws.workouts] }),
        `${copies.length} exercício(s) duplicado(s).`,
      );
      flashFeedback(`${copies.length} linha(s) duplicada(s).`);
    }
    setSelectedRowIds(new Set());
  };

  const handleDeleteSelected = () => {
    if (selectedRowIds.size === 0) return;
    const ids = new Set(selectedRowIds);
    const count = ids.size;
    if (activeSheet === 'tasks') {
      updateWorkspace(
        (ws) => ({
          ...ws,
          tasks: ws.tasks.filter((t) => !ids.has(t.id)),
          subtasks: ws.subtasks.filter((s) => !ids.has(s.taskId)),
        }),
        `${count} tarefa(s) enviada(s) para a Lixeira.`,
      );
    } else if (activeSheet === 'subtasks') {
      updateWorkspace(
        (ws) => ({ ...ws, subtasks: ws.subtasks.filter((s) => !ids.has(s.id)) }),
        `${count} subtarefa(s) enviada(s) para a Lixeira.`,
      );
    } else if (activeSheet === 'meals') {
      updateWorkspace(
        (ws) => ({ ...ws, mealPlan: ws.mealPlan.filter((m) => !ids.has(m.id)) }),
        `${count} refeição(ões) enviada(s) para a Lixeira.`,
      );
    } else {
      updateWorkspace(
        (ws) => ({ ...ws, workouts: ws.workouts.filter((w) => !ids.has(w.id)) }),
        `${count} exercício(s) enviado(s) para a Lixeira.`,
      );
    }
    setSelectedRowIds(new Set());
    setActiveCell(null);
    flashFeedback(`${count} linha(s) removida(s) (disponíveis na Lixeira).`);
  };

  const handleShiftSelectedDates = (days: number) => {
    if (!days || selectedRowIds.size === 0) return;
    const ids = new Set(selectedRowIds);
    if (activeSheet === 'tasks') {
      updateWorkspace(
        (ws) => ({
          ...ws,
          tasks: ws.tasks.map((t) =>
            ids.has(t.id)
              ? {
                  ...t,
                  startDate: shiftIsoDate(t.startDate, days),
                  endDate: shiftIsoDate(t.endDate, days),
                }
              : t,
          ),
        }),
        `Datas deslocadas em ${days > 0 ? `+${days}` : days} dia(s).`,
      );
      flashFeedback(`Datas de ${ids.size} tarefa(s) deslocadas em ${days > 0 ? `+${days}` : days}d.`);
    } else if (activeSheet === 'subtasks') {
      updateWorkspace(
        (ws) => ({
          ...ws,
          subtasks: ws.subtasks.map((s) =>
            ids.has(s.id)
              ? {
                  ...s,
                  startDate: s.startDate ? shiftIsoDate(s.startDate, days) : s.startDate,
                  endDate: s.endDate ? shiftIsoDate(s.endDate, days) : s.endDate,
                  dueDate: s.dueDate ? shiftIsoDate(s.dueDate, days) : s.dueDate,
                }
              : s,
          ),
        }),
        `Datas de subtarefas deslocadas em ${days > 0 ? `+${days}` : days} dia(s).`,
      );
      flashFeedback(`Datas de ${ids.size} subtarefa(s) deslocadas.`);
    } else if (activeSheet === 'workouts') {
      updateWorkspace(
        (ws) => ({
          ...ws,
          workouts: ws.workouts.map((w) =>
            ids.has(w.id) && w.date ? { ...w, date: shiftIsoDate(w.date, days) } : w,
          ),
        }),
        `Datas de exercícios deslocadas em ${days > 0 ? `+${days}` : days} dia(s).`,
      );
      flashFeedback(`Datas de ${ids.size} exercício(s) deslocadas.`);
    }
  };

  const handleFillColumnSelected = () => {
    if (!activeCell || selectedRowIds.size === 0) return;
    const colDef = columns.find((c) => c.key === activeCell.colKey);
    if (!colDef || colDef.inputType === 'readonly') return;
    const sourceRow = visibleRows.find((r) => r.id === activeCell.rowId);
    if (!sourceRow) return;
    const sourceVal = getCellDisplayValue(activeSheet, sourceRow, activeCell.colKey);
    const ids = new Set(selectedRowIds);

    if (activeSheet === 'tasks') {
      updateWorkspace(
        (ws) => ({
          ...ws,
          tasks: ws.tasks.map((t) => (ids.has(t.id) ? applyTaskCellPatch(t, activeCell.colKey, sourceVal) : t)),
        }),
        `Coluna "${colDef.label}" preenchida em ${ids.size} linha(s).`,
      );
    } else if (activeSheet === 'subtasks') {
      updateWorkspace(
        (ws) => ({
          ...ws,
          subtasks: ws.subtasks.map((s) => (ids.has(s.id) ? applySubtaskCellPatch(s, activeCell.colKey, sourceVal) : s)),
        }),
        `Coluna "${colDef.label}" preenchida em ${ids.size} linha(s).`,
      );
    } else if (activeSheet === 'meals') {
      updateWorkspace(
        (ws) => ({
          ...ws,
          mealPlan: ws.mealPlan.map((m) => (ids.has(m.id) ? applyMealCellPatch(m, activeCell.colKey, sourceVal) : m)),
        }),
        `Coluna "${colDef.label}" preenchida em ${ids.size} linha(s).`,
      );
    } else {
      updateWorkspace(
        (ws) => ({
          ...ws,
          workouts: ws.workouts.map((w) => (ids.has(w.id) ? applyWorkoutCellPatch(w, activeCell.colKey, sourceVal) : w)),
        }),
        `Coluna "${colDef.label}" preenchida em ${ids.size} linha(s).`,
      );
    }
    flashFeedback(`Valor da célula ${formatCellRef(activeCell.colIndex, activeCell.rowIndex)} replicado em ${ids.size} linha(s).`);
  };

  const handleExportCsv = () => {
    const headers = columns.map((c) => c.label);
    const rowsData = visibleRows.map((row) =>
      columns.map((col) => {
        if (activeSheet === 'subtasks' && col.key === 'taskId') {
          return taskLabelMap.get(String((row as SubtaskItem).taskId)) || '';
        }
        return getCellDisplayValue(activeSheet, row, col.key);
      }),
    );
    const csv = serializeSheetToCsv(headers, rowsData);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `planilha-cronograma-${activeSheet}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    flashFeedback(`CSV exportado (${visibleRows.length} linhas).`);
  };

  const parsedImportTasks = useMemo(
    () => parseTasksFromTableText(pasteText, pillarNames[0] || 'Planejamento'),
    [pasteText, pillarNames],
  );

  const handleCommitImportTasks = () => {
    if (parsedImportTasks.length === 0) return;
    updateWorkspace(
      (ws) => ({ ...ws, tasks: [...parsedImportTasks, ...ws.tasks] }),
      `${parsedImportTasks.length} tarefa(s) importada(s) via planilha.`,
    );
    setActiveSheet('tasks');
    setShowImportModal(false);
    setPasteText('');
    flashFeedback(`${parsedImportTasks.length} tarefa(s) importada(s) para o Cronograma.`);
  };

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setPasteText(String(reader.result || ''));
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const toggleSort = (colKey: string) => {
    setSortState((prev) => {
      if (!prev || prev.columnKey !== colKey) return { columnKey: colKey, direction: 'asc' };
      if (prev.direction === 'asc') return { columnKey: colKey, direction: 'desc' };
      return null;
    });
  };

  const allVisibleSelected =
    visibleRows.length > 0 && visibleRows.every((r) => selectedRowIds.has(r.id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedRowIds(new Set());
    } else {
      setSelectedRowIds(new Set(visibleRows.map((r) => r.id)));
    }
  };

  const toggleRowSelection = (id: string) => {
    setSelectedRowIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const focusCellByCoord = (nextRowIdx: number, nextColIdx: number) => {
    if (nextRowIdx < 0 || nextRowIdx >= visibleRows.length) return;
    if (nextColIdx < 0 || nextColIdx >= columns.length) return;
    const targetRow = visibleRows[nextRowIdx];
    const targetCol = columns[nextColIdx];
    setActiveCell({
      rowId: targetRow.id,
      rowIndex: nextRowIdx,
      colKey: targetCol.key,
      colIndex: nextColIdx,
    });
    const el = document.querySelector<HTMLElement>(
      `[data-sheet-cell="${targetRow.id}::${targetCol.key}"]`,
    );
    el?.focus();
  };

  const activeRow = activeCell ? visibleRows.find((r) => r.id === activeCell.rowId) || null : null;
  const activeColDef: SpreadsheetColumnDef | null = activeCell
    ? columns.find((c) => c.key === activeCell.colKey) || null
    : null;
  const activeCellValue =
    activeRow && activeCell ? getCellDisplayValue(activeSheet, activeRow, activeCell.colKey) : '';

  const footerStats = useMemo(() => {
    if (activeSheet === 'tasks') {
      const list = visibleRows as TaskItem[];
      const avgProgress =
        list.length > 0 ? Math.round(list.reduce((acc, t) => acc + (t.progress || 0), 0) / list.length) : 0;
      const done = list.filter((t) => t.status === 'Concluído').length;
      return `${list.length} de ${activeWorkspace.tasks.length} tarefas · ${done} concluídas · Progresso médio ${avgProgress}%`;
    }
    if (activeSheet === 'subtasks') {
      const list = visibleRows as SubtaskItem[];
      const done = list.filter((s) => s.isCompleted).length;
      return `${list.length} de ${activeWorkspace.subtasks.length} subtarefas · ${done} concluídas`;
    }
    if (activeSheet === 'meals') {
      const list = visibleRows as MealItem[];
      const totalKcal = list.reduce((acc, m) => acc + computeMealTotalKcal(m), 0);
      return `${list.length} de ${activeWorkspace.mealPlan.length} refeições · Total exibido ${totalKcal.toLocaleString('pt-BR')} kcal`;
    }
    const list = visibleRows as WorkoutSession[];
    const totalMin = list.reduce((acc, w) => acc + (w.durationMin || 0), 0);
    return `${list.length} de ${activeWorkspace.workouts.length} treinos · Volume exibido ${totalMin} min`;
  }, [
    activeSheet,
    visibleRows,
    activeWorkspace.tasks.length,
    activeWorkspace.subtasks.length,
    activeWorkspace.mealPlan.length,
    activeWorkspace.workouts.length,
  ]);

  const sheetTabs: Array<{ id: SpreadsheetSheetId; label: string; count: number }> = [
    { id: 'tasks', label: 'Tarefas', count: activeWorkspace.tasks.length },
    { id: 'subtasks', label: 'Subtarefas', count: activeWorkspace.subtasks.length },
    { id: 'meals', label: 'Alimentação', count: activeWorkspace.mealPlan.length },
    { id: 'workouts', label: 'Exercícios', count: activeWorkspace.workouts.length },
  ];

  return (
    <section
      data-testid="schedule-spreadsheet-section"
      className={
        isFullscreen
          ? 'fixed inset-3 z-50 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl flex flex-col overflow-hidden'
          : 'rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col overflow-hidden'
      }
    >
      {/* Header & Top Toolbar */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-semibold text-base flex items-center gap-2 text-slate-900 dark:text-white">
              <Table2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Planilha do Cronograma e Tarefas
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Edição direta por célula sincronizada em tempo real com o Cronograma, Kanban, Gantt e PostgreSQL
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleAddRow}
              data-testid="sheet-add-row"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Nova Linha
            </button>
            <button
              type="button"
              onClick={() => setShowImportModal(true)}
              data-testid="sheet-open-import"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <ClipboardPaste className="w-3.5 h-3.5" /> Colar / Importar CSV
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              data-testid="sheet-export-csv"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Download className="w-3.5 h-3.5" /> Exportar CSV
            </button>
            <button
              type="button"
              onClick={() => setIsFullscreen((v) => !v)}
              data-testid="sheet-toggle-fullscreen"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              {isFullscreen ? 'Reduzir' : 'Tela Cheia'}
            </button>
          </div>
        </div>

        {/* Sheet Switcher + Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80" role="tablist" aria-label="Abas da planilha">
            {sheetTabs.map((tab) => {
              const active = activeSheet === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSwitchSheet(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 flex-1 justify-end min-w-[240px]">
            <div className="relative flex-1 max-w-xs min-w-[160px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filtrar na planilha..."
                aria-label="Filtrar na planilha"
                className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>

            {activeSheet === 'tasks' && (
              <>
                <select
                  aria-label="Filtrar por pilar"
                  value={pillarFilter}
                  onChange={(e) => setPillarFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                >
                  <option value="all">Todos os Pilares</option>
                  {pillarNames.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filtrar por status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                >
                  <option value="all">Todos os Status</option>
                  {TASK_STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </>
            )}

            {(activeSheet === 'meals' || activeSheet === 'workouts') && (
              <select
                aria-label="Filtrar por dia da semana"
                value={dayFilter}
                onChange={(e) => setDayFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              >
                <option value="all">Todos os Dias</option>
                {WEEKDAY_PT_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      </div>

      {/* Formula Bar & Selection Actions */}
      <div className="px-4 py-2 bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2 text-xs">
        <div className="flex items-center gap-2 flex-1 min-w-[260px]">
          <span
            data-testid="sheet-active-cell-ref"
            className="w-12 text-center py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-200 tabular-nums shrink-0"
          >
            {activeCell ? formatCellRef(activeCell.colIndex, activeCell.rowIndex) : '—'}
          </span>
          <span className="font-mono italic text-slate-400 select-none shrink-0">fx</span>
          {activeCell && activeRow && activeColDef && activeColDef.inputType !== 'readonly' && activeColDef.inputType !== 'checkbox' ? (
            <input
              type="text"
              aria-label="Barra de fórmula da célula ativa"
              data-testid="sheet-formula-input"
              value={String(activeCellValue ?? '')}
              onChange={(e) => commitCellChange(activeCell.rowId, activeCell.colKey, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  focusCellByCoord(activeCell.rowIndex + 1, activeCell.colIndex);
                }
              }}
              className="flex-1 px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          ) : (
            <span className="text-slate-500 dark:text-slate-400 truncate">
              {activeColDef
                ? `${activeColDef.label}: ${String(activeCellValue)}`
                : 'Clique em qualquer célula para editar diretamente ou use Tab / Enter para navegar'}
            </span>
          )}
        </div>

        {selectedRowIds.size > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pl-2 border-l border-slate-300 dark:border-slate-700">
            <span className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 mr-1">
              {selectedRowIds.size} sel.
            </span>

            {activeCell && activeColDef && activeColDef.inputType !== 'readonly' && (
              <button
                type="button"
                onClick={handleFillColumnSelected}
                title={`Replicar o valor da célula ativa (${activeColDef.label}) nas linhas marcadas`}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Copy className="w-3 h-3" /> Replicar {activeColDef.letter}
              </button>
            )}

            {(activeSheet === 'tasks' || activeSheet === 'subtasks' || activeSheet === 'workouts') && (
              <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
                <CalendarClock className="w-3 h-3 text-slate-500" />
                <input
                  type="number"
                  aria-label="Dias para deslocar"
                  value={shiftDaysInput}
                  onChange={(e) => setShiftDaysInput(Number(e.target.value))}
                  className="w-12 bg-transparent text-[11px] font-mono text-right focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleShiftSelectedDates(shiftDaysInput)}
                  className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-medium hover:bg-indigo-600 hover:text-white transition-colors"
                >
                  Deslocar d
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleDuplicateSelected}
              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <CopyPlus className="w-3 h-3" /> Duplicar
            </button>

            <button
              type="button"
              onClick={handleDeleteSelected}
              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-[11px] font-medium hover:bg-red-100 dark:hover:bg-red-900/50"
            >
              <Trash2 className="w-3 h-3" /> Excluir
            </button>
          </div>
        )}
      </div>

      {/* Spreadsheet Grid */}
      <div
        className={`overflow-auto relative bg-white dark:bg-slate-900 ${
          isFullscreen ? 'flex-1' : 'max-h-[540px]'
        }`}
      >
        <table className="w-max min-w-full border-collapse text-xs">
          <thead className="sticky top-0 z-20 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
            <tr>
              <th className="sticky left-0 z-30 w-16 bg-slate-100 dark:bg-slate-800 border-r border-b border-slate-300 dark:border-slate-700 px-2 py-2 text-center">
                <div className="flex items-center justify-center gap-1.5">
                  <input
                    type="checkbox"
                    aria-label="Selecionar todas as linhas visíveis"
                    checked={allVisibleSelected}
                    onChange={toggleSelectAll}
                    className="rounded border-slate-400"
                  />
                  <span className="font-mono text-[10px] text-slate-500">#</span>
                </div>
              </th>
              {columns.map((col) => {
                const isSorted = sortState?.columnKey === col.key;
                return (
                  <th
                    key={col.key}
                    className={`${col.widthClass} border-r border-b border-slate-300 dark:border-slate-700 p-0 text-left font-medium select-none`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className="w-full px-2 py-1.5 flex items-center justify-between gap-1 hover:bg-slate-200/70 dark:hover:bg-slate-700/60 transition-colors text-left"
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500">
                          {col.letter}
                        </span>
                        <span className="truncate font-semibold text-[11px]">{col.label}</span>
                      </span>
                      {isSorted ? (
                        sortState.direction === 'asc' ? (
                          <ArrowUp className="w-3 h-3 text-emerald-600 shrink-0" />
                        ) : (
                          <ArrowDown className="w-3 h-3 text-emerald-600 shrink-0" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-50 shrink-0" />
                      )}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {visibleRows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + 1}
                  className="py-12 text-center text-slate-500 dark:text-slate-400 text-xs"
                >
                  Nenhum registro encontrado para os filtros atuais. Clique em <strong>Nova Linha</strong> para criar.
                </td>
              </tr>
            ) : (
              visibleRows.map((row, rowIndex) => {
                const isRowSelected = selectedRowIds.has(row.id);
                return (
                  <tr
                    key={row.id}
                    className={
                      isRowSelected
                        ? 'bg-indigo-50/60 dark:bg-indigo-950/30'
                        : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/30'
                    }
                  >
                    {/* Sticky Row Gutter */}
                    <td
                      className={`sticky left-0 z-10 border-r border-b border-slate-200 dark:border-slate-800 px-2 py-1 text-center font-mono text-[11px] text-slate-500 tabular-nums ${
                        isRowSelected
                          ? 'bg-indigo-50 dark:bg-indigo-950/60'
                          : 'bg-slate-50 dark:bg-slate-900'
                      }`}
                    >
                      <div className="flex items-center justify-center gap-1.5">
                        <input
                          type="checkbox"
                          aria-label={`Selecionar linha ${rowIndex + 1}`}
                          checked={isRowSelected}
                          onChange={() => toggleRowSelection(row.id)}
                          className="rounded border-slate-400"
                        />
                        <span>{rowIndex + 1}</span>
                      </div>
                    </td>

                    {/* Data Cells */}
                    {columns.map((col, colIndex) => {
                      const val = getCellDisplayValue(activeSheet, row, col.key);
                      const isActive =
                        activeCell?.rowId === row.id && activeCell?.colKey === col.key;
                      const cellDataAttr = `${row.id}::${col.key}`;

                      const handleKeyNav = (e: React.KeyboardEvent) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          focusCellByCoord(rowIndex + (e.shiftKey ? -1 : 1), colIndex);
                        } else if (e.key === 'Tab') {
                          e.preventDefault();
                          focusCellByCoord(rowIndex, colIndex + (e.shiftKey ? -1 : 1));
                        }
                      };

                      return (
                        <td
                          key={col.key}
                          onClick={() =>
                            setActiveCell({
                              rowId: row.id,
                              rowIndex,
                              colKey: col.key,
                              colIndex,
                            })
                          }
                          className={`border-r border-b border-slate-200 dark:border-slate-800 p-0 align-middle ${
                            isActive ? 'ring-2 ring-inset ring-emerald-500 bg-emerald-50/25 dark:bg-emerald-950/20' : ''
                          }`}
                        >
                          {col.inputType === 'readonly' ? (
                            <div className="px-2 py-1.5 font-mono text-right text-slate-700 dark:text-slate-300 tabular-nums bg-slate-50/60 dark:bg-slate-950/40">
                              {String(val)}
                            </div>
                          ) : col.inputType === 'checkbox' ? (
                            <div className="flex items-center justify-center py-1.5">
                              <input
                                type="checkbox"
                                data-sheet-cell={cellDataAttr}
                                aria-label={`${col.label} linha ${rowIndex + 1}`}
                                checked={Boolean(val)}
                                onFocus={() =>
                                  setActiveCell({ rowId: row.id, rowIndex, colKey: col.key, colIndex })
                                }
                                onChange={(e) => commitCellChange(row.id, col.key, e.target.checked)}
                                onKeyDown={handleKeyNav}
                                className="rounded border-slate-400"
                              />
                            </div>
                          ) : col.inputType === 'select' ? (
                            <select
                              data-sheet-cell={cellDataAttr}
                              aria-label={`${col.label} linha ${rowIndex + 1}`}
                              value={String(val ?? '')}
                              onFocus={() =>
                                setActiveCell({ rowId: row.id, rowIndex, colKey: col.key, colIndex })
                              }
                              onChange={(e) => commitCellChange(row.id, col.key, e.target.value)}
                              onKeyDown={handleKeyNav}
                              className="w-full h-full px-2 py-1.5 bg-transparent text-xs text-slate-900 dark:text-slate-100 focus:outline-none truncate"
                            >
                              {col.key === 'taskId'
                                ? taskOptions.map((opt) => (
                                    <option key={opt.id} value={opt.id} className="bg-white dark:bg-slate-900">
                                      {opt.label}
                                    </option>
                                  ))
                                : (col.options || []).map((opt) => (
                                    <option key={opt} value={opt} className="bg-white dark:bg-slate-900">
                                      {opt}
                                    </option>
                                  ))}
                            </select>
                          ) : (
                            <input
                              type={col.inputType}
                              data-sheet-cell={cellDataAttr}
                              aria-label={`${col.label} linha ${rowIndex + 1}`}
                              value={String(val ?? '')}
                              min={col.min}
                              max={col.max}
                              step={col.step}
                              onFocus={() =>
                                setActiveCell({ rowId: row.id, rowIndex, colKey: col.key, colIndex })
                              }
                              onChange={(e) => commitCellChange(row.id, col.key, e.target.value)}
                              onKeyDown={handleKeyNav}
                              className={`w-full px-2 py-1.5 bg-transparent text-xs text-slate-900 dark:text-slate-100 focus:outline-none ${
                                col.align === 'right' || col.inputType === 'number' || col.inputType === 'date' || col.inputType === 'time'
                                  ? 'font-mono tabular-nums'
                                  : ''
                              } ${col.align === 'right' ? 'text-right' : ''}`}
                            />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Bottom Status Bar */}
      <div className="px-4 py-2 bg-slate-50 dark:bg-slate-950/80 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
        <span className="font-mono tabular-nums">{footerStats}</span>
        <div className="flex items-center gap-3">
          {feedback && (
            <span className="font-medium text-emerald-700 dark:text-emerald-400">{feedback}</span>
          )}
          <span className="hidden sm:inline text-slate-400">
            Tab: próxima coluna · Enter: próxima linha · Ctrl+Z: desfazer
          </span>
        </div>
      </div>

      {/* Paste / Import CSV Modal */}
      {showImportModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Importar ou colar tarefas via planilha"
        >
          <div className="w-full max-w-2xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                  Colar do Excel / Google Sheets ou Importar CSV
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Cole linhas separadas por TAB, ponto e vírgula ou vírgula (ex.: <code>Pilar, Título, Início, Término</code> ou CSV exportado da planilha)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                aria-label="Fechar janela de importação"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => csvFileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Carregar arquivo .CSV
              </button>
              <input
                ref={csvFileRef}
                type="file"
                accept=".csv,.tsv,.txt"
                onChange={handleCsvFileUpload}
                className="hidden"
              />
              <span className="text-xs font-mono text-slate-600 dark:text-slate-300">
                {parsedImportTasks.length} tarefa(s) pronta(s) para importar
              </span>
            </div>

            <textarea
              rows={8}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={'Pilar\tTítulo da Tarefa\t2027-01-10\t2027-01-15\nEstudo\tRevisar Eletromagnetismo ENEM\t2027-01-10\t2027-01-12\nEngenharia\tTeste de bancada do motor\t2027-01-13\t2027-01-18'}
              className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={parsedImportTasks.length === 0}
                onClick={handleCommitImportTasks}
                data-testid="sheet-confirm-import"
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold"
              >
                Importar {parsedImportTasks.length > 0 ? `(${parsedImportTasks.length})` : ''} para a Planilha
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
