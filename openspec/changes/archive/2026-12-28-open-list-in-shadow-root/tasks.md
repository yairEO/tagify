# Tasks

- [x] 1. Reproduce #1780 in the three engines: no list in Chromium and WebKit.
- [x] 2. Write the tests, and see them fail on the code before the fix.
- [x] 3. Fix the four functions, then the two places the first reviews found: the crash of `addTags()` with the list closed, and a click in the field that counted as one outside.
- [x] 4. Correct `.agents/skills/` where it describes the code before the fix.
- [x] 5. First reviews of the first commit, `/code-review` and an agent with `tagify-review` and the ponytail review: `addTags()` threw with the list closed, and a click in the field counted as one outside. Both fixed.
- [x] 6. Second reviews, the same three: `composedPath()[0]` broke clicks in a web component inside a tag, a test depended on 500 ms, and a selection made backwards lost the tag in a shadow root. All fixed.
- [x] 7. Third reviews, the same three: `selection.direction` alone made a selection made backwards lose the tag in a page, in Chrome before 137 and with the mouse on a Mac. Fixed.
- [x] 8. Review of that last change, the same three: nothing found.
- [x] 9. All tests in the three engines, `dist` and `fuzz`, on CI: passed. One flaky, the known `#563` in `dist`.
- [x] 10. Rebase onto #1791 and #1794. `replaceTypedTag()` of #1791 needed the same fix, with a test.
- [x] 11. Review of the rebased code, the same three. One finding was not changed: text selected backwards, up to a typed tag whose suggestion waits for a late hook, is no longer selected once the tag is in its place. Text selected forwards already did that, and kept, the selection would hold the new tag, which the next key replaces.
