# Issue #11 版本化 Markdown Rendering Fixture 设计

## 目标

交付一个可下载、可复制到其他渲染器、可由本站自动回归的 Markdown fixture v1。它是测试输入和期望结果契约，不是竞品排名，也不宣称通过完整 CommonMark 或 GitHub conformance suite。

## 范围边界

本 Issue 包含：

- portable `.md` fixture、相对资源和说明文件；
- 稳定版本、许可证、机器可读 expected results 与更新策略；
- `/workspace?sample=compatibility-v1` 一键打开；
- 关键本站渲染行为的自动化回归；
- 已知差异和安全边界的如实记录。

本 Issue 不包含：

- 可索引的 Compatibility Lab 页面；
- GitHub、CommonMark 或其他工具的“实际结果”与截图；
- `best`、完全兼容或逐项胜负结论；
- 新的 SEO 关键词页面或首页推广入口。

这些公开展示和经人工复现的比较属于 Issue #12。

## 文件布局

```text
lib/compatibility/markdown-rendering-fixture.ts
.gitattributes
public/fixtures/markdown-rendering/v1/
  fixture.md
  expected-results.json
  README.md
  LICENSE.md
  relative-note.md
  assets/relative-image.svg
tests/compatibility/markdown-rendering-fixture.test.tsx
```

`lib/compatibility/markdown-rendering-fixture.ts` 保存运行时 sample 内容、manifest 和 expected results。`public` 目录保存无需应用私有状态即可下载的 portable bundle。`.gitattributes` 对这两处 fixture 源强制 `text eol=lf`。

自动化测试先断言发布资产为 UTF-8、无 BOM、无 CRLF，再将换行规范为 LF 比较 TypeScript 内容与 raw 文件；manifest 与 JSON 使用深度 parity。这样既避免双份资产漂移，也不会因 Windows 默认 checkout 策略产生假失败。

## Manifest 契约

固定字段：

- `schemaVersion: 1`
- `fixtureVersion: "1.0.0"`
- `license: "MIT"`
- `updatedAt: "2026-07-17"`
- `rawPath`
- `openPath`
- `expectedResultsPath`
- `assetBasePath`
- `cases`

版本遵循 fixture 自身的 SemVer：

- major：删除 case、改变既有输入或期望语义；
- minor：新增 case/资源，不改变旧 case；
- patch：不改变期望语义的文字或元数据修正。

## v1 Case 集

### Supported

1. `commonmark-structure`：ATX headings、段落、强调、引用、分隔线、转义与嵌套列表。
2. `gfm-table-task-strike`：表格、任务列表与删除线。
3. `autolinks-and-references`：显式链接、自动链接、fragment 和 reference-style link。
4. `footnotes`：引用、定义与 back-reference。
5. `syntax-highlight`：带语言的 TypeScript fenced code。
6. `mermaid-flowchart`：合法 Mermaid fenced block 被识别为可渲染图表。
7. `katex-math`：inline 与 display math。
8. `relative-resources`：`./assets/relative-image.svg` 和 `./relative-note.md` 按 canonical fixture URL 解析。
9. `unsafe-url-sanitization`：`javascript:` 不生成可导航 href。
10. `long-document-checkpoints`：至少 12 个稳定 checkpoint，覆盖长文 outline/anchor 与末尾内容。

### Known differences

1. `raw-html-not-interpreted`：fixture 中的 `<details>` probe 不作为活动 HTML 渲染。
2. `soft-breaks-become-br`：本站启用 `remark-breaks`，普通换行会生成 `<br>`，这不是默认 CommonMark paragraph 行为。

这些是当前本站 profile 的公开事实，不写成其他渲染器的失败。

## 一键打开和相对资源

`sample=compatibility-v1` 直接读取内置 fixture 内容，不依赖运行时自抓取生产 URL，因此不消耗 import rate limit，也不会因网络失败破坏测试入口。

同时 sample 附加 remote source context：

```text
https://markdownviewer.run/fixtures/markdown-rendering/v1/fixture.md
```

这样 fixture 的相对图片和文档链接在 workspace 中与 raw bundle 的目录语义一致。公共 `README.md` 提供：

- 一键打开 URL；
- raw `.md` URL；
- expected results、license 和相对资源目录 URL。

## 自动化回归原则

稳定断言：

- 可访问角色、文本和 URL；
- `.katex` 与 syntax-highlight 关键标记；
- Mermaid block 被识别，mock 后可产生 SVG；
- raw HTML probe 不生成 `<details>`；
- 末尾 checkpoint 可见；
- raw/TS/JSON/version/license parity。

避免断言：

- 完整 HTML snapshot；
- KaTeX/Mermaid 生成的完整 SVG/DOM 字符串；
- CSS 像素、浏览器布局或性能毫秒数；
- GitHub 或其他工具尚未人工复现的结果。

## 风险控制

- 双份内容漂移：`.gitattributes` 强制 LF；测试拒绝 BOM/CRLF，并在规范化换行后执行 raw fixture 与 TypeScript sample parity。
- 相对资源只在本站有效：所有资源使用普通相对路径，bundle 中存在同名文件；站点 origin 只用于一键打开的 source context。
- XSS probe 误执行：不引入 `rehype-raw`，并断言没有活动 `<details>`/危险 href。
- Fixture 变成营销页面：不加 sitemap/canonical/SEO metadata；Issue #12 再建立公开 Lab。
- “兼容”过度承诺：README 明确它是有限 case 集，不是完整规范认证。
