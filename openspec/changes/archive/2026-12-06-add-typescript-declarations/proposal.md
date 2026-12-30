# Proposal

## Why

Tagify ships no type declarations: `package.json` has no `types` entry and the repository holds no `.d.ts` file. A project that uses TypeScript gets `any` for the class, and no editor can tell a user which arguments a method takes, which settings exist or what an event carries. The maintainer asked on 2026-12-06 for TypeScript support that leaves projects without TypeScript untouched.

## What Changes

- `src/tagify.d.ts` and `src/react.tagify.d.ts`, written by hand, declare the public API: the constructor, the settings, the methods, the events with their `detail`, the hooks, the templates, and the props of the React component.
- `package.json` points TypeScript at them: a top-level `types`, and a `types` condition in the four `exports` entries of the class. The React entries need none: their target is `src/react.tagify.js`, and TypeScript finds the `.d.ts` beside it.
- `tests/types/` holds files that are compiled and never run. They use the API as the README documents it, and mark with `@ts-expect-error` the calls that must be refused. `pnpm run test:types` compiles them in three configurations (a bundler, Node's resolution for an ES module and for a CommonJS module, and a `<script>` tag with the global `Tagify`). A new CI job, `types`, runs it.
- `README.md` gets the section "TypeScript"; `AGENTS.md` and the skill `tagify-testing` each get one line.

Scope, decided by the maintainer on 2026-12-06: **only what `README.md` documents is declared, and where the README and the code disagree the declarations follow the code.** Every such case is listed in `readme-differences.md`.

Nothing in `src/*.js` changes, and `dist/` is not rebuilt: the declarations are separate files that a browser and Node never load.

**Can a correct program observe the difference?** A JavaScript program cannot. A TypeScript project that declared the module itself, or that uses a community `@types` package, now gets these declarations first, and may see compile errors where they are stricter. This needs a line in the release notes (`design.md`, decision 7).

## Capabilities

### New Capabilities

- `type-declarations`: what the shipped declarations cover, how they are resolved, and how they are kept in step with the source.

### Modified Capabilities

- `continuous-integration`: one more job, `types`.

## Impact

- New files: `src/tagify.d.ts`, `src/react.tagify.d.ts`, `tests/types/*`.
- Changed: `package.json` (`types`, `exports`, the script `test:types`, the dev dependencies `typescript` and `@types/react`), `pnpm-lock.yaml`, `.github/workflows/tests.yml`, `README.md`, `AGENTS.md`, `.agents/skills/tagify-testing/SKILL.md`.
- The published package grows by the two declaration files (`/src` is already in `files`).
