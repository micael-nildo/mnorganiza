import React, { useMemo, useState } from 'react';
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  Check,
  Edit3,
  FileText,
  GitFork,
  LayoutGrid,
  ListTree,
  Mail,
  Phone,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { FolderLinkButton } from '../components/FolderLinkButton';
import { EmptyModuleState } from '../components/EmptyModuleState';
import { MicaelHoursPanel } from '../components/MicaelHoursPanel';
import { calcMicaelWeeklyCommitment } from '../utils/mnLogic';
import type { OrganizationItem, TeamMember } from '../types/platform';

type TeamTab = 'micael' | 'horas' | 'integrantes' | 'organograma';

const ORG_TYPES: OrganizationItem['orgType'][] = [
  'Empresa',
  'Equipe de Engenharia',
  'Estúdio Criativo',
  'Projeto Acadêmico',
  'Voluntariado',
  'Outro',
];

const DraggableMemberChip: React.FC<{ member: TeamMember; onClick: () => void }> = ({ member, onClick }) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: member.id });
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined;
  const initials = member.name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onClick}
      className={`p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-xs cursor-grab active:cursor-grabbing hover:border-cyan-500 transition-colors ${
        isDragging ? 'opacity-60 ring-2 ring-cyan-500 z-30' : ''
      }`}
    >
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-full bg-cyan-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
          {initials}
        </div>
        <div className="min-w-0">
          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{member.name}</div>
          <div className="text-[11px] text-slate-500 truncate">{member.roleTitle}</div>
        </div>
      </div>
      <div className="mt-2 pt-1.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px] font-mono text-slate-500">
        <span>{member.subsystem}</span>
        <span>{member.weeklyHours}h/sem</span>
      </div>
    </div>
  );
};

const DroppableAreaColumn: React.FC<{ area: string; children: React.ReactNode }> = ({ area, children }) => {
  const { setNodeRef, isOver } = useDroppable({ id: `area::${area}` });
  return (
    <div
      ref={setNodeRef}
      className={`w-64 shrink-0 rounded-xl border p-3 space-y-2.5 min-h-[260px] transition-colors ${
        isOver
          ? 'border-cyan-500 bg-cyan-50/50 dark:bg-cyan-950/30'
          : 'border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-slate-900/60'
      }`}
    >
      <div className="text-xs font-bold text-slate-800 dark:text-slate-100 pb-1.5 border-b border-slate-200 dark:border-slate-800">
        {area}
      </div>
      {children}
    </div>
  );
};

export const TeamModule: React.FC = () => {
  const { activeWorkspace, updateWorkspace, importModuleTemplate, setActiveModule } = usePlatform();
  const [tab, setTab] = useState<TeamTab>('micael');
  const [orgViewMode, setOrgViewMode] = useState<'cards' | 'timeline'>('cards');
  const [orgFilterId, setOrgFilterId] = useState<string>('all');

  // Organization modal state
  const [editingOrg, setEditingOrg] = useState<OrganizationItem | null>(null);
  const [rolesInput, setRolesInput] = useState('');

  // Team member drawer & quick inline rename state
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [skillsInput, setSkillsInput] = useState('');
  const [renamingMemberId, setRenamingMemberId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const limitHours = activeWorkspace.personalProfile.micaelWeeklyHoursLimit ?? 48;
  const commitment = useMemo(
    () => calcMicaelWeeklyCommitment(activeWorkspace.organizations, limitHours),
    [activeWorkspace.organizations, limitHours],
  );

  const filteredMembers = useMemo(() => {
    if (orgFilterId === 'all') return activeWorkspace.teamMembers;
    return activeWorkspace.teamMembers.filter((m) => m.organizationId === orgFilterId);
  }, [activeWorkspace.teamMembers, orgFilterId]);

  const orgAreas = useMemo(() => {
    const base = ['Direção & Estratégia', 'Engenharia', 'Aerodinâmica & Propulsão', 'Artes & 3D', 'Gestão & Comercial', 'Operações'];
    const dynamic = activeWorkspace.teamMembers.map((m) => m.area).filter(Boolean);
    return Array.from(new Set([...base, ...dynamic]));
  }, [activeWorkspace.teamMembers]);

  const openNewOrg = () => {
    setRolesInput('Líder de Projeto');
    setEditingOrg({
      id: '',
      name: '',
      orgType: 'Equipe de Engenharia',
      micaelRoles: ['Líder de Projeto'],
      micaelArea: 'Engenharia',
      micaelStatus: 'Ativo',
      startDate: '2026-12-15',
      endDate: 'Atual',
      weeklyHours: 8,
      responsibilities: '',
      folderUrl: '',
      pillarId: activeWorkspace.pillars[0]?.id || 'pillar-equipe',
    });
  };

  const openEditOrg = (org: OrganizationItem) => {
    setRolesInput(org.micaelRoles.join(', '));
    setEditingOrg({ ...org });
  };

  const saveOrg = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrg || !editingOrg.name.trim()) return;
    const roles = rolesInput.split(',').map((r) => r.trim()).filter(Boolean);
    const finalOrg: OrganizationItem = {
      ...editingOrg,
      micaelRoles: roles.length ? roles : ['Integrante'],
    };

    if (finalOrg.id) {
      updateWorkspace(
        (ws) => ({
          ...ws,
          organizations: ws.organizations.map((o) => (o.id === finalOrg.id ? finalOrg : o)),
        }),
        `Organização "${finalOrg.name}" atualizada.`,
      );
    } else {
      const created = { ...finalOrg, id: `org-${Date.now()}`, isTemplateSeed: false };
      updateWorkspace(
        (ws) => ({ ...ws, organizations: [created, ...ws.organizations] }),
        `Organização "${created.name}" criada.`,
      );
    }
    setEditingOrg(null);
  };

  const openNewMember = () => {
    setSkillsInput('CAD, Simulação');
    setEditingMember({
      id: '',
      organizationId: activeWorkspace.organizations[0]?.id || '',
      name: '',
      fullName: '',
      email: '',
      phone: '',
      area: 'Engenharia',
      roleTitle: 'Especialista',
      permissionLevel: 'Membro',
      weeklyHours: 16,
      subsystem: 'Geral',
      links: { linkedin: '', github: '', portfolio: '' },
      skills: ['CAD', 'Simulação'],
      status: 'Ativo',
      notes: '',
    });
  };

  const openEditMember = (m: TeamMember) => {
    setSkillsInput((m.skills || []).join(', '));
    setEditingMember({ ...m, links: { ...(m.links || {}) } });
  };

  const saveMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember || !editingMember.name.trim()) return;
    const skills = skillsInput.split(',').map((s) => s.trim()).filter(Boolean);
    const finalMember: TeamMember = {
      ...editingMember,
      fullName: editingMember.fullName || editingMember.name,
      skills,
    };

    if (finalMember.id) {
      const previous = activeWorkspace.teamMembers.find((m) => m.id === finalMember.id);
      const oldName = previous?.name;
      updateWorkspace(
        (ws) => ({
          ...ws,
          teamMembers: ws.teamMembers.map((m) => (m.id === finalMember.id ? finalMember : m)),
          tasks:
            oldName && oldName !== finalMember.name
              ? ws.tasks.map((t) => (t.assigneeName === oldName ? { ...t, assigneeName: finalMember.name } : t))
              : ws.tasks,
          subtasks:
            oldName && oldName !== finalMember.name
              ? ws.subtasks.map((s) => (s.assigneeName === oldName ? { ...s, assigneeName: finalMember.name } : s))
              : ws.subtasks,
        }),
        `Integrante "${finalMember.name}" atualizado.`,
      );
    } else {
      const created = { ...finalMember, id: `tm-${Date.now()}`, isTemplateSeed: false };
      updateWorkspace(
        (ws) => ({ ...ws, teamMembers: [...ws.teamMembers, created] }),
        `Integrante "${created.name}" adicionado.`,
      );
    }
    setEditingMember(null);
  };

  const commitInlineRename = (member: TeamMember) => {
    const nextName = renameDraft.trim();
    setRenamingMemberId(null);
    if (!nextName || nextName === member.name) return;
    const oldName = member.name;
    updateWorkspace(
      (ws) => ({
        ...ws,
        teamMembers: ws.teamMembers.map((m) =>
          m.id === member.id ? { ...m, name: nextName, fullName: nextName } : m,
        ),
        tasks: ws.tasks.map((t) => (t.assigneeName === oldName ? { ...t, assigneeName: nextName } : t)),
        subtasks: ws.subtasks.map((s) => (s.assigneeName === oldName ? { ...s, assigneeName: nextName } : s)),
      }),
      `Integrante renomeado para "${nextName}".`,
    );
  };

  const handleOrganogramDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const overId = String(over.id);
    if (!overId.startsWith('area::')) return;
    const targetArea = overId.replace('area::', '');
    const memberId = String(active.id);
    const member = activeWorkspace.teamMembers.find((m) => m.id === memberId);
    if (!member || member.area === targetArea) return;

    updateWorkspace(
      (ws) => ({
        ...ws,
        teamMembers: ws.teamMembers.map((m) => (m.id === memberId ? { ...m, area: targetArea } : m)),
      }),
      `${member.name} movido para a área "${targetArea}".`,
    );
  };

  if (activeWorkspace.organizations.length === 0 && activeWorkspace.teamMembers.length === 0) {
    return (
      <EmptyModuleState
        title="Pilar Equipe sem organizações ou integrantes"
        description="Cadastre as organizações e cargos ocupados por Micael, gerencie integrantes e organize o organograma interativo."
        primaryLabel="Adicionar primeira organização"
        onCreateFirst={openNewOrg}
        onImportTemplate={() => importModuleTemplate('equipe')}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-cyan-600/15 text-cyan-600 dark:text-cyan-400">
              <Users className="w-3.5 h-3.5" />
            </span>
            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
              Pilar 06 · Equipe & Atuação de Micael
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
            Organizações, Integrantes & Organograma
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Cargos e horas semanais de Micael, diretório completo de equipes e organograma drag-and-drop
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveModule('curriculo')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold hover:bg-indigo-100 whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            Ver Currículo de Micael
          </button>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
            {(
              [
                ['micael', 'Minha Atuação'],
                ['horas', 'Horas de Micael'],
                ['integrantes', 'Integrantes'],
                ['organograma', 'Organograma'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                  tab === k
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ABA 1: ORGANIZAÇÕES E CARGOS DE MICAEL */}
      {tab === 'micael' && (
        <div className="space-y-5">
          {/* Micael Weekly Commitment KPI Strip */}
          <div
            className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              commitment.overloaded
                ? 'border-red-400 dark:border-red-800 bg-red-50/60 dark:bg-red-950/30'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className={`p-2.5 rounded-xl ${commitment.overloaded ? 'bg-red-600 text-white' : 'bg-cyan-600/15 text-cyan-600 dark:text-cyan-400'}`}>
                {commitment.overloaded ? <AlertTriangle className="w-5 h-5" /> : <Building2 className="w-5 h-5" />}
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Comprometimento Semanal Total de Micael ({commitment.activeCount} organizações ativas)
                </div>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className={`font-mono text-2xl font-bold tabular-nums ${commitment.overloaded ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-white'}`}>
                    {commitment.totalHours} h/sem
                  </span>
                  <span className="text-xs text-slate-500 font-mono">
                    / limite {commitment.limitHours} h/sem
                  </span>
                  {commitment.overloaded && (
                    <span className="text-xs font-semibold text-red-600 dark:text-red-400">
                      Sobrecarga detectada!
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label className="flex items-center gap-1.5 text-slate-500">
                Limite (h/sem):
                <input
                  type="number"
                  min={10}
                  max={80}
                  value={limitHours}
                  onChange={(e) =>
                    updateWorkspace((ws) => ({
                      ...ws,
                      personalProfile: { ...ws.personalProfile, micaelWeeklyHoursLimit: Number(e.target.value) || 40 },
                    }))
                  }
                  className="w-16 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-center"
                />
              </label>

              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setOrgViewMode('cards')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium ${orgViewMode === 'cards' ? 'bg-white dark:bg-slate-950 shadow-xs' : 'text-slate-500'}`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" /> Cards
                </button>
                <button
                  type="button"
                  onClick={() => setOrgViewMode('timeline')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium ${orgViewMode === 'timeline' ? 'bg-white dark:bg-slate-950 shadow-xs' : 'text-slate-500'}`}
                >
                  <ListTree className="w-3.5 h-3.5" /> Trajetória
                </button>
              </div>

              <button
                type="button"
                onClick={() => setTab('horas')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white font-semibold"
              >
                <BarChart3 className="w-3.5 h-3.5" /> Gráficos de Horas
              </button>

              <button
                type="button"
                onClick={openNewOrg}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> Nova Organização
              </button>
            </div>
          </div>

          {orgViewMode === 'cards' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeWorkspace.organizations.map((org) => {
                const memberCount = activeWorkspace.teamMembers.filter((m) => m.organizationId === org.id).length;
                return (
                  <div key={org.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-3">
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-600 dark:text-cyan-400 font-semibold">
                            {org.orgType} · {org.micaelStatus}
                          </span>
                          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white mt-0.5">
                            {org.name}
                          </h3>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button type="button" onClick={() => openEditOrg(org)} aria-label={`Editar ${org.name}`} className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white">
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => updateWorkspace((ws) => ({ ...ws, organizations: ws.organizations.filter((o) => o.id !== org.id) }), `Organização "${org.name}" excluída.`)}
                            aria-label={`Excluir ${org.name}`}
                            className="p-1 text-slate-400 hover:text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {org.micaelRoles.map((role) => (
                          <span key={role} className="px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 text-[11px] font-semibold">
                            {role}
                          </span>
                        ))}
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {org.responsibilities || 'Sem descrição de responsabilidades cadastrada.'}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs">
                      <div className="flex items-center justify-between font-mono text-[11px] text-slate-500 tabular-nums">
                        <span>{org.startDate.slice(0, 7)} → {org.endDate}</span>
                        <span className="font-bold text-slate-900 dark:text-white">{org.weeklyHours}h/sem</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setOrgFilterId(org.id);
                            setTab('integrantes');
                          }}
                          className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          {memberCount} integrantes →
                        </button>
                        {org.folderUrl && <FolderLinkButton url={org.folderUrl} compact />}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
              <h2 className="font-display font-bold text-base">Linha do Tempo de Trajetória — Micael</h2>
              <div className="border-l-2 border-cyan-600/40 pl-5 space-y-5">
                {[...activeWorkspace.organizations]
                  .sort((a, b) => b.startDate.localeCompare(a.startDate))
                  .map((org) => (
                    <div key={org.id} className="relative">
                      <span className="w-3 h-3 rounded-full bg-cyan-600 absolute -left-[27px] top-1 ring-4 ring-white dark:ring-slate-900" />
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div className="font-display font-bold text-sm text-slate-900 dark:text-white">
                          {org.name} <span className="font-normal text-slate-500">· {org.micaelRoles.join(' / ')}</span>
                        </div>
                        <span className="font-mono text-xs text-slate-500">
                          {org.startDate} → {org.endDate} ({org.weeklyHours}h/sem)
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{org.responsibilities}</p>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ABA 1B: GRÁFICOS DE HORAS TRABALHADAS DE MICAEL */}
      {tab === 'horas' && <MicaelHoursPanel />}

      {/* ABA 2: DIRETÓRIO E EDIÇÃO DE INTEGRANTES */}
      {tab === 'integrantes' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-slate-500 font-medium">Organização:</span>
              <select
                value={orgFilterId}
                onChange={(e) => setOrgFilterId(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="all">Todas as Equipes (Global)</option>
                {activeWorkspace.organizations.map((o) => (
                  <option key={o.id} value={o.id}>{o.name}</option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={openNewMember}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Novo Integrante
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {filteredMembers.map((m) => {
                const orgName = activeWorkspace.organizations.find((o) => o.id === m.organizationId)?.name || 'Geral';
                const assignedTasks = activeWorkspace.tasks.filter((t) => t.assigneeName === m.name).length;
                const assignedSubs = activeWorkspace.subtasks.filter((s) => s.assigneeName === m.name).length;
                const initials = m.name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();

                return (
                  <div key={m.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-cyan-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                          {initials}
                        </div>
                        <div className="min-w-0 flex-1">
                          {renamingMemberId === m.id ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                autoFocus
                                value={renameDraft}
                                onChange={(e) => setRenameDraft(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') commitInlineRename(m);
                                  if (e.key === 'Escape') setRenamingMemberId(null);
                                }}
                                onBlur={() => commitInlineRename(m)}
                                className="w-full px-2 py-0.5 rounded border border-cyan-500 bg-white dark:bg-slate-950 font-display font-bold text-sm text-slate-900 dark:text-white"
                              />
                              <button
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => commitInlineRename(m)}
                                aria-label="Salvar nome"
                                className="p-1 rounded bg-cyan-600 text-white"
                              >
                                <Check className="w-3 h-3" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingMemberId(m.id);
                                setRenameDraft(m.name);
                              }}
                              title="Clique para renomear rapidamente"
                              className="group inline-flex items-center gap-1.5 max-w-full text-left font-display font-bold text-sm text-slate-900 dark:text-white hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors"
                            >
                              <span className="truncate">{m.name}</span>
                              <Edit3 className="w-3 h-3 opacity-40 group-hover:opacity-100 shrink-0" />
                            </button>
                          )}
                          <div className="text-slate-500 truncate">{m.roleTitle} · {m.area}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button type="button" onClick={() => openEditMember(m)} title="Editar perfil completo" aria-label={`Editar ${m.name}`} className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:border-cyan-500 hover:text-cyan-600">
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => updateWorkspace((ws) => ({ ...ws, teamMembers: ws.teamMembers.filter((x) => x.id !== m.id) }), `Integrante "${m.name}" removido.`)}
                          aria-label={`Remover ${m.name}`}
                          className="p-1 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-500 flex flex-wrap gap-x-3 gap-y-1">
                      <span className="font-medium text-cyan-700 dark:text-cyan-400">{orgName}</span>
                      {m.email && <span className="inline-flex items-center gap-1"><Mail className="w-3 h-3" /> {m.email}</span>}
                      {m.phone && <span className="inline-flex items-center gap-1"><Phone className="w-3 h-3" /> {m.phone}</span>}
                    </div>

                    {(m.skills || []).length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {(m.skills || []).slice(0, 4).map((sk) => (
                          <span key={sk} className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-mono">
                            {sk}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between font-mono text-[11px] text-slate-500">
                      <span>{assignedTasks} tarefas · {assignedSubs} sub</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{m.weeklyHours}h/sem</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <h3 className="font-display font-semibold text-sm mb-3">Carga Horária Semanal por Integrante (h)</h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={filteredMembers.map((m) => ({ nome: m.name.length <= 10 ? m.name : m.name.split(' ')[0], horas: m.weeklyHours }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                    <XAxis dataKey="nome" tick={{ fontSize: 11 }} stroke="#64748b" />
                    <YAxis tick={{ fontSize: 11 }} stroke="#64748b" />
                    <Tooltip />
                    <Bar dataKey="horas" name="Horas/semana" fill="#06B6D4" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ABA 3: ORGANOGRAMA VISUAL INTERATIVO */}
      {tab === 'organograma' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs">
            <div className="flex items-center gap-2">
              <GitFork className="w-4 h-4 text-cyan-600" />
              <span>Arraste qualquer integrante entre colunas de área/departamento para atualizar sua alocação automaticamente. Clique para editar.</span>
            </div>
            <button type="button" onClick={openNewMember} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium whitespace-nowrap">
              <Plus className="w-3.5 h-3.5" /> Integrante
            </button>
          </div>

          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleOrganogramDragEnd}>
            <div className="flex gap-4 overflow-x-auto pb-4">
              {orgAreas.map((area) => {
                const areaMembers = activeWorkspace.teamMembers.filter((m) => m.area === area);
                return (
                  <DroppableAreaColumn key={area} area={area}>
                    {areaMembers.length === 0 ? (
                      <div className="text-[11px] text-slate-400 italic py-6 text-center">
                        Arraste membros para esta área
                      </div>
                    ) : (
                      areaMembers.map((m) => (
                        <DraggableMemberChip key={m.id} member={m} onClick={() => openEditMember(m)} />
                      ))
                    )}
                  </DroppableAreaColumn>
                );
              })}
            </div>
          </DndContext>
        </div>
      )}

      {/* Organization Modal */}
      {editingOrg && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4" onClick={() => setEditingOrg(null)}>
          <form onSubmit={saveOrg} onClick={(e) => e.stopPropagation()} className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base">{editingOrg.id ? 'Editar Organização' : 'Nova Organização / Atuação de Micael'}</h3>
              <button type="button" onClick={() => setEditingOrg(null)} aria-label="Fechar"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block font-medium mb-1">Nome da Organização *</label>
                <input type="text" required value={editingOrg.name} onChange={(e) => setEditingOrg({ ...editingOrg, name: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <div>
                <label className="block font-medium mb-1">Tipo</label>
                <select value={editingOrg.orgType} onChange={(e) => setEditingOrg({ ...editingOrg, orgType: e.target.value as OrganizationItem['orgType'] })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                  {ORG_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Status de Micael</label>
                <select value={editingOrg.micaelStatus} onChange={(e) => setEditingOrg({ ...editingOrg, micaelStatus: e.target.value as OrganizationItem['micaelStatus'] })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                  <option>Ativo</option>
                  <option>Em transição</option>
                  <option>Concluído / Ex-membro</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="block font-medium mb-1">Cargos de Micael (separados por vírgula)</label>
                <input type="text" value={rolesInput} onChange={(e) => setRolesInput(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <div>
                <label className="block font-medium mb-1">Área / Subsistema</label>
                <input type="text" value={editingOrg.micaelArea} onChange={(e) => setEditingOrg({ ...editingOrg, micaelArea: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <div>
                <label className="block font-medium mb-1">Carga Semanal (h/sem)</label>
                <input type="number" min={0} max={80} value={editingOrg.weeklyHours} onChange={(e) => setEditingOrg({ ...editingOrg, weeklyHours: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
              </div>
              <div>
                <label className="block font-medium mb-1">Início</label>
                <input type="date" value={editingOrg.startDate} onChange={(e) => setEditingOrg({ ...editingOrg, startDate: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
              </div>
              <div>
                <label className="block font-medium mb-1">Término (ou "Atual")</label>
                <input type="text" value={editingOrg.endDate} onChange={(e) => setEditingOrg({ ...editingOrg, endDate: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
              </div>
              <div className="col-span-2">
                <label className="block font-medium mb-1">Link da Pasta da Organização</label>
                <input type="text" value={editingOrg.folderUrl} onChange={(e) => setEditingOrg({ ...editingOrg, folderUrl: e.target.value })} placeholder="https://drive.google.com/..." className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]" />
              </div>
              <div className="col-span-2">
                <label className="block font-medium mb-1">Responsabilidades & Entregas</label>
                <textarea rows={3} value={editingOrg.responsibilities} onChange={(e) => setEditingOrg({ ...editingOrg, responsibilities: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingOrg(null)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700">Cancelar</button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold">Salvar Organização</button>
            </div>
          </form>
        </div>
      )}

      {/* Member Drawer */}
      {editingMember && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex justify-end" onClick={() => setEditingMember(null)}>
          <form onSubmit={saveMember} onClick={(e) => e.stopPropagation()} className="w-full max-w-lg bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full overflow-y-auto p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="font-display font-bold text-base">{editingMember.id ? 'Editar Integrante' : 'Novo Integrante da Equipe'}</h3>
              <button type="button" onClick={() => setEditingMember(null)} aria-label="Fechar"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block font-medium mb-1">Nome Completo *</label>
                <input type="text" required value={editingMember.name} onChange={(e) => setEditingMember({ ...editingMember, name: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <div>
                <label className="block font-medium mb-1">Organização</label>
                <select value={editingMember.organizationId || ''} onChange={(e) => setEditingMember({ ...editingMember, organizationId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                  <option value="">Geral</option>
                  {activeWorkspace.organizations.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Área / Departamento</label>
                <input type="text" value={editingMember.area} onChange={(e) => setEditingMember({ ...editingMember, area: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <div>
                <label className="block font-medium mb-1">Cargo</label>
                <input type="text" value={editingMember.roleTitle} onChange={(e) => setEditingMember({ ...editingMember, roleTitle: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <div>
                <label className="block font-medium mb-1">Subsistema</label>
                <input type="text" value={editingMember.subsystem} onChange={(e) => setEditingMember({ ...editingMember, subsystem: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <div>
                <label className="block font-medium mb-1">Nível de Acesso</label>
                <select value={editingMember.permissionLevel} onChange={(e) => setEditingMember({ ...editingMember, permissionLevel: e.target.value as TeamMember['permissionLevel'] })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                  <option>Administrador</option>
                  <option>Líder de Área</option>
                  <option>Membro</option>
                  <option>Convidado/Leitor</option>
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Carga Semanal (h)</label>
                <input type="number" min={0} max={80} value={editingMember.weeklyHours} onChange={(e) => setEditingMember({ ...editingMember, weeklyHours: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
              </div>
              <div>
                <label className="block font-medium mb-1">E-mail</label>
                <input type="email" value={editingMember.email} onChange={(e) => setEditingMember({ ...editingMember, email: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <div>
                <label className="block font-medium mb-1">WhatsApp / Telefone</label>
                <input type="text" value={editingMember.phone || ''} onChange={(e) => setEditingMember({ ...editingMember, phone: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
              </div>
              <div className="col-span-2">
                <label className="block font-medium mb-1">Skills / Especialidades (separadas por vírgula)</label>
                <input type="text" value={skillsInput} onChange={(e) => setSkillsInput(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <div className="col-span-2">
                <label className="block font-medium mb-1">Notas</label>
                <textarea rows={2} value={editingMember.notes || ''} onChange={(e) => setEditingMember({ ...editingMember, notes: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              <button type="button" onClick={() => setEditingMember(null)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700">Cancelar</button>
              <button type="submit" className="px-5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold">Salvar Integrante</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
