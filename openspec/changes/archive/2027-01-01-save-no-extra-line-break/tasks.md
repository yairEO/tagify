# Tasks

Planned and applied by one session, so no applier was used.

- [x] 1. Ask the maintainer whether `change` has to fire when the text ends up as it was. (2027-01-01: no, but after undo brought tags back it does, as decision 57 says.)
- [x] 2. Apply `reference/01-fix.patch`. The new tests and the renamed one fail without its part in `src/`, 17 in all, and pass with it, in Chromium, Firefox and WebKit. The renamed undo test is skipped in WebKit, as before. (2027-01-01)
- [x] 3. Have the plan checked by an agent that did not write it. (2027-01-01. The requirement on `change` and the limits were corrected.)
- [x] 4. Compare with a blind outline. (2027-01-01: the same idea, in 3 lines. It named the zero-width space before a tag as a second cause of a `change` too many; see `design.md`.)
- [x] 5. Review with `tagify-review`, by an agent that did not write the change. (2027-01-01. Nothing in the code. Two suspected cases in Firefox were measured, and do not happen.)
- [x] 6. Review with `/code-review` and `ponytail-review`, by an agent that did not write the change. (2027-01-01. Found: no `change` after undo brought tags back, against decision 57. Now it fires, with a test.)
- [x] 7. Review the undo condition with the same three reviews, by another agent. (2027-01-01. The condition holds. Found: the new undo test left the field before its letter was saved, now it waits. A line break that Firefox might lose with a deleted tag was measured, and stays.)
