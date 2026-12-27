# Design

## Cause

The mix branch of `onKeydown()` (`src/parts/events.js`) took any caret in an element, and not in a text node, for one after a tag. Unless the tag before it had a refused edit open (#1670), it called `editTag(null)`, which edits the last tag of the field. After an edit the caret is exactly there: `placeCaretAfterNode()` puts it between two children of the input.

## Decision

The branch runs only when all of these hold; otherwise the key goes on to the code that `backspace: true` uses:

- the key is Backspace;
- nothing is selected;
- a tag that is not readonly is right before the caret.

The node before the caret is read when the key is pressed, since a `beforeKeyDown` hook may answer after the browser deleted something. It is `nodeBeforeCaret` (#1482) when that is a tag, and else what the new `getNodeBeforeCaret()` finds. That one also knows a caret at the start of a text, one in or after the last `<br>` of the field (where a program puts it with `setRangeAtStartEnd(false, input)` or `collapseToEnd()`), and one in a shadow root. In this order, because after an edit in a shadow root Chromium's `shadowRoot.getSelection()`, which `getCaretRange()` prefers, gives a place one character further than the caret is.

The keys that now go on reach the branch for Chrome on Android, which removes the element before the caret whatever the key is. It now does so only for the tag that Backspace was pressed after: Delete would lose the tag, and Backspace on the first character of a line the line break too (`backspace: true` had both faults).

Rejected:

- To do nothing when there is no such tag: Backspace at the end of the text would then delete no character.
- To do nothing after a readonly tag: with `backspace: true` the caret moves before it, so that the user can go on deleting. The setting is about tags that can be edited.

## Situations

Old and new code were run side by side in the three engines, with the field `a w b z` (`a` and `b` are tags), `backspace: 'edit'`, and the caret placed with a key or by a program. With `backspace: true` nothing changed in any of them.

| Situation | Before | Now |
|---|---|---|
| Backspace after `a` was edited, also between two other tags | edits `b`, the last tag | edits `a` |
| The same, twice in a row | the second text goes to `b` | both go to `a` |
| Backspace after the last tag was edited | edits it | same |
| Delete after `a` was edited, or with the caret in the text after it | edits `b`, or `a` | deletes the next character |
| Backspace at the end or the start of the content, or after a line break | edits the last tag | deletes the character or the line break; nothing at the start |
| Backspace on the empty line after Enter at the end | edits the last tag | removes the line break |
| Backspace with text selected from right after `a` | edits `a` | deletes the selected text |
| Select all, Backspace | Firefox: edits `b` | empties the field, as in the other engines |
| Backspace after a readonly tag | edits it, or `b` | keeps the tag and edits nothing; the caret goes before the tag, and the browser may delete a character there, as with `backspace: true` |
| Backspace after a tag with `editable: false` | edits `b`, or nothing | nothing |
| Backspace at the end of the text in a shadow root, WebKit | edits the last tag | deletes the character |
| Backspace after `a` was edited, in a shadow root | edits `b` | edits `a` |
| Backspace right after a tag at the end of the field, the caret placed by a program | edits it | same |
| Backspace after the space that follows `a`, with a hook that answers after the space is deleted | edits `a` as well | deletes the space |
| Delete, or Backspace with selected text, right after a tag, Chrome on Android (emulated) | edits the tag | the tag stays. After selected text is deleted its edit still opens, from the second call that `onMixTagsInput()` makes there |

## Recorded, not coded

- Backspace right after a tag that is already leaving (removed with its ×, during its transition) edits that tag, which then goes. Before, it did so with the caret in the text after it, and opened the last tag otherwise.
- In Firefox, with the caret placed by a program between a text node and the tag after it, Backspace removes that tag instead of the character, with `backspace: true` and now with `'edit'`. The arrow keys, Home and a click put the caret in the text, where it works.

- With `mixMode.insertAfterTag: ''`, a chosen suggestion may leave an empty text node between the tag and the last `<br>`. When a program then puts the caret in that `<br>`, Backspace finds no tag to edit. Found by reading, not seen.
- In `mixMode.integrated`, on an element without the class `tagify`, `isNodeTag()` finds no tag, so Backspace edits none; before, it edited the last one. The README does not describe this mode.

Older bugs that the reviews found, with an issue each:

- Delete right after a tag does nothing in mix mode when a readonly tag is near: #1690. With `backspace: 'edit'` it opened a tag there until now.
- In normal mode, Backspace with `backspace: 'edit'` edits a readonly tag: #1691.
- In Chrome on Android, Backspace on the character right after a tag also removes the tag: #1692.

## Not verified

- Safari and Firefox on a real desktop, and Android Chrome. The tests ran in Playwright's builds.

## Open Questions

None.
