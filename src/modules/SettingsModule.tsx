import React, { useMemo, useRef, useState } from 'react';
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
  ArrowDown,
  ArrowUp,
  ArrowUpToLine,
  Check,
  Download,
  Edit3,
  Eraser,
  ExternalLink,
  Eye,
  EyeOff,
  FolderPlus,
  GripVertical,
  Layers,
  LogOut,
  Plus,
  Replace,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { UnauthorizedDomainNotice } from '../components/UnauthorizedDomainNotice';
import { ScheduleSpreadsheetEditor } from '../components/ScheduleSpreadsheetEditor';
import { NAV_ITEMS } from '../components/AppShell';
import { TrashBinSection } from '../components/TrashBinSection';
import {
  MODULE_COLOR_PRESETS,
  MODULE_ICON_OPTIONS,
  resolveModuleIcon,
} from '../utils/moduleIcons';
import {
  BULK_PAGE_OPTIONS,
  applyGlobalTextReplace,
  normalizeModuleOrder,
  shiftIsoDate,
  type BulkPageKey,
} from '../utils/mnLogic';
import {
  DEFAULT_MODULE_ORDER,
  type BudgetTransaction,
  type ContentPiece,
  type CustomModuleDefinition,
  type ModuleKey,
  type ProductServiceItem,
  type TaskStatus,
} from '../types/platform';

type BatchEntity = 'tasks' | 'subtasks' | 'budget' | 'flashcards' | 'vehicles' | 'products' | 'content';

const SortableModuleRow: React.FC<{
  moduleKey: ModuleKey;
  index: number;
  total: number;
  label: string;
  colorHex?: string;
  isHidden: boolean;
  isCustom: boolean;
  canHide: boolean;
  isEditing: boolean;
  Icon: React.ComponentType<{ className?: string }>;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onMoveTop: () => void;
  onToggleHidden: () => void;
  onToggleEdit: () => void;
  onOpen?: () => void;
  onDeleteCustom?: () => void;
}> = ({
  moduleKey,
  index,
  total,
  label,
  colorHex,
  isHidden,
  isCustom,
  canHide,
  isEditing,
  Icon,
  onMoveUp,
  onMoveDown,
  onMoveTop,
  onToggleHidden,
  onToggleEdit,
  onOpen,
  onDeleteCustom,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: moduleKey });
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <div
      ref={setNodeRef}
      style={style}
      data-testid={`module-row-${moduleKey}`}
      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs transition-colors ${
        isEditing
          ? 'border-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/30'
          : isHidden
            ? 'border-dashed border-slate-300 dark:border-slate-700 bg-slate-100/60 dark:bg-slate-950/30 opacity-75'
            : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Arrastar módulo ${label}`}
          className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-grab active:cursor-grabbing shrink-0"
        >
          <GripVertical className="w-4 h-4" />
        </button>
        <span className="font-mono text-[11px] text-slate-400 w-5 tabular-nums shrink-0">
          {String(index + 1).padStart(2, '0')}
        </span>
        <span
          style={colorHex ? { color: colorHex } : undefined}
          className={colorHex ? 'shrink-0 flex items-center' : 'text-indigo-600 dark:text-indigo-400 shrink-0 flex items-center'}
        >
          <Icon className="w-4 h-4 shrink-0" />
        </span>
        <span
          className={`font-medium truncate ${
            isHidden ? 'line-through text-slate-400 dark:text-slate-500' : 'text-slate-900 dark:text-slate-100'
          }`}
        >
          {label}
        </span>
        {isCustom && (
          <span className="px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[10px] font-semibold shrink-0">
            Novo
          </span>
        )}
        {isHidden && (
          <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-[10px] font-semibold shrink-0">
            Oculto
          </span>
        )}
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {isCustom && onOpen && (
          <button
            type="button"
            onClick={onOpen}
            aria-label={`Abrir módulo ${label}`}
            title="Abrir módulo"
            className="p-1 rounded border border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          type="button"
          onClick={onToggleEdit}
          aria-label={`Editar módulo ${label}`}
          title="Editar nome, ícone e cor"
          className={`p-1 rounded border transition-colors ${
            isEditing
              ? 'border-indigo-500 bg-indigo-600 text-white'
              : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Edit3 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          disabled={!canHide}
          onClick={onToggleHidden}
          aria-label={isHidden ? `Exibir módulo ${label}` : `Ocultar módulo ${label}`}
          title={!canHide ? 'Configurações permanece sempre visível' : isHidden ? 'Exibir no menu lateral' : 'Ocultar do menu lateral'}
          className={`p-1 rounded border disabled:opacity-30 transition-colors ${
            isHidden
              ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
              : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {isHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
        </button>
        {isCustom && onDeleteCustom && (
          <button
            type="button"
            onClick={onDeleteCustom}
            aria-label={`Excluir módulo ${label}`}
            title="Mover módulo para a Lixeira"
            className="p-1 rounded border border-rose-200 dark:border-rose-900 text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          type="button"
          disabled={index === 0}
          onClick={onMoveTop}
          aria-label={`Mover ${label} para o topo`}
          title="Mover para o topo"
          className="p-1 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-30"
        >
          <ArrowUpToLine className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          disabled={index === 0}
          onClick={onMoveUp}
          aria-label={`Subir módulo ${label}`}
          title="Subir"
          className="p-1 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-30"
        >
          <ArrowUp className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          disabled={index === total - 1}
          onClick={onMoveDown}
          aria-label={`Descer módulo ${label}`}
          title="Descer"
          className="p-1 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-30"
        >
          <ArrowDown className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export const SettingsModule: React.FC = () => {
  const {
    sessionMode,
    firebaseUser,
    authError,
    authErrorCode,
    authBusy,
    workspaces,
    activeWorkspace,
    selectWorkspace,
    createNewWorkspace,
    deleteWorkspace,
    clearTemplateSeeds,
    importModuleTemplate,
    handleGoogleSignIn,
    handleEmailSignIn,
    handleEmailRegister,
    handleSignOut,
    exportJsonBackup,
    importJsonBackup,
    updateWorkspace,
    setActiveModule,
  } = usePlatform();

  const [newWsName, setNewWsName] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [showEmailConnect, setShowEmailConnect] = useState(false);
  const [connectMode, setConnectMode] = useState<'login' | 'register'>('login');
  const [connectName, setConnectName] = useState('');
  const [connectEmail, setConnectEmail] = useState('');
  const [connectPassword, setConnectPassword] = useState('');

  // Module Order, Edit, Hide & Custom Module Create
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  const customModules = useMemo(() => activeWorkspace.customModules || [], [activeWorkspace.customModules]);
  const moduleOverrides = useMemo(() => activeWorkspace.moduleOverrides || {}, [activeWorkspace.moduleOverrides]);
  const moduleOrder = useMemo(
    () => normalizeModuleOrder(activeWorkspace.moduleOrder, customModules),
    [activeWorkspace.moduleOrder, customModules],
  );
  const navMap = useMemo(() => new Map(NAV_ITEMS.map((i) => [i.key, i])), []);
  const customMap = useMemo(() => new Map(customModules.map((m) => [m.id, m])), [customModules]);

  const [showCreateModule, setShowCreateModule] = useState(false);
  const [newModName, setNewModName] = useState('');
  const [newModDesc, setNewModDesc] = useState('');
  const [newModIcon, setNewModIcon] = useState('FolderKanban');
  const [newModColor, setNewModColor] = useState('#6366F1');
  const [newModFolder, setNewModFolder] = useState('');

  const [editingModuleKey, setEditingModuleKey] = useState<ModuleKey | null>(null);
  const [editModLabel, setEditModLabel] = useState('');
  const [editModDesc, setEditModDesc] = useState('');
  const [editModIcon, setEditModIcon] = useState('');
  const [editModColor, setEditModColor] = useState('#6366F1');
  const [editModFolder, setEditModFolder] = useState('');

  const hiddenCount = useMemo(
    () =>
      moduleOrder.filter((k) => k !== 'configuracoes' && Boolean(moduleOverrides[k]?.hidden)).length,
    [moduleOrder, moduleOverrides],
  );

  const commitModuleOrder = (nextOrder: ModuleKey[], msg = 'Ordem dos módulos atualizada.') => {
    updateWorkspace((ws) => ({ ...ws, moduleOrder: nextOrder }), msg);
  };

  const handleModuleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = moduleOrder.indexOf(active.id as ModuleKey);
    const newIndex = moduleOrder.indexOf(over.id as ModuleKey);
    if (oldIndex < 0 || newIndex < 0) return;
    commitModuleOrder(arrayMove(moduleOrder, oldIndex, newIndex));
  };

  const moveModule = (index: number, targetIndex: number) => {
    if (targetIndex < 0 || targetIndex >= moduleOrder.length || index === targetIndex) return;
    commitModuleOrder(arrayMove(moduleOrder, index, targetIndex));
  };

  const handleToggleModuleHidden = (key: ModuleKey, label: string) => {
    if (key === 'configuracoes') return;
    const currentlyHidden = Boolean(moduleOverrides[key]?.hidden);
    updateWorkspace(
      (ws) => ({
        ...ws,
        moduleOverrides: {
          ...(ws.moduleOverrides || {}),
          [key]: {
            ...(ws.moduleOverrides?.[key] || {}),
            hidden: !currentlyHidden,
          },
        },
      }),
      currentlyHidden ? `Módulo "${label}" exibido no menu lateral.` : `Módulo "${label}" ocultado do menu lateral.`,
    );
  };

  const handleUnhideAllModules = () => {
    updateWorkspace((ws) => {
      const nextOverrides: Record<string, (typeof moduleOverrides)[string]> = {};
      Object.entries(ws.moduleOverrides || {}).forEach(([k, v]) => {
        nextOverrides[k] = { ...v, hidden: false };
      });
      return { ...ws, moduleOverrides: nextOverrides };
    }, 'Todos os módulos ocultos foram exibidos novamente.');
  };

  const handleOpenModuleEditor = (key: ModuleKey) => {
    if (editingModuleKey === key) {
      setEditingModuleKey(null);
      return;
    }
    const builtin = navMap.get(key);
    const custom = customMap.get(key);
    const ov = moduleOverrides[key];
    setEditingModuleKey(key);
    setEditModLabel(ov?.label || custom?.name || builtin?.label || '');
    setEditModDesc(custom?.description || '');
    setEditModIcon(ov?.icon || custom?.icon || '');
    setEditModColor(ov?.colorHex || custom?.colorHex || '#6366F1');
    setEditModFolder(custom?.folderUrl || '');
  };

  const handleSaveModuleEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingModuleKey || !editModLabel.trim()) return;
    const isCustom = customMap.has(editingModuleKey);
    const cleanLabel = editModLabel.trim();

    updateWorkspace(
      (ws) => {
        const nextOverrides = {
          ...(ws.moduleOverrides || {}),
          [editingModuleKey]: {
            ...(ws.moduleOverrides?.[editingModuleKey] || {}),
            label: cleanLabel,
            icon: editModIcon || undefined,
            colorHex: editModColor || undefined,
          },
        };
        const nextCustom = isCustom
          ? (ws.customModules || []).map((m) =>
              m.id === editingModuleKey
                ? {
                    ...m,
                    name: cleanLabel,
                    description: editModDesc.trim(),
                    icon: editModIcon || m.icon,
                    colorHex: editModColor || m.colorHex,
                    folderUrl: editModFolder.trim() || undefined,
                  }
                : m,
            )
          : ws.customModules;
        return {
          ...ws,
          moduleOverrides: nextOverrides,
          customModules: nextCustom,
        };
      },
      `Módulo "${cleanLabel}" atualizado.`,
    );
    setEditingModuleKey(null);
  };

  const handleResetBuiltinOverride = (key: ModuleKey) => {
    updateWorkspace((ws) => {
      const nextOverrides = { ...(ws.moduleOverrides || {}) };
      delete nextOverrides[key];
      return { ...ws, moduleOverrides: nextOverrides };
    }, 'Configuração padrão do módulo restaurada.');
    setEditingModuleKey(null);
  };

  const handleCreateCustomModule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newModName.trim()) return;
    const id = `custom-mod-${Date.now()}`;
    const newMod: CustomModuleDefinition = {
      id,
      name: newModName.trim(),
      description: newModDesc.trim(),
      icon: newModIcon || 'FolderKanban',
      colorHex: newModColor || '#6366F1',
      folderUrl: newModFolder.trim() || undefined,
      items: [],
      createdAt: new Date().toISOString(),
    };

    updateWorkspace((ws) => {
      const nextCustom = [...(ws.customModules || []), newMod];
      const baseOrder = normalizeModuleOrder(ws.moduleOrder, ws.customModules);
      const cfgIndex = baseOrder.indexOf('configuracoes');
      const nextOrder =
        cfgIndex >= 0
          ? [...baseOrder.slice(0, cfgIndex), id, ...baseOrder.slice(cfgIndex)]
          : [...baseOrder, id];
      return {
        ...ws,
        customModules: nextCustom,
        moduleOrder: nextOrder,
      };
    }, `Novo módulo "${newMod.name}" criado no menu lateral.`);

    setNewModName('');
    setNewModDesc('');
    setNewModIcon('FolderKanban');
    setNewModColor('#6366F1');
    setNewModFolder('');
    setShowCreateModule(false);
  };

  const handleDeleteCustomModule = (mod: CustomModuleDefinition) => {
    if (editingModuleKey === mod.id) setEditingModuleKey(null);
    updateWorkspace((ws) => {
      const nextCustom = (ws.customModules || []).filter((m) => m.id !== mod.id);
      const nextOverrides = { ...(ws.moduleOverrides || {}) };
      delete nextOverrides[mod.id];
      return {
        ...ws,
        customModules: nextCustom,
        moduleOverrides: nextOverrides,
        moduleOrder: normalizeModuleOrder(
          (ws.moduleOrder || []).filter((k) => k !== mod.id),
          nextCustom,
        ),
      };
    }, `Módulo "${mod.name}" movido para a Lixeira.`);
  };

  // Bulk Edit Across All Pages
  const [bulkMode, setBulkMode] = useState<'replace' | 'batch'>('replace');
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [selectedBulkPages, setSelectedBulkPages] = useState<Set<BulkPageKey>>(
    () => new Set(BULK_PAGE_OPTIONS.map((p) => p.key)),
  );
  const [bulkFeedback, setBulkFeedback] = useState<string | null>(null);

  const replacePreview = useMemo(() => {
    if (!findText) return null;
    return applyGlobalTextReplace(activeWorkspace, findText, replaceText, selectedBulkPages, caseSensitive);
  }, [activeWorkspace, findText, replaceText, selectedBulkPages, caseSensitive]);

  const toggleBulkPage = (page: BulkPageKey) => {
    setSelectedBulkPages((prev) => {
      const next = new Set(prev);
      if (next.has(page)) next.delete(page);
      else next.add(page);
      return next;
    });
  };

  const handleApplyGlobalReplace = () => {
    if (!findText || !replacePreview || replacePreview.totalReplacements === 0) return;
    const count = replacePreview.totalReplacements;
    const updatedWs = replacePreview.workspace;
    updateWorkspace(() => updatedWs, `${count} ocorrência(s) substituída(s) em massa.`);
    setBulkFeedback(`${count} ocorrência(s) substituída(s) com sucesso. Use "Desfazer" no aviso se precisar reverter.`);
    setFindText('');
    setReplaceText('');
  };

  // Batch Edit by Page/Entity
  const [batchEntity, setBatchEntity] = useState<BatchEntity>('tasks');
  const [batchSearch, setBatchSearch] = useState('');
  const [batchSelectedIds, setBatchSelectedIds] = useState<Set<string>>(new Set());

  // Batch field values
  const [batchPillar, setBatchPillar] = useState('');
  const [batchTaskStatus, setBatchTaskStatus] = useState<TaskStatus | ''>('');
  const [batchAssignee, setBatchAssignee] = useState('');
  const [batchShiftDays, setBatchShiftDays] = useState<number>(0);
  const [batchFolderUrl, setBatchFolderUrl] = useState('');
  const [batchSubDone, setBatchSubDone] = useState<'' | 'done' | 'pending'>('');
  const [batchBudgetStatus, setBatchBudgetStatus] = useState<BudgetTransaction['status'] | ''>('');
  const [batchCostCenter, setBatchCostCenter] = useState('');
  const [batchDeckName, setBatchDeckName] = useState('');
  const [batchVehicleColor, setBatchVehicleColor] = useState('');
  const [batchProductStatus, setBatchProductStatus] = useState<ProductServiceItem['status'] | ''>('');
  const [batchContentStage, setBatchContentStage] = useState<ContentPiece['stage'] | ''>('');

  const batchItems = useMemo(() => {
    const q = batchSearch.trim().toLowerCase();
    const match = (s: string) => !q || s.toLowerCase().includes(q);
    if (batchEntity === 'tasks') {
      return activeWorkspace.tasks
        .filter((t) => match(`${t.eapCode} ${t.title} ${t.pillar} ${t.assigneeName} ${t.status}`))
        .map((t) => ({ id: t.id, title: `${t.eapCode} · ${t.title}`, meta: `${t.pillar} · ${t.status} · ${t.startDate} → ${t.endDate} · ${t.assigneeName}` }));
    }
    if (batchEntity === 'subtasks') {
      return activeWorkspace.subtasks
        .filter((s) => match(`${s.title} ${s.assigneeName}`))
        .map((s) => ({ id: s.id, title: s.title, meta: `${s.isCompleted ? 'Concluída' : 'Pendente'} · ${s.assigneeName} · ${s.startDate || s.dueDate || 'sem data'}` }));
    }
    if (batchEntity === 'budget') {
      return activeWorkspace.transactions
        .filter((t) => match(`${t.description} ${t.costCenter} ${t.category} ${t.status}`))
        .map((t) => ({ id: t.id, title: t.description, meta: `${t.costCenter} · R$ ${t.actualAmount.toLocaleString('pt-BR')} · ${t.status}` }));
    }
    if (batchEntity === 'flashcards') {
      return activeWorkspace.flashcards
        .filter((c) => match(`${c.deckName} ${c.frontText}`))
        .map((c) => ({ id: c.id, title: c.frontText.slice(0, 72), meta: `Baralho: ${c.deckName} · ${c.cardType}` }));
    }
    if (batchEntity === 'vehicles') {
      return activeWorkspace.vehicles
        .filter((v) => match(`${v.name} ${v.subtitle}`))
        .map((v) => ({ id: v.id, title: v.name, meta: `${v.subtitle} · Cor: ${v.color || '#EF4444'}` }));
    }
    if (batchEntity === 'products') {
      return activeWorkspace.productsServices
        .filter((p) => match(`${p.sku} ${p.name} ${p.businessUnit} ${p.status}`))
        .map((p) => ({ id: p.id, title: `${p.sku} · ${p.name}`, meta: `${p.businessUnit} · ${p.status} · R$ ${p.salePrice}` }));
    }
    return activeWorkspace.contentPieces
      .filter((c) => match(`${c.title} ${c.channel} ${c.stage}`))
      .map((c) => ({ id: c.id, title: c.title, meta: `${c.channel} · ${c.stage} · ${c.publishDate}` }));
  }, [activeWorkspace, batchEntity, batchSearch]);

  const toggleBatchItem = (id: string) => {
    setBatchSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleApplyBatchEdit = () => {
    if (batchSelectedIds.size === 0) return;
    const ids = new Set(batchSelectedIds);
    const count = ids.size;

    if (batchEntity === 'tasks') {
      updateWorkspace(
        (ws) => ({
          ...ws,
          tasks: ws.tasks.map((t) => {
            if (!ids.has(t.id)) return t;
            return {
              ...t,
              pillar: batchPillar || t.pillar,
              status: batchTaskStatus || t.status,
              progress: batchTaskStatus === 'Concluído' ? 100 : t.progress,
              assigneeName: batchAssignee.trim() || t.assigneeName,
              folderUrl: batchFolderUrl.trim() || t.folderUrl,
              startDate: batchShiftDays ? shiftIsoDate(t.startDate, batchShiftDays) : t.startDate,
              endDate: batchShiftDays ? shiftIsoDate(t.endDate, batchShiftDays) : t.endDate,
            };
          }),
        }),
        `${count} tarefa(s) atualizada(s) em lote.`,
      );
    } else if (batchEntity === 'subtasks') {
      updateWorkspace(
        (ws) => ({
          ...ws,
          subtasks: ws.subtasks.map((s) => {
            if (!ids.has(s.id)) return s;
            return {
              ...s,
              isCompleted: batchSubDone === '' ? s.isCompleted : batchSubDone === 'done',
              assigneeName: batchAssignee.trim() || s.assigneeName,
              startDate: batchShiftDays && s.startDate ? shiftIsoDate(s.startDate, batchShiftDays) : s.startDate,
              endDate: batchShiftDays && s.endDate ? shiftIsoDate(s.endDate, batchShiftDays) : s.endDate,
              dueDate: batchShiftDays && s.dueDate ? shiftIsoDate(s.dueDate, batchShiftDays) : s.dueDate,
            };
          }),
        }),
        `${count} subtarefa(s) atualizada(s) em lote.`,
      );
    } else if (batchEntity === 'budget') {
      updateWorkspace(
        (ws) => ({
          ...ws,
          transactions: ws.transactions.map((t) => {
            if (!ids.has(t.id)) return t;
            return {
              ...t,
              status: batchBudgetStatus || t.status,
              costCenter: batchCostCenter.trim() || t.costCenter,
              fileUrl: batchFolderUrl.trim() || t.fileUrl,
            };
          }),
        }),
        `${count} lançamento(s) atualizado(s) em lote.`,
      );
    } else if (batchEntity === 'flashcards') {
      if (!batchDeckName.trim()) return;
      updateWorkspace(
        (ws) => ({
          ...ws,
          flashcards: ws.flashcards.map((c) => (ids.has(c.id) ? { ...c, deckName: batchDeckName.trim() } : c)),
        }),
        `${count} flashcard(s) movido(s) para "${batchDeckName.trim()}".`,
      );
    } else if (batchEntity === 'vehicles') {
      if (!batchVehicleColor) return;
      updateWorkspace(
        (ws) => ({
          ...ws,
          vehicles: ws.vehicles.map((v) => (ids.has(v.id) ? { ...v, color: batchVehicleColor } : v)),
        }),
        `Cor atualizada em ${count} veículo(s).`,
      );
    } else if (batchEntity === 'products') {
      updateWorkspace(
        (ws) => ({
          ...ws,
          productsServices: ws.productsServices.map((p) =>
            ids.has(p.id)
              ? {
                  ...p,
                  status: batchProductStatus || p.status,
                  folderUrl: batchFolderUrl.trim() || p.folderUrl,
                }
              : p,
          ),
        }),
        `${count} produto(s)/serviço(s) atualizado(s) em lote.`,
      );
    } else if (batchEntity === 'content') {
      updateWorkspace(
        (ws) => ({
          ...ws,
          contentPieces: ws.contentPieces.map((c) =>
            ids.has(c.id)
              ? {
                  ...c,
                  stage: batchContentStage || c.stage,
                  publishDate: batchShiftDays ? shiftIsoDate(c.publishDate, batchShiftDays) : c.publishDate,
                }
              : c,
          ),
        }),
        `${count} conteúdo(s) atualizado(s) em lote.`,
      );
    }

    setBulkFeedback(`Alteração em lote aplicada a ${count} registro(s).`);
    setBatchSelectedIds(new Set());
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = importJsonBackup(String(reader.result || ''));
      setImportStatus(ok ? 'Backup JSON importado com sucesso!' : 'Arquivo JSON inválido.');
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 max-w-7xl">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Configurações, Perfil & Dados
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Planilha completa do cronograma e tarefas, edição em massa, módulos do menu lateral, lixeira, conta e backups
        </p>
      </div>

      {/* SECTION: SPREADSHEET ENVIRONMENT FOR SCHEDULE & TASKS */}
      <ScheduleSpreadsheetEditor />

      {/* SECTION: MODULE MANAGER (CREATE, EDIT, HIDE, REORDER) */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-semibold text-base flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Módulos no Menu Lateral (Criar, Editar, Ocultar e Ordenar)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Crie novos módulos, edite nome/ícone/cor, oculte do menu lateral ou arraste para reordenar em tempo real
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {hiddenCount > 0 && (
              <button
                type="button"
                onClick={handleUnhideAllModules}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200 text-xs font-medium hover:bg-amber-100"
              >
                <Eye className="w-3.5 h-3.5" /> Exibir Ocultos ({hiddenCount})
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                commitModuleOrder(
                  normalizeModuleOrder([...DEFAULT_MODULE_ORDER], customModules),
                  'Ordem padrão dos módulos restaurada.',
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Restaurar Ordem
            </button>
            <button
              type="button"
              onClick={() => setShowCreateModule((v) => !v)}
              data-testid="btn-new-module"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" /> Novo Módulo
            </button>
          </div>
        </div>

        {/* Create New Custom Module Form */}
        {showCreateModule && (
          <form
            onSubmit={handleCreateCustomModule}
            data-testid="create-module-form"
            className="rounded-xl border border-indigo-300 dark:border-indigo-800 bg-indigo-50/40 dark:bg-indigo-950/20 p-4 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                Criar Novo Módulo Personalizado
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModule(false)}
                aria-label="Fechar criação de módulo"
                className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300">Nome do Módulo</span>
                <input
                  type="text"
                  required
                  value={newModName}
                  onChange={(e) => setNewModName(e.target.value)}
                  placeholder="Ex.: Laboratório IoT, Biblioteca, Viagens..."
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300">Link de Pasta / Arquivos (opcional)</span>
                <input
                  type="url"
                  value={newModFolder}
                  onChange={(e) => setNewModFolder(e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="font-semibold text-slate-600 dark:text-slate-300">Descrição</span>
              <input
                type="text"
                value={newModDesc}
                onChange={(e) => setNewModDesc(e.target.value)}
                placeholder="Breve objetivo deste novo módulo..."
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </label>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <span className="font-semibold text-slate-600 dark:text-slate-300 block">Ícone</span>
                <div className="flex flex-wrap gap-1.5">
                  {MODULE_ICON_OPTIONS.slice(0, 18).map((opt) => {
                    const OptIcon = opt.icon;
                    const selected = newModIcon === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setNewModIcon(opt.key)}
                        title={opt.label}
                        aria-label={`Ícone ${opt.label}`}
                        className={`p-1.5 rounded-lg border transition-colors ${
                          selected
                            ? 'border-indigo-500 bg-indigo-600 text-white'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <OptIcon className="w-3.5 h-3.5" />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="font-semibold text-slate-600 dark:text-slate-300 block">Cor de Destaque</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {MODULE_COLOR_PRESETS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setNewModColor(hex)}
                      aria-label={`Selecionar cor ${hex}`}
                      className={`w-6 h-6 rounded-full border-2 transition-transform ${
                        newModColor === hex ? 'border-slate-900 dark:border-white scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <input
                    type="color"
                    aria-label="Cor personalizada do novo módulo"
                    value={newModColor}
                    onChange={(e) => setNewModColor(e.target.value)}
                    className="w-7 h-6 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowCreateModule(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-medium"
              >
                Cancelar
              </button>
              <button
                type="submit"
                data-testid="btn-submit-new-module"
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
              >
                <Check className="w-3.5 h-3.5" /> Criar Módulo
              </button>
            </div>
          </form>
        )}

        {/* Inline Edit Form for Selected Module */}
        {editingModuleKey && (
          <form
            onSubmit={handleSaveModuleEdit}
            data-testid="edit-module-form"
            className="rounded-xl border border-cyan-300 dark:border-cyan-800 bg-cyan-50/40 dark:bg-cyan-950/20 p-4 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                Editar Módulo: {editModLabel || editingModuleKey}
              </h3>
              <div className="flex items-center gap-2">
                {!customMap.has(editingModuleKey) && moduleOverrides[editingModuleKey] && (
                  <button
                    type="button"
                    onClick={() => handleResetBuiltinOverride(editingModuleKey)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800"
                  >
                    <RotateCcw className="w-3 h-3" /> Restaurar Padrão
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setEditingModuleKey(null)}
                  aria-label="Fechar edição de módulo"
                  className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300">Nome exibido no Menu</span>
                <input
                  type="text"
                  required
                  value={editModLabel}
                  onChange={(e) => setEditModLabel(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>

              <div className="space-y-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300 block">Cor do Ícone</span>
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  {MODULE_COLOR_PRESETS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setEditModColor(hex)}
                      aria-label={`Cor ${hex}`}
                      className={`w-6 h-6 rounded-full border-2 ${
                        editModColor === hex ? 'border-slate-900 dark:border-white scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <input
                    type="color"
                    aria-label="Cor personalizada do módulo"
                    value={editModColor}
                    onChange={(e) => setEditModColor(e.target.value)}
                    className="w-7 h-6 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {customMap.has(editingModuleKey) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">Descrição</span>
                  <input
                    type="text"
                    value={editModDesc}
                    onChange={(e) => setEditModDesc(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">Link de Pasta / Arquivos</span>
                  <input
                    type="url"
                    value={editModFolder}
                    onChange={(e) => setEditModFolder(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </label>
              </div>
            )}

            <div className="space-y-1.5">
              <span className="font-semibold text-slate-600 dark:text-slate-300 block">Ícone do Módulo</span>
              <div className="flex flex-wrap gap-1.5">
                {MODULE_ICON_OPTIONS.map((opt) => {
                  const OptIcon = opt.icon;
                  const selected = editModIcon === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setEditModIcon(opt.key)}
                      title={opt.label}
                      aria-label={`Escolher ícone ${opt.label}`}
                      className={`p-1.5 rounded-lg border transition-colors ${
                        selected
                          ? 'border-cyan-600 bg-cyan-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <OptIcon className="w-3.5 h-3.5" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditingModuleKey(null)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-medium"
              >
                Cancelar
              </button>
              <button
                type="submit"
                data-testid="btn-save-module-edit"
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white font-semibold"
              >
                <Check className="w-3.5 h-3.5" /> Salvar Alterações
              </button>
            </div>
          </form>
        )}

        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleModuleDragEnd}>
          <SortableContext items={moduleOrder} strategy={verticalListSortingStrategy}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {moduleOrder.map((key, idx) => {
                const builtin = navMap.get(key);
                const custom = customMap.get(key);
                if (!builtin && !custom) return null;
                const ov = moduleOverrides[key];
                const resolvedLabel = ov?.label?.trim() || custom?.name || builtin?.label || key;
                const resolvedIcon = ov?.icon
                  ? resolveModuleIcon(ov.icon, builtin?.icon)
                  : custom
                    ? resolveModuleIcon(custom.icon)
                    : builtin!.icon;
                const resolvedColor = ov?.colorHex || custom?.colorHex;
                const isHidden = key === 'configuracoes' ? false : Boolean(ov?.hidden);
                return (
                  <SortableModuleRow
                    key={key}
                    moduleKey={key}
                    index={idx}
                    total={moduleOrder.length}
                    label={resolvedLabel}
                    colorHex={resolvedColor}
                    isHidden={isHidden}
                    isCustom={Boolean(custom)}
                    canHide={key !== 'configuracoes'}
                    isEditing={editingModuleKey === key}
                    Icon={resolvedIcon}
                    onMoveUp={() => moveModule(idx, idx - 1)}
                    onMoveDown={() => moveModule(idx, idx + 1)}
                    onMoveTop={() => moveModule(idx, 0)}
                    onToggleHidden={() => handleToggleModuleHidden(key, resolvedLabel)}
                    onToggleEdit={() => handleOpenModuleEditor(key)}
                    onOpen={custom ? () => setActiveModule(custom.id) : undefined}
                    onDeleteCustom={custom ? () => handleDeleteCustomModule(custom) : undefined}
                  />
                );
              })}
            </div>
          </SortableContext>
        </DndContext>
      </section>

      {/* SECTION: TRASH BIN (LIXEIRA) */}
      <TrashBinSection />

      {/* SECTION: BULK EDIT ACROSS ALL PAGES */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-semibold text-base flex items-center gap-2">
              <Replace className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Edição em Massa (Todas as Páginas)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Substitua termos em toda a plataforma com prévia em tempo real ou edite vários registros de uma página de uma vez
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setBulkMode('replace')}
              className={`px-3 py-1.5 rounded-md font-medium ${
                bulkMode === 'replace'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Substituir em Todas as Páginas
            </button>
            <button
              type="button"
              onClick={() => {
                setBulkMode('batch');
                setBatchSelectedIds(new Set());
              }}
              className={`px-3 py-1.5 rounded-md font-medium ${
                bulkMode === 'batch'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Edição em Lote por Página
            </button>
          </div>
        </div>

        {bulkFeedback && (
          <div className="px-3.5 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300 flex items-center justify-between">
            <span>{bulkFeedback}</span>
            <button type="button" onClick={() => setBulkFeedback(null)} className="font-semibold underline">
              Fechar
            </button>
          </div>
        )}

        {bulkMode === 'replace' ? (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block font-medium mb-1">Localizar texto (em todas as páginas marcadas)</label>
                <input
                  type="text"
                  value={findText}
                  onChange={(e) => setFindText(e.target.value)}
                  placeholder="Ex.: Nome 1, Pessoal, Satélite..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Substituir por</label>
                <input
                  type="text"
                  value={replaceText}
                  onChange={(e) => setReplaceText(e.target.value)}
                  placeholder="Novo texto..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  Páginas incluídas ({selectedBulkPages.size}/{BULK_PAGE_OPTIONS.length})
                </span>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={caseSensitive}
                      onChange={(e) => setCaseSensitive(e.target.checked)}
                    />
                    Diferenciar maiúsculas/minúsculas
                  </label>
                  <button
                    type="button"
                    onClick={() => setSelectedBulkPages(new Set(BULK_PAGE_OPTIONS.map((p) => p.key)))}
                    className="text-indigo-600 dark:text-indigo-400 font-medium hover:underline"
                  >
                    Selecionar Todas
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedBulkPages(new Set())}
                    className="text-slate-500 hover:underline"
                  >
                    Limpar
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                {BULK_PAGE_OPTIONS.map((pg) => {
                  const checked = selectedBulkPages.has(pg.key);
                  const count = replacePreview?.byPage[pg.key] || 0;
                  return (
                    <label
                      key={pg.key}
                      className={`flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-lg border cursor-pointer ${
                        checked
                          ? 'border-indigo-400 bg-indigo-50/40 dark:bg-indigo-950/30 text-slate-900 dark:text-white'
                          : 'border-slate-200 dark:border-slate-800 text-slate-500'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <input type="checkbox" checked={checked} onChange={() => toggleBulkPage(pg.key)} />
                        <span className="truncate">{pg.label}</span>
                      </span>
                      {findText && count > 0 && (
                        <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300 shrink-0">{count}</span>
                      )}
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="text-slate-600 dark:text-slate-300">
                {findText ? (
                  <>
                    Prévia em tempo real:{' '}
                    <strong className="font-mono text-indigo-600 dark:text-indigo-400">
                      {replacePreview?.totalReplacements || 0} ocorrência(s)
                    </strong>{' '}
                    encontrada(s) nas páginas selecionadas.
                  </>
                ) : (
                  'Digite um termo em "Localizar texto" para ver a contagem em todas as páginas.'
                )}
              </div>
              <button
                type="button"
                disabled={!findText || !replacePreview || replacePreview.totalReplacements === 0}
                onClick={handleApplyGlobalReplace}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold disabled:opacity-40"
              >
                <Check className="w-3.5 h-3.5" /> Aplicar Substituição em Massa
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ['tasks', `Tarefas (${activeWorkspace.tasks.length})`],
                  ['subtasks', `Subtarefas (${activeWorkspace.subtasks.length})`],
                  ['budget', `Orçamento (${activeWorkspace.transactions.length})`],
                  ['flashcards', `Flashcards (${activeWorkspace.flashcards.length})`],
                  ['vehicles', `Veículos (${activeWorkspace.vehicles.length})`],
                  ['products', `Produtos (${activeWorkspace.productsServices.length})`],
                  ['content', `Conteúdo (${activeWorkspace.contentPieces.length})`],
                ] as Array<[BatchEntity, string]>
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setBatchEntity(k);
                    setBatchSelectedIds(new Set());
                    setBatchSearch('');
                  }}
                  className={`px-3 py-1.5 rounded-lg border font-medium ${
                    batchEntity === k
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={batchSearch}
                  onChange={(e) => setBatchSearch(e.target.value)}
                  placeholder="Filtrar registros desta página..."
                  className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <button
                type="button"
                onClick={() => setBatchSelectedIds(new Set(batchItems.map((i) => i.id)))}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-medium"
              >
                Selecionar Todos ({batchItems.length})
              </button>
              <button
                type="button"
                onClick={() => setBatchSelectedIds(new Set())}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-500"
              >
                Limpar ({batchSelectedIds.size})
              </button>
            </div>

            <div className="max-h-56 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
              {batchItems.length === 0 ? (
                <div className="p-4 text-slate-500 text-center">Nenhum registro encontrado.</div>
              ) : (
                batchItems.map((item) => (
                  <label
                    key={item.id}
                    className="flex items-center gap-3 px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={batchSelectedIds.has(item.id)}
                      onChange={() => toggleBatchItem(item.id)}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-slate-900 dark:text-slate-100 truncate">{item.title}</div>
                      <div className="text-[11px] text-slate-500 truncate">{item.meta}</div>
                    </div>
                  </label>
                ))
              )}
            </div>

            {/* Context-aware Batch Controls */}
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="font-semibold text-slate-700 dark:text-slate-200">
                Campos a aplicar nos {batchSelectedIds.size} item(ns) selecionado(s) (deixe em branco para manter atual):
              </div>

              {batchEntity === 'tasks' && (
                <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                  <select
                    aria-label="Novo pilar em lote"
                    value={batchPillar}
                    onChange={(e) => setBatchPillar(e.target.value)}
                    className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="">Manter Pilar</option>
                    {activeWorkspace.pillars.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Novo status em lote"
                    value={batchTaskStatus}
                    onChange={(e) => setBatchTaskStatus(e.target.value as TaskStatus | '')}
                    className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="">Manter Status</option>
                    <option value="Backlog">Backlog</option>
                    <option value="Não iniciado">Não iniciado</option>
                    <option value="Em andamento">Em andamento</option>
                    <option value="Em revisão">Em revisão</option>
                    <option value="Concluído">Concluído</option>
                  </select>
                  <input
                    type="text"
                    value={batchAssignee}
                    onChange={(e) => setBatchAssignee(e.target.value)}
                    placeholder="Responsável (opcional)"
                    className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                  <input
                    type="number"
                    value={batchShiftDays}
                    onChange={(e) => setBatchShiftDays(Number(e.target.value))}
                    placeholder="Deslocar dias (±)"
                    className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                  <input
                    type="url"
                    value={batchFolderUrl}
                    onChange={(e) => setBatchFolderUrl(e.target.value)}
                    placeholder="Link da pasta..."
                    className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
              )}

              {batchEntity === 'subtasks' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <select
                    aria-label="Status subtarefas em lote"
                    value={batchSubDone}
                    onChange={(e) => setBatchSubDone(e.target.value as '' | 'done' | 'pending')}
                    className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="">Manter conclusão</option>
                    <option value="done">Marcar todas como Concluídas</option>
                    <option value="pending">Marcar todas como Pendentes</option>
                  </select>
                  <input
                    type="text"
                    value={batchAssignee}
                    onChange={(e) => setBatchAssignee(e.target.value)}
                    placeholder="Novo responsável..."
                    className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                  <input
                    type="number"
                    value={batchShiftDays}
                    onChange={(e) => setBatchShiftDays(Number(e.target.value))}
                    placeholder="Deslocar datas (± dias)"
                    className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
              )}

              {batchEntity === 'budget' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <select
                    aria-label="Status orçamento em lote"
                    value={batchBudgetStatus}
                    onChange={(e) => setBatchBudgetStatus(e.target.value as BudgetTransaction['status'] | '')}
                    className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="">Manter Status</option>
                    <option value="Pago">Pago</option>
                    <option value="Pendente">Pendente</option>
                    <option value="Previsto">Previsto</option>
                  </select>
                  <input
                    type="text"
                    value={batchCostCenter}
                    onChange={(e) => setBatchCostCenter(e.target.value)}
                    placeholder="Novo centro de custo..."
                    className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                  <input
                    type="url"
                    value={batchFolderUrl}
                    onChange={(e) => setBatchFolderUrl(e.target.value)}
                    placeholder="Link de arquivo / pasta..."
                    className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
              )}

              {batchEntity === 'flashcards' && (
                <input
                  type="text"
                  value={batchDeckName}
                  onChange={(e) => setBatchDeckName(e.target.value)}
                  placeholder="Mover flashcards selecionados para o baralho..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              )}

              {batchEntity === 'vehicles' && (
                <div className="flex items-center gap-3">
                  <span>Nova cor dos veículos selecionados:</span>
                  <input
                    type="color"
                    value={batchVehicleColor || '#EF4444'}
                    onChange={(e) => setBatchVehicleColor(e.target.value)}
                    className="w-10 h-8 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                  />
                  <span className="font-mono">{batchVehicleColor || '#EF4444'}</span>
                </div>
              )}

              {batchEntity === 'products' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <select
                    aria-label="Status produtos em lote"
                    value={batchProductStatus}
                    onChange={(e) => setBatchProductStatus(e.target.value as ProductServiceItem['status'] | '')}
                    className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="">Manter Status</option>
                    <option value="Ativo">Ativo</option>
                    <option value="Em desenvolvimento">Em desenvolvimento</option>
                    <option value="Pausado">Pausado</option>
                  </select>
                  <input
                    type="url"
                    value={batchFolderUrl}
                    onChange={(e) => setBatchFolderUrl(e.target.value)}
                    placeholder="Link da pasta / arquivos..."
                    className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
              )}

              {batchEntity === 'content' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <select
                    aria-label="Etapa conteúdo em lote"
                    value={batchContentStage}
                    onChange={(e) => setBatchContentStage(e.target.value as ContentPiece['stage'] | '')}
                    className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="">Manter Etapa</option>
                    <option value="Ideia">Ideia</option>
                    <option value="Roteiro">Roteiro</option>
                    <option value="Produção">Produção</option>
                    <option value="Edição">Edição</option>
                    <option value="Agendado">Agendado</option>
                    <option value="Publicado">Publicado</option>
                  </select>
                  <input
                    type="number"
                    value={batchShiftDays}
                    onChange={(e) => setBatchShiftDays(Number(e.target.value))}
                    placeholder="Deslocar datas de publicação (± dias)"
                    className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={batchSelectedIds.size === 0}
                  onClick={handleApplyBatchEdit}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold disabled:opacity-40"
                >
                  <Check className="w-3.5 h-3.5" /> Aplicar Alteração em Lote ({batchSelectedIds.size})
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Google Account Section */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {firebaseUser?.photoURL ? (
              <img
                src={firebaseUser.photoURL}
                alt={firebaseUser.displayName || 'Perfil'}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-display font-bold flex items-center justify-center">
                {(firebaseUser?.displayName || 'MN').slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-display font-semibold text-base">
                  {firebaseUser?.displayName || 'Sessão Demonstração Local'}
                </span>
                {sessionMode === 'authenticated' && firebaseUser && (
                  <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold">
                    {firebaseUser.provider === 'google' ? 'Google conectado' : 'Conta conectada'}
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-500">
                {firebaseUser?.email || 'Conecte sua conta (Google ou E-mail) para sincronizar todos os workspaces no PostgreSQL'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {sessionMode !== 'authenticated' ? (
              <>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={handleGoogleSignIn}
                  className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium disabled:opacity-60"
                >
                  {authBusy ? 'Conectando...' : 'Conectar Conta Google'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowEmailConnect((v) => !v)}
                  className="px-3.5 py-2 rounded-lg border border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 text-xs font-medium hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                >
                  {showEmailConnect ? 'Fechar E-mail' : 'Entrar com E-mail'}
                </button>
              </>
            ) : null}
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <LogOut className="w-3.5 h-3.5" /> Encerrar Sessão
            </button>
          </div>
        </div>

        {sessionMode !== 'authenticated' && showEmailConnect && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok =
                connectMode === 'register'
                  ? await handleEmailRegister(connectName.trim(), connectEmail.trim(), connectPassword)
                  : await handleEmailSignIn(connectEmail.trim(), connectPassword);
              if (ok) {
                setShowEmailConnect(false);
                setConnectPassword('');
              }
            }}
            className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {connectMode === 'register' ? 'Criar conta por E-mail e Senha' : 'Entrar com E-mail e Senha'}
              </span>
              <div className="flex items-center gap-1 text-[11px]">
                <button
                  type="button"
                  onClick={() => setConnectMode('login')}
                  className={`px-2.5 py-1 rounded ${connectMode === 'login' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-400'}`}
                >
                  Entrar
                </button>
                <button
                  type="button"
                  onClick={() => setConnectMode('register')}
                  className={`px-2.5 py-1 rounded ${connectMode === 'register' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-400'}`}
                >
                  Criar conta
                </button>
              </div>
            </div>
            <div className="grid sm:grid-cols-3 gap-2.5">
              {connectMode === 'register' && (
                <input
                  type="text"
                  value={connectName}
                  onChange={(e) => setConnectName(e.target.value)}
                  placeholder="Seu nome"
                  aria-label="Nome"
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                />
              )}
              <input
                type="email"
                value={connectEmail}
                onChange={(e) => setConnectEmail(e.target.value)}
                placeholder="seu@email.com"
                aria-label="E-mail"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
              <input
                type="password"
                value={connectPassword}
                onChange={(e) => setConnectPassword(e.target.value)}
                placeholder={connectMode === 'register' ? 'Senha (mín. 8 caracteres)' : 'Sua senha'}
                aria-label="Senha"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={authBusy}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-60"
            >
              {authBusy ? 'Conectando...' : connectMode === 'register' ? 'Criar conta e sincronizar' : 'Entrar agora'}
            </button>
          </form>
        )}

        {authError && (
          <UnauthorizedDomainNotice
            errorMessage={authError}
            isUnauthorizedDomain={authErrorCode === 'auth/unauthorized-domain'}
          />
        )}
      </section>

      {/* Workspaces Manager */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <h2 className="font-display font-semibold text-base">Workspaces (Preenchido vs. Vazio)</h2>

        <div className="space-y-2">
          {workspaces.map((ws) => (
            <div
              key={ws.id}
              className={`p-3.5 rounded-lg border flex items-center justify-between gap-3 text-xs ${
                ws.id === activeWorkspace.id
                  ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/30'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div>
                <div className="font-semibold text-sm text-slate-900 dark:text-white">{ws.name}</div>
                <div className="text-slate-500 font-mono">
                  Modo: {ws.mode === 'seeded' ? 'Preenchido (Modelo Completo)' : 'Vazio (Do Zero)'} · {ws.tasks.length} tarefas · {ws.flashcards.length} flashcards
                </div>
              </div>
              <div className="flex items-center gap-2">
                {ws.id !== activeWorkspace.id && (
                  <button
                    type="button"
                    onClick={() => selectWorkspace(ws.id)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-medium"
                  >
                    Ativar
                  </button>
                )}
                {workspaces.length > 1 && (
                  <button
                    type="button"
                    onClick={() => deleteWorkspace(ws.id)}
                    aria-label={`Excluir workspace ${ws.name}`}
                    className="p-1.5 text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2 text-xs">
          <input
            type="text"
            value={newWsName}
            onChange={(e) => setNewWsName(e.target.value)}
            placeholder="Nome do novo workspace..."
            className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
          <button
            type="button"
            onClick={() => {
              createNewWorkspace(newWsName.trim() || 'Workspace Preenchido', 'seeded');
              setNewWsName('');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 text-white font-medium whitespace-nowrap"
          >
            <FolderPlus className="w-3.5 h-3.5" /> Criar Preenchido
          </button>
          <button
            type="button"
            onClick={() => {
              createNewWorkspace(newWsName.trim() || 'Workspace Vazio', 'empty');
              setNewWsName('');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-medium whitespace-nowrap"
          >
            <FolderPlus className="w-3.5 h-3.5" /> Criar Vazio
          </button>
        </div>
      </section>

      {/* Template Seed Controls & Backup */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <h2 className="font-display font-semibold text-base">Dados, Modelos por Módulo & Backup</h2>

        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={clearTemplateSeeds}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-300 dark:border-red-900 text-red-700 dark:text-red-400 font-medium hover:bg-red-50 dark:hover:bg-red-950/30"
          >
            <Eraser className="w-3.5 h-3.5" /> Limpar Dados de Exemplo (preserva seus dados)
          </button>
          <button
            type="button"
            onClick={exportJsonBackup}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium"
          >
            <Download className="w-3.5 h-3.5" /> Exportar Backup (.JSON)
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-medium"
          >
            <Upload className="w-3.5 h-3.5" /> Importar Backup (.JSON)
          </button>
          <input ref={fileRef} type="file" accept=".json" onChange={handleFileImport} className="hidden" />
        </div>

        {importStatus && <div className="text-xs text-emerald-700 dark:text-emerald-400">{importStatus}</div>}

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <div className="text-xs font-medium text-slate-600 dark:text-slate-400">Importar modelo isoladamente por módulo:</div>
          <div className="flex flex-wrap gap-2 text-xs">
            {(
              [
                ['cronograma', 'Cronograma Completo'],
                ['planejamento', 'Planejamento & Casa 3D'],
                ['orcamento', 'Orçamento, BOM & CMV'],
                ['conteudo', 'Conteúdo YouTube/Instagram'],
                ['gestao', 'Gestão & CRM/DRE'],
                ['produtos', 'Produtos & Serviços'],
                ['engenharia', 'Engenharia (Veículos & 3 Meses)'],
                ['equipe', 'Equipe & Micael'],
                ['mapa_mental', 'Mapa Mental'],
                ['alarmes', 'Relógio & Alarmes'],
                ['portfolio', 'Artes, Portfólio & Animação 1 Mês'],
                ['estudos', 'Editais ENEM 2027 Medicina, Provas & FSRS'],
                ['resumos_visuais', 'Resumo (Modelos Coloridos & LaTeX)'],
              ] as Array<[ModuleKey, string]>
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => importModuleTemplate(k)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-indigo-500 text-xs"
              >
                + {lbl}
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
