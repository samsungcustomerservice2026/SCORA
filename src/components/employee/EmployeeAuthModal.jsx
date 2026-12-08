'use client';

import React, { useEffect, useRef, useState } from 'react';
import { X, LogIn, UserPlus } from 'lucide-react';
import {
  checkEmployeeAvailability,
  lookupRosterByCode,
  signInEmployee,
  signUpEmployee,
} from '../../services/employeeAuthService';
import {
  EMPLOYEE_PRODUCT_LINE,
  EMPLOYEE_PRODUCT_LINE_LABELS,
  EMPLOYEE_STAFF_ROLE,
  EMPLOYEE_STAFF_ROLE_LABELS,
} from '../../lib/consultants/constants';
import { useLanguage } from '../../lib/i18n/LanguageContext';

export default function EmployeeAuthModal({ open, onClose, onSuccess }) {
  const { t } = useLanguage();
  const [mode, setMode] = useState('login');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [gspnId, setGspnId] = useState('');
  const [phone, setPhone] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [productLine, setProductLine] = useState('');
  const [staffRole, setStaffRole] = useState('');
  const [engineerCode, setEngineerCode] = useState('');
  const [gspnHint, setGspnHint] = useState('');
  const [emailHint, setEmailHint] = useState('');
  const [codeHint, setCodeHint] = useState('');
  const [gspnTaken, setGspnTaken] = useState(false);
  const [emailTaken, setEmailTaken] = useState(false);
  const [codeTaken, setCodeTaken] = useState(false);
  const [codeInvalid, setCodeInvalid] = useState(false);
  const checkSeq = useRef(0);

  useEffect(() => {
    if (!open || mode !== 'signup') return undefined;
    const seq = ++checkSeq.current;
    const t = setTimeout(() => {
      void (async () => {
        try {
          const avail = await checkEmployeeAvailability({ email, gspnId, engineerCode });
          if (seq !== checkSeq.current) return;
          setGspnTaken(!!avail.gspnTaken);
          setEmailTaken(!!avail.emailTaken);
          setCodeTaken(!!avail.codeTaken);
          setGspnHint(
            avail.gspnTaken
              ? 'This GSPN ID is already registered. Please log in.'
              : gspnId.trim()
                ? 'GSPN ID is available.'
                : '',
          );
          setEmailHint(
            avail.emailTaken
              ? 'This email is already registered. Please log in.'
              : email.trim()
                ? 'Email is available.'
                : '',
          );

          if (!engineerCode.trim() || !staffRole || !productLine) {
            setCodeHint('');
            setCodeInvalid(false);
            return;
          }
          if (avail.codeTaken) {
            setCodeHint('This engineer code is already linked to another account.');
            setCodeInvalid(true);
            return;
          }
          const roster = await lookupRosterByCode({ engineerCode, staffRole, productLine });
          if (seq !== checkSeq.current) return;
          if (!roster.found) {
            setCodeHint('Code not found on the TCS roster for this role / product line.');
            setCodeInvalid(true);
          } else {
            setCodeHint(roster.name ? `Matched: ${roster.name}` : 'Code found on roster.');
            setCodeInvalid(false);
          }
        } catch {
          if (seq !== checkSeq.current) return;
          setGspnHint('');
          setEmailHint('');
          setCodeHint('');
          setGspnTaken(false);
          setEmailTaken(false);
          setCodeTaken(false);
          setCodeInvalid(false);
        }
      })();
    }, 400);
    return () => clearTimeout(t);
  }, [open, mode, email, gspnId, engineerCode, staffRole, productLine]);

  if (!open) return null;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (mode === 'login') {
        const profile = await signInEmployee({ loginId, password });
        onSuccess?.(profile);
        onClose?.();
      } else {
        if (gspnTaken || emailTaken || codeTaken || codeInvalid) {
          throw new Error(
            codeTaken || codeInvalid
              ? codeHint || 'Fix the engineer code before continuing.'
              : gspnTaken && emailTaken
                ? 'This GSPN ID and email are already registered. Please log in.'
                : gspnTaken
                  ? 'This GSPN ID is already registered. Please log in.'
                  : 'This email is already registered. Please log in.',
          );
        }
        const profile = await signUpEmployee({
          email,
          gspnId,
          phone,
          password,
          confirmPassword,
          productLine,
          staffRole,
          engineerCode,
        });
        onSuccess?.(profile);
        onClose?.();
      }
    } catch (err) {
      setError(err?.message || 'Authentication failed');
    } finally {
      setBusy(false);
    }
  }

  const signupBlocked = gspnTaken || emailTaken || codeTaken || codeInvalid;

  return (
    <div className="fixed inset-0 z-[180] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-md rounded-[2rem] border border-white/10 bg-zinc-950 p-6 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl bg-zinc-800 text-zinc-400 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
              setGspnHint('');
              setEmailHint('');
              setCodeHint('');
            }}
            className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest ${
              mode === 'login' ? 'bg-blue-600 text-white' : 'bg-zinc-900 text-zinc-500'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" /> {t('auth.login')}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError('');
            }}
            className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest ${
              mode === 'signup' ? 'bg-blue-600 text-white' : 'bg-zinc-900 text-zinc-500'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" /> {t('auth.signup')}
          </button>
        </div>

        <form onSubmit={submit} className="space-y-3">
          {mode === 'login' ? (
            <>
              <input
                required
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                placeholder={t('auth.loginId')}
                className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3 py-3 text-sm text-white"
                autoComplete="username"
              />
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('auth.password')}
                className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3 py-3 text-sm text-white"
                autoComplete="current-password"
              />
              <p className="text-[11px] text-zinc-500">{t('auth.loginHint')}</p>
            </>
          ) : (
            <>
              <select
                required
                value={staffRole}
                onChange={(e) => setStaffRole(e.target.value)}
                className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3 py-3 text-sm text-white"
              >
                <option value="" disabled>
                  {t('auth.role')}
                </option>
                {Object.values(EMPLOYEE_STAFF_ROLE).map((r) => (
                  <option key={r} value={r}>
                    {EMPLOYEE_STAFF_ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
              <div className="space-y-1">
                <input
                  required
                  value={engineerCode}
                  onChange={(e) => setEngineerCode(e.target.value.toUpperCase())}
                  placeholder={t('auth.engineerCode')}
                  className={`w-full bg-zinc-900 border rounded-xl px-3 py-3 text-sm text-white uppercase ${
                    codeTaken || codeInvalid ? 'border-red-500/50' : 'border-white/10'
                  }`}
                  autoComplete="off"
                />
                {codeHint && (
                  <p
                    className={`text-[11px] ${
                      codeTaken || codeInvalid ? 'text-red-400' : 'text-emerald-400/80'
                    }`}
                  >
                    {codeHint}
                  </p>
                )}
              </div>
              <div className="space-y-1">
                <input
                  required
                  value={gspnId}
                  onChange={(e) => setGspnId(e.target.value)}
                  placeholder={t('auth.gspn')}
                  className={`w-full bg-zinc-900 border rounded-xl px-3 py-3 text-sm text-white ${
                    gspnTaken ? 'border-red-500/50' : 'border-white/10'
                  }`}
                  autoComplete="username"
                />
                {gspnHint && (
                  <p className={`text-[11px] ${gspnTaken ? 'text-red-400' : 'text-emerald-400/80'}`}>
                    {gspnHint}
                  </p>
                )}
              </div>
              <div className="space-y-1">
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('auth.email')}
                  className={`w-full bg-zinc-900 border rounded-xl px-3 py-3 text-sm text-white ${
                    emailTaken ? 'border-red-500/50' : 'border-white/10'
                  }`}
                  autoComplete="email"
                />
                {emailHint && (
                  <p className={`text-[11px] ${emailTaken ? 'text-red-400' : 'text-emerald-400/80'}`}>
                    {emailHint}
                  </p>
                )}
              </div>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={t('auth.phone')}
                className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3 py-3 text-sm text-white"
                autoComplete="tel"
              />
              <select
                required
                value={productLine}
                onChange={(e) => setProductLine(e.target.value)}
                className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3 py-3 text-sm text-white"
              >
                <option value="" disabled>
                  {t('auth.productLine')}
                </option>
                {Object.values(EMPLOYEE_PRODUCT_LINE).map((p) => (
                  <option key={p} value={p}>
                    {EMPLOYEE_PRODUCT_LINE_LABELS[p]}
                  </option>
                ))}
              </select>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('auth.passwordMin')}
                className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3 py-3 text-sm text-white"
                autoComplete="new-password"
              />
              <input
                required
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={t('auth.confirmPassword')}
                className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3 py-3 text-sm text-white"
                autoComplete="new-password"
              />
            </>
          )}

          {error && <p className="text-xs text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={busy || (mode === 'signup' && signupBlocked)}
            className="w-full py-3 rounded-xl bg-blue-600 text-white text-[11px] font-black uppercase tracking-widest disabled:opacity-40"
          >
            {busy ? t('auth.wait') : mode === 'login' ? t('auth.submitLogin') : t('auth.submitSignup')}
          </button>
        </form>
      </div>
    </div>
  );
}
