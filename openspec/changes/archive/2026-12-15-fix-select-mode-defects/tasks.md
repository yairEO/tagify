# Tasks

## Rules for whoever applies these tasks

1. **This file wins.** `AGENTS.md` and `.agents/skills/tagify-openspec/APPLYING.md` are background. Where they say something else, do what this file says: the worktree already exists (do not create one), you do not commit, push or open a pull request, and you need no skill file: every command you need is written here.
2. **Where.** The orchestrating session gives you the path of a worktree on the branch `fix/select-mode-defects`; this file calls it ROOT. Write ROOT with forward slashes (`C:/Users/…`). If you were given no path, stop and say so. Use the Bash tool only, never PowerShell (PowerShell writes the output files in another encoding, and `grep` then finds nothing). The Bash tool forgets the folder between calls, so begin every Bash call with `cd "ROOT" && ` (ROOT replaced by the path). The paths `../fsm-<task>.txt` are files in the parent folder of ROOT, outside the worktree.
3. **Commands.** Every command of this file is written in a code block of its own. Copy it exactly, quotes and all. You make only these changes to it: the `cd "ROOT" && ` in front (rule 2), the `rtk proxy ` of rule 4 right after it, the N and M of rule 9, and the `<task>`, `<file>`, `<title part>` and `<project>` of rule 10. You substitute nothing else by hand. For example `git status --short; echo "exit $?"` becomes `cd "C:/…/wt" && rtk proxy git status --short; echo "exit $?"`. Each command of the tasks ends with `; echo "exit $?"`, which prints its exit code as a last line `exit N`; "prints only `exit 0`" and "prints exactly" mean nothing else is printed, except that a line starting with `warning:` or `rtk:` does not count (name each such line once in the report); nothing else is ignored. Run the commands one at a time, in the order given: one command per Bash call, and never several tool calls in one message. Never add a shell pipe; a `|` inside quotes, as in `" 1049 passed| 18 skipped"`, is part of a pattern and stays. A few commands of the rules themselves (`rtk proxy git --version`, `cat`, `tail`) have no `echo`; that is right.
4. **RTK.** Before task 0.2, run `rtk proxy git --version`. If it prints a line that starts with `git version`, a hook may rewrite commands and shorten their output (Playwright's summary among them): then put `rtk proxy ` in front of every command of this file that starts with `git`, `grep`, `pnpm`, `node`, `cat` or `tail` (for example `rtk proxy git status --short; echo "exit $?"`), and never in front of `sed` or `echo`. If it fails or prints anything else, use the commands as written.
5. **Long commands run in the background.** A command marked **(background)** takes minutes: run it with the Bash tool's background option. Then wait for the notice that it has ended: end your turn with one line such as `Waiting for task 1.2.` (a pause, not your report); the notice wakes you when the command ends. If no notice comes within 60 minutes, read the output file once with `cat`; if it has no line `exit N`, stop and report. Do not poll, sleep, or start another command while it runs, and never run two Playwright commands at once. The command's own output is in a file whose path the notice gives: read it with `cat "<that path>"`, the path in double quotes and with forward slashes. Its last line is `exit N`, the exit code of the command; it decides, whatever the notice itself says about an exit code. (The test results themselves go to `../fsm-<task>.txt`.)
6. **Reading a test run.** In `../fsm-<task>.txt`:
   - The closing summary has one line per outcome, each starting with two spaces: `  6 failed`, `  3 skipped`, `  270 passed (1.4m)`. A run with no failure has no `failed` line. The patterns of this file start with one space (`" 270 passed"`), which matches.
   - `Expected to fail, but passed.` appears once for each test that failed only because its mark is no longer true.
   - The list of failed tests is the block right under `  N failed`: one line per failed test and engine, starting with four spaces and the engine in brackets. A task prints it with a `grep -E` command and gives the exact lines to expect. Each of these lines ends with one space; compare without that space. The `›` in them is one character, and task 8.2 also has `…`; if the terminal shows either as other characters, that is the display: compare the rest of the line.
   - `grep -c` prints how many lines match; when it prints `0` it also exits 1.
7. **Expected outputs.** An expected output is shown in a code block, indented by two spaces for display only: the real lines have no such indent. In `git status --short` each line starts with exactly one space before `M`. Compare the lines of a block as a set: the order does not matter, the number of lines does.
8. **The files that change, and only these:**
   - `src/tagify.js`, `src/parts/events.js`, `src/parts/suggestions.js`, `tests/select-mode.spec.js`, `tests/focus.spec.js`, `README.md`, `.agents/skills/tagify-internals/SKILL.md` and `.agents/skills/tagify-ci-and-prs/SKILL.md`: only through the `git apply` commands of this file;
   - `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`: only through the commands of task 10.11;
   - this file, `openspec/changes/fix-select-mode-defects/tasks.md`: only to tick tasks (rule 9).

   Do not change anything else: no assertion, no `test.skip`, `test.fixme` or mark, and not `dist/`, `docs/` or `index.html`, except that `pnpm run test:dist` (task 10.6) rewrites them and task 10.8 restores them. On a stop in task 10.6 or 10.7, do not restore them: say in the report that they are modified.
9. **Ticking.** Right after a task's Verify holds, tick it with its own command. For task N.M (for example 3.2) run, with N and M replaced:
   ```
   sed -i "s/^- \[ \] N\.M /- [x] N.M /" openspec/changes/fix-select-mode-defects/tasks.md; echo "exit $?"
   ```
   then check it with this command, which must print `1` and `exit 0`:
   ```
   grep -c "^- \[x\] N\.M " openspec/changes/fix-select-mode-defects/tasks.md; echo "exit $?"
   ```
   Keep the backslashes exactly as shown. "Tick" anywhere in this file means these two commands. Do not tick a task marked **(maintainer)**. Task 0.2 is the last one that sees `tasks.md` unchanged: from the tick of 0.2 on, `git status --short` also lists ` M openspec/changes/fix-select-mode-defects/tasks.md`, and the tasks expect it.
10. **Stop rule.** If a command fails or a Verify does not hold, stop: leave the working tree as it is and report (rule 12). A failure that a task announces is not a failure; any other one is, and so is an announced failure that does not happen. Two exceptions, for test runs only (a command that writes `../fsm-<task>.txt`):
   - **A crash.** If a test run does not meet its task's Verify (an expected `exit 1` alone is not that), run this, with `<task>` replaced by the task number:
     ```
     grep -c -E "Target crashed|Page crashed|worker process exited unexpectedly" ../fsm-<task>.txt; echo "exit $?"
     ```
     If it prints a number of 1 or more, the browser was killed: run the same test command once more, then check that task's Verify on the new run. If it holds, go on, and put `Rerun after a crash` under that task in your report. If it does not, stop.
   - **A known flaky test, in tasks 10.2, 10.3, 10.4 and 10.6 only.** If such a run ends with `exit 1`, run these two:
     ```
     grep -c " 1 failed" ../fsm-<task>.txt; echo "exit $?"
     ```
     ```
     grep -E "^    \[(chromium|firefox|webkit|dist)\] " ../fsm-<task>.txt; echo "exit $?"
     ```
     If the first prints `1` and the one line of the second contains `#563 custom` or `#262 #233 in a`, run that test alone, 20 times, in the project of the task (10.2 `chromium`, 10.3 `firefox`, 10.4 `webkit`, 10.6 `dist`) **(background)**:
     ```
     pnpm exec playwright test <file> -g "<title part>" --project=<project> --repeat-each=20 --reporter=line --retries=0 > ../fsm-flaky.txt; echo "exit $?"
     ```
     with `<file>` `tests/templates.spec.js` and `<title part>` `#563 custom`, or `<file>` `tests/dropdown.spec.js` and `<title part>` `#262 #233 in a`. Then:
     ```
     grep -c " 20 passed" ../fsm-flaky.txt; echo "exit $?"
     ```
     If it prints `1`, the task counts as done: tick it, name the test in your report, and go on (after 10.6, with 10.7). Otherwise stop.

   Any other failure is a stop. Where a task's text and its Verify seem to disagree, the Verify decides.
11. **Order.** Do the tasks in the order of this file. Each patch is applied on top of the one before. Patch 00 (tasks 0.11 and 0.12) comes first: it fixes a flaky test that every later run contains. Groups 1 to 8 each have four tasks: apply the source part of the patch, see the marked tests fail with `Expected to fail, but passed.`, apply the rest of the patch, see the same two files pass.
12. **The report.** When you stop, or after the last task:
   - one line per task you ran: its number, the `exit N` of each of its commands in order, and the counts its Verify asks about;
   - for a stop: the task, the command, its whole output if short, else the path of its output file, the last 40 lines of that file (`tail -n 40 <file>`), and its first error block: the lines from the first line that starts with `  1) ` up to, not including, the first line that starts with `  2) `, at most 60 lines;
   - every place where something came out differently from this file, or where you had to choose between two readings.

## 0. Before anything is applied

- [x] 0.1 **(maintainer)** (Answered on 2026-12-13: every recommendation accepted, no patch changed.) Answer the open questions of `design.md` and record the answers there. The orchestrating session ticks this task and commits the answers before handing the tasks over. The applier does not start while this task is unticked.
- [x] 0.2 Run:
  ```
  git status --short; echo "exit $?"
  ```
  Verify: it prints only `exit 0`. (Nothing is ticked yet.)
- [x] 0.3 Run:
  ```
  git rev-parse --show-toplevel; echo "exit $?"
  ```
  Verify: it prints the path ROOT (compare ignoring the case of the drive letter) and `exit 0`.
- [x] 0.4 Run:
  ```
  git branch --show-current; echo "exit $?"
  ```
  Verify: it prints `fix/select-mode-defects` and `exit 0`.
- [x] 0.5 Run:
  ```
  git merge-base --is-ancestor origin/next HEAD; echo "exit $?"
  ```
  Verify: it prints only `exit 0`.
- [x] 0.6 Run:
  ```
  git diff --name-only origin/next HEAD; echo "exit $?"
  ```
  Verify: it prints 16 lines that each start with `openspec/changes/fix-select-mode-defects/`, and `exit 0`.
- [x] 0.7 Run:
  ```
  test -d node_modules; echo "exit $?"
  ```
  If it prints `exit 0`, the packages are installed: tick this task and go on to 0.8. If it prints `exit 1`, run **(background)**:
  ```
  pnpm install --frozen-lockfile --prefer-offline > ../fsm-0.7.txt; echo "exit $?"
  ```
  Verify: its last line is `exit 0`. Run no other install command, here or later: a test run that reports `Executable doesn't exist` is a stop.
- [x] 0.8 Run:
  ```
  pnpm exec playwright --version; echo "exit $?"
  ```
  Verify: it prints `Version 1.66.0` (the version `package.json` pins; every count of this file was measured with it) and `exit 0`.
- [x] 0.9 Run (it checks only patch 01; each other patch is checked when it is applied):
  ```
  git apply --check openspec/changes/fix-select-mode-defects/reference/01-empty-field-click.patch; echo "exit $?"
  ```
  Verify: it prints only `exit 0`.
- [x] 0.10 Run:
  ```
  git grep -c "test.fail(" -- "tests/*.spec.js"; echo "exit $?"
  ```
  Verify: it prints exactly these nine lines (54 marks in all) and `exit 0`:
  ```
  tests/dropdown.spec.js:2
  tests/events.spec.js:2
  tests/focus.spec.js:3
  tests/mix-mode.spec.js:14
  tests/original-field.spec.js:7
  tests/readonly.spec.js:7
  tests/recipes.spec.js:3
  tests/select-mode.spec.js:14
  tests/templates.spec.js:2
  ```
- [x] 0.11 Run, in this order:
  ```
  git apply openspec/changes/fix-select-mode-defects/reference/00-frame-test-waits-for-the-list.patch; echo "exit $?"
  ```
  ```
  git diff --shortstat -- src tests README.md .agents; echo "exit $?"
  ```
  The first adds a wait to the test "Backspace while the frame of the field has the focus never reaches the original field, in select mode, where it removes the value" of `tests/select-mode.spec.js`, and removes that test from the known flaky tests of `.agents/skills/tagify-ci-and-prs/SKILL.md`. Verify: the first prints only `exit 0`; the second prints ` 2 files changed, 2 insertions(+), 1 deletion(-)` and `exit 0`.
- [x] 0.12 Run **(background)**:
  ```
  pnpm exec playwright test tests/select-mode.spec.js -g "Backspace while the frame of the field has the focus never reaches the original field, in select mode" --project=chromium --project=firefox --project=webkit --repeat-each=40 --reporter=line --retries=0 > ../fsm-0.12.txt; echo "exit $?"
  ```
  Verify: its last line is `exit 0`. Then run:
  ```
  grep -c " 120 passed" ../fsm-0.12.txt; echo "exit $?"
  ```
  Verify: it prints `1` and `exit 0`.

## 1. A click in an empty field (#1437)

- [x] 1.1 Run, in this order:
  ```
  git apply --include='src/*' openspec/changes/fix-select-mode-defects/reference/01-empty-field-click.patch; echo "exit $?"
  ```
  ```
  git diff --shortstat -- src; echo "exit $?"
  ```
  Verify, after both commands: the first prints only `exit 0`; the second prints ` 1 file changed, 5 insertions(+), 2 deletions(-)` and `exit 0`.
- [x] 1.2 Run **(background)**:
  ```
  pnpm exec playwright test tests/select-mode.spec.js tests/focus.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fsm-1.2.txt; echo "exit $?"
  ```
  This run is expected to fail: its last line is `exit 1`. Then run each of these:
  ```
  grep -c " 6 failed" ../fsm-1.2.txt; echo "exit $?"
  ```
  ```
  grep -c " 270 passed" ../fsm-1.2.txt; echo "exit $?"
  ```
  ```
  grep -c "Expected to fail, but passed." ../fsm-1.2.txt; echo "exit $?"
  ```
  ```
  grep -E "^    \[(chromium|firefox|webkit)\] " ../fsm-1.2.txt; echo "exit $?"
  ```
  Verify all four: the first two print `1` and `exit 0`; the third prints `6` and `exit 0`; the fourth prints exactly these 6 lines and `exit 0`:
  ```
      [chromium] › tests\select-mode.spec.js:83:1 › #1437 clicking a field with an empty whitelist throws nothing 
      [chromium] › tests\select-mode.spec.js:99:1 › a second click on the empty input, within 500 ms of the focus and after Escape, throws nothing and opens the list again 
      [firefox] › tests\select-mode.spec.js:83:1 › #1437 clicking a field with an empty whitelist throws nothing 
      [firefox] › tests\select-mode.spec.js:99:1 › a second click on the empty input, within 500 ms of the focus and after Escape, throws nothing and opens the list again 
      [webkit] › tests\select-mode.spec.js:83:1 › #1437 clicking a field with an empty whitelist throws nothing 
      [webkit] › tests\select-mode.spec.js:99:1 › a second click on the empty input, within 500 ms of the focus and after Escape, throws nothing and opens the list again 
  ```
- [x] 1.3 Run, in this order:
  ```
  git apply --exclude='src/*' openspec/changes/fix-select-mode-defects/reference/01-empty-field-click.patch; echo "exit $?"
  ```
  ```
  git diff --shortstat -- src tests README.md .agents; echo "exit $?"
  ```
  The first removes the marks of the tests of task 1.2. Verify: the first prints only `exit 0`; the second prints ` 3 files changed, 7 insertions(+), 7 deletions(-)` and `exit 0`.
- [x] 1.4 Run **(background)**:
  ```
  pnpm exec playwright test tests/select-mode.spec.js tests/focus.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fsm-1.4.txt; echo "exit $?"
  ```
  Verify: its last line is `exit 0`. Then run:
  ```
  grep -c -E " 276 passed| 3 skipped" ../fsm-1.4.txt; echo "exit $?"
  ```
  Verify: it prints `2` and `exit 0`.

## 2. The focus after a choice or a removal (#1322)

- [x] 2.1 Run, in this order:
  ```
  git apply --include='src/*' openspec/changes/fix-select-mode-defects/reference/02-focus-after-a-choice.patch; echo "exit $?"
  ```
  ```
  git diff --shortstat -- src; echo "exit $?"
  ```
  Verify, after both commands: the first prints only `exit 0`; the second prints ` 2 files changed, 23 insertions(+), 6 deletions(-)` and `exit 0`.
- [x] 2.2 Run **(background)**:
  ```
  pnpm exec playwright test tests/select-mode.spec.js tests/focus.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fsm-2.2.txt; echo "exit $?"
  ```
  This run is expected to fail: its last line is `exit 1`. Then run each of these:
  ```
  grep -c " 14 failed" ../fsm-2.2.txt; echo "exit $?"
  ```
  ```
  grep -c " 262 passed" ../fsm-2.2.txt; echo "exit $?"
  ```
  ```
  grep -c "Expected to fail, but passed." ../fsm-2.2.txt; echo "exit $?"
  ```
  ```
  grep -E "^    \[(chromium|firefox|webkit)\] " ../fsm-2.2.txt; echo "exit $?"
  ```
  Verify all four: the first two print `1` and `exit 0`; the third prints `14` and `exit 0`; the fourth prints exactly these 14 lines and `exit 0`:
  ```
      [chromium] › tests\select-mode.spec.js:808:9 › where the focus goes › after a value is chosen with a click, the focus stays in the field 
      [chromium] › tests\select-mode.spec.js:808:9 › where the focus goes › after a value is chosen with Enter, the focus stays in the field 
      [chromium] › tests\select-mode.spec.js:821:5 › where the focus goes › #1322 the X button removes the value, and the focus stays in the field 
      [chromium] › tests\select-mode.spec.js:911:5 › with `userInput: false` › a click on the text of the value opens the list 
      [chromium] › tests\select-mode.spec.js:961:5 › the findings of the fuzz run › fuzz: Backspace in a field reached with Tab clears a value that was typed in it 
      [firefox] › tests\select-mode.spec.js:808:9 › where the focus goes › after a value is chosen with a click, the focus stays in the field 
      [firefox] › tests\select-mode.spec.js:808:9 › where the focus goes › after a value is chosen with Enter, the focus stays in the field 
      [firefox] › tests\select-mode.spec.js:821:5 › where the focus goes › #1322 the X button removes the value, and the focus stays in the field 
      [firefox] › tests\select-mode.spec.js:911:5 › with `userInput: false` › a click on the text of the value opens the list 
      [firefox] › tests\select-mode.spec.js:961:5 › the findings of the fuzz run › fuzz: Backspace in a field reached with Tab clears a value that was typed in it 
      [webkit] › tests\select-mode.spec.js:808:9 › where the focus goes › after a value is chosen with a click, the focus stays in the field 
      [webkit] › tests\select-mode.spec.js:808:9 › where the focus goes › after a value is chosen with Enter, the focus stays in the field 
      [webkit] › tests\select-mode.spec.js:821:5 › where the focus goes › #1322 the X button removes the value, and the focus stays in the field 
      [webkit] › tests\select-mode.spec.js:911:5 › with `userInput: false` › a click on the text of the value opens the list 
  ```
- [x] 2.3 Run, in this order:
  ```
  git apply --exclude='src/*' openspec/changes/fix-select-mode-defects/reference/02-focus-after-a-choice.patch; echo "exit $?"
  ```
  ```
  git diff --shortstat -- src tests README.md .agents; echo "exit $?"
  ```
  The first removes the marks of the tests of task 2.2. It also adds a test to `where the focus goes`, titled: with `userInput: false`, after a value is chosen with a click, the focus stays in the field. Verify: the first prints only `exit 0`; the second prints ` 4 files changed, 36 insertions(+), 19 deletions(-)` and `exit 0`.
- [x] 2.4 Run **(background)**:
  ```
  pnpm exec playwright test tests/select-mode.spec.js tests/focus.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fsm-2.4.txt; echo "exit $?"
  ```
  Verify: its last line is `exit 0`. Then run:
  ```
  grep -c -E " 279 passed| 3 skipped" ../fsm-2.4.txt; echo "exit $?"
  ```
  Verify: it prints `2` and `exit 0`.

## 3. Tab after typed text (#725, #903)

- [x] 3.1 Run, in this order:
  ```
  git apply --include='src/*' openspec/changes/fix-select-mode-defects/reference/03-tab-after-typed-text.patch; echo "exit $?"
  ```
  ```
  git diff --shortstat -- src; echo "exit $?"
  ```
  Verify, after both commands: the first prints only `exit 0`; the second prints ` 3 files changed, 29 insertions(+), 9 deletions(-)` and `exit 0`.
- [x] 3.2 Run **(background)**:
  ```
  pnpm exec playwright test tests/select-mode.spec.js tests/focus.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fsm-3.2.txt; echo "exit $?"
  ```
  This run is expected to fail: its last line is `exit 1`. Then run each of these:
  ```
  grep -c " 6 failed" ../fsm-3.2.txt; echo "exit $?"
  ```
  ```
  grep -c " 273 passed" ../fsm-3.2.txt; echo "exit $?"
  ```
  ```
  grep -c "Expected to fail, but passed." ../fsm-3.2.txt; echo "exit $?"
  ```
  ```
  grep -E "^    \[(chromium|firefox|webkit)\] " ../fsm-3.2.txt; echo "exit $?"
  ```
  Verify all four: the first two print `1` and `exit 0`; the third prints `6` and `exit 0`; the fourth prints exactly these 6 lines and `exit 0`:
  ```
      [chromium] › tests\select-mode.spec.js:287:1 › #903 #390 with `enforceWhitelist`, Tab on text that matches nothing discards it and moves to the next field 
      [chromium] › tests\select-mode.spec.js:839:5 › where the focus goes › #725 Tab after typed text that matches no option selects it and moves to the next field 
      [firefox] › tests\select-mode.spec.js:287:1 › #903 #390 with `enforceWhitelist`, Tab on text that matches nothing discards it and moves to the next field 
      [firefox] › tests\select-mode.spec.js:839:5 › where the focus goes › #725 Tab after typed text that matches no option selects it and moves to the next field 
      [webkit] › tests\select-mode.spec.js:287:1 › #903 #390 with `enforceWhitelist`, Tab on text that matches nothing discards it and moves to the next field 
      [webkit] › tests\select-mode.spec.js:839:5 › where the focus goes › #725 Tab after typed text that matches no option selects it and moves to the next field 
  ```
- [x] 3.3 Run, in this order:
  ```
  git apply --exclude='src/*' openspec/changes/fix-select-mode-defects/reference/03-tab-after-typed-text.patch; echo "exit $?"
  ```
  ```
  git diff --shortstat -- src tests README.md .agents; echo "exit $?"
  ```
  The first removes the marks of the tests of task 3.2. Verify: the first prints only `exit 0`; the second prints ` 5 files changed, 42 insertions(+), 26 deletions(-)` and `exit 0`.
- [x] 3.4 Run **(background)**:
  ```
  pnpm exec playwright test tests/select-mode.spec.js tests/focus.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fsm-3.4.txt; echo "exit $?"
  ```
  Verify: its last line is `exit 0`. Then run:
  ```
  grep -c -E " 279 passed| 3 skipped" ../fsm-3.4.txt; echo "exit $?"
  ```
  Verify: it prints `2` and `exit 0`.

## 4. Tab in the edited value

- [x] 4.1 Run, in this order:
  ```
  git apply --include='src/*' openspec/changes/fix-select-mode-defects/reference/04-tab-from-the-edited-value.patch; echo "exit $?"
  ```
  ```
  git diff --shortstat -- src; echo "exit $?"
  ```
  Verify, after both commands: the first prints only `exit 0`; the second prints ` 3 files changed, 36 insertions(+), 9 deletions(-)` and `exit 0`.
- [x] 4.2 Run **(background)**:
  ```
  pnpm exec playwright test tests/select-mode.spec.js tests/focus.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fsm-4.2.txt; echo "exit $?"
  ```
  This run is expected to fail: its last line is `exit 1`. Then run each of these:
  ```
  grep -c " 3 failed" ../fsm-4.2.txt; echo "exit $?"
  ```
  ```
  grep -c " 276 passed" ../fsm-4.2.txt; echo "exit $?"
  ```
  ```
  grep -c "Expected to fail, but passed." ../fsm-4.2.txt; echo "exit $?"
  ```
  ```
  grep -E "^    \[(chromium|firefox|webkit)\] " ../fsm-4.2.txt; echo "exit $?"
  ```
  Verify all four: the first two print `1` and `exit 0`; the third prints `3` and `exit 0`; the fourth prints exactly these 3 lines and `exit 0`:
  ```
      [chromium] › tests\select-mode.spec.js:856:5 › where the focus goes › with `enforceWhitelist`, Tab after a click on the text of the value moves to the next field and closes the list 
      [firefox] › tests\select-mode.spec.js:856:5 › where the focus goes › with `enforceWhitelist`, Tab after a click on the text of the value moves to the next field and closes the list 
      [webkit] › tests\select-mode.spec.js:856:5 › where the focus goes › with `enforceWhitelist`, Tab after a click on the text of the value moves to the next field and closes the list 
  ```
- [x] 4.3 Run, in this order:
  ```
  git apply --exclude='src/*' openspec/changes/fix-select-mode-defects/reference/04-tab-from-the-edited-value.patch; echo "exit $?"
  ```
  ```
  git diff --shortstat -- src tests README.md .agents; echo "exit $?"
  ```
  The first removes the marks of the tests of task 4.2. Verify: the first prints only `exit 0`; the second prints ` 5 files changed, 49 insertions(+), 28 deletions(-)` and `exit 0`.
- [x] 4.4 Run **(background)**:
  ```
  pnpm exec playwright test tests/select-mode.spec.js tests/focus.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fsm-4.4.txt; echo "exit $?"
  ```
  Verify: its last line is `exit 0`. Then run:
  ```
  grep -c -E " 279 passed| 3 skipped" ../fsm-4.4.txt; echo "exit $?"
  ```
  Verify: it prints `2` and `exit 0`.

## 5. Tab reaches only the focused field (#1431)

- [x] 5.1 Run, in this order:
  ```
  git apply --include='src/*' openspec/changes/fix-select-mode-defects/reference/05-tab-reaches-only-the-focused-field.patch; echo "exit $?"
  ```
  ```
  git diff --shortstat -- src; echo "exit $?"
  ```
  Verify, after both commands: the first prints only `exit 0`; the second prints ` 3 files changed, 37 insertions(+), 11 deletions(-)` and `exit 0`.
- [x] 5.2 Run **(background)**:
  ```
  pnpm exec playwright test tests/select-mode.spec.js tests/focus.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fsm-5.2.txt; echo "exit $?"
  ```
  This run is expected to fail: its last line is `exit 1`. Then run each of these:
  ```
  grep -c " 3 failed" ../fsm-5.2.txt; echo "exit $?"
  ```
  ```
  grep -c " 276 passed" ../fsm-5.2.txt; echo "exit $?"
  ```
  ```
  grep -c "Expected to fail, but passed." ../fsm-5.2.txt; echo "exit $?"
  ```
  ```
  grep -E "^    \[(chromium|firefox|webkit)\] " ../fsm-5.2.txt; echo "exit $?"
  ```
  Verify all four: the first two print `1` and `exit 0`; the third prints `3` and `exit 0`; the fourth prints exactly these 3 lines and `exit 0`:
  ```
      [chromium] › tests\focus.spec.js:302:5 › moving the focus with Tab › Tab and Shift+Tab pressed 50 ms apart through three select fields focus one field after the other 
      [firefox] › tests\focus.spec.js:302:5 › moving the focus with Tab › Tab and Shift+Tab pressed 50 ms apart through three select fields focus one field after the other 
      [webkit] › tests\focus.spec.js:302:5 › moving the focus with Tab › Tab and Shift+Tab pressed 50 ms apart through three select fields focus one field after the other 
  ```
- [x] 5.3 Run, in this order:
  ```
  git apply --exclude='src/*' openspec/changes/fix-select-mode-defects/reference/05-tab-reaches-only-the-focused-field.patch; echo "exit $?"
  ```
  ```
  git diff --shortstat -- src tests README.md .agents; echo "exit $?"
  ```
  The first removes the marks of the tests of task 5.2. Verify: the first prints only `exit 0`; the second prints ` 6 files changed, 50 insertions(+), 32 deletions(-)` and `exit 0`.
- [x] 5.4 Run **(background)**:
  ```
  pnpm exec playwright test tests/select-mode.spec.js tests/focus.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fsm-5.4.txt; echo "exit $?"
  ```
  Verify: its last line is `exit 0`. Then run:
  ```
  grep -c -E " 279 passed| 3 skipped" ../fsm-5.4.txt; echo "exit $?"
  ```
  Verify: it prints `2` and `exit 0`.

## 6. No removal without user input (decision 40)

- [x] 6.1 Run, in this order:
  ```
  git apply --include='src/*' openspec/changes/fix-select-mode-defects/reference/06-no-removal-without-user-input.patch; echo "exit $?"
  ```
  ```
  git diff --shortstat -- src; echo "exit $?"
  ```
  Verify, after both commands: the first prints only `exit 0`; the second prints ` 3 files changed, 42 insertions(+), 14 deletions(-)` and `exit 0`.
- [x] 6.2 Run **(background)**:
  ```
  pnpm exec playwright test tests/select-mode.spec.js tests/focus.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fsm-6.2.txt; echo "exit $?"
  ```
  This run is expected to fail: its last line is `exit 1`. Then run each of these:
  ```
  grep -c " 2 failed" ../fsm-6.2.txt; echo "exit $?"
  ```
  ```
  grep -c " 277 passed" ../fsm-6.2.txt; echo "exit $?"
  ```
  ```
  grep -c "Expected to fail, but passed." ../fsm-6.2.txt; echo "exit $?"
  ```
  ```
  grep -E "^    \[(chromium|firefox|webkit)\] " ../fsm-6.2.txt; echo "exit $?"
  ```
  Verify all four: the first two print `1` and `exit 0`; the third prints `2` and `exit 0`; the fourth prints exactly these 2 lines and `exit 0`:
  ```
      [chromium] › tests\select-mode.spec.js:920:5 › with `userInput: false` › Backspace after a click on the text of the value removes nothing 
      [firefox] › tests\select-mode.spec.js:920:5 › with `userInput: false` › Backspace after a click on the text of the value removes nothing 
  ```
- [x] 6.3 Run, in this order:
  ```
  git apply --exclude='src/*' openspec/changes/fix-select-mode-defects/reference/06-no-removal-without-user-input.patch; echo "exit $?"
  ```
  ```
  git diff --shortstat -- src tests README.md .agents; echo "exit $?"
  ```
  The first removes the marks of the tests of task 6.2. It also adds one line to that test, a wait for the list (`await listListens(t)`) before Backspace. Verify: the first prints only `exit 0`; the second prints ` 6 files changed, 56 insertions(+), 37 deletions(-)` and `exit 0`.
- [x] 6.4 Run **(background)**:
  ```
  pnpm exec playwright test tests/select-mode.spec.js tests/focus.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fsm-6.4.txt; echo "exit $?"
  ```
  Verify: its last line is `exit 0`. Then run:
  ```
  grep -c -E " 279 passed| 3 skipped" ../fsm-6.4.txt; echo "exit $?"
  ```
  Verify: it prints `2` and `exit 0`.

## 7. An enforced value is not typed into (#880)

- [x] 7.1 Run, in this order:
  ```
  git apply --include='src/*' openspec/changes/fix-select-mode-defects/reference/07-enforced-value-is-not-typed.patch; echo "exit $?"
  ```
  ```
  git diff --shortstat -- src; echo "exit $?"
  ```
  Verify, after both commands: the first prints only `exit 0`; the second prints ` 3 files changed, 68 insertions(+), 14 deletions(-)` and `exit 0`.
- [x] 7.2 Run **(background)**:
  ```
  pnpm exec playwright test tests/select-mode.spec.js tests/focus.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fsm-7.2.txt; echo "exit $?"
  ```
  This run is expected to fail: its last line is `exit 1`. Then run each of these:
  ```
  grep -c " 6 failed" ../fsm-7.2.txt; echo "exit $?"
  ```
  ```
  grep -c " 273 passed" ../fsm-7.2.txt; echo "exit $?"
  ```
  ```
  grep -c "Expected to fail, but passed." ../fsm-7.2.txt; echo "exit $?"
  ```
  ```
  grep -E "^    \[(chromium|firefox|webkit)\] " ../fsm-7.2.txt; echo "exit $?"
  ```
  Verify all four: the first two print `1` and `exit 0`; the third prints `6` and `exit 0`; the fourth prints exactly these 6 lines and `exit 0`:
  ```
      [chromium] › tests\select-mode.spec.js:873:5 › with `enforceWhitelist`, the text of the value › typed into and left, keeps the selection 
      [chromium] › tests\select-mode.spec.js:889:5 › with `enforceWhitelist`, the text of the value › #880 cannot be typed into, and Backspace removes the whole value 
      [firefox] › tests\select-mode.spec.js:873:5 › with `enforceWhitelist`, the text of the value › typed into and left, keeps the selection 
      [firefox] › tests\select-mode.spec.js:889:5 › with `enforceWhitelist`, the text of the value › #880 cannot be typed into, and Backspace removes the whole value 
      [webkit] › tests\select-mode.spec.js:873:5 › with `enforceWhitelist`, the text of the value › typed into and left, keeps the selection 
      [webkit] › tests\select-mode.spec.js:889:5 › with `enforceWhitelist`, the text of the value › #880 cannot be typed into, and Backspace removes the whole value 
  ```
- [x] 7.3 Run, in this order:
  ```
  git apply --exclude='src/*' openspec/changes/fix-select-mode-defects/reference/07-enforced-value-is-not-typed.patch; echo "exit $?"
  ```
  ```
  git diff --shortstat -- src tests README.md .agents; echo "exit $?"
  ```
  The first removes the marks of the tests of task 7.2. It also adds two tests: `#880 text that reaches it without a key press, as from an Android keyboard, is undone, and the selection is kept` and `#880 a paste into it inserts nothing`. Verify: the first prints only `exit 0`; the second prints ` 6 files changed, 114 insertions(+), 41 deletions(-)` and `exit 0`.
- [x] 7.4 Run **(background)**:
  ```
  pnpm exec playwright test tests/select-mode.spec.js tests/focus.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fsm-7.4.txt; echo "exit $?"
  ```
  Verify: its last line is `exit 0`. Then run:
  ```
  grep -c -E " 285 passed| 3 skipped" ../fsm-7.4.txt; echo "exit $?"
  ```
  Verify: it prints `2` and `exit 0`.

## 8. A selection is not an edit (decision 18)

- [x] 8.1 Run, in this order:
  ```
  git apply --include='src/*' openspec/changes/fix-select-mode-defects/reference/08-a-selection-is-not-an-edit.patch; echo "exit $?"
  ```
  ```
  git diff --shortstat -- src; echo "exit $?"
  ```
  Verify, after both commands: the first prints only `exit 0`; the second prints ` 3 files changed, 74 insertions(+), 15 deletions(-)` and `exit 0`.
- [x] 8.2 Run **(background)**:
  ```
  pnpm exec playwright test tests/select-mode.spec.js tests/focus.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fsm-8.2.txt; echo "exit $?"
  ```
  This run is expected to fail: its last line is `exit 1`. Then run each of these:
  ```
  grep -c " 6 failed" ../fsm-8.2.txt; echo "exit $?"
  ```
  ```
  grep -c " 279 passed" ../fsm-8.2.txt; echo "exit $?"
  ```
  ```
  grep -c "Expected to fail, but passed." ../fsm-8.2.txt; echo "exit $?"
  ```
  ```
  grep -E "^    \[(chromium|firefox|webkit)\] " ../fsm-8.2.txt; echo "exit $?"
  ```
  Verify all four: the first two print `1` and `exit 0`; the third prints `6` and `exit 0`; the fourth prints exactly these 6 lines and `exit 0`:
  ```
      [chromium] › tests\select-mode.spec.js:140:5 › choosing another option › fires no "edit:…" event: a selection is not an edit 
      [chromium] › tests\select-mode.spec.js:166:5 › choosing another option › a click on the text of the value, then on another item, fires no "edit:…" event, and "change" once 
      [firefox] › tests\select-mode.spec.js:140:5 › choosing another option › fires no "edit:…" event: a selection is not an edit 
      [firefox] › tests\select-mode.spec.js:166:5 › choosing another option › a click on the text of the value, then on another item, fires no "edit:…" event, and "change" once 
      [webkit] › tests\select-mode.spec.js:140:5 › choosing another option › fires no "edit:…" event: a selection is not an edit 
      [webkit] › tests\select-mode.spec.js:166:5 › choosing another option › a click on the text of the value, then on another item, fires no "edit:…" event, and "change" once 
  ```
- [x] 8.3 Run, in this order:
  ```
  git apply --exclude='src/*' openspec/changes/fix-select-mode-defects/reference/08-a-selection-is-not-an-edit.patch; echo "exit $?"
  ```
  ```
  git diff --shortstat -- src tests README.md .agents; echo "exit $?"
  ```
  The first removes the marks of the tests of task 8.2. It also changes the row `edit:start` of the events table in `README.md` and the select-mode paragraph of `.agents/skills/tagify-internals/SKILL.md`, and adds one line to a test: `add` fires once when a value is replaced. Verify: the first prints only `exit 0`; the second prints ` 8 files changed, 123 insertions(+), 48 deletions(-)` and `exit 0`.
- [x] 8.4 Run **(background)**:
  ```
  pnpm exec playwright test tests/select-mode.spec.js tests/focus.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fsm-8.4.txt; echo "exit $?"
  ```
  Verify: its last line is `exit 0`. Then run:
  ```
  grep -c -E " 285 passed| 3 skipped" ../fsm-8.4.txt; echo "exit $?"
  ```
  Verify: it prints `2` and `exit 0`.

## 9. A dead statement

- [x] 9.1 Run, in this order:
  ```
  git apply openspec/changes/fix-select-mode-defects/reference/09-remove-a-dead-statement.patch; echo "exit $?"
  ```
  ```
  git diff --shortstat -- src tests README.md .agents; echo "exit $?"
  ```
  The first deletes the statement `this.dropdown.hide.bind(this)` and its variable from `input.set()` in `src/tagify.js`. Verify: the first prints only `exit 0`; the second prints ` 8 files changed, 124 insertions(+), 53 deletions(-)` and `exit 0`.
- [x] 9.2 Run **(background)**:
  ```
  pnpm exec playwright test tests/select-mode.spec.js tests/focus.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fsm-9.2.txt; echo "exit $?"
  ```
  Verify: its last line is `exit 0`. Then run:
  ```
  grep -c -E " 285 passed| 3 skipped" ../fsm-9.2.txt; echo "exit $?"
  ```
  Verify: it prints `2` and `exit 0`.

## 10. Prove it and record it

- [x] 10.1 Run:
  ```
  git status --short; echo "exit $?"
  ```
  Verify: it prints exactly these nine lines and `exit 0`:
  ```
   M .agents/skills/tagify-ci-and-prs/SKILL.md
   M .agents/skills/tagify-internals/SKILL.md
   M README.md
   M openspec/changes/fix-select-mode-defects/tasks.md
   M src/parts/events.js
   M src/parts/suggestions.js
   M src/tagify.js
   M tests/focus.spec.js
   M tests/select-mode.spec.js
  ```
- [x] 10.2 Run **(background)**:
  ```
  pnpm exec playwright test --project=chromium --reporter=line --retries=0 > ../fsm-10.2.txt; echo "exit $?"
  ```
  Verify: its last line is `exit 0`. Then run:
  ```
  grep -c -E " 1052 passed| 18 skipped" ../fsm-10.2.txt; echo "exit $?"
  ```
  Verify: it prints `2` and `exit 0`.
- [x] 10.3 Run **(background)**:
  ```
  pnpm exec playwright test --project=firefox --reporter=line --retries=0 > ../fsm-10.3.txt; echo "exit $?"
  ```
  Verify: its last line is `exit 0`. Then run:
  ```
  grep -c -E " 1049 passed| 21 skipped" ../fsm-10.3.txt; echo "exit $?"
  ```
  Verify: it prints `2` and `exit 0`.
- [x] 10.4 Run **(background)**:
  ```
  pnpm exec playwright test --project=webkit --reporter=line --retries=0 > ../fsm-10.4.txt; echo "exit $?"
  ```
  Verify: its last line is `exit 0`. Then run:
  ```
  grep -c -E " 1041 passed| 29 skipped" ../fsm-10.4.txt; echo "exit $?"
  ```
  Verify: it prints `2` and `exit 0`.
- [x] 10.5 Run **(background)**:
  ```
  pnpm exec playwright test tests/select-mode.spec.js tests/focus.spec.js -g "#1437 clicking|a second click on the empty input|after a value is chosen with|#1322 the X button|#725 Tab after typed|#903 #390 with|Tab after a click on the text of the value moves|pressed 50 ms apart|Backspace after a click on the text of the value removes nothing|typed into and left|#880 cannot be typed|a selection is not an edit|then on another item|a click on the text of the value opens the list|fuzz: Backspace in a field reached" --project=chromium --project=firefox --project=webkit --repeat-each=20 --reporter=line --retries=0 > ../fsm-10.5.txt; echo "exit $?"
  ```
  It repeats 17 tests 20 times in each engine: the 16 whose marks this change removes, and the new test of `userInput: false` that patch 02 adds (its title shares the words "after a value is chosen with"). Verify: its last line is `exit 0`. Then run:
  ```
  grep -c -E " 980 passed| 40 skipped" ../fsm-10.5.txt; echo "exit $?"
  ```
  Verify: it prints `2` and `exit 0`.
- [x] 10.6 Run **(background)**:
  ```
  pnpm run test:dist > ../fsm-10.6.txt; echo "exit $?"
  ```
  It builds `dist/` and runs the suite on it. The script chooses its own reporter: add nothing to the command. Verify: its last line is `exit 0`. (If it is not, and the flaky-test exception of rule 10 does not apply, stop here, without task 10.8.) Then run:
  ```
  grep -c -E " 1053 passed| 17 skipped" ../fsm-10.6.txt; echo "exit $?"
  ```
  Verify: it prints `2` and `exit 0`.
- [x] 10.7 Run **(background)**, on the `dist/` that task 10.6 built:
  ```
  pnpm exec playwright test tests/select-mode.spec.js tests/focus.spec.js -g "#1437 clicking|a second click on the empty input|after a value is chosen with|#1322 the X button|#725 Tab after typed|#903 #390 with|Tab after a click on the text of the value moves|pressed 50 ms apart|Backspace after a click on the text of the value removes nothing|typed into and left|#880 cannot be typed|a selection is not an edit|then on another item|a click on the text of the value opens the list|fuzz: Backspace in a field reached" --project=dist --repeat-each=20 --reporter=line --retries=0 > ../fsm-10.7.txt; echo "exit $?"
  ```
  Verify: its last line is `exit 0`. Then run:
  ```
  grep -c " 340 passed" ../fsm-10.7.txt; echo "exit $?"
  ```
  Verify: it prints `1` and `exit 0` (17 tests, 20 times; the `dist` project skips none, so its summary has no `skipped` line).
- [x] 10.8 Run, in this order:
  ```
  git restore dist index.html docs/examples/dist; echo "exit $?"
  ```
  ```
  git status --short -- dist docs index.html; echo "exit $?"
  ```
  Verify: each prints only `exit 0`.
- [x] 10.9 Run, in this order:
  ```
  node openspec/changes/archive/2026-12-05-overhaul-test-suite/check-scenarios.mjs; echo "exit $?"
  ```
  ```
  node openspec/changes/archive/2026-12-05-overhaul-test-suite/check-scenarios.mjs deferred; echo "exit $?"
  ```
  Verify: the last line of each is `exit 0`. Ignore every other line, whatever it says.
- [x] 10.10 Run:
  ```
  git grep -c "test.fail(" -- "tests/*.spec.js"; echo "exit $?"
  ```
  Verify: it prints exactly these eight lines (39 marks in all; `tests/select-mode.spec.js` is gone, and `tests/focus.spec.js` went from 3 to 2) and `exit 0`:
  ```
  tests/dropdown.spec.js:2
  tests/events.spec.js:2
  tests/focus.spec.js:2
  tests/mix-mode.spec.js:14
  tests/original-field.spec.js:7
  tests/readonly.spec.js:7
  tests/recipes.spec.js:3
  tests/templates.spec.js:2
  ```
- [x] 10.11 This task adds five rows to the table "Fixed since" of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`, after its last row, `| 2026-12-13 | api 1.2 (decision 25, #1068, #1546) | …`. First run this one command (seven lines; copy all of them; it writes the rows, with today's date in place of `YYYY-MM-DD`, into `../fsm-rows.txt`; copy `$(date +%F)` as it is, with no `rtk proxy` and no date typed by hand):
  ```
  sed "s/YYYY-MM-DD/$(date +%F)/" > ../fsm-rows.txt <<'EOF'; echo "exit $?"
  | YYYY-MM-DD | decision 27 (#1437) | A click in an empty select field no longer throws: it opens the list, also after Escape (the change `fix-select-mode-defects`, patch 01) |
  | YYYY-MM-DD | deferred 1.14, 1.15, 2.1, 2.2, 2.4 (#1322, #725, #903, #1431, decisions 33 and 53) | Select mode keeps the focus in the field after a value is chosen or removed, and Tab moves to the next field: after typed text, from the edited value, and through several select fields in quick succession. A click on the value opens the list itself, which also opens it with `userInput: false` (patches 02 to 05) |
  | YYYY-MM-DD | deferred 2.5 (decision 40) | With `userInput: false` the keyboard no longer removes a select-mode value, neither from the focused tag nor from the open list (patch 06) |
  | YYYY-MM-DD | deferred 1.13, 2.3 (#880) | With `enforceWhitelist`, no key writes into the text of a select-mode value, and Backspace there removes the value (patch 07) |
  | YYYY-MM-DD | decision 18 | In select mode a choice fires `dropdown:select`, `add` and `change`, and no `edit:*` event; a click on the value fires no `edit:start`. A breaking change (patch 08) |
  EOF
  ```
  Verify: it prints only `exit 0`. Then run:
  ```
  sed -i '/^| 2026-12-13 | api 1\.2 (decision 25/r ../fsm-rows.txt' openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md; echo "exit $?"
  ```
  Verify: it prints only `exit 0`. Then run:
  ```
  git diff --numstat -- openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md; echo "exit $?"
  ```
  Verify: it prints one line, `5`, a tab, `0`, a tab and the path, then `exit 0`.
- [x] 10.12 Run:
  ```
  git status --short; echo "exit $?"
  ```
  Verify: it prints the nine lines of task 10.1 and this tenth one, and `exit 0`:
  ```
   M openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md
  ```

## Review follow-ups (2026-12-13, done by the orchestrating session on the pull request #1559)

A code review of the pull request listed seven findings. Each was checked with a test run against the branch without the fix:

- [x] R.1 With `enforceWhitelist`, a value chosen with Enter could be typed into: the focus went to the text of the value, which is editable but not in edit mode, so no #880 guard listened. The tag itself now takes the focus, as with `userInput: false`, and its own Backspace removes the value. The template was left as it is: without editable text the field could not be reached with Tab. New test `#880 after a choice with Enter, a key typed changes nothing, and Backspace removes the whole value`.
- [x] R.2 After a choice the caret was put into the hidden input, while the text of the value had the focus. It now goes to the end of the element that has the focus, when that is typed into. New test `after a value is chosen with Enter, the caret is in the element that has the focus`.
- [x] R.3 In a shadow root the root's active element is `null` while the focus is outside the host, so a field outside that took the focus right after a choice lost it. `document.activeElement` is read then. New test `in a shadow root, a field outside its host that takes the focus right after a choice keeps it`.
- [x] R.4 With an asynchronous `beforeRemoveTag`, Backspace in an enforced value with the list listening removed the value twice: the list's handler on `window` saw the key too. The key now stops there. New test ``#880 Backspace while the list listens removes the value once, also with a `beforeRemoveTag` hook that waits``.
- [x] R.5 The README row of `addTagOn` says that in select mode Tab leaves the field, and the blur selects the text.
- R.6 Dropped (2026-12-13): `removeAllTags()` losing the focus with `dropdown.position: 'manual'`. A list built from the template is connected to the document of the parser until something attaches it, so `isConnected` is `true` there; it is `false` only once `hide()` took the list out, which is the moment #903 is about.
- R.7 Dropped (2026-12-13): the X button with a `beforeRemoveTag` hook that rejects. The click focuses the X itself, which stays with the value, so the focus never leaves the field.

- [x] R.8 (2026-12-14, from the `fuzz` job of CI, seeds `1643043080` and `1314826775`) After the text of a select value was deleted, Tab could leave the list open with the focus on `<body>`. Deleting asks for the list again from a timer; since patch 04 the Tab closed the list in the key's own task, before that timer, which then drew the list again. The Tab now closes the list from a timer, which runs after the one of the deleting, as the blur that patch 04 took away did. New test `fuzz: Tab right after the text of the value was deleted moves to the next field and leaves no list`, with a paused clock. Not fixed here: the cause under it, a `hide()` before the timer of a `show()` is undone by it, which decision 54 and the two marks of `a list closed before it was drawn` (`dropdown.spec.js`) already record.

Seen while testing R.3, not fixed here: in Firefox a click on the input of a Tagify inside a shadow root closes the list it opens, since the click handler on the document sees the host as the target, as a click outside the field.

## Workflow follow-up (for the orchestrating session, not for the applier)

- Before handing over the tasks, the orchestrating session commits this change folder on the branch as `docs(openspec): Plan the change fix-select-mode-defects`, with the answers of task 0.1.
- It commits patch 00 and each of groups 1 to 9 as its own commit, in that order, with the files of its patch: `test:` for 00, `fix:` for 01 to 07, `fix!:` for 08 (confirmed as breaking on 2026-12-13), `refactor:` for 09. Then one commit with `tasks.md` and the rows of `decisions.md`. It opens the pull request into `next` (`tagify-ci-and-prs`), with the release-notes lines of `design.md` and, at the top, the maintainer's answer to open question 2 (Backspace on the focused frame removes the value).
- After the merge, the change is archived in its own pull request (`tagify-openspec`, "Archiving").
