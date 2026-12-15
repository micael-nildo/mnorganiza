import { and, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  alarms,
  bomItems,
  budgetsTransactions,
  contentPieces,
  crmDeals,
  engineeringVehicles,
  examAttempts,
  flashcards,
  mindMaps,
  mistakeLogs,
  organizations,
  pillarsAndChapters,
  portfolioItems,
  productsServices,
  salesOrders,
  studyNotes,
  studySyllabusItems,
  subtasks,
  tasks,
  teamMembers,
  users,
  workspaces,
} from './schema.ts';
import { createEmptyWorkspace, createSeededWorkspace } from '../data/seedData.ts';
import type { WorkspaceData } from '../types/platform.ts';

export async function getOrCreateUser(uid: string, email: string, name?: string, avatarUrl?: string) {
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        name: name || email.split('@')[0] || 'Usuário',
        avatarUrl: avatarUrl || '',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          ...(name ? { name } : {}),
          ...(avatarUrl ? { avatarUrl } : {}),
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Falha ao sincronizar usuário no banco de dados.', { cause: error });
  }
}

export async function listWorkspacesForUser(uid: string): Promise<WorkspaceData[]> {
  try {
    const userRow = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (!userRow.length) return [];

    const wsRows = await db
      .select()
      .from(workspaces)
      .where(eq(workspaces.ownerId, userRow[0].id));

    return wsRows.map((ws) => {
      const extra = (ws.extraDataJson ?? {}) as Partial<WorkspaceData>;
      const fallback = ws.mode === 'empty' ? createEmptyWorkspace(String(ws.id), ws.name) : createSeededWorkspace(String(ws.id), ws.name);
      return {
        ...fallback,
        ...extra,
        id: String(ws.id),
        name: ws.name,
        mode: ws.mode === 'empty' ? 'empty' : 'seeded',
      };
    });
  } catch (error) {
    console.error('Failed to list workspaces:', error);
    throw new Error('Erro ao carregar workspaces.', { cause: error });
  }
}

export async function createWorkspaceInDb(
  uid: string,
  name: string,
  mode: 'seeded' | 'empty',
): Promise<WorkspaceData> {
  try {
    const userRow = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (!userRow.length) {
      throw new Error('Usuário não encontrado.');
    }

    const template = mode === 'empty' ? createEmptyWorkspace('temp', name) : createSeededWorkspace('temp', name);
    const [inserted] = await db
      .insert(workspaces)
      .values({
        ownerId: userRow[0].id,
        name,
        mode,
        extraDataJson: template as unknown as Record<string, unknown>,
      })
      .returning();

    const wsId = inserted.id;
    await syncNormalizedTables(wsId, template);

    return {
      ...template,
      id: String(wsId),
      name: inserted.name,
      mode,
    };
  } catch (error) {
    console.error('Failed to create workspace:', error);
    throw new Error('Erro ao criar workspace no banco de dados.', { cause: error });
  }
}

export async function saveWorkspaceInDb(uid: string, workspaceId: number, data: WorkspaceData): Promise<WorkspaceData> {
  try {
    const userRow = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (!userRow.length) throw new Error('Usuário não encontrado.');

    const existing = await db
      .select()
      .from(workspaces)
      .where(and(eq(workspaces.id, workspaceId), eq(workspaces.ownerId, userRow[0].id)))
      .limit(1);

    if (!existing.length) {
      throw new Error('Workspace não encontrado ou acesso negado.');
    }

    await db
      .update(workspaces)
      .set({
        name: data.name,
        mode: data.mode,
        extraDataJson: data as unknown as Record<string, unknown>,
      })
      .where(eq(workspaces.id, workspaceId));

    await syncNormalizedTables(workspaceId, data);

    return { ...data, id: String(workspaceId) };
  } catch (error) {
    console.error('Failed to save workspace:', error);
    throw new Error('Erro ao salvar alterações do workspace.', { cause: error });
  }
}

export async function deleteWorkspaceInDb(uid: string, workspaceId: number): Promise<void> {
  try {
    const userRow = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (!userRow.length) throw new Error('Usuário não encontrado.');

    await db
      .delete(workspaces)
      .where(and(eq(workspaces.id, workspaceId), eq(workspaces.ownerId, userRow[0].id)));
  } catch (error) {
    console.error('Failed to delete workspace:', error);
    throw new Error('Erro ao excluir workspace.', { cause: error });
  }
}

export async function getPublicPortfolioBySlug(slug: string) {
  try {
    const rows = await db
      .select()
      .from(portfolioItems)
      .where(and(eq(portfolioItems.slug, slug), eq(portfolioItems.isPublic, true)))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Failed to fetch public portfolio item:', error);
    throw new Error('Erro ao carregar projeto público.', { cause: error });
  }
}

async function syncNormalizedTables(workspaceId: number, data: WorkspaceData) {
  await Promise.all([
    db.delete(pillarsAndChapters).where(eq(pillarsAndChapters.workspaceId, workspaceId)),
    db.delete(tasks).where(eq(tasks.workspaceId, workspaceId)),
    db.delete(subtasks).where(eq(subtasks.workspaceId, workspaceId)),
    db.delete(organizations).where(eq(organizations.workspaceId, workspaceId)),
    db.delete(budgetsTransactions).where(eq(budgetsTransactions.workspaceId, workspaceId)),
    db.delete(engineeringVehicles).where(eq(engineeringVehicles.workspaceId, workspaceId)),
    db.delete(bomItems).where(eq(bomItems.workspaceId, workspaceId)),
    db.delete(teamMembers).where(eq(teamMembers.workspaceId, workspaceId)),
    db.delete(crmDeals).where(eq(crmDeals.workspaceId, workspaceId)),
    db.delete(contentPieces).where(eq(contentPieces.workspaceId, workspaceId)),
    db.delete(portfolioItems).where(eq(portfolioItems.workspaceId, workspaceId)),
    db.delete(studySyllabusItems).where(eq(studySyllabusItems.workspaceId, workspaceId)),
    db.delete(studyNotes).where(eq(studyNotes.workspaceId, workspaceId)),
    db.delete(flashcards).where(eq(flashcards.workspaceId, workspaceId)),
    db.delete(examAttempts).where(eq(examAttempts.workspaceId, workspaceId)),
    db.delete(mistakeLogs).where(eq(mistakeLogs.workspaceId, workspaceId)),
    db.delete(mindMaps).where(eq(mindMaps.workspaceId, workspaceId)),
    db.delete(alarms).where(eq(alarms.workspaceId, workspaceId)),
    db.delete(productsServices).where(eq(productsServices.workspaceId, workspaceId)),
    db.delete(salesOrders).where(eq(salesOrders.workspaceId, workspaceId)),
  ]);

  if (data.pillars?.length) {
    await db.insert(pillarsAndChapters).values(
      data.pillars.map((p) => ({
        workspaceId,
        code: p.code,
        title: p.name,
        description: p.description,
        icon: p.icon,
        color: p.colorHex,
        colorHex: p.colorHex,
        enabledModulesJson: p.enabledModules,
        isCustom: Boolean(p.isCustom),
        isArchived: Boolean(p.isArchived),
        orderIndex: p.orderIndex,
        isTemplateSeed: Boolean(p.isTemplateSeed),
      })),
    );
  }
  if (data.tasks?.length) {
    await db.insert(tasks).values(
      data.tasks.map((t) => ({
        workspaceId,
        eapCode: t.eapCode,
        pillar: t.pillar,
        subtopic: t.subtopic,
        title: t.title,
        description: t.description,
        startDate: t.startDate,
        endDate: t.endDate,
        startTime: t.startTime,
        endTime: t.endTime,
        status: t.status,
        progress: t.progress,
        progressMode: t.progressMode || 'auto',
        priority: t.priority || 'Média',
        organizationName: t.organizationName || '',
        folderUrl: t.folderUrl || '',
        extraLinksJson: t.extraLinks || [],
        kanbanColumnId: t.kanbanColumnId || 'todo',
        kanbanOrder: t.kanbanOrder ?? 1000,
        dependenciesJson: t.dependencies || [],
        deliverableCode: t.deliverableCode,
        assigneeName: t.assigneeName,
        dependencyCode: t.dependencyCode,
        tagsJson: t.tags,
        isTemplateSeed: Boolean(t.isTemplateSeed),
      })),
    );
  }
  if (data.subtasks?.length) {
    await db.insert(subtasks).values(
      data.subtasks.map((s) => ({
        workspaceId,
        taskId: s.taskId,
        title: s.title,
        isCompleted: Boolean(s.isCompleted),
        assigneeId: s.assigneeId || '',
        assigneeName: s.assigneeName || 'Micael',
        dueDate: s.dueDate || '',
        dueTime: s.dueTime || '',
        folderUrl: s.folderUrl || '',
        orderIndex: s.orderIndex,
        isTemplateSeed: Boolean(s.isTemplateSeed),
      })),
    );
  }
  if (data.organizations?.length) {
    await db.insert(organizations).values(
      data.organizations.map((o) => ({
        workspaceId,
        name: o.name,
        orgType: o.orgType,
        micaelRolesJson: o.micaelRoles,
        micaelArea: o.micaelArea,
        micaelStatus: o.micaelStatus,
        startDate: o.startDate,
        endDate: o.endDate,
        weeklyHours: o.weeklyHours,
        responsibilities: o.responsibilities,
        folderUrl: o.folderUrl,
        pillarId: o.pillarId,
        isTemplateSeed: Boolean(o.isTemplateSeed),
      })),
    );
  }
  if (data.transactions?.length) {
    await db.insert(budgetsTransactions).values(
      data.transactions.map((b) => ({
        workspaceId,
        costCenter: b.costCenter,
        type: b.type,
        category: b.category,
        description: b.description,
        plannedAmount: b.plannedAmount,
        actualAmount: b.actualAmount,
        dueDate: b.dueDate,
        recurrence: b.recurrence,
        paymentMethod: b.paymentMethod,
        status: b.status,
        isTemplateSeed: Boolean(b.isTemplateSeed),
      })),
    );
  }
  if (data.vehicles?.length) {
    await db.insert(engineeringVehicles).values(
      data.vehicles.map((v) => ({
        workspaceId,
        vehicleType: v.vehicleType,
        name: v.name,
        specsJson: v.specs as Record<string, unknown>,
        phaseProgressJson: { phases: v.phases },
        isTemplateSeed: Boolean(v.isTemplateSeed),
      })),
    );
  }
  if (data.bomItems?.length) {
    await db.insert(bomItems).values(
      data.bomItems.map((i) => ({
        workspaceId,
        vehicleType: i.vehicleType,
        subsystem: i.subsystem,
        itemName: i.itemName,
        spec: i.spec,
        supplierUrl: i.supplierUrl,
        qty: i.qty,
        unitCost: i.unitCost,
        shippingTax: i.shippingTax,
        status: i.status,
        isTemplateSeed: Boolean(i.isTemplateSeed),
      })),
    );
  }
  if (data.teamMembers?.length) {
    await db.insert(teamMembers).values(
      data.teamMembers.map((m) => ({
        workspaceId,
        organizationId: m.organizationId || '',
        name: m.name,
        fullName: m.fullName || m.name,
        avatarUrl: m.avatarUrl || '',
        email: m.email,
        phone: m.phone || '',
        area: m.area,
        roleTitle: m.roleTitle,
        permissionLevel: m.permissionLevel,
        weeklyHours: m.weeklyHours,
        subsystem: m.subsystem,
        linksJson: m.links || {},
        skillsJson: m.skills || [],
        status: m.status || 'Ativo',
        notes: m.notes || '',
        isTemplateSeed: Boolean(m.isTemplateSeed),
      })),
    );
  }
  if (data.crmDeals?.length) {
    await db.insert(crmDeals).values(
      data.crmDeals.map((d) => ({
        workspaceId,
        businessUnit: d.businessUnit,
        clientName: d.clientName,
        title: d.title,
        stage: d.stage,
        value: d.value,
        probability: d.probability,
        depositPaid: d.depositPaid,
        finalPaid: d.finalPaid,
        isTemplateSeed: Boolean(d.isTemplateSeed),
      })),
    );
  }
  if (data.contentPieces?.length) {
    await db.insert(contentPieces).values(
      data.contentPieces.map((p) => ({
        workspaceId,
        deliverableCode: p.deliverableCode,
        parentCode: p.parentCode,
        title: p.title,
        technicalSpec: p.technicalSpec,
        format: p.format,
        channel: p.channel,
        stage: p.stage,
        scriptMd: p.scriptMd,
        hook: p.hook,
        promise: p.promise,
        cta: p.cta,
        publishDate: p.publishDate,
        metricsJson: p.metrics,
        isTemplateSeed: Boolean(p.isTemplateSeed),
      })),
    );
  }
  if (data.portfolioItems?.length) {
    await db.insert(portfolioItems).values(
      data.portfolioItems.map((p) => ({
        workspaceId,
        category: p.category,
        title: p.title,
        summary: p.summary,
        mediaUrlsJson: p.mediaUrls,
        model3dPreset: p.model3dPreset || '',
        beforeAfterJson: p.beforeAfter || null,
        softwaresJson: p.softwares,
        specsText: p.specsText,
        videoEmbedUrl: p.videoEmbedUrl || '',
        isPublic: p.isPublic,
        slug: p.slug,
        isTemplateSeed: Boolean(p.isTemplateSeed),
      })),
    );
  }
  if (data.syllabusItems?.length) {
    await db.insert(studySyllabusItems).values(
      data.syllabusItems.map((s) => ({
        workspaceId,
        track: s.track,
        subTrack: s.subTrack,
        subject: s.subject,
        topic: s.topic,
        subtopic: s.subtopic,
        priority: s.priority,
        incidence: s.incidence,
        status: s.status,
        accuracyPct: s.accuracyPct,
        lastReviewDate: s.lastReviewDate,
        isTemplateSeed: Boolean(s.isTemplateSeed),
      })),
    );
  }
  if (data.studyNotes?.length) {
    await db.insert(studyNotes).values(
      data.studyNotes.map((n) => ({
        workspaceId,
        title: n.title,
        tagPath: n.tagPath,
        contentMd: n.contentMd,
        cuesMd: n.cuesMd,
        summaryMd: n.summaryMd,
        backlinksJson: n.backlinks,
        isTemplateSeed: Boolean(n.isTemplateSeed),
      })),
    );
  }
  if (data.flashcards?.length) {
    await db.insert(flashcards).values(
      data.flashcards.map((f) => ({
        workspaceId,
        deckName: f.deckName,
        cardType: f.cardType,
        frontText: f.frontText,
        backText: f.backText,
        occlusionJson: f.occlusion || null,
        fsrsStability: f.fsrsStability,
        fsrsDifficulty: f.fsrsDifficulty,
        reps: f.reps,
        lapses: f.lapses,
        nextReviewAt: f.nextReviewAt,
        lastReviewAt: f.lastReviewAt,
        isTemplateSeed: Boolean(f.isTemplateSeed),
      })),
    );
  }
  if (data.examAttempts?.length) {
    await db.insert(examAttempts).values(
      data.examAttempts.map((e) => ({
        workspaceId,
        track: e.track,
        title: e.title,
        date: e.date,
        totalQuestions: e.totalQuestions,
        correctCount: e.correctCount,
        wrongCount: e.wrongCount,
        blankCount: e.blankCount,
        durationMin: e.durationMin,
        cebraspePenalty: e.cebraspePenalty,
        essayScoresJson: e.essayScores || null,
        isTemplateSeed: Boolean(e.isTemplateSeed),
      })),
    );
  }
  if (data.mistakeLogs?.length) {
    await db.insert(mistakeLogs).values(
      data.mistakeLogs.map((m) => ({
        workspaceId,
        date: m.date,
        origin: m.origin,
        subject: m.subject,
        topic: m.topic,
        questionText: m.questionText,
        myAnswer: m.myAnswer,
        correctAnswer: m.correctAnswer,
        rootCause: m.rootCause,
        resolutionLatex: m.resolutionLatex,
        correctionRule: m.correctionRule,
        status: m.status,
        isTemplateSeed: Boolean(m.isTemplateSeed),
      })),
    );
  }
  if (data.mindMaps?.length) {
    await db.insert(mindMaps).values(
      data.mindMaps.map((mm) => ({
        workspaceId,
        title: mm.title,
        mode: mm.mode,
        rootFilterPillarId: mm.rootFilterPillarId,
        layoutType: mm.layoutType,
        nodesJson: mm.nodes as unknown as Array<Record<string, unknown>>,
        edgesJson: mm.edges as unknown as Array<Record<string, unknown>>,
        viewportJson: { x: 0, y: 0, zoom: 1 },
        isTemplateSeed: Boolean(mm.isTemplateSeed),
      })),
    );
  }
  if (data.alarms?.length) {
    await db.insert(alarms).values(
      data.alarms.map((a) => ({
        workspaceId,
        label: a.label,
        timeHhmm: a.timeHhmm,
        repeatDaysJson: a.repeatDays,
        isEnabled: a.isEnabled,
        soundId: a.soundId,
        volume: a.volume,
        snoozeMin: a.snoozeMin,
        pillarId: a.pillarId,
        taskId: a.taskId || '',
        tagsJson: a.tags,
        isTemplateSeed: Boolean(a.isTemplateSeed),
      })),
    );
  }
  if (data.productsServices?.length) {
    await db.insert(productsServices).values(
      data.productsServices.map((ps) => ({
        workspaceId,
        sku: ps.sku,
        kind: ps.kind,
        businessUnit: ps.businessUnit,
        name: ps.name,
        description: ps.description,
        techSpec: ps.techSpec,
        pricingUnit: ps.pricingUnit,
        directCost: ps.directCost,
        taxPercent: ps.taxPercent,
        salePrice: ps.salePrice,
        stockQty: ps.stockQty,
        minStock: ps.minStock,
        slaText: ps.slaText,
        folderUrl: ps.folderUrl,
        mediaUrlsJson: ps.mediaUrls,
        showInPortfolio: ps.showInPortfolio,
        status: ps.status,
        isTemplateSeed: Boolean(ps.isTemplateSeed),
      })),
    );
  }
  if (data.salesOrders?.length) {
    await db.insert(salesOrders).values(
      data.salesOrders.map((so) => ({
        workspaceId,
        productServiceId: so.productServiceId,
        crmDealId: so.crmDealId || '',
        clientName: so.clientName,
        qty: so.qty,
        unitPrice: so.unitPrice,
        discount: so.discount,
        totalAmount: so.totalAmount,
        saleDate: so.saleDate,
        transactionId: so.transactionId || '',
        isTemplateSeed: Boolean(so.isTemplateSeed),
      })),
    );
  }
}
