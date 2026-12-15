import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, Cpu, ListChecks, Package, Pencil, Plus, Trash2, Wrench, X } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import {
  calcCubeSatBudgets,
  calcMotoGeometry,
  calcRcPlaneSpecs,
  calcRocketSpecs,
} from '../utils/engineeringCalc';
import { Viewer3D } from '../components/Viewer3D';
import { EmptyModuleState } from '../components/EmptyModuleState';
import type { SubtaskItem, TaskItem, VehicleType } from '../types/platform';

const VEHICLE_TASK_KEYWORDS: Record<VehicleType, string[]> = {
  rc_plane: ['aeronave', 'rc'],
  car: ['carro', 'formula', 'f1'],
  rocket: ['foguete', 'mojave'],
  satellite: ['satélite', 'satelite', 'cubesat'],
  moto: ['moto'],
};

export const EngineeringModule: React.FC = () => {
  const { activeWorkspace, updateWorkspace, importModuleTemplate, setActiveModule } = usePlatform();
  const [selectedVehicleType, setSelectedVehicleType] = useState<VehicleType>('rc_plane');
  const [editingMeta, setEditingMeta] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftSubtitle, setDraftSubtitle] = useState('');

  // Vehicle subtasks quick-add state
  const [newSubTitle, setNewSubTitle] = useState('');
  const [newSubTaskId, setNewSubTaskId] = useState('');
  const [newSubStartDate, setNewSubStartDate] = useState('2027-01-15');
  const [newSubEndDate, setNewSubEndDate] = useState('2027-02-15');
  const [newSubStartTime, setNewSubStartTime] = useState('14:00');
  const [newSubEndTime, setNewSubEndTime] = useState('17:00');
  const [newSubAssignee, setNewSubAssignee] = useState('Micael Nildo');

  const activeVehicle = useMemo(
    () =>
      activeWorkspace.vehicles.find((v) => v.vehicleType === selectedVehicleType) ||
      activeWorkspace.vehicles[0],
    [activeWorkspace.vehicles, selectedVehicleType],
  );

  const teamNames = useMemo(() => {
    const names = ['Micael Nildo', ...activeWorkspace.teamMembers.map((m) => m.name)];
    return Array.from(new Set(names));
  }, [activeWorkspace.teamMembers]);

  const vehicleTasks = useMemo(() => {
    if (!activeVehicle) return [] as TaskItem[];
    const keywords = VEHICLE_TASK_KEYWORDS[activeVehicle.vehicleType] || [];
    const customLower = activeVehicle.name.toLowerCase();
    return activeWorkspace.tasks.filter((t) => {
      if (t.pillar !== 'Engenharia') return false;
      const hay = `${t.subtopic} ${t.title}`.toLowerCase();
      return hay.includes(customLower) || keywords.some((kw) => hay.includes(kw));
    });
  }, [activeWorkspace.tasks, activeVehicle]);

  const vehicleSubtasks = useMemo(() => {
    const ids = new Set(vehicleTasks.map((t) => t.id));
    return activeWorkspace.subtasks
      .filter((s) => ids.has(s.taskId))
      .sort((a, b) => (a.startDate || a.dueDate || '').localeCompare(b.startDate || b.dueDate || '') || a.orderIndex - b.orderIndex);
  }, [activeWorkspace.subtasks, vehicleTasks]);

  useEffect(() => {
    setEditingMeta(false);
    setNewSubTaskId(vehicleTasks[0]?.id || '');
    if (vehicleTasks[0]) {
      setNewSubStartDate(vehicleTasks[0].startDate);
      setNewSubEndDate(vehicleTasks[0].endDate);
      setNewSubStartTime(vehicleTasks[0].startTime);
      setNewSubEndTime(vehicleTasks[0].endTime);
    }
  }, [selectedVehicleType, vehicleTasks]);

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
    setEditingMeta(true);
  };

  const saveVehicleMeta = () => {
    if (!activeVehicle) return;
    const nextName = draftName.trim();
    if (!nextName) return;
    const oldName = activeVehicle.name;
    const nextSubtitle = draftSubtitle.trim();
    updateWorkspace(
      (ws) => ({
        ...ws,
        vehicles: ws.vehicles.map((v) =>
          v.id === activeVehicle.id ? { ...v, name: nextName, subtitle: nextSubtitle || v.subtitle } : v,
        ),
        tasks: ws.tasks.map((t) => (t.subtopic === oldName ? { ...t, subtopic: nextName } : t)),
        transactions: ws.transactions.map((tx) => (tx.costCenter === oldName ? { ...tx, costCenter: nextName } : tx)),
      }),
      `Veículo renomeado para "${nextName}".`,
    );
    setEditingMeta(false);
  };

  const vehicleBom = useMemo(
    () =>
      activeVehicle
        ? activeWorkspace.bomItems.filter((b) => b.vehicleType === activeVehicle.vehicleType)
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

  if (activeWorkspace.vehicles.length === 0) {
    return (
      <EmptyModuleState
        title="Pilar Engenharia sem veículos cadastrados"
        description="Importe os 5 veículos técnicos oficiais (Aeronave RC, Carro, Foguete, Satélite CubeSat e Moto) com calculadoras, modelos 3D e BOM técnica."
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

        <button
          type="button"
          onClick={() => setActiveModule('orcamento')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap self-start md:self-auto"
        >
          <Package className="w-3.5 h-3.5 text-red-600" />
          Abrir BOM Completa
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Vehicle Selector */}
      <div className="flex flex-wrap gap-2">
        {activeWorkspace.vehicles.map((v) => {
          const avgProgress = v.phases.length
            ? Math.round(v.phases.reduce((s, p) => s + p.progress, 0) / v.phases.length)
            : 0;
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => setSelectedVehicleType(v.vehicleType)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap flex items-center gap-2 ${
                activeVehicle?.id === v.id
                  ? 'bg-red-600 text-white border-red-600 shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-red-400'
              }`}
            >
              <span>{v.name.split('—')[0].split('(')[0].trim()}</span>
              <span
                className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${
                  activeVehicle?.id === v.id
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
              />
            </div>

            {/* Technical Calculator Panel per Vehicle */}
            <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              {editingMeta ? (
                <div className="space-y-2.5 p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-medium text-slate-500 mb-1">Nome do Veículo</label>
                      <input
                        type="text"
                        autoFocus
                        value={draftName}
                        onChange={(e) => setDraftName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveVehicleMeta();
                          if (e.key === 'Escape') setEditingMeta(false);
                        }}
                        placeholder="Ex.: Carro, Foguete..."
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
                  <div className="flex items-center justify-end gap-1.5">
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
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-600 hover:bg-red-700 text-white text-[11px] font-semibold"
                    >
                      <Check className="w-3 h-3" /> Salvar Nome
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
                        {activeVehicle.name}
                      </h2>
                      <button
                        type="button"
                        onClick={startEditMeta}
                        title="Editar nome do veículo"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:border-red-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                      >
                        <Pencil className="w-3 h-3" /> Editar nome
                      </button>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{activeVehicle.subtitle}</p>
                  </div>
                  <Wrench className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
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

          {/* 6 Engineering Phases */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeVehicle.phases.map((ph, idx) => (
              <div key={ph.phase} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                    {idx + 1}. {ph.phase}
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-red-600 dark:text-red-400">
                    {ph.progress}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full bg-red-600 rounded-full transition-all" style={{ width: `${ph.progress}%` }} />
                </div>
                <div className="space-y-2 text-xs">
                  {ph.checklist.map((item) => (
                    <label key={item.id} className="flex items-start gap-2 cursor-pointer">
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
                  ))}
                </div>
              </div>
            ))}
          </div>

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

            {/* Subtasks List */}
            <div className="space-y-2.5">
              {vehicleSubtasks.length === 0 ? (
                <div className="text-xs text-slate-400 py-4 text-center">
                  Nenhuma subtarefa cadastrada ainda para {activeVehicle.name}. Adicione acima!
                </div>
              ) : (
                vehicleSubtasks.map((sub) => {
                  const parentTask = vehicleTasks.find((t) => t.id === sub.taskId);
                  return (
                    <div
                      key={sub.id}
                      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 p-3 space-y-2 text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={sub.isCompleted}
                          onChange={() => patchSubtask(sub.id, { isCompleted: !sub.isCompleted })}
                          className="rounded border-slate-300 shrink-0"
                        />
                        {parentTask && (
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-red-500/10 text-red-700 dark:text-red-400 shrink-0">
                            {parentTask.eapCode}
                          </span>
                        )}
                        <input
                          type="text"
                          value={sub.title}
                          onChange={(e) => patchSubtask(sub.id, { title: e.target.value })}
                          className={`flex-1 bg-transparent outline-none ${
                            sub.isCompleted ? 'line-through text-slate-400' : 'font-medium text-slate-900 dark:text-white'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateWorkspace(
                              (ws) => ({ ...ws, subtasks: ws.subtasks.filter((x) => x.id !== sub.id) }),
                              `Subtarefa "${sub.title}" removida.`,
                            )
                          }
                          aria-label={`Excluir subtarefa ${sub.title}`}
                          className="text-slate-400 hover:text-red-600 shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pl-6 text-[11px]">
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-0.5">Data início</label>
                          <input
                            type="date"
                            value={sub.startDate || ''}
                            onChange={(e) => patchSubtask(sub.id, { startDate: e.target.value })}
                            className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-0.5">Data fim</label>
                          <input
                            type="date"
                            value={sub.endDate || sub.dueDate || ''}
                            onChange={(e) => patchSubtask(sub.id, { endDate: e.target.value, dueDate: e.target.value })}
                            className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-0.5">Hora início</label>
                          <input
                            type="time"
                            value={sub.startTime || ''}
                            onChange={(e) => patchSubtask(sub.id, { startTime: e.target.value })}
                            className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-0.5">Hora fim</label>
                          <input
                            type="time"
                            value={sub.endTime || sub.dueTime || ''}
                            onChange={(e) => patchSubtask(sub.id, { endTime: e.target.value, dueTime: e.target.value })}
                            className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                          />
                        </div>
                        <div className="col-span-2 sm:col-span-1">
                          <label className="block text-[10px] text-slate-500 mb-0.5">Responsável</label>
                          <select
                            value={sub.assigneeName}
                            onChange={(e) => patchSubtask(sub.id, { assigneeName: e.target.value })}
                            className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                          >
                            {teamNames.map((n) => (
                              <option key={n} value={n}>{n}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
