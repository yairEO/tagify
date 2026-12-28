# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Add the tests "#1758 …" to `tests/keyboard.spec.js`, and take out each condition of the fix in turn. (A test went red for each, for the reason it names. Four tests also pass without the fix: Backspace on the focused tag; a click on the frame in select mode, which passes the event without `composedPath`; a click on the text of a component in an editable element; and undo from the input. The last three go red when a part of the fix is taken out.)
- [x] 2. Fix the four functions, and correct the README and `tagify-internals`.
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, and work in what they find. (Round 1: `/code-review` and `ponytail-review` found nothing. `tagify-review` found a fault that the fix had brought in: a click on the text of a web component in an editable element started an edit. Fixed, with a test that failed in the three engines before. Round 2, after that: nothing in the code; two limits added to the design. Then #1757 was merged, and ArrowDown was added with two tests. Round 3, on that code: nothing to fix, one limit added to the design.)
- [x] 4. Run all tests in the three engines and against the build, on CI, and the new tests 40 times in each engine. (1,680 of 1,680 passed; the counts of CI are in the pull request.)
- [x] 5. Open the pull request into `next`, read its CI run, and archive this change in it.
