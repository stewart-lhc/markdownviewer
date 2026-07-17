# 分享安全与存储治理实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为匿名分享建立有界请求、跨实例创建配额、稳定错误契约、存储预算观察、可信物理删除和 noindex 纵深。

**Architecture:** `/api/share` 变为薄路由，调用可测试的 bounded-body handler；share 限流通过 namespace 复用 Issue #5 的 Neon 持久 limiter；store 使用结构化错误、96-bit ID 与单次 Blob 写入；可信 CLI 独立执行 Blob/local stats 和 ETag 删除；share 页面通过 metadata 与 `X-Robots-Tag` 双重禁止索引。

**Tech Stack:** Next.js 16、TypeScript、Vitest、Neon Postgres、Vercel Blob、Node.js CLI。

## Global Constraints

- 只在 `D:\GitHub\markdownviewer-issue-8` 与分支 `codex/issue-8-share-safety` 工作，基线为 Issue #7 提交 `6f361656a120df41e9140bb88f69e7048d70f8c0`。
- 所有行为遵循 TDD：先运行新增测试并看到因功能缺失而失败，再写最小实现并看到通过。
- 默认请求体 `4 MiB`，Markdown `500,000` 字符；配额 `5/10m + 20/24h`；软预算 `1 GiB`、70%/90%、24h 100 MiB/250 objects。必须集中配置。
- CLI 物理删除；不增加公网 Admin API、账号、owner token、tombstone、自动过期或 POST 热路径硬预算。
- 生产限流缺少可信客户端、数据库或强 secret 时 fail closed；被拒请求不得写 Blob。
- 不记录或输出正文、标题、sourceContext、原始 IP、完整 share ID、Token、数据库 URL。
- `app/api/share/route.ts` 只导出 Next 支持的 route symbols，避免 production build route export 失败。
- 测试使用 `D:\tmp` 的 `TEMP`/`TMP` 和本地可执行文件；production build 使用 `next build --webpack`。
- 不合并 PR、不部署、不创建生产 secret、不删除生产数据，除非用户另行明确授权。

---

### Task 1: 有界 POST、稳定错误和双窗口持久限流

**Files:**
- Create: `lib/server/share-errors.ts`
- Create: `lib/server/share-rate-limit.ts`
- Create: `lib/server/share-route-handler.ts`
- Modify: `lib/server/import-rate-limit.ts`
- Modify: `app/api/share/route.ts`
- Modify: `tests/share/share-route.test.ts`
- Modify: `tests/workspace/import-rate-limit.test.ts`
- Create: `tests/share/share-rate-limit.test.ts`

**Interfaces:**

```ts
export type ShareErrorCode =
  | "SHARE_INVALID_JSON"
  | "SHARE_CONTENT_REQUIRED"
  | "SHARE_SOURCE_CONTEXT_INVALID"
  | "SHARE_REQUEST_TOO_LARGE"
  | "SHARE_CONTENT_TOO_LARGE"
  | "SHARE_UNSUPPORTED_REQUEST_MEDIA_TYPE"
  | "SHARE_RATE_LIMITED"
  | "SHARE_RATE_LIMIT_UNAVAILABLE"
  | "SHARE_STORAGE_UNAVAILABLE";

export function createSharePostHandler(deps?: ShareHandlerDependencies): (request: Request) => Promise<Response>;
export async function consumeShareRateLimit(headers: HeaderReader, options?: ShareRateLimitOptions): Promise<ShareRateLimitResult>;
```

- [ ] **Step 1: 写 bounded body 与错误契约 RED 测试**

覆盖 `Content-Length > 4 MiB` 不读取 body、无长度 chunked 超限后取消、边界等于上限、UTF-8 多字节、malformed JSON、`application/problem+json`、415、未知巨大字段、空内容、非字符串 title 被忽略、500,001 字符以及非法 sourceContext。所有错误断言 `{code,error}` 与 `Cache-Control:no-store`，被拒请求断言零 store 调用。

- [ ] **Step 2: 运行 share route RED 测试**

```powershell
$env:TEMP='D:\tmp\markdownviewer-issue8-task1'; $env:TMP=$env:TEMP; .\node_modules\.bin\vitest.cmd run tests/share/share-route.test.ts
```

Expected: 因 handler、稳定 code 或 bounded reader 尚不存在而 FAIL，不得是环境错误。

- [ ] **Step 3: 实现错误类型、bounded reader 与薄路由**

handler 先限流，再验证 media type 和长度，再增量读取/解析/验证，最后注入 `createSharedDocument`。所有响应带 `Cache-Control:no-store`；底层异常仅映射为固定公开 code。route 只导出 `POST` 和 `runtime`。

- [ ] **Step 4: 写 namespace 与双窗口 RED 测试**

在 import limiter 测试断言默认 namespace 的 hash/现有计数兼容；在 share limiter 覆盖 5/10m、20/24h、跨实例 fake SQL、独立客户端、Vercel trusted header、IPv6 `/64`、namespace 隔离、缺配置 fail closed、429 headers 和第二窗口失败不写 store。

- [ ] **Step 5: 运行 rate-limit RED 测试**

```powershell
$env:TEMP='D:\tmp\markdownviewer-issue8-task1'; $env:TMP=$env:TEMP; .\node_modules\.bin\vitest.cmd run tests/workspace/import-rate-limit.test.ts tests/share/share-rate-limit.test.ts tests/share/share-route.test.ts
```

Expected: 因 `keyNamespace`、share 双窗口和 headers 尚未实现而 FAIL。

- [ ] **Step 6: 最小复用 Issue #5 limiter 并转 GREEN**

给 `ImportRateLimitOptions` 增加可选 `keyNamespace`，仅在非空时把 namespace 纳入 HMAC；默认输入保持原样。share limiter 依次消费 `share:create:10m` 与 `share:create:24h`。正常响应的单值 headers 选择剩余额度比例最低的窗口；拒绝时选择被拒窗口中 reset 最晚的一个，两个窗口同时拒绝时 `Retry-After` 取两者最大值。`RateLimit-Policy` 始终列出两个窗口。

- [ ] **Step 7: 运行 Task 1 定向测试**

```powershell
$env:TEMP='D:\tmp\markdownviewer-issue8-task1'; $env:TMP=$env:TEMP; .\node_modules\.bin\vitest.cmd run tests/share/share-route.test.ts tests/share/share-rate-limit.test.ts tests/workspace/import-rate-limit.test.ts tests/workspace/import-route.test.ts
```

Expected: 全部 PASS，import 行为与旧计数键不回归。

- [ ] **Step 8: 提交 Task 1**

```powershell
git add app/api/share/route.ts lib/server/share-errors.ts lib/server/share-rate-limit.ts lib/server/share-route-handler.ts lib/server/import-rate-limit.ts tests/share/share-route.test.ts tests/share/share-rate-limit.test.ts tests/workspace/import-rate-limit.test.ts
git commit -m "feat: bound and rate limit share creation"
```

---

### Task 2: Store 完整性、单次写入与可信管理 CLI

**Files:**
- Modify: `lib/share/share-store.ts`
- Create: `lib/share/share-id-patterns.json`
- Create: `lib/share/share-id.ts`
- Modify: `tests/share/share-store-credentials.test.ts`
- Create: `scripts/share-admin.mjs`
- Create: `tests/share/share-admin.test.ts`
- Modify: `package.json`

**Interfaces:**

```ts
export function isStoredShareIdCandidate(value);
export async function getShareStorageStats(options);
export async function deleteStoredShare(id, reason, options);
```

- [ ] **Step 1: 写 store RED 测试**

覆盖新 ID 为 `s_<24 lowercase hex>_<slug>` 且保留完整 96-bit 熵、一次 Blob 写失败只调用一次、稳定 storage error、Blob metadata 超限立即拒绝、metadata 正常但 stream 超限时中止、local 大文件有界读取、stored JSON 的 ID/hash/字符上限校验、slash/backslash/dot-segment 拒绝，以及旧 48-bit stored ID、seeded 和 legacy share 继续读取。额外构造语法重叠的短 `md-*`：有精确 stored object 时先读 stored，无 object 时才允许 legacy decode。

- [ ] **Step 2: 运行 store RED 测试**

```powershell
$env:TEMP='D:\tmp\markdownviewer-issue8-task2'; $env:TMP=$env:TEMP; .\node_modules\.bin\vitest.cmd run tests/share/share-store-credentials.test.ts tests/share/share-route.test.ts
```

Expected: 因旧 48-bit ID、三次重试和缺少完整性校验而 FAIL。

- [ ] **Step 3: 实现 store 加固并转 GREEN**

新 ID 使用 `s_${randomBytes(12).toString("hex")}_${slug}`；写入只尝试一次。`lib/share/share-id-patterns.json` 集中新/旧候选 pattern 和 seeded IDs，TypeScript validator 与 `.mjs` CLI 分别读取同一配置，并由契约向量测试证明输出一致。读取顺序严格为 seeded、精确 stored object、legacy decode；Blob 先检查 `result.blob.size`，再以 4 MiB 累计上限读取 stream；local 文件使用 stat 加有界 stream。解析后验证 pathname-derived ID、stored ID、SHA-256 与字符长度。

- [ ] **Step 4: 写 CLI RED 测试**

覆盖：TS/ESM validator 对相同向量输出一致；非法/seeded/traversal ID 拒绝；语法歧义 `md-*` 只有 backing object 存在才可删；reason fixed enum；Blob `head` + ETag `del`；仅 `BlobNotFoundError` 幂等；认证/网络/`BlobPreconditionFailedError` 失败；本地文件删除后不可读；stats 多页、空 store、总量与 24h 增长、warning/critical 阈值、环境覆盖、输出不含原始 ID/正文/标题/Token。

- [ ] **Step 5: 运行 CLI RED 测试**

```powershell
$env:TEMP='D:\tmp\markdownviewer-issue8-task2'; $env:TMP=$env:TEMP; .\node_modules\.bin\vitest.cmd run tests/share/share-admin.test.ts
```

Expected: 因 admin 模块和 CLI 尚不存在而 FAIL。

- [ ] **Step 6: 实现 Blob/local adapter、stats 与物理删除**

`scripts/share-admin.mjs` 同时导出可依赖注入的业务函数，并以 `import.meta.url` 入口判断保护 CLI 参数解析与 exit code；不引入 `tsx` 等额外 runtime。`stats` 不读取对象正文；`delete` 不接受任意 pathname，审计输出仅含截断 hash 和元数据。CLI 强制要求 `--storage local|blob`，不得根据凭据或目录静默选择 adapter；生产管理只允许显式 `--storage blob`，local adapter 仅用于隔离演练且 stat 后 unlink 不具备 Blob ETag 条件删除的原子性。

- [ ] **Step 7: 运行 Task 2 定向测试与本地删除演练**

```powershell
$env:TEMP='D:\tmp\markdownviewer-issue8-task2'; $env:TMP=$env:TEMP; .\node_modules\.bin\vitest.cmd run tests/share/share-store-credentials.test.ts tests/share/share-admin.test.ts tests/share/share-route.test.ts tests/share/share-page.test.tsx
```

在隔离临时目录创建测试 share，用 CLI `delete <id> --reason test --storage local` 删除，再通过 `getSharedDocument` 确认不可读；另以子进程真实运行一次 `npm run share:admin -- stats --storage local` 和一个可控 warning case，验证 Windows 下 `import.meta.url` 入口判断和 exit code。命令缺少 `--storage` 必须失败，不得 silent fallback；演练不得连接或删除生产 Blob。

- [ ] **Step 8: 提交 Task 2**

```powershell
git add lib/share/share-store.ts lib/share/share-id-patterns.json lib/share/share-id.ts scripts/share-admin.mjs package.json tests/share/share-store-credentials.test.ts tests/share/share-admin.test.ts tests/share/share-route.test.ts
git commit -m "feat: govern shared document storage"
```

---

### Task 3: noindex 纵深、运维 runbook 与完整验证

**Files:**
- Modify: `next.config.ts`
- Modify: `tests/share/share-page.test.tsx`
- Create: `tests/share/share-headers.test.ts`
- Create: `docs/share-safety-runbook.md`
- Modify: `README.md`
- Modify: `CHANGELOG.md`

- [ ] **Step 1: 写 `X-Robots-Tag` RED 测试**

断言 `/share/:id` 与 `/zh-CN/share/:id` 获得 `noindex, nofollow, noarchive, noimageindex, nosnippet`，而 `/`、workspace 与 API 不获得该 header。保留现有 metadata robots 测试。

- [ ] **Step 2: 运行 header RED 测试**

```powershell
$env:TEMP='D:\tmp\markdownviewer-issue8-task3'; $env:TMP=$env:TEMP; .\node_modules\.bin\vitest.cmd run tests/share/share-headers.test.ts tests/share/share-page.test.tsx
```

Expected: 因专属 header 尚未配置而 FAIL。

- [ ] **Step 3: 增加 share-only header 并转 GREEN**

在 `next.config.ts` 的全站安全 headers 前增加两条精确 share pattern；不要把 `X-Robots-Tag` 放进全局 `securityHeaders`。

- [ ] **Step 4: 编写中文 runbook 与文档同步**

runbook 包含：生产必需 env 名称但不含值、配额/错误码、stats 频率和阈值、举报最小字段、固定删除原因、物理删除演练、并发 ETag 冲突、限流/Blob 故障排查、回滚与证据留存。README 仅增加运维文档入口；CHANGELOG 说明已实现但不得声称已部署。

- [ ] **Step 5: 文档自检**

确认没有生产 Token、数据库 URL、用户内容、真实 share ID 或“已经上线/已配置告警”的错误陈述；命令与 `package.json` 一致。

- [ ] **Step 6: 完整验证**

```powershell
$env:TEMP='D:\tmp\markdownviewer-issue8-full'; $env:TMP=$env:TEMP; .\node_modules\.bin\vitest.cmd run
$env:TEMP='D:\tmp\markdownviewer-issue8-build'; $env:TMP=$env:TEMP; .\node_modules\.bin\next.cmd build --webpack
git diff --check
```

Expected: 全部测试 PASS；Next build 完成 TypeScript 和所有静态页面；diff check 无输出。

- [ ] **Step 7: 独立审查与修复**

为 Task 1、Task 2、Task 3 分别提供 base/head、scope、测试证据与 diff 给新的 reviewer；修复 Critical/Important findings，重新运行受影响测试。最后进行 whole-branch review。

- [ ] **Step 8: 提交 Task 3**

```powershell
git add next.config.ts tests/share/share-page.test.tsx tests/share/share-headers.test.ts docs/share-safety-runbook.md README.md CHANGELOG.md
git commit -m "docs: add share safety operations runbook"
```

## 计划自检

- Spec coverage：bounded body、稳定错误、持久双窗口限流、store 完整性、Blob/local stats、ETag 删除、noindex 纵深和 runbook 均有任务及测试。
- Placeholder scan：没有占位实现、空泛“补测试”或未定义接口。
- Compatibility：import 默认 limiter namespace、旧 stored ID、seeded/legacy share、现有 500,000 字符行为与 en/zh 页面均显式覆盖。
- Scope：不新增公网 Admin API、账号、自助删除、硬预算、自动保留期或生产数据操作。
- Gate：只创建 stacked Draft PR；合并与生产部署仍需用户明确授权。
