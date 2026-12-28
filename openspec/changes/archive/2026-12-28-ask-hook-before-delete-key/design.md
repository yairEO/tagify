# Design

## Cause

`onKeydown()` calls `removeTags()`, which asks the hook, only for Backspace with the caret between two children of the input. Every other deletion is the browser's own, and `onMixTagsInput()` finds out about it from the `input` event, when the tag is gone.

## Decision

1. `beforeinput` tells what the browser is about to delete (`getTargetRanges()`), and can be cancelled. When that range holds a tag, and the program has a hook, `onMixTagsBeforeInput()` cancels the event and asks.
2. When the hook agrees, the range is selected and the browser deletes it (`execCommand('forwardDelete')`): one undo step in the three engines, and one `remove` event for each tag, as before.
3. The answer may come late. When the content, the caret or the focus changed meanwhile, a script deletes the text of the range, and `removeTags()` the tags, without asking again: selecting would move the caret, or take the focus from another element. When the content changed, only the tags go, since text typed meanwhile may be inside the range. `removeTags()` already knows about an open edit, a tag that is hiding, and the `change` event of a field without the focus, and readonly tags stay where they are. Undo cannot bring back what a script deleted, as after a click on a ×.
4. WebKit fires `beforeinput` for `execCommand` too. `state.mixMode.isDeleting` keeps the hook from being asked again, without end.
5. With a late `beforeKeyDown` hook, `beforeinput` comes before `onKeydown()` does its work. For Backspace with the caret between two children, right after a tag, it only cancels the event: `onKeydown()` then removes the tag (and asks), edits it, or leaves it, as the `backspace` setting says.

Rejected:

- To call `removeTags()` on Delete, as for Backspace: undo no longer brings the tag back, and the text of a selection would need code of its own.
- To put the tag back after the hook rejects: the program would see it leave and come back, and undo would break.
- To take the whole range out in a script (`range.deleteContents()`) after a late answer. This was the first version: a readonly tag was lost or moved, `change` did not fire, and a tag being edited stayed. Found in review.
- To take this way without a hook too: every deletion would wait for a promise, for nothing.

## Situations

16 situations of the first version ran in the three engines, in a page and in a shadow root, without a hook, with one that agrees and with one that refuses: Delete, Backspace and Control+Backspace right beside a tag, between tags and at the start of the field, two Deletes in a row, a selection, a cut, a readonly tag in a selection, and, for a late answer, typing, an arrow key, another Delete and another focused field meanwhile. The field, `value`, the `remove` events and undo are the same with a hook that agrees as without one.

## Recorded, not coded

- Typing or pasting over a selection with tags, and dragging it, do not ask the hook, as before.
- Two Deletes before a late answer ask twice, as two clicks on a × do. The tag is removed once.
- A `beforeinput` listener that gets the event after Tagify (on a parent, or added to the input later) cannot cancel a deletion that the hook agrees to. One in the capture phase can. The same as for Delete before a zero-width space (`fix-delete-between-tags`).
- When a refused tag that goes by itself after a second leaves the field while the hook has not answered, the content counts as changed: the tags go, and the selected text stays.
- A late answer leaves the line breaks of a selected `<div>` or `<p>`, which only a program or an old browser puts in; Enter makes a `<br>`.
- In a shadow root, with a late `beforeKeyDown` hook, Backspace right after a tag asks this hook and does not follow the `backspace` setting, since `onKeydown()` finds no tag before the caret there.
- When the page cancels a Backspace right after a tag, and its `beforeKeyDown` hook rejects too, the next deletion of that tag without a key (the browser's menu) does nothing, once. No text is lost. By reading.
- When an earlier key's late `beforeKeyDown` hook resolves between the `keydown` of such a Backspace and its `beforeinput`, `beforeRemoveTag` is asked at once, whatever the `backspace` setting says. By reading.
- Firefox, several selections at once (Ctrl and drag): only the first is looked at, so the hook is not asked about a tag in another one, and when it is asked, only the first is deleted. By reading.
- When the user went on before a late answer, and the selection held a refused tag beside an allowed one, `remove` fires for the refused tag too, as `removeTags()` does for the two together. By reading.
- With a late `beforeKeyDown` hook, Backspace at the start of the text after a tag does not follow the `backspace` setting, as before.
- With `mixMode.integrated`, the no-break space after a tag that was added and removed keeps the field from counting as empty, as before.
- Redo no longer works after a Delete that the hook refused: Tagify counts it as a new edit, as it does one that the page cancels.
- WebKit: when the answer is late and the caret moved into the text right after the tag, the caret goes to the end of that text, since `removeTags()` joins the texts there. An older bug of `removeTags()`: #1776.
- A cut puts the selection in the clipboard also when the hook refuses.
- Chrome on Android, Backspace right after a tag: where Chrome deletes the tag by itself (a keyboard that reports its keys), the hook is not asked, as before. Tagify's way of bringing the keyboard back needs the `input` event there.
- Backspace with the caret between the tag and the text still uses `removeTags()`, so undo does not bring that tag back, as before.

## Not verified

- Safari and Firefox on a real desktop, and a real phone. The tests ran in Playwright's builds.

## Open Questions

None.
