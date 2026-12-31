#!/usr/bin/env node
/* 从 assets/js/posts.js 读取站点配置、文章、工具与使用说明，
   生成 feed.xml、sitemap.xml、robots.txt 及软件更新 API（api/update.json、api/update/<id>.json）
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
    releasePage: t.releasePage || t.downloadUrl,
    releaseNotes: t.releaseNotes || "",
    mandatory: !!t.mandatory,
    fileReady: t.fileReady !== false
  };
}

const apiDir = path.join(root, "api");
const perToolDir = path.join(apiDir, "update");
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

console.log("已生成 feed.xml / sitemap.xml / robots.txt / api/update.json / api/update/*.json");
console.log("站点地址：" + base + " | 文章：" + POSTS.length + " | 工具：" + TOOLS.length + " | 使用说明：" + GUIDES.length);
