# Tasks

Planned and applied by the same session (2026-12-19), so there is no hand-off: the tasks record what was done, in order.

## 0. Starting state

- [x] 0.1 **(maintainer)** Decide the approach. (2026-12-19: cancel stale undo and redo; keep the mark of the line break with its cause named.)
- [x] 0.2 Branch `fix/stale-undo` from `origin/next` (`ca18fefb`).

## 1. Fix

- [x] 1.1 Prove the fix: `reference/01-fix.patch` applied, `pnpm exec playwright test tests/keyboard.spec.js tests/edit-tags.spec.js tests/mix-mode.spec.js -g "[ur][ne]do" --project=chromium --project=firefox --project=webkit --retries=0`: 46 passed, 8 skipped, exit 0. The four tests of the two marks failed before the fix, on CI of #1602 and locally.
- [ ] 1.2 **(orchestrator)** Review of the diff by an agent that did not write it, with the checks and the brief of `tagify-review`; fix every verified finding with a test that goes red without the fix.
- [ ] 1.3 `pnpm run test:fix "after Enter made a tag" "after a suggestion became a tag"`. Verify: it prints `The fix is proven`, and `pnpm run check:tests` counts 2 marks fewer than on `origin/next` (15 there).

## 2. Records

- [ ] 2.1 A row in "Fixed since" of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`.
- [ ] 2.2 `tagify-browser-differences` ("Undo and redo") and `tagify-internals` say what `onBeforeInput` does.
- [ ] 2.3 Search the open issues for undo and redo, and name in the pull request those the fix resolves.

## 3. Pull request

- [ ] 3.1 **(orchestrator)** Open it into `next`, with the release-notes line of `proposal.md`, and read its CI run.
- [ ] 3.2 **(orchestrator)** Archive the change as the last commit, once CI is green.
