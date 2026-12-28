# Proposal

## Why

In mix mode, after the text of a tag was edited and changed, Ctrl+Z in the field took away text typed before the tag, and redo then brought back the `@k` that the tag had replaced. That `@k` was saved (#1764).

## What Changes

- Undo stops at an edit that changed a tag. Text typed after the edit can be undone as before, and so can text typed before the user opened a tag and left it without a change.

No mark is removed: the suite had none for this.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `undo-and-redo`: undo and redo after the edit of a tag.

## Impact

- **Source**: `replaceTag()` in `src/tagify.js`. `dist/` is rebuilt at the next release as usual.
- **README**: nothing.
- **Issues**: resolves #1764.
