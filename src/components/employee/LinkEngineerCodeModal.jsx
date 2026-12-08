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
  EMPLOYEE_PRODUCT_LINE_LABELS,
  EMPLOYEE_STAFF_ROLE,
  EMPLOYEE_STAFF_ROLE_LABELS,
} from '../../lib/consultants/constants';

/**
 * One-time bind for legacy staff accounts that have GSPN but no engineerCode yet.
 */
export default function LinkEngineerCodeModal({ open, profile, onLinked, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [staffRole, setStaffRole] = useState('');
  const [engineerCode, setEngineerCode] = useState('');
  const [productLine, setProductLine] = useState(profile?.productLine || '');
  const [codeHint, setCodeHint] = useState('');
  const [codeInvalid, setCodeInvalid] = useState(false);
  const checkSeq = useRef(0);

  useEffect(() => {
    if (!open) return undefined;
    const line = profile?.productLine || '';
    // Defer so open-driven sync never races React mount.
    const t = window.setTimeout(() => {
      setProductLine((prev) => prev || line);
      setError('');
    }, 0);
    return () => window.clearTimeout(t);
  }, [open, profile?.productLine]);

  useEffect(() => {
    if (!open) return undefined;
    const seq = ++checkSeq.current;
    const t = setTimeout(() => {
      void (async () => {
        if (!engineerCode.trim() || !staffRole || !productLine) {
          setCodeHint('');
          setCodeInvalid(false);
          return;
        }
        try {
          const avail = await checkEmployeeAvailability({ engineerCode });
          if (seq !== checkSeq.current) return;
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
          setCodeHint('');
          setCodeInvalid(false);
        }
      })();
    }, 400);
    return () => clearTimeout(t);
  }, [open, engineerCode, staffRole, productLine]);

  if (!open) return null;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (codeInvalid) throw new Error(codeHint || 'Fix the engineer code before continuing.');
      const updated = await linkEmployeeEngineerCode({
        staffRole,
        engineerCode,
        productLine: productLine || profile?.productLine,
      });
      onLinked?.(updated);
    } catch (err) {
      setError(err?.message || 'Could not link engineer code');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[185] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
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
            className="absolute top-4 right-4 p-2 rounded-xl bg-zinc-800 text-zinc-400 hover:text-white"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        ) : null}

        <div className="space-y-2 pr-8">
          <div className="w-11 h-11 rounded-xl bg-cyan-600/20 border border-cyan-500/30 flex items-center justify-center text-cyan-300">
            <Link2 className="w-5 h-5" />
          </div>
          <p className="text-[10px] font-black uppercase tracking-[0.35em] text-cyan-400">One-time setup</p>
          <h2 id="link-code-title" className="text-xl font-black text-white tracking-tight">
            Link your engineer code
          </h2>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Your GSPN account ({profile?.gspnId || profile?.email || 'staff'}) needs a roster code
            bound once. After this, you can sign in with GSPN, email, or the code — you will not be
            asked again.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <select
            required
            value={staffRole}
            onChange={(e) => setStaffRole(e.target.value)}
            className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3 py-3 text-sm text-white"
          >
            <option value="" disabled>
              Role — Engineer or Front desk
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
              placeholder="Engineer code (mandatory)"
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

          <select
            required
            value={productLine}
            onChange={(e) => setProductLine(e.target.value)}
            className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3 py-3 text-sm text-white"
          >
            <option value="" disabled>
              Product line — MX or CE (DA & AV)
            </option>
            {Object.values(EMPLOYEE_PRODUCT_LINE).map((p) => (
              <option key={p} value={p}>
                {EMPLOYEE_PRODUCT_LINE_LABELS[p]}
              </option>
            ))}
          </select>

          {error && <p className="text-xs text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={busy || codeInvalid || !staffRole || !engineerCode.trim() || !productLine}
            className="w-full py-3 rounded-xl bg-cyan-600 text-white text-[11px] font-black uppercase tracking-widest disabled:opacity-40"
          >
            {busy ? 'Linking…' : 'Link code to my account'}
          </button>
        </form>
      </div>
    </div>
  );
}
