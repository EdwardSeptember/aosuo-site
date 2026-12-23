import CountUp from '../common/CountUp';
import Reveal from '../common/Reveal';
import { useLang, pick } from '../../context/LanguageContext';
import { stats } from '../../data';

export default function StatsStrip() {
  const { lang } = useLang();

  return (
    <section className="stats" data-component="stats-strip">
      <div className="stats-inner">
        {stats.map((item, index) => (
          <Reveal key={index} className="stat" delay={index * 90}>
            <div className="stat-value">
              {item.static ? (
                item.static
              ) : (
                <>
                  <CountUp end={item.value} />
                  <span className="plus">{item.suffix}</span>
                </>
              )}
            </div>
            <div className="stat-label">{pick(item.label, lang)}</div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
