#!/usr/bin/env node
/* 哔哩哔哩动态 → 博客「日常」同步脚本
 *
 * 用法：
 *   node scripts/sync-bilibili.js                    # 抓取并写入 assets/js/daily.js
 *   node scripts/sync-bilibili.js --upload           # 同时通过 GitHub API 推送到线上
 *   node scripts/sync-bilibili.js --dry-run          # 只打印抓取结果，不写文件
 *   node scripts/sync-bilibili.js --mid 123456       # 临时指定 B 站 UID（默认读 posts.js 的 SITE.bilibiliUid）
 *   其他参数：--limit <最多检查多少条最新动态，默认 200>  --cookie "..."  --verbose
 *
 * 规则：同步该账号的全部公开动态（图文、视频投稿、专栏、转发），不再需要任何结尾标记。
 * 说明：B 站动态接口需要 WBI 签名，脚本会自动取签名密钥并生成 buvid 指纹 Cookie，一般无需登录。
 *       若遇到风控（-352）或需要读取受限内容，可提供浏览器 Cookie：bilibili-cookie.txt / --cookie / 环境变量 BILIBILI_COOKIE。
 */

"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const crypto = require("crypto");
const { execFileSync } = require("child_process");

const root = path.resolve(__dirname, "..");
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const opt = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : def;
};

const LIMIT = Math.max(1, Number(opt("--limit", "200")) || 200);
const DRY = flag("--dry-run");
const UPLOAD = flag("--upload");
const VERBOSE = flag("--verbose");
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";
const MIXIN_TAB = [46, 47, 18, 2, 53, 8, 23, 32, 15, 50, 10, 31, 58, 3, 45, 35, 27, 43, 5, 49, 33, 9, 42, 19, 29, 28, 14, 39, 12, 38, 41, 13, 37, 48, 7, 16, 24, 55, 40, 61, 26, 17, 0, 1, 60, 51, 30, 4, 22, 25, 54, 21, 56, 59, 6, 63, 57, 62, 11, 36, 20, 34, 44, 52];

function loadSite() {
  const code = fs.readFileSync(path.join(root, "assets/js/posts.js"), "utf8");
  const sandbox = { window: {} };
  vm.runInContext(code, vm.createContext(sandbox), { filename: "posts.js" });
  return sandbox.window.SITE || {};
}

const SITE = loadSite();
const MID = String(opt("--mid", opt("--uid", SITE.bilibiliUid || ""))).trim();
const REFERER = "https://space.bilibili.com/" + MID + "/dynamic";

function loadCookie() {
  if (opt("--cookie")) return opt("--cookie").replace(/[\r\n]+/g, " ").trim();
  if (process.env.BILIBILI_COOKIE) return process.env.BILIBILI_COOKIE.replace(/[\r\n]+/g, " ").trim();
  const f = path.join(root, "bilibili-cookie.txt");
  if (fs.existsSync(f)) return fs.readFileSync(f, "utf8").replace(/[\r\n]+/g, " ").trim();
  return "";
}

function curlText(url, ref, cookie) {
  return execFileSync("curl", [
    "-sS", "--compressed", "--max-time", "40",
    "-A", UA,
    "-H", "Referer: " + (ref || "https://www.bilibili.com/"),
    "-H", "Origin: https://www.bilibili.com",
    ...(cookie ? ["-H", "Cookie: " + cookie] : []),
    url
  ], { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
}

function curlJson(url, ref, cookie) {
  const raw = curlText(url, ref, cookie);
  try { return JSON.parse(raw); } catch (e) { return { code: -1, message: "非 JSON 响应：" + raw.slice(0, 160) }; }
}

function md5(s) { return crypto.createHash("md5").update(s).digest("hex"); }
function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

/* 获取匿名设备指纹，拼出 buvid3 / buvid4，避免接口直接 -352 */
function fetchBuvidCookie() {
  try {
    const d = curlJson("https://api.bilibili.com/x/frontend/finger/spi");
    if (d.code === 0 && d.data && d.data.b_3) {
      return "buvid3=" + d.data.b_3 + "; buvid4=" + d.data.b_4;
    }
  } catch (e) {}
  return "";
}

/* WBI 签名：取 nav 里的 img_key / sub_key，加 wts 排序后 md5 */
function fetchWbiKeys(cookie) {
  const nav = curlJson("https://api.bilibili.com/x/web-interface/nav", "https://www.bilibili.com/", cookie);
  const wbi = nav && nav.data && nav.data.wbi_img;
  if (!wbi) throw new Error("获取 B 站 WBI 签名密钥失败：" + JSON.stringify(nav).slice(0, 200));
  const imgKey = String(wbi.img_url).split("/").pop().split(".")[0];
  const subKey = String(wbi.sub_url).split("/").pop().split(".")[0];
  return MIXIN_TAB.map((i) => (imgKey + subKey)[i]).join("").slice(0, 32);
}

function wbiQuery(params, mixinKey) {
  const all = { ...params, wts: Math.round(Date.now() / 1000) };
  const q = Object.keys(all).sort().map((k) =>
    encodeURIComponent(k) + "=" + encodeURIComponent(String(all[k]).replace(/[!'()*]/g, ""))
  ).join("&");
  return q + "&w_rid=" + md5(q + mixinKey);
}

async function fetchPage(offset, mixinKey, cookie) {
  const params = {
    host_mid: MID,
    offset: offset || "",
    features: "itemOpusStyle,listOnlyfans,opusBigCover,onlyfansVote",
    web_location: "333.1387"
  };
  const url = "https://api.bilibili.com/x/polymer/web-dynamic/v1/feed/space?" + wbiQuery(params, mixinKey);
  const d = curlJson(url, REFERER, cookie);
  if (d.code === 0 && d.data && Array.isArray(d.data.items)) return d.data;
  if (d.code === -352) throw new Error("B 站接口触发风控（-352）。稍后重试，或在 bilibili-cookie.txt 里放一份浏览器登录 Cookie。");
  if (d.code === -404) throw new Error("找不到该 UID（" + MID + "）的公开动态，请确认 UID 是否正确。");
  throw new Error("获取 B 站动态失败：" + (d.message || d.code || "未知错误"));
}

function httpsUrl(u) {
  const s = String(u || "").trim();
  if (!s) return "";
  return s.replace(/^http:\/\//i, "https://").replace(/^\/\//, "https://");
}

function cleanText(s) {
  return String(s || "")
    .replace(/\u200b/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function fmtTime(ts) {
  const ms = Number(ts) * 1000;
  if (!ms) return "";
  const bj = new Date(ms + 8 * 3600 * 1000);
  const pad = (n) => String(n).padStart(2, "0");
  return bj.getUTCFullYear() + "-" + pad(bj.getUTCMonth() + 1) + "-" + pad(bj.getUTCDate()) +
    " " + pad(bj.getUTCHours()) + ":" + pad(bj.getUTCMinutes());
}

/* 从一条动态（含转发的原动态）里提取标题、正文、图片、封面与链接 */
function extractCore(it) {
  const md = (it.modules && it.modules.module_dynamic) || {};
  const major = md.major || {};
  const out = { type: "text", kind: "动态", title: "", content: "", images: [], cover: "", link: "", meta: "" };

  if (major.archive) {
    const a = major.archive;
    out.type = "video";
    out.kind = "视频";
    out.title = a.title || "";
    out.content = a.desc || (md.desc && md.desc.text) || "";
    out.cover = httpsUrl(a.cover);
    out.link = httpsUrl(a.jump_url) || (a.bvid ? "https://www.bilibili.com/video/" + a.bvid : "");
    out.meta = [a.duration_text, a.stat && a.stat.play ? a.stat.play + " 播放" : ""].filter(Boolean).join(" · ");
  } else if (major.opus) {
    const op = major.opus;
    const pics = Array.isArray(op.pics) ? op.pics : [];
    out.title = op.title || "";
    out.content = (op.summary && op.summary.text) || "";
    out.images = pics.map((p) => httpsUrl(p.url)).filter(Boolean);
    out.link = httpsUrl(op.jump_url);
    out.type = out.images.length ? "image" : "text";
    out.kind = out.images.length ? "图文" : "动态";
  } else if (major.draw) {
    const items = Array.isArray(major.draw.items) ? major.draw.items : [];
    out.images = items.map((x) => httpsUrl(x.src)).filter(Boolean);
    out.content = (md.desc && md.desc.text) || "";
    out.type = "image";
    out.kind = "图文";
  } else if (major.article) {
    const a = major.article;
    out.type = "article";
    out.kind = "专栏";
    out.title = a.title || "";
    out.content = a.desc || "";
    out.cover = httpsUrl((a.covers && a.covers[0]) || "");
    out.link = httpsUrl(a.jump_url);
  } else {
    out.content = (md.desc && md.desc.text) || "";
  }
  if (!out.content && md.desc && md.desc.text) out.content = md.desc.text;

  if (it.type === "DYNAMIC_TYPE_FORWARD" && it.orig) {
    out.type = "forward";
    out.kind = "转发";
    const oc = extractCore(it.orig);
    const author = (it.orig.modules && it.orig.modules.module_author) || {};
    const part = [];
    if (oc.title) part.push("【" + oc.title + "】");
    if (oc.content) part.push(oc.content);
    if (part.length) out.forward = "转发自 @" + (author.name || "B站用户") + "：" + part.join(" ");
    if (!out.images.length && oc.images.length) out.images = oc.images;
    if (!out.cover && oc.cover) out.cover = oc.cover;
  }
  return out;
}

function parseItem(it) {
  const core = extractCore(it);
  const author = (it.modules && it.modules.module_author) || {};
  const basic = it.basic || {};
  const id = String(it.id_str || basic.comment_id_str || "");
  if (!id) return null;
  const content = cleanText(core.content).slice(0, 1200);
  const forward = cleanText(core.forward || "").slice(0, 600);
  const title = cleanText(core.title || "").slice(0, 160);
  const images = (core.images || []).filter(Boolean).slice(0, 9);
  const cover = core.cover || "";
  if (!title && !content && !forward && !images.length && !cover) return null;
  const date = fmtTime(author.pub_ts);
  if (!date) return null;
  return {
    id: id,
    date: date,
    type: core.type,
    kind: core.kind,
    title: title,
    content: content,
    forward: forward,
    images: images,
    cover: cover,
    meta: core.meta || "",
    link: core.link || ("https://t.bilibili.com/" + id)
  };
}

function uploadFile(rel) {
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
    message: "sync: daily (bilibili " + fmtTime(Math.floor(Date.now() / 1000)) + ")",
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
  if (!MID) {
    console.error("缺少 B 站 UID。\n请先填写 assets/js/posts.js 里的 SITE.bilibiliUid，或用 --mid <UID> 传入。\nUID 就是空间地址 https://space.bilibili.com/<UID> 里的那串数字。");
    process.exit(1);
  }

  let baseCookie = loadCookie();
  let cookie = baseCookie;
  if (!/buvid3=/.test(cookie)) {
    const buvid = fetchBuvidCookie();
    cookie = [buvid, baseCookie].filter(Boolean).join("; ");
  }
  let mixinKey = fetchWbiKeys(cookie);
  console.log("B 站 UID " + MID + (baseCookie ? " · 使用自定义 Cookie" : " · 匿名指纹"));

  let offset = "";
  let scanned = 0;
  const seen = new Set();
  const items = [];
  let truncatedByAnon = false;

  while (scanned < LIMIT) {
    let page = null;
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        page = await fetchPage(offset, mixinKey, cookie);
      } catch (e) {
        // 风控（-352）时换一枚新指纹再试
        if (/风控/.test(e.message) && !baseCookie && attempt < 3) {
          await sleep(1500 + attempt * 2000);
          cookie = fetchBuvidCookie();
          mixinKey = fetchWbiKeys(cookie);
          continue;
        }
        throw e;
      }
      if (page.items && page.items.length) break;
      // 匿名请求被限流时接口会返回 code=0 的空列表（多页抓取时后续页常见），换指纹并稍等后重试
      if (!baseCookie && attempt < 3) {
        await sleep(3000 + attempt * 4000);
        cookie = fetchBuvidCookie();
        mixinKey = fetchWbiKeys(cookie);
        continue;
      }
      break;
    }
    const list = page.items || [];
    if (!list.length) {
      // 上一页还声明 has_more / 有 offset，下一页却返回空：未登录访问被限制，拿不到更早的动态
      if (scanned > 0 && offset) truncatedByAnon = true;
      break;
    }
    for (const it of list) {
      scanned++;
      const parsed = parseItem(it);
      if (!parsed || seen.has(parsed.id)) continue;
      seen.add(parsed.id);
      items.push(parsed);
    }
    const next = page.offset || "";
    if (VERBOSE) console.log("  第 " + Math.floor(scanned / 12 + 1) + " 页：items=" + list.length + " offset=" + JSON.stringify(next) + " has_more=" + page.has_more);
    if (!page.has_more || !next || next === offset) break;
    offset = next;
    await sleep(500 + Math.floor(Math.random() * 400));
  }

  items.sort((a, b) => b.date.localeCompare(a.date));
  console.log("检查动态 " + scanned + " 条，保留 " + items.length + " 条（图文 / 视频 / 专栏 / 转发）");
  if (truncatedByAnon) {
    console.warn("注意：未登录访问时，空间动态接口只返回最近 " + items.length + " 条，更早的动态被限制翻页。");
    console.warn("      要同步全部动态：浏览器登录 B 站 → F12 → Network → 任一 api.bilibili.com 请求 → 复制 cookie 整行，");
    console.warn("      保存为 github-blog/bilibili-cookie.txt（或用 --cookie 传入），再重新运行本脚本。");
  }
  if (VERBOSE || DRY) {
    items.forEach((it, i) => {
      const preview = (it.title || it.content || it.forward || "").replace(/\n/g, " ").slice(0, 52);
      console.log("  " + (i + 1) + ". " + it.date + " [" + it.kind + "] " + preview + (it.images.length ? " [" + it.images.length + " 图]" : ""));
    });
  }
  if (DRY) return;

  const outFile = path.join(root, "assets/js/daily.js");
  let existingCount = 0;
  if (fs.existsSync(outFile)) {
    try {
      const sandbox = { window: {} };
      vm.runInContext(fs.readFileSync(outFile, "utf8"), vm.createContext(sandbox), { filename: "daily.js" });
      existingCount = ((sandbox.window.DAILY && sandbox.window.DAILY.items) || []).length;
    } catch (e) {}
  }
  if (existingCount > items.length && !flag("--force")) {
    console.warn("本次只取到 " + items.length + " 条，少于现有的 " + existingCount + " 条，已保留旧文件不覆盖（确认要覆盖请加 --force）。");
    return;
  }

  const data = {
    mid: MID,
    source: "https://space.bilibili.com/" + MID,
    updatedAt: fmtTime(Math.floor(Date.now() / 1000)),
    items: items
  };
  const out = "/* 日常 —— 由 scripts/sync-bilibili.js 自动从哔哩哔哩动态同步生成，请勿手动修改 */\nwindow.DAILY = " +
    JSON.stringify(data, null, 2) + ";\n";
  fs.writeFileSync(outFile, out, "utf8");
  console.log("已写入 " + path.relative(root, outFile));

  if (UPLOAD) uploadFile("assets/js/daily.js");
}

main().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
