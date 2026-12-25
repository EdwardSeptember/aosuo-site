import { useEffect, useMemo, useRef, useState } from 'react';
import { allProducts, productCategories } from '../../data/products';
import { useLang, pick } from '../../context/LanguageContext';
import {
  REPO, BRANCH, API, CURRENCIES, MAX_UPLOAD_MB,
  normalizePrice, checkSizes, toWebpInfo, imageWarning,
  saveModel, savePrice, removeProduct, saveProductAtomic, createProductAtomic,
} from './repo';
import './admin.css';

const TOKEN_KEY = 'edward_admin_key';
const PAGE_SIZE = 50;

const FLAGS = [
  { id: 'noMain', label: '缺主图', test: (p) => !p.image && !(p.images && p.images.length) },
  { id: 'oneImg', label: '只有 1 张图', test: (p) => imgCount(p) === 1 },
  { id: 'noPrice', label: '没填价格', test: (p) => !(p.price && Number(p.price.amount) > 0) },
  { id: 'noDetail', label: '没填详情', test: (p) => !hasDetail(p) },
];

function imgCount(p) {
  const list = p.images && p.images.length ? p.images : p.image ? [p.image] : [];
  return list.length;
}
function hasDetail(p) {
  const d = p.detail;
  if (d && ((d.zh && d.zh.length) || (d.en && d.en.length))) return true;
  return !!(p.desc && (p.desc.zh || p.desc.en));
}

let keySeq = 0;
const newKey = () => `k${Date.now().toString(36)}${(keySeq += 1)}`;

// 把产品数据转成编辑表单
function toForm(p, isNew) {
  const specs = p.specs || [];
  const imgs = p.images && p.images.length ? p.images : p.image ? [p.image] : [];
  const toBlocks = (list) => (list || []).map((b) => ({ ...b, key: newKey() }));
  let detail = { zh: toBlocks(p.detail && p.detail.zh), en: toBlocks(p.detail && p.detail.en) };
  // 兼容旧的 desc：没有 detail 时转成一个文字块
  if (!detail.zh.length && !detail.en.length && p.desc) {
    detail = {
      zh: p.desc.zh ? [{ type: 'text', text: p.desc.zh, key: newKey() }] : [],
      en: p.desc.en ? [{ type: 'text', text: p.desc.en, key: newKey() }] : [],
    };
  }
  return {
    isNew,
    id: p.id || '',
    cat: p.cat || 'prosthetic-feet',
    zh: p.zh || '',
    en: p.en || '',
    model: p.model || '',
    price: p.price && p.price.amount ? String(p.price.amount) : '',
    currency: (p.price && p.price.currency) || 'USD',
    specRows: specs.map((s) => ({
      zk: (s.zh && s.zh[0]) || '',
      zv: (s.zh && s.zh[1]) || '',
      ek: (s.en && s.en[0]) || '',
      ev: (s.en && s.en[1]) || '',
    })),
    sizeCols: p.sizes && p.sizes.cols ? p.sizes.cols.join(', ') : '',
    sizeRows: p.sizes && p.sizes.rows ? p.sizes.rows.map((r) => r.join(', ')).join('\n') : '',
    sizeNote: (p.sizes && p.sizes.note) || '',
    gallery: imgs.map((u) => ({ key: newKey(), src: u, url: u })),
    detail,
    detailLang: 'zh',
  };
}

/* ---------- 小组件：带尺寸与质量提示的缩略图 ---------- */
function SizedImg({ src, w, h, onSize }) {
  return (
    <img
      src={src}
      alt=""
      onLoad={(e) => {
        if (!w && onSize) onSize(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight);
      }}
    />
  );
}

export default function AdminDock() {
  const { lang } = useLang();
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '');
  const [open, setOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [tokenInput, setTokenInput] = useState('');
  const [remember, setRemember] = useState(true);
  const [authErr, setAuthErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [flags, setFlags] = useState(() => new Set());
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState('');
  const [overrides, setOverrides] = useState({});
  const [removed, setRemoved] = useState(() => new Set());
  const [added, setAdded] = useState([]);
  const [editing, setEditing] = useState(null);
  const [dragIdx, setDragIdx] = useState(-1);
  const [dropOver, setDropOver] = useState(false);
  const galleryFileRef = useRef(null);
  const blockFileRef = useRef(null);
  const blockTarget = useRef(null);
  const toastTimer = useRef(0);

  const say = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 6000);
  };

  useEffect(() => {
    if (!token) return;
    fetch(`${API}src/data/products.js?ref=${BRANCH}`, { headers: { 'x-admin-key': token }, cache: 'no-store' }).then((r) => {
      if (r.status === 401) {
        localStorage.removeItem(TOKEN_KEY);
        setToken('');
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!open && !loginOpen && !editing) return undefined;
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (editing) { if (!busy) setEditing(null); return; }
      setOpen(false);
      setLoginOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, loginOpen, editing, busy]);

  useEffect(() => {
    const onAdmin = () => {
      if (token) setOpen((v) => !v);
      else setLoginOpen((v) => !v);
    };
    window.addEventListener('edward:admin', onAdmin);
    return () => window.removeEventListener('edward:admin', onAdmin);
  }, [token]);

  const login = async () => {
    const t = tokenInput.trim();
    if (!t) return;
    setAuthErr('');
    setBusy(true);
    try {
      const r = await fetch(`${API}src/data/products.js?ref=${BRANCH}`, { headers: { 'x-admin-key': t }, cache: 'no-store' });
      if (r.status === 401) throw new Error('密码错误');
      if (!r.ok) {
        let m = '';
        try { m = (await r.json()).error || ''; } catch (e) { m = ''; }
        throw new Error(m || `验证失败：${r.status}`);
      }
      if (remember) localStorage.setItem(TOKEN_KEY, t);
      setToken(t);
      setLoginOpen(false);
      setTokenInput('');
      setOpen(true);
      say('已登录，可以开始修改');
    } catch (err) {
      setAuthErr(err.message);
    } finally {
      setBusy(false);
    }
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken('');
    setOpen(false);
    say('已退出登录');
  };

  /* ---------- 列表：合并本地改动 → 筛选 → 分页 ---------- */
  const merged = useMemo(
    () => [...added, ...allProducts]
      .filter((p) => !removed.has(p.id))
      .map((p) => (overrides[p.id] ? { ...p, ...overrides[p.id] } : p)),
    [added, removed, overrides],
  );

  const filtered = useMemo(() => {
    const kw = q.trim().toLowerCase();
    const active = FLAGS.filter((f) => flags.has(f.id));
    return merged
      .filter((p) => cat === 'all' || p.cat === cat)
      .filter((p) => !kw || `${p.zh} ${p.en} ${p.model} ${p.id}`.toLowerCase().includes(kw))
      .filter((p) => active.every((f) => f.test(p)));
  }, [merged, q, cat, flags]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const curPage = Math.min(page, pages);
  const list = filtered.slice((curPage - 1) * PAGE_SIZE, curPage * PAGE_SIZE);
  useEffect(() => { setPage(1); }, [q, cat, flags]);

  const flagCount = useMemo(() => {
    const m = {};
    FLAGS.forEach((f) => { m[f.id] = merged.filter((p) => (cat === 'all' || p.cat === cat) && f.test(p)).length; });
    return m;
  }, [merged, cat]);

  const toggleFlag = (id) => setFlags((s) => {
    const n = new Set(s);
    if (n.has(id)) n.delete(id); else n.add(id);
    return n;
  });

  const guard = async (fn) => {
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      if (err.message === 'KEY') {
        localStorage.removeItem(TOKEN_KEY);
        setToken('');
        setEditing(null);
        setLoginOpen(true);
        setAuthErr('登录已失效，请重新输入密码');
      } else {
        say('失败：' + err.message);
      }
    } finally {
      setBusy(false);
      setProgress('');
    }
  };

  const commitModel = (p, value) => {
    const v = value.trim();
    if (!v || v === p.model) return;
    guard(async () => {
      await saveModel(token, p, v);
      setOverrides((o) => ({ ...o, [p.id]: { ...o[p.id], model: v } }));
      say('型号已保存，约 1–2 分钟后上线');
    });
  };

  const commitPrice = (p, value, currency) => {
    const next = normalizePrice(value, currency);
    const cur = p.price && p.price.amount ? p.price : null;
    const same = cur ? (next && cur.amount === next.amount && cur.currency === next.currency) : !next;
    if (same) return;
    guard(async () => {
      await savePrice(token, p, value, currency);
      setOverrides((o) => ({ ...o, [p.id]: { ...o[p.id], price: next } }));
      say(next ? '单价已保存，约 1–2 分钟后上线' : '已清除单价，约 1–2 分钟后上线');
    });
  };

  const del = (p) => {
    if (!window.confirm(`确定删除「${p.zh} ${p.model}」吗？此操作会从仓库里移除这款产品。`)) return;
    guard(async () => {
      await removeProduct(token, p);
      setRemoved((s) => new Set(s).add(p.id));
      say('已删除，约 1–2 分钟后上线');
    });
  };

  /* ---------- 编辑弹窗 ---------- */
  const openEdit = (p) => setEditing(toForm(p, false));
  const openNew = () => setEditing(toForm({ cat: cat !== 'all' ? cat : 'prosthetic-feet' }, true));
  const patchEdit = (patch) => setEditing((e) => (e ? { ...e, ...(typeof patch === 'function' ? patch(e) : patch) } : e));

  // 压缩一批文件，返回 [{ key, src, blob, w, h }]；超限 / 非图片的跳过并提示
  const compress = async (files) => {
    const out = [];
    const errs = [];
    for (let i = 0; i < files.length; i += 1) {
      setProgress(`压缩图片 ${i + 1} / ${files.length}…`);
      try {
        const r = await toWebpInfo(files[i]);
        out.push({ key: newKey(), src: URL.createObjectURL(r.blob), blob: r.blob, w: r.w, h: r.h });
      } catch (e) {
        errs.push(e.message);
      }
    }
    setProgress('');
    if (errs.length) say(errs.join('；'));
    return out;
  };

  const addGalleryFiles = async (fileList) => {
    const files = [...(fileList || [])].filter((f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp|avif|heic)$/i.test(f.name));
    if (!files.length) return;
    const items = await compress(files);
    patchEdit((e) => ({ gallery: [...e.gallery, ...items] }));
  };

  const setGallerySize = (key, w, h) => patchEdit((e) => ({ gallery: e.gallery.map((g) => (g.key === key ? { ...g, w, h } : g)) }));

  const moveGallery = (from, to) => patchEdit((e) => {
    if (to < 0 || to >= e.gallery.length || from === to) return {};
    const arr = [...e.gallery];
    const [x] = arr.splice(from, 1);
    arr.splice(to, 0, x);
    return { gallery: arr };
  });

  /* 详情块 */
  const blocksOf = (e, l) => e.detail[l] || [];
  const setBlocks = (l, fn) => patchEdit((e) => ({ detail: { ...e.detail, [l]: fn(blocksOf(e, l)) } }));
  const addBlock = (type) => {
    if (!editing) return;
    const l = editing.detailLang;
    if (type === 'image') {
      blockTarget.current = { lang: l, key: null };
      blockFileRef.current?.click();
      return;
    }
    setBlocks(l, (b) => [...b, { type, text: '', key: newKey() }]);
  };
  const onBlockFiles = async (fileList) => {
    const files = [...(fileList || [])];
    const target = blockTarget.current;
    if (!files.length || !target) return;
    const items = await compress(files);
    if (!items.length) return;
    setBlocks(target.lang, (b) => {
      if (target.key) {
        return b.map((x) => (x.key === target.key ? { ...x, src: items[0].src, blob: items[0].blob, w: items[0].w, h: items[0].h, upload: true } : x));
      }
      return [...b, ...items.map((it) => ({ type: 'image', src: it.src, blob: it.blob, w: it.w, h: it.h, caption: '', key: it.key, upload: true }))];
    });
  };
  const copyStructure = () => {
    if (!editing) return;
    const zh = blocksOf(editing, 'zh');
    if (!zh.length) { say('中文详情还没有内容'); return; }
    if (blocksOf(editing, 'en').length && !window.confirm('英文详情已有内容，确定用中文的结构覆盖吗？')) return;
    patchEdit((e) => ({
      detailLang: 'en',
      detail: {
        ...e.detail,
        en: e.detail.zh.map((b) => (b.type === 'image'
          ? { ...b, caption: '', key: newKey() }
          : { type: b.type, text: '', key: newKey() })),
      },
    }));
  };

  const saveEdit = () => {
    const e = editing;
    if (!e) return;
    if (!e.zh.trim() || !e.en.trim()) { say('请填写中文名和英文名'); return; }
    if (e.isNew && !e.model.trim()) { say('请填写型号'); return; }
    const sz = checkSizes(e.sizeCols, e.sizeRows);
    if (!sz.ok) { say(sz.msg); return; }

    // 需要上传的图片：图库新图 + 详情里的新图（同一个 blob 只传一次）
    const uploads = [];
    const seen = new Map();
    const want = (it) => {
      if (!it.blob) return;
      if (seen.has(it.blob)) return;
      seen.set(it.blob, it.key);
      uploads.push({ key: it.key, blob: it.blob });
    };
    e.gallery.forEach(want);
    ['zh', 'en'].forEach((l) => blocksOf(e, l).forEach((b) => b.type === 'image' && want(b)));
    const keyOfBlob = (blob) => seen.get(blob);

    const specRows = e.specRows.filter((r) => r.zk.trim() || r.zv.trim() || r.ek.trim() || r.ev.trim());
    let specs = specRows.map((r) => ({
      en: [r.ek.trim() || r.zk.trim(), r.ev.trim() || r.zv.trim()],
      zh: [r.zk.trim() || r.ek.trim(), r.zv.trim() || r.ev.trim()],
    }));
    if (e.isNew && !specs.length) specs = [{ en: ['Item NO.', e.model.trim()], zh: ['型号', e.model.trim()] }];
    const sizes = sz.sizes ? { ...sz.sizes, ...(e.sizeNote.trim() ? { note: e.sizeNote.trim() } : {}) } : undefined;
    const price = normalizePrice(e.price, e.currency) || undefined;

    const buildPatch = (pathOf) => {
      const srcOf = (it) => (it.blob ? pathOf(keyOfBlob(it.blob)) : it.url || it.src);
      const images = e.gallery.map(srcOf).filter(Boolean);
      const blocks = (l) => blocksOf(e, l).map((b) => (b.type === 'image'
        ? { type: 'image', src: srcOf(b), caption: b.caption || '' }
        : { type: b.type, text: b.text || '' }));
      return {
        zh: e.zh.trim(),
        en: e.en.trim(),
        model: e.model.trim(),
        price,
        image: images[0] || '',
        images,
        specs,
        sizes,
        desc: undefined, // 旧的 desc 已并入 detail
        detail: { zh: blocks('zh'), en: blocks('en') },
      };
    };

    guard(async () => {
      if (e.isNew) {
        const res = await createProductAtomic(token, e.cat, buildPatch, uploads, setProgress);
        setAdded((a) => [res.product, ...a]);
        say('已新增，约 1–2 分钟后上线');
      } else {
        const res = await saveProductAtomic(token, { id: e.id, cat: e.cat }, buildPatch, uploads, setProgress);
        const p = res.product;
        setOverrides((o) => ({
          ...o,
          [e.id]: {
            zh: p.zh, en: p.en, model: p.model, price: p.price || null, image: p.image, images: p.images,
            specs: p.specs, sizes: p.sizes || null, desc: null, detail: p.detail || null,
          },
        }));
        say('已保存，约 1–2 分钟后上线');
      }
      setEditing(null);
    });
  };

  const catName = (id) => pick(productCategories.find((c) => c.id === id) || { zh: id, en: id }, lang);
  const pager = (
    <div className="admin-pager">
      <button type="button" className="admin-btn admin-btn-sm admin-btn-ghost" disabled={curPage <= 1} onClick={() => setPage(curPage - 1)}>上一页</button>
      <span>第 {curPage} / {pages} 页</span>
      <button type="button" className="admin-btn admin-btn-sm admin-btn-ghost" disabled={curPage >= pages} onClick={() => setPage(curPage + 1)}>下一页</button>
    </div>
  );

  return (
    <div className="admin-dock">
      {loginOpen && (
        <div className="admin-mask" onClick={(e) => { if (e.target === e.currentTarget) setLoginOpen(false); }}>
          <div className="admin-login" role="dialog" aria-modal="true">
            <button className="admin-x" type="button" onClick={() => setLoginOpen(false)} aria-label="关闭">×</button>
            <h3>管理员登录</h3>
            <p className="admin-hint">输入管理密码后，可以编辑产品资料、上传照片、编辑详情页，也可以新增或删除产品。</p>
            <input
              className="admin-input"
              type="password"
              autoComplete="current-password"
              autoFocus
              placeholder="请输入管理密码"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') login(); }}
            />
            <label className="admin-remember">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              记住这台设备
            </label>
            {authErr && <p className="admin-err">{authErr}</p>}
            <div className="admin-login-row">
              <button className="admin-btn" type="button" disabled={busy} onClick={login}>{busy ? '验证中…' : '登录'}</button>
            </div>
          </div>
        </div>
      )}

      {open && token && (
        <aside className="admin-panel" aria-label="产品管理">
          <div className="admin-head">
            <div>
              <strong>产品管理</strong>
              <span>已登录 · {REPO}</span>
            </div>
            <div className="admin-head-btns">
              <button type="button" className="admin-link" onClick={logout}>退出</button>
              <button type="button" className="admin-x" onClick={() => setOpen(false)} aria-label="关闭">×</button>
            </div>
          </div>

          <div className="admin-tools">
            <input className="admin-input" placeholder="搜索中英文名 / 型号 / id" value={q} onChange={(e) => setQ(e.target.value)} />
            <select className="admin-input" value={cat} onChange={(e) => setCat(e.target.value)}>
              <option value="all">全部系列</option>
              {productCategories.map((c) => <option key={c.id} value={c.id}>{pick(c, lang)}</option>)}
            </select>
            <button className="admin-btn admin-btn-sm" type="button" onClick={openNew}>＋ 新增产品</button>
          </div>
          <div className="admin-flags">
            {FLAGS.map((f) => (
              <button key={f.id} type="button" className={`admin-flag${flags.has(f.id) ? ' on' : ''}`} onClick={() => toggleFlag(f.id)}>
                {f.label}<em>{flagCount[f.id]}</em>
              </button>
            ))}
          </div>
          <div className="admin-count">
            <span>共 <b>{merged.length}</b> 款 / 当前筛选 <b>{filtered.length}</b> 款</span>
            {pages > 1 && pager}
          </div>

          <div className="admin-list">
            {list.map((p) => {
              const n = imgCount(p);
              const price = p.price;
              return (
                <div className="admin-item" key={p.id}>
                  <div className="admin-thumb">
                    {p.image ? <img src={p.image} alt="" loading="lazy" /> : <span>无图</span>}
                    <i className={n ? '' : 'zero'}>{n}图</i>
                  </div>
                  <div className="admin-item-main">
                    <div className="admin-item-name">{p.zh}</div>
                    <div className="admin-item-sub">
                      {catName(p.cat)}
                      <span className={`admin-tag${hasDetail(p) ? ' ok' : ''}`}>{hasDetail(p) ? '有详情' : '无详情'}</span>
                    </div>
                    <div className="admin-item-row">
                      <input
                        className="admin-input admin-model"
                        defaultValue={p.model}
                        key={`${p.id}-${p.model}`}
                        placeholder="型号"
                        onBlur={(e) => commitModel(p, e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur(); }}
                      />
                      <span className="admin-price-row">
                        <input
                          className="admin-input admin-price"
                          inputMode="decimal"
                          placeholder="单价"
                          defaultValue={price && price.amount ? String(price.amount) : ''}
                          key={`${p.id}-${price ? `${price.currency}-${price.amount}` : 'none'}`}
                          onBlur={(e) => commitPrice(p, e.target.value, (price && price.currency) || 'USD')}
                          onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur(); }}
                        />
                        <select
                          className="admin-input admin-cur"
                          value={(price && price.currency) || 'USD'}
                          onChange={(e) => commitPrice(p, price && price.amount ? String(price.amount) : '', e.target.value)}
                        >
                          {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </span>
                      <button className="admin-btn admin-btn-sm" type="button" onClick={() => openEdit(p)}>编辑</button>
                      <button className="admin-btn admin-btn-sm admin-danger" type="button" onClick={() => del(p)}>删除</button>
                    </div>
                  </div>
                </div>
              );
            })}
            {!list.length && <p className="admin-empty">没有匹配的产品</p>}
            {pages > 1 && <div className="admin-pager-bottom">{pager}</div>}
          </div>
        </aside>
      )}

      {editing && (
        <div className="admin-edit-mask" onClick={(ev) => { if (ev.target === ev.currentTarget && !busy) setEditing(null); }}>
          <div className="admin-edit" role="dialog" aria-modal="true" aria-label={editing.isNew ? '新增产品' : '编辑产品'}>
            <div className="admin-edit-head">
              <div>
                <strong>{editing.isNew ? '新增产品' : '编辑产品'}</strong>
                <span>{editing.isNew ? '保存后写入所选系列的数据文件' : `${editing.id} · ${catName(editing.cat)}`}</span>
              </div>
              <button type="button" className="admin-x" disabled={busy} onClick={() => setEditing(null)} aria-label="关闭">×</button>
            </div>

            <div className="admin-edit-body">
              <h4 className="admin-edit-h">基本信息</h4>
              <div className="admin-new-grid">
                {editing.isNew && (
                  <label>
                    <span>系列</span>
                    <select className="admin-input" value={editing.cat} onChange={(e) => patchEdit({ cat: e.target.value })}>
                      {productCategories.map((c) => <option key={c.id} value={c.id}>{pick(c, lang)}</option>)}
                    </select>
                  </label>
                )}
                <label>
                  <span>型号</span>
                  <input className="admin-input" value={editing.model} onChange={(e) => patchEdit({ model: e.target.value })} />
                </label>
                <label>
                  <span>中文名</span>
                  <input className="admin-input" value={editing.zh} onChange={(e) => patchEdit({ zh: e.target.value })} />
                </label>
                <label>
                  <span>英文名</span>
                  <input className="admin-input" value={editing.en} onChange={(e) => patchEdit({ en: e.target.value })} />
                </label>
                <label>
                  <span>单价（留空 = 待核价）</span>
                  <span className="admin-price-row">
                    <input className="admin-input" inputMode="decimal" value={editing.price} onChange={(e) => patchEdit({ price: e.target.value.replace(/[^\d.]/g, '') })} />
                    <select className="admin-input" value={editing.currency} onChange={(e) => patchEdit({ currency: e.target.value })}>
                      {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </span>
                </label>
              </div>

              <h4 className="admin-edit-h">产品图片（第一张是主图；拖动可排序；可把图片直接拖进来）</h4>
              <div
                className={`admin-gallery${dropOver ? ' drop' : ''}`}
                onDragOver={(ev) => { if (ev.dataTransfer.types.includes('Files')) { ev.preventDefault(); setDropOver(true); } }}
                onDragLeave={() => setDropOver(false)}
                onDrop={(ev) => {
                  if (!ev.dataTransfer.files.length) return;
                  ev.preventDefault();
                  setDropOver(false);
                  addGalleryFiles(ev.dataTransfer.files);
                }}
              >
                {editing.gallery.map((g, i) => {
                  const warn = imageWarning(g.w, g.h);
                  return (
                    <div
                      key={g.key}
                      className={`admin-gimg${i === 0 ? ' main' : ''}${g.blob ? ' new' : ''}${warn ? ' warn' : ''}${dragIdx === i ? ' dragging' : ''}`}
                      draggable
                      onDragStart={(ev) => { setDragIdx(i); ev.dataTransfer.effectAllowed = 'move'; }}
                      onDragEnd={() => setDragIdx(-1)}
                      onDragOver={(ev) => { if (dragIdx >= 0) ev.preventDefault(); }}
                      onDrop={(ev) => {
                        if (dragIdx < 0) return;
                        ev.preventDefault();
                        ev.stopPropagation();
                        moveGallery(dragIdx, i);
                        setDragIdx(-1);
                      }}
                      title={warn || undefined}
                    >
                      <SizedImg src={g.src} w={g.w} h={g.h} onSize={(w, h) => setGallerySize(g.key, w, h)} />
                      {i === 0 ? <em>主图</em> : <button type="button" className="admin-gmain" onClick={() => moveGallery(i, 0)}>设为主图</button>}
                      {g.blob && <em className="admin-gnew">待上传</em>}
                      <span className="admin-gsize">{g.w ? `${g.w}×${g.h}` : '…'}</span>
                      {warn && <span className="admin-gwarn">{warn}</span>}
                      <span className="admin-gmove">
                        <button type="button" disabled={i === 0} onClick={() => moveGallery(i, i - 1)} aria-label="前移">‹</button>
                        <button type="button" disabled={i === editing.gallery.length - 1} onClick={() => moveGallery(i, i + 1)} aria-label="后移">›</button>
                      </span>
                      <button type="button" className="admin-gdel" onClick={() => patchEdit((e) => ({ gallery: e.gallery.filter((x) => x.key !== g.key) }))}>删除</button>
                    </div>
                  );
                })}
                <button type="button" className="admin-gadd" onClick={() => galleryFileRef.current?.click()}>
                  ＋ 添加图片
                  <small>可多选 / 拖拽</small>
                </button>
              </div>
              <p className="admin-note">上传前会自动压缩为 webp（长边最大 1600px），单张不超过 {MAX_UPLOAD_MB}MB。删除只是不再引用，仓库里的原图会保留。</p>
              <input ref={galleryFileRef} type="file" accept="image/*" multiple hidden onChange={(ev) => { const f = ev.target.files; addGalleryFiles(f); ev.target.value = ''; }} />

              <h4 className="admin-edit-h">参数表</h4>
              <div className="admin-specs">
                {editing.specRows.map((r, i) => {
                  const set = (k) => (ev) => patchEdit((e) => ({ specRows: e.specRows.map((x, n) => (n === i ? { ...x, [k]: ev.target.value } : x)) }));
                  return (
                    <div className="admin-spec-row" key={i}>
                      <input className="admin-input" placeholder="中文参数名" value={r.zk} onChange={set('zk')} />
                      <input className="admin-input" placeholder="中文值" value={r.zv} onChange={set('zv')} />
                      <input className="admin-input" placeholder="English name" value={r.ek} onChange={set('ek')} />
                      <input className="admin-input" placeholder="English value" value={r.ev} onChange={set('ev')} />
                      <button type="button" className="admin-gdel" onClick={() => patchEdit((e) => ({ specRows: e.specRows.filter((_, n) => n !== i) }))} aria-label="删除这一行">×</button>
                    </div>
                  );
                })}
                <button type="button" className="admin-btn admin-btn-sm admin-btn-ghost" onClick={() => patchEdit((e) => ({ specRows: [...e.specRows, { zk: '', zv: '', ek: '', ev: '' }] }))}>＋ 添加一行参数</button>
              </div>

              <h4 className="admin-edit-h">尺码表（可选）</h4>
              <div className="admin-new-grid">
                <label>
                  <span>列名（逗号分隔，如 测量围度 (cm),货号）</span>
                  <input className="admin-input" value={editing.sizeCols} onChange={(e) => patchEdit({ sizeCols: e.target.value })} />
                </label>
                <label>
                  <span>表注（可选）</span>
                  <input className="admin-input" value={editing.sizeNote} onChange={(e) => patchEdit({ sizeNote: e.target.value })} />
                </label>
              </div>
              <label className="admin-sizes">
                <span>每行一条，列之间用 Tab 或逗号，可直接从 Excel 粘贴；留空 = 没有尺码</span>
                <textarea className="admin-input admin-sizes-area" rows={3} value={editing.sizeRows} onChange={(e) => patchEdit({ sizeRows: e.target.value })} />
              </label>

              <h4 className="admin-edit-h">详情页内容（显示在参数表和尺码表下方）</h4>
              <div className="admin-dtabs">
                {[['zh', '中文'], ['en', 'English']].map(([l, label]) => (
                  <button key={l} type="button" className={`admin-dtab${editing.detailLang === l ? ' on' : ''}`} onClick={() => patchEdit({ detailLang: l })}>
                    {label}<em>{blocksOf(editing, l).length}</em>
                  </button>
                ))}
                <button type="button" className="admin-link admin-dcopy" onClick={copyStructure}>从中文复制结构到英文</button>
              </div>
              <p className="admin-note">某种语言没填时，前台会显示另一种语言的内容。</p>

              <div className="admin-blocks">
                {blocksOf(editing, editing.detailLang).map((b, i, arr) => {
                  const l = editing.detailLang;
                  const upd = (patch) => setBlocks(l, (list) => list.map((x) => (x.key === b.key ? { ...x, ...patch } : x)));
                  const mv = (d) => setBlocks(l, (list) => {
                    const a = [...list];
                    const j = i + d;
                    if (j < 0 || j >= a.length) return a;
                    [a[i], a[j]] = [a[j], a[i]];
                    return a;
                  });
                  const warn = b.type === 'image' ? imageWarning(b.w, b.h) : '';
                  return (
                    <div className={`admin-block admin-block-${b.type}`} key={b.key}>
                      <div className="admin-block-bar">
                        <span>{b.type === 'heading' ? '小标题' : b.type === 'text' ? '段落' : '图片'}</span>
                        <button type="button" disabled={i === 0} onClick={() => mv(-1)} aria-label="上移">↑</button>
                        <button type="button" disabled={i === arr.length - 1} onClick={() => mv(1)} aria-label="下移">↓</button>
                        <button type="button" className="admin-block-del" onClick={() => setBlocks(l, (list) => list.filter((x) => x.key !== b.key))}>删除</button>
                      </div>
                      {b.type === 'heading' && (
                        <input className="admin-input" placeholder={l === 'zh' ? '小标题，如：产品特点' : 'Heading, e.g. Features'} value={b.text} onChange={(e) => upd({ text: e.target.value })} />
                      )}
                      {b.type === 'text' && (
                        <textarea className="admin-input admin-desc" rows={4} placeholder={l === 'zh' ? '段落文字，空行分段' : 'Paragraph text'} value={b.text} onChange={(e) => upd({ text: e.target.value })} />
                      )}
                      {b.type === 'image' && (
                        <div className="admin-block-img">
                          <div className={`admin-block-pic${warn ? ' warn' : ''}`}>
                            {b.src ? <SizedImg src={b.src} w={b.w} h={b.h} onSize={(w, h) => upd({ w, h })} /> : <span>未选图片</span>}
                          </div>
                          <div className="admin-block-meta">
                            <span className="admin-note">{b.w ? `${b.w}×${b.h}` : ''}{b.upload ? ' · 待上传' : ''}</span>
                            {warn && <span className="admin-gwarn static">{warn}</span>}
                            <input className="admin-input" placeholder={l === 'zh' ? '图片说明（可选）' : 'Caption (optional)'} value={b.caption || ''} onChange={(e) => upd({ caption: e.target.value })} />
                            <button type="button" className="admin-btn admin-btn-sm admin-btn-ghost" onClick={() => { blockTarget.current = { lang: l, key: b.key }; blockFileRef.current?.click(); }}>换一张</button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
                {!blocksOf(editing, editing.detailLang).length && <p className="admin-empty">还没有内容，用下面的按钮添加</p>}
                <div className="admin-block-add">
                  <button type="button" className="admin-btn admin-btn-sm admin-btn-ghost" onClick={() => addBlock('heading')}>＋ 小标题</button>
                  <button type="button" className="admin-btn admin-btn-sm admin-btn-ghost" onClick={() => addBlock('text')}>＋ 段落</button>
                  <button type="button" className="admin-btn admin-btn-sm admin-btn-ghost" onClick={() => addBlock('image')}>＋ 图片</button>
                </div>
              </div>
              <input ref={blockFileRef} type="file" accept="image/*" multiple hidden onChange={(ev) => { const f = ev.target.files; onBlockFiles(f); ev.target.value = ''; }} />
            </div>

            <div className="admin-edit-foot">
              <span className="admin-edit-tip">{progress || '图片和资料会合成一次提交写回 GitHub，约 1–2 分钟上线'}</span>
              <button type="button" className="admin-btn" disabled={busy} onClick={saveEdit}>{busy ? '保存中…' : editing.isNew ? '保存并发布' : '保存'}</button>
              <button type="button" className="admin-btn admin-btn-ghost" disabled={busy} onClick={() => setEditing(null)}>取消</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="admin-toast">{toast}</div>}
    </div>
  );
}
