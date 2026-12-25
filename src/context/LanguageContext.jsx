import { createContext, useContext, useEffect, useState } from 'react';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    try {
      // URL 上的 ?lang=en 优先（供分享链接 / hreflang 使用），其次才是上次的选择
      const q = new URLSearchParams(window.location.search).get('lang');
      if (q === 'en') return 'en';
      if (q === 'zh') return 'zh';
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
    // 把语言同步到 URL（?lang=en），方便分享与搜索引擎区分两种语言版本
    try {
      const url = new URL(window.location.href);
      if (lang === 'en') url.searchParams.set('lang', 'en');
      else url.searchParams.delete('lang');
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
      const canon = document.querySelector('link[rel="canonical"]');
      if (canon) canon.setAttribute('href', url.origin + url.pathname + url.search);
    } catch (err) {
      /* ignore */
    }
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
