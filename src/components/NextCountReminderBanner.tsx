import React, { useState, useEffect } from 'react';
import { 
  Users, 
  ChevronRight,
} from 'lucide-react';
import { OccupancyCount, GymSettings } from '../types';
import { getNext30MinSlot, getClosest30MinSlot, generateTimeSlots } from '../utils/timeUtils';

interface NextCountReminderBannerProps {
  todayCounts: OccupancyCount[];
  settings: GymSettings;
  onOpenQuickCount: (slot?: string) => void;
}

export const NextCountReminderBanner: React.FC<NextCountReminderBannerProps> = ({
  todayCounts,
  settings,
  onOpenQuickCount,
}) => {
  const [nextSlot, setNextSlot] = useState('00:00');
  const currentSlot = getClosest30MinSlot();

  useEffect(() => {
    const updateNextSlot = () => {
      const next = getNext30MinSlot(new Date());
      setNextSlot(next.slot);
    };

    updateNextSlot();
    const interval = setInterval(updateNextSlot, 60_000);
    return () => clearInterval(interval);
  }, []);

  // Check if current slot is already recorded
  const isCurrentSlotLogged = todayCounts.some((c) => c.timeSlot === currentSlot);
  const latestCount = todayCounts.length > 0 
    ? [...todayCounts].sort((a, b) => b.timestamp - a.timestamp)[0] 
    : null;

  const totalSlots = generateTimeSlots(settings.openingTime, settings.closingTime).length;
  const completedSlots = new Set(todayCounts.map((count) => count.timeSlot)).size;
  const completionRate = totalSlots ? Math.min(100, Math.round((completedSlots / totalSlots) * 100)) : 0;

  return (
    <section
      aria-label="Resumo da próxima contagem"
      className={`relative overflow-hidden rounded-xl border p-3.5 shadow-sm transition-colors sm:p-4 ${
        !isCurrentSlotLogged
          ? 'border-[#00F201]/40 border-l-[#00F201] bg-[#141414] shadow-[#00F201]/5'
          : 'border-[#2a2a2a] border-l-[#2a2a2a] bg-[#141414]'
      }`}
    >
      <div className="flex flex-col gap-3 sm:gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex min-w-0 flex-1">
        <div className="min-w-0 flex-1">
          {!isCurrentSlotLogged && <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-[#00F201]/40 bg-[#00F201]/20 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-[#00F201]">
              Contagem pendente
            </span>
            <span className="font-mono text-[11px] text-[#777]">Slot {currentSlot}</span>
          </div>}

          <h2 className="mt-1.5 text-sm font-bold leading-snug text-white sm:text-base">
            {!isCurrentSlotLogged
              ? `Contagem das ${currentSlot} pendente`
              : `Próxima contagem às ${nextSlot}`}
          </h2>

          <p className="mt-0.5 text-xs leading-relaxed text-[#777]">
            {latestCount
              ? `Último registro: ${latestCount.count} alunos às ${latestCount.timeSlot} · ${latestCount.loggedByStaffName}`
              : 'Nenhuma contagem registrada hoje ainda.'}
          </p>

          <div className="mt-2 max-w-md">
            <div className="mb-1 flex items-center justify-between gap-3 text-[10px] text-[#777]">
              <span>Progresso das contagens de hoje</span>
              <span className="shrink-0 font-mono text-[#aaa]">{completedSlots}/{totalSlots} horários · {completionRate}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-[#222]" role="progressbar" aria-valuenow={completionRate} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso das contagens de hoje">
              <div className="h-full rounded-full bg-[#00F201] transition-[width] duration-500" style={{ width: `${completionRate}%` }} />
            </div>
          </div>
        </div>
      </div>

      <div className="flex w-full items-center justify-end lg:w-auto lg:shrink-0">
        <button
          onClick={() => onOpenQuickCount(!isCurrentSlotLogged ? currentSlot : undefined)}
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#00F201] px-3 text-[11px] font-bold text-black shadow-sm shadow-[#00F201]/15 transition-all hover:bg-[#00d901] active:scale-[0.98] sm:px-4"
          id="btn-reminder-count"
        >
          <Users className="size-4 text-black" />
          <span className="whitespace-nowrap">{!isCurrentSlotLogged ? 'Registrar contagem' : 'Nova contagem'}</span>
          <ChevronRight className="size-4 text-black/70" />
        </button>
      </div>
      </div>
    </section>
  );
};
