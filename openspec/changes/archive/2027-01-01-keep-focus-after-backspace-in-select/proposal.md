# Proposal

## Why

In select mode, Tab into a field that has a value, and then Backspace, removes the value, but nothing has the focus afterwards: what the user types next goes nowhere. In WebKit the same Backspace could also go back a page, so two tests skipped it. Reported by Massi-X in pull request #1410, which was written for v4.

## What Changes

- After Backspace in the open list removed a select-mode value, the input has the focus, as it already has after a click on the ×.
- The same after a click on the edge of the field and Backspace. The focus stayed on `<tags>` there, where typing does nothing either.

It works when the test "Backspace with the list open, after reaching the value with Tab, ..." passes in the three engines. No mark is removed: none recorded this.

## Breaking changes

None.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `select-mode`: where the focus is after Backspace removed the value.

## Impact

- **Source**: the Backspace case of `onKeyDown` in `src/parts/suggestions.js`. `dist/` is rebuilt at the next release as usual.
