import type React from 'react';
import {
  AlarmClock,
  BarChart3,
  BookOpen,
  Brain,
  Briefcase,
  CalendarRange,
  Compass,
  Cpu,
  Database,
  FileText,
  Film,
  FlaskConical,
  FolderKanban,
  Globe,
  GraduationCap,
  HeartPulse,
  Layers,
  LayoutDashboard,
  Lightbulb,
  Music,
  Network,
  Package,
  Palette,
  Rocket,
  Settings,
  Shield,
  Sparkles,
  Star,
  Stethoscope,
  Target,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';

export type ModuleIconComponent = React.ComponentType<{ className?: string }>;

export interface ModuleIconOption {
  key: string;
  label: string;
  icon: ModuleIconComponent;
}

export const MODULE_ICON_OPTIONS: ModuleIconOption[] = [
  { key: 'Layers', label: 'Camadas', icon: Layers },
  { key: 'FolderKanban', label: 'Projeto', icon: FolderKanban },
  { key: 'LayoutDashboard', label: 'Painel', icon: LayoutDashboard },
  { key: 'CalendarRange', label: 'Agenda', icon: CalendarRange },
  { key: 'Network', label: 'Rede / Mapa', icon: Network },
  { key: 'AlarmClock', label: 'Relógio', icon: AlarmClock },
  { key: 'HeartPulse', label: 'Saúde', icon: HeartPulse },
  { key: 'GraduationCap', label: 'Estudo', icon: GraduationCap },
  { key: 'Briefcase', label: 'Gestão', icon: Briefcase },
  { key: 'Package', label: 'Produtos', icon: Package },
  { key: 'Wallet', label: 'Finanças', icon: Wallet },
  { key: 'Film', label: 'Vídeo / Social', icon: Film },
  { key: 'BookOpen', label: 'Portfólio', icon: BookOpen },
  { key: 'Cpu', label: 'Engenharia', icon: Cpu },
  { key: 'Users', label: 'Equipe', icon: Users },
  { key: 'FileText', label: 'Documentos', icon: FileText },
  { key: 'Settings', label: 'Ajustes', icon: Settings },
  { key: 'Rocket', label: 'Foguete', icon: Rocket },
  { key: 'Compass', label: 'Bússola', icon: Compass },
  { key: 'Target', label: 'Metas', icon: Target },
  { key: 'Lightbulb', label: 'Ideias', icon: Lightbulb },
  { key: 'Sparkles', label: 'Criativo', icon: Sparkles },
  { key: 'Palette', label: 'Artes', icon: Palette },
  { key: 'Wrench', label: 'Oficina', icon: Wrench },
  { key: 'FlaskConical', label: 'Pesquisa', icon: FlaskConical },
  { key: 'Database', label: 'Dados', icon: Database },
  { key: 'Globe', label: 'Web', icon: Globe },
  { key: 'Music', label: 'Áudio', icon: Music },
  { key: 'Shield', label: 'Segurança', icon: Shield },
  { key: 'Star', label: 'Favoritos', icon: Star },
  { key: 'Stethoscope', label: 'Medicina / ENEM', icon: Stethoscope },
  { key: 'Brain', label: 'FSRS / Memória', icon: Brain },
  { key: 'BarChart3', label: 'Métricas', icon: BarChart3 },
];

export const MODULE_ICON_MAP: Record<string, ModuleIconComponent> = Object.fromEntries(
  MODULE_ICON_OPTIONS.map((opt) => [opt.key, opt.icon]),
);

export const MODULE_COLOR_PRESETS = [
  '#6366F1',
  '#06B6D4',
  '#10B981',
  '#F59E0B',
  '#EF4444',
  '#8B5CF6',
  '#DB2777',
  '#2563EB',
  '#8B4513',
  '#475569',
];

export function resolveModuleIcon(iconKey?: string, fallback: ModuleIconComponent = Layers): ModuleIconComponent {
  if (iconKey && MODULE_ICON_MAP[iconKey]) return MODULE_ICON_MAP[iconKey];
  return fallback;
}
