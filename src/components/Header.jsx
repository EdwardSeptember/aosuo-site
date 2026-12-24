import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useLang, pick } from '../context/LanguageContext';
import { nav } from '../data';

export default function Header() {
  const { lang, setLang } = useLang();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`header${scrolled ? ' scrolled' : ''}`}>
      <div className="header-inner">
        <Link to="/" className="brand" aria-label="Edward Prosthetics &amp; Orthotics">
          <img
            className="brand-logo"
            src="/assets/images/brand/edward-lockup.png"
            alt="Edward Prosthetics &amp; Orthotics"
          />
        </Link>

        <nav className="nav" aria-label="Primary">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              {pick(item.label, lang)}
            </NavLink>
          ))}
        </nav>

        <div className="header-right">
          <button
            type="button"
            className="lang-toggle"
            onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')}
            aria-label="Switch language"
          >
            <span className={lang === 'zh' ? 'on' : ''}>中</span>
            <span className="sep">/</span>
            <span className={lang === 'en' ? 'on' : ''}>EN</span>
          </button>
          <Link to="/contact" className="quote-btn">
            {pick({ zh: '获取报价', en: 'Request Quote' }, lang)}
          </Link>
        </div>
      </div>
    </header>
  );
}
