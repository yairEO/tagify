# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Add the tests "#1620 …", and see them fail in Firefox without the fix. (The three failed in Firefox and passed in Chromium and WebKit.)
- [x] 2. Read the target early in `onEditTagkeydown` and `onKeydown`. Add the row to "Fixed since" in `decisions.md` and the trait to `tagify-browser-differences`.
- [x] 3. Review with `tagify-review` and `/code-review`, and work in what they find. (`/code-review`, by an agent that did not write the change: no findings.) A second review, with the instructions of `ponytail-review` after the pull request opened, corrected what `proposal.md` said of Chromium and WebKit, and a comment in the tests.
- [x] 4. Open the pull request into `next` (#1623), read its CI run, and archive this change in it. (CI green, no flaky test: 5,847 passed, 142 skipped.)
