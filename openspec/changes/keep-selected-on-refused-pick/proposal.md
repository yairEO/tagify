# Proposal

## Why

In select mode with the default settings, a picked suggestion that is refused (by the blacklist, `pattern` or `validate`) replaces the selected value. The form then submits a value that the field itself marks as not allowed, and the good one is lost.

## What Changes

- The selected value stays when the user picks a refused suggestion, and `invalid` fires, as for text typed over the value (#1624).

No mark is removed: none recorded this.

## Breaking changes

A correct program can observe it. Line for the release notes:

- In select mode, a refused suggestion that the user picks no longer replaces the selected value, also with `createInvalidTags: true`: `invalid` fires without `tag` and `index`, and no `add` and `change` fire.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `select-mode`: what a refused suggestion does to the selected value.

## Impact

- **Source**: `addTags` in `src/tagify.js`; `isAllowed` moves to `src/parts/helpers.js`. `dist/` is rebuilt at the next release.
- **README**: the row of `createInvalidTags`.
