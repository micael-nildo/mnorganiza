import React, { useEffect, useState } from 'react';
import { PlatformProvider, usePlatform } from './context/PlatformContext';
import { AuthGate } from './components/AuthGate';
import { AppShell } from './components/AppShell';
import { DashboardModule } from './modules/DashboardModule';
import { ScheduleModule } from './modules/ScheduleModule';
import { PersonalModule } from './modules/PersonalModule';
import { BudgetModule } from './modules/BudgetModule';
import { ContentModule } from './modules/ContentModule';
import { ManagementModule } from './modules/ManagementModule';
import { ProductsModule } from './modules/ProductsModule';
import { EngineeringModule } from './modules/EngineeringModule';
import { TeamModule } from './modules/TeamModule';
import { CurriculumModule } from './modules/CurriculumModule';
import { PortfolioModule } from './modules/PortfolioModule';
import { StudyModule } from './modules/StudyModule';
import { VisualSummariesModule } from './modules/VisualSummariesModule';
import { MindMapModule } from './modules/MindMapModule';
import { GameModule } from './modules/GameModule';
import { AlarmsModule } from './modules/AlarmsModule';
import { SettingsModule } from './modules/SettingsModule';
import { CustomModuleView } from './modules/CustomModuleView';
import { BeforeAfterSlider } from './components/BeforeAfterSlider';
import { Viewer3D } from './components/Viewer3D';
import { createSeededWorkspace } from './data/seedData';
import type { PortfolioItem } from './types/platform';

const PublicPortfolioView: React.FC<{ slug: string }> = ({ slug }) => {
  const [item, setItem] = useState<PortfolioItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`/api/public/portfolio/${encodeURIComponent(slug)}`);
        if (res.ok) {
          const json = await res.json();
          if (active && json?.item) {
            setItem(json.item);
            setLoading(false);
            return;
          }
        }
      } catch {
        // Fallback to seeded public items below
      }
      if (active) {
        const seeded = createSeededWorkspace('ws-public', 'Vitrine Pública').portfolioItems.find(
          (p) => p.isPublic && (p.slug === slug || p.id === slug),
        );
        setItem(seeded ?? null);
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#090B10] text-slate-300 text-sm">
        Carregando vitrine pública MN Organiza...
      </div>
    );
  }

  if (!item) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#090B10] text-slate-200 p-6 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold">Projeto não encontrado ou privado</h1>
        <p className="text-sm text-slate-400 max-w-md">
          Este link público não está disponível. Volte à MN Organiza para gerenciar sua vitrine.
        </p>
        <a
          href="/"
          className="px-4 py-2 rounded-lg bg-white text-slate-900 text-sm font-medium hover:bg-slate-100"
        >
          Voltar à MN Organiza
        </a>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#090B10] text-slate-100">
      <header className="border-b border-slate-800 px-6 py-4 flex items-center justify-between max-w-6xl mx-auto">
        <div>
          <p className="text-xs uppercase tracking-widest text-indigo-400 font-semibold">
            MN Organiza · Vitrine Pública
          </p>
          <h1 className="font-display text-xl font-bold text-white">{item.title}</h1>
        </div>
        <a
          href="/"
          className="px-3.5 py-2 rounded-lg border border-slate-700 text-xs font-medium text-slate-200 hover:bg-slate-800"
        >
          Abrir MN Organiza
        </a>
      </header>
      <main className="max-w-6xl mx-auto px-6 py-10 space-y-8">
        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-400">
            {item.category}{item.softwares?.length ? ` · ${item.softwares.join(' · ')}` : ''}
          </p>
          <p className="text-slate-200 text-sm max-w-3xl leading-relaxed">{item.summary}</p>
          {item.specsText && (
            <p className="text-xs font-mono text-slate-400">{item.specsText}</p>
          )}
        </div>

        {item.beforeAfter ? (
          <BeforeAfterSlider
            beforeUrl={item.beforeAfter.before}
            afterUrl={item.beforeAfter.after}
            labelBefore={item.beforeAfter.labelBefore}
            labelAfter={item.beforeAfter.labelAfter}
          />
        ) : item.mediaUrls?.[0] ? (
          <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-900">
            <img src={item.mediaUrls[0]} alt={item.title} className="w-full max-h-[520px] object-cover" />
          </div>
        ) : null}

        {item.model3dPreset && (
          <div className="space-y-2">
            <h2 className="font-display text-base font-semibold text-white">Inspeção 3D Interativa</h2>
            <Viewer3D preset={item.model3dPreset} title={item.title} heightClass="h-[380px]" />
          </div>
        )}
      </main>
    </div>
  );
};

const PlatformRouter: React.FC = () => {
  const { sessionMode, showOnboarding, activeModule, activeWorkspace } = usePlatform();

  if (sessionMode === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0B0F17] text-sm text-slate-500">
        Carregando MN Organiza...
      </div>
    );
  }

  if (sessionMode === 'unauthenticated') {
    return <AuthGate />;
  }

  if (showOnboarding) {
    return <AuthGate isOnboardingOnly />;
  }

  const renderModule = () => {
    switch (activeModule) {
      case 'dashboard':
        return <DashboardModule />;
      case 'cronograma':
        return <ScheduleModule />;
      case 'planejamento':
        return <PersonalModule />;
      case 'orcamento':
        return <BudgetModule />;
      case 'conteudo':
        return <ContentModule />;
      case 'gestao':
        return <ManagementModule />;
      case 'produtos':
        return <ProductsModule />;
      case 'engenharia':
        return <EngineeringModule />;
      case 'equipe':
        return <TeamModule />;
      case 'curriculo':
        return <CurriculumModule />;
      case 'portfolio':
        return <PortfolioModule />;
      case 'estudos':
        return <StudyModule />;
      case 'resumos_visuais':
        return <VisualSummariesModule />;
      case 'mapa_mental':
        return <MindMapModule />;
      case 'jogo':
        return <GameModule />;
      case 'alarmes':
        return <AlarmsModule />;
      case 'configuracoes':
        return <SettingsModule />;
      default: {
        const isCustom = (activeWorkspace.customModules || []).some((m) => m.id === activeModule);
        if (isCustom) return <CustomModuleView moduleId={activeModule} />;
        return <DashboardModule />;
      }
    }
  };

  return <AppShell>{renderModule()}</AppShell>;
};

export default function App() {
  const path = typeof window !== 'undefined' ? window.location.pathname : '/';
  const publicMatch = path.match(/^\/(?:p|portfolio)\/([^/]+)\/?$/);

  if (publicMatch) {
    return <PublicPortfolioView slug={decodeURIComponent(publicMatch[1])} />;
  }

  return (
    <PlatformProvider>
      <PlatformRouter />
    </PlatformProvider>
  );
}
