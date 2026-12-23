import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLang, pick } from '../context/LanguageContext';
import { productCategories, allProducts } from '../data/products';
import ProductCard from '../components/products/ProductCard';
import './products.css';
import './productDetail.css';

const UI = {
  home: { zh: '首页', en: 'Home' },
  products: { zh: '产品中心', en: 'Product Center' },
  model: { zh: '型号', en: 'Model' },
  specs: { zh: '技术参数', en: 'Specifications' },
  sizes: { zh: '尺码表', en: 'Size chart' },
  specsCount: { zh: '项', en: 'items' },
  cert: { zh: 'ISO 9001 · ISO 13485 · CE · TÜV 现场认证', en: 'ISO 9001 · ISO 13485 · CE · TÜV field certified' },
  quote: { zh: '获取报价', en: 'Request quote' },
  whatsapp: { zh: 'WhatsApp 咨询', en: 'WhatsApp us' },
  note: {
    zh: '价格与交期随配置和数量变化，工作日 1 天内回复；也支持 OEM / ODM 与中性包装。',
    en: 'Price and lead time depend on configuration and quantity. We reply within one working day; OEM / ODM and neutral packing available.',
  },
  nospec: {
    zh: '该型号的完整参数表还在整理中，可以直接向我们索取规格书与图纸。',
    en: 'The full datasheet for this model is being prepared — ask us and we will send specifications and drawings.',
  },
  related: { zh: '同系列产品', en: 'More in this line' },
  viewAll: { zh: '查看全部', en: 'View all' },
  missingTitle: { zh: '没有找到这个产品', en: 'Product not found' },
  missingText: { zh: '它可能已下架或链接有误。', en: 'It may have been removed or the link is wrong.' },
  back: { zh: '返回产品中心', en: 'Back to Product Center' },
};

const SIZE_COLS = {
  尺码: 'Size',
  '高(CM)': 'Height (cm)',
  '大腿围(CM)': 'Thigh circumference (cm)',
  '小腿围(CM)': 'Calf circumference (cm)',
  '下口内直径(CM)': 'Lower opening Ø (cm)',
  '上口内直径(CM)': 'Upper opening Ø (cm)',
  '上腿围(CM)': 'Upper circumference (cm)',
  '腿肚围长(CM)': 'Calf length (cm)',
  规格: 'Specification',
  '测量围度 (cm)': 'Measured size (cm)',
  货号: 'Part No.',
};

export default function ProductDetailPage() {
  const { slug } = useParams();
  const { lang } = useLang();
  const [idx, setIdx] = useState(0);

  const product = useMemo(() => allProducts.find((p) => p.id === slug), [slug]);

  useEffect(() => {
    window.scrollTo(0, 0);
    setIdx(0);
  }, [slug]);

  if (!product) {
    return (
      <section className="pd-page">
        <div className="container pd-missing">
          <h1>{pick(UI.missingTitle, lang)}</h1>
          <p>{pick(UI.missingText, lang)}</p>
          <Link className="pd-btn primary" to="/products">
            {pick(UI.back, lang)}
          </Link>
        </div>
      </section>
    );
  }

  const cat = productCategories.find((c) => c.id === product.cat);
  const catLabel = cat ? pick(cat, lang) : product.cat;
  const images = (product.images && product.images.length ? product.images : [product.image]).filter(Boolean);
  const specs = product.specs || [];
  const sizes = product.sizes;
  const name = lang === 'zh' ? product.zh : product.en;
  const altName = lang === 'zh' ? product.en : product.zh;

  const related = allProducts
    .filter((p) => p.cat === product.cat && p.id !== product.id)
    .slice(0, 4);

  return (
    <section className="pd-page" data-component="product-detail">
      <div className="container">
        <nav className="pd-crumb" aria-label="breadcrumb">
          <Link to="/">{pick(UI.home, lang)}</Link>
          <span aria-hidden="true">/</span>
          <Link to="/products">{pick(UI.products, lang)}</Link>
          <span aria-hidden="true">/</span>
          <Link to={`/products?cat=${product.cat}`}>{catLabel}</Link>
          <span aria-hidden="true">/</span>
          <span className="current">{name}</span>
        </nav>

        <div className="pd-hero">
          <div className="pd-gallery">
            <div className="pd-stage">
              <span className="pd-stage-tag">
                <i />
                {catLabel}
              </span>
              {images.length > 0 ? (
                <img src={images[Math.min(idx, images.length - 1)]} alt={name} />
              ) : (
                <span className="pd-stage-empty">AOSUO</span>
              )}
            </div>
            {images.length > 1 && (
              <div className="pd-thumbs">
                {images.map((src, i) => (
                  <button
                    key={src}
                    type="button"
                    className={`pd-thumb${i === idx ? ' active' : ''}`}
                    onClick={() => setIdx(i)}
                    aria-label={`${name} ${i + 1}`}
                  >
                    <img src={src} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="pd-info">
            <Link className="pd-cat" to={`/products?cat=${product.cat}`}>
              {catLabel}
            </Link>
            <h1 className="pd-title">{name}</h1>
            <p className="pd-sub">{altName}</p>

            <div className="pd-tags">
              {product.model && (
                <span className="pd-model">
                  <small>{pick(UI.model, lang)}</small>
                  {product.model}
                </span>
              )}
              <span className="pd-cert">
                <i />
                {pick(UI.cert, lang)}
              </span>
            </div>

            {specs.length > 0 && (
              <>
                <div className="pd-specs-head">
                  <h2>{pick(UI.specs, lang)}</h2>
                  <span>
                    {specs.length} {pick(UI.specsCount, lang)}
                  </span>
                </div>
                <dl className="pd-specs">
                  {specs.map((row, i) => (
                    <div className="pd-spec" key={`${row.en[0]}-${i}`}>
                      <dt>{pick({ zh: row.zh[0], en: row.en[0] }, lang)}</dt>
                      <dd>{pick({ zh: row.zh[1], en: row.en[1] }, lang)}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}

            {sizes && sizes.rows && sizes.rows.length > 0 && (
              <>
                <div className={`pd-specs-head${specs.length > 0 ? ' pd-specs-head-sub' : ''}`}>
                  <h2>{pick(UI.sizes, lang)}</h2>
                  <span>
                    {sizes.rows.length} {pick(UI.specsCount, lang)}
                  </span>
                </div>
                <div className="pd-table-wrap">
                  <table className="pd-table">
                    <thead>
                      <tr>
                        {sizes.cols.map((c, i) => (
                          <th key={i}>{lang === 'en' ? SIZE_COLS[c] || c : c}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {sizes.rows.map((row, ri) => (
                        <tr key={ri}>
                          {row.map((v, ci) => (
                            <td key={ci}>{v}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {sizes.note && <p className="pd-table-note">{sizes.note}</p>}
                </div>
              </>
            )}

            {specs.length === 0 && !(sizes && sizes.rows && sizes.rows.length > 0) && (
              <p className="pd-nospec">{pick(UI.nospec, lang)}</p>
            )}

            <div className="pd-actions">
              <Link className="pd-btn primary" to="/contact">
                {pick(UI.quote, lang)} <span aria-hidden="true">&#8599;</span>
              </Link>
              <a
                className="pd-btn ghost"
                href={`https://wa.me/8619312548860?text=${encodeURIComponent(
                  `Hello AOSUO, I'm interested in ${product.en}${product.model ? ` (${product.model})` : ''}.`
                )}`}
                target="_blank"
                rel="noreferrer"
              >
                {pick(UI.whatsapp, lang)}
              </a>
            </div>
            <p className="pd-note">{pick(UI.note, lang)}</p>
          </div>
        </div>

        {related.length > 0 && (
          <div className="pd-related">
            <div className="pd-related-head">
              <h2>{pick(UI.related, lang)}</h2>
              <Link className="pd-related-more" to={`/products?cat=${product.cat}`}>
                {pick(UI.viewAll, lang)} <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
            <div className="pd-related-grid">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} showCat={false} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
