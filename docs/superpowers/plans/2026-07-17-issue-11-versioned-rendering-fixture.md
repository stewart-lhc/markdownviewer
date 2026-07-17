# Issue #11 版本化 Markdown Rendering Fixture 实施计划

## Task 1：Fixture 契约 RED

文件：

- 新增 `tests/compatibility/markdown-rendering-fixture.test.tsx`

步骤：

1. 写 manifest/version/license/路径契约。
2. 要求 public fixture 资产为 UTF-8、无 BOM、LF-only，并在换行规范后与运行时内容 parity。
3. 要求 public expected-results JSON 与 TypeScript manifest parity。
4. 要求 LICENSE、relative note 和 SVG 资源存在。
5. 要求 `.gitattributes` 对 bundle 与 TS fixture 源固定 `eol=lf`。
6. 运行 focused test，确认因模块/资产不存在而 RED。

## Task 2：Portable bundle 与 manifest GREEN

文件：

- 新增 `lib/compatibility/markdown-rendering-fixture.ts`
- 新增/修改 `.gitattributes`
- 新增 `public/fixtures/markdown-rendering/v1/*`

步骤：

1. 实现 v1.0.0 Markdown 输入和 12 个 case 的 expected results。
2. 添加 MIT license、更新策略、relative note 和 SVG。
3. 以 UTF-8/LF 写入 bundle，保持 raw/TypeScript 与 JSON/manifest parity。
4. 运行 fixture contract tests。

## Task 3：Workspace 一键打开 RED → GREEN

文件：

- 修改 `lib/workspace/resolve-initial-document.ts`
- 修改 `components/workspace/workspace-page-content.tsx`
- 修改 `tests/workspace/resolve-initial-document.test.ts`
- 修改 `tests/workspace/workspace-page.test.tsx`

步骤：

1. 先断言 `sample=compatibility-v1` 返回 fixture、`sourceKind=sample` 和 canonical remote context。
2. 先断言 workspace metadata 使用 fixture-specific title/description。
3. 实现 sample 与 metadata 分支，不影响 starter/math/mermaid/unknown sample。
4. 运行 workspace focused tests。

## Task 4：关键渲染回归 RED → GREEN

文件：

- 扩展 `tests/compatibility/markdown-rendering-fixture.test.tsx`

步骤：

1. 渲染完整 fixture，断言结构、GFM、footnote、highlight、math、relative URLs、unsafe URL、HTML boundary、soft break 和最后 checkpoint。
2. mock Mermaid，只断言合法 block 可渲染，不锁定 Mermaid 内部 SVG 结构。
3. 若测试暴露真实 renderer 缺陷，只修满足既有公开能力的最小实现；若是预期差异，写入 expected results，不伪装成 supported。
4. 运行 fixture + renderer focused tests。

## Task 5：文档、review 与交付

1. 更新 CHANGELOG，说明 fixture 是测试标准而非完整 conformance/benchmark。
2. 运行 focused tests、全量 Vitest、`next build --webpack`、diff/status。
3. 进行规格审查与代码审查。
4. 推送 `codex/issue-11-rendering-fixture`，以 `codex/issue-7-readme-relative-fidelity` 为 base 创建 Draft PR。
5. 更新 Issue #11；不合并、不部署、不提前创建 Issue #12 Lab。
