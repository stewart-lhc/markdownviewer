# 商店素材清单

## Google Play

| 文件 | 规格 | 用途 |
| --- | --- | --- |
| `assets/google-play/app-icon-512.png` | 512x512 PNG, RGBA, 3.8 KB | Play app icon |
| `assets/google-play/feature-graphic-1024x500.png` | 1024x500 PNG, RGB, 116 KB | Feature graphic |
| `assets/google-play/phone-01-workspace-1080x1920.png` | 1080x1920 PNG, RGB, 420 KB | Phone screenshot |
| `assets/google-play/phone-02-home-1080x1920.png` | 1080x1920 PNG, RGB, 598 KB | Phone screenshot |
| `assets/google-play/phone-03-mermaid-1080x1920.png` | 1080x1920 PNG, RGB, 1.1 MB | Phone screenshot |
| `assets/google-play/phone-04-converter-1080x1920.png` | 1080x1920 PNG, RGB, 1.2 MB | Phone screenshot |

Google Play 要求截图为 JPEG 或 24-bit PNG，最小边 320px，最大边 3840px，长边不能超过短边 2 倍；这些手机截图为 1080x1920，符合比例和尺寸要求。

最终提交前建议补一轮 Android TWA 真机截图。当前截图来自生产站手机视口，可以先用于 listing 草稿和内部测试材料。

## Microsoft Store

| 文件 | 规格 | 用途 |
| --- | --- | --- |
| `assets/microsoft-store/screenshot-01-workspace-desktop.png` | 1920x1080 PNG, RGB, 340 KB | Desktop screenshot |
| `assets/microsoft-store/screenshot-02-home-desktop.png` | 1920x1080 PNG, RGB, 864 KB | Desktop screenshot |
| `assets/microsoft-store/screenshot-03-mermaid-desktop.png` | 1920x1080 PNG, RGB, 1.0 MB | Desktop screenshot |
| `assets/microsoft-store/screenshot-04-converter-desktop.png` | 1920x1080 PNG, RGB, 1.1 MB | Desktop screenshot |
| `assets/microsoft-store/store-logo-512.png` | 512x512 PNG, RGBA, 3.8 KB | Optional Store logo |

Microsoft Store 至少要求一张 screenshot，建议每个支持设备类型上传至少四张。这里已准备四张 1920x1080 桌面截图。

## 生成来源

- 截图来自 `https://markdownviewer.run/` 生产站。
- 图标来自 `public/markdownviewer-icon-512.png`。
- Google Play feature graphic 由生产站 workspace 截图和现有图标生成。

## 上传顺序建议

1. Google Play：先上传 `app-icon-512.png` 和 `feature-graphic-1024x500.png`，再上传 4 张手机截图。
2. Microsoft Store：上传 4 张 desktop screenshot；如果 Partner Center 没有自动识别包内图标，再上传 `store-logo-512.png`。
