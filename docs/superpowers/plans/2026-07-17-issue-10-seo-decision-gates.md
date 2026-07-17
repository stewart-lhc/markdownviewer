# Issue #10 SEO 决策门与测量修复实施计划

## Task 1：锁定失败测试

文件：

- `tests/seo/seo-landing-routes.test.tsx`
- `tests/seo/seo-discovery.test.tsx`
- `tests/seo/seo-landing-pages.test.ts`

步骤：

1. 参数化覆盖七个 SEO route，在 `<StrictMode>` 中要求各自产生且只产生一个 `landing_view`。
2. 在 `<StrictMode>` 中覆盖首页默认 `HeroImportActions`，要求仍只产生一个首页 view。
3. 断言每个页面有合法、独立维护的 `lastModified`。
4. 更新 sitemap 契约，要求 SEO entry 使用页面日期，不再随未来的 `productUpdates[0].date` 漂移。
5. 运行 focused tests，确认新增断言先失败。

## Task 2：统一七页 landing_view

文件：

- 新增 `components/seo/seo-landing-analytics.tsx`
- 修改 `components/seo/seo-landing-page.tsx`
- 修改 `components/landing/hero-import-actions.tsx`

步骤：

1. 新增只负责页面 view 的客户端组件，并用 `useRef` 防止 StrictMode effect 重放双计。
2. 在共享 SEO 模板中统一挂载。
3. 给 `HeroImportActions` 增加默认开启的 `trackLandingView`，同时加入同样的幂等门；README SEO 页传 `false`。
4. 保持所有 CTA 的 `entry_point`、`source_selected` 和 `import_success` 不变。
5. 运行 route 与 analytics focused tests。

## Task 3：修正 SEO sitemap freshness

文件：

- 修改 `lib/seo/landing-pages.ts`
- 修改 `app/sitemap.ts`

步骤：

1. 为数据类型和七页定义增加固定 `lastModified: "2026-07-16"`；后续页面独立修改时再单独推进日期。
2. sitemap 的 SEO entries 使用 `new Date(page.lastModified + "T00:00:00.000Z")`。
3. 不改其他 sitemap entry 的策略。
4. 运行 SEO focused tests。

## Task 4：验证与交付

1. 运行 SEO/analytics focused tests。
2. 运行完整 Vitest。
3. 运行 `next build --webpack`。
4. 运行 `git diff --check` 与 clean-status 检查。
5. 提交流量专家/代码 reviewer 复核。
6. 推送堆叠分支，以 `codex/issue-9-github-trust-cleanup` 为 base 创建 Draft PR。
7. 更新 Issues #3/#10 的证据与进度；不关闭 #10，不合并、不部署。
