# 数据采集规范（COLLECTING）

本文件约束每日自动采集（以及任何人工补充）如何向 `assets/js/data.js` 添加职业条目。

## 流程

1. 读当前 `assets/js/data.js`，记住已有条目的 `id` 和 `name`，避免重复。
2. 通过公开渠道（搜索、行业页面、公开报告）寻找**库里没有**的职业/副业/谋生路径。
3. 只提取**客观事实**：职业名称、收入区间、入行门槛、启动成本、上手周期、技能要求、需求趋势。
4. **用自己的话**撰写 `summary`（50–80 字）与 `tips`（30–60 字）。禁止照抄任何来源的原文、原句；来源仅作事实参考，记录在 `sourceUrl`。
5. 运行入库脚本（逐条或批量）：
   ```bash
   node scripts/add-entry.mjs entry.json          # 单条
   node scripts/add-entry.mjs batch.json          # 数组多条
   echo '<json>' | node scripts/add-entry.mjs     # stdin
   ```
   脚本会校验字段、查重（id / name 双重）、更新 `SITE_META.updatedAt`；重复与不合法条目会被跳过并在输出里说明。
6. 提交并推送：`git add -A && git commit -m "采集：新增 N 条职业（YYYY-MM-DD）" && git push`，随后确认 GitHub Pages 构建成功。

## 字段定义

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `id` | string | ✅ | 小写拼音或英文 slug，`[a-z0-9-]`，全局唯一 |
| `name` | string | ✅ | 职业名，2–12 字，全局唯一 |
| `category` | string | ✅ | 分类，优先用已有分类；确需新分类时用 4 字以内中文 |
| `difficulty` | number | ✅ | 入行难度 1–5（1=很容易，5=很难） |
| `incomeMin` / `incomeMax` | number | ✅ | 月收入区间（元）；无底薪按单提成的填 `0`–上限 |
| `startupCost` | number | ✅ | 启动成本（元），0 表示几乎为零 |
| `weeksToEntry` | number | ✅ | 上手周期（周），最长 52 |
| `fitFor` | string | ✅ | 适合谁，15–40 字 |
| `summary` | string | ✅ | 路径拆解，50–80 字，**原创** |
| `tips` | string | ✅ | 从业者提醒，30–60 字，**原创** |
| `cert` | boolean | ➖ | 需要证书/备案时为 `true` |
| `source` | string | ✅ | `"seed"`（编辑种子）或 `"collected"`（自动采集） |
| `sourceUrl` | string | ➖ | 采集条目的事实来源 URL（`collected` 必填，`seed` 留空） |
| `collected` | string | ✅ | 入库日期 `YYYY-MM-DD` |

## 硬性规则

- **原创性**：`summary` / `tips` / `fitFor` 必须原创改写。来源文字只用来核对事实，不进入本站。
- **真实收入**：区间必须有公开来源支撑；拿不准的数字不要写，宁缺毋滥。
- **禁采领域**：违法或灰色项目（赌博、刷单、代写代考、违规集资、无资质医疗服务等）一律不采。
- **数量**：单日 0–10 条。没有可靠新素材就 0 条并说明原因，不为凑数降低标准。
- **不可变**：已入库条目的 `id` / `name` 不可修改；其他字段如需修正走独立 commit 并在 commit message 里说明。
