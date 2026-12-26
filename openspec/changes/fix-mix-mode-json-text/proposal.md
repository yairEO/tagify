# Proposal

## Why

In mix mode, a text that holds `[[null]]`, `[[true]]` or `[["homer"]]` makes the constructor throw, so the field does not work at all (#1657). A user can type such a text, which is then loaded for others. Pasted with `pasteAsTags`, it throws too, and nothing is pasted.

Found on the way, in the function that reads these texts: with `delimiters: null`, the default in mix mode, text is split at the word "null". `[[nullable]]` is loaded as the tag `able`, and in every mode `addTags('nullable')` with that setting adds `able`. For #1657 it means that `[[null]]` would miss the data of its whitelist item.

## What Changes

- What stands between the interpolators is the data of a tag only when it is a JSON object. Any other JSON is the text of the tag, as `[[homer]]` and `[[1]]` are.
- That text is not cut at the `delimiters`: with `delimiters: ','`, `[[homer, simpson]]` lost everything after the comma.
- `delimiters: null` splits nothing, also while typing.

It worked when the tests titled `#1657`, and `with \`delimiters: null\` a value that holds the word "null" stays whole`, pass. No mark is removed: none recorded this.

## Breaking changes

None for a correct program. Proposed line for the release notes:

- In mix mode, a text with `[[null]]`, `[[true]]` or `[["homer"]]` no longer stops the field from loading: each becomes a tag with that text. With `delimiters: null`, the default in mix mode, a value that holds the word "null" is no longer split there. In mix mode with `delimiters`, `[[homer, simpson]]` no longer loses the text after the comma: it is one tag, whole, or stays text when `enforceWhitelist` does not allow it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mix-mode`: loading JSON that is no tag data.
- `settings`: `delimiters: null`.

## Impact

- **Source**: `parseMixTags()` and `normalizeTags()` in `src/tagify.js`, `onInput()` in `src/parts/events.js`. `dist/` is rebuilt at the next release as usual.
- **Issues**: resolves #1657. #1647 and #1654, in the same code, stay open.
