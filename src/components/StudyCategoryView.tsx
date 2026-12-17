import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Circle,
  ExternalLink,
  FileText,
  Network,
  Pencil,
  Plus,
  Search,
  Settings2,
  Trash2,
  Youtube,
} from 'lucide-react';
import { FolderLinkButton } from './FolderLinkButton';
import { MathText } from './MathText';
import { resolveModuleIcon } from '../utils/moduleIcons';
import type { StudyCategoryDefinition, StudyCategoryNote } from '../types/platform';

interface StudyCategoryViewProps {
  category: StudyCategoryDefinition;
  onUpdateCategory: (updated: StudyCategoryDefinition, undoLabel?: string) => void;
  onOpenCategoryEditor: () => void;
}

export const StudyCategoryView: React.FC<StudyCategoryViewProps> = ({
  category,
  onUpdateCategory,
  onOpenCategoryEditor,
}) => {
  const [viewMode, setViewMode] = useState<'list' | 'graph'>('list');
  const [search, setSearch] = useState('');
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(category.items[0]?.id || null);

  // Add item form
  const [showAdd, setShowAdd] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newYoutubeUrl, setNewYoutubeUrl] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [newTags, setNewTags] = useState('');

  // Edit item state
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editYoutubeUrl, setEditYoutubeUrl] = useState('');
  const [editLinkUrl, setEditLinkUrl] = useState('');
  const [editTags, setEditTags] = useState('');

  const IconComp = resolveModuleIcon(category.icon);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return category.items;
    return category.items.filter(
      (it) =>
        it.title.toLowerCase().includes(q) ||
        it.content.toLowerCase().includes(q) ||
        (it.tags || []).some((t) => t.toLowerCase().includes(q)),
    );
  }, [category.items, search]);

  const completedCount = category.items.filter((i) => i.done).length;

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const parsedTags = newTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const note: StudyCategoryNote = {
      id: `scn-${Date.now()}`,
      title: newTitle.trim(),
      content: newContent.trim(),
      youtubeUrl: newYoutubeUrl.trim() || undefined,
      linkUrl: newLinkUrl.trim() || undefined,
      tags: parsedTags.length > 0 ? parsedTags : ['Geral'],
      done: false,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    onUpdateCategory(
      {
        ...category,
        items: [note, ...category.items],
      },
      `Item "${note.title}" adicionado em ${category.name}.`,
    );
    setSelectedNoteId(note.id);
    setNewTitle('');
    setNewContent('');
    setNewYoutubeUrl('');
    setNewLinkUrl('');
    setNewTags('');
    setShowAdd(false);
  };

  const handleToggleDone = (noteId: string) => {
    onUpdateCategory({
      ...category,
      items: category.items.map((it) => (it.id === noteId ? { ...it, done: !it.done } : it)),
    });
  };

  const handleDeleteNote = (noteId: string) => {
    const target = category.items.find((it) => it.id === noteId);
    onUpdateCategory(
      {
        ...category,
        items: category.items.filter((it) => it.id !== noteId),
      },
      `Item "${target?.title || 'Nota'}" removido de ${category.name}.`,
    );
    if (selectedNoteId === noteId) setSelectedNoteId(null);
  };

  const startEditNote = (note: StudyCategoryNote) => {
    setEditingNoteId(note.id);
    setEditTitle(note.title);
    setEditContent(note.content);
    setEditYoutubeUrl(note.youtubeUrl || '');
    setEditLinkUrl(note.linkUrl || '');
    setEditTags((note.tags || []).join(', '));
  };

  const handleSaveEditNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingNoteId || !editTitle.trim()) return;
    const parsedTags = editTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    onUpdateCategory(
      {
        ...category,
        items: category.items.map((it) =>
          it.id === editingNoteId
            ? {
                ...it,
                title: editTitle.trim(),
                content: editContent.trim(),
                youtubeUrl: editYoutubeUrl.trim() || undefined,
                linkUrl: editLinkUrl.trim() || undefined,
                tags: parsedTags.length > 0 ? parsedTags : ['Geral'],
                updatedAt: new Date().toISOString().slice(0, 10),
              }
            : it,
        ),
      },
      `Item "${editTitle.trim()}" atualizado.`,
    );
    setEditingNoteId(null);
  };

  // Build SVG Knowledge Graph layout (nodes = items, edges = shared tags or [[title]] reference)
  const graphData = useMemo(() => {
    const items = category.items;
    const cx = 360;
    const cy = 200;
    const radius = items.length <= 1 ? 0 : Math.min(145, 75 + items.length * 10);
    const nodes = items.map((item, idx) => {
      const angle = (2 * Math.PI * idx) / Math.max(1, items.length) - Math.PI / 2;
      return {
        item,
        x: cx + Math.cos(angle) * radius,
        y: cy + Math.sin(angle) * radius,
      };
    });
    const edges: Array<{ from: number; to: number; label: string }> = [];
    for (let i = 0; i < nodes.length; i++) {
      const tagsA = new Set((nodes[i].item.tags || []).map((t) => t.toLowerCase()));
      for (let j = i + 1; j < nodes.length; j++) {
        const sharedTag = (nodes[j].item.tags || []).find((t) => tagsA.has(t.toLowerCase()));
        const mentions =
          nodes[i].item.content.toLowerCase().includes(nodes[j].item.title.toLowerCase()) ||
          nodes[j].item.content.toLowerCase().includes(nodes[i].item.title.toLowerCase());
        if (sharedTag || mentions) {
          edges.push({ from: i, to: j, label: sharedTag || 'link' });
        }
      }
    }
    return { nodes, edges };
  }, [category.items]);

  const selectedGraphNote = category.items.find((i) => i.id === selectedNoteId) || category.items[0] || null;

  return (
    <div className="space-y-4">
      {/* Category Header Card */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
            style={{ backgroundColor: category.colorHex || '#6366F1' }}
          >
            <IconComp className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white truncate">
                {category.name}
              </h2>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {completedCount}/{category.items.length} concluídos
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {category.description || 'Categoria personalizada de estudos com resumos, links, aulas e grafo de conexões.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {category.folderUrl && <FolderLinkButton url={category.folderUrl} label="Pasta" />}
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-950">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md font-medium ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <FileText className="w-3.5 h-3.5" /> Resumos & Notas
            </button>
            <button
              type="button"
              onClick={() => setViewMode('graph')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md font-medium ${
                viewMode === 'graph'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Network className="w-3.5 h-3.5" /> Grafo ({graphData.edges.length})
            </button>
          </div>
          <button
            type="button"
            onClick={onOpenCategoryEditor}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium"
          >
            <Settings2 className="w-3.5 h-3.5" /> Editar Categoria
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white font-semibold"
            style={{ backgroundColor: category.colorHex || '#6366F1' }}
          >
            <Plus className="w-3.5 h-3.5" /> Novo Registro
          </button>
        </div>
      </div>

      {/* Add Note Form */}
      {showAdd && (
        <form
          onSubmit={handleAddNote}
          className="rounded-xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/40 dark:bg-indigo-950/20 p-4 space-y-3 text-xs"
        >
          <div className="font-semibold text-indigo-700 dark:text-indigo-300">
            Adicionar resumo, aula ou conexão em {category.name}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Título do resumo / aula / conceito *"
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              type="text"
              value={newTags}
              onChange={(e) => setNewTags(e.target.value)}
              placeholder="Tags separadas por vírgula (ex.: Biologia, Ecologia, ENEM)"
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <textarea
            rows={3}
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            placeholder="Conteúdo do resumo (suporta LaTeX $...$ e $$...$$ e menções a outros conceitos para conectar no grafo)"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            <input
              type="url"
              value={newYoutubeUrl}
              onChange={(e) => setNewYoutubeUrl(e.target.value)}
              placeholder="Link de aula no YouTube (opcional)"
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              type="url"
              value={newLinkUrl}
              onChange={(e) => setNewLinkUrl(e.target.value)}
              placeholder="Link de apostila, PDF ou pasta (opcional)"
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
            >
              <Check className="w-3.5 h-3.5" /> Salvar Registro
            </button>
          </div>
        </form>
      )}

      {/* Search bar */}
      {viewMode === 'list' && (
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Buscar em ${category.name} por título, conteúdo ou tag...`}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs"
          />
        </div>
      )}

      {/* VIEW MODE: LIST */}
      {viewMode === 'list' ? (
        filteredItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Nenhum registro ainda em {category.name}.
            </p>
            <p className="text-xs text-slate-500">
              Clique em &ldquo;Novo Registro&rdquo; para adicionar resumos, links de aulas do YouTube e tags conectadas ao grafo.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredItems.map((note) => {
              const isEditing = editingNoteId === note.id;
              return (
                <div
                  key={note.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5 flex flex-col justify-between"
                >
                  {isEditing ? (
                    <form onSubmit={handleSaveEditNote} className="space-y-2 text-xs">
                      <input
                        type="text"
                        required
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-medium"
                      />
                      <textarea
                        rows={3}
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                      />
                      <input
                        type="text"
                        value={editTags}
                        onChange={(e) => setEditTags(e.target.value)}
                        placeholder="Tags separadas por vírgula"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="url"
                          value={editYoutubeUrl}
                          onChange={(e) => setEditYoutubeUrl(e.target.value)}
                          placeholder="YouTube URL"
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                        />
                        <input
                          type="url"
                          value={editLinkUrl}
                          onChange={(e) => setEditLinkUrl(e.target.value)}
                          placeholder="Material URL"
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                        />
                      </div>
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingNoteId(null)}
                          className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700"
                        >
                          Cancelar
                        </button>
                        <button type="submit" className="px-3 py-1 rounded bg-indigo-600 text-white font-semibold">
                          Salvar
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleDone(note.id)}
                            className="flex items-start gap-2 text-left group"
                          >
                            {note.done ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                            ) : (
                              <Circle className="w-4 h-4 text-slate-400 group-hover:text-indigo-500 mt-0.5 shrink-0" />
                            )}
                            <span
                              className={`font-semibold text-sm ${
                                note.done ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'
                              }`}
                            >
                              {note.title}
                            </span>
                          </button>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditNote(note)}
                              title="Editar registro"
                              className="p-1 rounded text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteNote(note.id)}
                              title="Excluir registro"
                              className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {note.content && (
                          <div className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                            <MathText text={note.content} />
                          </div>
                        )}
                      </div>

                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1">
                          {(note.tags || []).map((t) => (
                            <span
                              key={t}
                              className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                            >
                              #{t}
                            </span>
                          ))}
                        </div>
                        <div className="flex items-center gap-2 text-[11px]">
                          {note.youtubeUrl && (
                            <a
                              href={note.youtubeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 hover:underline font-medium"
                            >
                              <Youtube className="w-3.5 h-3.5" /> YouTube
                            </a>
                          )}
                          {note.linkUrl && (
                            <a
                              href={note.linkUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
                            >
                              <ExternalLink className="w-3 h-3" /> Link
                            </a>
                          )}
                          <span className="font-mono text-[10px] text-slate-400">{note.updatedAt}</span>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )
      ) : (
        /* VIEW MODE: SVG KNOWLEDGE GRAPH */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 p-4 overflow-hidden">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                <Network className="w-4 h-4 text-indigo-400" /> Grafo de Conexões — {category.name}
              </span>
              <span>
                {graphData.nodes.length} nós · {graphData.edges.length} conexões por tags
              </span>
            </div>
            {graphData.nodes.length === 0 ? (
              <div className="h-[360px] flex items-center justify-center text-xs text-slate-400">
                Adicione registros com tags compartilhadas para visualizar o grafo de conhecimento.
              </div>
            ) : (
              <svg viewBox="0 0 720 400" className="w-full h-[360px]">
                {graphData.edges.map((edge, i) => {
                  const a = graphData.nodes[edge.from];
                  const b = graphData.nodes[edge.to];
                  return (
                    <g key={`edge-${i}`}>
                      <line
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                        stroke="#4F46E5"
                        strokeOpacity={0.45}
                        strokeWidth={1.6}
                      />
                      <text
                        x={(a.x + b.x) / 2}
                        y={(a.y + b.y) / 2 - 4}
                        fill="#94A3B8"
                        fontSize="9"
                        textAnchor="middle"
                      >
                        #{edge.label}
                      </text>
                    </g>
                  );
                })}
                {graphData.nodes.map((node) => {
                  const isSel = selectedGraphNote?.id === node.item.id;
                  return (
                    <g
                      key={node.item.id}
                      onClick={() => setSelectedNoteId(node.item.id)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={isSel ? 20 : 15}
                        fill={node.item.done ? '#10B981' : category.colorHex || '#6366F1'}
                        stroke={isSel ? '#F8FAFC' : '#1E293B'}
                        strokeWidth={isSel ? 3 : 1.5}
                      />
                      <text
                        x={node.x}
                        y={node.y + 30}
                        fill="#E2E8F0"
                        fontSize="11"
                        fontWeight={isSel ? '700' : '500'}
                        textAnchor="middle"
                      >
                        {node.item.title.length > 22 ? `${node.item.title.slice(0, 21)}…` : node.item.title}
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <h3 className="font-semibold text-sm text-slate-900 dark:text-white">Nó Selecionado</h3>
            {selectedGraphNote ? (
              <div className="space-y-2.5 text-xs">
                <div className="font-bold text-base text-slate-900 dark:text-white">{selectedGraphNote.title}</div>
                <div className="flex flex-wrap gap-1">
                  {(selectedGraphNote.tags || []).map((t) => (
                    <span
                      key={t}
                      className="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-medium"
                    >
                      #{t}
                    </span>
                  ))}
                </div>
                <div className="text-slate-600 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                  <MathText text={selectedGraphNote.content || 'Sem conteúdo detalhado.'} />
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  {selectedGraphNote.youtubeUrl && (
                    <a
                      href={selectedGraphNote.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 text-white font-medium"
                    >
                      <Youtube className="w-3.5 h-3.5" /> Abrir Aula YouTube
                    </a>
                  )}
                  {selectedGraphNote.linkUrl && (
                    <a
                      href={selectedGraphNote.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-medium"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Abrir Link
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">Clique em um nó do grafo para ver detalhes.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
