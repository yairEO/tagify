# Design

## Cause

`onEditTagBlur` validates twice: the text alone, then, after `transformTag`, the whole tag. For the whole tag `validateTag()` reads `value` when there is one, so with `tagTextProp` it checks `1` instead of the refused `Annz`, and passes. The second result decides that no `invalid` fires; the first is still in `__isValid`, so `editTagToggleValidity()` removes the tag from the value.

`reCheckInvalidTags()` has the same fault: it finds a kept refused edit valid by its `value`, and then replaces its data by `{ value }`, without the text.

In select mode a refused edit that stays open (`editTags.keepInvalid`) is read again by `onFocusBlur`, which adds its text as a new value. With `createInvalidTags: true` that makes a refused tag, which takes the place of the selected one. The same happens right after a choice, when the text of the value has the focus but is not in edit mode.

## Decisions

- **Both the `value` and the text are checked** (`validateEditedTag`). The fix the issue tried checks the text only; an edit whose `value`, set by `transformTag`, is a duplicate would then be saved.
- **`validate` gets the whole tag in both checks.** The text alone, as the issue's fix passes it, breaks an app that reads another property. While the user types it still gets the text alone, as before.
- **The last result is written to `__isValid`**, so a first one that no longer holds cannot drop the tag.
- **While a refused edit stays open, the element holds the data from before it.** Typing writes the text into that data, and `updateValueByDOMTags()` and mix mode save what they find there. Before this change the same tag was dropped with `tagTextProp`; keeping it without this would submit the refused text.
- **The focus coming back to an edit that a refusal left open sets `state.editing` again.** Editing another tag had cleared it, so the corrected text was never validated or saved.
- **A refused edit that is kept stores its data in `__preInvalidData`**, which `reCheckInvalidTags()` already looked for and nothing stored. Only such a tag has its text checked again: one refused when it was added is still judged by its `value`.
- **In select mode `onEditTagBlur` brings the value back**, and `onFocusBlur` tells `addTags()` to make no refused tag of a text typed over the value (`keepSelected`). Both are needed: the second is the text typed right after a choice. The value is rendered again from its data with `replaceTag()`, without `edit:*` events, without taking the focus, and before `invalid` fires, so that a listener can remove it or move the focus. A value that was refused itself has nothing to go back to, so its edit stays open.

Rejected: having `validateTag()` check the text of every tag. Adding a tag has only ever checked its `value`, and a `pattern` for values would refuse the names.

## Answers of the maintainer (2026-12-25)

Both were recommended to the maintainer, who then asked for the fix:

1. In select mode the selected item stays when its edited text is refused, with the default settings too, as decided for #1589.
2. A custom `validate` keeps getting the whole tag.

## Known gaps, not changed

- In select mode with the default `createInvalidTags: true`, a refused suggestion that is **picked** still takes the place of the selected value, and is submitted.
- With `keepInvalidTags`, a duplicate refused when it was **added** keeps only its `value` when it becomes valid: its text and other properties are lost (#1642).
- A `transformTag` that decorates the text (`@Bob`) has the decorated text checked against the whitelist, as it has for the `value` without `tagTextProp`.
- `pattern` is not checked in mix mode, as before.
- In mix mode, Enter in a tag whose edit is refused also puts a line break into its text, and correcting that edit later can save extra spaces (`Annzz  y`). The same without `tagTextProp`, in Chromium only (#1641).
- In select mode in Chromium, Escape after typing over the value logs an error of `replaceChild`, and saves the typed text when it is allowed (#1639). A refused text no longer replaces the value there.

## Review (2026-12-25)

`/code-review`, `tagify-review` and the ponytail review, the last two by agents that did not write the change. All found faults in the first versions, fixed with a test each:

- a tag refused when it was added had its text checked too, and could stay refused for good;
- the refused text of an edit left open was submitted once another tag was edited;
- in select mode a value that was refused itself could not be corrected any more, or left the field empty;
- in select mode with `a11y.focusableTags` the refusal took the focus back from the next field;
- a kept tag refused twice in a row was lost;
- an edit left open could not be finished after another tag was edited (older than this change).

The author read the fixes of these once more, and found that a refused text in the tag of `addEmptyTag()` would save an empty value. Fixed in `updateValueByDOMTags()`, with a test.

An agent that did not write the change reviewed the last fixes after the pull request opened, and ran them in Chromium. Fixed, with a test each: an `invalid` listener that removes the selected value made the refused edit throw; after Tab a select field still counted as focused; a kept refused tag lost its own `class` and `title`.

Another such agent reviewed those three fixes on 2026-12-26, in Chromium. Fixed, with a test each: a listener of `invalid` that emptied a select field and focused it left a field that did not know it had the focus; a listener that called `removeTags()` had no effect; and a second refusal in a row still lost the `class` and `title`. For the first two the selected value now comes back before `invalid` fires. Older, not changed: after a select edit that is accepted or unchanged, Tab leaves the field counting as focused (#1649).

Two more such reviews read the fixes of those. They found that the restored `class` and `title` replaced what `transformTag` had set, that a tag refused when it was added lost its own, and two tests that did not always fail without the fix. All are corrected.

Not changed: with a custom `tag` template whose root is a `<div>` or `<span>`, `extend()` turns the element saved for Escape into a plain object, so Escape cannot bring the tag back (#1640). A refused edit in select mode does not use that element.

## Not verified

Desktop browsers: everything ran in the builds Playwright ships.

## Open Questions

None.
