# No-context Gate and W4 Scaffold Follow-ups

Source handoff: `/tmp/handoff-brand-building-2026-12-01.md` (transient). This file keeps the implementation order inside the repository.

## Completed

- [x] Task 5: W4 example/scaffold pollution stopped at the source.
  - W4 no longer auto-fills price context scaffolds.
  - `Work4.migrateClearScaffolds` clears only exact legacy template fields.
  - `Work5.effectivePlaceStructure()` ignores the exact W4 seed structure.
  - `Work5.migrateClearImportedScaffolds` clears exact old derived W5 text and default-only market scope.
  - Regression: `tests/work4_scaffold_pollution.test.js`.
- [x] Task 2: prompt metadata gate.
  - `AiContext.buildPromptCore()` attaches non-enumerable `messages.__aiNeeds()`.
  - `API.aiButton`, `API.aiPipeline`, `API.call`, and `API.callJson` read message/function metadata.
  - Regression: `tests/ai_no_context_gate.test.js`, `tests/ai_context.test.js`.
- [x] Task 4: isolated startup fallback.
  - `apiUrl()` and `Backend.base()` prefer the current loopback `location.origin` before state/config exist.
  - Regression: `tests/security_frontend.test.js`, `tests/backend.test.js`.
- [x] W2 Delphi persona dependency gate.
  - `Work2.runPersonas` preflights `sbu + environment + competitors + personas + indicators`.
  - Each raw persona message is tagged through `AiContext.tagMessages()`.
  - Regression: `tests/work2_persona_no_context.test.js`.
- [x] W2 remaining prompt-based entries.
  - Delphi convergence and market scoring already use `AiContext.buildPrompt`, so message-level `__aiNeeds` now gates them without per-call duplication.
- [x] W3 simulated corpus gate.
  - Defaults to `sbu + personas + scenarios + valueFramework`, follows the live “消息设置” sections, and preflights before Runner.
  - Manual mode remains ungated; LDA keeps `collectDocs().length >= 3`.
  - Regression: `tests/work3_simulated_corpus.test.js`.

## Awaiting User Decisions

Task 3 requires one dependency declaration per remaining AI button; the handoff explicitly forbids guessing these.

### W2
- No remaining no-context dependency decision.

### W3

- LDA topic modeling remains parameter/corpus-driven and does not use the upstream context gate.
- [x] AI pain map, migration path, proposition/positioning, and identity/Slogan use `AiContext.buildPrompt`; message metadata now gates them automatically.
- [x] AI candidate scoring now uses `sbu + personas + painMap + scenarios`, preflights before Runner, and tags each raw scoring message.
  - Regression: `tests/work3_scoring_no_context.test.js`.

### W4

- `web/src/workshops/w4/W4AiDraft.vue:129` and `W4PolicyAi.vue:81` use `AiContext.buildPrompt`; their message metadata is covered automatically.
- [x] `Work4.AI_PROMPT_NEEDS` is the shared per-P dependency table for legacy and Vue drafts.
- [x] Legacy `docs/workshop4.js:682` runAiDraft preflights before AIButton and tags its raw message.
  - Regression: `tests/work4_drafts_no_context.test.js`.

Simulated corpus now follows the confirmed upstream-section rule. LDA remains governed by corpus count and run parameters.

## Verification Baseline

- Root: `node scripts/run-tests.js` -> `123 passed, 0 failed`.
- Web: `cd web && npm test -- --run` -> `305 passed`.
- Build: `npm run build && npm run verify:build` -> pass.
- Security: `server/.venv/bin/python server/test_security.py` -> `78 passed`.
