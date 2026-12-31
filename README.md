# 工具箱 · 安装包下载与使用说明

一个零依赖的软件分发站：纯 HTML / CSS / JavaScript，不需要构建工具或服务器。集中展示各工具的安装包、版本信息与使用步骤，推送到 GitHub 仓库开启 Pages 即可访问。

线上地址：**https://tangyuan-wan.github.io/**

## 特性

- 首页按卡片展示工具，一眼找到「下载安装包」和「使用说明」
- 每个工具都有独立下载页（文件名、系统要求、更新时间、SHA-256、下载按钮）
- 每个工具都有独立使用说明页（分步操作、使用提示、常见问题）
- 全部安装包列表、使用说明总览、通用安装三步流程与 FAQ
- 纯白底 + 高对比蓝色强调色，卡片层次清晰，响应式适配手机
- 配套 Open Graph / canonical、`feed.xml`（使用说明更新）、`sitemap.xml`、`robots.txt`、自定义 `404.html`

## 目录结构

```text
.
├── index.html              # 首页骨架
├── 404.html                # 自定义 404 页
├── .nojekyll               # 让 GitHub Pages 跳过 Jekyll 处理
├── .gitignore              # 忽略编辑器与系统文件
├── feed.xml                # 使用说明更新订阅（脚本生成）
├── sitemap.xml             # 站点地图（脚本生成）
├── robots.txt              # 爬虫规则（脚本生成）
├── assets/
│   ├── css/style.css       # 全部样式与配色变量
│   └── js/
│       ├── posts.js        # ★ 站点配置 + 工具 + 使用说明（唯一需要常改的文件）
│       └── app.js          # 路由与页面渲染
├── scripts/
│   ├── configure.js        # 一键替换站点身份并同步生成订阅文件
│   └── generate-feeds.js   # 根据 posts.js 重新生成 feed / sitemap / robots
└── README.md
```

## 怎么修改工具与用法

打开 `assets/js/posts.js`，三个部分：

### 1. `SITE` —— 站点身份

| 字段 | 当前值 | 说明 |
| --- | --- | --- |
| `title` | 工具箱 | 站名、页头、RSS 频道标题 |
| `subtitle` | 安装包下载与使用说明 | 导航副标题 |
| `author` / `githubUsername` | `tangyuan-wan` | 署名与 GitHub 地址 |
| `siteUrl` | `https://tangyuan-wan.github.io` | 自动派生，绑定自定义域名后自动切换 |
| `email` | 空（选填） | 填写后关于页出现邮件按钮 |

可用 `node scripts/configure.js --username <用户名> --author <署名> --title <站名>` 一键替换身份。

### 2. `TOOLS` —— 工具与安装包

每个工具一个对象：

```js
{
  id: "picmatch",                    // 唯一标识，用于 #/download/picmatch
  name: "PicMatch",                  // 显示名称
  icon: "image",                     // 可选 image / shield / convert / box
  accent: "blue",                    // 可选 blue / teal / orange
  version: "v1.0",                   // 版本号
  platform: "Windows 10 / 11 · 64 位",
  size: "以实际文件为准",              // 可填具体大小
  updated: "2026-12-28",
  tagline: "一句话简介",
  description: "详细说明",
  fileName: "PicMatch-win64.exe",
  downloadUrl: "https://github.com/tangyuan-wan/PicMatch/releases/latest",
  sha256: "",                        // 填了会在下载页展示校验值
  highlights: ["纯本地运行", "不上传图片"]
}
```

`downloadUrl` 建议指向对应仓库的 **Releases latest** 地址，发布新版本后无需改站点；也可以指向仓库内的安装包路径或网盘链接。

### 3. `GUIDES` —— 使用说明

通过 `toolId` 关联工具，包含 `title`、`intro`、`steps`（步骤数组）、`tips`（提示数组）、`faq`（问答数组）。修改后运行：

```bash
node scripts/generate-feeds.js
```

同步刷新 `feed.xml`、`sitemap.xml`、`robots.txt`；配色集中在 `assets/css/style.css` 顶部的 `:root` 变量，改 `--accent` 可一键换主色。

## 本地预览与上线

直接双击 `index.html`，或运行 `python -m http.server 8000` 后访问 `http://localhost:8000`。

站点已部署在 `tangyuan-wan/tangyuan-wan.github.io`，仓库 **Settings → Pages** 已开启 `main` / `/ (root)`。更新线上内容时，把改好的文件提交到该仓库的 `main` 分支即可，Pages 会自动重建。

## 绑定自定义域名（可选）

1. 执行 `node scripts/configure.js --domain tools.example.com`，让 RSS / Sitemap / canonical 同步指向新域名。
2. 在仓库根目录新建 `CNAME` 文件，内容为你的域名。
3. 在域名 DNS 管理处添加 CNAME 记录，指向 `tangyuan-wan.github.io`。
4. 回到 GitHub Pages 设置勾选 **Enforce HTTPS**。
