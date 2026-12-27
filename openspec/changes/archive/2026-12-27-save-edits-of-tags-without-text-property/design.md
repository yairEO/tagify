# Design

## Cause

`editTagChangeDetected()` compares the properties that the data had before the edit. The typed text goes into the `tagTextProp` property. When the data did not have it, the text was never compared, and `onEditTagBlur()` took the edit for one without a change.

## Decision

When the data had no `tagTextProp` property, the typed text is compared with the text the tag showed, which `editTag()` notes as `__originalText`. In select mode the text of the value takes typing before an edit starts (focus by Tab, then a click on it), so there it is read from a tag rendered again from the data. For the tag of `addEmptyTag()` that is an empty text, whatever its template shows: accepting such a text saves it, as with the default `tagTextProp`.

Lines behind that check now run for the first time for such a tag, and some needed a change:

- After a refusal the data from before the edit is put back over that of the tag. That cannot take away a property the old data lacks, so the refused text stayed, and `replaceTag(tagElm)` saved it. The property is deleted first, only where the old data lacks it: deleted always, it would come back as the last one, and the field would change its text and fire `change`.
- The tag of `addEmptyTag()` has an empty `value`, which is refused as empty whatever its text is. It gets the `value` of the whitelist item that has the text as its `tagTextProp` property, so that `enforceWhitelist` saves no `value` that is not in the list and a duplicate is found, or else the text, as `normalizeTags()` does. `transformTag` runs after that and can still set another one.
- `getSavedTagData()` leaves a missing property out. With `undefined` in it, `normalizeTags()` skips the tag when an app gives `tagify.value` back to `addTags()`.
- `onEditTagDone()` counts a `value` of 0 as a text. A refused edit with `editTags.keepInvalid: false` removed such a tag.

Rejected:

- To compare with `value`: a template that shows a third property would then get that text written into the `tagTextProp` property when the user opens and leaves the edit. In select mode a click on the value is enough.
- To read the shown text from `__originalHTML`: `extend()` turns that copy into a plain object when the root of the template is a known element such as `<div>` (the cause of #1640).
- To write the text into `value`: a tag that has the property keeps its `value` on an edit, and an app may use it as an id.
- To give the data the property when the edit starts: it would be saved when another tag changes during the edit.

## Situations

Old and new code in the three engines, in normal and mix mode, and in select mode where it applies.

| Situation | Before | Now |
|---|---|---|
| Text changed, then Enter, or a click outside | dropped | saved |
| Edited twice | dropped | both saved |
| Nothing changed, or changed and changed back, or Escape | left as it was | same |
| Refused text | dropped, no event | `invalid`, the edit stays open, nothing saved |
| Refused, with `keepInvalidTags` or `editTags.keepInvalid: false` | dropped, no event | as for a tag that has the property |
| Refused, and another tag removed | nothing saved of it | same |
| A number as `value` | dropped | saved |
| Select mode: typed after Tab, then a click on the text, then the focus leaves | the tag shows the text, the field does not have it | saved |
| Text emptied | the tag is removed | same |
| A suggestion chosen during the edit | replaces the tag | same |

## Recorded, not coded

- The tag of `addEmptyTag()` gets only the `value` of the whitelist item, not its other properties. Choosing the suggestion gives all of them.
- `addEmptyTag({ name: 'Ann' })` confirmed without typing stays in view and is not saved, as before.
- Older, for any tag in mix mode: Escape removes a tag whose `value` is the number 0 (#1708).
- Older, for any tag typed by the user: with `keepInvalidTags`, a tag refused for its `value` stays refused when its text is corrected, since only the `tagTextProp` property changes. A kept tag of `addEmptyTag()` is now such a tag (#1709).
- Older, for any value in select mode: text typed before the edit starts and deleted during it comes back when the edit ends, and the next click saves it (#1707).
- With `whitelist: null`, confirming the text of `addEmptyTag()` throws in `getWhitelistItem()`. It threw before too, right after the save, in `refilter()`; the README asks for an array.
- In select mode with `enforceWhitelist`, `onEditTagInput()` undoes typing on an Android keyboard with the `value`, also when a custom template shows a third property. That text would now be saved. From reading the code, not run.
- A tag whose `tagTextProp` property is there and empty gets its `value` written into it by an edit that changes nothing, as before.

## Not verified

- Safari and Firefox on a real desktop. The tests ran in Playwright's builds.

## Open Questions

None.
