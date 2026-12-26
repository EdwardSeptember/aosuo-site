# AOSUO 官网 · 交接文档

> 更新日期：2026-12-26 ｜ 对应仓库 `main` 最新提交 `8977f17`
> 本文给「接手这个网站的人 / 下一个 AI」看：当前状态是什么、东西放在哪、哪些坑已经踩过、还剩什么没做。
> 想改文案和产品数据，先看同目录的 [`EDITING.md`](./EDITING.md)（面向非程序员的自助修改指南）。

---

## 一、一分钟概览

| 项 | 值 |
|---|---|
| 线上地址 | https://aosuo-site.edward-aosuo.workers.dev |
| 仓库 | https://github.com/EdwardSeptember/aosuo-site（分支 `main`，公开仓库，勿放任何密钥） |
| 技术栈 | React 18 + Vite 5（单页应用）+ Cloudflare Worker（`worker/index.js`）；无后端数据库 |
| 部署方式 | 推送到 `main` → Cloudflare 自动构建部署，约 1–2 分钟生效；无手动发布步骤 |
| 本地项目路径 | `C:\Users\Administrator\AccioWork\2026-12-22-11-01-37-066-c46f08c8\aosuo-site` |
| 节点版本 | `.nvmrc` = 20；实际构建环境为 Node 20.18（见 `edgeone.json`），本地用的 Node 22 也可正常构建 |
| 产品规模 | 364 条产品 / 8 个系列 / 359 张列表卡片（5 组材质变体合并） |
| 图片规模 | 520 张引用，全部位于 `public/assets/images/`，无外链 |

页面路由（`src/App.jsx`）：`/` 首页、`/products` 产品中心、`/products/:slug` 产品详情、`/about` 关于、`/contact` 联系与询盘、`/quote` 询价单、`*` 404。站点为中英双语，语言在 `LanguageContext` 里切换，链接带 `?lang=en`。

---

## 二、架构一句话讲清

```
浏览器
  └─ React SPA（dist/ 静态产物）
        ├─ 产品数据：src/data/*.js，构建时打进包里（无数据库、无接口）
        ├─ 询价单：localStorage 持久化（QuoteCartContext）+ /quote 页面
        └─ 管理后台：页脚右下角「管理」入口 → 输入密码 → 调 /api/gh/... 改仓库文件
Cloudflare Worker（worker/index.js）
  ├─ /api/health     健康检查
  ├─ /api/quote      询价单发邮件（Resend）
  └─ /api/gh/repos/EdwardSeptember/aosuo-site/*   GitHub 代理（校验 x-admin-key 后转发）
        └─ 用 Git Data API 把多文件改动合并成一次 commit 推到 main → 触发自动部署
```

**重要：产品数据是代码文件，不是数据库。** 每次后台保存 = 一次 GitHub 提交 = 一次重新构建（1–2 分钟后线上才变）。所以后台保存成功≠线上立刻可见，这是设计如此。

---

## 三、机密与配置（只认 Cloudflare 变量和机密，别的地方都不算）

入口：Cloudflare 控制台 → Workers 和 Pages → `aosuo-site` → 设置 → **变量和机密**。

| 名称 | 类型 | 作用 | 没配会怎样 |
|---|---|---|---|
| `ADMIN_PASSWORD` | 机密(Secret) | 管理后台登录密码；Worker 用 SHA-256 常量时间比对 `x-admin-key` 请求头 | 后台登录接口返回 **503**，提示未配置 |
| `GITHUB_TOKEN` | 机密(Secret) | 细粒度 PAT，对本仓库有 Contents 读写权限 | 后台读取/保存返回 500 |
| `RESEND_API_KEY` | 机密(Secret) | 询价单邮件发送（resend.com） | `/api/quote` 返回 503 `MAIL_NOT_CONFIGURED`，前端降级为「用邮件客户端发送」 |
| `QUOTE_FROM_EMAIL` | 可选变量 | 发件人显示名，须与 Resend 已验证域名一致 | 默认 `AOSUO Website <onboarding@resend.dev>`（只能发到自己的邮箱） |
| `QUOTE_TO_EMAIL` | 可选变量 | 询价单收件邮箱 | 用代码里的默认收件地址 |

**注意事项（血泪教训）**：

1. 这两个必须建在「**变量和机密**」里并设为 **Secret**，不要建在「**构建**」节的变量里——构建变量不会注入 Worker 运行时，表现为后台一直 503。
2. `wrangler.jsonc` 里已加 `"keep_vars": true`，防止 GitHub 触发部署时把控制台里手配的变量冲掉。**不要删这一行。**
3. 密码/令牌一旦在截图、聊天、历史提交里出现过，就当已泄露：到控制台**重新生成**，不要沿用旧值。文档、代码、仓库里不得出现明文。
4. 后台登录成功后只把密码存在浏览器 `localStorage`（键名 `edward_admin_key`）；换设备或清缓存要重新输入。点退出会清掉。

`.env.example` 是站点构建器留下的空模板，本项目未使用，可忽略。

---

## 四、数据文件地图与计数口径

| 文件 | 内容 | 条数 |
|---|---|---|
| `src/data/products.js` | 8 个系列的「系列表」`productCategories` + 基础 6 类产品（假足 / 下肢部件 / 机器 / 美容 / 原材料） | 177 |
| `src/data/knees.js` | 假腿膝关节系列（**含 4 款髋关节 7A6 / 7A7 / 7E4 / 7E5**） | 47 |
| `src/data/orthotics.js` | 矫形系列，带尺码表 `sizes{cols,rows}` | 65 |
| `src/data/liner.js` | 衬垫系列 | 83 |
| `src/data/variants.js` | 材质变体合并表 `MERGED_GROUPS`（目前 5 组：4A20 / 4A30 / 3A17 / 3A15 / 3A21，各 SS/TI） | 5 组 |
| `src/data/catalogs.js` | 首页书架的 **8 本**产品册（标题、封面色 `color` / `themeBg`、封面图、简介、代表型号、PDF 链接） | 8 |
| `src/data.js` | 导航、页脚、统计条等站点级文案 | — |
| `public/assets/images/` | `catalog/` `detail/` `knees/` `orthotics/` `liner/` `products/` `hips/` | 520 引用 |

**系列与数量（`productCategories`，`products.js` 顶部）**：
假足 30 ｜ 假腿膝关节 47 ｜ 下肢假肢部件 103 ｜ 机器 5 ｜ 假肢美容 16 ｜ 假肢原材料 15 ｜ 矫形 65 ｜ 衬垫 83。合计 364。

**三个容易搞混的数字**：
- **364**：SKU 总数（所有产品条目）。
- **359**：产品中心列表卡片数——5 组材质变体各把 2 条 SKU 合成 1 张卡，364 − 5 = 359。
- **42**：产品中心「假腿膝关节」筛选时显示的卡片数（47 条去重 + 合并后）；关于页显示的是 **47**（SKU 数）。两者都对，只是口径不同，历史上被误报成 bug，别再去「修」它。

**改数据的三条铁律**：
1. `id` 是详情页 URL（`/products/<id>`），全局唯一，改了老链接会 404。
2. `cat` 必须是 `productCategories` 里已有的 id（**不存在 `hip-joints` 这个分类了**，髋关节 4 款已并入 `knee-joints`）。
3. 一个产品的 `image` 与 `images[]` 里的路径必须真实存在，否则前台破图（现在已做占位兜底，但列表里会是灰框）。

---

## 五、已上线功能清单（截至 2026-12-26）

| 模块 | 状态 | 说明 |
|---|---|---|
| 首页 | ✅ | Hero、统计条、3D 书架（**静态陈列，无悬停动效**，仅鼠标移动时的轻微视差倾角；点击/左右箭头/分页器/键盘←→/拖动滑动翻页）、产品展示、CTA |
| 产品中心 `/products` | ✅ | 分类筛选、搜索、分页、卡片；计数取自数据（不要写死） |
| 产品详情 `/products/:slug` | ✅ | 主图+缩略图、参数表、尺码表、相邻产品、详情块 `detail{zh,en}`（`heading`/`text`/`image`）、材质选择条 |
| 询价单 | ✅ | 详情页加入 → 悬浮入口 → `/quote` 表单 → **直接下载 PDF**（html2canvas + jsPDF，A4 纵向分页，有分页处理）。**打印按钮已按要求去掉，不要再加回来。** |
| 报价邮件 | ✅（需配置） | `/api/quote` 通过 Resend 发信；未配置时前端降级为 mailto |
| 管理后台 | ✅ | 页脚右下角「管理」→ 密码 → 全量 364 产品分页/筛选、行内改型号与单价、图片上传/拖拽排序/设主图、详情块编辑、新增产品、删除；一次保存 = 一次原子提交（Git Data API：blobs → tree with `base_tree` → commit → PATCH ref，`force:false` 冲突保护） |
| 双语 | ✅ | 中/英切换，`pick()` 取值；数据字段多为 `{zh,en}` |
| SEO | ✅ | `useSeo` 注入标题/描述/canonical/hreflang/JSON-LD，`public/sitemap.xml`、`robots.txt`、OG 图 |
| 移动端 | ⚠️ | 响应式已做（≤860px 断点）；**中国大陆手机直连打不开**，原因是国内屏蔽 `*.workers.dev`，需绑定自有域名后解决（见第七节） |

---

## 六、关键文件（改代码前先看这几处）

| 想改什么 | 去哪里 |
|---|---|
| 管理后台逻辑 / 鉴权 / 代理 | `src/components/admin/AdminDock.jsx`、`src/components/admin/repo.js`、`worker/index.js` |
| 后台读写的数据文件清单 | `repo.js` 的 `DATA_FILES` 与 `CAT_FILE`（**已在合并髋关节时移除 `hips.js`，不要再加回**） |
| 首页书架 | `src/components/home/BookShelf.jsx` + `bookShelf.css` |
| 询价单 | `src/context/QuoteCartContext.jsx`、`src/pages/QuotePage.jsx`、`src/components/quote/` |
| 详情页 | `src/pages/ProductDetailPage.jsx` + `productDetail.css` |
| 列表页 | `src/pages/ProductsPage.jsx` + `products.css`、`src/components/products/ProductCard.jsx` |
| 文案 | `src/data.js`（站点级）、各页面 `UI` 字典、`src/data/catalogs.js`（书架） |
| SEO | `src/seo.js`（`SITE` 常量写死线上域名，换域名要同步改），`index.html` |
| Worker 入口 | `worker/index.js`（`/api/*` 之外全部交给 `env.ASSETS`，SPA 回退由 `wrangler.jsonc` 的 `not_found_handling` 控制） |

构建命令：`npm install`（首次）→ `npm run build` → `npm run preview`（本地验产线包）。`npm run dev` 是开发热更新。

---

## 七、未决事项（按优先级）

### P0 · 中国大陆无法访问
`*.workers.dev` 域名在国内被屏蔽（微信内置浏览器、Safari 均打不开）。已确认不是代码问题：站点本身可正常响应海外请求。
**解决路径（择一）**：绑定自有域名 + 走可用的国内链路（如 Cloudflare 自定义域、或迁到 EdgeOne，仓库里已有 `edgeone.json` 的构建配置：`npm run build` / 输出 `./dist` / Node 20.18 / SPA 重写）。
换域名后**必须同步改** `src/seo.js` 里的 `SITE`、`public/sitemap.xml`、`public/robots.txt` 里的域名，否则 canonical 和 sitemap 全指向旧域。

### P1 · 数据缺口（业务侧补数据，非代码缺陷）
- **16 款无产品图**：液压膝关节 H15 一款 + 矫形 14 款 + 衬垫 1 款（VSDT 配件）。前台已做占位，不破版。
- **293 款无单价**：列表与详情不显示价格，报价单显示「待核价 / TBD」。有价产品会参与报价单小计与总价计算。
- **122 款无 `model` 字段**：多为早期抓取的下肢部件 / 原材料 / 假足，列表不显示型号，搜索只能命中中英文名。
- **详情页 `detail{zh,en}` 目前基本全为空**：前台能正常渲染空详情，但产品页内容单薄，建议优先给主推产品补图文详情。

### P2 · 体验遗留（用户已明确表示不要，除非重新提出）
- 首页书架的「悬停某本即居中放大、其余变暗」动效**已被要求整体撤掉**。相关尝试保留在 git 历史：`a79faf2`（初版）→ `680e4be`（放慢+停留意图）→ `ca8ac97`（单本飞出）→ `a7f2ee6`（**撤回**，当前状态）。**不要主动恢复。**
- 「改成竖版卡片 + 简笔画图案」的提议曾提出但从未实施（那一轮被中止，仓库无任何相关改动）。
- PDF 目录链接目前是占位 `pdfUrl: '#'`，抽屉里显示「PDF 目录整理中」。

---

## 八、改完怎么验证（最小清单）

```powershell
cd aosuo-site
npm run build          # 必须 0 error
npm run preview -- --port 4179   # 本地看构建后的真实产物
```

1. 改动页面在 1440×900 与 390×844 各看一次：无破图（`img` 的 `naturalWidth>0`）、无横向溢出（`scrollWidth <= innerWidth`）、控制台 0 error。
2. 数据类改动再跑一次全量校验（脚本思路）：产品 `id` 不重复、`cat` ∈ 系列表、图片路径全部存在、各系列实际条数 == `productCategories[].count`。
3. 推送后等 60–90 秒，核对线上首页引用的 JS 文件名（`index-XXXXXXXX.js`）已变化，才算真正上线。
4. 后台类改动：模拟「注入 `x-admin-key` → 打开面板 → 改一项 → 保存」，确认只产生**一次** commit 且 `Edit` 回滚可用。

---

## 九、常见故障对照表

| 现象 | 原因 | 处理 |
|---|---|---|
| 后台登录报 503「未配置 ADMIN_PASSWORD」 | 机密没建，或建在「构建」节 | 控制台 → 变量和机密 → 添加 Secret `ADMIN_PASSWORD`（新值）→ 保存 |
| 后台能进但保存 500 | `GITHUB_TOKEN` 缺失或过期/权限不足 | 重新建细粒度 PAT（本仓库 Contents 读写），存为 Secret |
| 询价提交报 503 `MAIL_NOT_CONFIGURED` | 无 `RESEND_API_KEY` | 配 Key；或先接受前端 mailto 降级 |
| 推了代码线上没变 | 部署要 1–2 分钟；或构建失败 | 看 Cloudflare 部署日志；核对线上 bundle hash |
| 后台保存报「文件已变更」类冲突 | 保存期间仓库被别人改过（`force:false` 保护） | 刷新后台重新改一次，不会覆盖他人提交 |
| 图片显示不全 / 撑破卡片 | 历史上因 `.pcard-media img` 非绝对定位 | 已修，注意别再动 `products.css` 里那条 `position:absolute; inset:0` |
| 手机/微信打不开 | 国内屏蔽 workers.dev | 见第七节 P0 |

---

## 十、最近变更流水（近 10 次提交）

| 提交 | 内容 |
|---|---|
| `8977f17` | 矫形系列计数声明 66 → 65，与 `orthotics.js` 实际条目对齐 |
| `3a2cfe8` | 髋关节并入膝关节（`hips.js` → `knees.js`，共 47 款，删除 `hip-joints` 分类与书架书目）；「义肢机」改名「机器 / Machines」，系列 9→8 |
| `a7f2ee6` | 书架撤掉悬停居中动效，恢复最初静态陈列 |
| `ca8ac97` `680e4be` `a79faf2` | 书架悬停动效的三次尝试（已撤回，仅存档） |
| `33b7a9a` | 询价单去掉打印，只留「下载 PDF」 |
| `4664768` | 后台升级：全量分页/筛选、图片上传排序设主图、详情块编辑、多文件合并一次提交 |

---

## 十一、交接确认清单（接手先过一遍）

- [ ] 能打开 https://aosuo-site.edward-aosuo.workers.dev
- [ ] 知道仓库在哪、推 `main` 就自动部署
- [ ] 知道去 Cloudflare → 变量和机密 看待配项（`ADMIN_PASSWORD` / `GITHUB_TOKEN` / `RESEND_API_KEY`），且**不把值写进任何文件或聊天**
- [ ] 知道产品数据是 `src/data/*.js` 代码文件，改完要提交
- [ ] 知道没有 `hip-joints` 分类，髋关节在 `knees.js` 里
- [ ] 知道书架悬停动效已被要求撤掉，不要恢复
- [ ] 知道国内访问问题是域名，不是代码
- [ ] 知道 364 / 359 / 47 / 42 这几个数字的口径差别
