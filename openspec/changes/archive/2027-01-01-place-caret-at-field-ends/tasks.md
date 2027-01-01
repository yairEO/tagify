# Tasks

Planned and applied by one session, so no applier was used.

- [x] 1. Apply `reference/01-fix.patch`. The 9 new tests fail without its part in `src/`, and pass with it, in Chromium, Firefox and WebKit. (2027-01-01)
- [x] 2. Have the plan checked by an agent that did not write it. (2027-01-01. One sentence on the other modes was corrected.)
- [x] 3. Compare with a blind outline. (2027-01-01: the same idea. Both versions were built and tried: the outline's failed in a WebKit shadow root and without a selection; see `design.md`.)
- [x] 4. Review with `tagify-review`, by an agent that did not write the change. (2027-01-01. Found: a test of #1687 no longer reached a selection inside the `<br>`, now a row of its own; wording of the release note and the design.)
- [x] 5. Review with `/code-review` and `ponytail-review`, by an agent that did not write the change. (2027-01-01. Found: with `position: 'text'`, the list opened away from the caret after a wrapped text or an empty last line, now fixed with a test; and `true` entered the first child, now simpler.)
- [x] 6. Review the corrected version with the same three reviews, by another agent. (2027-01-01. Found and measured: the list went to a corner of the page after the text of an input was deleted, and opened below the whole field with `true`. Both fixed with a test; neither version was pushed.)
- [x] 7. Review the final version with the same three reviews, by another agent. (2027-01-01. Nothing to fix in the code; two small effects recorded in `design.md`.)
