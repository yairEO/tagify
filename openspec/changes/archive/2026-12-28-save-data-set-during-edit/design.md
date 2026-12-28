# Design

## Cause

`editTag()` copies the data of the tag to `__originalData`. Every end of an edit built the data to save from that copy (`onEditTagBlur()`, `saveEditedTag()`, `reCheckInvalidTags()`), or put back the copy of the element that holds it (Escape, and an edit that changed nothing). `getSetTagData()` writes to the tag itself, so the copy never had what the app set meanwhile. A refusal wrote the copy over the tag's data as well.

## Decision

The tag's own data holds everything: what the app set, and the text typed so far. `getDataWithoutEdit()` takes it, and puts back the text and the internal properties from before the edit, such as the reason of a refusal, which typing overwrites. The ends of an edit read it in place of `__originalData`.

Whether an edit changed anything is now decided by the text alone. Data of the app counted as a change of the user before, so an old text that is not allowed any more, such as that of a kept duplicate, was checked and refused, and the edit could not be ended.

Escape, and an edit that changed nothing, put back the element from before the edit. That element would show the old number, so `revertEditedTag()` renders the tag again when the app set something. When it did not, the same element comes back, as before. The tag keeps its `__tagId`, by which `removeTags()` finds it for a program that holds the old element.

When the user ends the edit by going to a field in the tag, the tag stays (`swapTagElm()`). It was made to look like a newly rendered one, so a field whose number had changed since it was rendered counted as another field: it was replaced, and lost the focus. That happened to any number typed in the field before the edit too (#1793); in mix mode the next Backspace then removed the tag. Now every tag is handled as a web component was (#1771): the template is rendered for the old text and for the new one, both with the app's data, and only what differs between the two is changed (`applyDifference()`). The attributes of an ordinary tag are still all updated, since no focus depends on them. The field is the same in both, so it is not touched. A second copy of the text next to the field can change too: the children of the tag are paired by their place, when the tag has the same kinds of children, with the same classes, as both renderings. Otherwise they are updated as before.

`previousData` of the edit events stays the data from before the edit.

Rejected:

- To write into `__originalData` from `getSetTagData()`: Tagify itself uses that function to write the typed text and the validity.
- To bring `__originalData` up to date when the edit ends: `previousData` would hold the new number.
- To build on `getSavedTagData()` (the first version): it asks for the class of the edit, and an app that writes `className` got the refused text saved.
- `replaceTag()` in `revertEditedTag()` (the first version): it gives a tag without a `value` the typed text, and every tag a new `__tagId`.
- To render such a tag for the app's new data, and keep only the child that holds the clicked field (two versions, by its place and by its kind). A badge that the template prints for the new number, or an icon that the app added, made it take another child for that one: the tag lost its text, or the field the focus.
- To render such a tag without the app's new data (`getShownData()`, taken out when the maintainer asked to think again): 20 lines and one more rendering, and the field still lost the focus at the end of the next edit.
- To look for a child of the tag that is equal to the old rendering of it (three versions). Another child that happened to be equal was taken for it, and the tag could lose its text.
- To compare the data as JSON: a tag may hold what JSON refuses, such as an object that contains itself.

## Left alone

- In the text property itself (`value`, or `tagTextProp`), what the user typed still wins over what the app sets during the edit.
- A property that the app takes away during the edit comes back.
- A picked suggestion still brings its own data, and the tag's is dropped, unless `transformTag` copies it.
- A tag that is rendered again shows what its template prints. A template that always prints the same number, as the example in the issue does, shows that one after Enter, while the new one is saved.
- An object inside an object in the data, changed in place, is shared with the copy from before the edit, so Escape does not see that it changed: it is saved with the next change, but the tag is not rendered again. By reading.
- When the user goes from the text to a field in the tag, what the app set with `getSetTagData()` since the tag was rendered is saved, and shown on the tag element itself, such as a `class`. What the template prints of it *inside* the tag, such as a badge, is shown when the tag is next rendered. That is new for data that was set before the edit. A web component shows neither, as before. What the app itself wrote on the element of an ordinary tag, such as `draggable`, is lost then, as at any other end of an edit that changed the text.
- The field is still replaced, and loses the focus, when it is in one child of the tag with a second copy of the text; when `transformTag` changes what the template prints in it; or when its number has changed since it was rendered, and the template prints the text twice in a tag to which the app added a child or whose children it gave another class, or gives other children for the new text. Then the tag is updated as before this change.
- `revertEditedTag()` does not check the refused tags again, so a kept duplicate stays refused when the app gives the edited tag another `value` and the user presses Escape. Outside an edit `getSetTagData()` does not check them either. By reading.
- When the app set data during the edit, `tagify.value` is built again from the tags at its end, as after any change of a tag: what the app wrote only into `tagify.value` is lost.
- With `keepInvalidTags` and `editTags: { keepInvalid: false }`, what a listener of `invalid` sets on the refused tag is lost, as before.
- When the app swapped two children of the tag of the same kind and class, and the template prints the text twice, the wrong one is updated. By reading.

## Not verified

Safari and Firefox on a real desktop, and touch screens. The tests ran in Playwright's builds.

## Open Questions

None.
