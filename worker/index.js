// Cloudflare Worker：静态资源 + /api/admin 代理
// 页面本身由 ./dist 静态资源提供；仅 /api/* 会先经过这里。
// 管理员密码与 GitHub 写入令牌都放在 Cloudflare 的机密变量里（ADMIN_PASSWORD / GITHUB_TOKEN），
// 不落仓库、不进前端包；代码里不保留任何明文或默认密码。

const OWNER = 'EdwardSeptember';
const REPO = 'aosuo-site';

// 先各自做 SHA-256 再逐字节比较，避免按字符比较泄露长度/前缀信息
async function safeEqual(a, b) {
  const enc = new TextEncoder();
  const [da, db] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a)),
    crypto.subtle.digest('SHA-256', enc.encode(b)),
  ]);
  const ua = new Uint8Array(da);
  const ub = new Uint8Array(db);
  let diff = 0;
  for (let i = 0; i < ua.length; i += 1) diff |= ua[i] ^ ub[i];
  return diff === 0;
}

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

/* ============================================================
   B2B 询价单（Quote Cart）提交接口
   POST /api/quote  —— 公开接口（不需要管理员密码），收到询价单后发邮件给销售邮箱
   需要的机密：
     RESEND_API_KEY   发信服务 Key（resend.com）
     QUOTE_TO_EMAIL   收件邮箱（默认 edward@aosuo-prosthetic.com）
     QUOTE_FROM_EMAIL 发件人（需与 Resend 已验证的域名一致，默认 "AOSUO Website <onboarding@resend.dev>"）
   没有配 RESEND_API_KEY 时返回 503 { code: "MAIL_NOT_CONFIGURED" }，前端会退回用邮件客户端发送。
   ============================================================ */

const DEFAULT_TO = 'edward@aosuo-prosthetic.com';
const MAX_ITEMS = 60;
const MAX_QTY = 99999;

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

async function handleQuote(request, env) {
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'access-control-allow-origin': '*',
        'access-control-allow-methods': 'POST, OPTIONS',
        'access-control-allow-headers': 'content-type',
      },
    });
  }
  if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);

  let body;
  try {
    body = await request.json();
  } catch (e) {
    return json({ error: '请求格式不正确' }, 400);
  }
  if (!body || typeof body !== 'object') return json({ error: '请求格式不正确' }, 400);

  const company = str(body.company, 160);
  const contact = str(body.contact, 120);
  const email = str(body.email, 160);
  const country = str(body.country, 80);
  const notes = str(body.notes, 2000);
  const trade = str(body.trade, 40);
  const volume = str(body.volume, 120);
  const oem = str(body.oem, 120);
  const no = str(body.no, 40) || `AOSUO-Q-${Date.now().toString(36).toUpperCase()}`;
  const date = str(body.date, 20) || new Date().toISOString().slice(0, 10);
  const lang = body.lang === 'en' ? 'en' : 'zh';

  if (!company || !contact || !email) return json({ error: '请填写公司名称、联系人和邮箱' }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: '邮箱格式不正确' }, 400);

  const rawItems = Array.isArray(body.items) ? body.items.slice(0, MAX_ITEMS) : [];
  const items = rawItems
    .map((it) => {
      if (!it || typeof it !== 'object') return null;
      const qty = Math.floor(Number(it.qty));
      const name = str(it.zh || it.en || it.id, 200);
      if (!name) return null;
      const pr = Number(it.price);
      return {
        idx: Number(it.idx) || 0,
        zh: str(it.zh, 200),
        en: str(it.en, 200),
        model: str(it.model, 80),
        spec: str(it.spec, 120),
        qty: Number.isFinite(qty) && qty > 0 ? Math.min(qty, MAX_QTY) : 1,
        price: Number.isFinite(pr) && pr > 0 ? Math.round(pr * 100) / 100 : null,
      };
    })
    .filter(Boolean);

  if (!items.length) return json({ error: '询价单是空的' }, 400);

  if (!env.RESEND_API_KEY) {
    return json({ error: '邮件服务尚未配置（RESEND_API_KEY）', code: 'MAIL_NOT_CONFIGURED' }, 503);
  }

  const L = lang === 'en'
    ? { no: 'Quote No.', date: 'Date', company: 'Company', contact: 'Contact', email: 'Email', country: 'Country', notes: 'Notes',
        trade: 'Incoterms', volume: 'Estimated volume', oem: 'OEM / packing', receipt: 'Quote request received',
        receiptSub: 'We will reply with the official quotation within one to two working days.',
        cols: ['#', 'Product', 'Model', 'Spec', 'Qty', 'Unit Price', 'Subtotal'], tbd: 'TBD', tbdLong: 'TBD / 待核价',
        totalQty: 'Total qty', total: 'Total', title: 'New quote request', sub: 'Submitted from the AOSUO website' }
    : { no: '报价编号', date: '日期', company: '公司', contact: '联系人', email: '邮箱', country: '国家/地区', notes: '备注',
        trade: '贸易条款', volume: '预计采购量', oem: 'OEM / 包装', receipt: '已收到你的询价单',
        receiptSub: '我们会在 1–2 个工作日内回复正式报价。',
        cols: ['#', '产品', '型号', '规格', '数量', '单价', '小计'], tbd: '待核价', tbdLong: '待核价 / TBD',
        totalQty: '合计数量', total: '总价', title: '新的询价单', sub: '来自 AOSUO 官网询价单模块' };

  const totalQty = items.reduce((s, it) => s + it.qty, 0);
  const currency = 'USD,CNY,EUR,GBP,AUD,CAD'.includes(String(body.currency || '')) ? String(body.currency) : 'USD';
  const hasPriced = items.some((it) => it.price != null);
  const hasTbd = items.some((it) => it.price == null);
  const subtotal = items.reduce((s, it) => s + (it.price ? it.price * it.qty : 0), 0);
  const money = (n) => (currency === 'USD' ? '$' : `${currency} `) + Number(n).toFixed(2);

  const rowsHtml = items.map((it) => `
      <tr>
        <td style="padding:8px 6px;border-bottom:1px solid #e7e5e0;vertical-align:top">${it.idx || ''}</td>
        <td style="padding:8px 6px;border-bottom:1px solid #e7e5e0;vertical-align:top">
          <div style="font-weight:600;color:#1b1b1d">${esc(it.zh)}</div>
          ${it.en ? `<div style="font-size:11px;color:#8a8a8e">${esc(it.en)}</div>` : ''}
        </td>
        <td style="padding:8px 6px;border-bottom:1px solid #e7e5e0;vertical-align:top;white-space:nowrap">${esc(it.model || '—')}</td>
        <td style="padding:8px 6px;border-bottom:1px solid #e7e5e0;vertical-align:top">${esc(it.spec || '—')}</td>
        <td style="padding:8px 6px;border-bottom:1px solid #e7e5e0;vertical-align:top;text-align:right">${it.qty}</td>
        <td style="padding:8px 6px;border-bottom:1px solid #e7e5e0;vertical-align:top;text-align:right${it.price == null ? ';color:#8a8a8e;font-style:italic' : ''}">${it.price == null ? esc(L.tbd) : esc(money(it.price))}</td>
        <td style="padding:8px 6px;border-bottom:1px solid #e7e5e0;vertical-align:top;text-align:right${it.price == null ? ';color:#8a8a8e;font-style:italic' : ''}">${it.price == null ? 'TBD' : esc(money(it.price * it.qty))}</td>
      </tr>`).join('');

  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#f6f5f1;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif;color:#1b1b1d">
  <div style="max-width:760px;margin:0 auto;background:#fff;border:1px solid #e7e5e0;border-radius:12px;padding:28px 30px">
    <div style="display:flex;justify-content:space-between;border-bottom:2px solid #1b1b1d;padding-bottom:14px;margin-bottom:16px">
      <div>
        <div style="font-size:20px;font-weight:700;letter-spacing:.14em">AOSUO</div>
        <div style="font-size:10px;letter-spacing:.18em;color:#8a8a8e;text-transform:uppercase">Prosthetics &amp; Orthotics</div>
      </div>
      <div style="text-align:right">
        <div style="font-size:14px;font-weight:600;letter-spacing:.2em;text-transform:uppercase">${esc(L.title)}</div>
        <div style="font-size:11px;color:#8a8a8e">${esc(L.sub)}</div>
      </div>
    </div>

    <table style="width:100%;font-size:12px;line-height:1.6;margin-bottom:16px" cellpadding="0" cellspacing="0">
      <tr>
        <td style="width:50%;vertical-align:top">
          <div><span style="color:#8a8a8e">${esc(L.no)}：</span><b>${esc(no)}</b></div>
          <div><span style="color:#8a8a8e">${esc(L.date)}：</span>${esc(date)}</div>
        </td>
        <td style="width:50%;vertical-align:top">
          <div><span style="color:#8a8a8e">${esc(L.company)}：</span>${esc(company)}</div>
          <div><span style="color:#8a8a8e">${esc(L.contact)}：</span>${esc(contact)}</div>
          <div><span style="color:#8a8a8e">${esc(L.email)}：</span><a href="mailto:${esc(email)}" style="color:#1b1b1d">${esc(email)}</a></div>
          <div><span style="color:#8a8a8e">${esc(L.country)}：</span>${esc(country || '—')}</div>
        </td>
      </tr>
    </table>

    ${trade || volume || oem ? `<table style="width:100%;font-size:12px;line-height:1.7;margin-bottom:14px" cellpadding="0" cellspacing="0">
      ${trade ? `<tr><td style="width:50%;vertical-align:top"><span style="color:#8a8a8e">${esc(L.trade)}：</span>${esc(trade)}</td>` : '<td></td>'}
      ${volume ? `<td style="width:50%;vertical-align:top"><span style="color:#8a8a8e">${esc(L.volume)}：</span>${esc(volume)}</td></tr>` : '<td></td></tr>'}
      ${oem ? `<tr><td colspan="2"><span style="color:#8a8a8e">${esc(L.oem)}：</span>${esc(oem)}</td></tr>` : ''}
    </table>` : ''}

    ${notes ? `<div style="background:#faf9f6;border:1px solid #e7e5e0;border-radius:8px;padding:10px 12px;font-size:12px;line-height:1.65;margin-bottom:16px"><span style="color:#8a8a8e">${esc(L.notes)}：</span>${esc(notes).replace(/\n/g, '<br>')}</div>` : ''}

    <table style="width:100%;border-collapse:collapse;font-size:12px" cellpadding="0" cellspacing="0">
      <thead>
        <tr>
          ${L.cols.map((c, i) => `<th style="text-align:${i >= 4 ? 'right' : 'left'};padding:0 6px 8px;border-bottom:1px solid #1b1b1d;font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#8a8a8e;font-weight:600;white-space:nowrap">${esc(c)}</th>`).join('')}
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>

    <table style="width:100%;margin-top:14px;font-size:12px" cellpadding="0" cellspacing="0">
      <tr>
        <td style="text-align:right;color:#55555a">${esc(L.totalQty)}：<b style="color:#1b1b1d">${totalQty} pcs</b></td>
      </tr>
      <tr>
        <td style="text-align:right;padding-top:6px;font-weight:600">${esc(L.total)}：${hasPriced ? esc(money(subtotal)) : ''}${hasPriced && hasTbd ? ` <span style="color:#8a8a8e;font-weight:400">+ ${esc(L.tbdLong)}</span>` : ''}${!hasPriced ? `<span style="color:#8a8a8e;font-style:italic;font-weight:400">${esc(L.tbdLong)}</span>` : ''}</td>
      </tr>
    </table>

    <div style="margin-top:18px;padding-top:10px;border-top:1px solid #e7e5e0;font-size:10px;color:#8a8a8e">
      ${esc(no)} · ${esc(date)} · 本邮件由 aosuo-site 自动发送，直接回复即可联系客户。
    </div>
  </div>
</body></html>`;

  const to = env.QUOTE_TO_EMAIL || DEFAULT_TO;
  const from = env.QUOTE_FROM_EMAIL || 'AOSUO Website <onboarding@resend.dev>';

  const payload = {
    from,
    to: [to],
    reply_to: email,
    subject: `${L.title} ${no} · ${company}${country ? ` (${country})` : ''}`,
    html,
  };

  let upstream;
  try {
    upstream = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  } catch (e) {
    return json({ error: '邮件服务暂时不可用' }, 502);
  }

  if (!upstream.ok) {
    let detail = '';
    try { detail = await upstream.text(); } catch (e) { detail = ''; }
    return json({ error: '邮件发送失败', code: 'MAIL_FAILED', detail: detail.slice(0, 300) }, 502);
  }

  // 给客户发一封回执（失败不影响主流程）
  try {
    const receiptHtml = `<!doctype html><html><body style="margin:0;padding:24px;background:#f6f5f1;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif;color:#1b1b1d">
  <div style="max-width:640px;margin:0 auto;background:#fff;border:1px solid #e7e5e0;border-radius:12px;padding:26px 28px">
    <div style="font-size:18px;font-weight:700;letter-spacing:.14em">AOSUO</div>
    <div style="font-size:10px;letter-spacing:.18em;color:#8a8a8e;text-transform:uppercase;margin-bottom:18px">Prosthetics &amp; Orthotics</div>
    <div style="font-size:16px;font-weight:600;margin-bottom:6px">${esc(L.receipt)}</div>
    <div style="font-size:12.5px;line-height:1.7;color:#55555a;margin-bottom:16px">${esc(L.receiptSub)}</div>
    <div style="border:1px dashed #cfcac1;border-radius:8px;padding:10px 14px;font-size:15px;font-weight:700;letter-spacing:.05em;margin-bottom:16px">${esc(no)}</div>
    <div style="font-size:12px;line-height:1.8;color:#55555a">
      <div><span style="color:#8a8a8e">${esc(L.date)}：</span>${esc(date)}</div>
      <div><span style="color:#8a8a8e">${esc(L.company)}：</span>${esc(company)}</div>
      <div><span style="color:#8a8a8e">${esc(L.contact)}：</span>${esc(contact)}</div>
      <div><span style="color:#8a8a8e">${esc(L.totalQty)}：</span>${totalQty} pcs</div>
    </div>
    <div style="margin-top:18px;padding-top:10px;border-top:1px solid #e7e5e0;font-size:10px;color:#8a8a8e">
      ${esc(no)} · ${esc(date)} · ${lang === 'en' ? 'AOSUO website — automated message, you can reply directly to reach our sales team.' : 'AOSUO 官网自动发送，直接回复本邮件即可联系我们的销售。'}
    </div>
  </div>
</body></html>`;
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [email],
        reply_to: to,
        subject: `${L.receipt} · ${no}`,
        html: receiptHtml,
      }),
    });
  } catch (e) { /* ignore */ }

  return json({ ok: true, no });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);

    if (url.pathname === '/api/health') return json({ ok: true });

    // 公开接口：询价单提交
    if (url.pathname === '/api/quote') return handleQuote(request, env);

    const password = env.ADMIN_PASSWORD;
    if (!password) {
      return json({ error: '服务器还没配置 ADMIN_PASSWORD 机密（Cloudflare → 设置 → 变量和机密）' }, 503);
    }
    const key = (request.headers.get('x-admin-key') || '').trim();
    if (!key || !(await safeEqual(key, password))) return json({ error: '密码错误' }, 401);

    // 白名单：只允许访问本仓库的
    //   contents 接口（读取 / 提交单个文件）
    //   Git Data 接口（blobs / trees / commits / refs/heads/main）——把多张图片和数据文件合成一次提交
    const m = url.pathname.match(/^\/api\/gh\/repos\/EdwardSeptember\/aosuo-site\/(.+)$/);
    if (!m) return json({ error: '不支持的接口' }, 404);
    const sub = m[1];
    const method = request.method;
    const ALLOW = [
      { re: /^contents\/[A-Za-z0-9._\-/]+$/, methods: ['GET', 'PUT'] },
      { re: /^git\/blobs$/, methods: ['POST'] },
      { re: /^git\/blobs\/[0-9a-f]{40}$/, methods: ['GET'] },
      { re: /^git\/trees$/, methods: ['POST'] },
      { re: /^git\/trees\/[0-9a-f]{40}$/, methods: ['GET'] },
      { re: /^git\/commits$/, methods: ['POST'] },
      { re: /^git\/commits\/[0-9a-f]{40}$/, methods: ['GET'] },
      { re: /^git\/ref\/heads\/main$/, methods: ['GET'] },
      { re: /^git\/refs\/heads\/main$/, methods: ['GET', 'PATCH'] },
    ];
    if (sub.includes('..')) return json({ error: '不支持的接口' }, 404);
    const rule = ALLOW.find((r) => r.re.test(sub));
    if (!rule) return json({ error: '不支持的接口' }, 404);
    if (!rule.methods.includes(method)) return json({ error: 'method not allowed' }, 405);
    if (!env.GITHUB_TOKEN) {
      return json({ error: '服务器还没配置 GITHUB_TOKEN 机密（Cloudflare → 设置 → 变量和机密）' }, 500);
    }

    const target = `https://api.github.com/repos/${OWNER}/${REPO}/${m[1]}${url.search}`;
    const headers = {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'aosuo-admin',
    };
    const hasBody = method !== 'GET';
    if (hasBody) headers['Content-Type'] = 'application/json';

    const res = await fetch(target, {
      method,
      headers,
      body: hasBody ? await request.text() : undefined,
    });
    return new Response(await res.text(), {
      status: res.status,
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
    });
  },
};
