/* ============================================================
   站点配置与数据 —— 安装包、使用说明都在这里维护
   ============================================================ */

window.SITE = {
  /* ★ 站点身份：改 githubUsername / author / email 即可，其余自动派生 */
  title: "工具箱",
  subtitle: "安装包下载与使用说明",
  description: "提供各桌面工具的稳定版安装包、版本信息与图文使用说明，下载后按步骤即可使用。",
  author: "tangyuan-wan",
  githubUsername: "tangyuan-wan",      // GitHub 用户名，决定主页、仓库与站点地址
  customDomain: "",                    // 绑定自定义域名时填写，如 "tools.example.com"
  email: "",                           // 选填
  since: 2026,
  notice: "所有安装包均来自作者仓库，无广告、无捆绑，可放心下载。",
  about: "这里集中存放我整理的桌面工具安装包与配套使用说明，目标是让每个工具都能「下载即用、照着步骤就会」。\n\n每个工具页面都提供安装包信息、校验方式与常见问题；如果安装或使用中遇到问题，可以在 GitHub 仓库提 Issue。",
  skills: ["Windows 10 / 11", "64 位安装包", "免环境配置", "本地运行"]
};

/* 自动派生，无需手动修改；订阅文件与页面共用同一份配置 */
window.SITE.github = "https://github.com/" + window.SITE.githubUsername;
window.SITE.siteUrl = window.SITE.customDomain
  ? "https://" + window.SITE.customDomain
  : "https://" + window.SITE.githubUsername + ".github.io";
window.SITE.repo = window.SITE.githubUsername + ".github.io";

/* 工具与安装包 */
window.TOOLS = [
  {
    id: "picmatch",
    name: "PicMatch",
    icon: "image",
    accent: "blue",
    version: "v1.0",
    platform: "Windows 10 / 11 · 64 位",
    size: "以实际文件为准",
    updated: "2026-12-28",
    tagline: "本地图片查重与相似图整理",
    description: "扫描指定文件夹，找出完全重复和视觉相似的图片，按组预览后由你确认清理。全部在本地完成，不上传任何图片。",
    fileName: "PicMatch-win64.exe",
    downloadUrl: "https://github.com/tangyuan-wan/PicMatch/releases/latest",
    sha256: "",
    highlights: ["纯本地运行", "不上传图片", "分组预览确认"]
  },
  {
    id: "hashverify",
    name: "HashVerify",
    icon: "shield",
    accent: "teal",
    version: "v1.0",
    platform: "Windows 10 / 11 · 64 位",
    size: "以实际文件为准",
    updated: "2026-12-20",
    tagline: "文件哈希值快速校验",
    description: "拖入文件即可计算 MD5、SHA-1、SHA-256，方便核对下载的安装包是否完整、是否被改动。",
    fileName: "HashVerify-win64.exe",
    downloadUrl: "https://github.com/tangyuan-wan/HashVerify/releases/latest",
    sha256: "",
    highlights: ["拖拽即用", "多种哈希", "一键复制结果"]
  },
  {
    id: "zhuanhuan",
    name: "格式转换助手",
    icon: "convert",
    accent: "orange",
    version: "v1.0",
    platform: "Windows 10 / 11 · 64 位",
    size: "以实际文件为准",
    updated: "2026-12-12",
    tagline: "常用文件格式批量转换",
    description: "把一批文件拖进窗口，选好目标格式即可批量转换，省去逐个打开软件的麻烦。",
    fileName: "Zhuanhuan-win64.exe",
    downloadUrl: "https://github.com/tangyuan-wan/zhuanhuan/releases/latest",
    sha256: "",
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

/* 供 RSS / Sitemap 使用的更新条目（由使用说明派生） */
window.POSTS = window.GUIDES.map((g) => {
  const tool = window.TOOLS.find((t) => t.id === g.toolId);
  return {
    slug: g.id,
    title: g.title,
    date: g.updated,
    tags: [tool ? tool.name : "使用说明", "教程"],
    excerpt: g.intro,
    content: g.steps.map((s) => "## " + s.title + "\n\n" + s.body).join("\n\n")
  };
});
