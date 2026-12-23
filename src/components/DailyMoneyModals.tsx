import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { DAILY_MONEY_CATEGORIES } from '../utils/dailyMoneyLogic';
import type {
  DailyIncomeEntry,
  DailyMoneyAction,
  DailyMoneyActionStatus,
  DailyMoneyCategory,
} from '../types/platform';

export const DailyActionModal: React.FC<{
  open: boolean;
  dateIso: string;
  streams: string[];
  editingAction: DailyMoneyAction | null;
  onClose: () => void;
  onSave: (action: DailyMoneyAction) => void;
}> = ({ open, dateIso, streams, editingAction, onClose, onSave }) => {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(dateIso);
  const [stream, setStream] = useState(streams[0] || 'Serviços / Freelance');
  const [category, setCategory] = useState<DailyMoneyCategory>('Vendas');
  const [priority, setPriority] = useState<'Alta' | 'Média' | 'Baixa'>('Alta');
  const [startTime, setStartTime] = useState('09:00');
  const [estimatedMinutes, setEstimatedMinutes] = useState('45');
  const [expectedAmount, setExpectedAmount] = useState('200');
  const [earnedAmount, setEarnedAmount] = useState('0');
  const [status, setStatus] = useState<DailyMoneyActionStatus>('Pendente');
  const [isRecurringDaily, setIsRecurringDaily] = useState(true);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingAction) {
      setTitle(editingAction.title);
      setDate(editingAction.date);
      setStream(editingAction.stream);
      setCategory(editingAction.category);
      setPriority(editingAction.priority);
      setStartTime(editingAction.startTime || '09:00');
      setEstimatedMinutes(String(editingAction.estimatedMinutes));
      setExpectedAmount(String(editingAction.expectedAmount));
      setEarnedAmount(String(editingAction.earnedAmount));
      setStatus(editingAction.status);
      setIsRecurringDaily(Boolean(editingAction.isRecurringDaily));
      setNotes(editingAction.notes || '');
    } else {
      setTitle('');
      setDate(dateIso);
      setStream(streams[0] || 'Serviços / Freelance');
      setCategory('Vendas');
      setPriority('Alta');
      setStartTime('09:00');
      setEstimatedMinutes('45');
      setExpectedAmount('200');
      setEarnedAmount('0');
      setStatus('Pendente');
      setIsRecurringDaily(true);
      setNotes('');
    }
  }, [open, editingAction, dateIso, streams]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Descreva a ação necessária para gerar dinheiro.');
      return;
    }
    const exp = Math.max(0, Number(expectedAmount) || 0);
    const earned =
      status === 'Concluído'
        ? Math.max(0, Number(earnedAmount) > 0 ? Number(earnedAmount) : exp)
        : Math.max(0, Number(earnedAmount) || 0);
    const mins = Math.max(5, Number(estimatedMinutes) || 30);

    onSave({
      id: editingAction?.id || `dm-act-${Date.now()}`,
      date: date || dateIso,
      title: trimmed,
      stream: stream || streams[0] || 'Geral',
      category,
      priority,
      startTime: startTime || '09:00',
      estimatedMinutes: mins,
      expectedAmount: exp,
      earnedAmount: earned,
      status,
      notes: notes.trim() || undefined,
      isRecurringDaily,
      isTemplateSeed: false,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={editingAction ? 'Editar ação de ganho diário' : 'Nova ação de ganho diário'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            {editingAction ? 'Editar Ação de Receita' : 'Nova Ação para Ganhar Dinheiro'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="dm-action-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              O que precisa ser feito para gerar receita?
            </label>
            <input
              id="dm-action-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Enviar 10 propostas de projeto 3D e fechar sinal de 50%"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="dm-action-stream" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Fonte de Renda
              </label>
              <select
                id="dm-action-stream"
                value={stream}
                onChange={(e) => setStream(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              >
                {streams.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="dm-action-category" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Etapa do Funil
              </label>
              <select
                id="dm-action-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as DailyMoneyCategory)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              >
                {DAILY_MONEY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label htmlFor="dm-action-date" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Data
              </label>
              <input
                id="dm-action-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs font-mono text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="dm-action-time" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Horário
              </label>
              <input
                id="dm-action-time"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs font-mono text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="dm-action-minutes" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Tempo (min)
              </label>
              <input
                id="dm-action-minutes"
                type="number"
                min={5}
                step={5}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="dm-action-priority" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Prioridade
              </label>
              <select
                id="dm-action-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as 'Alta' | 'Média' | 'Baixa')}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-white"
              >
                <option value="Alta">Alta</option>
                <option value="Média">Média</option>
                <option value="Baixa">Baixa</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="dm-action-expected" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Potencial (R$)
              </label>
              <input
                id="dm-action-expected"
                type="number"
                min={0}
                step={10}
                value={expectedAmount}
                onChange={(e) => setExpectedAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="dm-action-earned" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Realizado (R$)
              </label>
              <input
                id="dm-action-earned"
                type="number"
                min={0}
                step={10}
                value={earnedAmount}
                onChange={(e) => setEarnedAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="dm-action-status" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Status
              </label>
              <select
                id="dm-action-status"
                value={status}
                onChange={(e) => {
                  const nextStatus = e.target.value as DailyMoneyActionStatus;
                  setStatus(nextStatus);
                  if (nextStatus === 'Concluído' && (Number(earnedAmount) || 0) === 0) {
                    setEarnedAmount(expectedAmount);
                  }
                }}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              >
                <option value="Pendente">Pendente</option>
                <option value="Em execução">Em execução</option>
                <option value="Concluído">Concluído</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="dm-action-notes" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Roteiro / Passo a passo (opcional)
            </label>
            <textarea
              id="dm-action-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Detalhes de abordagem, oferta, script ou link de pagamento..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={isRecurringDaily}
              onChange={(e) => setIsRecurringDaily(e.target.checked)}
              className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            Marcar como ação recorrente da rotina diária de vendas/receita
          </label>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
            >
              {editingAction ? 'Salvar Alterações' : 'Adicionar ao Dia'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const DailyEntryModal: React.FC<{
  open: boolean;
  dateIso: string;
  streams: string[];
  onClose: () => void;
  onSave: (entry: DailyIncomeEntry) => void;
}> = ({ open, dateIso, streams, onClose, onSave }) => {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(dateIso);
  const [stream, setStream] = useState(streams[0] || 'Vendas Diretas');
  const [amount, setAmount] = useState('150');
  const [cost, setCost] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<DailyIncomeEntry['paymentMethod']>('PIX');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setTitle('');
    setDate(dateIso);
    setStream(streams[0] || 'Vendas Diretas');
    setAmount('150');
    setCost('0');
    setPaymentMethod('PIX');
    setNotes('');
  }, [open, dateIso, streams]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    const parsedAmount = Math.max(0, Number(amount) || 0);
    const parsedCost = Math.max(0, Number(cost) || 0);
    if (!trimmed) {
      setError('Informe a descrição da entrada ou custo.');
      return;
    }
    if (parsedAmount === 0 && parsedCost === 0) {
      setError('Informe um valor de entrada ou custo maior que zero.');
      return;
    }

    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    onSave({
      id: `dm-ent-${Date.now()}`,
      date: date || dateIso,
      title: trimmed,
      stream: stream || streams[0] || 'Geral',
      amount: parsedAmount,
      cost: parsedCost,
      paymentMethod,
      time,
      notes: notes.trim() || undefined,
      isTemplateSeed: false,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Registrar entrada ou custo do dia"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Registrar Entrada / Custo do Dia
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal de entrada"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="dm-entry-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Descrição
            </label>
            <input
              id="dm-entry-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: PIX cliente João, venda automática, tráfego pago"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="dm-entry-date" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Data
              </label>
              <input
                id="dm-entry-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs font-mono text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="dm-entry-method" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Meio
              </label>
              <select
                id="dm-entry-method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as DailyIncomeEntry['paymentMethod'])}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-white"
              >
                <option value="PIX">PIX</option>
                <option value="Cartão">Cartão</option>
                <option value="Transferência">Transferência</option>
                <option value="Dinheiro">Dinheiro</option>
                <option value="Plataforma">Plataforma</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="dm-entry-stream" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Fonte de Renda
            </label>
            <select
              id="dm-entry-stream"
              value={stream}
              onChange={(e) => setStream(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
            >
              {streams.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="dm-entry-amount" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Receita Recebida (R$)
              </label>
              <input
                id="dm-entry-amount"
                type="number"
                min={0}
                step={5}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="dm-entry-cost" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Custo Direto (R$)
              </label>
              <input
                id="dm-entry-cost"
                type="number"
                min={0}
                step={5}
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="dm-entry-notes" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Observação (opcional)
            </label>
            <input
              id="dm-entry-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Cliente, nota fiscal ou campanha..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 cursor-pointer"
            >
              Salvar Lançamento
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
