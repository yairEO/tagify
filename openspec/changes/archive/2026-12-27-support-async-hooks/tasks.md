# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1.1 Add the tests. Verify: they fail without the fix.
- [x] 1.2 Apply the fix. Verify: the tests pass in Chromium.
- [x] 1.3 Have the diff reviewed with `/code-review`, `tagify-review` and the ponytail review, the last two by an agent that did not write the change. (2026-12-27: `design.md`, "Review".)
- [x] 1.4 Run the new tests 40 times in the three engines. Verify: all pass without a retry. (2026-12-27: 480 passed; the test of the hooks was changed after that and ran 40 times more, 120 passed.)
- [x] 1.5 Open the pull request into `next`, and read its CI run. (#1719; 2026-12-27: chromium 1,794 passed, firefox 888 + 886, webkit 874 + 882, dist 1,745, fuzz 5; none flaky.)
