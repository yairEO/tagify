# Tagify, for agents

## Always

- **`next` is the working branch.** Branch from `origin/next`, and open pull requests with `--base next` (the default branch is `master`). The maintainer reviews and merges; your work ends at an open pull request with its CI result reported.
- **Edit `src/`.** `dist/`, `index.html` and `docs/examples/dist/` are build output that only a release rebuilds. `pnpm run test:dist` rewrites them: restore with `git restore dist index.html docs/examples/dist`.
- **A behaviour that looks wrong is probably known.** Some tests carry a **mark**, `test.fail(condition, 'what goes wrong today')`, for a defect the maintainer has confirmed; other oddities are decided as intended. Look for the mark in `tests/` and for the decision in `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md` before changing it.
- **The README is the API reference.** A change of behaviour or of a default changes `README.md` in the same pull request, and a change of a documented setting, method, event or hook changes its type in `src/tagify.d.ts` too.
- **Change the least that does the job.** Every change of behaviour is reviewed by one person; a fix that also tidies is read twice. When the intended behaviour is not written down, ask the maintainer.
- **Plans are OpenSpec changes** in `openspec/changes/`, written before the work and archived in the same pull request.

## Skills

Read the skill before the work it names. Each is `.agents/skills/<name>/SKILL.md`.

| Before you… | Read |
|---|---|
| write, change, rename or run a test | `tagify-testing` |
| chase a flaky test, or act in a test right after a tag, a suggestion or the list changed | `tagify-test-timing` |
| handle a result that differs per browser or operating system, or a failure that appears only on CI | `tagify-browser-differences` |
| fix a bug or an issue in `src/` | `tagify-fix-known-defect` |
| read or change code in `src/` | `tagify-internals` |
| review a change to `src/`, or brief a review agent | `tagify-review` |
| commit, open a pull request, or read a CI run (a green one included) | `tagify-ci-and-prs` |
| plan work as an OpenSpec change, write its tasks, hand them to another agent, or archive it | `tagify-openspec` |
| write a skill or edit this file | `writing-for-agents` |
