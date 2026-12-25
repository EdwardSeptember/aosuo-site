import { Link } from 'react-router-dom';
import { useLang, pick } from '../context/LanguageContext';
import { allProducts, productCategories } from '../data/products';
import { footer } from '../data';
import './info.css';
import { useSeo } from '../seo';

const UI = {
  eyebrow: { zh: 'ABOUT AOSUO', en: 'ABOUT AOSUO' },
  title: { zh: '关于 AOSUO', en: 'About AOSUO' },
  sub: { zh: '把假肢与矫形部件做全、做稳，让装配师少等一件货。', en: 'A complete, dependable range of prosthetic and orthotic parts — so fitters wait less.' },
  intro: {
    zh: 'AOSUO 是一家专注假肢与矫形部件的供应商：假足、膝关节、下肢部件、髋关节、矫形支具、残肢衬垫，以及车间用的义肢机与原材料。我们把产品线按装配场景串起来，让一家机构在同一张订单里配齐大部分常用件。',
    en: 'AOSUO supplies prosthetic and orthotic components: feet, knee joints, lower-limb parts, hip joints, orthotic braces, liners, plus workshop equipment and raw materials. The range is organised around the fitting bench, so a clinic can cover most routine parts in one order.',
  },
  intro2: {
    zh: '标准件常备库存，非标件可按图纸打样；出口订单按目的地法规准备随附文件。',
    en: 'Standard parts are stocked; custom parts can be sampled to drawing. Export orders ship with the paperwork required by the destination market.',
  },
  factsTitle: { zh: '基本信息', en: 'At a glance' },
  linesTitle: { zh: '产品系列', en: 'Product lines' },
  ctaTitle: { zh: '想看具体型号？', en: 'Looking for a specific model?' },
  ctaBtn: { zh: '进入产品中心', en: 'Open product center' },
};

export default function AboutPage() {
  const { lang } = useLang();
  useSeo({
    title: lang === 'zh' ? '关于 AOSUO · 假肢与矫形部件制造商' : 'About AOSUO · Prosthetics & Orthotics Manufacturer',
    description: lang === 'zh'
      ? 'AOSUO 专注假肢与矫形部件：CNC 精密加工、ISO 9001 / ISO 13485 / CE / TÜV 认证，产品线覆盖假足、膝关节、髋关节、矫形支具与衬垫。'
      : 'AOSUO manufactures prosthetic and orthotic components with CNC precision — ISO 9001, ISO 13485, CE and TÜV certified. Feet, knees, hips, orthotics and liners.',
  });
  const facts = [
    { k: { zh: '贸易主体', en: 'Trading entity' }, v: footer.trading },
    { k: { zh: '制造工厂', en: 'Manufacturer' }, v: footer.factory },
    { k: { zh: '在售型号', en: 'Products' }, v: String(allProducts.length) },
    { k: { zh: '产品系列', en: 'Product lines' }, v: String(productCategories.length) },
  ];

  return (
    <div className="info-page">
      <section className="info-hero">
        <p className="info-eyebrow">{pick(UI.eyebrow, lang)}</p>
        <h1>{pick(UI.title, lang)}</h1>
        <p className="info-sub">{pick(UI.sub, lang)}</p>
      </section>

      <section className="info-block info-two">
        <div>
          <p className="info-lead">{pick(UI.intro, lang)}</p>
          <p className="info-p">{pick(UI.intro2, lang)}</p>
        </div>
        <div className="info-facts">
          <p className="info-facts-h">{pick(UI.factsTitle, lang)}</p>
          <dl>
            {facts.map((f) => (
              <div key={`${f.k.en}-${f.v}`}>
                <dt>{pick(f.k, lang)}</dt>
                <dd>{f.v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="info-block">
        <h2 className="info-h2">{pick(UI.linesTitle, lang)}</h2>
        <ul className="info-lines">
          {productCategories.map((c) => (
            <li key={c.id}>
              <Link to={`/products?cat=${c.id}`}>
                <span>{pick(c, lang)}</span>
                <em>{c.count}</em>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="info-block info-cta">
        <h2 className="info-h2">{pick(UI.ctaTitle, lang)}</h2>
        <Link to="/products" className="info-btn">{pick(UI.ctaBtn, lang)}</Link>
      </section>
    </div>
  );
}
