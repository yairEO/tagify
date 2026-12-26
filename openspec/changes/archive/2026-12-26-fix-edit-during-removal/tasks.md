# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1.1 Reproduce #1627 in normal, mix and select mode, with the edit ended by Enter, by Escape, and still open when the hook agrees. Verify: the tag stays in each, on the code before the fix.
- [x] 1.2 Fix it as `design.md` says, with one test per code path. Verify: the tests titled `#1627` pass in Chromium, Firefox and WebKit, and fail without the fix, except the two guards named in `proposal.md`.
- [x] 1.3 Update `README.md`, `tagify-internals` and "Fixed since" of `decisions.md`.
- [x] 1.4 (maintainer) Confirm that the removal wins over an edit that changed the text. (Confirmed on 2026-12-26.)
- [x] 1.5 Have the diff reviewed with `tagify-review` by an agent that did not write it, with `/code-review`, and for needless code. Verify: every finding is fixed or answered here. (Fixed: a tag replaced through `replaceTag()` or `reCheckInvalidTags()` stayed; `remove` lost its `data` when the edit made the tag refused; a refused tag being corrected went at once; a refused tag whose edit was cancelled stayed; the test of a refused tag taken back could not fail. A second review, of the result, found that `removeTags(tag, true)` on a valid tag was treated as a refused one: fixed. Recorded in `design.md`: the index of `remove`, and its data while an edit is open. A review of the final code with both lists, by another agent, found that a removal with the old element of a corrected tag removed the correction: fixed, with a test, and one for two edits in a row. Two more reviews, one after each fix: the first found that an unchanged tag was no longer followed from its old element, fixed with a test; the second compared 876 combinations with the code before the change and found nothing worse. For the maintainer, 1.4: a value typed over the old one in select mode.)
- [x] 1.6 Run the whole suite in the three engines and against the built bundle. Verify: no failure. (5,995 passed, 142 skipped, fuzz included.)
- [x] 1.7 Open the pull request into `next` and read its CI run. (#1643, green: chromium 1,515 passed, firefox 766 + 742, webkit 746 + 754, dist 1,467, fuzz 5; none flaky.)
