# Design

## Cause

The keyboard on the screen of an Android phone does not report which key was pressed. For #628, `onMixTagsInput()` therefore calls `onKeydown()` with a made-up Backspace when an `input` event says that something was deleted. By then Chrome has deleted the character, the caret is right after the tag, and `onKeydown()` removes the tag as well.

The same branch ran for a Backspace that Chrome does report. There it removed the tag, and Chrome then deleted once more.

In both cases Chrome and Tagify each acted on the same key.

## Does it happen on a real phone?

No Android device or emulator could be used here. The evidence:

- The code only runs in Chrome on Android, for an `input` event of the type `deleteContentBackward`. The report #1154 holds a stack trace from a real Android phone through exactly this path (`onMixTagsInput` → `onKeydown`), after text was deleted. So real phones do send this event once text is gone.
- #1153 reports the same fault from a real phone, with line breaks: one Backspace removed two.
- Run in Chromium with the user agent of a phone, in two ways: with a key event as a phone's keyboard sends it (`Unidentified`, code 229), which deletes one character, and with `execCommand('delete')`. The tag was lost both times.
- While the keyboard still marks a word as being composed, as many do with letters, deleting its last letter gives the type `insertCompositionText` instead, and the tag stays, with the old code too. So the loss is to be expected with a space or a punctuation mark after the tag, and with keyboards that do not compose. A chosen suggestion is followed by a space.

## Decision

`onBeforeInput()` notes the content before the edit. `onMixTagsInput()` compares it with the content after, and tells `onKeydown()` whether Chrome deleted something:

- It did: the key is done. The made-up call still fires `keydown` and calls the `beforeKeyDown` hook, since a program may rely on them, and does nothing else.
- It did not: this is the fault of Chrome that #628 is about. ProseMirror has a workaround for it too ("backspace sometimes failing on Chrome and Firefox Android when after an uneditable node", version 1.45.0). Tagify removes or edits the tag, with `removeTags()` instead of `remove()`, so that the value and the `remove` event follow.

The removal is the one that Tagify already has for a caret between two children of the input (#1482), with its rules for readonly tags, `backspace: false` and tags that are already leaving. The old branch had its own. Of that, only what gives the focus and the keyboard back is left, now before the removal: `removeTags()` calls the `beforeRemoveTag` hook, which may open a dialog that needs the focus. When a `beforeKeyDown` hook answered late and the user is in another element by then, the focus stays there. The caret is not placed by hand any more: it is right after the tag when the call starts, so it stays in the place of the tag. For a readonly tag, which stays, it still goes before the tag.

A Backspace that Chrome reports goes the way it goes on a desktop. Should Chrome delete nothing there, the `input` event brings the workaround.

Rejected:

- To remove the workaround. Playwright's Chromium does not need it, but it was written on a real phone for a fault that cannot be seen here.
- To note in `beforeinput` whether the caret is right after a tag. An Android keyboard may select what it deletes first, so the selection there need not be a caret.
- To place the caret at the place of the tag from the timer, as the old code did. It then also moved in front of a tag that the hook keeps, and in front of what a `remove` listener had just inserted.
- To handle Backspace in `beforeinput` and cancel it. Reports say that Chrome on Android deletes anyway (facebook/lexical#5644).

## Situations

Run with the old and the new code in Chromium with the user agent of a phone, for a key that is reported and one that is not, with `backspace` as `true`, `'edit'` and `false`, and the caret after one or two characters behind a tag, right after a tag, between two tags, at the end, and after a readonly tag. The new code gives in each what the same key events give with the user agent of a desktop.

`backspace: false` is now also read where a tag right before the caret is removed (#1482), in every browser: a late `beforeKeyDown` hook may answer once the caret has moved, and the check further up is of the caret of that moment.

## Recorded, not coded

- When a late `beforeKeyDown` hook answers after the user moved from an iframe with the field to the page around it, or took the focus from everything, the field gets the focus back: neither can be told from Chrome's fault.
- When a `beforeRemoveTag` hook opens a dialog and closes it, the app has to give the focus back to the field, as on a desktop.
- When Chrome deletes the tag by itself and does not report the key, `backspace: 'edit'` and `backspace: false` come too late: the tag is gone. As before.

## Not verified

- Chrome on a real Android device: that the tag now stays, and that Chrome's fault of #628 is still there and still handled. As before, that needs an `input` event although nothing was deleted. The tests only show the events of that fault, sent by the test.
- Whether every Android keyboard makes Chrome fire `beforeinput` before it deletes. Without it Tagify takes the key as done: no tag is lost, but the workaround of #628 would not run.
- Whether Chrome also deletes nothing, without any event, or hides the keyboard, for a Backspace that it reports. The old code treated such a key as the others. It is the same command of the browser as on a desktop, where it works, so nothing is done for it.

## Open Questions

None.
