import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Circle,
  Edit3,
  ExternalLink,
  Plus,
  Search,
  Settings,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { FolderLinkButton } from '../components/FolderLinkButton';
import { resolveModuleIcon } from '../utils/moduleIcons';
import type { CustomModuleNote } from '../types/platform';

export const CustomModuleView: React.FC<{ moduleId: string }> = ({ moduleId }) => {
  const { activeWorkspace, updateWorkspace, setActiveModule } = usePlatform();

  const customModule = useMemo(
    () => (activeWorkspace.customModules || []).find((m) => m.id === moduleId) || null,
    [activeWorkspace.customModules, moduleId],
  );

  const [search, setSearch] = useState('');
  const [filterDone, setFilterDone] = useState<'all' | 'open' | 'done'>('all');
  const [showForm, setShowForm] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tag, setTag] = useState('');
  const [linkUrl, setLinkUrl] = useState('');

  if (!customModule) {
    return (
      <div className="max-w-3xl mx-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-3">
        <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          Módulo não encontrado
        </h1>
        <p className="text-xs text-slate-500">
          Este módulo pode ter sido removido. Você pode restaurá-lo na Lixeira em Configurações.
        </p>
        <button
          type="button"
          onClick={() => setActiveModule('configuracoes')}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold"
        >
          <Settings className="w-3.5 h-3.5" /> Ir para Configurações
        </button>
      </div>
    );
  }

  const override = activeWorkspace.moduleOverrides?.[customModule.id];
  const displayName = override?.label?.trim() || customModule.name;
  const displayColor = override?.colorHex || customModule.colorHex || '#6366F1';
  const IconComp = resolveModuleIcon(override?.icon || customModule.icon);

  const items = customModule.items || [];
  const filteredItems = items.filter((item) => {
    if (filterDone === 'open' && item.done) return false;
    if (filterDone === 'done' && !item.done) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q) ||
        (item.tag || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const completedCount = items.filter((i) => i.done).length;

  const openCreateForm = () => {
    setEditingItemId(null);
    setTitle('');
    setContent('');
    setTag('');
    setLinkUrl('');
    setShowForm(true);
  };

  const openEditForm = (item: CustomModuleNote) => {
    setEditingItemId(item.id);
    setTitle(item.title);
    setContent(item.content);
    setTag(item.tag || '');
    setLinkUrl(item.linkUrl || '');
    setShowForm(true);
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const nowIso = new Date().toISOString();

    const nextItem: CustomModuleNote = {
      id: editingItemId || `citem-${Date.now()}`,
      title: title.trim(),
      content: content.trim(),
      tag: tag.trim() || undefined,
      linkUrl: linkUrl.trim() || undefined,
      done: editingItemId ? items.find((i) => i.id === editingItemId)?.done || false : false,
      updatedAt: nowIso,
    };

    updateWorkspace(
      (ws) => ({
        ...ws,
        customModules: (ws.customModules || []).map((m) =>
          m.id === customModule.id
            ? {
                ...m,
                items: editingItemId
                  ? m.items.map((it) => (it.id === editingItemId ? nextItem : it))
                  : [nextItem, ...m.items],
              }
            : m,
        ),
      }),
      editingItemId ? `Registro "${nextItem.title}" atualizado.` : `Registro "${nextItem.title}" adicionado em ${displayName}.`,
    );

    setShowForm(false);
    setEditingItemId(null);
  };

  const toggleItemDone = (itemId: string) => {
    updateWorkspace((ws) => ({
      ...ws,
      customModules: (ws.customModules || []).map((m) =>
        m.id === customModule.id
          ? {
              ...m,
              items: m.items.map((it) => (it.id === itemId ? { ...it, done: !it.done, updatedAt: new Date().toISOString() } : it)),
            }
          : m,
      ),
    }));
  };

  const deleteItem = (item: CustomModuleNote) => {
    updateWorkspace(
      (ws) => ({
        ...ws,
        customModules: (ws.customModules || []).map((m) =>
          m.id === customModule.id
            ? { ...m, items: m.items.filter((it) => it.id !== item.id) }
            : m,
        ),
      }),
      `"${item.title}" enviado para a Lixeira.`,
    );
  };

  return (
    <div className="space-y-6 max-w-5xl" data-testid="custom-module-view">
      {/* Header */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs"
            style={{ backgroundColor: displayColor }}
          >
            <IconComp className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {displayName}
              </h1>
              <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-mono text-slate-600 dark:text-slate-300">
                Módulo Personalizado
              </span>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {customModule.description || 'Espaço personalizado para organizar registros, checklists, notas e links.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {customModule.folderUrl && <FolderLinkButton url={customModule.folderUrl} />}
          <button
            type="button"
            onClick={() => setActiveModule('configuracoes')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Settings className="w-3.5 h-3.5" /> Configurar Módulo
          </button>
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-white text-xs font-semibold shadow-xs"
            style={{ backgroundColor: displayColor }}
          >
            <Plus className="w-3.5 h-3.5" /> Novo Registro
          </button>
        </div>
      </div>

      {/* Summary & Filters */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar registros neste módulo..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
          </div>

          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
            {(
              [
                ['all', `Todos (${items.length})`],
                ['open', `Pendentes (${items.length - completedCount})`],
                ['done', `Concluídos (${completedCount})`],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilterDone(k)}
                className={`px-2.5 py-1 rounded-md font-medium ${
                  filterDone === k
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Inline Create / Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSaveItem}
          className="rounded-xl border border-indigo-300 dark:border-indigo-800 bg-indigo-50/40 dark:bg-indigo-950/20 p-4 space-y-3 text-xs"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-sm text-slate-900 dark:text-white">
              {editingItemId ? 'Editar Registro' : `Novo Registro em ${displayName}`}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              aria-label="Fechar formulário"
              className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="space-y-1 md:col-span-2">
              <span className="font-semibold text-slate-600 dark:text-slate-300">Título</span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: Checklist de verificação, Nota importante..."
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-600 dark:text-slate-300">Etiqueta (opcional)</span>
              <input
                type="text"
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                placeholder="Ex.: Prioridade, Referência"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="font-semibold text-slate-600 dark:text-slate-300">Detalhes / Conteúdo</span>
            <textarea
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Escreva notas, passos ou observações..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </label>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="Link de arquivo ou pasta (opcional)..."
              aria-label="Link de arquivo"
              className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-medium"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold"
              >
                <Check className="w-3.5 h-3.5" /> {editingItemId ? 'Salvar' : 'Adicionar'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Items List */}
      <div className="space-y-2.5">
        {filteredItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/40 p-10 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              {items.length === 0
                ? 'Este módulo ainda não tem registros.'
                : 'Nenhum registro encontrado com os filtros atuais.'}
            </p>
            <p className="text-xs text-slate-500">
              Clique em "Novo Registro" para começar a organizar notas, checklists e links aqui.
            </p>
          </div>
        ) : (
          filteredItems.map((item) => (
            <div
              key={item.id}
              className={`rounded-xl border p-4 bg-white dark:bg-slate-900 flex items-start justify-between gap-3 transition-colors ${
                item.done
                  ? 'border-emerald-200/80 dark:border-emerald-900/50 bg-emerald-50/20 dark:bg-emerald-950/10'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => toggleItemDone(item.id)}
                  aria-label={item.done ? `Reabrir ${item.title}` : `Concluir ${item.title}`}
                  className="mt-0.5 text-slate-400 hover:text-emerald-600 shrink-0"
                >
                  {item.done ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Circle className="w-4 h-4" />
                  )}
                </button>
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-sm font-semibold ${
                        item.done
                          ? 'line-through text-slate-400'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {item.title}
                    </span>
                    {item.tag && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                        <Tag className="w-3 h-3" /> {item.tag}
                      </span>
                    )}
                  </div>
                  {item.content && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                      {item.content}
                    </p>
                  )}
                  {item.linkUrl && (
                    <a
                      href={item.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline pt-0.5"
                    >
                      <ExternalLink className="w-3 h-3" /> Abrir link anexado
                    </a>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditForm(item)}
                  aria-label={`Editar ${item.title}`}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteItem(item)}
                  aria-label={`Excluir ${item.title}`}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
