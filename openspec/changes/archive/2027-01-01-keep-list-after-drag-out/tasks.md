# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Try the change of #1413 on `next` in the three engines, in normal, select and mix mode. (2027-01-01: it closes the list when the page's scrollbar is dragged in Chromium; see `design.md`.)
- [x] 2. Compare with a blind outline by an agent that did not see the fix. (2027-01-01: the same one condition as the first version.)
- [x] 3. Review the first version with `tagify-review` and `ponytail-review`, by an agent that did not write it. (2027-01-01. Found: the list stays open after an edit that changed nothing with `a11y.focusableTags`. The design was replaced, and a test added.)
- [x] 4. Review the second version, which asked only for `pressedAt`, with `tagify-review` and `ponytail-review` by the same agent, and with `/code-review`. (2027-01-01. Both found: after a right-click in a tag being edited, the next click outside did not close the list. The condition on the focus was added, with a test.)
- [x] 5. See the tests fail without the fix, without each condition, and without the line that clears `pressedAt`. (2027-01-01, three engines. In Firefox the drag never failed.)
