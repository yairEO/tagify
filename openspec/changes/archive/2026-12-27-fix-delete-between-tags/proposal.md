# Proposal

## Why

Two keys that delete text in mix mode changed more of the saved field than the user asked for.

- Chromium and WebKit: Delete between two tags added a line break to the field, and the second tag moved to a new line (#1751). The same line break came from any deletion that left nothing before a tag: Backspace, a selection, the first text of the field or of a line. Firefox adds it too, except with Delete between two tags.
- Firefox: once Delete, or a cut, took the last text after the last tag, the tag still showed but was gone from `tagify.value` and from the field (#1752).

## What Changes

- A deletion that leaves nothing before a tag adds no line break.
- Delete between two tags, or at the start of a field that starts with a tag, removes the tag after the caret. Until now Chromium and WebKit needed a second key for that, and Firefox never did it.
- Deleting the last text after a tag leaves the tag in the field.

It works when the tests "#1751 ..." and "#1752 ..." in `tests/mix-mode.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

None. Line for the release notes: "In mix mode, deleting text next to a tag no longer adds a line break or loses the tag, and Delete between two tags removes the second."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mix-mode`: deleting next to a tag.

## Impact

- **Source**: `onKeydown()`, `onMixTagsBeforeInput()`, `onInputDOMChange()` and `historyContent()` in `src/parts/events.js`, and the new `getNodeAfter()`, split from `getNodeAfterCaret()`, in `src/parts/helpers.js`. `dist/` is rebuilt at the next release as usual.
- **README**: no change, it does not describe this.
- **Issues**: resolves #1751 and #1752.
