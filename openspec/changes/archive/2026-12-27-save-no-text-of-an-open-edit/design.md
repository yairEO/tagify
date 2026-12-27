# Design

## Cause

`onEditTagInput()` writes the typed text into the data object of the tag element. When the edit starts, `editTag()` gives the element a new object, so `tagify.value` keeps the old one. But everything that rebuilds `value` from the elements (`updateValueByDOMTags()`, `onMixTagsInput()`) puts the live object in it, and a refusal does that itself (#1624). From then on each typed character changes `value`. Escape puts the old element back, and `value` keeps the object of the dropped one. In mix mode the field is built from the elements, so it got the typed text as well.

In WebKit the caret stays in the text of the refused edit while the tag itself has the focus, and Enter types a line break at the caret.

## Decision

`getSavedTagData()` gives the data of a tag as it is saved: for a tag being edited, a copy with the text from before the edit. The three places that read the elements to save them use it, and so does `getTagIndexByValue()`, so that `removeTags(text)` finds a tag by the value it has in `tagify.value`. It asks for both the class of an edited tag and `__originalData`: `replaceTag(tagElm)`, which the README describes as the way to exit an edit, copies the data onto the new element, and the class may come from the `class` of a saved tag. Only the text (`tagTextProp`) is put back: other data that a program sets during the edit is saved, as before.

`onWindowKeyDown()` prevents the key where Enter starts an edit. The focus is on a tag there, so the browser has nothing else to do with it.

Rejected:

- To rebuild `value` on Escape: until then a change of another tag would still save the refused text, and a submit would send it.
- To save `__originalData` as a whole: data that a program sets while the edit is open would be missing until the edit ends, and mix mode would write a tag that is being removed, since `__removed` is not in it.
- To let `onEditTagInput()` write elsewhere: `edit:input`, `transformTag` and `reCheckInvalidTags()` read the typed text from the data of the tag.

## Situations

Old and new code in the three engines, normal and mix mode, after a refused edit.

| Situation | Before | Now |
|---|---|---|
| More text typed, then Escape | `value` keeps the dropped text | the old text |
| More text typed, another tag removed | `value` and the field hold the typed text | the old text |
| The same, then Escape | `value` and the field keep the dropped text | the old text |
| `replaceTag(tagElm)` during an edit | saves the typed text | same |
| `removeTags('Ann')` after a refusal and more typing | finds no tag, `value` holds the typed text | removes the tag |
| Enter on the focused tag (`a11y.focusableTags`), then Escape | WebKit: `value` holds the text and line breaks | the old text |
| A letter typed while the tag itself has the focus | WebKit: goes into the text, and into `value` | goes into the text, not into `value` |

## Recorded, not coded

- `__isValid`, which typing also writes, still goes into the entry of `tagify.value`. The original field leaves it out.
- A tag whose text was emptied, and whose removal the `beforeRemoveTag` hook refused, keeps its old text in `tagify.value` when another tag changes, while the field of mix mode leaves the tag out. Before, neither held it, unless `tagTextProp` is another property than `value`: then both held the tag without its text. What such a tag should do is #1628.

## Not verified

- Safari and Firefox on a real desktop. The tests ran in Playwright's builds.

## Open Questions

None.
