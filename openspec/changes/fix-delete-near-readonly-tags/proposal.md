# Proposal

## Why

In mix mode, Delete right after a tag deleted nothing when a readonly tag was near: later in the text, or when the tag itself was the last one and readonly (#1690). The caret jumped to before the readonly tag, so the next typed text landed there too.

## What Changes

- Delete deletes the character after the caret, wherever the readonly tags are, and the caret stays in its place.
- Delete right before a readonly tag does nothing. The browser deleted the tag and Tagify put a new one in its place; in a shadow root, in Chromium and WebKit, the tag was lost.

It works when the tests "#1690 ..." in `tests/mix-mode.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

None. Line for the release notes: "In mix mode, Delete near a readonly tag deletes the character after the caret."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mix-mode`: Delete near a readonly tag.

## Impact

- **Source**: the Delete case of `onKeydown()` in `src/parts/events.js`, and the new `getNodeAfterCaret()` in `src/parts/helpers.js`. `dist/` is rebuilt at the next release as usual.
- **README**: no change, it does not describe this.
- **Issues**: resolves #1690.
