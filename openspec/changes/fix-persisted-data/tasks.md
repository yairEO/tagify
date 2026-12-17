# Tasks

## Rules for whoever applies these tasks

1. Run every command from the project root, one at a time and without a pipe. "Exits 0" means the exit code of that command. `R` stands for `openspec/changes/fix-persisted-data/reference`: write the path out.
2. Change files only by applying the patches of `R`, in their order. Together they touch `src/parts/persist.js`, `README.md`, `tests/original-field.spec.js`, `tests/recipes.spec.js` and `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`. Besides those, edit only this file, to tick a task as soon as its Verify holds.
3. If a command fails or a Verify does not hold, stop: leave the working tree as it is, and report the task number, the command and its complete output.
4. Only one Playwright run at a time on the machine. Write the output of a test run to a file outside the worktree, as `TEST` does, and wait for its exit code. Verify the counts with `grep` in that file.
5. A task marked **(orchestrator)** belongs to the session that hands out this work, one marked **(maintainer)** to the maintainer. An applier never commits or pushes: it stops there and reports.

`TEST <task>` stands for:

```
pnpm exec playwright test tests/original-field.spec.js tests/recipes.spec.js --project=chromium --project=firefox --project=webkit --reporter=line > ../fix-persisted-data-<task>.txt
```

and `COUNT <task> <text>` for `grep -c "<text>" ../fix-persisted-data-<task>.txt`, which must print `1`.

The patch removes the six marks together with the defects, so no run reports `Expected to fail, but passed`.

## 0. Starting state

- [x] 0.1 Scenarios first: the 11 added tests and the changed assertion were run on today's code in the three engines before the fix was written, each marked; with the marks removed, each failed for the reason of its mark except the 2 that pin what must stay. (2026-12-17; `design.md`, "Evidence".)
- [x] 0.2 **(maintainer)** Answer the four questions. (2026-12-17: the four recommendations; `design.md`, "Answers of the maintainer".)
- [x] 0.3 **(orchestrator)** Create the branch `fix/persisted-data` from `origin/next` with this change folder as its only commit.
- [ ] 0.4 Run `git status --short`, then `git diff --name-only origin/next HEAD`. Verify: the first prints nothing but this file, and the second lists only files under `openspec/changes/fix-persisted-data/`.
- [ ] 0.5 Run `openspec validate fix-persisted-data`. Verify: it exits 0.
- [ ] 0.6 Run `git apply --check R/01-restore-persisted-data.patch`. Verify: it exits 0.

## 1. Restore persisted data

- [ ] 1.1 Run `git apply R/01-restore-persisted-data.patch`. Verify: it exits 0.
- [ ] 1.2 Run `TEST 1.2`. Verify: it exits 0, and `COUNT 1.2 "failed"` prints `0`.
- [ ] 1.3 Run `git grep -c "test.fail(" -- tests/original-field.spec.js tests/recipes.spec.js`. Verify: it prints `tests/original-field.spec.js:2` and `tests/recipes.spec.js:2`.
- [ ] 1.4 **(orchestrator)** Commit `README.md`, `src/` and `tests/` as `fix!: Restore persisted data again, and remove what Tagify 4 saved (#885)`.

## 2. Records

- [ ] 2.1 Run `git apply R/02-records.patch`. Verify: it exits 0.
- [ ] 2.2 Run `pnpm run check:tests`. Verify: it exits 0.
- [ ] 2.3 **(orchestrator)** Commit `decisions.md` with the ticks in this file as `docs: Record the fix of persisted data`.

## 3. Against everything

The ticks of this group go in with the commit of the archive.

- [ ] 3.1 Run `pnpm run test:fix "with an .id. setting|README: Persisted data"` (about 30 minutes). Verify: it exits 0 and prints `The fix is proven`. Where the `|` makes the shell answer "is not recognized as an internal or external command" (Volta's wrappers on Windows), run `node tests/support/test-fix.mjs` with the same text instead, with the `node.exe` that `volta which node` prints.
- [ ] 3.2 **(orchestrator)** Have the diff reviewed by an agent that did not write it.
- [ ] 3.3 **(maintainer)** Confirm the release notes in `design.md`.
- [ ] 3.4 **(orchestrator)** Push, and open the pull request into `next`. Once CI is green, archive this change as the last commit of the same pull request.
