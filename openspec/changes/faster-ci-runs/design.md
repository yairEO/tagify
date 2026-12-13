# Design

## Context

See `proposal.md` for the motivation and the measured run. The figures come from the JSON report merged from the five blob reports of run 48867660723 (`81c286e`, `@playwright/test` 1.65.1). `next` has used 1.66.0 since `0c5e3ee`, and no run of 1.66.0 had finished when this was written.

Today, `.github/workflows/tests.yml` runs one job per project on `ubuntu-latest`, which is Ubuntu 26.04 (the log's "Image: ubuntu-26.04") with 4 cores. Each job installs pnpm, Node 24 and the dependencies, then runs `pnpm exec playwright install --with-deps <browser>`, which downloads the browser and installs its system packages with apt. `playwright.config.js` sets `retries: 2` in CI and no `workers`.

Further facts this design relies on, each checked:

- **Duration of the tests.** In CI, outside `fuzz`, no test that is expected to pass takes longer than 2.6 s. The longest is `validation.spec.js` › `a refused text is marked in the input while it is typed, and Enter shows it as a tag for a moment`: 2.55 s in Firefox.
- **The refused-tag timer.** Tagify removes a refused tag 1000 ms after showing it (`src/tagify.js`, `setTimeout(() => this.removeTags(tagElm, true), 1000)`). Some passing assertions wait for that removal.
- **The worker count in the log.** The log of each job states it, e.g. `Running 1052 tests using 2 workers` in the Chromium job of run 48867660723.
- **A timeout is not an expected failure.** In Playwright 1.66.0 (`computeTestCaseOutcome` in `playwright/lib/common/index.js`), a result counts as expected only when its status equals `expectedStatus`. A marked test whose result is `timedOut` instead of `failed` is therefore unexpected and fails the run.
- **The version file in the image.** The image's Dockerfile runs `playwright-core mark-docker-image`, which writes `/ms-playwright/.docker-info`: JSON with `driverVersion` and `dockerImageName`, over several lines. Playwright reads it with `JSON.parse` (`readDockerVersionSync` in `playwright-core/lib/coreBundle.js`). Node's `require()` cannot read it: the name has no `.json` extension, so Node parses it as JavaScript and throws `SyntaxError: Unexpected token ':'`.
- **The version command.** `pnpm exec playwright --version` prints `Version 1.66.0`.
- **Playwright's own message for an outdated image** ("Looks like Playwright was just updated to … Please update docker image as well.") appears only when a browser that the installed Playwright needs is missing from the image. An update that keeps the same browser builds would run on the older image without a word.

## Goals / Non-Goals

**Goals:**
- Take the browser installation off the critical path of a run.
- Use the cores of the runner.
- Know whether more tests at a time make the suite flakier, before the change is merged.

**Non-Goals** (each is a possible later change, to be weighed against the run time this change reaches):
- Sharding a project over several jobs.
- Running `dist` as a smaller subset, or `fuzz` on a schedule instead of on every pull request.
- Reducing the fixed cost of each test in `tests/support/fixtures.js` (the page load and the 100 ms wait in `mount()`).
- Any change to how a developer runs the suite locally.

## Decisions

### 1. The test jobs run in the image `mcr.microsoft.com/playwright:v1.66.0-resolute`

```yaml
  test:
    container:
      image: mcr.microsoft.com/playwright:v1.66.0-resolute
      options: --user 1001
```

- **Why this image.** It holds all three browsers of Playwright 1.66.0 with their system libraries, in `/ms-playwright`, which the image's environment (`PLAYWRIGHT_BROWSERS_PATH`) points Playwright to. `resolute` is Ubuntu 26.04, the system the jobs run on today, so the system libraries and fonts the browsers render with stay those of today's runs; `tagify-browser-differences` knows of tests whose results depend on fonts. The tag `v1.66.0-noble` (Ubuntu 24.04) exists too, and is the one Playwright's documentation shows.
- **`--user 1001`.** This is the configuration of Playwright's documentation for GitHub Actions. 1001 is the user that owns the runner's workspace, so `actions/checkout`, the pnpm store and the cache can write where they write today. Run as root with the runner's `HOME`, Firefox refuses to start ("Running Nightly as root in a regular user's session is not supported"). The report of that error is microsoft/playwright#6500.
- **The steps stay as they are**, minus "Install the browser". The `browser` key of the matrix existed only for that step and goes with it. `actions/setup-node` stays, for Node 24 and the pnpm cache. The `report` job runs no browser and stays outside the container.

Alternatives rejected:
- **Caching `~/.cache/ms-playwright` between runs.** It saves the download but not `--with-deps`, the apt part, which is most of the 7 minutes of WebKit.
- **Only WebKit in the container.** It would save the most for the least change. But the other jobs would still download browser builds that differ from the image's whenever the two drift, and the five jobs would be configured two ways.

### 2. A step checks that the image matches the installed Playwright

Directly after `pnpm install`:

```yaml
      # the browsers of the image must be those of the Playwright version in pnpm-lock.yaml.
      # After an update of @playwright/test, change the tag of the image above to the same version
      - name: Check that the image fits the Playwright version
        run: |
          image=$(node -p "JSON.parse(require('fs').readFileSync('/ms-playwright/.docker-info', 'utf8')).driverVersion")
          installed=$(pnpm exec playwright --version)
          if [ "$installed" != "Version $image" ]; then
            echo "::error::The image has the browsers of Playwright $image, but $installed is installed. Change the tag of the image in .github/workflows/tests.yml to v${installed#Version }-resolute"
            exit 1
          fi
```

- **Why.** Playwright's own message for an outdated image covers only a missing browser. A patch update that keeps the browser builds would run silently on the old image, and the next update would then fail in a way nobody connects with the one before it.
- **Alternatives rejected.**
  - Reading the image tag from a variable: `jobs.<id>.container.image` cannot read the `env` context, and a repository variable is configuration outside the repository.
  - Writing the version a second time into the workflow: a third copy to keep in step.

### 3. `@playwright/test` is pinned to `1.66.0`

The specifier in `package.json` goes from `^1.66.0` to `1.66.0`, and `pnpm install` writes the new specifier into `pnpm-lock.yaml`. CI installs with `--frozen-lockfile`, so the lockfile alone decides the version in CI. The pin keeps `pnpm update` from moving Playwright to a version the image lacks. After it, a Playwright update is always an edit of `package.json`, made in the same commit as the new image tag, and decision 2 catches the commit that forgets the tag.

### 4. `workers: process.env.CI ? 4 : undefined` in `playwright.config.js`

- **Why 4.** It equals the cores of the runner. A test spends most of its time waiting for the page, so 4 at a time should finish the work of a job in somewhat more than half the time of 2 at a time.
- **Why the config file.** The config is where `retries` and the reporters already differ for CI, and the skill `tagify-ci-and-prs` points there for them. The workflow keeps one way of starting the tests.
- **Alternatives rejected.**
  - `'100%'`: it gives the same 4 on these runners, but it would change by itself with the runner type.
  - More than 4: it adds load on the runner without more cores.
  - Sharding: a non-goal, to be weighed after this change has been measured.

### 5. Rejected: a marked test waits at most 2.5 s per assertion

The maintainer decided on 2026-12-13 to leave this out. It is recorded here for whoever considers it again.

- **The mechanism.** In `tests/support/fixtures.js`, the exported `expect` becomes a `Proxy` of Playwright's `expect`. When the running test is marked (`test.info().expectedStatus == 'failed'`), the proxy hands each call, and `expect.poll`, to `expect.configure({ timeout: 2500 })`. Otherwise it hands them to `expect` unchanged. The driver's polls (`expectTags`, `listReady`) use the same `expect`, so they are covered too. A spec file's marks run first in the test (rule of `tagify-testing`), so a marked test is known to be marked before its first assertion.
- **Why not the test timeout.** A marked test that times out is unexpected (see Context) and would fail the run.
- **Why not a global `expect.timeout`.** It would shorten every wait of every test, including the waits that are legitimately long.
- **What it saves.** At most 2.5 s for each of the 24 marked tests of a project that wait out the timeout (27 in Firefox): about 60 s of test time per project, about 15 s per job with 4 workers.
- **The risk.** A marked test may also wait, before it reaches its defect, for something that legitimately takes long. A refused tag is removed after 1000 ms plus its animation. If such a wait exceeds 2.5 s on a loaded runner, the marked test fails at that step, even after its defect is fixed. Then "Expected to fail, but passed" never comes, and a fix goes unnoticed. 2.5 s leaves a margin of about 1 s over the longest such wait expected.
- **Decision: left out.** About 15 s per job does not pay for a test result that can hide a fix.

## Risks / Trade-offs

- **[More tests at a time make timing-sensitive tests flaky]** → The run of the pull request is repeated twice (tasks, group 3). Its flaky results are compared with the known ones in `tagify-ci-and-prs`. Any new flaky test is a stop for the maintainer's decision: keep 4 and treat the test (`tagify-test-timing`), or lower the number.
- **[Pulling the image costs time]** The image is large, and pulling it may take about a minute (not verified). For `chromium`, whose installation took 30 s, the setup may get slower, and only Firefox, WebKit and `dist` gain from it. The jobs that decide the run's duration are Firefox and WebKit, so the run still gets shorter.
- **[The run depends on `mcr.microsoft.com`]** Today it depends on Playwright's download servers and the Ubuntu mirrors, which also fail at times. A failed pull is a failure before the tests, as a failed apt is today, and the same rerun applies. The skill's table names it.
- **[Firefox's `#1482` crash may disappear]** The skill records that it never reproduced in the Playwright image. If it disappears, it is reported as an observation, not as a fix, and the skill's list of known flaky tests stays until the maintainer changes it.

## Migration Plan

One pull request into `next`. Rollback is a revert of its commits. Nothing outside CI and the test configuration depends on them.

## Not verified

Checked only in the sources, not in a running image: `utils/docker/Dockerfile.resolute` of Playwright at `v1.66.0` sets `PLAYWRIGHT_BROWSERS_PATH=/ms-playwright` and runs `mark-docker-image`, which writes `/ms-playwright/.docker-info`. The first run of the pull request shows whether it is there (task 3.2).

Not verified at all:

- That `actions/setup-node` with `cache: pnpm` and `pnpm/action-setup` work in this container as user 1001, and that 1001 owns the runner's workspace. Playwright's documentation for GitHub Actions uses exactly this configuration; the first run shows it.
- That `ubuntu-latest` has 4 cores. The log does not print it; "2 workers", which is half the cores, agrees with it.
- How long the pull takes, and so the duration of a run. The estimate of 5–6 minutes assumes about a minute for the pull and that 4 workers finish a job's tests in 55–65% of today's time.

## Open Questions

None. Whether a marked test should wait at most 2.5 s per assertion was answered no by the maintainer on 2026-12-13 (decision 5).
