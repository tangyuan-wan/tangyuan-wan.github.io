#!/usr/bin/env node
/* 从 assets/js/posts.js 读取站点配置、文章、工具与使用说明，
   生成 feed.xml、sitemap.xml、robots.txt 及软件更新 API
   （api/update.json、api/update/<id>.json、api/download/<id>/index.html）
   用法：node scripts/generate-feeds.js */

"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.resolve(__dirname, "..");
const postsFile = path.join(root, "assets/js/posts.js");

const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(postsFile, "utf8"), sandbox, { filename: postsFile });

const SITE = sandbox.window.SITE;
const POSTS = (sandbox.window.POSTS || []).slice().sort((a, b) => b.date.localeCompare(a.date));
const TOOLS = sandbox.window.TOOLS || [];
const GUIDES = sandbox.window.GUIDES || [];
const base = SITE.siteUrl.replace(/\/+$/, "");

function esc(str) {
  return String(str == null ? "" : str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function rfc822(dateStr) {
  return new Date(dateStr + "T00:00:00+08:00").toUTCString();
}

/* ---------- 软件更新 API（总表 + 单工具 + 分平台 + 最新版跳转） ---------- */
const PLATFORMS = ["windows", "android", "harmonyos"];
const PLATFORM_NAMES = { windows: "Windows", android: "Android", harmonyos: "HarmonyOS" };
const dataFile = path.join(root, "assets/data/tools.json");
const DATA_ROWS = fs.existsSync(dataFile) ? JSON.parse(fs.readFileSync(dataFile, "utf8")) : [];
const defaultById = new Map(TOOLS.map((t) => [t.id, t]));

function fmtSize(n) {
  const v = Number(n) || 0;
  if (!v) return "";
  if (v >= 1048576) return (v / 1048576).toFixed(1).replace(/\.0$/, "") + " MB";
  if (v >= 1024) return (v / 1024).toFixed(0) + " KB";
  return v + " B";
}
function toUpdateEntry(row) {
  const def = defaultById.get(row.id) || {};
  return {
    id: row.id,
    name: row.name || def.name || row.id,
    version: row.version || def.version || "",
    versionCode: def.versionCode || 0,
    publishedAt: row.published_at || def.updated || "",
    platform: row.platform || def.platform || "",
    fileName: row.file_name || def.fileName || "",
    size: row.file_size ? fmtSize(row.file_size) : (def.size || ""),
    sha256: row.sha256 || "",
    downloadUrl: row.download_url || def.downloadUrl || "",
    checkUrl: base + "/api/update/" + row.id + ".json",
    latestDownloadUrl: base + "/api/download/" + row.id,
    platforms: Object.keys(row.platforms || {}).filter((p) => PLATFORMS.indexOf(p) >= 0),
    releasePage: base + "/#/download/" + row.id,
    releaseNotes: row.notes || def.releaseNotes || "",
    mandatory: !!def.mandatory,
    fileReady: row.file_ready !== false
  };
}
function isBetaPlatform(row, platform, cfg) {
  return platform === "harmonyos" && (cfg.mode === "beta" || (row.beta_enabled && !cfg.downloadUrl));
}
function platformEntry(row, platform) {
  const cfg = (row.platforms || {})[platform] || {};
  const def = defaultById.get(row.id) || {};
  const beta = isBetaPlatform(row, platform, cfg);
  const url = beta ? (cfg.betaUrl || row.beta_url || "") : (cfg.downloadUrl || row.download_url || "");
  const ready = beta
    ? (cfg.betaEnabled !== false && row.beta_enabled !== false && !!url)
    : (cfg.fileReady !== undefined ? !!cfg.fileReady : row.file_ready !== false);
  const entry = {
    schemaVersion: 1,
    id: row.id,
    name: row.name || row.id,
    platform: platform,
    platformName: PLATFORM_NAMES[platform],
    distribution: beta ? "beta" : "package",
    version: cfg.version || row.version || "",
    versionCode: def.versionCode || 0,
    publishedAt: cfg.publishedAt || row.published_at || "",
    fileName: cfg.fileName || (beta ? "" : (row.file_name || "")),
    size: cfg.fileSize ? fmtSize(cfg.fileSize) : (beta ? "" : (row.file_size ? fmtSize(row.file_size) : "")),
    sha256: cfg.sha256 || (beta ? "" : (row.sha256 || "")),
    downloadUrl: url,
    checkUrl: base + "/api/update/" + row.id + "/" + platform + ".json",
    latestDownloadUrl: base + "/api/download/" + row.id + "/" + platform,
    releasePage: base + "/#/download/" + row.id,
    releaseNotes: beta ? (cfg.betaNote || row.beta_note || "") : (row.notes || ""),
    mandatory: !!def.mandatory,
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
function downloadPage(id, name, platform) {
  const label = platform ? PLATFORM_NAMES[platform] : "";
  const apiPath = platform ? "/api/update/" + id + "/" + platform + ".json" : "/api/update/" + id + ".json";
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>正在获取${esc(label)}最新安装包 · ${esc(name)}</title>
<style>body{font:15px/1.7 system-ui,-apple-system,"Microsoft YaHei",sans-serif;background:#f5f8f7;color:#203b37;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0}main{background:#fff;border-radius:16px;padding:28px 32px;box-shadow:0 8px 30px rgba(13,110,99,.1);text-align:center;max-width:90vw}a{color:#0d6e63}</style>
</head>
<body>
<main>
<h2 style="margin:0 0 8px">${esc(name)}${label ? " · " + esc(label) : ""}</h2>
<p id="msg">正在获取最新版本…</p>
<p><a href="${base}/#/download/${esc(id)}">前往下载页</a> · <a href="${base}${apiPath}">查看更新信息</a></p>
</main>
<script>
(async function () {
  var id = ${JSON.stringify(id)};
  var platform = ${JSON.stringify(platform || "")};
  var base = ${JSON.stringify(base)};
  function pick(row, d) {
    var cfg = platform && row && row.platforms ? (row.platforms[platform] || {}) : {};
    var beta = platform === "harmonyos" && (cfg.mode === "beta" || (row && row.beta_enabled && !cfg.downloadUrl));
    var url = beta ? (cfg.betaUrl || (row && row.beta_url)) : (cfg.downloadUrl || (row && row.download_url) || d.downloadUrl);
    var ready = beta
      ? (cfg.betaEnabled !== false && (!row || row.beta_enabled !== false) && !!url)
      : (cfg.fileReady !== undefined ? cfg.fileReady : (row ? row.file_ready : d.fileReady));
    if (ready !== false && url) { location.replace(url); return true; }
    return false;
  }
  var candidates = [
    base + "/assets/data/tools.json",
    base + ${JSON.stringify(apiPath)}
  ];
  for (var i = 0; i < candidates.length; i++) {
    try {
      var r = await fetch(candidates[i] + "?t=" + Date.now(), { cache: "no-store" });
      if (!r.ok) continue;
      var d = await r.json();
      var row = Array.isArray(d) ? d.find(function (x) { return x.id === id; }) : null;
      if (pick(row, d)) return;
    } catch (e) { /* 继续尝试下一个数据源 */ }
  }
  document.getElementById("msg").textContent = platform === "harmonyos"
    ? "鸿蒙邀测链接尚未开放，请前往下载页查看"
    : "安装包尚未上传，请前往下载页查看";
})();
</script>
</body>
</html>
`;
}

const apiDir = path.join(root, "api");
const perToolDir = path.join(apiDir, "update");
const platformDir = path.join(apiDir, "platform");
const downloadDir = path.join(apiDir, "download");
fs.mkdirSync(perToolDir, { recursive: true });
fs.mkdirSync(platformDir, { recursive: true });

const ROWS = DATA_ROWS.length ? DATA_ROWS : TOOLS.map((t) => ({
  id: t.id, name: t.name, version: t.version, platform: t.platform,
  file_name: t.fileName, file_size: 0, sha256: t.sha256 || "", download_url: t.downloadUrl,
  file_ready: t.fileReady !== false, published_at: t.updated, notes: t.releaseNotes || "",
  beta_enabled: !!(t.beta && t.beta.enabled), beta_label: t.beta && t.beta.label,
  beta_url: t.beta && t.beta.url, beta_note: t.beta && t.beta.note,
  beta_deadline: t.beta && t.beta.deadline, beta_group: t.beta && t.beta.group,
  platforms: t.platforms || {}
}));

const updateIndex = {
  schemaVersion: 1,
  updatedAt: POSTS.length ? POSTS[0].date : new Date().toISOString().slice(0, 10),
  siteUrl: base + "/",
  tools: ROWS.map(toUpdateEntry)
};
fs.writeFileSync(path.join(apiDir, "update.json"), JSON.stringify(updateIndex, null, 2) + "\n", "utf8");

const platformBuckets = { windows: [], android: [], harmonyos: [] };
ROWS.forEach((row) => {
  const entry = Object.assign({ schemaVersion: 1 }, toUpdateEntry(row));
  fs.writeFileSync(path.join(perToolDir, row.id + ".json"), JSON.stringify(entry, null, 2) + "\n", "utf8");
  const allDir = path.join(downloadDir, row.id);
  fs.mkdirSync(allDir, { recursive: true });
  fs.writeFileSync(path.join(allDir, "index.html"), downloadPage(row.id, row.name, ""), "utf8");

  const supported = row.platforms && Object.keys(row.platforms).length
    ? Object.keys(row.platforms).filter((p) => PLATFORMS.indexOf(p) >= 0)
    : PLATFORMS.filter((p) => new RegExp(p === "harmonyos" ? "harmony|鸿蒙" : p, "i").test(row.platform || ""));
  supported.forEach((p) => {
    const pEntry = platformEntry(row, p);
    const pDir = path.join(perToolDir, row.id);
    fs.mkdirSync(pDir, { recursive: true });
    fs.writeFileSync(path.join(pDir, p + ".json"), JSON.stringify(pEntry, null, 2) + "\n", "utf8");
    const dlDir = path.join(downloadDir, row.id, p);
    fs.mkdirSync(dlDir, { recursive: true });
    fs.writeFileSync(path.join(dlDir, "index.html"), downloadPage(row.id, row.name, p), "utf8");
    platformBuckets[p].push(pEntry);
  });
});
PLATFORMS.forEach((p) => {
  const doc = {
    schemaVersion: 1,
    platform: p,
    platformName: PLATFORM_NAMES[p],
    updatedAt: updateIndex.updatedAt,
    siteUrl: base + "/",
    tools: platformBuckets[p]
  };
  fs.writeFileSync(path.join(platformDir, p + ".json"), JSON.stringify(doc, null, 2) + "\n", "utf8");
});

/* ---------- feed.xml（文章 + 使用说明更新） ---------- */

const feedItems = POSTS.map((p) => ({
  title: p.title,
  date: p.date,
  link: base + "/#/post/" + encodeURIComponent(p.slug),
  excerpt: p.excerpt,
  tags: p.tags || []
})).concat(GUIDES.map((g) => {
  const tool = TOOLS.find((t) => t.id === g.toolId);
  return {
    title: g.title,
    date: g.updated,
    link: base + "/#/guide/" + encodeURIComponent(g.id),
    excerpt: g.intro,
    tags: [tool ? tool.name : "使用说明", "使用说明"]
  };
})).sort((a, b) => b.date.localeCompare(a.date));

const items = feedItems.map((p) => {
  const categories = p.tags.map((t) => "    <category>" + esc(t) + "</category>").join("\n");
  return [
    "    <item>",
    "      <title>" + esc(p.title) + "</title>",
    "      <link>" + esc(p.link) + "</link>",
    "      <guid isPermaLink=\"true\">" + esc(p.link) + "</guid>",
    "      <pubDate>" + rfc822(p.date) + "</pubDate>",
    "      <description>" + esc(p.excerpt) + "</description>",
    categories,
    "    </item>"
  ].filter(Boolean).join("\n");
}).join("\n\n");

const rss = [
  "<?xml version=\"1.0\" encoding=\"UTF-8\"?>",
  "<rss version=\"2.0\">",
  "  <channel>",
  "    <title>" + esc(SITE.title + " · 文章更新") + "</title>",
  "    <link>" + esc(base + "/") + "</link>",
  "    <description>" + esc(SITE.description) + "</description>",
  "    <language>zh-CN</language>",
  "    <lastBuildDate>" + new Date().toUTCString() + "</lastBuildDate>",
  SITE.email ? "    <managingEditor>" + esc(SITE.email + " (" + SITE.author + ")") + "</managingEditor>" : "",
  "",
  items,
  "  </channel>",
  "</rss>",
  ""
].filter((line, idx, arr) => !(line === "" && arr[idx - 1] === "")).join("\n");

fs.writeFileSync(path.join(root, "feed.xml"), rss, "utf8");

/* ---------- sitemap.xml ---------- */

const latest = POSTS.length ? POSTS[0].date : new Date().toISOString().slice(0, 10);
function urlEntry(loc, lastmod, freq, priority) {
  return "  <url><loc>" + esc(loc) + "</loc><lastmod>" + lastmod +
    "</lastmod><changefreq>" + freq + "</changefreq><priority>" + priority + "</priority></url>";
}

const urls = [
  urlEntry(base + "/", latest, "weekly", "1.0"),
  urlEntry(base + "/#/daily", latest, "weekly", "0.9"),
  urlEntry(base + "/#/archive", latest, "weekly", "0.8"),
  urlEntry(base + "/#/download", latest, "weekly", "0.9"),
  urlEntry(base + "/#/guides", latest, "weekly", "0.8"),
  urlEntry(base + "/#/api", latest, "weekly", "0.8"),
  urlEntry(base + "/#/about", latest, "monthly", "0.6"),
  ...TOOLS.map((t) => urlEntry(base + "/#/download/" + encodeURIComponent(t.id), t.updated, "monthly", "0.8")),
  ...POSTS.map((p) => urlEntry(base + "/#/post/" + encodeURIComponent(p.slug), p.date, "monthly", "0.7")),
  ...GUIDES.map((g) => urlEntry(base + "/#/guide/" + encodeURIComponent(g.id), g.updated, "monthly", "0.6"))
];

const sitemap = [
  "<?xml version=\"1.0\" encoding=\"UTF-8\"?>",
  "<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">",
  ...urls,
  "</urlset>",
  ""
].join("\n");

fs.writeFileSync(path.join(root, "sitemap.xml"), sitemap, "utf8");

/* ---------- robots.txt ---------- */

fs.writeFileSync(path.join(root, "robots.txt"), [
  "User-agent: *",
  "Allow: /",
  "",
  "Sitemap: " + base + "/sitemap.xml",
  ""
].join("\n"), "utf8");

console.log("已生成 feed.xml / sitemap.xml / robots.txt / api/update.json / api/update/<id>.json / api/update/<id>/<platform>.json / api/platform/<platform>.json / api/download/<id>[/<platform>]/index.html");
console.log("站点地址：" + base + " | 文章：" + POSTS.length + " | 工具：" + TOOLS.length + " | 使用说明：" + GUIDES.length);
