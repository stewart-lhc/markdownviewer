# 开发者发布测量模板

复制一份用于实际发布记录；不要在此文件填写用户内容、用户名、帖子 query、文档标题或自由文本 analytics 值。

## 生产门禁记录

| 字段 | 值 |
| --- | --- |
| Production deploy commit | `pending` |
| Deploy 时间（Asia/Shanghai） | `pending` |
| 验证人 | `pending` |
| #4/#5/#8/#9/#12 closed | `no` |
| Lab/fixture/JSON/screenshot smoke | `pending` |
| GA4 DebugView | `pending` |
| 用户确认的渠道 | `pending` |

## 渠道发布记录

| 渠道 | 状态 | 外部 URL | 发布时间 | `entry_point` | Production smoke | 备注 |
| --- | --- | --- | --- | --- | --- | --- |
| Awesome Markdown Editors | Not started |  |  | `awesome-list` |  |  |
| Show HN | Not started |  |  | `show-hn` |  |  |
| r/opensource | Not started |  |  | `reddit` |  |  |
| Uneed | Not started |  |  | `uneed` |  |  |
| Product Hunt | Not started |  |  | `product-hunt` |  |  |

只记录外部内容的公开 canonical URL，不将 URL写入产品 analytics 事件。

## T+14 漏斗

| 渠道 | Sessions | Activated sessions | Activation rate | Qualified feedback | Editorial citations |
| --- | ---: | ---: | ---: | ---: | ---: |
| Awesome Markdown Editors |  |  |  |  |  |
| Show HN |  |  |  |  |  |
| r/opensource |  |  |  |  |  |
| Uneed |  |  |  |  |  |
| Product Hunt |  |  |  |  |  |

计算：`activation_rate = activated_sessions / sessions`。零 sessions 时留空，不写成 0%。

## 反馈归类

只统计能转化成明确产品决策的反馈数量；用户原文留在原平台，不复制进 analytics 或仓库。

| 类别 | 数量 | 已开 Issue | 结论 |
| --- | ---: | --- | --- |
| 激活路径摩擦 |  |  |  |
| 渲染差异/fixture |  |  |  |
| Import/安全边界 |  |  |  |
| README/信任信息 |  |  |  |
| 非目标需求 |  |  |  |

## 决策

- 复盘日期：`pending`
- 决策：`Continue / Stop / Iterate`
- 证据摘要：`pending`
- 后续 Issue：`pending`
- 下一次允许的外部动作：`none`，直到重新取得用户确认。
