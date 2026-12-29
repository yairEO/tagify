---
name: tagify-openspec
description: OpenSpec changes in Tagify - how a change is planned, written for a cheaper model to apply, and archived. Use when planning work as a change, writing or editing `tasks.md`, handing tasks to another agent, or archiving a change.
---

Work in this repository is planned as an OpenSpec **change** by the strongest model, applied task by task by an **applier** (a cheaper model that follows instructions and does not design), and archived when done. The split only works when the plan holds every decision, so the plan is where the thinking happens.

Two worked examples show the artifacts: `openspec/changes/archive/2026-12-11-fix-browser-differences/` (a small fix change, with its patches in `reference/`) and `openspec/changes/archive/2026-12-05-overhaul-test-suite/` (a large one, with batches).

## Planning a fix change

1. **Scope it to one cause.** A change fixes one root cause, or one family of marks that share one, and becomes one pull request. Collect its marks as step 1 of `tagify-fix-known-defect` says. Done when every mark is listed by file and title, and none of them belongs to another open change.
2. **Prove the fix before you plan it.** Diagnose, write the fix in a scratch worktree, and run the marked tests against it in the three engines. Save it as `reference/<name>.patch`. The applier applies a proven patch; a task that says "find out why and fix it" hands the design to the model least able to do it. Done when `git apply --check` accepts the patch on `origin/next` and the marked tests pass with it.
3. **Write the artifacts.** What a fix change must say beyond the template:
   - `proposal.md`: the issue numbers and the marks it removes, and whether a correct program can observe the difference (then it is a breaking change, with its line for the release notes).
   - `design.md`: the cause, with file and function; the decision and the alternatives it rejected; a section "Not verified" for everything you believe and did not check; every answer of the maintainer, and "Open Questions", empty or holding only what the maintainer chose to leave open.
   - the spec delta: the intended behaviour as scenarios, agreeing with `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`.
   - `tasks.md`: by the rules of the next section.

   Done when `openspec validate <name>` exits 0.
4. **Have it checked by agents that did not write it.** One checks every fact (paths, functions, line numbers, titles, commands, counts) against the code and the patches. Then a cheaper model applies `tasks.md` literally in a throwaway worktree and lists every place where it had to guess. On their first plans the two found 21 wrong facts and 33 such places, with every patch right. Done when both lists are worked into the plan, and a ticked task in `tasks.md` names who checked and what they found. A session that plans a change and also applies it has the diff reviewed before it runs `test:fix` and opens the pull request, with the checks and the brief of `tagify-review`. The review comes first because its fixes change `src/`, and a proof covers only the code it ran on: #1598 had to run `test:fix` twice. The change for #1567 skipped the review, and the review of its pull request found the hole still open.

## Tasks an applier can follow

- **Open with the rules.** `tasks.md` starts with "Rules for whoever applies these tasks": where commands run, the files that may change (by name), and the stop rule.
- **The stop rule**: when a command fails or a verification does not hold, the applier stops, leaves the working tree as it is, and reports the task number, the command and its complete output. An applier without it improvises, and an improvised fix is one nobody planned.
- **One action per task, ending on `Verify:`** with something observable: an exit code, a count, a line of output quoted exactly.
- **The first task checks the starting state**: the branch, a clean tree, and that the patch still applies. Check what stays true when more plan commits land on top: `git diff --name-only origin/next HEAD` lists only the change folder (the subject of the last commit does not).
- **Say which red is expected.** Applying a fix makes its marked tests fail with `Expected to fail, but passed.`; the task names those tests, tells the applier to delete their marks, and calls any other failure a stop.
- **One command at a time, unpiped**: a pipe replaces the exit code the task asks about. A test run writes to a file outside the worktree (`> ../<change>-<task>.txt`), and the Verify counts lines in it with `grep -c`. A Verify that expects no match says that `grep -c` prints `0` and then exits 1.
- **The rules say when to tick**: as soon as the task's Verify holds. Every later `git status` check then expects `tasks.md` among the modified files.
- **`(maintainer)` marks a task that needs the human**: a check in a real desktop browser, a release-notes line, a decision. The answers to the open questions are task 0.1, before anything is applied, when an answer can change a patch. Committing, opening the pull request, reading its CI run and archiving belong to the session that orchestrates (`tagify-ci-and-prs`), never to the applier: they are no tasks in `tasks.md`, which is archived before they are done.
- **Make batches independent** where the work allows it, so that a stop in one leaves the others doable.

## Applying

Before you hand tasks to another agent, read [APPLYING.md](APPLYING.md).

Record what happened in `tasks.md` as it happened. A task done another way is ticked with a note (what was done, the date). A task that was dropped loses its checkbox and says who dropped it and when: a tick means "done", and the archive is the record.

## Archiving

The archive is a commit of the change's own pull request, made before its first push: every later push to a pull request that changes `src/` runs all tests again, also one with only plan files (6 minutes on #1808). Only a change with an open question or `(maintainer)` task is archived later, once it is answered and before the merge. What is known only after the push, such as the CI result, goes in the pull request, not in `tasks.md`. When a later commit in that pull request changes the design, it corrects the archived files. A later commit that changes the behaviour, there or in another pull request, corrects the requirement in `openspec/specs/`.

1. **Check that it is complete.** Done when `openspec list` shows the change as complete and every `(maintainer)` task is ticked or recorded as dropped. Ask the maintainer about an open one before the merge.
2. **Look for what the repository still uses.** A change folder can hold living things: a script, a record that later work updates. Search for the change's path outside its folder. A script inside it finds the repository root from the nearest `package.json`, never from a count of parent folders: archiving moves the folder one level down. Done when each such file would still work from `openspec/changes/archive/<date>-<name>/`.
3. **Archive.** `openspec archive <name> -y` moves the folder and merges its spec deltas into `openspec/specs/`. A spec it creates holds "TBD" under "Purpose", which `openspec validate` accepts: write there one sentence on what the spec covers, as the other specs have it.
4. **Repair the pointers.** Replace the old path in the open changes, in `AGENTS.md` and in `.agents/skills/`. Done when a search for the old path finds it only inside archived folders, and `openspec validate --all` exits 0.
5. **Commit the archive by itself**, with nothing but the moves, the specs and the pointers: a reviewer reads moves differently from changes.
