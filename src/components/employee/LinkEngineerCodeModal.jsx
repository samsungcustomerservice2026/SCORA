'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Link2, X } from 'lucide-react';
import {
  checkEmployeeAvailability,
  linkEmployeeEngineerCode,
  lookupRosterByCode,
} from '../../services/employeeAuthService';
import {
  EMPLOYEE_PRODUCT_LINE,
  EMPLOYEE_STAFF_ROLE,
  staffRoleRequiresEngineerCode,
} from '../../lib/consultants/constants';
import { useLanguage } from '../../lib/i18n/LanguageContext';
import { translateAuthError } from '../../lib/i18n/dictionaries';

/**
 * One-time setup for staff accounts that still need a role.
 * Engineers also bind a roster code. Front desk does not.
 */
export default function LinkEngineerCodeModal({ open, profile, onLinked, onClose }) {
  const { t, lang, dir } = useLanguage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [staffRole, setStaffRole] = useState(profile?.staffRole || '');
  const [engineerCode, setEngineerCode] = useState('');
  const [productLine, setProductLine] = useState(profile?.productLine || '');
  const [codeHint, setCodeHint] = useState('');
  const [codeInvalid, setCodeInvalid] = useState(false);
  const checkSeq = useRef(0);
  const needsCode = staffRoleRequiresEngineerCode(staffRole);

  useEffect(() => {
    if (!open) return undefined;
    const line = profile?.productLine || '';
    const timer = window.setTimeout(() => {
      setProductLine((prev) => prev || line);
      setStaffRole((prev) => prev || profile?.staffRole || '');
      setError('');
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open, profile?.productLine, profile?.staffRole]);

  useEffect(() => {
    if (!open) return undefined;
    const seq = ++checkSeq.current;
    const timer = setTimeout(() => {
      void (async () => {
        if (!needsCode || !engineerCode.trim() || !productLine) {
          setCodeHint('');
          setCodeInvalid(false);
          return;
        }
        try {
          const avail = await checkEmployeeAvailability({ engineerCode });
          if (seq !== checkSeq.current) return;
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
          setCodeHint('');
          setCodeInvalid(false);
        }
      })();
    }, 400);
    return () => clearTimeout(timer);
  }, [open, engineerCode, staffRole, productLine, needsCode, t]);

  if (!open) return null;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (needsCode && codeInvalid) throw new Error(codeHint || t('auth.fixCode'));
      if (needsCode && !engineerCode.trim()) throw new Error(t('auth.fixCode'));
      const updated = await linkEmployeeEngineerCode({
        staffRole,
        engineerCode: needsCode ? engineerCode : '',
        productLine: productLine || profile?.productLine,
      });
      onLinked?.(updated);
    } catch (err) {
      setError(translateAuthError(lang, err?.message));
    } finally {
      setBusy(false);
    }
  }

  const blocked = busy || !staffRole || !productLine || (needsCode && (codeInvalid || !engineerCode.trim()));

  return (
    <div className="fixed inset-0 z-[185] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md" dir={dir}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="link-code-title"
        className="relative w-full max-w-md rounded-[2rem] border border-cyan-500/20 bg-zinc-950 p-6 shadow-2xl space-y-5"
      >
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 end-4 p-2 rounded-xl bg-zinc-800 text-zinc-400 hover:text-white"
            aria-label={t('auth.close')}
          >
            <X className="w-4 h-4" />
          </button>
        ) : null}

        <div className="space-y-2 pe-8">
          <div className="w-11 h-11 rounded-xl bg-cyan-600/20 border border-cyan-500/30 flex items-center justify-center text-cyan-300">
            <Link2 className="w-5 h-5" />
          </div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-cyan-400">{t('auth.setup')}</p>
          <h2 id="link-code-title" className="text-xl font-black text-white tracking-tight">
            {staffRole === EMPLOYEE_STAFF_ROLE.FRONT_DESK ? t('auth.linkFrontTitle') : t('auth.linkTitle')}
          </h2>
          <p className="text-sm text-zinc-400 leading-relaxed">
            {staffRole === EMPLOYEE_STAFF_ROLE.FRONT_DESK ? t('auth.linkFrontBody') : t('auth.linkBody')}
          </p>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <select
            required
            value={staffRole}
            onChange={(e) => {
              const next = e.target.value;
              setStaffRole(next);
              if (!staffRoleRequiresEngineerCode(next)) {
                setEngineerCode('');
                setCodeHint('');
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
                {role === EMPLOYEE_STAFF_ROLE.FRONT_DESK ? t('auth.roleFrontDesk') : t('auth.roleEngineer')}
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
                  codeInvalid ? 'border-red-500/50' : 'border-white/10'
                }`}
                autoComplete="off"
              />
              {codeHint && (
                <p className={`text-[11px] ${codeInvalid ? 'text-red-400' : 'text-emerald-400/80'}`}>
                  {codeHint}
                </p>
              )}
            </div>
          ) : null}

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
                {line === EMPLOYEE_PRODUCT_LINE.CE ? t('auth.productCe') : t('auth.productMx')}
              </option>
            ))}
          </select>

          {error && <p className="text-xs text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={blocked}
            className="w-full py-3 rounded-xl bg-cyan-600 text-white text-[11px] font-black uppercase tracking-widest disabled:opacity-40"
          >
            {busy ? t('auth.linkWait') : t('auth.linkSubmit')}
          </button>
        </form>
      </div>
    </div>
  );
}
