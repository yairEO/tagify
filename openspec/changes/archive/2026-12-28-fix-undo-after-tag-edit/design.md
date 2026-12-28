# Design

## Cause

In mix mode the tags are inside the input, so text typed in a tag that is being edited fires the input's own events, and `onInput()` notes the content with that text in `state.history.edited`. When the edit ends, another element takes the place of the tag, with the same text. The content is still what `edited` says, so `onBeforeInput()` did not see a change by Tagify and did not move the point where undo stops (`history.base`): that was still the content from before the edit. Undo went on to the browser's steps from before the tag was made, and redo replayed them, `@k` included.

#1731 and #1697 cleared `history.typed` and `history.redos` at the end of an edit. That is enough only when the edit leaves the text as it was, so that `base` is still right.

## Decision

`replaceTag()` sets `history.edited` to `null` in mix mode, when the tag it replaces is being edited, as `parseMixTags()` does when it loads a value. The next `beforeinput` then finds a change by Tagify, and does all of it: `base` becomes the content of that moment, and `typed` and `redos` are cleared. Every edit that changed the tag and keeps it ends there (an emptied tag is removed, which changes the content by itself): with Enter, with a blur, with a chosen suggestion, when the tag keeps its element (#1697), and when a program ends it with `replaceTag(tagElm)`, as the README says. A tag that the user left without a change, and Escape, do not: they put back the old tag with `swapTagElm()` alone.

Only in mix mode: elsewhere the tags are outside the input, and text left in the input during an edit could no longer be undone.

## Rejected

- `edited = null` instead of `typed = redos = 0`, in the two places that every edit passes (`onInputDOMChange()` and `swapTagElm()`). This was the first version. It also stopped undo of text typed before a tag was opened and left without a change, which works today. The reviews found it.
- `edited = null` in every `replaceTag()`, the second version. An app may call it at any time, for example when a late check of the tag answers. The point where undo stops then moves into the middle of what the user is typing. The browser joins typed keys into one step, so one undo could jump over that point, and the next one would reach the old steps again. A test shows it.
- `edited = null` in `onEditTagDone()`, the third version: an edit that a program ends with `replaceTag()` does not pass there, and kept the bug.
- Not noting text typed in a tag in `history.edited`: undo inside the tag, while it is edited, would not work.

## Situations

The old and the new code ran side by side in Chromium, Firefox and WebKit, each with and without text typed before the edit, and with and without a letter typed after it, then three times undo and four times redo: the edit ended with Enter, with Escape, without a change, with a chosen suggestion, after undo inside the tag, with a refused text (with and without `keepInvalidTags`), with an emptied tag (with a `beforeRemoveTag` hook that answers late or rejects), and followed by `replaceTag()`. The page came out differently only after the changed tag, and after `replaceTag()`: until now undo took ` hi ` away and redo gave `@k` back.

## Recorded, not coded

- After an edit that changed a tag, text typed before the edit can no longer be undone. Undo stops at every change Tagify makes to the content, and this is one. After Escape, or a refused text that was put back, that was already so when something was typed in the tag.
- A suggestion chosen in an edit counts as a change, also when it is the tag's own value (listed only with `duplicates` or `includeSelectedTags`): text typed before it can no longer be undone.
- A program that ends an edit with `replaceTag()` before the user changed anything: the same.
- Text that a program inserts with `execCommand` right after the edit, or after any other change by Tagify: Chromium and Firefox fire no `beforeinput` for it, so undo still goes too far. An older bug: #1781.
- A program that calls `replaceTag()` with another text while the user is typing: the point where undo stops moves into the middle of the typed text, as before this change.
- A tag emptied by an edit keeps its element until it is removed. Undo in that moment writes the old text into it again, as before this change, and never `@k`.

## Not verified

- Real Safari and Firefox on a desktop, and undo from the keyboard of a phone. The tests ran in Playwright's builds.

## Open Questions

None.
