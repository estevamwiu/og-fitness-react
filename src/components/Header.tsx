import React, { useState, useEffect } from 'react';
import { 
  Clock, 
  Users, 
  Settings as SettingsIcon, 
  FileSpreadsheet, 
  BarChart3,
  ShieldCheck,
  ClipboardList,
  Sun,
  Moon,
  LogOut,
  Plus
} from 'lucide-react';
import { GymSettings, OccupancyCount } from '../types';
import { getNext30MinSlot } from '../utils/timeUtils';
import { soundEffects } from '../utils/audioAlert';

interface HeaderProps {
  settings: GymSettings;
  todayCounts: OccupancyCount[];
  activeTab: string;
  setActiveTab: (tab: string) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenQuickCount: () => void;
  onOpenSettings: () => void;
  isManager: boolean;
  userEmail: string;
  onSignOut: () => void;
}

const ICON_BUTTON =
  'grid size-9 place-items-center rounded-lg border border-transparent text-[#777] hover:text-[#e0e0e0] hover:bg-[#1a1a1a] hover:border-[#2a2a2a]';

export const Header: React.FC<HeaderProps> = ({
  settings,
  todayCounts,
  activeTab,
  setActiveTab,
  theme,
  onToggleTheme,
  onOpenQuickCount,
  onOpenSettings,
  isManager,
  userEmail,
  onSignOut,
}) => {
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update clock every second
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(now);
      const next = getNext30MinSlot(now);

      // Audio notification if within 1 minute of next 30-min slot and sound is enabled
      if (settings.soundAlertEnabled && next.secondsRemaining === 60) {
        soundEffects.playReminderChime();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [settings.soundAlertEnabled]);

  // Find latest recorded count for today
  const latestCount = todayCounts.length > 0 
    ? [...todayCounts].sort((a, b) => b.timestamp - a.timestamp)[0]
    : null;

  const currentCountVal = latestCount ? latestCount.count : 0;
  const occupancyRate = Math.min(100, Math.round((currentCountVal / settings.maxCapacity) * 100));

  // Capacity color status
  const getCapacityColor = () => {
    if (currentCountVal >= settings.maxCapacity) return 'bg-[#cc0000]/20 text-[#ff4444] border-[#cc0000]/40';
    if (currentCountVal >= settings.warningCapacity) return 'bg-[#ffb700]/20 text-[#ffb700] border-[#ffb700]/40';
    return 'bg-[#E2E8F0]/10 text-[#E2E8F0] border-[#E2E8F0]/30';
  };

  const getCapacityLabel = () => {
    if (currentCountVal >= settings.maxCapacity) return 'lotado';
    if (currentCountVal >= settings.warningCapacity) return 'atenção';
    return 'normal';
  };

  const tabs = [
    { id: 'dashboard', label: 'Painel 30min & Contagem', Icon: BarChart3, visible: true },
    { id: 'excel', label: 'Planilha Excel (Histórico)', Icon: FileSpreadsheet, visible: true },
    { id: 'staff', label: 'Professores', Icon: ShieldCheck, visible: isManager },
    { id: 'timeclock', label: isManager ? 'Ponto e horas' : 'Meu ponto', Icon: ClipboardList, visible: true },
  ].filter((tab) => tab.visible);

  return (
    <header className="sticky top-0 z-30 border-b border-[#2a2a2a] bg-[#0d0d0d]/95 shadow-[0_8px_24px_rgb(0_0_0_/_8%)] backdrop-blur-md">
      {/* Top Meta Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-2.5 grid grid-cols-1 sm:grid-cols-[1fr_auto] items-center gap-2 border-b border-[#2a2a2a] text-xs text-[#777]">
        <div className="order-1 flex min-w-0 items-center gap-2 font-medium sm:order-none">
          <span className="status-dot status-dot--online shrink-0" aria-hidden="true" />
          <span className="min-w-0 truncate text-[#e0e0e0] font-semibold">{settings.condoName}</span>
          <span className="hidden lg:block size-1 shrink-0 rounded-full bg-[#444]" aria-hidden="true" />
          <span className="hidden lg:block min-w-0 truncate text-[#777]">{settings.unitAddress}</span>
        </div>

        <div className="order-3 flex w-full items-center justify-between gap-3 sm:order-none sm:w-auto sm:shrink-0 sm:justify-self-end sm:justify-start sm:gap-4 lg:gap-6">
          {/* Real-time Clock */}
          <div className="flex items-center gap-1.5 bg-[#141414] px-3 py-1 rounded-lg border border-[#2a2a2a] font-mono text-[#e0e0e0]">
            <Clock className="w-3.5 h-3.5 text-[#00F201]" aria-hidden="true" />
            <span className="font-medium text-xs sm:text-sm tabular-nums">
              {currentTime.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
          </div>

          <div className="flex items-center gap-1 sm:gap-3">
            <button
              type="button"
              onClick={onToggleTheme}
              className={ICON_BUTTON}
              title={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
              aria-label={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" aria-hidden="true" /> : <Moon className="w-4 h-4" aria-hidden="true" />}
            </button>

            {isManager && (
              <button
                type="button"
                onClick={onOpenSettings}
                className={ICON_BUTTON}
                title="Configurações da Academia"
                aria-label="Configurações da Academia"
              >
                <SettingsIcon className="w-4 h-4" aria-hidden="true" />
              </button>
            )}

            <div className="hidden md:block text-right px-1">
              <p className="text-[10px] font-semibold tracking-wider text-[#777]">{isManager ? 'GESTOR' : 'PROFESSOR'}</p>
              <p className="max-w-40 truncate text-[11px] text-[#aaa]">{userEmail}</p>
            </div>

            <button
              type="button"
              onClick={onSignOut}
              className={ICON_BUTTON}
              title="Sair da conta"
              aria-label="Sair da conta"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Navigation & Quick Action Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
        {/* Brand & Title */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#00F201] rounded-xl flex items-center justify-center font-display font-extrabold text-black text-sm tracking-tighter shadow-md shadow-[#00F201]/20" aria-hidden="true">
            OG
          </div>
          <div>
            <h1 className="flex items-center gap-2">
              <span className="text-xl font-semibold tracking-tight text-white">OG FITNESS</span>
              <span className="text-[#777] font-normal text-xs sm:text-sm">| {settings.gymName}</span>
            </h1>
            <p className="text-[11px] text-[#777] uppercase tracking-widest mt-0.5">Contagem de alunos por horário</p>
          </div>
        </div>

        {/* Live Status Indicators (Occupancy + Active Staff) */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-4">
          {/* Current Occupancy Badge */}
          <button
            type="button"
            onClick={onOpenQuickCount}
            className="flex items-center gap-3 px-3.5 py-2 rounded-xl bg-[#141414] border border-[#2a2a2a] text-left hover:border-[#333] transition-all"
            title="Clique para atualizar a contagem de alunos"
            aria-label={`Ocupação atual: ${currentCountVal} de ${settings.maxCapacity} alunos, ${occupancyRate}%, ${getCapacityLabel()}. Abrir contagem.`}
          >
            <div className="w-8 h-8 rounded-lg bg-[#1a1a1a] flex items-center justify-center border border-[#2a2a2a]">
              <Users className="w-4 h-4 text-[#00F201]" aria-hidden="true" />
            </div>
            <div>
              <div className="text-[10px] text-[#777] uppercase tracking-widest font-semibold">Ocupação Atual</div>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-base font-bold text-white leading-none tabular-nums">
                  {currentCountVal}
                </span>
                <span className="text-xs text-[#555] font-normal">/ {settings.maxCapacity}</span>
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border tabular-nums ${getCapacityColor()}`}>
                  {occupancyRate}%
                </span>
              </div>
            </div>
          </button>

          {/* Primary Quick Action: Registrar Alunos */}
          <button
            type="button"
            onClick={onOpenQuickCount}
            className="order-first basis-full sm:order-last sm:basis-auto flex min-h-11 items-center justify-center gap-2 bg-[#00F201] hover:bg-[#00cc01] text-black font-bold px-3 sm:px-4 py-2.5 rounded-xl text-xs transition-colors shadow-lg shadow-[#00F201]/10 active:scale-95"
            id="btn-quick-count-header"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>Registrar Alunos</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <nav
        aria-label="Seções do sistema"
        className="max-w-7xl mx-auto px-4 sm:px-8 flex overflow-x-auto gap-1 sm:gap-2 border-t border-[#2a2a2a] pt-1.5 pb-2 scrollbar-none text-xs sm:text-sm font-medium"
      >
        {tabs.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-10 items-center gap-2 px-3.5 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-[#1a1a1a] text-[#00F201] border border-[#00F201]/40 font-semibold'
                  : 'border border-transparent text-[#777] hover:text-[#e0e0e0] hover:bg-[#141414]'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
};
