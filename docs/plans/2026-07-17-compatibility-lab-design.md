# Markdown Compatibility Lab 设计

## 目标

把 Issue #11 的 `v1.0.0` portable fixture 包装成一个长期可引用、可复现的公开研究页。页面服务开发者核对渲染差异，不承担“最好用 Markdown Viewer”之类比较排名任务。

## 页面边界

- 唯一可索引 canonical：`/compatibility/markdown-rendering`。
- 不按 renderer、case 或 fixture version 派生关键词页面。
- 主体由 Server Component 静态渲染，关闭 JavaScript 后仍能阅读方法、环境、结果和证据。
- 页面明确披露由 Markdownviewer 项目维护，并说明 fixture 不是 CommonMark/GFM conformance suite，也不是 benchmark。

## 比较对象

首版固定三个环境，避免把不同概念混成统一分数：

1. Markdownviewer：以生产 renderer 测试和 app commit 为观察环境。
2. GitHub Web：以 immutable commit URL 中实际渲染的 Markdown 文件为人工快照；GitHub 没有可固定的公开 renderer 版本，因此记录测试日期和 permalink。
3. CommonMark：以 `commonmark.js 0.31.2` reference implementation 为实际输出环境；GFM、footnotes、Mermaid 和数学等扩展缺失不写成规范失败。

不计算兼容率，不使用 `best`、`fully compliant` 或无版本的 “CommonMark renderer” 表述。

## 数据与证据

- `lib/compatibility/markdown-rendering-lab.ts` 是页面数据的唯一 TypeScript 来源。
- case ID 和顺序从 Issue #11 manifest 派生，不复制第三份清单。
- `public/compatibility/markdown-rendering/v1/results.json` 与 TypeScript 数据做深度 parity 测试。
- fixture SHA-256、version、license、app commit、testedAt、命令和 immutable URLs 全部公开。
- 页面展示 raw fixture、expected results、license、results JSON、workspace sample 和截图。
- Lab 截图放在 `public/compatibility/...`，不修改已经发布语义的 fixture bundle。

## 结果语义

每个环境的每个 case 只能使用以下低歧义状态：

- `observed-as-expected`：已观察，符合该环境声明的结果。
- `observed-difference`：已观察，与 Markdownviewer fixture expectation 或其他环境存在明确差异。
- `extension-unavailable`：该能力不属于固定的 CommonMark reference environment。
- `outside-renderer-scope`：例如相对 URL 的最终解析依赖宿主基址。
- `not-tested`：没有足够证据，绝不渲染成通过。

## Analytics 与隐私

- 新 entry point：`compatibility-lab`。
- 页面 view 和资产点击只发送低基数数据：locale、surface、asset_kind、entry_point。
- 不发送 fixture 内容、URL 查询、文件名、commit、用户输入或 share ID。
- Workspace sample 使用 `entry=compatibility-lab` 延续归因。

## SEO 与内部链接

- 独立 title、description、canonical、Open Graph 和 Dataset/Breadcrumb JSON-LD。
- sitemap 使用 fixture 的真实更新时间，而不是全站最新 changelog 日期。
- 首页只增加一个 research asset 入口，不改七个冻结中的 SEO 页标题、正文或 canonical。
- #10 合流时复核 sitemap 冲突及七个页面是否需要进一步内链；本分支不提前改它们。

## 发布门槛

Draft PR 可以包含实现、测试和本地截图，但以下内容必须等待显式授权或前置条件：

- #9 完成前不声称已提供 private vulnerability reporting。
- 未合并部署前不写 production screenshot 或 production event 到达结论。
- 未获得外部发布人工确认前不在 HN、Reddit、Awesome List 等渠道发布。

