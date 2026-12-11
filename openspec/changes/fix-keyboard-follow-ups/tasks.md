# Tasks

## Rules for whoever applies these tasks

1. **Where.** Work in the worktree and on the branch `fix/keyboard-follow-ups` that the orchestrating session gives you (`.agents/skills/tagify-openspec/APPLYING.md`). It is made from `origin/next` and already holds this change folder in its own commits. Run every command from the root folder of that worktree.
2. **How commands are run.** The commands are written for a POSIX shell (Git Bash on Windows). Run them one at a time, in the order given, without pipes. "Exits 0" means the exit code of that command. Copy each command exactly as written, quotes included: `'src/*'` must reach `git` with its `*`. Playwright prints thousands of lines; you never pipe them, you write them to a file and count lines in that file with `grep -c` (rule 4).
3. **RTK.** Run `rtk --version` once before task 0.2. If it prints a version, a hook of your shell rewrites commands and shortens their output, so the outputs that the tasks quote (`4 failed`, `1 file changed`) do not appear. Then put `rtk proxy ` in front of every command of this file, `git`, `grep`, `pnpm` and `node` included (`rtk proxy git status --short`). A redirect such as `> ../kfu-1.2.txt` stays at the end of the command. If `rtk --version` fails, run the commands as written.
4. **Playwright.** Every Playwright command in this file already has `--reporter=line --retries=0` and writes its output to a file in the parent folder of the worktree (`> ../kfu-<task>.txt`), so that the file never shows in `git status`. You then check that file with `grep -c`, which prints the number of matching lines. The closing summary has one line per outcome, such as `  4 failed`, `  1 skipped` and `  143 passed (56.3s)`. A run with no failure has no `failed` line.
5. **Time.** A Playwright command of groups 1 to 4 takes up to 3 minutes. A complete engine (tasks 5.2 to 5.4) takes about 4 minutes in Chromium and 6 in Firefox and in WebKit, longer on a busy machine. Give every Playwright command a timeout of at least 20 minutes, or run it in the background and wait until it has ended. Never start the next command before the previous one has ended: only one Playwright run at a time on this machine.
6. **The files you change, and only these:**
   - `src/parts/events.js`, `src/parts/suggestions.js`, `tests/keyboard.spec.js`, `tests/dropdown.spec.js`, `tests/remove-tags.spec.js` and `README.md`: only with the `git apply` commands of this file, never by hand;
   - `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`: by hand, only the rows of task 5.9;
   - this file, `openspec/changes/fix-keyboard-follow-ups/tasks.md`, to tick tasks and to write the notes that rule 11 asks for.

   Do not edit `dist/`, `docs/` or `index.html`. Do not change an assertion, and do not add `test.skip`, `test.fixme` or a mark.
7. **Ticking.** Tick a task (change its `- [ ]` to `- [x]`) right after its `Verify:` holds, before you start the next task. Do not tick a `(maintainer)` task. From your first tick on, `git status --short` lists ` M openspec/changes/fix-keyboard-follow-ups/tasks.md`; the tasks below say so where they check it.
8. **Stop rule.** If a command fails or a `Verify:` does not hold, stop: leave the working tree as it is and report the task number, the command and its complete output (for a Playwright command, the complete file it wrote). A failure that a task announces as expected is not a failure. Any other failure is, and so is an announced failure that does not happen. The one exception is rule 11.
9. **Never commit, push or open a pull request.** The session that orchestrates does that (`tagify-ci-and-prs`), one commit per group, from the patches (see "Workflow follow-up").
10. **Order.** Do the groups in the order 0, 1, 2, 3, 4, 5: each patch is made on top of the one before. Groups 1 to 4 each have four tasks: apply the tests and the README part of the patch, see the new tests fail, apply the source part, see the same file pass. No mark is involved: the new tests fail with an ordinary assertion error, and the tasks say which.
11. **The known flaky test.** `the frame of the field › Backspace while the frame of the field has the focus never reaches the original field, in select mode, where it removes the value` (`tests/select-mode.spec.js`) fails now and then in Firefox and in WebKit under load, before and after this change. It is in the runs of tasks 5.3 and 5.4. If it is the only failed test of such a run, that run exits 1 and shows `  1 failed` and one `passed` fewer than the task says. Then run it alone in the engine named in front of it in the list of failed tests (`[firefox]` or `[webkit]`), for example for Firefox:

   `pnpm exec playwright test tests/select-mode.spec.js -g "Backspace while the frame of the field has the focus never reaches the original field, in select mode, where it removes the value" --project=firefox --repeat-each=20 --retries=0 --reporter=line > ../kfu-repeat-<task>.txt`

   If `grep -c " 20 passed" ../kfu-repeat-<task>.txt` prints `1`, write under the task one line, `Flaky: <engine>, alone 20 of 20 passed`, tick the task and go on, and name both files in your report. Otherwise stop (rule 8). Any other failed test is a stop.

## 0. Before anything is applied

- [x] 0.1 (Answered on 2026-12-11: every recommendation; no patch changes.) **(maintainer)** Answer the three open questions of `design.md` ("Open Questions") and record the answers there. The patches follow the recommendations; an answer that differs from a recommendation can change patch 03 (question 1) or add work (questions 2 and 3): the orchestrating session then regenerates that patch and this file. The orchestrating session ticks this task and commits the answers before handing the tasks over. The applier does not start while this task is unticked.
- [x] 0.2 Run `git status --short`. Verify: it prints nothing. (You have not ticked anything yet; this file is unmodified.)
- [x] 0.3 Run `git branch --show-current`. Verify: it prints `fix/keyboard-follow-ups`.
- [x] 0.4 Run `git merge-base --is-ancestor origin/next HEAD`. Verify: it exits 0 and prints nothing.
- [x] 0.5 Run `git diff --name-only origin/next HEAD`. Verify: every line it prints starts with `openspec/changes/fix-keyboard-follow-ups/`.
- [x] 0.6 If the folder `node_modules` does not exist in the worktree root, run `pnpm install --frozen-lockfile --prefer-offline`; if it exists, run nothing. Then run `pnpm exec playwright --version`. Verify: the last command prints `Version 1.65.1`.
- [x] 0.7 Run `git apply --check openspec/changes/fix-keyboard-follow-ups/reference/01-x-button-enter-space-moves-the-focus.patch`. Verify: it exits 0 and prints nothing.
- [x] 0.8 Run `git grep -c "test.fail(" -- "tests/*.spec.js"`. Verify: it prints exactly these ten lines, which add up to 61:

  ```
  tests/api.spec.js:1
  tests/dropdown.spec.js:2
  tests/events.spec.js:2
  tests/focus.spec.js:3
  tests/mix-mode.spec.js:19
  tests/original-field.spec.js:7
  tests/readonly.spec.js:7
  tests/recipes.spec.js:3
  tests/select-mode.spec.js:15
  tests/templates.spec.js:2
  ```

## 1. Enter or Space on a focused × moves the focus on

- [x] 1.1 Run `git apply --exclude='src/*' openspec/changes/fix-keyboard-follow-ups/reference/01-x-button-enter-space-moves-the-focus.patch`. This changes two rows and the assertions of the table of keys on a focused tag, adds two tests to `tests/keyboard.spec.js`, and adds a few words to the row `a11y.*focusableTags*` of `README.md`. Verify: it exits 0, and then `git diff --shortstat -- src tests README.md` prints ` 2 files changed, 19 insertions(+), 6 deletions(-)`.
- [x] 1.2 Run `pnpm exec playwright test tests/keyboard.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../kfu-1.2.txt`. This run is expected to fail. Verify all of:
  - the Playwright command exits 1;
  - `grep -c " 12 failed" ../kfu-1.2.txt` prints `1`;
  - `grep -c " 191 passed" ../kfu-1.2.txt` prints `1`;
  - `grep -c "Expected: focused" ../kfu-1.2.txt` prints `12` (each failure is a `toBeFocused()` that did not hold);
  - the list of failed tests at the end of `../kfu-1.2.txt` names these four tests, once in each engine (`[chromium]`, `[firefox]`, `[webkit]`), and no other test: ``accessibility › with `a11y.focusableTags`, Enter on the focused × button of the tag `b` leaves the tags a, c and the focus on the tag c``, ``accessibility › with `a11y.focusableTags`, Space on the focused × button of the tag `b` leaves the tags a, c and the focus on the tag c``, ``accessibility › with `a11y.focusableTags`, Enter on the focused × button of the last tag removes it and focuses the empty input`` and ``accessibility › with `a11y.focusableTags`, Space on the focused × button of the last tag removes it and focuses the empty input``.
- [x] 1.3 Run `git apply --include='src/*' openspec/changes/fix-keyboard-follow-ups/reference/01-x-button-enter-space-moves-the-focus.patch`. Verify: it exits 0, and then `git diff --shortstat -- src` prints ` 1 file changed, 8 insertions(+), 3 deletions(-)` (the file is `src/parts/events.js`).
- [x] 1.4 Run `pnpm exec playwright test tests/keyboard.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../kfu-1.4.txt`. Verify: it exits 0, `grep -c " 203 passed" ../kfu-1.4.txt` prints `1` and `grep -c " 1 skipped" ../kfu-1.4.txt` prints `1`.

## 2. ArrowRight in typed text

- [x] 2.1 Run `git apply --exclude='src/*' openspec/changes/fix-keyboard-follow-ups/reference/02-arrow-right-in-typed-text.patch`. This adds one test to `tests/keyboard.spec.js` and changes the rows `autoComplete.rightKey` and `allowCaretBetweenTags` of `README.md`. Verify: it exits 0, and then `git diff --shortstat -- src tests README.md` prints ` 3 files changed, 45 insertions(+), 11 deletions(-)`.
- [x] 2.2 Run `pnpm exec playwright test tests/keyboard.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../kfu-2.2.txt`. This run is expected to fail. Verify all of:
  - the Playwright command exits 1;
  - `grep -c " 3 failed" ../kfu-2.2.txt` prints `1`;
  - `grep -c " 203 passed" ../kfu-2.2.txt` prints `1`;
  - the list of failed tests at the end of `../kfu-2.2.txt` names this test once in each engine, and no other test: `the arrow keys, Backspace and Escape › ArrowRight in text typed between two tags moves the caret inside the text, and the input stays before the next tag`. (The error is on the input text: `Received: "Z"` in Chromium, where the text became a tag; `Received: "Zxy"` in Firefox and WebKit, where the caret went to its start.)
- [x] 2.3 Run `git apply --include='src/*' openspec/changes/fix-keyboard-follow-ups/reference/02-arrow-right-in-typed-text.patch`. Verify: it exits 0, and then `git diff --shortstat -- src` prints ` 1 file changed, 10 insertions(+), 4 deletions(-)`.
- [x] 2.4 Run `pnpm exec playwright test tests/keyboard.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../kfu-2.4.txt`. Verify: it exits 0, `grep -c " 206 passed" ../kfu-2.4.txt` prints `1` and `grep -c " 1 skipped" ../kfu-2.4.txt` prints `1`.

## 3. Shift+Tab in the open list

- [x] 3.1 Run `git apply --exclude='src/*' openspec/changes/fix-keyboard-follow-ups/reference/03-shift-tab-in-the-list.patch`. This adds two tests to `tests/dropdown.spec.js` (the first a loop of two) and one sentence to the row `autoComplete.tabKey` of `README.md`. Verify: it exits 0, and then `git diff --shortstat -- src tests README.md` prints ` 4 files changed, 75 insertions(+), 13 deletions(-)`.
- [x] 3.2 Run `pnpm exec playwright test tests/dropdown.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../kfu-3.2.txt`. This run is expected to fail. Verify all of:
  - the Playwright command exits 1;
  - `grep -c " 9 failed" ../kfu-3.2.txt` prints `1`;
  - `grep -c " 420 passed" ../kfu-3.2.txt` prints `1`;
  - `grep -c "Expected: focused" ../kfu-3.2.txt` prints `9`;
  - the list of failed tests at the end of `../kfu-3.2.txt` names these three tests, once in each engine, and no other test: `the Tab key › by default, Shift+Tab on a highlighted suggestion leaves the field backwards, and completes and chooses nothing`, ``the Tab key › with `autoComplete.tabKey: false`, Shift+Tab on a highlighted suggestion leaves the field backwards, and completes and chooses nothing`` and ``the Tab key › with `a11y.focusableTags`, Shift+Tab on a highlighted suggestion moves the focus back to the × button of the tag before the input``.
- [x] 3.3 Run `git apply --include='src/*' openspec/changes/fix-keyboard-follow-ups/reference/03-shift-tab-in-the-list.patch`. Verify: it exits 0, and then `git diff --shortstat -- src` prints ` 2 files changed, 15 insertions(+), 5 deletions(-)` (the second file is `src/parts/suggestions.js`).
- [x] 3.4 Run `pnpm exec playwright test tests/dropdown.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../kfu-3.4.txt`. Verify: it exits 0, and `grep -c " 429 passed" ../kfu-3.4.txt` prints `1`.

## 4. Backspace in the open list reads the text when the key is pressed

- [x] 4.1 Run `git apply --exclude='src/*' openspec/changes/fix-keyboard-follow-ups/reference/04-list-backspace-reads-the-text-at-once.patch`. This adds one test to `tests/remove-tags.spec.js`. Verify: it exits 0, and then `git diff --shortstat -- src tests README.md` prints ` 6 files changed, 92 insertions(+), 14 deletions(-)`.
- [x] 4.2 Run `pnpm exec playwright test tests/remove-tags.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../kfu-4.2.txt`. This run is expected to fail. Verify all of:
  - the Playwright command exits 1;
  - `grep -c " 1 failed" ../kfu-4.2.txt` prints `1`;
  - `grep -c " 86 passed" ../kfu-4.2.txt` prints `1`;
  - the list of failed tests at the end of `../kfu-4.2.txt` names this test, in `[firefox]` only, and no other test: `Backspace › #910 with the suggestions open, the Backspace that deletes the last typed character removes no tag`.
- [x] 4.3 Run `git apply --include='src/*' openspec/changes/fix-keyboard-follow-ups/reference/04-list-backspace-reads-the-text-at-once.patch`. Verify: it exits 0, and then `git diff --shortstat -- src` prints ` 2 files changed, 19 insertions(+), 8 deletions(-)`.
- [x] 4.4 Run `pnpm exec playwright test tests/remove-tags.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../kfu-4.4.txt`. Verify: it exits 0, and `grep -c " 87 passed" ../kfu-4.4.txt` prints `1`.

## 5. Prove it and record it

- [x] 5.1 Run `git status --short`. Verify: it prints exactly these seven lines, and nothing else:

  ```
   M README.md
   M openspec/changes/fix-keyboard-follow-ups/tasks.md
   M src/parts/events.js
   M src/parts/suggestions.js
   M tests/dropdown.spec.js
   M tests/keyboard.spec.js
   M tests/remove-tags.spec.js
  ```
- [x] 5.2 Run `pnpm exec playwright test --project=chromium --reporter=line --retries=0 > ../kfu-5.2.txt` (about 4 minutes). Verify: it exits 0, `grep -c " 1041 passed" ../kfu-5.2.txt` prints `1` and `grep -c " 18 skipped" ../kfu-5.2.txt` prints `1`.
- [x] 5.3 Run `pnpm exec playwright test --project=firefox --reporter=line --retries=0 > ../kfu-5.3.txt` (about 6 minutes). Verify: it exits 0, `grep -c " 1040 passed" ../kfu-5.3.txt` prints `1` and `grep -c " 19 skipped" ../kfu-5.3.txt` prints `1`. Rule 11 applies.
- [x] 5.4 Run `pnpm exec playwright test --project=webkit --reporter=line --retries=0 > ../kfu-5.4.txt` (about 6 minutes). Verify: it exits 0, `grep -c " 1032 passed" ../kfu-5.4.txt` prints `1` and `grep -c " 27 skipped" ../kfu-5.4.txt` prints `1`. Rule 11 applies.

  For 5.2 to 5.4, any failure other than the one of rule 11: run that test alone in that engine, 20 times, `pnpm exec playwright test <its file> -g "<its title, without the describe part>" --project=<the engine> --repeat-each=20 --retries=0 --reporter=line > ../kfu-repeat.txt`, then stop and report both files. The flaky tests that `tagify-ci-and-prs` lists are reported like any other failure; the orchestrating session decides.
- [x] 5.5 Run `pnpm run test:dist --reporter=line --retries=0 > ../kfu-5.5.txt` (pnpm passes the two options on to `playwright test`). It rebuilds `dist/`, `index.html` and `docs/examples/dist/` (`rollup -c`), then runs the suite against the build. Verify: it exits 0, `grep -c " 1042 passed" ../kfu-5.5.txt` prints `1` and `grep -c " 17 skipped" ../kfu-5.5.txt` prints `1`. Whatever the outcome, do task 5.6 next, before you stop or report.
- [x] 5.6 Run `git restore dist index.html docs/examples/dist`. Verify: it exits 0, and then `git status --short -- dist docs index.html` prints nothing.
- [x] 5.7 Run `pnpm exec playwright test tests/keyboard.spec.js tests/dropdown.spec.js tests/remove-tags.spec.js -g "focused × button of|ArrowRight in text typed between|Shift\+Tab on a highlighted|with the suggestions open, the Backspace" --project=chromium --project=firefox --project=webkit --repeat-each=20 --retries=0 --reporter=line > ../kfu-5.7.txt`. These are the tests of this change (16 per engine), 20 times each, in one run of about 9 minutes. Verify: it exits 0 and `grep -c " 960 passed" ../kfu-5.7.txt` prints `1`.
- [x] 5.8 Run `node openspec/changes/archive/2026-12-05-overhaul-test-suite/check-scenarios.mjs`, then `node openspec/changes/archive/2026-12-05-overhaul-test-suite/check-scenarios.mjs deferred`. Verify: both exit 0. The exit code is the only criterion: lines such as `mix-mode, batch 4: 15 rows, 14 tested, 1 not written, 0 missing` are normal.
- [x] 5.9 Open `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`. In the table of the section "Fixed since", the last row starts with `| 2026-12-08 | remove-tags 1.3 (#910) | Firefox: Backspace reads the input's text`; below it come a blank line and the heading `## Anything not decided here`. Insert these four rows directly below that last row, above the blank line, in this order. Replace each `YYYY-MM-DD` with today's date, the day you apply this task:

  ```
  | YYYY-MM-DD | keyboard (open question 5 of `fix-keyboard-and-focus-defects`) | With `a11y.focusableTags`, Enter or Space on a focused × removes its tag and focuses the next tag, or the input, as Backspace does; the focus used to end on `<body>` (the change `fix-keyboard-follow-ups`, as are the rows below) |
  | YYYY-MM-DD | keyboard (open question 1 of `fix-keyboard-and-focus-defects`) | ArrowRight moves only an empty input between the tags; with typed text it moves the caret inside the text (the README rows of `allowCaretBetweenTags` and `autoComplete.rightKey` say so) |
  | YYYY-MM-DD | dropdown (open question 10 of `fix-dropdown-defects`) | Shift+Tab in the open list completes and chooses nothing, whatever `autoComplete.tabKey` says: the browser moves the focus backwards, and the blur adds the typed text as on any blur |
  | YYYY-MM-DD | remove-tags 1.3 (#910), with the list open | Firefox: Backspace in the open list reads the input's text when the key is pressed, so the Backspace that deletes the last typed character no longer also removes a tag |
  ```

  Verify: `git diff --numstat -- openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md` prints one line: `4`, `0` and the path, separated by tabs.
- [x] 5.10 Run `git grep -c "test.fail(" -- "tests/*.spec.js"`. Verify: it prints exactly the ten lines of task 0.8, which add up to 61 (this change adds and removes no mark).
- [x] 5.11 Run `git status --short`. Verify: it prints exactly these eight lines, and nothing else. `tasks.md` is among them because tasks 0.2 to 5.10 are ticked; this check does not depend on whether 5.11 itself is ticked yet.

  ```
   M README.md
   M openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md
   M openspec/changes/fix-keyboard-follow-ups/tasks.md
   M src/parts/events.js
   M src/parts/suggestions.js
   M tests/dropdown.spec.js
   M tests/keyboard.spec.js
   M tests/remove-tags.spec.js
  ```

## 6. For the maintainer, after the tasks are applied

- [ ] 6.1 **(maintainer)** In a desktop browser (Chrome, Firefox, and Safari if at hand), on a page that loads `src/`: with `a11y: { focusableTags: true }`, press Enter and Space on the focused × of a tag in the middle and of the last tag; with a whitelist, type two letters and press Shift+Tab while the list is open; in Firefox, type one letter with the list open and press Backspace. Note in `design.md`, under "Not verified", what you saw.
- [ ] 6.2 **(maintainer)** Confirm or change the release-notes lines of `design.md`, decision 4, and put them in the notes of the next release. Record the answer here.

## Workflow follow-up

- Before handing over the tasks, the orchestrating session makes the branch `fix/keyboard-follow-ups` from `origin/next` and commits this change folder on it as `docs(openspec): Plan the change fix-keyboard-follow-ups`. (Done on 2026-12-11.) It hands the tasks over only once task 0.1 is ticked and committed.
- After group 5, the orchestrating session makes the commits from the patches, without touching the working tree: for each patch in order, `git apply --cached openspec/changes/fix-keyboard-follow-ups/reference/<patch>`, then `git commit` with its subject below and a body that says what was wrong and what happens now. Then `git diff -- src tests README.md` must print nothing. Last, one commit `docs(openspec): Record the defects fixed by fix-keyboard-follow-ups` with `decisions.md` and this file.

  | Patch | Commit subject |
  |---|---|
  | 01 | `fix: Move the focus on after Enter or Space on a focused × button` |
  | 02 | `fix: Move only an empty input between the tags with ArrowRight` |
  | 03 | `fix: Let Shift+Tab leave the field while the suggestions are open` |
  | 04 | `fix: Read the typed text when Backspace is pressed in the suggestions list (#910)` |

- The pull request into `next` carries the release-notes lines of decision 4 (`tagify-ci-and-prs`).
- After the merge, the change is archived in its own pull request (`tagify-openspec`, "Archiving").
