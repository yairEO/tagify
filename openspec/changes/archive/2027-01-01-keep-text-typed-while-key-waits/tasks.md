# Tasks

- [x] 1. Try 12 follow-ups after Enter and Tab in 8 set-ups, on the old code and the new, and compare every row.
- [x] 2. Add the "#1854" tests to `tests/keyboard.spec.js`. On the old code they fail, except a few that guard against a fix that is too wide.
- [x] 3. A blind outline by another agent: see "Lines per case" in `design.md`.
- [x] 4. A first, larger design, with four rounds of reviews. The maintainer chose to keep all its cases, and then asked for less code.
- [x] 5. The present design, as in `design.md`, against the same tests. Given up, with their tests: text typed before the key's text, and a second key that acts before the first has answered.
- [x] 6. Reviews of it: `/code-review`, and another agent, by reading, with `tagify-review` and the ponytail review. They found a picked suggestion that was dropped after a blur, a half-typed word that a second Enter saved, and a select-mode value of a listener that was cleared. All three fixed; the rest is recorded. Both reviews ran again on the corrected code: nothing that must be fixed.
- [x] 7. Take out each condition in turn: a test goes red for each.
- [x] 8. `README.md` and the skill `tagify-internals` say what the code does.
