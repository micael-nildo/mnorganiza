import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Columns3,
  Copy,
  Edit3,
  FileText,
  Film,
  Instagram,
  Plus,
  Trash2,
  X,
  Youtube,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { EmptyModuleState } from '../components/EmptyModuleState';
import type { ContentPiece, ContentStage } from '../types/platform';

const STAGES: ContentStage[] = [
  'Ideia',
  'Roteiro/Storyboard',
  'Captação/Render',
  'Edição DaVinci',
  'Thumbnail/SEO',
  'Agendado',
  'Publicado',
];

function resolvePlatform(piece: ContentPiece): 'YouTube' | 'Instagram' | 'Outro' {
  if (piece.platform) return piece.platform;
  if (piece.format === 'YouTube' || piece.format === 'Shorts' || piece.channel.toLowerCase().includes('youtube')) {
    return 'YouTube';
  }
  if (piece.format === 'Reels' || piece.format === 'Carrossel' || piece.channel.toLowerCase().includes('instagram')) {
    return 'Instagram';
  }
  return 'Outro';
}

function formatDateBr(iso: string): string {
  if (!iso || !iso.includes('-')) return iso || '—';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export const ContentModule: React.FC = () => {
  const { activeWorkspace, updateWorkspace, importModuleTemplate } = usePlatform();
  const [subView, setSubView] = useState<'cronograma' | 'kanban' | 'catalogo'>('cronograma');
  const [platformFilter, setPlatformFilter] = useState<'Todas' | 'YouTube' | 'Instagram'>('Todas');
  const [formatFilter, setFormatFilter] = useState<'Todos' | ContentPiece['format']>('Todos');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    activeWorkspace.contentPieces.slice(0, 2).forEach((p) => {
      init[p.id] = true;
    });
    return init;
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<ContentPiece | null>(null);

  const openNewPiece = (defaultPlatform: 'YouTube' | 'Instagram' = 'YouTube') => {
    const isIg = defaultPlatform === 'Instagram';
    setEditing({
      id: '',
      deliverableCode: `${isIg ? 'IG' : 'YT'}-${String(activeWorkspace.contentPieces.length + 1).padStart(2, '0')}`,
      parentCode: '',
      title: '',
      technicalSpec: isIg ? 'Vertical 1080×1920 · 60fps' : '16:9 4K · DaVinci Resolve',
      platform: defaultPlatform,
      format: isIg ? 'Reels' : 'YouTube',
      channel: isIg ? 'Instagram Reels' : 'YouTube Principal',
      stage: 'Roteiro/Storyboard',
      hook: '',
      promise: '',
      scriptMd: isIg
        ? '00:00–00:03 [Gancho]: \n00:03–00:25 [Desenvolvimento]: \n00:25–00:40 [Clímax / Prova visual]: \n00:40–00:50 [CTA]: '
        : '00:00–00:25 [Gancho]: \n00:25–03:00 [Ato 1 — Contexto]: \n03:00–08:00 [Ato 2 — Passo a passo / Execução]: \n08:00–10:30 [Ato 3 — Resultado e Lições]: \n10:30–11:00 [CTA]: ',
      caption: '',
      cta: '',
      publishDate: '2026-12-20',
      publishTime: isIg ? '19:00' : '18:00',
      metrics: { ctrPct: 0, retention30sPct: 0, views: 0, saves: 0 },
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim()) return;
    if (editing.id) {
      updateWorkspace((ws) => ({
        ...ws,
        contentPieces: ws.contentPieces.map((c) => (c.id === editing.id ? editing : c)),
      }), 'Roteiro atualizado.');
    } else {
      const created = { ...editing, id: `cp-${Date.now()}` };
      updateWorkspace((ws) => ({
        ...ws,
        contentPieces: [created, ...ws.contentPieces],
      }), 'Nova postagem adicionada ao cronograma.');
      setExpandedIds((prev) => ({ ...prev, [created.id]: true }));
    }
    setEditing(null);
  };

  const moveStage = (id: string, stage: ContentStage) => {
    updateWorkspace((ws) => ({
      ...ws,
      contentPieces: ws.contentPieces.map((c) => (c.id === id ? { ...c, stage } : c)),
    }));
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopyScript = async (piece: ContentPiece) => {
    const plat = resolvePlatform(piece);
    const fullText = [
      `[${plat} · ${piece.format}] ${piece.title}`,
      `Publicação: ${formatDateBr(piece.publishDate)} às ${piece.publishTime || '18:00'}`,
      piece.hook ? `Gancho (3s): ${piece.hook}` : '',
      piece.promise ? `Promessa: ${piece.promise}` : '',
      '',
      'ROTEIRO:',
      piece.scriptMd || '(Sem roteiro)',
      '',
      piece.cta ? `CTA: ${piece.cta}` : '',
      piece.caption ? `LEGENDA / DESCRIÇÃO:\n${piece.caption}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(fullText);
      setCopiedId(piece.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const sortedFilteredPieces = useMemo(() => {
    return [...activeWorkspace.contentPieces]
      .filter((p) => {
        const plat = resolvePlatform(p);
        if (platformFilter !== 'Todas' && plat !== platformFilter) return false;
        if (formatFilter !== 'Todos' && p.format !== formatFilter) return false;
        return true;
      })
      .sort((a, b) => {
        const dtA = `${a.publishDate || '9999-99-99'} ${a.publishTime || '18:00'}`;
        const dtB = `${b.publishDate || '9999-99-99'} ${b.publishTime || '18:00'}`;
        return dtA.localeCompare(dtB);
      });
  }, [activeWorkspace.contentPieces, platformFilter, formatFilter]);

  const ytCount = activeWorkspace.contentPieces.filter((p) => resolvePlatform(p) === 'YouTube').length;
  const igCount = activeWorkspace.contentPieces.filter((p) => resolvePlatform(p) === 'Instagram').length;
  const scriptedCount = activeWorkspace.contentPieces.filter((p) => (p.scriptMd || '').trim().length > 20).length;

  if (activeWorkspace.contentPieces.length === 0) {
    return (
      <EmptyModuleState
        title="Linha Editorial sem conteúdos cadastrados"
        description="Planeje seu cronograma de postagens para YouTube e Instagram com roteiros completos ou importe o modelo pronto."
        primaryLabel="Criar primeira postagem"
        onCreateFirst={() => openNewPiece('YouTube')}
        onImportTemplate={() => importModuleTemplate('conteudo')}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Cronograma de Conteúdo — YouTube & Instagram
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Calendário de postagens com roteiro completo, gancho, legenda, Kanban de produção e métricas
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => setSubView('cronograma')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                subView === 'cronograma' ? 'bg-white dark:bg-slate-950 shadow-sm text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" /> Cronograma YT & IG
            </button>
            <button
              type="button"
              onClick={() => setSubView('kanban')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                subView === 'kanban' ? 'bg-white dark:bg-slate-950 shadow-sm text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" /> Kanban
            </button>
            <button
              type="button"
              onClick={() => setSubView('catalogo')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                subView === 'catalogo' ? 'bg-white dark:bg-slate-950 shadow-sm text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Film className="w-3.5 h-3.5" /> Catálogo IMG/VID
            </button>
          </div>
          <button
            type="button"
            onClick={() => openNewPiece('YouTube')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-medium whitespace-nowrap"
          >
            <Youtube className="w-3.5 h-3.5" /> + YouTube
          </button>
          <button
            type="button"
            onClick={() => openNewPiece('Instagram')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-fuchsia-600 hover:bg-fuchsia-700 text-white text-xs font-medium whitespace-nowrap"
          >
            <Instagram className="w-3.5 h-3.5" /> + Instagram
          </button>
        </div>
      </div>

      {/* KPI Summary Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Postagens no Cronograma</div>
          <div className="font-display text-2xl font-bold mt-1 tabular-nums">{activeWorkspace.contentPieces.length}</div>
        </div>
        <div className="rounded-xl border border-red-200/80 dark:border-red-900/50 bg-red-50/40 dark:bg-red-950/20 p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-red-700 dark:text-red-400 uppercase tracking-wider">
            <Youtube className="w-3.5 h-3.5" /> YouTube (Vídeos & Shorts)
          </div>
          <div className="font-display text-2xl font-bold mt-1 text-red-700 dark:text-red-300 tabular-nums">{ytCount}</div>
        </div>
        <div className="rounded-xl border border-fuchsia-200/80 dark:border-fuchsia-900/50 bg-fuchsia-50/40 dark:bg-fuchsia-950/20 p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-fuchsia-700 dark:text-fuchsia-400 uppercase tracking-wider">
            <Instagram className="w-3.5 h-3.5" /> Instagram (Reels & Carrossel)
          </div>
          <div className="font-display text-2xl font-bold mt-1 text-fuchsia-700 dark:text-fuchsia-300 tabular-nums">{igCount}</div>
        </div>
        <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/20 p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
            <FileText className="w-3.5 h-3.5" /> Roteiros Estruturados
          </div>
          <div className="font-display text-2xl font-bold mt-1 text-emerald-700 dark:text-emerald-300 tabular-nums">
            {scriptedCount}/{activeWorkspace.contentPieces.length}
          </div>
        </div>
      </div>

      {/* CRONOGRAMA YOUTUBE & INSTAGRAM COM ROTEIRO */}
      {subView === 'cronograma' && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['Todas', 'YouTube', 'Instagram'] as const).map((plat) => (
                <button
                  key={plat}
                  type="button"
                  onClick={() => setPlatformFilter(plat)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    platformFilter === plat
                      ? plat === 'YouTube'
                        ? 'bg-red-600 text-white border-red-600'
                        : plat === 'Instagram'
                          ? 'bg-fuchsia-600 text-white border-fuchsia-600'
                          : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {plat === 'YouTube' && <Youtube className="w-3.5 h-3.5" />}
                  {plat === 'Instagram' && <Instagram className="w-3.5 h-3.5" />}
                  {plat === 'Todas' ? 'Todas Plataformas' : plat}
                </button>
              ))}
              <span className="h-5 w-px bg-slate-200 dark:bg-slate-800 mx-1 hidden sm:inline-block" />
              {(['Todos', 'YouTube', 'Shorts', 'Reels', 'Carrossel'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setFormatFilter(fmt)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    formatFilter === fmt
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {fmt === 'Todos' ? 'Todos Formatos' : fmt}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  const allOpen = sortedFilteredPieces.every((p) => expandedIds[p.id]);
                  const next: Record<string, boolean> = {};
                  sortedFilteredPieces.forEach((p) => {
                    next[p.id] = !allOpen;
                  });
                  setExpandedIds(next);
                }}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium"
              >
                {sortedFilteredPieces.every((p) => expandedIds[p.id]) ? 'Recolher Roteiros' : 'Expandir Todos Roteiros'}
              </button>
            </div>
          </div>

          {/* Schedule Timeline Cards */}
          <div className="space-y-3">
            {sortedFilteredPieces.map((piece) => {
              const plat = resolvePlatform(piece);
              const isYt = plat === 'YouTube';
              const isIg = plat === 'Instagram';
              const isExpanded = Boolean(expandedIds[piece.id]);
              return (
                <article
                  key={piece.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
                >
                  <div className="p-4 flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="space-y-2 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 font-mono font-semibold text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-md tabular-nums">
                          <Calendar className="w-3.5 h-3.5 text-slate-500" />
                          {formatDateBr(piece.publishDate)}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md tabular-nums">
                          <Clock className="w-3 h-3 text-slate-500" />
                          {piece.publishTime || '18:00'}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold ${
                            isYt
                              ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                              : isIg
                                ? 'bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-950/60 dark:text-fuchsia-300'
                                : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {isYt && <Youtube className="w-3.5 h-3.5" />}
                          {isIg && <Instagram className="w-3.5 h-3.5" />}
                          {plat === piece.format ? `${plat} · Vídeo Longo` : `${plat} · ${piece.format}`}
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-violet-700 dark:text-violet-400">
                          {piece.deliverableCode}
                        </span>
                        {piece.parentCode && (
                          <span className="text-[11px] text-slate-500 font-mono">
                            Derivado de {piece.parentCode}
                          </span>
                        )}
                      </div>

                      <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                        {piece.title}
                      </h3>

                      {piece.hook && (
                        <div className="text-xs text-slate-700 dark:text-slate-300 bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-900/50 rounded-lg px-3 py-2">
                          <span className="font-semibold text-amber-800 dark:text-amber-300">Gancho (3s): </span>
                          {piece.hook}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <select
                        aria-label={`Estágio de ${piece.title}`}
                        value={piece.stage}
                        onChange={(e) => moveStage(piece.id, e.target.value as ContentStage)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium"
                      >
                        {STAGES.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => toggleExpand(piece.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50/60 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-medium hover:bg-indigo-100/70"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        {isExpanded ? 'Ocultar Roteiro' : 'Ver Roteiro'}
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditing(piece)}
                        aria-label={`Editar roteiro ${piece.title}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Editar
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateWorkspace(
                            (ws) => ({ ...ws, contentPieces: ws.contentPieces.filter((x) => x.id !== piece.id) }),
                            'Postagem removida do cronograma.',
                          )
                        }
                        aria-label={`Excluir ${piece.title}`}
                        className="p-1.5 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Expandable Full Script + Caption Panel */}
                  {isExpanded && (
                    <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-indigo-600" />
                          Roteiro Completo ({piece.channel})
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyScript(piece)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-medium"
                        >
                          {copiedId === piece.id ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600" /> Roteiro copiado!
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" /> Copiar Roteiro
                            </>
                          )}
                        </button>
                      </div>

                      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 font-mono text-xs leading-relaxed whitespace-pre-line text-slate-800 dark:text-slate-200">
                        {piece.scriptMd || 'Clique em Editar para redigir as cenas e marcações de tempo deste roteiro.'}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-1">
                          <div className="font-semibold text-slate-500 uppercase text-[10px]">Promessa & CTA</div>
                          {piece.promise && (
                            <p className="text-slate-700 dark:text-slate-300">
                              <strong>Promessa:</strong> {piece.promise}
                            </p>
                          )}
                          {piece.cta && (
                            <p className="text-indigo-700 dark:text-indigo-400">
                              <strong>CTA:</strong> {piece.cta}
                            </p>
                          )}
                        </div>
                        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-1">
                          <div className="font-semibold text-slate-500 uppercase text-[10px]">Legenda / Descrição & Hashtags</div>
                          <p className="text-slate-700 dark:text-slate-300 whitespace-pre-line">
                            {piece.caption || 'Sem legenda cadastrada ainda.'}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* KANBAN */}
      {subView === 'kanban' && (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {STAGES.map((stage) => {
            const items = activeWorkspace.contentPieces.filter((c) => c.stage === stage);
            return (
              <div key={stage} className="w-64 shrink-0 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-slate-900/60 p-3 flex flex-col gap-3">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <span>{stage}</span>
                  <span className="font-mono text-slate-500">{items.length}</span>
                </div>
                <div className="space-y-2.5 flex-1">
                  {items.map((piece) => {
                    const plat = resolvePlatform(piece);
                    return (
                      <div key={piece.id} className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3 space-y-2">
                        <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                          <span className={plat === 'YouTube' ? 'text-red-600 font-semibold' : plat === 'Instagram' ? 'text-fuchsia-600 font-semibold' : 'text-violet-700 dark:text-violet-400 font-semibold'}>
                            {piece.deliverableCode} · {plat}
                          </span>
                          <span>{piece.format}</span>
                        </div>
                        <button type="button" onClick={() => setEditing(piece)} className="text-left text-xs font-semibold text-slate-900 dark:text-white hover:text-indigo-600 leading-snug">
                          {piece.title}
                        </button>
                        <div className="text-[10px] font-mono text-slate-500">
                          {formatDateBr(piece.publishDate)} · {piece.publishTime || '18:00'}
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                          <select
                            aria-label={`Mover estágio de ${piece.title}`}
                            value={piece.stage}
                            onChange={(e) => moveStage(piece.id, e.target.value as ContentStage)}
                            className="bg-transparent text-slate-600 dark:text-slate-300 outline-none text-[11px] max-w-[140px]"
                          >
                            {STAGES.map((s) => <option key={s}>{s}</option>)}
                          </select>
                          <button
                            type="button"
                            onClick={() => updateWorkspace((ws) => ({ ...ws, contentPieces: ws.contentPieces.filter((x) => x.id !== piece.id) }), 'Peça de conteúdo excluída.')}
                            aria-label={`Excluir ${piece.title}`}
                            className="text-slate-400 hover:text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CATALOGO IMG/VID */}
      {subView === 'catalogo' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 bg-slate-50/70 dark:bg-slate-950/40">
                <th className="py-3 px-3 font-medium">Código</th>
                <th className="py-3 px-3 font-medium">Título & Especificação Técnica</th>
                <th className="py-3 px-3 font-medium">Plataforma · Formato</th>
                <th className="py-3 px-3 font-medium">Data · Hora</th>
                <th className="py-3 px-3 font-medium">Estágio</th>
                <th className="py-3 px-3 font-medium text-right">CTR / Ret. 30s</th>
                <th className="py-3 px-3 font-medium text-right">Views · Saves</th>
                <th className="py-3 px-3 font-medium text-right">Editar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {activeWorkspace.contentPieces.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 px-3 font-mono font-semibold text-violet-700 dark:text-violet-400 whitespace-nowrap">{p.deliverableCode}</td>
                  <td className="py-3 px-3">
                    <div className="font-semibold text-slate-900 dark:text-white">{p.title}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{p.technicalSpec}</div>
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">{resolvePlatform(p)} · {p.format}</td>
                  <td className="py-3 px-3 font-mono whitespace-nowrap tabular-nums">{formatDateBr(p.publishDate)} {p.publishTime || '18:00'}</td>
                  <td className="py-3 px-3 whitespace-nowrap">{p.stage}</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">{p.metrics.ctrPct}% / {p.metrics.retention30sPct}%</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">{p.metrics.views.toLocaleString('pt-BR')} · {p.metrics.saves}</td>
                  <td className="py-3 px-3 text-right">
                    <button type="button" onClick={() => setEditing(p)} aria-label={`Editar roteiro ${p.title}`} className="p-1 text-slate-500 hover:text-indigo-600">
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Script & Schedule Editor Drawer */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex justify-end">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-display font-bold text-lg">Editor de Roteiro & Cronograma</h3>
              <button type="button" onClick={() => setEditing(null)} aria-label="Fechar editor" className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-medium mb-1">Plataforma</label>
                  <select
                    value={resolvePlatform(editing)}
                    onChange={(e) => {
                      const plat = e.target.value as 'YouTube' | 'Instagram' | 'Outro';
                      setEditing({
                        ...editing,
                        platform: plat,
                        format: plat === 'Instagram' && editing.format === 'YouTube' ? 'Reels' : plat === 'YouTube' && (editing.format === 'Reels' || editing.format === 'Carrossel') ? 'YouTube' : editing.format,
                        channel: plat === 'Instagram' ? 'Instagram Reels' : plat === 'YouTube' ? 'YouTube Principal' : editing.channel,
                      });
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="YouTube">YouTube</option>
                    <option value="Instagram">Instagram</option>
                    <option value="Outro">Outro</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Formato</label>
                  <select value={editing.format} onChange={(e) => setEditing({ ...editing, format: e.target.value as ContentPiece['format'] })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                    <option>YouTube</option><option>Shorts</option><option>Reels</option><option>Carrossel</option><option>TikTok</option><option>Artigo</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Data Postagem</label>
                  <input type="date" value={editing.publishDate} onChange={(e) => setEditing({ ...editing, publishDate: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
                </div>
                <div>
                  <label className="block font-medium mb-1">Horário</label>
                  <input type="time" value={editing.publishTime || '18:00'} onChange={(e) => setEditing({ ...editing, publishTime: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium mb-1">Código</label>
                  <input type="text" value={editing.deliverableCode} onChange={(e) => setEditing({ ...editing, deliverableCode: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
                </div>
                <div>
                  <label className="block font-medium mb-1">Canal</label>
                  <input type="text" value={editing.channel} onChange={(e) => setEditing({ ...editing, channel: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
                <div>
                  <label className="block font-medium mb-1">Estágio</label>
                  <select value={editing.stage} onChange={(e) => setEditing({ ...editing, stage: e.target.value as ContentStage })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                    {STAGES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Título da Postagem *</label>
                <input type="text" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <div>
                <label className="block font-medium mb-1">Gancho (3 primeiros segundos)</label>
                <input type="text" value={editing.hook} onChange={(e) => setEditing({ ...editing, hook: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Promessa</label>
                  <input type="text" value={editing.promise} onChange={(e) => setEditing({ ...editing, promise: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
                <div>
                  <label className="block font-medium mb-1">CTA (Chamada para Ação)</label>
                  <input type="text" value={editing.cta} onChange={(e) => setEditing({ ...editing, cta: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Roteiro Completo (Cenas, Tempos / Slides)</label>
                <textarea rows={7} value={editing.scriptMd} onChange={(e) => setEditing({ ...editing, scriptMd: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
              </div>
              <div>
                <label className="block font-medium mb-1">Legenda / Descrição & Hashtags</label>
                <textarea rows={3} value={editing.caption || ''} onChange={(e) => setEditing({ ...editing, caption: e.target.value })} placeholder="Legenda para Instagram ou descrição SEO do YouTube..." className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div>
                  <label className="block font-medium mb-1">CTR %</label>
                  <input type="number" step="0.1" value={editing.metrics.ctrPct} onChange={(e) => setEditing({ ...editing, metrics: { ...editing.metrics, ctrPct: Number(e.target.value) } })} className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
                </div>
                <div>
                  <label className="block font-medium mb-1">Ret. 30s %</label>
                  <input type="number" value={editing.metrics.retention30sPct} onChange={(e) => setEditing({ ...editing, metrics: { ...editing.metrics, retention30sPct: Number(e.target.value) } })} className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
                </div>
                <div>
                  <label className="block font-medium mb-1">Views</label>
                  <input type="number" value={editing.metrics.views} onChange={(e) => setEditing({ ...editing, metrics: { ...editing.metrics, views: Number(e.target.value) } })} className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
                </div>
                <div>
                  <label className="block font-medium mb-1">Saves</label>
                  <input type="number" value={editing.metrics.saves} onChange={(e) => setEditing({ ...editing, metrics: { ...editing.metrics, saves: Number(e.target.value) } })} className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700">Cancelar</button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium">Salvar Roteiro</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

