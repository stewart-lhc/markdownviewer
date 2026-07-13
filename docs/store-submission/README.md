# Markdownviewer 应用商店上架材料包

准备日期：2026-07-10

目标站点：`https://markdownviewer.run/`

当前定位：Markdownviewer 是一个面向 README、技术文档、AI 输出、Mermaid 图表、KaTeX 数学公式、代码块、本地 Markdown 文件夹和文档转 Markdown 工作流的 PWA。

## 目录

| 文件 | 用途 |
| --- | --- |
| `listing-copy.md` | Microsoft Store 和 Google Play 可复制的标题、短描述、长描述、关键词、分类、URL 字段 |
| `microsoft-store.md` | Partner Center 填写清单、PWABuilder 打包步骤、缺失账号字段 |
| `google-play.md` | Play Console 填写清单、TWA/AAB 打包字段、Digital Asset Links 模板 |
| `data-safety-and-policy.md` | Google Play Data safety、Microsoft 年龄分级、隐私和政策申报草案 |
| `asset-inventory.md` | 已生成的截图、图标、feature graphic 路径和规格 |

## 已准备

- Microsoft Store 桌面截图：`docs/store-submission/assets/microsoft-store/`
- Google Play 手机截图、512 图标、1024x500 feature graphic：`docs/store-submission/assets/google-play/`
- 英文 listing 文案和中文本地化文案草案
- Google Play Data safety 申报建议
- TWA 的 `assetlinks.json` 模板

## 发布前还缺

1. Microsoft Partner Center 的 Windows Developer Program 账号。
2. Microsoft Partner Center 里预留的产品名，以及 `Package ID`、`Publisher ID`、`Publisher display name`。
3. Google Play Developer 账号。
4. Google Play package name 最终确认。建议默认使用 `run.markdownviewer.app`，一旦发布不可随意改。
5. Google Play App signing certificate SHA-256 指纹，用来生成生产版 `/.well-known/assetlinks.json`。
6. 发行主体信息：开发者显示名称、公司或个人身份、联系地址、客服电话或邮箱。
7. 最终隐私申报确认：是否继续启用 Google Analytics、waitlist 邮箱收集、分享链接存储和文档转换上传。

## 建议上架顺序

1. 先上 Microsoft Store：现有 PWA 已适合走 PWABuilder 到 Windows 包的路径，阻塞项主要是 Partner Center 账号和发布者字段。
2. 再上 Google Play 内部测试：用 PWABuilder 或 Bubblewrap 生成 TWA/AAB，开启 Play App Signing，拿到 SHA-256 后部署 `assetlinks.json`。
3. 用 Android 真机或模拟器安装测试版，确认全屏 TWA 验证成功，不回退到 Custom Tab。
4. Play Console 完成 Data safety、隐私政策、内容分级、目标受众、广告声明、权限声明后再提交 Production。

## 官方参考

- Microsoft PWA 上架：`https://learn.microsoft.com/en-us/microsoft-edge/progressive-web-apps/how-to/microsoft-store`
- Microsoft Store listing 字段：`https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/pwa/add-and-edit-store-listing-info`
- Google Play 预览素材：`https://support.google.com/googleplay/android-developer/answer/9866151`
- Google Play listing 最佳实践：`https://support.google.com/googleplay/android-developer/answer/13393723`
- Google Play Data safety：`https://support.google.com/googleplay/android-developer/answer/10787469`
- Android TWA：`https://developer.android.com/develop/ui/views/layout/webapps/guide-trusted-web-activities-version2`
