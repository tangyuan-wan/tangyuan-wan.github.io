/* 管理后台：GitHub 仓库即后端 —— 用 GitHub 令牌登录，数据直接读写仓库里的 assets/data/tools.json */
(function () {
  "use strict";

  var DEFAULT_REPO = "tangyuan-wan/tangyuan-wan.github.io";
  var DATA_PATH = "assets/data/tools.json";
  var STORE_KEY = "tangyuan_gh_admin";

  var main = document.getElementById("admMain");
  var toastEl = document.getElementById("admToast");
  var logoutBtn = document.getElementById("admLogout");

  var state = {
    repo: DEFAULT_REPO,
    branch: "main",
    token: "",
    rows: [],
    activeId: null,
    fileSha: null
  };

  /* ---------- 小工具 ---------- */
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
    toast._t = setTimeout(function () { toastEl.classList.remove("show"); }, 2400);
  }
  function parseSize(text) {
    var m = /([\d.]+)\s*MB/i.exec(String(text || ""));
    if (m) return Math.round(parseFloat(m[1]) * 1048576);
    var k = /([\d.]+)\s*KB/i.exec(String(text || ""));
    if (k) return Math.round(parseFloat(k[1]) * 1024);
    return 0;
  }
  function mbValue(bytes) {
    var n = Number(bytes) || 0;
    if (!n) return "";
    return String(Math.round((n / 1048576) * 10) / 10);
  }

  function loadStore() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return;
      var obj = JSON.parse(raw);
      if (obj && obj.token) {
        state.repo = obj.repo || DEFAULT_REPO;
        state.branch = obj.branch || "main";
        state.token = obj.token;
      }
    } catch (e) { /* 忽略本地存储异常 */ }
  }
  function saveStore() {
    localStorage.setItem(STORE_KEY, JSON.stringify({ repo: state.repo, branch: state.branch, token: state.token }));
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
  function dataApi() {
    return ghApi("/contents/" + DATA_PATH) + "?ref=" + encodeURIComponent(state.branch);
  }

  function b64Utf8(text) {
    var bytes = new TextEncoder().encode(text);
    var bin = "";
    for (var i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin);
  }
  function decodeB64Utf8(b64) {
    var bin = atob(String(b64 || "").replace(/\s/g, ""));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  /* 站点默认数据 → 数据文件（首次初始化用） */
  function seedFromLocal() {
    var tools = Array.isArray(window.TOOLS) ? window.TOOLS : [];
    return tools.map(function (t, i) {
      var b = t.beta || {};
      return {
        id: String(t.id),
        name: t.name || String(t.id),
        version: t.version || "",
        platform: t.platform || "",
        summary: t.tagline || "",
        notes: t.releaseNotes || "",
        download_url: t.downloadUrl || "",
        file_name: t.fileName || "",
        file_size: parseSize(t.size),
        sha256: t.sha256 || "",
        file_ready: t.fileReady !== false,
        published_at: t.updated || "",
        beta_enabled: !!b.enabled,
        beta_label: b.label || "申请鸿蒙邀测",
        beta_url: b.url || "",
        beta_note: b.note || "",
        beta_deadline: b.deadline || "",
        beta_group: b.group || "",
        sort: (i + 1) * 10
      };
    });
  }

  /* ---------- 登录 ---------- */
  function renderLogin(message, ok) {
    main.innerHTML =
      '<section class="adm-card adm-login">' +
        "<h1>管理员登录</h1>" +
        '<p class="adm-hint">本站后端就是 GitHub 仓库：数据保存在仓库的 <code>' + DATA_PATH + '</code>，保存即直接提交到仓库。用对这个仓库有写入权限的 Fine-grained PAT（Personal Access Token，只需勾选 Contents 读写）登录。</p>' +
        '<form id="admLoginForm" novalidate>' +
          '<label class="adm-field"><span>GitHub 仓库</span>' +
            '<input id="admRepo" type="text" value="' + esc(state.repo || DEFAULT_REPO) + '" placeholder="用户名/仓库名"></label>' +
          '<label class="adm-field span-2"><span>GitHub 访问令牌（Fine-grained PAT）</span>' +
            '<input id="admToken" type="password" autocomplete="off" placeholder="粘贴令牌，例如 github_pat_…"></label>' +
          '<p class="adm-err' + (ok ? " adm-ok" : "") + '" id="admErr">' + esc(message || "") + "</p>" +
          '<button class="adm-btn adm-btn-block" id="admLoginBtn" type="submit">登录</button>' +
        "</form>" +
        '<p class="adm-hint" style="margin-top:12px">令牌只保存在本浏览器里，不会提交到仓库或发送给其他人。</p>' +
      "</section>";

    document.getElementById("admLoginForm").addEventListener("submit", async function (ev) {
      ev.preventDefault();
      var repo = (document.getElementById("admRepo").value || "").trim() || DEFAULT_REPO;
      var token = (document.getElementById("admToken").value || "").trim();
      var errEl = document.getElementById("admErr");
      errEl.classList.remove("adm-ok");
      if (!/^[^/\s]+\/[^/\s]+$/.test(repo)) { errEl.textContent = "仓库格式应为 用户名/仓库名"; return; }
      if (!token) { errEl.textContent = "请粘贴 GitHub 访问令牌"; return; }
      var btn = document.getElementById("admLoginBtn");
      btn.disabled = true;
      btn.textContent = "登录中…";
      try {
        var res = await fetch("https://api.github.com/repos/" + repo, {
          headers: { "Authorization": "Bearer " + token, "Accept": "application/vnd.github+json" }
        });
        if (res.status === 401) throw new Error("令牌无效或已过期，请重新生成");
        if (res.status === 404) throw new Error("找不到该仓库，或令牌没有勾选这个仓库");
        if (!res.ok) throw new Error("GitHub 校验失败（HTTP " + res.status + "）");
        var info = await res.json();
        var perms = info.permissions || {};
        if (!perms.push) throw new Error("这个令牌没有该仓库的写入权限，请勾选 Contents: Read and write");
        state.repo = repo;
        state.branch = "main";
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
    state.fileSha = null;
    logoutBtn.hidden = true;
    renderLogin();
  }

  /* ---------- 数据：直接读写仓库里的 tools.json ---------- */
  async function loadRows() {
    main.innerHTML = '<div class="adm-loading">正在读取仓库数据…</div>';
    var res;
    try {
      res = await fetch(dataApi(), { headers: ghHeaders() });
    } catch (e) {
      main.innerHTML = '<section class="adm-card adm-login"><h1>读取失败</h1><p class="adm-hint">网络错误，请稍后重试。</p><button class="adm-btn adm-btn-block" id="admRetry" type="button">重试</button></section>';
      var r0 = document.getElementById("admRetry");
      if (r0) r0.addEventListener("click", loadRows);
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
      /* 数据文件还不存在：用站点默认数据初始化 */
      state.rows = seedFromLocal();
      state.fileSha = null;
      var ok = await commitData("初始化站点数据文件 " + DATA_PATH);
      if (!ok) {
        main.innerHTML = '<section class="adm-card adm-login"><h1>初始化失败</h1><p class="adm-hint">无法创建 ' + esc(DATA_PATH) + '，请确认令牌有 Contents 写入权限。</p><button class="adm-btn adm-btn-block" id="admRetry" type="button">重试</button></section>';
        var r1 = document.getElementById("admRetry");
        if (r1) r1.addEventListener("click", loadRows);
        return;
      }
      toast("已创建数据文件并提交到仓库");
    } else if (res.ok) {
      var meta = await res.json();
      state.fileSha = meta.sha || null;
      var text = meta.content ? decodeB64Utf8(meta.content) : "[]";
      try {
        var parsed = JSON.parse(text);
        state.rows = Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        main.innerHTML = '<section class="adm-card adm-login"><h1>数据文件格式错误</h1><p class="adm-hint">' + esc(DATA_PATH) + ' 不是合法的 JSON 数组，请先在仓库里修复它。</p></section>';
        return;
      }
    } else {
      main.innerHTML = '<section class="adm-card adm-login"><h1>读取失败</h1><p class="adm-hint">GitHub 返回 HTTP ' + res.status + '，请稍后重试。</p><button class="adm-btn adm-btn-block" id="admRetry" type="button">重试</button></section>';
      var r2 = document.getElementById("admRetry");
      if (r2) r2.addEventListener("click", loadRows);
      return;
    }

    logoutBtn.hidden = false;
    state.rows.sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); });
    if (!state.activeId || !findRow(state.activeId)) {
      state.activeId = state.rows.length ? state.rows[0].id : null;
    }
    renderAdmin();
  }

  function findRow(id) {
    for (var i = 0; i < state.rows.length; i++) if (state.rows[i].id === id) return state.rows[i];
    return null;
  }

  async function commitData(message) {
    var payload = {
      message: message,
      content: b64Utf8(JSON.stringify(state.rows, null, 2) + "\n"),
      branch: state.branch
    };
    if (state.fileSha) payload.sha = state.fileSha;
    try {
      var res = await fetch(ghApi("/contents/" + DATA_PATH), {
        method: "PUT",
        headers: ghHeaders(),
        body: JSON.stringify(payload)
      });
      if (res.status === 401 || res.status === 403) {
        toast("令牌失效或没有写入权限，请重新登录");
        clearStore();
        state.token = "";
        logoutBtn.hidden = true;
        renderLogin("令牌已失效，请重新登录");
        return false;
      }
      if (!res.ok) {
        var detail = "";
        try { detail = (await res.json()).message || ""; } catch (e) { /* ignore */ }
        toast("提交 GitHub 失败（HTTP " + res.status + "）" + (detail ? "：" + detail : ""));
        return false;
      }
      var data = await res.json();
      if (data && data.content && data.content.sha) state.fileSha = data.content.sha;
      return true;
    } catch (e) {
      toast("网络错误，提交 GitHub 失败");
      return false;
    }
  }

  /* 后台保存后同步刷新软件更新 API，保证客户端拉取到的永远是最新版 */
  function fmtSize(n) {
    var v = Number(n) || 0;
    if (!v) return "";
    if (v >= 1048576) return (v / 1048576).toFixed(1).replace(/\.0$/, "") + " MB";
    if (v >= 1024) return (v / 1024).toFixed(0) + " KB";
    return v + " B";
  }
  var PLATFORMS = ["windows", "android", "harmonyos"];
  var PLATFORM_NAMES = { windows: "Windows", android: "Android", harmonyos: "HarmonyOS" };
  function supportedPlatforms(row) {
    if (row.platforms && Object.keys(row.platforms).length) {
      return PLATFORMS.filter(function (p) { return !!row.platforms[p]; });
    }
    return PLATFORMS.filter(function (p) {
      return new RegExp(p === "harmonyos" ? "harmony|鸿蒙" : p, "i").test(row.platform || "");
    });
  }
  function isBetaPlatform(row, p, cfg) {
    return p === "harmonyos" && (cfg.mode === "beta" || (row.beta_enabled && !cfg.downloadUrl));
  }
  function toApiEntry(row, base) {
    var defaults = (window.TOOLS || []).find(function (t) { return t.id === row.id; }) || {};
    return {
      id: row.id,
      name: row.name || "",
      version: row.version || "",
      versionCode: defaults.versionCode || 0,
      publishedAt: row.published_at || "",
      platform: row.platform || "",
      platforms: supportedPlatforms(row),
      fileName: row.file_name || "",
      size: fmtSize(row.file_size),
      sha256: row.sha256 || "",
      downloadUrl: row.download_url || "",
      checkUrl: base + "/api/update/" + row.id + ".json",
      latestDownloadUrl: base + "/api/download/" + row.id,
      releasePage: base + "/#/download/" + row.id,
      releaseNotes: row.notes || "",
      mandatory: !!defaults.mandatory,
      fileReady: row.file_ready !== false
    };
  }
  function toPlatformEntry(row, p, base) {
    var cfg = (row.platforms && row.platforms[p]) || {};
    var defaults = (window.TOOLS || []).find(function (t) { return t.id === row.id; }) || {};
    var beta = isBetaPlatform(row, p, cfg);
    var url = beta ? (cfg.betaUrl || row.beta_url || "") : (cfg.downloadUrl || row.download_url || "");
    var ready = beta
      ? (cfg.betaEnabled !== false && row.beta_enabled !== false && !!url)
      : (cfg.fileReady !== undefined ? !!cfg.fileReady : row.file_ready !== false);
    var entry = {
      schemaVersion: 1,
      id: row.id,
      name: row.name || row.id,
      platform: p,
      platformName: PLATFORM_NAMES[p],
      distribution: beta ? "beta" : "package",
      version: cfg.version || row.version || "",
      versionCode: defaults.versionCode || 0,
      publishedAt: cfg.publishedAt || row.published_at || "",
      fileName: cfg.fileName || (beta ? "" : (row.file_name || "")),
      size: cfg.fileSize ? fmtSize(cfg.fileSize) : (beta ? "" : fmtSize(row.file_size)),
      sha256: cfg.sha256 || (beta ? "" : (row.sha256 || "")),
      downloadUrl: url,
      checkUrl: base + "/api/update/" + row.id + "/" + p + ".json",
      latestDownloadUrl: base + "/api/download/" + row.id + "/" + p,
      releasePage: base + "/#/download/" + row.id,
      releaseNotes: beta ? (cfg.betaNote || row.beta_note || "") : (row.notes || ""),
      mandatory: !!defaults.mandatory,
      fileReady: ready
    };
    if (beta) {
      entry.beta = {
        enabled: cfg.betaEnabled !== false && row.beta_enabled !== false,
        label: cfg.betaLabel || row.beta_label || "申请鸿蒙邀测",
        url: url,
        note: cfg.betaNote || row.beta_note || "",
        deadline: cfg.betaDeadline || row.beta_deadline || "",
        group: cfg.betaGroup || row.beta_group || ""
      };
    }
    return entry;
  }
  function platformDownloadPage(row, p, base) {
    var apiPath = "/api/update/" + row.id + "/" + p + ".json";
    return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<meta name="robots" content="noindex"><title>正在获取' + PLATFORM_NAMES[p] + '最新版 · ' + esc(row.name || row.id) + '</title>' +
      '<style>body{font:15px/1.7 system-ui,sans-serif;background:#f5f8f7;color:#203b37;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0}' +
      'main{background:#fff;border-radius:16px;padding:28px 32px;box-shadow:0 8px 30px rgba(13,110,99,.1);text-align:center}a{color:#0d6e63}</style></head><body><main>' +
      '<h2>' + esc(row.name || row.id) + ' · ' + PLATFORM_NAMES[p] + '</h2><p id="msg">正在获取最新版本…</p>' +
      '<p><a href="' + base + '/#/download/' + esc(row.id) + '">前往下载页</a> · <a href="' + base + apiPath + '">查看更新信息</a></p></main><script>' +
      '(async function(){var id=' + JSON.stringify(row.id) + ',p=' + JSON.stringify(p) + ',base=' + JSON.stringify(base) + ';' +
      'var r=await fetch(base+"/assets/data/tools.json?t="+Date.now(),{cache:"no-store"});if(!r.ok)return;' +
      'var rows=await r.json(),row=rows.find(function(x){return x.id===id;});if(!row)return;' +
      'var cfg=(row.platforms&&row.platforms[p])||{};var beta=p==="harmonyos"&&(cfg.mode==="beta"||(row.beta_enabled&&!cfg.downloadUrl));' +
      'var url=beta?(cfg.betaUrl||row.beta_url):(cfg.downloadUrl||row.download_url);' +
      'var ready=beta?(cfg.betaEnabled!==false&&row.beta_enabled!==false&&!!url):(cfg.fileReady!==undefined?cfg.fileReady:row.file_ready!==false);' +
      'if(ready!==false&&url){location.replace(url);}else{document.getElementById("msg").textContent="安装包或邀测链接尚未开放";}})();' +
      '</script></body></html>\n';
  }
  async function putFile(rel, text, message) {
    var url = ghApi("/contents/" + rel);
    var sha = null;
    var head = await fetch(url + "?ref=" + encodeURIComponent(state.branch), { headers: ghHeaders() });
    if (head.ok) { var meta = await head.json(); sha = meta.sha || null; }
    else if (head.status !== 404) throw new Error("HTTP " + head.status);
    var payload = { message: message, content: b64Utf8(text), branch: state.branch };
    if (sha) payload.sha = sha;
    var put = await fetch(url, { method: "PUT", headers: ghHeaders(), body: JSON.stringify(payload) });
    if (!put.ok) throw new Error("HTTP " + put.status);
  }
  async function syncApiFiles() {
    var base = (location.origin || "https://tangyuan-wan.github.io").replace(/\/+$/, "");
    var entries = state.rows.map(function (r) { return toApiEntry(r, base); });
    var index = {
      schemaVersion: 1,
      updatedAt: new Date().toISOString().slice(0, 10),
      siteUrl: base + "/",
      tools: entries
    };
    await putFile("api/update.json", JSON.stringify(index, null, 2) + "\n", "后台同步更新 API 清单");
    var buckets = { windows: [], android: [], harmonyos: [] };
    for (var i = 0; i < state.rows.length; i++) {
      var row = state.rows[i];
      await putFile("api/update/" + row.id + ".json",
        JSON.stringify(Object.assign({ schemaVersion: 1 }, entries[i]), null, 2) + "\n",
        "后台同步更新 API：" + row.id);
      supportedPlatforms(row).forEach(function (p) {
        var pEntry = toPlatformEntry(row, p, base);
        buckets[p].push(pEntry);
      });
    }
    for (var j = 0; j < state.rows.length; j++) {
      var r2 = state.rows[j];
      var plats = supportedPlatforms(r2);
      for (var k = 0; k < plats.length; k++) {
        var p2 = plats[k];
        await putFile("api/update/" + r2.id + "/" + p2 + ".json",
          JSON.stringify(toPlatformEntry(r2, p2, base), null, 2) + "\n",
          "后台同步更新 API：" + r2.id + " / " + p2);
        await putFile("api/download/" + r2.id + "/" + p2 + "/index.html",
          platformDownloadPage(r2, p2, base),
          "后台同步下载跳转页：" + r2.id + " / " + p2);
      }
    }
    for (var m = 0; m < PLATFORMS.length; m++) {
      var p3 = PLATFORMS[m];
      var doc = {
        schemaVersion: 1,
        platform: p3,
        platformName: PLATFORM_NAMES[p3],
        updatedAt: index.updatedAt,
        siteUrl: base + "/",
        tools: buckets[p3]
      };
      await putFile("api/platform/" + p3 + ".json", JSON.stringify(doc, null, 2) + "\n", "后台同步平台总表：" + p3);
    }
    return true;
  }

  /* ---------- 后台主界面 ---------- */
  function renderAdmin(banner) {
    var listHtml = state.rows.map(function (r) {
      var active = r.id === state.activeId;
      return '<li><button class="adm-item' + (active ? " is-active" : "") + '" type="button" data-pick="' + esc(r.id) + '">' +
        "<span>" + esc(r.name || r.id) + "</span>" +
        (r.beta_enabled ? "<small>邀测</small>" : "") +
        "</button></li>";
    }).join("");

    main.innerHTML =
      (banner ? banner : "") +
      '<div class="adm-title-row" style="margin:0 0 14px">' +
        '<span class="adm-sub" style="margin:0">后端：GitHub 仓库 <code>' + esc(state.repo) + '</code> · 数据文件 <code>' + DATA_PATH + '</code>（保存即提交，约 1 分钟后站点生效）</span>' +
        '<span class="adm-save-state" id="admSaveState"></span>' +
      "</div>" +
      '<div class="adm-workspace">' +
        '<aside class="adm-aside">' +
          '<div class="adm-card" style="padding:12px">' +
            '<div class="adm-list">' + listHtml + "</div>" +
            '<button class="adm-btn adm-btn-ghost adm-btn-block" id="admAddTool" type="button" style="margin-top:10px">＋ 新增工具</button>' +
          "</div>" +
        "</aside>" +
        '<section class="adm-card" id="admEditor"></section>' +
      "</div>";

    document.querySelectorAll("[data-pick]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.activeId = btn.getAttribute("data-pick");
        renderAdmin();
      });
    });
    var addBtn = document.getElementById("admAddTool");
    if (addBtn) addBtn.addEventListener("click", addTool);
    renderEditor();
  }

  function platformFieldsHtml(row) {
    var pf = row.platforms || {};
    return PLATFORMS.map(function (p) {
      var cfg = pf[p] || {};
      var pre = "p_" + p + "_";
      var enabled = !!pf[p];
      var beta = p === "harmonyos" && cfg.mode === "beta";
      return '<div class="adm-sec" style="margin-top:14px">' + PLATFORM_NAMES[p] + ' 独立更新接口</div>' +
        '<div class="adm-grid">' +
          '<div class="span-2"><label class="adm-check"><input id="' + pre + 'enabled" type="checkbox"' + (enabled ? " checked" : "") + '> 启用 ' + PLATFORM_NAMES[p] + ' 独立接口（<code>/api/update/' + esc(row.id) + '/' + p + '.json</code>）</label></div>' +
          (p === "harmonyos" ? '<div class="span-2"><label class="adm-check"><input id="' + pre + 'beta" type="checkbox"' + (beta ? " checked" : "") + '> 走邀测分发：该平台接口直接返回上面的「邀测链接」，不提供安装包</label></div>' : "") +
          '<label class="adm-field"><span>该平台安装包文件名</span>' +
            '<input id="' + pre + 'file_name" type="text" value="' + esc(cfg.fileName || "") + '"></label>' +
          '<label class="adm-field"><span>该平台文件大小（MB）</span>' +
            '<input id="' + pre + 'file_size" type="number" min="0" step="0.1" value="' + esc(mbValue(cfg.fileSize)) + '"></label>' +
          '<label class="adm-field span-2"><span>该平台 SHA-256 校验值</span>' +
            '<input id="' + pre + 'sha256" type="text" value="' + esc(cfg.sha256 || "") + '"></label>' +
          '<label class="adm-field span-2"><span>该平台安装包下载链接（GitHub Releases 直链）</span>' +
            '<input id="' + pre + 'download_url" type="url" value="' + esc(cfg.downloadUrl || "") + '" placeholder="https://github.com/…/releases/download/…"></label>' +
          '<div class="span-2"><label class="adm-check"><input id="' + pre + 'file_ready" type="checkbox"' + (cfg.fileReady ? " checked" : "") + '> 该平台安装包已就绪</label></div>' +
        "</div>";
    }).join("");
  }

  function renderEditor() {
    var box = document.getElementById("admEditor");
    if (!box) return;
    var row = state.activeId ? findRow(state.activeId) : null;
    if (!row) {
      box.innerHTML = '<p class="adm-hint" style="margin:0">还没有工具条目。点左侧「＋ 新增工具」添加。</p>';
      return;
    }
    var isNew = !!row.__new;
    box.innerHTML =
      '<div class="adm-title-row">' +
        "<h2>" + esc(row.name || "未命名工具") + "</h2>" +
        '<button class="adm-btn adm-btn-warn" id="admDelete" type="button">删除条目</button>' +
      "</div>" +
      '<p class="adm-sub">留空的项会沿用站点默认文案；保存后会直接提交到 GitHub 仓库，站点约 1 分钟后更新。</p>' +
      '<div class="adm-grid">' +
        '<label class="adm-field"><span>工具标识（英文，新建后不建议修改）</span>' +
          '<input id="f_id" type="text" value="' + esc(row.id) + '"' + (isNew ? "" : " readonly") + '></label>' +
        '<label class="adm-field"><span>名称</span>' +
          '<input id="f_name" type="text" value="' + esc(row.name || "") + '"></label>' +
        '<label class="adm-field"><span>版本号</span>' +
          '<input id="f_version" type="text" value="' + esc(row.version || "") + '" placeholder="例如 1.2.0"></label>' +
        '<label class="adm-field"><span>适用平台</span>' +
          '<input id="f_platform" type="text" value="' + esc(row.platform || "") + '" placeholder="例如 Windows 10 / 11 · HarmonyOS"></label>' +
        '<label class="adm-field span-2"><span>一句话简介</span>' +
          '<input id="f_summary" type="text" value="' + esc(row.summary || "") + '"></label>' +
        '<label class="adm-field span-2"><span>更新说明</span>' +
          '<textarea id="f_notes">' + esc(row.notes || "") + "</textarea></label>" +
      "</div>" +

      '<div class="adm-sec">安装包</div>' +
      '<div class="adm-grid">' +
        '<label class="adm-field span-2"><span>安装包下载链接</span>' +
          '<input id="f_download_url" type="url" value="' + esc(row.download_url || "") + '" placeholder="https://…"></label>' +
        '<label class="adm-field"><span>安装包文件名</span>' +
          '<input id="f_file_name" type="text" value="' + esc(row.file_name || "") + '"></label>' +
        '<label class="adm-field"><span>文件大小（MB）</span>' +
          '<input id="f_file_size" type="number" min="0" step="0.1" value="' + esc(mbValue(row.file_size)) + '"></label>' +
        '<label class="adm-field span-2"><span>SHA-256 校验值</span>' +
          '<input id="f_sha256" type="text" value="' + esc(row.sha256 || "") + '"></label>' +
        '<label class="adm-field"><span>发布日期</span>' +
          '<input id="f_published_at" type="text" value="' + esc(row.published_at || "") + '" placeholder="2026-12-31"></label>' +
        '<label class="adm-field"><span>排序权重（小在前）</span>' +
          '<input id="f_sort" type="number" value="' + esc(row.sort || 0) + '"></label>' +
        '<div class="span-2"><label class="adm-check"><input id="f_file_ready" type="checkbox"' + (row.file_ready ? " checked" : "") + "> 安装包已就绪，显示下载按钮</label></div>" +
      "</div>" +

      '<div class="adm-sec">鸿蒙版邀测</div>' +
      '<div class="adm-grid">' +
        '<div class="span-2"><label class="adm-check"><input id="f_beta_enabled" type="checkbox"' + (row.beta_enabled ? " checked" : "") + "> 在工具卡片和下载页显示「申请鸿蒙邀测」</label></div>" +
        '<label class="adm-field"><span>按钮文字</span>' +
          '<input id="f_beta_label" type="text" value="' + esc(row.beta_label || "申请鸿蒙邀测") + '"></label>' +
        '<label class="adm-field"><span>截止日期（选填）</span>' +
          '<input id="f_beta_deadline" type="text" value="' + esc(row.beta_deadline || "") + '" placeholder="2027-01-15"></label>' +
        '<label class="adm-field span-2"><span>邀测链接</span>' +
          '<input id="f_beta_url" type="url" value="' + esc(row.beta_url || "") + '" placeholder="华为应用市场邀测链接 https://…"></label>' +
        '<label class="adm-field span-2"><span>邀测说明</span>' +
          '<textarea id="f_beta_note">' + esc(row.beta_note || "") + "</textarea></label>" +
        '<label class="adm-field span-2"><span>联系群 / 群号（选填）</span>' +
          '<input id="f_beta_group" type="text" value="' + esc(row.beta_group || "") + '" placeholder="例如 QQ 群 123456789"></label>' +
      "</div>" +

      platformFieldsHtml(row) +

      '<div class="adm-actions-bar">' +
        '<button class="adm-btn" id="admSave" type="button">保存并提交到 GitHub</button>' +
        '<button class="adm-btn adm-btn-ghost" id="admReload" type="button">放弃改动</button>' +
      "</div>";

    document.getElementById("admSave").addEventListener("click", saveActive);
    document.getElementById("admReload").addEventListener("click", function () {
      loadRows().then(function () { toast("已恢复为仓库当前内容"); });
    });
    document.getElementById("admDelete").addEventListener("click", deleteActive);
  }

  function readForm(row) {
    function v(id) {
      var el = document.getElementById(id);
      return el ? el.value : "";
    }
    function c(id) {
      var el = document.getElementById(id);
      return !!(el && el.checked);
    }
    var platforms = {};
    PLATFORMS.forEach(function (p) {
      var pre = "p_" + p + "_";
      if (!c(pre + "enabled")) return;
      var cfg = {
        version: v("f_version").trim(),
        fileName: v(pre + "file_name").trim(),
        fileSize: Math.round((parseFloat(v(pre + "file_size")) || 0) * 1048576),
        sha256: v(pre + "sha256").trim(),
        downloadUrl: v(pre + "download_url").trim(),
        fileReady: c(pre + "file_ready"),
        publishedAt: v("f_published_at").trim()
      };
      if (p === "harmonyos" && c(pre + "beta")) {
        cfg.mode = "beta";
        cfg.betaEnabled = c("f_beta_enabled");
        cfg.betaLabel = v("f_beta_label").trim() || "申请鸿蒙邀测";
        cfg.betaUrl = v("f_beta_url").trim();
        cfg.betaNote = v("f_beta_note").trim();
        cfg.betaDeadline = v("f_beta_deadline").trim();
        cfg.betaGroup = v("f_beta_group").trim();
      }
      platforms[p] = cfg;
    });
    return {
      id: String(v("f_id") || row.id).trim(),
      name: v("f_name").trim() || row.name || row.id,
      version: v("f_version").trim(),
      platform: v("f_platform").trim(),
      summary: v("f_summary").trim(),
      notes: v("f_notes").trim(),
      download_url: v("f_download_url").trim(),
      file_name: v("f_file_name").trim(),
      file_size: Math.round((parseFloat(v("f_file_size")) || 0) * 1048576),
      sha256: v("f_sha256").trim(),
      file_ready: c("f_file_ready"),
      published_at: v("f_published_at").trim(),
      sort: parseInt(v("f_sort"), 10) || 0,
      beta_enabled: c("f_beta_enabled"),
      beta_label: v("f_beta_label").trim() || "申请鸿蒙邀测",
      beta_url: v("f_beta_url").trim(),
      beta_note: v("f_beta_note").trim(),
      beta_deadline: v("f_beta_deadline").trim(),
      beta_group: v("f_beta_group").trim(),
      platforms: platforms,
      updated_at: new Date().toISOString()
    };
  }

  async function saveActive() {
    var row = findRow(state.activeId);
    if (!row) return;
    var payload = readForm(row);
    if (!payload.id) { toast("请填写工具标识"); return; }
    if (/[^\w-]/.test(payload.id)) { toast("工具标识只能包含字母、数字、下划线和短横线"); return; }
    var btn = document.getElementById("admSave");
    var stateEl = document.getElementById("admSaveState");
    btn.disabled = true;
    if (stateEl) stateEl.textContent = "正在提交到 GitHub…";
    var idx = state.rows.findIndex(function (r) { return r.id === row.id; });
    if (payload.id !== row.id && idx >= 0) state.rows.splice(idx, 1);
    if (idx >= 0) state.rows[idx] = payload; else state.rows.push(payload);
    state.rows.sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); });
    state.activeId = payload.id;
    var ok = await commitData("后台更新工具信息：" + payload.id);
    if (ok) {
      try { await syncApiFiles(); } catch (e) { toast("数据已提交，但更新 API 同步失败：" + (e.message || "请稍后重试")); }
    }
    btn.disabled = false;
    if (!ok) return;
    if (stateEl) stateEl.textContent = "已提交，约 1 分钟后生效";
    renderAdmin();
    toast("已提交到 GitHub，更新 API 已同步，约 1 分钟后生效");
  }

  async function deleteActive() {
    var row = findRow(state.activeId);
    if (!row) return;
    if (!window.confirm("确定删除「" + (row.name || row.id) + "」吗？保存后会从站点上移除这条工具的云端数据。")) return;
    state.rows = state.rows.filter(function (r) { return r.id !== row.id; });
    state.activeId = state.rows.length ? state.rows[0].id : null;
    var ok = await commitData("后台删除工具：" + row.id);
    if (!ok) return;
    try { await syncApiFiles(); } catch (e) { toast("条目已删除，但更新 API 同步失败"); }
    renderAdmin();
    toast("已删除并提交到 GitHub");
  }

  function addTool() {
    var id = window.prompt("新工具标识（英文，例如 mytool）：");
    if (!id) return;
    id = id.trim();
    if (!/^[a-z0-9][a-z0-9_-]*$/i.test(id)) { toast("标识只能用字母、数字、下划线和短横线"); return; }
    if (findRow(id)) { toast("这个标识已经存在"); return; }
    state.rows.push({
      __new: true, id: id, name: "", version: "1.0.0", platform: "", summary: "", notes: "",
      download_url: "", file_name: "", file_size: 0, sha256: "", file_ready: false, published_at: "",
      beta_enabled: false, beta_label: "申请鸿蒙邀测", beta_url: "", beta_note: "", beta_deadline: "", beta_group: "",
      sort: (state.rows.length + 1) * 10
    });
    state.activeId = id;
    renderAdmin();
  }

  /* ---------- 启动 ---------- */
  function boot() {
    logoutBtn.addEventListener("click", signOut);
    loadStore();
    if (state.token) {
      loadRows();
    } else {
      renderLogin();
    }
  }

  boot();
})();
