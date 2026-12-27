# Proposal

## Why

In mix mode, Ctrl+Z after typing the first text in an empty field did nothing, in any browser (#1739). After several pieces of text, undo stopped at the first one, or took all of it and redo then put it on a second line.

## What Changes

- Undo takes back the first text typed in a field that was empty when Tagify was created, and redo gives it back in the same place, without an extra line.

No mark is removed: the suite had none for this.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `undo-and-redo`: undo and redo of the first text in an empty mix field.

## Impact

- **Source**: `onBeforeInput()` in `src/parts/events.js`. `dist/` is rebuilt at the next release as usual.
- **README**: nothing.
- **Issues**: resolves #1739.
