# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Compare old and new code in the situations of `design.md`, in the three engines.
- [x] 2. Fix `onBeforeInput()`, and add the tests "#1739 …" to `tests/mix-mode.spec.js`. (The first extends a test of #1731. It fails on the old code in the three engines; the second fails without the check of `inputType`, in Chromium and Firefox.)
- [x] 3. Review with `tagify-review`, `/code-review` and `ponytail-review`. (By agents that did not write the change, on the code as it was pushed. All three found one thing: the `<br>` that stays when a program cancels the first text. Recorded in `design.md`, not coded.)
- [x] 4. Run all tests on CI, and the new ones 40 times in the three engines. (Green.)
- [x] 5. Open the pull request into `next` (#1750), read its CI run, and archive this change in it.
