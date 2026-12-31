#!/usr/bin/env node
/* 一键发布安装包到本站 downloads/ 目录，并同步版本信息、SHA-256 与更新 API。
   不依赖任何其他代码仓库。
   用法：
     node scripts/publish-package.js --file "D:\build\hash_verify_compare.exe" --id hashverify --version 2.0.1 --upload
   参数：
     --file <路径>        必填，本地安装包路径
     --id <工具id>        必填，对应 TOOLS 中的 id（如 hashverify）
     --version <版本号>    选填，默认保持原版本
     --version-code <整数> 选填，默认由版本号推算
     --notes <说明>       选填，覆盖 releaseNotes
     --mandatory          选填，标记为强制更新
     --upload             选填，直接同步到线上 GitHub 仓库（使用本机已保存的 Git 凭据）
*/

"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { execFileSync } = require("child_process");

const root = path.resolve(__dirname, "..");
const postsFile = path.join(root, "assets/js/posts.js");
const downloadsDir = path.join(root, "downloads");
const MAX_PAGES_FILE = 100 * 1024 * 1024; // GitHub Pages 单文件上限

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--mandatory" || a === "--upload") {
      args[a.slice(2)] = true;
    } else if (a.startsWith("--")) {
      args[a.slice(2)] = argv[++i];
    }
  }
  return args;
}

function fail(msg) {
  console.error("错误：" + msg);
  process.exit(1);
}

function sha256Of(file) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash("sha256");
    const stream = fs.createReadStream(file);
    stream.on("data", (chunk) => hash.update(chunk));
    stream.on("end", () => resolve(hash.digest("hex")));
    stream.on("error", reject);
  });
}

function formatSize(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / 1024 / 1024).toFixed(2) + " MB";
}

function versionToCode(version) {
  const m = String(version).match(/(\d+)\.(\d+)\.(\d+)/);
  if (!m) return null;
  const major = parseInt(m[1], 10);
  const minor = parseInt(m[2], 10);
  const patch = parseInt(m[3], 10);
  return major * 100 + minor * 10 + patch;
}

function getToolBlock(source, id) {
  const re = new RegExp('\\{\\s*\\n\\s*id:\\s*"' + id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '"');
  const m = re.exec(source);
  if (!m) return null;
  const start = m.index;
  const end = source.indexOf("\n  },", start);
  if (end === -1) return null;
  return { start, end: end + "\n  },".length };
}

function setField(block, key, value) {
  const serialized = typeof value === "number" ? String(value) : JSON.stringify(value);
  const re = new RegExp("^(\\s*" + key + ":\\s*)(.*?)(,?)\\s*$", "m");
  if (!re.test(block)) throw new Error("TOOLS 条目缺少字段：" + key);
  return block.replace(re, "$1" + serialized + "$3");
}

function getField(block, key) {
  const m = new RegExp('^\\s*' + key + ':\\s*"([^"]*)"', "m").exec(block);
  return m ? m[1] : "";
}

function getBaseUrls(source) {
  const sb = { window: {} };
  require("vm").createContext(sb);
  require("vm").runInContext(source, sb);
  const S = sb.window.SITE;
  return {
    base: S.siteUrl.replace(/\/+$/, ""),
    slug: S.githubUsername
  };
}

/* ---------- 线上同步（仅 --upload 时执行） ---------- */

function getToken() {
  try {
    const out = execFileSync("git", ["credential", "fill"], {
      input: "protocol=https\nhost=github.com\n\n",
      encoding: "utf8",
      stdio: ["pipe", "pipe", "ignore"]
    });
    const m = /^password=(.+)$/m.exec(out);
    if (m && m[1].trim()) return m[1].trim();
  } catch (e) { /* ignore */ }
  fail("未找到本机 GitHub 凭据，请先登录或去掉 --upload 手动推送");
}

function curlApi(method, urlPath, token, bodyFile, outFile) {
  const args = [
    "-sS", "-X", method,
    "https://api.github.com" + urlPath,
    "-H", "Authorization: Bearer " + token,
    "-H", "Accept: application/vnd.github+json",
    "-H", "X-GitHub-Api-Version: 2022-11-28",
    "--max-time", "300"
  ];
  if (bodyFile) args.push("-d", "@" + bodyFile);
  if (outFile) args.push("-o", outFile, "-w", "%{http_code}");
  return execFileSync("curl", args, { encoding: "utf8", maxBuffer: 1024 * 1024 * 4 }).trim();
}

function remoteSha(repoPath, token) {
  const out = curlApi("GET", "/repos/" + repoName + "/contents/" + repoPath, token);
  try {
    const data = JSON.parse(out);
    if (data.message && /Bad credentials|API rate limit/i.test(data.message)) fail("GitHub API：" + data.message);
    return data.sha || "";
  } catch (e) { return ""; }
}

function uploadFile(repoPath, file, token, message) {
  const size = fs.statSync(file).size;
  if (size > MAX_PAGES_FILE) {
    fail("文件超过 GitHub Pages 单文件上限 100MB（" + formatSize(size) + "），请改用本仓库 Releases 附件或外部对象存储");
  }
  const contentApi = "/repos/" + repoName + "/contents/" + repoPath;
  const remote = remoteSha(repoPath, token);
  const payload = {
    message: message || "publish package: " + repoPath,
    content: fs.readFileSync(file).toString("base64"),
    encoding: "base64"
  };
  if (remote) payload.sha = remote;
  const os = require("os");
  const tmp = path.join(os.tmpdir(), "wb-gh-payload-" + process.pid + ".json");
  const resp = path.join(os.tmpdir(), "wb-gh-resp-" + process.pid + ".txt");
  fs.writeFileSync(tmp, JSON.stringify(payload), "utf8");
  let code;
  try {
    code = curlApi("PUT", contentApi, token, tmp, resp);
  } finally {
    try { fs.unlinkSync(tmp); } catch (e) { /* ignore */ }
    try { fs.unlinkSync(resp); } catch (e) { /* ignore */ }
  }
  if (code !== "200" && code !== "201") fail("上传失败：" + repoPath + " | HTTP " + code);
}

let repoName = "";

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.file || !args.id) {
    console.log("用法：node scripts/publish-package.js --file <安装包路径> --id <工具id> [--version 1.0.1] [--upload]");
    fail("缺少 --file 或 --id");
  }
  const src = path.resolve(args.file);
  if (!fs.existsSync(src) || !fs.statSync(src).isFile()) fail("找不到安装包文件：" + src);
  const size = fs.statSync(src).size;
  if (size === 0) fail("安装包为空文件");

  let source = fs.readFileSync(postsFile, "utf8");
  const blockInfo = getToolBlock(source, args.id);
  if (!blockInfo) fail("TOOLS 中找不到 id 为 " + args.id + " 的工具");
  let block = source.slice(blockInfo.start, blockInfo.end);

  const fileName = path.basename(src).replace(/[\\/:*?"<>|]/g, "-");
  const { base, slug } = getBaseUrls(source);
  repoName = slug + "/" + slug + ".github.io";

  const version = args.version || getField(block, "version");
  if (!version) fail("无法确定版本号，请加 --version");
  const versionCode = args["version-code"] ? parseInt(args["version-code"], 10) : versionToCode(version);
  if (!versionCode || isNaN(versionCode)) fail("版本号格式应为 x.y.z，或用 --version-code 指定整数");

  const sha256 = await sha256Of(src);
  const today = new Date().toISOString().slice(0, 10);
  const downloadUrl = base + "/downloads/" + encodeURIComponent(fileName);
  const releasePage = base + "/#/download/" + encodeURIComponent(args.id);

  block = setField(block, "version", version);
  block = setField(block, "versionCode", versionCode);
  block = setField(block, "updated", today);
  block = setField(block, "fileName", fileName);
  block = setField(block, "size", formatSize(size));
  block = setField(block, "sha256", sha256);
  block = setField(block, "downloadUrl", downloadUrl);
  block = setField(block, "releasePage", releasePage);
  block = setField(block, "fileReady", true);
  if (args.notes) block = setField(block, "releaseNotes", args.notes);
  if (args.mandatory) block = setField(block, "mandatory", true);

  source = source.slice(0, blockInfo.start) + block + source.slice(blockInfo.end);
  fs.writeFileSync(postsFile, source, "utf8");

  fs.mkdirSync(downloadsDir, { recursive: true });
  const dest = path.join(downloadsDir, fileName);
  if (path.resolve(dest) !== src) fs.copyFileSync(src, dest);

  require("./generate-feeds.js");

  console.log("已发布：" + fileName + " (" + formatSize(size) + ")");
  console.log("SHA-256：" + sha256);
  console.log("下载地址：" + downloadUrl);
  console.log("版本：" + version + " / versionCode=" + versionCode);

  if (args.upload) {
    const token = getToken();
    console.log("正在同步到线上仓库 " + repoName + " ...");
    uploadFile("downloads/" + fileName, dest, token, "publish package: " + fileName);
    const changed = [
      "assets/js/posts.js",
      "api/update.json",
      "api/update/" + args.id + ".json",
      "feed.xml",
      "sitemap.xml",
      "robots.txt"
    ];
    for (const f of changed) {
      if (fs.existsSync(path.join(root, f))) {
        uploadFile(f, path.join(root, f), token, "publish " + args.id + " v" + version);
      }
    }
    console.log("线上同步完成，等待 GitHub Pages 重建（约 1 分钟）即可访问。");
  } else {
    console.log("未加 --upload：本地已就绪，提交推送后即可上线。");
  }
}

main().catch((e) => fail(e.message || String(e)));
