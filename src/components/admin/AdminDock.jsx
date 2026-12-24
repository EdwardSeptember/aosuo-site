import { useEffect, useMemo, useRef, useState } from 'react';
import { allProducts, productCategories } from '../../data/products';
import { useLang, pick } from '../../context/LanguageContext';
import './admin.css';

/* ---------- GitHub 仓库配置 ---------- */
const REPO = 'EdwardSeptember/aosuo-site';
const BRANCH = 'main';
const TOKEN_KEY = 'edward_admin_key';
const DATA_FILES = [
  'src/data/products.js',
  'src/data/knees.js',
  'src/data/hips.js',
  'src/data/orthotics.js',
  'src/data/liner.js',
];

/* ---------- 文本编解码 ---------- */
const enc = (str) => {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  const CH = 0x8000;
  for (let i = 0; i < bytes.length; i += CH) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
  return btoa(bin);
};
const dec = (b64) => {
  const bin = atob((b64 || '').replace(/\n/g, ''));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
};
const blobToB64 = async (blob) => {
  const buf = new Uint8Array(await blob.arrayBuffer());
  let bin = '';
  const CH = 0x8000;
  for (let i = 0; i < buf.length; i += CH) bin += String.fromCharCode.apply(null, buf.subarray(i, i + CH));
  return btoa(bin);
};

/* ---------- 管理接口（经同域 Worker 代理，GitHub 令牌只存在服务端） ---------- */
const API = `/api/gh/repos/${REPO}/contents/`;

async function gh(key, path, init = {}) {
  const res = await fetch(`${API}${path}`, {
    ...init,
    cache: 'no-store',
    headers: {
      'x-admin-key': key,
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });
  if (res.status === 401) throw new Error('KEY');
  if (res.status === 404) return null;
  if (!res.ok) {
    let msg = '';
    try {
      msg = (await res.json()).error || '';
    } catch (e) {
      msg = '';
    }
    throw new Error(msg || `请求失败（${res.status}）`);
  }
  return res.json();
}
async function getFile(token, path) {
  const j = await gh(token, `${path}?ref=${BRANCH}`);
  if (!j) return null;
  return { sha: j.sha, text: dec(j.content) };
}
async function putFile(token, path, contentB64, message, sha) {
  const body = { message, content: contentB64, branch: BRANCH };
  if (sha) body.sha = sha;
  return gh(token, path, { method: 'PUT', body: JSON.stringify(body) });
}

/* ---------- 产品块定位 ---------- */
function locate(text, id) {
  const i = text.indexOf(`id: "${id}"`);
  if (i < 0) return null;
  const s = text.lastIndexOf('\n  {\n', i);
  const e = text.indexOf('\n  },', i);
  if (s < 0 || e < 0) return null;
  return { start: s + 1, end: e + 5 }; // "  }," 结束
}

async function findFileOf(token, id) {
  for (const file of DATA_FILES) {
    const f = await getFile(token, file);
    if (f && locate(f.text, id)) return { file, ...f };
  }
  return null;
}

async function saveModel(token, product, newModel) {
  const hit = await findFileOf(token, product.id);
  if (!hit) throw new Error('没找到这款产品的数据');
  const { text, start, end } = { ...hit, ...locate(hit.text, product.id) };
  let block = text.slice(start, end);
  const old = product.model || '';
  block = block.replace(/model: "(?:[^"\\]|\\.)*"/, `model: ${JSON.stringify(newModel)}`);
  if (old) block = block.split(`"${old}"]`).join(`"${newModel}"]`);
  const next = text.slice(0, start) + block + text.slice(end);
  await putFile(token, hit.file, enc(next), `管理后台：修改型号 ${product.id}（${old} → ${newModel}）`, hit.sha);
}

async function saveImage(token, product, blob) {
  const oldPath = (product.image || '').split('?')[0];
  const path = oldPath || `/assets/images/catalog/${product.id}.webp`;
  const repoPath = 'public' + path;
  // 1) 上传图片
  const existing = await gh(token, `${repoPath}?ref=${BRANCH}`);
  const b64 = await blobToB64(blob);
  await putFile(token, repoPath, b64, `管理后台：更换主图 ${product.id}`, existing ? existing.sha : undefined);
  // 2) 数据文件里更新图片地址（加版本号避免缓存）
  const ver = `?v=${Date.now()}`;
  const newUrl = path + ver;
  const hit = await findFileOf(token, product.id);
  if (!hit) return newUrl;
  const loc = locate(hit.text, product.id);
  let block = hit.text.slice(loc.start, loc.end);
  if (product.image) {
    block = block.split(`"${product.image}"`).join(`"${newUrl}"`);
  } else {
    block = block.replace(/image: ""/, `image: ${JSON.stringify(newUrl)}`);
    block = block.replace(/images: \[[^\]]*\]/, `images: [${JSON.stringify(newUrl)}]`);
  }
  const next = hit.text.slice(0, loc.start) + block + hit.text.slice(loc.end);
  await putFile(token, hit.file, enc(next), `管理后台：更新 ${product.id} 主图地址`, hit.sha);
  return newUrl;
}

async function removeProduct(token, product) {
  const hit = await findFileOf(token, product.id);
  if (!hit) throw new Error('没找到这款产品的数据');
  const loc = locate(hit.text, product.id);
  let end = loc.end;
  if (hit.text[end] === ',') end += 1;
  if (hit.text[end] === '\n') end += 1;
  const next = hit.text.slice(0, loc.start) + hit.text.slice(end);
  await putFile(token, hit.file, enc(next), `管理后台：删除产品 ${product.id}（${product.zh}）`, hit.sha);
}

async function createProduct(token, data) {
  const id = `${data.cat}-${Date.now().toString(36)}`;
  let imageUrl = '';
  if (data.blob) {
    const path = `/assets/images/catalog/${id}.webp`;
    await putFile(token, 'public' + path, await blobToB64(data.blob), `管理后台：新增产品主图 ${id}`);
    imageUrl = path;
  }
  const lines = [
    '  {',
    `    id: ${JSON.stringify(id)},`,
    `    cat: ${JSON.stringify(data.cat)},`,
    `    zh: ${JSON.stringify(data.zh)},`,
    `    en: ${JSON.stringify(data.en)},`,
    `    model: ${JSON.stringify(data.model)},`,
    `    image: ${JSON.stringify(imageUrl)},`,
    `    images: ${JSON.stringify(imageUrl ? [imageUrl] : [])},`,
  ];
  const price = normalizePrice(data.price, data.currency);
  if (price) lines.push(`    price: ${JSON.stringify(price)},`);
  lines.push(`    specs: ${JSON.stringify([{ en: ['Item NO.', data.model], zh: ['型号', data.model] }])},`);
  if (data.sizes) lines.push(`    sizes: ${JSON.stringify(data.sizes)},`);
  lines.push('  },', '');
  const block = lines.join('\n');
  const f = await getFile(token, 'src/data/products.js');
  const idx = f.text.lastIndexOf('];');
  const next = f.text.slice(0, idx) + block + f.text.slice(idx);
  await putFile(token, 'src/data/products.js', enc(next), `管理后台：新增产品 ${data.zh} ${data.model}`, f.sha);
  return { id, image: imageUrl };
}

/* ---------- 价格 ---------- */

const CURRENCIES = ['USD', 'CNY', 'EUR', 'GBP', 'AUD', 'CAD'];

// 统一成 { amount, currency }；amount 为空/0/非数字时返回 null（表示不展示单价）
function normalizePrice(amount, currency) {
  const n = Number(String(amount ?? '').trim());
  if (!Number.isFinite(n) || n <= 0) return null;
  return { amount: Math.round(n * 100) / 100, currency: CURRENCIES.includes(currency) ? currency : 'USD' };
}

// 修改已有产品的单价：有 price 行就替换，没有就插在 model 行后面
async function savePrice(token, product, amount, currency) {
  const hit = await findFileOf(token, product.id);
  if (!hit) throw new Error('没找到这款产品的数据');
  const loc = locate(hit.text, product.id);
  let block = hit.text.slice(loc.start, loc.end);
  const price = normalizePrice(amount, currency);
  const existing = block.match(/^([ \t]*)price:[^\n]*$/m);
  if (!price) {
    if (!existing) return;
    block = block.replace(/\n[ \t]*price:[^\n]*?(?=,?\n)/, '');
  } else {
    const line = `price: ${JSON.stringify(price)},`;
    if (existing) {
      block = block.replace(/^([ \t]*)price:[^\n]*$/m, `$1${line}`);
    } else {
      const m = block.match(/^([ \t]*)model:[^\n]*$/m);
      if (!m) throw new Error('产品数据里没有 model 字段，无法写入价格');
      block = block.replace(m[0], `${m[0]}\n${m[1]}${line}`);
    }
  }
  const next = hit.text.slice(0, loc.start) + block + hit.text.slice(loc.end);
  await putFile(token, hit.file, enc(next), `管理后台：${price ? '设置' : '清除'}单价 ${product.id}${price ? `（${price.currency} ${price.amount}）` : ''}`, hit.sha);
}

/* ---------- 尺码 / 规格表（与产品数据里 sizes 字段同结构） ---------- */

function parseSizeTable(colsText, rowsText) {
  const cols = String(colsText || '').split(/[,，\t]/).map((s) => s.trim()).filter(Boolean);
  const rows = String(rowsText || '')
    .split(/\r?\n/)
    .map((l) => l.split(/\t|,|，/).map((c) => c.trim()))
    .filter((r) => r.some((c) => c !== ''));
  return { cols, rows };
}

// 校验尺码表，返回 { ok, sizes, msg }
function checkSizes(colsText, rowsText) {
  const { cols, rows } = parseSizeTable(colsText, rowsText);
  if (!rows.length) return { ok: true, sizes: null };
  if (!cols.length) return { ok: false, msg: '请填写列名（默认「规格」）' };
  for (let i = 0; i < rows.length; i += 1) {
    if (rows[i].length !== cols.length) {
      return { ok: false, msg: `第 ${i + 1} 行有 ${rows[i].length} 列，应与列名数量 ${cols.length} 一致` };
    }
    if (rows[i].some((c) => c === '')) return { ok: false, msg: `第 ${i + 1} 行有空格子` };
  }
  return { ok: true, sizes: { cols, rows } };
}

/* ---------- 图片压缩 ---------- */
async function toWebp(file, max = 900, q = 0.86) {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * s);
  const h = Math.round(bmp.height * s);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bmp, 0, 0, w, h);
  return new Promise((res) => c.toBlob(res, 'image/webp', q));
}

const emptyForm = {
  cat: 'prosthetic-feet', zh: '', en: '', model: '', file: null, blob: null, preview: '',
  price: '', currency: 'USD', sizeCols: '规格', sizeRows: '',
};

export default function AdminDock() {
  const { lang } = useLang();
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '');
  const [open, setOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [tokenInput, setTokenInput] = useState('');
  const [remember, setRemember] = useState(true);
  const [authErr, setAuthErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [toast, setToast] = useState('');
  const [overrides, setOverrides] = useState({});
  const [removed, setRemoved] = useState(() => new Set());
  const [added, setAdded] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [adding, setAdding] = useState(false);
  const fileRef = useRef(null);
  const formFileRef = useRef(null);
  const toastTimer = useRef(0);

  const say = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 3200);
  };

  useEffect(() => {
    if (!token) return;
    // 已有密码则后台静默校验一次
    fetch(`${API}src/data/products.js?ref=${BRANCH}`, { headers: { 'x-admin-key': token }, cache: 'no-store' }).then((r) => {
      if (r.status === 401) {
        localStorage.removeItem(TOKEN_KEY);
        setToken('');
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!open && !loginOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setLoginOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, loginOpen]);

  // 入口在页脚（不再悬浮在右下角）：页脚「管理」按钮触发此事件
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
      const r = await fetch(`${API}src/data/products.js?ref=${BRANCH}`, {
        headers: { 'x-admin-key': t },
        cache: 'no-store',
      });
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
      setAuthErr(err.message === 'TOKEN' ? '密码错误' : err.message);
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

  const list = useMemo(() => {
    const kw = q.trim().toLowerCase();
    const base = [...added, ...allProducts]
      .filter((p) => !removed.has(p.id))
      .filter((p) => cat === 'all' || p.cat === cat)
      .filter((p) => !kw || `${p.zh} ${p.en} ${p.model} ${p.id}`.toLowerCase().includes(kw));
    return base.slice(0, 120);
  }, [q, cat, removed, added]);

  const guard = async (fn) => {
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      if (err.message === 'KEY' || err.message === 'TOKEN') {
        localStorage.removeItem(TOKEN_KEY);
        setToken('');
        setLoginOpen(true);
        setAuthErr('登录已失效，请重新输入密码');
      } else {
        say('失败：' + err.message);
      }
    } finally {
      setBusy(false);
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

  const changeImage = (p, file) => {
    if (!file) return;
    guard(async () => {
      const blob = await toWebp(file);
      const newUrl = await saveImage(token, p, blob);
      setOverrides((o) => ({ ...o, [p.id]: { ...o[p.id], image: newUrl } }));
      say('主图已保存，约 1–2 分钟后上线');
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

  const submitNew = () => {
    if (!form.zh.trim() || !form.en.trim() || !form.model.trim()) {
      say('请填写中文名、英文名和型号');
      return;
    }
    const sz = checkSizes(form.sizeCols, form.sizeRows);
    if (!sz.ok) {
      say(sz.msg);
      return;
    }
    const price = normalizePrice(form.price, form.currency);
    guard(async () => {
      const res = await createProduct(token, {
        cat: form.cat,
        zh: form.zh.trim(),
        en: form.en.trim(),
        model: form.model.trim(),
        blob: form.blob,
        price: form.price,
        currency: form.currency,
        sizes: sz.sizes,
      });
      setAdded((a) => [{
        id: res.id,
        cat: form.cat,
        zh: form.zh.trim(),
        en: form.en.trim(),
        model: form.model.trim(),
        image: res.image,
        images: res.image ? [res.image] : [],
        price: price || undefined,
        specs: [],
        sizes: sz.sizes || undefined,
      }, ...a]);
      setForm(emptyForm);
      setAdding(false);
      say('已新增，约 1–2 分钟后上线');
    });
  };

  const commitPrice = (p, value, currency) => {
    const next = normalizePrice(value, currency) || '';
    const cur = p.price && p.price.amount ? p.price : null;
    const same = cur ? (String(cur.amount) === String(next) && cur.currency === currency) : next === '';
    if (same) return;
    guard(async () => {
      await savePrice(token, p, value, currency);
      setOverrides((o) => ({ ...o, [p.id]: { ...o[p.id], price: normalizePrice(value, currency) } }));
      say(next === '' ? '已清除单价，约 1–2 分钟后上线' : '单价已保存，约 1–2 分钟后上线');
    });
  };

  return (
    <div className="admin-dock">
      {loginOpen && (
        <div className="admin-mask" onClick={(e) => { if (e.target === e.currentTarget) setLoginOpen(false); }}>
          <div className="admin-login" role="dialog" aria-modal="true">
            <button className="admin-x" type="button" onClick={() => setLoginOpen(false)} aria-label="关闭">×</button>
            <h3>管理员登录</h3>
            <p className="admin-hint">输入管理密码后，可以修改产品型号与主图，也可以新增或删除产品。</p>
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
            <input
              className="admin-input"
              placeholder="搜索产品名 / 型号"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <select className="admin-input" value={cat} onChange={(e) => setCat(e.target.value)}>
              <option value="all">全部系列</option>
              {productCategories.map((c) => (
                <option key={c.id} value={c.id}>{pick(c, lang)}</option>
              ))}
            </select>
            <button className="admin-btn admin-btn-sm" type="button" onClick={() => setAdding((v) => !v)}>
              {adding ? '收起' : '＋ 新增产品'}
            </button>
          </div>

          {adding && (
            <div className="admin-new">
              <div className="admin-new-grid">
                <label>
                  <span>系列</span>
                  <select className="admin-input" value={form.cat} onChange={(e) => setForm({ ...form, cat: e.target.value })}>
                    {productCategories.map((c) => (
                      <option key={c.id} value={c.id}>{pick(c, lang)}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>型号</span>
                  <input className="admin-input" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} />
                </label>
                <label>
                  <span>中文名</span>
                  <input className="admin-input" value={form.zh} onChange={(e) => setForm({ ...form, zh: e.target.value })} />
                </label>
                <label>
                  <span>英文名</span>
                  <input className="admin-input" value={form.en} onChange={(e) => setForm({ ...form, en: e.target.value })} />
                </label>
              </div>
              <div className="admin-new-img">
                {form.preview ? <img src={form.preview} alt="" /> : <span>无图</span>}
                <button className="admin-btn admin-btn-sm" type="button" onClick={() => formFileRef.current?.click()}>选择主图</button>
                <input
                  ref={formFileRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const blob = await toWebp(file);
                    setForm((f) => ({ ...f, blob, preview: URL.createObjectURL(blob) }));
                    e.target.value = '';
                  }}
                />
              </div>

              <div className="admin-new-grid">
                <label>
                  <span>单价（可不填，填了会显示在报价单和产品页）</span>
                  <span className="admin-price-row">
                    <input className="admin-input" inputMode="decimal" placeholder="例如 120" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value.replace(/[^\d.]/g, '') })} />
                    <select className="admin-input" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                      {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </span>
                </label>
                <label>
                  <span>尺码表列名（逗号分隔，可留空用默认「规格」）</span>
                  <input className="admin-input" placeholder="规格，或 测量围度 (cm),货号" value={form.sizeCols} onChange={(e) => setForm({ ...form, sizeCols: e.target.value })} />
                </label>
              </div>
              <label className="admin-sizes">
                <span>尺码表（每行一条，列之间用 Tab 或逗号分隔；直接从 Excel 粘贴即可；留空 = 没有尺码）</span>
                <textarea
                  className="admin-input admin-sizes-area"
                  rows={4}
                  placeholder={'20-21 cm,USLSL20\n22-23 cm,USLSL22'}
                  value={form.sizeRows}
                  onChange={(e) => setForm({ ...form, sizeRows: e.target.value })}
                />
              </label>

              <button className="admin-btn" type="button" disabled={busy} onClick={submitNew}>保存并发布</button>
            </div>
          )}

          <div className="admin-list">
            {list.map((p) => {
              const ov = overrides[p.id] || {};
              const img = ov.image || p.image;
              const model = ov.model ?? p.model;
              const price = ov.price !== undefined ? ov.price : p.price;
              return (
                <div className="admin-item" key={p.id}>
                  <div className="admin-thumb">{img ? <img src={img} alt="" /> : <span>AOSUO</span>}</div>
                  <div className="admin-item-main">
                    <div className="admin-item-name">{p.zh}</div>
                    <div className="admin-item-sub">{pick(productCategories.find((c) => c.id === p.cat) || { zh: p.cat, en: p.cat }, lang)}</div>
                    <div className="admin-item-row">
                      <input
                        className="admin-input admin-model"
                        defaultValue={model}
                        key={`${p.id}-${model}`}
                        onBlur={(e) => commitModel({ ...p, model }, e.target.value)}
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
                          onChange={(e) => {
                            const amount = price && price.amount ? String(price.amount) : '';
                            commitPrice(p, amount, e.target.value);
                          }}
                        >
                          {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </span>
                      <button className="admin-btn admin-btn-sm" type="button" onClick={() => { fileRef.current.dataset.pid = p.id; fileRef.current.click(); }}>换图</button>
                      <button className="admin-btn admin-btn-sm admin-danger" type="button" onClick={() => del({ ...p, model })}>删除</button>
                    </div>
                  </div>
                </div>
              );
            })}
            {!list.length && <p className="admin-empty">没有匹配的产品</p>}
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              const pid = e.target.dataset.pid;
              e.target.value = '';
              if (!file || !pid) return;
              const p = list.find((x) => x.id === pid);
              if (p) changeImage({ ...p, model: (overrides[p.id]?.model ?? p.model) }, file);
            }}
          />
        </aside>
      )}

      {toast && <div className="admin-toast">{toast}</div>}
    </div>
  );
}
