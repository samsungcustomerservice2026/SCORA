'use client';

import React from 'react';
import { useLanguage } from '../../lib/i18n/LanguageContext';

/**
 * Fixed EN / ع toggle on the start edge. English is LTR; Arabic is RTL.
 */
export default function LanguageToggle({ className = '' }) {
  const { lang, setLang, t } = useLanguage();
  const isAr = lang === 'ar';

  return (
    <button
      type="button"
      onClick={() => setLang(isAr ? 'en' : 'ar')}
      aria-label={isAr ? t('lang.toggleToEn') : t('lang.toggleToAr')}
      title={isAr ? t('lang.toggleToEn') : t('lang.toggleToAr')}
      className={`fixed bottom-4 start-4 z-[45] h-11 w-11 rounded-full border border-white/20 bg-zinc-950/95 text-white text-[11px] font-black tracking-wide shadow-[0_8px_24px_rgba(0,0,0,0.55)] backdrop-blur-md hover:border-cyan-400/50 hover:bg-zinc-900 touch-manipulation ${className}`}
      style={{ marginBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      {isAr ? 'EN' : 'ع'}
    </button>
  );
}
