# Proposal

## Why

In select mode, Tab into a field that holds `apple`, and then Backspace, asks the `beforeRemoveTag` hook. When the hook refuses, the value stays, but the browser has deleted a letter of it: leaving the field saves `appl`, a value that nobody chose (#1865).

## What Changes

- When the hook refuses, Backspace leaves the value as it is.
- A letter that the user typed in the value since is still deleted, as before, so that a typo can be corrected.

It works when the tests "#1865 when a `beforeRemoveTag` hook refuses the removal, ..." pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

None. An app whose `beforeKeyDown` hook refuses this Backspace sees one difference: the browser no longer deletes a letter of the value then.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `select-mode`: what Backspace does when the hook refuses.

## Impact

- **Source**: `onKeyDown` in `src/parts/suggestions.js`. `dist/` is rebuilt at the next release as usual.
