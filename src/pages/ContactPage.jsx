import { useMemo, useState } from 'react';
import { useLang, pick } from '../context/LanguageContext';
import { links } from '../data';
import { productCategories } from '../data/products';
import './info.css';
import { useSeo } from '../seo';

const UI = {
  eyebrow: { zh: 'CONTACT', en: 'CONTACT' },
  title: { zh: '联系与询盘', en: 'Contact & inquiry' },
  sub: { zh: '告诉我们型号、数量与目的地，我们会在 1–2 个工作日内回复报价。', en: 'Send the model, quantity and destination — we reply with a quotation within one to two working days.' },
  email: { zh: '邮箱', en: 'Email' },
  wa: { zh: 'WhatsApp', en: 'WhatsApp' },
  reply: { zh: '回复时效', en: 'Response time' },
  replyV: { zh: '1–2 个工作日', en: '1–2 working days' },
  formTitle: { zh: '写一封询盘', en: 'Write an inquiry' },
  name: { zh: '称呼', en: 'Your name' },
  company: { zh: '机构 / 公司', en: 'Clinic / company' },
  contact: { zh: '邮箱或 WhatsApp', en: 'Email or WhatsApp' },
  cat: { zh: '感兴趣的产品系列', en: 'Product line' },
  any: { zh: '不限 / 多项', en: 'Any / several' },
  msg: { zh: '需求说明（型号、数量、目的地）', en: 'Details (model, quantity, destination)' },
  send: { zh: '生成邮件并打开邮箱发送', en: 'Open email with this inquiry' },
  hint: { zh: '点击后会在你的邮件客户端里生成一封发往 edward@aosuo-prosthetic.com 的邮件，确认后发送即可。', en: 'This opens your mail app with a pre-filled message to edward@aosuo-prosthetic.com — review and send.' },
  waBtn: { zh: 'WhatsApp 直接聊', en: 'Chat on WhatsApp' },
};

export default function ContactPage() {
  const { lang } = useLang();
  useSeo({
    title: lang === 'zh' ? '联系与询盘 | AOSUO' : 'Contact & Inquiry | AOSUO',
    description: lang === 'zh'
      ? '联系 AOSUO 销售团队：发送型号、数量与目的地，1–2 个工作日内回复报价。支持邮件、WhatsApp 与在线询价单。'
      : 'Contact AOSUO sales: send the model, quantity and destination and get a quotation within one to two working days. Email, WhatsApp or the online quote list.',
  });
  const [form, setForm] = useState({ name: '', company: '', contact: '', cat: '', msg: '' });

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const mailto = useMemo(() => {
    const cat = productCategories.find((c) => c.id === form.cat);
    const subject = `${lang === 'zh' ? '产品询价' : 'Product inquiry'}${cat ? ' · ' + pick(cat, lang) : ''}${form.name ? ' · ' + form.name : ''}`;
    const body = [
      `${pick(UI.name, lang)}: ${form.name}`,
      `${pick(UI.company, lang)}: ${form.company}`,
      `${pick(UI.contact, lang)}: ${form.contact}`,
      `${pick(UI.cat, lang)}: ${cat ? pick(cat, lang) : pick(UI.any, lang)}`,
      '',
      form.msg,
    ].join('\n');
    return `mailto:${links.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }, [form, lang]);

  return (
    <div className="info-page">
      <section className="info-hero">
        <p className="info-eyebrow">{pick(UI.eyebrow, lang)}</p>
        <h1>{pick(UI.title, lang)}</h1>
        <p className="info-sub">{pick(UI.sub, lang)}</p>
      </section>

      <section className="info-block info-contact">
        <div className="info-channels">
          <div className="info-channel">
            <span>{pick(UI.email, lang)}</span>
            <a href={`mailto:${links.email}`}>{links.email}</a>
          </div>
          <div className="info-channel">
            <span>{pick(UI.wa, lang)}</span>
            <a href={links.whatsapp} target="_blank" rel="noreferrer">+86 193 1254 8860</a>
          </div>
          <div className="info-channel">
            <span>{pick(UI.reply, lang)}</span>
            <strong>{pick(UI.replyV, lang)}</strong>
          </div>
          <a className="info-btn info-btn-wa" href={links.whatsapp} target="_blank" rel="noreferrer">
            {pick(UI.waBtn, lang)} ↗
          </a>
        </div>

        <form className="info-form" onSubmit={(e) => { e.preventDefault(); window.location.href = mailto; }}>
          <h2 className="info-h2">{pick(UI.formTitle, lang)}</h2>
          <div className="info-form-grid">
            <label>
              <span>{pick(UI.name, lang)}</span>
              <input value={form.name} onChange={set('name')} />
            </label>
            <label>
              <span>{pick(UI.company, lang)}</span>
              <input value={form.company} onChange={set('company')} />
            </label>
            <label>
              <span>{pick(UI.contact, lang)}</span>
              <input value={form.contact} onChange={set('contact')} />
            </label>
            <label>
              <span>{pick(UI.cat, lang)}</span>
              <select value={form.cat} onChange={set('cat')}>
                <option value="">{pick(UI.any, lang)}</option>
                {productCategories.map((c) => (
                  <option key={c.id} value={c.id}>{pick(c, lang)}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="info-form-full">
            <span>{pick(UI.msg, lang)}</span>
            <textarea rows={4} value={form.msg} onChange={set('msg')} />
          </label>
          <button type="submit" className="info-btn">{pick(UI.send, lang)}</button>
          <p className="info-note">{pick(UI.hint, lang)}</p>
        </form>
      </section>
    </div>
  );
}
