import React, { useState } from 'react';
import { Edit2, Link2, Mail, Phone, ShieldCheck, Trash2, UserPlus, X } from 'lucide-react';
import { StaffMember } from '../types';

interface StaffManagementViewProps {
  staffList: StaffMember[];
  onSaveStaff: (staff: StaffMember) => Promise<void>;
  onDeleteStaff: (id: string) => Promise<void>;
  onLinkAccount: (staff: StaffMember) => Promise<void>;
}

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
    try {
      await onSaveStaff({
        ...editingStaff,
        id: editingStaff?.id ?? crypto.randomUUID(), active: editingStaff?.active ?? true,
        name: name.trim(), username: cleanUsername, pin: cleanPin || undefined, role: 'Professor',
        email: derivedEmail, phone: phone.trim() || undefined, color,
      });
      setIsModalOpen(false);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Não foi possível salvar o professor.'); }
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

  return <div className="space-y-5">
    <section className="rounded-2xl border border-[#2a2a2a] bg-[#141414] p-5 flex flex-wrap items-center justify-between gap-4">
      <div><h2 className="flex items-center gap-2 text-lg font-bold text-white"><ShieldCheck className="h-5 w-5 text-[#00F201]" /> Acessos dos professores</h2><p className="mt-1 text-xs text-[#888]">Gerencie quem pode entrar e registrar a contagem de alunos.</p></div>
      <button onClick={openAdd} className="flex items-center gap-2 rounded-xl bg-[#00F201] px-4 py-2 text-xs font-bold text-black"><UserPlus className="h-4 w-4" /> Cadastrar professor</button>
    </section>
    {error && !isModalOpen && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {staffList.map((staff) => <article key={staff.id} className="rounded-2xl border border-[#2a2a2a] bg-[#141414] p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl font-bold text-black" style={{ backgroundColor: staff.color }}>{staff.name.charAt(0)}</div><div><h3 className="font-semibold text-white">{staff.name}</h3><p className="text-xs text-[#888]">@{staff.username || 'sem-usuario'}</p></div></div>
          <div className="flex gap-1"><button onClick={() => openEdit(staff)} title="Editar professor" className="rounded-lg p-2 text-[#aaa] hover:bg-[#222] hover:text-white"><Edit2 className="h-4 w-4" /></button><button onClick={() => void handleDelete(staff)} disabled={busyId !== null} title="Excluir acesso" className="rounded-lg p-2 text-[#aaa] hover:bg-[#222] hover:text-red-400"><Trash2 className="h-4 w-4" /></button></div>
        </div>
        <div className="mt-4 space-y-2 border-t border-[#292929] pt-3 text-xs text-[#aaa]">
          {staff.email && <p className="flex items-center gap-2"><Mail className="h-3.5 w-3.5" />{staff.email}</p>}
          {staff.phone && <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5" />{staff.phone}</p>}
          {!staff.active && <p className="text-amber-400">Acesso desativado</p>}
          <div className="flex items-center justify-between pt-1"><span>{staff.hasLoginAccount ? 'Conta vinculada' : 'Login por usuário e PIN'}</span>{staff.email && !staff.hasLoginAccount && <button disabled={busyId === staff.id} onClick={() => void handleLink(staff)} className="flex items-center gap-1 font-semibold text-[#00F201] disabled:opacity-50"><Link2 className="h-3 w-3" /> Vincular conta</button>}</div>
        </div>
      </article>)}
      {staffList.length === 0 && <p className="col-span-full rounded-xl border border-dashed border-[#333] p-8 text-center text-sm text-[#888]">Nenhum professor cadastrado.</p>}
    </div>
    {isModalOpen && <div className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4"><form onSubmit={handleSave} className="staff-form-modal w-full max-w-lg space-y-4 rounded-2xl border border-[#333] bg-[#141414] p-5 text-sm text-[#ddd]">
      <div className="flex items-center justify-between"><h3 className="text-lg font-bold text-white">{editingStaff ? 'Editar professor' : 'Novo professor'}</h3><button type="button" onClick={() => setIsModalOpen(false)} aria-label="Fechar"><X className="h-5 w-5" /></button></div>
      <label className="block">Nome completo<input required value={name} onChange={e => setName(e.target.value)} className="mt-1 w-full rounded-lg border border-[#333] bg-[#0d0d0d] px-3 py-2" /></label>
      <div className="grid grid-cols-2 gap-3"><label>Usuário<input required value={username} onChange={e => setUsername(e.target.value.toLowerCase().replace(/\s+/g, ''))} className="mt-1 w-full rounded-lg border border-[#333] bg-[#0d0d0d] px-3 py-2" /></label><label>PIN (6 dígitos)<input type="password" inputMode="numeric" maxLength={6} required={!editingStaff} placeholder={editingStaff ? 'Vazio mantém o atual' : ''} value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} className="mt-1 w-full rounded-lg border border-[#333] bg-[#0d0d0d] px-3 py-2" /></label></div>
      <div className="grid grid-cols-2 gap-3"><label>E-mail<input type="email" value={email} onChange={e => setEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-[#333] bg-[#0d0d0d] px-3 py-2" /></label><label>Telefone<input value={phone} onChange={e => setPhone(e.target.value)} className="mt-1 w-full rounded-lg border border-[#333] bg-[#0d0d0d] px-3 py-2" /></label></div>
      <div><span className="block text-xs text-[#999]">Cor do perfil</span><div className="mt-2 flex gap-2">{['#00F201','#E2E8F0','#ffaa00','#8B5CF6','#EC4899','#06B6D4'].map(c => <button key={c} type="button" aria-label={'Selecionar cor ' + c} onClick={() => setColor(c)} className={'h-7 w-7 rounded-full ' + (color === c ? 'ring-2 ring-white' : '')} style={{ backgroundColor: c }} />)}</div></div>
      {error && <p role="alert" className="text-xs text-red-300">{error}</p>}
      <div className="flex justify-end gap-2"><button type="button" onClick={() => setIsModalOpen(false)} className="rounded-lg px-4 py-2 text-[#aaa]">Cancelar</button><button type="submit" className="rounded-lg bg-[#00F201] px-4 py-2 font-bold text-black">Salvar</button></div>
    </form></div>}
  </div>;
};
