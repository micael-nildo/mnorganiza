import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';

function formatDeletedDate(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.slice(0, 16);
    return d.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export const TrashBinSection: React.FC = () => {
  const {
    activeWorkspace,
    restoreTrashItem,
    restoreAllTrash,
    permanentlyDeleteTrash,
    emptyTrash,
  } = usePlatform();

  const trashItems = useMemo(() => activeWorkspace.trashItems || [], [activeWorkspace.trashItems]);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmEmptyAll, setConfirmEmptyAll] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>();
    trashItems.forEach((t) => set.add(t.entityLabel));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [trashItems]);

  const filteredTrash = useMemo(() => {
    const q = search.trim().toLowerCase();
    return trashItems.filter((item) => {
      if (categoryFilter !== 'ALL' && item.entityLabel !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.subtitle || '').toLowerCase().includes(q) ||
        item.entityLabel.toLowerCase().includes(q)
      );
    });
  }, [trashItems, search, categoryFilter]);

  const showNotice = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => {
      setFeedback((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const handleRestoreOne = (id: string, title: string) => {
    restoreTrashItem(id);
    setConfirmDeleteId(null);
    showNotice(`"${title}" restaurado com sucesso.`);
  };

  const handleRestoreAll = () => {
    const count = trashItems.length;
    if (count === 0) return;
    restoreAllTrash();
    setConfirmEmptyAll(false);
    showNotice(`${count} item(ns) restaurado(s) da lixeira.`);
  };

  const handlePermanentDeleteOne = (id: string, title: string) => {
    permanentlyDeleteTrash(id);
    setConfirmDeleteId(null);
    showNotice(`"${title}" excluído permanentemente.`);
  };

  const handleEmptyAll = () => {
    const count = trashItems.length;
    emptyTrash();
    setConfirmEmptyAll(false);
    showNotice(`Lixeira esvaziada (${count} item(ns) removidos permanentemente).`);
  };

  return (
    <section
      id="settings-trash-section"
      data-testid="settings-trash-section"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display font-semibold text-base flex items-center gap-2 text-slate-900 dark:text-white">
            <Trash2 className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            Lixeira (Restaurar ou Excluir Permanentemente)
            <span
              data-testid="trash-count-badge"
              className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
            >
              {trashItems.length}
            </span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Itens apagados em qualquer página (módulos, tarefas, subtarefas, lançamentos, flashcards, veículos, horas, etc.) ficam guardados aqui até você restaurar ou excluir definitivamente.
          </p>
        </div>

        {trashItems.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={handleRestoreAll}
              data-testid="btn-trash-restore-all"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/40"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Restaurar Tudo
            </button>

            {confirmEmptyAll ? (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40">
                <span className="text-rose-700 dark:text-rose-300 font-semibold">Apagar tudo para sempre?</span>
                <button
                  type="button"
                  onClick={handleEmptyAll}
                  data-testid="btn-trash-confirm-empty"
                  className="px-2 py-0.5 rounded bg-rose-600 text-white font-semibold hover:bg-rose-700"
                >
                  Sim, esvaziar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmEmptyAll(false)}
                  className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmEmptyAll(true)}
                data-testid="btn-trash-empty"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-300 dark:border-rose-900 text-rose-700 dark:text-rose-400 font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/30"
              >
                <Trash2 className="w-3.5 h-3.5" /> Esvaziar Lixeira
              </button>
            )}
          </div>
        )}
      </div>

      {feedback && (
        <div
          role="status"
          className="px-3.5 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300 flex items-center justify-between gap-2"
        >
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Check className="w-3.5 h-3.5 shrink-0" /> {feedback}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Fechar aviso da lixeira"
            className="text-emerald-700 dark:text-emerald-300 hover:underline"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {trashItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 p-8 text-center space-y-1.5">
          <Trash2 className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            A lixeira está vazia
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Quando você excluir um módulo personalizado, tarefa, subtarefa, lançamento, flashcard ou qualquer outro item, ele aparecerá aqui para restauração segura.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Search & Category Filter */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar na lixeira por título, tipo ou detalhe..."
                aria-label="Buscar na lixeira"
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <select
              aria-label="Filtrar lixeira por tipo"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="ALL">Todos os tipos ({trashItems.length})</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Trash Items List */}
          <div className="max-h-96 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
            {filteredTrash.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                Nenhum item na lixeira corresponde à busca atual.
              </div>
            ) : (
              filteredTrash.map((item) => {
                const isConfirming = confirmDeleteId === item.id;
                return (
                  <div
                    key={item.id}
                    data-testid={`trash-row-${item.itemId}`}
                    className="px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold text-[11px]">
                          {item.entityLabel}
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-white truncate">
                          {item.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap text-[11px] text-slate-500">
                        {item.subtitle && <span className="truncate max-w-md">{item.subtitle}</span>}
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400">
                          <Clock className="w-3 h-3" /> Apagado em {formatDeletedDate(item.deletedAt)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleRestoreOne(item.id, item.title)}
                        aria-label={`Restaurar ${item.title}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Restaurar
                      </button>

                      {isConfirming ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handlePermanentDeleteOne(item.id, item.title)}
                            aria-label={`Confirmar exclusão permanente de ${item.title}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-700"
                          >
                            <AlertTriangle className="w-3.5 h-3.5" /> Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-500"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          aria-label={`Excluir permanentemente ${item.title}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 font-medium hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Excluir Permanentemente
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </section>
  );
};
