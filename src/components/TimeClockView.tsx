import React, { useEffect, useId, useMemo, useState } from 'react';
import { CalendarClock, Check, Download, LoaderCircle, LogIn, LogOut, Pencil, RefreshCw, X } from 'lucide-react';
import type { StaffMember, TimeRecord } from '../types';
import { exportMonthlyHoursCSV } from '../utils/exportExcel';
import { summarizeWorkedTime } from '../utils/timeRecords';
import { AlertBanner } from './ui';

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
const formatClock = (timestamp: number) =>
  new Date(timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

const CARD = 'rounded-2xl border border-[#2a2a2a] bg-[#141414]';
const SECONDARY_BUTTON =
  'inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#444] px-4 py-2 text-sm font-semibold text-white hover:border-[#00F201]/50 disabled:opacity-40 lg:w-auto';
const FIELD_CONTROL =
  'rounded-lg border border-[#333] bg-[#0d0d0d] px-3 py-2 text-sm text-white focus:border-[#00F201] focus:ring-2 focus:ring-[#00F201]/20 focus:outline-none';

export const TimeClockView: React.FC<TimeClockViewProps> = ({ isManager, currentStaffId, staffList, records, onRefresh, onPunch, onEdit }) => {
  const [month, setMonth] = useState(monthKey(new Date()));
  const [selectedStaff, setSelectedStaff] = useState(currentStaffId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const uid = useId();
  const person = staffList.find((staff) => staff.id === (isManager ? selectedStaff : currentStaffId));
  const ownRecords = records.filter((record) => record.staffId === currentStaffId).sort((a, b) => b.timestamp - a.timestamp);
  const ownState = summarizeWorkedTime(ownRecords);

  useEffect(() => { void onRefresh().catch((reason) => setError(reason instanceof Error ? reason.message : 'Não foi possível carregar os pontos.')); }, []);

  const totals = useMemo(() => staffList.map((staff) => ({ staff, ...summarizeWorkedTime(records.filter((record) => record.staffId === staff.id), month) })), [records, staffList, month]);
  const selectedState = summarizeWorkedTime(records.filter((record) => record.staffId === selectedStaff));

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

  const refresh = () =>
    void onRefresh().catch((reason) => setError(reason instanceof Error ? reason.message : 'Falha ao atualizar.'));

  return (
    <div className="space-y-5">
      <section className={`${CARD} p-5 flex flex-wrap items-center justify-between gap-4`}>
        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-[#00F201]/20 bg-[#00F201]/10 p-2.5 text-[#00F201]">
            <CalendarClock className="size-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Ponto e horas trabalhadas</h2>
            <p className="text-xs text-[#999]">Registro de entrada e saída, sem cálculo salarial.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={refresh}
          className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#333] px-3.5 py-2 text-sm text-[#ddd] hover:border-[#00F201]/50 lg:w-auto"
        >
          <RefreshCw className="size-4" aria-hidden="true" />
          Atualizar
        </button>
      </section>

      {error && <AlertBanner>{error}</AlertBanner>}

      {!isManager && (
        <section className={`${CARD} p-5 space-y-5`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold text-white">Olá, {person?.name || 'professor(a)'}</h3>
              <p className="text-sm text-[#999]">Registre a entrada ao iniciar e a saída ao encerrar o expediente.</p>
            </div>
            <span
              role="status"
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                ownState.pending
                  ? 'border-[#00F201]/40 bg-[#00F201]/10 text-[#00F201]'
                  : 'border-[#333] bg-[#1a1a1a] text-[#aaa]'
              }`}
            >
              <span className={`size-2 rounded-full ${ownState.pending ? 'bg-[#00F201]' : 'bg-[#666]'}`} aria-hidden="true" />
              {ownState.pending ? `Em expediente desde ${formatClock(ownState.pending.timestamp)}` : 'Fora do expediente'}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap">
            <button
              type="button"
              disabled={busy || Boolean(ownState.pending)}
              onClick={() => void submit('ENTRADA')}
              className="inline-flex min-h-14 w-full items-center justify-center gap-2.5 rounded-xl bg-[#00F201] px-5 py-3 text-base font-bold text-black shadow-lg shadow-[#00F201]/10 transition-all hover:bg-[#00cc01] active:scale-[0.99] disabled:opacity-40 lg:w-auto"
            >
              {busy ? <LoaderCircle className="size-5 animate-spin" aria-hidden="true" /> : <LogIn className="size-5" aria-hidden="true" />}
              Registrar entrada
            </button>
            <button
              type="button"
              disabled={busy || !ownState.pending}
              onClick={() => void submit('SAIDA')}
              className="inline-flex min-h-14 w-full items-center justify-center gap-2.5 rounded-xl border border-[#555] px-5 py-3 text-base font-bold text-white transition-all hover:border-[#00F201]/50 active:scale-[0.99] disabled:opacity-40 lg:w-auto"
            >
              <LogOut className="size-5" aria-hidden="true" />
              Registrar saída
            </button>
          </div>

          {ownState.pending && (
            <p className="text-sm text-[#aaa]">Falta registrar a saída do expediente iniciado às {formatClock(ownState.pending.timestamp)}.</p>
          )}
        </section>
      )}

      {isManager ? (
        <>
          <section className={`${CARD} flex flex-col items-stretch gap-3 p-4 lg:flex-row lg:items-end lg:justify-between`}>
            <div className="grid w-full gap-1.5 lg:w-auto">
              <label htmlFor={`${uid}-month`} className="text-xs text-[#999]">Mês do relatório</label>
              <input id={`${uid}-month`} type="month" value={month} onChange={(event) => setMonth(event.target.value)} className={`${FIELD_CONTROL} w-full lg:w-auto`} />
            </div>
            <button
              type="button"
              onClick={() => exportMonthlyHoursCSV(records, staffList, month)}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#00F201] px-4 py-2.5 text-sm font-bold text-black shadow-md shadow-[#00F201]/20 transition-all hover:bg-[#00cc01] active:scale-[0.99] lg:w-auto"
            >
              <Download className="size-4" aria-hidden="true" />
              Baixar relatório Excel
            </button>
          </section>

          <section className={`${CARD} overflow-hidden`}>
            <div className="border-b border-[#2a2a2a] px-4 py-3">
              <h3 className="font-semibold text-white">Total mensal por professor</h3>
              <p className="text-xs text-[#999]">Horas: minutos pareados entre entrada e saída. Entradas sem saída ficam pendentes.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="bg-[#0d0d0d] text-xs uppercase tracking-wider text-[#888]">
                  <tr>
                    <th scope="col" className="px-4 py-3">Professor</th>
                    <th scope="col" className="px-4 py-3">Horas no mês</th>
                    <th scope="col" className="px-4 py-3">Situação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#292929]">
                  {totals.map(({ staff, minutes, pending }) => (
                    <tr key={staff.id} className="transition-colors hover:bg-[#181818]">
                      <th scope="row" className="px-4 py-3 text-left font-medium text-white">{staff.name}</th>
                      <td className="px-4 py-3 font-mono tabular-nums text-[#00F201]">{formatDuration(minutes)}</td>
                      <td className="px-4 py-3">
                        {pending ? (
                          <span className="inline-flex items-center rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-xs font-semibold text-amber-300">
                            Entrada pendente desde {new Date(pending.timestamp).toLocaleString('pt-BR')}
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full border border-[#333] bg-[#1a1a1a] px-2.5 py-1 text-xs text-[#aaa]">Fechado</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className={`${CARD} p-4 space-y-3`}>
            <div>
              <h3 className="font-semibold text-white">Correção de ponto</h3>
              <p className="text-xs text-[#999]">Insira uma entrada ou saída agora em nome do professor escolhido.</p>
            </div>
            <div className="grid max-w-sm gap-1.5">
              <label htmlFor={`${uid}-staff`} className="text-xs text-[#999]">Professor para correção de ponto</label>
              <select id={`${uid}-staff`} value={selectedStaff} onChange={(event) => setSelectedStaff(event.target.value)} className={FIELD_CONTROL}>
                {staffList.map((staff) => <option key={staff.id} value={staff.id}>{staff.name}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-2 lg:flex-row lg:flex-wrap">
              <button type="button" disabled={busy || Boolean(selectedState.pending)} onClick={() => void submit('ENTRADA')} className={SECONDARY_BUTTON}>
                <LogIn className="size-4" aria-hidden="true" />
                Inserir entrada agora
              </button>
              <button type="button" disabled={busy || !selectedState.pending} onClick={() => void submit('SAIDA')} className={SECONDARY_BUTTON}>
                <LogOut className="size-4" aria-hidden="true" />
                Inserir saída agora
              </button>
            </div>
          </section>
        </>
      ) : (
        <section className={`${CARD} overflow-hidden`}>
          <header className="border-b border-[#2a2a2a] px-4 py-3">
            <h3 className="font-semibold text-white">Meus registros recentes</h3>
            <p className="mt-1 text-xs text-[#999]">Você pode corrigir a data e o horário de cada marcação.</p>
          </header>
          {ownRecords.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-[#888]">Nenhum registro ainda. Use o botão Registrar entrada para começar.</p>
          ) : (
            <ul className="divide-y divide-[#292929]">
              {ownRecords.slice(0, 30).map((record) => (
                <li key={record.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-4 py-3 text-sm sm:flex sm:flex-wrap sm:justify-between sm:gap-3">
                  <span className="min-w-0 text-[#bbb] sm:min-w-24">{new Date(record.timestamp).toLocaleDateString('pt-BR')}</span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                      record.type === 'ENTRADA'
                        ? 'border-[#00F201]/30 bg-[#00F201]/10 text-[#00F201]'
                        : 'border-[#333] bg-[#1a1a1a] text-white'
                    } col-start-2 row-start-1 sm:col-auto sm:row-auto`}
                  >
                    {record.type === 'ENTRADA' ? <LogIn className="size-3.5" aria-hidden="true" /> : <LogOut className="size-3.5" aria-hidden="true" />}
                    {record.type === 'ENTRADA' ? 'Entrada' : 'Saída'}
                  </span>
                  {editingId === record.id ? (
                    <div className="col-span-2 flex min-w-0 items-center gap-2 sm:col-auto">
                      <input
                        aria-label={`Novo horário para ${record.type === 'ENTRADA' ? 'entrada' : 'saída'}`}
                        type="datetime-local"
                        value={editValue}
                        onChange={(event) => setEditValue(event.target.value)}
                        className={`${FIELD_CONTROL} min-w-0 flex-1 px-2 py-1.5 font-mono text-xs sm:w-56 sm:flex-none`}
                      />
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void saveEdit(record.id)}
                        className="grid size-10 place-items-center rounded-lg bg-[#00F201] text-black disabled:opacity-50"
                        aria-label="Salvar horário"
                      >
                        <Check className="size-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="grid size-10 place-items-center rounded-lg border border-[#444] text-white"
                        aria-label="Cancelar edição"
                      >
                        <X className="size-4" aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="col-start-2 row-start-2 justify-self-end font-mono text-base font-semibold tabular-nums text-white sm:col-auto sm:row-auto">{record.time.slice(0, 5)}</span>
                      <button
                        type="button"
                        onClick={() => beginEdit(record)}
                        className="col-start-1 row-start-2 inline-flex min-h-9 w-fit items-center gap-1.5 rounded-lg border border-[#444] px-3 py-1.5 text-xs text-[#ddd] hover:border-[#00F201]/50 hover:text-[#00F201] sm:col-auto sm:row-auto sm:min-h-10"
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                        Editar horário
                      </button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
};
