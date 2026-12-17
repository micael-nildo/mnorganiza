import React, { useState } from 'react';
import { Sparkles, FolderPlus, ArrowRight, CheckCircle2, ShieldCheck, Loader2, LogOut } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';

export const AuthGate: React.FC<{ isOnboardingOnly?: boolean }> = ({ isOnboardingOnly = false }) => {
  const { handleGoogleSignIn, handleSignOut, startDemoMode, createNewWorkspace, authError, authBusy, firebaseUser } = usePlatform();
  const [wsName, setWsName] = useState('Meu Espaço MN 2027');
  const [busy, setBusy] = useState(false);

  const handleChooseMode = async (mode: 'seeded' | 'empty') => {
    setBusy(true);
    try {
      if (isOnboardingOnly || firebaseUser) {
        await createNewWorkspace(
          wsName.trim() || (mode === 'seeded' ? 'MN Completo (Livro Guia)' : 'Meu Espaço MN (Do Zero)'),
          mode,
        );
      } else {
        startDemoMode(mode);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-8 border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <div className="w-9 h-9 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex items-center justify-center font-display font-extrabold text-sm tracking-tighter">
            MN
          </div>
          <div className="leading-tight">
            <span className="font-display font-bold text-lg tracking-tight block">MN Organiza</span>
          </div>
        </div>
        <div className="hidden md:flex items-center gap-6 text-sm text-slate-600 dark:text-slate-400">
          <span>6 Pilares Dinâmicos</span>
          <span>Kanban & Gantt</span>
          <span>Mapa Mental & Alarmes</span>
          <span>Engenharia & Equipe</span>
        </div>
        {!isOnboardingOnly ? (
          <button
            type="button"
            disabled={authBusy}
            onClick={handleGoogleSignIn}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-medium hover:opacity-90 disabled:opacity-60 transition-opacity whitespace-nowrap shrink-0"
          >
            {authBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {authBusy ? 'Conectando...' : 'Entrar com Google'}
          </button>
        ) : firebaseUser ? (
          <div className="flex items-center gap-3 text-xs">
            <span className="hidden sm:inline text-slate-600 dark:text-slate-300 font-medium">
              {firebaseUser.displayName || firebaseUser.email}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <LogOut className="w-3.5 h-3.5" /> Sair
            </button>
          </div>
        ) : null}
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-12 lg:py-16 grid lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-6 space-y-6">
          <p className="text-xs font-medium tracking-wide text-indigo-600 dark:text-indigo-400">
            {isOnboardingOnly ? 'Configuração Inicial · MN Organiza' : 'MN Organiza · 6 Pilares Dinâmicos · v2.0'}
          </p>
          <h1 className="font-display text-4xl lg:text-5xl font-bold tracking-tight text-balance leading-[1.12]">
            {isOnboardingOnly
              ? 'Escolha como iniciar seu primeiro espaço de trabalho MN.'
              : 'Planejamento, Gestão, Engenharia, Equipe e Estudos no mesmo sistema.'}
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
            Gerencie seus pilares editáveis, Kanban e Gantt com arrasta e solta, subtarefas e links de pastas, organizações de Micael, Mapa Mental interativo, Relógio de Alarmes em massa, Produtos & Serviços, 5 veículos de engenharia e estudos FSRS.
          </p>

          {!isOnboardingOnly && (
            <div className="pt-2 space-y-3">
              <button
                type="button"
                disabled={authBusy}
                onClick={handleGoogleSignIn}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-6 py-3.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold text-sm hover:opacity-90 disabled:opacity-60 transition-opacity shadow-sm"
              >
                {authBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="currentColor" d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.48-1.73 4.35-5.27 4.35-3.17 0-5.76-2.62-5.76-5.87s2.59-5.87 5.76-5.87c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.78 4.2 14.68 3.3 12.17 3.3 7.1 3.3 3 7.4 3 12.5s4.1 9.2 9.17 9.2c5.29 0 8.81-3.72 8.81-8.96 0-.6-.06-1.06-.15-1.64Z" />
                  </svg>
                )}
                {authBusy ? 'Conectando com o Google...' : 'Continuar com o Google'}
              </button>
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Autenticação OAuth 2.0 com isolamento de workspaces MN no PostgreSQL</span>
              </div>
              {authError && (
                <div role="alert" className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 leading-relaxed">
                  {authError}
                </div>
              )}
            </div>
          )}

          {isOnboardingOnly && (
            <div className="max-w-md pt-2 space-y-3">
              {firebaseUser && (
                <div className="flex items-center gap-2.5 p-3 rounded-lg bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>
                    Conta Google conectada: <strong>{firebaseUser.displayName || firebaseUser.email}</strong>
                  </span>
                </div>
              )}
              <div>
                <label htmlFor="ws-name-input" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Nome do Workspace MN
                </label>
                <input
                  id="ws-name-input"
                  type="text"
                  value={wsName}
                  onChange={(e) => setWsName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  placeholder="Ex.: MN Organiza 2027"
                />
              </div>
              {authError && (
                <div role="alert" className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                  {authError}
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-6 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
            <div>
              <p className="font-mono text-lg font-semibold text-slate-900 dark:text-white tabular-nums">6 Pilares</p>
              <p>Gestão, Eng. e Equipe separados</p>
            </div>
            <div>
              <p className="font-mono text-lg font-semibold text-slate-900 dark:text-white tabular-nums">DnD + Flow</p>
              <p>Kanban, Gantt & Mapa Mental</p>
            </div>
            <div>
              <p className="font-mono text-lg font-semibold text-slate-900 dark:text-white tabular-nums">FSRS + Alarmes</p>
              <p>Edição em massa e Estudos</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {isOnboardingOnly
              ? 'Selecione o estado inicial do banco de dados:'
              : 'Ou explore imediatamente sem login (salvo localmente) escolhendo o modo:'}
          </p>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display font-semibold text-lg text-slate-900 dark:text-white">
                  Iniciar Preenchida (Modelo Completo MN)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  6 Pilares · 51 Tarefas + Subtarefas · 5 Veículos · Equipe Micael · Produtos · Mapas & Alarmes
                </p>
              </div>
              <Sparkles className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
            </div>
            <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> Kanban & Gantt interativos (arrasta e solta + dependências + pastas)</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> Gestão separada (Produtos, CRM, DRE), Engenharia (5 veículos) e Equipe</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> Mapa Mental React Flow, Alarmes em massa e Editais + FSRS</li>
            </ul>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleChooseMode('seeded')}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition-colors"
            >
              Começar Preenchida (Modelo Completo)
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display font-semibold text-lg text-slate-900 dark:text-white">
                  Iniciar Vazia (Do Zero)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  6 pilares base editáveis · Zero registros fictícios · Importação seletiva por módulo
                </p>
              </div>
              <FolderPlus className="w-5 h-5 text-slate-500 shrink-0" />
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Ideal para montar sua própria rotina do zero. Em qualquer módulo você poderá clicar em <strong>“Importar modelo apenas deste módulo”</strong>.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleChooseMode('empty')}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm font-medium transition-colors"
            >
              Começar Vazia (Do Zero)
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
