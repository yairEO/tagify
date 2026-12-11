# Tasks

## Rules for whoever applies these tasks

1. **Where.** Work in the worktree and on the branch `fix/keyboard-and-focus-defects` that the orchestrating session gives you (`.agents/skills/tagify-openspec/APPLYING.md`). It is made from `origin/next` and already holds this change folder in its own commits. Run every command from the root folder of that worktree.
2. **How commands are run.** The commands are written for a POSIX shell (Git Bash on Windows). Run them one at a time, in the order given, without pipes. "Exits 0" means the exit code of that command. Copy each command exactly as written, quotes included: `'src/*'` must reach `git` with its `*`. Playwright prints thousands of lines; you never pipe them, you write them to a file and count lines in that file with `grep -c` (rule 4).
3. **RTK.** Run `rtk --version` once before task 0.2. If it prints a version, a hook of your shell rewrites commands and shortens their output, so the outputs that the tasks quote (`6 failed`, `Expected to fail, but passed.`) do not appear. Then put `rtk proxy ` in front of every command of this file, `git`, `grep`, `pnpm` and `node` included (`rtk proxy git status --short`). A redirect such as `> ../fkf-1.2.txt` stays at the end of the command. If `rtk --version` fails, run the commands as written.
4. **Playwright.** Every Playwright command in this file already has `--reporter=line --retries=0` and writes its output to a file in the parent folder of the worktree (`> ../fkf-<task>.txt`), so that the file never shows in `git status`. You then check that file with `grep -c`, which prints the number of matching lines. Two facts about the output:
   - The closing summary has one line per outcome, such as `  6 failed`, `  1 skipped` and `  143 passed (56.3s)`. A run with no failure has no `failed` line.
   - `Expected to fail, but passed.` appears once in the details of each test that failed because its mark is no longer true. It is not in the closing summary.
5. **Time.** A Playwright command of groups 1 to 6 takes up to 4 minutes. Task 7.2 takes about 4 minutes; a complete engine (tasks 7.3 to 7.5) takes about 4 minutes in Chromium and 6 in Firefox and in WebKit, longer on a busy machine. Give every Playwright command a timeout of at least 20 minutes, or run it in the background and wait until it has ended. Never start the next command before the previous one has ended.
6. **The files you change, and only these:**
   - `src/tagify.js`, `src/parts/events.js`, `src/parts/suggestions.js`, `tests/keyboard.spec.js`, `tests/focus.spec.js`, `tests/remove-tags.spec.js`, `tests/add-tags.spec.js`, `tests/select-mode.spec.js`, `README.md` and `.agents/skills/tagify-internals/SKILL.md`: only with the `git apply` commands of this file, never by hand;
   - `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`: by hand, only the rows of task 7.9;
   - this file, `openspec/changes/fix-keyboard-and-focus-defects/tasks.md`, to tick tasks and to write the notes that rule 11 and task 6.0 ask for.

   Do not edit `dist/`, `docs/` or `index.html`. Do not change an assertion, and do not add `test.skip`, `test.fixme` or a mark.
7. **Ticking.** Tick a task (change its `- [ ]` to `- [x]`) right after its `Verify:` holds, before you start the next task. Do not tick a `(maintainer)` task. From your first tick on, `git status --short` lists ` M openspec/changes/fix-keyboard-and-focus-defects/tasks.md`; the tasks below say so where they check it.
8. **Stop rule.** If a command fails or a `Verify:` does not hold, stop: leave the working tree as it is and report the task number, the command and its complete output (for a Playwright command, the complete file it wrote). A failure that a task announces as expected is not a failure. Any other failure is, and so is an announced failure that does not happen. The one exception is rule 11.
9. **Never commit, push or open a pull request.** The session that orchestrates does that (`tagify-ci-and-prs`), one commit per group, from the patches (see "Workflow follow-up").
10. **Order.** Do the groups in the order 0, 1, 2, 3, 4, 5, 6, 7: each patch is made on top of the one before. Groups 1 to 5 each have four tasks (group 4 a fifth): apply the source part of the patch, see its marked tests fail with `Expected to fail, but passed.`, apply the rest of the patch, see the same files pass. Group 6 has the same four after task 6.0, which may skip it.
11. **The known flaky test.** `the frame of the field › Backspace while the frame of the field has the focus never reaches the original field, in select mode, where it removes the value` (`tests/select-mode.spec.js`) fails now and then in Firefox and in WebKit under load, before and after this change. It is in the runs of tasks 6.4, 7.2, 7.4 and 7.5. If it is the only failed test of such a run, that run exits 1 and shows `  1 failed` and one `passed` fewer than the task says. Then run it alone in the engine named in front of it in the list of failed tests (`[firefox]` or `[webkit]`), for example for Firefox:

   `pnpm exec playwright test tests/select-mode.spec.js -g "Backspace while the frame of the field has the focus never reaches the original field, in select mode, where it removes the value" --project=firefox --repeat-each=20 --retries=0 --reporter=line > ../fkf-repeat-<task>.txt`

   If `grep -c " 20 passed" ../fkf-repeat-<task>.txt` prints `1`, write under the task one line, `Flaky: <engine>, alone 20 of 20 passed`, tick the task and go on, and name both files in your report. Otherwise stop (rule 8). Any other failed test is a stop.

## 0. Before anything is applied

- [x] 0.1 **(maintainer)** (Answered on 2026-12-08: every recommendation accepted, no patch changed; question 2 "yes".) Answer the five open questions of `design.md` ("Open Questions") and record the answers there. Question 2 decides group 6 alone: "yes" applies patch 06, "no" skips group 6 (task 6.0), and neither answer changes patches 01 to 05. An answer to question 1, 3, 4 or 5 that differs from its recommendation can change a patch or add work: the orchestrating session then regenerates that patch and this file. The orchestrating session ticks this task and commits the answers before handing the tasks over. The applier does not start while this task is unticked.
- [x] 0.2 Run `git status --short`. Verify: it prints nothing. (You have not ticked anything yet; this file is unmodified.)
- [x] 0.3 Run `git branch --show-current`. Verify: it prints `fix/keyboard-and-focus-defects`.
- [x] 0.4 Run `git merge-base --is-ancestor origin/next HEAD`. Verify: it exits 0 and prints nothing.
- [x] 0.5 Run `git diff --name-only origin/next HEAD`. Verify: every line it prints starts with `openspec/changes/fix-keyboard-and-focus-defects/`.
- [x] 0.6 If the folder `node_modules` does not exist in the worktree root, run `pnpm install --frozen-lockfile --prefer-offline`; if it exists, run nothing. Then run `pnpm exec playwright --version`. Verify: the last command prints `Version 1.65.1`.
- [x] 0.7 Run `git apply --check openspec/changes/fix-keyboard-and-focus-defects/reference/01-list-hook-rejects.patch`. Verify: it exits 0 and prints nothing.
- [x] 0.8 Run `git grep -c "test.fail(" -- "tests/*.spec.js"`. Verify: it prints exactly these thirteen lines, which add up to 75:

  ```
  tests/add-tags.spec.js:1
  tests/api.spec.js:1
  tests/dropdown.spec.js:6
  tests/events.spec.js:2
  tests/focus.spec.js:4
  tests/keyboard.spec.js:6
  tests/mix-mode.spec.js:19
  tests/original-field.spec.js:7
  tests/readonly.spec.js:7
  tests/recipes.spec.js:4
  tests/remove-tags.spec.js:1
  tests/select-mode.spec.js:15
  tests/templates.spec.js:2
  ```

## 1. A rejected key in the open list

- [x] 1.1 Run `git apply --include='src/*' openspec/changes/fix-keyboard-and-focus-defects/reference/01-list-hook-rejects.patch`. Verify: it exits 0, and then `git diff --shortstat -- src` prints ` 1 file changed, 1 insertion(+)` (the file is `src/parts/suggestions.js`).
- [x] 1.2 Run `pnpm exec playwright test tests/keyboard.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fkf-1.2.txt`. This run is expected to fail. Verify all of:
  - the Playwright command exits 1;
  - `grep -c " 6 failed" ../fkf-1.2.txt` prints `1`;
  - `grep -c " 143 passed" ../fkf-1.2.txt` prints `1`;
  - `grep -c "Expected to fail, but passed." ../fkf-1.2.txt` prints `6`;
  - the list of failed tests at the end of `../fkf-1.2.txt` names these two tests, once in each engine (`[chromium]`, `[firefox]`, `[webkit]`), and no other test: ``the `beforeKeyDown` hook › when it rejects ArrowDown in an open list, the key does nothing and nothing is thrown`` and ``the `beforeKeyDown` hook › when it rejects Enter in an open list, the key does nothing and nothing is thrown``.
- [x] 1.3 Run `git apply --exclude='src/*' openspec/changes/fix-keyboard-and-focus-defects/reference/01-list-hook-rejects.patch`. Verify: it exits 0, and then `git diff --shortstat -- src tests README.md .agents` prints ` 2 files changed, 1 insertion(+), 2 deletions(-)`.
- [x] 1.4 Run `pnpm exec playwright test tests/keyboard.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fkf-1.4.txt`. Verify: it exits 0, and `grep -c " 149 passed" ../fkf-1.4.txt` prints `1`.

## 2. ArrowLeft in typed text

- [x] 2.1 Run `git apply --include='src/*' openspec/changes/fix-keyboard-and-focus-defects/reference/02-arrow-left-in-typed-text.patch`. Verify: it exits 0, and then `git diff --shortstat -- src` prints ` 2 files changed, 3 insertions(+), 1 deletion(-)` (the second file is `src/parts/events.js`).
- [x] 2.2 Run `pnpm exec playwright test tests/keyboard.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fkf-2.2.txt`. This run is expected to fail. Verify all of:
  - the Playwright command exits 1;
  - `grep -c " 3 failed" ../fkf-2.2.txt` prints `1`;
  - `grep -c " 146 passed" ../fkf-2.2.txt` prints `1`;
  - `grep -c "Expected to fail, but passed." ../fkf-2.2.txt` prints `3`;
  - the list of failed tests at the end of `../fkf-2.2.txt` names this test once in each engine, and no other test: `the arrow keys, Backspace and Escape › ArrowLeft in text typed after the tags moves the caret inside the text, and the input stays after the last tag`.
- [x] 2.3 Run `git apply --exclude='src/*' openspec/changes/fix-keyboard-and-focus-defects/reference/02-arrow-left-in-typed-text.patch`. This also adds one sentence to the row `allowCaretBetweenTags` of `README.md`. Verify: it exits 0, and then `git diff --shortstat -- src tests README.md .agents` prints ` 4 files changed, 4 insertions(+), 6 deletions(-)`.
- [x] 2.4 Run `pnpm exec playwright test tests/keyboard.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fkf-2.4.txt`. Verify: it exits 0, and `grep -c " 149 passed" ../fkf-2.4.txt` prints `1`.

## 3. A tag added between two tags

- [x] 3.1 Run `git apply --include='src/*' openspec/changes/fix-keyboard-and-focus-defects/reference/03-tag-between-tags.patch`. Verify: it exits 0, and then `git diff --shortstat -- src` prints ` 3 files changed, 7 insertions(+), 1 deletion(-)` (the third file is `src/tagify.js`).
- [x] 3.2 Run `pnpm exec playwright test tests/keyboard.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fkf-3.2.txt`. This run is expected to fail. Verify all of:
  - the Playwright command exits 1;
  - `grep -c " 3 failed" ../fkf-3.2.txt` prints `1`;
  - `grep -c " 146 passed" ../fkf-3.2.txt` prints `1`;
  - `grep -c "Expected to fail, but passed." ../fkf-3.2.txt` prints `3`;
  - the list of failed tests at the end of `../fkf-3.2.txt` names this test once in each engine, and no other test: `the arrow keys, Backspace and Escape › a tag typed with the input between two tags is added there, in the DOM, in the value and in the field`.
- [x] 3.3 Run `git apply --exclude='src/*' openspec/changes/fix-keyboard-and-focus-defects/reference/03-tag-between-tags.patch`. Verify: it exits 0, and then `git diff --shortstat -- src tests README.md .agents` prints ` 5 files changed, 8 insertions(+), 8 deletions(-)`.
- [x] 3.4 Run `pnpm exec playwright test tests/keyboard.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fkf-3.4.txt`. Verify: it exits 0, and `grep -c " 149 passed" ../fkf-3.4.txt` prints `1`.

## 4. A focused × keeps the focus

- [x] 4.1 Run `git apply --include='src/*' openspec/changes/fix-keyboard-and-focus-defects/reference/04-x-button-keeps-the-focus.patch`. Verify: it exits 0, and then `git diff --shortstat -- src` prints ` 3 files changed, 11 insertions(+), 5 deletions(-)`.
- [x] 4.2 Run `pnpm exec playwright test tests/keyboard.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fkf-4.2.txt`. This run is expected to fail. Verify all of:
  - the Playwright command exits 1;
  - `grep -c " 9 failed" ../fkf-4.2.txt` prints `1`;
  - `grep -c " 140 passed" ../fkf-4.2.txt` prints `1`;
  - `grep -c "Expected to fail, but passed." ../fkf-4.2.txt` prints `9`;
  - the list of failed tests at the end of `../fkf-4.2.txt` names these three tests, once in each engine, and no other test: ``accessibility › with `a11y.focusableTags`, Tab walks over each tag and its × button, then the input and the next field``, ``accessibility › with `a11y.focusableTags`, Shift+Tab from the input walks back over each × button and tag to the previous field`` and ``accessibility › with `a11y.focusableTags`, Enter on the focused × button of a tag removes the tag``.
- [x] 4.3 Run `git apply --exclude='src/*' openspec/changes/fix-keyboard-and-focus-defects/reference/04-x-button-keeps-the-focus.patch`. Verify: it exits 0, and then `git diff --shortstat -- src tests README.md .agents` prints ` 5 files changed, 12 insertions(+), 18 deletions(-)`.
- [x] 4.4 Run `pnpm exec playwright test tests/keyboard.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fkf-4.4.txt`. Verify: it exits 0, and `grep -c " 149 passed" ../fkf-4.4.txt` prints `1`.
- [x] 4.5 Run `pnpm exec playwright test tests/remove-tags.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fkf-4.5.txt`. This file holds many of the tests that click a ×, among them the two of "#1444 focus after a click on the X button"; its #910 test still carries its mark here (group 5). Verify: it exits 0, and `grep -c " 84 passed" ../fkf-4.5.txt` prints `1`.

## 5. Backspace reads the text when the key is pressed

- [x] 5.1 Run `git apply --include='src/*' openspec/changes/fix-keyboard-and-focus-defects/reference/05-backspace-reads-the-text-at-once.patch`. Verify: it exits 0, and then `git diff --shortstat -- src` prints ` 3 files changed, 15 insertions(+), 7 deletions(-)`.
- [x] 5.2 Run `pnpm exec playwright test tests/remove-tags.spec.js tests/keyboard.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fkf-5.2.txt`. This run is expected to fail. Verify all of:
  - the Playwright command exits 1;
  - `grep -c " 1 failed" ../fkf-5.2.txt` prints `1`;
  - `grep -c " 232 passed" ../fkf-5.2.txt` prints `1`;
  - `grep -c "Expected to fail, but passed." ../fkf-5.2.txt` prints `1`;
  - the list of failed tests at the end of `../fkf-5.2.txt` names this test, in `[firefox]` only, and no other test: `Backspace › #910 Backspace deletes typed spaces first, and removes a tag only in an empty input`.
- [x] 5.3 Run `git apply --exclude='src/*' openspec/changes/fix-keyboard-and-focus-defects/reference/05-backspace-reads-the-text-at-once.patch`. Verify: it exits 0, and then `git diff --shortstat -- src tests README.md .agents` prints ` 6 files changed, 16 insertions(+), 22 deletions(-)`.
- [x] 5.4 Run `pnpm exec playwright test tests/remove-tags.spec.js tests/keyboard.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fkf-5.4.txt`. Verify: it exits 0, and `grep -c " 233 passed" ../fkf-5.4.txt` prints `1`.

## 6. A click on the padding

- [x] 6.0 Read the answer to question 2 of "Open Questions" in `design.md`, recorded under task 0.1. If it is "yes", tick this task and go on with 6.1. If it is "no", do not run 6.1 to 6.4: write `Skipped: Open Question 2 answered no.` on the line below task 6.4, tick this task (not 6.1 to 6.4), and in group 7 use the values marked "without group 6". This patch is the last one, so skipping it changes nothing in groups 1 to 5.
- [x] 6.1 Run `git apply --include='src/*' openspec/changes/fix-keyboard-and-focus-defects/reference/06-click-on-the-padding.patch`. Verify: it exits 0, and then `git diff --shortstat -- src` prints ` 3 files changed, 21 insertions(+), 7 deletions(-)`.
- [x] 6.2 Run `pnpm exec playwright test tests/focus.spec.js tests/add-tags.spec.js tests/select-mode.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fkf-6.2.txt`. This run is expected to fail. Verify all of:
  - the Playwright command exits 1;
  - `grep -c " 9 failed" ../fkf-6.2.txt` prints `1`;
  - `grep -c " 405 passed" ../fkf-6.2.txt` prints `1`;
  - `grep -c "Expected to fail, but passed." ../fkf-6.2.txt` prints `3`;
  - the list of failed tests at the end of `../fkf-6.2.txt` names these three tests, once in each engine, and no other test:
    - `keeping the focus › a click on the padding of a field that does not have the focus focuses the input, and the typed text lands in it` (its mark: `Expected to fail, but passed.`);
    - `reported bugs › #1309 focusing the border of the field and leaving it adds nothing` (a passing test that patch 06 changes: its error shows `Expected: true` and `Received: false`);
    - `the frame of the field › Backspace while the frame of the field has the focus never reaches the original field, in normal mode, where it changes nothing` (the other passing test that patch 06 changes: its `expectTags` no longer finds `banana`).
- [x] 6.3 Run `git apply --exclude='src/*' openspec/changes/fix-keyboard-and-focus-defects/reference/06-click-on-the-padding.patch`. This also changes the two passing tests named in 6.2 and one sentence of `.agents/skills/tagify-internals/SKILL.md`. Verify: it exits 0, and then `git diff --shortstat -- src tests README.md .agents` prints ` 10 files changed, 33 insertions(+), 33 deletions(-)`.
- [x] 6.4 Run `pnpm exec playwright test tests/focus.spec.js tests/add-tags.spec.js tests/select-mode.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fkf-6.4.txt`. Verify: it exits 0, and `grep -c " 414 passed" ../fkf-6.4.txt` prints `1`. Rule 11 applies.

## 7. Prove it and record it

The counts of 7.2 to 7.6 are the same with and without group 6: a marked test that fails as expected counts as passed.

- [x] 7.1 Run `git status --short`. Verify: it prints exactly these eleven lines, and nothing else:

  ```
   M .agents/skills/tagify-internals/SKILL.md
   M README.md
   M openspec/changes/fix-keyboard-and-focus-defects/tasks.md
   M src/parts/events.js
   M src/parts/suggestions.js
   M src/tagify.js
   M tests/add-tags.spec.js
   M tests/focus.spec.js
   M tests/keyboard.spec.js
   M tests/remove-tags.spec.js
   M tests/select-mode.spec.js
  ```

  Without group 6, these seven lines: ` M README.md`, ` M openspec/changes/fix-keyboard-and-focus-defects/tasks.md`, ` M src/parts/events.js`, ` M src/parts/suggestions.js`, ` M src/tagify.js`, ` M tests/keyboard.spec.js`, ` M tests/remove-tags.spec.js`.
- [x] 7.2 Run `pnpm exec playwright test tests/keyboard.spec.js tests/focus.spec.js tests/remove-tags.spec.js tests/edit-tags.spec.js tests/select-mode.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fkf-7.2.txt`. Verify: it exits 0, and `grep -c " 677 passed" ../fkf-7.2.txt` prints `1` and `grep -c " 4 skipped" ../fkf-7.2.txt` prints `1`. Rule 11 applies.
- [x] 7.3 Run `pnpm exec playwright test --project=chromium --reporter=line --retries=0 > ../fkf-7.3.txt` (about 4 minutes). Verify: it exits 0, `grep -c " 1011 passed" ../fkf-7.3.txt` prints `1` and `grep -c " 18 skipped" ../fkf-7.3.txt` prints `1`.
- [x] 7.4 Run `pnpm exec playwright test --project=firefox --reporter=line --retries=0 > ../fkf-7.4.txt` (about 6 minutes). Verify: it exits 0, `grep -c " 1010 passed" ../fkf-7.4.txt` prints `1` and `grep -c " 19 skipped" ../fkf-7.4.txt` prints `1`. Rule 11 applies.
- [x] 7.5 Run `pnpm exec playwright test --project=webkit --reporter=line --retries=0 > ../fkf-7.5.txt` (about 6 minutes). Verify: it exits 0, `grep -c " 1002 passed" ../fkf-7.5.txt` prints `1` and `grep -c " 27 skipped" ../fkf-7.5.txt` prints `1`. Rule 11 applies.

  For 7.3 to 7.5, any failure other than the one of rule 11: run that test alone in that engine, 20 times, `pnpm exec playwright test <its file> -g "<its title, without the describe part>" --project=<the engine> --repeat-each=20 --retries=0 --reporter=line > ../fkf-repeat.txt`, then stop and report both files. The flaky tests that `tagify-ci-and-prs` lists are reported like any other failure; the orchestrating session decides.
- [x] 7.6 Run `pnpm run test:dist --reporter=line --retries=0 > ../fkf-7.6.txt` (pnpm passes the two options on to `playwright test`). It rebuilds `dist/`, `index.html` and `docs/examples/dist/` (`rollup -c`), then runs the suite against the build. Verify: it exits 0, `grep -c " 1012 passed" ../fkf-7.6.txt` prints `1` and `grep -c " 17 skipped" ../fkf-7.6.txt` prints `1`. Whatever the outcome, do task 7.7 next, before you stop or report.
- [x] 7.7 Run `git restore dist index.html docs/examples/dist`. Verify: it exits 0, and then `git status --short -- dist docs index.html` prints nothing.
- [x] 7.8 Run `node openspec/changes/archive/2026-12-05-overhaul-test-suite/check-scenarios.mjs`, then `node openspec/changes/archive/2026-12-05-overhaul-test-suite/check-scenarios.mjs deferred`. Verify: both exit 0. The exit code is the only criterion: lines such as `mix-mode, batch 4: 15 rows, 14 tested, 1 not written, 0 missing` are normal.
- [x] 7.9 Open `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`. In the table of the section "Fixed since", the last row starts with `| 2026-12-06 | edit-tags (decision 17) | In a mix field`; below it come a blank line and the heading `## Anything not decided here`. Insert these six rows directly below that last row, above the blank line, in this order. Without group 6, leave out the row of `deferred 3.12` and insert the other five. Replace each `YYYY-MM-DD` with today's date, the day you apply this task (for example `2026-12-08`):

  ```
  | YYYY-MM-DD | keyboard 2.14 | A `beforeKeyDown` hook that rejects a key while the list is open cancels it without an unhandled rejection: the list's `onKeyDown` catches it, as the input's handler does (the change `fix-keyboard-and-focus-defects`, as are the rows below) |
  | YYYY-MM-DD | deferred 3.5 | ArrowLeft moves only an empty input between the tags; with typed text it moves the caret inside the text (the README row of `allowCaretBetweenTags` says so) |
  | YYYY-MM-DD | deferred 3.6 | A tag added while the input stands between two tags is at that place in `tagify.value`, in the original field and in the `index` of `add`: `addTags` rebuilds the value from the tag elements then |
  | YYYY-MM-DD | deferred 3.8, 3.9, 3.10 | With `a11y.focusableTags`, a focused × keeps the focus: Tab and Shift+Tab walk over every tag and ×, and Enter on a × removes its tag. The input is focused on the click of a × (`focusInputOnRemove`), no longer when the × gets the focus |
  | YYYY-MM-DD | deferred 3.12 (decision 34, #1166) | A click on the padding or the edge of a field that does not have the focus puts the focus in its input: `<tags>` hands it on at once, in normal mode. The tests of add-tags 1.8 (#1309) and of deferred 1.12 in normal mode now expect the focus in the input, and there Backspace removes the last tag (decided by the maintainer in task 0.1 of that change) |
  | YYYY-MM-DD | remove-tags 1.3 (#910) | Firefox: Backspace reads the input's text when the key is pressed, so the Backspace that deletes the last typed character no longer also removes a tag |
  ```

  Verify: `git diff --numstat -- openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md` prints one line: `6`, `0` and the path, separated by tabs (without group 6: `5`, `0` and the path).
- [x] 7.10 Run `git grep -c "test.fail(" -- "tests/*.spec.js"`. Verify: it prints exactly these eleven lines, which add up to 67 (75 before this change); `tests/keyboard.spec.js` and `tests/remove-tags.spec.js` are not among them:

  ```
  tests/add-tags.spec.js:1
  tests/api.spec.js:1
  tests/dropdown.spec.js:6
  tests/events.spec.js:2
  tests/focus.spec.js:3
  tests/mix-mode.spec.js:19
  tests/original-field.spec.js:7
  tests/readonly.spec.js:7
  tests/recipes.spec.js:4
  tests/select-mode.spec.js:15
  tests/templates.spec.js:2
  ```

  Without group 6, the same lines with `tests/focus.spec.js:4`, adding up to 68.
- [x] 7.11 Run `git status --short`. Verify: it prints exactly these twelve lines, and nothing else. `tasks.md` is among them because tasks 0.2 to 7.10 are ticked; this check does not depend on whether 7.11 itself is ticked yet.

  ```
   M .agents/skills/tagify-internals/SKILL.md
   M README.md
   M openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md
   M openspec/changes/fix-keyboard-and-focus-defects/tasks.md
   M src/parts/events.js
   M src/parts/suggestions.js
   M src/tagify.js
   M tests/add-tags.spec.js
   M tests/focus.spec.js
   M tests/keyboard.spec.js
   M tests/remove-tags.spec.js
   M tests/select-mode.spec.js
  ```

  Without group 6, the eight lines of 7.1's "without group 6" list plus ` M openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`.

## 8. For the maintainer, after the tasks are applied

- 8.1 **(maintainer)** Dropped by the maintainer on 2026-12-11, who relied on the three engines of the automated suite: In a desktop browser (Chrome, Firefox, and Safari if at hand), on a page that loads `src/` or on the branch's `index.html` served after `pnpm run test:dist`: with `a11y: { focusableTags: true }`, Tab and Shift+Tab through a field of two tags, and press Enter on a focused ×; click the padding of a field that does not have the focus and type; in Firefox, type two spaces and press Backspace twice. Note in `design.md`, under "Not verified", what you saw.
- [x] 8.2 **(maintainer)** (Confirmed as written in the description of #1544 on 2026-12-11.) Confirm or change the release-notes lines of `design.md`, decision 5 (without its line "(group 6)" if group 6 was skipped), and put them in the notes of the next release. Record the answer here.

## 9. Review follow-ups of #1544

- [x] 9.1 **(maintainer)** Choose among the options of "Review of #1544" in `design.md`. (2026-12-11: every recommendation.)
- [x] 9.2 Applied by the orchestrating session on 2026-12-11 (three small edits it had proven itself): in `src/parts/events.js`, Backspace on a focused × removes its tag, the early return of a click on the padding needs `focusable`, and a × focused without `a11y.focusableTags` hands the focus to the input; the README row of `focusInputOnRemove`; three tests, each red before the fix in the three engines.
- [x] 9.3 **(maintainer)** Decide what Delete on a focused tag or × and Space on a focused × do. (2026-12-11: Delete as Backspace; Space as Enter.)
- [x] 9.4 Applied by the orchestrating session on 2026-12-11: the two keys in `onWindowKeyDown`; a table of keys on a focused tag and on its × in `tests/keyboard.spec.js`, from a probe of every key and pointer path in the three engines (its Delete and Space rows red before the fix); a `#1309` test with `focusable: false`, which fails when the fix of #1309 (00a96ba) is undone while the older test passes; the README row of `a11y.focusableTags`; a release-notes line.

## Workflow follow-up

- Before handing over the tasks, the orchestrating session makes the branch `fix/keyboard-and-focus-defects` from `origin/next` and commits this change folder on it as `docs(openspec): Plan the change fix-keyboard-and-focus-defects`. (Done on 2026-12-07.) It hands the tasks over only once task 0.1 is ticked and committed.
- After group 7, the orchestrating session makes the commits from the patches, without touching the working tree: for each patch in order, `git apply --cached openspec/changes/fix-keyboard-and-focus-defects/reference/<patch>`, then `git commit` with its subject below and a body that says what was wrong and what happens now. Then `git diff -- src tests README.md .agents` must print nothing. Last, one commit `docs(openspec): Record the defects fixed by fix-keyboard-and-focus-defects` with `decisions.md` and this file.

  | Patch | Commit subject |
  |---|---|
  | 01 | `fix: Catch a rejected beforeKeyDown hook in the suggestions list` |
  | 02 | `fix: Move only an empty input between the tags with ArrowLeft` |
  | 03 | `fix: Keep a tag added between two tags at its place in the value` |
  | 04 | `fix: Let a focused × button keep the focus with focusable tags` |
  | 05 | `fix: Read the typed text when Backspace is pressed (#910)` |
  | 06 | `fix: Focus the input on a click on the padding of an unfocused field` (only if Open Question 2 was answered "yes") |

- The pull request into `next` carries the release-notes lines of decision 5 (`tagify-ci-and-prs`).
- After the merge, the change is archived in its own pull request (`tagify-openspec`, "Archiving").
