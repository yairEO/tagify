# Proposal

## Why

When the user edited a tag and picked a suggestion, the tag was deleted if `transformTag` returned something (#1718). An arrow function without braces does that by accident: `tagData => tagData.value = tagData.value.toUpperCase()`.

## What Changes

- The picked suggestion replaces the edited tag, whatever `transformTag` returns. In normal and mix mode; select mode did not have the fault.
- What `transformTag` returns is ignored there too, as in every other place that calls it, and as the README says.

It worked when the test "#1718 …" passes in the three engines. No mark is removed: none recorded this.

## Release notes

`transformTag` has to change the tag data it gets. A new object that it returned was used in one place only, for a suggestion picked during an edit, and is now ignored there as well.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `suggestions-list`: a suggestion picked during an edit, with a `transformTag` that returns something.

## Impact

- **Source**: `selectOption()` in `src/parts/suggestions.js`, and the comment on `transformTag` in `src/parts/defaults.js`, which said that it returns a value. `dist/` is rebuilt at the next release as usual.
- **README**: nothing, it already says that the function should not return anything.
- **Issues**: resolves #1718.
