import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlarmClock,
  CheckSquare,
  Clock,
  Copy,
  Edit3,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { playAlarmTone } from '../components/AppShell';
import { applyBulkAlarmEdit, getNextAlarmCountdown, type BulkAlarmPatch } from '../utils/mnLogic';
import { getPillarHex, type AlarmItem, type AlarmSoundId } from '../types/platform';

const WEEK_DAYS = [
  { idx: 0, short: 'Dom' },
  { idx: 1, short: 'Seg' },
  { idx: 2, short: 'Ter' },
  { idx: 3, short: 'Qua' },
  { idx: 4, short: 'Qui' },
  { idx: 5, short: 'Sex' },
  { idx: 6, short: 'Sáb' },
];

const SOUNDS: Array<{ id: AlarmSoundId; label: string }> = [
  { id: 'chime', label: 'Chime Claro' },
  { id: 'radar', label: 'Radar Técnico' },
  { id: 'pulse', label: 'Pulso Suave' },
  { id: 'zen', label: 'Zen Foco' },
  { id: 'custom', label: 'Áudio Personalizado' },
];

const TIMEZONES = [
  { id: 'America/Sao_Paulo', label: 'Brasília (GMT-3)' },
  { id: 'UTC', label: 'UTC (GMT+0)' },
  { id: 'America/New_York', label: 'Nova York (EST)' },
  { id: 'Europe/London', label: 'Londres (GMT)' },
];

export const AlarmsModule: React.FC = () => {
  const { activeWorkspace, updateWorkspace } = usePlatform();
  const [now, setNow] = useState(() => new Date());
  const [timezone, setTimezone] = useState('America/Sao_Paulo');
  const [showAnalog, setShowAnalog] = useState(true);
  const [clockTab, setClockTab] = useState<'relogio' | 'pomodoro' | 'cronometro'>('relogio');

  // Pomodoro state
  const [pomoPreset, setPomoPreset] = useState<'90/15' | '50/10'>('50/10');
  const [pomoSecondsLeft, setPomoSecondsLeft] = useState(50 * 60);
  const [pomoRunning, setPomoRunning] = useState(false);

  // Stopwatch state
  const [swMs, setSwMs] = useState(0);
  const [swRunning, setSwRunning] = useState(false);

  // Multi-select state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const lastClickedIdxRef = useRef<number | null>(null);
  const [pillarFilter, setPillarFilter] = useState<string>('all');

  // Single alarm modal state
  const [editingAlarm, setEditingAlarm] = useState<AlarmItem | null>(null);

  // Bulk Edit modal state
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkPatch, setBulkPatch] = useState<BulkAlarmPatch>({
    applyTimeMode: 'none',
    setTimeHhmm: '06:00',
    shiftMinutes: 30,
    applyDaysMode: 'none',
    days: [1, 2, 3, 4, 5],
    applySound: false,
    soundId: 'chime',
    applyVolume: false,
    volume: 80,
    applySnooze: false,
    snoozeMin: 5,
    applyPillar: false,
    pillarId: activeWorkspace.pillars[0]?.id || '',
  });

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!pomoRunning) return;
    const id = window.setInterval(() => {
      setPomoSecondsLeft((s) => {
        if (s <= 1) {
          playAlarmTone('zen', 85);
          setPomoRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [pomoRunning]);

  useEffect(() => {
    if (!swRunning) return;
    const id = window.setInterval(() => setSwMs((ms) => ms + 100), 100);
    return () => window.clearInterval(id);
  }, [swRunning]);

  useEffect(() => {
    if (!bulkOpen && !editingAlarm) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setBulkOpen(false);
        setEditingAlarm(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [bulkOpen, editingAlarm]);

  const activePillars = useMemo(
    () => activeWorkspace.pillars.filter((p) => !p.isArchived).sort((a, b) => a.orderIndex - b.orderIndex),
    [activeWorkspace.pillars],
  );

  const visibleAlarms = useMemo(() => {
    return [...activeWorkspace.alarms]
      .filter((a) => pillarFilter === 'all' || a.pillarId === pillarFilter)
      .sort((a, b) => a.timeHhmm.localeCompare(b.timeHhmm));
  }, [activeWorkspace.alarms, pillarFilter]);

  const nextAlarm = useMemo(() => getNextAlarmCountdown(activeWorkspace.alarms, now), [activeWorkspace.alarms, now]);

  const toggleSelect = (id: string, idx: number, shiftKey: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (shiftKey && lastClickedIdxRef.current !== null) {
        const start = Math.min(lastClickedIdxRef.current, idx);
        const end = Math.max(lastClickedIdxRef.current, idx);
        for (let i = start; i <= end; i++) {
          if (visibleAlarms[i]) next.add(visibleAlarms[i].id);
        }
      } else {
        if (next.has(id)) next.delete(id);
        else next.add(id);
      }
      lastClickedIdxRef.current = idx;
      return next;
    });
  };

  const selectQuick = (kind: 'all' | 'active' | 'inactive' | 'none') => {
    if (kind === 'none') {
      setSelectedIds(new Set());
      return;
    }
    const ids = visibleAlarms
      .filter((a) => (kind === 'all' ? true : kind === 'active' ? a.isEnabled : !a.isEnabled))
      .map((a) => a.id);
    setSelectedIds(new Set(ids));
  };

  const openNewAlarm = () => {
    setEditingAlarm({
      id: '',
      label: 'Novo Bloco MN',
      timeHhmm: '07:00',
      repeatDays: [1, 2, 3, 4, 5],
      isEnabled: true,
      soundId: 'chime',
      volume: 80,
      snoozeMin: 5,
      pillarId: activePillars[0]?.id || '',
      tags: [],
    });
  };

  const saveSingleAlarm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAlarm || !editingAlarm.label.trim()) return;
    if (editingAlarm.id) {
      updateWorkspace(
        (ws) => ({ ...ws, alarms: ws.alarms.map((a) => (a.id === editingAlarm.id ? editingAlarm : a)) }),
        `Alarme "${editingAlarm.label}" atualizado.`,
      );
    } else {
      const created: AlarmItem = { ...editingAlarm, id: `al-${Date.now()}`, isTemplateSeed: false };
      updateWorkspace(
        (ws) => ({ ...ws, alarms: [...ws.alarms, created] }),
        `Alarme "${created.label}" criado.`,
      );
    }
    setEditingAlarm(null);
  };

  const handleBulkToggle = (enable: boolean) => {
    updateWorkspace(
      (ws) => ({
        ...ws,
        alarms: applyBulkAlarmEdit(ws.alarms, selectedIds, { applyEnabled: true, isEnabled: enable }),
      }),
      `${selectedIds.size} alarmes ${enable ? 'ligados' : 'desligados'}.`,
    );
  };

  const handleBulkDuplicate = () => {
    updateWorkspace(
      (ws) => {
        const clones = ws.alarms
          .filter((a) => selectedIds.has(a.id))
          .map((a, idx) => ({ ...a, id: `al-${Date.now()}-${idx}`, label: `${a.label} (Cópia)` }));
        return { ...ws, alarms: [...ws.alarms, ...clones] };
      },
      `${selectedIds.size} alarmes duplicados.`,
    );
  };

  const handleBulkDelete = () => {
    const count = selectedIds.size;
    updateWorkspace(
      (ws) => ({ ...ws, alarms: ws.alarms.filter((a) => !selectedIds.has(a.id)) }),
      `${count} alarmes excluídos.`,
    );
    setSelectedIds(new Set());
  };

  const handleApplyBulkModal = (e: React.FormEvent) => {
    e.preventDefault();
    const count = selectedIds.size;
    updateWorkspace(
      (ws) => ({ ...ws, alarms: applyBulkAlarmEdit(ws.alarms, selectedIds, bulkPatch) }),
      `${count} alarmes editados em massa.`,
    );
    setBulkOpen(false);
  };

  const handleAudioUpload = (file: File | null) => {
    if (!file || !editingAlarm) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setEditingAlarm({ ...editingAlarm, soundId: 'custom', customAudioDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const secDeg = now.getSeconds() * 6;
  const minDeg = now.getMinutes() * 6 + now.getSeconds() * 0.1;
  const hrDeg = ((now.getHours() % 12) + now.getMinutes() / 60) * 30;

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <AlarmClock className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Relógio, Pomodoro & Alarmes em Massa
            </h1>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Relógio digital/analógico, blocos 90/15 e 50/10, e seleção múltipla com edição em massa de horários e dias
          </p>
        </div>

        <button
          type="button"
          onClick={openNewAlarm}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 self-start md:self-auto"
        >
          <Plus className="w-4 h-4" /> Novo Alarme
        </button>
      </div>

      {/* Top Grid: Clock / Pomodoro / Stopwatch */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs">
            {(
              [
                ['relogio', 'Relógio ao Vivo'],
                ['pomodoro', 'Pomodoro (90/15 · 50/10)'],
                ['cronometro', 'Cronômetro'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setClockTab(k)}
                className={`px-3 py-1.5 rounded-md font-medium ${clockTab === k ? 'bg-white dark:bg-slate-950 shadow-xs text-slate-900 dark:text-white' : 'text-slate-500'}`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {clockTab === 'relogio' && (
            <div className="flex items-center gap-2 text-xs">
              <select
                aria-label="Fuso horário"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {TIMEZONES.map((tz) => <option key={tz.id} value={tz.id}>{tz.label}</option>)}
              </select>
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-600 dark:text-slate-300">
                <input type="checkbox" checked={showAnalog} onChange={(e) => setShowAnalog(e.target.checked)} className="rounded" />
                Analógico
              </label>
            </div>
          )}
        </div>

        {clockTab === 'relogio' && (
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 py-2">
            <div className="space-y-1 text-center md:text-left">
              <div className="font-mono text-5xl sm:text-6xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white">
                {now.toLocaleTimeString('pt-BR', { timeZone: timezone, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </div>
              <div className="text-sm text-slate-500 capitalize">
                {now.toLocaleDateString('pt-BR', { timeZone: timezone, weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}
              </div>
              {nextAlarm && (
                <div className="inline-flex items-center gap-2 mt-2 px-3 py-1 rounded-lg bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 text-xs font-mono font-semibold">
                  <Clock className="w-3.5 h-3.5" />
                  Próximo alarme: {nextAlarm.alarm.timeHhmm} · {nextAlarm.alarm.label} (em {nextAlarm.formatted})
                </div>
              )}
            </div>

            {showAnalog && (
              <svg viewBox="0 0 120 120" className="w-28 h-28 shrink-0">
                <circle cx="60" cy="60" r="56" className="fill-slate-50 dark:fill-slate-950 stroke-slate-300 dark:stroke-slate-700" strokeWidth="3" />
                {Array.from({ length: 12 }, (_, i) => (
                  <line
                    key={i}
                    x1="60"
                    y1="10"
                    x2="60"
                    y2="16"
                    className="stroke-slate-400"
                    strokeWidth={i % 3 === 0 ? '2.5' : '1.2'}
                    transform={`rotate(${i * 30} 60 60)`}
                  />
                ))}
                <line x1="60" y1="60" x2="60" y2="30" className="stroke-slate-900 dark:stroke-white" strokeWidth="3.5" strokeLinecap="round" transform={`rotate(${hrDeg} 60 60)`} />
                <line x1="60" y1="60" x2="60" y2="20" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="2.2" strokeLinecap="round" transform={`rotate(${minDeg} 60 60)`} />
                <line x1="60" y1="64" x2="60" y2="16" className="stroke-cyan-500" strokeWidth="1.2" strokeLinecap="round" transform={`rotate(${secDeg} 60 60)`} />
                <circle cx="60" cy="60" r="3" className="fill-cyan-500" />
              </svg>
            )}
          </div>
        )}

        {clockTab === 'pomodoro' && (
          <div className="flex flex-col items-center gap-4 py-4">
            <div className="flex items-center gap-2 text-xs">
              {(['90/15', '50/10'] as const).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setPomoPreset(preset);
                    setPomoRunning(false);
                    setPomoSecondsLeft((preset === '90/15' ? 90 : 50) * 60);
                  }}
                  className={`px-3 py-1.5 rounded-lg border font-mono font-semibold ${
                    pomoPreset === preset
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'border-slate-300 dark:border-slate-700'
                  }`}
                >
                  Bloco {preset} min
                </button>
              ))}
            </div>
            <div className="font-mono text-6xl font-bold tabular-nums">
              {String(Math.floor(pomoSecondsLeft / 60)).padStart(2, '0')}:
              {String(pomoSecondsLeft % 60).padStart(2, '0')}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPomoRunning((r) => !r)}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold"
              >
                {pomoRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {pomoRunning ? 'Pausar' : 'Iniciar Foco'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPomoRunning(false);
                  setPomoSecondsLeft((pomoPreset === '90/15' ? 90 : 50) * 60);
                }}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Resetar
              </button>
            </div>
          </div>
        )}

        {clockTab === 'cronometro' && (
          <div className="flex flex-col items-center gap-4 py-4">
            <div className="font-mono text-6xl font-bold tabular-nums">
              {String(Math.floor(swMs / 60000)).padStart(2, '0')}:
              {String(Math.floor((swMs % 60000) / 1000)).padStart(2, '0')}.
              {Math.floor((swMs % 1000) / 100)}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSwRunning((r) => !r)}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold"
              >
                {swRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {swRunning ? 'Pausar' : 'Iniciar'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSwRunning(false);
                  setSwMs(0);
                }}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Zerar
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Multi-Select Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <CheckSquare className="w-4 h-4 text-indigo-600 mr-1" />
          <span className="font-medium text-slate-500 mr-1">Seleção rápida (Shift+Clique para intervalo):</span>
          <button type="button" onClick={() => selectQuick('all')} className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800">Todos ({visibleAlarms.length})</button>
          <button type="button" onClick={() => selectQuick('active')} className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800">Ativos</button>
          <button type="button" onClick={() => selectQuick('inactive')} className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800">Inativos</button>
          {selectedIds.size > 0 && (
            <button type="button" onClick={() => selectQuick('none')} className="px-2.5 py-1 rounded text-red-600 hover:underline">
              Limpar ({selectedIds.size})
            </button>
          )}
        </div>

        <select
          aria-label="Filtrar alarmes por pilar"
          value={pillarFilter}
          onChange={(e) => setPillarFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
        >
          <option value="all">Todos os Pilares</option>
          {activePillars.map((p) => <option key={p.id} value={p.id}>{p.code} · {p.name}</option>)}
        </select>
      </div>

      {/* Alarm Cards List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {visibleAlarms.map((alarm, idx) => {
          const isSelected = selectedIds.has(alarm.id);
          const pillarObj = activeWorkspace.pillars.find((p) => p.id === alarm.pillarId);
          const pHex = getPillarHex(pillarObj?.name || alarm.pillarId, activeWorkspace.pillars);

          return (
            <div
              key={alarm.id}
              className={`rounded-xl border p-4 transition-all flex items-start justify-between gap-3 ${
                isSelected
                  ? 'border-indigo-500 ring-1 ring-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/20'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
              } ${!alarm.isEnabled ? 'opacity-65' : ''}`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => {}}
                  onClick={(e) => toggleSelect(alarm.id, idx, e.shiftKey)}
                  aria-label={`Selecionar alarme ${alarm.label}`}
                  className="mt-1.5 rounded border-slate-300 cursor-pointer"
                />
                <div className="min-w-0 space-y-1.5">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                      {alarm.timeHhmm}
                    </span>
                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {alarm.label}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1 text-[10px] font-mono">
                    {alarm.repeatDays.length === 0 ? (
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">Uma vez</span>
                    ) : (
                      WEEK_DAYS.map((d) => (
                        <span
                          key={d.idx}
                          className={`px-1.5 py-0.5 rounded ${
                            alarm.repeatDays.includes(d.idx)
                              ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                          }`}
                        >
                          {d.short}
                        </span>
                      ))
                    )}
                    {pillarObj && (
                      <span className="px-1.5 py-0.5 rounded font-semibold" style={{ backgroundColor: `${pHex}20`, color: pHex }}>
                        {pillarObj.name}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    updateWorkspace((ws) => ({
                      ...ws,
                      alarms: ws.alarms.map((a) => (a.id === alarm.id ? { ...a, isEnabled: !a.isEnabled } : a)),
                    }))
                  }
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                    alarm.isEnabled ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {alarm.isEnabled ? 'Ativo' : 'Off'}
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => playAlarmTone(alarm.soundId, alarm.volume)}
                    aria-label={`Testar som ${alarm.label}`}
                    className="p-1 text-slate-400 hover:text-cyan-600"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingAlarm({ ...alarm })}
                    aria-label={`Editar alarme ${alarm.label}`}
                    className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateWorkspace((ws) => ({ ...ws, alarms: ws.alarms.filter((a) => a.id !== alarm.id) }), `Alarme "${alarm.label}" excluído.`)}
                    aria-label={`Excluir alarme ${alarm.label}`}
                    className="p-1 text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Floating Bottom Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 flex flex-wrap items-center gap-2 px-4 py-3 rounded-2xl bg-slate-900 dark:bg-slate-800 text-white shadow-2xl border border-slate-700 text-xs">
          <span className="font-mono font-bold px-2 py-0.5 rounded bg-indigo-600">
            {selectedIds.size} selecionado{selectedIds.size > 1 ? 's' : ''}
          </span>
          <button type="button" onClick={() => handleBulkToggle(true)} className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 font-medium">
            Ligar Todos
          </button>
          <button type="button" onClick={() => handleBulkToggle(false)} className="px-2.5 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 font-medium">
            Desligar Todos
          </button>
          <button
            type="button"
            onClick={() => setBulkOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 font-semibold"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Editar em Massa
          </button>
          <button type="button" onClick={handleBulkDuplicate} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 font-medium">
            <Copy className="w-3.5 h-3.5" /> Duplicar
          </button>
          <button type="button" onClick={handleBulkDelete} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 font-medium">
            <Trash2 className="w-3.5 h-3.5" /> Excluir
          </button>
        </div>
      )}

      {/* Bulk Edit Modal */}
      {bulkOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4" onClick={() => setBulkOpen(false)}>
          <form onSubmit={handleApplyBulkModal} onClick={(e) => e.stopPropagation()} className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-display font-bold text-base">Editar {selectedIds.size} Alarmes em Massa</h3>
                <p className="text-slate-500">Marque apenas os campos que deseja aplicar aos alarmes selecionados</p>
              </div>
              <button type="button" onClick={() => setBulkOpen(false)} aria-label="Fechar"><X className="w-4 h-4" /></button>
            </div>

            {/* Time */}
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="font-semibold">Horário</div>
              <div className="flex flex-wrap gap-3">
                {(['none', 'set', 'shift'] as const).map((m) => (
                  <label key={m} className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      checked={bulkPatch.applyTimeMode === m}
                      onChange={() => setBulkPatch({ ...bulkPatch, applyTimeMode: m })}
                    />
                    {m === 'none' ? 'Não alterar' : m === 'set' ? 'Definir horário fixo' : 'Deslocar (± min)'}
                  </label>
                ))}
              </div>
              {bulkPatch.applyTimeMode === 'set' && (
                <input
                  type="time"
                  value={bulkPatch.setTimeHhmm || '06:00'}
                  onChange={(e) => setBulkPatch({ ...bulkPatch, setTimeHhmm: e.target.value })}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                />
              )}
              {bulkPatch.applyTimeMode === 'shift' && (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={bulkPatch.shiftMinutes ?? 30}
                    onChange={(e) => setBulkPatch({ ...bulkPatch, shiftMinutes: Number(e.target.value) })}
                    className="w-24 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                  <span className="text-slate-500">minutos (ex.: +30 ou -15)</span>
                </div>
              )}
            </div>

            {/* Days */}
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="font-semibold">Dias de Repetição</div>
              <select
                value={bulkPatch.applyDaysMode || 'none'}
                onChange={(e) => setBulkPatch({ ...bulkPatch, applyDaysMode: e.target.value as BulkAlarmPatch['applyDaysMode'] })}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="none">Não alterar dias</option>
                <option value="replace">Substituir dias pelos marcados</option>
                <option value="add">Adicionar dias marcados</option>
                <option value="remove">Remover dias marcados</option>
              </select>
              {bulkPatch.applyDaysMode !== 'none' && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {WEEK_DAYS.map((d) => {
                    const checked = (bulkPatch.days || []).includes(d.idx);
                    return (
                      <button
                        key={d.idx}
                        type="button"
                        onClick={() => {
                          const cur = new Set(bulkPatch.days || []);
                          if (cur.has(d.idx)) cur.delete(d.idx);
                          else cur.add(d.idx);
                          setBulkPatch({ ...bulkPatch, days: Array.from(cur) });
                        }}
                        className={`px-2.5 py-1 rounded-md font-mono font-semibold ${
                          checked ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                        }`}
                      >
                        {d.short}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Sound, Snooze & Pillar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <input type="checkbox" checked={Boolean(bulkPatch.applySound)} onChange={(e) => setBulkPatch({ ...bulkPatch, applySound: e.target.checked })} />
                  Alterar Toque
                </span>
                <select
                  disabled={!bulkPatch.applySound}
                  value={bulkPatch.soundId || 'chime'}
                  onChange={(e) => setBulkPatch({ ...bulkPatch, soundId: e.target.value as AlarmSoundId })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {SOUNDS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
              </label>

              <label className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <input type="checkbox" checked={Boolean(bulkPatch.applyPillar)} onChange={(e) => setBulkPatch({ ...bulkPatch, applyPillar: e.target.checked })} />
                  Alterar Pilar
                </span>
                <select
                  disabled={!bulkPatch.applyPillar}
                  value={bulkPatch.pillarId || ''}
                  onChange={(e) => setBulkPatch({ ...bulkPatch, pillarId: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {activePillars.map((p) => <option key={p.id} value={p.id}>{p.code} · {p.name}</option>)}
                </select>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button type="button" onClick={() => setBulkOpen(false)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700">Cancelar</button>
              <button type="submit" className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold">
                Aplicar a {selectedIds.size} alarmes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Single Alarm Create/Edit Modal */}
      {editingAlarm && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4" onClick={() => setEditingAlarm(null)}>
          <form onSubmit={saveSingleAlarm} onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base">{editingAlarm.id ? 'Editar Alarme' : 'Novo Alarme MN'}</h3>
              <button type="button" onClick={() => setEditingAlarm(null)} aria-label="Fechar"><X className="w-4 h-4" /></button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block font-medium mb-1">Horário</label>
                <input type="time" required value={editingAlarm.timeHhmm} onChange={(e) => setEditingAlarm({ ...editingAlarm, timeHhmm: e.target.value })} className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-base font-bold" />
              </div>
              <div className="col-span-2">
                <label className="block font-medium mb-1">Rótulo *</label>
                <input type="text" required value={editingAlarm.label} onChange={(e) => setEditingAlarm({ ...editingAlarm, label: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
            </div>

            <div>
              <label className="block font-medium mb-1.5">Repetir nos dias</label>
              <div className="flex flex-wrap gap-1.5">
                {WEEK_DAYS.map((d) => {
                  const active = editingAlarm.repeatDays.includes(d.idx);
                  return (
                    <button
                      key={d.idx}
                      type="button"
                      onClick={() => {
                        const cur = new Set(editingAlarm.repeatDays);
                        if (cur.has(d.idx)) cur.delete(d.idx);
                        else cur.add(d.idx);
                        setEditingAlarm({ ...editingAlarm, repeatDays: Array.from(cur).sort() });
                      }}
                      className={`px-2.5 py-1 rounded-md font-mono font-semibold ${active ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}
                    >
                      {d.short}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-medium mb-1">Som</label>
                <select value={editingAlarm.soundId} onChange={(e) => setEditingAlarm({ ...editingAlarm, soundId: e.target.value as AlarmSoundId })} className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                  {SOUNDS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Soneca (min)</label>
                <select value={editingAlarm.snoozeMin} onChange={(e) => setEditingAlarm({ ...editingAlarm, snoozeMin: Number(e.target.value) })} className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono">
                  <option value={0}>Desligada</option>
                  <option value={5}>5 min</option>
                  <option value={10}>10 min</option>
                  <option value={15}>15 min</option>
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Pilar Vinculado</label>
                <select value={editingAlarm.pillarId} onChange={(e) => setEditingAlarm({ ...editingAlarm, pillarId: e.target.value })} className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                  {activePillars.map((p) => <option key={p.id} value={p.id}>{p.code} · {p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Volume ({editingAlarm.volume}%)</label>
                <input type="range" min={10} max={100} value={editingAlarm.volume} onChange={(e) => setEditingAlarm({ ...editingAlarm, volume: Number(e.target.value) })} className="w-full mt-2 accent-cyan-600" />
              </div>
            </div>

            <label className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
              <Upload className="w-4 h-4 text-slate-500" />
              <span>Enviar toque personalizado (.mp3 / .wav)</span>
              <input type="file" accept="audio/*" className="hidden" onChange={(e) => handleAudioUpload(e.target.files?.[0] || null)} />
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingAlarm(null)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700">Cancelar</button>
              <button type="submit" className="px-5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold">Salvar Alarme</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
