# test-suite Specification

## Purpose

Defines how Tagify's automated tests are run on a contributor's machine: the commands, which build of the code each command tests, what every test guarantees, which reported bugs and documented uses must have a test, and the test run that guards a release.

## Requirements

### Requirement: Default test command
`pnpm test`, run from the project root, SHALL run the test suite in Chromium against the modules of `src/` as they are on disk, without running a build, and SHALL exit with code 0 only when every test passes or fails as expected.

#### Scenario: A source change is tested without a build
- **WHEN** a module under `src/` is edited and `pnpm test` is run without running `pnpm run build` or `pnpm start`
- **THEN** the tests exercise the edited code

#### Scenario: Tracked files are left alone
- **WHEN** `pnpm test` is run on a clean working tree
- **THEN** `git status --short --untracked-files=no` prints nothing afterwards

#### Scenario: A failing test
- **WHEN** a test fails
- **THEN** `pnpm test` exits with a non-zero code and returns to the prompt without waiting for input

### Requirement: Cross-browser test command
`pnpm run test:browsers` SHALL run the same tests as `pnpm test` in Chromium, Firefox and WebKit, against the modules of `src/`.

#### Scenario: Three browsers
- **WHEN** `pnpm run test:browsers` is run
- **THEN** every test of the suite, except the fuzz tests and the example-page tests, is run once in each of the three browsers

### Requirement: Bundle test command
`pnpm run test:dist` SHALL run the production build and then run the suite in Chromium against `dist/tagify.js`, the bundle that gets published. This run SHALL also open every generated example page.

#### Scenario: The bundle is rebuilt first
- **WHEN** `pnpm run test:dist` is run after a module under `src/` was edited
- **THEN** `dist/tagify.js` is rebuilt before the first test starts, and the tests exercise the edited code

#### Scenario: Every example page is opened
- **WHEN** `pnpm run test:dist` is run
- **THEN** there is one test per `.html` file in `docs/examples/dist/`, and each passes only if the page shows a Tagify component and throws no uncaught error

#### Scenario: A failed build
- **WHEN** the build fails
- **THEN** no test runs and the command exits with a non-zero code

### Requirement: Self-contained test runs
Every test command SHALL work with nothing but the repository and its installed dependencies: no server process started beforehand, no network access, and no file outside the repository.

#### Scenario: No network
- **WHEN** the suite runs on a machine without network access
- **THEN** every test has the same result as with network access

#### Scenario: No sibling projects
- **WHEN** the repository is cloned into an empty folder and `pnpm run test:dist` is run
- **THEN** the test of the `drag-sort` example page passes, although the `dragsort` project that page loads is not present

### Requirement: Uncaught errors fail a test
A test SHALL fail when the page it drives throws an uncaught exception, whatever the test itself asserts.

#### Scenario: An exception in an event handler
- **WHEN** an action of a test makes Tagify throw inside an event handler, and every assertion of the test still holds
- **THEN** the test fails and its error output contains the message of the exception

### Requirement: Tag assertions cover every copy of the state
The assertion tests use to state which tags exist SHALL pass only when three things all match the expected values, in order: the text of the tag elements, the values in `tagify.value`, and the values in the original field.

#### Scenario: The original field is out of sync
- **WHEN** the tag elements and `tagify.value` hold the expected tags but the value of the original field does not
- **THEN** the assertion fails, and its output shows the three lists separately

#### Scenario: Tagify updates after a delay
- **WHEN** a tag is removed with an animation, so the three places agree only after it ends
- **THEN** the assertion waits and passes

### Requirement: Known defects are expected failures
A test that fails in one browser because of a known defect of Tagify SHALL be marked as an expected failure for that browser, with the reason written next to it. The test SHALL NOT be deleted, skipped or weakened, with one exception: a test of a defect that shows only in some runs SHALL be skipped in the browser where it shows, with its full assertions and a reason that names the decision recording the defect, since a mark would fail every run in which the defect does not show (decision 56 of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`).

#### Scenario: The defect is still there
- **WHEN** the suite runs in the browser the test is marked for
- **THEN** the test counts as passed

#### Scenario: The defect gets fixed
- **WHEN** the marked test passes in that browser
- **THEN** the run fails and reports that the test passed unexpectedly

#### Scenario: The defect shows only in some runs
- **WHEN** a defect shows in about 1 of 15 runs in WebKit and never in the other browsers
- **THEN** its test is skipped in WebKit, and runs with its full assertions in the others

### Requirement: Event assertions do not depend on timing
The helper tests use to read the events Tagify fired SHALL answer only after Tagify's delayed update of the original field has run, so that an event missing from the answer did not fire.

#### Scenario: A late event is seen
- **WHEN** a test calls `addTags()` and reads the events directly afterwards
- **THEN** the answer contains the `change` event, which Tagify fires 100 ms after the tags were added

#### Scenario: Asserting that nothing fired
- **WHEN** a test calls `removeAllTags({ withoutChangeEvent: true })`, reads the events and finds no `change` event
- **THEN** no `change` event fires later either

### Requirement: Reported bugs have a test
For every bug in Tagify's behaviour that was reported in a GitHub issue of the project and that a browser test can reproduce, the suite SHALL contain a test whose title starts with the number of the issue, written as `#1482`. A test that covers several issues starts with all their numbers.

#### Scenario: Finding the test of an issue
- **WHEN** `pnpm test -g "#1482"` is run
- **THEN** one or more tests run, and they exercise the behaviour that issue 1482 reported

#### Scenario: An old bug comes back
- **WHEN** a change to `src/` brings back a bug that a closed issue had reported
- **THEN** `pnpm test` fails, and the title of the failing test starts with the number of that issue

#### Scenario: A reported bug that is not fixed
- **WHEN** the behaviour an issue reported is still wrong in the current sources
- **THEN** its test exists and is marked as an expected failure, with what happens instead written next to it

### Requirement: Documented usage has a test
For every recipe in the FAQ of `README.md`, and every code example in its feature sections, that can run in a browser without a framework, the suite SHALL contain a test that runs the documented code and asserts the outcome the documentation states.

#### Scenario: A recipe stops working
- **WHEN** a change to `src/` makes the code of a FAQ recipe stop working as the FAQ says
- **THEN** `pnpm test` fails in a test of `tests/recipes.spec.js` whose title names the recipe

#### Scenario: A recipe that does not work today
- **WHEN** the code of a recipe uses a setting, method or property that the current sources do not have
- **THEN** its test exists and is marked as an expected failure, with the name that is missing written next to it

### Requirement: Fuzz test command
`pnpm run test:fuzz` SHALL run random sequences of user actions against Tagify and compare the result of every action with a model of the expected tags. The other test commands SHALL NOT run these tests.

#### Scenario: A sequence fails
- **WHEN** a random sequence leaves Tagify in a state the model does not predict
- **THEN** the command exits with a non-zero code and prints the seed and the shortest sequence that still fails

#### Scenario: Default command stays fast
- **WHEN** `pnpm test` is run
- **THEN** no fuzz test runs

### Requirement: Release is guarded by the tests
The `version` script of `package.json` SHALL, after the production build and before it stages files, run the suite against the built bundle, and SHALL stop with a non-zero code when a test fails.

#### Scenario: Releasing with a failing test
- **WHEN** `npm version patch` is run while a test fails against the built bundle
- **THEN** the command exits with a non-zero code, and no release commit and no tag are created

#### Scenario: Releasing with passing tests
- **WHEN** `npm version patch` is run and every test passes against the built bundle
- **THEN** the release commit and the tag are created as before

### Requirement: Tests do not affect each other
Tests MAY share a browser page. A test SHALL give the same result whichever test ran before it in that page.

#### Scenario: Random order
- **WHEN** the suite is run in one browser with `--shuffle` and any seed
- **THEN** it has the same counts of passed and skipped tests as in the normal order

#### Scenario: A change that a navigation does not undo
- **WHEN** a test installs the fake clock, adds a route or changes the size of the window
- **THEN** the next test of that worker runs in a new page
