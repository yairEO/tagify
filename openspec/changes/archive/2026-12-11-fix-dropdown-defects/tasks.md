# Tasks

## Rules for whoever applies these tasks

1. **Where.** Work in the worktree and on the branch `fix/dropdown-defects` that the orchestrating session gives you (`.agents/skills/tagify-openspec/APPLYING.md`). It is made from `origin/next` and already holds this change folder in its own commits. Run every command from the root folder of that worktree.
2. **How commands are run.** The commands are written for a POSIX shell (Git Bash on Windows). Run them one at a time, in the order given, without pipes. "Exits 0" means the exit code of that command. Copy each command exactly as written, quotes included: `'src/*'` must reach `git` with its `*`.
3. **RTK.** Run `rtk --version` once before task 0.2. If it prints a version, a hook of your shell rewrites commands and shortens their output, so the outputs that the tasks quote do not appear. Then put `rtk proxy ` in front of every command of this file, `git` and `grep` included (`rtk proxy git status --short`). A redirect such as `> ../fdd-1.2.txt` stays at the end of the command. If `rtk --version` fails, run the commands as written.
4. **Playwright.** Every Playwright command in this file already has `--reporter=line --retries=0` and writes its output to a file in the parent folder of the worktree (`> ../fdd-<task>.txt`), so that the file never shows in `git status`. You then check that file with `grep -c`, which prints the number of matching lines. Two facts about the output:
   - The closing summary has one line per outcome, such as `  6 failed` and `  645 passed (5.3m)`. A run with no failure has no `failed` line.
   - `Expected to fail, but passed.` appears once in the details of each test that failed because its mark is no longer true. It is not in the closing summary.
5. **Time.** A Playwright command of groups 1 to 5 takes up to 7 minutes. A complete engine (tasks 6.2 to 6.4) takes about 4 minutes in Chromium, 10 in Firefox and 12 in WebKit. Give every Playwright command a timeout of at least 20 minutes, or run it in the background and wait until it has ended. Never start the next command before the previous one has ended.
6. **The files you change, and only these:**
   - `src/parts/suggestions.js`, `src/parts/defaults.js`, `tests/dropdown.spec.js`, `tests/recipes.spec.js`, `tests/add-tags.spec.js` and `README.md`: only with the `git apply` commands of this file;
   - `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`: the five rows of task 6.8;
   - this file, `openspec/changes/fix-dropdown-defects/tasks.md`, to tick tasks.

   Do not edit `dist/`, `docs/` or `index.html` by hand. Do not change an assertion, and do not add `test.skip`, `test.fixme` or a mark.
7. **Ticking.** Tick a task (change its `- [ ]` to `- [x]`) right after its `Verify:` holds, before you start the next task. Do not tick a `(maintainer)` task. From your first tick on, `git status --short` lists ` M openspec/changes/fix-dropdown-defects/tasks.md`; the tasks below say so where they check it.
8. **Stop rule.** If a command fails or a `Verify:` does not hold, stop: leave the working tree as it is and report the task number, the command and its complete output (for a Playwright command, the complete file it wrote). A failure that a task announces as expected is not a failure. Any other failure is, and so is an announced failure that does not happen.
9. **Never commit, push or open a pull request.** The session that orchestrates does that (`tagify-ci-and-prs`), one commit per group, from the patches (see "Workflow follow-up").
10. **Order.** Do the groups in the order 0, 1, 2, 3, 4, 5, 6: each patch is made on top of the one before. Groups 1 to 5 each have four tasks: apply the source part of the patch, see its marked tests fail with `Expected to fail, but passed.`, apply the rest of the patch, see the same tests pass.

## 0. Before anything is applied

- [x] 0.1 **(maintainer)** (Answered on 2026-12-08: every recommendation accepted, no patch changed.) Answer the open questions of `design.md` ("Open Questions"). An answer that differs from its recommendation changes a patch: the orchestrating session then regenerates that patch, records the answers in `design.md`, ticks this task and commits all of it before handing the tasks over. The applier does not start while this task is unticked.
- [x] 0.2 Run `git status --short`. Verify: it prints nothing. (You have not ticked anything yet; this file is unmodified.)
- [x] 0.3 Run `git branch --show-current`. Verify: it prints `fix/dropdown-defects`.
- [x] 0.4 Run `git merge-base --is-ancestor origin/next HEAD`. Verify: it exits 0 and prints nothing.
- [x] 0.5 Run `git diff --name-only origin/next HEAD`. Verify: every line it prints starts with `openspec/changes/fix-dropdown-defects/`.
- [x] 0.6 If the folder `node_modules` does not exist in the worktree root, run `pnpm install --frozen-lockfile --prefer-offline`; if it exists, run nothing. Then run `pnpm exec playwright --version`. Verify: the last command prints `Version 1.65.1`.
- [x] 0.7 Run `git apply --check openspec/changes/fix-dropdown-defects/reference/01-zero-item.patch`. Verify: it exits 0 and prints nothing.

## 1. The item `0`

- [x] 1.1 Run `git apply --include='src/*' openspec/changes/fix-dropdown-defects/reference/01-zero-item.patch`. Verify: it exits 0, and then `git diff --shortstat -- src` prints ` 1 file changed, 3 insertions(+), 2 deletions(-)` (one file: `src/parts/suggestions.js`).
- [x] 1.2 Run `pnpm exec playwright test tests/dropdown.spec.js tests/recipes.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fdd-1.2.txt`. This run is expected to fail. Verify all of:
  - the Playwright command exits 1;
  - `grep -c " 6 failed" ../fdd-1.2.txt` prints `1`;
  - `grep -c " 645 passed" ../fdd-1.2.txt` prints `1`;
  - `grep -c "Expected to fail, but passed." ../fdd-1.2.txt` prints `6`;
  - the list of failed tests at the end of `../fdd-1.2.txt` names these two tests, once in each engine (`[chromium]`, `[firefox]`, `[webkit]`), and no other test: `values that need care › #1363 the suggestion 0 of the whitelist [0,1] can be selected` (`tests/dropdown.spec.js`) and `README: Basic Usage Examples › README: Basic Usage Examples, a whitelist of strings and numbers lists ["foo","bar","and baz","0","1","2"] and a click on "0" adds it` (`tests/recipes.spec.js`).
- [x] 1.3 Run `git apply --exclude='src/*' openspec/changes/fix-dropdown-defects/reference/01-zero-item.patch`. Verify: it exits 0, and then `git diff --shortstat -- src tests README.md` prints ` 3 files changed, 10 insertions(+), 13 deletions(-)`.
- [x] 1.4 Run `pnpm exec playwright test tests/dropdown.spec.js tests/recipes.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fdd-1.4.txt`. Verify: it exits 0, and `grep -c " 651 passed" ../fdd-1.4.txt` prints `1`.

## 2. A string item with a comma, after typing

- [x] 2.1 Run `git apply --include='src/*' openspec/changes/fix-dropdown-defects/reference/02-string-item-after-typing.patch`. Verify: it exits 0, and then `git diff --shortstat -- src` prints ` 1 file changed, 8 insertions(+), 2 deletions(-)`.
- [x] 2.2 Run `pnpm exec playwright test tests/add-tags.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fdd-2.2.txt`. This run is expected to fail. Verify all of:
  - the Playwright command exits 1;
  - `grep -c " 3 failed" ../fdd-2.2.txt` prints `1`;
  - `grep -c " 147 passed" ../fdd-2.2.txt` prints `1`;
  - `grep -c "Expected to fail, but passed." ../fdd-2.2.txt` prints `3`;
  - the list of failed tests at the end of `../fdd-2.2.txt` names this test once in each engine, and no other test: `#208 a whitelist item that holds a comma, clicked in the suggestions › #208 a whitelist item that holds a comma, clicked in the suggestions after typing, becomes two tags`.
- [x] 2.3 Run `git apply --exclude='src/*' openspec/changes/fix-dropdown-defects/reference/02-string-item-after-typing.patch`. Verify: it exits 0, and then `git diff --shortstat -- src tests README.md` prints ` 4 files changed, 19 insertions(+), 19 deletions(-)`.
- [x] 2.4 Run `pnpm exec playwright test tests/add-tags.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fdd-2.4.txt`. Verify: it exits 0, and `grep -c " 150 passed" ../fdd-2.4.txt` prints `1`.

## 3. `autoComplete.tabKey`

- [x] 3.1 Run `git apply --include='src/*' openspec/changes/fix-dropdown-defects/reference/03-tab-key-setting.patch`. Verify: it exits 0, and then `git diff --shortstat -- src` prints ` 2 files changed, 18 insertions(+), 8 deletions(-)` (the second file is `src/parts/defaults.js`).
- [x] 3.2 Run `pnpm exec playwright test tests/dropdown.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fdd-3.2.txt`. This run is expected to fail. Verify all of:
  - the Playwright command exits 1;
  - `grep -c " 3 failed" ../fdd-3.2.txt` prints `1`;
  - `grep -c " 411 passed" ../fdd-3.2.txt` prints `1`;
  - `grep -c "Expected to fail, but passed." ../fdd-3.2.txt` prints `3`;
  - the list of failed tests at the end of `../fdd-3.2.txt` names this test once in each engine, and no other test: ``the Tab key › with `autoComplete.tabKey: false`, one Tab adds the highlighted suggestion``.
- [x] 3.3 Run `git apply --exclude='src/*' openspec/changes/fix-dropdown-defects/reference/03-tab-key-setting.patch`. This also changes the row `autoComplete.tabKey` of `README.md`: its default becomes `true`. Verify: it exits 0, and then `git diff --shortstat -- src tests README.md` prints ` 6 files changed, 30 insertions(+), 28 deletions(-)`.
- [x] 3.4 Run `pnpm exec playwright test tests/dropdown.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fdd-3.4.txt`. Verify: it exits 0, and `grep -c " 414 passed" ../fdd-3.4.txt` prints `1`.

## 4. Tab with nothing typed

- [x] 4.1 Run `git apply --include='src/*' openspec/changes/fix-dropdown-defects/reference/04-tab-with-nothing-typed.patch`. Verify: it exits 0, and then `git diff --shortstat -- src` prints ` 2 files changed, 19 insertions(+), 8 deletions(-)`.
- [x] 4.2 Run `pnpm exec playwright test tests/dropdown.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fdd-4.2.txt`. This run is expected to fail. Verify all of:
  - the Playwright command exits 1;
  - `grep -c " 3 failed" ../fdd-4.2.txt` prints `1`;
  - `grep -c " 411 passed" ../fdd-4.2.txt` prints `1`;
  - `grep -c "Expected to fail, but passed." ../fdd-4.2.txt` prints `3`;
  - the list of failed tests at the end of `../fdd-4.2.txt` names this test once in each engine, and no other test: `the Tab key › #1480 #293 with nothing typed, leaves a field whose list is open`.
- [x] 4.3 Run `git apply --exclude='src/*' openspec/changes/fix-dropdown-defects/reference/04-tab-with-nothing-typed.patch`. Verify: it exits 0, and then `git diff --shortstat -- src tests README.md` prints ` 6 files changed, 31 insertions(+), 30 deletions(-)`.
- [x] 4.4 Run `pnpm exec playwright test tests/dropdown.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fdd-4.4.txt`. Verify: it exits 0, and `grep -c " 414 passed" ../fdd-4.4.txt` prints `1`.

## 5. The right arrow key

- [x] 5.1 Run `git apply --include='src/*' openspec/changes/fix-dropdown-defects/reference/05-right-key-completes.patch`. Verify: it exits 0, and then `git diff --shortstat -- src` prints ` 2 files changed, 29 insertions(+), 12 deletions(-)`.
- [x] 5.2 Run `pnpm exec playwright test tests/dropdown.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fdd-5.2.txt`. This run is expected to fail. Verify all of:
  - the Playwright command exits 1;
  - `grep -c " 3 failed" ../fdd-5.2.txt` prints `1`;
  - `grep -c " 411 passed" ../fdd-5.2.txt` prints `1`;
  - `grep -c "Expected to fail, but passed." ../fdd-5.2.txt` prints `3`;
  - the list of failed tests at the end of `../fdd-5.2.txt` names this test once in each engine, and no other test: `the right arrow key › completes the suggested text`.
- [x] 5.3 Run `git apply --exclude='src/*' openspec/changes/fix-dropdown-defects/reference/05-right-key-completes.patch`. This also changes the row `autoComplete.rightKey` of `README.md` and adds the test "the right arrow key › with the caret inside the typed text, moves the caret and completes nothing" to `tests/dropdown.spec.js`. Verify: it exits 0, and then `git diff --shortstat -- src tests README.md` prints ` 6 files changed, 56 insertions(+), 37 deletions(-)`.
- [x] 5.4 Run `pnpm exec playwright test tests/dropdown.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fdd-5.4.txt`. Verify: it exits 0, and `grep -c " 417 passed" ../fdd-5.4.txt` prints `1` (414 and the added test in three engines).

## 6. Prove it and record it

- [x] 6.1 Run `git status --short`. Verify: it prints exactly these seven lines, and nothing else:

  ```
   M README.md
   M openspec/changes/fix-dropdown-defects/tasks.md
   M src/parts/defaults.js
   M src/parts/suggestions.js
   M tests/add-tags.spec.js
   M tests/dropdown.spec.js
   M tests/recipes.spec.js
  ```

- [x] 6.2 Run `pnpm exec playwright test --project=chromium --reporter=line --retries=0 > ../fdd-6.2.txt` (about 4 minutes). Verify: it exits 0, `grep -c " 1012 passed" ../fdd-6.2.txt` prints `1` and `grep -c " 18 skipped" ../fdd-6.2.txt` prints `1` (the counts of 2026-12-07).
- [x] 6.3 Run `pnpm exec playwright test --project=firefox --reporter=line --retries=0 > ../fdd-6.3.txt` (about 10 minutes). Verify: it exits 0, `grep -c " 1011 passed" ../fdd-6.3.txt` prints `1` and `grep -c " 19 skipped" ../fdd-6.3.txt` prints `1`.
- [x] 6.4 Run `pnpm exec playwright test --project=webkit --reporter=line --retries=0 > ../fdd-6.4.txt` (about 12 minutes). Verify: it exits 0, `grep -c " 1003 passed" ../fdd-6.4.txt` prints `1` and `grep -c " 27 skipped" ../fdd-6.4.txt` prints `1`.

  For 6.2 to 6.4: if a test fails, run it alone in that engine, 20 times: `pnpm exec playwright test <its file> -g "<its title, without the describe part>" --project=<the engine> --repeat-each=20 --retries=0 --reporter=line > ../fdd-repeat.txt`. Then stop and report both files. The flaky tests that `tagify-ci-and-prs` lists are reported like any other failure; the orchestrating session decides.
- [x] 6.5 Run `pnpm run test:dist --reporter=line --retries=0 > ../fdd-6.5.txt` (pnpm passes the two options on to `playwright test`). It rebuilds `dist/`, `index.html` and `docs/examples/dist/` (`rollup -c`), then runs the suite against the build. Verify: it exits 0, `grep -c " 1013 passed" ../fdd-6.5.txt` prints `1` and `grep -c " 17 skipped" ../fdd-6.5.txt` prints `1`. Whatever the outcome, do task 6.6 next, before you stop or report.
- [x] 6.6 Run `git restore dist index.html docs/examples/dist`. Verify: it exits 0, and then `git status --short -- dist docs index.html` prints nothing.
- [x] 6.7 Run `node openspec/changes/archive/2026-12-05-overhaul-test-suite/check-scenarios.mjs`, then `node openspec/changes/archive/2026-12-05-overhaul-test-suite/check-scenarios.mjs deferred`. Verify: both exit 0.
- [x] 6.8 Open `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`. In the table of the section "Fixed since", the last row starts with `| 2026-12-06 | edit-tags (decision 17) | In a mix field`; below it come a blank line and the heading `## Anything not decided here`. Insert these five rows directly below that last row, above the blank line, in this order. Replace each `YYYY-MM-DD` with today's date, the day you apply this task (for example `2026-12-08`):

  ```
  | YYYY-MM-DD | dropdown 4.5, recipes 1.1 (decision 10, #1363) | A whitelist item that is the number `0` is chosen like any other: `selectOption` tests the item with `== null` and adds it with `??` (the change `fix-dropdown-defects`, as are the rows below) |
  | YYYY-MM-DD | deferred 1.4 (#208) | A string item of the whitelist chosen after typing, which the list holds as `{ value }`, is added as the string, so its delimiters split it as without typed text |
  | YYYY-MM-DD | dropdown 2.8, keyboard 1.6 (decision 1) | `autoComplete.tabKey` defaults to `true` (two Tabs: complete, then add); `false` makes one Tab add the highlighted suggestion, as Enter does, and the focus stays in the field. `rightKey` no longer plays a part in what Tab does |
  | YYYY-MM-DD | dropdown 2.9 (decision 2, #1480, #293) | Tab with nothing typed gives the key back to the browser, also while the list is open with a highlighted suggestion: the focus moves on and nothing is copied into the input |
  | YYYY-MM-DD | dropdown 2.10, keyboard 1.14 (decision 3) | The right arrow key completes the suggested text with the default settings, when no tag follows the input and no text follows the caret; with the caret inside the text it moves the caret, also with `allowCaretBetweenTags: false` (a new test pins it) |
  ```

  Verify: `git diff --numstat -- openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md` prints one line: `5`, `0` and the path, separated by tabs.
- [x] 6.9 Run `git grep -c "test.fail(" -- "tests/*.spec.js"`. Verify: it prints exactly these twelve lines, which add up to 69 (75 before this change); `tests/add-tags.spec.js` is not among them:

  ```
  tests/api.spec.js:1
  tests/dropdown.spec.js:2
  tests/events.spec.js:2
  tests/focus.spec.js:4
  tests/keyboard.spec.js:6
  tests/mix-mode.spec.js:19
  tests/original-field.spec.js:7
  tests/readonly.spec.js:7
  tests/recipes.spec.js:3
  tests/remove-tags.spec.js:1
  tests/select-mode.spec.js:15
  tests/templates.spec.js:2
  ```

- [x] 6.10 Run `git status --short`. Verify: it prints exactly these eight lines, and nothing else. `tasks.md` is among them because tasks 0.2 to 6.9 are ticked; this check does not depend on whether 6.10 itself is ticked yet.

  ```
   M README.md
   M openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md
   M openspec/changes/fix-dropdown-defects/tasks.md
   M src/parts/defaults.js
   M src/parts/suggestions.js
   M tests/add-tags.spec.js
   M tests/dropdown.spec.js
   M tests/recipes.spec.js
  ```

## 7. For the maintainer, after the tasks are applied

- [x] 7.1 **(maintainer)** (Confirmed as written in the description of #1543 on 2026-12-11.) Confirm or change the release-notes lines of `design.md`, decision 4, and put them in the notes of the next release. Record the answer here.
- 7.2 **(maintainer)** Dropped by the maintainer on 2026-12-11, who relied on the three engines of the automated suite: In a desktop browser, on a page that loads `src/` (or the branch's `index.html` after `pnpm run test:dist`): type the start of a suggestion and press the right arrow key with the caret at the end, then with the caret inside the text; and with `autoComplete.tabKey: false`, press Tab on a highlighted suggestion. Note in `design.md`, under "Not verified", what you saw.

## 8. Review follow-ups of #1543

- [x] 8.1 **(maintainer)** Answer open questions 7 to 11 of `design.md` (the review of #1543, 2026-12-10). (Answered on 2026-12-11: every recommendation.)
- [x] 8.2 Applied by the orchestrating session on 2026-12-11, not by an applier (three small edits it had proven itself): in `src/parts/suggestions.js`, `selectOption` adds a whitelist string whole with `enforceWhitelist` and unwraps only strings (questions 7 and 9), and `onKeyDown` reads the text after the caret before the hook (question 8); the README rows of `tabKey` and `rightKey` (question 11); three tests, each red before the fix in the three engines.

## Workflow follow-up

- Before handing over the tasks, the orchestrating session makes the branch `fix/dropdown-defects` from `origin/next` and commits this change folder on it as `docs(openspec): Plan the change fix-dropdown-defects`. (Done on 2026-12-07.) It hands the tasks over only once task 0.1 is ticked and committed.
- After group 6, the orchestrating session makes the commits from the patches, without touching the working tree: for each patch in order, `git apply --cached openspec/changes/fix-dropdown-defects/reference/<patch>`, then `git commit` with its subject below and a body that says what was wrong and what happens now. Then `git diff -- src tests README.md` must print nothing. Last, one commit `docs(openspec): Record the defects fixed by fix-dropdown-defects` with `decisions.md` and this file.

  | Patch | Commit subject |
  |---|---|
  | 01 | `fix: Let the whitelist item 0 be chosen from the suggestions (#1363)` |
  | 02 | `fix: Split a string suggestion with a delimiter also after typing (#208)` |
  | 03 | `fix!: Make autoComplete.tabKey choose between one Tab and two` |
  | 04 | `fix: Leave the field on Tab with nothing typed while the list is open (#1480)` |
  | 05 | `fix: Complete the suggested text with the right arrow key by default` |

- The pull request into `next` carries the release-notes lines of decision 4 of `design.md` (`tagify-ci-and-prs`), and says that patch 03 is breaking.
- After the merge, the change is archived in its own pull request (`tagify-openspec`, "Archiving").
