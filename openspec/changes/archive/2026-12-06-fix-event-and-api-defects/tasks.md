# Tasks

## Rules for whoever applies these tasks

1. Work in the worktree and on the branch the orchestrating session gives you (`.agents/skills/tagify-openspec/APPLYING.md`): it is made from `origin/next` and already holds this change folder in its own commit. Run every command from its root, one at a time, without pipes. "Exits 0" means the exit code of that command.
2. The files you change, and only these:
   - `src/tagify.js`, `src/parts/events.js`, `src/parts/suggestions.js`, `src/parts/EventDispatcher.js`, `tests/api.spec.js`, `tests/edit-tags.spec.js`, `tests/validation.spec.js`, `tests/events.spec.js`, `tests/dropdown.spec.js`, `tests/recipes.spec.js`, and `written/dropdown.md` and `written/events.md` in `openspec/changes/archive/2026-12-05-overhaul-test-suite/`: only by applying the patches of `openspec/changes/fix-event-and-api-defects/reference/`, in the order of the groups;
   - `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`: ten rows, as task 11.5 says;
   - this file, to tick tasks.

   Do not edit `dist/`, `docs/`, `index.html` or `README.md`. Do not change an assertion by hand, and do not add `test.skip`, `test.fixme` or a mark.
3. If a command fails or a verification does not hold, stop: leave the working tree as it is and report the task number, the command and its complete output. A failure that this file announces as expected is not a failure; any other one is, and so is an announced failure that does not happen.
4. Never commit, push or open a pull request. The session that orchestrates does that (`tagify-ci-and-prs`), one commit per group, from the patches (see "Workflow follow-up").
5. Groups 1 to 10 must be done in their order: each patch is made on top of the one before. Every group has the same three steps: apply the source part of its patch and see its marked tests pass unexpectedly; apply the rest; see its files pass.
6. `P` stands for `openspec/changes/fix-event-and-api-defects/reference`. "In the three engines" means the command ends with `--project=chromium --project=firefox --project=webkit`.

## 0. Starting state

- [x] 0.1 Verify all of: `git status --short` prints nothing; `git merge-base --is-ancestor origin/next HEAD` exits 0; `git log -1 --format=%s` prints `docs(openspec): Plan the change fix-event-and-api-defects`; `git apply --check P/01-add-tags-one-object.patch` exits 0.

## 1. `addTags()` with one object

- [x] 1.1 Run `git apply --include=src/* P/01-add-tags-one-object.patch`. Verify: it exits 0, and `git status --short` lists only `src/tagify.js`.
- [x] 1.2 Run `pnpm exec playwright test tests/api.spec.js` in the three engines. It is expected to exit 1 with exactly `6 failed`, each `Expected to fail, but passed.`: in each engine, "addTags() › accepts one object that is not in an array" and "addTags() › adds one object that is not in an array to an empty field".
- [x] 1.3 Run `git apply --exclude=src/* P/01-add-tags-one-object.patch`, then the command of 1.2 again. Verify: the first exits 0; the second exits 0 and its summary has no `failed`.

## 2. `setRangeAtStartEnd(true)`

- [x] 2.1 Run `git apply --include=src/* P/02-caret-at-start.patch`. Verify: it exits 0.
- [x] 2.2 Run `pnpm exec playwright test tests/api.spec.js` in the three engines. Expected: exit 1, exactly `3 failed`, each `Expected to fail, but passed.`: "setRangeAtStartEnd() with `true` puts the caret at the start of the input" in each engine.
- [x] 2.3 Run `git apply --exclude=src/* P/02-caret-at-start.patch`, then the command of 2.2 again. Verify: both exit 0, no `failed`.

## 3. `previousData` of the edit events

- [x] 3.1 Run `git apply --include=src/* P/03-previous-data.patch`. Verify: it exits 0.
- [x] 3.2 Run `pnpm exec playwright test tests/edit-tags.spec.js` in the three engines. Expected: exit 1, exactly `3 failed`, each `Expected to fail, but passed.`: "an edit confirmed with Enter gives both update events the data from before the edit as `previousData`" in each engine.
- [x] 3.3 Run `git apply --exclude=src/* P/03-previous-data.patch`, then the command of 3.2 again. Verify: both exit 0, no `failed`.

## 4. An edit confirmed without a change

- [x] 4.1 Run `git apply --include=src/* P/04-unchanged-edit.patch`. Verify: it exits 0.
- [x] 4.2 Run `pnpm exec playwright test tests/edit-tags.spec.js` in the three engines. Expected: exit 1, exactly `6 failed`, each `Expected to fail, but passed.`: in each engine, "an edit confirmed without a change fires neither "edit:beforeUpdate" nor "edit:updated", with Enter" and "…, with a click outside".
- [x] 4.3 Run `git apply --exclude=src/* P/04-unchanged-edit.patch`, then the command of 4.2 again. Verify: both exit 0, no `failed`.

## 5. The reason of "invalid" over `maxTags`

- [x] 5.1 Run `git apply --include=src/* P/05-invalid-message.patch`. Verify: it exits 0.
- [x] 5.2 Run `pnpm exec playwright test tests/validation.spec.js` in the three engines. Expected: exit 1, exactly `3 failed`, each `Expected to fail, but passed.`: "an edited tag, with `editTags.keepInvalid: false` › that was kept for `maxTags` fires "invalid" with the reason "number of tags exceeded"" in each engine.
- [x] 5.3 Run `git apply --exclude=src/* P/05-invalid-message.patch`, then the command of 5.2 again. Verify: both exit 0, no `failed`.

## 6. A change in the same burst as a load

- [x] 6.1 Run `git apply --include=src/* P/06-change-after-load.patch`. Verify: it exits 0.
- [x] 6.2 Run `pnpm exec playwright test tests/events.spec.js` in the three engines. Expected: exit 1, exactly `6 failed`, each `Expected to fail, but passed.`: in each engine, "addTags() in the same tick as the creation on a field with a value fires it once" and "addTags() directly after loadOriginalValues() fires it once".
- [x] 6.3 Run `git apply --exclude=src/* P/06-change-after-load.patch`, then the command of 6.2 again. Verify: both exit 0, no `failed`.

## 7. `dblclick` in `callbacks`

- [x] 7.1 Run `git apply --include=src/* P/07-dblclick-callback.patch`. Verify: it exits 0.
- [x] 7.2 Run `pnpm exec playwright test tests/events.spec.js` in the three engines. Expected: exit 1, exactly `6 failed`: in each engine, "a "dblclick" function in the `callbacks` setting is called" with `Expected to fail, but passed.`, and "every event name works as a `callbacks` function, exactly like a listener added with on()" with `Expected length: 21` and `Received length: 22`.
- [x] 7.3 Run `git apply --exclude=src/* P/07-dblclick-callback.patch`, then the command of 7.2 again. Verify: both exit 0, no `failed`.

## 8. #1513

- [x] 8.1 Run `git apply --include=src/* P/08-event-payload-1513.patch`. Verify: it exits 0.
- [x] 8.2 Run `pnpm exec playwright test tests/events.spec.js` in the three engines. Expected: exit 1, exactly `3 failed`, each `Expected to fail, but passed.`: "#1513 "dropdown:show" and "dropdown:hide" read no property of the list element" in each engine.
- [x] 8.3 Run `git apply --exclude=src/* P/08-event-payload-1513.patch`, then the command of 8.2 again. Verify: both exit 0, no `failed`.

## 9. The whole list of suggestions

- [x] 9.1 Run `git apply --include=src/* P/09-whole-list-of-suggestions.patch`. Verify: it exits 0.
- [x] 9.2 Run `pnpm exec playwright test tests/dropdown.spec.js tests/recipes.spec.js` in the three engines. Expected: exit 1, exactly `12 failed`. In each engine, with `Expected to fail, but passed.`: "`dropdown.selectAll()` adds every item of the whitelist, beyond `maxItems`", "the default footer says how many items `maxItems` hides" (`tests/dropdown.spec.js`) and "README: Example of overriding the `tag` template, the `dropdownFooter` template tells how many more items there are" (`tests/recipes.spec.js`); and "the templates `dropdownHeader` and `dropdownFooter` frame the items and get the listed suggestions", whose `toHaveText` receives `head 3` and `foot 3` where it expects 2.
- [x] 9.3 Run `git apply --exclude=src/* P/09-whole-list-of-suggestions.patch`, then the command of 9.2 again. Verify: both exit 0, no `failed`.

## 10. The data of `dropdown:select` for a string item

- [x] 10.1 Run `git apply --include=src/* P/10-select-data-of-a-string.patch`. Verify: it exits 0.
- [x] 10.2 Run `pnpm exec playwright test tests/dropdown.spec.js tests/events.spec.js` in the three engines. Expected: exit 1, exactly `6 failed`. In each engine: "a string item of a list opened without typed text gives "dropdown:select" its data as an object" with `Expected to fail, but passed.`, and "#572 "dropdown:select" gives the whitelist item itself, the suggestion element and the event, for a whitelist of strings", which receives `{ "value": "aaa" }` where it expects `"aaa"`.
- [x] 10.3 Run `git apply --exclude=src/* P/10-select-data-of-a-string.patch`. It prints `warning: 1 line adds whitespace errors.`, which is expected (the title written into `written/events.md` ends with a space, as the old one did). Then run the command of 10.2 again. Verify: both exit 0, no `failed`.

## 11. Prove it and record it

- [x] 11.1 Run `git diff --shortstat -- src tests openspec/changes/archive/2026-12-05-overhaul-test-suite/written`. Verify: it prints `12 files changed, 44 insertions(+), 59 deletions(-)`.
- [x] 11.2 Run `pnpm exec playwright test --project=chromium`, then `pnpm exec playwright test --project=firefox`, then `pnpm exec playwright test --project=webkit`. Verify: each exits 0, and no summary says `failed` (on 2026-12-05: Chromium 984 passed, 18 skipped; Firefox 983 passed, 19 skipped; WebKit 975 passed, 27 skipped). If a test fails, run it alone in that engine with `--repeat-each=20 --retries=0`, report both results and stop. The flaky tests that `tagify-ci-and-prs` lists are reported like any other failure; the orchestrating session decides.
- [x] 11.3 Run `pnpm run test:dist`, then `git restore dist index.html docs/examples/dist`. Verify: the first exits 0 (on 2026-12-05: 985 passed, 17 skipped), and `git status --short -- dist docs index.html` prints nothing afterwards.
- [x] 11.4 Run `node openspec/changes/archive/2026-12-05-overhaul-test-suite/check-scenarios.mjs`, then the same command with the argument `deferred`. Verify: both exit 0.
- [x] 11.5 In `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`, in the table of the section "Fixed since", add these ten rows after the last one, with the day you apply them in place of `YYYY-MM-DD`:

  ```
  | YYYY-MM-DD | api (decision 9) | `addTags()` accepts one tag object that is not in an array (the change `fix-event-and-api-defects`, as are the rows below) |
  | YYYY-MM-DD | deferred 4.2 | `setRangeAtStartEnd(true, node)` puts the caret at the start of the node, not after its first character |
  | YYYY-MM-DD | deferred 1.2 (decision 37) | `previousData` of `edit:beforeUpdate` and `edit:updated` holds the data from before the edit |
  | YYYY-MM-DD | edit-tags (decision 17) | An edit confirmed without a change restores the tag as Escape does and fires no edit event |
  | YYYY-MM-DD | deferred 1.1 | The `invalid` event of an edited tag over `maxTags` has the message "number of tags exceeded" |
  | YYYY-MM-DD | events (decision 21) | `loadOriginalValues()` clears `blockChangeEvent` at its end: a change in the same burst as a load fires one `change` |
  | YYYY-MM-DD | events (decision 19) | `dblclick` is in `customEventsList`, so a `dblclick` function in `callbacks` is called; the list has 22 names |
  | YYYY-MM-DD | deferred 4.1 (#1513) | Firing an event reads only the own properties of its data (commit 39533fa of `master`) |
  | YYYY-MM-DD | deferred 1.11 (decision 39), decision 28 | `state.dropdown.suggestions` holds the whole sorted list again: `selectAll()` adds every item, the default footer appears, and custom header and footer templates get every suggestion (decided by the maintainer on 2026-12-05; the test of row dropdown 6.1 now expects the whole list) |
  | YYYY-MM-DD | deferred 1.8, events 2.13 | `dropdown:select` gives a string item as `{ value }` also when the list was opened without typed text (decided by the maintainer on 2026-12-05; the test of row events 2.13 now expects the object) |
  ```

  Verify: `git diff --numstat -- openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md` prints `10`, `0` and the path.
- [x] 11.6 Run `git grep -c "test.fail(" -- "tests/*.spec.js"`. Verify: the counts add up to 90, with `tests/api.spec.js:1`, `tests/edit-tags.spec.js:3`, `tests/events.spec.js:2`, `tests/dropdown.spec.js:6`, `tests/recipes.spec.js:4` and `tests/validation.spec.js:5` among them.
- [x] 11.7 Run `git status --short`. Verify: it lists exactly these 14 files as modified, and nothing else: the four files of `src/` and the six files of `tests/` of rule 2, `written/dropdown.md`, `written/events.md` and `decisions.md` in `openspec/changes/archive/2026-12-05-overhaul-test-suite/`, and `openspec/changes/fix-event-and-api-defects/tasks.md`.

## 12. For the maintainer

- 12.1 Dropped by the maintainer on 2026-12-06: the tests check the footer's count in three engines, and only its look in a desktop browser is unchecked. ~~**(maintainer)** In a desktop browser, on the branch's `index.html` served after `pnpm run test:dist`, or on a page that loads `src/`: open a list with more suggestions than `maxItems` and look at the default footer. Note in `design.md`, under "Not verified", what you saw.~~
- [x] 12.2 **(maintainer)** Confirm or change the release-notes lines of `design.md`, decision 6, and put them in the notes of the next release. Record the answer here. Confirmed by the maintainer on 2026-12-06, as merged with #1540.

## 13. Follow-up: spaces around the text are no change

Added on 2026-12-06 after the review of #1537 (`design.md`, cause 4, "Follow-up"). Groups 0 to 11 are done and merged; only this group is applied now, on the branch `fix/unchanged-edit-whitespace`. Rules 1, 3 and 6 above hold. In place of rule 2, the files you change, and only these: `src/parts/events.js` and `tests/edit-tags.spec.js`, only by applying `P/11-unchanged-edit-whitespace.patch`; `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`, one row, as task 13.6 says; this file, to tick tasks.

- [x] 13.0 Verify all of: `git status --short` prints nothing; `git merge-base --is-ancestor origin/next HEAD` exits 0; `git log -1 --format=%s` prints `docs(openspec): Plan the follow-up of fix-event-and-api-defects`; `git apply --check P/11-unchanged-edit-whitespace.patch` exits 0.
- [x] 13.1 Run `git apply --exclude=src/* P/11-unchanged-edit-whitespace.patch`, then `pnpm exec playwright test tests/edit-tags.spec.js` in the three engines. Verify: the first exits 0. The second is expected to exit 1 with exactly `6 failed`, each an `expect(received).toEqual(expected)` that receives `edit:beforeUpdate` and `edit:updated` besides `edit:start`: in each engine, "an edit confirmed without a change fires neither "edit:beforeUpdate" nor "edit:updated", with a space typed after the text, and Enter" and "an edit of a tag in a mix field confirmed without a change fires neither "edit:beforeUpdate" nor "edit:updated", with Enter".
- [x] 13.2 Run `git apply --include=src/* P/11-unchanged-edit-whitespace.patch`, then `pnpm exec playwright test tests/edit-tags.spec.js tests/mix-mode.spec.js tests/validation.spec.js` in the three engines. Verify: the first exits 0; the second exits 0 and its summary has no `failed` (on 2026-12-06: 742 passed, 2 skipped).
- [x] 13.3 Run `pnpm exec playwright test --project=chromium`, then `--project=firefox`, then `--project=webkit`, each as its own command. Verify: each exits 0 and no summary says `failed` (on 2026-12-06: Chromium 1011 passed, 18 skipped; Firefox 1010 passed, 19 skipped; WebKit 1002 passed, 27 skipped). If a test fails, run it alone in that engine with `--repeat-each=20 --retries=0`, report both results and stop.
- [x] 13.4 Run `pnpm run test:dist`, then `git restore dist index.html docs/examples/dist`. Verify: the first exits 0, and `git status --short -- dist docs index.html` prints nothing afterwards.
- [x] 13.5 Run `node openspec/changes/archive/2026-12-05-overhaul-test-suite/check-scenarios.mjs`, then the same with the argument `deferred`. Verify: both exit 0.
- [x] 13.6 In `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`, in the table of "Fixed since", add this row after the last one, with the day you apply it in place of `YYYY-MM-DD`:

  ```
  | YYYY-MM-DD | edit-tags (decision 17) | Spaces around the text are no change when an edit is confirmed, since the saved text is trimmed: in mix mode, Enter on an unchanged tag no longer fires the edit events (follow-up of `fix-event-and-api-defects`, from the review of #1537) |
  ```

  Verify: `git diff --numstat -- openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md` prints `1`, `0` and the path.
- [x] 13.7 Run `git grep -c "test.fail(" -- "tests/*.spec.js"`. Verify: the counts add up to 75, the same as before this group, and `tests/edit-tags.spec.js` is not listed.
- [x] 13.8 Run `git status --short`. Verify: it lists exactly these 4 files as modified, and nothing else: `src/parts/events.js`, `tests/edit-tags.spec.js`, `decisions.md` in `openspec/changes/archive/2026-12-05-overhaul-test-suite/`, and this file.

## Workflow follow-up

- Before handing over the tasks, the orchestrating session makes the branch `fix/event-and-api-defects` from `origin/next` and commits this change folder on it as `docs(openspec): Plan the change fix-event-and-api-defects`.
- After group 11, the orchestrating session makes the commits from the patches, without touching the working tree: for each patch in order, `git apply --cached P/<patch>`, then `git commit` with its subject below and a body that says what was wrong and what happens now. Then `git diff -- src tests openspec/changes/archive/2026-12-05-overhaul-test-suite/written` must print nothing. Last, one commit `docs(openspec): Record the defects fixed by fix-event-and-api-defects` with `decisions.md` and this file.

  | Patch | Commit subject |
  |---|---|
  | 01 | `fix: Accept one tag object that is not in an array in addTags()` |
  | 02 | `fix: Put the caret at the start with setRangeAtStartEnd(true)` |
  | 03 | `fix: Give the edit events the data from before the edit as previousData` |
  | 04 | `fix: Fire no edit event for an edit confirmed without a change` |
  | 05 | `fix: Give "invalid" its reason when an edited tag is over maxTags` |
  | 06 | `fix: Fire "change" for a change made in the same burst as a load` |
  | 07 | `fix: Call a dblclick function given in the callbacks setting` |
  | 08 | `fix: Avoid reading inherited props of event payloads (#1513)`, its body ending with `(cherry picked from commit 39533fab282c7575f334f81e11537509c7f90f7f)` |
  | 09 | `fix: Keep the whole list of suggestions for selectAll() and the footer` |
  | 10 | `fix: Give "dropdown:select" the data of a string item as an object` |

- The pull request into `next` carries the release-notes lines of decision 6 (`tagify-ci-and-prs`).
- Group 13 has its own branch, `fix/unchanged-edit-whitespace`, from `origin/next`, and its own pull request into `next`: first the commit `docs(openspec): Plan the follow-up of fix-event-and-api-defects`, then, after group 13, `git apply --cached P/11-unchanged-edit-whitespace.patch` committed as `fix: Ignore spaces around the text when an edit is checked for a change`, then `docs(openspec): Record the follow-up of fix-event-and-api-defects` with `decisions.md` and this file.
- On `next`, the commit of patch 09 (`9f02267`) is corrected by `3016135` `fix: Declare sortedList once in filterListItems()`, the last commit of #1537: DeepScan flagged the `var sortedList` that patch 09 declared a second time in `filterListItems()`. The maintainer merged it as a commit of its own, after the record commit.
- After the merge, the change is archived in its own pull request (`tagify-openspec`, "Archiving").
