import { Link } from 'react-router-dom';
import { useLang, pick } from '../../context/LanguageContext';
import { hero } from '../../data';

/** Dark full-screen hero with a slow metallic sheen and a staggered text reveal. */
export default function Hero() {
  const { lang } = useLang();

  return (
    <section className="hero" data-component="hero-section">
      <div className="hero-bg" aria-hidden="true" />
      <div className="hero-content">
        <p className="hero-eyebrow anim" style={{ animationDelay: '0.05s' }}>
          {pick(hero.eyebrow, lang)}
        </p>
        <h1 className="hero-title anim" style={{ animationDelay: '0.15s' }}>
          {pick(hero.headline, lang)}
        </h1>
        <p className="hero-sub anim" style={{ animationDelay: '0.32s' }}>
          {pick(hero.sub, lang)}
        </p>
        <div className="hero-actions anim" style={{ animationDelay: '0.48s' }}>
          <Link to="/contact" className="btn-primary">
            {pick(hero.ctaPrimary, lang)}
          </Link>
          <Link to="/products" className="btn-ghost">
            {pick(hero.ctaSecondary, lang)}
          </Link>
        </div>
      </div>
      <div className="hero-scroll" aria-hidden="true">
        <span />
      </div>
    </section>
  );
}
