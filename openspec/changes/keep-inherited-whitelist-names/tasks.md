## Rules for whoever applies these tasks

Commands run from the repository root. Only the source, test and README paths in proposal.md and this OpenSpec change may change. Stop and report the task, command and full output if a verification fails unexpectedly; the deliberately failing baseline regression is expected. Tick a task only once its Verify holds.

- [x] 1. Check a clean branch from origin/next and collect existing marks and decisions. Verify: no #1820 test or matching intended exception exists.
- [x] 2. Obtain a blind minimal outline. Verify: tagify_blind_outline independently recommends the null-prototype dictionary and no extra source branches.
- [x] 3. Add regressions before changing source. Verify: the baseline fails because inherited-name whitelist entries are missing.
- [x] 4. Apply the one-line fix and clarify the README. Verify: focused browser regressions pass and existing merge behaviour remains covered.
- [x] 5. Obtain an independent review of source and test diff. Verify: each tagify-review check has an answer and verified findings are resolved.
- [x] 6. Run the required proof and test rules on the final source. Verify: record exact passed/skipped counts and any environment limitations here.

Baseline: the original helper and persistence regression both failed on missing inherited-name entries in cached Chromium. With the fix, both passed; the two complete area files then passed 99 tests in Chromium 160 (Playwright 1.66.0). The review requested explicit select/mix coverage, now added. A first multi-engine attempt ran before winldd installation completed; four Firefox launches therefore failed before test execution. The mix field assertion initially omitted its documented trailing whitespace and was corrected to accept whitespace only after the exact serialized tag.

Final review: tagify_independent_review checked every tagify-review item, the plan facts and the rebased source/test diff. The mode-coverage finding was addressed; no source findings remain.

Final proof on the source of d49aa9d, based on upstream 50a7722: test rules passed with 8 existing marks; build passed; repeated regressions passed 150 tests with 10 source-only helper skips. The full four-project run finished with 9,431 passed, 203 skipped and 6 WebKit failures. The test:fix script exited 1 and printed "The fix is not proven". It is not recorded as a green full proof.

The failures were #1771 web-component button clicks (normal/select), #1679 contenteditable cut/paste, #1697 a button click while editing, #563 custom classNames, and a readonly toggle timeout. With only the one-line fix removed, a targeted WebKit run repeated the first five failures three times each (15 failures); 6 matched readonly cases passed. The full-run readonly timeout was not reproduced by that focused baseline. The source fix was restored exactly afterward. No unrelated tests were weakened, skipped or changed. The PR stays draft with these limitations disclosed; upstream CI results belong in the PR.

- [x] 7. (maintainer) Decide whether the reproduced Windows WebKit baseline failures and the unreproduced timeout block review of #1820. Verify: the decision is recorded in the PR before readiness and archiving.

Maintainer resolution, 2026-12-30: the owner confirmed the code and tests are correct and the Windows WebKit failures do not block this fix. Tasks 6 and 7 are completed by the successful [CI run 52601409961](https://github.com/yairEO/tagify/actions/runs/52601409961): Chromium 2,392 passed / 18 skipped; Firefox 1/2 1,185 / 20 and 2/2 1,181 / 24; WebKit 1/2 1,181 / 24 and 2/2 1,158 / 47; dist 2,340 / 70; fuzz 5 / 0. Each job reports zero flaky and zero failed tests. The README sentence was removed as requested; the spec delta now extends persisted-data instead of creating a second feature spec. No source or test code changed in this review revision.
