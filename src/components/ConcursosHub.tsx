import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  Circle,
  ClipboardList,
  Download,
  Edit3,
  ExternalLink,
  FileCode2,
  FileText,
  HelpCircle,
  PlayCircle,
  Plus,
  Search,
  Trash2,
  Youtube,
} from 'lucide-react';
import {
  CONCURSO_SIMULADOS,
  CONCURSO_STUDY_MODULES,
  CONCURSO_STUDY_SCHEDULE,
  OPEN_CONCURSOS_CATALOG,
  type ConcursoQuestion,
  type ConcursoStudyModule,
  type OpenConcursoItem,
} from '../data/concursosData';
import { StudyVisualDiagram } from '../utils/studyVisualDiagrams';
import {
  downloadSummaryPdf,
  downloadSummaryVisualHtml,
  type SummaryExportPayload,
} from '../utils/studyExport';
import { InteractiveSimuladoRunner, type RunnerPack } from './InteractiveSimuladoRunner';
import type {
  ConcursoInscrito,
  ConcursoStudyProgress,
  ExamAttempt,
  MistakeLog,
} from '../types/platform';

interface ConcursosHubProps {
  concursosInscritos: ConcursoInscrito[];
  progress: ConcursoStudyProgress;
  onUpdateProgress: (next: ConcursoStudyProgress) => void;
  onAddConcursoInscrito: (item: Omit<ConcursoInscrito, 'id'>) => void;
  onUpdateConcursoInscrito: (item: ConcursoInscrito) => void;
  onDeleteConcursoInscrito: (id: string) => void;
  onSaveSimuladoAttempt: (attempt: Omit<ExamAttempt, 'id'>) => void;
  onSendMistakeToLog: (mistake: Omit<MistakeLog, 'id'>) => void;
}

type ConcursosView = 'abertos' | 'cronograma' | 'conteudos' | 'simulados';
type ModuleTab = 'resumo' | 'aula' | 'questoes';

const LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;

export const ConcursosHub: React.FC<ConcursosHubProps> = ({
  concursosInscritos,
  progress,
  onUpdateProgress,
  onAddConcursoInscrito,
  onUpdateConcursoInscrito,
  onDeleteConcursoInscrito,
  onSaveSimuladoAttempt,
  onSendMistakeToLog,
}) => {
  const [view, setView] = useState<ConcursosView>('abertos');
  const [nivelFilter, setNivelFilter] = useState<'Todos' | OpenConcursoItem['nivel']>('Todos');
  const [areaFilter, setAreaFilter] = useState<'Todas' | OpenConcursoItem['area']>('Todas');
  const [searchQuery, setSearchQuery] = useState('');

  // Manual CRUD form for Meus Concursos Inscritos
  const [newOrgao, setNewOrgao] = useState('');
  const [newCargo, setNewCargo] = useState('');
  const [newBanca, setNewBanca] = useState('Cebraspe');
  const [newNivel, setNewNivel] = useState<'Médio' | 'Superior'>('Superior');
  const [newDataProva, setNewDataProva] = useState('2027-04-11');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<ConcursoInscrito | null>(null);

  // Study modules state
  const [subjectFilter, setSubjectFilter] = useState<string>('Todas');
  const [moduleTabs, setModuleTabs] = useState<Record<string, ModuleTab>>({});
  const [activeQByModule, setActiveQByModule] = useState<Record<string, number>>({});
  const [focusedModuleId, setFocusedModuleId] = useState<string | null>(null);
  const [sentMistakes, setSentMistakes] = useState<Record<string, boolean>>({});

  const watchedSet = useMemo(() => new Set(progress.watchedModuleIds || []), [progress.watchedModuleIds]);
  const completedSchedSet = useMemo(
    () => new Set(progress.completedScheduleIds || []),
    [progress.completedScheduleIds],
  );

  const totalScheduleTasks = useMemo(
    () => CONCURSO_STUDY_SCHEDULE.reduce((acc, w) => acc + w.tasks.length, 0),
    [],
  );
  const schedulePct = totalScheduleTasks > 0 ? Math.round((completedSchedSet.size / totalScheduleTasks) * 100) : 0;

  const totalQAnswered = Object.keys(progress.answeredQuestions || {}).length;
  const totalQCorrect = Object.values(progress.answeredQuestions || {}).filter((a) => a.isCorrect).length;

  const trackedOrgaos = useMemo(
    () => new Set(concursosInscritos.map((c) => `${c.orgao.toLowerCase()}::${c.cargo.toLowerCase()}`)),
    [concursosInscritos],
  );

  const filteredOpenConcursos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return OPEN_CONCURSOS_CATALOG.filter((c) => {
      if (nivelFilter !== 'Todos' && c.nivel !== nivelFilter) return false;
      if (areaFilter !== 'Todas' && c.area !== areaFilter) return false;
      if (q) {
        const hay = `${c.orgao} ${c.cargo} ${c.banca} ${c.uf} ${c.materiasChave.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [nivelFilter, areaFilter, searchQuery]);

  const targetConcurso = useMemo(
    () =>
      OPEN_CONCURSOS_CATALOG.find((c) => c.id === progress.targetConcursoId) || OPEN_CONCURSOS_CATALOG[0],
    [progress.targetConcursoId],
  );

  const filteredModules = useMemo(() => {
    if (subjectFilter === 'Todas') return CONCURSO_STUDY_MODULES;
    return CONCURSO_STUDY_MODULES.filter((m) => m.subject === subjectFilter);
  }, [subjectFilter]);

  const simuladoPacks: RunnerPack[] = useMemo(
    () =>
      CONCURSO_SIMULADOS.map((pack) => ({
        id: pack.id,
        title: pack.title,
        subtitle: pack.subtitle,
        badgeLabel: pack.bancaStyle,
        durationMin: pack.durationMin,
        cebraspePenalty: pack.cebraspePenalty,
        questions: pack.questions.map((q) => ({
          id: q.id,
          metaLabel: q.banca,
          subject: q.subject,
          topic: q.topic,
          format: q.format,
          statement: q.statement,
          options: q.options,
          correctIndex: q.correctIndex,
          explanation: q.explanation,
        })),
      })),
    [],
  );

  const handleTrackOpenConcurso = (item: OpenConcursoItem) => {
    const key = `${item.orgao.toLowerCase()}::${item.cargo.toLowerCase()}`;
    if (trackedOrgaos.has(key)) return;
    onAddConcursoInscrito({
      orgao: item.orgao,
      cargo: item.cargo,
      banca: item.banca,
      nivel: item.nivel === 'Médio' ? 'Médio' : 'Superior',
      prazoInscricao: item.inscricoesAte,
      dataProva: item.dataProva,
      linkEdital: item.editalUrl,
    });
  };

  const handleFocusInSchedule = (item: OpenConcursoItem) => {
    onUpdateProgress({ ...progress, targetConcursoId: item.id });
    setView('cronograma');
  };

  const toggleScheduleTask = (taskId: string) => {
    const next = completedSchedSet.has(taskId)
      ? progress.completedScheduleIds.filter((id) => id !== taskId)
      : [...progress.completedScheduleIds, taskId];
    onUpdateProgress({ ...progress, completedScheduleIds: next });
  };

  const toggleModuleWatched = (modId: string) => {
    const next = watchedSet.has(modId)
      ? progress.watchedModuleIds.filter((id) => id !== modId)
      : [...progress.watchedModuleIds, modId];
    onUpdateProgress({ ...progress, watchedModuleIds: next });
  };

  const handleAnswerQuestion = (question: ConcursoQuestion, selectedIndex: number) => {
    const isCorrect = selectedIndex === question.correctIndex;
    onUpdateProgress({
      ...progress,
      answeredQuestions: {
        ...(progress.answeredQuestions || {}),
        [question.id]: { selectedIndex, isCorrect },
      },
    });
  };

  const handleSendQuestionToMistakeLog = (
    mod: ConcursoStudyModule,
    q: ConcursoQuestion,
    selectedIndex: number,
  ) => {
    const isCE = q.format === 'certo_errado' || q.options.length === 2;
    onSendMistakeToLog({
      date: new Date().toISOString().slice(0, 10),
      origin: 'Concurso',
      subject: mod.subject,
      topic: q.topic,
      questionText: `${q.banca} — ${q.statement}`,
      myAnswer: isCE ? q.options[selectedIndex] : `${LETTERS[selectedIndex]}) ${q.options[selectedIndex]}`,
      correctAnswer: isCE ? q.options[q.correctIndex] : `${LETTERS[q.correctIndex]}) ${q.options[q.correctIndex]}`,
      rootCause: 'Lacuna Conceitual',
      resolutionLatex: mod.keyLawOrFormula,
      correctionRule: mod.bancaTrapAlert,
      linkedFlashcardId: null,
      status: 'Aberto',
    });
    setSentMistakes((prev) => ({ ...prev, [q.id]: true }));
  };

  const buildExportPayload = (mod: ConcursoStudyModule): SummaryExportPayload => ({
    trackLabel: `Concursos Públicos · ${mod.bancasFoco}`,
    area: mod.subject,
    title: mod.title,
    youtubeChannel: mod.youtubeChannel,
    youtubeTitle: mod.youtubeTitle,
    youtubeUrl: mod.youtubeUrl,
    durationLabel: mod.durationLabel,
    summaryPoints: mod.summaryPoints,
    keyFormulaOrRule: mod.keyLawOrFormula,
    trapAlert: mod.bancaTrapAlert,
    diagramId: mod.diagramId,
  });

  const jumpToModuleSummary = (modId: string) => {
    setSubjectFilter('Todas');
    setView('conteudos');
    setModuleTabs((prev) => ({ ...prev, [modId]: 'resumo' }));
    setFocusedModuleId(modId);
  };

  return (
    <div className="space-y-5" data-testid="concursos-hub">
      {/* Hero Banner */}
      <div className="rounded-2xl border border-amber-200/80 dark:border-amber-900/50 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              <Building2 className="w-4 h-4" />
              Página Dedicada · Concursos Públicos (Editais Abertos 2026/2027)
            </div>
            <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
              Concursos com Inscrições Abertas, Cronograma, Aulas, Resumos &amp; Simulados
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 max-w-2xl">
              Explore concursos com editais abertos no Brasil, adicione ao seu painel de acompanhamento e estude
              pelo ciclo básico das principais bancas (Vunesp, Cebraspe, FCC, FGV, AOCP) com resumos visuais e
              simulados.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center">
              <div className="font-mono font-bold text-base text-emerald-600 dark:text-emerald-400">
                {OPEN_CONCURSOS_CATALOG.filter((c) => c.status === 'Inscrições Abertas').length}
              </div>
              <div className="text-[10px] text-slate-500">Inscrições Abertas</div>
            </div>
            <div className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center">
              <div className="font-mono font-bold text-base text-amber-600 dark:text-amber-400">
                {concursosInscritos.length}
              </div>
              <div className="text-[10px] text-slate-500">Acompanhados</div>
            </div>
            <div className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-center">
              <div className="font-mono font-bold text-base text-indigo-600 dark:text-indigo-400">
                {totalQAnswered}/{CONCURSO_STUDY_MODULES.reduce((s, m) => s + m.questions.length, 0)}
              </div>
              <div className="text-[10px] text-slate-500">
                {totalQAnswered > 0 ? `Questões (${totalQCorrect} acertos)` : 'Questões Banca'}
              </div>
            </div>
          </div>
        </div>

        {/* 4 Internal Tabs */}
        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          {(
            [
              ['abertos', `Inscrições Abertas (${OPEN_CONCURSOS_CATALOG.length})`, Building2],
              ['cronograma', `Cronograma de Estudo (${schedulePct}%)`, Calendar],
              ['conteudos', 'Aulas, Resumos & Questões', BookOpen],
              ['simulados', 'Simulados Concursos', ClipboardList],
            ] as Array<[ConcursosView, string, React.ComponentType<{ className?: string }>]>
          ).map(([vKey, vLabel, VIcon]) => (
            <button
              key={vKey}
              type="button"
              data-testid={`concursos-subtab-${vKey}`}
              onClick={() => setView(vKey)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === vKey
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-amber-400'
              }`}
            >
              <VIcon className="w-3.5 h-3.5" /> {vLabel}
            </button>
          ))}
        </div>
      </div>

      {/* VIEW 1: INSCRIÇÕES ABERTAS + MEUS CONCURSOS ACOMPANHADOS */}
      {view === 'abertos' && (
        <div className="space-y-6" data-testid="concursos-abertos-view">
          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar órgão, cargo, banca ou UF..."
                  className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs w-60"
                />
              </div>

              <select
                value={nivelFilter}
                onChange={(e) => setNivelFilter(e.target.value as 'Todos' | OpenConcursoItem['nivel'])}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              >
                <option value="Todos">Todos os níveis</option>
                <option value="Médio">Nível Médio</option>
                <option value="Superior">Nível Superior</option>
                <option value="Médio/Superior">Médio e Superior</option>
              </select>

              <select
                value={areaFilter}
                onChange={(e) => setAreaFilter(e.target.value as 'Todas' | OpenConcursoItem['area'])}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              >
                <option value="Todas">Todas as áreas</option>
                <option value="Policial">Policial</option>
                <option value="Tribunais">Tribunais &amp; Defensorias</option>
                <option value="Saúde">Saúde</option>
                <option value="Educação/Adm">Educação / Adm</option>
                <option value="Fiscal">Fiscal</option>
                <option value="Prefeituras">Prefeituras</option>
              </select>
            </div>

            <span className="text-xs text-slate-500">
              Exibindo {filteredOpenConcursos.length} concursos monitorados
            </span>
          </div>

          {/* Open Concursos Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredOpenConcursos.map((item) => {
              const isTracked = trackedOrgaos.has(`${item.orgao.toLowerCase()}::${item.cargo.toLowerCase()}`);
              const statusColor =
                item.status === 'Inscrições Abertas'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : item.status === 'Edital Publicado'
                    ? 'text-indigo-700 dark:text-indigo-400'
                    : 'text-amber-700 dark:text-amber-400';

              return (
                <article
                  key={item.id}
                  data-testid={`open-concurso-card-${item.id}`}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-3.5"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className={`font-bold uppercase tracking-wide ${statusColor}`}>{item.status}</span>
                      <span className="font-mono text-slate-500">
                        {item.uf} · {item.banca}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white leading-snug">
                        {item.orgao}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{item.cargo}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                      <div className="rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-100 dark:border-slate-800 p-2">
                        <div className="text-slate-500">Remuneração</div>
                        <div className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                          {item.salario}
                        </div>
                      </div>
                      <div className="rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-100 dark:border-slate-800 p-2">
                        <div className="text-slate-500">Vagas · Nível</div>
                        <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                          {item.vagas}
                        </div>
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-600 dark:text-slate-400 space-y-0.5">
                      <div>
                        <strong>Inscrições até:</strong> {item.inscricoesAte} · <strong>Prova:</strong>{' '}
                        <span className="font-mono">{item.dataProva}</span>
                      </div>
                      <div>
                        <strong>Matérias-chave:</strong> {item.materiasChave.join(', ')}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                    <button
                      type="button"
                      data-testid={`btn-track-${item.id}`}
                      disabled={isTracked}
                      onClick={() => handleTrackOpenConcurso(item)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold cursor-pointer ${
                        isTracked
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                          : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                      }`}
                    >
                      {isTracked ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" /> Acompanhando
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" /> Acompanhar
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleFocusInSchedule(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-amber-500 font-semibold cursor-pointer"
                    >
                      <Calendar className="w-3 h-3" /> Cronograma
                    </button>

                    <a
                      href={item.editalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-auto inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
                    >
                      Banca <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Meus Concursos Inscritos / Acompanhados CRUD */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                  Meus Concursos Inscritos &amp; Acompanhamento Pessoal ({concursosInscritos.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Cadastre qualquer edital personalizado ou clique em "+ Acompanhar" na lista acima.
                </p>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newOrgao.trim() || !newCargo.trim()) return;
                onAddConcursoInscrito({
                  orgao: newOrgao.trim(),
                  cargo: newCargo.trim(),
                  banca: newBanca.trim() || 'Cebraspe',
                  nivel: newNivel,
                  prazoInscricao: newDataProva,
                  dataProva: newDataProva,
                  linkEdital: '',
                });
                setNewOrgao('');
                setNewCargo('');
              }}
              className="grid grid-cols-1 md:grid-cols-6 gap-2 text-xs"
            >
              <input
                value={newOrgao}
                onChange={(e) => setNewOrgao(e.target.value)}
                placeholder="Órgão (ex.: Polícia Federal)"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                value={newCargo}
                onChange={(e) => setNewCargo(e.target.value)}
                placeholder="Cargo (ex.: Agente Administrativo)"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                value={newBanca}
                onChange={(e) => setNewBanca(e.target.value)}
                placeholder="Banca (ex.: Cebraspe)"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <select
                value={newNivel}
                onChange={(e) => setNewNivel(e.target.value as 'Médio' | 'Superior')}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="Superior">Nível Superior</option>
                <option value="Médio">Nível Médio</option>
              </select>
              <input
                type="date"
                value={newDataProva}
                onChange={(e) => setNewDataProva(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <button
                type="submit"
                className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer"
              >
                + Adicionar Edital
              </button>
            </form>

            {concursosInscritos.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {concursosInscritos.map((c) => {
                  const isEditing = editingId === c.id && editDraft;
                  if (isEditing && editDraft) {
                    return (
                      <div
                        key={c.id}
                        className="p-3 rounded-lg border border-indigo-400 bg-indigo-50/40 dark:bg-indigo-950/20 text-xs space-y-2"
                      >
                        <input
                          value={editDraft.orgao}
                          onChange={(e) => setEditDraft({ ...editDraft, orgao: e.target.value })}
                          className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                        />
                        <input
                          value={editDraft.cargo}
                          onChange={(e) => setEditDraft({ ...editDraft, cargo: e.target.value })}
                          className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                        <div className="grid grid-cols-2 gap-1.5">
                          <input
                            value={editDraft.banca}
                            onChange={(e) => setEditDraft({ ...editDraft, banca: e.target.value })}
                            className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                          <input
                            type="date"
                            value={editDraft.dataProva}
                            onChange={(e) => setEditDraft({ ...editDraft, dataProva: e.target.value })}
                            className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null);
                              setEditDraft(null);
                            }}
                            className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateConcursoInscrito(editDraft);
                              setEditingId(null);
                              setEditDraft(null);
                            }}
                            className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold cursor-pointer"
                          >
                            Salvar
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={c.id}
                      className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 text-xs flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="font-semibold text-slate-900 dark:text-white truncate">{c.orgao}</div>
                        <div className="text-slate-600 dark:text-slate-300 truncate">{c.cargo}</div>
                        <div className="text-[11px] text-slate-500">
                          {c.banca} · Nível {c.nivel} · Prova <span className="font-mono">{c.dataProva}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(c.id);
                            setEditDraft({ ...c });
                          }}
                          aria-label={`Editar ${c.orgao}`}
                          className="p-1 text-slate-400 hover:text-indigo-500 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteConcursoInscrito(c.id)}
                          aria-label={`Excluir ${c.orgao}`}
                          className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* VIEW 2: CRONOGRAMA DE ESTUDO PARA CONCURSOS */}
      {view === 'cronograma' && (
        <div className="space-y-4" data-testid="concursos-cronograma-view">
          {/* Target Concurso Selector */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                Concurso-Alvo do Cronograma
              </div>
              <div className="font-display font-bold text-sm text-slate-900 dark:text-white">
                {targetConcurso.orgao} — {targetConcurso.cargo}
              </div>
              <div className="text-xs text-slate-500">
                Banca: <strong>{targetConcurso.banca}</strong> · Prova:{' '}
                <span className="font-mono">{targetConcurso.dataProva}</span> · Foco:{' '}
                {targetConcurso.materiasChave.join(', ')}
              </div>
            </div>

            <select
              value={progress.targetConcursoId}
              onChange={(e) => onUpdateProgress({ ...progress, targetConcursoId: e.target.value })}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs max-w-xs"
            >
              {OPEN_CONCURSOS_CATALOG.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.orgao} ({c.banca})
                </option>
              ))}
            </select>
          </div>

          {CONCURSO_STUDY_SCHEDULE.map((week) => {
            const doneCount = week.tasks.filter((t) => completedSchedSet.has(t.id)).length;
            return (
              <div
                key={week.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
              >
                <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-950/50">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                      {week.weekLabel} · {week.phase} · Meta {week.hoursTarget}h
                    </div>
                    <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white mt-0.5">
                      {week.focusTitle}
                    </h3>
                  </div>
                  <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-200">
                    {doneCount}/{week.tasks.length} concluídas
                  </span>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {week.tasks.map((task) => {
                    const done = completedSchedSet.has(task.id);
                    return (
                      <div
                        key={task.id}
                        className={`px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs ${
                          done ? 'bg-emerald-50/30 dark:bg-emerald-950/10' : ''
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => toggleScheduleTask(task.id)}
                            aria-label={`Marcar ${task.activity}`}
                            className="mt-0.5 shrink-0 cursor-pointer"
                          >
                            {done ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <Circle className="w-4 h-4 text-slate-400 hover:text-emerald-500" />
                            )}
                          </button>
                          <div className="min-w-0 space-y-0.5">
                            <div className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                              {task.day} · {task.subject} · {task.durationMin} min
                            </div>
                            <div
                              className={`font-semibold text-slate-900 dark:text-white ${
                                done ? 'line-through opacity-65' : ''
                              }`}
                            >
                              {task.activity}
                            </div>
                          </div>
                        </div>

                        {task.moduleId ? (
                          <button
                            type="button"
                            onClick={() => jumpToModuleSummary(task.moduleId!)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-amber-500 font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <BookOpen className="w-3.5 h-3.5" /> Abrir Aula &amp; Resumo
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setView('simulados')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <ClipboardList className="w-3.5 h-3.5" /> Ir ao Simulado
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 3: AULAS YOUTUBE, RESUMOS VISUAIS + EXPORTAR E QUESTÕES POR DISCIPLINA */}
      {view === 'conteudos' && (
        <div className="space-y-4" data-testid="concursos-conteudos-view">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {['Todas', ...CONCURSO_STUDY_MODULES.map((m) => m.subject)].map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSubjectFilter(subj)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    subjectFilter === subj
                      ? 'bg-amber-600 text-white border-amber-600'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-amber-400'
                  }`}
                >
                  {subj}
                </button>
              ))}
            </div>
            <span className="text-xs text-slate-500">
              {filteredModules.length} disciplinas do Ciclo Básico · Esquemas visuais + Exportar PDF/HTML + Questões
            </span>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {filteredModules.map((mod) => {
              const activeTab: ModuleTab = moduleTabs[mod.id] || 'resumo';
              const isWatched = watchedSet.has(mod.id);
              const activeQIdx = activeQByModule[mod.id] || 0;
              const currentQ = mod.questions[activeQIdx] || mod.questions[0];
              const answerRec = progress.answeredQuestions?.[currentQ.id];
              const modCorrectCount = mod.questions.filter(
                (q) => progress.answeredQuestions?.[q.id]?.isCorrect,
              ).length;
              const isCE = currentQ.format === 'certo_errado' || currentQ.options.length === 2;

              return (
                <article
                  key={mod.id}
                  data-testid={`concurso-module-${mod.id}`}
                  className={`rounded-xl border bg-white dark:bg-slate-900 overflow-hidden flex flex-col ${
                    focusedModuleId === mod.id
                      ? 'border-amber-500 ring-2 ring-amber-500/20'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        <span className="text-amber-700 dark:text-amber-400 font-bold">{mod.subject}</span>
                        {' · '}
                        {mod.weightLabel}
                        {' · '}
                        {mod.bancasFoco}
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleModuleWatched(mod.id)}
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg border shrink-0 cursor-pointer ${
                          isWatched
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                            : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-emerald-400'
                        }`}
                      >
                        {isWatched ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
                        {isWatched ? 'Estudada' : 'Concluir'}
                      </button>
                    </div>

                    <h3 className="font-display font-bold text-base text-slate-900 dark:text-white leading-snug">
                      {mod.title}
                    </h3>

                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {(
                        [
                          ['resumo', 'Resumo Visual', FileText],
                          ['aula', 'Aula YouTube', Youtube],
                          ['questoes', `Questões (${modCorrectCount}/${mod.questions.length})`, HelpCircle],
                        ] as Array<[ModuleTab, string, React.ComponentType<{ className?: string }>]>
                      ).map(([tKey, tLabel, TIcon]) => (
                        <button
                          key={tKey}
                          type="button"
                          onClick={() => setModuleTabs((prev) => ({ ...prev, [mod.id]: tKey }))}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                            activeTab === tKey
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                          }`}
                        >
                          <TIcon className="w-3 h-3" /> {tLabel}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 flex-1 text-xs space-y-3">
                    {activeTab === 'resumo' && (
                      <div className="space-y-3">
                        <StudyVisualDiagram diagramId={mod.diagramId} />

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                            Resumo Detalhado da Disciplina
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => downloadSummaryPdf(buildExportPayload(mod))}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-indigo-400 font-semibold text-[11px] cursor-pointer"
                            >
                              <Download className="w-3 h-3" /> Exportar PDF
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadSummaryVisualHtml(buildExportPayload(mod))}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-indigo-200 dark:border-indigo-900 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-semibold text-[11px] cursor-pointer"
                            >
                              <FileCode2 className="w-3 h-3" /> HTML Visual
                            </button>
                          </div>
                        </div>

                        <ul className="space-y-2">
                          {mod.summaryPoints.map((pt, idx) => (
                            <li
                              key={idx}
                              className="flex items-start gap-2 text-slate-700 dark:text-slate-200 leading-relaxed"
                            >
                              <span className="w-4 h-4 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                                {idx + 1}
                              </span>
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>

                        <div className="rounded-lg bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900 p-2.5">
                          <div className="text-[10px] font-bold uppercase text-indigo-700 dark:text-indigo-300 mb-0.5">
                            Regra / Lei Seca de Ouro
                          </div>
                          <div className="text-slate-800 dark:text-slate-100 font-medium">{mod.keyLawOrFormula}</div>
                        </div>

                        <div className="rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 p-2.5 flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                          <div>
                            <div className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">
                              Pegadinha Clássica de Banca
                            </div>
                            <div className="text-slate-700 dark:text-slate-200 leading-snug mt-0.5">
                              {mod.bancaTrapAlert}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {activeTab === 'aula' && (
                      <div className="space-y-3">
                        <div className="rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/40 dark:bg-red-950/20 p-3.5 space-y-2.5">
                          <div className="text-[11px] font-bold text-red-700 dark:text-red-400 flex items-center gap-1.5">
                            <PlayCircle className="w-4 h-4" /> {mod.youtubeChannel} · {mod.durationLabel}
                          </div>
                          <div className="font-semibold text-sm text-slate-900 dark:text-white">
                            {mod.youtubeTitle}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <a
                              href={mod.youtubeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold"
                            >
                              <Youtube className="w-4 h-4" /> Assistir no YouTube
                              <ExternalLink className="w-3 h-3" />
                            </a>
                            <button
                              type="button"
                              onClick={() => setModuleTabs((prev) => ({ ...prev, [mod.id]: 'resumo' }))}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <BookOpen className="w-3.5 h-3.5" /> Ver Resumo Visual
                            </button>
                            <button
                              type="button"
                              onClick={() => setModuleTabs((prev) => ({ ...prev, [mod.id]: 'questoes' }))}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-300 font-medium cursor-pointer"
                            >
                              <Award className="w-3.5 h-3.5" /> Treinar Questões
                            </button>
                          </div>
                        </div>

                        <div className="rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-3">
                          <div className="text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400 mb-1">
                            Regra / Lei Seca de Ouro
                          </div>
                          <div className="text-slate-800 dark:text-slate-200 font-medium leading-relaxed">
                            {mod.keyLawOrFormula}
                          </div>
                        </div>
                      </div>
                    )}

                    {activeTab === 'questoes' && (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            {mod.questions.map((qItem, qIdx) => {
                              const rec = progress.answeredQuestions?.[qItem.id];
                              const isActive = qIdx === activeQIdx;
                              let cls =
                                'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300';
                              if (rec?.isCorrect) {
                                cls =
                                  'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300';
                              } else if (rec && !rec.isCorrect) {
                                cls =
                                  'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300';
                              }
                              if (isActive) cls += ' ring-2 ring-indigo-500';
                              return (
                                <button
                                  key={qItem.id}
                                  type="button"
                                  onClick={() => setActiveQByModule((prev) => ({ ...prev, [mod.id]: qIdx }))}
                                  className={`px-2.5 py-1 rounded-lg border font-mono text-[11px] font-bold cursor-pointer ${cls}`}
                                >
                                  Q{qIdx + 1}
                                </button>
                              );
                            })}
                          </div>
                          <span className="font-mono text-[11px] text-slate-500">
                            {currentQ.banca} · {currentQ.topic}
                          </span>
                        </div>

                        <p className="text-slate-800 dark:text-slate-100 leading-relaxed font-medium">
                          {currentQ.statement}
                        </p>

                        <div className="space-y-1.5">
                          {currentQ.options.map((opt, idx) => {
                            const chosen = answerRec?.selectedIndex === idx;
                            const isRight = idx === currentQ.correctIndex;
                            let btnStyle =
                              'border-slate-200 dark:border-slate-800 hover:border-indigo-400 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200';
                            if (answerRec) {
                              if (isRight) {
                                btnStyle =
                                  'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-semibold';
                              } else if (chosen && !isRight) {
                                btnStyle =
                                  'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 font-semibold';
                              }
                            }
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => handleAnswerQuestion(currentQ, idx)}
                                className={`w-full text-left px-3 py-2 rounded-lg border transition-colors flex items-start gap-2 cursor-pointer ${btnStyle}`}
                              >
                                {!isCE && <span className="font-mono font-bold shrink-0">{LETTERS[idx]})</span>}
                                <span>{opt}</span>
                              </button>
                            );
                          })}
                        </div>

                        {answerRec && (
                          <div
                            className={`rounded-lg border p-3 space-y-2 ${
                              answerRec.isCorrect
                                ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30'
                                : 'border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30'
                            }`}
                          >
                            <div className="font-bold text-xs">
                              {answerRec.isCorrect
                                ? `✓ Correto! Gabarito: ${isCE ? currentQ.options[currentQ.correctIndex] : LETTERS[currentQ.correctIndex]}.`
                                : `✗ Gabarito oficial: ${isCE ? currentQ.options[currentQ.correctIndex] : LETTERS[currentQ.correctIndex]}.`}
                            </div>
                            <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                              {currentQ.explanation}
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                              {!answerRec.isCorrect && (
                                <button
                                  type="button"
                                  disabled={Boolean(sentMistakes[currentQ.id])}
                                  onClick={() =>
                                    handleSendQuestionToMistakeLog(mod, currentQ, answerRec.selectedIndex)
                                  }
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:bg-emerald-600 text-white font-semibold text-[11px] cursor-pointer"
                                >
                                  {sentMistakes[currentQ.id]
                                    ? '✓ Enviado ao Caderno de Erros'
                                    : '+ Enviar para Caderno de Erros'}
                                </button>
                              )}
                              {activeQIdx < mod.questions.length - 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setActiveQByModule((prev) => ({ ...prev, [mod.id]: activeQIdx + 1 }))
                                  }
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-[11px] cursor-pointer"
                                >
                                  Próxima Questão (Q{activeQIdx + 2}) →
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 4: SIMULADOS CONCURSOS */}
      {view === 'simulados' && (
        <InteractiveSimuladoRunner
          mode="concurso"
          packs={simuladoPacks}
          onSaveAttempt={onSaveSimuladoAttempt}
          onSendMistakeToLog={onSendMistakeToLog}
        />
      )}
    </div>
  );
};
