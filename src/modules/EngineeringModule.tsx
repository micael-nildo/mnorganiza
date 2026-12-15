import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Cpu,
  Edit3,
  ListChecks,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import {
  calcCubeSatBudgets,
  calcMotoGeometry,
  calcRcPlaneSpecs,
  calcRocketSpecs,
} from '../utils/engineeringCalc';
import {
  buildVehicleThreeMonthSchedule,
  filterSubtasks,
  getEffectiveTaskProgress,
  type SubtaskStatusFilter,
} from '../utils/mnLogic';
import { Viewer3D } from '../components/Viewer3D';
import { EmptyModuleState } from '../components/EmptyModuleState';
import { FolderLinkButton } from '../components/FolderLinkButton';
import { TaskDetailDrawer } from '../components/TaskDetailDrawer';
import {
  DEFAULT_VEHICLE_COLORS,
  type EngineeringPhase,
  type EngineeringVehicle,
  type ProductServiceItem,
  type SubtaskItem,
  type TaskItem,
  type VehicleType,
} from '../types/platform';

const VEHICLE_TASK_KEYWORDS: Record<VehicleType, string[]> = {
  rc_plane: ['aeronave', 'rc'],
  car: ['carro', 'formula', 'f1'],
  rocket: ['foguete', 'mojave'],
  satellite: ['satélite', 'satelite', 'cubesat'],
  moto: ['moto'],
};

const VEHICLE_COLOR_SWATCHES = ['#EF4444', '#DB2777', '#8B5CF6', '#06B6D4', '#8B4513', '#2563EB', '#10B981', '#F59E0B'];

const PRESET_TYPE_LABELS: Record<VehicleType, string> = {
  rc_plane: 'Aeronave / Drone (XFLR5)',
  car: 'Carro / Veículo 4 Rodas (FS/EV)',
  rocket: 'Foguete / Propulsão (OpenRocket)',
  satellite: 'Satélite / Aeroespacial (GMAT)',
  moto: 'Moto / Chassi 2 Rodas (Geometria)',
};

export const EngineeringModule: React.FC = () => {
  const { activeWorkspace, updateWorkspace, importModuleTemplate, setActiveModule } = usePlatform();
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(activeWorkspace.vehicles[0]?.id || '');
  const [editingMeta, setEditingMeta] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftSubtitle, setDraftSubtitle] = useState('');
  const [draftColor, setDraftColor] = useState('#EF4444');
  const [draftVehicleType, setDraftVehicleType] = useState<VehicleType>('rc_plane');

  // New Product / Vehicle modal state
  const [newProductOpen, setNewProductOpen] = useState(false);
  const [newProdName, setNewProdName] = useState('');
  const [newProdSubtitle, setNewProdSubtitle] = useState('');
  const [newProdColor, setNewProdColor] = useState('#3B82F6');
  const [newProdType, setNewProdType] = useState<VehicleType>('rc_plane');
  const [newProdSyncCatalog, setNewProdSyncCatalog] = useState(true);
  const [newProdSalePrice, setNewProdSalePrice] = useState('4500');
  const [newProdStartDate, setNewProdStartDate] = useState('2027-02-01');
  const [newProdGenSchedule, setNewProdGenSchedule] = useState(true);
  const [newProdError, setNewProdError] = useState('');

  // Phase checklist quick-add state
  const [phaseNewCheck, setPhaseNewCheck] = useState<Record<string, string>>({});

  // 3-month schedule generator & Task Drawer state
  const [scheduleStartDate, setScheduleStartDate] = useState('2027-01-01');
  const [taskDrawerOpen, setTaskDrawerOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);

  // Vehicle subtasks quick-add state
  const [newSubTitle, setNewSubTitle] = useState('');
  const [newSubTaskId, setNewSubTaskId] = useState('');
  const [newSubStartDate, setNewSubStartDate] = useState('2027-01-15');
  const [newSubEndDate, setNewSubEndDate] = useState('2027-02-15');
  const [newSubStartTime, setNewSubStartTime] = useState('14:00');
  const [newSubEndTime, setNewSubEndTime] = useState('17:00');
  const [newSubAssignee, setNewSubAssignee] = useState('Micael Nildo');

  // Vehicle subtasks filter & explicit inline edit state
  const [subSearch, setSubSearch] = useState('');
  const [subStatusFilter, setSubStatusFilter] = useState<SubtaskStatusFilter>('all');
  const [subTaskFilter, setSubTaskFilter] = useState('Todas');
  const [subAssigneeFilter, setSubAssigneeFilter] = useState('Todos');
  const [editingSubId, setEditingSubId] = useState<string | null>(null);
  const [editSubDraft, setEditSubDraft] = useState({
    taskId: '',
    title: '',
    startDate: '',
    endDate: '',
    startTime: '',
    endTime: '',
    assigneeName: 'Micael Nildo',
    folderUrl: '',
  });
  const [editSubError, setEditSubError] = useState('');

  const activeVehicle = useMemo(
    () =>
      activeWorkspace.vehicles.find((v) => v.id === selectedVehicleId) ||
      activeWorkspace.vehicles[0],
    [activeWorkspace.vehicles, selectedVehicleId],
  );

  const activeColor = activeVehicle
    ? activeVehicle.color || DEFAULT_VEHICLE_COLORS[activeVehicle.vehicleType] || '#EF4444'
    : '#EF4444';

  const teamNames = useMemo(() => {
    const names = ['Micael Nildo', ...activeWorkspace.teamMembers.map((m) => m.name)];
    return Array.from(new Set(names));
  }, [activeWorkspace.teamMembers]);

  const tasksById = useMemo(
    () => new Map(activeWorkspace.tasks.map((t) => [t.id, t])),
    [activeWorkspace.tasks],
  );

  const vehicleTasks = useMemo(() => {
    if (!activeVehicle) return [] as TaskItem[];
    const isSeededDefault = ['veh-rc', 'veh-car', 'veh-rocket', 'veh-sat', 'veh-moto'].includes(activeVehicle.id);
    const keywords = isSeededDefault ? VEHICLE_TASK_KEYWORDS[activeVehicle.vehicleType] || [] : [];
    const customLower = activeVehicle.name.split('—')[0].trim().toLowerCase();
    return activeWorkspace.tasks
      .filter((t) => {
        if (t.pillar !== 'Engenharia') return false;
        if (t.tags?.includes(activeVehicle.id)) return true;
        if (t.id.startsWith(`task-eng3m-${activeVehicle.id.toLowerCase()}-`)) return true;
        const hay = `${t.subtopic} ${t.title}`.toLowerCase();
        if (customLower && hay.includes(customLower)) return true;
        return keywords.some((kw) => hay.includes(kw));
      })
      .sort((a, b) => a.startDate.localeCompare(b.startDate) || a.eapCode.localeCompare(b.eapCode));
  }, [activeWorkspace.tasks, activeVehicle]);

  const threeMonthTasks = useMemo(() => {
    if (!activeVehicle) return [] as TaskItem[];
    const slug = activeVehicle.id.replace(/[^a-z0-9_-]/gi, '').toLowerCase();
    return vehicleTasks.filter(
      (t) => t.id.startsWith(`task-eng3m-${slug}-`) || t.tags?.includes('cronograma-3-meses'),
    );
  }, [vehicleTasks, activeVehicle]);

  const vehicleSubtasks = useMemo(() => {
    const ids = new Set(vehicleTasks.map((t) => t.id));
    return activeWorkspace.subtasks
      .filter((s) => ids.has(s.taskId))
      .sort((a, b) => (a.startDate || a.dueDate || '').localeCompare(b.startDate || b.dueDate || '') || a.orderIndex - b.orderIndex);
  }, [activeWorkspace.subtasks, vehicleTasks]);

  const hasSubFilters = Boolean(
    subSearch.trim() || subStatusFilter !== 'all' || subTaskFilter !== 'Todas' || subAssigneeFilter !== 'Todos',
  );

  const filteredVehicleSubtasks = useMemo(
    () =>
      filterSubtasks(vehicleSubtasks, tasksById, {
        search: subSearch,
        status: subStatusFilter,
        taskId: subTaskFilter,
        assignee: subAssigneeFilter,
      }),
    [vehicleSubtasks, tasksById, subSearch, subStatusFilter, subTaskFilter, subAssigneeFilter],
  );

  useEffect(() => {
    setEditingMeta(false);
    setEditingSubId(null);
    setEditSubError('');
    setSubSearch('');
    setSubStatusFilter('all');
    setSubTaskFilter('Todas');
    setSubAssigneeFilter('Todos');
    setNewSubTaskId(vehicleTasks[0]?.id || '');
    if (threeMonthTasks[0]) {
      setScheduleStartDate(threeMonthTasks[0].startDate);
    }
    if (vehicleTasks[0]) {
      setNewSubStartDate(vehicleTasks[0].startDate);
      setNewSubEndDate(vehicleTasks[0].endDate);
      setNewSubStartTime(vehicleTasks[0].startTime);
      setNewSubEndTime(vehicleTasks[0].endTime);
    }
  }, [activeVehicle?.id]);

  const startEditVehicleSubtask = (sub: SubtaskItem) => {
    setEditingSubId(sub.id);
    setEditSubDraft({
      taskId: sub.taskId,
      title: sub.title,
      startDate: sub.startDate || '',
      endDate: sub.endDate || sub.dueDate || '',
      startTime: sub.startTime || '',
      endTime: sub.endTime || sub.dueTime || '',
      assigneeName: sub.assigneeName || 'Micael Nildo',
      folderUrl: sub.folderUrl || '',
    });
    setEditSubError('');
  };

  const saveEditVehicleSubtask = () => {
    if (!editingSubId) return;
    const trimmed = editSubDraft.title.trim();
    if (!trimmed) {
      setEditSubError('Informe o título da subtarefa.');
      return;
    }
    if (editSubDraft.startDate && editSubDraft.endDate && editSubDraft.endDate < editSubDraft.startDate) {
      setEditSubError('A data fim deve ser igual ou posterior à data início.');
      return;
    }
    updateWorkspace(
      (ws) => ({
        ...ws,
        subtasks: ws.subtasks.map((s) =>
          s.id === editingSubId
            ? {
                ...s,
                taskId: editSubDraft.taskId || s.taskId,
                title: trimmed,
                startDate: editSubDraft.startDate,
                endDate: editSubDraft.endDate,
                dueDate: editSubDraft.endDate,
                startTime: editSubDraft.startTime,
                endTime: editSubDraft.endTime,
                dueTime: editSubDraft.endTime,
                assigneeName: editSubDraft.assigneeName,
                folderUrl: editSubDraft.folderUrl.trim(),
              }
            : s,
        ),
      }),
      `Subtarefa "${trimmed}" atualizada.`,
    );
    setEditingSubId(null);
    setEditSubError('');
  };

  const handleAddVehicleSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVehicle || !newSubTitle.trim()) return;
    let targetTaskId = newSubTaskId || vehicleTasks[0]?.id || '';
    const subId = `sub-eng-${Date.now()}`;

    updateWorkspace(
      (ws) => {
        let nextTasks = ws.tasks;
        if (!targetTaskId) {
          targetTaskId = `task-eng-${Date.now()}`;
          const createdTask: TaskItem = {
            id: targetTaskId,
            eapCode: `5.${activeWorkspace.vehicles.findIndex((v) => v.id === activeVehicle.id) + 1}.1`,
            pillar: 'Engenharia',
            subtopic: activeVehicle.name,
            title: `Desenvolvimento Técnico — ${activeVehicle.name}`,
            description: `Tarefa técnica vinculada ao veículo ${activeVehicle.name}.`,
            startDate: newSubStartDate,
            endDate: newSubEndDate,
            startTime: newSubStartTime,
            endTime: newSubEndTime,
            status: 'Em andamento',
            progress: 0,
            progressMode: 'auto',
            priority: 'Alta',
            organizationName: `Equipe ${activeVehicle.name}`,
            kanbanColumnId: 'doing',
            kanbanOrder: 500,
            assigneeName: newSubAssignee,
            deliverableCode: '',
            dependencyCode: '',
            tags: ['Engenharia', activeVehicle.name],
          };
          nextTasks = [createdTask, ...ws.tasks];
        }
        const siblingCount = ws.subtasks.filter((s) => s.taskId === targetTaskId).length;
        const createdSub: SubtaskItem = {
          id: subId,
          taskId: targetTaskId,
          title: newSubTitle.trim(),
          isCompleted: false,
          assigneeName: newSubAssignee,
          startDate: newSubStartDate,
          endDate: newSubEndDate,
          startTime: newSubStartTime,
          endTime: newSubEndTime,
          dueDate: newSubEndDate,
          dueTime: newSubEndTime,
          orderIndex: siblingCount,
        };
        return {
          ...ws,
          tasks: nextTasks,
          subtasks: [...ws.subtasks, createdSub],
        };
      },
      `Subtarefa adicionada a "${activeVehicle.name}".`,
    );
    setNewSubTitle('');
  };

  const patchSubtask = (subId: string, patch: Partial<SubtaskItem>) => {
    updateWorkspace((ws) => ({
      ...ws,
      subtasks: ws.subtasks.map((s) => (s.id === subId ? { ...s, ...patch } : s)),
    }));
  };

  const startEditMeta = () => {
    if (!activeVehicle) return;
    setDraftName(activeVehicle.name);
    setDraftSubtitle(activeVehicle.subtitle);
    setDraftColor(activeColor);
    setDraftVehicleType(activeVehicle.vehicleType);
    setEditingMeta(true);
  };

  const saveVehicleMeta = () => {
    if (!activeVehicle) return;
    const nextName = draftName.trim();
    if (!nextName) return;
    const oldName = activeVehicle.name;
    const oldShort = oldName.split('—')[0].trim();
    const nextShort = nextName.split('—')[0].trim();
    const nextSubtitle = draftSubtitle.trim();
    updateWorkspace(
      (ws) => ({
        ...ws,
        vehicles: ws.vehicles.map((v) =>
          v.id === activeVehicle.id
            ? {
                ...v,
                name: nextName,
                subtitle: nextSubtitle || v.subtitle,
                color: draftColor,
                vehicleType: draftVehicleType,
              }
            : v,
        ),
        tasks: ws.tasks.map((t) =>
          t.subtopic === oldName || t.subtopic === oldShort ? { ...t, subtopic: nextShort } : t,
        ),
        transactions: ws.transactions.map((tx) =>
          tx.costCenter === oldName || tx.costCenter === oldShort ? { ...tx, costCenter: nextShort } : tx,
        ),
      }),
      `Veículo "${nextName}" atualizado.`,
    );
    setEditingMeta(false);
  };

  const handleDeleteVehicle = () => {
    if (!activeVehicle || activeWorkspace.vehicles.length <= 1) return;
    const remaining = activeWorkspace.vehicles.filter((v) => v.id !== activeVehicle.id);
    updateWorkspace(
      (ws) => ({
        ...ws,
        vehicles: ws.vehicles.filter((v) => v.id !== activeVehicle.id),
      }),
      `Produto/Veículo "${activeVehicle.name}" removido.`,
    );
    setSelectedVehicleId(remaining[0]?.id || '');
    setEditingMeta(false);
  };

  const handleCreateProductVehicle = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newProdName.trim();
    if (!cleanName) {
      setNewProdError('Informe o nome do produto ou veículo.');
      return;
    }
    const id = `veh-custom-${Date.now()}`;
    const defaultPhases: EngineeringPhase[] = [
      { phase: 'Definição', progress: 0, checklist: [{ id: `${id}-p1`, label: 'Definir requisitos técnicos, metas e segurança', done: false }] },
      { phase: 'Modelagem', progress: 0, checklist: [{ id: `${id}-p2`, label: 'Modelagem CAD 3D e desenhos de fabricação', done: false }] },
      { phase: 'Simulação', progress: 0, checklist: [{ id: `${id}-p3`, label: 'Simulações estruturais e funcionais', done: false }] },
      { phase: 'Compra', progress: 0, checklist: [{ id: `${id}-p4`, label: 'Cotação e aquisição de itens da BOM técnica', done: false }] },
      { phase: 'Construção', progress: 0, checklist: [{ id: `${id}-p5`, label: 'Fabricação, montagem e integração dos subsistemas', done: false }] },
      { phase: 'Testes', progress: 0, checklist: [{ id: `${id}-p6`, label: 'Ensaios em bancada, calibração e validação final', done: false }] },
    ];
    const createdVehicle: EngineeringVehicle = {
      id,
      vehicleType: newProdType,
      name: cleanName,
      subtitle: newProdSubtitle.trim() || `Produto de Engenharia · ${PRESET_TYPE_LABELS[newProdType]}`,
      color: newProdColor,
      productCategory: 'Engenharia',
      specs: {},
      phases: defaultPhases,
    };

    const scheduleGen = newProdGenSchedule
      ? buildVehicleThreeMonthSchedule(createdVehicle, newProdStartDate || '2027-02-01', `5.${activeWorkspace.vehicles.length + 1}`)
      : { tasks: [], subtasks: [] };

    const catalogItem: ProductServiceItem | null = newProdSyncCatalog
      ? {
          id: `ps-eng-${Date.now()}`,
          sku: `ENG-${String(activeWorkspace.productsServices.length + 1).padStart(3, '0')}`,
          kind: 'product',
          businessUnit: 'Engenharia & Protótipos',
          name: cleanName,
          description: createdVehicle.subtitle,
          techSpec: PRESET_TYPE_LABELS[newProdType],
          pricingUnit: 'unidade',
          directCost: Math.round((Number(newProdSalePrice) || 0) * 0.55),
          taxPercent: 8,
          salePrice: Number(newProdSalePrice) || 0,
          targetMarginPct: 30,
          stockQty: 1,
          minStock: 1,
          slaText: 'Construção em 3 meses (90 dias)',
          folderUrl: '',
          mediaUrls: [],
          showInPortfolio: true,
          status: 'Em desenvolvimento',
        }
      : null;

    updateWorkspace(
      (ws) => ({
        ...ws,
        vehicles: [...ws.vehicles, createdVehicle],
        tasks: [...ws.tasks, ...scheduleGen.tasks],
        subtasks: [...ws.subtasks, ...scheduleGen.subtasks],
        productsServices: catalogItem ? [catalogItem, ...ws.productsServices] : ws.productsServices,
      }),
      `Novo produto/veículo "${cleanName}" criado${newProdGenSchedule ? ' com cronograma de 3 meses' : ''}!`,
    );

    setSelectedVehicleId(id);
    setNewProductOpen(false);
    setNewProdName('');
    setNewProdSubtitle('');
    setNewProdError('');
  };

  const handleGenerateThreeMonthPlan = () => {
    if (!activeVehicle) return;
    const idx = Math.max(0, activeWorkspace.vehicles.findIndex((v) => v.id === activeVehicle.id));
    const gen = buildVehicleThreeMonthSchedule(activeVehicle, scheduleStartDate || '2027-01-01', `5.${idx + 1}`);
    const slug = activeVehicle.id.replace(/[^a-z0-9_-]/gi, '').toLowerCase();
    updateWorkspace(
      (ws) => ({
        ...ws,
        tasks: [...ws.tasks.filter((t) => !t.id.startsWith(`task-eng3m-${slug}-`)), ...gen.tasks],
        subtasks: [...ws.subtasks.filter((s) => !s.id.startsWith(`sub-eng3m-${slug}-`)), ...gen.subtasks],
      }),
      `Cronograma de 3 meses (12 semanas) de "${activeVehicle.name}" gerado a partir de ${scheduleStartDate}.`,
    );
  };

  const openNewVehicleTask = () => {
    if (!activeVehicle) return;
    const idx = Math.max(0, activeWorkspace.vehicles.findIndex((v) => v.id === activeVehicle.id));
    const shortName = activeVehicle.name.split('—')[0].trim();
    setEditingTask({
      id: '',
      eapCode: `5.${idx + 1}.${vehicleTasks.length + 1}`,
      pillar: 'Engenharia',
      subtopic: shortName,
      title: '',
      description: `Atividade técnica para ${activeVehicle.name}.`,
      startDate: scheduleStartDate || '2027-01-15',
      endDate: scheduleStartDate || '2027-01-30',
      startTime: '14:00',
      endTime: '17:00',
      status: 'Não iniciado',
      progress: 0,
      progressMode: 'auto',
      priority: 'Alta',
      organizationName: `Equipe ${shortName}`,
      folderUrl: '',
      extraLinks: [],
      kanbanColumnId: 'todo',
      kanbanOrder: 500,
      dependencies: [],
      assigneeName: 'Micael Nildo',
      deliverableCode: '',
      dependencyCode: '',
      tags: ['engenharia', activeVehicle.id, shortName],
    });
    setTaskDrawerOpen(true);
  };

  const vehicleBom = useMemo(
    () =>
      activeVehicle
        ? activeWorkspace.bomItems.filter(
            (b) => b.vehicleId === activeVehicle.id || (!b.vehicleId && b.vehicleType === activeVehicle.vehicleType),
          )
        : [],
    [activeWorkspace.bomItems, activeVehicle],
  );

  const bomTotal = useMemo(
    () => vehicleBom.reduce((sum, b) => sum + b.qty * b.unitCost + b.shippingTax, 0),
    [vehicleBom],
  );

  const patchVehicleSpec = (key: string, value: number | string | boolean) => {
    if (!activeVehicle) return;
    updateWorkspace((ws) => ({
      ...ws,
      vehicles: ws.vehicles.map((v) =>
        v.id === activeVehicle.id ? { ...v, specs: { ...v.specs, [key]: value } } : v,
      ),
    }));
  };

  const toggleVehicleCheck = (phaseName: string, checkId: string) => {
    if (!activeVehicle) return;
    updateWorkspace((ws) => ({
      ...ws,
      vehicles: ws.vehicles.map((v) => {
        if (v.id !== activeVehicle.id) return v;
        return {
          ...v,
          phases: v.phases.map((ph) => {
            if (ph.phase !== phaseName) return ph;
            const nextList = ph.checklist.map((c) => (c.id === checkId ? { ...c, done: !c.done } : c));
            const pct = nextList.length
              ? Math.round((nextList.filter((c) => c.done).length / nextList.length) * 100)
              : 0;
            return { ...ph, checklist: nextList, progress: pct };
          }),
        };
      }),
    }));
  };

  const addPhaseCheckItem = (phaseName: string) => {
    if (!activeVehicle) return;
    const text = (phaseNewCheck[phaseName] || '').trim();
    if (!text) return;
    updateWorkspace((ws) => ({
      ...ws,
      vehicles: ws.vehicles.map((v) => {
        if (v.id !== activeVehicle.id) return v;
        return {
          ...v,
          phases: v.phases.map((ph) => {
            if (ph.phase !== phaseName) return ph;
            const nextList = [...ph.checklist, { id: `chk-${Date.now()}`, label: text, done: false }];
            const pct = Math.round((nextList.filter((c) => c.done).length / nextList.length) * 100);
            return { ...ph, checklist: nextList, progress: pct };
          }),
        };
      }),
    }));
    setPhaseNewCheck((prev) => ({ ...prev, [phaseName]: '' }));
  };

  const removePhaseCheckItem = (phaseName: string, checkId: string) => {
    if (!activeVehicle) return;
    updateWorkspace((ws) => ({
      ...ws,
      vehicles: ws.vehicles.map((v) => {
        if (v.id !== activeVehicle.id) return v;
        return {
          ...v,
          phases: v.phases.map((ph) => {
            if (ph.phase !== phaseName) return ph;
            const nextList = ph.checklist.filter((c) => c.id !== checkId);
            const pct = nextList.length
              ? Math.round((nextList.filter((c) => c.done).length / nextList.length) * 100)
              : 0;
            return { ...ph, checklist: nextList, progress: pct };
          }),
        };
      }),
    }));
  };

  if (activeWorkspace.vehicles.length === 0) {
    return (
      <EmptyModuleState
        title="Pilar Engenharia sem veículos cadastrados"
        description="Importe os 5 veículos técnicos oficiais (Aeronave RC, Carro, Foguete, Satélite e Moto) com calculadoras, modelos 3D, cronograma de 3 meses e BOM técnica."
        primaryLabel="Importar 5 Veículos de Engenharia"
        onCreateFirst={() => importModuleTemplate('engenharia')}
        onImportTemplate={() => importModuleTemplate('engenharia')}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-red-600/15 text-red-600 dark:text-red-400">
              <Cpu className="w-3.5 h-3.5" />
            </span>
            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-red-600 dark:text-red-400">
              Pilar 05 · Estritamente Técnico
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
            Engenharia Veicular & Aeroespacial
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            P&D, CAD 3D, simulações (XFLR5, FEA, CFD, HalfCatSim, OpenRocket, GMAT), BOM técnica e 6 fases por veículo
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          <button
            type="button"
            onClick={() => {
              setNewProdColor(VEHICLE_COLOR_SWATCHES[activeWorkspace.vehicles.length % VEHICLE_COLOR_SWATCHES.length]);
              setNewProdError('');
              setNewProductOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Novo Produto / Veículo
          </button>
          <button
            type="button"
            onClick={() => setActiveModule('orcamento')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Package className="w-3.5 h-3.5" style={{ color: activeColor }} />
            Abrir BOM Completa
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Vehicle Selector with Per-Vehicle Color */}
      <div className="flex flex-wrap gap-2">
        {activeWorkspace.vehicles.map((v) => {
          const avgProgress = v.phases.length
            ? Math.round(v.phases.reduce((s, p) => s + p.progress, 0) / v.phases.length)
            : 0;
          const vColor = v.color || DEFAULT_VEHICLE_COLORS[v.vehicleType] || '#EF4444';
          const isSelected = activeVehicle?.id === v.id;
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => setSelectedVehicleId(v.id)}
              style={
                isSelected
                  ? { backgroundColor: vColor, borderColor: vColor, color: '#ffffff' }
                  : { borderColor: `${vColor}55` }
              }
              className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-all whitespace-nowrap flex items-center gap-2 ${
                isSelected
                  ? 'shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: isSelected ? '#ffffff' : vColor }}
              />
              <span>{v.name.split('—')[0].split('(')[0].trim()}</span>
              <span
                className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${
                  isSelected
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}
              >
                {avgProgress}%
              </span>
            </button>
          );
        })}
      </div>

      {activeVehicle && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-6">
              <Viewer3D
                preset={activeVehicle.vehicleType}
                heightClass="h-[370px]"
                title={`${activeVehicle.name} · CAD / GLB`}
                accentColor={activeColor}
              />
            </div>

            {/* Technical Calculator Panel per Vehicle */}
            <div
              className="lg:col-span-6 rounded-xl border bg-white dark:bg-slate-900 p-5 space-y-4"
              style={{ borderColor: `${activeColor}45` }}
            >
              {editingMeta ? (
                <div className="space-y-3 p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-medium text-slate-500 mb-1">Nome do Veículo / Produto</label>
                      <input
                        type="text"
                        autoFocus
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveVehicleMeta();
                          if (e.key === 'Escape') setEditingMeta(false);
                        }}
                        placeholder="Ex.: Satélite, Moto, Carro..."
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium text-slate-500 mb-1">Subtítulo / Especificação</label>
                      <input
                        type="text"
                        value={draftSubtitle}
                        onChange={(e) => setDraftSubtitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveVehicleMeta();
                          if (e.key === 'Escape') setEditingMeta(false);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
                    <div>
                      <label className="block text-[10px] font-medium text-slate-500 mb-1">Cor do Veículo</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          aria-label="Escolher cor do veículo"
                          value={draftColor}
                          onChange={(e) => setDraftColor(e.target.value)}
                          className="w-8 h-8 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                        />
                        <div className="flex flex-wrap gap-1.5">
                          {VEHICLE_COLOR_SWATCHES.map((sw) => (
                            <button
                              key={sw}
                              type="button"
                              onClick={() => setDraftColor(sw)}
                              aria-label={`Selecionar cor ${sw}`}
                              className={`w-5 h-5 rounded-full border-2 ${
                                draftColor === sw ? 'border-slate-900 dark:border-white scale-110' : 'border-transparent'
                              }`}
                              style={{ backgroundColor: sw }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium text-slate-500 mb-1">Calculadora / Modelo 3D</label>
                      <select
                        aria-label="Tipo de calculadora e modelo 3D"
                        value={draftVehicleType}
                        onChange={(e) => setDraftVehicleType(e.target.value as VehicleType)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                      >
                        {(Object.keys(PRESET_TYPE_LABELS) as VehicleType[]).map((vt) => (
                          <option key={vt} value={vt}>
                            {PRESET_TYPE_LABELS[vt]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    {activeWorkspace.vehicles.length > 1 ? (
                      <button
                        type="button"
                        onClick={handleDeleteVehicle}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 text-[11px] font-medium"
                      >
                        <Trash2 className="w-3 h-3" /> Excluir
                      </button>
                    ) : (
                      <span />
                    )}
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingMeta(false)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-[11px] font-medium"
                      >
                        <X className="w-3 h-3" /> Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={saveVehicleMeta}
                        style={{ backgroundColor: draftColor }}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-md text-white text-[11px] font-semibold"
                      >
                        <Check className="w-3 h-3" /> Salvar Veículo
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: activeColor }}
                      />
                      <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
                        {activeVehicle.name}
                      </h2>
                      <button
                        type="button"
                        onClick={startEditMeta}
                        title="Editar nome, subtítulo, cor e tipo do veículo"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:border-slate-400 transition-colors"
                      >
                        <Pencil className="w-3 h-3" /> Editar veículo
                      </button>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{activeVehicle.subtitle}</p>
                  </div>
                  <Wrench className="w-4 h-4 shrink-0 mt-0.5" style={{ color: activeColor }} />
                </div>
              )}

              {activeVehicle.vehicleType === 'rc_plane' && (() => {
                const s = activeVehicle.specs;
                const calc = calcRcPlaneSpecs({
                  wingspanCm: Number(s.wingspanCm || 140),
                  rootChordCm: Number(s.rootChordCm || 24),
                  tipChordCm: Number(s.tipChordCm || 18),
                  weightGrams: Number(s.weightGrams || 1200),
                  batteryCellsS: Number(s.batteryCellsS || 3),
                  motorKv: Number(s.motorKv || 1100),
                  tailArmCm: Number(s.tailArmCm || 62),
                });
                return (
                  <div className="space-y-4 text-xs">
                    <div className="grid grid-cols-3 gap-2.5">
                      {(
                        [
                          ['wingspanCm', 'Envergadura (cm)'],
                          ['rootChordCm', 'Corda Raiz (cm)'],
                          ['tipChordCm', 'Corda Ponta (cm)'],
                          ['weightGrams', 'Massa (g)'],
                          ['motorKv', 'Motor (KV)'],
                          ['tailArmCm', 'Braço Cauda (cm)'],
                        ] as const
                      ).map(([k, lbl]) => (
                        <div key={k}>
                          <label className="block text-[11px] text-slate-500 mb-1">{lbl}</label>
                          <input
                            type="number"
                            value={Number(s[k] ?? 0)}
                            onChange={(e) => patchVehicleSpec(k, Number(e.target.value))}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                          />
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-3 gap-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono tabular-nums">
                      <div><span className="text-[10px] text-slate-500 block">Área Alar S</span><strong>{calc.wingAreaDm2} dm²</strong></div>
                      <div><span className="text-[10px] text-slate-500 block">Carga Alar W/S</span><strong>{calc.wingLoadingGdm2} g/dm²</strong></div>
                      <div><span className="text-[10px] text-slate-500 block">MAC / CG 25%</span><strong>{calc.macCm} / {calc.cg25Cm} cm</strong></div>
                      <div><span className="text-[10px] text-slate-500 block">Potência / ESC 3S</span><strong>{calc.recommendedWatts}W / {calc.recommendedEscA}A</strong></div>
                      <div><span className="text-[10px] text-slate-500 block">RPM Est.</span><strong>{calc.maxRpm}</strong></div>
                      <div><span className="text-[10px] text-slate-500 block">Regra 60°/30°</span><strong className={calc.tailRuleOk ? 'text-emerald-600' : 'text-red-600'}>{calc.tailArmRatio}× MAC ({calc.tailRuleOk ? 'OK' : 'Ajustar'})</strong></div>
                    </div>
                  </div>
                );
              })()}

              {activeVehicle.vehicleType === 'rocket' && (() => {
                const s = activeVehicle.specs;
                const calc = calcRocketSpecs({
                  diameterIn: Number(s.diameterIn || 4),
                  lengthIn: Number(s.lengthIn || 96),
                  ofRatio: Number(s.ofRatio || 2.1),
                  totalImpulseNs: Number(s.totalImpulseNs || 5000),
                  thrustLbf: Number(s.thrustLbf || 250),
                  cgFromNoseIn: Number(s.cgFromNoseIn || 56),
                  cpFromNoseIn: Number(s.cpFromNoseIn || 64),
                  meopPsi: Number(s.meopPsi || 750),
                });
                return (
                  <div className="space-y-4 text-xs">
                    <div className="grid grid-cols-3 gap-2.5">
                      {(
                        [
                          ['ofRatio', 'Razão O/F (N2O/Álc)'],
                          ['thrustLbf', 'Empuxo (lbf)'],
                          ['totalImpulseNs', 'Impulso (Ns)'],
                          ['cgFromNoseIn', 'CG (pol)'],
                          ['cpFromNoseIn', 'CP (pol)'],
                          ['meopPsi', 'MEOP (psi)'],
                        ] as const
                      ).map(([k, lbl]) => (
                        <div key={k}>
                          <label className="block text-[11px] text-slate-500 mb-1">{lbl}</label>
                          <input
                            type="number"
                            step="0.1"
                            value={Number(s[k] ?? 0)}
                            onChange={(e) => patchVehicleSpec(k, Number(e.target.value))}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                          />
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-3 gap-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono tabular-nums">
                      <div><span className="text-[10px] text-slate-500 block">Empuxo / Queima</span><strong>{calc.thrustN} N / {calc.burnTimeS}s</strong></div>
                      <div><span className="text-[10px] text-slate-500 block">Margem Estática</span><strong className={calc.stabilityOk ? 'text-emerald-600' : 'text-red-600'}>{calc.stabilityCalibers} cal ({calc.stabilityOk ? 'OK 1.5-2.5' : 'Fora'})</strong></div>
                      <div><span className="text-[10px] text-slate-500 block">Hidrostático 1.5×</span><strong>{calc.hydroTestPsi} psi</strong></div>
                      <div><span className="text-[10px] text-slate-500 block">N2O Oxidante</span><strong>{calc.oxidizerKg} kg</strong></div>
                      <div><span className="text-[10px] text-slate-500 block">Álcool Comb.</span><strong>{calc.fuelKg} kg</strong></div>
                      <div><span className="text-[10px] text-slate-500 block">Limpeza</span><strong>Oxygen-Clean</strong></div>
                    </div>
                  </div>
                );
              })()}

              {activeVehicle.vehicleType === 'car' && (() => {
                const s = activeVehicle.specs;
                const cat = String(s.category || 'EV');
                const mass = Number(s.massKg || 215);
                const power = Number(s.powerKw || 80);
                const df = Number(s.downforceN || 680);
                const drag = Number(s.dragN || 240);
                return (
                  <div className="space-y-4 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500">Categoria FSG/FSAE:</span>
                      {['CV', 'EV', 'DV'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => patchVehicleSpec('category', c)}
                          className={`px-3 py-1 rounded-md font-mono font-semibold ${cat === c ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900' : 'border border-slate-300 dark:border-slate-700'}`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {(
                        [
                          ['massKg', 'Massa (kg)'],
                          ['powerKw', 'Potência (kW)'],
                          ['downforceN', 'Downforce (N)'],
                          ['dragN', 'Arrasto (N)'],
                        ] as const
                      ).map(([k, lbl]) => (
                        <div key={k}>
                          <label className="block text-[11px] text-slate-500 mb-1">{lbl}</label>
                          <input type="number" value={Number(s[k] ?? 0)} onChange={(e) => patchVehicleSpec(k, Number(e.target.value))} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-3 gap-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono tabular-nums">
                      <div><span className="text-[10px] text-slate-500 block">Relação Pot/Peso</span><strong>{(power / (mass / 1000)).toFixed(0)} kW/t</strong></div>
                      <div><span className="text-[10px] text-slate-500 block">Eficiência Aero L/D</span><strong>{(df / Math.max(1, drag)).toFixed(2)}</strong></div>
                      <div><span className="text-[10px] text-slate-500 block">Scrutineering</span><strong>Tilt 60° · Brake</strong></div>
                    </div>
                  </div>
                );
              })()}

              {activeVehicle.vehicleType === 'satellite' && (() => {
                const s = activeVehicle.specs;
                const units = Number(s.unitsU || 1) === 3 ? 3 : 1;
                const calc = calcCubeSatBudgets({
                  unitsU: units as 1 | 3,
                  subsystemMassesG: [
                    Number(s.structMassG || 250),
                    Number(s.epsMassG || 220),
                    Number(s.obcMassG || 180),
                    Number(s.payloadMassG || 310),
                    Number(s.commsMassG || 190),
                  ],
                  solarGenW: Number(s.solarGenW || 2.4),
                  avgLoadW: Number(s.avgLoadW || 1.7),
                  txPowerDbm: Number(s.txPowerDbm || 30),
                  antennaGainDb: Number(s.antennaGainDb || 6),
                  pathLossDb: Number(s.pathLossDb || 152),
                  rxSensitivityDbm: Number(s.rxSensitivityDbm || -125),
                });
                return (
                  <div className="space-y-4 text-xs">
                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-1">Formato CDS</label>
                        <select value={units} onChange={(e) => patchVehicleSpec('unitsU', Number(e.target.value))} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono">
                          <option value={1}>1U (≤ 1330g)</option>
                          <option value={3}>3U (≤ 4000g)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-1">Geração Solar (W)</label>
                        <input type="number" step="0.1" value={Number(s.solarGenW || 2.4)} onChange={(e) => patchVehicleSpec('solarGenW', Number(e.target.value))} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-500 mb-1">Consumo Médio (W)</label>
                        <input type="number" step="0.1" value={Number(s.avgLoadW || 1.7)} onChange={(e) => patchVehicleSpec('avgLoadW', Number(e.target.value))} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono tabular-nums">
                      <div><span className="text-[10px] text-slate-500 block">Mass Budget</span><strong className={calc.massOk ? 'text-emerald-600' : 'text-red-600'}>{calc.totalMassG}g ({calc.massMarginPct}%)</strong></div>
                      <div><span className="text-[10px] text-slate-500 block">Power Margin</span><strong className={calc.powerOk ? 'text-emerald-600' : 'text-red-600'}>+{calc.powerMarginW} W</strong></div>
                      <div><span className="text-[10px] text-slate-500 block">Link Margin</span><strong className={calc.linkOk ? 'text-emerald-600' : 'text-red-600'}>+{calc.linkMarginDb} dB</strong></div>
                    </div>
                  </div>
                );
              })()}

              {activeVehicle.vehicleType === 'moto' && (() => {
                const s = activeVehicle.specs;
                const calc = calcMotoGeometry({
                  rakeDeg: Number(s.rakeDeg || 24),
                  tireRadiusMm: Number(s.tireRadiusMm || 310),
                  forkOffsetMm: Number(s.forkOffsetMm || 35),
                  wheelbaseMm: Number(s.wheelbaseMm || 1410),
                  frontSuspensionTravelMm: Number(s.frontSuspensionTravelMm || 120),
                  frontWeightPct: Number(s.frontWeightPct || 50),
                });
                return (
                  <div className="space-y-4 text-xs">
                    <div className="grid grid-cols-3 gap-2.5">
                      {(
                        [
                          ['rakeDeg', 'Rake (°)'],
                          ['forkOffsetMm', 'Offset Mesa (mm)'],
                          ['tireRadiusMm', 'Raio Pneu (mm)'],
                          ['wheelbaseMm', 'Entre-eixos (mm)'],
                          ['frontSuspensionTravelMm', 'Curso Garfo (mm)'],
                          ['frontWeightPct', 'Peso Diant. (%)'],
                        ] as const
                      ).map(([k, lbl]) => (
                        <div key={k}>
                          <label className="block text-[11px] text-slate-500 mb-1">{lbl}</label>
                          <input type="number" step="0.5" value={Number(s[k] ?? 0)} onChange={(e) => patchVehicleSpec(k, Number(e.target.value))} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-3 gap-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono tabular-nums">
                      <div><span className="text-[10px] text-slate-500 block">Trail Calculado</span><strong className={calc.trailOk ? 'text-emerald-600' : 'text-red-600'}>{calc.trailMm} mm</strong></div>
                      <div><span className="text-[10px] text-slate-500 block">Sag Alvo (30%)</span><strong>{calc.targetSagMm} mm</strong></div>
                      <div><span className="text-[10px] text-slate-500 block">Rake / Peso</span><strong className={calc.rakeOk && calc.balanceOk ? 'text-emerald-600' : 'text-amber-600'}>{calc.rakeOk ? 'OK 23-25°' : 'Fora'} · 50/50</strong></div>
                    </div>
                  </div>
                );
              })()}

              {/* Vehicle BOM quick strip */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-500">
                  BOM Técnica ({vehicleBom.length} itens cadastrados)
                </span>
                <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                  R$ {bomTotal.toLocaleString('pt-BR')}
                </span>
              </div>
            </div>
          </div>

          {/* 6 Engineering Phases (with per-vehicle color & editable checklist items) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeVehicle.phases.map((ph, idx) => (
              <div key={ph.phase} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                    {idx + 1}. {ph.phase}
                  </span>
                  <span className="font-mono font-semibold tabular-nums" style={{ color: activeColor }}>
                    {ph.progress}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${ph.progress}%`, backgroundColor: activeColor }}
                  />
                </div>
                <div className="space-y-2 text-xs">
                  {ph.checklist.map((item) => (
                    <div key={item.id} className="flex items-start justify-between gap-2 group">
                      <label className="flex items-start gap-2 cursor-pointer flex-1">
                        <input
                          type="checkbox"
                          checked={item.done}
                          onChange={() => toggleVehicleCheck(ph.phase, item.id)}
                          className="mt-0.5 rounded border-slate-300"
                        />
                        <span className={item.done ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-300'}>
                          {item.label}
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() => removePhaseCheckItem(ph.phase, item.id)}
                        aria-label={`Remover item ${item.label}`}
                        className="opacity-0 group-hover:opacity-100 p-0.5 text-slate-400 hover:text-red-600 transition-opacity"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <input
                    type="text"
                    value={phaseNewCheck[ph.phase] || ''}
                    onChange={(e) => setPhaseNewCheck((prev) => ({ ...prev, [ph.phase]: e.target.value }))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addPhaseCheckItem(ph.phase);
                      }
                    }}
                    placeholder={`+ Item em ${ph.phase}...`}
                    className="flex-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={() => addPhaseCheckItem(ph.phase)}
                    aria-label={`Adicionar item na fase ${ph.phase}`}
                    className="px-2 py-1 rounded text-white text-[11px] font-semibold"
                    style={{ backgroundColor: activeColor }}
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Detailed 3-Month (12-Week) Vehicle Build Schedule + Editable Tasks */}
          <section
            className="rounded-xl border bg-white dark:bg-slate-900 p-5 space-y-4"
            style={{ borderColor: `${activeColor}45` }}
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" style={{ color: activeColor }} />
                  <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
                    Cronograma de Construção (3 Meses · 12 Semanas) & Tarefas — {activeVehicle.name}
                  </h2>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Plano detalhado de 90 dias (6 fases × 2 semanas) sincronizado com Kanban e Gantt. Clique em &quot;Editar&quot; em qualquer tarefa para alterar datas, responsáveis, pasta ou subtarefas.
                </p>
              </div>
              <div className="flex flex-wrap items-end gap-2 text-xs">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Início dos 3 Meses</label>
                  <input
                    type="date"
                    aria-label="Data início do cronograma de 3 meses"
                    value={scheduleStartDate}
                    onChange={(e) => setScheduleStartDate(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleGenerateThreeMonthPlan}
                  style={{ backgroundColor: activeColor }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white font-semibold h-[34px]"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {threeMonthTasks.length > 0 ? 'Reprogramar 3 Meses' : 'Gerar Cronograma 3 Meses'}
                </button>
                <button
                  type="button"
                  onClick={openNewVehicleTask}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold h-[34px] hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Plus className="w-3.5 h-3.5" /> Nova Tarefa
                </button>
              </div>
            </div>

            {vehicleTasks.length === 0 ? (
              <div className="p-6 text-center rounded-xl bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                Nenhuma tarefa cadastrada para {activeVehicle.name}. Clique em &quot;Gerar Cronograma 3 Meses&quot; ou &quot;+ Nova Tarefa&quot;.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {vehicleTasks.map((t) => {
                  const eff = getEffectiveTaskProgress(t, activeWorkspace.subtasks);
                  const linkedSubs = activeWorkspace.subtasks.filter((s) => s.taskId === t.id);
                  const doneSubs = linkedSubs.filter((s) => s.isCompleted).length;
                  return (
                    <div
                      key={t.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 p-3.5 space-y-2 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                            <span
                              className="font-mono font-bold px-1.5 py-0.5 rounded text-white"
                              style={{ backgroundColor: activeColor }}
                            >
                              {t.eapCode}
                            </span>
                            <span className="font-mono text-slate-500">
                              {t.startDate} → {t.endDate}
                            </span>
                            <span className="font-mono text-slate-500 inline-flex items-center gap-0.5">
                              <Clock className="w-3 h-3" /> {t.startTime}–{t.endTime}
                            </span>
                          </div>
                          <div className="font-semibold text-slate-900 dark:text-white mt-1 leading-snug">
                            {t.title}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTask(t);
                            setTaskDrawerOpen(true);
                          }}
                          aria-label={`Editar tarefa ${t.title}`}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-medium hover:border-slate-500 shrink-0"
                        >
                          <Edit3 className="w-3 h-3" /> Editar
                        </button>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span>
                          {t.assigneeName} · {t.status}
                          {linkedSubs.length > 0 && ` · ✓ ${doneSubs}/${linkedSubs.length} subtarefas`}
                        </span>
                        <span className="font-mono font-bold" style={{ color: activeColor }}>
                          {eff}%
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${eff}%`, backgroundColor: activeColor }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Synchronized Engineering Subtasks per Vehicle */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ListChecks className="w-4 h-4 text-red-600" />
                <div>
                  <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
                    Subtarefas de Engenharia — {activeVehicle.name}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Sincronizadas com Kanban, Gantt e Tabela · Data início, Data fim, Hora início e Hora fim editáveis
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded-md bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300">
                {vehicleSubtasks.filter((s) => s.isCompleted).length}/{vehicleSubtasks.length} concluídas
              </span>
            </div>

            {/* Quick-Add Vehicle Subtask Form */}
            <form
              onSubmit={handleAddVehicleSubtask}
              className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs"
            >
              <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
                <input
                  type="text"
                  value={newSubTitle}
                  onChange={(e) => setNewSubTitle(e.target.value)}
                  placeholder={`Nova subtarefa para ${activeVehicle.name}...`}
                  className="md:col-span-6 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                {vehicleTasks.length > 0 && (
                  <select
                    aria-label="Tarefa principal vinculada"
                    value={newSubTaskId || vehicleTasks[0]?.id || ''}
                    onChange={(e) => setNewSubTaskId(e.target.value)}
                    className="md:col-span-4 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    {vehicleTasks.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.eapCode} · {t.title}
                      </option>
                    ))}
                  </select>
                )}
                <select
                  aria-label="Responsável da nova subtarefa"
                  value={newSubAssignee}
                  onChange={(e) => setNewSubAssignee(e.target.value)}
                  className={`${vehicleTasks.length > 0 ? 'md:col-span-2' : 'md:col-span-6'} px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900`}
                >
                  {teamNames.map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-end text-[11px]">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Data início</label>
                  <input
                    type="date"
                    value={newSubStartDate}
                    onChange={(e) => setNewSubStartDate(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Data fim</label>
                  <input
                    type="date"
                    value={newSubEndDate}
                    onChange={(e) => setNewSubEndDate(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Hora início</label>
                  <input
                    type="time"
                    value={newSubStartTime}
                    onChange={(e) => setNewSubStartTime(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">Hora fim</label>
                  <input
                    type="time"
                    value={newSubEndTime}
                    onChange={(e) => setNewSubEndTime(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
                <button
                  type="submit"
                  className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold h-[32px]"
                >
                  <Plus className="w-3.5 h-3.5" /> Subtarefa
                </button>
              </div>
            </form>

            {/* Subtasks Filter Toolbar */}
            {vehicleSubtasks.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    aria-label="Filtrar subtarefas de engenharia"
                    value={subSearch}
                    onChange={(e) => setSubSearch(e.target.value)}
                    placeholder="Filtrar subtarefas por título, EAP ou responsável..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                </div>
                <select
                  aria-label="Filtrar status das subtarefas de engenharia"
                  value={subStatusFilter}
                  onChange={(e) => setSubStatusFilter(e.target.value as SubtaskStatusFilter)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                >
                  <option value="all">Todas ({vehicleSubtasks.length})</option>
                  <option value="pending">Pendentes ({vehicleSubtasks.filter((s) => !s.isCompleted).length})</option>
                  <option value="completed">Concluídas ({vehicleSubtasks.filter((s) => s.isCompleted).length})</option>
                </select>
                {vehicleTasks.length > 0 && (
                  <select
                    aria-label="Filtrar tarefa principal de engenharia"
                    value={subTaskFilter}
                    onChange={(e) => setSubTaskFilter(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs max-w-[200px]"
                  >
                    <option value="Todas">Todas tarefas</option>
                    {vehicleTasks.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.eapCode} · {t.title}
                      </option>
                    ))}
                  </select>
                )}
                <select
                  aria-label="Filtrar responsável das subtarefas de engenharia"
                  value={subAssigneeFilter}
                  onChange={(e) => setSubAssigneeFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                >
                  <option value="Todos">Todos responsáveis</option>
                  {teamNames.map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
                {hasSubFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setSubSearch('');
                      setSubStatusFilter('all');
                      setSubTaskFilter('Todas');
                      setSubAssigneeFilter('Todos');
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 hover:underline"
                  >
                    Limpar
                  </button>
                )}
                <span className="ml-auto font-mono text-[11px] text-slate-500">
                  {filteredVehicleSubtasks.length}/{vehicleSubtasks.length}
                </span>
              </div>
            )}

            {/* Subtasks List */}
            <div className="space-y-2.5">
              {vehicleSubtasks.length === 0 ? (
                <div className="text-xs text-slate-400 py-4 text-center">
                  Nenhuma subtarefa cadastrada ainda para {activeVehicle.name}. Adicione acima!
                </div>
              ) : filteredVehicleSubtasks.length === 0 ? (
                <div className="text-xs text-slate-400 py-4 text-center">
                  Nenhuma subtarefa corresponde aos filtros aplicados.
                </div>
              ) : (
                filteredVehicleSubtasks.map((sub) => {
                  const parentTask = vehicleTasks.find((t) => t.id === sub.taskId);
                  const isEditing = editingSubId === sub.id;

                  return (
                    <div
                      key={sub.id}
                      className={`rounded-lg border p-3 space-y-2 text-xs transition-colors ${
                        isEditing
                          ? 'border-red-400 dark:border-red-600 bg-red-50/40 dark:bg-red-950/20'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40'
                      }`}
                    >
                      {!isEditing ? (
                        <div className="flex flex-wrap items-start justify-between gap-2.5">
                          <div className="flex items-start gap-2.5 flex-1 min-w-[220px]">
                            <input
                              type="checkbox"
                              checked={sub.isCompleted}
                              onChange={() => patchSubtask(sub.id, { isCompleted: !sub.isCompleted })}
                              aria-label={`Concluir subtarefa ${sub.title}`}
                              className="mt-0.5 rounded border-slate-300 shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                {parentTask && (
                                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-red-500/10 text-red-700 dark:text-red-400 shrink-0">
                                    {parentTask.eapCode}
                                  </span>
                                )}
                                <span
                                  className={
                                    sub.isCompleted
                                      ? 'line-through text-slate-400'
                                      : 'font-medium text-slate-900 dark:text-white'
                                  }
                                >
                                  {sub.title}
                                </span>
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                                <span className="font-mono">
                                  {sub.startDate || '—'} → {sub.endDate || sub.dueDate || '—'}
                                </span>
                                <span className="font-mono">
                                  {sub.startTime || '—'}–{sub.endTime || sub.dueTime || '—'}
                                </span>
                                <span>{sub.assigneeName}</span>
                                {parentTask && <span className="text-slate-400 truncate max-w-[220px]">· {parentTask.title}</span>}
                                {sub.folderUrl && <FolderLinkButton url={sub.folderUrl} compact />}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditVehicleSubtask(sub)}
                              aria-label={`Editar subtarefa ${sub.title}`}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-red-400 hover:text-red-600"
                            >
                              <Edit3 className="w-3 h-3" /> Editar
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateWorkspace(
                                  (ws) => ({ ...ws, subtasks: ws.subtasks.filter((x) => x.id !== sub.id) }),
                                  `Subtarefa "${sub.title}" removida.`,
                                )
                              }
                              aria-label={`Excluir subtarefa ${sub.title}`}
                              className="p-1 text-slate-400 hover:text-red-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2.5 text-[11px]">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-red-700 dark:text-red-300">
                              Editando subtarefa de engenharia
                            </span>
                            {editSubError && <span className="text-red-600 font-medium">{editSubError}</span>}
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
                            <div className="md:col-span-6">
                              <label className="block text-[10px] text-slate-500 mb-0.5">Título da subtarefa *</label>
                              <input
                                type="text"
                                aria-label="Editar título da subtarefa de engenharia"
                                value={editSubDraft.title}
                                onChange={(e) => setEditSubDraft({ ...editSubDraft, title: e.target.value })}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                              />
                            </div>
                            {vehicleTasks.length > 0 && (
                              <div className="md:col-span-4">
                                <label className="block text-[10px] text-slate-500 mb-0.5">Tarefa principal</label>
                                <select
                                  aria-label="Editar tarefa principal de engenharia"
                                  value={editSubDraft.taskId}
                                  onChange={(e) => setEditSubDraft({ ...editSubDraft, taskId: e.target.value })}
                                  className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                                >
                                  {vehicleTasks.map((t) => (
                                    <option key={t.id} value={t.id}>
                                      {t.eapCode} · {t.title}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}
                            <div className={vehicleTasks.length > 0 ? 'md:col-span-2' : 'md:col-span-6'}>
                              <label className="block text-[10px] text-slate-500 mb-0.5">Responsável</label>
                              <select
                                aria-label="Editar responsável da subtarefa de engenharia"
                                value={editSubDraft.assigneeName}
                                onChange={(e) => setEditSubDraft({ ...editSubDraft, assigneeName: e.target.value })}
                                className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                              >
                                {teamNames.map((n) => (
                                  <option key={n} value={n}>{n}</option>
                                ))}
                              </select>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                            <div>
                              <label className="block text-[10px] text-slate-500 mb-0.5">Data início</label>
                              <input
                                type="date"
                                aria-label="Editar data início engenharia"
                                value={editSubDraft.startDate}
                                onChange={(e) => setEditSubDraft({ ...editSubDraft, startDate: e.target.value })}
                                className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] text-slate-500 mb-0.5">Data fim</label>
                              <input
                                type="date"
                                aria-label="Editar data fim engenharia"
                                value={editSubDraft.endDate}
                                onChange={(e) => setEditSubDraft({ ...editSubDraft, endDate: e.target.value })}
                                className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] text-slate-500 mb-0.5">Hora início</label>
                              <input
                                type="time"
                                aria-label="Editar hora início engenharia"
                                value={editSubDraft.startTime}
                                onChange={(e) => setEditSubDraft({ ...editSubDraft, startTime: e.target.value })}
                                className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] text-slate-500 mb-0.5">Hora fim</label>
                              <input
                                type="time"
                                aria-label="Editar hora fim engenharia"
                                value={editSubDraft.endTime}
                                onChange={(e) => setEditSubDraft({ ...editSubDraft, endTime: e.target.value })}
                                className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                              />
                            </div>
                            <div className="col-span-2 sm:col-span-1">
                              <label className="block text-[10px] text-slate-500 mb-0.5">Pasta</label>
                              <input
                                type="url"
                                aria-label="Editar pasta engenharia"
                                value={editSubDraft.folderUrl}
                                onChange={(e) => setEditSubDraft({ ...editSubDraft, folderUrl: e.target.value })}
                                placeholder="https://..."
                                className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                              />
                            </div>
                          </div>
                          <div className="flex items-center justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSubId(null);
                                setEditSubError('');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-medium"
                            >
                              <X className="w-3 h-3" /> Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={saveEditVehicleSubtask}
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-red-600 hover:bg-red-700 text-white font-semibold"
                            >
                              <Check className="w-3 h-3" /> Salvar
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </>
      )}

      {/* Task Detail Drawer for editing any Engineering task */}
      <TaskDetailDrawer
        open={taskDrawerOpen}
        task={editingTask}
        onClose={() => {
          setTaskDrawerOpen(false);
          setEditingTask(null);
        }}
      />

      {/* New Product / Vehicle Modal */}
      {newProductOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-label="Adicionar Novo Produto ou Veículo de Engenharia"
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
                  Novo Produto / Veículo de Engenharia
                </h2>
                <p className="text-xs text-slate-500">
                  Adicione um novo veículo, drone, robô ou produto técnico com cor própria e cronograma de 3 meses.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNewProductOpen(false)}
                aria-label="Fechar modal de novo produto"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateProductVehicle} className="space-y-3 text-xs">
              {newProdError && (
                <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 font-medium">
                  {newProdError}
                </div>
              )}
              <div>
                <label className="block font-medium mb-1">Nome do Produto / Veículo *</label>
                <input
                  type="text"
                  value={newProdName}
                  onChange={(e) => setNewProdName(e.target.value)}
                  placeholder="Ex.: Drone Autônomo VTOL, Robô Rover 6x6..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Especificação / Subtítulo</label>
                <input
                  type="text"
                  value={newProdSubtitle}
                  onChange={(e) => setNewProdSubtitle(e.target.value)}
                  placeholder="Ex.: Carbono · Telemetria LoRa · Autonomia 45 min"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Base Técnica / Viewer 3D</label>
                  <select
                    value={newProdType}
                    onChange={(e) => setNewProdType(e.target.value as VehicleType)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {(Object.keys(PRESET_TYPE_LABELS) as VehicleType[]).map((vt) => (
                      <option key={vt} value={vt}>
                        {PRESET_TYPE_LABELS[vt]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Cor Exclusiva</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label="Cor do novo produto"
                      value={newProdColor}
                      onChange={(e) => setNewProdColor(e.target.value)}
                      className="w-9 h-9 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {VEHICLE_COLOR_SWATCHES.map((sw) => (
                        <button
                          key={sw}
                          type="button"
                          onClick={() => setNewProdColor(sw)}
                          aria-label={`Cor ${sw}`}
                          className={`w-5 h-5 rounded-full border-2 ${
                            newProdColor === sw ? 'border-slate-900 dark:border-white scale-110' : 'border-transparent'
                          }`}
                          style={{ backgroundColor: sw }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5">
                <label className="flex items-center gap-2 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={newProdGenSchedule}
                    onChange={(e) => setNewProdGenSchedule(e.target.checked)}
                  />
                  <span>Gerar cronograma detalhado de construção em 3 meses (12 semanas)</span>
                </label>
                {newProdGenSchedule && (
                  <div className="pl-6">
                    <label className="block text-[11px] text-slate-500 mb-1">Data início da construção</label>
                    <input
                      type="date"
                      value={newProdStartDate}
                      onChange={(e) => setNewProdStartDate(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    />
                  </div>
                )}

                <label className="flex items-center gap-2 cursor-pointer font-medium pt-1">
                  <input
                    type="checkbox"
                    checked={newProdSyncCatalog}
                    onChange={(e) => setNewProdSyncCatalog(e.target.checked)}
                  />
                  <span>Também adicionar ao catálogo Produtos & Serviços</span>
                </label>
                {newProdSyncCatalog && (
                  <div className="pl-6">
                    <label className="block text-[11px] text-slate-500 mb-1">Preço de Venda Estimado (R$)</label>
                    <input
                      type="number"
                      min={0}
                      value={newProdSalePrice}
                      onChange={(e) => setNewProdSalePrice(e.target.value)}
                      className="w-40 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewProductOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{ backgroundColor: newProdColor }}
                  className="px-4 py-2 rounded-lg text-white font-semibold"
                >
                  Criar Produto / Veículo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
