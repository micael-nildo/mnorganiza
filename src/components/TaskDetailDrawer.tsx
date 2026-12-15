import React, { useMemo, useState } from 'react';
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowUpRight,
  Check,
  Edit3,
  FolderOpen,
  GripVertical,
  Link2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { FolderLinkButton } from './FolderLinkButton';
import {
  calcSubtaskProgress,
  filterSubtasks,
  getEffectiveTaskProgress,
  type SubtaskStatusFilter,
} from '../utils/mnLogic';
import type { PillarName, SubtaskItem, TaskDependency, TaskExtraLink, TaskItem, TaskStatus } from '../types/platform';

const STATUSES: TaskStatus[] = ['Backlog', 'Não iniciado', 'Em andamento', 'Em revisão', 'Concluído'];

const SortableSubtaskRow: React.FC<{
  sub: SubtaskItem;
  teamNames: string[];
  disableDrag?: boolean;
  onToggle: () => void;
  onSaveEdit: (patch: Partial<SubtaskItem>) => void;
  onPromote: () => void;
  onDelete: () => void;
}> = ({ sub, teamNames, disableDrag, onToggle, onSaveEdit, onPromote, onDelete }) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: sub.id,
    disabled: disableDrag,
  });
  const style = { transform: CSS.Transform.toString(transform), transition };

  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(sub.title);
  const [editStartDate, setEditStartDate] = useState(sub.startDate || '');
  const [editEndDate, setEditEndDate] = useState(sub.endDate || sub.dueDate || '');
  const [editStartTime, setEditStartTime] = useState(sub.startTime || '');
  const [editEndTime, setEditEndTime] = useState(sub.endTime || sub.dueTime || '');
  const [editAssignee, setEditAssignee] = useState(sub.assigneeName || 'Micael Nildo');
  const [editFolderUrl, setEditFolderUrl] = useState(sub.folderUrl || '');
  const [editError, setEditError] = useState('');

  const openEdit = () => {
    setEditTitle(sub.title);
    setEditStartDate(sub.startDate || '');
    setEditEndDate(sub.endDate || sub.dueDate || '');
    setEditStartTime(sub.startTime || '');
    setEditEndTime(sub.endTime || sub.dueTime || '');
    setEditAssignee(sub.assigneeName || 'Micael Nildo');
    setEditFolderUrl(sub.folderUrl || '');
    setEditError('');
    setIsEditing(true);
  };

  const commitEdit = () => {
    const trimmed = editTitle.trim();
    if (!trimmed) {
      setEditError('Informe o título da subtarefa.');
      return;
    }
    if (editStartDate && editEndDate && editEndDate < editStartDate) {
      setEditError('A data fim deve ser igual ou posterior à data início.');
      return;
    }
    onSaveEdit({
      title: trimmed,
      startDate: editStartDate,
      endDate: editEndDate,
      dueDate: editEndDate,
      startTime: editStartTime,
      endTime: editEndTime,
      dueTime: editEndTime,
      assigneeName: editAssignee,
      folderUrl: editFolderUrl.trim(),
    });
    setEditError('');
    setIsEditing(false);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-lg border p-2.5 space-y-2 transition-colors ${
        isEditing
          ? 'border-indigo-400 dark:border-indigo-600 bg-indigo-50/40 dark:bg-indigo-950/30'
          : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60'
      }`}
    >
      {!isEditing ? (
        <>
          <div className="flex items-start gap-2">
            {!disableDrag && (
              <button
                type="button"
                {...attributes}
                {...listeners}
                aria-label={`Reordenar subtarefa ${sub.title}`}
                className="mt-0.5 text-slate-400 hover:text-slate-600 cursor-grab active:cursor-grabbing shrink-0"
              >
                <GripVertical className="w-3.5 h-3.5" />
              </button>
            )}
            <input
              type="checkbox"
              checked={sub.isCompleted}
              onChange={onToggle}
              aria-label={`Concluir subtarefa ${sub.title}`}
              className="mt-0.5 rounded border-slate-300 shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div
                className={`text-xs break-words ${
                  sub.isCompleted ? 'line-through text-slate-400' : 'text-slate-900 dark:text-slate-100 font-medium'
                }`}
              >
                {sub.title}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                <span className="font-mono">
                  {sub.startDate || '—'} → {sub.endDate || sub.dueDate || '—'}
                </span>
                <span className="font-mono">
                  {sub.startTime || '—'}–{sub.endTime || sub.dueTime || '—'}
                </span>
                <span>{sub.assigneeName}</span>
                {sub.folderUrl && <FolderLinkButton url={sub.folderUrl} compact />}
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={openEdit}
                aria-label={`Editar subtarefa ${sub.title}`}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px] font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-400 hover:text-indigo-600"
              >
                <Edit3 className="w-3 h-3" />
                Editar
              </button>
              <button
                type="button"
                onClick={onPromote}
                title="Converter em Tarefa Principal"
                className="px-1.5 py-1 rounded border border-indigo-200 dark:border-indigo-800 text-[10px] font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 whitespace-nowrap"
              >
                <ArrowUpRight className="w-3 h-3 inline mr-0.5" />
                Promover
              </button>
              <button
                type="button"
                onClick={onDelete}
                aria-label={`Excluir subtarefa ${sub.title}`}
                className="p-1 text-slate-400 hover:text-red-600"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="space-y-2.5 text-[11px]">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-indigo-700 dark:text-indigo-300">Editando subtarefa</span>
            {editError && <span className="text-red-600 font-medium">{editError}</span>}
          </div>
          <div>
            <label className="block text-[10px] text-slate-500 mb-0.5">Título da subtarefa *</label>
            <input
              type="text"
              aria-label="Editar título da subtarefa"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commitEdit();
                }
              }}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div>
              <label className="block text-[10px] text-slate-500 mb-0.5">Data início</label>
              <input
                type="date"
                aria-label="Editar data início subtarefa"
                value={editStartDate}
                onChange={(e) => setEditStartDate(e.target.value)}
                className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-500 mb-0.5">Data fim</label>
              <input
                type="date"
                aria-label="Editar data fim subtarefa"
                value={editEndDate}
                onChange={(e) => setEditEndDate(e.target.value)}
                className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-500 mb-0.5">Hora início</label>
              <input
                type="time"
                aria-label="Editar hora início subtarefa"
                value={editStartTime}
                onChange={(e) => setEditStartTime(e.target.value)}
                className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-500 mb-0.5">Hora fim</label>
              <input
                type="time"
                aria-label="Editar hora fim subtarefa"
                value={editEndTime}
                onChange={(e) => setEditEndTime(e.target.value)}
                className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] text-slate-500 mb-0.5">Responsável</label>
              <select
                aria-label="Editar responsável subtarefa"
                value={editAssignee}
                onChange={(e) => setEditAssignee(e.target.value)}
                className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                {teamNames.map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-slate-500 mb-0.5">Link da pasta</label>
              <input
                type="url"
                aria-label="Editar link pasta subtarefa"
                value={editFolderUrl}
                onChange={(e) => setEditFolderUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
                className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-medium"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={commitEdit}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
            >
              <Check className="w-3 h-3" />
              Salvar subtarefa
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

interface TaskDetailDrawerProps {
  open: boolean;
  task: TaskItem | null;
  onClose: () => void;
}

export const TaskDetailDrawer: React.FC<TaskDetailDrawerProps> = ({ open, task, onClose }) => {
  const { activeWorkspace, updateWorkspace } = usePlatform();
  const [draft, setDraft] = useState<TaskItem | null>(task);
  const [formError, setFormError] = useState('');
  const [newSubTitle, setNewSubTitle] = useState('');
  const [newSubStartDate, setNewSubStartDate] = useState('');
  const [newSubEndDate, setNewSubEndDate] = useState('');
  const [newSubStartTime, setNewSubStartTime] = useState('08:00');
  const [newSubEndTime, setNewSubEndTime] = useState('10:00');
  const [subSearch, setSubSearch] = useState('');
  const [subStatusFilter, setSubStatusFilter] = useState<SubtaskStatusFilter>('all');
  const [subAssigneeFilter, setSubAssigneeFilter] = useState('Todos');
  const [newLinkLabel, setNewLinkLabel] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [newDepTargetId, setNewDepTargetId] = useState('');
  const [newDepType, setNewDepType] = useState<TaskDependency['type']>('FS');

  React.useEffect(() => {
    setDraft(task ? { ...task } : null);
    setNewSubStartDate(task?.startDate || '');
    setNewSubEndDate(task?.endDate || '');
    setNewSubStartTime(task?.startTime || '08:00');
    setNewSubEndTime(task?.endTime || '10:00');
    setSubSearch('');
    setSubStatusFilter('all');
    setSubAssigneeFilter('Todos');
    setFormError('');
  }, [task]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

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

  const taskSubtasks = useMemo(
    () =>
      draft?.id
        ? activeWorkspace.subtasks
            .filter((s) => s.taskId === draft.id)
            .sort((a, b) => a.orderIndex - b.orderIndex)
        : [],
    [activeWorkspace.subtasks, draft?.id],
  );

  const hasSubFilters = Boolean(subSearch.trim() || subStatusFilter !== 'all' || subAssigneeFilter !== 'Todos');

  const filteredTaskSubtasks = useMemo(
    () =>
      filterSubtasks(taskSubtasks, tasksById, {
        search: subSearch,
        status: subStatusFilter,
        assignee: subAssigneeFilter,
      }),
    [taskSubtasks, tasksById, subSearch, subStatusFilter, subAssigneeFilter],
  );

  if (!open || !draft) return null;

  const subProgress = draft.id ? calcSubtaskProgress(activeWorkspace.subtasks, draft.id) : { done: 0, total: 0, pct: null };
  const effectivePct = getEffectiveTaskProgress(draft, activeWorkspace.subtasks);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim()) {
      setFormError('Informe o título da tarefa.');
      return;
    }
    if (draft.endDate < draft.startDate) {
      setFormError('A data final deve ser igual ou posterior à data inicial.');
      return;
    }

    const colMatch = activeWorkspace.kanbanColumns.find((c) => c.statusValue === draft.status);
    const finalTask: TaskItem = {
      ...draft,
      kanbanColumnId: colMatch?.id || draft.kanbanColumnId || 'todo',
    };

    if (draft.id) {
      updateWorkspace(
        (ws) => ({
          ...ws,
          tasks: ws.tasks.map((t) => (t.id === draft.id ? finalTask : t)),
        }),
        `Tarefa "${draft.title}" atualizada.`,
      );
    } else {
      const created: TaskItem = {
        ...finalTask,
        id: `task-${Date.now()}`,
        kanbanOrder: 1000,
        isTemplateSeed: false,
      };
      updateWorkspace(
        (ws) => ({
          ...ws,
          tasks: [created, ...ws.tasks],
        }),
        `Tarefa "${created.title}" criada.`,
      );
    }
    onClose();
  };

  const handleAddSubtask = () => {
    if (!newSubTitle.trim() || !draft.id) return;
    const sDate = newSubStartDate || draft.startDate;
    const eDate = newSubEndDate || draft.endDate;
    const sTime = newSubStartTime || draft.startTime || '08:00';
    const eTime = newSubEndTime || draft.endTime || '10:00';
    const item: SubtaskItem = {
      id: `sub-${Date.now()}`,
      taskId: draft.id,
      title: newSubTitle.trim(),
      isCompleted: false,
      assigneeName: draft.assigneeName || 'Micael Nildo',
      startDate: sDate,
      endDate: eDate,
      startTime: sTime,
      endTime: eTime,
      dueDate: eDate,
      dueTime: eTime,
      orderIndex: taskSubtasks.length,
    };
    updateWorkspace((ws) => ({
      ...ws,
      subtasks: [...ws.subtasks, item],
    }));
    setNewSubTitle('');
  };

  const handleSubtaskDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id || !draft.id) return;
    const oldIdx = taskSubtasks.findIndex((s) => s.id === active.id);
    const newIdx = taskSubtasks.findIndex((s) => s.id === over.id);
    if (oldIdx < 0 || newIdx < 0) return;
    const reordered = arrayMove(taskSubtasks, oldIdx, newIdx).map((s, idx) => ({ ...s, orderIndex: idx }));
    updateWorkspace((ws) => ({
      ...ws,
      subtasks: [...ws.subtasks.filter((s) => s.taskId !== draft.id), ...reordered],
    }));
  };

  const handlePromoteSubtask = (sub: SubtaskItem) => {
    const newTask: TaskItem = {
      id: `task-${Date.now()}`,
      eapCode: `${draft.eapCode}.${taskSubtasks.findIndex((s) => s.id === sub.id) + 1}`,
      pillar: draft.pillar,
      subtopic: draft.subtopic,
      title: sub.title,
      description: `Promovida de subtarefa de "${draft.title}"`,
      startDate: sub.startDate || sub.dueDate || draft.startDate,
      endDate: sub.endDate || sub.dueDate || draft.endDate,
      startTime: sub.startTime || draft.startTime,
      endTime: sub.endTime || sub.dueTime || draft.endTime,
      status: sub.isCompleted ? 'Concluído' : 'Não iniciado',
      progress: sub.isCompleted ? 100 : 0,
      progressMode: 'auto',
      priority: draft.priority || 'Média',
      organizationName: draft.organizationName,
      folderUrl: sub.folderUrl || draft.folderUrl,
      kanbanColumnId: sub.isCompleted ? 'done' : 'todo',
      kanbanOrder: 500,
      assigneeName: sub.assigneeName || draft.assigneeName,
      deliverableCode: '',
      dependencyCode: draft.eapCode,
      tags: [...draft.tags],
      isTemplateSeed: false,
    };
    updateWorkspace(
      (ws) => ({
        ...ws,
        tasks: [newTask, ...ws.tasks],
        subtasks: ws.subtasks.filter((s) => s.id !== sub.id),
      }),
      `Subtarefa "${sub.title}" convertida em Tarefa Principal.`,
    );
  };

  const handleAddExtraLink = () => {
    if (!newLinkUrl.trim()) return;
    const extra: TaskExtraLink = {
      id: `lnk-${Date.now()}`,
      label: newLinkLabel.trim() || 'Link complementar',
      url: newLinkUrl.trim(),
    };
    setDraft({ ...draft, extraLinks: [...(draft.extraLinks || []), extra] });
    setNewLinkLabel('');
    setNewLinkUrl('');
  };

  const handleAddDependency = () => {
    if (!newDepTargetId) return;
    const exists = (draft.dependencies || []).some((d) => d.targetTaskId === newDepTargetId);
    if (exists) return;
    const target = activeWorkspace.tasks.find((t) => t.id === newDepTargetId);
    setDraft({
      ...draft,
      dependencyCode: target?.eapCode || draft.dependencyCode,
      dependencies: [...(draft.dependencies || []), { targetTaskId: newDepTargetId, type: newDepType }],
    });
    setNewDepTargetId('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 flex justify-end" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full overflow-y-auto p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              {draft.id ? 'Detalhes & Subtarefas da Tarefa' : 'Nova Tarefa no Cronograma MN'}
            </h3>
            <p className="text-xs text-slate-500">
              Links de pasta, checklist de subtarefas com progresso automático e dependências
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fechar painel" className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {formError && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
            {formError}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-medium mb-1">ID (EAP)</label>
              <input
                type="text"
                value={draft.eapCode}
                onChange={(e) => setDraft({ ...draft, eapCode: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Pilar</label>
              <select
                value={draft.pillar}
                onChange={(e) => setDraft({ ...draft, pillar: e.target.value as PillarName })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {activePillars.map((p) => (
                  <option key={p.id} value={p.name}>{p.code} · {p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Prioridade</label>
              <select
                value={draft.priority || 'Média'}
                onChange={(e) => setDraft({ ...draft, priority: e.target.value as TaskItem['priority'] })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="Alta">Alta</option>
                <option value="Média">Média</option>
                <option value="Baixa">Baixa</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-medium mb-1">Título da Tarefa *</label>
            <input
              type="text"
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              placeholder="Ex.: Simulação CFD da asa no XFLR5"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-medium mb-1">Subtópico / Produto</label>
              <input
                type="text"
                value={draft.subtopic}
                onChange={(e) => setDraft({ ...draft, subtopic: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Organização / Projeto</label>
              <select
                value={draft.organizationName || ''}
                onChange={(e) => setDraft({ ...draft, organizationName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="">Pessoal / Geral</option>
                {activeWorkspace.organizations.map((o) => (
                  <option key={o.id} value={o.name}>{o.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Responsável</label>
              <select
                value={draft.assigneeName}
                onChange={(e) => setDraft({ ...draft, assigneeName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {teamNames.map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block font-medium mb-1">Início</label>
              <input type="date" value={draft.startDate} onChange={(e) => setDraft({ ...draft, startDate: e.target.value })} className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
            </div>
            <div>
              <label className="block font-medium mb-1">Fim</label>
              <input type="date" value={draft.endDate} onChange={(e) => setDraft({ ...draft, endDate: e.target.value })} className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
            </div>
            <div>
              <label className="block font-medium mb-1">Hora Início</label>
              <input type="time" value={draft.startTime} onChange={(e) => setDraft({ ...draft, startTime: e.target.value })} className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
            </div>
            <div>
              <label className="block font-medium mb-1">Hora Fim</label>
              <input type="time" value={draft.endTime} onChange={(e) => setDraft({ ...draft, endTime: e.target.value })} className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
            </div>
          </div>

          {/* Status & Hybrid Progress */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div>
              <label className="block font-medium mb-1">Status</label>
              <select
                value={draft.status}
                onChange={(e) => {
                  const st = e.target.value as TaskStatus;
                  setDraft({ ...draft, status: st, progress: st === 'Concluído' ? 100 : draft.progress });
                }}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Modo de Progresso</label>
              <select
                value={draft.progressMode || 'auto'}
                onChange={(e) => setDraft({ ...draft, progressMode: e.target.value as 'auto' | 'manual' })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="auto">Automático (Subtarefas)</option>
                <option value="manual">Manual</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">
                Progresso ({effectivePct}%)
              </label>
              <input
                type="range"
                min={0}
                max={100}
                disabled={subProgress.total > 0 && draft.progressMode !== 'manual'}
                value={effectivePct}
                onChange={(e) => setDraft({ ...draft, progress: Number(e.target.value), progressMode: 'manual' })}
                className="w-full mt-2 accent-indigo-600"
              />
            </div>
          </div>

          {/* Folder Link + Extra Links */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                <FolderOpen className="w-4 h-4 text-indigo-600" />
                Pasta de Arquivos & Links da Tarefa
              </div>
              {draft.folderUrl && <FolderLinkButton url={draft.folderUrl} />}
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">
                Link principal da pasta (Google Drive, OneDrive, Dropbox, GitHub, Figma, Notion ou caminho local)
              </label>
              <input
                type="text"
                value={draft.folderUrl || ''}
                onChange={(e) => setDraft({ ...draft, folderUrl: e.target.value })}
                placeholder="https://drive.google.com/drive/folders/..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
              />
            </div>

            {/* Extra links list */}
            {(draft.extraLinks || []).length > 0 && (
              <div className="space-y-1.5">
                {(draft.extraLinks || []).map((lnk) => (
                  <div key={lnk.id} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <span className="font-medium truncate">{lnk.label}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <FolderLinkButton url={lnk.url} compact />
                      <button
                        type="button"
                        onClick={() => setDraft({ ...draft, extraLinks: (draft.extraLinks || []).filter((x) => x.id !== lnk.id) })}
                        className="text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-5 gap-2">
              <input
                type="text"
                value={newLinkLabel}
                onChange={(e) => setNewLinkLabel(e.target.value)}
                placeholder="Rótulo extra..."
                className="col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="text"
                value={newLinkUrl}
                onChange={(e) => setNewLinkUrl(e.target.value)}
                placeholder="https://..."
                className="col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
              />
              <button
                type="button"
                onClick={handleAddExtraLink}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium"
              >
                <Link2 className="w-3 h-3" /> Add
              </button>
            </div>
          </div>

          {/* Subtasks Manager (available for saved tasks) */}
          {draft.id && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-semibold text-slate-900 dark:text-white">
                  Subtarefas ({subProgress.done}/{subProgress.total})
                </div>
                {subProgress.total > 0 && (
                  <span className="font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                    {subProgress.pct}% concluído
                  </span>
                )}
              </div>

              <div className="space-y-2 p-2.5 rounded-lg bg-slate-50/70 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newSubTitle}
                    onChange={(e) => setNewSubTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddSubtask();
                      }
                    }}
                    placeholder="Nova subtarefa (pressione Enter para adicionar)..."
                    className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <button
                    type="button"
                    onClick={handleAddSubtask}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-medium whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-0.5">Data início</label>
                    <input
                      type="date"
                      value={newSubStartDate}
                      onChange={(e) => setNewSubStartDate(e.target.value)}
                      className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-0.5">Data fim</label>
                    <input
                      type="date"
                      value={newSubEndDate}
                      onChange={(e) => setNewSubEndDate(e.target.value)}
                      className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-0.5">Hora início</label>
                    <input
                      type="time"
                      value={newSubStartTime}
                      onChange={(e) => setNewSubStartTime(e.target.value)}
                      className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-0.5">Hora fim</label>
                    <input
                      type="time"
                      value={newSubEndTime}
                      onChange={(e) => setNewSubEndTime(e.target.value)}
                      className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Filter Subtasks Bar */}
              {taskSubtasks.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 p-2 rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-[11px]">
                  <div className="relative flex-1 min-w-[140px]">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      aria-label="Filtrar subtarefas da tarefa"
                      value={subSearch}
                      onChange={(e) => setSubSearch(e.target.value)}
                      placeholder="Filtrar subtarefas..."
                      className="w-full pl-8 pr-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <select
                    aria-label="Filtrar status das subtarefas"
                    value={subStatusFilter}
                    onChange={(e) => setSubStatusFilter(e.target.value as SubtaskStatusFilter)}
                    className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="all">Todas ({taskSubtasks.length})</option>
                    <option value="pending">Pendentes ({taskSubtasks.filter((s) => !s.isCompleted).length})</option>
                    <option value="completed">Concluídas ({taskSubtasks.filter((s) => s.isCompleted).length})</option>
                  </select>
                  <select
                    aria-label="Filtrar responsável das subtarefas"
                    value={subAssigneeFilter}
                    onChange={(e) => setSubAssigneeFilter(e.target.value)}
                    className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="Todos">Todos responsáveis</option>
                    {teamNames.map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                  {hasSubFilters && (
                    <button
                      type="button"
                      onClick={() => {
                        setSubSearch('');
                        setSubStatusFilter('all');
                        setSubAssigneeFilter('Todos');
                      }}
                      className="px-2 py-1 rounded-md text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
                    >
                      Limpar
                    </button>
                  )}
                </div>
              )}

              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleSubtaskDragEnd}>
                <SortableContext items={filteredTaskSubtasks.map((s) => s.id)} strategy={verticalListSortingStrategy}>
                  <div className="space-y-2">
                    {filteredTaskSubtasks.length === 0 && taskSubtasks.length > 0 ? (
                      <div className="text-center py-4 text-xs text-slate-400">
                        Nenhuma subtarefa encontrada com os filtros atuais.
                      </div>
                    ) : (
                      filteredTaskSubtasks.map((sub) => (
                        <SortableSubtaskRow
                          key={sub.id}
                          sub={sub}
                          teamNames={teamNames}
                          disableDrag={hasSubFilters}
                          onToggle={() =>
                            updateWorkspace((ws) => ({
                              ...ws,
                              subtasks: ws.subtasks.map((x) =>
                                x.id === sub.id ? { ...x, isCompleted: !x.isCompleted } : x,
                              ),
                            }))
                          }
                          onSaveEdit={(patch) =>
                            updateWorkspace(
                              (ws) => ({
                                ...ws,
                                subtasks: ws.subtasks.map((x) => (x.id === sub.id ? { ...x, ...patch } : x)),
                              }),
                              `Subtarefa "${patch.title || sub.title}" atualizada.`,
                            )
                          }
                          onPromote={() => handlePromoteSubtask(sub)}
                          onDelete={() =>
                            updateWorkspace(
                              (ws) => ({ ...ws, subtasks: ws.subtasks.filter((x) => x.id !== sub.id) }),
                              'Subtarefa removida.',
                            )
                          }
                        />
                      ))
                    )}
                  </div>
                </SortableContext>
              </DndContext>
            </div>
          )}

          {/* Dependencies */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
            <div className="font-semibold text-slate-900 dark:text-white">Dependências (Gantt Cascata)</div>
            {(draft.dependencies || []).length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {(draft.dependencies || []).map((dep) => {
                  const target = activeWorkspace.tasks.find((t) => t.id === dep.targetTaskId);
                  return (
                    <span
                      key={`${dep.targetTaskId}-${dep.type}`}
                      className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 font-mono text-[11px]"
                    >
                      {dep.type}: {target ? `${target.eapCode} ${target.title.slice(0, 22)}` : dep.targetTaskId}
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            dependencies: (draft.dependencies || []).filter((d) => d.targetTaskId !== dep.targetTaskId),
                          })
                        }
                        className="text-slate-400 hover:text-red-600"
                      >
                        ×
                      </button>
                    </span>
                  );
                })}
              </div>
            )}
            <div className="grid grid-cols-5 gap-2">
              <select
                value={newDepTargetId}
                onChange={(e) => setNewDepTargetId(e.target.value)}
                className="col-span-3 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="">Selecionar tarefa predecessora...</option>
                {activeWorkspace.tasks
                  .filter((t) => t.id !== draft.id)
                  .slice(0, 40)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.eapCode} · {t.title}
                    </option>
                  ))}
              </select>
              <select
                value={newDepType}
                onChange={(e) => setNewDepType(e.target.value as TaskDependency['type'])}
                className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              >
                <option value="FS">FS (Fim→Início)</option>
                <option value="SS">SS (Início→Início)</option>
                <option value="FF">FF (Fim→Fim)</option>
              </select>
              <button
                type="button"
                onClick={handleAddDependency}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Vincular
              </button>
            </div>
          </div>

          <div>
            <label className="block font-medium mb-1">Entregável & Descrição</label>
            <div className="grid grid-cols-3 gap-2 mb-2">
              <input
                type="text"
                value={draft.deliverableCode}
                onChange={(e) => setDraft({ ...draft, deliverableCode: e.target.value })}
                placeholder="IMG/VID código"
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
              <input
                type="text"
                value={draft.dependencyCode}
                onChange={(e) => setDraft({ ...draft, dependencyCode: e.target.value })}
                placeholder="Cód. Dep. (ex: 1.1)"
                className="col-span-2 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
            </div>
            <textarea
              rows={3}
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              placeholder="Notas técnicas, checklist ou especificações..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-medium">
              Cancelar
            </button>
            <button type="submit" className="px-5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold">
              Salvar Tarefa
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
