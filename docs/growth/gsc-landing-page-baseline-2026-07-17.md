# SEO 落地页 GSC 基线（2026-07-17）

## 目的

本基线用于 Issue #10 的七个 SEO 落地页决策。它记录当前可验证的 Google Search Console 数据、数据限制和后续复查门槛，避免用站点总流量或过短观察期替代逐页判断。

## 数据口径

- 属性：`sc-domain:markdownviewer.run`
- 搜索类型：Web
- GSC 最新完整日期：2026-07-15
- 28 天窗口：2026-06-18 至 2026-07-15
- 90 天请求窗口：2026-04-17 至 2026-07-15；属性实际可见数据从 2026-05-23 开始
- 页面口径：使用精确 canonical URL 过滤，逐页读取点击、展示、CTR、平均排名和查询行
- 隐私限制：低流量页面可能有页面级展示，但查询行会因 GSC 隐私阈值隐藏；本文将其标记为“隐藏”，不把它误写成“没有查询”

## 站点总览

| 窗口 | 点击 | 展示 | CTR | 平均排名 | 可见查询数 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 28 天 | 21 | 2,350 | 0.9% | 21.9 | 156 |
| 可用历史期 | 21 | 2,522 | 0.8% | 24.5 | 161 |

站点总览只用于理解体量，不用于替代逐页决策。

## 七个页面的逐页基线

| 页面 | 28 天：点击 / 展示 / CTR / 排名 | 可用历史期：点击 / 展示 / CTR / 排名 | 当前证据状态 |
| --- | --- | --- | --- |
| `/use-cases/readme-viewer` | 7 / 926 / 0.8% / 12.9 | 7 / 962 / 0.7% / 13.7 | 有明确需求，但 2026-07-14 正文重写和 2026-07-16 metadata 输出调整都尚未形成观察窗口 |
| `/features/github-flavored-markdown-viewer` | 0 / 0 / 0% / 0 | 0 / 0 / 0% / 0 | 无展示；需要把索引状态与需求不足分开核查 |
| `/features/mermaid-markdown-viewer` | 3 / 111 / 2.7% / 26.3 | 3 / 135 / 2.2% / 30.0 | 已验证长尾需求，排名仍有明显提升空间 |
| `/features/markdown-math-preview` | 0 / 31 / 0% / 8.4 | 0 / 42 / 0% / 8.1 | 页面接近第一页但没有点击；查询因隐私阈值隐藏 |
| `/use-cases/ai-markdown-viewer` | 0 / 33 / 0% / 5.7 | 0 / 44 / 0% / 5.6 | 页面位于第一页区间但没有点击；查询因隐私阈值隐藏 |
| `/use-cases/markdown-file-viewer-online` | 0 / 0 / 0% / 0 | 0 / 0 / 0% / 0 | 无展示；需要索引与搜索意图核查 |
| `/use-cases/document-to-markdown-converter` | 0 / 0 / 0% / 0 | 0 / 0 / 0% / 0 | 无展示；需要索引与产品能力匹配核查 |

## README 页查询证据

28 天内最重要的查询如下：

| 查询 | 点击 | 展示 | CTR | 平均排名 |
| --- | ---: | ---: | ---: | ---: |
| `readme viewer` | 4 | 343 | 1.2% | 8.9 |
| `view readme` | 1 | 5 | 20.0% | 7.6 |
| `readme preview` | 0 | 42 | 0% | 15.8 |
| `readme online preview` | 0 | 25 | 0% | 6.7 |
| `readme file viewer` | 0 | 25 | 0% | 12.2 |
| `readme reader` | 0 | 23 | 0% | 10.2 |
| `readme viewer online` | 0 | 14 | 0% | 7.8 |
| `readme.md viewer` | 0 | 14 | 0% | 16.4 |
| `preview readme` | 0 | 11 | 0% | 13.7 |
| `readme online viewer` | 0 | 10 | 0% | 6.5 |

这组数据支持保留 README 页，但不支持立即再次改写标题或删除页面。2026-07-14 的正文改版和 2026-07-16 的 metadata 输出调整需要独立观察窗口。

## Mermaid 页查询证据

28 天查询中唯一产生点击的是 `markdown viewer with mermaid support`：1 次点击、3 次展示、33.3% CTR、平均排名 51.7。其余可见查询包括：

- `mermaid viewer`：6 次展示，平均排名 67.7
- `mermaid markdown viewer`：4 次展示，平均排名 43.8
- `mermaid preview`：4 次展示，平均排名 65.0
- `markdown mermaid preview`：2 次展示，平均排名 25.0
- `markdown renderer with mermaid`：2 次展示，平均排名 41.5

数据支持保留 Mermaid 独立页，并增强页面专属的实际示例、兼容性说明和错误排查内容。

## GA4 可用性说明

当前 GA4 首页近 7 天显示 121 名活跃用户、518 个事件、0 个关键事件，但同一属性的热门页面包含多个非 `markdownviewer.run` 站点，因此这些总数不能作为 Markdownviewer 的激活基线。

当前首页可见事件只有 `page_view`、`session_start`、`first_visit`、`user_engagement`、`scroll` 和 `click` 等自动事件；Issue #4 新增的 `activation_completed` 尚未部署。由此得到两个约束：

1. 在完成 hostname 过滤前，不使用属性总数评价七个落地页。
2. 在 Issue #4 部署并积累至少 7 天数据前，不做基于激活率的合并或重定向决策。

## GSC 生成式 AI 报告可用性

截至 2026-07-17，`sc-domain:markdownviewer.run` 的 GSC 导航和 Performance 页面没有显示独立的 Search Generative AI performance report。Performance 页可见的 “Customize your Performance report using AI” 是用于配置现有报表的实验性助手，不是生成式 AI 流量报告。

Google 官方说明该生成式 AI 报告仍在向部分网站逐步开放；报告缺席既可能表示当前属性尚未获得访问权限，也可能表示来自 AI Overviews 或 AI Mode 的展示量不足。因此本轮将状态记录为“报告不可用”，不能据此推断生成式 AI 展示为零。

- [Google Search Console：生成式 AI 效果报告](https://support.google.com/webmasters/answer/16984139?hl=en)
- [Google Search Console：使用 AI 配置 Performance 报告](https://support.google.com/webmasters/answer/17011165?hl=en)
- [Google Search Central：生成式 AI 效果报告发布说明](https://developers.google.com/search/blog/2026/06/gen-ai-performance-reports?hl=en)

## 决策门槛

- README 页：2026-07-30 做首次观察；最早在 2026-08-14 读取完整 28 天窗口，并在 2026-08-16 定案。
- 其余页面：本轮允许补强独有内容、入口和测试资产，不因零展示直接删除或重定向。
- GFM、Markdown File Viewer、Document Converter：先确认索引状态、canonical、内部链接和 sitemap，再决定保留、合并或重定向。
- Math、AI：排名信号良好但样本太小；优先改善搜索摘要与页面专属价值，等待点击和激活数据。
- 任何破坏性合并：必须同时有逐页 GSC 证据、可用的 hostname 过滤 GA4 激活证据，以及明确的目标 canonical 页面。

## 七页暂定决策

这些是截至 2026-07-17 的排期结论，不把候选合并误写成已定案：

| 页面 | 暂定决策 | 本轮动作 | 定案条件 |
| --- | --- | --- | --- |
| README Viewer | Improve | 冻结 title、description、H1 和正文；补齐可靠测量 | 2026-07-30 初看，最早 2026-08-14 读取完整窗口，2026-08-16 定案 |
| GFM Viewer | Consolidate 候选 | 保留现页，不做 redirect/canonical 迁移 | 7/30 重拉 GSC，并确认索引状态与单域 activation 后再决定是否并入 README |
| Mermaid Viewer | Improve | 保留独立 canonical；补齐可靠测量 | 7/30 后根据查询证据增加页面专属示例、兼容性和排错内容 |
| Math Preview | Keep | 保留现页和独立 canonical | 等查询样本越过隐私阈值或获得单域 activation 数据后再改文案 |
| AI Markdown Viewer | Keep | 保留现页和独立 canonical | 等查询样本与单域 activation 数据后再判断 snippet 或任务入口 |
| Markdown File Viewer | Consolidate 候选 | 保留现页，不做 redirect/canonical 迁移 | 7/30 后评估是否迁移到 `/workspace`，并验证内部链接与 activation |
| Document Converter | Keep | 保留独立产品任务；补齐可靠测量 | 2026-07-16 title 变更进入 GSC 后，并取得 convert success/activation cohort 再定案 |

本轮不会新增 AI 品牌页、文件格式页或关键词变体页。

## 可复查记录

- 原始查询通过已登录的 Google Search Console 页面读取。
- 本文不保存个人 Google 账户信息、凭据或截图。
- 若 GSC 后续回填数据，以复查日期创建新的基线文档，不覆盖本记录。
