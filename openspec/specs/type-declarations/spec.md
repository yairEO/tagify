# type-declarations Specification

## Purpose

Defines what the type declarations shipped with Tagify cover, how a TypeScript project resolves them, and how they are kept in step with the source. Added by the change `add-typescript-declarations`.

## Requirements

### Requirement: The package ships type declarations for the documented API
The package SHALL ship type declarations, written by hand in `src/tagify.d.ts` and `src/react.tagify.d.ts`, for what `README.md` documents: the constructor, the settings, the methods, the events and their `detail`, the hooks, the templates, and the props of the React component. Where `README.md` and the code disagree, the declarations SHALL describe what the code does.

#### Scenario: A documented call compiles
- **WHEN** a TypeScript project writes `new Tagify(input, { whitelist: ['a'] }).addTags('b')`
- **THEN** it compiles without a declaration of its own

#### Scenario: A wrong call is refused
- **WHEN** a TypeScript project passes a setting that does not exist, listens to an event that does not exist, or calls a method with an argument of the wrong type
- **THEN** the compiler reports an error at that place

#### Scenario: A project without TypeScript
- **WHEN** a project loads Tagify with a `<script>` tag, `import` or `require`, and does not use TypeScript
- **THEN** it runs exactly as before: no file it loads has changed

### Requirement: The declarations resolve in every documented way of loading Tagify
The declarations SHALL be found, with no setting in the user's project, for `import Tagify from '@yaireo/tagify'` through a bundler, for an ES module and for a CommonJS module resolved as Node resolves them, for the file paths `package.json` exports for the class, for `@yaireo/tagify/react`, and as the global `Tagify` of a page that loads the script.

#### Scenario: The three configurations compile
- **WHEN** `pnpm run test:types` runs
- **THEN** `tests/types/` compiles under the three configurations (`tsconfig.json`, `tsconfig.node.json`, `tsconfig.global.json`) and the command exits 0

### Requirement: The type of a tag's data is the user's to give
The class SHALL take the type of a tag's data as a type parameter that defaults to `Tagify.TagData` and is not inferred from the settings.

#### Scenario: Tags with properties of their own
- **WHEN** a project writes `new Tagify<Person>(input, settings)`, with `Person` extending `Tagify.TagData`
- **THEN** `tagify.value`, the `data` of the events and the arguments of `transformTag` and `validate` are typed as `Person`

#### Scenario: A whitelist does not narrow the tags
- **WHEN** a project writes `new Tagify(input, { whitelist: [{ value: 'a', id: 1 }] })` and later `tagify.addTags([{ value: 'b', color: 'red' }])`
- **THEN** both compile

### Requirement: The declarations follow the defaults of the source
The type tests SHALL fail to compile when a setting with a default, a class name, a hook, a template or a text exists in `src/parts/` and not in the declarations, or the other way round for class names, hooks, templates and texts.

#### Scenario: A new default without its type
- **WHEN** a key is added to `src/parts/defaults.js` and not to `Tagify.Settings`
- **THEN** `pnpm run test:types` fails, and the error names the key

### Requirement: The declared members exist in the source
The test suite SHALL fail when `src/tagify.d.ts` declares a member of the class, or of its `dropdown`, that an instance of Tagify does not have.

#### Scenario: A method is renamed in the source
- **WHEN** a method that the declarations declare is renamed or removed in `src/tagify.js`
- **THEN** the test `every member that the type declarations declare exists on an instance` of `tests/api.spec.js` fails, and its message names the member
