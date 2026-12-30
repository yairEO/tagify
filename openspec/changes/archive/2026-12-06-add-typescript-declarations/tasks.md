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

## 5. Validation pass (2026-12-06, asked for by the maintainer after pull request #1539 was opened)

- [x] 5.1 Compare with what `tsc --allowJs --declaration` infers from `src/tagify.js`: the names and the number of parameters of the prototype's methods. Its types are `any` and `Object`, as `design.md` expected. No difference found.
- [x] 5.2 Record in Chromium, in normal, select and mix mode, the keys and kinds of the `detail` of every event and of the arguments of every hook, and the return value of every declared method (a temporary spec file, deleted afterwards). No type was wrong. Two comments were: `removeTags(…, silent)` can fire "remove" (with `keepInvalidTags`), and the "remove" without `data` belongs to a refused tag that was kept, not to one Tagify removes by itself. Both corrected in `src/tagify.d.ts`; `readme-differences.md` row 14 corrected.
- [x] 5.3 Compile a consumer under old configurations with TypeScript 5.4.5 (`moduleResolution: node10`, with and without `esModuleInterop` and `allowSyntheticDefaultImports`) and under a Vite-like one (`verbatimModuleSyntax`, `isolatedModules`). Result in `design.md`, decision 3; one sentence added to the README for the configuration that needs an option.
- [x] 5.4 The React component narrowed `T` from its `whitelist`: `TagsProps<NoInfer<T>>`, with cases in `tests/types/react.tsx`.
- [x] 5.5 A test of the suite that ties the declared names to the source: `every member that the type declarations declare exists on an instance` (`tests/api.spec.js`). Verify: it passes in the three engines, and fails when a member of the declarations is renamed (tried with `destroyAll`, then reverted).

## 5b. Rebase onto `next` (2026-12-29)

- [x] Compare the declarations with the README and the source of `next` at `fcd9fdf6`. Differences and what was run are at the top of `readme-differences.md`. Verify: `pnpm run test:types`, and the three configurations with TypeScript 5.4.5.

## 6. Left for the maintainer

Not done when the change was archived, on 2026-12-06, at the maintainer's request. They need no code and are listed in the description of pull request #1539.

- (maintainer) Read `readme-differences.md`: decide whether the README is corrected for part A, and which members of part C are documented and declared.
  Decided on 2026-12-29: `DOM.input` and `classNames` are documented and declared in this pull request. The rest of parts A and C stays as it is.
- (maintainer) Confirm the release-notes line (`design.md`, decision 7).
- (maintainer) A community package exists on npm, `@types/yaireo__tagify` (4.27.0, looked up on 2026-12-29): have it deprecated once a release ships these declarations.
