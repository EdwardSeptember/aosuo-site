import { Link } from 'react-router-dom';
import Reveal from '../common/Reveal';
import { useLang, pick } from '../../context/LanguageContext';
import { productsSection, products } from '../../data';

export default function ProductShowcase() {
  const { lang } = useLang();

  return (
    <section className="showcase" data-component="product-showcase">
      <div className="container">
        <Reveal className="section-head">
          <p className="eyebrow">{pick(productsSection.eyebrow, lang)}</p>
          <h2>{pick(productsSection.title, lang)}</h2>
        </Reveal>

        <div className="showcase-grid">
          {products.map((product, index) => (
            <Reveal key={index} delay={index * 110}>
              <Link to="/products" className="product-card">
                <div className="product-media">
                  <img src={product.image} alt={product.title.en} loading="lazy" decoding="async" />
                </div>
                <div className="product-body">
                  <h3>{pick(product.title, lang)}</h3>
                  <p>{pick(product.line, lang)}</p>
                  <span className="product-link">
                    {pick(productsSection.link, lang)} <span aria-hidden="true">&rarr;</span>
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
