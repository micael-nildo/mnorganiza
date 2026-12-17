import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Columns2,
  Copy,
  FileDown,
  FileText,
  GitCompare,
  LayoutGrid,
  Lightbulb,
  ListOrdered,
  Palette,
  Plus,
  Sigma,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { MathKeyboard } from '../components/MathKeyboard';
import { MathText } from '../components/MathText';
import {
  VISUAL_SUMMARY_BLOCK_COLORS,
  VISUAL_SUMMARY_BLOCK_KINDS,
  VISUAL_SUMMARY_THEMES,
  buildDefaultVisualSummaries,
  downloadVisualSummaryHtml,
  downloadVisualSummaryPdf,
} from '../utils/visualSummaryPdf';
import type {
  VisualSummaryBlock,
  VisualSummaryBlockColor,
  VisualSummaryBlockKind,
  VisualSummaryDoc,
  VisualSummaryThemeId,
} from '../types/platform';

const SUBJECT_PRESETS = [
  'Matemática',
  'Física',
  'Química',
  'Biologia',
  'Redação',
  'Linguagens',
  'História',
  'Geografia',
  'Filosofia / Sociologia',
  'Concursos / Direito',
  'Universidade',
];

const QUICK_ENEM_FORMULAS: Array<{ label: string; snippet: string }> = [
  { label: 'Bhaskara', snippet: '$$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$' },
  { label: 'Ohm (U=R·i)', snippet: '$U = R \\cdot i$' },
  { label: 'Potência', snippet: '$P = U \\cdot i = \\frac{U^2}{R}$' },
  { label: 'pH', snippet: '$\\text{pH} = -\\log_{10}[H^+]$' },
  { label: 'Clapeyron', snippet: '$P \\cdot V = n \\cdot R \\cdot T$' },
  { label: 'Torricelli', snippet: '$v^2 = v_0^2 + 2a\\Delta s$' },
  { label: 'Juros Compostos', snippet: '$M = C \\cdot (1 + i)^t$' },
];

const KIND_ICONS: Record<VisualSummaryBlockKind, React.FC<{ className?: string }>> = {
  conceito: BookOpen,
  formula: Sigma,
  dica: Lightbulb,
  alerta: AlertTriangle,
  passos: ListOrdered,
  comparacao: GitCompare,
};

type ViewLayoutMode = 'split' | 'editor' | 'preview';

export const VisualSummariesModule: React.FC = () => {
  const { activeWorkspace, updateWorkspace } = usePlatform();

  const summaries: VisualSummaryDoc[] = useMemo(() => {
    if (activeWorkspace.visualSummaries && activeWorkspace.visualSummaries.length > 0) {
      return activeWorkspace.visualSummaries;
    }
    return buildDefaultVisualSummaries();
  }, [activeWorkspace.visualSummaries]);

  const [selectedId, setSelectedId] = useState<string>(summaries[0]?.id || '');
  const [viewMode, setViewMode] = useState<ViewLayoutMode>('split');
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [activeField, setActiveField] = useState<'title' | 'content'>('content');
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const inputRefs = useRef<Record<string, HTMLTextAreaElement | HTMLInputElement | null>>({});

  // Ensure seeded defaults are persisted if missing
  useEffect(() => {
    if (!activeWorkspace.visualSummaries || activeWorkspace.visualSummaries.length === 0) {
      const defaults = buildDefaultVisualSummaries();
      updateWorkspace((ws) => ({ ...ws, visualSummaries: defaults }));
      setSelectedId(defaults[0].id);
    }
  }, [activeWorkspace.visualSummaries, updateWorkspace]);

  const activeDoc = useMemo(
    () => summaries.find((s) => s.id === selectedId) || summaries[0] || null,
    [summaries, selectedId],
  );

  useEffect(() => {
    if (activeDoc && !activeDoc.blocks.some((b) => b.id === activeBlockId)) {
      setActiveBlockId(activeDoc.blocks[0]?.id || null);
      setActiveField('content');
    }
  }, [activeDoc, activeBlockId]);

  const persistSummaries = (next: VisualSummaryDoc[], toastMsg?: string) => {
    updateWorkspace((ws) => ({ ...ws, visualSummaries: next }), toastMsg);
  };

  const patchActiveDoc = (updater: (doc: VisualSummaryDoc) => VisualSummaryDoc, toastMsg?: string) => {
    if (!activeDoc) return;
    const today = new Date().toISOString().slice(0, 10);
    const next = summaries.map((doc) =>
      doc.id === activeDoc.id ? { ...updater(doc), updatedAt: today } : doc,
    );
    persistSummaries(next, toastMsg);
  };

  const handleCreateNewSummary = () => {
    const today = new Date().toISOString().slice(0, 10);
    const id = `vs-${Date.now()}`;
    const firstBlockId = `vsb-${Date.now()}-1`;
    const newDoc: VisualSummaryDoc = {
      id,
      title: 'Novo Resumo Visual Colorido',
      subtitle: 'Mapa de revisão rápida com fórmulas em LaTeX e destaque visual por cores',
      subject: 'Matemática',
      themeId: 'indigo',
      updatedAt: today,
      blocks: [
        {
          id: firstBlockId,
          kind: 'conceito',
          title: 'Ideia Central',
          content: 'Escreva aqui os conceitos-chave do assunto. Use **negrito** para destacar termos importantes.',
          color: 'sky',
          width: 'full',
        },
        {
          id: `vsb-${Date.now()}-2`,
          kind: 'formula',
          title: 'Fórmula Principal',
          content: '$$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$',
          color: 'indigo',
          width: 'half',
        },
        {
          id: `vsb-${Date.now()}-3`,
          kind: 'dica',
          title: 'Dica de Prova',
          content: 'Confira sempre as unidades e releia o comando final da questão.',
          color: 'emerald',
          width: 'half',
        },
      ],
    };
    persistSummaries([newDoc, ...summaries], 'Novo resumo visual criado.');
    setSelectedId(id);
    setActiveBlockId(firstBlockId);
    setActiveField('content');
  };

  const handleDuplicateSummary = () => {
    if (!activeDoc) return;
    const today = new Date().toISOString().slice(0, 10);
    const copyId = `vs-${Date.now()}`;
    const copyDoc: VisualSummaryDoc = {
      ...activeDoc,
      id: copyId,
      title: `${activeDoc.title} (Cópia)`,
      updatedAt: today,
      isTemplateSeed: false,
      blocks: activeDoc.blocks.map((b, i) => ({ ...b, id: `vsb-${Date.now()}-${i}` })),
    };
    persistSummaries([copyDoc, ...summaries], 'Resumo visual duplicado.');
    setSelectedId(copyId);
  };

  const handleDeleteSummary = (id: string) => {
    const remaining = summaries.filter((s) => s.id !== id);
    if (remaining.length === 0) {
      handleCreateNewSummary();
      return;
    }
    persistSummaries(remaining, 'Resumo visual excluído.');
    if (selectedId === id) {
      setSelectedId(remaining[0].id);
    }
  };

  const handleAddBlock = (kind: VisualSummaryBlockKind) => {
    const meta = VISUAL_SUMMARY_BLOCK_KINDS[kind];
    const blockId = `vsb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newBlock: VisualSummaryBlock = {
      id: blockId,
      kind,
      title: meta.defaultTitle,
      content: meta.defaultContent,
      color: meta.defaultColor,
      width: kind === 'comparacao' || kind === 'passos' ? 'full' : 'half',
    };
    patchActiveDoc((doc) => ({ ...doc, blocks: [...doc.blocks, newBlock] }), `Bloco "${meta.label}" adicionado.`);
    setActiveBlockId(blockId);
    setActiveField('content');
  };

  const handleUpdateBlock = (blockId: string, patch: Partial<VisualSummaryBlock>) => {
    patchActiveDoc((doc) => ({
      ...doc,
      blocks: doc.blocks.map((b) => (b.id === blockId ? { ...b, ...patch } : b)),
    }));
  };

  const handleMoveBlock = (blockId: string, direction: 'up' | 'down') => {
    patchActiveDoc((doc) => {
      const idx = doc.blocks.findIndex((b) => b.id === blockId);
      if (idx < 0) return doc;
      const target = direction === 'up' ? idx - 1 : idx + 1;
      if (target < 0 || target >= doc.blocks.length) return doc;
      const copy = [...doc.blocks];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return { ...doc, blocks: copy };
    });
  };

  const handleDeleteBlock = (blockId: string) => {
    patchActiveDoc(
      (doc) => ({ ...doc, blocks: doc.blocks.filter((b) => b.id !== blockId) }),
      'Bloco removido do resumo.',
    );
  };

  const handleInsertMath = (snippet: string) => {
    if (!activeDoc) return;
    const targetBlock =
      activeDoc.blocks.find((b) => b.id === activeBlockId) || activeDoc.blocks[0];
    if (!targetBlock) {
      handleAddBlock('formula');
      return;
    }

    const refKey = `${targetBlock.id}:${activeField}`;
    const el = inputRefs.current[refKey];
    const currentText = activeField === 'title' ? targetBlock.title : targetBlock.content;
    const start = el?.selectionStart ?? currentText.length;
    const end = el?.selectionEnd ?? currentText.length;
    const nextText = currentText.slice(0, start) + snippet + currentText.slice(end);

    handleUpdateBlock(targetBlock.id, {
      [activeField]: nextText,
    });

    requestAnimationFrame(() => {
      const fieldEl = inputRefs.current[refKey];
      if (fieldEl) {
        fieldEl.focus();
        const nextPos = start + snippet.length;
        try {
          fieldEl.setSelectionRange(nextPos, nextPos);
        } catch {
          // ignore selection error on non-selectable input
        }
      }
    });
  };

  const handleExportPdf = () => {
    if (!activeDoc) return;
    const filename = downloadVisualSummaryPdf(activeDoc);
    setExportStatus(`PDF colorido exportado: ${filename}`);
    setTimeout(() => setExportStatus(null), 4000);
  };

  const handleExportHtml = () => {
    if (!activeDoc) return;
    const filename = downloadVisualSummaryHtml(activeDoc);
    setExportStatus(`HTML com KaTeX exportado: ${filename}`);
    setTimeout(() => setExportStatus(null), 4000);
  };

  const activeTheme = activeDoc
    ? VISUAL_SUMMARY_THEMES[activeDoc.themeId] || VISUAL_SUMMARY_THEMES.indigo
    : VISUAL_SUMMARY_THEMES.indigo;

  const focusedBlock = activeDoc?.blocks.find((b) => b.id === activeBlockId) || activeDoc?.blocks[0] || null;

  return (
    <div className="space-y-5" data-testid="visual-summaries-page">
      {/* Top Studio Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-gradient-to-br from-fuchsia-600 via-indigo-600 to-sky-500 text-white shadow-sm">
              <Palette className="w-4 h-4" />
            </span>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Resumos Visuais Coloridos
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Crie fichas de estudo coloridas com blocos temáticos, teclado matemático LaTeX em tempo real e exportação em PDF A4.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('split')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                viewMode === 'split'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" /> Dividido
            </button>
            <button
              type="button"
              onClick={() => setViewMode('editor')}
              className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                viewMode === 'editor'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Editor
            </button>
            <button
              type="button"
              onClick={() => setViewMode('preview')}
              className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                viewMode === 'preview'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Folha A4
            </button>
          </div>

          <button
            type="button"
            data-testid="btn-new-visual-summary"
            onClick={handleCreateNewSummary}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Novo Resumo
          </button>

          <button
            type="button"
            onClick={handleExportHtml}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 cursor-pointer"
            title="Baixar ficha HTML pronta para impressão com renderização nativa KaTeX"
          >
            <FileText className="w-3.5 h-3.5" /> HTML / KaTeX
          </button>

          <button
            type="button"
            data-testid="btn-export-visual-summary-pdf"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-gradient-to-r from-indigo-600 to-fuchsia-600 text-white shadow-sm hover:opacity-95 cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" /> Exportar PDF Colorido
          </button>
        </div>
      </div>

      {exportStatus && (
        <div
          data-testid="visual-summary-export-banner"
          className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:text-emerald-200 flex items-center gap-2"
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{exportStatus}</span>
        </div>
      )}

      {/* Horizontal Library Strip of Saved Visual Summaries */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Meus Resumos Visuais ({summaries.length})
          </span>
          {activeDoc && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleDuplicateSummary}
                className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Copy className="w-3 h-3" /> Duplicar
              </button>
              <button
                type="button"
                onClick={() => handleDeleteSummary(activeDoc.id)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" /> Excluir atual
              </button>
            </div>
          )}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {summaries.map((doc) => {
            const t = VISUAL_SUMMARY_THEMES[doc.themeId] || VISUAL_SUMMARY_THEMES.indigo;
            const isSelected = activeDoc?.id === doc.id;
            return (
              <button
                key={doc.id}
                type="button"
                data-testid={`visual-summary-item-${doc.id}`}
                onClick={() => setSelectedId(doc.id)}
                className={`shrink-0 text-left px-3 py-2 rounded-xl border transition-all cursor-pointer min-w-[200px] max-w-[260px] ${
                  isSelected
                    ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40 shadow-sm'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: t.swatchHex }}
                  />
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 truncate">
                    {doc.subject}
                  </span>
                  <span className="ml-auto text-[10px] font-mono text-slate-400">
                    {doc.blocks.length} blocos
                  </span>
                </div>
                <div className="text-xs font-semibold text-slate-900 dark:text-white truncate mt-1">
                  {doc.title}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Studio Area */}
      {activeDoc && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* EDITOR COLUMN */}
          {viewMode !== 'preview' && (
            <div className={`${viewMode === 'editor' ? 'xl:col-span-12' : 'xl:col-span-6'} space-y-4`}>
              {/* Document Metadata + Color Theme */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Título do Resumo
                    </label>
                    <input
                      type="text"
                      data-testid="input-visual-summary-title"
                      value={activeDoc.title}
                      onChange={(e) => patchActiveDoc((d) => ({ ...d, title: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-display font-bold text-slate-900 dark:text-white"
                      placeholder="Ex.: Eletrodinâmica e Circuitos"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Matéria / Área
                    </label>
                    <input
                      type="text"
                      list="visual-summary-subjects"
                      value={activeDoc.subject}
                      onChange={(e) => patchActiveDoc((d) => ({ ...d, subject: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-900 dark:text-white"
                    />
                    <datalist id="visual-summary-subjects">
                      {SUBJECT_PRESETS.map((s) => (
                        <option key={s} value={s} />
                      ))}
                    </datalist>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Subtítulo / Foco do Resumo
                  </label>
                  <input
                    type="text"
                    value={activeDoc.subtitle}
                    onChange={(e) => patchActiveDoc((d) => ({ ...d, subtitle: e.target.value }))}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-700 dark:text-slate-200"
                    placeholder="Resumo rápido com fórmulas essenciais e pegadinhas de prova"
                  />
                </div>

                {/* Theme Palette Swatches */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-[11px] font-semibold text-slate-500">Tema de Cores:</span>
                  {(Object.keys(VISUAL_SUMMARY_THEMES) as VisualSummaryThemeId[]).map((tid) => {
                    const t = VISUAL_SUMMARY_THEMES[tid];
                    const selected = activeDoc.themeId === tid;
                    return (
                      <button
                        key={tid}
                        type="button"
                        data-testid={`theme-swatch-${tid}`}
                        onClick={() => patchActiveDoc((d) => ({ ...d, themeId: tid }))}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                          selected
                            ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                            : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: t.swatchHex }}
                        />
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Integrated Math Keyboard (Open by Default!) */}
              <div data-testid="visual-summary-math-keyboard" className="space-y-2">
                <MathKeyboard
                  defaultOpen={true}
                  targetLabel={
                    focusedBlock
                      ? `${focusedBlock.title.slice(0, 26)} (${activeField === 'title' ? 'Título' : 'Conteúdo'})`
                      : 'Selecione um bloco'
                  }
                  onInsert={(snippet) => handleInsertMath(snippet)}
                />
                <div className="flex flex-wrap items-center gap-1.5 px-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    Fórmulas prontas ENEM:
                  </span>
                  {QUICK_ENEM_FORMULAS.map((f) => (
                    <button
                      key={f.label}
                      type="button"
                      onClick={() => handleInsertMath(f.snippet)}
                      className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-900/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 cursor-pointer"
                    >
                      + {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Add Visual Block Toolbar */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
                <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <LayoutGrid className="w-3.5 h-3.5 text-indigo-600" />
                  Adicionar Bloco Visual Colorido
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(VISUAL_SUMMARY_BLOCK_KINDS) as VisualSummaryBlockKind[]).map((kind) => {
                    const meta = VISUAL_SUMMARY_BLOCK_KINDS[kind];
                    const Icon = KIND_ICONS[kind];
                    const colorHex = VISUAL_SUMMARY_BLOCK_COLORS[meta.defaultColor].swatchHex;
                    return (
                      <button
                        key={kind}
                        type="button"
                        data-testid={`btn-add-block-${kind}`}
                        onClick={() => handleAddBlock(kind)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:bg-white dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 cursor-pointer"
                      >
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: colorHex }}
                        />
                        <Icon className="w-3.5 h-3.5" />
                        + {meta.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Blocks Editor List */}
              <div className="space-y-3">
                {activeDoc.blocks.map((block, index) => {
                  const colorStyle =
                    VISUAL_SUMMARY_BLOCK_COLORS[block.color] || VISUAL_SUMMARY_BLOCK_COLORS.indigo;
                  const isFocused = focusedBlock?.id === block.id;
                  return (
                    <div
                      key={block.id}
                      data-testid={`editor-block-${index}`}
                      onClick={() => setActiveBlockId(block.id)}
                      className={`rounded-xl border bg-white dark:bg-slate-900 p-3.5 space-y-2.5 transition-all ${
                        isFocused
                          ? 'border-indigo-500 ring-2 ring-indigo-500/15'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                      style={{ borderLeftWidth: '5px', borderLeftColor: colorStyle.accentBarHex }}
                    >
                      {/* Block Top Controls */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            aria-label="Tipo do bloco"
                            value={block.kind}
                            onChange={(e) =>
                              handleUpdateBlock(block.id, {
                                kind: e.target.value as VisualSummaryBlockKind,
                              })
                            }
                            className="px-2 py-1 rounded-md text-[11px] font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                          >
                            {(Object.keys(VISUAL_SUMMARY_BLOCK_KINDS) as VisualSummaryBlockKind[]).map(
                              (k) => (
                                <option key={k} value={k}>
                                  {VISUAL_SUMMARY_BLOCK_KINDS[k].label}
                                </option>
                              ),
                            )}
                          </select>

                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateBlock(block.id, {
                                width: block.width === 'full' ? 'half' : 'full',
                              })
                            }
                            className="px-2 py-1 rounded-md text-[11px] font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 cursor-pointer"
                            title="Alternar entre largura inteira e meia coluna"
                          >
                            Largura: {block.width === 'full' ? 'Inteira' : 'Meia (½)'}
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          {(Object.keys(VISUAL_SUMMARY_BLOCK_COLORS) as VisualSummaryBlockColor[]).map(
                            (col) => (
                              <button
                                key={col}
                                type="button"
                                aria-label={`Cor ${VISUAL_SUMMARY_BLOCK_COLORS[col].label}`}
                                onClick={() => handleUpdateBlock(block.id, { color: col })}
                                className={`w-4 h-4 rounded-full border cursor-pointer transition-transform ${
                                  block.color === col
                                    ? 'border-slate-900 dark:border-white scale-125'
                                    : 'border-white dark:border-slate-800 opacity-80 hover:opacity-100'
                                }`}
                                style={{
                                  backgroundColor: VISUAL_SUMMARY_BLOCK_COLORS[col].swatchHex,
                                }}
                              />
                            ),
                          )}

                          <span className="mx-1 h-4 w-px bg-slate-200 dark:bg-slate-700" />

                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => handleMoveBlock(block.id, 'up')}
                            className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                            title="Mover para cima"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={index === activeDoc.blocks.length - 1}
                            onClick={() => handleMoveBlock(block.id, 'down')}
                            className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                            title="Mover para baixo"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteBlock(block.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                            title="Remover bloco"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Title & Content Inputs */}
                      <input
                        ref={(el) => {
                          inputRefs.current[`${block.id}:title`] = el;
                        }}
                        type="text"
                        value={block.title}
                        onFocus={() => {
                          setActiveBlockId(block.id);
                          setActiveField('title');
                        }}
                        onChange={(e) => handleUpdateBlock(block.id, { title: e.target.value })}
                        placeholder="Título do card visual..."
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white"
                      />

                      <textarea
                        ref={(el) => {
                          inputRefs.current[`${block.id}:content`] = el;
                        }}
                        rows={3}
                        data-testid={`textarea-block-${index}`}
                        value={block.content}
                        onFocus={() => {
                          setActiveBlockId(block.id);
                          setActiveField('content');
                        }}
                        onChange={(e) => handleUpdateBlock(block.id, { content: e.target.value })}
                        placeholder="Digite o resumo ou clique no Teclado Matemático acima para inserir fórmulas em LaTeX..."
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-xs font-mono text-slate-800 dark:text-slate-100 leading-relaxed"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* LIVE COLORFUL A4 PREVIEW COLUMN */}
          {viewMode !== 'editor' && (
            <div className={`${viewMode === 'preview' ? 'xl:col-span-12 max-w-4xl mx-auto w-full' : 'xl:col-span-6'} xl:sticky xl:top-4`}>
              <div className="flex items-center justify-between mb-2 px-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Pré-visualização da Folha A4 Colorida (KaTeX ao vivo)
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  {activeDoc.blocks.length} blocos visuais
                </span>
              </div>

              {/* Paper Sheet */}
              <div
                data-testid="visual-summary-a4-preview"
                className="rounded-2xl bg-white text-slate-900 shadow-lg border border-slate-200 p-5 sm:p-6 space-y-4"
              >
                {/* Colorful Banner Header */}
                <div
                  className={`rounded-2xl bg-gradient-to-r ${activeTheme.bannerGradientClass} p-5 text-white shadow-sm`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/95 text-slate-900 text-[10px] font-bold uppercase tracking-wider">
                      {activeDoc.subject || 'Estudos'}
                    </span>
                    <span className="text-[11px] text-white/85 font-mono">
                      {activeDoc.updatedAt}
                    </span>
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight mt-2.5 leading-snug">
                    {activeDoc.title || 'Sem título'}
                  </h2>
                  {activeDoc.subtitle && (
                    <p className="text-xs sm:text-sm text-white/90 mt-1 leading-relaxed">
                      {activeDoc.subtitle}
                    </p>
                  )}
                </div>

                {/* Colorful Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {activeDoc.blocks.map((block) => {
                    const colorStyle =
                      VISUAL_SUMMARY_BLOCK_COLORS[block.color] || VISUAL_SUMMARY_BLOCK_COLORS.indigo;
                    const kindMeta =
                      VISUAL_SUMMARY_BLOCK_KINDS[block.kind] || VISUAL_SUMMARY_BLOCK_KINDS.conceito;
                    const Icon = KIND_ICONS[block.kind] || BookOpen;
                    const isFocused = focusedBlock?.id === block.id;

                    return (
                      <article
                        key={block.id}
                        onClick={() => setActiveBlockId(block.id)}
                        className={`rounded-xl border p-4 transition-all cursor-pointer ${colorStyle.cardClass} ${
                          block.width === 'full' ? 'md:col-span-2' : 'md:col-span-1'
                        } ${isFocused ? 'ring-2 ring-indigo-500/40' : ''}`}
                        style={{
                          borderLeftWidth: '5px',
                          borderLeftColor: colorStyle.accentBarHex,
                        }}
                      >
                        <div className="flex items-center gap-2 mb-1.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${colorStyle.badgeClass}`}
                          >
                            <Icon className="w-3 h-3" />
                            {kindMeta.label}
                          </span>
                        </div>
                        <h3 className={`font-display font-bold text-sm mb-1.5 ${colorStyle.titleClass}`}>
                          <MathText text={block.title || 'Sem título'} className="inline" />
                        </h3>
                        <MathText
                          text={block.content || ''}
                          className="text-xs text-slate-800 leading-relaxed"
                        />
                      </article>
                    );
                  })}
                </div>

                {activeDoc.blocks.length === 0 && (
                  <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
                    Clique em um dos botões acima para adicionar blocos coloridos ao seu resumo visual.
                  </div>
                )}

                <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-400">
                  <span>Resumo Visual Colorido · {activeDoc.subject}</span>
                  <span>Pronto para exportação em PDF A4</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
