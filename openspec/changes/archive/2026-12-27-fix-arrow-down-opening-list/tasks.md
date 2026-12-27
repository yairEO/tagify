# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1.1 Add the tests. Verify: they fail without the fix, in the three engines.
- [x] 1.2 Apply the fix. Verify: the tests pass in the three engines, and each condition taken out turns a test red.
- [x] 1.3 Have the diff reviewed with `/code-review`, `tagify-review` and the ponytail review, the last two by an agent that did not write the change. (2026-12-27, three rounds, each by another agent. The first found that ArrowDown no longer opened the list from the text of a select-mode value whose template gives it no class, and that a focused tag scrolls the page, #1756: both fixed. The second found the same scroll on the ×: fixed. The third, on the final code of `src/`, found no bug. The rest is under "Left alone" in `design.md`.)
- [x] 1.4 Run the suite in the three engines, against the build, and the fuzz tests, on CI. (Green: chromium 1,929 passed, firefox 954 + 955, webkit 950 + 939, dist 1,880, fuzz 5; no flaky test.)
- [x] 1.5 Open the pull request into `next`, and read its CI run. (#1757.)
- [x] 1.6 Rebase onto `next` after #1748, #1754 and #1759, and use `getFocusedInside()` of #1759 for a field in a web component. Have the result reviewed again. (2026-12-28: `/code-review` found the web component outside Tagify that `design.md` names, fixed; `tagify-review` and the ponytail review found two inexact sentences in `design.md`, corrected. All three ran again on the final code: no bug in it, and an older one, #1774. CI is green on that code: 8,020 passed, no flaky test.)
