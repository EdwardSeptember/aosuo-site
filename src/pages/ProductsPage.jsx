import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLang, pick } from '../context/LanguageContext';
import { productCategories, allProducts } from '../data/products';
import ProductCard from '../components/products/ProductCard';
import './products.css';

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
    allProducts.forEach((p) => {
      map[p.cat] = (map[p.cat] || 0) + 1;
    });
    return map;
  }, []);

  const list = useMemo(() => {
    const kw = query.trim().toLowerCase();
    return allProducts.filter((p) => {
      if (cat !== 'all' && p.cat !== cat) return false;
      if (!kw) return true;
      return `${p.zh} ${p.en} ${p.model}`.toLowerCase().includes(kw);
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
              ? `${productCategories.length} 大系列、${allProducts.length} 款在产产品：假足、膝关节、下肢部件、髋关节、义肢机、美容件与原材料，均出自 AOSUO 自有工厂。`
              : `${productCategories.length} product lines, ${allProducts.length} items in production — feet, knees, lower-limb parts, hip joints, workshop machines, cosmetics and raw materials, all made in AOSUO's own factory.`}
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
              <span className="products-tab-count">{allProducts.length}</span>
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
            {list.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
