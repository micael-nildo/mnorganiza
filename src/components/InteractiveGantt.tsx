import React, { useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Flame, GitBranch, Link2 } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { FolderLinkButton } from './FolderLinkButton';
import {
  calcSubtaskProgress,
  cascadeDependentTasks,
  getEffectiveTaskProgress,
  shiftIsoDate,
} from '../utils/mnLogic';
import { calcMonthlyLoad, calcTaskMetrics } from '../utils/scheduleMath';
import { getPillarHex, type TaskItem } from '../types/platform';

type ZoomScale = 'dia' | 'semana' | 'mes' | 'trimestre' | 'ano';

const ZOOM_CONFIG: Record<ZoomScale, { label: string; minWidthPx: number; startIso: string; endIso: string }> = {
  dia: { label: 'Dia', minWidthPx: 2600, startIso: '2026-12-10', endIso: '2027-02-15' },
  semana: { label: 'Semana', minWidthPx: 2000, startIso: '2026-12-01', endIso: '2027-06-30' },
  mes: { label: 'Mês', minWidthPx: 1450, startIso: '2026-12-01', endIso: '2027-12-31' },
  trimestre: { label: 'Trimestre', minWidthPx: 1100, startIso: '2026-12-01', endIso: '2027-12-31' },
  ano: { label: 'Ano', minWidthPx: 960, startIso: '2026-12-01', endIso: '2027-12-31' },
};

const GANTT_MONTHS = [
  { key: '2026-12', label: 'Dez/26' },
  { key: '2027-01', label: 'Jan/27' },
  { key: '2027-02', label: 'Fev/27' },
  { key: '2027-03', label: 'Mar/27' },
  { key: '2027-04', label: 'Abr/27' },
  { key: '2027-05', label: 'Mai/27' },
  { key: '2027-06', label: 'Jun/27' },
  { key: '2027-07', label: 'Jul/27' },
  { key: '2027-08', label: 'Ago/27' },
  { key: '2027-09', label: 'Set/27' },
  { key: '2027-10', label: 'Out/27' },
  { key: '2027-11', label: 'Nov/27' },
  { key: '2027-12', label: 'Dez/27' },
];

interface DragPreview {
  taskId: string;
  mode: 'move' | 'resize-left' | 'resize-right' | 'progress';
  startDate: string;
  endDate: string;
  progress: number;
  deltaDays: number;
  clientX: number;
  clientY: number;
}

interface InteractiveGanttProps {
  tasks: TaskItem[];
  onOpenTask: (task: TaskItem) => void;
}

export const InteractiveGantt: React.FC<InteractiveGanttProps> = ({ tasks, onOpenTask }) => {
  const { activeWorkspace, updateWorkspace } = usePlatform();
  const [zoom, setZoom] = useState<ZoomScale>('ano');
  const [cascadeEnabled, setCascadeEnabled] = useState(true);
  const [highlightCritical, setHighlightCritical] = useState(false);
  const [expandedTaskIds, setExpandedTaskIds] = useState<Record<string, boolean>>({});
  const [linkingFromId, setLinkingFromId] = useState<string | null>(null);
  const [dragPreview, setDragPreview] = useState<DragPreview | null>(null);
  const timelineRef = useRef<HTMLDivElement | null>(null);

  const cfg = ZOOM_CONFIG[zoom];
  const startMs = new Date(`${cfg.startIso}T00:00:00Z`).getTime();
  const endMs = new Date(`${cfg.endIso}T00:00:00Z`).getTime();
  const totalSpanDays = Math.max(1, Math.round((endMs - startMs) / 86_400_000));
  const todayPct = Math.max(0, Math.min(100, ((new Date('2026-12-15T00:00:00Z').getTime() - startMs) / (endMs - startMs)) * 100));

  const monthlyHeatmap = useMemo(() => calcMonthlyLoad(tasks), [tasks]);

  // Identify critical path tasks (tasks with dependencies or longest duration / high priority)
  const criticalSet = useMemo(() => {
    const set = new Set<string>();
    for (const t of tasks) {
      const m = calcTaskMetrics(t);
      if (t.priority === 'Alta' || m.durationDays >= 45 || (t.dependencies && t.dependencies.length > 0)) {
        set.add(t.id);
      }
    }
    return set;
  }, [tasks]);

  const beginPointerDrag = (
    e: React.PointerEvent,
    task: TaskItem,
    mode: DragPreview['mode'],
  ) => {
    e.stopPropagation();
    const trackEl = timelineRef.current;
    if (!trackEl) return;
    const trackWidth = trackEl.getBoundingClientRect().width;
    if (trackWidth <= 0) return;

    const originX = e.clientX;
    const origStart = task.startDate;
    const origEnd = task.endDate;
    const origProg = getEffectiveTaskProgress(task, activeWorkspace.subtasks);

    let latest: DragPreview = {
      taskId: task.id,
      mode,
      startDate: origStart,
      endDate: origEnd,
      progress: origProg,
      deltaDays: 0,
      clientX: e.clientX,
      clientY: e.clientY,
    };
    setDragPreview(latest);

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - originX;
      if (mode === 'progress') {
        const deltaPct = Math.round(dx / 1.4);
        const nextPct = Math.max(0, Math.min(100, origProg + deltaPct));
        latest = { ...latest, progress: nextPct, clientX: ev.clientX, clientY: ev.clientY };
        setDragPreview(latest);
        return;
      }

      const deltaDays = Math.round((dx / trackWidth) * totalSpanDays);
      let nextStart = origStart;
      let nextEnd = origEnd;

      if (mode === 'move') {
        nextStart = shiftIsoDate(origStart, deltaDays);
        nextEnd = shiftIsoDate(origEnd, deltaDays);
      } else if (mode === 'resize-left') {
        const candidate = shiftIsoDate(origStart, deltaDays);
        nextStart = candidate <= origEnd ? candidate : origEnd;
      } else if (mode === 'resize-right') {
        const candidate = shiftIsoDate(origEnd, deltaDays);
        nextEnd = candidate >= origStart ? candidate : origStart;
      }

      latest = {
        ...latest,
        startDate: nextStart,
        endDate: nextEnd,
        deltaDays,
        clientX: ev.clientX,
        clientY: ev.clientY,
      };
      setDragPreview(latest);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      setDragPreview(null);

      if (latest.mode === 'progress' && latest.progress !== origProg) {
        updateWorkspace(
          (ws) => ({
            ...ws,
            tasks: ws.tasks.map((t) =>
              t.id === task.id
                ? {
                    ...t,
                    progress: latest.progress,
                    progressMode: 'manual',
                    status: latest.progress === 100 ? 'Concluído' : t.status,
                  }
                : t,
            ),
          }),
          `Progresso de "${task.title}" ajustado para ${latest.progress}%.`,
        );
      } else if (latest.startDate !== origStart || latest.endDate !== origEnd) {
        updateWorkspace((ws) => {
          const updated = ws.tasks.map((t) =>
            t.id === task.id ? { ...t, startDate: latest.startDate, endDate: latest.endDate } : t,
          );
          return {
            ...ws,
            tasks: cascadeDependentTasks(updated, task.id, latest.deltaDays, cascadeEnabled),
          };
        }, `Datas de "${task.title}" atualizadas (${latest.startDate} → ${latest.endDate}).`);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleLinkDependency = (targetTask: TaskItem) => {
    if (!linkingFromId || linkingFromId === targetTask.id) {
      setLinkingFromId(null);
      return;
    }
    const pred = activeWorkspace.tasks.find((t) => t.id === linkingFromId);
    if (!pred) return;

    updateWorkspace(
      (ws) => ({
        ...ws,
        tasks: ws.tasks.map((t) => {
          if (t.id !== targetTask.id) return t;
          const existing = t.dependencies || [];
          if (existing.some((d) => d.targetTaskId === pred.id)) return t;
          return {
            ...t,
            dependencyCode: pred.eapCode,
            dependencies: [...existing, { targetTaskId: pred.id, type: 'FS' }],
          };
        }),
      }),
      `Dependência FS criada: ${pred.eapCode} → ${targetTask.eapCode}.`,
    );
    setLinkingFromId(null);
  };

  const handleMoveRow = (taskId: string, dir: -1 | 1) => {
    updateWorkspace((ws) => {
      const idx = ws.tasks.findIndex((t) => t.id === taskId);
      const nextIdx = idx + dir;
      if (idx < 0 || nextIdx < 0 || nextIdx >= ws.tasks.length) return ws;
      const copy = [...ws.tasks];
      [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
      return { ...ws, tasks: copy };
    });
  };

  const dateToPct = (iso: string) => {
    const ms = new Date(`${iso}T00:00:00Z`).getTime();
    return Math.max(0, Math.min(100, ((ms - startMs) / (endMs - startMs)) * 100));
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
            Gantt Interativo com Arrasta e Solta (Dez/2026 – Dez/2027)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Arraste o corpo para reagendar · Arraste bordas esquerda/direita para redimensionar · Clique no conector para criar dependência FS
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
            {(Object.keys(ZOOM_CONFIG) as ZoomScale[]).map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => setZoom(z)}
                className={`px-2.5 py-1 rounded-md font-medium ${
                  zoom === z
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {ZOOM_CONFIG[z].label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setCascadeEnabled((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-medium ${
              cascadeEnabled
                ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                : 'border-slate-300 dark:border-slate-700 text-slate-500'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            Cascata: {cascadeEnabled ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={() => setHighlightCritical((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-medium ${
              highlightCritical
                ? 'border-red-500 bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300'
                : 'border-slate-300 dark:border-slate-700 text-slate-500'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            Caminho Crítico
          </button>
        </div>
      </div>

      {linkingFromId && (
        <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-xs text-indigo-700 dark:text-indigo-300">
          <span>
            Modo Dependência ativo: clique no botão <strong>Conectar</strong> de qualquer outra tarefa para criar vínculo FS.
          </span>
          <button type="button" onClick={() => setLinkingFromId(null)} className="font-semibold underline">
            Cancelar
          </button>
        </div>
      )}

      {/* Monthly Overload Heatmap */}
      <div className="grid grid-cols-[repeat(13,minmax(0,1fr))] gap-1">
        {monthlyHeatmap.map((m) => {
          const intensity =
            m.hours > 550
              ? 'bg-red-600 text-white'
              : m.hours > 350
                ? 'bg-amber-500/85 text-white'
                : m.hours > 150
                  ? 'bg-emerald-600/80 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400';
          return (
            <div key={m.month} className={`rounded-md p-1.5 text-center ${intensity}`}>
              <div className="text-[10px] font-medium">{m.label}</div>
              <div className="font-mono text-[11px] font-bold tabular-nums">{m.hours}h</div>
            </div>
          );
        })}
      </div>

      {/* Interactive Gantt Area */}
      <div className="overflow-x-auto pb-2">
        <div style={{ minWidth: `${cfg.minWidthPx}px` }} className="space-y-1 relative select-none">
          <div className="grid grid-cols-[290px_1fr] text-[11px] font-medium text-slate-500 border-b border-slate-200 dark:border-slate-800 pb-2">
            <div>EAP · Tarefa / Subtarefas</div>
            <div ref={timelineRef} className="grid grid-cols-[repeat(13,minmax(0,1fr))] text-center">
              {GANTT_MONTHS.map((m) => (
                <span key={m.key}>{m.label}</span>
              ))}
            </div>
          </div>

          {tasks.map((t) => {
            const isDraggingThis = dragPreview?.taskId === t.id;
            const sDate = isDraggingThis ? dragPreview.startDate : t.startDate;
            const eDate = isDraggingThis ? dragPreview.endDate : t.endDate;
            const effProg = isDraggingThis
              ? dragPreview.progress
              : getEffectiveTaskProgress(t, activeWorkspace.subtasks);

            const leftPct = dateToPct(sDate);
            const rightPct = dateToPct(eDate);
            const widthPct = Math.max(2.2, rightPct - leftPct);
            const colorHex = getPillarHex(t.pillar, activeWorkspace.pillars);
            const isCrit = highlightCritical && criticalSet.has(t.id);
            const subInfo = calcSubtaskProgress(activeWorkspace.subtasks, t.id);
            const taskSubs = activeWorkspace.subtasks.filter((s) => s.taskId === t.id);
            const isExpanded = expandedTaskIds[t.id] ?? false;

            return (
              <div key={t.id} className="space-y-0.5">
                <div className="grid grid-cols-[290px_1fr] items-center py-1 hover:bg-slate-50 dark:hover:bg-slate-800/40 rounded group">
                  {/* Left Task Label Column */}
                  <div className="flex items-center gap-1 pr-2 min-w-0">
                    <div className="flex flex-col opacity-0 group-hover:opacity-100 transition-opacity">
                      <button type="button" onClick={() => handleMoveRow(t.id, -1)} aria-label="Mover tarefa para cima" className="text-slate-400 hover:text-slate-900 dark:hover:text-white">
                        <ArrowUp className="w-2.5 h-2.5" />
                      </button>
                      <button type="button" onClick={() => handleMoveRow(t.id, 1)} aria-label="Mover tarefa para baixo" className="text-slate-400 hover:text-slate-900 dark:hover:text-white">
                        <ArrowDown className="w-2.5 h-2.5" />
                      </button>
                    </div>
                    {subInfo.total > 0 ? (
                      <button
                        type="button"
                        onClick={() => setExpandedTaskIds((prev) => ({ ...prev, [t.id]: !isExpanded }))}
                        className="text-slate-400 hover:text-slate-800 dark:hover:text-white shrink-0"
                        aria-label="Expandir subtarefas"
                      >
                        {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                      </button>
                    ) : (
                      <span className="w-3.5 shrink-0" />
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenTask(t)}
                      className="flex-1 text-left text-xs truncate text-slate-800 dark:text-slate-200 hover:text-indigo-600"
                    >
                      <span className="font-mono text-[10px] text-slate-500 mr-1">{t.eapCode}</span>
                      {t.title}
                    </button>
                    {t.folderUrl && <FolderLinkButton url={t.folderUrl} compact />}
                    <button
                      type="button"
                      onClick={() => (linkingFromId ? handleLinkDependency(t) : setLinkingFromId(t.id))}
                      title={linkingFromId ? 'Conectar como sucessora FS' : 'Criar dependência a partir desta tarefa'}
                      className={`p-1 rounded shrink-0 ${
                        linkingFromId === t.id
                          ? 'bg-indigo-600 text-white'
                          : linkingFromId
                            ? 'bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300'
                            : 'text-slate-300 group-hover:text-slate-500 hover:text-indigo-600'
                      }`}
                    >
                      <Link2 className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Right Timeline Bar Track */}
                  <div className="relative h-7 bg-slate-100/70 dark:bg-slate-800/50 rounded">
                    {/* Today line */}
                    <div
                      className="absolute top-0 bottom-0 w-px bg-red-500/70 pointer-events-none z-10"
                      style={{ left: `${todayPct}%` }}
                      title="Hoje: 15/12/2026"
                    />

                    {/* Draggable Gantt Bar */}
                    <div
                      onPointerDown={(e) => beginPointerDrag(e, t, 'move')}
                      onDoubleClick={() => onOpenTask(t)}
                      title={`${t.title} · ${sDate} → ${eDate} (${effProg}%) · Duplo clique para editar`}
                      className={`absolute top-1 bottom-1 rounded flex items-center cursor-grab active:cursor-grabbing overflow-hidden ${
                        isCrit ? 'ring-2 ring-red-500 ring-offset-1 dark:ring-offset-slate-900' : ''
                      }`}
                      style={{
                        left: `${leftPct}%`,
                        width: `${widthPct}%`,
                        backgroundColor: colorHex,
                      }}
                    >
                      {/* Progress Fill Overlay */}
                      <div
                        className="absolute inset-y-0 left-0 bg-black/25 pointer-events-none"
                        style={{ width: `${effProg}%` }}
                      />

                      {/* Left Resize Handle */}
                      <div
                        onPointerDown={(e) => beginPointerDrag(e, t, 'resize-left')}
                        className="w-2 h-full cursor-ew-resize hover:bg-white/40 shrink-0 z-20"
                        title="Arraste para alterar início"
                      />

                      <span className="relative z-10 text-[10px] font-mono text-white px-1 truncate flex-1 pointer-events-none">
                        {widthPct >= 13
                          ? `${effProg}% · ${t.deliverableCode || t.eapCode}${t.dependencyCode ? ` ←${t.dependencyCode}` : ''}`
                          : widthPct >= 6
                            ? `${effProg}%`
                            : ''}
                      </span>

                      {/* Progress Drag Dot */}
                      {widthPct >= 4 && (
                        <div
                          onPointerDown={(e) => beginPointerDrag(e, t, 'progress')}
                          title="Arraste horizontalmente para ajustar % de progresso"
                          className="w-2.5 h-2.5 rounded-full bg-white/90 border border-slate-900/40 cursor-ew-resize shrink-0 mr-0.5 z-20"
                        />
                      )}

                      {/* Right Resize Handle */}
                      <div
                        onPointerDown={(e) => beginPointerDrag(e, t, 'resize-right')}
                        className="w-2 h-full cursor-ew-resize hover:bg-white/40 shrink-0 z-20"
                        title="Arraste para alterar término"
                      />
                    </div>
                  </div>
                </div>

                {/* Expanded Subtasks in Gantt */}
                {isExpanded &&
                  taskSubs.map((sub) => {
                    const subStartIso = sub.startDate || sDate;
                    const subEndIso = sub.endDate || sub.dueDate || eDate;
                    const subStartMs = new Date(`${subStartIso}T00:00:00Z`).getTime();
                    const subEndMs = new Date(`${subEndIso}T23:59:59Z`).getTime();
                    const subLeftPct = Math.max(0, Math.min(98, ((subStartMs - startMs) / (endMs - startMs)) * 100));
                    const subRightPct = Math.max(subLeftPct + 1.5, Math.min(100, ((subEndMs - startMs) / (endMs - startMs)) * 100));
                    const subWidthPct = Math.max(1.5, subRightPct - subLeftPct);
                    return (
                      <div
                        key={sub.id}
                        className="grid grid-cols-[290px_1fr] items-center py-0.5 text-[11px] text-slate-600 dark:text-slate-400"
                      >
                        <div className="pl-8 pr-2 flex items-center gap-1.5 truncate">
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
                          <span className={sub.isCompleted ? 'line-through opacity-60 truncate' : 'truncate'} title={`${sub.title} · ${subStartIso} → ${subEndIso} (${sub.startTime || '08:00'}–${sub.endTime || sub.dueTime || '10:00'})`}>
                            {sub.title}
                          </span>
                        </div>
                        <div className="relative h-4 bg-slate-50 dark:bg-slate-900/40 rounded">
                          <div
                            title={`${sub.title} · ${subStartIso} → ${subEndIso} · ${sub.startTime || '08:00'}–${sub.endTime || sub.dueTime || '10:00'}`}
                            className="absolute top-0.5 bottom-0.5 rounded-sm opacity-75"
                            style={{
                              left: `${subLeftPct}%`,
                              width: `${subWidthPct}%`,
                              backgroundColor: sub.isCompleted ? '#10B981' : colorHex,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Floating Tooltip while Dragging/Resizing */}
      {dragPreview && (
        <div
          className="fixed z-50 pointer-events-none px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-mono shadow-xl border border-slate-700"
          style={{ left: dragPreview.clientX + 14, top: dragPreview.clientY - 36 }}
        >
          {dragPreview.mode === 'progress'
            ? `Progresso: ${dragPreview.progress}%`
            : `${dragPreview.startDate} → ${dragPreview.endDate} (${
                calcTaskMetrics({
                  startDate: dragPreview.startDate,
                  endDate: dragPreview.endDate,
                  startTime: '08:00',
                  endTime: '10:00',
                  progress: dragPreview.progress,
                }).durationDays
              }d)`}
        </div>
      )}
    </div>
  );
};
