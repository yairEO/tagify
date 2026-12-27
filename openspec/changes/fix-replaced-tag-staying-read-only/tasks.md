# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Add the tests "#1735 ...", and see them fail without the fix. (2026-12-27, Chromium: all 3 fail.)
- [x] 2. Fix `createTagElem()`.
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change, and work in what they find. (2026-12-27, all three at beb2c89: no fault in the code. `tagify-review` asked for the sentence in the README, and for the empty text in `design.md`. After it only comments changed in `src/`.)
- [x] 4. Run all tests in the three engines and against the build, on CI, and the new tests 40 times in each engine. (At beb2c89: 7,278 passed, 179 skipped, none flaky. The new tests: 360 passed.)
- [x] 5. Open the pull request into `next` (#1737), read its CI run, and archive this change in it.
