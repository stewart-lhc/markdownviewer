# 远程 Markdown 导入安全与运维手册

本文覆盖 `/api/import`、`/workspace?source=` 和 `/zh-CN/workspace?source=` 共用的服务端远程导入边界。浏览器中的粘贴和本地文件读取不经过该边界，也不消耗远程导入限额。

## 生产必需配置

生产环境必须同时提供：

- `DATABASE_URL` 或 `POSTGRES_URL`：Neon/Postgres 连接串，用于跨实例原子限流。
- `IMPORT_RATE_LIMIT_SECRET`：至少 32 个字符的随机秘密，用于在落库前对客户端网络标识执行 HMAC-SHA256。

不要把这些值写入仓库、README、日志或客户端 bundle。首次请求会以 `CREATE TABLE IF NOT EXISTS` 创建 `import_rate_limits` 表；表中只保留 HMAC 后的键、窗口、计数和过期时间，不保存原始 IP。

在 Vercel 或其他 `NODE_ENV=production` 环境中，缺少数据库、秘密、可信客户端地址或数据库不可用时，远程导入会以 `503 IMPORT_RATE_LIMIT_UNAVAILABLE` 关闭，不会继续发起上游请求。非生产本地开发在未配置数据库时有明确的 dev-only 放行，以免阻断离线开发；要验证完整限流语义，应在本地提供测试数据库和秘密。

## 安全边界

服务端导入执行以下检查：

1. 只接受无凭据的 `http`/`https` URL；API 仅接受 `application/json` 和 URL 类型的 `source`。
2. 每一跳都解析 DNS，并拒绝解析结果中任何 loopback、private、link-local、保留、文档或非全局可达 IPv4/IPv6 地址。
3. 出站请求通过 Node `http`/`https` 的自定义 `lookup` 固定到已验证 IP，同时保留原始 Host 和 TLS SNI；建立连接后再次核对 socket 的实际远端地址，避免 DNS rebinding/TOCTOU。
4. 重定向使用手动模式，最多跟随 5 跳；每一跳重新执行 URL、DNS 和连接目标验证，并拒绝循环。
5. 从 DNS 到响应体读取共用 10 秒 deadline。请求声明 `Accept-Encoding: identity`，非 identity 响应会被拒绝。
6. 响应体按原始 bytes 流式读取，超限立即销毁连接。Markdown 上限仍为 2,000,000 个 JavaScript 字符，同时给 UTF-8 多字节文本保留最多 8,000,000 bytes；Gist JSON 外层响应上限为 8,500,000 bytes。
7. 普通来源仅接受 Markdown/plain 媒体类型；`application/octet-stream` 只为 `raw.githubusercontent.com` 保留兼容。Gist API 必须返回 JSON。即使服务端错误标成 plain text，开头为 HTML document 的内容仍会被拒绝。
8. `/api/import` 请求体最多 16 KiB，`source` 最多 4 KiB。浏览器粘贴 Markdown 继续在本地处理，不需要通过该 API。

## 跨实例限流

默认限额是每个客户端网络标识每 60 秒 20 次远程导入。Vercel 运行时只信任平台覆写的 `x-vercel-forwarded-for`；不会采用客户端可伪造的普通 `x-forwarded-for`。IPv4 使用规范化地址，IPv6 归并到 `/64` 后再用 `IMPORT_RATE_LIMIT_SECRET` 执行 HMAC-SHA256。

计数通过单条 Postgres `INSERT ... ON CONFLICT ... DO UPDATE ... RETURNING` 原子更新，在 Serverless 实例和 cold start 之间共享。计数封顶在 `limit + 1`，避免被拒绝的请求无限增大计数。窗口开始、到期判断和剩余秒数都使用数据库 `NOW()`，不会因不同 Serverless 实例的本地时钟偏差提前重置。

API 响应包含：

- `RateLimit-Limit`
- `RateLimit-Remaining`
- `RateLimit-Reset`（距离窗口重置的秒数）
- 被拒绝时的 `Retry-After`

SSR workspace 入口会在远程抓取前消耗同一持久化限额。超限或限流存储不可用时，workspace 显示安全的低基数错误，不会绕过 API 继续抓取。

## 部署检查清单

1. 在生产 secret manager 中配置数据库连接和至少 32 字符的 `IMPORT_RATE_LIMIT_SECRET`。
2. 部署后分别通过 `/api/import`、`/workspace?source=` 和 `/zh-CN/workspace?source=` 验证一个公开 `text/plain` Markdown URL。
3. 连续调用 API，确认响应存在三个 `RateLimit-*` 头；超过限额后确认 `429` 和 `Retry-After`。
4. 临时使用受控环境验证缺少秘密、数据库断开时返回 `503`，同时确认没有上游请求。
5. 查询 `import_rate_limits`，确认 `client_key_hash` 是 64 位十六进制 HMAC 且没有原始 IP 或 URL。
6. 检查应用日志和监控中的 `429`、`503`、`IMPORT_TIMEOUT`、`IMPORT_DNS_BLOCKED`；不要把用户 URL、响应正文或 IP 写入日志。
7. 可在 Vercel Firewall 再增加粗粒度速率规则作为纵深防御，但不能用它替代应用内的跨实例持久化限流。

## 稳定错误契约

API 只返回 `{ code, error }`，不会透出上游 URL、正文、DNS 结果或底层异常。常见状态如下：

| HTTP | code | 含义 |
|---|---|---|
| 400 | `IMPORT_INVALID_JSON` / `IMPORT_SOURCE_REQUIRED` | 请求格式或 URL 来源无效 |
| 403 | `IMPORT_URL_BLOCKED` / `IMPORT_DNS_BLOCKED` | URL 或解析目标不允许 |
| 413 | `IMPORT_REQUEST_TOO_LARGE` / `IMPORT_TOO_LARGE` | 请求或远程响应超过上限 |
| 415 | `IMPORT_UNSUPPORTED_REQUEST_MEDIA_TYPE` / `IMPORT_UNSUPPORTED_MEDIA_TYPE` / `IMPORT_HTML_REJECTED` | 请求或响应类型不支持 |
| 429 | `IMPORT_RATE_LIMITED` | 当前窗口已超过限额 |
| 502 | `IMPORT_DNS_FAILED` / `IMPORT_FETCH_FAILED` / redirect 或 upstream code | 上游获取失败 |
| 503 | `IMPORT_RATE_LIMIT_UNAVAILABLE` | 持久化限流不可用或生产配置不完整 |
| 504 | `IMPORT_TIMEOUT` | 整体导入 deadline 超时 |

## 本地验证

```powershell
npm test -- --run tests/workspace/source-parser.test.ts tests/workspace/secure-remote-fetch.test.ts tests/workspace/import-rate-limit.test.ts tests/workspace/load-markdown-source.test.ts tests/workspace/import-route.test.ts tests/workspace/resolve-initial-document.test.ts
npm test
npm run build
git diff --check
```

安全回归必须同时包含公开 Markdown/GitHub/Gist 正向用例，以及 DNS 私网、DNS rebinding、重定向私网/循环/超限、deadline、chunked 超限、媒体类型、HTML sniff、请求体上限和跨实例 `429` 语义。
