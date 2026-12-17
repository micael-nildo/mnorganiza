import { jsPDF } from 'jspdf';
import type { EssayCompetencyFeedback, EssayCorrectionResult } from '../types/platform';
import { getDiagramSpec, getDiagramSvgMarkup } from './studyVisualDiagrams';

export interface SummaryExportPayload {
  trackLabel: string;
  area: string;
  title: string;
  youtubeChannel: string;
  youtubeTitle: string;
  youtubeUrl: string;
  durationLabel: string;
  summaryPoints: string[];
  keyFormulaOrRule: string;
  trapAlert: string;
  diagramId?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

/** Builds a standalone printable HTML visual summary containing the embedded SVG diagram */
export function buildVisualSummaryHtml(payload: SummaryExportPayload): string {
  const diagramSvg = payload.diagramId ? getDiagramSvgMarkup(payload.diagramId) : '';
  const diagramSpec = payload.diagramId ? getDiagramSpec(payload.diagramId) : null;
  const pointsHtml = payload.summaryPoints
    .map(
      (pt, i) =>
        `<li style="margin-bottom:10px;line-height:1.55;"><strong>${i + 1}.</strong> ${escapeHtml(pt)}</li>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Resumo Visual · ${escapeHtml(payload.title)}</title>
  <style>
    body { font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; color: #0f172a; background: #f8fafc; margin: 0; padding: 32px; }
    .sheet { max-width: 820px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 32px; }
    .kicker { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #4f46e5; margin-bottom: 6px; }
    h1 { font-size: 24px; margin: 0 0 8px 0; color: #0f172a; }
    .meta { font-size: 13px; color: #475569; margin-bottom: 20px; }
    .box { border-radius: 12px; padding: 16px; margin: 18px 0; }
    .diagram-box { background: #ffffff; border: 1px solid #cbd5e1; text-align: center; }
    .formula-box { background: #eef2ff; border: 1px solid #c7d2fe; }
    .trap-box { background: #fffbeb; border: 1px solid #fde68a; }
    h2 { font-size: 15px; margin: 18px 0 10px 0; color: #1e293b; }
    ul { padding-left: 18px; margin: 0; }
    a { color: #dc2626; text-decoration: none; font-weight: 600; }
    @media print { body { background: #fff; padding: 0; } .sheet { border: none; padding: 16px; } }
  </style>
</head>
<body>
  <article class="sheet">
    <div class="kicker">${escapeHtml(payload.trackLabel)} · ${escapeHtml(payload.area)}</div>
    <h1>${escapeHtml(payload.title)}</h1>
    <div class="meta">
      Aula recomendada: <strong>${escapeHtml(payload.youtubeTitle)}</strong> (${escapeHtml(payload.youtubeChannel)} · ${escapeHtml(payload.durationLabel)})<br/>
      Link YouTube: <a href="${escapeHtml(payload.youtubeUrl)}">${escapeHtml(payload.youtubeUrl)}</a>
    </div>
    ${
      diagramSvg
        ? `<section class="box diagram-box">
             <div style="font-size:12px;font-weight:700;color:#4338ca;margin-bottom:10px;text-align:left;">${escapeHtml(diagramSpec?.title || 'Esquema Visual')}</div>
             ${diagramSvg}
             <div style="font-size:12px;color:#64748b;margin-top:8px;text-align:left;">${escapeHtml(diagramSpec?.caption || '')}</div>
           </section>`
        : ''
    }
    <h2>Resumo Estruturado da Aula</h2>
    <ul>${pointsHtml}</ul>
    <section class="box formula-box">
      <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#4338ca;margin-bottom:4px;">Regra de Ouro / Fórmula-Chave</div>
      <div style="font-size:14px;font-weight:600;">${escapeHtml(payload.keyFormulaOrRule)}</div>
    </section>
    <section class="box trap-box">
      <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#b45309;margin-bottom:4px;">Atenção — Pegadinha de Prova</div>
      <div style="font-size:13px;">${escapeHtml(payload.trapAlert)}</div>
    </section>
  </article>
</body>
</html>`;
}

/** Creates a structured PDF document for any ENEM or Concurso lesson summary */
export function createSummaryPdfDocument(payload: SummaryExportPayload): jsPDF {
  const doc = new jsPDF({ unit: 'pt', format: 'a4', compress: true });
  const marginX = 44;
  const maxWidth = 507;
  let y = 52;

  const ensureSpace = (needed: number) => {
    if (y + needed > 790) {
      doc.addPage();
      y = 52;
    }
  };

  doc.setFillColor(79, 70, 229);
  doc.rect(0, 0, 595, 18, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(79, 70, 229);
  doc.text(`${payload.trackLabel.toUpperCase()}  |  ${payload.area.toUpperCase()}`, marginX, y);
  y += 20;

  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  const titleLines = doc.splitTextToSize(payload.title, maxWidth);
  doc.text(titleLines, marginX, y);
  y += titleLines.length * 20 + 8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  const ytMeta = doc.splitTextToSize(
    `Aula YouTube: ${payload.youtubeTitle} (${payload.youtubeChannel} · ${payload.durationLabel})`,
    maxWidth,
  );
  doc.text(ytMeta, marginX, y);
  y += ytMeta.length * 13 + 4;
  doc.setTextColor(37, 99, 235);
  doc.text(payload.youtubeUrl.slice(0, 96), marginX, y);
  y += 22;

  doc.setDrawColor(226, 232, 240);
  doc.line(marginX, y, marginX + maxWidth, y);
  y += 18;

  // Visual Schema Box summary inside PDF
  const spec = payload.diagramId ? getDiagramSpec(payload.diagramId) : null;
  if (spec) {
    ensureSpace(64);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(marginX, y, maxWidth, 48, 6, 6, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(67, 56, 202);
    doc.text(spec.title, marginX + 12, y + 18);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    const capLines = doc.splitTextToSize(spec.caption, maxWidth - 24);
    doc.text(capLines, marginX + 12, y + 34);
    y += 62;
  }

  // Summary points
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('Resumo Detalhado do Conteúdo', marginX, y);
  y += 18;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(30, 41, 59);

  payload.summaryPoints.forEach((pt, idx) => {
    const cleanPt = pt.replace(/\$\$/g, '');
    const lines = doc.splitTextToSize(`${idx + 1}. ${cleanPt}`, maxWidth - 8);
    ensureSpace(lines.length * 15 + 10);
    doc.text(lines, marginX + 4, y);
    y += lines.length * 15 + 8;
  });

  // Key Formula / Rule
  y += 6;
  const ruleLines = doc.splitTextToSize(payload.keyFormulaOrRule.replace(/\$\$/g, ''), maxWidth - 24);
  const ruleHeight = ruleLines.length * 14 + 30;
  ensureSpace(ruleHeight + 12);
  doc.setFillColor(238, 242, 255);
  doc.setDrawColor(199, 210, 254);
  doc.roundedRect(marginX, y, maxWidth, ruleHeight, 6, 6, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(67, 56, 202);
  doc.text('REGRA DE OURO / FÓRMULA-CHAVE', marginX + 12, y + 16);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(30, 27, 75);
  doc.text(ruleLines, marginX + 12, y + 32);
  y += ruleHeight + 14;

  // Trap Alert
  const trapLines = doc.splitTextToSize(payload.trapAlert, maxWidth - 24);
  const trapHeight = trapLines.length * 14 + 30;
  ensureSpace(trapHeight + 12);
  doc.setFillColor(255, 251, 235);
  doc.setDrawColor(253, 230, 138);
  doc.roundedRect(marginX, y, maxWidth, trapHeight, 6, 6, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(180, 83, 9);
  doc.text('ATENÇÃO — PEGADINHA DE PROVA', marginX + 12, y + 16);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(120, 53, 15);
  doc.text(trapLines, marginX + 12, y + 32);

  return doc;
}

export function downloadSummaryPdf(payload: SummaryExportPayload): void {
  const doc = createSummaryPdfDocument(payload);
  doc.save(`resumo-${slugify(payload.title)}.pdf`);
}

export function downloadSummaryVisualHtml(payload: SummaryExportPayload): void {
  const html = buildVisualSummaryHtml(payload);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `resumo-visual-${slugify(payload.title)}.html`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Creates a PDF report of a graded ENEM Essay */
export function downloadEssayCorrectionPdf(theme: string, essayText: string, result: EssayCorrectionResult): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4', compress: true });
  const marginX = 44;
  const maxWidth = 507;
  let y = 50;

  const ensureSpace = (needed: number) => {
    if (y + needed > 790) {
      doc.addPage();
      y = 50;
    }
  };

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(15, 23, 42);
  doc.text(`Correção Detalhada de Redação ENEM — Nota: ${result.totalScore} / 1000`, marginX, y);
  y += 20;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  const themeLines = doc.splitTextToSize(`Tema: ${theme}`, maxWidth);
  doc.text(themeLines, marginX, y);
  y += themeLines.length * 14 + 12;

  const summaryLines = doc.splitTextToSize(result.summaryFeedback, maxWidth);
  doc.setTextColor(30, 41, 59);
  doc.text(summaryLines, marginX, y);
  y += summaryLines.length * 14 + 16;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Avaliação por Competência (INEP)', marginX, y);
  y += 16;

  result.competencies.forEach((c) => {
    const strLines = doc.splitTextToSize(`Pontos fortes: ${c.strengths}`, maxWidth - 10);
    const impLines = doc.splitTextToSize(`Como melhorar: ${c.improvements}`, maxWidth - 10);
    ensureSpace((strLines.length + impLines.length) * 13 + 30);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(67, 56, 202);
    doc.text(`${c.title} — ${c.score}/200 (${c.status})`, marginX, y);
    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    doc.text(strLines, marginX + 8, y);
    y += strLines.length * 13 + 4;
    doc.text(impLines, marginX + 8, y);
    y += impLines.length * 13 + 12;
  });

  if (result.improvementPoints.length > 0) {
    ensureSpace(40);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text('Pontos Prioritários de Melhoria', marginX, y);
    y += 16;
    result.improvementPoints.forEach((pt, idx) => {
      const lines = doc.splitTextToSize(`${idx + 1}. [${pt.area}] ${pt.issue} -> Sugestão: ${pt.suggestion}`, maxWidth);
      ensureSpace(lines.length * 13 + 8);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(30, 41, 59);
      doc.text(lines, marginX, y);
      y += lines.length * 13 + 8;
    });
  }

  ensureSpace(60);
  y += 10;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Texto Submetido', marginX, y);
  y += 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  const bodyLines = doc.splitTextToSize(essayText, maxWidth);
  bodyLines.forEach((line: string) => {
    ensureSpace(14);
    doc.text(line, marginX, y);
    y += 12.5;
  });

  doc.save(`correcao-redacao-enem-${result.totalScore}.pdf`);
}

/** Pure TRI score estimator for ENEM Simulados (rewards coherence on easy items) */
export function estimateEnemTriScore(
  items: Array<{ difficulty?: string; isCorrect: boolean }>,
): { accuracyPct: number; estimatedTri: number; coherenceLabel: string } {
  if (items.length === 0) return { accuracyPct: 0, estimatedTri: 400, coherenceLabel: 'Sem dados' };
  const total = items.length;
  const correct = items.filter((i) => i.isCorrect).length;
  const accuracyPct = Math.round((correct / total) * 100);

  const easyItems = items.filter((i) => (i.difficulty || '').toLowerCase().includes('fácil'));
  const easyCorrect = easyItems.filter((i) => i.isCorrect).length;
  const easyRate = easyItems.length > 0 ? easyCorrect / easyItems.length : correct / total;

  // Base ENEM TRI curve (~420 to ~910) with coherence bonus/penalty on easy items
  const baseTri = 420 + (correct / total) * 440;
  const coherenceAdjust = (easyRate - correct / total) * 55;
  const estimatedTri = Math.round(Math.max(380, Math.min(940, baseTri + coherenceAdjust)));

  const coherenceLabel =
    easyRate >= 0.85
      ? 'Alta Coerência TRI (base blindada)'
      : easyRate >= 0.6
        ? 'Coerência Moderada (atenção às fáceis)'
        : 'Alerta TRI (errou questões fáceis de alto peso)';

  return { accuracyPct, estimatedTri, coherenceLabel };
}

/** Pure transparent local structural rubric analyzer for ENEM Redação (offline-capable) */
export function analyzeEnemEssayLocal(theme: string, essayText: string): EssayCorrectionResult {
  const trimmed = essayText.trim();
  const paragraphs = trimmed
    .split(/\n+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
  const words = trimmed.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const estimatedLines = Math.max(1, Math.round(trimmed.length / 68));
  const lower = trimmed.toLowerCase();

  // Check informal slang / first person singular / repetitions (C1)
  const slangMatches = lower.match(/\b(vc|pq|tbm|né|tipo assim|a gente|coisa|coisas|pra)\b/g) || [];
  const hasPunctuation = /[.,;:]/.test(trimmed);
  let c1 = 160;
  if (wordCount < 120) c1 = 80;
  else if (slangMatches.length >= 3 || !hasPunctuation) c1 = 120;
  else if (slangMatches.length === 0 && wordCount >= 240) c1 = 200;

  // Check theme keywords & repertoire markers (C2)
  const themeWords = theme
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 4);
  const normEssay = lower.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const matchedThemeWords = themeWords.filter((w) => normEssay.includes(w)).length;
  const hasRepertoire =
    /(constituicao|artigo|filosofo|sociologo|bauman|durkheim|krenak|milton santos|oms|ibge|onu|segundo |conforme |de acordo com |historicamente|revolucao|estatuto|byung)/i.test(
      normEssay,
    );
  let c2 = 120;
  if (paragraphs.length >= 4 && matchedThemeWords >= 2 && hasRepertoire && wordCount >= 220) c2 = 200;
  else if (paragraphs.length >= 3 && matchedThemeWords >= 1 && (hasRepertoire || wordCount >= 180)) c2 = 160;
  else if (wordCount < 100) c2 = 80;

  // Check argumentation & project of text (C3)
  const hasCauseMarkers = /(causa|consequencia|evidencia|negligencia|desigualdade|impacto|cenario|problema|desafio|portanto|dessa forma|sob essa otica)/i.test(
    normEssay,
  );
  let c3 = 120;
  if (paragraphs.length >= 4 && wordCount >= 250 && hasCauseMarkers) c3 = 180;
  else if (paragraphs.length >= 3 && wordCount >= 160 && hasCauseMarkers) c3 = 160;
  else if (wordCount < 110) c3 = 80;
  // Snap to ENEM 40-point scale
  c3 = Math.round(c3 / 40) * 40;

  // Check interparagraph & intraparagraph connectors (C4)
  const interConnectors = [
    'ademais',
    'alem disso',
    'outrossim',
    'em segundo plano',
    'portanto',
    'logo',
    'dessa forma',
    'diante disso',
    'sob essa otica',
    'em primeiro lugar',
    'contudo',
    'entretanto',
  ];
  const foundConnectors = interConnectors.filter((c) => normEssay.includes(c));
  let c4 = 120;
  if (foundConnectors.length >= 4 && paragraphs.length >= 4) c4 = 200;
  else if (foundConnectors.length >= 2) c4 = 160;
  else if (foundConnectors.length === 0) c4 = 80;

  // Check 5 elements of C5 in the last paragraph
  const conclusion = (paragraphs[paragraphs.length - 1] || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const agente = /(ministerio|governo|estado|poder publico|escolas|midia|prefeituras|sus|congresso|ong|secretaria)/i.test(conclusion);
  const acao = /(deve |devem |cabe |promover|criar|ampliar|implementar|investir|garantir|realizar|fiscalizar)/i.test(conclusion);
  const meioModo = /(por meio de|mediante|atraves de|a partir de|via )/i.test(conclusion);
  const finalidade = /(a fim de|com o intuito de|para que|com o objetivo de|visando )/i.test(conclusion);
  const detalhamento =
    conclusion.length >= 220 &&
    (/(ou seja|isto e|como |tais como|por exemplo|—|, responsavel por|, orgao )/i.test(conclusion) || conclusion.split(',').length >= 4);

  const c5Count = [agente, acao, meioModo, finalidade, detalhamento].filter(Boolean).length;
  const c5 = c5Count * 40;

  const totalScore = c1 + c2 + c3 + c4 + c5;

  const statusOf = (score: number): EssayCompetencyFeedback['status'] =>
    score >= 180 ? 'Excelente' : score >= 140 ? 'Bom' : score >= 100 ? 'Atenção' : 'Crítico';

  const competencies: EssayCompetencyFeedback[] = [
    {
      id: 'c1',
      title: 'Competência 1 · Norma Culta da Língua Portuguesa',
      score: c1,
      status: statusOf(c1),
      strengths:
        slangMatches.length === 0
          ? 'Ausência de gírias ou marcas evidentes de oralidade no texto.'
          : 'Estrutura frasal compreensível.',
      improvements:
        slangMatches.length > 0
          ? `Evite termos informais detectados (${Array.from(new Set(slangMatches)).join(', ')}). Revise crase, concordância e pontuação.`
          : 'Revise paralelismo sintático, vírgulas antes de orações intercaladas e regência verbal para consolidar 200 pontos.',
    },
    {
      id: 'c2',
      title: 'Competência 2 · Compreensão do Tema & Repertório Sociocultural',
      score: c2,
      status: statusOf(c2),
      strengths: hasRepertoire
        ? 'Uso de referência sociocultural legitimada conectada ao texto dissertativo.'
        : 'Abordagem direcionada ao recorte temático proposto.',
      improvements: !hasRepertoire
        ? 'Inclua pelo menos 2 repertórios legitimados (Constituição de 1988, dados IBGE/OMS, pensadores ou fatos históricos) articulados aos argumentos.'
        : paragraphs.length < 4
          ? 'Estruture em 4 parágrafos completos (Introdução, D1, D2 e Conclusão) com cerca de 26 a 30 linhas.'
          : 'Garanta que cada repertório citado tenha ligação produtiva explícita com a tese.',
    },
    {
      id: 'c3',
      title: 'Competência 3 · Projeto de Texto & Argumentação',
      score: c3,
      status: statusOf(c3),
      strengths:
        paragraphs.length >= 4
          ? `Texto organizado em ${paragraphs.length} parágrafos (${wordCount} palavras, ~${estimatedLines} linhas).`
          : 'Ideia central identificável.',
      improvements:
        wordCount < 240
          ? 'Desenvolva mais os argumentos em D1 e D2 (meta: 280 a 380 palavras / 26 a 30 linhas), explicando causa e consequência de cada problema.'
          : 'Explicite já na introdução as duas causas que serão aprofundadas no D1 e no D2 para fortalecer o projeto de texto.',
    },
    {
      id: 'c4',
      title: 'Competência 4 · Coesão e Operadores Argumentativos',
      score: c4,
      status: statusOf(c4),
      strengths:
        foundConnectors.length > 0
          ? `Operadores argumentativos identificados: ${foundConnectors.slice(0, 5).join(', ')}.`
          : 'Sequência temática linear.',
      improvements:
        foundConnectors.length < 4
          ? 'Inicie o D2 com "Ademais," ou "Outrossim," e a Conclusão com "Portanto," e use conectivos intraparágrafos ("Desse modo,", "Nesse sentido,").'
          : 'Mantenha a variedade de conectivos sem repetir palavras próximas no mesmo parágrafo.',
    },
    {
      id: 'c5',
      title: 'Competência 5 · Proposta de Intervenção (5 Elementos)',
      score: c5,
      status: statusOf(c5),
      strengths:
        c5Count >= 4
          ? `Conclusão bem estruturada com ${c5Count}/5 elementos da matriz INEP.`
          : `Elementos identificados na conclusão: ${c5Count}/5.`,
      improvements:
        c5Count === 5
          ? 'Todos os 5 elementos foram detectados! Confira se o detalhamento está claro e respeita os Direitos Humanos.'
          : `Faltam elementos na conclusão: ${[
              !agente && 'Agente (ex.: Ministério da Saúde/Educação)',
              !acao && 'Ação concreta (deve promover/ampliar...)',
              !meioModo && 'Meio/Modo ("por meio de...")',
              !finalidade && 'Finalidade ("a fim de...")',
              !detalhamento && 'Detalhamento (explique como/quem é o agente ou o meio)',
            ]
              .filter(Boolean)
              .join('; ')}.`,
    },
  ];

  const strengthsList: string[] = [];
  if (paragraphs.length >= 4) strengthsList.push(`Divisão equilibrada em ${paragraphs.length} parágrafos dissertativos.`);
  if (hasRepertoire) strengthsList.push('Presença de repertório sociocultural de apoio à argumentação.');
  if (foundConnectors.length >= 2) strengthsList.push(`Uso de conectivos coesivos (${foundConnectors.slice(0, 4).join(', ')}).`);
  if (c5Count >= 3) strengthsList.push(`Proposta de intervenção apresenta ${c5Count} de 5 elementos obrigatórios da C5.`);
  if (strengthsList.length === 0) strengthsList.push('Rascunho inicial registrado — excelente ponto de partida para evoluir para 900+.');

  const improvementPoints: EssayCorrectionResult['improvementPoints'] = [];
  if (estimatedLines < 22) {
    improvementPoints.push({
      area: 'Extensão & Profundidade (C3)',
      issue: `Texto estimado em ~${estimatedLines} linhas (${wordCount} palavras), abaixo da faixa ideal de 26–30 linhas.`,
      suggestion: 'Expanda D1 e D2 para 7–8 linhas cada, combinando tópico frasal + repertório + análise crítica.',
    });
  }
  if (!hasRepertoire) {
    improvementPoints.push({
      area: 'Repertório Sociocultural (C2)',
      issue: 'Não foram detectadas citações legitimadas (leis, filósofos, dados históricos ou institutos).',
      suggestion: 'Cite a Constituição Federal de 1988, dados da OMS/IBGE ou um pensador (ex.: Bauman, Milton Santos, Krenak) conectado à tese.',
    });
  }
  if (foundConnectors.length < 3) {
    improvementPoints.push({
      area: 'Coesão Interparágrafos (C4)',
      issue: 'Poucos operadores argumentativos ligando parágrafos e períodos.',
      suggestion: 'Use "Sob essa ótica," (D1), "Ademais," (D2) e "Portanto," (Conclusão) para garantir 200 pontos na C4.',
    });
  }
  if (c5Count < 5) {
    improvementPoints.push({
      area: 'Proposta de Intervenção (C5)',
      issue: `Detectados ${c5Count}/5 elementos obrigatórios na conclusão.`,
      suggestion:
        'Aplique a fórmula: "Portanto, cabe ao [Agente], responsável por [Detalhamento], [Ação], por meio de [Meio/Modo], a fim de [Finalidade]."',
    });
  }
  if (slangMatches.length > 0) {
    improvementPoints.push({
      area: 'Registro Formal (C1)',
      issue: `Marcas informais encontradas: ${Array.from(new Set(slangMatches)).join(', ')}.`,
      suggestion: 'Substitua por vocabulário formal da norma-padrão ("para", "também", "a sociedade", "fator/elemento").',
    });
  }

  return {
    source: 'local_rubric',
    totalScore,
    summaryFeedback:
      totalScore >= 880
        ? `Excelente desempenho estrutural (${totalScore}/1000)! Seu texto apresenta forte aderência à matriz INEP — refine os detalhes abaixo para alcançar a nota máxima.`
        : totalScore >= 720
          ? `Boa base dissertativa (${totalScore}/1000). Com ajustes pontuais em repertório, coesão e completude da Competência 5, sua nota pode ultrapassar 900 pontos.`
          : `Estrutura inicial avaliada em ${totalScore}/1000. Siga os pontos prioritários de melhoria abaixo (extensão de 4 parágrafos, conectivos e os 5 elementos da C5) para elevar rapidamente sua pontuação.`,
    competencies,
    c5Checklist: { agente, acao, meioModo, finalidade, detalhamento },
    strengthsList,
    improvementPoints,
    rewriteTip:
      'Modelo de Conclusão 200 pts (C5): "Portanto, cabe ao Governo Federal, por intermédio do Ministério competente — órgão responsável pela formulação de políticas públicas nacionais —, ampliar programas educativos e estruturais sobre o tema, por meio de investimentos direcionados e parcerias com escolas e municípios, a fim de mitigar as desigualdades evidenciadas e assegurar o pleno exercício da cidadania."',
    correctedAt: new Date().toISOString(),
  };
}
