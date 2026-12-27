# Proposal

## Why

In mix mode with `pasteAsTags`, text typed after a pasted mention could land before its tag (Chromium) or on a new line after it (WebKit), and was saved that way (#1723). The same happened after `addTags()` and `injectAtCaret()`. When the mention was pasted at the start of a line that has text, the typed text landed before the tag in all three engines.

## What Changes

- Text typed after a pasted mention, or after a tag that a method added, goes on right after it, wherever in the field it is.

One mark is removed, for this defect in Chromium: `tests/mix-mode.spec.js`, "addTags() adds the tag at the caret of the focused field ("start" of "hello world"), and the typing goes on after it".

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mix-mode`: where the caret is after a tag was inserted.

## Impact

- **Source**: `injectAtCaret()`, `appendMixTags()` and the new `placeCaretAfterInsert()` in `src/tagify.js`; `binding()` in `src/parts/events.js` keeps the observer. `dist/` is rebuilt at the next release as usual.
- **README**: nothing. It does not say where the caret goes.
- **Issues**: resolves #1723.
