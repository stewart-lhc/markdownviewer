# Full-branch build blocker 修复报告

## 结论

基于 `d16e2817dfac714af2dd717d56879b375d820da2` 完成最小修复。`app/api/import/route.ts` 现在仅导出 Next.js 支持的 `POST` 与 `runtime`；请求解析、大小限制、依赖注入和 handler factory 已原样迁移到 `lib/server/import-route-handler.ts`。最终 full Vitest 与 `next build --webpack` 均为 GREEN。

## TDD 证据

### RED

先只在 `tests/workspace/import-route.test.ts` 增加 route module export keys 必须恰为 `POST`、`runtime` 的回归，然后运行：

```powershell
$env:TEMP='D:\tmp'; $env:TMP='D:\tmp'; .\node_modules\.bin\vitest.cmd run tests/workspace/import-route.test.ts
```

结果：exit 1；13 个测试中仅新增回归失败，12 个既有测试通过。实际额外导出为：

- `createImportPostHandler`
- `maxImportRequestBodyBytes`
- `maxImportSourceBytes`

### GREEN

完成最小 extraction 并更新测试 import 后，使用同一 focused 命令复测：exit 0，1 个测试文件通过，13/13 tests passed。

这 13 个测试继续覆盖成功 payload、blocked URL 隐私、请求体/来源大小上限、JSON media type、异常消息脱敏、429 headers，以及持久化限流不可用时 fail closed 等既有行为。

## 构建期附带修复

首次 Webpack build 已通过生产编译，但 TypeScript 在 `components/share/share-page-content.tsx` 使用 `document.sourceContext` 时发现 legacy URL 返回分支的推断类型没有该可选字段。该问题属于 Issue #7 的 source-context 路径。

最小修复仅为 `lib/share/share-store.ts` 的 `getLegacyUrlDocument` 增加 `SharedDocument | null` 返回类型注解，没有向 legacy payload 添加 `sourceContext`，也没有改变运行时数据形状。相关 focused share suites 为 2 files passed、12/12 tests passed。

## 最终验证

### Full Vitest

```powershell
$env:TEMP='D:\tmp'; $env:TMP='D:\tmp'; .\node_modules\.bin\vitest.cmd run
```

最终状态结果：exit 0，62 files passed，436/436 tests passed，Vitest duration 123.08s。测试 stderr 中仅有 jsdom 已知的 `Not implemented: navigation to another Document` 提示，无失败。

### Next.js Webpack build

```powershell
$env:TEMP='D:\tmp'; $env:TMP='D:\tmp'; .\node_modules\.bin\next.cmd build --webpack
```

结果：exit 0，wall time 216s；production compile、TypeScript、35/35 static pages、page optimization 与 build traces 全部完成，`/api/import` 正常生成动态 route。

### Diff hygiene

```powershell
git diff --check
```

结果：exit 0。

## 变更范围

- `app/api/import/route.ts`：只保留 `runtime` 与 `POST` 导出。
- `lib/server/import-route-handler.ts`：承接原 route 的 parsing、limits、DI、错误与响应逻辑。
- `tests/workspace/import-route.test.ts`：更新 import，并增加精确 route export 回归。
- `lib/share/share-store.ts`：增加 legacy document 的显式返回类型注解，解除 Issue #7 build type blocker。
- `.superpowers/sdd/build-blocker-report.md`：记录验证证据与范围。

未改动其他 Issue #7 行为；未执行 push、PR、merge 或 deploy。

## Concerns / 非目标

- 默认 Turbopack 对本 worktree 外部 `node_modules` Junction 的拒绝是已知环境约束，按 brief 不做源码修复；生产验证明确使用 Webpack。
- Webpack 对 Junction 指向的 `officeparser` / `file-type` 动态依赖给出既有 warning，但不影响 exit 0，不属于本次修复范围。
