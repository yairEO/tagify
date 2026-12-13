# Proposal

## Why

A run of the test workflow takes about 14 minutes, so every push to a pull request waits that long for its checks. The run of `81c286e` on `next` (run 48867660723) shows where the time goes, and most of it is not testing:

| Job | Install the browser | Run the tests | Total time of its tests |
|---|---|---|---|
| webkit | **7m 14s** | 6m 31s | 759 s |
| firefox | 16s | 7m 39s | 897 s |
| dist | 21s | 4m 38s | 530 s |
| chromium | 30s | 4m 22s | 504 s |
| fuzz | 18s | 2m 14s | 250 s |

- Installing WebKit with its system libraries (`playwright install --with-deps webkit`) takes longer than WebKit's tests, and the WebKit job is the one the `report` job waits for.
- Each job runs 2 tests at a time: `playwright.config.js` sets no `workers`, so Playwright uses half of the runner's 4 cores. The total time of a job's tests divided by the time of its "Run the tests" step is about 1.9. A test spends most of its time waiting for the page, not computing.
- A test marked with `test.fail` whose defect makes an assertion wait out the 5-second `expect` timeout costs 5 s. That is 24 of the 54 to 58 marked tests of each browser project (27 in Firefox): about 128 s of the 504 s of `chromium`. Shortening that wait was considered and left out (decision 5 of `design.md`).

## What Changes

- The five test jobs run inside the official Playwright image `mcr.microsoft.com/playwright:v1.66.0-resolute` (Ubuntu 26.04, the system the jobs run on today). It holds the browsers of Playwright 1.66.0 and their system libraries, so the step "Install the browser" is removed.
- `@playwright/test` is pinned to exactly `1.66.0` in `package.json` (now `^1.66.0`), so that an update of the dependency is a deliberate edit that changes the image tag in the same commit.
- In CI, Playwright runs 4 tests at a time per job (`workers: 4`). Locally nothing changes.
- `.agents/skills/tagify-ci-and-prs/SKILL.md` gets the new duration of a run and the new place where a run can fail before its tests (pulling the image instead of installing the browser).

Expected result: about 5–6 minutes for a run instead of 14. Firefox and WebKit stay the slowest jobs.

Nothing that ships changes: no file in `src/` or `dist/`, no behaviour of Tagify, nothing in the README.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `continuous-integration`: the test jobs get their browsers from the Playwright image whose version is the one of the lockfile, instead of installing them during the run; and each test job runs 4 tests at a time.

## Impact

- `.github/workflows/tests.yml`: a `container` for the job `test`, the step "Install the browser" and the `browser` key of the matrix removed. The `report` job is unchanged.
- `playwright.config.js`: `workers`.
- `package.json` and `pnpm-lock.yaml`: the specifier of `@playwright/test`. The installed version stays 1.66.0.
- `.agents/skills/tagify-ci-and-prs/SKILL.md`.
- Running more tests at a time puts more load on each runner. The suite is sensitive to timing, and `tagify-ci-and-prs` lists tests that were flaky under load. The pull request is therefore run three times before it is ready, and its flaky results are compared with that list.
