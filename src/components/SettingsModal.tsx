import React, { useId, useState } from 'react';
import { 
  Settings as SettingsIcon, 
  X, 
  Save, 
  Volume2, 
  Building, 
  Users, 
  Clock, 
  LoaderCircle
} from 'lucide-react';
import { GymSettings } from '../types';
import { soundEffects } from '../utils/audioAlert';
import { AlertBanner, Modal } from './ui';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: GymSettings;
  onSaveSettings: (settings: GymSettings) => Promise<void>;
}

const INPUT_CLASS =
  'h-10 w-full min-w-0 bg-[#141414] border border-[#2a2a2a] rounded-lg px-3 py-2 text-white text-sm focus:border-[#00F201] focus:ring-2 focus:ring-[#00F201]/20 focus:outline-none';
const LABEL_CLASS = 'block text-[#999] font-medium mb-1';

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSaveSettings,
}) => {
  const [formData, setFormData] = useState<GymSettings>({ ...settings });
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const uid = useId();

  if (!isOpen) return null;

  const titleId = `${uid}-title`;
  const field = (name: string) => `${uid}-${name}`;
  const thresholdsInvalid = formData.warningCapacity > formData.maxCapacity;

  const handleTestSound = () => {
    soundEffects.playReminderChime();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (thresholdsInvalid) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      await onSaveSettings(formData);
      onClose();
    } catch (reason) {
      setSaveError(reason instanceof Error ? reason.message : 'Não foi possível salvar as configurações.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal labelledBy={titleId} onClose={onClose} className="w-full max-w-lg">
      <div className="bg-[#141414] border border-[#2a2a2a] rounded-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-[#0d0d0d] border-b border-[#2a2a2a] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[#00F201]/10 text-[#00F201] border border-[#00F201]/20">
              <SettingsIcon className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id={titleId} className="text-base sm:text-lg font-bold text-white leading-tight">
                Configurações da Academia
              </h2>
              <p className="text-xs text-[#777]">Personalize os parâmetros do condomínio e alertas</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configurações"
            className="grid size-10 place-items-center text-[#777] hover:text-white rounded-lg hover:bg-[#1a1a1a] transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body + footer: o rodapé fica sempre visível */}
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col text-xs text-[#e0e0e0]">
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            {/* Condominium & Gym Info */}
            <fieldset className="min-w-0 space-y-3 bg-[#0d0d0d] p-3.5 rounded-xl border border-[#2a2a2a]">
              <legend className="sr-only">Identificação do condomínio</legend>
              <div className="text-xs font-semibold text-[#00F201] flex items-center gap-1.5 uppercase tracking-wider" aria-hidden="true">
                <Building className="w-3.5 h-3.5" />
                <span>Identificação do Condomínio</span>
              </div>

              <div>
                <label htmlFor={field('condo')} className={LABEL_CLASS}>Nome do Condomínio</label>
                <input
                  id={field('condo')}
                  type="text"
                  required
                  value={formData.condoName}
                  onChange={(e) => setFormData({ ...formData, condoName: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor={field('gym')} className={LABEL_CLASS}>Nome do Espaço / Academia</label>
                <input
                  id={field('gym')}
                  type="text"
                  required
                  value={formData.gymName}
                  onChange={(e) => setFormData({ ...formData, gymName: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor={field('address')} className={LABEL_CLASS}>Localização no Condomínio</label>
                <input
                  id={field('address')}
                  type="text"
                  value={formData.unitAddress}
                  onChange={(e) => setFormData({ ...formData, unitAddress: e.target.value })}
                  className={INPUT_CLASS}
                />
              </div>
            </fieldset>

            {/* Capacity Settings */}
            <fieldset className="min-w-0 space-y-3 bg-[#0d0d0d] p-3.5 rounded-xl border border-[#2a2a2a]">
              <legend className="sr-only">Capacidade e limites de alunos</legend>
              <div className="text-xs font-semibold text-[#00F201] flex items-center gap-1.5 uppercase tracking-wider" aria-hidden="true">
                <Users className="w-3.5 h-3.5" />
                <span>Capacidade e Limites de Alunos</span>
              </div>

              <div className="grid grid-cols-2 items-end gap-3">
                <div>
                  <label htmlFor={field('max')} className={LABEL_CLASS}>Capacidade Máxima</label>
                  <input
                    id={field('max')}
                    type="number"
                    inputMode="numeric"
                    min="5"
                    max="300"
                    required
                    value={formData.maxCapacity}
                    onChange={(e) => setFormData({ ...formData, maxCapacity: Number(e.target.value) })}
                    className={`${INPUT_CLASS} font-mono font-bold`}
                  />
                </div>

                <div>
                  <label htmlFor={field('warn')} className={LABEL_CLASS}>Alerta de Atenção (Alunos)</label>
                  <input
                    id={field('warn')}
                    type="number"
                    inputMode="numeric"
                    min="5"
                    max="300"
                    required
                    aria-invalid={thresholdsInvalid}
                    aria-describedby={thresholdsInvalid ? field('warn-error') : undefined}
                    value={formData.warningCapacity}
                    onChange={(e) => setFormData({ ...formData, warningCapacity: Number(e.target.value) })}
                    className={`${INPUT_CLASS} font-mono font-bold`}
                  />
                </div>
              </div>
              {thresholdsInvalid && (
                <p id={field('warn-error')} className="text-[11px] text-[#ff7777]">
                  O alerta de atenção não pode ser maior que a capacidade máxima.
                </p>
              )}
            </fieldset>

            {/* Operating Hours */}
            <fieldset className="min-w-0 space-y-3 bg-[#0d0d0d] p-3.5 rounded-xl border border-[#2a2a2a]">
              <legend className="sr-only">Horário de funcionamento</legend>
              <div className="text-xs font-semibold text-[#00F201] flex items-center gap-1.5 uppercase tracking-wider" aria-hidden="true">
                <Clock className="w-3.5 h-3.5" />
                <span>Horário de Funcionamento (Grade de 30min)</span>
              </div>

              <div className="grid grid-cols-2 items-end gap-3">
                <div>
                  <label htmlFor={field('open')} className={LABEL_CLASS}>Abertura da Academia</label>
                  <input
                    id={field('open')}
                    type="time"
                    required
                    value={formData.openingTime}
                    onChange={(e) => setFormData({ ...formData, openingTime: e.target.value })}
                    className={`${INPUT_CLASS} font-mono`}
                  />
                </div>

                <div>
                  <label htmlFor={field('close')} className={LABEL_CLASS}>Fechamento da Academia</label>
                  <input
                    id={field('close')}
                    type="time"
                    required
                    value={formData.closingTime}
                    onChange={(e) => setFormData({ ...formData, closingTime: e.target.value })}
                    className={`${INPUT_CLASS} font-mono`}
                  />
                </div>
              </div>
            </fieldset>

            {/* Alert Sounds */}
            <div className="space-y-3 bg-[#0d0d0d] p-3.5 rounded-xl border border-[#2a2a2a]">
              <div className="text-xs font-semibold text-[#E2E8F0] flex items-center gap-1.5 uppercase tracking-wider">
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Alarme Sonoro de Contagem</span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <div id={field('sound-label')} className="font-semibold text-white text-sm">Alerta Sonoro a Cada 30 Minutos</div>
                  <div id={field('sound-hint')} className="text-[11px] text-[#777]">Toca um sinal agradável para lembrar o professor</div>
                </div>
                <label className="relative inline-flex shrink-0 items-center cursor-pointer">
                  <input
                    type="checkbox"
                    role="switch"
                    checked={formData.soundAlertEnabled}
                    aria-labelledby={field('sound-label')}
                    aria-describedby={field('sound-hint')}
                    onChange={(e) => setFormData({ ...formData, soundAlertEnabled: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-[#1a1a1a] border border-[#333] rounded-full peer peer-focus-visible:ring-2 peer-focus-visible:ring-[#00F201] peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-[#0d0d0d] peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-[#333] after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#00F201]"></div>
                </label>
              </div>

              <button
                type="button"
                onClick={handleTestSound}
                className="flex min-h-10 items-center gap-1.5 px-3 py-1.5 bg-[#1a1a1a] hover:bg-[#252525] text-[#e0e0e0] rounded-lg text-xs font-semibold border border-[#333] transition-colors"
              >
                <Volume2 className="w-3.5 h-3.5 text-[#00F201]" aria-hidden="true" />
                <span>Testar Som do Alarme</span>
              </button>
            </div>

            {saveError && <AlertBanner>{saveError}</AlertBanner>}
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-2 border-t border-[#2a2a2a] bg-[#0d0d0d] p-3 sm:p-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-10 px-4 py-2 text-sm text-[#777] hover:text-white rounded-lg hover:bg-[#1a1a1a] transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving || thresholdsInvalid}
              className="flex min-h-10 items-center gap-1.5 px-5 py-2 bg-[#00F201] hover:bg-[#00cc01] disabled:opacity-50 text-black text-sm font-bold rounded-lg shadow-md shadow-[#00F201]/20 transition-all active:scale-95"
            >
              {isSaving ? <LoaderCircle className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Save className="w-4 h-4" aria-hidden="true" />}
              <span>{isSaving ? 'Salvando...' : 'Salvar alterações'}</span>
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
};
