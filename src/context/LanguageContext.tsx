import React, { createContext, useContext, useEffect, useState } from 'react';
import { Language } from '../types';
import { getR5Copy, R5_COPY_ES, R5Copy } from '../data/config';

const SITE_LANG_STORAGE_KEY = 'perquin_site_lang_v1';

function readStoredLanguage(): Language | null {
  if (typeof window === 'undefined') return null;
  try {
    const saved = window.localStorage.getItem(SITE_LANG_STORAGE_KEY);
    if (saved === 'es' || saved === 'en') return saved;
  } catch {
    // ignore storage errors
  }
  return null;
}

function persistLanguage(next: Language): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SITE_LANG_STORAGE_KEY, next);
  } catch {
    // ignore storage errors
  }
}

interface LanguageContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  r5: R5Copy;
}

const LanguageContext = createContext<LanguageContextType>({
  lang: 'es',
  setLang: () => {},
  toggleLang: () => {},
  r5: R5_COPY_ES,
});

export const LanguageProvider: React.FC<{
  children: React.ReactNode;
  initialLang?: Language;
}> = ({ children, initialLang }) => {
  const [lang, setLangState] = useState<Language>(() => {
    const resolved = initialLang ?? readStoredLanguage() ?? 'es';
    if (typeof document !== 'undefined') {
      document.documentElement.lang = resolved;
    }
    return resolved;
  });

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const setLang = (next: Language) => {
    persistLanguage(next);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = next;
    }
    setLangState(next);
  };

  const toggleLang = () => {
    setLangState((prev) => {
      const next: Language = prev === 'es' ? 'en' : 'es';
      persistLanguage(next);
      if (typeof document !== 'undefined') {
        document.documentElement.lang = next;
      }
      return next;
    });
  };

  const r5 = getR5Copy(lang);

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, r5 }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
