#!/usr/bin/env node
/* QQ 空间 → 博客「日常」同步脚本
 *
 * 用法：
 *   node scripts/sync-qzone.js                 # 抓取并写入 assets/js/daily.js
 *   node scripts/sync-qzone.js --upload        # 同时通过 GitHub API 推送到线上
 *   node scripts/sync-qzone.js --dry-run       # 只打印筛选结果，不写文件
 *   node scripts/sync-qzone.js --cookie "..."  # 直接传 Cookie（或 qzone-cookie.txt / 环境变量 QZONE_COOKIE）
 *   其他参数：--qq <QQ号>  --limit <最多检查多少条最新说说，默认 200>  --verbose
 *
 * 规则：只同步内容结尾带 /p 的说说，写入时去掉结尾的 /p；图片与文本一并保存。
 * 说明：QQ 空间没有公开接口，必须提供已登录账号的 Cookie（见 README「日常同步」）。
 */

"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { execFileSync } = require("child_process");

const root = path.resolve(__dirname, "..");
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const opt = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : def;
};

const QQ = String(opt("--qq", "2066341210"));
const LIMIT = Math.max(1, Number(opt("--limit", "200")) || 200);
const PAGE = 20;
const DRY = flag("--dry-run");
const UPLOAD = flag("--upload");
const VERBOSE = flag("--verbose");
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

function loadSite() {
  const code = fs.readFileSync(path.join(root, "assets/js/posts.js"), "utf8");
  const sandbox = { window: {} };
  vm.runInContext(code, vm.createContext(sandbox), { filename: "posts.js" });
  return sandbox.window.SITE;
}

function loadCookie() {
  if (opt("--cookie")) return opt("--cookie");
  if (process.env.QZONE_COOKIE) return process.env.QZONE_COOKIE.trim();
  const f = path.join(root, "qzone-cookie.txt");
  if (fs.existsSync(f)) return fs.readFileSync(f, "utf8").trim();
  return "";
}

function cookieValue(cookie, name) {
  const m = cookie.match(new RegExp("(?:^|;\\s*)" + name + "=([^;]*)"));
  return m ? m[1] : "";
}

/* g_tk：由 Cookie 里的 skey / p_skey 做 DJB 风格哈希得到 */
function makeGtk(skey) {
  let h = 5381;
  for (let i = 0; i < skey.length; i++) h += (h << 5) + skey.charCodeAt(i);
  return h & 0x7fffffff;
}

function curlText(url, cookie) {
  return execFileSync("curl", [
    "-sS", "--compressed", "--max-time", "40",
    "-A", UA,
    "-H", "Cookie: " + cookie,
    "-H", "Referer: https://user.qzone.qq.com/" + QQ + "/mood",
    "-H", "Origin: https://user.qzone.qq.com",
    url
  ], { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
}

function parsePayload(txt) {
  const s = String(txt || "").trim();
  if (!s) return null;
  if (/^<!doctype|^<html/i.test(s)) return { __html: true, raw: s.slice(0, 300) };
  const m = s.match(/^[\w$.]+\((.*)\)\s*;?\s*$/s);
  const json = m ? m[1] : s;
  try { return JSON.parse(json); } catch (e) { return null; }
}

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function fetchPage(pos, gtk, cookie) {
  const qs =
    "uin=" + QQ +
    "&ftype=0&sort=0&pos=" + pos + "&num=" + PAGE +
    "&code_version=1&format=json&need_private_comment=1&g_tk=" + gtk;
  const urls = [
    "https://user.qzone.qq.com/proxy/domain/taotao.qq.com/cgi-bin/emotion_cgi_msglist_v6?" + qs,
    "https://h5.qzone.qq.com/proxy/domain/taotao.qq.com/cgi-bin/emotion_cgi_msglist_v6?" + qs
  ];
  let lastErr = "";
  for (const u of urls) {
    let raw = "";
    try { raw = curlText(u, cookie); } catch (e) { lastErr = e.message; continue; }
    const d = parsePayload(raw);
    if (d && Array.isArray(d.msglist)) return d;
    if (d && d.__html) lastErr = "返回了 HTML（通常是未登录或 Cookie 失效）";
    else if (d && (d.code !== undefined || d.message || d.subcode !== undefined)) lastErr = JSON.stringify({ code: d.code, message: d.message, subcode: d.subcode });
    else lastErr = raw.slice(0, 200);
  }
  throw new Error("获取说说失败：" + lastErr + "\n（Cookie 可能已过期，请重新从浏览器复制）");
}

function cleanText(s) {
  return String(s || "")
    .replace(/\[em\]e\d+\[\/em\]/g, "")
    .replace(/\u00a0/g, " ")
    .replace(/\r\n/g, "\n")
    .trim();
}

function pickImages(m) {
  const pics = Array.isArray(m.pic) ? m.pic : [];
  return pics.map((p) => {
    const u = p.url2 || p.url1 || p.url3 || p.smallurl || p.url || "";
    return String(u).replace(/^http:\/\//, "https://");
  }).filter(Boolean);
}

function fmtTime(ts) {
  const ms = Number(ts) * 1000;
  if (!ms) return "";
  const bj = new Date(ms + 8 * 3600 * 1000);
  const pad = (n) => String(n).padStart(2, "0");
  return bj.getUTCFullYear() + "-" + pad(bj.getUTCMonth() + 1) + "-" + pad(bj.getUTCDate()) +
    " " + pad(bj.getUTCHours()) + ":" + pad(bj.getUTCMinutes());
}

function uploadFile(rel) {
  const SITE = loadSite();
  const repo = SITE.repo || (SITE.githubUsername + ".github.io");
  const token = execFileSync("git", ["credential", "fill"], {
    input: "protocol=https\nhost=github.com\n\n", encoding: "utf8"
  }).split(/\r?\n/).find((l) => l.startsWith("password=")).slice(9).trim();
  const api = "https://api.github.com/repos/" + repo + "/contents/" + rel;
  const get = execFileSync("curl", ["-sS", "--max-time", "30",
    "-H", "Authorization: Bearer " + token, "-H", "Accept: application/vnd.github+json", api], { encoding: "utf8" });
  let sha = "";
  try { sha = JSON.parse(get).sha || ""; } catch (e) {}
  const payload = {
    message: "sync: daily (" + new Date().toISOString().slice(0, 16).replace("T", " ") + ")",
    content: fs.readFileSync(path.join(root, rel)).toString("base64"),
    branch: "main"
  };
  if (sha) payload.sha = sha;
  const tmp = path.join(require("os").tmpdir(), "gh-payload-daily.json");
  fs.writeFileSync(tmp, JSON.stringify(payload), "utf8");
  try {
    const out = execFileSync("curl", ["-sS", "--max-time", "120", "-X", "PUT", api,
      "-H", "Authorization: Bearer " + token, "-H", "Content-Type: application/json", "-d", "@" + tmp], { encoding: "utf8" });
    const d = JSON.parse(out);
    if (d.commit) console.log("已上传 " + rel + "  commit " + d.commit.sha.slice(0, 7));
    else { console.error("上传失败：" + (d.message || out.slice(0, 200))); process.exitCode = 1; }
  } finally {
    try { fs.unlinkSync(tmp); } catch (e) {}
  }
}

async function main() {
  const cookie = loadCookie();
  if (!cookie) {
    console.error("缺少 QQ 空间 Cookie。\n请把浏览器里登录后的 Cookie 写入 github-blog/qzone-cookie.txt，或用 --cookie / 环境变量 QZONE_COOKIE 传入。");
    process.exit(1);
  }
  const skey = cookieValue(cookie, "p_skey") || cookieValue(cookie, "skey");
  if (!skey) {
    console.error("Cookie 里没有 p_skey / skey，无法生成 g_tk。请从浏览器 Network 的请求头里复制完整 Cookie。");
    process.exit(1);
  }
  const gtk = makeGtk(skey);
  console.log("QQ " + QQ + " · g_tk " + gtk);

  let pos = 0;
  let scanned = 0;
  const seen = new Set();
  const picked = [];
  while (scanned < LIMIT) {
    const page = await fetchPage(pos, gtk, cookie);
    const list = page.msglist || [];
    if (!list.length) break;
    for (const m of list) {
      scanned++;
      const text = cleanText(m.content);
      if (!text || !/\/p$/i.test(text)) continue;
      const clean = text.replace(/\/p$/i, "").trim();
      const tid = String(m.tid || m.id || (m.created_time + "-" + clean.length));
      if (seen.has(tid)) continue;
      seen.add(tid);
      picked.push({
        id: tid,
        date: fmtTime(m.created_time),
        content: clean,
        images: pickImages(m)
      });
    }
    pos += list.length;
    const total = Number(page.total || 0);
    if (total && pos >= total) break;
    await sleep(500 + Math.floor(Math.random() * 300));
  }

  picked.sort((a, b) => b.date.localeCompare(a.date));
  console.log("检查说说 " + scanned + " 条，结尾带 /p 的命中 " + picked.length + " 条");
  if (VERBOSE || DRY) {
    picked.forEach((it, i) => {
      console.log("  " + (i + 1) + ". " + it.date + " | " + it.content.slice(0, 48).replace(/\n/g, " ") + (it.images.length ? " [" + it.images.length + " 图]" : ""));
    });
  }
  if (DRY) return;

  const data = {
    qq: QQ,
    source: "https://user.qzone.qq.com/" + QQ,
    updatedAt: fmtTime(Math.floor(Date.now() / 1000)),
    items: picked
  };
  const out = "/* 日常 —— 由 scripts/sync-qzone.js 自动从 QQ 空间同步生成，请勿手动修改 */\nwindow.DAILY = " +
    JSON.stringify(data, null, 2) + ";\n";
  const outFile = path.join(root, "assets/js/daily.js");
  fs.writeFileSync(outFile, out, "utf8");
  console.log("已写入 " + path.relative(root, outFile));

  if (UPLOAD) uploadFile("assets/js/daily.js");
}

main().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
