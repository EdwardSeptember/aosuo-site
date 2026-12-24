import { useLang, pick } from '../context/LanguageContext';
import { craft } from '../data';
import './info.css';

const UI = {
  eyebrow: { zh: 'TECHNOLOGY & MANUFACTURING', en: 'TECHNOLOGY & MANUFACTURING' },
  title: { zh: '技术与智造', en: 'Technology & Manufacturing' },
  sub: {
    zh: '从碳纤铺层到成品装配，关键工序都在自有产线上完成，每一档刚度、每一道公差都有文件可查。',
    en: 'From carbon lay-up to final assembly, the critical steps run on our own lines — every stiffness grade and tolerance is documented.',
  },
  capTitle: { zh: '核心能力', en: 'Core capabilities' },
  flowTitle: { zh: '从需求到交付', en: 'From brief to delivery' },
  certTitle: { zh: '质量与认证', en: 'Quality & certification' },
  certNote: {
    zh: '产品按 ISO 9001 / ISO 13485 体系生产，具备 CE 证书与 TÜV 现场认证；具体型号的认证文件可随报价一并提供。',
    en: 'Products are made under ISO 9001 / ISO 13485, with CE marking and TÜV on-site certification; certificates for specific models are available with the quotation.',
  },
};

const CAPS = [
  {
    t: { zh: 'CNC 精密加工', en: 'CNC Precision' },
    d: { zh: '多轴数控加工金属承力件，公差控制在丝级，同型号件件一致。', en: 'Multi-axis CNC machining of load-bearing metal parts to tight tolerances.' },
  },
  {
    t: { zh: '碳纤层压', en: 'Carbon Lamination' },
    d: { zh: '按刚度等级铺层，恒温固化，让回弹曲线可复现。', en: 'Lay-up by stiffness grade with controlled curing for repeatable return curves.' },
  },
  {
    t: { zh: '矫形与衬垫配套', en: 'Orthotics & liners' },
    d: { zh: '矫形支具、足弓垫板与各型衬垫成套供应，可与假肢部件同单配齐。', en: 'Braces, arch plates and liners supplied as a set alongside prosthetic parts.' },
  },
  {
    t: { zh: '厂内检测', en: 'In-house testing' },
    d: { zh: '静载、循环疲劳与外观全检，出厂前逐件记录参数。', en: 'Static load, cyclic fatigue and full visual inspection before shipping.' },
  },
];

const FLOW = [
  { n: '01', t: { zh: '需求与选型', en: 'Brief & selection' }, d: { zh: '按截肢平面、活动等级与体重确认型号与刚度。', en: 'Match model and stiffness to amputation level, activity level and weight.' } },
  { n: '02', t: { zh: '打样确认', en: 'Sampling' }, d: { zh: '提供样件与规格书，确认手感与装配尺寸。', en: 'Sample parts and datasheets to confirm feel and fitting dimensions.' } },
  { n: '03', t: { zh: '批量生产', en: 'Production' }, d: { zh: '按工艺文件排产，关键工序留检。', en: 'Scheduled against process documents, with in-process checks.' } },
  { n: '04', t: { zh: '出厂检测', en: 'Final inspection' }, d: { zh: '逐件检测并记录，随箱附检验单。', en: 'Each unit inspected and recorded, with an inspection sheet in the box.' } },
  { n: '05', t: { zh: '交付与售后', en: 'Delivery & after-sales' }, d: { zh: '标准件常备库存，易损件可单独补件。', en: 'Standard parts in stock; wear items can be reordered individually.' } },
];

const CERTS = [
  { k: 'ISO 9001', v: { zh: '质量管理体系', en: 'Quality management' } },
  { k: 'ISO 13485', v: { zh: '医疗器械质量管理体系', en: 'Medical device QMS' } },
  { k: 'CE', v: { zh: '欧盟合规标识', en: 'EU conformity' } },
  { k: 'TÜV', v: { zh: '现场认证', en: 'On-site certified' } },
];

export default function TechnologyPage() {
  const { lang } = useLang();
  return (
    <div className="info-page">
      <section className="info-hero">
        <p className="info-eyebrow">{pick(UI.eyebrow, lang)}</p>
        <h1>{pick(UI.title, lang)}</h1>
        <p className="info-sub">{pick(UI.sub, lang)}</p>
      </section>

      <section className="info-block">
        <h2 className="info-h2">{pick(UI.capTitle, lang)}</h2>
        <div className="info-grid info-grid-4">
          {CAPS.map((c, i) => (
            <article className="info-card" key={i}>
              <span className="info-card-n">{String(i + 1).padStart(2, '0')}</span>
              <h3>{pick(c.t, lang)}</h3>
              <p>{pick(c.d, lang)}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="info-block">
        <h2 className="info-h2">{pick(UI.flowTitle, lang)}</h2>
        <ol className="info-flow">
          {FLOW.map((s) => (
            <li key={s.n}>
              <span className="info-flow-n">{s.n}</span>
              <strong>{pick(s.t, lang)}</strong>
              <p>{pick(s.d, lang)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="info-block">
        <h2 className="info-h2">{pick(UI.certTitle, lang)}</h2>
        <div className="info-certs">
          {CERTS.map((c) => (
            <div className="info-cert" key={c.k}>
              <strong>{c.k}</strong>
              <span>{pick(c.v, lang)}</span>
            </div>
          ))}
        </div>
        <p className="info-note">{pick(UI.certNote, lang)}</p>
      </section>
    </div>
  );
}
