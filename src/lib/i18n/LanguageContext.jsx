'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  SCORA_LANG_STORAGE_KEY,
  normalizeLang,
  translate,
} from './dictionaries';

const LanguageContext = createContext({
  lang: 'en',
  setLang: () => {},
  t: (key) => key,
  dir: 'ltr',
});

function applyDocumentLang(lang) {
  if (typeof document === 'undefined') return;
  const next = normalizeLang(lang);
  const dir = next === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.lang = next;
  document.documentElement.dir = dir;
  if (document.body) document.body.dir = dir;
}

function readStoredLang() {
  if (typeof window === 'undefined') return 'en';
  try {
    return normalizeLang(localStorage.getItem(SCORA_LANG_STORAGE_KEY));
  } catch {
    return 'en';
  }
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState('en');

  useEffect(() => {
    const stored = readStoredLang();
    setLangState(stored);
    applyDocumentLang(stored);
  }, []);

  const setLang = useCallback((next) => {
    const normalized = normalizeLang(next);
    setLangState(normalized);
    applyDocumentLang(normalized);
    try {
      localStorage.setItem(SCORA_LANG_STORAGE_KEY, normalized);
    } catch {
      /* ignore */
    }
  }, []);

  const t = useCallback((key, vars) => translate(lang, key, vars), [lang]);
  const dir = lang === 'ar' ? 'rtl' : 'ltr';

  const value = useMemo(() => ({ lang, setLang, t, dir }), [lang, setLang, t, dir]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}
