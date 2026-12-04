import React, { useState, useEffect } from 'react';
import { 
  Clock, 
  Users, 
  Bell, 
  Settings as SettingsIcon, 
  FileSpreadsheet, 
  BarChart3,
  ShieldCheck,
  ClipboardList,
  Sun,
  Moon,
  LogOut
} from 'lucide-react';
import { GymSettings, OccupancyCount } from '../types';
import { getNext30MinSlot, formatSecondsToCountdown } from '../utils/timeUtils';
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
  const [countdown, setCountdown] = useState({ slot: '00:00', secondsRemaining: 1800 });

  // Update clock every second
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(now);
      const next = getNext30MinSlot(now);
      setCountdown({ slot: next.slot, secondsRemaining: next.secondsRemaining });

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

  const isUrgentCount = countdown.secondsRemaining <= 300; // Under 5 mins

  return (
    <header className="sticky top-0 z-30 border-b border-[#2a2a2a] bg-[#0d0d0d]/95 backdrop-blur-md">
      {/* Top Meta Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-2.5 grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2 border-b border-[#2a2a2a] text-xs text-[#777]">
        <div className="order-1 flex items-center gap-2 font-medium sm:order-none sm:justify-self-start">
          <span className="inline-block w-2 h-2 rounded-full bg-[#E2E8F0] animate-pulse"></span>
          <span className="text-[#e0e0e0] font-semibold">{settings.condoName}</span>
          <span className="hidden md:inline text-[#444]">|</span>
          <span className="hidden md:inline text-[#777]">{settings.unitAddress}</span>
        </div>

        {/* Next 30-min count countdown pill, centered in the header */}
        <button
          type="button"
          onClick={onOpenQuickCount}
          className={`order-2 sm:order-none justify-self-center flex items-center gap-1.5 px-3 py-1 rounded-lg border transition-colors ${
            isUrgentCount
              ? 'bg-[#00F201]/10 border-[#00F201]/50 text-[#00F201] animate-pulse'
              : 'bg-[#141414] border-[#2a2a2a] text-[#aaa] hover:border-[#333]'
          }`}
          title="Clique para registrar contagem agora"
        >
          <Bell className={`w-3.5 h-3.5 ${isUrgentCount ? 'text-[#00F201]' : 'text-[#777]'}`} />
          <span className="text-[10px] sm:text-[11px] uppercase tracking-wider">Próx. Contagem ({countdown.slot}):</span>
          <span className="font-mono font-bold text-xs">{formatSecondsToCountdown(countdown.secondsRemaining)}</span>
        </button>

        <div className="order-3 flex items-center justify-self-center sm:order-none sm:justify-self-end gap-3 sm:gap-6">
          {/* Real-time Clock */}
          <div className="flex items-center gap-1.5 bg-[#141414] px-3 py-1 rounded-lg border border-[#2a2a2a] font-mono text-[#e0e0e0]">
            <Clock className="w-3.5 h-3.5 text-[#00F201]" />
            <span className="font-medium text-xs sm:text-sm">
              {currentTime.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
          </div>

          <button
            onClick={onToggleTheme}
            className="p-1.5 text-[#777] hover:text-[#e0e0e0] hover:bg-[#1a1a1a] rounded-lg border border-transparent hover:border-[#2a2a2a] transition-colors"
            title={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
            aria-label={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {isManager && <button
            onClick={onOpenSettings}
            className="p-1.5 text-[#777] hover:text-[#e0e0e0] hover:bg-[#1a1a1a] rounded-lg border border-transparent hover:border-[#2a2a2a] transition-colors"
            title="Configurações da Academia"
          >
            <SettingsIcon className="w-4 h-4" />
          </button>}
          <div className="hidden sm:block text-right">
            <p className="text-[10px] text-[#777]">{isManager ? 'GESTOR' : 'PROFESSOR'}</p>
            <p className="max-w-40 truncate text-[10px] text-[#aaa]">{userEmail}</p>
          </div>
          <button
            onClick={onSignOut}
            className="p-1.5 text-[#777] hover:text-white hover:bg-[#1a1a1a] rounded-lg border border-transparent hover:border-[#2a2a2a]"
            title="Sair da conta"
            aria-label="Sair da conta"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Navigation & Quick Action Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
        {/* Brand & Title */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#00F201] rounded-xl flex items-center justify-center font-bold text-black text-sm tracking-tighter shadow-md shadow-[#00F201]/20">
            OG
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-semibold tracking-tight text-white">OG FITNESS</span>
              <span className="text-[#777] font-normal text-xs sm:text-sm">| {settings.gymName}</span>
            </div>
            <p className="text-[11px] text-[#777] uppercase tracking-widest mt-0.5">Contagem de alunos por horário</p>
          </div>
        </div>

        {/* Live Status Indicators (Occupancy + Active Staff) */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-4">
          {/* Current Occupancy Badge */}
          <div 
            onClick={onOpenQuickCount}
            className="flex items-center gap-3 px-3.5 py-2 rounded-xl bg-[#141414] border border-[#2a2a2a] cursor-pointer hover:border-[#333] transition-all"
            title="Clique para atualizar a contagem de alunos"
          >
            <div className="w-8 h-8 rounded-lg bg-[#1a1a1a] flex items-center justify-center border border-[#2a2a2a]">
              <Users className="w-4 h-4 text-[#00F201]" />
            </div>
            <div>
              <div className="text-[10px] text-[#777] uppercase tracking-widest font-semibold">Ocupação Atual</div>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-base font-bold text-white leading-none">
                  {currentCountVal}
                </span>
                <span className="text-xs text-[#555] font-normal">/ {settings.maxCapacity}</span>
                <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${getCapacityColor()}`}>
                  {occupancyRate}%
                </span>
              </div>
            </div>
          </div>

          {/* Primary Quick Action: Registrar Alunos */}
          <button
            onClick={onOpenQuickCount}
            className="order-first basis-full sm:order-last sm:basis-auto flex items-center justify-center gap-2 bg-[#00F201] hover:bg-[#00cc01] text-black font-bold px-3 sm:px-4 py-2.5 rounded-xl text-xs transition-colors shadow-lg shadow-[#00F201]/10 active:scale-95"
            id="btn-quick-count-header"
          >
            <span className="text-base leading-none">+</span>
            <span>Registrar Alunos</span>
          </button>


        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 flex overflow-x-auto gap-1 sm:gap-2 border-t border-[#2a2a2a] pt-1.5 pb-2 scrollbar-none text-xs sm:text-sm font-medium">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
            activeTab === 'dashboard'
              ? 'bg-[#1a1a1a] text-[#00F201] border border-[#00F201]/40 font-semibold'
              : 'text-[#777] hover:text-[#e0e0e0] hover:bg-[#141414]'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Painel 30min & Contagem</span>
        </button>

        <button
          onClick={() => setActiveTab('excel')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
            activeTab === 'excel'
              ? 'bg-[#1a1a1a] text-[#00F201] border border-[#00F201]/40 font-semibold'
              : 'text-[#777] hover:text-[#e0e0e0] hover:bg-[#141414]'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Planilha Excel (Histórico)</span>
        </button>


        {isManager && <button
          onClick={() => setActiveTab('staff')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
            activeTab === 'staff'
              ? 'bg-[#1a1a1a] text-[#00F201] border border-[#00F201]/40 font-semibold'
              : 'text-[#777] hover:text-[#e0e0e0] hover:bg-[#141414]'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Professores</span>
        </button>}

        <button
          onClick={() => setActiveTab('timeclock')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg whitespace-nowrap transition-colors ${
            activeTab === 'timeclock'
              ? 'bg-[#1a1a1a] text-[#00F201] border border-[#00F201]/40 font-semibold'
              : 'text-[#777] hover:text-[#e0e0e0] hover:bg-[#141414]'
          }`}
        >
          <ClipboardList className="w-4 h-4" />
          <span>{isManager ? 'Ponto e horas' : 'Meu ponto'}</span>
        </button>
      </div>
    </header>
  );
};
