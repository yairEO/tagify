# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1.1 Add the tests. Verify: they fail without the fix.
- [x] 1.2 Apply the fix. Verify: the tests pass in Chromium.
- [x] 1.3 Have the diff reviewed with `/code-review`, the ponytail review and `tagify-review`, the last two by an agent that did not write the change. (2026-12-27: `design.md`, "Review".)
- [x] 1.4 Run the suite in the three engines, against the build, and the fuzz tests: on CI, all jobs green (2026-12-27). Locally `dropdown.spec.js` and `mix-mode.spec.js` in the three engines (1,415 passed, 43 skipped), and the new tests 40 times in each (240 passed).
- [x] 1.5 Open the pull request into `next`, and read its CI run. (#1744.)
