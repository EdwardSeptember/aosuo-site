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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);

    if (url.pathname === '/api/health') return json({ ok: true });

    const password = env.ADMIN_PASSWORD;
    if (!password) {
      return json({ error: '服务器还没配置 ADMIN_PASSWORD 机密（Cloudflare → 设置 → 变量和机密）' }, 503);
    }
    const key = (request.headers.get('x-admin-key') || '').trim();
    if (!key || !(await safeEqual(key, password))) return json({ error: '密码错误' }, 401);

    // 白名单：只允许访问本仓库的 contents 接口（读取 / 提交单个文件）
    const m = url.pathname.match(/^\/api\/gh\/repos\/EdwardSeptember\/aosuo-site\/(contents\/.+)$/);
    if (!m) return json({ error: '不支持的接口' }, 404);
    if (!env.GITHUB_TOKEN) {
      return json({ error: '服务器还没配置 GITHUB_TOKEN 机密（Cloudflare → 设置 → 变量和机密）' }, 500);
    }

    const method = request.method;
    if (method !== 'GET' && method !== 'PUT') return json({ error: 'method not allowed' }, 405);

    const target = `https://api.github.com/repos/${OWNER}/${REPO}/${m[1]}${url.search}`;
    const headers = {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'aosuo-admin',
    };
    if (method === 'PUT') headers['Content-Type'] = 'application/json';

    const res = await fetch(target, {
      method,
      headers,
      body: method === 'PUT' ? await request.text() : undefined,
    });
    return new Response(await res.text(), {
      status: res.status,
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
    });
  },
};
