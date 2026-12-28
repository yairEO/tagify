# Design

## Cause

`editTag()` copies the data of the tag to `__originalData`. Every end of an edit built the data to save from that copy (`onEditTagBlur()`, `saveEditedTag()`, `reCheckInvalidTags()`), or put back the copy of the element that holds it (Escape, and an edit that changed nothing). `getSetTagData()` writes to the tag itself, so the copy never had what the app set meanwhile. A refusal wrote the copy over the tag's data as well.

## Decision

The tag's own data holds everything: what the app set, and the text typed so far. `getDataWithoutEdit()` takes it, and puts back the text and the internal properties from before the edit, such as the reason of a refusal, which typing overwrites. The ends of an edit read it in place of `__originalData`.

Whether an edit changed anything is now decided by the text alone. Data of the app counted as a change of the user before, so an old text that is not allowed any more, such as that of a kept duplicate, was checked and refused, and the edit could not be ended.

Escape, and an edit that changed nothing, put back the element from before the edit. That element would show the old number, so `revertEditedTag()` renders the tag again when the app set something. When it did not, the same element comes back, as before. The tag keeps its `__tagId`, by which `removeTags()` finds it for a program that holds the old element.

When the user ends the edit by going to a field in the tag, the tag stays (`swapTagElm()`) and is made to look like a newly rendered one. With the new number in its data the template prints another field, and the one the user just clicked would be replaced and lose the focus. So the tag is rendered for the new text and the app's data from before the edit (`getShownData()`): on screen, only the text changes, as before. The app shows its own data in the tag itself, as it does outside an edit, since `getSetTagData()` never renders a tag.

`previousData` of the edit events stays the data from before the edit.

Rejected:

- To write into `__originalData` from `getSetTagData()`: Tagify itself uses that function to write the typed text and the validity.
- To bring `__originalData` up to date when the edit ends: `previousData` would hold the new number.
- To build on `getSavedTagData()` (the first version): it asks for the class of the edit, and an app that writes `className` got the refused text saved.
- `replaceTag()` in `revertEditedTag()` (the first version): it gives a tag without a `value` the typed text, and every tag a new `__tagId`.
- To render such a tag for the app's new data too, and keep only the child that holds the clicked field (two versions, by its place and by its kind). A badge that the template prints for the new number, or an icon that the app added, made it take another child for that one: the tag lost its text, or the field the focus.
- To compare the data as JSON: a tag may hold what JSON refuses, such as an object that contains itself.

## Left alone

- In the text property itself (`value`, or `tagTextProp`), what the user typed still wins over what the app sets during the edit.
- A property that the app takes away during the edit comes back.
- A picked suggestion still brings its own data, and the tag's is dropped, unless `transformTag` copies it.
- A tag that is rendered again shows what its template prints. A template that always prints the same number, as the example in the issue does, shows that one after Enter, while the new one is saved.
- An object inside an object in the data is shared with the copy from before the edit, so Escape does not see that it changed: it is saved with the next change, but the tag is not rendered again. By reading.
- When the user goes from the text to a field in the tag, what the app set during the edit, such as a `class`, is saved, and shown when the tag is next rendered. After the next edit that ends by going to that field, it is rendered with the number, replaced, and loses the focus. The same happens without this change to a number typed there before the first edit. Older, seen in the three engines: #1793.
- `revertEditedTag()` does not check the refused tags again, so a kept duplicate stays refused when the app gives the edited tag another `value` and the user presses Escape. Outside an edit `getSetTagData()` does not check them either. By reading.
- When the app set data during the edit, `tagify.value` is built again from the tags at its end, as after any change of a tag: what the app wrote only into `tagify.value` is lost.
- When both the app, during the edit, and `transformTag`, at its end, set the same property, and the user goes to a field in the tag, the tag shows the old one until it is next rendered. The value of `transformTag` is saved.
- With `keepInvalidTags` and `editTags: { keepInvalid: false }`, what a listener of `invalid` sets on the refused tag is lost, as before.
- `isSameData()` does not end on two different copies of data that holds itself. By reading.

## Not verified

Safari and Firefox on a real desktop, and touch screens. The tests ran in Playwright's builds.

## Open Questions

None.
