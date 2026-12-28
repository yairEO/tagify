# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Add the tests "#1764 …" to `tests/mix-mode.spec.js`. (The three of an edit fail without the fix in the three engines. The other two pass without it, and guard against the first two rejected versions in `design.md`.)
- [x] 2. Fix `replaceTag()`, and compare old and new code in the situations of `design.md`.
- [x] 3. Review with `tagify-review`, `/code-review` and `ponytail-review`. (By agents that did not write the change, four rounds, the last one on the code as it was pushed, 3f88f31. The first three each found a fault that changed the fix: see "Rejected" in `design.md`. The last found no blocker: one case that is recorded in `design.md`, and the older bug #1781.)
- [x] 4. Run all tests on CI, and the new ones 40 times in the three engines. (Green; 600 passed.)
- [x] 5. Open the pull request into `next` (#1770), read its CI run, and archive this change in it.
