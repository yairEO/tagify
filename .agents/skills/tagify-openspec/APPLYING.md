# Handing tasks to another agent

Read before delegating the tasks of a change, or any other piece of work in this repository, to a sub-agent.

## Who gets what

- **The applier is a cheaper model.** The maintainer's choice for applying was Opus at medium effort; planning and review stay with the strongest model.
- **Hand over work whose answer is in the files**: applying a patch, writing the tests of a batch, extracting conventions from the history. Keep what rests on experience from this session; a brief good enough to transfer it is most of the work itself.
- **Parallel only across files, and one test run at a time.** Two appliers that edit the same spec file collide: batches of one area run one after the other. Appliers whose tasks run Playwright work one after the other even in separate worktrees: on 2026-12-08 two appliers each ran the suite on one machine and WebKit crashed under the load, which stopped one of them at a step it had done right. Start the second when the first reports.

## One worktree per applier

`git worktree add -b <branch> <path outside the repository> origin/next`, then `pnpm install --frozen-lockfile` in it. Make it with git and name its path in the brief: the Agent tool's own worktree option refuses on Windows, where it reads `c:\` and `C:/` as two paths. Each applier gets its own, so that no one's half-done work is another's starting state. Remove the worktree once its pull request is open; the branch stays.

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

A stalled agent sends nothing: it stays "running". When you start an agent in the background, also start a timer for twice the time its work should take, a background command that sleeps and notifies you when it ends. Then read `ListAgents`, and stop and replace an agent still running without a report. A fact checker that hung went unnoticed for 11 hours (#1601).

An applier that answers "waiting on background work" resumes by itself when that work ends: wait for its report. One stopped by the end of the session stays stopped: resume the same agent with SendMessage, so that it keeps its context, and tell it that its running commands were killed.

The Bash tool moves a command to the background after about three minutes, so a test run outlives the call that started it. The brief says: run the three engines and the bundle as separate commands, and wait until each has ended, its exit code in hand, before the next one.

## Reading the report

A report states its mistakes in the same voice as its findings.

- **Rerun the decisive command yourself**: the tests of the batch, the row checker, `git diff --stat`. Done when you have seen the green that the report claims.
- **Read the diff for what the plan forbids**: a weakened assertion, an added `test.skip`, a change outside the named files.
- **Take its contradictions seriously.** Ask every applier to list where the files contradicted the brief. On the day these skills were written, sub-agents corrected several claims of the session that briefed them, and the source proved them right on each one that was checked.

Then the orchestrating session commits and opens the pull request (`tagify-ci-and-prs`).
