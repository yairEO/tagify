# Proposal

## Why

In mix mode with `pasteAsTags: true`, pasted mentions ignore `maxTags` (#1619):

- A mention pasted into a field that already holds `maxTags` tags becomes a tag.
- When one paste holds more mentions than `maxTags`, those beyond it are put in the field in the source form of a tag, `[[{"value":"bb","prefix":"@"}]]`, which the user sees and the field saves.

## What Changes

- A paste counts the tags in the field, except the selected ones that it replaces.
- A mention beyond the limit stays as it was pasted, and fires `invalid` with the reason "number of tags exceeded".
- The README says so at `pasteAsTags` and `invalid`.

It worked when the tests titled `#1619` pass. No mark is removed: none recorded this.

## Breaking changes

A correct program can observe it. Proposed line for the release notes:

- In mix mode with `pasteAsTags: true`, pasted mentions respect `maxTags`: those beyond it stay text, and each fires `invalid`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mix-mode`: a paste and `maxTags`.

## Impact

- **Source**: `onPaste` (`src/parts/events.js`), `convertPastedTextToMixTags()` and `parseMixTags()` (`src/tagify.js`). `dist/` is rebuilt at the next release as usual.
- **Issues**: resolves #1619.
