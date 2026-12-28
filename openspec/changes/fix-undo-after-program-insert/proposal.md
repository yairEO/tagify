# Proposal

## Why

In mix mode, when a program inserts text with `document.execCommand('insertText')` right after a tag was made (an emoji button), Ctrl+Z went back further than that text: it took away text typed before the tag, and redo then brought back the `@k` that the tag had replaced. That `@k` was saved (#1781).

## What Changes

- Undo takes back the inserted text and stops at the tag, as it does for text the user typed there. Redo gives the inserted text back.

No mark is removed: the suite had none for this. A correct program sees no difference.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `undo-and-redo`: text that a program inserts after Tagify's own change.

## Impact

- **Source**: `onInput()`, `onBeforeInput()` and `onInputDOMChange()` in `src/parts/events.js`, and `update()`, `removeTags()` and `loadOriginalValues()` in `src/tagify.js`. `dist/` is rebuilt at the next release as usual.
- **README**: nothing.
- **Issues**: resolves #1781.
