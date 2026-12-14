# Tasks

## Rules for whoever applies these tasks

1. **Where.** Work in the worktree and on the branch `fix/mix-mode-removing` that the orchestrating session gives you (if it names another branch, task 0.3 expects that name) (`.agents/skills/tagify-openspec/APPLYING.md`). It is made from `origin/next` and already holds this change folder in its own commit. Run every command from the root folder of that worktree.
2. **How commands are run.** The commands are written for a POSIX shell (Git Bash on Windows). Run them one at a time, in the order given, without pipes. "Exits 0" means the exit code of that command. Copy each command exactly as written, quotes included: `'src/*'` must reach `git` with its `*`.
3. **RTK.** Run `rtk --version` once before task 0.2. If it prints a version, a hook of your shell rewrites commands and shortens their output, so the outputs that the tasks quote do not appear. Then put `rtk proxy ` in front of every command of this file, `git`, `grep` and `node` included (`rtk proxy git status --short`). A redirect such as `> ../mmr-1.2.txt` stays at the end of the command. `echo` and `date` are shell builtins or plain tools whose output you need whole: run them without `rtk proxy`, also where they follow a `;` (`…; echo "exit=$?" >> ../mmr-4.1.txt`). `rtk proxy` passes on the exit code of the command it runs. If `rtk --version` fails, run the commands as written.
4. **Playwright.** Every Playwright command in this file already has `--reporter=line --retries=0` and writes its output to a file in the parent folder of the worktree (`> ../mmr-<task>.txt`), so that the file never shows in `git status`. You then check that file with `grep -c`, which prints the number of matching lines (and exits 1 when that number is 0: that exit code is not a failure). The closing summary has one line per outcome, such as `  12 failed`, `  2 skipped` and `  301 passed (1.7m)`. A run with no failure has no `failed` line.
5. **Time.** Each run of `tests/mix-mode.spec.js` in three engines (tasks 1.2, 1.4, 2.2, 2.4, 3.2, 3.4) takes about 2 minutes. Task 4.1 (the suite in three engines) takes 10 to 25 minutes, task 4.2 about 3, task 4.3 about 4. Run tasks 4.1, 4.2 and 4.3 in the background and wait until each has ended: their commands end with `; echo "exit=$?" >> ../mmr-<task>.txt`, which writes the exit code of Playwright into the last line of the file, and their `Verify:` reads it from there. Never start the next command before the previous one has ended, and never run two Playwright commands at once, also not from another worktree.
6. **The files you change, and only these:**
   - `src/parts/events.js`, `src/tagify.js` and `tests/mix-mode.spec.js`: only with the `git apply` commands of this file;
   - `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`: the rows of task 5.1;
   - `.agents/skills/tagify-internals/MIX-MODE.md` and `.agents/skills/tagify-internals/SKILL.md`: task 5.2;
   - `.agents/skills/tagify-ci-and-prs/SKILL.md`: task 5.3;
   - this file, `openspec/changes/fix-mix-mode-removing/tasks.md`, to tick tasks.

   Do not edit `dist/`, `docs/`, `index.html` or `README.md`. Do not change an assertion, and do not add `test.skip`, `test.fixme` or a mark.
7. **Ticking.** Tick a task (change its `- [ ]` to `- [x]` in this file, with your editor) right after its `Verify:` holds, before you start the next task. Do not tick a `(maintainer)` task: the orchestrating session ticks task 0.1 before it hands the tasks over, so you find it ticked. From your first tick on, `git status --short` lists ` M openspec/changes/fix-mix-mode-removing/tasks.md`; the tasks below say so where they check it.
8. **Stop rule.** If a command fails or a `Verify:` does not hold, stop: leave the working tree as it is and report the task number, the command and its complete output (for a Playwright command, the complete file it wrote). A failure that a task announces as expected is not a failure. Any other failure is, and so is an announced failure that does not happen. A failure in group 4 in a test that this change does not touch is a stop too: report it, do not rerun it.
9. **Never commit, push or open a pull request.** The session that orchestrates does that (`tagify-ci-and-prs`), as "Workflow follow-up" says.

## 0. Before anything is applied

- [x] 0.1 **(maintainer)** Answer the open questions of `design.md` ("Open Questions"). An answer other than the recommendation to question 1 or 2 changes a patch: then the orchestrating session changes the plan first. The orchestrating session records the answers in `design.md`, ticks this task and commits both before handing the tasks over. The applier does not start while this task is unticked.
- [ ] 0.2 Run `git status --short`. Verify: it prints nothing. (You have not ticked anything yet; this file is unmodified.)
- [ ] 0.3 Run `git branch --show-current`. Verify: it prints `fix/mix-mode-removing`.
- [ ] 0.4 Run `git merge-base --is-ancestor origin/next HEAD`. Verify: it exits 0 and prints nothing.
- [ ] 0.5 Run `git diff --name-only origin/next HEAD`. Verify: every line it prints starts with `openspec/changes/fix-mix-mode-removing/`.
- [ ] 0.6 If the folder `node_modules` does not exist in the worktree root, run `pnpm install --frozen-lockfile --prefer-offline`; if it exists, run nothing. Then run `pnpm exec playwright --version`. Verify: the last command prints `Version 1.66.0`.
- [ ] 0.7 Run `git apply --check openspec/changes/fix-mix-mode-removing/reference/01-remove-event.patch`. Verify: it exits 0 and prints nothing. (Patches 02 and 03 build on the patches before them, so they apply only after those: tasks 2.1 and 3.1 apply them, and a `git apply` that fails changes nothing.)

## 1. Patch 01: `remove` when the browser removes a tag

- [ ] 1.1 Run `git apply --include='tests/*' openspec/changes/fix-mix-mode-removing/reference/01-remove-event.patch`. Verify: it exits 0, and then `git diff --shortstat -- src tests` prints ` 1 file changed, 40 insertions(+), 8 deletions(-)`.
- [ ] 1.2 Run `pnpm exec playwright test tests/mix-mode.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../mmr-1.2.txt`. This run is expected to fail: the four tests without their marks assert the fix, which is not applied yet. The two tests the patch adds pass already: they guard against a `remove` too many, which only the patch could bring. Verify all of:
  - the Playwright command exits 1;
  - `grep -c " 12 failed" ../mmr-1.2.txt` prints `1`;
  - `grep -c " 307 passed" ../mmr-1.2.txt` prints `1`;
  - `grep -c " 2 skipped" ../mmr-1.2.txt` prints `1`;
  - `grep -c -E "^ +[0-9]+\) \[" ../mmr-1.2.txt` prints `12` (the numbered headings of the failed tests, such as `  1) [chromium] › tests\mix-mode.spec.js:108:1 › …`);
  - `grep -c -E "^ +[0-9]+\) \[.*(#422 #335 Backspace directly after a tag|Delete directly before a tag|#1366 a \"remove\" listener|fires \"remove\" for each of them)" ../mmr-1.2.txt` prints `12` (the four tests in each of the three engines, and no other test).
- [ ] 1.3 Run `git apply --include='src/*' openspec/changes/fix-mix-mode-removing/reference/01-remove-event.patch`. Verify: it exits 0, and then `git diff --shortstat -- src tests` prints ` 2 files changed, 53 insertions(+), 10 deletions(-)`.
- [ ] 1.4 Run `pnpm exec playwright test tests/mix-mode.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../mmr-1.4.txt`. Verify: it exits 0, `grep -c " 319 passed" ../mmr-1.4.txt` prints `1`, and `grep -c " failed" ../mmr-1.4.txt` prints `0`.

## 2. Patch 02: Backspace removes a tag that starts a line

- [ ] 2.1 Run `git apply --include='tests/*' openspec/changes/fix-mix-mode-removing/reference/02-backspace-tag-at-line-start.patch`. Verify: it exits 0, and then `git diff --shortstat -- src tests` prints ` 2 files changed, 110 insertions(+), 15 deletions(-)`.
- [ ] 2.2 Run `pnpm exec playwright test tests/mix-mode.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../mmr-2.2.txt`. This run is expected to fail, as the fix is not applied yet: the #1482 test lost its mark and fails in Chromium and WebKit (Firefox removes the tag by itself); the added tests with a readonly tag and with a hiding tag fail in the three engines; the added test with a `beforeKeyDown` hook passes already (it guards against a defect of an earlier version of the patch). Verify all of:
  - the Playwright command exits 1;
  - `grep -c " 8 failed" ../mmr-2.2.txt` prints `1`;
  - `grep -c " 320 passed" ../mmr-2.2.txt` prints `1`;
  - `grep -c " 2 skipped" ../mmr-2.2.txt` prints `1`;
  - `grep -c -E "^ +[0-9]+\) \[" ../mmr-2.2.txt` prints `8`;
  - `grep -c -E "^ +[0-9]+\) \[(chromium|webkit)\].*#1482 Backspace on a new line after a tag" ../mmr-2.2.txt` prints `2`;
  - `grep -c -E "^ +[0-9]+\) \[.*#1482 Backspace right after a tag removes it when the last tag is readonly" ../mmr-2.2.txt` prints `3`;
  - `grep -c -E "^ +[0-9]+\) \[.*Backspace right after a tag that is still hiding" ../mmr-2.2.txt` prints `3`.
- [ ] 2.3 Run `git apply --include='src/*' openspec/changes/fix-mix-mode-removing/reference/02-backspace-tag-at-line-start.patch`. Verify: it exits 0, and then `git diff --shortstat -- src tests` prints ` 2 files changed, 126 insertions(+), 17 deletions(-)`.
- [ ] 2.4 Run `pnpm exec playwright test tests/mix-mode.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../mmr-2.4.txt`. Verify: it exits 0, `grep -c " 328 passed" ../mmr-2.4.txt` prints `1`, and `grep -c " failed" ../mmr-2.4.txt` prints `0`.

## 3. Patch 03: a refused tag leaves the original field

- [ ] 3.1 Run `git apply --include='tests/*' openspec/changes/fix-mix-mode-removing/reference/03-refused-tag-leaves-field.patch`. Verify: it exits 0, and then `git diff --shortstat -- src tests` prints ` 2 files changed, 148 insertions(+), 21 deletions(-)`.
- [ ] 3.2 Run `pnpm exec playwright test tests/mix-mode.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../mmr-3.2.txt`. This run is expected to fail: the two refused-tag tests lost their marks, and the added `keepInvalidTags` test asserts the fix too. Verify all of:
  - the Playwright command exits 1;
  - `grep -c " 9 failed" ../mmr-3.2.txt` prints `1`;
  - `grep -c " 322 passed" ../mmr-3.2.txt` prints `1`;
  - `grep -c " 2 skipped" ../mmr-3.2.txt` prints `1`;
  - `grep -c -E "^ +[0-9]+\) \[" ../mmr-3.2.txt` prints `9`;
  - `grep -c -E "^ +[0-9]+\) \[.*a refused tag › with .(duplicates: false|keepInvalidTags|enforceWhitelist)" ../mmr-3.2.txt` prints `9`.
- [ ] 3.3 Run `git apply --include='src/*' openspec/changes/fix-mix-mode-removing/reference/03-refused-tag-leaves-field.patch`. Verify: it exits 0, and then `git diff --shortstat -- src tests` prints ` 3 files changed, 152 insertions(+), 21 deletions(-)`.
- [ ] 3.4 Run `pnpm exec playwright test tests/mix-mode.spec.js --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../mmr-3.4.txt`. Verify: it exits 0, `grep -c " 331 passed" ../mmr-3.4.txt` prints `1`, and `grep -c " failed" ../mmr-3.4.txt` prints `0`.

## 4. Against everything

- [ ] 4.1 Run `pnpm exec playwright test --project=chromium --project=firefox --project=webkit --reporter=line --retries=0 > ../mmr-4.1.txt; echo "exit=$?" >> ../mmr-4.1.txt` (the suite of `pnpm run test:browsers`), in the background (rule 5). Verify: `grep -c "^exit=0$" ../mmr-4.1.txt` prints `1`, and `grep -c -E "^ +[0-9]+ failed" ../mmr-4.1.txt` prints `0`. Write the `passed` and `skipped` lines of its summary into your report.
- [ ] 4.2 Run `pnpm run test:dist --reporter=line --retries=0 > ../mmr-4.2.txt; echo "exit=$?" >> ../mmr-4.2.txt` (pnpm passes the two options on to `playwright test`), in the background (rule 5). It rebuilds `dist/`, `index.html` and `docs/examples/dist/` (`rollup -c`, whose output goes into the file too), then runs the suite against the build. Verify: `grep -c "^exit=0$" ../mmr-4.2.txt` prints `1`, and `grep -c -E "^ +[0-9]+ failed" ../mmr-4.2.txt` prints `0`. Write the `passed` and `skipped` lines of its summary into your report. **If this Verify does not hold, do task 4.4 (the restore) and then stop**: an exception to rule 8, so that the build does not stay in the tree; skip task 4.3.
- [ ] 4.3 Run `pnpm exec playwright test tests/mix-mode.spec.js -g "#422 #335|Delete directly before a tag|#1366|fires \"remove\" for each|#1482|a refused tag|still hiding|answers later" --project=chromium --project=firefox --project=webkit --project=dist --repeat-each=20 --reporter=line --retries=0 > ../mmr-4.3.txt; echo "exit=$?" >> ../mmr-4.3.txt` (the 7 tests whose marks went and the 6 added, 20 times in each project; `dist` uses the build of task 4.2). Verify: `grep -c "^exit=0$" ../mmr-4.3.txt` prints `1`, and `grep -c " 1040 passed" ../mmr-4.3.txt` prints `1`. If this Verify does not hold, do task 4.4 and then stop.
- [ ] 4.4 Run `git restore dist index.html docs/examples/dist`. Verify: it exits 0, and then `git status --short -- dist docs index.html` prints nothing.
- [ ] 4.5 Run `node openspec/changes/archive/2026-12-05-overhaul-test-suite/check-scenarios.mjs`, then `node openspec/changes/archive/2026-12-05-overhaul-test-suite/check-scenarios.mjs deferred`. Verify: both exit 0.

## 5. Records

- [ ] 5.1 Open `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`. In the table of the section "Fixed since", find the last row (it starts with `| 2026-12-13 | decision 18 |`); below it come a blank line and the heading `## Anything not decided here`. Insert these three rows directly below that last row, above the blank line. Run `date +%F` once and replace each `YYYY-MM-DD` with what it prints; use that same date in task 5.3:

  ```
  | YYYY-MM-DD | mix-mode 1.11, 1.12, 1.13, deferred 2.8 (decision 13, #422, #335, #1366) | In mix mode, a tag that the browser removes (Backspace, Delete, a deleted selection) fires `remove`, one per tag, with its `index` and `data` but no `tag`, the element being gone: `onMixTagsInput` compares the value before and after it rebuilds it from the DOM, and like `updateValueByDOMTags()` it counts neither a refused tag nor a hiding one, which would otherwise get a `remove` of their own. The caret is saved first, so that a listener can insert at it (the change `fix-mix-mode-removing`, as are the rows below) |
  | YYYY-MM-DD | deferred 2.9 (#1482) | Backspace with the caret between two children of the input, right after a tag, removes the tag with `removeTags()`, unless the tag is already hiding: Chromium and WebKit deleted nothing there, so a tag that starts a line could not be removed. The node before the caret is read when the key is pressed, before the `beforeKeyDown` hook answers, and the readonly check reads the same node (it read the last tag of the field, so a readonly tag at the end blocked the removal). The test presses Backspace 3 times, not 6 (the line break, the space, the tag), and reads the highlighted suggestion through `t.run()`, where a locator assertion crashed Firefox's page on CI |
  | YYYY-MM-DD | deferred 2.12, 2.13 (decision 55) | A refused tag that disappears from a mix field also leaves the original field: the silent `removeTags()` of a refused tag calls `update()` in mix mode, and `change` fires. The same holds for a tag kept by `keepInvalidTags` and removed with its × |
  ```

  Verify: `git diff --numstat -- openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md` prints a line that starts with `3	0	` (three lines added, none removed).
- [ ] 5.2 In `.agents/skills/tagify-internals/MIX-MODE.md`, make two replacements, each of a whole sentence:
  - `A silent \`removeTags(elm, true)\` does not call it: a refused tag leaves the DOM but stays in the field (marks in \`mix-mode.spec.js\`, "a refused tag").` becomes `A silent \`removeTags(elm, true)\` (a refused tag going away, or with \`keepInvalidTags\` a kept one removed with its ×) calls it in mix mode only, since in the other modes the refused tag was never in the field.`
  - `No \`remove\` event fires on that path (decision 13: one per tag is the target; marks).` becomes `It then fires \`remove\` for each entry of the old value whose \`__tagId\` is gone, with \`index\` and \`data\` but no \`tag\` (decision 13), after \`setStateSelection()\` so that a listener can insert at the caret (#1366); like \`updateValueByDOMTags()\`, it counts neither a refused tag nor a hiding one. Where the browser deletes nothing, Backspace with a tag right before the caret, between two children of the input, the mix branch of \`onKeydown\` removes the tag with \`removeTags()\` unless it is already hiding (#1482).`

  Change nothing else in that file: the section "Keys", which lists the cases the handler of Backspace and Delete handles itself, stays as it is.

  Then, in `.agents/skills/tagify-internals/SKILL.md`, in the paragraph that starts with `Both \`onKeydown\` and the list handler do their work inside`, the sentence `A promise callback runs after the key's own action, so whatever the key must not do by itself is \`preventDefault()\`ed synchronously, before the hook is called (commit a3071bd: Enter added the tag twice in Firefox).` stays, and directly after it, separated by one space, comes this sentence: `For the same reason what the key acts on is read there too, the typed text (commit 8508ae9, #910) and in mix mode the node before the caret (the change \`fix-mix-mode-removing\`): read in the callback, it may already be what the key's own action left.`

  Verify: `git diff --numstat -- .agents/skills/tagify-internals/MIX-MODE.md` prints a line that starts with `2	2	`, `grep -c "No \`remove\` event fires" .agents/skills/tagify-internals/MIX-MODE.md` prints `0`, `git diff --numstat -- .agents/skills/tagify-internals/SKILL.md` prints a line that starts with `1	1	`, and `grep -c "what the key acts on is read there too" .agents/skills/tagify-internals/SKILL.md` prints `1`.
- [ ] 5.3 In `.agents/skills/tagify-ci-and-prs/SKILL.md`, section "Known flaky tests", make three replacements:
  - The heading line `## Known flaky tests (as of 2026-12-05)` becomes `## Known flaky tests (as of YYYY-MM-DD)`, with the date you used in task 5.1.
  - The line `Noise, the only one:`, the blank line below it, and the list item below that (one line, which starts with `- **Firefox, \`#1482 Backspace on a new line`) become this one line; the blank line that follows the list item stays, so one blank line separates the new line from `Findings that recur, undiagnosed: …`:

    ```
    No noise is known. The Firefox test `#1482 Backspace on a new line after a tag on its own line removes the line break and then the tag` (`tests/mix-mode.spec.js`) crashed Firefox's page (`Error: Page crashed`) in its first attempt in 6 runs of 4 and 5 December, every time at a locator assertion on the open list; it has not crashed since 5 December 13:22 UTC, and since the change `fix-mix-mode-removing` it reads the list through `t.run()`. A `Page crashed` in it or in any other test is a finding: name the line it crashed at.
    ```
  - In the list item that starts with `- **Chromium, \`#563 custom classNames`, the words `flaky in 3 of those 11 runs` become `flaky in 3 of the 11 runs of 4 and 5 December`.

  Verify: `grep -c "Noise, the only one" .agents/skills/tagify-ci-and-prs/SKILL.md` prints `0`, `grep -c "No noise is known" .agents/skills/tagify-ci-and-prs/SKILL.md` prints `1`, `grep -c "those 11 runs" .agents/skills/tagify-ci-and-prs/SKILL.md` prints `0`, `grep -c "as of 2026-12-05" .agents/skills/tagify-ci-and-prs/SKILL.md` prints `0`, and `git diff --numstat -- .agents/skills/tagify-ci-and-prs/SKILL.md` prints a line that starts with `3	5	`.
- [ ] 5.4 Run `git status --short`. Verify: it prints exactly these eight lines, and nothing else. `tasks.md` is among them because you ticked tasks; this check does not depend on whether 5.4 itself is ticked yet.

  ```
   M .agents/skills/tagify-ci-and-prs/SKILL.md
   M .agents/skills/tagify-internals/MIX-MODE.md
   M .agents/skills/tagify-internals/SKILL.md
   M openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md
   M openspec/changes/fix-mix-mode-removing/tasks.md
   M src/parts/events.js
   M src/tagify.js
   M tests/mix-mode.spec.js
  ```

## 6. For the maintainer

- [ ] 6.1 **(maintainer)** Confirm the release-notes line of `design.md` ("Release notes"), or give your own (open question 3); the first version was confirmed, the two clauses added after the review were not yet. The pull request carries it.

## Workflow follow-up

- Before handing over the tasks, the orchestrating session commits this change folder on the branch `fix/mix-mode-removing` (made from `origin/next`) as `docs(openspec): Plan the change fix-mix-mode-removing`. It hands the tasks over only once task 0.1 is ticked and committed.
- After group 5, the orchestrating session makes the commits without touching the working tree. For each patch in order, `git apply --cached openspec/changes/fix-mix-mode-removing/reference/<patch>` (it applies to the index, and exits 0 although the working tree already has the patch), then `git commit` with a subject and a body that says what was wrong and what happens now:
  - `01-remove-event.patch`: `fix: Fire "remove" for each tag the browser removes in mix mode (#422, #1366)`;
  - `02-backspace-tag-at-line-start.patch`: `fix: Remove a tag that starts a line with Backspace in mix mode (#1482)`;
  - `03-refused-tag-leaves-field.patch`: `fix: Take a refused tag out of the original field in mix mode`.

  Then `git diff -- src tests` must print nothing. Last, one commit `docs(openspec): Record the defects fixed by fix-mix-mode-removing` with `decisions.md`, the three skill files and this file.
- The pull request into `next` carries the release-notes line (`tagify-ci-and-prs`).
- After the merge, the change is archived in its own pull request (`tagify-openspec`, "Archiving").
