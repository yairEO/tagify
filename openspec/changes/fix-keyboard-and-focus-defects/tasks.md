# Tasks

## Rules for whoever applies these tasks

1. Work in the worktree and on the branch the orchestrating session gives you (`.agents/skills/tagify-openspec/APPLYING.md`): it is made from `origin/next` and already holds this change folder in its own commit. Run every command from its root, one at a time, without pipes. "Exits 0" means the exit code of that command.
2. The files you change, and only these:
   - `src/tagify.js`, `src/parts/events.js`, `src/parts/suggestions.js`, `tests/keyboard.spec.js`, `tests/focus.spec.js`, `tests/remove-tags.spec.js`, `tests/add-tags.spec.js`, `tests/select-mode.spec.js`, `README.md` and `.agents/skills/tagify-internals/SKILL.md`: only by applying the patches of `openspec/changes/fix-keyboard-and-focus-defects/reference/`, in the order of the groups;
   - `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`: six rows, as task 7.5 says;
   - this file, to tick tasks.

   Do not edit `dist/`, `docs/` or `index.html`, nor `README.md` or the skill by hand. Do not change an assertion by hand, and do not add `test.skip`, `test.fixme` or a mark.
3. If a command fails or a verification does not hold, stop: leave the working tree as it is and report the task number, the command and its complete output. A failure that this file announces as expected is not a failure; any other one is, and so is an announced failure that does not happen.
4. Never commit, push or open a pull request. The session that orchestrates does that (`tagify-ci-and-prs`), one commit per group, from the patches (see "Workflow follow-up").
5. Groups 1 to 6 must be done in their order: each patch is made on top of the one before. Every group has the same three steps (group 4 adds a fourth, and group 6 starts with the maintainer's task 6.0): apply the source part of its patch and see its marked tests pass unexpectedly; apply the rest; see its files pass. Group 6 starts only after the maintainer's answer of task 6.0.
6. `P` stands for `openspec/changes/fix-keyboard-and-focus-defects/reference`. "In the three engines" means the command ends with `--project=chromium --project=firefox --project=webkit`.

## 0. Starting state

- [ ] 0.1 Verify all of: `git status --short` prints nothing; `git merge-base --is-ancestor origin/next HEAD` exits 0; `git log -1 --format=%s` prints `docs(openspec): Plan the change fix-keyboard-and-focus-defects`; `git apply --check P/01-list-hook-rejects.patch` exits 0.
- [ ] 0.2 Run `git grep -c "test.fail(" -- tests/keyboard.spec.js tests/focus.spec.js tests/remove-tags.spec.js`. Verify: it prints `tests/focus.spec.js:4`, `tests/keyboard.spec.js:6` and `tests/remove-tags.spec.js:1`. Then run `git grep -c "test.fail(" -- "tests/*.spec.js"` and write the sum of its counts here: ____ (75 on 2026-12-07; another change merged since may have lowered it).

## 1. A rejected key in the open list

- [ ] 1.1 Run `git apply --include=src/* P/01-list-hook-rejects.patch`. Verify: it exits 0, and `git status --short` lists only `src/parts/suggestions.js` and this file, `openspec/changes/fix-keyboard-and-focus-defects/tasks.md` (ticked, with the sum of 0.2).
- [ ] 1.2 Run `pnpm exec playwright test tests/keyboard.spec.js` in the three engines. Expected: exit 1 with exactly `6 failed`, each `Expected to fail, but passed.`: in each engine, "the `beforeKeyDown` hook › when it rejects ArrowDown in an open list, the key does nothing and nothing is thrown" and the same with `Enter`.
- [ ] 1.3 Run `git apply --exclude=src/* P/01-list-hook-rejects.patch`, then the command of 1.2 again. Verify: the first exits 0; the second exits 0 and its summary has no `failed`.

## 2. ArrowLeft in typed text

- [ ] 2.1 Run `git apply --include=src/* P/02-arrow-left-in-typed-text.patch`. Verify: it exits 0.
- [ ] 2.2 Run `pnpm exec playwright test tests/keyboard.spec.js` in the three engines. Expected: exit 1, exactly `3 failed`, each `Expected to fail, but passed.`: "the arrow keys, Backspace and Escape › ArrowLeft in text typed after the tags moves the caret inside the text, and the input stays after the last tag" in each engine.
- [ ] 2.3 Run `git apply --exclude=src/* P/02-arrow-left-in-typed-text.patch`, then the command of 2.2 again. Verify: both exit 0, no `failed`, and `git status --short` now also lists `README.md`.

## 3. A tag added between two tags

- [ ] 3.1 Run `git apply --include=src/* P/03-tag-between-tags.patch`. Verify: it exits 0.
- [ ] 3.2 Run `pnpm exec playwright test tests/keyboard.spec.js` in the three engines. Expected: exit 1, exactly `3 failed`, each `Expected to fail, but passed.`: "the arrow keys, Backspace and Escape › a tag typed with the input between two tags is added there, in the DOM, in the value and in the field" in each engine.
- [ ] 3.3 Run `git apply --exclude=src/* P/03-tag-between-tags.patch`, then the command of 3.2 again. Verify: both exit 0, no `failed`.

## 4. A focused × keeps the focus

- [ ] 4.1 Run `git apply --include=src/* P/04-x-button-keeps-the-focus.patch`. Verify: it exits 0.
- [ ] 4.2 Run `pnpm exec playwright test tests/keyboard.spec.js` in the three engines. Expected: exit 1, exactly `9 failed`, each `Expected to fail, but passed.`: in each engine, the three tests of "accessibility" whose titles start with "with `a11y.focusableTags`, Tab walks", "with `a11y.focusableTags`, Shift+Tab from the input walks" and "with `a11y.focusableTags`, Enter on the focused × button".
- [ ] 4.3 Run `git apply --exclude=src/* P/04-x-button-keeps-the-focus.patch`, then the command of 4.2 again. Verify: both exit 0, no `failed`.
- [ ] 4.4 Run `pnpm exec playwright test tests/remove-tags.spec.js` in the three engines. Verify: it exits 0 and its summary has no `failed`. This file holds many of the tests that click a ×, among them the two of "#1444 focus after a click on the X button" (the others are spread over the suite, which 7.3 runs); its #910 test still carries its mark here (group 5).

## 5. Backspace reads the text when the key is pressed

- [ ] 5.1 Run `git apply --include=src/* P/05-backspace-reads-the-text-at-once.patch`. Verify: it exits 0.
- [ ] 5.2 Run `pnpm exec playwright test tests/remove-tags.spec.js tests/keyboard.spec.js` in the three engines. Expected: exit 1, exactly `1 failed`, with `Expected to fail, but passed.`: "Backspace › #910 Backspace deletes typed spaces first, and removes a tag only in an empty input" in Firefox.
- [ ] 5.3 Run `git apply --exclude=src/* P/05-backspace-reads-the-text-at-once.patch`, then the command of 5.2 again. Verify: both exit 0, no `failed`.

## 6. A click on the padding (only after task 6.0)

- [ ] 6.0 **(maintainer)** Answer "Open Questions", 2, of `design.md`: may the two passing tests change as patch 06 changes them? Record the answer here. If the answer is no, do not apply patch 06: mark 6.1 to 6.3 as dropped, and in group 7 expect `6 files changed, 16 insertions(+), 22 deletions(-)` in 7.1, leave out the row of deferred 3.12 in 7.5 (its `numstat` then prints `5`), count 7 marks fewer instead of 8 in 7.6 (with `tests/focus.spec.js:4`), and expect 8 modified files in 7.7, without `tests/focus.spec.js`, `tests/add-tags.spec.js`, `tests/select-mode.spec.js` and the skill, plus nothing else.
- [ ] 6.1 Run `git apply --include=src/* P/06-click-on-the-padding.patch`. Verify: it exits 0.
- [ ] 6.2 Run `pnpm exec playwright test tests/focus.spec.js tests/add-tags.spec.js tests/select-mode.spec.js` in the three engines. Expected: exit 1, exactly `9 failed`. In each engine: "keeping the focus › a click on the padding of a field that does not have the focus focuses the input, and the typed text lands in it" with `Expected to fail, but passed.`; "reported bugs › #1309 focusing the border of the field and leaving it adds nothing" with `Expected: true`, `Received: false`; and "the frame of the field › Backspace while the frame of the field has the focus never reaches the original field, in normal mode, where it changes nothing", whose `t.expectTags` lacks `banana`.
- [ ] 6.3 Run `git apply --exclude=src/* P/06-click-on-the-padding.patch`, then the command of 6.2 again. Verify: both exit 0, no `failed`. (The patch also changes one sentence of `.agents/skills/tagify-internals/SKILL.md`.) Known noise: "Backspace while the frame of the field has the focus never reaches the original field, in select mode, …" fails now and then in WebKit, before and after this change (4 of 20 runs on `origin/next`); if it is the only failure, run it alone with `--project=webkit --repeat-each=20 --retries=0` and report both results.

## 7. Prove it and record it

- [ ] 7.1 Run `git diff --shortstat -- src tests README.md .agents`. Verify: it prints `10 files changed, 33 insertions(+), 33 deletions(-)`.
- [ ] 7.2 Run `pnpm exec playwright test tests/keyboard.spec.js tests/focus.spec.js tests/remove-tags.spec.js tests/edit-tags.spec.js tests/select-mode.spec.js` in the three engines. Verify: it exits 0, and its summary has no `failed`. In the prototype these files were run as part of the whole suite of 7.3.
- [ ] 7.3 Run `pnpm exec playwright test --project=chromium`, then `pnpm exec playwright test --project=firefox`, then `pnpm exec playwright test --project=webkit`, each as its own command. Verify: each exits 0, and no summary says `failed` (on 2026-12-07, in the prototype: run as one command of the three engines, 3,023 passed and 64 skipped, 1,029 tests per engine). If a test fails, run it alone in that engine with `--repeat-each=20 --retries=0`, report both results and stop. The flaky tests that `tagify-ci-and-prs` lists are reported like any other failure; the orchestrating session decides.
- [ ] 7.4 Run `pnpm run test:dist`, then `git restore dist index.html docs/examples/dist`. Verify: the first exits 0 (on 2026-12-07: 1,012 passed, 17 skipped), and `git status --short -- dist docs index.html` prints nothing afterwards. Then run `node openspec/changes/archive/2026-12-05-overhaul-test-suite/check-scenarios.mjs`, then the same command with the argument `deferred`. Verify: both exit 0.
- [ ] 7.5 In `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`, in the table of the section "Fixed since", add these six rows after the last one, with the day you apply them in place of `YYYY-MM-DD`:

  ```
  | YYYY-MM-DD | keyboard 2.14 | A `beforeKeyDown` hook that rejects a key while the list is open cancels it without an unhandled rejection: the list's `onKeyDown` catches it, as the input's handler does (the change `fix-keyboard-and-focus-defects`, as are the rows below) |
  | YYYY-MM-DD | deferred 3.5 | ArrowLeft moves only an empty input between the tags; with typed text it moves the caret inside the text (the README row of `allowCaretBetweenTags` says so) |
  | YYYY-MM-DD | deferred 3.6 | A tag added while the input stands between two tags is at that place in `tagify.value`, in the original field and in the `index` of `add`: `addTags` rebuilds the value from the tag elements then |
  | YYYY-MM-DD | deferred 3.8, 3.9, 3.10 | With `a11y.focusableTags`, a focused × keeps the focus: Tab and Shift+Tab walk over every tag and ×, and Enter on a × removes its tag. The input is focused on the click of a × (`focusInputOnRemove`), no longer when the × gets the focus |
  | YYYY-MM-DD | deferred 3.12 (decision 34, #1166) | A click on the padding or the edge of a field that does not have the focus puts the focus in its input: `<tags>` hands it on at once, in normal mode. The tests of add-tags 1.8 (#1309) and of deferred 1.12 in normal mode now expect the focus in the input, and there Backspace removes the last tag (decided by the maintainer in task 6.0 of that change) |
  | YYYY-MM-DD | remove-tags 1.3 (#910) | Firefox: Backspace reads the input's text when the key is pressed, so the Backspace that deletes the last typed character no longer also removes a tag |
  ```

  Verify: `git diff --numstat -- openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md` prints `6`, `0` and the path.
- [ ] 7.6 Run `git grep -c "test.fail(" -- "tests/*.spec.js"`. Verify: the counts add up to the sum written in 0.2 minus 8; `tests/focus.spec.js:3` is among them, and `tests/keyboard.spec.js` and `tests/remove-tags.spec.js` are not listed.
- [ ] 7.7 Run `git status --short`. Verify: it lists exactly these 12 files as modified, and nothing else: the three files of `src/` and the five files of `tests/` of rule 2, `README.md`, `.agents/skills/tagify-internals/SKILL.md`, `decisions.md` in `openspec/changes/archive/2026-12-05-overhaul-test-suite/`, and `openspec/changes/fix-keyboard-and-focus-defects/tasks.md`.

## 8. For the maintainer

- [ ] 8.1 **(maintainer)** In a desktop browser (Chrome, Firefox, and Safari if at hand), on a page that loads `src/` or on the branch's `index.html` served after `pnpm run test:dist`: with `a11y: { focusableTags: true }`, Tab and Shift+Tab through a field of two tags, and press Enter on a focused ×; click the padding of a field that does not have the focus and type; in Firefox, type two spaces and press Backspace twice. Note in `design.md`, under "Not verified", what you saw.
- [ ] 8.2 **(maintainer)** Confirm or change the release-notes lines of `design.md`, decision 5, and answer its "Open Questions" 1, 3, 4 and 5 (2 is task 6.0). Record the answers here.

## Workflow follow-up

- Before handing over the tasks, the orchestrating session makes the branch `fix/keyboard-and-focus-defects` from `origin/next` and commits this change folder on it as `docs(openspec): Plan the change fix-keyboard-and-focus-defects`.
- After group 7, the orchestrating session makes the commits from the patches, without touching the working tree: for each patch in order, `git apply --cached P/<patch>`, then `git commit` with its subject below and a body that says what was wrong and what happens now. Then `git diff -- src tests README.md .agents` must print nothing. Last, one commit `docs(openspec): Record the defects fixed by fix-keyboard-and-focus-defects` with `decisions.md` and this file.

  | Patch | Commit subject |
  |---|---|
  | 01 | `fix: Catch a rejected beforeKeyDown hook in the suggestions list` |
  | 02 | `fix: Move only an empty input between the tags with ArrowLeft` |
  | 03 | `fix: Keep a tag added between two tags at its place in the value` |
  | 04 | `fix: Let a focused × button keep the focus with focusable tags` |
  | 05 | `fix: Read the typed text when Backspace is pressed (#910)` |
  | 06 | `fix: Focus the input on a click on the padding of an unfocused field` (only if task 6.0 says yes) |

- The pull request into `next` carries the release-notes lines of decision 5 (`tagify-ci-and-prs`).
- After the merge, the change is archived in its own pull request (`tagify-openspec`, "Archiving").
