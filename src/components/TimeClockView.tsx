import React, { useEffect, useMemo, useState } from 'react';
import { CalendarClock, Check, Download, LogIn, LogOut, Pencil, RefreshCw, X } from 'lucide-react';
import type { StaffMember, TimeRecord } from '../types';
import { exportMonthlyHoursCSV } from '../utils/exportExcel';

interface TimeClockViewProps {
  isManager: boolean;
  currentStaffId: string;
  staffList: StaffMember[];
  records: TimeRecord[];
  onRefresh: () => Promise<void>;
  onPunch: (staffId: string, type: TimeRecord['type']) => Promise<void>;
  onEdit: (recordId: string, timestamp: number) => Promise<void>;
}

const monthKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
const formatDuration = (minutes: number) => `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}min`;

function summarize(records: TimeRecord[], month?: string) {
  const sorted = records.filter((record) => !month || record.date.startsWith(month)).sort((a, b) => a.timestamp - b.timestamp);
  let minutes = 0;
  let pending: TimeRecord | undefined;
  for (const record of sorted) {
    if (record.type === 'ENTRADA') pending = record;
    else if (pending) {
      minutes += Math.max(0, Math.floor((record.timestamp - pending.timestamp) / 60_000));
      pending = undefined;
    }
  }
  return { minutes, pending };
}

export const TimeClockView: React.FC<TimeClockViewProps> = ({ isManager, currentStaffId, staffList, records, onRefresh, onPunch, onEdit }) => {
  const [month, setMonth] = useState(monthKey(new Date()));
  const [selectedStaff, setSelectedStaff] = useState(currentStaffId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const person = staffList.find((staff) => staff.id === (isManager ? selectedStaff : currentStaffId));
  const ownRecords = records.filter((record) => record.staffId === currentStaffId).sort((a, b) => b.timestamp - a.timestamp);
  const ownState = summarize(ownRecords);

  useEffect(() => { void onRefresh().catch((reason) => setError(reason instanceof Error ? reason.message : 'Não foi possível carregar os pontos.')); }, []);

  const totals = useMemo(() => staffList.map((staff) => ({ staff, ...summarize(records.filter((record) => record.staffId === staff.id), month) })), [records, staffList, month]);

  const submit = async (type: TimeRecord['type']) => {
    setBusy(true); setError(null);
    try { await onPunch(isManager ? selectedStaff : currentStaffId, type); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Não foi possível registrar o ponto.'); }
    finally { setBusy(false); }
  };

  const beginEdit = (record: TimeRecord) => {
    const localDate = new Date(record.timestamp - new Date(record.timestamp).getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
    setEditingId(record.id);
    setEditValue(localDate);
    setError(null);
  };

  const saveEdit = async (recordId: string) => {
    const timestamp = new Date(editValue).getTime();
    if (!Number.isFinite(timestamp)) { setError('Informe uma data e horário válidos.'); return; }
    setBusy(true); setError(null);
    try { await onEdit(recordId, timestamp); setEditingId(null); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Não foi possível atualizar o ponto.'); }
    finally { setBusy(false); }
  };

  return <div className="space-y-5">
    <section className="rounded-2xl border border-[#2a2a2a] bg-[#141414] p-5 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-[#00F201]/10 p-2.5 text-[#00F201]"><CalendarClock className="size-5" /></div>
        <div><h2 className="text-lg font-bold text-white">Ponto e horas trabalhadas</h2><p className="text-xs text-[#999]">Registro de entrada e saída, sem cálculo salarial.</p></div>
      </div>
      <button type="button" onClick={() => void onRefresh().catch((reason) => setError(reason instanceof Error ? reason.message : 'Falha ao atualizar.'))} className="inline-flex items-center gap-2 rounded-lg border border-[#333] px-3 py-2 text-sm text-[#ddd]"><RefreshCw className="size-4" />Atualizar</button>
    </section>

    {error && <p role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}

    {!isManager && <section className="rounded-2xl border border-[#2a2a2a] bg-[#141414] p-5 space-y-4">
      <div><h3 className="font-semibold text-white">Olá, {person?.name || 'professor(a)'}</h3><p className="text-sm text-[#999]">Registre a entrada ao iniciar e a saída ao encerrar o expediente.</p></div>
      <div className="flex flex-wrap gap-3">
        <button type="button" disabled={busy || Boolean(ownState.pending)} onClick={() => void submit('ENTRADA')} className="inline-flex items-center gap-2 rounded-xl bg-[#00F201] px-5 py-3 font-semibold text-black disabled:opacity-40"><LogIn className="size-4"/>Registrar entrada</button>
        <button type="button" disabled={busy || !ownState.pending} onClick={() => void submit('SAIDA')} className="inline-flex items-center gap-2 rounded-xl border border-[#555] px-5 py-3 font-semibold text-white disabled:opacity-40"><LogOut className="size-4"/>Registrar saída</button>
      </div>
      <p className="text-sm text-[#aaa]">{ownState.pending ? `Entrada registrada às ${new Date(ownState.pending.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}; falta registrar a saída.` : 'Nenhuma entrada pendente.'}</p>
    </section>}

    {isManager ? <>
      <section className="rounded-2xl border border-[#2a2a2a] bg-[#141414] p-4 flex flex-wrap items-end justify-between gap-3">
        <label className="grid gap-1 text-xs text-[#999]">Mês do relatório<input type="month" value={month} onChange={(event) => setMonth(event.target.value)} className="rounded-lg border border-[#333] bg-[#0d0d0d] px-3 py-2 text-sm text-white" /></label>
        <button type="button" onClick={() => exportMonthlyHoursCSV(records, staffList, month)} className="inline-flex items-center gap-2 rounded-lg bg-[#00F201] px-4 py-2.5 text-sm font-semibold text-black"><Download className="size-4"/>Baixar relatório Excel</button>
      </section>
      <section className="overflow-hidden rounded-2xl border border-[#2a2a2a] bg-[#141414]">
        <div className="border-b border-[#2a2a2a] px-4 py-3"><h3 className="font-semibold text-white">Total mensal por professor</h3><p className="text-xs text-[#999]">Horas: minutos pareados entre entrada e saída. Entradas sem saída ficam pendentes.</p></div>
        <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-[#0d0d0d] text-xs uppercase text-[#888]"><tr><th className="px-4 py-3">Professor</th><th className="px-4 py-3">Horas no mês</th><th className="px-4 py-3">Situação</th></tr></thead><tbody className="divide-y divide-[#292929]">{totals.map(({ staff, minutes, pending }) => <tr key={staff.id}><td className="px-4 py-3 font-medium text-white">{staff.name}</td><td className="px-4 py-3 font-mono text-[#00F201]">{formatDuration(minutes)}</td><td className="px-4 py-3 text-xs text-[#aaa]">{pending ? `Entrada pendente desde ${new Date(pending.timestamp).toLocaleString('pt-BR')}` : 'Fechado'}</td></tr>)}</tbody></table></div>
      </section>
      <section className="rounded-2xl border border-[#2a2a2a] bg-[#141414] p-4 space-y-3">
        <label className="grid max-w-sm gap-1 text-xs text-[#999]">Professor para correção de ponto<select value={selectedStaff} onChange={(event) => setSelectedStaff(event.target.value)} className="rounded-lg border border-[#333] bg-[#0d0d0d] px-3 py-2 text-sm text-white">{staffList.map((staff) => <option key={staff.id} value={staff.id}>{staff.name}</option>)}</select></label>
        <div className="flex gap-2"><button type="button" disabled={busy || Boolean(summarize(records.filter((record) => record.staffId === selectedStaff)).pending)} onClick={() => void submit('ENTRADA')} className="rounded-lg border border-[#444] px-3 py-2 text-sm text-white disabled:opacity-40">Inserir entrada agora</button><button type="button" disabled={busy || !summarize(records.filter((record) => record.staffId === selectedStaff)).pending} onClick={() => void submit('SAIDA')} className="rounded-lg border border-[#444] px-3 py-2 text-sm text-white disabled:opacity-40">Inserir saída agora</button></div>
      </section>
    </> : <section className="overflow-hidden rounded-2xl border border-[#2a2a2a] bg-[#141414]"><header className="border-b border-[#2a2a2a] px-4 py-3"><h3 className="font-semibold text-white">Meus registros recentes</h3><p className="mt-1 text-xs text-[#999]">Você pode corrigir a data e o horário de cada marcação.</p></header><div className="divide-y divide-[#292929]">{ownRecords.slice(0, 30).map((record) => <div key={record.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"><span className="text-[#bbb]">{new Date(record.timestamp).toLocaleDateString('pt-BR')}</span><span className={record.type === 'ENTRADA' ? 'text-[#00F201]' : 'text-white'}>{record.type === 'ENTRADA' ? 'Entrada' : 'Saída'}</span>{editingId === record.id ? <div className="flex flex-wrap items-center gap-2"><input aria-label={`Novo horário para ${record.type === 'ENTRADA' ? 'entrada' : 'saída'}`} type="datetime-local" value={editValue} onChange={(event) => setEditValue(event.target.value)} className="rounded-lg border border-[#444] bg-[#0d0d0d] px-2 py-1.5 font-mono text-xs text-white"/><button type="button" disabled={busy} onClick={() => void saveEdit(record.id)} className="rounded-lg bg-[#00F201] p-2 text-black disabled:opacity-50" aria-label="Salvar horário"><Check className="size-4"/></button><button type="button" onClick={() => setEditingId(null)} className="rounded-lg border border-[#444] p-2 text-white" aria-label="Cancelar edição"><X className="size-4"/></button></div> : <><span className="font-mono text-white">{record.time.slice(0, 5)}</span><button type="button" onClick={() => beginEdit(record)} className="inline-flex items-center gap-1 rounded-lg border border-[#444] px-2.5 py-1.5 text-xs text-[#ddd] hover:border-[#00F201]/50 hover:text-[#00F201]"><Pencil className="size-3.5"/>Editar horário</button></>}</div>)}</div></section>}
  </div>;
};
