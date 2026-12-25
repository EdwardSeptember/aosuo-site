import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLang, pick } from '../context/LanguageContext';
import { useQuoteCart } from '../context/QuoteCartContext';
import { allProducts } from '../data/products';
import { links } from '../data';
import './quotePage.css';
import { useSeo } from '../seo';

const UI = {
  crumbHome: { zh: '首页', en: 'Home' },
  crumbQuote: { zh: '询价单', en: 'Quote List' },
  title: { zh: '确认询价单', en: 'Review your quote request' },
  sub: {
    zh: '填写公司信息后，报价单会实时更新；提交后我们会在 1–2 个工作日内把正式报价发到你的邮箱。',
    en: 'Fill in your details and the quotation updates as you type. We will email the official quotation within one to two working days.',
  },
  formTitle: { zh: '询价信息', en: 'Your details' },
  company: { zh: '公司名称', en: 'Company' },
  contact: { zh: '联系人', en: 'Contact person' },
  email: { zh: '邮箱', en: 'Email' },
  country: { zh: '目标国家 / 地区', en: 'Country / region' },
  countryPick: { zh: '请选择', en: 'Select' },
  countryOther: { zh: '其他 / Other', en: 'Other' },
  notes: { zh: '备注', en: 'Notes' },
  notesPh: { zh: '交期、OEM / 中性包装、认证文件等要求…', en: 'Lead time, OEM / neutral packing, certificates…' },
  trade: { zh: '贸易条款', en: 'Incoterms' },
  tradePick: { zh: '请选择（可选）', en: 'Select (optional)' },
  tradeOpts: {
    zh: ['EXW 工厂交货', 'FOB 离岸价', 'CIF 到岸价', 'DDP 完税后交货', '暂不确定'],
    en: ['EXW', 'FOB', 'CIF', 'DDP', 'Not sure yet'],
  },
  volume: { zh: '预计采购量', en: 'Estimated order volume' },
  volumePh: { zh: '例如：首批 50 件 / 年 500 件', en: 'e.g. first order 50 pcs / 500 pcs a year' },
  oem: { zh: 'OEM / 中性包装', en: 'OEM / neutral packing' },
  oemOpts: {
    zh: ['需要 OEM / 贴牌', '需要中性包装', '需要认证文件（CE / ISO）', '暂不需要'],
    en: ['OEM / private label', 'Neutral packing', 'Certificates (CE / ISO)', 'Not needed'],
  },
  required: { zh: '必填', en: 'Required' },
  submit: { zh: '提交询价单', en: 'Submit request' },
  submitting: { zh: '提交中…', en: 'Sending…' },
  print: { zh: '下载 PDF', en: 'Download PDF' },
  printing: { zh: '生成中…', en: 'Generating…' },
  printErr: { zh: 'PDF 生成失败，请稍后再试', en: 'Could not create the PDF, please try again' },
  mailFallback: { zh: '用邮件客户端发送', en: 'Send via email app' },
  hint: {
    zh: '提交后生成报价编号，并发送到 AOSUO 销售邮箱；单价由我们填写后回传给你。',
    en: 'Submitting creates a quotation number and notifies our sales inbox. Unit prices are filled in by our team and returned to you.',
  },
  errRequired: { zh: '请填写公司名称、联系人和邮箱', en: 'Please fill in company, contact and email' },
  errEmail: { zh: '邮箱格式不正确', en: 'Please enter a valid email address' },
  errServer: { zh: '提交失败，请稍后再试，或直接用邮件发送', en: 'Could not submit. Please try again or send by email.' },
  errNotReady: { zh: '邮件服务尚未配置，已为你打开邮件客户端', en: 'Mail service is not configured yet — opening your email app instead.' },
  doneTitle: { zh: '询价单已提交', en: 'Quote request submitted' },
  doneText: {
    zh: '我们已经收到你的询价单，会在 1–2 个工作日内回复。请保留报价编号：',
    en: 'We have received your request and will reply within one to two working days. Keep your quotation number:',
  },
  doneAgain: { zh: '继续浏览产品', en: 'Keep browsing' },
  donePrint: { zh: '下载 PDF 留档', en: 'Download PDF copy' },
  empty: { zh: '询价单还是空的', en: 'Your quote list is empty' },
  emptyHint: { zh: '先去产品页挑选型号，再加入询价单。', en: 'Pick a model on a product page and add it to the list first.' },
  emptyBtn: { zh: '浏览产品', en: 'Browse products' },
  sheetQuote: { zh: '报价单', en: 'QUOTATION' },
  sheetBrand: { zh: '假肢与矫形部件', en: 'Prosthetics & Orthotics' },
  no: { zh: '报价编号', en: 'Quote No.' },
  date: { zh: '日期', en: 'Date' },
  valid: { zh: '有效期', en: 'Valid' },
  validV: { zh: '30 天', en: '30 days' },
  billTo: { zh: '客户信息', en: 'Bill to' },
  colNo: { zh: '#', en: '#' },
  colProduct: { zh: '产品', en: 'Product' },
  colModel: { zh: '型号', en: 'Model' },
  colSpec: { zh: '规格', en: 'Spec' },
  colQty: { zh: '数量', en: 'Qty' },
  colPrice: { zh: '单价', en: 'Unit Price' },
  colSub: { zh: '小计', en: 'Subtotal' },
  tbd: { zh: '待核价', en: 'TBD' },
  tbdLong: { zh: '待核价 / TBD', en: 'TBD' },
  terms1p: { zh: '标注单价的以本单为准，有效期 30 天；标注「待核价」的由 AOSUO 销售确认后生效。', en: 'Prices shown are valid for 30 days; lines marked TBD are confirmed by AOSUO sales.' },
  tbdSub: { zh: '待核价', en: 'TBD' },
  terms: { zh: '条款与说明', en: 'Terms & Notes' },
  terms1: { zh: '本单为询价单，单价由 AOSUO 销售确认后生效，不构成最终报价。', en: 'This is a request for quotation. Unit prices become binding only after confirmation by AOSUO sales.' },
  terms2: { zh: '报价有效期 30 天；价格为出厂价，不含运费、税费与保险。', en: 'Quotation valid for 30 days; prices are ex-works, excluding freight, taxes and insurance.' },
  terms3: { zh: '交期与起订量以确认后的型号与数量为准。', en: 'Lead time and MOQ are subject to the confirmed models and quantities.' },
  totalQty: { zh: '合计数量', en: 'Total qty' },
  total: { zh: '总价', en: 'Total' },
  previewLabel: { zh: '报价单预览', en: 'QUOTATION PREVIEW' },
  unit: { zh: '件', en: 'pcs' },
  pcs: { zh: '件', en: 'pcs' },
  unset: { zh: '—', en: '—' },
  unknown: { zh: '（该产品已下架）', en: '(no longer listed)' },
};

const COUNTRIES = [
  ['China', '中国'], ['United States', '美国'], ['Germany', '德国'], ['United Kingdom', '英国'],
  ['France', '法国'], ['Italy', '意大利'], ['Spain', '西班牙'], ['Netherlands', '荷兰'],
  ['Poland', '波兰'], ['Russia', '俄罗斯'], ['Turkey', '土耳其'], ['Saudi Arabia', '沙特阿拉伯'],
  ['United Arab Emirates', '阿联酋'], ['Egypt', '埃及'], ['South Africa', '南非'], ['Nigeria', '尼日利亚'],
  ['Kenya', '肯尼亚'], ['India', '印度'], ['Pakistan', '巴基斯坦'], ['Bangladesh', '孟加拉国'],
  ['Indonesia', '印度尼西亚'], ['Vietnam', '越南'], ['Thailand', '泰国'], ['Malaysia', '马来西亚'],
  ['Philippines', '菲律宾'], ['Japan', '日本'], ['South Korea', '韩国'], ['Australia', '澳大利亚'],
  ['New Zealand', '新西兰'], ['Canada', '加拿大'], ['Mexico', '墨西哥'], ['Brazil', '巴西'],
  ['Argentina', '阿根廷'], ['Chile', '智利'], ['Colombia', '哥伦比亚'],
];

const byId = new Map(allProducts.map((p) => [p.id, p]));

function makeQuoteNo() {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `AOSUO-Q-${ymd}-${rand}`;
}

const NO_KEY = 'aosuo_quote_no_v1';

function readQuoteNo() {
  try {
    const raw = window.localStorage.getItem(NO_KEY);
    if (raw) {
      const j = JSON.parse(raw);
      if (j && j.no && j.date) return j;
    }
  } catch (err) { /* ignore */ }
  const d = new Date();
  const rec = { no: makeQuoteNo(), date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` };
  try { window.localStorage.setItem(NO_KEY, JSON.stringify(rec)); } catch (err) { /* ignore */ }
  return rec;
}

const emptyForm = { company: '', contact: '', email: '', country: '', notes: '', trade: '', volume: '', oem: '' };

export default function QuotePage() {
  const { lang } = useLang();
  useSeo({
    title: lang === 'zh' ? '询价单 · 生成报价单 | AOSUO' : 'Quote List · Generate a Quotation | AOSUO',
    description: lang === 'zh' ? '把多个型号加入询价单，一次生成报价单并提交给 AOSUO 销售团队。' : 'Collect multiple models in one quote list, generate a quotation and send it to the AOSUO sales team.',
  });
  const { items, count, totalQty, clear } = useQuoteCart();
  const [form, setForm] = useState(emptyForm);
  const [rec, setRec] = useState(readQuoteNo);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(null);
  const mailRef = useRef(null);
  const [pdfBusy, setPdfBusy] = useState(false);

  // 把右侧 A4 报价单渲染成图片后写入 PDF 并直接下载（不弹打印对话框）
  const downloadPdf = async () => {
    const el = document.getElementById('quote-sheet');
    if (!el || pdfBusy) return;
    setPdfBusy(true);
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
      const canvas = await html2canvas(el, { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false });
      const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
      const pw = pdf.internal.pageSize.getWidth();
      const ph = pdf.internal.pageSize.getHeight();
      const imgH = (canvas.height * pw) / canvas.width;
      const img = canvas.toDataURL('image/jpeg', 0.92);
      // 内容超过一页时按 A4 高度分页
      let y = 0;
      pdf.addImage(img, 'JPEG', 0, y, pw, imgH);
      let left = imgH - ph;
      while (left > 0.5) {
        y -= ph;
        pdf.addPage();
        pdf.addImage(img, 'JPEG', 0, y, pw, imgH);
        left -= ph;
      }
      pdf.save(`${(done && done.no) || rec.no}.pdf`);
    } catch (e) {
      setErr(pick(UI.printErr, lang));
    } finally {
      setPdfBusy(false);
    }
  };

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const rows = useMemo(() => items.map((it, i) => {
    const p = byId.get(it.id);
    const pr = p && p.price && Number(p.price.amount) > 0 ? p.price : null;
    return {
      idx: i + 1,
      id: it.id,
      zh: p ? p.zh : it.id,
      en: p ? p.en : '',
      model: p && p.model ? p.model : '',
      spec: it.spec,
      qty: it.qty,
      price: pr ? Number(pr.amount) : null,
      currency: pr ? (pr.currency || 'USD') : '',
    };
  }), [items]);

  const cur = (rows.find((r) => r.currency) || {}).currency || 'USD';
  const money = (n) => `${cur === 'USD' ? '$' : `${cur} `}${Number(n).toFixed(2)}`;
  const hasPriced = rows.some((r) => r.price != null);
  const hasTbd = rows.some((r) => r.price == null);
  const subtotal = rows.reduce((s, r) => s + (r.price ? r.price * r.qty : 0), 0);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const valid = () => {
    if (!form.company.trim() || !form.contact.trim() || !form.email.trim()) {
      setErr(pick(UI.errRequired, lang));
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setErr(pick(UI.errEmail, lang));
      return false;
    }
    setErr('');
    return true;
  };

  const mailtoHref = useMemo(() => {
    const body = [
      `${pick(UI.no, lang)}: ${rec.no}`,
      `${pick(UI.date, lang)}: ${rec.date}`,
      `${pick(UI.company, lang)}: ${form.company}`,
      `${pick(UI.contact, lang)}: ${form.contact}`,
      `${pick(UI.email, lang)}: ${form.email}`,
      `${pick(UI.country, lang)}: ${form.country}`,
      form.trade ? `${pick(UI.trade, lang)}: ${form.trade}` : '',
      form.volume ? `${pick(UI.volume, lang)}: ${form.volume}` : '',
      form.oem ? `${pick(UI.oem, lang)}: ${form.oem}` : '',
      `${pick(UI.notes, lang)}: ${form.notes}`,
      '',
      rows.map((r) => `${r.idx}. ${r.zh} ${r.model} ${r.spec} x ${r.qty}${r.price != null ? ` @ ${r.currency} ${r.price}` : ''}`).join('\n'),
      hasPriced ? `${pick(UI.total, lang)}: ${money(subtotal)}` : '',
    ].join('\n');
    return `mailto:${links.email}?subject=${encodeURIComponent(`${lang === 'zh' ? '询价单' : 'Quote request'} ${rec.no}`)}&body=${encodeURIComponent(body)}`;
  }, [form, rows, rec, lang]);

  const submit = async () => {
    if (!valid()) return;
    setBusy(true);
    try {
      const res = await fetch('/api/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ no: rec.no, date: rec.date, lang, currency: cur, subtotal: hasPriced ? subtotal : null, ...form, items: rows.map((r) => ({ ...r, price: r.price })) }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 503 && data.code === 'MAIL_NOT_CONFIGURED') {
        setErr(pick(UI.errNotReady, lang));
        if (mailRef.current) mailRef.current.click();
        return;
      }
      if (!res.ok || !data.ok) {
        setErr(data.error || pick(UI.errServer, lang));
        return;
      }
      setDone({ no: rec.no, date: rec.date });
      clear();
    } catch (e) {
      setErr(pick(UI.errServer, lang));
    } finally {
      setBusy(false);
    }
  };

  const countryLabel = (c) => {
    const hit = COUNTRIES.find(([en]) => en === c);
    if (!hit) return c;
    return lang === 'zh' ? hit[1] : hit[0];
  };

  if (done) {
    return (
      <section className="ql-page">
        <div className="ql-wrap ql-done">
          <span className="ql-done-badge" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5 10 17.5 19 7.5" /></svg>
          </span>
          <h1>{pick(UI.doneTitle, lang)}</h1>
          <p>{pick(UI.doneText, lang)}</p>
          <p className="ql-done-no">{done.no}</p>
          <div className="ql-done-actions">
            <Link className="ql-btn primary" to="/products">{pick(UI.doneAgain, lang)}</Link>
          </div>
        </div>
      </section>
    );
  }

  if (count === 0) {
    return (
      <section className="ql-page">
        <div className="ql-wrap ql-empty">
          <h1>{pick(UI.empty, lang)}</h1>
          <p>{pick(UI.emptyHint, lang)}</p>
          <Link className="ql-btn primary" to="/products">{pick(UI.emptyBtn, lang)}</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="ql-page">
      <div className="ql-wrap">
        <nav className="ql-crumb" aria-label="breadcrumb">
          <Link to="/">{pick(UI.crumbHome, lang)}</Link>
          <span aria-hidden="true">/</span>
          <span className="current">{pick(UI.crumbQuote, lang)}</span>
        </nav>

        <header className="ql-head">
          <h1>{pick(UI.title, lang)}</h1>
          <p>{pick(UI.sub, lang)}</p>
        </header>

        <div className="ql-grid">
          <div className="ql-form-wrap">
            <div className="ql-form">
              <h2>{pick(UI.formTitle, lang)}</h2>
              <div className="ql-row">
                <label className="ql-field">
                  <span>{pick(UI.company, lang)}<em>*</em></span>
                  <input value={form.company} onChange={set('company')} autoComplete="organization" />
                </label>
                <label className="ql-field">
                  <span>{pick(UI.contact, lang)}<em>*</em></span>
                  <input value={form.contact} onChange={set('contact')} autoComplete="name" />
                </label>
              </div>
              <div className="ql-row">
                <label className="ql-field">
                  <span>{pick(UI.email, lang)}<em>*</em></span>
                  <input type="email" value={form.email} onChange={set('email')} autoComplete="email" />
                </label>
                <label className="ql-field">
                  <span>{pick(UI.country, lang)}</span>
                  <select value={form.country} onChange={set('country')}>
                    <option value="">{pick(UI.countryPick, lang)}</option>
                    {COUNTRIES.map(([en, zh]) => (
                      <option key={en} value={en}>{lang === 'zh' ? zh : en}</option>
                    ))}
                    <option value="Other">{pick(UI.countryOther, lang)}</option>
                  </select>
                </label>
              </div>
              <div className="ql-row">
                <label className="ql-field">
                  <span>{pick(UI.trade, lang)}</span>
                  <select value={form.trade} onChange={set('trade')}>
                    <option value="">{pick(UI.tradePick, lang)}</option>
                    {(lang === 'zh' ? UI.tradeOpts.zh : UI.tradeOpts.en).map((t, i) => (
                      <option key={t} value={(lang === 'zh' ? UI.tradeOpts.en[i] : t)}>{t}</option>
                    ))}
                  </select>
                </label>
                <label className="ql-field">
                  <span>{pick(UI.volume, lang)}</span>
                  <input value={form.volume} onChange={set('volume')} placeholder={pick(UI.volumePh, lang)} />
                </label>
              </div>
              <div className="ql-row">
                <label className="ql-field ql-field-full">
                  <span>{pick(UI.oem, lang)}</span>
                  <select value={form.oem} onChange={set('oem')}>
                    <option value="">{pick(UI.tradePick, lang)}</option>
                    {(lang === 'zh' ? UI.oemOpts.zh : UI.oemOpts.en).map((t, i) => (
                      <option key={t} value={(lang === 'zh' ? UI.oemOpts.en[i] : t)}>{t}</option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="ql-field ql-field-full">
                <span>{pick(UI.notes, lang)}</span>
                <textarea rows={3} value={form.notes} onChange={set('notes')} placeholder={pick(UI.notesPh, lang)} />
              </label>

              {err && <p className="ql-err">{err}</p>}

              <div className="ql-actions">
                <button type="button" className="ql-btn primary" disabled={busy} onClick={submit}>
                  {busy ? pick(UI.submitting, lang) : pick(UI.submit, lang)} <span aria-hidden="true">→</span>
                </button>
                <button type="button" className="ql-btn line" disabled={pdfBusy} onClick={downloadPdf}>{pdfBusy ? pick(UI.printing, lang) : pick(UI.print, lang)}</button>
                <a ref={mailRef} className="ql-mail-link" href={mailtoHref}>{pick(UI.mailFallback, lang)}</a>
              </div>
              <p className="ql-hint">{pick(UI.hint, lang)}</p>
            </div>
          </div>

          <div className="ql-preview">
            <span className="ql-preview-label">{pick(UI.previewLabel, lang)} · A4</span>

            <article className="ql-sheet" id="quote-sheet">
              <div className="ql-sheet-top">
                <div className="ql-brand">
                  <div className="ql-brand-name">AOSUO</div>
                  <div className="ql-brand-sub">{pick(UI.sheetBrand, lang)}</div>
                </div>
                <div className="ql-sheet-title">
                  <div className="ql-t">{pick(UI.sheetQuote, lang)}</div>
                </div>
              </div>

              <dl className="ql-sheet-info">
                <div className="ql-info-col">
                  <div className="ql-info-row"><dt>{pick(UI.no, lang)}</dt><dd><b>{rec.no}</b></dd></div>
                  <div className="ql-info-row"><dt>{pick(UI.date, lang)}</dt><dd>{rec.date}</dd></div>
                  <div className="ql-info-row"><dt>{pick(UI.valid, lang)}</dt><dd>{pick(UI.validV, lang)}</dd></div>
                </div>
                <div className="ql-info-col">
                  <div className="ql-info-row"><dt>{pick(UI.company, lang)}</dt><dd>{form.company || pick(UI.unset, lang)}</dd></div>
                  <div className="ql-info-row"><dt>{pick(UI.contact, lang)}</dt><dd>{form.contact || pick(UI.unset, lang)}</dd></div>
                  <div className="ql-info-row"><dt>{pick(UI.email, lang)}</dt><dd>{form.email || pick(UI.unset, lang)}</dd></div>
                  <div className="ql-info-row"><dt>{pick(UI.country, lang)}</dt><dd>{form.country ? countryLabel(form.country) : pick(UI.unset, lang)}</dd></div>
                </div>
              </dl>

              <table className="ql-table">
                <thead>
                  <tr>
                    <th>{pick(UI.colNo, lang)}</th>
                    <th>{pick(UI.colProduct, lang)}</th>
                    <th>{pick(UI.colModel, lang)}</th>
                    <th>{pick(UI.colSpec, lang)}</th>
                    <th className="r">{pick(UI.colQty, lang)}</th>
                    <th className="r">{pick(UI.colPrice, lang)}</th>
                    <th className="r">{pick(UI.colSub, lang)}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={`${r.id}-${r.spec}`}>
                      <td>{r.idx}</td>
                      <td>
                        <div className="ql-pn">{r.zh}</div>
                        <div className="ql-pe">{r.en}</div>
                      </td>
                      <td>{r.model || '—'}</td>
                      <td>{r.spec || '—'}</td>
                      <td className="r">{r.qty}</td>
                      {r.price != null ? (
                        <>
                          <td className="r">{money(r.price)}</td>
                          <td className="r">{money(r.price * r.qty)}</td>
                        </>
                      ) : (
                        <>
                          <td className="r ql-tbd">{pick(UI.tbd, lang)}</td>
                          <td className="r ql-tbd">TBD</td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="ql-sheet-bottom">
                <div className="ql-terms">
                  <b>{pick(UI.terms, lang)}</b>
                  <ul>
                    <li>{hasPriced ? pick(UI.terms1p, lang) : pick(UI.terms1, lang)}</li>
                    <li>{pick(UI.terms2, lang)}</li>
                    <li>{pick(UI.terms3, lang)}</li>
                  </ul>
                </div>
                <div className="ql-totals">
                  <div className="ql-tot-row"><span>{pick(UI.totalQty, lang)}</span><span>{totalQty} {pick(UI.unit, lang)}</span></div>
                  <div className="ql-tot-row grand">
                    <span>{pick(UI.total, lang)}</span>
                    <span>
                      {hasPriced ? money(subtotal) : ''}
                      {hasPriced && hasTbd ? <em className="ql-mixed"> + {pick(UI.tbdLong, lang)}</em> : null}
                      {!hasPriced ? <span className="ql-tbd">{pick(UI.tbdLong, lang)}</span> : null}
                    </span>
                  </div>
                </div>
              </div>

              <div className="ql-sheet-foot">
                <span>{links.email} · WhatsApp +86 193 1254 8860</span>
                <span>1 / 1</span>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
