# Proposal

## Why

In mix mode in Chrome on Android, Backspace on the character right after a tag removed the character and the tag as well (#1692), without a `remove` event. With `backspace: 'edit'` the tag was opened for editing.

## What Changes

In Chrome on Android:

- Backspace on the character after a tag deletes that character only.
- Backspace right after a tag, on a keyboard that reports its keys, removes the tag only. It also deleted the character before the tag, or removed the next tag too.
- `backspace: false` also holds right after a tag. It removed the tag. The exception is a keyboard that does not report its keys, when Chrome deletes the tag by itself: see `design.md`.
- A tag that Tagify removes because Chrome did not fires one `remove` and leaves `tagify.value` at once. It fired none until the next change. The `beforeRemoveTag` hook is asked first.

No mark is removed: none recorded this. Nothing changes in other browsers.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mix-mode`: Backspace in Chrome on Android.

## Impact

- **Source**: `onKeydown()`, `onBeforeInput()` and `onMixTagsInput()` in `src/parts/events.js`. `dist/` is rebuilt at the next release as usual.
- **README**: nothing.
- **Issues**: resolves #1692.
