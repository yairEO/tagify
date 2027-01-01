# Proposal

## Why

In mix mode, load a field whose value starts with a tag, type a letter, delete it and leave the field: `change` fires, although the text is what it was. The same happens where a tag starts a line or follows another tag, and where the text before a tag is deleted and typed again. This is the first limit that the change `save-no-extra-line-break` (#1870) recorded.

## What Changes

- In mix mode, `change` no longer fires when the text differs only by zero-width spaces (`\u200B`) from what it was at the load or at the last `change`. The maintainer chose this (2027-01-01).
- What is saved stays as it is.

It works when the new tests "text that is typed and deleted again in a field where a tag ..." and "text before a tag that is deleted and typed again ..." in `tests/mix-mode.spec.js` pass in the three engines. No mark is removed: none recorded this, and no open issue describes it.

## Breaking changes

Line for the release notes: "In mixed-content mode, `change` no longer fires when only zero-width spaces (`\u200B`) were added or removed, as Tagify itself does before some tags."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mix-mode`: a new requirement, for zero-width spaces and `change`.

## Impact

- **Source**: `triggerChangeEvent()` in `src/parts/events.js`. `dist/` is rebuilt at the next release as usual.
- **README**: no change: it does not mention the zero-width space in the saved text.
