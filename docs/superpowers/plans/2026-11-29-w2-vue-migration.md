# W2 Vue Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `test-driven-development` for each task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrate Workshop 2's `framework`, `evaluate`, and `decision` steps to complete Vue slices while preserving the existing legacy state, AI services, MVO checks, CTAs, case lock, routing, and deletion semantics.

**Architecture:** `useWork2Store` wraps the live legacy `state.work2` object and exposes explicit actions. A single bridge replaces `Work2.render.framework/evaluate/decision` with Vue hosts; complex AI pipelines, Delphi execution, scoring, convergence, matrix painting, and confirmation/undo logic continue to call legacy `Work2` services. The step title, stepper rail, MVO checks, and CTAs remain owned by the legacy shell.

**Tech Stack:** Vue 3 SFC, Pinia, Vitest, `@vue/test-utils`, existing legacy globals, FastAPI-served build, Browser Use.

## Global Constraints

- Legacy `state.work2` remains the persistence source; components never assign `state.work2.*` directly.
- All normal edits go through `useWork2Store` actions; all structural deletes call the existing `Work2.remove*` or `Interaction.removeItem` services.
- Keep `Work2.mvo`, `Work2.steps`, `Work2.renderStep`, `Work2.rerender`, CTAs, URL routing, and case read-only semantics unchanged.
- Reuse `Work2.runFrameworkPipeline`, `Work2.fillMissingCats`, `Work2.runPersonas`, `Work2.converge`, `Work2.aiScore`, `Work2.computeMatrix`, `Work2.matrixCuts`, and `Work2.sanitizeTiers`.
- All native-looking selects use `SelectMenu`; all destructive icon actions use `DeleteBinButton`.
- Soft text inputs use `.sbu-input`/`.sbu-textarea`; buttons use paper/rule secondary, ink primary, warning outline for danger.
- Every interactive control must have a visible hover state. Tabs/density controls must not rely on invisible border colour changes.
- Replacing the complete W2 workshop must not add direct `state.work2` writes to components.
- Do not edit generated `docs/app/`.
- Do not commit the dirty worktree without explicit user approval.

---

### Task 1: Work2 Store and Normalization

**Files:**
- Modify: `web/src/stores/work2.js`
- Test: `web/tests/w2-store.test.js`

**Interfaces:**
- Consumes: `window.Work2.defaultData()`, `window.autosave()`, `window.App.updateSummary()`, `window.__gbw.getState()`
- Produces: `useWork2Store(pinia)` with `data`, `revision`, `hydrate(slice)`, `bumpRevision()`, field actions for candidates/criteria/retained/indicators/scoring/matrix/decision, `hasAnyScore()`, `computeMatrix()`, `matrixCuts()`

- [x] **Step 1: Write failing hydration/normalization tests**

```js
it('hydrates missing W2 containers from the legacy defaults', () => {
  const { store, slice } = hydrateW2({})
  expect(store.data.candidates).toEqual([])
  expect(store.data.delphi.recruitment.perspectives).toEqual([])
  expect(store.data.decision.tier2.marketIds).toEqual([])
  expect(store.data).toBe(slice)
})

it('removes poisoned containers without replacing the live slice', () => {
  const { store, slice } = hydrateW2({ candidates: {}, scoring: [] })
  expect(store.data).toBe(slice)
  expect(Array.isArray(store.data.candidates)).toBe(true)
  expect(store.data.scoring).toEqual({})
})
```

- [x] **Step 2: Run and verify RED**

Run: `cd web && npm test -- tests/w2-store.test.js`

Expected: FAIL because the placeholder store has no normalization/actions.

- [x] **Step 3: Implement the normalized live-slice store**

Use `reactive` for the top-level slice and preserve nested legacy object identity. Defaults come from `window.Work2.defaultData()`, with idempotent nested healing for:

```js
candidates, screening.criteria, retained, attractiveness.categories,
competitiveness.categories, delphi.*, scoring, matrix, decision.*, meta, _pipeDone
```

- [x] **Step 4: Add failing action tests**

```js
it('writes candidate, scoring and decision fields through autosave', () => {
  const { store, slice } = hydrateW2(completeW2())
  store.setCandidateField(0, 'name', '德国')
  store.setScore('m1', 'i1', 'score', '8.5')
  store.setDecisionField('tier1', 'rationale', '供应链与需求都匹配')
  expect(slice.candidates[0].name).toBe('德国')
  expect(slice.scoring.m1.i1.score).toBe(8.5)
  expect(slice.decision.tier1.rationale).toContain('匹配')
  expect(window.autosave).toHaveBeenCalled()
})
```

- [x] **Step 5: Implement minimal actions**

Actions include:

```js
setCandidateField, addCandidate, setCriterionField, addCriterion,
setRetainedField, addRetained, setAxisCategoryField, addAxisCategory,
setIndicatorField, addIndicator, setRecruitmentPerspectives,
setPersonaRating, setDelphiSummary, setScore, setMatrixField,
setDecisionField, setMilestone, addMilestone, removeMilestone,
setObservationMetric, addObservationMetric, removeObservationMetric,
toggleTierMarket, setTier1
```

- [x] **Step 6: Verify store tests**

Run: `cd web && npm test -- tests/w2-store.test.js`

Expected: all store tests PASS.

---

### Task 2: Framework AI Islands

**Files:**
- Create: `web/src/workshops/w2/W2FrameworkAi.vue`
- Create: `web/src/workshops/w2/W2RecruitmentAi.vue`
- Test: `web/tests/w2-framework-ai.test.js`

**Interfaces:**
- Consumes: `Work2.runFrameworkPipeline(button, container, cfg)`, `API.aiCtxBox(config)`, `AiContext.mountSettings()`
- Produces: Vue islands that own Settings mounting and delegate domain work to legacy services

- [x] **Step 1: Write failing tests**

```js
it('mounts Work2 settings once and reuses the captured config on generation', async () => {
  const current = vi.fn(() => ({ sections: ['sbu'], fewShot: null }))
  window.AiContext.mountSettings = vi.fn(() => ({ current }))
  const wrapper = mount(W2FrameworkAi, { global: { plugins: [pinia] } })
  await wrapper.find('.w2-ai-generate').trigger('click')
  expect(window.AiContext.mountSettings).toHaveBeenCalledTimes(1)
  expect(window.Work2.runFrameworkPipeline).toHaveBeenCalledWith(
    wrapper.find('.w2-ai-generate').element,
    expect.any(HTMLElement),
    { sections: ['sbu'], fewShot: null },
  )
})
```

- [x] **Step 2: Run RED**

Run: `cd web && npm test -- tests/w2-framework-ai.test.js`

Expected: FAIL because components do not exist.

- [x] **Step 3: Implement command islands**

`W2FrameworkAi.vue` mounts `AiContext.mountSettings()` once, reuses `handle.current()` on every click, and changes its label to `重新推导评估体系` when `_pipeDone` or `_frameworkGenerated` is non-empty.

`W2RecruitmentAi.vue` creates the same `API.aiCtxBox` prompt shape as legacy `renderDelphi`, calls a store action to replace perspectives, and rerenders `framework`.

- [x] **Step 4: Verify GREEN**

Run: `cd web && npm test -- tests/w2-framework-ai.test.js`

Expected: PASS.

---

### Task 3: Framework Main Vue Slice

**Files:**
- Create: `web/src/workshops/w2/W2FrameworkStep.vue`
- Create: `web/src/workshops/w2/W2DelphiPanel.vue`
- Modify: `web/src/styles/w2.css` (create)
- Test: `web/tests/w2-framework.test.js`

**Interfaces:**
- Consumes: work2 store, `W2FrameworkAi`, `W2RecruitmentAi`, `DeleteBinButton`, legacy removal/Delphi services
- Produces: complete Vue framework DOM with candidate/screening/retained/indicator/Delphi controls

- [x] **Step 1: Write failing render tests**

```js
it('renders three candidate rows, screening and indicator controls', () => {
  hydrateW2(completeW2())
  const wrapper = mount(W2FrameworkStep, { global: { plugins: [pinia] } })
  expect(wrapper.findAll('[data-w2="candidate"]')).toHaveLength(3)
  expect(wrapper.findAll('[data-w2="criterion"]')).toHaveLength(3)
  expect(wrapper.findAll('[data-w2="category"]')).toHaveLength(8)
  expect(wrapper.findAll('[data-w2="indicator"]')).toHaveLength(16)
  expect(wrapper.findAll('.bin-delete').length).toBeGreaterThan(8)
})
```

- [x] **Step 2: Run RED**

Run: `cd web && npm test -- tests/w2-framework.test.js`

Expected: FAIL because `W2FrameworkStep.vue` does not exist.

- [x] **Step 3: Implement the framework form**

Required controls:

- Candidate and screening tables use `.sbu-input`, 32px table bin deletes.
- Retained market cards use soft fields and card-level bin deletes.
- Two indicator axes use semantic cards; category headers expose name/weight; each indicator exposes name, effective weight, high/mid/low rubric textareas and 32px delete.
- Add category/indicator buttons enforce `Work2.MAX_CATS`/`Work2.MAX_INDS`; structural changes dispatch a bubbling `change`.
- `AI 补齐` calls `Work2.fillMissingCats(axis, event.currentTarget, island)`.
- Restore template uses a danger button and calls `Work2.restoreAxisTemplate`.

- [x] **Step 4: Write failing Delphi tests**

```js
it('renders recruitment, persona weighting and convergence states', async () => {
  hydrateW2(completeW2({ delphi: doneDelphi() }))
  const wrapper = mount(W2DelphiPanel, { global: { plugins: [pinia] } })
  expect(wrapper.findAll('[data-w2="delphi-persona"]')).toHaveLength(2)
  expect(wrapper.find('.w2-converge').text()).toContain('AI 收敛')
  await wrapper.find('[data-w2="persona-weight"]').setValue('0.7')
  expect(window.autosave).toHaveBeenCalled()
})
```

- [x] **Step 5: Implement Delphi panel**

Reuse `Work2.runPersonas`, `Work2.restartRecruitment`, and `Work2.converge`. Persona weights and user override remain editable. Running buttons retain `.primary` Runner compatibility.

- [x] **Step 6: Verify GREEN and interaction styles**

Run: `cd web && npm test -- tests/w2-framework.test.js tests/w2-framework-ai.test.js`

Expected: PASS.

---

### Task 4: Evaluate Vue Slice

**Files:**
- Create: `web/src/workshops/w2/W2EvaluateStep.vue`
- Test: `web/tests/w2-evaluate.test.js`

**Interfaces:**
- Consumes: score actions, `SelectMenu`, `Work2.aiScore`, `Work2.hasAnyScore`
- Produces: two axis scoring tables with editable score/evidence/URL

- [x] **Step 1: Write failing table tests**

```js
it('renders every retained market × indicator scoring cell', () => {
  hydrateW2(completeW2())
  const wrapper = mount(W2EvaluateStep, { global: { plugins: [pinia] } })
  expect(wrapper.findAll('[data-w2="score-cell"]')).toHaveLength(48)
  expect(wrapper.findAll('.select-menu')).toHaveLength(1)
})
```

- [x] **Step 2: Run RED**

Run: `cd web && npm test -- tests/w2-evaluate.test.js`

Expected: FAIL because the component does not exist.

- [x] **Step 3: Implement scoring tables and AI bar**

Use `SelectMenu` for `全部市场 / 单个市场`. Score edits clamp to 0–10 and clear the AI mark on manual edit. The existing `Work2.aiScore` service receives the Vue button, settings host, selected scope and current AI config.

- [x] **Step 4: Verify GREEN**

Run: `cd web && npm test -- tests/w2-evaluate.test.js`

Expected: PASS.

---

### Task 5: Decision Matrix and Decision Cards

**Files:**
- Create: `web/src/workshops/w2/W2MatrixChart.vue`
- Create: `web/src/workshops/w2/W2DecisionAi.vue`
- Create: `web/src/workshops/w2/W2DecisionStep.vue`
- Test: `web/tests/w2-decision.test.js`

**Interfaces:**
- Consumes: `Work2.computeMatrix`, `Work2.matrixCuts`, `Work2.quadrant`, `renderMatrix`, store decision actions
- Produces: Vue matrix wrapper, AI decision island and three tier cards

- [x] **Step 1: Write failing decision tests**

```js
it('renders ranking and tier controls from matrix results', () => {
  hydrateW2(completeW2())
  const wrapper = mount(W2DecisionStep, { global: { plugins: [pinia] } })
  expect(wrapper.findAll('[data-w2="ranking-row"]')).toHaveLength(3)
  expect(wrapper.findAll('.select-menu').length).toBeGreaterThanOrEqual(1)
  expect(wrapper.findAll('.w2-check input[type="checkbox"]')).toHaveLength(2)
})
```

- [x] **Step 2: Run RED**

Run: `cd web && npm test -- tests/w2-decision.test.js`

Expected: FAIL because components do not exist.

- [x] **Step 3: Implement matrix and decision cards**

`W2MatrixChart.vue` calls legacy `renderMatrix` after mount and on reactive matrix changes. Decision tier selection uses `SelectMenu`; rationale, resource percentage, milestones, observation metrics and reevaluation triggers write through store actions. Tier 2/3 checkboxes use the W1 blue check-square styling.

- [x] **Step 4: Implement decision AI island**

Create the exact legacy `API.aiCtxBox` configuration through an imperative island. On result, sanitize tier ids with `Work2.sanitizeTiers`, synchronize tier ownership, rerender, and call `App.updateSummary()`.

- [x] **Step 5: Verify GREEN**

Run: `cd web && npm test -- tests/w2-decision.test.js`

Expected: PASS.

---

### Task 6: Bridge, Shell Wiring and Shared Hover Styles

**Files:**
- Create: `web/src/legacy/w2-bridge.js`
- Modify: `web/src/views/ShellView.vue`
- Modify: `web/src/main.js`
- Modify: `web/tests/smoke.test.js`
- Modify: `tests/shell_modules.test.js`
- Test: `web/tests/w2-bridge.test.js`
- Test: `web/tests/hover-contract.test.js`

**Interfaces:**
- Consumes: the three W2 Vue steps and the live work2 store
- Produces: `installW2Bridge()` replacing all three legacy render functions once

- [x] **Step 1: Write failing bridge tests**

```js
it('replaces all three Work2 render functions and mounts the matching component once', () => {
  window.Work2 = { render: { framework: vi.fn(), evaluate: vi.fn(), decision: vi.fn() } }
  installW2Bridge()
  expect(typeof window.Work2.render.framework).toBe('function')
  expect(window.Work2.render.framework).not.toBe(original)
  expect(window.Work2.__w2Vue).toBe(true)
})
```

- [x] **Step 2: Run RED**

Run: `cd web && npm test -- tests/w2-bridge.test.js`

Expected: FAIL because the bridge does not exist.

- [x] **Step 3: Implement the bridge and install it from ShellView**

Use a `WeakMap` keyed by the step section. On each render, unmount the previous app, remove its host, hydrate the work2 store from `window.__gbw.getState().work2`, mount the appropriate Vue component into `.plate`, and keep the existing CTA append flow intact.

- [x] **Step 4: Add CSS hover contract**

`web/src/styles/w2.css` must include visible hover states for:

- axis/density tabs;
- primary/ghost/danger/add/generate buttons;
- check-square labels;
- small and card-level bin deletes;
- AI island generate buttons and CTA-like controls.

- [x] **Step 5: Verify GREEN**

Run: `cd web && npm test -- tests/w2-bridge.test.js tests/hover-contract.test.js tests/smoke.test.js`

Expected: PASS.

---

### Task 7: Full Verification and Browser Acceptance

**Files:**
- Modify: `docs/superpowers/plans/2026-11-28-vue-migration.md`
- Modify: `AGENTS.md`
- Modify: `design.md`

**Steps:**

- [x] Run `cd web && npm test`; expected all Vitest tests pass.
- [x] Run `node scripts/run-tests.js`; expected all legacy/root tests pass.
- [x] Run `cd web && npm run build && npm run verify:build`; expected OK.
- [x] Run `git diff --check`; expected no output.
- [x] In Browser Use, verify `/app/?w=2&s=framework`, `evaluate`, and `decision`.
- [x] Verify editing, adds, deletes, AI configuration mounting, SelectMenu keyboard behavior, case lock, CTA gates, URL refresh and hover states.
- [x] Confirm no temporary snapshots or test data remain.
- [x] Update migration docs with completed W2 items and remaining W3–W5 scope.
