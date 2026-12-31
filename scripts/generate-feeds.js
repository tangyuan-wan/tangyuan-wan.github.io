#!/usr/bin/env node
/* 从 assets/js/posts.js 读取站点配置、工具与使用说明，生成 feed.xml、sitemap.xml、robots.txt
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
const TOOLS = sandbox.window.TOOLS || [];
const POSTS = (sandbox.window.POSTS || []).slice().sort((a, b) => b.date.localeCompare(a.date));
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

/* ---------- feed.xml（使用说明更新） ---------- */

const items = POSTS.map((p) => {
  const link = base + "/#/guide/" + encodeURIComponent(p.slug);
  const categories = (p.tags || []).map((t) => "    <category>" + esc(t) + "</category>").join("\n");
  return [
    "    <item>",
    "      <title>" + esc(p.title) + "</title>",
    "      <link>" + esc(link) + "</link>",
    "      <guid isPermaLink=\"true\">" + esc(link) + "</guid>",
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
  "    <title>" + esc(SITE.title + " · 使用说明更新") + "</title>",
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
  urlEntry(base + "/#/download", latest, "weekly", "0.9"),
  urlEntry(base + "/#/guides", latest, "weekly", "0.9"),
  ...TOOLS.map((t) => urlEntry(base + "/#/download/" + encodeURIComponent(t.id), t.updated, "monthly", "0.8")),
  ...POSTS.map((p) => urlEntry(base + "/#/guide/" + encodeURIComponent(p.slug), p.date, "monthly", "0.7"))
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

console.log("已生成 feed.xml / sitemap.xml / robots.txt");
console.log("站点地址：" + base + " | 工具数：" + TOOLS.length + " | 使用说明：" + POSTS.length);
