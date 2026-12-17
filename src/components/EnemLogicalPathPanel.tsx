import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Brain,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  Edit3,
  ExternalLink,
  Layers,
  ListOrdered,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
  X,
  Youtube,
} from 'lucide-react';
import {
  ENEM_AREA_COLORS,
  ENEM_STAGE_META,
  reorderEnemTopic,
  sortEnemTopicsInLogicalOrder,
} from '../data/enemCurriculum';
import { MathText } from './MathText';
import type {
  EnemLearningTopic,
  EnemTopicArea,
  EnemTopicStage,
  EnemTopicStudyStatus,
} from '../types/platform';

interface EnemLogicalPathPanelProps {
  topics: EnemLearningTopic[];
  existingFlashcardIds: Set<string>;
  onSaveTopics: (nextTopics: EnemLearningTopic[], toastMsg?: string) => void;
  onGenerateTopicFlashcards: (topic: EnemLearningTopic) => void;
  onGenerateAllStudiedFlashcards: () => void;
  onOpenFsrsDeck: (deckName: string) => void;
  onOpenLinkedLesson?: (lessonId: string) => void;
}

const ALL_AREAS: Array<'Todas' | EnemTopicArea> = [
  'Todas',
  'Matemática',
  'Biologia',
  'Química',
  'Física',
  'Linguagens',
  'Humanas',
  'Redação',
];

const STATUS_META: Record<
  EnemTopicStudyStatus,
  { label: string; className: string }
> = {
  nao_iniciado: {
    label: 'Não iniciado',
    className:
      'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  },
  em_estudo: {
    label: 'Em estudo',
    className:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
  },
  estudado: {
    label: 'Estudado',
    className:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
  },
};

export const EnemLogicalPathPanel: React.FC<EnemLogicalPathPanelProps> = ({
  topics,
  existingFlashcardIds,
  onSaveTopics,
  onGenerateTopicFlashcards,
  onGenerateAllStudiedFlashcards,
  onOpenFsrsDeck,
  onOpenLinkedLesson,
}) => {
  const [areaFilter, setAreaFilter] = useState<'Todas' | EnemTopicArea>('Todas');
  const [statusFilter, setStatusFilter] = useState<'todos' | EnemTopicStudyStatus>('todos');
  const [search, setSearch] = useState('');
  const [autoFlashcardsOnDone, setAutoFlashcardsOnDone] = useState(true);
  const [collapsedStages, setCollapsedStages] = useState<Record<number, boolean>>({});
  const [expandedTopicIds, setExpandedTopicIds] = useState<Record<string, boolean>>({});

  // Create / Edit Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<EnemLearningTopic | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formArea, setFormArea] = useState<EnemTopicArea>('Biologia');
  const [formStage, setFormStage] = useState<EnemTopicStage>(1);
  const [formOrderIndex, setFormOrderIndex] = useState(1);
  const [formIncidence, setFormIncidence] = useState<EnemLearningTopic['incidence']>('Muito Alta');
  const [formHours, setFormHours] = useState(8);
  const [formStatus, setFormStatus] = useState<EnemTopicStudyStatus>('nao_iniciado');
  const [formPrereqs, setFormPrereqs] = useState('');
  const [formSubtopics, setFormSubtopics] = useState('');
  const [formKeyConcepts, setFormKeyConcepts] = useState('');
  const [formYoutubeUrl, setFormYoutubeUrl] = useState('');

  const orderedTopics = useMemo(() => sortEnemTopicsInLogicalOrder(topics), [topics]);

  const filteredTopics = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orderedTopics.filter((t) => {
      if (areaFilter !== 'Todas' && t.area !== areaFilter) return false;
      if (statusFilter !== 'todos' && t.studyStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.area.toLowerCase().includes(q) ||
        t.keyConcepts.toLowerCase().includes(q) ||
        t.detailedSubtopics.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [orderedTopics, areaFilter, statusFilter, search]);

  const stats = useMemo(() => {
    const total = orderedTopics.length;
    const studied = orderedTopics.filter((t) => t.studyStatus === 'estudado').length;
    const studying = orderedTopics.filter((t) => t.studyStatus === 'em_estudo').length;
    const totalSubtopics = orderedTopics.reduce((acc, t) => acc + t.detailedSubtopics.length, 0);
    const syncedTopics = orderedTopics.filter((t) =>
      [1, 2, 3].some((n) => existingFlashcardIds.has(`fc-topic-${t.id}-${n}`)),
    ).length;
    return {
      total,
      studied,
      studying,
      totalSubtopics,
      syncedTopics,
      pct: total > 0 ? Math.round((studied / total) * 100) : 0,
    };
  }, [orderedTopics, existingFlashcardIds]);

  const openNewModal = () => {
    setEditingTopic(null);
    setFormTitle('');
    setFormArea(areaFilter === 'Todas' ? 'Biologia' : areaFilter);
    setFormStage(1);
    setFormOrderIndex(orderedTopics.length + 1);
    setFormIncidence('Alta');
    setFormHours(8);
    setFormStatus('nao_iniciado');
    setFormPrereqs('');
    setFormSubtopics('');
    setFormKeyConcepts('');
    setFormYoutubeUrl('');
    setModalOpen(true);
  };

  const openEditModal = (topic: EnemLearningTopic) => {
    setEditingTopic(topic);
    setFormTitle(topic.title);
    setFormArea(topic.area);
    setFormStage(topic.stage);
    setFormOrderIndex(topic.orderIndex);
    setFormIncidence(topic.incidence);
    setFormHours(topic.estimatedHours);
    setFormStatus(topic.studyStatus);
    setFormPrereqs(topic.prerequisites.join(', '));
    setFormSubtopics(topic.detailedSubtopics.join('\n'));
    setFormKeyConcepts(topic.keyConcepts);
    setFormYoutubeUrl(topic.youtubeUrl || '');
    setModalOpen(true);
  };

  const handleSaveModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;
    const parsedPrereqs = formPrereqs
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedSubs = formSubtopics
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: EnemLearningTopic = {
      id: editingTopic ? editingTopic.id : `enem-custom-${Date.now()}`,
      orderIndex: Math.max(1, Number(formOrderIndex) || orderedTopics.length + 1),
      stage: formStage,
      area: formArea,
      title: formTitle.trim(),
      incidence: formIncidence,
      prerequisites: parsedPrereqs,
      detailedSubtopics: parsedSubs.length > 0 ? parsedSubs : [formTitle.trim()],
      keyConcepts: formKeyConcepts.trim() || `Dominar os fundamentos e aplicações ENEM de ${formTitle.trim()}.`,
      estimatedHours: Math.max(1, Number(formHours) || 6),
      youtubeUrl: formYoutubeUrl.trim() || undefined,
      studyStatus: formStatus,
      linkedLessonId: editingTopic?.linkedLessonId,
      generatedFlashcardIds: editingTopic?.generatedFlashcardIds,
      isCustom: editingTopic ? editingTopic.isCustom : true,
    };

    const nextList = editingTopic
      ? orderedTopics.map((t) => (t.id === editingTopic.id ? payload : t))
      : [...orderedTopics, payload];

    const normalized = sortEnemTopicsInLogicalOrder(nextList).map((t, i) => ({
      ...t,
      orderIndex: i + 1,
    }));

    onSaveTopics(
      normalized,
      editingTopic
        ? `Conteúdo "${payload.title}" atualizado na trilha ENEM.`
        : `Novo conteúdo "${payload.title}" cadastrado na Etapa ${payload.stage}.`,
    );

    if (formStatus === 'estudado' && autoFlashcardsOnDone) {
      onGenerateTopicFlashcards(payload);
    }

    setModalOpen(false);
  };

  const handleStatusChange = (topic: EnemLearningTopic, nextStatus: EnemTopicStudyStatus) => {
    const updatedTopic = { ...topic, studyStatus: nextStatus };
    const nextList = orderedTopics.map((t) => (t.id === topic.id ? updatedTopic : t));
    onSaveTopics(
      nextList,
      nextStatus === 'estudado'
        ? `"${topic.title}" marcado como Estudado!`
        : `Status de "${topic.title}" atualizado.`,
    );
    if (nextStatus === 'estudado' && autoFlashcardsOnDone) {
      onGenerateTopicFlashcards(updatedTopic);
    }
  };

  const handleMove = (topicId: string, dir: 'up' | 'down') => {
    const nextList = reorderEnemTopic(orderedTopics, topicId, dir);
    onSaveTopics(nextList, 'Ordem lógica de aprendizado atualizada.');
  };

  const handleDeleteTopic = (topic: EnemLearningTopic) => {
    const nextList = orderedTopics
      .filter((t) => t.id !== topic.id)
      .map((t, i) => ({ ...t, orderIndex: i + 1 }));
    onSaveTopics(nextList, `Conteúdo "${topic.title}" removido da trilha ENEM.`);
  };

  const getTopicFlashcardCount = (topicId: string) =>
    [1, 2, 3].filter((n) => existingFlashcardIds.has(`fc-topic-${topicId}-${n}`)).length;

  return (
    <div className="space-y-4" data-testid="enem-logical-path-panel">
      {/* Summary & Action Header */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              <ListOrdered className="w-3.5 h-3.5" />
              Sequência Pedagógica · Pré-requisitos → Base → Aprofundamento → Síntese
            </div>
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white mt-0.5">
              Trilha Lógica &amp; Lista Completa de Assuntos do ENEM ({stats.total} conteúdos · {stats.totalSubtopics} subassuntos)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Estude na ordem ideal de aprendizado, cadastre novos assuntos, edite qualquer item e gere flashcards FSRS automaticamente para cada assunto estudado.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="btn-generate-all-studied-flashcards"
              onClick={onGenerateAllStudiedFlashcards}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" /> Gerar Flashcards dos Estudados ({stats.studied})
            </button>
            <button
              type="button"
              data-testid="btn-add-enem-topic"
              onClick={openNewModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" /> Novo Conteúdo
            </button>
          </div>
        </div>

        {/* Progress Bar + Auto Flashcard Option */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="md:col-span-7 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Progresso na Trilha Lógica: <strong className="font-mono">{stats.studied}/{stats.total}</strong> estudados ({stats.studying} em estudo)
              </span>
              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{stats.pct}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${stats.pct}%` }}
              />
            </div>
          </div>

          <div className="md:col-span-5 flex flex-wrap items-center justify-end gap-3 text-xs">
            <label className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoFlashcardsOnDone}
                onChange={(e) => setAutoFlashcardsOnDone(e.target.checked)}
                className="accent-indigo-600 rounded"
              />
              <span>Gerar flashcards ao marcar como Estudado</span>
            </label>
          </div>
        </div>

        {/* Search + Area + Status Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="Buscar assunto ou subassunto do ENEM"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar assunto, subassunto ou fórmula..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
            />
          </div>

          <select
            aria-label="Filtrar por status de estudo"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'todos' | EnemTopicStudyStatus)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
          >
            <option value="todos">Todos os status</option>
            <option value="nao_iniciado">Não iniciado</option>
            <option value="em_estudo">Em estudo</option>
            <option value="estudado">Estudado</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ALL_AREAS.map((area) => (
            <button
              key={area}
              type="button"
              onClick={() => setAreaFilter(area)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                areaFilter === area
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
              }`}
            >
              {area}
            </button>
          ))}
        </div>
      </div>

      {/* Stages 1 -> 4 in Logical Learning Order */}
      {([1, 2, 3, 4] as EnemTopicStage[]).map((stage) => {
        const stageTopics = filteredTopics.filter((t) => t.stage === stage);
        if (stageTopics.length === 0) return null;
        const meta = ENEM_STAGE_META[stage];
        const stageStudied = stageTopics.filter((t) => t.studyStatus === 'estudado').length;
        const isCollapsed = Boolean(collapsedStages[stage]);

        return (
          <section
            key={stage}
            data-testid={`enem-stage-${stage}`}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
          >
            <button
              type="button"
              onClick={() => setCollapsedStages((prev) => ({ ...prev, [stage]: !prev[stage] }))}
              className="w-full px-5 py-3.5 bg-slate-50/80 dark:bg-slate-950/60 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-left cursor-pointer"
            >
              <div className="flex items-start gap-3">
                <span
                  className="w-7 h-7 rounded-lg text-white font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5"
                  style={{ backgroundColor: meta.accentHex }}
                >
                  E{stage}
                </span>
                <div>
                  <h4 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                    {meta.label}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {meta.description}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-xs font-mono shrink-0">
                <span className="font-bold text-slate-700 dark:text-slate-200">
                  {stageStudied}/{stageTopics.length} estudados
                </span>
                {isCollapsed ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronUp className="w-4 h-4 text-slate-400" />}
              </div>
            </button>

            {!isCollapsed && (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {stageTopics.map((topic) => {
                  const syncedCount = getTopicFlashcardCount(topic.id);
                  const isExpanded = expandedTopicIds[topic.id] !== false; // Expanded by default so full detailed list is visible!
                  const areaHex = ENEM_AREA_COLORS[topic.area] || '#4F46E5';
                  const statusInfo = STATUS_META[topic.studyStatus];
                  const isFirst = orderedTopics[0]?.id === topic.id;
                  const isLast = orderedTopics[orderedTopics.length - 1]?.id === topic.id;

                  return (
                    <div
                      key={topic.id}
                      data-testid={`enem-topic-row-${topic.id}`}
                      className={`p-4 transition-colors ${
                        topic.studyStatus === 'estudado'
                          ? 'bg-emerald-50/20 dark:bg-emerald-950/10'
                          : ''
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        {/* Left: Order step + title + metadata */}
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <div className="flex flex-col items-center gap-1 shrink-0 pt-0.5">
                            <span
                              className="w-8 h-8 rounded-lg font-mono text-xs font-bold flex items-center justify-center border"
                              style={{
                                borderColor: `${areaHex}55`,
                                backgroundColor: `${areaHex}15`,
                                color: areaHex,
                              }}
                              title={`Passo #${topic.orderIndex} na sequência lógica`}
                            >
                              #{String(topic.orderIndex).padStart(2, '0')}
                            </span>
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                disabled={isFirst}
                                onClick={() => handleMove(topic.id, 'up')}
                                aria-label={`Subir ${topic.title} na ordem lógica`}
                                title="Mover para antes na ordem lógica"
                                className="p-0.5 rounded text-slate-400 hover:text-indigo-600 disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={isLast}
                                onClick={() => handleMove(topic.id, 'down')}
                                aria-label={`Descer ${topic.title} na ordem lógica`}
                                title="Mover para depois na ordem lógica"
                                className="p-0.5 rounded text-slate-400 hover:text-indigo-600 disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2 text-[11px]">
                              <span className="font-bold" style={{ color: areaHex }}>
                                {topic.area}
                              </span>
                              <span className="text-slate-300 dark:text-slate-700">·</span>
                              <span className="text-slate-500 font-medium">
                                Incidência: {topic.incidence}
                              </span>
                              <span className="text-slate-300 dark:text-slate-700">·</span>
                              <span className="inline-flex items-center gap-1 text-slate-500 font-mono">
                                <Clock className="w-3 h-3" /> {topic.estimatedHours}h
                              </span>
                              {topic.isCustom && (
                                <span className="px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-[10px] font-semibold">
                                  Personalizado
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <h5 className="font-display font-bold text-sm text-slate-900 dark:text-white leading-snug">
                                {topic.title}
                              </h5>
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedTopicIds((prev) => ({ ...prev, [topic.id]: !isExpanded }))
                                }
                                className="text-[11px] text-slate-400 hover:text-indigo-600 cursor-pointer"
                                title={isExpanded ? 'Recolher detalhes' : 'Expandir detalhes'}
                              >
                                {isExpanded ? 'Ocultar lista' : `Ver ${topic.detailedSubtopics.length} subassuntos`}
                              </button>
                            </div>

                            {topic.prerequisites.length > 0 && (
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                <strong className="text-slate-700 dark:text-slate-300">Pré-requisitos:</strong>{' '}
                                {topic.prerequisites.join(' · ')}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Right: Status + Flashcards + Edit/Delete */}
                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <select
                            aria-label={`Status de estudo de ${topic.title}`}
                            data-testid={`select-topic-status-${topic.id}`}
                            value={topic.studyStatus}
                            onChange={(e) => handleStatusChange(topic, e.target.value as EnemTopicStudyStatus)}
                            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${statusInfo.className}`}
                          >
                            <option value="nao_iniciado">Não iniciado</option>
                            <option value="em_estudo">Em estudo</option>
                            <option value="estudado">✓ Estudado</option>
                          </select>

                          <button
                            type="button"
                            data-testid={`btn-generate-topic-flashcards-${topic.id}`}
                            onClick={() => onGenerateTopicFlashcards(topic)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                              syncedCount >= 3
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                                : 'bg-indigo-600 hover:bg-indigo-700 border-indigo-600 text-white'
                            }`}
                            title="Gerar flashcards FSRS para este assunto"
                          >
                            <Layers className="w-3 h-3" />
                            {syncedCount >= 3 ? `${syncedCount} Flashcards ✓` : 'Gerar Flashcards'}
                          </button>

                          {syncedCount > 0 && (
                            <button
                              type="button"
                              onClick={() => onOpenFsrsDeck(`ENEM · ${topic.area}`)}
                              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-[11px] font-semibold cursor-pointer"
                              title="Revisar no baralho FSRS"
                            >
                              <Brain className="w-3 h-3" /> FSRS
                            </button>
                          )}

                          <button
                            type="button"
                            data-testid={`btn-edit-enem-topic-${topic.id}`}
                            aria-label={`Editar conteúdo ${topic.title}`}
                            onClick={() => openEditModal(topic)}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-indigo-600 hover:border-indigo-300 cursor-pointer"
                            title="Editar conteúdo"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            data-testid={`btn-delete-enem-topic-${topic.id}`}
                            aria-label={`Excluir conteúdo ${topic.title}`}
                            onClick={() => handleDeleteTopic(topic)}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-red-600 hover:border-red-300 cursor-pointer"
                            title="Excluir conteúdo"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Detailed Subtopics + Formula/Key Concepts */}
                      {isExpanded && (
                        <div className="mt-3 pl-0 sm:pl-11 space-y-2.5 text-xs">
                          <div className="rounded-lg bg-slate-50/80 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 p-3 space-y-1.5">
                            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                              Lista Detalhada de Assuntos ({topic.detailedSubtopics.length})
                            </div>
                            <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-1">
                              {topic.detailedSubtopics.map((sub, idx) => (
                                <li
                                  key={idx}
                                  className="flex items-start gap-1.5 text-slate-700 dark:text-slate-200 leading-snug"
                                >
                                  {topic.studyStatus === 'estudado' ? (
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                                  ) : (
                                    <Circle className="w-3 h-3 text-slate-300 dark:text-slate-600 shrink-0 mt-1" />
                                  )}
                                  <span>
                                    <MathText text={sub} />
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex-1 min-w-[240px] rounded-lg bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900/60 px-3 py-2 text-[11px] text-slate-800 dark:text-slate-200">
                              <span className="font-bold text-indigo-700 dark:text-indigo-300 mr-1.5">
                                Essencial / Fórmula:
                              </span>
                              <MathText text={topic.keyConcepts} className="inline" />
                            </div>

                            <div className="flex items-center gap-1.5">
                              {topic.youtubeUrl && (
                                <a
                                  href={topic.youtubeUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-[11px] font-semibold hover:bg-red-100"
                                >
                                  <Youtube className="w-3.5 h-3.5" /> Aula YouTube <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                              {topic.linkedLessonId && onOpenLinkedLesson && (
                                <button
                                  type="button"
                                  onClick={() => onOpenLinkedLesson(topic.linkedLessonId!)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold hover:border-emerald-400 cursor-pointer"
                                >
                                  <BookOpen className="w-3.5 h-3.5" /> Questões &amp; Aula
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}

      {filteredTopics.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-xs text-slate-500">
          Nenhum assunto encontrado com os filtros atuais. Clique em <strong>+ Novo Conteúdo</strong> para cadastrar.
        </div>
      )}

      {/* Create / Edit ENEM Content Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div
            role="dialog"
            aria-label={editingTopic ? 'Editar Conteúdo do ENEM' : 'Cadastrar Novo Conteúdo do ENEM'}
            data-testid="modal-enem-topic"
            className="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-xl my-6"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ListOrdered className="w-4 h-4 text-emerald-600" />
                <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
                  {editingTopic ? 'Editar Conteúdo do ENEM' : 'Cadastrar Novo Conteúdo do ENEM'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Fechar modal"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="space-y-3 text-xs">
              <div>
                <label htmlFor="enem-topic-title" className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Título do Conteúdo / Assunto *
                </label>
                <input
                  id="enem-topic-title"
                  data-testid="input-enem-topic-title"
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Ex.: Eletrostática, Campo Elétrico e Capacitores"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <div>
                  <label htmlFor="enem-topic-area" className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Disciplina
                  </label>
                  <select
                    id="enem-topic-area"
                    data-testid="select-enem-topic-area"
                    value={formArea}
                    onChange={(e) => setFormArea(e.target.value as EnemTopicArea)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {ALL_AREAS.filter((a) => a !== 'Todas').map((a) => (
                      <option key={a} value={a}>{a}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="enem-topic-stage" className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Etapa Lógica
                  </label>
                  <select
                    id="enem-topic-stage"
                    data-testid="select-enem-topic-stage"
                    value={formStage}
                    onChange={(e) => setFormStage(Number(e.target.value) as EnemTopicStage)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value={1}>Etapa 1 · Base</option>
                    <option value={2}>Etapa 2 · Núcleo</option>
                    <option value={3}>Etapa 3 · Aprofundamento</option>
                    <option value={4}>Etapa 4 · Alta Performance</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="enem-topic-incidence" className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Incidência
                  </label>
                  <select
                    id="enem-topic-incidence"
                    value={formIncidence}
                    onChange={(e) => setFormIncidence(e.target.value as EnemLearningTopic['incidence'])}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="Muito Alta">Muito Alta</option>
                    <option value="Alta">Alta</option>
                    <option value="Média">Média</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="enem-topic-status" className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Status
                  </label>
                  <select
                    id="enem-topic-status"
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as EnemTopicStudyStatus)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="nao_iniciado">Não iniciado</option>
                    <option value="em_estudo">Em estudo</option>
                    <option value="estudado">Estudado</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label htmlFor="enem-topic-order" className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Ordem na Trilha (#)
                  </label>
                  <input
                    id="enem-topic-order"
                    type="number"
                    min={1}
                    max={200}
                    value={formOrderIndex}
                    onChange={(e) => setFormOrderIndex(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="enem-topic-hours" className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Carga Estimada (h)
                  </label>
                  <input
                    id="enem-topic-hours"
                    type="number"
                    min={1}
                    max={100}
                    value={formHours}
                    onChange={(e) => setFormHours(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="enem-topic-yt" className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Link Aula YouTube (opcional)
                  </label>
                  <input
                    id="enem-topic-yt"
                    type="url"
                    value={formYoutubeUrl}
                    onChange={(e) => setFormYoutubeUrl(e.target.value)}
                    placeholder="https://www.youtube.com/..."
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="enem-topic-prereqs" className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Pré-requisitos (separados por vírgula)
                </label>
                <input
                  id="enem-topic-prereqs"
                  type="text"
                  value={formPrereqs}
                  onChange={(e) => setFormPrereqs(e.target.value)}
                  placeholder="Ex.: Funções de 1º e 2º grau, Leis de Newton"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div>
                <label htmlFor="enem-topic-subtopics" className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Lista Detalhada de Subassuntos (1 subassunto por linha)
                </label>
                <textarea
                  id="enem-topic-subtopics"
                  data-testid="textarea-enem-topic-subtopics"
                  rows={4}
                  value={formSubtopics}
                  onChange={(e) => setFormSubtopics(e.target.value)}
                  placeholder={"Carga elétrica e processos de eletrização\nLei de Coulomb ($F = k \\frac{|q_1 q_2|}{d^2}$)\nCampo elétrico e potencial elétrico"}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 leading-relaxed"
                />
              </div>

              <div>
                <label htmlFor="enem-topic-concepts" className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Conceitos &amp; Fórmulas-Chave (usado também nos flashcards; suporta LaTeX $...$)
                </label>
                <textarea
                  id="enem-topic-concepts"
                  data-testid="textarea-enem-topic-concepts"
                  rows={2}
                  value={formKeyConcepts}
                  onChange={(e) => setFormKeyConcepts(e.target.value)}
                  placeholder="Ex.: Lei de Coulomb: $F = k_0 \frac{|q_1 q_2|}{d^2}$."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-medium cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  data-testid="btn-save-enem-topic"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" /> {editingTopic ? 'Salvar Alterações' : 'Cadastrar Conteúdo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
