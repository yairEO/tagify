# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Reproduce #1774 on `next` at aa04b6e, and add its test. (2026-12-28, Chromium: with the shadow root closed it fails without the fix. The open one, and ArrowDown in a web component around Tagify, guard what already worked.)
- [x] 2. Fix it, and correct `tagify-internals`.
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change, and work in what they find. (2026-12-28, three rounds. The first, at e231bf7: ArrowDown no longer opened the list in a web component around Tagify. The second, at 5dbd2d3: the same when Tagify is in a `<slot>`. The third, at 687ae20: no fault in the code, two sentences of this plan.)
- [x] 4. Run all tests in the three engines and against the build, and the new tests 40 times in each engine. (2026-12-28, on CI at 687ae20: 8,251 passed, one flaky, `#563` against the build, which `tagify-ci-and-prs` lists as recurring. Repeats: 600 of 600. Each part of the fix was taken out in turn, and a test went red for each.)
- [x] 5. Open the pull request into `next`, read its CI run, and archive this change in it. (#1782)
