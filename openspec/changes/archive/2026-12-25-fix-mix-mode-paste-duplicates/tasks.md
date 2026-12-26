# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1.1 Add the tests to `tests/paste.spec.js` and `tests/mix-mode.spec.js`. Verify: they fail without the fix in Chromium.
- [x] 1.2 Fix `src/`. Verify: they pass in Chromium.
- [x] 1.3 Update `MIX-MODE.md` of `tagify-internals` and "Fixed since" of `decisions.md`.
- [x] 1.4 Have the diff reviewed with `/code-review` and with the ponytail review, before the pull request opens. (2026-12-25: `design.md`, "Review".)
- [x] 1.5 Run the suite in Chromium against the sources, and the fuzz tests. (2026-12-25: 1,516 passed, 18 skipped.)
- [x] 1.6 Open the pull request into `next`, and read its CI run. (#1631, green: chromium 1,511 passed, firefox 744 + 764, webkit 740 + 752, dist 1,463, fuzz 5; none flaky.)

The two lines for the release notes are in the description of #1631, for the maintainer to confirm or change with the merge. Not confirmed when this change was archived.
- [x] 1.7 Second round of reviews on the final code, with `tagify-review` by an agent that did not write the change, and work in the findings. (2026-12-26: `design.md`, "Review".)
- [x] 1.8 Have the last two code fixes reviewed too, by another agent. (2026-12-26: `design.md`, "Review".)
