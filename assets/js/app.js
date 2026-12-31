(function () {
  "use strict";

  const SITE = window.SITE;
  const TOOLS = window.TOOLS || [];
  const GUIDES = window.GUIDES || [];
  const app = document.getElementById("app");
  const toastEl = document.getElementById("toast");
  let toastTimer = null;

  const ICONS = {
    image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
    convert: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
    download: '<path d="M12 3v12m0 0 4-4m-4 4-4-4M4 17v3h16v-3"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/>',
    arrow: '<path d="M5 12h14m0 0-5-5m5 5-5 5"/>',
    check: '<path d="m5 13 4 4L19 7"/>',
    win: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/>',
    box: '<path d="m12 3 9 5v8l-9 5-9-5V8l9-5Z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
    rss: '<path d="M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16"/><circle cx="5" cy="19" r="1"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'
  };

  function icon(name, size) {
    const s = size || 20;
    return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s +
      '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (ICONS[name] || ICONS.box) + "</svg>";
  }

  function githubIcon(size) {
    return '<svg viewBox="0 0 24 24" width="' + (size || 18) + '" height="' + (size || 18) +
      '" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.1.78-.25.78-.55v-1.94c-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.19-3.08-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.18 1.18a11.05 11.05 0 0 1 5.79 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.58.23 2.75.11 3.04.74.8 1.19 1.83 1.19 3.08 0 4.41-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .3.21.66.79.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/></svg>';
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2000);
  }

  function findTool(id) { return TOOLS.find((t) => t.id === id); }
  function findGuide(id) { return GUIDES.find((g) => g.id === id); }
  function guideForTool(toolId) { return GUIDES.find((g) => g.toolId === toolId); }

  /* ---------- 组件 ---------- */

  function toolCard(tool) {
    const guide = guideForTool(tool.id);
    const highlight = tool.highlights || [];
    return (
      '<article class="tool-card accent-' + escapeHtml(tool.accent || "blue") + '">' +
        '<div class="tool-top">' +
          '<div class="tool-icon">' + icon(tool.icon, 26) + "</div>" +
          '<div><h3 class="tool-name">' + escapeHtml(tool.name) + "</h3>" +
            '<p class="tool-tagline">' + escapeHtml(tool.tagline) + "</p></div>" +
          '<span class="pill pill-' + escapeHtml(tool.accent || "blue") + ' tool-version">' + escapeHtml(tool.version) + "</span>" +
        "</div>" +
        '<p class="tool-desc">' + escapeHtml(tool.description) + "</p>" +
        '<div class="tool-highlights">' + highlight.map((h) => "<span>" + escapeHtml(h) + "</span>").join("") + "</div>" +
        '<div class="tool-meta">' +
          "<span>" + icon("win", 14) + escapeHtml(tool.platform) + "</span>" +
          "<span>" + icon("clock", 14) + escapeHtml(tool.updated) + "</span>" +
        "</div>" +
        '<div class="tool-actions">' +
          '<a class="btn btn-primary btn-sm" href="#/download/' + encodeURIComponent(tool.id) + '">' + icon("download", 16) + "下载安装包</a>" +
          (guide ? '<a class="btn btn-secondary btn-sm" href="#/guide/' + encodeURIComponent(guide.id) + '">' + icon("book", 16) + "使用说明</a>" : "") +
        "</div>" +
      "</article>"
    );
  }

  function faqBlock(items, title) {
    if (!items || !items.length) return "";
    const heading = title === undefined ? "常见问题" : title;
    return (
      (heading ? '<h2 class="faq-title">' + escapeHtml(heading) + "</h2>" : "") +
      '<div class="faq-list">' + items.map((f) =>
        '<details class="faq-item"><summary>' + escapeHtml(f.q) + "</summary><p>" + escapeHtml(f.a) + "</p></details>"
      ).join("") + "</div>"
    );
  }

  function sideDownloadCard(tool, compact) {
    const guide = guideForTool(tool.id);
    const hashRow = tool.sha256
      ? '<div class="hash-box">SHA-256：' + escapeHtml(tool.sha256) + "</div>"
      : "";
    return (
      '<aside class="side-card">' +
        '<div class="safe-head" style="margin-bottom:16px">' +
          '<div class="safe-icon">' + icon(tool.icon, 22) + "</div>" +
          "<div><h2>" + escapeHtml(tool.name) + "</h2><p>" + escapeHtml(tool.version) + " · 安装包下载</p></div>" +
        "</div>" +
        '<dl class="info-list">' +
          '<div class="info-row"><dt>文件名</dt><dd>' + escapeHtml(tool.fileName) + "</dd></div>" +
          '<div class="info-row"><dt>适用系统</dt><dd>' + escapeHtml(tool.platform) + "</dd></div>" +
          '<div class="info-row"><dt>文件大小</dt><dd>' + escapeHtml(tool.size) + "</dd></div>" +
          '<div class="info-row"><dt>更新时间</dt><dd>' + escapeHtml(tool.updated) + "</dd></div>" +
        "</dl>" +
        hashRow +
        '<a class="btn btn-primary btn-block" href="' + escapeHtml(tool.downloadUrl) + '" target="_blank" rel="noopener noreferrer">' +
          icon("download", 18) + "立即下载安装包</a>" +
        (guide ? '<a class="btn btn-secondary btn-block" style="margin-top:10px" href="#/guide/' + encodeURIComponent(guide.id) + '">' +
          icon("book", 16) + "查看使用说明</a>" : "") +
        '<p class="side-note">下载后若浏览器或系统提示安全警告，选择「保留 / 仍要运行」即可；不确定时可用 HashVerify 校验文件。</p>' +
      "</aside>"
    );
  }

  function breadcrumb(items) {
    return '<nav class="breadcrumb" aria-label="面包屑">' +
      '<a href="#/">首页</a>' + items.map((it) =>
        '<span>/</span>' + (it.href ? '<a href="' + it.href + '">' + escapeHtml(it.label) + "</a>" : "<span>" + escapeHtml(it.label) + "</span>")
      ).join("") + "</nav>";
  }

  /* ---------- 视图 ---------- */

  function homeView() {
    const latest = TOOLS.slice().sort((a, b) => b.updated.localeCompare(a.updated))[0];
    const commonFaq = [
      { q: "下载后打不开，Windows 提示安全警告怎么办？", a: "点击「更多信息」→「仍要运行」。独立开发者发布的未签名程序常会出现此提示，确认来源为本仓库即可。" },
      { q: "安装包需要联网或配置环境吗？", a: "不需要。下载后直接安装或解压运行，所有工具都在本地完成处理，不上传你的文件。" },
      { q: "怎么确认下载的文件没有被改动？", a: "若页面提供了 SHA-256 校验值，可用 HashVerify 计算后比对；不一致请重新下载。" }
    ];

    return (
      '<section class="hero"><div class="wrap hero-grid">' +
        '<div class="hero-copy">' +
          '<span class="eyebrow"><span class="eyebrow-dot"></span>Windows 桌面工具 · 免费下载</span>' +
          '<h1>下载安装包，<br><span class="accent">照着说明直接用</span></h1>' +
          '<p class="hero-lead">这里集中提供各工具的稳定版安装包与配套使用步骤。选好工具、下载、按步骤操作，不需要配置开发环境。</p>' +
          '<div class="hero-actions">' +
            '<a class="btn btn-primary" href="#/download">' + icon("download", 18) + "浏览全部安装包</a>" +
            '<a class="btn btn-secondary" href="#/guides">' + icon("book", 18) + "查看使用说明</a>" +
          "</div>" +
          '<div class="hero-stats">' +
            '<div class="hero-stat"><strong>' + TOOLS.length + "</strong><span>可用工具</span></div>" +
            '<div class="hero-stat"><strong>' + GUIDES.length + "</strong><span>使用说明</span></div>" +
            '<div class="hero-stat"><strong>' + (latest ? latest.updated : "—") + "</strong><span>最近更新</span></div>" +
          "</div>" +
        "</div>" +
        '<div class="safe-card">' +
          '<div class="safe-head">' +
            '<div class="safe-icon">' + icon("shield", 22) + "</div>" +
            "<div><h2>放心下载</h2><p>简单、干净、无附加安装</p></div>" +
          "</div>" +
          '<ul class="safe-list">' +
            '<li><span class="safe-check">' + icon("check", 13) + "</span><span>安装包直接来自作者 GitHub 仓库</span></li>" +
            '<li><span class="safe-check">' + icon("check", 13) + "</span><span>无广告、无捆绑、无后台常驻</span></li>" +
            '<li><span class="safe-check">' + icon("check", 13) + "</span><span>本地运行，文件不上传云端</span></li>" +
            '<li><span class="safe-check">' + icon("check", 13) + "</span><span>每个工具都配有图文使用步骤</span></li>" +
          "</ul>" +
          '<div class="safe-foot">' + icon("info", 14) + "<span>" + escapeHtml(SITE.notice) + "</span></div>" +
        "</div>" +
      "</div></section>" +

      '<section class="section"><div class="wrap">' +
        '<div class="section-head"><div><h2>全部工具</h2><p>选择需要的工具，下载安装包或查看使用方法</p></div>' +
          '<a class="section-link" href="#/download">查看下载列表 →</a></div>' +
        '<div class="tool-grid">' + TOOLS.map(toolCard).join("") + "</div>" +
      "</div></section>" +

      '<section class="section section-alt"><div class="wrap">' +
        '<div class="section-head"><div><h2>三步开始使用</h2><p>第一次下载也不会迷路</p></div></div>' +
        '<div class="steps-grid">' +
          '<div class="step-card"><div class="step-num">1</div><h3>下载安装包</h3><p>进入对应工具的下载页，点击「立即下载」获取 Windows 安装包。</p></div>' +
          '<div class="step-card"><div class="step-num">2</div><h3>安装或解压运行</h3><p>双击按提示安装；若下载的是压缩包，先解压再双击 exe 文件启动。</p></div>' +
          '<div class="step-card"><div class="step-num">3</div><h3>按说明操作</h3><p>打开「使用说明」照着步骤操作，遇到问题可先看常见问题。</p></div>' +
        "</div>" +
      "</div></section>" +

      '<section class="section"><div class="wrap" style="max-width:800px">' +
        '<div class="section-head"><div><h2>常见问题</h2><p>下载与使用前值得先了解</p></div></div>' +
        faqBlock(commonFaq, "") +
      "</div></section>"
    );
  }

  function downloadsView() {
    return (
      '<div class="wrap">' +
        '<div class="page-head">' + breadcrumb([{ label: "安装包下载" }]) +
          "<h1>安装包下载</h1><p>点击工具进入下载页，可查看文件名、适配系统与校验信息。</p></div>" +
        '<div class="download-list">' + TOOLS.map((t) =>
          '<div class="download-row">' +
            '<div class="download-name"><div class="tool-icon" style="flex-basis:44px;width:44px;height:44px;border-radius:12px;display:inline-flex;align-items:center;justify-content:center">' +
              icon(t.icon, 22) + "</div><div>" +
              '<div style="font-weight:750;font-size:16px">' + escapeHtml(t.name) + ' <span class="pill pill-' + escapeHtml(t.accent) + '">' + escapeHtml(t.version) + "</span></div>" +
              '<div class="download-file">' + escapeHtml(t.fileName) + " · " + escapeHtml(t.platform) + "</div></div></div>" +
            '<span class="download-date">更新于 ' + escapeHtml(t.updated) + "</span>" +
            '<a class="btn btn-primary btn-sm" href="#/download/' + encodeURIComponent(t.id) + '">' + icon("download", 16) + "下载页</a>" +
          "</div>"
        ).join("") + "</div>" +
      "</div>"
    );
  }

  function downloadDetailView(id) {
    const tool = findTool(id);
    if (!tool) return notFoundView();
    const commonFaq = [
      { q: "系统提示「Windows 已保护你的电脑」怎么办？", a: "点击「更多信息」→「仍要运行」。确认文件来自本仓库即可。" },
      { q: "下载的文件不完整怎么办？", a: "删除后重新下载；若页面有 SHA-256，可用 HashVerify 比对校验值。" }
    ];
    return (
      '<div class="wrap">' +
        '<div class="page-head">' + breadcrumb([{ label: "安装包下载", href: "#/download" }, { label: tool.name }]) +
          "<h1>" + escapeHtml(tool.name) + " 安装包</h1><p>" + escapeHtml(tool.tagline) + "</p></div>" +
        '<div class="detail-grid">' +
          '<div class="detail-main">' +
            '<h2 class="faq-title" style="margin-top:0">关于这个工具</h2>' +
            '<p style="color:var(--muted);margin:0 0 20px">' + escapeHtml(tool.description) + "</p>" +
            '<div class="tool-highlights">' + (tool.highlights || []).map((h) => "<span>" + escapeHtml(h) + "</span>").join("") + "</div>" +
            '<h2 class="faq-title" style="margin-top:34px">安装步骤</h2>' +
            '<ol class="guide-steps">' +
              '<li class="guide-step"><span class="guide-step-num">1</span><div><h3>下载安装包</h3><p>点击右侧「立即下载安装包」，保存' + escapeHtml(tool.fileName) + "。</p></div></li>" +
              '<li class="guide-step"><span class="guide-step-num">2</span><div><h3>运行安装程序</h3><p>双击文件，按提示完成安装；若系统弹出安全提示，选择「仍要运行」。</p></div></li>' +
              '<li class="guide-step"><span class="guide-step-num">3</span><div><h3>打开并开始使用</h3><p>从开始菜单或桌面快捷方式打开，参照使用说明操作。</p></div></li>' +
            "</ol>" +
            faqBlock(commonFaq, "下载常见问题") +
          "</div>" +
          sideDownloadCard(tool) +
        "</div>" +
      "</div>"
    );
  }

  function guidesView() {
    return (
      '<div class="wrap">' +
        '<div class="page-head">' + breadcrumb([{ label: "使用说明" }]) +
          "<h1>使用说明</h1><p>每个工具的安装与操作步骤，按顺序照着做即可。</p></div>" +
        '<div class="guide-grid">' + GUIDES.map((g) => {
          const tool = findTool(g.toolId);
          return (
            '<a class="guide-card" href="#/guide/' + encodeURIComponent(g.id) + '">' +
              '<div class="pill pill-' + escapeHtml(tool ? tool.accent : "blue") + '" style="align-self:flex-start">' +
                escapeHtml(tool ? tool.name : "工具") + "</div>" +
              "<h3>" + escapeHtml(g.title) + "</h3>" +
              "<p>" + escapeHtml(g.intro) + "</p>" +
              '<div class="guide-card-foot"><span>共 ' + g.steps.length + " 步 · 更新于 " + escapeHtml(g.updated) +
                "</span><span style=\"color:var(--accent);font-weight:700\">查看 →</span></div>" +
            "</a>"
          );
        }).join("") + "</div>" +
      "</div>"
    );
  }

  function guideDetailView(id) {
    const guide = findGuide(id);
    if (!guide) return notFoundView();
    const tool = findTool(guide.toolId);
    return (
      '<div class="wrap">' +
        '<div class="page-head">' + breadcrumb([{ label: "使用说明", href: "#/guides" }, { label: guide.title }]) +
          "<h1>" + escapeHtml(guide.title) + "</h1><p>" + escapeHtml(guide.intro) + "</p></div>" +
        '<div class="detail-grid">' +
          '<div class="detail-main">' +
            '<h2 class="faq-title" style="margin-top:0">操作步骤</h2>' +
            '<ol class="guide-steps">' + guide.steps.map((s, i) =>
              '<li class="guide-step"><span class="guide-step-num">' + (i + 1) + "</span><div>" +
                "<h3>" + escapeHtml(s.title) + "</h3><p>" + escapeHtml(s.body) + "</p></div></li>"
            ).join("") + "</ol>" +
            (guide.tips && guide.tips.length ? '<div class="tips-box"><h3>使用提示</h3><ul>' +
              guide.tips.map((t) => "<li>" + escapeHtml(t) + "</li>").join("") + "</ul></div>" : "") +
            faqBlock(guide.faq, "常见问题") +
          "</div>" +
          (tool ? sideDownloadCard(tool, true) : "") +
        "</div>" +
      "</div>"
    );
  }

  function aboutView() {
    const paragraphs = SITE.about.split("\n\n").map((p) => "<p>" + escapeHtml(p) + "</p>").join("");
    const emailLink = SITE.email ? '<a class="btn btn-secondary" href="mailto:' + escapeHtml(SITE.email) + '">发邮件</a>' : "";
    return (
      '<div class="wrap">' +
        '<div class="page-head">' + breadcrumb([{ label: "关于" }]) +
          "<h1>关于本站</h1><p>" + escapeHtml(SITE.subtitle) + "</p></div>" +
        '<section class="about-panel">' + paragraphs +
          '<h2 style="margin:0 0 10px;font-size:18px">适用环境</h2>' +
          '<div class="about-tags">' + (SITE.skills || []).map((s) => '<span class="pill pill-blue">' + escapeHtml(s) + "</span>").join("") + "</div>" +
          '<div class="hero-actions">' +
            '<a class="btn btn-primary" href="#/download">' + icon("download", 18) + "去下载</a>" +
            '<a class="btn btn-secondary" href="' + escapeHtml(SITE.github) + '" target="_blank" rel="noopener noreferrer">GitHub ↗</a>' +
            emailLink +
          "</div>" +
        "</section>" +
      "</div>"
    );
  }

  function notFoundView() {
    return (
      '<div class="wrap" style="text-align:center;padding:100px 0">' +
        '<div style="font-size:64px;font-weight:850;color:var(--accent);line-height:1">404</div>' +
        '<h1 style="margin:16px 0 8px">找不到这个页面</h1>' +
        '<p style="color:var(--muted);margin:0 0 24px">链接可能已失效，回到首页看看有哪些工具吧。</p>' +
        '<a class="btn btn-primary" href="#/">返回首页</a>' +
      "</div>"
    );
  }

  /* ---------- 路由与元信息 ---------- */

  function syncMeta(title, description, url) {
    const set = (sel, attr, val) => {
      const el = document.querySelector(sel);
      if (el) el.setAttribute(attr, val);
    };
    set('meta[name="description"]', "content", description);
    set('meta[name="author"]', "content", SITE.author);
    set('meta[property="og:site_name"]', "content", SITE.title);
    set('meta[property="og:title"]', "content", title);
    set('meta[property="og:description"]', "content", description);
    set('meta[property="og:url"]', "content", url);
    set('link[rel="canonical"]', "href", url);
  }

  function setActiveNav(key) {
    document.querySelectorAll("[data-nav]").forEach((el) => {
      el.classList.toggle("active", el.getAttribute("data-nav") === key);
    });
  }

  function render() {
    const hash = decodeURIComponent(location.hash || "#/");
    let title = SITE.title + " · " + SITE.subtitle;
    let description = SITE.description;

    if (hash === "#/" || hash === "" || hash === "#") {
      setActiveNav("home");
      app.innerHTML = homeView();
    } else if (hash === "#/download") {
      setActiveNav("download");
      app.innerHTML = downloadsView();
      title = "安装包下载 · " + SITE.title;
    } else if (hash.startsWith("#/download/")) {
      setActiveNav("download");
      const tool = findTool(hash.slice("#/download/".length));
      app.innerHTML = tool ? downloadDetailView(tool.id) : notFoundView();
      if (tool) { title = tool.name + " 安装包 · " + SITE.title; description = tool.description; }
    } else if (hash === "#/guides") {
      setActiveNav("guides");
      app.innerHTML = guidesView();
      title = "使用说明 · " + SITE.title;
    } else if (hash.startsWith("#/guide/")) {
      setActiveNav("guides");
      const guide = findGuide(hash.slice("#/guide/".length));
      app.innerHTML = guide ? guideDetailView(guide.id) : notFoundView();
      if (guide) { title = guide.title + " · " + SITE.title; description = guide.intro; }
    } else if (hash === "#/about") {
      setActiveNav("about");
      app.innerHTML = aboutView();
      title = "关于 · " + SITE.title;
    } else {
      setActiveNav("");
      app.innerHTML = notFoundView();
      title = "404 · " + SITE.title;
    }

    document.title = title;
    const suffix = (hash && hash !== "#/" && hash !== "#") ? hash : "";
    syncMeta(title, description, SITE.siteUrl + "/" + suffix);
    if (suffix) window.scrollTo({ top: 0, behavior: "instant" });
  }

  app.addEventListener("click", (e) => {
    const copyBtn = e.target.closest("[data-copy-hash]");
    if (copyBtn) {
      const tool = findTool(copyBtn.getAttribute("data-copy-hash"));
      if (tool && tool.sha256) {
        const text = tool.sha256;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(() => toast("校验值已复制"));
        } else toast("请手动选择复制");
      }
    }
  });

  window.addEventListener("hashchange", render);

  /* ---------- 初始化 ---------- */
  document.getElementById("brandTitle").textContent = SITE.title;
  document.getElementById("brandSub").textContent = SITE.subtitle;
  document.getElementById("headerGithub").href = SITE.github;
  document.getElementById("footerGithub").href = SITE.github;
  document.getElementById("footerText").textContent =
    "© " + SITE.since + "–" + new Date().getFullYear() + " " + SITE.author + " · 由 GitHub Pages 驱动";
  render();
})();
