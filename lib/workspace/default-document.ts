export const starterDocument = `# Markdown Feature Atlas

This starter file is a broad reference for the markdown and preview features built into markdownviewer.

## Quick scan

- **Bold**, *italic*, ***bold italic***, ~~strikethrough~~, and \`inline code\`
- [Internal jump](#tables-and-data) and [external link](https://commonmark.org)
- Automatic URL preview: https://github.com
- Angle-bracket autolink: <https://markdown.live>
- Contact example: hello [at] example dot com
- Footnote reference[^1]

> Markdown works best when the source stays readable first.
>
> It should still feel good after rendering.

---

## Headings and structure

### Nested section

#### Deep heading

##### Tiny heading

###### Edge case heading

Paragraphs can include hard breaks when a line ends with two spaces.${"  "}
This sentence starts on the next line.

## Lists

- Unordered item
- Nested bullets
  - Child bullet
  - Another child with \`code\`
- Mixed formatting with **strong** text
- Definition-like label: term followed by explanation text

1. Ordered item
2. Ordered item with a nested checklist
   - [x] Paste markdown snippets
   - [x] Open local files
   - [ ] Publish the final handbook

- [ ] Open TODO list
- [x] Completed task
- [ ] Follow-up task with a [CommonMark reference](https://commonmark.org/help/)

## Quotes and callouts

> "Write in plain text, render on demand."
>
> - Markdown folklore

> Nested quote example
>
> > Inner quote block
> >
> > - Bullet inside a quote

## Tables and data

| Syntax | Example | Status |
| --- | --- | --- |
| Inline math | \`$E = mc^2$\` | Ready |
| GitHub tables | \`| cell |\` | Ready |
| Task lists | \`- [x]\` | Ready |
| Mermaid | \`\`\`mermaid\`\`\` | Ready |

| Alignment | Left | Center | Right |
| :-- | :-- | :--: | --: |
| Cell | Alpha | Beta | Gamma |

## Code blocks

\`\`\`ts
type WorkspaceMode = "preview" | "split" | "editor";

export function greet(name: string) {
  return \`Hello, \${name}\`;
}
\`\`\`

\`\`\`json
{
  "app": "markdownviewer",
  "supports": ["tables", "math", "mermaid", "share"],
  "theme": "paper"
}
\`\`\`

\`\`\`bash
npm run dev
npm test
\`\`\`

\`\`\`python
def greet(name: str) -> str:
    return f"Hello, {name}"
\`\`\`

\`\`\`yaml
app: markdownviewer
features:
  - preview
  - share
  - export
\`\`\`

\`\`\`html
<section class="callout">
  <h2>HTML can live inside fenced code blocks</h2>
</section>
\`\`\`

## Mermaid diagrams

\`\`\`mermaid
graph TD
  A[Paste or Type] --> B[Editor]
  B --> C[Preview]
  C --> D[Share]
  C --> E[Export]
\`\`\`

## Math

Inline math looks like $E = mc^2$ and $\\alpha + \\beta = \\gamma$.

Display math:

$$
\\int_0^1 x^2 dx = \\frac{1}{3}
$$

## Media

![Workspace preview placeholder](/sample-markdown-preview.svg)

[![Linked thumbnail](/sample-linked-thumbnail.svg)](https://commonmark.org/)

## Escapes

Use \\*asterisks\\* when you want literal characters instead of emphasis.
Use \\# when you need a literal heading marker.

## References

Jump back to [Quick scan](#quick-scan) or visit the [CommonMark spec](https://spec.commonmark.org/).

## Final checklist

- [x] Headings
- [x] Quotes
- [x] Lists
- [x] Tables
- [x] Code fences
- [x] Mermaid
- [x] Math
- [x] Images
- [x] Autolinks
- [x] Footnotes

[^1]: Footnotes come from GitHub Flavored Markdown support.
`;

export const starterDocumentZh = `# Markdown 功能示例

直接修改这篇示例，或点「打开」导入自己的文档。点「空白」可以从头写起。

## 常用格式

- **加粗**、*斜体*、***加粗斜体***、~~删除线~~ 和 \`行内代码\`
- [跳到表格](#表格与数据) 或查看 [CommonMark 文档](https://commonmark.org)
- 自动链接 <https://github.com>
- 脚注示例[^1]

> 编辑时保留 Markdown 标记，预览中可以查看实际排版。

---

## 标题层级

### 三级标题

#### 四级标题

##### 五级标题

###### 六级标题

在行尾输入两个空格可以换行。${"  "}
这一句会从下一行开始。

## 列表

- 无序列表
  - 子项目
  - 带有 \`代码\` 的子项目
- **重点**内容

1. 检查文档
2. 核对清单
   - [x] 粘贴 Markdown
   - [x] 打开本地文件
   - [ ] 导出最终版本

## 引用

> 一段引用
>
> > 引用也可以嵌套。

## 表格与数据

| 语法 | 示例 | 说明 |
| --- | --- | --- |
| 行内公式 | \`$E = mc^2$\` | 数学表达式 |
| 任务列表 | \`- [x]\` | 已完成 |
| 流程图 | \`mermaid\` | 支持预览 |

| 对齐方式 | 左对齐 | 居中 | 右对齐 |
| :-- | :-- | :--: | --: |
| 单元格 | 甲 | 乙 | 丙 |

## 代码块

\`\`\`ts
type WorkspaceMode = "preview" | "split" | "editor";

export function greet(name: string) {
  return \`Hello, \${name}\`;
}
\`\`\`

\`\`\`json
{
  "app": "markdownviewer",
  "supports": ["tables", "math", "mermaid", "share"],
  "theme": "paper"
}
\`\`\`

\`\`\`bash
npm run dev
npm test
\`\`\`

\`\`\`python
def greet(name: str) -> str:
    return f"Hello, {name}"
\`\`\`

\`\`\`yaml
app: markdownviewer
features:
  - preview
  - share
  - export
\`\`\`

\`\`\`html
<section class="callout">
  <h2>HTML can live inside fenced code blocks</h2>
</section>
\`\`\`

## Mermaid 流程图

\`\`\`mermaid
graph TD
  A[粘贴或输入] --> B[编辑]
  B --> C[预览]
  C --> D[分享]
  C --> E[导出]
\`\`\`

## 数学公式

行内公式 $E = mc^2$。

$$
\\int_0^1 x^2 dx = \\frac{1}{3}
$$

## 图片

![工作区预览](/sample-markdown-preview.svg)

[![带链接的缩略图](/sample-linked-thumbnail.svg)](https://commonmark.org)

## 最终检查

- [x] 标题层级
- [x] 列表与引用
- [ ] 导出并核对内容

[^1]: 此处展示 GitHub 风格的 Markdown 脚注。
`;
