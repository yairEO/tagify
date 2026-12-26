# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Add the tests "#1644 …" to `tests/mix-mode.spec.js`, and see them fail in the three engines without the fix. (All 9 failed: the field held `"\n"`, `change` was missing, or the loaded field had the extra characters.)
- [x] 2. Fix the timer in `onMixTagsInput()`.
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`. (By agents that did not write the change. All three found the two edits that do not save themselves, checked in the three engines on the old and the new code and recorded in `design.md`. Nothing to change in `src/`, which stayed the same after them.)
- [x] 4. Run the new tests 40 times in the three engines (360 passed), and all tests on CI. (Green: 6,318 passed, 143 skipped, none flaky.)
- [x] 5. Open the pull request into `next` (#1663), read its CI run, and archive this change in it.
