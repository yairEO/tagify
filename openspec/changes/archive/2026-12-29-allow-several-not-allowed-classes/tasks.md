# Tasks

Applied by the session that planned them.

- [x] 1. Write the tests "#1803 …" in `tests/validation.spec.js`. Verify: they fail on `next`.
- [x] 2. Apply the design. Verify: the same tests pass, and undoing any one of its replacements makes at least one fail. (13 of 13 did.)
- [x] 3. Run the suite in the three engines. (CI on 2014db0: Chromium 2,340, Firefox 2,314, WebKit 2,288, built bundle 2,289 and fuzz 5 passed, none flaky.)
- [x] 4. Describe the two helpers in `.agents/skills/tagify-internals/SKILL.md`.
- [x] 5. Review the diff: `/code-review`, `tagify-review` and the ponytail review. (`/code-review`: `getTagElms()` no longer took part of a selector; it is as before again. An agent that did not write the change did the other two on the code after that: nothing to fix. It compared one class with `next` in the three modes: the same. Recorded, not coded: an empty `tagNotAllowed` still throws in places, as before.)
