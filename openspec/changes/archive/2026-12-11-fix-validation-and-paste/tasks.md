# Tasks

## Rules for whoever applies these tasks

1. Work in the worktree and on the branch the orchestrating session gives you (`.agents/skills/tagify-openspec/APPLYING.md`): it is made from `origin/next` and already holds this change folder in its own commit. Run every command from its root, one at a time, without pipes. "Exits 0" means the exit code of that command.
2. The files you change, and only these:
   - `src/tagify.js`, `src/parts/events.js`, `tests/validation.spec.js`, `tests/paste.spec.js`, `tests/edit-tags.spec.js` and `README.md`: only by applying the patches of `openspec/changes/fix-validation-and-paste/reference/`, in the order of the groups;
   - `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`: four rows, as task 6.5 says;
   - this file, to tick tasks.

   Do not edit `dist/`, `docs/` or `index.html`, nor `README.md` by hand. Do not change an assertion by hand, and do not add `test.skip`, `test.fixme` or a mark.
3. If a command fails or a verification does not hold, stop: leave the working tree as it is and report the task number, the command and its complete output. A failure that this file announces as expected is not a failure; any other one is, and so is an announced failure that does not happen.
4. Never commit, push or open a pull request. The session that orchestrates does that (`tagify-ci-and-prs`), one commit per group, from the patches (see "Workflow follow-up").
5. Groups 1 to 5 must be done in their order: each patch is made on top of the one before. Groups 1 to 4 have the same three steps: apply the source part of the patch and see its marked tests pass unexpectedly; apply the rest; see the files pass. Group 5 adds a test, so its order is the other way round: the test first, failing; then the source part.
6. `P` stands for `openspec/changes/fix-validation-and-paste/reference`. "In the three engines" means the command ends with `--project=chromium --project=firefox --project=webkit`.

## 0. Starting state

- [x] 0.1 Verify all of: `git status --short` prints nothing; `git merge-base --is-ancestor origin/next HEAD` exits 0; `git log -1 --format=%s` prints `docs(openspec): Plan the change fix-validation-and-paste`; `git apply --check P/01-pattern-string.patch` exits 0.

## 1. A `pattern` given as a string

- [x] 1.1 Run `git apply --include=src/* P/01-pattern-string.patch`. Verify: it exits 0, and `git status --short` lists only `src/tagify.js`.
- [x] 1.2 Run `pnpm exec playwright test tests/validation.spec.js` in the three engines. Expected: exit 1, exactly `15 failed`, each `Expected to fail, but passed.`: these five tests in each engine.
  - "a refused value › a value that does not match `pattern` given as a string, typed, adds no tag, fires "invalid" with the reason and leaves the input empty"
  - the same with `pasted` in place of `typed`, and with `given to addTags()`
  - "a refused value › a value that does not match `pattern` given as a string, in the initial value, becomes no tag"
  - "`pattern` › given as a string setting, refuses a value that does not match"
- [x] 1.3 Run `git apply --exclude=src/* P/01-pattern-string.patch`, then the command of 1.2 again. Verify: both exit 0, and the second has no `failed` in its summary. (The patch also adds one sentence to the `pattern` row of `README.md`.)

## 2. `createInvalidTags: false`

- [x] 2.1 Run `git apply --include=src/* P/02-create-invalid-tags.patch`. Verify: it exits 0.
- [x] 2.2 Run `pnpm exec playwright test tests/validation.spec.js` in the three engines. Expected: exit 1, exactly `6 failed`, each `Expected to fail, but passed.`: in each engine, "with `createInvalidTags: false` a refused value stays in the input" and "#1074 with `createInvalidTags: false` a value that does not match `pattern` creates no tag and stays in the input".
- [x] 2.3 Run `git apply --exclude=src/* P/02-create-invalid-tags.patch`, then the command of 2.2 again. Verify: both exit 0, no `failed`.

## 3. Pasted lines

- [x] 3.1 Run `git apply --include=src/* P/03-pasted-lines.patch`. Verify: it exits 0.
- [x] 3.2 Run `pnpm exec playwright test tests/paste.spec.js` in the three engines. Expected: exit 1, exactly `9 failed`, each `Expected to fail, but passed.`: in each engine, "pasting several lines adds one tag per line", "pasting as tags › pasting three lines into an empty field adds one tag per line" and "pasting as tags › #267 pasted lines of e-mail addresses become one tag each, and a repeated one is refused".
- [x] 3.3 Run `git apply --exclude=src/* P/03-pasted-lines.patch`, then the command of 3.2 again. Verify: both exit 0, no `failed`.

## 4. A paste into a tag being edited

- [x] 4.1 Run `git apply --include=src/* P/04-paste-while-editing.patch`. Verify: it exits 0.
- [x] 4.2 Run `pnpm exec playwright test tests/paste.spec.js tests/edit-tags.spec.js` in the three engines. Expected: exit 1, exactly `6 failed`, each `Expected to fail, but passed.`: in each engine, "#1131 text and markup pasted into a tag being edited are inserted as plain text, and the tag keeps one value" (`tests/paste.spec.js`) and "text pasted into a tag being edited is inserted as plain text at the caret" (`tests/edit-tags.spec.js`).
- [x] 4.3 Run `git apply --exclude=src/* P/04-paste-while-editing.patch`, then the command of 4.2 again. Verify: both exit 0, no `failed`.

## 5. The caret after a paste into a tag being edited

- [x] 5.1 Run `git apply --exclude=src/* P/05-caret-after-paste.patch`. Verify: it exits 0, and `git diff --numstat -- tests/edit-tags.spec.js` now prints `20`, `2` and the path (the two lines of the mark of group 4, and the new test).
- [x] 5.2 Run `pnpm exec playwright test tests/edit-tags.spec.js` in the three engines. Expected: exit 1, exactly `5 failed`, each an assertion of `t.expectTags`, not `Expected to fail, but passed.`:
  - "text pasted into a tag being edited, at the end, leaves the caret after it" in Chromium and in Firefox, which receive `aZ` where `aboldZ` is expected (it passes in WebKit);
  - "text pasted into a tag being edited, in the middle, leaves the caret after it" in the three engines, which receive `aZb` (Chromium, Firefox) or `aXbZ` (WebKit) where `aXZb` is expected.
- [x] 5.3 Run `git apply --include=src/* P/05-caret-after-paste.patch`, then the command of 5.2 again. Verify: both exit 0, no `failed`.

## 6. Prove it and record it

- [x] 6.1 Run `git diff --shortstat -- src tests README.md`. Verify: it prints `6 files changed, 48 insertions(+), 34 deletions(-)`.
- [x] 6.2 Run `pnpm exec playwright test --project=chromium`, then `pnpm exec playwright test --project=firefox`, then `pnpm exec playwright test --project=webkit`. Verify: each exits 0, and no summary says `failed` (on 2026-12-06, in the prototype: Chromium 989 passed, 18 skipped; Firefox 988 passed, 19 skipped; WebKit 980 passed, 27 skipped. Once, Firefox timed out while setting up the page of "a listener added with on("dblclick") gets the element, the index and the data of the tag"; see `design.md`). If a test fails, run it alone in that engine with `--repeat-each=20 --retries=0`, report both results and stop. The flaky tests that `tagify-ci-and-prs` lists are reported like any other failure; the orchestrating session decides.
- [x] 6.3 Run `pnpm run test:dist`, then `git restore dist index.html docs/examples/dist`. Verify: the first exits 0 (on 2026-12-06, in the prototype: 990 passed, 17 skipped), and `git status --short -- dist docs index.html` prints nothing afterwards.
- [x] 6.4 Run `node openspec/changes/archive/2026-12-05-overhaul-test-suite/check-scenarios.mjs`, then the same command with the argument `deferred`. Verify: both exit 0.
- [x] 6.5 In `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`, in the table of the section "Fixed since", add these four rows after the last one, with the day you apply them in place of `YYYY-MM-DD`:

  ```
  | YYYY-MM-DD | validation 1.2 (decision 7) | A `pattern` given as a string validates like the `pattern` attribute: `applySettings` compiles it with `new RegExp()`, except in mix mode, where the string is the start of a tag (the change `fix-validation-and-paste`, as are the rows below) |
  | YYYY-MM-DD | validation 1.15 (decision 6, #1074) | With `createInvalidTags: false` a refused value stays in the input after Enter, a paste or a blur: `prepareNewTagNode` gives its text back to `addTags`, as before the refactoring of 2024 (commit 2c12c02) |
  | YYYY-MM-DD | paste 1.3, 1.4 (decision 8, #267) | A line break in pasted text ends a tag: the paste handler cuts the text into lines, and each line is split by the delimiters |
  | YYYY-MM-DD | deferred 1.3, 3.4 (#1131) | Text pasted into a tag being edited is saved as it shows: the text nodes of the tag are merged after the paste, so reading its text no longer joins them with the delimiter. The caret is then put after the pasted text, which used to stay selected (decided by the maintainer on 2026-12-06, with a new test) |
  ```

  Verify: `git diff --numstat -- openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md` prints `4`, `0` and the path.
- [x] 6.6 Run `git grep -c "test.fail(" -- "tests/*.spec.js"`. Verify: the counts add up to 80, `tests/edit-tags.spec.js:2` is among them, and neither `tests/validation.spec.js` nor `tests/paste.spec.js` is listed.
- [x] 6.7 Run `git status --short`. Verify: it lists exactly these 8 files as modified, and nothing else: `README.md`, `src/tagify.js`, `src/parts/events.js`, `tests/validation.spec.js`, `tests/paste.spec.js`, `tests/edit-tags.spec.js`, `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md` and `openspec/changes/fix-validation-and-paste/tasks.md`.

## 7. For the maintainer

- 7.1 **(maintainer)** Dropped by the maintainer on 2026-12-11, who relied on the three engines of the automated suite: In a desktop browser, on the branch's `index.html` served after `pnpm run test:dist`, or on a page that loads `src/`, with the real clipboard: copy three lines from a text editor and paste them into a field; double-click a tag, put the caret in the middle of its text, paste a word copied from a web page, type a letter, and press Enter. Note in `design.md`, under "Not verified", what you saw.
- [x] 7.2 **(maintainer)** (Confirmed as written on 2026-12-11.) Confirm or change the wording of the release-notes lines of `proposal.md` (decided on 2026-12-06: the string `pattern` under "Breaking change", the three others as fixes), and put them in the notes of the next release. Record the answer here.
- [x] 7.3 **(maintainer)** Decide whether the scenarios of `specs/validation/spec.md` and `specs/paste/spec.md` that no test covers yet get tests, in this pull request or later (they were measured in the prototype: `design.md`, "What the fix does"). Record the answer here. Answered on 2026-12-06, in the review of #1538: in this pull request, the four rows of pasted lines (patch 10) and the paths of `createInvalidTags: false` (patch 7).

## 8. Review follow-ups

Applied by the orchestrating session on 2026-12-06, after the review of #1538 (`design.md`, "Review follow-ups"); the rules above hold. Each patch of `P/06` to `P/12` is one commit on top of the branch, in that order.

- [x] 8.1 Verify: `git log -1 --format=%s` prints `docs(openspec): Plan the review follow-ups of fix-validation-and-paste`, `git status --short` prints nothing but untracked files that were there before, and `git apply --check P/06-typed-text-back.patch` exits 0.
- [x] 8.2 Apply `P/06-typed-text-back.patch` without its `src/` part, and run `pnpm exec playwright test tests/validation.spec.js -g "as it was typed"` in the three engines. Expected: exit 1, exactly `6 failed`, each an assertion of the input's text (`u1` or `A`). Then apply the `src/` part and run it again. Verify: exit 0.
- [x] 8.3 Apply `P/07-user-paths-keep-the-text.patch` without its `src/` part, and run `pnpm exec playwright test tests/validation.spec.js tests/dropdown.spec.js -g "createInvalidTags: false. a refused value|#600"` in the three engines. Expected: exit 1, the rows "in the initial value", "written to the field from outside", "chosen by dropdown.selectAll() over `maxTags`" and "given to addTags() with its second parameter" fail in each engine, and "chosen from the suggestions" and #600 in Chromium and WebKit (the key lands before the text). Then apply the `src/` part and run it again. Verify: exit 0.
- [x] 8.4 Apply `P/08-caret-on-the-merged-text.patch` without its `src/` part, and run `pnpm exec playwright test tests/edit-tags.spec.js -g "template puts an element"` in the three engines. Expected: exit 1, in each engine: Chromium and Firefox save `aZ` (the selection stays on the pasted text, because `collapse` threw), WebKit reports the uncaught error "The index is not in the allowed range.". Then apply the `src/` part and run it again. Verify: exit 0.
- [x] 8.5 Apply `P/09-caret-and-focus-outside.patch` without its `src/` part, and run `pnpm exec playwright test tests/focus.spec.js tests/edit-tags.spec.js tests/keyboard.spec.js tests/select-mode.spec.js` in the three engines. Expected: exit 1; failed: the five rows of "leaves the focus and the caret outside alone" in the engines `design.md` (9) lists, and the five tests whose marks the patch removes, in their engine. Then apply the `src/` part and run it again. Verify: exit 0.
- [x] 8.6 Apply `P/10-more-pasted-lines.patch` and run `pnpm exec playwright test tests/paste.spec.js` in the three engines. Verify: exit 0.
- [x] 8.7 Apply `P/11-refused-value-settings.patch` (README and `src/parts/defaults.js`) and `P/12-refused-values-skill.patch` (`.agents/skills/tagify-internals/SKILL.md`). Verify: both exit 0.
- [x] 8.8 Run the three engines on the whole suite, `pnpm run test:dist` (then restore), and both runs of `check-scenarios.mjs`. Verify: each exits 0; record the counts in `design.md`. Done on 2026-12-06: Chromium, Firefox and WebKit 3013 passed, 64 skipped, and one WebKit failure of the known flaky test "Backspace while the frame of the field has the focus never reaches the original field, in select mode, ...", which then passed 40 of 40 alone; `pnpm run test:dist` 1009 passed, 17 skipped; both `check-scenarios.mjs` runs exit 0.
- [x] 8.9 In "Fixed since" of `decisions.md`, add one row for patch 9 (the five marks) and extend the row of validation 1.15 with patches 6 and 7. Verify: `git grep -c "test.fail(" -- "tests/*.spec.js"` adds up to 75.

- [x] 8.10 The maintainer's review of 2026-12-06 asked for two passages to be easier to read: the paste's call of `addTags` (`onPaste`), now in named steps, and the caret after a chosen suggestion (`selectOption`), now an `if` with its reason. No behaviour changes; patches 03 and 07 of `reference/` keep the first wording.

## Workflow follow-up

- Before handing over the tasks, the orchestrating session makes the branch `fix/validation-and-paste` from `origin/next` and commits this change folder on it as `docs(openspec): Plan the change fix-validation-and-paste`.
- After group 6, the orchestrating session makes the commits from the patches, without touching the working tree: for each patch in order, `git apply --cached P/<patch>`, then `git commit` with its subject below and a body that says what was wrong and what happens now. Then `git diff -- src tests README.md` must print nothing. Last, one commit `docs(openspec): Record the defects fixed by fix-validation-and-paste` with `decisions.md` and this file.

  | Patch | Commit subject |
  |---|---|
  | 01 | `fix!: Validate with a pattern given as a string`, its body saying that this is the breaking change of the release notes |
  | 02 | `fix: Keep a refused value in the input with createInvalidTags: false (#1074)` |
  | 03 | `fix: Make a tag of each pasted line (#267)` |
  | 04 | `fix: Save text pasted into an edited tag as it shows (#1131)` |
  | 05 | `fix: Leave the caret after text pasted into an edited tag` |

- The pull request into `next` carries the release-notes lines of `proposal.md`, the breaking change first (`tagify-ci-and-prs`).
- After the merge, the change is archived in its own pull request (`tagify-openspec`, "Archiving").
