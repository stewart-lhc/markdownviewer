# 远程 README 相对资源保真实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让经过验证的远程 Markdown 在 workspace、share、沉浸阅读和导出中按源仓库/源文档语义解析相对图片与链接。

**Architecture:** 服务端导入器生成严格、可序列化的 `RemoteDocumentContext`；workspace 标签页和 share 存储只保存规范化后的上下文；`MarkdownRenderer` 通过一个复用 `defaultUrlTransform` 的纯函数统一转换 URL。原始 Markdown、现有本地文件夹导航和 #5 的远程抓取边界保持不变。

**Tech Stack:** Next.js 16、React 19、TypeScript、react-markdown 10、Vitest、Testing Library、Vercel Blob/local share store。

## Global Constraints

- 不修改或清理 `D:\GitHub\markdownviewer` 原始脏工作区，只在 `D:\GitHub\markdownviewer-issue-7` 工作。
- 分支为 `codex/issue-7-readme-relative-fidelity`，基线提交为 `429b1b8a29fe60eca96e2bcc9de106d7a4dca016`。
- 新行为必须遵循 TDD：先运行新测试并看到因功能缺失而失败，再写最小实现并看到通过。
- 自定义 `urlTransform` 必须先复用 `react-markdown` 的 `defaultUrlTransform`；危险 scheme 不能被恢复。
- `../` 可以在仓库内导航，但不得越过仓库根；编码的点段、斜杠和反斜杠执行同一检查。
- anchor、mailto、安全绝对 HTTP(S)、协议相对 URL和站点根相对 URL保持原样。
- paste/local/folder/converted/seeded/legacy share 默认没有远程上下文；仅显式从远程文档创建的 share 保存规范上下文。
- 不发送来源 URL、owner/repo/ref/path 或 share 上下文到 analytics。
- 不增加依赖，不放宽 #5 的 URL、DNS、IP、redirect、deadline、media type 或响应大小限制。
- 测试使用 `D:\tmp` 下的 `TEMP`/`TMP`，并调用 `node_modules\.bin` 中的本地可执行文件，避免 C 盘 ENOSPC。
- 不合并 PR、不部署生产、不创建或写入生产 secret，除非用户另行明确授权。

---

### Task 1: 规范来源上下文与导入契约

**Files:**
- Create: `lib/markdown/remote-document-context.ts`
- Modify: `lib/workspace/load-markdown-source.ts`
- Modify: `lib/server/load-markdown-source.ts`
- Modify: `lib/server/github-readme-cache.ts`
- Modify: `app/api/import/route.ts`
- Test: `tests/markdown/remote-document-context.test.ts`
- Test: `tests/workspace/load-markdown-source.test.ts`
- Test: `tests/workspace/github-readme-cache.test.ts`
- Test: `tests/workspace/import-route.test.ts`

**Interfaces:**
- Produces:

```ts
export type RemoteDocumentContext =
  | { kind: "github"; owner: string; repo: string; ref: string; path: string }
  | { kind: "remote"; documentUrl: string };

export function normalizeRemoteDocumentContext(value: unknown): RemoteDocumentContext | undefined;

export function createRemoteDocumentContext(
  input: string,
  resolvedUrl: string,
  options?: { githubPath?: string }
): RemoteDocumentContext | undefined;
```

- `LoadedMarkdownSource` 增加 `sourceContext?: RemoteDocumentContext`。
- GitHub README cache success 值和 `setSuccess` 增加可选 `sourceContext`，cache hit 返回同一规范上下文。
- 后续任务只消费这里导出的类型和规范化函数，不自行复制校验逻辑。

- [ ] **Step 1: 写来源上下文 RED 测试**

在 `tests/markdown/remote-document-context.test.ts` 写表驱动测试，至少包含：

```ts
expect(createRemoteDocumentContext(
  "https://github.com/acme/docs",
  "https://raw.githubusercontent.com/acme/docs/release/v2/README.md",
  { githubPath: "README.md" }
)).toEqual({ kind: "github", owner: "acme", repo: "docs", ref: "release/v2", path: "README.md" });

expect(createRemoteDocumentContext(
  "https://github.com/acme/docs/blob/main/guides/README.md",
  "https://raw.githubusercontent.com/acme/docs/main/guides/README.md"
)).toEqual({ kind: "github", owner: "acme", repo: "docs", ref: "main", path: "guides/README.md" });

expect(normalizeRemoteDocumentContext({
  kind: "remote",
  documentUrl: "javascript:alert(1)"
})).toBeUndefined();
```

同时覆盖 raw URL、普通最终远程 URL、凭据、localhost、私网/保留 IP、空 ref、越界/绝对仓库 path 和超长字段。

- [ ] **Step 2: 运行来源上下文测试并确认 RED**

Run:

```powershell
$env:TEMP='D:\tmp\markdownviewer-issue7-task1'; $env:TMP=$env:TEMP; .\node_modules\.bin\vitest.cmd run tests/markdown/remote-document-context.test.ts
```

Expected: FAIL，因为模块或导出函数尚不存在；不能是语法或环境错误。

- [ ] **Step 3: 写最小来源上下文实现并转为 GREEN**

实现严格 schema、长度限制、公共 HTTP(S) URL 检查，以及 GitHub root/blob/raw 解析。API `githubPath` 必须作为 raw URL 的精确尾部，用于无歧义提取含 `/` 的 ref。无法证明的输入返回 `undefined`。

Run 同 Step 2。Expected: 新测试全部 PASS。

- [ ] **Step 4: 写导入与缓存 RED 测试**

扩展已有测试，明确断言：

```ts
expect(result.sourceContext).toEqual({
  kind: "github",
  owner: "acme",
  repo: "docs",
  ref: "release/v2",
  path: "README.md"
});
```

覆盖仓库 README API、cache hit、GitHub blob/raw、普通重定向远程 URL；Gist 和 pasted Markdown 断言 `sourceContext` 为 `undefined`。`/api/import` 成功响应必须透传上下文。

- [ ] **Step 5: 运行导入测试并确认 RED**

Run:

```powershell
$env:TEMP='D:\tmp\markdownviewer-issue7-task1'; $env:TMP=$env:TEMP; .\node_modules\.bin\vitest.cmd run tests/workspace/load-markdown-source.test.ts tests/workspace/github-readme-cache.test.ts tests/workspace/import-route.test.ts
```

Expected: FAIL，差异仅为缺失 `sourceContext` 或新 cache 参数。

- [ ] **Step 6: 贯穿服务端导入和 API 响应**

在 README API payload 已验证后调用：

```ts
const sourceContext = downloadUrl
  ? createRemoteDocumentContext(
      `https://github.com/${owner}/${repo}`,
      downloadUrl,
      { githubPath: payload.path as string }
    )
  : undefined;
```

cache success 同时保存上下文；普通远程抓取从 `input` 和最终 `result.resolvedUrl` 生成上下文；Gist 和粘贴保持为空。客户端对成功 JSON 调用 `normalizeRemoteDocumentContext`，不把未知对象直接断言为可信类型。

- [ ] **Step 7: 运行 Task 1 定向测试并确认 GREEN**

Run:

```powershell
$env:TEMP='D:\tmp\markdownviewer-issue7-task1'; $env:TMP=$env:TEMP; .\node_modules\.bin\vitest.cmd run tests/markdown/remote-document-context.test.ts tests/workspace/load-markdown-source.test.ts tests/workspace/github-readme-cache.test.ts tests/workspace/import-route.test.ts
```

Expected: 4 个测试文件全部 PASS，除基线已有噪音外无新增 stderr。

- [ ] **Step 8: 提交 Task 1**

```powershell
git add lib/markdown/remote-document-context.ts lib/workspace/load-markdown-source.ts lib/server/load-markdown-source.ts lib/server/github-readme-cache.ts app/api/import/route.ts tests/markdown/remote-document-context.test.ts tests/workspace/load-markdown-source.test.ts tests/workspace/github-readme-cache.test.ts tests/workspace/import-route.test.ts
git commit -m "feat: preserve remote markdown source context"
```

---

### Task 2: 安全 URL 变换与 Workspace 生命周期

**Files:**
- Create: `lib/markdown/remote-url-transform.ts`
- Modify: `components/markdown/markdown-renderer.tsx`
- Modify: `components/workspace/immersive-reader-overlay.tsx`
- Modify: `lib/workspace/resolve-initial-document.ts`
- Modify: `components/workspace/workspace-page-content.tsx`
- Modify: `components/workspace/workspace-shell.tsx`
- Test: `tests/markdown/remote-url-transform.test.ts`
- Test: `tests/markdown/markdown-renderer.test.tsx`
- Test: `tests/workspace/resolve-initial-document.test.ts`
- Test: `tests/workspace/workspace-page.test.tsx`
- Test: `tests/workspace/workspace-shell.test.tsx`
- Test: `tests/workspace/export-html.test.ts`

**Interfaces:**
- Consumes: `RemoteDocumentContext` 与 `normalizeRemoteDocumentContext`。
- Produces:

```ts
export function resolveRemoteMarkdownUrl(
  url: string,
  key: string,
  context?: RemoteDocumentContext
): string;
```

- `MarkdownRendererProps` 和 `ImmersiveReaderOverlayProps` 增加 `sourceContext?: RemoteDocumentContext`。
- `ResolvedWorkspaceDocument`、`WorkspaceShellProps` 和 `WorkspaceTab` 增加同名可选字段。

- [ ] **Step 1: 写 URL 变换 RED 测试**

在 `tests/markdown/remote-url-transform.test.ts` 以表驱动覆盖：

```ts
const github = { kind: "github", owner: "acme", repo: "docs", ref: "main", path: "guides/README.md" } as const;

expect(resolveRemoteMarkdownUrl("./images/shot.png", "src", github))
  .toBe("https://raw.githubusercontent.com/acme/docs/main/guides/images/shot.png");
expect(resolveRemoteMarkdownUrl("../api.md#auth", "href", github))
  .toBe("https://github.com/acme/docs/blob/main/api.md#auth");
expect(resolveRemoteMarkdownUrl("../../escape.png", "src", { ...github, path: "README.md" }))
  .toBe("");
expect(resolveRemoteMarkdownUrl("javascript:alert(1)", "href", github)).toBe("");
```

还要覆盖 `./directory/` -> `tree`、查询参数、编码点段/斜杠、anchor、mailto、HTTP(S)、`//cdn.example.com/x`、`/site-asset.svg`、无上下文、generic remote 最终 URL。

- [ ] **Step 2: 运行 URL 变换测试并确认 RED**

```powershell
$env:TEMP='D:\tmp\markdownviewer-issue7-task2'; $env:TMP=$env:TEMP; .\node_modules\.bin\vitest.cmd run tests/markdown/remote-url-transform.test.ts
```

Expected: FAIL，因为模块尚不存在。

- [ ] **Step 3: 实现纯函数并确认 GREEN**

先运行 `defaultUrlTransform(url)`；结果为空立即返回空。只有无 scheme、非 `#`、非 `//`、非 `/` 的相对 URL 才进入上下文解析。GitHub路径使用显式 segment stack，遇到仓库根以上的 `..` 返回空；输出时逐 segment 编码并保留 query/hash。

Run 同 Step 2。Expected: PASS。

- [ ] **Step 4: 写渲染器与 SSR 初始文档 RED 测试**

在 MarkdownRenderer 中断言相对图片/link 变为绝对 URL、危险 scheme 为空；在 initial resolver/page 中断言 `loaded.sourceContext` 传到 `WorkspaceShell`。沉浸阅读器使用相同 prop。

Run:

```powershell
$env:TEMP='D:\tmp\markdownviewer-issue7-task2'; $env:TMP=$env:TEMP; .\node_modules\.bin\vitest.cmd run tests/markdown/markdown-renderer.test.tsx tests/workspace/resolve-initial-document.test.ts tests/workspace/workspace-page.test.tsx
```

Expected: FAIL，因为 props 与数据流尚未实现。

- [ ] **Step 5: 接入 ReactMarkdown、SSR 和初始标签页**

`MarkdownRenderer` 传入稳定 memoized transform：

```tsx
const urlTransform = useMemo(
  () => (url: string, key: string) => resolveRemoteMarkdownUrl(url, key, sourceContext),
  [sourceContext]
);

<ReactMarkdown urlTransform={urlTransform} />
```

`resolveInitialWorkspaceDocument` 返回规范上下文，page 传给 shell，初始/merge 标签页保存它；沉浸阅读器透传。

- [ ] **Step 6: 写 Workspace 生命周期 RED 测试**

覆盖 URL 导入写入上下文、tab 切换/刷新恢复保留上下文，以及 file、folder、paste、converted、blank 覆盖当前内容时 `sourceContext` 被清除。现有 folder link click 测试必须继续通过。HTML 导出断言 DOM 中包含已解析绝对 URL。

Run:

```powershell
$env:TEMP='D:\tmp\markdownviewer-issue7-task2'; $env:TMP=$env:TEMP; .\node_modules\.bin\vitest.cmd run tests/workspace/workspace-shell.test.tsx tests/workspace/export-html.test.ts
```

Expected: FAIL，因为标签页尚未存取/清除上下文。

- [ ] **Step 7: 实现标签页存取、恢复和清除**

`normalizeStoredWorkspaceTab` 通过 `normalizeRemoteDocumentContext(record.sourceContext)` 恢复；渲染从 `activeTab?.sourceContext` 读取。所有远程导入 patch 写入 `result.sourceContext`，所有本地/粘贴/文件夹/转换/空白覆盖 patch 显式写入 `sourceContext: undefined`。不要新增独立 `currentSourceContext` state。

- [ ] **Step 8: 运行 Task 2 定向测试并确认 GREEN**

```powershell
$env:TEMP='D:\tmp\markdownviewer-issue7-task2'; $env:TMP=$env:TEMP; .\node_modules\.bin\vitest.cmd run tests/markdown/remote-url-transform.test.ts tests/markdown/markdown-renderer.test.tsx tests/workspace/resolve-initial-document.test.ts tests/workspace/workspace-page.test.tsx tests/workspace/workspace-shell.test.tsx tests/workspace/export-html.test.ts
```

Expected: 6 个测试文件全部 PASS，现有本地 folder link 行为不回归。

- [ ] **Step 9: 提交 Task 2**

```powershell
git add lib/markdown/remote-url-transform.ts components/markdown/markdown-renderer.tsx components/workspace/immersive-reader-overlay.tsx lib/workspace/resolve-initial-document.ts components/workspace/workspace-page-content.tsx components/workspace/workspace-shell.tsx tests/markdown/remote-url-transform.test.ts tests/markdown/markdown-renderer.test.tsx tests/workspace/resolve-initial-document.test.ts tests/workspace/workspace-page.test.tsx tests/workspace/workspace-shell.test.tsx tests/workspace/export-html.test.ts
git commit -m "feat: resolve remote markdown assets safely"
```

---

### Task 3: Share 保真、向后兼容与发布说明

**Files:**
- Modify: `lib/share/share-client.ts`
- Modify: `app/api/share/route.ts`
- Modify: `lib/share/share-store.ts`
- Modify: `components/share/share-page-content.tsx`
- Modify: `components/share/share-reader.tsx`
- Modify: `lib/workspace/resolve-initial-document.ts`
- Modify: `components/workspace/workspace-shell.tsx`
- Modify: `CHANGELOG.md`
- Test: `tests/share/share-route.test.ts`
- Test: `tests/share/share-page.test.tsx`
- Test: `tests/workspace/resolve-initial-document.test.ts`
- Test: `tests/workspace/workspace-shell.test.tsx`
- Test: `tests/share/share-store-credentials.test.ts`

**Interfaces:**
- `createShareViaApi(markdown, title?, sourceContext?)` 发送可选规范上下文。
- `createSharedDocument(markdown, title?, sourceContext?)` 保存可选规范上下文。
- `SharedDocument` 与 stored JSON schema 增加 `sourceContext?: RemoteDocumentContext`，旧 JSON 缺失字段继续读取。

- [ ] **Step 1: 写 share store/API RED 测试**

断言远程上下文经过 client/API/store 后保存；显式非法上下文返回 `400`；旧 stored JSON、seeded 和 legacy share 没有上下文且仍可读取。

```ts
expect(saved.sourceContext).toEqual({
  kind: "github",
  owner: "acme",
  repo: "docs",
  ref: "main",
  path: "README.md"
});
```

Run:

```powershell
$env:TEMP='D:\tmp\markdownviewer-issue7-task3'; $env:TMP=$env:TEMP; .\node_modules\.bin\vitest.cmd run tests/share/share-route.test.ts tests/share/share-store-credentials.test.ts
```

Expected: FAIL，因为 share schema 与函数签名尚未支持上下文。

- [ ] **Step 2: 实现 share 信任边界并确认 GREEN**

API 区分字段缺失与显式无效：缺失允许；存在但 `normalizeRemoteDocumentContext` 返回 `undefined` 时返回 `400`。store 写入前再次规范化，读取旧 JSON 时字段缺失视为 `undefined`。

Run 同 Step 1。Expected: PASS。

- [ ] **Step 3: 写 share 页面与 workspace round-trip RED 测试**

断言：远程 share 主预览/沉浸阅读显示绝对图片和 GitHub link；从 share 打开 workspace 后初始标签页保留上下文；普通 share 不获得 base；workspace `createShare` 的第三个参数仅在活动 tab 有规范上下文时出现。

Run:

```powershell
$env:TEMP='D:\tmp\markdownviewer-issue7-task3'; $env:TMP=$env:TEMP; .\node_modules\.bin\vitest.cmd run tests/share/share-page.test.tsx tests/workspace/resolve-initial-document.test.ts tests/workspace/workspace-shell.test.tsx
```

Expected: FAIL，因为 reader 和 workspace 尚未透传上下文。

- [ ] **Step 4: 贯穿 share reader 与 workspace round-trip**

SharePageContent 将 `document.sourceContext` 传给 ShareReader；主预览和 ImmersiveReaderOverlay 继续传给 MarkdownRenderer。`resolveInitialWorkspaceDocument` 从 shared document 返回上下文。workspace 创建 share 时调用：

```ts
await createShare(currentMarkdown, headings[0]?.text, activeTab?.sourceContext);
```

- [ ] **Step 5: 更新中文 changelog**

在 `26.716` 的 Added/Changed/Tests 中说明：远程 README 图片/link 保真、share/标签页上下文向后兼容、安全 scheme 与仓库根越界测试、HTML/PDF 复用渲染 DOM。不要声称已上线生产。

- [ ] **Step 6: 运行 Task 3 定向测试并确认 GREEN**

```powershell
$env:TEMP='D:\tmp\markdownviewer-issue7-task3'; $env:TMP=$env:TEMP; .\node_modules\.bin\vitest.cmd run tests/share/share-route.test.ts tests/share/share-store-credentials.test.ts tests/share/share-page.test.tsx tests/workspace/resolve-initial-document.test.ts tests/workspace/workspace-shell.test.tsx
```

Expected: 5 个测试文件全部 PASS；旧 share 用例继续通过。

- [ ] **Step 7: 完整验证**

```powershell
$env:TEMP='D:\tmp\markdownviewer-issue7-full'; $env:TMP=$env:TEMP; .\node_modules\.bin\vitest.cmd run
$env:TEMP='D:\tmp\markdownviewer-issue7-build'; $env:TMP=$env:TEMP; .\node_modules\.bin\next.cmd build
git diff --check
```

Expected: 全部测试 PASS、production build exit 0、`git diff --check` 无输出。基线已有 3 条 jsdom navigation stderr 可记录，但不得新增噪音。

- [ ] **Step 8: 提交 Task 3**

```powershell
git add lib/share/share-client.ts app/api/share/route.ts lib/share/share-store.ts components/share/share-page-content.tsx components/share/share-reader.tsx lib/workspace/resolve-initial-document.ts components/workspace/workspace-shell.tsx CHANGELOG.md tests/share/share-route.test.ts tests/share/share-page.test.tsx tests/workspace/resolve-initial-document.test.ts tests/workspace/workspace-shell.test.tsx tests/share/share-store-credentials.test.ts
git commit -m "feat: preserve remote assets in shared documents"
```

## 计划自检

- Spec coverage：导入上下文、GitHub/generic URL、workspace 生命周期、share 向后兼容、HTML/PDF、危险 scheme 和仓库根边界均有任务及测试。
- Placeholder scan：没有占位内容、延后实现标记或无内容的“写测试”步骤。
- Type consistency：三个任务统一使用 `RemoteDocumentContext`、`sourceContext`、`normalizeRemoteDocumentContext` 和 `resolveRemoteMarkdownUrl`。
- Scope：不实现 Gist 相对资源推断、不改写原 Markdown、不增加抓取能力或依赖。
