---
name: tagify-review
description: Reviewing a change to Tagify's `src/` - the checks a reviewer applies to the diff, and the brief that hands them to a review agent. Use before a pull request that changes `src/` opens, when writing the brief of a review agent, or when asked to review such a change.
---

A **review** is done by an agent that did not write the change, from the diff and this skill (`tagify-openspec`, planning step 4). The author has the most context pressure and the strongest belief in the design; the reviewer has neither, which is why the checks live here and not in the author's head.

## The blind outline

A reviewer of a diff checks the lines in front of it, and rarely sees that another design needs few of them: on #1800 the review found nothing worth cutting in 43 lines that 6 could replace. So before the review of a fix, another agent outlines the fix without having seen yours. Its brief holds only the issue (`gh issue view <n> --json body`; without one, the title, the assertions and the mark's reason of the test), a worktree at the merge base, the path of `.agents/skills/tagify-internals/SKILL.md`, and this question: "What is the smallest change to `src/` that fixes this issue? Try first to remove a call or a line. Name the lines to change, about how many it adds, and the cases it leaves out. Edit nothing."

Done when your fix is no bigger than the outline, or you switched to the smaller design, or `design.md` says what the outline gets wrong or which cases your extra lines are for. Those cases then pass "Worth its lines" below.

## The brief

The brief is all the reviewer knows. It names:

1. The worktree and the diff: `git diff $(git merge-base origin/next HEAD) -- src tests`. From the merge base: only what the branch changed, also after `next` moved on, with what is not committed yet. A new file shows after `git add -N src tests`.
2. The intent: the issue number (`gh issue view <n> --json body`), and the change's `design.md` when there is one.
3. This skill and `.agents/skills/tagify-internals/SKILL.md`, by path.
4. The limits: read-only; reading, `node -e` snippets and read-only git. No Playwright run while another may use the machine.
5. The report, below.

Give it the code, not your conclusion: a reviewer handed the design's reasoning tends to confirm it.

## The checks

Apply every check to every changed function. Each names the bug that taught it.

- **Focus and caret.** Tagify never takes the focus or the caret from an element outside it. Every new selection or caret change sits behind the check `setRangeAtStartEnd` makes (`DOM.scope.contains(DOM.scope.getRootNode().activeElement)`) or goes through it. The case to try: a listener of `add` that focuses another field. A selection after a typed delimiter pulled the focus back (#1562).
- **Settings in every form.** A setting is read as `applySettings` leaves it, not as the README shows it: `delimiters` is a RegExp, the string itself when it is not a valid RegExp (`'+'`), or `null`. Matching a pattern against `'+'` made `new Tagify()` throw on a field with a value (#1562). The same for `whitelist` of strings or objects, `trim: false`, and a `pattern` attribute.
- **Three modes.** Each changed path is tried in normal, select and mix mode (`tagify-internals`, "The three modes"): they keep tags in other places, and select mode replaces the selected value once the new one has an element to show.
- **The user keeps typing.** After a change to what the input holds, follow the next keys: does text left in the input join the next value? A refused value put back with the caret after it turned `red,blue,` into the tag `redblue` (#1562).
- **Calls in a row.** What the changed code saves for later (`state.selection`, a guard in `state`, a kept element) is read by the next call, after the user may have acted. Try the call twice, with the user acting in between: a second `addTags()` after the caret moved went next to the first tag, because the caret the first insert saved won over the caret of the moment (#1601).
- **What listeners see.** Events fired inside the changed code (`add`, `invalid`, `remove`, `change`, `dropdown:*`), `validate` and `transformTag` may observe a state in between. Hooks may answer late (`beforeKeyDown`, `beforePaste`, `beforeRemoveTag`), after the focus moved or the key already acted.
- **Callers.** Every caller of a changed function, found by search, still gets what it relied on; a fix of shared code is in the shared function, not in one caller.
- **Code that never ran.** When the change switches on a path that was dead, every line behind it runs for the first time, also the lines the diff leaves alone: review them as new code, in each mode and in integrated mix mode. Restoring persisted data had been off since 4.31.4, and the three defects the review of #1596 found were all behind it, one in a line the diff did not touch.
- **Untrusted data.** A change that reaches templates, attributes or `innerHTML` keeps tag data and whitelist items escaped (`tagify-internals`, "Text into HTML").
- **Worth its lines.** For every branch the change adds, name the use that needs it: an issue, a README line, or code an app would plausibly write. A branch without one is a finding, and its fix is to delete it. Your own findings meet the same bar: where the rare case only does what it did before the change, report it as "record, do not code". **A price per case:** an extra case, one that no issue, README line, decision or mark asks for and that worked no better before the change, may add about 10 lines to `src/`, comments included and counted together wherever they are. One that needs more is left out, and the pull request names it with what the user sees then. On #1811, 30 of 66 lines served one such case, a dialog that answers `beforeRemoveTag` late. A case that loses or wrongly saves the user's text is never one of those to leave out: fix it, or ask the maintainer. The comparison of the `value` prop grew from 4 lines to 25 on such cases, and the maintainer had it cut to 6 (#1616).
- **Tests that can fail.** Each new test goes red on the code before the fix, or with the fix taken out (`tagify-testing`, step 4). A test that passes either way pins nothing new: say which.

## The report

For each finding: `file:line`, the input or situation, and the wrong result, marked **verified** (by reading or a snippet) or **suspected**. Every check gets a finding or the word "none", and "Worth its lines" also gets the added lines of the basic fix and of each extra case. Under 500 words, no summary of the change.

The review is complete when every check has an answer for every changed function. The author then fixes each verified finding, except those to record, with a test that goes red without the fix, and records the review in the change's `tasks.md`.
