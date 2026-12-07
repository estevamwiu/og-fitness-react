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
  const getCapacityLabel = () => {
    if (currentCountVal >= settings.maxCapacity) return 'lotado';
    if (currentCountVal >= settings.warningCapacity) return 'atenção';
    return 'normal';
  };

  const tabs = [
    { id: 'dashboard', label: 'Painel e Contagem', Icon: BarChart3, visible: true },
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
      <div className="max-w-7xl mx-auto px-3 py-3 sm:px-8 sm:py-3.5 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4">
        {/* Brand & Title */}
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#00F201] font-display text-sm font-extrabold tracking-tighter text-black shadow-md shadow-[#00F201]/20 sm:size-10" aria-hidden="true">
            OG
          </div>
          <div>
            <h1 className="flex items-center gap-2">
              <span className="text-lg font-semibold tracking-tight text-white sm:text-xl">OG FITNESS</span>
            </h1>
            <p className="mt-0.5 text-[9px] uppercase tracking-[0.14em] text-[#777] sm:text-[11px] sm:tracking-widest">Contagem de alunos por horário</p>
          </div>
        </div>

        {/* Live Status Indicators (Occupancy + Active Staff) */}
        <div className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:flex sm:w-auto sm:flex-wrap sm:gap-2 sm:gap-4">
          {/* Current Occupancy Badge */}
          <button
            type="button"
            onClick={onOpenQuickCount}
            className="flex min-w-0 items-center gap-2 rounded-xl border border-[#2a2a2a] bg-[#141414] px-2.5 py-2 text-left transition-all hover:border-[#333] sm:gap-3 sm:px-3.5"
            title="Clique para atualizar a contagem de alunos"
            aria-label={`Ocupação atual: ${currentCountVal} de ${settings.maxCapacity} alunos, ${getCapacityLabel()}. Abrir contagem.`}
          >
            <div className="grid size-8 shrink-0 place-items-center rounded-lg border border-[#2a2a2a] bg-[#1a1a1a]">
              <Users className="size-4 text-[#00F201]" aria-hidden="true" />
            </div>
            <div>
              <div className="text-[9px] font-semibold uppercase tracking-wider text-[#777] sm:text-[10px] sm:tracking-widest">Ocupação Atual</div>
              <div className="flex items-center gap-1.5 leading-none">
                <span className="font-mono text-sm font-bold tabular-nums text-white sm:text-base">
                  {currentCountVal}
                </span>
                <span className="text-xs text-[#555] font-normal">/ {settings.maxCapacity}</span>
              </div>
            </div>
          </button>

          {/* Primary Quick Action: Registrar Alunos */}
          <button
            type="button"
            onClick={onOpenQuickCount}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-[#00F201] px-2.5 text-[11px] font-bold text-black shadow-lg shadow-[#00F201]/10 transition-colors hover:bg-[#00cc01] active:scale-95 sm:gap-2 sm:px-4 sm:text-xs"
            id="btn-quick-count-header"
          >
            <Plus className="size-4 shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">Registrar contagem</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <nav
        aria-label="Seções do sistema"
        className="mx-auto grid w-full max-w-7xl grid-cols-2 gap-1 border-t border-[#2a2a2a] px-3 py-2 text-[11px] font-medium sm:px-5 md:grid-cols-2 md:gap-2 md:px-8 lg:flex lg:overflow-x-auto lg:py-1.5 lg:pb-2 lg:text-sm lg:scrollbar-none"
      >
        {tabs.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-10 min-w-0 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-center leading-tight transition-colors sm:gap-2 sm:px-3 lg:justify-start lg:whitespace-nowrap lg:px-3.5 ${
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
