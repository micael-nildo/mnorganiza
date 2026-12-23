import { relations } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  name: text('name').notNull().default('Usuário'),
  avatarUrl: text('avatar_url').default(''),
  passwordHash: text('password_hash'),
  themePref: text('theme_pref').notNull().default('light'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const userSessions = pgTable('user_sessions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  tokenHash: text('token_hash').notNull().unique(),
  expiresAt: timestamp('expires_at').notNull(),
  revokedAt: timestamp('revoked_at'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const workspaces = pgTable('workspaces', {
  id: serial('id').primaryKey(),
  ownerId: integer('owner_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  mode: text('mode').notNull().default('seeded'), // 'seeded' | 'empty'
  extraDataJson: jsonb('extra_data_json').$type<Record<string, unknown>>().default({}),
  createdAt: timestamp('created_at').defaultNow(),
});

export const pillarsAndChapters = pgTable('pillars_and_chapters', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  parentId: integer('parent_id'),
  code: text('code').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull().default(''),
  icon: text('icon').notNull().default('Compass'),
  color: text('color').notNull().default('#10B981'),
  colorHex: text('color_hex').notNull().default('#10B981'),
  enabledModulesJson: jsonb('enabled_modules_json').$type<string[]>().default([]),
  isCustom: boolean('is_custom').notNull().default(false),
  isArchived: boolean('is_archived').notNull().default(false),
  orderIndex: integer('order_index').notNull().default(0),
  isTemplateSeed: boolean('is_template_seed').notNull().default(false),
});

export const tasks = pgTable('tasks', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  chapterId: integer('chapter_id'),
  eapCode: text('eap_code').notNull(),
  pillar: text('pillar').notNull(),
  subtopic: text('subtopic').notNull().default(''),
  title: text('title').notNull(),
  description: text('description').notNull().default(''),
  startDate: text('start_date').notNull(), // YYYY-MM-DD
  endDate: text('end_date').notNull(), // YYYY-MM-DD
  startTime: text('start_time').notNull().default('08:00'),
  endTime: text('end_time').notNull().default('10:00'),
  status: text('status').notNull().default('Não iniciado'),
  progress: integer('progress').notNull().default(0),
  progressMode: text('progress_mode').notNull().default('auto'), // 'auto' | 'manual'
  priority: text('priority').notNull().default('Média'),
  organizationName: text('organization_name').notNull().default(''),
  folderUrl: text('folder_url').notNull().default(''),
  extraLinksJson: jsonb('extra_links_json').$type<Array<{ id: string; label: string; url: string }>>().default([]),
  kanbanColumnId: text('kanban_column_id').notNull().default('todo'),
  kanbanOrder: doublePrecision('kanban_order').notNull().default(1000),
  dependenciesJson: jsonb('dependencies_json').$type<Array<{ targetTaskId: string; type: 'FS' | 'SS' | 'FF' }>>().default([]),
  deliverableCode: text('deliverable_code').notNull().default(''),
  assigneeName: text('assignee_name').notNull().default('Micael'),
  dependencyCode: text('dependency_code').notNull().default(''),
  tagsJson: jsonb('tags_json').$type<string[]>().default([]),
  isTemplateSeed: boolean('is_template_seed').notNull().default(false),
});

export const subtasks = pgTable('subtasks', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  taskId: text('task_id').notNull(),
  title: text('title').notNull(),
  isCompleted: boolean('is_completed').notNull().default(false),
  assigneeId: text('assignee_id').notNull().default(''),
  assigneeName: text('assignee_name').notNull().default('Micael'),
  dueDate: text('due_date').notNull().default(''),
  dueTime: text('due_time').notNull().default(''),
  folderUrl: text('folder_url').notNull().default(''),
  orderIndex: integer('order_index').notNull().default(0),
  isTemplateSeed: boolean('is_template_seed').notNull().default(false),
});

export const organizations = pgTable('organizations', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  orgType: text('org_type').notNull().default('Empresa'),
  micaelRolesJson: jsonb('micael_roles_json').$type<string[]>().default([]),
  micaelArea: text('micael_area').notNull().default('Direção'),
  micaelStatus: text('micael_status').notNull().default('Ativo'),
  startDate: text('start_date').notNull().default('2026-01-01'),
  endDate: text('end_date').notNull().default('Atual'),
  weeklyHours: doublePrecision('weekly_hours').notNull().default(8),
  responsibilities: text('responsibilities').notNull().default(''),
  folderUrl: text('folder_url').notNull().default(''),
  pillarId: text('pillar_id').notNull().default('equipe'),
  isTemplateSeed: boolean('is_template_seed').notNull().default(false),
});

export const budgetsTransactions = pgTable('budgets_transactions', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  costCenter: text('cost_center').notNull(),
  type: text('type').notNull(), // 'income' | 'expense'
  category: text('category').notNull(),
  description: text('description').notNull(),
  plannedAmount: doublePrecision('planned_amount').notNull().default(0),
  actualAmount: doublePrecision('actual_amount').notNull().default(0),
  dueDate: text('due_date').notNull(),
  recurrence: text('recurrence').notNull().default('Único'),
  paymentMethod: text('payment_method').notNull().default('PIX'),
  status: text('status').notNull().default('Pendente'),
  isTemplateSeed: boolean('is_template_seed').notNull().default(false),
});

export const engineeringVehicles = pgTable('engineering_vehicles', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  vehicleType: text('vehicle_type').notNull(), // rc_plane | car | rocket | satellite | moto
  name: text('name').notNull(),
  specsJson: jsonb('specs_json').$type<Record<string, unknown>>().default({}),
  phaseProgressJson: jsonb('phase_progress_json').$type<Record<string, unknown>>().default({}),
  isTemplateSeed: boolean('is_template_seed').notNull().default(false),
});

export const bomItems = pgTable('bom_items', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  vehicleType: text('vehicle_type').notNull(),
  subsystem: text('subsystem').notNull(),
  itemName: text('item_name').notNull(),
  spec: text('spec').notNull().default(''),
  supplierUrl: text('supplier_url').notNull().default(''),
  qty: integer('qty').notNull().default(1),
  unitCost: doublePrecision('unit_cost').notNull().default(0),
  shippingTax: doublePrecision('shipping_tax').notNull().default(0),
  status: text('status').notNull().default('Cotando'),
  isTemplateSeed: boolean('is_template_seed').notNull().default(false),
});

export const teamMembers = pgTable('team_members', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  organizationId: text('organization_id').notNull().default(''),
  name: text('name').notNull(),
  fullName: text('full_name').notNull().default(''),
  avatarUrl: text('avatar_url').notNull().default(''),
  email: text('email').notNull().default(''),
  phone: text('phone').notNull().default(''),
  area: text('area').notNull(),
  roleTitle: text('role_title').notNull(),
  permissionLevel: text('permission_level').notNull().default('Membro'),
  weeklyHours: integer('weekly_hours').notNull().default(20),
  subsystem: text('subsystem').notNull().default('Geral'),
  linksJson: jsonb('links_json').$type<{ linkedin?: string; github?: string; portfolio?: string }>().default({}),
  skillsJson: jsonb('skills_json').$type<string[]>().default([]),
  status: text('status').notNull().default('Ativo'),
  notes: text('notes').notNull().default(''),
  isTemplateSeed: boolean('is_template_seed').notNull().default(false),
});

export const crmDeals = pgTable('crm_deals', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  businessUnit: text('business_unit').notNull(),
  clientName: text('client_name').notNull(),
  title: text('title').notNull(),
  stage: text('stage').notNull().default('Lead'),
  value: doublePrecision('value').notNull().default(0),
  probability: integer('probability').notNull().default(25),
  depositPaid: boolean('deposit_paid').notNull().default(false),
  finalPaid: boolean('final_paid').notNull().default(false),
  isTemplateSeed: boolean('is_template_seed').notNull().default(false),
});

export const contentPieces = pgTable('content_pieces', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  deliverableCode: text('deliverable_code').notNull(),
  parentCode: text('parent_code').notNull().default(''),
  title: text('title').notNull(),
  technicalSpec: text('technical_spec').notNull().default(''),
  format: text('format').notNull().default('YouTube'),
  channel: text('channel').notNull().default('YouTube'),
  stage: text('stage').notNull().default('Ideia'),
  scriptMd: text('script_md').notNull().default(''),
  hook: text('hook').notNull().default(''),
  promise: text('promise').notNull().default(''),
  cta: text('cta').notNull().default(''),
  publishDate: text('publish_date').notNull().default('2026-12-20'),
  metricsJson: jsonb('metrics_json').$type<Record<string, number>>().default({}),
  isTemplateSeed: boolean('is_template_seed').notNull().default(false),
});

export const portfolioItems = pgTable('portfolio_items', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  category: text('category').notNull(),
  title: text('title').notNull(),
  summary: text('summary').notNull().default(''),
  mediaUrlsJson: jsonb('media_urls_json').$type<string[]>().default([]),
  model3dPreset: text('model_3d_preset').notNull().default(''),
  beforeAfterJson: jsonb('before_after_json').$type<{ before: string; after: string; labelBefore: string; labelAfter: string } | null>().default(null),
  softwaresJson: jsonb('softwares_json').$type<string[]>().default([]),
  specsText: text('specs_text').notNull().default(''),
  videoEmbedUrl: text('video_embed_url').notNull().default(''),
  isPublic: boolean('is_public').notNull().default(true),
  slug: text('slug').notNull(),
  isTemplateSeed: boolean('is_template_seed').notNull().default(false),
});

export const studySyllabusItems = pgTable('study_syllabus_items', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  track: text('track').notNull(),
  subTrack: text('sub_track').notNull().default('Geral'),
  subject: text('subject').notNull(),
  topic: text('topic').notNull(),
  subtopic: text('subtopic').notNull().default(''),
  priority: integer('priority').notNull().default(3),
  incidence: text('incidence').notNull().default('Alta'),
  status: text('status').notNull().default('Teoria'),
  accuracyPct: integer('accuracy_pct').notNull().default(0),
  lastReviewDate: text('last_review_date').notNull().default(''),
  isTemplateSeed: boolean('is_template_seed').notNull().default(false),
});

export const studyNotes = pgTable('study_notes', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  syllabusItemId: integer('syllabus_item_id'),
  title: text('title').notNull(),
  tagPath: text('tag_path').notNull().default('Estudo::Geral'),
  contentMd: text('content_md').notNull().default(''),
  cuesMd: text('cues_md').notNull().default(''),
  summaryMd: text('summary_md').notNull().default(''),
  backlinksJson: jsonb('backlinks_json').$type<string[]>().default([]),
  isTemplateSeed: boolean('is_template_seed').notNull().default(false),
});

export const flashcards = pgTable('flashcards', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  deckName: text('deck_name').notNull().default('Geral'),
  cardType: text('card_type').notNull().default('basic'),
  frontText: text('front_text').notNull(),
  backText: text('back_text').notNull(),
  occlusionJson: jsonb('occlusion_json').$type<{ imageUrl: string; boxes: Array<{ x: number; y: number; w: number; h: number; label: string }> } | null>().default(null),
  fsrsStability: doublePrecision('fsrs_stability').notNull().default(0.5),
  fsrsDifficulty: doublePrecision('fsrs_difficulty').notNull().default(5.0),
  reps: integer('reps').notNull().default(0),
  lapses: integer('lapses').notNull().default(0),
  nextReviewAt: text('next_review_at').notNull(),
  lastReviewAt: text('last_review_at').notNull().default(''),
  isTemplateSeed: boolean('is_template_seed').notNull().default(false),
});

export const examAttempts = pgTable('exam_attempts', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  track: text('track').notNull(),
  title: text('title').notNull(),
  date: text('date').notNull(),
  totalQuestions: integer('total_questions').notNull().default(0),
  correctCount: integer('correct_count').notNull().default(0),
  wrongCount: integer('wrong_count').notNull().default(0),
  blankCount: integer('blank_count').notNull().default(0),
  durationMin: integer('duration_min').notNull().default(60),
  cebraspePenalty: boolean('cebraspe_penalty').notNull().default(false),
  essayScoresJson: jsonb('essay_scores_json').$type<{ c1: number; c2: number; c3: number; c4: number; c5: number; theme: string } | null>().default(null),
  isTemplateSeed: boolean('is_template_seed').notNull().default(false),
});

export const mistakeLogs = pgTable('mistake_logs', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  date: text('date').notNull(),
  origin: text('origin').notNull(),
  subject: text('subject').notNull(),
  topic: text('topic').notNull(),
  questionText: text('question_text').notNull(),
  myAnswer: text('my_answer').notNull().default(''),
  correctAnswer: text('correct_answer').notNull().default(''),
  rootCause: text('root_cause').notNull().default('Lacuna Conceitual'),
  resolutionLatex: text('resolution_latex').notNull().default(''),
  correctionRule: text('correction_rule').notNull().default(''),
  linkedFlashcardId: integer('linked_flashcard_id'),
  status: text('status').notNull().default('Aberto'),
  isTemplateSeed: boolean('is_template_seed').notNull().default(false),
});

export const mindMaps = pgTable('mind_maps', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  mode: text('mode').notNull().default('freeform'), // 'platform_sync' | 'freeform'
  rootFilterPillarId: text('root_filter_pillar_id').notNull().default('all'),
  layoutType: text('layout_type').notNull().default('horizontal'), // 'radial' | 'horizontal' | 'vertical'
  nodesJson: jsonb('nodes_json').$type<Array<Record<string, unknown>>>().default([]),
  edgesJson: jsonb('edges_json').$type<Array<Record<string, unknown>>>().default([]),
  viewportJson: jsonb('viewport_json').$type<{ x: number; y: number; zoom: number }>().default({ x: 0, y: 0, zoom: 1 }),
  isTemplateSeed: boolean('is_template_seed').notNull().default(false),
});

export const alarms = pgTable('alarms', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  label: text('label').notNull(),
  timeHhmm: text('time_hhmm').notNull(), // HH:MM
  repeatDaysJson: jsonb('repeat_days_json').$type<number[]>().default([1, 2, 3, 4, 5]), // 0=Dom..6=Sab
  isEnabled: boolean('is_enabled').notNull().default(true),
  soundId: text('sound_id').notNull().default('chime'),
  volume: integer('volume').notNull().default(80),
  snoozeMin: integer('snooze_min').notNull().default(10),
  pillarId: text('pillar_id').notNull().default(''),
  taskId: text('task_id').notNull().default(''),
  tagsJson: jsonb('tags_json').$type<string[]>().default([]),
  isTemplateSeed: boolean('is_template_seed').notNull().default(false),
});

export const productsServices = pgTable('products_services', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  sku: text('sku').notNull(),
  kind: text('kind').notNull().default('product'), // 'product' | 'service'
  businessUnit: text('business_unit').notNull().default('Estúdio 3D'),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
  techSpec: text('tech_spec').notNull().default(''),
  pricingUnit: text('pricing_unit').notNull().default('unidade'),
  directCost: doublePrecision('direct_cost').notNull().default(0),
  taxPercent: doublePrecision('tax_percent').notNull().default(10),
  salePrice: doublePrecision('sale_price').notNull().default(0),
  stockQty: integer('stock_qty').notNull().default(0),
  minStock: integer('min_stock').notNull().default(2),
  slaText: text('sla_text').notNull().default('5 dias úteis'),
  folderUrl: text('folder_url').notNull().default(''),
  mediaUrlsJson: jsonb('media_urls_json').$type<string[]>().default([]),
  showInPortfolio: boolean('show_in_portfolio').notNull().default(false),
  status: text('status').notNull().default('Ativo'),
  isTemplateSeed: boolean('is_template_seed').notNull().default(false),
});

export const salesOrders = pgTable('sales_orders', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  productServiceId: text('product_service_id').notNull(),
  crmDealId: text('crm_deal_id').notNull().default(''),
  clientName: text('client_name').notNull().default('Cliente Direto'),
  qty: integer('qty').notNull().default(1),
  unitPrice: doublePrecision('unit_price').notNull().default(0),
  discount: doublePrecision('discount').notNull().default(0),
  totalAmount: doublePrecision('total_amount').notNull().default(0),
  saleDate: text('sale_date').notNull(),
  transactionId: text('transaction_id').notNull().default(''),
  isTemplateSeed: boolean('is_template_seed').notNull().default(false),
});

export const usersRelations = relations(users, ({ many }) => ({
  workspaces: many(workspaces),
  sessions: many(userSessions),
}));

export const userSessionsRelations = relations(userSessions, ({ one }) => ({
  user: one(users, {
    fields: [userSessions.userId],
    references: [users.id],
  }),
}));

export const workspacesRelations = relations(workspaces, ({ one, many }) => ({
  owner: one(users, {
    fields: [workspaces.ownerId],
    references: [users.id],
  }),
  tasks: many(tasks),
  budgets: many(budgetsTransactions),
  subtasks: many(subtasks),
  organizations: many(organizations),
  mindMaps: many(mindMaps),
  alarms: many(alarms),
  productsServices: many(productsServices),
  salesOrders: many(salesOrders),
}));
