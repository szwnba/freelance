# Freelance · 谋生路径地图

按「入行难度 × 月收入」整理普通人可上手的职业与副业，交互式地图 + 列表浏览，**每天 20:00 自动采集新职业**。

线上地址：https://szwnba.github.io/freelance/

## 站点特点

- **原创内容**：全部职业条目（拆解文案、提醒、字段数据）为本站原创撰写；自动采集只取公开信息中的客观事实，用自己的话改写并标注来源。
- **数据驱动**：站点由 `assets/js/data.js` 单文件驱动，加数据即更新站点，无需碰页面代码。
- **每天更新**：定时采集自动化（见下文），单日 0–10 条，宁缺毋滥。
- **零依赖**：纯静态 HTML/CSS/JS，无框架、无外部请求、可完全离线运行。

## 文件结构

| 文件 | 说明 |
|---|---|
| `index.html` | 单页站点（地图 / 列表 / 详情弹层 / 关于） |
| `assets/css/style.css` | 自有视觉系统（暖纸底 / 墨字 / 蜜橙强调） |
| `assets/js/data.js` | 职业数据（42 条种子 + 每日采集追加） |
| `assets/js/app.js` | 地图散点图（SVG 对数轴）、列表、筛选、深链渲染 |
| `scripts/add-entry.mjs` | 数据入库脚本：字段校验 + id/name 双查重 + 更新时间戳 |
| `COLLECTING.md` | 采集规范：字段定义、原创性硬约束、禁采清单 |

## 每日自动采集

- 时间：每天 20:00（本地时间）
- 方式：自动化 Agent 搜索公开信息 → 提炼事实 → 原创改写 → `scripts/add-entry.mjs` 入库 → git 提交推送 → Pages 自动重建
- 规则与字段：见 [COLLECTING.md](COLLECTING.md)

## 本地开发

```bash
python3 -m http.server 8000
# 打开 http://127.0.0.1:8000
```

手工加数据：

```bash
echo '<单条JSON>' | node scripts/add-entry.mjs
git add -A && git commit -m "新增：某某职业" && git push
```

## 部署

GitHub Pages：`main` 分支 / 根目录，推送即自动发布。

## 历史说明

本仓库最初的授权镜像备份封存在 tag `mirror-backup-20261206`，当前主线为全新原创实现，与该镜像无代码或内容继承关系。
