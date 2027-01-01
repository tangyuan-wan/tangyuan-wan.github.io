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

/* ---------- 软件更新 API ---------- */

function toUpdateEntry(t) {
  return {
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
    checkUrl: base + "/api/update/" + t.id + ".json",
    latestDownloadUrl: base + "/api/download/" + t.id,
    releasePage: t.releasePage || t.downloadUrl,
    releaseNotes: t.releaseNotes || "",
    mandatory: !!t.mandatory,
    fileReady: t.fileReady !== false
  };
}

function downloadPage(t) {
  const id = JSON.stringify(t.id);
  const name = esc(t.name || t.id);
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>正在获取最新安装包 · ${name}</title>
<style>body{font:15px/1.7 system-ui,-apple-system,"Microsoft YaHei",sans-serif;background:#f5f8f7;color:#203b37;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0}main{background:#fff;border-radius:16px;padding:28px 32px;box-shadow:0 8px 30px rgba(13,110,99,.1);text-align:center;max-width:90vw}a{color:#0d6e63}</style>
</head>
<body>
<main>
<h2 style="margin:0 0 8px">${name}</h2>
<p id="msg">正在获取最新安装包…</p>
<p><a href="${base}/#/download/${esc(t.id)}">前往下载页</a> · <a href="${base}/api/update/${esc(t.id)}.json">查看更新信息</a></p>
</main>
<script>
(async function () {
  var id = ${id};
  var base = ${JSON.stringify(base)};
  var candidates = [
    base + "/assets/data/tools.json",
    base + "/api/update/" + id + ".json"
  ];
  for (var i = 0; i < candidates.length; i++) {
    try {
      var r = await fetch(candidates[i] + "?t=" + Date.now(), { cache: "no-store" });
      if (!r.ok) continue;
      var d = await r.json();
      var row = Array.isArray(d) ? d.find(function (x) { return x.id === id; }) : d;
      if (!row) continue;
      var url = row.download_url || row.downloadUrl;
      var ready = row.file_ready !== undefined ? row.file_ready : row.fileReady;
      if (ready !== false && url) { location.replace(url); return; }
    } catch (e) { /* 继续尝试下一个数据源 */ }
  }
  document.getElementById("msg").textContent = "安装包尚未上传，请前往下载页查看";
})();
</script>
</body>
</html>
`;
}

const apiDir = path.join(root, "api");
const perToolDir = path.join(apiDir, "update");
const downloadDir = path.join(apiDir, "download");
fs.mkdirSync(perToolDir, { recursive: true });

const updateIndex = {
  schemaVersion: 1,
  updatedAt: POSTS.length ? POSTS[0].date : new Date().toISOString().slice(0, 10),
  siteUrl: base + "/",
  tools: TOOLS.map(toUpdateEntry)
};
fs.writeFileSync(path.join(apiDir, "update.json"), JSON.stringify(updateIndex, null, 2) + "\n", "utf8");

TOOLS.forEach((t) => {
  const entry = Object.assign({ schemaVersion: 1 }, toUpdateEntry(t));
  fs.writeFileSync(path.join(perToolDir, t.id + ".json"), JSON.stringify(entry, null, 2) + "\n", "utf8");
  const dir = path.join(downloadDir, t.id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), downloadPage(t), "utf8");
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

console.log("已生成 feed.xml / sitemap.xml / robots.txt / api/update.json / api/update/*.json / api/download/<id>/index.html");
console.log("站点地址：" + base + " | 文章：" + POSTS.length + " | 工具：" + TOOLS.length + " | 使用说明：" + GUIDES.length);
