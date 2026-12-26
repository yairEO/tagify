# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1.1 Add the tests. Verify: they fail without the fix in Chromium.
- [x] 1.2 Fix `parseMixTags()`. Verify: they pass in Chromium, Firefox and WebKit.
- [x] 1.3 Update the README and the skill `tagify-internals`.
- [x] 1.4 Have the diff reviewed with `/code-review`, the ponytail review and `tagify-review`, the last by an agent that did not write the change. (2026-12-26: `design.md`, "Review".)
- [x] 1.5 Run the suite in the three engines, against the build, and the fuzz tests. (2026-12-26, on CI: chromium 1,603 passed, firefox 790 + 810, webkit 786 + 798, dist 1,554, fuzz 5; none flaky.)
- [x] 1.6 Open the pull request into `next`, and read its CI run. (#1671.)

The line for the release notes is in the description of #1671, for the maintainer to confirm or change with the merge. Not confirmed when this change was archived.
