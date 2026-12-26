# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1.1 Compare the old and the new code in the situations of `design.md`. Verify: only lost data differs.
- [x] 1.2 Add the tests. Verify: they fail without the fix.
- [x] 1.3 Apply the fix. Verify: the tests pass in Chromium, Firefox and WebKit.
- [x] 1.4 Have the diff reviewed with `/code-review`, the ponytail review and `tagify-review`, the last two by an agent that did not write the change. (2026-12-26: `design.md`, "Review".)
- [x] 1.5 Run the suite in the three engines, against the build, and the fuzz tests. (2026-12-26, on CI: chromium 1,652 passed, firefox 815 + 834, webkit 811 + 822, dist 1,603, fuzz 5; none flaky.)
- [x] 1.6 Open the pull request into `next`, and read its CI run. (#1680.)

The lines for the release notes are in the description of #1680, for the maintainer to confirm or change with the merge. Not confirmed when this change was archived.
