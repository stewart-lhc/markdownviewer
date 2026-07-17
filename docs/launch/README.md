# Markdownviewer 开发者发布 Runbook

最后核验：2026-07-17。负责人：项目维护者。状态：**Blocked / 仅准备，不得对外发布**。

本 runbook 把 Issue #13 约束成一次可归因、可停止、由人确认的开发者发布。它不授权 agent 创建外部帖子、产品档案、第三方 PR、账号或投票请求。

## 1. 当前结论

渠道顺序：

1. Awesome Markdown Editors：依赖清零后先提交一次 `UPCOMING.md` PR。
2. Show HN：产品与 Compatibility Lab 生产 smoke 通过后，由维护者亲自写并提交。
3. r/opensource：只有账号历史和当天规则允许时，维护者围绕公开 fixture 亲自写一篇研究型帖子。
4. Uneed：核对已有 `Launching Soon` 状态后，只完成一次免费档案。
5. Product Hunt：低于前三项；真人账号和素材齐全时完成一次档案。

明确跳过：

- r/ClaudeCode：当前产品不是 Claude Code workflow、agent、MCP 或教程，受众匹配不足。
- r/Markdown：禁止 self-promotion。
- r/SideProject：目标用户密度低，不占用本轮发布精力。
- AlternativeTo：本轮不提交。
- DevHunt：不购买发布或目录推广。

机器可读决策、规则来源和素材文件见 [developer-launch-kit.json](developer-launch-kit.json)。

## 2. 硬门与合并顺序

以下条件全部满足前，`externalPublishing.status` 保持 `blocked`：

- [ ] #4 可信激活事件已合并、部署，GA4 DebugView 和 custom dimensions 已核验。
- [ ] #5 Import 安全已合并、部署，生产数据库、secret、client identity 与 fail-closed 已核验。
- [ ] #8 Share 安全已合并、部署，匿名 share `noindex`、容量、限流和删除边界已核验。
- [ ] #9 GitHub 信任面已合并，README 的 backlink/anchor solicitation 已移除，真实安全联系边界已落地。
- [ ] #12 已在 #9 之后重放并重新 whole review，Compatibility Lab 已合并、部署。
- [ ] 无登录窗口可打开产品、Lab、fixture、结果 JSON、截图和 GitHub 源码。
- [ ] sitemap、canonical、生产 analytics 与当前 commit 一致。
- [ ] 用户对**具体渠道和最终文本**给出人工确认。

推荐合并/部署顺序：`#4 → #5 → #8 → #9 → 将 #12 rebase 到 #9 后复验 → #13`。Draft PR、测试通过或本地截图都不等于生产门禁完成。

## 3. 发布前规则复核

发布当天逐个打开 `developer-launch-kit.json` 中的 `ruleSource`，更新 `ruleCheckedAt`，并检查：

- Show HN 标题格式、可直接试用、账号行为和禁止拉票规则。
- r/opensource 的 Promotional flair、自有内容比例、AI-generated content 和账号历史要求。
- Awesome 仓库是否仍要求 2026 新工具先进入 `UPCOMING.md`。
- Uneed 是否已有产品档案、免费队列规则和字段要求。
- Product Hunt 真人个人账号、账号年龄、重复 launch、素材和社区规则。

任何规则页面不可访问、表述不清或与本 runbook 冲突时，暂停该渠道，不根据旧截图猜测。

## 4. 允许与禁止的产品声明

生产 smoke 后可以陈述：

- Markdownviewer 免费、MIT 开源，产品无需注册即可试用。
- Fixture v1.0.0 为 MIT 许可，包含 12 个稳定 case、原始文件和机器可读 expected results。
- Lab 对固定输入 hash 和三个具名环境提供逐 case、日期化、可复核记录。
- Lab 不计算 score 或 ranking，也没有隐藏测试输入。
- GitHub Web 结果是 2026-07-17 的人工观察，`commonmark.js` 固定为 `0.31.2`，Markdownviewer 记录绑定具体 renderer commit。

禁止陈述：

- “最兼容”、优于 GitHub/CommonMark、通过率、完整 CommonMark/GFM conformance 或任何排名。
- 完整 Mermaid parser 兼容性；自动化证据只覆盖 render callback 边界。
- GitHub Web 结果永久稳定。
- 未完成生产 smoke 时声称 Lab、事件、安全防护或 share 行为已经上线。
- “immutable evidence”。准确说法是 commit-pinned inputs、append-only observation record 和日期化 hosted-renderer observation。
- 匿名 share 可抓取、PVR 已启用、安全邮箱存在，除非生产事实当天可验证。

## 5. Canonical 发布 URL

只允许以下固定低基数来源，不添加 subreddit、帖子 ID、用户名、referrer、完整来源 URL 或用户内容：

| 渠道 | URL |
| --- | --- |
| Awesome | `https://markdownviewer.run/?entry=awesome-list&utm_source=github&utm_medium=referral&utm_campaign=awesome_markdown` |
| Show HN | `https://markdownviewer.run/?entry=show-hn&utm_source=hacker_news&utm_medium=community&utm_campaign=developer_launch` |
| r/opensource | `https://markdownviewer.run/compatibility/markdown-rendering?entry=reddit&utm_source=reddit&utm_medium=community&utm_campaign=compatibility_lab_launch` |
| Uneed | `https://markdownviewer.run/?entry=uneed&utm_source=uneed&utm_medium=launch_platform&utm_campaign=developer_launch` |
| Product Hunt | `https://markdownviewer.run/?entry=product-hunt&utm_source=product_hunt&utm_medium=launch_platform&utm_campaign=developer_launch` |

UTM 用于 GA4 acquisition；固定 `entry` 用于产品事件从 landing/Lab 贯穿 Workspace、activation 和 successful job。`page` 继续记录实际页面，不能写入渠道名。

已知测量限制：静态页面初始 HTML 使用页面 fallback，client hydration 后才从 query 更新链接。所有已接管的点击、文件/粘贴动作和 URL 提交都会在 action 时重新解析 query；但用户若在 JavaScript 接管前立即打开静态链接，产品事件可能回退为 `home` 或 `compatibility-lab`。GA4 的 session UTM 仍保留。T+14 复盘应同时监控发布 session 中页面 fallback 的比例，不为消除这个极短窗口把首页改成动态渲染。

## 6. 人工发布协议

- Awesome、Uneed 和 Product Hunt 的结构化字段可从 `copy/` 草案开始逐项核对。
- Show HN 与 r/opensource 文件只是事实 brief，维护者必须从空白开始亲自写作；不得直接粘贴，也不得让 agent 润色最终正文。
- Product Hunt 的 maker comment 同样由维护者本人写。
- 不请求点赞、评论或投票，不互投，不群发，不让朋友发布助推评论。
- 发布者需要在发布后的半天内在线回答技术问题；不能做到时改期。
- 每次只执行一个外部动作，记录 URL 和时间后再进入下一渠道。

## 7. 生产与事件验收

每个渠道发布前：

1. 在无痕窗口打开 canonical URL，确认 200、canonical 正确、主操作可用。
2. 完成一次非空 File/Paste 或远程导入，确认 `entry_point` 从 landing/Lab 到 Workspace 不丢失。
3. 在 GA4 DebugView 检查 `landing_view` 或 `compatibility_lab_view`、`source_selected`、`import_success`、`activation_completed`；事件不得包含正文、文件名、share id 或完整 URL。
4. 确认自然访问回退到 `home` 或 `compatibility-lab`，未知 `entry` 被丢弃。
5. 将 deploy commit、验证人、时间和结果写入 [measurement-template.md](measurement-template.md) 的发布记录。

## 8. 停发和回滚

出现以下任一情况立即停止后续渠道：

- production 5xx、导入或 share 安全边界异常；
- Lab fixture、JSON、截图或源码链接不一致；
- 事件重复、来源丢失或上传高基数字段；
- 社区规则变化、帖子被删或 moderator 要求停止；
- 文案出现未验证的安全、隐私、兼容性或排名声明。

停止后保留原始分析数据，记录异常窗口；撤回尚未发布的草案。产品故障按对应 Issue 回滚，社区内容按平台要求编辑或删除。修复、重新 production smoke 并再次取得用户确认前，不恢复发布。

## 9. T+14 决策

发布后第 14 天只依据 sessions、activated sessions、activation rate、qualified feedback 和 editorial citations 做 `Continue`、`Stop` 或 `Iterate`。Votes、DR、目录数量和未激活访问不作为成功标准。

- `Continue`：渠道带来真实激活和可行动反馈，且没有规则/品牌风险。
- `Stop`：只有浅层访问或推广者互访，或维护成本高于价值。
- `Iterate`：受众有效，但落地页、叙事或激活路径存在可修复摩擦；先开产品 Issue，再决定是否做下一次分发。
