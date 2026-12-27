# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1.1 Compare the old and the new code in the situations of `design.md`. Verify: only a removed tag that came back differs.
- [x] 1.2 Add the tests. Verify: they fail without the fix.
- [x] 1.3 Apply the fix. Verify: the tests pass in Chromium, Firefox and WebKit.
- [x] 1.4 Have the diff reviewed with `/code-review`, the ponytail review and `tagify-review`, the last two by an agent that did not write the change. (2026-12-27: `design.md`, "Review".)
- [x] 1.5 Run the suite in the three engines, against the build, and the fuzz tests. (2026-12-27, on CI: chromium 1,683 passed, firefox 831 + 849, webkit 827 + 835, dist 1,634, fuzz 5; none flaky.)
- [x] 1.6 Open the pull request into `next`, and read its CI run. (#1689.)
