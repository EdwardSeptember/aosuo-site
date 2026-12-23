import Reveal from '../common/Reveal';
import { useLang, pick } from '../../context/LanguageContext';
import { craft } from '../../data';

export default function CraftSection() {
  const { lang } = useLang();

  return (
    <section className="craft" data-component="craft-section">
      <div className="container">
        <div className="craft-grid">
          <Reveal className="craft-copy">
            <p className="eyebrow">{pick(craft.eyebrow, lang)}</p>
            <h2>{pick(craft.title, lang)}</h2>
            {craft.body.map((paragraph, index) => (
              <p key={index}>{pick(paragraph, lang)}</p>
            ))}
          </Reveal>
          <Reveal className="craft-media" delay={120}>
            <img src={craft.image} alt="AOSUO knee joint" loading="lazy" decoding="async" />
          </Reveal>
        </div>

        <div className="craft-capabilities">
          {craft.capabilities.map((capability, index) => (
            <Reveal key={index} className="cap" delay={index * 110}>
              <span className="cap-num">0{index + 1}</span>
              <h3>{pick(capability.title, lang)}</h3>
              <p>{pick(capability.body, lang)}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
