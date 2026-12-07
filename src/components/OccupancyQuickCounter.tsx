import React, { useId, useState, useEffect } from 'react';
import { 
  Users, 
  Plus, 
  Minus, 
  Check, 
  X, 
  Dumbbell, 
  Clock, 
  UserCheck, 
  AlertCircle,
  LoaderCircle
} from 'lucide-react';
import { OccupancyCount, GymSettings, StaffMember } from '../types';
import { getClosest30MinSlot, formatDateKey, generateTimeSlots } from '../utils/timeUtils';
import { soundEffects } from '../utils/audioAlert';
import { AlertBanner, Modal } from './ui';

interface OccupancyQuickCounterProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveCount: (count: OccupancyCount) => Promise<void>;
  settings: GymSettings;
  staffList: StaffMember[];
  currentStaffId?: string;
  initialSlot?: string;
  initialDate?: string;
  existingRecord?: OccupancyCount | null;
}

const FIELD_LABEL = 'mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#777]';
const FIELD_CONTROL =
  'w-full min-h-10 bg-[#141414] border border-[#2a2a2a] rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-[#00F201] focus:ring-2 focus:ring-[#00F201]/20 disabled:opacity-60';
const STEP_BUTTON =
  'grid size-12 shrink-0 place-items-center rounded-xl border bg-[#1a1a1a] active:scale-95 transition-all disabled:opacity-40';
const JUMP_BUTTON =
  'min-h-11 min-w-12 rounded-xl bg-[#1a1a1a] hover:bg-[#222] px-3 text-sm font-mono border active:scale-95 transition-all';

export const OccupancyQuickCounter: React.FC<OccupancyQuickCounterProps> = ({
  isOpen,
  onClose,
  onSaveCount,
  settings,
  staffList,
  currentStaffId,
  initialSlot,
  initialDate,
  existingRecord,
}) => {
  const [selectedDate, setSelectedDate] = useState(initialDate || formatDateKey(new Date()));
  const [selectedSlot, setSelectedSlot] = useState(initialSlot || getClosest30MinSlot());
  const [selectedStaffId, setSelectedStaffId] = useState(staffList[0]?.id || '');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [notes, setNotes] = useState('');

  const [totalCount, setTotalCount] = useState(0);
  const uid = useId();

  // Sync with existing record if editing
  useEffect(() => {
    if (existingRecord) {
      setSelectedDate(existingRecord.date);
      setSelectedSlot(existingRecord.timeSlot);
      setSelectedStaffId(existingRecord.loggedByStaffId || staffList[0]?.id || '');
      setNotes(existingRecord.notes || '');
      setTotalCount(existingRecord.count);
    } else {
      setSelectedDate(initialDate || formatDateKey(new Date()));
      setSelectedSlot(initialSlot || getClosest30MinSlot());
      setNotes('');
      setTotalCount(0);
    }
  }, [existingRecord, initialSlot, initialDate, staffList]);

  if (!isOpen) return null;

  const occupancyPercentage = Math.round((totalCount / settings.maxCapacity) * 100);
  const isOverCapacity = totalCount >= settings.maxCapacity;
  const isWarning = totalCount >= settings.warningCapacity;

  const timeSlots = generateTimeSlots(settings.openingTime, settings.closingTime);
  const selectedStaff = staffList.find((s) => s.id === (currentStaffId ?? selectedStaffId)) || staffList[0];

  const titleId = `${uid}-title`;
  const field = (name: string) => `${uid}-${name}`;

  const handleQuickAdd = (amount: number) => {
    setTotalCount((prev) => Math.max(0, prev + amount));
  };

  const handleSave = async () => {
    if (isSaving) return;
    let status: OccupancyCount['status'] = 'normal';
    if (totalCount >= settings.maxCapacity) status = 'lotado';
    else if (totalCount >= settings.warningCapacity) status = 'alerta';

    const countRecord: OccupancyCount = {
      id: existingRecord?.id || `occ-${selectedDate}-${selectedSlot.replace(':', '')}-${Date.now().toString().slice(-4)}`,
      date: selectedDate,
      timeSlot: selectedSlot,
      timestamp: new Date(`${selectedDate}T${selectedSlot}:00`).getTime() || Date.now(),
      count: totalCount,
      maxCapacity: settings.maxCapacity,
      breakdown: existingRecord?.count === totalCount && existingRecord.breakdown
        ? existingRecord.breakdown
        : { musculacao: totalCount, cardio: 0, funcional: 0, outros: 0 },
      loggedByStaffId: selectedStaff?.id || 'unknown',
      loggedByStaffName: selectedStaff?.name || 'Professor',
      notes: notes.trim(),
      status,
    };

    setIsSaving(true);
    setSaveError(null);
    try {
      await onSaveCount(countRecord);
      if (settings.soundAlertEnabled) soundEffects.playSuccessSound();
      onClose();
    } catch (reason) {
      setSaveError(reason instanceof Error ? reason.message : 'Não foi possível salvar a contagem. Tente novamente.');
    } finally {
      setIsSaving(false);
    }
  };

  const countColor = isOverCapacity ? 'text-[#ff4444]' : isWarning ? 'text-[#ffb700]' : 'text-white';
  const barColor = isOverCapacity ? 'bg-[#ff4444]' : isWarning ? 'bg-[#ffb700]' : 'bg-[#00F201]';

  return (
    <Modal labelledBy={titleId} onClose={onClose} className="w-full max-w-lg">
      <div className="bg-[#141414] border border-[#2a2a2a] rounded-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90dvh]">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 bg-[#0d0d0d] border-b border-[#2a2a2a] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#00F201]/10 text-[#00F201] border border-[#00F201]/20 flex items-center justify-center">
              <Users className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id={titleId} className="text-base sm:text-lg font-bold text-white leading-tight">
                {existingRecord ? 'Editar Contagem de Alunos' : 'Nova Contagem de Alunos'}
              </h2>
              <p className="text-xs text-[#777]">
                {settings.gymName} • {settings.condoName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="grid size-10 place-items-center text-[#777] hover:text-white rounded-lg hover:bg-[#1a1a1a] transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-3 sm:p-5 overflow-y-auto space-y-3 sm:space-y-4 text-[#e0e0e0] text-sm">
        {/* Time and interval picker */}
          <div className="grid grid-cols-2 items-start gap-2 sm:gap-3 bg-[#0d0d0d] p-2.5 sm:p-3.5 rounded-xl border border-[#2a2a2a]">
            <div>
              <label htmlFor={field('date')} className={`${FIELD_LABEL} min-h-7 sm:min-h-5`}>
                Data do Registro
              </label>
              <input
                id={field('date')}
                type="date"
                value={selectedDate}
                disabled={Boolean(existingRecord) || isSaving}
                onChange={(e) => setSelectedDate(e.target.value)}
                className={`${FIELD_CONTROL} font-mono`}
              />
            </div>
            <div>
              <label htmlFor={field('slot')} className={`${FIELD_LABEL} min-h-7 sm:min-h-5`}>
                <Clock className="w-3 h-3 text-[#00F201]" aria-hidden="true" />
                Horário da Contagem
              </label>
              <select
                id={field('slot')}
                value={selectedSlot}
                disabled={Boolean(existingRecord) || isSaving}
                onChange={(e) => setSelectedSlot(e.target.value)}
                className={`${FIELD_CONTROL} font-mono font-bold`}
              >
                {timeSlots.map((slot) => (
                  <option key={slot} value={slot} className="bg-[#141414] text-white">
                    {slot} {slot === getClosest30MinSlot() ? '(Horário Atual)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Big Occupancy Display */}
          <div className="text-center bg-[#0d0d0d] p-3 sm:p-5 rounded-xl border border-[#2a2a2a] relative overflow-hidden">
            <div className="flex items-center justify-center gap-2 font-semibold text-white">
              <Dumbbell className="size-4 text-[#00F201]" aria-hidden="true" />
              Musculação
            </div>
            <p className="mt-1 text-xs text-[#777]">Total de alunos presentes em toda a academia</p>

            <div className="flex items-center justify-center gap-1.5 sm:gap-3 my-3 sm:my-4" role="group" aria-label="Ajustar quantidade de alunos">
              <button
                type="button"
                onClick={() => handleQuickAdd(-5)}
                className={`${JUMP_BUTTON} text-[#ccc] border-[#333]`}
                title="Subtrair 5"
                aria-label="Subtrair cinco alunos"
              >
                -5
              </button>
              <button
                type="button"
                onClick={() => handleQuickAdd(-1)}
                disabled={totalCount === 0}
                className={`${STEP_BUTTON} border-[#333] text-[#ccc]`}
                aria-label="Subtrair um aluno"
              >
                <Minus className="size-5" aria-hidden="true" />
              </button>
              <output
                aria-live="polite"
                aria-label="Alunos contados"
                className={`count-display min-w-[3ch] text-4xl sm:text-5xl font-bold ${countColor} transition-colors`}
              >
                {totalCount}
              </output>
              <button
                type="button"
                onClick={() => handleQuickAdd(1)}
                className={`${STEP_BUTTON} border-[#00F201]/30 text-[#00F201]`}
                aria-label="Adicionar um aluno"
              >
                <Plus className="size-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => handleQuickAdd(5)}
                className={`${JUMP_BUTTON} text-[#00F201] border-[#00F201]/30`}
                title="Adicionar 5"
                aria-label="Adicionar cinco alunos"
              >
                +5
              </button>
            </div>

            {/* Capacity Progress Bar */}
            <div className="max-w-xs mx-auto space-y-1">
              <div className="flex justify-between text-[11px] text-[#777]">
                <span>Lotação: {occupancyPercentage}%</span>
                <span>Máx: {settings.maxCapacity} alunos</span>
              </div>
              <div
                className="h-2 w-full bg-[#1a1a1a] rounded-full overflow-hidden"
                role="progressbar"
                aria-valuenow={Math.min(100, occupancyPercentage)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Lotação da academia"
              >
                <div
                  className={`h-full transition-all duration-300 ${barColor}`}
                  style={{ width: `${Math.min(100, occupancyPercentage)}%` }}
                />
              </div>
              {isOverCapacity ? (
                <div className="flex items-center justify-center gap-1 text-[11px] text-[#ff4444] font-semibold pt-1">
                  <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Capacidade máxima atingida ou excedida!</span>
                </div>
              ) : isWarning ? (
                <div className="flex items-center justify-center gap-1 text-[11px] text-[#ffb700] font-semibold pt-1">
                  <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Atenção: perto da capacidade máxima.</span>
                </div>
              ) : null}
            </div>
          </div>

          {/* Instructor in charge & Note */}
          <div className="grid grid-cols-1 min-[600px]:grid-cols-2 gap-3 pt-1">
            <div>
              <label htmlFor={field('staff')} className={`${FIELD_LABEL} min-h-7 leading-tight`}>
                <UserCheck className="w-3 h-3 text-[#E2E8F0]" aria-hidden="true" />
                Professor Responsável
              </label>
              <select
                id={field('staff')}
                value={currentStaffId ?? selectedStaffId}
                disabled={Boolean(currentStaffId)}
                onChange={(e) => setSelectedStaffId(e.target.value)}
                className={`${FIELD_CONTROL} bg-[#0d0d0d]`}
              >
                {staffList.map((staff) => (
                  <option key={staff.id} value={staff.id} className="bg-[#141414] text-white">
                    {staff.name} ({staff.role})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor={field('notes')} className={`${FIELD_LABEL} min-h-7 leading-tight`}>
                Observações / Ocorrências
              </label>
              <input
                id={field('notes')}
                type="text"
                placeholder="Ex: Aula com personal, manutenção de bike..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className={`${FIELD_CONTROL} bg-[#0d0d0d] placeholder-[#555]`}
              />
            </div>
          </div>

          {saveError && <AlertBanner>{saveError}</AlertBanner>}
        </div>

        {/* Modal Footer */}
        <div className="grid grid-cols-2 items-center gap-2 p-3 sm:gap-3 sm:p-4 bg-[#0d0d0d] border-t border-[#2a2a2a]">
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-10 w-full items-center justify-center rounded-lg border border-[#333] px-3 py-1.5 text-xs font-semibold text-[#aaa] transition-colors hover:border-[#555] hover:bg-[#1a1a1a] hover:text-white sm:text-sm"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving || !selectedDate || !selectedSlot}
            className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-[#00F201] px-2 py-1.5 text-xs font-bold text-black shadow-md shadow-[#00F201]/20 transition-all hover:bg-[#00cc01] active:scale-[0.98] disabled:opacity-50 sm:px-4 sm:text-sm"
            id="btn-save-occupancy-count"
          >
            {isSaving ? <LoaderCircle className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Check className="w-4 h-4" aria-hidden="true" />}
            <span>{isSaving ? 'Salvando...' : 'Salvar Contagem'}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};
