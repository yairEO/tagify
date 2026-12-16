---
name: tagify-fix-known-defect
description: Fixing a known defect of Tagify - a wrong behaviour that a `test.fail` mark in `tests/` records. Use when asked to fix a bug or an issue number in `src/`, or when a marked test starts to pass.
---

About a hundred tests carry a **mark**: `test.fail(condition, 'what goes wrong today')`. The body of a marked test asserts the intended behaviour, so the test is the specification of the fix, and the suite proves the fix by itself: remove the mark, and the test must pass.

A fix changes `src/` until the test passes. The assertions of the test change only when the maintainer changes the decision behind them.

## Steps

1. **Collect the marks of the defect.** Search the reasons: `grep -n "test.fail(" tests/*.spec.js`, by issue number and by the words of the symptom. One defect usually has several marks: per mode, per file, per engine. Done when every mark you will remove is listed with file and title, from the search: a list handed to you may name marks that are gone. No mark at all means the defect is not known yet: write its test first (`tagify-testing`) and see it fail.

2. **Read the target.** The assertions say what must happen. `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md` says who decided it and why; the row of `scenarios.md` in that folder has the exact setup. Done when you can state the intended behaviour in one sentence and name its decision. A behaviour that `decisions.md` settles as "As today" is intended: leave it, and say so.

3. **See it red for the stated reason.** Delete the mark and run the test in the engines of its condition. Done when the error matches the mark's reason. Another error means the test now fails for a second cause: report both before fixing either.

4. **Fix the cause, minimally.** Find where the wrong state is produced (`tagify-internals`), and change that place alone. The maintainer reviews every change of behaviour in a library that many projects depend on: a fix that also tidies, renames or refactors is a fix they have to read twice. Then search `src/` for every line that relies on what you changed (a value, a place in the DOM, what a function does), and check each one: moving the list out of the body (#1569) left `hide()` still looking for it there. Done when the listed tests pass in Chromium and each of those lines is adapted or needs no change.

5. **Prove it in the three engines, then against everything.**
   - `pnpm exec playwright test <files> --project=chromium --project=firefox --project=webkit`: the tests of step 1 pass in each. Where an engine still fails, keep the mark with its condition narrowed to that engine (`tagify-browser-differences`).
   - `pnpm run test:browsers`. Read its two kinds of failure differently. A marked test that "passed unexpectedly" is a sibling the fix also repaired: remove that mark and add it to your list. A test that newly fails is a behaviour your fix changed and another test pins: the fix is too wide.
   - `pnpm run test:dist`, then restore what it rebuilt (`tagify-testing`).
   - `node openspec/changes/archive/2026-12-05-overhaul-test-suite/check-scenarios.mjs` exits 0.
   - The tests whose marks you removed, alone: `pnpm exec playwright test <file> -g "<title>" --project=<engine> --repeat-each=20 --retries=0` in the three engines and `dist`. Under its mark a test never had to pass, so a wait it lacks shows only now (`completes the suggested text` pressed → without waiting for `t.listReady()`, and CI's `dist` job caught it).

   Done when all five are green and the count of marks dropped by exactly the number you list.

6. **Record it.**
   - Add a row to the table "Fixed since" of `decisions.md`: the date, the rows or issue numbers, and what changed.
   - Where the README describes the behaviour, make it say what the code now does.
   - Search `.agents/skills/` for the functions you changed and for the defect, and correct each sentence that describes the code before the fix.
   - Search the open issues for the symptom (`gh issue list --search "<words>"`) and try each match on the fix. Name those it resolves in the "Fixed since" row and in the pull request: the fix of #1480 also resolved half of #1397, which stayed open without a word.
   - A fix that changes what a correct program observes (an event that no longer fires, another default, another order) is a breaking change: give the pull request a line for the release notes.

7. **Commit the fix together with the removal of its marks**, one defect per commit, and open the pull request as `tagify-ci-and-prs` says.

## When the fix cannot reach the decided behaviour

Sometimes the code allows a correct behaviour that differs from the decided one. Backspace on the focused frame in select mode was decided as "nothing changes"; the minimal fix made it remove the value cleanly, as the `backspace` setting does in every open list. Then: keep the fix, change the test to the behaviour reached, describe the difference in the "Fixed since" row and at the top of the pull request, and ask the maintainer to confirm. The maintainer decides; the pull request makes the difference impossible to miss.

## When a marked test starts to pass and nobody fixed it

Either another change repaired it, or the test reads a between-state. Run it 40 times (`--repeat-each=40 --retries=0`): 40 passes mean it is fixed, so remove the mark and name the commit that did it; a mix of results means a timing fault in the test (`tagify-test-timing`).
