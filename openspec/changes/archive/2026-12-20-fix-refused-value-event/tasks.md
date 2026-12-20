# Tasks

Planned and applied in one session: the fix is one line, proven before it was planned, so no applier was used.

## Rules for whoever applies these tasks

1. Run every command from the root of the worktree, one at a time and without a pipe, and Playwright through the local queue: one run at a time on the machine.
2. Files that change: `src/tagify.js`, `tests/validation.spec.js`, `README.md`, `.agents/skills/tagify-internals/SKILL.md`, `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`, and this change folder.
3. If a command fails or a Verify does not hold, stop and report the task, the command and its output.

## 0. Starting state

- [x] 0.1 **(maintainer)** Answer the four questions. (2026-12-19: yes to all; `design.md`, "Answers of the maintainer".)
- [x] 0.2 Create the worktree and the branch `fix/refused-value-invalid-event` from `origin/next`. Verify: `git log --oneline origin/next..HEAD` prints nothing.

## 1. Test first

- [x] 1.1 Add the five tests "#1605 with `createInvalidTags: false` … fires "invalid" with its reason, and no tag" to `tests/validation.spec.js`. Verify: in Chromium, without the fix, all five fail with an empty list of events.

## 2. Fix

- [x] 2.1 In `prepareNewTagNode()` of `src/tagify.js`, fire `invalid` with `{data:tagData, message:tagData.__isValid}` where a refused value returns with `createInvalidTags: false`. Verify: `tests/validation.spec.js` passes in Chromium, Firefox and WebKit (321 passed), and the five tests pass 10 times in a row in Chromium.

## 3. Records

- [x] 3.1 Update the README rows of `invalid` and `createInvalidTags`, the sentence of `tagify-internals` on `createInvalidTags: false`, and add the row of "Fixed since" to `decisions.md`. Verify: `git grep -n "no element, no \`invalid\`. The user" .agents` finds nothing.

## 4. Proof and pull request

- [x] 4.1 **(orchestrator)** Have the diff reviewed with the brief of `tagify-review`, and work in what it finds. (2026-12-19: no finding new to this change; recorded in `design.md`, "Review". The five tests were seen red without the fix in Chromium.)
- [x] 4.2 Run `pnpm run test:fix "#1605"`. Verify: it prints `The fix is proven`, and `pnpm run check:tests` counts as many marks as on `origin/next`. (2026-12-19, after the rebase onto `origin/next` at 056deb9e: 200 passed in the repeats; then 5,443 passed and 93 skipped; "The fix is proven"; 12 marks, none removed. Again on 2026-12-20, after the rebase onto `origin/next` at 644da9fa, which changed `src/` (#1609): 200 passed in the repeats; then 5,451 passed and 93 skipped; "The fix is proven"; 10 marks, none removed.)
- [x] 4.3 **(orchestrator)** Commit, push, open the pull request into `next`, and report its CI run. (#1610; run 50600621184 green: chromium 1,368 passed, firefox 673 + 692, webkit 669 + 680, dist 1,369, fuzz 5; none flaky.)
- [x] 4.4 **(orchestrator)** Archive this change as the last commit of the pull request, once CI is green. (2026-12-20.)
