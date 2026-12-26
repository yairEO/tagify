# Design

## Cause

In mix mode the tags are inside Tagify's input, so its listeners also get the events of a field inside a tag. `onPaste` prevented every paste and put the text at the document's selection, which is beside a focused `<input>`. `onBeforeInput` cancels an undo while the content of the input is as Tagify left it, and that content does not show what is typed in a form field.

## The situations

Seen in the three engines with real keys, before and after the change:

| Situation | Before | After |
|---|---|---|
| paste in an `<input>` or `<textarea>` in a tag | the text goes into the tag next to the field and is not saved (Chromium, WebKit), or to the text (Firefox) | the field holds it |
| the same, the form field is `readonly` | the same | nothing is pasted |
| the same, after `setReadonly(true)` or with `userInput: false` | nothing is pasted, although typing works | the field holds it |
| `12` typed in the field, undo, redo | nothing, unless the user had typed text since Tagify's last change | undone, redone |
| text typed, a suggestion chosen, `12` typed in the field of its tag, undo several times | nothing | `12` is undone, the text stays |
| the same, the focus back in the text, undo | nothing | `12` is undone (Chromium, WebKit: one history for the page) or nothing (Firefox) |
| text typed, a suggestion chosen, a checkbox in its tag clicked, undo | the text typed before the tag is deleted | nothing |
| paste, undo and redo in a `contenteditable` element in a tag | pastes plain text; typed text can be undone, a paste cannot | the same |
| paste on a focused tag or × | the text goes to the input | the same |
| paste on a focused checkbox or `<select>` in a tag | the text goes to the input | nothing (Chromium, WebKit), or as before (Firefox) |

## Decisions

- **The target of the event decides, not the focus.** `beforeinput` goes to the element whose step the browser is about to undo. In Chromium and WebKit, Ctrl+Z in the field of a tag has the input as its target once the field has nothing left to undo, so the older steps of the text are still cancelled.
- **`onInput` does not note the content of the input after an event of such a field.** Noted there, a change of the text by Tagify would count as the browser's, and undo would replay older steps in the wrong place.
- **Only `<input>`, `<textarea>` and `<select>`.** A `contenteditable` element shares the undo steps of the input, and its text is part of the content that `onBeforeInput` compares. Left to the browser, a paste there would bring its formatting with it.
- **One check for the three handlers.** A checkbox and a `<select>` need it for `onInput`. With it, a paste while one of them has the focus does nothing in Chromium and WebKit, as outside mix mode, where it went to the text before.

## Left alone

- A paste in a web component inside a tag, whose field is in a shadow root, still goes to the text: the target is the component. Seen in the three engines.
- Text dropped on a form field inside a tag is still refused in mix mode, as anywhere in the input (`onDrop`). By reading.
- The keys that move the highlight of an open list (#1673).

## Not verified

Safari and Firefox on a real desktop. The tests ran in Playwright's builds.

## Open Questions

None.
