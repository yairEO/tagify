# Tasks

- [x] 1. Reproduce #1780 in the three engines: no list in Chromium and WebKit.
- [x] 2. Write the tests, and see them fail on the code before the fix.
- [x] 3. Fix the four functions, then the two places the first reviews found: the crash of `addTags()` with the list closed, and a click in the field that counted as one outside.
- [x] 4. Correct `.agents/skills/` where it describes the code before the fix.
- [x] 5. First reviews of the first commit, `/code-review` and an agent with `tagify-review` and the ponytail review: `addTags()` threw with the list closed, and a click in the field counted as one outside. Both fixed.
- [x] 6. Second reviews, the same three: `composedPath()[0]` broke clicks in a web component inside a tag, a test depended on 500 ms, and a selection made backwards lost the tag in a shadow root. All fixed.
- [x] 7. Third reviews, the same three: `selection.direction` alone made a selection made backwards lose the tag in a page, in Chrome before 137 and with the mouse on a Mac. Fixed.
- [ ] 7b. Review of that last change.
- [ ] 8. All tests in the three engines, on CI.
