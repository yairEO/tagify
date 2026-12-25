# Design

## Cause

`removeTags()` sets `__removed: true` in the data of each tag while it collects them, before it calls the hook, and nothing clears it when the hook rejects. In mix mode `getMixedTagsAsString()` builds the field from the tag elements and skips those marked `__removed`.

## Decision

Set `__removed` first thing in the callback of the hook's promise, before `value` and the field are updated.

Rejected: **clearing `__removed` when the hook rejects**. The field would still lack the tag while the hook waits, for example for a dialog, and stay so until another update.

Two kinds of tags stay marked before the hook is asked; without this the change would write both to the field:

- A refused tag without `keepInvalidTags`: it is taken back after a second, through the same hook. It is not in `tagify.value`, which is how it is told, so a hook that rejects must not leave it in the field for good. `onEditTagDone()` drops the mark once an edit makes the tag valid, or the corrected text would be in `tagify.value` and never in the field.
- A tag emptied while it was edited: its data already holds the empty text, so the field would get a tag without a value. With another `tagTextProp` its `value` is still there, so the field keeps the tag, with an empty text.

The other reader of `__removed`, `onMixTagsInput()`, asks whether Tagify itself removed a tag kept by `keepInvalidTags`; before the hook agrees, it has not.

## Recorded, not coded

Reviews of the pull request found these rare cases. An earlier version handled them, with more guards in the functions that edit a tag, which the check "Worth its lines" of `tagify-review` did not justify.

- A tag that is edited while the hook waits gets another element, which the removal does not find: the tag stays on screen, although the hook agreed, as on `next`. In mix mode the field used to leave such a tag out, and now holds it.
- A tag that was emptied, and that the hook kept, cannot be edited again, as on `next`.
- With `editTags.keepInvalid: false`, a refused edit leaves the `class` and `title` of the refusal in the data of the tag, and a later valid edit saves them, as on `next`.

## Open Questions

None.
