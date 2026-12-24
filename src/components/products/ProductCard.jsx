import { Link } from 'react-router-dom';
import { useLang, pick } from '../../context/LanguageContext';
import { productCategories } from '../../data/products';
import { materialLabel, splitModel } from '../../data/variants';

// product：默认变体（展示名称与图片）
// variants：合并组里的全部变体（多于 1 个时显示材质选择）
export default function ProductCard({ product, variants, showCat = true }) {
  const { lang } = useLang();
  const cat = productCategories.find((c) => c.id === product.cat);
  const catLabel = cat ? pick(cat, lang) : product.cat;

  const media = (
    <span className="pcard-media">
      {showCat && <span className="pcard-cat">{catLabel}</span>}
      {product.image ? (
        <img src={product.image} alt={product.zh} loading="lazy" decoding="async" />
      ) : (
        <span className="pcard-noimg">AOSUO</span>
      )}
    </span>
  );

  const vlist = variants && variants.length > 1 ? variants : null;

  if (!vlist) {
    return (
      <Link to={`/products/${product.id}`} className="pcard" aria-label={product.zh}>
        {media}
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

  const base = splitModel(product.model)?.base || product.model;
  return (
    <div className="pcard pcard-group">
      <Link to={`/products/${product.id}`} className="pcard-media-link" aria-label={product.zh}>
        {media}
      </Link>
      <div className="pcard-body">
        <Link to={`/products/${product.id}`} className="pcard-name-link">
          <span className="pcard-name">{lang === 'zh' ? product.zh : product.en}</span>
          <span className="pcard-en">{lang === 'zh' ? product.en : product.zh}</span>
        </Link>
        <div className="pcard-foot pcard-foot-group">
          <span className="pcard-model">{base}</span>
          <span className="pcard-mats" role="group" aria-label={lang === 'zh' ? '选择材质' : 'Choose a material'}>
            {vlist.map((v) => {
              const sm = splitModel(v.model);
              const suf = sm?.suffix;
              return (
                <Link
                  key={v.id}
                  to={`/products/${v.id}`}
                  className="pcard-mat"
                  title={v.model}
                >
                  <b>{sm?.raw || suf}</b>
                  {materialLabel(suf, lang)}
                </Link>
              );
            })}
          </span>
        </div>
      </div>
    </div>
  );
}
