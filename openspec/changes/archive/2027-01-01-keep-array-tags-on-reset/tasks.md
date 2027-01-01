# Tasks

- [x] 1. Reproduce #1856: the "#1856 ..." tests fail before the fix in the three engines.
- [x] 2. Ask another agent for a blind outline. Compared in `design.md`.
- [x] 3. Keep `inputAttrs` in state, and set the text of the tags there. `react.spec.js` in the three engines: 192 passed, without retries.
- [x] 4. Describe it in `tagify-internals/REACT.md`.
- [x] 5. `/code-review`: no findings. Review by another agent, with `tagify-review` and the ponytail review: the extra render gave an `<input>` its first `name` again (gone since #1838 is fixed, which took `name` out of `inputAttrs`; tried in the three engines), a claim in `design.md` that was too broad (corrected), and no test for `<Tags>` in mix mode (added).
- [x] 6. The same review of the final code, rebased on the fix of #1838: no fault in `src/` or the tests. A sentence in `REACT.md` was too broad and is corrected.
