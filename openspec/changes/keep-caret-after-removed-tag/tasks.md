# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Reproduce #1776 on `next`, and add the tests "#1776 ...".
- [x] 2. Fix it, and add it to `MIX-MODE.md` of `tagify-internals`.
- [x] 3. Compare typing, deleting, undo and the list after a removal with the code before, in the three engines, and review. (2026-12-28, 24 cases. `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change, found the case with `backspace: false`.)
- [x] 4. Run all tests on CI, and archive this change. (2026-12-28, at d6a37b3: 8,860 passed, none flaky. The new tests 40 times in each engine: 360 of 360.)
