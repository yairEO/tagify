# Design

## Cause

When a tag that a key would delete is readonly, `onKeydown()` moves the caret before it, so that Backspace can go on deleting there. For Delete it looked for that tag in the wrong place:

- With the caret between two children of the input, it used the caret's place among all the children as a place among the tags. In `[[a]] w [[ro]] z` the caret after `a` is place 2, and the second tag is `ro`.
- With the caret at the start of a text, it took the tag before the caret, which is the one Backspace deletes.

## Decision

For Delete, take the node right after the caret. When that is a readonly tag, prevent the key; the caret does not move. `getNodeAfterCaret()` skips the zero-width space that Tagify keeps between two tags. It differs from `getNodeBeforeCaret()`, its neighbour, in the direction, in that skipping, and in giving the text of the caret itself when text follows. Backspace is unchanged.

Rejected:

- To drop the check for Delete, and leave it to `onMixTagsInput()`, which puts a deleted readonly tag back. Tried: Chromium and WebKit then add a line break before a readonly tag that starts the field or follows another tag, and it is saved. In a shadow root the tag is lost.
- To read the caret from `document.getSelection()`, as the lines around it do: in a shadow root not every engine gives a place inside the input there.

## Situations

Old and new code ran side by side in the three engines: 23 places of the caret, one and three presses, `backspace` `true`, `'edit'` and `false`. Also after an edit, with selected text, with a `beforeKeyDown` hook that answers late, and in a shadow root.

| Delete with the caret | Before | Now |
|---|---|---|
| right after a tag, a readonly one later | nothing, the caret jumps | deletes the character |
| right after the last tag, readonly | nothing, the caret jumps before it | deletes the character |
| at the start of the text after a readonly tag | the same | deletes the character |
| at the start of the field, `x [[ro]] z` | nothing, the caret jumps | deletes the character |
| at the end of the field, after a readonly tag | the caret jumps before the tag | nothing, as after any tag |
| right before a readonly tag | the tag is replaced by a new one | nothing |
| the same in a shadow root, Chromium and WebKit | the tag is lost | nothing |

With `backspace: false` nothing changed: Delete next to a tag does nothing.

## Recorded, not coded

- With a `beforeKeyDown` hook that answers late, the browser deletes the readonly tag first and Tagify puts it back, as before.

- Readonly tag right after text in an element of its own (`<b>x</b>[[ro]]`): not seen at the end of the `<b>`, so the browser deletes the tag and Tagify puts it back, as before. By reading.
- Backspace right after a readonly tag, when a late `beforeKeyDown` hook answers after the user went to another element: the caret goes back before the tag, also when that element's selection is at its start. In any other place it already did. By reading.

Older bugs found on the way, not touched here:

- Chromium and WebKit: Delete between two tags, or once the text between them is deleted, adds a line break to the field: #1751.
- Firefox: in `x [[a]] z`, Delete three times right after `a` takes `a` out of the saved field, and it still shows: #1752.
- Chromium and WebKit, in a shadow root: Backspace or Delete on a selection that holds a readonly tag removes that tag: #1753.

## Not verified

- Safari and Firefox on a real desktop. The tests ran in Playwright's builds.

## Open Questions

None.
