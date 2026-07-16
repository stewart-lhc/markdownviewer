# 远程 README 相对资源保真设计

## 背景与目标

GitHub README 经远程导入后，Markdown 正文能够显示，但 `./`、`../` 图片和文档链接仍按 `markdownviewer.run` 当前页面解析，造成 Badge、仓库截图和文档导航失效。目标是在不改写原始 Markdown 的前提下，让远程文档携带一个经过验证、可序列化的来源上下文，并在预览、沉浸阅读、分享页、HTML 导出和 PDF 打印中统一使用。

本设计对应 GitHub Issue #7，依赖 #5 的安全远程导入边界和 #6 的仓库根 README API 导入能力。用户已授权按既定 GitHub Project 排期连续开发。

## 方案比较

### 方案 A：渲染时从 `sourceInput` 猜测

改动最少，但 `sourceInput` 既可能是用户输入，也可能是重定向后的 raw URL、share 标识或本地文件标识。分支名包含 `/` 时还会与文件路径产生歧义，恢复标签页后也无法证明该字符串仍是可信来源。拒绝采用。

### 方案 B：显式来源上下文贯穿全链路（采用）

服务端在完成 URL 校验和抓取后生成规范上下文，客户端、标签页和 share 存储只接受同一套严格 schema。渲染器仅消费这个上下文，不读取或猜测 `sourceInput`。边界清楚，旧数据可向后兼容，也便于单元测试。

### 方案 C：导入时永久改写 Markdown

预览实现简单，但编辑器会显示被污染的绝对 URL，用户复制或导出 Markdown 时丢失原仓库语义，重复导入还可能二次改写。拒绝采用。

## 数据模型

新增 `RemoteDocumentContext`：

```ts
export type RemoteDocumentContext =
  | {
      kind: "github";
      owner: string;
      repo: string;
      ref: string;
      path: string;
    }
  | {
      kind: "remote";
      documentUrl: string;
    };
```

- `github` 上下文保存仓库、ref 和当前 Markdown 的仓库内路径。
- `remote` 上下文只保存最终 HTTP(S) 文档 URL。
- 所有字符串必须有长度上限；GitHub owner/repo 必须符合现有仓库规则；`path` 必须是非空仓库内相对路径；URL 禁止凭据、私网、保留地址和非 HTTP(S) scheme。
- `normalizeRemoteDocumentContext(unknown)` 是 API、localStorage 和 share 存储的共同信任边界。缺失上下文返回 `undefined`；显式无效上下文由调用方拒绝或丢弃，不能原样透传。

## 导入数据流

1. GitHub 仓库根 URL 继续调用 README API。API 返回的 `path` 与已验证 `download_url` 共同生成上下文，因此即使默认分支名包含 `/`，也能从 raw URL 尾部精确剥离 README 路径得到 ref。
2. GitHub `blob`、`raw` 和 `raw.githubusercontent.com` URL 生成 `github` 上下文。普通 ref/path 由输入 URL 解析；无法安全消歧的形式不制造伪上下文，仍允许正文导入但不改写相对资源。
3. 普通远程 Markdown 使用最终重定向 URL 生成 `remote` 上下文。
4. Gist、粘贴、本地文件、文件夹和转换文档默认没有远程上下文，除非以后有单独、可验证的 Gist 文件 URL 设计。
5. `LoadedMarkdownSource`、`/api/import` 和 SSR 初始文档结果携带可选 `sourceContext`。GitHub README 缓存同时缓存上下文，避免 cache hit 丢失语义。

## URL 解析规则

新增纯函数 `resolveRemoteMarkdownUrl(url, key, context)`，并作为 `react-markdown` 的 `urlTransform`：

1. 首先调用 `react-markdown` 的 `defaultUrlTransform`。`javascript:`、`vbscript:`、危险 `data:` 等继续返回空字符串，绝不因为自定义转换而恢复。
2. `#anchor`、`mailto:`、安全绝对 HTTP(S)、协议相对 URL和站点根相对 URL保持原样。
3. GitHub 图片 `src`：相对于当前 Markdown 所在目录解析，输出 `raw.githubusercontent.com/{owner}/{repo}/{ref}/{path}`。
4. GitHub链接 `href`：相对于当前 Markdown 所在目录解析，普通文件和 Markdown 文档输出 GitHub `blob` URL；以 `/` 结尾的明确目录输出 `tree` URL。
5. `..` 可以回到仓库内上级目录，但一旦越过仓库根立即拒绝。百分号编码的点段、斜杠和反斜杠也必须经过同一边界检查。
6. 普通远程上下文使用浏览器 URL 标准相对于最终文档 URL解析，并且结果仍只允许无凭据的公共 HTTP(S) URL。
7. 查询参数和 hash 保留；原始 Markdown 不发生变化。

HTML 导出读取已经渲染的 DOM，因此自然获得绝对安全 URL。PDF 使用浏览器打印同一 DOM，规则一致，不增加第二套重写逻辑。

## Workspace 状态

- `WorkspaceTab` 新增可选 `sourceContext`，localStorage 恢复时必须重新规范化。
- SSR 初始远程文档、workspace 内 URL 导入和剪贴板 URL 导入写入上下文。
- 切换标签页、刷新恢复和新建 share 保留当前标签页上下文。
- 本地文件、文件夹、纯粘贴、空白文档和转换文档必须显式清除或不创建上下文，防止旧远程 base 泄漏到新内容。
- 预览和沉浸阅读从活动标签页读取上下文；本地文件夹链接仍由现有 `onLinkClick` 逻辑处理，不与远程转换混用。

## Share 状态

- `createShare` 接受可选上下文，API 对显式传入的上下文严格验证。
- 只有从远程导入文档创建的 share 才保存规范上下文；普通 paste/local share 不新增 base。
- 旧 share、seeded share 和 legacy URL share 没有上下文，继续按原行为渲染。
- share 页面及其沉浸阅读器使用已保存上下文；从 share 打开/复制/套用模板进入 workspace 时继续保留该上下文。

## 错误与安全边界

- 无法构造可信上下文不会影响正文导入，只回退为不转换相对 URL。
- share 请求显式携带无效上下文时返回 `400`，避免静默存储攻击者构造的数据。
- localStorage 中无效上下文直接丢弃，不使整个历史标签页不可恢复。
- URL 变换不发起服务端请求，也不放宽 #5 的 DNS/IP/redirect 安全边界。
- 不记录来源 URL、仓库路径或 share 上下文到 analytics。

## 验收与测试

- 单元表覆盖 GitHub root/blob/raw、默认分支和普通 ref、子目录 README、`./`、`../`、查询参数、hash、目录链接和越界拒绝。
- `javascript:` 等危险 scheme 在有、无上下文时均被拒绝。
- anchor、mailto、HTTP(S)、协议相对和站点根相对 URL 保持原样。
- MarkdownRenderer、workspace 主预览、沉浸阅读、share 主预览和 share 沉浸阅读均使用同一转换函数。
- local/paste/folder/converted/旧 share 不会错误继承远程 base；显式远程 share 会保留上下文。
- HTML 导出包含已解析绝对 URL；PDF 继续打印同一渲染 DOM。
- 完整 Vitest、Next production build、`git diff --check` 通过；预览部署可访问时再做在线 smoke，受 Vercel SSO 或 GitHub 匿名配额阻挡时如实记录为外部门禁。

## 自检

- 所有行为均已确定，没有占位内容或未决项。
- 数据模型、导入、workspace、share 和渲染规则使用同一个 `RemoteDocumentContext`。
- 不改写 Markdown，不新增远程抓取能力，不扩大到 Gist 相对资源推断。
- GitHub ref/path 歧义只在有 API `path` 或可明确解析时建立上下文，避免为了“看起来可用”制造错误链接。
