# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Compare old and new code in the situations of `design.md`.
- [x] 2. Fix it, and add the tests to `tests/edit-tags.spec.js`. (Each part of the fix was taken out in turn: at least one test failed every time.)
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, the last two by agents that did not write the change. (Five rounds, each on the code after the fixes of the one before. `/code-review` ran in the first and the fourth. Every finding was fixed with a test, or is under "Recorded, not coded".)
- [x] 4. Run all tests in the three engines, and the new tests 20 times in each. (CI: 7,414 passed, none flaky. Repeated: 2,340 passed.)
