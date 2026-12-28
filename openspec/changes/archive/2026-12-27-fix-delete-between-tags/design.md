# Design

## Cause

- **#1751.** Tagify keeps a zero-width space between two tags, since Chrome draws no caret there without it. Delete took away that space, not the tag. When a deletion leaves nothing before a tag, the browser puts a `<br>` there as a place for the caret, and Tagify saved it as a line break.
- **#1752.** When Firefox deletes the last text it also takes away the last `<br>`. `onInputDOMChange()` took a removed `<br>` right after the last tag as "the user deleted this tag" and removed it silently. That was a way to notice Backspace after a tag. `onKeydown()` now does that itself (#1482), and `onMixTagsInput()` on Android (#1692).

## Decision

1. Before a deletion, `onMixTagsBeforeInput()` reads what the browser is about to delete (`getTargetRanges()` of the event). When that ends right before a tag, and starts at the start of a line or after another tag, it puts a zero-width space before the tag. The browser then adds no `<br>`.
2. `historyContent()` leaves zero-width spaces out, so that one that Tagify adds does not count as a change that undo must stop at. Undo and redo of the deletion work in the three engines. In Firefox undo now also works after Delete there, which it did not.
3. When Delete, or Ctrl+Delete, has only a zero-width space before the next tag, `onMixTagsBeforeInput()` cancels the event, selects the space together with the tag, and lets the browser delete that (`execCommand('forwardDelete')`). It is one step of the browser's undo, in the three engines, and `remove` fires as for any tag right after the caret. The lines in `onKeydown()` that did this for a caret inside the space are gone: they called `removeTags()` while the browser deleted something too.
   Not when the page cancelled the event before Tagify got it. Not for a tag that is readonly or being removed, nor when `backspace` is `false`: a late `beforeKeyDown` hook can no longer stop the key.
4. The guess in `onInputDOMChange()` is deleted.

Rejected:

- To move the caret past the space on `keydown`. The space then stays inside the word typed next, and a Delete that the page cancels leaves the caret behind it. Deleting the space in a script instead breaks undo: a step of the browser may need it as the place of an earlier tag, and after Delete on two tags in a row only one came back. All found in review.
- To move the caret on `beforeinput` and let the event go on: WebKit has chosen what to delete by then.
- To do nothing on Delete between two tags, as Firefox did: in Chromium and WebKit the second press removed the tag until now, so the key would get stuck there.
- To take the `<br>` out after the browser added it, and to call `removeTags()` on Delete. This was the first version. `/code-review` found that undo was lost after both, in Firefox also after Backspace, and that Shift+Delete removed a tag.

## Situations

Old and new code ran side by side in the three engines, in about 50 situations: Delete, Backspace, both with Ctrl, a selection, a cut, undo and redo; the caret beside and inside the zero-width space; the start of the field and of a line; a readonly tag; `backspace` `true`, `'edit'` and `false`. Also Chrome on Android, with a keyboard that does not report its keys, and a word being composed. Then 135 random sequences of 14 keys in each engine: a line break nobody typed appeared in 35 of them in Chromium, 52 in Firefox and 48 in WebKit; now in 0, 3 and 0.

| Keys | Before | Now |
|---|---|---|
| `[a]\|[b]`, Delete | line break (Chromium, WebKit), nothing (Firefox) | `b` is removed, undo brings it back |
| `[a]\|w[b]`, Delete | line break (Chromium, WebKit) | `[a][b]` |
| `[a]w\|[b]`, Backspace | line break | `[a][b]` |
| `\|[a]` at the start, Delete | line break | `a` is removed |
| the caret inside the zero-width space, Delete | the tag is removed without a `remove` event | one `remove` event |
| `x [a]\|z`, Delete, or a cut of `z` | Firefox: the tag leaves the field | the tag stays |

## Recorded, not coded

- Firefox: Ctrl+Delete on the only word before a tag, with a space after it (`|x [a]`), still adds a line break, as before: Firefox announces the word and deletes the space too. These are the 3 sequences above.
- Delete does not ask the `beforeRemoveTag` hook, wherever the tag after the caret is. An older bug, seen in the three engines: #1766. With the caret inside the zero-width space the hook was asked until now, but it could keep the tag only at the start of that space.
- Chrome on Android: Backspace right after a zero-width space that follows a tag may now remove the tag at the first press, not the second. By reading.
- A field whose only tag was deleted keeps the zero-width space, so it does not count as empty. An older bug with Backspace, seen in the three engines: #1767. Delete at the start of the field now does the same.
- With `keepInvalidTags`, a refused duplicate stays refused when the browser deletes the tag it repeats, as before for any tag that Delete removes. By reading.
- Text that comes back with undo has the zero-width space beside it. It is not seen, and fields hold such spaces already.
- A `beforeinput` listener that gets the event after Tagify (on a parent, or added to the input later) can no longer cancel Delete before such a space. One in the capture phase can.
- WebKit: after everything is deleted, undo sometimes shows a tag that `value` does not hold, and the page logs an error. An older bug, on the old code about as often (4 of 48 tries, now 2): #1768.
- Firefox: Ctrl+Delete right after a tag deletes the tag, not the last word after it. A fault of Firefox, without Tagify too: #1769.
- WebKit: one undo can bring back text from before a tag was removed, since WebKit joins deletions into one step. The same on the old code.

## Not verified

- Safari and Firefox on a real desktop, and a real phone. The tests ran in Playwright's builds.

## Open Questions

None.
