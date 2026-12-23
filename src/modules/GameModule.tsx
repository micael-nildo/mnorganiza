import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpCircle,
  Boxes,
  Camera,
  ChevronDown,
  ChevronUp,
  Coins,
  Factory,
  Gamepad2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { ProductionGame3D, type GameCameraPreset } from '../components/ProductionGame3D';
import {
  boostWorkerSpeed,
  createProductionGameState,
  enqueueProductionBatch,
  getHireWorkerCost,
  getStationUpgradeCost,
  hireExtraWorker,
  upgradeProductionStation,
  type ProductionGameState,
} from '../utils/gameSimulation';

const formatBrl = (value: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(value);

export const GameModule: React.FC = () => {
  const { activeWorkspace } = usePlatform();

  const availableProducts = useMemo(() => {
    const items = activeWorkspace.productsServices || [];
    // Prioritize physical products first so factory production immediately showcases a real product
    return [...items].sort((a, b) => {
      if (a.kind === 'product' && b.kind !== 'product') return -1;
      if (a.kind !== 'product' && b.kind === 'product') return 1;
      return a.name.localeCompare(b.name);
    });
  }, [activeWorkspace.productsServices]);

  const [selectedProductId, setSelectedProductId] = useState<string>(
    () => availableProducts[0]?.id || 'prod-default',
  );

  // Keep selectedProductId valid if workspace changes
  const activeProduct = useMemo(
    () => availableProducts.find((p) => p.id === selectedProductId) || availableProducts[0] || null,
    [availableProducts, selectedProductId],
  );

  const initialState = useMemo(
    () => createProductionGameState(activeProduct, activeWorkspace.teamMembers || []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const gameStateRef = useRef<ProductionGameState>(initialState);
  const [hud, setHud] = useState<ProductionGameState>(initialState);
  const [sceneRebuildKey, setSceneRebuildKey] = useState<string>(
    `${activeProduct?.id || 'default'}-0`,
  );

  const [isPlaying, setIsPlaying] = useState(true);
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 2 | 3>(1);
  const [cameraPreset, setCameraPreset] = useState<GameCameraPreset>('isometric');
  const [selectedWorkerId, setSelectedWorkerId] = useState<string | null>(null);
  const [selectedStationIndex, setSelectedStationIndex] = useState<number | null>(0);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const showNotice = useCallback((msg: string) => {
    setActionNotice(msg);
  }, []);

  useEffect(() => {
    if (!actionNotice) return;
    const t = window.setTimeout(() => setActionNotice(null), 3200);
    return () => window.clearTimeout(t);
  }, [actionNotice]);

  // Keyboard shortcut H to toggle Cinema / Zen mode (collapse bottom dock)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((v) => !v);
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const resetForProduct = useCallback(
    (productId: string) => {
      setSelectedProductId(productId);
      const nextProd =
        availableProducts.find((p) => p.id === productId) || availableProducts[0] || null;
      const fresh = createProductionGameState(nextProd, activeWorkspace.teamMembers || []);
      gameStateRef.current = fresh;
      setHud(fresh);
      setSelectedWorkerId(null);
      setSelectedStationIndex(0);
      setSceneRebuildKey(`${nextProd?.id || 'default'}-${Date.now()}`);
      showNotice(`Linha 3D reconfigurada para: ${fresh.productName}`);
    },
    [availableProducts, activeWorkspace.teamMembers, showNotice],
  );

  // Sync if workspace switches completely and active product ID no longer matches
  useEffect(() => {
    if (activeProduct && activeProduct.id !== gameStateRef.current.productId) {
      const fresh = createProductionGameState(activeProduct, activeWorkspace.teamMembers || []);
      gameStateRef.current = fresh;
      setHud(fresh);
      setSceneRebuildKey(`${activeProduct.id}-${Date.now()}`);
    }
  }, [activeProduct, activeWorkspace.teamMembers]);

  const handleAddBatch = () => {
    const next = enqueueProductionBatch(gameStateRef.current, 3);
    gameStateRef.current = next;
    setHud(next);
    showNotice('+3 unidades de insumo adicionadas à linha!');
  };

  const handleSelectWorker = useCallback(
    (workerId: string) => {
      setSelectedWorkerId(workerId);
      setSelectedStationIndex(null);
      const boosted = boostWorkerSpeed(gameStateRef.current, workerId, 8);
      gameStateRef.current = boosted;
      setHud(boosted);
      const w = boosted.workers.find((item) => item.id === workerId);
      if (w) {
        showNotice(`${w.name} recebeu Turbo (+60% velocidade por 8s)!`);
      }
    },
    [showNotice],
  );

  const handleSelectStation = useCallback((stationIdx: number) => {
    setSelectedStationIndex(stationIdx);
    setSelectedWorkerId(null);
  }, []);

  const targetStationIdx = selectedStationIndex ?? 0;
  const targetStation = hud.stations[targetStationIdx] || hud.stations[0];
  const upgradeCost = targetStation ? getStationUpgradeCost(targetStation) : 180;
  const hireCost = getHireWorkerCost(hud.workers.length);

  const handleUpgradeStation = () => {
    const res = upgradeProductionStation(gameStateRef.current, targetStationIdx);
    gameStateRef.current = res.state;
    setHud(res.state);
    if (res.upgraded) {
      showNotice(res.state.lastEventText);
    } else if (res.reason) {
      showNotice(res.reason);
    }
  };

  const handleHireWorker = () => {
    const res = hireExtraWorker(
      gameStateRef.current,
      targetStationIdx,
      activeWorkspace.teamMembers || [],
    );
    gameStateRef.current = res.state;
    setHud(res.state);
    if (res.hired) {
      showNotice(res.state.lastEventText);
    } else if (res.reason) {
      showNotice(res.reason);
    }
  };

  const selectedWorker = useMemo(
    () => hud.workers.find((w) => w.id === selectedWorkerId) || null,
    [hud.workers, selectedWorkerId],
  );

  return (
    <div
      data-testid="game-module-page"
      className="relative w-full h-[calc(100vh-112px)] min-h-[600px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#dce6f2] shadow-sm"
    >
      {/* Isolated 3D WebGL Viewport (100% Unobstructed Center) */}
      <ProductionGame3D
        gameStateRef={gameStateRef}
        isPlaying={isPlaying}
        speedMultiplier={speedMultiplier}
        cameraPreset={cameraPreset}
        selectedWorkerId={selectedWorkerId}
        selectedStationIndex={selectedStationIndex}
        soundEnabled={soundEnabled}
        sceneRebuildKey={sceneRebuildKey}
        onHudSync={setHud}
        onSelectWorker={handleSelectWorker}
        onSelectStation={handleSelectStation}
      />

      {/* Minimal Top-Left Spec & Production HUD Badge (Solid dark surface — NO backdrop-blur over WebGL) */}
      <div
        data-testid="game-hud-top-badge"
        className="pointer-events-auto absolute top-4 left-4 z-10 max-w-[min(460px,calc(100%-32px))] rounded-xl bg-slate-900/92 text-slate-100 border border-slate-700/80 px-4 py-3 shadow-lg"
      >
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-indigo-600 text-white shrink-0">
            <Gamepad2 className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-display text-sm font-bold tracking-tight text-white truncate">
                Jogo · Fábrica 3D
              </h1>
              <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-indigo-500/25 text-indigo-200 border border-indigo-400/30">
                NV.{hud.factoryLevel}
              </span>
            </div>
            <p className="text-[11px] text-slate-300 truncate">
              {hud.productName} · {hud.businessUnit}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2 mt-2.5 pt-2.5 border-t border-slate-700/80 text-xs">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Boxes className="w-3 h-3 text-emerald-400" /> Prontos
            </div>
            <div data-testid="game-kpi-completed" className="font-mono font-bold text-white text-sm">
              {hud.completedUnits}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Coins className="w-3 h-3 text-amber-400" /> Caixa
            </div>
            <div data-testid="game-kpi-cash" className="font-mono font-bold text-amber-300 text-sm">
              {formatBrl(hud.cashBalance)}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Factory className="w-3 h-3 text-sky-400" /> Receita
            </div>
            <div className="font-mono font-bold text-sky-300 text-sm">
              {formatBrl(hud.totalRevenue)}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Users className="w-3 h-3 text-violet-400" /> Equipe 3D
            </div>
            <div data-testid="game-kpi-workers" className="font-mono font-bold text-violet-200 text-sm">
              {hud.workers.length}
            </div>
          </div>
        </div>

        {actionNotice && (
          <div className="mt-2 pt-2 border-t border-slate-700/70 text-[11px] font-medium text-emerald-300">
            {actionNotice}
          </div>
        )}
      </div>

      {/* Unified Collapsible Bottom Control Dock (Zero Mid-Screen Occlusion) */}
      <div
        className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 z-10 w-[min(960px,95%)] flex flex-col items-center"
      >
        <button
          type="button"
          data-testid="game-toggle-dock"
          onClick={() => setDockCollapsed((v) => !v)}
          className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-t-lg bg-slate-900/92 text-slate-200 border border-b-0 border-slate-700/80 text-[11px] font-semibold hover:bg-slate-800 cursor-pointer"
          title="Atalho: tecla H"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" /> Mostrar Controles (H)
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" /> Ocultar Controles (H)
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div
            data-testid="game-bottom-dock"
            className="pointer-events-auto w-full rounded-xl bg-slate-900/94 text-slate-100 border border-slate-700/90 p-3 shadow-2xl space-y-2.5"
          >
            {/* Row 1: Product selector + Playback + Gameplay actions + Camera presets */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Selecionar produto do espaço para produção 3D"
                  data-testid="game-product-select"
                  value={activeProduct?.id || selectedProductId}
                  onChange={(e) => resetForProduct(e.target.value)}
                  className="max-w-[240px] px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-semibold text-white cursor-pointer"
                >
                  {availableProducts.length === 0 ? (
                    <option value="prod-default">Kit Aeronave RC (Padrão)</option>
                  ) : (
                    availableProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.kind === 'product' ? 'Produto: ' : 'Serviço: '}
                        {p.name}
                      </option>
                    ))
                  )}
                </select>

                <button
                  type="button"
                  data-testid="game-play-pause"
                  onClick={() => setIsPlaying((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {isPlaying ? 'Pausar' : 'Continuar'}
                </button>

                <div className="inline-flex items-center rounded-lg bg-slate-800 border border-slate-700 p-0.5 text-[11px] font-mono">
                  {([1, 2, 3] as const).map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      data-testid={`game-speed-${sp}x`}
                      onClick={() => setSpeedMultiplier(sp)}
                      className={`px-2 py-1 rounded-md font-bold cursor-pointer ${
                        speedMultiplier === sp
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {sp}x
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  data-testid="game-add-batch"
                  onClick={handleAddBatch}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> +3 Lote
                </button>

                <button
                  type="button"
                  data-testid="game-upgrade-station"
                  onClick={handleUpgradeStation}
                  disabled={!targetStation || targetStation.level >= 5 || hud.cashBalance < upgradeCost}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-semibold cursor-pointer"
                  title={
                    targetStation
                      ? `Melhorar ${targetStation.name} para Nv. ${targetStation.level + 1}`
                      : 'Melhorar estação'
                  }
                >
                  <ArrowUpCircle className="w-3.5 h-3.5" />
                  {targetStation && targetStation.level >= 5
                    ? 'Estação Máx.'
                    : `Melhorar ${targetStation?.code || '01'} (${formatBrl(upgradeCost)})`}
                </button>

                <button
                  type="button"
                  data-testid="game-hire-worker"
                  onClick={handleHireWorker}
                  disabled={hud.workers.length >= 10 || hud.cashBalance < hireCost}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-semibold cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" /> + Boneco ({formatBrl(hireCost)})
                </button>

                <button
                  type="button"
                  onClick={() => resetForProduct(activeProduct?.id || selectedProductId)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 cursor-pointer"
                  title="Reiniciar linha de produção"
                  aria-label="Reiniciar linha de produção"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setSoundEnabled((v) => !v)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 cursor-pointer"
                  title={soundEnabled ? 'Silenciar efeitos sonoros' : 'Ativar efeitos sonoros'}
                  aria-label={soundEnabled ? 'Silenciar áudio' : 'Ativar áudio'}
                >
                  {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Row 2: 5-Stage Interactive Production Flow + Camera Presets */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
              <div className="flex flex-wrap items-center gap-1.5">
                {hud.stations.map((st) => {
                  const selected = selectedStationIndex === st.index;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      data-testid={`game-station-pill-${st.index}`}
                      onClick={() => handleSelectStation(st.index)}
                      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-slate-800 border-sky-400 text-white'
                          : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: st.colorHex }}
                      />
                      <span>
                        {st.code} {st.shortLabel}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">
                        Nv.{st.level} · F:{st.inputQueue}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1">
                <Camera className="w-3.5 h-3.5 text-slate-400 mr-0.5" />
                {(
                  [
                    ['isometric', 'Isométrica'],
                    ['line', 'Linha'],
                    ['top', 'Topo'],
                    ['follow', 'Seguir'],
                  ] as Array<[GameCameraPreset, string]>
                ).map(([preset, lbl]) => (
                  <button
                    key={preset}
                    type="button"
                    data-testid={`game-cam-${preset}`}
                    onClick={() => setCameraPreset(preset)}
                    className={`px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
                      cameraPreset === preset
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            {/* Row 3: Context Hint (Selected Worker or Live Event) */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
              <div className="truncate">
                {selectedWorker ? (
                  <span className="text-sky-300 font-medium">
                    <Zap className="w-3 h-3 inline mr-1 text-amber-400" />
                    Operário selecionado: <strong className="text-white">{selectedWorker.name}</strong> ({selectedWorker.roleTitle}) · Tarefas concluídas: {selectedWorker.tasksCompleted}
                    {selectedWorker.boostRemainingSec > 0
                      ? ` · Turbo ativo (${Math.ceil(selectedWorker.boostRemainingSec)}s)`
                      : ' · Clique no boneco 3D para ativar Turbo!'}
                  </span>
                ) : (
                  <span>
                    Clique em qualquer <strong className="text-slate-200">boneco 3D</strong> para dar Turbo (+60%) ou em uma <strong className="text-slate-200">estação</strong> para evoluir · {hud.lastEventText}
                  </span>
                )}
              </div>
              <span className="font-mono text-[10px] text-slate-500">
                Arraste para girar · Scroll para zoom
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
