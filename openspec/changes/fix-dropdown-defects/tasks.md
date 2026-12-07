# Tasks

## Rules for whoever applies these tasks

1. Work in the worktree and on the branch the orchestrating session gives you (`.agents/skills/tagify-openspec/APPLYING.md`): it is made from `origin/next` and already holds this change folder in its own commits. Run every command from its root, one at a time, without pipes. "Exits 0" means the exit code of that command.
2. The files you change, and only these:
   - `src/parts/suggestions.js`, `src/parts/defaults.js`, `tests/dropdown.spec.js`, `tests/recipes.spec.js`, `tests/add-tags.spec.js` and `README.md`: only by applying the patches of `openspec/changes/fix-dropdown-defects/reference/`, in the order of the groups;
   - `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`: five rows, as task 6.5 says;
   - this file, to tick tasks.

   Do not edit `dist/`, `docs/` or `index.html`. Do not change an assertion by hand, and do not add `test.skip`, `test.fixme` or a mark.
3. If a command fails or a verification does not hold, stop: leave the working tree as it is and report the task number, the command and its complete output. A failure that this file announces as expected is not a failure; any other one is, and so is an announced failure that does not happen.
4. Never commit, push or open a pull request. The session that orchestrates does that (`tagify-ci-and-prs`), one commit per group, from the patches (see "Workflow follow-up").
5. Groups 1 to 5 must be done in their order: each patch is made on top of the one before. Every group has the same three steps: apply the source part of its patch and see its marked tests pass unexpectedly; apply the rest; see its files pass.
6. `P` stands for `openspec/changes/fix-dropdown-defects/reference`. "In the three engines" means the command ends with `--project=chromium --project=firefox --project=webkit`. Run a complete engine (task 6.2) as its own command, in the foreground: it takes about 4 minutes in Chromium, 10 in Firefox and 12 in WebKit.

## 0. Starting state

- [ ] 0.1 Verify all of: `git status --short` prints nothing; `git merge-base --is-ancestor origin/next HEAD` exits 0; `git diff --name-only origin/next HEAD` prints only paths under `openspec/changes/fix-dropdown-defects/`; `git apply --check P/01-zero-item.patch` exits 0.

## 1. The item `0`

- [ ] 1.1 Run `git apply --include=src/* P/01-zero-item.patch`. Verify: it exits 0, and `git status --short` lists `src/parts/suggestions.js` and no other file but this one (ticked tasks).
- [ ] 1.2 Run `pnpm exec playwright test tests/dropdown.spec.js tests/recipes.spec.js` in the three engines. It is expected to exit 1 with exactly `6 failed`, each `Expected to fail, but passed.`: in each engine, "#1363 the suggestion 0 of the whitelist [0,1] can be selected" (`tests/dropdown.spec.js`) and "README: Basic Usage Examples, a whitelist of strings and numbers lists ["foo","bar","and baz","0","1","2"] and a click on "0" adds it" (`tests/recipes.spec.js`).
- [ ] 1.3 Run `git apply --exclude=src/* P/01-zero-item.patch`, then the command of 1.2 again. Verify: the first exits 0; the second exits 0 and its summary has no `failed`.

## 2. A string item with a comma, after typing

- [ ] 2.1 Run `git apply --include=src/* P/02-string-item-after-typing.patch`. Verify: it exits 0.
- [ ] 2.2 Run `pnpm exec playwright test tests/add-tags.spec.js` in the three engines. Expected: exit 1, exactly `3 failed`, each `Expected to fail, but passed.`: "#208 a whitelist item that holds a comma, clicked in the suggestions after typing, becomes two tags" in each engine.
- [ ] 2.3 Run `git apply --exclude=src/* P/02-string-item-after-typing.patch`, then the command of 2.2 again. Verify: both exit 0, no `failed`.

## 3. `autoComplete.tabKey`

- [ ] 3.1 Run `git apply --include=src/* P/03-tab-key-setting.patch`. Verify: it exits 0, and `git status --short` lists `src/parts/defaults.js` and `src/parts/suggestions.js` among the modified files.
- [ ] 3.2 Run `pnpm exec playwright test tests/dropdown.spec.js` in the three engines. Expected: exit 1, exactly `3 failed`, each `Expected to fail, but passed.`: "with `autoComplete.tabKey: false`, one Tab adds the highlighted suggestion" in each engine.
- [ ] 3.3 Run `git apply --exclude=src/* P/03-tab-key-setting.patch`, then the command of 3.2 again. Verify: both exit 0, no `failed`. The patch also changes the row `autoComplete.tabKey` of `README.md`: its default becomes `true`.

## 4. Tab with nothing typed

- [ ] 4.1 Run `git apply --include=src/* P/04-tab-with-nothing-typed.patch`. Verify: it exits 0.
- [ ] 4.2 Run `pnpm exec playwright test tests/dropdown.spec.js` in the three engines. Expected: exit 1, exactly `3 failed`, each `Expected to fail, but passed.`: "#1480 #293 with nothing typed, leaves a field whose list is open" in each engine.
- [ ] 4.3 Run `git apply --exclude=src/* P/04-tab-with-nothing-typed.patch`, then the command of 4.2 again. Verify: both exit 0, no `failed`.

## 5. The right arrow key

- [ ] 5.1 Run `git apply --include=src/* P/05-right-key-completes.patch`. Verify: it exits 0.
- [ ] 5.2 Run `pnpm exec playwright test tests/dropdown.spec.js` in the three engines. Expected: exit 1, exactly `3 failed`, each `Expected to fail, but passed.`: "the right arrow key › completes the suggested text" in each engine.
- [ ] 5.3 Run `git apply --exclude=src/* P/05-right-key-completes.patch`, then the command of 5.2 again. Verify: both exit 0, no `failed`. The patch also adds the test "the right arrow key › with the caret inside the typed text, moves the caret and completes nothing", which passes, and changes the row `autoComplete.rightKey` of `README.md`.

## 6. Prove it and record it

- [ ] 6.1 Run `git diff --shortstat -- src tests README.md`. Verify: it prints `6 files changed, 56 insertions(+), 37 deletions(-)`.
- [ ] 6.2 Run `pnpm exec playwright test --project=chromium`, then `pnpm exec playwright test --project=firefox`, then `pnpm exec playwright test --project=webkit`. Verify: each exits 0, and no summary says `failed` (on 2026-12-07: Chromium 1012 passed, 18 skipped; Firefox 1011 passed, 19 skipped; WebKit 1003 passed, 27 skipped). If a test fails, run it alone in that engine with `--repeat-each=20 --retries=0`, report both results and stop. The flaky tests that `tagify-ci-and-prs` lists are reported like any other failure; the orchestrating session decides.
- [ ] 6.3 Run `pnpm run test:dist`, then `git restore dist index.html docs/examples/dist`. Verify: the first exits 0 (on 2026-12-07: 1013 passed, 17 skipped), and `git status --short -- dist docs index.html` prints nothing afterwards.
- [ ] 6.4 Run `node openspec/changes/archive/2026-12-05-overhaul-test-suite/check-scenarios.mjs`, then the same command with the argument `deferred`. Verify: both exit 0.
- [ ] 6.5 In `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`, in the table of the section "Fixed since", add these five rows after the last one, with the day you apply them in place of `YYYY-MM-DD`:

  ```
  | YYYY-MM-DD | dropdown 4.5, recipes 1.1 (decision 10, #1363) | A whitelist item that is the number `0` is chosen like any other: `selectOption` tests the item with `== null` and adds it with `??` (the change `fix-dropdown-defects`, as are the rows below) |
  | YYYY-MM-DD | deferred 1.4 (#208) | A string item of the whitelist chosen after typing, which the list holds as `{ value }`, is added as the string, so its delimiters split it as without typed text |
  | YYYY-MM-DD | dropdown 2.8, keyboard 1.6 (decision 1) | `autoComplete.tabKey` defaults to `true` (two Tabs: complete, then add); `false` makes one Tab add the highlighted suggestion, as Enter does, and the focus stays in the field. `rightKey` no longer plays a part in what Tab does |
  | YYYY-MM-DD | dropdown 2.9 (decision 2, #1480, #293) | Tab with nothing typed gives the key back to the browser, also while the list is open with a highlighted suggestion: the focus moves on and nothing is copied into the input |
  | YYYY-MM-DD | dropdown 2.10, keyboard 1.14 (decision 3) | The right arrow key completes the suggested text with the default settings, when no tag follows the input and no text follows the caret; with the caret inside the text it moves the caret, also with `allowCaretBetweenTags: false` (a new test pins it) |
  ```

  Verify: `git diff --numstat -- openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md` prints `5`, `0` and the path.
- [ ] 6.6 Run `git grep -c "test.fail(" -- "tests/*.spec.js"`. Verify: the counts add up to 69 (75 before this change), `tests/dropdown.spec.js:2` and `tests/recipes.spec.js:3` are among them, and `tests/add-tags.spec.js` is not listed.
- [ ] 6.7 Run `git status --short`. Verify: it lists exactly these 8 files as modified, and nothing else: the two files of `src/` and the three files of `tests/` of rule 2, `README.md`, `decisions.md` in `openspec/changes/archive/2026-12-05-overhaul-test-suite/`, and `openspec/changes/fix-dropdown-defects/tasks.md`.

## 7. For the maintainer

- [ ] 7.1 **(maintainer)** Answer the open questions of `design.md` ("Open Questions"). An answer that differs from its recommendation changes a patch: the orchestrating session regenerates it before group 1 is applied. Record the answers there.
- [ ] 7.2 **(maintainer)** Confirm or change the release-notes lines of `design.md`, decision 4, and put them in the notes of the next release. Record the answer here.
- [ ] 7.3 **(maintainer)** In a desktop browser, on a page that loads `src/` (or the branch's `index.html` after `pnpm run test:dist`): type the start of a suggestion and press the right arrow key with the caret at the end, then with the caret inside the text; and with `autoComplete.tabKey: false`, press Tab on a highlighted suggestion. Note in `design.md`, under "Not verified", what you saw.

## Workflow follow-up

- Before handing over the tasks, the orchestrating session makes the branch `fix/dropdown-defects` from `origin/next` and commits this change folder on it as `docs(openspec): Plan the change fix-dropdown-defects`. (Done on 2026-12-07.)
- After group 6, the orchestrating session makes the commits from the patches, without touching the working tree: for each patch in order, `git apply --cached P/<patch>`, then `git commit` with its subject below and a body that says what was wrong and what happens now. Then `git diff -- src tests README.md` must print nothing. Last, one commit `docs(openspec): Record the defects fixed by fix-dropdown-defects` with `decisions.md` and this file.

  | Patch | Commit subject |
  |---|---|
  | 01 | `fix: Let the whitelist item 0 be chosen from the suggestions (#1363)` |
  | 02 | `fix: Split a string suggestion with a delimiter also after typing (#208)` |
  | 03 | `fix!: Make autoComplete.tabKey choose between one Tab and two` |
  | 04 | `fix: Leave the field on Tab with nothing typed while the list is open (#1480)` |
  | 05 | `fix: Complete the suggested text with the right arrow key by default` |

- The pull request into `next` carries the release-notes lines of decision 4 of `design.md` (`tagify-ci-and-prs`), and says that patch 03 is breaking.
- After the merge, the change is archived in its own pull request (`tagify-openspec`, "Archiving").
