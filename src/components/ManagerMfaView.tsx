import { useEffect, useId, useState, type FormEvent } from 'react';
import { ArrowLeft, LoaderCircle, ShieldCheck } from 'lucide-react';
import { getSupabase } from '../utils/supabase';
import { AlertBanner } from './ui';

interface ManagerMfaViewProps {
  onSignOut: () => Promise<void>;
}

type FactorOption = { id: string; label: string };
type Enrollment = { qrCode: string; secret: string };

export function ManagerMfaView({ onSignOut }: ManagerMfaViewProps) {
  const [factors, setFactors] = useState<FactorOption[] | null>(null);
  const [factorId, setFactorId] = useState('');
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const uid = useId();

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const { data, error } = await getSupabase().auth.mfa.listFactors();
        if (error) throw error;
        if (!active) return;
        const options = data.totp.map((factor, index) => ({
          id: factor.id,
          label: factor.friendly_name || `Autenticador ${index + 1}`,
        }));
        setFactors(options);
        setFactorId(options[0]?.id ?? '');
      } catch {
        if (active) setError('Não foi possível carregar os autenticadores. Tente novamente.');
      }
    })();
    return () => { active = false; };
  }, [attempt]);

  const startEnrollment = async () => {
    setBusy(true);
    setError(null);
    try {
      const mfa = getSupabase().auth.mfa;
      const { data: existing, error: listError } = await mfa.listFactors();
      if (listError) throw listError;
      if (existing.totp.length > 0) {
        setFactors(null);
        setAttempt((value) => value + 1);
        return;
      }
      for (const factor of existing.all) {
        if (factor.factor_type !== 'totp' || factor.status !== 'unverified') continue;
        const { error } = await mfa.unenroll({ factorId: factor.id });
        if (error) throw error;
      }
      const { data, error } = await mfa.enroll({ factorType: 'totp', issuer: 'OG Fitness' });
      if (error) throw error;
      setEnrollment({ qrCode: data.totp.qr_code, secret: data.totp.secret });
      setFactorId(data.id);
    } catch {
      setError('Não foi possível configurar o autenticador. Tente novamente.');
    } finally {
      setBusy(false);
    }
  };

  const verifyCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || code.length !== 6 || !factorId) return;
    setBusy(true);
    setError(null);
    try {
      const { error } = await getSupabase().auth.mfa.challengeAndVerify({ factorId, code });
      if (error) throw error;
    } catch {
      setError('Não foi possível validar o código. Confira o código atual e tente novamente.');
      setCode('');
    } finally {
      setBusy(false);
    }
  };

  const buttonClass =
    'flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#00F201] hover:bg-[#00cc01] px-4 py-2.5 text-sm font-bold text-black shadow-lg shadow-[#00F201]/10 transition-all active:scale-[0.99] disabled:opacity-60';
  const inputClass =
    'mt-1.5 block w-full rounded-xl border border-[#2a2a2a] bg-[#0d0d0d] px-3.5 py-3 text-white focus:border-[#00F201] focus:ring-2 focus:ring-[#00F201]/20 focus:outline-none';
  const labelClass = 'block text-xs font-medium text-[#aaa]';
  const titleId = `${uid}-title`;
  const codeId = `${uid}-code`;
  const factorSelectId = `${uid}-factor`;

  return (
    <main className="app-shell grid min-h-screen place-items-center bg-[#0a0a0a] p-4 text-[#e0e0e0]">
      <section
        aria-labelledby={titleId}
        className="login-panel tab-panel w-full max-w-md space-y-5 rounded-2xl border border-[#2a2a2a] bg-[#141414] p-6 sm:p-8"
      >
        <div className="flex items-center gap-3">
          <span className="loading-mark" aria-hidden="true">
            <ShieldCheck className="size-6 text-[#00F201]" />
          </span>
          <div>
            <h1 id={titleId} className="text-lg font-semibold leading-tight text-white">
              Verificação em duas etapas
            </h1>
            <p className="text-xs text-[#777]">Acesso do gestor</p>
          </div>
        </div>

        {factors === null && !error && (
          <p role="status" className="flex items-center gap-2 text-sm text-[#aaa]">
            <LoaderCircle className="size-4 animate-spin text-[#00F201]" aria-hidden="true" />
            Carregando autenticadores...
          </p>
        )}
        {factors === null && error && (
          <button type="button" className={buttonClass} onClick={() => {
            setError(null);
            setAttempt((value) => value + 1);
          }}>Tentar novamente</button>
        )}
        {factors?.length === 0 && !enrollment && (
          <>
            <p className="text-sm leading-relaxed text-[#aaa]">Configure um aplicativo autenticador para acessar o painel do gestor.</p>
            <button type="button" className={buttonClass} disabled={busy} onClick={startEnrollment}>
              {busy && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
              {busy ? 'Configurando...' : 'Configurar autenticador'}
            </button>
          </>
        )}
        {enrollment && (
          <div className="space-y-3">
            <p className="text-sm leading-relaxed text-[#aaa]">Escaneie o QR code com seu aplicativo autenticador ou insira a chave manualmente.</p>
            <img src={enrollment.qrCode} alt="QR code do aplicativo autenticador" className="mx-auto size-44 rounded-xl bg-white p-2" />
            <details className="rounded-xl border border-[#2a2a2a] bg-[#0d0d0d] px-3.5 py-2.5 text-sm">
              <summary className="min-h-8 cursor-pointer text-[#aaa]">Mostrar chave de configuração</summary>
              <code className="mt-2 block break-all text-[#00F201]">{enrollment.secret}</code>
            </details>
          </div>
        )}
        {factorId && (
          <form onSubmit={verifyCode} className="space-y-4">
            {factors && factors.length > 1 && (
              <div>
                <label htmlFor={factorSelectId} className={labelClass}>Aplicativo autenticador</label>
                <select
                  id={factorSelectId}
                  className={`${inputClass} text-sm`}
                  value={factorId} disabled={busy} onChange={(event) => {
                    setFactorId(event.target.value);
                    setCode('');
                    setError(null);
                  }}>
                  {factors.map((factor) => <option key={factor.id} value={factor.id}>{factor.label}</option>)}
                </select>
              </div>
            )}
            <div>
              <label htmlFor={codeId} className={labelClass}>Código de seis dígitos</label>
              <input
                id={codeId}
                className={`${inputClass} text-center font-mono text-2xl tracking-[0.5em]`}
                inputMode="numeric" autoComplete="one-time-code" maxLength={6}
                placeholder="000000"
                value={code} disabled={busy} onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))} />
            </div>
            <button type="submit" className={buttonClass} disabled={busy || code.length !== 6}>
              {busy && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
              {busy ? 'Verificando...' : 'Confirmar código'}
            </button>
          </form>
        )}
        {error && <AlertBanner>{error}</AlertBanner>}
        <div className="flex justify-center border-t border-[#2a2a2a] pt-4">
          <button
            type="button"
            className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#aaa] hover:text-white hover:underline disabled:opacity-60"
            onClick={onSignOut}
            disabled={busy}
          >
            <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
            Voltar ao login
          </button>
        </div>
      </section>
    </main>
  );
}
