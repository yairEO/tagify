# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1.1 Add the tests. Verify: they fail without the fix, in the three engines.
- [x] 1.2 Apply the fix. Verify: the tests pass in the three engines, and each condition taken out turns a test red.
- [x] 1.3 Have the diff reviewed with `/code-review`, `tagify-review` and the ponytail review, the last two by an agent that did not write the change. (2026-12-27, three rounds, each by another agent. The first found that ArrowDown no longer opened the list from the text of a select-mode value whose template gives it no class, and that a focused tag scrolls the page, #1756: both fixed. The second found the same scroll on the ×: fixed. The third, on the final code of `src/`, found no bug. The rest is under "Left alone" in `design.md`.)
- [x] 1.4 Run the suite in the three engines, against the build, and the fuzz tests, on CI. (Green: chromium 1,929 passed, firefox 954 + 955, webkit 950 + 939, dist 1,880, fuzz 5; no flaky test.)
- [x] 1.5 Open the pull request into `next`, and read its CI run. (#1757.)
