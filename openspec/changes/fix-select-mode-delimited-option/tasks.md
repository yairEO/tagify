# Tasks

## Rules for whoever applies these tasks

1. **Where.** Work in the worktree and on the branch `fix/select-mode-delimited-option` that the orchestrating session gives you (if it names another branch, task 0.3 expects that name) (`.agents/skills/tagify-openspec/APPLYING.md`). It is made from `origin/next` and already holds this change folder in its own commit. Run every command from the root folder of that worktree.
2. **How commands are run.** The commands are written for a POSIX shell (Git Bash on Windows). Run them one at a time, in the order given, without pipes. "Exits 0" means the exit code of that command. Copy each command exactly as written, quotes included: `'src/*'` must reach `git` with its `*`.
3. **RTK.** Run `rtk --version` once before task 0.2. If it prints a version, a hook of your shell rewrites commands and shortens their output, so the outputs that the tasks quote do not appear. Then put `rtk proxy ` in front of every command of this file, `git` and `grep` included (`rtk proxy git status --short`). A redirect such as `> ../fsm-1.2.txt` stays at the end of the command. If `rtk --version` fails, run the commands as written.
4. **Playwright.** Every Playwright command in this file already has `--reporter=line --retries=0` and writes its output to a file in the parent folder of the worktree (`> ../fsm-<task>.txt`), so that the file never shows in `git status`. You then check that file with `grep -c`, which prints the number of matching lines (and exits 1 when that number is 0: that exit code is not a failure). The closing summary has one line per outcome, such as `  6 failed`, `  3 skipped` and `  183 passed (1.3m)`. A run with no failure has no `failed` line.
5. **Time.** Tasks 1.2 and 1.4 take about 2 minutes. Task 2.1 (the suite in three engines) takes 10 to 25 minutes, task 2.2 about 3. Run tasks 2.1, 2.2 and 2.3 in the background and wait until each has ended: their commands end with `; echo "exit=$?" >> ../fsm-<task>.txt`, which writes the exit code of Playwright into the last line of the file, and their `Verify:` reads it from there. Never start the next command before the previous one has ended, and never run two Playwright commands at once, also not from another worktree.
6. **The files you change, and only these:**
   - `src/parts/suggestions.js` and `tests/select-mode.spec.js`: only with the `git apply` commands of this file;
   - `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`: the row of task 3.1;
   - this file, `openspec/changes/fix-select-mode-delimited-option/tasks.md`, to tick tasks.

   Do not edit `dist/`, `docs/`, `index.html` or `README.md`. Do not change an assertion, and do not add `test.skip`, `test.fixme` or a mark.
7. **Ticking.** Tick a task (change its `- [ ]` to `- [x]` in this file, with your editor) right after its `Verify:` holds, before you start the next task. Do not tick a `(maintainer)` task: the orchestrating session ticks task 0.1 before it hands the tasks over, so you find it ticked. From your first tick on, `git status --short` lists ` M openspec/changes/fix-select-mode-delimited-option/tasks.md`; the tasks below say so where they check it.
8. **Stop rule.** If a command fails or a `Verify:` does not hold, stop: leave the working tree as it is and report the task number, the command and its complete output (for a Playwright command, the complete file it wrote). A failure that a task announces as expected is not a failure. Any other failure is, and so is an announced failure that does not happen. A failure in task 2.1 or 2.2 in a test that this change does not touch is a stop too: report it, do not rerun it.
9. **Never commit, push or open a pull request.** The session that orchestrates does that (`tagify-ci-and-prs`), as "Workflow follow-up" says.

## 0. Before anything is applied

- [x] 0.1 **(maintainer)** (Answered on 2026-12-12: (a) and the release-notes line as written.) Answer the open questions of `design.md` ("Open Questions"). If the answer to question 1 is (b), the change is dropped and nothing below is done. The orchestrating session records the answers in `design.md`, ticks this task and commits both before handing the tasks over. The applier does not start while this task is unticked.
- [ ] 0.2 Run `git status --short`. Verify: it prints nothing. (You have not ticked anything yet; this file is unmodified.)
- [ ] 0.3 Run `git branch --show-current`. Verify: it prints `fix/select-mode-delimited-option`.
- [ ] 0.4 Run `git merge-base --is-ancestor origin/next HEAD`. Verify: it exits 0 and prints nothing.
- [ ] 0.5 Run `git diff --name-only origin/next HEAD`. Verify: every line it prints starts with `openspec/changes/fix-select-mode-delimited-option/`.
- [ ] 0.6 If the folder `node_modules` does not exist in the worktree root, run `pnpm install --frozen-lockfile --prefer-offline`; if it exists, run nothing. Then run `pnpm exec playwright --version`. Verify: the last command prints `Version 1.65.1`.
- [ ] 0.7 Run `git apply --check openspec/changes/fix-select-mode-delimited-option/reference/01-select-mode-whole-item.patch`. Verify: it exits 0 and prints nothing.

## 1. The tests, then the fix

- [ ] 1.1 Run `git apply --include='tests/*' openspec/changes/fix-select-mode-delimited-option/reference/01-select-mode-whole-item.patch`. Verify: it exits 0, and then `git diff --shortstat -- src tests` prints ` 1 file changed, 20 insertions(+)` (one file: `tests/select-mode.spec.js`).
- [ ] 1.2 Run `pnpm exec playwright test tests/select-mode.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fsm-1.2.txt`. This run is expected to fail: the two new tests assert the fix, which is not applied yet. Verify all of:
  - the Playwright command exits 1;
  - `grep -c " 6 failed" ../fsm-1.2.txt` prints `1`;
  - `grep -c " 183 passed" ../fsm-1.2.txt` prints `1`;
  - `grep -c " 3 skipped" ../fsm-1.2.txt` prints `1`;
  - `grep -c -E "^ +[0-9]+\) \[" ../fsm-1.2.txt` prints `6` (the numbered headings of the failed tests, such as `  1) [chromium] › tests\select-mode.spec.js:617:9 › …`);
  - `grep -c -E "^ +[0-9]+\) \[.*holds a comma, clicked in the suggestions (without typed text|after typing), becomes the value whole" ../fsm-1.2.txt` prints `6` (the two new tests in each of the three engines, and no other test).

  For the reader, not a Verify: each fails in `expectTags`, with `France` received where `Paris, France` is expected.
- [ ] 1.3 Run `git apply --include='src/*' openspec/changes/fix-select-mode-delimited-option/reference/01-select-mode-whole-item.patch`. Verify: it exits 0, and then `git diff --shortstat -- src tests` prints ` 2 files changed, 22 insertions(+), 2 deletions(-)`.
- [ ] 1.4 Run `pnpm exec playwright test tests/select-mode.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fsm-1.4.txt`. Verify: it exits 0, `grep -c " 189 passed" ../fsm-1.4.txt` prints `1`, and `grep -c " failed" ../fsm-1.4.txt` prints `0`.

## 2. Against everything

- [ ] 2.1 Run `pnpm exec playwright test --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../fsm-2.1.txt; echo "exit=$?" >> ../fsm-2.1.txt` (the suite of `pnpm run test:browsers`), in the background (rule 5). Verify: `grep -c "^exit=0$" ../fsm-2.1.txt` prints `1`, and `grep -c -E "^ +[0-9]+ failed" ../fsm-2.1.txt` prints `0`. Write the `passed` and `skipped` lines of its summary into your report.
- [ ] 2.2 Run `pnpm run test:dist --reporter=line --retries=0 > ../fsm-2.2.txt; echo "exit=$?" >> ../fsm-2.2.txt` (pnpm passes the two options on to `playwright test`), in the background (rule 5). It rebuilds `dist/`, `index.html` and `docs/examples/dist/` (`rollup -c`, whose output goes into the file too), then runs the suite against the build. Verify: `grep -c "^exit=0$" ../fsm-2.2.txt` prints `1`, and `grep -c -E "^ +[0-9]+ failed" ../fsm-2.2.txt` prints `0`. Write the `passed` and `skipped` lines of its summary into your report. **If this Verify does not hold, do task 2.4 (the restore) and then stop**: an exception to rule 8, so that the build does not stay in the tree; skip task 2.3.
- [ ] 2.3 Run `pnpm exec playwright test tests/select-mode.spec.js -g "holds a comma" --project=chromium --project=firefox --project=webkit --project=dist --repeat-each=20 --reporter=line --retries=0 > ../fsm-2.3.txt; echo "exit=$?" >> ../fsm-2.3.txt` (the two new tests, 20 times in each project; `dist` uses the build of task 2.2). Verify: `grep -c "^exit=0$" ../fsm-2.3.txt` prints `1`, and `grep -c " 160 passed" ../fsm-2.3.txt` prints `1`. If this Verify does not hold, do task 2.4 and then stop.
- [ ] 2.4 Run `git restore dist index.html docs/examples/dist`. Verify: it exits 0, and then `git status --short -- dist docs index.html` prints nothing.
- [ ] 2.5 Run `node openspec/changes/archive/2026-12-05-overhaul-test-suite/check-scenarios.mjs`, then `node openspec/changes/archive/2026-12-05-overhaul-test-suite/check-scenarios.mjs deferred`. Verify: both exit 0.

## 3. Records

- [ ] 3.1 Open `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`. In the table of the section "Fixed since", the last row starts with `| 2026-12-08 | remove-tags 1.3 (#910) | Firefox: Backspace reads`; below it come a blank line and the heading `## Anything not decided here`. Insert this row directly below that last row, above the blank line. Replace `YYYY-MM-DD` with today's date, as `date +%F` prints it:

  ```
  | YYYY-MM-DD | select-mode (#208) | In select mode, a whitelist string that holds a delimiter is chosen whole, with or without typed text: `selectOption` adds it as `{ value }`, as with `enforceWhitelist`. It used to be split, so only its last part stayed selected; after typing only since #1543. Two tests in `tests/select-mode.spec.js` pin it (the change `fix-select-mode-delimited-option`, from the review of #1543; the maintainer's answer of 2026-12-08 to question 5 of `fix-dropdown-defects` is reversed) |
  ```

  Verify: `git diff --numstat -- openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md` prints a line that starts with `1	0	` (one line added, none removed).
- [ ] 3.2 Run `git status --short`. Verify: it prints exactly these four lines, and nothing else. `tasks.md` is among them because you ticked tasks; this check does not depend on whether 3.2 itself is ticked yet.

  ```
   M openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md
   M openspec/changes/fix-select-mode-delimited-option/tasks.md
   M src/parts/suggestions.js
   M tests/select-mode.spec.js
  ```

## 4. For the maintainer

- [x] 4.1 **(maintainer)** (Confirmed as written on 2026-12-12.) Confirm the release-notes line of `design.md` ("Release notes"), or give your own. The pull request carries it.

## Workflow follow-up

- Before handing over the tasks, the orchestrating session commits this change folder on the branch `fix/select-mode-delimited-option` (made from `origin/next`) as `docs(openspec): Plan the change fix-select-mode-delimited-option`. It hands the tasks over only once task 0.1 is ticked and committed.
- After group 3, the orchestrating session makes the commits without touching the working tree: `git apply --cached openspec/changes/fix-select-mode-delimited-option/reference/01-select-mode-whole-item.patch` (it applies to the index, which still holds `HEAD`, and exits 0 although the working tree already has the patch), then `git commit` with the subject `fix: Keep a whitelist string with a delimiter whole in select mode` and a body that says what was wrong and what happens now. Then `git diff -- src tests` must print nothing. Last, one commit `docs(openspec): Record the defect fixed by fix-select-mode-delimited-option` with `decisions.md` and this file.
- The pull request into `next` carries the release-notes line (`tagify-ci-and-prs`).
- After the merge, the change is archived in its own pull request (`tagify-openspec`, "Archiving").
