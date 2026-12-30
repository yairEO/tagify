# Design

## Cause

`onEditTagDone()` in `src/tagify.js` calls `removeTags()` with the element of the edit: its text is empty, and it has the class of an open edit. Nothing handled a hook that rejects, and `onDoubleClickScope()` ignores a tag with that class.

## Removing a line first

The call to `removeTags()` cannot go: an emptied tag is to be removed.

## Decision

`onEditTagDone()` passes `revertEditedTag()`, what Escape uses, to `removeTags()`. The maintainer decided both parts on 2026-12-30:

- A tag that the hook keeps shows its old text. Not chosen: keep it blank with the edit open, or leave it as it was.
- The text comes back before the hook is asked. Not chosen: only after it rejects. The tag would be blank and locked while the hook decides, the hook would not learn which tag it is asked about, and a hook that throws would need code of its own. The price, named to the maintainer: also without a hook, the old text shows during the hide transition (0.3 s), and `remove` has it.

A blind outline by an agent that saw only the issue, the decision and the old code came to the same line.

The tag of `addEmptyTag()` (`isNewTag`) is left out: it has no old text, a new tag whose text was refused ends here too, and a given value that the user deleted would be saved.

## The focus state

Putting another element in the place of the tag inside its `blur` keeps `focusout` from reaching the field. After Enter the field would have gone on counting as focused, with its focus ring, and ArrowDown on the page would have opened the list. It did not before, because the emptied tag stayed in place. So for an emptied tag `onEditTagBlur()` calls the listener of `focusout`, `onFocusBlur()`, itself. Compared with the old code in Chromium, in the three modes, with and without a rejecting hook, with `closeOnSelect` on and off, after Enter, a click on the padding and a click on another tag's ×: the focus and the list are the same, and so are the events, but that the second `blur` fires before `edit:beforeUpdate` and not after `edit:updated`. The one other difference is under "Recorded".

It does not call it for a new tag, which keeps its element, so that `focusout` arrives. Nor when a `suggestionClick` hook answered late: `focusout` came when the focus left, and the user may be typing in the input by now, whose text would become a tag.

Rejected: to clear `state.hasFocus` and close the list there when the focus goes to no other element, which the first version did. In mix mode a click on the padding of the field then left the focus on `<tags>`, where typing goes nowhere, and a list with `closeOnSelect: false` stayed open.

Also rejected: to put the text back from a timer, so that `focusout` arrives by itself. The hook would be asked after `edit:updated`, and an edit that a listener of that event starts would be ended by the timer. By reading, not tried.

An edit that Enter ends with a text keeps the state on purpose (#1649), so that Tab goes on from the field. That is left as it is.

## Recorded, not coded

- A new tag of `addEmptyTag()` that is confirmed without a text, or refused, and that the hook keeps, still stays with the class of an open edit. The same before.
- A click on the × of the next tag while a tag is emptied: the emptied tag gets wider at the press, which moves the ×, so the click may miss it and a second one is needed. Before, the emptied tag shrank and moved it too: in Chromium a press of 100 ms missed before and after, and one of 30 ms or less misses only now.
- A value that waits in the input because of `maxTags` (`createInvalidTags: false`) is checked at the blur, now always before the emptied tag is gone: it stays in the input. Seen by reading, not tried.
- When a suggestion is chosen for an emptied tag, the focus goes to no other element, and a `suggestionClick` hook refuses late, the field goes on counting as focused. The same before.
- The state also stays when a listener of `edit:beforeUpdate` empties the data, or when only spaces are left with `editTags.keepInvalid: false` and `keepInvalidTags: true`, as after any other edit that Enter ends.
- A hook that is not `async` and throws at once: the tag has its text back, but `edit:updated` does not fire. The same before.

## Not verified

- Desktop Safari and Firefox, and phones. The tests ran in Playwright's builds.

## Open Questions

None.
