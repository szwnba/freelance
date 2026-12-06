#!/usr/bin/env node
/* Freelance 数据入库脚本
   用法：
     node scripts/add-entry.mjs entry.json     # 单条
     node scripts/add-entry.mjs batch.json     # 数组
     echo '<json>' | node scripts/add-entry.mjs
   行为：校验字段 → id/name 查重 → 追加进 data.js → 更新 SITE_META.updatedAt。
   不合法或重复的条目会被跳过并以非零码报告（重复码 2，校验失败码 3）。 */

import { readFileSync, writeFileSync } from "node:fs";

const DATA_FILE = new URL("../assets/js/data.js", import.meta.url);
const CATEGORIES_HINT = ["体力服务", "手艺技能", "内容创作", "数字远程", "买卖经营", "专业技术"];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ID_RE = /^[a-z0-9][a-z0-9-]{1,39}$/;

function fail(msg, code) {
  console.error("✗ " + msg);
  process.exit(code);
}

// ---------- 读取待入库条目 ----------

let raw;
const arg = process.argv[2];
if (arg) {
  raw = readFileSync(arg, "utf8");
} else {
  raw = readFileSync(0, "utf8");
}

let input;
try {
  input = JSON.parse(raw);
} catch (e) {
  fail("输入不是合法 JSON：" + e.message, 3);
}
const entries = Array.isArray(input) ? input : [input];

// ---------- 加载现有数据（执行我们自己维护的 data.js） ----------

const src = readFileSync(DATA_FILE, "utf8");
let existing;
try {
  existing = new Function(src + "\nreturn { OCCUPATIONS, SITE_META };")();
} catch (e) {
  fail("data.js 无法解析：" + e.message, 3);
}
const list = existing.OCCUPATIONS;
const meta = existing.SITE_META;
const seenIds = new Set(list.map((o) => o.id));
const seenNames = new Set(list.map((o) => o.name));

// ---------- 校验 + 入库 ----------

const added = [], skipped = [];

function validate(e, i) {
  const tag = e && (e.id || e.name) ? `#${i} [${e.id || e.name}]` : `#${i}`;
  if (!e || typeof e !== "object") return `${tag} 不是对象`;
  const req = ["id", "name", "category", "fitFor", "summary", "tips", "source", "collected"];
  for (const k of req) {
    if (typeof e[k] !== "string" || !e[k].trim()) return `${tag} 缺少或非法字段 ${k}`;
  }
  if (!ID_RE.test(e.id)) return `${tag} id 不合法（需 [a-z0-9-]，2–40 位）`;
  if (!e.name.trim() || e.name.length > 12) return `${tag} name 长度需在 1–12 字`;
  if (!DATE_RE.test(e.collected)) return `${tag} collected 需为 YYYY-MM-DD`;
  if (!["seed", "collected"].includes(e.source)) return `${tag} source 只能是 seed/collected`;
  if (e.source === "collected" && !(e.sourceUrl || "").startsWith("http")) return `${tag} collected 条目必须有 http(s) sourceUrl`;
  for (const k of ["difficulty", "incomeMin", "incomeMax", "startupCost", "weeksToEntry"]) {
    const v = e[k];
    if (typeof v !== "number" || !Number.isFinite(v) || v < 0) return `${tag} ${k} 必须是非负数字`;
  }
  if (!(e.difficulty >= 1 && e.difficulty <= 5)) return `${tag} difficulty 需在 1–5`;
  if (e.incomeMax < e.incomeMin) return `${tag} incomeMax 不能小于 incomeMin`;
  if (e.weeksToEntry > 52) return `${tag} weeksToEntry 最长 52 周`;
  if (e.summary.length < 40 || e.summary.length > 120) return `${tag} summary 长度需在 40–120 字（当前 ${e.summary.length}）`;
  if (e.tips.length < 20 || e.tips.length > 90) return `${tag} tips 长度需在 20–90 字（当前 ${e.tips.length}）`;
  if (e.fitFor.length > 50) return `${tag} fitFor 超过 50 字`;
  if (!e.cert && e.cert !== undefined) return `${tag} cert 只能是 true 或省略`;
  return null;
}

for (let i = 0; i < entries.length; i++) {
  const e = entries[i];
  const err = validate(e, i);
  if (err) { skipped.push(err); continue; }
  if (seenIds.has(e.id)) { skipped.push(`#${i} [${e.id}] id 已存在，跳过`); continue; }
  if (seenNames.has(e.name.trim())) { skipped.push(`#${i} [${e.name}] 名称已存在，跳过`); continue; }

  const clean = {
    id: e.id,
    name: e.name.trim(),
    category: e.category.trim(),
    difficulty: e.difficulty,
    incomeMin: Math.round(e.incomeMin),
    incomeMax: Math.round(e.incomeMax),
    startupCost: Math.round(e.startupCost),
    weeksToEntry: Math.round(e.weeksToEntry),
    fitFor: e.fitFor.trim(),
    summary: e.summary.trim(),
    tips: e.tips.trim(),
    source: e.source,
    collected: e.collected,
  };
  if (e.cert === true) clean.cert = true;
  if (e.sourceUrl) clean.sourceUrl = e.sourceUrl;

  list.push(clean);
  seenIds.add(clean.id);
  seenNames.add(clean.name);
  added.push(clean.name);
}

if (added.length === 0) {
  console.log("没有新增条目。");
  skipped.forEach((s) => console.log("  – " + s));
  process.exit(skipped.length ? 2 : 0);
}

// ---------- 重新生成 data.js ----------

meta.updatedAt = new Date().toISOString().slice(0, 10);

const header = `/* Freelance · 谋生路径地图 —— 原创数据文件
   本文件由种子数据 + 每日自动采集共同构成。
   字段说明见仓库 COLLECTING.md；请勿手改已有条目，
   新增请使用 scripts/add-entry.mjs（自动校验与查重）。 */

`;
const out =
  header +
  "const OCCUPATIONS = " + JSON.stringify(list, null, 2) + ";\n\n" +
  "const SITE_META = " + JSON.stringify(meta, null, 2) + ";\n";

writeFileSync(DATA_FILE, out, "utf8");

// 数据变了就递增 index.html 里的版本号，避免访客拿到缓存的旧数据
const INDEX_FILE = new URL("../index.html", import.meta.url);
let html = readFileSync(INDEX_FILE, "utf8");
const vMatch = html.match(/data\.js\?v=(\d+)/);
if (vMatch) {
  const next = Number(vMatch[1]) + 1;
  html = html.replace(/data\.js\?v=\d+/, "data.js?v=" + next);
  writeFileSync(INDEX_FILE, html, "utf8");
  console.log("✓ index.html 数据版本号 → v" + next);
}

console.log(`✓ 新增 ${added.length} 条：${added.join("、")}`);
console.log(`✓ 全库现有 ${list.length} 条，updatedAt = ${meta.updatedAt}`);
skipped.forEach((s) => console.log("  – " + s));
if (skipped.some((s) => s.includes("不合法") || s.includes("缺少") || s.includes("需为") || s.includes("长度"))) {
  process.exit(3);
}
if (skipped.length) process.exit(2);
