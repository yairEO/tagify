# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Compare old and new code in the situations of `design.md`, in the three engines.
- [x] 2. Fix `onKeydown()`, and add the tests "#1687 …" to `tests/mix-mode.spec.js`. (Taking out each condition of the fix makes the test that names it fail. 10 runs of each test passed in the three engines.)
- [x] 3. Review with `tagify-review`, `/code-review` and `ponytail-review`, by agents that did not write the change. (They found the faults on Android, with a late hook, in a shadow root and with a caret placed by a program. Each is fixed with a test. After those fixes, `tagify-review` and `ponytail-review` ran again, then `tagify-review` twice more, until nothing was left but what `design.md` records.)
- [x] 4. Run all tests on CI. (Green: 6,706 passed, 151 skipped, none flaky.)
- [x] 5. Open the pull request into `next` (#1694), read its CI run, and archive this change in it.
