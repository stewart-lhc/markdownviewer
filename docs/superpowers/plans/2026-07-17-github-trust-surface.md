# GitHub 仓库信任面实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 清除仓库的索链/关键词痕迹，把 README、贡献、安全和 Issue/PR 流程改成真实、可验证的开发者入口，并准确说明旧 GitHub Release 的范围。

**Architecture:** README 收敛为双语但不重复维护的事实入口；仓库 trust files 将贡献、安全和提交流程拆出；一个离线 Vitest 文档契约验证禁止短语、必备章节、相对链接和模板字段；外部 URL 与 GitHub Release metadata 在代码验收后独立核验/更新。

**Tech Stack:** Markdown、GitHub Issue Forms YAML、Vitest、Node.js filesystem、GitHub CLI、Next.js webpack build。

## Global Constraints

- 只在 `D:\GitHub\markdownviewer-issue-9` 与 `codex/issue-9-github-trust-cleanup` 工作；基线为 Issue #8 head `ed4d96e96cb57bd7a6b8b09b6854ce7b795794c3`。
- README/文档默认中文说明，但公开仓库保留准确英文主文档和中文摘要。
- 删除所有 backlink、anchor、SEO keyword-list 索链文案，不换同义句保留。
- 不增加 Badge、Awesome List/HN/Reddit/Product Hunt 发布，不创建 tag/new Release，不修改生产。
- 不写 secret、用户内容、真实 private URL、生产配置值或未经授权的个人邮箱。
- SECURITY 的真实渠道是 blocking gate：优先用户授权启用 GitHub Private Vulnerability Reporting；否则必须由用户提供可公开 security email。未决时先完成其他任务，不提交 placeholder 渠道。
- GitHub repo settings、description/topics 与 PVR 只有用户明确授权后才修改。
- 测试使用 `D:\tmp` TEMP/TMP 和本地 Vitest；build 使用 `next build --webpack`。
- 只创建以 Issue #8 branch 为 base 的 stacked Draft PR；不 merge/deploy。

---

### Task 1: README 信任面与事实收敛

**Files:**
- Modify: `README.md`
- Create: `tests/docs/repository-trust.test.ts`

- [ ] **Step 1: 写 README 契约 RED 测试**

测试至少断言：

- 禁止 `Backlink-Friendly Description`、`Suggested anchor text`、`SEO And Attribution`、`适合外链引用的描述`、`推荐 anchor text`、`SEO 与引用`。
- README 包含仓库内 screenshot、Quick Start、`https://github.com/owner/repo`、Data handling/数据处理、Known limitations/已知限制、anonymous share noindex、latest GitHub release scope。
- 中英文 production share 配置均不声称只需一个 Blob token 或可在生产 silent local fallback。
- 解析 README 相对 links/images，解码并去掉 hash/query，验证文件存在且 resolved path 保持在 repo root。

- [ ] **Step 2: 运行 RED**

```powershell
$env:TEMP='D:\tmp\markdownviewer-issue9-task1'; $env:TMP=$env:TEMP; .\node_modules\.bin\vitest.cmd run tests/docs/repository-trust.test.ts
```

Expected: 因禁用短语、缺失结构或测试文件新契约而 FAIL，不得是环境错误。

- [ ] **Step 3: 重写 README 为最小双语事实入口**

删除两张 Recent Updates 复制表和所有索链段；加入真实 WebP screenshot、GitHub repo-root import 的 UI 路径与限制、Data handling、Known limitations、开发/自托管配置入口、Release 双轨说明与 trust docs 链接。保留 MIT、Live/Workspace、核心能力，不保留七个落地页目录式清单。

- [ ] **Step 4: 运行 Task 1 GREEN**

Run 同 Step 2。Expected: 全部 PASS。

- [ ] **Step 5: 提交 Task 1**

```powershell
git add README.md tests/docs/repository-trust.test.ts
git commit -m "docs: rebuild repository trust surface"
```

---

### Task 2: CONTRIBUTING、SECURITY 与 GitHub templates

**Files:**
- Create: `CONTRIBUTING.md`
- Create after channel gate: `SECURITY.md`
- Create: `.github/ISSUE_TEMPLATE/bug_report.yml`
- Create: `.github/ISSUE_TEMPLATE/feature_request.yml`
- Create: `.github/ISSUE_TEMPLATE/config.yml`
- Create: `.github/PULL_REQUEST_TEMPLATE.md`
- Modify: `tests/docs/repository-trust.test.ts`

- [ ] **Step 1: 确认安全渠道 gate**

满足一个且只满足一个：

1. 用户明确授权启用 GitHub Private Vulnerability Reporting，并在 settings/API 验证已启用；或
2. 用户提供明确允许公开的 security email。

若未满足，继续 CONTRIBUTING/templates 的 RED/GREEN，但不创建虚假 SECURITY，不把 Task 2 标完成。

- [ ] **Step 2: 写 trust files/templates RED 测试**

断言文件存在、Issue Form YAML 有 `name/description/title/labels/body`、bug form 有 reproduction/browser/privacy、feature form 有 problem/outcome/scope、PR template 有 tests/docs/security。SECURITY 必须含真实私密渠道、supported scope、公开披露禁令，且不含 `example.com`/`TODO`/placeholder。

- [ ] **Step 3: 运行 RED**

```powershell
$env:TEMP='D:\tmp\markdownviewer-issue9-task2'; $env:TMP=$env:TEMP; .\node_modules\.bin\vitest.cmd run tests/docs/repository-trust.test.ts
```

Expected: 因 trust files 缺失或字段不足而 FAIL。

- [ ] **Step 4: 实现最小 trust docs**

CONTRIBUTING 写真实开发/测试/build、privacy/security 和 docs/release impact；templates 不要求用户粘贴私有内容；SECURITY 只使用已确认渠道。`config.yml` 只链接现有可用页面和已确认 Security channel。

- [ ] **Step 5: 运行 GREEN 并提交**

```powershell
$env:TEMP='D:\tmp\markdownviewer-issue9-task2'; $env:TMP=$env:TEMP; .\node_modules\.bin\vitest.cmd run tests/docs/repository-trust.test.ts
git add CONTRIBUTING.md SECURITY.md .github tests/docs/repository-trust.test.ts
git commit -m "docs: add repository contribution and security workflows"
```

---

### Task 3: 外部链接、截图与 Release 范围说明

**Files:**
- Modify: `CHANGELOG.md`
- Modify if needed: `README.md`
- Modify: `tests/docs/repository-trust.test.ts`
- External metadata after code review: GitHub Release `v0.2.0` body only

- [ ] **Step 1: 离线文档/截图验证**

运行 trust test，确认 README 相对 links/images 全部存在；确认 screenshot 是当前仓库已有真实 WebP，alt text 非营销空话。

- [ ] **Step 2: 外部链接状态检查**

从 README 提取唯一 `https` URL，使用 HEAD 跟随重定向；HEAD 被拒绝时用最小 GET。记录 final URL/status，不在测试 suite 联网。真实 4xx/5xx 必须修或移除。

- [ ] **Step 3: Release metadata 安全更新**

先用 `gh release view v0.2.0` 重新读取 body/tag/date。只在原文末尾不存在 scope note 时追加：旧 tag 代表 May 30 PWA/file-opening milestone；更新 web app 变化见仓库/线上 changelog，尚无更新 GitHub tag。不得改 tag、标题、target、assets 或原有正文，不得列未 merge/deploy 的 #7/#8 功能。

- [ ] **Step 4: 读取回验并留 Issue 证据**

重新 `gh release view v0.2.0`，断言原正文仍在、scope note 只出现一次、链接有效。Issue #9 评论记录 Release URL、检查日期和未创建新 Release。

- [ ] **Step 5: 更新 changelog 与提交**

在当前 Unreleased/产品更新段说明仓库 trust cleanup、templates、README事实边界与旧 Release scope；不得声称 GitHub metadata 在实际执行前已更新。

```powershell
git add README.md CHANGELOG.md tests/docs/repository-trust.test.ts
git commit -m "docs: align repository release and trust notes"
```

---

### Task 4: 完整验证、独立审查与 Draft PR

- [ ] **Step 1: 定向测试**

```powershell
$env:TEMP='D:\tmp\markdownviewer-issue9-docs'; $env:TMP=$env:TEMP; .\node_modules\.bin\vitest.cmd run tests/docs/repository-trust.test.ts
```

- [ ] **Step 2: 完整验证**

```powershell
$env:TEMP='D:\tmp\markdownviewer-issue9-full'; $env:TMP=$env:TEMP; .\node_modules\.bin\vitest.cmd run
$env:TEMP='D:\tmp\markdownviewer-issue9-build'; $env:TMP=$env:TEMP; .\node_modules\.bin\next.cmd build --webpack
git diff --check
```

- [ ] **Step 3: Task 与 whole-branch review**

每个 Task 使用 fresh reviewer；修复所有 Critical/Important findings。Whole review 从 Issue #8 base 到最终 head 检查 README事实、模板隐私、SECURITY渠道、Release metadata 和测试覆盖。

- [ ] **Step 4: 创建 stacked Draft PR**

Base 为 `codex/issue-8-share-safety`。PR body 说明没有新 tag/Release、只给旧 `v0.2.0` 追加 scope note，并列出外部链接和完整测试/build 证据。不 merge/deploy。

## 计划自检

- Coverage：README、GitHub import、数据处理、自托管、限制、贡献、安全、templates、截图、links、旧 Release scope 均有实现与证据。
- Safety：SECURITY 不使用未经授权邮箱；Release 不重写旧 tag 功能；模板不索要私有内容。
- Scope：不做 Badge、分发、repo topics/settings、新 tag、SemVer/CalVer 决策或部署。
- Gate：PVR/security email 是唯一未决用户选择；其余任务可先执行，但 Issue #9 不在渠道真实前完成。

