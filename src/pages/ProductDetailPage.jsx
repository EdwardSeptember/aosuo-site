import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLang, pick } from '../context/LanguageContext';
import { useQuoteCart } from '../context/QuoteCartContext';
import { productCategories, allProducts, catalog } from '../data/products';
import { variantsOf, splitModel, materialLabel } from '../data/variants';
import ProductCard from '../components/products/ProductCard';
import { specOptions, specColHint } from '../components/quote/specs';
import { useSeo, SITE } from '../seo';
import './products.css';
import './productDetail.css';

const UI = {
  home: { zh: '首页', en: 'Home' },
  products: { zh: '产品中心', en: 'Product Center' },
  model: { zh: '型号', en: 'Model' },
  specs: { zh: '技术参数', en: 'Specifications' },
  sizes: { zh: '尺码表', en: 'Size chart' },
  descTitle: { zh: '产品说明', en: 'Description' },
  specsCount: { zh: '项', en: 'items' },
  cert: { zh: 'ISO 9001 · ISO 13485 · CE · TÜV 现场认证', en: 'ISO 9001 · ISO 13485 · CE · TÜV field certified' },
  quote: { zh: '获取报价', en: 'Request quote' },
  addQuote: { zh: '加入询价单', en: 'Add to Quote List' },
  spec: { zh: '规格', en: 'Specification' },
  specChoose: { zh: '请选择规格', en: 'Select a specification' },
  specCount: { zh: '个规格', en: 'options' },
  qty: { zh: '数量', en: 'Quantity' },
  unit: { zh: '件', en: 'pcs' },
  whatsapp: { zh: 'WhatsApp 咨询', en: 'WhatsApp us' },
  unitPrice: { zh: '单价', en: 'Unit price' },
  material: { zh: '材质', en: 'Material' },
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
  const { add } = useQuoteCart();
  const [spec, setSpec] = useState('');
  const [qty, setQty] = useState(1);

  const seoJsonLd = useMemo(() => {
    if (!product) return null;
    const abs = (u) => (u && /^https?:/.test(u) ? u : `${SITE}${u || ''}`);
    const imgs = (product.images && product.images.length ? product.images : [product.image]).filter(Boolean).map(abs);
    const data = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: lang === 'zh' ? product.zh : product.en,
      alternateName: lang === 'zh' ? product.en : product.zh,
      sku: product.model || undefined,
      mpn: product.model || undefined,
      brand: { '@type': 'Brand', name: 'AOSUO' },
      image: imgs.length ? imgs : undefined,
      description: (product.specs || [])
        .slice(0, 8)
        .map((s) => `${lang === 'zh' ? s.zh[0] : s.en[0]}: ${lang === 'zh' ? s.zh[1] : s.en[1]}`)
        .join('; ') || undefined,
    };
    if (product.price && Number(product.price.amount) > 0) {
      data.offers = {
        '@type': 'Offer',
        price: Number(product.price.amount).toFixed(2),
        priceCurrency: product.price.currency || 'USD',
        availability: 'https://schema.org/InStock',
        url: `${SITE}/products/${product.id}`,
      };
    }
    return data;
  }, [product, lang]);

  useSeo({
    title: product
      ? `${lang === 'zh' ? product.zh : product.en}${product.model ? ` ${product.model}` : ''} · AOSUO`
      : 'Product not found · AOSUO',
    description: product
      ? `${lang === 'zh' ? product.zh : product.en}${product.model ? ` (${product.model})` : ''} — ${lang === 'zh' ? product.en : product.zh}. ${lang === 'zh' ? 'AOSUO 假肢与矫形部件，CNC 精密加工，可加入询价单获取报价。' : 'AOSUO prosthetic & orthotic component, CNC precision, add to quote list for pricing.'}`
      : undefined,
    jsonLd: seoJsonLd,
  });

  useEffect(() => {
    window.scrollTo(0, 0);
    setIdx(0);
    setSpec('');
    setQty(1);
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
  const desc = product.desc || null;
  const descText = desc ? (lang === 'zh' ? (desc.zh || desc.en) : (desc.en || desc.zh)) : '';
  // 详情块：当前语言为空时用另一种语言
  const detail = product.detail || null;
  const detailBlocks = (() => {
    if (!detail) return [];
    const a = (lang === 'zh' ? detail.zh : detail.en) || [];
    const b = (lang === 'zh' ? detail.en : detail.zh) || [];
    return a.length ? a : b;
  })();
  const name = lang === 'zh' ? product.zh : product.en;
  const altName = lang === 'zh' ? product.en : product.zh;

  // 同一基础型号的其它材质（-SS / -Ti / -AL），不属于合并组时只有它自己
  const variants = variantsOf(product, catalog);
  const variantIds = new Set(variants.map((v) => v.id));
  const isGrouped = variants.length > 1;

  const related = allProducts
    .filter((p) => p.cat === product.cat && !variantIds.has(p.id))
    .slice(0, 4);

  const options = specOptions(product);
  const specHint = specColHint(product, lang);
  const clampQty = (n) => {
    const v = Math.floor(Number(n));
    if (!Number.isFinite(v) || v < 1) return 1;
    return Math.min(v, 99999);
  };
  const addToQuote = () => {
    if (options.length && !spec) return;
    add({
      id: product.id,
      spec: options.length ? spec : '',
      qty,
      label: [product.model, options.length ? spec : '', `${qty} ${pick(UI.unit, lang)}`].filter(Boolean).join(' · '),
    });
  };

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
              {product.price && Number(product.price.amount) > 0 && (
                <span className="pd-price">
                  <small>{pick(UI.unitPrice, lang)}</small>
                  <b>{(product.price.currency === 'USD' ? '$' : `${product.price.currency} `) + Number(product.price.amount).toFixed(2)}</b>
                </span>
              )}
              <span className="pd-cert">
                <i />
                {pick(UI.cert, lang)}
              </span>
            </div>

            {isGrouped && (
              <div className="pd-mats" role="group" aria-label={pick(UI.material, lang)}>
                <span className="pd-field-label">
                  <span>{pick(UI.material, lang)}</span>
                  <em>{lang === 'zh' ? `${variants.length} 种` : `${variants.length} options`}</em>
                </span>
                <div className="pd-mat-list">
                  {variants.map((v) => {
                    const sm = splitModel(v.model);
                    const suf = sm?.suffix;
                    const active = v.id === product.id;
                    return (
                      <Link
                        key={v.id}
                        to={`/products/${v.id}`}
                        className={`pd-mat${active ? ' active' : ''}`}
                        aria-current={active ? 'true' : undefined}
                      >
                        <b>{sm?.raw || suf}</b>
                        <span>{materialLabel(suf, lang)}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="pd-pick">
              {options.length > 0 && (
                <label className="pd-field">
                  <span className="pd-field-label">
                    <span>{pick(UI.spec, lang)}</span>
                    <em>{specHint || `${options.length} ${pick(UI.specCount, lang)}`}</em>
                  </span>
                  <span className="pd-select">
                    <select value={spec} onChange={(e) => setSpec(e.target.value)} aria-label={pick(UI.spec, lang)}>
                      <option value="">{pick(UI.specChoose, lang)}</option>
                      {options.map((o) => (
                        <option key={o.value} value={o.value}>{o.value}</option>
                      ))}
                    </select>
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </span>
                </label>
              )}
              <div className="pd-field pd-field-qty">
                <span className="pd-field-label"><span>{pick(UI.qty, lang)}</span></span>
                <span className="pd-qty">
                  <button type="button" onClick={() => setQty((v) => clampQty(v - 1))} aria-label="−" disabled={qty <= 1}>−</button>
                  <input
                    value={qty}
                    inputMode="numeric"
                    aria-label={pick(UI.qty, lang)}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/[^\d]/g, '');
                      setQty(digits === '' ? 1 : clampQty(parseInt(digits, 10)));
                    }}
                  />
                  <span className="pd-qty-unit">{pick(UI.unit, lang)}</span>
                </span>
              </div>
            </div>

            <div className="pd-actions">
              <button
                type="button"
                className="pd-btn primary"
                onClick={addToQuote}
                disabled={options.length > 0 && !spec}
                title={options.length > 0 && !spec ? pick(UI.specChoose, lang) : undefined}
              >
                {pick(UI.addQuote, lang)} <span aria-hidden="true">+</span>
              </button>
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

            {!detailBlocks.length && descText && (
              <>
                <div className={`pd-specs-head${specs.length > 0 || (sizes && sizes.rows && sizes.rows.length) ? ' pd-specs-head-sub' : ''}`}>
                  <h2>{pick(UI.descTitle, lang)}</h2>
                </div>
                <div className="pd-desc">
                  {descText.split(/\n+/).filter((t) => t.trim()).map((t, i) => (
                    <p key={i}>{t}</p>
                  ))}
                </div>
              </>
            )}

            {specs.length === 0 && !(sizes && sizes.rows && sizes.rows.length > 0) && !detailBlocks.length && (
              <p className="pd-nospec">{pick(UI.nospec, lang)}</p>
            )}

          </div>
        </div>

        {detailBlocks.length > 0 && (
          <div className="pd-detail" data-component="product-detail-blocks">
            <div className="pd-specs-head">
              <h2>{pick(UI.descTitle, lang)}</h2>
            </div>
            {detailBlocks.map((b, i) => {
              if (b.type === 'heading') return <h3 className="pd-detail-h" key={i}>{b.text}</h3>;
              if (b.type === 'text') {
                return (
                  <div className="pd-detail-text" key={i}>
                    {String(b.text || '').split(/\n+/).filter((t) => t.trim()).map((t, k) => <p key={k}>{t}</p>)}
                  </div>
                );
              }
              if (b.type === 'image' && b.src) {
                return (
                  <figure className="pd-detail-fig" key={i}>
                    <img src={b.src} alt={b.caption || name} loading="lazy" decoding="async" />
                    {b.caption && <figcaption>{b.caption}</figcaption>}
                  </figure>
                );
              }
              return null;
            })}
          </div>
        )}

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
