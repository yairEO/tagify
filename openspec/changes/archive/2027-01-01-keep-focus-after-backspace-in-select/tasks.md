# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Find the cause, and try it in the three engines with each `backspace` value, `enforceWhitelist`, `userInput: false`, `a11y.focusableTags`, `closeOnSelect: false` and a hook that refuses. (2027-01-01)
- [x] 2. Fix it. Extend the test "Backspace with the list open, after reaching the value with Tab, ...", add a row to "#1763 after ..., the next field keeps the focus ...", and run the two tests that were skipped in WebKit there too. The test of Backspace on the focused frame expected the focus to stay on `<tags>`, and now expects it in the input.
- [x] 3. See the extended test fail without the fix in the three engines. (2027-01-01)
- [x] 4. Compare with a blind outline by an agent that did not see the fix. (2027-01-01: the same fix.)
- [x] 5. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change. (2027-01-01. Found: a button can lose the focus, and the list closes after a click on the edge. Both recorded in `design.md`, no change in `src/`. The new row of "#1763" passes without the fix too: it pins that the focus is not taken from the next field.)
