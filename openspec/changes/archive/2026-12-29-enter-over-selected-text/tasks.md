# Tasks

- [x] 1. Reproduce #1805 in the three engines, and compare three ways to replace the selection, in a page and in a shadow root, with undo.
- [x] 2. Run Enter over 20 selections, and with a `beforeKeyDown` or `beforeRemoveTag` hook that answers late, in the three engines.
- [x] 3. Write the tests, and see them fail on the code before the fix.
- [x] 4. Fix `onKeydown()`, `askBeforeDeletingTags()`, `deleteMixRange()`, `keepPlaceBeforeTag()` and `onMixTagsInput()`.
- [x] 5. Correct `README.md` and `.agents/skills/` where they describe the code before the fix.
- [x] 6. First review: `/code-review`, and an agent with `tagify-review` and the ponytail review. Two faults, both with a dialog that answers `beforeRemoveTag`: the line break stayed selected, and a tag after it had no zero-width space. Fixed.
- [x] 7. Second review, the same three: a `focus` listener that stayed too long, text selected after the key was replaced, and an event that cannot be cancelled skipped the hook. Fixed.
- [x] 8. Third review, the same three, of the final code: nothing to fix, two cases recorded in `design.md`. Only a comment in `src/` changed after it.
- [x] 9. Each condition of the fix taken out in turn, in Chromium: at least one "#1805" test goes red.
- [x] 10. The tests of that version 40 times in the three engines: passed.
- [x] 11. All tests in the three engines, `dist` and `fuzz`, on CI: passed.
- [x] 12. The line break after a dialog, which the reviews of tasks 6 to 8 were mostly about, taken out again, as the maintainer chose (2026-12-29).
- [x] 13. Review of the trimmed code: `/code-review` found nothing. An agent with `tagify-review` and the ponytail review found that Ctrl+Enter deleted the selected text. Fixed.
- [x] 14. Review of that fix, the same three: nothing to fix in `src/`. One case recorded in `design.md`: a program that sends the text on plain Enter.
- [x] 15. The final code on CI, in the three engines, `dist` and `fuzz`: passed.
