# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Compare old and new code in the situations of `design.md`.
- [x] 2. Fix it, and add the tests. (Each part of the fix was taken out in turn: at least one test failed every time.)
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, the last two by agents that did not write the change. (Three rounds, each on the code after the fixes of the one before, and `/code-review` once more after the last fix, of pasted text. Every finding was fixed with a test, or is under "Recorded, not coded".)
- [x] 4. Run all tests in the three engines, and the new tests repeatedly in each. (CI: 7,704 passed, none flaky. The new tests 20 times in each engine: 2,580 passed.)
