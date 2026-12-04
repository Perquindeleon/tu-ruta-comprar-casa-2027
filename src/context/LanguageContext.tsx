import React, { createContext, useContext, useState } from 'react';
import { Language } from '../types';
import { getR5Copy, R5_COPY_ES, R5Copy } from '../data/config';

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
}> = ({ children, initialLang = 'es' }) => {
  const [lang, setLang] = useState<Language>(initialLang);

  const toggleLang = () => {
    setLang((prev) => (prev === 'es' ? 'en' : 'es'));
  };

  const r5 = getR5Copy(lang);

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, r5 }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
