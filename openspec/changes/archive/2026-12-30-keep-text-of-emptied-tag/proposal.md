# Proposal

## Why

When the user deletes the whole text of a tag while editing it, Tagify removes the tag, and asks the `beforeRemoveTag` hook first. When the hook rejects ("Cancel" in a dialog), the tag stayed on screen without a text while the form still submitted its old value. In normal and mix mode it could not be edited again, and in mix mode the next update dropped it from the field (#1628).

## What Changes

- Such a tag gets the text, and the data, from before the edit back before the hook is asked. A tag that the hook keeps looks as after Escape and can be edited again, also while a slow hook has not answered.
- The hook gets the old text. The README's own example asked "Remove ?" for such a tag, and now asks "Remove Ann?".
- When the tag is removed, with or without a hook, it shows its old text during the hide transition, and `remove` has the old text.

It works when the tests "#1628 ..." in `tests/remove-tags.spec.js` pass in the three engines. No mark is removed: none recorded this.

## Breaking changes

Line for the release notes: "When the user empties a tag while editing it, the `beforeRemoveTag` hook and the `remove` event get the text the tag had before the edit. It was an empty string."

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `events-and-methods`: a new requirement, for a tag emptied by an edit.
- `mix-mode`: "A tag stays in the field until its removal is agreed" left such a tag out of the field whatever the hook answered.

## Impact

- **Source**: `src/tagify.js`, one line in `onEditTagDone()`, and a comment in `removeTags()`; `src/parts/events.js`, the focus state in `onEditTagBlur()`; a comment in `src/parts/suggestions.js`. `dist/` is rebuilt at the next release as usual.
- **README**: the row of `beforeRemoveTag`.
- **Issues**: resolves #1628.
