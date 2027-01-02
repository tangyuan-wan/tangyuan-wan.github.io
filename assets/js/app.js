(function () {
  "use strict";

  const SITE = window.SITE;
  const POSTS = (window.POSTS || []).slice().sort((a, b) => b.date.localeCompare(a.date));
  const TOOLS = window.TOOLS || [];
  const GUIDES = window.GUIDES || [];
  const DAILY_DATA = window.DAILY || { mid: "", source: "", updatedAt: "", items: [] };
  const DAILY = (DAILY_DATA.items || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const MUSIC = window.MUSIC || [];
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
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    api: '<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/><path d="M7 12h10m-4-4 4 4-4 4"/>',
    fuel: '<path d="M4 22V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v17"/><path d="M3 22h13"/><path d="M15 9h2a2 2 0 0 1 2 2v6a2 2 0 0 0 4 0v-7l-3-3"/><path d="M7 8h5"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    spark: '<path d="M12 3l2.2 5.6L20 11l-5.8 2.4L12 19l-2.2-5.6L4 11l5.8-2.4L12 3Z"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>'
  };

  function icon(name, size) {
    const s = size || 20;
    return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s +
      '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (ICONS[name] || ICONS.box) + "</svg>";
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

  function findPost(slug) { return POSTS.find((p) => p.slug === slug); }

  /* ---------- 云端数据：后台保存的工具/邀测信息覆盖本地默认值 ---------- */
  function fmtSize(n) {
    const v = Number(n) || 0;
    if (!v) return "";
    if (v >= 1048576) return (v / 1048576).toFixed(1).replace(/\.0$/, "") + " MB";
    if (v >= 1024) return (v / 1024).toFixed(0) + " KB";
    return v + " B";
  }

  function mergeCloudTools(rows) {
    let changed = false;
    (rows || []).forEach((row) => {
      if (!row || !row.id) return;
      const id = String(row.id);
      const sig = JSON.stringify(row);
      let tool = findTool(id);
      if (!tool) {
        tool = {
          id, name: row.name || id, icon: "box", accent: "teal", version: "1.0.0", versionCode: 0,
          platform: "", size: "", updated: row.published_at || "", tagline: row.summary || "",
          description: row.summary || "", fileName: "", downloadUrl: "", releasePage: "#/download/" + id,
          sha256: "", fileReady: false, releaseNotes: "", mandatory: false, highlights: []
        };
        TOOLS.push(tool);
        changed = true;
      } else if (tool.__cloudSig === sig) {
        return;
      }
      tool.__cloudSig = sig;
      if (row.platforms) tool.platforms = row.platforms;
      if (row.name) tool.name = row.name;
      if (row.version) tool.version = row.version;
      if (row.platform) tool.platform = row.platform;
      if (row.summary) tool.tagline = row.summary;
      if (row.notes) tool.releaseNotes = row.notes;
      if (row.download_url) tool.downloadUrl = row.download_url;
      if (row.file_name) tool.fileName = row.file_name;
      if (row.file_size) tool.size = fmtSize(row.file_size) || tool.size;
      if (typeof row.sha256 === "string") tool.sha256 = row.sha256;
      if (typeof row.file_ready === "boolean") tool.fileReady = row.file_ready;
      if (row.published_at) tool.updated = row.published_at;
      tool.beta = {
        enabled: !!row.beta_enabled,
        label: row.beta_label || "申请鸿蒙邀测",
        url: row.beta_url || "",
        note: row.beta_note || "",
        deadline: row.beta_deadline || "",
        group: row.beta_group || ""
      };
      changed = true;
    });
    return changed;
  }

  let cloudToolsLoaded = false;
  function loadCloudTools() {
    if (cloudToolsLoaded) return;
    cloudToolsLoaded = true;
    /* 后端就是 GitHub 仓库：直接读仓库里的数据文件（同源，由后台保存时提交） */
    fetch("assets/data/tools.json?t=" + Date.now())
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((rows) => {
        if (mergeCloudTools(Array.isArray(rows) ? rows : [])) render();
      })
      .catch(() => { /* 数据文件不存在或格式错误时沿用站点默认数据 */ });
  }

  function findTool(id) { return TOOLS.find((t) => t.id === id); }
  function findGuide(id) { return GUIDES.find((g) => g.id === id); }
  function guideForTool(toolId) { return GUIDES.find((g) => g.toolId === toolId); }
  function readMinutes(post) {
    const text = [post.excerpt || "", post.body || "", ((post.sections || []).map((s) => s.desc || "")).join("")].join("");
    return Math.max(1, Math.round(text.length / 320));
  }

  /* ---------- 轻量 Markdown 渲染 ---------- */

  function inlineMd(text) {
    let s = escapeHtml(text);
    s = s.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    return s;
  }

  function renderMarkdown(src) {
    const lines = String(src || "").replace(/\r\n/g, "\n").split("\n");
    const out = [];
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      if (/^```/.test(line)) {
        const code = [];
        i++;
        while (i < lines.length && !/^```/.test(lines[i])) { code.push(lines[i]); i++; }
        i++;
        out.push('<pre class="code-block"><code>' + escapeHtml(code.join("\n")) + "</code></pre>");
        continue;
      }
      if (/^##\s+/.test(line)) { out.push("<h2>" + inlineMd(line.replace(/^##\s+/, "")) + "</h2>"); i++; continue; }
      if (/^###\s+/.test(line)) { out.push("<h3>" + inlineMd(line.replace(/^###\s+/, "")) + "</h3>"); i++; continue; }
      if (/^>\s?/.test(line)) {
        const q = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) { q.push(lines[i].replace(/^>\s?/, "")); i++; }
        out.push("<blockquote><p>" + inlineMd(q.join(" ")) + "</p></blockquote>");
        continue;
      }
      if (/^[-*]\s+/.test(line)) {
        const list = [];
        while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
          list.push("<li>" + inlineMd(lines[i].replace(/^[-*]\s+/, "")) + "</li>");
          i++;
        }
        out.push("<ul>" + list.join("") + "</ul>");
        continue;
      }
      if (/^\d+\.\s+/.test(line)) {
        const list = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
          list.push("<li>" + inlineMd(lines[i].replace(/^\d+\.\s+/, "")) + "</li>");
          i++;
        }
        out.push("<ol>" + list.join("") + "</ol>");
        continue;
      }
      if (!line.trim()) { i++; continue; }
      const para = [];
      while (i < lines.length && lines[i].trim() && !/^(##|###|>|[-*]\s|\d+\.\s|```)/.test(lines[i])) {
        para.push(lines[i]);
        i++;
      }
      out.push("<p>" + inlineMd(para.join(" ")) + "</p>");
    }
    return out.join("\n");
  }

  /* ---------- 组件 ---------- */

  function postCard(post) {
    const tags = (post.tags || []).slice(0, 2).map((t) =>
      '<span class="pill pill-blue">' + escapeHtml(t) + "</span>").join("");
    return (
      '<article class="post-card">' +
        '<div class="post-meta">' + tags +
          '<time datetime="' + escapeHtml(post.date) + '">' + escapeHtml(post.date) + "</time>" +
          "<span>约 " + readMinutes(post) + " 分钟</span>" +
        "</div>" +
        '<h3><a href="#/post/' + encodeURIComponent(post.slug) + '">' + escapeHtml(post.title) + "</a></h3>" +
        '<p class="post-excerpt">' + escapeHtml(post.excerpt) + "</p>" +
        '<a class="post-foot" href="#/post/' + encodeURIComponent(post.slug) + '">阅读全文 ' + icon("arrow", 15) + "</a>" +
      "</article>"
    );
  }

  /* 鸿蒙邀测信息：没有开启或没有内容时返回 null */
  function betaOf(tool) {
    const b = tool && tool.beta;
    if (!b || !b.enabled) return null;
    const url = String(b.url || "").trim();
    return {
      label: String(b.label || "申请鸿蒙邀测").trim() || "申请鸿蒙邀测",
      url: /^https?:\/\//i.test(url) ? url : "",
      note: String(b.note || "").trim(),
      deadline: String(b.deadline || "").trim(),
      group: String(b.group || "").trim()
    };
  }

  function toolCard(tool) {
    const guide = guideForTool(tool.id);
    const beta = betaOf(tool);
    const highlight = tool.highlights || [];
    return (
      '<article class="tool-card accent-' + escapeHtml(tool.accent || "blue") + '">' +
        '<div class="tool-top">' +
          '<div class="tool-icon">' + icon(tool.icon, 26) + "</div>" +
          '<div><h3 class="tool-name">' + escapeHtml(tool.name) + "</h3>" +
            '<p class="tool-tagline">' + escapeHtml(tool.tagline) + "</p></div>" +
          '<span class="pill pill-' + escapeHtml(tool.accent || "blue") + ' tool-version">v' + escapeHtml(tool.version) + "</span>" +
        "</div>" +
        '<p class="tool-desc">' + escapeHtml(tool.description) + "</p>" +
        '<div class="tool-highlights">' + highlight.map((h) => "<span>" + escapeHtml(h) + "</span>").join("") + "</div>" +
        '<div class="tool-meta">' +
          "<span>" + icon("win", 14) + escapeHtml(tool.platform) + "</span>" +
          "<span>" + icon("clock", 14) + escapeHtml(tool.updated) + "</span>" +
        "</div>" +
        '<div class="tool-actions">' +
          '<a class="btn btn-primary btn-sm" href="#/download/' + encodeURIComponent(tool.id) + '">' + icon("download", 16) + "下载安装包</a>" +
          (beta
            ? (beta.url
              ? '<a class="btn btn-beta btn-sm" href="' + escapeHtml(beta.url) + '" target="_blank" rel="noopener noreferrer">' + icon("spark", 16) + escapeHtml(beta.label) + "</a>"
              : '<button class="btn btn-beta btn-sm" type="button" disabled title="邀测链接待补充">' + icon("spark", 16) + escapeHtml(beta.label) + "</button>")
            : "") +
          (guide ? '<a class="btn btn-secondary btn-sm" href="#/guide/' + encodeURIComponent(guide.id) + '">' + icon("book", 16) + "使用说明</a>" : "") +
        "</div>" +
      "</article>"
    );
  }

  /* ---------- 日常（来自哔哩哔哩动态） ---------- */

  function dailyTimeParts(dt) {
    const s = String(dt || "");
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}:\d{2}))?/);
    if (!m) return { md: s, hm: "" };
    return { md: m[2] + "-" + m[3], hm: (m[4] ? m[4] + " · " : "") + m[1] };
  }

  function dailyCardInner(item) {
    const t = dailyTimeParts(item.date);
    const images = (item.images || []).filter(Boolean);
    const cover = item.cover || "";
    const title = item.title || "";
    const content = item.content || "";
    const forward = item.forward || "";
    const link = item.link || "";
    const kind = item.kind || "";
    const titleHtml = title
      ? '<h3 class="daily-title">' + (link
          ? '<a href="' + escapeHtml(link) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(title) + "</a>"
          : escapeHtml(title)) + "</h3>"
      : "";
    const contentHtml = content ? '<p class="daily-text">' + escapeHtml(content) + "</p>" : "";
    const coverHtml = cover
      ? '<a class="daily-cover" href="' + escapeHtml(link || cover) + '" target="_blank" rel="noopener noreferrer">' +
        '<img src="' + escapeHtml(cover) + '" alt="动态封面" loading="lazy" draggable="false" referrerpolicy="no-referrer"></a>'
      : "";
    const imgHtml = images.length
      ? '<div class="daily-images">' + images.map((u) =>
          '<a class="daily-img" href="' + escapeHtml(u) + '" target="_blank" rel="noopener noreferrer">' +
          '<img src="' + escapeHtml(u) + '" alt="日常配图" loading="lazy" draggable="false" referrerpolicy="no-referrer"></a>'
        ).join("") + "</div>"
      : "";
    const forwardHtml = forward ? '<p class="daily-forward">' + escapeHtml(forward) + "</p>" : "";
    const footParts = [];
    if (kind) footParts.push('<span class="daily-kind">' + escapeHtml(kind) + "</span>");
    if (item.meta) footParts.push("<span>" + escapeHtml(item.meta) + "</span>");
    if (link) footParts.push('<a class="daily-link" href="' + escapeHtml(link) + '" target="_blank" rel="noopener noreferrer">查看原动态 ↗</a>');
    const footHtml = footParts.length ? '<div class="daily-foot">' + footParts.join("") + "</div>" : "";
    return (
      '<time class="daily-date"><strong>' + escapeHtml(t.md) + "</strong><span>" + escapeHtml(t.hm) + "</span></time>" +
      '<div class="daily-body">' +
        titleHtml + contentHtml + coverHtml + imgHtml + forwardHtml + footHtml +
      "</div>"
    );
  }

  function dailyItemCard(item) {
    return '<article class="daily-item">' + dailyCardInner(item) + "</article>";
  }

  function dailyList(items) {
    return '<div class="daily-list">' + items.map(dailyItemCard).join("") + "</div>";
  }

  /* 首页「最新日常」：最近一条在最上面，更早的卡片叠在下面，左右拖动切换，首尾循环 */
  function dailyDeck(items) {
    if (!items.length) return dailyEmpty();
    const cards = items.map((item, i) =>
      '<article class="daily-item daily-deck-card" data-deck-index="' + i + '">' + dailyCardInner(item) + "</article>"
    ).join("");
    return (
      '<div class="daily-deck" data-deck>' +
        '<div class="daily-deck-stage" data-deck-stage>' + cards + "</div>" +
      "</div>"
    );
  }

  function dailyEmpty() {
    return (
      '<div class="daily-empty">' +
        '<div class="daily-empty-icon">' + icon("book", 26) + "</div>" +
        "<h3>还没有日常</h3>" +
        "<p>同步后，我发布的动态会出现在这里。</p>" +
      "</div>"
    );
  }

  function dailyView() {
    return (
      '<div class="wrap">' +
        '<div class="page-head">' + breadcrumb([{ label: "日常" }]) +
          "<h1>日常</h1>" +
          "<p>平时发布的视频、图文与转发，都会自动收在这里。</p></div>" +
        (DAILY.length
          ? '<div class="daily-meta">共 ' + DAILY.length + " 条" +
            (DAILY_DATA.updatedAt ? " · 最近同步 " + escapeHtml(DAILY_DATA.updatedAt) : "") +
            "</div>" + dailyList(DAILY)
          : dailyEmpty()) +
        '<div class="hero-actions" style="padding:20px 0 64px">' +
          '<a class="btn btn-secondary" href="#/download">' + icon("download", 16) + "安装包下载</a>" +
          '<a class="btn btn-secondary" href="#/guides">' + icon("book", 16) + "使用说明</a>" +
        "</div>" +
      "</div>"
    );
  }

  let deck = null;

  function layoutDeck(st) {
    if (!st) return;
    const total = st.cards.length;
    st.cards.forEach((card, i) => {
      const off = ((i - st.index) % total + total) % total;
      if (off === 0) {
        card.classList.remove("is-wrapping");
        card.style.transform = "translate3d(0,0,0) rotate(0deg) scale(1)";
        card.style.opacity = "1";
        card.style.pointerEvents = "auto";
      } else {
        const d = Math.min(off, 4);
        card.style.transform = "translate3d(0," + (d * 13) + "px,0) scale(" + (1 - d * 0.026) + ")";
        card.style.opacity = off > 4 ? "0" : "1";
        card.style.pointerEvents = "none";
      }
      card.style.zIndex = String(1000 - off);
      card.classList.toggle("is-active", off === 0);
      card.setAttribute("aria-hidden", off === 0 ? "false" : "true");
    });
    const behind = Math.min(total - 1, 4);
    st.stage.style.height = (st.cards[st.index].offsetHeight + (behind > 0 ? behind * 13 + 10 : 0)) + "px";
  }

  function goDeck(st, index) {
    if (!st) return;
    const total = st.cards.length;
    if (total < 2) { layoutDeck(st); return; }
    const target = ((Math.round(index) % total) + total) % total;
    if (target === st.index) { layoutDeck(st); return; }
    const prev = st.index;
    const leaving = st.cards[prev];
    st.index = target;
    /* 向前切换（含从最后一张绕回第一张）时，刚离开的卡片会沉到牌堆最底，先淡出避免生硬跳位 */
    const movedForward = target === prev + 1 || (prev === total - 1 && target === 0);
    if (movedForward && leaving) {
      if (st.wrapTimer) clearTimeout(st.wrapTimer);
      if (st.wrapCard && st.wrapCard !== leaving) st.wrapCard.classList.remove("is-wrapping");
      leaving.classList.remove("is-wrapping");
      void leaving.offsetWidth;
      leaving.classList.add("is-wrapping");
      st.wrapCard = leaving;
      st.wrapTimer = setTimeout(() => {
        leaving.classList.remove("is-wrapping");
        if (st.wrapCard === leaving) st.wrapCard = null;
        st.wrapTimer = null;
      }, 500);
    }
    layoutDeck(st);
  }

  function initDeck() {
    if (deck && deck.ro) { try { deck.ro.disconnect(); } catch (e) {} }
    const root = document.querySelector("[data-deck]");
    if (!root) { deck = null; return; }
    const stage = root.querySelector("[data-deck-stage]");
    const cards = Array.from(root.querySelectorAll("[data-deck-index]"));
    if (!stage || !cards.length) { deck = null; return; }
    const st = {
      root, stage, cards,
      index: 0, drag: null, suppressClick: false, ro: null
    };
    deck = st;
    layoutDeck(st);

    const remeasure = () => { if (deck === st) layoutDeck(st); };
    cards.forEach((c) => c.querySelectorAll("img").forEach((img) => {
      if (!img.complete) img.addEventListener("load", remeasure, { once: true });
    }));
    if (window.ResizeObserver) {
      st.ro = new ResizeObserver(remeasure);
      cards.forEach((c) => st.ro.observe(c));
    }

    stage.addEventListener("pointerdown", (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      const card = e.target.closest("[data-deck-index]");
      if (!card || Number(card.getAttribute("data-deck-index")) !== st.index) return;
      st.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, active: false, card };
    });

    stage.addEventListener("pointermove", (e) => {
      const d = st.drag;
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      if (!d.active) {
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
        d.active = true;
        try { stage.setPointerCapture(e.pointerId); } catch (err) {}
        root.classList.add("is-dragging");
        d.card.style.transition = "none";
      }
      d.dx = dx;
      const rot = Math.max(-5, Math.min(5, dx / 22));
      d.card.style.transform = "translate3d(" + dx + "px,0,0) rotate(" + rot + "deg)";
    });

    const endDrag = (e) => {
      const d = st.drag;
      if (!d || e.pointerId !== d.id) return;
      st.drag = null;
      if (!d.active) return;
      d.card.style.transition = "";
      root.classList.remove("is-dragging");
      const threshold = Math.min(110, Math.max(56, stage.clientWidth * 0.16));
      let step = 0;
      if (d.dx <= -threshold) step = 1;
      else if (d.dx >= threshold) step = -1;
      if (step) {
        st.suppressClick = true;
        goDeck(st, st.index + step);
      } else {
        if (Math.abs(d.dx) > 6) st.suppressClick = true;
        layoutDeck(st);
      }
      setTimeout(() => { st.suppressClick = false; }, 60);
    };
    stage.addEventListener("pointerup", endDrag);
    stage.addEventListener("pointercancel", endDrag);

    stage.addEventListener("click", (e) => {
      if (st.suppressClick) { e.preventDefault(); e.stopPropagation(); st.suppressClick = false; }
    }, true);
  }

  function sectionsOf(guide) {
    if (!guide) return [];
    if (guide.sections && guide.sections.length) return guide.sections;
    return [{
      name: "操作步骤",
      icon: "book",
      desc: guide.intro || "",
      steps: guide.steps || [],
      tips: guide.tips || []
    }];
  }

  function sectionName(s) { return s.name || s.title || ""; }
  function sectionDesc(s) { return s.desc || s.summary || ""; }

  function collectFaq(guide, sections) {
    const fromSections = (sections || []).reduce((arr, s) => arr.concat(s.faq || []), []);
    if (fromSections.length) return fromSections;
    return (guide && guide.faq) || [];
  }

  function featureNav(sections, prefix) {
    if (!sections.length) return "";
    return (
      '<div class="feature-nav"><span class="feature-nav-label">按功能查看</span>' +
      '<div class="feature-nav-links">' +
        sections.map((s, i) =>
          '<button type="button" class="feature-nav-btn" data-scroll="' + prefix + "-" + i + '">' +
            icon(s.icon || "box", 14) + escapeHtml(sectionName(s)) + "</button>"
        ).join("") +
      "</div></div>"
    );
  }

  function featureSectionsBlock(sections, prefix) {
    return sections.map((s, i) =>
      '<section class="feature-section" id="' + prefix + "-" + i + '">' +
        '<div class="feature-head">' +
          '<span class="feature-icon">' + icon(s.icon || "box", 20) + "</span>" +
          '<div><h3>' + escapeHtml(sectionName(s)) + "</h3><p>" + escapeHtml(sectionDesc(s)) + "</p></div>" +
        "</div>" +
        ((s.steps && s.steps.length)
          ? '<ol class="guide-steps">' + s.steps.map((st, j) =>
              '<li class="guide-step"><span class="guide-step-num">' + (j + 1) + "</span><div>" +
                "<h4>" + escapeHtml(st.title) + "</h4><p>" + escapeHtml(st.body) + "</p></div></li>"
            ).join("") + "</ol>"
          : "") +
        ((s.tips && s.tips.length)
          ? '<div class="tips-box"><h3>使用提示</h3><ul>' +
              s.tips.map((t) => "<li>" + escapeHtml(t) + "</li>").join("") + "</ul></div>"
          : "") +
      "</section>"
    ).join("");
  }

  function faqBlock(items, title) {
    if (!items || !items.length) return "";
    const groups = [];
    items.forEach((f) => {
      const name = f.group || "";
      let g = groups.find((x) => x.name === name);
      if (!g) { g = { name, items: [] }; groups.push(g); }
      g.items.push(f);
    });
    const grouped = groups.length > 1 || (groups.length === 1 && groups[0].name);
    const heading = title === undefined ? "常见问题" : title;
    const body = grouped
      ? groups.map((g) =>
          '<div class="faq-group">' +
            (g.name ? '<h3 class="faq-group-title">' + escapeHtml(g.name) + "</h3>" : "") +
            '<div class="faq-list">' + g.items.map((f) =>
              '<details class="faq-item"><summary>' + escapeHtml(f.q) + "</summary><p>" + escapeHtml(f.a) + "</p></details>"
            ).join("") + "</div>" +
          "</div>"
        ).join("")
      : '<div class="faq-list">' + items.map((f) =>
          '<details class="faq-item"><summary>' + escapeHtml(f.q) + "</summary><p>" + escapeHtml(f.a) + "</p></details>"
        ).join("") + "</div>";
    return (
      (heading ? '<h2 class="faq-title">' + escapeHtml(heading) + "</h2>" : "") + body
    );
  }

  function sideDownloadCard(tool) {
    const guide = guideForTool(tool.id);
    const beta = betaOf(tool);
    const ready = tool.fileReady !== false;
    const betaBtn = beta
      ? (beta.url
        ? '<a class="btn btn-beta btn-block" style="margin-top:10px" href="' + escapeHtml(beta.url) + '" target="_blank" rel="noopener noreferrer">' + icon("spark", 18) + escapeHtml(beta.label) + "</a>"
        : '<button class="btn btn-beta btn-block" style="margin-top:10px" type="button" disabled title="邀测链接待补充">' + icon("spark", 18) + escapeHtml(beta.label) + "</button>")
      : "";
    const betaBox = beta
      ? '<div class="beta-box">' +
          '<div class="beta-head">' + icon("spark", 15) + "<span>鸿蒙版邀测</span>" + (beta.deadline ? '<em>截止 ' + escapeHtml(beta.deadline) + '</em>' : "") + "</div>" +
          (beta.note ? '<p class="beta-note">' + escapeHtml(beta.note) + "</p>" : "") +
          (beta.group ? '<p class="beta-group">' + icon("users", 13) + escapeHtml(beta.group) + "</p>" : "") +
          betaBtn +
        "</div>"
      : "";
    const hashRow = tool.sha256
      ? '<div class="hash-box">SHA-256：' + escapeHtml(tool.sha256) + "</div>"
      : "";
    const downloadBtn = ready
      ? '<a class="btn btn-primary btn-block" href="' + escapeHtml(tool.downloadUrl) + '" target="_blank" rel="noopener noreferrer">' +
        icon("download", 18) + "立即下载安装包</a>"
      : '<button class="btn btn-secondary btn-block" type="button" disabled style="opacity:.65;cursor:not-allowed">' +
        icon("download", 18) + "安装包待上传</button>";
    return (
      '<aside class="side-card">' +
        '<div class="safe-head" style="margin-bottom:16px">' +
          '<div class="safe-icon">' + icon(tool.icon, 22) + "</div>" +
          "<div><h2>" + escapeHtml(tool.name) + "</h2><p>v" + escapeHtml(tool.version) + " · 安装包下载</p></div>" +
        "</div>" +
        '<dl class="info-list">' +
          '<div class="info-row"><dt>文件名</dt><dd>' + escapeHtml(tool.fileName) + "</dd></div>" +
          '<div class="info-row"><dt>适用系统</dt><dd>' + escapeHtml(tool.platform) + "</dd></div>" +
          '<div class="info-row"><dt>文件大小</dt><dd>' + escapeHtml(tool.size) + "</dd></div>" +
          '<div class="info-row"><dt>更新时间</dt><dd>' + escapeHtml(tool.updated) + "</dd></div>" +
          '<div class="info-row"><dt>版本编号</dt><dd>' + escapeHtml(tool.versionCode) + "</dd></div>" +
        "</dl>" +
        hashRow +
        betaBox +
        downloadBtn +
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
    const latestTool = TOOLS.slice().sort((a, b) => b.updated.localeCompare(a.updated))[0];
    const recentDaily = DAILY.slice(0, 5);
    const syncDate = (DAILY_DATA.updatedAt || "").slice(0, 10) || (latestTool ? latestTool.updated : "—");
    return (
      '<section class="hero"><div class="wrap hero-grid">' +
        '<div class="hero-copy">' +
          '<span class="eyebrow"><span class="eyebrow-dot"></span>日常记录 · 工具分享</span>' +
          '<h1>把日常留在这里<br><span class="accent">也把工具交给你</span></h1>' +
          '<p class="hero-lead">这里是我的日常站点：平时发布的动态都会自动收进「日常」，配图和封面一并保留；也顺手放着自己写的小工具，安装包、使用说明和自动更新接口都在这里。</p>' +
          '<div class="hero-actions">' +
            '<a class="btn btn-primary" href="#/daily">' + icon("book", 18) + "逛逛日常</a>" +
            '<a class="btn btn-secondary" href="#/download">' + icon("download", 18) + "下载工具</a>" +
          "</div>" +
          '<div class="hero-stats">' +
            '<div class="hero-stat"><strong>' + DAILY.length + "</strong><span>已同步动态</span></div>" +
            '<div class="hero-stat"><strong>' + TOOLS.length + "</strong><span>可用工具</span></div>" +
            '<div class="hero-stat"><strong>' + syncDate + "</strong><span>最近同步</span></div>" +
          "</div>" +
        "</div>" +
        '<div class="safe-card">' +
          '<div class="safe-head">' +
            '<div class="safe-icon">' + icon("book", 22) + "</div>" +
            "<div><h2>站点里有什么</h2><p>日常 · 工具 · 更新</p></div>" +
          "</div>" +
          '<ul class="safe-list">' +
            '<li><span class="safe-check">' + icon("check", 13) + '</span><span><strong>日常</strong>：平时发布的动态自动收在这里</span></li>' +
            '<li><span class="safe-check">' + icon("check", 13) + '</span><span><strong>工具</strong>：自己写的小工具，附安装包与使用说明</span></li>' +
            '<li><span class="safe-check">' + icon("check", 13) + '</span><span><strong>更新 API</strong>：软件启动时可直接拉取最新版本</span></li>' +
            '<li><span class="safe-check">' + icon("check", 13) + '</span><span>配图和封面保留原图，可跳转查看原动态</span></li>' +
          "</ul>" +
          '<div class="safe-foot">' + icon("info", 14) + "<span>" + escapeHtml(SITE.notice) + "</span></div>" +
        "</div>" +
      "</div></section>" +

      '<section class="section"><div class="wrap">' +
        '<div class="section-head"><div><h2>最新日常</h2><p>最近的一条在最上面，更早的叠在后面</p></div>' +
          '<a class="section-link" href="#/daily">全部日常 →</a></div>' +
        dailyDeck(recentDaily) +
      "</div></section>" +

      '<section class="section section-alt"><div class="wrap">' +
        '<div class="section-head"><div><h2>安装包下载</h2><p>工具都在这里交付，附带使用说明与校验信息</p></div>' +
          '<a class="section-link" href="#/download">查看下载模块 →</a></div>' +
        '<div class="tool-grid">' + TOOLS.map(toolCard).join("") + "</div>" +
      "</div></section>" +

      '<section class="section"><div class="wrap">' +
        '<a class="api-banner" href="#/api">' +
          '<div class="api-banner-icon">' + icon("api", 24) + "</div>" +
          '<div><h3>软件开发者的更新接口</h3><p>启动时请求 <code>/api/update.json</code> 即可获取各工具的最新版本号、下载链接与 SHA-256 校验值。</p></div>' +
          '<span class="api-banner-link">查看接口文档 →</span>' +
        "</a>" +
      "</div></section>"
    );
  }

  function archiveView() {
    const years = {};
    POSTS.forEach((p) => {
      const y = (p.date || "").slice(0, 4) || "其他";
      (years[y] = years[y] || []).push(p);
    });
    const groups = Object.keys(years).sort((a, b) => b.localeCompare(a)).map((y) =>
      '<div class="archive-year"><h2>' + escapeHtml(y) + "</h2>" +
        '<div class="archive-list">' + years[y].map((p) =>
          '<a class="archive-row" href="#/post/' + encodeURIComponent(p.slug) + '">' +
            '<time>' + escapeHtml(p.date) + "</time>" +
            '<span class="archive-title">' + escapeHtml(p.title) + "</span>" +
            '<span class="archive-tag">' + escapeHtml((p.tags || []).join(" · ")) + "</span>" +
          "</a>"
        ).join("") + "</div></div>"
    ).join("");
    return (
      '<div class="wrap">' +
        '<div class="page-head">' + breadcrumb([{ label: "文章" }]) +
          "<h1>全部文章</h1><p>共 " + POSTS.length + " 篇，按发布时间排列。</p></div>" +
        '<section class="archive-wrap">' + groups + "</section>" +
        '<div class="section-head" style="margin-top:20px"><div><h2>其他模块</h2><p>文章之外，这里还提供安装包与使用说明</p></div></div>' +
        '<div class="hero-actions">' +
          '<a class="btn btn-secondary" href="#/download">' + icon("download", 16) + "安装包下载</a>" +
          '<a class="btn btn-secondary" href="#/guides">' + icon("book", 16) + "使用说明</a>" +
          '<a class="btn btn-secondary" href="#/api">' + icon("api", 16) + "更新 API</a>" +
        "</div>" +
      "</div>"
    );
  }

  function postView(slug) {
    const post = findPost(slug);
    if (!post) return notFoundView();
    const idx = POSTS.findIndex((p) => p.slug === slug);
    const prev = idx > 0 ? POSTS[idx - 1] : null;
    const next = idx >= 0 && idx < POSTS.length - 1 ? POSTS[idx + 1] : null;
    const tool = post.toolId ? findTool(post.toolId) : null;
    const tags = (post.tags || []).map((t) => '<span class="pill pill-blue">' + escapeHtml(t) + "</span>").join("");
    return (
      '<div class="wrap">' +
        '<div class="page-head">' + breadcrumb([{ label: "文章", href: "#/archive" }, { label: post.title }]) +
          "<h1>" + escapeHtml(post.title) + "</h1>" +
          '<div class="post-meta" style="margin-top:12px">' + tags +
            '<time datetime="' + escapeHtml(post.date) + '">' + escapeHtml(post.date) + "</time>" +
            "<span>约 " + readMinutes(post) + " 分钟</span>" +
          "</div>" +
          '<p style="margin-top:12px">' + escapeHtml(post.excerpt) + "</p>" +
        "</div>" +
        '<div class="detail-grid">' +
          '<div class="detail-main">' +
            '<article class="article-body">' + renderMarkdown(post.content) + "</article>" +
            '<nav class="post-nav">' +
              (prev ? '<a href="#/post/' + encodeURIComponent(prev.slug) + '"><span>← 上一篇</span><strong>' + escapeHtml(prev.title) + "</strong></a>" : "<span></span>") +
              (next ? '<a href="#/post/' + encodeURIComponent(next.slug) + '" style="text-align:right"><span>下一篇 →</span><strong>' + escapeHtml(next.title) + "</strong></a>" : "<span></span>") +
            "</nav>" +
          "</div>" +
          (tool ? sideDownloadCard(tool) :
            '<aside class="side-card"><div class="safe-head" style="margin-bottom:12px">' +
              '<div class="safe-icon">' + icon("api", 22) + "</div><div><h2>自动更新接口</h2><p>给软件读取的版本清单</p></div></div>" +
              '<p style="color:var(--muted);font-size:13.5px;margin:0 0 16px">本站提供 JSON 接口，软件启动时可直接拉取最新版本信息与下载地址。</p>' +
              '<a class="btn btn-primary btn-block" href="#/api">查看接口文档</a>' +
              '<a class="btn btn-secondary btn-block" style="margin-top:10px" href="api/update.json" target="_blank" rel="noopener noreferrer">打开 update.json ↗</a>' +
            "</aside>") +
        "</div>" +
      "</div>"
    );
  }

  function downloadsView() {
    return (
      '<div class="wrap">' +
        '<div class="page-head">' + breadcrumb([{ label: "安装包下载" }]) +
          "<h1>安装包下载</h1><p>下载模块集中提供各工具的稳定版安装包、版本与校验信息；软件也可通过更新 API 自动拉取。</p></div>" +
        '<div class="download-list">' + TOOLS.map((t) =>
          '<div class="download-row">' +
            '<div class="download-name"><div class="tool-icon" style="flex-basis:44px;width:44px;height:44px;border-radius:12px;display:inline-flex;align-items:center;justify-content:center">' +
              icon(t.icon, 22) + "</div><div>" +
              '<div style="font-weight:750;font-size:16px">' + escapeHtml(t.name) + ' <span class="pill pill-' + escapeHtml(t.accent) + '">v' + escapeHtml(t.version) + "</span></div>" +
              '<div class="download-file">' + escapeHtml(t.fileName) + " · " + escapeHtml(t.platform) + "</div></div></div>" +
            '<span class="download-date">更新于 ' + escapeHtml(t.updated) + "</span>" +
            '<a class="btn btn-primary btn-sm" href="#/download/' + encodeURIComponent(t.id) + '">' + icon("download", 16) + "下载页</a>" +
          "</div>"
        ).join("") + "</div>" +
        '<div class="hero-actions" style="padding-bottom:64px">' +
          '<a class="btn btn-secondary" href="#/guides">' + icon("book", 16) + "查看使用说明</a>" +
          '<a class="btn btn-secondary" href="#/api">' + icon("api", 16) + "软件更新 API</a>" +
        "</div>" +
      "</div>"
    );
  }

  function downloadDetailView(id) {
    const tool = findTool(id);
    if (!tool) return notFoundView();
    const guide = guideForTool(tool.id);
    const sections = sectionsOf(guide);
    const commonFaq = [
      { group: "安装与启动", q: "系统提示「Windows 已保护你的电脑」怎么办？", a: "点击「更多信息」→「仍要运行」。确认安装包来自本站即可。" },
      { group: "安装与启动", q: "下载的文件不完整怎么办？", a: "删除后重新下载；若页面有 SHA-256，可用 HashVerify 比对校验值。" },
      { group: "安装与启动", q: "软件怎么自动检查新版本？", a: "请求更新 API 并比较 versionCode，详见「更新 API」页面。" }
    ];
    const faq = collectFaq(guide, sections).length ? collectFaq(guide, sections) : commonFaq;
    return (
      '<div class="wrap">' +
        '<div class="page-head">' + breadcrumb([{ label: "安装包下载", href: "#/download" }, { label: tool.name }]) +
          "<h1>" + escapeHtml(tool.name) + " 安装包</h1><p>" + escapeHtml(tool.tagline) + "</p></div>" +
        '<div class="detail-grid">' +
          '<div class="detail-main">' +
            '<h2 class="faq-title" style="margin-top:0">关于这个工具</h2>' +
            '<p style="color:var(--muted);margin:0 0 20px">' + escapeHtml(tool.description) + "</p>" +
            '<div class="tool-highlights">' + (tool.highlights || []).map((h) => "<span>" + escapeHtml(h) + "</span>").join("") + "</div>" +
            (tool.releaseNotes ? '<div class="tips-box" style="margin-top:24px"><h3>v' + escapeHtml(tool.version) + " 更新内容</h3><p style=\"margin:0;color:var(--muted);font-size:13.5px\">" + escapeHtml(tool.releaseNotes) + "</p></div>" : "") +
            featureNav(sections, "dl-feat") +
            '<h2 class="faq-title" style="margin-top:30px">功能与用法（按功能区分）</h2>' +
            featureSectionsBlock(sections, "dl-feat") +
            ((guide && guide.tips && guide.tips.length) ? '<div class="tips-box"><h3>使用提示</h3><ul>' +
              guide.tips.map((t) => "<li>" + escapeHtml(t) + "</li>").join("") + "</ul></div>" : "") +
            faqBlock(faq, "常见问题") +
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
          "<h1>使用说明</h1><p>按功能分区整理每个工具的完整功能与用法，点进对应功能直接查看怎么操作。</p></div>" +
        '<div class="guide-grid">' + GUIDES.map((g) => {
          const tool = findTool(g.toolId);
          const secs = sectionsOf(g);
          const totalSteps = secs.reduce((n, s) => n + ((s.steps && s.steps.length) || 0), 0);
          return (
            '<a class="guide-card" href="#/guide/' + encodeURIComponent(g.id) + '">' +
              '<div class="pill pill-' + escapeHtml(tool ? tool.accent : "blue") + '" style="align-self:flex-start">' +
                escapeHtml(tool ? tool.name : "工具") + "</div>" +
              "<h3>" + escapeHtml(g.title) + "</h3>" +
              "<p>" + escapeHtml(g.intro || (tool && tool.tagline) || "") + "</p>" +
              '<div class="guide-feature-tags">' + secs.map((s) => "<span>" + escapeHtml(sectionName(s)) + "</span>").join("") + "</div>" +
              '<div class="guide-card-foot"><span>' + secs.length + " 个功能 · " + totalSteps + " 步 · 更新于 " + escapeHtml(g.updated || (tool && tool.updated) || "") +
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
    const sections = sectionsOf(guide);
    return (
      '<div class="wrap">' +
        '<div class="page-head">' + breadcrumb([{ label: "使用说明", href: "#/guides" }, { label: guide.title }]) +
          "<h1>" + escapeHtml(guide.title) + "</h1><p>" + escapeHtml(guide.intro || (tool && tool.tagline) || "") + "</p></div>" +
        '<div class="detail-grid">' +
          '<div class="detail-main">' +
            featureNav(sections, "gd-feat") +
            '<h2 class="faq-title" style="margin-top:26px">功能与用法</h2>' +
            featureSectionsBlock(sections, "gd-feat") +
            (guide.tips && guide.tips.length ? '<div class="tips-box"><h3>使用提示</h3><ul>' +
              guide.tips.map((t) => "<li>" + escapeHtml(t) + "</li>").join("") + "</ul></div>" : "") +
            faqBlock(collectFaq(guide, sections), "常见问题") +
          "</div>" +
          (tool ? sideDownloadCard(tool) : "") +
        "</div>" +
      "</div>"
    );
  }

  function apiView() {
    const baseUrl = SITE.siteUrl.replace(/\/+$/, "");
    const allApi = baseUrl + "/api/update.json";
    const sample = TOOLS[0];
    const example = JSON.stringify({
      schemaVersion: 1,
      updatedAt: sample ? sample.updated : "2026-12-28",
      tools: TOOLS.map((t) => ({
        id: t.id,
        name: t.name,
        version: t.version,
        versionCode: t.versionCode,
        publishedAt: t.updated,
        platform: t.platform,
        fileName: t.fileName,
        size: t.size,
        sha256: t.sha256 || "",
        downloadUrl: t.downloadUrl,
        checkUrl: baseUrl + "/api/update/" + t.id + ".json",
        latestDownloadUrl: baseUrl + "/api/download/" + t.id,
        releasePage: t.releasePage || t.downloadUrl,
        releaseNotes: t.releaseNotes || "",
        mandatory: !!t.mandatory,
        fileReady: t.fileReady !== false
      }))
    }, null, 2);
    const fields = [
      ["schemaVersion", "整数", "接口格式版本，目前为 1"],
      ["updatedAt", "日期", "清单最近更新时间 YYYY-MM-DD"],
      ["tools", "数组", "所有可自动更新的工具列表"],
      ["id", "字符串", "工具唯一标识，如 hashverify，用于匹配软件自身"],
      ["version", "字符串", "语义化版本号，如 1.0.0，展示给用户"],
      ["versionCode", "整数", "程序比较用的版本号，越大越新，如 100"],
      ["publishedAt", "日期", "该版本发布日期"],
      ["platform", "字符串", "适用系统"],
      ["fileName", "字符串", "安装包文件名"],
      ["size", "字符串", "安装包大小"],
      ["sha256", "字符串", "安装包 SHA-256 校验值，留空表示暂未提供"],
      ["downloadUrl", "URL", "当前版本安装包的 GitHub Releases 直链"],
      ["checkUrl", "URL", "该工具单独的更新检查接口地址"],
      ["latestDownloadUrl", "URL", "固定不变的最新版下载地址，访问后自动跳转到当前最新安装包"],
      ["platforms", "数组", "该工具支持的平台：windows / android / harmonyos"],
      ["platform", "字符串", "平台接口中当前平台标识"],
      ["distribution", "字符串", "package = 正常安装包；beta = 邀测分发（鸿蒙）"],
      ["beta", "对象", "仅鸿蒙 beta 模式返回：enabled / label / url / note / deadline / group"],
      ["releasePage", "URL", "版本发布页面地址"],
      ["releaseNotes", "字符串", "该版本更新说明"],
      ["mandatory", "布尔值", "是否强制更新"],
      ["fileReady", "布尔值", "安装包是否已上传；false 时客户端应忽略下载"]
    ];
    const endpoint = (method, url, desc, label) =>
      '<div class="api-endpoint">' +
        '<span class="api-method">' + method + "</span>" +
        '<code class="api-path">' + escapeHtml(url) + "</code>" +
        '<button class="btn btn-secondary btn-sm" type="button" data-copy-url="' + escapeHtml(label) + '">复制链接</button>' +
        '<p>' + escapeHtml(desc) + "</p>" +
      "</div>";

    return (
      '<div class="wrap">' +
        '<div class="page-head">' + breadcrumb([{ label: "更新 API" }]) +
          "<h1>软件更新 API</h1><p>给桌面软件读取的版本清单。每次发布新版本时，页面、RSS 与本接口由同一份数据自动生成，不会不一致。</p></div>" +
        '<div class="api-section">' +
          '<h2 class="faq-title" style="margin-top:0">接口地址</h2>' +
          endpoint("GET", "/api/update.json", "返回全部工具的最新版本清单，适合一次拉取后按 id 查找。", allApi) +
          endpoint("GET", "/api/update/<id>.json", "返回单个工具的更新信息，例如 /api/update/hashverify.json。", baseUrl + "/api/update/hashverify.json") +
          endpoint("GET", "/api/download/<id>", "固定不变的最新版下载地址，打开后自动拉取当前最新安装包；可直接写进软件或快捷方式，例如 /api/download/hashverify。", baseUrl + "/api/download/hashverify") +
          '<p class="api-note">' + icon("info", 15) + " 静态 JSON 文件支持跨域读取（CORS），桌面程序可直接请求；建议设置超时，网络失败时静默跳过更新检查，不影响软件启动。</p>" +
        "</div>" +
        '<div class="api-section">' +
          '<h2 class="faq-title">按平台分别拉取（推荐）</h2>' +
          '<p class="api-note" style="margin-top:0">Windows 客户端只查 Windows 接口，安卓只查 Android 接口，鸿蒙版直接拿邀测链接，互不干扰。</p>' +
          endpoint("GET", "/api/update/<id>/windows.json", "该工具的 Windows 独立更新信息，例如 /api/update/jianyue/windows.json。", baseUrl + "/api/update/jianyue/windows.json") +
          endpoint("GET", "/api/update/<id>/android.json", "该工具的 Android 独立更新信息，例如 /api/update/jianyue/android.json。", baseUrl + "/api/update/jianyue/android.json") +
          endpoint("GET", "/api/update/<id>/harmonyos.json", "鸿蒙版接口：distribution 为 beta，直接返回邀测链接与说明，例如 /api/update/jianyue/harmonyos.json。", baseUrl + "/api/update/jianyue/harmonyos.json") +
          endpoint("GET", "/api/platform/windows.json", "Windows 平台全部工具的最新更新清单；另有 /api/platform/android.json 与 /api/platform/harmonyos.json。", baseUrl + "/api/platform/windows.json") +
          endpoint("GET", "/api/download/<id>/<platform>", "固定平台最新版下载地址，例如 /api/download/jianyue/windows；鸿蒙则会跳到邀测链接。", baseUrl + "/api/download/jianyue/windows") +
          '<p class="api-note">' + icon("info", 15) + " 平台接口额外返回 <code>platform</code>、<code>distribution</code>（<code>package</code> 安装包 / <code>beta</code> 邀测）；鸿蒙 <code>beta</code> 模式下 <code>downloadUrl</code> 即邀测链接，<code>beta</code> 对象含说明、截止日期与联系群，<code>fileReady</code> 表示邀测是否已开放。</p>" +
        "</div>" +
        '<div class="api-section">' +
          '<h2 class="faq-title">检查更新并拉取最新安装包</h2>' +
          '<ol class="guide-steps">' +
            '<li class="guide-step"><span class="guide-step-num">1</span><div><h3>请求清单</h3><p>GET <code>/api/update.json</code>（或单个工具的 <code>/api/update/&lt;id&gt;.json</code>），解析 JSON，找到与软件 <code>id</code> 一致的条目。</p></div></li>' +
            '<li class="guide-step"><span class="guide-step-num">2</span><div><h3>比较版本</h3><p>把服务器 <code>versionCode</code> 与本地版本比较；服务器更大则提示更新，<code>mandatory</code> 为 true 时强制更新。先看 <code>fileReady</code> 为 true 才继续。</p></div></li>' +
            '<li class="guide-step"><span class="guide-step-num">3</span><div><h3>拉取最新安装包</h3><p>直接用 <code>latestDownloadUrl</code>（固定地址，永远指向最新版）或当次返回的 <code>downloadUrl</code> 下载；若 <code>sha256</code> 非空，先计算文件哈希比对一致后再安装。</p></div></li>' +
          "</ol>" +
          '<p class="api-note">' + icon("info", 15) + " 所有安装包均托管在本仓库的 <strong>GitHub Releases</strong>（单附件上限 2 GiB），下载走官方 CDN；站点只保存版本信息，不受 Pages 100 MB 文件上限影响。</p>" +
        "</div>" +
        '<div class="api-section">' +
          '<h2 class="faq-title">响应示例</h2>' +
          '<pre class="code-block api-code"><code>' + escapeHtml(example) + "</code></pre>" +
        "</div>" +
        '<div class="api-section">' +
          '<h2 class="faq-title">字段说明</h2>' +
          '<div class="api-table"><table><thead><tr><th>字段</th><th>类型</th><th>说明</th></tr></thead><tbody>' +
            fields.map((f) => "<tr><td><code>" + escapeHtml(f[0]) + "</code></td><td>" + escapeHtml(f[1]) + "</td><td>" + escapeHtml(f[2]) + "</td></tr>").join("") +
          "</tbody></table></div>" +
        "</div>" +
        '<div class="api-section" style="padding-bottom:64px">' +
          '<h2 class="faq-title">客户端接入示例</h2>' +
          '<pre class="code-block api-code"><code>' + escapeHtml(
            "// Windows 客户端：只拉 Windows 接口，拉取最新安装包\n" +
            "// GET https://tangyuan-wan.github.io/api/update/jianyue/windows.json\n" +
            "// if (remote.fileReady && remote.versionCode > localVersionCode) {\n" +
            "//     download(remote.downloadUrl);  // 或固定地址 /api/download/jianyue/windows\n" +
            "//     if (remote.sha256) verifySha256(file, remote.sha256);\n" +
            "// }\n\n" +
            "// Android 客户端：GET /api/update/jianyue/android.json\n\n" +
            "// 鸿蒙客户端：GET /api/update/jianyue/harmonyos.json\n" +
            "// distribution == \"beta\" → 打开 remote.beta.url（邀测链接）\n" +
            "// beta.url 为空或 beta.enabled == false 时表示邀测尚未开放"
          ) + "</code></pre>" +
          '<p class="api-note">' + icon("info", 15) + " 安装包托管在本仓库的 GitHub Releases（单附件上限 2 GiB）。发布新版：在 Releases 上传附件 → 打开管理后台 <code>/admin.html</code> 填写下载链接与版本 → 保存后自动同步本页所有更新接口。</p>" +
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
          "<h1>关于本站</h1><p>" + escapeHtml(SITE.subtitle || SITE.description) + "</p></div>" +
        '<section class="about-panel">' + paragraphs +
          '<h2 style="margin:0 0 10px;font-size:18px">标签与方向</h2>' +
          '<div class="about-tags">' + (SITE.skills || []).map((s) => '<span class="pill pill-blue">' + escapeHtml(s) + "</span>").join("") + "</div>" +
          '<div class="hero-actions">' +
            '<a class="btn btn-primary" href="#/daily">' + icon("book", 18) + "看日常</a>" +
            '<a class="btn btn-secondary" href="#/download">' + icon("download", 18) + "看工具</a>" +
            '<a class="btn btn-secondary" href="#/api">' + icon("api", 18) + "更新 API</a>" +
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
        '<p style="color:var(--muted);margin:0 0 24px">链接可能已失效，回到首页看看吧。</p>' +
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

  /* ---------- 全局悬浮音乐：站内播放，音频放到 assets/audio/ 并写入 audio 字段后即可播放 ---------- */
  let musicDock = null;
  let musicAudio = null;
  let musicIndex = 0;
  let musicOpen = true;

  function fmtTime(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    const total = Math.floor(sec);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  function musicDockMarkup() {
    const track = MUSIC[musicIndex] || MUSIC[0];
    if (!track) return "";
    const playable = !!track.audio;
    const arrow = (dir) => '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (dir === "prev" ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6") + '"/></svg>';
    return (
      '<button type="button" class="music-fab" data-music-toggle aria-label="打开音乐" title="音乐">' + icon("music", 20) + "</button>" +
      '<div class="music-dock-panel" role="region" aria-label="音乐播放器">' +
        '<div class="music-dock-head">' +
          '<span class="music-dock-title">音乐</span>' +
          '<span class="music-dock-status">' + (playable ? "站内播放" : "音频待上传") + "</span>" +
          '<button type="button" class="music-dock-min" data-music-toggle aria-label="收起音乐" title="收起">' +
            '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>' +
          "</button>" +
        "</div>" +
        '<div class="music-dock-now">' +
          '<span class="music-disc" aria-hidden="true">' + icon("music", 19) + "</span>" +
          '<div class="music-meta" title="' + escapeHtml([track.title, track.artist, track.album, track.date].filter(Boolean).join(" · ")) + '">' +
            '<strong class="music-name">' + escapeHtml(track.title) + "</strong>" +
            '<span class="music-by">' + escapeHtml(track.artist) + "</span>" +
          "</div>" +
        "</div>" +
        '<div class="music-progress">' +
          '<span class="music-time" data-music-cur>0:00</span>' +
          '<div class="music-bar" data-music-seek role="slider" tabindex="0" aria-label="播放进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span class="music-bar-fill" data-music-fill></span></div>' +
          '<span class="music-time" data-music-dur>0:00</span>' +
        "</div>" +
        '<div class="music-controls">' +
          '<button type="button" class="music-ctrl" data-music-prev aria-label="上一首">' + arrow("prev") + "</button>" +
          '<button type="button" class="music-ctrl music-play" data-music-play aria-label="播放">' +
            '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path class="music-ico-play" d="M8 5.2v13.6L19 12Z" fill="currentColor"/><g class="music-ico-pause"><rect x="7" y="5" width="3.4" height="14" rx="1" fill="currentColor"/><rect x="13.6" y="5" width="3.4" height="14" rx="1" fill="currentColor"/></g></svg>' +
          "</button>" +
          '<button type="button" class="music-ctrl" data-music-next aria-label="下一首">' + arrow("next") + "</button>" +
        "</div>" +
      "</div>"
    );
  }

  function updateMusicProgress() {
    if (!musicDock) return;
    const audio = musicAudio;
    const playing = !!(audio && audio.src && !audio.paused && !audio.ended);
    const dur = audio && isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
    const cur = audio && dur ? Math.min(audio.currentTime || 0, dur) : 0;
    const pct = dur ? (cur / dur) * 100 : 0;
    musicDock.classList.toggle("is-playing", playing);
    musicDock.classList.toggle("has-audio", dur > 0);
    const fill = musicDock.querySelector("[data-music-fill]");
    if (fill) fill.style.width = pct.toFixed(2) + "%";
    const curEl = musicDock.querySelector("[data-music-cur]");
    if (curEl) curEl.textContent = fmtTime(cur);
    const durEl = musicDock.querySelector("[data-music-dur]");
    if (durEl) durEl.textContent = dur ? fmtTime(dur) : "0:00";
    const seek = musicDock.querySelector("[data-music-seek]");
    if (seek) seek.setAttribute("aria-valuenow", String(Math.round(pct)));
    const playBtn = musicDock.querySelector("[data-music-play]");
    if (playBtn) playBtn.setAttribute("aria-label", playing ? "暂停" : "播放");
    const fab = musicDock.querySelector(".music-fab");
    if (fab) fab.classList.toggle("is-playing", playing);
  }

  function renderMusicDock() {
    if (!musicDock || !MUSIC.length) return;
    musicDock.innerHTML = musicDockMarkup();
    musicDock.classList.toggle("is-open", musicOpen);
    updateMusicProgress();
  }

  function loadMusicTrack(autoplay) {
    const track = MUSIC[musicIndex] || MUSIC[0];
    if (!musicAudio) return;
    musicAudio.pause();
    if (track && track.audio) {
      musicAudio.src = track.audio;
      musicAudio.currentTime = 0;
      musicAudio.load();
      if (autoplay) {
        const p = musicAudio.play();
        if (p && p.catch) p.catch(() => updateMusicProgress());
      }
    } else {
      musicAudio.removeAttribute("src");
      musicAudio.load();
    }
    renderMusicDock();
  }

  function selectMusic(index, autoplay) {
    const total = MUSIC.length;
    if (!total) return;
    const next = ((Math.round(index) % total) + total) % total;
    if (next === musicIndex) { if (autoplay) toggleMusicPlay(); return; }
    const wasPlaying = autoplay !== undefined ? autoplay : !!(musicAudio && musicAudio.src && !musicAudio.paused);
    musicIndex = next;
    loadMusicTrack(wasPlaying && !!MUSIC[musicIndex].audio);
  }

  function toggleMusicPlay() {
    const track = MUSIC[musicIndex] || MUSIC[0];
    if (!musicAudio) return;
    if (!track || !track.audio) {
      toast("音频还没上传，上传后就能在这里播放");
      return;
    }
    if (musicAudio.paused) {
      const p = musicAudio.play();
      if (p && p.catch) p.catch(() => toast("这段音频播放失败，请检查文件"));
    } else {
      musicAudio.pause();
    }
  }

  function initMusicDock() {
    if (!MUSIC.length) return;
    if (!musicDock) {
      musicAudio = new Audio();
      musicAudio.preload = "metadata";
      musicAudio.addEventListener("timeupdate", updateMusicProgress);
      musicAudio.addEventListener("loadedmetadata", updateMusicProgress);
      musicAudio.addEventListener("durationchange", updateMusicProgress);
      musicAudio.addEventListener("play", updateMusicProgress);
      musicAudio.addEventListener("pause", updateMusicProgress);
      musicAudio.addEventListener("ended", () => {
        musicIndex = (musicIndex + 1) % MUSIC.length;
        loadMusicTrack(!!(MUSIC[musicIndex] && MUSIC[musicIndex].audio));
      });
      musicDock = document.createElement("div");
      musicDock.id = "musicDock";
      musicDock.className = "music-dock";
      document.body.appendChild(musicDock);
      musicDock.addEventListener("click", (e) => {
        if (e.target.closest("[data-music-toggle]")) {
          musicOpen = !musicOpen;
          musicDock.classList.toggle("is-open", musicOpen);
          return;
        }
        if (e.target.closest("[data-music-play]")) { toggleMusicPlay(); return; }
        if (e.target.closest("[data-music-prev]")) { selectMusic(musicIndex - 1); return; }
        if (e.target.closest("[data-music-next]")) { selectMusic(musicIndex + 1); return; }
        const seek = e.target.closest("[data-music-seek]");
        if (seek) {
          if (!musicAudio || !isFinite(musicAudio.duration) || !musicAudio.duration) return;
          const rect = seek.getBoundingClientRect();
          const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
          musicAudio.currentTime = ratio * musicAudio.duration;
          updateMusicProgress();
          return;
        }
        const go = e.target.closest("[data-music-go]");
        if (go) selectMusic(Number(go.getAttribute("data-music-go")));
      });
      musicOpen = window.innerWidth > 720;
      /* 点击面板外区域或按 Esc：收回到圆形音乐球 */
      const collapseMusic = () => {
        if (!musicOpen || !musicDock) return;
        musicOpen = false;
        musicDock.classList.remove("is-open");
      };
      document.addEventListener("pointerdown", (e) => {
        if (!musicOpen || !musicDock) return;
        if (musicDock.contains(e.target)) return;
        collapseMusic();
      }, true);
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") collapseMusic();
      });
      /* 页面一滑动就收回到音乐球 */
      let musicLastY = window.pageYOffset || 0;
      window.addEventListener("scroll", () => {
        const y = window.pageYOffset || 0;
        if (Math.abs(y - musicLastY) > 6) {
          musicLastY = y;
          collapseMusic();
        }
      }, { passive: true });
    }
    loadMusicTrack(false);
  }

  function render() {
    const hash = decodeURIComponent(location.hash || "#/").split("?")[0];
    let title = SITE.subtitle ? SITE.title + " · " + SITE.subtitle : SITE.title;
    let description = SITE.description;

    if (hash === "#/" || hash === "" || hash === "#") {
      setActiveNav("home");
      app.innerHTML = homeView();
    } else if (hash === "#/daily") {
      setActiveNav("daily");
      app.innerHTML = dailyView();
      title = "日常 · " + SITE.title;
      description = "平时发布的动态与日常记录。";
    } else if (hash === "#/archive") {
      setActiveNav("archive");
      app.innerHTML = archiveView();
      title = "全部文章 · " + SITE.title;
      description = "按时间浏览 " + SITE.title + " 的全部文章与发布日志。";
    } else if (hash.startsWith("#/post/")) {
      setActiveNav("archive");
      const post = findPost(hash.slice("#/post/".length));
      app.innerHTML = post ? postView(post.slug) : notFoundView();
      if (post) { title = post.title + " · " + SITE.title; description = post.excerpt; }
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
    } else if (hash === "#/api") {
      setActiveNav("api");
      app.innerHTML = apiView();
      title = "更新 API · " + SITE.title;
      description = "供桌面软件拉取最新版本号的 JSON 接口；包含版本号、下载地址与 SHA-256 校验值。";
    } else if (hash === "#/about") {
      setActiveNav("about");
      app.innerHTML = aboutView();
      title = "关于 · " + SITE.title;
    } else {
      setActiveNav("");
      app.innerHTML = notFoundView();
      title = "404 · " + SITE.title;
    }

    initDeck();
    document.title = title;
    const suffix = (hash && hash !== "#/" && hash !== "#") ? hash : "";
    syncMeta(title, description, SITE.siteUrl + "/" + suffix);
    if (suffix) window.scrollTo({ top: 0, behavior: "instant" });
  }

  function copyText(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => toast(okMsg));
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); toast(okMsg); } catch (e) { toast("请手动复制"); }
      document.body.removeChild(ta);
    }
  }

  app.addEventListener("click", (e) => {
    const scrollBtn = e.target.closest("[data-scroll]");
    if (scrollBtn) {
      const target = document.getElementById(scrollBtn.getAttribute("data-scroll"));
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    const copyBtn = e.target.closest("[data-copy-hash]");
    if (copyBtn) {
      const tool = findTool(copyBtn.getAttribute("data-copy-hash"));
      if (tool && tool.sha256) copyText(tool.sha256, "校验值已复制");
      return;
    }
    const urlBtn = e.target.closest("[data-copy-url]");
    if (urlBtn) {
      copyText(urlBtn.getAttribute("data-copy-url"), "接口地址已复制");
    }
  });

  window.addEventListener("hashchange", render);

  /* ---------- 初始化 ---------- */
  document.getElementById("brandTitle").textContent = SITE.title;
  const brandSub = document.getElementById("brandSub");
  if (brandSub) {
    brandSub.textContent = SITE.subtitle || "";
    brandSub.hidden = !SITE.subtitle;
  }
  document.getElementById("headerGithub").href = SITE.github;
  document.getElementById("footerGithub").href = SITE.github;
  document.getElementById("footerText").textContent =
    "© " + SITE.since + "–" + new Date().getFullYear() + " " + SITE.author + " · 由 GitHub Pages 驱动";
  initMusicDock();
  render();
  loadCloudTools();
})();
