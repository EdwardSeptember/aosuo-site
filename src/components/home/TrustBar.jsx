import { useLang, pick } from '../../context/LanguageContext';
import { trustBar } from '../../data';

/** 52px grey strip with four items separated by thin vertical bars. */
export default function TrustBar() {
  const { lang } = useLang();

  return (
    <section className="trustbar" data-component="trust-bar">
      <ul className="trustbar-list">
        {trustBar.map((item, index) => (
          <li key={index} className="trustbar-item">
            {index > 0 && (
              <span className="sep" aria-hidden="true">
                |
              </span>
            )}
            {pick(item, lang)}
          </li>
        ))}
      </ul>
    </section>
  );
}
