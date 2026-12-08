# Handing tasks to another agent

Read before delegating the tasks of a change, or any other piece of work in this repository, to a sub-agent.

## Who gets what

- **The applier is a cheaper model.** The maintainer's choice for applying was Opus at medium effort; planning and review stay with the strongest model.
- **Hand over work whose answer is in the files**: applying a patch, writing the tests of a batch, extracting conventions from the history. Keep what rests on experience from this session; a brief good enough to transfer it is most of the work itself.
- **Parallel only across files, and never two test runs at once.** Two appliers that edit the same spec file collide: batches of one area run one after the other. Appliers whose tasks run Playwright work one after the other even in separate worktrees: on 2026-12-08 two appliers each ran the suite and WebKit crashed under the load, which stopped one of them at a step it had done right. The global setup now makes a second run wait for the first (`tests/support/one-run-at-a-time.js`), so two such appliers side by side only take turns: start the second when the first reports.

## One worktree per applier

`git worktree add -b <branch> <path outside the repository> origin/next`, then `pnpm install --frozen-lockfile` in it. Each applier gets its own, so that no one's half-done work is another's starting state. Remove the worktree once its pull request is open; the branch stays.

## The brief

The brief is all the applier knows. It names:

1. **The goal and the task numbers**, with the path of the change. Point to files; retyping their content into the brief makes a second copy that drifts.
2. **The skills to read first, by path** (`.agents/skills/tagify-testing/SKILL.md`, and the others the work touches). A fresh agent does not load them by itself.
3. **What is already ruled out**, so that it is not explored again.
4. **The limits**: the files it may change, and that it neither commits nor pushes.
5. **The stop rule** of `tasks.md`, repeated in one line.
6. **The report**: per task the command, its exit code and its counts; then everything that came out differently from the plan, and every claim it could not confirm.

Give it the evidence, not your conclusion: an agent handed a hypothesis returns it confirmed.

## When an applier stalls

An applier that answers "waiting on background work" has stopped; nothing is running. Resume the same agent, so that it keeps its context, and tell it to run every command in the foreground, finish the task, and report. A complete three-engine run takes about ten minutes, which is at the limit of what one background command may take: have it run the three engines and the bundle as separate commands.

## Reading the report

A report states its mistakes in the same voice as its findings.

- **Rerun the decisive command yourself**: the tests of the batch, the row checker, `git diff --stat`. Done when you have seen the green that the report claims.
- **Read the diff for what the plan forbids**: a weakened assertion, an added `test.skip`, a change outside the named files.
- **Take its contradictions seriously.** Ask every applier to list where the files contradicted the brief. On the day these skills were written, sub-agents corrected several claims of the session that briefed them, and the source proved them right on each one that was checked.

Then the orchestrating session commits and opens the pull request (`tagify-ci-and-prs`).
