/* ============================================================
   管理后台：仓库读写（经同域 Worker 代理，GitHub 令牌只存在服务端）
   - contents 接口：读取文件、单文件提交（行内改型号 / 改价 / 删除）
   - Git Data 接口：多张图片 + 数据文件合成「一次提交」（编辑弹窗 / 新增产品）
   纯 JS，无 React 依赖，便于单独测试。
   ============================================================ */

export const REPO = 'EdwardSeptember/aosuo-site';
export const BRANCH = 'main';
export const DATA_FILES = [
  'src/data/products.js',
  'src/data/knees.js',
  'src/data/hips.js',
  'src/data/orthotics.js',
  'src/data/liner.js',
];
// 每个分类写到哪个数据文件（新增产品用）
export const CAT_FILE = {
  'knee-joints': 'src/data/knees.js',
  'hip-joints': 'src/data/hips.js',
  orthotics: 'src/data/orthotics.js',
  liner: 'src/data/liner.js',
};
export const fileOfCat = (cat) => CAT_FILE[cat] || 'src/data/products.js';
export const IMG_DIR = '/assets/images/catalog';

/* ---------- 文本编解码 ---------- */
export const enc = (str) => {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  const CH = 0x8000;
  for (let i = 0; i < bytes.length; i += CH) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
  return btoa(bin);
};
export const dec = (b64) => {
  const bin = atob((b64 || '').replace(/\n/g, ''));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
};
export const blobToB64 = async (blob) => {
  const buf = new Uint8Array(await blob.arrayBuffer());
  let bin = '';
  const CH = 0x8000;
  for (let i = 0; i < buf.length; i += CH) bin += String.fromCharCode.apply(null, buf.subarray(i, i + CH));
  return btoa(bin);
};

/* ---------- 接口 ---------- */
export const REPO_API = `/api/gh/repos/${REPO}/`;
export const API = `${REPO_API}contents/`;

export async function ghApi(key, sub, init = {}) {
  const res = await fetch(`${REPO_API}${sub}`, {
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
      const j = await res.json();
      msg = j.error || j.message || '';
    } catch (e) {
      msg = '';
    }
    const err = new Error(msg || `请求失败（${res.status}）`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

export const gh = (key, path, init) => ghApi(key, `contents/${path}`, init);

export async function getFile(token, path, ref = BRANCH) {
  const j = await gh(token, `${path}?ref=${encodeURIComponent(ref)}`);
  if (!j) return null;
  return { sha: j.sha, text: dec(j.content) };
}

export async function putFile(token, path, contentB64, message, sha) {
  const body = { message, content: contentB64, branch: BRANCH };
  if (sha) body.sha = sha;
  return gh(token, path, { method: 'PUT', body: JSON.stringify(body) });
}

/* ---------- 产品块定位 ---------- */
export function locate(text, id) {
  const i = text.indexOf(`id: "${id}"`);
  if (i < 0) return null;
  // 数据文件是 CRLF 换行，两种都要认
  const s = Math.max(text.lastIndexOf('\n  {\r\n', i), text.lastIndexOf('\n  {\n', i));
  const e = text.indexOf('\n  },', i);
  if (s < 0 || e < 0) return null;
  return { start: s + 1, end: e + 5 }; // "  }," 结束
}

// 先查分类对应的文件，找不到再逐个查
export async function findFileOf(token, id, cat, ref = BRANCH) {
  const order = cat ? [fileOfCat(cat), ...DATA_FILES.filter((f) => f !== fileOfCat(cat))] : DATA_FILES;
  for (const file of order) {
    const f = await getFile(token, file, ref);
    if (f && locate(f.text, id)) return { file, ...f };
  }
  return null;
}

export async function saveModel(token, product, newModel) {
  const hit = await findFileOf(token, product.id, product.cat);
  if (!hit) throw new Error('没找到这款产品的数据');
  const { text, start, end } = { ...hit, ...locate(hit.text, product.id) };
  let block = text.slice(start, end);
  const old = product.model || '';
  block = block.replace(/model: "(?:[^"\\]|\\.)*"/, `model: ${JSON.stringify(newModel)}`);
  if (old) block = block.split(`"${old}"]`).join(`"${newModel}"]`);
  const next = text.slice(0, start) + block + text.slice(end);
  await putFile(token, hit.file, enc(next), `管理后台：修改型号 ${product.id}（${old} → ${newModel}）`, hit.sha);
}

/* ---------- 整块读写产品 ---------- */
export const FIELD_ORDER = ['id', 'cat', 'zh', 'en', 'model', 'price', 'image', 'images', 'specs', 'sizes', 'desc', 'detail'];

export function parseBlock(blockText) {
  const src = String(blockText).trim().replace(/,$/, '');
  try {
    // eslint-disable-next-line no-new-func
    return new Function(`return (${src});`)();
  } catch (err) {
    return null;
  }
}

// 详情块：只保留合法字段，去掉空块；两种语言都空时返回 undefined
const BLOCK_TYPES = ['heading', 'text', 'image'];
export function cleanBlocks(list) {
  return (Array.isArray(list) ? list : [])
    .filter((b) => b && BLOCK_TYPES.includes(b.type))
    .map((b) => {
      if (b.type === 'image') {
        const src = String(b.src || '').trim();
        if (!src) return null;
        const cap = String(b.caption || '').trim();
        return cap ? { type: 'image', src, caption: cap } : { type: 'image', src };
      }
      const text = String(b.text || '').trim();
      return text ? { type: b.type, text } : null;
    })
    .filter(Boolean);
}
export function cleanDetail(detail) {
  if (!detail) return undefined;
  const zh = cleanBlocks(detail.zh);
  const en = cleanBlocks(detail.en);
  if (!zh.length && !en.length) return undefined;
  return { zh, en };
}

// 与数据文件现有风格一致的 JSON：{"a": 1, "b": [1, 2]}（冒号、逗号后带空格）
export function fmt(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(fmt).join(', ')}]`;
  return `{${Object.keys(v).filter((k) => v[k] !== undefined).map((k) => `${JSON.stringify(k)}: ${fmt(v[k])}`).join(', ')}}`;
}

// order：原块里的字段顺序（保持不变），新字段按 FIELD_ORDER 追加
export function serializeBlock(obj, order) {
  const present = (k) => obj[k] !== undefined && obj[k] !== null;
  const base = (order && order.length ? order : FIELD_ORDER).filter(present);
  const rest = [
    ...FIELD_ORDER.filter((k) => present(k) && !base.includes(k)),
    ...Object.keys(obj).filter((k) => present(k) && !base.includes(k) && !FIELD_ORDER.includes(k)),
  ];
  const lines = ['  {'];
  for (const k of [...base, ...rest]) {
    const v = obj[k];
    if (k === 'desc') {
      if (!v || (!v.zh && !v.en)) continue;
      lines.push(`    desc: ${fmt({ zh: v.zh || '', en: v.en || '' })},`);
    } else if (k === 'price') {
      if (!v || !(Number(v.amount) > 0)) continue;
      lines.push(`    price: ${fmt(v)},`);
    } else if (k === 'sizes') {
      if (!v || !(v.rows || []).length) continue;
      lines.push(`    sizes: ${fmt(v)},`);
    } else if (k === 'detail') {
      const d = cleanDetail(v);
      if (!d) continue;
      lines.push(`    detail: ${fmt(d)},`);
    } else {
      lines.push(`    ${k}: ${fmt(v)},`);
    }
  }
  lines.push('  },');
  return lines.join('\n');
}

// 合并修改：型号改了要同步参数表里的旧型号；空字段删除
export function applyPatch(obj, patch) {
  const next = { ...obj, ...patch };
  for (const k of Object.keys(patch)) if (patch[k] === undefined) delete next[k];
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
  if (next.detail !== undefined) {
    const d = cleanDetail(next.detail);
    if (d) next.detail = d;
    else delete next.detail;
  }
  return next;
}

// 把一个产品块写回文本（保持原文件换行风格）
export function replaceBlock(text, id, patch) {
  const loc = locate(text, id);
  if (!loc) throw new Error('没找到这款产品的数据');
  const orig = text.slice(loc.start, loc.end);
  const obj = parseBlock(orig);
  if (!obj || obj.id !== id) throw new Error('产品数据解析失败，未写入');
  const next = applyPatch(obj, patch);
  let out = serializeBlock(next, Object.keys(obj));
  if (orig.includes('\r\n')) out = out.replace(/\r?\n/g, '\r\n');
  const result = text.slice(0, loc.start) + out + text.slice(loc.end);
  // 自检：写回后这一块必须还能解析，并且整个文件里这款产品只出现一次
  const back = locate(result, id);
  if (!back || !parseBlock(result.slice(back.start, back.end))) throw new Error('写回后自检失败，未写入');
  return { text: result, product: next };
}

// 在数组末尾 "];" 前插入新产品块
export function appendBlock(text, obj) {
  const nl = text.includes('\r\n') ? '\r\n' : '\n';
  const idx = text.lastIndexOf(`${nl}];`);
  if (idx < 0) throw new Error('数据文件结构异常（找不到数组结尾），未写入');
  const block = serializeBlock(obj).replace(/\r?\n/g, nl);
  return text.slice(0, idx + nl.length) + block + nl + text.slice(idx + nl.length);
}

export async function removeProduct(token, product) {
  const hit = await findFileOf(token, product.id, product.cat);
  if (!hit) throw new Error('没找到这款产品的数据');
  const loc = locate(hit.text, product.id);
  let end = loc.end;
  if (hit.text[end] === '\r') end += 1;
  if (hit.text[end] === '\n') end += 1;
  const next = hit.text.slice(0, loc.start) + hit.text.slice(end);
  await putFile(token, hit.file, enc(next), `管理后台：删除产品 ${product.id}（${product.zh}）`, hit.sha);
}

/* ---------- 一次提交：图片 + 数据文件 ---------- */

export const safeName = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60) || 'item';

async function getHead(token) {
  const ref = await ghApi(token, `git/ref/heads/${BRANCH}`);
  if (!ref || !ref.object) throw new Error('读取仓库分支失败');
  const commit = await ghApi(token, `git/commits/${ref.object.sha}`);
  if (!commit || !commit.tree) throw new Error('读取最新提交失败');
  return { commit: ref.object.sha, tree: commit.tree.sha };
}

async function createBlob(token, content, encoding) {
  const j = await ghApi(token, 'git/blobs', { method: 'POST', body: JSON.stringify({ content, encoding }) });
  if (!j || !j.sha) throw new Error('上传文件失败');
  return j.sha;
}

/*
  uploads: [{ key, blob, name? }]  —— 要上传的新图片（已压缩为 webp）
  build(ctx): 根据 ctx.pathOf(key) 拿到图片最终路径，返回 { file, text, message } 数据文件改动
             ctx.read(file) 读取「本次提交基准」上的文件文本
  onProgress(text): 进度文案
  发生并发冲突（分支已被别处更新）时自动重来一次；图片 blob 只上传一次。
*/
export async function commitAtomic(token, { idBase, uploads = [], build, onProgress = () => {} }) {
  const stamp = Date.now().toString(36);
  const base = safeName(idBase);
  const paths = {};
  uploads.forEach((u, i) => {
    paths[u.key] = `${IMG_DIR}/${base}-${stamp}-${i + 1}.webp`;
  });
  const pathOf = (key) => paths[key];

  // 1) 先上传图片 blob（与基准提交无关，重试时复用）
  const imageEntries = [];
  for (let i = 0; i < uploads.length; i += 1) {
    onProgress(`上传图片 ${i + 1} / ${uploads.length}…`);
    const sha = await createBlob(token, await blobToB64(uploads[i].blob), 'base64');
    imageEntries.push({ path: `public${paths[uploads[i].key]}`, mode: '100644', type: 'blob', sha });
  }

  let lastErr = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      onProgress(attempt ? '检测到别处有新提交，重新合并…' : '写入产品数据…');
      const head = await getHead(token);
      const cache = {};
      const read = async (file) => {
        if (!(file in cache)) {
          const f = await getFile(token, file, head.commit);
          if (!f) throw new Error(`读取 ${file} 失败`);
          cache[file] = f.text;
        }
        return cache[file];
      };
      const change = await build({ pathOf, read });
      const dataSha = await createBlob(token, change.text, 'utf-8');
      const tree = await ghApi(token, 'git/trees', {
        method: 'POST',
        body: JSON.stringify({
          base_tree: head.tree,
          tree: [...imageEntries, { path: change.file, mode: '100644', type: 'blob', sha: dataSha }],
        }),
      });
      if (!tree || !tree.sha) throw new Error('生成文件树失败');
      onProgress('提交到 GitHub…');
      const commit = await ghApi(token, 'git/commits', {
        method: 'POST',
        body: JSON.stringify({ message: change.message, tree: tree.sha, parents: [head.commit] }),
      });
      if (!commit || !commit.sha) throw new Error('生成提交失败');
      // 非强制更新：分支在这期间被别处改过会返回 422，下一轮基于最新版本重来
      await ghApi(token, `git/refs/heads/${BRANCH}`, {
        method: 'PATCH',
        body: JSON.stringify({ sha: commit.sha, force: false }),
      });
      return { commit: commit.sha, paths, product: change.product };
    } catch (err) {
      lastErr = err;
      const conflict = err && (err.status === 409 || err.status === 422);
      if (!conflict) throw err;
    }
  }
  const e = new Error('仓库刚被别处修改过，自动重试也没成功，请刷新页面后重新保存');
  e.cause = lastErr;
  throw e;
}

// 编辑已有产品：buildPatch(pathOf) 返回要写入的字段
export function saveProductAtomic(token, product, buildPatch, uploads, onProgress) {
  return commitAtomic(token, {
    idBase: product.id,
    uploads,
    onProgress,
    build: async ({ pathOf, read }) => {
      let file = fileOfCat(product.cat);
      let text = await read(file);
      if (!locate(text, product.id)) {
        file = null;
        for (const f of DATA_FILES) {
          const t = await read(f);
          if (locate(t, product.id)) { file = f; text = t; break; }
        }
        if (!file) throw new Error('没找到这款产品的数据');
      }
      const patch = buildPatch(pathOf);
      const res = replaceBlock(text, product.id, patch);
      return { file, text: res.text, product: res.product, message: `管理后台：编辑产品 ${product.id}（${res.product.zh}）` };
    },
  });
}

// 新增产品：写入分类对应的数据文件
export function createProductAtomic(token, cat, buildObj, uploads, onProgress) {
  const id = `${safeName(cat)}-${Date.now().toString(36)}`;
  return commitAtomic(token, {
    idBase: id,
    uploads,
    onProgress,
    build: async ({ pathOf, read }) => {
      const file = fileOfCat(cat);
      const text = await read(file);
      if (text.includes(`id: "${id}"`)) throw new Error('产品 id 冲突，请重试');
      const obj = applyPatch({ id, cat }, buildObj(pathOf));
      const next = appendBlock(text, { id, cat, ...obj });
      if (!locate(next, id)) throw new Error('写入后自检失败，未写入');
      return { file, text: next, product: { id, cat, ...obj }, message: `管理后台：新增产品 ${obj.zh || ''} ${obj.model || ''}`.trim() };
    },
  });
}

/* ---------- 价格 ---------- */
export const CURRENCIES = ['USD', 'CNY', 'EUR', 'GBP', 'AUD', 'CAD'];

// 统一成 { amount, currency }；amount 为空/0/非数字时返回 null（表示不展示单价）
export function normalizePrice(amount, currency) {
  const n = Number(String(amount ?? '').trim());
  if (!Number.isFinite(n) || n <= 0) return null;
  return { amount: Math.round(n * 100) / 100, currency: CURRENCIES.includes(currency) ? currency : 'USD' };
}

// 行内改单价：有 price 行就替换，没有就插在 model 行后面
export async function savePrice(token, product, amount, currency) {
  const hit = await findFileOf(token, product.id, product.cat);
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

/* ---------- 尺码 / 规格表 ---------- */
export function parseSizeTable(colsText, rowsText) {
  const cols = String(colsText || '').split(/[,，\t]/).map((s) => s.trim()).filter(Boolean);
  const rows = String(rowsText || '')
    .split(/\r?\n/)
    .map((l) => l.split(/\t|,|，/).map((c) => c.trim()))
    .filter((r) => r.some((c) => c !== ''));
  return { cols, rows };
}

export function checkSizes(colsText, rowsText) {
  const { cols, rows } = parseSizeTable(colsText, rowsText);
  if (!rows.length) return { ok: true, sizes: null };
  if (!cols.length) return { ok: false, msg: '请填写尺码表列名' };
  for (let i = 0; i < rows.length; i += 1) {
    if (rows[i].length !== cols.length) {
      return { ok: false, msg: `尺码表第 ${i + 1} 行有 ${rows[i].length} 列，应与列名数量 ${cols.length} 一致` };
    }
    if (rows[i].some((c) => c === '')) return { ok: false, msg: `尺码表第 ${i + 1} 行有空格子` };
  }
  return { ok: true, sizes: { cols, rows } };
}

/* ---------- 图片压缩 ---------- */
export const MAX_UPLOAD_MB = 15;
export const IMG_MAX_EDGE = 1600;
export const IMG_QUALITY = 0.85;

export async function toWebp(file, max = IMG_MAX_EDGE, q = IMG_QUALITY) {
  const r = await toWebpInfo(file, max, q);
  return r.blob;
}

// 压缩为 webp，返回 { blob, w, h }（w/h 为压缩后尺寸）
export async function toWebpInfo(file, max = IMG_MAX_EDGE, q = IMG_QUALITY) {
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
    throw new Error(`「${file.name}」超过 ${MAX_UPLOAD_MB}MB，请先缩小再上传`);
  }
  let bmp;
  try {
    bmp = await createImageBitmap(file);
  } catch (e) {
    throw new Error(`「${file.name}」不是可识别的图片`);
  }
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
  const blob = await new Promise((res) => c.toBlob(res, 'image/webp', q));
  if (!blob) throw new Error('图片压缩失败');
  return { blob, w, h };
}

// 图片质量提示：长边 < 500px 或宽高比 > 2.5:1
export function imageWarning(w, h) {
  if (!w || !h) return '';
  const long = Math.max(w, h);
  const ratio = long / Math.min(w, h);
  if (long < 500 && ratio > 2.5) return '图片太小又太扁，前台显示效果差';
  if (long < 500) return '图片太小，前台显示效果差';
  if (ratio > 2.5) return '图片太扁，前台显示效果差';
  return '';
}
