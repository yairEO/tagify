# Tasks

Planned and applied in one session, so no applier was used.

- [x] 1. Add the tests "#1664 …" and "#1665 …" to `tests/mix-mode.spec.js`, and see them fail without the fix. (Three tests hold what a simpler fix would break, or an older bug: `loadOriginalValues("")` and the pasted text pass on the old code, and fail without their line of the fix; the one of Escape fails on the old code; the one of a refused edit and the one of a field inside a tag guard what worked before.)
- [x] 2. Fix the save of a key, and describe it in `MIX-MODE.md`.
- [x] 3. Review with `/code-review`, `tagify-review` and `ponytail-review`, by agents that did not write the change, and work in what they find. (First round: `/code-review` found the text saved after Escape, and `change` fired in the middle of an edit; `tagify-review` a weak test of Enter and a wrong sentence in `design.md`; ponytail nothing. Second round, `tagify-review` and ponytail on the fixed code: the first repair also skipped a field of a custom template, and no test held the text around a refused edit. Third round, `tagify-review` on that repair: with a refused edit open, such a field in the same tag was still skipped. All worked in.)
- [ ] 4. Run the new tests 40 times in the three engines, and all tests on CI.
- [ ] 5. Open the pull request into `next`, read its CI run, and archive this change in it.
