# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Write the tests, and see them fail on the code before the fix in the three engines.
- [x] 2. Fix it.
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, the last two by agents that did not write the change. (Three rounds, each on the code after the fixes of the one before. What lost text or moved the caret was fixed with a test, the rest is under "Recorded, not coded". The one fix after the third round narrows a condition, `tagData &&` in `isOutdated`, as that review proposed.)
- [x] 4. Run all tests in the three engines, and the new tests 40 times in each. (CI, and locally in its image. After the third round the change was rebased on #1782, and `/code-review` ran on the result: no findings.)
