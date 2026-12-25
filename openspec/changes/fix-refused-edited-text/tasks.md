# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Compare 82 situations (three modes; blacklist, pattern, whitelist, `validate`; each way to leave the field) on the code before and after the fix, in Chromium.
- [x] 2. Validate the text and the `value` of an edited tag, and keep the selected value in select mode.
- [x] 3. Add the tests "#1624 …". (All fail without the fix but three guards. Each of those fails with its part of the fix taken out: a duplicate `value` from `transformTag`, a tag refused when it was added, and a select value that was refused before the edit.)
- [x] 4. The README rows, the sentences of `tagify-internals`, and the row of "Fixed since" in `decisions.md`.
- [x] 5. Review with `/code-review`, with `tagify-review` by an agent that did not write the change, and with `ponytail-review`. Work in what holds. (`design.md`, "Review".)
- [x] 6. Run the whole suite in the three browsers, the built bundle and the fuzz tests, on the latest `next`. (6,011 passed, 142 skipped.)
- [ ] 7. Open the pull request into `next`, read its CI run, and archive this change in it.
