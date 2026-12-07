import React, { useId, useState } from 'react';
import { Edit2, Link2, LoaderCircle, Mail, Phone, ShieldCheck, Trash2, UserPlus, X } from 'lucide-react';
import { StaffMember } from '../types';
import { AlertBanner, Modal } from './ui';

interface StaffManagementViewProps {
  staffList: StaffMember[];
  onSaveStaff: (staff: StaffMember) => Promise<void>;
  onDeleteStaff: (id: string) => Promise<void>;
  onLinkAccount: (staff: StaffMember) => Promise<void>;
}

const MODAL_INPUT =
  'mt-1 w-full min-h-10 rounded-lg border border-[#333] bg-[#0d0d0d] px-3 py-2 focus:border-[#00F201] focus:ring-2 focus:ring-[#00F201]/20 focus:outline-none';
const CARD_ICON_BUTTON =
  'grid size-10 place-items-center rounded-lg text-[#aaa] hover:bg-[#222] disabled:opacity-40';

export const StaffManagementView: React.FC<StaffManagementViewProps> = ({ staffList, onSaveStaff, onDeleteStaff, onLinkAccount }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [color, setColor] = useState('#10B981');
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const uid = useId();

  const openAdd = () => {
    setEditingStaff(null); setName(''); setUsername(''); setPin(''); setEmail(''); setPhone(''); setColor('#10B981'); setError(null); setIsModalOpen(true);
  };
  const openEdit = (staff: StaffMember) => {
    setEditingStaff(staff); setName(staff.name); setUsername(staff.username || ''); setPin(''); setEmail(staff.email || ''); setPhone(staff.phone || ''); setColor(staff.color); setError(null); setIsModalOpen(true);
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault(); setError(null);
    const cleanUsername = username.trim().toLowerCase() || name.trim().toLowerCase().replace(/\s+/g, '.');
    const cleanPin = pin.replace(/\D/g, '');
    if (!name.trim()) { setError('Informe o nome do professor.'); return; }
    if ((!editingStaff || cleanPin) && cleanPin.length !== 6) { setError('O PIN deve conter exatamente 6 números.'); return; }
    const derivedEmail = email.trim() || (editingStaff?.email ?? (cleanUsername + '@ogfitness.local'));
    setIsSaving(true);
    try {
      await onSaveStaff({
        ...editingStaff,
        id: editingStaff?.id ?? crypto.randomUUID(), active: editingStaff?.active ?? true,
        name: name.trim(), username: cleanUsername, pin: cleanPin || undefined, role: 'Professor',
        email: derivedEmail, phone: phone.trim() || undefined, color,
      });
      setIsModalOpen(false);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Não foi possível salvar o professor.'); }
    finally { setIsSaving(false); }
  };

  const handleDelete = async (staff: StaffMember) => {
    if (!confirm('Excluir o acesso de ' + staff.name + '?')) return;
    setError(null); setBusyId(staff.id);
    try { await onDeleteStaff(staff.id); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Não foi possível excluir o professor.'); }
    finally { setBusyId(null); }
  };

  const handleLink = async (staff: StaffMember) => {
    setError(null); setBusyId(staff.id);
    try { await onLinkAccount(staff); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Não foi possível vincular a conta.'); }
    finally { setBusyId(null); }
  };

  const field = (suffix: string) => `${uid}-${suffix}`;
  const titleId = field('title');

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-[#2a2a2a] bg-[#141414] p-5 flex flex-col items-stretch gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <ShieldCheck className="h-5 w-5 text-[#00F201]" aria-hidden="true" /> Acessos dos professores
          </h2>
          <p className="mt-1 text-xs text-[#888]">Gerencie quem pode entrar e registrar a contagem de alunos.</p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#00F201] px-4 py-2 text-xs font-bold text-black shadow-md shadow-[#00F201]/20 transition-all hover:bg-[#00cc01] active:scale-[0.99] lg:w-auto"
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" /> Cadastrar professor
        </button>
      </section>

      {error && !isModalOpen && <AlertBanner>{error}</AlertBanner>}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {staffList.map((staff) => (
          <article key={staff.id} className="dashboard-metric rounded-2xl border border-[#2a2a2a] bg-[#141414] p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-xl font-display text-lg font-bold text-black"
                  style={{ backgroundColor: staff.color }}
                  aria-hidden="true"
                >
                  {staff.name.charAt(0)}
                </div>
                <div className="min-w-0">
                  <h3 className="truncate font-semibold text-white">{staff.name}</h3>
                  <p className="truncate text-xs text-[#888]">@{staff.username || 'sem-usuario'}</p>
                </div>
              </div>
              <div className="flex shrink-0 gap-0.5">
                <button
                  type="button"
                  onClick={() => openEdit(staff)}
                  title="Editar professor"
                  aria-label={`Editar ${staff.name}`}
                  className={`${CARD_ICON_BUTTON} hover:text-white`}
                >
                  <Edit2 className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(staff)}
                  disabled={busyId !== null}
                  title="Excluir acesso"
                  aria-label={`Excluir acesso de ${staff.name}`}
                  className={`${CARD_ICON_BUTTON} hover:text-red-400`}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="mt-4 space-y-2 border-t border-[#292929] pt-3 text-xs text-[#aaa]">
              {staff.email && <p className="flex items-center gap-2 break-all"><Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{staff.email}</p>}
              {staff.phone && <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{staff.phone}</p>}
              {!staff.active && (
                <p className="inline-flex rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 font-semibold text-amber-400">
                  Acesso desativado
                </p>
              )}
              <div className="flex items-center justify-between gap-2 pt-1">
                <span>{staff.hasLoginAccount ? 'Conta vinculada' : 'Login por usuário e PIN'}</span>
                {staff.email && !staff.hasLoginAccount && (
                  <button
                    type="button"
                    disabled={busyId === staff.id}
                    onClick={() => void handleLink(staff)}
                    className="flex min-h-9 items-center gap-1 rounded-lg px-2 font-semibold text-[#00F201] hover:bg-[#00F201]/10 disabled:opacity-50"
                  >
                    {busyId === staff.id ? <LoaderCircle className="h-3 w-3 animate-spin" aria-hidden="true" /> : <Link2 className="h-3 w-3" aria-hidden="true" />}
                    Vincular conta
                  </button>
                )}
              </div>
            </div>
          </article>
        ))}
        {staffList.length === 0 && (
          <div className="col-span-full grid place-items-center gap-3 rounded-2xl border border-dashed border-[#333] bg-[#141414] px-6 py-12 text-center">
            <div className="grid size-12 place-items-center rounded-xl border border-[#2a2a2a] bg-[#1a1a1a] text-[#00F201]" aria-hidden="true">
              <UserPlus className="size-6" />
            </div>
            <div>
              <p className="font-semibold text-white">Nenhum professor cadastrado</p>
              <p className="mt-1 text-sm text-[#888]">Cadastre o primeiro professor para liberar o acesso por usuário e PIN.</p>
            </div>
          </div>
        )}
      </div>

      {isModalOpen && (
        <Modal labelledBy={titleId} onClose={() => setIsModalOpen(false)} className="w-full max-w-lg">
          <form onSubmit={handleSave} className="staff-form-modal w-full rounded-2xl border border-[#333] bg-[#141414] text-sm text-[#ddd] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#2a2a2a] px-4 py-2.5 sm:px-5">
              <h3 id={titleId} className="text-lg font-bold text-white">{editingStaff ? 'Editar professor' : 'Novo professor'}</h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Fechar"
                className="grid size-10 place-items-center rounded-lg text-[#aaa] hover:bg-[#1a1a1a] hover:text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-3 p-4 sm:space-y-3.5 sm:p-5">
            <div>
              <label htmlFor={field('name')}>Nome completo</label>
              <input id={field('name')} required value={name} onChange={e => setName(e.target.value)} className={MODAL_INPUT} />
            </div>

            <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
              <div>
                <label htmlFor={field('user')}>Usuário</label>
                <input id={field('user')} required autoCapitalize="none" value={username} onChange={e => setUsername(e.target.value.toLowerCase().replace(/\s+/g, ''))} className={MODAL_INPUT} />
              </div>
              <div>
                <label htmlFor={field('pin')}>PIN (6 dígitos)</label>
                <input
                  id={field('pin')}
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  required={!editingStaff}
                  placeholder={editingStaff ? 'Vazio mantém o atual' : ''}
                  value={pin}
                  onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className={`${MODAL_INPUT} font-mono tracking-widest`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
              <div>
                <label htmlFor={field('email')}>E-mail</label>
                <input id={field('email')} type="email" value={email} onChange={e => setEmail(e.target.value)} className={MODAL_INPUT} />
              </div>
              <div>
                <label htmlFor={field('phone')}>Telefone</label>
                <input id={field('phone')} type="tel" inputMode="tel" value={phone} onChange={e => setPhone(e.target.value)} className={MODAL_INPUT} />
              </div>
            </div>

            <div role="group" aria-labelledby={field('color')}>
              <span id={field('color')} className="block text-xs text-[#999]">Cor do perfil</span>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {['#00F201', '#E2E8F0', '#ffaa00', '#8B5CF6', '#EC4899', '#06B6D4'].map(c => (
                  <button
                    key={c}
                    type="button"
                    aria-label={'Selecionar cor ' + c}
                    aria-pressed={color === c}
                    onClick={() => setColor(c)}
                    className={'size-8 rounded-full transition-transform hover:scale-110 ' + (color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-[#141414]' : '')}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            {error && <AlertBanner>{error}</AlertBanner>}

            </div>

            <div className="flex justify-end gap-2 border-t border-[#2a2a2a] bg-[#111] px-4 py-2.5 sm:px-5">
              <button type="button" onClick={() => setIsModalOpen(false)} className="min-h-11 rounded-lg px-4 py-2 text-[#aaa] hover:bg-[#1a1a1a] hover:text-white">Cancelar</button>
              <button
                type="submit"
                disabled={isSaving}
                className="flex min-h-11 items-center gap-2 rounded-lg bg-[#00F201] px-5 py-2 font-bold text-black transition-all hover:bg-[#00cc01] active:scale-95 disabled:opacity-60"
              >
                {isSaving && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {isSaving ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
