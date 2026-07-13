# Google Play 提交清单

## 当前结论

Google Play 不能直接提交 Web PWA URL。Markdownviewer 应走 Android Trusted Web Activity 路径，把 `https://markdownviewer.run/` 包装成 Android App Bundle，也就是 `.aab`，再在 Play Console 提交。

建议先走 Internal testing，再进 Production。Google Play 的最终阻塞项是 package name、Play App Signing SHA-256 和 `assetlinks.json` 验证。

## Play Console 基础信息

| 字段 | 建议填写 |
| --- | --- |
| App name | Markdownviewer |
| Default language | English (United States) |
| App or game | App |
| Free or paid | Free |
| Category | Productivity |
| Contains ads | No，除非未来加入广告 SDK 或广告位 |
| Privacy policy | `https://markdownviewer.run/privacy` |
| Website | `https://markdownviewer.run/` |
| Support email | `listewart751@gmail.com` |
| App access | All or some functionality is available without special access |
| Target audience | 13+ 或 18+，建议按实际内容分级问卷确认；不要标成儿童向 |

## Package name

建议默认：

```text
run.markdownviewer.app
```

注意：Google Play 的 package name 一旦发布到生产，后续基本不可更改。如果你想让包名更偏 PWA，也可以用 `run.markdownviewer.twa`，但建议发布前固定一个。

## TWA / Android 包字段

| 字段 | 建议值 |
| --- | --- |
| Application ID | `run.markdownviewer.app` |
| App name | `Markdownviewer` |
| Host | `markdownviewer.run` |
| Start URL | `/workspace` |
| Scope | `/` |
| Theme color | `#172033` |
| Background color | `#f7f4ec` |
| Display mode | standalone / fullscreen TWA |
| Orientation | default / any |
| Version name | `26.709.0` |
| Version code | `2670900` |

版本号可以按仓库产品更新号继续推进。Google Play 的 `versionCode` 必须递增。

## Digital Asset Links

TWA 必须证明 Android 包和网站属于同一方。生产包发布前，需要在网站部署：

```text
https://markdownviewer.run/.well-known/assetlinks.json
```

模板如下：

```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "run.markdownviewer.app",
      "sha256_cert_fingerprints": [
        "<PLAY_APP_SIGNING_CERTIFICATE_SHA256>"
      ]
    }
  }
]
```

`<PLAY_APP_SIGNING_CERTIFICATE_SHA256>` 需要在 Play Console 启用 Play App Signing 后，从 App integrity 页面复制。不要用随手生成的 debug keystore 指纹提交生产版本。

验证点：

- `https://markdownviewer.run/.well-known/assetlinks.json` 返回 200。
- Content-Type 可为 `application/json`。
- JSON 里 package name 与 `.aab` 完全一致。
- SHA-256 指纹与 Play App Signing certificate 一致。
- Android 安装测试版后启动为全屏 TWA，不显示浏览器地址栏。

## Store listing 字段

使用 `listing-copy.md` 的 Google Play 部分：

- Title：`Markdownviewer`
- Short description：`Preview and edit Markdown, README files, diagrams, math, and code.`
- Full description：使用 Google Play 长描述
- Tags：Markdown、README、Productivity、Developer tools、Technical writing

## 已生成素材

上传路径：

```text
docs/store-submission/assets/google-play/app-icon-512.png
docs/store-submission/assets/google-play/feature-graphic-1024x500.png
docs/store-submission/assets/google-play/phone-01-workspace-1080x1920.png
docs/store-submission/assets/google-play/phone-02-home-1080x1920.png
docs/store-submission/assets/google-play/phone-03-mermaid-1080x1920.png
docs/store-submission/assets/google-play/phone-04-converter-1080x1920.png
```

说明：

- `app-icon-512.png` 是 512x512 PNG，符合 Play icon 尺寸和大小要求。
- `feature-graphic-1024x500.png` 是 1024x500 PNG。
- 手机截图是 1080x1920 PNG，来自生产站手机视口截图。
- Google Play 最终提交前，建议用安装后的 TWA 测试版再抓一轮真实 Android 截图。如果 Play Console 接受当前截图，可以先用当前版本跑内部测试。

## 打包方式

可选两条路径：

### 路径 A：PWABuilder

1. 打开 `https://www.pwabuilder.com/`。
2. 输入 `https://markdownviewer.run/`。
3. 点击 `Package For Stores`。
4. 选择 Android。
5. 填入 package name、version、app name、signing 相关字段。
6. 生成 Android 项目或 `.aab`。
7. 上传到 Play Console Internal testing。

### 路径 B：Bubblewrap

适合需要本地可重复构建时使用：

```powershell
npx @bubblewrap/cli init --manifest https://markdownviewer.run/manifest.webmanifest
npx @bubblewrap/cli build
```

第一次使用 Bubblewrap 会要求安装或配置 JDK、Android SDK 和签名密钥。生产发布建议使用 Play App Signing，不要把 keystore 密码写进仓库。

## Play Console 发布前检查

- App content:
  - Privacy policy 已填。
  - Data safety 已填。
  - Content rating 已完成。
  - Target audience 已完成。
  - Ads 声明为 No，除非未来接广告。
  - App access 声明为无需特殊账号。
- Release:
  - `.aab` 上传成功。
  - `versionCode` 递增。
  - Pre-launch report 无严重问题。
  - TWA 通过 Digital Asset Links 验证。
- Store listing:
  - 标题不超过 30 字符。
  - 短描述不超过 80 字符。
  - 图标、feature graphic、截图无排名、折扣、限免、误导性声明。

## 官方依据

- Android 官方文档说明 TWA 会检查 Digital Asset Links；验证失败会回退到 Custom Tab。
- Google Play 预览素材文档要求 app icon 为 512x512 32-bit PNG，截图为 JPEG 或 24-bit PNG，最小边 320px，最大边 3840px，长边不能超过短边 2 倍。
- Google Play 建议 app 至少提供 4 张 1080px 级别截图以获得更好的推荐展示机会。
- Google Play listing 最佳实践要求 title 不超过 30 字符，短描述清晰且 80 字符以内，避免排名、价格、促销等声明。

参考链接：

- `https://developer.android.com/develop/ui/views/layout/webapps/guide-trusted-web-activities-version2`
- `https://support.google.com/googleplay/android-developer/answer/9866151`
- `https://support.google.com/googleplay/android-developer/answer/13393723`
