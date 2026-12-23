import type {
  ChapterItem,
  CurriculumAchievement,
  CurriculumData,
  CurriculumEducation,
  CurriculumExperience,
  CurriculumOrgRole,
  CurriculumProject,
  CurriculumSkillGroup,
  EngineeringVehicle,
  ExternalCourse,
  OrganizationItem,
  PillarName,
  SubtaskItem,
  TaskItem,
  UniCourse,
  WorkspaceData,
} from '../types/platform';

export interface PillarScheduleMetrics {
  pillar: PillarName;
  taskCount: number;
  completedTasks: number;
  inProgressTasks: number;
  subtaskCount: number;
  completedSubtasks: number;
  avgProgressPct: number;
  totalEstimatedHours: number;
  startDate: string;
  endDate: string;
  subtopics: string[];
  deliverables: string[];
}

export interface CronogramaCurriculumReport {
  curriculum: CurriculumData;
  pillarMetrics: PillarScheduleMetrics[];
  totalTasks: number;
  completedTasks: number;
  totalSubtasks: number;
  completedSubtasks: number;
  totalHours: number;
  overallProgressPct: number;
  dateSpanLabel: string;
  availablePillars: string[];
}

export interface BuildCurriculumOptions {
  selectedPillars?: string[];
  includeScheduleAppendix?: boolean;
  baseIdentity?: Partial<
    Pick<
      CurriculumData,
      'fullName' | 'location' | 'email' | 'phone' | 'linkedinUrl' | 'githubUrl' | 'portfolioUrl' | 'languages'
    >
  >;
}

const MONTH_PT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

const SKILL_KEYWORD_CATALOG: Array<{ category: string; pattern: RegExp; label: string }> = [
  // Engenharia Aeroespacial & Aeronáutica
  { category: 'Engenharia Aeroespacial & Aeronáutica', pattern: /\bxflr5\b/i, label: 'XFLR5 (Polares Cl/Cd & Estabilidade)' },
  { category: 'Engenharia Aeroespacial & Aeronáutica', pattern: /\bopenrocket\b/i, label: 'OpenRocket (Estabilidade & Trajetória)' },
  { category: 'Engenharia Aeroespacial & Aeronáutica', pattern: /\bhalfcatsim\b/i, label: 'HalfCatSim (Propulsão Bipropelente)' },
  { category: 'Engenharia Aeroespacial & Aeronáutica', pattern: /\bnasa\s*gmat\b|\bgmat\b/i, label: 'NASA GMAT (Simulação Orbital LEO)' },
  { category: 'Engenharia Aeroespacial & Aeronáutica', pattern: /\bcds\s*cal\s*poly\b|\bcubesat\b|\bsatélite\b/i, label: 'Arquitetura CubeSat (CDS Cal Poly)' },
  { category: 'Engenharia Aeroespacial & Aeronáutica', pattern: /\bsatnogs\b|\bflatsat\b|\btvac\b|\bpc\/104\b/i, label: 'FlatSat, TVAC & Estação Solo SatNOGS' },
  { category: 'Engenharia Aeroespacial & Aeronáutica', pattern: /\boxygen-clean\b|\bhidrostátic|cold flow|hot fire|meop/i, label: 'Ensaios Propulsivos (Oxygen-Clean, Hidrostático 1,5× MEOP, Cold/Hot Fire)' },
  { category: 'Engenharia Aeroespacial & Aeronáutica', pattern: /\bclark-y\b|\bcg\s*25%|w\/s|balsa|aerodinâmic/i, label: 'Dimensionamento Aerodinâmico & Estruturas RC' },

  // Engenharia Mecânica, Veicular, CAD & Simulação
  { category: 'Engenharia Mecânica, Veicular & CAD/CAE', pattern: /\bfreecad\b|\bcad\b/i, label: 'Modelagem CAD 3D (FreeCAD / Fusion 360)' },
  { category: 'Engenharia Mecânica, Veicular & CAD/CAE', pattern: /\bfea\b|\bansys\b|rigidez torcional/i, label: 'Análise Estrutural por Elementos Finitos (FEA / ANSYS)' },
  { category: 'Engenharia Mecânica, Veicular & CAD/CAE', pattern: /\bcfd\b|downforce|arrasto/i, label: 'Aerodinâmica Computacional (CFD) & Downforce' },
  { category: 'Engenharia Mecânica, Veicular & CAD/CAE', pattern: /\blap time\b|\bfsg\b|\bfsae\b|scrutineering|tilt/i, label: 'Dinâmica Veicular (FSAE/FSG, Lap Time & Scrutineering)' },
  { category: 'Engenharia Mecânica, Veicular & CAD/CAE', pattern: /\btig\b|\bcnc\b|usinagem|gabarito|chassi/i, label: 'Fabricação Mecânica (Chassi Tubular, Solda TIG & CNC)' },
  { category: 'Engenharia Mecânica, Veicular & CAD/CAE', pattern: /\brake\b|\btrail\b|\bsag\b|dinamômetro/i, label: 'Geometria de Suspensão & Ensaios em Dinamômetro' },
  { category: 'Engenharia Mecânica, Veicular & CAD/CAE', pattern: /\bbom\b/i, label: 'Engenharia de BOM Técnica & Auditoria de Custos' },

  // 3D, Arquitetura, Jogos & Audiovisual
  { category: 'Arquitetura 3D, Arte Digital & Audiovisual', pattern: /\bblender\b|\barchimesh\b|\bcycles\b/i, label: 'Blender 3D, Archimesh & Render Cycles 4K' },
  { category: 'Arquitetura 3D, Arte Digital & Audiovisual', pattern: /\blibrecad\b|\bdxf\b|planta/i, label: 'Desenho Técnico 2D & Plantas DXF (LibreCAD)' },
  { category: 'Arquitetura 3D, Arte Digital & Audiovisual', pattern: /\bnbr\s*9050\b|zoneamento/i, label: 'Zoneamento Arquitetônico & Acessibilidade NBR 9050' },
  { category: 'Arquitetura 3D, Arte Digital & Audiovisual', pattern: /\bpbr\b|\blookdev\b|\bglb\b|webgl/i, label: 'Materiais PBR, Lookdev & Exportação WebGL/GLB' },
  { category: 'Arquitetura 3D, Arte Digital & Audiovisual', pattern: /\brigging\b|\bblocking\b|retopologia|escultura|animação/i, label: 'Pipeline de Personagens & Animação 3D (Escultura, Rigging, Blocking, Polish)' },
  { category: 'Arquitetura 3D, Arte Digital & Audiovisual', pattern: /\bgreybox\b|\bvertical slice\b|level design/i, label: 'Game Development (Level Design Greybox → Vertical Slice)' },
  { category: 'Arquitetura 3D, Arte Digital & Audiovisual', pattern: /\bdavinci resolve\b|\bvfx\b|compositing|color grading/i, label: 'VFX Compositing & Color Grading (DaVinci Resolve)' },
  { category: 'Arquitetura 3D, Arte Digital & Audiovisual', pattern: /\byoutube\b|\bshorts\b|\breels\b|showreel/i, label: 'Produção Audiovisual Multiplataforma & Showreel' },

  // Gestão de Projetos, Negócios & Finanças
  { category: 'Gestão de Projetos, Negócios & Finanças', pattern: /\bokrs?\b|\btimeboxing\b|eap|cronograma/i, label: 'Gestão EAP, OKRs, Timeboxing & Planejamento Estratégico' },
  { category: 'Gestão de Projetos, Negócios & Finanças', pattern: /\bcrm\b|prospecção|b2b|contratos 50\/50|pacotes produtizados/i, label: 'Estruturação Comercial, CRM B2B & Contratos 50/50' },
  { category: 'Gestão de Projetos, Negócios & Finanças', pattern: /\bdre\b|centros de custo|50\/30\/20|reserva de emergência/i, label: 'Controladoria, DRE Mensal, Centros de Custo & Orçamento 50/30/20' },
  { category: 'Gestão de Projetos, Negócios & Finanças', pattern: /\bcmv\b|matriz bcg|cardápio|anvisa|rdc\s*216/i, label: 'Engenharia de Cardápio (Matriz BCG), CMV (<35%) & POPs ANVISA RDC 216' },
  { category: 'Gestão de Projetos, Negócios & Finanças', pattern: /\bturnover\b|precificação dinâmica|aluguel/i, label: 'Operações de Hospedagem, Precificação Dinâmica & Protocolo Turnover 45m' },

  // Métodos de Estudo, Ciência & Alta Performance
  { category: 'Sistemas de Aprendizagem, Ciência & Produtividade', pattern: /\bfsrs\b|image occlusion|repetição espaçada/i, label: 'Algoritmo FSRS (Retenção 90%) & Image Occlusion' },
  { category: 'Sistemas de Aprendizagem, Ciência & Produtividade', pattern: /\bobsidian\b|\bcornell\b|\bfeynman\b|\blatex\b/i, label: 'Gestão do Conhecimento (Obsidian, Cornell/Feynman & LaTeX)' },
  { category: 'Sistemas de Aprendizagem, Ciência & Produtividade', pattern: /\benem\b|redação|concursos|simulados/i, label: 'Análise Quantitativa de Desempenho, Simulados & Caderno de Erros' },
  { category: 'Sistemas de Aprendizagem, Ciência & Produtividade', pattern: /\bmifflin-st jeor\b|\btaco\b|meal prep|zona 2/i, label: 'Modelagem Nutricional (Mifflin-St Jeor / TACO) & Periodização Física' },
];

const CREATIVE_ORG_NAMES: Record<string, string> = {
  'Empresa MN · Estúdio 3D': 'Estúdio Prisma 3D & Negócios Integrados',
  'MN Studio 3D & Criativo': 'Estúdio Prisma 3D & Criativo',
  'Equipe Foguete': 'Equipe Astra Propulsão Aeroespacial',
  'Equipe Foguetemodelismo Mojave': 'Equipe Astra Propulsão Aeroespacial',
  'Equipe Carro': 'Ímpeto Fórmula Racing (FSAE/FSG)',
  'Scuderia Apex Dynamics': 'Ímpeto Fórmula Racing (FSAE/FSG)',
  'Scuderia Apex Dynamics (FSAE/FSG)': 'Ímpeto Fórmula Racing (FSAE/FSG)',
  'Equipe Aeronave RC': 'AeroVértice Racing Team (AeroDesign RC)',
  'Laboratório CubeSat': 'Núcleo Orbital Aurora (CubeSat 1U/3U)',
  'Universidade & Preparação Provas/ENEM': 'Programa de Formação Técnica & Alta Performance Acadêmica',
  'MN Pessoal': 'MN Organiza · Gestão Pessoal, Arquitetura & Produtividade',
};

function sanitizeText(text: string): string {
  return String(text || '')
    .replace(/\bmojave\s+sphinx\b/gi, 'Astra-X')
    .replace(/\bmojave\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function sanitizeCurriculumRole(role: string): string {
  return sanitizeText(role)
    .replace(/\bengenheir[oa]\s+chefe\b/gi, 'Coordenador Técnico')
    .replace(/\bengenheir[oa]\s+líder\b/gi, 'Líder Técnico')
    .replace(/\bengenheir[oa]s?\b/gi, 'Projetista')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function formatIsoMonthYearPt(dateIso: string): string {
  if (!dateIso || !/^\d{4}-\d{2}/.test(dateIso)) return '';
  const [y, m] = dateIso.split('-').map(Number);
  const mon = MONTH_PT[(m || 1) - 1] || 'Jan';
  return `${mon}/${y}`;
}

export function formatPeriodRange(startIso: string, endIso: string): string {
  const s = formatIsoMonthYearPt(startIso);
  const e = formatIsoMonthYearPt(endIso);
  if (!s && !e) return '2026 – 2027';
  if (!e || s === e) return s || e;
  return `${s} – ${e}`;
}

function estimateTaskHours(task: TaskItem): number {
  const parseTime = (hhmm: string) => {
    const [h, m] = (hhmm || '08:00').split(':').map(Number);
    return (Number.isFinite(h) ? h : 8) + (Number.isFinite(m) ? m : 0) / 60;
  };
  const dailyH = Math.max(0.5, Math.min(8, parseTime(task.endTime) - parseTime(task.startTime)));
  const start = new Date(`${task.startDate}T00:00:00`);
  const end = new Date(`${task.endDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return Math.round(dailyH * 5);
  const diffDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 1);
  // Realistic dedicated effort (~2.5 sessions per week for multi-week schedule blocks)
  const sessions = diffDays <= 7 ? Math.min(diffDays, 4) : Math.max(4, Math.round((diffDays / 7) * 2.5));
  return Math.round(sessions * dailyH);
}

function extractTechnologiesFromText(corpus: string, fallback: string[]): string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  for (const item of SKILL_KEYWORD_CATALOG) {
    if (item.pattern.test(corpus)) {
      const shortName = item.label.split('(')[0].trim();
      if (!seen.has(shortName.toLowerCase())) {
        seen.add(shortName.toLowerCase());
        found.push(shortName);
      }
    }
    if (found.length >= 6) break;
  }
  if (found.length === 0) return fallback.slice(0, 4);
  return found;
}

function resolveRoleForOrg(orgName: string, pillar: string, subtopics: string[]): string {
  const lower = `${orgName} ${subtopics.join(' ')}`.toLowerCase();
  if (lower.includes('foguete') || lower.includes('propulsão')) return 'Líder de Propulsão & Sistemas Aeroespaciais';
  if (lower.includes('aeronave') || lower.includes('rc')) return 'Coordenador de Aerodinâmica & Estruturas RC';
  if (lower.includes('carro') || lower.includes('fsae') || lower.includes('fórmula') || lower.includes('formula') || lower.includes('ímpeto') || lower.includes('impeto')) return 'Projetista de Chassi, Aerodinâmica & Simulação Veicular';
  if (lower.includes('cubesat') || lower.includes('satélite') || lower.includes('orbital')) return 'Pesquisador & Projetista de Sistemas Espaciais (CubeSat)';
  if (lower.includes('moto')) return 'Projetista de Dinâmica & Chassi Protótipo';
  if (lower.includes('estúdio') || lower.includes('prisma') || pillar === 'Gestão') {
    return 'Fundador, Diretor Técnico 3D & Gestor de Operações';
  }
  if (pillar === 'Artes') return 'Diretor de Arte 3D, Animação, Jogos & VFX';
  if (pillar === 'Estudo') return 'Pesquisador & Especialista em Métodos de Alta Performance';
  if (pillar === 'Planejamento') return 'Arquiteto de Sistemas de Gestão Pessoal & Projetos';
  return `Líder de Projetos · ${pillar}`;
}

function resolveLocationForPillar(pillar: string, orgName: string): string {
  if (/foguete|aeronave|carro|moto|satélite|engenharia/i.test(`${pillar} ${orgName}`)) {
    return 'Laboratório / Oficina de Prototipagem';
  }
  if (pillar === 'Gestão' || pillar === 'Artes') return 'Remoto / Estúdio 3D';
  if (pillar === 'Estudo') return 'Brasil · Programa Intensivo';
  return 'Brasil · Híbrido';
}

export function buildDefaultSoloLeadershipRoles(
  pillarMetrics: PillarScheduleMetrics[] = [],
  tasks: TaskItem[] = [],
): CurriculumOrgRole[] {
  const gestao = pillarMetrics.find((p) => p.pillar === 'Gestão');
  const artes = pillarMetrics.find((p) => p.pillar === 'Artes');
  const planejamento = pillarMetrics.find((p) => p.pillar === 'Planejamento');
  const totalTasks = tasks.length;

  const roles: CurriculumOrgRole[] = [
    {
      id: 'solo-role-1',
      role: sanitizeCurriculumRole('Fundador & Diretor Executivo (Solo)'),
      organization: 'Estúdio Prisma 3D & Negócios Integrados',
      scope: 'solo',
      teamSizeLabel: 'Organização de 1 pessoa (Solo)',
      area: 'Direção Comercial, CRM B2B, Finanças & Entrega 3D',
      horizon: 'Atuação Atual · Liderança Individual',
      responsibilities: [
        gestao
          ? `Liderança integral de ponta a ponta em ${gestao.taskCount} frentes de gestão (${gestao.subtopics.slice(0, 4).join(', ')}), unindo estratégia comercial, precificação e controle financeiro (DRE).`
          : 'Liderança integral de ponta a ponta da operação individual: prospecção B2B (CRM), precificação produtizada, contratos 50/50 e fechamento financeiro (DRE).',
        'Tomada de decisão autônoma sobre escopo, prazos, relacionamento direto com clientes e entrega técnica completa sem equipe intermediária.',
      ],
    },
    {
      id: 'solo-role-2',
      role: sanitizeCurriculumRole('Diretor Criativo & Líder de Produto Solo'),
      organization: 'MN Organiza · Estúdio Independente 3D, Jogos & Sistemas',
      scope: 'solo',
      teamSizeLabel: 'Organização de 1 pessoa (Solo)',
      area: 'Pipeline 3D, Animação, Jogos & Arquitetura de Rotina',
      horizon: 'Atuação Atual · Liderança Individual',
      responsibilities: [
        artes
          ? `Condução autônoma de ${artes.taskCount} entregas criativas (${artes.subtopics.slice(0, 4).join(', ')}), cobrindo conceito, modelagem, animação, prototipagem de jogos e publicação.`
          : 'Condução autônoma do pipeline criativo (ilustração, modelagem 3D, animação e jogos) desde a concepção até a publicação final.',
        planejamento && totalTasks > 0
          ? `Arquitetura pessoal de governança em EAP (${totalTasks} entregas estruturadas, OKRs e timeboxing), garantindo disciplina executiva em operação de 1 pessoa.`
          : 'Arquitetura pessoal de governança em EAP, metas OKR e controle de prazos com disciplina executiva em operação individual.',
      ],
    },
    {
      id: 'solo-role-3',
      role: sanitizeCurriculumRole('Gestor Geral & Operador Solo'),
      organization: 'Operações Próprias · Hospedagem & Gastronomia',
      scope: 'solo',
      teamSizeLabel: 'Organização de 1 pessoa (Solo)',
      area: 'Operações Diárias, Precificação Dinâmica & CMV',
      horizon: 'Atuação Atual · Liderança Individual',
      responsibilities: [
        'Administração completa de custos (fichas técnicas e CMV), precificação dinâmica, compras, protocolo operacional de turnover 45 min e fluxo de caixa diário.',
        'Documentação e padronização de rotinas individuais prontas para escalar com novos integrantes no futuro.',
      ],
    },
  ];

  return roles;
}

export function buildDefaultFutureTeamRoles(
  pillarMetrics: PillarScheduleMetrics[] = [],
  tasks: TaskItem[] = [],
): CurriculumOrgRole[] {
  const eng = pillarMetrics.find((p) => p.pillar === 'Engenharia');
  const engSubs = eng?.subtopics.filter((s) => !/encerramento/i.test(s)).slice(0, 5) || [];
  const totalTasks = tasks.length;

  const roles: CurriculumOrgRole[] = [
    {
      id: 'future-role-1',
      role: sanitizeCurriculumRole('Coordenador de Projetos & Líder de Equipe Técnica'),
      organization: 'Equipes Multidisciplinares Aeroespaciais e Veiculares',
      scope: 'team_future',
      teamSizeLabel: 'Organização com 2+ pessoas (Equipe)',
      area: engSubs.length > 0 ? engSubs.join(', ') : 'Foguete, Fórmula, Aeronave RC, CubeSat & Moto',
      horizon: 'Cargo Futuro · Expansão de Equipe',
      responsibilities: [
        eng
          ? `Coordenação de times multidisciplinares sobre o roadmap técnico (${eng.taskCount} frentes em EAP), dividindo entregas entre CAD, simulação, fabricação e testes.`
          : 'Coordenação de times multidisciplinares dividindo entregas técnicas entre modelagem CAD, simulação, fabricação e ensaios de campo.',
        'Gestão de cronograma integrado, revisão técnica de entregáveis, controle compartilhado de BOM e alinhamento de metas entre integrantes.',
      ],
    },
    {
      id: 'future-role-2',
      role: sanitizeCurriculumRole('Diretor Técnico & Líder de Pipeline 3D / Jogos'),
      organization: 'Estúdio Prisma 3D (Estrutura com Colaboradores)',
      scope: 'team_future',
      teamSizeLabel: 'Organização com 2+ pessoas (Equipe)',
      area: 'Direção 3D, Animação, VFX & Produção de Jogos',
      horizon: 'Cargo Futuro · Escala Comercial',
      responsibilities: [
        'Liderança de modeladores 3D, animadores e freelancers com padronização de assets, rigging, iluminação e revisões de qualidade.',
        'Planejamento de sprints criativos para múltiplos clientes B2B simultâneos, garantindo previsibilidade de prazo e margem saudável.',
      ],
    },
    {
      id: 'future-role-3',
      role: sanitizeCurriculumRole('Gerente de Operações, PMO & Estratégia Financeira'),
      organization: 'Empresa de Serviços Técnicos e Operações Escaláveis',
      scope: 'team_future',
      teamSizeLabel: 'Organização com 2+ pessoas (Equipe)',
      area: 'PMO, Comercial B2B, Governança OKR & DRE',
      horizon: 'Cargo Futuro · Crescimento Organizacional',
      responsibilities: [
        totalTasks > 0
          ? `Implantação de cultura PMO baseada em EAP (${totalTasks} frentes estruturadas como referência), rituais semanais de acompanhamento e indicadores claros por responsável.`
          : 'Implantação de cultura PMO baseada em EAP, rituais semanais de acompanhamento e indicadores claros por responsável.',
        'Formação e gestão de equipe comercial e operacional, delegação de processos padronizados, controle de CMV e governança mensal de DRE.',
      ],
    },
    {
      id: 'future-role-4',
      role: sanitizeCurriculumRole('Líder de Pesquisa, Prototipagem & Inovação (P&D)'),
      organization: 'Núcleo Técnico de Prototipagem e Simulação',
      scope: 'team_future',
      teamSizeLabel: 'Organização com 2+ pessoas (Equipe)',
      area: 'P&D, Validação Experimental & Mentoria Técnica',
      horizon: 'Cargo Futuro · Consolidação Técnica',
      responsibilities: [
        'Condução de ciclos de pesquisa aplicada, planejamento de campanhas experimentais em bancada/pista e gestão de lições aprendidas.',
        'Mentoria técnica de novos projetistas em CAD, simulações estruturais/aerodinâmicas e documentação de projetos complexos.',
      ],
    },
  ];

  return roles;
}

export function buildDetailedCurriculumFromSchedule(
  workspace: Pick<
    WorkspaceData,
    | 'tasks'
    | 'subtasks'
    | 'chapters'
    | 'organizations'
    | 'vehicles'
    | 'uniCourses'
    | 'externalCourses'
    | 'curriculum'
  >,
  options: BuildCurriculumOptions = {},
): CronogramaCurriculumReport {
  const allTasks = Array.isArray(workspace.tasks) ? workspace.tasks : [];
  const allSubtasks = Array.isArray(workspace.subtasks) ? workspace.subtasks : [];
  const allOrgs = Array.isArray(workspace.organizations) ? workspace.organizations : [];
  const allVehicles = Array.isArray(workspace.vehicles) ? workspace.vehicles : [];
  const allUniCourses = Array.isArray(workspace.uniCourses) ? workspace.uniCourses : [];
  const allExternalCourses = Array.isArray(workspace.externalCourses) ? workspace.externalCourses : [];

  const availablePillars = Array.from(new Set(allTasks.map((t) => t.pillar).filter(Boolean)));
  const selectedSet =
    options.selectedPillars && options.selectedPillars.length > 0
      ? new Set(options.selectedPillars)
      : null;

  const tasks = selectedSet ? allTasks.filter((t) => selectedSet.has(t.pillar)) : allTasks;
  const taskIdSet = new Set(tasks.map((t) => t.id));
  const subtasks = allSubtasks.filter((s) => taskIdSet.has(s.taskId));
  const subtasksByTask = new Map<string, SubtaskItem[]>();
  for (const s of subtasks) {
    const arr = subtasksByTask.get(s.taskId) || [];
    arr.push(s);
    subtasksByTask.set(s.taskId, arr);
  }

  // 1. Pillar-level quantitative metrics from Cronograma
  const pillarGroups = new Map<string, TaskItem[]>();
  for (const t of tasks) {
    const arr = pillarGroups.get(t.pillar) || [];
    arr.push(t);
    pillarGroups.set(t.pillar, arr);
  }

  const pillarMetrics: PillarScheduleMetrics[] = Array.from(pillarGroups.entries()).map(([pillar, pTasks]) => {
    let completedTasks = 0;
    let inProgressTasks = 0;
    let progressSum = 0;
    let totalEstimatedHours = 0;
    let subtaskCount = 0;
    let completedSubtasks = 0;
    let minStart = '';
    let maxEnd = '';
    const subtopicSet = new Set<string>();
    const deliverableSet = new Set<string>();

    for (const t of pTasks) {
      if (t.status === 'Concluído' || t.progress >= 100) completedTasks += 1;
      else if (t.status === 'Em andamento' || t.status === 'Em revisão') inProgressTasks += 1;
      progressSum += Number(t.progress) || 0;
      totalEstimatedHours += estimateTaskHours(t);
      if (t.subtopic) subtopicSet.add(sanitizeText(t.subtopic));
      if (t.deliverableCode) deliverableSet.add(t.deliverableCode);
      if (t.startDate && (!minStart || t.startDate < minStart)) minStart = t.startDate;
      if (t.endDate && (!maxEnd || t.endDate > maxEnd)) maxEnd = t.endDate;

      const subs = subtasksByTask.get(t.id) || [];
      subtaskCount += subs.length;
      completedSubtasks += subs.filter((s) => s.isCompleted).length;
    }

    return {
      pillar,
      taskCount: pTasks.length,
      completedTasks,
      inProgressTasks,
      subtaskCount,
      completedSubtasks,
      avgProgressPct: pTasks.length > 0 ? Math.round(progressSum / pTasks.length) : 0,
      totalEstimatedHours,
      startDate: minStart,
      endDate: maxEnd,
      subtopics: Array.from(subtopicSet),
      deliverables: Array.from(deliverableSet),
    };
  });

  const totalTasks = tasks.length;
  const completedTasks = pillarMetrics.reduce((s, p) => s + p.completedTasks, 0);
  const totalSubtasks = subtasks.length;
  const completedSubtasks = subtasks.filter((s) => s.isCompleted).length;
  const totalHours = pillarMetrics.reduce((s, p) => s + p.totalEstimatedHours, 0);
  const overallProgressPct =
    totalTasks > 0 ? Math.round(tasks.reduce((s, t) => s + (Number(t.progress) || 0), 0) / totalTasks) : 0;

  const globalStart = tasks.reduce((min, t) => (t.startDate && (!min || t.startDate < min) ? t.startDate : min), '');
  const globalEnd = tasks.reduce((max, t) => (t.endDate && (!max || t.endDate > max) ? t.endDate : max), '');
  const dateSpanLabel = formatPeriodRange(globalStart, globalEnd);

  // 2. Build Detailed Experiences grouped by Organization / Strategic Frontline in Cronograma
  const orgBuckets = new Map<
    string,
    {
      rawOrg: string;
      displayOrg: string;
      pillar: string;
      tasks: TaskItem[];
      linkedOrg?: OrganizationItem;
    }
  >();

  for (const t of tasks) {
    const rawOrg =
      t.organizationName?.trim() ||
      (t.subtopic ? `${t.pillar} · ${t.subtopic}` : `Frente ${t.pillar}`);
    // Split Moto or specific vehicle engineering subtopics cleanly if grouped under generic org
    let bucketKey = rawOrg;
    if (t.pillar === 'Engenharia' && t.subtopic) {
      if (/moto/i.test(t.subtopic)) bucketKey = 'Vetor MotoLab Engineering (Moto)';
      else if (/satélite|cubesat/i.test(t.subtopic)) bucketKey = 'Laboratório CubeSat';
      else if (/foguete/i.test(t.subtopic)) bucketKey = 'Equipe Foguete';
      else if (/carro/i.test(t.subtopic)) bucketKey = 'Equipe Carro';
      else if (/aeronave/i.test(t.subtopic)) bucketKey = 'Equipe Aeronave RC';
    } else if (t.pillar === 'Artes') {
      bucketKey = 'Estúdio Prisma 3D · Artes, Animação, Jogos & VFX';
    }

    const displayOrg = sanitizeText(CREATIVE_ORG_NAMES[bucketKey] || bucketKey);
    const matchedOrg = allOrgs.find(
      (o) =>
        o.name.toLowerCase() === rawOrg.toLowerCase() ||
        sanitizeText(CREATIVE_ORG_NAMES[o.name] || o.name).toLowerCase() === displayOrg.toLowerCase(),
    );

    const existing = orgBuckets.get(displayOrg);
    if (existing) {
      existing.tasks.push(t);
    } else {
      orgBuckets.set(displayOrg, {
        rawOrg: bucketKey,
        displayOrg,
        pillar: t.pillar,
        tasks: [t],
        linkedOrg: matchedOrg,
      });
    }
  }

  const PRIORITY_PILLAR_WEIGHT: Record<string, number> = {
    Engenharia: 1,
    Gestão: 2,
    Artes: 3,
    Equipe: 4,
    Estudo: 5,
    Planejamento: 6,
  };

  const experiences: CurriculumExperience[] = Array.from(orgBuckets.values())
    .sort((a, b) => {
      const wa = PRIORITY_PILLAR_WEIGHT[a.pillar] ?? 9;
      const wb = PRIORITY_PILLAR_WEIGHT[b.pillar] ?? 9;
      if (wa !== wb) return wa - wb;
      return b.tasks.length - a.tasks.length;
    })
    .map((bucket, idx) => {
      const sortedTasks = [...bucket.tasks].sort((a, b) => {
        if (b.progress !== a.progress) return b.progress - a.progress;
        return a.eapCode.localeCompare(b.eapCode);
      });
      const minStart = sortedTasks.reduce(
        (m, t) => (t.startDate && (!m || t.startDate < m) ? t.startDate : m),
        '',
      );
      const maxEnd = sortedTasks.reduce(
        (m, t) => (t.endDate && (!m || t.endDate > m) ? t.endDate : m),
        '',
      );
      const subtopics = Array.from(new Set(sortedTasks.map((t) => sanitizeText(t.subtopic)).filter(Boolean)));
      const doneCount = sortedTasks.filter((t) => t.status === 'Concluído' || t.progress >= 100).length;
      const avgProg = Math.round(
        sortedTasks.reduce((s, t) => s + (Number(t.progress) || 0), 0) / Math.max(1, sortedTasks.length),
      );
      const bucketSubs = sortedTasks.flatMap((t) => subtasksByTask.get(t.id) || []);
      const doneSubs = bucketSubs.filter((s) => s.isCompleted);

      const highlights: string[] = [];

      // Highlight 1: Quantitative executive scope from Cronograma
      const bucketHours = sortedTasks.reduce((s, t) => s + estimateTaskHours(t), 0);
      const deliveryClause =
        doneCount > 0
          ? `${doneCount} ${doneCount === 1 ? 'entrega concluída' : 'entregas concluídas'}`
          : `execução estruturada (~${bucketHours.toLocaleString('pt-BR')}h planejadas)`;
      const subClause =
        bucketSubs.length > 0
          ? `, ${doneSubs.length}/${bucketSubs.length} subtarefas técnicas finalizadas`
          : '';
      highlights.push(
        `Gestão e execução de ${sortedTasks.length} ${sortedTasks.length === 1 ? 'frente estruturada' : 'frentes estruturadas'} no cronograma (${subtopics.slice(0, 4).join(', ')}), com ${deliveryClause}${subClause} e avanço médio de ${avgProg}%.`,
      );

      // Highlights 2..4: Concrete Cronograma tasks + deliverables
      for (const t of sortedTasks.slice(0, 3)) {
        const tSubs = (subtasksByTask.get(t.id) || []).slice(0, 2);
        const subSuffix =
          tSubs.length > 0
            ? ` — marcos técnicos: ${tSubs.map((s) => sanitizeText(s.title)).join('; ')}.`
            : '.';
        const deliv = t.deliverableCode ? ` [${t.deliverableCode}]` : '';
        highlights.push(
          `${sanitizeText(t.title)}${deliv} (${t.status}, ${t.progress}%)${subSuffix}`,
        );
      }

      if (bucket.linkedOrg?.responsibilities) {
        highlights.push(sanitizeText(bucket.linkedOrg.responsibilities));
      }

      const role = sanitizeCurriculumRole(
        bucket.linkedOrg?.micaelRoles?.length
          ? bucket.linkedOrg.micaelRoles.slice(0, 2).join(' & ')
          : resolveRoleForOrg(bucket.displayOrg, bucket.pillar, subtopics),
      );

      return {
        id: `exp-crono-${idx + 1}`,
        organization: bucket.displayOrg,
        role,
        area: subtopics.slice(0, 3).join(' · ') || bucket.pillar,
        period: formatPeriodRange(minStart, maxEnd),
        location: bucket.linkedOrg?.orgType || resolveLocationForPillar(bucket.pillar, bucket.displayOrg),
        linkedOrgId: bucket.linkedOrg?.id,
        highlights,
      };
    });

  // 3. Build Detailed Projects grouped by Cronograma Subtopic (each distinct project / initiative)
  const subtopicBuckets = new Map<string, { pillar: string; subtopic: string; tasks: TaskItem[] }>();
  for (const t of tasks) {
    const sub = sanitizeText(t.subtopic || t.title);
    if (!sub || /encerramento/i.test(sub)) continue;
    const key = `${t.pillar}::${sub}`;
    const existing = subtopicBuckets.get(key);
    if (existing) existing.tasks.push(t);
    else subtopicBuckets.set(key, { pillar: t.pillar, subtopic: sub, tasks: [t] });
  }

  const projects: CurriculumProject[] = Array.from(subtopicBuckets.values())
    .sort((a, b) => {
      const wa = PRIORITY_PILLAR_WEIGHT[a.pillar] ?? 9;
      const wb = PRIORITY_PILLAR_WEIGHT[b.pillar] ?? 9;
      if (wa !== wb) return wa - wb;
      return b.tasks.length - a.tasks.length;
    })
    .slice(0, 12)
    .map((group, idx) => {
      const gTasks = [...group.tasks].sort((a, b) => a.eapCode.localeCompare(b.eapCode));
      const minStart = gTasks.reduce((m, t) => (t.startDate && (!m || t.startDate < m) ? t.startDate : m), '');
      const maxEnd = gTasks.reduce((m, t) => (t.endDate && (!m || t.endDate > m) ? t.endDate : m), '');
      const avgProg = Math.round(
        gTasks.reduce((s, t) => s + (Number(t.progress) || 0), 0) / Math.max(1, gTasks.length),
      );
      const gSubs = gTasks.flatMap((t) => subtasksByTask.get(t.id) || []);
      const deliverables = gTasks.map((t) => t.deliverableCode).filter(Boolean);
      const corpus = [
        group.subtopic,
        ...gTasks.map((t) => `${t.title} ${t.description} ${(t.tags || []).join(' ')}`),
        ...gSubs.map((s) => s.title),
      ].join(' ');

      const matchedVehicle: EngineeringVehicle | undefined = allVehicles.find(
        (v) =>
          v.name.toLowerCase().includes(group.subtopic.toLowerCase()) ||
          group.subtopic.toLowerCase().includes(v.name.toLowerCase()),
      );

      const mainTitles = gTasks.slice(0, 3).map((t) => sanitizeText(t.title));
      const summaryParts = [
        matchedVehicle ? `${sanitizeText(matchedVehicle.subtitle)}.` : '',
        `Escopo no cronograma (${gTasks.length} entregas EAP, ${avgProg}% de avanço${gSubs.length > 0 ? `, ${gSubs.filter((s) => s.isCompleted).length}/${gSubs.length} subtarefas concluídas` : ''}): ${mainTitles.join('; ')}.`,
        deliverables.length > 0 ? `Entregáveis rastreados: ${deliverables.slice(0, 4).join(', ')}.` : '',
      ].filter(Boolean);

      const folderUrl = gTasks.find((t) => t.folderUrl && t.folderUrl.startsWith('http'))?.folderUrl;

      return {
        id: `prj-crono-${idx + 1}`,
        name: matchedVehicle ? sanitizeText(`${matchedVehicle.name} — ${group.subtopic}`) : group.subtopic,
        category: `${group.pillar} · ${gTasks.length} entrega${gTasks.length > 1 ? 's' : ''}`,
        period: formatPeriodRange(minStart, maxEnd),
        summary: summaryParts.join(' '),
        technologies: extractTechnologiesFromText(corpus, [group.pillar, group.subtopic]),
        folderUrl,
      };
    });

  // 4. Education enriched from Cronograma 'Estudo' pillar + UniCourses + ExternalCourses
  const studyTasks = allTasks.filter((t) => t.pillar === 'Estudo');
  const education: CurriculumEducation[] = [];

  if (allUniCourses.length > 0) {
    const courseNames = allUniCourses.slice(0, 5).map((u) => u.name);
    const avgGrade =
      allUniCourses.reduce((s, u) => s + (Number(u.grade) || 0), 0) / Math.max(1, allUniCourses.length);
    education.push({
      id: 'edu-crono-uni',
      institution: 'Graduação em Engenharia & Sistemas',
      degree: 'Bacharelado em Engenharia (Ênfase Aeroespacial, Mecânica & Sistemas)',
      period: 'Em andamento',
      status: `Cursando · Média ${avgGrade.toFixed(1)}`,
      details: `Disciplinas e projetos integradores: ${courseNames.join(', ')}.`,
    });
  } else {
    education.push({
      id: 'edu-crono-uni',
      institution: 'Graduação em Engenharia',
      degree: 'Bacharelado em Engenharia (Foco Aeroespacial, Mecânica & Sistemas)',
      period: 'Em andamento',
      status: 'Cursando',
      details: 'Ênfase em Mecânica dos Sólidos, Termodinâmica, Fluidos, Controle e Projetos Integradores.',
    });
  }

  if (studyTasks.length > 0) {
    const minStudy = studyTasks.reduce((m, t) => (t.startDate && (!m || t.startDate < m) ? t.startDate : m), '');
    const maxStudy = studyTasks.reduce((m, t) => (t.endDate && (!m || t.endDate > m) ? t.endDate : m), '');
    const studyTracks = Array.from(new Set(studyTasks.map((t) => sanitizeText(t.subtopic)).filter(Boolean)));
    const avgStudyProg = Math.round(
      studyTasks.reduce((s, t) => s + (Number(t.progress) || 0), 0) / studyTasks.length,
    );
    education.push({
      id: 'edu-crono-tracks',
      institution: 'Trilhas de Alta Performance no Cronograma (ENEM 2027 · Concursos · Provas)',
      degree: `Programa Estruturado com FSRS, Simulados e Caderno de Erros (${studyTasks.length} blocos)`,
      period: formatPeriodRange(minStudy, maxStudy),
      status: `Em curso · ${avgStudyProg}% concluído`,
      details: `Frentes ativas no cronograma: ${studyTracks.join(' · ')}.`,
    });
  }

  if (allExternalCourses.length > 0) {
    const extList = allExternalCourses.slice(0, 4).map((c) => `${c.name} (${c.platform})`);
    education.push({
      id: 'edu-crono-ext',
      institution: 'Cursos Técnicos & Especializações Complementares',
      degree: `${allExternalCourses.length} Formações Práticas Integradas`,
      period: dateSpanLabel,
      status: 'Contínuo',
      details: extList.join(' · '),
    });
  }

  // 5. Technical & Management Skills Matrix auto-extracted from the entire Cronograma
  const fullCorpus = [
    ...tasks.map((t) => `${t.pillar} ${t.subtopic} ${t.title} ${t.description} ${(t.tags || []).join(' ')}`),
    ...subtasks.map((s) => s.title),
  ].join(' ');

  const skillByCategory = new Map<string, string[]>();
  for (const entry of SKILL_KEYWORD_CATALOG) {
    if (entry.pattern.test(fullCorpus)) {
      const list = skillByCategory.get(entry.category) || [];
      if (!list.includes(entry.label)) list.push(entry.label);
      skillByCategory.set(entry.category, list);
    }
  }

  // Include custom user tags from Cronograma tasks that aren't plain pillar names
  const pillarNameSet = new Set(availablePillars.map((p) => p.toLowerCase()));
  const customTags = Array.from(
    new Set(
      tasks
        .flatMap((t) => t.tags || [])
        .map((tag) => sanitizeText(tag))
        .filter((tag) => tag.length >= 2 && !pillarNameSet.has(tag.toLowerCase())),
    ),
  ).slice(0, 12);

  if (skillByCategory.size === 0 && customTags.length > 0) {
    skillByCategory.set('Frentes & Competências do Cronograma', customTags);
  }

  const skillGroups: CurriculumSkillGroup[] = Array.from(skillByCategory.entries()).map(
    ([category, items], idx) => ({
      id: `sg-crono-${idx + 1}`,
      category,
      items,
    }),
  );

  // 6. Milestones & Completed Deliverables from Cronograma
  const completedOrLeading = [...tasks]
    .filter((t) => t.status === 'Concluído' || t.progress >= 65)
    .sort((a, b) => b.progress - a.progress || a.endDate.localeCompare(b.endDate))
    .slice(0, 8);

  const achievements: CurriculumAchievement[] = completedOrLeading.map((t, idx) => ({
    id: `ach-crono-${idx + 1}`,
    title: sanitizeText(t.title),
    issuer: `${t.pillar} · EAP ${t.eapCode}${t.deliverableCode ? ` · ${t.deliverableCode}` : ''}`,
    year: (t.endDate || t.startDate || '2026').slice(0, 4),
    description:
      t.status === 'Concluído' || t.progress >= 100
        ? `Entregável concluído (100%) na frente ${sanitizeText(t.subtopic)} (${formatPeriodRange(t.startDate, t.endDate)}).`
        : `Marco avançado em execução (${t.progress}%) na frente ${sanitizeText(t.subtopic)} (${formatPeriodRange(t.startDate, t.endDate)}).`,
  }));

  // 7. Executive Headline & Detailed Quantified Summary
  const prevCv = workspace.curriculum;
  const identity = options.baseIdentity || {};
  const activePillarList = [...pillarMetrics]
    .sort((a, b) => (PRIORITY_PILLAR_WEIGHT[a.pillar] ?? 9) - (PRIORITY_PILLAR_WEIGHT[b.pillar] ?? 9))
    .map((p) => p.pillar);
  const topEngineeringSubs = pillarMetrics
    .find((p) => p.pillar === 'Engenharia')
    ?.subtopics.filter((s) => !/encerramento/i.test(s))
    .slice(0, 5);

  const headlineSegments = activePillarList.map((p) => {
    if (p === 'Engenharia') return 'Engenharia Aeroespacial, Veicular & CAD/FEA';
    if (p === 'Gestão') return 'Gestão de Projetos, Negócios & DRE';
    if (p === 'Artes') return 'Direção 3D, Animação, Jogos & VFX';
    if (p === 'Planejamento') return 'Arquitetura de Sistemas & Produtividade';
    if (p === 'Estudo') return 'Alta Performance Acadêmica & Métodos FSRS';
    return p;
  });

  const headline =
    headlineSegments.slice(0, 3).join(' · ') ||
    prevCv?.headline ||
    'Engenharia Multidisciplinar · Gestão de Projetos · Modelagem 3D';

  const summary = [
    `Profissional multidisciplinar com atuação estruturada em ${activePillarList.length} frentes estratégicas (${activePillarList.join(', ')}), consolidando ${totalTasks} entregas mapeadas em EAP, ${totalSubtasks} subtarefas técnicas (${completedSubtasks} concluídas) e carga estimada de ${totalHours.toLocaleString('pt-BR')} horas no ciclo ${dateSpanLabel}.`,
    topEngineeringSubs && topEngineeringSubs.length > 0
      ? `Experiência prática no desenvolvimento completo de protótipos e sistemas de engenharia (${topEngineeringSubs.join(', ')}), integrando modelagem CAD, simulação aerodinâmica/estrutural, fabricação e gestão de BOM.`
      : '',
    `Combina visão técnica com gestão comercial e financeira (CRM B2B, precificação, DRE, CMV e pipeline 3D/audiovisual), com ${completedTasks} marcos já concluídos e ${overallProgressPct}% de avanço consolidado no cronograma.`,
  ]
    .filter(Boolean)
    .join(' ');

  const soloLeadershipRoles = buildDefaultSoloLeadershipRoles(pillarMetrics, tasks);
  const futureTeamRoles = buildDefaultFutureTeamRoles(pillarMetrics, tasks);

  const curriculum: CurriculumData = {
    fullName: identity.fullName || prevCv?.fullName || 'Micael Nildo Oliveira Souza',
    headline,
    location: identity.location || prevCv?.location || 'Brasil · Disponível para projetos presenciais e remotos',
    email: identity.email || prevCv?.email || 'micaelnildoo@gmail.com',
    phone: identity.phone || prevCv?.phone || '+55 (11) 99999-0000',
    linkedinUrl: identity.linkedinUrl || prevCv?.linkedinUrl || 'https://linkedin.com/in/micael-nildo-oliveira-souza',
    githubUrl: identity.githubUrl || prevCv?.githubUrl || 'https://github.com/micaelnildo',
    portfolioUrl: identity.portfolioUrl || prevCv?.portfolioUrl || '/portfolio/foguete-experimental',
    summary,
    languages:
      identity.languages ||
      (prevCv?.languages?.length
        ? prevCv.languages
        : [
            { id: 'lang-1', language: 'Português', level: 'Nativo' },
            { id: 'lang-2', language: 'Inglês', level: 'Avançado / Técnico (C1)' },
            { id: 'lang-3', language: 'Espanhol', level: 'Intermediário (B1)' },
          ]),
    experiences,
    soloLeadershipRoles,
    futureTeamRoles,
    education,
    projects,
    skillGroups,
    achievements,
  };

  return {
    curriculum,
    pillarMetrics,
    totalTasks,
    completedTasks,
    totalSubtasks,
    completedSubtasks,
    totalHours,
    overallProgressPct,
    dateSpanLabel,
    availablePillars,
  };
}

export function formatCurriculumPlainText(
  cv: CurriculumData,
  pillarMetrics?: PillarScheduleMetrics[],
): string {
  const lines = [
    cv.fullName.toUpperCase(),
    cv.headline,
    `${cv.location} | ${cv.email} | ${cv.phone}`,
    `LinkedIn: ${cv.linkedinUrl} | GitHub: ${cv.githubUrl}`,
    '',
    'RESUMO PROFISSIONAL',
    cv.summary,
    '',
    'EXPERIÊNCIA, LIDERANÇA & ATUAÇÃO',
    ...cv.experiences.flatMap((e) => [
      `${e.role} — ${e.organization} (${e.period} · ${e.location})`,
      ...e.highlights.map((h) => `• ${h}`),
      '',
    ]),
    ...((cv.soloLeadershipRoles || []).length > 0
      ? [
          'CARGOS DE LIDERANÇA · ORGANIZAÇÃO INDIVIDUAL (1 PESSOA)',
          ...(cv.soloLeadershipRoles || []).flatMap((r) => [
            `${r.role} — ${r.organization} (${r.teamSizeLabel} · ${r.horizon})`,
            ...r.responsibilities.map((item) => `• ${item}`),
            '',
          ]),
        ]
      : []),
    ...((cv.futureTeamRoles || []).length > 0
      ? [
          'CARGOS FUTUROS · ORGANIZAÇÃO COM EQUIPE (2+ PESSOAS)',
          ...(cv.futureTeamRoles || []).flatMap((r) => [
            `${r.role} — ${r.organization} (${r.teamSizeLabel} · ${r.horizon})`,
            ...r.responsibilities.map((item) => `• ${item}`),
            '',
          ]),
        ]
      : []),
    'PROJETOS DE ENGENHARIA, 3D & GESTÃO',
    ...cv.projects.map(
      (p) => `• ${p.name} (${p.category}, ${p.period}): ${p.summary} [${p.technologies.join(', ')}]`,
    ),
    '',
    'FORMAÇÃO ACADÊMICA & ESPECIALIZAÇÕES',
    ...cv.education.map((ed) => `• ${ed.degree} — ${ed.institution} (${ed.period}) · ${ed.details}`),
    '',
    'COMPETÊNCIAS TÉCNICAS & FERRAMENTAS',
    ...cv.skillGroups.map((sg) => `• ${sg.category}: ${sg.items.join(', ')}`),
    '',
    'MARCOS & ENTREGAS CONSOLIDADAS',
    ...cv.achievements.map((a) => `• ${a.title} (${a.issuer}, ${a.year}) — ${a.description}`),
    '',
    'IDIOMAS',
    ...cv.languages.map((l) => `• ${l.language}: ${l.level}`),
  ];

  if (pillarMetrics && pillarMetrics.length > 0) {
    lines.push(
      '',
      'MATRIZ QUANTITATIVA DO CRONOGRAMA (EAP)',
      ...pillarMetrics.map(
        (m) =>
          `• ${m.pillar}: ${m.taskCount} entregas (${m.completedTasks} concluídas), ${m.completedSubtasks}/${m.subtaskCount} subtarefas, ${m.avgProgressPct}% avanço médio, ~${m.totalEstimatedHours}h (${formatPeriodRange(m.startDate, m.endDate)})`,
      ),
    );
  }

  return lines.join('\n');
}

export function formatCurriculumMarkdown(
  cv: CurriculumData,
  pillarMetrics?: PillarScheduleMetrics[],
): string {
  const parts = [
    `# ${cv.fullName}`,
    `> ${cv.headline}`,
    '',
    `- **Localização:** ${cv.location}`,
    `- **E-mail:** ${cv.email}`,
    `- **Telefone:** ${cv.phone}`,
    `- **LinkedIn:** ${cv.linkedinUrl}`,
    `- **GitHub:** ${cv.githubUrl}`,
    '',
    '## Resumo Profissional',
    cv.summary,
    '',
    '## Experiência, Liderança & Atuação',
    ...cv.experiences.flatMap((e) => [
      `### ${e.role} — ${e.organization} (${e.period})`,
      `*${e.area} · ${e.location}*`,
      ...e.highlights.map((h) => `- ${h}`),
      '',
    ]),
    ...((cv.soloLeadershipRoles || []).length > 0
      ? [
          '## Cargos de Liderança · Organização Individual (1 Pessoa)',
          ...(cv.soloLeadershipRoles || []).flatMap((r) => [
            `### ${r.role} — ${r.organization}`,
            `*${r.teamSizeLabel} · ${r.area} · ${r.horizon}*`,
            ...r.responsibilities.map((item) => `- ${item}`),
            '',
          ]),
        ]
      : []),
    ...((cv.futureTeamRoles || []).length > 0
      ? [
          '## Cargos Futuros · Organização com Equipe (2+ Pessoas)',
          ...(cv.futureTeamRoles || []).flatMap((r) => [
            `### ${r.role} — ${r.organization}`,
            `*${r.teamSizeLabel} · ${r.area} · ${r.horizon}*`,
            ...r.responsibilities.map((item) => `- ${item}`),
            '',
          ]),
        ]
      : []),
    '## Projetos Detalhados do Cronograma',
    ...cv.projects.flatMap((p) => [
      `### ${p.name} · *${p.category}* (${p.period})`,
      p.summary,
      `**Tecnologias:** ${p.technologies.join(', ')}`,
      '',
    ]),
    '## Formação Acadêmica & Especializações',
    ...cv.education.map((ed) => `- **${ed.degree}** — ${ed.institution} (${ed.period}, ${ed.status}). ${ed.details}`),
    '',
    '## Competências Técnicas & Ferramentas',
    ...cv.skillGroups.map((sg) => `- **${sg.category}:** ${sg.items.join(' · ')}`),
    '',
    '## Marcos, Entregas & Reconhecimentos',
    ...cv.achievements.map((a) => `- **${a.title}** — ${a.issuer} (${a.year}): ${a.description}`),
    '',
    '## Idiomas',
    ...cv.languages.map((l) => `- **${l.language}:** ${l.level}`),
  ];

  if (pillarMetrics && pillarMetrics.length > 0) {
    parts.push(
      '',
      '## Matriz Quantitativa do Cronograma (EAP)',
      '| Pilar | Entregas | Subtarefas Concluídas | Avanço Médio | Carga Estimada | Período |',
      '| :--- | ---: | ---: | ---: | ---: | :--- |',
      ...pillarMetrics.map(
        (m) =>
          `| ${m.pillar} | ${m.completedTasks}/${m.taskCount} | ${m.completedSubtasks}/${m.subtaskCount} | ${m.avgProgressPct}% | ${m.totalEstimatedHours}h | ${formatPeriodRange(m.startDate, m.endDate)} |`,
      ),
    );
  }

  return parts.join('\n');
}
