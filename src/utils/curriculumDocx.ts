import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import type { CurriculumData, CurriculumOrgRole } from '../types/platform';
import { formatPeriodRange, type PillarScheduleMetrics } from './cronogramaCurriculumBuilder';

const INK_DARK = '0F172A';
const INK_BODY = '334155';
const INK_MUTED = '64748B';
const ACCENT = '3730A3';
const BORDER_LIGHT = 'CBD5E1';
const SHADE_HEADER = 'F1F5F9';

function sectionHeading(title: string): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 260, after: 110 },
    border: {
      bottom: {
        color: BORDER_LIGHT,
        size: 6,
        space: 4,
        style: BorderStyle.SINGLE,
      },
    },
    children: [
      new TextRun({
        text: title.toUpperCase(),
        bold: true,
        size: 20, // 10pt
        color: INK_DARK,
        font: 'Calibri',
      }),
    ],
  });
}

function bulletParagraph(text: string): Paragraph {
  return new Paragraph({
    bullet: { level: 0 },
    spacing: { before: 30, after: 45 },
    children: [
      new TextRun({
        text,
        size: 19, // 9.5pt
        color: INK_BODY,
        font: 'Calibri',
      }),
    ],
  });
}

function renderOrgRoleBlocks(roles: CurriculumOrgRole[]): Paragraph[] {
  const blocks: Paragraph[] = [];
  for (const r of roles) {
    blocks.push(
      new Paragraph({
        spacing: { before: 120, after: 35 },
        children: [
          new TextRun({
            text: r.role,
            bold: true,
            size: 21,
            color: INK_DARK,
            font: 'Calibri',
          }),
          new TextRun({
            text: `  ·  ${r.organization}`,
            bold: true,
            size: 20,
            color: ACCENT,
            font: 'Calibri',
          }),
        ],
      }),
      new Paragraph({
        spacing: { before: 0, after: 55 },
        children: [
          new TextRun({
            text: `${r.teamSizeLabel}  ·  ${r.area}  ·  ${r.horizon}`,
            italics: true,
            size: 18,
            color: INK_MUTED,
            font: 'Calibri',
          }),
        ],
      }),
    );
    for (const item of r.responsibilities) {
      blocks.push(bulletParagraph(item));
    }
  }
  return blocks;
}

function buildScheduleMatrixTable(pillarMetrics: PillarScheduleMetrics[]): Table {
  const headerLabels = ['Pilar', 'Entregas', 'Subtarefas', 'Avanço', 'Carga Est.', 'Período'];
  const headerRow = new TableRow({
    tableHeader: true,
    children: headerLabels.map(
      (label, idx) =>
        new TableCell({
          shading: { fill: SHADE_HEADER, type: ShadingType.CLEAR },
          margins: { top: 80, bottom: 80, left: 100, right: 100 },
          children: [
            new Paragraph({
              alignment: idx === 0 ? AlignmentType.LEFT : AlignmentType.RIGHT,
              children: [
                new TextRun({
                  text: label,
                  bold: true,
                  size: 18,
                  color: INK_DARK,
                  font: 'Calibri',
                }),
              ],
            }),
          ],
        }),
    ),
  });

  const dataRows = pillarMetrics.map(
    (m) =>
      new TableRow({
        children: [
          new TableCell({
            margins: { top: 70, bottom: 70, left: 100, right: 100 },
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: m.pillar,
                    bold: true,
                    size: 18,
                    color: INK_DARK,
                    font: 'Calibri',
                  }),
                ],
              }),
              ...(m.subtopics.length > 0
                ? [
                    new Paragraph({
                      children: [
                        new TextRun({
                          text: m.subtopics.slice(0, 4).join(' · '),
                          size: 16,
                          color: INK_MUTED,
                          font: 'Calibri',
                        }),
                      ],
                    }),
                  ]
                : []),
            ],
          }),
          ...[
            `${m.completedTasks}/${m.taskCount}`,
            `${m.completedSubtasks}/${m.subtaskCount}`,
            `${m.avgProgressPct}%`,
            `${m.totalEstimatedHours}h`,
            formatPeriodRange(m.startDate, m.endDate),
          ].map(
            (val) =>
              new TableCell({
                margins: { top: 70, bottom: 70, left: 100, right: 100 },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    children: [
                      new TextRun({
                        text: val,
                        size: 18,
                        color: INK_BODY,
                        font: 'Calibri',
                      }),
                    ],
                  }),
                ],
              }),
          ),
        ],
      }),
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: BORDER_LIGHT },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: BORDER_LIGHT },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 2, color: 'E2E8F0' },
      insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    },
    rows: [headerRow, ...dataRows],
  });
}

export function buildDetailedCurriculumDocx(
  cv: CurriculumData,
  pillarMetrics: PillarScheduleMetrics[] = [],
): Document {
  const children: Array<Paragraph | Table> = [
    new Paragraph({
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: cv.fullName,
          bold: true,
          size: 36, // 18pt
          color: INK_DARK,
          font: 'Calibri',
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 90 },
      children: [
        new TextRun({
          text: cv.headline,
          bold: true,
          size: 21,
          color: ACCENT,
          font: 'Calibri',
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 50 },
      children: [
        new TextRun({
          text: [cv.location, cv.email, cv.phone].filter(Boolean).join('   |   '),
          size: 18,
          color: INK_MUTED,
          font: 'Calibri',
        }),
      ],
    }),
  ];

  const links = [
    cv.linkedinUrl ? `LinkedIn: ${cv.linkedinUrl}` : '',
    cv.githubUrl ? `GitHub: ${cv.githubUrl}` : '',
  ]
    .filter(Boolean)
    .join('   |   ');

  if (links) {
    children.push(
      new Paragraph({
        spacing: { after: 140 },
        children: [
          new TextRun({
            text: links,
            size: 17,
            color: INK_MUTED,
            font: 'Calibri',
          }),
        ],
      }),
    );
  }

  // Resumo Profissional
  children.push(
    sectionHeading('Resumo Profissional'),
    new Paragraph({
      spacing: { after: 120 },
      children: [
        new TextRun({
          text: cv.summary,
          size: 20,
          color: INK_BODY,
          font: 'Calibri',
        }),
      ],
    }),
  );

  // Experiência, Liderança & Atuação
  if (cv.experiences.length > 0) {
    children.push(sectionHeading('Experiência, Liderança & Atuação'));
    for (const exp of cv.experiences) {
      children.push(
        new Paragraph({
          spacing: { before: 120, after: 35 },
          children: [
            new TextRun({
              text: exp.role,
              bold: true,
              size: 21,
              color: INK_DARK,
              font: 'Calibri',
            }),
            new TextRun({
              text: `  ·  ${exp.organization}`,
              bold: true,
              size: 20,
              color: ACCENT,
              font: 'Calibri',
            }),
          ],
        }),
        new Paragraph({
          spacing: { before: 0, after: 55 },
          children: [
            new TextRun({
              text: `${exp.period}  ·  ${exp.area}  ·  ${exp.location}`,
              italics: true,
              size: 18,
              color: INK_MUTED,
              font: 'Calibri',
            }),
          ],
        }),
      );
      for (const h of exp.highlights) {
        children.push(bulletParagraph(h));
      }
    }
  }

  // Cargos de Liderança — Organização Individual (1 Pessoa)
  const soloRoles = cv.soloLeadershipRoles || [];
  if (soloRoles.length > 0) {
    children.push(sectionHeading('Cargos de Liderança · Organização Individual (1 Pessoa)'));
    children.push(...renderOrgRoleBlocks(soloRoles));
  }

  // Cargos Futuros — Organização com Equipe (2+ Pessoas)
  const futureRoles = cv.futureTeamRoles || [];
  if (futureRoles.length > 0) {
    children.push(sectionHeading('Cargos Futuros · Organização com Equipe (2+ Pessoas)'));
    children.push(...renderOrgRoleBlocks(futureRoles));
  }

  // Projetos
  if (cv.projects.length > 0) {
    children.push(sectionHeading('Projetos de Engenharia, 3D & Gestão'));
    for (const prj of cv.projects) {
      children.push(
        new Paragraph({
          spacing: { before: 110, after: 30 },
          children: [
            new TextRun({
              text: prj.name,
              bold: true,
              size: 20,
              color: INK_DARK,
              font: 'Calibri',
            }),
            new TextRun({
              text: `  (${prj.category} · ${prj.period})`,
              size: 18,
              color: INK_MUTED,
              font: 'Calibri',
            }),
          ],
        }),
        new Paragraph({
          spacing: { after: 40 },
          children: [
            new TextRun({
              text: prj.summary,
              size: 19,
              color: INK_BODY,
              font: 'Calibri',
            }),
          ],
        }),
      );
      if (prj.technologies.length > 0) {
        children.push(
          new Paragraph({
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: 'Tecnologias: ',
                bold: true,
                size: 18,
                color: INK_DARK,
                font: 'Calibri',
              }),
              new TextRun({
                text: prj.technologies.join(' · '),
                size: 18,
                color: INK_MUTED,
                font: 'Calibri',
              }),
            ],
          }),
        );
      }
    }
  }

  // Formação Acadêmica
  if (cv.education.length > 0) {
    children.push(sectionHeading('Formação Acadêmica & Especializações'));
    for (const ed of cv.education) {
      children.push(
        new Paragraph({
          spacing: { before: 90, after: 25 },
          children: [
            new TextRun({
              text: ed.degree,
              bold: true,
              size: 20,
              color: INK_DARK,
              font: 'Calibri',
            }),
            new TextRun({
              text: `  ·  ${ed.period}`,
              size: 18,
              color: INK_MUTED,
              font: 'Calibri',
            }),
          ],
        }),
        new Paragraph({
          spacing: { after: ed.details ? 25 : 65 },
          children: [
            new TextRun({
              text: `${ed.institution} · ${ed.status}`,
              size: 19,
              color: ACCENT,
              font: 'Calibri',
            }),
          ],
        }),
      );
      if (ed.details) {
        children.push(
          new Paragraph({
            spacing: { after: 65 },
            children: [
              new TextRun({
                text: ed.details,
                size: 18,
                color: INK_BODY,
                font: 'Calibri',
              }),
            ],
          }),
        );
      }
    }
  }

  // Competências Técnicas
  if (cv.skillGroups.length > 0) {
    children.push(sectionHeading('Competências Técnicas & Ferramentas'));
    for (const sg of cv.skillGroups) {
      children.push(
        new Paragraph({
          spacing: { before: 40, after: 55 },
          children: [
            new TextRun({
              text: `${sg.category}: `,
              bold: true,
              size: 19,
              color: INK_DARK,
              font: 'Calibri',
            }),
            new TextRun({
              text: sg.items.join(' · '),
              size: 19,
              color: INK_BODY,
              font: 'Calibri',
            }),
          ],
        }),
      );
    }
  }

  // Marcos & Entregas
  if (cv.achievements.length > 0) {
    children.push(sectionHeading('Marcos, Certificações & Entregas Consolidadas'));
    for (const ach of cv.achievements) {
      children.push(
        bulletParagraph(`${ach.title} (${ach.issuer}, ${ach.year}) — ${ach.description}`),
      );
    }
  }

  // Idiomas
  if (cv.languages.length > 0) {
    children.push(
      sectionHeading('Idiomas'),
      new Paragraph({
        spacing: { after: 100 },
        children: [
          new TextRun({
            text: cv.languages.map((l) => `${l.language}: ${l.level}`).join('   ·   '),
            size: 19,
            color: INK_BODY,
            font: 'Calibri',
          }),
        ],
      }),
    );
  }

  // Matriz Quantitativa do Cronograma
  if (pillarMetrics.length > 0) {
    children.push(
      sectionHeading('Matriz Quantitativa do Cronograma (EAP)'),
      buildScheduleMatrixTable(pillarMetrics),
    );
  }

  return new Document({
    creator: cv.fullName,
    title: `Currículo Detalhado — ${cv.fullName}`,
    description: cv.headline,
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1080, // ~1.9cm
              right: 1080,
              bottom: 1080,
              left: 1080,
            },
          },
        },
        children,
      },
    ],
  });
}

export async function buildDetailedCurriculumDocxBuffer(
  cv: CurriculumData,
  pillarMetrics: PillarScheduleMetrics[] = [],
): Promise<Uint8Array> {
  const doc = buildDetailedCurriculumDocx(cv, pillarMetrics);
  return Packer.toBuffer(doc);
}

export async function downloadDetailedCurriculumDocx(
  cv: CurriculumData,
  pillarMetrics: PillarScheduleMetrics[] = [],
): Promise<void> {
  const doc = buildDetailedCurriculumDocx(cv, pillarMetrics);
  const blob = await Packer.toBlob(doc);
  const slug = cv.fullName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `curriculo-detalhado-${slug || 'mn'}.docx`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
