# Tasks

Planned and applied in one session, so no applier was used.

- [x] 0.1 (maintainer) Confirm that a mention refused for `maxTags` fires `invalid`. (2026-12-25: yes.)
- 0.2 (maintainer) No task any more (2026-12-25): the line for the release notes is in the description of #1621, for the maintainer to confirm or change with the merge. Not confirmed when this change was archived.
- [x] 1.1 Add the `#1619` tests to `tests/paste.spec.js` and fix `src/`. Verify: they pass in Chromium.
- [x] 1.2 Update the README, `MIX-MODE.md` of `tagify-internals` and "Fixed since" of `decisions.md`.
- [x] 1.3 Have the diff reviewed and work in the findings. (2026-12-25: `design.md`, "Review".)
- [x] 1.4 Run the suite in Chromium against the sources, and the fuzz tests. (2026-12-25: 1,487 passed, 18 skipped.)
- [x] 1.5 Open the pull request into `next`, and read its CI run. (#1621, green: chromium 1,482 passed, firefox 729 + 750, webkit 725 + 738, dist 1,434, fuzz 5; none flaky.)
