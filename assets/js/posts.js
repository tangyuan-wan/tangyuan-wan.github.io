/* ============================================================
   站点配置与内容 —— 博客文章、工具安装包、使用说明都在这里维护
   改完运行：node scripts/generate-feeds.js（同步 RSS / Sitemap / 更新 API）
   ============================================================ */

window.SITE = {
  /* ★ 站点身份：改 githubUsername / author / email 即可，其余自动派生 */
  title: "汤圆的博客",
  subtitle: "",
  description: "汤圆的博客：记录生活里的片段，也放着自己写的小工具、安装包与使用说明。",
  author: "tangyuan-wan",
  githubUsername: "tangyuan-wan",      // GitHub 用户名，决定主页、仓库与站点地址
  customDomain: "",                    // 绑定自定义域名时填写，如 "blog.example.com"
  email: "",                           // 选填
  since: 2026,
  bilibiliUid: "1439138297",           // ★ B 站 UID（空间地址 space.bilibili.com/<UID> 里的数字）：日常从该账号的哔哩哔哩动态同步
  notice: "安装包由本站直接托管，无广告、无捆绑；下载页附带 SHA-256 校验值与按功能分区的使用说明。",
  about: "你好，我是汤圆（tangyuan-wan）。这里是我的日常站点。\n\n「日常」记录我平时发布的动态：视频、图文、转发都会自动收进来，配图和封面一并保留，点一下就能看到原动态。\n\n另外，这里也放着自己写的小工具：简读屋（本地多格式阅读器）、橙橘工具箱（桌面工具集）、Goptic（油价与调价信息）、橙橘哈希校验与 M3U8 转 MP4 转换器，提供安装包、使用说明和自动更新接口。\n\n站点托管在 GitHub Pages，没有构建步骤，也没有跟踪脚本。",
  skills: ["日常记录", "工具分享", "桌面软件", "Android", "HarmonyOS", "GitHub Pages"]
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
    slug: "jianyue-local-reader",
    title: "简读屋：三端共用书库与加密云同步的本地阅读器",
    date: "2026-12-31",
    tags: ["项目", "简读屋"],
    toolId: "jianyue",
    excerpt: "Windows、Android、HarmonyOS 三个端放在同一个仓库里，共用书库格式、加密方案和 WebDAV 云备份。",
    content: `## 为什么要做三端合仓

阅读这件事经常发生在不同设备上：电脑上读 EPUB，通勤时看手机，偶尔也用平板。市面上的阅读器大多各存各的书库，换一台设备就得重新导一遍。

简读屋把 Windows 桌面端、Android 端与 HarmonyOS 端放在同一个仓库里，三端共用同一套书库格式与加密方案，云端备份可以互相拉取。

## 主要能力

- 多格式：TXT、Markdown、HTML、EPUB、PDF、Word（docx）以及其它纯文本，自动识别章节目录
- 阅读体验：11 套内置主题与自定义主题、背景纹理、字体字号行距、书签、进度保存
- 真正按页排版：单页 / 双页并排、左右滑动与手柄翻页、标点避头
- 加密书库：AES-256-GCM 密文存储，云端不留明文
- WebDAV 云同步：先加密、再压缩、最后上传，换设备输入同一口令即可还原

## 关于三端一致

目录统一为 JianYue/，备份包统一为 backup<日期>-<机型>.zip，密文统一为 JYV2，连密文文件名算法都逐字节一致。这样才不会出现「云端有书、另一端拉不回来」的问题。`
  },
  {
    slug: "goptic-oil-prices",
    title: "Goptic：看今日油价、调价窗口，也算清一箱油",
    date: "2026-12-31",
    tags: ["项目", "Goptic"],
    toolId: "goptic",
    excerpt: "HarmonyOS 原生版与 Android 版合仓，油价走势、调价日历与油费计算放在一个应用里。",
    content: `## 做了什么

Goptic 是一个油价与调价信息工具：常驻地区今日油价、下一轮调价窗口、历史走势、调价记录与油费计算器。

HarmonyOS 主版本用 ArkTS / ArkUI 原生实现，Android 版本基于 Capacitor，两个版本共用一个仓库。

## 页面结构

- 油价：常驻地区今日油价、下一轮调价窗口、快捷入口、近期调价
- 走势：走势图、区间均价 / 最高 / 最低、调价记录
- 调价：调价日历、上调 / 下调 / 搁浅筛选、官方公告与折算
- 我的：地区与油品偏好、油费计算器、数据来源说明

## 数据来源与隐私

92/95/98/0# 数据来自查获网「今日油价」网上查询结果，非发改委定价，实际以加油站现场标价为准。地区与油品偏好仅保存在本机；定位当前地区只申请一次模糊定位权限，用于匹配省份，坐标不保存、不上传。`
  },
  {
    slug: "toolbox-version-release",
    title: "橙橘工具箱 v1.0.2.0791：安装包与环境补齐",
    date: "2026-11-29",
    tags: ["版本发布", "橙橘工具箱"],
    toolId: "gongjvxiang",
    excerpt: "纯 Slint 声明式 UI + 原生 C++ 后端，把环境检测、哈希、PDF、打包与常用工具收进一个桌面程序。",
    content: `## 这一版

橙橘工具箱 v1.0.2.0791 提供 Windows 安装包，包含环境检测与一键补齐、哈希校验、PDF / 视频 / 图片处理与打包分发等模块。

界面用 Slint 声明式描述，业务后端全部为 C++（Win32 / BCrypt / WinHTTP / GDI+），软件渲染，不依赖外部 GUI 框架。

## 与构建环境引导器配合

打包功能已经从工具箱搬到构建环境引导器：Python 工程走 PyInstaller，C++ 构建产物核验后打 Inno Setup 安装包，并能自动从源码识别应用名称与版本。

顶部权限胶囊可在「普通」与「管理员」之间一键切换；设置项由橙橘管理器统一管理，显示模式与窗口置顶互不牵连。

## 关于安装包体积

v1.0.2.0791 安装包约 758 MB，超过 GitHub Pages 单文件 100 MB 限制，因此本站暂不提供该安装包的直接托管；使用说明与版本信息已同步。`
  },
  {
    slug: "hashverify-v2-release",
    title: "橙橘哈希校验 V2.0：一次读盘，四算法并行",
    date: "2026-11-30",
    tags: ["版本发布", "HashVerify"],
    toolId: "hashverify",
    excerpt: "拖入文件即可算出 MD5 / SHA1 / SHA256 / SHA512，还能导出带防伪码的校验图做一致性比对。",
    content: `## V2.0 做了什么

橙橘哈希校验是 Windows 桌面端文件哈希校验工具。同一遍流式读取同时喂给 Windows BCrypt 的四个哈希句柄，大文件也不必反复读盘。

产物是单个可直接双击运行的 hash_verify_compare.exe，Slint 与 C/C++ 运行库均静态链接，无需旁挂 DLL，也不依赖显卡。

## 特色功能

- 拖放即校验：把文件拖进窗口立刻开始计算，界面高亮反馈
- 防伪校验图：把哈希结果绘制成带防伪标记的 PNG
- 图与文件比对：拖入此前导出的 PNG，自动核验并给出「一致 / 不一致」结论
- 命令行模式：--hash、--extract、--selftest，方便脚本调用

## 下载与校验

本站已直接托管 V2.0 单文件安装包，下载页提供 SHA-256，可用来核对文件是否完整。`
  },
  {
    slug: "m3u8-to-mp4-converter",
    title: "M3U8 → MP4 转换器：GUI、Web 与命令行三种用法",
    date: "2026-11-26",
    tags: ["项目", "M3U8 转 MP4"],
    toolId: "zhuanhuan",
    excerpt: "C++20 核心负责解析、下载、AES 解密与 FFmpeg 合并，Slint 界面与内置 Web 服务任选其一。",
    content: `## 一个程序，三种运行方式

M3U8 转 MP4 转换器把 HLS 清单解析、多线程下载、AES 解密与 FFmpeg 合并全部收进一个 Windows 程序里。

- 双击 exe 打开 Slint 图形界面
- 命令行传入 m3u8 地址即可批处理，或加 --web 直接启动网页版
- 图形界面里也有「启动 Web 服务」按钮，输入端口后自动打开浏览器

## 已支持的能力

m3u8 链接、本地 .m3u8 / FLV / RTMP；主播放列表自动选最高码率；AES-128 / SAMPLE-AES / SAMPLE-AES-CTR 解密、密钥轮换、data: URI 密钥；4~32 并发下载、失败重试、随时取消与实时进度日志。

## Web 版

单 exe 内置 HTTP 服务与三套网页界面（简洁版 / 增强版 / 经典版），提供 health、analyze、convert、status、cancel、download 等接口，转换完成后可在页面内直接下载 MP4。`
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

工具的版本号、文件名、校验值只维护在 assets/js/posts.js 的 TOOLS 里。运行一次 node scripts/generate-feeds.js，页面、RSS、站点地图和 /api/update.json 会一起刷新，不会出现页面写了新版本、API 还是旧版本的情况。

## 客户端怎么接

软件启动时请求 /api/update.json，按 id 找到自己，比较 versionCode 或语义化版本号；若服务器版本更高，就提示更新并读取 downloadUrl 下载。细节见「更新 API」页面。`
  },
  {
    slug: "semver-and-auto-update",
    title: "给桌面软件设计一套简单的自动更新约定",
    date: "2026-12-05",
    tags: ["开发笔记", "API"],
    excerpt: "版本号怎么比、更新包放哪、校验值怎么带，把这几件事约定清楚，自动更新就不再是难题。",
    content: `## 版本号用两套字段

单靠字符串比较版本号很容易出错，比如 1.10.0 和 1.9.0。所以更新接口里同时提供：

- version：给人看的语义化版本，如 1.0.2.0791
- versionCode：给程序比较的整数，越大越新

客户端只需要比较 versionCode 即可，简单可靠。

## 更新包与校验

每个工具条目都给出 fileName、size、sha256、downloadUrl 和 fileReady。软件只在 fileReady 为 true 时才下载，完成后先算 SHA-256，与接口返回值一致再执行安装；mandatory 为 true 时表示强制更新。

## 失败要能兜底

网络请求失败、JSON 解析失败或字段缺失时，都应该静默跳过更新检查，不要影响软件正常启动。`
  }
];

/* 工具与安装包（更新 API 与下载页共用这一份数据；与 5 个真实项目仓库一一对应） */
window.TOOLS = [
  {
    id: "jianyue",
    name: "简读屋",
    icon: "book",
    accent: "blue",
    version: "待发布",
    versionCode: 0,
    platform: "Windows 10 / 11 · Android · HarmonyOS",
    size: "待上传",
    updated: "2026-12-31",
    tagline: "本地多格式阅读器，三端书库与加密云同步",
    description: "支持 TXT、Markdown、HTML、EPUB、PDF、Word 等格式，智能目录、主题排版、真正按页阅读；AES-256-GCM 加密书库与 WebDAV 云备份，三端互通。",
    fileName: "JianYue-win64.exe",
    downloadUrl: "https://github.com/tangyuan-wan/tangyuan-wan.github.io/releases/download/jianyue-v1.0.0/JianYue-win64.exe",
    releasePage: "https://tangyuan-wan.github.io/#/download/jianyue",
    sha256: "",
    fileReady: false,
    releaseNotes: "Windows / Android / HarmonyOS 三端共用书库格式、JYV2 加密方案与 WebDAV 云同步；安装包待上传。",
    mandatory: false,
    highlights: ["多格式", "真正按页排版", "加密书库", "三端云同步"],
    beta: {
      enabled: true,
      label: "申请鸿蒙邀测",
      url: "",
      note: "鸿蒙版通过华为应用市场邀测分发：点开邀测链接报名，审核通过后应用市场会推送安装。",
      deadline: "",
      group: ""
    }
  },
  {
    id: "gongjvxiang",
    name: "橙橘工具箱",
    icon: "box",
    accent: "orange",
    version: "1.0.2.0800",
    versionCode: 1020800,
    platform: "Windows 10 / 11 · 64 位",
    size: "832.56 MB",
    updated: "2027-01-02",
    tagline: "Slint + C++ 桌面工具集合与构建打包环境",
    description: "纯 Slint 声明式 UI + 原生 C++ 后端，集成环境检测与一键补齐、哈希校验、PDF/视频/图片工具、进程管理与打包分发。",
    fileName: "_1.0.2.0800_setup.exe",
    downloadUrl: "https://github.com/tangyuan-wan/tangyuan-wan.github.io/releases/download/gongjvxiang-v1.0.2.0800/_1.0.2.0800_setup.exe",
    releasePage: "https://tangyuan-wan.github.io/#/download/gongjvxiang",
    sha256: "3fc33c0841c305592cd8d920ccb1d6c71155b4432bfdc29f3a81e179cb2c4e9c",
    fileReady: true,
    releaseNotes: "v1.0.2.0800：更新检查适配平台子接口（Windows 优先 /api/update/gongjvxiang/windows.json）；启动工具与打开浏览器改为后台执行，点击卡片不再卡顿；OpenList 新版支持浏览器初始化引导。",
    mandatory: false,
    highlights: ["原生 Slint", "环境一键补齐", "内置多类工具", "打包分发"]
  },
  {
    id: "goptic",
    name: "Goptic",
    icon: "fuel",
    accent: "teal",
    version: "待发布",
    versionCode: 0,
    platform: "HarmonyOS · Android",
    size: "待上传",
    updated: "2026-12-31",
    tagline: "油价、调价窗口、历史走势与油费计算",
    description: "看各省今日油价、下一轮调价窗口、走势图与调价日历，再用油费计算器算清一箱油的钱；HarmonyOS 原生版与 Android 版合仓。",
    fileName: "Goptic.hap",
    downloadUrl: "https://github.com/tangyuan-wan/tangyuan-wan.github.io/releases/download/goptic-v1.0.0/Goptic.hap",
    releasePage: "https://tangyuan-wan.github.io/#/download/goptic",
    sha256: "",
    fileReady: false,
    releaseNotes: "HarmonyOS / Android 双版本，安装包待上传。",
    mandatory: false,
    highlights: ["今日油价", "调价日历", "走势统计", "油费计算"],
    beta: {
      enabled: true,
      label: "申请鸿蒙邀测",
      url: "",
      note: "鸿蒙版通过华为应用市场邀测分发：点开邀测链接报名，审核通过后应用市场会推送安装。",
      deadline: "",
      group: ""
    }
  },
  {
    id: "hashverify",
    name: "橙橘哈希校验",
    icon: "shield",
    accent: "blue",
    version: "2.0.0",
    versionCode: 200,
    platform: "Windows 10 / 11 · 64 位",
    size: "13.2 MB",
    updated: "2026-11-30",
    tagline: "MD5 / SHA1 / SHA256 / SHA512 一次读盘并行校验",
    description: "拖入文件即可一次算出四种哈希，可导出带防伪码的校验图、与已有校验图做一致性比对，也支持命令行调用。单文件静态链接，免安装。",
    fileName: "hash_verify_compare.exe",
    downloadUrl: "https://github.com/tangyuan-wan/tangyuan-wan.github.io/releases/download/hashverify-v2.0.0/hash_verify_compare.exe",
    releasePage: "https://tangyuan-wan.github.io/#/download/hashverify",
    sha256: "a8721ce9015e8410144f202304a693ec9ef54bd0be3fd1fe4e4ba83f96ca3cc4",
    fileReady: true,
    releaseNotes: "V2.0：四算法并行、防伪校验图、图与文件比对、--hash / --extract / --selftest 命令行。",
    mandatory: false,
    highlights: ["单文件免安装", "四算法并行", "防伪校验图", "命令行"]
  },
  {
    id: "zhuanhuan",
    name: "M3U8 转 MP4 转换器",
    icon: "convert",
    accent: "teal",
    version: "1.0.2.00213",
    versionCode: 10200213,
    platform: "Windows 10 / 11 · 64 位",
    size: "9.1 MB",
    updated: "2026-11-26",
    tagline: "HLS 下载、AES 解密与 FFmpeg 合并，GUI / Web / 命令行三用",
    description: "支持 m3u8 链接、本地 m3u8 / FLV / RTMP，主播放列表自动选最高码率，AES-128 等加密解密，4~32 并发下载，内置三套 Web 界面。",
    fileName: "M3U8-to-MP4-win64.zip",
    downloadUrl: "https://github.com/tangyuan-wan/tangyuan-wan.github.io/releases/download/zhuanhuan-v1.0.2.00213/M3U8-to-MP4-win64.zip",
    releasePage: "https://tangyuan-wan.github.io/#/download/zhuanhuan",
    sha256: "baeea02e98a3d40b635f01f1aba527f04ceb3074dd1e7542da1f79b482f89291",
    fileReady: true,
    releaseNotes: "v1.0.2.00213：GUI、Web 服务与命令行三种模式；压缩包内含主程序与必须同目录的 slint_cpp.dll。",
    mandatory: false,
    highlights: ["AES 解密", "4~32 并发", "内置 Web 版", "REST API"]
  }
];

/* 使用说明，与工具通过 toolId 关联；按功能分区，每个功能写明说明与具体用法 */
window.GUIDES = [
  {
    id: "jianyue-guide",
    toolId: "jianyue",
    title: "简读屋 安装与使用说明",
    intro: "简读屋 Windows / Android / HarmonyOS 三端的导入、阅读排版、加密书库与 WebDAV 云同步完整用法。",
    updated: "2026-12-31",
    sections: [
      {
        id: "import",
        title: "导入书籍与书架管理",
        summary: "把书导入书架，用网格或列表浏览、搜索、分组与批量整理。",
        steps: [
          { title: "导入书籍", body: "点搜索框内的「+」导入，支持一次选择多个文件：TXT（UTF-8 / GBK 自动识别）、Markdown、HTML / HTM / XHTML、EPUB、PDF、Word (.docx) 及其它纯文本。" },
          { title: "切换书架视图", body: "点右上角「◎」视图菜单，可在封面网格与列表之间切换；列数支持自动或手动 2–12 列。" },
          { title: "搜索与排序", body: "在顶部胶囊搜索框按书名或作者搜索；视图菜单里可按最近阅读、书名、作者、导入时间、阅读进度排序，并支持逆序。" },
          { title: "自定义分组", body: "视图菜单的分组方式选「自定义」，在分组对话框输入新分组名或点选已有分组；留空即取消分组，未分组的归入「未分组」。" },
          { title: "右键菜单与批量选择", body: "在封面或列表行右键可执行「选择 / 分组 / 删除 / 查看在文件管理的位置 / 下载」；点搜索框内的框选按钮进入多选，底部胶囊条显示「已选 N 本」，可批量移出书架（不动磁盘文件）。" }
        ],
        tips: ["书架进度保存在 %APPDATA%\\JianYue\\library.json，界面偏好保存在 ui.json。", "旧版二进制 .doc 会提示另存为 docx 后再导入；鸿蒙端另支持无 BOM 的 UTF-16 TXT。"],
        faq: [
          { group: "导入书籍与书架管理", q: "从书架删除会不会把原文件删掉？", a: "不会。「删除」与批量「从书架移除」只移出书架记录，不改动磁盘上的原文件。" },
          { group: "导入书籍与书架管理", q: "EPUB 没有封面怎么办？", a: "有内置封面的会自动提取到 %APPDATA%\\JianYue\\covers\\；没有封面的书按书名哈希生成固定底色的书脊封面。" }
        ]
      },
      {
        id: "reading",
        title: "目录、主题与排版设置",
        summary: "自动识别章节，按需调整主题、字体、行距与分栏，保存阅读进度与书签。",
        steps: [
          { title: "智能目录与章节跳转", body: "自动识别「第 X 章 / 第 X 节 / Chapter N」等标题；EPUB 读取 NCX / OPF 目录，Word 按 Heading1/2/3 样式切章。阅读时打开目录即可跳转章节。" },
          { title: "切换主题与背景", body: "内置 11 套主题，支持编辑自定义主题；可选自动 / 浅色 / 深色三种模式，书库与阅读界面各存一套，另有 8 张背景纹理与调色 / 阅读尺。" },
          { title: "调整字体与段落", body: "设置覆盖书籍字体、字号、字重、行距、段距、首行缩进与 Word 式分栏、页面配色；四组设置面板可分别保存。" },
          { title: "书签与进度", body: "阅读中添加书签，关闭后自动保存进度，下次打开从上次位置继续。" }
        ],
        tips: ["设置面板中名称后带橙色 * 的条目目前仅保存偏好（下次启动恢复），尚未接入实际行为。", "鸿蒙端保留粗体 / 斜体 / 行内代码 / 删除线 / 可点链接，并以 Unicode 轻量渲染行内与块级公式。"],
        faq: [
          { group: "目录、主题与排版设置", q: "为什么有的书目录识别不准？", a: "无标准目录的纯文本依赖章节标题正则识别；EPUB 与 Word 优先使用文件自带的目录或标题样式。" }
        ]
      },
      {
        id: "pagination",
        title: "分页排版与翻页方式",
        summary: "真正按页折行分页，支持单页 / 双页并排、滑动、触控板与手柄翻页。",
        steps: [
          { title: "开启分页阅读", body: "进入「设置 → 行为」，关闭「滚动模式」即为分页阅读。C++ 按列宽折行、按页高分装整行，行不会在页边界被切断，页末自然留白。" },
          { title: "选单页或双页并排", body: "分页模式下在「页面版式」选单页或双页并排（中缝宽度可调）；双页一次翻两页、页码跳 2，窗口缩放会自动重新折行分页。" },
          { title: "点击、滑动与键盘翻页", body: "打开「滑动翻页」后按住正文横向拖动，松手超过 50px 即翻页；触控板双指左右滑、Shift + 滚轮、鼠标横滚累积到 60px 也会翻页。" },
          { title: "调节滚动与翻页手感", body: "「滚动速度」25%–300%、「滚动平滑」0–500ms、「翻页步长」200–1600px 三档可调；关闭「单节滚动」后滚到章末自动进入下一章。" },
          { title: "手柄翻页", body: "开启「手柄翻页」后通过 XInput 轮询：LB / RB 翻页，十字键翻页或切章，A 键添加书签。" }
        ],
        tips: ["「滚动平滑」需在「动画样式」为「平移」时才生效。", "折行带标点避头，「。，！？」等闭合标点不会甩到行首单独占行。"],
        faq: []
      },
      {
        id: "vault",
        title: "加密书库",
        summary: "开启后以 AES-256-GCM 密文存放书籍，本机与云端都不留明文。",
        steps: [
          { title: "开启加密书库", body: "在加密库入口设置口令并开启。加入的书除保留你自己的原文件外，全部以 AES-256-GCM 密文存放在 %APPDATA%\\JianYue\\vault\\<书号>.enc。" },
          { title: "理解主密钥与口令", body: "加密使用一把 256 位随机主密钥，口令只负责把主密钥包起来（PBKDF2 60 万次），并用 Windows DPAPI 保存在本机。" },
          { title: "离线阅读与自动重建", body: "即使原文件被删，也能直接从密文阅读；源文件改动（内容或修改时间变化）会在下次启动或同步时自动重建密文。" }
        ],
        tips: ["云端备份连书名、阅读进度、书签也一起加密成 library.enc，云端不留任何明文。"],
        faq: [
          { group: "加密书库", q: "忘记口令还能找回书吗？", a: "口令用于解开主密钥，本站不保存口令或恢复密钥；请务必妥善保管。" }
        ]
      },
      {
        id: "webdav",
        title: "WebDAV 云同步与多端互通",
        summary: "同一页完成云同步与加密库，三端共用一套书库与备份格式。",
        steps: [
          { title: "进入云库面板", body: "点顶栏「云库」入口，同一页上半部分是「云同步」（连接状态、当前账号、上次同步时间、已连接设备、自动同步间隔与同步按钮），下半部分是「加密库」。" },
          { title: "配置 WebDAV", body: "填入自己的 WebDAV 地址与账号，测试连接后即可同步；桌面端数据目录为 %APPDATA%\\JianYue，安卓端为 /data/data/com.jianyue.reader/files，鸿蒙端为应用沙箱 filesDir。" },
          { title: "执行同步", body: "每次同步按「先加密 → 再压缩 → 最后上传」的顺序执行，云端只保留一个 backup<日期>-<机型>.zip，包内全是 vault/*.enc 与 library.enc，并带同名 .sig 签名文件（RSA-2048 + SHA-256）。" },
          { title: "换设备还原", body: "在另一台设备安装并输入同一口令，即可从云端拉回并解密还原书库。" }
        ],
        tips: ["三端目录统一为 JianYue/，密文统一为 JYV2，密文文件名算法逐字节一致，备份包签名公钥统一为 CNG BCRYPT_RSAPUBLIC_BLOB，因此三端可互相拉取与验签。"],
        faq: [
          { group: "WebDAV 云同步与多端互通", q: "三端本地文件能直接共享吗？", a: "不能。三平台本地数据目录各自独立，共享只发生在你自己填写的 WebDAV 云端。" }
        ]
      }
    ]
  },
  {
    id: "gongjvxiang-guide",
    toolId: "gongjvxiang",
    title: "橙橘工具箱 安装与使用说明",
    intro: "橙橘工具箱与构建环境引导器的环境补齐、内置工具、打包分发与设置管理完整用法。",
    updated: "2026-11-29",
    sections: [
      {
        id: "install",
        title: "安装与启动",
        summary: "Windows 安装包安装后即可启动，窗口为无边框圆角自绘样式。",
        steps: [
          { title: "获取安装包", body: "橙橘工具箱 v1.0.2.0791 安装包约 758 MB，当前超过 GitHub Pages 单文件 100 MB 上限，暂未托管到本站；版本与说明已同步。" },
          { title: "启动主程序", body: "安装完成后启动橙橘工具箱，界面由 Slint 声明式描述、原生 C++ 后端驱动，软件渲染，不依赖外部 GUI 框架。" },
          { title: "窗口操作", body: "无边框圆角窗口（Win11 DWM 圆角 + 自绘 1px 边框），右上角最小化 / 最大化 / 关闭，顶部色带可拖动，四边可缩放。" }
        ],
        tips: ["三个程序（橙橘工具箱、橙橘管理器、构建环境引导器）各有独立入口，设置项由橙橘管理器统一维护。"],
        faq: [
          { group: "安装与启动", q: "为什么下载页显示「安装包待上传」？", a: "v1.0.2.0791 安装包约 758 MB，超过 GitHub Pages 单文件 100 MB 限制，不能直接放入本站 downloads/。" }
        ]
      },
      {
        id: "env",
        title: "构建环境检测与一键补齐",
        summary: "通过构建环境引导器检测 MSVC、Windows SDK、CMake、Ninja、Rust 等缺项并自动安装。",
        steps: [
          { title: "打开引导器", body: "启动 toolbox_slint_bjq.exe（需与 slint_cpp.dll 同目录），左侧导航分「环境 / 打包 / 工具路径 / 运行日志 / 关于」五页，底部 3px 进度条。" },
          { title: "选择层级并检测", body: "在环境页切换「构建 / 运行库 / 打包 / 全部」层级，查看各项安装状态，可单项安装或重装。" },
          { title: "一键安装缺项", body: "点「一键安装缺项」，eb::Boot 负责检测、下载、校验、解压与装完复检；需要管理员权限的项会自动申请 UAC。" },
          { title: "切换权限胶囊", body: "顶部色带的权限胶囊点一下就在「普通」与「管理员」之间切换，两个方向都会重启进程（Windows 不能原地换令牌）。" },
          { title: "镜像加速", body: "在管理器设置中开启「使用国内镜像加速」，GitHub 资源走 config/mirrors.json 的代理；关掉即直连。引导器每 0.8s 轮询设置，改下载源会重建清单再检测一遍。" }
        ],
        tips: ["Slint 的 C++ API 底层是 Rust（经 Corrosion 构建），必须先装 Rust；构建还需要 MSVC 2022 BuildTools + Windows SDK + CMake + Ninja + Git。"],
        faq: [
          { group: "构建环境检测与一键补齐", q: "引导器里为什么没有设置页？", a: "显示模式与下载源都集中在橙橘管理器设置里，一个程序一个开关；引导器「设置」下拉仅提供「管理器设置」入口。" }
        ]
      },
      {
        id: "builtin-tools",
        title: "内置工具与分渠道管理",
        summary: "哈希、PDF、视频、图片、系统、进程等模块按功能组织，常用工具分下载与内置两种渠道。",
        steps: [
          { title: "按功能页面使用", body: "工具箱界面按功能拆分页面：哈希（hash.slint）、PDF（pdf.slint）、视频（video.slint）、系统（system.slint）、进程（ps.slint）、开发工具（dev.slint）等。" },
          { title: "查看工具清单", body: "config/tools.json 维护每项工具及其 channel：有官方直链的工具标记为 download（bin 里不再内置安装包，点用时按官方链接现下现装）；没有直链的标记为 builtin，程序本体随包分发。" },
          { title: "打开环境终端", body: "工具箱「开发工具」页只保留「环境补齐 / 终端」两个标签，可直接打开命令行环境。" }
        ],
        tips: ["打包页已从工具箱移到引导器，工具箱不再保留 pack.slint。"],
        faq: []
      },
      {
        id: "packer",
        title: "打包与分发",
        summary: "在引导器「打包」页将 Python 工程或 C++ 构建产物打成单文件 / 安装包。",
        steps: [
          { title: "进入打包页", body: "打开构建环境引导器，点击左侧导航第 2 项「打包」。" },
          { title: "Python 工程打包", body: "选入口脚本后走 PyInstaller（单文件 / 目录），可再生成 Inno Setup 安装包。" },
          { title: "C++ 产物打包", body: "选择 C++ 构建目录，核验 exe / dll / config 后打 Inno Setup 安装包。" },
          { title: "自动识别名称与版本", body: "名称从源码的 .title( / .setWindowTitle( / APP_NAME 等字面量读取（spec 先解析 Analysis( 找脚本），失败回退入口文件名；版本按 spec 的 version= → 源码 __version__ / APP_VERSION → 名称中的 vX.Y.Z 识别，兜底 1.0.0。C++ 模式读安装模板的 #define AppName / AppVersion。" },
          { title: "路径记忆", body: "入口 / 图标 / 输出目录 / C++ 构建目录保存在 HKCU\\Software\\ChengJu\\SlintToolbox，沿用旧键可继承原有设置。" }
        ],
        tips: ["引导器打包逻辑在 packer/packer.cpp，与 envboot 同层、不链接 Slint；代码库里 native_backend.cpp 的历史 packPython / packCpp 已无 UI 入口。"],
        faq: []
      },
      {
        id: "settings",
        title: "设置与窗口置顶",
        summary: "在橙橘管理器统一管理显示模式、镜像与三个程序的窗口置顶。",
        steps: [
          { title: "打开管理器设置", body: "在引导器「设置」下拉点「管理器设置」，或在橙橘管理器设置页调整。" },
          { title: "调整显示模式", body: "「显示模式」卡片分三行：管理器自身 / 橙橘工具箱 / 构建环境引导器，分别使用 displayMode、toolboxDisplayMode、bxyDisplayMode 三个独立键，互不牵连。" },
          { title: "设置窗口置顶", body: "「窗口置顶」卡片同样三个开关，写入 qtuiTopmost / toolboxTopmost / bxyTopmost（默认 0）。各程序轮询读键并调用 SetWindowPos 应用，几秒内生效。" }
        ],
        tips: ["管理器的事件循环是 RunUntilQuit，Repeated 定时器必须在事件循环跑起来之后经 invoke_from_event_loop 启动，且定时器对象要活过整个循环。"],
        faq: []
      }
    ]
  },
  {
    id: "goptic-guide",
    toolId: "goptic",
    title: "Goptic 安装与使用说明",
    intro: "Goptic 今日油价、历史走势、调价日历、油费计算器与隐私权限说明。",
    updated: "2026-12-31",
    sections: [
      {
        id: "install",
        title: "安装与平台选择",
        summary: "提供 HarmonyOS 原生版与 Android 版，当前安装包待上传。",
        steps: [
          { title: "选择对应版本", body: "HarmonyOS 主版本位于 harmony/ 目录，ArkTS / ArkUI 原生实现；Android 版本位于 android/ 目录，基于 Capacitor（原生工程在 android/android/）。" },
          { title: "安装与启动", body: "本站安装包尚待上传；发布后按对应平台安装 HAP 或 APK 即可打开。" }
        ],
        tips: ["两个版本共用一个仓库，功能结构基本一致。"],
        faq: [
          { group: "安装与平台选择", q: "为什么还没有下载按钮？", a: "当前仓库未提交构建产物，安装包待上传后即可在本站直接下载。" }
        ]
      },
      {
        id: "price",
        title: "油价与调价窗口",
        summary: "常驻地区今日油价、下一轮调价窗口、快捷入口与近期调价。",
        steps: [
          { title: "设置常驻地区与油品", body: "在「我的」页面选择常驻省份与关注油品（92 / 95 / 98 / 0#），偏好仅保存在本机。" },
          { title: "查看今日油价", body: "打开「油价」页即可看到常驻地区今日油价、下一轮调价窗口、快捷入口和近期调价记录。" },
          { title: "定位当前地区", body: "需要按所在省份匹配时，点「定位当前地区」，仅申请一次模糊定位权限，用于匹配省份，不获取确切位置，坐标不保存、不上传。" }
        ],
        tips: ["油价数据来自查获网「今日油价」网上查询结果，非发改委定价；不同站点可能不同，实际以加油站现场标价为准。"],
        faq: [
          { group: "油价与调价窗口", q: "显示的价格和加油站不一致？", a: "数据来自网上查询结果，非发改委定价，各加油站会有差异，请以现场标价为准。" }
        ]
      },
      {
        id: "trend",
        title: "历史走势与调价记录",
        summary: "查看油价走势图、区间均价 / 最高 / 最低和逐次调价明细。",
        steps: [
          { title: "查看走势图", body: "进入「走势」页，查看所选地区与油品的油价走势图。" },
          { title: "区间统计", body: "页面给出区间均价、最高价与最低价，便于判断当前价位。" },
          { title: "翻看调价记录", body: "在同一页查看历史调价记录，对照每次调整幅度。" }
        ],
        tips: [],
        faq: []
      },
      {
        id: "calendar",
        title: "调价日历与公告折算",
        summary: "按上调 / 下调 / 搁浅筛选调价，查看官方公告与折算结果。",
        steps: [
          { title: "打开调价页", body: "进入「调价」页查看调价日历与每次窗口的调价结果。" },
          { title: "筛选类型", body: "可按「上调 / 下调 / 搁浅」筛选，快速定位某一类调整。" },
          { title: "查看公告与折算", body: "点开条目查看发改委成品油价格调整公告及每升折算结果。" }
        ],
        tips: ["数据来源包括查获网今日油价、金投网各省最高零售价与发改委成品油价格调整公告。"],
        faq: []
      },
      {
        id: "calculator",
        title: "油费计算器与隐私",
        summary: "算清一箱油的钱，并说明数据来源与权限边界。",
        steps: [
          { title: "计算油费", body: "在「我的」页打开油费计算器，输入加油量与油价即可得到一箱油的花费。" },
          { title: "查看数据来源说明", body: "「我的」页提供数据来源说明，可核对价格出处与免责声明。" }
        ],
        tips: ["地区、油品等偏好仅保存在本机，不收集手机号、身份证或通讯录。"],
        faq: [
          { group: "油费计算器与隐私", q: "定位权限会上传位置吗？", a: "不会。只申请一次模糊定位用于匹配省份，不获取确切位置，坐标不保存也不上传。" }
        ]
      }
    ]
  },
  {
    id: "hashverify-guide",
    toolId: "hashverify",
    title: "橙橘哈希校验 安装与使用说明",
    intro: "橙橘哈希校验的拖放校验、防伪校验图、图与文件比对以及命令行用法。",
    updated: "2026-11-30",
    sections: [
      {
        id: "install",
        title: "安装与启动",
        summary: "单文件静态链接，免安装、可随意移动，无旁挂 DLL 与 GPU 依赖。",
        steps: [
          { title: "下载并启动", body: "在本站下载 hash_verify_compare.exe（约 13.2 MB），双击即可运行，可移动到任意目录，不需要安装。" },
          { title: "窗口操作", body: "统一深色界面，标题栏与边框同步深色，窗口可自由缩放（最小 940×580）。" }
        ],
        tips: ["Slint 与 C/C++ 运行库均静态链接，导入表只含 Windows 系统 DLL，无 slint_cpp.dll、无 MSVCP140.dll；软件渲染规避无 GPU / 远程桌面 / 锁屏白屏。"],
        faq: [
          { group: "安装与启动", q: "双击没反应或只出现白窗口？", a: "先在命令行运行 hash_verify_compare.exe --selftest . 判断是启动问题还是绘制问题；正常单文件版本不需要任何旁挂 DLL。" }
        ]
      },
      {
        id: "hash",
        title: "拖放校验与复制结果",
        summary: "一次读盘并行算出 MD5 / SHA1 / SHA256 / SHA512，逐条一键复制。",
        steps: [
          { title: "拖入文件", body: "把文件从资源管理器拖进窗口，拖入时界面高亮反馈，松开后立即开始计算。" },
          { title: "或用按钮选择", body: "也可以点「选择文件」选好文件，再点「开始校验」。" },
          { title: "复制单个摘要", body: "每条结果右侧都有一键复制按钮，直接复制该算法的十六进制摘要，可粘贴到下载页的 SHA-256 旁比对。" }
        ],
        tips: ["同一遍流式读取同时喂给 BCrypt 的四个哈希句柄，大文件也不必读四遍；哈希与绘图在后台线程执行，旧任务会自动取消。"],
        faq: [
          { group: "拖放校验与复制结果", q: "拖拽没反应怎么办？", a: "若程序以管理员身份运行，Windows UIPI 可能拦截来自资源管理器的拖放；程序已放行 WM_DROPFILES，仍不行时改用「选择文件」。" }
        ]
      },
      {
        id: "image",
        title: "导出防伪校验图",
        summary: "把哈希结果绘制成带防伪标记的 PNG，便于随安装包一起分发。",
        steps: [
          { title: "导出图片", body: "校验完成后点「导出图片」，生成带防伪码的 PNG 校验图。" },
          { title: "随包分发", body: "把原始 PNG 与安装包一起发给对方，对方用本工具比对即可确认文件一致。" }
        ],
        tips: ["防伪标记仅本工具可识别，不影响观感；请始终传输原始 PNG 文件，不要截图或经微信压缩转发。"],
        faq: [
          { group: "导出防伪校验图", q: "截图或微信转发后的校验图为什么校验不过？", a: "校验图经过重新编码、压缩或截图后防伪信息会被破坏，必须传输原始 PNG。" }
        ]
      },
      {
        id: "compare",
        title: "图与文件一致性比对",
        summary: "拖入此前导出的校验图，自动核验防伪标记并逐项比对哈希。",
        steps: [
          { title: "打开已有校验图", body: "点「对比校验图」选择一张此前导出的 PNG，或直接把校验图拖进窗口。" },
          { title: "查看结论", body: "工具自动核验防伪信息并逐项比对，给出「一致 / 不一致」结论。" }
        ],
        tips: [],
        faq: []
      },
      {
        id: "cli",
        title: "命令行模式",
        summary: "不启动界面，直接输出 UTF-8 结果，方便脚本集成与自检。",
        steps: [
          { title: "计算文件哈希", body: "执行 hash_verify_compare.exe --hash D:\\path\\file.bin，输出四行「算法:十六进制」。" },
          { title: "读取校验图", body: "执行 hash_verify_compare.exe --extract D:\\path\\hash.png，输出从校验图读到的各行哈希。" },
          { title: "自检", body: "执行 hash_verify_compare.exe --selftest .，导出测试图 → 读回 → 比对，成功报告含 PASS 并返回 0，失败含 FAIL 并返回 1。" }
        ],
        tips: [],
        faq: []
      }
    ]
  },
  {
    id: "zhuanhuan-guide",
    toolId: "zhuanhuan",
    title: "M3U8 转 MP4 转换器 安装与使用说明",
    intro: "M3U8 转 MP4 转换器的图形界面、Web 服务与命令行批处理三种用法。",
    updated: "2026-11-26",
    sections: [
      {
        id: "install",
        title: "安装与启动方式",
        summary: "同一个程序提供图形界面、Web 服务与命令行批处理三种用法。",
        steps: [
          { title: "解压并保持同目录", body: "本站压缩包内含 M3U8转MP4-Slint版.exe 与 slint_cpp.dll，两者必须放在同一目录；FFmpeg 按「PATH → 程序目录 → ffmpeg\\bin」顺序自动查找。" },
          { title: "图形界面", body: "双击 M3U8转MP4-Slint版.exe（或 dist\\m3u8mp4.exe）打开中文 Slint 界面。" },
          { title: "命令行批处理", body: "执行 m3u8mp4.exe <m3u8地址或本地文件> [输出.mp4]，无需界面直接转换。" },
          { title: "命令行启动 Web 版", body: "执行 m3u8mp4.exe --web [端口]，直接启动 Web 服务并打开浏览器，默认端口 8765。" }
        ],
        tips: ["需要 FFmpeg 参与合并；若未加入 PATH，放进程序目录或 ffmpeg\\bin 即可被自动找到。"],
        faq: [
          { group: "安装与启动方式", q: "双击提示缺少 slint_cpp.dll？", a: "请确认 exe 与 slint_cpp.dll 在同一目录，解压压缩包时不要只单独取出 exe。" }
        ]
      },
      {
        id: "convert",
        title: "解析信息与下载转换",
        summary: "支持多种源格式，主播放列表自动选最高码率，4~32 并发下载、实时进度与日志。",
        steps: [
          { title: "填入源地址", body: "在界面输入 m3u8 链接，或选择本地 .m3u8 / FLV / RTMP 文件；主播放列表会自动选择最高码率。" },
          { title: "点「解析信息」预检", body: "转换前先查看分片数、总时长与加密方式，多码率清单会显示变体列表。" },
          { title: "设置并发并开始", body: "选择 4~32 并发下载线程，点开始；支持失败重试、随时取消，并实时显示进度与彩色日志。" }
        ],
        tips: [],
        faq: [
          { group: "解析信息与下载转换", q: "转换中途可以取消吗？", a: "可以。GUI、Web 版与命令行均支持随时取消，Web 版还提供 POST /api/cancel 接口。" }
        ]
      },
      {
        id: "aes",
        title: "AES 加密与解密",
        summary: "支持 AES-128、SAMPLE-AES、SAMPLE-AES-CTR、密钥轮换与手动指定密钥。",
        steps: [
          { title: "自动解密", body: "遇到加密清单时按 KEY 标签自动处理 AES-128 / SAMPLE-AES / SAMPLE-AES-CTR，支持密钥轮换与 data: URI 形式的内嵌密钥。" },
          { title: "手动指定密钥与 IV", body: "如果密钥需要单独提供，在界面「高级」栏手动填写密钥与 IV 后再开始转换。" }
        ],
        tips: ["AES-CBC / CTR 由 Windows CNG 实现，零第三方加密依赖。"],
        faq: []
      },
      {
        id: "web",
        title: "内置 Web 版与 REST API",
        summary: "图形界面内嵌「启动 Web 服务」按钮，三套网页界面与完整接口随 exe 一起提供。",
        steps: [
          { title: "在 GUI 内启动", body: "在「Web 服务」区域输入端口（默认 8765）、选择界面（简洁版 / 增强版 / 经典版），可勾选「允许局域网访问 (0.0.0.0)」，点「启动服务」后自动打开浏览器；无终端窗口，关闭该窗口即停止服务。" },
          { title: "切换三套界面", body: "网页右上角「界面」切换栏可在 /（简洁版）、/ui/enhanced（增强版）、/ui/classic（经典版）之间自由切换，三套都支持并发线程选择、解析信息、转换、取消与下载。" },
          { title: "端口占用自动探测", body: "端口被占用时自动向后探测（最多 +90）并回填实际端口。" },
          { title: "页面内下载结果", body: "完成后在页面内直接下载 MP4（/api/download，仅允许 .mp4 / .flv / .ts）。" },
          { title: "调用 REST API", body: "提供 GET /health、POST /api/analyze、POST /api/convert、GET /api/status?since=N、POST /api/cancel、GET /api/download?path=。" }
        ],
        tips: ["状态徽章显示服务 / FFmpeg / AES 解密状态；网页内嵌于 exe，编译期分块生成字符串常量。"],
        faq: []
      }
    ]
  }
];

/* 音乐：站内播放。把音频文件放到 assets/audio/ 后，把路径填进 audio 字段即可启用播放 */
window.MUSIC = [
  {
    id: "haishen-yuanqi",
    title: "海神缘起",
    artist: "湯幻月 / 小义学长",
    album: "斗罗大陆2绝世唐门",
    date: "2021-08-16",
    audio: ""
  },
  {
    id: "haishen-yuanqi-xuanxiu",
    title: "海神缘起·轩秀",
    artist: "鸿雁",
    album: "斗罗大陆4终极斗罗",
    date: "2026-03-07",
    audio: ""
  }
];
