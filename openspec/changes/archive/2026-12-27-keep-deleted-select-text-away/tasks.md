# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Add the tests "#1707 ..." to `tests/select-mode.spec.js`, and see them fail without the fix. (2026-12-27, in three engines: 6 of 6 failed on the code before, and passed with the fix. The test of the icon guards what worked before: it fails in the three engines when the text is always replaced.)
- [x] 2. Fix the clone in `editTag()`, and correct `tagify-internals`.
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change, and work in what they find. (2026-12-27, three rounds, each over the whole change. The first found that a click took away an app's icon with text in it: fixed. The second asked to trim the compared texts: done. The third, on the final `src/` at 5373a61, found nothing to fix but what is under "Recorded, not coded", which was then run in the three engines.)
- [x] 4. Run all tests in the three engines and against the build, on CI. (Green on 5373a61. The new tests 40 times in each engine: 360 passed.)
- [x] 5. Open the pull request into `next` (#1712), read its CI run, and archive this change in it.
