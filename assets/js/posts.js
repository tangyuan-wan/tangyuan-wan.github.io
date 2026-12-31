/* ============================================================
   站点配置与内容 —— 博客文章、工具安装包、使用说明都在这里维护
   改完运行：node scripts/generate-feeds.js（同步 RSS / Sitemap / 更新 API）
   ============================================================ */

window.SITE = {
  /* ★ 站点身份：改 githubUsername / author / email 即可，其余自动派生 */
  title: "代码与日常",
  subtitle: "开发随笔 · 工具下载 · 版本发布",
  description: "tangyuan-wan 的个人博客：记录桌面工具开发、版本发布与使用说明，并提供安装包下载和软件自动更新接口。",
  author: "tangyuan-wan",
  githubUsername: "tangyuan-wan",      // GitHub 用户名，决定主页、仓库与站点地址
  customDomain: "",                    // 绑定自定义域名时填写，如 "blog.example.com"
  email: "",                           // 选填
  since: 2026,
  notice: "所有安装包均由本站直接托管，无广告、无捆绑，可放心下载。",
  about: "你好，我是 tangyuan-wan。这里主要记录桌面工具的开发过程、版本发布日志和一些使用心得；「下载」模块集中提供各工具的稳定版安装包与图文使用说明。\n\n如果你正在维护基于本站发布的软件，可以直接读取「更新 API」获取最新版本信息，实现启动时自动检查更新。\n\n站点由纯 HTML / CSS / JavaScript 构建，托管在 GitHub Pages，没有构建步骤，也没有跟踪脚本。",
  skills: ["C++", "Slint", "Windows 桌面", "CMake", "GitHub Pages", "本地工具"]
};

/* 自动派生，无需手动修改；订阅文件、页面与 API 共用同一份配置 */
window.SITE.github = "https://github.com/" + window.SITE.githubUsername;
window.SITE.siteUrl = window.SITE.customDomain
  ? "https://" + window.SITE.customDomain
  : "https://" + window.SITE.githubUsername + ".github.io";
window.SITE.repo = window.SITE.githubUsername + ".github.io";

/* 博客文章（Markdown 格式；正文含反引号或 ${ 时需转义） */
window.POSTS = [
  {
    slug: "picmatch-1-0-release",
    title: "PicMatch v1.0 发布：本地图片查重与相似图整理",
    date: "2026-12-28",
    tags: ["版本发布", "PicMatch"],
    toolId: "picmatch",
    excerpt: "第一版正式打包发布。扫描文件夹、分组预览相似图片、确认后再清理，全程只在本地运行。",
    content: `## 这个版本做了什么

PicMatch 是一个纯本地运行的图片查重工具，用来整理相机、手机和聊天记录里越攒越多的重复照片。

- 扫描指定文件夹，识别**完全重复**与**视觉相似**两类图片
- 按相似程度分组展示，逐组预览后再由你确认处理
- 不上传任何图片，不联网，也没有账号体系

## 为什么做成本地工具

照片往往是最私人的数据，把整个图库交给在线服务总让人不踏实。所以从这个版本开始，PicMatch 的所有计算都在本机完成：先按文件哈希筛出完全相同的图片，再对剩余图片做感知哈希比对，最后把结果交回给人来判断。

## 下载与更新

可以在下方直接下载 Windows 安装包，或到「下载」模块查看文件名、适用系统与校验信息。后续版本会同步发布到更新 API，软件启动时即可检查是否有新版本。

> 第一次使用建议先拿一个小目录试手，熟悉分组和预览方式再处理整个图库。`
  },
  {
    slug: "site-with-update-api",
    title: "把博客、安装包和自动更新接口放在一起",
    date: "2026-12-26",
    tags: ["站点设计", "API"],
    excerpt: "这个站点既是个人博客，也是工具的分发入口：文章记录想法，下载模块交付安装包，API 负责版本同步。",
    content: `## 一个站点，三种用途

以前每次发新版，都要在仓库、Release 页面、博客和聊天群里分别改一遍版本号，很容易漏掉某一处。这次干脆把三件事收拢到同一个站点：

1. **博客**：写开发过程、发布日志与使用心得
2. **下载模块**：集中放安装包、版本信息和使用说明
3. **更新 API**：给软件读取的结构化版本清单

## 单一数据源

工具的版本号、文件名、校验值只维护在 \`assets/js/posts.js\` 的 \`TOOLS\` 里。运行一次 \`node scripts/generate-feeds.js\`，页面、RSS、站点地图和 \`/api/update.json\` 会一起刷新，不会出现页面写了新版本、API 还是旧版本的情况。

## 客户端怎么接

软件启动时请求 \`/api/update.json\`，按 \`id\` 找到自己，比较 \`versionCode\` 或语义化版本号；若服务器版本更高，就提示更新并读取 \`downloadUrl\` 下载。细节见「更新 API」页面。`
  },
  {
    slug: "perceptual-hash-notes",
    title: "用感知哈希找相似图片：一点实践笔记",
    date: "2026-12-22",
    tags: ["开发笔记", "算法"],
    excerpt: "完全相同的图片用文件哈希就够了，改过尺寸或压缩过的相似图，需要换个思路。",
    content: `## 两类「重复」

整理图片时遇到的重复其实有两种：

- **字节级重复**：文件内容一模一样，算 MD5 / SHA-256 就能立刻找出来
- **视觉相似**：同一张图被压缩过、改过分辨率、加过水印，文件哈希完全不同，但人眼看是同一张

## 感知哈希的思路

感知哈希不比较原始字节，而是先把图片缩成很小的灰度图，去掉高频细节，再按像素与均值的大小关系生成一串位指纹。两张指纹的汉明距离越小，画面越接近。

实际使用时，可以先用尺寸和长宽比做粗筛，再计算指纹距离；距离阈值不宜设得太激进，否则会把连拍照片误判成同一张。

## 交给人做最后决定

算法只负责把候选图片聚成组，真正删不删由人看完预览后决定。这是 PicMatch 从第一版就定下的底线。`
  },
  {
    slug: "hashverify-release",
    title: "HashVerify 发布：下载完先校验一下文件",
    date: "2026-12-20",
    tags: ["版本发布", "HashVerify"],
    toolId: "hashverify",
    excerpt: "拖入文件即可计算 MD5、SHA-1、SHA-256，和发布页的校验值比对一下，下载是否完整心里有数。",
    content: `## 为什么需要校验

网络波动、镜像缓存或中途中断，都可能让下载到的安装包和服务器上不一致。校验值就像文件的指纹：两边一致，就能确认文件完整、没有被改动。

## 使用方式

下载并打开 HashVerify，把文件拖进窗口，会自动算出 MD5、SHA-1 与 SHA-256，点一下就能复制结果。然后在对应工具的下载页找到 SHA-256 进行比对。

## 关于校验值

后续每个正式安装包都会在 \`TOOLS\` 里补上 \`sha256\` 字段，并同步写进更新 API，软件自动更新时也可以先校验再安装。`
  },
  {
    slug: "zhuanhuan-1-0",
    title: "格式转换助手 v1.0：批量拖进去，选好格式就行",
    date: "2026-12-12",
    tags: ["版本发布", "格式转换助手"],
    toolId: "zhuanhuan",
    excerpt: "把一批文件拖进窗口，选择目标格式和输出目录，一次处理完，不用逐个打开软件。",
    content: `## 适用场景

偶尔转几个文件，打开专业软件太重；一个个手动另存又太慢。格式转换助手做的就是这件小事：批量添加、选目标格式、开始转换。

## 第一版包含

- 拖放或批量选择多个文件
- 指定输出目录，避免覆盖原文件
- 转换完成后显示成功与失败清单

安装与使用步骤见对应的使用说明页。`
  },
  {
    slug: "semver-and-auto-update",
    title: "给桌面软件设计一套简单的自动更新约定",
    date: "2026-12-05",
    tags: ["开发笔记", "API"],
    excerpt: "版本号怎么比、更新包放哪、校验值怎么带，把这几件事约定清楚，自动更新就不再是难题。",
    content: `## 版本号用两套字段

单靠字符串比较版本号很容易出错，比如 \`1.10.0\` 和 \`1.9.0\`。所以更新接口里同时提供：

- \`version\`：给人看的语义化版本，如 \`1.2.0\`
- \`versionCode\`：给程序比较的整数，如 \`120\`，越大越新

客户端只需要比较 \`versionCode\` 即可，简单可靠。

## 更新包与校验

每个工具条目都给出 \`fileName\`、\`size\`、\`sha256\` 和 \`downloadUrl\`。软件下载完成后先算 SHA-256，与接口返回值一致再执行安装；\`mandatory\` 为 \`true\` 时表示强制更新。

## 失败要能兜底

网络请求失败、JSON 解析失败或字段缺失时，都应该静默跳过更新检查，不要影响软件正常启动。`
  }
];

/* 工具与安装包（更新 API 与下载页共用这一份数据） */
window.TOOLS = [
  {
    id: "picmatch",
    name: "PicMatch",
    icon: "image",
    accent: "blue",
    version: "1.0.0",
    versionCode: 100,
    platform: "Windows 10 / 11 · 64 位",
    size: "待上传",
    updated: "2026-12-28",
    tagline: "本地图片查重与相似图整理",
    description: "扫描指定文件夹，找出完全重复和视觉相似的图片，按组预览后由你确认清理。全部在本地完成，不上传任何图片。",
    fileName: "PicMatch-win64.exe",
    downloadUrl: "https://tangyuan-wan.github.io/downloads/PicMatch-win64.exe",
    releasePage: "https://tangyuan-wan.github.io/#/download/picmatch",
    sha256: "",
    fileReady: false,
    releaseNotes: "首个正式版本：支持重复与相似图片分组预览、本地扫描、手动确认清理。",
    mandatory: false,
    highlights: ["纯本地运行", "不上传图片", "分组预览确认"]
  },
  {
    id: "hashverify",
    name: "HashVerify",
    icon: "shield",
    accent: "teal",
    version: "1.0.0",
    versionCode: 100,
    platform: "Windows 10 / 11 · 64 位",
    size: "待上传",
    updated: "2026-12-20",
    tagline: "文件哈希值快速校验",
    description: "拖入文件即可计算 MD5、SHA-1、SHA-256，方便核对下载的安装包是否完整、是否被改动。",
    fileName: "HashVerify-win64.exe",
    downloadUrl: "https://tangyuan-wan.github.io/downloads/HashVerify-win64.exe",
    releasePage: "https://tangyuan-wan.github.io/#/download/hashverify",
    sha256: "",
    fileReady: false,
    releaseNotes: "首个正式版本：支持拖拽计算 MD5 / SHA-1 / SHA-256 与一键复制。",
    mandatory: false,
    highlights: ["拖拽即用", "多种哈希", "一键复制结果"]
  },
  {
    id: "zhuanhuan",
    name: "格式转换助手",
    icon: "convert",
    accent: "orange",
    version: "1.0.0",
    versionCode: 100,
    platform: "Windows 10 / 11 · 64 位",
    size: "待上传",
    updated: "2026-12-12",
    tagline: "常用文件格式批量转换",
    description: "把一批文件拖进窗口，选好目标格式即可批量转换，省去逐个打开软件的麻烦。",
    fileName: "Zhuanhuan-win64.exe",
    downloadUrl: "https://tangyuan-wan.github.io/downloads/Zhuanhuan-win64.exe",
    releasePage: "https://tangyuan-wan.github.io/#/download/zhuanhuan",
    sha256: "",
    fileReady: false,
    releaseNotes: "首个正式版本：支持批量添加文件、指定输出目录与结果清单。",
    mandatory: false,
    highlights: ["批量处理", "拖放操作", "无需额外环境"]
  }
];

/* 使用说明，与工具通过 toolId 关联 */
window.GUIDES = [
  {
    id: "picmatch-guide",
    toolId: "picmatch",
    title: "PicMatch 安装与使用说明",
    updated: "2026-12-28",
    intro: "跟着下面的步骤，三分钟完成安装并找出第一组重复图片。",
    steps: [
      { title: "下载安装包", body: "进入 PicMatch 下载页，点击「立即下载」获取 Windows 安装包；若浏览器提示风险，选择「保留」即可（未签名的本地工具常见提示）。" },
      { title: "安装或解压运行", body: "双击安装包按提示完成安装；如果是压缩包版本，先右键解压，再双击文件夹里的 PicMatch.exe 启动。" },
      { title: "选择图片目录", body: "打开软件后点击「选择文件夹」，选中存放图片的目录，点击「开始扫描」，等待进度条走完。" },
      { title: "核对并清理", body: "结果会按相似程度分组显示。逐组点开预览，确认无误后再勾选删除；删除操作只在你手动确认后执行。" }
    ],
    tips: [
      "首次扫描建议先拿一个小目录试手，熟悉分组和预览方式。",
      "扫描过程只读取本地文件，不会联网上传图片。",
      "如果图片数量很多，可以分批扫描，避免一次载入过慢。"
    ],
    faq: [
      { q: "Windows 提示「Windows 已保护你的电脑」怎么办？", a: "点击「更多信息」→「仍要运行」。这是未购买代码签名证书的独立软件常见提示，确认来源为本仓库即可。" },
      { q: "能找出改过尺寸或压缩过的相似图片吗？", a: "可以，工具通过视觉特征比对相似图；完全一样的图片会优先归为一组。" },
      { q: "会误删我的照片吗？", a: "不会自动删除。所有清理动作都需要你逐组预览并手动确认。" }
    ]
  },
  {
    id: "hashverify-guide",
    toolId: "hashverify",
    title: "HashVerify 安装与使用说明",
    updated: "2026-12-20",
    intro: "下载文件后先校验哈希，确认文件完整无改动。",
    steps: [
      { title: "下载并启动", body: "从下载页获取安装包，双击运行；解压版直接打开 HashVerify.exe。" },
      { title: "拖入要校验的文件", body: "把安装包或任意文件拖到窗口内，软件会自动计算 MD5、SHA-1、SHA-256。" },
      { title: "比对校验值", body: "将计算结果与发布页提供的 SHA-256 对比；完全一致说明文件完整，不一致请重新下载。" }
    ],
    tips: ["校验大文件时可能需要几秒，请等待进度完成。", "点击结果右侧的复制按钮可直接粘贴到聊天或文档。"],
    faq: [
      { q: "SHA-256 在哪里看？", a: "若该版本提供了校验值，会显示在对应工具的下载页；若尚未填写，以仓库 Release 页面说明为准。" }
    ]
  },
  {
    id: "zhuanhuan-guide",
    toolId: "zhuanhuan",
    title: "格式转换助手安装与使用说明",
    updated: "2026-12-12",
    intro: "批量转换常用文件格式，拖进去、选格式、开始转换。",
    steps: [
      { title: "下载并启动", body: "从下载页获取安装包，按提示安装后打开程序。" },
      { title: "添加文件", body: "把需要转换的文件批量拖入窗口，或点击「添加文件」选择多个文件。" },
      { title: "选择目标格式并转换", body: "在下拉框中选择目标格式，指定输出目录，点击「开始转换」等待完成。" }
    ],
    tips: ["转换前建议备份原文件，避免覆盖。", "支持一次性添加多个文件，按顺序批量处理。"],
    faq: [
      { q: "转换后的文件保存在哪里？", a: "默认保存在原文件同目录或你指定的输出目录，可在开始转换前修改。" }
    ]
  }
];
