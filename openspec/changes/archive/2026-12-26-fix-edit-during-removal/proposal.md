# Proposal

## Why

A tag that the user edits while the promise of the `beforeRemoveTag` hook is pending stays on screen after the hook agrees (#1627). After an unchanged edit it is no longer in `tagify.value`, so the user sees a tag that is not there, and in mix mode the original field holds it.

## What Changes

- Once the hook agrees, `removeTags()` removes the tag, also when an edit put another element in its place, whatever the new text.
- A tag that is still being edited when the hook agrees goes at once, without the hide transition, so that the end of the edit does not bring it back.
- A refused tag that Tagify takes back by itself after a second still stays when the user corrects it first. When the user only opens it for an edit and cancels, it now goes; it stayed on screen for good, with the default settings too.

It worked when the tests titled `#1627` in `tests/remove-tags.spec.js` pass. All but the two that guard the first sentence of the third point fail without the fix. No mark is removed.

## Breaking changes

None. For the release notes: "A tag that is edited while the `beforeRemoveTag` hook is pending is removed once the hook agrees."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `events-and-methods`: what a removal does to a tag that is edited before the hook answers.

## Impact

- **Source**: `removeTags()` and `replaceTag()` in `src/tagify.js`, `onEditTagBlur()` and `onEditTagkeydown()` in `src/parts/events.js`. `dist/` is rebuilt at the next release as usual.
- **Docs**: the row of `beforeRemoveTag` in `README.md`.
