# Tasks

## Rules for whoever applies these tasks

1. Run every command from the project root, one at a time and without a pipe. "Exits 0" means the exit code of that command. `R` stands for `openspec/changes/fix-mix-mode-typing/reference`: write the path out.
2. Change files only by applying the patches of `R`, in their order: each one needs those before it. Together they touch `README.md`, `src/tagify.js`, `src/parts/events.js`, `src/parts/dropdown.js`, `src/parts/helpers.js`, `src/parts/defaults.js`, `tests/mix-mode.spec.js`, `tests/dropdown.spec.js`, and the four files of task 6.1. Besides those, edit only this file, to tick a task as soon as its Verify holds.
3. If a command fails or a Verify does not hold, stop: leave the working tree as it is, and report the task number, the command and its complete output.
4. Only one Playwright run at a time on the machine. Write the output of a test run to a file outside the worktree, as `TEST` does, and wait for its exit code. Verify the counts with `grep` in that file.
5. A task marked **(orchestrator)** belongs to the session that hands out this work, one marked **(maintainer)** to the maintainer. An applier never commits or pushes: it stops there and reports.

`TEST <file> <task>` stands for:

```
pnpm exec playwright test <file> --project=chromium --project=firefox --project=webkit --reporter=line > ../fix-mix-mode-typing-<task>.txt
```

and `COUNT <task> <text>` for `grep -c "<text>" ../fix-mix-mode-typing-<task>.txt`, which must print `1`.

The patches remove the five marks together with the defects, so no run reports `Expected to fail, but passed`.

## 0. Starting state

- [x] 0.1 Scenarios first: 120 of them were run on today's code in the three engines before any fix was written. (75 failed, 45 passed. `design.md`, "Evidence".)
- [x] 0.2 An agent that did not write the plan reviewed it and the patches by reading only (2026-12-17). It found 14 things. Changed: Enter keeps doing nothing with `dropdown.enabled: false` (open question 4), Enter resets the count of pattern characters for the new line, and the README row of `pattern`. Described: what a refused tag made by a delimiter does with the text, `selectAll()` with duplicates, the cases that keep `state.tag`, select mode, the manual list. This file: mix-mode runs in groups 3 and 4, the branch, `openspec validate`, and output files. No dry run by a cheaper model.
- [x] 0.2b A pass over the coverage (2026-12-17, the maintainer asked for it) added 16 tests: the characters the default allows, a line start, `@@`, `@issue #fi`, `é@`, `-@`, a `+` pattern, a paste over a selection, a whitelisted value that holds the pattern, the list kept closed after Escape and after a deleted second value, ArrowDown in a list shown again, and `selectAll()` with duplicates. Each failed on today's code or with the fix broken on purpose.
- [x] 0.3 **(maintainer)** Answer the four open questions of `design.md`. The patches hold the recommended answers. (2026-12-17: the four recommendations; `design.md`, "Answers of the maintainer".)
- [x] 0.4 **(orchestrator)** Where an answer differs from the recommendation, change the patches and prove them again, and empty "Open Questions". (No answer differed.)
- [x] 0.5 **(orchestrator)** Create the branch `fix/mix-mode-typing` from `origin/next` with this change folder as its only commit.
- [x] 0.6 Run `git status --short`, then `git diff --name-only origin/next HEAD`. Verify: the first prints nothing but untracked files that were there before, and the second lists only files under `openspec/changes/fix-mix-mode-typing/`.
- [x] 0.7 Run `openspec validate fix-mix-mode-typing`. Verify: it exits 0.
- [x] 0.8 Run `git apply --check R/01-where-a-tag-may-start.patch`. Verify: it exits 0.

## 1. Where a tag may start

- [x] 1.1 Run `git apply R/01-where-a-tag-may-start.patch`. Verify: it exits 0.
- [x] 1.2 Run `TEST tests/mix-mode.spec.js 1.2`. Verify: it exits 0, `COUNT 1.2 "463 passed"` and `COUNT 1.2 "2 skipped"`. (2026-12-17, in the run of each patch in turn on the same patches: 463 passed, 2 skipped.)
- [x] 1.3 **(orchestrator)** Commit `README.md`, `src/` and `tests/` as `fix!: Start a tag in mix mode only where mixTagsAllowedAfter allows it (#1345)`.

## 2. Enter after a typed value

- [x] 2.1 Run `git apply R/02-enter-after-a-typed-value.patch`. Verify: it exits 0.
- [x] 2.2 Run `TEST tests/mix-mode.spec.js 2.2`. Verify: it exits 0, `COUNT 2.2 "526 passed"` and `COUNT 2.2 "2 skipped"`. (2026-12-17, in the run of each patch in turn on the same patches: 526 passed, 2 skipped.)
- [x] 2.3 **(orchestrator)** Commit `src/` and `tests/` as `fix!: Make a line break with Enter in mix mode when no suggestion can be chosen`.

## 3. A list shown again

- [x] 3.1 Run `git apply R/03-list-shown-again.patch`. Verify: it exits 0.
- [x] 3.2 Run `TEST tests/dropdown.spec.js 3.2`. Verify: it exits 0 and `COUNT 3.2 "561 passed"`. (2026-12-17, in the run of each patch in turn on the same patches: 561 passed.)
- [x] 3.3 Run `TEST tests/select-mode.spec.js 3.3`. Verify: it exits 0, `COUNT 3.3 "219 passed"` and `COUNT 3.3 "3 skipped"`. (The first version of this patch failed here.) (2026-12-17, in the run of each patch in turn on the same patches: 219 passed, 3 skipped.)
- [x] 3.4 Run `TEST tests/mix-mode.spec.js 3.4`. Verify: it exits 0 and `COUNT 3.4 "526 passed"`. (2026-12-17, in the run of each patch in turn on the same patches: 526 passed.)
- [x] 3.5 **(orchestrator)** Commit `src/` and `tests/` as `fix: Let a suggestions list that opens right after another one closed be used`.

## 4. `duplicates` and the list

- [x] 4.1 Run `git apply R/04-duplicates-in-the-list.patch`. Verify: it exits 0.
- [x] 4.2 Run `TEST tests/dropdown.spec.js 4.2`. Verify: it exits 0 and `COUNT 4.2 "591 passed"`. (2026-12-17, in the run of each patch in turn on the same patches: 591 passed.)
- [x] 4.3 Run `TEST tests/mix-mode.spec.js 4.3`. Verify: it exits 0 and `COUNT 4.3 "526 passed"`. (2026-12-17, in the run of each patch in turn on the same patches: 526 passed.)
- [x] 4.4 **(orchestrator)** Commit `README.md`, `src/` and `tests/` as `fix!: Offer the values that are tags already with duplicates: true (#366)`.

## 5. A typed delimiter

- [x] 5.1 Run `git apply R/05-typed-delimiter.patch`. Verify: it exits 0.
- [x] 5.2 Run `TEST tests/mix-mode.spec.js 5.2`. Verify: it exits 0, `COUNT 5.2 "535 passed"` and `COUNT 5.2 "2 skipped"`. (2026-12-17, in the run of each patch in turn on the same patches: 535 passed, 2 skipped.)
- [x] 5.3 **(orchestrator)** Commit `src/` and `tests/` as `fix: Put the tag of a typed delimiter in the field in mix mode (#1249)`.

## 6. Records

- [x] 6.1 Run `git apply R/06-records.patch`. Verify: it exits 0, and `git diff --name-only` lists `.agents/skills/tagify-internals/MIX-MODE.md`, `.agents/skills/tagify-internals/SKILL.md`, `.agents/skills/tagify-test-timing/SKILL.md` and `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`, and besides them at most this file.
- [x] 6.2 Run `pnpm run check:tests`. Verify: it exits 0.
- [x] 6.3 **(orchestrator)** Commit them, with the ticks in this file, as `docs: Record the fixes of typing in mix mode`.

## 7. Against everything

The ticks of this group go in with the commit of the archive.

- [x] 7.1 Run `pnpm run test:fix "where a tag may start|Enter after|no longer typed|within 100 ms|#366|#1249|mixTagsAllowedAfter|directly follows a letter"` (about 30 minutes). Verify: it exits 0 and prints `The fix is proven`. Where the `|` makes the shell answer "is not recognized as an internal or external command" (Volta's wrappers on Windows), run `node tests/support/test-fix.mjs` with the same text instead, with the `node.exe` that `volta which node` prints. (2026-12-17, at `8aeefe9d`: 7,280 passed in the repeats, then 4,987 passed and 85 skipped. A first run failed only on 8 Firefox tests that timed out while opening the page, a hung worker; their two files then passed 369 of 369.)
- [x] 7.2 **(orchestrator)** Have the diff reviewed by an agent that did not write it. (2026-12-17, by reading. Fixed: in mix mode without `delimiters`, the text "null" acted as a delimiter, and patch 05 made that tag reach the field; commit `fix: Read no delimiter in mix mode without the delimiters setting`, `reference/07-no-null-delimiter.patch`, with a test that fails on `origin/next` and without the guard. Corrected: two sentences of the records. Described in `design.md`, "Left out": a very fast Enter when the list will not open.)
- [x] 7.3 **(maintainer)** Confirm the release notes in `design.md`. (2026-12-17.)
- [x] 7.4 **(orchestrator)** Push, and open the pull request into `next`, naming #1345 and #1249. Once CI is green, archive this change as the last commit of the same pull request. (2026-12-17: #1594, rebased onto `next` after #1592; CI green, no flaky test.)
