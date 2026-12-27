# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Compare old and new code in the situations of `design.md`, in the three engines.
- [x] 2. Fix `onMixTagsInput()`, and add the tests "#1753 ..." to `tests/mix-mode.spec.js`. (On the old code the first three fail in Chromium and WebKit; in Firefox they guard what already worked. Without the line that places the caret, the undo test fails in WebKit, and without the check that the place is in the input, the test without `getComposedRanges()` does.)
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change. (Of the first version, which selected the tags: `/code-review` and `tagify-review` missed the check of the focus, added; `tagify-review` and `ponytail-review` found that text typed next replaced the tag, so that `@` opened no list, and a caret is placed instead. Of the second version, all three: without `getComposedRanges()` the tag and the caret left the field, fixed with a test. `tagify-review` again, of the final code: nothing to fix.)
- [x] 4. Run all tests in the three engines and against the build, on CI, and the new tests 40 times in each engine. (The new tests: 480 passed. CI: the counts are in the pull request.)
- [x] 5. Open the pull request into `next` (#1754), read its CI run, and archive this change in it.
