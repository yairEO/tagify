# Tasks

## Rules for whoever applies these tasks

1. **Where.** Work in the worktree and on the branch that the orchestrating session names; the branch is normally `fix/dropdown-top-layer`, and task 0.3 checks for the name you were given (`.agents/skills/tagify-openspec/APPLYING.md`). The branch is made from `origin/next`, and its commits after `origin/next` hold only this change folder. Run every command from the root folder of that worktree.
2. **How commands are run.** The commands are written for a POSIX shell (Git Bash on Windows). Run them one at a time, in the order given, without pipes. Copy each command exactly as written, quotes included: `'tests/*'` must reach `git` with its `*`. "Exits 0" means the exit code of that command. "Prints `X`" means that the output, without its leading and trailing whitespace, is exactly `X`. In the output of `git diff --numstat` the fields are separated by tabs: "prints one line: `3`, `0` and the path" means one line whose first field is `3`, second field `0`, third field the path of the file.
3. **RTK.** Run `rtk --version` once before task 0.2. If it prints a version, a hook of your shell rewrites commands and shortens their output, so the outputs that the tasks quote do not appear. Then put `rtk proxy ` in front of every command of this file, `git`, `grep`, `node`, `ls` and `pnpm` included (`rtk proxy git status --short`, `rtk proxy pnpm exec playwright test … > ../dtl-1.2.txt`). A redirect such as `> ../dtl-1.2.txt` stays at the end of the command. `echo` and `date` are shell builtins or plain tools whose output you need whole: run them without `rtk proxy`, also where they follow a `;` (`…; echo "exit=$?" >> ../dtl-1.2.txt`). `rtk proxy` passes on the exit code of the command it runs. If `rtk --version` fails, run the commands as written.
4. **Playwright.** Every Playwright command in this file already has `--reporter=line --retries=0`, writes its output to a file in the parent folder of the worktree (`> ../dtl-<task>.txt`), so that the file never shows in `git status`, and ends with `; echo "exit=$?" >> ../dtl-<task>.txt`, which writes the exit code of Playwright as the last line of that file (`exit=0` or `exit=1`). You then check that file with `grep -c`, which prints the number of matching lines (and exits 1 when that number is 0: that exit code is not a failure). The closing summary of a run has one line per outcome, such as `  27 failed` and `  429 passed (2.1m)`. A run with no failure has no `failed` line.
5. **Waiting.** A run of `tests/dropdown.spec.js` in three engines (tasks 1.2, 1.4, 2.2, 2.4) takes about 2 minutes; task 3.1 (the whole suite in three engines) takes 10 to 25 minutes, task 3.2 about 3, task 3.3 about 5. Start every Playwright command in the background (with the Bash tool, `run_in_background: true`). You are notified when it ends: do not poll the file, and do not sleep. Once it has ended, the last line of its file is `exit=<code>`; if that line is missing, the run did not end normally: report it and stop. Never start the next command before the previous one has ended, and never run two Playwright commands at once, also not from another worktree.
6. **The files you change, and only these:**
   - `src/parts/dropdown.js`, `src/parts/helpers.js`, `src/parts/defaults.js`, `src/tagify.css`, `src/tagify.js`, `tests/dropdown.spec.js` and `README.md`: only with the `git apply` commands of this file;
   - `.agents/skills/tagify-internals/SKILL.md`: task 4.1;
   - this file, `openspec/changes/fix-dropdown-top-layer/tasks.md`, to tick tasks.

   Do not edit `dist/`, `docs/` or `index.html`. Do not change an assertion, and do not add `test.skip`, `test.fixme` or a mark.
7. **Ticking.** Tick a task (change its `- [ ]` to `- [x]` in this file, with your editor) right after its `Verify:` holds, before you start the next task. Do not tick a `(maintainer)` task: the orchestrating session ticked tasks 0.1 and 5.1 before it handed the tasks over. From your first tick on, `git status --short` lists ` M openspec/changes/fix-dropdown-top-layer/tasks.md`; the tasks below say so where they check it.
8. **Stop rule.** If a command fails or a `Verify:` does not hold, stop: leave the working tree as it is and report the task number, the command, its complete output, and whatever it printed in the terminal (for a Playwright command, also the complete file it wrote). A failure that a task announces as expected is not a failure. Any other failure is, and so is an announced failure that does not happen. A failure in group 3 in a test that this change does not touch is a stop too: report it, do not rerun it. Two tests have failed before for reasons of their own; when one of them fails, stop all the same, and name it in your report as already known: `#262 #233 in a <textarea>, Enter with no active suggestion adds the typed text and leaves no line break` in Chromium (a known flaky test of `tests/dropdown.spec.js`, listed in `.agents/skills/tagify-ci-and-prs/SKILL.md`; it changes the counts of tasks 1.2 to 2.4), and `#1431 Tab and Shift+Tab through three select fields focus one at a time, each with its own list` in Firefox at the teardown of the browser context (seen once while this change was planned, `design.md`, "The prototype").
9. **Never commit, push or open a pull request.** The session that orchestrates does that (`tagify-ci-and-prs`), as "Workflow follow-up" says.

## 0. Before anything is applied

- [x] 0.1 **(maintainer)** Answer the two open questions of `design.md` ("Open Questions"). Answered on 2026-12-15 (z-index removed, in patch 01; the note of row 8.5 left as it is), and recorded there. An answer other than the recommendation changes the plan (question 1: patch 01; question 2: group 4): then the orchestrating session changes the plan first. The orchestrating session records the answers in `design.md`, ticks this task and commits both before handing the tasks over. The applier does not start while this task is unticked.
- [x] 0.2 Run `git status --short`. Verify: it prints nothing. (You have not ticked anything yet; this file is unmodified.)
- [x] 0.3 Run `git branch --show-current`. Verify: it prints `fix/dropdown-top-layer`, or the branch name the orchestrating session gave you.
- [x] 0.4 Run `git merge-base --is-ancestor origin/next HEAD`. Verify: it exits 0 and prints nothing.
- [x] 0.5 Run `git diff --name-only origin/next HEAD`. Verify: every line it prints starts with `openspec/changes/fix-dropdown-top-layer/`.
- [x] 0.6 Run `ls -d node_modules`. If it exits 0, run nothing more for this step; if it fails, run `pnpm install --frozen-lockfile --prefer-offline`. Then run `pnpm exec playwright --version`. Verify: the last command prints `Version 1.66.0`.
- [x] 0.7 Run `git apply --check openspec/changes/fix-dropdown-top-layer/reference/01-top-layer.patch`. Verify: it exits 0 and prints nothing. Do not check patch 02 now: it applies only on top of patch 01. Task 2.1 applies it; a `git apply` that fails has changed nothing, and rule 8 applies.

## 1. Patch 01: the list in the top layer, placed against the document

- [x] 1.1 Run `git apply --include='tests/*' openspec/changes/fix-dropdown-top-layer/reference/01-top-layer.patch`. Verify: it exits 0, and then `git diff --numstat -- src tests README.md` prints one line: `76`, `0` and `tests/dropdown.spec.js`.
- [x] 1.2 Run `pnpm exec playwright test tests/dropdown.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../dtl-1.2.txt; echo "exit=$?" >> ../dtl-1.2.txt`. This run is expected to fail, because the source half of the patch is not applied yet: the nine rows that the patch adds to the loop of "the list in special places" fail in each of the three engines. Verify all of:
  - `grep -c "^exit=1$" ../dtl-1.2.txt` prints `1`;
  - `grep -c " 27 failed" ../dtl-1.2.txt` prints `1`;
  - `grep -c " 429 passed" ../dtl-1.2.txt` prints `1`;
  - `grep -c -E "^ +[0-9]+\) \[" ../dtl-1.2.txt` prints `27` (the numbered headings of the failed tests, such as `  1) [chromium] › tests\dropdown.spec.js:1867:9 › the list in special places › …`);
  - `grep -c -E "^ +[0-9]+\) \[.*: the list is placed below the field, shown whole, and a click on an item adds it" ../dtl-1.2.txt` prints `27` (only rows of the loop, and no other test).
- [x] 1.3 Run `git apply --exclude='tests/*' openspec/changes/fix-dropdown-top-layer/reference/01-top-layer.patch`. Verify: it exits 0, and then `git diff --shortstat -- src tests README.md` prints `5 files changed, 102 insertions(+), 46 deletions(-)`.
- [x] 1.4 Run `pnpm exec playwright test tests/dropdown.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../dtl-1.4.txt; echo "exit=$?" >> ../dtl-1.4.txt`. Verify: `grep -c "^exit=0$" ../dtl-1.4.txt` prints `1`, `grep -c " 456 passed" ../dtl-1.4.txt` prints `1`, and `grep -c -E "^ +[0-9]+ failed" ../dtl-1.4.txt` prints `0`.

## 2. Patch 02: by default, the list inside the dialog, popover or fullscreen element around the field

- [x] 2.1 Run `git apply --include='tests/*' openspec/changes/fix-dropdown-top-layer/reference/02-default-container.patch`. Verify: it exits 0, and then `git diff --shortstat -- src tests README.md` prints `5 files changed, 130 insertions(+), 46 deletions(-)`.
- [x] 2.2 Run `pnpm exec playwright test tests/dropdown.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../dtl-2.2.txt; echo "exit=$?" >> ../dtl-2.2.txt`. This run is expected to fail, because the source half of the patch is not applied yet: the two rows this patch adds to the loop (a modal dialog and a fullscreen element, each without `appendTarget`) fail in the three engines. The test this patch adds, ``#1222 in a modal dialog, `appendTarget: document.body` puts the list in the body, as set``, passes already: it guards that the new default does not replace a target that is set. Verify all of:
  - `grep -c "^exit=1$" ../dtl-2.2.txt` prints `1`;
  - `grep -c " 6 failed" ../dtl-2.2.txt` prints `1`;
  - `grep -c " 459 passed" ../dtl-2.2.txt` prints `1`;
  - `grep -c -E "^ +[0-9]+\) \[" ../dtl-2.2.txt` prints `6`;
  - `grep -c -E "^ +[0-9]+\) \[.*(#1222 in a modal dialog|#1108 in an element shown fullscreen), a field without .appendTarget." ../dtl-2.2.txt` prints `6`.
- [x] 2.3 Run `git apply --exclude='tests/*' openspec/changes/fix-dropdown-top-layer/reference/02-default-container.patch`. Verify: it exits 0, and then `git diff --shortstat -- src tests README.md` prints `7 files changed, 137 insertions(+), 49 deletions(-)`.
- [x] 2.4 Run `pnpm exec playwright test tests/dropdown.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../dtl-2.4.txt; echo "exit=$?" >> ../dtl-2.4.txt`. Verify: `grep -c "^exit=0$" ../dtl-2.4.txt` prints `1`, `grep -c " 465 passed" ../dtl-2.4.txt` prints `1`, and `grep -c -E "^ +[0-9]+ failed" ../dtl-2.4.txt` prints `0`.

## 3. Against everything

- [x] 3.1 Run `pnpm exec playwright test --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../dtl-3.1.txt; echo "exit=$?" >> ../dtl-3.1.txt` (the suite of `pnpm run test:browsers`). Verify: `grep -c "^exit=0$" ../dtl-3.1.txt` prints `1`, and `grep -c -E "^ +[0-9]+ failed" ../dtl-3.1.txt` prints `0`. Write the `passed` and `skipped` lines of its summary into your report.
- [x] 3.2 Run `pnpm run test:dist --reporter=line --retries=0 > ../dtl-3.2.txt; echo "exit=$?" >> ../dtl-3.2.txt` (pnpm passes the two options on to `playwright test`). It rebuilds `dist/`, `index.html` and `docs/examples/dist/` with `rollup -c` (whose messages may show in the terminal rather than in the file), then runs the suite against the build. Verify: `grep -c "^exit=0$" ../dtl-3.2.txt` prints `1`, and `grep -c -E "^ +[0-9]+ failed" ../dtl-3.2.txt` prints `0`. Write the `passed` and `skipped` lines of its summary into your report. **If this Verify does not hold, do task 3.4 (the restore) and then stop**: an exception to rule 8, so that the build does not stay in the tree; skip task 3.3.
- [x] 3.3 Run `pnpm exec playwright test tests/dropdown.spec.js -g "the list is placed below the field|as set" --project=chromium --project=firefox --project=webkit --project=dist --repeat-each=20 --reporter=line --retries=0 > ../dtl-3.3.txt; echo "exit=$?" >> ../dtl-3.3.txt` (the 12 tests this change adds, 20 times in each project; `dist` uses the build of task 3.2). The `|` inside the quotes is part of the pattern of `-g`, not a pipe. Verify: `grep -c "^exit=0$" ../dtl-3.3.txt` prints `1`, and `grep -c " 960 passed" ../dtl-3.3.txt` prints `1`. If this Verify does not hold, do task 3.4 and then stop. **Result on 2026-12-15:** 959 passed, 1 failed, accepted by the orchestrating session. In Firefox, the row of the list appended to an element inside a dialog never showed its list after the click. The cause of that one run is not proven. What fits: `onClickScope` closes an open list when the click comes more than 500 ms after the focus, so a stall between the mouse-down and the click closes it. A mouse held for 700 ms does this in the three engines, also with the `src/` of `next`. The same 12 tests then ran 60 times each in Firefox: 720 passed.
- [x] 3.4 Run `git restore dist index.html docs/examples/dist`. Verify: it exits 0, and then `git status --short -- dist docs index.html` prints nothing.
- [x] 3.5 Run `node openspec/changes/archive/2026-12-05-overhaul-test-suite/check-scenarios.mjs`, then `node openspec/changes/archive/2026-12-05-overhaul-test-suite/check-scenarios.mjs deferred`. Verify: both exit 0.
- [x] 3.6 Run `git grep -n -E "waitForTimeout|\.only\(|\.fill\(|test\.fixme" -- "tests/*.spec.js"` (the check of `tagify-testing`, "Prove it"). Verify: it prints nothing (and exits 1, which for `git grep` means "no match": not a failure).

## 4. Records

In the tasks of this group, each text to find or to write is given in a fenced block. The text is exactly what is between the fences, except the two spaces of indentation that every line of the block has in this file: those belong to the list, not to the text. Every backtick in the blocks is a plain backtick (`` ` ``); there is no backslash in any of them. Edit with your editor, and change nothing else on the lines you touch.

- [x] 4.1 In `.agents/skills/tagify-internals/SKILL.md`, section "Focus, blur and the list", replace this line (a list item, one line in the file):

  ```
  - The list element is appended to `dropdown.appendTarget` (`document.body` by default), outside `<tags>`: "inside Tagify" checks also test `DOM.dropdown` (it carries `__tagify`).
  ```

  with this line:

  ```
  - The list element is appended to `dropdown.appendTarget` (by default the closest `dialog`, popover or fullscreen element around the field, else `document.body`: what is outside a modal dialog or a fullscreen element cannot be clicked), outside `<tags>`: "inside Tagify" checks also test `DOM.dropdown` (it carries `__tagify`). Unless `position: 'manual'`, `render()` shows it as a popover, in the top layer, so `position()` places it against the document wherever it is appended (the change `fix-dropdown-top-layer`).
  ```

  Verify all of:
  - `git diff --numstat -- .agents/skills/tagify-internals/SKILL.md` prints one line: `1`, `1` and the path;
  - `grep -c "fix-dropdown-top-layer" .agents/skills/tagify-internals/SKILL.md` prints `1`;
  - `grep -c -F '\`' .agents/skills/tagify-internals/SKILL.md` prints `0` (no backslash before a backtick).
- [x] 4.2 Run `git status --short`. Verify: it prints exactly these nine lines, and nothing else. `tasks.md` is among them because you ticked tasks; this check does not depend on whether 4.2 itself is ticked yet. (On 2026-12-15 `design.md` was a tenth line, for the closing of PR #1510.)

  ```
   M .agents/skills/tagify-internals/SKILL.md
   M README.md
   M openspec/changes/fix-dropdown-top-layer/tasks.md
   M src/parts/defaults.js
   M src/parts/dropdown.js
   M src/parts/helpers.js
   M src/tagify.css
   M src/tagify.js
   M tests/dropdown.spec.js
  ```

## 5. For the maintainer

- [x] 5.1 **(maintainer)** Confirm the release-notes lines of `design.md` ("Release notes") for v5, or give your own. The pull request carries them. Confirmed as written on 2026-12-15.

## Workflow follow-up

- Before handing over the tasks, the orchestrating session commits this change folder on the branch `fix/dropdown-top-layer` (made from `origin/next`). It hands the tasks over only once tasks 0.1 and 5.1 are ticked and committed.
- After group 4, the orchestrating session makes the commits without touching the working tree. For each patch in order, `git apply --cached openspec/changes/fix-dropdown-top-layer/reference/<patch>` (it applies to the index, and exits 0 although the working tree already has the patch), then `git commit` with a subject and a body that says what was wrong and what happens now:
  - `01-top-layer.patch`: `fix: Show the suggestions list above everything, placed below the field wherever it is appended (#893, #963, #1185)`; the body credits PR #1510 and its authors `@ThomasSarlin` and `@esnunes` for the diagnosis of the dialog case;
  - `02-default-container.patch`: `fix: Append the suggestions list inside the dialog, popover or fullscreen element around the field (#1222)`.

  Then `git diff -- src tests README.md` must print nothing. Last, one commit `docs(openspec): Record the defects fixed by fix-dropdown-top-layer` with the skill file and this file.
- The pull request into `next` says "Fixes #1222, fixes #963", names #893 and #1185 (fixed, though closed) and #1390 (not in this change), and carries the release-notes lines of `design.md`, which the maintainer confirmed (task 5.1).
- Once the pull request is open, the orchestrating session drafts a comment on #1222 that links it, and posts it only after the maintainer approves it. PR #1510 was commented on and closed on 2026-12-15, at the maintainer's request.
- After the merge, the change is archived in its own pull request (`tagify-openspec`, "Archiving").
