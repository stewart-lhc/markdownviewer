# Markdown Compatibility Lab 实施计划

## Task 1：锁定数据契约

- 为三个环境和 12 个 fixture case 建立逐项结果数据。
- 记录 fixture hash、version、license、测试环境、日期、命令和证据 URL。
- 先写 parity、顺序、状态和禁止 claim 的失败测试，再实现 TypeScript 数据与公开 JSON。

## Task 2：实现静态页面

- 新建 `/compatibility/markdown-rendering` Server Component 页面。
- 输出方法、环境、结果矩阵、已知差异、披露和 evidence links。
- 添加唯一 H1、表格可访问性、文本状态和 responsive layout。
- 先写页面与 metadata 测试，再实现组件和样式。

## Task 3：事件归因

- 扩展 `compatibility-lab` entry point 和低基数 `asset_kind`。
- 用小型 Client Component 发送 view/action，正文保持静态。
- 测试 StrictMode view 去重、点击事件、workspace entry 及隐私过滤。

## Task 4：发现与截图

- 把唯一 canonical 加入 sitemap，使用 fixture `updatedAt`。
- 首页添加一个 research asset 内链，不触碰七个 SEO 页面。
- 从本地构建生成页面截图，保存到独立 evidence 目录并验证 alt/尺寸。

## Task 5：验证与交付

- 运行 Compatibility/Analytics/SEO 专项测试。
- 运行全量 Vitest、TypeScript/production build 和 `git diff --check`。
- 子 agent 做代码复核，另一子 agent 独立复验。
- 推送 Draft PR，明确依赖 #11，保留合并/部署人工门。

