# Vue 增量迁移：外壳先行、按坊切换、Pinia 分坊 store

- **Status**: accepted (2026-11-28)

前端约 1.5 万行原生 JS（`docs/lib/` 5120 行、`workshopN.js` 9840 行、HTML 内联脚本约 690 行），70+ 个 Node 测试直接按全局注入运行，README 把「无框架、无构建」写进架构。用户要求把「本步流程」最小可交付清单移到步骤卡左侧，并决定借此迁移到 Vue 3 + Vite + SFC。

## Decision

1. **增量迁移，按坊切换**：先建 Vue 外壳（masthead / tabs / subtabs / step 容器 / 本步流程左栏），W1 全部 8 步一次迁完；W2–W5 以 Legacy 容器共存。W1 验收（A01–A22 + 23 步 smoke）通过后 `/` 切新外壳，旧页保留 `/legacy` 回滚；之后每迁一坊删一个 Legacy 容器。
2. **工程**：`web/` 放 Vite + Vue 3 SFC（JavaScript），构建到 `docs/app/`；产物不入库，`npm run build` 后运行，FastAPI 检测不到产物时回退旧页。
3. **状态**：Pinia 按坊拆 store，meta/settings 单独 appStore；已迁坊的旧代码改调 actions，未迁坊暂走根 facade；约 9 处整份 `state = …` 收口到 `replaceState()`。`defaultData` / migrations 在该坊迁移前仍以旧模块为单一来源。
4. **路由**：URL 形态不变（`?w=&s=&case=`、非法参数静默回退、案例深链）。**M1b 起 Vue Router 独占该 query 的读写**：用户切换工作坊/步骤与上游回链用 `router.push` 新增浏览器历史；启动规范化、非法参数纠偏和对账用 `router.replace`。legacy `App.syncUrl/posFromUrl/restoreFromUrl` 届时退役，不再保留两套位置同步。
5. **旧控制层**：`App` 与 `Runner` 迁成 Vue services / Pinia store，保留 `window.App` / `window.Runner` 兼容门面。
6. **测试**：新增 Vitest + @vue/test-utils + jsdom 覆盖新组件、store、兼容桥；旧 Node 测试保留并随坊迁移。
7. **视觉**：迁移期其余页面保持 editorial（`design.md`）；「本步流程」左栏按模板视觉（12px 圆角、阴影、slate/绿/蓝、400px 上限）作为 scoped 例外。全站换肤到模板视觉列为迁移完成后的独立项目。

## Consequences

- 迁移期双范式并存：外壳与 W1 是 Vue，W2–W5 仍是 imperative JS；门面与 Legacy 容器的行为必须逐项验收。
- 新增 Node/npm 构建链与 Vitest；「clone 后 `python app.py` 即跑」变成先 `npm run build`。
- 每迁一坊才能删一处 facade 分支；未迁坊的直接 `state` 写入不能扩散到已迁坊。
- 左栏与全站 editorial 视觉在换肤前不一致，这是有意的临时状态，不是遗漏。
- W5 是长文档单步，不采用左栏；其 MVO 仍用旧卡，是否改留待单独决定。

## Implementation update (2026-11-30)

W1–W5 的 `/app` 渲染已全部切到 Vue 切片。W3/W4/W5 的 legacy renderer 与领域服务仍保留给旧路径、PDF/导出和无浏览器 Node 回归；W5 继续使用长文档布局与旧 MVO 卡，不套用 W1–W4 左栏。W5 的润色任务使用专用仓鼠滚轮毛玻璃任务条，其他 AI 操作沿用共享小型 loader。

## Considered alternatives

- **保留原生 JS，仅用 CSS grid 实现左栏**：最小改动，但用户明确要求迁移 Vue，放弃。
- **Vue 全局版、无构建**：保留无构建架构，但用户选择 Vite + SFC，放弃。
- **全量一次迁移**：回归面最大，放弃。
- **只迁步骤内容区、外壳继续 legacy**：左栏受旧步卡结构制约，外壳迁移要另开一轮，放弃。
- **Vue Router + path（/w/1/s/sbu）**：破坏 BIZ14 的 URL 契约与旧链接，放弃。
- **迁移期不写设计例外，左栏沿用 editorial**：用户要求模板视觉，记为 scoped 例外。
