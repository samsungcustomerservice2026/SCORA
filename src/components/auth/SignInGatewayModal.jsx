'use client';

import React from 'react';
import { X, Shield, UserRound, ExternalLink } from 'lucide-react';

/**
 * Portal Sign in gateway — pick Staff account or Admin portal.
 * Admin keeps the dedicated /admin login; staff opens the employee auth modal.
 */
export default function SignInGatewayModal({ open, onClose, onChooseStaff, onChooseAdmin }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[180] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="signin-gateway-title"
        className="relative w-full max-w-lg rounded-[2rem] border border-white/10 bg-zinc-950 p-6 shadow-2xl space-y-5"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl bg-zinc-800 text-zinc-400 hover:text-white"
          aria-label="Close sign in options"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-2 pr-10">
          <p className="text-[10px] font-black uppercase tracking-[0.35em] text-cyan-400">Sign in</p>
          <h2 id="signin-gateway-title" className="text-2xl font-black text-white tracking-tight">
            Choose where to sign in
          </h2>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Staff use a GSPN account on the main portal. Admins open the separate Admin Portal login
            (same screen as <span className="text-zinc-200 font-mono text-xs">/admin</span>).
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              onChooseStaff?.();
              onClose?.();
            }}
            className="group text-left rounded-2xl border border-white/10 bg-zinc-900/80 p-5 hover:border-cyan-500/50 hover:bg-zinc-900 transition-all space-y-3"
          >
            <div className="w-11 h-11 rounded-xl bg-cyan-600/20 border border-cyan-500/30 flex items-center justify-center text-cyan-300 group-hover:bg-cyan-600/30">
              <UserRound className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-black text-white uppercase tracking-widest">Staff account</p>
              <p className="text-xs text-zinc-500 leading-relaxed">
                Engineer or front desk — GSPN / email login for My Knowledge and profile.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onChooseAdmin?.();
              onClose?.();
            }}
            className="group text-left rounded-2xl border border-amber-500/25 bg-amber-500/5 p-5 hover:border-amber-400/60 hover:bg-amber-500/10 transition-all space-y-3"
          >
            <div className="w-11 h-11 rounded-xl bg-amber-600/20 border border-amber-500/30 flex items-center justify-center text-amber-300 group-hover:bg-amber-600/30">
              <Shield className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-black text-white uppercase tracking-widest flex items-center gap-2">
                Admin portal
                <ExternalLink className="w-3.5 h-3.5 text-amber-400/80" />
              </p>
              <p className="text-xs text-zinc-500 leading-relaxed">
                Operations login for uploads, winners, surveys, and system tools.
              </p>
            </div>
          </button>
        </div>

        <p className="text-[11px] text-zinc-600 text-center">
          Bookmark tip: Admin Portal is always available at /admin
        </p>
      </div>
    </div>
  );
}
