# Tasks

Planned and applied by one session, so no applier was used.

- [x] 1. Ask the maintainer where the tag goes. (2027-01-01: at the caret, but in the place of the typed value while the caret is in it.)
- [x] 2. Compare with a blind outline. (2027-01-01. It found the typed value by `state.tagStart`. The first version of the fix did not, and the reviews proved the outline right.)
- [x] 3. Review the first version with `tagify-review`, by an agent that did not write it. (2027-01-01. Found: two regressions with typed delimiters, the wrong text replaced, a sentence deleted, and no line break from Enter with the list turned off. The fix was written again on `state.tagStart`, with a test for each but the second delimiter case, which `design.md` records.)
- [x] 4. Review the first version with `/code-review` and `ponytail-review`, by another agent. (2027-01-01. Found the same, and a caret before the `@` that counted as inside when `pattern` matches the space too. Fixed, with a test.)
- [x] 5. Review the second version with the same three reviews, by a third agent. (2027-01-01. Found: a tag for every letter typed after `@` and a delimiter, a picked suggestion that was lost, and no line break from Enter with a list that the program draws. Fixed, with tests.)
- [x] 6. Have the same agent check the corrections. (2027-01-01. The findings of task 5 are gone. Found: with two typed values the list opened one letter late, and an import cycle. Both fixed, and checked again: no findings.)
- [x] 7. Ask the maintainer about three cases that the rule does not name: two typed values with the caret in the first one, the caret back inside a sentence after the `@`, and the caret at its very end. (2027-01-02: all three accepted as built.)
