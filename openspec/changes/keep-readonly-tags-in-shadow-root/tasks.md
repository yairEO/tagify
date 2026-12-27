# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Compare old and new code in the situations of `design.md`, in the three engines.
- [x] 2. Fix `onMixTagsInput()`, and add the tests "#1753 ..." to `tests/mix-mode.spec.js`. (On the old code all three fail in Chromium and WebKit; in Firefox they guard what already worked. Without the line that places the caret, the undo test fails in WebKit.)
- [ ] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change.
- [ ] 4. Run all tests in the three engines and against the build, on CI, and the new tests 40 times in each engine.
- [ ] 5. Open the pull request into `next`, read its CI run, and archive this change in it.
