import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useLang, pick } from '../../context/LanguageContext';
import { useQuoteCart } from '../../context/QuoteCartContext';
import { allProducts } from '../../data/products';
import { specOptions } from './specs';
import './quote.css';

const UI = {
  title: { zh: '询价单', en: 'Quote List' },
  sub: (n, q, lang) => (lang === 'zh' ? `已选 ${n} 种产品，共 ${q} 件` : `${n} product${n > 1 ? 's' : ''}, ${q} pcs in total`),
  empty: { zh: '询价单还是空的', en: 'Your quote list is empty' },
  emptyHint: {
    zh: '在产品详情页选择规格和数量，点「加入询价单」，这里会汇总成一张报价单。',
    en: 'Pick a specification and quantity on a product page, then tap "Add to Quote List" — everything is collected into one quotation.',
  },
  browse: { zh: '去浏览产品', en: 'Browse products' },
  price: { zh: '待核价', en: 'TBD' },
  priceLabel: { zh: '单价与总价', en: 'Unit & total price' },
  generate: { zh: '生成报价单', en: 'Generate Quote' },
  clear: { zh: '清空', en: 'Clear' },
  clearConfirm: { zh: '清空询价单？', en: 'Clear the quote list?' },
  remove: { zh: '移除', en: 'Remove' },
  model: { zh: '型号', en: 'Model' },
  added: { zh: '已加入询价单', en: 'Added to quote list' },
  view: { zh: '查看询价单', en: 'View list' },
  noSpec: { zh: '单一规格', en: 'Single specification' },
  gone: { zh: '已下架', en: 'Unavailable' },
  dockLabel: { zh: '询价单', en: 'Quote' },
  openAria: { zh: '打开询价单', en: 'Open quote list' },
  closeAria: { zh: '关闭询价单', en: 'Close quote list' },
  minus: { zh: '减少数量', en: 'Decrease quantity' },
  plus: { zh: '增加数量', en: 'Increase quantity' },
  qty: { zh: '数量', en: 'Qty' },
  moq: { zh: '起订量', en: 'MOQ' },
  unit: { zh: '件', en: 'pcs' },
};

const byId = new Map(allProducts.map((p) => [p.id, p]));

function moqOf(product) {
  const row = (product.specs || []).find((s) => /^(MOQ|起订量)$/i.test(String((s.en && s.en[0]) || '').trim()) || String((s.zh && s.zh[0]) || '').trim() === '起订量');
  if (!row) return '';
  const v = (row.en && row.en[1]) || (row.zh && row.zh[1]) || '';
  return String(v).trim();
}

function CartIcon({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 5h2l2.2 10.2a1.5 1.5 0 0 0 1.5 1.2h7.9a1.5 1.5 0 0 0 1.46-1.16L20.5 8H7" />
      <circle cx="10" cy="20" r="1.2" />
      <circle cx="17" cy="20" r="1.2" />
    </svg>
  );
}

export default function QuoteDock() {
  const { lang } = useLang();
  const cart = useQuoteCart();
  const { items, count, totalQty, setQty, remove, clear, open, setOpen, toast, dismissToast } = cart;
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const onQuotePage = pathname === '/quote';

  // 打开时锁滚动 + ESC 关闭
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, setOpen]);

  // 询价单被清空时自动收起抽屉
  useEffect(() => {
    if (open && count === 0) setOpen(false);
  }, [open, count, setOpen]);

  const goQuote = () => {
    setOpen(false);
    navigate('/quote');
  };

  // 显示规则：没有产品就完全不显示入口（纯浏览的用户不会被打扰）
  const showEntry = count > 0 && !onQuotePage;

  return (
    <>
      {showEntry && (
        <>
          {/* 桌面端：右侧边缘竖条 */}
          <button type="button" className="quote-tab" onClick={() => setOpen(true)} aria-label={`${pick(UI.openAria, lang)}（${count}）`}>
            <span className="quote-tab-badge">{count}</span>
            <CartIcon />
            <span className="quote-tab-text">{pick(UI.dockLabel, lang)}</span>
          </button>

          {/* 移动端：底部悬浮条 */}
          <button type="button" className="quote-bar" onClick={() => setOpen(true)} aria-label={pick(UI.openAria, lang)}>
            <span className="quote-bar-l">
              <span className="quote-bar-badge">{count}</span>
              {pick(UI.dockLabel, lang)}
              <span className="quote-bar-qty">{totalQty} {pick(UI.unit, lang)}</span>
            </span>
            <span className="quote-bar-go">{pick(UI.view, lang)}</span>
          </button>
        </>
      )}

      {open && (
        <div className="quote-layer">
          <div className="quote-mask" onClick={() => setOpen(false)} aria-hidden="true" />
          <aside className="quote-drawer" role="dialog" aria-modal="true" aria-label={pick(UI.title, lang)}>
            <div className="quote-grab" aria-hidden="true" />
            <div className="quote-head">
              <div>
                <h2>{pick(UI.title, lang)}</h2>
                <p>{UI.sub(count, totalQty, lang)}</p>
              </div>
              <button type="button" className="quote-x" onClick={() => setOpen(false)} aria-label={pick(UI.closeAria, lang)}>×</button>
            </div>

            {count === 0 ? (
              <div className="quote-empty">
                <p className="quote-empty-t">{pick(UI.empty, lang)}</p>
                <p className="quote-empty-h">{pick(UI.emptyHint, lang)}</p>
                <button type="button" className="quote-cta primary" onClick={() => { setOpen(false); navigate('/products'); }}>
                  {pick(UI.browse, lang)}
                </button>
              </div>
            ) : (
              <>
                <div className="quote-list">
                  {items.map((it) => {
                    const p = byId.get(it.id);
                    const name = p ? (lang === 'zh' ? p.zh : p.en) : it.id;
                    const alt = p ? (lang === 'zh' ? p.en : p.zh) : '';
                    const img = p && p.image ? p.image : '';
                    const moq = p ? moqOf(p) : '';
                    let specText = it.spec;
                    if (!specText && p && specOptions(p).length) specText = '';
                    return (
                      <div className="quote-item" key={`${it.id}::${it.spec}`}>
                        <span className="quote-thumb">
                          {img ? <img src={img} alt="" loading="lazy" /> : <span className="quote-thumb-empty">AOSUO</span>}
                        </span>
                        <div className="quote-item-main">
                          <div className="quote-name">{name}</div>
                          {alt && <div className="quote-en">{alt}</div>}
                          <div className="quote-chips">
                            {p && p.model ? <span className="quote-chip">{pick(UI.model, lang)} <b>{p.model}</b></span> : null}
                            {it.spec ? <span className="quote-chip spec">{it.spec}</span> : null}
                            {!p ? <span className="quote-chip spec">{pick(UI.gone, lang)}</span> : null}
                            {moq ? <span className="quote-chip spec">{pick(UI.moq, lang)} {moq}</span> : null}
                          </div>
                        </div>
                        <div className="quote-item-right">
                          <span className="quote-qty">
                            <button type="button" onClick={() => (it.qty <= 1 ? remove(it.id, it.spec) : setQty(it.id, it.spec, it.qty - 1))} aria-label={pick(UI.minus, lang)}>−</button>
                            <input
                              value={it.qty}
                              inputMode="numeric"
                              aria-label={`${pick(UI.qty, lang)} ${name}`}
                              onChange={(e) => {
                                const digits = e.target.value.replace(/[^\d]/g, '');
                                setQty(it.id, it.spec, digits === '' ? 1 : parseInt(digits, 10));
                              }}
                            />
                            <button type="button" onClick={() => setQty(it.id, it.spec, it.qty + 1)} aria-label={pick(UI.plus, lang)}>+</button>
                          </span>
                          <button type="button" className="quote-del" onClick={() => remove(it.id, it.spec)}>
                            <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2 3h8M4.5 3V2h3v1M3.2 3l.5 6.5h4.6L8.8 3" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" /></svg>
                            {pick(UI.remove, lang)}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="quote-foot">
                  <div className="quote-sum">
                    <span>{UI.sub(count, totalQty, lang)}</span>
                    <span>{pick(UI.priceLabel, lang)} <b>{pick(UI.price, lang)}</b></span>
                  </div>
                  <div className="quote-foot-row">
                    <button type="button" className="quote-cta primary" onClick={goQuote}>
                      {pick(UI.generate, lang)} <span aria-hidden="true">→</span>
                    </button>
                    <button type="button" className="quote-clear" onClick={() => { if (window.confirm(pick(UI.clearConfirm, lang))) clear(); }}>
                      {pick(UI.clear, lang)}
                    </button>
                  </div>
                </div>
              </>
            )}
          </aside>
        </div>
      )}

      {toast && (
        <div className="quote-toast" role="status">
          <span className="quote-toast-ok">
            <i aria-hidden="true">
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M1.8 5.2 4 7.4l4.2-4.6" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </i>
            <span><b>{pick(UI.added, lang)}</b>{toast.label ? `　${toast.label}` : ''}</span>
          </span>
          <button type="button" className="quote-toast-btn" onClick={() => { dismissToast(); setOpen(true); }}>
            {pick(UI.view, lang)}
          </button>
          <button type="button" className="quote-toast-x" onClick={dismissToast} aria-label="close">×</button>
        </div>
      )}
    </>
  );
}
