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
});

function applyDocumentLang(lang) {
  if (typeof document === 'undefined') return;
  const next = normalizeLang(lang);
  document.documentElement.lang = next;
  // Always LTR — never let Arabic OS/browser flip the shell.
  document.documentElement.dir = 'ltr';
  if (document.body) document.body.dir = 'ltr';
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

  const t = useCallback((key) => translate(lang, key), [lang]);

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}
