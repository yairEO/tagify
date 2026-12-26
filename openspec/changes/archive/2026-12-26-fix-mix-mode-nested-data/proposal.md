# Proposal

## Why

In mix mode, a saved tag breaks when its value is loaded again if the text of its data, or the text around it, holds the interpolators (#1646). The data of the tag is lost:

- `[[{"value":"bb","area":[[0,0],[5,5]]}]]` becomes a tag with the value `0,0],[5,5`, and JSON as text.
- `[` before a tag, `[[[{"value":"aa"}]]`, gives a tag with the value `[{"value":"aa"}`.
- With `mixTagsInterpolator: ['{{', '}}']`, which the README shows, every saved tag breaks, because its JSON ends with a `}` of its own.

## What Changes

- `parseMixTags()` finds the tags that Tagify saved by reading their JSON to its end. The rest of the text is split as before.
- The saved format stays as it is, so values that are already saved load right too.

It worked when the tests titled `#1646` pass. No mark is removed: none recorded this.

## Breaking changes

None for a correct program. Proposed line for the release notes:

- In mix mode, a saved tag whose data holds nested arrays is loaded with its data, as is one right after a `[`, and every saved tag with `mixTagsInterpolator: ['{{', '}}']`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mix-mode`: loading saved tags.

## Impact

- **Source**: `splitMixText()` (new, `src/parts/helpers.js`), used by `parseMixTags()` (`src/tagify.js`). `dist/` is rebuilt at the next release as usual.
- **Issues**: resolves #1646. #1647 stays open. #1654 was found on the way, and is not fixed here.
