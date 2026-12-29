# Design

## Context

Tagify is plain JavaScript: a constructor function with `Tagify.prototype = {...}`, parts mixed in at run time, and about a hundred JSDoc tags in 5,300 lines. The README is its API reference. Three ways to get types were weighed with the maintainer on 2026-12-06: declarations written by hand, declarations generated from JSDoc, and a rewrite of `src/` in TypeScript. The maintainer chose the first.

## Decisions

### 1. Hand-written declarations, beside the source

`tsc --allowJs --declaration` infers little from a prototype object and run-time mixins: the result would be mostly `any`. A rewrite touches every source file while the known defects are being fixed. Declarations by hand cost one file and no change of behaviour.

They live in `src/`, not `dist/`: `dist/` is build output that only a release rebuilds, and `/src` is already published. `package.json` points at `src/tagify.d.ts`, so no build step copies anything and a pull request can be checked without a build.

### 2. Only what the README documents; the code wins a disagreement

Decided by the maintainer on 2026-12-06. The prototype has about 80 methods, many internal. Declaring only the documented ones keeps the contract small; a TypeScript user who calls an undocumented member must cast. Where the README and the code disagree, the type is what the code does today, also when that is a known defect with a decided fix: the fix then changes the type in its own pull request. `readme-differences.md` lists the cases.

For a documented method, the parameters are the ones the code really takes when the extra ones are of use to a caller (`editTag()` without an argument, `removeAllTags({ withoutChangeEvent })`, `getTagElms(...classNames)`); parameters that only Tagify itself passes are left out (`setReadonly`'s second, `isTagDuplicate`'s third).

### 3. One declaration file for both module formats: `export =`

The UMD bundle (`require`) exports the class itself; the ES bundle (`import`) has it as the default export. `export = Tagify` describes the first exactly, and TypeScript gives an ES importer the class as the default import, which is what the ES bundle gives. The types live in `declare namespace Tagify`, merged with the class, so `import type { TagData } from '@yaireo/tagify'` works. `export as namespace Tagify` makes the class a global for a page that loads Tagify with a `<script>` tag.

Rejected: a second file `tagify.d.mts` with `export default`. It would repeat every exported type, and `tests/types/` shows the single file resolves in all three ways of loading.

The React declarations are an ES module (`export default`), as `react.tagify.js` is; they import the class with `import Tagify = require('./tagify')`.

What `export =` costs, measured with TypeScript 5.4.5 against a copy of the package in a `node_modules` folder: `import Tagify from '@yaireo/tagify'` needs `esModuleInterop` or `allowSyntheticDefaultImports`. Every configuration with `moduleResolution: bundler` has the second by default, and so has Node's resolution. With the old `moduleResolution: node` (node10) and neither option, the compiler refuses the default import and names the option to turn on (TS1259); `import Tagify = require(...)` and `import * as Tagify` compile there. For a CommonJS project that refusal is right, because the default import would be `undefined` at run time. For a project that bundles ES modules with that old configuration it is one option to set, which the README says. Serving that case without an option needs the second declaration file that was rejected above.

### 4. `T`, the data of a tag, is a type parameter that is never inferred

`Tagify<T extends Tagify.TagData = Tagify.TagData>` lets a project type its own tag properties. The constructor takes `Settings<NoInfer<T>>`: without `NoInfer`, TypeScript infers `T` from the `whitelist` given to the constructor, and a later `addTags()` with any other shape is refused. `NoInfer` needs TypeScript 5.4, which becomes the minimum; the type tests were compiled with 5.4.5 and 7.0.2.

`TagData` has an index signature (`[property: string]: any`): the README adds free properties to tags everywhere (`color`, `email`, `code`).

The React component takes `TagsProps<NoInfer<T>>` for the same reason: without it `<Tags whitelist={[{ value, email }]}>` narrowed `T`, and `tagify.addTags([{ value }])` in a listener was refused (found by the validation pass).

`Tagify<Person>` is not assignable to `Tagify`: `T` is both given out (`value`) and taken in (`validate`, the listeners), so TypeScript treats it as invariant. A function that takes any instance is written with a type parameter, and a listener that is shared with an instance of `Tagify<Person>` is typed `TagifyEvent<'add', Person>`. Making the function-typed settings bivariant to allow the assignment was weighed and left out: it hides a real difference for a rare convenience.

### 5. What depends on the mode is typed without a mode parameter

Three things differ per mode: what `originalInputValueFormat` gets, what `addTags()` returns, and the `detail` of "remove" and "input". A second type parameter for the mode was rejected as too heavy to maintain by hand.

- `originalInputValueFormat?: (value: T[] & T) => string`. It gets the array of tags, and in mix mode one tag at a time. Typed as both, a function written for either mode compiles and its parameter is typed. Tried and rejected: a union of two settings types by `mode` (TypeScript does not pick the member when `mode` is left out and the settings sit in an optional position, such as the `settings` prop of the React component: the parameter becomes an implicit `any`); a parameter of `T[] | T` or `any` (the README's own example then fails under `strict`).
- `addTags()` returns `HTMLElement[] | HTMLCollection | HTMLElement`, as the code does.
- The `detail` of "remove", "invalid" and "input" has optional members, each documented with the case that gives it.

### 6. `detail.event` is typed as a copy

`EventDispatcher.trigger` hands listeners a plain copy of the browser's event (decision 36 of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`). `EventCopy<E>` keeps the values of the event and leaves its methods out: `e.detail.event.preventDefault()` throws `TypeError: Illegal invocation`, so it does not compile. The hooks get the browser's own event and are typed so.

### 7. Release notes

"Tagify now ships its own TypeScript declarations (TypeScript 5.4 or later), for what the README documents. If your project uses a community `@types` package for Tagify, remove it."

## Risks / Trade-offs

- **The declarations can drift from the code.** Nothing checks a hand-written parameter or return type against the JavaScript: `tsc` cannot be asked, because `src/tagify.d.ts` sits beside `src/tagify.js` and takes its place for the compiler. What is checked: `tests/types/defaults.ts` fails when a default, a class name, a hook, a template or a text is added to `src/parts/` or renamed there without the declarations following; `tests/types/usage.ts` fails when a documented call stops compiling; the test `every member that the type declarations declare exists on an instance` (`tests/api.spec.js`) fails when a declared member is renamed or removed in the source. A new method or event, and a changed parameter, need a human: the line added to `AGENTS.md` says so.
- **A wrong type breaks a user's build**, where a wrong README line breaks nothing. A change to the declarations deserves the care of a change of behaviour.
- **Strictness of the README scope.** Members many users know are not declared because the README does not document them: `getInputValue()` for one (`DOM.input` and the `classNames` setting were documented and declared on 2026-12-29, as the maintainer chose). `readme-differences.md` lists them; documenting one in the README is the way to add it.

## Not verified

- The React wrapper was not run: React is not installed in this repository. Its declarations follow a reading of `src/react.tagify.js`; the type test compiles the README's example against `@types/react` 19.
- A community package `@types/yaireo__tagify` exists on npm (looked up on 2026-12-29). Its types were not compared with these.
- TypeScript versions between 5.4.5 and 7.0.2 were not tried, nor any older than 5.4.
- `moduleResolution: node10` was tried with TypeScript 5.4.5 only, by hand (decision 3): TypeScript 7 no longer has it, so no file of `tests/types/` covers it.
- The new test of `tests/api.spec.js` was not run against the built bundle locally (the build rewrites `dist/`); the CI job `dist` runs it.

## Open Questions

None that block. For the maintainer, in `readme-differences.md`: whether the README should be corrected for its part A, and which of the undocumented members of part C should be documented and declared.
