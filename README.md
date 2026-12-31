# 个人 GitHub Pages 博客

一个零依赖的静态博客：纯 HTML / CSS / JavaScript，不需要 Node、不需要构建、不需要服务器。把代码推送到 GitHub 仓库，开启 Pages 即可访问。

## 特性

- 纯白底 + 高对比强调色（`#1d4ed8`），响应式布局，手机与桌面都好读
- 文章搜索、标签筛选、按年份归档、标签总览
- 文章详情自带目录、阅读进度条、代码一键复制、上下篇导航
- 内置轻量 Markdown 渲染器（标题、列表、表格、引用、代码块、链接）
- 配套 SEO 文件：Open Graph / Twitter Card 标签、canonical、`feed.xml`、`sitemap.xml`、`robots.txt`、自定义 `404.html`
- 站点配置与订阅文件同源生成，不会出现页面和 RSS 对不上的情况
- Hash 路由，任何仓库路径下都能直接运行，无需服务端 rewrite

## 目录结构

```text
.
├── index.html              # 首页骨架
├── 404.html                # 自定义 404 页
├── .nojekyll               # 让 GitHub Pages 跳过 Jekyll 处理
├── .gitignore              # 忽略编辑器与系统文件
├── feed.xml                # RSS 订阅源（脚本生成）
├── sitemap.xml             # 站点地图（脚本生成）
├── robots.txt              # 爬虫规则（脚本生成）
├── assets/
│   ├── css/style.css       # 全部样式与配色变量
│   └── js/
│       ├── posts.js        # ★ 站点配置 + 文章数据（唯一需要常改的文件）
│       └── app.js          # 路由、Markdown 渲染与交互
├── scripts/
│   ├── configure.js        # 一键替换站点身份并同步生成订阅文件
│   └── generate-feeds.js   # 根据 posts.js 重新生成 feed / sitemap / robots
└── README.md
```

## 当前配置

| 配置项 | 当前值 | 影响范围 |
| --- | --- | --- |
| `title` | 代码与日常 | 浏览器标题、首页大标题、RSS 频道标题 |
| `author` | tangyuan-wan | 关于页、页脚版权、SEO author |
| `githubUsername` | `tangyuan-wan` | GitHub 主页、`siteUrl`、`repo`、RSS / Sitemap / canonical 全部链接 |
| `siteUrl` | `https://tangyuan-wan.github.io` | 自动派生，自定义域名后自动切换 |
| `email` | 空（选填） | 填写后关于页显示邮件按钮、RSS 写入 managingEditor |
| `customDomain` | 空 | 绑定自定义域名时填写 |

## 本地预览

直接双击 `index.html` 即可打开；或者在目录下启动任意静态服务：

```bash
python -m http.server 8000
# 浏览器打开 http://localhost:8000
```

## 部署到 GitHub Pages

### 1. 创建仓库

按当前配置，仓库名应为：

```text
tangyuan-wan.github.io
```

如果换成别的仓库名（例如 `my-blog`），访问地址会是 `https://tangyuan-wan.github.io/my-blog/`，本站使用相对路径与 Hash 路由，同样可以正常工作。

### 2. 推送本项目

进入本目录执行：

```bash
git init
git add .
git commit -m "init blog"
git branch -M main
git remote add origin https://github.com/tangyuan-wan/tangyuan-wan.github.io.git
git push -u origin main
```

### 3. 开启 Pages

打开仓库 **Settings → Pages → Build and deployment**：

- Source 选择 **Deploy from a branch**
- Branch 选择 **main**，目录选择 **/ (root)**
- 点击 Save

等 1～2 分钟，页面顶部会显示访问地址。

## 改成你自己的博客

**站点配置与 RSS / Sitemap / robots 共用同一份数据源**（`assets/js/posts.js` 顶部的 `SITE`）。

### 方式一：一键替换身份（推荐）

在本目录执行：

```bash
node scripts/configure.js \
  --username <你的GitHub用户名> \
  --author <你的名字> \
  --title <站点标题> \
  --email <你的邮箱>
```

可选参数：`--subtitle`、`--description`、`--domain <自定义域名>`、`--since <建站年份>`。命令会更新 `posts.js` 并同步重新生成 `feed.xml`、`sitemap.xml`、`robots.txt`；页面标题、OG 标签、404 页和分享链接会在加载时自动读取新配置。

### 方式二：手动编辑

打开 `assets/js/posts.js`：

1. 修改 `SITE` 中的字段；`github`、`siteUrl`、`repo` 会自动由 `githubUsername` 和 `customDomain` 派生，不用手改。
2. 修改 `POSTS` 数组增删文章：每个对象包含 `slug`、`title`、`date`、`tags`、`excerpt`、`content`（Markdown 字符串），`slug` 需唯一。
3. 改完运行 `node scripts/generate-feeds.js`，同步刷新 `feed.xml`、`sitemap.xml`、`robots.txt`。
4. 配色集中在 `assets/css/style.css` 顶部的 `:root` 变量中，改 `--accent` 即可一键换主色调。

> 文章正文写在 JavaScript 模板字符串里时，若包含反引号或 `${`，需要转义为 `\`` 与 `\${`。

## 绑定自定义域名（可选）

1. 执行 `node scripts/configure.js --domain blog.example.com`，让 RSS / Sitemap / canonical 同步指向新域名。
2. 在仓库根目录新建 `CNAME` 文件，内容为你的域名，例如 `blog.example.com`。
3. 在域名 DNS 管理处添加一条 CNAME 记录，指向 `<用户名>.github.io`。
4. 回到 GitHub Pages 设置勾选 **Enforce HTTPS**。

## 常见问题

- **改了内容没生效**：GitHub Pages 有缓存，等待一两分钟并强制刷新（Ctrl+F5）。
- **样式或脚本 404**：确认所有文件都在仓库根目录，且 `.nojekyll` 文件存在。
- **想用 Jekyll / Hugo**：本模板无需它们；若后续需要，可另建分支单独配置。
