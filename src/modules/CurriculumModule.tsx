import React, { useMemo, useState } from 'react';
import {
  Award,
  Briefcase,
  CalendarRange,
  Check,
  Copy,
  Download,
  Edit3,
  Eye,
  FileDown,
  FileText,
  Github,
  Globe,
  GraduationCap,
  Linkedin,
  Mail,
  MapPin,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Trash2,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { FolderLinkButton } from '../components/FolderLinkButton';
import {
  buildDetailedCurriculumFromSchedule,
  formatCurriculumMarkdown,
  formatCurriculumPlainText,
  formatPeriodRange,
  sanitizeCurriculumRole,
} from '../utils/cronogramaCurriculumBuilder';
import { downloadDetailedCurriculumPdf } from '../utils/curriculumPdf';
import { downloadDetailedCurriculumDocx } from '../utils/curriculumDocx';
import type {
  CurriculumAchievement,
  CurriculumData,
  CurriculumEducation,
  CurriculumExperience,
  CurriculumOrgRole,
  CurriculumProject,
  CurriculumSkillGroup,
} from '../types/platform';

export const CurriculumModule: React.FC = () => {
  const { activeWorkspace, updateWorkspace, setActiveModule } = usePlatform();
  const cv = activeWorkspace.curriculum;

  const [mode, setMode] = useState<'preview' | 'editor'>('preview');
  const [copiedText, setCopiedText] = useState(false);
  const [exportingDocx, setExportingDocx] = useState(false);
  const [selectedPillars, setSelectedPillars] = useState<string[]>([]);
  const [showScheduleMatrix, setShowScheduleMatrix] = useState(true);

  const scheduleReport = useMemo(
    () =>
      buildDetailedCurriculumFromSchedule(activeWorkspace, {
        selectedPillars: selectedPillars.length > 0 ? selectedPillars : undefined,
        baseIdentity: cv,
      }),
    [activeWorkspace, selectedPillars, cv],
  );

  const effectiveSelectedPillars =
    selectedPillars.length > 0 ? selectedPillars : scheduleReport.availablePillars;

  const togglePillarFilter = (pillar: string) => {
    setSelectedPillars((prev) => {
      const current = prev.length > 0 ? prev : scheduleReport.availablePillars;
      if (current.includes(pillar)) {
        const next = current.filter((p) => p !== pillar);
        return next.length > 0 ? next : [pillar];
      }
      return [...current, pillar];
    });
  };

  // Quick-add form states
  const [newExpOrg, setNewExpOrg] = useState('');
  const [newExpRole, setNewExpRole] = useState('');
  const [newExpPeriod, setNewExpPeriod] = useState('2026 – Atual');
  const [newExpHighlight, setNewExpHighlight] = useState('');

  const [newSoloRole, setNewSoloRole] = useState('');
  const [newSoloOrg, setNewSoloOrg] = useState('');
  const [newSoloArea, setNewSoloArea] = useState('');
  const [newSoloResp, setNewSoloResp] = useState('');

  const [newFutureRole, setNewFutureRole] = useState('');
  const [newFutureOrg, setNewFutureOrg] = useState('');
  const [newFutureArea, setNewFutureArea] = useState('');
  const [newFutureResp, setNewFutureResp] = useState('');

  const [newEduInst, setNewEduInst] = useState('');
  const [newEduDegree, setNewEduDegree] = useState('');
  const [newEduPeriod, setNewEduPeriod] = useState('2026 – 2027');

  const [newProjName, setNewProjName] = useState('');
  const [newProjCat, setNewProjCat] = useState('Engenharia');
  const [newProjSummary, setNewProjSummary] = useState('');
  const [newProjTech, setNewProjTech] = useState('');

  const [newSkillCat, setNewSkillCat] = useState('');
  const [newSkillItems, setNewSkillItems] = useState('');

  const [newAchTitle, setNewAchTitle] = useState('');
  const [newAchIssuer, setNewAchIssuer] = useState('');
  const [newAchYear, setNewAchYear] = useState('2026');

  // Inline edit states for Experiences & Projects
  const [editingExpId, setEditingExpId] = useState<string | null>(null);
  const [editExpDraft, setEditExpDraft] = useState({ role: '', organization: '', period: '', location: '', highlightsText: '' });

  const [editingProjId, setEditingProjId] = useState<string | null>(null);
  const [editProjDraft, setEditProjDraft] = useState({ name: '', category: '', period: '', summary: '', techText: '' });

  const patchCv = (updater: (prev: CurriculumData) => CurriculumData, undoLabel?: string) => {
    updateWorkspace(
      (ws) => ({
        ...ws,
        curriculum: updater(ws.curriculum),
      }),
      undoLabel,
    );
  };

  // Rebuild detailed curriculum directly from the user's Cronograma
  const handleRebuildFromSchedule = () => {
    const built = buildDetailedCurriculumFromSchedule(activeWorkspace, {
      selectedPillars: selectedPillars.length > 0 ? selectedPillars : undefined,
      baseIdentity: cv,
    });
    patchCv(
      () => built.curriculum,
      `Currículo detalhado atualizado com ${built.totalTasks} entregas do Cronograma.`,
    );
  };

  const handleCopyPlainText = async () => {
    const text = formatCurriculumPlainText(
      cv,
      showScheduleMatrix ? scheduleReport.pillarMetrics : undefined,
    );
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleExportMarkdown = () => {
    const md = formatCurriculumMarkdown(
      cv,
      showScheduleMatrix ? scheduleReport.pillarMetrics : undefined,
    );
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'curriculo-detalhado-cronograma.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPdf = () => {
    downloadDetailedCurriculumPdf(
      cv,
      showScheduleMatrix ? scheduleReport.pillarMetrics : [],
    );
  };

  const handleDownloadDocx = async () => {
    if (exportingDocx) return;
    setExportingDocx(true);
    try {
      await downloadDetailedCurriculumDocx(
        cv,
        showScheduleMatrix ? scheduleReport.pillarMetrics : [],
      );
    } finally {
      setExportingDocx(false);
    }
  };

  const soloLeadershipRoles = cv.soloLeadershipRoles || [];
  const futureTeamRoles = cv.futureTeamRoles || [];

  return (
    <div data-testid="curriculum-module" className="max-w-6xl mx-auto space-y-6 pb-10">
      {/* Top Controls (hidden when printing A4 PDF) */}
      <div className="print:hidden flex flex-col gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Currículo Detalhado · {cv.fullName}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Montado com as entregas, projetos, liderança solo, cargos futuros e métricas reais do Cronograma.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 self-start lg:self-auto shrink-0">
            <button
              type="button"
              data-testid="cv-tab-preview"
              onClick={() => setMode('preview')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'preview'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              Visualização A4
            </button>
            <button
              type="button"
              data-testid="cv-tab-editor"
              onClick={() => setMode('editor')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'editor'
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              Editar Dados
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyPlainText}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedText ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedText ? 'Copiado' : 'Copiar Texto'}
          </button>

          <button
            type="button"
            onClick={handleExportMarkdown}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar .MD
          </button>

          <button
            type="button"
            data-testid="cv-download-docx"
            disabled={exportingDocx}
            onClick={handleDownloadDocx}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-200 text-xs font-semibold hover:bg-indigo-100/80 dark:hover:bg-indigo-900/60 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            {exportingDocx ? 'Gerando .DOCX...' : 'Exportar Documento (.DOCX)'}
          </button>

          <button
            type="button"
            data-testid="cv-download-pdf"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            Baixar PDF A4
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimir
          </button>
        </div>
      </div>

      {/* Cronograma -> Currículo Source Control Panel */}
      <section
        aria-label="Fonte de dados do Cronograma"
        className="print:hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
      >
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
              <CalendarRange className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>Base do Cronograma Integrada</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {scheduleReport.totalTasks} entregas EAP · {scheduleReport.completedTasks} concluídas ·{' '}
              {scheduleReport.completedSubtasks}/{scheduleReport.totalSubtasks} subtarefas · ~
              {scheduleReport.totalHours.toLocaleString('pt-BR')}h · {scheduleReport.dateSpanLabel}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer whitespace-nowrap mr-1">
              <input
                type="checkbox"
                checked={showScheduleMatrix}
                onChange={(e) => setShowScheduleMatrix(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Matriz EAP
            </label>

            <button
              type="button"
              onClick={() => setActiveModule('cronograma')}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Abrir Cronograma
            </button>

            <button
              type="button"
              data-testid="cv-rebuild-from-schedule"
              onClick={handleRebuildFromSchedule}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Montar / Atualizar do Cronograma
            </button>
          </div>
        </div>

        {/* Pillar Scope Selector */}
        {scheduleReport.availablePillars.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <span className="text-xs text-slate-500 dark:text-slate-400 mr-1">Pilares incluídos:</span>
            <button
              type="button"
              onClick={() => setSelectedPillars([])}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedPillars.length === 0
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              Todos ({scheduleReport.availablePillars.length})
            </button>
            {scheduleReport.availablePillars.map((pillar) => {
              const active = effectiveSelectedPillars.includes(pillar);
              return (
                <button
                  key={pillar}
                  type="button"
                  data-testid={`cv-pillar-filter-${pillar}`}
                  onClick={() => togglePillarFilter(pillar)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-transparent hover:text-slate-800'
                  }`}
                >
                  {pillar}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* MODE 1: A4 EXECUTIVE RESUME SHEET */}
      {mode === 'preview' && (
        <article
          data-testid="cv-a4-sheet"
          className="max-w-[940px] mx-auto rounded-xl print:rounded-none border border-slate-200 dark:border-slate-800 print:border-0 bg-white dark:bg-slate-900 print:bg-white text-slate-900 dark:text-slate-100 print:text-slate-900 shadow-xs print:shadow-none overflow-hidden"
        >
          {/* Header Banner */}
          <header className="px-8 py-7 border-b border-slate-200 dark:border-slate-800 print:border-slate-300 bg-slate-50/70 dark:bg-slate-950/50 print:bg-white">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 print:bg-slate-900 print:text-white flex items-center justify-center font-display font-extrabold text-xl tracking-tight shrink-0">
                  MN
                </div>
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white print:text-slate-900">
                    {cv.fullName}
                  </h2>
                  <p className="text-sm font-medium text-indigo-700 dark:text-indigo-400 print:text-slate-700 mt-1">
                    {cv.headline}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModule('portfolio')}
                className="print:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-white dark:hover:bg-slate-800 shrink-0 self-start"
              >
                <Globe className="w-3.5 h-3.5 text-indigo-600" />
                Ver Portfólio 3D
              </button>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600 dark:text-slate-300 print:text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                {cv.location}
              </span>
              <a href={`mailto:${cv.email}`} className="inline-flex items-center gap-1.5 hover:text-indigo-600">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                {cv.email}
              </a>
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                {cv.phone}
              </span>
              {cv.linkedinUrl && (
                <a
                  href={cv.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-indigo-600"
                >
                  <Linkedin className="w-3.5 h-3.5 text-slate-400" />
                  LinkedIn
                </a>
              )}
              {cv.githubUrl && (
                <a
                  href={cv.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-indigo-600"
                >
                  <Github className="w-3.5 h-3.5 text-slate-400" />
                  GitHub
                </a>
              )}
            </div>
          </header>

          {/* Body Content */}
          <div className="p-8 space-y-7">
            {/* Summary */}
            <section className="space-y-2">
              <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-1.5">
                Resumo Profissional
              </h3>
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 print:text-slate-800">
                {cv.summary}
              </p>
            </section>

            {/* Experience */}
            <section className="space-y-4">
              <h3 className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-1.5">
                <Briefcase className="w-3.5 h-3.5" />
                Experiência, Liderança & Atuação
              </h3>
              <div className="space-y-4">
                {cv.experiences.map((exp) => (
                  <div key={exp.id} className="space-y-1.5">
                    <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                      <div>
                        <span className="font-display font-bold text-sm text-slate-900 dark:text-white print:text-slate-900">
                          {exp.role}
                        </span>
                        <span className="text-slate-400 mx-1.5">·</span>
                        <span className="font-semibold text-sm text-indigo-700 dark:text-indigo-400 print:text-slate-800">
                          {exp.organization}
                        </span>
                      </div>
                      <span className="font-mono text-xs text-slate-500 whitespace-nowrap">
                        {exp.period} · {exp.location}
                      </span>
                    </div>
                    <ul className="list-disc pl-5 space-y-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300 print:text-slate-800">
                      {exp.highlights.map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            {/* Solo Organization Leadership (1 Person) */}
            {soloLeadershipRoles.length > 0 && (
              <section data-testid="cv-solo-leadership" className="space-y-3.5">
                <h3 className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-1.5">
                  <UserCheck className="w-3.5 h-3.5" />
                  Cargos de Liderança · Organização Individual (1 Pessoa)
                </h3>
                <div className="space-y-3.5">
                  {soloLeadershipRoles.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 print:border-slate-300 p-4 space-y-1.5"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                        <div>
                          <span className="font-display font-bold text-sm text-slate-900 dark:text-white print:text-slate-900">
                            {item.role}
                          </span>
                          <span className="text-slate-400 mx-1.5">·</span>
                          <span className="font-semibold text-sm text-indigo-700 dark:text-indigo-400 print:text-slate-800">
                            {item.organization}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] text-slate-500 whitespace-nowrap">
                          {item.teamSizeLabel}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {item.area} · {item.horizon}
                      </div>
                      <ul className="list-disc pl-5 space-y-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300 print:text-slate-800 pt-0.5">
                        {item.responsibilities.map((resp, idx) => (
                          <li key={idx}>{resp}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Future Roles for Multi-Person Organizations (2+ People) */}
            {futureTeamRoles.length > 0 && (
              <section data-testid="cv-future-team-roles" className="space-y-3.5">
                <h3 className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-1.5">
                  <Users className="w-3.5 h-3.5" />
                  Cargos Futuros · Organização com Equipe (2+ Pessoas)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {futureTeamRoles.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 print:border-slate-300 p-4 space-y-1.5"
                    >
                      <div className="font-display font-bold text-sm text-slate-900 dark:text-white print:text-slate-900">
                        {item.role}
                      </div>
                      <div className="text-xs font-semibold text-indigo-700 dark:text-indigo-400 print:text-slate-800">
                        {item.organization}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {item.teamSizeLabel} · {item.horizon}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Escopo: {item.area}
                      </div>
                      <ul className="list-disc pl-4 space-y-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300 print:text-slate-800 pt-1">
                        {item.responsibilities.map((resp, idx) => (
                          <li key={idx}>{resp}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Featured Technical & Management Projects */}
            <section className="space-y-3.5">
              <h3 className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-1.5">
                <Wrench className="w-3.5 h-3.5" />
                Projetos de Engenharia, 3D & Software
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {cv.projects.map((prj) => (
                  <div
                    key={prj.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 print:border-slate-300 p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-display font-bold text-sm text-slate-900 dark:text-white print:text-slate-900">
                          {prj.name}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">
                          {prj.category} · {prj.period}
                        </div>
                      </div>
                      {prj.folderUrl && (
                        <div className="print:hidden shrink-0">
                          <FolderLinkButton url={prj.folderUrl} compact />
                        </div>
                      )}
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 print:text-slate-700">
                      {prj.summary}
                    </p>
                    {prj.technologies.length > 0 && (
                      <div className="pt-1 text-[11px] font-mono text-slate-500 dark:text-slate-400 print:text-slate-700">
                        {prj.technologies.join(' · ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* Education + Languages Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <section className="md:col-span-2 space-y-3">
                <h3 className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-1.5">
                  <GraduationCap className="w-3.5 h-3.5" />
                  Formação Acadêmica & Especializações
                </h3>
                <div className="space-y-3">
                  {cv.education.map((ed) => (
                    <div key={ed.id} className="space-y-0.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-display font-bold text-sm">{ed.degree}</span>
                        <span className="font-mono text-xs text-slate-500 whitespace-nowrap">{ed.period}</span>
                      </div>
                      <div className="text-xs font-medium text-indigo-700 dark:text-indigo-400 print:text-slate-700">
                        {ed.institution} · {ed.status}
                      </div>
                      {ed.details && <p className="text-xs text-slate-600 dark:text-slate-400">{ed.details}</p>}
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-3">
                <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-1.5">
                  Idiomas
                </h3>
                <div className="space-y-2 text-xs">
                  {cv.languages.map((l) => (
                    <div key={l.id} className="flex items-center justify-between">
                      <span className="font-semibold">{l.language}</span>
                      <span className="text-slate-500 font-mono">{l.level}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* Technical Skills Matrix */}
            <section className="space-y-3">
              <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-1.5">
                Competências Técnicas & Ferramentas
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {cv.skillGroups.map((sg) => (
                  <div key={sg.id} className="space-y-1">
                    <div className="font-semibold text-slate-900 dark:text-white print:text-slate-900">
                      {sg.category}
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 print:text-slate-700 leading-relaxed">
                      {sg.items.join(' · ')}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Achievements */}
            {cv.achievements.length > 0 && (
              <section className="space-y-3">
                <h3 className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-1.5">
                  <Award className="w-3.5 h-3.5" />
                  Marcos, Certificações & Reconhecimentos
                </h3>
                <div className="space-y-2.5 text-xs">
                  {cv.achievements.map((ach) => (
                    <div key={ach.id} className="flex items-start justify-between gap-4">
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-white print:text-slate-900">
                          {ach.title}
                        </span>
                        <span className="text-slate-500"> — {ach.issuer}</span>
                        {ach.description && (
                          <p className="text-slate-600 dark:text-slate-400 mt-0.5">{ach.description}</p>
                        )}
                      </div>
                      <span className="font-mono tabular-nums text-slate-500 shrink-0">{ach.year}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Quantitative Cronograma EAP Matrix */}
            {showScheduleMatrix && scheduleReport.pillarMetrics.length > 0 && (
              <section data-testid="cv-schedule-matrix" className="space-y-3">
                <h3 className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-1.5">
                  <CalendarRange className="w-3.5 h-3.5" />
                  Matriz Quantitativa do Cronograma (EAP)
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-left text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                        <th className="py-2 pr-3 font-medium">Pilar</th>
                        <th className="py-2 px-2 font-medium text-right">Entregas</th>
                        <th className="py-2 px-2 font-medium text-right">Subtarefas</th>
                        <th className="py-2 px-2 font-medium text-right">Avanço</th>
                        <th className="py-2 px-2 font-medium text-right">Carga Est.</th>
                        <th className="py-2 pl-2 font-medium text-right">Período</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                      {scheduleReport.pillarMetrics.map((m) => (
                        <tr key={m.pillar} className="text-slate-700 dark:text-slate-200 print:text-slate-800">
                          <td className="py-2 pr-3 font-semibold text-slate-900 dark:text-white print:text-slate-900">
                            {m.pillar}
                            {m.subtopics.length > 0 && (
                              <span className="block font-normal text-[11px] text-slate-500 dark:text-slate-400">
                                {m.subtopics.slice(0, 4).join(' · ')}
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums">
                            {m.completedTasks}/{m.taskCount}
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums">
                            {m.completedSubtasks}/{m.subtaskCount}
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums font-medium">
                            {m.avgProgressPct}%
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums">
                            {m.totalEstimatedHours}h
                          </td>
                          <td className="py-2 pl-2 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap">
                            {formatPeriodRange(m.startDate, m.endDate)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </div>
        </article>
      )}

      {/* MODE 2: FULL STRUCTURED EDITOR */}
      {mode === 'editor' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
          {/* Personal Header Info */}
          <section className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h2 className="font-display font-bold text-base">Cabeçalho & Contatos</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block font-medium mb-1">Nome Completo</label>
                <input
                  type="text"
                  value={cv.fullName}
                  onChange={(e) => patchCv((p) => ({ ...p, fullName: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-medium mb-1">Título / Headline Profissional</label>
                <input
                  type="text"
                  value={cv.headline}
                  onChange={(e) => patchCv((p) => ({ ...p, headline: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">E-mail</label>
                <input
                  type="email"
                  value={cv.email}
                  onChange={(e) => patchCv((p) => ({ ...p, email: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Telefone / WhatsApp</label>
                <input
                  type="text"
                  value={cv.phone}
                  onChange={(e) => patchCv((p) => ({ ...p, phone: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Localização</label>
                <input
                  type="text"
                  value={cv.location}
                  onChange={(e) => patchCv((p) => ({ ...p, location: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">LinkedIn URL</label>
                <input
                  type="url"
                  value={cv.linkedinUrl}
                  onChange={(e) => patchCv((p) => ({ ...p, linkedinUrl: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-medium mb-1">GitHub URL</label>
                <input
                  type="url"
                  value={cv.githubUrl}
                  onChange={(e) => patchCv((p) => ({ ...p, githubUrl: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-medium mb-1">Resumo Profissional</label>
                <textarea
                  rows={4}
                  value={cv.summary}
                  onChange={(e) => patchCv((p) => ({ ...p, summary: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>
          </section>

          {/* Experiences CRUD */}
          <section className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h2 className="font-display font-bold text-base">Experiências & Liderança</h2>
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {cv.experiences.map((exp) => (
                <div key={exp.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2">
                  {editingExpId === exp.id ? (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={editExpDraft.role}
                          onChange={(e) => setEditExpDraft((d) => ({ ...d, role: e.target.value }))}
                          placeholder="Cargo / Função"
                          className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                        <input
                          type="text"
                          value={editExpDraft.organization}
                          onChange={(e) => setEditExpDraft((d) => ({ ...d, organization: e.target.value }))}
                          placeholder="Nome da Equipe / Organização"
                          className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={editExpDraft.period}
                          onChange={(e) => setEditExpDraft((d) => ({ ...d, period: e.target.value }))}
                          placeholder="Período"
                          className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                        />
                        <input
                          type="text"
                          value={editExpDraft.location}
                          onChange={(e) => setEditExpDraft((d) => ({ ...d, location: e.target.value }))}
                          placeholder="Local / Modalidade"
                          className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={editExpDraft.highlightsText}
                        onChange={(e) => setEditExpDraft((d) => ({ ...d, highlightsText: e.target.value }))}
                        placeholder="Um destaque por linha..."
                        className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                      <div className="flex justify-end gap-1.5">
                        <button type="button" onClick={() => setEditingExpId(null)} className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700">
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            patchCv((p) => ({
                              ...p,
                              experiences: p.experiences.map((x) =>
                                x.id === exp.id
                                  ? {
                                      ...x,
                                      role: editExpDraft.role.trim() || x.role,
                                      organization: editExpDraft.organization.trim() || x.organization,
                                      period: editExpDraft.period.trim() || x.period,
                                      location: editExpDraft.location.trim() || x.location,
                                      highlights: editExpDraft.highlightsText
                                        .split('\n')
                                        .map((l) => l.trim())
                                        .filter(Boolean),
                                    }
                                  : x,
                              ),
                            }), 'Experiência atualizada.');
                            setEditingExpId(null);
                          }}
                          className="px-2.5 py-1 rounded bg-indigo-600 text-white font-medium"
                        >
                          Salvar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold">{exp.role} — {exp.organization}</div>
                        <div className="text-slate-500 font-mono">{exp.period}</div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingExpId(exp.id);
                            setEditExpDraft({
                              role: exp.role,
                              organization: exp.organization,
                              period: exp.period,
                              location: exp.location,
                              highlightsText: exp.highlights.join('\n'),
                            });
                          }}
                          className="text-slate-400 hover:text-indigo-600"
                          aria-label={`Editar ${exp.organization}`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => patchCv((p) => ({ ...p, experiences: p.experiences.filter((x) => x.id !== exp.id) }), 'Experiência removida.')}
                          className="text-slate-400 hover:text-red-600"
                          aria-label={`Remover ${exp.role}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newExpOrg.trim() || !newExpRole.trim()) return;
                const item: CurriculumExperience = {
                  id: `exp-${Date.now()}`,
                  organization: newExpOrg.trim(),
                  role: newExpRole.trim(),
                  area: 'Geral',
                  period: newExpPeriod.trim() || '2026 – Atual',
                  location: 'Brasil',
                  highlights: newExpHighlight.trim() ? [newExpHighlight.trim()] : ['Atuação técnica e gestão de entregas.'],
                };
                patchCv((p) => ({ ...p, experiences: [item, ...p.experiences] }));
                setNewExpOrg('');
                setNewExpRole('');
                setNewExpHighlight('');
              }}
              className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800"
            >
              <div className="grid grid-cols-2 gap-2">
                <input type="text" value={newExpRole} onChange={(e) => setNewExpRole(e.target.value)} placeholder="Cargo / Função..." className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                <input type="text" value={newExpOrg} onChange={(e) => setNewExpOrg(e.target.value)} placeholder="Organização..." className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input type="text" value={newExpPeriod} onChange={(e) => setNewExpPeriod(e.target.value)} placeholder="Período" className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
                <input type="text" value={newExpHighlight} onChange={(e) => setNewExpHighlight(e.target.value)} placeholder="Principal conquista..." className="col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <button type="submit" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium">
                <Plus className="w-3.5 h-3.5" /> Adicionar Experiência
              </button>
            </form>
          </section>

          {/* Projects CRUD */}
          <section className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h2 className="font-display font-bold text-base">Projetos de Destaque</h2>
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {cv.projects.map((prj) => (
                <div key={prj.id} className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2">
                  {editingProjId === prj.id ? (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={editProjDraft.name}
                          onChange={(e) => setEditProjDraft((d) => ({ ...d, name: e.target.value }))}
                          placeholder="Nome do projeto"
                          className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                        <input
                          type="text"
                          value={editProjDraft.category}
                          onChange={(e) => setEditProjDraft((d) => ({ ...d, category: e.target.value }))}
                          placeholder="Categoria"
                          className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                      <input
                        type="text"
                        value={editProjDraft.summary}
                        onChange={(e) => setEditProjDraft((d) => ({ ...d, summary: e.target.value }))}
                        placeholder="Resumo técnico"
                        className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                      <input
                        type="text"
                        value={editProjDraft.techText}
                        onChange={(e) => setEditProjDraft((d) => ({ ...d, techText: e.target.value }))}
                        placeholder="Tecnologias (vírgula)"
                        className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                      <div className="flex justify-end gap-1.5">
                        <button type="button" onClick={() => setEditingProjId(null)} className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700">
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            patchCv((p) => ({
                              ...p,
                              projects: p.projects.map((x) =>
                                x.id === prj.id
                                  ? {
                                      ...x,
                                      name: editProjDraft.name.trim() || x.name,
                                      category: editProjDraft.category.trim() || x.category,
                                      summary: editProjDraft.summary.trim() || x.summary,
                                      technologies: editProjDraft.techText.split(',').map((s) => s.trim()).filter(Boolean),
                                    }
                                  : x,
                              ),
                            }), 'Projeto atualizado.');
                            setEditingProjId(null);
                          }}
                          className="px-2.5 py-1 rounded bg-indigo-600 text-white font-medium"
                        >
                          Salvar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold truncate">{prj.name}</div>
                        <div className="text-slate-500">{prj.category} · {prj.technologies.join(', ')}</div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProjId(prj.id);
                            setEditProjDraft({
                              name: prj.name,
                              category: prj.category,
                              period: prj.period,
                              summary: prj.summary,
                              techText: prj.technologies.join(', '),
                            });
                          }}
                          className="text-slate-400 hover:text-indigo-600"
                          aria-label={`Editar projeto ${prj.name}`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => patchCv((p) => ({ ...p, projects: p.projects.filter((x) => x.id !== prj.id) }), 'Projeto removido.')}
                          className="text-slate-400 hover:text-red-600"
                          aria-label={`Remover ${prj.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newProjName.trim()) return;
                const item: CurriculumProject = {
                  id: `prj-${Date.now()}`,
                  name: newProjName.trim(),
                  category: newProjCat,
                  period: '2026 – 2027',
                  summary: newProjSummary.trim() || 'Projeto técnico integrado.',
                  technologies: newProjTech.split(',').map((s) => s.trim()).filter(Boolean),
                };
                patchCv((p) => ({ ...p, projects: [item, ...p.projects] }));
                setNewProjName('');
                setNewProjSummary('');
                setNewProjTech('');
              }}
              className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800"
            >
              <div className="grid grid-cols-2 gap-2">
                <input type="text" value={newProjName} onChange={(e) => setNewProjName(e.target.value)} placeholder="Nome do projeto..." className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                <input type="text" value={newProjCat} onChange={(e) => setNewProjCat(e.target.value)} placeholder="Categoria" className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <input type="text" value={newProjSummary} onChange={(e) => setNewProjSummary(e.target.value)} placeholder="Resumo técnico..." className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <input type="text" value={newProjTech} onChange={(e) => setNewProjTech(e.target.value)} placeholder="Tecnologias (separadas por vírgula)" className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <button type="submit" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium">
                <Plus className="w-3.5 h-3.5" /> Adicionar Projeto
              </button>
            </form>
          </section>

          {/* Education, Skills & Achievements CRUD */}
          <section className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h2 className="font-display font-bold text-base">Formação, Competências & Marcos</h2>

            {/* Add Education */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newEduInst.trim() || !newEduDegree.trim()) return;
                const ed: CurriculumEducation = {
                  id: `edu-${Date.now()}`,
                  institution: newEduInst.trim(),
                  degree: newEduDegree.trim(),
                  period: newEduPeriod.trim(),
                  status: 'Concluído / Em curso',
                  details: '',
                };
                patchCv((p) => ({ ...p, education: [...p.education, ed] }));
                setNewEduInst('');
                setNewEduDegree('');
              }}
              className="grid grid-cols-3 gap-2"
            >
              <input type="text" value={newEduDegree} onChange={(e) => setNewEduDegree(e.target.value)} placeholder="Curso / Graduação..." className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <input type="text" value={newEduInst} onChange={(e) => setNewEduInst(e.target.value)} placeholder="Instituição..." className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <button type="submit" className="px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white font-medium">+ Formação</button>
            </form>

            {/* Add Skill Group */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newSkillCat.trim() || !newSkillItems.trim()) return;
                const sg: CurriculumSkillGroup = {
                  id: `sk-${Date.now()}`,
                  category: newSkillCat.trim(),
                  items: newSkillItems.split(',').map((s) => s.trim()).filter(Boolean),
                };
                patchCv((p) => ({ ...p, skillGroups: [...p.skillGroups, sg] }));
                setNewSkillCat('');
                setNewSkillItems('');
              }}
              className="grid grid-cols-3 gap-2"
            >
              <input type="text" value={newSkillCat} onChange={(e) => setNewSkillCat(e.target.value)} placeholder="Grupo de competência..." className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <input type="text" value={newSkillItems} onChange={(e) => setNewSkillItems(e.target.value)} placeholder="Itens separados por vírgula" className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <button type="submit" className="px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium">+ Competência</button>
            </form>

            {/* Add Achievement */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newAchTitle.trim()) return;
                const ach: CurriculumAchievement = {
                  id: `ach-${Date.now()}`,
                  title: newAchTitle.trim(),
                  issuer: newAchIssuer.trim() || 'MN Organiza',
                  year: newAchYear.trim() || '2026',
                  description: '',
                };
                patchCv((p) => ({ ...p, achievements: [ach, ...p.achievements] }));
                setNewAchTitle('');
                setNewAchIssuer('');
              }}
              className="grid grid-cols-3 gap-2"
            >
              <input type="text" value={newAchTitle} onChange={(e) => setNewAchTitle(e.target.value)} placeholder="Certificação / Prêmio..." className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <input type="text" value={newAchIssuer} onChange={(e) => setNewAchIssuer(e.target.value)} placeholder="Emissor / Ano" className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              <button type="submit" className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-medium">+ Marco</button>
            </form>
          </section>

          {/* Solo Leadership (1 Person) CRUD */}
          <section className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h2 className="font-display font-bold text-base">
              Liderança em Organização Individual (1 Pessoa)
            </h2>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {soloLeadershipRoles.map((r) => (
                <div
                  key={r.id}
                  className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-semibold">{r.role}</div>
                    <div className="text-slate-500">{r.organization} · {r.area}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      patchCv(
                        (p) => ({
                          ...p,
                          soloLeadershipRoles: (p.soloLeadershipRoles || []).filter((x) => x.id !== r.id),
                        }),
                        'Cargo de liderança individual removido.',
                      )
                    }
                    className="text-slate-400 hover:text-red-600 shrink-0"
                    aria-label={`Remover ${r.role}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newSoloRole.trim() || !newSoloOrg.trim()) return;
                const item: CurriculumOrgRole = {
                  id: `solo-${Date.now()}`,
                  role: sanitizeCurriculumRole(newSoloRole.trim()),
                  organization: newSoloOrg.trim(),
                  scope: 'solo',
                  teamSizeLabel: 'Organização de 1 pessoa (Solo)',
                  area: newSoloArea.trim() || 'Gestão & Execução Autônoma',
                  horizon: 'Atuação Atual · Liderança Individual',
                  responsibilities: newSoloResp.trim()
                    ? [newSoloResp.trim()]
                    : ['Liderança integral de estratégia, operação e entregas em organização de 1 pessoa.'],
                };
                patchCv(
                  (p) => ({
                    ...p,
                    soloLeadershipRoles: [item, ...(p.soloLeadershipRoles || [])],
                  }),
                  'Cargo de liderança individual adicionado.',
                );
                setNewSoloRole('');
                setNewSoloOrg('');
                setNewSoloArea('');
                setNewSoloResp('');
              }}
              className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800"
            >
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={newSoloRole}
                  onChange={(e) => setNewSoloRole(e.target.value)}
                  placeholder="Cargo de liderança solo..."
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <input
                  type="text"
                  value={newSoloOrg}
                  onChange={(e) => setNewSoloOrg(e.target.value)}
                  placeholder="Organização (1 pessoa)..."
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <input
                type="text"
                value={newSoloArea}
                onChange={(e) => setNewSoloArea(e.target.value)}
                placeholder="Área de atuação..."
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="text"
                value={newSoloResp}
                onChange={(e) => setNewSoloResp(e.target.value)}
                placeholder="Principal responsabilidade..."
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium"
              >
                <Plus className="w-3.5 h-3.5" /> Adicionar Cargo Solo
              </button>
            </form>
          </section>

          {/* Future Multi-Person Team Roles (2+ People) CRUD */}
          <section className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h2 className="font-display font-bold text-base">
              Cargos Futuros · Organização com Equipe (2+ Pessoas)
            </h2>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {futureTeamRoles.map((r) => (
                <div
                  key={r.id}
                  className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-semibold">{r.role}</div>
                    <div className="text-slate-500">{r.organization} · {r.area}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      patchCv(
                        (p) => ({
                          ...p,
                          futureTeamRoles: (p.futureTeamRoles || []).filter((x) => x.id !== r.id),
                        }),
                        'Cargo futuro em equipe removido.',
                      )
                    }
                    className="text-slate-400 hover:text-red-600 shrink-0"
                    aria-label={`Remover ${r.role}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newFutureRole.trim() || !newFutureOrg.trim()) return;
                const item: CurriculumOrgRole = {
                  id: `future-${Date.now()}`,
                  role: sanitizeCurriculumRole(newFutureRole.trim()),
                  organization: newFutureOrg.trim(),
                  scope: 'team_future',
                  teamSizeLabel: 'Organização com 2+ pessoas (Equipe)',
                  area: newFutureArea.trim() || 'Coordenação & Escala em Equipe',
                  horizon: 'Cargo Futuro · Expansão de Equipe',
                  responsibilities: newFutureResp.trim()
                    ? [newFutureResp.trim()]
                    : ['Coordenação de integrantes, delegação de entregas e alinhamento de metas em equipe.'],
                };
                patchCv(
                  (p) => ({
                    ...p,
                    futureTeamRoles: [item, ...(p.futureTeamRoles || [])],
                  }),
                  'Cargo futuro em equipe adicionado.',
                );
                setNewFutureRole('');
                setNewFutureOrg('');
                setNewFutureArea('');
                setNewFutureResp('');
              }}
              className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800"
            >
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={newFutureRole}
                  onChange={(e) => setNewFutureRole(e.target.value)}
                  placeholder="Cargo futuro em equipe..."
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <input
                  type="text"
                  value={newFutureOrg}
                  onChange={(e) => setNewFutureOrg(e.target.value)}
                  placeholder="Organização (2+ pessoas)..."
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <input
                type="text"
                value={newFutureArea}
                onChange={(e) => setNewFutureArea(e.target.value)}
                placeholder="Escopo / área..."
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="text"
                value={newFutureResp}
                onChange={(e) => setNewFutureResp(e.target.value)}
                placeholder="Responsabilidade em equipe..."
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-medium"
              >
                <Plus className="w-3.5 h-3.5" /> Adicionar Cargo Futuro
              </button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
};
