# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1.1 Add the tests. Verify: they fail without the fix in Chromium.
- [x] 1.2 Fix `src/`. Verify: they pass in Chromium, Firefox and WebKit.
- [x] 1.3 Update the skill `tagify-internals`.
- [x] 1.4 Have the diff reviewed with `/code-review`, the ponytail review and `tagify-review`, the last by an agent that did not write the change. (2026-12-26: `design.md`, "Review".)
- [x] 1.5 Run the suite in the three engines, against the build, and the fuzz tests. (2026-12-26, on CI: chromium 1,590 passed, firefox 783 + 804, webkit 779 + 792, dist 1,541, fuzz 5; none flaky. Before the test for `delimiters: ''` was added; the counts after it are in #1659.)
- [x] 1.6 Open the pull request into `next`, and read its CI run. (#1659.)

The line for the release notes is in the description of #1659, for the maintainer to confirm or change with the merge. Not confirmed when this change was archived.
