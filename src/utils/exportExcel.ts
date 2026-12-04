import { OccupancyCount, GymSettings, TimeRecord, StaffMember } from '../types';
import { formatDateBR, generateTimeSlots } from './timeUtils';

// Helper to trigger download of CSV / text file with UTF-8 BOM for Excel compatibility
function downloadFile(content: string, filename: string, mimeType: string = 'text/csv;charset=utf-8;') {
  const blob = new Blob(['\uFEFF' + content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Export 30-minute Occupancy Grid as Excel-ready CSV
export function exportOccupancyGridCSV(
  counts: OccupancyCount[],
  settings: GymSettings,
  filterStartDate?: string,
  filterEndDate?: string
) {
  let filtered = [...counts];
  if (filterStartDate) {
    filtered = filtered.filter((c) => c.date >= filterStartDate);
  }
  if (filterEndDate) {
    filtered = filtered.filter((c) => c.date <= filterEndDate);
  }

  // Get unique dates sorted descending
  const dates: string[] = Array.from(new Set<string>(filtered.map((c) => c.date))).sort().reverse();
  const timeSlots = generateTimeSlots(settings.openingTime, settings.closingTime);

  const lines: string[] = [];

  // Header Info
  lines.push(`"${settings.condoName} - ${settings.gymName}"`);
  lines.push(`"RELATÓRIO DE CONTAGEM DE ALUNOS A CADA 30 MINUTOS"`);
  lines.push(`"Capacidade Máxima: ${settings.maxCapacity} alunos | Gerado em: ${new Date().toLocaleString('pt-BR')}"`);
  lines.push('');

  // Table 1: Matrix Time Slots (Columns) x Dates (Rows)
  const headerRow = ['Data', ...timeSlots, 'Média Diária', 'Pico Máximo', 'Horário de Pico'];
  lines.push(headerRow.map((h) => `"${h}"`).join(';'));

  dates.forEach((date) => {
    const rowCounts = filtered.filter((c) => c.date === date);
    let sum = 0;
    let max = 0;
    let peakSlot = '-';
    let validSlots = 0;

    const slotValues = timeSlots.map((slot) => {
      const match = rowCounts.find((c) => c.timeSlot === slot);
      if (match) {
        sum += match.count;
        validSlots++;
        if (match.count > max) {
          max = match.count;
          peakSlot = slot;
        }
        return match.count.toString();
      }
      return '-';
    });

    const avg = validSlots > 0 ? (sum / validSlots).toFixed(1) : '-';
    const row = [formatDateBR(date), ...slotValues, avg, max > 0 ? max.toString() : '-', peakSlot];
    lines.push(row.map((val) => `"${val}"`).join(';'));
  });

  lines.push('');
  lines.push('"--- DETALHAMENTO DE REGISTROS POR ZONA E RESPONSÁVEL ---"');
  lines.push('"Data";"Horário (Slot)";"Total Alunos";"Musculação";"Cardio";"Funcional";"Outros";"Capacidade %";"Professor Responsável";"Observação"');

  // Detailed records list
  filtered
    .sort((a, b) => (b.date + b.timeSlot).localeCompare(a.date + a.timeSlot))
    .forEach((rec) => {
      const occPct = Math.round((rec.count / (rec.maxCapacity || settings.maxCapacity)) * 100);
      const detailRow = [
        formatDateBR(rec.date),
        rec.timeSlot,
        rec.count,
        rec.breakdown?.musculacao ?? '-',
        rec.breakdown?.cardio ?? '-',
        rec.breakdown?.funcional ?? '-',
        rec.breakdown?.outros ?? '-',
        `${occPct}%`,
        rec.loggedByStaffName || '-',
        (rec.notes || '').replace(/"/g, '""'),
      ];
      lines.push(detailRow.map((v) => `"${v}"`).join(';'));
    });

  const filename = `Contagem_Ocupacao_30min_${new Date().toISOString().slice(0, 10)}.csv`;
  downloadFile(lines.join('\r\n'), filename);
}

export function exportMonthlyHoursCSV(records: TimeRecord[], staff: StaffMember[], month: string) {
  const staffRows = staff.map((member) => {
    const punches = records
      .filter((record) => record.staffId === member.id && record.date.startsWith(month))
      .sort((a, b) => a.timestamp - b.timestamp);
    let totalMilliseconds = 0;
    let entry: TimeRecord | undefined;
    for (const punch of punches) {
      if (punch.type === 'ENTRADA') {
        entry = punch;
      } else if (punch.type === 'SAIDA' && entry) {
        totalMilliseconds += Math.max(0, punch.timestamp - entry.timestamp);
        entry = undefined;
      }
    }
    const totalMinutes = Math.floor(totalMilliseconds / 60_000);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return [member.name, `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`, (totalMinutes / 60).toFixed(2)];
  });
  const csv = [
    ['Professor', 'Total de horas (HH:MM)', 'Horas decimais'],
    ...staffRows,
  ].map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(';')).join('\r\n');
  downloadFile(csv, `Horas_Professores_${month}.csv`);
}
