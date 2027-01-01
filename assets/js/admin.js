/* 管理后台（精简版）：GitHub 仓库即后端，三平台一屏填完，一次提交全部文件 */
(function () {
  "use strict";

  var DEFAULT_REPO = "tangyuan-wan/tangyuan-wan.github.io";
  var DATA_PATH = "assets/data/tools.json";
  var STORE_KEY = "tangyuan_gh_admin";
  var PLATFORMS = ["windows", "android", "harmonyos"];
  var PLATFORM_NAMES = { windows: "Windows", android: "Android", harmonyos: "HarmonyOS" };

  var main = document.getElementById("admMain");
  var toastEl = document.getElementById("admToast");
  var logoutBtn = document.getElementById("admLogout");

  var state = {
    repo: DEFAULT_REPO,
    branch: "main",
    token: "",
    rows: [],
    activeId: null,
    dirty: false
  };

  /* ---------- 工具 ---------- */
  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.classList.remove("show"); }, 2800);
  }
  function val(id) { var el = document.getElementById(id); return el ? el.value : ""; }
  function checked(id) { var el = document.getElementById(id); return !!(el && el.checked); }
  function fmtSize(n) {
    var v = Number(n) || 0;
    if (!v) return "";
    if (v >= 1048576) return (v / 1048576).toFixed(1).replace(/\.0$/, "") + " MB";
    if (v >= 1024) return (v / 1024).toFixed(0) + " KB";
    return v + " B";
  }
  function mbValue(bytes) {
    var n = Number(bytes) || 0;
    return n ? String(Math.round((n / 1048576) * 10) / 10) : "";
  }
  function parseSize(text) {
    var m = /([\d.]+)\s*MB/i.exec(String(text || ""));
    if (m) return Math.round(parseFloat(m[1]) * 1048576);
    var k = /([\d.]+)\s*KB/i.exec(String(text || ""));
    if (k) return Math.round(parseFloat(k[1]) * 1024);
    return 0;
  }
  function fileNameFromUrl(url) {
    try {
      var p = new URL(url, location.origin).pathname.split("/").pop() || "";
      return decodeURIComponent(p);
    } catch (e) { return ""; }
  }
  function decodeB64Utf8(b64) {
    var bin = atob(String(b64 || "").replace(/\s/g, ""));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function loadStore() {
    try {
      var obj = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
      if (obj && obj.token) {
        state.repo = obj.repo || DEFAULT_REPO;
        state.branch = obj.branch || "main";
        state.token = obj.token;
      }
    } catch (e) { /* ignore */ }
  }
  function saveStore() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ repo: state.repo, branch: state.branch, token: state.token }));
    } catch (e) { /* ignore */ }
  }
  function clearStore() {
    try { localStorage.removeItem(STORE_KEY); } catch (e) { /* ignore */ }
  }
  function ghApi(path) {
    return "https://api.github.com/repos/" + state.repo + (path || "");
  }
  function ghHeaders() {
    return {
      "Authorization": "Bearer " + state.token,
      "Accept": "application/vnd.github+json",
      "Content-Type": "application/json"
    };
  }
  function findRow(id) {
    for (var i = 0; i < state.rows.length; i++) if (state.rows[i].id === id) return state.rows[i];
    return null;
  }
  function markDirty() {
    state.dirty = true;
    var el = document.getElementById("admSaveState");
    if (el) { el.textContent = "有未保存改动"; el.className = "adm-save-state is-dirty"; }
  }
  function markSaved() {
    state.dirty = false;
    var el = document.getElementById("admSaveState");
    if (el) { el.textContent = "已发布"; el.className = "adm-save-state"; }
  }

  /* ---------- 平台状态 ---------- */
  function platformCfg(row, p) {
    return (row.platforms && row.platforms[p]) || {};
  }
  function isBeta(row, p, cfg) {
    return p === "harmonyos" && (cfg.mode === "beta" || (row.beta_enabled && !cfg.downloadUrl));
  }
  function platformUrl(row, p, cfg) {
    return isBeta(row, p, cfg)
      ? (cfg.betaUrl || row.beta_url || "")
      : (cfg.downloadUrl || row.download_url || "");
  }
  function platformReady(row, p, cfg) {
    var url = platformUrl(row, p, cfg);
    if (!url) return false;
    return isBeta(row, p, cfg)
      ? (cfg.betaEnabled !== false && row.beta_enabled !== false)
      : (cfg.fileReady !== undefined ? !!cfg.fileReady : row.file_ready !== false);
  }
  function supportedPlatforms(row) {
    if (row.platforms && Object.keys(row.platforms).length) {
      return PLATFORMS.filter(function (p) { return !!row.platforms[p]; });
    }
    return PLATFORMS.filter(function (p) {
      return new RegExp(p === "harmonyos" ? "harmony|鸿蒙" : p, "i").test(row.platform || "");
    });
  }

  /* ---------- 登录 ---------- */
  function renderLogin(message, ok) {
    main.innerHTML =
      '<section class="adm-card adm-login">' +
        "<h1>管理后台</h1>" +
        '<p class="adm-hint">粘贴 GitHub 访问令牌即可开始，数据和发布都在仓库 <code>' + esc(state.repo) + "</code> 里。</p>" +
        '<form id="admLoginForm" novalidate>' +
          '<label class="adm-field"><span>GitHub 访问令牌（Fine-grained PAT · Contents 读写）</span>' +
            '<input id="admToken" type="password" autocomplete="off" placeholder="github_pat_…"></label>' +
          '<p class="adm-err' + (ok ? " adm-ok" : "") + '" id="admErr">' + esc(message || "") + "</p>" +
          '<button class="adm-btn adm-btn-block" id="admLoginBtn" type="submit">登录</button>' +
        "</form>" +
        '<details class="adm-fold" style="margin-top:14px"><summary>修改仓库 / 分支（一般不用改）</summary>' +
          '<label class="adm-field"><span>仓库</span><input id="admRepo" type="text" value="' + esc(state.repo) + '"></label>' +
          '<label class="adm-field"><span>分支</span><input id="admBranch" type="text" value="' + esc(state.branch) + '"></label>' +
        "</details>" +
        '<p class="adm-hint" style="margin-top:12px">令牌只保存在本浏览器，不会提交到仓库。</p>' +
      "</section>";

    document.getElementById("admLoginForm").addEventListener("submit", async function (ev) {
      ev.preventDefault();
      var repo = (val("admRepo") || state.repo || DEFAULT_REPO).trim();
      var branch = (val("admBranch") || state.branch || "main").trim();
      var token = val("admToken").trim();
      var errEl = document.getElementById("admErr");
      errEl.classList.remove("adm-ok");
      if (!/^[^/\s]+\/[^/\s]+$/.test(repo)) { errEl.textContent = "仓库格式应为 用户名/仓库名"; return; }
      if (!token) { errEl.textContent = "请粘贴访问令牌"; return; }
      var btn = document.getElementById("admLoginBtn");
      btn.disabled = true;
      btn.textContent = "登录中…";
      try {
        var res = await fetch("https://api.github.com/repos/" + repo, {
          headers: { "Authorization": "Bearer " + token, "Accept": "application/vnd.github+json" }
        });
        if (res.status === 401) throw new Error("令牌无效或已过期，请重新生成");
        if (res.status === 404) throw new Error("找不到仓库，或令牌没有勾选这个仓库");
        if (!res.ok) throw new Error("GitHub 校验失败（HTTP " + res.status + "）");
        var info = await res.json();
        if (!(info.permissions || {}).push) throw new Error("令牌缺少写入权限，请勾选 Contents: Read and write");
        state.repo = repo;
        state.branch = branch;
        state.token = token;
        saveStore();
        await loadRows();
      } catch (e) {
        errEl.textContent = (e && e.message) || "登录失败，请检查令牌";
        btn.disabled = false;
        btn.textContent = "登录";
      }
    });
  }

  async function signOut() {
    clearStore();
    state.token = "";
    state.rows = [];
    state.activeId = null;
    logoutBtn.hidden = true;
    renderLogin();
  }

  /* ---------- 读取 tools.json ---------- */
  async function loadRows() {
    main.innerHTML = '<div class="adm-loading">正在读取仓库数据…</div>';
    var res;
    try {
      res = await fetch(ghApi("/contents/" + DATA_PATH) + "?ref=" + encodeURIComponent(state.branch), { headers: ghHeaders() });
    } catch (e) {
      renderError("网络错误，请稍后重试", true);
      return;
    }
    if (res.status === 401 || res.status === 403) {
      clearStore();
      state.token = "";
      logoutBtn.hidden = true;
      renderLogin("令牌已失效或没有写入权限，请重新登录");
      return;
    }
    if (res.status === 404) {
      state.rows = seedFromLocal();
      var ok = await publish("初始化数据文件");
      if (!ok) { renderError("无法创建数据文件，请确认令牌有 Contents 写入权限", true); return; }
      toast("已创建数据文件");
    } else if (res.ok) {
      var meta = await res.json();
      try {
        var parsed = JSON.parse(meta.content ? decodeB64Utf8(meta.content) : "[]");
        state.rows = Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        renderError("数据文件不是合法的 JSON 数组，请先在仓库里修复", false);
        return;
      }
    } else {
      renderError("GitHub 返回 HTTP " + res.status, true);
      return;
    }
    logoutBtn.hidden = false;
    state.rows.sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); });
    if (!state.activeId || !findRow(state.activeId)) state.activeId = state.rows.length ? state.rows[0].id : null;
    renderAdmin();
  }
  function renderError(text, retry) {
    main.innerHTML = '<section class="adm-card adm-login"><h1>读取失败</h1><p class="adm-hint">' + esc(text) + "</p>" +
      (retry ? '<button class="adm-btn adm-btn-block" id="admRetry" type="button">重试</button>' : "") + "</section>";
    var b = document.getElementById("admRetry");
    if (b) b.addEventListener("click", loadRows);
  }
  function seedFromLocal() {
    return (Array.isArray(window.TOOLS) ? window.TOOLS : []).map(function (t, i) {
      var b = t.beta || {};
      return {
        id: String(t.id), name: t.name || String(t.id), version: t.version || "",
        platform: t.platform || "", summary: t.tagline || "", notes: t.releaseNotes || "",
        download_url: t.downloadUrl || "", file_name: t.fileName || "",
        file_size: parseSize(t.size), sha256: t.sha256 || "", file_ready: t.fileReady !== false,
        published_at: t.updated || "", beta_enabled: !!b.enabled,
        beta_label: b.label || "申请鸿蒙邀测", beta_url: b.url || "", beta_note: b.note || "",
        beta_deadline: b.deadline || "", beta_group: b.group || "", sort: (i + 1) * 10,
        platforms: t.platforms || {}
      };
    });
  }

  /* ---------- 生成要提交的全部文件（tools.json + 所有 API + 跳转页） ---------- */
  function toUpdateEntry(row, base) {
    var def = (window.TOOLS || []).find(function (t) { return t.id === row.id; }) || {};
    return {
      id: row.id, name: row.name || "", version: row.version || "",
      versionCode: def.versionCode || 0, publishedAt: row.published_at || "",
      platform: row.platform || "", platforms: supportedPlatforms(row),
      fileName: row.file_name || "", size: fmtSize(row.file_size), sha256: row.sha256 || "",
      downloadUrl: row.download_url || "", checkUrl: base + "/api/update/" + row.id + ".json",
      latestDownloadUrl: base + "/api/download/" + row.id,
      releasePage: base + "/#/download/" + row.id, releaseNotes: row.notes || "",
      mandatory: !!def.mandatory, fileReady: row.file_ready !== false
    };
  }
  function toPlatformEntry(row, p, base) {
    var cfg = platformCfg(row, p);
    var def = (window.TOOLS || []).find(function (t) { return t.id === row.id; }) || {};
    var beta = isBeta(row, p, cfg);
    var url = platformUrl(row, p, cfg);
    var ready = platformReady(row, p, cfg);
    var entry = {
      schemaVersion: 1, id: row.id, name: row.name || row.id, platform: p,
      platformName: PLATFORM_NAMES[p], distribution: beta ? "beta" : "package",
      version: cfg.version || row.version || "", versionCode: def.versionCode || 0,
      publishedAt: cfg.publishedAt || row.published_at || "",
      fileName: beta ? "" : (cfg.fileName || row.file_name || ""),
      size: beta ? "" : (cfg.fileSize ? fmtSize(cfg.fileSize) : fmtSize(row.file_size)),
      sha256: beta ? "" : (cfg.sha256 || row.sha256 || ""),
      downloadUrl: url, checkUrl: base + "/api/update/" + row.id + "/" + p + ".json",
      latestDownloadUrl: base + "/api/download/" + row.id + "/" + p,
      releasePage: base + "/#/download/" + row.id,
      releaseNotes: beta ? (cfg.betaNote || row.beta_note || "") : (row.notes || ""),
      mandatory: !!def.mandatory, fileReady: ready
    };
    if (beta) {
      entry.beta = {
        enabled: cfg.betaEnabled !== false && row.beta_enabled !== false,
        label: cfg.betaLabel || row.beta_label || "申请鸿蒙邀测", url: url,
        note: cfg.betaNote || row.beta_note || "",
        deadline: cfg.betaDeadline || row.beta_deadline || "",
        group: cfg.betaGroup || row.beta_group || ""
      };
    }
    return entry;
  }
  function downloadPage(id, name, p) {
    var label = p ? PLATFORM_NAMES[p] : "";
    var apiPath = p ? "/api/update/" + id + "/" + p + ".json" : "/api/update/" + id + ".json";
    return '<!doctype html>\n<html lang="zh-CN">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n' +
      '<meta name="robots" content="noindex">\n<title>正在获取' + esc(label) + '最新版 · ' + esc(name) + '</title>\n' +
      '<style>body{font:15px/1.7 system-ui,-apple-system,"Microsoft YaHei",sans-serif;background:#f5f8f7;color:#203b37;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0}' +
      'main{background:#fff;border-radius:16px;padding:28px 32px;box-shadow:0 8px 30px rgba(13,110,99,.1);text-align:center;max-width:90vw}a{color:#0d6e63}</style>\n' +
      '</head>\n<body>\n<main>\n<h2 style="margin:0 0 8px">' + esc(name) + (label ? " · " + esc(label) : "") + '</h2>\n' +
      '<p id="msg">正在获取最新版本…</p>\n' +
      '<p><a href="' + baseUrl() + '/#/download/' + esc(id) + '">前往下载页</a> · <a href="' + baseUrl() + apiPath + '">查看更新信息</a></p>\n' +
      '</main>\n<script>\n(async function () {\n  var id = ' + JSON.stringify(id) + ';\n  var platform = ' + JSON.stringify(p || "") + ';\n  var base = ' + JSON.stringify(baseUrl()) + ';\n' +
      '  function pick(row, d) {\n    var cfg = platform && row && row.platforms ? (row.platforms[platform] || {}) : {};\n' +
      '    var beta = platform === "harmonyos" && (cfg.mode === "beta" || (row && row.beta_enabled && !cfg.downloadUrl));\n' +
      '    var url = beta ? (cfg.betaUrl || (row && row.beta_url)) : (cfg.downloadUrl || (row && row.download_url) || d.downloadUrl);\n' +
      '    var ready = beta ? (cfg.betaEnabled !== false && (!row || row.beta_enabled !== false) && !!url) : (cfg.fileReady !== undefined ? cfg.fileReady : (row ? row.file_ready : d.fileReady));\n' +
      '    if (ready !== false && url) { location.replace(url); return true; }\n    return false;\n  }\n' +
      '  var candidates = [base + "/assets/data/tools.json", base + ' + JSON.stringify(apiPath) + '];\n' +
      '  for (var i = 0; i < candidates.length; i++) {\n    try {\n      var r = await fetch(candidates[i] + "?t=" + Date.now(), { cache: "no-store" });\n      if (!r.ok) continue;\n' +
      '      var d = await r.json();\n      var row = Array.isArray(d) ? d.find(function (x) { return x.id === id; }) : null;\n      if (pick(row, d)) return;\n' +
      '    } catch (e) { /* 继续尝试下一个数据源 */ }\n  }\n' +
      '  document.getElementById("msg").textContent = platform === "harmonyos" ? "鸿蒙邀测链接尚未开放，请前往下载页查看" : "安装包尚未上传，请前往下载页查看";\n' +
      '})();\n</script>\n</body>\n</html>\n';
  }
  function baseUrl() {
    return (location.origin || "https://tangyuan-wan.github.io").replace(/\/+$/, "");
  }
  function buildAllFiles() {
    var base = baseUrl();
    var files = {};
    files[DATA_PATH] = JSON.stringify(state.rows, null, 2) + "\n";
    var index = {
      schemaVersion: 1, updatedAt: new Date().toISOString().slice(0, 10),
      siteUrl: base + "/", tools: state.rows.map(function (r) { return toUpdateEntry(r, base); })
    };
    files["api/update.json"] = JSON.stringify(index, null, 2) + "\n";
    var buckets = { windows: [], android: [], harmonyos: [] };
    state.rows.forEach(function (row) {
      files["api/update/" + row.id + ".json"] = JSON.stringify(Object.assign({ schemaVersion: 1 }, toUpdateEntry(row, base)), null, 2) + "\n";
      files["api/download/" + row.id + "/index.html"] = downloadPage(row.id, row.name || row.id, "");
      supportedPlatforms(row).forEach(function (p) {
        var entry = toPlatformEntry(row, p, base);
        buckets[p].push(entry);
        files["api/update/" + row.id + "/" + p + ".json"] = JSON.stringify(entry, null, 2) + "\n";
        files["api/download/" + row.id + "/" + p + "/index.html"] = downloadPage(row.id, row.name || row.id, p);
      });
    });
    PLATFORMS.forEach(function (p) {
      files["api/platform/" + p + ".json"] = JSON.stringify({
        schemaVersion: 1, platform: p, platformName: PLATFORM_NAMES[p],
        updatedAt: index.updatedAt, siteUrl: base + "/", tools: buckets[p]
      }, null, 2) + "\n";
    });
    return files;
  }

  /* 用 Git Data API 一次提交全部文件（只发 5 个请求，不再逐个文件提交） */
  async function ghJson(path, method, body) {
    var opt = { method: method || "GET", headers: ghHeaders() };
    if (body !== undefined) opt.body = JSON.stringify(body);
    var res = await fetch(ghApi(path), opt);
    if (res.status === 401 || res.status === 403) {
      var err = new Error("令牌失效或没有写入权限");
      err.auth = true;
      throw err;
    }
    if (!res.ok) {
      var detail = "";
      try { detail = (await res.json()).message || ""; } catch (e) { /* ignore */ }
      throw new Error("HTTP " + res.status + (detail ? " " + detail : ""));
    }
    return res.json();
  }
  async function publish(message) {
    try {
      var ref = await ghJson("/git/ref/heads/" + encodeURIComponent(state.branch));
      var commitSha = ref.object.sha;
      var commit = await ghJson("/git/commits/" + commitSha);
      var files = buildAllFiles();
      var tree = Object.keys(files).map(function (path) {
        return { path: path, mode: "100644", type: "blob", content: files[path] };
      });
      var newTree = await ghJson("/git/trees", "POST", { base_tree: commit.tree.sha, tree: tree });
      var newCommit = await ghJson("/git/commits", "POST", {
        message: message, tree: newTree.sha, parents: [commitSha]
      });
      await ghJson("/git/refs/heads/" + encodeURIComponent(state.branch), "PATCH", { sha: newCommit.sha });
      return true;
    } catch (e) {
      if (e.auth) {
        clearStore(); state.token = ""; logoutBtn.hidden = true;
        renderLogin("令牌已失效，请重新登录");
      } else {
        toast("提交失败：" + (e.message || "请稍后重试"));
      }
      return false;
    }
  }

  /* ---------- 界面 ---------- */
  function platformBadge(row, p) {
    var ready = platformReady(row, p, platformCfg(row, p));
    var url = platformUrl(row, p, platformCfg(row, p));
    if (!ready) {
      if (!url) return '<span class="adm-pill">未填</span>';
      return p === "harmonyos" ? '<span class="adm-pill is-wait">邀测未开</span>' : '<span class="adm-pill is-wait">待上传</span>';
    }
    return p === "harmonyos" ? '<span class="adm-pill is-beta">邀测中</span>' : '<span class="adm-pill is-ready">已就绪</span>';
  }
  function renderAdmin() {
    var pending = 0;
    var listHtml = state.rows.map(function (r) {
      var active = r.id === state.activeId;
      var dots = PLATFORMS.map(function (p) {
        var ok = platformReady(r, p, platformCfg(r, p));
        if (!ok) pending++;
        return '<i class="adm-dot ' + (ok ? "ok" : "") + '" title="' + PLATFORM_NAMES[p] + (ok ? " 已就绪" : " 未填") + '"></i>';
      }).join("");
      return '<li><button class="adm-item' + (active ? " is-active" : "") + '" type="button" data-pick="' + esc(r.id) + '">' +
        '<span>' + esc(r.name || r.id) + "</span><span class=\"adm-dots\">" + dots + "</span></button></li>";
    }).join("");

    main.innerHTML =
      '<div class="adm-bar">' +
        '<div><strong>发布管理</strong><span class="adm-bar-sub">' + esc(state.repo) + " · 共 " + state.rows.length + " 个工具" +
        (pending ? " · " + pending + " 项待填" : " · 全部就绪") + "</span></div>" +
        '<div class="adm-bar-actions"><span class="adm-save-state" id="admSaveState"></span>' +
        '<button class="adm-btn" id="admSaveTop" type="button">保存并发布</button></div>' +
      "</div>" +
      '<div class="adm-workspace">' +
        '<aside class="adm-aside"><div class="adm-card adm-aside-card">' +
          '<div class="adm-list">' + listHtml + "</div>" +
          '<button class="adm-btn adm-btn-ghost adm-btn-block" id="admAddTool" type="button">＋ 新增工具</button>' +
        "</div></aside>" +
        '<section class="adm-card" id="admEditor"></section>' +
      "</div>";
    markSaved();

    document.querySelectorAll("[data-pick]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (state.dirty && !window.confirm("当前改动还没保存，确定切换吗？")) return;
        state.activeId = btn.getAttribute("data-pick");
        renderAdmin();
      });
    });
    document.getElementById("admAddTool").addEventListener("click", addTool);
    document.getElementById("admSaveTop").addEventListener("click", saveActive);
    renderEditor();
  }

  function platformCardHtml(row, p) {
    var cfg = platformCfg(row, p);
    var beta = p === "harmonyos";
    var enabled = beta ? (cfg.mode === "beta" || row.beta_enabled || !!cfg.downloadUrl) : !!platformsHas(row, p);
    var url = platformUrl(row, p, cfg);
    var pre = "p_" + p + "_";
    var api = "/api/update/" + row.id + "/" + p + ".json";
    return '<div class="adm-plat' + (enabled ? " is-on" : "") + '" data-plat="' + p + '">' +
        '<div class="adm-plat-head"><label class="adm-check"><input id="' + pre + 'enabled" type="checkbox"' + (enabled ? " checked" : "") + ">" +
          "<strong>" + PLATFORM_NAMES[p] + "</strong></label>" + platformBadge(row, p) + "</div>" +
        '<div class="adm-plat-body">' +
          '<label class="adm-field"><span>' + (beta ? "邀测链接（华为应用市场等）" : "安装包直链（GitHub Releases）") + "</span>" +
            '<input id="' + pre + 'url" type="url" value="' + esc(url) + '" placeholder="' +
            (beta ? "https://…" : "https://github.com/…/releases/download/…") + '"></label>' +
          (beta
            ? '<label class="adm-field"><span>邀测说明</span><input id="' + pre + 'beta_note" type="text" value="' +
                esc(cfg.betaNote || row.beta_note || "") + '" placeholder="例如 限 200 人，先到先得"></label>'
            : "") +
          '<details class="adm-fold"><summary>文件名 / 版本 / 校验（选填）</summary>' +
            '<label class="adm-field"><span>安装包文件名（留空自动识别）</span><input id="' + pre + 'file_name" type="text" value="' +
              esc(cfg.fileName || "") + '"></label>' +
            '<label class="adm-field"><span>该平台版本号（留空同上方版本）</span><input id="' + pre + 'version" type="text" value="' +
              esc(cfg.version || "") + '"></label>' +
            '<label class="adm-field"><span>文件大小（MB）</span><input id="' + pre + 'file_size" type="number" min="0" step="0.1" value="' +
              esc(mbValue(cfg.fileSize)) + '"></label>' +
            '<label class="adm-field"><span>SHA-256</span><input id="' + pre + 'sha256" type="text" value="' + esc(cfg.sha256 || "") + '"></label>' +
          "</details>" +
        "</div>" +
        '<div class="adm-plat-foot"><code>' + esc(api) + '</code><button class="adm-copy" type="button" data-copy="' +
          esc(baseUrl() + api) + '">复制接口</button></div>' +
      "</div>";
  }
  function platformsHas(row, p) {
    if (row.platforms && row.platforms[p]) return true;
    return new RegExp(p === "harmonyos" ? "harmony|鸿蒙" : p, "i").test(row.platform || "");
  }
  function renderEditor() {
    var box = document.getElementById("admEditor");
    if (!box) return;
    var row = state.activeId ? findRow(state.activeId) : null;
    if (!row) {
      box.innerHTML = '<p class="adm-hint" style="margin:0">还没有工具，点左侧「＋ 新增工具」。</p>';
      return;
    }
    box.innerHTML =
      '<div class="adm-edit-head">' +
        '<div class="adm-edit-title"><input id="f_name" type="text" value="' + esc(row.name || "") + '" placeholder="工具名称">' +
          '<input id="f_version" class="adm-version" type="text" value="' + esc(row.version || "") + '" placeholder="版本号"></div>' +
        '<div class="adm-edit-sub"><span>标识 <code>' + esc(row.id) + "</code></span>" +
          '<button class="adm-btn adm-btn-warn adm-btn-sm" id="admDelete" type="button">删除</button></div>' +
      "</div>" +
      '<div class="adm-sec">三个平台分别填，各拉各的接口</div>' +
      '<div class="adm-platforms">' + PLATFORMS.map(function (p) { return platformCardHtml(row, p); }).join("") + "</div>" +
      '<details class="adm-fold adm-more"><summary>更多设置（简介、更新说明、邀测截止日期、联系群、排序）</summary>' +
        '<div class="adm-grid">' +
          '<label class="adm-field span-2"><span>一句话简介</span><input id="f_summary" type="text" value="' + esc(row.summary || "") + '"></label>' +
          '<label class="adm-field span-2"><span>更新说明</span><textarea id="f_notes">' + esc(row.notes || "") + "</textarea></label>" +
          '<label class="adm-field"><span>发布日期</span><input id="f_published_at" type="text" value="' + esc(row.published_at || "") + '" placeholder="2027-01-02"></label>' +
          '<label class="adm-field"><span>排序（小在前）</span><input id="f_sort" type="number" value="' + esc(row.sort || 0) + '"></label>' +
          '<label class="adm-field"><span>邀测按钮文字</span><input id="f_beta_label" type="text" value="' + esc(row.beta_label || "申请鸿蒙邀测") + '"></label>' +
          '<label class="adm-field"><span>邀测截止日期</span><input id="f_beta_deadline" type="text" value="' + esc(row.beta_deadline || "") + '"></label>' +
          '<label class="adm-field span-2"><span>联系群 / 群号</span><input id="f_beta_group" type="text" value="' + esc(row.beta_group || "") + '"></label>' +
        "</div>" +
      "</details>" +
      '<div class="adm-actions-bar">' +
        '<button class="adm-btn" id="admSave" type="button">保存并发布</button>' +
        '<button class="adm-btn adm-btn-ghost" id="admReload" type="button">放弃改动</button>' +
        '<span class="adm-tip">Ctrl + S 保存 · 约 1 分钟后站点生效</span>' +
      "</div>";

    box.querySelectorAll("input, textarea").forEach(function (el) {
      el.addEventListener("input", markDirty);
      el.addEventListener("change", markDirty);
    });
    document.getElementById("admSave").addEventListener("click", saveActive);
    document.getElementById("admReload").addEventListener("click", function () {
      if (state.dirty && !window.confirm("确定放弃当前改动？")) return;
      loadRows().then(function () { toast("已恢复为仓库当前内容"); });
    });
    document.getElementById("admDelete").addEventListener("click", deleteActive);
    box.querySelectorAll("[data-copy]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var text = btn.getAttribute("data-copy");
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () { toast("接口地址已复制"); });
        } else {
          toast(text);
        }
      });
    });
  }

  function readForm(row) {
    var next = Object.assign({}, row);
    next.name = val("f_name").trim() || row.name || row.id;
    next.version = val("f_version").trim() || row.version || "";
    var more = {
      summary: "f_summary", notes: "f_notes", published_at: "f_published_at",
      beta_label: "f_beta_label", beta_deadline: "f_beta_deadline", beta_group: "f_beta_group"
    };
    Object.keys(more).forEach(function (k) {
      var el = document.getElementById(more[k]);
      if (el) next[k] = el.value.trim();
    });
    var sortEl = document.getElementById("f_sort");
    if (sortEl) next.sort = parseInt(sortEl.value, 10) || 0;

    var platforms = {};
    PLATFORMS.forEach(function (p) {
      var pre = "p_" + p + "_";
      if (!checked(pre + "enabled")) return;
      var cfg = Object.assign({}, (row.platforms && row.platforms[p]) || {});
      var url = val(pre + "url").trim();
      cfg.version = val(pre + "version").trim() || next.version;
      cfg.fileName = val(pre + "file_name").trim() || fileNameFromUrl(url);
      cfg.fileSize = Math.round((parseFloat(val(pre + "file_size")) || 0) * 1048576);
      cfg.sha256 = val(pre + "sha256").trim();
      cfg.publishedAt = next.published_at || cfg.publishedAt || "";
      if (p === "harmonyos") {
        cfg.mode = "beta";
        cfg.betaEnabled = !!url;
        cfg.betaUrl = url;
        cfg.betaNote = val(pre + "beta_note").trim();
        cfg.betaDeadline = next.beta_deadline || "";
        cfg.betaGroup = next.beta_group || "";
        cfg.betaLabel = next.beta_label || "申请鸿蒙邀测";
        cfg.fileReady = false;
      } else {
        cfg.downloadUrl = url;
        cfg.fileReady = !!url;
      }
      platforms[p] = cfg;
    });
    next.platforms = platforms;

    /* 主字段自动跟随平台，兼容旧接口与页面渲染，不用重复填 */
    var mainCfg = platforms.windows || platforms.android || null;
    next.download_url = mainCfg ? mainCfg.downloadUrl : "";
    next.file_name = mainCfg ? mainCfg.fileName : "";
    next.file_size = mainCfg ? mainCfg.fileSize : 0;
    next.sha256 = mainCfg ? mainCfg.sha256 : "";
    next.published_at = next.published_at || mainCfg && mainCfg.publishedAt || "";
    next.file_ready = !!next.download_url;
    next.platform = PLATFORMS.filter(function (p) { return !!platforms[p]; }).map(function (p) { return PLATFORM_NAMES[p]; }).join(" / ");
    var hp = platforms.harmonyos;
    next.beta_enabled = !!(hp && hp.mode === "beta" && hp.betaUrl);
    next.beta_label = next.beta_label || "申请鸿蒙邀测";
    next.beta_url = hp ? hp.betaUrl || "" : "";
    next.beta_note = hp ? hp.betaNote || "" : "";
    next.beta_deadline = hp ? hp.betaDeadline || "" : "";
    next.beta_group = hp ? hp.betaGroup || "" : "";
    next.updated_at = new Date().toISOString();
    return next;
  }

  async function saveActive() {
    var row = findRow(state.activeId);
    if (!row) return;
    var payload = readForm(row);
    if (!payload.name) { toast("请填写工具名称"); return; }
    var idx = state.rows.findIndex(function (r) { return r.id === row.id; });
    if (idx >= 0) state.rows[idx] = payload; else state.rows.push(payload);
    state.rows.sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); });

    var btns = [document.getElementById("admSave"), document.getElementById("admSaveTop")].filter(Boolean);
    btns.forEach(function (b) { b.disabled = true; b.textContent = "发布中…"; });
    var ok = await publish("后台更新：" + payload.id);
    btns.forEach(function (b) { b.disabled = false; b.textContent = "保存并发布"; });
    if (!ok) { renderAdmin(); return; }
    renderAdmin();
    toast("已发布到 GitHub，更新 API 已同步，约 1 分钟后生效");
  }

  async function deleteActive() {
    var row = findRow(state.activeId);
    if (!row) return;
    if (!window.confirm("确定删除「" + (row.name || row.id) + "」吗？")) return;
    state.rows = state.rows.filter(function (r) { return r.id !== row.id; });
    state.activeId = state.rows.length ? state.rows[0].id : null;
    var ok = await publish("后台删除：" + row.id);
    if (!ok) { renderAdmin(); return; }
    renderAdmin();
    toast("已删除并发布");
  }
  function addTool() {
    var id = window.prompt("新工具标识（英文，例如 mytool）：");
    if (!id) return;
    id = id.trim();
    if (!/^[a-z0-9][a-z0-9_-]*$/i.test(id)) { toast("标识只能用字母、数字、下划线和短横线"); return; }
    if (findRow(id)) { toast("这个标识已存在"); return; }
    state.rows.push({
      id: id, name: "", version: "1.0.0", platform: "", summary: "", notes: "",
      download_url: "", file_name: "", file_size: 0, sha256: "", file_ready: false,
      published_at: "", beta_enabled: false, beta_label: "申请鸿蒙邀测",
      beta_url: "", beta_note: "", beta_deadline: "", beta_group: "",
      sort: (state.rows.length + 1) * 10, platforms: {}
    });
    state.activeId = id;
    renderAdmin();
    var el = document.getElementById("f_name");
    if (el) el.focus();
  }

  /* ---------- 启动 ---------- */
  boot();
  function boot() {
    logoutBtn.addEventListener("click", signOut);
    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (state.activeId) saveActive();
      }
    });
    loadStore();
    if (state.token) loadRows(); else renderLogin();
  }
})();
