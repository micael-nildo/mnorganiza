import type { ProductServiceItem, TeamMember } from '../types/platform';

export type ProductionDomain = 'engineering' | 'food' | 'studio3d' | 'general';

export type WorkerActionState =
  | 'idle'
  | 'walk_to_station'
  | 'working'
  | 'carry_to_next';

export interface ProductionStationConfig {
  index: number;
  id: string;
  code: string;
  name: string;
  shortLabel: string;
  roleHint: string;
  colorHex: string;
  position: { x: number; z: number };
  workSpot: { x: number; z: number };
  facingY: number;
  baseDurationSec: number;
}

export interface ProductionStationRuntime extends ProductionStationConfig {
  level: number; // 1..5
  inputQueue: number;
  inProgress: boolean;
  progress: number; // 0..1
  processedCount: number;
}

export interface GameWorkerAgent {
  id: string;
  memberId?: string;
  name: string;
  roleTitle: string;
  assignedStationIndex: number; // 0..4
  shirtColor: string;
  accentColor: string;
  skinColor: string;
  hatStyle: 'hardhat' | 'headset' | 'chef' | 'cap';
  state: WorkerActionState;
  x: number;
  z: number;
  targetX: number;
  targetZ: number;
  facingY: number;
  walkCycle: number;
  workTimer: number;
  workDuration: number;
  carryingStage: number | null; // stage index of carried product unit (0..4)
  boostRemainingSec: number;
  tasksCompleted: number;
}

export interface ProductionGameState {
  productId: string;
  productName: string;
  productSku: string;
  businessUnit: string;
  domain: ProductionDomain;
  unitSalePrice: number;
  unitDirectCost: number;
  stations: ProductionStationRuntime[];
  workers: GameWorkerAgent[];
  completedUnits: number;
  dispatchedBoxes: number;
  totalRevenue: number;
  totalProfit: number;
  cashBalance: number;
  factoryXp: number;
  factoryLevel: number;
  elapsedSec: number;
  autoFeedEnabled: boolean;
  lastEventText: string;
}

const WORKER_SHIRT_PALETTE = [
  '#2563eb', // Cobalt blue
  '#059669', // Emerald
  '#d97706', // Amber
  '#7c3aed', // Violet
  '#e11d48', // Rose
  '#0891b2', // Cyan
  '#ea580c', // Orange
];

const WORKER_SKIN_PALETTE = ['#f1c27d', '#e0ac69', '#c68642', '#ffdbac', '#8d5524'];

// Spatial layout inside the 3D workshop (X: -11..+11, Z: -6..+6)
// Arranged in a crisp U/S production flow so all 5 stations are clearly visible in isometric view.
const STATION_LAYOUT: Array<{
  pos: { x: number; z: number };
  workSpot: { x: number; z: number };
  facingY: number;
}> = [
  { pos: { x: -8.6, z: -2.4 }, workSpot: { x: -8.6, z: -0.4 }, facingY: Math.PI },
  { pos: { x: -4.3, z: -2.4 }, workSpot: { x: -4.3, z: -0.4 }, facingY: Math.PI },
  { pos: { x: 0.0, z: -2.4 }, workSpot: { x: 0.0, z: -0.4 }, facingY: Math.PI },
  { pos: { x: 4.3, z: -2.4 }, workSpot: { x: 4.3, z: -0.4 }, facingY: Math.PI },
  { pos: { x: 8.6, z: -2.4 }, workSpot: { x: 8.6, z: -0.4 }, facingY: Math.PI },
];

export function detectProductDomain(product?: Pick<ProductServiceItem, 'businessUnit' | 'name' | 'kind'> | null): ProductionDomain {
  if (!product) return 'engineering';
  const haystack = `${product.businessUnit} ${product.name}`.toLowerCase();
  if (/restaurante|bowl|gourmet|alimento|cozinha|prato|café|lanche|bolo/.test(haystack)) {
    return 'food';
  }
  if (/estúdio 3d|archviz|animação|render|vídeo|jogo|software|design|curso/.test(haystack)) {
    return 'studio3d';
  }
  if (/engenharia|laser|aeronave|carro|moto|foguete|satélite|protótipo|kit|peça|hardware|cnc/.test(haystack)) {
    return 'engineering';
  }
  return product.kind === 'product' ? 'engineering' : 'general';
}

export function buildProductionStations(domain: ProductionDomain): ProductionStationConfig[] {
  const templates: Record<
    ProductionDomain,
    Array<{ code: string; name: string; shortLabel: string; roleHint: string; colorHex: string; dur: number }>
  > = {
    engineering: [
      { code: '01', name: 'Almoxarifado & Chapas', shortLabel: 'Insumos', roleHint: 'Separação de Materiais', colorHex: '#0284c7', dur: 2.6 },
      { code: '02', name: 'Corte Laser CNC', shortLabel: 'Usinagem', roleHint: 'Operador CNC', colorHex: '#ea580c', dur: 3.4 },
      { code: '03', name: 'Bancada de Montagem', shortLabel: 'Montagem', roleHint: 'Montador Técnico', colorHex: '#4f46e5', dur: 3.6 },
      { code: '04', name: 'Inspeção & Calibração', shortLabel: 'Qualidade', roleHint: 'Inspetor QA', colorHex: '#059669', dur: 2.8 },
      { code: '05', name: 'Embalagem & Expedição', shortLabel: 'Expedição', roleHint: 'Logística', colorHex: '#7c3aed', dur: 2.4 },
    ],
    food: [
      { code: '01', name: 'Estoque & Insumos', shortLabel: 'Insumos', roleHint: 'Auxiliar de Estoque', colorHex: '#0284c7', dur: 2.2 },
      { code: '02', name: 'Grelha & Cocção', shortLabel: 'Cozinha', roleHint: 'Chef de Grelha', colorHex: '#ea580c', dur: 3.2 },
      { code: '03', name: 'Montagem do Prato', shortLabel: 'Montagem', roleHint: 'Montador Gourmet', colorHex: '#16a34a', dur: 2.8 },
      { code: '04', name: 'Controle de Qualidade', shortLabel: 'Qualidade', roleHint: 'Chef Conferente', colorHex: '#0d9488', dur: 2.2 },
      { code: '05', name: 'Embalagem & Balcão', shortLabel: 'Entrega', roleHint: 'Expedição', colorHex: '#7c3aed', dur: 2.0 },
    ],
    studio3d: [
      { code: '01', name: 'Briefing & Referências', shortLabel: 'Briefing', roleHint: 'Produtor', colorHex: '#0284c7', dur: 2.4 },
      { code: '02', name: 'Modelagem & Assets 3D', shortLabel: 'Modelagem', roleHint: 'Artista 3D', colorHex: '#4f46e5', dur: 3.6 },
      { code: '03', name: 'Iluminação & Render 4K', shortLabel: 'Render', roleHint: 'LookDev / Iluminação', colorHex: '#d97706', dur: 3.5 },
      { code: '04', name: 'Revisão Técnica QA', shortLabel: 'Revisão', roleHint: 'Diretor Técnico', colorHex: '#059669', dur: 2.6 },
      { code: '05', name: 'Masterização & Entrega', shortLabel: 'Entrega', roleHint: 'Finalização', colorHex: '#7c3aed', dur: 2.2 },
    ],
    general: [
      { code: '01', name: 'Recepção & Insumos', shortLabel: 'Entrada', roleHint: 'Coordenação', colorHex: '#0284c7', dur: 2.5 },
      { code: '02', name: 'Preparação Operacional', shortLabel: 'Preparo', roleHint: 'Especialista', colorHex: '#ea580c', dur: 3.1 },
      { code: '03', name: 'Execução Principal', shortLabel: 'Execução', roleHint: 'Operador Líder', colorHex: '#4f46e5', dur: 3.4 },
      { code: '04', name: 'Vistoria de Qualidade', shortLabel: 'Vistoria', roleHint: 'Auditor QA', colorHex: '#059669', dur: 2.6 },
      { code: '05', name: 'Fechamento & Entrega', shortLabel: 'Entrega', roleHint: 'Expedição', colorHex: '#7c3aed', dur: 2.3 },
    ],
  };

  return templates[domain].map((tpl, index) => ({
    index,
    id: `station-${index + 1}`,
    code: tpl.code,
    name: tpl.name,
    shortLabel: tpl.shortLabel,
    roleHint: tpl.roleHint,
    colorHex: tpl.colorHex,
    position: { ...STATION_LAYOUT[index].pos },
    workSpot: { ...STATION_LAYOUT[index].workSpot },
    facingY: STATION_LAYOUT[index].facingY,
    baseDurationSec: tpl.dur,
  }));
}

function getHatForDomain(domain: ProductionDomain): GameWorkerAgent['hatStyle'] {
  if (domain === 'engineering') return 'hardhat';
  if (domain === 'food') return 'chef';
  if (domain === 'studio3d') return 'headset';
  return 'cap';
}

export function getStationCycleDuration(station: ProductionStationRuntime): number {
  const speedMultiplier = 1 + (station.level - 1) * 0.28;
  return Math.max(0.75, station.baseDurationSec / speedMultiplier);
}

export function getStationUpgradeCost(station: ProductionStationRuntime): number {
  return Math.round(180 * Math.pow(1.65, station.level - 1));
}

export function getHireWorkerCost(currentWorkerCount: number): number {
  return Math.round(250 * Math.pow(1.45, Math.max(0, currentWorkerCount - 5)));
}

export function createProductionGameState(
  product: ProductServiceItem | null | undefined,
  teamMembers: TeamMember[],
): ProductionGameState {
  const safeProduct: ProductServiceItem = product || {
    id: 'prod-default',
    sku: 'PRD-001',
    kind: 'product',
    businessUnit: 'Engenharia',
    name: 'Kit Cortado a Laser — Aeronave RC',
    description: 'Linha de produção padrão do espaço.',
    techSpec: '',
    pricingUnit: 'unidade',
    directCost: 390,
    taxPercent: 10,
    salePrice: 890,
    targetMarginPct: 45,
    stockQty: 10,
    minStock: 2,
    slaText: '2 dias',
    folderUrl: '',
    mediaUrls: [],
    showInPortfolio: false,
    status: 'Ativo',
  };

  const domain = detectProductDomain(safeProduct);
  const stationConfigs = buildProductionStations(domain);
  const stations: ProductionStationRuntime[] = stationConfigs.map((cfg, idx) => ({
    ...cfg,
    level: 1,
    inputQueue: idx === 0 ? 4 : idx === 1 ? 1 : 0,
    inProgress: false,
    progress: 0,
    processedCount: 0,
  }));

  const activeMembers = teamMembers.filter((m) => m.status !== 'Inativo');
  const hatStyle = getHatForDomain(domain);

  // Spawn 5 workers (1 per station) using real workspace team members first, then filling remaining slots
  const workers: GameWorkerAgent[] = stations.map((st, idx) => {
    const member = activeMembers[idx % Math.max(1, activeMembers.length)];
    const labelName =
      idx < activeMembers.length && member
        ? member.name
        : `Operador ${idx + 1}`;
    const roleTitle =
      idx < activeMembers.length && member
        ? member.roleTitle
        : st.roleHint;

    return {
      id: `worker-${idx + 1}`,
      memberId: idx < activeMembers.length ? member?.id : undefined,
      name: labelName,
      roleTitle,
      assignedStationIndex: idx,
      shirtColor: WORKER_SHIRT_PALETTE[idx % WORKER_SHIRT_PALETTE.length],
      accentColor: st.colorHex,
      skinColor: WORKER_SKIN_PALETTE[idx % WORKER_SKIN_PALETTE.length],
      hatStyle,
      state: 'idle',
      x: st.workSpot.x,
      z: st.workSpot.z + 0.55,
      targetX: st.workSpot.x,
      targetZ: st.workSpot.z,
      facingY: st.facingY,
      walkCycle: idx * 1.1,
      workTimer: 0,
      workDuration: st.baseDurationSec,
      carryingStage: null,
      boostRemainingSec: 0,
      tasksCompleted: 0,
    };
  });

  const profitPerUnit = Math.max(25, Math.round((safeProduct.salePrice || 150) - (safeProduct.directCost || 50)));

  return {
    productId: safeProduct.id,
    productName: safeProduct.name,
    productSku: safeProduct.sku || 'PRD',
    businessUnit: safeProduct.businessUnit || 'Operações',
    domain,
    unitSalePrice: Math.max(30, Math.round(safeProduct.salePrice || 150)),
    unitDirectCost: Math.max(5, Math.round(safeProduct.directCost || 50)),
    stations,
    workers,
    completedUnits: 0,
    dispatchedBoxes: 0,
    totalRevenue: 0,
    totalProfit: 0,
    cashBalance: Math.max(400, profitPerUnit * 2),
    factoryXp: 0,
    factoryLevel: 1,
    elapsedSec: 0,
    autoFeedEnabled: true,
    lastEventText: `Linha ativa produzindo ${safeProduct.name}.`,
  };
}

export function enqueueProductionBatch(state: ProductionGameState, count = 3): ProductionGameState {
  const nextStations = state.stations.map((s, i) =>
    i === 0 ? { ...s, inputQueue: s.inputQueue + Math.max(1, count) } : s,
  );
  return {
    ...state,
    stations: nextStations,
    lastEventText: `+${count} lote(s) de matéria-prima adicionados em ${nextStations[0].shortLabel}.`,
  };
}

export function boostWorkerSpeed(state: ProductionGameState, workerId: string, durationSec = 8): ProductionGameState {
  const target = state.workers.find((w) => w.id === workerId);
  if (!target) return state;
  return {
    ...state,
    workers: state.workers.map((w) =>
      w.id === workerId ? { ...w, boostRemainingSec: Math.max(w.boostRemainingSec, durationSec) } : w,
    ),
    lastEventText: `${target.name} em ritmo turbo (+60% velocidade por ${durationSec}s)!`,
  };
}

export function upgradeProductionStation(
  state: ProductionGameState,
  stationIndex: number,
): { state: ProductionGameState; upgraded: boolean; reason?: string } {
  const st = state.stations[stationIndex];
  if (!st) return { state, upgraded: false, reason: 'Estação inválida.' };
  if (st.level >= 5) return { state, upgraded: false, reason: 'Estação já está no nível máximo (Nv. 5).' };

  const cost = getStationUpgradeCost(st);
  if (state.cashBalance < cost) {
    return {
      state,
      upgraded: false,
      reason: `Saldo insuficiente (precisa de R$ ${cost}).`,
    };
  }

  const nextStations = state.stations.map((s, idx) =>
    idx === stationIndex ? { ...s, level: s.level + 1 } : s,
  );
  return {
    upgraded: true,
    state: {
      ...state,
      stations: nextStations,
      cashBalance: state.cashBalance - cost,
      factoryXp: state.factoryXp + 40,
      factoryLevel: 1 + Math.floor((state.factoryXp + 40) / 150),
      lastEventText: `${st.name} evoluída para Nv. ${st.level + 1}!`,
    },
  };
}

export function hireExtraWorker(
  state: ProductionGameState,
  stationIndex: number,
  teamMembers: TeamMember[],
): { state: ProductionGameState; hired: boolean; reason?: string } {
  if (state.workers.length >= 10) {
    return { state, hired: false, reason: 'Limite de 10 funcionários simultâneos no galpão.' };
  }
  const st = state.stations[stationIndex] || state.stations[0];
  const cost = getHireWorkerCost(state.workers.length);
  if (state.cashBalance < cost) {
    return { state, hired: false, reason: `Saldo insuficiente (precisa de R$ ${cost}).` };
  }

  const usedIds = new Set(state.workers.map((w) => w.memberId).filter(Boolean));
  const nextMember = teamMembers.find((m) => m.status !== 'Inativo' && !usedIds.has(m.id));
  const newIdx = state.workers.length;
  const offsetX = ((newIdx % 2 === 0 ? -1 : 1) * 0.85);

  const newWorker: GameWorkerAgent = {
    id: `worker-${Date.now()}-${newIdx}`,
    memberId: nextMember?.id,
    name: nextMember?.name || `Operador ${newIdx + 1}`,
    roleTitle: nextMember?.roleTitle || st.roleHint,
    assignedStationIndex: st.index,
    shirtColor: WORKER_SHIRT_PALETTE[newIdx % WORKER_SHIRT_PALETTE.length],
    accentColor: st.colorHex,
    skinColor: WORKER_SKIN_PALETTE[newIdx % WORKER_SKIN_PALETTE.length],
    hatStyle: getHatForDomain(state.domain),
    state: 'idle',
    x: st.workSpot.x + offsetX,
    z: st.workSpot.z + 1.2,
    targetX: st.workSpot.x + offsetX,
    targetZ: st.workSpot.z,
    facingY: st.facingY,
    walkCycle: 0,
    workTimer: 0,
    workDuration: getStationCycleDuration(st),
    carryingStage: null,
    boostRemainingSec: 0,
    tasksCompleted: 0,
  };

  return {
    hired: true,
    state: {
      ...state,
      workers: [...state.workers, newWorker],
      cashBalance: state.cashBalance - cost,
      factoryXp: state.factoryXp + 60,
      factoryLevel: 1 + Math.floor((state.factoryXp + 60) / 150),
      lastEventText: `${newWorker.name} contratado para ${st.shortLabel}!`,
    },
  };
}

/**
 * Pure frame-rate independent simulation tick (mutates a cloned copy or updates in place cleanly).
 * Returns { state, unitCompletedThisStep }.
 */
export function stepProductionGame(
  prev: ProductionGameState,
  dtSec: number,
  speedMultiplier = 1,
): { state: ProductionGameState; unitCompletedThisStep: boolean } {
  const dt = Math.min(0.15, Math.max(0, dtSec)) * Math.max(0.25, speedMultiplier);
  if (dt <= 0) return { state: prev, unitCompletedThisStep: false };

  const stations = prev.stations.map((s) => ({ ...s }));
  const workers = prev.workers.map((w) => ({ ...w }));

  let completedUnits = prev.completedUnits;
  let dispatchedBoxes = prev.dispatchedBoxes;
  let totalRevenue = prev.totalRevenue;
  let totalProfit = prev.totalProfit;
  let cashBalance = prev.cashBalance;
  let factoryXp = prev.factoryXp;
  let lastEventText = prev.lastEventText;
  let unitCompletedThisStep = false;

  // Keep raw material input fed so the production floor stays lively when autoFeedEnabled
  if (prev.autoFeedEnabled && stations[0] && stations[0].inputQueue < 2) {
    stations[0].inputQueue += 2;
  }

  const baseWalkSpeed = 3.2; // meters/sec

  for (let i = 0; i < workers.length; i += 1) {
    const w = workers[i];
    if (w.boostRemainingSec > 0) {
      w.boostRemainingSec = Math.max(0, w.boostRemainingSec - dt);
    }
    const boostMult = w.boostRemainingSec > 0 ? 1.6 : 1.0;
    const walkSpeed = baseWalkSpeed * boostMult;
    const assignedStation = stations[w.assignedStationIndex] || stations[0];

    // Lateral offset when multiple workers share a station so they never overlap
    const peersAtStation = workers.filter((other) => other.assignedStationIndex === w.assignedStationIndex);
    const peerIdx = peersAtStation.findIndex((other) => other.id === w.id);
    const lateralOffset = peersAtStation.length > 1 ? (peerIdx - (peersAtStation.length - 1) / 2) * 0.95 : 0;

    const homeX = assignedStation.workSpot.x + lateralOffset;
    const homeZ = assignedStation.workSpot.z + (peerIdx % 2 === 0 ? 0 : 0.35);

    if (w.state === 'idle') {
      // Check if assigned station has queued input ready to process
      if (assignedStation.inputQueue > 0) {
        assignedStation.inputQueue -= 1;
        w.targetX = homeX;
        w.targetZ = homeZ;
        w.workDuration = getStationCycleDuration(assignedStation);
        w.workTimer = 0;
        w.state = 'walk_to_station';
      } else {
        // Gently face station while waiting
        w.facingY = assignedStation.facingY;
      }
    } else if (w.state === 'walk_to_station') {
      const dx = w.targetX - w.x;
      const dz = w.targetZ - w.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= walkSpeed * dt + 0.05) {
        w.x = w.targetX;
        w.z = w.targetZ;
        w.facingY = assignedStation.facingY;
        w.state = 'working';
        assignedStation.inProgress = true;
      } else {
        w.x += (dx / dist) * walkSpeed * dt;
        w.z += (dz / dist) * walkSpeed * dt;
        w.facingY = Math.atan2(dx, dz);
        w.walkCycle += dt * 9.5 * boostMult;
      }
    } else if (w.state === 'working') {
      w.facingY = assignedStation.facingY;
      w.workTimer += dt * boostMult;
      const progress = Math.min(1, w.workTimer / Math.max(0.4, w.workDuration));
      assignedStation.inProgress = true;
      assignedStation.progress = Math.max(assignedStation.progress, progress);

      if (w.workTimer >= w.workDuration) {
        assignedStation.processedCount += 1;
        assignedStation.progress = 0;
        assignedStation.inProgress = false;
        w.tasksCompleted += 1;
        w.carryingStage = assignedStation.index;

        const nextStation = stations[assignedStation.index + 1];
        if (nextStation) {
          // Carry the processed unit along the aisle to the next station
          w.targetX = nextStation.workSpot.x - 0.55;
          w.targetZ = nextStation.workSpot.z + 1.35;
        } else {
          // Final station: walk finished packaged unit to the shipping pallet bay!
          w.targetX = assignedStation.position.x + 1.65;
          w.targetZ = 2.65;
        }
        w.state = 'carry_to_next';
      }
    } else if (w.state === 'carry_to_next') {
      const dx = w.targetX - w.x;
      const dz = w.targetZ - w.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= walkSpeed * dt + 0.06) {
        w.x = w.targetX;
        w.z = w.targetZ;
        const nextStation = stations[assignedStation.index + 1];
        if (nextStation) {
          nextStation.inputQueue += 1;
        } else {
          // Unit completed the full 5-stage production flow!
          completedUnits += 1;
          dispatchedBoxes = Math.min(24, dispatchedBoxes + 1);
          const unitProfit = Math.max(20, prev.unitSalePrice - prev.unitDirectCost);
          totalRevenue += prev.unitSalePrice;
          totalProfit += unitProfit;
          cashBalance += unitProfit;
          factoryXp += 25;
          unitCompletedThisStep = true;
          lastEventText = `${w.name} finalizou #${completedUnits} de ${prev.productName} (+R$ ${unitProfit} lucro).`;
        }
        w.carryingStage = null;
        w.targetX = homeX;
        w.targetZ = homeZ + 0.45;
        w.state = 'idle';
      } else {
        w.x += (dx / dist) * walkSpeed * dt;
        w.z += (dz / dist) * walkSpeed * dt;
        w.facingY = Math.atan2(dx, dz);
        w.walkCycle += dt * 8.5 * boostMult;
      }
    }
  }

  // Smoothly return idle workers to their home standby spot if standing away at dispatch
  for (let i = 0; i < workers.length; i += 1) {
    const w = workers[i];
    if (w.state !== 'idle') continue;
    const st = stations[w.assignedStationIndex] || stations[0];
    const peersAtStation = workers.filter((other) => other.assignedStationIndex === w.assignedStationIndex);
    const peerIdx = peersAtStation.findIndex((other) => other.id === w.id);
    const lateralOffset = peersAtStation.length > 1 ? (peerIdx - (peersAtStation.length - 1) / 2) * 0.95 : 0;
    const standX = st.workSpot.x + lateralOffset;
    const standZ = st.workSpot.z + 0.45;
    const dx = standX - w.x;
    const dz = standZ - w.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.08) {
      const step = Math.min(dist, baseWalkSpeed * dt);
      w.x += (dx / dist) * step;
      w.z += (dz / dist) * step;
      w.facingY = Math.atan2(dx, dz);
      w.walkCycle += dt * 8.0;
    } else {
      w.facingY = st.facingY;
    }
  }

  const factoryLevel = 1 + Math.floor(factoryXp / 150);

  return {
    unitCompletedThisStep,
    state: {
      ...prev,
      stations,
      workers,
      completedUnits,
      dispatchedBoxes,
      totalRevenue,
      totalProfit,
      cashBalance,
      factoryXp,
      factoryLevel,
      elapsedSec: prev.elapsedSec + dt,
      lastEventText,
    },
  };
}
