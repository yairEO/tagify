# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Compare old and new code in the situations of `design.md`, in the three engines.
- [x] 2. Fix it, and add the test "#1718 …" to `tests/edit-tags.spec.js`. (It fails on the code before the fix in the three engines.)
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, the last two by agents that did not write the change. (No finding in the change itself. `tagify-review` found two inexact sentences in `design.md`, now corrected. Two older faults were reproduced and opened: #1727 and #1728.)
- [x] 4. Run all tests in the three engines: 5,333 passed, 112 skipped, without retries. The new test 40 times in each engine: 120 passed.
