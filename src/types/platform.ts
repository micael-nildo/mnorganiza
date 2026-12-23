export type PillarName = string;

export interface PillarDefinition {
  id: string;
  code: string;
  name: string;
  icon: string;
  colorHex: string;
  description: string;
  enabledModules: string[];
  isCustom: boolean;
  isArchived: boolean;
  orderIndex: number;
  isTemplateSeed?: boolean;
}

export const DEFAULT_PILLARS: PillarDefinition[] = [
  {
    id: 'pillar-planejamento',
    code: '01',
    name: 'Planejamento',
    icon: 'Compass',
    colorHex: '#10B981',
    description: 'Rotina, OKRs, finanças pessoais, alimentação, exercício físico e Casa 3D',
    enabledModules: ['cronograma', 'kanban', 'orcamento', 'mapa_mental', 'alarmes'],
    isCustom: false,
    isArchived: false,
    orderIndex: 0,
  },
  {
    id: 'pillar-estudo',
    code: '02',
    name: 'Estudo',
    icon: 'GraduationCap',
    colorHex: '#6366F1',
    description: 'Espaço de estudo, resumos, flashcards FSRS, ENEM 2027 Medicina, Provas, Concursos, Universidade e Cursos',
    enabledModules: ['cronograma', 'kanban', 'mapa_mental', 'alarmes'],
    isCustom: false,
    isArchived: false,
    orderIndex: 1,
  },
  {
    id: 'pillar-gestao',
    code: '03',
    name: 'Gestão',
    icon: 'Briefcase',
    colorHex: '#F59E0B',
    description: 'Empreendedorismo, Empresa 3D, Estúdio Criativo, Aluguel, Restaurante, Orçamento, CRM, Produtos & Serviços e Social',
    enabledModules: ['cronograma', 'kanban', 'orcamento', 'produtos', 'mapa_mental', 'alarmes'],
    isCustom: false,
    isArchived: false,
    orderIndex: 2,
  },
  {
    id: 'pillar-artes',
    code: '04',
    name: 'Artes',
    icon: 'Palette',
    colorHex: '#8B5CF6',
    description: 'Ilustração, Modelagem 3D, Animação, Jogo, VFX, Vídeo/Filme e Portfólio Criativo',
    enabledModules: ['cronograma', 'kanban', 'produtos', 'mapa_mental'],
    isCustom: false,
    isArchived: false,
    orderIndex: 3,
  },
  {
    id: 'pillar-engenharia',
    code: '05',
    name: 'Engenharia',
    icon: 'Cpu',
    colorHex: '#EF4444',
    description: 'Foco estritamente técnico: P&D, CAD, simulações, BOM técnica, fabricação e testes dos 5 veículos',
    enabledModules: ['cronograma', 'kanban', 'orcamento', 'mapa_mental', 'alarmes'],
    isCustom: false,
    isArchived: false,
    orderIndex: 4,
  },
  {
    id: 'pillar-equipe',
    code: '06',
    name: 'Equipe',
    icon: 'Users',
    colorHex: '#06B6D4',
    description: 'Registro de organizações e cargos ocupados por Micael, organogramas e gestão completa dos integrantes',
    enabledModules: ['cronograma', 'kanban', 'equipe', 'mapa_mental'],
    isCustom: false,
    isArchived: false,
    orderIndex: 5,
  },
];

export const PILLAR_COLORS: Record<string, { hex: string; bg: string; text: string; border: string; softBg: string }> = {
  Planejamento: {
    hex: '#10B981',
    bg: 'bg-emerald-600',
    text: 'text-emerald-700 dark:text-emerald-400',
    border: 'border-emerald-500/30',
    softBg: 'bg-emerald-500/10',
  },
  Estudo: {
    hex: '#6366F1',
    bg: 'bg-indigo-600',
    text: 'text-indigo-700 dark:text-indigo-400',
    border: 'border-indigo-500/30',
    softBg: 'bg-indigo-500/10',
  },
  Gestão: {
    hex: '#F59E0B',
    bg: 'bg-amber-500',
    text: 'text-amber-700 dark:text-amber-400',
    border: 'border-amber-500/30',
    softBg: 'bg-amber-500/10',
  },
  Empreender: {
    hex: '#F59E0B',
    bg: 'bg-amber-500',
    text: 'text-amber-700 dark:text-amber-400',
    border: 'border-amber-500/30',
    softBg: 'bg-amber-500/10',
  },
  Artes: {
    hex: '#8B5CF6',
    bg: 'bg-violet-600',
    text: 'text-violet-700 dark:text-violet-400',
    border: 'border-violet-500/30',
    softBg: 'bg-violet-500/10',
  },
  Engenharia: {
    hex: '#EF4444',
    bg: 'bg-red-600',
    text: 'text-red-700 dark:text-red-400',
    border: 'border-red-500/30',
    softBg: 'bg-red-500/10',
  },
  Equipe: {
    hex: '#06B6D4',
    bg: 'bg-cyan-600',
    text: 'text-cyan-700 dark:text-cyan-400',
    border: 'border-cyan-500/30',
    softBg: 'bg-cyan-500/10',
  },
};

export function getPillarHex(pillarName: string, pillars?: PillarDefinition[]): string {
  const normalized = pillarName === 'Empreender' ? 'Gestão' : pillarName;
  const found = pillars?.find((p) => p.name === normalized || p.id === pillarName);
  if (found) return found.colorHex;
  return PILLAR_COLORS[normalized]?.hex || '#64748B';
}

export type TaskStatus = 'Backlog' | 'Não iniciado' | 'Em andamento' | 'Em revisão' | 'Concluído';

export interface KanbanColumn {
  id: string;
  title: string;
  statusValue: TaskStatus;
  colorHex: string;
  wipLimit: number | null;
  orderIndex: number;
}

export const DEFAULT_KANBAN_COLUMNS: KanbanColumn[] = [
  { id: 'backlog', title: 'Backlog', statusValue: 'Backlog', colorHex: '#64748B', wipLimit: null, orderIndex: 0 },
  { id: 'todo', title: 'Não iniciado', statusValue: 'Não iniciado', colorHex: '#3B82F6', wipLimit: null, orderIndex: 1 },
  { id: 'doing', title: 'Em andamento', statusValue: 'Em andamento', colorHex: '#F59E0B', wipLimit: 6, orderIndex: 2 },
  { id: 'review', title: 'Em revisão', statusValue: 'Em revisão', colorHex: '#8B5CF6', wipLimit: 4, orderIndex: 3 },
  { id: 'done', title: 'Concluído', statusValue: 'Concluído', colorHex: '#10B981', wipLimit: null, orderIndex: 4 },
];

export interface ChapterItem {
  id: string;
  parentId: string | null;
  code: string;
  title: string;
  pillar: PillarName;
  color: string;
  orderIndex: number;
  notes?: string;
  isTemplateSeed?: boolean;
}

export interface TaskExtraLink {
  id: string;
  label: string;
  url: string;
}

export interface TaskDependency {
  targetTaskId: string;
  type: 'FS' | 'SS' | 'FF';
}

export interface SubtaskItem {
  id: string;
  taskId: string;
  title: string;
  isCompleted: boolean;
  assigneeId?: string;
  assigneeName: string;
  startDate?: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  startTime?: string; // HH:mm
  endTime?: string; // HH:mm
  dueDate?: string;
  dueTime?: string;
  folderUrl?: string;
  orderIndex: number;
  isTemplateSeed?: boolean;
}

export interface TaskItem {
  id: string;
  chapterId?: string;
  eapCode: string;
  pillar: PillarName;
  subtopic: string;
  title: string;
  description: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  status: TaskStatus;
  progress: number; // 0-100
  progressMode?: 'auto' | 'manual';
  priority?: 'Alta' | 'Média' | 'Baixa';
  organizationName?: string;
  folderUrl?: string;
  extraLinks?: TaskExtraLink[];
  kanbanColumnId?: string;
  kanbanOrder?: number;
  dependencies?: TaskDependency[];
  assigneeName: string;
  deliverableCode: string;
  dependencyCode: string;
  tags: string[];
  isTemplateSeed?: boolean;
}

export interface BudgetTransaction {
  id: string;
  costCenter: string;
  type: 'income' | 'expense';
  category: string;
  description: string;
  plannedAmount: number;
  actualAmount: number;
  dueDate: string;
  recurrence: 'Único' | 'Mensal' | 'Anual';
  paymentMethod: string;
  status: 'Pago' | 'Pendente' | 'Previsto';
  fileUrl?: string;
  isTemplateSeed?: boolean;
}

export interface BomItem {
  id: string;
  vehicleType: VehicleType;
  vehicleId?: string;
  subsystem: string;
  itemName: string;
  spec: string;
  supplierUrl: string;
  fileUrl?: string;
  qty: number;
  unitCost: number;
  shippingTax: number;
  status: 'Cotando' | 'Comprado' | 'Recebido';
  isTemplateSeed?: boolean;
}

export interface CmvIngredient {
  id: string;
  name: string;
  grossWeightG: number;
  correctionFactor: number;
  unitPricePerKg: number;
}

export interface CmvRecipe {
  id: string;
  name: string;
  portions: number;
  salePrice: number;
  category: 'Estrela' | 'Burro de Carga' | 'Quebra-Cabeça' | 'Cão';
  ingredients: CmvIngredient[];
  fileUrl?: string;
  isTemplateSeed?: boolean;
}

export interface PersonalOkr {
  id: string;
  quarter: string;
  objective: string;
  keyResults: Array<{ id: string; title: string; progress: number; linkedEap?: string }>;
  isTemplateSeed?: boolean;
}

export type WeekdayPt =
  | 'Segunda'
  | 'Terça'
  | 'Quarta'
  | 'Quinta'
  | 'Sexta'
  | 'Sábado'
  | 'Domingo';

export interface MealItem {
  id: string;
  day: string;
  date?: string;
  time?: string;
  mealSlot: 'Café da Manhã' | 'Almoço' | 'Lanche' | 'Jantar';
  foodName: string;
  grams: number;
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  doneDates?: string[];
  isTemplateSeed?: boolean;
}

export interface WorkoutSession {
  id: string;
  date: string;
  weekday?: WeekdayPt;
  startTime?: string;
  endTime?: string;
  durationMin?: number;
  modality: 'Resistido' | 'Aeróbico Zona 2' | 'Mobilidade';
  exercise: string;
  sets: number;
  reps: number;
  loadKg: number;
  rpe: number;
  done?: boolean;
  doneDates?: string[];
  isTemplateSeed?: boolean;
}

export interface HouseRoom {
  id: string;
  name: string;
  widthM: number;
  lengthM: number;
  ceilingM: number;
  phaseDone: boolean;
  notes: string;
  isTemplateSeed?: boolean;
}

export interface PersonalProfile {
  sex: 'M' | 'F';
  age: number;
  weightKg: number;
  heightCm: number;
  targetWeightKg?: number;
  targetHeightCm?: number;
  waterGlassesToday?: number;
  waterTargetGlasses?: number;
  activityFactor: number;
  proteinPct: number;
  carbsPct: number;
  fatPct: number;
  monthlyIncome: number;
  needsPct: number;
  wantsPct: number;
  investPct: number;
  emergencyReserveCurrent: number;
  emergencyReserveMonthsTarget: number;
  micaelWeeklyHoursLimit?: number;
  houseChecklist: Array<{ id: string; phase: string; done: boolean }>;
  weeklyReviewChecklist: Array<{ id: string; item: string; done: boolean }>;
}

export type VehicleType = 'rc_plane' | 'car' | 'rocket' | 'satellite' | 'moto';

export const DEFAULT_VEHICLE_COLORS: Record<VehicleType, string> = {
  rc_plane: '#EF4444',
  car: '#DB2777',
  rocket: '#8B5CF6',
  satellite: '#06B6D4',
  moto: '#8B4513',
};

export interface EngineeringPhase {
  phase: 'Definição' | 'Modelagem' | 'Simulação' | 'Compra' | 'Construção' | 'Testes';
  progress: number;
  checklist: Array<{ id: string; label: string; done: boolean }>;
}

export interface EngineeringVehicle {
  id: string;
  vehicleType: VehicleType;
  name: string;
  subtitle: string;
  color?: string;
  productCategory?: string;
  imageUrl?: string;
  specs: Record<string, number | string | boolean>;
  phases: EngineeringPhase[];
  isTemplateSeed?: boolean;
}

export interface BusinessUnitData {
  studioPackages: Array<{ id: string; name: string; price: number; stage: 'Briefing' | 'Blockout' | 'Lookdev' | 'Entrega'; client: string }>;
  roomsRental: Array<{ id: string; roomName: string; minDailyRate: number; dynamicRate: number; wifiPass: string; status: 'Disponível' | 'Ocupado' | 'Turnover 45m'; turnoverDone: number }>;
  restaurantPops: Array<{ id: string; task: string; tempC: number; targetRange: string; checked: boolean }>;
  company3dZones: Array<{ id: string; zone: string; areaM2: number; nbr9050Ok: boolean; budgetEstimate: number }>;
}

export interface OrganizationItem {
  id: string;
  name: string;
  orgType: 'Empresa' | 'Equipe de Engenharia' | 'Estúdio Criativo' | 'Projeto Acadêmico' | 'Voluntariado' | 'Outro';
  micaelRoles: string[];
  micaelArea: string;
  micaelStatus: 'Ativo' | 'Em transição' | 'Concluído / Ex-membro';
  startDate: string;
  endDate: string; // 'Atual' or YYYY-MM-DD
  weeklyHours: number;
  responsibilities: string;
  folderUrl: string;
  pillarId: string;
  isTemplateSeed?: boolean;
}

export interface TeamMember {
  id: string;
  organizationId?: string;
  name: string;
  fullName?: string;
  avatarUrl?: string;
  email: string;
  phone?: string;
  area: string;
  roleTitle: string;
  permissionLevel: 'Administrador' | 'Líder de Área' | 'Membro' | 'Convidado/Leitor' | 'Owner' | 'Admin' | 'Líder' | 'Leitor';
  weeklyHours: number;
  subsystem: string;
  links?: {
    linkedin?: string;
    github?: string;
    portfolio?: string;
  };
  skills?: string[];
  status?: 'Ativo' | 'Férias/Pausa' | 'Inativo';
  notes?: string;
  isTemplateSeed?: boolean;
}

export interface CrmDeal {
  id: string;
  businessUnit: string;
  clientName: string;
  title: string;
  stage: 'Lead' | 'Contato' | 'Diagnóstico' | 'Proposta Enviada' | 'Negociação' | 'Fechado' | 'Perdido';
  value: number;
  probability: number;
  depositPaid: boolean;
  finalPaid: boolean;
  isTemplateSeed?: boolean;
}

export type ContentStage =
  | 'Ideia'
  | 'Roteiro/Storyboard'
  | 'Captação/Render'
  | 'Edição DaVinci'
  | 'Thumbnail/SEO'
  | 'Agendado'
  | 'Publicado';

export interface ContentPiece {
  id: string;
  deliverableCode: string;
  parentCode: string;
  title: string;
  technicalSpec: string;
  format: 'YouTube' | 'Reels' | 'Shorts' | 'TikTok' | 'Carrossel' | 'Artigo';
  platform?: 'YouTube' | 'Instagram' | 'Outro';
  channel: string;
  stage: ContentStage;
  hook: string;
  promise: string;
  scriptMd: string;
  caption?: string;
  cta: string;
  thumbTestA?: string;
  thumbTestB?: string;
  publishDate: string;
  publishTime?: string;
  metrics: {
    ctrPct: number;
    retention30sPct: number;
    views: number;
    saves: number;
  };
  isTemplateSeed?: boolean;
}

export interface PortfolioItem {
  id: string;
  category: string;
  title: string;
  summary: string;
  mediaUrls: string[];
  model3dPreset?: 'casa' | 'empresa' | 'rc_plane' | 'car' | 'rocket' | 'satellite' | 'moto';
  beforeAfter?: {
    before: string;
    after: string;
    labelBefore: string;
    labelAfter: string;
  } | null;
  softwares: string[];
  specsText: string;
  videoEmbedUrl?: string;
  isPublic: boolean;
  slug: string;
  linkedProductId?: string;
  isTemplateSeed?: boolean;
}

export type StudyTrack = 'concurso_medio' | 'concurso_superior' | 'enem' | 'prova' | 'uni' | 'cursos';

export interface StudyChecklist {
  aula: boolean;
  resumo: boolean;
  autoexplicacao: boolean;
  questoes: boolean;
  revisao: boolean;
  simulado: boolean;
}

export interface WatchedLesson {
  id: string;
  title: string;
  date: string;
  durationMin?: number;
  watched: boolean;
  notes?: string;
}

export interface ConcursoInscrito {
  id: string;
  orgao: string;
  cargo: string;
  banca: string;
  nivel: 'Médio' | 'Superior';
  prazoInscricao: string;
  dataProva: string;
  linkEdital: string;
  isTemplateSeed?: boolean;
}

export interface StudySyllabusItem {
  id: string;
  track: StudyTrack;
  subTrack: string;
  subject: string;
  topic: string;
  subtopic: string;
  priority: number; // 1-5
  incidence: 'Muito Alta' | 'Alta' | 'Média' | 'Baixa';
  status: 'Teoria' | 'Resumo' | 'Flashcards' | 'Questões' | 'Dominado';
  accuracyPct: number;
  lastReviewDate: string;
  checklist?: StudyChecklist;
  lessons?: WatchedLesson[];
  isTemplateSeed?: boolean;
}

export interface StudyNote {
  id: string;
  title: string;
  tagPath: string;
  contentMd: string;
  cuesMd: string;
  summaryMd: string;
  backlinks: string[];
  isTemplateSeed?: boolean;
}

export type CardType = 'basic' | 'cloze' | 'latex' | 'occlusion';

export type EnglishSkill = 'writing' | 'reading' | 'listening' | 'speaking';

export type MediaPlaybackMode = 'manual' | 'on_reveal';

export interface FlashcardMedia {
  frontImageUrl?: string;
  backImageUrl?: string;
  frontVideoUrl?: string;
  backVideoUrl?: string;
  frontAudioUrl?: string;
  backAudioUrl?: string;
  ttsText?: string;
  ttsLang?: string;
  playbackMode?: MediaPlaybackMode;
}

export interface OcclusionBox {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
}

export interface FlashcardDeck {
  id: string;
  name: string;
  description?: string;
  colorHex: string;
  category?: string;
  createdAt?: string;
  isTemplateSeed?: boolean;
}

export interface Flashcard {
  id: string;
  deckName: string;
  cardType: CardType;
  frontText: string;
  backText: string;
  englishSkill?: EnglishSkill;
  expectedAnswer?: string;
  phonetic?: string;
  vocabularyHint?: string;
  media?: FlashcardMedia;
  occlusion?: {
    imageUrl: string;
    boxes: OcclusionBox[];
  } | null;
  fsrsStability: number;
  fsrsDifficulty: number;
  reps: number;
  lapses: number;
  nextReviewAt: string;
  lastReviewAt: string;
  isTemplateSeed?: boolean;
}

export interface ExamAttempt {
  id: string;
  track: string;
  title: string;
  date: string;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  durationMin: number;
  cebraspePenalty: boolean;
  essayScores?: {
    theme: string;
    c1: number;
    c2: number;
    c3: number;
    c4: number;
    c5: number;
  } | null;
  isTemplateSeed?: boolean;
}

export type MistakeRootCause =
  | 'Lacuna Conceitual'
  | 'Falha Algébrica/Atenção'
  | 'Interpretação'
  | 'Gestão de Tempo';

export interface MistakeLog {
  id: string;
  date: string;
  origin: 'ENEM' | 'Prova' | 'Concurso' | 'Universidade';
  subject: string;
  topic: string;
  questionText: string;
  myAnswer: string;
  correctAnswer: string;
  rootCause: MistakeRootCause;
  resolutionLatex: string;
  correctionRule: string;
  linkedFlashcardId?: string | null;
  status: 'Aberto' | 'Em Revisão Ativa' | 'Consolidado';
  isTemplateSeed?: boolean;
}

export interface UniCourse {
  id: string;
  periodLabel?: string; // Ex.: '1º Período', '2º Período', '3º Período'
  semester: string;
  name: string;
  credits: number;
  grade: number;
  deliverableProject: string;
  checklist?: StudyChecklist;
  lessons?: WatchedLesson[];
  isTemplateSeed?: boolean;
}

export interface ExternalCourse {
  id: string;
  name: string;
  platform: string;
  instructor?: string;
  status: 'Em andamento' | 'Concluído' | 'Planejado';
  studiedContent: string;
  filesFolderUrl: string;
  deliverableProject?: string;
  checklist?: StudyChecklist;
  lessons: WatchedLesson[];
  isTemplateSeed?: boolean;
}

export interface FreeMindMapNode {
  id: string;
  label: string;
  parentId?: string | null;
  x: number;
  y: number;
  color: string;
  folderUrl?: string;
  notes?: string;
  isLatex?: boolean;
}

export interface FreeMindMapEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
  dashed?: boolean;
}

export interface MindMapDoc {
  id: string;
  title: string;
  mode: 'platform_sync' | 'freeform';
  rootFilterPillarId: string;
  layoutType: 'radial' | 'horizontal' | 'vertical';
  nodes: FreeMindMapNode[];
  edges: FreeMindMapEdge[];
  isTemplateSeed?: boolean;
}

export type AlarmSoundId = 'chime' | 'radar' | 'pulse' | 'zen' | 'custom';

export interface AlarmItem {
  id: string;
  label: string;
  timeHhmm: string; // HH:MM
  repeatDays: number[]; // 0=Dom .. 6=Sáb; empty = Uma vez
  isEnabled: boolean;
  soundId: AlarmSoundId;
  customAudioDataUrl?: string;
  volume: number; // 0-100
  snoozeMin: number; // 0, 5, 10, 15
  pillarId: string;
  taskId?: string;
  tags: string[];
  isTemplateSeed?: boolean;
}

export interface ProductServiceItem {
  id: string;
  sku: string;
  kind: 'product' | 'service';
  businessUnit: string;
  name: string;
  description: string;
  techSpec: string;
  pricingUnit: 'unidade' | 'hora' | 'diária' | 'mês' | 'pacote' | 'projeto';
  directCost: number;
  taxPercent: number;
  salePrice: number;
  targetMarginPct: number;
  stockQty: number;
  minStock: number;
  slaText: string;
  folderUrl: string;
  mediaUrls: string[];
  showInPortfolio: boolean;
  status: 'Em desenvolvimento' | 'Ativo' | 'Pausado' | 'Descontinuado';
  isTemplateSeed?: boolean;
}

export interface SalesOrderItem {
  id: string;
  productServiceId: string;
  crmDealId?: string;
  clientName: string;
  qty: number;
  unitPrice: number;
  discount: number;
  totalAmount: number;
  saleDate: string;
  transactionId?: string;
  isTemplateSeed?: boolean;
}

export interface CurriculumExperience {
  id: string;
  organization: string;
  role: string;
  area: string;
  period: string;
  location: string;
  highlights: string[];
  linkedOrgId?: string;
}

export interface CurriculumEducation {
  id: string;
  institution: string;
  degree: string;
  period: string;
  status: string;
  details: string;
}

export interface CurriculumProject {
  id: string;
  name: string;
  category: string;
  period: string;
  summary: string;
  technologies: string[];
  folderUrl?: string;
}

export interface CurriculumSkillGroup {
  id: string;
  category: string;
  items: string[];
}

export interface CurriculumAchievement {
  id: string;
  title: string;
  issuer: string;
  year: string;
  description: string;
}

export interface CurriculumOrgRole {
  id: string;
  role: string;
  organization: string;
  scope: 'solo' | 'team_future';
  teamSizeLabel: string;
  area: string;
  horizon: string;
  responsibilities: string[];
}

export interface CurriculumData {
  fullName: string;
  headline: string;
  location: string;
  email: string;
  phone: string;
  linkedinUrl: string;
  githubUrl: string;
  portfolioUrl: string;
  summary: string;
  languages: Array<{ id: string; language: string; level: string }>;
  experiences: CurriculumExperience[];
  soloLeadershipRoles?: CurriculumOrgRole[];
  futureTeamRoles?: CurriculumOrgRole[];
  education: CurriculumEducation[];
  projects: CurriculumProject[];
  skillGroups: CurriculumSkillGroup[];
  achievements: CurriculumAchievement[];
}

export interface MicaelTimeLog {
  id: string;
  date: string; // YYYY-MM-DD
  hours: number;
  tag: string; // Etiqueta
  organization: string; // Organização
  product: string; // Produto
  notes?: string;
  isTemplateSeed?: boolean;
}

export interface CustomModuleNote {
  id: string;
  title: string;
  content: string;
  linkUrl?: string;
  tag?: string;
  done?: boolean;
  updatedAt: string;
}

export interface CustomModuleDefinition {
  id: string;
  name: string;
  description: string;
  icon: string;
  colorHex: string;
  folderUrl?: string;
  items: CustomModuleNote[];
  createdAt: string;
}

export interface ModuleOverride {
  label?: string;
  icon?: string;
  colorHex?: string;
  hidden?: boolean;
}

export interface StudyCategoryNote {
  id: string;
  title: string;
  content: string;
  youtubeUrl?: string;
  linkUrl?: string;
  tags?: string[];
  done?: boolean;
  updatedAt: string;
}

export interface StudyCategoryDefinition {
  id: string;
  name: string;
  description: string;
  icon: string;
  colorHex: string;
  folderUrl?: string;
  items: StudyCategoryNote[];
  createdAt: string;
}

export interface StudyCategoryOverride {
  label?: string;
  description?: string;
  icon?: string;
  colorHex?: string;
  hidden?: boolean;
  deleted?: boolean;
}

export interface StudySessionLog {
  id: string;
  date: string; // YYYY-MM-DD
  durationMin: number;
  subject: string;
  track: string;
  questionsTotal: number;
  questionsCorrect: number;
  notes?: string;
  isTemplateSeed?: boolean;
}

export interface StudyPrepConfig {
  targetExam: string;
  targetDate: string;
  weeklyHoursGoal: number;
  weeklyQuestionsGoal: number;
  weeklyEssaysGoal: number;
  dailyChecklist: Array<{ id: string; label: string; done: boolean }>;
}

export interface EnemMedicinaProgress {
  watchedLessonIds: string[];
  answeredQuestions: Record<string, { selectedIndex: number; isCorrect: boolean }>;
  completedPhaseIds: string[];
  completedScheduleIds?: string[];
}

export interface EssayCompetencyFeedback {
  id: 'c1' | 'c2' | 'c3' | 'c4' | 'c5';
  title: string;
  score: number; // 0, 40, 80, 120, 160, 200
  status: 'Excelente' | 'Bom' | 'Atenção' | 'Crítico';
  strengths: string;
  improvements: string;
}

export interface EssayCorrectionResult {
  source: 'ai' | 'local_rubric';
  totalScore: number; // 0 - 1000
  summaryFeedback: string;
  competencies: EssayCompetencyFeedback[];
  c5Checklist: {
    agente: boolean;
    acao: boolean;
    meioModo: boolean;
    finalidade: boolean;
    detalhamento: boolean;
  };
  strengthsList: string[];
  improvementPoints: Array<{
    area: string;
    issue: string;
    suggestion: string;
  }>;
  rewriteTip: string;
  correctedAt: string;
}

export interface EssaySubmission {
  id: string;
  theme: string;
  title?: string;
  text: string;
  date: string;
  wordCount: number;
  estimatedLines: number;
  correction?: EssayCorrectionResult | null;
}

export interface ConcursoStudyProgress {
  targetConcursoId: string;
  watchedModuleIds: string[];
  completedScheduleIds: string[];
  answeredQuestions: Record<string, { selectedIndex: number; isCorrect: boolean }>;
}

export type EnemTopicArea =
  | 'Matemática'
  | 'Biologia'
  | 'Química'
  | 'Física'
  | 'Linguagens'
  | 'Humanas'
  | 'Redação';

export type EnemTopicStage = 1 | 2 | 3 | 4;

export type EnemTopicStudyStatus = 'nao_iniciado' | 'em_estudo' | 'estudado';

export interface EnemLearningTopic {
  id: string;
  orderIndex: number;
  stage: EnemTopicStage;
  area: EnemTopicArea;
  title: string;
  incidence: 'Muito Alta' | 'Alta' | 'Média';
  prerequisites: string[];
  detailedSubtopics: string[];
  keyConcepts: string;
  estimatedHours: number;
  youtubeUrl?: string;
  studyStatus: EnemTopicStudyStatus;
  linkedLessonId?: string;
  generatedFlashcardIds?: string[];
  isCustom?: boolean;
}

export type VisualSummaryThemeId =
  | 'indigo'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'sky'
  | 'violet';

export type VisualSummaryBlockColor =
  | 'indigo'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'sky'
  | 'violet'
  | 'teal'
  | 'orange';

export type VisualSummaryBlockKind =
  | 'conceito'
  | 'formula'
  | 'dica'
  | 'alerta'
  | 'passos'
  | 'comparacao';

export interface VisualSummaryBlock {
  id: string;
  kind: VisualSummaryBlockKind;
  title: string;
  content: string;
  color: VisualSummaryBlockColor;
  width: 'full' | 'half';
}

export interface VisualSummaryDoc {
  id: string;
  title: string;
  subtitle: string;
  subject: string;
  themeId: VisualSummaryThemeId;
  blocks: VisualSummaryBlock[];
  updatedAt: string;
  isTemplateSeed?: boolean;
}

export type TrashEntityKey =
  | 'tasks'
  | 'subtasks'
  | 'pillars'
  | 'chapters'
  | 'customModules'
  | 'customModuleItems'
  | 'studyCategories'
  | 'studySessionLogs'
  | 'transactions'
  | 'bomItems'
  | 'cmvRecipes'
  | 'vehicles'
  | 'productsServices'
  | 'salesOrders'
  | 'organizations'
  | 'teamMembers'
  | 'micaelTimeLogs'
  | 'flashcardDecks'
  | 'flashcards'
  | 'studyNotes'
  | 'syllabusItems'
  | 'concursosInscritos'
  | 'examAttempts'
  | 'mistakeLogs'
  | 'uniCourses'
  | 'externalCourses'
  | 'contentPieces'
  | 'portfolioItems'
  | 'crmDeals'
  | 'personalOkrs'
  | 'mealPlan'
  | 'workouts'
  | 'houseRooms'
  | 'mindMaps'
  | 'alarms';

export interface TrashItem {
  id: string;
  entityKey: TrashEntityKey;
  entityLabel: string;
  itemId: string;
  parentId?: string;
  title: string;
  subtitle?: string;
  deletedAt: string;
  payload: Record<string, unknown>;
}

export type DailyMoneyCategory =
  | 'Prospecção'
  | 'Vendas'
  | 'Entrega'
  | 'Marketing'
  | 'Cobrança'
  | 'Produto';

export type DailyMoneyActionStatus = 'Pendente' | 'Em execução' | 'Concluído';

export interface DailyMoneyAction {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  stream: string;
  category: DailyMoneyCategory;
  priority: 'Alta' | 'Média' | 'Baixa';
  startTime?: string; // HH:mm
  estimatedMinutes: number;
  expectedAmount: number;
  earnedAmount: number;
  status: DailyMoneyActionStatus;
  notes?: string;
  isRecurringDaily?: boolean;
  isTemplateSeed?: boolean;
}

export interface DailyIncomeEntry {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  stream: string;
  amount: number;
  cost: number;
  paymentMethod: 'PIX' | 'Cartão' | 'Transferência' | 'Dinheiro' | 'Plataforma';
  time?: string;
  linkedActionId?: string;
  notes?: string;
  isTemplateSeed?: boolean;
}

export interface DailyIncomeConfig {
  dailyGoal: number;
  monthlyGoal: number;
  workDaysPerMonth: number;
  streams: string[];
}

export interface DailyMoneyWorkspace {
  config: DailyIncomeConfig;
  actions: DailyMoneyAction[];
  entries: DailyIncomeEntry[];
}

export interface WorkspaceData {
  id: string;
  name: string;
  mode: 'seeded' | 'empty';
  targetRetention: number; // 0.80 - 0.95
  studyStreakDays: number;
  pillars: PillarDefinition[];
  kanbanColumns: KanbanColumn[];
  chapters: ChapterItem[];
  tasks: TaskItem[];
  subtasks: SubtaskItem[];
  organizations: OrganizationItem[];
  micaelTimeLogs?: MicaelTimeLog[];
  transactions: BudgetTransaction[];
  bomItems: BomItem[];
  cmvRecipes: CmvRecipe[];
  personalProfile: PersonalProfile;
  personalOkrs: PersonalOkr[];
  mealPlan: MealItem[];
  workouts: WorkoutSession[];
  houseRooms: HouseRoom[];
  vehicles: EngineeringVehicle[];
  businessUnits: BusinessUnitData;
  teamMembers: TeamMember[];
  crmDeals: CrmDeal[];
  contentPieces: ContentPiece[];
  portfolioItems: PortfolioItem[];
  concursosInscritos: ConcursoInscrito[];
  syllabusItems: StudySyllabusItem[];
  studyNotes: StudyNote[];
  flashcardDecks?: FlashcardDeck[];
  flashcards: Flashcard[];
  examAttempts: ExamAttempt[];
  mistakeLogs: MistakeLog[];
  uniCourses: UniCourse[];
  externalCourses?: ExternalCourse[];
  studyCategories?: StudyCategoryDefinition[];
  studyCategoryOverrides?: Record<string, StudyCategoryOverride>;
  studySessionLogs?: StudySessionLog[];
  studyPrepConfig?: StudyPrepConfig;
  enemMedicinaProgress?: EnemMedicinaProgress;
  enemTopics?: EnemLearningTopic[];
  visualSummaries?: VisualSummaryDoc[];
  essaySubmissions?: EssaySubmission[];
  concursoProgress?: ConcursoStudyProgress;
  dailyMoney?: DailyMoneyWorkspace;
  mindMaps: MindMapDoc[];
  alarms: AlarmItem[];
  productsServices: ProductServiceItem[];
  salesOrders: SalesOrderItem[];
  curriculum: CurriculumData;
  moduleOrder?: ModuleKey[];
  moduleOverrides?: Record<string, ModuleOverride>;
  customModules?: CustomModuleDefinition[];
  trashItems?: TrashItem[];
}

export type BuiltinModuleKey =
  | 'dashboard'
  | 'cronograma'
  | 'planejamento'
  | 'orcamento'
  | 'conteudo'
  | 'gestao'
  | 'produtos'
  | 'engenharia'
  | 'equipe'
  | 'curriculo'
  | 'portfolio'
  | 'estudos'
  | 'resumos_visuais'
  | 'mapa_mental'
  | 'jogo'
  | 'alarmes'
  | 'configuracoes';

export type ModuleKey = BuiltinModuleKey | (string & {});

export const DEFAULT_MODULE_ORDER: BuiltinModuleKey[] = [
  'dashboard',
  'cronograma',
  'mapa_mental',
  'planejamento',
  'estudos',
  'resumos_visuais',
  'gestao',
  'produtos',
  'jogo',
  'orcamento',
  'conteudo',
  'engenharia',
  'equipe',
  'curriculo',
  'portfolio',
  'alarmes',
  'configuracoes',
];
