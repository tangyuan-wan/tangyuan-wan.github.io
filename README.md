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
│   ├── update.json         # ★ 软件更新总清单（脚本生成）
│   └── update/<id>.json    # ★ 单个工具的更新信息（脚本生成）
├── downloads/              # ★ 安装包直接放这里，由本站托管（不关联其他仓库）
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

## 软件更新 API

桌面软件启动时请求：

- `GET https://tangyuan-wan.github.io/api/update.json` —— 全部工具的最新版本清单
- `GET https://tangyuan-wan.github.io/api/update/<id>.json` —— 单个工具，例如 `/api/update/hashverify.json`

当前工具 id：`jianyue`（简读屋）、`gongjvxiang`（橙橘工具箱）、`goptic`（Goptic）、`hashverify`（橙橘哈希校验）、`zhuanhuan`（M3U8 转 MP4 转换器）。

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
      "sha256": "",
      "downloadUrl": "https://tangyuan-wan.github.io/downloads/hash_verify_compare.exe",
      "releasePage": "https://tangyuan-wan.github.io/#/download/hashverify",
      "releaseNotes": "V2.0：四算法并行、防伪校验图、图与文件比对、命令行模式。",
      "mandatory": false,
      "fileReady": true
    }
  ]
}
```

客户端检查更新的建议流程：

1. 请求 `/api/update.json`，按 `id` 找到自己的条目。
2. 比较 `versionCode`（整数，越大越新）；服务器更高时提示更新，`mandatory: true` 表示强制更新。
3. 从 `downloadUrl` 下载安装包；若 `sha256` 非空，先校验文件哈希，一致后再执行安装。
4. 网络请求失败、JSON 解析失败或字段缺失时静默跳过，不影响软件正常启动。

静态 JSON 支持跨域读取（CORS），桌面程序可直接访问。

## 如何上传安装包（本站自托管，不关联其他仓库）

安装包**直接放在本仓库的 `downloads/` 目录**，下载地址就是 `https://tangyuan-wan.github.io/downloads/<文件名>`。不需要建任何代码仓库，也不需要关联其他已有项目。

### 方式一：一条命令发布（推荐）

```bash
cd github-blog
node scripts/publish-package.js --file "D:\build\hash_verify_compare.exe" --id hashverify --version 2.0.0 --upload
```

这条命令会自动完成：

1. 把安装包复制到 `downloads/` 并上传到线上仓库
2. 计算真实的 `SHA-256` 和文件大小
3. 更新 `assets/js/posts.js` 中该工具的 `version` / `versionCode` / `fileName` / `size` / `sha256` / `downloadUrl` / `updated` / `fileReady`
4. 重新生成 `api/update.json`、`api/update/<id>.json`、`feed.xml`、`sitemap.xml`、`robots.txt` 并同步上线

去掉 `--upload` 则只改本地，之后自己 `git push` 即可。可选参数：`--version-code 100`、`--notes "更新说明"`、`--mandatory`。客户端可依据 `fileReady` 判断安装包是否已真正上传；`false` 时页面显示「安装包待上传」，不会点到 404。

### 方式二：网页手动上传

打开 `https://github.com/tangyuan-wan/tangyuan-wan.github.io` → 进入 `downloads` 文件夹 → **Add file → Upload files** → 选择安装包 → Commit changes。然后把文件名、大小、SHA-256 填进 `assets/js/posts.js` 的 `TOOLS`，运行 `node scripts/generate-feeds.js` 推送即可。

### 大小限制

GitHub Pages 单文件上限 **100 MB**，一般独立 exe / zip 都够用。如果安装包超过 100 MB，可改用**本仓库自己的 Releases 附件**（同样不需要连接其他仓库，单文件可达 2 GB），把 `downloadUrl` 改为 `https://github.com/tangyuan-wan/tangyuan-wan.github.io/releases/download/<tag>/<文件名>` 即可。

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
- `downloadUrl` / `releasePage`：默认指向本站 `https://tangyuan-wan.github.io/downloads/<文件名>` 与下载页 `#/download/<id>`，由 `publish-package.js` 自动填写；超过 100 MB 时才改用本仓库 Releases 附件地址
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

后台页面是仓库根目录的 `admin.html`，只有通过 WorkBuddy 云服务域名的地址才能登录（GitHub Pages 上的 `admin.html` 只作占位，无法访问云端）：

- 后台地址：`https://tangyuan-daily.app.workbuddy.host/admin.html?sharecode=BUZBVLGV2W`
- 登录方式：邮箱验证码。需要在 WorkBuddy 的「云服务」面板 → 登录方式里先打开「邮箱登录」。
- 第一个登录成功的账号会自动成为管理员，之后的账号只能看到「没有管理权限」。
- 登录后可修改每个工具的版本、平台、简介、更新说明、安装包链接、文件名/大小/SHA-256、是否就绪，以及「鸿蒙版邀测」的开关、按钮文字、邀测链接、说明、截止日期和联系群。

数据保存在云服务的 `site_tools` 表里；页面渲染时优先使用后台填写的内容，没有填写的沿用 `assets/js/posts.js` 里的默认值。

### 同步到 GitHub Pages（主站）

GitHub Pages 是纯静态站点，不能直接读云端。后台保存后会把数据写入 `assets/js/cloud-data.js` 快照并提交到本仓库，主站读取这份快照显示最新内容。第一次使用需要：

1. 在 GitHub **Settings → Developer settings → Fine-grained personal access tokens** 新建令牌，只勾选本仓库，权限给 **Contents: Read and write**。
2. 在后台「同步到 GitHub Pages」卡片里填入仓库（默认 `tangyuan-wan/tangyuan-wan.github.io`）、分支（`main`）和令牌，点「保存同步设置」。
3. 之后每次保存工具信息会自动提交 `assets/js/cloud-data.js`；也可以随时点「立即同步到站点」。提交后 GitHub Pages 约 1 分钟生效。

## 本地预览与上线

直接双击 `index.html`，或运行 `python -m http.server 8000` 后访问 `http://localhost:8000`。

站点已部署在 `tangyuan-wan/tangyuan-wan.github.io`，仓库 **Settings → Pages** 已开启 `main` / `/ (root)`。把改好的文件提交到 `main` 分支后 Pages 会自动重建，通常 1～2 分钟内生效。

## 绑定自定义域名（可选）

1. 执行 `node scripts/configure.js --domain blog.example.com`，让 RSS / Sitemap / canonical / 更新 API 同步指向新域名。
2. 在仓库根目录新建 `CNAME` 文件，内容为你的域名。
3. 在域名 DNS 管理处添加 CNAME 记录，指向 `tangyuan-wan.github.io`。
4. 回到 GitHub Pages 设置勾选 **Enforce HTTPS**。
