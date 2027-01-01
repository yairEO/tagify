# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Reproduce it in the three engines, with each `backspace` value, a hook that agrees or refuses, at once or late, and with Backspace, Delete, a selection, and a letter typed before. (2027-01-01)
- [x] 2. Fix it, with three tests: an untouched value, the same with `tagTextProp`, and a value with a letter typed in it.
- [x] 3. See the first two fail without the fix in the three engines. The third passes without it: it pins that the typed letter can still be deleted, which the fix without the comparison breaks. (2027-01-01)
- [x] 4. Compare with a blind outline by an agent that did not see the fix. (2027-01-01: the same call in the same place. See "Lines per case" in `design.md`.)
- [x] 5. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change. (2027-01-01. Found: unclear comments, no test for `tagTextProp`, a typed space that cannot be deleted, and the `beforeKeyDown` difference. The first two are fixed, the others recorded in `design.md`. `tagify-review` ran again on the corrected code and found an unrelated test changed by mistake, and two inexact sentences in this plan: fixed.)
