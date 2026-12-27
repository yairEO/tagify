# Design

## Cause

#1724: the listeners that hold the keys back (#880) are bound by `editTag()`. A click on the value starts that edit; Tab does not, and the text is editable all the time.

#1697: the end of an edit puts another element in the place of the tag, inside the `blur` of its text. The field that is about to get the focus is in the old element. Two more things took the focus or the caret from such a field, also with no edit before: a click on it started an edit of the value (so did a double-click in normal mode, or a click with `editTags: 1`), and the list, when it opened as the field got the focus, put the caret in the text of the value.

## Decision

#1724: `isTextLocked()`, which made the text of a value with `editable: false` or `readonly: true` not editable (#1711, #1722), is also true with `enforceWhitelist`. The browser then keeps out every kind of input, with no listener. `onWindowKeyDown()` lets that text stand for the tag, as a × does, so Backspace and Delete remove the value. It closes the list first, or the list would remove the value a second time.

#1697: `swapTagElm()` is now the one place where the end of an edit puts the new element in the field, for a changed text and for an unchanged one. When the focus went to an element inside the tag, it keeps the old element, puts a new text in it, which has none of the listeners of the edit, and lets `updateElement()` change only what the template now gives differently. That function does the same for a refused tag that becomes valid (#1715, #1716).

It does so only for a tag that was allowed before the edit. A refused tag is taken back by a timer after a second, and `removeTags()` tells a corrected one by its new element: with the same element the correction would be removed (found by `tagify-review`). A refused tag then behaves as before, also in where the focus goes.

In mix mode the browser's undo steps from before the edit belong to the old text. The observer of the input stops them when the old tag goes (#1731); with a tag that stays, `swapTagElm()` does it.

Rejected:

- To start the edit as soon as the text gets the focus: then the click that follows a press would find an edit open, and `click` would not fire.
- To hold the keys back with a listener on the field: it needs one for keys, one for a paste, and one that undoes text from an Android keyboard.
- To drop the edit with `enforceWhitelist`, since nothing can be typed in it. It would remove the code of #880, but the × would show, `edit:keydown` would not fire, and `editTag()` called by an app would do something else.
- To replace the tag and focus the same field in the new one: what the field held, the app's listeners on it, and the first click on a button would be lost.
- To keep the edit open until the focus leaves the tag: the tag would be replaced then, and with it what was typed in the field.

## Recorded, not coded

- When the template changes the element that holds the field, for example because it prints the text of the value a second time next to it, or when the app changed an attribute of the field during the edit, that element is replaced and the field loses the focus, as before. With `a11y.focusableTags` the tag then gets it, as before.
- The same happens to a `contenteditable` element whose content the user changed: after an edit that changed the text, the tag is rendered again without that content, as before.
- In mix mode, undo after an edit that changed the text of the tag still reaches the browser, whether the tag was replaced or stayed. Seen by reading, the same before.
- A field inside a tag that was refused before the edit loses the focus when the edit ends, as before.
- After Tab with the list open, Backspace used to ask the `beforeKeyDown` hook and follow the `backspace` setting. Now it removes the value, as it already did after a click (#880) and as the README says.
- Backspace on an enforced value gives the focus to the input when the `beforeRemoveTag` hook answers, also when the user went on to another field meanwhile. The × and Backspace after a click do the same. Giving it only when nothing has the focus was tried: it leaves no focus after a dialog whose button answers the hook.
- With `enforceWhitelist`, Backspace and Delete also remove a value with `editable: false` when the list is closed, as they already did with the list open and right after a choice. One with `readonly: true` stays.
- A field locked with `setReadonly(true)` after its creation: a click on an enforced value can focus its text, and then Space and the arrow keys do not scroll the page, as with `editable: false`.
- A custom `tag` template that writes `contenteditable="true"` itself can still be typed in after Tab with `enforceWhitelist`, as with `editable: false`. The typed text goes away when the focus leaves, as before.
- `enforceWhitelist` changed on `tagify.settings` takes effect in the text of the value once it is rendered again.
- A click on a button inside the tag of a select-mode value, or of any tag with `editTags: 1`, starts an edit, as it always did when no edit was open.
- With `enforceWhitelist`, the mouse pointer over the empty part of the field is the default one, as with `editable: false`; over the text it is still the text cursor.

- A custom template of mix mode without `contenteditable="false"` on the tag: a double-click next to the text starts no edit any more. The default template and the one in the README have it.

## Not verified

- Safari and Firefox on a real desktop, and keyboards of phones. Safari gives a clicked button no focus, so in normal mode the first click on a button in the edited tag may still be lost there, as before. The tests ran in Playwright's builds.

## Open Questions

None.
