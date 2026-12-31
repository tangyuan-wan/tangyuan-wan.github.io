(function () {
  "use strict";

  const SITE = window.SITE;
  const POSTS = window.POSTS.slice().sort((a, b) => b.date.localeCompare(a.date));
  const app = document.getElementById("app");
  const progress = document.getElementById("readProgress");
  const toastEl = document.getElementById("toast");

  let searchQuery = "";
  let activeTag = "";
  let toastTimer = null;

  /* ---------- 工具函数 ---------- */

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2000);
  }

  function readingMinutes(post) {
    const text = (post.title + " " + post.excerpt + " " + post.content).replace(/\s+/g, "");
    return Math.max(1, Math.round(text.length / 350));
  }

  function allTags() {
    const map = new Map();
    POSTS.forEach((p) => {
      (p.tags || []).forEach((t) => map.set(t, (map.get(t) || 0) + 1));
    });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }

  function formatDate(dateStr) {
    const [y, m, d] = dateStr.split("-");
    return y + "." + m + "." + d;
  }

  function slugify(text) {
    return "h-" + String(text).toLowerCase().replace(/[^\w\u4e00-\u9fa5]+/g, "-").replace(/^-|-$/g, "");
  }

  /* ---------- 轻量 Markdown 渲染 ---------- */

  function inline(text) {
    const placeholders = [];
    let out = escapeHtml(text);

    out = out.replace(/`([^`]+)`/g, (_, code) => {
      const i = placeholders.length;
      placeholders.push("<code>" + code + "</code>");
      return "\u0000" + i + "\u0000";
    });

    out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
      const safeUrl = /^(https?:|mailto:|#|\/)/i.test(url) ? url : "#";
      const i = placeholders.length;
      placeholders.push('<a href="' + escapeHtml(safeUrl) + '" target="_blank" rel="noopener noreferrer">' + label + "</a>");
      return "\u0000" + i + "\u0000";
    });

    out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
    out = out.replace(/\u0000(\d+)\u0000/g, (_, i) => placeholders[Number(i)]);
    return out;
  }

  function parseMarkdown(md) {
    const lines = String(md || "").replace(/\r\n/g, "\n").split("\n");
    const toc = [];
    const chunks = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      if (!line.trim()) { i++; continue; }

      // 代码块
      const fence = line.match(/^(`{3,})\s*([\w-]*)\s*$/);
      if (fence) {
        const marker = fence[1];
        const lang = fence[2] || "text";
        const codeLines = [];
        i++;
        while (i < lines.length && !new RegExp("^" + marker + "\\s*$").test(lines[i])) {
          codeLines.push(lines[i]);
          i++;
        }
        i++; // 跳过结束围栏
        const code = codeLines.join("\n");
        chunks.push(
          '<div class="code-block"><div class="code-head"><span>' + escapeHtml(lang) +
          '</span><button class="copy-btn" type="button" data-copy>' +
          '复制</button></div><pre><code>' + escapeHtml(code) + "</code></pre></div>"
        );
        continue;
      }

      // 标题
      const heading = line.match(/^(#{2,4})\s+(.+)$/);
      if (heading) {
        const level = heading[1].length;
        const raw = heading[2].trim();
        const id = slugify(raw);
        if (level <= 3) toc.push({ level, text: raw, id });
        chunks.push("<h" + level + ' id="' + escapeHtml(id) + '">' + inline(raw) + "</h" + level + ">");
        i++;
        continue;
      }

      // 分割线
      if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
        chunks.push("<hr>");
        i++;
        continue;
      }

      // 引用
      if (/^>\s?/.test(line)) {
        const quote = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) {
          quote.push(lines[i].replace(/^>\s?/, ""));
          i++;
        }
        chunks.push("<blockquote><p>" + inline(quote.join(" ")) + "</p></blockquote>");
        continue;
      }

      // 表格
      if (line.includes("|") && i + 1 < lines.length && /^\|?[\s:|-]+\|?$/.test(lines[i + 1]) && lines[i + 1].includes("-")) {
        const splitRow = (r) => r.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
        const headers = splitRow(line);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].includes("|") && lines[i].trim()) {
          rows.push(splitRow(lines[i]));
          i++;
        }
        let html = "<table><thead><tr>" + headers.map((h) => "<th>" + inline(h) + "</th>").join("") + "</tr></thead><tbody>";
        rows.forEach((r) => {
          html += "<tr>" + headers.map((_, idx) => "<td>" + inline(r[idx] || "") + "</td>").join("") + "</tr>";
        });
        chunks.push(html + "</tbody></table>");
        continue;
      }

      // 列表
      const ulMatch = line.match(/^[-*+]\s+(.+)$/);
      const olMatch = line.match(/^\d+\.\s+(.+)$/);
      if (ulMatch || olMatch) {
        const ordered = !!olMatch;
        const pattern = ordered ? /^\d+\.\s+(.+)$/ : /^[-*+]\s+(.+)$/;
        const items = [];
        while (i < lines.length) {
          const m = lines[i].match(pattern);
          if (!m) break;
          items.push("<li>" + inline(m[1]) + "</li>");
          i++;
        }
        chunks.push("<" + (ordered ? "ol" : "ul") + ">" + items.join("") + "</" + (ordered ? "ol" : "ul") + ">");
        continue;
      }

      // 段落
      const para = [];
      while (i < lines.length && lines[i].trim() && !/^(#{2,4}\s|`{3,}|>\s?|[-*+]\s|\d+\.\s|(-{3,}|\*{3,}|_{3,})\s*$)/.test(lines[i])) {
        para.push(lines[i].trim());
        i++;
      }
      if (para.length) chunks.push("<p>" + inline(para.join(" ")) + "</p>");
      else i++;
    }

    return { html: chunks.join("\n"), toc };
  }

  /* ---------- 视图组件 ---------- */

  function postListItem(post) {
    const tags = (post.tags || []).map((t) =>
      '<a class="post-tag" href="#/tag/' + encodeURIComponent(t) + '">' + escapeHtml(t) + "</a>"
    ).join("");
    return (
      '<article class="post-item">' +
        '<div class="post-date">' + formatDate(post.date) + "</div>" +
        '<div class="post-body">' +
          '<h2><a href="#/post/' + encodeURIComponent(post.slug) + '">' + escapeHtml(post.title) + "</a></h2>" +
          '<p class="post-excerpt">' + escapeHtml(post.excerpt) + "</p>" +
          '<div class="post-foot">' + tags +
            '<span class="sep">·</span><span>约 ' + readingMinutes(post) + " 分钟</span>" +
            '<a class="read-more" href="#/post/' + encodeURIComponent(post.slug) + '">阅读全文 →</a>' +
          "</div>" +
        "</div>" +
      "</article>"
    );
  }

  function filterPosts(query, tag) {
    const q = (query || "").trim().toLowerCase();
    return POSTS.filter((p) => {
      if (tag && !(p.tags || []).includes(tag)) return false;
      if (!q) return true;
      const hay = [p.title, p.excerpt, p.content, (p.tags || []).join(" ")].join(" ").toLowerCase();
      return hay.includes(q);
    });
  }

  function listView(options) {
    const opts = options || {};
    const tag = opts.tag || "";
    const heading = opts.heading || "";
    const sub = opts.sub || "";

    const chips = allTags();
    const chipsHtml = chips.map(([name, count]) =>
      '<button type="button" class="tag-chip' + (tag === name ? " active" : "") +
      '" data-tag="' + escapeHtml(name) + '">' + escapeHtml(name) + " " + count + "</button>"
    ).join("");

    const initial = filterPosts(searchQuery, tag);
    const hero = opts.hideHero ? "" : (
      '<section class="hero">' +
        '<span class="hero-eyebrow"><span class="hero-dot"></span>GITHUB PAGES · 个人博客</span>' +
        '<h1>' + escapeHtml(SITE.title) + "</h1>" +
        "<p>" + escapeHtml(SITE.subtitle) + "</p>" +
        '<div class="hero-meta">' +
          "<span><strong>" + POSTS.length + "</strong> 篇文章</span>" +
          "<span><strong>" + chips.length + "</strong> 个标签</span>" +
          "<span>始于 <strong>" + SITE.since + "</strong></span>" +
          '<div class="hero-links">' +
            '<a class="btn-outline" href="' + escapeHtml(SITE.github) + '" target="_blank" rel="noopener noreferrer">GitHub ↗</a>' +
            '<a class="btn-outline" href="feed.xml" target="_blank" rel="noopener noreferrer">RSS</a>' +
          "</div>" +
        "</div>" +
      "</section>"
    );

    const headBlock = heading ? (
      '<div class="page-head"><h1>' + escapeHtml(heading) + "</h1><p>" + escapeHtml(sub) + "</p></div>"
    ) : "";

    return (
      hero + headBlock +
      '<section class="toolbar">' +
        '<div class="search-row">' +
          '<div class="search-box">' +
            '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
            '<input id="searchInput" type="search" placeholder="搜索标题、正文或标签…" value="' + escapeHtml(searchQuery) + '" aria-label="搜索文章">' +
            '<button class="search-clear' + (searchQuery ? " show" : "") + '" id="searchClear" type="button" aria-label="清空搜索">×</button>' +
          "</div>" +
          '<span class="result-count" id="resultCount">' + initial.length + " 篇结果</span>" +
        "</div>" +
        '<div class="tag-filter" id="tagFilter">' +
          '<button type="button" class="tag-chip' + (!tag ? " active" : "") + '" data-tag="">全部</button>' +
          chipsHtml +
        "</div>" +
      "</section>" +
      '<section class="post-list" id="postList">' + renderList(initial) + "</section>"
    );
  }

  function renderList(list) {
    if (!list.length) {
      return '<div class="empty-state"><strong>没有找到匹配的文章</strong>换个关键词，或清除筛选条件试试。<br><button type="button" data-reset>重置筛选</button></div>';
    }
    return list.map(postListItem).join("");
  }

  function articleView(slug) {
    const idx = POSTS.findIndex((p) => p.slug === slug);
    if (idx === -1) return notFoundView();
    const post = POSTS[idx];
    const parsed = parseMarkdown(post.content);
    const prev = POSTS[idx - 1];
    const next = POSTS[idx + 1];

    const tocHtml = parsed.toc.length ? (
      '<nav class="article-toc" aria-label="本文目录"><div class="article-toc-title">目录</div><ol>' +
      parsed.toc.map((t) => '<li><a href="#' + escapeHtml(t.id) + '" data-scroll="' + escapeHtml(t.id) + '">' + escapeHtml(t.text) + "</a></li>").join("") +
      "</ol></nav>"
    ) : "";

    const tags = (post.tags || []).map((t) =>
      '<a class="post-tag" href="#/tag/' + encodeURIComponent(t) + '">' + escapeHtml(t) + "</a>"
    ).join("");

    const navHtml = (prev || next) ? (
      '<nav class="article-nav">' +
        (prev ? '<a href="#/post/' + encodeURIComponent(prev.slug) + '"><span class="nav-label">← 上一篇</span><span class="nav-title">' + escapeHtml(prev.title) + "</span></a>" : "<span></span>") +
        (next ? '<a class="next" href="#/post/' + encodeURIComponent(next.slug) + '"><span class="nav-label">下一篇 →</span><span class="nav-title">' + escapeHtml(next.title) + "</span></a>" : "<span></span>") +
      "</nav>"
    ) : "";

    return (
      '<div class="article">' +
        '<a class="back-link" href="#/">← 返回文章列表</a>' +
        '<header class="article-header">' +
          "<h1>" + escapeHtml(post.title) + "</h1>" +
          '<div class="article-meta">' +
            "<span>" + formatDate(post.date) + "</span><span>·</span>" +
            "<span>约 " + readingMinutes(post) + " 分钟阅读</span><span>·</span>" + tags +
          "</div>" +
        "</header>" +
        tocHtml +
        '<div class="markdown">' + parsed.html + "</div>" +
        '<div class="article-actions">' +
          '<button class="btn-outline" type="button" data-share>复制文章链接</button>' +
          '<a class="btn-outline" href="' + escapeHtml(SITE.github) + '" target="_blank" rel="noopener noreferrer">在 GitHub 查看源码 ↗</a>' +
        "</div>" +
        navHtml +
      "</div>"
    );
  }

  function archiveView() {
    const groups = new Map();
    POSTS.forEach((p) => {
      const y = p.date.slice(0, 4);
      if (!groups.has(y)) groups.set(y, []);
      groups.get(y).push(p);
    });
    const years = Array.from(groups.keys()).sort((a, b) => b.localeCompare(a));
    const body = years.map((y) => {
      const items = groups.get(y);
      return (
        '<section class="year-group"><h2 class="year-title">' + y + "<span>" + items.length + " 篇</span></h2>" +
        '<ul class="archive-list">' + items.map((p) =>
          '<li><time>' + p.date.slice(5) + '</time><a href="#/post/' + encodeURIComponent(p.slug) + '">' + escapeHtml(p.title) + "</a></li>"
        ).join("") + "</ul></section>"
      );
    }).join("");

    return '<div class="page-head"><h1>归档</h1><p>按时间回看写过的 ' + POSTS.length + " 篇文章。</p></div>" + body;
  }

  function tagsView() {
    const cards = allTags().map(([name, count]) =>
      '<a class="tag-card" href="#/tag/' + encodeURIComponent(name) + '">' +
        '<div class="tag-card-name"># ' + escapeHtml(name) + "</div>" +
        '<div class="tag-card-count">' + count + " 篇文章</div>" +
      "</a>"
    ).join("");
    return '<div class="page-head"><h1>标签</h1><p>按主题浏览，共 ' + allTags().length + " 个标签。</p></div>" +
      '<div class="tag-grid">' + cards + "</div>";
  }

  function aboutView() {
    const paragraphs = SITE.about.split("\n\n").map((p) => "<p>" + inline(p) + "</p>").join("");
    const skills = (SITE.skills || []).map((s) => '<span class="post-tag">' + escapeHtml(s) + "</span>").join("");
    const emailLink = SITE.email
      ? '<a class="btn-outline" href="mailto:' + escapeHtml(SITE.email) + '">发邮件</a>'
      : "";
    return (
      '<div class="page-head"><h1>关于我</h1><p>' + escapeHtml(SITE.author) + "</p></div>" +
      '<section class="about-card"><h2>你好</h2>' + paragraphs +
        '<h2 style="margin-top:24px">常用技术栈</h2><div class="about-skills">' + skills + "</div>" +
        '<div class="about-links">' +
          '<a class="btn-outline" href="' + escapeHtml(SITE.github) + '" target="_blank" rel="noopener noreferrer">GitHub ↗</a>' +
          emailLink +
          '<a class="btn-outline" href="feed.xml" target="_blank" rel="noopener noreferrer">RSS 订阅</a>' +
        "</div>" +
      "</section>"
    );
  }

  function notFoundView() {
    return '<div class="empty-state"><strong>页面不存在</strong>这个链接可能已经失效。<br><a class="btn-outline" style="display:inline-block;margin-top:16px" href="#/">回到首页</a></div>';
  }

  /* ---------- 路由 ---------- */

  function setActiveNav(key) {
    document.querySelectorAll("[data-nav]").forEach((el) => {
      el.classList.toggle("active", el.getAttribute("data-nav") === key);
    });
  }

  function updateProgress() {
    if (progress) progress.style.width = "0%";
  }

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

  function render() {
    const hash = decodeURIComponent(location.hash || "#/");
    let title = SITE.title;
    let currentPost = null;

    if (hash === "#/" || hash === "" || hash === "#") {
      setActiveNav("home");
      app.innerHTML = listView({ hideHero: false });
    } else if (hash.startsWith("#/post/")) {
      setActiveNav("home");
      const slug = hash.slice("#/post/".length);
      currentPost = POSTS.find((p) => p.slug === slug) || null;
      app.innerHTML = articleView(slug);
      title = (currentPost ? currentPost.title + " · " : "") + SITE.title;
      updateProgress();
    } else if (hash.startsWith("#/tag/")) {
      setActiveNav("home");
      const tag = hash.slice("#/tag/".length);
      activeTag = tag;
      app.innerHTML = listView({ hideHero: true, tag, heading: "# " + tag, sub: "该标签下的全部文章" });
      title = tag + " · " + SITE.title;
    } else if (hash === "#/archive") {
      setActiveNav("archive");
      app.innerHTML = archiveView();
      title = "归档 · " + SITE.title;
    } else if (hash === "#/tags") {
      setActiveNav("tags");
      app.innerHTML = tagsView();
      title = "标签 · " + SITE.title;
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
    syncMeta(title, currentPost ? currentPost.excerpt : SITE.description, SITE.siteUrl + "/" + suffix);
    if (suffix) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }

  /* ---------- 事件 ---------- */

  function refreshList() {
    const listEl = document.getElementById("postList");
    const countEl = document.getElementById("resultCount");
    if (!listEl) return;
    const list = filterPosts(searchQuery, activeTag);
    listEl.innerHTML = renderList(list);
    if (countEl) countEl.textContent = list.length + " 篇结果";
    const clear = document.getElementById("searchClear");
    if (clear) clear.classList.toggle("show", !!searchQuery);
  }

  function copyText(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => toast(okMsg)).catch(() => fallbackCopy(text, okMsg));
    } else {
      fallbackCopy(text, okMsg);
    }
  }

  function fallbackCopy(text, okMsg) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); toast(okMsg); } catch (e) { toast("复制失败，请手动选择"); }
    document.body.removeChild(ta);
  }

  app.addEventListener("input", (e) => {
    if (e.target.id === "searchInput") {
      searchQuery = e.target.value;
      refreshList();
    }
  });

  app.addEventListener("click", (e) => {
    const scrollLink = e.target.closest("[data-scroll]");
    if (scrollLink) {
      e.preventDefault();
      const target = document.getElementById(scrollLink.getAttribute("data-scroll"));
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    const chip = e.target.closest("[data-tag]");
    if (chip) {
      const tag = chip.getAttribute("data-tag") || "";
      activeTag = tag;
      if (tag) {
        location.hash = "#/tag/" + encodeURIComponent(tag);
      } else {
        if (location.hash.startsWith("#/tag/")) location.hash = "#/";
        else {
          document.querySelectorAll("[data-tag]").forEach((b) => b.classList.toggle("active", b === chip));
          refreshList();
        }
      }
      return;
    }

    if (e.target.closest("[data-reset]")) {
      searchQuery = "";
      activeTag = "";
      const input = document.getElementById("searchInput");
      if (input) input.value = "";
      document.querySelectorAll("[data-tag]").forEach((b) => b.classList.toggle("active", b.getAttribute("data-tag") === ""));
      refreshList();
      return;
    }

    if (e.target.id === "searchClear") {
      searchQuery = "";
      const input = document.getElementById("searchInput");
      if (input) { input.value = ""; input.focus(); }
      refreshList();
      return;
    }

    const copyBtn = e.target.closest("[data-copy]");
    if (copyBtn) {
      const code = copyBtn.closest(".code-block").querySelector("code").textContent;
      copyText(code, "代码已复制");
      return;
    }

    if (e.target.closest("[data-share]")) {
      const slug = (location.hash || "").replace(/^#\/post\//, "");
      copyText(SITE.siteUrl + "/#/post/" + slug, "文章链接已复制");
    }
  });

  window.addEventListener("hashchange", () => {
    if (!(location.hash || "#/").startsWith("#/tag/")) activeTag = "";
    render();
  });

  window.addEventListener("scroll", () => {
    if (!(location.hash || "").startsWith("#/post/")) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = (max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0) + "%";
  }, { passive: true });

  /* ---------- 初始化 ---------- */

  document.getElementById("brandTitle").textContent = SITE.title;
  document.getElementById("headerGithub").href = SITE.github;
  document.getElementById("footerGithub").href = SITE.github;
  document.getElementById("footerText").textContent = "© " + SITE.since + "–" + new Date().getFullYear() + " " + SITE.author + " · 由 GitHub Pages 驱动";
  render();
})();
