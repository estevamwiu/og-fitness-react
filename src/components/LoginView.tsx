import React, { useState } from 'react';
import { LockKeyhole, Mail, User, ShieldCheck, Eye, EyeOff, Hash, Delete, Moon, Sun, LoaderCircle } from 'lucide-react';
import ogFitnessLogo from '../assets/og-fitness-logo.png';
import { getSupabase, verifyStaffLogin, isSupabaseConfigured } from '../utils/supabase';
import type { ProfessorSession } from '../utils/supabase';
import { AlertBanner } from './ui';

interface LoginViewProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onStaffLoggedIn?: (session: ProfessorSession) => void;
  onManagerLoggedIn?: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onStaffLoggedIn, theme, onToggleTheme }) => {
  const [loginMode, setLoginMode] = useState<'professor' | 'manager'>('professor');

  // Professor states
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [showKeypad, setShowKeypad] = useState(false);

  // Manager states
  const [managerEmail, setManagerEmail] = useState('');
  const [managerPassword, setManagerPassword] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleKeypadPress = (val: string) => {
    setError(null);
    if (val === 'backspace') {
      setPin((prev) => prev.slice(0, -1));
    } else if (val === 'clear') {
      setPin('');
    } else if (pin.length < 6) {
      setPin((prev) => prev + val);
    }
  };

  const handlePinChange = (val: string) => {
    // Only numbers, max 6 digits
    const cleaned = val.replace(/\D/g, '').slice(0, 6);
    setPin(cleaned);
    setError(null);
  };

  // Submit Professor Login
  const handleProfessorSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const cleanUser = username.trim().toLowerCase();
    if (!cleanUser) {
      setError('Informe o seu nome de usuário.');
      return;
    }

    if (pin.length !== 6) {
      setError('O PIN deve conter exatamente 6 números.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await verifyStaffLogin(cleanUser, pin);
      if (result) {
        onStaffLoggedIn?.(result);
      } else {
        setError('Nome de usuário ou PIN de 6 dígitos incorreto.');
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível autenticar.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Manager Login
  const handleManagerSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      if (!isSupabaseConfigured) {
        throw new Error('Supabase não configurado. Verifique as variáveis de ambiente.');
      }

      const { error: signInError } = await getSupabase().auth.signInWithPassword({
        email: managerEmail.trim(),
        password: managerPassword,
      });

      if (signInError) throw signInError;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível entrar na conta de gestor.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="relative min-h-screen bg-[#0a0a0a] text-[#e0e0e0] flex items-center justify-center px-4 py-16">
      <button
        type="button"
        onClick={onToggleTheme}
        aria-label={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
        title={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
        className="absolute right-4 top-4 grid size-10 place-items-center rounded-lg border border-[#2a2a2a] bg-[#1a1a1a] text-white hover:border-[#00F201] sm:right-6 sm:top-6"
      >
        {theme === 'dark' ? <Sun className="size-4" aria-hidden="true" /> : <Moon className="size-4" aria-hidden="true" />}
      </button>
      <div className="login-panel tab-panel w-full max-w-md bg-[#141414] border border-[#2a2a2a] rounded-2xl p-6 sm:p-8 space-y-6 shadow-2xl shadow-black/60">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <h1 className="login-logo relative mx-auto aspect-[3/2] w-48 max-w-full overflow-hidden sm:w-52">
            <img
              src={ogFitnessLogo}
              alt="OG Fitness"
              className="absolute left-1/2 top-1/2 w-[185%] max-w-none -translate-x-1/2 -translate-y-1/2"
            />
          </h1>
        </div>

        {/* Login Type Switcher (Professor vs Gestor) */}
        <div role="tablist" aria-label="Tipo de acesso" className="grid grid-cols-2 p-1 bg-[#0d0d0d] rounded-xl border border-[#222]">
          <button
            type="button"
            role="tab"
            aria-selected={loginMode === 'professor'}
            onClick={() => {
              setLoginMode('professor');
              setError(null);
            }}
            className={`flex min-h-10 items-center justify-center gap-2 py-2 text-xs font-semibold rounded-lg transition-all ${
              loginMode === 'professor'
                ? 'bg-[#1a1a1a] text-[#00F201] border border-[#00F201]/30 shadow'
                : 'text-[#777] hover:text-[#ccc]'
            }`}
          >
            <User className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Professor</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={loginMode === 'manager'}
            onClick={() => {
              setLoginMode('manager');
              setError(null);
            }}
            className={`flex min-h-10 items-center justify-center gap-2 py-2 text-xs font-semibold rounded-lg transition-all ${
              loginMode === 'manager'
                ? 'bg-[#1a1a1a] text-[#00F201] border border-[#00F201]/30 shadow'
                : 'text-[#777] hover:text-[#ccc]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Gestor</span>
          </button>
        </div>

        {/* PROFESSOR LOGIN FORM */}
        {loginMode === 'professor' && (
          <form onSubmit={handleProfessorSubmit} className="space-y-4">
            <div className="space-y-1">
              <label htmlFor="login-username" className="text-xs font-medium text-[#aaa] flex items-center justify-between">
                <span>Nome de Usuário</span>
                <span className="text-[10px] text-[#555]">ex: carlos, mariana</span>
              </label>
              <div className="flex items-center gap-2 bg-[#0d0d0d] border border-[#2a2a2a] rounded-xl px-3.5 focus-within:border-[#00F201] focus-within:ring-2 focus-within:ring-[#00F201]/20 transition-colors">
                <User className="w-4 h-4 text-[#777]" aria-hidden="true" />
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  required
                  placeholder="Seu usuário cadastrado"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  className="w-full bg-transparent py-2.5 text-sm text-white placeholder-[#555] outline-none"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs font-medium text-[#aaa]">
                <label htmlFor="login-pin">PIN de 6 Números</label>
                <button
                  type="button"
                  onClick={() => setShowKeypad(!showKeypad)}
                  aria-expanded={showKeypad}
                  aria-controls="login-keypad"
                  className="text-[11px] text-[#00F201] hover:underline flex min-h-8 items-center gap-1 px-1"
                >
                  <Hash className="w-3 h-3" aria-hidden="true" />
                  {showKeypad ? 'Ocultar teclado' : 'Teclado na tela'}
                </button>
              </div>

              <div className="flex items-center gap-2 bg-[#0d0d0d] border border-[#2a2a2a] rounded-xl px-3.5 focus-within:border-[#00F201] focus-within:ring-2 focus-within:ring-[#00F201]/20 transition-colors">
                <LockKeyhole className="w-4 h-4 text-[#777]" aria-hidden="true" />
                <input
                  id="login-pin"
                  type={showPin ? 'text' : 'password'}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  required
                  placeholder="••••••"
                  value={pin}
                  onChange={(event) => handlePinChange(event.target.value)}
                  className="w-full bg-transparent py-2.5 text-sm text-white tracking-widest placeholder-[#555] outline-none font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPin(!showPin)}
                  className="text-[#666] hover:text-[#aaa] grid size-9 place-items-center rounded-lg"
                  aria-label={showPin ? 'Ocultar PIN' : 'Mostrar PIN'}
                  aria-pressed={showPin}
                >
                  {showPin ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                </button>
              </div>

              {/* Visual 6-dot indicator */}
              <div className="flex justify-center gap-2 py-1.5" aria-hidden="true">
                {[0, 1, 2, 3, 4, 5].map((idx) => (
                  <span
                    key={idx}
                    className={`w-2.5 h-2.5 rounded-full transition-all ${
                      idx < pin.length
                        ? 'bg-[#00F201] scale-110 shadow-sm shadow-[#00F201]'
                        : 'bg-[#222]'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Optional On-Screen Keypad for Reception Tablets */}
            {showKeypad && (
              <div id="login-keypad" role="group" aria-label="Teclado numérico" className="grid grid-cols-3 gap-2 p-3 bg-[#0d0d0d] rounded-xl border border-[#222]">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    onClick={() => handleKeypadPress(digit)}
                    className="min-h-12 py-3 bg-[#161616] hover:bg-[#202020] active:scale-95 text-white font-mono font-bold text-lg rounded-lg border border-[#2a2a2a] transition-all"
                  >
                    {digit}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => handleKeypadPress('clear')}
                  className="min-h-12 py-3 bg-[#1a1212] hover:bg-[#241616] text-[#ff7777] font-semibold text-xs rounded-lg border border-[#332222] transition-all"
                >
                  Limpar
                </button>
                <button
                  type="button"
                  onClick={() => handleKeypadPress('0')}
                  className="min-h-12 py-3 bg-[#161616] hover:bg-[#202020] active:scale-95 text-white font-mono font-bold text-lg rounded-lg border border-[#2a2a2a] transition-all"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={() => handleKeypadPress('backspace')}
                  className="min-h-12 py-3 bg-[#161616] hover:bg-[#202020] text-[#aaa] flex items-center justify-center rounded-lg border border-[#2a2a2a] transition-all"
                  aria-label="Apagar dígito"
                >
                  <Delete className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}

            {error && <AlertBanner>{error}</AlertBanner>}

            <button
              type="submit"
              disabled={isSubmitting || pin.length !== 6 || !username.trim()}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#00F201] hover:bg-[#00cc01] disabled:opacity-50 py-3 text-sm font-bold text-black shadow-lg shadow-[#00F201]/10 transition-all active:scale-[0.99]"
            >
              {isSubmitting && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
              {isSubmitting ? 'Verificando...' : 'Fazer login'}
            </button>
          </form>
        )}

        {/* GESTOR (MANAGER) LOGIN FORM */}
        {loginMode === 'manager' && (
          <form onSubmit={handleManagerSubmit} className="space-y-4">
            <div className="space-y-1">
              <label htmlFor="login-email" className="text-xs font-medium text-[#aaa]">E-mail do Gestor</label>
              <div className="flex items-center gap-2 bg-[#0d0d0d] border border-[#2a2a2a] rounded-xl px-3.5 focus-within:border-[#00F201] focus-within:ring-2 focus-within:ring-[#00F201]/20 transition-colors">
                <Mail className="w-4 h-4 text-[#777]" aria-hidden="true" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="username"
                  required
                  placeholder="gestor@ogfitness.com.br"
                  value={managerEmail}
                  onChange={(event) => setManagerEmail(event.target.value)}
                  className="w-full bg-transparent py-2.5 text-sm text-white placeholder-[#555] outline-none"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="login-password" className="text-xs font-medium text-[#aaa]">Senha</label>
              <div className="flex items-center gap-2 bg-[#0d0d0d] border border-[#2a2a2a] rounded-xl px-3.5 focus-within:border-[#00F201] focus-within:ring-2 focus-within:ring-[#00F201]/20 transition-colors">
                <LockKeyhole className="w-4 h-4 text-[#777]" aria-hidden="true" />
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  placeholder="••••••••"
                  value={managerPassword}
                  onChange={(event) => setManagerPassword(event.target.value)}
                  className="w-full bg-transparent py-2.5 text-sm text-white placeholder-[#555] outline-none"
                />
              </div>
            </div>

            {error && <AlertBanner>{error}</AlertBanner>}

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#00F201] hover:bg-[#00cc01] disabled:opacity-50 py-3 text-sm font-bold text-black shadow-lg shadow-[#00F201]/10 transition-all active:scale-[0.99]"
            >
              {isSubmitting && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
              {isSubmitting ? 'Acessando Gestão...' : 'Fazer login'}
            </button>
          </form>
        )}
      </div>
    </main>
  );
};
