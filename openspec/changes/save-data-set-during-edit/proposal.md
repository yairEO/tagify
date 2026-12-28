# Proposal

## Why

A custom tag template can put a field of its own in a tag, for example a quantity, which the app saves with `getSetTagData()`. When the app did that while the tag was being edited, the end of the edit threw the new quantity away: the tag showed the new number, and the old one was saved (#1786).

## What Changes

- What the app sets on a tag with `getSetTagData()` while the tag is edited is kept, however the edit ends: saved, corrected after a refusal, refused and taken back, dropped with Escape, or ended because the refused tag becomes allowed.
- The text of the edit is handled as before.

It worked when the tests "#1786 …" in `tests/edit-tags.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

None in the API. Line for the release notes: "Data set on a tag with `getSetTagData()` while the tag is being edited is saved, also when the text of the edit is refused or dropped."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `validation`: a new requirement, "Data set during an edit is saved", and one sentence of "A refused tag that becomes valid keeps its data".

## Impact

- **Source**: `getDataWithoutEdit`, `getShownData`, `revertEditedTag`, `renderTag`, `replaceTag`, `swapTagElm` and `reCheckInvalidTags` in `src/tagify.js`; `onEditTagBlur`, `saveEditedTag` and `onEditTagkeydown` in `src/parts/events.js`; `selectOption` in `src/parts/suggestions.js`; `isSameData` in `src/parts/helpers.js`. `dist/` is rebuilt at the next release as usual.
- **README**: nothing. It says that `getSetTagData()` sets the data of a tag, and names no exception.
- **Issues**: resolves #1786.
