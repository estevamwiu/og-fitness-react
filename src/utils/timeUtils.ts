// Generate 30-minute slot list between opening and closing (e.g., "06:00" to "22:00")
export function generateTimeSlots(openingTime: string = '06:00', closingTime: string = '22:00'): string[] {
  const slots: string[] = [];
  const [startH, startM] = openingTime.split(':').map(Number);
  const [endH, endM] = closingTime.split(':').map(Number);

  let currentMinutes = startH * 60 + startM;
  const endMinutes = endH * 60 + endM;

  while (currentMinutes <= endMinutes) {
    const hours = Math.floor(currentMinutes / 60);
    const mins = currentMinutes % 60;
    const slotStr = `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
    slots.push(slotStr);
    currentMinutes += 30;
  }

  return slots;
}

// Get the current closest 30-minute time slot (e.g. 14:12 -> 14:00, 14:48 -> 14:30)
export function getClosest30MinSlot(date: Date = new Date()): string {
  const hours = date.getHours();
  const minutes = date.getMinutes();
  
  const roundedMin = minutes < 30 ? '00' : '30';
  return `${hours.toString().padStart(2, '0')}:${roundedMin}`;
}

// Get the NEXT upcoming 30-minute slot
export function getNext30MinSlot(date: Date = new Date()): { slot: string; targetDate: Date; secondsRemaining: number } {
  const current = new Date(date);
  const minutes = current.getMinutes();
  const nextTarget = new Date(current);

  if (minutes < 30) {
    nextTarget.setMinutes(30, 0, 0);
  } else {
    nextTarget.setHours(nextTarget.getHours() + 1, 0, 0, 0);
  }

  const secondsRemaining = Math.max(0, Math.floor((nextTarget.getTime() - current.getTime()) / 1000));
  const slotHours = nextTarget.getHours().toString().padStart(2, '0');
  const slotMinutes = nextTarget.getMinutes().toString().padStart(2, '0');

  return {
    slot: `${slotHours}:${slotMinutes}`,
    targetDate: nextTarget,
    secondsRemaining,
  };
}

// Format seconds into MM:SS
export function formatSecondsToCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

// Format date to ISO YYYY-MM-DD
export function formatDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = (date.getMonth() + 1).toString().padStart(2, '0');
  const d = date.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Format date to Brazilian friendly display (e.g. "24/08/2026", "Segunda-feira, 24 de Agosto")
export function formatDateBR(dateString: string): string {
  if (!dateString) return '';
  const [year, month, day] = dateString.split('-').map(Number);
  return `${day.toString().padStart(2, '0')}/${month.toString().padStart(2, '0')}/${year}`;
}

export function formatFullDateLongBR(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}
