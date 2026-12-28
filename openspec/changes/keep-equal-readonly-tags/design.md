# Design

## Cause

The browser deletes the readonly tags of a selection, and `onMixTagsInput()` puts back those that are missing. It took a tag as missing only when no tag left in the field had its `value`.

Comparing `__tagId` is not enough by itself. For a tag saved as text, `parseMixTags()` took the item of the whitelist itself as the data. Two tags `[[ro]]` then shared one object, and `createTagElem()` wrote the id of the second over that of the first: both elements ended up with the same `__tagId`.

## Decision

1. `onMixTagsInput()` compares `__tagId`, the way a tag is matched to its entry in `value` elsewhere.
2. `parseMixTags()` copies the data right before it creates the element, so that each tag has an id of its own.

The copy is shallow: nested data is still shared with the whitelist, as before. Only the properties that Tagify writes have to be apart.

Rejected:

- Copying before `transformTag` runs. With `enforceWhitelist`, a `transformTag` that changes `value` changes the item of the whitelist too, and the check that follows finds the new value. With a copy it would not, and a tag that loads today would become text (found by `/code-review`).
- Copying inside `normalizeTags()`. Its other callers already get an id for each tag, so it would change `addTags()` in every mode for nothing.

## Situations

In Chromium and Firefox, the ids of the elements and of `value` were compared after each way a tag gets into a mix-mode field: loaded as JSON, loaded as text, `addTags()` with text, with the same object twice, with an item of the whitelist and with a `prefix`, `injectAtCaret()`, `replaceTag()`, `loadOriginalValues()` and, in Chromium, a paste with `pasteAsTags`. They always agreed; only tags loaded as text shared an id, which part 2 repairs.

Then 60 random sequences of 20 keys (typing, deleting, cutting, selecting, moving, undo, redo) in each engine, on two equal readonly tags, checking after each key that both are there, once each, with ids of their own. The old code failed in 35 (Chromium), 37 (Firefox) and 34 (WebKit) of them, the new code in none.

## Recorded, not coded

- A program that calls `createTagElem(tagify.value[0])` with an entry of `value` gives that entry a new id, which its element does not have. For a readonly tag, the next typed character then adds the tag a second time. No use for such a call was found: `createTagElem()` is for new data.
- Pasting over a selection deletes the readonly tags in it, also a lone one: `injectAtCaret()` rebuilds `value` first. An older bug, seen in the three engines: #1797.

## Not verified

- Dragging a selection with one of two equal readonly tags to another place.
- Safari and Firefox on a real desktop. The tests ran in Playwright's builds.

## Open Questions

None.
