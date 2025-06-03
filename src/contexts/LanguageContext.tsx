'use client';

import type { Dispatch, ReactNode, SetStateAction} from 'react';
import React, { createContext, useContext, useState, useEffect } from 'react';
import enMessages from '@/locales/en.json';
import ptBRMessages from '@/locales/pt-BR.json';

export type Locale = 'en' | 'pt-BR';

interface LanguageContextType {
  locale: Locale;
  setLocale: Dispatch<SetStateAction<Locale>>;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const translations: Record<Locale, Record<string, string>> = {
  en: enMessages,
  'pt-BR': ptBRMessages,
};

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>('en'); // Default to English

  useEffect(() => {
    const storedLocale = localStorage.getItem('app-locale') as Locale | null;
    if (storedLocale && (storedLocale === 'en' || storedLocale === 'pt-BR')) {
      setLocale(storedLocale);
    } else {
      // Basic browser language detection
      const browserLang = navigator.language.split('-')[0];
      if (browserLang === 'pt') {
        setLocale('pt-BR');
      } else {
        setLocale('en');
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('app-locale', locale);
    document.documentElement.lang = locale;
  }, [locale]);

  const t = (key: string, params?: Record<string, string | number>): string => {
    const message = translations[locale]?.[key] || key;
    if (params) {
      return Object.entries(params).reduce((acc, [paramKey, paramValue]) => {
        return acc.replace(`{${paramKey}}`, String(paramValue));
      }, message);
    }
    return message;
  };

  return (
    <LanguageContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
