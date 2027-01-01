# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Find the commit behind each deleted part, and every use of it in `src/`, the tests, the README and the type declarations of #1539.
- [x] 2. Delete them, and the test of `decode()`.
- [x] 3. Compare `src/` before and after without its comments. (Only the named parts differ.)
- [x] 4. Run `helpers.spec.js`, `dropdown.spec.js` and `validation.spec.js` in Chromium; CI runs everything. (384 passed. The counts of CI are in the pull request.)
- [x] 5. Review with `/code-review`, `tagify-review` and `ponytail-review`. (The last two by agents that did not write the change. No fault in the code. `tagify-review` found two wrong or incomplete rows in `design.md`, and a comment above `if( nodeTag && isFocused` in `events.js` that described a deleted line: all corrected. A second agent then reviewed the final code: no change of behaviour and no lost reason, but two reworded comments in `events.js` said the wrong thing, and `appendTag()` kept two variables it no longer needed. Both corrected.)
