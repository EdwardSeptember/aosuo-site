import { Link } from 'react-router-dom';
import { useLang, pick } from '../context/LanguageContext';
import { BRAND, footer, links } from '../data';

export default function Footer() {
  const { lang } = useLang();

  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-grid">
          <div className="footer-col footer-brand">
            <p className="footer-brand-name">{BRAND}</p>
            <p className="footer-desc">{pick(footer.desc, lang)}</p>
          </div>

          <div className="footer-col">
            <h3>{pick(footer.productsTitle, lang)}</h3>
            {footer.products.map((item) => (
              <Link key={item.label.en} to={item.to}>
                {pick(item.label, lang)}
              </Link>
            ))}
          </div>

          <div className="footer-col">
            <h3>{pick(footer.companyTitle, lang)}</h3>
            {footer.company.map((item) => (
              <Link key={item.label.en} to={item.to}>
                {pick(item.label, lang)}
              </Link>
            ))}
          </div>

          <div className="footer-col">
            <h3>{pick(footer.contactTitle, lang)}</h3>
            <p>
              {pick(footer.tradingLabel, lang)}{lang === 'zh' ? '：' : ': '}{footer.trading}
            </p>
            <p>
              {pick(footer.factoryLabel, lang)}{lang === 'zh' ? '：' : ': '}{footer.factory}
            </p>
            <p>
              {pick(footer.emailLabel, lang)}{lang === 'zh' ? '：' : ': '}
              <a href={`mailto:${links.email}`}>{footer.email}</a>
            </p>
            <p>
              {pick(footer.whatsappLabel, lang)}{lang === 'zh' ? '：' : ': '}
              <a href={links.whatsapp} target="_blank" rel="noreferrer">
                {footer.whatsapp}
              </a>
            </p>
          </div>
        </div>

        <div className="footer-bottom">
          <p className="footer-legal">{pick(footer.legal, lang)}</p>
          <button
            type="button"
            className="footer-admin"
            title={lang === 'zh' ? '管理员登录' : 'Admin login'}
            onClick={() => window.dispatchEvent(new CustomEvent('edward:admin'))}
          >
            {lang === 'zh' ? '管理' : 'Admin'}
          </button>
        </div>
      </div>
    </footer>
  );
}
