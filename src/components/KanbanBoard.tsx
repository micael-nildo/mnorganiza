import React, { useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { AlertTriangle, CheckCircle2, Clock, Plus, Settings2, Trash2 } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { FolderLinkButton } from './FolderLinkButton';
import { calcSubtaskProgress, getEffectiveTaskProgress } from '../utils/mnLogic';
import { getPillarHex, type KanbanColumn, type TaskItem, type TaskStatus } from '../types/platform';

type SwimlaneMode = 'none' | 'pillar' | 'organization' | 'assignee' | 'priority';

const KanbanCardContent: React.FC<{
  task: TaskItem;
  pillarHex: string;
  subDone: number;
  subTotal: number;
  effectivePct: number;
  onOpen: () => void;
}> = ({ task, pillarHex, subDone, subTotal, effectivePct, onOpen }) => {
  const initials = (task.assigneeName || 'MN')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-xs hover:border-indigo-400 transition-colors overflow-hidden"
      style={{ borderLeftWidth: 4, borderLeftColor: pillarHex }}
    >
      <div className="p-3 space-y-2">
        <div className="flex items-center justify-between gap-2 text-[10px]">
          <span className="font-mono font-semibold text-slate-500">{task.eapCode} · {task.pillar}</span>
          {task.priority && (
            <span
              className={`px-1.5 py-0.5 rounded font-semibold ${
                task.priority === 'Alta'
                  ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                  : task.priority === 'Baixa'
                    ? 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
              }`}
            >
              {task.priority}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onOpen}
          className="block w-full text-left text-xs font-semibold text-slate-900 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 leading-snug"
        >
          {task.title}
        </button>

        {/* Subtask / progress mini bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono tabular-nums">
            <span>
              {subTotal > 0 ? (
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                  <CheckCircle2 className="w-3 h-3" /> {subDone}/{subTotal}
                </span>
              ) : (
                <span>Progresso</span>
              )}
            </span>
            <span>{effectivePct}%</span>
          </div>
          <div className="h-1 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div className="h-full rounded-full" style={{ width: `${effectivePct}%`, backgroundColor: pillarHex }} />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-mono tabular-nums truncate">
            <Clock className="w-3 h-3 shrink-0" />
            <span>{task.endDate.slice(5)} {task.startTime}</span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {task.folderUrl && <FolderLinkButton url={task.folderUrl} compact />}
            <span
              title={task.assigneeName}
              className="w-5 h-5 rounded-full bg-slate-900 dark:bg-slate-700 text-white text-[9px] font-bold flex items-center justify-center"
            >
              {initials}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

const SortableKanbanCard: React.FC<{
  task: TaskItem;
  pillarHex: string;
  subDone: number;
  subTotal: number;
  effectivePct: number;
  onOpen: () => void;
}> = (props) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: props.task.id,
  });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.35 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing">
      <KanbanCardContent {...props} />
    </div>
  );
};

const DroppableCell: React.FC<{
  id: string;
  children: React.ReactNode;
  className?: string;
}> = ({ id, children, className }) => {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div
      ref={setNodeRef}
      className={`${className || ''} ${isOver ? 'ring-2 ring-indigo-500/60 bg-indigo-50/40 dark:bg-indigo-950/20' : ''} transition-colors`}
    >
      {children}
    </div>
  );
};

interface KanbanBoardProps {
  tasks: TaskItem[];
  onOpenTask: (task: TaskItem) => void;
  onCreateTaskInColumn: (status: TaskStatus, columnId: string) => void;
}

export const KanbanBoard: React.FC<KanbanBoardProps> = ({ tasks, onOpenTask, onCreateTaskInColumn }) => {
  const { activeWorkspace, updateWorkspace } = usePlatform();
  const [swimlane, setSwimlane] = useState<SwimlaneMode>('none');
  const [autoComplete100, setAutoComplete100] = useState(true);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [columnsEditorOpen, setColumnsEditorOpen] = useState(false);
  const [newColTitle, setNewColTitle] = useState('');
  const [newColWip, setNewColWip] = useState<string>('');
  const [newColColor, setNewColColor] = useState('#4F46E5');

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const columns = useMemo(
    () => [...activeWorkspace.kanbanColumns].sort((a, b) => a.orderIndex - b.orderIndex),
    [activeWorkspace.kanbanColumns],
  );

  const getColumnForTask = (task: TaskItem): KanbanColumn => {
    return (
      columns.find((c) => c.id === task.kanbanColumnId) ||
      columns.find((c) => c.statusValue === task.status) ||
      columns[0]
    );
  };

  const laneKeys = useMemo(() => {
    if (swimlane === 'none') return ['Todas'];
    if (swimlane === 'pillar') {
      return activeWorkspace.pillars.filter((p) => !p.isArchived).map((p) => p.name);
    }
    if (swimlane === 'priority') return ['Alta', 'Média', 'Baixa'];
    if (swimlane === 'assignee') {
      return Array.from(new Set(['Micael Nildo', ...tasks.map((t) => t.assigneeName || 'Micael Nildo')]));
    }
    return Array.from(new Set(['Geral', ...tasks.map((t) => t.organizationName || 'Geral')]));
  }, [swimlane, activeWorkspace.pillars, tasks]);

  const getTaskLane = (task: TaskItem): string => {
    if (swimlane === 'none') return 'Todas';
    if (swimlane === 'pillar') return task.pillar;
    if (swimlane === 'priority') return task.priority || 'Média';
    if (swimlane === 'assignee') return task.assigneeName || 'Micael Nildo';
    return task.organizationName || 'Geral';
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDragId(null);
    const { active, over } = event;
    if (!over) return;

    const draggedTask = activeWorkspace.tasks.find((t) => t.id === active.id);
    if (!draggedTask) return;

    const overId = String(over.id);
    let targetColId = getColumnForTask(draggedTask).id;
    let targetLane = getTaskLane(draggedTask);
    let targetOrder = draggedTask.kanbanOrder ?? 1000;

    if (overId.startsWith('cell::')) {
      const [, laneKey, colId] = overId.split('::');
      targetLane = laneKey;
      targetColId = colId;
      targetOrder = Date.now() % 100000;
    } else {
      const overTask = activeWorkspace.tasks.find((t) => t.id === overId);
      if (overTask) {
        targetColId = getColumnForTask(overTask).id;
        targetLane = getTaskLane(overTask);
        targetOrder = (overTask.kanbanOrder ?? 1000) - 1;
      }
    }

    const targetCol = columns.find((c) => c.id === targetColId) || columns[0];
    const patch: Partial<TaskItem> = {
      kanbanColumnId: targetCol.id,
      status: targetCol.statusValue,
      kanbanOrder: targetOrder,
    };

    if (autoComplete100 && targetCol.statusValue === 'Concluído') {
      patch.progress = 100;
    }
    if (swimlane === 'pillar' && targetLane) patch.pillar = targetLane;
    if (swimlane === 'priority' && (targetLane === 'Alta' || targetLane === 'Média' || targetLane === 'Baixa')) {
      patch.priority = targetLane;
    }
    if (swimlane === 'assignee' && targetLane) patch.assigneeName = targetLane;
    if (swimlane === 'organization' && targetLane) {
      patch.organizationName = targetLane === 'Geral' ? '' : targetLane;
    }

    updateWorkspace(
      (ws) => ({
        ...ws,
        tasks: ws.tasks.map((t) => (t.id === draggedTask.id ? { ...t, ...patch } : t)),
      }),
      `Card "${draggedTask.title}" movido para ${targetCol.title}.`,
    );
  };

  const activeTask = activeDragId ? tasks.find((t) => t.id === activeDragId) || null : null;

  return (
    <div className="space-y-4">
      {/* Kanban Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">Raias (Swimlanes):</span>
            <select
              aria-label="Agrupar raias Kanban"
              value={swimlane}
              onChange={(e) => setSwimlane(e.target.value as SwimlaneMode)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-medium"
            >
              <option value="none">Nenhuma (Quadro Clássico)</option>
              <option value="pillar">Por Pilar</option>
              <option value="organization">Por Organização / Projeto</option>
              <option value="assignee">Por Responsável</option>
              <option value="priority">Por Prioridade</option>
            </select>
          </div>

          <label className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={autoComplete100}
              onChange={(e) => setAutoComplete100(e.target.checked)}
              className="rounded border-slate-300"
            />
            Auto-100% em Concluído
          </label>
        </div>

        <button
          type="button"
          onClick={() => setColumnsEditorOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium"
        >
          <Settings2 className="w-3.5 h-3.5" />
          Colunas & Limite WIP
        </button>
      </div>

      {/* Column Customization Panel */}
      {columnsEditorOpen && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3 text-xs">
          <div className="font-semibold text-sm">Personalizar Colunas do Kanban</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {columns.map((col) => (
              <div key={col.id} className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 dark:border-slate-800">
                <input
                  type="color"
                  value={col.colorHex}
                  onChange={(e) =>
                    updateWorkspace((ws) => ({
                      ...ws,
                      kanbanColumns: ws.kanbanColumns.map((c) => (c.id === col.id ? { ...c, colorHex: e.target.value } : c)),
                    }))
                  }
                  className="w-6 h-6 rounded border-0 cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  value={col.title}
                  onChange={(e) =>
                    updateWorkspace((ws) => ({
                      ...ws,
                      kanbanColumns: ws.kanbanColumns.map((c) => (c.id === col.id ? { ...c, title: e.target.value } : c)),
                    }))
                  }
                  className="flex-1 min-w-0 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-transparent"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="WIP"
                  value={col.wipLimit ?? ''}
                  onChange={(e) => {
                    const val = e.target.value === '' ? null : Math.max(1, Number(e.target.value));
                    updateWorkspace((ws) => ({
                      ...ws,
                      kanbanColumns: ws.kanbanColumns.map((c) => (c.id === col.id ? { ...c, wipLimit: val } : c)),
                    }));
                  }}
                  className="w-14 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-transparent font-mono"
                  title="Limite WIP"
                />
                {columns.length > 2 && (
                  <button
                    type="button"
                    onClick={() =>
                      updateWorkspace((ws) => ({
                        ...ws,
                        kanbanColumns: ws.kanbanColumns.filter((c) => c.id !== col.id),
                      }))
                    }
                    className="text-slate-400 hover:text-red-600"
                    aria-label={`Remover coluna ${col.title}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newColTitle.trim()) return;
              const col: KanbanColumn = {
                id: `col-${Date.now()}`,
                title: newColTitle.trim(),
                statusValue: 'Em andamento',
                colorHex: newColColor,
                wipLimit: newColWip ? Number(newColWip) : null,
                orderIndex: columns.length,
              };
              updateWorkspace((ws) => ({ ...ws, kanbanColumns: [...ws.kanbanColumns, col] }));
              setNewColTitle('');
              setNewColWip('');
            }}
            className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800"
          >
            <input type="color" value={newColColor} onChange={(e) => setNewColColor(e.target.value)} className="w-7 h-7 rounded cursor-pointer" />
            <input type="text" value={newColTitle} onChange={(e) => setNewColTitle(e.target.value)} placeholder="Nova coluna..." className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            <input type="number" value={newColWip} onChange={(e) => setNewColWip(e.target.value)} placeholder="Limite WIP (opc.)" className="w-32 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
            <button type="submit" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium">
              <Plus className="w-3.5 h-3.5" /> Nova Coluna
            </button>
          </form>
        </div>
      )}

      {/* Drag-and-Drop Board */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="space-y-4 overflow-x-auto pb-4">
          {laneKeys.map((laneKey) => (
            <div key={laneKey} className="space-y-2 min-w-[1120px]">
              {swimlane !== 'none' && (
                <div className="flex items-center gap-2 px-1 text-xs font-bold text-slate-700 dark:text-slate-200">
                  {swimlane === 'pillar' && (
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: getPillarHex(laneKey, activeWorkspace.pillars) }}
                    />
                  )}
                  <span>{laneKey}</span>
                  <span className="font-mono text-slate-400 font-normal">
                    ({tasks.filter((t) => getTaskLane(t) === laneKey).length})
                  </span>
                </div>
              )}

              <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(220px, 1fr))` }}>
                {columns.map((col) => {
                  const colTasks = tasks
                    .filter((t) => getColumnForTask(t).id === col.id && getTaskLane(t) === laneKey)
                    .sort((a, b) => (a.kanbanOrder ?? 0) - (b.kanbanOrder ?? 0));
                  const totalInCol = tasks.filter((t) => getColumnForTask(t).id === col.id).length;
                  const wipExceeded = col.wipLimit !== null && totalInCol > col.wipLimit;

                  return (
                    <DroppableCell
                      key={`${laneKey}-${col.id}`}
                      id={`cell::${laneKey}::${col.id}`}
                      className={`rounded-xl border p-2.5 flex flex-col gap-2 min-h-[220px] ${
                        wipExceeded
                          ? 'border-red-400 dark:border-red-700 bg-red-50/40 dark:bg-red-950/20'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 px-1 pb-1.5 border-b border-slate-200/80 dark:border-slate-800">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: col.colorHex }} />
                          <span className="text-xs font-bold truncate">{col.title}</span>
                          <span className="font-mono text-[11px] text-slate-500">
                            {colTasks.length}{col.wipLimit ? `/${col.wipLimit}` : ''}
                          </span>
                          {wipExceeded && (
                            <span title={`Limite WIP (${col.wipLimit}) excedido!`}>
                              <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onCreateTaskInColumn(col.statusValue, col.id)}
                          aria-label={`Nova tarefa em ${col.title}`}
                          className="p-0.5 rounded text-slate-400 hover:text-slate-900 dark:hover:text-white"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <SortableContext items={colTasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
                        <div className="space-y-2 flex-1">
                          {colTasks.map((t) => {
                            const sub = calcSubtaskProgress(activeWorkspace.subtasks, t.id);
                            return (
                              <SortableKanbanCard
                                key={t.id}
                                task={t}
                                pillarHex={getPillarHex(t.pillar, activeWorkspace.pillars)}
                                subDone={sub.done}
                                subTotal={sub.total}
                                effectivePct={getEffectiveTaskProgress(t, activeWorkspace.subtasks)}
                                onOpen={() => onOpenTask(t)}
                              />
                            );
                          })}
                        </div>
                      </SortableContext>
                    </DroppableCell>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <DragOverlay>
          {activeTask ? (
            <div className="w-60 rotate-1 shadow-2xl">
              <KanbanCardContent
                task={activeTask}
                pillarHex={getPillarHex(activeTask.pillar, activeWorkspace.pillars)}
                subDone={calcSubtaskProgress(activeWorkspace.subtasks, activeTask.id).done}
                subTotal={calcSubtaskProgress(activeWorkspace.subtasks, activeTask.id).total}
                effectivePct={getEffectiveTaskProgress(activeTask, activeWorkspace.subtasks)}
                onOpen={() => {}}
              />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
};
