import React, { useState } from 'react';
import { 
  FileSpreadsheet, 
  Download, 
  Calendar, 
  Plus, 
  Search, 
  SlidersHorizontal, 
  Table as TableIcon, 
  ListFilter,
  Flame,
  Clock,
  CheckCircle2,
  TrendingUp
} from 'lucide-react';
import { OccupancyCount, GymSettings, StaffMember } from '../types';
import { generateTimeSlots, formatDateBR, formatDateKey } from '../utils/timeUtils';
import { exportOccupancyGridCSV } from '../utils/exportExcel';

interface ExcelSheetViewProps {
  counts: OccupancyCount[];
  settings: GymSettings;
  staffList: StaffMember[];
  onOpenCountModal?: (slot?: string, date?: string, existingRecord?: OccupancyCount) => void;
}

export const ExcelSheetView: React.FC<ExcelSheetViewProps> = ({
  counts,
  settings,
  staffList,
  onOpenCountModal,
}) => {
  const [viewFormat, setViewFormat] = useState<'MATRIX' | 'DETAILED'>('MATRIX');
  const [dateRange, setDateRange] = useState<'7D' | '14D' | '30D' | 'ALL'>('7D');
  const [searchTerm, setSearchTerm] = useState('');

  const allSlots = generateTimeSlots(settings.openingTime, settings.closingTime);

  // Get distinct dates
  const allDates: string[] = Array.from(new Set<string>(counts.map((c) => c.date))).sort().reverse();
  
  // Filter dates based on selection
  let filteredDates: string[] = allDates;
  if (dateRange === '7D') filteredDates = allDates.slice(0, 7);
  else if (dateRange === '14D') filteredDates = allDates.slice(0, 14);
  else if (dateRange === '30D') filteredDates = allDates.slice(0, 30);

  // Heatmap background color based on occupancy count
  const getCellColor = (count: number | undefined) => {
    if (count === undefined) return 'bg-[#0a0a0a]/50 text-[#444444]';
    if (count >= settings.maxCapacity) return 'bg-[#cc0000]/25 text-[#ff4444] font-bold border-[#cc0000]/40';
    if (count >= settings.warningCapacity) return 'bg-[#ffb700]/25 text-[#ffb700] font-bold border-[#ffb700]/40';
    if (count >= 15) return 'bg-[#00F201]/10 text-[#70ff70] font-semibold';
    if (count > 0) return 'bg-[#1a1a1a] text-[#E2E8F0]';
    return 'bg-[#0d0d0d] text-[#555555]';
  };

  const handleExport = () => {
    exportOccupancyGridCSV(counts, settings);
  };

  return (
    <div className="space-y-4">
      {/* View Header & Action Bar */}
      <div className="bg-[#141414] border border-[#2a2a2a] p-4 sm:p-5 rounded-2xl flex flex-col items-stretch gap-4 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-[#00F201]/10 text-[#00F201] border border-[#00F201]/20">
              <FileSpreadsheet className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">
                Planilha Eletrônica de Ocupação (30 min)
              </h2>
              <p className="text-xs text-[#777]">
                    Consulte as contagens por data e horário.
              </p>
            </div>
          </div>
        </div>

        <div className="flex w-full flex-col items-stretch gap-2.5 lg:w-auto lg:flex-row lg:flex-wrap lg:items-center">
          {/* Format Switcher */}
          <div role="group" aria-label="Formato de visualização" className="grid w-full grid-cols-2 bg-[#0d0d0d] p-1 rounded-xl border border-[#2a2a2a] text-xs font-semibold lg:w-auto lg:flex">
            <button
              type="button"
              onClick={() => setViewFormat('MATRIX')}
              aria-pressed={viewFormat === 'MATRIX'}
              className={`flex min-h-9 items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg transition-colors lg:px-3 ${
                viewFormat === 'MATRIX' ? 'bg-[#1a1a1a] text-[#00F201] border border-[#00F201]/30' : 'border border-transparent text-[#777] hover:text-white'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span>Matriz Excel</span>
            </button>
            <button
              type="button"
              onClick={() => setViewFormat('DETAILED')}
              aria-pressed={viewFormat === 'DETAILED'}
              className={`flex min-h-9 items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg transition-colors lg:px-3 ${
                viewFormat === 'DETAILED' ? 'bg-[#1a1a1a] text-[#00F201] border border-[#00F201]/30' : 'border border-transparent text-[#777] hover:text-white'
              }`}
            >
              <ListFilter className="w-3.5 h-3.5" />
              <span>Log Detalhado</span>
            </button>
          </div>

          {/* Date range filter */}
          <div role="group" aria-label="Período exibido" className="grid w-full grid-cols-4 bg-[#0d0d0d] p-1 rounded-xl border border-[#2a2a2a] text-xs lg:w-auto lg:flex">
            {(['7D', '14D', '30D', 'ALL'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setDateRange(r)}
                aria-pressed={dateRange === r}
                className={`min-h-9 px-1.5 py-1 rounded-lg font-semibold transition-colors lg:px-2.5 ${
                  dateRange === r ? 'bg-[#1a1a1a] text-white border border-[#333]' : 'border border-transparent text-[#777] hover:text-[#ccc]'
                }`}
              >
                {r === '7D' ? '7 dias' : r === '14D' ? '14 dias' : r === '30D' ? '30 dias' : 'Tudo'}
              </button>
            ))}
          </div>

          {/* Export Excel / CSV */}
          {onOpenCountModal && <button
            type="button"
            onClick={handleExport}
            className="flex min-h-10 w-full items-center justify-center gap-1.5 px-4 py-2 bg-[#00F201] hover:bg-[#00cc01] text-black font-bold rounded-xl text-xs shadow-md shadow-[#00F201]/20 transition-all active:scale-[0.99] lg:ml-auto lg:w-auto"
            id="btn-export-excel"
          >
            <Download className="w-4 h-4 text-black" aria-hidden="true" />
            <span>Baixar Planilha Excel</span>
          </button>}
        </div>
      </div>

      {/* MATRIX VIEW (Exact Excel Replica with 30-min columns) */}
      {counts.length === 0 ? (
        <div className="grid place-items-center gap-3 rounded-2xl border border-dashed border-[#333] bg-[#141414] px-6 py-16 text-center">
          <div className="grid size-12 place-items-center rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] text-[#00F201]" aria-hidden="true">
            <TableIcon className="size-6" />
          </div>
          <div>
            <p className="font-semibold text-white">Nenhuma contagem registrada ainda</p>
            <p className="mt-1 text-sm text-[#777]">As contagens aparecem aqui assim que o primeiro horário for registrado.</p>
          </div>
        </div>
      ) : viewFormat === 'MATRIX' ? (
        <div className="bg-[#141414] border border-[#2a2a2a] rounded-2xl overflow-hidden shadow-xl">
          <div className="p-3.5 bg-[#141414] border-b border-[#2a2a2a] flex flex-wrap items-center justify-between gap-3 text-xs text-[#777]">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-white">Matriz de Ocupação por Faixa de 30 minutos</span>
              {onOpenCountModal && <span className="text-[#555]">• Clique em qualquer célula para editar</span>}
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#E2E8F0]/10 border border-[#E2E8F0]/30"></span>
                <span>Normal (&lt;{settings.warningCapacity})</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#ffb700]/20 border border-[#ffb700]/40"></span>
                <span>Alerta ({settings.warningCapacity}-{Math.max(settings.warningCapacity, settings.maxCapacity - 1)})</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#cc0000]/30 border border-[#cc0000]/50"></span>
                <span>Lotado ({settings.maxCapacity}+)</span>
              </span>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[600px] scrollbar-thin">
            <table className="occupancy-matrix w-full text-xs text-center border-collapse">
              <thead className="sticky top-0 z-10 bg-[#0d0d0d] text-[#777] font-mono uppercase text-[11px] shadow-sm">
                <tr>
                  <th className="sticky left-0 z-20 bg-[#0d0d0d] px-3 py-2.5 text-left border-r border-b border-[#2a2a2a] font-sans font-bold text-white min-w-[110px]">
                    Data
                  </th>
                  {allSlots.map((slot) => (
                    <th key={slot} className="px-2 py-2.5 border-b border-r border-[#2a2a2a] font-bold min-w-[54px]">
                      {slot}
                    </th>
                  ))}
                  <th className="px-3 py-2.5 border-b border-r border-[#2a2a2a] bg-[#141414] font-sans font-bold text-[#e0e0e0] min-w-[80px]">
                    Média
                  </th>
                  <th className="px-3 py-2.5 border-b border-r border-[#2a2a2a] bg-[#141414] font-sans font-bold text-[#00F201] min-w-[80px]">
                    Pico
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2a2a2a] font-mono text-xs">
                {filteredDates.map((date) => {
                  const dayCounts = counts.filter((c) => c.date === date);
                  let sum = 0;
                  let max = 0;
                  let peakSlot = '-';
                  let validCount = 0;

                  return (
                    <tr key={date} className="hover:bg-[#1a1a1a]/50 transition-colors">
                      {/* Sticky Date Column */}
                      <td className="sticky left-0 z-10 bg-[#141414]/95 px-3 py-2 text-left font-bold font-sans text-white border-r border-[#2a2a2a] whitespace-nowrap">
                        {formatDateBR(date)}
                      </td>

                      {/* 30-min Slot Cells */}
                      {allSlots.map((slot) => {
                        const record = dayCounts.find((c) => c.timeSlot === slot);
                        if (record) {
                          sum += record.count;
                          validCount++;
                          if (record.count > max) {
                            max = record.count;
                            peakSlot = slot;
                          }
                        }

                        return (
                          <td
                            key={slot}
                            onClick={onOpenCountModal ? () => onOpenCountModal(slot, date, record) : undefined}
                            onKeyDown={onOpenCountModal ? (event) => {
                              if (event.key === 'Enter' || event.key === ' ') {
                                event.preventDefault();
                                onOpenCountModal(slot, date, record);
                              }
                            } : undefined}
                            tabIndex={onOpenCountModal ? 0 : undefined}
                            role={onOpenCountModal ? 'button' : undefined}
                            aria-label={onOpenCountModal ? `${formatDateBR(date)} às ${slot}: ${record ? `${record.count} alunos` : 'sem registro'}. Editar.` : undefined}
                            className={`px-1.5 py-2 border-r border-[#2a2a2a]/80 ${onOpenCountModal ? "cursor-pointer hover:ring-1 hover:ring-[#00F201] focus-visible:ring-2 focus-visible:ring-[#00F201] focus-visible:ring-inset" : ""} ${getCellColor(
                              record?.count
                            )}`}
                            title={
                              record
                                ? `${record.count} alunos às ${slot} (Resp: ${record.loggedByStaffName})`
                                : onOpenCountModal ? `Clique para registrar ${slot}` : undefined
                            }
                          >
                            {record ? record.count : '-'}
                          </td>
                        );
                      })}

                      {/* Daily Avg */}
                      <td className="px-3 py-2 font-bold text-[#e0e0e0] bg-[#0d0d0d]/40 border-r border-[#2a2a2a]">
                        {validCount > 0 ? (sum / validCount).toFixed(1) : '-'}
                      </td>

                      {/* Daily Peak */}
                      <td className="px-3 py-2 font-bold text-[#00F201] bg-[#0d0d0d]/40">
                        {max > 0 ? `${max} (${peakSlot})` : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <section className="occupancy-detailed-log overflow-hidden rounded-2xl border border-[#2a2a2a] bg-[#141414] shadow-xl">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2a2a2a] bg-[#1a1a1a] px-4 py-4 sm:px-5">
            <div><h3 className="font-semibold text-white">Histórico de contagens</h3><p className="mt-1 text-xs text-[#777]">Registros em ordem cronológica, com responsável e ocupação.</p></div>
            <span className="rounded-full border border-[#333] bg-[#0d0d0d] px-3 py-1 text-xs text-[#aaa]">{counts.length} registros</span>
          </header>
          <div className="max-h-[650px] overflow-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="sticky top-0 z-10 bg-[#0d0d0d] text-[10px] uppercase tracking-wider text-[#777]"><tr>
                <th className="px-4 py-3 font-semibold">Data e horário</th><th className="px-4 py-3 font-semibold">Alunos</th><th className="px-4 py-3 font-semibold">Ocupação</th><th className="px-4 py-3 font-semibold">Responsável</th><th className="px-4 py-3 font-semibold">Observação</th><th className="px-4 py-3 font-semibold">Status</th>{onOpenCountModal && <th className="px-4 py-3" />}
              </tr></thead>
              <tbody className="divide-y divide-[#242424]">
                {[...counts].sort((a, b) => (b.date + b.timeSlot).localeCompare(a.date + a.timeSlot)).slice(0, 100).map((rec) => {
                  const percent = Math.round((rec.count / (rec.maxCapacity || settings.maxCapacity)) * 100);
                  return <tr key={rec.id} className="transition-colors hover:bg-[#181818]">
                    <td className="whitespace-nowrap px-4 py-3"><div className="font-medium text-white">{formatDateBR(rec.date)}</div><div className="mt-0.5 font-mono text-xs text-[#00F201]">{rec.timeSlot}</div></td>
                    <td className="px-4 py-3"><span className="inline-flex min-w-11 justify-center rounded-lg bg-[#1a1a1a] px-2.5 py-1 font-mono text-lg font-bold text-white">{rec.count}</span></td>
                    <td className="px-4 py-3"><div className="flex items-center gap-2"><div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#222]"><div className={`h-full ${percent >= 100 ? 'bg-red-500' : percent >= 80 ? 'bg-amber-400' : 'bg-[#00F201]'}`} style={{ width: `${Math.min(100, percent)}%` }} /></div><span className="text-xs text-[#aaa]">{percent}%</span></div></td>
                    <td className="px-4 py-3 text-[#e0e0e0]">{rec.loggedByStaffName || '—'}</td><td className="max-w-48 truncate px-4 py-3 text-xs text-[#777]" title={rec.notes}>{rec.notes || '—'}</td>
                    <td className="px-4 py-3"><span className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold ${rec.status === 'lotado' ? 'border-red-500/30 bg-red-500/10 text-red-300' : rec.status === 'alerta' ? 'border-amber-400/30 bg-amber-400/10 text-amber-300' : 'border-[#333] bg-[#1a1a1a] text-[#777]'}`}>{rec.status === 'lotado' ? 'Lotado' : rec.status === 'alerta' ? 'Atenção' : 'Normal'}</span></td>
                    {onOpenCountModal && <td className="px-4 py-3"><button type="button" onClick={() => onOpenCountModal(rec.timeSlot, rec.date, rec)} aria-label={`Editar contagem de ${formatDateBR(rec.date)} às ${rec.timeSlot}`} className="min-h-9 rounded-lg border border-[#333] px-3 py-1.5 text-xs font-semibold text-[#00F201] hover:bg-[#00F201]/10">Editar</button></td>}
                  </tr>;
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
