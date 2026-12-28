# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Add the tests "#1781 …" to `tests/mix-mode.spec.js`. (On the old code, eight fail in Chromium and Firefox. The other three guard against faults of earlier versions: a tag added and removed again, a listener of the page that gets `input` first, and a text in a tag that the page changed. Each line of the fix was taken out in turn, and a test failed each time.)
- [x] 2. Fix `src/parts/events.js` and `src/tagify.js`, and compare old and new code with random sequences.
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`. (By agents that did not write the change, four rounds, the last one on the code as it was pushed, 532864d. The first three each found faults that changed the fix: see "Rejected" in `design.md`. The last found two rare cases, recorded there.)
- [x] 4. Run all tests on CI, and the new ones 40 times in the three engines. (Green; 1,280 passed, 40 skipped.)
- [x] 5. Open the pull request into `next` (#1788), read its CI run, and archive this change in it.
