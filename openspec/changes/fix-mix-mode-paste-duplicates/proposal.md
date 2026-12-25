# Proposal

## Why

In mix mode with `pasteAsTags: true`, the tags of one paste are not compared with each other, nor with the selection the paste replaces:

- A mention repeated in one paste (`@aa @aa`) becomes two tags, although duplicates are not allowed (#1629).
- A mention pasted over the same selected tag stays text, and the tag is lost (#1630).
- When a tag in its source form (`[[bb]]`) takes the last room of `maxTags`, a mention after it is saved as its source, without `invalid`. The change `fix-mix-mode-paste-max-tags` recorded this as a known limit.

## What Changes

- The tags that the paste replaces leave `value` before the pasted text is read.
- `parseMixTags()` alone decides which pasted tags are made. A mention it refuses goes back as it was pasted.
- The text after a tag is kept when it holds `]]`. A paste dropped everything from there on; loading a value dropped the `]]`.
- `dropdown.caseSensitive` holds here too, as it does for typed tags: loading `[[aa]] [[AA]]` with it made the second one text.

It worked when the tests titled `#1629` and `#1630`, the new `#1619` one and the one about the text after a mention pass. No mark is removed: none recorded this.

## Breaking changes

A correct program can observe it. Proposed line for the release notes:

- In mix mode with `pasteAsTags: true`, a mention repeated in one paste no longer makes duplicate tags, and a mention pasted over the same selected tag becomes a tag.
- In mix mode with `dropdown.caseSensitive: true`, loaded tags that differ only in case are all kept.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mix-mode`: pasted mentions and duplicates.

## Impact

- **Source**: `onPaste` (`src/parts/events.js`), `convertPastedTextToMixTags()` and `parseMixTags()` (`src/tagify.js`). `dist/` is rebuilt at the next release as usual.
- **Issues**: resolves #1629 and #1630.
