# Tasks

Planned and applied in one session: the fix moves one mark, so no applier was used.

- [x] 1.1 Add the two tests to `tests/remove-tags.spec.js`. Verify: both fail in Chromium without the fix, with `a` missing from the field.
- [x] 1.2 Mark the tags `__removed` once the hook agrees. Verify: the two tests pass.
- [x] 1.3 Have the diff reviewed, and keep a refused tag and an emptied one out of the field, with a test each. Verify: both tests fail when every tag is marked only once the hook agrees.
- [x] 1.4 Update `tagify-internals` and "Fixed since" of `decisions.md`.
- [x] 1.5 Open the pull request into `next` and read its CI run. (#1617; run 51765369196 green: chromium 1,373 passed, firefox 676 + 694, webkit 672 + 682, dist 1,374, fuzz 5; none flaky.)
- [x] 1.6 Rebase onto `next` after #1613, and keep to what is worth its lines (`design.md`, "Recorded, not coded"): a refused tag is told by its absence from `tagify.value`, one test covers each condition, and a refused tag that an edit makes valid is written to the field. Verify: each test fails without its condition.
