# 代码与日常 · 个人博客 + 软件分发与更新 API

一个零依赖的个人站点：纯 HTML / CSS / JavaScript，不需要构建工具或服务器。**主体是个人博客**，下载只是其中一个模块，同时提供可供桌面软件自动拉取版本的 JSON 接口。推送到 GitHub 仓库开启 Pages 即可访问。

线上地址：**https://tangyuan-wan.github.io/**

## 站点构成

| 模块 | 路由 | 说明 |
| --- | --- | --- |
| 博客 | `#/`、`#/archive`、`#/post/<slug>` | 开发随笔、版本发布日志、实践笔记 |
| 下载 | `#/download`、`#/download/<id>` | 安装包、版本信息、SHA-256 校验值 |
| 使用说明 | `#/guides`、`#/guide/<id>` | 分步操作、使用提示、常见问题 |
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
├── assets/
│   ├── images/xianjing-bg.jpg   # 山水仙境背景图
│   ├── css/style.css       # 全部样式与配色变量
│   └── js/
│       ├── posts.js        # ★ 站点配置 + 文章 + 工具 + 使用说明（唯一需要常改的文件）
│       └── app.js          # 路由、Markdown 渲染与页面交互
├── scripts/
│   ├── configure.js        # 一键替换站点身份并同步生成订阅与 API
│   └── generate-feeds.js   # 根据 posts.js 重新生成 feed / sitemap / robots / API
└── README.md
```

## 软件更新 API

桌面软件启动时请求：

- `GET https://tangyuan-wan.github.io/api/update.json` —— 全部工具的最新版本清单
- `GET https://tangyuan-wan.github.io/api/update/<id>.json` —— 单个工具，例如 `/api/update/picmatch.json`

`api/update.json` 结构：

```json
{
  "schemaVersion": 1,
  "updatedAt": "2026-12-28",
  "siteUrl": "https://tangyuan-wan.github.io/",
  "tools": [
    {
      "id": "picmatch",
      "name": "PicMatch",
      "version": "1.0.0",
      "versionCode": 100,
      "publishedAt": "2026-12-28",
      "platform": "Windows 10 / 11 · 64 位",
      "fileName": "PicMatch-win64.exe",
      "size": "以实际文件为准",
      "sha256": "",
      "downloadUrl": "https://github.com/tangyuan-wan/PicMatch/releases/latest",
      "releasePage": "https://github.com/tangyuan-wan/PicMatch/releases/latest",
      "releaseNotes": "首个正式版本：...",
      "mandatory": false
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

## 发布新版本（改一处，全部同步）

打开 `assets/js/posts.js`，按需修改这四部分：

### 1. `POSTS` —— 博客文章

```js
{
  slug: "picmatch-1-1-release",
  title: "PicMatch v1.1 发布：...",
  date: "2026-12-31",
  tags: ["版本发布", "PicMatch"],
  toolId: "picmatch",      // 选填：关联下载模块，文章右侧会自动显示下载卡片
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
- `downloadUrl` / `releasePage`：建议指向 GitHub Release 中可直接下载的文件地址，如 `https://github.com/tangyuan-wan/PicMatch/releases/download/v1.1.0/PicMatch-1.1.0-win64.exe`
- `releaseNotes`：本次更新说明
- `mandatory`：是否强制更新

### 3. `GUIDES` —— 使用说明

通过 `toolId` 关联工具，包含 `title`、`intro`、`steps`、`tips`、`faq`。

### 4. `SITE` —— 站点身份

| 字段 | 当前值 | 说明 |
| --- | --- | --- |
| `title` | 代码与日常 | 站名、页头、RSS 频道标题 |
| `subtitle` | 开发随笔 · 工具下载 · 版本发布 | 导航副标题 |
| `author` / `githubUsername` | `tangyuan-wan` | 署名与 GitHub 地址 |
| `siteUrl` | `https://tangyuan-wan.github.io` | 自动派生，绑定自定义域名后自动切换 |
| `email` | 空（选填） | 填写后关于页出现邮件按钮 |

改完后运行一次，所有派生文件同步刷新：

```bash
node scripts/generate-feeds.js
```

会同时更新 `feed.xml`、`sitemap.xml`、`robots.txt`、`api/update.json` 与 `api/update/<id>.json`。配色集中在 `assets/css/style.css` 顶部的 `:root` 变量，改 `--accent` 可一键换主色。

## 本地预览与上线

直接双击 `index.html`，或运行 `python -m http.server 8000` 后访问 `http://localhost:8000`。

站点已部署在 `tangyuan-wan/tangyuan-wan.github.io`，仓库 **Settings → Pages** 已开启 `main` / `/ (root)`。把改好的文件提交到 `main` 分支后 Pages 会自动重建，通常 1～2 分钟内生效。

## 绑定自定义域名（可选）

1. 执行 `node scripts/configure.js --domain blog.example.com`，让 RSS / Sitemap / canonical / 更新 API 同步指向新域名。
2. 在仓库根目录新建 `CNAME` 文件，内容为你的域名。
3. 在域名 DNS 管理处添加 CNAME 记录，指向 `tangyuan-wan.github.io`。
4. 回到 GitHub Pages 设置勾选 **Enforce HTTPS**。
