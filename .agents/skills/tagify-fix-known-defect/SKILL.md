---
name: tagify-fix-known-defect
description: Fixing a known defect of Tagify - a wrong behaviour that a `test.fail` mark in `tests/` records. Use when asked to fix a bug or an issue number in `src/`, or when a marked test starts to pass.
---

Some tests carry a **mark**: `test.fail(condition, 'what goes wrong today')`. The body of a marked test asserts the intended behaviour, so the test is the specification of the fix, and the suite proves the fix by itself: remove the mark, and the test must pass.

A fix changes `src/` until the test passes. The assertions of the test change only when the maintainer changes the decision behind them.

## Steps

1. **Collect the marks of the defect.** Search the reasons: `grep -n "test.fail(" tests/*.spec.js`, by issue number and by the words of the symptom. One defect usually has several marks: per mode, per file, per engine. Done when every mark you will remove is listed with file and title, from the search: a list handed to you may name marks that are gone. No mark at all means the defect is not known yet: write its test first (`tagify-testing`) and see it fail.

2. **Read the target.** The assertions say what must happen. `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md` says who decided it and why; the row of `scenarios.md` in that folder has the exact setup. Done when you can state the intended behaviour in one sentence and name its decision. A behaviour that `decisions.md` settles as "As today" is intended: leave it, and say so.

3. **See it red for the stated reason.** Delete the mark and run the test in the engines of its condition. Done when the error matches the mark's reason. Another error means the test now fails for a second cause: report both before fixing either.

4. **Fix the cause, minimally.** Find where the wrong state is produced (`tagify-internals`), and change that place alone. First try removing the call or the line that causes the fault, and write what that costs in `design.md`, before you write code that repairs its effect: #1776 went from 35 lines to one deleted line that way, and #1800 from 43 lines to 6, both only after the maintainer asked. The maintainer reviews every change of behaviour in a library that many projects depend on: a fix that also tidies, renames or refactors is a fix they have to read twice. Then search `src/` for every line that relies on what you changed (a value, a place in the DOM, what a function does), and check each one: moving the list out of the body (#1569) left `hide()` still looking for it there. Done when the listed tests pass in Chromium and each of those lines is adapted or needs no change.

5. **Compare it with a blind outline, then have it reviewed**, both as `tagify-review` says, by agents that did not write the fix, however small the fix is. The outline comes once, before the first review. `/code-review` does not replace the review: on #1623 it found nothing, and the check on late hooks named the case the plan had wrong. A later change in `src/`, a fix of a finding included, comes back to this step. Done when every check has an answer, every verified finding is fixed or recorded, and the review covers the code as it will be pushed.

6. **Prove it**, once, on the code as it will be pushed. A fix that is only in `src/react.tagify.js` is proven by `tests/react.spec.js` in the three engines. Any other: `pnpm run test:fix "<title>" …`, with titles that together match every test whose mark you removed (`"#829" "#262"`). It stops at the first failure; read that by the step it names:
   - **The tests of the title, 10 times.** Where one engine always fails, keep the mark with its condition narrowed to that engine (`tagify-browser-differences`). A failure now and then is a wait the test lacks: under its mark it never had to pass (`tagify-test-timing`).
   - **All tests.** A marked test that "passed unexpectedly" is a sibling the fix also repaired: remove that mark and add it to your list. A test that newly fails is a behaviour your fix changed and another test pins: the fix is too wide.

   Done when it prints `The fix is proven` and the count of marks that `pnpm run check:tests` prints dropped by exactly the number of `test.fail` calls you removed.

7. **Record it.**
   - The record of a fix is its own OpenSpec change, archived in the same pull request: its `proposal.md` names the issue numbers, the rows of `decisions.md` it repairs, and what changed. The table "Fixed since" of `decisions.md` is closed: each fix added a row at its end, so every merge put the next pull request in conflict.
   - Where the README describes the behaviour, make it say what the code now does.
   - Search `.agents/skills/` for the functions you changed and for the defect, and correct each sentence that describes the code before the fix.
   - Search the open issues for the symptom (`gh issue list --search "<words>"`) and try each match on the fix. Name those it resolves in `proposal.md` and in the pull request: the fix of #1480 also resolved half of #1397, which stayed open without a word.
   - A fix that changes what a correct program observes (an event that no longer fires, another default, another order) is a breaking change: give the pull request a line for the release notes.

8. **Commit the fix together with the removal of its marks**, one defect per commit, and open the pull request as `tagify-ci-and-prs` says.

## When the fix cannot reach the decided behaviour

Sometimes the code allows a correct behaviour that differs from the decided one. Backspace on the focused frame in select mode was decided as "nothing changes"; the minimal fix made it remove the value cleanly, as the `backspace` setting does in every open list. Then: keep the fix, change the test to the behaviour reached, describe the difference in `proposal.md` and at the top of the pull request, and ask the maintainer to confirm while it is a draft. Once confirmed, correct the target in the same pull request: the decision in `decisions.md`, or the row of `scenarios.md` when the decision covers several rows. The maintainer decides; the pull request makes the difference impossible to miss.

## When a marked test starts to pass and nobody fixed it

Either another change repaired it, or the test reads a between-state. Run it 40 times (`--repeat-each=40 --retries=0`): 40 passes mean it is fixed, so remove the mark and name the commit that did it; a mix of results means a timing fault in the test (`tagify-test-timing`).
