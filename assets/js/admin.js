/* 管理后台：邮箱验证码登录 → 管理员校验 → 编辑安装包与鸿蒙邀测信息 */
(function () {
  "use strict";

  var cloud = window.SiteCloud && window.SiteCloud.cloud;
  var main = document.getElementById("admMain");
  var toastEl = document.getElementById("admToast");
  var logoutBtn = document.getElementById("admLogout");

  var state = {
    session: null,
    isAdmin: false,
    rows: [],
    activeId: null,
    pendingOtp: null,
    busy: false,
    settings: { repo: "tangyuan-wan/tangyuan-wan.github.io", branch: "main", token: "" }
  };

  var DEFAULT_REPO = "tangyuan-wan/tangyuan-wan.github.io";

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

  /* 站点默认数据 → 云端行（首次初始化用） */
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
        '<p class="adm-hint">用邮箱验证码登录。第一个登录的账号会自动成为管理员，之后只有该账号能修改站点内容。</p>' +
        '<form id="admLoginForm" novalidate>' +
          '<label class="adm-field"><span>管理员邮箱</span>' +
            '<input id="admEmail" type="email" autocomplete="email" placeholder="name@example.com"></label>' +
          '<div class="adm-row">' +
            '<label class="adm-field"><span>邮箱验证码</span>' +
              '<input id="admCode" type="text" inputmode="numeric" autocomplete="one-time-code" placeholder="6 位数字"></label>' +
            '<button class="adm-btn adm-btn-ghost" id="admSend" type="button">获取验证码</button>' +
          "</div>" +
          '<p class="adm-err' + (ok ? " adm-ok" : "") + '" id="admErr">' + esc(message || "") + "</p>" +
          '<button class="adm-btn adm-btn-block" id="admLoginBtn" type="submit">登录 / 注册</button>' +
        "</form>" +
      "</section>";

    var emailEl = document.getElementById("admEmail");
    var codeEl = document.getElementById("admCode");
    var sendBtn = document.getElementById("admSend");
    var errEl = document.getElementById("admErr");

    sendBtn.addEventListener("click", async function () {
      var email = (emailEl.value || "").trim();
      errEl.classList.remove("adm-ok");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errEl.textContent = "请输入正确的邮箱地址";
        return;
      }
      sendBtn.disabled = true;
      sendBtn.textContent = "发送中…";
      try {
        var sent = await cloud.auth.sendOtp({ email: email });
        if (sent.error) throw sent.error;
        state.pendingOtp = {
          email: email,
          verificationId: sent.data.verificationId,
          isExistingUser: sent.data.isExistingUser
        };
        errEl.textContent = "验证码已发送，请查收邮件";
        errEl.classList.add("adm-ok");
        sendBtn.textContent = "重新发送";
        codeEl.focus();
      } catch (e) {
        errEl.textContent = (e && e.message) || "验证码发送失败，请稍后再试";
        sendBtn.textContent = "获取验证码";
      } finally {
        sendBtn.disabled = false;
      }
    });

    document.getElementById("admLoginForm").addEventListener("submit", async function (ev) {
      ev.preventDefault();
      var email = (emailEl.value || "").trim();
      var code = (codeEl.value || "").trim();
      var pending = state.pendingOtp;
      errEl.classList.remove("adm-ok");
      if (!pending || pending.email !== email) {
        errEl.textContent = "请先获取当前邮箱的验证码";
        return;
      }
      if (!code) {
        errEl.textContent = "请输入邮箱验证码";
        return;
      }
      var btn = document.getElementById("admLoginBtn");
      btn.disabled = true;
      btn.textContent = "登录中…";
      try {
        var done = await cloud.auth.verifyOtp({
          email: pending.email,
          verificationId: pending.verificationId,
          isExistingUser: pending.isExistingUser,
          token: code
        });
        if (done.error) throw done.error;
        state.pendingOtp = null;
        await afterSignIn();
      } catch (e) {
        errEl.textContent = (e && e.message) || "登录失败，请检查验证码";
        btn.disabled = false;
        btn.textContent = "登录 / 注册";
      }
    });
  }

  function renderNotAdmin() {
    main.innerHTML =
      '<section class="adm-card adm-login">' +
        "<h1>没有管理权限</h1>" +
        '<p class="adm-hint">当前账号不是管理员。管理员名额已被首个登录的账号占用；如需更换，请先在云数据库里清空 site_admins 表再重新登录。</p>' +
        '<button class="adm-btn adm-btn-block" id="admSwitch" type="button">退出并换一个账号</button>' +
      "</section>";
    document.getElementById("admSwitch").addEventListener("click", signOut);
  }

  async function afterSignIn() {
    var res = await cloud.database.rpc("wb_claim_admin", { p_name: "" });
    if (res.error) {
      toast("管理员校验失败：" + (res.error.message || "请稍后再试"));
      renderNotAdmin();
      return;
    }
    state.isAdmin = res.data === true;
    if (!state.isAdmin) {
      logoutBtn.hidden = false;
      renderNotAdmin();
      return;
    }
    logoutBtn.hidden = false;
    await loadSettings();
    await loadRows();
  }

  async function signOut() {
    try { await cloud.auth.signOut(); } catch (e) { /* ignore */ }
    state.session = null;
    state.isAdmin = false;
    state.rows = [];
    state.activeId = null;
    logoutBtn.hidden = true;
    renderLogin();
  }

  /* ---------- 数据 ---------- */
  async function loadRows() {
    main.innerHTML = '<div class="adm-loading">正在读取云端数据…</div>';
    var res = await cloud.database.from("site_tools").select("*").order("sort", { ascending: true });
    if (res.error) {
      main.innerHTML = '<section class="adm-card adm-login"><h1>读取失败</h1><p class="adm-hint">' +
        esc(res.error.message || "请稍后重试") + '</p><button class="adm-btn adm-btn-block" id="admRetry" type="button">重试</button></section>';
      var retry = document.getElementById("admRetry");
      if (retry) retry.addEventListener("click", loadRows);
      return;
    }
    state.rows = res.data || [];
    if (!state.rows.length) {
      var seeds = seedFromLocal();
      if (seeds.length) {
        var up = await cloud.database.from("site_tools").upsert(seeds, { onConflict: "id" }).select();
        if (!up.error && up.data) state.rows = up.data.slice().sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); });
      }
    }
    if (!state.activeId || !findRow(state.activeId)) {
      state.activeId = state.rows.length ? state.rows[0].id : null;
    }
    renderAdmin();
  }

  function findRow(id) {
    for (var i = 0; i < state.rows.length; i++) if (state.rows[i].id === id) return state.rows[i];
    return null;
  }

  /* ---------- 同步到 GitHub Pages：把云端数据写成静态快照 ---------- */
  async function loadSettings() {
    try {
      var res = await cloud.database.from("site_settings").select("key, value");
      if (res.error) return;
      (res.data || []).forEach(function (row) {
        if (row.key === "github_repo" && row.value) state.settings.repo = row.value;
        if (row.key === "github_branch" && row.value) state.settings.branch = row.value;
        if (row.key === "github_token" && row.value) state.settings.token = row.value;
      });
    } catch (e) { /* 读不到设置就用默认值 */ }
  }

  async function saveSettings() {
    var repo = (document.getElementById("s_repo").value || "").trim() || DEFAULT_REPO;
    var branch = (document.getElementById("s_branch").value || "").trim() || "main";
    var tokenInput = document.getElementById("s_token");
    var token = (tokenInput.value || "").trim() || state.settings.token;
    if (!/^[^/\s]+\/[^/\s]+$/.test(repo)) { toast("仓库格式应为 用户名/仓库名"); return; }
    var msgEl = document.getElementById("s_msg");
    msgEl.textContent = "保存中…";
    var payload = [
      { key: "github_repo", value: repo },
      { key: "github_branch", value: branch },
      { key: "github_token", value: token }
    ];
    var res = await cloud.database.from("site_settings").upsert(payload, { onConflict: "key" }).select();
    if (res.error || !res.data || !res.data.length) {
      msgEl.textContent = "设置保存失败：" + ((res.error && res.error.message) || "没有写入权限");
      return;
    }
    state.settings = { repo: repo, branch: branch, token: token };
    tokenInput.value = "";
    tokenInput.placeholder = token ? "已保存（留空表示不修改）" : "粘贴 Fine-grained PAT";
    msgEl.textContent = "设置已保存";
    toast("同步设置已保存");
  }

  function b64Utf8(text) {
    var bytes = new TextEncoder().encode(text);
    var bin = "";
    for (var i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin);
  }

  function snapshotRow(r) {
    return {
      id: r.id, name: r.name || "", version: r.version || "", platform: r.platform || "",
      summary: r.summary || "", notes: r.notes || "",
      download_url: r.download_url || "", file_name: r.file_name || "",
      file_size: r.file_size || 0, sha256: r.sha256 || "", file_ready: !!r.file_ready,
      published_at: r.published_at || "", sort: r.sort || 0,
      beta_enabled: !!r.beta_enabled, beta_label: r.beta_label || "申请鸿蒙邀测",
      beta_url: r.beta_url || "", beta_note: r.beta_note || "",
      beta_deadline: r.beta_deadline || "", beta_group: r.beta_group || ""
    };
  }

  async function pushToGithub() {
    var cfg = state.settings;
    if (!cfg.token) return { ok: false, msg: "尚未填写 GitHub 访问令牌，无法同步到 GitHub Pages" };
    if (!cfg.repo) return { ok: false, msg: "尚未填写 GitHub 仓库" };
    var body = "/* 由管理后台自动生成：后台保存的工具与鸿蒙邀测信息 */\n" +
      "window.CLOUD_TOOLS = " + JSON.stringify(state.rows.map(snapshotRow), null, 2) + ";\n";
    var api = "https://api.github.com/repos/" + cfg.repo + "/contents/assets/js/cloud-data.js";
    var headers = {
      "Authorization": "Bearer " + cfg.token,
      "Accept": "application/vnd.github+json",
      "Content-Type": "application/json"
    };
    try {
      var sha = null;
      var head = await fetch(api + "?ref=" + encodeURIComponent(cfg.branch) + "&t=" + Date.now(), { headers: headers });
      if (head.ok) {
        var meta = await head.json();
        sha = meta.sha || null;
      } else if (head.status !== 404) {
        if (head.status === 401 || head.status === 403) return { ok: false, msg: "GitHub 令牌无效或没有该仓库的写入权限" };
        return { ok: false, msg: "读取仓库文件失败（HTTP " + head.status + "）" };
      }
      var put = await fetch(api, {
        method: "PUT",
        headers: headers,
        body: JSON.stringify({
          message: "更新站点数据（管理后台）",
          content: b64Utf8(body),
          branch: cfg.branch,
          sha: sha || undefined
        })
      });
      if (!put.ok) {
        var detail = "";
        try { detail = (await put.json()).message || ""; } catch (e) { /* ignore */ }
        return { ok: false, msg: "写入 GitHub 失败（HTTP " + put.status + "）" + (detail ? "：" + detail : "") };
      }
      return { ok: true, msg: "已同步到 GitHub Pages，约 1 分钟后生效" };
    } catch (e) {
      return { ok: false, msg: "网络错误，同步到 GitHub 失败" };
    }
  }

  function renderSyncCard() {
    var hasToken = !!state.settings.token;
    return (
      '<section class="adm-card" id="admSync" style="margin-bottom:18px">' +
        '<div class="adm-title-row"><h2>同步到 GitHub Pages</h2>' +
          '<span class="adm-save-state" id="syncBadge">' + (hasToken ? "已配置令牌" : "未配置令牌") + "</span></div>" +
        '<p class="adm-sub">保存工具信息后，会自动写入 GitHub 仓库的 <code>assets/js/cloud-data.js</code>，GitHub Pages 主站约 1 分钟后显示最新内容。</p>' +
        '<div class="adm-grid">' +
          '<label class="adm-field"><span>GitHub 仓库</span>' +
            '<input id="s_repo" type="text" value="' + esc(state.settings.repo) + '" placeholder="用户名/仓库名"></label>' +
          '<label class="adm-field"><span>分支</span>' +
            '<input id="s_branch" type="text" value="' + esc(state.settings.branch) + '"></label>' +
          '<label class="adm-field span-2"><span>GitHub 访问令牌（Fine-grained PAT，只勾选该仓库的 Contents 读写）</span>' +
            '<input id="s_token" type="password" autocomplete="off" placeholder="' + (hasToken ? "已保存（留空表示不修改）" : "粘贴令牌，例如 github_pat_…") + '"></label>' +
        "</div>" +
        '<div class="adm-actions-bar">' +
          '<button class="adm-btn adm-btn-ghost" id="s_save" type="button">保存同步设置</button>' +
          '<button class="adm-btn" id="s_push" type="button">立即同步到站点</button>' +
          '<span class="adm-save-state" id="s_msg"></span>' +
        "</div>" +
      "</section>"
    );
  }

  function bindSyncCard() {
    var saveBtn = document.getElementById("s_save");
    var pushBtn = document.getElementById("s_push");
    if (saveBtn) saveBtn.addEventListener("click", saveSettings);
    if (pushBtn) pushBtn.addEventListener("click", async function () {
      var msgEl = document.getElementById("s_msg");
      msgEl.textContent = "正在同步…";
      pushBtn.disabled = true;
      var r = await pushToGithub();
      pushBtn.disabled = false;
      msgEl.textContent = r.msg;
      toast(r.msg);
    });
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
      renderSyncCard() +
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
    bindSyncCard();
    renderEditor();
  }

  function renderEditor() {
    var box = document.getElementById("admEditor");
    if (!box) return;
    var row = state.activeId ? findRow(state.activeId) : null;
    if (!row) {
      box.innerHTML = '<p class="adm-hint" style="margin:0">还没有工具条目。点左侧「＋ 新增工具」或刷新页面从站点默认数据初始化。</p>';
      return;
    }
    var isNew = !!row.__new;
    box.innerHTML =
      '<div class="adm-title-row">' +
        "<h2>" + esc(row.name || "未命名工具") + "</h2>" +
        '<button class="adm-btn adm-btn-warn" id="admDelete" type="button">删除条目</button>' +
      "</div>" +
      '<p class="adm-sub">留空的项会沿用站点默认文案；保存后访客刷新页面即可看到最新内容。</p>' +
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

      '<div class="adm-actions-bar">' +
        '<button class="adm-btn" id="admSave" type="button">保存修改</button>' +
        '<button class="adm-btn adm-btn-ghost" id="admReload" type="button">放弃改动</button>' +
        '<span class="adm-save-state" id="admSaveState"></span>' +
      "</div>";

    document.getElementById("admSave").addEventListener("click", saveActive);
    document.getElementById("admReload").addEventListener("click", function () {
      loadRows().then(function () { toast("已恢复为云端当前内容"); });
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
    stateEl.textContent = "保存中…";
    try {
      var res = await cloud.database.from("site_tools").upsert(payload, { onConflict: "id" }).select();
      if (res.error) throw res.error;
      var saved = res.data && res.data[0];
      if (!saved) {
        stateEl.textContent = "没有写入成功：当前账号可能没有管理权限";
        toast("保存失败：没有写入权限");
        return;
      }
      var idx = state.rows.findIndex(function (r) { return r.id === row.id; });
      if (payload.id !== row.id && idx >= 0) state.rows.splice(idx, 1);
      if (idx >= 0) state.rows[idx] = saved; else state.rows.push(saved);
      state.rows.sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); });
      state.activeId = saved.id;
      renderAdmin();
      toast("已保存到云端");
      if (state.settings.token) {
        var syncMsg = document.getElementById("s_msg");
        if (syncMsg) syncMsg.textContent = "正在同步到 GitHub Pages…";
        var pushed = await pushToGithub();
        var el2 = document.getElementById("s_msg");
        if (el2) el2.textContent = pushed.msg;
        toast(pushed.msg);
      } else {
        var el3 = document.getElementById("s_msg");
        if (el3) el3.textContent = "已保存到云端；还没有配置 GitHub 令牌，GitHub Pages 主站暂未更新";
      }
    } catch (e) {
      stateEl.textContent = "保存失败：" + ((e && e.message) || "请稍后再试");
      toast("保存失败，请稍后再试");
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  async function deleteActive() {
    var row = findRow(state.activeId);
    if (!row) return;
    if (!window.confirm("确定删除「" + (row.name || row.id) + "」吗？删除后访客将不再看到这条工具的云端数据。")) return;
    var res = await cloud.database.from("site_tools").delete().eq("id", row.id).select();
    if (res.error) { toast("删除失败：" + (res.error.message || "请稍后再试")); return; }
    state.rows = state.rows.filter(function (r) { return r.id !== row.id; });
    state.activeId = state.rows.length ? state.rows[0].id : null;
    renderAdmin();
    toast("已删除");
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
  async function boot() {
    if (!cloud) {
      main.innerHTML = '<section class="adm-card adm-login"><h1>云服务未就绪</h1>' +
        '<p class="adm-hint">请检查网络后刷新页面；如果仍然如此，说明云服务 SDK 没有加载成功。</p></section>';
      return;
    }
    logoutBtn.addEventListener("click", signOut);
    main.innerHTML = '<div class="adm-loading">正在检查登录状态…</div>';
    try {
      var s = await cloud.auth.getSession();
      state.session = (s && s.data) || null;
    } catch (e) {
      state.session = null;
    }
    if (state.session) await afterSignIn();
    else renderLogin();
  }

  boot();
})();
