import { useEffect } from 'react';

const SITE = 'https://aosuo-site.edward-aosuo.workers.dev';

function setMeta(selector, attr, value) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    const m = /^meta\[(?:property|name)="([^"]+)"\]$/.exec(selector);
    if (m) {
      if (selector.includes('property=')) el.setAttribute('property', m[1]);
      else el.setAttribute('name', m[1]);
      document.head.appendChild(el);
    }
  }
  if (el) el.setAttribute(attr, value);
}

// 每个页面调用一次：设置标题、描述、canonical、og 信息，可选注入 JSON-LD
export function useSeo({ title, description, jsonLd }) {
  useEffect(() => {
    if (title) {
      document.title = title;
      setMeta('meta[property="og:title"]', 'content', title);
      setMeta('meta[name="twitter:title"]', 'content', title);
    }
    if (description) {
      setMeta('meta[name="description"]', 'content', description);
      setMeta('meta[property="og:description"]', 'content', description);
      setMeta('meta[name="twitter:description"]', 'content', description);
    }
    const url = new URL(window.location.href);
    const canonical = SITE + url.pathname + (url.searchParams.get('lang') === 'en' ? '?lang=en' : '');
    const canon = document.head.querySelector('link[rel="canonical"]');
    if (canon) canon.setAttribute('href', canonical);
    setMeta('meta[property="og:url"]', 'content', canonical);

    let script = document.getElementById('page-jsonld');
    if (jsonLd) {
      if (!script) {
        script = document.createElement('script');
        script.type = 'application/ld+json';
        script.id = 'page-jsonld';
        document.head.appendChild(script);
      }
      script.textContent = JSON.stringify(jsonLd);
    } else if (script) {
      script.remove();
    }
  }, [title, description, jsonLd]);
}

export { SITE };
