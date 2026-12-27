# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Compare old and new code in the situations of `design.md`, in the three engines.
- [x] 2. Fix `onInput()`, `onBeforeInput()`, `onInputDOMChange()` and `placeCaretAfterInsert()`, remove the mark, and add the tests "#1731 …" and "#1732 …" to `tests/mix-mode.spec.js`. (Each test fails on the old code or without the condition it names.)
- [x] 3. Review with `tagify-review`, `/code-review` and `ponytail-review`. (First round, by agents that did not write the change: undo went past a line break made with Enter and past an unchanged edit of a tag, `addTags()` saved a line break in a field outside the document, and a `<div>` at the start of a text got an empty line. All fixed, each with a test. Second round, on that code: in normal mode undo brought back deleted text after a suggestion was chosen, and undo and redo in an empty field left an empty line. The comparison that caused both is gone. Redo after an unchanged edit of a tag lost text, an older fault; fixed too. About 1,200 random sequences of keys then ran on the old and the new code in Chromium: none goes wrong only on the new code. Third round: undo after a program loaded the same value again added the old text to the new one; fixed in `parseMixTags()`, with a test. An agent then ran `tagify-review` and `ponytail-review` on the final code, and found nothing to fix.)
- [x] 4. Run all tests on CI, and the new ones 40 times in the three engines. (Green.)
- [x] 5. Open the pull request into `next` (#1736), read its CI run, and archive this change in it.
