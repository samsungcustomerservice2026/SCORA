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
  EMPLOYEE_STAFF_ROLE,
  staffRoleRequiresEngineerCode,
} from '../../lib/consultants/constants';
import { useLanguage } from '../../lib/i18n/LanguageContext';
import { translateAuthError } from '../../lib/i18n/dictionaries';

function roleLabel(t, role) {
  return role === EMPLOYEE_STAFF_ROLE.FRONT_DESK ? t('auth.roleFrontDesk') : t('auth.roleEngineer');
}

function productLabel(t, line) {
  return line === EMPLOYEE_PRODUCT_LINE.CE ? t('auth.productCe') : t('auth.productMx');
}

export default function EmployeeAuthModal({ open, onClose, onSuccess }) {
  const { t, lang, dir } = useLanguage();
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
  const needsCode = staffRoleRequiresEngineerCode(staffRole);

  useEffect(() => {
    if (!open || mode !== 'signup') return undefined;
    const seq = ++checkSeq.current;
    const timer = setTimeout(() => {
      void (async () => {
        try {
          const avail = await checkEmployeeAvailability({
            email,
            gspnId,
            engineerCode: needsCode ? engineerCode : '',
          });
          if (seq !== checkSeq.current) return;
          setGspnTaken(!!avail.gspnTaken);
          setEmailTaken(!!avail.emailTaken);
          setCodeTaken(needsCode && !!avail.codeTaken);
          setGspnHint(avail.gspnTaken ? t('auth.gspnTaken') : gspnId.trim() ? t('auth.gspnFree') : '');
          setEmailHint(avail.emailTaken ? t('auth.emailTaken') : email.trim() ? t('auth.emailFree') : '');

          if (!needsCode || !engineerCode.trim() || !productLine) {
            setCodeHint('');
            setCodeInvalid(false);
            return;
          }
          if (avail.codeTaken) {
            setCodeHint(t('auth.codeTaken'));
            setCodeInvalid(true);
            return;
          }
          const roster = await lookupRosterByCode({ engineerCode, staffRole, productLine });
          if (seq !== checkSeq.current) return;
          if (!roster.found) {
            setCodeHint(t('auth.codeMissing'));
            setCodeInvalid(true);
          } else {
            setCodeHint(roster.name ? t('auth.codeMatched', { name: roster.name }) : t('auth.codeFound'));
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
    return () => clearTimeout(timer);
  }, [open, mode, email, gspnId, engineerCode, staffRole, productLine, needsCode, t]);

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
        if (gspnTaken || emailTaken || (needsCode && (codeTaken || codeInvalid))) {
          throw new Error(
            needsCode && (codeTaken || codeInvalid)
              ? codeHint || t('auth.fixCode')
              : gspnTaken && emailTaken
                ? t('auth.bothTaken')
                : gspnTaken
                  ? t('auth.gspnTaken')
                  : t('auth.emailTaken'),
          );
        }
        if (needsCode && !engineerCode.trim()) throw new Error(t('auth.fixCode'));
        const profile = await signUpEmployee({
          email,
          gspnId,
          phone,
          password,
          confirmPassword,
          productLine,
          staffRole,
          engineerCode: needsCode ? engineerCode : '',
        });
        onSuccess?.(profile);
        onClose?.();
      }
    } catch (err) {
      setError(translateAuthError(lang, err?.message));
    } finally {
      setBusy(false);
    }
  }

  const signupBlocked = gspnTaken || emailTaken || (needsCode && (codeTaken || codeInvalid));
  const tabClass = dir === 'rtl' ? 'tracking-normal' : 'uppercase tracking-widest';

  return (
    <div className="fixed inset-0 z-[180] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md" dir={dir}>
      <div className="relative w-full max-w-md rounded-[2rem] border border-white/10 bg-zinc-950 p-6 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 end-4 p-2 rounded-xl bg-zinc-800 text-zinc-400 hover:text-white"
          aria-label={t('auth.close')}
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
            className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-[10px] font-black ${tabClass} ${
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
            className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-[10px] font-black ${tabClass} ${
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
                placeholder={t('auth.loginIdEngineer')}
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
                onChange={(e) => {
                  const next = e.target.value;
                  setStaffRole(next);
                  if (!staffRoleRequiresEngineerCode(next)) {
                    setEngineerCode('');
                    setCodeHint('');
                    setCodeTaken(false);
                    setCodeInvalid(false);
                  }
                }}
                className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3 py-3 text-sm text-white"
              >
                <option value="" disabled>
                  {t('auth.role')}
                </option>
                {Object.values(EMPLOYEE_STAFF_ROLE).map((role) => (
                  <option key={role} value={role}>
                    {roleLabel(t, role)}
                  </option>
                ))}
              </select>
              {needsCode ? (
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
                    <p className={`text-[11px] ${codeTaken || codeInvalid ? 'text-red-400' : 'text-emerald-400/80'}`}>
                      {codeHint}
                    </p>
                  )}
                </div>
              ) : null}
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
                {Object.values(EMPLOYEE_PRODUCT_LINE).map((line) => (
                  <option key={line} value={line}>
                    {productLabel(t, line)}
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
            className={`w-full py-3 rounded-xl bg-blue-600 text-white text-[11px] font-black disabled:opacity-40 ${tabClass}`}
          >
            {busy ? t('auth.wait') : mode === 'login' ? t('auth.submitLogin') : t('auth.submitSignup')}
          </button>
        </form>
      </div>
    </div>
  );
}
