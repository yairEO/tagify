# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Compare old and new code in the situations of `design.md`.
- [x] 2. Fix it, and add the tests. (Each part of the fix was taken out in turn: at least one test failed every time.)
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, the last two by agents that did not write the change. (Then four more rounds, each on the code after the fixes of the one before. Every finding was fixed with a test, or is under "Recorded, not coded". The last fix, the check `pick.text &&`, came from the last round.)
- [x] 4. Run all tests in the three engines, and the new tests repeatedly in each. (CI green on each push. The 35 new tests of commit 93f2203 40 times in each engine: 4,200 passed. The last 2 tests, added later, 40 times too.)
