import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  auth,
  authFetch,
  getEmailSessionToken,
  logOut,
  registerWithEmailAccount,
  signInWithEmailAccount,
  signInWithGoogle,
  type AuthAccountUser,
} from '../lib/firebase';
import {
  buildSeedAlarms,
  buildSeedBomItems,
  buildSeedBusinessUnits,
  buildSeedChapters,
  buildSeedCmvRecipes,
  buildSeedConcursos,
  buildSeedContentPieces,
  buildSeedCrmDeals,
  buildSeedExamAttempts,
  buildSeedExternalCourses,
  buildSeedFlashcards,
  buildSeedHouseRooms,
  buildSeedKanbanColumns,
  buildSeedMeals,
  buildSeedMindMaps,
  buildSeedMistakes,
  buildSeedOkrs,
  buildSeedOrganizations,
  buildSeedPersonalProfile,
  buildSeedPillars,
  buildSeedPortfolio,
  buildSeedProductsServices,
  buildSeedSalesOrders,
  buildSeedStudyNotes,
  buildSeedSubtasks,
  buildSeedSyllabus,
  buildSeedTasks,
  buildSeedTeam,
  buildSeedTransactions,
  buildSeedUniCourses,
  buildSeedVehicles,
  buildSeedWorkouts,
  createEmptyWorkspace,
  createSeededWorkspace,
} from '../data/seedData';
import {
  buildDefaultStudyPrepConfig,
  buildDefaultStudySessions,
  buildEnemMedicinaFlashcards,
  buildEnemMedicinaSyllabusItems,
} from '../data/enemMedicina2027';
import { buildDefaultEnemLearningTopics } from '../data/enemCurriculum';
import { buildDefaultVisualSummaries } from '../utils/visualSummaryPdf';
import { buildSeedDailyMoneyWorkspace, createEmptyDailyMoneyWorkspace } from '../utils/dailyMoneyLogic';
import {
  buildDefaultFutureTeamRoles,
  buildDefaultSoloLeadershipRoles,
  buildDetailedCurriculumFromSchedule,
  sanitizeCurriculumRole,
} from '../utils/cronogramaCurriculumBuilder';
import { removeItaStudyTasks } from '../utils/cronogramaHelpers';
import {
  DEFAULT_KANBAN_COLUMNS,
  DEFAULT_PILLARS,
  DEFAULT_VEHICLE_COLORS,
  type ModuleKey,
  type WorkspaceData,
} from '../types/platform';
import {
  buildAnimationOneMonthSchedule,
  buildDefaultMicaelTimeLogs,
  buildVehicleThreeMonthSchedule,
  captureDeletedItemsIntoTrash,
  deriveFlashcardDecks,
  emptyWorkspaceTrash,
  formatFirebaseAuthError,
  isUnauthorizedDomainError,
  normalizeModuleOrder,
  permanentlyDeleteTrashItem,
  restoreAllTrashItems,
  restoreTrashItemFromWorkspace,
} from '../utils/mnLogic';

const STORAGE_KEY = 'mn_organiza_local_workspaces_v2';
const THEME_KEY = 'mn_organiza_theme_v2';

export interface UndoToast {
  id: string;
  message: string;
  undo: () => void;
}

export type SessionMode = 'loading' | 'unauthenticated' | 'authenticated' | 'demo';

interface PlatformContextValue {
  sessionMode: SessionMode;
  firebaseUser: AuthAccountUser | null;
  authError: string | null;
  authErrorCode: string | null;
  authBusy: boolean;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  activeModule: ModuleKey;
  setActiveModule: (m: ModuleKey) => void;
  activePillarFilter: string | null;
  setActivePillarFilter: (pillarName: string | null) => void;
  pillarModalOpen: boolean;
  setPillarModalOpen: (v: boolean) => void;
  editingPillarId: string | null;
  setEditingPillarId: (id: string | null) => void;
  workspaces: WorkspaceData[];
  activeWorkspace: WorkspaceData;
  activeWorkspaceId: string;
  selectWorkspace: (id: string) => void;
  updateWorkspace: (
    updater: (prev: WorkspaceData) => WorkspaceData,
    undoLabel?: string,
    options?: { skipTrash?: boolean },
  ) => void;
  createNewWorkspace: (name: string, mode: 'seeded' | 'empty') => Promise<void>;
  deleteWorkspace: (id: string) => Promise<void>;
  restoreTrashItem: (trashId: string) => void;
  restoreAllTrash: () => void;
  permanentlyDeleteTrash: (trashId: string) => void;
  emptyTrash: () => void;
  clearTemplateSeeds: () => void;
  importModuleTemplate: (moduleKey: ModuleKey) => void;
  startDemoMode: (mode: 'seeded' | 'empty') => void;
  handleGoogleSignIn: () => Promise<void>;
  handleEmailSignIn: (email: string, password: string) => Promise<boolean>;
  handleEmailRegister: (name: string, email: string, password: string) => Promise<boolean>;
  handleSignOut: () => Promise<void>;
  showOnboarding: boolean;
  setShowOnboarding: (v: boolean) => void;
  undoToast: UndoToast | null;
  dismissToast: () => void;
  globalSearchOpen: boolean;
  setGlobalSearchOpen: (v: boolean) => void;
  quickCreateOpen: boolean;
  setQuickCreateOpen: (v: boolean) => void;
  exportJsonBackup: () => void;
  importJsonBackup: (jsonText: string) => boolean;
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

function normalizeWorkspace(ws: Partial<WorkspaceData>): WorkspaceData {
  const base = ws.mode === 'empty' ? createEmptyWorkspace(ws.id || 'ws-empty', ws.name) : createSeededWorkspace(ws.id || 'ws-seeded', ws.name);
  const merged: WorkspaceData = {
    ...base,
    ...ws,
    pillars: Array.isArray(ws.pillars) && ws.pillars.length > 0 ? ws.pillars : DEFAULT_PILLARS.map((p) => ({ ...p })),
    kanbanColumns: Array.isArray(ws.kanbanColumns) && ws.kanbanColumns.length > 0 ? ws.kanbanColumns : DEFAULT_KANBAN_COLUMNS.map((c) => ({ ...c })),
    subtasks: Array.isArray(ws.subtasks) ? ws.subtasks : base.subtasks,
    organizations: Array.isArray(ws.organizations) ? ws.organizations : base.organizations,
    micaelTimeLogs: Array.isArray(ws.micaelTimeLogs)
      ? ws.micaelTimeLogs
      : base.mode === 'seeded'
        ? buildDefaultMicaelTimeLogs()
        : [],
    mindMaps: Array.isArray(ws.mindMaps) ? ws.mindMaps : base.mindMaps,
    alarms: Array.isArray(ws.alarms) ? ws.alarms : base.alarms,
    productsServices: Array.isArray(ws.productsServices) ? ws.productsServices : base.productsServices,
    salesOrders: Array.isArray(ws.salesOrders) ? ws.salesOrders : base.salesOrders,
    externalCourses: Array.isArray(ws.externalCourses) ? ws.externalCourses : base.externalCourses,
    curriculum: ws.curriculum && ws.curriculum.fullName ? ws.curriculum : base.curriculum,
  };
  // Migrate legacy 'Empreender' pillar references to 'Gestão'
  const LEGACY_MEMBER_MAP: Record<string, string> = {
    'Marina Costa': 'Nome 1',
    'Lucas Prado': 'Nome 2',
    'Clara Mendes': 'Nome 3',
    'Eng. Pedro Alves': 'Nome 4',
    'Eng. Sofia Lima': 'Nome 5',
    'Eng. Beatriz Rocha': 'Nome 6',
    'Rafael Nogueira': 'Nome 7',
  };
  const LEGACY_SUBTOPIC_MAP: Record<string, string> = {
    'Carro F1/FS': 'Carro',
    'Foguete Mojave': 'Foguete',
    'Satélite CubeSat': 'Satélite',
  };

  const replaceEstudosNotionLink = (url?: string) =>
    url === 'https://www.notion.so/mn-organiza/estudos-fsrs' ? 'link' : url;

  merged.tasks = merged.tasks.map((t) => ({
    ...t,
    pillar: t.pillar === 'Empreender' ? 'Gestão' : t.pillar,
    subtopic: LEGACY_SUBTOPIC_MAP[t.subtopic] || t.subtopic,
    assigneeName: LEGACY_MEMBER_MAP[t.assigneeName] || t.assigneeName,
    folderUrl: replaceEstudosNotionLink(t.folderUrl),
    extraLinks: t.extraLinks?.map((l) => ({ ...l, url: replaceEstudosNotionLink(l.url) || l.url })),
  }));
  const taskById = new Map(merged.tasks.map((t) => [t.id, t]));
  const existingSubIds = new Set(merged.subtasks.map((s) => s.id));
  if (merged.mode === 'seeded' && merged.tasks.length > 0 && !merged.subtasks.some((s) => s.id.startsWith('sub-eng-'))) {
    const missingEngSubs = base.subtasks.filter(
      (s) => s.id.startsWith('sub-eng-') && !existingSubIds.has(s.id) && taskById.has(s.taskId),
    );
    merged.subtasks = [...merged.subtasks, ...missingEngSubs];
  }
  merged.subtasks = merged.subtasks.map((s) => {
    const parent = taskById.get(s.taskId);
    const endDate = s.endDate || s.dueDate || parent?.endDate || '';
    const startDate = s.startDate || parent?.startDate || endDate;
    const startTime = s.startTime || parent?.startTime || '08:00';
    const endTime = s.endTime || s.dueTime || parent?.endTime || '10:00';
    return {
      ...s,
      startDate,
      endDate,
      startTime,
      endTime,
      dueDate: endDate || s.dueDate,
      dueTime: endTime || s.dueTime,
      folderUrl: replaceEstudosNotionLink(s.folderUrl),
      assigneeName: LEGACY_MEMBER_MAP[s.assigneeName] || s.assigneeName,
    };
  });
  merged.teamMembers = merged.teamMembers.map((m) => {
    const mapped = LEGACY_MEMBER_MAP[m.name];
    if (!mapped) return m;
    return {
      ...m,
      name: mapped,
      fullName: mapped,
      subsystem: m.subsystem === 'Carro F1/FS & Moto' ? 'Carro & Moto' : m.subsystem,
    };
  });
  merged.vehicles = merged.vehicles.map((v) => {
    let name = v.name;
    if (name === 'Carro Formula Student / F1 Concept') name = 'Carro';
    else if (name === 'Foguete Mojave Sphinx (Ref. Half Cat Rocketry)') name = 'Foguete';
    else if (name === 'Satélite CubeSat 1U / 3U' || name === 'Satélite CubeSat') name = 'Satélite';
    else if (name === 'Moto Protótipo Chassi Treliça' || name === 'Moto Protótipo') name = 'Moto';
    let color = v.color || DEFAULT_VEHICLE_COLORS[v.vehicleType] || '#EF4444';
    if (v.id === 'veh-car' && (color.toUpperCase() === '#F59E0B' || color.toUpperCase() === '#2563EB')) {
      color = DEFAULT_VEHICLE_COLORS.car;
    }
    if (v.id === 'veh-moto' && (color.toUpperCase() === '#10B981' || color.toUpperCase() === '#EA580C')) {
      color = DEFAULT_VEHICLE_COLORS.moto;
    }
    return {
      ...v,
      name,
      color,
    };
  });
  merged.transactions = merged.transactions.map((tx) => ({
    ...tx,
    costCenter: tx.costCenter === 'Satélite CubeSat' ? 'Satélite' : tx.costCenter,
  }));
  merged.organizations = merged.organizations.map((o) => {
    if (o.name === 'Equipe Foguetemodelismo Mojave') return { ...o, name: 'Equipe Foguete' };
    if (o.name === 'Equipe Formula Student / F1 Concept') return { ...o, name: 'Equipe Carro' };
    return o;
  });
  merged.chapters = merged.chapters.map((c) => {
    let next = c.pillar === 'Empreender' ? { ...c, pillar: 'Gestão', title: c.title === 'Empreender' ? 'Gestão' : c.title } : c;
    if (next.title === 'Carro F1 / Formula Student (CV/EV/DV)') next = { ...next, title: 'Carro (CV/EV/DV)' };
    if (next.title === 'Foguete Mojave Sphinx (N2O/Álcool)') next = { ...next, title: 'Foguete (N2O/Álcool)' };
    if (next.title === 'Satélite CubeSat 1U/3U (CDS Cal Poly)') next = { ...next, title: 'Satélite (CDS Cal Poly)' };
    return next;
  });
  merged.flashcardDecks = deriveFlashcardDecks(merged.flashcards, merged.flashcardDecks);
  merged.customModules = Array.isArray(ws.customModules) ? ws.customModules : [];
  merged.moduleOverrides =
    ws.moduleOverrides && typeof ws.moduleOverrides === 'object' ? { ...ws.moduleOverrides } : {};
  if (merged.moduleOverrides.resumos_visuais?.label === 'Resumos Visuais') {
    merged.moduleOverrides.resumos_visuais = {
      ...merged.moduleOverrides.resumos_visuais,
      label: 'Resumo',
    };
  }
  merged.trashItems = Array.isArray(ws.trashItems) ? ws.trashItems : [];
  const normalizedOrder = normalizeModuleOrder(merged.moduleOrder, merged.customModules);
  const rvIdx = normalizedOrder.indexOf('resumos_visuais');
  const cfgIdx = normalizedOrder.indexOf('configuracoes');
  const estIdx = normalizedOrder.indexOf('estudos');
  if (rvIdx > cfgIdx && cfgIdx >= 0 && estIdx >= 0) {
    normalizedOrder.splice(rvIdx, 1);
    const nextEstIdx = normalizedOrder.indexOf('estudos');
    normalizedOrder.splice(nextEstIdx + 1, 0, 'resumos_visuais');
  }
  merged.moduleOrder = normalizedOrder;
  merged.studyCategories = Array.isArray(ws.studyCategories) ? ws.studyCategories : [];
  merged.studyCategoryOverrides =
    ws.studyCategoryOverrides && typeof ws.studyCategoryOverrides === 'object'
      ? { ...ws.studyCategoryOverrides }
      : {};
  if ('resumos' in merged.studyCategoryOverrides) {
    delete merged.studyCategoryOverrides.resumos;
  }
  merged.studySessionLogs = Array.isArray(ws.studySessionLogs)
    ? ws.studySessionLogs
    : base.mode === 'seeded'
      ? buildDefaultStudySessions()
      : [];
  merged.studyPrepConfig = ws.studyPrepConfig && ws.studyPrepConfig.targetExam
    ? ws.studyPrepConfig
    : buildDefaultStudyPrepConfig();
  merged.enemMedicinaProgress = ws.enemMedicinaProgress
    ? {
        watchedLessonIds: Array.isArray(ws.enemMedicinaProgress.watchedLessonIds)
          ? ws.enemMedicinaProgress.watchedLessonIds
          : [],
        answeredQuestions:
          ws.enemMedicinaProgress.answeredQuestions && typeof ws.enemMedicinaProgress.answeredQuestions === 'object'
            ? ws.enemMedicinaProgress.answeredQuestions
            : {},
        completedPhaseIds: Array.isArray(ws.enemMedicinaProgress.completedPhaseIds)
          ? ws.enemMedicinaProgress.completedPhaseIds
          : [],
        completedScheduleIds: Array.isArray(ws.enemMedicinaProgress.completedScheduleIds)
          ? ws.enemMedicinaProgress.completedScheduleIds
          : [],
      }
    : base.enemMedicinaProgress || {
        watchedLessonIds: [],
        answeredQuestions: {},
        completedPhaseIds: [],
        completedScheduleIds: [],
      };
  merged.enemTopics =
    Array.isArray(ws.enemTopics) && ws.enemTopics.length > 0
      ? ws.enemTopics
      : base.mode === 'seeded'
        ? buildDefaultEnemLearningTopics()
        : [];
  merged.visualSummaries =
    Array.isArray(ws.visualSummaries) && ws.visualSummaries.length > 0
      ? ws.visualSummaries
      : base.mode === 'seeded'
        ? buildDefaultVisualSummaries()
        : [];
  merged.dailyMoney =
    ws.dailyMoney && ws.dailyMoney.config
      ? {
          config: ws.dailyMoney.config,
          actions: Array.isArray(ws.dailyMoney.actions) ? ws.dailyMoney.actions : [],
          entries: Array.isArray(ws.dailyMoney.entries) ? ws.dailyMoney.entries : [],
        }
      : base.mode === 'seeded'
        ? buildSeedDailyMoneyWorkspace()
        : createEmptyDailyMoneyWorkspace();
  merged.essaySubmissions = Array.isArray(ws.essaySubmissions) ? ws.essaySubmissions : [];
  merged.concursoProgress = ws.concursoProgress
    ? {
        targetConcursoId: ws.concursoProgress.targetConcursoId || 'open-pmsp-2027',
        watchedModuleIds: Array.isArray(ws.concursoProgress.watchedModuleIds)
          ? ws.concursoProgress.watchedModuleIds
          : [],
        completedScheduleIds: Array.isArray(ws.concursoProgress.completedScheduleIds)
          ? ws.concursoProgress.completedScheduleIds
          : [],
        answeredQuestions:
          ws.concursoProgress.answeredQuestions && typeof ws.concursoProgress.answeredQuestions === 'object'
            ? ws.concursoProgress.answeredQuestions
            : {},
      }
    : {
        targetConcursoId: 'open-pmsp-2027',
        watchedModuleIds: [],
        completedScheduleIds: [],
        answeredQuestions: {},
      };

  // Migrate legacy 'ita' / 'ITA' study records to 'prova' / 'Prova'
  merged.syllabusItems = merged.syllabusItems.map((s) => {
    const rawTrack = String(s.track);
    if (rawTrack === 'ita') {
      return {
        ...s,
        track: 'prova',
        subTrack: s.subTrack.replace(/\bITA\b/g, 'Provas'),
        subject: s.subject.replace(/\bITA\b/g, '— Provas'),
      };
    }
    return s;
  });
  merged.mistakeLogs = merged.mistakeLogs.map((m) =>
    String(m.origin) === 'ITA' ? { ...m, origin: 'Prova' as const } : m,
  );
  merged.examAttempts = merged.examAttempts.map((ex) =>
    ex.track === 'ITA'
      ? { ...ex, track: 'Prova', title: ex.title.replace(/\bITA\b/g, 'Prova') }
      : ex,
  );
  merged.flashcards = merged.flashcards.map((fc) =>
    fc.deckName.startsWith('ITA ·') ? { ...fc, deckName: fc.deckName.replace(/^ITA ·/, 'Provas ·') } : fc,
  );
  merged.flashcardDecks = deriveFlashcardDecks(merged.flashcards, merged.flashcardDecks);

  // Remove any ITA study tasks & linked subtasks from Cronograma
  const cleanedSchedule = removeItaStudyTasks(merged.tasks, merged.subtasks);
  merged.tasks = cleanedSchedule.tasks;
  merged.subtasks = cleanedSchedule.subtasks;
  if (Array.isArray(merged.micaelTimeLogs)) {
    merged.micaelTimeLogs = merged.micaelTimeLogs.map((log) =>
      /\bITA\b/i.test(log.product)
        ? { ...log, product: log.product.replace(/\bITA\b/gi, 'ENEM') }
        : log,
    );
  }

  // Merge ENEM 2027 Medicina syllabus & flashcards into seeded workspaces if not yet present
  if (merged.mode === 'seeded') {
    if (!merged.flashcards.some((f) => f.id.startsWith('fc-enem-med-'))) {
      const existingCardIds = new Set(merged.flashcards.map((f) => f.id));
      const missingMedCards = buildEnemMedicinaFlashcards().filter((c) => !existingCardIds.has(c.id));
      merged.flashcards = [...merged.flashcards, ...missingMedCards];
      merged.flashcardDecks = deriveFlashcardDecks(merged.flashcards, merged.flashcardDecks);
    }
    if (!merged.syllabusItems.some((s) => s.id.startsWith('syl-enem27-'))) {
      const existingSylIds = new Set(merged.syllabusItems.map((s) => s.id));
      const missingMedSyl = buildEnemMedicinaSyllabusItems().filter((s) => !existingSylIds.has(s.id));
      merged.syllabusItems = [...merged.syllabusItems, ...missingMedSyl];
    }
  }

  // Backfill detailed 3-month vehicle build schedules & 1-month 3D Animation schedule in seeded workspaces
  if (merged.mode === 'seeded' && merged.tasks.length > 0) {
    const existingTaskIds = new Set(merged.tasks.map((t) => t.id));
    const existingSubTaskIds = new Set(merged.subtasks.map((s) => s.id));
    const vehicleStartDates: Record<string, string> = {
      'veh-rc': '2027-01-01',
      'veh-car': '2027-02-01',
      'veh-rocket': '2027-03-01',
      'veh-sat': '2027-04-01',
      'veh-moto': '2027-05-01',
    };
    const extraTasks: WorkspaceData['tasks'] = [];
    const extraSubs: WorkspaceData['subtasks'] = [];

    if (!merged.tasks.some((t) => t.id.startsWith('task-eng3m-'))) {
      merged.vehicles.forEach((v, idx) => {
        const start = vehicleStartDates[v.id] || '2027-01-01';
        const gen = buildVehicleThreeMonthSchedule(v, start, `5.${idx + 1}`);
        gen.tasks.forEach((t) => {
          if (!existingTaskIds.has(t.id)) {
            extraTasks.push(t);
            existingTaskIds.add(t.id);
          }
        });
        gen.subtasks.forEach((s) => {
          if (!existingSubTaskIds.has(s.id)) {
            extraSubs.push(s);
            existingSubTaskIds.add(s.id);
          }
        });
      });
    }

    if (!merged.tasks.some((t) => t.id.startsWith('task-art1m-'))) {
      const animGen = buildAnimationOneMonthSchedule('2027-01-04');
      animGen.tasks.forEach((t) => {
        if (!existingTaskIds.has(t.id)) {
          extraTasks.push(t);
          existingTaskIds.add(t.id);
        }
      });
      animGen.subtasks.forEach((s) => {
        if (!existingSubTaskIds.has(s.id)) {
          extraSubs.push(s);
          existingSubTaskIds.add(s.id);
        }
      });
    }

    if (extraTasks.length > 0) merged.tasks = [...merged.tasks, ...extraTasks];
    if (extraSubs.length > 0) merged.subtasks = [...merged.subtasks, ...extraSubs];
  }
  // Backfill targetWeightKg, targetHeightCm, and hydration fields on personalProfile
  merged.personalProfile = {
    ...base.personalProfile,
    ...merged.personalProfile,
    targetWeightKg: merged.personalProfile?.targetWeightKg ?? base.personalProfile.targetWeightKg ?? 74,
    targetHeightCm: merged.personalProfile?.targetHeightCm ?? base.personalProfile.targetHeightCm ?? 180,
    waterGlassesToday: merged.personalProfile?.waterGlassesToday ?? base.personalProfile.waterGlassesToday ?? 6,
    waterTargetGlasses: merged.personalProfile?.waterTargetGlasses ?? base.personalProfile.waterTargetGlasses ?? 10,
  };
  // Merge seeded English 4-skill flashcards into existing seeded workspaces if missing
  if (merged.mode === 'seeded' && !merged.flashcards.some((f) => f.id.startsWith('fc-en-'))) {
    const existingCardIds = new Set(merged.flashcards.map((f) => f.id));
    const missingEnglishCards = base.flashcards.filter(
      (f) => f.id.startsWith('fc-en-') && !existingCardIds.has(f.id),
    );
    merged.flashcards = [...merged.flashcards, ...missingEnglishCards];
  }

  // Backfill full Monday–Sunday meals & workouts into existing seeded workspaces
  if (merged.mode === 'seeded') {
    const mealDaysPresent = new Set(merged.mealPlan.map((m) => m.day));
    if (merged.mealPlan.length > 0 && mealDaysPresent.size <= 1 && mealDaysPresent.has('Segunda')) {
      const existingMealIds = new Set(merged.mealPlan.map((m) => m.id));
      const extraMeals = base.mealPlan.filter((m) => !existingMealIds.has(m.id));
      merged.mealPlan = [
        ...merged.mealPlan.map((m) => ({
          ...m,
          time: m.time || base.mealPlan.find((bm) => bm.id === m.id)?.time,
        })),
        ...extraMeals,
      ];
    }
    if (!merged.workouts.some((w) => w.weekday)) {
      const baseById = new Map(base.workouts.map((w) => [w.id, w]));
      const existingWIds = new Set(merged.workouts.map((w) => w.id));
      merged.workouts = [
        ...merged.workouts.map((w) => {
          const seedW = baseById.get(w.id);
          return seedW
            ? {
                ...w,
                weekday: w.weekday ?? seedW.weekday,
                startTime: w.startTime ?? seedW.startTime,
                endTime: w.endTime ?? seedW.endTime,
                durationMin: w.durationMin ?? seedW.durationMin,
              }
            : w;
        }),
        ...base.workouts.filter((w) => !existingWIds.has(w.id)),
      ];
    }
  }

  // Backfill checklist on syllabusItems
  const baseSylById = new Map(base.syllabusItems.map((s) => [s.id, s]));
  merged.syllabusItems = merged.syllabusItems.map((s) => {
    if (s.checklist) return s;
    const seedMatch = baseSylById.get(s.id);
    return {
      ...s,
      checklist: seedMatch?.checklist ?? {
        aula: s.status !== 'Teoria',
        resumo: s.status === 'Resumo' || s.status === 'Flashcards' || s.status === 'Questões' || s.status === 'Dominado',
        autoexplicacao: s.status === 'Dominado',
        questoes: s.status === 'Questões' || s.status === 'Dominado',
        revisao: s.status === 'Flashcards' || s.status === 'Dominado',
        simulado: s.status === 'Dominado',
      },
    };
  });

  // Backfill Universidade periods, checklists, and watched lessons
  const baseUniById = new Map(base.uniCourses.map((u) => [u.id, u]));
  merged.uniCourses = merged.uniCourses.map((u) => {
    const seedMatch = baseUniById.get(u.id);
    return {
      ...u,
      periodLabel: u.periodLabel || seedMatch?.periodLabel || '1º Período',
      checklist: u.checklist || seedMatch?.checklist || {
        aula: true,
        resumo: false,
        autoexplicacao: false,
        questoes: false,
        revisao: false,
        simulado: false,
      },
      lessons: Array.isArray(u.lessons) ? u.lessons : (seedMatch?.lessons || []),
    };
  });

  // Backfill YouTube & Instagram platform/time/caption/scripts on contentPieces
  const baseCpById = new Map(base.contentPieces.map((c) => [c.id, c]));
  merged.contentPieces = merged.contentPieces.map((c) => {
    const seedMatch = baseCpById.get(c.id);
    const inferredPlatform =
      c.platform ||
      seedMatch?.platform ||
      (c.format === 'YouTube' || c.format === 'Shorts'
        ? 'YouTube'
        : c.format === 'Reels' || c.format === 'Carrossel'
          ? 'Instagram'
          : 'Outro');
    const shouldEnrichSeed = Boolean(c.isTemplateSeed && seedMatch && !c.caption && (!c.publishTime || (c.scriptMd || '').length < 70));
    return {
      ...c,
      platform: inferredPlatform,
      publishTime: c.publishTime || seedMatch?.publishTime || '18:00',
      caption: c.caption ?? seedMatch?.caption ?? '',
      ...(shouldEnrichSeed && seedMatch
        ? {
            deliverableCode: seedMatch.deliverableCode,
            title: seedMatch.title,
            channel: seedMatch.channel,
            format: seedMatch.format,
            hook: seedMatch.hook,
            promise: seedMatch.promise,
            scriptMd: seedMatch.scriptMd,
            cta: seedMatch.cta,
            publishDate: seedMatch.publishDate,
            publishTime: seedMatch.publishTime,
            caption: seedMatch.caption,
          }
        : {}),
    };
  });
  if (merged.mode === 'seeded') {
    const existingCpIds = new Set(merged.contentPieces.map((c) => c.id));
    const missingSeedPosts = base.contentPieces.filter(
      (c) => (c.id === 'cp-9' || c.id === 'cp-10') && !existingCpIds.has(c.id),
    );
    if (missingSeedPosts.length > 0) {
      merged.contentPieces = [...merged.contentPieces, ...missingSeedPosts];
    }
  }

  // Upgrade Curriculum with creative team names and remove any mention of "Mojave"
  const stripMojave = (txt: string) =>
    txt
      .replace(/\bmojave\s+sphinx\b/gi, 'Astra-X')
      .replace(/\bmojave\b/gi, '')
      .replace(/\s{2,}/g, ' ')
      .trim();

  const CREATIVE_ORG_MAP: Record<string, string> = {
    'MN Studio 3D & Criativo': 'Estúdio Prisma 3D & Criativo',
    'Equipe Foguete': 'Equipe Astra Propulsão Aeroespacial',
    'Equipe Foguetemodelismo Mojave': 'Equipe Astra Propulsão Aeroespacial',
    'Equipe Carro': 'Ímpeto Fórmula Racing (FSAE/FSG)',
    'Equipe Formula Student / F1 Concept': 'Ímpeto Fórmula Racing (FSAE/FSG)',
    'Scuderia Apex Dynamics': 'Ímpeto Fórmula Racing (FSAE/FSG)',
    'Scuderia Apex Dynamics (FSAE/FSG)': 'Ímpeto Fórmula Racing (FSAE/FSG)',
  };

  if (merged.curriculum) {
    const nextExps = merged.curriculum.experiences.map((exp) => ({
      ...exp,
      organization: stripMojave(CREATIVE_ORG_MAP[exp.organization] || exp.organization),
      role: sanitizeCurriculumRole(stripMojave(exp.role)),
      highlights: exp.highlights.map((h) => stripMojave(h)),
    }));
    const existingExpIds = new Set(nextExps.map((e) => e.id));
    if (merged.mode === 'seeded') {
      const missingCreativeTeams = base.curriculum.experiences.filter(
        (e) => ['exp-4', 'exp-5', 'exp-6'].includes(e.id) && !existingExpIds.has(e.id),
      );
      nextExps.push(...missingCreativeTeams);
    }

    const fallbackScheduleBuild =
      !merged.curriculum.soloLeadershipRoles?.length || !merged.curriculum.futureTeamRoles?.length
        ? buildDetailedCurriculumFromSchedule(merged, { baseIdentity: merged.curriculum })
        : null;

    const soloLeadershipRoles = (
      merged.curriculum.soloLeadershipRoles && merged.curriculum.soloLeadershipRoles.length > 0
        ? merged.curriculum.soloLeadershipRoles
        : fallbackScheduleBuild?.curriculum.soloLeadershipRoles ||
          buildDefaultSoloLeadershipRoles([], merged.tasks)
    ).map((r) => ({
      ...r,
      role: sanitizeCurriculumRole(stripMojave(r.role)),
      organization: stripMojave(r.organization),
    }));

    const futureTeamRoles = (
      merged.curriculum.futureTeamRoles && merged.curriculum.futureTeamRoles.length > 0
        ? merged.curriculum.futureTeamRoles
        : fallbackScheduleBuild?.curriculum.futureTeamRoles ||
          buildDefaultFutureTeamRoles([], merged.tasks)
    ).map((r) => ({
      ...r,
      role: sanitizeCurriculumRole(stripMojave(r.role)),
      organization: stripMojave(r.organization),
    }));

    merged.curriculum = {
      ...merged.curriculum,
      headline: stripMojave(merged.curriculum.headline),
      summary: stripMojave(merged.curriculum.summary),
      experiences: nextExps,
      soloLeadershipRoles,
      futureTeamRoles,
      projects: merged.curriculum.projects.map((p) => ({
        ...p,
        name: stripMojave(p.name),
        summary: stripMojave(p.summary),
      })),
      achievements: merged.curriculum.achievements.map((a) => ({
        ...a,
        title: stripMojave(a.title),
        description: stripMojave(a.description),
      })),
    };

    const isLegacySeedCv =
      merged.tasks.length > 0 &&
      merged.curriculum.experiences.every((e) => /^exp-[1-6]$/.test(e.id)) &&
      !merged.curriculum.experiences.some((e) => e.id.startsWith('exp-crono-'));
    if (isLegacySeedCv) {
      merged.curriculum = buildDetailedCurriculumFromSchedule(merged, {
        baseIdentity: merged.curriculum,
      }).curriculum;
    }
  }

  return merged;
}

function loadLocalWorkspaces(): WorkspaceData[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((w) => normalizeWorkspace(w));
      }
    }
  } catch {
    // ignore corrupted local storage
  }
  return [
    normalizeWorkspace(createSeededWorkspace('ws-seeded', 'MN Completo (Livro Guia)')),
    normalizeWorkspace(createEmptyWorkspace('ws-empty', 'Meu Espaço MN (Do Zero)')),
  ];
}

export const PlatformProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [sessionMode, setSessionMode] = useState<SessionMode>('loading');
  const [firebaseUser, setFirebaseUser] = useState<AuthAccountUser | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorCode, setAuthErrorCode] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [activeModule, setActiveModule] = useState<ModuleKey>('dashboard');
  const [activePillarFilter, setActivePillarFilter] = useState<string | null>(null);
  const [pillarModalOpen, setPillarModalOpen] = useState(false);
  const [editingPillarId, setEditingPillarId] = useState<string | null>(null);

  const [workspaces, setWorkspaces] = useState<WorkspaceData[]>(() => loadLocalWorkspaces());
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>(() => loadLocalWorkspaces()[0].id);

  const [undoToast, setUndoToast] = useState<UndoToast | null>(null);
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const toastTimerRef = useRef<number | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const undoToastRef = useRef<UndoToast | null>(null);
  undoToastRef.current = undoToast;

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  // Global keyboard shortcuts: Ctrl+K (search) and Ctrl+Z (undo toast)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setGlobalSearchOpen((v) => !v);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && undoToastRef.current) {
          e.preventDefault();
          undoToastRef.current.undo();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const hydrateCloudWorkspaces = useCallback(async () => {
    try {
      const resp = await authFetch('/api/me/workspaces');
      if (!resp.ok) throw new Error('Erro ao carregar dados do servidor.');
      const payload = await resp.json();
      const serverWorkspaces: WorkspaceData[] = (payload.workspaces || []).map((w: Partial<WorkspaceData>) =>
        normalizeWorkspace(w),
      );
      if (serverWorkspaces.length > 0) {
        setWorkspaces(serverWorkspaces);
        setActiveWorkspaceId(serverWorkspaces[0].id);
        setShowOnboarding(false);
      } else {
        setShowOnboarding(true);
      }
      setSessionMode('authenticated');
    } catch (err) {
      console.error(err);
      setAuthError('Não foi possível sincronizar com o banco agora. Operando em cache local.');
      setAuthErrorCode(null);
      setSessionMode('authenticated');
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';

    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setFirebaseUser({
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
          provider: 'google',
        });
        setAuthError(null);
        setAuthErrorCode(null);
        await hydrateCloudWorkspaces();
      } else if (!getEmailSessionToken()) {
        setFirebaseUser(null);
        if (autostart) {
          const local = loadLocalWorkspaces();
          setWorkspaces(local);
          setActiveWorkspaceId(local[0].id);
          setSessionMode('demo');
        } else {
          setSessionMode((prev) => (prev === 'demo' ? 'demo' : 'unauthenticated'));
        }
      }
    });

    return () => unsub();
  }, [hydrateCloudWorkspaces]);

  useEffect(() => {
    if (sessionMode === 'demo') {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(workspaces));
      } catch {
        // ignore quota errors
      }
    }
  }, [workspaces, sessionMode]);

  const activeWorkspace =
    workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0] || createSeededWorkspace();

  const persistWorkspaceToCloud = useCallback(
    (ws: WorkspaceData) => {
      if (sessionMode !== 'authenticated' || !firebaseUser) return;
      const numericId = Number(ws.id);
      if (!Number.isInteger(numericId) || numericId <= 0) return;

      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = window.setTimeout(async () => {
        try {
          await authFetch(`/api/workspaces/${numericId}`, {
            method: 'PUT',
            body: JSON.stringify(ws),
          });
        } catch (err) {
          console.error('Background cloud sync failed:', err);
        }
      }, 650);
    },
    [sessionMode, firebaseUser],
  );

  const showUndo = useCallback((message: string, undo: () => void) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setUndoToast({ id: String(Date.now()), message, undo });
    toastTimerRef.current = window.setTimeout(() => setUndoToast(null), 6500);
  }, []);

  const updateWorkspace = useCallback(
    (
      updater: (prev: WorkspaceData) => WorkspaceData,
      undoLabel?: string,
      options?: { skipTrash?: boolean },
    ) => {
      setWorkspaces((prevList) => {
        const current = prevList.find((w) => w.id === activeWorkspaceId) || prevList[0];
        if (!current) return prevList;
        const snapshot = current;
        const rawNext = updater(current);
        const nextWs = options?.skipTrash ? rawNext : captureDeletedItemsIntoTrash(current, rawNext);
        persistWorkspaceToCloud(nextWs);

        if (undoLabel) {
          showUndo(undoLabel, () => {
            setWorkspaces((listNow) => listNow.map((w) => (w.id === snapshot.id ? snapshot : w)));
            persistWorkspaceToCloud(snapshot);
            setUndoToast(null);
          });
        }
        return prevList.map((w) => (w.id === current.id ? nextWs : w));
      });
    },
    [activeWorkspaceId, persistWorkspaceToCloud, showUndo],
  );

  const restoreTrashItem = useCallback(
    (trashId: string) => {
      updateWorkspace(
        (ws) => restoreTrashItemFromWorkspace(ws, trashId).workspace,
        'Item restaurado da lixeira.',
        { skipTrash: true },
      );
    },
    [updateWorkspace],
  );

  const restoreAllTrash = useCallback(() => {
    updateWorkspace(
      (ws) => restoreAllTrashItems(ws).workspace,
      'Todos os itens da lixeira foram restaurados.',
      { skipTrash: true },
    );
  }, [updateWorkspace]);

  const permanentlyDeleteTrash = useCallback(
    (trashId: string) => {
      updateWorkspace(
        (ws) => permanentlyDeleteTrashItem(ws, trashId),
        undefined,
        { skipTrash: true },
      );
    },
    [updateWorkspace],
  );

  const emptyTrash = useCallback(() => {
    updateWorkspace(
      (ws) => emptyWorkspaceTrash(ws),
      undefined,
      { skipTrash: true },
    );
  }, [updateWorkspace]);

  const createNewWorkspace = useCallback(
    async (name: string, mode: 'seeded' | 'empty') => {
      if (sessionMode === 'authenticated' && firebaseUser) {
        try {
          const resp = await authFetch('/api/workspaces', {
            method: 'POST',
            body: JSON.stringify({ name, mode }),
          });
          if (resp.ok) {
            const { workspace } = await resp.json();
            const norm = normalizeWorkspace(workspace);
            setWorkspaces((prev) => {
              const cloudOnly = prev.filter((w) => Number.isInteger(Number(w.id)) && Number(w.id) > 0);
              return [...cloudOnly, norm];
            });
            setActiveWorkspaceId(norm.id);
            setShowOnboarding(false);
            setAuthError(null);
            return;
          }
          setAuthError('Não foi possível criar o workspace na nuvem agora. Usando cópia local.');
        } catch (err) {
          console.error('createNewWorkspace cloud error:', err);
          setAuthError('Falha ao salvar workspace na nuvem. Usando cópia local.');
        }
      }
      const id = `ws-${Date.now()}`;
      const ws = normalizeWorkspace(
        mode === 'empty' ? createEmptyWorkspace(id, name) : createSeededWorkspace(id, name),
      );
      setWorkspaces((prev) => [...prev, ws]);
      setActiveWorkspaceId(ws.id);
      setShowOnboarding(false);
    },
    [sessionMode, firebaseUser],
  );

  const deleteWorkspace = useCallback(
    async (id: string) => {
      if (workspaces.length <= 1) return;
      if (sessionMode === 'authenticated' && firebaseUser && Number.isInteger(Number(id))) {
        await authFetch(`/api/workspaces/${id}`, { method: 'DELETE' });
      }
      setWorkspaces((prev) => {
        const filtered = prev.filter((w) => w.id !== id);
        if (activeWorkspaceId === id && filtered[0]) {
          setActiveWorkspaceId(filtered[0].id);
        }
        return filtered;
      });
    },
    [workspaces.length, sessionMode, firebaseUser, activeWorkspaceId],
  );

  const clearTemplateSeeds = useCallback(() => {
    updateWorkspace(
      (ws) => ({
        ...ws,
        tasks: ws.tasks.filter((x) => !x.isTemplateSeed),
        subtasks: ws.subtasks.filter((x) => !x.isTemplateSeed),
        organizations: ws.organizations.filter((x) => !x.isTemplateSeed),
        micaelTimeLogs: (ws.micaelTimeLogs || []).filter((x) => !x.isTemplateSeed),
        transactions: ws.transactions.filter((x) => !x.isTemplateSeed),
        bomItems: ws.bomItems.filter((x) => !x.isTemplateSeed),
        cmvRecipes: ws.cmvRecipes.filter((x) => !x.isTemplateSeed),
        personalOkrs: ws.personalOkrs.filter((x) => !x.isTemplateSeed),
        mealPlan: ws.mealPlan.filter((x) => !x.isTemplateSeed),
        workouts: ws.workouts.filter((x) => !x.isTemplateSeed),
        houseRooms: ws.houseRooms.filter((x) => !x.isTemplateSeed),
        vehicles: ws.vehicles.filter((x) => !x.isTemplateSeed),
        teamMembers: ws.teamMembers.filter((x) => !x.isTemplateSeed),
        crmDeals: ws.crmDeals.filter((x) => !x.isTemplateSeed),
        contentPieces: ws.contentPieces.filter((x) => !x.isTemplateSeed),
        portfolioItems: ws.portfolioItems.filter((x) => !x.isTemplateSeed),
        concursosInscritos: ws.concursosInscritos.filter((x) => !x.isTemplateSeed),
        syllabusItems: ws.syllabusItems.filter((x) => !x.isTemplateSeed),
        studyNotes: ws.studyNotes.filter((x) => !x.isTemplateSeed),
        flashcards: ws.flashcards.filter((x) => !x.isTemplateSeed),
        examAttempts: ws.examAttempts.filter((x) => !x.isTemplateSeed),
        mistakeLogs: ws.mistakeLogs.filter((x) => !x.isTemplateSeed),
        uniCourses: ws.uniCourses.filter((x) => !x.isTemplateSeed),
        externalCourses: (ws.externalCourses || []).filter((x) => !x.isTemplateSeed),
        studySessionLogs: (ws.studySessionLogs || []).filter((x) => !x.isTemplateSeed),
        mindMaps: ws.mindMaps.filter((x) => !x.isTemplateSeed),
        alarms: ws.alarms.filter((x) => !x.isTemplateSeed),
        productsServices: ws.productsServices.filter((x) => !x.isTemplateSeed),
        salesOrders: ws.salesOrders.filter((x) => !x.isTemplateSeed),
        dailyMoney: ws.dailyMoney
          ? {
              ...ws.dailyMoney,
              actions: ws.dailyMoney.actions.filter((x) => !x.isTemplateSeed),
              entries: ws.dailyMoney.entries.filter((x) => !x.isTemplateSeed),
            }
          : createEmptyDailyMoneyWorkspace(),
      }),
      'Dados de exemplo removidos (seus registros próprios foram preservados).',
    );
  }, [updateWorkspace]);

  const importModuleTemplate = useCallback(
    (moduleKey: ModuleKey) => {
      updateWorkspace((ws) => {
        switch (moduleKey) {
          case 'cronograma':
          case 'dashboard':
            return {
              ...ws,
              pillars: ws.pillars.length ? ws.pillars : buildSeedPillars(),
              kanbanColumns: ws.kanbanColumns.length ? ws.kanbanColumns : buildSeedKanbanColumns(),
              chapters: buildSeedChapters(),
              tasks: buildSeedTasks(),
              subtasks: buildSeedSubtasks(),
            };
          case 'planejamento':
            return {
              ...ws,
              personalProfile: buildSeedPersonalProfile(),
              personalOkrs: buildSeedOkrs(),
              mealPlan: buildSeedMeals(),
              workouts: buildSeedWorkouts(),
              houseRooms: buildSeedHouseRooms(),
            };
          case 'orcamento':
            return {
              ...ws,
              transactions: buildSeedTransactions(),
              bomItems: buildSeedBomItems(),
              cmvRecipes: buildSeedCmvRecipes(),
            };
          case 'conteudo':
            return { ...ws, contentPieces: buildSeedContentPieces() };
          case 'gestao':
            return {
              ...ws,
              businessUnits: buildSeedBusinessUnits(),
              crmDeals: buildSeedCrmDeals(),
              productsServices: ws.productsServices.length ? ws.productsServices : buildSeedProductsServices(),
              salesOrders: ws.salesOrders.length ? ws.salesOrders : buildSeedSalesOrders(),
            };
          case 'produtos':
            return {
              ...ws,
              productsServices: buildSeedProductsServices(),
              salesOrders: buildSeedSalesOrders(),
            };
          case 'engenharia':
            return {
              ...ws,
              vehicles: buildSeedVehicles(),
              bomItems: ws.bomItems.length ? ws.bomItems : buildSeedBomItems(),
            };
          case 'equipe':
            return {
              ...ws,
              organizations: buildSeedOrganizations(),
              teamMembers: buildSeedTeam(),
              micaelTimeLogs: buildDefaultMicaelTimeLogs(),
            };
          case 'portfolio':
            return { ...ws, portfolioItems: buildSeedPortfolio() };
          case 'estudos':
            return {
              ...ws,
              concursosInscritos: buildSeedConcursos(),
              syllabusItems: buildSeedSyllabus(),
              studyNotes: buildSeedStudyNotes(),
              flashcards: buildSeedFlashcards(),
              examAttempts: buildSeedExamAttempts(),
              mistakeLogs: buildSeedMistakes(),
              uniCourses: buildSeedUniCourses(),
              externalCourses: buildSeedExternalCourses(),
              studySessionLogs: buildDefaultStudySessions(),
              studyPrepConfig: buildDefaultStudyPrepConfig(),
              enemTopics: buildDefaultEnemLearningTopics(),
            };
          case 'resumos_visuais':
            return {
              ...ws,
              visualSummaries: buildDefaultVisualSummaries(),
            };
          case 'mapa_mental':
            return { ...ws, mindMaps: buildSeedMindMaps() };
          case 'jogo':
            return { ...ws, dailyMoney: buildSeedDailyMoneyWorkspace() };
          case 'alarmes':
            return { ...ws, alarms: buildSeedAlarms() };
          default:
            return ws;
        }
      }, 'Modelo do módulo importado com sucesso.', { skipTrash: true });
    },
    [updateWorkspace],
  );

  const startDemoMode = useCallback((mode: 'seeded' | 'empty') => {
    const local = loadLocalWorkspaces();
    const target =
      local.find((w) => w.mode === mode) ||
      normalizeWorkspace(mode === 'empty' ? createEmptyWorkspace() : createSeededWorkspace());
    setWorkspaces(local);
    setActiveWorkspaceId(target.id);
    setSessionMode('demo');
    setShowOnboarding(false);
  }, []);

  const handleGoogleSignIn = useCallback(async () => {
    if (authBusy) return;
    setAuthBusy(true);
    setAuthError(null);
    setAuthErrorCode(null);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      if (isUnauthorizedDomainError(err)) {
        setAuthErrorCode('auth/unauthorized-domain');
      }
      setAuthError(formatFirebaseAuthError(err, host));
    } finally {
      setAuthBusy(false);
    }
  }, [authBusy]);

  const handleEmailSignIn = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      if (authBusy) return false;
      setAuthBusy(true);
      setAuthError(null);
      setAuthErrorCode(null);
      try {
        const account = await signInWithEmailAccount(email, password);
        setFirebaseUser(account);
        await hydrateCloudWorkspaces();
        return true;
      } catch (err: unknown) {
        setAuthError(err instanceof Error ? err.message : 'E-mail ou senha incorretos.');
        return false;
      } finally {
        setAuthBusy(false);
      }
    },
    [authBusy, hydrateCloudWorkspaces],
  );

  const handleEmailRegister = useCallback(
    async (name: string, email: string, password: string): Promise<boolean> => {
      if (authBusy) return false;
      setAuthBusy(true);
      setAuthError(null);
      setAuthErrorCode(null);
      try {
        const account = await registerWithEmailAccount(name, email, password);
        setFirebaseUser(account);
        await hydrateCloudWorkspaces();
        return true;
      } catch (err: unknown) {
        setAuthError(err instanceof Error ? err.message : 'Não foi possível criar a conta.');
        return false;
      } finally {
        setAuthBusy(false);
      }
    },
    [authBusy, hydrateCloudWorkspaces],
  );

  const handleSignOut = useCallback(async () => {
    setAuthError(null);
    setAuthErrorCode(null);
    setShowOnboarding(false);
    await logOut();
    setFirebaseUser(null);
    setSessionMode('unauthenticated');
  }, []);

  const exportJsonBackup = useCallback(() => {
    const blob = new Blob([JSON.stringify(activeWorkspace, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mn-organiza-${activeWorkspace.name.toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [activeWorkspace]);

  const importJsonBackup = useCallback(
    (jsonText: string): boolean => {
      try {
        const parsed = JSON.parse(jsonText) as Partial<WorkspaceData>;
        if (!parsed || !Array.isArray(parsed.tasks)) return false;
        const norm = normalizeWorkspace({ ...parsed, id: activeWorkspace.id });
        updateWorkspace(() => norm, 'Backup JSON restaurado.', { skipTrash: true });
        return true;
      } catch {
        return false;
      }
    },
    [activeWorkspace.id, updateWorkspace],
  );

  return (
    <PlatformContext.Provider
      value={{
        sessionMode,
        firebaseUser,
        authError,
        authErrorCode,
        authBusy,
        theme,
        toggleTheme: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
        activeModule,
        setActiveModule,
        activePillarFilter,
        setActivePillarFilter,
        pillarModalOpen,
        setPillarModalOpen,
        editingPillarId,
        setEditingPillarId,
        workspaces,
        activeWorkspace,
        activeWorkspaceId: activeWorkspace.id,
        selectWorkspace: (id) => setActiveWorkspaceId(id),
        updateWorkspace,
        createNewWorkspace,
        deleteWorkspace,
        restoreTrashItem,
        restoreAllTrash,
        permanentlyDeleteTrash,
        emptyTrash,
        clearTemplateSeeds,
        importModuleTemplate,
        startDemoMode,
        handleGoogleSignIn,
        handleEmailSignIn,
        handleEmailRegister,
        handleSignOut,
        showOnboarding,
        setShowOnboarding,
        undoToast,
        dismissToast: () => setUndoToast(null),
        globalSearchOpen,
        setGlobalSearchOpen,
        quickCreateOpen,
        setQuickCreateOpen,
        exportJsonBackup,
        importJsonBackup,
      }}
    >
      {children}
    </PlatformContext.Provider>
  );
};

export function usePlatform() {
  const ctx = useContext(PlatformContext);
  if (!ctx) throw new Error('usePlatform must be used within PlatformProvider');
  return ctx;
}
