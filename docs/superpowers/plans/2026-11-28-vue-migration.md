# Vue 增量迁移与「本步流程」左栏

> **Goal:** 用 Vue 3 + Vite 增量替换前端外壳、W1 与 W2，交付步骤卡左侧的「本步流程」stepper；W3–W5 以 Legacy 容器共存，逐坊迁移。
> **决策依据:** [ADR 0001](../../adr/0001-vue-incremental-migration.md)。
> **本文只记录计划，不代表已实施。**

## 不变量

- URL 形态不变：`?w=&s=&case=`（replace、非法参数静默回退、案例深链可刷新）。**M1b 起 Vue Router 独占该 query 的读写**，legacy `App.syncUrl/posFromUrl/restoreFromUrl` 退役；不做 path 路由。M1b 之前仍由 legacy App 单一维护，避免两套位置状态。
- 案例只读锁、AI 三态（初始/生成中/已暂停）、多单元暂停语义、断点续跑、保存/写前对账、schema 迁移幂等不变。
- 未迁坊的直接 `state.workN.*` 写入不得扩散到已迁坊；已迁坊只走 Pinia actions。
- `defaultData` / migrations 在该坊迁移前仍以旧模块为单一来源；迁完后搬进 store，旧模块改为引用或删除。
- A01–A22 与 23 步 smoke 是切换闸门；不为 Vue 迁移降低判据。
- W5 长文档不采用左栏；其 MVO 旧卡是否保留单独决策。

## M0 脚手架

- [x] 新建 `web/`：Vite + Vue 3 + Vue Router + Pinia + Vitest + @vue/test-utils + jsdom；SFC 用 JavaScript。
- [x] Vite `base: '/app/'`；dev proxy 把 `/api`、`/docs`、`/lib`、`/cases`、`/fonts`、`/pics`、`/workshop*.js` 转到 FastAPI。
- [x] `npm run build` 输出 `docs/app/`，产物不入库；FastAPI 新增 `/app` 静态挂载（`html=True`），`/` 暂仍返回旧页；`docs/app/index.html` 缺失时明确回退。
- [x] README 增加开发/构建步骤；现有 `node scripts/run-tests.js` 保持原样，Vitest 单独命令。
- [x] `.gitignore` 忽略 `docs/app/`；`AGENTS.md` 增加迁移期规则：`web/` 是新源码、`docs/app/` 是生成物、已迁坊只走 actions。
- [x] 旧脚本继续以 `<script>` 加载：`/lib/*.js`、`/workshopN.js`、`/cases/bundle.js`；Vue 不打包旧全局模块。（M1a 已接）
- [x] 加一条构建检查（CI 或测试）：`npm run build` 成功、`docs/app/index.html` 存在。

## M1a 外壳桥接（完成）

- [x] Vue `ShellView.vue` 渲染旧壳 markup（`web/src/shell/legacy-shell.html`），挂载后调用 `window.App.init()`；旧 `App` 继续拥有导航/状态。
- [x] 旧页仍是单一来源：`scripts/build-legacy-assets.js` 生成 `docs/legacy-core.js` 与 `web/src/styles/{legacy,workshop5-editorial,interaction}.css`；`npm run build` / `dev` 自动同步。
- [x] 复刻旧 CSS 级联顺序（workshop5-editorial → legacy → interaction）；active tabs/subtabs 与 sticky 偏移恢复。
- [x] 真实浏览器回归：`/app/?w=1..5` 分别渲染 8/3/6/5/1 步，tabs/subtabs 正常，输入后 summary 与脏标记正常；`/` 旧页仍正常。
- [ ] 自动化验收：把上述回归固化为 Playwright smoke（当前是人工浏览器检查）。

## M1b 外壳与兼容层（port）

- [x] 状态引导：`web/src/services/state.js` 提供整份状态访问，`appStore`（meta/settings）+ W1–W5 Pinia store 统一 hydrate；`defaultState` / `mergeWithDefaults` / `SchemaMigrate` 仍由 legacy core 作为单一实现，最终清理 W1 legacy 时再搬移。
- [x] `replaceState(next)` 统一 hydrate 五个 store；`app.js` init/案例/导入/重置、`history.js`、`saveNow` 写前对账均走统一入口。
- [ ] 根 facade：未迁坊访问 `state.workN` 时指向对应 store slice；已迁坊不提供直写分支。
- [x] 外壳：masthead、5 tabs、subtabs、step 容器、滚动定位；**Vue Router 接管 `?w=&s=&case=` 的读写**（router.replace；router.query 变化 → goWork/goStep，goWork/goStep → router.replace），保留 `.is-demo`、`narrow-width-notice`、sticky 导航行为。`renderAll()` 只在整轮渲染结束后发布最终位置，避免中间子步的异步 replace 回调造成位置回弹。
- [x] `App` 迁为 `web/src/services/app.js` + `window.App` 门面：`goWork/goStep/updateSummary/renderSubtabs/renderAll/syncCaseLock/importMd/exportMd/reset/toggleDemo`；W1/W2 已由 Vue 切片驱动，W3–W5 Legacy 容器由门面驱动。**删除 `syncUrl/posFromUrl/restoreFromUrl`**：初始位置解析与后续写回全部交给 router（只保留非法参数回退与案例深链语义）。
- [x] `Runner` 迁为 `web/src/services/runner.js` + `window.Runner` 门面；旧模块 `start/togglePause/abort`、inline progress、五种 opt-in loader 与按钮 DOM 契约保持可用。
- [ ] Runner 按钮态由 Vue 渲染，不再被 innerHTML 改写；这是 M1b 之外的显式遗留项，改动前先迁移 `runner_button.test.js` 的 DOM 断言。
- [x] `History` / `SavePanel` / `DemoMenu` / `Settings` / `ExportMenu` / `Interaction` 暂保留为 legacy 服务，外壳只提供入口。
- [x] 验收：W2–W5 在 Vue 外壳下 23 步 smoke 全绿；案例载入/退出、保存/写前对账、历史加载、Markdown 导出→原样导入、硬刷新恢复逐项回归；tab/subtab/密度 tab、普通/主/警示按钮、40/32px bin、蓝勾、AI 生成与 CTA 的 hover 均真实浏览器复核。

## M2a 本步流程左栏（桥接，完成）

- [x] `StepperRail.vue`：模板视觉、三态、序号、警告/「去填 →」行内例外，盒内只有 stepper。
- [x] `web/src/legacy/stepper-bridge.js`：拦截 W1 的 `UI.mountMvo`，把步卡改成左栏 + 表单两栏；输入/变更后刷新 stepper 并同步步间 CTA。
- [x] 布局：断点 1500；<1500 单栏置顶；≥1500 左栏 sticky，`--stepper-top` 随 masthead/tabs/subtabs 高度重算；宽外壳只作用于有左栏的 active step（W2–W5 保持 1180）。
- [x] 真实浏览器回归：W1 八步各有 rail（4/3/3/3/2/2/2/2 行）；填写后状态与 CTA 同步；demo case 的 analysis 出现警告与跳转；W2 已走其 4/2/4 项 Rail 与 Vue 控件；读屏锁正常。
- [x] W1 原生下拉试点：`SelectMenu.vue` 接管 `select.sbu-select`（阶段/地理）与 `select.persona-gender`；原生 select 隐藏保留，继续触发旧 `onchange`/autosave；已验证阶段/地区选择、国家 chip 刷新、change 冒泡与步进 CTA 同步。
- [ ] 自动化 Playwright smoke（当前为人工浏览器检查）。
- [ ] W1 表单迁成 Vue 后，用 Vue 步骤组件替换 bridge（M2b）。

### StepperRail 规格（已实现）

- 容器：`width: clamp(280px, 24vw, 400px)`；白底；`border-radius: 12px`；`padding: 32px`；`box-shadow: 0 4px 12px rgba(0,0,0,.05)`。
- 列表：40px 圆点、16px 间距、2px 连接线 `#e2e8f0`；最后一项不画线。
- 三态：
  - 已完成：`#0f172a` 实心圆 + 白序号；状态 `#dcfce7` / `#166534`，文案「已完成」。
  - 下一步：`#0f172a` 描边圆 + 深色序号；状态 `#dbeafe` / `#1d4ed8`，文案「下一步」；指第一个未过项。
  - 待完成：`#64748b` 描边圆 + `#64748b` 序号（不用模板的 `#94a3b8`）；状态 `#f1f5f9` / `#64748b`，文案「待完成」。
- 警示项：`#b91c1c` 描边/文字，状态 `#fee2e2` / `#991b1b`，行内「去填 →」。
- 不加勾；无时间行；无 Previous/Next；盒内只有 stepper：无标题、无 0/4 计数、无 note。
- 宽外壳只给有左栏的坊：main 1680 / workshop 1600，subtabs 与 step 卡同宽；Legacy 坊回到 1180。

## M2b W1 整坊（表单迁移）

- [x] `sbu`：完整 Vue 切片——[W1SbuStep.vue](web/src/workshops/w1/W1SbuStep.vue) + Pinia `work1` store（actions/autosave/summary），`Work1.render.sbu` 由 bridge 替换；`window.__gbw` 状态访问器 + `Work1.REGIONS/REGION_COUNTRIES` 出口；组件测试 + store 测试。
- [x] `environment`：完整 Vue 切片——[W1EnvironmentStep.vue](web/src/workshops/w1/W1EnvironmentStep.vue)（PEST / 业务基本情况 / 市场格局 / 竞品对标 / 资源盘点四层，五张语义卡）、[W1SmileCurve.vue](web/src/workshops/w1/W1SmileCurve.vue)（曲线拖拽 + 收口结论）、[W1EnvironmentAiDraft.vue](web/src/workshops/w1/W1EnvironmentAiDraft.vue)（命令式 AI 岛）；store 增加 environment actions（含 legacy 字段迁移、只补空白的 AI 结果、竞品增删与 Interaction 撤销）；[w1-environment-bridge.js](web/src/legacy/w1-environment-bridge.js) 替换 `Work1.render.environment`；组件/store 测试。
- [x] `personas` 画像卡片：完整 Vue 卡片列表——[W1PersonaCard.vue](web/src/workshops/w1/W1PersonaCard.vue)（折叠头部 / 5 星完整度 / 引言 / 展开详情编辑器 / 标签增删）+ [w1-personas-bridge.js](web/src/legacy/w1-personas-bridge.js)（包装 `Work1.render.personas`，覆盖 `Work1.personaCard` 为 `.w1-persona-cell` host，两列错落网格，右列下移 32px，展开跨两列并取消下移）+ [persona-card.css](web/src/styles/persona-card.css)（纸卡、hover mosaic、reduced-motion、响应式、打印）。store 增加 `findPersona/setPersonaField/addPersonaTag/personaTagList`；删除仍走 `Work1.removePersona`、标签撤销仍走 `Interaction.removeItem`。场景矩阵 / AI 生成 / 「+ 添加画像」仍 legacy；场景矩阵控件已用 [scenario-matrix.css](web/src/styles/scenario-matrix.css) 换肤（软输入、蓝勾选框、bin 删除）。画像删除用 DeleteBinButton。组件 + store + bridge 测试。
- [x] `metrics`：完整 Vue 切片——[W1MetricsStep.vue](web/src/workshops/w1/W1MetricsStep.vue)（CBBE 维度卡 + 软输入评分表 + bin 删除 + 健康面板/汇总）、[W1MetricsAiDraft.vue](web/src/workshops/w1/W1MetricsAiDraft.vue)（圆形展开 AI 岛，`_ctx` 复用一个 buildPrompt）、[w1-metrics-bridge.js](web/src/legacy/w1-metrics-bridge.js)（替换 `Work1.render.metrics`）、[metrics-step.css](web/src/styles/metrics-step.css)；store 增加 metrics actions（hydrate 幂等 normalize、字段/计分写回、模板、AI 整组覆盖）。删除仍走 `Work1.removeMetric` 级联服务；结构变更派发冒泡 change 同步 rail/CTA。
- [x] `survey` 整步：完整 Vue 切片——[W1SurveyStep.vue](web/src/workshops/w1/W1SurveyStep.vue)（题目设计器 + [W1SurveyRun.vue](web/src/workshops/w1/W1SurveyRun.vue) 子组件）+ [w1-survey-bridge.js](web/src/legacy/w1-survey-bridge.js)（替换 `Work1.render.survey`）+ [w1-survey-run-bridge.js](web/src/legacy/w1-survey-run-bridge.js)（只包装 `refreshDynamic('survey')` → store revision）。题目卡 Vue + 原生 HTML5 拖拽；删除走 `Work1.removeQuestion`；生成/重建走 legacy 服务；运行管线保持 legacy（Runner/断点/分析）。
- [x] `analysis`：完整 Vue 切片——[W1AnalysisStep.vue](web/src/workshops/w1/W1AnalysisStep.vue) + [W1HundredField.vue](web/src/workshops/w1/W1HundredField.vue) / [W1BarChart.vue](web/src/workshops/w1/W1BarChart.vue)（图表 Vue 重写）+ [W1AnalysisAiDraft.vue](web/src/workshops/w1/W1AnalysisAiDraft.vue)（综合洞察 AI 岛）+ [w1-analysis-bridge.js](web/src/legacy/w1-analysis-bridge.js)；insights 走 store action，开放题 AI 归纳保持 legacy。
- [x] `values`：完整 Vue 切片——[W1ValuesStep.vue](web/src/workshops/w1/W1ValuesStep.vue)（五维 chip 编辑 + 三条主轴/取舍理由）+ [W1ValuesAiDraft.vue](web/src/workshops/w1/W1ValuesAiDraft.vue)（AI 岛 + 5 方块 snake loader）+ [w1-values-bridge.js](web/src/legacy/w1-values-bridge.js)；tags 走 store actions，chip 删除/撤销保持 Interaction。
- [x] `recommendations`：完整 Vue 切片——[W1RecommendationsStep.vue](web/src/workshops/w1/W1RecommendationsStep.vue)（三段 soft textarea + 风险 chip）+ [W1RecommendationsAiDraft.vue](web/src/workshops/w1/W1RecommendationsAiDraft.vue)（AI 岛 + 三球弹跳 loader）+ [w1-recommendations-bridge.js](web/src/legacy/w1-recommendations-bridge.js)；风险删除/撤销保持 Interaction。
- [x] `survey` 题目设计器：已并入 W1SurveyStep；W1 八步全部 Vue 化。
- [ ] `web/src/workshops/w1/` 全部 8 步迁完后删除 `Work1.render.*` 的 legacy 版本。
- [ ] W1 store actions 替代 `state.work1.*` 直写；defaultData/migrations 搬进 store。
- [ ] W1 的 AI 按钮接 Runner store；生成中/暂停/中止/断点续跑与旧行为一致。
- [x] W1 的 `UI.mvoCard` 使用已由 StepperRail bridge 取代（W2–W4 已迁 Vue 并共用 rail；W5 保留旧卡）。
- [ ] 验收：W1 原有 Node 测试逐条对应迁移到 Vitest 或在旧壳复跑；A01–A22 覆盖 W1 的项目全绿；截图对照 1440 / 1512 / 1920。

## M3 切换

- [x] `/` 302 到 `/app/`（保留 query），`/app/` 返回 `docs/app/index.html`；旧单页已删除，不再提供 `/legacy` 双入口。
- [ ] A01–A22 + 23 步 smoke 全绿；`git diff --check`；记录构建命令、回滚步骤与已知限制。
- [x] W1–W5 全部完成 Vue bridge；W3/W4/W5 legacy render/服务只保留给旧路径、导出和测试。

## M4a W2–W4 共享 UI（2026-11-29）

- [x] W2：三步完整 Vue 切片——store actions、framework/evaluate/decision 组件、`w2-bridge`、Vue SelectMenu、矩阵 chart island、Delphi/AI/删除 legacy service、W2 样式与 Vitest；左栏 stepper（4/2/4 项）、URL Router 切换、CTA 与 case lock 保持。
- [x] W3/W4：左栏 stepper 已通过同一 bridge 启用；原生 select 走通用 `enhanceSelects`；`#steps2–#steps4` 的 `.field` 输入模板生效。
- [x] 原生 MVO 卡在 W2–W4 停用，W5 仍保留旧卡（长文档不适用左栏）。
- [x] W3：六步完整 Vue 切片——scenarios/mining/candidates/matrix/proposition/identity 组件与 AI 岛、`work3` store、`w3-bridge`、`renderMatrix`/`renderBarChart`/tags/AI 流水线 legacy service；软输入/蓝勾/SelectMenu/bin 控件统一；URL Router 切换与 case lock 保持。
- [x] W4：五步完整 Vue 切片——route/product/price/place/promotion 组件、共享选择/标签/伙伴/表格/图表/AI 控件、`work4` store、`w4-bridge`；软输入、自定义蓝勾、hover/press、Router 上游跳转、AI loader 与渠道树/treemap/价格/预算图完成真实浏览器验收。
- [x] W5：完整 Vue 长文档——五章组件、`work5` store、`w5-bridge`、contenteditable 正文、上游证据岛、Router 回链、MVO 兼容 host 与 PDF DOM 契约；所有编辑经 store actions，聚合/AI 经 legacy action 封装。

## M4–M7 逐坊迁移（完整 Vue 表单/store 版本）

- [x] W4（2026-11-30）：store actions → Vue 组件 → Vitest/旧 Node 回归 → 真实浏览器验收；bridge 接管 `/app`，legacy render 留给旧路径/测试。
- [x] W5（2026-11-30）：store actions → Vue 组件 → Vitest/旧 Node 回归 → 真实浏览器验收；bridge 接管 `/app`，legacy render/导出服务保留。
- [ ] 每坊迁完更新 `web/src/legacy/` 清单与 `AGENTS.md`。
- [x] W5 最后迁；长文档不采用左栏，旧 MVO 卡保留；润色任务使用已确认的仓鼠滚轮毛玻璃任务条。

## M8 全站换肤（独立项目，不在本轮）

- [ ] 把 editorial 迁到模板视觉：tokens、masthead/tabs/plates/buttons/charts/print；重做对比度与截图验收。
- [ ] 重新评估「本步流程」左栏例外，统一到全站视觉。
- [ ] 本项作为独立计划启动，不与迁移批次混排。

## 风险与待验证

- **PDF/打印**：`ExportMenu.openPrint` 与 `#printRoot` 依赖当前 DOM 结构，Vue 外壳下要重验。
- **案例只读锁**：Vue 组件与 `inert` / CSS 锁的交互；Runner 的 demo 闸门。
- **Legacy 容器**：`App.renderAll` 创建 `.step` 与 Vue 外壳渲染的边界，避免双重渲染。
- **Runner**：旧实现改按钮 `innerHTML`、挂父节点捕获守卫；迁 store 后要保证旧模块调用仍不双重触发。
- **构建产物不入库**：只跑 `python app.py` 的用户需先 `npm run build`；README 与 CI 要写清楚。
- **左栏 active 语义**：「下一步」只是第一个未过项，不代表用户真的在填它；状态文案按此定。
- **W5**：仍用步顶旧 MVO 卡；是否也上左栏留待单独决定。
