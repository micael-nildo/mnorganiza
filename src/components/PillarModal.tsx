import React, { useEffect, useState } from 'react';
import {
  Archive,
  Briefcase,
  Compass,
  Cpu,
  FlaskConical,
  FolderKanban,
  Globe,
  GraduationCap,
  Heart,
  Layers,
  Palette,
  Rocket,
  Shield,
  Sparkles,
  Target,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import type { PillarDefinition } from '../types/platform';

export const PILLAR_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Compass,
  GraduationCap,
  Briefcase,
  Palette,
  Cpu,
  Users,
  Rocket,
  Target,
  FlaskConical,
  Heart,
  Layers,
  Globe,
  Shield,
  Sparkles,
  FolderKanban,
};

const PRESET_COLORS = [
  '#10B981',
  '#6366F1',
  '#F59E0B',
  '#8B5CF6',
  '#EF4444',
  '#06B6D4',
  '#EC4899',
  '#14B8A6',
  '#F97316',
  '#3B82F6',
];

const LINKABLE_MODULES = [
  { key: 'cronograma', label: 'Cronograma' },
  { key: 'kanban', label: 'Kanban' },
  { key: 'orcamento', label: 'Orçamento' },
  { key: 'produtos', label: 'Produtos' },
  { key: 'equipe', label: 'Equipe' },
  { key: 'mapa_mental', label: 'Mapa Mental' },
  { key: 'alarmes', label: 'Alarmes' },
];

export const PillarModal: React.FC = () => {
  const {
    activeWorkspace,
    updateWorkspace,
    pillarModalOpen,
    setPillarModalOpen,
    editingPillarId,
    setEditingPillarId,
  } = usePlatform();

  const existing = editingPillarId
    ? activeWorkspace.pillars.find((p) => p.id === editingPillarId) || null
    : null;

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [icon, setIcon] = useState('Rocket');
  const [colorHex, setColorHex] = useState('#EC4899');
  const [description, setDescription] = useState('');
  const [enabledModules, setEnabledModules] = useState<string[]>(['cronograma', 'kanban', 'mapa_mental']);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [migrateTargetName, setMigrateTargetName] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!pillarModalOpen) return;
    setError('');
    setDeleteDialogOpen(false);
    if (existing) {
      setName(existing.name);
      setCode(existing.code);
      setIcon(existing.icon || 'Compass');
      setColorHex(existing.colorHex || '#10B981');
      setDescription(existing.description || '');
      setEnabledModules(existing.enabledModules || ['cronograma', 'kanban', 'mapa_mental']);
    } else {
      const nextNum = String(activeWorkspace.pillars.length + 1).padStart(2, '0');
      setName('');
      setCode(nextNum);
      setIcon('Rocket');
      setColorHex('#EC4899');
      setDescription('');
      setEnabledModules(['cronograma', 'kanban', 'orcamento', 'mapa_mental']);
    }
  }, [pillarModalOpen, existing, activeWorkspace.pillars.length]);

  if (!pillarModalOpen) return null;

  const close = () => {
    setPillarModalOpen(false);
    setEditingPillarId(null);
    setDeleteDialogOpen(false);
  };

  const toggleMod = (key: string) => {
    setEnabledModules((prev) => (prev.includes(key) ? prev.filter((m) => m !== key) : [...prev, key]));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setError('Informe o nome do pilar.');
      return;
    }
    const duplicate = activeWorkspace.pillars.find(
      (p) => p.name.toLowerCase() === cleanName.toLowerCase() && p.id !== existing?.id,
    );
    if (duplicate) {
      setError('Já existe um pilar com este nome.');
      return;
    }

    if (existing) {
      const oldName = existing.name;
      updateWorkspace(
        (ws) => ({
          ...ws,
          pillars: ws.pillars.map((p) =>
            p.id === existing.id
              ? { ...p, name: cleanName, code: code.trim() || p.code, icon, colorHex, description, enabledModules }
              : p,
          ),
          tasks: ws.tasks.map((t) => (t.pillar === oldName ? { ...t, pillar: cleanName } : t)),
          chapters: ws.chapters.map((c) =>
            c.pillar === oldName
              ? { ...c, pillar: cleanName, color: colorHex, title: c.parentId === null ? cleanName : c.title }
              : c,
          ),
        }),
        `Pilar "${cleanName}" atualizado em toda a plataforma.`,
      );
    } else {
      const newPillar: PillarDefinition = {
        id: `pillar-${Date.now()}`,
        code: code.trim() || String(activeWorkspace.pillars.length + 1).padStart(2, '0'),
        name: cleanName,
        icon,
        colorHex,
        description: description.trim(),
        enabledModules,
        isCustom: true,
        isArchived: false,
        orderIndex: activeWorkspace.pillars.length,
      };
      updateWorkspace(
        (ws) => ({
          ...ws,
          pillars: [...ws.pillars, newPillar],
          chapters: [
            ...ws.chapters,
            {
              id: `ch-${Date.now()}`,
              parentId: null,
              code: newPillar.code,
              title: newPillar.name,
              pillar: newPillar.name,
              color: newPillar.colorHex,
              orderIndex: ws.chapters.length + 1,
            },
          ],
        }),
        `Novo pilar "${cleanName}" criado e sincronizado.`,
      );
    }
    close();
  };

  const handleArchiveToggle = () => {
    if (!existing) return;
    updateWorkspace(
      (ws) => ({
        ...ws,
        pillars: ws.pillars.map((p) => (p.id === existing.id ? { ...p, isArchived: !p.isArchived } : p)),
      }),
      existing.isArchived ? `Pilar "${existing.name}" reativado.` : `Pilar "${existing.name}" arquivado.`,
    );
    close();
  };

  const affectedTasksCount = existing
    ? activeWorkspace.tasks.filter((t) => t.pillar === existing.name).length
    : 0;
  const otherPillars = activeWorkspace.pillars.filter((p) => p.id !== existing?.id && !p.isArchived);

  const handleConfirmDelete = (cascade: boolean) => {
    if (!existing) return;
    const targetPillar = migrateTargetName || otherPillars[0]?.name || 'Planejamento';
    updateWorkspace(
      (ws) => ({
        ...ws,
        pillars: ws.pillars.filter((p) => p.id !== existing.id),
        chapters: ws.chapters.filter((c) => c.pillar !== existing.name),
        tasks: cascade
          ? ws.tasks.filter((t) => t.pillar !== existing.name)
          : ws.tasks.map((t) => (t.pillar === existing.name ? { ...t, pillar: targetPillar } : t)),
        alarms: ws.alarms.map((a) => (a.pillarId === existing.id ? { ...a, pillarId: '' } : a)),
      }),
      cascade
        ? `Pilar "${existing.name}" e ${affectedTasksCount} tarefas removidos.`
        : `Pilar "${existing.name}" removido e tarefas movidas para "${targetPillar}".`,
    );
    close();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/55 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={existing ? 'Editar Pilar' : 'Novo Pilar'}>
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {existing ? `Editar Pilar · ${existing.name}` : 'Criar Novo Pilar Dinâmico'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Sincronizado automaticamente com Dashboard, Kanban, Gantt, Orçamento, Mapa Mental e Alarmes
            </p>
          </div>
          <button type="button" onClick={close} aria-label="Fechar modal de pilar" className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        {!deleteDialogOpen ? (
          <form onSubmit={handleSave} className="space-y-4 text-xs">
            <div className="grid grid-cols-4 gap-3">
              <div>
                <label className="block font-medium mb-1">Código</label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="07"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                />
              </div>
              <div className="col-span-3">
                <label className="block font-medium mb-1">Nome do Pilar *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex.: Pesquisa & Inovação"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium mb-1">Descrição / Objetivo</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Escopo principal deste pilar na MN Organiza..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div>
              <label className="block font-medium mb-1.5">Cor Principal</label>
              <div className="flex flex-wrap items-center gap-2">
                {PRESET_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Selecionar cor ${hex}`}
                    onClick={() => setColorHex(hex)}
                    className={`w-7 h-7 rounded-lg transition-transform ${colorHex === hex ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white scale-110' : ''}`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <input
                  type="text"
                  aria-label="Código Hex"
                  value={colorHex}
                  onChange={(e) => setColorHex(e.target.value)}
                  className="w-24 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium mb-1.5">Ícone</label>
              <div className="grid grid-cols-5 sm:grid-cols-8 gap-1.5">
                {Object.entries(PILLAR_ICON_MAP).map(([iconKey, IconComp]) => (
                  <button
                    key={iconKey}
                    type="button"
                    aria-label={`Ícone ${iconKey}`}
                    onClick={() => setIcon(iconKey)}
                    className={`p-2 rounded-lg border flex items-center justify-center transition-colors ${
                      icon === iconKey
                        ? 'border-slate-900 dark:border-white bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <IconComp className="w-4 h-4" />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-medium mb-1.5">Módulos Vinculados</label>
              <div className="flex flex-wrap gap-2">
                {LINKABLE_MODULES.map((m) => {
                  const active = enabledModules.includes(m.key);
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => toggleMod(m.key)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              {existing ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleArchiveToggle}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Archive className="w-3.5 h-3.5" />
                    {existing.isArchived ? 'Reativar' : 'Arquivar'}
                  </button>
                  {activeWorkspace.pillars.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setMigrateTargetName(otherPillars[0]?.name || 'Planejamento');
                        setDeleteDialogOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Excluir
                    </button>
                  )}
                </div>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={close}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold hover:opacity-90"
                >
                  {existing ? 'Salvar Alterações' : 'Criar Pilar'}
                </button>
              </div>
            </div>
          </form>
        ) : (
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 space-y-2">
              <p className="font-semibold text-amber-900 dark:text-amber-200">
                O pilar "{existing?.name}" possui {affectedTasksCount} tarefa(s) vinculada(s).
              </p>
              <p className="text-amber-800 dark:text-amber-300">
                Escolha se deseja mover estas tarefas para outro pilar ou excluí-las em cascata.
              </p>
            </div>

            {affectedTasksCount > 0 && otherPillars.length > 0 && (
              <div>
                <label className="block font-medium mb-1">Mover tarefas para:</label>
                <select
                  value={migrateTargetName}
                  onChange={(e) => setMigrateTargetName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {otherPillars.map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.code} · {p.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteDialogOpen(false)}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700"
              >
                Voltar
              </button>
              {affectedTasksCount > 0 && (
                <button
                  type="button"
                  onClick={() => handleConfirmDelete(false)}
                  className="px-3.5 py-2 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700"
                >
                  Mover Tarefas e Excluir Pilar
                </button>
              )}
              <button
                type="button"
                onClick={() => handleConfirmDelete(true)}
                className="px-3.5 py-2 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700"
              >
                {affectedTasksCount > 0 ? 'Excluir em Cascata' : 'Confirmar Exclusão'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
