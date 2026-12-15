import React, { useRef, useState } from 'react';
import { Download, Eraser, FolderPlus, LogOut, Trash2, Upload } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import type { ModuleKey } from '../types/platform';

export const SettingsModule: React.FC = () => {
  const {
    sessionMode,
    firebaseUser,
    workspaces,
    activeWorkspace,
    selectWorkspace,
    createNewWorkspace,
    deleteWorkspace,
    clearTemplateSeeds,
    importModuleTemplate,
    handleGoogleSignIn,
    handleSignOut,
    exportJsonBackup,
    importJsonBackup,
  } = usePlatform();

  const [newWsName, setNewWsName] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = importJsonBackup(String(reader.result || ''));
      setImportStatus(ok ? 'Backup JSON importado com sucesso!' : 'Arquivo JSON inválido.');
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Configurações, Perfil & Dados
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Gerencie sua conta Google, workspaces (Preenchido vs. Vazio), importação por módulo e backups
        </p>
      </div>

      {/* Google Account Section */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          {firebaseUser?.photoURL ? (
            <img src={firebaseUser.photoURL} alt={firebaseUser.displayName || 'Perfil'} referrerPolicy="no-referrer" className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-slate-700" />
          ) : (
            <div className="w-12 h-12 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-display font-bold flex items-center justify-center">
              {(firebaseUser?.displayName || 'MN').slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <div className="font-display font-semibold text-base">
              {firebaseUser?.displayName || 'Sessão Demonstração Local'}
            </div>
            <div className="text-xs text-slate-500">
              {firebaseUser?.email || 'Conecte sua conta Google para sincronizar todos os workspaces no PostgreSQL'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {sessionMode !== 'authenticated' ? (
            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium"
            >
              Conectar Conta Google
            </button>
          ) : null}
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <LogOut className="w-3.5 h-3.5" /> Encerrar Sessão
          </button>
        </div>
      </section>

      {/* Workspaces Manager */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <h2 className="font-display font-semibold text-base">Workspaces (Preenchido vs. Vazio)</h2>

        <div className="space-y-2">
          {workspaces.map((ws) => (
            <div
              key={ws.id}
              className={`p-3.5 rounded-lg border flex items-center justify-between gap-3 text-xs ${
                ws.id === activeWorkspace.id
                  ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/30'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div>
                <div className="font-semibold text-sm text-slate-900 dark:text-white">{ws.name}</div>
                <div className="text-slate-500 font-mono">
                  Modo: {ws.mode === 'seeded' ? 'Preenchido (Modelo Completo)' : 'Vazio (Do Zero)'} · {ws.tasks.length} tarefas · {ws.flashcards.length} flashcards
                </div>
              </div>
              <div className="flex items-center gap-2">
                {ws.id !== activeWorkspace.id && (
                  <button type="button" onClick={() => selectWorkspace(ws.id)} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-medium">
                    Ativar
                  </button>
                )}
                {workspaces.length > 1 && (
                  <button type="button" onClick={() => deleteWorkspace(ws.id)} aria-label={`Excluir workspace ${ws.name}`} className="p-1.5 text-slate-400 hover:text-red-600">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2 text-xs">
          <input
            type="text"
            value={newWsName}
            onChange={(e) => setNewWsName(e.target.value)}
            placeholder="Nome do novo workspace..."
            className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
          <button
            type="button"
            onClick={() => {
              createNewWorkspace(newWsName.trim() || 'Workspace Preenchido', 'seeded');
              setNewWsName('');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 text-white font-medium whitespace-nowrap"
          >
            <FolderPlus className="w-3.5 h-3.5" /> Criar Preenchido
          </button>
          <button
            type="button"
            onClick={() => {
              createNewWorkspace(newWsName.trim() || 'Workspace Vazio', 'empty');
              setNewWsName('');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-medium whitespace-nowrap"
          >
            <FolderPlus className="w-3.5 h-3.5" /> Criar Vazio
          </button>
        </div>
      </section>

      {/* Template Seed Controls & Backup */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <h2 className="font-display font-semibold text-base">Dados, Modelos por Módulo & Backup</h2>

        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={clearTemplateSeeds}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-300 dark:border-red-900 text-red-700 dark:text-red-400 font-medium hover:bg-red-50 dark:hover:bg-red-950/30"
          >
            <Eraser className="w-3.5 h-3.5" /> Limpar Dados de Exemplo (preserva seus dados)
          </button>
          <button
            type="button"
            onClick={exportJsonBackup}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium"
          >
            <Download className="w-3.5 h-3.5" /> Exportar Backup (.JSON)
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-medium"
          >
            <Upload className="w-3.5 h-3.5" /> Importar Backup (.JSON)
          </button>
          <input ref={fileRef} type="file" accept=".json" onChange={handleFileImport} className="hidden" />
        </div>

        {importStatus && <div className="text-xs text-emerald-700 dark:text-emerald-400">{importStatus}</div>}

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <div className="text-xs font-medium text-slate-600 dark:text-slate-400">Importar modelo isoladamente por módulo:</div>
          <div className="flex flex-wrap gap-2 text-xs">
            {(
              [
                ['cronograma', 'Cronograma (51 tarefas)'],
                ['planejamento', 'Planejamento & Casa 3D'],
                ['orcamento', 'Orçamento, BOM & CMV'],
                ['conteudo', 'Conteúdo IMG/VID'],
                ['gestao', 'Gestão & CRM/DRE'],
                ['produtos', 'Produtos & Serviços'],
                ['engenharia', 'Engenharia (5 Veículos)'],
                ['equipe', 'Equipe & Micael'],
                ['mapa_mental', 'Mapa Mental'],
                ['alarmes', 'Relógio & Alarmes'],
                ['portfolio', 'Portfólio 3D'],
                ['estudos', 'Editais Concursos/ENEM/ITA & FSRS'],
              ] as Array<[ModuleKey, string]>
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => importModuleTemplate(k)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-indigo-500 text-xs"
              >
                + {lbl}
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
