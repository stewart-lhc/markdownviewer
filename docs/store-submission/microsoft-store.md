# Microsoft Store 提交清单

## 当前结论

Markdownviewer 可以走 PWA 上架 Microsoft Store 的路径。Microsoft 官方流程是：在 Partner Center 预留应用名称，用 PWABuilder 生成 Windows 包，然后上传 `.msixbundle` 和 `.classic.appxbundle`。

## Partner Center 基础信息

| 字段 | 建议填写 |
| --- | --- |
| Product type | MSIX or PWA app |
| Product name | Markdownviewer |
| Category | Productivity |
| Pricing | Free |
| Markets | 初始建议 United States + English-speaking markets；如果中文文案也提交，可加 China/zh-CN 支持市场 |
| Age rating | 通过问卷申报，预期适合 General audience |
| Privacy policy URL | `https://markdownviewer.run/privacy` |
| Website URL | `https://markdownviewer.run/` |
| Support URL | `https://markdownviewer.run/contact` |
| Support email | `listewart751@gmail.com` |

## 需要从 Partner Center 拿到的值

这些值不是仓库里能生成的，需要登录 Microsoft Partner Center 后复制：

```text
Package ID: <Partner Center Product Identity>
Publisher ID: <Partner Center Product Identity>
Publisher display name: <Partner Center Product Identity>
```

PWABuilder 生成 Windows 包时会要求填写这些值。

## Store listing 字段

使用 `listing-copy.md` 的 Microsoft Store 部分：

- Product name：`Markdownviewer`
- Short title：`Markdownviewer`
- Short description：使用 Microsoft Store 短描述
- Description：使用 Microsoft Store 长描述
- Product features：使用功能列表，不要手动加项目符号
- Keywords：使用 7 个关键词
- What's new in this version：首次提交可留空，若必填则使用提供的初始版本说明

Microsoft Store listing 至少需要一段 description 和一张 screenshot；建议上传 4 张桌面截图。

## 已生成素材

上传路径：

```text
docs/store-submission/assets/microsoft-store/screenshot-01-workspace-desktop.png
docs/store-submission/assets/microsoft-store/screenshot-02-home-desktop.png
docs/store-submission/assets/microsoft-store/screenshot-03-mermaid-desktop.png
docs/store-submission/assets/microsoft-store/screenshot-04-converter-desktop.png
docs/store-submission/assets/microsoft-store/store-logo-512.png
```

截图均为 1920x1080 PNG。`store-logo-512.png` 可作为可选 Store logo 备选；通常 PWABuilder 包内图标也会被 Partner Center 读取。

## PWABuilder 打包步骤

1. 打开 `https://www.pwabuilder.com/`。
2. 输入 `https://markdownviewer.run/`。
3. 确认 Report Card 没有错误。
4. 点击 `Package For Stores`。
5. 在 Windows 选项里点击 `Generate Package`。
6. 填入 Partner Center 的 `Package ID`、`Publisher ID`、`Publisher display name`。
7. 下载 ZIP 包。
8. 解压后保留 `.msixbundle` 和 `.classic.appxbundle`。
9. 回到 Partner Center 的 Packages 区域，上传这两个包。
10. 完成 listing、pricing、age rating、privacy 和 availability 后提交审核。

## 上架前自测

提交前建议至少做一次本地安装包验证：

```powershell
Add-AppxPackage .\<generated-package>.msixbundle
```

验证点：

- 应用能启动到 Markdownviewer。
- `/workspace` 能打开并显示 starter document。
- 应用图标、名称、启动窗口无异常。
- Markdown 文件处理在支持的 Windows/Edge 环境里可用。
- 卸载后重新安装无残留异常。

## 官方依据

- Microsoft PWA 上架文档说明 PWA 上架不需要改代码，流程是 Partner Center 预留名称、PWABuilder 打包、提交商店。
- Partner Center Store listing 至少需要 description 和 1 张 screenshot，Microsoft 建议每个设备类型至少 4 张截图。
- Microsoft 文档说明 PWABuilder Windows 包下载内容包含 `.msixbundle` 和 `.classic.appxbundle`，审核通常为 24 到 48 小时。

参考链接：

- `https://learn.microsoft.com/en-us/microsoft-edge/progressive-web-apps/how-to/microsoft-store`
- `https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/pwa/add-and-edit-store-listing-info`
