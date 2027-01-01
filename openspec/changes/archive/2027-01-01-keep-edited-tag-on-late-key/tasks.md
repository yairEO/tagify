# Tasks

- [x] 1. Compare the old and the new code in 60 combinations: three modes, chosen in the input or during an edit, five follow-ups, the hook agrees or refuses. Only the rows in which another tag is edited at the answer differ.
- [x] 2. Add the "#1860" tests to `tests/keyboard.spec.js`. On the old code the normal and mix mode ones fail (so does the one of task 4); the select mode one guards against the first design under "Rejected", and fails with it.
- [x] 3. A blind outline by another agent: see `design.md`.
- [x] 4. Reviews of the fix, by agents that did not write it: `/code-review` (low), and by reading `tagify-review` and the ponytail review. No fault in the code. They missed a test for a suggestion chosen during an edit while another tag is opened; it is added.
