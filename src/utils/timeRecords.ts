import type { TimeRecord } from '../types';

const BRAZIL_TIME_ZONE = 'America/Sao_Paulo';

function getMonthBounds(month: string): { start: number; end: number } {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (!match) throw new RangeError(`Mês inválido: ${month}`);

  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  if (monthIndex < 0 || monthIndex > 11) throw new RangeError(`Mês inválido: ${month}`);

  const localMidnightToUtc = (y: number, m: number, day: number) => {
    const target = Date.UTC(y, m, day);
    let guess = target;
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: BRAZIL_TIME_ZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const parts = Object.fromEntries(formatter.formatToParts(new Date(guess)).map(({ type, value }) => [type, value]));
      const represented = Date.UTC(
        Number(parts.year), Number(parts.month) - 1, Number(parts.day),
        Number(parts.hour), Number(parts.minute), Number(parts.second),
      );
      const adjustment = target - represented;
      guess += adjustment;
      if (adjustment === 0) break;
    }
    return guess;
  };

  const nextYear = monthIndex === 11 ? year + 1 : year;
  const nextMonthIndex = monthIndex === 11 ? 0 : monthIndex + 1;
  return {
    start: localMidnightToUtc(year, monthIndex, 1),
    end: localMidnightToUtc(nextYear, nextMonthIndex, 1),
  };
}

/** Sum completed entry/exit intervals, clipped to the selected São Paulo month. */
export function summarizeWorkedTime(records: TimeRecord[], month?: string): {
  minutes: number;
  pending?: TimeRecord;
} {
  const sorted = [...records].sort((a, b) => a.timestamp - b.timestamp);
  const bounds = month ? getMonthBounds(month) : undefined;
  let workedMilliseconds = 0;
  let entry: TimeRecord | undefined;

  for (const record of sorted) {
    if (record.type === 'ENTRADA') {
      entry = record;
      continue;
    }

    if (record.type === 'SAIDA' && entry) {
      const intervalStart = bounds ? Math.max(entry.timestamp, bounds.start) : entry.timestamp;
      const intervalEnd = bounds ? Math.min(record.timestamp, bounds.end) : record.timestamp;
      if (intervalEnd > intervalStart) workedMilliseconds += intervalEnd - intervalStart;
      entry = undefined;
    }
  }

  const isPendingInRange = entry && (!bounds || entry.timestamp < bounds.end);
  return {
    minutes: Math.floor(workedMilliseconds / 60_000),
    ...(isPendingInRange ? { pending: entry } : {}),
  };
}
