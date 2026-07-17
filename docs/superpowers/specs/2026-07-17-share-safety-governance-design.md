# 分享安全与存储治理设计

## 背景与目标

当前 `/api/share` 会直接解析完整 JSON，请求进入 Vercel Blob 前没有跨实例限流；Blob 写入失败会无差别换 ID 重试，且没有存储预算观察或可信删除路径。匿名分享页已经通过 metadata 设置 `noindex/nofollow`，但仍缺少响应头纵深保护。

本设计对应 GitHub Issue #8。目标是在不引入账号、`My Shares` 或公网 Admin API 的前提下，为匿名分享建立四个最小安全边界：有界请求、跨实例创建配额、低基数错误契约、可审计的可信运维删除与容量检查。

## 决策与可调整默认值

用户已授权按 GitHub Project 排期连续开发，但尚未逐项确认策略数值。为避免阻塞，先采用以下保守、可配置默认；在 Draft PR 合并前可按用户反馈调整：

- 管理删除仅提供可信环境 CLI，执行物理删除，不增加公网 Admin API。
- 保留现有 `500,000` 字符 Markdown 上限；原始 JSON 请求体上限为 `4 MiB`，避免破坏大量非 ASCII 内容和已有行为。
- 同一客户端创建配额为 `5 次 / 10 分钟`，同时受 `20 次 / 24 小时` 限制。
- Blob 总量软预算为 `1 GiB`；`70%` warning、`90%` critical；24 小时增长达到 `100 MiB` 或 `250` 个对象时 warning。
- 本期不做热路径硬预算、自动过期或 tombstone。CLI 阈值用于外部监控，不因统计失败阻断正常读取。

这些默认值必须集中为常量或环境变量，不散落在路由和脚本中。

## 方案比较

### 方案 A：公网 Admin API

远程操作方便，但需要新增高价值 Bearer secret、认证失败面、审计和密钥轮换。Issue #8 没有远程控制面的必要性，拒绝采用。

### 方案 B：可信环境 CLI（采用）

复用 Vercel Blob 凭据，在本地或受控运维环境执行 `stats` 与 `delete`。CLI 只接收安全的 stored ID 候选并要求精确 backing object，删除前读取 ETag，并输出不含正文、标题、IP 或 Token 的结构化记录。攻击面最小，也能完成删除演练。

### 方案 C：只做前端节流

无法覆盖脚本调用、多实例部署或绕过浏览器的请求，不构成安全边界，拒绝采用。

## 请求体边界与 API 契约

`app/api/share/route.ts` 继续只导出 `POST` 与 `runtime`，具体逻辑放入可注入依赖的服务端 handler，便于测试。

处理顺序：

1. 在读取正文前执行双窗口持久限流；失败或配置缺失时不得调用存储。
2. 只接受 `application/json` 与 `application/*+json`。
3. 若 `Content-Length` 大于 `4 MiB`，立即返回 `413`，不读取 stream。
4. 对无长度或 chunked 请求通过 `ReadableStream` 增量读取；累计字节一旦越界立即取消 reader 并返回 `413`。
5. 使用 `TextDecoder` 解码 UTF-8 后解析 JSON；未知字段也计入原始请求预算。
6. 校验 `markdown` 与可选 `sourceContext`；`title` 非字符串时沿用现有兼容行为并忽略，字符串则由 store trim 并截断到 120 字符。Markdown 仍使用 store 的 `500,000` 字符上限。
7. 存储成功返回 `{id,title}`。

所有响应包含 `Cache-Control: no-store`。错误统一为 `{code,error}`，不透传数据库、Blob SDK 或文件系统异常：

- `400 SHARE_INVALID_JSON`
- `400 SHARE_CONTENT_REQUIRED`
- `400 SHARE_SOURCE_CONTEXT_INVALID`
- `413 SHARE_REQUEST_TOO_LARGE`
- `413 SHARE_CONTENT_TOO_LARGE`
- `415 SHARE_UNSUPPORTED_REQUEST_MEDIA_TYPE`
- `429 SHARE_RATE_LIMITED`
- `503 SHARE_RATE_LIMIT_UNAVAILABLE`
- `503 SHARE_STORAGE_UNAVAILABLE`

限流成功后的响应携带 `RateLimit-Policy`、`RateLimit-Limit`、`RateLimit-Remaining`、`RateLimit-Reset`；`429` 额外携带 `Retry-After`。单值 headers 描述 governing window：正常响应选择剩余额度比例最低的窗口；有窗口拒绝时选择被拒窗口中 reset 最晚的一个，因此两个窗口同时拒绝时 `Retry-After` 足以等待两者都恢复。

## 跨实例限流

复用 Issue #5 的 `import_rate_limits`、可信 Vercel IP 解析、IPv6 `/64` 归一化、HMAC 与 Neon 原子窗口。为避免 schema 迁移，给现有 limiter 增加可选 `keyNamespace`，HMAC 输入变为 `namespace + client identity`：

- import 默认 namespace 为空，保持现有计数键兼容。
- share 短窗口使用 `share:create:10m`。
- share 日窗口使用 `share:create:24h`。

两次原子消费共享 `IMPORT_RATE_LIMIT_SECRET` 和数据库配置，但计数互不碰撞。任一窗口拒绝即返回 `429`；可信地址、数据库或强 secret 缺失时生产环境 fail closed，返回稳定的 `503`。

这里的双调用不是全局事务：极端情况下短窗口已计数、日窗口调用失败，结果仍然 fail closed，不写 Blob。它会少量保守消耗额度，但不会让攻击请求穿透存储边界。

## Share store 加固

- 新分享 ID 使用不与旧格式重叠的 `s_<24 lowercase hex>_<slug>`，其中 24 位 hex 直接来自 `randomBytes(12)`，保留完整 96-bit 熵。旧 `<slug>-<8 lower-base64url>` stored ID 继续可读。
- stored ID 只允许新格式或旧格式候选，拒绝斜线、反斜线、点段和 seeded ID。旧 stored ID 与极短 `md-*` legacy payload 在纯语法上可能重叠，因此读取顺序固定为 `seeded -> 精确 stored object -> legacy decode`；管理 CLI 只操作精确存在的 `shares/{id}.json`，从不调用 legacy decoder。不存在 backing object 的 `md-*` 只会被视为 not-stored，不会被删除。
- App 的 TypeScript validator 与 CLI 的 ESM validator 使用同一份版本化 ID pattern 配置，并由契约测试对同一组有效/无效/歧义向量逐项比较，避免两个 runtime 漂移。
- 新写入只尝试一次。`allowOverwrite:false` 与 96-bit ID 已足以处理碰撞；不对“响应模糊但可能已经成功”的 Blob 错误自动重试，避免孤儿对象。
- store 将空内容、内容过大、存储不可用转换为结构化内部错误；路由只映射固定公开错误。
- Blob 读取先检查 `result.blob.size` 是否超过 `4 MiB`，再通过累计字节有同一硬上限的 reader 读取 stream，防止元数据不一致时无界缓冲。local 文件先检查 stat，并使用有界 stream 读取，不能直接对不可信大文件 `readFile`。读取完成后再验证 stored schema、pathname/ID 一致性、内容字符上限和 `contentHash`。无效或超限记录按不存在处理。

## 运维 CLI

新增一个可直接由 Node.js 执行、同时导出可测试纯函数的 ESM 脚本；不依赖额外的 TypeScript runtime：

```text
npm run share:admin -- stats --storage blob
npm run share:admin -- delete <id> --reason <fixed-enum> --storage blob
```

`--storage local|blob` 是强制参数。CLI 不根据当前目录、凭据或运行环境猜测存储目标，也不会在 Blob 凭据缺失或 Blob 操作失败时静默回退到 local；生产管理只能显式使用 `--storage blob`。

允许的删除原因：`abuse`、`copyright`、`malware`、`privacy`、`owner-request`、`test`。

`delete` 流程：

1. 校验新格式或旧 stored 候选格式；拒绝 seeded ID 和路径字符。语法歧义的 `md-*` 只有在精确 backing object 存在时才能继续。
2. 计算 `shares/{id}.json`，不接受调用方提供 pathname。
3. `head` 获取对象与 ETag；只有 `BlobNotFoundError` 或 local `ENOENT` 视为幂等 not-found。认证、网络和其他 Blob 错误必须失败退出。
4. 使用 `del(pathname, {ifMatch: etag})` 物理删除；`BlobPreconditionFailedError` 表示并发变化，必须失败并要求操作员重新检查，不能伪装为成功。
5. 输出 `{action,result,reason,idHash,bytes,timestamp}`；不输出原始 ID、正文、标题、URL、IP 或凭据。
6. 测试演练需再次读取并确认内容不可读。

`stats` 使用 `list({prefix:"shares/",cursor,limit})` 分页汇总对象数、总字节与 24 小时增长，输出预算比例和 `ok|warning|critical`。阈值可由环境变量覆盖；warning/critical 使用非零 exit code，便于 Task Scheduler 或其他外部监控接管。POST 热路径绝不调用 `list`。脚本的 CLI 入口只负责参数解析和 exit code，Blob/local adapter、统计和删除函数从同一 `.mjs` 文件导出给 Vitest，避免复制实现。

本地存储也支持同一 CLI 语义，但必须显式传入 `--storage local` 并通过 `MARKDOWNVIEWER_SHARE_LOCAL_DIRECTORY` 指向绝对的隔离目录。local adapter 只用于开发和删除演练，不是生产管理路径；它的 stat 后 unlink 无法提供 Blob ETag 条件删除的原子性。生产管理只能显式使用 `--storage blob`，且不存在 silent fallback。

## 搜索索引纵深

现有 en/zh share metadata 的 `index:false`、`follow:false`、`noarchive`、`noimageindex` 与 `nosnippet` 保持不变。`next.config.ts` 为 `/share/:path*` 和 `/zh-CN/share/:path*` 增加：

```text
X-Robots-Tag: noindex, nofollow, noarchive, noimageindex, nosnippet
```

这只影响匿名 share reader，不影响 landing page、workspace 或 API。

## 日志、隐私与监控

- 应用错误只使用固定 code；不得记录 Markdown、标题、sourceContext、原始 IP、Blob Token 或数据库 URL。
- 限流数据库只保存 HMAC 后的客户端键。
- CLI 只输出 share ID 的截断 SHA-256 hash。
- runbook 记录预算阈值、stats/delete 命令、举报受理字段、删除演练与故障回滚；不声称已经部署或已配置生产告警。

## 验收与测试

- Content-Length 与 chunked body 在边界前后都被覆盖；按 UTF-8 字节而非 JS 字符计数。
- JSON media type、 malformed JSON、未知巨大字段、空 Markdown、内容字符上限和 sourceContext 均有稳定错误码。
- 429/503 时断言零 Blob 写入；跨 handler 实例共享计数，独立客户端与 IPv6 `/64` 规则正确。
- import 默认 namespace 不改变已有测试，share 两个 namespace 不互相碰撞。
- store 覆盖 96-bit hex ID、单次写入、bounded Blob/local read、stored ID/path traversal、hash/ID/长度验证，以及 stored-first 的旧 share/legacy 歧义兼容。
- CLI 覆盖 validator 契约一致性、ETag 删除、仅明确 not-found 幂等、并发/认证错误失败、local 演练、分页 stats、阈值、空 store 与脱敏输出，并至少真实启动一次 package script 验证 Windows 入口和 exit code。
- en/zh metadata 和 `X-Robots-Tag` 同时有测试。
- 完整 Vitest、`next build --webpack`、`git diff --check` 通过；不合并、不部署生产。

## 自检

- 方案没有公开新的高权限端点，也没有引入账号系统。
- 生产配置缺失时分享创建 fail closed，既有 share 读取保持可用。
- 预算统计与删除不在 POST 热路径，不放大正常创建延迟。
- 所有未确认数值都是集中、可配置默认；在 Draft PR 合并前仍可调整。
