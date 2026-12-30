# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Reproduce #1682 on `next` at 7eb7e873, try the three possible fixes in the browser, and ask the maintainer which one.
- [x] 2. Compare with a blind outline (2026-12-30: the same branch in the same function, 2 lines).
- [x] 3. Fix it, and correct the README and `MIX-MODE.md`.
- [x] 4. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change. (2026-12-30. Found: three cases where the class of a tag says something else than its data; the README sentence was wrong for select mode, and two older tests no longer noticed a refused tag left in the field: corrected.)
- [x] 5. Review the version that read the data alone, by another agent. (2026-12-30. Found: a loaded tag kept the reason of a refused edit, and a kept duplicate stayed text with a template without `class`; fixed, with a test each.)
- [x] 6. Review the version that reads both, by another agent. (2026-12-30. Found: a kept duplicate stays refused after Backspace deleted the first tag, and is now saved without its data. A fix for that was written, reviewed by another agent and taken out again, see `design.md`; reported as #1842. CI found an older test in `remove-tags.spec.js` that expected a refused tag as a tag in the field: it now expects the text, as decided.)
- [x] 7. See the tests fail without the fix, or without the part of it that they are for. (2026-12-30, Chromium.)
