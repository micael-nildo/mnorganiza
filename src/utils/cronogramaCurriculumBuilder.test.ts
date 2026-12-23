import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeededWorkspace } from '../data/seedData';
import {
  buildDetailedCurriculumFromSchedule,
  formatCurriculumMarkdown,
  formatCurriculumPlainText,
} from './cronogramaCurriculumBuilder';
import { buildDetailedCurriculumPdf } from './curriculumPdf';
import { buildDetailedCurriculumDocxBuffer } from './curriculumDocx';

test('buildDetailedCurriculumFromSchedule synthesizes experiences, solo leadership, future team roles, projects, skills, education, and achievements from Cronograma', () => {
  const ws = createSeededWorkspace('ws-test', 'Teste');
  const report = buildDetailedCurriculumFromSchedule(ws);

  assert.equal(report.totalTasks, ws.tasks.length);
  assert.ok(report.totalTasks >= 40, 'should read all seeded Cronograma tasks');
  assert.ok(report.totalHours > 100, 'should estimate realistic schedule hours');
  assert.ok(report.pillarMetrics.length >= 4, 'should aggregate metrics across pillars');

  const { curriculum } = report;
  assert.ok(curriculum.summary.includes(String(report.totalTasks)));
  assert.ok(curriculum.experiences.length >= 5, 'should synthesize multiple organizational fronts');
  assert.ok(
    curriculum.experiences.some((e) => e.organization === 'Ímpeto Fórmula Racing (FSAE/FSG)'),
    'should use the renamed Formula team name',
  );
  assert.ok(
    curriculum.experiences.every((e) => !/Scuderia Apex Dynamics/i.test(e.organization)),
    'should not retain legacy Scuderia Apex Dynamics name',
  );
  assert.ok(
    curriculum.experiences.every((e) => !/engenheir/i.test(e.role)),
    'curriculum roles should never contain the word Engenheiro',
  );

  // Solo 1-person leadership & Future 2+ people roles
  assert.ok(
    (curriculum.soloLeadershipRoles || []).length >= 3,
    'should include solo leadership roles for a 1-person organization',
  );
  assert.ok(
    (curriculum.soloLeadershipRoles || []).every((r) => r.scope === 'solo' && !/engenheir/i.test(r.role)),
    'solo leadership roles should have scope=solo and never contain Engenheiro',
  );
  assert.ok(
    (curriculum.futureTeamRoles || []).length >= 3,
    'should include future roles for a multi-person organization (2+ people)',
  );
  assert.ok(
    (curriculum.futureTeamRoles || []).every((r) => r.scope === 'team_future' && !/engenheir/i.test(r.role)),
    'future team roles should have scope=team_future and never contain Engenheiro',
  );

  const wsWithLegacyRole = {
    ...ws,
    organizations: ws.organizations.map((o) =>
      o.id === 'org-2' ? { ...o, micaelRoles: ['Engenheiro de Sistemas', 'Líder de Propulsão'] } : o,
    ),
  };
  const sanitizedReport = buildDetailedCurriculumFromSchedule(wsWithLegacyRole);
  assert.ok(
    sanitizedReport.curriculum.experiences.every((e) => !/engenheir/i.test(e.role)),
    'legacy org roles with Engenheiro should be sanitized automatically in curriculum',
  );
  assert.ok(curriculum.projects.length >= 6, 'should synthesize detailed projects from subtopics');
  assert.ok(curriculum.skillGroups.length >= 4, 'should auto-extract categorized skills');
  assert.ok(curriculum.education.length >= 2, 'should include university and study schedule tracks');
  assert.ok(curriculum.achievements.length >= 4, 'should surface completed/advanced Cronograma milestones');
});

test('buildDetailedCurriculumFromSchedule supports filtering by selected Cronograma pillars', () => {
  const ws = createSeededWorkspace('ws-test', 'Teste');
  const engOnly = buildDetailedCurriculumFromSchedule(ws, {
    selectedPillars: ['Engenharia'],
  });

  assert.equal(engOnly.pillarMetrics.length, 1);
  assert.equal(engOnly.pillarMetrics[0].pillar, 'Engenharia');
  assert.ok(engOnly.curriculum.projects.every((p) => p.category.startsWith('Engenharia')));
  assert.ok(engOnly.curriculum.headline.includes('Engenharia'));
});

test('plain text, Markdown, A4 jsPDF, and Word (.docx) exporters include detailed Cronograma content and org roles', async () => {
  const ws = createSeededWorkspace('ws-test', 'Teste');
  const report = buildDetailedCurriculumFromSchedule(ws);

  const plain = formatCurriculumPlainText(report.curriculum, report.pillarMetrics);
  assert.ok(plain.includes('MATRIZ QUANTITATIVA DO CRONOGRAMA'));
  assert.ok(plain.includes('ORGANIZAÇÃO INDIVIDUAL (1 PESSOA)'));
  assert.ok(plain.includes('ORGANIZAÇÃO COM EQUIPE (2+ PESSOAS)'));

  const md = formatCurriculumMarkdown(report.curriculum, report.pillarMetrics);
  assert.ok(md.includes('## Matriz Quantitativa do Cronograma (EAP)'));
  assert.ok(md.includes('## Cargos de Liderança · Organização Individual (1 Pessoa)'));
  assert.ok(md.includes('## Cargos Futuros · Organização com Equipe (2+ Pessoas)'));
  assert.ok(md.includes('| Pilar | Entregas |'));

  const pdf = buildDetailedCurriculumPdf(report.curriculum, report.pillarMetrics);
  const out = pdf.output('arraybuffer');
  assert.ok(out.byteLength > 2000, 'PDF output should be a valid non-empty document');

  const docxBuf = await buildDetailedCurriculumDocxBuffer(report.curriculum, report.pillarMetrics);
  assert.ok(docxBuf.byteLength > 4000, 'DOCX output should be a valid non-empty Word document');
  // Standard OOXML .docx files are ZIP containers starting with "PK" (0x50, 0x4B)
  assert.equal(docxBuf[0], 0x50);
  assert.equal(docxBuf[1], 0x4b);
});
