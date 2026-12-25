# 网站修改指南（自己动手版）

不用 AI 也能改。网站是普通的代码仓库，改完提交到 GitHub，Cloudflare 会自动重新构建，1–2 分钟后线上更新。

---

## 一、最省事：直接在 GitHub 网页上改（不用装任何软件）

1. 打开仓库：https://github.com/EdwardSeptember/aosuo-site
2. 进到要改的文件（见下面「文件地图」），点文件右上角的 **铅笔图标** 进入编辑。
3. 改完点右上角 **Commit changes…** → 填一句说明（如「更新假足价格表」）→ 确认提交。
4. 等 1–2 分钟，Cloudflare 自动构建完成，刷新网站即可看到。
5. 改错了：仓库 **Commits** 里点开改前的版本，把内容粘回来再提交一次即可（每次提交都是一个存档）。

## 二、本地改（装过 VS Code 的话更顺手）

```powershell
cd aosuo-site
npm install        # 只需第一次
npm run dev        # 本地预览，改文件即时刷新
# 改完发布：
git add -A
git commit -m "说明改了什么"
git push
```

---

## 三、文件地图

| 想改什么 | 改哪个文件 |
|---|---|
| 首页顶部文案、统计条、导航、页脚文字 | `src/data.js` |
| 首页 3D 书架上的 9 本产品册（标题、封面色、封面图、简介、代表型号） | `src/data/catalogs.js` |
| 产品中心全部产品（名称、型号、参数、图片路径、所属系列） | `src/data/products.js`（抓取的基础 7 类） |
| 膝关节 / 髋关节 / 矫形 / 衬垫 四批单独数据 | `src/data/knees.js`、`hips.js`、`orthotics.js`、`liner.js` |
| 产品图片 | `public/assets/images/` 下的 `catalog/`、`detail/`、`products/`、`knees/`、`hips/`、`orthotics/`、`liner/` |
| 页面文案与版式 | `src/pages/`（关于、联系、产品中心）和 `src/components/` |

系列表（名称、顺序、数量）在 `src/data/products.js` 顶部的 `productCategories` 里。

---

## 四、常见操作

### 改某款产品的名字 / 型号 / 参数

在 `src/data/products.js`（或对应的 `knees.js` 等）里搜索产品名，找到这一块：

```js
  {
    id: "four-axis-knee-4a20-ss",     // 网址里 /products/ 后面的部分，不能重复
    cat: "knee-joints",                // 所属系列，别改
    zh: "四轴膝关节",
    en: "Four axis knee joint",
    model: "4A20-SS",
    image: "/assets/images/knees/knee-4a20-ss.webp",
    images: ["/assets/images/knees/knee-4a20-ss.webp"],
    specs: [ { en: ["Material", "Stainless steel"], zh: ["材质", "不锈钢"] } ],
  },
```

直接改引号里的文字即可。**引号、逗号、大括号要保留**，不要删掉行尾的逗号。

### 加一款新产品

复制任意一块 `{ ... }`，粘贴在后面，改四处：
1. `id` 换一个没被人用过的英文短横线名（会变成网址 `/products/你的id`）；
2. `cat` 保持所属系列；
3. `zh` / `en` / `model` / `specs` 换成新的；
4. 图片：把图片传进 `public/assets/images/catalog/`（或 `knees/` 等），文件名与 `image` 里写的一致。

### 换一张图片

进入对应图片文件夹 → **Add file → Upload files** → 选新图，**文件名与原来完全一致**（含大小写、`.webp`），提交后即覆盖。
（只换图不改文字时建议保持原文件名。）

### 加一个产品系列

1. 在 `products.js` 顶部 `productCategories` 里加一行：`{ id: "新id", zh: "中文名", en: "English", count: 数量 }`；
2. 产品数据照上面「加一款新产品」的写法放到对应数据文件里，`cat` 填新 id；
3. 想让首页书架也多一本书：在 `src/data/catalogs.js` 末尾加一块（照着现有的抄，换 id / 标题 / 颜色 / 封面图）。

### 首字母/品牌字标

页头左上角是「Edward P&O」，在 `src/components/Header.jsx` 里找 `brand-name`、`brand-abbr` 两处文字即可。

---

## 五、别乱动的文件

- `wrangler.jsonc`、`edgeone.json`、`package.json`、`vite.config.js`：部署和构建配置。
- `.nvmrc`：Node 版本。
- `public/assets/` 以外的目录名不要改。
- 提交前不确定就先别改 `src/components/`、`src/styles.css` 这类样式代码，改文字类数据最安全。

---

## 六、判断改成功没有

- GitHub 仓库右上角 **Actions 没有**、但 Cloudflare 控制台 → Workers 和 Pages → `aosuo-site` → Deployments 里能看到新的一次构建成功；
- 打开 https://aosuo-site.edward-aosuo.workers.dev/products 刷新看效果；
- 没生效先等 2 分钟，再强制刷新（Ctrl+F5）。

---

## 七、网页右下角的管理入口（不用碰代码）

页面最底部页脚右下角有个不起眼的「管理」（英文界面为 Admin）文字链接：点击后输入管理密码就能进入后台，直接改**型号、主图**，也能**新增 / 删除产品**。改动会以一次提交写回 GitHub 仓库，Cloudflare 随后自动重新构建上线（约 1–2 分钟）。

- 管理密码不在代码里、也不在这份文档里，它保存在 Cloudflare 的「机密」变量 `ADMIN_PASSWORD` 中（向站长索取）。登录后浏览器会记住这台设备，换电脑或清缓存后重新输入一次即可。
- 密码校验和 GitHub 写入都走同一个 Worker（`worker/index.js`），GitHub 令牌同样以 Cloudflare「机密」的形式存在服务端（变量名 `GITHUB_TOKEN`），不进仓库、不进网页前端。
- **修改密码**：Cloudflare 控制台 → Workers 和 Pages → `aosuo-site` → 设置 → 变量和机密 → 找到 `ADMIN_PASSWORD` → 编辑为新值 → 保存并重新部署（改机密后必须重新部署才生效）。不需要改代码，也不需要推送。
- 如果登录时提示「服务器还没配置 ADMIN_PASSWORD 机密」：说明上面那个机密变量不存在或还没重新部署，按上一条添加/保存即可。
- 如果登录时报「服务器还没配置 GITHUB_TOKEN 机密」：到 Cloudflare 控制台 → Workers 和 Pages → `aosuo-site` → 设置 → 变量和机密 → 添加，类型选机密，名称 `GITHUB_TOKEN`，值为一个有 `aosuo-site` 写权限的 GitHub 令牌，保存并部署。
- 浏览器只在本地记住密码（localStorage），换电脑或清缓存后重新输入一次即可。
- 删除产品会从 `src/data/*.js` 里移除那一块；新增产品统一追加到 `src/data/products.js` 末尾，图片存到 `public/assets/images/catalog/`。
- 新增产品时可以顺手填三样东西（都在「＋ 新增产品」表单里，均可留空）：
  - **单价**：数字 + 币种（USD / CNY / EUR / GBP / AUD / CAD）。填了以后：产品详情页显示一个「单价」小标签、`/quote` 报价单按「单价 × 数量」自动算小计和总价；不填就是「待核价 / TBD」。
  - **尺码表**：第一行填列名（逗号分隔，默认一列「规格」；衬垫这类用两列，如 `测量围度 (cm),货号`），下面每行一条，列之间用 Tab 或逗号，**可以直接从 Excel 复制两列粘贴进来**。留空 = 这款没有规格可选，详情页只显示数量。
  - 列表里每个产品还有个小「单价」输入框，改完点一下别处（或按回车）就保存；清空再失焦就是删掉单价。
- 后台列表一次最多显示 120 条，用搜索框或系列下拉找具体产品。
  - 列表里每个产品还有个小「单价」输入框，改完点一下别处（或按回车）就保存；清空再失焦就是删掉单价。
- 每款产品行尾有「**编辑**」按钮，打开一个弹窗一次改全：中文名、英文名、型号、单价、图片（多张，第一张是主图，可「设为主图」或删掉，也可「＋ 添加图片」）、参数表（中文名/值 + 英文名/值，可加行删行）、尺码表（列名/表注/每行一条）、详情文案（中文 / English 两段，会显示在详情页的「产品说明」）。改完点「保存」，一次提交写回 GitHub，约 1–2 分钟上线。
