# Tasks

Planned and applied by the same session (2026-12-19), so there is no hand-off: the tasks record what was done, in order.

## 0. Starting state

- [x] 0.1 **(maintainer)** Decide the approach. (2026-12-19: cancel stale undo and redo; keep the mark of the line break with its cause named.)
- [x] 0.2 Branch `fix/stale-undo` from `origin/next` (`ca18fefb`).

## 1. Fix

- [x] 1.1 Prove the fix: `reference/01-fix.patch` applied, `pnpm exec playwright test tests/keyboard.spec.js tests/edit-tags.spec.js tests/mix-mode.spec.js -g "[ur][ne]do" --project=chromium --project=firefox --project=webkit --retries=0`: 46 passed, 8 skipped, exit 0. The four tests of the two marks failed before the fix, on CI of #1602 and locally.
- [x] 1.2 **(orchestrator)** Review of the diff by an agent that did not write it, with the checks and the brief of `tagify-review`; fix every verified finding with a test that goes red without the fix. (2026-12-19. Verified: a class added by a timer counted as a change by Tagify, so undo of text typed right after a chosen suggestion was cancelled; now compared without attributes (`historyContent`), with the test "undo takes back text typed right after a chosen suggestion…", red in the three engines before. Its missing test of typing after a change, "after Enter made a tag, undo takes back the text typed next…", found that WebKit replays a cancelled undo on the next redo (`abcabc`); a cancelled undo now cancels the redos after it. Suspected and not fixed: the stray `<br>` of the kept mark, `design.md`, "Not verified". The undo tests then passed 5 times each in the three engines: 260 passed, 40 skipped.)
- [x] 1.3 `pnpm run test:fix "after Enter made a tag" "after a suggestion became a tag" "undo takes back text typed right after"`. Verify: it prints `The fix is proven`, and `pnpm run check:tests` counts 2 marks fewer than on `origin/next`. (2026-12-19: the titles 20 times in each browser and against the build, 440 passed; then all tests, 5,335 passed, 93 skipped, after a first run that the hibernation of the machine broke in Firefox (7 failures of `dropdown.spec.js`, "the list in special places", a page that could not be opened) was resumed at "all". 13 marks.)
- [x] 1.4 Rebased onto `origin/next` after the change `fix-mix-mode-adding` landed there, which also changes `src/parts/events.js` (2026-12-19; one conflict, the two new rows of "Fixed since" in `decisions.md`, both kept). `pnpm run test:fix` with the same titles on the rebased commit: 10 times in each browser and against the build, 220 passed, 20 skipped; all tests, 5,431 passed, 93 skipped; "The fix is proven". 10 marks, 12 on `origin/next`.

## 2. Records

- [x] 2.1 A row in "Fixed since" of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`.
- [x] 2.2 `tagify-browser-differences` ("Undo and redo") and `tagify-internals` say what `onBeforeInput` does.
- [x] 2.3 Search the open issues for undo and redo, and name in the pull request those the fix resolves. (2026-12-19: one match, #765, asks undo to remove an added tag, which decisions 57 and 58 leave out: not resolved.)

## 3. Pull request

- [x] 3.1 **(orchestrator)** Open it into `next`, with the release-notes line of `proposal.md`, and read its CI run. (2026-12-19: #1609; CI green after the rebase, no flaky test: chromium 1,363 passed, firefox 671 + 689, webkit 667 + 677, dist 1,364, fuzz 5.)
- [x] 3.2 **(orchestrator)** Archive the change as the last commit, once CI is green. (2026-12-19, the last commit of #1609.)
