# Tasks

Planned and applied in one session, so no applier was used.

## Rules for whoever applies these tasks

1. Run every command from the root of the worktree, one at a time, and Playwright through the local queue: one run at a time on the machine.
2. Files that change: `src/react.tagify.js`, `src/tagify.js`, `tests/react.spec.js`, `tests/readonly.spec.js`, `tests/support/react/`, `tests/support/fixtures.js`, `package.json`, `pnpm-lock.yaml`, `README.md`, `.agents/skills/tagify-testing/SKILL.md`, `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`, and this change folder.
3. If a command fails or a Verify does not hold, stop and report the task, the command and its output.

## 1. Tests first

- [x] 1.1 Pin `react` and `react-dom` 18.2.0 and write the harness and `tests/react.spec.js`. Verify: on the wrapper before the fix, the tests of the six defects fail in Chromium. (18 of 30 failed, each for its defect. The tests went in with the fix, so no `test.fail` marks were needed.)

## 2. Fix

- [x] 2.1 Fix the six defects in `src/react.tagify.js`. Verify: `tests/react.spec.js` passes in Chromium, Firefox and WebKit. (117 passed, with the tests the review added.)

## 3. Records

- [x] 3.1 Update the README, `decisions.md` and `tagify-testing`. Verify: `openspec validate fix-react-wrapper` exits 0.

## 4. Proof and pull request

- [x] 4.1 **(orchestrator)** Have the diff reviewed with the brief of `tagify-review`, and work in what it finds. (2026-12-25: 11 findings; `design.md`, "Review".)
- [x] 4.2 Run `pnpm run test:fix "#1564" "README: a React component"`. Verify: it prints `The fix is proven`. (2026-12-25: 1,170 passed and 390 skipped in the repeats. The first run of all tests had 5,567 passed and one failure, the Firefox test `#514 in mix mode, typing fires no "change", …`: closing its page timed out. It then passed 40 of 40, and a second run of all tests, resumed with `--from=all`, had 5,568 passed and 132 skipped: "The fix is proven".)
- [x] 4.3 **(orchestrator)** Commit, push, open the pull request into `next`, and report its CI run. (#1616; run 51762225176 green: chromium 1,407 passed, firefox 693 + 711, webkit 689 + 699, dist 1,369, fuzz 5; none flaky.)
- [x] 4.3.1 Fix what the second review found (`design.md`), tests first. Verify: the 12 new tests fail before, and pass after, in the three engines. (With the 4 tests of the review of 4.3.2: 607 passed in `react`, `readonly` and `api`.)
- [x] 4.3.2 Have these changes reviewed, and run `pnpm run test:fix "#1564" "README: a React component"` again. (2026-12-25: reviewed twice, 6 and 3 findings, worked in with 5 more tests; then 1,730 passed and 510 skipped in the repeats, 5,624 passed and 144 skipped in all tests: "The fix is proven".)
- [x] 4.3.3 **(orchestrator)** Push, and report the CI run. (Run 51768609353 green: chromium 1,424 passed, firefox 701 + 720, webkit 697 + 708, dist 1,374, fuzz 5; none flaky.)
- [x] 4.4 **(maintainer)** Confirm the lines for the release notes in `proposal.md`. (2026-12-25: all six.)
- [x] 4.5 **(orchestrator)** Archive this change as the last commit of the pull request, once CI is green. (2026-12-25.)
