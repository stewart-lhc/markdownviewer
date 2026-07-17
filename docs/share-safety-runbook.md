# 分享安全与存储治理 Runbook

## 状态与适用范围

本文档用于匿名 Markdown 分享的生产配置检查、容量观察、滥用举报处理和物理删除演练。相关防护已经在代码中实现，但本文档不代表它们已经部署到生产，也不代表外部调度、告警或值班流程已经配置完成。每次上线都必须保留独立的部署和验收证据。

本期不提供公网 Admin API、用户账号或 `My Shares`。管理操作只能在可信运维环境通过仓库内 CLI 执行。

## 已实现的安全边界

- `/api/share` 的原始 JSON 请求体按 UTF-8 字节计数，上限为 `4 MiB`；声明超限时在读取正文前拒绝，无长度或 chunked 请求在流式读取越界时取消读取。
- Markdown 内容上限保持为 `500,000` 个字符。原始请求还包含 JSON 语法、标题、来源上下文和未知字段，因此 `4 MiB` 请求预算与 `500,000` 字符内容预算是两条独立边界。
- 同一可信客户端身份同时受 `5 次 / 10 分钟` 和 `20 次 / 24 小时` 的跨实例持久配额约束。任一窗口拒绝都返回 `429`。
- 限流配置或可信客户端地址不可用时，创建请求 fail closed；不得绕过限流继续写入 Blob。
- 英文和中文 share reader 同时使用 metadata robots 与 `X-Robots-Tag` 禁止索引。首页、workspace 和 API 不继承该响应头。
- 新 Blob 写入不做模糊错误重试；管理删除通过精确 pathname、读取 ETag 和条件删除完成。

## 生产环境变量清单

这里只记录变量名与用途，不记录任何值。凭据应通过既有秘密管理和平台配置注入，不得写入仓库、issue、日志或本文档。

### 分享创建与读取

| 变量名 | 要求 |
| --- | --- |
| `DATABASE_URL` 或 `POSTGRES_URL` | 至少配置一个，用于 Neon/Postgres 持久限流。 |
| `IMPORT_RATE_LIMIT_SECRET` | 必需；生产环境必须是至少 32 字符的强随机 secret。导入与分享复用同一 secret，但使用不同 namespace。 |
| `BLOB_READ_WRITE_TOKEN` | Blob 凭据方式之一。 |
| `BLOB_STORE_ID` | 平台 OIDC Blob 凭据方式的一部分；与平台提供的 OIDC 身份一起使用。 |
| `VERCEL_OIDC_TOKEN` | 可信 CLI 使用 OIDC 管理 Blob 时与 `BLOB_STORE_ID` 同时需要。 |
| `VERCEL` | 由 Vercel 运行环境提供，用于启用生产 fail-closed 和可信转发地址处理；不要在非 Vercel 环境伪造。 |

Blob 凭据应选择平台支持的一种完整方式。生产分享存储不得切换到 local，也不得在 Blob 凭据缺失或操作失败时静默回退。

### 管理 CLI 与容量阈值

| 变量名 | 要求 |
| --- | --- |
| `MARKDOWNVIEWER_SHARE_LOCAL_DIRECTORY` | 仅 `--storage local` 演练使用；必须是隔离的绝对目录。生产管理不得使用。 |
| `MARKDOWNVIEWER_SHARE_STORAGE_BUDGET_BYTES` | 可选的总存储软预算覆盖。 |
| `MARKDOWNVIEWER_SHARE_STORAGE_WARNING_PERCENT` | 可选的 warning 百分比覆盖。 |
| `MARKDOWNVIEWER_SHARE_STORAGE_CRITICAL_PERCENT` | 可选的 critical 百分比覆盖。 |
| `MARKDOWNVIEWER_SHARE_DAILY_GROWTH_WARNING_BYTES` | 可选的 24 小时新增字节 warning 覆盖。 |
| `MARKDOWNVIEWER_SHARE_DAILY_GROWTH_WARNING_OBJECTS` | 可选的 24 小时新增对象数 warning 覆盖。 |

## 稳定的公开 API 错误码

API 错误响应固定为 `{code,error}`，不透传数据库、Blob SDK 或文件系统异常；所有响应使用 `Cache-Control: no-store`。

| HTTP | code | 含义 |
| --- | --- | --- |
| 400 | `SHARE_INVALID_JSON` | 请求不是有效的 JSON 对象。 |
| 400 | `SHARE_CONTENT_REQUIRED` | Markdown 缺失或为空。 |
| 400 | `SHARE_SOURCE_CONTEXT_INVALID` | 远程来源上下文不合法。 |
| 413 | `SHARE_REQUEST_TOO_LARGE` | 原始请求体超过 `4 MiB`。 |
| 413 | `SHARE_CONTENT_TOO_LARGE` | Markdown 超过 `500,000` 字符。 |
| 415 | `SHARE_UNSUPPORTED_REQUEST_MEDIA_TYPE` | Content-Type 不是 `application/json` 或 `application/*+json`。 |
| 429 | `SHARE_RATE_LIMITED` | 短窗口或日窗口配额用尽；响应包含 `Retry-After`。 |
| 503 | `SHARE_RATE_LIMIT_UNAVAILABLE` | 持久限流、强 secret 或可信客户端地址不可用。 |
| 503 | `SHARE_STORAGE_UNAVAILABLE` | 分享存储写入不可用。 |

`RateLimit-Policy` 会同时描述 `5;w=600` 和 `20;w=86400`。不得把 `429` 当成系统故障，也不得通过清空数据库或关闭限流处理正常配额拒绝。

## CLI 存储目标与命令

每条命令都必须显式选择 `--storage local|blob`。脚本不会根据凭据、环境或目录猜测目标，也没有 silent fallback。

生产 Blob 容量检查：

```powershell
npm run share:admin -- stats --storage blob
```

生产 Blob 物理删除：

```powershell
npm run share:admin -- delete <stored-id> --reason <reason> --storage blob
```

隔离 local 演练：

```powershell
npm run share:admin -- stats --storage local
npm run share:admin -- delete <stored-id> --reason test --storage local
```

允许的删除原因只有：`abuse`、`copyright`、`malware`、`privacy`、`owner-request`、`test`。生产事件不得使用 `test`。

local adapter 只用于开发和隔离删除演练。它会在 stat 后再次核对文件 fingerprint 再 unlink，但 Node 文件系统无法提供“按 ETag 条件 unlink”的原子操作；生产管理因此只能显式使用 `--storage blob`。

## 容量检查、阈值与 exit code

`stats` 只分页读取 `shares/` 对象元数据，不读取 Markdown 正文。默认软预算和阈值为：

- 总量预算 `1 GiB`。
- 总量达到 `70%` 为 warning，达到 `90%` 为 critical。
- 最近 24 小时新增达到 `100 MiB` 或 `250` 个对象为 warning。
- 这些是观察阈值，不是 POST 热路径硬配额；`stats` 失败不会让既有分享变得不可读。

CLI exit code：

| exit code | 结果 | 操作 |
| --- | --- | --- |
| 0 | `ok`，或删除成功/not-found | 保存输出；无需升级。 |
| 1 | `warning` | 当班检查增长来源、近期发布与 Blob 用量；提高检查频率。 |
| 2 | `critical` | 立即升级事件，暂停非必要增长发布，评估预算和滥用对象。 |
| 3 | 配置、凭据、参数、网络、并发或存储操作错误 | 不得视为容量正常；排查后重跑。 |

尚未配置任何自动任务或告警。建议生产稳定期至少每日执行一次；上线后 24 小时、流量活动和 warning 期间提高到每小时一次。调度器必须根据 exit code 告警，并把结构化 stdout/stderr 作为受限证据保存，不能只判断“命令有输出”。

## 滥用举报最小字段

受理举报时只收集完成判断所必需的信息：

- 举报接收时间、时区和内部事件编号。
- 分享 URL 或 stored ID；通过受限渠道传递，不粘贴到公开 issue。
- 举报类型和建议的固定删除原因。
- 具体违规位置与最小必要证据；除非审查必需，不复制完整 Markdown。
- 举报人联系方式和可回复状态。
- 对版权请求记录权利人/代理声明、被投诉作品定位和诚信声明。
- 紧急程度、影响范围、复核人和最终决定。

不得把正文、标题、原始 IP、Blob Token、数据库 URL 或完整 CLI 凭据写入公开日志。

## 物理删除流程

1. 由第二位复核人确认对象、原因和授权范围，选择固定 reason。
2. 在可信运维环境确认目标是生产 Blob，并显式使用 `--storage blob`；不要先运行 local 命令“试探”。
3. 运行删除命令。CLI 只接受合法 stored ID，自行构造 `shares/{id}.json`，先读取对象元数据与 ETag，再以 `ifMatch` 条件物理删除。
4. 保存脱敏 JSON 结果：`action`、`result`、`storage`、`reason`、`idHash`、`bytes`、`timestamp` 和 exit code。输出不会包含原始 ID 或正文。
5. 再次检查精确 Blob 对象不存在，并从 reader 验证被投诉内容不可读。记录 HTTP/读取结果和时间，不保存响应正文。
6. `not-found` 是幂等结果，但仍需确认没有目标环境、stored ID 或凭据选错；不能自动推断为“已经处理过”。

删除是物理删除，不创建 tombstone，也不能自动撤销。需要保留的法律或安全证据应在删除前依照既有合规流程保存到受控系统，不能留在应用日志。

## Blob ETag 并发冲突

若 `head` 后对象发生变化，Blob 条件删除会失败，CLI 以 `result:error` 和 exit code `3` 退出。此时：

1. 立即停止，不得去掉 `ifMatch`，也不得盲目重复删除。
2. 重新核对事件编号、stored ID、Blob 环境和对象更新时间。
3. 判断变化是否来自新部署、人工操作或对象异常覆盖。
4. 由复核人重新授权后再运行同一显式 Blob 命令。
5. 保存第一次冲突和后续决定的脱敏证据。

## 故障排查

### 大量 `429 SHARE_RATE_LIMITED`

- 检查是否为真实活动、同一出口 NAT 或自动化滥用。
- 核对 `RateLimit-*` 与 `Retry-After`，不要记录客户端原始 IP。
- 不要临时关闭日窗口。若确需调整默认值，应走代码、测试和发布流程。

### `503 SHARE_RATE_LIMIT_UNAVAILABLE`

- 检查 `DATABASE_URL`/`POSTGRES_URL` 可用性、`IMPORT_RATE_LIMIT_SECRET` 配置与长度、Neon 连接状态和 Vercel 可信转发地址。
- 确认 `import_rate_limits` schema 可以初始化且数据库时钟正常。
- 保持 fail closed；不得改成本地内存限流或直接放行 Blob 写入。

### `503 SHARE_STORAGE_UNAVAILABLE`

- 检查当前部署的 Blob 集成、凭据有效性、服务状态、配额和网络。
- 区分创建失败与既有 share 读取失败，分别保存低基数错误和 HTTP 证据。
- 不要在生产切到 `MARKDOWNVIEWER_SHARE_LOCAL_DIRECTORY`，也不要对不确定结果的写入自动重试。

### CLI exit code `3`

- 先确认命令显式包含正确的 `--storage`。
- Blob 目标检查 `BLOB_READ_WRITE_TOKEN`，或同时检查 `BLOB_STORE_ID` 与 `VERCEL_OIDC_TOKEN`。
- local 演练检查 `MARKDOWNVIEWER_SHARE_LOCAL_DIRECTORY` 是隔离的绝对目录。
- 将认证、网络、ETag precondition 和 not-found 分开处理；只有明确 not-found 才是幂等结果。

## 回滚原则

- 应用回归时回滚完整发布版本，并重新运行 share route、reader/noindex、创建限流和既有 share 读取 smoke；不要只撤掉限流或请求上限。
- 限流依赖故障时保留 fail-closed 创建行为，优先恢复 Neon/secret/可信地址；既有分享读取不依赖创建配额。
- Blob 故障时暂停创建和删除操作，确认写入结果后再恢复；不得切换到 local 生产存储。
- CLI 有疑问时停止管理删除，不增加临时公网 Admin API。修复必须经过定向测试与独立审查。
- 回滚不会恢复已物理删除的对象。若删除需要可恢复性，必须在执行前走现有合规证据流程，本期没有应用级恢复站。

## 隔离删除演练

1. 创建一个新的绝对临时目录，并把 `MARKDOWNVIEWER_SHARE_LOCAL_DIRECTORY` 只在当前演练进程中指向该目录。
2. 在同一隔离环境创建仅含测试文本的 stored share，不使用生产 ID、内容或 Blob 凭据。
3. 显式运行 `stats --storage local`，确认 `storage` 为 `local`。
4. 显式运行 `delete <stored-id> --reason test --storage local`，确认 exit code `0` 且结果为 `deleted`。
5. 再次通过应用读取函数和文件系统确认内容不可读、文件不存在。
6. 重复同一删除，确认得到幂等 `not-found`，并记录 local 非原子的限制。
7. 删除隔离目录。不得把 local 演练结果当作生产 Blob 删除验收。

## 证据留存

每次部署、容量检查、告警和删除至少保留：事件编号、UTC 时间、代码版本/commit、环境名称、命令类别、storage 目标、exit code、脱敏 JSON 输出、复核人、验证结果和后续决定。

证据中只使用 CLI 生成的 `idHash`；不得保存正文、标题、完整 share ID、原始 IP 或凭据。保存位置、访问权限和保留期限遵循既有隐私、法律和安全政策。尚未建立自动调度前，应在发布验收记录中明确写“手工执行”，不能写成“告警已配置”。
