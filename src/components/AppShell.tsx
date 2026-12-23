import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  AlarmClock,
  Bell,
  BookOpen,
  Briefcase,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cpu,
  Edit3,
  FileText,
  Film,
  Gamepad2,
  GraduationCap,
  GripVertical,
  HeartPulse,
  LayoutDashboard,
  Menu,
  Moon,
  Network,
  Package,
  Palette,
  Plus,
  Search,
  Settings,
  Sun,
  Undo2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { PILLAR_ICON_MAP, PillarModal } from './PillarModal';
import { FolderLinkButton } from './FolderLinkButton';
import { getNextAlarmCountdown, normalizeModuleOrder } from '../utils/mnLogic';
import { resolveModuleIcon } from '../utils/moduleIcons';
import type { AlarmItem, ModuleKey, PillarDefinition } from '../types/platform';

export const NAV_ITEMS: Array<{ key: ModuleKey; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { key: 'dashboard', label: 'Painel Principal', icon: LayoutDashboard },
  { key: 'cronograma', label: 'Cronograma', icon: CalendarRange },
  { key: 'mapa_mental', label: 'Mapa Mental', icon: Network },
  { key: 'alarmes', label: 'Relógio & Alarmes', icon: AlarmClock },
  { key: 'planejamento', label: 'Planejamento Pessoal', icon: HeartPulse },
  { key: 'estudos', label: 'Estudos', icon: GraduationCap },
  { key: 'resumos_visuais', label: 'Resumo', icon: Palette },
  { key: 'gestao', label: 'Gestão & CRM', icon: Briefcase },
  { key: 'produtos', label: 'Produtos & Serviços', icon: Package },
  { key: 'jogo', label: 'Jogo', icon: Gamepad2 },
  { key: 'orcamento', label: 'Orçamento & BOM', icon: Wallet },
  { key: 'conteudo', label: 'Conteúdo Social', icon: Film },
  { key: 'portfolio', label: 'Artes & Portfólio 3D', icon: BookOpen },
  { key: 'engenharia', label: 'Engenharia & Veículos', icon: Cpu },
  { key: 'equipe', label: 'Equipe & Micael', icon: Users },
  { key: 'curriculo', label: 'Currículo (Micael)', icon: FileText },
  { key: 'configuracoes', label: 'Configurações', icon: Settings },
];

const SortablePillarRow: React.FC<{
  pillar: PillarDefinition;
  collapsed: boolean;
  isSelected: boolean;
  onSelect: () => void;
  onEdit: () => void;
}> = ({ pillar, collapsed, isSelected, onSelect, onEdit }) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: pillar.id });
  const style = { transform: CSS.Transform.toString(transform), transition };
  const IconComp = PILLAR_ICON_MAP[pillar.icon] || LayoutDashboard;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs transition-colors ${
        isSelected
          ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold'
          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/70 dark:hover:bg-slate-800/50'
      }`}
    >
      {!collapsed && (
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Reordenar pilar ${pillar.name}`}
          className="text-slate-300 dark:text-slate-600 hover:text-slate-500 cursor-grab active:cursor-grabbing shrink-0"
        >
          <GripVertical className="w-3 h-3" />
        </button>
      )}
      <button
        type="button"
        onClick={onSelect}
        title={`${pillar.code} · ${pillar.name}`}
        className="flex-1 flex items-center gap-2 min-w-0 text-left"
      >
        <span
          className="w-2.5 h-2.5 rounded-full shrink-0"
          style={{ backgroundColor: pillar.colorHex }}
        />
        {collapsed ? (
          <IconComp className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <span className="truncate">
            <span className="font-mono text-[10px] opacity-60 mr-1">{pillar.code}</span>
            {pillar.name}
          </span>
        )}
      </button>
      {!collapsed && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onEdit();
          }}
          aria-label={`Editar pilar ${pillar.name}`}
          className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-slate-400 hover:text-slate-900 dark:hover:text-white transition-opacity"
        >
          <Edit3 className="w-3 h-3" />
        </button>
      )}
    </div>
  );
};

export function playAlarmTone(soundId: AlarmItem['soundId'], volume = 80) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const gain = ctx.createGain();
    gain.gain.value = Math.max(0.05, Math.min(1, volume / 100)) * 0.25;
    gain.connect(ctx.destination);

    const freqs =
      soundId === 'radar'
        ? [880, 660, 880, 660]
        : soundId === 'pulse'
          ? [523, 659, 784]
          : soundId === 'zen'
            ? [396, 528]
            : [587, 740, 880];

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = soundId === 'radar' ? 'square' : soundId === 'zen' ? 'sine' : 'triangle';
      osc.frequency.value = f;
      osc.connect(gain);
      const t0 = ctx.currentTime + idx * 0.22;
      osc.start(t0);
      osc.stop(t0 + 0.18);
    });
  } catch {
    // Audio playback may be blocked prior to user gesture
  }
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeModule,
    setActiveModule,
    activePillarFilter,
    setActivePillarFilter,
    setPillarModalOpen,
    setEditingPillarId,
    activeWorkspace,
    workspaces,
    selectWorkspace,
    theme,
    toggleTheme,
    firebaseUser,
    undoToast,
    dismissToast,
    globalSearchOpen,
    setGlobalSearchOpen,
    quickCreateOpen,
    setQuickCreateOpen,
    updateWorkspace,
  } = usePlatform();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [quickKind, setQuickKind] = useState<'task' | 'tx' | 'card' | 'mistake' | 'post'>('task');
  const [quickTitle, setQuickTitle] = useState('');
  const [quickAmount, setQuickAmount] = useState(0);
  const [quickPillar, setQuickPillar] = useState('Planejamento');

  // Live clock & alarm watcher
  const [now, setNow] = useState(() => new Date());
  const [ringingAlarm, setRingingAlarm] = useState<AlarmItem | null>(null);
  const lastTriggeredRef = useRef<string>('');

  useEffect(() => {
    const id = window.setInterval(() => {
      const d = new Date();
      setNow(d);
      const hhmm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      const key = `${d.toISOString().slice(0, 10)}_${hhmm}`;
      if (d.getSeconds() === 0 && lastTriggeredRef.current !== key) {
        const day = d.getDay();
        const match = activeWorkspace.alarms.find(
          (a) => a.isEnabled && a.timeHhmm === hhmm && (a.repeatDays.length === 0 || a.repeatDays.includes(day)),
        );
        if (match) {
          lastTriggeredRef.current = key;
          setRingingAlarm(match);
          playAlarmTone(match.soundId, match.volume);
        }
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeWorkspace.alarms]);

  const nextAlarmInfo = useMemo(
    () => getNextAlarmCountdown(activeWorkspace.alarms, now),
    [activeWorkspace.alarms, now],
  );

  const visiblePillars = useMemo(
    () => [...activeWorkspace.pillars].filter((p) => !p.isArchived).sort((a, b) => a.orderIndex - b.orderIndex),
    [activeWorkspace.pillars],
  );

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const handlePillarDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = visiblePillars.findIndex((p) => p.id === active.id);
    const newIndex = visiblePillars.findIndex((p) => p.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    const reordered = arrayMove(visiblePillars, oldIndex, newIndex).map((p, idx) => ({ ...p, orderIndex: idx }));
    const archived = activeWorkspace.pillars.filter((p) => p.isArchived);
    updateWorkspace((ws) => ({ ...ws, pillars: [...reordered, ...archived] }), 'Ordem dos pilares atualizada.');
  };

  const todayIso = '2026-12-15';
  const dueTodayCount = useMemo(
    () => activeWorkspace.flashcards.filter((c) => c.nextReviewAt <= todayIso).length,
    [activeWorkspace.flashcards],
  );

  const allResolvedNavItems = useMemo(() => {
    const overrides = activeWorkspace.moduleOverrides || {};
    const customMods = activeWorkspace.customModules || [];
    const order = normalizeModuleOrder(activeWorkspace.moduleOrder, customMods);
    const builtinMap = new Map(NAV_ITEMS.map((item) => [item.key, item]));
    const customMap = new Map(customMods.map((m) => [m.id, m]));

    return order
      .map((key) => {
        const ov = overrides[key];
        const builtin = builtinMap.get(key);
        if (builtin) {
          return {
            key,
            label: ov?.label?.trim() || builtin.label,
            icon: ov?.icon ? resolveModuleIcon(ov.icon, builtin.icon) : builtin.icon,
            colorHex: ov?.colorHex,
            hidden: key === 'configuracoes' ? false : Boolean(ov?.hidden),
            isCustom: false,
          };
        }
        const custom = customMap.get(key);
        if (custom) {
          return {
            key: custom.id,
            label: ov?.label?.trim() || custom.name,
            icon: resolveModuleIcon(ov?.icon || custom.icon),
            colorHex: ov?.colorHex || custom.colorHex,
            hidden: Boolean(ov?.hidden),
            isCustom: true,
          };
        }
        return null;
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [activeWorkspace.moduleOrder, activeWorkspace.moduleOverrides, activeWorkspace.customModules]);

  const orderedNavItems = useMemo(
    () => allResolvedNavItems.filter((item) => !item.hidden),
    [allResolvedNavItems],
  );

  const activeNav =
    allResolvedNavItems.find((i) => i.key === activeModule) ||
    orderedNavItems[0] ||
    NAV_ITEMS[0];

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{ kind: string; title: string; subtitle: string; module: ModuleKey }> = [];
    activeWorkspace.tasks
      .filter((t) => t.title.toLowerCase().includes(q) || t.eapCode.toLowerCase().includes(q) || t.deliverableCode.toLowerCase().includes(q))
      .slice(0, 5)
      .forEach((t) => results.push({ kind: 'Tarefa', title: `${t.eapCode} · ${t.title}`, subtitle: `${t.pillar} · ${t.startDate}`, module: 'cronograma' }));
    activeWorkspace.productsServices
      .filter((p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((p) => results.push({ kind: 'Produto/Serviço', title: `${p.sku} · ${p.name}`, subtitle: `${p.businessUnit} · R$ ${p.salePrice}`, module: 'produtos' }));
    activeWorkspace.organizations
      .filter((o) => o.name.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((o) => results.push({ kind: 'Organização', title: o.name, subtitle: o.micaelRoles.join(', '), module: 'equipe' }));
    activeWorkspace.studyNotes
      .filter((n) => n.title.toLowerCase().includes(q) || n.contentMd.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((n) => results.push({ kind: 'Resumo', title: n.title, subtitle: n.tagPath, module: 'estudos' }));
    activeWorkspace.portfolioItems
      .filter((p) => p.title.toLowerCase().includes(q))
      .slice(0, 2)
      .forEach((p) => results.push({ kind: 'Portfólio', title: p.title, subtitle: p.category, module: 'portfolio' }));
    return results;
  }, [searchQuery, activeWorkspace]);

  const handleQuickCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    if (quickKind === 'task') {
      updateWorkspace((ws) => ({
        ...ws,
        tasks: [
          {
            id: `task-${Date.now()}`,
            eapCode: `Q.${ws.tasks.length + 1}`,
            pillar: quickPillar || ws.pillars[0]?.name || 'Planejamento',
            subtopic: 'Rápida',
            title: quickTitle.trim(),
            description: '',
            startDate: '2026-12-15',
            endDate: '2026-12-20',
            startTime: '09:00',
            endTime: '10:30',
            status: 'Em andamento',
            progress: 0,
            progressMode: 'auto',
            priority: 'Média',
            kanbanColumnId: 'doing',
            kanbanOrder: 500,
            assigneeName: 'Micael Nildo',
            deliverableCode: '',
            dependencyCode: '',
            tags: [],
          },
          ...ws.tasks,
        ],
      }), `Tarefa "${quickTitle.trim()}" criada.`);
      setActiveModule('cronograma');
    } else if (quickKind === 'tx') {
      updateWorkspace((ws) => ({
        ...ws,
        transactions: [
          {
            id: `tx-${Date.now()}`,
            costCenter: 'Pessoal',
            type: 'expense',
            category: 'Rápido',
            description: quickTitle.trim(),
            plannedAmount: quickAmount,
            actualAmount: quickAmount,
            dueDate: '2026-12-15',
            recurrence: 'Único',
            paymentMethod: 'PIX',
            status: 'Pago',
          },
          ...ws.transactions,
        ],
      }), 'Lançamento financeiro criado.');
      setActiveModule('orcamento');
    } else if (quickKind === 'card') {
      updateWorkspace((ws) => ({
        ...ws,
        flashcards: [
          {
            id: `fc-${Date.now()}`,
            deckName: 'Geral',
            cardType: 'basic',
            frontText: quickTitle.trim(),
            backText: 'Clique em editar para complementar o verso.',
            fsrsStability: 0.5,
            fsrsDifficulty: 5,
            reps: 0,
            lapses: 0,
            nextReviewAt: '2026-12-15',
            lastReviewAt: '',
          },
          ...ws.flashcards,
        ],
      }), 'Flashcard FSRS criado.');
      setActiveModule('estudos');
    } else if (quickKind === 'mistake') {
      updateWorkspace((ws) => ({
        ...ws,
        mistakeLogs: [
          {
            id: `err-${Date.now()}`,
            date: '2026-12-15',
            origin: 'Prova',
            subject: 'Geral',
            topic: quickTitle.trim(),
            questionText: quickTitle.trim(),
            myAnswer: '',
            correctAnswer: '',
            rootCause: 'Lacuna Conceitual',
            resolutionLatex: '',
            correctionRule: 'Revisar teoria base.',
            status: 'Aberto',
          },
          ...ws.mistakeLogs,
        ],
      }), 'Erro registrado no caderno.');
      setActiveModule('estudos');
    } else {
      updateWorkspace((ws) => ({
        ...ws,
        contentPieces: [
          {
            id: `cnt-${Date.now()}`,
            deliverableCode: `POST-${ws.contentPieces.length + 1}`,
            parentCode: '4.3',
            title: quickTitle.trim(),
            technicalSpec: '1080p vertical',
            format: 'Reels',
            channel: 'Instagram',
            stage: 'Ideia',
            hook: '',
            promise: '',
            scriptMd: '',
            cta: '',
            publishDate: '2026-12-22',
            metrics: { ctrPct: 0, retention30sPct: 0, views: 0, saves: 0 },
          },
          ...ws.contentPieces,
        ],
      }), 'Ideia de conteúdo criada.');
      setActiveModule('conteudo');
    }
    setQuickTitle('');
    setQuickAmount(0);
    setQuickCreateOpen(false);
  };

  const navigateForPillar = (p: PillarDefinition) => {
    setActivePillarFilter(activePillarFilter === p.name ? null : p.name);
    if (p.name === 'Engenharia') setActiveModule('engenharia');
    else if (p.name === 'Equipe') setActiveModule('equipe');
    else if (p.name === 'Gestão') setActiveModule('gestao');
    else if (p.name === 'Estudo') setActiveModule('estudos');
    else if (p.name === 'Artes') setActiveModule('portfolio');
    else if (p.name === 'Planejamento') setActiveModule('planejamento');
    else setActiveModule('dashboard');
    setMobileOpen(false);
  };

  const linkedRingingTask = ringingAlarm?.taskId
    ? activeWorkspace.tasks.find((t) => t.id === ringingAlarm.taskId) || null
    : null;

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Brand MN Organiza */}
      <div className="h-14 px-3.5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center font-display font-extrabold text-xs tracking-tighter shrink-0">
            MN
          </div>
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <span className="font-display font-bold text-sm tracking-tight block truncate">MN Organiza</span>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
          className="hidden lg:inline-flex p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Workspace Switcher & Fixed "+ Novo Pilar" Button */}
      {!collapsed && (
        <div className="p-3 border-b border-slate-200 dark:border-slate-800 space-y-2 shrink-0">
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Workspace MN
          </label>
          <select
            aria-label="Selecionar workspace"
            value={activeWorkspace.id}
            onChange={(e) => selectWorkspace(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-100 truncate"
          >
            {workspaces.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setGlobalSearchOpen(true)}
              className="flex-1 flex items-center justify-between px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs text-slate-500 hover:border-slate-300 dark:hover:border-slate-700"
            >
              <span className="flex items-center gap-1.5 truncate">
                <Search className="w-3.5 h-3.5 shrink-0" />
                Buscar...
              </span>
              <kbd className="font-mono text-[10px] text-slate-400">⌘K</kbd>
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingPillarId(null);
                setPillarModalOpen(true);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold whitespace-nowrap shrink-0"
              title="Criar novo pilar dinâmico"
            >
              <Plus className="w-3.5 h-3.5" />
              Novo Pilar
            </button>
          </div>
        </div>
      )}

      {/* Scrollable Pillars + Module Navigation */}
      <div className="flex-1 overflow-y-auto p-2 space-y-3">
        {/* Draggable Pillars Section */}
        <div>
          {!collapsed && (
            <div className="px-2 pb-1 flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Pilares ({visiblePillars.length})
              </span>
              {activePillarFilter && (
                <button
                  type="button"
                  onClick={() => setActivePillarFilter(null)}
                  className="text-[10px] text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Limpar filtro
                </button>
              )}
            </div>
          )}
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handlePillarDragEnd}>
            <SortableContext items={visiblePillars.map((p) => p.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-0.5">
                {visiblePillars.map((pillar) => (
                  <SortablePillarRow
                    key={pillar.id}
                    pillar={pillar}
                    collapsed={collapsed}
                    isSelected={activePillarFilter === pillar.name}
                    onSelect={() => navigateForPillar(pillar)}
                    onEdit={() => {
                      setEditingPillarId(pillar.id);
                      setPillarModalOpen(true);
                    }}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </div>

        {/* Modules Section */}
        <nav className="space-y-0.5 pt-2 border-t border-slate-200 dark:border-slate-800" aria-label="Módulos principais">
          {!collapsed && (
            <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Módulos
            </div>
          )}
          {orderedNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setActiveModule(item.key);
                  setMobileOpen(false);
                }}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <span style={!active && item.colorHex ? { color: item.colorHex } : undefined} className="shrink-0 flex items-center">
                  <Icon className="w-4 h-4 shrink-0" />
                </span>
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Profile Footer */}
      <div className="p-2.5 border-t border-slate-200 dark:border-slate-800 shrink-0">
        <button
          type="button"
          onClick={() => setActiveModule('configuracoes')}
          className="w-full flex items-center gap-2.5 text-left p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/70"
        >
          {firebaseUser?.photoURL ? (
            <img
              src={firebaseUser.photoURL}
              alt={firebaseUser.displayName || 'Perfil'}
              referrerPolicy="no-referrer"
              className="w-7 h-7 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
            />
          ) : (
            <div className="w-7 h-7 rounded-full bg-indigo-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
              {(firebaseUser?.displayName || 'MN').slice(0, 2).toUpperCase()}
            </div>
          )}
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-xs font-semibold truncate">{firebaseUser?.displayName || 'Micael Nildo'}</div>
              <div className="text-[11px] text-slate-500 truncate">{firebaseUser?.email || 'MN Organiza · Local'}</div>
            </div>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex print:hidden flex-col shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-all h-screen sticky top-0 ${
          collapsed ? 'w-16' : 'w-64'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 h-full shadow-xl">
            {sidebarContent}
          </div>
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={() => setMobileOpen(false)}
            className="flex-1 bg-slate-950/50"
          />
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Contextual Topbar */}
        <header className="print:hidden h-14 px-4 lg:px-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-3 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir navegação"
              className="lg:hidden p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500 truncate">
              <span className="hidden sm:inline font-mono font-bold text-slate-900 dark:text-white">MN</span>
              <span className="hidden sm:inline truncate max-w-[150px]">{activeWorkspace.name}</span>
              <span className="hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 dark:text-white truncate">{activeNav.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Compact Live Clock + Next Alarm Widget */}
            <button
              type="button"
              onClick={() => setActiveModule('alarmes')}
              aria-label="Abrir Relógio e Alarmes"
              className="hidden md:inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-700 dark:text-slate-200 hover:border-indigo-400 transition-colors whitespace-nowrap"
            >
              <Clock className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              <span className="font-mono font-semibold tabular-nums">
                {now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
              </span>
              {nextAlarmInfo && (
                <span className="text-[11px] text-slate-500 dark:text-slate-400 border-l border-slate-200 dark:border-slate-700 pl-2 font-mono tabular-nums">
                  Próx: {nextAlarmInfo.alarm.timeHhmm} ({nextAlarmInfo.formatted})
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveModule('estudos')}
              aria-label="Ver revisões FSRS pendentes"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Bell className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span className="hidden sm:inline font-mono tabular-nums">{dueTodayCount} FSRS</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setQuickCreateOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium hover:opacity-90 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Novo
            </button>
          </div>
        </header>

        {/* Active Module Content */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>

      {/* Dynamic Pillar Create/Edit Modal */}
      <PillarModal />

      {/* Ringing Alarm Modal */}
      {ringingAlarm && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Alarme disparado">
          <div className="w-full max-w-md rounded-2xl border border-cyan-500/40 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-cyan-600/15 text-cyan-600 dark:text-cyan-400 flex items-center justify-center animate-bounce">
              <AlarmClock className="w-6 h-6" />
            </div>
            <div>
              <div className="font-mono text-3xl font-bold tabular-nums">{ringingAlarm.timeHhmm}</div>
              <h3 className="font-display font-bold text-lg mt-1">{ringingAlarm.label}</h3>
            </div>
            {linkedRingingTask && (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-2">
                <div className="font-medium">Tarefa vinculada: {linkedRingingTask.eapCode} · {linkedRingingTask.title}</div>
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveModule('cronograma');
                      setRingingAlarm(null);
                    }}
                    className="px-2.5 py-1 rounded-md bg-indigo-600 text-white text-xs font-medium"
                  >
                    Abrir Tarefa
                  </button>
                  {linkedRingingTask.folderUrl && <FolderLinkButton url={linkedRingingTask.folderUrl} />}
                </div>
              </div>
            )}
            <div className="flex items-center justify-center gap-3 pt-2">
              {ringingAlarm.snoozeMin > 0 && (
                <button
                  type="button"
                  onClick={() => setRingingAlarm(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium"
                >
                  Adiar ({ringingAlarm.snoozeMin} min)
                </button>
              )}
              <button
                type="button"
                onClick={() => setRingingAlarm(null)}
                className="px-5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold"
              >
                Parar Alarme
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Search Modal (Ctrl+K) */}
      {globalSearchOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-start justify-center pt-20 px-4"
          onClick={() => setGlobalSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar tarefas, produtos, organizações, resumos ou portfólio..."
                className="flex-1 bg-transparent text-sm outline-none"
              />
              <button type="button" onClick={() => setGlobalSearchOpen(false)} aria-label="Fechar busca">
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {searchQuery.trim() === '' ? (
                <p className="p-4 text-xs text-slate-500">Digite para buscar em toda a MN Organiza.</p>
              ) : searchResults.length === 0 ? (
                <p className="p-4 text-xs text-slate-500">Nenhum resultado encontrado.</p>
              ) : (
                searchResults.map((r, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setActiveModule(r.module);
                      setGlobalSearchOpen(false);
                      setSearchQuery('');
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{r.title}</div>
                      <div className="text-xs text-slate-500 truncate">{r.subtitle}</div>
                    </div>
                    <span className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400 shrink-0">{r.kind}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Global "+ Novo" Modal */}
      {quickCreateOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
          onClick={() => setQuickCreateOpen(false)}
        >
          <form
            onSubmit={handleQuickCreate}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-base">Criação Rápida MN</h2>
              <button type="button" onClick={() => setQuickCreateOpen(false)} aria-label="Fechar modal">
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="grid grid-cols-5 gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg text-xs">
              {(
                [
                  ['task', 'Tarefa'],
                  ['tx', 'Finança'],
                  ['card', 'FSRS'],
                  ['mistake', 'Erro'],
                  ['post', 'Post'],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setQuickKind(k)}
                  className={`py-1.5 rounded-md font-medium ${
                    quickKind === k ? 'bg-white dark:bg-slate-900 shadow-sm text-slate-900 dark:text-white' : 'text-slate-500'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            {quickKind === 'task' && (
              <div>
                <label className="block text-xs font-medium mb-1">Pilar</label>
                <select
                  value={quickPillar}
                  onChange={(e) => setQuickPillar(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  {visiblePillars.map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.code} · {p.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="block text-xs font-medium mb-1">Título / Descrição</label>
              <input
                type="text"
                required
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                placeholder="Digite o título..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            {quickKind === 'tx' && (
              <div>
                <label className="block text-xs font-medium mb-1">Valor (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  value={quickAmount}
                  onChange={(e) => setQuickAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                />
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setQuickCreateOpen(false)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold"
              >
                Criar agora
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Undo Toast */}
      {undoToast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs shadow-xl border border-slate-700">
          <span>{undoToast.message}</span>
          <button
            type="button"
            onClick={undoToast.undo}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/15 hover:bg-white/25 font-semibold"
          >
            <Undo2 className="w-3.5 h-3.5" />
            Desfazer (Ctrl+Z)
          </button>
          <button type="button" onClick={dismissToast} aria-label="Dispensar aviso" className="text-slate-400 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
