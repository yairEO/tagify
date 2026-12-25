# Proposal

## Why

In Firefox, inside a shadow root, Enter and Tab do not end the edit of a tag: the tag shows the new text, but the old value stays saved until the focus leaves the tag (#1620). For the same reason Escape does not leave the field when a `beforeKeyDown` hook answers later.

## What Changes

- Both places read the target of the key while the event is being handled, and blur that element later.

It worked when the new tests "#1620 …" in `tests/edit-tags.spec.js` and `tests/keyboard.spec.js` pass in Firefox. No mark is removed: none recorded this.

## Breaking changes

None. Outside a shadow root nothing changes. In Chromium and WebKit one thing does: when the focus moved to another field in the same shadow root before the key acts (a late `beforeKeyDown` hook for Escape, an `edit:keydown` listener that focuses the field for Enter and Tab), the key no longer takes the focus from that field.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `keyboard-and-focus`: the keys that end an edit or leave the field do so inside a shadow root too.

## Impact

- **Source**: `onKeydown` and `onEditTagkeydown` in `src/parts/events.js`. `dist/` is rebuilt at the next release as usual.
- **README**: no change; it does not describe this.
- **Issues**: resolves #1620.
