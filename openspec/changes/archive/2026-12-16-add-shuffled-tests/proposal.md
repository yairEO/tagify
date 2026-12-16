# Proposal

## Why

Since `reuse-test-page`, the tests of a worker share one page, so a test can change the result of the next one. The test workflow runs them in the same order every time and retries a failure, so it would show such a test as flaky, or not at all.

## What Changes

- A new workflow, `.github/workflows/shuffled.yml`: once a week, and by hand, the suite in a random order in each of the three browsers, without retries.
- The spec said that the test workflow has five jobs. It has seven since Firefox and WebKit were split (#1578).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `continuous-integration`: the weekly run, and the number of jobs.
