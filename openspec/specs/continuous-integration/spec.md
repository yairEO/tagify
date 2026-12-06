# continuous-integration Specification

## Purpose

Defines the checks that run automatically on GitHub for this repository: when they run, what each one tests, what makes them fail, and the limits that keep them free of charge and safe for pull requests from forks.

## Requirements

### Requirement: When the checks run
The test workflow SHALL run on every push to the branches `master` and `next`, on every pull request, and when started by hand from the Actions page. A push or a pull request that changes only files that no test reads (Markdown files, the folders `.agents/` and `openspec/`, `.gitignore`, `LICENSE`, `.github/workflows/shuffled.yml`) SHALL NOT start it.

#### Scenario: A change of documentation only
- **WHEN** a pull request changes only `README.md` and files under `.agents/`
- **THEN** the workflow does not run, and the pull request shows none of its checks

#### Scenario: Documentation together with code
- **WHEN** a pull request changes `README.md` and one file under `src/`
- **THEN** the workflow runs all its jobs

#### Scenario: Pull request from a fork
- **WHEN** a contributor opens a pull request from a fork
- **THEN** the workflow runs on it and its result is shown on the pull request

#### Scenario: Push to another branch
- **WHEN** a commit is pushed to a branch other than `master` and `next` that has no open pull request
- **THEN** the workflow does not run

### Requirement: One check per way of running the suite
The workflow SHALL run seven jobs in parallel, each reported separately: the suite in Chromium, in Firefox and in WebKit against the modules of `src/`, the suite against a freshly built bundle, and the fuzz tests. Firefox and WebKit, the slowest, SHALL have two jobs each, with half of the tests in each. A failing job SHALL NOT cancel the others.

#### Scenario: A test fails only in WebKit
- **WHEN** a commit makes one test fail in WebKit only
- **THEN** the WebKit job that has the test fails, the other six jobs finish and pass, and the workflow as a whole fails

#### Scenario: The bundle job tests a fresh build
- **WHEN** the bundle job runs
- **THEN** it runs the production build first, and tests the files that build wrote, not the `dist/` files committed in the repository

### Requirement: The rules of the test files are checked
Beside the seven jobs, the workflow SHALL run one job that checks what no test run shows: that no test uses a banned call (a wait for a time, `.only`, `.fill`, `test.fixme`), and that every scenario of the catalogue still has its test.

#### Scenario: A catalogued test is renamed
- **WHEN** a pull request renames a test that the catalogue of scenarios names, and leaves the catalogue as it is
- **THEN** the job `rules` fails, and its log names the scenario

### Requirement: One report for the whole run
After the seven jobs have finished, whether they passed or failed, the workflow SHALL build one HTML test report that contains the results of all seven, and SHALL keep it for 7 days in two forms: the page of the report as a single file that a browser can display, and the complete report including the traces of failed tests.

#### Scenario: One report for all jobs
- **WHEN** a test fails in Firefox and in WebKit and passes elsewhere
- **THEN** the report lists that test once per browser and bundle, failed for Firefox and WebKit with the error of each, and passed for the others

#### Scenario: A job that never ran its tests
- **WHEN** one job fails before its tests start, for example while it gets its browsers
- **THEN** the report is still built, from the results of the other jobs

#### Scenario: Reading a trace
- **WHEN** the maintainer runs the two commands shown on the summary page of a run with a failed test
- **THEN** the complete report opens on their machine and offers the trace of the failed test

### Requirement: The report opens from the pull request
For a commit or pull request of the repository itself, the workflow SHALL add an entry named `Playwright report` to the list of checks, whose link opens the report page and whose state is success when all seven jobs passed and failure otherwise. For every run, including pull requests from forks, the summary page of the run SHALL show the link to the report page and the commands that download and open the complete report.

#### Scenario: From a pull request to the report
- **WHEN** the maintainer opens a pull request made from a branch of the repository, after its run has finished
- **THEN** the list of checks has an entry `Playwright report`, and following its link shows the report without downloading or unpacking anything

#### Scenario: A pull request from a fork
- **WHEN** the run of a pull request from a fork has finished
- **THEN** the report job passes, the list of checks has no `Playwright report` entry, and the summary page of the run shows the link to the report

### Requirement: Retries
In the workflow, a failed test SHALL be retried up to 2 times and reported as flaky when a retry passes, except the fuzz tests, which SHALL never be retried.

#### Scenario: A fuzz sequence fails
- **WHEN** a random sequence fails in the fuzz job
- **THEN** the job fails on that first failure and its log contains the seed needed to replay the sequence

### Requirement: Focused tests are rejected
The workflow SHALL fail when a test file restricts the run to some tests with `test.only` or `describe.only`.

#### Scenario: A forgotten `test.only`
- **WHEN** a commit contains `test.only(` in a spec file
- **THEN** every job fails with a message that names the file

### Requirement: Superseded runs are cancelled
When a new commit arrives on a branch or pull request while the workflow still runs for an older commit of it, the older run SHALL be cancelled.

#### Scenario: Two pushes in a row
- **WHEN** two commits are pushed to the same pull request one minute apart
- **THEN** the run for the first commit is cancelled and the run for the second completes

### Requirement: No cost and no secrets
The workflow SHALL run only on GitHub's standard hosted runners, which are free for public repositories, SHALL NOT send data to any other service, SHALL NOT need any secret, and SHALL have read-only access to the repository contents. The jobs that run the tests SHALL have no other permission. The job that builds the report SHALL have one more, the permission to set a commit status.

#### Scenario: Workflow permissions
- **WHEN** the workflow file is read
- **THEN** the permission of the workflow is `contents: read`, the only job that adds to it is `report` with `statuses: write`, every job runs on `ubuntu-latest`, and no secret is referenced

### Requirement: The browsers come with the Playwright version
Every test job SHALL use the browsers, and their system libraries, that belong to the exact Playwright version recorded in the lockfile, taken ready-made instead of downloaded and installed during the run. When the Playwright version of the lockfile and the version of those ready-made browsers differ, the test jobs SHALL fail.

#### Scenario: No browser is installed during the run
- **WHEN** a test job runs
- **THEN** none of its steps downloads a browser or installs system packages

#### Scenario: Playwright is updated alone
- **WHEN** a commit changes the version of `@playwright/test` in `package.json` and the lockfile, and nothing else
- **THEN** every test job fails before its tests start, with an error that names both versions

### Requirement: Several tests at a time in each job
In the workflow, each test job SHALL run 4 tests at a time. A run on a developer's machine SHALL keep Playwright's own choice.

#### Scenario: A job in the workflow
- **WHEN** the Chromium job runs the suite
- **THEN** its log reports 4 workers

#### Scenario: A run on a developer's machine
- **WHEN** a developer runs `pnpm test` without the environment variable `CI`
- **THEN** Playwright chooses the number of workers from the machine's cores, as before this change

### Requirement: The suite runs in a random order every week
A workflow of its own SHALL run the suite once a week in a random order, in Chromium, in Firefox and in WebKit, each in a job of its own and without retries. It SHALL also start by hand from the Actions page, with a seed that repeats the order of an earlier run. It SHALL NOT run for a push or a pull request.

#### Scenario: A test that changes the result of another
- **WHEN** a test fails because of what the test before it left in the page
- **THEN** the job fails on that first failure, the summary page of the run shows the command that repeats the order, and the error of the failed test with a snapshot of its page can be downloaded from the run

#### Scenario: The same order again
- **WHEN** the workflow is started by hand with the seed of an earlier run, on the same commit
- **THEN** the tests are scheduled in the order of that run

### Requirement: The type declarations are compiled on every run
The workflow SHALL have a job `types` that runs `pnpm run test:types`, beside the test jobs and without a browser.

#### Scenario: A declaration that no longer matches the type tests
- **WHEN** a pull request changes `src/tagify.d.ts` so that a file of `tests/types/` no longer compiles
- **THEN** the job `types` fails
