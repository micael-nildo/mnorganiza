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
  Eraser,
  FolderPlus,
  GripVertical,
  Layers,
  LogOut,
  Replace,
  RotateCcw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { NAV_ITEMS } from '../components/AppShell';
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
  Icon: React.ComponentType<{ className?: string }>;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onMoveTop: () => void;
}> = ({ moduleKey, index, total, label, Icon, onMoveUp, onMoveDown, onMoveTop }) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: moduleKey });
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 text-xs"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Arrastar módulo ${label}`}
          className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-grab active:cursor-grabbing shrink-0"
        >
          <GripVertical className="w-4 h-4" />
        </button>
        <span className="font-mono text-[11px] text-slate-400 w-5 tabular-nums">{String(index + 1).padStart(2, '0')}</span>
        <Icon className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
        <span className="font-medium text-slate-900 dark:text-slate-100 truncate">{label}</span>
      </div>
      <div className="flex items-center gap-1 shrink-0">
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
    authBusy,
    workspaces,
    activeWorkspace,
    selectWorkspace,
    createNewWorkspace,
    deleteWorkspace,
    clearTemplateSeeds,
    importModuleTemplate,
    handleGoogleSignIn,
    handleSignOut,
    exportJsonBackup,
    importJsonBackup,
    updateWorkspace,
  } = usePlatform();

  const [newWsName, setNewWsName] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  // Module Order DnD
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  const moduleOrder = useMemo(() => normalizeModuleOrder(activeWorkspace.moduleOrder), [activeWorkspace.moduleOrder]);
  const navMap = useMemo(() => new Map(NAV_ITEMS.map((i) => [i.key, i])), []);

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
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Configurações, Perfil & Dados
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Edição em massa de todas as páginas, ordenação personalizada dos módulos, conta Google, workspaces e backups
        </p>
      </div>

      {/* SECTION: MODULE ORDER EDITOR */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-semibold text-base flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Ordem dos Módulos no Menu Lateral
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Arraste pelo ícone ou use as setas para reordenar a barra lateral em tempo real
            </p>
          </div>
          <button
            type="button"
            onClick={() => commitModuleOrder([...DEFAULT_MODULE_ORDER], 'Ordem padrão dos módulos restaurada.')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Restaurar Ordem Padrão
          </button>
        </div>

        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleModuleDragEnd}>
          <SortableContext items={moduleOrder} strategy={verticalListSortingStrategy}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {moduleOrder.map((key, idx) => {
                const nav = navMap.get(key);
                if (!nav) return null;
                return (
                  <SortableModuleRow
                    key={key}
                    moduleKey={key}
                    index={idx}
                    total={moduleOrder.length}
                    label={nav.label}
                    Icon={nav.icon}
                    onMoveUp={() => moveModule(idx, idx - 1)}
                    onMoveDown={() => moveModule(idx, idx + 1)}
                    onMoveTop={() => moveModule(idx, 0)}
                  />
                );
              })}
            </div>
          </SortableContext>
        </DndContext>
      </section>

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
                    Google conectado
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-500">
                {firebaseUser?.email || 'Conecte sua conta Google para sincronizar todos os workspaces no PostgreSQL'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {sessionMode !== 'authenticated' ? (
              <button
                type="button"
                disabled={authBusy}
                onClick={handleGoogleSignIn}
                className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium disabled:opacity-60"
              >
                {authBusy ? 'Conectando...' : 'Conectar Conta Google'}
              </button>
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

        {authError && (
          <div role="alert" className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
            {authError}
          </div>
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
                ['estudos', 'Editais Concursos/ENEM/ITA & FSRS'],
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
