import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLang, pick } from '../context/LanguageContext';
import { productCategories, allProducts, catalog } from '../data/products';
import ProductCard from '../components/products/ProductCard';
import './products.css';
import { useSeo } from '../seo';

const UI = {
  eyebrow: { zh: 'AOSUO PRODUCTS', en: 'AOSUO PRODUCTS' },
  title: { zh: '产品中心', en: 'Product Center' },
  all: { zh: '全部', en: 'All' },
  search: { zh: '搜索名称或型号', en: 'Search name or model' },
  empty: { zh: '没有找到匹配的产品，换个关键词试试。', en: 'No products match. Try another keyword.' },
  count: { zh: '款产品', en: 'products' },
};

export default function ProductsPage() {
  const { lang } = useLang();
  useSeo({
    title: lang === 'zh' ? `产品中心 · ${allProducts.length} 款假肢与矫形部件 | AOSUO` : `Products · ${allProducts.length} prosthetic & orthotic parts | AOSUO`,
    description: lang === 'zh'
      ? `浏览 AOSUO 全部 ${productCategories.length} 大系列、${allProducts.length} 款产品：假足、膝关节与髋关节、下肢部件、矫形支具、衬垫与车间机器，可按型号搜索并一键加入询价单。`
      : `Browse all ${allProducts.length} AOSUO products across ${productCategories.length} lines: feet, knee and hip joints, lower-limb parts, orthotics, liners and workshop machines. Search by model and add to a quote list.`,
  });
  const [params, setParams] = useSearchParams();
  const initialCat = params.get('cat');
  const [cat, setCat] = useState(
    initialCat && productCategories.some((c) => c.id === initialCat) ? initialCat : 'all'
  );
  const [query, setQuery] = useState('');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    const c = params.get('cat');
    if (c && productCategories.some((x) => x.id === c)) setCat(c);
    else if (!c) setCat('all');
  }, [params]);

  const pickCat = (id) => {
    setCat(id);
    if (id === 'all') setParams({}, { replace: true });
    else setParams({ cat: id }, { replace: true });
  };

  const counts = useMemo(() => {
    const map = {};
    catalog.forEach((e) => {
      map[e.cat] = (map[e.cat] || 0) + 1;
    });
    return map;
  }, []);

  const list = useMemo(() => {
    const kw = query.trim().toLowerCase();
    return catalog.filter((e) => {
      if (cat !== 'all' && e.cat !== cat) return false;
      if (!kw) return true;
      const hay = [e.default.zh, e.default.en, e.base, ...e.variants.map((v) => `${v.model} ${v.zh} ${v.en}`)].join(' ');
      return hay.toLowerCase().includes(kw);
    });
  }, [cat, query]);

  const catLabel = (id) => {
    const c = productCategories.find((x) => x.id === id);
    return c ? pick(c, lang) : id;
  };

  return (
    <section className="products-page" data-component="products-page">
      <div className="container">
        <header className="products-head">
          <p className="products-eyebrow">{pick(UI.eyebrow, lang)}</p>
          <h1 className="products-title">{pick(UI.title, lang)}</h1>
          <p className="products-sub">
            {lang === 'zh'
              ? `${productCategories.length} 大系列、${allProducts.length} 款产品，覆盖假肢、矫形、衬垫与车间设备。`
              : `${productCategories.length} product lines and ${allProducts.length} items — prosthetics, orthotics, liners and workshop equipment.`}
          </p>
        </header>

        <div className="products-bar">
          <div className="products-tabs" role="tablist" aria-label="categories">
            <button
              type="button"
              className={`products-tab${cat === 'all' ? ' active' : ''}`}
              onClick={() => pickCat('all')}
            >
              {pick(UI.all, lang)}
              <span className="products-tab-count">{catalog.length}</span>
            </button>
            {productCategories.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`products-tab${cat === c.id ? ' active' : ''}`}
                onClick={() => pickCat(c.id)}
              >
                {pick(c, lang)}
                <span className="products-tab-count">{counts[c.id] || 0}</span>
              </button>
            ))}
          </div>

          <label className="products-search">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.6-3.6" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={pick(UI.search, lang)}
              aria-label={pick(UI.search, lang)}
            />
          </label>
        </div>

        <div className="products-meta">
          <span>
            <strong>{list.length}</strong> {pick(UI.count, lang)}
          </span>
          {cat !== 'all' && <span>{catLabel(cat)}</span>}
        </div>

        {list.length === 0 ? (
          <p className="products-empty">{pick(UI.empty, lang)}</p>
        ) : (
          <div className="products-grid">
            {list.map((e) => (
              <ProductCard key={e.key} product={e.default} variants={e.variants} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
