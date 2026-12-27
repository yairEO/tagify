# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Add the tests "#1708 ..." and "#1745 ...", and see them fail without the fix. (2026-12-27, Chromium: all 3 fail, the tag is gone.)
- [x] 2. Fix the Escape case of `onEditTagkeydown()`.
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change, and work in what they find. (2026-12-27, three rounds. The first two were on a version that compared `value` with the empty text; `/code-review` found that a new tag with an undefined `value`, or 0, then stayed after Escape. That led to the mark. The third, all three reviews at efe2dee: no fault in the code that had to be fixed. It asked for the test of `addEmptyTag({ value: 'x' })` and for corrections of `design.md`. After it only a comment changed in `src/`.)
- [x] 4. Run all tests in the three engines and against the build, on CI, and the new tests 40 times in each engine. (At efe2dee: 7,512 passed, 181 skipped, none flaky. The new tests: 480 passed, with #1282.)
- [x] 5. Open the pull request into `next` (#1743), read its CI run, and archive this change in it.
