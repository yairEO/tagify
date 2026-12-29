# Tasks

- [x] 1. Reproduce #1797 in the three engines, and write the tests: red on the code before the fix.
- [x] 2. Compare the first fix with an outline made from the issue alone, and switch to the smaller design.
- [x] 3. Paste over selections that start or end inside a tag, and text that ends with a line break, on the old and the new code in the three engines.
- [x] 4. Fix `injectAtCaret()` in `helpers.js` and `onPaste()`; move the code that Enter had to `getRangeBetweenTags()`.
- [x] 5. Correct `README.md` and `.agents/skills/tagify-internals/MIX-MODE.md`.
- [x] 6. First review: `/code-review`, and an agent with `tagify-review` and the ponytail review. Each finding tried in the three engines. Fixed: a letter typed after a pasted line break, a refused readonly tag that stayed. Recorded: an injected `<br>` node.
- [x] 7. Second review, the same three: two faults in the way the first of these was fixed, by moving the caret. Taken out, for a zero-width space before the readonly tag.
- [x] 8. Third review, the same three, of the final code: nothing to fix. The injected `<br>` node was found again, and stays recorded.
- [x] 9. The tests of the final code 40 times in the three engines: passed.
