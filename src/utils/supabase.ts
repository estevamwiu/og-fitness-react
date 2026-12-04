import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import type { GymSettings, OccupancyCount, StaffMember, TimeRecord } from '../types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let client: SupabaseClient | undefined;

export function getSupabase(): SupabaseClient {
  if (!isSupabaseConfigured) {
    throw new Error('Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY para habilitar o acesso.');
  }

  if (!client) {
    client = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }

  return client;
}

export interface UserProfile {
  id: string;
  role: 'manager' | 'professor';
  staffId: string | null;
  staffName?: string;
  username?: string;
}

interface StaffRow {
  id: string;
  name: string;
  username?: string | null;
  role: StaffMember['role'];
  email: string | null;
  phone: string | null;
  color: string;
  active: boolean;
  scheduled_shift: string;
}

function throwOnError(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

export async function fetchProfile(userId: string): Promise<UserProfile> {
  const { data, error } = await getSupabase()
    .from('profiles')
    .select('id, role, staff_id')
    .eq('id', userId)
    .single();
  throwOnError(error);
  if (!data) throw new Error('Profile not found');
  return { id: data.id, role: data.role, staffId: data.staff_id };
}

export async function fetchStaff(isManager: boolean, token?: string): Promise<StaffMember[]> {
  const supabase = getSupabase();
  const [{ data: staffRows, error: staffError }, profilesResult] = await Promise.all([
    isManager
      ? supabase.rpc('read_manager_staff')
      : supabase.rpc('read_own_staff', { p_token: token ?? null }),
    isManager
      ? supabase.from('profiles').select('staff_id').eq('role', 'professor')
      : Promise.resolve({ data: [], error: null }),
  ]);
  throwOnError(staffError);
  throwOnError(profilesResult.error);

  const linkedStaffIds = new Set((profilesResult.data || []).map((row) => row.staff_id).filter(Boolean));

  return ((staffRows || []) as StaffRow[]).map((row) => ({
    id: row.id,
    name: row.name,
    username: row.username || undefined,
    role: row.role,
    email: row.email || undefined,
    phone: row.phone || undefined,
    color: row.color,
    active: row.active,
    scheduledShift: row.scheduled_shift,
    hasLoginAccount: isManager ? linkedStaffIds.has(row.id) : undefined,
  }));
}

export interface ProfessorSession {
  staff: StaffMember;
  token: string;
}

export async function verifyStaffLogin(username: string, pin: string): Promise<ProfessorSession | null> {
  const { data, error } = await getSupabase().rpc('start_staff_device_session', {
    p_username: username.trim().toLowerCase(),
    p_pin: pin.trim(),
  });
  throwOnError(error);
  if (data?.throttled) throw new Error('Limite de tentativas atingido. Tente novamente em até 15 minutos.');
  if (!data?.success || !data.token) return null;
  return { staff: { ...data.staff, active: true }, token: data.token };
}

export async function endProfessorSession(token: string): Promise<void> {
  const { error } = await getSupabase().rpc('end_staff_device_session', { p_token: token });
  throwOnError(error);
}

export async function fetchOccupancy(token?: string): Promise<OccupancyCount[]> {
  const counts: OccupancyCount[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await getSupabase().rpc('read_shared_occupancy', {
      p_token: token ?? null,
    }).range(from, from + 999);
    throwOnError(error);
    const rows = data ?? [];
    counts.push(...rows.map((row: { payload: OccupancyCount }) => row.payload));
    if (rows.length < 1000) return counts;
  }
}

export async function saveOccupancyCount(count: OccupancyCount, token?: string): Promise<OccupancyCount> {
  const { data, error } = await getSupabase().rpc('save_shared_occupancy', {
    p_count: count,
    p_token: token ?? null,
  });
  throwOnError(error);
  return data;
}

export async function fetchTimeRecords(token?: string): Promise<TimeRecord[]> {
  const records: TimeRecord[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await getSupabase().rpc('read_shared_punches', { p_token: token ?? null }).range(from, from + 999);
    throwOnError(error);
    const rows = (data || []) as Array<Record<string, unknown>>;
    records.push(...rows.map((row) => ({
      id: String(row.id), staffId: String(row.staff_id), staffName: String(row.staff_name),
      date: String(row.date), time: String(row.time), timestamp: Number(row.timestamp),
      type: row.type as TimeRecord['type'], location: String(row.location || ''),
      notes: row.notes ? String(row.notes) : undefined,
    })));
    if (rows.length < 1000) return records;
  }
}

export async function registerTimePunch(staffId: string, type: TimeRecord['type'], token?: string): Promise<void> {
  const { error } = await getSupabase().rpc('register_shared_punch', {
    p_staff_id: staffId, p_type: type, p_location: 'Academia', p_notes: null, p_token: token ?? null,
  });
  throwOnError(error);
}

export async function editTimePunch(recordId: string, timestamp: number, token?: string): Promise<void> {
  const { error } = await getSupabase().rpc('update_shared_punch', {
    p_record_id: recordId,
    p_timestamp: new Date(timestamp).toISOString(),
    p_token: token ?? null,
  });
  throwOnError(error);
}

export async function importOccupancyCounts(counts: OccupancyCount[]): Promise<void> {
  for (let from = 0; from < counts.length; from += 500) {
    const rows = counts.slice(from, from + 500).map((count) => ({
      date: count.date, time_slot: count.timeSlot, payload: count,
    }));
    const { error } = await getSupabase().from('occupancy_counts')
      .upsert(rows, { onConflict: 'date,time_slot', ignoreDuplicates: true });
    throwOnError(error);
  }
}

export async function saveStaff(staffList: StaffMember[]): Promise<void> {
  const supabase = getSupabase();
  const staffRows = staffList.map((staff) => ({
    id: staff.id,
    name: staff.name,
    username: staff.username ? staff.username.trim().toLowerCase() : null,
    pin: staff.pin ? staff.pin.trim() : null,
    role: staff.role,
    email: staff.email || null,
    phone: staff.phone || null,
    color: staff.color,
    active: staff.active,
    scheduled_shift: staff.scheduledShift ?? "",
  }));
  const { error: staffError } = await supabase.rpc('save_manager_staff', { p_staff: staffRows });
  throwOnError(staffError);

}

export async function deleteStaff(staffId: string): Promise<void> {
  const { data, error } = await getSupabase().from('staff').delete().eq('id', staffId).select('id').maybeSingle();
  throwOnError(error);
  if (!data) throw new Error('Colaborador não encontrado ou sem permissão para excluir.');
}

export async function fetchGymSettings(token?: string): Promise<GymSettings | null> {
  const { data, error } = await getSupabase().rpc('read_gym_settings', { p_token: token ?? null });
  throwOnError(error);
  return data ?? null;
}

export async function saveGymSettings(settings: GymSettings): Promise<void> {
  const { error } = await getSupabase().from('app_config').upsert({
    key: 'gym_settings',
    value: settings,
    updated_at: new Date().toISOString(),
  });
  throwOnError(error);
}

export async function linkStaffAccount(email: string, staffId: string): Promise<void> {
  const { error } = await getSupabase().rpc('link_staff_account', {
    p_email: email,
    p_staff_id: staffId,
  });
  throwOnError(error);
}

export function onAuthChange(callback: (session: Session | null) => void): () => void {
  const { data } = getSupabase().auth.onAuthStateChange((_event, session) => callback(session));
  return () => data.subscription.unsubscribe();
}
