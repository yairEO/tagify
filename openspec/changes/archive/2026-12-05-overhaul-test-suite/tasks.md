# Tasks

## Rules for whoever applies these tasks

Read all of these before starting. They apply to every task.

1. **Where.** Run every command from the project root. The branch to work on is already checked out (the maintainer makes one per task group). Do not create, switch or delete branches.
2. **Never edit `src/`, `dist/`, `docs/`, `test/*.html` or `rollup.config.mjs`.** This change adds tests; it does not fix Tagify. Under `openspec/changes/overhaul-test-suite/` you edit only the file `written/<area>.md` of the area you work on (rules 6 and 7), and you tick tasks in `tasks.md`; the maintainer edits `decisions.md` and the column "Decision" of the deferred rows.
3. **Group 1 is copying, not writing.** Its new files are copied byte-for-byte from `openspec/changes/overhaul-test-suite/reference/` with a file-copy command (`cp` in bash, `Copy-Item` in PowerShell). Do not paste or retype their content.
4. **Groups 3 to 8 and 10 are writing tests, one batch of rows per task.** Before the first batch, read completely: `tests/support/fixtures.js`, `tests/add-tags.spec.js`, `tests/events.spec.js`, decision 13 of `design.md`, and the section "How to read a row, and what to do with it" of `scenarios.md`. Before the first batch of an area, read the spec file of that area as it is: it already has tests, and they are the examples to follow. Then, for every row of the batch:
   - first look whether the spec file already has a test for the row (its issue numbers are in a title, or a title describes the same behaviour). If so, and its setup is the row's setup, add what the row asks beyond it and use that test for the row. If its setup is another one, leave it as it is and write a separate test;
   - import `test` and `expect` from `./support/fixtures`, never from `@playwright/test`;
   - create the field with `mount(html, init)` and give settings to the constructor inside `init`; never change `tagify.settings` afterwards;
   - type with `t.type()` and `t.press()`; never call `fill()` on Tagify's input. While a tag is being edited, and in mix mode after `t.caret()`, keys go through `page.keyboard`;
   - state which tags exist with `t.expectTags(...)`; assert events with `t.events(...)` and `t.changes()`, which wait for Tagify's delayed update by themselves; for events fired while Tagify is created, record them through the `callbacks` setting as `tests/events.spec.js` does;
   - never call `page.waitForTimeout()`; wait for a state (`expectTags`, `expect(locator)…`, `expect.poll`), and use `page.clock` when the behaviour itself depends on time, as `tests/select-mode.spec.js` does;
   - write the same behaviour for several inputs as one loop over a table of cases, as `tests/validation.spec.js` does;
   - give the test a title that states the behaviour in the present tense, without "should". When the row has issue numbers, the title starts with them: `#1482 #1366 …`. A test of the area `recipes` starts its title with `README:` or `FAQ:` and the heading;
   - start the test with the statement the row's "Mark" asks for (the table in `scenarios.md` gives it for each mark), with the text after `fails:` of "Today" as the reason. A mark for one engine needs `browserName` among the test's parameters: `async ({ mount, browserName }) => …`;
   - where the Notes of a row give an order of steps (for the clock, or what to wait for), follow the row, also when an example in the spec file does it in another order.
   If a helper is needed by two spec files, add it to the driver class in `tests/support/fixtures.js`; do not copy it.
5. **Where expected values come from.** From the row: its "Expected" column is what the test asserts, and its "Today" and "Mark" columns are how the test must come out. The rows already follow `decisions.md`. Do not run the code to see what it does and then assert that.
6. **When a test comes out differently from the row.** Every row was run before this plan was written, so a difference almost always means that the test does not do what the row describes. Never change a mark, never weaken an assertion, and never use `test.skip` or `test.fixme` to make a run pass.
   - *"Today" says `passes`, and the test fails.* The test has a mistake. The usual ones: it acts before something is ready (wait for a state first); it forgets a default (`dropdown.highlightFirst` is on); a selector is wrong; it reads events without `t.events()`. Read the row's Notes and the examples of the spec file, and fix the test.
   - *The row has a mark, and the run says "Expected to fail, but passed".* The test does not reach the defect: its setup or action differs from the row, or it asserts less than "Expected". Fix the test.
   - *It fails only sometimes.* It depends on timing. Many Notes say so and give the cure: wait for a state, or control the clock as `tests/select-mode.spec.js` does. Check with `--repeat-each=5`.
   - *After three attempts the outcome still differs from the row.* Stop working on that row. Delete its test, write `<area> <batch>.<row> | NOT WRITTEN: differs from the row` in `written/<area>.md`, and add a line under the heading `## Found while writing tests` of that same file (add the heading at its end if it is not there): `` - `<area> <batch>.<row>`: the row says <…>; the test shows <…> ``. The maintainer decides it at the end (task 10.1). Do not mark it yourself and do not guess.
   - *No test can be written for the row at all.* Write none. Give the reason in `written/<area>.md` (`NOT WRITTEN: <reason>`).
   When the failure depends on an input, use a table of cases with the reason in the failing row, as `tests/dropdown.spec.js` does for `#1363`.
7. **The batch check.** A task that writes the tests of a batch is done when all of these hold:
   1. `openspec/changes/overhaul-test-suite/written/<area>.md` (create it if the area has none yet; `written/README.md` shows the form) has one line for every row of the batch: `<area> <batch>.<row> | <the title of its test>`, for example `dropdown 2.7 | #1363 the suggestion 0 can be selected`. For a title that is built in a loop, give a part of it that is written literally in the spec file. For a row that needs several tests, give the title of the first; all of them carry the row's issue numbers. For a row without a test: `<area> <batch>.<row> | NOT WRITTEN: <reason>`.
   2. `node openspec/changes/overhaul-test-suite/check-scenarios.mjs <area> <batch>` exits 0. It reports every row of the batch that has no line, whose title is not in a spec file, or whose issue numbers start no test title.
   3. `pnpm exec playwright test tests/<area>.spec.js --project=chromium --project=firefox --project=webkit` exits 0.
   4. `git grep --untracked -n -E "waitForTimeout|\.only\(|\.fill\(|test\.fixme" -- "tests/*.spec.js"` prints nothing and exits 1.
8. **One command at a time.** Run each command on its own. "Exits 0" means the exit code of that command (`$?` in bash, `$LASTEXITCODE` in PowerShell), read from a run whose output is not piped into another command: a pipe replaces the exit code. In the output of a test run, a line that starts with `x` is a test marked as an expected failure, not a failure; the run failed only if it says `failed` at the end.
9. **If anything does not match, stop.** If a command of group 1 or 2 fails, or the batch check cannot be met after rule 6 was applied: do not change the plan and do not undo earlier tasks. Leave the working tree as it is and report the task number, the command and its complete output. A stop in group 1 or 2 ends the work: every later task builds on them. A stop in a batch ends only that batch; the other batches can still be done.
10. **Never** commit, push, tag, run `npm version`, or archive this change, except in a task marked **(maintainer)**, which only the maintainer does.

`pnpm run test:dist` rewrites tracked files. After every run of it, run `git restore dist index.html docs/examples/dist`.

The batches are independent of each other: any batch can be done without the others, in any order, and `check-scenarios.mjs` says at any moment what is left. Groups 3 to 8 hold only rows whose outcome is settled. The open questions are not in them: they are deferred to group 10, which comes last.

## 1. Foundation

- [x] 1.1 Verify the starting state: `git rev-parse --abbrev-ref HEAD` prints `test/overhaul-test-suite`, and `git status --short --untracked-files=no` prints nothing, or only the two files `src/parts/events.js` and `src/parts/suggestions.js` (the fix of the change `fix-browser-differences`, which the tests of this change expect). Then run `pnpm install --frozen-lockfile`, then `pnpm exec playwright install chromium firefox webkit`. Verify: both exit 0. (The second command may also delete browser builds that no installed version of Playwright on this machine uses any more.)

- [x] 1.2 Run `pnpm add -D fast-check@4.11.0`. Verify: `node -p "require('./package.json').devDependencies['fast-check']"` prints `4.11.0`, and `pnpm audit` exits 0.

- [x] 1.3 Copy the 21 files listed in the table of decision 15 of `design.md` from `openspec/changes/overhaul-test-suite/reference/` to their destinations, creating the folders `tests/support/` and `.github/workflows/`. Then delete `tests/basic.spec.js` and `test/tagify.test.js`. Verify: for each of the 21 rows, `git diff --no-index --quiet openspec/changes/overhaul-test-suite/reference/<path> <path>` exits 0; and `git status --short -- tests/basic.spec.js test/tagify.test.js` prints two lines that start with ` D`.

- [x] 1.4 In `package.json`, set the `scripts` object to the one given in decision 15 and delete the whole `"jest": { … },` block. Change nothing else in the file. Verify both:
  - `node -p "JSON.stringify(require('./package.json').scripts)"` prints exactly `{"start":"rollup -c -w","build":"rollup -c","version":"rollup -c && playwright test --project=dist && git add -u","prepublishOnly":"pjv","test":"playwright test --project=chromium","test:browsers":"playwright test --project=chromium --project=firefox --project=webkit","test:dist":"rollup -c && playwright test --project=dist","test:fuzz":"playwright test --project=fuzz","serve":"npx http-server -o index.html -c-1"}`
  - `node -p "'jest' in require('./package.json')"` prints `false`

- [x] 1.5 Run the four commands below, in this order. Verify each exits 0 and prints the text given:
  - `pnpm test`: `135 passed` and `18 skipped`
  - `pnpm run test:browsers`: `404 passed` and `55 skipped`
  - `pnpm run test:dist`: `153 passed`. Then run `git restore dist index.html docs/examples/dist`.
  - `pnpm run test:fuzz`: `1 passed` (this one takes up to 3 minutes). Its sequences are random, so it is the one command of this task that may fail without anything being wrong with the setup: when its output has `Property failed` and a `Counterexample`, copy the lines with `seed` and `Counterexample` to `written/fuzz.md`, under a heading `## Found while writing tests` (`- fuzz: <those lines>`) and go on with task 1.6. Any other failure of it is a stop (rule 9).

  Afterwards `git status --short` lists nothing under `test-results/`, `playwright-report/` or `blob-report/`.

- [x] 1.6 Run `node openspec/changes/overhaul-test-suite/check-scenarios.mjs`. Verify: it exits 1, and its first line is `validation, batch 1: 15 rows, 0 tested, 0 not written, 15 missing`. No row has a test on record yet; that is the work of groups 3 to 8.

- [x] 1.7 In `README.md`, insert the "Testing" section given in decision 15 of `design.md` directly before the line `### Output files:`. Verify: `git diff --numstat -- README.md` prints one line starting with `17` then `0`, and each of the four commands in the inserted table is a key of the `scripts` checked in task 1.4 (or `pnpm test`).

## 2. Continuous integration

- [x] 2.1 **(maintainer)** Commit group 1 as one commit titled `test: Rebuild the test suite on shared fixtures`, push the branch, and open a pull request into `next`. Verify, on the page of the pull request:
  - the list of checks has six jobs named `chromium`, `firefox`, `webkit`, `dist`, `fuzz` and `report`, and one more entry named `Playwright report`;
  - the "Details" link of `Playwright report` opens the HTML report **in the browser**, and the report lists tests of all five projects (filter by `p:webkit` to see one);
  - the summary page of the run shows the same link and two commands; running those two commands in the project folder opens the complete report locally.

- [x] 2.2 Only if, in task 2.1, the "Details" link downloaded a file or showed an empty page instead of the report: in `.github/workflows/tests.yml`, in the step "Link the report", replace `-f target_url="$REPORT_URL" \` with `-f target_url="https://github.com/$REPOSITORY/actions/runs/$RUN_ID" \` and, in the same step, replace the line that starts with `echo "**[Open the report]` by `echo "**[Download the report page]($REPORT_URL)** and open the file: the results of all five jobs, with errors and steps."`. The link in the checks then opens the summary page of the run, which has the download link and the two commands. **(maintainer)** pushes the change. Verify: the "Details" link of `Playwright report` opens the summary page. Record in `design.md`, under decision 11, which of the two happened.

- [x] 2.3 For every job of task 2.1 that failed, read its log and the report. A test that fails in one engine on Linux but passed in task 1.5 is a behaviour difference: start it with `test.fail(browserName == '<engine>', 'on Linux: <what happens>')` and add a line under `## Found while writing tests` of `written/<area>.md`, for the maintainer to look at in task 10.1. A failure of a workflow step itself (install, build, browser download, merging the report) is not: stop and report it (rule 9). Verify: after the maintainer pushes the result, the five test jobs and `report` pass. If all passed in task 2.1, this task is done as it is.

- 2.4 **Not done: dropped by the maintainer on 2026-12-05.** (CI was seen to go red for real in the first run of pull request #1518, where six tests failed on Linux only.) The task was: Prove that CI can fail. On a scratch branch made from the pull request branch, **(maintainer)** push a commit that changes `'tag1', 'tag2'` to `'tag1', 'tagX'` in the first test of `tests/add-tags.spec.js`, and open a draft pull request. Verify: the jobs `chromium`, `firefox`, `webkit` and `dist` fail and `fuzz` passes; the entry `Playwright report` is red and its report shows the failed test once per project, each with its error; and after the two commands of the summary page, the local report offers a trace for the failed test. Then close the draft pull request and delete the scratch branch.

## 3. Rules for tags: validation, editing, adding and removing

Each task below writes the tests of one batch of `scenarios.md`: about 15 rows, each already run, with its expected outcome in the columns "Today" and "Mark". Rules 4 to 7 apply to every one of them.

- [x] 3.1 `validation`, batch 1 of 3 (15 rows). Write a test in `tests/validation.spec.js` for each row of "validation, batch 1" in `scenarios.md`. The batch check (rule 7) applies, with `validation 1`. Invalid tags that are still shown are asserted with `t.invalidTags`; `t.expectTags()` counts only the accepted ones.

- [x] 3.2 `validation`, batch 2 of 3 (15 rows). Write a test in `tests/validation.spec.js` for each row of "validation, batch 2" in `scenarios.md`. The batch check (rule 7) applies, with `validation 2`.

- [x] 3.3 `validation`, batch 3 of 3 (3 rows). Write a test in `tests/validation.spec.js` for each row of "validation, batch 3" in `scenarios.md`. The batch check (rule 7) applies, with `validation 3`.

- [x] 3.4 `edit-tags`, batch 1 of 4 (15 rows). Write a test in `tests/edit-tags.spec.js` for each row of "edit-tags, batch 1" in `scenarios.md`. The batch check (rule 7) applies, with `edit-tags 1`. While a tag is being edited the focus is in the tag: keys go through `page.keyboard`, as the helper `retype()` of the spec file does.

- [x] 3.5 `edit-tags`, batch 2 of 4 (15 rows). Write a test in `tests/edit-tags.spec.js` for each row of "edit-tags, batch 2" in `scenarios.md`. The batch check (rule 7) applies, with `edit-tags 2`.

- [x] 3.6 `edit-tags`, batch 3 of 4 (15 rows). Write a test in `tests/edit-tags.spec.js` for each row of "edit-tags, batch 3" in `scenarios.md`. The batch check (rule 7) applies, with `edit-tags 3`.

- [x] 3.7 `edit-tags`, batch 4 of 4 (2 rows). Write a test in `tests/edit-tags.spec.js` for each row of "edit-tags, batch 4" in `scenarios.md`. The batch check (rule 7) applies, with `edit-tags 4`.

- [x] 3.8 `add-tags`, batch 1 of 2 (15 rows). Write a test in `tests/add-tags.spec.js` for each row of "add-tags, batch 1" in `scenarios.md`. The batch check (rule 7) applies, with `add-tags 1`.

- [x] 3.9 `add-tags`, batch 2 of 2 (8 rows). Write a test in `tests/add-tags.spec.js` for each row of "add-tags, batch 2" in `scenarios.md`. The batch check (rule 7) applies, with `add-tags 2`.

- [x] 3.10 `remove-tags`, batch 1 of 2 (15 rows). Write a test in `tests/remove-tags.spec.js` for each row of "remove-tags, batch 1" in `scenarios.md`. The batch check (rule 7) applies, with `remove-tags 1`.

- [x] 3.11 `remove-tags`, batch 2 of 2 (6 rows). Write a test in `tests/remove-tags.spec.js` for each row of "remove-tags, batch 2" in `scenarios.md`. The batch check (rule 7) applies, with `remove-tags 2`.

- [x] 3.12 Run `pnpm run test:browsers`, then `pnpm run test:dist`, then `git restore dist index.html docs/examples/dist`. Verify: the first two exit 0.

## 4. Suggestions: dropdown and select mode

- [x] 4.1 `dropdown`, batch 1 of 8 (15 rows). Write a test in `tests/dropdown.spec.js` for each row of "dropdown, batch 1" in `scenarios.md`. The batch check (rule 7) applies, with `dropdown 1`. Every test gives a `whitelist` in `init`. `dropdown.highlightFirst` is on by default, so the first suggestion is active as soon as the list shows.

- [x] 4.2 `dropdown`, batch 2 of 8 (15 rows). Write a test in `tests/dropdown.spec.js` for each row of "dropdown, batch 2" in `scenarios.md`. The batch check (rule 7) applies, with `dropdown 2`.

- [x] 4.3 `dropdown`, batch 3 of 8 (15 rows). Write a test in `tests/dropdown.spec.js` for each row of "dropdown, batch 3" in `scenarios.md`. The batch check (rule 7) applies, with `dropdown 3`.

- [x] 4.4 `dropdown`, batch 4 of 8 (15 rows). Write a test in `tests/dropdown.spec.js` for each row of "dropdown, batch 4" in `scenarios.md`. The batch check (rule 7) applies, with `dropdown 4`.

- [x] 4.5 `dropdown`, batch 5 of 8 (15 rows). Write a test in `tests/dropdown.spec.js` for each row of "dropdown, batch 5" in `scenarios.md`. The batch check (rule 7) applies, with `dropdown 5`.

- [x] 4.6 `dropdown`, batch 6 of 8 (15 rows). Write a test in `tests/dropdown.spec.js` for each row of "dropdown, batch 6" in `scenarios.md`. The batch check (rule 7) applies, with `dropdown 6`.

- [x] 4.7 `dropdown`, batch 7 of 8 (15 rows). Write a test in `tests/dropdown.spec.js` for each row of "dropdown, batch 7" in `scenarios.md`. The batch check (rule 7) applies, with `dropdown 7`.

- [x] 4.8 `dropdown`, batch 8 of 8 (5 rows). Write a test in `tests/dropdown.spec.js` for each row of "dropdown, batch 8" in `scenarios.md`. The batch check (rule 7) applies, with `dropdown 8`.

- [x] 4.9 `select-mode`, batch 1 of 3 (15 rows). Write a test in `tests/select-mode.spec.js` for each row of "select-mode, batch 1" in `scenarios.md`. The batch check (rule 7) applies, with `select-mode 1`. Every test uses `mode: 'select'` with a `whitelist`. Some behaviour here depends on the time since the last action: the spec file has an example that controls the clock.

- [x] 4.10 `select-mode`, batch 2 of 3 (15 rows). Write a test in `tests/select-mode.spec.js` for each row of "select-mode, batch 2" in `scenarios.md`. The batch check (rule 7) applies, with `select-mode 2`.

- [x] 4.11 `select-mode`, batch 3 of 3 (12 rows). Write a test in `tests/select-mode.spec.js` for each row of "select-mode, batch 3" in `scenarios.md`. The batch check (rule 7) applies, with `select-mode 3`.

- [x] 4.12 Run `pnpm run test:browsers`, then `pnpm run test:dist`, then `git restore dist index.html docs/examples/dist`. Verify: the first two exit 0.

## 5. Mix mode and paste

- [x] 5.1 `mix-mode`, batch 1 of 6 (15 rows). Write a test in `tests/mix-mode.spec.js` for each row of "mix-mode, batch 1" in `scenarios.md`. The batch check (rule 7) applies, with `mix-mode 1`. Read `.cursor/docs/events--mix-mode--tag-deletion.md` and `.cursor/docs/paste-as-tags-mix-mode.md` first; they describe the intended behaviour. Every test mounts a `<textarea>` with `mode: 'mix'`. The field does not hold a JSON array in this mode, so each test asserts both `t.expectTags(...)` and `expect(t.original).toHaveValue(...)`. Place the caret with `t.caret()` and then type with `page.keyboard`.

- [x] 5.2 `mix-mode`, batch 2 of 6 (15 rows). Write a test in `tests/mix-mode.spec.js` for each row of "mix-mode, batch 2" in `scenarios.md`. The batch check (rule 7) applies, with `mix-mode 2`.

- [x] 5.3 `mix-mode`, batch 3 of 6 (15 rows). Write a test in `tests/mix-mode.spec.js` for each row of "mix-mode, batch 3" in `scenarios.md`. The batch check (rule 7) applies, with `mix-mode 3`.

- [x] 5.4 `mix-mode`, batch 4 of 6 (15 rows). Write a test in `tests/mix-mode.spec.js` for each row of "mix-mode, batch 4" in `scenarios.md`. The batch check (rule 7) applies, with `mix-mode 4`.

- [x] 5.5 `mix-mode`, batch 5 of 6 (15 rows). Write a test in `tests/mix-mode.spec.js` for each row of "mix-mode, batch 5" in `scenarios.md`. The batch check (rule 7) applies, with `mix-mode 5`.

- [x] 5.6 `mix-mode`, batch 6 of 6 (4 rows). Write a test in `tests/mix-mode.spec.js` for each row of "mix-mode, batch 6" in `scenarios.md`. The batch check (rule 7) applies, with `mix-mode 6`.

- [x] 5.7 `paste`, batch 1 of 2 (15 rows). Write a test in `tests/paste.spec.js` for each row of "paste, batch 1" in `scenarios.md`. The batch check (rule 7) applies, with `paste 1`. `t.paste(text, target)` dispatches a paste event that carries the text; `target` is Tagify's input unless given.

- [x] 5.8 `paste`, batch 2 of 2 (7 rows). Write a test in `tests/paste.spec.js` for each row of "paste, batch 2" in `scenarios.md`. The batch check (rule 7) applies, with `paste 2`.

- [x] 5.9 Run `pnpm run test:browsers`, then `pnpm run test:dist`, then `git restore dist index.html docs/examples/dist`. Verify: the first two exit 0.

## 6. Keyboard, focus, events and API

- [x] 6.1 `keyboard`, batch 1 of 3 (15 rows). Write a test in `tests/keyboard.spec.js` for each row of "keyboard, batch 1" in `scenarios.md`. The batch check (rule 7) applies, with `keyboard 1`.

- [x] 6.2 `keyboard`, batch 2 of 3 (15 rows). Write a test in `tests/keyboard.spec.js` for each row of "keyboard, batch 2" in `scenarios.md`. The batch check (rule 7) applies, with `keyboard 2`.

- [x] 6.3 `keyboard`, batch 3 of 3 (5 rows). Write a test in `tests/keyboard.spec.js` for each row of "keyboard, batch 3" in `scenarios.md`. The batch check (rule 7) applies, with `keyboard 3`.

- [x] 6.4 `focus`, batch 1 of 2 (15 rows). Write a test in `tests/focus.spec.js` for each row of "focus, batch 1" in `scenarios.md`. The batch check (rule 7) applies, with `focus 1`. A scenario with several fields returns an array of instances from `init`; `t.other(1)` drives the second.

- [x] 6.5 `focus`, batch 2 of 2 (1 rows). Write a test in `tests/focus.spec.js` for each row of "focus, batch 2" in `scenarios.md`. The batch check (rule 7) applies, with `focus 2`.

- [x] 6.6 `events`, batch 1 of 4 (15 rows). Write a test in `tests/events.spec.js` for each row of "events, batch 1" in `scenarios.md`. The batch check (rule 7) applies, with `events 1`. Events fired while Tagify is created are recorded through the `callbacks` setting; the native `change` events of the field are in `t.changes()` from before the creation.

- [x] 6.7 `events`, batch 2 of 4 (15 rows). Write a test in `tests/events.spec.js` for each row of "events, batch 2" in `scenarios.md`. The batch check (rule 7) applies, with `events 2`.

- [x] 6.8 `events`, batch 3 of 4 (15 rows). Write a test in `tests/events.spec.js` for each row of "events, batch 3" in `scenarios.md`. The batch check (rule 7) applies, with `events 3`.

- [x] 6.9 `events`, batch 4 of 4 (5 rows). Write a test in `tests/events.spec.js` for each row of "events, batch 4" in `scenarios.md`. The batch check (rule 7) applies, with `events 4`.

- [x] 6.10 `api`, batch 1 of 4 (15 rows). Write a test in `tests/api.spec.js` for each row of "api, batch 1" in `scenarios.md`. The batch check (rule 7) applies, with `api 1`. Methods are called through `t.run(tagify => …)`.

- [x] 6.11 `api`, batch 2 of 4 (15 rows). Write a test in `tests/api.spec.js` for each row of "api, batch 2" in `scenarios.md`. The batch check (rule 7) applies, with `api 2`.

- [x] 6.12 `api`, batch 3 of 4 (15 rows). Write a test in `tests/api.spec.js` for each row of "api, batch 3" in `scenarios.md`. The batch check (rule 7) applies, with `api 3`.

- [x] 6.13 `api`, batch 4 of 4 (4 rows). Write a test in `tests/api.spec.js` for each row of "api, batch 4" in `scenarios.md`. The batch check (rule 7) applies, with `api 4`.

- [x] 6.14 Run `pnpm run test:browsers`, then `pnpm run test:dist`, then `git restore dist index.html docs/examples/dist`. Verify: the first two exit 0.

## 7. The field, its states and its markup

- [x] 7.1 `original-field`, batch 1 of 3 (15 rows). Write a test in `tests/original-field.spec.js` for each row of "original-field, batch 1" in `scenarios.md`. The batch check (rule 7) applies, with `original-field 1`. Each test gets a fresh browser context, so `localStorage` starts empty; mounting twice in one test keeps it.

- [x] 7.2 `original-field`, batch 2 of 3 (15 rows). Write a test in `tests/original-field.spec.js` for each row of "original-field, batch 2" in `scenarios.md`. The batch check (rule 7) applies, with `original-field 2`.

- [x] 7.3 `original-field`, batch 3 of 3 (8 rows). Write a test in `tests/original-field.spec.js` for each row of "original-field, batch 3" in `scenarios.md`. The batch check (rule 7) applies, with `original-field 3`.

- [x] 7.4 `readonly`, batch 1 of 3 (15 rows). Write a test in `tests/readonly.spec.js` for each row of "readonly, batch 1" in `scenarios.md`. The batch check (rule 7) applies, with `readonly 1`.

- [x] 7.5 `readonly`, batch 2 of 3 (15 rows). Write a test in `tests/readonly.spec.js` for each row of "readonly, batch 2" in `scenarios.md`. The batch check (rule 7) applies, with `readonly 2`.

- [x] 7.6 `readonly`, batch 3 of 3 (1 rows). Write a test in `tests/readonly.spec.js` for each row of "readonly, batch 3" in `scenarios.md`. The batch check (rule 7) applies, with `readonly 3`.

- [x] 7.7 `templates`, batch 1 of 2 (15 rows). Write a test in `tests/templates.spec.js` for each row of "templates, batch 1" in `scenarios.md`. The batch check (rule 7) applies, with `templates 1`. A test that overrides class names builds its own locators from its own names: the driver's selectors come from the defaults.

- [x] 7.8 `templates`, batch 2 of 2 (15 rows). Write a test in `tests/templates.spec.js` for each row of "templates, batch 2" in `scenarios.md`. The batch check (rule 7) applies, with `templates 2`.

- [x] 7.9 Create `tests/helpers.spec.js`. It has no rows in `scenarios.md`; rule 7 applies with its points 3 and 4 only. These are unit tests that run in the page: get the module with `page.evaluate(() => import('/src/parts/helpers.js').then(...))` after `mount('<input>')`. Skip the file in the `dist` project with `test.skip(({ bundle }) => bundle == 'dist', 'unit tests of source modules')`. One table-driven test per exported function of `src/parts/helpers.js` that needs no caret and no layout: `sameStr`, `removeCollectionProp`, `omit`, `decode`, `minify`, `removeTextChildNodes`, `getfirstTextNode`, `escapeHTML`, `isObject`, `extend`, `concatWithoutDups`, `unaccent`, `getUID`, `isNodeTag`, `isWithinNodeTag`, `parseHTML`. Expected values come from reading each function. Also `logger`: `log` and `warn` print with the `[Tagify]:` prefix, and print nothing when `window.TAGIFY_DEBUG` is `false`.

- [x] 7.10 Run `pnpm run test:browsers`, then `pnpm run test:dist`, then `git restore dist index.html docs/examples/dist`. Verify: the first two exit 0.

## 8. The README's recipes

- [x] 8.1 `recipes`, batch 1 of 4 (15 rows). Write a test in `tests/recipes.spec.js` for each row of "recipes, batch 1" in `scenarios.md`. The batch check (rule 7) applies, with `recipes 1`. Create `tests/recipes.spec.js`. Each test runs the code of the recipe as the README or the linked issue gives it, inside `init` or `t.run`; a network call in the recipe is replaced by a function that resolves when the test says so. A recipe that is only CSS is tested through what it promises: positions, sizes and scrolling, read with `boundingBox()` or `evaluate`.

- [x] 8.2 `recipes`, batch 2 of 4 (15 rows). Write a test in `tests/recipes.spec.js` for each row of "recipes, batch 2" in `scenarios.md`. The batch check (rule 7) applies, with `recipes 2`.

- [x] 8.3 `recipes`, batch 3 of 4 (15 rows). Write a test in `tests/recipes.spec.js` for each row of "recipes, batch 3" in `scenarios.md`. The batch check (rule 7) applies, with `recipes 3`.

- [x] 8.4 `recipes`, batch 4 of 4 (5 rows). Write a test in `tests/recipes.spec.js` for each row of "recipes, batch 4" in `scenarios.md`. The batch check (rule 7) applies, with `recipes 4`.

- [x] 8.5 Run `pnpm run test:browsers`, then `pnpm run test:dist`, then `git restore dist index.html docs/examples/dist`. Verify: the first two exit 0.

## 9. Fuzz model, and the check of the settled part

- [x] 9.1 Extend `tests/fuzz.spec.js` with three more properties, each with its own model and tagged `@fuzz`: (a) the existing actions with `duplicates: true` and `maxTags: 3`; (b) `mode: 'select'` with a whitelist of 4 values and the actions "choose item n", "type a value and press Enter" and Backspace; (c) the existing actions plus "edit tag n to a word" (double-click, select all, type, Enter). Verify: `pnpm run test:fuzz` exits 0 three times in a row and prints `4 passed` each time. If a property fails: do not pin it as a test. Add the printed shortest sequence as a line under `## Found while writing tests` of `written/fuzz.md` (`- fuzz: <the sequence>; expected <…>; got <…>`), remove from the fuzz vocabulary or actions what triggers it, with a comment that says so, and run again.

- [x] 9.2 Check of everything so far. Run, in this order: `pnpm test`, `pnpm run test:browsers`, `pnpm run test:dist`, `git restore dist index.html docs/examples/dist`, `pnpm run test:fuzz`, `node openspec/changes/overhaul-test-suite/check-scenarios.mjs`. Verify all of:
  - every command exits 0
  - `git grep --untracked -n -E "waitForTimeout|\.only\(|\.fill\(|test\.fixme" -- "tests/*.spec.js"` prints nothing and exits 1
  - `git grep --untracked -n -F "test.fail(" -- "tests/*.spec.js"` is run and its output is included in the report, together with every `NOT WRITTEN` line and every section "Found while writing tests" of the files in `written/`: these are the defects this change found in Tagify, the rows that did not behave as recorded, and the rows it could not pin
  - `git status --short -- dist docs test` prints nothing, and `git status --short -- src` lists at most `src/parts/events.js` and `src/parts/suggestions.js` (the fix of the change `fix-browser-differences`, if it is not committed yet)

## 10. The open questions, last

These are the 61 rows of "Deferred: open questions" in `scenarios.md`, plus whatever groups 3 to 9 added under "Found while writing tests" in the files of `written/`. Nothing before this group depends on them.

Two things hold for every task of this group. A decision may say more than `defect` or `as today`: then its text says what to assert, and it wins over the wording of the task. And when "Today" says that a row fails in some engines only, the mark of its test names those engines (`test.fail(browserName == 'chromium', …)`) instead of `true`, as everywhere else in the suite.

- [x] 10.1 **(maintainer)** Decide every row of the batches of "Deferred: open questions": write `defect` or `as today` in its column "Decision", and add the decision to `decisions.md`. Decide every line under "Found while writing tests" in the files of `written/` the same way, and say for each what its test should assert. Verify: no row of a deferred batch has an empty "Decision".

- [x] 10.2 Deferred rows, batch 1 of 5 (15 rows). For each row of "deferred, batch 1" in `scenarios.md`, write its test in the spec file of its column "Area", as its column "Decision" says: for `defect`, the test asserts "Expected" and starts with `test.fail(true, '<the text after "fails:" in Today>')`; for `as today`, the test asserts what "Today" describes and has no mark. A row without a decision is not written: stop and report it (rule 9). The batch check (rule 7) applies (its lines go into `written/deferred.md`), with `deferred 1`, and its point 3 runs the spec files that were changed.

- [x] 10.3 Deferred rows, batch 2 of 5 (15 rows). For each row of "deferred, batch 2" in `scenarios.md`, write its test in the spec file of its column "Area", as its column "Decision" says: for `defect`, the test asserts "Expected" and starts with `test.fail(true, '<the text after "fails:" in Today>')`; for `as today`, the test asserts what "Today" describes and has no mark. A row without a decision is not written: stop and report it (rule 9). The batch check (rule 7) applies (its lines go into `written/deferred.md`), with `deferred 2`, and its point 3 runs the spec files that were changed.

- [x] 10.4 Deferred rows, batch 3 of 5 (15 rows). For each row of "deferred, batch 3" in `scenarios.md`, write its test in the spec file of its column "Area", as its column "Decision" says: for `defect`, the test asserts "Expected" and starts with `test.fail(true, '<the text after "fails:" in Today>')`; for `as today`, the test asserts what "Today" describes and has no mark. A row without a decision is not written: stop and report it (rule 9). The batch check (rule 7) applies (its lines go into `written/deferred.md`), with `deferred 3`, and its point 3 runs the spec files that were changed.

- [x] 10.5 Deferred rows, batch 4 of 5 (15 rows). For each row of "deferred, batch 4" in `scenarios.md`, write its test in the spec file of its column "Area", as its column "Decision" says: for `defect`, the test asserts "Expected" and starts with `test.fail(true, '<the text after "fails:" in Today>')`; for `as today`, the test asserts what "Today" describes and has no mark. A row without a decision is not written: stop and report it (rule 9). The batch check (rule 7) applies (its lines go into `written/deferred.md`), with `deferred 4`, and its point 3 runs the spec files that were changed.

- [x] 10.6 Deferred rows, batch 5 of 5 (1 rows). For each row of "deferred, batch 5" in `scenarios.md`, write its test in the spec file of its column "Area", as its column "Decision" says: for `defect`, the test asserts "Expected" and starts with `test.fail(true, '<the text after "fails:" in Today>')`; for `as today`, the test asserts what "Today" describes and has no mark. A row without a decision is not written: stop and report it (rule 9). The batch check (rule 7) applies (its lines go into `written/deferred.md`), with `deferred 5`, and its point 3 runs the spec files that were changed.

- [x] 10.7 For every line under "Found while writing tests" in the files of `written/`: write the test the maintainer's decision describes, replace the `NOT WRITTEN: differs from the row` line of that row by the title of the test, and delete the line (a finding of the fuzz run has no row: its test is only written, and its line deleted). Then run `pnpm run test:browsers`, `pnpm run test:dist`, `git restore dist index.html docs/examples/dist`, `node openspec/changes/overhaul-test-suite/check-scenarios.mjs` and `node openspec/changes/overhaul-test-suite/check-scenarios.mjs deferred`. Verify: all exit 0, and no file of `written/` has a line left under "Found while writing tests".

## Workflow follow-up

These are for the maintainer, not for whoever applies the tasks above.

- Commit each task group as one commit (`test: …`) and push; CI then checks it. Groups 3 to 8 are independent of each other and can be merged into `next` one at a time. The areas with the most reported bugs are `dropdown`, `mix-mode`, `edit-tags` and `select-mode`; doing groups 4, 5 and 3 first covers them.
- Open one issue per `test.fail(` reason from task 9.2. `decisions.md` already lists the ones known today, with a suggested fix for the swallowed `change` event. The fix for each removes its `test.fail` line.
- Go through `readme-problems.md`: for each line that `decisions.md` does not settle, decide whether the README or the code is right.
- A fix for a newly reported bug comes with a test whose title starts with the issue number; that keeps the suite growing the way `scenarios.md` started it.
- After the checks have been green on `next` for a while: in the repository settings, require the checks `chromium`, `firefox`, `webkit` and `dist` for merging into `master`. Decide then whether `fuzz` should be required too. Do not require `Playwright report` or `report`: they are there for reading, and a pull request from a fork cannot add the first.
- Archive this change after group 10 is merged into `next`. `remove-gulp` should be archived first, so that `build-pipeline` exists as a spec when this one adds the test run to the `version` script.
