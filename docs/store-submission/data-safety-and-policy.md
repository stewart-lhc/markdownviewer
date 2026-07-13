# 隐私、Data Safety 和内容分级草案

这份文件不是法律意见，只是基于当前 Markdownviewer 功能面给 Play Console 和 Partner Center 准备的填写草案。最终提交前需要以实际线上功能、第三方服务配置和发布主体为准。

## 当前产品涉及的数据

| 场景 | 数据类型 | 是否用户主动提供 | 处理方式 |
| --- | --- | --- | --- |
| 粘贴 Markdown | 文档内容 | 是 | 在浏览器中预览；如果用户创建分享链接，会上传并存储 |
| 打开本地 Markdown 文件 | 文件内容 | 是 | 浏览器本地读取；不自动上传 |
| 打开本地文件夹 | 文件名、文件内容 | 是 | 浏览器本地授权读取；保存回磁盘需要用户授权 |
| 远程 URL 导入 | 用户输入的 URL、远程文档内容 | 是 | 服务器请求远程 URL 并返回 Markdown 内容 |
| 文档转 Markdown | 上传文件内容 | 是 | 服务器临时处理并返回 Markdown |
| 分享链接 | Markdown 内容、分享 ID | 是 | 存储到后端，供持有链接的人访问 |
| Waitlist | 邮箱地址、兴趣类型 | 是 | 存储到 waitlist 后端，并发送确认邮件 |
| Analytics | 页面访问和产品事件 | 否，取决于 Cookie/analytics 配置 | 用于理解产品使用情况 |
| 联系支持 | 邮箱地址、邮件正文 | 是 | 用于回复支持、反馈或法律请求 |

## Google Play Data safety 建议

### 是否收集用户数据

建议选择：Yes

原因：产品存在 waitlist 邮箱、analytics、用户主动上传文档转换、远程 URL 导入、分享链接存储等路径。

### 是否共享用户数据

建议谨慎选择：Yes 或按实际第三方配置确认

可能共享对象：

- Google Analytics：analytics 相关事件和设备/标识信息。
- Vercel/hosting provider：请求日志、托管和 serverless 处理。
- Neon/Postgres 或 Vercel Blob：waitlist、分享链接或存储数据。
- Resend：waitlist 确认邮件发送。

如果某个服务在当前生产环境未启用，可以在最终申报时移除。

### 数据类型草案

| Google Play 类型 | 是否建议勾选 | 用途 |
| --- | --- | --- |
| Personal info - Email address | 是 | Waitlist、支持联系、邮件确认 |
| App activity - App interactions | 是 | Analytics、产品功能使用分析 |
| Device or other IDs | 需要按 GA 配置确认 | Analytics 和反滥用/日志 |
| Files and docs | 是 | 用户主动上传转换、本地文件打开、分享链接 |
| User-generated content | 是，如果分享链接存储开启 | 用户主动创建 Markdown 分享链接 |
| Web browsing | 可不勾选，除非 Play 问到用户输入 URL | 远程 URL 导入会处理用户输入的公开 URL |

### 数据用途草案

- App functionality
- Analytics
- Developer communications
- Customer support

### 安全实践

建议填写：

- Data is encrypted in transit: Yes
- Users can request data deletion: Yes，通过 `https://markdownviewer.run/contact` 或支持邮箱
- Data is not sold: Yes

删除请求说明：

```text
Users can request deletion of waitlist records, support messages, or stored share links by contacting support at https://markdownviewer.run/contact or listewart751@gmail.com.
```

## Google Play 其他 App content 建议

| 项目 | 建议 |
| --- | --- |
| App access | No special access required |
| Ads | No，除非加入广告 SDK 或广告位 |
| Target audience | 13+ 或 18+，不要选儿童向 |
| News app | No |
| COVID-19 / health | No |
| Financial features | No |
| Government | No |
| Data safety privacy policy | `https://markdownviewer.run/privacy` |

## 内容分级草案

Markdownviewer 本身是 Productivity / Tools 应用，不主动提供暴力、成人、赌博、药物、金融交易或社交 feed 内容。

需要注意：用户可以输入或分享自己的 Markdown 内容。回答内容分级问卷时建议保持真实：

- 应用没有公开浏览的社交 feed。
- 分享链接是用户主动创建、持有链接访问。
- 应用不面向儿童。
- 应用不提供用户之间的实时聊天、社交匹配或公开社区发现。
- 用户内容可能由用户自己决定，平台不主动策展敏感内容。

如果 Google Play 对用户生成内容继续追问，建议把分享链接说明为 user-provided content by link，而不是开放社区。

## Microsoft Store 年龄分级建议

Microsoft Partner Center 的年龄分级按问卷填写。建议方向：

- No violence
- No sexual content
- No gambling
- No controlled substances
- No unrestricted web browser positioning
- User can enter/import/share their own Markdown content
- No child-directed experience

预期应落在 General audience / Everyone 类别，但最终以 Partner Center 问卷结果为准。

## 隐私政策现有 URL

```text
https://markdownviewer.run/privacy
https://markdownviewer.run/zh-CN/privacy
```

当前隐私页已覆盖本地文件、粘贴 Markdown、远程 URL 导入、文档转换、analytics、公开分享链接和联系方式。

## 需要最终确认的发布决策

1. Google Analytics 是否在 Play 版本继续启用。
2. Play 版本是否允许使用 waitlist 表单。
3. Play 版本是否允许创建公开分享链接。
4. 文档转换上传是否在 Play 版本开放。
5. 数据删除请求是否只用邮箱处理，还是要增加专门的删除请求页面。

如果希望降低 Google Play Data safety 复杂度，可以为 Android TWA 首发版本关闭 waitlist、分享链接和上传转换，只保留本地/粘贴/阅读工作流。但这会改变产品功能，不建议在未明确决策前这么做。

## 官方参考

- `https://support.google.com/googleplay/android-developer/answer/10787469`
- `https://support.google.com/googleplay/android-developer/answer/13393723`
- `https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/pwa/add-and-edit-store-listing-info`
