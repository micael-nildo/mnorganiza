import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  Background,
  Controls,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  type Connection,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import dagre from 'dagre';
import {
  CalendarPlus,
  Download,
  Maximize2,
  Minimize2,
  Network,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { FolderLinkButton } from '../components/FolderLinkButton';
import { MathText } from '../components/MathText';
import { getEffectiveTaskProgress } from '../utils/mnLogic';
import { getPillarHex, type FreeMindMapNode, type MindMapDoc } from '../types/platform';

type MapMode = 'platform_sync' | 'freeform';
type LayoutType = 'horizontal' | 'vertical' | 'radial';

interface MnNodeData extends Record<string, unknown> {
  label: string;
  subtitle?: string;
  color: string;
  progress?: number;
  folderUrl?: string;
  isLatex?: boolean;
  kind: 'root' | 'pillar' | 'subtopic' | 'task' | 'subtask' | 'free';
  refId?: string;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onRename?: (nextTitle: string) => void;
  highlighted?: boolean;
}

const MnMindNode: React.FC<NodeProps> = ({ data }) => {
  const d = data as MnNodeData;
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(d.label);

  const commit = () => {
    setEditing(false);
    if (val.trim() && val.trim() !== d.label && d.onRename) {
      d.onRename(val.trim());
    }
  };

  return (
    <div
      onDoubleClick={(e) => {
        e.stopPropagation();
        if (d.onRename) {
          setVal(d.label);
          setEditing(true);
        }
      }}
      className={`rounded-xl border px-3 py-2 shadow-sm bg-white dark:bg-slate-900 min-w-[165px] max-w-[240px] transition-shadow ${
        d.highlighted ? 'ring-2 ring-indigo-500 shadow-lg' : 'border-slate-200 dark:border-slate-700'
      }`}
      style={{ borderLeftWidth: 4, borderLeftColor: d.color }}
    >
      <Handle type="target" position={Position.Left} className="!w-2 !h-2 !bg-slate-400" />
      <div className="space-y-1">
        {editing ? (
          <input
            type="text"
            autoFocus
            value={val}
            onChange={(e) => setVal(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commit();
              if (e.key === 'Escape') setEditing(false);
            }}
            className="w-full px-1.5 py-0.5 text-xs rounded border border-indigo-400 bg-white dark:bg-slate-950 outline-none"
          />
        ) : (
          <div className="text-xs font-semibold text-slate-900 dark:text-white leading-snug break-words">
            {d.isLatex ? <MathText text={d.label} /> : d.label}
          </div>
        )}

        {(d.subtitle || typeof d.progress === 'number') && (
          <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-500">
            <span className="truncate">{d.subtitle}</span>
            {typeof d.progress === 'number' && <span className="font-bold">{d.progress}%</span>}
          </div>
        )}

        <div className="flex items-center justify-between gap-1 pt-0.5">
          {d.folderUrl ? <FolderLinkButton url={d.folderUrl} compact /> : <span />}
          {d.onToggleCollapse && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                d.onToggleCollapse?.();
              }}
              className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-mono text-slate-600 dark:text-slate-300"
            >
              {d.collapsed ? '+ Expandir' : '− Recolher'}
            </button>
          )}
        </div>
      </div>
      <Handle type="source" position={Position.Right} className="!w-2 !h-2 !bg-indigo-500" />
    </div>
  );
};

const nodeTypes = { mnNode: MnMindNode };

function applyLayout(nodes: Node[], edges: Edge[], layoutType: LayoutType): Node[] {
  if (layoutType === 'radial') {
    const root = nodes[0];
    if (!root) return nodes;
    const childrenBySource = new Map<string, string[]>();
    for (const e of edges) {
      const list = childrenBySource.get(e.source) || [];
      list.push(e.target);
      childrenBySource.set(e.source, list);
    }
    const pos = new Map<string, { x: number; y: number }>();
    pos.set(root.id, { x: 0, y: 0 });
    const place = (id: string, depth: number, angleStart: number, angleEnd: number) => {
      const kids = childrenBySource.get(id) || [];
      if (kids.length === 0) return;
      const radius = depth * 290;
      const step = (angleEnd - angleStart) / kids.length;
      kids.forEach((kid, idx) => {
        const angle = angleStart + step * (idx + 0.5);
        pos.set(kid, { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius });
        place(kid, depth + 1, angleStart + step * idx, angleStart + step * (idx + 1));
      });
    };
    place(root.id, 1, 0, Math.PI * 2);
    return nodes.map((n) => ({ ...n, position: pos.get(n.id) || n.position }));
  }

  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({
    rankdir: layoutType === 'vertical' ? 'TB' : 'LR',
    nodesep: 38,
    ranksep: 95,
  });

  nodes.forEach((n) => g.setNode(n.id, { width: 210, height: 68 }));
  edges.forEach((e) => g.setEdge(e.source, e.target));
  dagre.layout(g);

  return nodes.map((n) => {
    const pt = g.node(n.id);
    return {
      ...n,
      position: pt ? { x: pt.x - 105, y: pt.y - 34 } : n.position,
    };
  });
}

export const MindMapModule: React.FC = () => {
  const {
    activeWorkspace,
    updateWorkspace,
    setPillarModalOpen,
    setEditingPillarId,
    setActiveModule,
  } = usePlatform();

  const [mode, setMode] = useState<MapMode>('platform_sync');
  const [layoutType, setLayoutType] = useState<LayoutType>('horizontal');
  const [pillarFilter, setPillarFilter] = useState<string>('Todos');
  const [searchTerm, setSearchTerm] = useState('');
  const [fullscreen, setFullscreen] = useState(false);
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [activeFreeMapId, setActiveFreeMapId] = useState<string>(
    activeWorkspace.mindMaps[0]?.id || '',
  );
  const [newFreeNodeLabel, setNewFreeNodeLabel] = useState('');
  const [newFreeNodeLatex, setNewFreeNodeLatex] = useState(false);
  const [newMapTitle, setNewMapTitle] = useState('');
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);

  const activePillars = useMemo(
    () => activeWorkspace.pillars.filter((p) => !p.isArchived).sort((a, b) => a.orderIndex - b.orderIndex),
    [activeWorkspace.pillars],
  );

  const activeFreeMap = useMemo(
    () => activeWorkspace.mindMaps.find((m) => m.id === activeFreeMapId) || activeWorkspace.mindMaps[0] || null,
    [activeWorkspace.mindMaps, activeFreeMapId],
  );

  const toggleCollapse = useCallback((id: string) => {
    setCollapsedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  // Build Mode 1 (Platform Live Mirror) OR Mode 2 (Freeform) nodes & edges
  const { nodes, edges } = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();

    if (mode === 'platform_sync') {
      const rawNodes: Node[] = [];
      const rawEdges: Edge[] = [];
      const rootId = 'mn-root';

      rawNodes.push({
        id: rootId,
        type: 'mnNode',
        position: { x: 0, y: 0 },
        data: {
          label: `MN — ${activeWorkspace.name}`,
          subtitle: `${activePillars.length} pilares · ${activeWorkspace.tasks.length} tarefas`,
          color: '#0F172A',
          kind: 'root',
        } as MnNodeData,
      });

      const pillarsToShow =
        pillarFilter === 'Todos'
          ? activePillars
          : activePillars.filter((p) => p.name === pillarFilter);

      for (const p of pillarsToShow) {
        const pNodeId = `p-${p.id}`;
        const pTasks = activeWorkspace.tasks.filter((t) => t.pillar === p.name);
        const pPct = pTasks.length
          ? Math.round(pTasks.reduce((s, t) => s + getEffectiveTaskProgress(t, activeWorkspace.subtasks), 0) / pTasks.length)
          : 0;
        const pCollapsed = collapsedIds[pNodeId] ?? false;

        rawNodes.push({
          id: pNodeId,
          type: 'mnNode',
          position: { x: 0, y: 0 },
          data: {
            label: `${p.code}. ${p.name}`,
            subtitle: `${pTasks.length} tarefas`,
            color: p.colorHex,
            progress: pPct,
            kind: 'pillar',
            refId: p.id,
            collapsed: pCollapsed,
            onToggleCollapse: () => toggleCollapse(pNodeId),
            highlighted: Boolean(q && p.name.toLowerCase().includes(q)),
          } as MnNodeData,
        });
        rawEdges.push({ id: `e-${rootId}-${pNodeId}`, source: rootId, target: pNodeId, animated: false });

        if (pCollapsed) continue;

        // Limit to first 5 tasks per pillar if showing all to keep canvas snappy, or all when filtered
        const tasksSlice = pillarFilter === 'Todos' ? pTasks.slice(0, 4) : pTasks;
        for (const t of tasksSlice) {
          const tNodeId = `t-${t.id}`;
          const effProg = getEffectiveTaskProgress(t, activeWorkspace.subtasks);
          const tSubs = activeWorkspace.subtasks.filter((s) => s.taskId === t.id);
          const tCollapsed = collapsedIds[tNodeId] ?? false;

          rawNodes.push({
            id: tNodeId,
            type: 'mnNode',
            position: { x: 0, y: 0 },
            data: {
              label: `${t.eapCode} · ${t.title}`,
              subtitle: `${t.status} · ${t.endDate}`,
              color: p.colorHex,
              progress: effProg,
              folderUrl: t.folderUrl,
              kind: 'task',
              refId: t.id,
              collapsed: tSubs.length > 0 ? tCollapsed : undefined,
              onToggleCollapse: tSubs.length > 0 ? () => toggleCollapse(tNodeId) : undefined,
              onRename: (nextTitle) =>
                updateWorkspace((ws) => ({
                  ...ws,
                  tasks: ws.tasks.map((x) => (x.id === t.id ? { ...x, title: nextTitle } : x)),
                })),
              highlighted: Boolean(q && t.title.toLowerCase().includes(q)),
            } as MnNodeData,
          });
          rawEdges.push({ id: `e-${pNodeId}-${tNodeId}`, source: pNodeId, target: tNodeId });

          if (!tCollapsed) {
            for (const sub of tSubs) {
              const sNodeId = `s-${sub.id}`;
              rawNodes.push({
                id: sNodeId,
                type: 'mnNode',
                position: { x: 0, y: 0 },
                data: {
                  label: `${sub.isCompleted ? '✓ ' : ''}${sub.title}`,
                  subtitle: sub.assigneeName,
                  color: sub.isCompleted ? '#10B981' : '#94A3B8',
                  folderUrl: sub.folderUrl,
                  kind: 'subtask',
                  refId: sub.id,
                  onRename: (nextTitle) =>
                    updateWorkspace((ws) => ({
                      ...ws,
                      subtasks: ws.subtasks.map((x) => (x.id === sub.id ? { ...x, title: nextTitle } : x)),
                    })),
                  highlighted: Boolean(q && sub.title.toLowerCase().includes(q)),
                } as MnNodeData,
              });
              rawEdges.push({ id: `e-${tNodeId}-${sNodeId}`, source: tNodeId, target: sNodeId });
            }
          }
        }
      }

      return { nodes: applyLayout(rawNodes, rawEdges, layoutType), edges: rawEdges };
    }

    // Mode 2: Freeform Map
    if (!activeFreeMap) return { nodes: [], edges: [] };
    const rawNodes: Node[] = activeFreeMap.nodes.map((n) => ({
      id: n.id,
      type: 'mnNode',
      position: { x: n.x, y: n.y },
      data: {
        label: n.label,
        subtitle: n.notes || 'Mapa Livre',
        color: n.color,
        folderUrl: n.folderUrl,
        isLatex: n.isLatex,
        kind: 'free',
        refId: n.id,
        onRename: (nextTitle) =>
          updateWorkspace((ws) => ({
            ...ws,
            mindMaps: ws.mindMaps.map((m) =>
              m.id === activeFreeMap.id
                ? { ...m, nodes: m.nodes.map((x) => (x.id === n.id ? { ...x, label: nextTitle } : x)) }
                : m,
            ),
          })),
        highlighted: Boolean(q && n.label.toLowerCase().includes(q)),
      } as MnNodeData,
    }));
    const rawEdges: Edge[] = activeFreeMap.edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      label: e.label,
      animated: Boolean(e.dashed),
    }));
    return { nodes: applyLayout(rawNodes, rawEdges, layoutType), edges: rawEdges };
  }, [
    mode,
    activeWorkspace.name,
    activeWorkspace.tasks,
    activeWorkspace.subtasks,
    activePillars,
    pillarFilter,
    collapsedIds,
    layoutType,
    searchTerm,
    activeFreeMap,
    toggleCollapse,
    updateWorkspace,
  ]);

  const handleConnect = (conn: Connection) => {
    if (!conn.source || !conn.target) return;
    if (mode === 'freeform' && activeFreeMap) {
      updateWorkspace((ws) => ({
        ...ws,
        mindMaps: ws.mindMaps.map((m) =>
          m.id === activeFreeMap.id
            ? {
                ...m,
                edges: [...m.edges, { id: `me-${Date.now()}`, source: conn.source!, target: conn.target! }],
              }
            : m,
        ),
      }));
    } else if (mode === 'platform_sync' && conn.source.startsWith('p-') && conn.target.startsWith('t-')) {
      const targetPillarId = conn.source.replace('p-', '');
      const taskId = conn.target.replace('t-', '');
      const pillar = activeWorkspace.pillars.find((p) => p.id === targetPillarId);
      if (pillar) {
        updateWorkspace(
          (ws) => ({
            ...ws,
            tasks: ws.tasks.map((t) => (t.id === taskId ? { ...t, pillar: pillar.name } : t)),
          }),
          `Tarefa movida para o pilar "${pillar.name}".`,
        );
      }
    }
  };

  const handleAddFreeNode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFreeNodeLabel.trim() || !activeFreeMap) return;
    const parentId = selectedNodeId || activeFreeMap.nodes[0]?.id || null;
    const node: FreeMindMapNode = {
      id: `fn-${Date.now()}`,
      label: newFreeNodeLabel.trim(),
      parentId,
      x: 180,
      y: 120,
      color: '#4F46E5',
      isLatex: newFreeNodeLatex,
    };
    updateWorkspace((ws) => ({
      ...ws,
      mindMaps: ws.mindMaps.map((m) =>
        m.id === activeFreeMap.id
          ? {
              ...m,
              nodes: [...m.nodes, node],
              edges: parentId ? [...m.edges, { id: `me-${Date.now()}`, source: parentId, target: node.id }] : m.edges,
            }
          : m,
      ),
    }));
    setNewFreeNodeLabel('');
  };

  const handleCreateNewFreeMap = () => {
    const title = newMapTitle.trim() || `Mapa Livre ${activeWorkspace.mindMaps.length + 1}`;
    const doc: MindMapDoc = {
      id: `mm-${Date.now()}`,
      title,
      mode: 'freeform',
      rootFilterPillarId: '',
      layoutType: 'horizontal',
      nodes: [{ id: `fn-root-${Date.now()}`, label: title, x: 0, y: 0, color: '#0F172A' }],
      edges: [],
    };
    updateWorkspace((ws) => ({ ...ws, mindMaps: [...ws.mindMaps, doc] }), `Mapa mental "${title}" criado.`);
    setActiveFreeMapId(doc.id);
    setMode('freeform');
    setNewMapTitle('');
  };

  const selectedFreeNode =
    mode === 'freeform' && activeFreeMap && selectedNodeId
      ? activeFreeMap.nodes.find((n) => n.id === selectedNodeId) || null
      : null;

  const convertSelectedToTask = () => {
    if (!selectedFreeNode) return;
    updateWorkspace(
      (ws) => ({
        ...ws,
        tasks: [
          {
            id: `task-${Date.now()}`,
            eapCode: `MM.${ws.tasks.length + 1}`,
            pillar: ws.pillars[0]?.name || 'Planejamento',
            subtopic: activeFreeMap?.title || 'Mapa Mental',
            title: selectedFreeNode.label,
            description: selectedFreeNode.notes || 'Criado a partir do Mapa Mental MN.',
            startDate: '2026-12-15',
            endDate: '2026-12-22',
            startTime: '09:00',
            endTime: '10:30',
            status: 'Não iniciado',
            progress: 0,
            progressMode: 'auto',
            priority: 'Média',
            folderUrl: selectedFreeNode.folderUrl,
            kanbanColumnId: 'todo',
            kanbanOrder: 500,
            assigneeName: 'Micael Nildo',
            deliverableCode: '',
            dependencyCode: '',
            tags: ['MapaMental'],
          },
          ...ws.tasks,
        ],
      }),
      `Nó "${selectedFreeNode.label}" transformado em Tarefa no Cronograma.`,
    );
    setActiveModule('cronograma');
  };

  const convertSelectedToFlashcard = () => {
    if (!selectedFreeNode) return;
    updateWorkspace(
      (ws) => ({
        ...ws,
        flashcards: [
          {
            id: `fc-${Date.now()}`,
            deckName: `Mapa Mental · ${activeFreeMap?.title || 'Geral'}`,
            cardType: selectedFreeNode.isLatex ? 'latex' : 'basic',
            frontText: selectedFreeNode.label,
            backText: selectedFreeNode.notes || 'Revisar conceito conectado no Mapa Mental MN.',
            fsrsStability: 0.5,
            fsrsDifficulty: 5,
            reps: 0,
            lapses: 0,
            nextReviewAt: '2026-12-15',
            lastReviewAt: '',
          },
          ...ws.flashcards,
        ],
      }),
      `Nó "${selectedFreeNode.label}" convertido em Flashcard FSRS.`,
    );
  };

  const handleExportSvg = () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="-120 -60 1400 840" style="background:#ffffff;font-family:Inter,sans-serif">
      ${edges
        .map((e) => {
          const s = nodes.find((n) => n.id === e.source);
          const t = nodes.find((n) => n.id === e.target);
          if (!s || !t) return '';
          return `<line x1="${s.position.x + 100}" y1="${s.position.y + 28}" x2="${t.position.x}" y2="${t.position.y + 28}" stroke="#94a3b8" stroke-width="1.5"/>`;
        })
        .join('')}
      ${nodes
        .map((n) => {
          const d = n.data as MnNodeData;
          return `<g transform="translate(${n.position.x},${n.position.y})">
            <rect width="190" height="52" rx="10" fill="#ffffff" stroke="${d.color}" stroke-width="2"/>
            <text x="12" y="29" font-size="11" font-weight="600" fill="#0f172a">${String(d.label).replace(/[<>&]/g, '').slice(0, 28)}</text>
          </g>`;
        })
        .join('')}
    </svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mapa-mental-mn-${mode}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1400;
    canvas.height = 800;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const minX = Math.min(...nodes.map((n) => n.position.x), 0) - 40;
    const minY = Math.min(...nodes.map((n) => n.position.y), 0) - 40;
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    edges.forEach((e) => {
      const s = nodes.find((n) => n.id === e.source);
      const t = nodes.find((n) => n.id === e.target);
      if (!s || !t) return;
      ctx.beginPath();
      ctx.moveTo(s.position.x - minX + 95, s.position.y - minY + 26);
      ctx.lineTo(t.position.x - minX, t.position.y - minY + 26);
      ctx.stroke();
    });
    nodes.forEach((n) => {
      const d = n.data as MnNodeData;
      const x = n.position.x - minX;
      const y = n.position.y - minY;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = d.color || '#4F46E5';
      ctx.lineWidth = 2;
      ctx.fillRect(x, y, 185, 48);
      ctx.strokeRect(x, y, 185, 48);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 11px Inter, sans-serif';
      ctx.fillText(String(d.label).slice(0, 26), x + 10, y + 28);
    });
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `mapa-mental-mn-${mode}.png`;
    a.click();
  };

  return (
    <div className={fullscreen ? 'fixed inset-0 z-50 bg-slate-50 dark:bg-slate-950 p-4 flex flex-col gap-3' : 'space-y-4'}>
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Network className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Mapa Mental Interativo MN
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Duplo clique para editar título inline · Conecte nós para mover/vincular · Espelho Vivo ou Mapas Livres com LaTeX
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => {
              setEditingPillarId(null);
              setPillarModalOpen(true);
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" /> Novo Pilar
          </button>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => setMode('platform_sync')}
              className={`px-3 py-1 rounded-md font-medium ${mode === 'platform_sync' ? 'bg-white dark:bg-slate-950 shadow-xs text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-300'}`}
            >
              Espelho Vivo
            </button>
            <button
              type="button"
              onClick={() => setMode('freeform')}
              className={`px-3 py-1 rounded-md font-medium ${mode === 'freeform' ? 'bg-white dark:bg-slate-950 shadow-xs text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-300'}`}
            >
              Mapas Livres ({activeWorkspace.mindMaps.length})
            </button>
          </div>

          <button type="button" onClick={handleExportSvg} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-medium">
            <Download className="w-3.5 h-3.5" /> SVG
          </button>
          <button type="button" onClick={handleExportPng} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-medium">
            <Download className="w-3.5 h-3.5" /> PNG
          </button>
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-medium">
            PDF
          </button>
          <button
            type="button"
            onClick={() => setFullscreen((v) => !v)}
            aria-label="Alternar tela cheia"
            className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Sub-toolbar: Layouts + Filters + Search */}
      <div className="flex flex-wrap items-center gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs">
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg">
          {(
            [
              ['horizontal', 'Árvore Horizontal'],
              ['vertical', 'Organograma Vertical'],
              ['radial', 'Radial'],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setLayoutType(k)}
              className={`px-2.5 py-1 rounded-md font-medium ${layoutType === k ? 'bg-white dark:bg-slate-950 shadow-xs text-slate-900 dark:text-white' : 'text-slate-500'}`}
            >
              {lbl}
            </button>
          ))}
        </div>

        <div className="relative min-w-[180px] flex-1">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Localizar nó no mapa..."
            className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          />
        </div>

        {mode === 'platform_sync' ? (
          <select
            value={pillarFilter}
            onChange={(e) => setPillarFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
          >
            <option value="Todos">Todos os Pilares</option>
            {activePillars.map((p) => (
              <option key={p.id} value={p.name}>{p.code} · {p.name}</option>
            ))}
          </select>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={activeFreeMap?.id || ''}
              onChange={(e) => setActiveFreeMapId(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              {activeWorkspace.mindMaps.map((m) => (
                <option key={m.id} value={m.id}>{m.title}</option>
              ))}
            </select>
            <input
              type="text"
              value={newMapTitle}
              onChange={(e) => setNewMapTitle(e.target.value)}
              placeholder="Novo mapa..."
              className="w-32 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <button type="button" onClick={handleCreateNewFreeMap} className="px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium">
              + Mapa
            </button>
          </div>
        )}
      </div>

      {/* Freeform Node Quick-Add + Conversion Bar */}
      {mode === 'freeform' && activeFreeMap && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs">
          <form onSubmit={handleAddFreeNode} className="flex flex-wrap items-center gap-2 flex-1">
            <input
              type="text"
              value={newFreeNodeLabel}
              onChange={(e) => setNewFreeNodeLabel(e.target.value)}
              placeholder="Novo nó (suporta LaTeX como $F = ma$)..."
              className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <label className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 cursor-pointer">
              <input type="checkbox" checked={newFreeNodeLatex} onChange={(e) => setNewFreeNodeLatex(e.target.checked)} className="rounded" />
              LaTeX
            </label>
            <button type="submit" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold">
              <Plus className="w-3.5 h-3.5" /> Adicionar Nó
            </button>
          </form>

          {selectedFreeNode && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={convertSelectedToTask}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-medium"
              >
                <CalendarPlus className="w-3.5 h-3.5" /> Transformar em Tarefa
              </button>
              <button
                type="button"
                onClick={convertSelectedToFlashcard}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-violet-600 text-white font-medium"
              >
                <Sparkles className="w-3.5 h-3.5" /> Virar Flashcard FSRS
              </button>
              <button
                type="button"
                onClick={() => {
                  updateWorkspace((ws) => ({
                    ...ws,
                    mindMaps: ws.mindMaps.map((m) =>
                      m.id === activeFreeMap.id
                        ? {
                            ...m,
                            nodes: m.nodes.filter((n) => n.id !== selectedFreeNode.id),
                            edges: m.edges.filter((e) => e.source !== selectedFreeNode.id && e.target !== selectedFreeNode.id),
                          }
                        : m,
                    ),
                  }));
                  setSelectedNodeId(null);
                }}
                aria-label="Excluir nó selecionado"
                className="p-1.5 rounded-lg border border-red-300 text-red-600 hover:bg-red-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* React Flow Canvas */}
      <div
        ref={canvasWrapRef}
        className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 overflow-hidden ${
          fullscreen ? 'flex-1' : 'h-[580px]'
        }`}
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onConnect={handleConnect}
          onNodeClick={(_, node) => setSelectedNodeId(node.id)}
          fitView
          minZoom={0.25}
          maxZoom={1.8}
        >
          <Background gap={18} size={1} />
          <MiniMap
            nodeColor={(n) => ((n.data as MnNodeData | undefined)?.color || getPillarHex('Planejamento', activeWorkspace.pillars))}
            zoomable
            pannable
          />
          <Controls />
        </ReactFlow>
      </div>
    </div>
  );
};
