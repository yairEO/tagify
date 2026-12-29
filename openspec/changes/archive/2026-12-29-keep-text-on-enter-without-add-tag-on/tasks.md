# Tasks

- [x] 1. Add the "#1801" tests to `tests/dropdown.spec.js`. On the old code the two that add nothing fail in the three engines; the one that chooses a highlighted suggestion passes there too, and guards against a check in the wrong place.
- [x] 2. First version, a condition around `addTags()`. The tests failed on a quick second Enter, and two reviews (an agent with `tagify-review` and the ponytail review, and `/code-review`) found that a quick blur no longer saved the text.
- [x] 3. Second version, as in `design.md`. `tests/dropdown.spec.js` passes in the three engines (645 tests). The test of the quick blur fails with the first version.
- [x] 4. Enter during a tag edit, old and new code side by side, in normal and select mode with six settings each: no difference in the three engines.
- [x] 5. Say in `README.md` that Enter still chooses a highlighted suggestion.
- [x] 6. The same reviews again on the second version, by another agent: nothing to fix in `src/`. A sentence of the spec and a comment were made more exact, and the Tab case was opened as an issue.
