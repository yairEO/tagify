# Tasks

Planned and applied by one session, so no applier was used.

- [x] 1. Ask the maintainer whether the text of all elements is saved. (2027-01-01: yes, all, and also text that is not shown.)
- [x] 2. Apply `reference/01-fix.patch`. (2027-01-01)
- [x] 3. Compare with a blind outline. (2027-01-01: the same change, in 4 lines added and 3 removed. It also saved a tag inside a `<b>` as a tag, which is left to the change for bold text.)
- [x] 4. Review with `tagify-review`, `/code-review` and `ponytail-review`, by an agent that did not write the change. (2027-01-01. Found: in integrated mix mode without the class `tagify`, tags were saved as text, now as tags; a tag in an added element had no test, now it has; text that is not shown is saved, which the maintainer confirmed.)
- [x] 5. Review the final version with the same three reviews, by another agent. (2027-01-01. Nothing to fix. One case in Firefox was measured and recorded in `design.md`.)
