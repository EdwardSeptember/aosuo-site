import { useLang, pick } from '../context/LanguageContext';

export default function SimplePage({ title, subtitle }) {
  const { lang } = useLang();

  return (
    <section className="simple-page">
      <h1>{pick(title, lang)}</h1>
      <p>{pick(subtitle, lang)}</p>
    </section>
  );
}
