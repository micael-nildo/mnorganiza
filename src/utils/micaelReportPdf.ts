import { jsPDF } from 'jspdf';
import {
  buildMicaelHoursReportFilename,
  type MicaelHoursAnalytics,
} from './mnLogic';
import type { MicaelTimeLog } from '../types/platform';

export interface MicaelPdfReportParams {
  analytics: MicaelHoursAnalytics;
  logs: MicaelTimeLog[];
  workspaceName: string;
  filtersLabel: string;
  includeSchedule: boolean;
  generatedAt?: string;
  referenceDate?: string;
}

type Rgb = [number, number, number];

const TAG_RGB: Rgb[] = [
  [6, 182, 212],
  [99, 102, 241],
  [245, 158, 11],
  [16, 185, 129],
  [236, 72, 153],
  [139, 92, 246],
  [239, 68, 68],
  [20, 184, 166],
];

const ORG_RGB: Rgb[] = [
  [37, 99, 235],
  [219, 39, 119],
  [239, 68, 68],
  [139, 92, 246],
  [139, 69, 19],
  [16, 185, 129],
  [245, 158, 11],
  [8, 145, 178],
];

function getProductRgb(name: string, index: number): Rgb {
  const n = name.toLowerCase();
  if (n.includes('carro')) return [219, 39, 119];
  if (n.includes('moto')) return [139, 69, 19];
  if (n.includes('aeronave') || n.includes('rc')) return [37, 99, 235];
  if (n.includes('foguete')) return [239, 68, 68];
  if (n.includes('satélite') || n.includes('satelite')) return [139, 92, 246];
  if (n.includes('anima') || n.includes('archviz')) return [245, 158, 11];
  if (n.includes('organiza')) return [6, 182, 212];
  return TAG_RGB[index % TAG_RGB.length];
}

/**
 * Standard PDF Helvetica uses WinAnsi / Latin-1 encoding.
 * Convert em/en dashes and curly quotes to ASCII equivalents so Portuguese accents render cleanly.
 */
function safePdfText(value: string | number | undefined | null): string {
  return String(value ?? '')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/[^\x20-\xFF]/g, '');
}

function fmtHoursPt(h: number): string {
  if (!Number.isFinite(h)) return '0h';
  return `${Number.isInteger(h) ? h : h.toFixed(1).replace('.', ',')}h`;
}

function truncateText(doc: jsPDF, text: string, maxWidthMm: number): string {
  const clean = safePdfText(text);
  if (doc.getTextWidth(clean) <= maxWidthMm) return clean;
  let cut = clean;
  while (cut.length > 1 && doc.getTextWidth(`${cut}...`) > maxWidthMm) {
    cut = cut.slice(0, -1);
  }
  return `${cut}...`;
}

export function createMicaelHoursPdfDocument(params: MicaelPdfReportParams): jsPDF {
  const { analytics, logs, workspaceName, filtersLabel, includeSchedule } = params;
  const generatedAt =
    params.generatedAt ||
    new Date().toLocaleString('pt-BR', {
      dateStyle: 'short',
      timeStyle: 'short',
    });

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210
  const pageHeight = doc.internal.pageSize.getHeight(); // 297
  const margin = 14;
  const contentWidth = pageWidth - margin * 2; // 182
  const bottomLimit = pageHeight - 16;

  let y = 0;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > bottomLimit) {
      doc.addPage();
      y = 16;
    }
  };

  // ── Header Banner ──
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 38, 'F');
  doc.setFillColor(6, 182, 212); // cyan-500 accent bar
  doc.rect(0, 38, pageWidth, 1.5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(34, 211, 238);
  doc.text('MN ORGANIZA  |  RELATORIO EXECUTIVO', margin, 11);

  doc.setFontSize(15);
  doc.setTextColor(255, 255, 255);
  doc.text(
    safePdfText('Relatório Consolidado de Horas Trabalhadas e Métricas - Micael'),
    margin,
    19,
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    truncateText(
      doc,
      `Workspace: ${workspaceName}  |  Gerado em: ${generatedAt}  |  Cronograma: ${includeSchedule ? 'Incluído' : 'Somente Diário'}`,
      contentWidth,
    ),
    margin,
    26.5,
  );
  doc.text(
    truncateText(doc, `Filtros ativos: ${filtersLabel}`, contentWidth),
    margin,
    32.5,
  );

  y = 46;

  // ── Section Helper ──
  const drawSectionHeading = (title: string, subtitle?: string) => {
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(safePdfText(title), margin, y);
    if (subtitle) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(safePdfText(subtitle), pageWidth - margin, y, { align: 'right' });
    }
    y += 2;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.35);
    doc.line(margin, y, pageWidth - margin, y);
    y += 5;
  };

  // ── 1. KPI Summary Strip ──
  drawSectionHeading('Resumo Executivo de Horas Trabalhadas', 'Dia · Semana · Mês · Ano · Total');

  const kpis: Array<{ label: string; value: string; sub: string; accent: Rgb }> = [
    {
      label: 'HOJE (DIA)',
      value: fmtHoursPt(analytics.totals.todayHours),
      sub: `Média: ${fmtHoursPt(analytics.totals.avgDailyHours)}/dia`,
      accent: [6, 182, 212],
    },
    {
      label: 'ESTA SEMANA',
      value: fmtHoursPt(analytics.totals.weekHours),
      sub: 'Seg - Dom',
      accent: [99, 102, 241],
    },
    {
      label: 'ESTE MÊS',
      value: fmtHoursPt(analytics.totals.monthHours),
      sub: 'Mês corrente',
      accent: [139, 92, 246],
    },
    {
      label: 'ESTE ANO',
      value: fmtHoursPt(analytics.totals.yearHours),
      sub: 'Ano calendário',
      accent: [245, 158, 11],
    },
    {
      label: 'TOTAL GERAL',
      value: fmtHoursPt(analytics.totals.allTimeHours),
      sub: `${analytics.totals.activeDays} dias ativos`,
      accent: [16, 185, 129],
    },
  ];

  const cardGap = 3;
  const cardWidth = (contentWidth - cardGap * 4) / 5;
  const cardHeight = 23;

  kpis.forEach((kpi, idx) => {
    const x = margin + idx * (cardWidth + cardGap);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, y, cardWidth, cardHeight, 2, 2, 'FD');

    doc.setFillColor(kpi.accent[0], kpi.accent[1], kpi.accent[2]);
    doc.rect(x, y, cardWidth, 1.8, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(kpi.accent[0], kpi.accent[1], kpi.accent[2]);
    doc.text(safePdfText(kpi.label), x + 2.8, y + 6.8);

    doc.setFontSize(13.5);
    doc.setTextColor(15, 23, 42);
    doc.text(safePdfText(kpi.value), x + 2.8, y + 14.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(100, 116, 139);
    doc.text(truncateText(doc, kpi.sub, cardWidth - 5), x + 2.8, y + 20);
  });

  y += cardHeight + 4;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(
    safePdfText(
      `Total de registros contabilizados: ${analytics.totals.entriesCount}  |  Dias ativos: ${analytics.totals.activeDays}  |  Média por dia ativo: ${fmtHoursPt(analytics.totals.avgDailyHours)}`,
    ),
    margin,
    y + 2,
  );
  y += 9;

  // ── 2. Breakdown Visual Bars Helper ──
  const drawBreakdownSection = (
    title: string,
    items: Array<{ name: string; hours: number; pct: number }>,
    getColor: (name: string, index: number) => Rgb,
  ) => {
    drawSectionHeading(title, `${items.length} categorias`);
    if (items.length === 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8.5);
      doc.setTextColor(148, 163, 184);
      doc.text('Nenhum registro encontrado para este recorte.', margin, y + 2);
      y += 9;
      return;
    }

    const maxHours = Math.max(...items.map((i) => i.hours), 0.1);
    const labelW = 48;
    const valueW = 28;
    const barW = contentWidth - labelW - valueW - 6;

    items.forEach((item, idx) => {
      ensureSpace(7.5);
      const rgb = getColor(item.name, idx);

      doc.setFillColor(rgb[0], rgb[1], rgb[2]);
      doc.circle(margin + 1.8, y + 1.6, 1.3, 'F');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(30, 41, 59);
      doc.text(truncateText(doc, item.name, labelW - 5), margin + 5, y + 2.8);

      const barX = margin + labelW + 2;
      doc.setFillColor(241, 245, 249);
      doc.roundedRect(barX, y + 0.2, barW, 3.4, 1.2, 1.2, 'F');

      const fillW = Math.max(1.5, (item.hours / maxHours) * barW);
      doc.setFillColor(rgb[0], rgb[1], rgb[2]);
      doc.roundedRect(barX, y + 0.2, fillW, 3.4, 1.2, 1.2, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text(
        safePdfText(`${fmtHoursPt(item.hours)} (${item.pct.toFixed(1)}%)`),
        pageWidth - margin,
        y + 2.8,
        { align: 'right' },
      );

      y += 6.2;
    });

    y += 4;
  };

  drawBreakdownSection('Horas por Etiqueta', analytics.byTag, (_, idx) => TAG_RGB[idx % TAG_RGB.length]);
  drawBreakdownSection(
    'Horas por Organização',
    analytics.byOrganization,
    (_, idx) => ORG_RGB[idx % ORG_RGB.length],
  );
  drawBreakdownSection('Horas por Produto', analytics.byProduct, getProductRgb);

  // ── 3. Evolução Temporal (Ano, Mês, Semana, Dia) ──
  drawSectionHeading('Evolução Temporal de Horas', 'Por Ano, Mês, Semana e Dias Recentes');

  const drawPeriodGrid = (
    subtitle: string,
    buckets: Array<{ label: string; hours: number }>,
    accent: Rgb,
  ) => {
    if (buckets.length === 0) return;
    const cols = 4;
    const cellW = (contentWidth - (cols - 1) * 2.5) / cols;
    const rowsNeeded = Math.ceil(buckets.length / cols);
    ensureSpace(8 + Math.min(rowsNeeded, 3) * 8.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(accent[0], accent[1], accent[2]);
    doc.text(safePdfText(subtitle), margin, y + 2);
    y += 4.5;

    buckets.forEach((b, idx) => {
      const col = idx % cols;
      if (col === 0 && idx > 0) {
        y += 8;
        ensureSpace(9);
      }
      const x = margin + col * (cellW + 2.5);
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.25);
      doc.roundedRect(x, y, cellW, 6.8, 1.2, 1.2, 'FD');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(71, 85, 105);
      doc.text(truncateText(doc, b.label, cellW - 16), x + 2.2, y + 4.5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.8);
      doc.setTextColor(15, 23, 42);
      doc.text(safePdfText(fmtHoursPt(b.hours)), x + cellW - 2.2, y + 4.5, { align: 'right' });
    });

    y += 11;
  };

  drawPeriodGrid('Por Ano', analytics.byYear, [245, 158, 11]);
  drawPeriodGrid('Por Mês', analytics.byMonth, [139, 92, 246]);
  drawPeriodGrid('Por Semana', analytics.byWeek, [99, 102, 241]);
  drawPeriodGrid('Últimos Dias Ativos', analytics.byDay.slice(-16), [6, 182, 212]);

  // ── 4. Diário Detalhado de Horas ──
  drawSectionHeading('Diário Detalhado de Horas Registradas', `${logs.length} registros`);

  const colDefs = [
    { label: 'Data', width: 20, align: 'left' as const },
    { label: 'Horas', width: 15, align: 'right' as const },
    { label: 'Etiqueta', width: 26, align: 'left' as const },
    { label: 'Organização', width: 34, align: 'left' as const },
    { label: 'Produto', width: 28, align: 'left' as const },
    { label: 'Atividade', width: 59, align: 'left' as const },
  ];

  const drawTableHeader = () => {
    doc.setFillColor(15, 23, 42);
    doc.rect(margin, y, contentWidth, 6.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.3);
    doc.setTextColor(255, 255, 255);

    let cx = margin;
    colDefs.forEach((col) => {
      if (col.align === 'right') {
        doc.text(safePdfText(col.label), cx + col.width - 2, y + 4.4, { align: 'right' });
      } else {
        doc.text(safePdfText(col.label), cx + 2, y + 4.4);
      }
      cx += col.width;
    });
    y += 6.5;
  };

  if (logs.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(148, 163, 184);
    doc.text('Nenhum registro no diário para os filtros selecionados.', margin, y + 3);
  } else {
    ensureSpace(14);
    drawTableHeader();

    logs.forEach((log, idx) => {
      if (y + 6.5 > bottomLimit) {
        doc.addPage();
        y = 16;
        drawTableHeader();
      }

      if (idx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, y, contentWidth, 6, 'F');
      }
      doc.setDrawColor(241, 245, 249);
      doc.setLineWidth(0.2);
      doc.line(margin, y + 6, pageWidth - margin, y + 6);

      const cells = [
        log.date,
        fmtHoursPt(log.hours),
        log.tag,
        log.organization,
        log.product,
        log.notes || '-',
      ];

      let cx = margin;
      colDefs.forEach((col, cIdx) => {
        doc.setFont('helvetica', cIdx === 1 || cIdx === 4 ? 'bold' : 'normal');
        doc.setFontSize(7.3);
        doc.setTextColor(cIdx === 1 ? 8 : 30, cIdx === 1 ? 145 : 41, cIdx === 1 ? 178 : 59);
        const text = truncateText(doc, cells[cIdx], col.width - 3.5);
        if (col.align === 'right') {
          doc.text(text, cx + col.width - 2, y + 4.1, { align: 'right' });
        } else {
          doc.text(text, cx + 2, y + 4.1);
        }
        cx += col.width;
      });

      y += 6;
    });
  }

  // ── Page Footers ──
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.25);
    doc.line(margin, pageHeight - 11, pageWidth - margin, pageHeight - 11);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      safePdfText(`MN Organiza  |  Relatório Consolidado de Horas - Micael (${workspaceName})`),
      margin,
      pageHeight - 6.8,
    );
    doc.text(`Página ${p} de ${totalPages}`, pageWidth - margin, pageHeight - 6.8, {
      align: 'right',
    });
  }

  return doc;
}

export function downloadMicaelHoursPdf(params: MicaelPdfReportParams): {
  filename: string;
  pageCount: number;
} {
  const filename = buildMicaelHoursReportFilename('pdf', params.referenceDate);
  const doc = createMicaelHoursPdfDocument(params);
  const pageCount = doc.getNumberOfPages();
  doc.save(filename);
  return { filename, pageCount };
}
