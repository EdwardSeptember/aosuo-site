import { Link } from 'react-router-dom';
import { useLang, pick } from '../../context/LanguageContext';
import { productCategories } from '../../data/products';

export default function ProductCard({ product, showCat = true }) {
  const { lang } = useLang();
  const cat = productCategories.find((c) => c.id === product.cat);
  const catLabel = cat ? pick(cat, lang) : product.cat;

  return (
    <Link to={`/products/${product.id}`} className="pcard" aria-label={product.zh}>
      <span className="pcard-media">
        {showCat && <span className="pcard-cat">{catLabel}</span>}
        {product.image ? (
          <img src={product.image} alt={product.zh} loading="lazy" decoding="async" />
        ) : (
          <span className="pcard-noimg">AOSUO</span>
        )}
      </span>
      <span className="pcard-body">
        <span className="pcard-name">{lang === 'zh' ? product.zh : product.en}</span>
        <span className="pcard-en">{lang === 'zh' ? product.en : product.zh}</span>
        <span className="pcard-foot">
          {product.model ? <span className="pcard-model">{product.model}</span> : <span />}
          <span className="pcard-arrow" aria-hidden="true">
            &rarr;
          </span>
        </span>
      </span>
    </Link>
  );
}
