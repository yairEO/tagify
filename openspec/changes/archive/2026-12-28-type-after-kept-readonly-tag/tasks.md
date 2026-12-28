# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Compare old and new code in the situations of `design.md`, in the three engines.
- [x] 2. Fix `onMixTagsBeforeInput()` and `onMixTagsInput()`, and add the tests "#1760 ..." to `tests/mix-mode.spec.js`. (On the old code all fail in the three engines. With the caret but new elements, the two undo tests fail.)
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change. (Of the first version: `/code-review` and `tagify-review` found that text typed after the deletion of a line made with Enter went to the line above, fixed with a test. Of the final code, all three again: a sentence of the spec was wrong, corrected; the suspected faults with an IME and with an extra line break did not show when tried. Older bugs found: #1779, #1780.)
- [x] 4. Run all tests in the three engines and against the build, on CI, and the new tests 40 times in each engine. (The new tests: 840 passed. CI: the counts are in the pull request.)
- [x] 5. Open the pull request into `next` (#1778), read its CI run, and archive this change in it.
