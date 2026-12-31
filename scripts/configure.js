#!/usr/bin/env node
/* 一键替换站点占位配置，并同步重新生成 feed.xml
   用法示例：
   node scripts/configure.js --username my-name --author 张三 --title 张三的博客 --email me@example.com
   可选参数：--subtitle --description --domain --since
   不带参数时：仅根据当前 posts.js 重新生成 feed.xml */

"use strict";

const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const postsFile = path.join(root, "assets/js/posts.js");

const FIELDS = {
  username: "githubUsername",
  author: "author",
  title: "title",
  subtitle: "subtitle",
  description: "description",
  email: "email",
  domain: "customDomain",
  since: "since"
};

const args = process.argv.slice(2);
const updates = {};

for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (!arg.startsWith("--")) continue;
  const eq = arg.indexOf("=");
  const key = eq === -1 ? arg.slice(2) : arg.slice(2, eq);
  const value = eq === -1 ? args[++i] : arg.slice(eq + 1);
  if (!(key in FIELDS)) {
    console.error("未知参数: --" + key + "（可用：" + Object.keys(FIELDS).join(", ") + "）");
    process.exit(1);
  }
  if (value === undefined) {
    console.error("参数 --" + key + " 缺少值");
    process.exit(1);
  }
  updates[FIELDS[key]] = value;
}

let text = fs.readFileSync(postsFile, "utf8");
const start = text.indexOf("window.SITE = {");
const end = text.indexOf("\n};", start);
if (start === -1 || end === -1) {
  console.error("未找到 window.SITE 配置块");
  process.exit(1);
}

let block = text.slice(start, end);

for (const [key, rawValue] of Object.entries(updates)) {
  let value = rawValue;
  if (key === "githubUsername") {
    value = value.trim();
    if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/.test(value)) {
      console.error("GitHub 用户名不合法: " + value);
      process.exit(1);
    }
  } else if (key === "customDomain") {
    value = value.trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "");
    if (value && !/^[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(value)) {
      console.error("自定义域名不合法: " + value);
      process.exit(1);
    }
  } else if (key === "email") {
    value = value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      console.error("邮箱不合法: " + value);
      process.exit(1);
    }
  } else if (key === "since") {
    if (!/^\d{4}$/.test(value.trim())) {
      console.error("建站年份不合法: " + value);
      process.exit(1);
    }
    value = Number(value.trim());
  }

  const serialized = typeof value === "number" ? String(value) : JSON.stringify(value);
  const valuePattern = '"(?:\\\\.|[^"\\\\])*"|\\d+|\\[[^\\]]*\\]';
  const re = new RegExp("^(\\s*" + key + ":\\s*)(" + valuePattern + ")(,.*)$", "m");
  if (!re.test(block)) {
    console.error("配置块中未找到字段: " + key);
    process.exit(1);
  }
  block = block.replace(re, "$1" + serialized + "$3");
}

if (Object.keys(updates).length) {
  text = text.slice(0, start) + block + text.slice(end);
  fs.writeFileSync(postsFile, text, "utf8");
  console.log("已更新 assets/js/posts.js 中的 " + Object.keys(updates).length + " 项配置");
}

require("./generate-feeds.js");

if (!Object.keys(updates).length) {
  console.log("提示：可运行 node scripts/configure.js --username <用户名> --author <作者> 一键替换占位信息");
}
