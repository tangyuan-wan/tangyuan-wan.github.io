/* ============================================================
   站点配置与文章数据 —— 只需修改这个文件即可换成你自己的博客
   ============================================================ */

window.SITE = {
  /* ★ 站点身份：改 githubUsername / author / email 即可，其余自动派生 */
  title: "代码与日常",
  subtitle: "记录开发实践、工具与一点点思考。",
  description: "一个基于 GitHub Pages 的极简技术博客，写写 C++、界面设计与效率工具。",
  author: "tangyuan-wan",                      // 署名，可改成你的名字
  githubUsername: "tangyuan-wan",              // GitHub 用户名，决定主页、仓库与站点地址
  customDomain: "",                      // 绑定自定义域名时填写，如 "blog.example.com"
  email: "",                             // 选填；填写后关于页显示邮件按钮、RSS 写入 managingEditor
  since: 2026,
  about: "你好，这里是我的个人博客。平时主要写 C++ 桌面应用、前端界面与效率工具相关的实践笔记，也会记录一些踩过的坑和读书感想。\n\n这个站点由纯 HTML / CSS / JavaScript 构成，没有构建步骤，直接推送到 GitHub 仓库即可通过 GitHub Pages 访问。",
  skills: ["C++", "Slint", "Qt", "JavaScript", "HTML / CSS", "Git", "CMake", "GitHub Actions"]
};

/* 自动派生，无需手动修改；RSS 与页面共用同一份配置 */
window.SITE.github = "https://github.com/" + window.SITE.githubUsername;
window.SITE.siteUrl = window.SITE.customDomain
  ? "https://" + window.SITE.customDomain
  : "https://" + window.SITE.githubUsername + ".github.io";
window.SITE.repo = window.SITE.githubUsername + ".github.io";

window.POSTS = [
  {
    slug: "picmatch-cpp-slint",
    title: "用 C++ 与 Slint 打造本地图片查重工具",
    date: "2026-12-28",
    tags: ["C++", "Slint", "项目复盘"],
    excerpt: "从需求定义到可执行的桌面程序：为什么选择 C++ 后端加 Slint 前端，以及界面打磨过程中关于白底与对比度的几点取舍。",
    content: `做本地图片查重工具时，我最先确定的不是算法，而是**技术边界**：图片不能上传云端，扫描要快，界面要轻，最终能双击一个 exe 直接跑起来。

## 技术选型

对比了一圈界面方案后，最后定下 C++ 负责扫描与哈希计算，Slint 负责界面：

| 维度 | 选择 | 理由 |
| --- | --- | --- |
| 文件扫描 | C++17 + std::filesystem | 遍历十万级文件没有 GC 停顿 |
| 图像解码 | 轻量解码库 | 只要缩略图，不需要完整像素 |
| 界面层 | Slint | 声明式语法、原生渲染、易打包 |
| 打包 | 静态链接 + 单 exe | 用户无需安装运行时 |

> 一个经验：桌面工具的用户体验，往往取决于「启动快不快」和「界面有没有多余的东西」。

## 目录扫描的结构

把扫描拆成生产者和消费者两头，UI 线程永远只接收进度事件：

\`\`\`cpp
struct ScanTask {
    std::filesystem::path root;
    std::vector<std::filesystem::path> files;
};

void collect_files(const std::filesystem::path& root,
                   std::vector<std::filesystem::path>& out) {
    for (auto& entry : std::filesystem::recursive_directory_iterator(root)) {
        if (!entry.is_regular_file()) continue;
        auto ext = entry.path().extension().string();
        if (ext == ".jpg" || ext == ".png" || ext == ".webp") {
            out.push_back(entry.path());
        }
    }
}
\`\`\`

## 界面上的三个决定

1. **统一白底**：不用深色侧边栏，也不用大面积渐变，让图片本身成为视觉焦点。
2. **高对比强调色**：主操作按钮用饱和的蓝色，次要操作保持中性灰，层级一眼可辨。
3. **结果按相似度分组**：重复组之间留足空白，避免把用户淹没在密集缩略图里。

## 下一步

先把「扫描 → 分组 → 预览 → 删除确认」这条主链路走通，再考虑感知哈希与相似图匹配。完整代码会随版本迭代继续整理。`
  },
  {
    slug: "perceptual-hash-intro",
    title: "感知哈希入门：如何找出「看起来一样」的图片",
    date: "2026-12-15",
    tags: ["C++", "算法", "图像处理"],
    excerpt: "MD5 只能找出字节完全相同的文件，而尺寸改过、压缩过的重复图片需要另一种办法。聊聊 dHash 与汉明距离。",
    content: `字节级哈希（MD5 / SHA-256）判断的是「文件是否一模一样」，但只要有人把图片另存为 JPEG、改了分辨率或者加了水印，哈希就完全不同了。这时需要的是**感知哈希**。

## 基本思路

感知哈希不比较像素本身，而是提取图片的「视觉指纹」：

1. 缩放到很小，例如 9×8 像素，抹掉细节差异；
2. 转为灰度，只保留亮度信息；
3. 比较相邻像素的明暗，得到一串比特；
4. 用汉明距离衡量两张指纹的差异。

## dHash 示例

\`\`\`cpp
uint64_t dhash(const GrayImage& img) {
    uint64_t hash = 0;
    for (int y = 0; y < 8; ++y) {
        for (int x = 0; x < 8; ++x) {
            bool brighter = img.at(x, y) > img.at(x + 1, y);
            hash = (hash << 1) | (brighter ? 1ULL : 0ULL);
        }
    }
    return hash;
}

int hamming(uint64_t a, uint64_t b) {
    return __builtin_popcountll(a ^ b);
}
\`\`\`

通常汉明距离 ≤ 5 可以认为是近似重复，≤ 10 属于「可能相似」，具体阈值要结合图库内容调。

## 工程上的注意点

- **先做精确哈希去重**：字节相同的图片直接归组，省掉大量解码开销；
- **按文件大小预筛**：尺寸差距过大的两张图基本不必算感知哈希；
- **加一层确认**：自动判定只用来分组，删除操作始终交给人来确认。

> 算法负责缩小范围，最终决定权要留给用户。`
  },
  {
    slug: "github-pages-start",
    title: "GitHub Pages 建站指南：从零到上线只要五分钟",
    date: "2026-11-30",
    tags: ["GitHub", "教程", "静态站点"],
    excerpt: "不需要服务器、不需要域名、不需要构建工具。建一个仓库、推一次代码，就能拥有一个可以长期维护的个人博客。",
    content: `GitHub Pages 适合放文档、作品集和个人博客：免费、稳定、和代码仓库共用一套版本管理流程。

## 三种常见方式

1. **纯静态 HTML**：零依赖，推送即生效，最适合轻量博客；
2. **Jekyll**：GitHub 原生支持，适合习惯 Liquid 模板的人；
3. **Hugo / Hexo + Actions**：构建灵活，但多一层 CI 配置。

这个站点选的是第一种，原因是**十年后打开仓库依然能看懂**。

## 上线步骤

\`\`\`bash
git init
git add .
git commit -m "init blog"
git branch -M main
git remote add origin https://github.com/<用户名>/<用户名>.github.io.git
git push -u origin main
\`\`\`

然后进入仓库 **Settings → Pages → Build and deployment**，Source 选择 \`Deploy from a branch\`，分支选 \`main\`、目录选 \`/ (root)\`，保存即可。

## 几个容易踩的坑

- 仓库名如果是 \`用户名.github.io\`，访问地址就是 \`https://用户名.github.io\`；其他仓库名会带一层路径后缀，站内链接要用相对路径。
- 根目录放一个空的 \`.nojekyll\` 文件，避免 Jekyll 处理以 \`_\` 开头的目录。
- 修改后如果没刷新，多半是浏览器缓存，强刷或等一两分钟再试。

## 自定义域名

在仓库根目录添加 \`CNAME\` 文件，内容写你的域名；再到域名服务商添加一条指向 \`用户名.github.io\` 的 CNAME 记录。勾选 Pages 设置里的 Enforce HTTPS 就能自动签发证书。`
  },
  {
    slug: "slint-white-ui",
    title: "Slint 界面笔记：让白底界面不显得单调",
    date: "2026-11-12",
    tags: ["Slint", "UI 设计", "C++"],
    excerpt: "统一白色背景不代表「什么都没有」。用 1px 分隔线、留白节奏和单一强调色，就能做出清晰的层次感。",
    content: `很多人一听「白底」就担心界面太素。其实白底最容易做出干净、专业的观感，关键是别把层次感全押在阴影和渐变上。

## 三个可复用的手段

### 1. 用边框代替阴影

\`\`\`slint
export component Card inherits Rectangle {
    background: #ffffff;
    border-width: 1px;
    border-color: #e5e7eb;
    border-radius: 10px;
}
\`\`\`

在浅色背景上，1px 的冷灰边框比模糊阴影更利落，也更容易在高分屏上保持锐利。

### 2. 严格限制强调色

整个界面只保留**一种**强调色（比如 \`#1d4ed8\`），并且只出现在主按钮、当前选中态和链接上。其他状态用不同深浅的中性灰表达。

### 3. 留白要有节奏

- 模块之间：32–48px
- 卡片内部：16–24px
- 图标与文字：8–10px

间距一旦成体系，界面自然就「整齐」了。

## 对比度自查

正文用 \`#111827\` 配白底，对比度约 17:1；次级文字用 \`#4b5563\`，依然超过 WCAG AA 标准。**不要为了柔和把说明文字调得太浅**，尤其在冬季的强光屏幕下。`
  },
  {
    slug: "markdown-cheatsheet",
    title: "写给开发者的 Markdown 写作备忘",
    date: "2026-10-20",
    tags: ["Markdown", "写作", "工具"],
    excerpt: "一张够用的语法速查表，外加几条让技术文章更好读的写作习惯。",
    content: `Markdown 的好处在写技术文章时尤其明显：不打断思路，纯文本可 diff，任何编辑器都能打开。

## 常用语法

- \`#\` 到 \`####\` 标题，一篇文章通常只用两三级
- \`**加粗**\`、\`*斜体*\`、\`\`行内代码\`\`
- \`- \` 无序列表，\`1. \` 有序列表
- \`> \` 引用，适合放提示或结论
- 三个反引号包住代码块，并标注语言

\`\`\`\`markdown
> 提示：代码块标注语言名，编辑器才会高亮。

\`\`\`cpp
int main() { return 0; }
\`\`\`
\`\`\`\`

## 让文章更好读的几个习惯

1. **开头先给结论**：读者首先想知道「这篇解决什么问题」。
2. **一段只讲一件事**：技术文章里，超过 5 行的段落就该考虑拆分。
3. **代码要能直接跑**：示例里不要留省略号，除非明确说明是伪代码。
4. **配一张图或一张表**：对比信息用表格呈现，比三段文字更省脑力。

---

写作和写代码一样，先求能跑通，再慢慢重构。`
  },
  {
    slug: "developer-toolkit-2026",
    title: "2026 年我常用的效率工具清单",
    date: "2026-09-08",
    tags: ["工具", "效率", "随笔"],
    excerpt: "不追求工具最多，只留下真正每天都会打开的那几个：编辑器、终端、版本控制与笔记。",
    content: `每隔一段时间就会重新安装一遍开发环境，顺手清点一下哪些工具真的留了下来。

## 留下来的

| 类别 | 工具 | 留下来的理由 |
| --- | --- | --- |
| 编辑器 | VS Code / CLion | 轻量改动与 C++ 大型工程各用一个 |
| 终端 | Windows Terminal | 多标签、字体清晰、启动快 |
| 版本控制 | Git + GitHub | 代码与博客都用同一套流程 |
| 笔记 | Markdown 纯文本 | 不绑定平台，随时可迁移 |

## 删掉的

- 需要登录才能用的「效率 App」：启动成本比收益高；
- 功能复杂但每周只用一次的工具：用脚本或系统自带功能替代；
- 同步配置太重的多设备方案：反而增加了维护负担。

> 工具的价值不在功能数量，而在**打开它的那一秒你是否还愿意用**。

## 一条原则

新工具先进「试用清单」用两周，两周后没有自然打开过，就卸掉。`
  }
];
