# continuous-integration

## ADDED Requirements

### Requirement: The suite runs in a random order every week
A workflow of its own SHALL run the suite once a week in a random order, in Chromium, in Firefox and in WebKit, each in a job of its own and without retries. It SHALL also start by hand from the Actions page, with a seed that repeats the order of an earlier run. It SHALL NOT run for a push or a pull request.

#### Scenario: A test that changes the result of another
- **WHEN** a test fails because of what the test before it left in the page
- **THEN** the job fails on that first failure, the summary page of the run shows the command that repeats the order, and the error of the failed test with a snapshot of its page can be downloaded from the run

#### Scenario: The same order again
- **WHEN** the workflow is started by hand with the seed of an earlier run, on the same commit
- **THEN** the tests are scheduled in the order of that run

## MODIFIED Requirements

### Requirement: One check per way of running the suite
The workflow SHALL run seven jobs in parallel, each reported separately: the suite in Chromium, in Firefox and in WebKit against the modules of `src/`, the suite against a freshly built bundle, and the fuzz tests. Firefox and WebKit, the slowest, SHALL have two jobs each, with half of the tests in each. A failing job SHALL NOT cancel the others.

#### Scenario: A test fails only in WebKit
- **WHEN** a commit makes one test fail in WebKit only
- **THEN** the WebKit job that has the test fails, the other six jobs finish and pass, and the workflow as a whole fails

#### Scenario: The bundle job tests a fresh build
- **WHEN** the bundle job runs
- **THEN** it runs the production build first, and tests the files that build wrote, not the `dist/` files committed in the repository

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
