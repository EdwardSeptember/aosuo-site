import { Link } from 'react-router-dom';
import { useLang, pick } from '../../context/LanguageContext';
import { featured } from '../../data';

/** Two full-width 50/50 cards: dark charcoal and warm grey, text top-centred, image bottom. */
export default function FeaturedProducts() {
  const { lang } = useLang();

  return (
    <section className="featured" data-component="featured-products">
      {featured.map((item) => (
        <Link
          key={item.title.en}
          to={item.to}
          className={`featured-card ${item.dark ? 'dark' : 'light'}`}
        >
          <div className="featured-text">
            <h2 className="featured-title">{pick(item.title, lang)}</h2>
            <p className="featured-sub">{pick(item.sub, lang)}</p>
            <span className="featured-link">
              {pick(item.learnMore, lang)} <span aria-hidden="true">&gt;</span>
            </span>
          </div>
          <div className="featured-media">
            <img src={item.image} alt={item.alt} width="1600" height="1200" loading="lazy" decoding="async" />
          </div>
        </Link>
      ))}
    </section>
  );
}
