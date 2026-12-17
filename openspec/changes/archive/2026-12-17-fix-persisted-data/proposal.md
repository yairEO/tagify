# Proposal

## Why

A Tagify field with an `id` setting saves its tags and its whitelist in `localStorage`, and the README promises they come back when the page is loaded again (#885). Since 4.31.4 they never do. The fix of #1374 changed `==` into `===` in `getPersistedData` (`src/parts/persist.js`), which compares the stored version, the string `"1"`, with the number `1`. The same comparison makes `getPersistedData()` return `undefined` for any key. `clearPersistedData()` builds its key with a doubled slash and removes nothing.

Six marks (`test.fail`) record it. They are defects 23 and 24 of `openspec/changes/archive/2026-12-05-overhaul-test-suite/decisions.md`:

- `tests/original-field.spec.js`, "with an \`id\` setting":
  - "the value is restored when Tagify is created again"
  - "the whitelist is restored when Tagify is created again"
  - "getPersistedData() reads what setPersistedData() saved"
  - "clearPersistedData() removes what was saved"
  - "clearPersistedData() with a key removes only that entry"
- `tests/recipes.spec.js`: "README: Persisted data, a field with the same \`id\` gets back the whitelist and the tags"

Restoring has been off for two years, so turning it back on raised four questions. The maintainer took the four recommendations on 2026-12-17 (`design.md`).

## What Changes

One patch, `reference/01-restore-persisted-data.patch`, changes `src/parts/persist.js`:

- **Restoring works again.** The stored version is compared as a string.
- **The version becomes 2.** What another version saved is removed when Tagify is created, before anything is read.
- **An emptied field is saved too.** The empty value `""` is written, so the old tags do not come back.
- **A browser that refuses `localStorage` no longer stops Tagify.** Tagify then remembers nothing. Today a field with an `id` throws while it is created there.
- **`clearPersistedData()` builds its key correctly.**

The same patch removes the six marks, adds 11 tests and changes one assertion: the version saved is `"2"`. It also updates the README section "Persisted data". `reference/02-records.patch` adds the row to "Fixed since" of `decisions.md`. `reference/03-review-findings.patch` fixes what the review found (`design.md`, sections 2 and 6), with 3 more tests: after `clearPersistedData()` the version is written again, a first creation removes nothing, and integrated mix mode no longer throws while restoring. `reference/04-version-as-text.patch` keeps the version as text and writes it only with a save.

We will know it worked when the six marks are gone, the 14 added tests pass (11 of them fail today), and the rest of the suite passes in the three engines and against the bundle. 25 marks are left on `next` today; 19 will remain.

## Breaking changes

A correct program can observe it. It ships in v5, and the lines for the release notes are in `design.md`:

- A field with an `id` gets its tags and whitelist back on the next visit.
- What Tagify 4 saved is removed, including keys written with `setPersistedData()`.

## Capabilities

### New Capabilities

- `persisted-data`: what a field with an `id` saves and restores, and the three methods.

### Modified Capabilities

None.

## Impact

- **Source**: `src/parts/persist.js`, and in `src/tagify.js` the reading of the saved value in `loadOriginalValues`. `dist/` is rebuilt at the next release as usual.
- **README**: the section "Persisted data".
- **Issues**: no open issue. #885 is closed; it asked for the feature, and this restores it.
