# GA4 获取、导入与激活事件契约

## 1. 目的与口径切换

本契约用于验证 `acquisition → import → activation → successful_job` 漏斗，并避免默认 Starter、示例文档和恢复的历史标签页虚增真实激活。

- 契约版本：`v2`
- 代码口径切换日：`2026-07-16`（Asia/Shanghai）
- 生产数据边界：以包含本契约的 production deploy 时间为准；部署后须在 Issue #4 记录精确时间和 commit。
- 切换日前的 `first_render` 包含 Starter 等自动渲染，不能视为真实 activation；历史数据与 `activation_completed` 不可直接比较。
- Issue #3 的 post-cutover baseline 只能使用生产切换后的完整自然日。

## 2. 核心事件

| 事件 | 触发时机 | 是否为核心漏斗 | 去重规则 |
| --- | --- | --- | --- |
| `landing_view` | 首页或 SEO 落地页展示 | acquisition | 每次页面展示一次 |
| `source_selected` | 用户选择 File、Paste、Sample 或 URL | import intent | 每次明确选择一次 |
| `import_success` | 内容读取或远程导入成功 | import | Landing File/Paste 在跳转前记录；初始 `?source=` 在 Workspace 记录；两端不得重复 |
| `import_failed` | 初始 `?source=` 导入失败 | import quality | 每次初始请求一次，只记录低基数 `reason` |
| `first_render` | 某文档首次完成渲染 | 历史兼容、技术质量 | 保留旧事件名；不能作为 v2 activation |
| `activation_completed` | 用户明确导入的非空内容首次完成渲染 | 唯一核心 activation | 每个显式导入文档一次；React StrictMode、tab merge 和重渲染不得重复 |
| `successful_job` | convert、export、save 或 share 成功 | downstream value | 每次成功工作一次 |

`first_render` 必须继续发送，以保留历史趋势和渲染质量排查能力；GA4 的新激活报表只使用 `activation_completed`。

## 3. Activation 定义

计入 `activation_completed`：

- Landing File 或 Paste 成功移交到 Workspace 后首次渲染；
- Workspace 内明确导入的 File、Paste、GitHub、Gist 或 remote URL 首次渲染；
- 初始 `?source=` 的 GitHub、Gist 或 remote URL 服务端导入成功并首次渲染；
- 转换文件成功产生 Markdown 并首次渲染。

不计入：

- 默认 Starter；
- `sample=starter|math|mermaid`；
- 空白 intent Workspace；
- public share 的打开、copy 或 template；
- localStorage 恢复的历史标签页；
- 只有 source selection、失败导入或空内容而没有成功渲染的会话。

## 4. 允许值

### `entry_point`

页面入口：`home`、`compatibility-lab`、`readme-viewer`、`ai-markdown-viewer`、`document-to-markdown-converter`、`github-flavored-markdown-viewer`、`markdown-file-viewer-online`、`markdown-math-preview`、`mermaid-markdown-viewer`。

固定发布来源：`awesome-list`、`show-hn`、`reddit`、`uneed`、`product-hunt`。不得把 subreddit、帖子 ID、用户名、referrer 或完整 URL 编进该字段。

合法 query `entry` 优先于页面 fallback；自然访问回退到当前页面入口。Landing/Lab 的 File、Paste、Sample、URL 和 Workspace 链接必须继续携带该值。未知值丢弃，不回退成任意字符串。

`page` 独立记录实际页面，例如 `home` 或 `compatibility-lab`，不得写发布渠道。标准 `utm_source`、`utm_medium` 和 `utm_campaign` 由 GA4 acquisition 读取，不进入产品事件的自由文本属性。

### `source_kind`

`starter`、`sample`、`intent`、`draft`、`file-import`、`paste`、`github`、`gist`、`remote-url`、`converted-file`、`folder-file`、`share`。

### `surface`

本漏斗使用 `home`、`seo-landing`、`compatibility-lab`、`workspace`。其他产品事件可以不带 `surface`，不得把 URL 或自由文本写入该字段。

### `job`

`convert`、`export_html`、`export_pdf`、`save`、`share`。

### `import_failed.reason`

`blocked_source`、`fetch_failed`、`invalid_source`、`too_large`、`unreadable`、`unknown`。

## 5. 隐私和基数边界

事件只允许上传低基数元数据，例如 `content_size_bucket`、`file_size_bucket`、`file_type`、`entry_point`、`source_kind`、`surface`、`reason` 和 `job`。

禁止上传：

- Markdown 正文、粘贴内容或错误消息；
- 完整 URL、query、GitHub 路径或 Gist URL；
- 文件名、文档标题或本地文件路径；
- share id、tab id 或其他文档标识符；
- 任意用户输入的自由文本。

`trackProductEvent` 使用字段白名单。兼容字段 `source` 只允许 `pricing`、`share_reader`、`share_success` 三个固定值；任何其他值（包括完整 URL）必须在 analytics 边界丢弃。

## 6. GA4 切换 Runbook

### 部署前

1. 运行定向 analytics、landing、workspace component/integration 测试。
2. 运行全量 `npm test` 和 `npm run build`。
3. 确认 Starter/Sample 的 `activation_completed` 为 0。
4. 确认 GitHub、Gist、remote URL 成功各产生 1 次 `import_success` 和 1 次 `activation_completed`。
5. 确认失败事件只含允许的 `reason`，没有正文、完整 URL、文件名或 share id。

### 部署后

1. 在 Issue #4 记录 production deploy 时间、commit 和环境。
2. 使用 GA4 DebugView 分别验证 Starter、Sample、File、Paste、GitHub、Gist、remote URL 和失败 URL。
3. 将 `entry_point`、`source_kind`、`surface`、`reason` 注册为 event-scoped custom dimensions（若尚未注册）。
4. 新建 v2 funnel：`landing_view → source_selected → import_success → activation_completed → successful_job`。
5. 保留旧 `first_render` 报表但标注“技术渲染事件，不是 activation”。
6. 从下一个完整自然日开始收集 7 天 post-cutover baseline，并回填 Issue #3。

### 数据质量检查

- Starter、Sample、share 和恢复标签页的 `activation_completed` 必须为 0；
- 同一初始 URL 会话的 `import_success` 与 `activation_completed` 均不得超过 1；
- Landing File/Paste 只能在 Landing 记录一次 `import_success`，Workspace 只补 `activation_completed`；
- `import_failed.reason` 不得出现本契约外的新值；
- `entry_point` 缺失率按 surface 监控，Landing 发起的 Workspace 会话应接近 0；
- 若 `activation_completed > import_success`，先按 entry/source 检查跨页面 session、重复事件和恢复标签页。

### 回滚

发现重复计数、隐私字段或分类错误时：

1. 立即停止把 `activation_completed` 用作对外报告或实验决策，不删除原始事件；
2. 回滚产生问题的 production deploy，保留 `first_render` 和其他历史事件；
3. 在 Issue #4 记录异常时间窗、受影响事件和修复 commit；
4. 修复后重新执行 DebugView 矩阵，并建立新的 production cutover 时间；
5. 报表排除异常时间窗，前后口径继续标记为不可直接比较。
