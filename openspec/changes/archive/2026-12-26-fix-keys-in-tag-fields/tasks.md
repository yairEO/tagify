# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Add the tests "#1634 …" and "#1653 …" to `tests/keyboard.spec.js`, and see them fail without the fix. (On the old source each fails in at least one engine: ArrowRight in Firefox only, Backspace and Delete in Chromium and WebKit, the others in the three. The tests of `editable: false` and of an edit in select mode hold what a simpler fix would break.)
- [x] 2. Fix the three handlers, and correct `tagify-internals` and `MIX-MODE.md`.
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change, and work in what they find. (Round 1: Enter on a tag with `editable: false` only closed the list, and a refused edit of another tag switched the fix off. Both fixed, with a test each. Round 2, the three again: Enter on a × added the text typed in the input, and in select mode Enter also started an edit. Both fixed, with a test each. Round 3, the three again: in select mode Enter did nothing without a highlighted suggestion, and Enter on the × lost the focus; Backspace on a focused tag with two class names in `classNames.tag` removed another tag. All fixed. Round 4: an open list that was redrawn (`dropdown.refilter()`) still counted as having a highlighted suggestion. Fixed, with a test. A last `/code-review` on that code found nothing. The older faults are under "Left alone" in `design.md`.)
- [x] 4. Run all tests in the three engines and against the build, on CI.
- [x] 5. Open the pull request into `next` (#1666), read its CI run, and archive this change in it. (CI green, no flaky test: 6,406 passed, 143 skipped.)
