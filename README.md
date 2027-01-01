# 汤圆的日常 · 日常博客 + 软件分发与更新 API

一个零依赖的个人站点：纯 HTML / CSS / JavaScript，不需要构建工具或服务器。**主体是同步哔哩哔哩动态的「日常」**，下载是其中一个模块，同时提供可供桌面软件自动拉取版本的 JSON 接口。推送到 GitHub 仓库开启 Pages 即可访问。

线上地址：**https://tangyuan-wan.github.io/**

## 站点构成

| 模块 | 路由 | 说明 |
| --- | --- | --- |
| 日常 | `#/daily` | 同步自哔哩哔哩动态（UID 填在 `SITE.bilibiliUid`），所有公开动态自动同步，无需结尾标记 |
| 博客 | `#/`、`#/archive`、`#/post/<slug>` | 旧文章仍可访问，主导航不再展示 |
| 下载 | `#/download`、`#/download/<id>` | 安装包、版本信息、SHA-256 校验值 |
| 使用说明 | `#/guides`、`#/guide/<id>` | 按功能分区的完整功能说明与用法、使用提示、按功能分组的常见问题；下载详情页也直接展示同一套功能分区 |
| 更新 API | `#/api` | 接口文档与客户端接入说明 |
| 关于 | `#/about` | 个人介绍与站点说明 |

视觉：山水仙境固定背景 + 缓慢飘动的云雾动效 + 青绿国风磨砂玻璃卡片，响应式适配手机；配套 Open Graph / canonical、`feed.xml`、`sitemap.xml`、`robots.txt`、自定义 `404.html`。

## 目录结构

```text
.
├── index.html              # 首页骨架
├── 404.html                # 自定义 404 页
├── .nojekyll               # 让 GitHub Pages 跳过 Jekyll 处理
├── .gitignore              # 忽略编辑器与系统文件
├── feed.xml                # 文章 + 使用说明订阅（脚本生成）
├── sitemap.xml             # 站点地图（脚本生成）
├── robots.txt              # 爬虫规则（脚本生成）
├── api/
│   ├── update.json         # ★ 软件更新总清单（后台/脚本生成）
│   ├── update/<id>.json    # ★ 单个工具的更新信息（后台/脚本生成）
│   └── download/<id>/index.html  # ★ 固定「拉取最新安装包」跳转页
├── downloads/              # 安装包托管说明（实际附件在 GitHub Releases）
├── assets/
│   ├── images/xianjing-bg.jpg   # 山水仙境背景图
│   ├── css/style.css       # 全部样式与配色变量
│   └── js/
│       ├── posts.js        # ★ 站点配置 + 文章 + 工具 + 使用说明（唯一需要常改的文件）
│       ├── daily.js        # 日常数据（由 sync-bilibili.js 自动生成，勿手改）
│       └── app.js          # 路由、Markdown 渲染与页面交互
├── scripts/
│   ├── configure.js        # 一键替换站点身份并同步生成订阅与 API
│   ├── generate-feeds.js   # 根据 posts.js 重新生成 feed / sitemap / robots / API
│   ├── publish-package.js  # ★ 一键上传安装包、算 SHA-256、刷新版本与 API
│   └── sync-bilibili.js    # ★ 从哔哩哔哩动态同步全部公开动态 → assets/js/daily.js
├── bilibili-cookie.txt     # 本机 B 站 Cookie（选填，已忽略，不会提交）
└── README.md
```

## 日常同步（哔哩哔哩动态）

「日常」同步自 B 站账号的动态：UID 填在 `assets/js/posts.js` 的 `SITE.bilibiliUid`（就是空间地址 `https://space.bilibili.com/<UID>` 里的数字）。**所有公开动态**（图文、视频投稿、专栏、转发）都会同步到 `#/daily`，不再需要任何结尾标记，正文、配图、封面和原动态链接一起保存。

B 站动态接口需要 WBI 签名，脚本会自动取签名密钥并生成匿名 `buvid` 指纹 Cookie，一般无需登录。如果遇到风控（-352）或想读取仅登录可见的内容，再补一份浏览器 Cookie：

1. 浏览器登录 <https://space.bilibili.com/>。
2. F12 打开开发者工具 → **Network（网络）** → 刷新页面 → 点任意一条发往 `api.bilibili.com` 的请求。
3. 在 **Request Headers** 里复制 `cookie:` 一整行的值。
4. 新建 `github-blog/bilibili-cookie.txt`，粘贴进去（单行；已忽略，不会提交到仓库）。

然后同步：

```bash
cd github-blog
node scripts/sync-bilibili.js --dry-run    # 先预览抓到的动态，不写文件
node scripts/sync-bilibili.js --upload     # 写入 assets/js/daily.js 并推送到线上
```

常用参数：`--mid <UID>`（临时指定 UID，默认读 `SITE.bilibiliUid`）、`--limit 200`（最多检查多少条最新动态）、`--cookie "..."`（临时传入）、`--verbose`（打印分页与明细）。

**自动定时同步**（Windows 任务计划，每 30 分钟一次）：

```bat
schtasks /Create /SC MINUTE /MO 30 /TN "B站动态日常同步" /TR "node C:\Users\Lenovo\WorkBuddy\2026-12-31-22-23-03\github-blog\scripts\sync-bilibili.js --upload"
```

删除任务：`schtasks /Delete /TN "B站动态日常同步" /F`。也可以把 `node scripts/sync-bilibili.js --upload` 交给其他定时工具（如 start 脚本、计划任务、CI）。

## 软件更新 API（检查更新 + 拉取最新安装包）

所有安装包统一托管在本仓库的 **GitHub Releases**（单附件上限 2 GiB），支持整表、单工具与**按平台分别拉取**：

- `GET https://tangyuan-wan.github.io/api/update.json` —— 全部工具的最新版本清单
- `GET https://tangyuan-wan.github.io/api/update/<id>.json` —— 单个工具，例如 `/api/update/hashverify.json`
- `GET https://tangyuan-wan.github.io/api/download/<id>` —— 固定不变的最新版下载地址，打开后自动跳转到当前最新安装包
- **按平台独立接口**：
  - `GET /api/update/<id>/windows.json` —— Windows 客户端只拉 Windows 版本与安装包
  - `GET /api/update/<id>/android.json` —— Android 客户端只拉 Android 版本与安装包
  - `GET /api/update/<id>/harmonyos.json` —— 鸿蒙版直接返回邀测信息（`distribution: "beta"`、`downloadUrl` 即邀测链接、`beta` 对象含说明/截止日期/联系群）
  - `GET /api/platform/<platform>.json` —— 某平台下所有工具的最新清单（`windows` / `android` / `harmonyos`）
  - `GET /api/download/<id>/<platform>` —— 固定平台最新版下载地址（鸿蒙跳到邀测链接）

当前工具 id：`jianyue`（简读屋）、`gongjvxiang`（橙橘工具箱）、`goptic`（Goptic）、`hashverify`（橙橘哈希校验）、`zhuanhuan`（M3U8 转 MP4 转换器）。

鸿蒙邀测接口示例（`/api/update/jianyue/harmonyos.json`）：

```json
{
  "schemaVersion": 1,
  "id": "jianyue",
  "platform": "harmonyos",
  "distribution": "beta",
  "downloadUrl": "华为应用市场邀测链接",
  "fileReady": false,
  "beta": {
    "enabled": true,
    "label": "申请鸿蒙邀测",
    "url": "华为应用市场邀测链接",
    "note": "鸿蒙版通过华为应用市场邀测分发…",
    "deadline": "",
    "group": ""
  }
}
```

`fileReady` 在 `beta` 模式下表示邀测是否已开放（即邀测链接是否已填写）。

`api/update.json` 结构：

```json
{
  "schemaVersion": 1,
  "updatedAt": "2026-12-31",
  "siteUrl": "https://tangyuan-wan.github.io/",
  "tools": [
    {
      "id": "hashverify",
      "name": "橙橘哈希校验",
      "version": "2.0.0",
      "versionCode": 200,
      "publishedAt": "2026-11-30",
      "platform": "Windows 10 / 11 · 64 位",
      "fileName": "hash_verify_compare.exe",
      "size": "13.2 MB",
      "sha256": "a8721ce9015e8410144f202304a693ec9ef54bd0be3fd1fe4e4ba83f96ca3cc4",
      "downloadUrl": "https://github.com/tangyuan-wan/tangyuan-wan.github.io/releases/download/hashverify-v2.0.0/hash_verify_compare.exe",
      "checkUrl": "https://tangyuan-wan.github.io/api/update/hashverify.json",
      "latestDownloadUrl": "https://tangyuan-wan.github.io/api/download/hashverify",
      "releasePage": "https://tangyuan-wan.github.io/#/download/hashverify",
      "releaseNotes": "V2.0：四算法并行、防伪校验图、图与文件比对、命令行模式。",
      "mandatory": false,
      "fileReady": true
    }
  ]
}
```

客户端检查更新的建议流程：

1. 请求 `/api/update.json` 或 `/api/update/<id>.json`，按 `id` 找到自己的条目。
2. 先确认 `fileReady` 为 `true`，再比较 `versionCode`（整数，越大越新）；服务器更高时提示更新，`mandatory: true` 表示强制更新。
3. 从 `downloadUrl`（当次版本直链）或 `latestDownloadUrl`（固定最新版地址）下载安装包；若 `sha256` 非空，先校验文件哈希，一致后再执行安装。
4. 网络请求失败、JSON 解析失败或字段缺失时静默跳过，不影响软件正常启动。

静态 JSON 支持跨域读取（CORS），桌面程序可直接访问。后台 `admin.html` 保存时一次提交全部文件，自动同步刷新总表、单工具接口、三个平台接口、平台总表与平台下载跳转页；本地改 `posts.js` 后运行 `node scripts/generate-feeds.js` 可刷新全部派生文件。分平台安装包信息存在 `assets/data/tools.json` 的 `platforms` 字段中，在后台的 Windows / Android / HarmonyOS 三张卡片里分别填写即可。

## 如何上传安装包（GitHub Releases）

所有安装包（无论大小）统一作为本仓库 Releases 的附件上传，不占用 Pages 的 100 MB 文件上限：

1. 打开仓库 → **Releases** → **Draft a new release**（或编辑已建好的草稿）
2. 填标签（如 `hashverify-v2.1.0`）和标题，把安装包拖进附件框
3. 点 **Publish release** 发布，复制附件直链：`https://github.com/tangyuan-wan/tangyuan-wan.github.io/releases/download/<tag>/<文件名>`
4. 打开管理后台 `https://tangyuan-wan.github.io/admin.html`，在对应平台卡片里粘贴附件直链，点「保存并发布」——文件名自动识别、就绪状态自动开启，站点、更新 API 与最新版下载地址会一起更新

超过 2 GiB 时用分卷压缩拆成多个附件。详见 `downloads/README.md`。

## 发布新版本（改一处，全部同步）

打开 `assets/js/posts.js`，按需修改这四部分：

### 1. `POSTS` —— 博客文章

```js
{
  slug: "hashverify-v2-1-release",
  title: "橙橘哈希校验 V2.1 发布：...",
  date: "2026-12-31",
  tags: ["版本发布", "HashVerify"],
  toolId: "hashverify",    // 选填：关联下载模块，文章右侧会自动显示下载卡片
  excerpt: "一句话摘要",
  content: "## 小标题\n\n正文 Markdown..."
}
```

支持标题、列表、引用、代码块、粗体、行内代码与链接；正文写在双引号字符串里时换行用 `\n`，写在模板字符串里时反引号与 `${` 需转义。

### 2. `TOOLS` —— 工具与安装包（更新 API 的数据源）

发新版时更新对应工具的这几个字段：

- `version`：语义化版本号，如 `"1.1.0"`
- `versionCode`：递增整数，如 `110`（客户端用它比较版本）
- `updated` / `publishedAt`：发布日期
- `fileName`、`size`、`sha256`：新安装包的文件名、大小与校验值
- `downloadUrl` / `releasePage`：`downloadUrl` 指向本仓库 Releases 附件直链 `https://github.com/tangyuan-wan/tangyuan-wan.github.io/releases/download/<tag>/<文件名>`，`releasePage` 指向下载页 `#/download/<id>`
- `releaseNotes`：本次更新说明
- `mandatory`：是否强制更新

### 3. `GUIDES` —— 使用说明

通过 `toolId` 关联工具，包含 `title`、`intro`、`sections`、`tips`、`faq`。`sections` 按功能分区，每项含 `name`（功能名）、`icon`、`desc`（功能说明）、`steps`（该功能的用法步骤）、`tips`；`faq` 可带 `group` 字段按功能归类。下载详情页与使用说明页共用这份数据，新增功能只需往 `sections` 里加一项。

### 4. `SITE` —— 站点身份

| 字段 | 当前值 | 说明 |
| --- | --- | --- |
| `title` | 汤圆的日常 | 站名、页头、RSS 频道标题 |
| `subtitle` | 哔哩哔哩动态 · 工具下载 | 导航副标题 |
| `author` / `githubUsername` | `tangyuan-wan` | 署名与 GitHub 地址 |
| `siteUrl` | `https://tangyuan-wan.github.io` | 自动派生，绑定自定义域名后自动切换 |
| `email` | 空（选填） | 填写后关于页出现邮件按钮 |

改完后运行一次，所有派生文件同步刷新：

```bash
node scripts/generate-feeds.js
```

会同时更新 `feed.xml`、`sitemap.xml`、`robots.txt`、`api/update.json` 与 `api/update/<id>.json`。配色集中在 `assets/css/style.css` 顶部的 `:root` 变量，改 `--accent` 可一键换主色。

## 管理后台（安装包与鸿蒙邀测）

后端就是 GitHub 仓库本身，不需要任何第三方服务。数据保存在仓库的 `assets/data/tools.json`，后台保存即直接提交到仓库，GitHub Pages 约 1 分钟后自动生效。

- 后台地址：`https://tangyuan-wan.github.io/admin.html`
- 登录方式：粘贴一个对这个仓库有写入权限的 **Fine-grained PAT**（GitHub → Settings → Developer settings → Fine-grained personal access tokens，只勾选本仓库，权限给 **Contents: Read and write**）。
- 令牌只保存在当前浏览器的 localStorage 里，不会提交到仓库。点右上角「退出登录」即可清除。
- 一屏三张平台卡片：Windows / Android 只填安装包直链，HarmonyOS 只填邀测链接与说明；文件名自动从链接识别，就绪状态自动跟随链接，主下载链接和邀测信息自动同步，不用重复填。
- 需要时点开每张卡片的「文件名 / 版本 / 校验」和底部的「更多设置」可细调 SHA-256、大小、简介、更新说明、截止日期、联系群、排序；也支持新增 / 删除工具。
- 顶部或底部点「保存并发布」（或按 `Ctrl + S`），一次提交全部数据与更新 API，约 1 分钟后站点生效。

页面渲染时优先使用 `tools.json` 里填写的内容，没有填写的沿用 `assets/js/posts.js` 里的默认值。

## 本地预览与上线

直接双击 `index.html`，或运行 `python -m http.server 8000` 后访问 `http://localhost:8000`。

站点已部署在 `tangyuan-wan/tangyuan-wan.github.io`，仓库 **Settings → Pages** 已开启 `main` / `/ (root)`。把改好的文件提交到 `main` 分支后 Pages 会自动重建，通常 1～2 分钟内生效。

## 绑定自定义域名（可选）

1. 执行 `node scripts/configure.js --domain blog.example.com`，让 RSS / Sitemap / canonical / 更新 API 同步指向新域名。
2. 在仓库根目录新建 `CNAME` 文件，内容为你的域名。
3. 在域名 DNS 管理处添加 CNAME 记录，指向 `tangyuan-wan.github.io`。
4. 回到 GitHub Pages 设置勾选 **Enforce HTTPS**。
