# Proposal

## Why

In mix mode, Ctrl+Z after typing behind a tag that ends the field did nothing in Chromium and Safari, or added an empty line there, and redo then put the text on that new line (#1731). And `injectAtCaret()` lost the last tag or text of a `<div>` that holds a tag (#1732).

## What Changes

- Undo and redo of text typed at the end of a mix field work in the three engines, as they did in Firefox. That includes text typed over a selection that reached the end, and text typed on a new line.
- In mix mode, undo gives back text that was typed and deleted again right after Tagify changed the input. Until now it did nothing, except in Chromium at the end of the field.
- `injectAtCaret()` keeps the whole content of a `<div>` that holds a tag. The original field then says what the page shows, and the text typed next goes on after it.

One mark is removed, on a test for both redo keys: `tests/mix-mode.spec.js`, "undo, and redo with {key}, of text typed after a tag change only that text".

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `undo-and-redo`: undo at the end of a mix field, and of text that was typed and deleted again.
- `mix-mode`: what `injectAtCaret()` does with a `<div>` around a tag.

## Impact

- **Source**: `onInput()`, `onBeforeInput()` and `onInputDOMChange()` in `src/parts/events.js`, `placeCaretAfterInsert()` and `parseMixTags()` in `src/tagify.js`. `dist/` is rebuilt at the next release as usual.
- **README**: nothing. It says that `injectAtCaret()` injects the node, which is now so.
- **Issues**: resolves #1731 and #1732.
