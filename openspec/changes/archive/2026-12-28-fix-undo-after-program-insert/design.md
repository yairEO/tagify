# Design

## Cause

`onBeforeInput()` was the only place that noticed a change by Tagify, by comparing the input with what the last edit of the browser left (`state.history.edited`). In Chromium and Firefox an `execCommand()` of a program fires `input` without `beforeinput`. `onInput()` then wrote the new content, tag included, to `edited`, and the change by Tagify was never seen: `state.history.base`, where undo stops, was still the content from before the tag. WebKit fires `beforeinput` here too, and was right.

## Decision

`state.history.seen` holds the content of the mix field as Tagify last left it. `noteContent()` writes it: from the observer, `onInputDOMChange()`, once it has tidied the field, and at once in `update()`, before `remove` fires and at the end of `loadOriginalValues()`, where a program may insert text before the observer runs. `onInput()` compares it with `edited` before it writes the new content there: when they differ, Tagify changed the field since the last edit, and undo stops at what was noted. The comparison is `noteOwnChange()`, taken out of `onBeforeInput()`.

`onBeforeInput()` writes `seen` too, so that `onInput()` finds what it found. Otherwise an older `seen` would move the stop: the observer does not see a change of the text inside a tag, by the page or a web component.

A listener of the page that gets the `input` event first lets the observer run before `onInput()`. The observer has then seen the edit itself. `onInput()` sees that `seen` is already the new content, and does not compare.

Only in mix mode, where the observer is bound.

## Rejected

- To stop undo at every `input` without `beforeinput`: undo would not take back the inserted text.
- To move the stop in the observer at once. This was the first version, and both reviews found faults in it. A tag that was added and removed again left the stop at content that no longer exists, so undo went past an earlier tag, which worked before. A Delete at the end of the field, which fires `beforeinput` and no `input`, switched the check off. And a listener of `add` that inserts text came before the observer.
- To note the content in `update()` alone, the second version. The element of a removed tag goes after its `update()`, and so does the line break before a tag at the start of a line. The reviews found both: undo went too far, and after a removal redo put typed text in twice.
- To leave `onBeforeInput()` without `seen`, the third version: see above. The reviews found that undo of typed text then went past a tag, which worked before.

## Situations

Old and new code ran side by side in Chromium, Firefox and WebKit: 120 random sequences of 12 steps in each (typing, a chosen suggestion, `addTags()`, text inserted by a program, both in one go, with a prefix too, Enter, Backspace, Delete at the end, a tag removed, an element of the page that appears for 15 ms, undo, redo). The result differed in 4 of 120 in Chromium and in Firefox, each time because the old code went back past a change by Tagify. It differed in none in WebKit, and in none without text inserted by a program.

## Recorded, not coded

- When the page changes the text inside a tag and a program then inserts text, undo goes too far, as before. When the user types there, it stops at the tag, as before.
- When a program takes the element of a tag away with a bare `.remove()` and inserts text in one go, undo may go past an earlier tag. New, but only when the tag was added in that same go, and not with `removeTags()`.
- An undo button of the page that runs `execCommand('undo')` moves the point where undo stops, when Tagify changed the field since the last edit. In one long sequence with such a button and the keys, undo went past a tag where it stopped before.
- In a field created empty, the first text that a program inserts cannot be undone, as before. Text it inserts next can. Until now undo took both away, and redo then added a line break.
- Firefox, old and new code alike: undo of text that a program inserted before a tag at the end of the field may leave a line break there (2 of 120 sequences).
- WebKit joins text that a listener of `add` inserts with the text typed before the tag, and undoes both in one step, as before.
- WebKit, old and new code alike: after an undo and a redo that Tagify cancelled, undo may take back text from before the tag. An older bug, opened as #1789.
- Normal mode with `createInvalidTags: false`, old and new code alike: after a refused text was put back, undo and redo of the text after it put it in the input several times, also when the user types. An older bug, opened as #1792.

## Not verified

- Real Safari and Firefox on a desktop. The tests ran in Playwright's builds.

## Open Questions

None.
