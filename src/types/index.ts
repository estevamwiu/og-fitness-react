export interface StaffMember {
  id: string;
  name: string;
  username?: string; // Nome de usuário para login
  role: 'Professor';
  pin?: string; // PIN de 6 dígitos numéricos para login simples
  email?: string;
  phone?: string;
  avatar?: string;
  color: string;
  active: boolean;
  scheduledShift?: string; // Legacy database field, no longer used by the app
  hasLoginAccount?: boolean;
}

export interface ZoneBreakdown {
  musculacao: number;
  cardio: number;
  funcional: number;
  outros: number;
}

export interface OccupancyCount {
  id: string;
  date: string; // YYYY-MM-DD
  timeSlot: string; // e.g. "06:00", "06:30", "07:00", ..., "22:00"
  timestamp: number;
  count: number;
  maxCapacity: number;
  breakdown: ZoneBreakdown;
  loggedByStaffId: string;
  loggedByStaffName: string;
  notes?: string;
  status: 'normal' | 'alerta' | 'lotado';
}

export interface TimeRecord {
  id: string;
  staffId: string;
  staffName: string;
  date: string;
  time: string;
  timestamp: number;
  type: 'ENTRADA' | 'SAIDA';
  location: string;
  notes?: string;
}

export interface GymSettings {
  gymName: string;
  condoName: string;
  unitAddress: string;
  maxCapacity: number;
  warningCapacity: number; // e.g. 80% of max
  openingTime: string; // "06:00"
  closingTime: string; // "22:00"
  intervalMinutes: number; // 30
  soundAlertEnabled: boolean;
  alertAdvanceMinutes: number; // 5 min before slot
  zones: {
    musculacao: string;
    cardio: string;
    funcional: string;
    outros: string;
  };
}
