# Tasks

## Rules for whoever applies these tasks

1. Run every command from the project root, one at a time and without a pipe. "Exits 0" means the exit code of that command. `R` stands for `openspec/changes/fix-readonly-and-disabled/reference`: write the path out.
2. Change files only by applying the patches of `R`, in their order. Together they touch `src/tagify.js`, `src/parts/templates.js`, `tests/readonly.spec.js`, `README.md` and `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`. Besides those, edit only this file, to tick a task as soon as its Verify holds.
3. If a command fails or a Verify does not hold, stop: leave the working tree as it is, and report the task number, the command and its complete output.
4. Only one Playwright run at a time on the machine. Write the output of a test run to a file outside the worktree, as `TEST` does, and wait for its exit code. Verify the counts with `grep` in that file.
5. A task marked **(orchestrator)** belongs to the session that hands out this work, one marked **(maintainer)** to the maintainer. An applier never commits or pushes: it stops there and reports.

`TEST <task>` stands for:

```
pnpm exec playwright test tests/readonly.spec.js --project=chromium --project=firefox --project=webkit --reporter=line > ../fix-readonly-and-disabled-<task>.txt
```

and `COUNT <task> <text>` for `grep -c "<text>" ../fix-readonly-and-disabled-<task>.txt`, which must print `1`.

Patch 01 removes the 21 marks together with the defects, so no run reports `Expected to fail, but passed`.

## 0. Starting state

- [x] 0.1 Scenarios first: the 32 added tests were run on today's code before the fix was written in the three engines. With the marks removed, each of the 31 marked failed for the reason of its mark, as did the 7 marked before; the other one passes today and failed on the first patch, without its guard. (2026-12-17; `design.md`, "Evidence".)
- [x] 0.2 **(maintainer)** Answer the four questions. (2026-12-17: the four recommendations; `design.md`, "Answers of the maintainer".)
- [x] 0.3 **(orchestrator)** Have the plan checked by agents that did not write it. (2026-12-17. One checked every fact against the code and the patches: 8 facts corrected, among them the counts of marks, the mix-mode case of Tab, and what `binding` leaves bound; 4 effects of patch 01 the design did not state, of which 2 were defects, fixed with a test each, `design.md` section 2, "Two guards". A cheaper model applied tasks 0.5 to 2.2 literally: every Verify held, and 3 wordings it had to interpret were made exact.)
- [x] 0.4 **(orchestrator)** Create the branch `fix/readonly-and-disabled` from `origin/next` with one commit: this change folder and the 32 added tests of `tests/readonly.spec.js`.
- [x] 0.5 Run `git status --short`, then `git diff --name-only origin/next HEAD`. Verify: the first prints nothing, or only this file once a task is ticked, and the second lists `tests/readonly.spec.js` and files under `openspec/changes/fix-readonly-and-disabled/`, nothing else.
- [x] 0.6 Run `openspec validate fix-readonly-and-disabled`. Verify: it exits 0.
- [x] 0.7 Run `git apply --check R/01-fix.patch`. Verify: it exits 0.

## 1. The fix

- [x] 1.1 Run `git apply R/01-fix.patch`. Verify: it exits 0.
- [x] 1.2 Run `git grep -c "test.fail(" -- tests/readonly.spec.js`. Verify: it prints nothing and exits 1.
- [x] 1.3 Run `TEST 1.3` (about 1 minute). Verify: it exits 0, `COUNT 1.3 "245 passed"` and `COUNT 1.3 "4 skipped"`.
- [x] 1.4 Run `pnpm test > ../fix-readonly-and-disabled-1.4.txt` (about 2 minutes). Verify: it exits 0, and `grep -c "failed" ../fix-readonly-and-disabled-1.4.txt` prints `0` (that `grep` exits 1 when it finds nothing: here the printed `0` is the check).
- [x] 1.5 **(orchestrator)** Commit `src/` and `tests/` as `fix!: Give back what a lock took when a field is unlocked, and lock select-mode values (#1498)`.

## 2. Records

- [x] 2.1 Run `git apply R/02-records.patch`. Verify: it exits 0.
- [x] 2.2 Run `pnpm run check:tests`. Verify: it exits 0.
- [x] 2.3 **(orchestrator)** Commit `README.md`, `decisions.md` and the ticks in this file as `docs: Record the fix of read-only and disabled fields`.

## 3. Against everything

The ticks of this group go in with the commit of the archive.

- [x] 3.0 **(orchestrator)** Have the diff reviewed by an agent that did not write it, briefed as `.agents/skills/tagify-review/SKILL.md` says. Fix each finding with a test that fails without its fix, as a new patch in `R`. (2026-12-17: 1 defect, a README sentence, and 2 parts of the fix no test pinned; `R/03-review-findings.patch`, 3 tests, each red with its own part broken; `design.md`, "Evidence". Commit `fix: Unlock a field whose userInput is not a boolean, and pin the rest of the fix`.)
- [x] 3.1 **(orchestrator)** Prove the fix with `test:fix` and the title `#1454|#1221|#1443|#1498|setDisabled\(true\) cannot be focused|field with the .disabled. attribute|attribute is skipped by|the setting .required: true.|unlocking gives back|both read-only and disabled|a select field locked after`, which matches 44 tests (about 20 minutes with 10 repeats). Volta's wrappers on Windows break on the `|`: run `node tests/support/test-fix.mjs` with that title, with the `node.exe` that `volta which node` prints. Verify: it exits 0 and prints `The fix is proven`. (2026-12-17 at `a662fbbd`, with 10 repeats instead of 20, as the maintainer chose: 1,760 passed in the repeats, then 5,267 passed and 85 skipped. A first run, started before the review, was stopped in its repeats when the review's fixes changed `src/`.)
- [x] 3.2 **(maintainer)** Confirm the release notes in `design.md`. (2026-12-17: confirmed as rewritten after a check, which added the line about `tagify.userInput` and narrowed the line about Tab.)
- [x] 3.3 **(orchestrator)** Push, and open the pull request into `next`. Once CI is green, archive this change as the last commit of the same pull request, and fill in the "Purpose" of `openspec/specs/readonly-and-disabled/spec.md`. (2026-12-17: #1598, CI green with no flaky test. The maintainer merged it before the archive, which followed in the next pull request.)
