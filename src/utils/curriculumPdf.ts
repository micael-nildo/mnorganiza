import { jsPDF } from 'jspdf';
import type { CurriculumData } from '../types/platform';
import { formatPeriodRange, type PillarScheduleMetrics } from './cronogramaCurriculumBuilder';

export function buildDetailedCurriculumPdf(
  cv: CurriculumData,
  pillarMetrics: PillarScheduleMetrics[] = [],
): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 16;
  const contentWidth = pageWidth - marginX * 2;
  let y = 18;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 16) {
      doc.addPage();
      y = 18;
    }
  };

  const drawSectionHeading = (title: string) => {
    ensureSpace(12);
    y += 3;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    doc.text(title.toUpperCase(), marginX, y);
    y += 1.8;
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.35);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 4.5;
  };

  const drawWrappedText = (
    text: string,
    fontSize: number,
    color: [number, number, number],
    indent = 0,
    style: 'normal' | 'bold' = 'normal',
    lineStep = 4.3,
  ) => {
    doc.setFont('helvetica', style);
    doc.setFontSize(fontSize);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(text, contentWidth - indent);
    for (const line of lines) {
      ensureSpace(lineStep + 1);
      doc.text(line, marginX + indent, y);
      y += lineStep;
    }
  };

  // Top Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text(cv.fullName, marginX, y);
  y += 6;

  drawWrappedText(cv.headline, 9.5, [67, 56, 202], 0, 'bold', 4.4);
  y += 1;

  const contactLine = [cv.location, cv.email, cv.phone].filter(Boolean).join('  |  ');
  drawWrappedText(contactLine, 8.2, [71, 85, 105], 0, 'normal', 4);
  const linksLine = [
    cv.linkedinUrl ? `LinkedIn: ${cv.linkedinUrl}` : '',
    cv.githubUrl ? `GitHub: ${cv.githubUrl}` : '',
  ]
    .filter(Boolean)
    .join('  |  ');
  if (linksLine) {
    drawWrappedText(linksLine, 8, [100, 116, 139], 0, 'normal', 4);
  }
  y += 2;

  // Resumo Profissional
  drawSectionHeading('Resumo Profissional');
  drawWrappedText(cv.summary, 9, [51, 65, 85], 0, 'normal', 4.3);

  // Experiência & Liderança
  if (cv.experiences.length > 0) {
    drawSectionHeading('Experiência, Liderança & Atuação (Cronograma)');
    for (const exp of cv.experiences) {
      ensureSpace(16);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      const roleOrg = `${exp.role} — ${exp.organization}`;
      const roleLines = doc.splitTextToSize(roleOrg, contentWidth - 42);
      doc.text(roleLines, marginX, y);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(exp.period, pageWidth - marginX, y, { align: 'right' });
      y += roleLines.length * 4.2 + 0.5;

      drawWrappedText(`${exp.area} · ${exp.location}`, 8, [100, 116, 139], 0, 'normal', 3.8);
      for (const h of exp.highlights) {
        drawWrappedText(`• ${h}`, 8.5, [51, 65, 85], 2.5, 'normal', 4.0);
      }
      y += 2;
    }
  }

  // Cargos de Liderança · Organização Individual (1 Pessoa)
  const soloRoles = cv.soloLeadershipRoles || [];
  if (soloRoles.length > 0) {
    drawSectionHeading('Cargos de Liderança · Organização Individual (1 Pessoa)');
    for (const r of soloRoles) {
      ensureSpace(15);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.3);
      doc.setTextColor(15, 23, 42);
      const headerText = `${r.role} — ${r.organization}`;
      const headerLines = doc.splitTextToSize(headerText, contentWidth - 46);
      doc.text(headerLines, marginX, y);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor(100, 116, 139);
      doc.text(r.teamSizeLabel, pageWidth - marginX, y, { align: 'right' });
      y += headerLines.length * 4.1 + 0.4;

      drawWrappedText(`${r.area} · ${r.horizon}`, 8, [67, 56, 202], 0, 'normal', 3.8);
      for (const item of r.responsibilities) {
        drawWrappedText(`• ${item}`, 8.4, [51, 65, 85], 2.5, 'normal', 3.9);
      }
      y += 1.8;
    }
  }

  // Cargos Futuros · Organização com Equipe (2+ Pessoas)
  const futureRoles = cv.futureTeamRoles || [];
  if (futureRoles.length > 0) {
    drawSectionHeading('Cargos Futuros · Organização com Equipe (2+ Pessoas)');
    for (const r of futureRoles) {
      ensureSpace(15);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.3);
      doc.setTextColor(15, 23, 42);
      const headerText = `${r.role} — ${r.organization}`;
      const headerLines = doc.splitTextToSize(headerText, contentWidth - 46);
      doc.text(headerLines, marginX, y);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor(100, 116, 139);
      doc.text(r.teamSizeLabel, pageWidth - marginX, y, { align: 'right' });
      y += headerLines.length * 4.1 + 0.4;

      drawWrappedText(`${r.area} · ${r.horizon}`, 8, [67, 56, 202], 0, 'normal', 3.8);
      for (const item of r.responsibilities) {
        drawWrappedText(`• ${item}`, 8.4, [51, 65, 85], 2.5, 'normal', 3.9);
      }
      y += 1.8;
    }
  }

  // Projetos
  if (cv.projects.length > 0) {
    drawSectionHeading('Projetos Detalhados');
    for (const prj of cv.projects) {
      ensureSpace(14);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.2);
      doc.setTextColor(15, 23, 42);
      doc.text(prj.name, marginX, y);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(`${prj.category} · ${prj.period}`, pageWidth - marginX, y, { align: 'right' });
      y += 4.2;
      drawWrappedText(prj.summary, 8.4, [51, 65, 85], 0, 'normal', 3.9);
      if (prj.technologies.length > 0) {
        drawWrappedText(`Tecnologias: ${prj.technologies.join(' · ')}`, 7.8, [71, 85, 105], 0, 'bold', 3.8);
      }
      y += 1.8;
    }
  }

  // Formação Acadêmica
  if (cv.education.length > 0) {
    drawSectionHeading('Formação Acadêmica & Especializações');
    for (const ed of cv.education) {
      ensureSpace(12);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.2);
      doc.setTextColor(15, 23, 42);
      doc.text(ed.degree, marginX, y);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(ed.period, pageWidth - marginX, y, { align: 'right' });
      y += 4.2;
      drawWrappedText(`${ed.institution} · ${ed.status}`, 8.3, [67, 56, 202], 0, 'normal', 3.9);
      if (ed.details) {
        drawWrappedText(ed.details, 8.2, [71, 85, 105], 0, 'normal', 3.9);
      }
      y += 1.5;
    }
  }

  // Competências Técnicas
  if (cv.skillGroups.length > 0) {
    drawSectionHeading('Competências Técnicas & Ferramentas');
    for (const sg of cv.skillGroups) {
      ensureSpace(10);
      drawWrappedText(`${sg.category}: ${sg.items.join(' · ')}`, 8.4, [51, 65, 85], 0, 'normal', 4.0);
      y += 0.8;
    }
  }

  // Marcos & Entregas
  if (cv.achievements.length > 0) {
    drawSectionHeading('Marcos & Entregas Consolidadas');
    for (const ach of cv.achievements) {
      ensureSpace(10);
      drawWrappedText(
        `• ${ach.title} (${ach.issuer}, ${ach.year}) — ${ach.description}`,
        8.3,
        [51, 65, 85],
        1.5,
        'normal',
        3.9,
      );
    }
  }

  // Idiomas
  if (cv.languages.length > 0) {
    drawSectionHeading('Idiomas');
    drawWrappedText(
      cv.languages.map((l) => `${l.language}: ${l.level}`).join('   ·   '),
      8.6,
      [51, 65, 85],
      0,
      'normal',
      4.0,
    );
  }

  // Matriz do Cronograma
  if (pillarMetrics.length > 0) {
    drawSectionHeading('Matriz Quantitativa do Cronograma (EAP)');
    for (const m of pillarMetrics) {
      ensureSpace(7);
      drawWrappedText(
        `${m.pillar}: ${m.completedTasks}/${m.taskCount} entregas concluídas · ${m.completedSubtasks}/${m.subtaskCount} subtarefas · ${m.avgProgressPct}% avanço · ~${m.totalEstimatedHours}h (${formatPeriodRange(m.startDate, m.endDate)})`,
        8.1,
        [51, 65, 85],
        0,
        'normal',
        4.0,
      );
    }
  }

  return doc;
}

export function downloadDetailedCurriculumPdf(
  cv: CurriculumData,
  pillarMetrics: PillarScheduleMetrics[] = [],
): void {
  const doc = buildDetailedCurriculumPdf(cv, pillarMetrics);
  const slug = cv.fullName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  doc.save(`curriculo-detalhado-${slug || 'mn'}.pdf`);
}
