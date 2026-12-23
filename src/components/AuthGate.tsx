import React, { useState } from 'react';
import { Sparkles, FolderPlus, ArrowRight, CheckCircle2, ShieldCheck, Loader2, LogOut, Mail, Lock, User } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { UnauthorizedDomainNotice } from './UnauthorizedDomainNotice';

export const AuthGate: React.FC<{ isOnboardingOnly?: boolean }> = ({ isOnboardingOnly = false }) => {
  const {
    handleGoogleSignIn,
    handleEmailSignIn,
    handleEmailRegister,
    handleSignOut,
    startDemoMode,
    createNewWorkspace,
    authError,
    authErrorCode,
    authBusy,
    firebaseUser,
  } = usePlatform();
  const [wsName, setWsName] = useState('Meu Espaço MN 2027');
  const [busy, setBusy] = useState(false);

  const [emailTab, setEmailTab] = useState<'login' | 'register'>('login');
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [localFormError, setLocalFormError] = useState<string | null>(null);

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

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalFormError(null);
    const trimmedEmail = emailInput.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setLocalFormError('Informe um endereço de e-mail válido.');
      return;
    }
    if (emailTab === 'register' && passwordInput.length < 8) {
      setLocalFormError('A senha precisa ter pelo menos 8 caracteres.');
      return;
    }
    if (emailTab === 'login' && !passwordInput) {
      setLocalFormError('Informe sua senha para continuar.');
      return;
    }
    if (emailTab === 'register') {
      await handleEmailRegister(nameInput.trim(), trimmedEmail, passwordInput);
    } else {
      await handleEmailSignIn(trimmedEmail, passwordInput);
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

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-10 lg:py-14 grid lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-6 space-y-5">
          <p className="text-xs font-medium tracking-wide text-indigo-600 dark:text-indigo-400">
            {isOnboardingOnly ? 'Configuração Inicial · MN Organiza' : 'MN Organiza · 6 Pilares Dinâmicos · v2.0'}
          </p>
          <h1 className="font-display text-3xl lg:text-4xl font-bold tracking-tight text-balance leading-[1.15]">
            {isOnboardingOnly
              ? 'Escolha como iniciar seu primeiro espaço de trabalho MN.'
              : 'Planejamento, Gestão, Engenharia, Equipe e Estudos no mesmo sistema.'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
            Gerencie seus pilares editáveis, Kanban e Gantt com arrasta e solta, subtarefas e links de pastas, organizações de Micael, Mapa Mental interativo, Relógio de Alarmes em massa, Produtos & Serviços, 5 veículos de engenharia e estudos completos.
          </p>

          {!isOnboardingOnly && (
            <div className="pt-1 space-y-4 max-w-md">
              <button
                type="button"
                disabled={authBusy}
                onClick={handleGoogleSignIn}
                className="w-full inline-flex items-center justify-center gap-3 px-6 py-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold text-sm hover:opacity-90 disabled:opacity-60 transition-opacity shadow-sm"
              >
                {authBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="currentColor" d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.48-1.73 4.35-5.27 4.35-3.17 0-5.76-2.62-5.76-5.87s2.59-5.87 5.76-5.87c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.78 4.2 14.68 3.3 12.17 3.3 7.1 3.3 3 7.4 3 12.5s4.1 9.2 9.17 9.2c5.29 0 8.81-3.72 8.81-8.96 0-.6-.06-1.06-.15-1.64Z" />
                  </svg>
                )}
                {authBusy ? 'Conectando...' : 'Continuar com o Google'}
              </button>

              {authError && (
                <UnauthorizedDomainNotice
                  errorMessage={authError}
                  isUnauthorizedDomain={authErrorCode === 'auth/unauthorized-domain'}
                />
              )}

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                <span className="px-3 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  ou acesse com e-mail e senha (funciona em qualquer domínio)
                </span>
                <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3.5 shadow-xs">
                <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => {
                      setEmailTab('login');
                      setLocalFormError(null);
                    }}
                    className={`py-1.5 rounded-md transition-colors ${
                      emailTab === 'login'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Entrar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEmailTab('register');
                      setLocalFormError(null);
                    }}
                    className={`py-1.5 rounded-md transition-colors ${
                      emailTab === 'register'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Criar conta
                  </button>
                </div>

                <form onSubmit={handleEmailSubmit} className="space-y-2.5" noValidate>
                  {emailTab === 'register' && (
                    <div>
                      <label htmlFor="auth-name-input" className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Nome
                      </label>
                      <div className="relative">
                        <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="auth-name-input"
                          type="text"
                          autoComplete="name"
                          value={nameInput}
                          onChange={(e) => setNameInput(e.target.value)}
                          placeholder="Seu nome"
                          className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label htmlFor="auth-email-input" className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
                      E-mail
                    </label>
                    <div className="relative">
                      <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-email-input"
                        type="email"
                        autoComplete="email"
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        placeholder="seu@email.com"
                        className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="auth-password-input" className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Senha {emailTab === 'register' ? '(mínimo 8 caracteres)' : ''}
                    </label>
                    <div className="relative">
                      <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-password-input"
                        type="password"
                        autoComplete={emailTab === 'register' ? 'new-password' : 'current-password'}
                        value={passwordInput}
                        onChange={(e) => setPasswordInput(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                      />
                    </div>
                  </div>

                  {localFormError && (
                    <div role="alert" className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-300">
                      {localFormError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={authBusy}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold transition-colors"
                  >
                    {authBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {emailTab === 'register' ? 'Criar conta e sincronizar' : 'Entrar com e-mail e senha'}
                  </button>
                </form>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Autenticação segura com isolamento de workspaces MN no PostgreSQL</span>
              </div>
            </div>
          )}

          {isOnboardingOnly && (
            <div className="max-w-md pt-2 space-y-3">
              {firebaseUser && (
                <div className="flex items-center gap-2.5 p-3 rounded-lg bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>
                    {firebaseUser.provider === 'google' ? 'Conta Google conectada:' : 'Conta conectada:'}{' '}
                    <strong>{firebaseUser.displayName || firebaseUser.email}</strong>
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
                <UnauthorizedDomainNotice
                  errorMessage={authError}
                  isUnauthorizedDomain={authErrorCode === 'auth/unauthorized-domain'}
                />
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
