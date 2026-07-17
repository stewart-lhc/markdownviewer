# Issue #10 SEO 决策门与测量修复设计

## 背景

七个 SEO 落地页已经存在，但当前证据不能支持一次性重写或合并：README 页在 2026-07-14 刚改版，GSC 最新完整日期为 2026-07-15；GA4 属性同时包含多个域名，Issue #4 的 `activation_completed` 也尚未上线。

因此 Issue #10 分两阶段执行。本分支完成“可安全立即实施”的第一阶段，并把第二阶段的破坏性动作变成有日期和证据门槛的决策，而不是提前执行。

## 目标

1. 七个页面均有逐页 GSC 基线和 Keep / Improve / Consolidate 候选结论。
2. 七页使用同一口径、每次页面挂载恰好一次的 `landing_view`。
3. CTA 继续携带页面 `entry_point`，为 Issue #4 上线后的激活归因保留链路。
4. sitemap 不再把所有 SEO 页伪装成最近一次产品更新日期，而使用真实页面修改日期。
5. 在 2026-07-30 前冻结 SEO title、description、H1、正文、canonical 和路由。

## 非目标

- 本分支不执行 GFM 或 Markdown File Viewer 的重定向、canonical 迁移或 sitemap 删除。
- 本分支不再改写 README，也不根据低样本查询改写 Mermaid、Math 或 AI 文案。
- 本分支不新增任何关键词变体页。
- 本分支不把混合域名 GA4 首页总数当成 Markdownviewer 激活证据。

## 设计

### 1. 页面级测量组件

新增一个客户端组件，由共享 SEO 页面模板统一渲染，并在首次有效 effect 时调用：

```text
landing_view {
  entry_point: page.slug,
  locale: "en",
  page: page.slug,
  surface: "seo-landing"
}
```

README 页当前通过 `HeroImportActions` 发送同一事件。为避免双计，给该组件增加默认开启的 `trackLandingView` 属性；SEO 模板传 `false`，其他首页调用保持原行为。两个发送点都使用 `useRef` 幂等门，确保 React StrictMode 的开发期 effect 重放不会产生第二个事件；真实卸载后重新访问页面仍会形成新的 page view。

### 2. 真实 sitemap 新鲜度

在 `SeoLandingPage` 数据模型加入 ISO 日期字符串 `lastModified`。2026-07-16 的 `aa6f0c9` 把所有 SEO 页 metadata 标题改为绝对标题，改变了七页实际输出，因此本轮七页均使用固定日期 `2026-07-16`。后续只在对应页面主体或 metadata 发生实际变化时更新该页日期。

`app/sitemap.ts` 只对 SEO 页读取该字段。产品、changelog 和其他站点页继续使用各自现有策略，避免把本任务扩大为全站 freshness 重构。

### 3. 契约测试

- 参数化渲染七个 route，并在 `<StrictMode>` 中断言每页发送一次且仅一次 `landing_view`。
- 保留 README CTA 的 `source_selected` 测试，确保关闭子组件 view 事件不影响交互事件。
- 单独覆盖首页默认 `HeroImportActions` 路径，在 `<StrictMode>` 中仍只发送一次 view。
- sitemap 测试逐页断言 `lastModified` 与页面定义一致，并反向防止所有页面继承最新产品日期。
- 页面数据测试要求 `lastModified` 为合法日期。

### 4. 决策记录

`docs/growth/gsc-landing-page-baseline-2026-07-17.md` 是本轮证据源。GFM 与 Markdown File Viewer 只能记录为 Consolidate 候选，直到 2026-07-30 复查和单域 activation 可用；其余页面按记录保持或改善。

## 风险控制

- React StrictMode 可能重放 effect：两个 landing view 发送点都使用同一组件实例内的 `useRef` 幂等门，并用 `<StrictMode>` 精确计数回归。
- README 双计：SEO 模板显式关闭 `HeroImportActions` 自带 view 事件。
- sitemap 日期失真：日期存在页面数据旁，内容变更时由测试和 review 同步更新。
- 观察窗口污染：本阶段不改用户可见 SEO 主体和 metadata。

## 后续门槛

- 2026-07-30：重拉逐页 GSC，首次评价 README 改版；再决定是否进入内容增强和首个 consolidation。
- Issue #4 上线后第 7 天：使用 hostname 过滤后的 `activation_completed` 补齐页面 activation 基线。
- 2026-08-14：最早读取包含 2026-07-16 metadata 调整的完整 28 天窗口。
- 2026-08-16：完成 README 评价和 Issue #10 最终实施定案。
