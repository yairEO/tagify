# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Add the tests "#1722 ...", and see them fail without the fix. (2026-12-27, Chromium: 7 of the 8 fail; the choice from the list guards what worked before.)
- [x] 2. Fix the template, `setContentEditable()` and the two handlers of Backspace, and correct the README and `tagify-internals`. (Each condition was taken out in turn: a test went red for each.)
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change, and work in what they find. (2026-12-27. The first round found that `backspace: 'edit'` still edited a read-only tag, and, once that was guarded in `editTag()`, that `addEmptyTag()` and custom templates suffered: the guard moved to the key handlers. A second round found that a guard added to `onFocusBlur()` let the screen and the value differ: taken out. A third round, of all three over the whole change at 7d4b020, the final `src/`, left the last two items of "Recorded, not coded".)
- [x] 4. Run all tests in the three engines and against the build, on CI, and the new tests 40 times in each engine. (7,190 passed, 179 skipped, none flaky. The new tests: 960 passed.)
- [x] 5. Open the pull request into `next` (#1733), read its CI run, and archive this change in it.
