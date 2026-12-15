import React, { useMemo, useState } from 'react';
import { Box, Calendar, CheckCircle2, Clock, Edit3, Eye, EyeOff, Film, Plus, RefreshCw, Send, Share2, Trash2, X } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';
import { Viewer3D } from '../components/Viewer3D';
import { EmptyModuleState } from '../components/EmptyModuleState';
import { TaskDetailDrawer } from '../components/TaskDetailDrawer';
import { FolderLinkButton } from '../components/FolderLinkButton';
import { buildAnimationOneMonthSchedule, getEffectiveTaskProgress } from '../utils/mnLogic';
import type { PortfolioItem, TaskItem } from '../types/platform';

const CATEGORIES = [
  'Todos',
  'Arquitetura 3D (Casa/Empresa)',
  'Engenharia',
  'Jogos',
  'Ilustração',
  'Modelagem 3D',
  'Animação',
  'VFX',
  'Vídeo e Filme',
];

export const PortfolioModule: React.FC = () => {
  const { activeWorkspace, updateWorkspace, importModuleTemplate, setActiveModule } = usePlatform();
  const [catFilter, setCatFilter] = useState('Todos');
  const [publicPreview, setPublicPreview] = useState(false);
  const [selectedItem, setSelectedItem] = useState<PortfolioItem | null>(null);
  const [creating, setCreating] = useState(false);
  const [contactSent, setContactSent] = useState(false);
  const [leadName, setLeadName] = useState('');
  const [leadMsg, setLeadMsg] = useState('');

  const [viewMode, setViewMode] = useState<'vitrine' | 'animacao_1mes'>('vitrine');
  const [animStartDate, setAnimStartDate] = useState('2027-01-04');
  const [editingAnimTask, setEditingAnimTask] = useState<TaskItem | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // New portfolio item state
  const [newTitle, setNewTitle] = useState('');
  const [newCat, setNewCat] = useState('Engenharia');
  const [newSummary, setNewSummary] = useState('');
  const [newSoftwares, setNewSoftwares] = useState('Blender, Three.js');
  const [newPreset, setNewPreset] = useState<PortfolioItem['model3dPreset']>('rocket');

  const animationScheduleTasks = useMemo(() => {
    return activeWorkspace.tasks
      .filter(
        (t) =>
          t.id.startsWith('task-art1m-') ||
          (t.pillar === 'Artes' &&
            (t.tags?.includes('cronograma-1-mes') ||
              t.subtopic.toLowerCase().includes('animação'))),
      )
      .sort((a, b) => a.startDate.localeCompare(b.startDate) || a.eapCode.localeCompare(b.eapCode));
  }, [activeWorkspace.tasks]);

  const handleGenerateOrRescheduleAnim1M = () => {
    const gen = buildAnimationOneMonthSchedule(animStartDate || '2027-01-04');
    updateWorkspace(
      (ws) => ({
        ...ws,
        tasks: [...ws.tasks.filter((t) => !t.id.startsWith('task-art1m-')), ...gen.tasks],
        subtasks: [...ws.subtasks.filter((s) => !s.id.startsWith('sub-art1m-')), ...gen.subtasks],
      }),
      `Cronograma de Modelos 3D & Animação (1 Mês / 30 dias) atualizado a partir de ${animStartDate}.`,
    );
  };

  const filtered = useMemo(() => {
    return activeWorkspace.portfolioItems.filter((p) => {
      if (publicPreview && !p.isPublic) return false;
      if (catFilter !== 'Todos' && p.category !== catFilter) return false;
      return true;
    });
  }, [activeWorkspace.portfolioItems, catFilter, publicPreview]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const slug = newTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `proj-${Date.now()}`;
    const item: PortfolioItem = {
      id: `pf-${Date.now()}`,
      category: newCat,
      title: newTitle.trim(),
      summary: newSummary.trim() || 'Projeto autoral documentado na plataforma integrada.',
      mediaUrls: [],
      model3dPreset: newPreset,
      beforeAfter: null,
      softwares: newSoftwares.split(',').map((s) => s.trim()).filter(Boolean),
      specsText: 'Ficha técnica personalizável',
      isPublic: true,
      slug,
    };
    updateWorkspace((ws) => ({ ...ws, portfolioItems: [item, ...ws.portfolioItems] }));
    setCreating(false);
    setNewTitle('');
    setNewSummary('');
  };

  const handleSendBudgetToCrm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem || !leadName.trim()) return;
    updateWorkspace((ws) => ({
      ...ws,
      crmDeals: [
        {
          id: `deal-pf-${Date.now()}`,
          businessUnit: 'Estúdio 3D',
          clientName: leadName.trim(),
          title: `Orçamento via Portfólio: ${selectedItem.title} (${leadMsg.slice(0, 40) || 'Projeto'})`,
          stage: 'Lead',
          value: 8000,
          probability: 30,
          depositPaid: false,
          finalPaid: false,
        },
        ...ws.crmDeals,
      ],
    }));
    setContactSent(true);
    setLeadName('');
    setLeadMsg('');
  };

  if (activeWorkspace.portfolioItems.length === 0) {
    return (
      <EmptyModuleState
        title="Vitrine de Portfólio vazia"
        description="Adicione seus projetos de Arquitetura 3D, Jogos (com Antes/Depois) e Engenharia (com Viewer 3D) ou importe os projetos demonstrativos."
        primaryLabel="Criar primeiro projeto"
        onCreateFirst={() => setCreating(true)}
        onImportTemplate={() => importModuleTemplate('portfolio')}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {publicPreview ? 'Vitrine Pública · /p/meu-portfolio' : 'Portfólio & Vitrine 3D'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Projetos filtráveis com comparativo Antes/Depois, Visualizador 3D orbital e orçamento integrado ao CRM
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => setViewMode('vitrine')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                viewMode === 'vitrine'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Vitrine & Portfólio
            </button>
            <button
              type="button"
              onClick={() => setViewMode('animacao_1mes')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                viewMode === 'animacao_1mes'
                  ? 'bg-violet-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Film className="w-3.5 h-3.5" /> Animação & Modelos 3D (1 Mês)
            </button>
          </div>
          {viewMode === 'vitrine' && (
            <>
              <button
                type="button"
                onClick={() => setPublicPreview((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-medium whitespace-nowrap ${
                  publicPreview
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900'
                }`}
              >
                <Share2 className="w-3.5 h-3.5" />
                {publicPreview ? 'Sair da Prévia Pública' : 'Visualizar Vitrine Pública'}
              </button>
              {!publicPreview && (
                <button
                  type="button"
                  onClick={() => setCreating(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" /> Novo Projeto
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* ARTES: ANIMAÇÃO & MODELOS 3D — CRONOGRAMA DETALHADO DE 1 MÊS (4 SEMANAS / 30 DIAS) */}
      {viewMode === 'animacao_1mes' && (
        <section className="space-y-5">
          <div className="rounded-xl border border-violet-200 dark:border-violet-800/70 bg-violet-50/50 dark:bg-violet-950/20 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                <Film className="w-3.5 h-3.5" /> Pilar Artes · Pipeline Completo de Produção 3D
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                Cronograma Detalhado: Modelos 3D & Animação em 1 Mês (30 Dias / 4 Semanas)
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                Da pré-produção e modelagem/retopologia PBR até rigging, blocking, polish, iluminação Cycles, compositing VFX e master 4K — totalmente sincronizado com Kanban, Gantt e Tabela.
              </p>
            </div>
            <div className="flex flex-wrap items-end gap-2 shrink-0 text-xs">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">Início do Sprint (1 Mês)</label>
                <input
                  type="date"
                  aria-label="Data início do cronograma de animação 1 mês"
                  value={animStartDate}
                  onChange={(e) => setAnimStartDate(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-violet-300 dark:border-violet-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>
              <button
                type="button"
                onClick={handleGenerateOrRescheduleAnim1M}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white font-semibold"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {animationScheduleTasks.length > 0 ? 'Reprogramar 1 Mês' : 'Gerar Cronograma 1 Mês'}
              </button>
              <button
                type="button"
                onClick={() => setActiveModule('cronograma')}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-medium"
              >
                Abrir no Gantt/Kanban →
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {animationScheduleTasks.map((task, idx) => {
              const subs = activeWorkspace.subtasks
                .filter((s) => s.taskId === task.id)
                .sort((a, b) => a.orderIndex - b.orderIndex);
              const effProgress = getEffectiveTaskProgress(task, activeWorkspace.subtasks);
              return (
                <div
                  key={task.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="font-mono font-semibold px-1.5 py-0.5 rounded bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300">
                          {task.eapCode}
                        </span>
                        <span className="font-mono text-slate-500 flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> {task.startDate} → {task.endDate}
                        </span>
                        <span className="font-mono text-slate-500 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {task.startTime}–{task.endTime}
                        </span>
                      </div>
                      <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white mt-1">
                        {task.title}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">{task.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAnimTask(task);
                        setDrawerOpen(true);
                      }}
                      aria-label={`Editar tarefa ${task.title}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:border-violet-500 hover:text-violet-600 shrink-0"
                    >
                      <Edit3 className="w-3 h-3" /> Editar
                    </button>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">
                        Responsável: <strong className="text-slate-700 dark:text-slate-200">{task.assigneeName}</strong> · Entregável: <span className="font-mono">{task.deliverableCode}</span>
                      </span>
                      <span className="font-mono font-bold text-violet-700 dark:text-violet-300">
                        {effProgress}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-violet-600 rounded-full transition-all"
                        style={{ width: `${effProgress}%` }}
                      />
                    </div>
                  </div>

                  <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                    {subs.map((sub) => (
                      <div
                        key={sub.id}
                        className="flex items-start justify-between gap-2 text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-950/60"
                      >
                        <label className="flex items-start gap-2 cursor-pointer flex-1 min-w-0">
                          <input
                            type="checkbox"
                            checked={sub.isCompleted}
                            onChange={() =>
                              updateWorkspace((ws) => ({
                                ...ws,
                                subtasks: ws.subtasks.map((s) =>
                                  s.id === sub.id ? { ...s, isCompleted: !s.isCompleted } : s,
                                ),
                              }))
                            }
                            className="mt-0.5 rounded border-slate-300 accent-violet-600"
                          />
                          <div className="min-w-0">
                            <div className={sub.isCompleted ? 'line-through text-slate-400' : 'font-medium text-slate-800 dark:text-slate-100'}>
                              {sub.title}
                            </div>
                            <div className="text-[10px] font-mono text-slate-500 mt-0.5 flex flex-wrap items-center gap-2">
                              <span>{sub.startDate} → {sub.endDate}</span>
                              <span>{sub.startTime}–{sub.endTime}</span>
                              <span className="font-sans">{sub.assigneeName}</span>
                            </div>
                          </div>
                        </label>
                      </div>
                    ))}
                  </div>

                  {task.folderUrl && (
                    <div className="pt-1 flex items-center justify-between text-xs">
                      <FolderLinkButton url={task.folderUrl} compact />
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <CheckCircle2 className="w-3.5 h-3.5 text-violet-500" />
                        Semana {idx + 1} de {animationScheduleTasks.length}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {viewMode === 'vitrine' && (
        <>
          {/* Category Filters */}
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                  catFilter === cat
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-400'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

      {/* Featured Interactive Before/After Spotlight if present */}
      {(() => {
        const baItem = filtered.find((p) => p.beforeAfter);
        if (!baItem || !baItem.beforeAfter) return null;
        return (
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7">
              <BeforeAfterSlider
                beforeUrl={baItem.beforeAfter.before}
                afterUrl={baItem.beforeAfter.after}
                labelBefore={baItem.beforeAfter.labelBefore}
                labelAfter={baItem.beforeAfter.labelAfter}
              />
            </div>
            <div className="lg:col-span-5 space-y-3">
              <div className="text-xs text-violet-700 dark:text-violet-400 font-medium">
                Comparativo Interativo · {baItem.category}
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">{baItem.title}</h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{baItem.summary}</p>
              <div className="text-xs text-slate-500 font-mono">{baItem.softwares.join(' · ')}</div>
              <button
                type="button"
                onClick={() => {
                  setSelectedItem(baItem);
                  setContactSent(false);
                }}
                className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium"
              >
                Ver Ficha Completa & Orçamento
              </button>
            </div>
          </section>
        );
      })()}

      {/* Bento Masonry Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((item) => (
          <article key={item.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col">
            <div className="relative h-52 bg-slate-900 overflow-hidden">
              {item.mediaUrls[0] ? (
                <img
                  src={item.mediaUrls[0]}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 gap-2 bg-gradient-to-br from-slate-900 to-slate-800">
                  <Box className="w-8 h-8 text-indigo-400" />
                  <span className="text-xs font-mono">Modelo 3D Interativo</span>
                </div>
              )}
            </div>

            <div className="p-5 flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{item.category}</span>
                  <span>{item.isPublic ? 'Público' : 'Privado'}</span>
                </div>
                <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">{item.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">{item.summary}</p>
                <div className="text-[11px] font-mono text-slate-500 pt-1">{item.softwares.join(' · ')}</div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedItem(item);
                    setContactSent(false);
                  }}
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Inspecionar {item.model3dPreset ? '3D / ' : ''}Detalhes →
                </button>
                {!publicPreview && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateWorkspace((ws) => ({
                          ...ws,
                          portfolioItems: ws.portfolioItems.map((x) => (x.id === item.id ? { ...x, isPublic: !x.isPublic } : x)),
                        }))
                      }
                      aria-label={`Alternar visibilidade pública de ${item.title}`}
                      className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    >
                      {item.isPublic ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateWorkspace((ws) => ({ ...ws, portfolioItems: ws.portfolioItems.filter((x) => x.id !== item.id) }), 'Projeto removido do portfólio.')}
                      aria-label={`Excluir projeto ${item.title}`}
                      className="p-1.5 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Lightbox Detail Modal with 3D Viewer, Before/After, and CRM Quote form */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-4xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5 max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs text-slate-500">{selectedItem.category} · /p/{selectedItem.slug}</div>
                <h2 className="font-display text-2xl font-bold mt-0.5">{selectedItem.title}</h2>
              </div>
              <button type="button" onClick={() => setSelectedItem(null)} aria-label="Fechar projeto" className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedItem.beforeAfter && (
              <BeforeAfterSlider
                beforeUrl={selectedItem.beforeAfter.before}
                afterUrl={selectedItem.beforeAfter.after}
                labelBefore={selectedItem.beforeAfter.labelBefore}
                labelAfter={selectedItem.beforeAfter.labelAfter}
              />
            )}

            {selectedItem.model3dPreset && (
              <Viewer3D preset={selectedItem.model3dPreset} heightClass="h-80" title={`${selectedItem.title} · 360° & Wireframe`} />
            )}

            {!selectedItem.beforeAfter && selectedItem.mediaUrls[0] && (
              <img src={selectedItem.mediaUrls[0]} alt={selectedItem.title} referrerPolicy="no-referrer" className="w-full max-h-80 object-cover rounded-xl" />
            )}

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pt-2">
              <div className="md:col-span-7 space-y-3">
                <h3 className="font-display font-semibold text-sm">Descrição e Ficha Técnica</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{selectedItem.summary}</p>
                <div className="text-xs font-mono text-slate-500">{selectedItem.specsText}</div>
                <div className="text-xs text-slate-500">Softwares: <strong>{selectedItem.softwares.join(', ')}</strong></div>
              </div>

              <div className="md:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/70 dark:bg-slate-950/60">
                <h3 className="font-display font-semibold text-sm">Solicitar Orçamento (Envia ao CRM)</h3>
                {contactSent ? (
                  <div className="space-y-2 text-xs text-emerald-700 dark:text-emerald-400">
                    <p>Solicitação registrada diretamente como Lead no CRM do Módulo 6!</p>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedItem(null);
                        setActiveModule('gestao');
                      }}
                      className="underline font-semibold"
                    >
                      Abrir CRM agora →
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSendBudgetToCrm} className="space-y-2.5 text-xs">
                    <input
                      type="text"
                      value={leadName}
                      onChange={(e) => setLeadName(e.target.value)}
                      placeholder="Seu nome ou empresa *"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                    <textarea
                      rows={2}
                      value={leadMsg}
                      onChange={(e) => setLeadMsg(e.target.value)}
                      placeholder="Descreva brevemente o escopo desejado..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                    <button type="submit" className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium">
                      <Send className="w-3.5 h-3.5" /> Enviar Proposta ao CRM
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Portfolio Item Modal */}
      {creating && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <h3 className="font-display font-bold text-base">Adicionar Projeto ao Portfólio</h3>
            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Título *</label>
                <input type="text" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-medium mb-1">Categoria</label>
                  <select value={newCat} onChange={(e) => setNewCat(e.target.value)} className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                    {CATEGORIES.filter((c) => c !== 'Todos').map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Modelo 3D Embutido</label>
                  <select value={newPreset || ''} onChange={(e) => setNewPreset((e.target.value || undefined) as PortfolioItem['model3dPreset'])} className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                    <option value="">Nenhum</option>
                    <option value="casa">Casa 3D</option>
                    <option value="empresa">Empresa 3D</option>
                    <option value="rc_plane">{activeWorkspace.vehicles.find((v) => v.vehicleType === 'rc_plane')?.name || 'Aeronave RC'}</option>
                    <option value="car">{activeWorkspace.vehicles.find((v) => v.vehicleType === 'car')?.name || 'Carro'}</option>
                    <option value="rocket">{activeWorkspace.vehicles.find((v) => v.vehicleType === 'rocket')?.name || 'Foguete'}</option>
                    <option value="satellite">{activeWorkspace.vehicles.find((v) => v.vehicleType === 'satellite')?.name || 'Satélite'}</option>
                    <option value="moto">{activeWorkspace.vehicles.find((v) => v.vehicleType === 'moto')?.name || 'Moto'}</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Resumo</label>
                <textarea rows={3} value={newSummary} onChange={(e) => setNewSummary(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <div>
                <label className="block font-medium mb-1">Softwares (separados por vírgula)</label>
                <input type="text" value={newSoftwares} onChange={(e) => setNewSoftwares(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setCreating(false)} className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700">Cancelar</button>
                <button type="submit" className="px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium">Criar Projeto</button>
              </div>
            </form>
          </div>
        </div>
      )}
        </>
      )}

      <TaskDetailDrawer
        open={drawerOpen}
        task={editingAnimTask}
        onClose={() => {
          setDrawerOpen(false);
          setEditingAnimTask(null);
        }}
      />
    </div>
  );
};
