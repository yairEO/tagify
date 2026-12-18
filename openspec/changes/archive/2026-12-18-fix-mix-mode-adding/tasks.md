# Tasks

## Rules for whoever applies these tasks

1. Run every command from the project root, one at a time and without a pipe. "Exits 0" means the exit code of that command. `R` stands for `openspec/changes/fix-mix-mode-adding/reference`: write the path out.
2. Change files only by applying the patches of `R`, in their order. Together they touch `src/tagify.js`, `src/parts/events.js`, `tests/mix-mode.spec.js`, `tests/events.spec.js`, `tests/recipes.spec.js`, `README.md`, `.agents/skills/tagify-internals/MIX-MODE.md` and `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`. Besides those, edit only this file, to tick a task as soon as its Verify holds.
3. If a command fails or a Verify does not hold, stop: leave the working tree as it is, and report the task number, the command and its complete output.
4. Only one Playwright run at a time on the machine. Write the output of a test run to a file outside the worktree, as `TEST` does, and wait for its exit code. Verify the counts with `grep` in that file.
5. A task marked **(orchestrator)** belongs to the session that hands out this work, one marked **(maintainer)** to the maintainer. An applier never commits or pushes: it stops there and reports.

`TEST <task>` stands for:

```
pnpm exec playwright test tests/mix-mode.spec.js tests/events.spec.js tests/recipes.spec.js tests/api.spec.js --project=chromium --project=firefox --project=webkit --reporter=line > ../fix-mix-mode-adding-<task>.txt
```

and `COUNT <task> <text>` for `grep -c "<text>" ../fix-mix-mode-adding-<task>.txt`, which must print `1`.

Patch 01 removes 10 `test.fail` calls together with the defects, and narrows an eleventh to Chromium, so no run reports `Expected to fail, but passed`.

## 0. Starting state

- [x] 0.1 Scenarios first: the 17 added tests were run on today's code in the three engines before the fix was written. With the marks removed, each failed for the reason of its mark, as did the 5 tests marked before; each part of patch 01 fails a test when it is broken on purpose. (2026-12-17; `design.md`, "Evidence".)
- [x] 0.2 **(maintainer)** Answer the six questions. (2026-12-17: the six recommendations; `design.md`, "Answers of the maintainer".)
- [x] 0.3 **(orchestrator)** Have the plan checked by agents that did not write it: one checks every fact against the code and the patches, and a cheaper model applies tasks 0.5 to 2.2 literally in a throwaway worktree. (2026-12-18. The agent checking the facts stalled and was stopped; the orchestrating session checked them instead: 2 counts were wrong (10 `test.fail` calls removed, not 11; 9 marks left, not 8), the scenario row was named "section 5", one release-notes line claimed too much, and one effect was unstated (`injectAtCaret()` in a focused field); all corrected. A cheaper model applied tasks 0.5 to 2.2 literally: its first run stopped at 1.2 on the wrong count, as rule 3 says; the second held every Verify, with nothing ambiguous beyond `;` between commands.)
- [x] 0.4 **(orchestrator)** Create the branch `fix/mix-mode-adding` from `origin/next` with two commits: `chore: Let test:fix repeat the tests of the title 10 times`, then this change folder with the 17 added tests and the two changed ones of `tests/mix-mode.spec.js` and `tests/events.spec.js`.
- [x] 0.5 Run `git status --short`, then `git diff --name-only origin/next HEAD`. Verify: the first prints nothing, or only this file once a task is ticked; the second lists `.agents/skills/tagify-fix-known-defect/SKILL.md`, `.agents/skills/tagify-testing/SKILL.md`, `README.md`, `tests/events.spec.js`, `tests/mix-mode.spec.js`, `tests/support/test-fix.mjs` and files under `openspec/changes/fix-mix-mode-adding/`, nothing else.
- [x] 0.6 Run `openspec validate fix-mix-mode-adding --strict`. Verify: it exits 0.
- [x] 0.7 Run `git apply --check openspec/changes/fix-mix-mode-adding/reference/01-fix.patch`. Verify: it exits 0.

## 1. The fix

- [x] 1.1 Run `git apply openspec/changes/fix-mix-mode-adding/reference/01-fix.patch`. Verify: it exits 0.
- [x] 1.2 Run `pnpm run check:tests`. Verify: it exits 0 and its last line is `9 marks (test.fail calls) in tests/*.spec.js`.
- [x] 1.3 Run `TEST 1.3` (about 2 minutes). Verify: it exits 0, `COUNT 1.3 "1203 passed"` and `COUNT 1.3 "6 skipped"`.
- [x] 1.4 Run `pnpm test > ../fix-mix-mode-adding-1.4.txt` (about 2 minutes). Verify: it exits 0, and `grep -c "failed" ../fix-mix-mode-adding-1.4.txt` prints `0` (that `grep` exits 1 when it finds nothing: here the printed `0` is the check).
- [x] 1.5 **(orchestrator)** Commit `src/` and `tests/` as `fix!: Add mix-mode tags at the caret or at the end of the text, and fire "add" for each tag`.

## 2. Records

- [x] 2.1 Run `git apply openspec/changes/fix-mix-mode-adding/reference/02-records.patch`. Verify: it exits 0.
- [x] 2.2 Run `pnpm run check:tests`. Verify: it exits 0.
- [x] 2.3 **(orchestrator)** Commit `README.md`, `decisions.md`, `MIX-MODE.md` and the ticks in this file as `docs: Record the fix of adding tags in mix mode`.

## 3. Against everything

The ticks of this group go in with the commit of the archive.

- [x] 3.0 **(orchestrator)** Have the diff reviewed by an agent that did not write it, briefed as `.agents/skills/tagify-review/SKILL.md` says. Fix each finding with a test that fails without its fix, as a new patch in `R`. (2026-12-18: no defect in the code; 5 sentences of the README and the release notes corrected, one test added for the second argument of `insertAfterTag()`, `R/03-review-findings.patch`; the rest in `design.md`, "Left out".)
- [x] 3.1 **(orchestrator)** Prove the fix: `pnpm run test:fix "given as a Node" "at the caret of the focused field" "right after the text of a field that never had the focus" "#709" "replaces the content, and fires no" "of a saved text on" "in a field never focused the tag" "its index and its data" "the tag element and the data of the tag" "of a tag element into a field" "leaves Enter to the program, whose addTags" "inserts the very node"`. The titles match 27 tests per engine. Verify: it exits 0 and prints `The fix is proven`. (2026-12-18 at 53e4f26e, after the review, with 10 repeats: 1,080 passed in the repeats, then 5,339 passed and 85 skipped in the three engines and against the bundle.)
- [x] 3.2 **(maintainer)** Confirm the release notes in `design.md`. (2026-12-18: confirmed as rewritten after a check of every line; the maintainer also asked for a test of `injectAtCaret()` at the caret of a focused field, added after the proof and run 10 times in each engine and against the bundle, `design.md`, "Evidence".)
- [x] 3.3 **(orchestrator)** Push, and open the pull request into `next`. Once CI is green, archive this change as the last commit of the same pull request, in the same round. The archive merges the requirements into the existing `openspec/specs/mix-mode/spec.md`, whose "Purpose" is written already. (2026-12-18: #1601, CI green: chromium 1,338 passed, 18 skipped, 1 flaky, `#563 custom classNames replace the default ones everywhere`, a recurring finding outside this change; firefox 659 + 677 passed; webkit 658 + 670 passed; dist 1,340 passed; fuzz 5 passed.)
