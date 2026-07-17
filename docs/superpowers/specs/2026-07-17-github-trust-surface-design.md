# GitHub 仓库信任面设计

## 背景与目标

仓库当前功能真实且测试充分，但 README 仍混有 `Backlink-Friendly Description`、推荐 anchor、`SEO And Attribution` 等索链文案；中英文能力、生产配置和更新记录也已经漂移。仓库缺少贡献指南、安全报告渠道和结构化 Issue/PR 模板，最新 GitHub Release 则仍是 2026-05-30 的 `v0.2.0` PWA 里程碑。

本设计对应 GitHub Issue #9。目标是把仓库变成可信、可维护的开发者入口：第一屏说明产品解决什么问题，使用和自托管路径可复制，数据处理边界透明，贡献与安全流程真实，Release 与当前 tag 的范围不互相冒充。它不是一次 SEO 改写，也不在本期发布 Badge、Awesome List、Show HN 或新版本。

## 已确认边界

- Issue #6/#7 的 GitHub 仓库根 README 导入与相对资源保真已经完成，可写入准确使用方式。
- Issue #8 的匿名分享默认 noindex、生产 fail-closed 和可信删除边界已经完成，README 必须保持一致。
- 现有 `v0.2.0` Release 只代表 2026-05-30 的 PWA/file handling milestone；不能把之后的 web app 更新倒灌为该 tag 的交付内容。
- `package.json` 仍为 `0.2.0`，线上 changelog 使用 CalVer product update。Issue #9 不决定新的版本策略、不创建 tag、不发布新 Release。
- 当前仓库未启用 GitHub Private Vulnerability Reporting，也没有经用户确认可公开的 security email。`SECURITY.md` 的最终渠道必须先得到用户授权，不能暴露 git author email 或要求在公开 Issue 粘贴漏洞细节。

## README 信息架构

README 保留英文主文档和中文摘要，但不再复制两套长更新表与关键词清单。建议结构：

1. 产品名、一句定位、Live/Workspace/License 链接。
2. 一张仓库内真实产品截图，优先 `public/feature-screenshots/readme-ai-workspace.webp`。
3. `Quick Start`：Paste/File，以及 `Workspace -> URL -> https://github.com/owner/repo`。
4. 5–7 个核心能力：README/GFM、Mermaid/math、GitHub/raw/Gist、local folder、conversion、share/export、PWA。
5. `Data handling` 表：browser-local、remote import、conversion、share、waitlist 分别写清数据去向，并链接 Privacy/import/share runbook。
6. `Known limitations`：private GitHub repo、RST/AsciiDoc、浏览器 File System Access 支持、text-heavy PDF、远程资源依赖源站、匿名 share noindex。
7. Local development、自托管与生产配置入口；不在 README 复制 secret 值或完整运维手册。
8. Release 说明：明确最新 GitHub Release 是旧 PWA milestone；更新的 web app 变化见仓库/线上 changelog，尚未形成更新 tag。
9. Contributing、Security、License 与中文摘要。

以下内容必须整段删除，不改写成温和版本：

- `Backlink-Friendly Description`
- `Suggested anchor text`
- `SEO And Attribution`
- `适合外链引用的描述`
- `推荐 anchor text`
- `SEO 与引用`
- 以关键词枚举为主体的定位段落

README 不加入 Preview Badge；这需要后续产品入口与滥用边界设计。

## GitHub README 导入说明

README 使用一个虚构的可复制示例，不把本仓库或用户私有 URL写入 analytics 文案：

```text
https://github.com/owner/repo
```

步骤固定为：打开 Workspace，选择 URL，粘贴仓库根 URL。补充：

- 服务端通过 GitHub API 找默认分支的 GitHub-recognized README。
- Markdown、extensionless 和 plain-text README 可以导入；RST/AsciiDoc 明确拒绝。
- private、empty、404、无 README 或匿名 API rate limit 会给低基数错误。
- GitHub blob/raw、Gist 和普通 public Markdown URL 继续支持。
- 远程图片与相对链接按已验证来源上下文解析；不会把完整 URL 发送到 analytics。

## 数据处理与自托管

README 的简表是事实入口，不替代 Privacy/Runbook：

| 流程 | 默认数据处理 |
| --- | --- |
| Paste/local file/local folder | 浏览器本地处理；除非用户主动执行服务端动作。 |
| GitHub/Gist/raw URL | URL 发送到安全 import 边界，由服务端抓取公开内容并持久限流。 |
| Document conversion | 文件上传到 conversion route，在服务端内存中转换；需说明格式与质量限制。 |
| Stored share | Markdown 正文进入已配置的 share storage；匿名页面默认 noindex。 |
| Waitlist | 邮箱进入服务端存储并由 Resend 发送确认。 |

生产环境配置只列变量名和文档链接。GitHub/raw import 与 share 创建都依赖 `DATABASE_URL|POSTGRES_URL` 和强 `IMPORT_RATE_LIMIT_SECRET`；share 还需 Blob token 或 OIDC。local fallback 只能用于开发/隔离演练，不能写成生产降级方案。

## 仓库信任文件

### CONTRIBUTING.md

- issue-first 的适用范围；小修可直接 PR，大改先讨论。
- Node/npm 安装、本地运行、定向测试、完整测试和 webpack build 命令。
- 分支/提交不过度规定风格，但要求 scope 小、测试与文档同步。
- PR 必须说明安全/隐私、README/changelog/release impact。
- 禁止提交 secret、用户内容、真实 private URL 或生产数据。

### SECURITY.md

- 只支持一个经用户确认的真实私密渠道：优先 GitHub Private Vulnerability Reporting；备选为用户提供的公开 security email。
- 明确不要通过公开 Issue 披露漏洞细节、Token、数据库 URL、用户内容或可利用 payload。
- 说明维护范围是当前受维护源代码与 hosted app；tagged release 可能滞后。
- 可以给出“尽力在 5 个工作日内确认收到”，但不承诺修复 SLA 或奖金。
- 在渠道未确认前，不提交虚假/占位 `SECURITY.md`。

### Issue templates

- Bug report：最小复现、预期/实际、浏览器、入口/source type、是否回归、隐私确认。
- Feature request：用户问题、工作流、期望结果、替代方案、scope 边界。
- `config.yml` 提供文档、Security 和 Question links；Security link 只有在真实渠道可用后加入。
- 不要求用户上传私有 Markdown、完整 URL 或 secret。

### PR template

只包含 scope、测试、截图、文档/Release impact、安全/隐私 impact 和 checklist。避免引入重流程。

本期不强行新增 CODE_OF_CONDUCT：其执法举报同样需要经用户确认的私密渠道，而 Issue #9 的明确验收集中在 CONTRIBUTING、SECURITY 与 templates。渠道确认后可单独采用标准 Contributor Covenant。

## 文档回归测试

新增 `tests/docs/repository-trust.test.ts`：

- 禁止中英文索链短语与 keyword-list 标题回归。
- README 必须包含截图、Quick Start、GitHub repo root 示例、Data handling、Known limitations、share noindex 和双轨 Release 说明。
- 解析 README 的相对 Markdown link/image，移除 query/hash 后验证目标文件真实存在且不越出仓库。
- CONTRIBUTING 与 Issue/PR templates 的契约不依赖安全渠道，可先独立 RED/GREEN；SECURITY 契约只在渠道确认后加入。
- 渠道确认后，SECURITY 必须存在并包含真实私密渠道，且不得包含 placeholder email、公开 Issue 披露指引或真实 secret。
- 文档只做静态确定性检查；外部 URL 状态由验收脚本/人工请求检查，不让 test suite 依赖网络。

## GitHub Release 策略

Issue #9 不创建新 tag/Release，也不把 `26.716` 伪装成 SemVer Release。代码改动完成完整测试、whole-branch review 且 Critical/Important findings 清零后，才对现有 `v0.2.0` Release 追加一段范围说明，保留原 Added/Changed/Notes：

> This tag records the May 30, 2026 PWA and file-opening milestone. Newer hosted web-app updates are tracked in CHANGELOG.md and the live changelog; they are not represented by a newer GitHub tag yet.

这是一项独立、可回滚的 GitHub metadata 写操作：执行前保存当前 body 原文，构造 `original body + exact scope note` 的唯一 expected body；仅在 note 不存在时写入。执行后重新读取并与 expected body 全文精确比较，同时断言 scope note 只出现一次；任何不相等都视为失败并停止。Issue 留证。新的 SemVer/CalVer 选择、tag 和正式发布必须另行授权。

## 公开链接与截图验收

- README 只保留真正帮助使用/贡献的外部链接，减少七个落地页的目录式堆叠。
- 本地链接由自动测试验证；外部 `https` 链接在验收时以 HEAD/GET 跟随重定向检查 2xx/3xx。
- 链接检查失败需区分真实 4xx/5xx 与反爬/HEAD 不支持，必要时改用 GET。
- README screenshot 必须引用仓库内已存在 WebP，alt text 描述实际界面；不新造营销截图。
- GitHub repo description/topics 是仓库 settings 写操作，不在本代码 PR 内冒充完成；可在 Issue 留待用户确认的建议。

## 验收与发布门禁

- README 无索链/anchor/SEO 关键词清单，中英文事实一致。
- GitHub repo root README 使用路径、数据处理、自托管、限制、贡献和安全渠道清楚。
- trust files/templates 静态测试通过，外部链接核验留证。
- 文档定向测试、full Vitest、webpack production build 与 diff check 通过。
- 只创建 stacked Draft PR；不合并、不部署。
- Release body 只追加旧 tag 范围说明，不创建新版本；仓库 settings/PVR 必须有用户明确授权。
