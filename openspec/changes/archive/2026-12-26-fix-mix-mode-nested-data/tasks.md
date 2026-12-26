# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1.1 Add the tests titled `#1646` to `tests/mix-mode.spec.js`. Verify: they fail without the fix in Chromium. (Those of an unfinished tag and of a tag inside broken data guard what worked before.)
- [x] 1.2 Fix `src/`. Verify: they pass in Chromium.
- [x] 1.3 Update `MIX-MODE.md` of `tagify-internals`.
- [x] 1.4 Have the diff reviewed with `/code-review`, the ponytail review and `tagify-review`, the last by an agent that did not write the change, before the pull request opens. (2026-12-26: `design.md`, "Review".)
- [x] 1.5 Run the suite in the three engines, against the build, and the fuzz tests. (2026-12-26: three engines and fuzz 4,708 passed, 76 skipped; build 1,527 passed, 66 skipped.)
- [x] 1.6 Open the pull request into `next`, and read its CI run. (#1652.)
- [x] 1.7 Limit the search for saved tags (decision 5), review that change, and read the CI run again. (Green: chromium 1,576 passed, firefox 776 + 797, webkit 772 + 785, dist 1,527, fuzz 5; none flaky.)
- [x] 1.8 Shorten the code, review it again, and read the CI run of the result. (The counts above are from before this; the new ones are in #1652.)

The line for the release notes is in the description of #1652, for the maintainer to confirm or change with the merge. Not confirmed when this change was archived.
