# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Reproduce both on `next` at 10f89c9, and add the tests "#1724 ..." and "#1697 ...". See them fail without the fix. (2026-12-27, Chromium: all 22 of the first version fail. Each condition of the final fix was also taken out in turn: a test went red for each.)
- [x] 2. Fix them, and correct `tagify-internals`.
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change, and work in what they find. (2026-12-27, six rounds. The first: a corrected refused tag was taken away by its timer; a click with `editTags: 1`. The second: a list box and an editable element as the field; the focus after a refused tag. The third: templates that give the new text another kind of tag, or no text. The fourth, after a rebase over #1736 and #1738: undo in mix mode. The fifth: nothing to fix. The sixth, after a rebase over #1708: redo in normal mode; that fix was reviewed on its own. All fixed, each with a test. The rest is under "Recorded, not coded".)
- [x] 4. Run all tests in the three engines and against the build, and the new tests 40 times in each engine.
- [x] 5. Open the pull request into `next`, read its CI run, and archive this change in it.
