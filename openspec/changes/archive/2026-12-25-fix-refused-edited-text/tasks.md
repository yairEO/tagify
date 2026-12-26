# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Compare 82 situations (three modes; blacklist, pattern, whitelist, `validate`; each way to leave the field) on the code before and after the fix, in Chromium.
- [x] 2. Validate the text and the `value` of an edited tag, and keep the selected value in select mode.
- [x] 3. Add the tests "#1624 …". (All fail without the fix but three guards. Each of those fails with its part of the fix taken out: a duplicate `value` from `transformTag`, a tag refused when it was added, and a select value that was refused before the edit.)
- [x] 4. The README rows, the sentences of `tagify-internals`, and the row of "Fixed since" in `decisions.md`.
- [x] 5. Review with `/code-review`, with `tagify-review` by an agent that did not write the change, and with `ponytail-review`. Work in what holds. (`design.md`, "Review".)
- [x] 6. Run the whole suite in the three browsers, the built bundle and the fuzz tests, on the latest `next`. (6,011 passed, 142 skipped.)
- [x] 7. Open the pull request into `next` (#1637).
- [x] 8. Have the last fixes reviewed by an agent that did not write them, and work in what holds. (Three faults, `design.md`, "Review".)
- [x] 9. Read the CI run and archive this change. (CI on f8e6393 green, no flaky test: 6,019 passed, 142 skipped.)
- [x] 10. After the archive: have the fixes of task 8 reviewed with `tagify-review` by an agent that did not write them, and work in what holds. (2026-12-26, three faults, `design.md`, "Review".)
