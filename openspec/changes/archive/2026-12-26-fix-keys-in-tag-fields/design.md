# Design

## Cause

Three `keydown` handlers see the same key (`tagify-internals`, "Keys"), and two of them did not ask where the focus is:

- The list's `onKeyDown` (`src/parts/suggestions.js`), on `window`, chose the highlighted suggestion on Enter wherever the focus was inside Tagify. For a focused tag or ×, `onWindowKeyDown` had already acted on the same key.
- In mix mode the tags are inside the input, so `onKeydown` (`src/parts/events.js`) gets the keys of a field inside a tag. It looks at the document's selection, which in Chromium and WebKit is beside the focused `<input>`, and takes the caret to be after a tag.

## The situations

Seen in the three engines, before and after the change, with the list open:

| Focus | Key | Before | After |
|---|---|---|---|
| a tag, normal mode | Enter | edits it and adds the suggestion | edits it |
| its ×, normal mode | Enter | removes the tag and adds the suggestion | removes the tag |
| its ×, with typed text left in the input | Enter, list open or closed | removes the tag and adds a tag | removes the tag |
| a tag, select mode | ArrowDown, Enter | chooses the suggestion and starts an edit of the replaced tag | chooses the suggestion |
| a field in a tag, normal and select mode | Enter | adds the suggestion | the field's own key |
| the same, with typed text left in the input | Tab, with `autoComplete.tabKey: false` | adds the suggestion | the focus moves on |
| the same | ArrowRight | Firefox: completes the text and takes the focus | the caret moves in the field |
| a field in a tag, mix mode, `backspace: false` or `'edit'` | Backspace, Delete | Chromium, WebKit: deletes nothing; `'edit'` starts an edit | deletes a character |
| a field in a tag, mix mode | Enter | Chromium, WebKit: a `<br>` inside the tag | the field's own key |

## Decisions

- **A focused tag or ×: `onWindowKeyDown` closes the list before it acts**, which takes the list's listener away before it gets the key. The list cannot find out by itself: after Enter on a × the focus has already moved on. Backspace on the last × does the same. In normal mode the edit opens the list again, as it does when the list was closed.
- **Enter and Space on a × share one branch.** In select mode the focus waits for the removal, as after Backspace, because the input is hidden until then.
- **Enter on a × is prevented**, as Space is. The focus moves to the input while the key is down, and the browser then put a line break after text typed there, which added that text as a tag. It did so with the list closed too.
- **In normal mode Enter always edits the focused tag**, also after the arrow keys moved the highlight of the open list. The maintainer chose this on 2026-12-26, over choosing the suggestion in that case.
- **In select mode the open list gets the key of a focused tag, and no edit starts.** There the tag stands for the field: ArrowDown opens the list from it and Enter chooses. This holds while a suggestion is highlighted; without one, or with `dropdown.position: 'manual'`, whose list takes no keys, Enter edits as before. The edit started as well, on the tag that the choice had just replaced, and with `enforceWhitelist` Backspace then no longer removed the value.
- **A tag that Enter does not edit** (`editTags: false`, a read-only tag, `editable: false` in its data) also leaves the key to the open list, as before. Nothing else would happen on that Enter, and the arrow keys move the highlight from there.
- **A field in a tag: the list ignores Enter, Tab and ArrowRight**, the three keys that choose or complete. Rejected: ignoring every key. Escape would no longer close the list.
- **The key is not prevented in such a field.** Preventing it would break a `<textarea>` in a tag, and would differ from what happens with the list closed. So Enter in an `<input>` may submit the form around it.
- **The focus is read when the key is pressed**, before the `beforeKeyDown` hook is asked, as for Backspace (#1633).
- **An edit that is open does not matter, only its text does.** A refused edit stays open after the focus left it (`editTags.keepInvalid`), and Enter in a field of another tag then replaced the edited tag with the suggestion.
- `isFieldInTag` is shared by both handlers. It uses `getTagElms()`, not `isWithinNodeTag`, for a Tagify inside a tag of another one (#1633).

## Left alone

- ArrowUp, ArrowDown, PageUp, PageDown, Home and End in a field inside a tag still move the highlight of the open list, and do nothing in the field: Home and End do not move its caret, and ArrowUp does not step an `<input type="number">`. Seen in the three engines. No issue asks for it.
- In select mode, Enter on a focused value with `editable: false` now opens a closed list, as it does for a read-only one. It did nothing.

- A key that is held: when Enter is held on the × of a select-mode value, or on the last × with typed text in the input, its repeats reach the input that took the focus, and choose a suggestion or add the text. By reading.
- In select mode the focus goes to the input when the removal ends, also when a slow `beforeRemoveTag` hook let the user move to another field meanwhile. Backspace and a click on the × do the same.
- Older faults that the reviews found on the way, all seen in the three engines and the same before this change: in a field inside a tag in mix mode, a paste goes into the text around the field and undo does nothing; in select mode Tab does not get past such a field; Enter on a tag whose refused edit is still open edits it a second time.

## Not verified

Safari and Firefox on a real desktop. The tests ran in Playwright's builds.

## Open Questions

None.
