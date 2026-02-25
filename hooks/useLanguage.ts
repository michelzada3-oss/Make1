
import React, { createContext, useState, useContext, ReactNode } from 'react';
import { translations, TranslationKey } from '../i18n/translations';

type Language = 'pt' | 'en' | 'es';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

// Helper function to detect language synchronously
const getInitialLanguage = (): Language => {
  try {
    // 1. Check LocalStorage (User Override)
    const storedLang = localStorage.getItem('glowai_language');
    if (storedLang && ['pt', 'en', 'es'].includes(storedLang)) {
      return storedLang as Language;
    }

    // 2. Check Device Language
    const deviceLang = navigator.language || navigator.languages?.[0] || '';
    const langCode = deviceLang.split('-')[0].toLowerCase();

    if (langCode === 'en') return 'en';
    if (langCode === 'es') return 'es';
    
    // Default/Fallback to PT
    return 'pt';
  } catch (e) {
    return 'pt';
  }
};

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Initialize state directly with the detection logic
  const [language, setLanguageState] = useState<Language>(getInitialLanguage);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('glowai_language', lang);
  };

  const t = (key: TranslationKey) => {
    // Return translation or fallback to Portuguese or key
    return translations[language][key] || translations['pt'][key] || key;
  };

  return React.createElement(
    LanguageContext.Provider,
    { value: { language, setLanguage, t } },
    children
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
