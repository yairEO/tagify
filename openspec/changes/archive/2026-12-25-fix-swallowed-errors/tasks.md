# Tasks

Planned and applied in one session: the fix is one line in each of two files, so no applier was used.

## 1. Test and fix

- [x] 1.1 Add the four `#1563` tests to `tests/remove-tags.spec.js` and `tests/events.spec.js`. Verify: in Chromium three fail without the fix; the test of the cancelling hook fails when the hook's rejection is not handled.
- [x] 1.2 Change `removeTags()` and `trigger()`. Verify: the four tests pass 10 times in a row in Chromium.

## 2. Records

- [x] 2.1 Update the README, `tagify-internals` and "Fixed since" of `decisions.md`.

## 3. Proof and pull request

- [x] 3.1 Have the diff reviewed with `tagify-review`. (2026-12-25: `design.md`, "Review".)
- [x] 3.2 Run the suite in Chromium against the sources and the built bundle. (2026-12-25: 1,372 passed, 18 skipped; 1,373 passed, 17 skipped.)
- [x] 3.3 Open the pull request into `next` and read its CI run, which covers Firefox and WebKit. (#1613; run 51760463334 green: chromium 1,372 passed, firefox 675 + 694, webkit 671 + 682, dist 1,373, fuzz 5; none flaky.)
- [x] 3.4 Archive this change as the last commit of the pull request, once CI is green. (2026-12-25.)
- [x] 3.5 After the review of the open pull request: finish a removal when a step fails, log an `Error` of the hook, and say in the README when the promise rejects, with tests.
