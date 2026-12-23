import { Link } from 'react-router-dom';
import Reveal from '../common/Reveal';
import { useLang, pick } from '../../context/LanguageContext';
import { cta } from '../../data';

export default function CtaBand() {
  const { lang } = useLang();

  return (
    <section className="cta-band" data-component="cta-band">
      <div className="container">
        <Reveal className="cta-inner">
          <h2>{pick(cta.title, lang)}</h2>
          <p>{pick(cta.sub, lang)}</p>
          <Link to="/contact" className="btn-primary">
            {pick(cta.button, lang)}
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
