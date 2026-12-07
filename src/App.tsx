/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Plus, Dumbbell, Upload } from 'lucide-react';
import { GymSettings, StaffMember, OccupancyCount, TimeRecord } from './types';
import { storage } from './utils/storage';
import { formatDateKey } from './utils/timeUtils';
import { Header } from './components/Header';
import { AlertBanner } from './components/ui';
import { LoginView } from './components/LoginView';
import { ManagerMfaView } from './components/ManagerMfaView';
import {
  endProfessorSession,
  fetchProfile,
  fetchStaff,
  fetchOccupancy,
  saveOccupancyCount,
  importOccupancyCounts,
  type ProfessorSession,
  getSupabase,
  isSupabaseConfigured,
  linkStaffAccount,
  saveStaff,
  deleteStaff,
  fetchGymSettings,
  saveGymSettings,
  fetchTimeRecords,
  registerTimePunch,
  editTimePunch,
  UserProfile,
} from './utils/supabase';

const NextCountReminderBanner = lazy(() => import('./components/NextCountReminderBanner').then((module) => ({ default: module.NextCountReminderBanner })));
const SlotTimeline30Min = lazy(() => import('./components/SlotTimeline30Min').then((module) => ({ default: module.SlotTimeline30Min })));
const OccupancyQuickCounter = lazy(() => import('./components/OccupancyQuickCounter').then((module) => ({ default: module.OccupancyQuickCounter })));
const ExcelSheetView = lazy(() => import('./components/ExcelSheetView').then((module) => ({ default: module.ExcelSheetView })));
const OccupancyAnalyticsView = lazy(() => import('./components/OccupancyAnalyticsView').then((module) => ({ default: module.OccupancyAnalyticsView })));
const StaffManagementView = lazy(() => import('./components/StaffManagementView').then((module) => ({ default: module.StaffManagementView })));
const TimeClockView = lazy(() => import('./components/TimeClockView').then((module) => ({ default: module.TimeClockView })));
const SettingsModal = lazy(() => import('./components/SettingsModal').then((module) => ({ default: module.SettingsModal })));

const THEME_STORAGE_KEY = 'condogym_theme_v1';
const PROFESSOR_SESSION_KEY = 'ogfitness_staff_device_session';

function LoadingScreen({ message }: { message: string }) {
  return (
    <div role="status" aria-live="polite" className="min-h-screen bg-[#0a0a0a] text-[#aaa] grid place-items-center p-6">
      <div className="flex flex-col items-center gap-5">
        <span className="loading-mark loading-mark--spin" aria-hidden="true">
          <Dumbbell className="w-6 h-6 text-[#00F201]" />
        </span>
        <p className="text-sm">{message}</p>
      </div>
    </div>
  );
}

export default function App() {
  const [settings, setSettings] = useState<GymSettings>(() => storage.getSettings());
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [occupancyCounts, setOccupancyCounts] = useState<OccupancyCount[]>([]);
  const [timeRecords, setTimeRecords] = useState<TimeRecord[]>([]);
  const [localCounts, setLocalCounts] = useState(() => storage.getOccupancy());
  const [isImportingCounts, setIsImportingCounts] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const writeVersion = useRef(0);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [mfaUserId, setMfaUserId] = useState<string | null>(null);

  // Professor session via username and 6-digit PIN
  const [professorSession, setProfessorSession] = useState<ProfessorSession | null>(() => {
    try {
      const stored = sessionStorage.getItem(PROFESSOR_SESSION_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const professorUser = professorSession?.staff ?? null;
  const staffToken = professorSession?.token;

  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [isDataLoading, setIsDataLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark'
  );

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [isQuickCountOpen, setIsQuickCountOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);

  const [targetSlot, setTargetSlot] = useState<string | undefined>(undefined);
  const [targetDate, setTargetDate] = useState<string | undefined>(undefined);
  const [editingRecord, setEditingRecord] = useState<OccupancyCount | null>(null);

  const todayKey = formatDateKey(new Date());

  // Listen to Supabase Auth state changes
  useEffect(() => {
    if (!isSupabaseConfigured) {
      setIsAuthLoading(false);
      return;
    }

    let active = true;
    const supabase = getSupabase();
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) {
        setSession(nextSession);
        setAuthError(null);
      }
    });

    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (error) throw error;
        if (active) {
          setSession(data.session);
        }
      })
      .catch((reason) => {
        if (active) setAuthError(reason instanceof Error ? reason.message : 'Não foi possível verificar a sessão.');
      })
      .finally(() => {
        if (active) setIsAuthLoading(false);
      });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  // Load user profile and data (works for both Manager Auth and Professor PIN login)
  useLayoutEffect(() => {
    if (!session && !professorUser) {
      setMfaUserId(null);
      setProfile(null);
      setStaffList([]);
      setIsDataLoading(false);
      setDataError(null);
      return;
    }

    let active = true;
    setIsDataLoading(true);
    setDataError(null);

    const loadData = async () => {
      let isManager = false;
      let activeProfile: UserProfile;

      if (professorUser) {
        isManager = false;
        activeProfile = {
          id: professorUser.id,
          role: 'professor',
          staffId: professorUser.id,
          staffName: professorUser.name,
          username: professorUser.username,
        };
      } else if (session) {
        try {
          activeProfile = await fetchProfile(session.user.id);
          isManager = activeProfile.role === 'manager';
          if (isManager) {
            const { data, error } = await getSupabase().auth.mfa.getAuthenticatorAssuranceLevel(session.access_token);
            if (error) throw error;
            if (!active) return;
            if (data.currentLevel !== 'aal2') {
              setProfile(null);
              setStaffList([]);
              setMfaUserId(session.user.id);
              setIsDataLoading(false);
              return;
            }
          }
        } catch (reason) {
          if (active) {
            setMfaUserId(null);
            setProfile(null);
            setDataError(reason instanceof Error ? reason.message : 'Não foi possível verificar o perfil.');
            setIsDataLoading(false);
          }
          return;
        }
      } else {
        return;
      }

      if (active) setMfaUserId(null);
      try {
        const [staff, gymSettings] = await Promise.all([
          fetchStaff(isManager, staffToken).catch(() => isManager ? [] : professorUser ? [professorUser] : []),
          fetchGymSettings(staffToken).catch(() => null),
        ]);

        if (active) {
          setProfile(activeProfile);
          setStaffList(staff);
          if (gymSettings) setSettings(gymSettings);
          if (!isManager) {
            setActiveTab('dashboard');
          }
        }
      } catch (reason) {
        if (active) {
          // Fallback to local storage
          setProfile(activeProfile);
          setStaffList(professorUser ? [professorUser] : []);
          if (!isManager) setActiveTab('dashboard');
        }
      } finally {
        if (active) setIsDataLoading(false);
      }
    };

    loadData();

    return () => {
      active = false;
    };
  }, [session, professorUser, staffToken]);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  const todayCounts = occupancyCounts.filter((c) => c.date === todayKey);

  const handleSaveSettings = async (newSettings: GymSettings) => {
    if (profile?.role !== 'manager') throw new Error('Somente gestores podem salvar configurações.');
    await saveGymSettings(newSettings);
    setSettings(newSettings);
    storage.saveSettings(newSettings);
  };

  const handleSaveStaff = async (staff: StaffMember) => {
    await saveStaff([staff]);
    const { pin: _pin, ...savedStaff } = staff;
    const updated = staffList.some((member) => member.id === staff.id)
      ? staffList.map((member) => member.id === staff.id ? savedStaff : member)
      : [...staffList, savedStaff];
    setStaffList(updated);
    storage.saveStaff(updated);
  };

  const handleDeleteStaff = async (staffId: string) => {
    await deleteStaff(staffId);
    const updated = staffList.filter((member) => member.id !== staffId);
    setStaffList(updated);
    storage.saveStaff(updated);
  };

  const handleLinkStaffAccount = async (staff: StaffMember) => {
    if (!staff.email) throw new Error('Cadastre o e-mail do colaborador antes de vincular a conta.');
    await linkStaffAccount(staff.email, staff.id);
    setStaffList(await fetchStaff(true));
  };

  useEffect(() => {
    if (!profile) {
      setOccupancyCounts([]);
      setCloudError(null);
      return;
    }
    let active = true;
    let running = false;
    const refresh = async () => {
      if (running) return;
      running = true;
      const version = writeVersion.current;
      try {
        const counts = await fetchOccupancy(staffToken);
        if (active && version === writeVersion.current) {
          setOccupancyCounts(counts);
          setCloudError(null);
        }
      } catch (reason) {
        if (active) setCloudError(reason instanceof Error ? reason.message : 'Falha ao sincronizar com o Supabase.');
      } finally {
        running = false;
      }
    };
    void refresh();
    window.addEventListener('focus', refresh);
    const interval = window.setInterval(refresh, 30_000);
    return () => {
      active = false;
      window.removeEventListener('focus', refresh);
      window.clearInterval(interval);
    };
  }, [profile, staffToken]);

  const handleSaveCount = async (count: OccupancyCount) => {
    const saved = await saveOccupancyCount(count, staffToken);
    writeVersion.current++;
    setOccupancyCounts((counts) => [
      saved,
      ...counts.filter((item) => item.date !== saved.date || item.timeSlot !== saved.timeSlot),
    ]);
  };

  const refreshTimeRecords = async () => setTimeRecords(await fetchTimeRecords(staffToken));
  const handleTimePunch = async (staffId: string, type: TimeRecord['type']) => {
    await registerTimePunch(staffId, type, staffToken);
    await refreshTimeRecords();
  };
  const handleEditTimePunch = async (recordId: string, timestamp: number) => {
    await editTimePunch(recordId, timestamp, staffToken);
    await refreshTimeRecords();
  };

  const handleImportCounts = async () => {
    setIsImportingCounts(true);
    try {
      await importOccupancyCounts(localCounts);
      const counts = await fetchOccupancy(staffToken);
      writeVersion.current++;
      setOccupancyCounts(counts);
      storage.saveOccupancy([]);
      setLocalCounts([]);
      setCloudError(null);
    } catch (reason) {
      setCloudError(reason instanceof Error ? reason.message : 'Não foi possível importar as contagens.');
    } finally {
      setIsImportingCounts(false);
    }
  };

  const handleOpenSlotToCount = (slot?: string, date?: string, existing?: OccupancyCount) => {
    setTargetSlot(slot);
    setTargetDate(date || todayKey);
    setEditingRecord(existing || null);
    setIsQuickCountOpen(true);
  };

  // Login handler for Professor (Username + 6-digit PIN)
  const handleStaffLoggedIn = (newSession: ProfessorSession) => {
    const { staff } = newSession;
    try {
      sessionStorage.setItem(PROFESSOR_SESSION_KEY, JSON.stringify(newSession));
    } catch {
      // Storage unavailable
    }
    setProfessorSession(newSession);
    setProfile({
      id: staff.id,
      role: 'professor',
      staffId: staff.id,
      staffName: staff.name,
      username: staff.username,
    });
    setActiveTab('dashboard');
  };

  // Sign out handler
  const handleSignOut = async () => {
    try {
      sessionStorage.removeItem(PROFESSOR_SESSION_KEY);
    } catch {
      // Storage unavailable
    }
    setProfessorSession(null);
    setProfile(null);
    if (staffToken) {
      try {
        await endProfessorSession(staffToken);
      } catch {
        setAuthError('Você saiu deste navegador, mas não foi possível encerrar a sessão no servidor.');
      }
    }
    if (session) {
      const { error } = await getSupabase().auth.signOut();
      if (error) setAuthError(error.message);
    }
  };

  const handleToggleTheme = () => setTheme((current) => current === 'dark' ? 'light' : 'dark');

  if (!isSupabaseConfigured) {
    return (
      <div className="app-shell min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center p-6">
        <div className="login-panel w-full max-w-lg rounded-2xl border border-[#2a2a2a] bg-[#141414] p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3">
            <span className="loading-mark" aria-hidden="true">
              <Dumbbell className="w-6 h-6 text-[#00F201]" />
            </span>
            <h1 className="text-xl font-bold">Configuração do Supabase</h1>
          </div>
          <p className="text-sm text-[#aaa] leading-relaxed">
            Defina as variáveis <code className="env-chip">VITE_SUPABASE_URL</code> e <code className="env-chip">VITE_SUPABASE_ANON_KEY</code> no seu arquivo .env para conectar ao banco de dados na nuvem.
          </p>
        </div>
      </div>
    );
  }

  if (isAuthLoading) {
    return <LoadingScreen message="Verificando acesso..." />;
  }

  // Not logged in: Show Login Screen (Professor Username + 6-digit PIN or Manager)
  if (!session && !professorUser) {
    return (
      <>
        <LoginView onStaffLoggedIn={handleStaffLoggedIn} theme={theme} onToggleTheme={handleToggleTheme} />
        {authError && (
          <div className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md">
            <AlertBanner floating>{authError}</AlertBanner>
          </div>
        )}
      </>
    );
  }

  if (!professorUser && session && mfaUserId === session.user.id) {
    return <ManagerMfaView key={session.user.id} onSignOut={handleSignOut} />;
  }

  if (isDataLoading) {
    return <LoadingScreen message="Carregando dados da academia..." />;
  }

  if (dataError && !profile) {
    return (
      <main className="min-h-screen grid place-content-center justify-items-center gap-4 p-6 text-center">
        <AlertBanner>Não foi possível verificar seu acesso. {dataError}</AlertBanner>
        <button type="button" onClick={handleSignOut} className="btn-accent-outline">Voltar ao login</button>
      </main>
    );
  }

  const isManager = profile?.role === 'manager';

  return (
    <div data-theme={theme} className="app-shell min-h-screen bg-[#0a0a0a] text-[#e0e0e0] flex flex-col font-sans selection:bg-[#00F201] selection:text-black">
      <a href="#conteudo" className="skip-link">Pular para o conteúdo</a>

      {/* Header with current occupancy and count reminder */}
      <Header
        settings={settings}
        todayCounts={todayCounts}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onOpenQuickCount={() => handleOpenSlotToCount()}
        onOpenSettings={() => setIsSettingsOpen(true)}
        isManager={isManager}
        userEmail={session?.user?.email || (profile?.username ? `@${profile.username}` : profile?.staffName || 'Gestor')}
        onSignOut={handleSignOut}
      />

      {/* Main Content Area */}
      <main id="conteudo" tabIndex={-1} className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 pt-6 pb-24 sm:pb-8 space-y-6 outline-none">
        {cloudError && <AlertBanner>{cloudError}</AlertBanner>}
        {isManager && localCounts.length > 0 && (
          <button type="button" disabled={isImportingCounts} onClick={handleImportCounts} className="btn-accent-outline">
            <Upload className="w-4 h-4" aria-hidden="true" />
            {isImportingCounts ? 'Importando...' : 'Importar contagens deste navegador'}
          </button>
        )}
        {authError && <AlertBanner>{authError}</AlertBanner>}
        <Suspense
          fallback={
            <div role="status" aria-label="Carregando conteúdo" className="space-y-6">
              <div className="skeleton h-24 rounded-2xl" />
              <div className="skeleton h-64 rounded-2xl" />
              <span className="sr-only">Carregando...</span>
            </div>
          }
        >
        <div key={activeTab} className="tab-panel space-y-6">
        {/* Tab 1: Dashboard (Live 30-min Timeline + Reminder + Charts) */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Smart Reminder / Countdown Ticker */}
            <NextCountReminderBanner
              todayCounts={todayCounts}
              settings={settings}
              onOpenQuickCount={(slot) => handleOpenSlotToCount(slot)}
            />

            {/* 30-Minute Slots Interactive Timeline */}
            <SlotTimeline30Min
              currentDate={todayKey}
              counts={occupancyCounts}
              settings={settings}
              staffList={staffList}
              onSelectSlotToCount={(slot, existing) => handleOpenSlotToCount(slot, todayKey, existing)}
            />

            {/* Live Occupancy Analytics & Peak Hour Curve */}
            {isManager && <OccupancyAnalyticsView
              counts={occupancyCounts}
              settings={settings}
            />}
          </div>
        )}

        {/* Tab 2: Interactive Excel Spreadsheet Matrix */}
        {activeTab === 'excel' && (
          <ExcelSheetView
            counts={occupancyCounts}
            settings={settings}
            staffList={staffList}
            onOpenCountModal={isManager ? handleOpenSlotToCount : undefined}
          />
        )}

        {/* Manager tools for professor access */}
        {activeTab === 'staff' && isManager && (
          <StaffManagementView
            staffList={staffList}
            onSaveStaff={handleSaveStaff}
            onDeleteStaff={handleDeleteStaff}
            onLinkAccount={handleLinkStaffAccount}
          />
        )}
        {activeTab === 'timeclock' && (
          <TimeClockView
            isManager={isManager}
            currentStaffId={profile?.staffId || professorUser?.id || ''}
            staffList={staffList}
            records={timeRecords}
            onRefresh={refreshTimeRecords}
            onPunch={handleTimePunch}
            onEdit={handleEditTimePunch}
          />
        )}
        </div>
        </Suspense>
      </main>

      {/* Elegant Dark Footer */}
      <footer className="border-t border-[#2a2a2a] bg-[#0d0d0d] px-4 sm:px-8 py-4 text-xs text-[#777]">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <div className="flex items-center gap-2">
              <span className={`status-dot ${isSupabaseConfigured ? 'status-dot--online' : ''}`} aria-hidden="true" />
              <span className="text-[11px] text-[#777] uppercase tracking-widest">
                {isSupabaseConfigured ? 'Supabase Conectado' : 'Modo Offline'}
              </span>
            </div>
            <span className="text-[11px] text-[#555] uppercase tracking-wider">{settings.condoName}</span>
          </div>

          <span className="text-[11px] text-[#555] uppercase tracking-widest">
            OG FITNESS • Contagem de alunos por horário
          </span>
        </div>
      </footer>

      {/* Mobile Floating Action Button for Quick Count */}
      {isManager && (
        <div className="fab-wrap fixed z-40 sm:hidden">
          <button
            type="button"
            onClick={() => handleOpenSlotToCount()}
            className="fab h-14 pl-4 pr-5 rounded-2xl bg-[#00F201] hover:bg-[#00cc01] text-black flex items-center gap-2 border border-[#00F201]/40 font-bold active:scale-95 transition-all"
            aria-label="Nova contagem de alunos"
          >
            <Plus className="w-6 h-6" aria-hidden="true" />
            <span className="text-sm">Contagem</span>
          </button>
        </div>
      )}

      {/* Modals */}
      {isQuickCountOpen && (
        <Suspense fallback={null}>
          <OccupancyQuickCounter
            isOpen={isQuickCountOpen}
            onClose={() => {
              setIsQuickCountOpen(false);
              setEditingRecord(null);
            }}
            onSaveCount={handleSaveCount}
            settings={settings}
            staffList={staffList}
            currentStaffId={isManager ? undefined : profile?.staffId ?? undefined}
            initialSlot={targetSlot}
            initialDate={targetDate}
            existingRecord={editingRecord}
          />
        </Suspense>
      )}

      {isManager && isSettingsOpen && (
        <Suspense fallback={null}>
          <SettingsModal
            isOpen={isSettingsOpen}
            onClose={() => setIsSettingsOpen(false)}
            settings={settings}
            onSaveSettings={handleSaveSettings}
          />
        </Suspense>
      )}
    </div>
  );
}
