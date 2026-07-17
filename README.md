# Markdownviewer

Markdownviewer is an open-source workspace for reading, checking, converting, and sharing technical Markdown in the browser.

[Live](https://markdownviewer.run/) · [Workspace](https://markdownviewer.run/workspace) · [MIT License](LICENSE)

![Markdown Feature Atlas shown in a split editor and rendered preview](public/feature-screenshots/readme-ai-workspace.webp)

## Quick Start

Open the [Workspace](https://markdownviewer.run/workspace), then choose the path that matches your source:

- **Paste:** paste Markdown into a new tab for an immediate local preview.
- **File:** open a local Markdown or text file. In supported desktop browsers, **Folder** can open and save a local documentation tree.
- **GitHub repository:** choose **URL**, paste `https://github.com/owner/repo`, and open the repository-root README.

For a public GitHub repository root, the server uses the GitHub API to locate the GitHub-recognized README on the default branch. Markdown, extensionless, and plain-text README files are supported; reStructuredText and AsciiDoc are rejected instead of being rendered incorrectly. Private or empty repositories, missing README files, 404 responses, and anonymous GitHub API limits return a small set of user-facing errors.

GitHub blob/raw URLs, Gists, and ordinary public Markdown URLs remain supported. Relative images and links use the validated remote source context, and analytics events do not receive the complete imported URL.

## Core capabilities

- README-oriented GitHub Flavored Markdown with tables, task lists, syntax-highlighted code, and heading navigation.
- Mermaid diagrams, KaTeX math, rich editing, focused preview themes, and immersive reading.
- Paste, local file, local folder, GitHub repository, GitHub blob/raw, Gist, and public Markdown URL imports.
- DOCX, PPTX, XLSX/XLS, CSV, HTML, JSON, XML, and text-heavy PDF conversion to Markdown.
- Persistent browser-local tabs, recent work, relative local document navigation, and save-to-disk where the File System Access API is available.
- Stored share pages, editable local copies, templates, HTML export, and print/PDF output.
- Installable PWA support, including Markdown file handling in compatible Chromium desktop browsers.

## Data handling

| Workflow | Default data handling |
| --- | --- |
| Paste, local file, local folder | Content stays in the browser unless you explicitly start a server action such as conversion or sharing. Workspace tabs and recent activity can be stored in browser-local storage. |
| GitHub, Gist, raw, or public URL import | The URL is sent to the hardened `/api/import` boundary. The server fetches public content with SSRF controls, bounded reads, redirect validation, and persistent rate limiting. See the [remote import security runbook](docs/import-security-runbook.md). |
| Document conversion | One selected file is uploaded to `/api/convert`. The original input is written to a unique OS temporary directory for conversion; a `finally` block removes that directory after the conversion attempt, and the route does not write the input or output to configured persistent storage. An abrupt process or host failure can interrupt cleanup, so operators should treat OS temp storage as ephemeral rather than a retention guarantee. |
| Stored share | Markdown content is written to configured share storage. Anonymous share pages are `noindex` by default. See the [share safety and storage governance runbook](docs/share-safety-runbook.md). |
| Waitlist | The server persists the email address, selected interest, intent (up to 80 characters), locale (up to 20), source (up to 80), and bounded request metadata (the User-Agent value, up to 240). Resend sends a confirmation message only when it is configured; otherwise no confirmation email is sent. |

The hosted service's current disclosure is available in the [Privacy Policy](https://markdownviewer.run/privacy). Self-hosters are responsible for their own analytics, retention, subprocessors, and user disclosures.

## Known limitations

- GitHub repository-root import supports public repositories only; it does not authenticate to private repositories.
- reStructuredText and AsciiDoc README files are not converted. Use Markdown, extensionless, or plain-text README content.
- Local folder read/write depends on the File System Access API. Chrome and Edge on desktop provide the fullest support; Safari, Firefox, and mobile browsers fall back to paste or single-file workflows.
- PDF conversion is intended for text-heavy PDFs. Scans, complex layouts, and image-heavy documents can produce incomplete Markdown.
- Remote images and links still depend on the source host remaining available and allowing the browser request.
- Anonymous share pages are `noindex` by default and are not intended as an indexed publishing system.

## Local development

Requirements: Node.js 20 or newer and npm.

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Run the test suite and a webpack production build with:

```bash
npm test
npx next build --webpack
```

## Self-hosting and production configuration

Do not commit credentials. Configure secrets through the hosting platform and use the runbooks for validation and failure behavior.

- Remote GitHub/raw import requires `DATABASE_URL` or `POSTGRES_URL` plus a strong `IMPORT_RATE_LIMIT_SECRET` in production. See the [import security runbook](docs/import-security-runbook.md).
- Share creation requires `DATABASE_URL` or `POSTGRES_URL`, a strong `IMPORT_RATE_LIMIT_SECRET`, and one Vercel Blob credential path: `BLOB_READ_WRITE_TOKEN`, or OIDC using `BLOB_STORE_ID` with `VERCEL_OIDC_TOKEN`. Production does not fall back to local storage when these dependencies are unavailable. See the [share safety runbook](docs/share-safety-runbook.md).
- Waitlist delivery and storage require the provider credentials used by the deployed waitlist route. Review the [Privacy Policy](https://markdownviewer.run/privacy) before enabling collection for another deployment.

File-backed fallback stores are for local development or isolated exercises, not a production degradation path.

## Releases

The latest GitHub Release, `v0.2.0`, records the May 30, 2026 PWA and file-opening milestone. Newer hosted web-app updates are tracked in [CHANGELOG.md](CHANGELOG.md) and the live [changelog](https://markdownviewer.run/changelog); they are not represented by a newer GitHub tag yet.

The package version remains `0.2.0`. CalVer entries in the changelog describe hosted product updates and do not retroactively expand the scope of the `v0.2.0` tag.

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md) for the development, test, review, and documentation workflow. Small, focused fixes can be proposed directly as pull requests; discuss larger behavior or architecture changes in a [GitHub issue](https://github.com/stewart-lhc/markdownviewer/issues) first. Keep tests and user-facing documentation aligned, and never commit secrets, user content, private repository URLs, or production data.

A private vulnerability reporting channel has not yet been confirmed for this repository, so this README does not invent a placeholder contact. Do not disclose vulnerability details, tokens, database URLs, user content, or exploitable payloads in a public issue.

## License

Markdownviewer is available under the [MIT License](LICENSE).

## 中文摘要

Markdownviewer 是一个开源的浏览器 Markdown 工作区，用于阅读、检查、转换和分享 README 与技术文档。可直接访问[线上产品](https://markdownviewer.run/)或[工作区](https://markdownviewer.run/workspace)。

### 快速开始

- 粘贴 Markdown 或打开本地文件时，内容默认留在浏览器；支持的桌面浏览器还可以打开本地文件夹并保存回磁盘。
- 导入 GitHub 仓库根 README：打开 Workspace，选择 **URL**，粘贴 `https://github.com/owner/repo`。服务端会从默认分支查找 GitHub 识别的 README。
- GitHub blob/raw、Gist 和普通公开 Markdown URL 也可以导入；相对图片与链接会按验证后的来源上下文解析。

### 数据处理与已知限制

粘贴、本地文件和本地文件夹默认在浏览器处理。远程 URL 会发送到安全 import 边界；文档转换会把原文件临时写入唯一的 OS 临时目录，并在转换尝试结束后的 `finally` 中清理，该 route 不会把输入或输出写入已配置的持久存储。进程或宿主异常退出可能中断清理，因此 OS 临时目录是短期工作区而非零残留承诺。主动创建分享时，Markdown 正文会写入已配置的 share storage。waitlist 会持久化邮箱、interest、intent（最多 80 字符）、locale（最多 20 字符）、source（最多 80 字符）以及有界请求元数据（User-Agent，最多 240 字符）；Resend 仅在完成配置时发送确认邮件，未配置时不会发送。匿名分享页默认 `noindex`。详细边界见[隐私政策](https://markdownviewer.run/zh-CN/privacy)、[远程导入 Runbook](docs/import-security-runbook.md)和[分享安全 Runbook](docs/share-safety-runbook.md)。

GitHub 仓库根导入不支持 private repository，也不会把 RST/AsciiDoc 转换成 Markdown。本地文件夹读写受 File System Access API 的浏览器支持限制；文本型 PDF 的转换效果优于扫描件或复杂排版；远程图片与链接仍依赖源站可用。

### 生产分享配置

生产环境创建分享需要 `DATABASE_URL` 或 `POSTGRES_URL`、强 `IMPORT_RATE_LIMIT_SECRET`，以及 `BLOB_READ_WRITE_TOKEN`，或由 `BLOB_STORE_ID` 与 `VERCEL_OIDC_TOKEN` 组成的 OIDC 凭据路径。依赖不可用时，生产环境不会回退到本地存储；文件存储 fallback 只用于本地开发或隔离演练。

### Release 范围

最新 GitHub Release `v0.2.0` 只记录 2026-05-30 的 PWA 与文件打开里程碑。之后的 hosted web app 更新记录在 [CHANGELOG.md](CHANGELOG.md) 和线上 changelog 中，目前尚未由更新的 GitHub tag 表示。

贡献代码时请保持改动小而可验证，并同步测试与用户文档。仓库尚未确认真实私密安全渠道，因此不会提供占位邮箱；请勿在公开 Issue 披露漏洞细节或任何 secret。项目使用 [MIT License](LICENSE)。
