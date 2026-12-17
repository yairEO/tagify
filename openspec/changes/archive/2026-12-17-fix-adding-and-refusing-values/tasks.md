# Tasks

## Rules for whoever applies these tasks

1. Run every command from the project root, one at a time and without a pipe. "Exits 0" means the exit code of that command. `R` stands for `openspec/changes/fix-adding-and-refusing-values/reference`: write the path out.
2. Change files only by applying the patches of `R`, in their order: each one needs those before it. Together they touch `src/tagify.js`, `src/parts/events.js`, `src/parts/helpers.js`, `tests/validation.spec.js`, `tests/paste.spec.js`, `tests/add-tags.spec.js`, and the two files of task 6.1. Besides those, edit only this file, to tick a task as soon as its Verify holds.
3. If a command fails or a Verify does not hold, stop: leave the working tree as it is, and report the task number, the command and its complete output.
4. Only one Playwright run at a time on the machine. Run a test command in the background and wait for its exit code.
5. A task marked **(orchestrator)** belongs to the session that hands out this work. An applier never commits or pushes: it stops there and reports.

`TEST <file>` stands for:

```
pnpm exec playwright test <file> -g "#1562" --project=chromium --project=firefox --project=webkit --reporter=line
```

## 0. Starting state

Groups 0 to 6 were applied on 2026-12-17 by the session that planned the change, one commit per patch. The tests of all five patches ran together (63 passed in the three engines), on code that `git diff` showed equal to the commits.

- [x] 0.0 The plan was checked by an agent that did not write it, by reading only (2026-12-16). It found that patch 02 made `new Tagify()` throw with `delimiters: '+'` on a field with a value: fixed, with a test that fails on the first version. It also found 7 wrong or too wide statements in the proposal, the design and the specs: corrected. No dry run by a cheaper model: the patches were applied in order by the session that planned it.

- [x] 0.1 Run `git status --short`, then `git diff --name-only origin/next HEAD`. Verify: the first prints nothing but untracked files that were there before, and the second lists only files under `openspec/changes/fix-adding-and-refusing-values/`.
- [x] 0.2 Run `git apply --check R/01-typed-delimiter.patch`. Verify: it exits 0.
- [x] 0.0b A last review of the patches (2026-12-16) found that typing on after a refused value made a wrong tag, `redblue`: the text now goes back selected, with a test.
- [x] 0.0c A check of what the tests reach (2026-12-17) dropped a test that `#1343` already makes, and added two: a paste before the typed text, the one case where `mergeTextNode` has no text before the pasted node, and a paste in a shadow root, where Chromium and WebKit do not inject it.
- [x] 0.0d A review of the applied diff by another agent (2026-12-17) found that the selection of patch 01 took the focus back from a field that a listener of `add` had moved it to: it now runs only while the focus is inside Tagify, with a test that fails without that check in the three engines. Its other findings: the comma for `/\s/` (in "Decisions"), and a test that passes on the old code too, kept because it fails on a fix without the selection.

## 1. A typed delimiter keeps a refused value

- [x] 1.1 Run `git apply R/01-typed-delimiter.patch`. Verify: it exits 0.
- [x] 1.2 Run `TEST tests/validation.spec.js`. Verify: it exits 0 with `12 passed`.
- [x] 1.3 **(orchestrator)** Commit `src/` and `tests/` as `fix: Keep a refused value in the input when a delimiter is typed after it`.

## 2. Several refused values are joined by one delimiter

- [x] 2.1 Run `git apply R/02-joined-refused-values.patch`. Verify: it exits 0.
- [x] 2.2 Run `TEST tests/validation.spec.js`. Verify: it exits 0 with `21 passed`.
- [x] 2.3 **(orchestrator)** Commit `src/` and `tests/` as `fix: Join several refused values by one delimiter`.

## 3. Nothing to add

- [x] 3.1 Run `git apply R/03-nothing-to-add.patch`. Verify: it exits 0.
- [x] 3.2 Run `TEST tests/add-tags.spec.js`. Verify: it exits 0 with `15 passed`.
- [x] 3.3 **(orchestrator)** Commit `src/` and `tests/` as `fix: Accept a call of addTags() that holds no value`.

## 4. A paste stays where it was pasted

- [x] 4.1 Run `git apply R/04-paste-at-the-caret.patch`. Verify: it exits 0.
- [x] 4.2 Run `TEST tests/paste.spec.js`. Verify: it exits 0 with `15 passed`.
- [x] 4.3 **(orchestrator)** Commit `src/` and `tests/` as `fix: Make a tag of pasted text in the place it was pasted`.

## 5. A paste without `pasteAsTags` joins the typed text

- [x] 5.1 Run `git apply R/05-paste-without-tags.patch`. Verify: it exits 0.
- [x] 5.2 Run `TEST tests/paste.spec.js`. Verify: it exits 0 with `27 passed`.
- [x] 5.3 **(orchestrator)** Commit `src/` and `tests/` as `fix: Join pasted text to the typed text with pasteAsTags: false`.

## 6. Records

- [x] 6.1 Run `git apply R/06-records.patch`. Verify: it exits 0, and `git diff --name-only` lists `.agents/skills/tagify-internals/SKILL.md` and `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`, and besides them at most this file.
- [x] 6.2 **(orchestrator)** Commit them, with the ticks in this file, as `docs: Record the fixes of #1562`.

## 7. Against everything

The ticks of this group go in with the commit of the archive.

- [x] 7.1 Run `pnpm run test:fix "#1562"` (about 15 minutes). Verify: it exits 0 and prints `The fix is proven`. (Run step by step through the local test queue on 2026-12-17, because sessions ended during the 15 minutes. Before task 0.0d: the tests of `#1562` 20 times gave 1,599 of 1,600 passed with no failure, the last cut off by the end of a session. On the final code: the rules and the build passed, the tests of `#1562` gave 63 passed, and all tests gave 4,727 passed and 85 skipped. A first run of all tests ran at the same time as another session's and was cut off with 8 failures; it does not count.)
- [x] 7.2 **(orchestrator)** Have the diff reviewed by an agent that did not write it. (Done on 2026-12-17: task 0.0d.)
- [x] 7.3 **(maintainer)** Confirm the release notes in `design.md`. (Confirmed on 2026-12-17, as written.)
- [x] 7.4 **(orchestrator)** Push, and open the pull request into `next`. Once CI is green, archive this change as the last commit of the same pull request. (#1592, CI green on 2026-12-17: no flaky test.)
