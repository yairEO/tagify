# Tasks

Planned and applied in one session on 2026-12-06, by the session that wrote the plan: the work was reading `src/` against the README, which is the planning itself, so nothing was handed to an applier. Each task records what was done.

## 1. Find the documented API and its real types

- [x] 1.1 List what `README.md` documents: the settings table, the methods table, the events table, the hooks, the templates, the React props, and every member an example uses (`value`, `whitelist`, `settings`, `DOM`, `state`, `TEXTS`, `suggestedListItems`, `userInput`, `getCleanValue`, `getAttributes`).
- [x] 1.2 Read each of them in `src/` for its parameters, its return value and, for an event, every `trigger()` call. Differences are in `readme-differences.md`.
- [x] 1.3 Run in Chromium what was only read and is not pinned by a test: the return values of `addTags`, `addMixTags`, `removeTags`, `dropdown.hide` and `dropdown.selectAll`, `detail.clipboardData` of "paste", `detail.event.preventDefault()`, and `originalInputValueFormat` in mix mode. A temporary spec file, deleted afterwards.

## 2. Write the declarations

- [x] 2.1 `src/tagify.d.ts`. Verify: `pnpm run test:types` exits 0.
- [x] 2.2 `src/react.tagify.d.ts`. Verify: `tests/types/react.tsx` compiles.
- [x] 2.3 `package.json`: `types`, the `types` condition of the four entries of the class, the script `test:types`, the dev dependencies `typescript` and `@types/react`.

## 3. Type tests

- [x] 3.1 `tests/types/usage.ts`: the README's examples in its order, and one `@ts-expect-error` line per kind of mistake. `react.tsx`: the README's React example.
- [x] 3.2 `tests/types/defaults.ts`: the names of `src/parts/defaults.js`, `templates.js` and `texts.js` against the declarations. Verify: a key added to `defaults.js` makes the compile fail (tried with `brandNewSetting`, then reverted).
- [x] 3.3 `node-esm.mts`, `node-cjs.cts` and `global.ts`, each with its `tsconfig`. Verify: all three configurations compile with TypeScript 7.0.2 and with 5.4.5.
- [x] 3.4 The CI job `types` in `.github/workflows/tests.yml`.

## 4. Documentation

- [x] 4.1 `README.md`: the section "TypeScript" under "Installation", and its line in the table of contents.
- [x] 4.2 `AGENTS.md`: the README rule also names `src/tagify.d.ts`. `.agents/skills/tagify-testing/SKILL.md`: a row for `pnpm run test:types`.

## 5. For the maintainer

- [ ] 5.1 (maintainer) Read `readme-differences.md`: decide whether the README is corrected for part A, and which members of part C are documented and declared.
- [ ] 5.2 (maintainer) Confirm the release-notes line (`design.md`, decision 7).
- [ ] 5.3 (maintainer) Look up whether a community `@types` package for Tagify exists on npm, and have it deprecated once a release ships these declarations.
