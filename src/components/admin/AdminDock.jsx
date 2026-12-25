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
  // 数据文件是 CRLF 换行，两种都要认
  const s = Math.max(text.lastIndexOf('\n  {\r\n', i), text.lastIndexOf('\n  {\n', i));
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

/* ---------- 整块读写产品（编辑弹窗用） ---------- */
const FIELD_ORDER = ['id', 'cat', 'zh', 'en', 'model', 'price', 'image', 'images', 'specs', 'sizes', 'desc'];

function parseBlock(blockText) {
  const src = String(blockText).trim().replace(/,$/, '');
  try {
    // eslint-disable-next-line no-new-func
    return new Function(`return (${src});`)();
  } catch (err) {
    return null;
  }
}

function serializeBlock(obj) {
  const keys = FIELD_ORDER.filter((k) => obj[k] !== undefined && obj[k] !== null);
  const extra = Object.keys(obj).filter((k) => !FIELD_ORDER.includes(k));
  const lines = ['  {'];
  for (const k of [...keys, ...extra]) {
    const v = obj[k];
    if (k === 'desc') {
      if (!v || (!v.zh && !v.en)) continue;
      lines.push(`    desc: ${JSON.stringify({ zh: v.zh || '', en: v.en || '' })},`);
    } else if (k === 'price') {
      if (!v || !(Number(v.amount) > 0)) continue;
      lines.push(`    price: ${JSON.stringify(v)},`);
    } else if (k === 'sizes') {
      if (!v || !(v.rows || []).length) continue;
      lines.push(`    sizes: ${JSON.stringify(v)},`);
    } else {
      lines.push(`    ${k}: ${JSON.stringify(v)},`);
    }
  }
  lines.push('  },');
  return lines.join('\n');
}

async function saveProduct(token, product, patch) {
  const hit = await findFileOf(token, product.id);
  if (!hit) throw new Error('没找到这款产品的数据');
  const loc = locate(hit.text, product.id);
  const orig = hit.text.slice(loc.start, loc.end);
  const obj = parseBlock(orig);
  if (!obj) throw new Error('产品数据解析失败，未写入');
  const next = { ...obj, ...patch };
  // 型号改了：参数表里引用旧型号的值一起改
  if (patch.model && obj.model && patch.model !== obj.model) {
    const oldM = obj.model;
    next.specs = (next.specs || []).map((s) => ({
      ...s,
      zh: (s.zh || []).map((v) => (v === oldM ? patch.model : v)),
      en: (s.en || []).map((v) => (v === oldM ? patch.model : v)),
    }));
  }
  if (next.price && !(Number(next.price.amount) > 0)) delete next.price;
  if (next.sizes && !(next.sizes.rows || []).length) delete next.sizes;
  if (next.desc && !next.desc.zh && !next.desc.en) delete next.desc;
  let out = serializeBlock(next);
  if (orig.includes('\r\n')) out = out.replace(/\n/g, '\r\n'); // 跟原文件保持同一种换行
  const text = hit.text.slice(0, loc.start) + out + hit.text.slice(loc.end);
  await putFile(token, hit.file, enc(text), `管理后台：编辑产品 ${product.id}（${next.zh}）`, hit.sha);
  return next;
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
  const f = await getFile(token, 'src/data/products.js');
  const nl = f.text.includes('\r\n') ? '\r\n' : '\n';
  const block = lines.join(nl);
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
  const nl = block.includes('\r\n') ? '\r\n' : '\n';
  const existing = block.match(/^([ \t]*)price:[^\r\n]*/m);
  if (!price) {
    if (!existing) return;
    block = block.replace(/\r?\n[ \t]*price:[^\r\n]*/, '');
  } else {
    const line = `price: ${JSON.stringify(price)},`;
    if (existing) {
      block = block.replace(/^([ \t]*)price:[^\r\n]*/m, `$1${line}`);
    } else {
      const m = block.match(/^([ \t]*)model:[^\r\n]*/m);
      if (!m) throw new Error('产品数据里没有 model 字段，无法写入价格');
      block = block.replace(m[0], `${m[0]}${nl}${m[1]}${line}`);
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
  const [editing, setEditing] = useState(null);
  const editFileRef = useRef(null);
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

  /* ---------- 编辑弹窗 ---------- */
  const openEdit = (p) => {
    const ov = overrides[p.id] || {};
    const cur = { ...p, ...ov };
    const specs = cur.specs || [];
    setEditing({
      id: p.id,
      cat: p.cat,
      zh: cur.zh || '',
      en: cur.en || '',
      model: cur.model || '',
      price: cur.price && cur.price.amount ? String(cur.price.amount) : '',
      currency: (cur.price && cur.price.currency) || 'USD',
      specRows: specs.map((s) => ({
        zk: (s.zh && s.zh[0]) || '',
        zv: (s.zh && s.zh[1]) || '',
        ek: (s.en && s.en[0]) || '',
        ev: (s.en && s.en[1]) || '',
      })),
      sizeCols: cur.sizes && cur.sizes.cols ? cur.sizes.cols.join(', ') : '',
      sizeRows: cur.sizes && cur.sizes.rows ? cur.sizes.rows.map((r) => r.join(', ')).join('\n') : '',
      sizeNote: (cur.sizes && cur.sizes.note) || '',
      descZh: (cur.desc && cur.desc.zh) || '',
      descEn: (cur.desc && cur.desc.en) || '',
      images: cur.images && cur.images.length ? [...cur.images] : (cur.image ? [cur.image] : []),
      newImages: [],
    });
  };

  const patchEdit = (patch) => setEditing((e) => (e ? { ...e, ...patch } : e));

  const saveEdit = () => {
    const e = editing;
    if (!e) return;
    if (!e.zh.trim() || !e.en.trim()) { say('请填写中文名和英文名'); return; }
    const sz = checkSizes(e.sizeCols, e.sizeRows);
    if (!sz.ok) { say(sz.msg); return; }
    guard(async () => {
      const urls = [...e.images];
      for (let i = 0; i < e.newImages.length; i += 1) {
        const path = `/assets/images/catalog/${e.id}-${Date.now().toString(36)}-${i}.webp`;
        await putFile(token, 'public' + path, await blobToB64(e.newImages[i].blob), `管理后台：新增产品图 ${e.id}`);
        urls.push(path);
      }
      const specs = e.specRows
        .filter((r) => r.zk.trim() || r.zv.trim() || r.ek.trim() || r.ev.trim())
        .map((r) => ({
          en: [r.ek.trim() || r.zk.trim(), r.ev.trim() || r.zv.trim()],
          zh: [r.zk.trim() || r.ek.trim(), r.zv.trim() || r.ev.trim()],
        }));
      const sizes = sz.sizes ? { ...sz.sizes, ...(e.sizeNote.trim() ? { note: e.sizeNote.trim() } : {}) } : undefined;
      const price = normalizePrice(e.price, e.currency) || undefined;
      const desc = { zh: e.descZh.trim(), en: e.descEn.trim() };
      const patch = {
        zh: e.zh.trim(),
        en: e.en.trim(),
        model: e.model.trim(),
        price,
        specs,
        sizes,
        desc: desc.zh || desc.en ? desc : undefined,
        images: urls,
        image: urls[0] || '',
      };
      await saveProduct(token, { id: e.id }, patch);
      setOverrides((o) => ({
        ...o,
        [e.id]: {
          ...o[e.id],
          zh: patch.zh,
          en: patch.en,
          model: patch.model,
          price: price || null,
          images: urls,
          image: urls[0] || '',
          specs,
          sizes: sizes || null,
          desc: patch.desc || null,
        },
      }));
      setEditing(null);
      say('已保存，约 1–2 分钟后上线');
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
                    <div className="admin-item-name">{ov.zh || p.zh}</div>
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
                      <button className="admin-btn admin-btn-sm" type="button" onClick={() => openEdit({ ...p, model, zh: ov.zh || p.zh, en: ov.en || p.en })}>编辑</button>
                      <button className="admin-btn admin-btn-sm admin-danger" type="button" onClick={() => del({ ...p, model })}>删除</button>
                    </div>
                  </div>
                </div>
              );
            })}
            {!list.length && <p className="admin-empty">没有匹配的产品</p>}
          </div>
        </aside>
      )}

      {editing && (
        <div className="admin-edit-mask" onClick={(ev) => { if (ev.target === ev.currentTarget) setEditing(null); }}>
          <div className="admin-edit" role="dialog" aria-modal="true" aria-label="编辑产品">
            <div className="admin-edit-head">
              <div>
                <strong>编辑产品</strong>
                <span>{editing.id} · {pick(productCategories.find((c) => c.id === editing.cat) || { zh: editing.cat, en: editing.cat }, lang)}</span>
              </div>
              <button type="button" className="admin-x" onClick={() => setEditing(null)} aria-label="关闭">×</button>
            </div>

            <div className="admin-edit-body">
              <div className="admin-new-grid">
                <label>
                  <span>中文名</span>
                  <input className="admin-input" value={editing.zh} onChange={(e) => patchEdit({ zh: e.target.value })} />
                </label>
                <label>
                  <span>英文名</span>
                  <input className="admin-input" value={editing.en} onChange={(e) => patchEdit({ en: e.target.value })} />
                </label>
                <label>
                  <span>型号</span>
                  <input className="admin-input" value={editing.model} onChange={(e) => patchEdit({ model: e.target.value })} />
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

              <h4 className="admin-edit-h">图片（第一张是主图，详情页按顺序展示）</h4>
              <div className="admin-gallery">
                {editing.images.map((u, i) => (
                  <div className={`admin-gimg${i === 0 ? ' main' : ''}`} key={u}>
                    <img src={u} alt="" />
                    {i === 0 ? (
                      <em>主图</em>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          const arr = [...editing.images];
                          const [x] = arr.splice(i, 1);
                          arr.unshift(x);
                          patchEdit({ images: arr });
                        }}
                      >
                        设为主图
                      </button>
                    )}
                    <button type="button" className="admin-gdel" onClick={() => patchEdit({ images: editing.images.filter((_, k) => k !== i) })}>删除</button>
                  </div>
                ))}
                {editing.newImages.map((n, i) => (
                  <div className="admin-gimg new" key={n.preview}>
                    <img src={n.preview} alt="" />
                    <button type="button" className="admin-gdel" onClick={() => patchEdit({ newImages: editing.newImages.filter((_, k) => k !== i) })}>删除</button>
                  </div>
                ))}
                <button type="button" className="admin-gadd" onClick={() => editFileRef.current?.click()}>＋ 添加图片</button>
              </div>
              <input
                ref={editFileRef}
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={async (ev) => {
                  const files = [...(ev.target.files || [])];
                  ev.target.value = '';
                  if (!files.length) return;
                  const items = [];
                  for (const f of files) {
                    const blob = await toWebp(f);
                    items.push({ blob, preview: URL.createObjectURL(blob) });
                  }
                  setEditing((cur) => (cur ? { ...cur, newImages: [...cur.newImages, ...items] } : cur));
                }}
              />

              <h4 className="admin-edit-h">参数表（详情页展示）</h4>
              <div className="admin-specs">
                {editing.specRows.map((r, i) => (
                  <div className="admin-spec-row" key={i}>
                    <input className="admin-input" placeholder="中文参数名" value={r.zk} onChange={(e) => patchEdit({ specRows: editing.specRows.map((x, k) => (k === i ? { ...x, zk: e.target.value } : x)) })} />
                    <input className="admin-input" placeholder="中文值" value={r.zv} onChange={(e) => patchEdit({ specRows: editing.specRows.map((x, k) => (k === i ? { ...x, zv: e.target.value } : x)) })} />
                    <input className="admin-input" placeholder="English name" value={r.ek} onChange={(e) => patchEdit({ specRows: editing.specRows.map((x, k) => (k === i ? { ...x, ek: e.target.value } : x)) })} />
                    <input className="admin-input" placeholder="English value" value={r.ev} onChange={(e) => patchEdit({ specRows: editing.specRows.map((x, k) => (k === i ? { ...x, ev: e.target.value } : x)) })} />
                    <button type="button" className="admin-gdel" onClick={() => patchEdit({ specRows: editing.specRows.filter((_, k) => k !== i) })}>×</button>
                  </div>
                ))}
                <button type="button" className="admin-btn admin-btn-sm" onClick={() => patchEdit({ specRows: [...editing.specRows, { zk: '', zv: '', ek: '', ev: '' }] })}>＋ 添加一行参数</button>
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

              <h4 className="admin-edit-h">详情文案（可选，显示在详情页「产品说明」）</h4>
              <label className="admin-sizes">
                <span>中文</span>
                <textarea className="admin-input admin-desc" rows={3} value={editing.descZh} onChange={(e) => patchEdit({ descZh: e.target.value })} />
              </label>
              <label className="admin-sizes">
                <span>English</span>
                <textarea className="admin-input admin-desc" rows={3} value={editing.descEn} onChange={(e) => patchEdit({ descEn: e.target.value })} />
              </label>
            </div>

            <div className="admin-edit-foot">
              <span className="admin-edit-tip">保存会以一次提交写回 GitHub，约 1–2 分钟上线</span>
              <button type="button" className="admin-btn" disabled={busy} onClick={saveEdit}>{busy ? '保存中…' : '保存'}</button>
              <button type="button" className="admin-btn admin-btn-ghost" onClick={() => setEditing(null)}>取消</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="admin-toast">{toast}</div>}
    </div>
  );
}
