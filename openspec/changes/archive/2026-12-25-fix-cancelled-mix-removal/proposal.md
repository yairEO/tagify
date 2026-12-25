# Proposal

## Why

In mix mode, a tag whose removal the `beforeRemoveTag` hook rejects stays on screen and in `tagify.value`, but the next update writes the original field without it, so the saved text loses the tag. The same happens while the hook has not answered yet. Found in the review of the fix of #1563; no issue records it.

## What Changes

- `removeTags()` (`src/tagify.js`) marks the tags `__removed` once the hook agrees, not before it is asked. Two kinds of tags are still marked before, so that the field holds what it did: a refused tag without `keepInvalidTags`, until an edit makes it valid, and a tag emptied while it was edited.

It worked when the two tests "in mix mode, … stays in the field while the hook waits, and after it rejected" of `tests/remove-tags.spec.js` pass; both fail without the fix. Two more guard the exceptions; the one of the refused tag fails without the fix too, because the tag stayed out of the field after a valid edit. No mark is removed.

## Breaking changes

None. The data that the hook gets no longer holds the internal property `__removed`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mix-mode`: what the field holds while a removal waits for the hook, and after it is cancelled.

## Impact

- **Source**: `removeTags()` and `onEditTagDone()` in `src/tagify.js`. `dist/` is rebuilt at the next release as usual.
