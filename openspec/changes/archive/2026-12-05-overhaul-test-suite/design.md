# Design

## Context

See `proposal.md` for the motivation. This section records the facts the decisions rest on. All were measured on commit `cab9bd2` (branch `next`) on 2026-11-28, on Windows with Node 24.17.0, pnpm 12.6.0 and `@playwright/test` 1.65.1.

**The suite today**

- `tests/basic.spec.js` has 22 tests, `tests/docs.spec.js` has 1. With Chromium installed, 21 pass and 2 fail.
- Both failures are mistakes in the tests:
  - `should loose focus` clicks the centre of `<html>` to blur the field. The documentation template it uses centres the component there, so the click lands on Tagify.
  - `should have converted the value attribute into tags` reads the original field after Tagify rewrote it to `[{"value":"tag1"},{"value":"tag2"}]`, and splits that on commas.
- `basic.spec.js` opens `file:///C:/projects/tagify/docs/examples/src/example-template.html`, a path that exists on one machine. That template loads `dist/tagify.js` (whatever was last built) and `../dragsort`, a folder outside the repository.
- `playwright.config.js` uses the `html` reporter with its default `open: 'on-failure'`, so a failing run starts a report server and does not return to the prompt.
- `test/tagify.test.js` (398 lines) is written for jest-puppeteer. Neither package is installed, so it cannot run. `package.json` still has a `jest` block.
- There is no workflow in `.github/`. Releases go through `npm version`, whose `version` script builds and stages files; it runs no test.
- `gh repo view yairEO/tagify` reports the repository as `PUBLIC`.

**What there is to cover.** The maintainer's goal is coverage of use cases, not of lines: the scenarios users reported, and the ones the README promises. Counted on 2026-11-28:

- The repository has 1,231 closed issues. A commit message on `master` mentions 499 of them, and 282 carry a bug label. The union of the two, without the ones labelled as a question, a duplicate or not reproducible, is 538 issues. All 538 were read, each with the commits that mention it.
- 438 of them report behaviour a browser test can reproduce. They became 415 scenario rows. The other 100 are about the framework wrappers (37), packaging and documentation (23), styling only (16), browsers that no longer exist (13), need a real phone, describe something that no longer exists, or cannot be pinned (11).
- Rows per feature: `dropdown` 68, `mix-mode` 67, `edit-tags` 35, `select-mode` 34, `events` 29, `api` 24, `add-tags` 23, `validation` 23, `keyboard` 18, `readonly` 18, `paste` 16, `original-field` 16, `templates` 16, `focus` 16, `remove-tags` 12.
- The README has 56 recipes: 25 code examples in its feature sections, 6 written-out FAQ entries, and 22 issues the FAQ links to (25 rows). By reading the source, 8 of them cannot work as written.
- The README documents 70 more behaviours (settings, methods, events, hooks) that the first version of this plan did not name.
- None of the 23 existing tests refers to an issue or to a README recipe.

**Then every row was run.** On 2026-11-30 each row was written as a throwaway test and run in the three engines, after rows that describe the same behaviour were merged and the README's and the plan's own scenarios were added as rows: 737 rows. 616 pass. 40 fail for a reason that is already decided (`decisions.md`, or an uncaught error). 13 differ in one engine. 7 are faults of the README's own code. 61 are open questions: Tagify does something else than what was expected, and nobody has decided which side is right. Those 61 are deferred to the end of the work.

The rows are in `scenarios.md`. The places where the README and the source disagree, 40 of them, are in `readme-problems.md`.

**Prototype.** Everything in the `reference/` folder of this change was built and run in a clone of the repository:

| Command | Result |
|---|---|
| `pnpm test` (Chromium, sources) | 135 passed, 18 skipped, 22 s |
| `pnpm run test:browsers` | 404 passed, 55 skipped, 1.7 min |
| `pnpm run test:dist` | build, then 153 passed (135 + 18 example pages), 21 s |
| `pnpm run test:fuzz` | 1 passed, 1.4 to 1.7 minutes (25 random sequences), run three times |
| The whole suite, repeated | 808 runs in the three engines, none failed |
| The steps of the CI workflow, by hand, for two projects | two result files, merged into one HTML report of 628 KB that lists both projects |

The workflow file itself was not run: that needs a push. Tasks 2.1 to 2.4 cover it.

**What the prototype found in Tagify.** Each of these was reproduced by running it; none is fixed by this change (see Non-Goals).

From the 25 tests ported from the old suite, run in three engines:

1. **Firefox, tag added with Enter.** (Fixed since, by the key-handling part of the change `fix-browser-differences`, which is in the working tree; the catalogue was verified with it.) Firefox also fires an `input` event for the Enter key. Tagify's `onInput` then calls `addTags("foo,,")`, and the `keydown` handler calls `addTags(["foo"])` a moment later. One tag ends up in the field, but the events are `add`, `invalid`, `add` instead of one `add`.
2. **WebKit, `autofocus`.** After `new Tagify()` on a field with the `autofocus` attribute, `document.activeElement` is the original, hidden field, not Tagify's input.

From 34 tests for 35 issues, written from rows of `scenarios.md` to try the approach. Three of the issues show a defect, in all three engines and in the built bundle:

3. **`setReadonly(false)` throws** `Cannot read properties of undefined (reading 'enabled')` unless a `dropdown` setting was given to the constructor: `src/tagify.js` reads `this.origSettings.dropdown.enabled`. Found through #1454.
4. **Select mode with an empty whitelist: a click throws** `Cannot read properties of undefined (reading 'closest')`. `onClickScope` calls `onDoubleClickScope` with the first tag element as target, and there is none. This is #1437, which was closed without a commit.
5. **A whitelist of plain numbers cannot select `0`.** With `whitelist: [0, 1]` a click on `0` fires `dropdown:select` and adds nothing; `'0'` and `{ value: 0 }` work. A variant of #1363. The README's first example has such a whitelist.

From what the reading of the README claimed, checked by running:

6. **Persisted data is never restored.** `getPersistedData` compares the stored version, the string `"1"`, with the number `1` using `===` (`src/parts/persist.js`). The value is written to `localStorage` and never read back.
7. **`clearPersistedData()` removes nothing**: it builds its key with a doubled slash.
8. **A destroyed instance keeps rewriting the original field.** `destroy()` does not stop the interval that watches the field: a value assigned to the field afterwards is replaced by Tagify's JSON.
9. **`addTags({ value: 'a' })` throws** `tagsItems.forEach is not a function`, although the README lists a single object as accepted.
10. **`editTags: null` makes a click on a tag throw** `Cannot read properties of null (reading 'clicks')`; the README gives `null` as a way to disable editing. Decided since: only `false` is supported, and the README is corrected.
11. **Tab on a highlighted suggestion only completes the text**, and a second Tab adds the tag, whatever `autoComplete.tabKey` is; the README says that needs `tabKey: true`. Decided since: two Tabs is the intended default, and the defect is that the setting is ignored.
12. **`createInvalidTags: false` clears the refused text** instead of keeping it in the input, which is what the README says it does.

**Decisions.** For items like 10 and 11 a test needs to know which side is right. On 2026-11-29 the maintainer decided 32 such cases; they are in `decisions.md`, with what the test of each asserts. Answering them took more runs, which found more: Tab does not leave a field whose list is open; ArrowRight does not complete a suggestion with the default settings; a string given as `pattern` is ignored; pasted lines become one tag; `mixTagsAllowedAfter` is not applied to typing; Backspace on a tag in mix mode fires no `remove`; `callbacks.dblclick` is never called; `replaceTag()` on a tag in edit mode throws; an edit that changes nothing fires `edit:updated`; a selection in select mode fires `edit:*` events; a change in the same burst as a load fires no `change`; the default footer of the suggestions never appears. With those, 24 behaviours are known defects today.

Items 1 and 2 were seen in Playwright's builds of those engines and not checked in a desktop browser. Items 1 to 5 are already marked as expected failures in `reference/tests/` (decision 7). Items 6 to 12 have rows in `scenarios.md` and get their marks when groups 3 to 8 write those tests.

One more thing surfaced: commit `39533fa`, the fix for #1513, is on `origin/master` and not on `next`, the branch this change starts from. The test for that row fails until `next` has it.

## Goals / Non-Goals

**Goals:**

- `pnpm test` gives an answer about the current sources in seconds, on any machine, with no build and no setup beyond `pnpm install` and `pnpm exec playwright install chromium`.
- A new test needs no knowledge of Tagify's markup and no copied helper: it states markup, settings, actions and expected tags.
- Every way a release can break is checked automatically somewhere: the sources in three engines, the minified bundle, the generated pages.
- Coverage means scenarios, not lines: every bug that users reported and that a browser can reproduce has a test that carries the issue number, and every use the README documents has a test that runs the documented code.
- The list of scenarios is written down once, in `scenarios.md`, so that adding the tests is execution, not research.
- The fewest moving parts that achieve this: one test runner, no server, no environment variables, one new dependency.

**Non-Goals:**

- **Fixing Tagify.** No file under `src/` is edited, including for the two defects above and for anything the new tests find. Fixes are separate changes; this one makes them visible.
- **Tests for the wrappers**: `src/react.tagify.js`, `dist/tagify.vue` and the jQuery mode. The React wrapper imports `react` and `react-dom/server` by bare name, so it needs an import map or a bundling step in the harness; that is its own change.
- **Screenshot comparison.** Baseline images differ between Windows (where the maintainer works) and Linux (where CI runs), so they would need to be produced in a container.
- **Real mobile devices.** The branches for Android Chrome (`isChromeAndroidBrowser`, `onInputDOMChange`) depend on a virtual keyboard that device emulation does not reproduce. They stay manual.
- **Accessibility auditing tools** such as axe. Roles and labels are asserted directly in the keyboard and templates specs.
- **A second test runner for unit tests.** Pure helper functions are tested inside the browser too (decision 13, `helpers.spec.js`).
- **Code coverage.** No line or function percentages are measured, reported or enforced (decision 6).
- **Caching browser downloads in CI.**
- **Requiring the checks for merging** (branch protection). That is a repository setting; see "Workflow follow-up" in `tasks.md`.
- **Moving or deleting the manual pages `test/*.html`.** They are playgrounds, not tests.
- **Rebuilding or committing `dist/`.**

## Decisions

### 1. Tests load `src/` as ES modules; the bundle is a separate run

The page imports `/src/tagify.js` with a dynamic `import()`. The modules of `src/` are plain ES modules with relative imports, so a browser can run them unchanged. The fixture option `bundle` (`'src'` by default, `'dist'` in the `dist` project) decides whether the page gets that import or a `<script>` tag for `dist/tagify.js`. The same tests run in both modes.

Why: the result of `pnpm test` then always describes the code on disk; a failure points at a line of a source file, not of a minified bundle; and a test run changes no tracked file.

*Alternative rejected: always test `dist/tagify.js`, building first.* `dist/`, `index.html` and the example pages are tracked, and are meant to change only in release commits. In a clean clone, `pnpm run build` modifies 6 tracked files. A test command that leaves the tree dirty on every run would be worked around, not used.

*Alternative rejected: test only `src/`.* The published file is minified by terser and wrapped as UMD. The `dist` project runs the whole suite against it in 4 seconds, in CI and before a release.

### 2. No server: requests are answered from the repository

Pages are opened at `http://tagify.localhost/...`. Nothing listens there. The `page` fixture registers one Playwright route for that origin which maps the URL path to a file under the project root and fulfils the request with it. The same handler adds `.js` to a path without an extension, because the modules of `src/` import each other as `'./parts/helpers'`, which a browser cannot resolve by itself.

A `*.localhost` host is used so the page is a secure context, as on the sites Tagify is used on (`helpers.js` calls `crypto.getRandomValues`, `persist.js` uses `localStorage`).

*Alternative rejected: `file://` URLs.* Chromium does not load ES modules from `file://`.

*Alternative rejected: Playwright's `webServer` with a static server.* A static server does not resolve the extension-less imports, so it would have to be a custom script anyway, plus a port, a start-up wait and a process to clean up. The route is 8 lines and works the same in the three engines.

*Alternative rejected: adding `.js` to the imports in `src/`.* It changes source files for the benefit of tests.

### 3. One fixture, `mount`, and one driver

```js
import { test, expect } from './support/fixtures'

test('rejects tags beyond the maximum', async ({ mount }) => {
    const t = await mount('<input value="tag1,tag2">', el => new Tagify(el, { maxTags: 3 }))

    await t.run(tagify => { tagify.addTags(['foo', 'bar']) })

    await t.expectTags('tag1', 'tag2', 'foo')
})
```

- `mount(html, init?, arg?)` opens the empty harness page, loads the stylesheet and the build under test, sets `html` as the body, and calls `init` inside the page with the first `<input>` or `<textarea>`. `init` is a real function, so settings that are functions (`transformTag`, `validate`, `hooks`, `templates`) work. It is serialized, so it cannot see variables of the test; `arg` (JSON-serializable) carries those.
- Settings are always given to the constructor. The old tests changed `tagify.settings` after creation, which skips `applySettings`, where settings influence each other.
- The instance is `window.tagify`. From then on every Tagify event is recorded in `window.tagifyEvents` as `{ type, data, message, value }`. Events fired inside the constructor are not recorded; a test that needs them passes `callbacks` in `init` (`tests/events.spec.js` shows how).
- `t.events(...types)` answers after waiting `UPDATE_DELAY` (100 ms, imported from `src/parts/constants.js`) inside the page. Tagify writes the original field and fires `change` that long after the last change, from a timer. A timer set later with the same delay fires later, so when `events()` answers, the update has run: an assertion that an event did *not* fire is then a fact. The prototype's first version read the events at once, and two "no `change` event" tests passed for the wrong reason.
- The driver `t` has locators (`scope`, `input`, `tags`, `tag(text)`, `original`, `dropdown`, `suggestions`) and actions (`type`, `press`, `paste`, `run`, `events`, `expectTags`). Selectors come from `src/parts/defaults.js`, as in the old tests.
- `t.type()` presses keys one by one. The old tests used `fill()`, which sets the text in one step and never fires `keydown`; most of Tagify's input handling hangs on `keydown`.
- `mount()` returns `UPDATE_DELAY` after Tagify was created. Until then Tagify is still finishing the load of the initial value, and a change made in that time fires no `change` event (`decisions.md`, 21). No test starts inside that time by accident; a test about it acts inside `init`.
- More of the driver, added for the areas that needed it: `t.caret(where)` puts the caret in Tagify's input (start, end, before or after a tag, inside a piece of text), which mix mode needs all the time; `t.changes()` gives the value of the original field at each native `change` event, recorded from before Tagify exists; `t.forgetEvents()` starts the record again after a setup; `t.invalidTags` are the refused tags that are still shown; `t.suggestion(text)` is one item of the list; `init` may return several instances, and `t.other(1)` drives the second.
- `t.expectTags(...values)` polls one in-page snapshot until the text of the tag elements, `tagify.value` and the parsed value of the original field all equal `values`. On failure the three lists are printed separately. In mix mode, or with `originalInputValueFormat`, the field does not hold a JSON array, so only the first two are compared and the test asserts the field itself with `expect(t.original).toHaveValue(...)`.

*Alternative rejected: a page per scenario under `tests/pages/`.* Markup and settings would live far from the assertions, and every combination of settings would need a file.

### 4. An uncaught page error fails the test

The `page` fixture collects `pageerror` events and asserts the list is empty when the test ends. It overrides Playwright's own `page`, so it also covers tests that do not use `mount`, such as the example pages.

### 5. The ways to run the suite are Playwright projects

| Project | Browser | Build under test | Tests | Notes |
|---|---|---|---|---|
| `chromium` | Chromium | `src/` | all except `@fuzz` | the default |
| `firefox` | Firefox | `src/` | all except `@fuzz` | |
| `webkit` | WebKit | `src/` | all except `@fuzz` | |
| `dist` | Chromium | `dist/tagify.js` | all except `@fuzz`, plus the example pages | needs a build first |
| `fuzz` | Chromium | `src/` | only `@fuzz` | `retries: 0` |

The `package.json` scripts select projects with `--project`. No script sets an environment variable.

Why: `npm version` runs scripts through `cmd.exe` on Windows, where `NAME=value command` does not work, and a helper package for that is a dependency to maintain. Projects are also what the Playwright VS Code extension and `--ui` offer as a choice.

Locally the reporters are `list` and `html` with `open: 'never'`, so a failing run returns to the prompt and `pnpm exec playwright show-report` opens the report afterwards. CI uses other reporters (decision 11).

### 6. A catalogue of scenarios instead of a coverage number

What must be covered is written down as scenarios, in `scenarios.md`, one row per test, and the suite is complete when every row has a test. A row gives the markup and settings, the action, the expected result, and how the test comes out today. The rows come from three sources: what users reported in issues, what the README documents (its settings, methods, events and hooks, and its 56 code recipes), and what the settings and methods in the source imply. Rows are grouped by feature, so each group is the work list of one spec file, and cut into batches of at most 15, so each batch is one task.

**The issue number in the title is the link.** A test for a row starts its title with the row's issue numbers: `#1482 Backspace after a tag removes it`. That gives the maintainer `pnpm test -g "#1482"`, makes a failing run name the old bug that came back, and makes completeness checkable by a script: `check-scenarios.mjs` in this change reads the tables, looks for each number in the titles of the spec files, and prints what is missing. It is the "definition of done" of every task that writes tests. It lives in the change folder and is archived with it; the suite does not depend on it.

**Every row was run before the tests are written.** The rows were first written by reading each issue, its fix and the source. That left the hardest judgement to whoever writes the test: when a test fails, is the test wrong, the row wrong, or Tagify? So each row was then written as a throwaway test and run in the three engines, by the same people who wrote the plan, and the result is in the row: "Today" says `passes` or what happens instead, and "Mark" says what the test starts with (nothing, a `test.fail` for a decided defect, a `test.fail` for one engine, a `test.skip`). Rows that were wrong were corrected; 300 rows that had not been written down at all (the README's and the plan's own scenarios) became rows.

For whoever writes the tests this turns a judgement into a comparison: the test must come out as the row says. When it does not, the test is not doing what the row describes (rule 6 of `tasks.md`).

**Open questions come last.** For 61 rows nobody has decided which side is right. They are not in the batches. They are listed in the section "Deferred" of `scenarios.md`, the maintainer decides them in one sitting (task 10.1), and their tests are the last group of tasks. The 676 settled rows do not wait for them.

**Completeness is checked by a script, row by row.** a file per area in `written/` gets one line per row with the title of its test, and `check-scenarios.mjs` checks that every row of a batch has such a line, that the title exists in a spec file, and that the issue numbers of the row start a test title.

**What the catalogue does not contain.** The 693 closed issues that no commit mentions and that have no bug label were not read; some of them will describe real bugs. The 37 issues about the wrappers are left out with the wrappers (Non-Goals). Open issues are not included: a test for one is a test for a known defect, and belongs with its fix.

*Alternative rejected: code coverage.* The first version of this change measured line and function coverage of `src/` with a script in the repository, and failed the build below a threshold. It was removed at the maintainer's request: it reports lines that ran, not behaviours that are asserted, and a table nobody reads is a cost. Nothing in the suite depends on it, so it can be added later without changing a test.

*Alternative rejected: one file, `regressions.spec.js`, for all tests that come from issues.* 415 unrelated tests in one file, far from the other tests of the same feature. The number in the title finds a test wherever it is.

*Alternative rejected: an ID per row, repeated in a comment above its test.* Comments that point into an archived folder. The link from a row to its test is kept in the files of `written/`, which are archived with the catalogue.

*Alternative rejected: leave the open questions in the batches, marked in the tests, with a checkpoint after every task group.* It was the plan before; it spreads 61 decisions over six sittings and puts unfinished business into every spec file. Deferred, the settled part can be finished and merged without a single open mark.

### 7. Three engines, and expected failures for known defects

Every spec runs in Chromium, Firefox and WebKit. Editing in a `contenteditable` element is where engines differ most, and it is what Tagify is made of; the prototype found two differences in its first 25 tests.

When a test fails in one engine because of Tagify, the test stays as it is and gets, as its first statement:

```js
test.fail(browserName == 'firefox', 'Firefox also fires "input" for the Enter key, so Tagify adds the tag a second time: "add", "invalid", "add"')
```

`test.fail` makes the run pass while the test fails, and makes it fail when the test starts passing, so the mark cannot outlive the defect. `git grep -n -F "test.fail(" -- tests` is the list of known defects.

`test.skip` and `test.fixme` are not used for defects: they stop running the test. `test.skip` is used only for a test that cannot apply to a project (the example pages outside `dist`).

### 8. Pasting is simulated with a `paste` event

`t.paste(text)` dispatches a `ClipboardEvent` on Tagify's input. Tagify reads `clipboardData.getData('Text')` and inserts the text itself (`onPaste` calls `preventDefault`), so a synthetic event exercises all of its paste code. Chromium and WebKit take the text from the `clipboardData` given to the constructor; Firefox ignores that and takes it from its own `dataType` and `data` members, so the event is created with both.

*Alternative rejected: the system clipboard and Ctrl+V.* The clipboard is shared by the parallel workers, and granting access to it differs per engine.

### 9. A fuzz test with `fast-check`

`tests/fuzz.spec.js` generates sequences of up to 12 actions (type a word and press Enter, paste, `addTags()`, Backspace, click a tag's remove button) from a small vocabulary chosen to collide (`a`, `A`, ` a `, `a b`, ...). A model of a few lines says which tags should exist; `t.expectTags(...model)` runs after every action. When a sequence fails, `fast-check` shrinks it and prints the shortest failing sequence with its seed.

This is the tool for "too many edge cases to think of": it tries orders of actions nobody would write down. Its first run already paid off as a lesson, though not as a defect: a refused value stays in the input for a moment, marked invalid, and Backspace during that moment deletes a character instead of a tag. The model now waits for the input to clear.

It is its own project because 25 sequences take about 1.5 minutes, and because it is different on every run. It is never retried: a retry would draw another sequence and hide the one that failed.

Cost: `fast-check` and `pure-rand`, 2 packages (61 to 63).

*Alternative rejected: a hand-written random generator.* Shrinking a 12-step failure to its 2 relevant steps is the part worth having, and the part not worth writing.

### 10. The example pages are tested in the `dist` project

`tests/docs.spec.js` creates one test per file in `docs/examples/dist/` (18 today). Each opens the page through the same origin as the other tests and expects a visible Tagify component; decision 4 adds "and no uncaught error". Requests to other origins (avatars, flag images) are aborted. The `drag-sort` page loads `dragsort.js` from a folder next to the repository; the test answers that one request with `window.DragSort = class {}`.

The pages load `dist/tagify.js`, so they say something only after a build. In the other projects these tests are skipped with that explanation.

This keeps what `remove-gulp` added the test for (the page generator works) and extends it from 1 page to all.

### 11. The CI workflow, and one report that opens from the pull request

`.github/workflows/tests.yml` has two jobs.

**`test`**, a matrix of the five projects:

- Triggers: `push` to `master` and `next`, `pull_request`, `workflow_dispatch`.
- `ubuntu-latest`, `timeout-minutes: 15`, `fail-fast: false`, `permissions: contents: read`, and a `concurrency` group per ref that cancels the older run.
- Steps: `actions/checkout@v7`, `pnpm/action-setup@v6` with `version: 12`, `actions/setup-node@v7` with `node-version: 24` and `cache: pnpm`, `pnpm install --frozen-lockfile`, `playwright install --with-deps <browser>`, `pnpm run build` (only `dist`), `playwright test --project=<project>`, then an upload of the job's results for the second job.

**`report`**, which runs after all five, also when some failed:

1. It downloads the results of the five jobs and runs `playwright merge-reports --reporter html`: one HTML report for the whole run, in which a test appears once per project.
2. It uploads the page of that report, `playwright-report.html`, as a single file that is not zipped (`archive: false`, new in `actions/upload-artifact@v7`). GitHub shows such a file in the browser instead of downloading it.
3. It uploads the complete report folder, with the traces of failed tests, as a normal artifact.
4. It sets a commit status named **Playwright report** whose link is the page of step 2. On a pull request this is one more entry in the list of checks, green or red like the tests, and its "Details" link opens the report. It writes the same link to the summary page of the run, with the two commands that download and open the complete report: `gh run download <run> -n playwright-report -D playwright-report`, then `pnpm exec playwright show-report`.

Reports are kept 7 days; the per-job results 1 day.

In CI the config uses the `blob` reporter instead of `html`: that is the format `merge-reports` reads. Each job names its file after its project (`PLAYWRIGHT_BLOB_OUTPUT_NAME`), so the five do not overwrite each other. The `github` reporter stays, so failures also show as annotations.

Why one merged report: five reports would mean five downloads to answer "what failed". Why a status and not a comment on the pull request: a status needs only the `statuses: write` permission, shows where the other checks are, and replaces itself on the next push instead of adding comments.

**Permissions.** The `test` jobs, which run the code of a pull request, keep `contents: read` only. `report` has `statuses: write` in addition. For a pull request from a fork GitHub gives every job a read-only token whatever the file says, so the status cannot be set there: the step prints a notice and the link is on the summary page only. The maintainer's own pull requests (`next` into `master`, a feature branch into `next`) get the entry in the checks.

**What was verified and what was not.** Verified locally: with `CI=1` two projects each wrote their own result file, `merge-reports` built one report from them, and its `index.html` has no reference to another file (it holds its script, styles and data), so it is a page that works alone. Without the folder next to it, its links to traces and screenshots lead nowhere; that is why the complete report is uploaded too. Verified on 2026-11-30 in pull request #1516, the first run of the workflow: all six jobs passed, the entry `Playwright report` appeared in the checks, and its link displayed the report in the browser with the tests of all projects, so the fallback of task 2.2 was not needed. Before that run it was not verified that GitHub displays this page in the browser when its link is opened. GitHub's announcement of non-zipped artifacts (2026-02-26) says HTML files without linked CSS or JS are displayed; whether a page with inline script is, only a real run shows. Task 2.1 checks it, and task 2.2 is the fallback: the status then links to the summary page, which has the download link and the two commands.

The action versions are the latest major releases on 2026-11-28 (`actions/download-artifact@v8` is the first that reads non-zipped artifacts). pnpm 12 and Node 24 are what the lockfile was written with and what the maintainer runs.

`playwright.config.js` already reads `process.env.CI`: `forbidOnly`, `retries: 2`, the reporters. The old `workers: 1` in CI is dropped; the hosted runners have several cores.

**Cost.** Standard GitHub-hosted runners and artifact storage are free for public repositories. Nothing else is used: no paid runner, no external service, no secret.

*Alternative rejected: publishing the report to GitHub Pages.* It gives a link anyone can open without signing in. But this repository's Pages site is the demo, built from the root of `master`; reports would have to be committed there or the site moved to another way of publishing. It also needs write access to the repository in a workflow that runs code from pull requests.

*Alternative rejected: one report per job.* It is what the first version of this change did, only for failed jobs, as zip files to download.

*Alternative rejected: one job that runs all projects in sequence.* It is slower, and one red job would not say which engine failed.

*Alternative rejected: a Windows or macOS job.* The engines are the same builds on every system, and the maintainer's own machine covers Windows.

### 12. The release gate

`version` becomes `rollup -c && playwright test --project=dist && git add -u`. `npm version` runs it after bumping `package.json` and before committing, so a failing test stops the release with nothing committed or tagged. `np` (configured with `yolo`, which skips its own test step) calls `npm version` too, so it is covered.

Only the `dist` project runs here: it tests the exact files being released, in 4 seconds. The engines are CI's job.

### 13. Layout and conventions of the test files

```
tests/
  support/
    fixtures.js               test, expect, sel, ORIGIN, mount, the driver
    harness.html              the empty page
  add-tags.spec.js            one file per feature, flat
  ...
```

Spec files after this change. The first seventeen names of this list are in `reference/`; `helpers` and `recipes` are written later, each with at least one test that was run in three engines, so every later task has an example of its own area to start from:

`add-tags`, `remove-tags`, `focus`, `keyboard`, `events`, `api`, `dropdown`, `select-mode`, `edit-tags`, `readonly`, `templates`, `validation`, `mix-mode`, `paste`, `original-field`, `docs`, `fuzz`, `helpers`, `recipes`.

Conventions, which `tasks.md` turns into rules:

- A test imports `test` and `expect` from `./support/fixtures`, never from `@playwright/test`.
- A test title states the behaviour, in the present tense, without "should".
- The same behaviour through several entry points, or the same entry point with several inputs, is one loop over a table of cases, not copies. `add-tags.spec.js` shows the form. The validation spec uses it for its matrix: every rule (duplicate, blacklist, pattern, `maxTags`, enforced whitelist) through every way in (typed, pasted, `addTags()`, initial value).
- A test for a reported bug starts its title with the issue number: `#1486 pasted text that matches the whitelist becomes tags`. Several numbers when several issues reported the same behaviour (decision 6).
- A test for a README recipe is in `recipes.spec.js` and starts its title with `README:` or `FAQ:` and the heading.
- Events are asserted through `t.events()`, which waits for Tagify's delayed update (decision 3). Events fired while Tagify is created are recorded through the `callbacks` setting.
- A defect that depends on the input is a table of cases with the reason in the failing row, so the working cases stay tested: `tests/dropdown.spec.js` does this for `#1363`.
- No `page.waitForTimeout()`. Tests wait for a state (`expectTags`, `expect(locator)`, `expect.poll`). Behaviour that depends on time uses `page.clock`.
- No `fill()` on Tagify's input.
- Expected values come from the row of `scenarios.md`, else from `README.md`, else from reading the source. When a test shows that Tagify behaves differently, the test asserts the expected behaviour and is marked with `test.fail` and the reason (decision 7, without a browser condition).
- Pure helpers are tested in the page as well: `page.evaluate(() => import('/src/parts/helpers.js'))` gives the test the module itself.

### 14. What is removed

- `tests/basic.spec.js`: replaced by three spec files with the same assertions.
- `test/tagify.test.js` and the `jest` block of `package.json`. Its list of ideas for tests is carried into the scenario lists of `tasks.md`.

### 15. Exact end state of the foundation

`package.json` `scripts` (complete):

```json
"scripts": {
  "start": "rollup -c -w",
  "build": "rollup -c",
  "version": "rollup -c && playwright test --project=dist && git add -u",
  "prepublishOnly": "pjv",
  "test": "playwright test --project=chromium",
  "test:browsers": "playwright test --project=chromium --project=firefox --project=webkit",
  "test:dist": "rollup -c && playwright test --project=dist",
  "test:fuzz": "playwright test --project=fuzz",
  "serve": "npx http-server -o index.html -c-1"
},
```

`package.json` `devDependencies` gains one entry, `"fast-check": "4.11.0"` (the version the prototype ran with; written without a caret because `^` is an escape character in Windows `cmd`), and the `jest` block is removed.

`.gitignore` is not changed: it already ignores `/test-results/` and `/playwright-report/`.

New and replaced files, copied from this change's `reference/` folder (21):

| Source in `reference/` | Destination |
|---|---|
| `playwright.config.js` | `playwright.config.js` (replaces) |
| `.github/workflows/tests.yml` | `.github/workflows/tests.yml` |
| `tests/support/fixtures.js` | `tests/support/fixtures.js` |
| `tests/support/harness.html` | `tests/support/harness.html` |
| `tests/add-tags.spec.js` | `tests/add-tags.spec.js` |
| `tests/remove-tags.spec.js` | `tests/remove-tags.spec.js` |
| `tests/focus.spec.js` | `tests/focus.spec.js` |
| `tests/keyboard.spec.js` | `tests/keyboard.spec.js` |
| `tests/events.spec.js` | `tests/events.spec.js` |
| `tests/api.spec.js` | `tests/api.spec.js` |
| `tests/dropdown.spec.js` | `tests/dropdown.spec.js` |
| `tests/select-mode.spec.js` | `tests/select-mode.spec.js` |
| `tests/edit-tags.spec.js` | `tests/edit-tags.spec.js` |
| `tests/readonly.spec.js` | `tests/readonly.spec.js` |
| `tests/templates.spec.js` | `tests/templates.spec.js` |
| `tests/validation.spec.js` | `tests/validation.spec.js` |
| `tests/mix-mode.spec.js` | `tests/mix-mode.spec.js` |
| `tests/paste.spec.js` | `tests/paste.spec.js` |
| `tests/original-field.spec.js` | `tests/original-field.spec.js` |
| `tests/fuzz.spec.js` | `tests/fuzz.spec.js` |
| `tests/docs.spec.js` | `tests/docs.spec.js` (replaces) |

**README.md.** A new section is inserted directly before the line `### Output files:`:

````markdown
### Testing

The tests use [Playwright](https://playwright.dev). Install its browsers once: `pnpm exec playwright install` (or only `chromium` for the first command below).

| Command | What it runs |
|---|---|
| `pnpm test` | all tests in Chromium, against the files in `/src/` (no build needed) |
| `pnpm run test:browsers` | the same in Chromium, Firefox and WebKit |
| `pnpm run test:dist` | builds, then tests the bundle in `/dist/` and every example page |
| `pnpm run test:fuzz` | random sequences of actions, checked against a model (slow) |

Add `--ui` to a command to watch the tests run, a file name to run one file (`pnpm test tests/add-tags.spec.js`), or `-g "#1482"` to run the tests of one issue. After a run, `pnpm exec playwright show-report` opens its report.

Tests live in `/tests/`, one file per feature. A test creates its own field with `mount()`; `tests/add-tags.spec.js` shows the pattern. A fix for a reported bug comes with a test whose title starts with the issue number.

On GitHub the same tests run for every pull request. The entry "Playwright report" in the list of checks links to one report for all browsers.

````

## Risks / Trade-offs

- **The sources as served by the test route are not what users run** → the `dist` project runs every test against the published bundle, in CI on every push and locally before every release.
- **Without a coverage number, nothing measures what the scenarios miss** → the scenarios come from three independent sources (what users reported, what the README promises, and the settings, methods and events in the source), and the fuzz tests try sequences nobody listed. A code path none of the three mentions is one no user has complained about and no document promises.
- **A scenario row can describe the expected behaviour wrongly**: the rows were written from issue texts and fix commits, not by running the code → rule 6 of `tasks.md` makes the author read the code path before deciding that Tagify, and not the row, is wrong; a row whose test cannot be made to come out as recorded is not marked or rewritten by the author: it goes to the list "Found while writing tests", for the maintainer.
- **WebKit and Firefox on Linux may behave differently from the builds used on Windows for the prototype** → the first CI run is a task of its own (2.1); a difference becomes an expected failure with its reason, not a deleted test.
- **A fuzz failure can turn a pull request red for a defect that pull request did not cause** → the log has the seed and the shrunk sequence, so it is a reproducible finding; the response is to add the shrunk sequence as a normal test marked `test.fail`, and to narrow the fuzz actions so they avoid it until Tagify is fixed.
- **Releasing now needs Playwright's Chromium installed** → the failure message of a missing browser is Playwright's own, with the command to run.
- **`pnpm run test:dist` leaves `dist/` modified**, as `pnpm start` and `pnpm run build` do → stated in the README table ("builds"); `git restore dist index.html docs/examples/dist` undoes it.
- **Suite duration grows with the tests** → today 135 tests take 22 s on 8 workers, so the finished suite (about 800 tests) should take two to three minutes in one engine; tests are independent and run in parallel, and the default command runs one engine.
- **The catalogue is large: 737 rows.** → groups 3 to 8 are independent and each area can be merged alone; `check-scenarios.mjs` says at any moment what is left; the workflow follow-up of `tasks.md` names the areas with the most reported bugs to do first.
- **The link in the checks may download the report instead of showing it** → task 2.1 checks it on the first run and task 2.2 is the prepared fallback (decision 11).
- **Tests written against today's behaviour can enshrine a bug** → expected values come from what an issue's fix established or from the README (decision 13), not from running the code, and disagreements are marked, not hidden.

## Migration Plan

One commit per task group, on the branch `test/overhaul-test-suite`, merged into `next`.

1. Group 1 (foundation) and group 2 (CI) are merged first; from then on every push is checked.
2. Groups 3 to 8 add tests. Each is independent of the others and can be merged alone.
3. Group 9 extends the fuzz tests and runs the final check.

Rollback: revert the commits. Nothing under `src/` or `dist/` changes, so there is nothing to undo for users. Reverting group 1 also needs `pnpm install` to restore the lockfile.

## Open Questions

None that change the plan. Three things are deliberately left for the maintainer: whether to require the checks for merging into `master` and whether the fuzz job should stay blocking for pull requests from contributors (both after the first CI runs), and, for each line of `readme-problems.md` that `decisions.md` does not settle yet, whether the README or the code is right.
