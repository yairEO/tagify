# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: One report for the whole run
After the five jobs have finished, whether they passed or failed, the workflow SHALL build one HTML test report that contains the results of all five, and SHALL keep it for 7 days in two forms: the page of the report as a single file that a browser can display, and the complete report including the traces of failed tests.

#### Scenario: One report, five jobs
- **WHEN** a test fails in Firefox and in WebKit and passes elsewhere
- **THEN** the report lists that test once per job, failed for Firefox and WebKit with the error of each, and passed for the others

#### Scenario: A job that never ran its tests
- **WHEN** one job fails before its tests start, for example while it gets its browsers
- **THEN** the report is still built, from the results of the other jobs

#### Scenario: Reading a trace
- **WHEN** the maintainer runs the two commands shown on the summary page of a run with a failed test
- **THEN** the complete report opens on their machine and offers the trace of the failed test
