import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Lightbulb,
  Loader2,
  Pause,
  PenTool,
  Play,
  RotateCcw,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { ENEM_2027_ESSAY_THEMES } from '../data/enemMedicina2027';
import type { EssayCorrectionResult, EssaySubmission } from '../types/platform';
import { analyzeEnemEssayLocal, downloadEssayCorrectionPdf } from '../utils/studyExport';

interface EnemEssayStudioProps {
  submissions: EssaySubmission[];
  onSaveSubmission: (submission: EssaySubmission) => void;
  onDeleteSubmission: (id: string) => void;
}

const SAMPLE_ESSAY_TEXT = `A Constituição Federal de 1988, em seu artigo 196, consagra a saúde como direito de todos e dever do Estado. Entretanto, na contemporaneidade brasileira, a disseminação acelerada de desinformação científica nas plataformas digitais compromete diretamente a efetivação dessa garantia, provocando quedas nas coberturas vacinais e atrasos no diagnóstico precoce de doenças. Sob essa ótica, torna-se urgente analisar como a arquitetura algorítmica das redes e a fragilidade do letramento midiático alimentam esse cenário alarmante.

Em primeiro plano, evidencia-se que o modelo de negócios das plataformas digitais prioriza o engajamento extremo em detrimento da veracidade científica. Conforme analisa o filósofo Byung-Chul Han, a hiperconexão informacional fragiliza a verificação crítica dos fatos e favorece narrativas sensacionalistas. Desse modo, conteúdos falsos sobre tratamentos milagrosos ou supostos riscos de imunizantes alcançam milhões de cidadãos sem checagem efetiva, enfraquecendo a confiança da população no Sistema Único de Saúde e ampliando surtos de enfermidades antes controladas.

Ademais, a ausência de educação midiática estruturada na escola básica potencializa a vulnerabilidade social frente às notícias fraudulentas. De acordo com o sociólogo Émile Durkheim, cabe às instituições sociais orientar os indivíduos para a coesão coletiva; contudo, quando o ensino deixa de desenvolver competências de leitura crítica de fontes científicas, parcelas expressivas da sociedade passam a replicar informações enganosas em grupos familiares e comunitários. Por conseguinte, perpetua-se um ciclo de desinformação que onera o sistema público de saúde e agrava desigualdades regionais.

Portanto, medidas integradas são indispensáveis para enfrentar o problema. Cabe ao Ministério da Saúde, em parceria com o Ministério da Educação — órgãos responsáveis pela formulação das políticas nacionais de saúde pública e de currículo escolar —, implementar campanhas permanentes de checagem científica e oficinas de letramento midiático nas escolas públicas e unidades básicas de saúde, por meio de verbas federais destinadas à comunicação pública e à capacitação docente, a fim de fortalecer o pensamento crítico da população, restaurar altas coberturas vacinais e efetivar o direito constitucional à saúde.`;

function formatStopwatch(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const EnemEssayStudio: React.FC<EnemEssayStudioProps> = ({
  submissions,
  onSaveSubmission,
  onDeleteSubmission,
}) => {
  const [selectedThemeOption, setSelectedThemeOption] = useState<string>(ENEM_2027_ESSAY_THEMES[0].title);
  const [customTheme, setCustomTheme] = useState('');
  const [essayTitle, setEssayTitle] = useState('');
  const [essayText, setEssayText] = useState('');
  const [showRepertoires, setShowRepertoires] = useState(false);

  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSec, setTimerSec] = useState(0);

  const [isGradingAi, setIsGradingAi] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [activeCorrection, setActiveCorrection] = useState<EssayCorrectionResult | null>(
    submissions[0]?.correction || null,
  );
  const [activeThemeForResult, setActiveThemeForResult] = useState<string>(
    submissions[0]?.theme || ENEM_2027_ESSAY_THEMES[0].title,
  );
  const [activeTextForResult, setActiveTextForResult] = useState<string>(submissions[0]?.text || '');

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => setTimerSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const effectiveTheme =
    selectedThemeOption === '__custom__' ? customTheme.trim() || 'Tema personalizado ENEM' : selectedThemeOption;

  const selectedThemeMeta = useMemo(
    () => ENEM_2027_ESSAY_THEMES.find((t) => t.title === selectedThemeOption) || null,
    [selectedThemeOption],
  );

  const stats = useMemo(() => {
    const trimmed = essayText.trim();
    const words = trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
    const paragraphs = trimmed ? trimmed.split(/\n+/).filter((p) => p.trim().length > 0).length : 0;
    const estimatedLines = trimmed ? Math.max(1, Math.round(trimmed.length / 68)) : 0;
    return { words, paragraphs, estimatedLines };
  }, [essayText]);

  const saveAndDisplayCorrection = (result: EssayCorrectionResult) => {
    const submission: EssaySubmission = {
      id: `essay-${Date.now()}`,
      theme: effectiveTheme,
      title: essayTitle.trim() || undefined,
      text: essayText.trim(),
      date: new Date().toISOString().slice(0, 10),
      wordCount: stats.words,
      estimatedLines: stats.estimatedLines,
      correction: result,
    };
    onSaveSubmission(submission);
    setActiveCorrection(result);
    setActiveThemeForResult(submission.theme);
    setActiveTextForResult(submission.text);
  };

  const handleGradeWithAi = async () => {
    setApiError(null);
    if (essayText.trim().length < 120) {
      setApiError('Escreva pelo menos 120 caracteres (idealmente 4 parágrafos) antes de enviar para correção.');
      return;
    }
    setIsGradingAi(true);
    try {
      const resp = await fetch('/api/study/grade-essay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          theme: effectiveTheme,
          title: essayTitle.trim() || undefined,
          text: essayText.trim(),
        }),
      });
      const payload = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        const msg =
          typeof payload?.error === 'string'
            ? payload.error
            : `Não foi possível concluir a correção por IA (HTTP ${resp.status}).`;
        setApiError(`${msg} Você também pode usar a "Análise Estrutural Local" ao lado.`);
        return;
      }
      if (payload?.correction) {
        saveAndDisplayCorrection(payload.correction as EssayCorrectionResult);
      } else {
        setApiError('Resposta inesperada do servidor de correção.');
      }
    } catch {
      setApiError(
        'Erro de conexão com o servidor de correção por IA. Você pode usar a "Análise Estrutural Local" instantaneamente.',
      );
    } finally {
      setIsGradingAi(false);
    }
  };

  const handleGradeLocalRubric = () => {
    setApiError(null);
    if (essayText.trim().length < 80) {
      setApiError('Escreva pelo menos um parágrafo (~80 caracteres) para executar a análise estrutural INEP.');
      return;
    }
    const result = analyzeEnemEssayLocal(effectiveTheme, essayText);
    saveAndDisplayCorrection(result);
  };

  const handleLoadSubmission = (sub: EssaySubmission) => {
    const isCatalog = ENEM_2027_ESSAY_THEMES.some((t) => t.title === sub.theme);
    if (isCatalog) {
      setSelectedThemeOption(sub.theme);
    } else {
      setSelectedThemeOption('__custom__');
      setCustomTheme(sub.theme);
    }
    setEssayTitle(sub.title || '');
    setEssayText(sub.text);
    setActiveCorrection(sub.correction || null);
    setActiveThemeForResult(sub.theme);
    setActiveTextForResult(sub.text);
    setApiError(null);
  };

  return (
    <div className="space-y-5" data-testid="enem-essay-studio">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Writing Space */}
        <div className="xl:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <PenTool className="w-4 h-4 text-pink-600" />
                Estúdio de Redação ENEM (Matriz Oficial INEP)
              </h3>
              <p className="text-xs text-slate-500">
                Escreva sua redação dissertativo-argumentativa e receba nota 0–1000 com plano detalhado de melhoria.
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-mono text-xs font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                <Clock className="w-3.5 h-3.5 text-pink-500" />
                {formatStopwatch(timerSec)}
              </div>
              <button
                type="button"
                onClick={() => setTimerRunning((v) => !v)}
                aria-label={timerRunning ? 'Pausar cronômetro de redação' : 'Iniciar cronômetro de redação'}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setTimerSec(0);
                }}
                aria-label="Zerar cronômetro"
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Theme selector */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Proposta Temática ENEM
            </label>
            <select
              value={selectedThemeOption}
              onChange={(e) => setSelectedThemeOption(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
            >
              {ENEM_2027_ESSAY_THEMES.map((t) => (
                <option key={t.title} value={t.title}>
                  [{t.axis}] {t.title}
                </option>
              ))}
              <option value="__custom__">+ Digitar tema personalizado</option>
            </select>

            {selectedThemeOption === '__custom__' && (
              <input
                type="text"
                value={customTheme}
                onChange={(e) => setCustomTheme(e.target.value)}
                placeholder="Ex.: Desafios para a ampliação do saneamento básico no Brasil"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              />
            )}

            {selectedThemeMeta && (
              <div>
                <button
                  type="button"
                  onClick={() => setShowRepertoires((v) => !v)}
                  className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  {showRepertoires ? 'Ocultar repertórios sugeridos' : 'Ver repertórios legitimados para este tema'}
                </button>
                {showRepertoires && (
                  <div className="mt-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                    {selectedThemeMeta.repertoires.map((rep, idx) => (
                      <div key={idx} className="flex items-start gap-1.5">
                        <Sparkles className="w-3 h-3 text-pink-500 shrink-0 mt-0.5" />
                        <span>{rep}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <input
            type="text"
            value={essayTitle}
            onChange={(e) => setEssayTitle(e.target.value)}
            placeholder="Título da redação (opcional no ENEM)"
            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
          />

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <span>Escreva abaixo em 4 parágrafos (Introdução, D1, D2 e Conclusão com 5 elementos C5)</span>
              <button
                type="button"
                data-testid="btn-load-sample-essay"
                onClick={() => {
                  setSelectedThemeOption(ENEM_2027_ESSAY_THEMES[0].title);
                  setEssayTitle('Entre algoritmos e vacinas: o combate à desinformação científica');
                  setEssayText(SAMPLE_ESSAY_TEXT);
                }}
                className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline cursor-pointer"
              >
                Carregar redação-modelo (estudo)
              </button>
            </div>
            <textarea
              data-testid="essay-editor-textarea"
              value={essayText}
              onChange={(e) => setEssayText(e.target.value)}
              rows={15}
              placeholder="Inicie sua redação aqui... Separe cada parágrafo com uma quebra de linha."
              className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm leading-relaxed text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-0.5">
              <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
                <span>{stats.words} palavras</span>
                <span
                  className={
                    stats.estimatedLines >= 22 && stats.estimatedLines <= 32
                      ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                      : ''
                  }
                >
                  ~{stats.estimatedLines}/30 linhas
                </span>
                <span>{stats.paragraphs} parágrafos</span>
              </div>
              <span className="text-[10px]">Meta Medicina: 26–30 linhas · 4 parágrafos</span>
            </div>
          </div>

          {apiError && (
            <div
              role="alert"
              className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>{apiError}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              data-testid="btn-grade-essay-ai"
              disabled={isGradingAi}
              onClick={handleGradeWithAi}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
            >
              {isGradingAi ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Corrigindo nas 5 Competências...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" /> Corrigir com IA (INEP 5 Competências)
                </>
              )}
            </button>

            <button
              type="button"
              data-testid="btn-grade-essay-local"
              onClick={handleGradeLocalRubric}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold cursor-pointer"
            >
              <FileText className="w-4 h-4 text-emerald-600" /> Análise Estrutural Local (Rubrica INEP)
            </button>
          </div>
        </div>

        {/* Right: Detailed Correction & Improvement Points */}
        <div className="xl:col-span-5 space-y-4">
          {!activeCorrection ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 p-6 text-center space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto">
                <PenTool className="w-5 h-5" />
              </div>
              <h4 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                Correção Detalhada por Competência
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Escreva sua redação ao lado e clique em <strong>Corrigir com IA</strong> ou em{' '}
                <strong>Análise Estrutural Local</strong> para receber sua nota de 0 a 1000, diagnóstico das 5
                competências INEP, checklist da proposta de intervenção e pontos exatos de melhoria.
              </p>
            </div>
          ) : (
            <div
              data-testid="essay-correction-report"
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
            >
              {/* Score Header */}
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <div className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                    {activeCorrection.source === 'ai'
                      ? 'Correção IA · Matriz Oficial INEP'
                      : 'Análise Estrutural Local · Rubrica INEP'}
                  </div>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="font-mono text-3xl font-extrabold text-slate-900 dark:text-white">
                      {activeCorrection.totalScore}
                    </span>
                    <span className="text-xs font-mono text-slate-500">/ 1000 pts</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    downloadEssayCorrectionPdf(activeThemeForResult, activeTextForResult, activeCorrection)
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> PDF
                </button>
              </div>

              <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                {activeCorrection.summaryFeedback}
              </p>

              {/* 5 Competencies Breakdown */}
              <div className="space-y-2.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Desempenho nas 5 Competências
                </div>
                {activeCorrection.competencies.map((comp) => {
                  const pct = Math.min(100, Math.round((comp.score / 200) * 100));
                  const barColor =
                    comp.score >= 160 ? 'bg-emerald-500' : comp.score >= 120 ? 'bg-amber-500' : 'bg-rose-500';
                  return (
                    <div
                      key={comp.id}
                      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3 space-y-1.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900 dark:text-white">{comp.title}</span>
                        <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300 shrink-0">
                          {comp.score}/200
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div className={`h-full ${barColor}`} style={{ width: `${pct}%` }} />
                      </div>
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-400">
                        <strong>Ponto forte:</strong> {comp.strengths}
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-300">
                        <strong>Como subir a nota:</strong> {comp.improvements}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* C5 5-Element Checklist */}
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Checklist C5 · Proposta de Intervenção (5 Elementos)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[11px]">
                  {(
                    [
                      ['agente', 'Agente'],
                      ['acao', 'Ação'],
                      ['meioModo', 'Meio/Modo'],
                      ['finalidade', 'Finalidade'],
                      ['detalhamento', 'Detalhamento'],
                    ] as const
                  ).map(([key, label]) => {
                    const ok = activeCorrection.c5Checklist[key];
                    return (
                      <div
                        key={key}
                        className={`flex items-center gap-1.5 px-2 py-1 rounded border ${
                          ok
                            ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
                            : 'border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        {ok ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <XCircle className="w-3.5 h-3.5 shrink-0" />}
                        <span className="font-medium">{label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Prioritized Improvement Points */}
              {activeCorrection.improvementPoints.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                    Pontos Prioritários de Melhoria
                  </div>
                  {activeCorrection.improvementPoints.map((pt, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/20 p-3 text-xs space-y-1"
                    >
                      <div className="font-semibold text-amber-900 dark:text-amber-200">
                        {pt.area}: {pt.issue}
                      </div>
                      <div className="text-slate-700 dark:text-slate-300">
                        <strong>Ação recomendada:</strong> {pt.suggestion}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Rewrite Tip */}
              <div className="rounded-lg bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900 p-3 text-xs flex items-start gap-2">
                <Lightbulb className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                <div className="text-slate-700 dark:text-slate-200 leading-relaxed">{activeCorrection.rewriteTip}</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Saved Essays History */}
      {submissions.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-display font-bold text-sm text-slate-900 dark:text-white">
              Histórico de Redações Corrigidas ({submissions.length})
            </h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {submissions.map((sub) => (
              <div
                key={sub.id}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 p-3 flex flex-col justify-between gap-2 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-slate-500">{sub.date}</span>
                    {sub.correction && (
                      <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300">
                        {sub.correction.totalScore}/1000
                      </span>
                    )}
                  </div>
                  <div className="font-semibold text-slate-900 dark:text-white line-clamp-2">{sub.theme}</div>
                  <div className="text-[11px] text-slate-500">
                    {sub.wordCount} palavras · ~{sub.estimatedLines} linhas
                  </div>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-slate-200/70 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => handleLoadSubmission(sub)}
                    className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline cursor-pointer"
                  >
                    Abrir texto &amp; correção
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSubmission(sub.id)}
                    aria-label="Excluir redação"
                    className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
