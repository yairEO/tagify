# Proposal

## Why

Tagify has 23 automated tests for about 5,000 lines of source and for 1,231 closed issues. None of the tests pins a bug a user reported or an example the README gives; mix mode, tag editing, the suggestions dropdown, select mode, read-only state and whitelist validation are not exercised at all. Two of the 23 fail, both because of mistakes in the tests, and nothing runs them: there is no CI, and a release does not run tests. Every release is therefore verified by hand, which is not feasible for a component with this many setting combinations and this many edge cases already found once by its users.

The current test file also cannot grow: its helpers live inside it, it depends on a documentation template and on a path that exists on one machine, it tests whatever `dist/` happens to contain, and it only looks at the DOM.

## What Changes

- **A test foundation that other test files can share.** `tests/support/fixtures.js` gives every test a `mount(html, init)` function that creates Tagify on the test's own markup with the test's own settings, and returns a driver (`t.type()`, `t.paste()`, `t.expectTags()`, `t.events()`, locators). `t.expectTags()` checks the three places that must agree: the tag elements, `tagify.value` and the value of the original field. Any uncaught error in the page fails the test.
- **Tests run against the sources, with no build.** The modules of `src/` are loaded as they are, so `pnpm test` always tests the current code and never touches `dist/`. A separate run tests the built bundle.
- **The 23 existing tests are ported and split by feature** (the 2 broken ones are fixed), and `tests/basic.spec.js` is deleted.
- **A catalogue of the scenarios to cover**, `scenarios.md`: 737 rows, one per test. They come from the 538 closed issues that a commit mentions or that are labelled as a bug (438 of them describe behaviour a browser test can reproduce), from everything the README documents, including its 56 code recipes, and from the settings and methods in the source.
- **Every row was run before the plan was finished**, as a throwaway test in the three engines, and says how its test must come out: 616 pass, 40 fail for a reason that is decided, 13 differ in one engine, 7 are faults of the README's own code. The remaining 61 are open questions, deferred to the end.
- **One test per row, by feature, in batches of 15.** A test for a reported bug carries the issue number in its title (`#1482 …`), so `pnpm test -g "#1482"` runs it and a failing run names the old bug that came back. 135 tests are already written and run; they come with the foundation, in 15 spec files, so every feature starts from working examples.
- **Decisions on intended behaviour**, `decisions.md`: 32 cases where the README, an issue and the code disagree, decided by the maintainer before the tests are written. The 61 open questions are decided in one sitting at the end, and their tests are the last task group.
- **Known defects stay visible without breaking the build.** A test that fails because Tagify is wrong is marked as an expected failure with the reason; the run fails the day it starts passing.
- **Five ways to run the suite**, as Playwright projects: `chromium`, `firefox` and `webkit` on the sources, `dist` on the built bundle (plus all 18 generated example pages), and `fuzz` (random action sequences checked against a model).
- **New `package.json` scripts**: `test` (Chromium, about 20 seconds today), `test:browsers`, `test:dist`, `test:fuzz`.
- **CI on GitHub Actions**: `.github/workflows/tests.yml` runs the five projects in parallel on every push to `master` and `next` and on every pull request. A sixth job merges their results into one HTML report and adds an entry "Playwright report" to the pull request's checks that links to it. The repository is public, so this costs nothing.
- **A release cannot be made with failing tests**: the `version` script runs the suite against the freshly built bundle before it stages the files.
- **Removed**: `test/tagify.test.js` (398 lines of jest-puppeteer tests that cannot run: neither package is installed) and the `jest` block of `package.json`.
- **Added dev dependency**: `fast-check` (for the fuzz test; 2 packages in the lockfile). Nothing else.
- **README**: a new "Testing" section.

No code coverage is measured: the measure of completeness is the catalogue.

Nothing changes for people who install `@yaireo/tagify`: no file under `src/` or `dist/` is edited by this change. (The catalogue was verified with the key-handling fix of the change `fix-browser-differences` in the working tree; that fix belongs to that change.)

## Capabilities

### New Capabilities

- `test-suite`: how the automated tests are run, what they run against, what every test guarantees, which reported bugs and documented uses must have a test, and the test run that guards a release.
- `continuous-integration`: which checks run automatically on GitHub, when, what makes them fail, and how their report is reached.

### Modified Capabilities

None. `openspec/specs/` is empty. The change `remove-gulp` (not archived yet) defines `build-pipeline`, including the `version` script; this change adds a test run to that script and states it as a requirement of `test-suite`, without contradicting `build-pipeline`.

## Impact

- **Published package**: none. `src/` and `dist/` are not edited.
- **Files added**: `tests/support/` (2 files), 16 spec files with the foundation and 2 more later (`helpers` and `recipes`), next to the rewritten `tests/docs.spec.js`, `.github/workflows/tests.yml`.
- **Files changed**: `playwright.config.js` (rewritten), `tests/docs.spec.js` (1 example page becomes all 18), `package.json` (scripts, one dev dependency, `jest` block removed), `pnpm-lock.yaml` (61 packages become 63), `README.md` (one section).
- **Files deleted**: `tests/basic.spec.js`, `test/tagify.test.js`.
- **Size of the work**: 676 settled rows in 55 batches, and 61 deferred rows in 5. The foundation and CI are two task groups; the settled rows are six more, independent of each other; the deferred rows are the last.
- **Release flow**: `npm version` now also runs the suite against the built bundle (153 tests and about 20 seconds today, two to three minutes when the suite is complete) and stops before committing when a test fails. It needs Playwright's Chromium on the machine that releases.
- **Contributors**: `pnpm test` changes meaning, from "all projects against `dist/`" to "Chromium against `src/`". Pull requests get a pass/fail status per browser and a link to the report.
- **Workflow permissions**: read-only for the jobs that run tests. The job that builds the report may also set a commit status, which is how the link gets into the checks.
- **Known problems this change exposes but does not fix.** 24 behaviours are known defects today; each was reproduced by running it, and `decisions.md` lists them. Among them: `setReadonly(false)` throws unless a `dropdown` setting was given; persisted data is never restored; a destroyed instance keeps rewriting the original field; a change made in the same burst as a load fires no `change` event; Backspace on a tag in mix mode fires no `remove`. Most are already recorded as expected failures in the files of the foundation; the rest are rows of the catalogue with their mark. The verification found more that are not decided yet: among the deferred rows are a way to lose data with Backspace, script execution through the initial value of a mix-mode field, and a page that freezes on paste.
- **The README**: 40 places where it and the source disagree are listed in `readme-problems.md`; `decisions.md` settles 17 of them, and the rest are for the maintainer to decide. This change edits the README only to add the "Testing" section.
- **Not affected**: `rollup.config.mjs`, the manual test pages `test/*.html`, `docs/`, `.eslintrc`, `.gitignore`.
