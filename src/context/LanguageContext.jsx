import { createContext, useContext, useEffect, useState } from 'react';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    try {
      return window.localStorage.getItem('aosuo-lang') === 'en' ? 'en' : 'zh';
    } catch (err) {
      return 'zh';
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem('aosuo-lang', lang);
    } catch (err) {
      /* storage unavailable */
    }
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  }, [lang]);

  return <LanguageContext.Provider value={{ lang, setLang }}>{children}</LanguageContext.Provider>;
}

export function useLang() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLang must be used within LanguageProvider');
  return ctx;
}

export function pick(value, lang) {
  if (value == null) return '';
  return typeof value === 'string' ? value : value[lang] ?? value.zh ?? '';
}
